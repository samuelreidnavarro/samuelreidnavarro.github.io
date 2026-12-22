/* Oliveiro: the four jobs you can do yourself. Each gets a 400 x 300 painting, runs about 20 to 40 seconds and ends in a score from 0 to 1. */
(function (root) {
  var A = root.OlvArt, C = A.C, W = 400, H = 300;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function text(x, s, a, b, px, col, al) { x.font = "700 " + px + "px 'Alegreya Sans', sans-serif"; x.textAlign = al || "center"; x.fillStyle = col || C.b6; x.fillText(s, a, b); }
  function bar(x, part, col) { A.box(x, 12, 12, 120, 7, "rgba(255,255,255,.8)", C.b6, 1.2); x.fillStyle = col || C.b4; x.fillRect(12.6, 12.6, 118.8 * clamp(part, 0, 1), 5.8); }

  /* 1. beat the branches with a pole: aim at the middle of a ripe cluster, then wait until the arms are ready again */
  var REST = .72, REACH = 36;
  function Harvest() { this.t = 0; this.len = 25; this.cl = []; this.got = 0; this.next = .1; this.fall = []; this.sh = 0; this.rest = 0; this.sw = 1; this.px = 200; this.aim = [200, 130]; this.say = []; this.first = 3; this.swings = 0; }
  Harvest.info = { title: "The harvest", how: "Tap to swing the pole. Hit dark clusters right in the middle; two close together fall in one swing. Then rest your arms.", buttons: [] };
  Harvest.prototype = {
    init: function (k) { this.tree = A.bigTree(k * 1.5); },
    grow: function () {
      var a, b, n = 0, big = 4 + Math.floor(Math.random() * 6), near = this.cl.length && Math.random() < .3 ? this.cl[Math.floor(Math.random() * this.cl.length)] : null, m = this;
      do { if (near && n < 12) { var q = Math.random() * 6.283; a = near.x + Math.cos(q) * 44; b = near.y + Math.sin(q) * 40; } else { a = 60 + Math.random() * 280; b = 48 + Math.random() * 132; } n++; } while (n < 40 && (Math.pow((a - 200) / 152, 2) + Math.pow((b - 112) / 78, 2) > 1 || m.cl.some(function (c) { return Math.hypot(c.x - a, c.y - b) < 38; })));
      var ol = []; for (var i = 0; i < big; i++) { var t = i * 2.4, r = 4.6 * Math.sqrt(i); ol.push([Math.cos(t) * r, Math.sin(t) * r * 1.15 + 2, Math.random() * .8 - .4]); }
      this.cl.push({ x: a, y: b, ol: ol, t: this.first > 0 ? 2 : 0, ripe: 1.1 + Math.random() * 1.2, life: 5.2 + Math.random() * 1.5, wob: 0 }); this.first--;
    },
    down: function (a, b) {
      if (this.rest > 0) { this.early = .35; return; } this.rest = REST; this.sw = 0; this.swings++; this.aim = [a, b]; this.px = clamp(a + (a > 200 ? 26 : -26), 40, 360); root.OlvSound.play("whack"); this.hitNow = true;
    },
    strike: function () {
      var a = this.aim[0], b = this.aim[1], m = this, n = 0, green = 0, hits = 0; this.sh = 1;
      this.cl.forEach(function (c) {
        var q = Math.hypot(c.x - a, c.y - b); if (q > REACH) return; c.wob = 1; if (c.t < c.ripe) { green = 1; c.t = Math.max(0, c.t - .5); return; }
        var part = q < 15 ? 1 : 1 - (q - 15) / (REACH - 15) * .65, k = Math.max(1, Math.round(c.ol.length * part)); hits++; n += k;
        c.ol.splice(c.ol.length - k, k).forEach(function (o) { m.fall.push({ x: c.x + o[0], y: c.y + o[1], vx: (Math.random() - .5) * 90, vy: -50 - Math.random() * 70, r: Math.random() * 6, g: 268 + Math.random() * 16 }); });
      });
      this.cl = this.cl.filter(function (c) { return c.ol.length; }); this.got += n;
      if (n) { this.say.push({ s: "+" + n + (hits > 1 ? (this.dbl = 1, " double!") : ""), x: a, y: b - 24, t: 0, c: C.b6 }); root.OlvSound.play("pick"); } else this.say.push({ s: green ? "Still green" : "Only leaves", x: a, y: b - 24, t: 0, c: C.red });
    },
    step: function (dt) {
      this.t += dt; this.next -= dt; this.sh = Math.max(0, this.sh - dt * 4); this.rest = Math.max(0, this.rest - dt); this.early = Math.max(0, (this.early || 0) - dt); this.sw = Math.min(1, this.sw + dt / .13);
      if (this.hitNow && this.sw >= 1) { this.hitNow = false; this.strike(); } if (this.next <= 0 && this.t < this.len - 2 && this.cl.length < 9) { this.grow(); this.next = this.first > 0 ? .05 : .8; }
      for (var i = this.cl.length - 1; i >= 0; i--) { var c = this.cl[i]; c.t += dt; c.wob = Math.max(0, c.wob - dt * 2.5); if (c.t > c.ripe + c.life) { this.cl.splice(i, 1); for (var j = 0; j < c.ol.length; j++) this.fall.push({ x: c.x + c.ol[j][0], y: c.y + c.ol[j][1], vx: 0, vy: 0, r: 0, g: 290, lost: 1 }); } }
      for (i = this.fall.length - 1; i >= 0; i--) { var p = this.fall[i]; if (p.y >= p.g) { if (p.lost) this.fall.splice(i, 1); continue; } p.vy += 560 * dt; p.x += p.vx * dt; p.y = Math.min(p.g, p.y + p.vy * dt); } if (this.fall.length > 170) this.fall.shift();
      for (i = this.say.length - 1; i >= 0; i--) if ((this.say[i].t += dt) > .9) this.say.splice(i, 1);
      return this.t >= this.len;
    },
    score: function () { return clamp(this.got / 165, 0, 1); },
    draw: function (x) {
      var m = this; x.save(); x.translate(200, 282); x.rotate(Math.sin(this.t * 40) * this.sh * .007); x.drawImage(this.tree, -222, -326, 450, 345); x.restore();
      A.curve(x, "M20 278c60-16 300-16 360 0c8 12-20 18-180 18s-188-6-180-18z", "rgba(24,26,34,.30)", C.b5, 1.6);
      this.fall.forEach(function (p) { A.oval(x, p.x, p.y, 4, 5, p.r + p.y * .02, C.ripe, C.b6, .9); });
      this.cl.forEach(function (c) {
        var ripe = c.t >= c.ripe, s = Math.min(1, .35 + c.t / c.ripe * .65), late = c.t > c.ripe + c.life - 1.3, R = 12 + Math.sqrt(c.ol.length) * 4.4; x.save(); x.translate(c.x + Math.sin(m.t * 30) * c.wob * 4 + (late ? Math.sin(m.t * 34) * 1.3 : 0), c.y); x.scale(s, s);
        A.dot(x, 0, 2, R, ripe ? "rgba(255,250,236,.93)" : "rgba(255,250,236,.55)", ripe ? (late ? C.red : C.gold) : null, 2.6); [-.9, 0, .9].forEach(function (q) { A.oval(x, Math.sin(q) * R * .7, -R * .72, 10, 3, q * .9 + (q < 0 ? .3 : -.3), C.b4, C.b6, .9); });
        c.ol.forEach(function (o) { A.oval(x, o[0], o[1], 4.7, 6, o[2], ripe ? C.ripe : C.olive, C.b6, 1.1); A.oval(x, o[0] - 1.5, o[1] - 2, 1, 1.7, .3, "rgba(255,255,240,.8)"); }); x.restore();
      });
      /* the beater and the pole */
      var ready = this.rest <= 0, u = this.sw, bx = this.px, by = 292, hx = bx + (bx > 200 ? -10 : 10), hy = by - 62, back = Math.min(1, this.rest / REST * 1.4) * (u >= 1 ? 1 : 0), dx = this.aim[0] - hx, dy = this.aim[1] - hy, an = Math.atan2(dy, dx), L = Math.hypot(dx, dy); an += (dx < 0 ? 1 : -1) * ((1 - u) * .75 + (u >= 1 ? (1 - back) * .45 : 0)); L = Math.max(L, 60);
      A.person(x, bx, by, 1.6, 1, bx > 200 ? -2.4 : -.7, 0); var ex = hx + Math.cos(an) * L, ey = hy + Math.sin(an) * L; x.globalAlpha = ready ? 1 : .8; A.ln(x, hx - Math.cos(an) * 16, hy - Math.sin(an) * 16, ex, ey, C.b6, 5.4); A.ln(x, hx - Math.cos(an) * 16, hy - Math.sin(an) * 16, ex, ey, C.gold2, 2.8); x.globalAlpha = 1;
      if (this.sh > .6 && u >= 1) { x.globalAlpha = (this.sh - .6) * 2; A.dot(x, this.aim[0], this.aim[1], REACH * (1.5 - this.sh * .5), null, C.g, 4); x.globalAlpha = 1; }
      this.say.forEach(function (q) { x.font = "800 18px 'Alegreya Sans', sans-serif"; x.textAlign = "center"; x.lineWidth = 5; x.strokeStyle = C.g; x.strokeText(q.s, q.x, q.y - q.t * 22); x.fillStyle = q.c; x.fillText(q.s, q.x, q.y - q.t * 22); });
      /* arms: full when ready */
      var ax = clamp(bx, 50, 350); A.box(x, ax - 32, 197, 64, 9, C.g, this.early ? C.red : C.b6, 1.7); x.fillStyle = ready ? C.gold : this.early ? C.red : C.b3; x.fillRect(ax - 31, 198, 62 * (1 - this.rest / REST), 7);
      bar(x, 1 - this.t / this.len); text(x, this.got + " olives", 388, 22, 15, C.b6, "right");
    }
  };

  /* 2. drive to the mill without losing crates */
  function Drive() { this.t = 0; this.x = 0; this.y = this.gy(0); this.v = 0; this.vy = 0; this.air = 0; this.load = 10; this.spill = []; this.gas = this.brake = false; this.end = 3600; this.rot = 0; this.jolt = 0; this.pits = []; for (var p = 520; p < this.end - 200; p += 330 + Math.random() * 260) this.pits.push({ x: p }); }
  Drive.info = { title: "The drive", how: "Hold Go and Brake. Slow down for hilltops and holes, or the crates fly.", buttons: [["brake", "Brake"], ["gas", "Go"]] };
  Drive.prototype = {
    gy: function (u) { var k = clamp(u / 900, 0, 1) * clamp((this.end - u) / 300, .1, 1); return 222 - k * (Math.sin(u / 96) * 15 + Math.sin(u / 211 + 1) * 24 + Math.sin(u / 47) * 3.2) ; },
    drop: function (n) { n = Math.min(n, this.load); this.load -= n; for (var i = 0; i < n; i++) this.spill.push({ x: this.x - 14 - i * 6, y: this.y - 26, vx: this.v * .5 - 40 + Math.random() * 30, vy: -120 - Math.random() * 90, r: 0 }); if (n) { root.OlvSound.play("thud"); this.jolt = 1; } },
    step: function (dt) {
      this.t += dt; this.jolt = Math.max(0, this.jolt - dt * 3); var sl = (this.gy(this.x + 6) - this.gy(this.x - 6)) / 12, m = this;
      if (!this.air) { this.v += ((this.gas ? 135 : 0) - (this.brake ? 260 : 0) + sl * 210 - this.v * .42) * dt; this.v = clamp(this.v, 0, 300); }
      var ox = this.x; this.x += this.v * dt; var g = this.gy(this.x);
      if (this.air) { this.vy += 520 * dt; this.y += this.vy * dt; if (this.y >= g) { var hit = this.vy - sl * this.v; this.y = g; this.air = 0; if (hit > 75) this.drop(hit > 170 ? 3 : hit > 115 ? 2 : 1); } }
      else { var vg = (g - this.y) / Math.max(dt, .001); if (this.vyg !== undefined && this.y + (this.vyg + 520 * dt) * dt < g - .25 && this.v > 90) { this.air = 1; this.vy = this.vyg; this.y += this.vy * dt; } else { this.y = g; this.vyg = vg; } }
      this.pits.forEach(function (p) { if (!p.done && ox < p.x && m.x >= p.x) { p.done = 1; if (!m.air && m.v > 105) m.drop(m.v > 165 ? 2 : 1); } });
      this.rot += ((this.air ? clamp(this.vy / 400, -.4, .4) : Math.atan(sl)) - this.rot) * Math.min(1, dt * 12);
      this.spill.forEach(function (s) { s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 6; var q = m.gy(s.x); if (s.y > q) { s.y = q; s.vy *= -.35; s.vx *= .6; s.r = 0; } });
      return this.x >= this.end || this.t > 75 || this.load <= 0;
    },
    score: function () { return this.x < this.end ? 0 : clamp(this.load / 10 * .78 + .24 * clamp((52 - this.t) / 22, 0, 1), 0, 1); },
    draw: function (x) {
      var cam = this.x - 118, u, i, m = this; for (i = 0; i < 7; i++) { u = ((i * 90 - cam * .25) % 630 + 630) % 630 - 60; A.bush(x, u, 176 + (i % 3) * 7, 1.2, A.rnd(i + 3)); }
      x.beginPath(); x.moveTo(-5, H + 5); for (u = -5; u <= W + 8; u += 6) x.lineTo(u, this.gy(cam + u)); x.lineTo(W + 8, H + 5); x.closePath(); x.fillStyle = C.b1; x.fill(); x.strokeStyle = C.b6; x.lineWidth = 2.4; x.stroke();
      x.beginPath(); for (u = -5; u <= W + 8; u += 6) u < 0 ? x.moveTo(u, this.gy(cam + u) + 13) : x.lineTo(u, this.gy(cam + u) + 13); x.strokeStyle = C.b2; x.lineWidth = 2; x.stroke();
      for (i = Math.floor(cam / 46); i < (cam + W) / 46 + 1; i++) { u = i * 46 - cam; var q = this.gy(i * 46); A.ln(x, u, q + 24 + (i * 7) % 20, u + 9, q + 20 + (i * 7) % 20, C.b3, 1.6); if (i % 9 === 4) A.bush(x, u, q + 1, 1.7, A.rnd(i + 11)); }
      this.pits.forEach(function (p) { u = p.x - cam; if (u > -20 && u < W + 20) { q = m.gy(p.x); A.oval(x, u, q + 1, 13, 5, 0, C.b6); A.ln(x, u - 74, m.gy(p.x - 74), u - 74, m.gy(p.x - 74) - 22, C.b6, 2); A.poly(x, [u - 83, m.gy(p.x - 74) - 20, u - 65, m.gy(p.x - 74) - 20, u - 74, m.gy(p.x - 74) - 37], C.gold2, C.b6, 1.6); } });
      u = this.end - cam; if (u < W + 80) { q = this.gy(this.end); A.box(x, u + 8, q - 66, 90, 68, C.g, C.b6, 2); A.poly(x, [u, q - 64, u + 106, q - 64, u + 90, q - 88, u + 16, q - 88], C.b4, C.b6, 2); text(x, "Lagar", u + 53, q - 44, 16); }
      x.save(); x.translate(118, this.y + 1 + Math.sin(this.t * 40) * this.jolt * 2); x.rotate(this.rot);
      for (i = 0; i < this.load; i++) A.crate(x, -25 + (i % 5) * 11.5 * (i < 5 ? 1 : .9), -28 - Math.floor(i / 5) * 10, .66, true);
      x.translate(4, 0); x.scale(1.25, 1.25); var body = A.vehicle; A.use("metal"); pickup(x, this.x / 9); A.use("land"); x.restore();
      this.spill.forEach(function (s) { x.save(); x.translate(s.x - cam, s.y); x.rotate(s.r); A.crate(x, 0, 4, .66, true); x.restore(); });
      bar(x, this.x / this.end); text(x, this.load + " crates", 388, 22, 14, this.load < 6 ? C.red : C.b6, "right"); text(x, Math.round(this.v * .4) + " km/h", 388, 38, 12, C.b4, "right");
    }
  };
  function pickup(x, t) { A.curve(x, "M-30 -22h30v-1l4-13h14l8 13 11 2c3 1 3 12 2 14h-69z", C.b3, C.b6, 1.5); A.curve(x, "M7 -24l3-9h7l5 9z", C.g, C.b6, 1.2); A.ln(x, -30, -15, 37, -15, C.b5, 1); A.wheel(x, -17, -6, 6.5, t, 5); A.wheel(x, 25, -6, 6.5, t, 5); }

  /* 3. keep the paste warm enough to flow and cool enough to be called cold */
  function Press() { this.t = 0; this.len = 20; this.T = 17; this.vT = 0; this.good = 0; this.gas = false; this.mid = 20; this.ph = Math.random() * 6; this.squeeze = 0; }
  Press.info = { title: "The cold press", how: "Hold to press, let go to cool. Keep the needle inside the gold band.", buttons: [["gas", "Press"]] };
  Press.prototype = {
    half: 1.75,
    step: function (dt) {
      this.t += dt; var h = Math.min(1, this.t / 6); this.mid = 21.5 + (Math.sin(this.t * .9 + this.ph) * 2.2 + Math.sin(this.t * 1.7 + this.ph * 2) * 1.1) * (.4 + .6 * h);
      this.vT += ((this.gas ? 13 : -11) - this.vT * 1.5) * dt; this.T = clamp(this.T + this.vT * dt, 13, 32); if (this.T <= 13 || this.T >= 32) this.vT = 0;
      this.ok = Math.abs(this.T - this.mid) < this.half; if (this.ok && this.t > 1.5) this.good += dt; this.squeeze += ((this.gas ? 1 : 0) - this.squeeze) * Math.min(1, dt * 7); return this.t >= this.len;
    },
    score: function () { return clamp(this.good / (this.len - 1.5) / .88, 0, 1); },
    draw: function (x) {
      var i, s = this.squeeze * 20, py = 96 + s, m = this; A.box(x, 52, 62, 10, 180, C.b4, C.b6, 2); A.box(x, 172, 62, 10, 180, C.b4, C.b6, 2); A.box(x, 42, 46, 150, 20, C.b3, C.b6, 2.2); A.box(x, 104, 66, 26, py - 72, C.b2, C.b6, 2); A.box(x, 72, py - 8, 90, 9, C.b5, C.b6, 1.6);
      var n = 9, gap = (226 - py) / n; for (i = n - 1; i >= 0; i--) { var y = py + 8 + i * gap; A.oval(x, 117, y + gap * .4, 41, 7, 0, C.olive2, C.b6, 1); A.oval(x, 117, y, 44, 7.5, 0, i % 2 ? C.b1 : C.g, C.b6, 1.6); }
      A.curve(x, "M46 236h144l-10 20h-124z", C.b2, C.b6, 2); var q = this.good / (this.len - 1.5); if (this.ok) { for (i = 0; i < 5; i++) A.ln(x, 78 + i * 20, 226, 78 + i * 20 + Math.sin(this.t * 20 + i) * .8, 238, C.gold, 2.6); A.ln(x, 190, 246, 206, 246, C.gold, 4); A.ln(x, 206, 246, 206, 282, C.gold, 3.4); }
      A.box(x, 192, 292 - 48, 0, 0); A.curve(x, "M192 262h30v26h-30z", "rgba(255,255,255,.7)", C.b6, 1.8); x.fillStyle = C.gold; x.fillRect(193, 287 - 24 * q, 28, 24 * q);
      /* the gauge */
      function Y(v) { return 268 - (v - 13) / 19 * 206; } A.box(x, 274, 56, 34, 218, C.g, C.b6, 2.4); x.fillStyle = "rgba(181,72,42,.2)"; x.fillRect(275, 57, 32, Y(27) - 57); x.fillStyle = C.gold2; x.fillRect(275, Y(this.mid + this.half), 32, Y(this.mid - this.half) - Y(this.mid + this.half)); A.ln(x, 270, Y(27), 312, Y(27), C.red, 2); text(x, "27 °C", 318, Y(27) + 5, 14, C.red, "left");
      for (i = 14; i < 32; i += 2) A.ln(x, 274, Y(i), 281, Y(i), C.b4, 1.2); var ny = Y(this.T); A.poly(x, [264, ny - 9, 264, ny + 9, 280, ny], this.ok ? C.b5 : C.red, C.b6, 1.4); A.ln(x, 278, ny, 306, ny, C.b6, 2.6); text(x, this.T.toFixed(1), 257, ny + 5, 15, C.b6, "right");
      bar(x, 1 - this.t / this.len); text(x, Math.round(this.score() * 100) + "%", 388, 22, 14, C.b6, "right");
    }
  };

  /* 4. three buyers, each with a limit they do not tell */
  function Haggle() { this.n = 0; this.sum = 0; this.log = []; this.open(); this.t = 0; }
  Haggle.info = { title: "The haggle", how: "The offer climbs until the buyer looks at the watch and leaves. Take it before that.", buttons: [["deal", "Deal"]] };
  Haggle.prototype = {
    open: function () { this.b = { t: 0, T: 2.6 + Math.random() * 4.2, k: Math.floor(Math.random() * 2), st: 0, w: 0 }; },
    offer: function () { return .25 + .75 * Math.pow(clamp(this.b.t / this.b.T, 0, 1), .85); },
    press: function (id) { if (id !== "deal" || this.b.st || this.b.t < .5) return; this.b.st = 1; this.b.got = this.offer(); this.sum += this.b.got; this.log.push(this.b.got); root.OlvSound.play("sell"); },
    down: function () { this.press("deal"); },
    step: function (dt) {
      this.t += dt; var b = this.b; if (!b.st) { if (b.t === 0 && b.w < 1) { b.w += dt * 1.8; if (b.w >= 1) b.t = .001; } else { b.t += dt; if (b.t >= b.T) { b.st = 2; b.got = 0; this.log.push(0); root.OlvSound.play("no"); } } }
      else { b.w -= dt * .95; if (b.w <= -.25) { this.n++; if (this.n >= 3) return true; this.open(); } } return false;
    },
    score: function () { return clamp(this.sum / 3 / .93, 0, 1); },
    draw: function (x) {
      var b = this.b, i, px = -60 + clamp(b.w, 0, 1) * 205, late = !b.st && b.t > b.T - .85, move = b.st || b.t === 0; A.box(x, 236, 206, 130, 60, C.b2, C.b6, 2.2); for (i = 0; i < 5; i++) A.poly(x, [251 + i * 25, 212, 262 + i * 25, 236, 251 + i * 25, 260, 240 + i * 25, 236], C.g, C.b5, 1.4); A.box(x, 230, 198, 142, 10, C.b1, C.b6, 2); for (i = 0; i < 5; i++) if (i !== 2) A.bottle(x, 250 + i * 25, 198, 1.1);
      A.person(x, 302, 262, 2.1, 1, 2.7, 0); A.box(x, 236, 214, 130, 52, C.b2, C.b6, 2.2); for (i = 0; i < 5; i++) A.poly(x, [251 + i * 25, 218, 262 + i * 25, 239, 251 + i * 25, 260, 240 + i * 25, 239], C.g, C.b5, 1.4); A.box(x, 230, 206, 142, 10, C.b1, C.b6, 2);
      A.person(x, px, 276, 2.5, b.k, late ? -.9 + Math.sin(this.t * 26) * .12 : .35 + Math.sin(this.t * 2) * .1, move ? this.t * 9 : 0, b.st === 1 ? "bottle" : "bag");
      if (b.t > 0 || b.st) { var by = 40; A.curve(x, "M92 " + by + "h112a14 14 0 0 1 14 14v44a14 14 0 0 1-14 14h-40l-12 18-6-18h-54a14 14 0 0 1-14-14v-44a14 14 0 0 1 14-14z", C.g, late ? C.red : C.b6, 2.6); text(x, b.st === 1 ? "Deal!" : b.st === 2 ? "Forget it" : "€" + (this.offer() * 10).toFixed(2), 148, by + 46, 34, b.st === 2 || late ? C.red : C.b6); if (late) text(x, "!", 204, by + 28, 26, C.red); }
      for (i = 0; i < 3; i++) { A.dot(x, 20 + i * 24, 18, 8.5, this.log[i] === undefined ? "rgba(255,255,255,.7)" : this.log[i] ? C.gold2 : C.b2, C.b6, 1.5); if (this.log[i]) text(x, Math.round(this.log[i] * 100), 20 + i * 24, 22, 10); }
    }
  };

  var JOBS = [Harvest, Drive, Press, Haggle], back = ["grove", "road", "mill", "market"];
  function backdrop(k, s) {
    var c = A.cv(W * s, H * s), x = c.getContext("2d"), r = A.rnd(k + 41); x.scale(s, s); x.lineJoin = x.lineCap = "round"; A.use(["land", "land", "stone", "town"][k]); A.sky(x, r, k === 2 ? 0 : k === 0 ? 0 : 330);
    if (k === 0) { A.hill(x, 236, 7, 1, C.b0, C.b4); A.hatch(x, r, 0, 240, W, 60, 90, C.b2, 30, .05, .5); }
    if (k === 1) { A.hill(x, 130, 18, 2, C.b1, C.b2); A.hatch(x, r, 0, 130, W, 60, 60, C.b2, 26, .1, .5); A.hill(x, 172, 9, 4, C.b0, C.b3); }
    if (k === 2) { x.fillStyle = C.g; x.fillRect(0, 0, W, H); for (var j = 0; j < 8; j++) for (var i = -1; i < 7; i++) A.box(x, i * 66 + (j % 2) * 33, j * 32, 66, 32, r() < .4 ? C.b0 : C.g, C.b1, 1.2); A.box(x, 0, 256, W, 44, C.b1, C.b5, 2); }
    if (k === 3) { A.box(x, -10, 104, 130, 160, C.b1, C.b5, 2); for (i = 0; i < 9; i++) for (j = 0; j < 11; j++) if ((i + j) % 2) A.poly(x, [i * 14 - 3, 104 + j * 14, i * 14 + 4, 111 + j * 14, i * 14 - 3, 118 + j * 14, i * 14 - 10, 111 + j * 14], C.b2); A.box(x, 120, 128, 300, 140, C.g, C.b5, 2); A.box(x, 0, 264, W, 40, C.b0, C.b5, 2); A.hatch(x, r, 0, 268, W, 30, 40, C.b2, 40, 0, .6); }
    A.use(""); return c;
  }
  root.OlvJobs = { list: JOBS, backdrop: backdrop };
})(window);
