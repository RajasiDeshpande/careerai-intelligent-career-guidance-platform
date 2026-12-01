import crypto from "node:crypto";
import { INTERVIEW_STATES, InterviewStateMachine } from "./state-machine.mjs";
import { DeepgramSTTClient } from "./deepgram-stt.mjs";
import { DeepgramTTSClient } from "./deepgram-tts.mjs";
import { buildInterviewerSystemPrompt, createSentenceChunker, streamGroqResponse } from "./groq-llm.mjs";
import { evaluateCandidateTurn, generateFinalReport } from "./evaluator.mjs";

const MAX_HISTORY_MESSAGES = 14;

function summarizePercentile(values, pct) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((pct / 100) * sorted.length));
  return Math.round(sorted[idx]);
}

export class VoiceInterviewSessionManager {
  constructor({ sessionRecord, profile, resumeSummary, config, db, onCleanup }) {
    this.sessionId = sessionRecord.id;
    this.userId = sessionRecord.userId;
    this.interviewConfig = {
      role: sessionRecord.role,
      experienceLevel: sessionRecord.experienceLevel,
      difficulty: sessionRecord.difficulty,
      interviewType: sessionRecord.interviewType,
      questionLimit: sessionRecord.questionLimit ?? 5,
      durationMinutes: sessionRecord.durationMinutes ?? 15,
      useResume: sessionRecord.usedResume,
    };
    this.profile = profile;
    this.resumeSummary = resumeSummary;
    this.appConfig = config;
    this.db = db;
    this.onCleanup = onCleanup;

    this.sm = new InterviewStateMachine(INTERVIEW_STATES.IDLE);
    this.ws = null;
    this.stt = null;
    this.tts = null;

    this.startedAt = Date.now();
    this.activeAbortController = null;
    this.activeResponseId = null;
    this.activeTurnId = null;
    this.ttsPlaybackPending = false;
    this.pendingAiText = "";
    this.interrupted = false;

    this.questionsAsked = 0;
    this.coveredTopics = [];
    this.transcript = [];
    this.internalEvaluations = [];
    this.lastEvaluationNote = "";
    this.turnLatencies = [];

    this.completedOnce = false;
    this.completingPromise = null;
    this.recoveryTimer = null;
    this.durationTimer = null;
    this.destroyed = false;
  }

  attachClient(ws) {
    if (this.recoveryTimer) {
      clearTimeout(this.recoveryTimer);
      this.recoveryTimer = null;
    }
    this.ws = ws;
    this._sendJson({
      type: "session_attached",
      sessionId: this.sessionId,
      state: this.sm.state,
      questionsAsked: this.questionsAsked,
      questionLimit: this.interviewConfig.questionLimit,
      transcript: this.transcript,
    });
  }

  detachClient() {
    this.ws = null;
    if (this.sm.state === INTERVIEW_STATES.COMPLETED || this.destroyed) {
      this.destroy();
      return;
    }
    // Pause active generation/playback while waiting for reconnect within recovery window.
    this._cancelActiveResponse("client_disconnected");
    if (this.sm.canTransition(INTERVIEW_STATES.PAUSED)) {
      this.sm.transition(INTERVIEW_STATES.PAUSED);
    }
    this.recoveryTimer = setTimeout(() => {
      this.finishInterview("disconnected_timeout").catch(() => {});
    }, this.appConfig.sessionRecoveryWindowMs);
  }

