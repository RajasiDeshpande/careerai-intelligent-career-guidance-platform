# CareerAI — Complete Major Project Report Data Pack

Generated from direct source code audit of `ai-career-coach` (CareerAI).

---

# CareerAI â€” Project Master Technical Data

## 1. Project Overview
- **Official Name:** `ai-career-coach` (`package.json:2`), branded in UI and documentation as **CareerAI** (`app/layout.js:9`, `README.md:51`).
- **Project Domain:** AI-Powered Career Guidance, Placement Preparation, and Real-Time Conversational Mock Interview Platform (EdTech / CareerTech / Full-Stack Web & Real-Time Voice AI).
- **Problem Statement (Inferred from README & implemented modules):** Job seekers and graduating CSE/engineering candidates lack affordable, personalized, continuous tools to benchmark role salaries, create structured ATS-ready resumes and tailored cover letters, practice aptitude/technical/coding/verbal placement assessments, and rehearse realistic spoken interviews with adaptive follow-up questions.
- **Main Objectives:**
  1. Deliver real-time industry salary benchmarks, growth outlook, and skill recommendations tailored to 20+ industries (`data/industries.js`, `actions/dashboard.js`).
  2. Provide a dual-mode Resume Builder (Form <-> Markdown + AI bullet rewriting + A4 PDF export) and AI Cover Letter suite (`actions/resume.js`, `actions/cover-letter.js`).
  3. Provide a 4-category Placement Preparation Hub (Aptitude, Technical, isolated Coding Sandbox, Verbal Ability) with category-isolated analytics (`actions/placement.js`, `lib/placement/sandbox.js`).
  4. Provide a low-latency, real-time conversational AI Voice & Video Interviewer with barge-in interruption, reactive ChatGPT-inspired voice orb, structured evaluation reports, and Inngest-backed interview scheduling (`voice-server/*`, `actions/schedule.js`).
- **Target Users:** University students preparing for campus placements, software/AI engineers, and career transitioners across the industries in `data/industries.js`.
- **Current Development Status:** Phases 1â€“6, Golden Phase, Platinum Phase, and Silver Phase Optimization are implemented and verified; Diamond Phase is implemented and verified at the schema/sandbox/build/unit level, with live browser click-through pending physical browser/Inngest-CLI verification.

---

## 2. Complete Technology Stack (Actual `package.json` Versions)

### Frontend
- **Framework / Language:** Next.js `15.1.4` (App Router), React `19.0.0`, React DOM `19.0.0`, JavaScript (ES Modules, `@/*` path alias via `jsconfig.json`).
- **Styling & UI:** Tailwind CSS `3.4.1`, `tailwindcss-animate` `1.0.7`, `clsx` `2.1.1`, `tailwind-merge` `2.6.0`, `class-variance-authority` `0.7.1`, `next-themes` `0.4.4`, Radix UI primitives (`accordion`, `alert-dialog`, `dialog`, `dropdown-menu`, `label`, `progress`, `radio-group`, `select`, `tabs`), `lucide-react` `0.471.1`, `sonner` `1.7.1`, `react-spinners` `0.15.0`.
- **Forms, Validation, Markdown & Charts:** `react-hook-form` `7.54.2`, `@hookform/resolvers` `3.10.0`, `zod` `3.24.1`, `@uiw/react-md-editor` `4.0.5`, `react-markdown` `9.0.3`, `recharts` `2.15.0`, `date-fns` `4.1.0`, `html2pdf.js` `0.10.2`.
- **Audio & Camera:** Native Web Audio API (`AudioContext`, `AudioWorkletNode` via `public/worklets/pcm16-processor.js`, `AnalyserNode`, `AudioBufferSourceNode`) and WebRTC `navigator.mediaDevices.getUserMedia` / `enumerateDevices`.

### Backend & Real-Time Services
- **Web Server / RPC:** Next.js 15 Server Actions (`actions/*.js`) and Route Handlers (`app/api/*`).
- **WebSocket Voice Server:** Standalone Node.js `ws` `8.18.3` server (`voice-server/server.mjs`) on port `8001`.
- **Background Jobs:** `inngest` `3.29.3` (`/api/inngest` serving `generateIndustryInsights` cron and `sendInterviewReminder` event handler).
- **Coding Sandbox:** Node.js `child_process.spawn` running isolated OS subprocesses (`node`, `py`/`python`, `g++`).

### Database & AI
- **Database:** PostgreSQL hosted on Neon Serverless, `@neondatabase/serverless` `0.10.4`, `@prisma/adapter-neon` `6.2.1`, `prisma` `6.2.1`, `@prisma/client` `6.2.1`.
- **AI Services:** `@google/generative-ai` `0.21.0` (`gemini-3.1-flash-lite`), OpenRouter (`OPENROUTER_MODEL` fallback), Groq (`openai/gpt-oss-20b` streaming LLM), Deepgram (`nova-3` streaming STT, `aura-2-thalia-en` streaming TTS).
- **RAG / Embeddings:** Not implemented in this codebase.

### Authentication, Security & Tooling
- **Auth:** `@clerk/nextjs` `6.9.10`, `@clerk/themes` `2.2.5` (edge `clerkMiddleware` + server `auth()` / `currentUser()`).
- **Testing & Lint:** Node.js `node:test` built-in runner (`v24.11.0`), ESLint `9` (`eslint-config-next` `15.1.4`), `npm` `11.6.1`, Git.

---

## 3. Functional & Non-Functional Requirements
- **Functional Requirements:** Clerk sign-in/up; industry onboarding; market insight visualization; Form/Markdown resume editing & PDF export; cover letter CRUD + AI drafting; Aptitude/Technical/Verbal timed/untimed quizzes with server-side grading; Coding sandbox execution; Live AI voice/video interview with barge-in, pause/resume, transcript, and structured evaluation report; Interview scheduling with timezone conversion and reminders.
- **Non-Functional Requirements:**
  - *Performance (Verified):* `1.87s` median voice response (`1594ms` min, `2649ms` P95 in 10-turn benchmark); `3000ms` coding execution cap.
  - *Security (Verified):* Clerk route protection, server-side ownership `userId` filtering, 60s HMAC-SHA256 WebSocket tickets, Origin validation, 64 KiB payload limits, resume PII redaction (`sanitizeResumeText`), isolated sandbox temp dirs with stripped env.
  - *Privacy (Verified):* Raw microphone audio and camera frames are not persisted; visual context sharing is opt-in and event-based.
  - *Zero-Cost Operation:* Free-tier Clerk/Neon/Inngest/Gemini/OpenRouter/Groq; **finite promotional free credits** on Deepgram.

