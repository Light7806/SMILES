class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = [];
    this.position = 0;
    this.chunk = [];
    this.stopped = false;
    this.port.onmessage = () => {
      this.stopped = true;
      this.sendChunk();
      this.port.postMessage('flushed');
    };
  }
  sendChunk() {
    if (!this.chunk.length) return;
    const buffer = new ArrayBuffer(this.chunk.length * 2);
    const view = new DataView(buffer);
    this.chunk.forEach((sample, offset) => view.setInt16(offset * 2, sample, true));
    this.port.postMessage(buffer, [buffer]);
    this.chunk = [];
  }
  process(inputs) {
    if (this.stopped) return true;
    const input = inputs[0]?.[0];
    if (!input) return true;
    this.samples.push(...input);
    const step = sampleRate / 16000;
    while (this.position + 1 < this.samples.length) {
      const index = Math.floor(this.position);
      const fraction = this.position - index;
      const value = this.samples[index] * (1 - fraction) + this.samples[index + 1] * fraction;
      this.chunk.push(Math.round(Math.max(-1, Math.min(1, value)) * 32767));
      this.position += step;
      if (this.chunk.length === 1600) {
        this.sendChunk();
      }
    }
    const consumed = Math.floor(this.position);
    this.samples.splice(0, consumed);
    this.position -= consumed;
    return true;
  }
}
registerProcessor('pcm-capture', PcmCapture);
