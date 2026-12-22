/* Oliveiro: the land. A stretch of the Douro valley, worked out as a real relief (heights on a grid, terraces cut into the slopes)
   and looked at from a viewpoint above the river. The shape is worked out once; only the colours change with the soil. */
var OlvLand = (function () {
  var A = OlvArt, D = OLV, W = 800, H = 820, pics = {}, geo = null, trees = {};
  /* smooth noise */
  function h2(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; }
  function step(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  /* the river comes from the far hills in two bends */
  function river(v) { return .5 + .15 * Math.sin(v * 6.6 + 1.1) * (.55 + v * .45); }
  function side(u, v) { var r = river(v); return u < r ? (r - u) / r : (u - r) / (1 - r); }
  function height(u, v) {
    var t = side(u, v), n = noise(u * 5 + 3, v * 6 + 9), m = noise(u * 13, v * 15 + 40);
    return step(.07, 1.05, t) * (.72 + n * .75) + (m - .5) * .1 * step(.1, .4, t);
  }
  var ROWS = [.05, .37, .67, .985];
  function region(u, v) { /* which plot is this? -1: river or bank, -2: a path or land that nobody sells */
    var t = side(u, v); if (t < .085) return -1; var a = noise(u * 9 + 20, v * 9) - .5, w = v + a * .07, q = t + (noise(u * 8, v * 8 + 70) - .5) * .1, r = u < river(v) ? 0 : 1; if (t < .115) return -2;
    for (var k = 0; k < 3; k++) if (w > ROWS[k] + .008 && w < ROWS[k + 1] - .008) { if (Math.abs(q - .52) < .012 || q > .99) return -2; return k * 4 + (r ? (q < .52 ? 2 : 3) : (q < .52 ? 1 : 0)); }
    return -2;
  }
  var TER = 16, RISE = 178, K = 1.5, w = W * K, h = H * K, GU = 340, GV = 420;
  function wide(v) { return .74 + .26 * v; }
  function ground(v) { return 160 + 690 * Math.pow(Math.max(0, v), 1.18); }
  /* view: which part of the valley to look at, used for the map and for the pictures behind the grove and the road */
  function build() {
    var hg = new Float32Array(GU * GV), rg = new Float32Array(GU * GV), i, j, x, k, u0 = -.22, us = 1.44 / (GU - 1), v0 = -.04, vs = 1.36 / (GV - 1);
    for (j = 0; j < GV; j++) for (i = 0; i < GU; i++) hg[j * GU + i] = height(u0 + i * us, v0 + j * vs);
    function hh(u, v) { var a = (u - u0) / us, b = (v - v0) / vs, i = Math.max(0, Math.min(GU - 2, a | 0)), j = Math.max(0, Math.min(GV - 2, b | 0)), p = j * GU + i; a = Math.max(0, Math.min(1, a - i)); b = Math.max(0, Math.min(1, b - j)); return (hg[p] * (1 - a) + hg[p + 1] * a) * (1 - b) + (hg[p + GU] * (1 - a) + hg[p + GU + 1] * a) * b; }
    var id = new Int8Array(w * h).fill(-9), sh = new Float32Array(w * h), fr = new Float32Array(w * h), far = new Float32Array(w * h), low = new Int16Array(w).fill(h), N = 900;
    for (k = N; k >= 0; k--) {
      var v = k / N * 1.3 - .02, y0 = ground(v) * K, s = wide(v), rise = RISE * K * (.62 + .5 * v), e = .011;
      for (x = 0; x < w; x++) {
        var u = .5 + (x / w - .5) / s, H0 = hh(u, v); if (y0 - H0 * rise - rise / TER > low[x]) continue;
        var g = region(u, v), l = H0 * TER, f = l - Math.floor(l), wall = f > .8 && g !== -1, ht = g === -1 ? 0 : (Math.floor(l) + (wall ? (f - .8) / .2 : f * .1)) / TER, y = Math.max(0, Math.round(y0 - ht * rise)); if (y >= low[x]) continue;
        var dx = hh(u + e, v) - hh(u - e, v), dy = hh(u, v + e) - hh(u, v - e), li = 1.02 + Math.max(-.42, Math.min(.3, -dx * 2.5 + dy * 1.6)), top = y;
        for (var z = y; z < low[x]; z++) { var p = z * w + x; id[p] = g; sh[p] = li; fr[p] = wall ? 1 + Math.min(.99, (z - top) / 14) : f; far[p] = v; } low[x] = y;
      }
    }
    var mid = [], r = A.rnd(41); for (i = 0; i < 12; i++) mid.push({ x: 0, y: 0, n: 0, spots: [], hedge: [] });
    for (i = 0; i < id.length; i += 3) if (id[i] >= 0) { var m = mid[id[i]]; m.x += i % w / K; m.y += Math.floor(i / w) / K; m.n++; }
    mid.forEach(function (m) { m.x /= m.n || 1; m.y /= m.n || 1; });
    /* places for trees: on the flat of the terraces, so that they follow the slope in rows */
    function sow(key, gap, tries) { for (var i = 0; i < tries; i++) { var px = r() * W, py = r() * H, p = (py * K | 0) * w + (px * K | 0), g = id[p]; if (g < 0 || fr[p] > .6 || fr[p] < .12 || px < 6 || px > W - 6) continue; var z = .5 + .75 * far[p], d = gap * z, l = mid[g][key], ok = true; for (var j = 0; j < l.length && ok; j++) { var a = l[j].x - px, b = (l[j].y - py) * 1.25; if (a * a + b * b < d * d) ok = false; } if (ok) l.push({ x: px, y: py, z: z, q: r() }); } mid.forEach(function (m) { m[key].sort(function (a, b) { return a.y - b.y; }); }); }
    sow("spots", 27, 26000); sow("hedge", 14, 40000);
    var wild = []; for (i = 0; i < 12000 && wild.length < 620; i++) { x = r() * W; k = r() * H; p = (k * K | 0) * w + (x * K | 0); if ((id[p] === -2 || id[p] >= 0) && fr[p] < .7) wild.push({ x: x, y: k, g: id[p], z: .5 + .75 * far[p], q: r() }); }
    wild.sort(function (a, b) { return a.y - b.y; });
    /* the grain of the ground: earth, tufts and stones, the same every time */
    var gr = new Float32Array(w * h); for (i = 0; i < gr.length; i++) { x = i % w; k = (i - x) / w; gr[i] = id[i] === -9 ? 0 : (noise(x * .11, k * .19) - .5) * .5 + (h2(x, k) - .5) * .5; }
    geo = { id: id, sh: sh, fr: fr, far: far, mid: mid, wild: wild, gr: gr };
  }
  function at(px, py) { if (!geo) return -1; px = Math.round(px * K); py = Math.round(py * K); if (px < 0 || py < 0 || px >= w || py >= h) return -1; return Math.max(-1, geo.id[py * w + px]); }
  /* colours: natural, or cobalt when the tiles are on */
  var PAL = {
    plain: { dead: [206, 191, 160], tired: [203, 164, 106], good: [196, 176, 96], rich: [142, 168, 84], wall: [122, 102, 82], scrub: [177, 178, 118], land: [170, 178, 108], path: [226, 208, 165], water: [58, 100, 112], glint: [176, 206, 208], haze: [214, 226, 226], vine: [104, 124, 62], dry: [222, 200, 140] },
    tile: { dead: [228, 224, 212], tired: [214, 221, 235], good: [184, 203, 236], rich: [134, 166, 224], wall: [52, 84, 164], scrub: [222, 228, 238], land: [196, 210, 236], path: [246, 243, 232], water: [66, 102, 184], glint: [190, 207, 238], haze: [236, 240, 246], vine: [118, 148, 212], dry: [248, 246, 238] }
  };
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  function soil(P, s) { return s < .5 ? mix(P.dead, P.tired, s / .5) : s < 1 ? mix(P.tired, P.good, (s - .5) / .5) : mix(P.good, P.rich, Math.min(1, (s - 1) / .5)); }
  function pic(id, redo) { var u = OlvIcon(id), p = pics[id]; if (!p || p.u !== u) { p = pics[id] = new Image(); p.u = u; p.onload = redo; p.src = u; } return p.complete && p.width ? p : null; }
  /* a few trees painted once and stamped many times */
  function stamp(kind, n) {
    var key = kind + n + A.isPlain(), c = trees[key]; if (c) return c; c = trees[key] = A.cv(96, 104); var x = c.getContext("2d"), r = A.rnd(n * 97 + 11), C = A.C, i; x.scale(4, 4); x.translate(12, 23); x.lineJoin = x.lineCap = "round";
    A.oval(x, 1.5, 0, 8, 2, 0, "rgba(20,25,50,.25)"); A.use(A.isPlain() && kind === "bare" ? "wood" : "leaf");
    if (A.isPlain() && kind !== "bare") {
      if (kind === "scrub") A.foliage(x, r, [[-2, -2.5, 4, 2.6], [3, -2, 3.4, 2.2]], 90, 1, [[70, 76, 44], [110, 116, 66], [150, 150, 92], [186, 180, 124]]);
      else { A.curve(x, "M-1.6 0q1 -5 -.6 -9h3q-.6 5 1.4 9z", "#6b5642"); A.foliage(x, r, [[-4, -11, 5, 4.2], [4, -11, 5, 4.2], [0, -14.5, 5.6, 4.6], [0, -10, 5, 3.4]], 420, .95, A.LEAVES); if (kind === "fruit") for (i = 0; i < 8; i++) A.fruit(x, (r() - .5) * 14, -12 + (r() - .5) * 8, .62, r() < .6, 0); }
      A.use(""); return c;
    }
    if (kind === "bare") { [[0, 0, 0, -10, 2], [0, -6, -5, -13, 1.3], [0, -7, 5, -14, 1.3], [0, -10, 1, -17, 1.2], [-3, -10, -6, -10, .9], [3, -11, 7, -11, .9]].forEach(function (q) { A.ln(x, q[0], q[1], q[2], q[3], C.b5, q[4]); }); }
    else if (kind === "scrub") for (i = 0; i < 5; i++) A.oval(x, (r() - .5) * 9, -2 - r() * 3, 3.4, 2.4, 0, i % 2 ? C.b2 : C.b3);
    else { A.bush(x, 0, 0, 1.15, r); if (kind === "fruit") for (i = 0; i < 6; i++) A.dot(x, (r() - .5) * 12, -12.5 + (r() - .5) * 7, 1, r() < .6 ? C.olive : C.ripe); }
    A.use(""); return c;
  }
  function put(x, kind, n, a, b, z) { x.drawImage(stamp(kind, n), a - 12 * z, b - 23 * z, 24 * z, 26 * z); }
  function house(x, a, b, s, roof) { var C = A.C; A.use("town"); x.save(); x.translate(a, b); x.scale(s, s); A.box(x, -14, -13, 28, 13, "#fffaf0", C.b6, 1.3); A.poly(x, [-17, -13, -11, -21, 11, -21, 17, -13], roof || C.b4, C.b6, 1.3); A.box(x, -3, -8, 6, 8, C.b5); [-10, 7].forEach(function (q) { A.box(x, q, -9, 3.6, 4, C.b5); }); x.restore(); }
  function draw(cv, g, sel, redo, quiet) {
    if (!geo) build(); if (cv.width !== w) { cv.width = w; cv.height = h; } var x = cv.getContext("2d"), G = geo, plain = A.isPlain(), P = PAL[plain ? "plain" : "tile"], C = A.C, r = A.rnd(9), i, j, m = g.s.money, info = [];
    x.setTransform(K, 0, 0, K, 0, 0); x.lineJoin = x.lineCap = "round";
    /* relief */
    var im = x.createImageData(w, h), d = im.data, base = []; for (i = 0; i < 12; i++) { var q = g.plotInfo(i); info.push(q); base.push(q ? soil(P, q.p.soil) : P.scrub); }
    var bed = info.map(function (q) { return q && q.p.care === "spray" ? [222, 176, 62] : null; }), hz = P.haze;
    for (i = 0; i < w * h; i++) {
      var n = G.id[i], o = i * 4; if (n === -9) continue; var c, k = G.sh[i], v = G.far[i], f = G.fr[i], px = i % w, py = (i - px) / w, t = G.gr[i];
      if (n === -1) { var rp = Math.sin(py * .5 / (.3 + v) + noise(px * .012, py * .07) * 9) * .5 + .5, sky = noise(px * .008 + 5, py * .02); f = Math.pow(rp, 5) * .34 + sky * .3 + (1 - v) * .16; c = mix(P.water, P.glint, Math.min(1, f)); k = 1 + t * .05; }
      else if (f >= 1) { var st = h2(Math.floor((px + Math.floor(py / 4) * 5) / 9), Math.floor(py / 4)); c = mix(n >= 0 ? base[n] : P.land, P.wall, plain ? .8 : .62); k *= .74 + st * .34 + (2 - f) * .1 + t * .2; }
      else {
        c = n >= 0 ? base[n] : f < .22 ? P.path : P.land; if (n >= 0 && bed[n] && f > .3 && f < .55) c = mix(c, bed[n], .55);
        if (n < 0 || !info[n]) { var vine = f > .3 && f < .62 && noise(px * .3, py * .3) > .36; if (vine) c = mix(c, P.vine, .7); } else c = mix(c, P.dry, Math.max(0, t) * .7);
        k *= 1 + t * (plain ? .34 : .14) - (f > .72 ? .1 : 0);
      }
      var a = Math.max(0, .46 - v * .8), near = n >= 0 && !info[n] && !quiet ? .14 : 0; if (near) a = a + (1 - a) * near;
      d[o] = c[0] * k * (1 - a) + hz[0] * a; d[o + 1] = c[1] * k * (1 - a) + hz[1] * a; d[o + 2] = c[2] * k * (1 - a) + hz[2] * a; d[o + 3] = 255;
    }
    /* the border of every plot, and of the chosen one */
    for (var y = 5; y < h - 5; y++) for (var z = 5; z < w - 5; z++) { var p = y * w + z; n = G.id[p]; if (n < 0 || quiet) continue; var s = n === sel, e = s ? 5 : 1; if (G.id[p - e] !== n || G.id[p + e] !== n || G.id[p - e * w] !== n || G.id[p + e * w] !== n) { o = p * 4; c = s ? [250, 214, 92] : plain ? [70, 52, 34] : [27, 54, 126]; a = s ? 1 : info[n] ? .6 : .35; d[o] += (c[0] - d[o]) * a; d[o + 1] += (c[1] - d[o + 1]) * a; d[o + 2] += (c[2] - d[o + 2]) * a; } }
    var land = A.cv(w, h); land.getContext("2d").putImageData(im, 0, 0);
    /* sky and the far ranges */
    A.use("sky"); var sk = x.createLinearGradient(0, 0, 0, 200); sk.addColorStop(0, plain ? "#a9d0de" : "#aebfe4"); sk.addColorStop(1, plain ? "#f8edd2" : "#f8f4e9"); x.fillStyle = sk; x.fillRect(0, 0, W, H); A.dot(x, 610, 46, 24, plain ? "#fbe3a0" : C.g, C.b3, 1.6); A.cloud(x, 150, 48, 1.3); A.cloud(x, 400, 30, .9);
    [[112, 20, 1.5, .5], [130, 16, 4, .8]].forEach(function (q, z) { x.beginPath(); x.moveTo(-5, 260); for (i = -5; i <= W + 5; i += 6) x.lineTo(i, q[0] + Math.sin(i / 95 + q[2]) * q[1] + Math.sin(i / 37 + q[2] * 3) * q[1] * .4); x.lineTo(W + 5, 260); x.closePath(); x.fillStyle = plain ? ["#c3d3d3", "#b4c7b4"][z] : ["#d5deee", "#c3d1ea"][z]; x.fill(); });
    x.drawImage(land, 0, 0, W, H);
    /* everything that stands on the land, from far to near */
    var things = []; G.wild.forEach(function (t) { if (t.g >= 0 ? !info[t.g] : t.q < .55) things.push([t.y, "scrub", t]); });
    info.forEach(function (q, k) {
      if (!q) return; var p = q.p, s = p.soil, l = G.mid[k][p.way === "hedge" ? "hedge" : "spots"], big = (p.way === "hedge" ? 1 : 1.75) * (.35 + .65 * p.grown);
      if (p.v) l.forEach(function (t) { things.push([t.y, t.q < (.5 - s) * 1.8 ? "bare" : p.grown >= 1 ? "fruit" : "leaf", t, big]); });
      if (p.care === "rest" || p.care === "org" || s > 1.1) G.mid[k].hedge.forEach(function (t, z) { if (p.care === "rest" || t.q < .25 + (s - 1) * .9) things.push([t.y - .5, p.care === "rest" ? "clover" : "flower", t]); });
    });
    var mids = G.mid; [[4, "home"], [0, "chapel"], [3, "mill"]].forEach(function (q) { var a = mids[q[0]]; things.push([a.y + 30, q[1], a]); });
    things.sort(function (a, b) { return a[0] - b[0]; });
    things.forEach(function (o) {
      var t = o[2], z = t.z; C = A.C;
      if (o[1] === "home") house(x, t.x - 34, t.y + 34, 1.35); else if (o[1] === "chapel") { house(x, t.x + 40, t.y + 26, .7); A.use("town"); A.box(x, t.x + 24, t.y + 4, 8, 22, "#fffaf0", C.b6, 1.1); A.poly(x, [t.x + 22, t.y + 4, t.x + 28, t.y - 5, t.x + 34, t.y + 4], C.b4, C.b6, 1.1); }
      else if (o[1] === "mill") { A.use("stone"); var a = t.x + 34, b = t.y + 24; A.poly(x, [a - 7, b, a + 7, b, a + 5, b - 20, a - 5, b - 20], "#fffaf0", C.b6, 1.2); A.poly(x, [a - 7, b - 20, a, b - 28, a + 7, b - 20], C.b4, C.b6, 1.1); for (var k = 0; k < 4; k++) A.ln(x, a, b - 20, a + Math.cos(k * 1.57 + .5) * 15, b - 20 + Math.sin(k * 1.57 + .5) * 15, C.b6, 1.6); }
      else if (o[1] === "flower") { A.use(""); A.dot(x, t.x, t.y, 2.7 * z, "#fff", C.b3, .7); A.dot(x, t.x, t.y, 1.1 * z, C.gold); }
      else if (o[1] === "clover") { A.use("leaf"); for (k = 0; k < 3; k++) A.dot(x, t.x + Math.cos(k * 2.1) * 3 * z, t.y + Math.sin(k * 2.1) * 3 * z, 2.7 * z, C.b3); if (t.q < .3) A.dot(x, t.x, t.y - 5 * z, 2.4 * z, "#fff", C.b2, .7); }
      else put(x, o[1], Math.floor(t.q * 40) % 4, t.x, t.y, z * (o[3] || .8));
    });
    /* a rabelo with barrels on the river */
    for (j = 0; j < 2; j++) { var v0 = [.88, .42][j], bx = W * (.5 + (river(v0) - .5) * wide(v0)), by = ground(v0), z0 = [1.5, .8][j]; A.use("water"); C = A.C; x.save(); x.translate(bx, by); x.scale(z0, z0); A.curve(x, "M-22 -5q22 10 46 -4l-4 8q-20 7 -38 0z", C.b5, C.b6, 1.2); A.ln(x, 0, 0, 0, -30, C.b6, 1.6); A.curve(x, "M-11 -28h22q3 10 0 19h-22q3 -9 0 -19z", "#fffaf0", C.b6, 1.2); [-13, 13].forEach(function (q) { A.oval(x, q, -5, 4, 3, 0, C.gold2, C.b6, 1); }); x.restore(); }
    if (quiet) { A.use(""); return; }
    /* signs and badges */
    A.use("wood"); C = A.C; x.textAlign = "center";
    info.forEach(function (q, k) {
      var a = Math.max(62, Math.min(W - 62, mids[k].x)), b = mids[k].y, p = D.plots[k];
      if (!q) { var near = g.reach(k), can = near && p.cost <= m; x.globalAlpha = near ? 1 : .62; A.ln(x, a, b, a, b + 26, C.b6, 5); A.box(x, a - 54, b - 34, 108, 36, can ? "#f1c957" : "#fffaf0", C.b6, 2.2); x.fillStyle = C.b6; x.font = "800 27px 'Alegreya Sans', sans-serif"; x.fillText(p.price, a, b - 7); x.globalAlpha = 1; return; }
      var s = q.p.soil, e = pic(q.care.icon, redo), y = b - 40; x.fillStyle = "#fffaf0"; x.strokeStyle = C.b6; x.lineWidth = 2; x.fillRect(a - 40, y, 80, 32); x.strokeRect(a - 40, y, 80, 32); if (e) x.drawImage(e, a - 38, y + 2, 28, 28);
      A.box(x, a - 6, y + 11, 40, 10, "#fffdf6", C.b6, 1.6); A.box(x, a - 5, y + 12, 38 * Math.min(1, s / 1.5), 8, s < .4 ? "#a83f22" : s < .75 ? "#dda31f" : "#7d8b28");
    });
    A.use("");
  }
  /* the same valley without signs, behind the grove and the road */
  var still = {};
  function picture(now) {
    var key = "p" + A.isPlain(); if (still[key]) return still[key]; if (!geo && !now) return null; var c = still[key] = A.cv(W, H);
    draw(c, { s: { money: 0 }, reach: function () { return false; }, plotInfo: function (i) { return [0, 2, 4, 5, 7, 10].indexOf(i) < 0 ? null : { p: { v: "g", way: i % 5 ? "old" : "hedge", care: "conv", soil: 1 + (i % 3) * .1, grown: 1 }, care: D.cares[1] }; } }, -1, null, true); return c;
  }
  /* the village street: houses you own have colour and light in the windows */
  function street(cv, own) {
    if (cv.width !== 1200) { cv.width = 1200; cv.height = 420; } var x = cv.getContext("2d"), i, C, pl = A.isPlain(), r = A.rnd(4), pic = picture(); x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.lineJoin = x.lineCap = "round"; A.use("sky"); C = A.C; x.fillStyle = C.b0; x.fillRect(0, 0, 800, 280);
    if (pic) x.drawImage(pic, 0, 0, w, h * .3, 0, 0, 800, 246); x.fillStyle = "rgba(255,250,236,.35)"; x.fillRect(0, 0, 800, 280);
    D.village.forEach(function (d, i) {
      var on = own[d.id], a = 8 + i * 98, W2 = 92, hh = [70, 104, 116, 98, 92, 108, 138, 150][i], b = 238 + (i % 2) * 5, wall = on ? (pl ? ["#fbf3e2", "#fffdf6", "#f6e3bd", "#f1d3b0", "#fff6e4", "#f7efe0", "#f3e0c2", "#fffaf0"][i] : "#fffdf6") : "#cfcbc0", trim = on ? (pl ? ["#8a6a45", "#3f74ab", "#c08a35", "#7f3b2a", "#d8a33c", "#5f5a55", "#4e7d6a", "#b0863a"][i] : "#3054a6") : "#a9a69c", y = b - hh; A.use("town"); C = A.C;
      var g = x.createLinearGradient(a, 0, a + W2, 0); g.addColorStop(0, "rgba(255,255,255,.25)"); g.addColorStop(1, "rgba(60,40,30,.24)"); A.box(x, a, y, W2, hh, wall); x.fillStyle = g; x.fillRect(a, y, W2, hh); A.hatch(x, r, a, y, W2 - 12, hh - 4, 26, "#8d7a5e", 12, 0, .16); A.box(x, a, b - 11, W2, 11, trim); A.box(x, a, y, W2, hh, null, C.b6, 1.4);
      A.poly(x, [a - 5, y, a + 9, y - 25, a + W2 - 9, y - 25, a + W2 + 5, y], on ? (pl ? "#b9623f" : "#1b367e") : "#a59f94", C.b6, 1.4); for (var q = 0; q < 9; q++) A.ln(x, a + 12 + q * 8.5, y - 24, a + 3 + q * 10.8, y - 1, "rgba(60,30,20,.28)", 1.5);
      var fl = hh > 100 ? 2 : 1; for (var f = 0; f < fl; f++) for (q = 0; q < 2; q++) { var wx = a + 13 + q * 46, wy = y + 14 + f * 42; if (f === fl - 1 && q === 1 && fl === 1) continue; A.box(x, wx - 3, wy - 3, 26, 32, trim); A.box(x, wx, wy, 20, 26, on ? "#ffdf8c" : "#77746d", C.b6, 1.1); A.ln(x, wx + 10, wy, wx + 10, wy + 26, C.b6, 1.1); A.ln(x, wx, wy + 11, wx + 20, wy + 11, C.b6, 1.1); }
      A.box(x, a + 52, b - 40, 24, 40, on ? trim : "#8b877e", C.b6, 1.3); A.dot(x, a + 71, b - 19, 1.7, C.gold2);
      if (d.id === "tavern" && on) { A.ln(x, a + 46, b - 50, a + 82, b - 50, C.b6, 2); A.bottle(x, a + 64, b - 26, .7); } if (d.id === "priest") { A.ln(x, a + 46, y - 25, a + 46, y - 45, C.b6, 2.4); A.ln(x, a + 39, y - 38, a + 53, y - 38, C.b6, 2.4); } if (d.id === "bakery" && on) for (q = 0; q < 4; q++) A.dot(x, a + 20 + q * 5, y - 36 - q * 9, 5 + q * 2, "rgba(255,255,255,.6)"); if (d.id === "school") { A.dot(x, a + 46, y - 14, 7, "#fffaf0", C.b6, 1.3); A.ln(x, a + 46, y - 14, a + 46, y - 18, C.b6, 1.2); A.ln(x, a + 46, y - 14, a + 49, y - 13, C.b6, 1.2); }
    });
    x.fillStyle = pl ? "#c9b48f" : "#c6d3ea"; x.fillRect(0, 240, 800, 40); for (i = 0; i < 330; i++) { var u = r() * 800, v = 246 + r() * 32; A.oval(x, u, v, 6 + (v - 240) * .1, 2.6, 0, ["rgba(120,98,70,.35)", "rgba(255,246,224,.4)", "rgba(80,66,52,.22)"][i % 3]); } A.use("");
  }
  return { picture: picture, ready: function () { return !!geo; }, prepare: function () { if (!geo) build(); }, street: street, draw: draw, at: at, W: W, H: H };
})();
