// all sounds made in code: stick on wood, leaves, olives on the net, steps in the grass, wind and birds
export class Sfx {
  constructor() { this.c = null; this.last = 0; }
  /* on the farm it plays through the farm's own sound system (oliveiro/sound.js). A second one would stay silent on a phone when a controller starts the picking, because only a touch wakes a new one */
  start(fresh) {
    try {
      const S = typeof window !== "undefined" && window.OlvSound, d = S && S.desk && S.desk(); if (S && S.desk) { if (!S.on || !d) { if (this.c) this.stop(); return; } if (this.c === d.ac) return; this.stop(); this.shared = true; this.build(d.ac); return; }
      if (this.c && !fresh) { if (this.c.state !== "running") this.c.resume(); return; } this.stop(); const c = new (window.AudioContext || window.webkitAudioContext)(); c.resume(); this.build(c);
    } catch (e) { this.c = null; }
  }
  build(c) { this.c = c; this.mo = null; const g = this.out = c.createGain(); g.gain.value = .8; const l = this.lim = c.createDynamicsCompressor(); g.connect(l); l.connect(c.destination); const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const w = this.src(true), f = c.createBiquadFilter(), v = c.createGain(), o = c.createOscillator(), og = c.createGain(); f.type = "lowpass"; f.frequency.value = 420; v.gain.value = .035; o.frequency.value = .11; og.gain.value = .02; o.connect(og); og.connect(v.gain); w.connect(f); f.connect(v); v.connect(g); w.start(); o.start(); this.wind = [w, o]; }
  src(loop) { const s = this.c.createBufferSource(); s.buffer = this.nb; s.loop = !!loop; s.loopStart = 0; return s; }
  hiss(type, f, q, vol, len, at = 0, f2) { if (!this.c) return; const c = this.c, t = c.currentTime + at, s = this.src(), b = c.createBiquadFilter(), g = c.createGain(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * 1.5); s.stop(t + len + .02); }
  tone(f, vol, len, at = 0, f2, type = "sine") { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + .02); }
  swing() { this.hiss("bandpass", 500, 1.2, .16, .2, 0, 1500); }
  hit() { const r = .9 + Math.random() * .25; this.tone(310 * r, .32, .09, 0, 190 * r, "triangle"); this.tone(840 * r, .10, .05); this.hiss("bandpass", 1500 * r, 1.4, .5, .06); this.hiss("highpass", 3200, .5, .22, .42, .02); this.hiss("bandpass", 5200, .8, .15, .6, .08); }
  leaves(v = .08) { this.hiss("highpass", 3600, .6, v, .3); }
  drop() { const n = this.c && this.c.currentTime; if (!n || n - this.last < .011) return; this.last = n; const r = .8 + Math.random() * .6; this.tone(230 * r, .055, .035, 0, 120 * r); this.hiss("bandpass", 1300 * r, 2, .075, .025); }
  pail(full) { const r = .9 + Math.random() * .3; if (full < .12) { this.tone(720 * r, .06, .12); this.tone(1690 * r, .03, .09); } this.hiss("bandpass", 900 * r, 2, .13, .03); }
  step() { const r = .8 + Math.random() * .5; this.hiss("lowpass", 520 * r, .7, .16, .10); this.hiss("bandpass", 2600 * r, .7, .055, .15, .02); }
  cloth(v) { this.hiss("bandpass", 1900 + Math.random() * 900, .6, v, .22); }
  focus(on) { this.tone(on ? 70 : 150, .3, .5, 0, on ? 160 : 60); this.hiss("lowpass", on ? 300 : 1400, .7, .2, .45, 0, on ? 1800 : 250); }
  set() { this.tone(180, .2, .12, 0, 90); this.tone(940, .05, .2); }
  motor(on, k = 1) { if (!this.c || !!this.mo === on) return; const c = this.c; if (on) { const a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); a.type = b.type = "sawtooth"; a.frequency.value = 92 * k; b.frequency.value = 139 * k; f.type = "lowpass"; f.frequency.value = 900; g.gain.setValueAtTime(.0001, c.currentTime); g.gain.linearRampToValueAtTime(.09, c.currentTime + .12); a.connect(f); b.connect(f); f.connect(g); g.connect(this.out); a.start(); b.start(); this.mo = { a, b, g }; } else { const m = this.mo; this.mo = null; m.g.gain.linearRampToValueAtTime(.0001, c.currentTime + .15); m.a.stop(c.currentTime + .2); m.b.stop(c.currentTime + .2); } }
  bird() { if (!this.c) return; const f = 2600 + Math.random() * 1500, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * .15), .010, .09, i * .13, f * (.8 + Math.random() * .4)); }
  stop() { const c = this.c; this.c = null; if (!c) return; try { if (this.mo) this.motorOff(c); for (const q of this.wind || []) q.stop(); } catch (e) { /* gone already */ } if (this.shared) { const l = this.lim; setTimeout(() => { try { l.disconnect(); } catch (e) { /* gone */ } }, 700); } else c.close().catch(() => {}); }
  motorOff(c) { const m = this.mo; this.mo = null; m.a.stop(c.currentTime + .2); m.b.stop(c.currentTime + .2); }
}
