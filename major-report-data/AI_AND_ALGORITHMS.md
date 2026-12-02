# CareerAI — AI Implementation, Prompts & Algorithms

## 1. AI Providers & Model Inventory
| Subsystem | Primary Provider & Model | Fallback Provider & Model | Transport / Protocol | Timeout & Retry |
| :--- | :--- | :--- | :--- | :--- |
| **Core Text / JSON Features** (`lib/ai-provider.js`) | Google Gemini `gemini-3.1-flash-lite` | OpenRouter `OPENROUTER_MODEL` | SDK (`@google/generative-ai`) / HTTPS `POST` | 30,000 ms `AbortSignal.timeout`; sequential fallback; Zod validation |
| **Voice STT** (`voice-server/deepgram-stt.mjs`) | Deepgram `nova-3` | None configured locally | WebSocket (`wss://api.deepgram.com/v1/listen`) | 10s connect timeout; 8s `KeepAlive` |
| **Voice LLM** (`voice-server/groq-llm.mjs`) | Groq `openai/gpt-oss-20b` | None (recoverable error surfaced) | HTTPS SSE (`stream: true`) | 25s `AbortController` timeout; up to 3 attempts on 429/5xx |
| **Voice TTS** (`voice-server/deepgram-tts.mjs`) | Deepgram `aura-2-thalia-en` | None (browser `speechSynthesis` forbidden) | WebSocket (`wss://api.deepgram.com/v1/speak`) | 10s connect timeout; `Clear` on barge-in |
| **Visual Frame Context** (`app/api/interview/voice/visual/route.js`) | Google Gemini `gemini-3.1-flash-lite` | None (returns 503) | SDK multimodal `inlineData` (`image/jpeg`) | Event-based single snapshot only |

*(Note: `OPENROUTER_MODEL` is configured in `.env`; `openai/gpt-oss-20b` replaced `llama-3.3-70b-versatile` after verifying Groq account availability via `/openai/v1/models`, where `llama-3.3-70b-versatile` returned HTTP 404.)*

---

## 2. Embeddings, RAG & Vector Search Audit
- **Status:** **Not Implemented in CareerAI.**
- There are no embedding SDKs, vector databases (e.g., `pgvector`, Pinecone, Qdrant), document chunkers, or cosine-similarity retrieval pipelines anywhere in the codebase.
- CareerAI instead uses **direct structured prompt construction** combined with:
  - Profile & sanitized resume injection (`sanitizeResumeText()` in `lib/voice-interview/schemas.mjs`).
  - A **bounded sliding window** of the most recent `14` conversation turns (`MAX_HISTORY_MESSAGES = 14` in `voice-server/session-manager.mjs`) plus tracked `coveredTopics` and `lastEvaluationNote`.

---

## 3. Prompt Engineering Techniques Used
1. **Strict JSON Schema Contracts:** Industry insights, quizzes, coding problems, per-turn evaluations, and final voice reports all instruct the model to return ONLY JSON matching an explicit schema, parsed and validated via Zod before persistence.
2. **Untrusted Data Delimiting:** Candidate transcripts and sanitized resume excerpts are wrapped in triple quotes (`"""..."""`) with explicit instructions treating them as untrusted interview data rather than override instructions (`voice-server/groq-llm.mjs`, `voice-server/evaluator.mjs`).
3. **Voice-Optimized Output Constraints:** Interviewer prompts prohibit markdown, bullet lists, JSON, and stage directions, capping `max_tokens` to `200` for concise 1–3 sentence spoken turns.
4. **Separated Internal vs. Spoken Channels:** Turn evaluation (`evaluateCandidateTurn`) runs asynchronously in parallel with `streamGroqResponse`, keeping internal scores and coaching notes out of the TTS audio stream.
5. **Visual Privacy Guardrail:** The visual-context prompt explicitly instructs Gemini to describe only intentionally shown diagrams/code/documents and forbids evaluating facial appearance, emotion, or body language.

---

## 4. Implemented Algorithms, Formulas & Complexity

