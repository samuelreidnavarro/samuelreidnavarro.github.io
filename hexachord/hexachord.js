/* Hexachord: a JavaScript version of Arthur Wilkins's Processing sketch (original in arthur-original.pde, see SOURCE.txt).
   His rules are kept exactly: each hexachord note (ut re mi fa sol la) is a cantus firmus in the tenor, the cantus sings a sixth
   above it (once in a hundred an octave), and the bass and contra alternate between two settings (bass a fifth below the tenor,
   then a third below).  Added: an organ sound (jeux d'orgue), clefs, the last chords kept on the staff, flats, touch buttons,
   a sharper picture on every screen, and "Open in ChoirBook".
   The clef shapes are glyphs of the Bravura font (c) Steinberg Media Technologies GmbH, SIL Open Font License 1.1. */
(function () {
  "use strict";

  /* ---------- Arthur's harmony: key -> tenor, sixth, octave, and the two settings [bass, contra] ---------- */
  var KEYS = {
    a: { solm: "ut",  tenor: "C4", sixth: "A4",  octave: "C5", whenFifth: ["A3", "E4"],  otherwise: ["F3", "F4"] },
    s: { solm: "re",  tenor: "D4", sixth: "Bb4", octave: "D5", whenFifth: ["Bb3", "F4"], otherwise: ["G3", "G4"] },
    d: { solm: "mi",  tenor: "E4", sixth: "C5",  octave: "E5", whenFifth: ["C4", "G4"],  otherwise: ["A3", "A4"] },
    f: { solm: "fa",  tenor: "F4", sixth: "D5",  octave: "F5", whenFifth: ["D4", "A4"],  otherwise: ["Bb3", "Bb4"] },
    g: { solm: "sol", tenor: "G4", sixth: "Eb5", octave: "G5", whenFifth: ["Eb4", "Bb4"], otherwise: ["C4", "C5"] },
    h: { solm: "la",  tenor: "A4", sixth: "F5",  octave: "A5", whenFifth: ["F4", "C5"],  otherwise: ["D4", "D5"] }
  };
  var fifth = false; /* Arthur's flag, shared by all keys */

  function chordFor(k) {
    var K = KEYS[k];
    var cantus = Math.random() < 0.99 ? K.sixth : K.octave;
    var pair = fifth ? K.whenFifth : K.otherwise;
    fifth = !fifth;
    return { key: k, bass: pair[0], tenor: K.tenor, contra: pair[1], cantus: cantus };
  }
  /* comma + key: a root position triad on the cantus firmus: bass an octave below the tenor, the third (contra) and the fifth (cantus)
     above it, in the notes of the hexachord (no accidentals). Arthur's alternating flag is left alone. */
  var NAMES = "CDEFGAB";
  function noteAtStep(st) { return NAMES[((st % 7) + 7) % 7] + Math.floor(st / 7); }
  function rootChord(k) {
    var K = KEYS[k], st = LETTER[K.tenor[0]] + 7 * (+K.tenor[1]);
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
      note(x, h.bass, INK, a, s); note(x, h.contra, INK, a, s); note(x, h.cantus, INK, a, s);
      note(x, h.tenor, RED, a, s); /* the cantus firmus in red, as in Arthur's sketch */
      if (h.tied && i > 0 && x - DX >= 90) ["bass", "tenor", "contra", "cantus"].forEach(function (v) { if (h.tied[v]) tie(x - DX, x, h[v], a); });
    });
    if (history.length && now - history[history.length - 1].t < 1700) raf = requestAnimationFrame(draw);
  }

  /* ---------- Arthur's text lines ---------- */
  var result = document.getElementById("result");
  function show(c) {
    result.innerHTML = "";
    [["bassus", c.bass], ["tenor", c.tenor], ["contra", c.contra], ["cantus", c.cantus]].forEach(function (p, i) {
      var s = document.createElement("span"); s.textContent = p[0] + ": " + disp(p[1]); if (p[0] === "tenor") s.className = "cf";
      result.appendChild(s);
    });
  }

  /* ---------- input ---------- */
  var buttons = {};
  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) { buttons[b.dataset.key] = b; });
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
    if (!commaHeld) armed = false;
    var c = root ? rootChord(k) : chordFor(k); c.t = performance.now();
    var holdVoice = null;
    if (dotOn && heldNote && heldNote !== c.cantus) { /* a suspension: the cantus stays on the note of the chord before */
      c.target = c.cantus; c.cantus = heldNote; c.held = true; c.tied = { cantus: true };
      holdVoice = current && current.voices && current.voices.cantus || null;
    }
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
      var r = { key: last.key, bass: last.bass, tenor: last.tenor, contra: res.contra, cantus: res.cantus, t: performance.now(),
        tied: { bass: true, tenor: true, contra: true }, resolved: true, root: last.root };
      if (res.contra !== last.contra) r.tied.contra = false; /* a raised contra is a new note, not a tie */
      history.push(r); if (history.length > 64) history.shift();
      show(r); resolve(current, r.cantus);
      cancelAnimationFrame(raf); draw(); sync();
    }
    heldNote = null;
  }
  /* What the held cantus resolves to. Measured from the bass of the chord:
       fourth (or 11th) falling to the third (or 10th)  ->  that third is raised to a major third (4-3 suspension with the leading note),
       ninth (second) falling to the octave             ->  the octave, natural (no raising),
       anything else (7-6, 4-5, ...)                    ->  the chord's own note, as it is.
     The raised note is a sharp where the third was natural, a natural where it was flat. A contra that sounds the same third is raised
     with it; if the tenor (the cantus firmus) sounds it, nothing is raised, so that the cantus firmus never changes. */
  function resolution(last) {
    var out = { cantus: last.target, contra: last.contra };
    var mod7 = function (a, b) { return ((stepOf(a) - stepOf(b)) % 7 + 7) % 7; };
    if (mod7(last.cantus, last.bass) !== 3 || mod7(last.target, last.bass) !== 2) return out;
    var T = parse(last.target);
    if (parse(last.tenor).letter === T.letter) return out;
    var acc = (fifthsOf(last.bass) + 4 - FIFTHS[T.letter]) / 7; /* the accidental that makes it a major third above the bass */
    if (acc !== -1 && acc !== 0 && acc !== 1) return out;
    var want = acc === 1 ? "#" : acc === -1 ? "b" : (T.acc === "b" ? "n" : "");
    if (want === T.acc || (want === "" && T.acc === "")) return out;
    var mk = function (n) { var q = parse(n); return q.letter + want + q.oct; };
    out.cantus = mk(last.target);
    if (parse(last.contra).letter === T.letter) out.contra = mk(last.contra);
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
  function commaUp() { commaHeld = false; }
  function letgoAll() { commaHeld = false; dotUp(); if (held) letgo(held.btn); }
  function modKey(e) { return e.key === "," || e.code === "Comma" ? "comma" : e.key === "." || e.code === "Period" ? "dot" : null; }
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target && e.target.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    if (e.key === " " || e.code === "Space") { e.preventDefault(); if (!e.repeat) pause(); return; }
    var m = modKey(e);
    if (m) { e.preventDefault(); if (!e.repeat) { if (m === "comma") commaDown(); else dotDown(); } return; }
    if (e.repeat) return;
    var k = (e.key || "").toLowerCase();
    if (KEYS[k]) { e.preventDefault(); press(k); }
  });
  document.addEventListener("keyup", function (e) {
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
  commaBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); armed = !armed; mods(); });
  dotBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); unlock(); try { dotBtn.setPointerCapture(e.pointerId); } catch (err) {} dotDown(); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) { dotBtn.addEventListener(ev, dotUp); });
  [commaBtn, dotBtn].forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) { if (b === commaBtn) { armed = !armed; mods(); } else dotDown(); } } });
    b.addEventListener("keyup", function (e) { if (b === dotBtn && e.key === "Enter") { e.stopPropagation(); dotUp(); } });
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
  var sustainBtn = document.getElementById("sustain"), pauseBtn = document.getElementById("pause");
  function syncSustain() { sustainBtn.setAttribute("aria-pressed", sustainOn ? "true" : "false"); sustainBtn.classList.toggle("off", !sustainOn); }
  syncSustain();
  sustainBtn.addEventListener("click", function () {
    sustainOn = !sustainOn; syncSustain();
    try { localStorage.setItem("hexachord:sustain", sustainOn ? "1" : "0"); } catch (e) {}
    if (!sustainOn && ctx && current && current.released) relVoices(current); /* the chord whose key is up now lets go */
  });
  pauseBtn.addEventListener("click", function () { pause(); });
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
    var rows = ["!!!OTL: Hexachord (Arthur Wilkins)"];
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
    var data = b64url(JSON.stringify({ title: "Hexachord (Arthur Wilkins)", from: "Hexachord", kern: kernText(history) }));
    var w = window.open(CB + "/open#s=" + data, "_blank");
    openMsg.textContent = w ? "" : "The browser blocked the new tab. Allow pop-ups for this page and try again.";
  });
  window.__hexachordKern = function () { return kernText(history); };

  window.addEventListener("resize", fit);
  /* the sound stops when the page is hidden */
  document.addEventListener("visibilitychange", function () { if (document.hidden) silence(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  sync(); fit();
  window.__hexachord = { resolution: resolution, press: press, freq: freq, history: history, KEYS: KEYS };
})();
