// JAGOAN JERUJI — audio.js
// Suara sintetis WebAudio saja: kokok tangkap, bunyi kena, game over.
// Tanpa file audio, tanpa network. AudioContext baru dibuat saat pemain
// pertama kali menekan tombol (aturan autoplay browser).
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, startAt, dur, type, gain) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startAt);
    amp.gain.setValueAtTime(0.0001, this.ctx.currentTime + startAt);
    amp.gain.exponentialRampToValueAtTime(gain, this.ctx.currentTime + startAt + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + startAt + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime + startAt);
    osc.stop(this.ctx.currentTime + startAt + dur + 0.05);
  }

  // Kokok tangkap: dua nada naik, makin tinggi makin besar kombo.
  catchSound(combo) {
    this.ensure();
    const lift = Math.min(combo, 8) * 28;
    this.tone(660 + lift, 0, 0.09, 'square', 0.08);
    this.tone(990 + lift, 0.07, 0.14, 'square', 0.08);
  }

  diamondSound() {
    this.ensure();
    this.tone(880, 0, 0.08, 'sine', 0.1);
    this.tone(1174, 0.06, 0.08, 'sine', 0.1);
    this.tone(1568, 0.12, 0.16, 'sine', 0.1);
  }

  nearMissSound() {
    this.ensure();
    this.tone(520, 0, 0.07, 'triangle', 0.09);
    this.tone(780, 0.06, 0.1, 'triangle', 0.09);
  }

  hurtSound() {
    this.ensure();
    this.tone(220, 0, 0.16, 'sawtooth', 0.12);
    this.tone(147, 0.1, 0.22, 'sawtooth', 0.12);
  }

  jumpSound() {
    this.ensure();
    this.tone(300, 0, 0.08, 'sine', 0.05);
    this.tone(460, 0.05, 0.08, 'sine', 0.05);
  }

  waveSound() {
    this.ensure();
    this.tone(523, 0, 0.1, 'triangle', 0.08);
    this.tone(659, 0.09, 0.1, 'triangle', 0.08);
    this.tone(784, 0.18, 0.18, 'triangle', 0.08);
  }

  gameOverSound() {
    this.ensure();
    this.tone(392, 0, 0.22, 'triangle', 0.1);
    this.tone(311, 0.2, 0.22, 'triangle', 0.1);
    this.tone(233, 0.4, 0.45, 'triangle', 0.1);
  }
}
