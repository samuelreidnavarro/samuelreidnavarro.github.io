/* Oliveiro: the four tile panels, painted in cobalt on cream like a wall of azulejos. Only olives and oil have colour.
   Each panel is 400 x 300; the still parts are painted once, the moving parts on every frame. */
(function (root) {
  var W = 400, H = 300;
  var C = { g: "#f8f4e9", b0: "#e7ecf4", b1: "#c6d3ea", b2: "#96aedb", b3: "#5f7fc4", b4: "#3054a6", b5: "#1b367e", b6: "#122358",
    olive: "#7d8b28", olive2: "#59661a", ripe: "#4a2b4d", gold: "#dda31f", gold2: "#f1c957", red: "#b5482a" };
  /* Without tiles the same brushes paint in natural colours: each thing takes its paints from one of these boxes.
     With tiles every box is the cobalt one. */
  var COB = { g: C.g, b0: C.b0, b1: C.b1, b2: C.b2, b3: C.b3, b4: C.b4, b5: C.b5, b6: C.b6 };
  var BOX = {
    sky: { g: "#fdf3da", b0: "#eaf3f2", b1: "#d3e7ec", b2: "#a5cfe0", b3: "#e2a63a", b4: "#5f9cb8", b5: "#5a6f7a", b6: "#3a2f24" },
    land: { g: "#f7ecc9", b0: "#e6dfa9", b1: "#c8d297", b2: "#a3b96f", b3: "#83a052", b4: "#64823d", b5: "#4c652f", b6: "#33301f" },
    leaf: { g: "#f6efd2", b0: "#e2e8c4", b1: "#c5d2a6", b2: "#9db37a", b3: "#7c9857", b4: "#5f7d40", b5: "#456030", b6: "#33301f" },
    wood: { g: "#f3e3c4", b0: "#e8d3ad", b1: "#d2b48a", b2: "#b39470", b3: "#93714d", b4: "#7a5a3b", b5: "#5f452d", b6: "#3a2a1c" },
    water: { g: "#eef9f6", b0: "#d6ecec", b1: "#a4d3dc", b2: "#86c0cd", b3: "#5aa2b6", b4: "#3f8298", b5: "#6a4c30", b6: "#3a2a1c" },
    cloth: { g: "#fbe5cb", b0: "#f4ead8", b1: "#f0dcb4", b2: "#dca05f", b3: "#bf5a3f", b4: "#3f7186", b5: "#6d4b33", b6: "#3a2a20" },
    stone: { g: "#faf0d8", b0: "#efe2c6", b1: "#dfcda8", b2: "#c4ab82", b3: "#a88760", b4: "#8a6540", b5: "#6b4c30", b6: "#3d2b1c" },
    town: { g: "#fdf4e2", b0: "#eadfc8", b1: "#f3d79b", b2: "#8fb3cf", b3: "#5f8fb5", b4: "#c7683f", b5: "#6f5038", b6: "#4a3324" },
    metal: { g: "#f8f4e8", b0: "#e8ebe6", b1: "#d3d9d6", b2: "#a3b5b8", b3: "#d0694a", b4: "#3d7a8a", b5: "#35535e", b6: "#2c2a28" }
  }, plain = false, cur = "";
  function use(n) { cur = n; var b = plain && BOX[n] || COB; for (var k in b) C[k] = b[k]; }
  function tint(n, f) { return function () { if (!plain) return f.apply(this, arguments); var o = cur; use(n); try { return f.apply(this, arguments); } finally { use(o); } }; }
  function setPlain(on) { plain = !!on; use(cur); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function cv(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  /* ---- brushes ---- */
  function poly(x, pts, fill, line, lw, open) { if (plain && fill) lw = (lw || 1.5) * .55;
    x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); if (!open) x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.stroke(); }
  }
  function curve(x, d, fill, line, lw) { if (plain && fill) lw = (lw || 1.5) * .55; var p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.stroke(p); } }
  function dot(x, a, b, r, fill, line, lw) { if (plain && fill) lw = (lw || 1.5) * .55; x.beginPath(); x.arc(a, b, r, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.stroke(); } }
  function oval(x, a, b, rx, ry, rot, fill, line, lw) { if (plain && fill) lw = (lw || 1.5) * .55; x.beginPath(); x.ellipse(a, b, rx, ry, rot || 0, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.stroke(); } }
  function box(x, a, b, w, h, fill, line, lw) { if (plain && fill) lw = (lw || 1.5) * .55; if (fill) { x.fillStyle = fill; x.fillRect(a, b, w, h); } if (line) { x.strokeStyle = line; x.lineWidth = lw || 1.5; x.strokeRect(a, b, w, h); } }
  function ln(x, a, b, c, d, col, lw) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.stroke(); }
  /* brush strokes along a slope: the hatching of a tile painter */
  function hatch(x, r, a, b, w, h, n, col, len, tilt, al) {
    x.save(); x.globalAlpha = al || .35; x.strokeStyle = col; x.lineCap = "round";
    for (var i = 0; i < n; i++) { var u = a + r() * w, v = b + r() * h, l = len * (.5 + r()); x.lineWidth = .8 + r() * 2; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + l / 2, v + l * tilt / 2 - 2, u + l, v + l * tilt); x.stroke(); }
    x.restore();
  }
  function hill(x, y0, amp, ph, fill, line) {
    x.beginPath(); x.moveTo(-5, H + 5); for (var i = -5; i <= W + 5; i += 5) x.lineTo(i, hy(i, y0, amp, ph)); x.lineTo(W + 5, H + 5); x.closePath();
    x.fillStyle = fill; x.fill(); if (line) { x.strokeStyle = line; x.lineWidth = 1.2; x.stroke(); }
  }
  function hy(i, y0, amp, ph) { return y0 + Math.sin(i / 70 + ph) * amp + Math.sin(i / 31 + ph * 2.3) * amp * .35; }
  function bush(x, a, b, s, r) { /* small olive tree in the distance */
    curve(x, "M" + a + " " + b + "q" + (-1 * s) + " " + (-5 * s) + " 0 " + (-9 * s), null, C.b5, 1.6 * s);
    for (var i = 0; i < 6; i++) oval(x, a + (r() - .5) * 11 * s, b - 11 * s + (r() - .5) * 6 * s, 4.6 * s, 3.4 * s, 0, i % 2 ? C.b3 : C.b4);
    for (i = 0; i < 5; i++) oval(x, a + (r() - .5) * 10 * s, b - 13 * s + (r() - .5) * 4 * s, 2 * s, 1.1 * s, -.4, C.b2);
  }
  function sky(x, r, sunX) {
    x.fillStyle = C.g; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, "rgba(150,174,219,.55)"); g.addColorStop(1, "rgba(150,174,219,0)"); x.fillStyle = g; x.fillRect(0, 0, W, 180);
    hatch(x, r, -20, 8, W, 60, 34, C.b2, 60, 0, .22);
    if (sunX) { dot(x, sunX, 52, 17, C.g, C.b3, 1.4); for (var i = 0; i < 16; i++) { var t = i / 16 * 6.283, q = i % 2 ? 25 : 31; ln(x, sunX + Math.cos(t) * 21, 52 + Math.sin(t) * 21, sunX + Math.cos(t) * q, 52 + Math.sin(t) * q, C.b3, 1.4); } }
  }
  function cloud(x, a, b, s) {
    x.save(); x.translate(a, b); x.scale(s, s);
    curve(x, "M-26 6c-9 0-9-11 1-11c1-11 17-13 21-4c7-7 19-2 17 6c10-1 12 9 3 9z", C.g, C.b2, 1.4); curve(x, "M-14 2c6-3 12-1 14 1M4 1c4-3 9-2 11 0", null, C.b2, 1.2); x.restore();
  }
  /* the glaze: seams between tiles, slight differences from tile to tile */
  function glaze(x, r, k) {
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { x.fillStyle = r() > .5 ? "rgba(27,54,126," + r() * .045 + ")" : "rgba(255,250,235," + r() * .1 + ")"; x.fillRect(i * 100, j * 100, 100, 100); }
    for (i = 1; i < 4; i++) { ln(x, i * 100, 0, i * 100, H, "rgba(40,50,90,.30)", .9 * k); ln(x, i * 100 + 1.1 * k, 0, i * 100 + 1.1 * k, H, "rgba(255,255,255,.55)", .8 * k); }
    for (j = 1; j < 3; j++) { ln(x, 0, j * 100, W, j * 100, "rgba(40,50,90,.30)", .9 * k); ln(x, 0, j * 100 + 1.1 * k, W, j * 100 + 1.1 * k, "rgba(255,255,255,.55)", .8 * k); }
    var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(.25, "rgba(255,255,255,0)"); g.addColorStop(.75, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(18,35,88,.08)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  }

  /* ---- people and things ---- */
  /* kind: 0 woman with scarf, 1 man with cap; arm: angle of the front arm; t: walking phase or 0 */
  function person(x, a, b, s, kind, arm, t, tool) {
    x.save(); x.translate(a, b); x.scale(s, s); x.lineJoin = x.lineCap = "round";
    var w = t ? Math.sin(t) * 4 : 0;
    if (kind === 0) {
      ln(x, -2, -8, -2 + w, 0, C.b6, 2.6); ln(x, 3, -8, 3 - w, 0, C.b6, 2.6);
      poly(x, [-4, -24, 5, -24, 9, -6, -8, -6], C.b3, C.b6, 1.2); poly(x, [0, -23, 4, -23, 6, -8, 0, -8], C.g, C.b5, .8);
      poly(x, [-4, -35, 4, -35, 5, -23, -4, -23], C.b1, C.b6, 1.2);
    } else {
      ln(x, -1, -18, -3 + w, 0, C.b6, 3.4); ln(x, 2, -18, 4 - w, 0, C.b6, 3.4);
      poly(x, [-5, -35, 5, -35, 5, -17, -5, -17], C.g, C.b6, 1.2); poly(x, [-5, -35, -1, -35, -1, -18, -5, -18], C.b4); poly(x, [2.5, -35, 5, -35, 5, -18, 2.5, -18], C.b4);
    }
    var ex = 1 + Math.cos(arm) * 11, ey = -32 + Math.sin(arm) * 11; ln(x, 1, -32, ex, ey, C.b6, 3.4); ln(x, 1, -32, ex, ey, C.b1, 1.7);
    if (tool === "pole") { ln(x, ex - Math.cos(arm) * 9, ey - Math.sin(arm) * 9, ex + Math.cos(arm) * 34, ey + Math.sin(arm) * 34, C.b5, 1.8); }
    if (tool === "basket" && kit > 0) { poly(x, [ex - 6, ey, ex + 6, ey, ex + 4.5, ey + 9, ex - 4.5, ey + 9], "#23252b", "#0e0f13", 1.1); oval(x, ex, ey, 6, 2.2, 0, C.olive, "#0e0f13", .9); curve(x, "M" + (ex - 6) + " " + ey + "q6 -9 12 0", null, "#8b8f99", .9); }
    else if (tool === "basket") { curve(x, "M" + (ex - 6) + " " + ey + "h12l-2 8h-8z", C.b1, C.b6, 1.1); oval(x, ex, ey, 5.5, 2, 0, C.olive); }
    if (tool === "bottle") bottle(x, ex, ey + 7, .55);
    if (tool === "bag") poly(x, [ex - 4, ey, ex + 4, ey, ex + 5, ey + 10, ex - 5, ey + 10], C.b2, C.b6, 1);
    dot(x, 0, -40, 4.6, C.g, C.b6, 1.2);
    if (kind === 0) { curve(x, "M-5 -37c-2-11 11-11 10-2c-3-3-6-3-7 0c0 3-1 4-3 2z", C.b4, C.b6, 1); } else { curve(x, "M-5.5 -42c1-7 10-7 11-.5l4 1h-5z", C.b5, C.b6, 1); }
    x.restore();
  }
  /* the people you hire: each one can be told apart at the size of a thumb */
  function folk(x, a, b, s, kind, t, nap) {
    x.save(); x.translate(a, b); x.scale(s, s); x.lineJoin = x.lineCap = "round"; if (nap) { x.translate(-18, -5); x.rotate(1.5); }
    if (kind === "kid") x.scale(.66, .66); if (kind === "teen") x.scale(.86, .86);
    var aunt = kind === "aunt", top = { drunk: C.b2, wwoof: "#7d8b28", aunt: "#2b2b38", cousin: C.g, pro: C.b4, kid: C.gold2, teen: "#2b2b38", son: C.b1 }[kind], arm = nap ? 1.2 : Math.sin((t || 0) * (kind === "drunk" ? 1.6 : 4)) * .35 + .5;
    if (aunt) poly(x, [-5, -26, 5, -26, 9, -1, -9, -1], top, C.b6, 1.2); else { ln(x, -2, -18, -3, 0, C.b6, 3.6); ln(x, 2, -18, 3, 0, C.b6, 3.6); }
    if (kind === "wwoof") { box(x, -11, -37, 7, 18, C.red, C.b6, 1.2); box(x, -11, -41, 7, 4, C.b1, C.b6, 1); }
    poly(x, [-5.5, -36, 5.5, -36, 5.5, -17, -5.5, -17], top, C.b6, 1.3); if (kind === "pro") { poly(x, [-5.5, -36, -1.5, -36, -1.5, -17, -5.5, -17], C.gold); poly(x, [2.5, -36, 5.5, -36, 5.5, -17, 2.5, -17], C.gold); }
    if (kind === "drunk") curve(x, "M-5 -20q5 4 10 0", C.g, C.b6, 1);
    var ex = 1 + Math.cos(arm) * 11, ey = -32 + Math.sin(arm) * 11; ln(x, 1, -32, ex, ey, C.b6, 3.6); ln(x, 1, -32, ex, ey, "#f1c9a4", 1.9);
    if (kind === "drunk") { box(x, ex - 2, ey - 6, 4, 9, "#4f6a2a", C.b6, .9); ln(x, ex, ey - 6, ex, ey - 9, C.b6, 2); } if (kind === "cousin" || kind === "teen") box(x, ex - 1.5, ey - 6, 4, 7, "#23252b", C.g, .6); if (kind === "pro") { ln(x, ex, ey + 9, ex + 5, ey - 30, C.b6, 2.6); ln(x, ex, ey + 9, ex + 5, ey - 30, C.gold2, 1.2); } if (kind === "aunt") curve(x, "M" + (ex - 5) + " " + ey + "h10l-2 7h-6z", C.b1, C.b6, 1);
    dot(x, 0, -41, 5.2, "#f1c9a4", C.b6, 1.2);
    if (kind === "drunk") { dot(x, 3.6, -40, 1.7, C.red); curve(x, "M-6 -43c0-8 9-9 11-3l3 3z", C.b5, C.b6, 1); curve(x, "M-4 -37q4 4 8 0", null, C.b6, 1.6); }
    if (kind === "wwoof") { curve(x, "M-5.5 -40c-2-9 12-11 11 -2c-3-3-7-3-11 2z", C.gold2, C.b6, 1); ln(x, 1, -40, 5, -40, C.b6, 1); }
    if (aunt) curve(x, "M-5.5 -36c-3-13 13-13 11-3c-3-3-6-3-7 0c0 3-1 5-4 3z", "#2b2b38", C.b6, 1);
    if (kind === "cousin") { curve(x, "M-5.5 -42c0-8 12-9 11-1z", C.b6); box(x, 0, -43, 6, 2.6, "#111"); }
    if (kind === "pro") { curve(x, "M-6 -43c0-8 12-8 12 0z", C.gold, C.b6, 1.1); ln(x, -7, -43, 8, -43, C.b6, 1.4); }
    if (kind === "kid" || kind === "teen" || kind === "son") curve(x, "M-5.5 -41c-1-8 12-9 11-1l" + (kind === "teen" ? "-1 5l-4 -5z" : "-4 -2z"), "#5b3a26", C.b6, 1);
    x.restore();
    if (nap) for (var i = 0; i < 3; i++) { var u = ((t || 0) * .5 + i / 3) % 1; x.globalAlpha = 1 - u; x.font = "800 " + (8 + u * 9) * s + "px 'Alegreya Sans', sans-serif"; x.fillStyle = C.b6; x.textAlign = "center"; x.fillText("z", a + (16 + u * 12) * s, b - (14 + u * 24) * s); x.globalAlpha = 1; }
  }
  /* what the oil is sold in, by age of the market */
  function vessel(x, a, b, s, l) {
    if (l === 3) return bottle(x, a, b, s); x.save(); x.translate(a, b); x.scale(s, s);
    if (l === 0) { curve(x, "M-4 -24h8c0 5 6 7 6 14c0 6-3 10-5 10h-10c-2 0-5-4-5-10c0-7 6-9 6-14z", plain ? "#c9794a" : C.b2, C.b6, 1.6); curve(x, "M5 -22c6 0 6 7 3 9", null, C.b6, 1.6); oval(x, 0, -24, 4.6, 1.8, 0, C.gold, C.b6, 1.2); }
    if (l === 1) { box(x, -6, -21, 12, 21, C.gold2, C.b6, 1.6); box(x, -6, -15, 12, 8, plain ? "#5f7d40" : C.b4, C.b6, 1); box(x, -2, -25, 4, 4, C.g, C.b6, 1.2); }
    if (l === 2) { curve(x, "M-7 0v-15c0-4 4-5 5-8h4c1 3 5 4 5 8v15z", "rgba(241,201,87,.92)", C.b6, 1.6); box(x, -2.5, -26, 5, 3.5, C.red, C.b6, 1); curve(x, "M2 -18c5 0 5 7 1 7", null, C.b6, 1.6); }
    if (l === 4) { curve(x, "M-5 0v-17l3-5v-7h4v7l3 5v17z", plain ? "#3f5a34" : C.b5, C.b6, 1.6); box(x, -4, -13, 8, 8, C.g, C.b6, .8); [[-3, -12], [1, -12], [-3, -8], [-1, -10], [1, -8]].forEach(function (q) { box(x, q[0], q[1], 2, 2, C.b6); }); box(x, -2, -31, 4, 3, C.gold, C.b6, .9); }
    if (l === 5) { x.save(); x.translate(0, -10); x.rotate(-.5); curve(x, "M-9 -5h18a5 5 0 0 1 0 10h-18a5 5 0 0 1 0-10z", C.gold2, C.b6, 1.6); curve(x, "M0 -5h9a5 5 0 0 1 0 10h-9z", C.olive, C.b6, 1.2); x.restore(); }
    if (l === 6) { oval(x, 0, 0, 5, 1.6, 0, "rgba(60,60,60,.2)"); dot(x, 0, -15, 7, C.gold, C.b6, 1.6); dot(x, -2.4, -17.5, 2, "rgba(255,255,235,.85)"); oval(x, 0, -15, 11, 3, -.3, null, C.b3, 1.3); }
    x.restore();
  }
  function robot(x, a, b, s, t) { /* a picking robot: one eye, two wheels, one careful arm */
    x.save(); x.translate(a, b); x.scale(s, s); var q = Math.sin(t * 2) * 5; ln(x, 5, -17, 14, -27 + q, C.b6, 3); ln(x, 14, -27 + q, 20, -21 + q, C.b6, 2.2); dot(x, 21, -20 + q, 2.6, C.olive); curve(x, "M-9 -5v-15a9 9 0 0 1 18 0v15z", C.g, C.b6, 1.6); box(x, -6, -23, 12, 6, C.b6); dot(x, Math.sin(t * .9) * 3, -20, 1.9, C.gold2); dot(x, -6, -3.5, 3.6, C.b4, C.b6, 1.3); dot(x, 6, -3.5, 3.6, C.b4, C.b6, 1.3); ln(x, -4, -29, -4, -34, C.b6, 1.2); dot(x, -4, -35, 1.6, Math.floor(t * 2) % 2 ? C.gold : C.b2); x.restore();
  }
  function drone(x, a, b, s, t, load) { x.save(); x.translate(a, b); x.scale(s, s); ln(x, -14, -2, 14, -2, C.b6, 2.2); [-14, 14].forEach(function (q) { oval(x, q, -5, 9 * Math.abs(Math.cos(t * 30)) + 2, 1.5, 0, C.b2, C.b6, .8); ln(x, q, -5, q, -1, C.b6, 1.3); }); box(x, -6, -5, 12, 7, C.b4, C.b6, 1.3); if (load) { ln(x, -4, 2, -5, 9, C.b6, .9); ln(x, 4, 2, 5, 9, C.b6, .9); crate(x, 0, 18, .85, true); } x.restore(); }
  var kit = 0;
  function bottle(x, a, b, s) {
    x.save(); x.translate(a, b); x.scale(s, s); curve(x, "M-5 0v-14c0-4 3-4 3-8v-4h4v4c0 4 3 4 3 8v14z", C.gold, C.b6, 1.6); box(x, -5, -11, 10, 7, C.g, C.b6, 1); box(x, -2.2, -29, 4.4, 4, C.b4, C.b6, 1); x.restore();
  }
  function crate(x, a, b, s, full) {
    x.save(); x.translate(a, b); x.scale(s, s); if (full) for (var i = 0; i < 5; i++) dot(x, -6 + i * 3, -9 - (i % 2) * 1.5, 2.3, i % 3 ? C.olive : C.olive2);
    box(x, -8, -9, 16, 9, C.b1, C.b6, 1.2); ln(x, -8, -4.5, 8, -4.5, C.b6, .9); ln(x, -3, -9, -3, 0, C.b6, .8); ln(x, 3, -9, 3, 0, C.b6, .8); x.restore();
  }
  function heap(x, a, b, w, h, seed, part) { /* a mound of olives; part 0..1 */
    if (part <= 0) return; var r = rnd(seed), n = Math.round((12 + 60 * Math.min(1, part)) * Math.min(1.4, .5 + w / 130)), k = Math.pow(Math.min(1, part), .5), ww = w * (.35 + .65 * k), hh = h * k;
    curve(x, "M" + (a - ww / 2) + " " + (b + 2) + "q" + ww * .2 + " " + (-hh * 1.05) + " " + ww / 2 + " " + (-hh) + "t" + ww / 2 + " " + hh + "z", C.olive2);
    for (var i = 0; i < n; i++) { var u = r() * 2 - 1, v = r() * (1 - u * u), q = r(); oval(x, a + u * ww / 2, b - v * hh, 3.3, 2.6, u, q < .5 ? C.olive : q < .8 ? C.olive2 : C.ripe); }
    for (i = 0; i < n / 3; i++) { u = r() * 2 - 1; v = r() * (1 - u * u); dot(x, a + u * ww / 2 - 1, b - v * hh - 1, .8, "rgba(255,255,240,.7)"); }
  }
  function wheel(x, a, b, r, t, spokes) { dot(x, a, b, r, C.g, C.b6, 2); for (var i = 0; i < spokes; i++) { var q = t + i / spokes * 6.283; ln(x, a, b, a + Math.cos(q) * r, b + Math.sin(q) * r, C.b6, 1.2); } dot(x, a, b, r * .25, C.b5); }

  var CAR = {
    donkey: function (x, t) {
      var w = Math.sin(t * 7) * 3; [-11, -7, 9, 13].forEach(function (p, i) { ln(x, p, -13, p + (i % 2 ? w : -w), 0, C.b6, 2.8); });
      curve(x, "M-15 -22c4-5 24-5 28-1l6-9 3-9 2 8c7 1 10 7 11 10c-2 3-6 3-8 1l-6 10c-3 5-30 6-35 2z", C.b2, C.b6, 1.5); curve(x, "M20 -31l-3-10 6 7", C.b2, C.b6, 1.3); ln(x, -15, -20, -20, -9 + w * .4, C.b6, 1.8); dot(x, 26, -29, 1.1, C.b6);
      curve(x, "M-9 -26h17v12h-17z", C.b1, C.b6, 1.3); heap(x, -.5, -25, 17, 7, 5, .5);
    },
    oxcart: function (x, t) {
      var w = Math.sin(t * 5) * 3; [18, 23, 40, 44].forEach(function (p, i) { ln(x, p, -13, p + (i % 2 ? w : -w), 0, C.b6, 3.2); });
      curve(x, "M14 -26c6-3 24-3 30-1l8-3c6 0 9 5 8 9c-1 4-6 4-9 3l-6 5c-6 3-26 3-31 0z", C.b3, C.b6, 1.5); curve(x, "M52 -28c0-6 4-9 9-9M50 -28c-2-6-1-9 2-11", null, C.b6, 1.6);
      poly(x, [-34, -30, 6, -30, 3, -16, -31, -16], C.b1, C.b6, 1.5); heap(x, -14, -29, 36, 10, 9, .8); ln(x, 3, -18, 40, -25, C.b6, 2.4); wheel(x, -14, -10, 11, t * 2.2, 8);
    },
    tractor: function (x, t) {
      poly(x, [-52, -26, -12, -26, -15, -10, -49, -10], C.b1, C.b6, 1.5); heap(x, -32, -25, 36, 12, 12, .9); wheel(x, -32, -6, 6, t * 5, 5); ln(x, -14, -12, 2, -12, C.b6, 2);
      curve(x, "M2 -14v-12h16l3-5h15v19z", C.b4, C.b6, 1.5); curve(x, "M4 -26v-17h15l3 13", C.b0, C.b6, 1.5); ln(x, 30, -31, 30, -41, C.b6, 2.4); wheel(x, 9, -11, 11, t * 3, 7); wheel(x, 32, -7, 7, t * 4.7, 5);
      if (Math.floor(t * 3) % 2) dot(x, 30 - (t * 3 % 1) * 5, -45 - (t * 3 % 1) * 7, 3, "rgba(95,127,196,.45)");
    },
    pickup: function (x, t) {
      heap(x, -13, -21, 28, 10, 3, .8); curve(x, "M-30 -22h30v-1l4-13h14l8 13 11 2c3 1 3 12 2 14h-69z", C.b2, C.b6, 1.5); curve(x, "M7 -24l3-9h7l5 9z", C.g, C.b6, 1.2); ln(x, -30, -15, 37, -15, C.b5, 1); wheel(x, -17, -6, 6.5, t * 6, 5); wheel(x, 25, -6, 6.5, t * 6, 5);
    },
    lorry: function (x, t) {
      heap(x, -18, -31, 58, 13, 4, 1); poly(x, [-50, -32, 14, -32, 14, -10, -50, -10], C.b4, C.b6, 1.5); for (var i = 0; i < 5; i++) ln(x, -40 + i * 12, -32, -40 + i * 12, -10, C.b5, 1.2);
      curve(x, "M17 -10v-29h13l9 14v15z", C.b1, C.b6, 1.5); curve(x, "M22 -25v-9h7l5 9z", C.g, C.b6, 1.2); [-38, -24, 26].forEach(function (p) { wheel(x, p, -6, 7, t * 6, 5); });
    }
  };
  function vehicle(x, id, a, b, s, t) { x.save(); x.translate(a, b); x.scale(s, s); x.lineJoin = x.lineCap = "round"; CAR[id](x, t); x.restore(); }

  /* ---- the olive tree ---- */
  /* foliage with light on it: thousands of small leaves, each one coloured by the way it faces the sun (upper left) */
  var LEAVES = [[38, 48, 30], [58, 71, 42], [83, 99, 59], [114, 131, 82], [150, 164, 116], [190, 199, 158], [222, 226, 196]];
  function ramp(R, v, a) { v = Math.max(0, Math.min(R.length - 1.001, v * (R.length - 1))); var i = Math.floor(v), f = v - i, p = R[i], q = R[i + 1]; return "rgba(" + Math.round(p[0] + (q[0] - p[0]) * f) + "," + Math.round(p[1] + (q[1] - p[1]) * f) + "," + Math.round(p[2] + (q[2] - p[2]) * f) + "," + (a || 1) + ")"; }
  function foliage(x, r, blobs, n, len, R) {
    var l = [], i, area = 0, y0 = 1e9, y1 = -1e9; blobs.forEach(function (b) { area += b[2] * b[3]; y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); });
    blobs.forEach(function (b) {
      x.fillStyle = ramp(R, .06, .92); x.beginPath(); for (i = 0; i <= 26; i++) { var t = i / 26 * 6.283, e = .84 + r() * .2; x.lineTo(b[0] + Math.cos(t) * b[2] * e, b[1] + Math.sin(t) * b[3] * e); } x.fill();
      for (i = 0; i < n * b[2] * b[3] / area; i++) { t = r() * 6.283; var q = Math.sqrt(r()) * 1.1, nx = Math.cos(t) * q, ny = Math.sin(t) * q, nz = Math.sqrt(Math.max(0, 1 - q * q)), v = -nx * .42 - ny * .62 + nz * .32, Y = b[1] + ny * b[3]; v = .34 + v * .48 - (Y - y0) / (y1 - y0) * .16 + (r() - .5) * .3; l.push([v, b[0] + nx * b[2], Y, r() * 3.14, .6 + r() * .7]); }
    });
    l.sort(function (a, b) { return a[0] - b[0]; }); l.forEach(function (q) { x.fillStyle = ramp(R, q[0], .95); x.beginPath(); x.ellipse(q[1], q[2], len * q[4], len * q[4] * .34, q[3], 0, 7); x.fill(); });
  }
  /* an old olive tree with bark and light; the painted world uses this one, the tiles keep theirs */
  function oldTree(k, bald) {
    var c = cv(300 * k, 230 * k), x = c.getContext("2d"), r = rnd(77), i, j; x.scale(k, k); x.lineJoin = x.lineCap = "round";
    var trunk = new Path2D("M100 229c16-8 22-30 19-50c-3-17-22-31-39-49l8-8c20 14 36 23 45 35c-3-22-5-46 0-76l13 1c-3 26 1 47 7 64c8-17 26-34 47-45l6 9c-23 15-39 36-43 58c-3 24 6 48 30 61c-18-4-28 1-40-2c-15-3-32 4-53 2z");
    foliage(x, rnd(5), [[78, 106, 34, 24], [226, 112, 36, 24], [150, 80, 60, 34]], 1500, 3.4, LEAVES.slice(0, 4));
    var g = x.createLinearGradient(100, 0, 190, 0); g.addColorStop(0, "#a8947a"); g.addColorStop(.35, "#8a745a"); g.addColorStop(.7, "#5d4a38"); g.addColorStop(1, "#3f3227"); x.fillStyle = g; x.fill(trunk); x.save(); x.clip(trunk);
    for (i = 0; i < 520; i++) { var a = 96 + r() * 96, b = 80 + r() * 150, l = 6 + r() * 20, e = Math.sin(b / 17 + a / 23) * 5; x.strokeStyle = r() < .55 ? "rgba(38,28,20," + (.12 + r() * .3) + ")" : "rgba(214,196,166," + (.08 + r() * .3) * (a < 150 ? 1 : .4) + ")"; x.lineWidth = .5 + r() * 1.5; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + e, b + l / 2, a + e * .3 + (a - 144) * .1, b + l); x.stroke(); }
    [[138, 186, 5, 11], [156, 204, 3.6, 8], [122, 212, 3, 7]].forEach(function (h) { oval(x, h[0], h[1], h[2], h[3], .2, "rgba(28,20,14,.75)"); oval(x, h[0] - 1.4, h[1], h[2] + 1.6, h[3] + 2, .2, null, "rgba(205,184,150,.35)", 1); }); x.restore();
    foliage(x, r, [[62, 98, 42, 29], [104, 62, 46, 34], [158, 46, 50, 34], [208, 72, 46, 33], [246, 106, 36, 26], [92, 112, 38, 23], [208, 114, 40, 23], [150, 80, 46, 27]], 7600, 3.1, LEAVES);
    if (!bald) for (i = 0; i < 90; i++) { var t = r() * 6.283, q = Math.sqrt(r()) * .95; a = 152 + Math.cos(t) * 118 * q; b = 84 + Math.sin(t) * 52 * q; fruit(x, a, b, 2.5, r() < .55, r() * .8 - .4); }
    return c;
  }
  function fruit(x, a, b, s, ripe, tilt) { oval(x, a, b, s, s * 1.28, tilt, ripe ? "#33203a" : "#7f8b34"); oval(x, a - s * .12, b - s * .15, s * .72, s * .98, tilt, ripe ? "#573a5c" : "#a3ae4e"); oval(x, a - s * .32, b - s * .5, s * .24, s * .36, .4, "rgba(255,255,245,.85)"); }
  function bigTree(k, bald) {
    if (plain) return oldTree(k, bald);
    var was = cur;
    var c = cv(300 * k, 230 * k), x = c.getContext("2d"), r = rnd(77), i; x.scale(k, k); x.lineJoin = x.lineCap = "round";
    var blobs = [[62, 100, 40, 30], [105, 62, 46, 36], [158, 48, 50, 36], [208, 74, 46, 34], [244, 108, 36, 27], [150, 92, 52, 32], [96, 116, 36, 24], [205, 118, 38, 24]];
    use("wood"); curve(x, "M112 222c12-12 14-28 10-46c-3-15-20-28-36-46l9-8c18 14 32 22 42 34c-4-22-6-44-1-72l12 1c-2 24 2 44 8 60c7-16 24-32 44-42l7 9c-22 14-38 34-42 56c-3 20 4 40 20 54c-14-5-22-4-32 1c-12-6-26-6-41-1z", C.b2, C.b6, 2);
    curve(x, "M126 218c10-16 12-34 7-52M146 219c-4-20-4-42 1-62c2 24 6 44 14 62M137 170c4 5 4 10 1 15M170 176c-5 8-7 16-6 26M120 160c4 3 8 8 10 14", null, C.b5, 2);
    hatch(x, r, 128, 150, 32, 62, 20, C.b5, 9, 1.6, .5);
    use("leaf"); blobs.forEach(function (b) { oval(x, b[0], b[1], b[2], b[3], 0, C.b3); });
    blobs.forEach(function (b) { for (i = 0; i < 80; i++) { var t = r() * 6.283, q = Math.sqrt(r()) * 1.1, u = b[0] + Math.cos(t) * b[2] * q, v = b[1] + Math.sin(t) * b[3] * q, up = v < b[1] - b[3] * .15 && r() < .8; oval(x, u, v, 5.4, 1.7, r() * 3 - 1.5, up ? (r() < .5 ? C.b1 : C.b2) : (r() < .5 ? C.b4 : C.b5)); } });
    for (i = 0; i < 80; i++) { var b = blobs[Math.floor(r() * 8)], t = r() * 6.283; oval(x, b[0] + Math.cos(t) * b[2] * 1.05, b[1] + Math.sin(t) * b[3] * 1.05, 5.4, 1.6, t + 1, r() < .5 ? C.b4 : C.b5); }
    if (!bald) for (i = 0; i < 64; i++) { b = blobs[Math.floor(r() * 8)]; t = r() * 6.283; var q = Math.sqrt(r()) * .95, u = b[0] + Math.cos(t) * b[2] * q, v = b[1] + Math.sin(t) * b[3] * q; oval(x, u, v, 2.9, 3.7, .2, r() < .7 ? C.olive : C.ripe); dot(x, u - .9, v - 1.2, .8, "rgba(255,255,235,.8)"); }
    use(was); return c;
  }

  sky = tint("sky", sky); cloud = tint("sky", cloud); hill = tint("land", hill); bush = tint("leaf", bush); person = tint("cloth", person); crate = tint("wood", crate); vehicle = tint("metal", vehicle); bottle = tint("cloth", bottle); vessel = tint("cloth", vessel); robot = tint("metal", robot); drone = tint("metal", drone);
  CAR.donkey = tint("wood", CAR.donkey); CAR.oxcart = tint("wood", CAR.oxcart);
  /* the real valley behind a panel, once it has been worked out */
  function valley(x, sx, sy, sw, sh, to) { var L = root.OlvLand, p = L && L.ready() && L.picture(); if (!p) return false; var k = p.width / 800; x.drawImage(p, sx * k, sy * k, sw * k, sh * k, 0, 0, W, to); return true; }
  /* a wall of cut granite and schist: every stone has its own colour, a lit edge and a shadow */
  function stones(x, r, a, b, w, h) {
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = "#6f5a44"; x.fillRect(a, b, w, h);
    for (var v = b - 4; v < b + h; ) { var t = 13 + r() * 12; for (var u = a - r() * 30; u < a + w; ) { var l = 20 + r() * 34, q = Math.floor(r() * 5), c = ["#c9b189", "#bba27b", "#d6c19b", "#ae9a7e", "#c4a672"][q], e = 2 + r() * 2; x.fillStyle = c; x.beginPath(); x.moveTo(u + e, v + 1); x.lineTo(u + l - e, v + r() * 2); x.lineTo(u + l - 1, v + e); x.lineTo(u + l - 1 - r() * 2, v + t - e); x.lineTo(u + l - e, v + t - 1.4); x.lineTo(u + e, v + t - 1 - r()); x.lineTo(u + 1, v + t - e); x.lineTo(u + 1, v + e); x.closePath(); x.fill(); ln(x, u + e, v + 1.6, u + l - e, v + 1.4, "rgba(255,244,214,.5)", 1.1); ln(x, u + e, v + t - 2, u + l - e, v + t - 2, "rgba(60,40,24,.35)", 1.4); for (var i = 0; i < 7; i++) oval(x, u + 3 + r() * (l - 6), v + 3 + r() * (t - 6), .6 + r() * 3, .5 + r() * 1.2, 0, i % 2 ? "rgba(80,58,36,.16)" : "rgba(255,246,222,.2)"); u += l; } v += t; }
    x.fillStyle = "rgba(255,240,206,.22)"; x.fillRect(a, b, w, h); x.restore();
  }
  /* earth near the eye: light, stones, dry grass */
  function soilTexture(x, r, y0) {
    var g = x.createLinearGradient(0, y0, 0, H), i; g.addColorStop(0, "#b99b62"); g.addColorStop(.4, "#c9a76c"); g.addColorStop(1, "#a07c4c"); x.fillStyle = g; x.beginPath(); x.moveTo(0, H); for (i = 0; i <= W; i += 8) x.lineTo(i, y0 + Math.sin(i / 60) * 3 + Math.sin(i / 23) * 1.5); x.lineTo(W, H); x.fill();
    for (i = 0; i < 2600; i++) { var v = y0 + 4 + Math.pow(r(), .8) * (H - y0), z = (v - y0) / (H - y0) + .3; oval(x, r() * W, v, (.6 + r() * 2.4) * z, (.4 + r() * .9) * z, 0, ["rgba(88,62,36,.28)", "rgba(246,226,178,.3)", "rgba(120,92,56,.3)", "rgba(136,140,78,.3)"][i % 4]); }
    for (i = 0; i < 46; i++) { v = y0 + 10 + r() * (H - y0 - 12); var a = r() * W, s = 1.2 + r() * 3; oval(x, a + 1, v + s * .5, s * 1.4, s * .6, 0, "rgba(50,34,20,.35)"); oval(x, a, v, s * 1.25, s * .8, 0, "#a2917c"); oval(x, a - s * .3, v - s * .25, s * .7, s * .38, 0, "#d6c8b0"); }
    for (i = 0; i < 420; i++) { a = r() * W; v = y0 + 2 + Math.pow(r(), 1.4) * (H - y0); z = 2 + (v - y0) * .09; ln(x, a, v, a + (r() - .5) * z, v - z * (.7 + r()), ["#8c8f4c", "#b9a85c", "#6e7a3e", "#d3bf7c"][i % 4], .7); }
  }
  /* light over a painted panel: sun from the upper left, darker corners, the grain of canvas */
  function light(x, id) {
    var g = x.createRadialGradient(110, 20, 20, 200, 150, 290), i, r = rnd(83); g.addColorStop(0, id === "mill" ? "rgba(255,226,160,.30)" : "rgba(255,240,196,.26)"); g.addColorStop(.5, "rgba(255,240,200,0)"); g.addColorStop(1, id === "mill" ? "rgba(38,22,12,.42)" : "rgba(52,34,30,.26)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (i = 0; i < 2400; i++) { x.fillStyle = i % 2 ? "rgba(255,248,226,.07)" : "rgba(48,32,22,.07)"; x.fillRect(r() * W, r() * H, 1 + r() * 2.4, .8 + r()); }
    if (id === "mill") { x.fillStyle = "rgba(255,232,170,.13)"; x.beginPath(); x.moveTo(150, 34); x.lineTo(190, 34); x.lineTo(330, H); x.lineTo(190, H); x.fill(); }
  }
  var paint = {
    grove: function (x, r, l) {
      use("land"); sky(x, r, 338); hill(x, 142, 14, 1, C.b1, C.b2); hatch(x, r, 0, 140, W, 40, 60, C.b2, 26, .1, .5);
      hill(x, 168, 10, 3.2, C.b0, C.b3); for (var i = 0; i < 4; i++) for (var j = 0; j < 11; j++) { var a = j * 40 + (i % 2) * 20 - 10; bush(x, a, hy(a, 176 + i * 9, 6, 3.2) + 8, .62 + i * .13, r); }
      use("town"); curve(x, "M290 158v-15h26v15zM286 143l17-10 17 10z", C.g, C.b5, 1.3); box(x, 299, 149, 7, 9, C.b4); use("land");
      if (valley(x, 40, 10, 600, 262, 226)) { }
      if (plain) { soilTexture(x, r, 222); return; }
      hill(x, 222, 5, .4, C.b0, C.b4); hatch(x, r, 0, 228, W, 66, 90, C.b2, 30, .05, .55); hatch(x, r, 0, 240, W, 50, 40, C.b3, 14, -.3, .4);
    },
    road: function (x, r, l) {
      use("land"); sky(x, r, 60); hill(x, 120, 20, 4.4, C.b1, C.b2); hatch(x, r, 0, 118, W, 50, 60, C.b2, 26, .2, .5); hill(x, 150, 9, 2, C.b0, C.b3); for (var i = 0; i < 15; i++) { var a = i * 28 + 4; bush(x, a, hy(a, 154, 9, 2) + 3, .55, r); }
      if (valley(x, 330, 40, 470, 220, 188) && plain) { x.fillStyle = "rgba(255,244,214,.16)"; x.fillRect(0, 0, W, 190); }
      if (l > 3) for (i = 0; i < 3; i++) { use("metal"); ln(x, 196 + i * 34, 128 + i * 3, 196 + i * 34, 82 + i * 3, C.b5, 2.2); }
      use("town"); curve(x, "M318 134v-24h16v24zM314 110l12-12 12 12zM322 98v-8h8v8zM326 90v-8M323 86h6M334 134v-16h22v16z", C.g, C.b5, 1.4); dot(x, 326, 116, 2.4, C.b4);
      /* railway on arches */
      use("stone"); box(x, -4, 160, W + 8, 7, C.b2, C.b5, 1.3); for (i = 0; i < 9; i++) curve(x, "M" + (i * 48 - 10) + " 196v-15a17 13 0 0 1 34 0v15h14v-29h-62", C.b1, C.b5, 1.2);
      use("water"); box(x, -4, 190, W + 8, 30, C.b1); hatch(x, r, -10, 193, W, 24, 60, C.b3, 30, 0, .5); hatch(x, r, -10, 193, W, 24, 24, C.g, 26, 0, .9);
      use("land"); curve(x, "M-5 218c60-6 130 4 200 0s150-4 210 0v90h-410z", C.b0, C.b4, 1.4); hatch(x, r, 0, 222, W, 14, 40, C.b3, 8, -1, .5);
      /* the road itself: earth, stones, tarmac, motorway, electric */
      use(l < 1 ? "wood" : l < 2 ? "stone" : "metal"); var pt = plain ? ["#d9b98a", "#cdbd9c", "#8d9094", "#7d8186", "#6f757c", "#4d565e", "#e3ecec"][l] : ["#e4e6e6", "#d5ddec", "#bccbe6", "#a9bce0", "#96aedb", "#5f7fc4", "#eef3fb"][l]; box(x, -4, 240, W + 8, 36, pt);
      if (l === 0) { hatch(x, r, -10, 244, W, 28, 60, C.b2, 40, 0, .6); [252, 268].forEach(function (y) { curve(x, "M-4 " + y + "q50 3 100 0t100 0t100 0t104 0", null, C.b3, 2.2); }); for (i = 0; i < 26; i++) oval(x, r() * W, 242 + r() * 32, 1.5 + r() * 2, 1.2, 0, C.b3); }
      if (l === 1) for (var j = 0; j < 5; j++) for (i = -1; i < 34; i++) oval(x, i * 12.4 + (j % 2) * 6, 244 + j * 7.2, 5.6, 3, 0, r() < .4 ? C.b1 : C.b0, C.b3, .9);
      if (l === 2) for (i = 0; i < 9; i++) box(x, i * 48 + 6, 257, 24, 2.6, C.g);
      if (l > 4) { box(x, -4, 257, W + 8, 2.6, C.gold2); for (i = 0; i < 14; i++) box(x, i * 30 + 4, 268, 13, 2, l > 5 ? C.b3 : C.gold2); } if (l > 2 && l < 5) { box(x, -4, 256, W + 8, 1.8, C.g); box(x, -4, 259.6, W + 8, 1.8, C.g); } if (l > 2) { box(x, -4, 230, W + 8, 5, C.b1, C.b5, 1.2); for (i = 0; i < 11; i++) ln(x, i * 40 + 8, 235, i * 40 + 8, 241, C.b5, 2); }
      ln(x, -4, 240, W + 4, 240, C.b5, 1.8); ln(x, -4, 276, W + 4, 276, C.b5, 1.8);
      if (l > 2) { ln(x, 246, 240, 246, 178, C.b5, 3); box(x, 214, 170, 64, 26, C.b4, C.b6, 1.8); box(x, 220, 178, 30, 3, C.g); box(x, 220, 185, 20, 3, C.g); poly(x, [258, 190, 265, 177, 272, 190], C.g); }
      if (l > 3) for (i = 0; i < 2; i++) { box(x, 24 + i * 34, 216, 11, 24, C.g, C.b6, 1.6); poly(x, [31 + i * 34, 219, 26 + i * 34, 228, 30 + i * 34, 228, 28 + i * 34, 236, 34 + i * 34, 226, 30 + i * 34, 226], C.gold); }
      use("land"); hatch(x, r, 0, 280, W, 18, 70, C.b3, 7, -1.2, .6); use("town");
      box(x, 372, 222, 12, 20, C.g, C.b5, 1.4); curve(x, "M372 222a6 6 0 0 1 12 0z", C.b4, C.b5, 1.2);
    },
    mill: function (x, r, l) {
      use("stone");
      x.fillStyle = C.g; x.fillRect(0, 0, W, H); var i, j;
      for (j = 0; j < 9; j++) for (i = -1; i < 10; i++) { var w = 46, a = i * w + (j % 2) * 23; box(x, a, j * 26, w, 26, r() < .3 ? C.b0 : r() < .5 ? "#eef0ee" : C.g, C.b1, 1); }
      if (plain) stones(x, r, 0, 0, W, 236); else hatch(x, r, 0, 0, W, 60, 60, C.b2, 40, 0, .28);
      curve(x, "M8 236v-128a42 46 0 0 1 84 0v128z", C.b1, C.b5, 2.4); use("sky"); curve(x, "M16 236v-126a34 38 0 0 1 68 0v126z", C.g, C.b4, 1.4); x.save(); x.beginPath(); x.rect(16, 74, 68, 160); x.clip(); use("land"); curve(x, "M10 160c20-14 40-16 80-4v90h-80z", C.b0, C.b3, 1.2); for (i = 0; i < 5; i++) bush(x, 20 + i * 15, 168 + (i % 2) * 8, .7, r); if (plain) { x.translate(6, 66); x.scale(.225, .78); valley(x, 250, 10, 330, 520, 220); } x.restore(); use("stone");
      curve(x, "M158 98v-40a22 24 0 0 1 44 0v40z", C.b1, C.b5, 1.8); ln(x, 180, 36, 180, 98, C.b5, 1.5); ln(x, 158, 68, 202, 68, C.b5, 1.5);
      box(x, 0, 0, W, 15, C.b3, C.b6, 1.6); for (i = 0; i < 7; i++) box(x, 20 + i * 60, 9, 15, 13, C.b4, C.b6, 1.4);
      box(x, 0, 236, W, 64, C.b0, C.b5, 2); for (j = 0; j < 3; j++) for (i = -1; i < 9; i++) { a = i * 52 + (j % 2) * 26; poly(x, [a, 236 + j * 21, a + 52, 236 + j * 21, a + 50 - 4, 257 + j * 21, a - 6, 257 + j * 21], r() < .4 ? C.b1 : null, C.b2, 1); }
      if (plain) { for (i = 0; i < 500; i++) oval(x, r() * W, 238 + r() * 60, 2 + r() * 9, .5 + r() * 1.6, 0, i % 2 ? "rgba(70,44,24,.10)" : "rgba(255,244,214,.13)"); var g = x.createLinearGradient(0, 226, 0, 256); g.addColorStop(0, "rgba(50,30,16,0)"); g.addColorStop(.35, "rgba(50,30,16,.38)"); g.addColorStop(1, "rgba(50,30,16,0)"); x.fillStyle = g; x.fillRect(0, 226, W, 30); }
    },
    market: function (x, r, l) {
      sky(x, r, 0); use("water"); box(x, 0, 96, W, 60, C.b1); hatch(x, r, -10, 100, W, 50, 60, C.b3, 34, 0, .4); hatch(x, r, -10, 100, W, 50, 30, C.g, 26, 0, .8); ln(x, 0, 96, W, 96, C.b3, 1.2); if (valley(x, 300, 0, 440, 260, 190) && plain) { x.fillStyle = "rgba(255,244,214,.14)"; x.fillRect(0, 0, W, 190); } use("town");
      function house(a, w, h, tile, door) {
        box(x, a, 222 - h, w, h, tile ? C.b1 : C.g, C.b5, 1.6); if (tile) for (var i = 0; i < w / 9; i++) for (var j = 0; j < h / 9; j++) if ((i + j) % 2) poly(x, [a + i * 9 + 4.5, 222 - h + j * 9, a + i * 9 + 9, 222 - h + j * 9 + 4.5, a + i * 9 + 4.5, 222 - h + j * 9 + 9, a + i * 9, 222 - h + j * 9 + 4.5], C.b2);
        poly(x, [a - 5, 222 - h, a + w + 5, 222 - h, a + w - 7, 206 - h, a + 7, 206 - h], C.b4, C.b6, 1.5); hatch(x, r, a + 6, 209 - h, w - 16, 10, 10, C.b6, 3, 2, .6);
        for (var q = 0; q < 2; q++) { box(x, a + w * (.2 + q * .42), 236 - h, w * .2, 20, C.b4, C.b6, 1.3); ln(x, a + w * (.3 + q * .42), 236 - h, a + w * (.3 + q * .42), 256 - h, C.g, 1.2); box(x, a + w * (.17 + q * .42), 255 - h, w * .26, 5, C.g, C.b6, 1); }
        if (plain) { var g = x.createLinearGradient(a, 0, a + w, 0); g.addColorStop(0, "rgba(255,246,220,.22)"); g.addColorStop(1, "rgba(70,40,30,.30)"); x.fillStyle = g; x.fillRect(a, 222 - h, w, h); g = x.createLinearGradient(0, 222 - h, 0, 240 - h); g.addColorStop(0, "rgba(50,28,20,.42)"); g.addColorStop(1, "rgba(50,28,20,0)"); x.fillStyle = g; x.fillRect(a, 222 - h, w, 18); for (q = 0; q < 60; q++) oval(x, a + r() * w, 222 - r() * r() * h, 1 + r() * 5, .6 + r() * 2.4, 0, q % 3 ? "rgba(110,86,60,.13)" : "rgba(255,255,245,.2)"); for (q = 0; q < w / 5; q++) ln(x, a - 2 + q * 5.2, 221 - h, a + 6 + q * (w - 14) / (w / 5), 207 - h, "rgba(70,24,14,.35)", 1); }
        if (door) curve(x, "M" + (a + w * .4) + " 222v-26a8 8 0 0 1 16 0v26z", C.b5, C.b6, 1.3);
      }
      house(-14, 66, 116, true, true); house(52, 58, 92, false, true); house(326, 88, 124, false, true); house(276, 50, 88, true, false);
      use("stone"); box(x, 0, 222, W, 80, C.b0, C.b5, 1.6);
      for (var j = 0; j < 5; j++) { x.beginPath(); for (var i = -10; i <= W + 10; i += 8) { var v = 236 + j * 15 + Math.sin(i / 24 + j) * 5; i < 0 ? x.moveTo(i, v) : x.lineTo(i, v); } x.strokeStyle = C.b2; x.lineWidth = 4 + j * .8; x.stroke(); }
      if (plain) { for (j = 0; j < 15; j++) for (i = 0; i < 74; i++) { var q = r(), a = i * 5.6 + (j % 2) * 2.8, b = 225 + j * 5.3; oval(x, a, b, 2.7, 2.1, 0, q < .5 ? "rgba(92,72,54,.34)" : "rgba(255,248,228,.36)"); oval(x, a - .5, b - .6, 1.5, .9, 0, "rgba(255,250,236,.35)"); } g = x.createLinearGradient(0, 220, 0, 246); g.addColorStop(0, "rgba(50,30,20,.45)"); g.addColorStop(1, "rgba(50,30,20,0)"); x.fillStyle = g; x.fillRect(0, 220, W, 26); }
    }
  };

  /* ---- one panel ---- */
  function Panel(canvas, id, still) {
    this.c = canvas; this.id = id; this.x = canvas.getContext("2d"); this.parts = []; this.shake = 0; this.t = 0; this.emit = 0; this.cars = []; this.pulse = 0; this.still = still; this.w = 0; this.floats = [];
  }
  var P = Panel.prototype;
  P.fit = function () {
    var b = this.c.getBoundingClientRect(), d = Math.min(2.5, root.devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d); if (!w || !h) return false;
    if (w === this.w && h === this.h) return true;
    this.w = this.c.width = w; this.h = this.c.height = h; this.k = Math.max(w / W, h / H); this.ox = (w - W * this.k) / 2; this.oy = h - H * this.k; if (this.oy < 0) this.oy *= .94; this.d = d;
    var k = this.k, c = this.base = cv(W * k, H * k), x = c.getContext("2d"); x.scale(k, k); x.lineJoin = x.lineCap = "round"; this.lv = this.kit || 0; paint[this.id](x, rnd(this.id.length * 911 + 7), this.lv);
    c = this.over = cv(W * k, H * k); x = c.getContext("2d"); x.scale(k, k); if (plain) light(x, this.id); else glaze(x, rnd(31), Math.max(.8, d / k));
    if (this.id === "grove") this.tree = bigTree(k);
    return true;
  };
  P.at = function (cx, cy) { var b = this.c.getBoundingClientRect(); return [((cx - b.left) * this.d - this.ox) / this.k, ((cy - b.top) * this.d - this.oy) / this.k]; };
  P.hit = function (px, py, leg) { this.leg = leg; this.shake = 1; this.pulse = 1; if (this.id === "grove") for (var i = 0; i < 4; i++) this.drop(px, py); };
  P.drop = function (a, b) {
    if (this.parts.length > 70) return; if (a == null) { a = 110 + Math.random() * 180; b = 60 + Math.random() * 90; }
    this.parts.push({ x: a + (Math.random() - .5) * 16, y: b, vx: (Math.random() - .5) * 40, vy: -30 * Math.random(), r: Math.random() * 6, c: Math.random() < .65 ? C.olive : C.ripe, f: 250 + Math.random() * 18 });
  };
  P.draw = function (g, dt) {
    var lv = g.s.kit[["grove", "road", "mill", "market"].indexOf(this.id)]; if (lv !== this.kit) { this.kit = lv; this.w = 0; } kit = lv;
    if (!this.fit()) return; this.t += dt; this.shake = Math.max(0, this.shake - dt * 3.2); this.pulse = Math.max(0, this.pulse - dt * 4);
    var x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#f8f4e9"; x.drawImage(this.base, this.ox, this.oy); x.setTransform(this.k, 0, 0, this.k, this.ox, this.oy); x.lineJoin = x.lineCap = "round";
    use({ grove: "land", road: "metal", mill: "stone", market: "town" }[this.id]); this[this.id](x, g, dt, this.t); this.crew(x, g); use("leaf"); this.weather(x, g, dt, this.t);
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(this.over, this.ox, this.oy);
    if (this.floats.length) {
      x.setTransform(this.k, 0, 0, this.k, this.ox, this.oy); var px = 15 * this.d / this.k; x.font = "700 " + px + "px 'Alegreya Sans', sans-serif"; x.textAlign = "center"; x.lineWidth = px * .28;
      for (var i = this.floats.length - 1; i >= 0; i--) { var f = this.floats[i]; f.t += dt; if (f.t > .9) { this.floats.splice(i, 1); continue; } var u = f.t / .9, y = f.y - px * (.6 + 2 * (1 - (1 - u) * (1 - u))); x.globalAlpha = u > .6 ? (1 - u) / .4 : 1; x.strokeStyle = C.g; x.strokeText(f.s, f.x, y); x.fillStyle = f.c || C.b6; x.fillText(f.s, f.x, y); }
      x.globalAlpha = 1;
    }
  };
  P.crew = function (x, g) { var k = ["grove", "road", "mill", "market"].indexOf(this.id), t = this.t, w = g.hands().filter(function (w) { return w.job === k && w.st !== "away"; }).slice(0, 5); w.forEach(function (w, i) { folk(x, [372, 344, 26, 54, 318][i], 296, 1, w.look, t + i * 1.3, w.st === "nap"); }); };
  P.say = function (s, a, b, c) { if (this.floats.length > 14) this.floats.shift(); this.floats.push({ s: s, x: Math.max(40, Math.min(360, a)), y: Math.max(70, b), t: 0, c: c }); };
  P.weather = function (x, g, dt, t) {
    if (this.id === "mill" || this.still) return; var s = g.season(), i, a, b;
    if (s === 0) for (i = 0; i < 7; i++) { a = (i * 61 + t * 22) % 430 - 15; b = (i * 47 + t * (13 + i)) % 240; oval(x, a, b, 4, 1.5, t * 1.5 + i, i % 2 ? C.b3 : C.b2); }
    if (s === 1) { x.globalAlpha = .5; for (i = 0; i < 26; i++) { a = (i * 53 + t * 40) % 440 - 20; b = (i * 71 + t * 330) % 310; ln(x, a, b, a - 3, b + 13, C.b3, 1.1); } x.globalAlpha = 1; }
    if (s === 2) for (i = 0; i < 10; i++) { a = (i * 43 + t * 12) % 420 - 10; b = (i * 67 + Math.sin(t + i) * 8 + t * 7) % 230; dot(x, a, b, 1.9, C.g, C.b2, .7); }
    if (s === 3 && this.id !== "market") { a = 200 + Math.sin(t * .25) * 170; for (i = 0; i < 3; i++) { var f = Math.sin(t * 6 + i) * 3; curve(x, "M" + (a + i * 18 - 6) + " " + (42 + i * 7 + f) + "q4 -4 6 0q3 -4 7 -1", null, C.b5, 1.3); } }
  };

  P.grove = function (x, g, dt, t) {
    var n = g.s.n, i, sh = Math.sin(t * 34) * this.shake * .028, full = g.s.nets / g.netCap;
    cloud(x, (t * 3 + 60) % 480 - 40, 40, .8); cloud(x, (t * 2 + 290) % 480 - 40, 72, .55);
    if (n.alqueva) { oval(x, 60, 178, 40, 5, 0, C.g, C.b4, 1.2); for (i = 0; i < Math.min(5, n.alqueva); i++) { var q = (t * 1.4 + i * .4) % 1; curve(x, "M" + (40 + i * 11) + " 190q" + (3 * q) + " " + (-9 * q) + " " + 7 * q + " 0", null, C.b4, 1); } }
    use("metal"); if (n.straddle) for (i = 0; i < Math.min(3, Math.ceil(n.straddle / 15)); i++) { var a = (t * 9 + i * 150) % 460 - 30; x.save(); x.translate(a, 204 + i * 4); x.scale(.8, .8); box(x, -12, -26, 24, 12, C.b2, C.b6, 1.4); box(x, -12, -14, 5, 13, C.b4, C.b6, 1.2); box(x, 7, -14, 5, 13, C.b4, C.b6, 1.2); box(x, -5, -35, 11, 9, C.g, C.b6, 1.2); wheel(x, -9, 0, 3.6, t * 3, 4); wheel(x, 9, 0, 3.6, t * 3, 4); x.restore(); }
    /* the state of the land: more trees with every plot, flowers on rich soil, cracks in dead soil */
    var L = g.landInfo(), R = rnd(17); use("leaf"); for (i = 0; i < Math.min(11, L.n - 1); i++) bush(x, i % 2 ? 395 - i * 9 : 8 + i * 9, 232 + (i * 5) % 11, 1.25, R); use("land");
    if (L.soil < .6) { x.globalAlpha = Math.min(.75, (.6 - L.soil) * 2); box(x, 0, 226, W, 80, plain ? "#cdbfa3" : "#e4dfd2"); for (i = 0; i < 9; i++) { a = 10 + i * 44; var bb = 234 + R() * 44; poly(x, [a, bb, a + 10, bb + 5, a + 8, bb + 12, a + 22, bb + 18], null, C.b6, 1.2, true); } x.globalAlpha = 1; }
    if (L.soil > 1.05) for (i = 0; i < Math.min(60, (L.soil - 1) * 120); i++) { a = R() * W; bb = 228 + R() * 66; dot(x, a, bb, 2, "#fff", C.b3, .6); dot(x, a, bb, .8, C.gold); }
    /* net: cloth at first, then black plastic */
    if (kit > 3) { for (i = 0; i < 4; i++) { var sx = [28, 122, 300, 380][i]; use("metal"); ln(x, sx, 244, sx, 222, C.b5, 2); box(x, sx - 5, 215, 10, 7, C.g, C.b6, 1.2); if (Math.floor(t * 2 + i) % 4 === 0) dot(x, sx, 211, 2.6, C.gold); } use("land"); }
    curve(x, "M70 262c30-20 230-22 268-2c18 10-4 22-40 26c-60 7-150 7-200 1c-40-5-46-15-28-25z", kit ? "rgba(24,26,34,.34)" : plain ? "rgba(247,236,205,.85)" : "rgba(48,84,166,.20)", C.b4, 1.5);
    x.save(); x.globalAlpha = .35; for (i = 0; i < 9; i++) ln(x, 82 + i * 30, 252 + Math.abs(4 - i) * 1.4, 66 + i * 34, 284 - Math.abs(4 - i) * 2, C.b4, .9); for (i = 0; i < 3; i++) curve(x, "M" + (70 - i * 2) + " " + (262 + i * 8) + "q130 " + (-14 + i * 6) + " " + (268 + i * 2) + " 0", null, C.b4, .9); x.restore();
    if (n.tower) { use("metal"); box(x, 352, 62, 40, 150, C.b1, C.b6, 1.8); for (i = 0; i < 6; i++) { box(x, 349, 82 + i * 22, 46, 4, C.b4, C.b6, 1.1); bush(x, 362, 82 + i * 22, .85, rnd(i + 2)); bush(x, 382, 82 + i * 22, .85, rnd(i + 9)); } box(x, 368, 74 + (Math.sin(t * .5) + 1) * 55, 8, 12, C.gold2, C.b6, 1.2); }
    use("land"); if (n.ancient) { x.globalAlpha = .5; dot(x, 200, 118, 104 + Math.sin(t) * 3, null, C.gold, 1.6); x.globalAlpha = 1; }
    if (plain) { x.save(); x.globalAlpha = .3; oval(x, 224, 266, 150, 17, 0, "#2c2016"); x.restore(); }
    x.save(); x.translate(204, 262); x.rotate(sh); x.drawImage(this.tree, -152, -226, 300, 230); x.restore();
    heap(x, 205, 278, 190, 34, 21, full);
    if (kit === 1) for (i = 0; i < 5; i++) { var bx = [84, 104, 262, 306, 326][i], bz = 286 + (i % 2) * 5; poly(x, [bx - 9, bz - 13, bx + 9, bz - 13, bx + 6.5, bz, bx - 6.5, bz], "#23252b", "#0e0f13", 1.3); oval(x, bx, bz - 13, 9, 3, 0, C.olive, "#0e0f13", 1.2); curve(x, "M" + (bx - 9) + " " + (bz - 13) + "q9 -12 18 0", null, "#8b8f99", 1.2); }
    if (kit === 2) for (i = 0; i < 7; i++) crate(x, 84 + (i % 4) * 17 + (i > 3 ? 8 : 0), 292 - (i > 3 ? 9 : 0), 1, i > 2);
    if (n.robots || kit > 4) for (i = 0; i < Math.min(4, 1 + Math.ceil((n.robots || 0) / 12)); i++) robot(x, [150, 258, 32, 338][i] + Math.sin(t * .4 + i * 2) * 12, [292, 288, 236, 240][i], i > 1 ? .8 : 1, t + i * 1.7);
    if (kit > 2) for (i = 0; i < 2; i++) { bx = 92 + i * 46; use("metal"); box(x, bx - 20, 270, 40, 22, C.b2, C.b6, 1.7); for (var j = 0; j < 4; j++) ln(x, bx - 12 + j * 8, 273, bx - 12 + j * 8, 289, C.b5, 1.4); heap(x, bx, 270, 34, 9, 40 + i, .9); use("land"); }
    if (kit > 3) { var dx = 200 + Math.sin(t * .5) * 130, dy = 36 + Math.sin(t * 1.1) * 7; use("metal"); ln(x, dx - 15, dy, dx + 15, dy, C.b6, 2.2); box(x, dx - 6, dy - 2, 12, 8, C.b4, C.b6, 1.3); [-15, 15].forEach(function (q) { oval(x, dx + q, dy - 3, 10 * Math.abs(Math.cos(t * 30)) + 2, 1.6, 0, C.b2, C.b6, .8); }); dot(x, dx, dy + 8, 2.2, C.gold); use("land"); }
    var np = Math.min(4, Math.ceil((n.picker || 0) / 6)), nb = Math.min(3, Math.ceil((n.pole || 0) / 10)), nn = Math.min(2, Math.ceil((n.nets || 0) / 25)), nr = Math.min(2, Math.ceil((n.rake || 0) / 25));
    for (i = 0; i < np; i++) person(x, 62 - i * 17 + (i % 2) * 4, 264 + (i * 7) % 18, .95, 0, .25 + Math.sin(t * 3 + i * 2) * .35, 0, "basket");
    for (i = 0; i < nb; i++) person(x, 292 + i * 26, 262 + (i * 9) % 20, .98, 1, -2.3 + Math.max(0, Math.sin(t * 5 + i * 1.7)) * .4, 0, "pole");
    for (i = 0; i < nr; i++) person(x, 118 + i * 150, 252, .9, 1, -1.35 + Math.sin(t * 22 + i) * .05, 0, "pole");
    for (i = 0; i < nn; i++) person(x, 96 + i * 210, 290, .95, i, .5 + Math.sin(t * 2 + i) * .2, 0);
    use("metal"); if (n.shaker) { x.save(); x.translate(352 + Math.sin(t * 30) * .8, 294); x.scale(.95, .95); curve(x, "M-6 -14h26l4-12h16v18h-46z", C.b4, C.b6, 1.5); curve(x, "M24 -26v-14h14v14", C.g, C.b6, 1.4); ln(x, -6, -16, -96, -30, C.b6, 4); ln(x, -6, -16, -96, -30, C.b2, 2); wheel(x, 2, -6, 6, 0, 5); wheel(x, 32, -9, 9, 0, 6); x.restore(); }
    if (kit > 5) { curve(x, "M12 292a188 262 0 0 1 376 0", "rgba(190,225,235,.13)", plain ? "#7fb0bd" : C.b3, 3); [[70, 200], [128, 244], [200, 262]].forEach(function (q) { x.beginPath(); x.ellipse(200, 292, 200 - q[0], q[1], 0, Math.PI, 6.2832); x.strokeStyle = "rgba(95,140,180,.35)"; x.lineWidth = 1.3; x.stroke(); }); curve(x, "M60 176q22 -70 74 -104", null, "rgba(255,255,255,.75)", 5); }
    /* falling olives */
    var want = this.still ? 0 : Math.min(9, Math.log10(1 + g.flow[0]) * 2.4); this.emit += want * dt; while (this.emit > 1) { this.emit--; this.drop(); }
    for (i = this.parts.length - 1; i >= 0; i--) { var p = this.parts[i]; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > p.f) { this.parts.splice(i, 1); continue; } oval(x, p.x, p.y, 3, 3.8, p.r + p.y * .03, p.c, C.b6, .7); }
  };

  P.road = function (x, g, dt, t) {
    var n = g.s.n, i, m = this;
    cloud(x, (t * 3 + 200) % 480 - 40, 46, .8);
    if (kit > 3) for (i = 0; i < 3; i++) for (var bl = 0; bl < 3; bl++) { var an = t * 1.3 + i + bl * 2.094; ln(x, 196 + i * 34, 82 + i * 3, 196 + i * 34 + Math.cos(an) * 19, 82 + i * 3 + Math.sin(an) * 19, C.b5, 2.4); }
    if (n.airship) for (i = 0; i < Math.min(3, Math.ceil(n.airship / 10)); i++) { x.save(); x.translate((t * 11 + i * 170) % 520 - 60, 52 + i * 26 + Math.sin(t * .8 + i) * 4); x.scale(1 - i * .2, 1 - i * .2); oval(x, 0, 0, 36, 15, 0, C.olive, C.b6, 1.6); curve(x, "M-33 -2l-13-8v18zM-30 0q30-9 64 0", C.olive2, C.b6, 1.2); oval(x, -4, -7, 18, 3, 0, "rgba(255,255,235,.4)"); box(x, -10, 16, 22, 7, C.g, C.b6, 1.3); x.restore(); }
    if (n.train) { var a = (t * 46) % 760 - 60, nw = 4 + Math.min(4, Math.floor(n.train / 12)); for (i = 1; i <= nw; i++) { heap(x, a - i * 27, 150, 20, 6, i, .5); box(x, a - i * 27 - 11, 148, 22, 9, C.b4, C.b6, 1.2); dot(x, a - i * 27 - 6, 159, 2.2, C.b6); dot(x, a - i * 27 + 6, 159, 2.2, C.b6); } curve(x, "M" + (a - 13) + " 157v-17h10v5h13v-6h4v6l3 3v9z", C.b5, C.b6, 1.2); for (i = 0; i < 3; i++) dot(x, a + 7 - i * 9 - (t * 5 % 1) * 6, 134 - i * 5, 3 + i * 1.5, "rgba(150,174,219,.6)"); }
    if (n.tube) { use("metal"); box(x, -4, 199, W + 8, 15, "rgba(215,235,245,.72)", C.b6, 1.6); ln(x, 0, 202.5, W, 202.5, "rgba(255,255,255,.95)", 2.4); for (i = 0; i < 6; i++) box(x, i * 76 + 8, 197, 5, 19, C.b4, C.b6, 1); for (i = 0; i < Math.min(4, 1 + Math.floor(n.tube / 10)); i++) { a = (t * 330 + i * 230) % 900 - 60; curve(x, "M" + (a - 26) + " 202h38q12 0 14 5q-2 5 -14 5h-38z", C.olive, C.b6, 1.2); } }
    if (n.cargo) for (i = 0; i < Math.min(4, 1 + Math.floor(n.cargo / 10)); i++) drone(x, (t * 34 + i * 121) % 500 - 50, 92 + (i % 2) * 34 + Math.sin(t * 1.4 + i) * 5, .95, t + i, true);
    use("water"); if (n.rabelo) for (i = 0; i < Math.min(2, Math.ceil(n.rabelo / 15)); i++) { x.save(); x.translate(440 - (t * 13 + i * 210) % 520, 212 + i * 4 + Math.sin(t * 2 + i) * 1.2); curve(x, "M-28 -7c6 8 44 8 56-3l-5 9c-10 4-34 4-44 1z", C.b5, C.b6, 1.4); ln(x, 0, -4, 0, -42, C.b6, 1.8); curve(x, "M-15 -40h28c4 9 3 18-2 25h-24c4-8 4-16-2-25z", C.g, C.b5, 1.4); dot(x, -1, -27, 4, C.olive); [-14, -8, 8, 14].forEach(function (p) { oval(x, p, -8, 3.4, 2.7, 0, C.b2, C.b6, 1); }); x.restore(); }
    use("metal");
    /* the road: one car per kind owned, more when there are many; a tap adds one */
    var kinds = ["donkey", "oxcart", "tractor", "pickup", "lorry"], sp = { donkey: 24, oxcart: 19, tractor: 34, pickup: 62, lorry: 52 }, want = [];
    kinds.forEach(function (k) { var q = Math.min(2, Math.ceil((n[k] || 0) / 20)); for (var j = 0; j < q; j++) want.push(k + j); });
    if (want.length > 7) want = want.slice(-7);
    want.forEach(function (w, q) { if (!m.cars.some(function (c) { return c.w === w; })) m.cars.push({ w: w, k: w.slice(0, -1), x: m.t < .5 ? 420 - q * 74 : -80 - q * 74, lane: q % 2, t: q }); });
    if (!want.length && !this.cars.length) this.cars.push({ w: "tap", k: "donkey", x: 90, lane: 1, t: 0, wait: true });
    if (this.cars.length > want.length) this.cars = this.cars.filter(function (c) { return want.indexOf(c.w) >= 0 || (c.w === "tap" && !want.length); });
    this.cars.sort(function (a, b) { return a.lane - b.lane; });
    this.cars.forEach(function (c) { var v = c.wait ? (m.shake > 0 ? 90 : 0) : sp[c.k] * (1 + m.pulse * 1.5); c.x += v * dt; if (v) c.t += dt * (v / 24) * .55; if (c.x > 480) c.x = -80 - Math.random() * 60; vehicle(x, c.k, c.x, (c.lane ? 274 : 256) - (kit > 5 ? 7 + Math.sin(t * 3 + c.x / 40) * 1.4 : 0), c.lane ? 1 : .86, c.t); if (kit > 5) { x.globalAlpha = .55; oval(x, c.x, (c.lane ? 274 : 256) + 2, 30, 2.6, 0, C.gold2); x.globalAlpha = 1; } });
    /* the oil goes the other way, from the mill to the shops */
    if (g.flow[3] > 0) { this.van = (this.van === undefined ? 300 : this.van - dt * 44); if (this.van < 60) this.van = 470; x.save(); x.translate(this.van, 252); x.scale(-.8, .8); CAR.pickup(x, -t * 3); for (i = 0; i < 4; i++) vessel(x, -23 + i * 8, -16, .62, g.s.kit[3]); x.restore(); }
    this.climb(x, g, dt, t);
  };

  /* the climb at the left of the road: terraces up to the place where the tractor waits */
  var ST = 6, SW = 21, SH = 10.5;
  function slope(x, r) { /* steps of schist with a flat of earth on each */
    for (var k = ST; k >= 0; k--) { var a = k * SW - 4, y = 296 - k * SH; use("stone"); if (plain) stones(x, r, a, y, SW + 5, 304 - y); else box(x, a, y, SW + 5, 304 - y, C.b2, C.b5, 1.2); if (!plain) for (var j = 0; j < 5; j++) ln(x, a, y + 5 + j * 6, a + SW, y + 5 + j * 6, C.b3, .8); use("land"); box(x, a - 1, y - 2.5, SW + 6, 5, plain ? "#a58a52" : C.b1, plain ? "#6e5836" : C.b5, 1); hatch(x, r, a, y - 3, SW, 2, 5, plain ? "#7f8a45" : C.b3, 4, -1.6, .8); }
    var e = (ST + 1) * SW; use("stone"); if (plain) { var g = x.createLinearGradient(e - 4, 0, e + 26, 0); g.addColorStop(0, "rgba(46,30,18,.5)"); g.addColorStop(1, "rgba(46,30,18,0)"); x.fillStyle = g; x.fillRect(e, 236, 30, 64); }
  }
  function onSlope(u) { return [u * (ST + 1) * SW, 296 - u * (ST + .5) * SH]; }
  P.climb = function (x, g, dt, t) {
    var l = g.s.hill, m = this, i, u, q; if (!this.steps || this.stepK !== this.k || this.stepP !== plain) { this.stepK = this.k; this.stepP = plain; var c = this.steps = cv(170 * this.k, 90 * this.k), z = c.getContext("2d"); z.scale(this.k, this.k); z.translate(0, -215); slope(z, rnd(12)); }
    /* the trailer that is being filled */
    use("metal"); var part = Math.min(1, g.s.lot / g.lotCap); x.save(); x.translate(192, 267); x.scale(.92, .92); CAR.tractor(x, 0); x.restore(); if (part > .5) heap(x, 172, 246, 30, 9, 3, part);
    x.drawImage(this.steps, 0, 215, 170, 90); this.up = (this.up || 0) + dt * ((g.rate[1] > 0 && g.s.nets > 0 ? .1 + l * .014 : 0) + m.pulse * (this.leg ? 0 : .5)); var n = [3, 2, 1, 2, 3, 3, 4][l];
    if (l === 2) { q = onSlope(.02); u = onSlope(1); ln(x, q[0], q[1] - 6, u[0], u[1] - 6, C.b6, 1.6); dot(x, u[0], u[1] - 8, 7, C.b2, C.b6, 1.6); ln(x, u[0], u[1] - 8, u[0] + Math.cos(this.up * 40) * 6, u[1] - 8 + Math.sin(this.up * 40) * 6, C.b6, 1.4); }
    if (l === 3) { q = onSlope(0); u = onSlope(1); ln(x, q[0], q[1] - 8, u[0] + 4, u[1] - 8, C.b6, 3.4); ln(x, q[0], q[1] - 8.6, u[0] + 4, u[1] - 8.6, C.b2, 1.4); for (i = 0; i < 7; i++) { q = onSlope(i / 6.4); ln(x, q[0], q[1] - 8, q[0], q[1] + 3, C.b6, 1.8); } }
    if (l === 4) { [0.06, .97].forEach(function (v) { q = onSlope(v); ln(x, q[0], q[1], q[0], q[1] - 56, C.b6, 3); }); q = onSlope(.06); u = onSlope(.97); curve(x, "M" + q[0] + " " + (q[1] - 55) + "Q" + (q[0] + u[0]) / 2 + " " + ((q[1] + u[1]) / 2 - 47) + " " + u[0] + " " + (u[1] - 55), null, C.b6, 1.4); }
    for (i = 0; i < n; i++) {
      u = (this.up + i / n) % 1; q = onSlope(u); var a = q[0], b = 296 - Math.min(ST, Math.floor(u * (ST + 1))) * SH - 2;
      if (l === 0) person(x, a, b, .78, i % 2, -.9, (this.up + i) * 60, "basket");
      else if (l === 1) { if (i) person(x, a, b, .78, 1, .2, this.up * 60, 0); else { x.save(); x.translate(a, b); x.rotate(-.3); x.scale(.62, .62); CAR.donkey(x, this.up * 14); x.restore(); } }
      else if (l === 2 || l === 3) { x.save(); x.translate(a, q[1] - (l === 3 ? 10 : 3)); x.rotate(-.46); if (l === 3 && !i) { box(x, 8, -9, 10, 9, C.b3, C.b6, 1.2); } crate(x, -4, 0, .95, true); crate(x, -20, 0, .95, true); x.restore(); }
      else if (l === 4) { b = q[1] - 51 + Math.sin(u * 3.14) * 5; ln(x, a, b, a, b + 12, C.b6, 1.2); crate(x, a - 1, b + 22, .95, true); }
      else if (l === 5) { robot(x, a, b, .72, t + i); }
      else { b = q[1] - 14 + Math.sin(t * 2.4 + i * 2) * 3; oval(x, a, b + 6, 12, 3, 0, "rgba(241,201,87,.65)"); crate(x, a, b, .95, true); }
    }
    g.hands().filter(function (w) { return w.job === 4 && w.st !== "away"; }).slice(0, 3).forEach(function (w, i) { u = w.st ? .5 : (m.up * .8 + .17 + i * .31) % 1; folk(x, u * (ST + 1) * SW, 296 - Math.min(ST, Math.floor(u * (ST + 1))) * SH - 2, .82, w.look, t + i, w.st === "nap"); });
  };

  P.mill = function (x, g, dt, t) {
    var n = g.s.n, i, on = g.flow[2] > 0 || this.shake > 0, full = g.s.yard / g.yardCap, tank = Math.min(1, g.s.oil / g.tankCap);
    this.spin = (this.spin || 0) + dt * (g.flow[2] > 0 ? 1.1 : 0) + dt * this.shake * 5; var s = this.spin;
    heap(x, 50, 252, 86, 52, 33, full); if (full > .02) curve(x, "M12 254h76", null, C.b5, 1.6);
    use("metal"); if (kit < 2) [70, 210].forEach(function (q, i) { var a = q + 40; ln(x, a, 20, a, 40, C.b5, 1.4); box(x, a - 5, 40, 10, 13, C.g, C.b6, 1.3); oval(x, a, 47 + Math.sin(t * 9 + i) * .5, 2.2, 4, 0, C.gold); x.globalAlpha = .16; dot(x, a, 47, 22 + Math.sin(t * 7 + i), C.gold2); x.globalAlpha = 1; });
    else [60, 130, 215, 290].forEach(function (a) { ln(x, a, 20, a, 32, C.b6, 1.3); dot(x, a, 36, 4.6, C.gold2, C.b6, 1.2); x.globalAlpha = .13; dot(x, a, 38, 24, C.gold2); x.globalAlpha = 1; });
    if (kit === 1) { var jx = Math.sin(t * 38) * .8; ln(x, 118, 214, 158, 178, C.b6, 2.2); ln(x, 112, 206, 156, 170, C.b6, 2.2); box(x, 96 + jx, 206, 26, 30, C.b4, C.b6, 1.8); dot(x, 109 + jx, 218, 8, C.b1, C.b6, 1.6); ln(x, 109 + jx, 218, 109 + jx + Math.cos(t * 12) * 7, 218 + Math.sin(t * 12) * 7, C.b6, 1.8); for (i = 0; i < 3; i++) { x.globalAlpha = .4 - i * .1; dot(x, 100 - i * 4, 196 - i * 11 - (t * 14 % 11), 4 + i * 2, C.b2); } x.globalAlpha = 1; }
    if (kit > 2) for (i = 0; i < 2; i++) { box(x, 100 + i * 25, 120, 21, 66, "#e4e8ea", C.b6, 1.7); curve(x, "M" + (100 + i * 25) + " 120q10.5 -13 21 0", "#f4f6f6", C.b6, 1.6); box(x, 103.5 + i * 25, 126, 3.6, 54, "#fff"); poly(x, [100 + i * 25, 186, 121 + i * 25, 186, 110.5 + i * 25, 198], "#c7ced4", C.b6, 1.5); }
    if (kit > 3) { box(x, 208, 104, 74, 32, C.b6, C.b5, 2.4); x.beginPath(); for (i = 0; i < 24; i++) { a = 213 + i * 2.8; b = 120 - Math.sin(i * .5 + t * 2) * 6 - Math.sin(i * .23 + t) * 4; i ? x.lineTo(a, b) : x.moveTo(a, b); } x.strokeStyle = C.gold2; x.lineWidth = 2; x.stroke(); }
    use("metal"); var a, b; if (n.cathedral) { curve(x, "M216 98v-34a24 28 0 0 1 48 0v34z", C.gold2, C.b5, 1.8); for (i = 0; i < 8; i++) ln(x, 240, 64, 240 + Math.cos(i * .785 + t * .1) * 20, 64 + Math.sin(i * .785 + t * .1) * 20, C.b5, 1.2); dot(x, 240, 64, 21, null, C.b5, 1.4); }
    use("wood"); if (n.beam) { ln(x, 104, 92, 296, 74 + Math.sin(s * .7) * 5, C.b6, 12); ln(x, 104, 92, 296, 74 + Math.sin(s * .7) * 5, C.b3, 9); ln(x, 116, 92, 116, 236, C.b6, 6); ln(x, 116, 92, 116, 236, C.b2, 3.6); }
    use("metal"); if (n.decanter) for (i = 0; i < Math.min(2, Math.ceil(n.decanter / 15)); i++) { x.save(); x.translate(336 + Math.sin(t * 40 + i) * .5, 56 + i * 27); ln(x, -30, 11, 32, 11, C.b5, 2.5); curve(x, "M-24 -9h40l14 9-14 9h-40z", C.b0, C.b6, 1.5); ln(x, -16 + (s * 30 % 26), -8, -20 + (s * 30 % 26), 8, C.b3, 2); x.restore(); }
    if (n.hydraulic) { box(x, 226, 146, 5, 92, C.b4, C.b6, 1.3); box(x, 262, 146, 5, 92, C.b4, C.b6, 1.3); box(x, 220, 138, 53, 10, C.b3, C.b6, 1.5); var py = 160 + Math.max(0, Math.sin(s * .8)) * 14; box(x, 242, 148, 9, py - 148, C.b2, C.b6, 1.2); for (i = 0; i < 6; i++) oval(x, 246, py + 6 + i * (232 - py - 6) / 6, 14, 3.4, 0, i % 2 ? C.b1 : C.g, C.b6, 1.2); }
    if (n.malaxer) { curve(x, "M214 214h66v12a33 14 0 0 1-66 0z", C.b2, C.b6, 1.5); for (i = 0; i < 4; i++) ln(x, 224 + i * 16, 214, 224 + i * 16 + Math.sin(s * 2 + i) * 6, 226, C.b5, 2.2); oval(x, 247, 214, 32, 3.5, 0, C.olive2, C.b6, 1.2); }
    use("stone");
    /* millstones */
    oval(x, 160, 246, 58, 15, 0, C.b2, C.b6, 2); oval(x, 160, 240, 58, 15, 0, C.b1, C.b6, 2); oval(x, 160, 240, 49, 11.5, 0, g.s.yard > 0 || on ? C.olive2 : C.b0, C.b5, 1.2);
    for (i = 0; i < 12; i++) { var q = s + i * .9; oval(x, 160 + Math.cos(q) * 38, 240 + Math.sin(q) * 8, 3, 2, q, C.olive); }
    var two = [s, s + 3.14159].sort(function (a, b) { return Math.sin(a) - Math.sin(b); }); ln(x, 160, 240, 160, 156, C.b6, 6); ln(x, 160, 240, 160, 156, C.b2, 3.2);
    two.forEach(function (q) { var cx = 160 + Math.cos(q) * 27, cy = 219 + Math.sin(q) * 6, wd = 8 + Math.abs(Math.sin(q)) * 13; if (Math.sin(q) > 0) ln(x, 160, 214, cx, cy, C.b6, 3); oval(x, cx + Math.cos(q) * 6, cy, wd, 23, 0, C.b3, C.b6, 1.8); oval(x, cx, cy, wd, 23, 0, C.b0, C.b6, 1.8); oval(x, cx, cy, wd * .3, 6, 0, C.b4); for (var j = 0; j < 5; j++) { var z = s * 2 + j * 1.256; ln(x, cx + Math.cos(z) * wd * .4, cy + Math.sin(z) * 10, cx + Math.cos(z) * wd * .85, cy + Math.sin(z) * 20, C.b2, 1.3); } if (Math.sin(q) <= 0) ln(x, 160, 214, cx, cy, C.b6, 3); });
    if (!n.stones) person(x, 104, 262, 1.05, 1, .1 + Math.sin(t * 9) * this.shake * .8, 0); if (n.coop) for (i = 0; i < Math.min(3, Math.ceil(n.coop / 12)); i++) person(x, 28 + i * 24, 288, 1, i % 2, .9, 0, "basket");
    use("metal");
    /* tank of oil */
    curve(x, "M300 128h72v104c0 8-72 8-72 0z", "rgba(255,255,255,.75)", C.b6, 2.2); var y = 230 - tank * 94;
    if (tank > .004) { x.save(); x.beginPath(); x.rect(302, 126, 68, 110); x.clip(); x.beginPath(); x.moveTo(302, 240); for (i = 0; i <= 68; i += 4) x.lineTo(302 + i, y + Math.sin(i / 9 + t * 2.4) * 1.6); x.lineTo(370, 240); x.closePath(); x.fillStyle = C.gold; x.fill(); x.fillStyle = "rgba(255,240,170,.55)"; x.fillRect(308, y + 4, 7, 236 - y); x.restore(); }
    oval(x, 336, 128, 36, 7, 0, C.b1, C.b6, 2); [152, 186, 218].forEach(function (v) { curve(x, "M300 " + v + "q36 8 72 0", null, "rgba(27,54,126,.45)", 1.6); });
    curve(x, "M276 196h16v-88h20v14", null, C.b6, 6); curve(x, "M276 196h16v-88h20v14", null, C.b2, 3); if (on && (g.s.yard > 0 || g.flow[2] > .001)) { ln(x, 312, 122, 312 + Math.sin(t * 9) * .7, Math.max(y, 132), C.gold, 3.4); }
    use(plain ? "wood" : "");
    if (kit > 4 || n.sonic) for (i = 0; i < 4; i++) { var wv = (t * .7 + i / 4) % 1; x.globalAlpha = (1 - wv) * .7; dot(x, 160, 214, 12 + wv * 62, null, C.gold, 2.4); x.globalAlpha = 1; }
    if (n.sonic) [92, 226].forEach(function (q, i) { poly(x, [q - 7, 232, q + 7, 232, q + (i ? -4 : 10), 206, q + (i ? -10 : 4), 206], C.b4, C.b6, 1.5); oval(x, q + (i ? -7 : 7), 206, 5, 9, i ? .3 : -.3, C.gold2, C.b6, 1.3); });
    if (n.mind) { curve(x, "M22 158h40v-24a20 22 0 0 0 -40 0z", "rgba(214,236,240,.85)", C.b6, 1.8); box(x, 18, 158, 48, 9, C.b4, C.b6, 1.5); b = Math.sin(t * 2.2); oval(x, 42, 138, 10.5 + b * .6, 12.5 + b * .6, .15, C.olive, C.b6, 1.4); curve(x, "M36 130q6 4 1 8t3 8M46 128q-4 5 1 9t-2 9", null, C.olive2, 1.5); for (i = 0; i < 3; i++) if (Math.sin(t * 5 + i * 2) > .3) dot(x, 30 + i * 12, 162.5, 1.8, C.gold2); }
    if (kit > 5) { x.save(); x.translate(180, 78 + Math.sin(t * 1.5) * 3); x.globalAlpha = .8; poly(x, [-7, 34, 7, 34, 24, -14, -24, -14], "rgba(241,201,87,.28)"); a = Math.cos(t * 1.2); oval(x, 0, 0, 5 + 10 * Math.abs(a), 19, 0, "rgba(221,163,31,.35)", C.gold, 2); oval(x, 0, 0, 15, 19, 0, null, C.gold, 1.5); [-9, 0, 9].forEach(function (y) { oval(x, 0, y, 15 * Math.sqrt(1 - y * y / 361), 3, 0, null, C.gold2, 1.1); }); x.restore(); }
    use(plain ? "wood" : "");
    /* the cat */
    x.save(); x.translate(346, 282); var br = Math.sin(t * 1.6) * .8, up = this.cat > 0; if (up) this.cat -= dt;
    curve(x, "M-22 0c-4-12 6-" + (17 + br) + " 20-" + (16 + br) + "c12 0 20 6 18 16z", C.b5, C.b6, 1.4); curve(x, "M16 0c10 0 14-6 " + (11 + Math.sin(t * 2) * 2) + "-12", null, C.b5, 4.5);
    var hy2 = up ? -17 : -9; dot(x, -18, hy2, 7.5, C.b5, C.b6, 1.2); poly(x, [-25, hy2 - 4, -24, hy2 - 13, -18, hy2 - 7], C.b5, C.b6, 1); poly(x, [-17, hy2 - 7, -12, hy2 - 13, -11, hy2 - 4], C.b5, C.b6, 1);
    if (up) { dot(x, -21, hy2, 1.4, C.gold2); dot(x, -15, hy2, 1.4, C.gold2); } else { ln(x, -23, hy2 + 1, -20, hy2 + 1, C.b1, 1.1); ln(x, -16, hy2 + 1, -13, hy2 + 1, C.b1, 1.1); } x.restore();
  };
  P.isCat = function (a, b) { return this.id === "mill" && a > 312 && a < 382 && b > 256; };

  P.market = function (x, g, dt, t) {
    var n = g.s.n, i, q; cloud(x, (t * 3) % 480 - 40, 34, .8); cloud(x, (t * 2 + 230) % 480 - 40, 58, .6);
    use("metal"); if (n.ship) { x.save(); x.beginPath(); x.rect(111, 60, 165, 150); x.clip(); for (i = 0; i < Math.min(2, Math.ceil(n.ship / 15)); i++) { x.save(); x.translate((t * 7 + i * 110) % 250 + 70, 112 + i * 10); x.scale(.8 + i * .2, .8 + i * .2); for (q = 0; q < 6; q++) box(x, -26 + q * 9, -14 - (q % 3) * 5, 8.5, 14 + (q % 3) * 5, q % 2 ? C.b2 : C.gold, C.b6, 1); curve(x, "M-36 -4h76l-7 14h-62z", C.b5, C.b6, 1.4); box(x, 28, -20, 8, 16, C.g, C.b6, 1.2); x.restore(); } x.restore(); }
    if (n.moon) { use("stone"); dot(x, 74, 44, 24, C.g, C.b5, 1.8); dot(x, 65, 50, 4.5, C.b1, C.b2, 1); dot(x, 82, 56, 3, C.b1, C.b2, 1); dot(x, 60, 34, 2.6, C.b1, C.b2, 1); use("town"); box(x, 70, 13, 17, 12, C.g, C.b6, 1.4); poly(x, [67, 13, 90, 13, 85, 6, 72, 6], C.b4, C.b6, 1.3); box(x, 76, 17, 5, 8, C.gold2, C.b6, 1); a = t * .35 % 1; bottle(x, 78 + a * 90, 44 + a * 70 - Math.sin(a * 3.14) * 22, .5); }
    use("town"); if (n.embassy) { curve(x, "M330 82a38 26 0 0 1 76 0z", C.gold2, C.b5, 1.6); ln(x, 368, 56, 368, 32, C.b6, 1.6); curve(x, "M368 33q8 -4 " + (17 + Math.sin(t * 4) * 1.5) + " 0v11q-8 4 -17 0z", C.olive, C.b6, 1.1); }
    use(plain ? "wood" : "");
    /* price board */
    ln(x, 134, 168, 134, 226, C.b6, 3); ln(x, 184, 168, 184, 226, C.b6, 3); box(x, 122, 122, 76, 50, C.b6, C.b5, 2.5); var h = g.s.hist; ln(x, 126, 147, 194, 147, "rgba(150,174,219,.6)", 1);
    if (h.length > 1) { x.beginPath(); for (i = 0; i < h.length; i++) { var vx = 194 - (h.length - 1 - i) * 68 / 59, vy = 147 - (h[i] - 1) * 34; i ? x.lineTo(vx, vy) : x.moveTo(vx, vy); } x.strokeStyle = C.gold2; x.lineWidth = 2.2; x.stroke(); dot(x, 194, 147 - (h[h.length - 1] - 1) * 34, 2.8, C.gold2); }
    use("town"); if (n.super) { box(x, 276, 124, 50, 13, C.b5, C.b6, 1.2); for (i = 0; i < 4; i++) dot(x, 284 + i * 11, 130.5, 2.8, C.gold2); }
    if (n.tasca) { ln(x, 52, 172, 42, 172, C.b6, 2); curve(x, "M34 174h16v12a8 7 0 0 1-16 0z", C.g, C.b6, 1.3); dot(x, 42, 181, 2.6, C.gold); for (i = 0; i < Math.min(2, Math.ceil(n.tasca / 25)); i++) { oval(x, 26 + i * 46, 234, 14, 4, 0, C.g, C.b6, 1.3); ln(x, 26 + i * 46, 237, 26 + i * 46, 250, C.b6, 1.8); bottle(x, 26 + i * 46, 233, .5); } }
    if (n.cannery) for (i = 0; i < Math.min(6, Math.ceil(n.cannery / 6)); i++) { q = i % 3; box(x, 338 + q * 17, 268 - Math.floor(i / 3) * 9, 16, 8, C.b1, C.b6, 1.1); oval(x, 346 + q * 17, 272 - Math.floor(i / 3) * 9, 4.5, 1.8, 0, C.gold, C.b6, .8); }
    if (n.printer) { use("metal"); box(x, 352, 222, 34, 42, C.b1, C.b6, 1.8); box(x, 357, 227, 24, 17, C.b6); vessel(x, 369, 243, .5, 3); a = (Math.sin(t * 3) + 1) * 9; ln(x, 359 + a, 228, 359 + a, 232, C.gold2, 2.5); [358, 366, 374].forEach(function (q, i) { dot(x, q + 3, 252, 2.4, [C.gold, C.olive, C.red][i], C.b6, .8); }); box(x, 357, 258, 24, 3, C.b5); use("town"); }
    if (kit > 4) for (i = 0; i < 3; i++) drone(x, (t * 26 + i * 150) % 480 - 40, 178 - i * 34 + Math.sin(t * 2 + i) * 4, .6, t + i, false);
    /* what goes out to the other buyers */
    var mix = g.s.mix; if (mix.online) { for (i = 0; i < Math.min(5, mix.online + 1); i++) { a = 92 + (i % 3) * 17; q = 232 - Math.floor(i / 3) * 12; box(x, a, q - 12, 16, 12, plain ? "#c99a62" : C.b1, C.b6, 1.2); ln(x, a + 8, q - 12, a + 8, q, plain ? "#efe0bd" : C.g, 2.4); } }
    if (mix.pills) for (i = 0; i < Math.min(3, mix.pills); i++) { a = 340 + i * 17; box(x, a - 6, 221, 12, 15, "rgba(221,163,31,.75)", C.b6, 1.2); box(x, a - 6.500, 217, 13, 5, "#fffdf6", C.b6, 1.1); box(x, a - 6, 226, 12, 6, "#fffdf6"); ln(x, a, 227, a, 231, C.olive2, 1.6); ln(x, a - 2, 229, a + 2, 229, C.olive2, 1.6); }
    if (g.flow[3] > 0) { a = (t * 30) % 620 - 80; x.save(); x.translate(a, 236); x.scale(.72, .72); CAR.pickup(x, t * 3); for (i = 0; i < 4; i++) vessel(x, -23 + i * 8, -16, .62, kit); x.restore(); use("town"); }
    /* queue */
    var qn = Math.min(6, 1 + Math.floor(Math.log2(1 + (n.door || 0) + (n.fair || 0) + (n.grocer || 0)))); if (g.flow[3] <= 0 && this.shake <= 0) qn = Math.min(qn, 1);
    this.walk = (this.walk || 0) + dt * (g.flow[3] > 0 ? .35 : 0) + dt * this.shake * 1.2; var fr = this.walk % 1, base = Math.floor(this.walk);
    for (i = qn; i >= 0; i--) { var px = 186 - (i - fr) * 27; if (i === 0) px = 186 - fr * -60; person(x, i ? px : 178 - fr * 210, i ? 274 : 294, 1.08, (base - i + 700) % 3 ? 0 : 1, i ? .5 : .9, fr ? t * 7 : 0, i ? "bag" : "bottle"); }
    use("town");
    /* stall */
    x.save(); x.translate(0, -this.pulse * 1.5); person(x, 262, 262, 1.1, 1, 2.6 + Math.sin(t * 3) * .15, 0); ln(x, 212, 178, 212, 284, C.b6, 3.6); ln(x, 314, 178, 314, 284, C.b6, 3.6);
    box(x, 206, 246, 114, 38, C.b2, C.b6, 1.8); for (i = 0; i < 5; i++) poly(x, [217 + i * 23, 252, 226 + i * 23, 265, 217 + i * 23, 278, 208 + i * 23, 265], C.g, C.b5, 1.1); box(x, 202, 241, 122, 7, C.b1, C.b6, 1.6);
    var nb = g.s.oil > 0 ? Math.min(7, 1 + Math.floor(Math.log2(1 + g.s.oil))) : 0; for (i = 0; i < nb; i++) vessel(x, 215 + i * 16, 241, .78, kit);
    for (i = 0; i < 7; i++) curve(x, "M" + (204 + i * 17) + " 160h17l" + (i < 3 ? -1 : 1) + " 24a8.5 7 0 0 1-17 0z", i % 2 ? C.g : plain ? "#b8432f" : C.b4, C.b6, 1.4); box(x, 202, 155, 122, 6, C.b5, C.b6, 1.3); x.restore();
  };

  /* the picture on the award tiles: 8 x 6 tiles */
  function mural(size) {
    var was = plain; plain = false; use(""); var k = size / 100, c = cv(800 * k, 600 * k), x = c.getContext("2d"), r = rnd(5), i; x.scale(k, k); x.lineJoin = x.lineCap = "round";
    x.save(); x.scale(2, 2); sky(x, r, 330); hill(x, 150, 16, 1.2, C.b1, C.b2); hatch(x, r, 0, 150, W, 60, 80, C.b2, 26, .1, .5); box(x, 0, 176, W, 40, C.b1); hatch(x, r, -10, 178, W, 36, 70, C.b3, 34, 0, .45); hatch(x, r, -10, 178, W, 36, 30, C.g, 26, 0, .9);
    x.save(); x.translate(322, 200); curve(x, "M-44 -8c12 15 70 15 88-6l-9 16c-16 7-54 7-70 1z", C.b5, C.b6, 1.6); ln(x, 0, -6, 0, -82, C.b6, 2.4); curve(x, "M-24 -78h46c8 18 6 36-4 50h-40c8-16 8-32-2-50z", C.g, C.b5, 1.7); dot(x, -1, -52, 9, C.olive, C.b6, 1.2); x.restore();
    hill(x, 224, 6, .4, C.b0, C.b4); hatch(x, r, 0, 230, W, 66, 110, C.b2, 30, .05, .55); for (i = 0; i < 9; i++) bush(x, 230 + i * 21, 232 + (i % 3) * 6, 1, r);
    x.drawImage(bigTree(Math.max(1, k * 2)), -14, 44, 300, 230); person(x, 60, 286, 1.25, 0, -.4, 0, "basket"); person(x, 252, 284, 1.25, 1, -2.2, 0, "pole"); x.save(); x.translate(330, 288); CAR.donkey(x, .2); x.restore(); heap(x, 150, 284, 110, 24, 4, .8);
    x.strokeStyle = C.b5; x.lineWidth = 5; x.strokeRect(5, 5, W - 10, H - 10); x.strokeStyle = C.gold; x.lineWidth = 1.6; x.strokeRect(10.5, 10.5, W - 21, H - 21); x.restore(); plain = was; use(""); return c;
  }

  /* the second wall, 8 x 3 tiles: the quinta by night, some years from now */
  function mural2(size) {
    var was = plain; plain = false; use(""); var k = size / 100, c = cv(800 * k, 300 * k), x = c.getContext("2d"), r = rnd(12), i; x.scale(k, k); x.lineJoin = x.lineCap = "round"; x.fillStyle = C.b6; x.fillRect(0, 0, 800, 300); hatch(x, r, -20, 0, 800, 170, 90, C.b5, 90, 0, .7);
    for (i = 0; i < 70; i++) dot(x, r() * 800, r() * 170, .7 + r() * 1.5, r() < .3 ? C.gold2 : C.g); dot(x, 655, 66, 36, C.g, C.b2, 2); dot(x, 640, 76, 7, C.b1); dot(x, 668, 84, 4.5, C.b1); dot(x, 640, 50, 4, C.b1); box(x, 648, 17, 22, 15, C.g, C.b6, 1.8); poly(x, [644, 17, 674, 17, 667, 8, 651, 8], C.b3, C.b6, 1.6); box(x, 656, 22, 6, 10, C.gold);
    x.save(); x.scale(2, 1); hill(x, 205, 14, 2, C.b5, C.b3); x.restore(); for (i = 0; i < 26; i++) bush(x, 20 + i * 31, 216 + (i % 3) * 7, .95, r); [[90, 126], [300, 100], [505, 118]].forEach(function (q, j) { box(x, q[0], q[1], 54, 226 - q[1], C.b4, C.g, 1.6); for (i = 0; i < Math.floor((220 - q[1]) / 22); i++) { box(x, q[0] - 4, q[1] + 18 + i * 22, 62, 4, C.b1); bush(x, q[0] + 14, q[1] + 18 + i * 22, .95, r); bush(x, q[0] + 40, q[1] + 18 + i * 22, .95, r); } });
    box(x, 0, 236, 800, 20, "rgba(198,211,234,.85)", C.g, 2); for (i = 0; i < 11; i++) box(x, 20 + i * 76, 232, 7, 28, C.b3, C.g, 1.2); [120, 430, 690].forEach(function (a) { curve(x, "M" + a + " 240h46q16 1 18 6q-2 6 -18 6h-46z", C.olive, C.b6, 1.6); }); box(x, 0, 268, 800, 32, C.b5); for (i = 0; i < 8; i++) robot(x, 50 + i * 100, 294, 1.05, i * 1.9);
    [[210, 60], [400, 48], [440, 92], [590, 130], [745, 150]].forEach(function (q, j) { drone(x, q[0], q[1], 1.3, j * .4, j % 2 === 0); }); x.save(); x.translate(180, 138); oval(x, 40, -20, 42, 17, 0, C.olive, C.g, 1.8); curve(x, "M0 -22l-14-9v19z", C.olive2, C.g, 1.5); box(x, 30, -2, 24, 7, C.g, C.b6, 1.2); x.restore();
    x.strokeStyle = C.b3; x.lineWidth = 10; x.strokeRect(5, 5, 790, 290); x.strokeStyle = C.gold; x.lineWidth = 3; x.strokeRect(14, 14, 772, 272); plain = was; use(""); return c;
  }

  folk = tint("cloth", folk);
  root.OlvArt = { stones: stones, valley: valley, soilTexture: soilTexture, light: light, foliage: foliage, fruit: fruit, ramp: ramp, LEAVES: LEAVES, folk: folk, robot: robot, drone: drone, mural2: mural2, Panel: Panel, setPlain: setPlain, isPlain: function () { return plain; }, use: use, vessel: vessel, C: C, W: W, H: H, vehicle: vehicle, person: person, bottle: bottle, crate: crate, heap: heap, hill: hill, sky: sky, cloud: cloud, bush: bush, hatch: hatch, rnd: rnd, cv: cv, dot: dot, oval: oval, box: box, ln: ln, poly: poly, curve: curve, wheel: wheel, mural: mural, bigTree: bigTree, glaze: glaze };
})(window);
