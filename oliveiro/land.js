/* Oliveiro: the map of the land. 4 x 3 plots, hills behind, river in front. 800 x 680, painted again only when something changed. */
var OlvLand = (function () {
  var A = OlvArt, D = OLV, W = 800, H = 680, TOP = 74, CW = 200, RH = 184, pics = {};
  var SOIL = { tile: [[232, 227, 214], [205, 217, 238], [160, 184, 228]], plain: [[205, 191, 163], [203, 165, 108], [150, 176, 98]] };
  function mix(s) { var q = SOIL[A.isPlain() ? "plain" : "tile"], u = Math.max(0, Math.min(1.5, s)), a = u < .8 ? 0 : 1, f = a ? (u - .8) / .7 : u / .8; return "rgb(" + q[a].map(function (v, i) { return Math.round(v + (q[a + 1][i] - v) * f); }).join() + ")"; }
  function corners(i) { var r = A.rnd(i * 77 + 13), a = i % 4 * CW, b = TOP + Math.floor(i / 4) * RH; function j() { return (r() - .5) * 14; } return [a + 12 + j(), b + 12 + j(), a + CW - 12 + j(), b + 12 + j(), a + CW - 12 + j(), b + RH - 12 + j(), a + 12 + j(), b + RH - 12 + j()]; }
  function at(px, py) { var c = Math.floor(px / CW), r = Math.floor((py - TOP) / RH); return c < 0 || c > 3 || r < 0 || r > 2 ? -1 : r * 4 + c; }
  function pic(id, redo) { var u = OlvIcon(id), p = pics[id]; if (!p || p.u !== u) { p = pics[id] = new Image(); p.u = u; p.onload = redo; p.src = u; } return p.complete && p.width ? p : null; }
  function bare(x, a, b, s) { A.ln(x, a, b, a, b - 10 * s, A.C.b5, 1.8 * s); A.ln(x, a, b - 6 * s, a - 5 * s, b - 13 * s, A.C.b5, 1.2 * s); A.ln(x, a, b - 7 * s, a + 5 * s, b - 14 * s, A.C.b5, 1.2 * s); A.ln(x, a, b - 10 * s, a + 1, b - 16 * s, A.C.b5, 1.2 * s); }
  function plot(x, g, i, sel, money, redo) {
    var d = D.plots[i], q = g.plotInfo(i), c = corners(i), a = i % 4 * CW, b = TOP + Math.floor(i / 4) * RH, r = A.rnd(i * 31 + 5), C = A.C, j, k;
    A.use("land"); var path = new Path2D("M" + c.join(" ") + "z");
    if (!q) {
      var near = g.reach(i); x.save(); x.globalAlpha = near ? 1 : .55; x.fillStyle = C.g; x.fill(path); x.save(); x.clip(path); A.hatch(x, r, a, b, CW, RH, 46, C.b2, 22, -1.2, .4); x.restore(); x.setLineDash([10, 8]); x.strokeStyle = C.b4; x.lineWidth = 2.5; x.stroke(path); x.setLineDash([]);
      A.use("wood"); A.ln(x, a + 100, b + 98, a + 100, b + 142, C.b6, 6); A.box(x, a + 34, b + 48, 132, 50, near && d.cost <= money ? "#f1c957" : C.g, C.b6, 2.5); x.fillStyle = C.b6; x.font = "800 32px 'Alegreya Sans', sans-serif"; x.textAlign = "center"; x.fillText(d.price, a + 100, b + 84); x.restore();
    } else {
      var p = q.p, s = p.soil; x.fillStyle = mix(s); x.fill(path); x.save(); x.clip(path);
      A.hatch(x, r, a, b, CW, RH, 40, C.b3, 24, .06, .22);
      if (s < .55) { x.globalAlpha = Math.min(.8, (.55 - s) * 2.2); for (j = 0; j < 9; j++) { var u = a + 20 + r() * 150, v = b + 24 + r() * 130; A.poly(x, [u, v, u + 12, v + 7, u + 9, v + 17, u + 24, v + 24, u + 21, v + 36], null, C.b6, 2, true); A.ln(x, u + 9, v + 17, u - 5, v + 25, C.b6, 1.6); } x.globalAlpha = 1; }
      if (p.care === "spray") { x.globalAlpha = .5; for (j = 0; j < 4; j++) A.box(x, a, b + 46 + j * 36, CW, 9, C.gold); x.globalAlpha = 1; }
      if (p.care === "rest") for (j = 0; j < 46; j++) { u = a + 16 + r() * 168; v = b + 20 + r() * 144; for (k = 0; k < 3; k++) A.dot(x, u + Math.cos(k * 2.1) * 4, v + Math.sin(k * 2.1) * 4, 3.6, C.b3); if (j % 3 === 0) A.dot(x, u, v - 7, 3.4, "#fff", C.b2, 1); }
      if (p.v) {
        var hedge = p.way === "hedge", rows = hedge ? 4 : 3, cols = hedge ? 8 : 4, z = (hedge ? 1.5 : 2.5) * (.35 + .65 * p.grown);
        for (j = 0; j < rows; j++) for (k = 0; k < cols; k++) { u = a + 34 + k * 132 / (cols - 1) + (hedge ? 0 : (j % 2) * 10 - 5); v = b + (hedge ? 56 : 62) + j * (hedge ? 34 : 44); if (r() < (.5 - s) * 1.8) bare(x, u, v, z); else { A.bush(x, u, v, z, r); if (p.grown >= 1) for (var o = 0; o < (hedge ? 2 : 4); o++) A.dot(x, u + (r() - .5) * 11 * z, v - z * (9 + r() * 5), 2.6, r() < .7 ? C.olive : C.ripe); } }
      }
      if (p.care === "org" || s > 1.1) for (j = 0; j < 10 + Math.max(0, s - 1) * 60; j++) { u = a + 16 + r() * 168; v = b + 26 + r() * 134; A.dot(x, u, v, 3.2, "#fff", C.b3, .8); A.dot(x, u, v, 1.2, C.gold); }
      x.restore(); A.use("wood"); x.strokeStyle = C.b5; x.lineWidth = 3; x.stroke(path);
      var im = pic(q.care.icon, redo); if (im) { x.fillStyle = "#f8f4e9"; x.fillRect(a + 148, b + 8, 42, 42); x.drawImage(im, a + 150, b + 10, 38, 38); x.strokeStyle = C.b5; x.lineWidth = 2; x.strokeRect(a + 148, b + 8, 42, 42); }
      A.box(x, a + 20, b + RH - 23, 160, 11, "#fffdf6", C.b6, 2); A.box(x, a + 21, b + RH - 22, 158 * Math.min(1, s / 1.5), 9, s < .4 ? "#a83f22" : s < .75 ? "#dda31f" : "#7d8b28");
    }
    if (sel) { x.strokeStyle = "#a83f22"; x.lineWidth = 7; x.stroke(path); }
  }
  function draw(cv, g, sel, redo) {
    if (cv.width !== W) { cv.width = W; cv.height = H; } var x = cv.getContext("2d"), r = A.rnd(9), i, m = g.s.money, C = A.C; x.lineJoin = x.lineCap = "round";
    A.use("sky"); x.fillStyle = C.g; x.fillRect(0, 0, W, H); x.fillStyle = C.b0; x.fillRect(0, 0, W, 90);
    A.use("land"); x.save(); x.translate(0, -70); x.scale(2, 1); A.hill(x, 108, 14, 1, C.b1, C.b2); A.hill(x, 130, 7, 3, C.b2, C.b3); x.restore(); for (i = 0; i < 22; i++) A.bush(x, 10 + i * 38, 72 + r() * 6, 1.1, r);
    A.use("land"); x.fillStyle = C.b0; x.fillRect(0, TOP + 4, W, H - TOP); A.hatch(x, r, 0, TOP + 10, W, H - 150, 150, C.b2, 30, .05, .4);
    A.use("water"); A.curve(x, "M-5 " + (H - 46) + "q100 -14 200 0t200 0t200 0t210 0v60h-820z", C.b1, C.b4, 2.5); A.hatch(x, r, 0, H - 36, W, 30, 40, C.b3, 46, 0, .6);
    for (i = 0; i < 12; i++) plot(x, g, i, i === sel, m, redo); A.use("");
  }
  return { draw: draw, at: at, W: W, H: H };
})();
