import assert from "node:assert/strict";
import { loadVoiceEnv } from "../voice-server/config.mjs";
import { DeepgramSTTClient } from "../voice-server/deepgram-stt.mjs";
import { DeepgramTTSClient } from "../voice-server/deepgram-tts.mjs";
import { buildInterviewerSystemPrompt, createSentenceChunker, streamGroqResponse } from "../voice-server/groq-llm.mjs";

const { config, missing } = loadVoiceEnv();
if (missing.length > 0) {
  console.error("Missing required env keys:", missing.join(", "));
  process.exit(1);
}

function downsample24kTo16k(buf24k) {
  const in16 = new Int16Array(buf24k.buffer, buf24k.byteOffset, Math.floor(buf24k.byteLength / 2));
  const ratio = 24000 / 16000;
  const outLen = Math.floor(in16.length / ratio);
  const out16 = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    out16[i] = in16[Math.floor(i * ratio)];
  }
  return Buffer.from(out16.buffer);
}

async function run() {
  // 1. Test Groq Streaming LLM
  const systemPrompt = buildInterviewerSystemPrompt({
    config: {
      role: "Backend Software Engineer",
      experienceLevel: "Mid-Level",
      difficulty: "Medium",
      interviewType: "Technical",
    },
    profile: { industry: "tech-software-development", experience: 3, skills: ["Node.js", "PostgreSQL"] },
    resumeSummary: "",
    coveredTopics: [],
    questionsAsked: 0,
    questionLimit: 5,
    remainingMinutes: 15,
  });

  const groqStart = Date.now();
  let firstGroqAt = null;
  const segments = [];
  const chunker = createSentenceChunker((s) => segments.push(s));

  const aiReply = await streamGroqResponse({
    apiKey: config.groqApiKey,
    model: config.groqModel,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: "I am ready to begin the interview." },
    ],
    onDelta: (d) => {
      if (!firstGroqAt) firstGroqAt = Date.now();
      chunker.push(d);
    },
  });
  chunker.flush();

  const groqFirstTokenMs = firstGroqAt - groqStart;
  assert.ok(aiReply.length > 20, "Groq returned empty reply");
  console.log(`[PASS] Groq Streaming (${config.groqModel}): firstToken=${groqFirstTokenMs}ms, segments=${segments.length}`);

  // 2. Test Deepgram Streaming TTS
  const ttsChunks = [];
  const ttsStart = Date.now();
  let firstTtsAt = null;
  let flushedResolve;
  const flushedPromise = new Promise((r) => {
    flushedResolve = r;
  });

  const tts = new DeepgramTTSClient({
    apiKey: config.deepgramApiKey,
    model: config.deepgramTtsModel,
    onAudioChunk: (chunk) => {
      if (!firstTtsAt) firstTtsAt = Date.now();
      ttsChunks.push(Buffer.from(chunk));
    },
    onFlushed: () => flushedResolve(),
    onError: (e) => {
      throw e;
    },
  });

  await tts.connect();
  tts.speak(segments[0] || "Hello, welcome to your technical interview.");
  tts.flush();
  await Promise.race([flushedPromise, new Promise((_, rej) => setTimeout(() => rej(new Error("TTS flush timeout")), 10000))]);
  tts.close();

  const audio24k = Buffer.concat(ttsChunks);
  const ttsFirstByteMs = firstTtsAt - ttsStart;
  assert.ok(audio24k.length > 4000, "Deepgram TTS returned insufficient audio bytes");
  console.log(`[PASS] Deepgram TTS (${config.deepgramTtsModel}): firstAudio=${ttsFirstByteMs}ms, bytes=${audio24k.length}`);

  // 3. Test Deepgram Streaming STT with real synthesized speech audio (24k -> 16k PCM16)
  const audio16k = downsample24kTo16k(audio24k);
  const sttStart = Date.now();
  let sttTranscript = "";
  let sttDoneResolve;
  const sttDone = new Promise((r) => {
    sttDoneResolve = r;
  });

  const stt = new DeepgramSTTClient({
    apiKey: config.deepgramApiKey,
    model: config.deepgramSttModel,
    minSilenceCommitMs: 300,
    onUtteranceComplete: ({ text }) => {
      sttTranscript = text;
      sttDoneResolve();
    },
    onError: (e) => {
      throw e;
    },
  });

  await stt.connect();
  const frameSize = 3200; // 100ms at 16kHz 16-bit mono
  for (let offset = 0; offset < audio16k.length; offset += frameSize) {
    stt.sendAudio(audio16k.subarray(offset, offset + frameSize));
    await new Promise((r) => setTimeout(r, 25));
  }
  // Send 1.2s of silence so Deepgram endpointing triggers UtteranceEnd/speech_final
  const silence = Buffer.alloc(frameSize);
  for (let i = 0; i < 12; i++) {
    stt.sendAudio(silence);
    await new Promise((r) => setTimeout(r, 100));
  }

  await Promise.race([sttDone, new Promise((_, rej) => setTimeout(() => rej(new Error("STT commit timeout")), 8000))]);
  stt.close();

  const sttLatencyMs = Date.now() - sttStart;
  assert.ok(sttTranscript.length > 5, "Deepgram STT returned empty transcript");
  console.log(`[PASS] Deepgram STT (${config.deepgramSttModel}): recognized="${sttTranscript}" (${sttLatencyMs}ms)`);
}

run().catch((err) => {
  console.error("[FAIL] Live provider check:", err.message);
  process.exit(1);
});

