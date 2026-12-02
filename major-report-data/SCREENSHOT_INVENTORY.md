# CareerAI — Screenshot Inventory & Capture Guide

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

