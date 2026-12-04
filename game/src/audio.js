'use strict';
/* WebAudio bleeps — no audio files, no network. Silent until the first
   user gesture creates the AudioContext (browsers require it). */
const AudioFX = {
  ctx: null,
  enabled: true,
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  blip(freq, dur, type, vol, when) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },
  select() { this.blip(520, 0.07, 'triangle', 0.05); },
  submit() {
    this.blip(660, 0.09, 'sine', 0.09);
    this.blip(880, 0.12, 'sine', 0.09, 0.07);
    this.blip(1320, 0.16, 'sine', 0.07, 0.14);
  },
  invalid() {
    this.blip(180, 0.12, 'sawtooth', 0.06);
    this.blip(140, 0.16, 'sawtooth', 0.06, 0.09);
  },
  hint() { this.blip(980, 0.1, 'triangle', 0.06); this.blip(740, 0.14, 'triangle', 0.06, 0.08); },
  tick() { this.blip(1040, 0.05, 'square', 0.03); },
  gameOver() {
    this.blip(523, 0.16, 'sine', 0.09);
    this.blip(392, 0.16, 'sine', 0.09, 0.15);
    this.blip(330, 0.28, 'sine', 0.09, 0.3);
  },
};