---

## 4. Hardware & Software Requirements
- **Verified Runtime Host:** Windows OS (or Linux/macOS), Node.js `v24.11.0` (minimum `v18.18+`/`v20+`), `npm` `11.6.1`, Python 3 (`py`/`python`) and `g++` (`C++17`) for Python/C++ coding sandbox, optional JDK `javac` for Java.
- **Client Hardware:** Modern Chromium/Firefox/Edge browser supporting Web Audio `AudioWorklet`, WebSocket, microphone (`16kHz+`), and optional webcam (`640x480`), plus broadband internet for cloud APIs.
- **Required Env Variable Names (Values Omitted):** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `DEEPGRAM_API_KEY`, `DEEPGRAM_STT_MODEL`, `DEEPGRAM_TTS_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`, `VOICE_SERVER_PORT`, `NEXT_PUBLIC_VOICE_WS_URL`.

---

## 5. Feasibility & Cost Analysis
- **Permanently Free & Open-Source Components:** Next.js, React, Tailwind, Radix UI, Prisma, `ws`, Node.js, Python 3, `g++`, `html2pdf.js`, Recharts.
- **Free-Tier Managed Services:** Clerk (free developer tier), Neon PostgreSQL (serverless free tier), Inngest (free tier), Google Gemini & OpenRouter & Groq (free-tier rate-limited APIs).
- **Finite Promotional Credit Dependency:** **Deepgram (`nova-3` STT & `aura-2-thalia-en` TTS)** operates on finite free promotional credits and requires billing or local replacement (e.g., Faster-Whisper + Kokoro TTS, not yet installed in this repo) once credits exhaust.

---

## 6. Software Engineering Methodologies & Trade-offs (Retrospective Analysis)
- **Architectural Trade-offs (ATAM / CBAM / ADD Lens):**
  1. *Separate Node.js WebSocket Server vs. Next.js API Routes:* Next.js App Router serverless functions cannot maintain long-lived stateful audio sockets; splitting `voice-server/` (`ws`) added dual-process orchestration (`scripts/dev-all.mjs`) in exchange for reliable full-duplex streaming, `365msâ€“455ms` TTS chunk forwarding, and explicit FSM state control.
  2. *Subprocess Sandbox vs. Docker/Paid APIs:* Running `node --max-old-space-size=128`, `python -I`, and `g++` in `os.tmpdir()` achieves zero-cost deterministic grading (`<3s`), trading container-level kernel isolation (no Docker cgroups) for zero deployment cost.
  3. *JSONB Snapshots vs. Normalized Question/Report Tables:* Storing `questions`, `transcript`, and `report` as `JSONB` preserves exact historical records without schema churn, trading fine-grained SQL analytics across individual question rows.

---

## 7. Annotated Project Directory Tree
```text
careerai-intelligent-career-guidance-platform/
â”œâ”€â”€ actions/                  # Next.js Server Actions (user, dashboard, resume, cover-letter, interview, voice-interview, placement, schedule)
â”œâ”€â”€ app/                      # Next.js 15 App Router pages, layouts, and API routes
â”‚   â”œâ”€â”€ (auth)/               # Clerk sign-in & sign-up routes
â”‚   â”œâ”€â”€ (main)/               # Authenticated portal (dashboard, onboarding, resume, ai-cover-letter, interview, interview/voice)
â”‚   â”œâ”€â”€ algonauts/            # Public Team AlgoNauts page with page-scoped CSS module
â”‚   â”œâ”€â”€ api/                  # /api/inngest, /api/interview/voice/ticket, /api/interview/voice/visual
â”‚   â””â”€â”€ lib/                  # Zod schemas, markdown & industry profile helpers
â”œâ”€â”€ components/               # Header (Growth Tools dropdown), Hero, InterviewPreview, ThemeProvider, ui/* primitives
â”œâ”€â”€ data/                     # Static datasets (industries.js, features.js, faqs.js, howItWorks.js, testimonial.js)
â”œâ”€â”€ hooks/                    # use-fetch.js hook
â”œâ”€â”€ lib/                      # Prisma client, ws-env guard, ai-provider fallback router, Inngest client/functions, placement/sandbox.js, voice-interview/schemas.mjs & ticket.mjs
â”œâ”€â”€ prisma/                   # schema.prisma & 7 PostgreSQL migrations
â”œâ”€â”€ public/                   # Logos, preview images, team photos, and public/worklets/pcm16-processor.js
â”œâ”€â”€ scripts/                  # dev-all.mjs unified startup runner
â”œâ”€â”€ tests/                    # voice-interview.test.mjs, diamond-phase.test.mjs, live-provider-check.mjs, voice-benchmark.mjs
â””â”€â”€ voice-server/             # Standalone WebSocket voice server (server.mjs, session-manager.mjs, state-machine.mjs, deepgram-stt.mjs, groq-llm.mjs, deepgram-tts.mjs, evaluator.mjs, config.mjs, prisma.mjs)
```

---

# CareerAI â€” Feature Inventory, Development History & Limitations

## 1. Complete Feature Inventory (Audited Against Source Code)

