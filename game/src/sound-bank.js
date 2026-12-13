// Sound bank: every noise is synthesized with WebAudio — no audio files.
// A rotate whoosh, rolling ticks, a soft thud when the orb lands, a chime
// per shard, a portal sweep and a small win fanfare.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }
  tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  rotate() { this.tone(300, 0.28, "sine", 0.10, 640); }
  tick(step) { this.tone(520 + (step % 5) * 60, 0.05, "triangle", 0.05); }
  thud() { this.tone(120, 0.16, "sine", 0.22, 55); }
  brake() { this.tone(240, 0.2, "triangle", 0.12, 140); }
  shard() { this.tone(880, 0.18, "sine", 0.16); this.tone(1318, 0.3, "sine", 0.14, null, 0.09); }
  portal() { this.tone(500, 0.35, "sine", 0.14, 1500); }
  fall() { this.tone(420, 0.45, "sawtooth", 0.08, 90); }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.4, "triangle", 0.18, null, i * 0.13));
    this.tone(1318, 0.7, "sine", 0.16, null, 0.55);
  }
  click() { this.tone(700, 0.06, "triangle", 0.08); }
}