  async initialize() {
    if (this.sm.state !== INTERVIEW_STATES.IDLE) return;
    this._setState(INTERVIEW_STATES.INITIALIZING);

    if (!this.appConfig.deepgramApiKey || !this.appConfig.groqApiKey) {
      this._setState(INTERVIEW_STATES.ERROR, "Voice AI providers are not configured on the server.");
      return;
    }

    try {
      this.stt = new DeepgramSTTClient({
        apiKey: this.appConfig.deepgramApiKey,
        model: this.appConfig.deepgramSttModel,
        onInterim: (text, isFinal) => {
          this._sendJson({ type: "stt_transcript", text, isFinal, turnId: this.activeTurnId });
        },
        onSpeechStarted: () => {
          if (this.sm.state === INTERVIEW_STATES.AI_SPEAKING || this.sm.state === INTERVIEW_STATES.GENERATING_RESPONSE) {
            this.handleBargeIn();
          }
          this._sendJson({ type: "vad_speech_started" });
        },
        onUtteranceComplete: ({ text, speechCompletedAt }) => {
          this._handleCandidateUtterance(text, speechCompletedAt);
        },
        onError: (err) => {
          this._handleRecoverableError(err.message);
        },
      });

      this.tts = new DeepgramTTSClient({
        apiKey: this.appConfig.deepgramApiKey,
        model: this.appConfig.deepgramTtsModel,
        onAudioChunk: (chunk) => {
          if (!this.activeResponseId || this.interrupted || this.sm.state === INTERVIEW_STATES.PAUSED) return;
          if (!this._firstTtsAt && this._currentLatency) {
            this._firstTtsAt = Date.now();
            this._currentLatency.groqToFirstTtsMs = this._firstTtsAt - (this._firstGroqAt || this._firstTtsAt);
            this._currentLatency.totalToFirstAudioMs = this._firstTtsAt - this._currentLatency.speechCompletedAt;
            this._sendJson({ type: "latency_sample", metrics: this._currentLatency });
            this.turnLatencies.push({ ...this._currentLatency });
          }
          this._sendBinaryAudio(chunk);
        },
        onFlushed: () => {
          this.ttsPlaybackPending = false;
          this._sendJson({ type: "tts_flushed", responseId: this.activeResponseId });
        },
        onError: (err) => {
          this._handleRecoverableError(err.message);
        },
      });

      await Promise.all([this.stt.connect(), this.tts.connect()]);

      this.db.voiceInterviewSession
        .update({
          where: { id: this.sessionId },
          data: { status: "IN_PROGRESS" },
        })
        .catch(() => {});

      this.durationTimer = setTimeout(() => {
        this.finishInterview("duration_limit").catch(() => {});
      }, Math.min(this.interviewConfig.durationMinutes * 60 * 1000, this.appConfig.maxSessionDurationMs));

      // Generate opening greeting + first question
      await this._generateInterviewerTurn(null, Date.now());
    } catch (err) {
      this._setState(INTERVIEW_STATES.ERROR, err.message || "Failed to initialize voice session");
    }
  }

  handleClientAudio(pcmBuffer) {
    if (this.destroyed) return;
    if (
      this.sm.state === INTERVIEW_STATES.LISTENING ||
      this.sm.state === INTERVIEW_STATES.AI_SPEAKING ||
      this.sm.state === INTERVIEW_STATES.GENERATING_RESPONSE
    ) {
      this.stt?.sendAudio(pcmBuffer);
    }
  }

  handleClientMessage(msg) {
    switch (msg.type) {
      case "ping":
        this._sendJson({ type: "pong", ts: msg.ts || Date.now() });
        break;
      case "barge_in":
        this.handleBargeIn();
        break;
      case "playback_ended":
        if (msg.responseId && msg.responseId === this.activeResponseId) {
          this.ttsPlaybackPending = false;
          if (this.sm.state === INTERVIEW_STATES.AI_SPEAKING) {
            if (this.questionsAsked >= this.interviewConfig.questionLimit && this._closingDelivered) {
              this.finishInterview("question_limit").catch(() => {});
            } else {
              this.activeTurnId = crypto.randomUUID();
              this._setState(INTERVIEW_STATES.LISTENING);
            }
          }
        }
        break;
      case "pause":
        this.pauseInterview();
        break;
      case "resume":
        this.resumeInterview();
        break;
      case "end_interview":
        this.finishInterview("manual_end").catch(() => {});
        break;
      case "visual_context":
        this.transcript.push({
          id: crypto.randomUUID(),
          turnId: this.activeTurnId || crypto.randomUUID(),
          speaker: "candidate",
          text: `[Shared visual context: ${msg.summary}]`,
          timestamp: new Date().toISOString(),
        });
        break;
      default:
        break;
    }
  }