| Feature | Status | Route / Entry Point | Backend / AI / DB Models | Notes & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Landing Page** | Implemented | `/` (`app/page.js`) | Static `data/*` | "Watch Demo" button in `HeroSection` is intentionally `disabled` ("Demo coming soon"). |
| **Auth & User Sync** | Implemented | `/sign-in`, `/sign-up`, `middleware.js` | Clerk + `lib/checkUser.js` -> `User` | `Header` syncs user lazily; fallback `checkUser()` added to interview/voice actions to avoid first-login races. |
| **Onboarding & Profile Edit** | Implemented | `/onboarding`, `/dashboard/profile` | `actions/user.js` -> `User`, `IndustryInsight` | Validates against predefined `data/industries.js`. |
| **Industry Insights & Career Guidance** | Implemented | `/dashboard` | `actions/dashboard.js`, `lib/industry-insights.js` -> `IndustryInsight` | Gemini/OpenRouter JSON validated via Zod; deterministic fallback flagged via `isFallback`. |
| **Weekly Market Refresh Cron** | Implemented | `/api/inngest` | `lib/inngest/function.js` (`0 0 * * 0`) | Step-isolated per industry. |
| **AI Resume Builder & PDF Export** | Implemented | `/resume` | `actions/resume.js`, `resume-content.js` -> `Resume` | Bidirectional Form <-> Markdown sync + client-side A4 `html2pdf.js`. |
| **AI Resume Bullet Improvement** | Implemented | `/resume` (`EntryForm`) | `actions/resume.js` (`improveWithAI`) | Gemini/OpenRouter paragraph rewrite. |
| **AI Resume Analyzer / ATS Scoring** | **Not Implemented** | None | `Resume.atsScore`, `Resume.feedback` unused in `schema.prisma` | Schema columns exist from initial migration but no UI or scoring logic exists. |
| **AI Cover Letter Suite** | Implemented | `/ai-cover-letter`, `/new`, `/[id]` | `actions/cover-letter.js` -> `CoverLetter` | Generate, list, preview (HTML-sanitized), edit/save (`updateCoverLetter`), delete. |
| **Technical MCQ Interview (`/interview/mock`)** | Implemented | `/interview/mock` | `actions/interview.js` -> `Assessment` | Pending-attempt UUID grading, 10-question fallback, AI tip. |
| **Aptitude Preparation** | Implemented (Unverified in live UI) | `/interview` (`PlacementHub`) | `actions/placement.js` -> `Assessment` | 11 quantitative/logical topics, timed/untimed, server-side grading & breakdown. |
| **Enhanced Technical Preparation** | Implemented (Unverified in live UI) | `/interview` (`PlacementHub`) | `actions/placement.js` -> `Assessment` | Role/industry/skills-personalized + custom topic. |
| **Coding Questions & Sandbox** | Implemented (Sandbox verified 4/4) | `/interview` (`PlacementHub`) | `actions/placement.js`, `lib/placement/sandbox.js` -> `CodingSubmission` | JS/Python/C++ execute in isolated temp subprocesses; Java marked Unavailable without `javac`. |
| **Verbal Ability Preparation** | Implemented (Unverified in live UI) | `/interview` (`PlacementHub`) | `actions/placement.js` -> `Assessment` | 9 verbal topics including reading passages. |
| **Unified Category Analytics** | Implemented (Unverified in live UI) | `/interview` | `getPlacementDashboardData()` | Strictly separates Aptitude, Technical, Coding, Verbal, and Voice metrics. |
| **Live AI Voice Interview** | Implemented & Pipeline Verified | `/interview/voice` | `voice-server/*`, `/api/interview/voice/ticket` -> `VoiceInterviewSession` | Deepgram `nova-3` STT -> Groq `openai/gpt-oss-20b` -> Deepgram `aura-2-thalia-en` TTS, `AudioWorklet`, barge-in, 10-state FSM, `VoiceOrb`. |
| **Candidate Camera & Visual Context** | Implemented (Unverified in live browser) | `/interview/voice` | `CameraManager`, `/api/interview/voice/visual` (`gemini-3.1-flash-lite`) | Independent of voice state; opt-in single-frame snapshot; never scores appearance. |
| **Interview Scheduling & Reminders** | Implemented (Inngest CLI unverified) | `/interview/voice` (Schedule tab) | `actions/schedule.js`, `lib/inngest/function.js` -> `ScheduledInterview` | UTC storage, timezone display, countdown, join-with-saved-prefs, reschedule, cancel, `MISSED` auto-transition, idempotent reminder delivery. |
| **Team AlgoNauts Page** | Implemented | `/algonauts` | `app/algonauts/page.jsx`, `algonauts.module.css` | Golden Phase CSESync-inspired dark neon card design & team photos. |

---

## 2. Phase-Wise Development History (From Git Log & Source Audit)
- **Initial Foundation & Phases 1â€“6 (`df6f358` â€“ `f0ac784`, Oct 2026; `dfd9d60`, Nov 2026):** Core Next.js 15 + Clerk + Neon/Prisma schema (`User`, `Assessment`, `Resume`, `CoverLetter`, `IndustryInsight`), onboarding, industry dashboard, resume builder, cover letters, mock MCQ quiz, Inngest cron, and README.
- **Golden & Platinum Phases (`1e2b55b`, 2026-11-30):** Multi-provider `lib/ai-provider.js` (Gemini primary + OpenRouter fallback with Zod validation), cover letter Markdown editing + HTML sanitization, atomic pending-attempt quiz grading, Resume `resume-content.js` parser & A4 PDF styling, `StatsCards` latest-score fix, and restyled `/algonauts` Golden Phase UI.
- **Silver Phase (`6355261` + optimization in `867fa60`, 2026-12-01):** Standalone `ws` voice server (`voice-server/`), 60s HMAC ticket auth, Deepgram STT/TTS + Groq streaming, `AudioWorkletNode`, `CameraManager`, `VoiceOrb`, `VoiceInterviewSession` migration, `bufferUtil.mask` / Webpack / `DEP0190` / `.mjs` runtime fixes, and STT/LLM latency optimization (`1866 ms` median).
- **Diamond Phase (`867fa60`, 2026-12-01):** Additive `Assessment` analytics columns, `CodingSubmission` & `ScheduledInterview` models, 4-category Placement Hub (`Aptitude`, `Technical`, `Coding` sandbox, `Verbal`), and Interview Scheduling + Inngest `sendInterviewReminder`.

---

## 3. Limitations & Future Scope
- **Limitations:**
  - Deepgram relies on finite free promotional credits; local Whisper/Kokoro fallback is not installed.
  - Voice sessions reside in memory on `voice-server`; reconnect recovery does not survive a voice-server process restart.
  - Coding sandbox uses OS subprocess isolation rather than Linux/Docker cgroups, and Java requires installing a JDK (`javac`).
  - Browser E2E click-through with physical mic/camera and Inngest CLI reminders remain unverified due to Chrome remote debugging unavailability in this session.
- **Realistic Future Scope:**
  - Implement actual ATS Resume Scoring & keyword gap analysis populating `Resume.atsScore` and `Resume.feedback`.
  - Add local Faster-Whisper / Kokoro TTS / Ollama fallback containers and Docker-based coding sandbox isolation.
  - Wire Inngest cloud/email/push notifications for scheduled interview reminders.

---

# CareerAI â€” Software Architecture & UML Diagrams

