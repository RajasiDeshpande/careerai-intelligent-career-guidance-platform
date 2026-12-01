class Pcm16Processor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.targetSampleRate = options?.processorOptions?.targetSampleRate || 16000;
    this._buffer = [];
    this._chunkSize = 1600; // 100ms at 16kHz
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || input.length === 0) return true;

    const ratio = sampleRate / this.targetSampleRate;
    if (ratio <= 1) {
      for (let i = 0; i < input.length; i++) {
        const s = Math.max(-1, Math.min(1, input[i]));
        this._buffer.push(s < 0 ? s * 0x8000 : s * 0x7fff);
      }
    } else {
      let offset = 0;
      while (offset < input.length) {
        const nextOffset = Math.min(input.length, Math.round(offset + ratio));
        let sum = 0;
        let count = 0;
        for (let i = Math.floor(offset); i < nextOffset; i++) {
          sum += input[i];
          count++;
        }
        const avg = count > 0 ? sum / count : 0;
        const s = Math.max(-1, Math.min(1, avg));
        this._buffer.push(s < 0 ? s * 0x8000 : s * 0x7fff);
        offset += ratio;
      }
    }

    while (this._buffer.length >= this._chunkSize) {
      const slice = this._buffer.splice(0, this._chunkSize);
      const pcm16 = new Int16Array(slice);
      this.port.postMessage(pcm16.buffer, [pcm16.buffer]);
    }

    return true;
  }
}

registerProcessor("pcm16-processor", Pcm16Processor);

