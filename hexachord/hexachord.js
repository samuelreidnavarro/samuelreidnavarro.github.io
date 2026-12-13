/* Hexachord: a JavaScript version of Arthur Wilkens's Processing sketch (original in arthur-original.pde, see SOURCE.txt).
   His rules are kept exactly: each hexachord note (ut re mi fa sol la) is a cantus firmus in the tenor, the cantus sings a sixth
   above it (once in a hundred an octave), and the bass and contra alternate between two settings (bass a fifth below the tenor,
   then a third below).  Added: an organ sound (jeux d'orgue), clefs, the last chords kept on the staff, flats, touch buttons,
   a sharper picture on every screen, and "Open in ChoirBook".
   The clef shapes are glyphs of the Bravura font (c) Steinberg Media Technologies GmbH, SIL Open Font License 1.1. */
(function () {
  "use strict";

  /* ---------- Arthur's harmony: key -> tenor, sixth, octave, and the two settings [bass, contra] ---------- */
  var BASE = {
    a: { solm: "ut",  tenor: "C4", sixth: "A4",  octave: "C5", whenFifth: ["A3", "E4"],  otherwise: ["F3", "F4"] },
    s: { solm: "re",  tenor: "D4", sixth: "Bb4", octave: "D5", whenFifth: ["Bb3", "F4"], otherwise: ["G3", "G4"] },
    d: { solm: "mi",  tenor: "E4", sixth: "C5",  octave: "E5", whenFifth: ["C4", "G4"],  otherwise: ["A3", "A4"] },
    f: { solm: "fa",  tenor: "F4", sixth: "D5",  octave: "F5", whenFifth: ["D4", "A4"],  otherwise: ["Bb3", "Bb4"] },
    g: { solm: "sol", tenor: "G4", sixth: "Eb5", octave: "G5", whenFifth: ["Eb4", "Bb4"], otherwise: ["C4", "C5"] },
    h: { solm: "la",  tenor: "A4", sixth: "F5",  octave: "A5", whenFifth: ["F4", "C5"],  otherwise: ["D4", "D5"] }
  };
  var KEYS = {}; /* all 18 keys, built by buildKeys(): qwerty = high C natural hexachord (Arthur's own table, C4), asdfgh = hard (G) or soft (F), zxcvbn = low C natural */
  var soft = false; /* hard (G hexachord) or soft (F hexachord) on asdfgh; Caps Lock on = hard */
  var fifth = false; /* Arthur's flag, shared by all keys */

  function chordFor(k) {
    var K = KEYS[k];
    var cantus = Math.random() < 0.99 ? K.sixth : K.octave;
    var pair = fifth ? K.whenFifth : K.otherwise;
    fifth = !fifth;
    return { key: k, bass: pair[0], tenor: K.tenor, contra: pair[1], cantus: cantus };
  }
  /* ---- the input voice (Samuel: "an option to input the bass or the cantus") ---- */
  var inputVoice = "tenor"; /* tenor (Arthur's), bass or cantus */
  try { var iv = localStorage.getItem("hexachord:input"); if (iv === "bass" || iv === "tenor" || iv === "cantus") inputVoice = iv; } catch (e) {}
  var stepOfName = function (n) { return LETTER[n[0]] + 7 * (+n[n.length - 1]); };
  function triadHas(root, s) { var d = (((s - root) % 7) + 7) % 7; return d === 0 || d === 2 || d === 4; }
  /* bass input: the key is the bass note. Plain: a root position triad on it. Comma: a first inversion, the key is the THIRD of the chord. */
  function bassChord(k, inv) {
    if (!inv && !KEYS[k].soft && ((stepOfName(KEYS[k].tenor) % 7) + 7) % 7 === 6) inv = true; /* a root position triad on B is diminished: take the first inversion on G */
    var X = stepOfName(KEYS[k].tenor) - 7; /* the note an octave below the hexachord note: ut = C3 ... la = A3 */
    var r = inv ? X - 2 : X;               /* root of the triad */
    var prev = null;
    for (var i = history.length - 1; i >= 0; i--) if (!history[i].rest) { prev = history[i]; break; }
    var P = prev ? [prev.bass, prev.tenor, prev.contra, prev.cantus].map(stepOfName)
                 : (inv ? [X, X + 2, X + 5, X + 9] : [X, X + 7, X + 9, X + 11]);
    var best = null, bestCost = 1e9;
    for (var t = X + 2; t <= X + 9; t++) { if (!triadHas(r, t)) continue;
      for (var c2 = t + 1; c2 <= t + 7 && c2 <= X + 11; c2++) { if (!triadHas(r, c2)) continue;
        for (var u = c2 + 1; u <= c2 + 7 && u <= X + 14; u++) { if (!triadHas(r, u) || u < X + 7) continue;
          var N = [X, t, c2, u], tones = {};
          N.forEach(function (n) { tones[(((n - r) % 7) + 7) % 7] = 1; });
          if (!tones[0] || !tones[2]) continue;      /* root and third always present */
          var cost = (tones[4] ? 0 : 2) + Math.abs(t - P[1]) + Math.abs(c2 - P[2]) + Math.abs(u - P[3]);
          cost += (wheels ? 100 : 0) * parallels(P, N);
          if (cost < bestCost) { bestCost = cost; best = N; }
        } } }
    var N0 = best || (inv ? [X, X + 2, X + 5, X + 9] : [X, X + 7, X + 9, X + 11]);
    return { key: k, bass: noteAtStep(N0[0]), tenor: noteAtStep(N0[1]), contra: noteAtStep(N0[2]), cantus: noteAtStep(N0[3]), cf: "bass", root: !inv, inv: !!inv };
  }
  /* training wheels (Samuel): with them on, a chord that would make parallel fifths, octaves or unisons with the one before is
     re-voiced: the voices you play (the input voice, and a held cantus) stay, the others take other notes of the same chord. */
  var wheels = true;
  try { if (localStorage.getItem("hexachord:wheels") === "0") wheels = false; } catch (e) {}
  function lastChord() { for (var i = history.length - 1; i >= 0; i--) if (!history[i].rest) return history[i]; return null; }
  function wheelsFix(c, fixed) {
    var prev = lastChord(); if (!wheels || !prev) return;
    var V = ["bass", "tenor", "contra", "cantus"], P = V.map(function (v) { return stepOfName(prev[v]); }), O = V.map(function (v) { return stepOfName(c[v]); });
    if (!parallels(P, O)) return;
    var names = {}; V.forEach(function (v) { var q = parse(c[v]); names[q.letter] = q.acc; });
    var letters = Object.keys(names), best = null, bestCost = 1e9;
    var cand = V.map(function (v, i) {
      if (fixed.indexOf(v) >= 0) return [O[i]];
      var r = []; for (var st = O[i] - 9; st <= O[i] + 9; st++) if (names[NAMES[((st % 7) + 7) % 7]] !== undefined) r.push(st);
      return r;
    });
    cand[0].forEach(function (b) { cand[1].forEach(function (t) { if (t <= b) return;
      cand[2].forEach(function (k) { if (k <= t || k - t > 7) return;
        cand[3].forEach(function (u) { if (u <= k || u - k > 7) return;
          var N = [b, t, k, u], cost = 200 * parallels(P, N), seen = {};
          N.forEach(function (n, i) { if (fixed.indexOf(V[i]) < 0) cost += Math.abs(n - P[i]) + 3 * Math.abs(n - O[i]); seen[NAMES[((n % 7) + 7) % 7]] = 1; });
          cost += 6 * (letters.length - Object.keys(seen).length);
          if (cost < bestCost) { bestCost = cost; best = N; }
        }); }); }); });
    if (!best) return;
    V.forEach(function (v, i) {
      if (fixed.indexOf(v) >= 0 || best[i] === O[i]) return;
      var l = NAMES[((best[i] % 7) + 7) % 7]; c[v] = l + names[l] + Math.floor(best[i] / 7);
    });
  }
  /* how many pairs of voices go from one perfect interval (fifth, octave, unison) to the same kind of interval: forbidden in this music */
  function parallels(P, N) {
    var n = 0, kind = function (d) { d = ((d % 7) + 7) % 7; return d === 0 ? 8 : d === 4 ? 5 : 0; };
    for (var i = 0; i < 4; i++) for (var j = i + 1; j < 4; j++) {
      var a = kind(P[j] - P[i]);
      if (a && a === kind(N[j] - N[i]) && P[i] !== N[i] && P[j] !== N[j]) n++;
    }
    return n;
  }
  /* cantus input: the key is the top note (ut = C5 ... la = A5). Plain: it is the fifth or the third of a triad, one after the other
     (Arthur's alternation). Comma: it is the root. The chord is a natural triad; B-D-F is left out. The three voices below sit in the
     chord tones just under the cantus, the bass on the root. */
  function cantusChord(k, asRoot) {
    var c = stepOfName(KEYS[k].tenor) + 7, root;
    if (asRoot) root = c; else { root = fifth ? c - 2 : c - 4; fifth = !fifth; }
    if (((root % 7) + 7) % 7 === 6) root = c; /* a diminished triad on B: take the key as the root instead */
    var below = [], s = c - 1;
    while (below.length < 2) { if (triadHas(root, s)) below.push(s); s--; }
    var tenor = below[1], bass = tenor - 7, best = 99;
    for (var cand = tenor - 3; cand > tenor - 17; cand--) { /* the root note nearest to an octave below the tenor */
      if (((cand - root) % 7 + 7) % 7 === 0 && Math.abs(cand - (tenor - 7)) < best) { best = Math.abs(cand - (tenor - 7)); bass = cand; }
    }
    return { key: k, bass: noteAtStep(bass), tenor: noteAtStep(tenor), contra: noteAtStep(below[0]), cantus: noteAtStep(c), cf: "cantus", root: asRoot };
  }
  function makeChord(k, comma) {
    var c;
    if (inputVoice === "bass") c = bassChord(k, comma);
    else if (inputVoice === "cantus") c = cantusChord(k, comma);
    else { c = comma ? rootChord(k) : chordFor(k); c.cf = "tenor"; }
    if (KEYS[k].soft) ["bass", "tenor", "contra", "cantus"].forEach(function (v) { c[v] = c[v].replace(/^B(\d)/, "Bb$1"); }); /* the soft hexachord has B flat */
    return c;
  }
  /* ---- the three rows of keys ---- */
  function moveName(n, dstep, dfifths) { /* diatonic transposition of a note name, with its accidental from the circle of fifths */
    var p = parse(n), step = LETTER[p.letter] + 7 * p.oct + dstep, letter = NAMES[((step % 7) + 7) % 7];
    var fifths = fifthsOf(n) + dfifths, acc = (fifths - FIFTHS[letter]) / 7;
    return letter + (acc === -1 ? "b" : acc === 1 ? "#" : "") + Math.floor(step / 7);
  }
  function buildKeys() {
    /* tenor input: qwerty = C natural (C4), asdfgh = hard or soft, zxcvbn = C natural an octave lower.
       bassus / cantus input: asdfgh = C natural, zxcvbn = the hard or soft hexachord below it, qwerty = the hard or soft one above it
       (the cantus sounds an octave higher than the bassus, because the cantus chord is built above its key). */
    var hs = function (lo) { return soft ? [lo ? -4 : 3, -1, true] : [lo ? -3 : 4, 1, false]; };
    var rows;
    if (inputVoice === "tenor") rows = [["qwerty", 0, 0, false], ["asdfgh", soft ? -4 : -3, soft ? -1 : 1, soft], ["zxcvbn", -7, 0, false]];
    else { var up = hs(false), lo = hs(true); rows = [["qwerty", up[0], up[1], soft], ["asdfgh", 0, 0, false], ["zxcvbn", lo[0], lo[1], soft]]; }
    rows.forEach(function (r) {
      "asdfgh".split("").forEach(function (bk, i) {
        var B = BASE[bk], K = { solm: B.solm, soft: r[3] };
        ["tenor", "sixth", "octave"].forEach(function (f) { K[f] = moveName(B[f], r[1], r[2]); });
        ["whenFifth", "otherwise"].forEach(function (f) { K[f] = B[f].map(function (n) { return moveName(n, r[1], r[2]); }); });
        KEYS[r[0][i]] = K;
      });
    });
  }
  /* comma + key: a root position triad on the cantus firmus: bass an octave below the tenor, the third (contra) and the fifth (cantus)
     above it, in the notes of the hexachord (no accidentals). Arthur's alternating flag is left alone. */
  var NAMES = "CDEFGAB";
  function noteAtStep(st) { return NAMES[((st % 7) + 7) % 7] + Math.floor(st / 7); }
  function rootChord(k) {
    var K = KEYS[k], st = stepOfName(K.tenor);
    return { key: k, bass: noteAtStep(st - 7), tenor: K.tenor, contra: noteAtStep(st + 2), cantus: noteAtStep(st + 4), root: true };
  }

  /* ---------- notes ---------- */
  var LETTER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
  function parse(n) {
    var m = /^([A-G])(b|#|n)?(\d)$/.exec(n);
    return { letter: m[1], acc: m[2] || "", flat: m[2] === "b", oct: +m[3] };
  }
  function fifthsOf(n) { var p = parse(n); return FIFTHS[p.letter] + (p.acc === "b" ? -7 : p.acc === "#" ? 7 : 0); } /* places on the circle of fifths */
  function disp(n) { return n.replace(/^([A-G])n/, "$1\u266e"); }
  /* staff line position: Arthur's picture, middle C (C4) on the ledger line y=150, one step = 10 */
  function stepOf(n) { var p = parse(n); return LETTER[p.letter] + 7 * (p.oct - 4); }
  function yOf(n) { return 150 - 10 * stepOf(n); }
  /* sound: quarter-comma meantone (pure thirds and sixths, the tuning of this music), A4 = 440 Hz */
  function ratio(fifths) { var r = Math.pow(5, fifths / 4); return r / Math.pow(2, Math.floor(Math.log2(r))); }
  var C4 = 440 / ratio(3);
  function freq(n) {
    var p = parse(n), f = fifthsOf(n); /* a flat is seven fifths down, a sharp seven up */
    return C4 * ratio(f) * Math.pow(2, p.oct - 4);
  }

  /* ---------- sound: a small pipe organ (jeux d'orgue), made of sine waves, so nothing has to be downloaded ---------- */
  /* Each stop is one or more ranks; a rank sounds the note at its pitch (m = 1 is 8', 2 is 4', 4 is 2', ...) with its own mix of harmonics */
  var H_GEDACKT = [1, .04, .3, .03, .12, .02, .05];
  var H_FLUTE = [1, .3, .1, .04, .02];
  var H_PRINCIPAL = [1, .8, .6, .5, .35, .3, .22, .16, .12, .08, .06, .04];
  var STOPS = {
    bourdon: { name: "Bourdon 8\u2032", ranks: [{ m: 1, h: H_GEDACKT, l: 1 }] },
    fonds: { name: "Bourdon 8\u2032, Fl\u00fbte 4\u2032", ranks: [{ m: 1, h: H_GEDACKT, l: 1 }, { m: 2, h: H_FLUTE, l: .55 }] },
    principals: { name: "Principals 8\u2032 4\u2032 2\u2032", ranks: [{ m: 1, h: H_PRINCIPAL, l: .8 }, { m: 2, h: H_PRINCIPAL, l: .55 }, { m: 4, h: H_PRINCIPAL, l: .35 }] },
    pleinjeu: { name: "Plein jeu", ranks: [{ m: 1, h: H_PRINCIPAL, l: .7 }, { m: 2, h: H_PRINCIPAL, l: .5 }, { m: 3, h: H_PRINCIPAL, l: .3 }, { m: 4, h: H_PRINCIPAL, l: .4 }, { m: 6, h: H_PRINCIPAL, l: .2 }] }
  };
  var stopKey = "bourdon";
  var sustainOn = true; /* the notes keep sounding until the next chord or the Spacebar (Samuel) */
  try { if (localStorage.getItem("hexachord:sustain") === "0") sustainOn = false; } catch (e) {}
  var ctx = null, master = null, room = null, analyser = null, noiseBuf = null, soundOn = true, current = null;
  var waves = {};

  function makeReverb(c) {
    var len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    var conv = c.createConvolver(); conv.buffer = ir; return conv;
  }
  function wave(h) {
    var key = h.join(",");
    if (!waves[key]) {
      var re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1);
      for (var i = 0; i < h.length; i++) re[i + 1] = h[i];
      waves[key] = ctx.createPeriodicWave(re, im);
    }
    return waves[key];
  }
  function audioInit() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {} /* iPhone: sound even with the silent switch on */
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.8;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000; /* the room dulls the treble a little */
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
    room = makeReverb(ctx); var wet = ctx.createGain(); wet.gain.value = 0.5;
    master.connect(lp); lp.connect(comp); lp.connect(room); room.connect(wet); wet.connect(comp);
    comp.connect(analyser); analyser.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    window.__hexachordAudio = { ctx: ctx, analyser: analyser };
    return ctx;
  }
  /* must run inside a tap, click or key press: browsers keep sound off until then */
  function unlock() {
    var c = audioInit();
    if (c && c.state !== "running") c.resume();
    return c;
  }

  var LEVEL = { bass: 0.2, tenor: 0.21, contra: 0.14, cantus: 0.14 };
  var PAN = { bass: -0.4, tenor: -0.12, contra: 0.12, cantus: 0.4 };

  /* a voice is one note sounding on its own: it can be held over into the next chord and resolved later */
  function vFade(v, t, tau) {
    if (!v || v.ended) return;
    v.ended = true;
    v.out.gain.cancelScheduledValues(t);
    v.out.gain.setValueAtTime(v.out.gain.value, t);
    v.out.gain.setTargetAtTime(0, t, tau);
    v.parts.forEach(function (p) { try { p.stop(t + tau * 8 + 0.05); } catch (e) {} });
  }
  function vStart(c, voice, note, t) {
    var out = c.createGain(); out.gain.value = 1;
    var p = c.createStereoPanner ? c.createStereoPanner() : null;
    if (p) { p.pan.value = PAN[voice]; out.connect(p); p.connect(master); } else out.connect(master);
    return { out: out, parts: pipe(c, out, freq(note), LEVEL[voice], t, STOPS[stopKey].ranks), ended: false, dot: false };
  }
  function chordVoices(h, fn) { ["bass", "tenor", "contra", "cantus"].forEach(function (n) { if (h.voices[n]) fn(h.voices[n], n); }); }

  /* one pipe: its ranks, its breath of wind and the puff of air as it speaks */
  function pipe(c, dest, f, level, t0, ranks) {
    var parts = [];
    ranks.forEach(function (r, ri) {
      var fr = f * r.m; if (fr > 7000) return;
      var o = c.createOscillator(); o.setPeriodicWave(wave(r.h)); o.frequency.value = fr;
      var cents = (Math.random() * 2 - 1) * 3; /* every pipe a little differently tuned */
      o.detune.setValueAtTime(cents + 9, t0); o.detune.setTargetAtTime(cents, t0, 0.04); /* it speaks a few cents sharp and settles */
      var g = c.createGain();
      var at = 0.05 + 0.012 * ri;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(level * r.l, t0 + at);
      o.connect(g); g.connect(dest); o.start(t0); parts.push(o);
    });
    var n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = Math.min(6000, f * 2.5); bp.Q.value = 0.9;
    var ng = c.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(level * 0.05, t0 + 0.08);
    n.connect(bp); bp.connect(ng); ng.connect(dest); n.start(t0, Math.random() * 0.5); parts.push(n);
    var cn = c.createBufferSource(); cn.buffer = noiseBuf;
    var cb = c.createBiquadFilter(); cb.type = "bandpass"; cb.frequency.value = Math.min(9000, f * 3); cb.Q.value = 3;
    var cg = c.createGain(); cg.gain.setValueAtTime(level * 0.5, t0); cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    cn.connect(cb); cb.connect(cg); cg.connect(dest); cn.start(t0, Math.random() * 0.5); cn.stop(t0 + 0.12);
    return parts;
  }

  /* the chord sounds as long as its key is held (an organ does not fade), at least a moment.
     holdVoice: the cantus of the chord before, kept sounding (a suspension) instead of the chord's own cantus */
  function play(chord, holdVoice) {
    var c = unlock();
    var prev = current;
    var h = { key: chord.key, voices: {}, released: false, since: 0 };
    current = h;
    if (!soundOn || !c) return h;
    var go = function () {
      if (h !== current && !h.keep) return;
      var now = c.currentTime; h.since = now;
      if (prev) chordVoices(prev, function (v) { if (v !== holdVoice) vFade(v, now, 0.05); });
      ["bass", "tenor", "contra", "cantus"].forEach(function (voice, i) {
        if (voice === "cantus" && holdVoice && !holdVoice.ended) { h.voices.cantus = holdVoice; holdVoice.dot = true; return; }
        h.voices[voice] = vStart(c, voice, chord[voice], now + i * 0.014); /* the pipes speak one after another, a few thousandths apart */
      });
      if (h.released && !sustainOn) relVoices(h);
    };
    if (c.state === "running") go(); else c.resume().then(go, go);
    return h;
  }
  function relVoices(h) {
    var t = Math.max(ctx.currentTime, h.since + 0.7);
    chordVoices(h, function (v) { if (!v.dot) vFade(v, t, 0.09); });
  }
  function release(h) {
    if (!h || h.released) return;
    h.released = true;
    if (ctx && h.since && !sustainOn) relVoices(h);
  }
  /* the dot is let go: the held cantus gives way to the note of its own chord */
  function resolve(h, note) {
    if (!soundOn || !ctx || !h || !h.voices.cantus) return;
    var old = h.voices.cantus, now = ctx.currentTime;
    old.dot = false; vFade(old, now, 0.06);
    var nv = vStart(ctx, "cantus", note, now);
    h.voices.cantus = nv; h.keep = true;
    if (h.released && !sustainOn) vFade(nv, now + 0.9, 0.09);
  }
  function silence() { if (current && ctx) chordVoices(current, function (v) { vFade(v, ctx.currentTime, 0.05); }); }

  /* ---------- the staff ---------- */
  var canvas = document.getElementById("staff"), g2 = canvas.getContext("2d");
  var W = 600, H = 280, COLS = 9, X0 = 122, DX = 48, L = 20, R = 580;
  var G_CLEF = new Path2D("M376 415C374 427 376 428 382 434C490 535 572 662 572 815C572 902 548 988 507 1048C492 1070 466 1098 455 1098C441 1098 410 1072 390 1050C316 968 292 843 292 739C292 681 299 616 306 575C308 563 309 561 297 551C153 432 0 289 0 87C0 -87 119 -252 364 -252C387 -252 413 -250 433 -246C444 -244 446 -243 448 -255C460 -322 475 -409 475 -456C475 -604 375 -622 316 -622C262 -622 236 -606 236 -593C236 -586 245 -583 268 -576C299 -567 335 -540 335 -482C335 -427 300 -380 239 -380C172 -380 132 -433 132 -495C132 -560 171 -658 322 -658C389 -658 519 -628 519 -458C519 -401 501 -306 490 -244C488 -232 489 -233 503 -227C604 -187 671 -102 671 11C671 139 577 252 430 252C404 252 404 252 401 270ZM470 943C503 943 530 916 530 861C530 750 435 660 356 591C349 585 345 586 343 599C339 625 337 659 337 691C337 847 409 943 470 943ZM361 262C364 243 364 244 346 238C258 208 201 129 201 44C201 -46 248 -110 316 -133C324 -136 336 -139 343 -139C351 -139 355 -134 355 -128C355 -121 347 -118 340 -115C298 -97 268 -54 268 -8C268 49 307 92 368 109C384 113 386 112 388 101L438 -197C440 -208 439 -208 424 -211C408 -214 388 -216 368 -216C193 -216 80 -119 80 20C80 79 90 158 173 252C233 319 279 356 326 394C336 402 338 401 340 390ZM430 103C428 115 429 118 441 117C522 110 589 42 589 -46C589 -109 551 -160 495 -188C483 -194 481 -194 479 -182Z"), F_CLEF = new Path2D("M252 262C78 262 0 135 0 39C0 -41 42 -110 123 -110C186 -110 229 -66 229 -4C229 60 182 100 133 100C106 100 96 93 83 93C70 93 67 101 67 111C67 151 127 224 229 224C335 224 381 120 381 -37C381 -316 243 -472 10 -605C1 -610 -5 -615 -5 -623C-5 -629 -1 -635 8 -635C13 -635 19 -633 25 -630C271 -510 531 -332 531 -28C531 146 425 262 252 262ZM629 180C598 180 574 156 574 125C574 94 598 70 629 70C660 70 684 94 684 125C684 156 660 180 629 180ZM630 -71C599 -71 576 -94 576 -125C576 -156 599 -179 630 -179C661 -179 684 -156 684 -125C684 -94 661 -71 630 -71Z");
  var history = []; /* newest last */
  var lastTime = 0, raf = 0;
  var INK = "#3b2a1c", RED = "#d21f1f", GREY = "#c8c0b2";

  function fit() {
    var cw = canvas.parentNode.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.height = Math.round(cw * H / W) + "px";
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(cw * H / W * dpr);
    g2.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    draw();
  }

  function line(x1, y, x2, col) { g2.strokeStyle = col; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(x1, y + 0.5); g2.lineTo(x2, y + 0.5); g2.stroke(); }

  function sharp(x, y, col, a) {
    g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineCap = "butt";
    g2.lineWidth = 1.1; g2.beginPath(); g2.moveTo(x - 2.5, y - 11); g2.lineTo(x - 2.5, y + 9); g2.moveTo(x + 2.5, y - 9); g2.lineTo(x + 2.5, y + 11); g2.stroke();
    g2.lineWidth = 2.4; g2.beginPath(); g2.moveTo(x - 6, y - 1.5); g2.lineTo(x + 6, y - 4.5); g2.moveTo(x - 6, y + 4.5); g2.lineTo(x + 6, y + 1.5); g2.stroke();
    g2.restore();
  }
  function natural(x, y, col, a) {
    g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineCap = "butt";
    g2.lineWidth = 1.1; g2.beginPath(); g2.moveTo(x - 2.5, y - 11); g2.lineTo(x - 2.5, y + 5); g2.moveTo(x + 2.5, y - 5); g2.lineTo(x + 2.5, y + 11); g2.stroke();
    g2.lineWidth = 2.2; g2.beginPath(); g2.moveTo(x - 2.5, y - 1); g2.lineTo(x + 2.5, y - 3); g2.moveTo(x - 2.5, y + 5); g2.lineTo(x + 2.5, y + 3); g2.stroke();
    g2.restore();
  }
  function flat(x, y, col, a) {
    g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 1.3; g2.lineCap = "round";
    g2.beginPath(); g2.moveTo(x, y - 12); g2.lineTo(x, y + 5);
    g2.moveTo(x, y + 5); g2.bezierCurveTo(x + 8, y + 1, x + 7, y - 7, x, y - 3);
    g2.stroke(); g2.restore();
  }

  function ledgers(y) {
    var out = [], l;
    if (y < 50) for (l = 30; l >= y - 5; l -= 20) out.push(l);
    else if (y > 250) for (l = 270; l <= y + 5; l += 20) out.push(l);
    else if (y > 130 && y < 170) out.push(150);
    return out;
  }
  /* a tie from one chord to the next (a note that is held over) */
  function tie(x1, x2, n, a) {
    var y = yOf(n), up = y <= 150;
    g2.save(); g2.globalAlpha = a; g2.strokeStyle = INK; g2.lineWidth = 1.2; g2.lineCap = "round";
    var d = up ? -9 : 9;
    g2.beginPath(); g2.moveTo(x1 + 8, y + (up ? -6 : 6)); g2.bezierCurveTo(x1 + 16, y + d - (up ? 4 : -4) , x2 - 16, y + d - (up ? 4 : -4), x2 - 8, y + (up ? -6 : 6)); g2.stroke(); g2.restore();
  }
  function note(x, n, col, a, s) {
    var y = yOf(n) + 0.5, p = parse(n), h = 5 * s;
    ledgers(yOf(n)).forEach(function (ly) { g2.save(); g2.globalAlpha = a; line(x - 15, ly, x + 15, INK); g2.restore(); });
    g2.save(); g2.globalAlpha = a; g2.fillStyle = col; g2.fillRect(x - h, y - h, 2 * h, 2 * h); g2.restore();
    if (p.acc === "b") flat(x - 15, y, col, a); else if (p.acc === "#") sharp(x - 12, y, col, a); else if (p.acc === "n") natural(x - 12, y, col, a);
  }

  /* interval numbers: reduced to the octave (3, 5, 8) or the real ones (10, 12, 15) */
  var realIvl = false;
  try { if (localStorage.getItem("hexachord:realIvl") === "1") realIvl = true; } catch (e) {}
  function ivl(d) {
    var n = d + 1; if (realIvl || n <= 8) return n;
    n = ((n - 1) % 7) + 1; return n === 1 ? 8 : n;
  }
  function draw() {
    g2.clearRect(0, 0, W, H);
    var top = [50, 70, 90, 110, 130], bot = [170, 190, 210, 230, 250];
    top.forEach(function (y) { line(L, y, R, INK); });
    bot.forEach(function (y) { line(L, y, R, INK); });
    line(L, 30, R, GREY); line(L, 150, R, GREY);
    g2.strokeStyle = INK; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(L + 0.5, 50); g2.lineTo(L + 0.5, 250); g2.stroke(); /* the staves are joined */
    /* clefs: treble (G on the second line from below) and bass (F on the second line from above); one staff space = 20 */
    g2.save(); g2.fillStyle = INK; g2.translate(L + 8, 110); g2.scale(0.08, -0.08); g2.fill(G_CLEF); g2.restore();
    g2.save(); g2.fillStyle = INK; g2.translate(L + 8, 190); g2.scale(0.08, -0.08); g2.fill(F_CLEF); g2.restore();
    g2.save(); g2.fillStyle = "#8a7a66"; g2.textAlign = "left"; g2.font = "15px 'EB Garamond', Garamond, 'Cormorant Garamond', serif"; /* what the two rows of numbers are */
    g2.fillText("C + B", L + 6, 20); g2.fillText("B + T", L + 6, 274); g2.restore();
    var now = performance.now(), n = history.length;
    history.forEach(function (h, i) {
      var age = n - 1 - i, x = X0 + (i - Math.max(0, n - COLS)) * DX;
      if (x < 90) return;
      var born = Math.min(1, (now - h.t) / 160), s = age === 0 ? 0.7 + 0.3 * born : 1;
      var a = Math.max(0.28, 1 - age * 0.14) * (age === 0 ? born : 1);
      if (age === 0) { /* a soft glow while the newest chord sounds */
        var glow = Math.max(0, 1 - (now - h.t) / 1600);
        if (glow > 0) { g2.save(); g2.fillStyle = "rgba(210,31,31," + (0.08 * glow).toFixed(3) + ")"; g2.fillRect(x - 22, 22, 44, 236); g2.restore(); }
      }
      if (h.rest) { /* a pause: a whole rest hangs from the fourth line of each staff */
        g2.save(); g2.globalAlpha = a; g2.fillStyle = INK; g2.fillRect(x - 7, 70.5, 14, 5); g2.fillRect(x - 7, 190.5, 14, 5); g2.restore();
        return;
      }
      var cf = h.cf || "tenor"; /* the voice you input is the cantus firmus, in red as in Arthur's sketch */
      ["bass", "contra", "cantus", "tenor"].forEach(function (v) { note(x, h[v], v === cf ? RED : INK, a, s); });
      /* the intervals above the bassus: cantus at the very top of the staff, tenor at the bottom */
      g2.save(); g2.globalAlpha = a; g2.fillStyle = INK; g2.textAlign = "center"; g2.font = "15px 'EB Garamond', Garamond, 'Cormorant Garamond', serif";
      g2.fillText(String(ivl(stepOf(h.cantus) - stepOf(h.bass))), x, 20);
      g2.fillText(String(ivl(stepOf(h.tenor) - stepOf(h.bass))), x, 274);
      g2.restore();
      if (h.tied && i > 0 && x - DX >= 90) ["bass", "tenor", "contra", "cantus"].forEach(function (v) { if (h.tied[v]) tie(x - DX, x, h[v], a); });
    });
    if (history.length && now - history[history.length - 1].t < 1700) raf = requestAnimationFrame(draw);
  }

  /* ---------- Arthur's text lines ---------- */
  var result = document.getElementById("result");
  function show(c) {
    result.innerHTML = "";
    [["bassus", c.bass], ["tenor", c.tenor], ["contra", c.contra], ["cantus", c.cantus]].forEach(function (p, i) {
      var s = document.createElement("span"); s.textContent = p[0] + ": " + disp(p[1]); if (p[0] === ({ bass: "bassus", tenor: "tenor", cantus: "cantus" })[c.cf || "tenor"]) s.className = "cf";
      result.appendChild(s);
    });
  }

  /* ---------- input ---------- */
  var buttons = {};
  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) { buttons[b.dataset.key] = b; });
  var hsBtn = document.getElementById("hardsoft");
  function labels() {
    var sh = inputVoice === "bass" ? -7 : inputVoice === "cantus" ? 7 : 0; /* the key sounds the bassus an octave down, the cantus an octave up from the tenor table */
    Object.keys(KEYS).forEach(function (k) { /* each key shows its syllable, the note it sounds as tenor, and the computer key */
      var b = document.querySelector('[data-key="' + k + '"]'); if (!b) return;
      var n = b.querySelector(".n"); if (!n) { n = document.createElement("span"); n.className = "n"; b.insertBefore(n, b.querySelector("i")); }
      n.textContent = moveName(KEYS[k].tenor, sh, 0).replace(/^([A-G])b/, "$1\u266d");
      b.classList.toggle("cnote", n.textContent[0] === "C"); /* the C's are a darker brown */
    });
  }
  function refreshKeys() { buildKeys(); labels(); }
  function setSoft(v) {
    soft = !!v; refreshKeys();
    hsBtn.querySelector("b").textContent = soft ? "soft" : "hard"; hsBtn.setAttribute("aria-pressed", soft ? "true" : "false");
  }
  buildKeys(); setSoft(false);
  hsBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); setSoft(!soft); });
  hsBtn.addEventListener("click", function (e) { e.preventDefault(); });
  var lastCaps = null; /* Caps Lock on = hard, off = soft; follows the key itself (Caps Lock key events and every other key) */
  function capsSync(e) {
    if (!e.getModifierState) return;
    var on = e.getModifierState("CapsLock");
    if (on !== lastCaps) { lastCaps = on; setSoft(!on); }
  }
  var commaBtn = document.getElementById("comma"), dotBtn = document.getElementById("dot");
  var clearBtn = document.getElementById("clear"), openBtn = document.getElementById("open");
  var held = null;               /* the chord whose key is down */
  var armed = false, commaHeld = false;   /* comma: the next chord is a root position chord */
  var dotOn = false, heldNote = null;     /* dot: the cantus of the chord before is held over, until the dot is let go */
  function sync() { clearBtn.disabled = openBtn.disabled = !history.length; }
  function mods() {
    commaBtn.classList.toggle("on", armed); commaBtn.setAttribute("aria-pressed", armed ? "true" : "false");
    dotBtn.classList.toggle("on", dotOn); dotBtn.setAttribute("aria-pressed", dotOn ? "true" : "false");
  }
  function press(k) {
    if (!KEYS[k]) return;
    var root = armed;
    var c = makeChord(k, root); c.t = performance.now();
    var holdVoice = null;
    if (dotOn && heldNote && heldNote !== c.cantus) { /* a suspension: the cantus stays on the note of the chord before */
      c.target = c.cantus; c.cantus = heldNote; c.held = true; c.tied = { cantus: true };
      holdVoice = current && current.voices && current.voices.cantus || null;
    }
    wheelsFix(c, [c.cf || "tenor"].concat(c.held ? ["cantus"] : []));
    history.push(c); if (history.length > 64) history.shift();
    show(c); held = play(c, holdVoice); held.btn = k;
    cancelAnimationFrame(raf); draw(); sync(); mods();
    Object.keys(buttons).forEach(function (x) { buttons[x].classList.toggle("on", x === k); });
  }
  function letgo(k) {
    if (held && held.btn === k) { release(held); held = null; }
    if (buttons[k]) buttons[k].classList.remove("on");
  }
  function dotDown() {
    if (dotOn) return;
    var l = history[history.length - 1];
    dotOn = true; heldNote = l && !l.rest ? l.cantus : null; mods();
  }
  function dotUp() {
    if (!dotOn) return;
    dotOn = false; mods();
    var last = history[history.length - 1];
    if (heldNote && last && last.held) { /* the cantus resolves to the note of its own chord, the other voices sound on */
      var res = resolution(last);
      var r = { key: last.key, cf: last.cf, bass: last.bass, tenor: last.tenor, contra: res.contra, cantus: res.cantus, t: performance.now(),
        tied: { bass: true, tenor: true, contra: true }, resolved: true, root: last.root };
      if (res.contra !== last.contra) r.tied.contra = false; /* a raised contra is a new note, not a tie */
      history.push(r); if (history.length > 64) history.shift();
      show(r); resolve(current, r.cantus);
      cancelAnimationFrame(raf); draw(); sync();
    }
    heldNote = null;
  }
  /* What the held cantus resolves to: a dissonance always goes DOWN by step (Samuel), never up. Measured from the bass of the chord:
       ninth (second) over the bass    ->  the octave, the same note as the bass (no raising),
       fourth (11th) over the bass     ->  the third (10th), raised to a major third above the bass (a sharp, or a natural where it was a flat),
       seventh over the bass           ->  the sixth, natural,
     and the note one step below the held note is the one that sounds (the chord's own cantus note is not used for these).
     If the held note is not a dissonance over the new bass, nothing needs resolving: the cantus goes to the chord's own note, and if that
     lies above the held note it is taken in the octave below, so the cantus never rises.
     A contra that sounds the same note as the resolution gets the same accidental. If the tenor (the cantus firmus) sounds it, the
     resolution takes the tenor's accidental, so that the cantus firmus is never contradicted. */
  function resolution(last) {
    var H = last.cantus, out = { cantus: last.target, contra: last.contra };
    var dh = ((stepOf(H) - stepOf(last.bass)) % 7 + 7) % 7;
    if (dh === 1 || dh === 3 || dh === 6) {
      var st = stepOf(H) - 1, letter = NAMES[((st % 7) + 7) % 7], oct = Math.floor(st / 7) + 4; /* stepOf counts from C4 */
      var acc = "";
      if (dh === 1) acc = parse(last.bass).acc === "b" ? "b" : parse(last.bass).acc === "#" ? "#" : "";
      else if (dh === 3) { var k = (fifthsOf(last.bass) + 4 - FIFTHS[letter]) / 7; acc = k === 1 ? "#" : k === -1 ? "b" : ""; }
      var tn = parse(last.tenor);
      if (tn.letter === letter) acc = tn.acc === "n" ? "" : tn.acc;
      if (acc === "") { /* a natural sign where the same letter was flat in the chord */
        ["bass", "tenor", "contra", "cantus"].forEach(function (v) { var q = parse(last[v]); if (q.letter === letter && q.acc === "b") acc = "n"; });
        var tq = parse(last.target); if (tq.letter === letter && tq.acc === "b") acc = "n";
      }
      out.cantus = letter + acc + oct;
      var cq = parse(last.contra);
      if (cq.letter === letter && cq.acc !== (acc === "n" ? "" : acc) && !(cq.acc === "" && acc === "n")) out.contra = letter + acc + cq.oct;
      return out;
    }
    var q = parse(last.target), t = stepOf(last.target);
    while (t > stepOf(H)) { q.oct--; t -= 7; } /* never up: an octave lower if the chord's note is above the held note */
    out.cantus = q.letter + q.acc + q.oct;
    return out;
  }
  /* Spacebar: everything stops, and a rest is added */
  function pause() {
    silence(); held = null; heldNote = null;
    Object.keys(buttons).forEach(function (x) { buttons[x].classList.remove("on"); });
    var l = history[history.length - 1];
    if (!l || l.rest) return;
    history.push({ rest: true, t: performance.now() }); if (history.length > 64) history.shift();
    result.innerHTML = ""; cancelAnimationFrame(raf); draw(); sync();
  }
  function commaDown() { armed = true; commaHeld = true; mods(); }
  function commaUp() { commaHeld = false; armed = false; mods(); }
  function letgoAll() { commaUp(); dotUp(); if (held) letgo(held.btn); }
  function modKey(e) { return e.key === "," || e.code === "Comma" ? "comma" : e.key === "." || e.code === "Period" ? "dot" : null; }
  document.addEventListener("keydown", function (e) {
    capsSync(e);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target && e.target.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    if (e.key === " " || e.code === "Space") { e.preventDefault(); if (!e.repeat) { pause(); flashRest(); } return; }
    var m = modKey(e);
    if (m) { e.preventDefault(); if (!e.repeat) { if (m === "comma") commaDown(); else dotDown(); } return; }
    if (e.repeat) return;
    var k = (e.key || "").toLowerCase();
    if (KEYS[k]) { e.preventDefault(); press(k); }
  });
  document.addEventListener("keyup", function (e) {
    capsSync(e);
    if (e.key === " " || e.code === "Space") { e.preventDefault(); return; } /* a button must not be clicked by the Spacebar */
    var m = modKey(e);
    if (m) { if (m === "comma") commaUp(); else dotUp(); return; }
    letgo((e.key || "").toLowerCase());
  });
  window.addEventListener("blur", letgoAll);
  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    var k = b.dataset.key, down = false;
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); down = true; press(k); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { b.addEventListener(ev, function () { if (down) { down = false; letgo(k); } }); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(k); } });
    b.addEventListener("keyup", function (e) { if (e.key === "Enter") { e.stopPropagation(); letgo(k); } });
    b.addEventListener("click", function (e) { e.preventDefault(); }); /* pointerdown already acted */
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  });
  /* the two modifier buttons for touch: comma is tapped (the next chord is in root position), dot is held down */
  commaBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); try { commaBtn.setPointerCapture(e.pointerId); } catch (err) {} commaDown(); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { commaBtn.addEventListener(ev, commaUp); });
  dotBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); try { dotBtn.setPointerCapture(e.pointerId); } catch (err) {} dotDown(); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { dotBtn.addEventListener(ev, dotUp); });
  [commaBtn, dotBtn].forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { if (b === commaBtn) commaDown(); else dotDown(); } } });
    b.addEventListener("keyup", function (e) { if (e.key === "Enter") { e.stopPropagation(); if (b === dotBtn) dotUp(); else commaUp(); } });
  });

  /* ---------- clear ---------- */
  clearBtn.addEventListener("click", function () {
    silence(); held = null; history.length = 0; fifth = false; /* Arthur's start again */
    armed = false; heldNote = null; dotOn = false; mods();
    result.innerHTML = ""; cancelAnimationFrame(raf); draw(); sync();
    Object.keys(buttons).forEach(function (x) { buttons[x].classList.remove("on"); });
  });

  /* ---------- sound on/off and the stops ---------- */
  var soundBtn = document.getElementById("sound");
  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn; soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false"); soundBtn.classList.toggle("off", !soundOn);
    if (soundOn) unlock(); else silence();
  });
  /* ---------- which voice you input ---------- */
  var voiceBtns = [].slice.call(document.querySelectorAll("[data-voice]"));
  function setVoice(v) {
    inputVoice = v;
    voiceBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.voice === v ? "true" : "false"); });
    try { localStorage.setItem("hexachord:input", v); } catch (e) {}
    refreshKeys();
  }
  voiceBtns.forEach(function (b) { b.addEventListener("click", function () { setVoice(b.dataset.voice); unlock(); }); });
  setVoice(inputVoice);
  var sustainBtn = document.getElementById("sustain"), pauseBtn = document.getElementById("pause");
  function syncSustain() { sustainBtn.setAttribute("aria-pressed", sustainOn ? "true" : "false"); sustainBtn.classList.toggle("off", !sustainOn); }
  syncSustain();
  sustainBtn.addEventListener("click", function () {
    sustainOn = !sustainOn; syncSustain();
    try { localStorage.setItem("hexachord:sustain", sustainOn ? "1" : "0"); } catch (e) {}
    if (!sustainOn && ctx && current && current.released) relVoices(current); /* the chord whose key is up now lets go */
  });
  pauseBtn.addEventListener("click", function () { pause(); });
  var wheelsBtn = document.getElementById("wheels");
  function syncWheels() { wheelsBtn.classList.toggle("off", !wheels); wheelsBtn.setAttribute("aria-pressed", wheels ? "true" : "false"); }
  wheelsBtn.addEventListener("click", function () { wheels = !wheels; try { localStorage.setItem("hexachord:wheels", wheels ? "1" : "0"); } catch (e) {} syncWheels(); });
  syncWheels();
  var ivlBtn = document.getElementById("ivl");
  function syncIvl() { ivlBtn.textContent = realIvl ? "10 12" : "3 5"; ivlBtn.setAttribute("aria-pressed", realIvl ? "true" : "false"); }
  ivlBtn.addEventListener("click", function () {
    realIvl = !realIvl; try { localStorage.setItem("hexachord:realIvl", realIvl ? "1" : "0"); } catch (e) {}
    syncIvl(); cancelAnimationFrame(raf); draw();
  });
  syncIvl();
  var restBtn = document.getElementById("rest");
  function flashRest() { restBtn.classList.add("on"); setTimeout(function () { restBtn.classList.remove("on"); }, 160); }
  restBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); pause(); flashRest(); });
  restBtn.addEventListener("click", function (e) { e.preventDefault(); });
  var stopBtns = [].slice.call(document.querySelectorAll("[data-stop]"));
  function setStop(k) {
    stopKey = k;
    stopBtns.forEach(function (b) { var on = b.dataset.stop === k; b.setAttribute("aria-pressed", on ? "true" : "false"); });
    try { localStorage.setItem("hexachord:stop", k); } catch (e) {}
  }
  stopBtns.forEach(function (b) { b.addEventListener("click", function () { setStop(b.dataset.stop); unlock(); }); });
  try { var sv = localStorage.getItem("hexachord:stop"); if (sv && STOPS[sv]) stopKey = sv; } catch (e) {}
  setStop(stopKey);

  /* ---------- Open in ChoirBook: the chords as **kern text, handed to choirbook.org (open.html there keeps it in My scores) ---------- */
  var CB = "https://choirbook.org";
  function kernTok(n, dur, from, to) {
    var p = parse(n), step = LETTER[p.letter] + 7 * p.oct;
    var oct = Math.floor(step / 7), L = "cdefgab"[step % 7];
    var t = oct >= 4 ? L.repeat(oct - 3) : L.toUpperCase().repeat(4 - oct);
    return (!from && to ? "[" : "") + dur + t + (p.acc === "b" ? "-" : p.acc) + (from && to ? "_" : from ? "]" : "");
  }
  function kernText(list) {
    var voices = [["cantus", "Cantus", "*clefG2"], ["contra", "Contra", "*clefG2"], ["tenor", "Tenor", "*clefGv2"], ["bass", "Bassus", "*clefF4"]];
    var rows = ["!!!OTL: Hexachord (Arthur Wilkens)"];
    rows.push(voices.map(function () { return "**kern"; }).join("\t"));
    rows.push(voices.map(function (v) { return '*I"' + v[1]; }).join("\t"));
    rows.push(voices.map(function (v) { return v[2]; }).join("\t"));
    rows.push(voices.map(function () { return "*met(C)"; }).join("\t"));
    rows.push(voices.map(function () { return "=1-"; }).join("\t"));
    list.forEach(function (c, i) {
      if (c.rest) rows.push(voices.map(function () { return "1r"; }).join("\t"));
      else rows.push(voices.map(function (v) {
        var from = !!(c.tied && c.tied[v[0]]), nx = list[i + 1], to = !!(nx && nx.tied && nx.tied[v[0]]);
        return kernTok(c[v[0]], "1", from, to);
      }).join("\t"));
      if (i % 2 === 1 && i < list.length - 1) { rows.push(voices.map(function () { return "=" + ((i + 1) / 2 + 1); }).join("\t")); }
    });
    rows.push(voices.map(function () { return "=="; }).join("\t"));
    rows.push(voices.map(function () { return "*-"; }).join("\t"));
    return rows.join("\n") + "\n";
  }
  var openMsg = document.getElementById("openmsg");
  /* the score travels in the address after the # (that part is never sent to a server), so it also works where the new tab has no link back */
  function b64url(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  var openMsg = document.getElementById("openmsg");
  openBtn.addEventListener("click", function () {
    if (!history.length) return;
    var data = b64url(JSON.stringify({ title: "Hexachord (Arthur Wilkens)", from: "Hexachord", kern: kernText(history) }));
    var w = window.open(CB + "/open#s=" + data, "_blank");
    openMsg.textContent = w ? "" : "The browser blocked the new tab. Allow pop-ups for this page and try again.";
  });
  window.__hexachordKern = function () { return kernText(history); };

  window.addEventListener("resize", fit);
  /* the sound stops when the page is hidden */
  document.addEventListener("visibilitychange", function () { if (document.hidden) silence(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  sync(); fit();
  window.__hexachord = { setVoice: setVoice, resolution: resolution, press: press, freq: freq, history: history, KEYS: KEYS };
})();