## 1. Architectural Style & Patterns
Our CareerAI platform uses a **modular hybrid clientâ€“server architecture**:
1. **Next.js 15 App Router Monolith (Web + Server Actions + REST Webhooks):** Handles SSR, edge authentication middleware (`middleware.js`), Server Actions (`actions/*.js`), and webhook/ticket HTTP handlers (`app/api/*`).
2. **Dedicated Persistent WebSocket Micro-Service (`voice-server/`):** Because standard serverless/App Router HTTP routes do not reliably sustain stateful full-duplex audio WebSockets, `voice-server/server.mjs` runs as an independent Node.js process on port `8001` (`scripts/dev-all.mjs` starts both together in local development).
3. **AI Provider Router (`lib/ai-provider.js`):** Chain-of-Responsibility fallback router across Google Gemini (`gemini-3.1-flash-lite`) and OpenRouter, enforcing identical Zod output schemas across providers.
4. **Event-Driven Background Orchestration (`lib/inngest/*`):** Inngest serverless workflow engine handling weekly `IndustryInsight` refreshes (`cron: 0 0 * * 0`) and delayed scheduled interview reminders (`interview/scheduled`).
5. **Isolated Subprocess Sandbox (`lib/placement/sandbox.js`):** Spawns OS child processes per test case inside isolated `os.tmpdir()` directories with minimal environment variables, output caps, and timeouts.

---

## 2. All 22 UML, DFD, Sequence, Activity & Architecture Diagrams

### Diagram 1: Overall System Architecture Diagram
- **Actors/Components:** Candidate Browser, Clerk Edge Auth, Next.js 15 App Router, Server Actions, REST APIs, Voice WebSocket Server, Isolated Coding Sandbox, Prisma ORM, Neon PostgreSQL, Inngest, Google Gemini, OpenRouter, Deepgram STT/TTS, Groq LLM.
```mermaid
flowchart TB
    Browser["Candidate Browser (React 19 + Web AudioWorklet + WebRTC Camera)"]
    Clerk["Clerk Auth (Edge Middleware + Session)"]
    Next["Next.js 15 App Router (Port 3000)"]
    Actions["Server Actions (actions/*)"]
    API["REST Routes (/api/inngest, /api/interview/voice/*)"]
    Sandbox["Isolated Coding Sandbox (Node / Python / g++)"]
    VoiceSrv["Voice WebSocket Server (ws://localhost:8001)"]
    AIRouter["AI Provider Router (lib/ai-provider.js)"]
    Prisma["Prisma ORM 6.2.1 (Neon Adapter)"]
    DB[("Neon Serverless PostgreSQL")]
    Inngest["Inngest Workflow Engine"]
    Gemini["Google Gemini (gemini-3.1-flash-lite)"]
    OpenRouter["OpenRouter API"]
    Groq["Groq Streaming LLM (openai/gpt-oss-20b)"]
    DG_STT["Deepgram Streaming STT (nova-3)"]
    DG_TTS["Deepgram Streaming TTS (aura-2-thalia-en)"]

    Browser -->|HTTPS| Clerk --> Next
    Next --> Actions
    Next --> API
    Actions --> AIRouter
    Actions --> Sandbox
    Actions --> Prisma
    API --> Prisma
    API -->|HMAC Ticket| Browser
    Browser <-->|WSS Audio & Control| VoiceSrv
    VoiceSrv -->|Stream PCM16| DG_STT
    VoiceSrv -->|Stream Prompt| Groq
    VoiceSrv -->|Stream Text| DG_TTS
    VoiceSrv --> Prisma
    AIRouter -->|Primary| Gemini
    AIRouter -->|Fallback| OpenRouter
    API -->|Visual Frame| Gemini
    Inngest <-->|/api/inngest| API
    Prisma <-->|WebSocket Pool| DB
```

### Diagram 2: Use Case Diagram (PlantUML)
```plantuml
@startuml
left to right direction
actor "Candidate" as User
actor "Inngest Scheduler" as Cron

rectangle "CareerAI Platform" {
  usecase "Sign Up / Sign In (Clerk)" as UC1
  usecase "Complete Onboarding & Edit Profile" as UC2
  usecase "View Industry & Salary Insights" as UC3
  usecase "Build Resume & Export PDF" as UC4
  usecase "Improve Resume Bullets with AI" as UC5
  usecase "Generate, Edit & Delete Cover Letters" as UC6
  usecase "Practice Aptitude / Technical / Verbal Quizzes" as UC7
  usecase "Solve & Run Coding Problems in Sandbox" as UC8
  usecase "Conduct Live AI Voice & Video Interview" as UC9
  usecase "Schedule Interview & Receive Reminders" as UC10
  usecase "Refresh Weekly Industry Data" as UC11
}

User --> UC1
User --> UC2
User --> UC3
User --> UC4
User --> UC5
User --> UC6
User --> UC7
User --> UC8
User --> UC9
User --> UC10
Cron --> UC11
Cron --> UC10
@enduml
```

### Diagram 3: DFD Level 0 â€” Context Diagram
```mermaid
flowchart LR
    Candidate["Candidate"]
    Platform["0.0 CareerAI Intelligent Career Guidance Platform"]
    Clerk["Clerk Identity Provider"]
    AI["External AI Services (Gemini, OpenRouter, Groq, Deepgram)"]
    DB[("Neon PostgreSQL")]

    Candidate -->|Profile, Resume Inputs, Voice/Video, Quiz Answers, Code| Platform
    Platform -->|Insights, PDF Resume, Cover Letters, Voice Audio, Reports| Candidate
    Platform <-->|Auth Tokens & User Identity| Clerk
    Platform <-->|Prompts, Audio Streams, Completions| AI
    Platform <-->|User, Assessment, Coding, Voice, Schedule Records| DB
```

### Diagram 4: DFD Level 1 â€” Complete System
```mermaid
flowchart TD
    U["Candidate"]
    P1["1.0 Auth & Onboarding (middleware.js, actions/user.js)"]
    P2["2.0 Industry Intelligence (actions/dashboard.js, Inngest)"]
    P3["3.0 Resume & Cover Letter Suite (actions/resume.js, actions/cover-letter.js)"]
    P4["4.0 Placement Prep & Sandbox (actions/placement.js, actions/interview.js, sandbox.js)"]
    P5["5.0 Live Voice AI & Evaluation (voice-server/*)"]
    P6["6.0 Scheduling & Reminders (actions/schedule.js, Inngest)"]
    DS1[("D1: User & IndustryInsight")]
    DS2[("D2: Resume & CoverLetter")]
    DS3[("D3: Assessment & CodingSubmission")]
    DS4[("D4: VoiceInterviewSession & ScheduledInterview")]

    U -->|Credentials & Profile| P1 --> DS1
    P1 -->|Industry ID| P2 <--> DS1
    P2 -->|Market Trends| U
    U -->|Resume & Job Details| P3 <--> DS2
    U -->|Quiz Answers & Code| P4 <--> DS3
    U <-->|Mic PCM16, Camera Frame, Voice Audio| P5 <--> DS4
    U -->|Schedule Preferences| P6 <--> DS4
```