  handleBargeIn() {
    if (
      this.sm.state !== INTERVIEW_STATES.AI_SPEAKING &&
      this.sm.state !== INTERVIEW_STATES.GENERATING_RESPONSE
    ) {
      return;
    }
    this.interrupted = true;
    this._cancelActiveResponse("barge_in");
    this.tts?.clear();
    this._sendJson({ type: "clear_audio", responseId: this.activeResponseId });
    this.activeTurnId = crypto.randomUUID();
    if (this.sm.canTransition(INTERVIEW_STATES.LISTENING)) {
      this._setState(INTERVIEW_STATES.LISTENING);
    }
  }

  pauseInterview() {
    if (this.sm.state === INTERVIEW_STATES.PAUSED || this.sm.state === INTERVIEW_STATES.COMPLETED) return;
    this._cancelActiveResponse("paused");
    this.tts?.clear();
    this._sendJson({ type: "clear_audio", responseId: this.activeResponseId });
    if (this.sm.canTransition(INTERVIEW_STATES.PAUSED)) {
      this._setState(INTERVIEW_STATES.PAUSED);
    }
  }

  resumeInterview() {
    if (this.sm.state !== INTERVIEW_STATES.PAUSED) return;
    this.activeTurnId = crypto.randomUUID();
    this.stt?.resetTurnBuffer();
    this._setState(INTERVIEW_STATES.LISTENING);
  }

  async _handleCandidateUtterance(text, speechCompletedAt) {
    if (this.destroyed || this.sm.state === INTERVIEW_STATES.PAUSED || this.sm.state === INTERVIEW_STATES.COMPLETED) {
      return;
    }
    if (this.sm.state === INTERVIEW_STATES.PROCESSING || this.sm.state === INTERVIEW_STATES.GENERATING_RESPONSE) {
      return;
    }

    const finalTranscriptAt = Date.now();
    this._setState(INTERVIEW_STATES.PROCESSING);

    const turnId = this.activeTurnId || crypto.randomUUID();
    const lastAiEntry = [...this.transcript].reverse().find((t) => t.speaker === "ai");

    this.transcript.push({
      id: crypto.randomUUID(),
      turnId,
      speaker: "candidate",
      text,
      timestamp: new Date().toISOString(),
    });
    this._sendJson({ type: "transcript_committed", speaker: "candidate", text, turnId });

    // Run internal evaluation in parallel with generating the next question.
    if (lastAiEntry) {
      evaluateCandidateTurn({
        apiKey: this.appConfig.groqApiKey,
        model: this.appConfig.groqModel,
        config: this.interviewConfig,
        question: lastAiEntry.text,
        answer: text,
      })
        .then((evalResult) => {
          this.internalEvaluations.push({ turnId, ...evalResult });
          if (evalResult.topic && !this.coveredTopics.includes(evalResult.topic)) {
            this.coveredTopics.push(evalResult.topic);
          }
          this.lastEvaluationNote = evalResult.coachingNote;
        })
        .catch(() => {});
    }

    await this._generateInterviewerTurn(
      { speechCompletedAt, finalTranscriptAt },
      finalTranscriptAt
    );
  }

