# CareerAI — Feature Inventory, Development History & Limitations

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
- **Initial Foundation & Phases 1–6 (`df6f358` – `f0ac784`, Oct 2026; `dfd9d60`, Nov 2026):** Core Next.js 15 + Clerk + Neon/Prisma schema (`User`, `Assessment`, `Resume`, `CoverLetter`, `IndustryInsight`), onboarding, industry dashboard, resume builder, cover letters, mock MCQ quiz, Inngest cron, and README.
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

