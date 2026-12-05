'use strict';
/*
 * Web Audio: the AudioContext, the clock the gig is judged against, and every
 * sound (all synthesized — no audio files).
 *
 * CLOCKS. `currentTime` is when the audio thread is *rendering*; the speakers
 * play that a little later (output latency). Players hit along to what they
 * *hear*, so the gig uses a "heard" clock:
 *     now() = currentTime - latency
 * where `latency` is estimated from getOutputTimestamp() (the contextTime ↔
 * performanceTime pair) and smoothed. Visual note positions and judged press
 * times both use this one clock, so they always agree with each other.
 * A press is converted with eventTime(event.timeStamp): "heard now" minus how
 * long ago the key went down — i.e. judged at the moment it happened, not the
 * frame it was processed. If getOutputTimestamp is missing/implausible the
 * latency stays 0 and everything falls back to plain currentTime.
 */
window.TN = window.TN || {};

TN.audio = {
  ctx: null,
  master: null,
  noiseBuf: null,
  latency: 0,
  latencyOk: false,

  // Must be called from a user gesture (keydown/pointerdown) — autoplay policy.
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC({ latencyHint: 'interactive' });
        this.master = this.ctx.createGain();
        this.master.gain.value = TN.CONFIG.MASTER_VOLUME;
        this.master.connect(this.ctx.destination);
        const len = this.ctx.sampleRate;      // 1 s of white noise, reused
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      console.warn('[audio] unlock failed', e);
    }
  },

  get unlocked() { return !!this.ctx; },

  // Raw audio-thread time (s). Falls back to a perf clock if no audio at all.
  raw() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; },

  // Call once per frame: refresh the output-latency estimate.
  update() {
    const ctx = this.ctx;
    if (!ctx || typeof ctx.getOutputTimestamp !== 'function') return;
    const o = ctx.getOutputTimestamp();
    if (!o || !(o.performanceTime > 0) || !(o.contextTime > 0)) return;
    const heardNow = o.contextTime + (performance.now() - o.performanceTime) / 1000;
    const raw = ctx.currentTime - heardNow;
    if (raw < -0.02 || raw > 0.5) return;     // implausible sample — ignore it
    const lat = Math.max(0, raw);
    if (!this.latencyOk) { this.latency = lat; this.latencyOk = true; }
    else this.latency += (lat - this.latency) * 0.05;   // smooth out jitter
  },

  // The "heard" clock, in context seconds.
  now() { return this.raw() - this.latency; },

  // Convert a DOM event timeStamp (performance.now() timebase) to heard time.
  eventTime(perfMs) {
    const age = Math.max(0, performance.now() - perfMs) / 1000;
    return this.now() - age;
  },

  // ------------------------------------------------------------ primitives
  _t(when) {
    const now = this.ctx.currentTime;
    return (when === undefined || when === null || when < now) ? now : when;
  },

  tone(o) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this._t(o.when);
    const dur = o.dur || 0.1;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const atk = o.attack || 0.003;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.03);
  },

  noise(o) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this._t(o.when);
    const dur = o.dur || 0.1;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.value = o.freq || 1000;
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    const atk = o.attack || 0.002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.2, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
  },

  // ----------------------------------------------------------- gig sounds
  // Low "don" (type 0) and bright "ka" (type 1), Taiko style.
  don(when) {
    this.tone({ freq: 170, to: 55, dur: 0.28, gain: 0.9, when });
    this.noise({ filter: 'lowpass', freq: 700, dur: 0.04, gain: 0.35, when });
  },
  ka(when) {
    this.noise({ filter: 'bandpass', freq: 3200, q: 2, dur: 0.07, gain: 0.7, when });
    this.tone({ type: 'triangle', freq: 1150, to: 880, dur: 0.05, gain: 0.25, when });
  },
  hit(type, when) { if (type === 0) this.don(when); else this.ka(when); },

  click(when, accent) {
    this.tone({ type: 'square', freq: accent ? 1760 : 1320, dur: 0.03, gain: accent ? 0.09 : 0.06, when });
  },
  kick(when) { this.tone({ freq: 120, to: 42, dur: 0.18, gain: 0.45, when }); },
  snare(when) {
    this.noise({ filter: 'highpass', freq: 1800, dur: 0.11, gain: 0.16, when });
    this.tone({ type: 'triangle', freq: 230, to: 180, dur: 0.06, gain: 0.08, when });
  },
  hat(when) { this.noise({ filter: 'highpass', freq: 8000, dur: 0.025, gain: 0.045, when }); },
  bass(freq, dur, when) { this.tone({ type: 'triangle', freq, dur, gain: 0.17, attack: 0.01, when }); },
  missThud() { this.tone({ freq: 95, to: 60, dur: 0.12, gain: 0.12 }); },
  cheer() { this.noise({ filter: 'bandpass', freq: 1300, q: 0.6, attack: 0.25, dur: 1.3, gain: 0.22 }); },
  boo() { this.tone({ type: 'sawtooth', freq: 140, to: 90, attack: 0.15, dur: 0.9, gain: 0.07 }); },

  // ------------------------------------------------------------ UI sounds
  blip() { this.tone({ type: 'square', freq: 880, dur: 0.04, gain: 0.05 }); },
  confirm() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone({ type: 'square', freq: 660, dur: 0.06, gain: 0.07, when: t });
    this.tone({ type: 'square', freq: 990, dur: 0.09, gain: 0.07, when: t + 0.06 });
  },
  error() { this.tone({ type: 'square', freq: 140, dur: 0.14, gain: 0.08 }); },
  coin() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone({ type: 'square', freq: 1320, dur: 0.06, gain: 0.06, when: t });
    this.tone({ type: 'square', freq: 1760, dur: 0.12, gain: 0.06, when: t + 0.06 });
  },
  tick() { this.tone({ type: 'square', freq: 1500, dur: 0.015, gain: 0.025 }); },
  slap() { this.noise({ filter: 'lowpass', freq: 1200, dur: 0.09, gain: 0.35 }); },
  rummage() { this.noise({ filter: 'bandpass', freq: 500, q: 0.8, dur: 0.45, gain: 0.3, attack: 0.05 }); },
  slide() { this.noise({ filter: 'bandpass', freq: 380, q: 0.7, attack: 0.08, dur: 0.75, gain: 0.35 }); this.tone({ type: 'square', freq: 90, dur: 0.08, gain: 0.08 }); },
  step() { this.noise({ filter: 'lowpass', freq: 380, dur: 0.05, gain: 0.07 }); },
  bubble() { this.tone({ freq: 600 + Math.random() * 500, to: 1200, dur: 0.06, gain: 0.04 }); },
  clang() { this.tone({ type: 'triangle', freq: 420, to: 300, dur: 0.25, gain: 0.12 }); this.noise({ filter: 'highpass', freq: 2500, dur: 0.08, gain: 0.12 }); },
  caught() { this.tone({ type: 'sawtooth', freq: 260, to: 110, dur: 0.35, gain: 0.1 }); },
  jingle() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      this.tone({ type: 'square', freq: f, dur: 0.14, gain: 0.07, when: t + i * 0.12 }));
  },
};
