import { loadVoiceEnv } from "../voice-server/config.mjs";
import { DeepgramSTTClient } from "../voice-server/deepgram-stt.mjs";
import { DeepgramTTSClient } from "../voice-server/deepgram-tts.mjs";
import { buildInterviewerSystemPrompt, createSentenceChunker, streamGroqResponse } from "../voice-server/groq-llm.mjs";

const { config, missing } = loadVoiceEnv();
if (missing.length > 0) {
  console.error("Missing env:", missing.join(", "));
  process.exit(1);
}

function downsample24kTo16k(buf24k) {
  const in16 = new Int16Array(buf24k.buffer, buf24k.byteOffset, Math.floor(buf24k.byteLength / 2));
  const ratio = 24000 / 16000;
  const outLen = Math.floor(in16.length / ratio);
  const out16 = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) out16[i] = in16[Math.floor(i * ratio)];
  return Buffer.from(out16.buffer);
}

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const med = s[Math.floor(s.length * 0.5)];
  const p95 = s[Math.min(s.length - 1, Math.floor(s.length * 0.95))];
  return { min: s[0], median: med, p95, max: s[s.length - 1] };
}

const sampleAnswers = [
  "I have three years of backend experience with Node.js and PostgreSQL.",
  "I usually start by checking query execution plans with EXPLAIN ANALYZE.",
  "We used Redis caching with short TTLs to reduce database read load.",
  "For rate limiting we implemented a sliding window counter per user ID.",
  "I handle backpressure in streams by pausing upstream reads until drain.",
  "We split the monolith into smaller services only where scaling differed.",
  "I write integration tests against a real test database before merging.",
  "Deadlocks are avoided by acquiring locks in a consistent resource order.",
  "When an upstream API fails, I use exponential backoff with jitter.",
  "Clear logging and structured correlation IDs help debug production issues.",
];

// Pre-synthesize 10 candidate audio clips so STT receives real speech audio
console.log("Synthesizing 10 candidate audio fixtures...");
const clips = [];
const prepTts = new DeepgramTTSClient({ apiKey: config.deepgramApiKey, model: config.deepgramTtsModel });
await prepTts.connect();
for (let i = 0; i < sampleAnswers.length; i++) {
  const chunks = [];
  prepTts.onAudioChunk = (c) => chunks.push(Buffer.from(c));
  await Promise.race([
    new Promise((res) => {
      prepTts.onFlushed = res;
      prepTts.speak(sampleAnswers[i]);
      prepTts.flush();
    }),
    new Promise((_, rej) => setTimeout(() => rej(new Error(`Prep TTS timeout on clip ${i + 1}`)), 10000)),
  ]);
  clips.push(downsample24kTo16k(Buffer.concat(chunks)));
}
prepTts.close();
console.log("Prepared 10 clips. Starting 10-turn baseline benchmark...");

const sttLatencies = [];
const groqLatencies = [];
const ttsLatencies = [];
const totalLatencies = [];

const history = [];
const systemPrompt = buildInterviewerSystemPrompt({
  config: { role: "Backend Engineer", experienceLevel: "Mid-Level", difficulty: "Medium", interviewType: "Technical" },
  profile: { industry: "tech", experience: 3, skills: ["Node.js", "PostgreSQL", "Redis"] },
  resumeSummary: "",
  coveredTopics: [],
  questionsAsked: 0,
  questionLimit: 10,
  remainingMinutes: 15,
});

// Persistent STT & TTS (or per-turn depending on architecture under test)
const stt = new DeepgramSTTClient({
  apiKey: config.deepgramApiKey,
  model: config.deepgramSttModel,
});
await stt.connect();

const tts = new DeepgramTTSClient({
  apiKey: config.deepgramApiKey,
  model: config.deepgramTtsModel,
});
await tts.connect();

for (let i = 0; i < clips.length; i++) {
  const audio = clips[i];
  let speechEndedAt = 0;
  let finalTranscriptAt = 0;
  let transcriptText = "";

  const sttDone = new Promise((resolve) => {
    stt.onUtteranceComplete = ({ text }) => {
      finalTranscriptAt = Date.now();
      transcriptText = text;
      resolve();
    };
  });

  const frame = 3200;
  for (let off = 0; off < audio.length; off += frame) {
    stt.sendAudio(audio.subarray(off, off + frame));
    await new Promise((r) => setTimeout(r, 35));
  }
  speechEndedAt = Date.now();
  const silence = Buffer.alloc(frame);
  let settled = false;
  sttDone.then(() => {
    settled = true;
  });
  const silenceLoop = (async () => {
    for (let s = 0; s < 30 && !settled; s++) {
      stt.sendAudio(silence);
      await new Promise((r) => setTimeout(r, 80));
    }
  })();

  await Promise.race([
    sttDone,
    new Promise((_, rej) => setTimeout(() => rej(new Error(`STT timeout on turn ${i + 1}`)), 10000)),
  ]);
  await silenceLoop;
  const sttMs = finalTranscriptAt - speechEndedAt;
  sttLatencies.push(sttMs);

  history.push({ role: "user", content: transcriptText });

  let firstGroqAt = 0;
  let firstTtsAt = 0;
  const ttsFlushed = new Promise((resolve) => {
    tts.onFlushed = resolve;
  });
  tts.onAudioChunk = () => {
    if (!firstTtsAt) firstTtsAt = Date.now();
  };

  const chunker = createSentenceChunker((seg) => tts.speak(seg));
  const reply = await streamGroqResponse({
    apiKey: config.groqApiKey,
    model: config.groqModel,
    messages: [{ role: "system", content: systemPrompt }, ...history.slice(-10)],
    onDelta: (d) => {
      if (!firstGroqAt) firstGroqAt = Date.now();
      chunker.push(d);
    },
  });
  chunker.flush();
  tts.flush();
  await ttsFlushed;

  history.push({ role: "assistant", content: reply });

  const groqMs = firstGroqAt - finalTranscriptAt;
  const ttsMs = firstTtsAt - firstGroqAt;
  const totalMs = firstTtsAt - speechEndedAt;
  groqLatencies.push(groqMs);
  ttsLatencies.push(ttsMs);
  totalLatencies.push(totalMs);

  console.log(`Turn ${i + 1}: STT=${sttMs}ms | GroqTTFT=${groqMs}ms | TTSFirstByte=${ttsMs}ms | Total=${totalMs}ms`);
}

stt.close();
tts.close();

console.log("\n=== SUMMARY (ms) ===");
console.log("STT:", stats(sttLatencies));
console.log("Groq TTFT:", stats(groqLatencies));
console.log("TTS First Byte:", stats(ttsLatencies));
console.log("Total (SpeechEnd -> FirstAudio):", stats(totalLatencies));

