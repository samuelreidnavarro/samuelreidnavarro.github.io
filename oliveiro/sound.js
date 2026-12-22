/* Oliveiro: every sound is made here, no recordings. A plucked string for picking, a hoof, a stone, a coin,
   and, if wanted, a guitar that makes up slow tunes over a minor key by itself. */
(function (root) {
  var ac = null, out = null, bus = null, S = { on: true, music: false, mat: 0 }, strings = {}, timer = 0, beat = 0, next = 0, mel = 69;
  function ready() {
    if (!ac) { var K = root.AudioContext || root.webkitAudioContext; if (!K) return false; ac = new K(); out = ac.createGain(); out.gain.value = .5;
      /* many sounds at once must never go over the top: a limiter catches the peaks, the gain after it undoes its own boost */
      var lim = ac.createDynamicsCompressor(), end = ac.createGain(); lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12; end.gain.value = .48; out.connect(lim); lim.connect(end); end.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .55; bus.connect(out);
      var d = ac.createDelay(1), f = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = .29; f.gain.value = .28; lp.type = "lowpass"; lp.frequency.value = 1800; bus.connect(d); d.connect(lp); lp.connect(f); f.connect(d); f.connect(out); }
    if (ac.state !== "running" && !document.hidden) ac.resume(); return true;
  }
  /* Karplus-Strong string, one buffer per note */
  function string(m) {
    if (strings[m]) return strings[m]; var sr = ac.sampleRate, n = Math.floor(sr * 1.7), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), p = Math.round(sr / (440 * Math.pow(2, (m - 69) / 12))), i, ring = new Float32Array(p), prev = 0;
    for (i = 0; i < p; i++) { var w = Math.random() * 2 - 1; ring[i] = prev = w * .6 + prev * .4; }
    for (i = 0; i < n; i++) { var k = i % p, v = ring[k]; ring[k] = (v * .52 + ring[(k + 1) % p] * .48) * .9965; d[i] = v * Math.min(1, (n - i) / (sr * .25)); }
    return strings[m] = b;
  }
  function pluck(m, t, v, to) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(m); g.gain.value = v; s.connect(g); g.connect(to || out); s.start(t || ac.currentTime); }
  function tone(f, f2, len, v, type) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02); }
  /* a cupful of olives tumbling onto a pile: a brush of leaves, then many small dull knocks, close together at first,
     then a few late ones that bounce. Painted sample by sample; n = how many olives, returns mono samples */
  /* what they fall into: cloth and wicker, black plastic buckets, crates, deep bins. size: lower knocks; ring: how much the empty vessel hums, and where */
  var MAT = [{ size: 1, ring: 0, f: 120 }, { size: 1.05, ring: .9, f: 175 }, { size: .9, ring: .35, f: 260 }, { size: 1.25, ring: 1.1, f: 112 }, { size: 1.2, ring: .9, f: 130 }, { size: 1.1, ring: .8, f: 150 }, { size: 1.3, ring: 1.1, f: 105 }];
  function tumble(sr, n, len, mat) {
    mat = MAT[mat || 0];
    var N = Math.floor(sr * len), d = new Float32Array(N), i, k, lp = 0, hp = 0;
    if (n > 5) for (i = 0; i < sr * .16; i++) { var w = Math.random() * 2 - 1; lp += (w - lp) * .45; hp += (lp - hp) * .12; var u = i / (sr * .16); d[i] += (lp - hp) * .04 * Math.sin(Math.PI * Math.sqrt(u)) * (.6 + .4 * Math.sin(i / sr * 190)); }
    function knock(t, v, size) {
      var a = Math.floor(t * sr), f = (125 + Math.random() * 95) / size, f2 = f * (1.9 + Math.random() * .4), dec = .026 + Math.random() * .02 * size, m = Math.min(N - a, Math.floor(sr * dec * 7)), low = 0, ph = Math.random() * .6;
      for (k = 0; k < m; k++) { var q = k / sr, e = Math.exp(-q / dec), on = Math.min(1, q / .0007); low += (Math.random() * 2 - 1 - low) * .16;
        d[a + k] += v * on * (Math.sin(6.283 * f * (q + .55 * dec * (1 - e)) + ph) * e * 1.15 + Math.sin(6.283 * f2 * q) * Math.exp(-q / (dec * .4)) * .42 + low * Math.exp(-q / (dec * .16)) * .5); }
    }
    for (i = 0; i < n; i++) {
      var t = (n > 5 ? .045 : .004) + Math.pow(Math.random(), 1.5) * (len - .2) * .72, v = (.3 + Math.random() * .7) * (1 - .55 * t / len), z = (.8 + Math.random() * .5) * mat.size;
      knock(t, v, z); if (Math.random() < .5) { var g = .045 + Math.random() * .035; knock(Math.min(len - .1, t + g), v * .35, z * .92); if (Math.random() < .5) knock(Math.min(len - .1, t + g * 1.6), v * .16, z * .88); }
    }
    if (mat.ring) { var R = Math.exp(-1 / (sr * .028)), co = 2 * R * Math.cos(6.283 * mat.f / sr), y1 = 0, y2 = 0, g = mat.ring * .035; for (i = 0; i < N; i++) { var y = d[i] * g + co * y1 - R * R * y2; y2 = y1; y1 = y; d[i] += y; } }
    var top = 0; for (i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * 1.5); top = Math.max(top, Math.abs(d[i])); }
    for (i = 0; i < N; i++) d[i] *= .9 / top * Math.min(1, (N - i) / (sr * .03)); return d;
  }
  var cups = {}, turn = 0, cupsOn = [];
  function cup(n, len, key) { var d = tumble(ac.sampleRate, n, len, S.mat), b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); (cups[key] = cups[key] || []).push(b); }
  function olives(n, len, vol) {
    var key = n + "/" + S.mat, L = cups[key]; if (!L) { cup(n, len, key); L = cups[key]; for (var i = 0; i < 7; i++) setTimeout(function () { if (key === n + "/" + S.mat) cup(n, len, key); }, 60 + i * 70); }
    turn = (turn + 1 + Math.floor(Math.random() * 4)) % L.length;
    var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = L[turn]; s.playbackRate.value = .93 + Math.random() * .14; s.connect(g); g.connect(out);
    /* fast tapping: at most three cupfuls sound together; the oldest fades out, and each new one is a little softer */
    while (cupsOn.length > 2) { var o = cupsOn.shift(), t = ac.currentTime; o.g.gain.setValueAtTime(o.v, t); o.g.gain.linearRampToValueAtTime(0, t + .05); o.s.stop(t + .06); }
    var v = vol / Math.sqrt(1 + cupsOn.length), me = { s: s, g: g, v: v }; g.gain.value = v; cupsOn.push(me); s.onended = function () { var k = cupsOn.indexOf(me); if (k >= 0) cupsOn.splice(k, 1); }; s.start();
  }
  /* a footstep, painted sample by sample: the heel comes down softly, then the sole rolls over what lies there.
     body: how low and how strong the thump is; hush: brushing of grass; grit: how many little stones or dry stalks; ring: a hollow floor */
  var WALK = { grass: { f: 74, body: .5, hush: .34, grit: 9, high: .3 }, road: { f: 82, body: .55, hush: .1, grit: 34, high: .5 }, wood: { f: 96, body: .8, hush: .04, grit: 2, high: .3, ring: 168 }, land: { f: 62, body: 1, hush: .4, grit: 22, high: .4 }, hoof: { f: 150, body: .6, hush: .03, grit: 6, high: .45, ring: 420 } }, soles = {};
  function sole(sr, w) {
    var N = Math.floor(sr * .34), d = new Float32Array(N), i, k, lp = 0, lp2 = 0, bp = 0, roll = .055 + Math.random() * .025, f = w.f * (.9 + Math.random() * .2);
    for (i = 0; i < N; i++) { var q = i / sr, n = Math.random() * 2 - 1, u = Math.max(0, q - roll); lp += (n - lp) * .035; lp2 += (n - lp2) * .42; bp += (lp2 - bp) * .1;
      var heel = Math.min(1, q / .006) * Math.exp(-q / .034), toe = u > 0 ? Math.min(1, u / .012) * Math.exp(-u / .05) : 0;
      d[i] = w.body * (Math.sin(6.283 * f * (q + .012 * (1 - Math.exp(-q / .02)))) * heel * .8 + lp * 2.6 * heel + lp * 1.3 * toe) + w.hush * (lp2 - bp) * (heel * .35 + toe * .9);
      if (w.ring) d[i] += w.body * .34 * Math.sin(6.283 * w.ring * q) * Math.min(1, q / .002) * Math.exp(-q / .026) + w.body * .12 * Math.sin(6.283 * w.ring * 1.62 * q) * Math.exp(-q / .014); }
    for (k = 0; k < w.grit; k++) { var a = Math.floor(sr * (.004 + Math.pow(Math.random(), 1.25) * .17)), len = Math.floor(sr * (.0025 + Math.random() * .006)), v = w.high * (.12 + Math.random() * .4) * (1 - a / sr / .22), h = 0, l = .25 + Math.random() * .45; for (i = 0; i < len && a + i < N; i++) { h += (Math.random() * 2 - 1 - h) * l; d[a + i] += h * v * Math.exp(-i / len * 3.5) * Math.min(1, i / 8); } }
    var top = .001; for (i = 0; i < N; i++) top = Math.max(top, Math.abs(d[i])); for (i = 0; i < N; i++) d[i] *= .8 / top * Math.min(1, (N - i) / (sr * .05)); return d;
  }
  S._sole = function (sr, k) { return sole(sr, WALK[k]); };
  S.step = function (kind, v) {
    if (!S.on || !ready()) return; var w = WALK[kind] || WALK.grass, L = soles[kind]; if (!L) { L = soles[kind] = []; for (var i = 0; i < 7; i++) { var d = sole(ac.sampleRate, w), b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); L.push(b); } L.n = 0; }
    L.n = (L.n + 1 + Math.floor(Math.random() * 3)) % L.length; var s = ac.createBufferSource(), g = ac.createGain(), hard = Math.min(1, Math.max(0, (v - 1.5) / 7)); s.buffer = L[L.n]; s.playbackRate.value = .94 + Math.random() * .1 + hard * .08; g.gain.value = (kind === "land" ? .75 : kind === "hoof" ? .5 : .3 + .3 * hard) * (.85 + Math.random() * .3); s.connect(g); g.connect(out); s.start();
  };
  /* an engine that keeps running: how fast it turns (0 to 1), how hard it works, and which one it is; no kind = off */
  var eng = null, HUM = { tractor: [30, 38, .5, 620], pickup: [42, 88, .42, 850], van: [40, 78, .42, 760], ape: [70, 130, .3, 1300] };
  S.motor = function (kind, turn, work) {
    if (!ac || (!eng && !kind)) return; var t = ac.currentTime, h = HUM[kind]; if (!h || !S.on) { if (eng) { eng.g.gain.setTargetAtTime(0, t, .12); var e = eng; eng = null; setTimeout(function () { e.o.forEach(function (o) { o.stop(); }); e.g.disconnect(); }, 900); } return; }
    if (!eng) { var g = ac.createGain(), f = ac.createBiquadFilter(), a = ac.createOscillator(), b = ac.createOscillator(), c = ac.createOscillator(), w = ac.createGain(); g.gain.value = 0; f.type = "lowpass"; a.type = "sawtooth"; b.type = "square"; c.type = "sine"; w.gain.value = .35; a.connect(f); b.connect(w); w.connect(f); c.connect(f); f.connect(g); g.connect(out); a.start(); b.start(); c.start(); eng = { g: g, f: f, o: [a, b, c] }; }
    var n = h[0] + h[1] * turn, wob = 1 + Math.sin(t * 31) * .02; eng.o[0].frequency.setTargetAtTime(n * wob, t, .05); eng.o[1].frequency.setTargetAtTime(n * .5, t, .05); eng.o[2].frequency.setTargetAtTime(n * 2, t, .05); eng.f.frequency.setTargetAtTime(h[3] * (.6 + turn + work * .7), t, .08); eng.g.gain.setTargetAtTime(h[2] * (.45 + .35 * turn + .3 * work), t, .1);
  };
  S._tumble = tumble;
  var last = {}, scale = [69, 71, 72, 74, 76, 77, 80, 81], pick = 0;
  var FX = {
    pick: function () { olives(17, .62, 1); }, olive: function () { olives(3, .32, .9); },
    whack: function () { tone(330, 120, .07, .4, "triangle"); tone(900, 420, .03, .16, "square"); },
    horn: function () { var t = ac.currentTime; [392, 494].forEach(function (q) { var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = q; f.type = "lowpass"; f.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.setValueAtTime(.2, t + .3); g.gain.linearRampToValueAtTime(0, t + .38); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + .4); }); },
    bray: function () { tone(520, 700, .34, .16, "sawtooth"); setTimeout(function () { if (S.on) tone(330, 210, .5, .2, "sawtooth"); }, 330); }, hoof: function () { tone(190, 85, .05, .22, "triangle"); },
    note: function () { pick = (pick + 1 + Math.floor(Math.random() * 3)) % scale.length; pluck(scale[pick], 0, .3); },
    drive: function () { tone(210, 90, .06, .3, "triangle"); setTimeout(function () { if (S.on) tone(180, 80, .06, .24, "triangle"); }, 85); },
    press: function () { tone(95, 42, .2, .55); }, sell: function () { tone(1320, 1310, .1, .1, "triangle"); setTimeout(function () { if (S.on) tone(1760, 1750, .22, .1, "triangle"); }, 60); },
    buy: function () { pluck(57, 0, .4); pluck(64, ac.currentTime + .06, .35); }, up: function () { [57, 64, 69, 73, 76].forEach(function (m, i) { pluck(m, ac.currentTime + i * .055, .35); }); },
    award: function () { [69, 73, 76, 81, 85].forEach(function (m, i) { pluck(m, ac.currentTime + i * .09, .4); }); }, gold: function () { [76, 81, 85, 88, 93].forEach(function (m, i) { pluck(m, ac.currentTime + i * .045, .36); }); },
    no: function () { tone(140, 110, .09, .16, "triangle"); }, cat: function () { tone(520, 760, .16, .1, "triangle"); setTimeout(function () { if (S.on) tone(760, 430, .28, .1, "triangle"); }, 150); }, thud: function () { tone(130, 45, .16, .5); }, buzz: function () { tone(190, 150, .22, .07, "sawtooth"); }
  };
  /* bass, chord, chord, chord; the tune walks between the notes of the chord */
  var CH = [[45, [60, 64, 69]], [45, [60, 64, 69]], [40, [59, 62, 68]], [40, [59, 62, 68]], [40, [59, 62, 68]], [40, [56, 62, 68]], [45, [60, 64, 69]], [45, [61, 64, 67]], [38, [62, 65, 69]], [38, [62, 65, 69]], [45, [60, 64, 69]], [45, [60, 64, 69]], [40, [59, 62, 68]], [40, [56, 62, 68]], [45, [60, 64, 69]], [45, [60, 64, 69]]];
  var SC = [64, 65, 68, 69, 71, 72, 74, 76, 77, 80, 81, 83, 84], rest = 0;
  function play() {
    if (!S.music || !ac || ac.state !== "running") return; if (next < ac.currentTime) next = ac.currentTime + .1;
    while (next < ac.currentTime + .5) {
      var c = CH[Math.floor(beat / 8) % CH.length], b = beat % 8, t = next + Math.random() * .012;
      if (b === 0) pluck(c[0], t, .42, bus); if (b === 4) pluck(c[0] + 7, t, .3, bus); if (b === 2 || b === 6) c[1].forEach(function (m, i) { pluck(m, t + i * .012, .13, bus); });
      if (beat % 64 >= 60) rest = 1; else if (rest > 0) rest--; else {
        var tones = SC.filter(function (m) { return b % 4 ? Math.abs(m - mel) < 5 && m !== mel : c[1].some(function (q) { return (q - m) % 12 === 0; }) && Math.abs(m - mel) < 8; });
        if (tones.length) { mel = tones[Math.floor(Math.random() * tones.length)]; pluck(mel + 12, t, .22, bus); if (Math.random() < .12) { pluck(mel + 12, t + .07, .14, bus); pluck(mel + 12, t + .14, .16, bus); } } rest = b % 2 ? 0 : [0, 0, 1, 1, 3][Math.floor(Math.random() * 5)]; }
      beat++; next += .235;
    }
  }
  S.wake = function () { if (S.on || S.music) ready(); };
  S.play = function (n) { if (!S.on || !ready()) return; var t = ac.currentTime; if (last[n] && t - last[n] < (n === "pick" ? .07 : .06)) return; last[n] = t; try { FX[n](); } catch (e) {} };
  S.setMusic = function (b) { S.music = b; if (b && ready() && !timer) timer = setInterval(play, 140); if (!b && timer) { clearInterval(timer); timer = 0; } };
  document.addEventListener("visibilitychange", function () { if (!ac) return; if (document.hidden) ac.suspend(); else if (S.on || S.music) ac.resume(); });
  root.OlvSound = S;
})(window);
