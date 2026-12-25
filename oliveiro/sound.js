/* Oliveiro: every sound is made here, no recordings. A plucked string for picking, a hoof, a stone, a coin,
   and, if wanted, a guitar that makes up slow tunes over a minor key by itself. */
(function (root) {
  var ac = null, out = null, bus = null, S = { on: true, music: false, mat: 0 }, strings = {}, timer = 0, beat = 0, next = 0, mel = 69, away = false, born = 0;
  function start() { try { var p = ac.resume(); if (p && p.catch) p.catch(function () { }); } catch (e) { /* the next tap tries again */ } }
  /* iPhone: after another app was in front, the sound can stay dead although it says "running" (WebKit bugs 263627 and 276687).
     Only a new sound system helps for certain. It must be made in a click: a finger lifted from the picture does not count on the iPhone, so a game can set
     S.onback and show something to tap. What was painted is kept. */
  var APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  function renew() { var old = ac; away = false; ac = null; air = null; last = {}; next = 0; cupsOn = []; try { var p = old.close(); if (p && p.catch) p.catch(function () { }); } catch (e) { /* already gone */ } ready(); check(); }
  /* does the clock of the sound really go? */
  function check(stuck) { var a = ac, t = a.currentTime; setTimeout(function () { if (ac === a && !document.hidden && (a.state !== "running" || a.currentTime === t)) { away = true; if (stuck) stuck(); } }, 700); }
  function back() { if (!ac || document.hidden || !(S.on || S.music)) return; if (APPLE && S.onback) return S.onback(); start(); check(S.onback); }
  function tapped(e) { if (ac && (S.on || S.music)) { if (away && e.type !== "touchend") renew(); else if (ac.state !== "running") start(); } }
  ["touchend", "click", "keydown"].forEach(function (n) { addEventListener(n, tapped, { capture: true, passive: true }); });
  addEventListener("pageshow", function (e) { if (e.persisted) { away = away || APPLE; back(); } });
  /* for music.js: the sound system of now (a new number after it was made anew) and a way in */
  S.desk = function () { return ac ? { ac: ac, out: out, n: born } : null; };
  /* is there really sound? A browser only gives it after a touch, a click or a key; a button on a controller does not count, and after another app was in front an iPhone needs a new touch */
  S.live = function () { return !!ac && ac.state === "running" && !away; };
  function ready() {
    if (!ac) { var K = root.AudioContext || root.webkitAudioContext; if (!K) return false; ac = new K(); born++; out = ac.createGain(); out.gain.value = .5;
      /* many sounds at once must never go over the top: a limiter catches the peaks, the gain after it undoes its own boost */
      var lim = ac.createDynamicsCompressor(), end = ac.createGain(); lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12; end.gain.value = .48; out.connect(lim); lim.connect(end); end.connect(ac.destination); bus = ac.createGain(); bus.gain.value = .55; bus.connect(out);
      var d = ac.createDelay(1), f = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = .29; f.gain.value = .28; lp.type = "lowpass"; lp.frequency.value = 1800; bus.connect(d); d.connect(lp); lp.connect(f); f.connect(d); f.connect(out); }
    if (ac.state !== "running" && !document.hidden) start(); if (!soles.grass) ahead(); return true;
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
    var key = n + "/" + S.mat, L = cups[key]; if (!L) { cup(n, len, key); L = cups[key]; for (var i = 0; i < 7; i++) later("tumble", [ac.sampleRate, n, len, S.mat], function (d) { cups[key].push(buf(d, ac.sampleRate)); }); }
    turn = (turn + 1 + Math.floor(Math.random() * 4)) % L.length;
    var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = L[turn]; s.playbackRate.value = .93 + Math.random() * .14; s.connect(g); g.connect(out);
    /* fast tapping: at most three cupfuls sound together; the oldest fades out, and each new one is a little softer */
    while (cupsOn.length > 2) { var o = cupsOn.shift(), t = ac.currentTime; o.g.gain.setValueAtTime(o.v, t); o.g.gain.linearRampToValueAtTime(0, t + .05); o.s.stop(t + .06); }
    var v = vol / Math.sqrt(1 + cupsOn.length), me = { s: s, g: g, v: v }; g.gain.value = v; cupsOn.push(me); s.onended = function () { var k = cupsOn.indexOf(me); if (k >= 0) cupsOn.splice(k, 1); }; s.start();
  }
  /* a footstep, painted sample by sample: the heel comes down softly, then the sole rolls over what lies there.
     body: how low and how strong the thump is; hush: brushing of grass; grit: how many little stones or dry stalks; ring: a hollow floor */
  /* tap: the leather of the sole, what a small loudspeaker plays of a step. two: hoofs meet the ground twice, edge and sole */
  var WALK = { grass: { f: 92, body: .5, hush: .34, grit: 9, high: .3, tap: .5 }, road: { f: 104, body: .55, hush: .1, grit: 34, high: .5, tap: .7 }, stone: { f: 128, body: .5, hush: .05, grit: 9, high: .4, ring: 390, tap: 1 }, wood: { f: 112, body: .8, hush: .04, grit: 2, high: .3, ring: 196, tap: .7 }, land: { f: 74, body: 1, hush: .4, grit: 22, high: .4, tap: .5 }, hoof: { f: 170, body: .42, hush: .1, grit: 10, high: .32, ring: 560, tap: .8, two: .017 }, clop: { f: 210, body: .34, hush: .02, grit: 5, high: .4, ring: 840, bell: 1, tap: 1, two: .013 } }, soles = {};
  function sole(sr, w) {
    var N = Math.floor(sr * .34), d = new Float32Array(N), i, k, knock = 0, lp = 0, lp2 = 0, bp = 0, roll = .055 + Math.random() * .025, f = w.f * (.9 + Math.random() * .2);
    for (i = 0; i < N; i++) { var q = i / sr, n = Math.random() * 2 - 1, u = Math.max(0, q - roll); lp += (n - lp) * .035; lp2 += (n - lp2) * .42; bp += (lp2 - bp) * .1;
      var heel = Math.min(1, q / .006) * Math.exp(-q / .034), toe = u > 0 ? Math.min(1, u / .012) * Math.exp(-u / .05) : 0;
      d[i] = w.body * (Math.sin(6.283 * f * (q + .012 * (1 - Math.exp(-q / .02)))) * heel * .62 + lp * 2.4 * heel + lp * 1.3 * toe) + w.hush * (lp2 - bp) * (heel * .35 + toe * .9); knock = w.tap * ((n * .5 + lp2 * .8 - knock * .2) * Math.exp(-q / .004) * .34 + Math.sin(6.283 * f * 3.1 * q) * Math.exp(-q / .015) * .4 + Math.sin(6.283 * f * 5.3 * q) * Math.exp(-q / .008) * .22) * Math.min(1, q / .0012) + (u > 0 ? w.tap * lp2 * Math.min(1, u / .004) * Math.exp(-u / .016) * .28 : 0); d[i] += knock;
      if (w.ring) for (k = 0; k < (w.two ? 2 : 1); k++) { var z = q - k * (w.two || 0), rf = w.ring * (f / w.f) * (k ? 1.13 : 1), e = z > 0 ? (k ? .7 : 1) * Math.min(1, z / .001) * (w.two ? 1.5 : 1) : 0; if (e) d[i] += e * (w.body * .42 * Math.sin(6.283 * rf * z) * Math.exp(-z / (w.two ? .019 : .026)) + w.body * (w.bell ? .3 : .16) * Math.sin(6.283 * rf * 1.62 * z) * Math.exp(-z / .013) + w.body * (w.bell ? .22 : .08) * Math.sin(6.283 * rf * 2.71 * z) * Math.exp(-z / .007)); } }
    for (k = 0; k < w.grit; k++) { var a = Math.floor(sr * (.004 + Math.pow(Math.random(), 1.25) * .17)), len = Math.floor(sr * (.0025 + Math.random() * .006)), v = w.high * (.12 + Math.random() * .4) * (1 - a / sr / .22), h = 0, l = .25 + Math.random() * .45; for (i = 0; i < len && a + i < N; i++) { h += (Math.random() * 2 - 1 - h) * l; d[a + i] += h * v * Math.exp(-i / len * 3.5) * Math.min(1, i / 8); } }
    var top = .001; for (i = 0; i < N; i++) top = Math.max(top, Math.abs(d[i])); for (i = 0; i < N; i++) d[i] *= .8 / top * Math.min(1, (N - i) / (sr * .05)); return d;
  }
  /* painting a sound takes so long that pictures would be late. So a second thread does it, with this very file, and hands the samples over. Where there is none it happens here */
  var HERE = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : "", hand, asked = {}, nr = 0, JOB = {
    tumble: tumble, sole: function (sr, k) { return sole(sr, WALK[k]); }, paint: function (sr, k) { return paint(sr, k); }, strokes: function (sr, k, i) { return strokes(sr, HUM[k], SPEEDS(HUM[k])[i]); }, bed: function (k) { return bed(BED[k][0], BED[k][1]); }, song: function (k) { return song(k); }, hall: function (sr) { return hall(sr); }, babble: function (sr, txt, who, o) { return babble(sr, txt, person(who, o)); }
  };
  function here(q) { q.f(JOB[q.job].apply(null, q.args)); }
  function later(job, args, f) {
    if (hand === undefined) { try { hand = HERE && root.Worker && !S._force ? new Worker(HERE) : null; } catch (e) { hand = null; }
      if (hand) { hand.onmessage = function (e) { var q = asked[e.data.i]; delete asked[e.data.i]; if (q) q.f(e.data.d); }; hand.onerror = function () { var l = asked; asked = {}; hand = null; Object.keys(l).forEach(function (k, i) { setTimeout(function () { here(l[k]); }, i * 60); }); }; } }
    var q = { job: job, args: args, f: f }; if (!hand) return here(q); asked[++nr] = q; hand.postMessage({ i: nr, job: job, args: args });
  }
  function buf(d, sr) { var b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; }
  /* a few versions of one sound: asked for once, before anybody needs them */
  function stock(all, k, n, job, args, sr) { var L = all[k]; if (!L) { L = all[k] = []; L.n = 0; for (var i = 0; i < n; i++) later(job, args, function (d) { L.push(buf(d, sr)); if (L.wait) { var f = L.wait; L.wait = null; if (ac.currentTime - L.at < .4) f(); } }); } return L; }
  function feet(k) { return stock(soles, k, 7, "sole", [ac.sampleRate, k], ac.sampleRate); }
  function made(k) { return stock(done, k, k === "bray" ? 2 : 5, "paint", [ac.sampleRate, k], ac.sampleRate); }
  function ahead() { ["grass", "road", "land", "stone", "wood"].forEach(feet); ["branch", "rustle", "patter", "shake", "knock"].forEach(made); }
  S._sole = function (sr, k) { return sole(sr, WALK[k]); };
  /* gain and pan: how loud it still is from here, and on which side. Without them it is you who walks */
  function spot(gain, pan) { if (gain === undefined) return out; var g = ac.createGain(); g.gain.value = gain; if (pan && ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(out); } else g.connect(out); return g; }
  S.step = function (kind, v, gain, pan) {
    if (!S.on || !ready()) return; var w = WALK[kind] || WALK.grass, L = feet(WALK[kind] ? kind : "grass"); if (!L.length) return;
    L.n = (L.n + 1 + Math.floor(Math.random() * 3)) % L.length; var s = ac.createBufferSource(), g = ac.createGain(), hard = Math.min(1, Math.max(0, (v - 1.5) / 7)); s.buffer = L[L.n]; s.playbackRate.value = .94 + Math.random() * .1 + hard * .08; g.gain.value = (kind === "land" ? .75 : kind === "hoof" || kind === "clop" ? .5 : .3 + .3 * hard) * (.85 + Math.random() * .3); s.connect(g); g.connect(spot(gain, pan)); s.start();
  };
  /* sounds that are painted once, in a few versions, and then played back */
  var PI2 = 6.283, rnd = function () { return Math.random() * 2 - 1; };
  var PAINT = {
    /* a pole that swishes through the leaves, knocks on a branch, and the leaves settle */
    branch: [.62, function (q, m, i) { var a = m.a || (m.a = 330 + Math.random() * 130); m.l = (m.l || 0) + (rnd() - (m.l || 0)) * .5; m.h = (m.h || 0) + (m.l - (m.h || 0)) * .16; var leaf = m.l - m.h, u = q - .05; if (i % 300 === 0) m.r = Math.pow(Math.random(), 2);
      return leaf * .5 * Math.exp(-Math.pow((q - .035) / .03, 2)) + (u > 0 ? (Math.sin(PI2 * a * u) * Math.exp(-u / .022) * .75 + Math.sin(PI2 * a * 2.31 * u) * Math.exp(-u / .011) * .4 + Math.sin(PI2 * 118 * u) * Math.exp(-u / .04) * .5 + leaf * (.2 + 1.1 * (m.r || 0)) * Math.exp(-u / .13)) * Math.min(1, u / .0015) : 0); }],
    /* the stones roll over the olives: a low rumble with crunching in it */
    grind: [.95, function (q, m, i) { m.l = (m.l || 0) + (rnd() - (m.l || 0)) * .018; m.c = (m.c || 0) + (rnd() - (m.c || 0)) * .3; if (Math.random() < .0016) m.k = .3 + Math.random() * .7; m.k = (m.k || 0) * .9965; var e = Math.sin(Math.PI * q / .95); return e * e * (m.l * 5 * (.8 + .2 * Math.sin(PI2 * 6 * q)) + m.c * m.k * .7); }],
    /* a big net sweeping through the air or over the grass */
    rustle: [.85, function (q, m) { var e = Math.pow(Math.sin(Math.PI * Math.min(1, q / .85)), 1.4), n = rnd(); m.l = (m.l || 0) + (n - (m.l || 0)) * (.09 + .22 * e); m.h = (m.h || 0) + (m.l - (m.h || 0)) * .05; if (Math.random() < .004) m.c = .5 + Math.random() * .5; m.c = (m.c || 0) * .985; return e * ((m.l - m.h) * .9 + n * m.c * .16) * (.8 + .2 * Math.sin(PI2 * 11 * q)); }],
    /* wood and iron under strain */
    creak: [.42, function (q, m) { m.f = m.f || 74 + Math.random() * 30; m.p = (m.p || 0) + m.f * (1 + .5 * q + .06 * rnd()) / m.sr; var s = m.p % 1, e = Math.min(1, q / .05) * Math.min(1, (.42 - q) / .12); m.y = (m.y || 0) + ((s < .16 ? 1 - s / .16 : 0) - .08 - (m.y || 0)) * .3; return e * (m.y * .7 + Math.sin(PI2 * 410 * q) * m.y * .5); }],
    /* hee and haw: breath drawn in high and hoarse, thrown out low, three times and getting tired */
    bray: [2.9, function (q, m) { var at = [0, .92, 1.8], n = q < at[1] ? 0 : q < at[2] ? 1 : 2, u = q - at[n], L = [.92, .88, 1.05][n], cut = [.40, .34, .28][n], hee = u < cut, x = hee ? u / cut : (u - cut) / (L - cut);
      if (!m.k) m.k = [0, 1, 2].map(function () { return .94 + Math.random() * .12; }); var f = m.k[n] * (hee ? 470 + 330 * Math.sin(x * 2.2) - n * 50 : 268 - 92 * x * x - n * 22), e = hee ? Math.min(1, x / .16) * Math.min(1, (1 - x) / .1) * .5 : Math.min(1, x / .05) * Math.min(1, (1 - x) / .4) * (1 - .3 * x);
      /* the folds of the throat beat unevenly: every second stroke is weaker, more so in the haw */ m.p = (m.p || 0) + f * (1 + .03 * rnd()) / m.sr; if (m.p >= 2) m.p -= 2; var s = m.p % 1, odd = m.p >= 1 ? 1 - (hee ? .12 : .42) : 1, rough = hee ? .8 + .2 * Math.sin(PI2 * 38 * q) : .68 + .32 * Math.sin(PI2 * (27 - 9 * x) * q), buzz = odd * (Math.exp(-s * (hee ? 7 : 9)) * 1.7 - .19) + rnd() * (hee ? .34 : .14);
      /* mouth and nose: narrow while the air goes in, wide open when it comes out */ var o = 0, z = hee ? [760, 1650, 3100] : [640 - 130 * x, 1240 - 220 * x, 2700]; m.z = m.z || z.slice(); for (var k = 0; k < 3; k++) { m.z[k] += (z[k] - m.z[k]) * .0012; var g = m[k] || (m[k] = [0, 0]), R = Math.exp(-Math.PI * [130, 190, 320][k] / m.sr), y = buzz * (1 - R) * [1, 1.5, 2.4][k] + 2 * R * Math.cos(PI2 * m.z[k] / m.sr) * g[0] - R * R * g[1]; g[1] = g[0]; g[0] = y; o += y * [1, .8, .5][k]; } return Math.max(0, e) * rough * (1 - n * .17) * o; }],
    /* a hand on a wooden lid */
    knock: [.2, function (q, m) { m.a = m.a || 150 + Math.random() * 40; return Math.min(1, q / .001) * (Math.sin(PI2 * m.a * q) * Math.exp(-q / .035) + .5 * Math.sin(PI2 * m.a * 2.7 * q) * Math.exp(-q / .014) + rnd() * .3 * Math.exp(-q / .006)); }],
    /* a crate of full bottles that is picked up or put down: wood, then glass against glass */
    clink: [.5, function (q, m) { if (!m.b) { m.b = []; for (var i = 0; i < 6; i++) m.b.push([.02 + Math.pow(Math.random(), 1.4) * .2, 2100 + Math.random() * 1500, .25 + Math.random() * .6]); m.w = 140 + Math.random() * 40; } var o = Math.min(1, q / .002) * (Math.sin(PI2 * m.w * q) * Math.exp(-q / .03) * .8 + rnd() * .15 * Math.exp(-q / .01)); for (var k = 0; k < 6; k++) { var u = q - m.b[k][0], f = m.b[k][1]; if (u > 0) o += m.b[k][2] * .42 * Math.min(1, u / .0008) * (Math.sin(PI2 * f * u) * Math.exp(-u / .035) + .5 * Math.sin(PI2 * f * 1.63 * u) * Math.exp(-u / .018)); } return o; }],
    /* a rain of olives on a net that lies on the grass: many small dull thuds, first dense, then single ones */
    patter: [1.15, function (q, m) { var L = m.d || (m.d = []), o = 0, k, u; if (Math.random() * m.sr < 280 * Math.min(1, q / .06) * Math.exp(-q / .30) + 5) L.push([q, 150 + Math.random() * 190, .25 + .75 * Math.random() * Math.random(), .007 + Math.random() * .009]); m.n = (m.n || 0) + (rnd() - (m.n || 0)) * .28; for (k = L.length - 1; k >= 0; k--) { u = q - L[k][0]; if (u > .07) { L.splice(k, 1); continue; } o += L[k][2] * Math.min(1, u / .0008) * (Math.sin(PI2 * L[k][1] * u * (1 - u * 3)) * Math.exp(-u / L[k][3]) + m.n * 1.5 * Math.exp(-u / .004)); } return o; }],
    /* the little motor of the shaker */
    shake: [.3, function (q, m) { m.p = (m.p || 0) + (88 + 4 * rnd()) / m.sr; var s = m.p % 1; m.l = (m.l || 0) + (rnd() - (m.l || 0)) * .4; return Math.sin(Math.PI * q / .3) * (Math.exp(-s * 7) * Math.sin(PI2 * s * 3.2) * .8 + m.l * .3 * (.5 + .5 * Math.sin(PI2 * 22 * q))); }]
  }, done = {};
  function paint(sr, k) { var w = PAINT[k], N = Math.floor(sr * w[0]), d = new Float32Array(N), m = { sr: sr }, i, top = .001; for (i = 0; i < N; i++) { d[i] = w[1](i / sr, m, i); top = Math.max(top, Math.abs(d[i])); } for (i = 0; i < N; i++) d[i] *= .85 / top * Math.min(1, (N - i) / (sr * .02)); return d; }
  S._paint = paint;
  function painted(k, vol, to) { var L = made(k); if (!L.length) { L.at = ac.currentTime; L.wait = function () { painted(k, vol, to); }; return; } var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = .93 + Math.random() * .14; g.gain.value = vol; s.connect(g); g.connect(to || out); s.start(); }
  /* something that happens a little way off: a blow with the pole, the mill, a hoof */
  S.near = function (k, gain, pan) { if (!S.on || !ready() || gain < .02) return; if (k === "olive") { olives(4, .36, gain * .8); return; } if (k === "hoof") return S.step("hoof", 3, gain, pan); if (PAINT[k]) return painted(k, .5, spot(gain, pan)); /* a horn and the like */ if (FX[k]) { var o = out; out = spot(gain, pan); try { FX[k](); } finally { out = o; } } };
  /* people talking: no real words, only the rhythm of what is written, said with another set of vowels. Everybody keeps the same voice, made from the name */
  var MOUTH = { a: [780, 1250, 2700], e: [480, 1900, 2600], i: [320, 2250, 2950], o: [470, 850, 2600], u: [350, 750, 2500] }, SWAP = { a: "o", e: "a", i: "e", o: "i", u: "u", y: "a" }, saying = null;
  function person(who, o) {
    var h = 7, i; for (i = 0; i < who.length; i++) h = (h * 33 + who.charCodeAt(i)) % 99991; var c = function (k) { return Math.floor(h / k) % 101 / 100; }, fem = o.fem === undefined ? /^(mother|dona|maria)\b|a$/i.test(who.split(" ")[0]) : o.fem, father = who === "Father" || who === "Francisco Ribeiro", old = o.age > 58;
    return { f: o.kid ? 265 + 70 * c(1) : fem ? 178 + 74 * c(1) - (old ? 14 : 0) : father ? 98 : 96 + 58 * c(1), size: o.kid ? 1.3 + .1 * c(3) : fem ? 1.1 + .14 * c(3) : father ? .95 : .92 + .15 * c(3), pace: (.86 + .34 * c(7)) * (o.kid ? .86 : old || father ? 1.16 : 1), sing: .5 + .9 * c(11), rough: (old ? .035 : .008) + .03 * c(13) * (fem || o.kid ? .4 : 1), air: .03 + .12 * c(17), dark: fem || o.kid ? .3 + .15 * c(19) : .2 + .16 * c(19) };
  }
  function babble(sr, txt, P) {
    var w = (txt.toLowerCase().normalize("NFD").replace(/[^a-z' ,.!?]/g, "").match(/[a-z']+|[,.!?]/g) || ["a"]), L = [], t = .02, i, j, loud = /!\W*$/.test(txt), ask = /\?\W*$/.test(txt);
    for (i = 0; i < w.length && L.length < 11; i++) { if (/[,.!?]/.test(w[i])) { if (L.length) t += .09 * P.pace; continue; } var s = w[i].match(/[^aeiouy]*[aeiouy]+/g) || [w[i] + "a"]; for (j = 0; j < s.length && j < 3; j++) { var c = s[j].charAt(0), v = SWAP[s[j].match(/[aeiouy]/) ? s[j].match(/[aeiouy]/)[0] : "a"], kind = /[sfxzcvh]/.test(c) ? "s" : /[ptkbdgqj]/.test(c) ? "t" : /[mn]/.test(c) ? "m" : /[lrw]/.test(c) ? "l" : "", d = (.088 + (j === 0 && w[i].length > 3 ? .035 : 0)) * P.pace, on = kind === "s" ? .055 : kind === "t" ? .035 : kind ? .04 : .012; L.push({ t: t, on: on, d: d, v: v, k: kind, up: j === 0 && w[i].length > 3 ? 1 : 0, r: Math.random(), hiss: /[sxzc]/.test(c) ? 5200 : 2600 }); t += on + d; } t += .018 * P.pace; }
    if (!L.length) return new Float32Array(1); var last = L[L.length - 1]; last.d += .09 * P.pace; t = last.t + last.on + last.d; var N = Math.floor(sr * (t + .09)), d = new Float32Array(N), F = [0, 1, 2].map(function () { return { f: 500, a: 0, b: 0, g: 0, x: 0, y: 0 }; }), n1 = 0, n2 = 0, f = P.f, ph = 0, l1 = 0, l2 = 0, amp = 0, na = 0, q = 0, top = .001;
    for (i = 0; i < N; i++) {
      var T0 = i / sr; while (q + 1 < L.length && T0 >= L[q + 1].t) q++; var y = L[q], u = T0 - y.t, x = (u - y.on) / y.d, talk = u >= y.on && x < 1, along = T0 / t;
      if (i % 24 === 0) { var m = MOUTH[y.v], shut = u < y.on, up = P.f * (loud ? 1.24 : 1) * Math.pow(2, P.sing * ((y.up ? 2.6 : 0) + (y.r - .5) * 3.4 + 1.5 - 4.2 * along + (q === L.length - 1 ? (ask ? 8 * Math.max(0, x) : loud ? 1 : -2.5 * Math.max(0, x)) : 0)) / 12); f += (up - f) * .06; for (j = 0; j < 3; j++) { var z = F[j], want = shut && (y.k === "m" || y.k === "l") ? [y.k === "m" ? 260 : 370, 1150, 2350][j] : m[j]; z.f += (want * P.size - z.f) * .09; var R = Math.exp(-Math.PI * [95, 120, 190][j] / sr), o = PI2 * Math.max(z.f, j ? 0 : f * 1.1) / sr; z.a = 2 * R * Math.cos(o); z.b = -R * R; z.g = (1 - R) * Math.sqrt(1 - 2 * R * Math.cos(2 * o) + R * R); } var hz = PI2 * y.hiss / sr; n1 = 2 * .86 * Math.cos(hz); }
      var e = talk ? Math.min(1, (u - y.on) / .012) * (q === L.length - 1 ? Math.min(1, (1 - x) / .45) : .75 + .25 * Math.sin(Math.PI * x)) : u < y.on ? (y.k === "m" ? .42 : y.k === "l" ? .5 : y.k ? 0 : .3) : 0; amp += (e - amp) * .012; ph += f * (1 + P.rough * rnd()) / sr; if (ph >= 1) ph -= 1; var g = f / sr, w0 = 2 * ph - 1; if (ph < g) { var a = ph / g; w0 -= a + a - a * a - 1; } else if (ph > 1 - g) { a = (ph - 1) / g; w0 -= a * a + a + a + 1; }
      l1 += (w0 - l1) * Math.min(.7, P.dark * 1.5); l2 += (l1 - l2) * .6; var src = (l2 + rnd() * P.air * .5) * amp, out1 = 0; for (j = 0; j < 3; j++) { z = F[j]; var y0 = src * z.g + z.a * z.x + z.b * z.y; z.y = z.x; z.x = y0; out1 += y0 * [1, .8, .8][j]; }
      var h = u < y.on + .012 ? (y.k === "s" ? .05 * Math.sin(Math.PI * Math.min(1, u / (y.on + .012))) : y.k === "t" && u > y.on - .012 ? .09 : 0) : 0, s1 = rnd() * h + n1 * na - .74 * n2; n2 = na; na = s1; d[i] = out1 + s1 * .32; top = Math.max(top, Math.abs(d[i]));
    }
    for (i = 0; i < N; i++) d[i] *= .85 / top * Math.min(1, (N - i) / (sr * .02)); return d;
  }
  S._babble = function (sr, who, txt, o) { return babble(sr, txt, person(who, o || {})); };
  /* who: the name; txt: the line; o: fem, kid, age, phone, gain, pan */
  S.voice = function (who, txt, o) {
    if (!S.on || !txt || !ready()) return; o = o || {}; var t = ac.currentTime; if (saying && saying.n === born) try { saying.g.gain.setTargetAtTime(0, t, .015); saying.s.stop(t + .08); } catch (e) { /* done talking */ }
    var me = S.said = (S.said || 0) + 1, n0 = born; later("babble", [RATE, String(txt), String(who), { fem: o.fem, kid: o.kid, age: o.age }], function (d) { if (me !== S.said || n0 !== born || !S.on) return;
    var b = ac.createBuffer(1, d.length, RATE), s = ac.createBufferSource(), g = ac.createGain(), to = spot(o.gain === undefined ? 1 : o.gain, o.pan); b.getChannelData(0).set(d); s.buffer = b; g.gain.value = /!\W*$/.test(txt) ? .46 : .3; if (o.phone) { var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1300; bp.Q.value = .8; s.connect(bp); bp.connect(g); } else s.connect(g); g.connect(to); s.start(); saying = { s: s, g: g, n: born }; });
  };
  /* an engine: single strokes of the pistons, blown through an exhaust pipe. The strokes come faster and slower, the pipe keeps its sound, so each engine is painted at three speeds and one melts into the next.
     idle and top: strokes a second; f: how deep a stroke is; pipe: where the exhaust is hollow [pitch, width, loudness]; tick: valves and the hard knock of a diesel; beat: how unlike the cylinders are; hum: the cogs of the gears, so many teeth a stroke */
  var HUM = {
    tractor: { idle: 12, top: 30, f: 56, len: .040, v: .34, cut: 1500, pipe: [[150, 70, 1], [330, 110, 1.3], [720, 240, .95]], tick: .5, cyl: 3, beat: .16, hum: [15, .05], gears: 2 },
    truck: { idle: 17, top: 46, f: 50, len: .034, v: .34, cut: 1300, pipe: [[120, 60, 1], [260, 90, 1.3], [560, 200, .9]], tick: .38, cyl: 4, beat: .1, hum: [11, .03], gears: 4 },
    van: { idle: 25, top: 84, f: 66, len: .024, v: .28, cut: 1500, pipe: [[170, 80, 1], [390, 130, .8], [900, 300, .35]], tick: .36, cyl: 4, beat: .08, hum: [9, .02], gears: 4 },
    pickup: { idle: 25, top: 92, f: 72, len: .022, v: .29, cut: 1700, pipe: [[180, 80, 1], [430, 140, .8], [980, 320, .32]], tick: .22, cyl: 4, beat: .09, hum: [7, .02], gears: 4 },
    jeep: { idle: 27, top: 96, f: 64, len: .024, v: .29, cut: 1600, pipe: [[150, 60, 1.1], [340, 110, .9], [810, 260, .34]], tick: .16, cyl: 4, beat: .16, hum: [7, .03], gears: 4 },
    sport: { idle: 40, top: 178, f: 92, len: .012, v: .2, cut: 2300, pipe: [[230, 80, 1], [560, 170, .9], [1350, 420, .4]], tick: .08, cyl: 6, beat: .05, hum: [5, .012], gears: 5 },
    banger: { idle: 22, top: 84, f: 76, len: .024, v: .25, cut: 1900, pipe: [[190, 60, 1.1], [520, 130, .9], [1150, 260, .5]], tick: .46, cyl: 4, beat: .34, hum: [9, .045], gears: 3 },
    ape: { idle: 34, top: 118, f: 132, len: .010, v: .2, cut: 2900, two: 1, pipe: [[270, 90, 1], [640, 180, 1], [1500, 420, .6]], tick: .14, cyl: 1, beat: .1, hum: [7, .03], gears: 4 }
  }, loops = {};
  function strokes(sr, w, hz) {
    var n = 36, per = Math.round(sr / hz), N = n * per, x = new Float32Array(N), d = new Float32Array(N), i, k, j, c = [], sum = 0; for (k = 0; k < w.cyl; k++) c.push(1 - w.beat * k * 1.3 / w.cyl - w.beat * .3 * Math.random());
    for (k = 0; k < n; k++) { var a = k * per + Math.floor(Math.random() * per * (.03 + w.beat * .12)), v = c[k % w.cyl] * (.92 + Math.random() * .16), m = Math.floor(sr * Math.min(w.len * 6, 2.2 / hz)), l = 0, f = w.f * (.98 + Math.random() * .04);
      if (w.beat > .3 && k % 13 === 7) v *= .25; /* an old one misses a beat now and then */
      for (i = 0; i < m; i++) { var q = i / sr, z = (m - i) / m; l += (rnd() - l) * (w.two ? .3 : .16); x[(a + i) % N] += v * z * Math.min(1, q / .0012) * (Math.sin(PI2 * f * q) * Math.exp(-q / w.len) + .7 * Math.sin(PI2 * f * 2.6 * q) * Math.exp(-q / (w.len * .5)) + l * (w.two ? .3 : .34) * Math.exp(-q / (w.len * .4))); }
      for (j = 0; j < 2; j++) { a = Math.floor((k + (j ? .52 : .06) + Math.random() * .02) * per); v = w.tick * (j ? .35 : 1) * (.7 + .3 * Math.random()); f = (j ? 3300 : 1750) * (.96 + .08 * Math.random()); m = Math.floor(sr * .006); for (i = 0; i < m; i++) d[(a + i) % N] += v * .5 * Math.sin(PI2 * f * i / sr) * Math.exp(-i / sr / .0011) * (.6 + .4 * rnd()); } }
    /* the pipe. It goes round twice, so that the end of the loop rings into its beginning */
    w.pipe.forEach(function (p) { var R = Math.exp(-Math.PI * p[1] / sr), A = 2 * R * Math.cos(PI2 * p[0] / sr), B = R * R, G = (1 - B) * p[2] * 1.4 * Math.pow(p[0] / w.pipe[0][0], 1.15), y1 = 0, y2 = 0, x1 = 0, x2 = 0; for (var o = 0; o < 2 * N; o++) { var i = o % N, e = (x[i] - .97 * x[i ? i - 1 : N - 1]) * 9, y = G * (e - x2) + A * y1 - B * y2; x2 = x1; x1 = e; y2 = y1; y1 = y; if (o >= N) d[i] += y; } });
    for (i = 0; i < N; i++) { d[i] += x[i] * .2; if (w.hum) d[i] += w.hum[1] * (Math.sin(PI2 * w.hum[0] * i / per) + .4 * Math.sin(PI2 * 2 * w.hum[0] * i / per)) * (.8 + .2 * Math.sin(PI2 * i * 2 / N)); sum += d[i] * d[i]; }
    var g = .2 / Math.sqrt(sum / N); for (i = 0; i < N; i++) { var t = d[i] * g; d[i] = Math.tanh(t * 1.25) / 1.25; } return d;
  }
  var SPEEDS = function (w) { return [w.idle, Math.sqrt(w.idle * w.top), w.top]; };
  S._engine = function (sr, k, i) { return strokes(sr, HUM[k], SPEEDS(HUM[k])[i || 0]); };
  /* turn: how fast it goes, 0 to 1; work: how hard you press. The gears change by themselves */
  function engine() { var eng = null; return function (kind, turn, work, vol, pan) {
    if (vol === undefined) vol = 1;
    if (eng && eng.n0 !== born) eng = null; if (!ac || (!eng && !kind)) return; var t = ac.currentTime, w = HUM[kind], j; if (!w || !S.on || (eng && eng.k !== kind)) { if (eng) { eng.g.gain.setTargetAtTime(0, t, .12); eng.r.gain.setTargetAtTime(0, t, .12); var e = eng; eng = null; setTimeout(function () { e.s.forEach(function (q) { q.stop(); }); e.n.stop(); e.g.disconnect(); e.r.disconnect(); }, 900); } return; }
    if (!eng) { var L = loops[kind]; if (!L) { L = loops[kind] = []; SPEEDS(w).forEach(function (hz, i) { later("strokes", [ac.sampleRate, kind, i], function (d) { L[i] = buf(d, ac.sampleRate); }); }); return; } if (!L[0] || !L[1] || !L[2]) return; var H = loops.wind; if (!H) { H = loops.wind = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var z = H.getChannelData(0), l = 0; for (var i = 0, l0 = 0; i < z.length; i++) { l0 += (rnd() - l0) * .06; l += (l0 - l) * .09; z[i] = l * 4.2; } }
      var f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.createBufferSource(), r = ac.createGain(), side = ac.createStereoPanner ? ac.createStereoPanner() : null, mix = []; f.type = "lowpass"; g.gain.value = 0; r.gain.value = 0; n.buffer = H; n.loop = true;
      var s = L.map(function (b) { var q = ac.createBufferSource(), m = ac.createGain(); q.buffer = b; q.loop = true; m.gain.value = 0; q.connect(m); m.connect(f); q.start(); mix.push(m); return q; }); f.connect(g); n.connect(r); if (side) { g.connect(side); r.connect(side); side.connect(out); } else { g.connect(out); r.connect(out); } n.start(); eng = { side: side, k: kind, s: s, m: mix, f: f, g: g, n: n, r: r, gear: 0, n0: born, rev: 0, at: t, cut: 0 }; }
    var N = w.gears, x = Math.min(.999, turn) * N, was = eng.gear; if (x > eng.gear + 1.02) eng.gear++; else if (x < eng.gear - .12) eng.gear--; eng.gear = Math.max(0, Math.min(N - 1, eng.gear)); if (eng.gear !== was) eng.cut = t + .2; /* between two gears the foot comes off for a moment */ if (t < eng.cut) work *= .15;
    var part = x - eng.gear, rev = eng.gear ? .42 + .58 * Math.max(0, part) : .08 + .92 * Math.max(0, part); if (turn < .02) rev = work * .3; /* a heavy wheel turns along: it speeds up and slows down with time, whatever you do */
    var dt = Math.min(.3, Math.max(0, t - eng.at)); eng.at = t; eng.rev += (rev - eng.rev) * (1 - Math.exp(-dt / (rev > eng.rev ? .16 : .24))); rev = eng.rev; var hz = w.idle * Math.pow(w.top / w.idle, rev), base = SPEEDS(w), p = Math.max(0, Math.min(2, rev * 2));
    for (j = 0; j < 3; j++) { eng.s[j].playbackRate.setTargetAtTime(hz / base[j], t, .04); eng.m[j].gain.setTargetAtTime(Math.cos(Math.min(1, Math.abs(p - j)) * Math.PI / 2), t, .04); }
    eng.f.frequency.setTargetAtTime(w.cut * (.5 + .5 * rev + .8 * work), t, .08); eng.g.gain.setTargetAtTime(vol * w.v * (.4 + .24 * rev + .42 * work), t, .08); eng.r.gain.setTargetAtTime(vol * .2 * turn * turn, t, .2); if (eng.side) eng.side.pan.setTargetAtTime(pan || 0, t, .1);
  }; }
  /* your own engine, and the nearest one of somebody else */
  S.motor = engine(); S.traffic = engine();
  S._tumble = tumble;
  /* tyres that slide: k 0 to 1; hard: on stone they sing, on earth they only scrape */
  var tyre = null;
  S.skid = function (k, hard) {
    if (tyre && tyre.n0 !== born) tyre = null; if (!ac || (!tyre && !(k > 0)) || !S.on) return; var t = ac.currentTime;
    if (!tyre) { var b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); for (var i = 0; i < d.length; i++) d[i] = rnd(); s.buffer = b; s.loop = true; f.type = "bandpass"; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); tyre = { f: f, g: g, n0: born }; }
    tyre.f.Q.setTargetAtTime(hard ? 7 : .7, t, .05); tyre.f.frequency.setTargetAtTime(hard ? 820 + 260 * k : 420 + 500 * k, t, .08); tyre.g.gain.setTargetAtTime(k > 0 ? (hard ? .5 : .3) * k : 0, t, k > 0 ? .05 : .09);
  };

  /* ---- the open air: wind, water and insects as beds that go round, and birds, bells and animals now and then ---- */
  var RATE = 24000, air = null, sing = {}, whistle = function (list) { /* notes: [start, length, from, to, loudness, trill]. A pure tone that glides, soft at both ends */
    return function (q, m) { var o = 0; for (var i = 0; i < list.length; i++) { var n = list[i], u = (q - n[0]) / n[1]; if (u <= 0 || u >= 1) continue; var f = n[2] + (n[3] - n[2]) * u; if (n[5]) f *= 1 + n[5] * Math.sin(PI2 * 28 * q); m[i] = (m[i] || 0) + f / m.sr; o += n[4] * Math.pow(Math.sin(Math.PI * Math.pow(u, .7)), 1.3) * (Math.sin(PI2 * m[i]) + .12 * Math.sin(PI2 * 2 * m[i])); } return o; }; };
  var R = function (a, b) { return a + Math.random() * (b - a); };
  /* each returns [length, function(q, memory)], a new version every time it is painted */
  var SONG = {
    sparrow: function () { var l = [], t = .01, n = 2 + Math.floor(Math.random() * 4); for (var i = 0; i < n; i++) { var f = R(3300, 4300), d = R(.05, .085); l.push([t, d, f * 1.18, f * .84, R(.6, 1), .05]); t += d + R(.05, .16); } return [t + .05, whistle(l)]; },
    blackbird: function () { var l = [], t = .01, n = 4 + Math.floor(Math.random() * 4), f = R(1700, 2300); for (var i = 0; i < n; i++) { var d = R(.09, .24), g = f * R(.8, 1.3); l.push([t, d, f, g, R(.7, 1), Math.random() < .25 ? .03 : 0]); t += d * .92 + (Math.random() < .3 ? .07 : .012); f = Math.max(1500, Math.min(2900, g * R(.86, 1.16))); } for (i = 0; i < 5; i++) { l.push([t, .035, R(3600, 5200), R(3200, 4600), .28]); t += .045; } return [t + .05, whistle(l)]; },
    tit: function () { var l = [], t = .01, a = R(4000, 4500), b = a * R(.74, .82), n = 3 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) { l.push([t, .1, a, a * .97, 1], [t + .125, .13, b, b * .98, .8]); t += .31; } return [t, whistle(l)]; },
    dove: function () { var f = R(470, 540); return [2.1, whistle([[.02, .3, f * .94, f, .7], [.42, .72, f * 1.06, f, 1], [1.32, .34, f, f * .92, .6]])]; },
    owl: function () { var f = R(360, 410), l = [[.02, .7, f, f * .94, 1]], t = 1.5; l.push([t, .12, f * .9, f * .92, .4], [t + .2, 1, f * .98, f * .9, .9, .02]); return [2.9, whistle(l)]; },
    swift: function () { var l = [], t = .01; for (var i = 0; i < 9; i++) { l.push([t, .04, R(4600, 5600), R(4200, 5200), R(.3, .8), .06]); t += R(.045, .075); } return [t + .03, whistle(l)]; },
    /* the cock on the farm: four cries through a narrow throat */
    cock: function () { var C = [[0, .16, 520, 640], [.2, .14, 640, 700], [.38, .3, 700, 930], [.7, .95, 960, 610]], z0 = [[900, 7], [1650, 9], [2900, 12]]; return [1.75, function (q, m) { var f = 0, e = 0; for (var i = 0; i < 4; i++) { var u = (q - C[i][0]) / C[i][1]; if (u > 0 && u < 1) { f = C[i][2] + (C[i][3] - C[i][2]) * Math.pow(u, i === 3 ? 1.6 : 1); e = Math.min(1, u * 8) * Math.min(1, (1 - u) * (i === 3 ? 2.2 : 6)) * (i === 0 ? .6 : 1); } } m.p = (m.p || 0) + f * (1 + .012 * rnd()) / m.sr; var s = m.p % 1, b = (s < .35 ? 1 - s / .175 : -.6 + s * .4) * (.86 + .14 * Math.sin(PI2 * 34 * q)) + rnd() * .1, o = 0; z0.forEach(function (z, k) { var g = m[k] || (m[k] = [0, 0]), r = Math.exp(-Math.PI * z[0] / z[1] / m.sr), y = b * (1 - r) + 2 * r * Math.cos(PI2 * z[0] / m.sr) * g[0] - r * r * g[1]; g[1] = g[0]; g[0] = y; o += y * [1, .8, .35][k]; }); return o * e; }]; },
    /* a dog somewhere on the other slope */
    dog: function () { var n = 2 + Math.floor(Math.random() * 2), T0 = [0], f = R(330, 430); for (var i = 1; i < n; i++) T0.push(T0[i - 1] + R(.26, .42)); return [T0[n - 1] + .3, function (q, m) { var o = 0; for (var i = 0; i < n; i++) { var u = q - T0[i]; if (u < 0 || u > .2) continue; var e = Math.min(1, u / .012) * Math.exp(-u / .055); m.p = (m.p || 0) + f * (1.25 - u * 2.6) / m.sr; m.l = (m.l || 0) + (rnd() - (m.l || 0)) * .3; var s = m.p % 1; o += e * ((s < .4 ? 1 : -.66) * .5 + Math.sin(PI2 * m.p) * .6 + m.l * .9); } return o; }]; },
    /* goats on the hill, each with a tin bell */
    herd: function () { var l = [], F = [R(700, 800), R(880, 990), R(1080, 1250)]; for (var t = .05; t < 4.4; t += Math.pow(Math.random(), 2) * .7 + .07) l.push([t, F[Math.floor(Math.random() * 3)], R(.25, 1)]); return [5, function (q) { var o = 0; for (var i = 0; i < l.length; i++) { var u = q - l[i][0]; if (u <= 0 || u > .5) continue; var f = l[i][1]; o += l[i][2] * Math.min(1, u / .001) * (Math.sin(PI2 * f * u) * Math.exp(-u / .1) + .55 * Math.sin(PI2 * f * 2.43 * u) * Math.exp(-u / .06) + .3 * Math.sin(PI2 * f * 3.9 * u) * Math.exp(-u / .03)); } return o * Math.min(1, (5 - q) / .4); }]; },
    /* the church bell: a hum below, the strike note, a minor third, fifth and octave that die away one after the other */
    bell: function () { var P = [[.5, .55, 3.4], [1, 1, 2.2], [1.19, .7, 1.7], [1.5, .32, 1.1], [2, .75, 1.3], [2.52, .3, .7], [3.01, .26, .5], [4.1, .16, .28]], f = 466; return [6, function (q) { var o = 0; for (var i = 0; i < P.length; i++) o += P[i][1] * Math.exp(-q / P[i][2]) * (Math.sin(PI2 * f * P[i][0] * q) + .4 * Math.sin(PI2 * f * P[i][0] * 1.0022 * q)); return o * Math.min(1, q / .003); }]; }
  };
  /* one second of the start is folded over the end, so that a bed goes round without a seam */
  function bed(sec, f) { var N = Math.floor(RATE * sec), F = Math.floor(RATE * .8), raw = new Float32Array(N + F), m = { sr: RATE }, i, top = .001; for (i = 0; i < N + F; i++) raw[i] = f(i / RATE, m, i); var d = new Float32Array(N); for (i = 0; i < N; i++) { var k = i < F ? i / F : 1; d[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[N + i] * Math.sqrt(1 - k) : raw[i]; top = Math.max(top, Math.abs(d[i])); } for (i = 0; i < N; i++) d[i] *= .8 / top; return d; }
  var beds = {}, BED = {
    wind: [7, function (q, m) { /* high enough for the speaker of a phone, which plays nothing below about 250 Hz */ m.a = (m.a || 0) + (rnd() - (m.a || 0)) * .2; m.b = (m.b || 0) + (m.a - (m.b || 0)) * .15; m.c = (m.c || 0) + (m.b - (m.c || 0)) * .045; return m.b - m.c; }],
    leaves: [6, function (q, m, i) { if (i % 400 === 0) m.t = .35 + .65 * Math.random(); m.e = (m.e || 0) + ((m.t || .5) - (m.e || 0)) * .002; m.a = (m.a || 0) + (rnd() - (m.a || 0)) * .7; m.b = (m.b || 0) + (m.a - (m.b || 0)) * .3; return (m.a - m.b) * m.e; }],
    /* water: a soft rush, and in it hundreds of little bubbles that rise in pitch as they burst */
    river: [6, function (q, m) { m.a = (m.a || 0) + (rnd() - (m.a || 0)) * .16; m.b = (m.b || 0) + (m.a - (m.b || 0)) * .03; var o = (m.a - m.b) * .9; if (!m.l) m.l = []; if (Math.random() < .0022) m.l.push({ q: q, f: 380 + Math.pow(Math.random(), 1.6) * 1500, v: .04 + Math.random() * .17, d: .012 + Math.random() * .03, p: 0 }); for (var k = m.l.length - 1; k >= 0; k--) { var b = m.l[k], u = q - b.q; if (u > b.d * 6) { m.l.splice(k, 1); continue; } b.p += b.f * (1 + u * 7) / m.sr; o += b.v * Math.min(1, u / .003) * Math.exp(-u / b.d) * Math.sin(PI2 * b.p); } return o; }],
    /* crickets: each with its own pitch and its own beat, three or four strokes at a time */
    crickets: [8, function (q, m) { if (!m.k) m.k = [[4150, .62, 3, 0, 1], [4480, .71, 4, .2, .7], [4830, .53, 3, .37, .45], [3900, .89, 4, .5, .35]]; var o = 0; for (var i = 0; i < 4; i++) { var c = m.k[i], u = (q + c[3]) % c[1], s = u / .034; if (s < c[2]) { var v = s % 1; o += c[4] * Math.pow(Math.sin(Math.PI * v), 2) * Math.sin(PI2 * c[0] * q); } } return o; }],
    /* cicadas in the heat: a rasp that swells */
    cicadas: [7, function (q, m) { m.a = (m.a || 0) * .55 + rnd() * .45; var h = rnd() - m.a, o = Math.sin(PI2 * 4700 * q) * .5 + Math.sin(PI2 * 5350 * q) * .4 + h * .5; return o * Math.pow(.5 + .5 * Math.sin(PI2 * 41 * q), 2) * (.6 + .4 * Math.sin(PI2 * q / 3.5)); }]
  };
  /* the valley answers: a long soft tail, left and right behind one another */
  function hall(sr) { var N = Math.floor(sr * 1.7), d = new Float32Array(N * 2); for (var c = 0; c < 2; c++) for (var i = 0, l = 0; i < N; i++) { var q = i / sr; l += (rnd() - l) * (.3 - .25 * i / N); d[c * N + i] = q < .03 ? 0 : l * Math.exp(-q / .42); } return d; }
  function open() {
    var g = ac.createGain(), lp = ac.createBiquadFilter(), far = ac.createConvolver(), wet = ac.createGain(), rate = ac.sampleRate; lp.type = "lowpass"; lp.frequency.value = 12000; g.gain.value = 1; g.connect(lp); lp.connect(out);
    later("hall", [rate], function (d) { var N = d.length / 2, ir = ac.createBuffer(2, N, rate); ir.getChannelData(0).set(d.subarray(0, N)); ir.getChannelData(1).set(d.subarray(N)); try { far.buffer = ir; } catch (e) { /* a new sound system since */ } });  wet.gain.value = .5; far.connect(wet); wet.connect(g);
    air = { g: g, lp: lp, far: far, beds: {}, gust: .5, want: .5, next: 1, hour: -1, bell: 0, ding: 0 }; var a = air, lay = function (n) { if (air !== a) return; var b = ac.createBufferSource(), g = ac.createGain(); b.buffer = beds[n]; b.loop = true; g.gain.value = 0; b.connect(g); g.connect(a.g); b.start(0, Math.random() * 3); a.beds[n] = g; };
    ["wind", "leaves", "river", "crickets", "cicadas"].forEach(function (n) { if (beds[n]) lay(n); else later("bed", [n], function (d) { beds[n] = buf(d, RATE); lay(n); }); });
  }
  function song(k) { var w = SONG[k](), N = Math.floor(RATE * w[0]), d = new Float32Array(N), m = { sr: RATE }, i, top = .001; for (i = 0; i < N; i++) { d[i] = w[1](i / RATE, m, i); top = Math.max(top, Math.abs(d[i])); } for (i = 0; i < N; i++) d[i] *= .8 / top * Math.min(1, (N - i) / (RATE * .03)); return d; }
  function call(k, vol, pan, wet, to) { var L = stock(sing, k, k === "bell" ? 1 : 4, "song", [k], RATE); if (!L.length) { L.at = ac.currentTime + 1; L.wait = function () { if (air) call(k, vol, pan, wet, to); }; return; }
    var s = ac.createBufferSource(), g = ac.createGain(), e = ac.createGain(); s.buffer = L[Math.floor(Math.random() * L.length)]; if (k !== "bell") s.playbackRate.value = R(.95, 1.06); g.gain.value = vol; e.gain.value = vol * wet; s.connect(g); s.connect(e); e.connect(air.far); if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(air.g); } else g.connect(air.g); s.start(); }
  S._song = function (k) { return SONG[k](); }; S._bed = function (k) { return BED[k]; };
  /* where you are and what time it is, a few times a second: hour, river, trees, village, farm and inside from 0 to 1, season 0 to 3. Nothing: silence */
  S.air = function (o, dt) {
    if (!o || !S.on) { if (air) air.g.gain.setTargetAtTime(0, ac.currentTime, .15); return; } if (!ac || ac.state !== "running" && !S._force) return; if (!air) { open(); return; }
    var t = ac.currentTime, h = o.hour, day = Math.max(0, Math.min(1, (h - 5.6) / 1.2)) * Math.max(0, Math.min(1, (20.4 - h) / 1.2)), night = 1 - day, a = air;
    a.g.gain.setTargetAtTime((1 - .72 * o.inside) * calm, t, .12); a.lp.frequency.setTargetAtTime(o.inside > .5 ? 850 : 12000, t, .12);
    if (Math.random() < dt * .35) a.want = Math.pow(Math.random(), 1.4); a.gust += (a.want - a.gust) * Math.min(1, dt * .8);
    var level = { wind: (.036 + .12 * a.gust) * (1 + .5 * o.high), leaves: o.trees * (.020 + .095 * a.gust * a.gust), river: .3 * o.river * o.river, crickets: .05 * night * (1 - .75 * o.town) * (o.season === 1 ? .25 : 1), cicadas: o.season === 3 ? .035 * day * (h > 10 && h < 18 ? 1 : 0) * (.4 + .6 * o.trees) : 0 }; for (var k in a.beds) a.beds[k].gain.setTargetAtTime(level[k], t, .5);
    /* three strokes in the morning, at noon and in the evening, that carry over the whole hill */
    var H = Math.floor(h); if (a.hour >= 0 && H !== a.hour && h % 1 < .5 && (H === 7 || H === 12 || H === 19)) { a.bell = 3; a.ding = .1; } a.hour = H; if (a.bell > 0 && (a.ding -= dt) < 0) { a.ding = 2.3; a.bell--; call("bell", .03 + .3 * o.church, o.churchPan || 0, .7); }
    if ((a.next -= dt) > 0) return; var pan = R(-.85, .85), far = Math.random(), near = .035 + .085 * far * far, r = Math.random(), spring = o.season === 2 ? 1.5 : o.season === 1 ? .55 : 1;
    if (day > .35) { a.next = R(1.2, 6.5) / spring / (h < 9.5 || h > 17.5 ? 1.7 : 1); if (h < 7.6 && o.farm > .15 && r < .3) call("cock", .05 + .16 * o.farm, pan * .5, .7); else if (r < .36) call(o.town > .4 ? "sparrow" : "blackbird", near, pan, .5); else if (r < .58) call("sparrow", near * .8, pan, .3); else if (r < .74) call("tit", near * .7, pan, .4); else if (r < .85) call("dove", near * 1.3, pan, .8); else if (r < .92) call(o.season === 1 ? "sparrow" : "swift", near * .6, pan, .4); else if (r < .97 && o.town < .5) call("herd", .035, pan, .9); else call("dog", .035, pan, 1.2); }
    else { a.next = R(6, 19); if (r < .6) call("owl", .05 + .05 * far, pan, 1.1); else call("dog", .028, pan, 1.3); }
  };
  /* for a film: how loud the open air is (0 to 1), and a heavy truck that comes nearer (0 to 1, off with 0) */
  var calm = 1, lorry = null; S.calm = function (v) { calm = v; if (air && ac) air.g.gain.setTargetAtTime(v, ac.currentTime, .06); };
  S.lorry = function (v, pan) {
    if (!ac || !S.on) return; if (lorry && lorry.ac !== ac) lorry = null; if (!v) { if (lorry) { lorry.g.gain.setTargetAtTime(0, ac.currentTime, .03); var old = lorry; lorry = null; setTimeout(function () { try { old.all.forEach(function (n) { n.stop(); }); } catch (e) { /* gone */ } }, 400); } return; }
    if (!lorry) { var g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner ? ac.createStereoPanner() : null, all = [41, 55.5, 82.6].map(function (q) { var o = ac.createOscillator(), a = ac.createGain(); o.type = "sawtooth"; o.frequency.value = q; a.gain.value = .3; o.connect(a); a.connect(f); o.start(); return o; }), n = ac.createBufferSource(), a = ac.createGain(); n.buffer = noise(); n.loop = true; a.gain.value = .55; n.connect(a); a.connect(f); n.start(); all.push(n); f.type = "lowpass"; g.gain.value = 0; f.connect(g); if (p) { g.connect(p); p.connect(out); } else g.connect(out); lorry = { ac: ac, g: g, f: f, p: p, all: all }; }
    var t = ac.currentTime; lorry.g.gain.setTargetAtTime(.75 * v * v, t, .07); lorry.f.frequency.setTargetAtTime(160 + 1500 * v * v, t, .07); if (lorry.p) lorry.p.pan.setTargetAtTime(pan || 0, t, .07); for (var i = 0; i < 3; i++) lorry.all[i].frequency.setTargetAtTime([41, 55.5, 82.6][i] * (1 + .35 * v), t, .1);
  };
  var hiss = null; function noise() { if (hiss) return hiss; var N = ac.sampleRate * 2, d, i; hiss = ac.createBuffer(1, N, ac.sampleRate); d = hiss.getChannelData(0); for (i = 0; i < N; i++) d[i] = rnd(); return hiss; }
  var last = {}, scale = [69, 71, 72, 74, 76, 77, 80, 81], pick = 0;
  var FX = {
    pick: function () { olives(17, .62, 1); }, olive: function () { olives(3, .32, .9); },
    whack: function () { tone(330, 120, .07, .4, "triangle"); tone(900, 420, .03, .16, "square"); },
    horn: function () { var t = ac.currentTime; [392, 494].forEach(function (q) { var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = q; f.type = "lowpass"; f.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.setValueAtTime(.2, t + .3); g.gain.linearRampToValueAtTime(0, t + .38); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + .4); }); },
    /* the last morning in the story: the horn of the truck, the blow, the ringing after it, a heart, the church bell */
    airhorn: function () { var t = ac.currentTime; [185, 233, 311, 370].forEach(function (q, i) { var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(q * .97, t); o.frequency.linearRampToValueAtTime(q, t + .12); o.frequency.linearRampToValueAtTime(q * .95, t + 2.1); f.type = "lowpass"; f.frequency.value = 2100; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.27, t + .05); g.gain.setValueAtTime(.27, t + 1.9); g.gain.linearRampToValueAtTime(0, t + 2.15); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + 2.2); }); },
    crash: function () { var t = ac.currentTime, n = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); tone(95, 26, .7, 1.1); tone(210, 40, .18, .7, "triangle"); n.buffer = noise(); f.type = "lowpass"; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(120, t + .5); g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .6); n.connect(f); f.connect(g); g.connect(out); n.start(t); n.stop(t + .65); },
    ringing: function () { var t = ac.currentTime; [3650, 3668].forEach(function (q) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028, t + .15); g.gain.setValueAtTime(.028, t + 1.6); g.gain.linearRampToValueAtTime(0, t + 5.5); o.connect(g); g.connect(out); o.start(t); o.stop(t + 5.6); }); },
    heart: function () { tone(62, 38, .13, .75); setTimeout(function () { if (S.on && ac) tone(54, 34, .15, .5); }, 210); },
    toll: function () { if (air) { call("bell", .22, .3, .9); } },
    bray: function () { painted("bray", .55); }, branch: function () { painted("branch", .55); }, grind: function () { painted("grind", .6); }, creak: function () { painted("creak", .4); }, rustle: function () { painted("rustle", .5); }, knock: function () { painted("knock", .5); }, clink: function () { painted("clink", .4); }, shake: function () { painted("shake", .4); }, hoof: function () { tone(190, 85, .05, .22, "triangle"); },
    ring: function () { [0, .09, .18, .27].forEach(function (d, i) { setTimeout(function () { if (S.on) tone(i % 2 ? 1180 : 990, i % 2 ? 1175 : 985, .085, .1, "triangle"); }, d * 1000); }); },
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
  if (typeof document === "undefined") { root.onmessage = function (e) { var d = JOB[e.data.job].apply(null, e.data.args); root.postMessage({ i: e.data.i, d: d }, [d.buffer]); }; return; }
  document.addEventListener("visibilitychange", function () { if (!ac) return; if (document.hidden) { away = away || APPLE; try { var p = ac.suspend(); if (p && p.catch) p.catch(function () { }); } catch (e) { /* asleep already */ } } else back(); });
  root.OlvSound = S;
})(typeof window === "undefined" ? self : window);