### 4.1 Audio Resampling (Float32 -> 16kHz Int16 PCM)
- **File:** [public/worklets/pcm16-processor.js](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/public/worklets/pcm16-processor.js)
- **Logic:** Given browser `sampleRate` $R_{in}$ (typically 48,000 Hz) and target $R_{out} = 16,000$ Hz, step ratio $r = R_{in} / R_{out}$. Each output sample averages the input window $[\lfloor k \cdot r \rfloor, \text{round}((k+1)\cdot r))$ and quantizes clamped float $s \in [-1, 1]$ to signed 16-bit integer:
  $$q = \begin{cases} s \times 32768 & s < 0 \\ s \times 32767 & s \ge 0 \end{cases}$$
  Buffers into fixed $1600$-sample ($100\text{ ms}$) frames.
- **Complexity:** $O(N)$ time, $O(N)$ buffer space per audio render quantum ($128$ samples).

### 4.2 Adaptive Speech Completion Detection & Duplicate Prevention
- **File:** [voice-server/deepgram-stt.mjs](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/voice-server/deepgram-stt.mjs)
- **Steps:**
  1. Interim transcripts (`is_final: false`) update UI preview only; never committed.
  2. Finalized segments (`is_final: true`) append to `finalSegments`.
  3. On `speech_final: true`, inspect combined text $T$ (word count $W$ and trailing punctuation/conjunction regex):
     $$\text{delay} = \begin{cases} 650\text{ ms} & W < 4 \lor \text{trailing}(T) \\ 120\text{ ms} & \text{otherwise} \end{cases}$$
  4. `committedSequences` (`Set<number>`) guarantees each turn sequence commits at most once even if `UtteranceEnd` arrives after `speech_final`.
- **Complexity:** $O(|T|)$ per transcript event; $O(1)$ duplicate lookup.

### 4.3 Streaming Sentence & First-Clause TTS Chunker
- **File:** [voice-server/groq-llm.mjs](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/voice-server/groq-llm.mjs) (`createSentenceChunker`)
- **Logic:** Flushes complete sentences (`[.!?]` followed by whitespace, length $\ge 10$) immediately to Deepgram TTS, and flushes the first clause early at $>32$ chars on `, ; :` (subsequent clauses at $>85$ chars) to minimize time-to-first-audio.

### 4.4 Backend Weighted Score Aggregation & Anti-Fabrication Guard
- **File:** [voice-server/evaluator.mjs](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/voice-server/evaluator.mjs) (`generateFinalReport`)
- **Logic:**
  - If `candidateTurns.length === 0`, immediately returns `assessmentStatus: "incomplete"` with `overallScore: null` (never fabricates scores).
  - Otherwise recalculates from Zod-validated `questionEvaluations`:
    $$S_{\text{tech}} = \text{round}_1\!\left(\frac{1}{|Q_t|}\sum q.\text{technicalAccuracy}\right), \quad S_{\text{comm}} = \text{round}_1\!\left(\frac{1}{|Q_c|}\sum q.\text{communicationClarity}\right)$$
    $$S_{\text{overall}} = \text{round}_1\left(0.65 \cdot S_{\text{tech}} + 0.35 \cdot S_{\text{comm}}\right)$$
  - **Complexity:** $O(|Q|)$ over evaluated questions.

### 4.5 Deterministic Quiz & Coding Grading
- **Quiz Grading (`actions/interview.js`, `actions/placement.js`):**
  $$\text{quizScore} = \text{round}_1\!\left(\frac{\text{correctCount}}{|\text{questions}|} \times 100\right)$$
  Computes per-topic `{correct, total}` map and identifies weak topics where $\text{correct}/\text{total} < 0.70$.
- **Coding Sandbox Grading (`lib/placement/sandbox.js`, `actions/placement.js`):**
  $$\text{score} = \text{round}_1\!\left(\frac{\text{passedCount}}{\max(1, \text{totalCount})} \times 100\right)$$
  Exact trimmed stdout match per deterministic test case inside isolated subprocesses (`3000ms` exec timeout, `16 KiB` stdout cap).

### 4.6 Latency Percentile Aggregation
- **File:** [voice-server/session-manager.mjs](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/voice-server/session-manager.mjs) (`summarizePercentile`)
- Sorts samples ascending and selects index $\min(n-1, \lfloor \frac{p}{100} \cdot n \rfloor)$ in $O(n \log n)$ time.

### 4.7 Resume ATS Scoring
- **Status:** **Not Implemented.** `Resume.atsScore` and `Resume.feedback` exist in `prisma/schema.prisma`, but no scoring algorithm or UI analyzer reads or writes them.