### Diagram 5: DFD Level 2 â€” AI Resume Builder
```mermaid
flowchart LR
    U["Candidate"]
    F1["3.1 Contact & Section Form Editor (resume-builder.jsx)"]
    F2["3.2 Bullet AI Enhancement (actions/resume.js -> improveWithAI)"]
    F3["3.3 Markdown Sync & Parser (resume-content.js)"]
    F4["3.4 Persistence & PDF Export (saveResume, html2pdf.js)"]
    DB[("Resume Table")]
    AI["Gemini / OpenRouter"]

    U -->|Form Edits| F1 --> F3
    U -->|Draft Description| F2 --> AI -->|Improved Text| F1
    F3 -->|Normalized Markdown| F4
    F4 -->|Upsert| DB
    F4 -->|A4 PDF Download| U
```

### Diagram 6: DFD Level 2 â€” Live AI Interview
```mermaid
flowchart LR
    U["Candidate Mic & Camera"]
    F1["5.1 AudioWorklet & Camera Capture (voice-audio.js)"]
    F2["5.2 Ticket Auth & Ownership Check (/api/interview/voice/ticket)"]
    F3["5.3 Deepgram STT (nova-3)"]
    F4["5.4 Session Manager & FSM (session-manager.mjs)"]
    F5["5.5 Groq Streaming LLM (openai/gpt-oss-20b)"]
    F6["5.6 Deepgram TTS (aura-2-thalia-en)"]
    F7["5.7 Evaluator & Report Persistence (evaluator.mjs)"]
    DB[("VoiceInterviewSession")]

    U --> F1 -->|PCM16 16kHz| F4
    F2 -->|Signed Ticket| F4
    F4 -->|Audio Stream| F3 -->|Final Utterance| F4
    F4 -->|Prompt + History| F5 -->|Phrase Chunks| F6 -->|PCM16 24kHz| F1
    F4 -->|Completed Transcript| F7 --> DB
```

### Diagram 7: DFD Level 2 â€” Interview Preparation (Diamond Phase)
```mermaid
flowchart LR
    U["Candidate"]
    P1["4.1 Category Configurator (placement-hub.jsx)"]
    P2["4.2 AI Question / Problem Generator (actions/placement.js)"]
    P3["4.3 Secure Quiz Grader (submitPlacementQuiz)"]
    P4["4.4 Isolated Code Sandbox (lib/placement/sandbox.js)"]
    P5["4.5 Category Analytics Aggregator (getPlacementDashboardData)"]
    DB[("Assessment & CodingSubmission")]

    U --> P1 --> P2 --> DB
    U -->|MCQ Answers| P3 --> DB
    U -->|Source Code| P4 -->|Test Case Results| DB
    DB --> P5 -->|Isolated Category Metrics| U
```

### Diagram 8: Entity Relationship Diagram
```mermaid
erDiagram
    User ||--o{ Assessment : takes
    User ||--o| Resume : owns
    User ||--o{ CoverLetter : authors
    User ||--o{ VoiceInterviewSession : conducts
    User ||--o{ CodingSubmission : submits
    User ||--o{ ScheduledInterview : schedules
    IndustryInsight ||--o{ User : categorizes

    User {
        string id PK
        string clerkUserId UK
        string email UK
        string industry FK
        int experience
        string[] skills
    }
    IndustryInsight {
        string id PK
        string industry UK
        json[] salaryRanges
        float growthRate
        string demandLevel
        string marketOutlook
    }
    Assessment {
        string id PK
        string userId FK
        float quizScore
        string category
        string topic
        string difficulty
        json topicBreakdown
    }
    Resume {
        string id PK
        string userId FK
        string content
        float atsScore
        string feedback
    }
    CoverLetter {
        string id PK
        string userId FK
        string companyName
        string jobTitle
        string status
    }
    VoiceInterviewSession {
        string id PK
        string userId FK
        string role
        string status
        json[] transcript
        json report
        float overallScore
    }
    CodingSubmission {
        string id PK
        string userId FK
        string title
        string language
        string status
        float score
    }
    ScheduledInterview {
        string id PK
        string userId FK
        string role
        datetime scheduledFor
        string timeZone
        string status
        datetime reminderSentAt
    }
```

### Diagram 9: Conceptual Domain Class Diagram
```mermaid
classDiagram
    class VoiceInterviewSessionManager {
      +string sessionId
      +InterviewStateMachine sm
      +DeepgramSTTClient stt
      +DeepgramTTSClient tts
      +initialize()
      +handleClientAudio(pcmBuffer)
      +handleBargeIn()
      +pauseInterview()
      +resumeInterview()
      +finishInterview(reason)
    }
    class InterviewStateMachine {
      +string state
      +canTransition(nextState)
      +transition(nextState)
    }
    class DeepgramSTTClient {
      +connect()
      +sendAudio(pcmBuffer)
      +resetTurnBuffer()
      +close()
    }
    class DeepgramTTSClient {
      +connect()
      +speak(text)
      +flush()
      +clear()
      +close()
    }
    VoiceInterviewSessionManager *-- InterviewStateMachine
    VoiceInterviewSessionManager *-- DeepgramSTTClient
    VoiceInterviewSessionManager *-- DeepgramTTSClient
```

### Diagram 10: Component Diagram
```mermaid
flowchart LR
    subgraph Client["Browser Client"]
      Header["components/header.jsx"]
      DashView["dashboard-view.jsx"]
      ResumeUI["resume-builder.jsx"]
      PlaceHub["placement-hub.jsx"]
      VoiceRoom["voice-interview-room.jsx + VoiceOrb"]
    end
    subgraph Server["Next.js App Server"]
      Middleware["middleware.js"]
      ServerActions["actions/*.js"]
      TicketAPI["/api/interview/voice/ticket"]
      VisualAPI["/api/interview/voice/visual"]
      InngestAPI["/api/inngest"]
    end
    subgraph VoiceNode["Voice Server (Node.js)"]
      WS["server.mjs"]
      SM["session-manager.mjs"]
      Eval["evaluator.mjs"]
    end
    Client --> Middleware --> ServerActions
    Client --> TicketAPI
    Client --> VisualAPI
    Client <--> WS --> SM --> Eval
```

