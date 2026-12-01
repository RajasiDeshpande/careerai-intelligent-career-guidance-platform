import WebSocket from "ws";

/**
 * Streaming Deepgram STT client with utterance accumulation, duplicate-submission
 * prevention, configurable completion thresholds, and KeepAlive support.
 */
export class DeepgramSTTClient {
  constructor({
    apiKey,
    model = "nova-3",
    sampleRate = 16000,
    endpointingMs = 350,
    utteranceEndMs = 1000,
    minSilenceCommitMs = 120,
    incompleteGraceMs = 650,
    onInterim,
    onSpeechStarted,
    onUtteranceComplete,
    onError,
  }) {
    this.apiKey = apiKey;
    this.model = model;
    this.sampleRate = sampleRate;
    this.endpointingMs = endpointingMs;
    this.utteranceEndMs = utteranceEndMs;
    this.minSilenceCommitMs = minSilenceCommitMs;
    this.incompleteGraceMs = incompleteGraceMs;
    this.onInterim = onInterim;
    this.onSpeechStarted = onSpeechStarted;
    this.onUtteranceComplete = onUtteranceComplete;
    this.onError = onError;

    this.ws = null;
    this.keepAliveTimer = null;
    this.commitTimer = null;
    this.finalSegments = [];
    this.lastInterim = "";
    this.lastSpeechActivityAt = 0;
    this.activeTurnSequence = 0;
    this.committedSequences = new Set();
    this.closed = false;
  }

  connect() {
    if (!this.apiKey) {
      return Promise.reject(new Error("Missing DEEPGRAM_API_KEY"));
    }
    const params = new URLSearchParams({
      model: this.model,
      language: "en-US",
      encoding: "linear16",
      sample_rate: String(this.sampleRate),
      channels: "1",
      smart_format: "true",
      interim_results: "true",
      endpointing: String(this.endpointingMs),
      utterance_end_ms: String(this.utteranceEndMs),
      vad_events: "true",
    });

    const url = `wss://api.deepgram.com/v1/listen?${params.toString()}`;
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url, {
        headers: { Authorization: `Token ${this.apiKey}` },
      });
      this.ws = ws;

      const timeout = setTimeout(() => {
        ws.terminate();
        reject(new Error("Deepgram STT connection timed out"));
      }, 10_000);

      ws.once("open", () => {
        clearTimeout(timeout);
        this.keepAliveTimer = setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: "KeepAlive" }));
          }
        }, 8000);
        resolve();
      });

      ws.on("message", (raw) => this._handleMessage(raw));
      ws.on("error", (err) => {
        clearTimeout(timeout);
        if (!this.closed) {
          this.onError?.(new Error("Speech recognition connection error"));
        }
        reject(err);
      });
      ws.on("close", () => {
        clearTimeout(timeout);
        this._clearTimers();
      });
    });
  }

  sendAudio(pcmBuffer) {
    if (this.closed || this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(pcmBuffer);
  }

  resetTurnBuffer() {
    this.finalSegments = [];
    this.lastInterim = "";
    this.activeTurnSequence += 1;
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }
  }

  _handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw.toString("utf8"));
    } catch {
      return;
    }

    if (msg.type === "SpeechStarted") {
      this.lastSpeechActivityAt = Date.now();
      if (this.commitTimer) {
        clearTimeout(this.commitTimer);
        this.commitTimer = null;
      }
      this.onSpeechStarted?.();
      return;
    }

    if (msg.type === "UtteranceEnd") {
      this._scheduleCommit(150);
      return;
    }

    if (msg.type === "Results") {
      const alt = msg.channel?.alternatives?.[0];
      const transcript = alt?.transcript?.trim() || "";
      if (!transcript) {
        if (msg.speech_final && this.finalSegments.length > 0) {
          this._scheduleCommit(this.minSilenceCommitMs);
        }
        return;
      }

      this.lastSpeechActivityAt = Date.now();
      if (this.commitTimer) {
        clearTimeout(this.commitTimer);
        this.commitTimer = null;
      }

      if (msg.is_final) {
        this.finalSegments.push(transcript);
        this.lastInterim = "";
        const combined = this.finalSegments.join(" ").trim();
        this.onInterim?.(combined, true);

        if (msg.speech_final) {
          // Adaptive completion: commit quickly on complete sentences, allow grace on mid-thought pauses.
          const words = combined.split(/\s+/).length;
          const isTrailing = /[,;:-]$/.test(combined) || /\b(and|but|so|or|because|that|which|if|when|the|a|to)$/i.test(combined);
          const delay = words < 4 || isTrailing ? this.incompleteGraceMs : this.minSilenceCommitMs;
          this._scheduleCommit(delay);
        }
      } else {
        this.lastInterim = transcript;
        const combined = [...this.finalSegments, transcript].join(" ").trim();
        this.onInterim?.(combined, false);
      }
    }
  }

  _scheduleCommit(delayMs) {
    if (this.commitTimer) clearTimeout(this.commitTimer);
    const seq = this.activeTurnSequence;
    this.commitTimer = setTimeout(() => {
      this._commitTurn(seq);
    }, delayMs);
  }

  _commitTurn(seq) {
    if (this.closed || seq !== this.activeTurnSequence) return;
    if (this.committedSequences.has(seq)) return;

    const text = this.finalSegments.join(" ").trim();
    if (!text) return;

    this.committedSequences.add(seq);
    this.finalSegments = [];
    this.lastInterim = "";
    this.activeTurnSequence += 1;

    this.onUtteranceComplete?.({
      text,
      speechCompletedAt: this.lastSpeechActivityAt || Date.now(),
    });
  }

  _clearTimers() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    if (this.commitTimer) {
      clearTimeout(this.commitTimer);
      this.commitTimer = null;
    }
  }

  close() {
    this.closed = true;
    this._clearTimers();
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: "CloseStream" }));
        }
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }
}