  async _generateInterviewerTurn(timing, _now) {
    if (this.destroyed || this.sm.state === INTERVIEW_STATES.PAUSED || this.sm.state === INTERVIEW_STATES.COMPLETED) {
      return;
    }

    this._cancelActiveResponse("new_turn");
    this.interrupted = false;
    this.activeResponseId = crypto.randomUUID();
    this.activeTurnId = crypto.randomUUID();
    this.activeAbortController = new AbortController();
    this._firstGroqAt = null;
    this._firstTtsAt = null;
    this._currentLatency = timing
      ? {
          speechCompletedAt: timing.speechCompletedAt,
          speechToFinalTranscriptMs: timing.finalTranscriptAt - timing.speechCompletedAt,
        }
      : null;

    this._setState(INTERVIEW_STATES.GENERATING_RESPONSE);

    const isFinalQuestionReached = this.questionsAsked >= this.interviewConfig.questionLimit;
    const elapsedMin = (Date.now() - this.startedAt) / 60000;
    const remainingMinutes = Math.max(0, this.interviewConfig.durationMinutes - elapsedMin);

    const systemPrompt = buildInterviewerSystemPrompt({
      config: this.interviewConfig,
      profile: this.profile,
      resumeSummary: this.resumeSummary,
      coveredTopics: this.coveredTopics,
      questionsAsked: this.questionsAsked,
      questionLimit: this.interviewConfig.questionLimit,
      remainingMinutes,
      lastEvaluationNote: this.lastEvaluationNote,
    });

    const recentTranscript = this.transcript.slice(-MAX_HISTORY_MESSAGES).map((entry) => ({
      role: entry.speaker === "ai" ? "assistant" : "user",
      content: entry.text,
    }));

    const messages = [
      { role: "system", content: systemPrompt },
      ...recentTranscript,
      ...(this.transcript.length === 0
        ? [{ role: "user", content: "I am ready to begin the interview." }]
        : isFinalQuestionReached
          ? [{ role: "system", content: "The configured question limit has been reached. Thank the candidate professionally and conclude the interview concisely without asking another question." }]
          : []),
    ];

    const responseId = this.activeResponseId;
    const signal = this.activeAbortController.signal;
    const chunker = createSentenceChunker((segment) => {
      if (signal.aborted || this.interrupted || responseId !== this.activeResponseId) return;
      if (this.sm.state === INTERVIEW_STATES.GENERATING_RESPONSE) {
        this._setState(INTERVIEW_STATES.AI_SPEAKING);
      }
      this.ttsPlaybackPending = true;
      this.tts?.speak(segment);
    });

    try {
      this.pendingAiText = "";
      this._sendJson({ type: "ai_response_start", responseId });

      const fullText = await streamGroqResponse({
        apiKey: this.appConfig.groqApiKey,
        model: this.appConfig.groqModel,
        messages,
        signal,
        onDelta: (delta) => {
          if (signal.aborted || this.interrupted || responseId !== this.activeResponseId) return;
          if (!this._firstGroqAt && this._currentLatency) {
            this._firstGroqAt = Date.now();
            this._currentLatency.finalTranscriptToFirstGroqMs =
              this._firstGroqAt - (timing?.finalTranscriptAt || this._firstGroqAt);
          }
          this.pendingAiText += delta;
          this._sendJson({ type: "ai_text_delta", responseId, delta });
          chunker.push(delta);
        },
      });

      if (signal.aborted || this.interrupted || responseId !== this.activeResponseId) {
        if (this.pendingAiText.trim()) {
          this.transcript.push({
            id: crypto.randomUUID(),
            turnId: this.activeTurnId,
            speaker: "ai",
            text: `${this.pendingAiText.trim()} [interrupted]`,
            timestamp: new Date().toISOString(),
          });
        }
        return;
      }

      chunker.flush();
      this.tts?.flush();

      if (fullText) {
        if (!isFinalQuestionReached) {
          this.questionsAsked += 1;
        } else {
          this._closingDelivered = true;
        }
        this.transcript.push({
          id: crypto.randomUUID(),
          turnId: this.activeTurnId,
          speaker: "ai",
          text: fullText,
          timestamp: new Date().toISOString(),
        });
        this._sendJson({
          type: "transcript_committed",
          speaker: "ai",
          text: fullText,
          responseId,
          questionsAsked: this.questionsAsked,
          questionLimit: this.interviewConfig.questionLimit,
        });
      }

      if (this.sm.state === INTERVIEW_STATES.GENERATING_RESPONSE) {
        this._setState(INTERVIEW_STATES.AI_SPEAKING);
      }
    } catch (err) {
      if (signal.aborted || this.interrupted) return;
      this._handleRecoverableError(err.message || "AI response failed. You can continue speaking or retry.");
    }
  }

