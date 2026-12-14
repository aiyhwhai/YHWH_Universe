// Sample a mono speech channel only when a peer needs HTTPS fallback.
// Each 256 ms frame uses logarithmic companding at 8 kHz.
class Speech extends AudioWorkletProcessor {
  constructor() {
    super();
    this.port.onmessage = (e) => {
      this.live = e.data;
      this.offset = 0;
      this.sum = this.samples = this.phase = this.peak = 0;
    };
    this.data = new Uint8Array(2048);
  }
  process(inputs) {
    const channel = inputs[0]?.[0];
    if (this.live && channel)
      for (const sample of channel) {
        this.sum += sample;
        this.samples++;
        this.phase += 8000;
        if (this.phase < sampleRate) continue;
        this.phase -= sampleRate;
        const v = Math.max(-1, Math.min(1, this.sum / this.samples));
        this.sum = this.samples = 0;
        this.peak = Math.max(this.peak, Math.abs(v));
        this.data[this.offset++] =
          128 +
          Math.round(
            (127 * Math.sign(v) * Math.log1p(255 * Math.abs(v))) /
              Math.log(256),
          );
        if (this.offset === 2048) {
          if (this.peak > 0.002) this.port.postMessage(this.data);
          this.offset = this.peak = 0;
        }
      }
    return true;
  }
}
registerProcessor("voice-capture", Speech);
