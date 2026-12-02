// NEON VOID — all sound is synthesized with WebAudio: no audio files, no
// network, just oscillators and noise buffers built at run time.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._musicTimer = 0;
    this._musicStep = 0;
    // A minor-key bass line that loops under the action (Hz).
    this._bassLine = [55.0, 0, 55.0, 65.41, 55.0, 0, 49.0, 58.27, 55.0, 0, 55.0, 65.41, 73.42, 0, 65.41, 58.27];
  }

  // Browsers only let audio start after a user gesture; call this from any
  // key/click handler before playing anything.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  shoot() { this._tone(880 + Math.random() * 120, 0.09, 'square', 0.05, 220); }
  enemyShoot() { this._tone(320, 0.12, 'sawtooth', 0.03, 140); }
  hit() { this._noise(0.08, 0.12, 2400); }
  explode(big) {
    this._noise(big ? 0.55 : 0.3, big ? 0.32 : 0.2, big ? 900 : 1400);
    this._tone(big ? 120 : 180, big ? 0.5 : 0.28, 'sine', 0.25, 38);
  }
  powerUp() { this._tone(523, 0.1, 'sine', 0.12); this._tone(784, 0.16, 'sine', 0.12); }
  waveClear() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(f, 0.14, 'triangle', 0.1), i * 90)); }
  playerDown() { this._tone(220, 0.7, 'sawtooth', 0.2, 40); this._noise(0.5, 0.25, 800); }
  gameOver() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => this._tone(f, 0.3, 'triangle', 0.12), i * 220)); }
  bomb() { this._noise(0.8, 0.35, 500); this._tone(90, 0.7, 'sine', 0.3, 28); }

  // One bass step per call; the main loop calls this on a fixed beat.
  musicTick(dt) {
    if (!this.ctx || this.muted) return;
    this._musicTimer -= dt;
    if (this._musicTimer > 0) return;
    this._musicTimer = 0.24;
    const freq = this._bassLine[this._musicStep % this._bassLine.length];
    this._musicStep++;
    if (freq > 0) this._tone(freq, 0.22, 'triangle', 0.07);
  }
}
