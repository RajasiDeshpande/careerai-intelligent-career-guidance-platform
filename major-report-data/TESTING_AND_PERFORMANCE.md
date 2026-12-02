# CareerAI — Testing, Verification & Performance Analysis

## 1. Automated & Live Provider Tests Executed (Current State)

| Test Suite / Check | Command | Scope & Scenarios | Actual Result |
| :--- | :--- | :--- | :--- |
| **Silver Phase Unit Tests** | `npm run test:voice` (`tests/voice-interview.test.mjs`) | 7 unit tests: HMAC ticket signing/tamper/expiry, 10-state FSM + `RECONNECTING`, Deepgram STT accumulation/interim/duplicate guard, sentence chunker, `sanitizeResumeText` PII stripping, incomplete report guard, Zod payload validation | **PASSED (7/7)** in `~556 ms` |
| **Diamond Coding Sandbox Tests** | `node --test tests/diamond-phase.test.mjs` | 4 integration tests: language availability (`JS/Python/C++` available, `Java` unavailable without `javac`), JS deterministic pass/wrong-answer/3s timeout (`TLE`), Python `-I` isolated execution, C++ `g++17` compile + run + compile error | **PASSED (4/4)** in `~6727 ms` |
| **Live Deepgram + Groq Round-Trip** | `node tests/live-provider-check.mjs` | Live streaming Groq (`openai/gpt-oss-20b`), Deepgram TTS (`aura-2-thalia-en`), and Deepgram STT (`nova-3`) round-trip audio recognition | **PASSED** (`Groq TTFT=509 ms`, `TTS FirstByte=1169 ms`, `STT=3861 ms`) |
| **10-Turn Silver Latency Benchmark** | `node tests/voice-benchmark.mjs` | 10 consecutive conversational turns (synthesized candidate speech -> Deepgram STT -> Groq LLM -> Deepgram TTS) | **PASSED (10/10 turns)** after optimization |
| **Authenticated DB + WS E2E Test** | Inline Node E2E run against `npm run dev` | Health `200`, Neon DB session create/read/delete, signed WS connect (`ws://localhost:8001`), opening AI greeting + `612,480` B audio, STT commit, context-aware Groq follow-up + `846,720` B audio, `end_interview` -> DB `INCOMPLETE` persistence | **PASSED** |
| **Prisma Schema Validation** | `npx prisma validate` | Schema syntax & relational integrity | **PASSED** (exit code `0`) |
| **ESLint** | `npm run lint` | Static lint check across project | **PASSED** (0 errors; 3 pre-existing warnings in `cover-letter-generator.jsx` and `cover-letter-list.jsx`) |
| **Production Build** | `npm run build` | Next.js 15.1.4 Webpack production build | **PASSED** (exit code `0`; all 18 routes compiled) |
| **Git Diff Whitespace Check** | `git diff --check` | Trailing whitespace / conflict markers | **PASSED** (exit code `0`) |

---

## 2. Historical Verification Evidence (Earlier Phases)
- **Platinum Phase Provider Fallback Walkthrough (2026-11-30, Browser + Server Logs):**
  1. Normal config: `[CareerAI AI] cover-letter served by Gemini` (`POST /ai-cover-letter/new 200`).
  2. Gemini forced fail: `[CareerAI AI] cover-letter failed with Gemini` -> `[CareerAI AI] cover-letter served by OpenRouter`.
  3. Both providers forced fail: UI showed `"Failed to generate cover letter"`, no DB save.
  4. Normal config restored: `[CareerAI AI] cover-letter served by Gemini`.

---

## 3. Unverified / Blocked Checks (Honest Status)
- **Live Browser E2E with Physical Microphone/Camera & Diamond UI Tabs:** **Not Verified in Browser** during the Silver/Diamond audit because Chrome DevTools remote debugging (`DevToolsActivePort`) was unreachable in this environment.
- **Inngest CLI Reminder Delivery (`sendInterviewReminder`):** Function is implemented and registered on `/api/inngest`, and `scheduleInterview` emits `"interview/scheduled"`, but live Inngest CLI `step.sleepUntil` execution was **Not Executed**.
- **Java Execution in Coding Sandbox:** **Unavailable** on this Windows host because `javac` is not installed (`java.exe` JRE only).

---

## 4. Measured Voice Performance & Optimization Results (`tests/voice-benchmark.mjs`)

### Before Optimization (Baseline)
- Turn 1: `STT = 3099 ms`, `Groq TTFT = 312 ms`, `TTS First Byte = 351 ms`, `Total = 3762 ms`
- Turn 2: `STT = 1873 ms`, `Groq TTFT = 555 ms`, `TTS First Byte = 376 ms`, `Total = 2804 ms`
- Turn 3+: Timed out at `10,000 ms` waiting on STT silence commit.
- **Bottleneck Confirmed:** `DeepgramSTTClient` stacked `endpointing=500ms` with a fixed `minSilenceCommitMs=950ms` post-`speech_final`, plus `createSentenceChunker` waited for 90+ chars on comma clauses.

### After Optimization (10 Consecutive Turns, 2026-12-01)
| Metric | Minimum | Median | P95 | Maximum | Samples |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **STT (Speech End -> Final Transcript)** | `780 ms` | `808 ms` | `1559 ms` | `1559 ms` | 10 |
| **Groq TTFT (`openai/gpt-oss-20b`)** | `414 ms` | `657 ms` | `760 ms` | `760 ms` | 10 |
| **Deepgram TTS (`aura-2-thalia-en`) First Byte** | `365 ms` | `388 ms` | `455 ms` | `455 ms` | 10 |
| **Total (Speech End -> First Audible TTS Byte)** | `1594 ms` | `1866 ms` | `2649 ms` | `2649 ms` | 10 |

- **Benchmark Caveat:** Measured using pre-synthesized 16kHz PCM16 speech fixtures streamed directly to `DeepgramSTTClient` + `streamGroqResponse` + `DeepgramTTSClient` over live provider APIs; browser `AudioWorklet` framing (~`100 ms`), WebSocket LAN hop (`<5 ms`), and Web Audio `Pcm24kPlayer` initial buffer (`20 ms`) add ~`125 ms` in live browser playback.
- **Unmeasured Metrics (Marked "Not Measured"):** Browser memory consumption over extended interviews, camera preview CPU/RAM usage, and browser-side WebSocket initialization latency were not measured due to unavailable Chrome DevTools.

