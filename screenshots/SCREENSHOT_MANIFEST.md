# CareerAI Major Project Report — Section 4.4 Screenshot Manifest

**Generated:** December 1, 2026  
**Environment:** CareerAI local full-stack runtime (`http://localhost:3000` Next.js 15 + `ws://localhost:8001` Voice WebSocket Server + PostgreSQL/Prisma + Clerk Auth + Gemini / OpenRouter / Groq / Deepgram)  
**Viewport Width:** `1920 px` (`1920 × 1080` headless Chromium via Chrome DevTools Protocol; full-page captures extend vertically at `1920 px` width)  
**Demo Account:** Fictional demonstration account (`Alex Rivera`, Industry: `Technology / Artificial Intelligence/Machine Learning`, signed in via Clerk authentication; all personal credentials, API keys, and tokens excluded).

## Media Fixture Disclosure

For headless Chromium automation of WebRTC/Web Audio features (`Figure_4-16` through `Figure_4-19`), Chromium media test flags were enabled:
- `--use-fake-ui-for-media-stream` (auto-grants camera/microphone browser permission dialogs)
- `--use-fake-device-for-media-stream` (supplies Chromium's synthetic green-screen/pac-man test video stream to `getUserMedia` camera preview in `Figure_4-17` and `Figure_4-18`)
- `--use-file-for-fake-audio-capture` (streams a synthesized multi-turn WAV recording of candidate technical answers into the live microphone capture pipeline, processed end-to-end by **Deepgram STT -> Groq LLM -> Deepgram TTS** over `ws://localhost:8001` to produce the real conversation transcript in `Figure_4-18` and scored evaluation report with measured pipeline latency in `Figure_4-19`).

All UI states, database records, AI-generated assessments, sandbox test-case execution results, live transcripts, schedules, and evaluation reports were captured from real interactions with the live application—no static mockups or source-code edits were used.

## Figure Inventory (22 Primary Screenshots + 1 Extra)

| Figure | Filename | Route / Feature | Dimensions (px) | Size | Verified Visual Content |
| :--- | :--- | :--- | :--- | ---: | :--- |
| Figure 4.1 | `Figure_4-01_Landing_Page.png` | `/` (Signed out) | 1920 × 1080 | 646.6 KB | Hero section, CareerAI branding, Sign In CTA, dark theme consistency |
| Figure 4.2 | `Figure_4-02_Sign_In_Page.png` | `/sign-in` | 1920 × 1080 | 49.9 KB | Clerk Sign-In card over CareerAI layout |
| Figure 4.3 | `Figure_4-03_Onboarding.png` | `/onboarding` | 1920 × 1080 | 561.1 KB | Onboarding form populated with AI/ML industry, experience, bio, skills |
| Figure 4.4 | `Figure_4-04_Dashboard_Industry_Insights.png` | `/dashboard` | 1920 × 1620 | 301.0 KB | Market outlook KPIs, Recharts multi-series salary bar chart rendered cleanly, trends, recommended skills |
| Figure 4.5 | `Figure_4-05_Profile_Editor.png` | `/onboarding?edit=true` | 1920 × 1080 | 576.5 KB | Profile editor pre-populated with saved career preferences |
| Figure 4.6 | `Figure_4-06_Resume_Builder.png` | `/resume` | 1920 × 1779 | 130.8 KB | Structured Resume Builder form filled with Alex Rivera experience, education, projects, AI enhancement |
| Figure 4.7 | `Figure_4-07_Cover_Letter_List.png` | `/ai-cover-letter` | 1920 × 1080 | 59.5 KB | Cover letters list view showing saved NexaCloud Systems cover letter entry |
| Figure 4.8 | `Figure_4-08_Cover_Letter_Generator.png` | `/ai-cover-letter/new` | 1920 × 1080 | 66.7 KB | AI Cover Letter generator form filled with target role, company, and job description |
| Figure 4.9 | `Figure_4-09_Cover_Letter_Preview_Editor.png` | `/ai-cover-letter/[id]` | 1920 × 1257 | 165.0 KB | Generated AI cover letter open in live Markdown editor & formatted preview |
| Figure 4.10 | `Figure_4-10_Interview_Preparation_Hub.png` | `/interview` | 1920 × 2693 | 292.7 KB | Interview Preparation Hub cards, Placement Hub category tabs, KPI metrics, and Aptitude trend chart |
| Figure 4.11 | `Figure_4-11_Aptitude_Assessment.png` | `/interview` (Aptitude tab) | 1920 × 3564 | 365.1 KB | AI-generated timed Aptitude quiz with 5 quantitative MCQs and live countdown timer |
| Figure 4.12 | `Figure_4-12_Technical_Assessment.png` | `/interview` (Technical tab) | 1920 × 3342 | 396.8 KB | AI-generated Technical assessment featuring domain-tailored DSA/RAG/ML MCQs |
| Figure 4.13 | `Figure_4-13_Coding_Assessment_Sandbox.png` | `/interview` (Coding tab) | 1920 × 3446 | 388.9 KB | Coding Performance Trend chart, problem generator (`K-Frequent Subarray Sums`), Node.js editor, per-test judge timings (`PASS`/`FAIL`), and complexity feedback |
| Figure 4.14 | `Figure_4-14_Verbal_Ability_Assessment.png` | `/interview` (Verbal Ability tab) | 1920 × 3677 | 408.7 KB | AI-generated Reading Comprehension passages paired with analytical MCQs |
| Figure 4.15 | `Figure_4-15_Live_AI_Interview_Setup.png` | `/interview/voice` | 1920 × 1200 | 105.9 KB | Live Voice Interview configuration (`AI Engineer`, `Mid-Level`, `Adaptive`, `Mixed`), resume personalization, camera toggles |
| Figure 4.16 | `Figure_4-16_Active_AI_Interview_Voice_Orb.png` | `/interview/voice` (Live Room) | 1920 × 1157 | 153.2 KB | Active `Interviewer Speaking` state with animated cyan VoiceOrb, `Camera Off`, Question 1/5, and opening interviewer prompt |
| Figure 4.17 | `Figure_4-17_Candidate_Camera_Interface.png` | `/interview/voice` (Live Room) | 1920 × 1157 | 140.1 KB | Active candidate camera preview (`Camera On` Chromium test stream), `Listening to You` state, live `Speaking` mic pill, `Share Frame`, and controls |
| Figure 4.18 | `Figure_4-18_Live_Conversation_Transcript.png` | `/interview/voice` (Live Room) | 1920 × 1157 | 173.1 KB | Multi-turn live transcript showing real Deepgram STT transcription of candidate speech and adaptive Question 3/5 follow-up from Groq LLM |
| Figure 4.19 | `Figure_4-19_Voice_Interview_Evaluation_Report.png` | `/interview/voice` (Report view) | 1920 × 2305 | 269.8 KB | Scored evaluation report (`73.5%` Overall, `70.0%` Technical, `80.0%` Communication), Q1–Q3 feedback, strengths/gaps, and measured pipeline latency (`1624 ms` median) |
| Figure 4.20 | `Figure_4-20_Interview_Scheduling_Form.png` | `/interview/voice` (Schedule tab) | 1920 × 1157 | 97.5 KB | Future voice interview scheduler filled with role, date/time, `Asia/Calcutta` timezone, reminder, and topics |
| Figure 4.21 | `Figure_4-21_Upcoming_Interviews_Reminders.png` | `/interview/voice` (Schedule tab) | 1920 × 1157 | 108.4 KB | Persisted upcoming session (`In 21h 16m` countdown) with `Join Interview`, `Reschedule`, and `Cancel` actions |
| Figure 4.22 | `Figure_4-22_Team_AlgoNauts_Page.png` | `/algonauts` | 1920 × 1080 | 1287.7 KB | Golden Phase Team AlgoNauts showcase page displaying all five creator profiles (Priyanshu Panwar, Rajasi Deshpande, Pushkar Chhokar, Samraddhi Joshi, Rohit Kumawat), CSE badges, and Back to Home link |
| Extra | `extras/Figure_4-06b_Resume_Preview.png` | `/resume` (Preview tab) | 1920 × 1157 | 107.7 KB | Supplementary formatted Markdown Resume preview view |

