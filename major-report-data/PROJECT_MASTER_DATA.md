# CareerAI — Project Master Technical Data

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
- **Current Development Status:** Phases 1–6, Golden Phase, Platinum Phase, and Silver Phase Optimization are implemented and verified; Diamond Phase is implemented and verified at the schema/sandbox/build/unit level, with live browser click-through pending physical browser/Inngest-CLI verification.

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
  1. *Separate Node.js WebSocket Server vs. Next.js API Routes:* Next.js App Router serverless functions cannot maintain long-lived stateful audio sockets; splitting `voice-server/` (`ws`) added dual-process orchestration (`scripts/dev-all.mjs`) in exchange for reliable full-duplex streaming, `365ms–455ms` TTS chunk forwarding, and explicit FSM state control.
  2. *Subprocess Sandbox vs. Docker/Paid APIs:* Running `node --max-old-space-size=128`, `python -I`, and `g++` in `os.tmpdir()` achieves zero-cost deterministic grading (`<3s`), trading container-level kernel isolation (no Docker cgroups) for zero deployment cost.
  3. *JSONB Snapshots vs. Normalized Question/Report Tables:* Storing `questions`, `transcript`, and `report` as `JSONB` preserves exact historical records without schema churn, trading fine-grained SQL analytics across individual question rows.

---

## 7. Annotated Project Directory Tree
```text
careerai-intelligent-career-guidance-platform/
├── actions/                  # Next.js Server Actions (user, dashboard, resume, cover-letter, interview, voice-interview, placement, schedule)
├── app/                      # Next.js 15 App Router pages, layouts, and API routes
│   ├── (auth)/               # Clerk sign-in & sign-up routes
│   ├── (main)/               # Authenticated portal (dashboard, onboarding, resume, ai-cover-letter, interview, interview/voice)
│   ├── algonauts/            # Public Team AlgoNauts page with page-scoped CSS module
│   ├── api/                  # /api/inngest, /api/interview/voice/ticket, /api/interview/voice/visual
│   └── lib/                  # Zod schemas, markdown & industry profile helpers
├── components/               # Header (Growth Tools dropdown), Hero, InterviewPreview, ThemeProvider, ui/* primitives
├── data/                     # Static datasets (industries.js, features.js, faqs.js, howItWorks.js, testimonial.js)
├── hooks/                    # use-fetch.js hook
├── lib/                      # Prisma client, ws-env guard, ai-provider fallback router, Inngest client/functions, placement/sandbox.js, voice-interview/schemas.mjs & ticket.mjs
├── prisma/                   # schema.prisma & 7 PostgreSQL migrations
├── public/                   # Logos, preview images, team photos, and public/worklets/pcm16-processor.js
├── scripts/                  # dev-all.mjs unified startup runner
├── tests/                    # voice-interview.test.mjs, diamond-phase.test.mjs, live-provider-check.mjs, voice-benchmark.mjs
└── voice-server/             # Standalone WebSocket voice server (server.mjs, session-manager.mjs, state-machine.mjs, deepgram-stt.mjs, groq-llm.mjs, deepgram-tts.mjs, evaluator.mjs, config.mjs, prisma.mjs)
```

