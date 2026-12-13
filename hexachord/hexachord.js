/* Hexachord: a JavaScript version of Arthur Wilkins's Processing sketch (original in arthur-original.pde, see SOURCE.txt).
   His rules are kept exactly: each hexachord note (ut re mi fa sol la) is a cantus firmus in the tenor, the cantus sings a sixth
   above it (once in a hundred an octave), and the bass and contra alternate between two settings (bass a fifth below the tenor,
   then a third below).  Added: sound, the last chords kept on the staff, flats, touch buttons, a sharper picture on every screen. */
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

  /* ---------- notes ---------- */
  var LETTER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  var FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
  function parse(n) {
    var m = /^([A-G])(b?)(\d)$/.exec(n);
    return { letter: m[1], flat: m[2] === "b", oct: +m[3] };
  }
  /* staff line position: Arthur's picture, middle C (C4) on the ledger line y=150, one step = 10 */
  function stepOf(n) { var p = parse(n); return LETTER[p.letter] + 7 * (p.oct - 4); }
  function yOf(n) { return 150 - 10 * stepOf(n); }
  /* sound: quarter-comma meantone (pure thirds and sixths, the tuning of this music), A4 = 440 Hz */
  function ratio(fifths) { var r = Math.pow(5, fifths / 4); return r / Math.pow(2, Math.floor(Math.log2(r))); }
  var C4 = 440 / ratio(3);
  function freq(n) {
    var p = parse(n), f = FIFTHS[p.letter] - (p.flat ? 7 : 0); /* a flat is seven fifths down */
    return C4 * ratio(f) * Math.pow(2, p.oct - 4);
  }

  /* ---------- sound ---------- */
  var ctx = null, master = null, wave = null, wet = null, analyser = null, soundOn = true, current = [];
  var soundBtn;

  function makeReverb(c) {
    var len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    var conv = c.createConvolver(); conv.buffer = ir; return conv;
  }

  function audioInit() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {} /* iPhone: sound even with the silent switch on */
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.9;
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
    var rev = makeReverb(ctx); wet = ctx.createGain(); wet.gain.value = 0.55;
    master.connect(comp); master.connect(rev); rev.connect(wet); wet.connect(comp);
    comp.connect(analyser); analyser.connect(ctx.destination);
    /* a soft reed-organ tone: the first harmonics only */
    var re = new Float32Array([0, 1, 0.42, 0.26, 0.13, 0.08, 0.04, 0.02]), im = new Float32Array(re.length);
    wave = ctx.createPeriodicWave(re, im);
    window.__hexachordAudio = { ctx: ctx, analyser: analyser };
    return ctx;
  }
  /* must run inside a tap, click or key press: browsers keep sound off until then */
  function unlock() {
    var c = audioInit();
    if (c && c.state !== "running") c.resume();
    return c;
  }

  var LEVEL = { bass: 0.24, tenor: 0.26, contra: 0.15, cantus: 0.17 };
  var PAN = { bass: -0.45, tenor: -0.1, contra: 0.15, cantus: 0.45 };

  function stopCurrent(c, now) {
    current.forEach(function (v) {
      try {
        v.g.gain.cancelScheduledValues(now);
        v.g.gain.setValueAtTime(v.g.gain.value, now);
        v.g.gain.linearRampToValueAtTime(0, now + 0.35);
        v.o.stop(now + 0.4);
      } catch (e) {}
    });
    current = [];
  }

  function play(chord) {
    if (!soundOn) return;
    var c = unlock();
    if (!c) return;
    var go = function () {
      var now = c.currentTime;
      stopCurrent(c, now);
      ["bass", "tenor", "contra", "cantus"].forEach(function (voice, i) {
        var o = c.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = freq(chord[voice]);
        o.detune.value = (i - 1.5) * 2.5; /* a little breath between the voices */
        var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = voice === "bass" ? 900 : 2200; lp.Q.value = 0.4;
        var g = c.createGain(), t = now + i * 0.012; /* the voices enter almost together */
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(LEVEL[voice], t + 0.06);
        g.gain.setTargetAtTime(LEVEL[voice] * 0.7, t + 0.06, 0.6);
        g.gain.setTargetAtTime(0, t + 1.5, 0.45);
        var p = c.createStereoPanner ? c.createStereoPanner() : null;
        o.connect(lp); lp.connect(g);
        if (p) { p.pan.value = PAN[voice]; g.connect(p); p.connect(master); } else g.connect(master);
        o.start(t); o.stop(t + 4);
        current.push({ o: o, g: g });
      });
    };
    if (c.state === "running") go(); else c.resume().then(go, go);
  }

  /* ---------- the staff ---------- */
  var canvas = document.getElementById("staff"), g2 = canvas.getContext("2d");
  var W = 600, H = 280, COLS = 10, X0 = 100, DX = 46;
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

  function flat(x, y, col, a) {
    g2.save(); g2.globalAlpha = a; g2.strokeStyle = col; g2.lineWidth = 1.3; g2.lineCap = "round";
    g2.beginPath(); g2.moveTo(x, y - 12); g2.lineTo(x, y + 5);
    g2.moveTo(x, y + 5); g2.bezierCurveTo(x + 8, y + 1, x + 7, y - 7, x, y - 3);
    g2.stroke(); g2.restore();
  }

  function note(x, n, col, a, s) {
    var y = yOf(n) + 0.5, p = parse(n), h = 5 * s;
    if (yOf(n) === 150 || yOf(n) === 30) { g2.save(); g2.globalAlpha = a; line(x - 15, yOf(n), x + 15, INK); g2.restore(); }
    g2.save(); g2.globalAlpha = a; g2.fillStyle = col; g2.fillRect(x - h, y - h, 2 * h, 2 * h); g2.restore();
    if (p.flat) flat(x - 15, y, col, a);
  }

  function draw() {
    g2.clearRect(0, 0, W, H);
    var top = [50, 70, 90, 110, 130], bot = [170, 190, 210, 230, 250];
    top.forEach(function (y) { line(50, y, 550, INK); });
    bot.forEach(function (y) { line(50, y, 550, INK); });
    line(50, 30, 550, GREY); line(50, 150, 550, GREY);
    g2.strokeStyle = INK; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(50.5, 50); g2.lineTo(50.5, 250); g2.stroke(); /* the staves are joined */
    var now = performance.now(), n = history.length;
    history.forEach(function (h, i) {
      var age = n - 1 - i, x = X0 + (i - Math.max(0, n - COLS)) * DX;
      if (x < 70) return;
      var born = Math.min(1, (now - h.t) / 160), s = age === 0 ? 0.7 + 0.3 * born : 1;
      var a = Math.max(0.28, 1 - age * 0.14) * (age === 0 ? born : 1);
      if (age === 0) { /* a soft glow while the newest chord sounds */
        var glow = Math.max(0, 1 - (now - h.t) / 1600);
        if (glow > 0) { g2.save(); g2.fillStyle = "rgba(210,31,31," + (0.08 * glow).toFixed(3) + ")"; g2.fillRect(x - 22, 22, 44, 236); g2.restore(); }
      }
      note(x, h.bass, INK, a, s); note(x, h.contra, INK, a, s); note(x, h.cantus, INK, a, s);
      note(x, h.tenor, RED, a, s); /* the cantus firmus in red, as in Arthur's sketch */
    });
    if (history.length && now - history[history.length - 1].t < 1700) raf = requestAnimationFrame(draw);
  }

  /* ---------- Arthur's text lines ---------- */
  var result = document.getElementById("result");
  function show(c) {
    result.innerHTML = "";
    [["bassus", c.bass], ["tenor", c.tenor], ["contra", c.contra], ["cantus", c.cantus]].forEach(function (p, i) {
      var s = document.createElement("span"); s.textContent = p[0] + ": " + p[1]; if (p[0] === "tenor") s.className = "cf";
      result.appendChild(s);
    });
  }

  /* ---------- input ---------- */
  var buttons = {};
  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) { buttons[b.dataset.key] = b; });
  var pulse = {};
  function press(k) {
    if (!KEYS[k]) return;
    unlock();
    var c = chordFor(k); c.t = performance.now();
    history.push(c); if (history.length > 40) history.shift();
    show(c); play(c);
    cancelAnimationFrame(raf); draw();
    var b = buttons[k]; if (b) { b.classList.add("on"); clearTimeout(pulse[k]); pulse[k] = setTimeout(function () { b.classList.remove("on"); }, 220); }
  }
  document.addEventListener("keydown", function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target && e.target.tagName; if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT") return;
    var k = (e.key || "").toLowerCase();
    if (KEYS[k]) { e.preventDefault(); press(k); }
  });
  [].forEach.call(document.querySelectorAll("[data-key]"), function (b) {
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); press(b.dataset.key); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); press(b.dataset.key); } });
    b.addEventListener("click", function (e) { e.preventDefault(); }); /* pointerdown already acted */
  });
  soundBtn = document.getElementById("sound");
  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn; soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false"); soundBtn.classList.toggle("off", !soundOn);
    if (soundOn) { unlock(); } else if (ctx) stopCurrent(ctx, ctx.currentTime);
  });
  window.addEventListener("resize", fit);
  /* the page may have been silent while hidden */
  document.addEventListener("visibilitychange", function () { if (document.hidden && ctx) stopCurrent(ctx, ctx.currentTime); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
  window.__hexachord = { press: press, freq: freq, history: history, KEYS: KEYS };
})();