### Diagram 11: Deployment Diagram (PlantUML)
```plantuml
@startuml
node "Candidate Browser" {
  component "Next.js Client + AudioWorklet + WebRTC"
}
node "Web Application Server (Node.js :3000)" {
  component "Next.js 15 App Router & Server Actions"
  component "Code Sandbox Subprocesses (Node/Python/g++)"
}
node "Voice WebSocket Server (Node.js :8001)" {
  component "ws Server + Session Manager"
}
cloud "Managed Cloud Services" {
  database "Neon Serverless PostgreSQL"
  component "Clerk Auth"
  component "Inngest Cloud/Dev"
  component "Google Gemini & OpenRouter"
  component "Groq & Deepgram"
}
"Candidate Browser" --> "Web Application Server (Node.js :3000)" : HTTPS / RSC
"Candidate Browser" <--> "Voice WebSocket Server (Node.js :8001)" : WS / WSS
"Web Application Server (Node.js :3000)" --> "Neon Serverless PostgreSQL" : Prisma Neon Pool
"Voice WebSocket Server (Node.js :8001)" --> "Neon Serverless PostgreSQL" : Prisma Neon Pool
@enduml
```

### Diagram 12: Activity Diagram â€” User Onboarding
```mermaid
flowchart TD
    Start([User Signs In via Clerk]) --> Check{Industry Set?}
    Check -- Yes --> Dash[Redirect to /dashboard]
    Check -- No --> Form[Render OnboardingForm]
    Form --> Input[Select Industry, Sub-Industry, Experience, Skills, Bio]
    Input --> Validate{Zod & Industry Valid?}
    Validate -- No --> Error[Show Validation Error] --> Input
    Validate -- Yes --> InsightCheck{IndustryInsight Exists?}
    InsightCheck -- No --> GenAI[Generate AI Insights with Fallback]
    InsightCheck -- Yes --> Tx
    GenAI --> Tx[Prisma $transaction: Upsert Insight + Update User]
    Tx --> Revalidate[Revalidate /, /dashboard, /dashboard/profile] --> Dash
```

### Diagram 13: Activity Diagram â€” Resume Generation & Export
```mermaid
flowchart TD
    Open([Open /resume]) --> Fetch[Load Existing Resume Content]
    Fetch --> EditMode{Edit Mode?}
    EditMode -- Form --> Entry[Edit Contact, Summary, Skills, Entries]
    Entry --> AI{Click Improve with AI?}
    AI -- Yes --> Improve[Call improveWithAI -> Update Description] --> Entry
    EditMode -- Markdown --> Raw[Edit Raw Markdown]
    Entry --> Save[Validate with Zod & Call saveResume]
    Raw --> Save
    Save --> Preview[Render ReactMarkdown Preview]
    Preview --> PDF[html2pdf.js Exports A4 resume.pdf]
```

### Diagram 14: Activity Diagram â€” Live AI Interview
```mermaid
flowchart TD
    Setup([Configure Role, Difficulty, Type, Resume/Camera Consent]) --> Start[Click Start Live Voice Interview]
    Start --> Health[Check /health on Voice Server]
    Health --> Mic[Start AudioWorklet Mic + Optional Camera]
    Mic --> Ticket[POST /api/interview/voice/ticket]
    Ticket --> WS[Connect WebSocket with Signed Ticket]
    WS --> Greet[Groq Generates Opening Question -> Deepgram TTS Streams Audio]
    Greet --> Listen[State: LISTENING]
    Listen --> Speak[Candidate Speaks -> Deepgram STT]
    Speak --> Complete{Speech Complete?}
    Complete -- Barge-In during AI_SPEAKING --> Cancel[Abort Groq + Clear TTS + Clear Browser Queue] --> Listen
    Complete -- Yes --> Turn[Groq Follow-Up + Parallel Turn Eval -> Deepgram TTS]
    Turn --> Limit{Limit Reached or End Clicked?}
    Limit -- No --> Listen
    Limit -- Yes --> Report[Generate Zod-Validated Report & Save to DB]
```

### Diagram 15: Activity Diagram â€” Interview Scheduling
```mermaid
flowchart TD
    Open([Open /interview/voice -> Schedule Tab]) --> Fill[Configure Role, Date/Time, TimeZone, Reminder]
    Fill --> Validate{Date > Now?}
    Validate -- No --> Err[Reject Past Date] --> Fill
    Validate -- Yes --> Save[Persist ScheduledInterview in UTC]
    Save --> Event[Emit Inngest interview/scheduled Event]
    Event --> Sleep[step.sleepUntil ScheduledTime - ReminderOffset]
    Sleep --> Check{Status Still SCHEDULED & Unsent?}
    Check -- Yes --> Mark[Set reminderSentAt in DB]
    Check -- No --> Skip[Skip Reminder]
    Mark --> Join[Candidate Clicks Join -> Load Saved Prefs into Room]
```

### Diagram 16: Sequence Diagram â€” Authentication
```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant Middleware as Clerk Middleware
    participant Layout as Header (checkUser)
    participant DB as Neon PostgreSQL
    User->>Browser: Request /dashboard
    Browser->>Middleware: GET /dashboard
    alt Unauthenticated
        Middleware-->>Browser: 307 Redirect to Clerk Sign-In
    else Authenticated
        Middleware->>Layout: Forward Request with Clerk userId
        Layout->>DB: findUnique(clerkUserId)
        alt First Visit
            Layout->>DB: create User record
        end
        Layout-->>Browser: Render Authenticated Shell
    end
```

### Diagram 17: Sequence Diagram â€” Resume Improvement
```mermaid
sequenceDiagram
    actor User
    participant EntryForm
    participant Action as actions/resume.js
    participant AI as lib/ai-provider.js
    User->>EntryForm: Click "Improve with AI"
    EntryForm->>Action: improveWithAI({ current, type })
    Action->>AI: generateAIText("resume-bullet", prompt)
    AI-->>Action: Improved paragraph
    Action-->>EntryForm: Return improved string
    EntryForm-->>User: Populate description & show toast
```

### Diagram 18: Sequence Diagram â€” AI Cover Letter Generation
```mermaid
sequenceDiagram
    actor User
    participant UI as CoverLetterGenerator
    participant Action as actions/cover-letter.js
    participant AI as lib/ai-provider.js
    participant DB as Neon PostgreSQL
    User->>UI: Submit company, jobTitle, jobDescription
    UI->>Action: generateCoverLetter(data)
    Action->>AI: generateAIText("cover-letter", prompt)
    AI-->>Action: Markdown cover letter
    Action->>DB: coverLetter.create(status: "completed")
    Action-->>UI: Return created record
    UI-->>User: Redirect to /ai-cover-letter/[id]
```

