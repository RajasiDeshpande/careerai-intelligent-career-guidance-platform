"use client";

export class MicrophoneStreamer {
  constructor({ onPcmChunk, onLevel, onDeviceEnded }) {
    this.onPcmChunk = onPcmChunk;
    this.onLevel = onLevel;
    this.onDeviceEnded = onDeviceEnded;

    this.stream = null;
    this.audioCtx = null;
    this.source = null;
    this.analyser = null;
    this.workletNode = null;
    this.muted = false;
    this.rafId = null;
    this.dataArray = null;
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone access is not supported in this browser.");
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
      },
    });

    const track = this.stream.getAudioTracks()[0];
    if (track) {
      track.addEventListener("ended", () => {
        this.onDeviceEnded?.();
      });
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioCtx();
    if (this.audioCtx.state === "suspended") {
      await this.audioCtx.resume();
    }

    if (!this.audioCtx.audioWorklet) {
      throw new Error("AudioWorklet is not supported in this browser.");
    }

    await this.audioCtx.audioWorklet.addModule("/worklets/pcm16-processor.js");

    this.source = this.audioCtx.createMediaStreamSource(this.stream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    this.workletNode = new AudioWorkletNode(this.audioCtx, "pcm16-processor", {
      processorOptions: { targetSampleRate: 16000 },
    });
    this.workletNode.port.onmessage = (event) => {
      if (!this.muted && event.data instanceof ArrayBuffer) {
        this.onPcmChunk?.(event.data);
      }
    };

    const silentGain = this.audioCtx.createGain();
    silentGain.gain.value = 0;

    this.source.connect(this.analyser);
    this.analyser.connect(this.workletNode);
    this.workletNode.connect(silentGain);
    silentGain.connect(this.audioCtx.destination);

    const pollLevel = () => {
      if (!this.analyser) return;
      if (this.muted) {
        this.onLevel?.(0);
      } else {
        this.analyser.getByteFrequencyData(this.dataArray);
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
          sum += this.dataArray[i];
        }
        this.onLevel?.(sum / (this.dataArray.length * 255));
      }
      this.rafId = requestAnimationFrame(pollLevel);
    };
    this.rafId = requestAnimationFrame(pollLevel);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.stream) {
      for (const track of this.stream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    try {
      if (this.workletNode) {
        this.workletNode.port.onmessage = null;
        this.workletNode.disconnect();
      }
      this.analyser?.disconnect();
      this.source?.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.workletNode = null;
    this.source = null;
  }
}

export class Pcm24kPlayer {
  constructor({ onLevel, onPlaybackStateChange, onQueueDrained }) {
    this.onLevel = onLevel;
    this.onPlaybackStateChange = onPlaybackStateChange;
    this.onQueueDrained = onQueueDrained;

    this.audioCtx = null;
    this.analyser = null;
    this.gainNode = null;
    this.nextStartTime = 0;
    this.activeSources = new Set();
    this.rafId = null;
    this.dataArray = null;
    this.flushed = false;
  }

  _ensureContext() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx({ sampleRate: 24000 });
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this._startMeter();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
  }

  _startMeter() {
    const tick = () => {
      if (!this.analyser) return;
      if (this.activeSources.size === 0) {
        this.onLevel?.(0);
      } else {
        this.analyser.getByteFrequencyData(this.dataArray);
        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) sum += this.dataArray[i];
        this.onLevel?.(sum / (this.dataArray.length * 255));
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  enqueuePcm16(arrayBuffer) {
    this._ensureContext();
    this.flushed = false;

    const int16 = new Int16Array(arrayBuffer);
    if (int16.length === 0) return;

    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / (int16[i] < 0 ? 0x8000 : 0x7fff);
    }

    const buffer = this.audioCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = this.audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gainNode);

    const now = this.audioCtx.currentTime;
    const startAt = Math.max(now + 0.02, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;

    if (this.activeSources.size === 0) {
      this.onPlaybackStateChange?.(true);
    }
    this.activeSources.add(source);

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) {
        this.onPlaybackStateChange?.(false);
        if (this.flushed) {
          this.flushed = false;
          this.onQueueDrained?.();
        }
      }
    };

    source.start(startAt);
  }

  markFlushed() {
    if (this.activeSources.size === 0) {
      this.flushed = false;
      this.onQueueDrained?.();
    } else {
      this.flushed = true;
    }
  }

  clear() {
    this.flushed = false;
    for (const source of this.activeSources) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        // Ignore stop errors
      }
    }
    this.activeSources.clear();
    if (this.audioCtx) {
      this.nextStartTime = this.audioCtx.currentTime;
    }
    this.onPlaybackStateChange?.(false);
    this.onLevel?.(0);
  }

  destroy() {
    this.clear();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.gainNode = null;
  }
}

export class CameraManager {
  constructor({ onDeviceEnded }) {
    this.onDeviceEnded = onDeviceEnded;
    this.stream = null;
  }

  async listDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === "videoinput");
  }

  async start(deviceId) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera access is not supported in this browser.");
    }
    this.stop();
    const constraints = {
      video: deviceId
        ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
        : { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    };
    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    const track = this.stream.getVideoTracks()[0];
    if (track) {
      track.addEventListener("ended", () => {
        this.onDeviceEnded?.();
      });
    }
    return this.stream;
  }

  captureFrameBase64(videoElement) {
    if (!videoElement || !this.stream || videoElement.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    const width = Math.min(640, videoElement.videoWidth);
    const height = Math.round((videoElement.videoHeight / videoElement.videoWidth) * width);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoElement, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    return dataUrl.split(",")[1] || null;
  }

  stop() {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
  }
}