  async finishInterview(reason = "completed") {
    if (this.completingPromise) return this.completingPromise;

    this.completingPromise = (async () => {
      if (this.completedOnce) return;
      this.completedOnce = true;

      this._cancelActiveResponse("interview_ended");
      this.tts?.clear();
      this._sendJson({ type: "clear_audio", responseId: this.activeResponseId });
      this._setState(INTERVIEW_STATES.COMPLETED);

      const durationSeconds = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
      let report;
      try {
        report = await generateFinalReport({
          apiKey: this.appConfig.groqApiKey,
          model: this.appConfig.groqModel,
          config: this.interviewConfig,
          transcript: this.transcript,
          internalEvaluations: this.internalEvaluations,
        });
      } catch {
        report = {
          assessmentStatus: "incomplete",
          insufficientEvidenceReason: "Evaluation provider could not finalize the report.",
          overallScore: null,
          technicalPerformance: { score: null, summary: "Report generation failed." },
          communicationPerformance: { score: null, summary: "Report generation failed." },
          questionEvaluations: [],
          strengths: [],
          weaknesses: [],
          incorrectOrIncompleteAnswers: [],
          suggestedImprovedAnswers: [],
          recommendedPreparationTopics: [this.interviewConfig.role],
          improvementSuggestions: [],
        };
      }

      const latencySummary = this._computeLatencySummary();
      const status =
        report.assessmentStatus === "complete" && reason !== "disconnected_timeout"
          ? "COMPLETED"
          : "INCOMPLETE";

      await this.db.voiceInterviewSession.update({
        where: { id: this.sessionId },
        data: {
          status,
          transcript: this.transcript,
          coveredTopics: this.coveredTopics,
          internalEvaluations: this.internalEvaluations,
          report,
          overallScore: report.overallScore,
          technicalScore: report.technicalPerformance?.score ?? null,
          communicationScore: report.communicationPerformance?.score ?? null,
          durationSeconds,
          latencyMetrics: latencySummary,
          completedAt: new Date(),
        },
      });

      this._sendJson({
        type: "interview_completed",
        sessionId: this.sessionId,
        status,
        report,
        latencyMetrics: latencySummary,
      });

      this.destroy();
    })();

    return this.completingPromise;
  }

  _computeLatencySummary() {
    const pick = (key) => this.turnLatencies.map((l) => l[key]).filter((n) => typeof n === "number");
    const totals = pick("totalToFirstAudioMs");
    return {
      samples: totals.length,
      medianTotalMs: summarizePercentile(totals, 50),
      p95TotalMs: summarizePercentile(totals, 95),
      medianSttMs: summarizePercentile(pick("speechToFinalTranscriptMs"), 50),
      medianGroqMs: summarizePercentile(pick("finalTranscriptToFirstGroqMs"), 50),
      medianTtsMs: summarizePercentile(pick("groqToFirstTtsMs"), 50),
    };
  }

  _cancelActiveResponse(_reason) {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    this.ttsPlaybackPending = false;
  }

  _handleRecoverableError(message) {
    this._cancelActiveResponse("error");
    this._sendJson({ type: "error", recoverable: true, message });
    if (this.sm.canTransition(INTERVIEW_STATES.LISTENING)) {
      this._setState(INTERVIEW_STATES.LISTENING);
    }
  }

  _setState(nextState, errorMessage) {
    if (this.sm.canTransition(nextState)) {
      this.sm.transition(nextState);
    }
    this._sendJson({
      type: "state_change",
      state: this.sm.state,
      ...(errorMessage ? { message: errorMessage } : {}),
    });
  }

  _sendJson(payload) {
    if (this.ws?.readyState === 1) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  _sendBinaryAudio(buffer) {
    if (this.ws?.readyState === 1) {
      this.ws.send(buffer, { binary: true });
    }
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.recoveryTimer) clearTimeout(this.recoveryTimer);
    if (this.durationTimer) clearTimeout(this.durationTimer);
    this._cancelActiveResponse("destroy");
    this.stt?.close();
    this.tts?.close();
    this.stt = null;
    this.tts = null;
    this.onCleanup?.(this.sessionId);
  }
}