### Diagram 19: Sequence Diagram â€” Live AI Interview
```mermaid
sequenceDiagram
    actor Candidate
    participant Room as VoiceInterviewRoom
    participant API as /api/interview/voice/ticket
    participant Voice as VoiceServer (:8001)
    participant STT as Deepgram STT
    participant LLM as Groq LLM
    participant TTS as Deepgram TTS
    Candidate->>Room: Start Interview
    Room->>API: POST config -> Signed 60s Ticket
    Room->>Voice: WS Connect (?ticket=...)
    Voice->>LLM: Stream opening question
    LLM-->>TTS: Sentence chunks
    TTS-->>Room: Binary PCM16 24kHz audio
    Candidate->>Room: Speaks answer (AudioWorklet 16kHz)
    Room->>Voice: Binary PCM16 16kHz frames
    Voice->>STT: Stream audio
    STT-->>Voice: Final utterance (speech_final / UtteranceEnd)
    Voice->>LLM: Stream context-aware follow-up
    LLM-->>TTS: Phrase chunks
    TTS-->>Room: Streamed AI voice playback
```

### Diagram 20: Sequence Diagram â€” Interview Scheduling
```mermaid
sequenceDiagram
    actor Candidate
    participant UI as VoiceScheduler
    participant Action as actions/schedule.js
    participant DB as Neon PostgreSQL
    participant Inngest as Inngest Engine
    Candidate->>UI: Submit schedule form
    UI->>Action: scheduleInterview(input)
    Action->>DB: scheduledInterview.create(UTC timestamp)
    Action->>Inngest: send("interview/scheduled")
    Inngest->>Inngest: step.sleepUntil(reminderTime)
    Inngest->>DB: updateMany(reminderSentAt = now)
    Candidate->>UI: Click "Join Interview"
    UI->>Action: markScheduledInterviewJoined(id)
    UI-->>Candidate: Load saved preferences into VoiceInterviewRoom
```

### Diagram 21: State Machine Diagram â€” Live AI Interview
```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> INITIALIZING
    INITIALIZING --> GENERATING_RESPONSE
    INITIALIZING --> AI_SPEAKING
    INITIALIZING --> LISTENING
    INITIALIZING --> ERROR
    GENERATING_RESPONSE --> AI_SPEAKING
    GENERATING_RESPONSE --> PAUSED
    GENERATING_RESPONSE --> LISTENING
    GENERATING_RESPONSE --> COMPLETED
    AI_SPEAKING --> LISTENING : playback_ended / barge_in
    AI_SPEAKING --> PAUSED
    AI_SPEAKING --> RECONNECTING
    AI_SPEAKING --> COMPLETED
    LISTENING --> PROCESSING : utterance_complete
    LISTENING --> PAUSED
    LISTENING --> RECONNECTING
    LISTENING --> COMPLETED
    PROCESSING --> GENERATING_RESPONSE
    PROCESSING --> LISTENING
    PROCESSING --> COMPLETED
    PAUSED --> LISTENING : resume
    PAUSED --> COMPLETED
    RECONNECTING --> LISTENING
    RECONNECTING --> AI_SPEAKING
    RECONNECTING --> ERROR
    COMPLETED --> [*]
```

### Diagram 22: AI Provider Fallback Architecture Diagram
```mermaid
flowchart TD
    Caller["Server Action / Inngest Job"] --> Router["generateAIText(feature, prompt, jsonSchema?)"]
    Router --> TryGemini["1. Attempt Gemini (gemini-3.1-flash-lite, 30s timeout)"]
    TryGemini -->|Valid & Passes Zod| LogG["Log served by Gemini"] --> Return["Return Validated Output"]
    TryGemini -->|Error / Invalid JSON / Zod Fail| WarnG["Log failed with Gemini"] --> TryOR["2. Fallback to OpenRouter (OPENROUTER_MODEL, 30s timeout)"]
    TryOR -->|Valid & Passes Zod| LogOR["Log served by OpenRouter"] --> Return
    TryOR -->|Error / Invalid JSON / Zod Fail| WarnOR["Log failed with OpenRouter"] --> Throw["Throw 'AI providers are unavailable'"]
```

---

# CareerAI â€” Database Design, API Reference & WebSocket Protocol

## 1. Database Overview
- **Engine:** PostgreSQL hosted on Neon Serverless (`ep-still-mouse-b5mk1jy8-pooler.c-7.us-east-2.aws.neon.tech` observed in Prisma migration output; exact credentials omitted).
- **ORM & Adapter:** Prisma `6.2.1` (`prisma-client-js` with `previewFeatures = ["driverAdapters"]`, `@prisma/adapter-neon`, `@neondatabase/serverless` `0.10.4`, `ws` `8.18.3`).
- **Connection Guard (`lib/ws-env.js`, `lib/prisma.js`, `next.config.mjs`):** Forces `WS_NO_BUFFER_UTIL="1"` and `WS_NO_UTF_8_VALIDATE="1"` before `ws` loads and externalizes `ws`/`@neondatabase/serverless` in `next.config.mjs` so Next.js Webpack never stubs `bufferutil` to `{}`.

---

## 2. Migration History (`prisma/migrations/`)
1. `20250114060115_create_models` â€” Initial `User`, `Assessment`, `Resume`, `CoverLetter`, `IndustryInsight`.
2. `20250114064152_update_user` â€” Made `User.industry` nullable (`ON DELETE SET NULL`).
3. `20250117091806_update` â€” Dropped `User.title`.
4. `20250120090020_hh` â€” Replaced single-question `Assessment` columns with `quizScore`, `questions` (`JSONB[]`), `improvementTip`.
5. `20250120124732_update` â€” Dropped unique index on `CoverLetter.userId` (allowing 1:N cover letters) and added `companyName`, `jobTitle`, `status`.
6. `20261201054333_add_voice_interview_session` â€” Added `VoiceInterviewSession` table and indexes `(userId, createdAt)` and `(userId, status)`.
7. `20261201062319_add_diamond_phase_models` â€” Added `Assessment` analytics columns (`topic`, `difficulty`, `timeLimitSeconds`, `timeSpentSeconds`, `topicBreakdown`, index `(userId, category)`), plus `CodingSubmission` and `ScheduledInterview` tables.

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
| `quizScore` | `Float` | Required | Percentage score (0â€“100) |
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

---

# CareerAI â€” AI Implementation, Prompts & Algorithms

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
3. **Voice-Optimized Output Constraints:** Interviewer prompts prohibit markdown, bullet lists, JSON, and stage directions, capping `max_tokens` to `200` for concise 1â€“3 sentence spoken turns.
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

---

# CareerAI â€” Testing, Verification & Performance Analysis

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

