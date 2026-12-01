import test from "node:test";
import assert from "node:assert/strict";

import { signVoiceTicket, verifyVoiceTicket } from "../lib/voice-interview/ticket.mjs";
import {
  voiceConfigSchema,
  wsClientMessageSchema,
  evaluationReportSchema,
  sanitizeResumeText,
} from "../lib/voice-interview/schemas.mjs";
import { INTERVIEW_STATES, InterviewStateMachine } from "../voice-server/state-machine.mjs";
import { DeepgramSTTClient } from "../voice-server/deepgram-stt.mjs";
import { buildInterviewerSystemPrompt, createSentenceChunker } from "../voice-server/groq-llm.mjs";
import { generateFinalReport } from "../voice-server/evaluator.mjs";

test("Ticket signing and verification rejects tampering and expiration", () => {
  process.env.VOICE_TICKET_SECRET = "test-secret-for-unit-tests-only";
  const token = signVoiceTicket({ sessionId: "sess_123", userId: "user_abc" }, 60);
  const verified = verifyVoiceTicket(token);

  assert.equal(verified.sessionId, "sess_123");
  assert.equal(verified.userId, "user_abc");
  assert.ok(verified.nonce);

  // Tamper signature
  const [payload, sig] = token.split(".");
  const tampered = `${payload}.${sig.slice(0, -1)}${sig.endsWith("A") ? "B" : "A"}`;
  assert.throws(() => verifyVoiceTicket(tampered), /Invalid ticket signature/);

  // Expired ticket
  const expired = signVoiceTicket({ sessionId: "sess_123", userId: "user_abc" }, -5);
  assert.throws(() => verifyVoiceTicket(expired), /Ticket expired/);
});

test("InterviewStateMachine enforces valid transitions and pause/resume", () => {
  const sm = new InterviewStateMachine();
  assert.equal(sm.state, INTERVIEW_STATES.IDLE);

  assert.throws(() => sm.transition(INTERVIEW_STATES.LISTENING), /Invalid state transition/);

  sm.transition(INTERVIEW_STATES.INITIALIZING);
  sm.transition(INTERVIEW_STATES.GENERATING_RESPONSE);
  sm.transition(INTERVIEW_STATES.AI_SPEAKING);
  sm.transition(INTERVIEW_STATES.PAUSED);
  assert.equal(sm.state, INTERVIEW_STATES.PAUSED);

  sm.transition(INTERVIEW_STATES.LISTENING);
  sm.transition(INTERVIEW_STATES.RECONNECTING);
  assert.equal(sm.state, INTERVIEW_STATES.RECONNECTING);
  sm.transition(INTERVIEW_STATES.LISTENING);
  sm.transition(INTERVIEW_STATES.PROCESSING);
  sm.transition(INTERVIEW_STATES.COMPLETED);
  assert.throws(() => sm.transition(INTERVIEW_STATES.LISTENING), /Invalid state transition/);
});

test("DeepgramSTTClient accumulates finals, ignores interims for completion, and prevents duplicates", async () => {
  const committed = [];
  const interims = [];

  const stt = new DeepgramSTTClient({
    apiKey: "dummy",
    minSilenceCommitMs: 20,
    onInterim: (text, isFinal) => interims.push({ text, isFinal }),
    onUtteranceComplete: (evt) => committed.push(evt.text),
  });

  // Interim transcript must NOT commit an utterance
  stt._handleMessage(
    Buffer.from(
      JSON.stringify({
        type: "Results",
        is_final: false,
        speech_final: false,
        channel: { alternatives: [{ transcript: "I worked on" }] },
      })
    )
  );
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(committed.length, 0);
  assert.equal(interims[0].isFinal, false);

  // Final segments accumulate and commit once
  stt._handleMessage(
    Buffer.from(
      JSON.stringify({
        type: "Results",
        is_final: true,
        speech_final: false,
        channel: { alternatives: [{ transcript: "I worked on distributed systems" }] },
      })
    )
  );
  stt._handleMessage(
    Buffer.from(
      JSON.stringify({
        type: "Results",
        is_final: true,
        speech_final: true,
        channel: { alternatives: [{ transcript: "using PostgreSQL and Redis." }] },
      })
    )
  );

  await new Promise((r) => setTimeout(r, 120));
  assert.equal(committed.length, 1);
  assert.equal(committed[0], "I worked on distributed systems using PostgreSQL and Redis.");

  // Duplicate UtteranceEnd after commit must NOT re-submit
  stt._handleMessage(Buffer.from(JSON.stringify({ type: "UtteranceEnd" })));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(committed.length, 1);

  stt.close();
});

