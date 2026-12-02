# CareerAI — Software Architecture & UML Diagrams

## 1. Architectural Style & Patterns
Our CareerAI platform uses a **modular hybrid client–server architecture**:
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

### Diagram 3: DFD Level 0 — Context Diagram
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

### Diagram 4: DFD Level 1 — Complete System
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

### Diagram 5: DFD Level 2 — AI Resume Builder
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

### Diagram 6: DFD Level 2 — Live AI Interview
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

### Diagram 7: DFD Level 2 — Interview Preparation (Diamond Phase)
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

### Diagram 12: Activity Diagram — User Onboarding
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

### Diagram 13: Activity Diagram — Resume Generation & Export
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

### Diagram 14: Activity Diagram — Live AI Interview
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

### Diagram 15: Activity Diagram — Interview Scheduling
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

### Diagram 16: Sequence Diagram — Authentication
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

### Diagram 17: Sequence Diagram — Resume Improvement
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

### Diagram 18: Sequence Diagram — AI Cover Letter Generation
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

### Diagram 19: Sequence Diagram — Live AI Interview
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

### Diagram 20: Sequence Diagram — Interview Scheduling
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

### Diagram 21: State Machine Diagram — Live AI Interview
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