---

# CareerAI â€” Screenshot Inventory & Capture Guide

**Capture Status:** Automated browser screenshot capture could not run in this environment because Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable. Per audit rules, **zero synthetic screenshots** were generated.

Start the application via `npm run dev` (wait for `http://localhost:3000` and `http://localhost:8001/health`) and capture the following 22 screens cleanly using sanitized test data:

| # | Screen Name | Exact Route | Auth Required | Key Visual Elements to Capture |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Landing Page | `/` | No | Hero section, AI Interview Trainer preview card, stats bar, features grid |
| 2 | Sign-In Page | `/sign-in` | No | Clerk dark-themed sign-in form |
| 3 | Onboarding | `/onboarding` | Yes | Industry, specialization, experience, skills, bio form |
| 4 | Dashboard & Industry Insights | `/dashboard` | Yes | Market outlook, growth rate, demand, salary Recharts bar chart, trends |
| 5 | Profile Editor | `/dashboard/profile` | Yes | Pre-filled career profile edit form |
| 6 | Resume Builder (Form & Preview) | `/resume` | Yes | Contact form, Experience/Education/Projects entries, A4 preview & PDF button |
| 7 | Cover Letter List | `/ai-cover-letter` | Yes | Saved cover letters list & delete modal |
| 8 | Cover Letter Generator | `/ai-cover-letter/new` | Yes | Company, job title, job description form |
| 9 | Cover Letter Preview & Editor | `/ai-cover-letter/[id]` | Yes | Markdown preview and inline Edit mode |
| 10 | Interview Preparation Hub | `/interview` | Yes | Technical Quiz & Live AI Voice Interview cards + 4-category Placement Hub |
| 11 | Aptitude Assessment | `/interview` -> Aptitude tab | Yes | Topic chips, timed/untimed selector, graded step-by-step explanations |
| 12 | Technical Assessment | `/interview` -> Technical tab | Yes | Role-personalized topics, custom topic input, score trend chart |
| 13 | Coding Assessment & Sandbox | `/interview` -> Coding tab | Yes | Problem spec, code editor, language availability badge, Run/Submit test results |
| 14 | Verbal Ability Assessment | `/interview` -> Verbal tab | Yes | Reading passage + comprehension questions + explanations |
| 15 | Live AI Interview Setup | `/interview/voice` | Yes | Role/difficulty/type, resume & camera consent checkboxes, privacy notice |
| 16 | Active AI Interview (Voice Orb) | `/interview/voice` (live) | Yes | ChatGPT-inspired reactive `VoiceOrb` during `AI_SPEAKING` / `LISTENING` |
| 17 | Candidate Camera Interface | `/interview/voice` (live) | Yes | Mirrored local camera preview, mic indicator, optional Share Frame control |
| 18 | Live Conversation Transcript | `/interview/voice` (live) | Yes | Auto-scrolling speaker-identified transcript + interim speech preview |
| 19 | Voice Interview Evaluation Report | `/interview/voice/[id]` | Yes | Overall/Technical/Communication scores, question evaluations, latency summary |
| 20 | Interview Scheduling Form | `/interview/voice` -> Schedule tab | Yes | Date/time, timezone, reminder offset, preferred topics |
| 21 | Upcoming Interviews & Reminders | `/interview/voice` -> Schedule tab | Yes | Countdown badge, reminder alert banner, Join/Reschedule/Cancel buttons |
| 22 | Team AlgoNauts Page | `/algonauts` | No | Dark gradient, animated rainbow AlgoNauts title, 4 glowing team profile cards |

---

# CareerAI â€” Verified Technical & Academic References

1. **Next.js App Router & Server Actions Documentation** â€” Vercel, https://nextjs.org/docs (Referenced for App Router architecture, Server Actions, and `serverExternalPackages` in `next.config.mjs`).
2. **React 19 Documentation** â€” Meta Open Source, https://react.dev/ (Referenced for React Server Components and client hooks).
3. **Prisma ORM Documentation (PostgreSQL & Driver Adapters)** â€” Prisma Data, Inc., https://www.prisma.io/docs (Referenced for `prisma/schema.prisma`, migrations, and `@prisma/adapter-neon`).
4. **Neon Serverless Driver Documentation** â€” Neon, Inc., https://neon.tech/docs/serverless/serverless-driver (Referenced for `@neondatabase/serverless` WebSocket pooling in `lib/prisma.js`).
5. **Clerk Next.js Authentication Documentation** â€” Clerk, Inc., https://clerk.com/docs/references/nextjs/overview (Referenced for `clerkMiddleware`, `auth()`, and `currentUser()`).
6. **Deepgram Streaming Speech-to-Text (`nova-3`) Documentation** â€” Deepgram, https://developers.deepgram.com/docs/live-streaming-audio (Referenced for `wss://api.deepgram.com/v1/listen`, `interim_results`, `endpointing`, `utterance_end_ms`, and `vad_events`).
7. **Deepgram Streaming Text-to-Speech (`aura-2`) Documentation** â€” Deepgram, https://developers.deepgram.com/docs/tts-websocket (Referenced for `wss://api.deepgram.com/v1/speak`, `linear16`, `Speak`, `Flush`, and `Clear`).
8. **Groq API Chat Completions & Streaming Documentation** â€” Groq, Inc., https://console.groq.com/docs/text-chat (Referenced for OpenAI-compatible SSE streaming and JSON mode).
9. **Google Gemini API Documentation** â€” Google AI, https://ai.google.dev/gemini-api/docs (Referenced for `@google/generative-ai` text and multimodal image input).
10. **Inngest Serverless Workflows Documentation** â€” Inngest, Inc., https://www.inngest.com/docs (Referenced for `cron` functions and `step.sleepUntil` scheduling).
11. **Web Audio API (`AudioWorkletNode`) Specification** â€” W3C / MDN Web Docs, https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletNode (Referenced for off-main-thread PCM16 audio capture in `public/worklets/pcm16-processor.js`).
12. **Media Capture and Streams (`getUserMedia`) Specification** â€” W3C / MDN Web Docs, https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia (Referenced for echo cancellation, noise suppression, and candidate camera streams).
13. **Zod Schema Validation Documentation** â€” Colin McDonnell, https://zod.dev/ (Referenced for input, AI output, and WebSocket payload validation).
14. **The WebSocket Protocol (RFC 6455)** â€” I. Fette & A. Melnikov (IETF, 2011), https://datatracker.ietf.org/doc/html/rfc6455 (Referenced for full-duplex binary/text framing and close codes such as `1008`).

---

