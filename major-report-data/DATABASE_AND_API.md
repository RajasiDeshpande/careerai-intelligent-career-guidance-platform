# CareerAI — Database Design, API Reference & WebSocket Protocol

## 1. Database Overview
- **Engine:** PostgreSQL hosted on Neon Serverless (`ep-still-mouse-b5mk1jy8-pooler.c-7.us-east-2.aws.neon.tech` observed in Prisma migration output; exact credentials omitted).
- **ORM & Adapter:** Prisma `6.2.1` (`prisma-client-js` with `previewFeatures = ["driverAdapters"]`, `@prisma/adapter-neon`, `@neondatabase/serverless` `0.10.4`, `ws` `8.18.3`).
- **Connection Guard (`lib/ws-env.js`, `lib/prisma.js`, `next.config.mjs`):** Forces `WS_NO_BUFFER_UTIL="1"` and `WS_NO_UTF_8_VALIDATE="1"` before `ws` loads and externalizes `ws`/`@neondatabase/serverless` in `next.config.mjs` so Next.js Webpack never stubs `bufferutil` to `{}`.

---

## 2. Migration History (`prisma/migrations/`)
1. `20250114060115_create_models` — Initial `User`, `Assessment`, `Resume`, `CoverLetter`, `IndustryInsight`.
2. `20250114064152_update_user` — Made `User.industry` nullable (`ON DELETE SET NULL`).
3. `20250117091806_update` — Dropped `User.title`.
4. `20250120090020_hh` — Replaced single-question `Assessment` columns with `quizScore`, `questions` (`JSONB[]`), `improvementTip`.
5. `20250120124732_update` — Dropped unique index on `CoverLetter.userId` (allowing 1:N cover letters) and added `companyName`, `jobTitle`, `status`.
6. `20261201054333_add_voice_interview_session` — Added `VoiceInterviewSession` table and indexes `(userId, createdAt)` and `(userId, status)`.
7. `20261201062319_add_diamond_phase_models` — Added `Assessment` analytics columns (`topic`, `difficulty`, `timeLimitSeconds`, `timeSpentSeconds`, `topicBreakdown`, index `(userId, category)`), plus `CodingSubmission` and `ScheduledInterview` tables.

---

## 3. Complete Data Dictionary