test("Sentence chunker streams complete phrases immediately without waiting for full response", () => {
  const segments = [];
  const chunker = createSentenceChunker((seg) => segments.push(seg));

  chunker.push("Hello, I am your ");
  chunker.push("interviewer today. Could you ");
  chunker.push("walk me through your ");
  chunker.push("experience with Node.js?");
  chunker.flush();

  assert.equal(segments.length, 2);
  assert.equal(segments[0], "Hello, I am your interviewer today.");
  assert.equal(segments[1], "Could you walk me through your experience with Node.js?");
});

test("sanitizeResumeText strips contact PII and prompt marks transcript/resume untrusted", () => {
  const dirty = "Jane Doe | jane.doe@example.com | (555) 123-4567 | https://linkedin.com/in/janedoe\nBuilt microservices.";
  const clean = sanitizeResumeText(dirty);
  assert.ok(!clean.includes("jane.doe@example.com"));
  assert.ok(!clean.includes("555"));
  assert.ok(!clean.includes("linkedin.com"));
  assert.ok(clean.includes("Built microservices."));

  const prompt = buildInterviewerSystemPrompt({
    config: {
      role: "Backend Engineer",
      experienceLevel: "Mid-Level",
      difficulty: "Medium",
      interviewType: "Technical",
    },
    profile: { industry: "tech", experience: 4, skills: ["Node.js", "PostgreSQL"] },
    resumeSummary: clean,
    coveredTopics: ["APIs"],
    questionsAsked: 1,
    questionLimit: 5,
    remainingMinutes: 12,
  });

  assert.ok(prompt.includes("Backend Engineer"));
  assert.ok(prompt.includes("untrusted"));
});

test("generateFinalReport returns incomplete assessment without fabricating scores when no answers exist", async () => {
  const report = await generateFinalReport({
    apiKey: "unused",
    model: "llama-3.3-70b-versatile",
    config: {
      role: "Software Engineer",
      experienceLevel: "Mid-Level",
      difficulty: "Medium",
      interviewType: "Technical",
    },
    transcript: [{ speaker: "ai", text: "Tell me about yourself." }],
    internalEvaluations: [],
  });

  assert.equal(report.assessmentStatus, "incomplete");
  assert.equal(report.overallScore, null);
  assert.doesNotThrow(() => evaluationReportSchema.parse(report));
});

test("voiceConfigSchema and wsClientMessageSchema validate payloads strictly", () => {
  const validCfg = voiceConfigSchema.parse({
    role: "Staff Engineer",
    experienceLevel: "Senior",
    difficulty: "Hard",
    interviewType: "Mixed",
    questionLimit: 5,
    durationMinutes: 20,
    useResume: true,
  });
  assert.equal(validCfg.role, "Staff Engineer");

  assert.throws(() => voiceConfigSchema.parse({ role: "" }));
  assert.doesNotThrow(() => wsClientMessageSchema.parse({ type: "barge_in" }));
  assert.doesNotThrow(() => wsClientMessageSchema.parse({ type: "visual_context", summary: "Architecture diagram" }));
  assert.throws(() => wsClientMessageSchema.parse({ type: "unknown_op" }));
});

