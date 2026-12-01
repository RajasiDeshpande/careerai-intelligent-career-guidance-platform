import WebSocket from "ws";

/**
 * Streaming Deepgram TTS client over WebSocket (`linear16` 24kHz PCM).
 * Supports incremental Speak chunks, Flush, and immediate Clear for barge-in.
 */
export class DeepgramTTSClient {
  constructor({ apiKey, model = "aura-2-thalia-en", sampleRate = 24000, onAudioChunk, onFlushed, onError }) {
    this.apiKey = apiKey;
    this.model = model;
    this.sampleRate = sampleRate;
    this.onAudioChunk = onAudioChunk;
    this.onFlushed = onFlushed;
    this.onError = onError;
    this.ws = null;
    this.closed = false;
  }

  connect() {
    if (!this.apiKey) {
      return Promise.reject(new Error("Missing DEEPGRAM_API_KEY"));
    }
    const params = new URLSearchParams({
      model: this.model,
      encoding: "linear16",
      sample_rate: String(this.sampleRate),
    });
    const url = `wss://api.deepgram.com/v1/speak?${params.toString()}`;

    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url, {
        headers: { Authorization: `Token ${this.apiKey}` },
      });
      this.ws = ws;

      const timeout = setTimeout(() => {
        ws.terminate();
        reject(new Error("Deepgram TTS connection timed out"));
      }, 10_000);

      ws.once("open", () => {
        clearTimeout(timeout);
        resolve();
      });

      ws.on("message", (data, isBinary) => {
        if (this.closed) return;
        if (isBinary) {
          this.onAudioChunk?.(data);
          return;
        }
        try {
          const msg = JSON.parse(data.toString("utf8"));
          if (msg.type === "Flushed") {
            this.onFlushed?.();
          } else if (msg.type === "Error" || msg.type === "Warning") {
            if (msg.type === "Error") {
              this.onError?.(new Error(msg.description || "Deepgram TTS error"));
            }
          }
        } catch {
          // Ignore non-JSON control messages
        }
      });

      ws.on("error", (err) => {
        clearTimeout(timeout);
        if (!this.closed) {
          this.onError?.(new Error("Voice synthesis connection error"));
        }
        reject(err);
      });

      ws.on("close", () => {
        clearTimeout(timeout);
      });
    });
  }

  speak(text) {
    if (this.closed || !text?.trim() || this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "Speak", text }));
  }

  flush() {
    if (this.closed || this.ws?.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "Flush" }));
  }

  clear() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: "Clear" }));
      } catch {
        // Ignore clear errors
      }
    }
  }

  close() {
    this.closed = true;
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: "Close" }));
        }
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }
}