### `User`
| Field | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(uuid())` | Primary key |
| `clerkUserId` | `String` | `@unique` | Clerk external user identifier |
| `email` | `String` | `@unique` | User email |
| `name` | `String?` | Nullable | Full name |
| `imageUrl` | `String?` | Nullable | Avatar URL |
| `industry` | `String?` | FK -> `IndustryInsight.industry` | Combined industry-subindustry ID |
| `bio` | `String?` | Nullable | Professional bio |
| `experience` | `Int?` | Nullable | Years of experience |
| `skills` | `String[]` | Array | Skill list |
| `createdAt` / `updatedAt` | `DateTime` | `@default(now())` / `@updatedAt` | Audit timestamps |

### `IndustryInsight`
| Field | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `industry` | `String` | `@unique`, `@@index([industry])` | Industry key |
| `salaryRanges` | `Json[]` | Required | Array of `{role, min, max, median, location?}` |
| `growthRate` | `Float` | Required | Projected growth % |
| `demandLevel` | `String` | Required | `"High"`, `"Medium"`, or `"Low"` |
| `topSkills` | `String[]` | Required | Top demanded skills |
| `marketOutlook` | `String` | Required | `"Positive"`, `"Neutral"`, or `"Negative"` |
| `keyTrends` | `String[]` | Required | Current industry trends |
| `recommendedSkills` | `String[]` | Required | Recommended skills |
| `lastUpdated` / `nextUpdate` | `DateTime` | `@default(now())` / Required | Refresh schedule timestamps |

### `Assessment`
| Field | Type | Constraints / Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `String` | `@id @default(cuid())` | Primary key |
| `userId` | `String` | FK -> `User.id`, indexed | Owner |
| `quizScore` | `Float` | Required | Percentage score (0–100) |
| `questions` | `Json[]` | Required | Graded/pending question objects |
| `category` | `String` | Indexed with `userId` | `"Technical"`, `"Aptitude"`, `"Verbal"`, or `*:Pending` |
| `topic` / `difficulty` | `String?` | Nullable | Topic summary & difficulty |
| `timeLimitSeconds` / `timeSpentSeconds` | `Int?` | Nullable | Timing metadata |
| `topicBreakdown` | `Json?` | Nullable | Per-topic `{correct, total}` counts |
| `improvementTip` | `String?` | Nullable | AI recommendation |

### `Resume` & `CoverLetter`
- **`Resume`:** `id` (cuid), `userId` (`@unique` FK -> `User.id`, 1:1), `content` (`@db.Text`), `atsScore` (`Float?`, unused), `feedback` (`String?`, unused), timestamps.
- **`CoverLetter`:** `id` (cuid), `userId` (FK -> `User.id`, indexed, 1:N), `content`, `jobDescription?`, `companyName`, `jobTitle`, `status` (default `"draft"`), timestamps.

### `VoiceInterviewSession`
- `id` (cuid), `userId` (FK -> `User.id`, cascade delete), `role`, `experienceLevel`, `difficulty`, `interviewType`, `durationMinutes?`, `questionLimit?`, `usedResume` (bool, default `false`), `status` (default `"INITIALIZING"`), `transcript` (`Json[]`), `coveredTopics` (`String[]`), `internalEvaluations` (`Json[]`), `report` (`Json?`), `overallScore?`, `technicalScore?`, `communicationScore?`, `durationSeconds` (default `0`), `latencyMetrics` (`Json?`), `startedAt`, `completedAt?`, timestamps. Indexes: `(userId, createdAt)`, `(userId, status)`.

### `CodingSubmission`
- `id` (cuid), `userId` (FK -> `User.id`, cascade delete), `title`, `topic`, `difficulty`, `language`, `problem` (`Json`), `code` (`@db.Text`), `status` (default `"PENDING"`), `passedCount` (default `0`), `totalCount` (default `0`), `score?`, `executionResults?` (`Json`), `explanation?` (`@db.Text`), timestamps. Index: `(userId, createdAt)`.

### `ScheduledInterview`
- `id` (cuid), `userId` (FK -> `User.id`, cascade delete), `role`, `interviewType`, `experienceLevel`, `difficulty`, `scheduledFor` (`DateTime` UTC), `timeZone`, `durationMinutes` (default `15`), `questionLimit` (default `5`), `topics` (`String[]`), `useResume` (default `false`), `reminderMinutesBefore` (default `15`), `reminderSentAt?`, `status` (default `"SCHEDULED"`), `voiceSessionId?`, timestamps. Indexes: `(userId, scheduledFor)`, `(status, scheduledFor)`.

### Normalization Notes
- Relational ownership (`User` -> 1:N child entities) follows 3NF.
- **Intentional Denormalization:** `questions`, `salaryRanges`, `transcript`, `internalEvaluations`, `report`, `problem`, and `executionResults` are stored as PostgreSQL `JSONB` / `JSONB[]` snapshots so historical assessments, generated coding problems, and interview reports remain immutable even if prompts or templates evolve.

---

## 4. REST API Routes & Server Actions

### REST API Endpoints
1. `GET/POST/PUT /api/inngest` ([app/api/inngest/route.js](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/app/api/inngest/route.js))
   - Serves Inngest functions `generateIndustryInsights` and `sendInterviewReminder`.
2. `POST /api/interview/voice/ticket` ([app/api/interview/voice/ticket/route.js](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/app/api/interview/voice/ticket/route.js))
   - **Auth:** Clerk `auth()` (401 JSON if unauthenticated).
   - **Input:** `voiceConfigSchema` or `{ sessionId }` for reconnect (ownership checked, 403/409). Enforces 12 sessions/hour/user rate limit (429).
   - **Output:** `{ ticket, sessionId, wsUrl }` (60s HMAC-SHA256 ticket).
3. `POST /api/interview/voice/visual` ([app/api/interview/voice/visual/route.js](file:///c:/Users/aishw/Desktop/Projects/MAJOR%201/careerai-intelligent-career-guidance-platform/app/api/interview/voice/visual/route.js))
   - **Auth:** Clerk `auth()` + session ownership check.
   - **Input:** `{ sessionId, imageBase64 }` (max 600KB base64 JPEG).
   - **Output:** `{ summary }` from `gemini-3.1-flash-lite` (or 503 if unavailable).

### Server Actions (`actions/*.js`)
- **`actions/user.js`:** `updateUser(input)`, `getCareerProfile()`, `getUserOnboardingStatus()`.
- **`actions/dashboard.js`:** `getIndustryInsights()`.
- **`actions/resume.js`:** `saveResume(content)`, `getResume()`, `improveWithAI({ current, type })`.
- **`actions/cover-letter.js`:** `generateCoverLetter(data)`, `getCoverLetters()`, `getCoverLetter(id)`, `updateCoverLetter(id, content)`, `deleteCoverLetter(id)`.
- **`actions/interview.js`:** `generateQuiz()`, `saveQuizResult(attemptId, answers)`, `getAssessments()`.
- **`actions/voice-interview.js`:** `getVoiceInterviewContext()`, `getVoiceInterviews()`, `getVoiceInterviewById(id)`.
- **`actions/placement.js`:** `generatePlacementQuiz(input)`, `submitPlacementQuiz({ attemptId, answers, timeSpentSeconds })`, `getPlacementDashboardData()`, `generateCodingProblem({ topic, difficulty })`, `runCodingSubmission({ submissionId, language, code, mode })`.
- **`actions/schedule.js`:** `scheduleInterview(input)`, `getScheduledInterviews()`, `rescheduleInterview({ id, scheduledForIso, timeZone })`, `cancelScheduledInterview(id)`, `markScheduledInterviewJoined(id)`.

---

## 5. Voice WebSocket Protocol (`ws://localhost:8001`)
- **HTTP Health Check:** `GET /health` -> `{ status: "ok", activeSessions, providersConfigured, missingConfig }`.
- **Handshake:** `ws://localhost:8001?ticket=<base64urlPayload>.<hmacSig>` (origin checked, 64 KiB `maxPayload`, 25s heartbeat ping/pong).
- **Binary Frames:**
  - Client -> Server: 16kHz mono `Int16` PCM microphone audio.
  - Server -> Client: 24kHz mono `Int16` PCM synthesized AI speech.
- **Client -> Server JSON (`wsClientMessageSchema`):** `ping`, `pause`, `resume`, `end_interview`, `barge_in`, `playback_ended`, `speech_ended_client`, `visual_context`.
- **Server -> Client JSON:** `session_attached`, `state_change`, `ai_response_start`, `ai_text_delta`, `tts_flushed`, `clear_audio`, `stt_transcript`, `vad_speech_started`, `transcript_committed`, `latency_sample`, `error`, `interview_completed`, `pong`.

