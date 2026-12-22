/* Oliveiro: the rules, with no drawing and no page. Olives (kg) go nets > mill yard > tank (L) > money. */
(function (root) {
  var D = root.OLV, GROW = 1.15, SEASON = 240, BASE_PRICE = 4, SELL_L = .15, CONVERT = 720, HELP = .3;
  function fresh() {
    return {
      v: 1, money: 0, run: 0, total: 0, nets: 0, lot: 0, yard: 0, oil: 0, n: {}, up: {}, ach: {}, 
      roots: 0, spent: 0, heir: {}, gen: 1, acid: .75, quality: false, rep: 0, wave: 1, waveV: 0, hist: [], hold: false, broker: false,
      clock: 0, orders: [], nextOrder: 60, buffs: [], ready: [0, 0, 0, 0], best: [0, 0, 0, 0], done: [0, 0, 0, 0], step: 0,
      kit: [0, 0, 0, 0], mix: { market: 6 }, hill: 0, lab: { done: {}, on: "", left: 0, auto: true }, land: { home: { v: "galega", way: "old", care: "conv", grown: 1, soil: 1, conv: CONVERT, old: 0 } }, org: { on: false, conv: 0, luck: 1, sub: 0 }, crew: [], kids: [], village: {}, uid: 0, nextGold: 90, nextFly: 300, fly: 0, last: Date.now(),
      st: { taps: 0, orders: 0, gold: 0, flies: 0, cat: 0, years: 0, away: 0, kg: 0, litres: 0, time: 0, labels: 0, subs: 0, dbl: 0, chans: 1 }
    };
  }
  function Game() { this.s = fresh(); this.rate = [0, 0, 0, 0]; this.flow = [0, 0, 0, 0]; this.on = function () {}; this.acc = 0; this.calc(); }
  var P = Game.prototype;

  P.owned = function () { var t = 0, n = this.s.n; for (var k in n) t += n[k]; return t; };
  P.count = function (id) { return this.s.n[id] || 0; };
  P.rootsLeft = function () { return this.s.roots - this.s.spent; };

  /* every multiplier in one place; called when something is bought and four times a second */
  P.calc = function () {
    this._land = null; var s = this.s, f = { tap: 1, tapPct: 0, yield: SELL_L, acid: 0, price: 1, store: 1, all: 1, luck: 1, last: 1, cool: 1, fresh: 1, s0: 1, s1: 1, s2: 1, s3: 1, tapBuff: 1, broker: 0 };
    function add(fx) { for (var k in fx) { if (k === "tapPct" || k === "yield" || k === "acid" || k === "broker") f[k] += fx[k]; else f[k] *= fx[k]; } }
    var base = [0, 0, 0, 0], mult = {};
    D.upgrades.forEach(function (u) { if (!s.up[u.id]) return; if (u.b) mult[u.b] = (mult[u.b] || 1) * 2; else add(u.fx); });
    D.heirlooms.forEach(function (h) { if (s.heir[h.id] && h.fx) add(h.fx); });
    var L = this.landInfo(), sh = L.v; s.org.on = L.org > 0;
    f.price *= (1 + .15 * (sh.galega || 0)) * (1 + .5 * L.label); f.yield += .03 * (sh.cobrancosa || 0); f.acid += .2 * (sh.cordovil || 0); f.fresh *= 1 + (sh.verdeal || 0); f.s0 *= 1 + .3 * (sh.madural || 0); f.s1 *= 1 + .3 * (sh.madural || 0);
    f.s0 *= Math.sqrt(L.sum); f.all *= Math.pow(L.sum, .4);
    D.lab.forEach(function (l) { if (s.lab.done[l.id] && l.fx) add(l.fx); });
    var tiles = 0; for (var a in s.ach) tiles++;
    f.tiles = tiles;
    f.all *= (1 + .01 * tiles) * (1 + .05 * (s.roots <= 60 ? s.roots : 60 + Math.pow(s.roots - 60, .6)));
    f.price *= 1 + .01 * Math.min(s.rep, 100);
    s.buffs.forEach(function (b) { add(b.fx); });
    if (s.fly > 0) f.s0 *= .7;
    f["s" + D.seasons[this.season()].stage] *= 1.4;
    D.village.forEach(function (h) { if (s.village[h.id] && h.fx) add(h.fx); });
    var team = [0, 0, 0, 0, 0], pay = 0, me = this; this.hands().forEach(function (w) { team[w.job] += me.power(w); pay += w.wage; });
    team.forEach(function (v, k) { if (k < 4) f["s" + k] *= 1 + v; }); this.climb = (1 + .27 * s.hill) * (1 + team[4]) / (1 + .12 * (L.n - 1)); f.keep = 1 - Math.min(.7, pay * (s.village.manor ? .5 : 1));
    s.kit.forEach(function (l, k) { f["s" + k] *= Math.pow(1.3, l); });
    f.all *= Math.pow(1.15, this.age());
    f.s3 *= this.sales().speed;
    var self = this; this.each = {};
    D.buildings.forEach(function (b) {
      var one = b.rate * (mult[b.id] || 1) * f.all * f["s" + b.stage];
      self.each[b.id] = one; base[b.stage] += one * (s.n[b.id] || 0);
    });
    this.f = f; this.rate = base;
    this.netCap = 120 * f.store + 180 * f.store * base[1] * Math.min(1, this.climb);
    this.yardCap = 120 * f.store + 180 * f.store * base[2];
    this.tankCap = (120 * f.store + 300 * f.store * base[2]) * f.yield;
    this.lotCap = this.yardCap * .6;
    this.priceNow = BASE_PRICE * f.price * this.sales().price;
  };
  P.age = function () { return Math.min.apply(null, this.s.kit); };
  /* the buyers: what each one pays now, and all of them together by the crates they get */
  P.swing = function (c) { return Math.max(this.s.lab.done.oracle ? .95 : .3, 1 + (this.s.wave - 1) * c.swing); };
  P.pays = function (c) {
    var s = this.s, x = c.price * this.gradeMult(s.acid, c.id), spray = this.landInfo().spray; if (c.id === "deli") x *= 1 - .4 * spray; if (c.id === "online") x *= 1 + .9 * Math.min(1, s.rep / 100);
    if (c.id === "pills") x *= (s.acid <= .5 ? 1 : .25) * (1 - .8 * spray); return x;
  };
  P.sales = function () {
    var o = { price: 0, flat: 0, speed: 0, wave: 0, n: 0 }, m = this; D.channels.forEach(function (c) { var q = (m.s.mix[c.id] || 0) / D.CRATES; if (!q) return; var x = m.pays(c), v = m.swing(c); o.n++; o.price += q * x * v; o.flat += q * x; o.speed += q * c.speed; o.wave += q * v; });
    var more = 1 + .06 * (o.n - 1); o.price *= more; o.flat *= more; return o;
  };
  P.wave = function () { return this.sales().wave; };
  /* one crate more or less for a buyer; it is taken from, or goes to, whoever has most of the others */
  P.crate = function (id, by) {
    var x = this.s.mix, best = null; if (by < 0 && !(x[id] > 0)) return false; if (by > 0 && x[id] >= D.CRATES) return false;
    var m = this; D.channels.forEach(function (c) { if (c.id === id || m.s.total < c.need) return; if (by > 0 ? !(x[c.id] > 0) : false) return; if (!best || (x[c.id] || 0) > (x[best] || 0)) best = c.id; }); if (!best) return false;
    x[id] = (x[id] || 0) + by; x[best] = (x[best] || 0) - by; D.channels.forEach(function (c, i) { if (x[c.id] > 0) m.s.st.chans |= 1 << i; else delete x[c.id]; }); this.calc(); return true;
  };
  P.sellTo = function (id) { this.s.mix = {}; this.s.mix[id] = D.CRATES; this.calc(); return true; };
  /* the climb */
  P.hillCost = function () { var h = D.hill[this.s.hill + 1]; return h ? h.cost : Infinity; };
  P.buyHill = function () { var c = this.hillCost(); if (!(c <= this.s.money)) return false; this.s.money -= c; this.s.hill++; this.calc(); return true; };
  /* tools */
  P.kitCost = function (k) { var l = this.s.kit[k] + 1; return l > 6 ? Infinity : Math.round(D.KITCOST[l] * [1, .9, 1.15, 1.05][k]); };
  P.buyKit = function (k) { var c = this.kitCost(k), a = this.age(); if (!(c <= this.s.money)) return false; this.s.money -= c; this.s.kit[k]++; this.calc(); if (this.age() > a) this.on("age", this.age()); return true; };
  /* the laboratory */
  P.study = function (l) { var b = this.s.lab; if (b.on || b.done[l.id] || l.cost > this.s.money) return false; this.s.money -= l.cost; b.on = l.id; b.left = l.mins * 60; return true; };
  P.labStep = function (dt) {
    var b = this.s.lab; if (!b.on || (b.left -= dt) > 0) return; var id = b.on; b.done[id] = 1; b.on = ""; b.left = 0; this.calc(); this.on("lab", D.lab.filter(function (l) { return l.id === id; })[0]);
  };
  /* the best helper to buy: most work for the money in the slowest stage */
  P.advice = function () {
    var st = this.chain().stage, best = null, v = 0, self = this, top = -1; D.buildings.forEach(function (b) { if (b.stage === st && self.count(b.id)) top = Math.max(top, b.tier); });
    D.buildings.forEach(function (b) { if (b.stage !== st || b.tier > top + 2) return; var c = self.cost(b), q = self.each[b.id] / c; if (q > v && c < Math.max(self.s.money, self.chain().income * 90)) { v = q; best = b; } }); return best;
  };
  /* who buys */
  /* organic: three seasons of waiting for the label; every season a new, unknown harvest; a subsidy paid at the end of each season */
  P.roll = function () { var lo = this.s.lab.done.genes ? .75 : .5; return +(lo + Math.random() * (1.35 - lo)).toFixed(2); };
  P.harvest = function () { var l = this.s.org.luck; return l < .7 ? "poor" : l < .95 ? "fair" : l < 1.15 ? "good" : "bumper"; };
  P.help = function () { return HELP * this.landInfo().org * this.chain().income; };
  /* ---- the people ---- */
  var KID = [1, 3.5, 5]; /* seasons until born, until a teenager, until grown */
  function kind(id) { return find(D.folk, id); }
  P.beds = function () { var s = this.s, n = 3; D.village.forEach(function (h) { if (s.village[h.id]) n += h.beds; }); return n; };
  P.maxKids = function () { var s = this.s, n = 1; D.village.forEach(function (h) { if (s.village[h.id]) n += h.kids || 0; }); return n; };
  P.kidStage = function (k) { return k.age < KID[0] ? "egg" : k.age < KID[1] ? "kid" : k.age < KID[2] ? "teen" : "son"; };
  P.kidLeft = function (k) { var g = this.kidStage(k), to = g === "egg" ? KID[0] : KID[2]; return Math.max(0, to - k.age) * SEASON / (this.s.village.school && g !== "egg" ? 2 : 1); };
  /* everyone who can work now: hired people and children who are old enough */
  P.hands = function () {
    var m = this, o = this.s.crew.map(function (w) { w.look = w.k; w.wage = kind(w.k).wage; return w; });
    this.s.kids.forEach(function (k) { var g = m.kidStage(k); if (g === "teen" || g === "son") { k.look = g; k.wage = 0; o.push(k); } }); return o;
  };
  P.power = function (w) {
    var s = this.s, p; if (w.st) return 0;
    if (!w.k) p = this.kidStage(w) === "teen" ? .1 : .6 + .4 * w.xp;
    else { p = kind(w.k).power; if (w.k === "wwoof") p *= (.15 + .85 * w.xp) * (this.landInfo().org > .5 ? 1.5 : 1); if (w.k === "cousin" && w.job === 3) p *= 4; }
    return p * (s.village.bakery ? 1.25 : 1);
  };
  P.need = function () { var k = this.chain().stage; return k === 1 && this.climb < 1 ? 4 : k; };
  P.fee = function (d) { return Math.round(Math.max(d.min, d.fee * this.chain().income)); };
  P.hire = function (d) {
    var s = this.s, c = this.fee(d); if (s.crew.length >= this.beds() || c > s.money || s.total < d.need) return null; s.money -= c;
    var free = d.names.filter(function (n) { return !s.crew.some(function (w) { return w.name === n; }); }), l = free.length ? free : d.names, w = { id: ++s.uid, k: d.id, name: l[Math.floor(Math.random() * l.length)], job: d.id === "cousin" ? 3 : this.need(), xp: 0, st: "", t: 0, age: 0 }; s.crew.push(w); this.calc(); return w;
  };
  P.fire = function (w) { this.s.crew = this.s.crew.filter(function (q) { return q !== w; }); this.calc(); };
  P.kidCost = function () { return Math.round(Math.max(2e3, this.chain().income * 60)); };
  P.haveKid = function () { var s = this.s, c = this.kidCost(); if (s.kids.length >= this.maxKids() || c > s.money) return false; s.money -= c; var n = D.kidNames[Math.floor(Math.random() * D.kidNames.length)]; while (s.kids.some(function (k) { return k.name === n[0]; })) n = D.kidNames[Math.floor(Math.random() * D.kidNames.length)]; s.kids.push({ id: ++s.uid, name: n[0], sex: n[1], age: 0, job: 0, xp: 0, st: "", t: 0 }); return true; };
  P.wake = function (w) { w.st = ""; w.t = 0; this.calc(); };
  P.buyHouse = function (h) { if (this.s.village[h.id] || h.cost > this.s.money) return false; this.s.money -= h.cost; this.s.village[h.id] = 1; this.calc(); return true; };
  P.folkStep = function (dt, gentle) {
    var s = this.s, m = this, part = dt / SEASON, fast = s.village.school ? 2 : 1;
    s.kids.forEach(function (k) { var was = m.kidStage(k); k.age += part * (was === "egg" ? 1 : fast); var now = m.kidStage(k); if (now === "son") k.xp = Math.min(1, k.xp + part / 6); if (now !== was) { if (now === "son" || now === "teen") k.job = m.need(); m.on("kid", [k, now]); } });
    s.crew.slice().forEach(function (w) {
      w.age += part;
      if (w.st && (w.t -= dt) <= 0) w.st = "";
      if (w.k === "wwoof") { w.xp = Math.min(1, w.xp + part * fast / 1.5); if (w.age >= 4 * (s.village.guest ? 2 : 1)) { m.fire(w); s.rep = Math.min(100, s.rep + 1); m.on("bye", w); } }
      if (w.k !== "drunk" || w.st || gentle) return;
      if (s.crew.some(function (q) { return q.k === "aunt" && q.job === w.job; })) return;
      var u = Math.random() / dt;
      if (u < 1 / 900 && w.age > .5) { var x = Math.min(s.money * .1, m.chain().income * 90); m.fire(w); if (s.village.tavern) x = 0; s.money -= x; m.on("ran", [w, x]); }
      else if (u < 1 / 900 + 1 / 200) { w.st = "away"; w.t = 45; m.on("away", w); }
      else if (u < 1 / 900 + 1 / 200 + 1 / 80) { w.st = "nap"; w.t = 90; m.on("nap", w); }
    });
  };
  /* ---- the land ---- */
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; }
  P.next = function (i) { var o = [], c = i % 4, w = Math.floor(i / 4); if (c > 0) o.push(i - 1); if (c < 3) o.push(i + 1); if (w > 0) o.push(i - 4); if (w < 2) o.push(i + 4); return o; };
  P.reach = function (i) { var s = this.s; return this.next(i).some(function (j) { return s.land[D.plots[j].id]; }); };
  /* everything that decides what one plot gives */
  P.plotInfo = function (i) {
    var d = D.plots[i], s = this.s, p = s.land[d.id]; if (!p) return null; var care = find(D.cares, p.care), way = find(D.spacings, p.way), bees = 0, drift = 0, self = this;
    this.next(i).forEach(function (j) { var q = s.land[D.plots[j].id]; if (!q || !q.v) return; if (q.care === "org" && q.conv <= 0) bees++; if (q.care === "spray" && !s.lab.done.hedges) drift++; });
    var fit = p.v === d.likes, rate = care.soil + (p.v ? way.soil : 0); if (p.care === "org" && drift) rate = Math.min(0, rate); if (p.care === "rest" && !p.v) rate = care.soil;
    if (rate > 0 && s.lab.done.worms) rate *= 1.5;
    var y = p.v ? d.size * p.grown * p.soil * care.yield * way.yield * (fit ? 1.25 : 1) * (1 + .1 * bees) * (1 + .1 * p.old) * (p.care === "org" ? s.org.luck : 1) : 0;
    return { d: d, p: p, care: care, way: way, bees: bees, drift: drift, fit: fit, rate: rate, yield: y };
  };
  P.landInfo = function () {
    if (this._land) return this._land; var o = { sum: 0, org: 0, label: 0, spray: 0, soil: 0, v: {}, n: 0 }, area = 0;
    for (var i = 0; i < 12; i++) { var q = this.plotInfo(i); if (!q) continue; o.n++; area += q.d.size; o.soil += q.p.soil * q.d.size; o.sum += q.yield; if (!q.p.v) continue; o.v[q.p.v] = (o.v[q.p.v] || 0) + q.yield; if (q.p.care === "org") { o.org += q.yield; if (q.p.conv <= 0 && !q.drift) o.label += q.yield; } if (q.p.care === "spray") o.spray += q.yield; }
    var t = o.sum || 1; for (var k in o.v) o.v[k] /= t; o.org /= t; o.label /= t; o.spray /= t; o.soil /= area || 1; o.sum = Math.max(.06, o.sum); return this._land = o;
  };
  P.landStep = function (dt, gentle) {
    var s = this.s, part = dt / SEASON; this._land = null;
    for (var i = 0; i < 12; i++) {
      var q = this.plotInfo(i); if (!q) continue; var p = q.p, was = p.soil, to = q.care.to;
      if (p.v) p.grown = Math.min(1, p.grown + part / q.way.grow * (.4 + .6 * Math.min(1, p.soil)));
      if (q.rate > 0) p.soil = p.soil >= to ? p.soil : Math.min(to, p.soil + q.rate * part); else if (q.rate < 0) { var low = p.care === "spray" ? 0 : p.care === "org" ? .8 : p.way === "hedge" ? .45 : to; p.soil = p.soil <= low ? p.soil : Math.max(low, p.soil + q.rate * part); }
      if (gentle) p.soil = Math.max(p.soil, Math.min(was, .12));
      if (p.care === "org" && p.v && p.conv > 0 && !q.drift && (p.conv -= dt) <= 0) { p.conv = 0; s.st.labels++; this.on("label", q.d); }
      if (p.care === "spray" && was > .4 && p.soil <= .4) this.on("tired", q.d);
      if (p.soil <= .03 && p.v) { p.v = ""; p.grown = 0; p.old = 0; p.care = "rest"; this.on("dead", q.d); }
    }
    this._land = null;
  };
  P.buyPlot = function (i) { var d = D.plots[i]; if (this.s.land[d.id] || !this.reach(i) || d.cost > this.s.money) return false; this.s.money -= d.cost; this.s.land[d.id] = { v: "", way: "old", care: "rest", grown: 0, soil: d.soil, conv: CONVERT, old: 0 }; this.calc(); return true; };
  P.plantCost = function (i) { return Math.round(Math.max(400, D.plots[i].cost * .12)); };
  P.plant = function (i, v, way) {
    var p = this.s.land[D.plots[i].id], c = this.plantCost(i); if (!p || c > this.s.money || p.soil < .3) return false; this.s.money -= c;
    p.grown = p.v && this.s.heir.h6 ? p.grown / 2 : 0; if (!p.v && p.care === "rest") p.care = "conv"; p.v = v; p.way = way; p.old = 0; this.calc(); return true;
  };
  P.treat = function (i, care) { var p = this.s.land[D.plots[i].id]; if (!p || p.care === care) return false; p.care = care; p.conv = CONVERT; if (care === "org" && !this.s.org.on) { this.s.org.luck = this.roll(); this.s.org.sub = 0; } this.calc(); return true; };
  P.season = function () { return Math.floor(this.s.clock / SEASON) % 4; };
  P.seasonPart = function () { return (this.s.clock % SEASON) / SEASON; };
  P.seasonLeft = function () { return SEASON - this.s.clock % SEASON; };
  P.grade = function () { var a = this.s.acid; return a <= .8 ? "Extra virgin" : a <= 2 ? "Virgin" : "Lamp oil"; };
  P.gradeMult = function (a, c) { if (!this.s.quality) return 1; if (c === "pills") return 1.25; if (c === "super") return a > 2 ? .5 : 1.25; if (c === "deli") return a <= .8 ? 1.25 + Math.min(1, (.8 - a) / .7) * 1.7 : .5; return a <= .8 ? 1.25 + Math.min(1, (.8 - a) / .7) * .85 : a <= 2 ? 1 : .5; };
  /* litres a second the market can take */
  P.sellRate = function () { return this.rate[3] * SELL_L; };
  /* the slowest automated stage, and what the whole chain earns */
  P.chain = function () {
    var r = [this.rate[0], this.rate[1] * Math.min(1, this.climb), this.rate[2], this.rate[3] * SELL_L / this.f.yield], m = Math.min.apply(null, r);
    return { kg: m, stage: r.indexOf(m), income: m * this.f.yield * this.priceNow * this.f.keep, r: r };
  };

  P.cost = function (b, k) {
    k = k || 1; var n = this.count(b.id), c = b.cost * (this.s.heir.h10 ? .9 : 1);
    return Math.ceil(c * Math.pow(GROW, n) * (Math.pow(GROW, k) - 1) / (GROW - 1));
  };
  P.maxBuy = function (b) {
    var c = b.cost * (this.s.heir.h10 ? .9 : 1) * Math.pow(GROW, this.count(b.id));
    var k = Math.max(0, Math.floor(Math.log(this.s.money * (GROW - 1) / c + 1) / Math.log(GROW)));
    while (k > 0 && this.cost(b, k) > this.s.money) k--;
    return k;
  };
  P.buy = function (b, k) {
    var c = this.cost(b, k); if (!k || c > this.s.money) return false;
    this.s.money -= c; this.s.n[b.id] = this.count(b.id) + k; this.calc(); return true;
  };
  P.upVisible = function (u) {
    if (this.s.up[u.id]) return false;
    return u.b ? this.count(u.b) >= u.need : this.s.run >= u.cost * .35;
  };
  P.buyUp = function (u) {
    if (this.s.up[u.id] || u.cost > this.s.money) return false;
    this.s.money -= u.cost; this.s.up[u.id] = 1; this.calc(); return true;
  };
  P.earn = function (x) { this.s.money += x; this.s.run += x; this.s.total += x; };

  /* one tap on a stage; returns what moved (kg, kg, L, euros), 0 when there was nothing to move */
  P.tapPower = function (k) { return (k === 0 ? 1 : 5) * this.f.tap * this.f.tapBuff * Math.max(1, this.f.all) + this.f.tapPct * this.rate[k] * this.f.tapBuff; };
  P.tap = function (k, up) {
    var s = this.s, p = this.tapPower(k), x; s.st.taps++;
    if (k === 0) { x = Math.min(p, Math.max(0, this.netCap - s.nets)); s.nets += x; s.st.kg += x; return x; }
    if (k === 1) { /* up the hill to the tractor, or on to the mill; whichever leg has something to carry */
      var a = Math.min(p, s.nets, Math.max(0, this.lotCap - s.lot)), b = Math.min(p, s.lot, Math.max(0, this.yardCap - s.yard)); if (up ? a > 0 : !(b > 0)) { this.leg = 0; s.nets -= a; s.lot += a; return a; } this.leg = 1; s.lot -= b; s.yard += b; return b;
    }
    if (k === 2) { x = Math.min(p, s.yard, Math.max(0, this.tankCap - s.oil) / this.f.yield); s.yard -= x; x *= this.f.yield; s.oil += x; s.st.litres += x; return x; }
    x = Math.min(p * SELL_L, s.oil); s.oil -= x; this.earn(x * this.priceNow); return x * this.priceNow;
  };

  P.buff = function (id, name, secs, fx) {
    var s = this.s; s.buffs = s.buffs.filter(function (b) { return b.id !== id; });
    s.buffs.push({ id: id, name: name, t: secs, max: secs, fx: fx }); this.calc();
  };

  P.tick = function (dt) {
    var s = this.s, f = this.f, r = this.rate, x, y, i;
    s.clock += dt; s.st.time += dt;
    if (Math.floor((s.clock - dt) / (SEASON * 4)) < Math.floor(s.clock / (SEASON * 4))) s.st.years++;
    this.labStep(dt); this.folkStep(dt);
    if (s.org.on) {
      s.org.sub += this.help() * dt;
    }
    if (Math.floor((s.clock - dt) / SEASON) < Math.floor(s.clock / SEASON) && s.org.on) { x = s.org.sub; s.org.sub = 0; s.org.luck = this.roll(); s.st.subs++; this.earn(x); this.calc(); this.on("subsidy", x); }
    /* orders first, then the market */
    var litres = this.sellRate() * dt, got = 0, slots = s.orders.filter(function (o) { return o.on; });
    for (i = 0; i < slots.length; i++) {
      var o = slots[i];
      if (o.acid && s.acid > o.acid) continue;
      x = Math.min(o.litres - o.have, s.oil); o.have += x; s.oil -= x;
      if (o.have >= o.litres - 1e-6) this.fill(o);
    }
    var holding = s.hold || (s.broker && f.broker && this.wave() < .97 && s.oil < this.tankCap * .97);
    this.holding = holding;
    x = holding ? 0 : Math.min(s.oil, litres); s.oil -= x; got = x * this.priceNow * f.keep; this.earn(got);
    y = Math.min(s.yard, r[2] * dt, Math.max(0, this.tankCap - s.oil) / f.yield); s.yard -= y; s.oil += y * f.yield; s.st.litres += y * f.yield;
    var h = Math.min(s.lot, r[1] * dt, Math.max(0, this.yardCap - s.yard)); s.lot -= h; s.yard += h;
    x = Math.min(s.nets, r[1] * this.climb * dt, Math.max(0, this.lotCap - s.lot)); s.nets -= x; s.lot += x;
    var p = Math.min(r[0] * dt, Math.max(0, this.netCap - s.nets)); s.nets += p; s.st.kg += p;
    var k = Math.min(1, dt / 4), fl = this.flow;
    fl[0] += (p / dt - fl[0]) * k; fl[1] += (h / dt - fl[1]) * k; fl[2] += (y * f.yield / dt - fl[2]) * k; fl[3] += (got / dt - fl[3]) * k;
    /* freshness: how long olives wait before the press */
    if (!s.quality && s.total > 1500) { s.quality = true; this.on("quality"); }
    if (s.quality) {
      var w = (r[1] > 0 ? s.nets / (r[1] * Math.min(1, this.climb)) + s.lot / r[1] : 0) + (r[2] > 0 ? s.yard / r[2] : 0);
      this.wait = w;
      var goal = Math.max(.1, .8 - f.acid + Math.max(0, w - 20) / (240 * f.fresh));
      goal = Math.min(goal, 3);
      s.acid += (goal - s.acid) * Math.min(1, dt / 15);
    }
    for (i = s.buffs.length - 1; i >= 0; i--) { s.buffs[i].t -= dt; if (s.buffs[i].t <= 0) s.buffs.splice(i, 1); }
    for (i = 0; i < 4; i++) if (s.ready[i] > 0) s.ready[i] -= dt;
    for (i = s.orders.length - 1; i >= 0; i--) { var q = s.orders[i]; q.t -= dt; if (q.t <= 0) { s.orders.splice(i, 1); if (q.on) this.on("lost", q); } }
    if (s.fly > 0) s.fly -= dt;
    this.acc += dt;
    if (this.acc >= .25) { this.slow(this.acc); this.acc = 0; }
  };

  P.slow = function (dt) {
    var s = this.s, self = this;
    /* the price wanders and comes back */
    s.waveV += (-.012 * (s.wave - 1) - .09 * s.waveV) * dt + (Math.random() - .5) * .022 * Math.sqrt(dt);
    s.wave = Math.max(.6, Math.min(1.7, s.wave + s.waveV * dt));
    this.histT = (this.histT || 0) + dt;
    if (this.histT > 3) { this.histT = 0; s.hist.push(+s.wave.toFixed(3)); if (s.hist.length > 60) s.hist.shift(); }
    this.landStep(dt); this.calc();
    if (s.lab.done.deals) s.orders.forEach(function (o) { if (!o.on && (!o.acid || s.acid <= o.acid)) self.accept(o); });
    if (s.lab.done.steward && s.lab.auto && (this.stT = (this.stT || 0) + dt) > 1.5) { this.stT = 0; for (var z = 0; z < 5; z++) { var b = this.advice(); if (!b || this.cost(b) > s.money * .1) break; this.buy(b, 1); } }
    if (this.chain().kg > 0 && s.total > 800) {
      s.nextOrder -= dt;
      if (s.nextOrder <= 0) { s.nextOrder = 50 + Math.random() * 60; if (s.orders.length < 4) { s.orders.push(this.newOrder()); this.on("order"); } }
    }
    D.achievements.forEach(function (a) { if (!s.ach[a.id] && a.test(self)) { s.ach[a.id] = 1; self.on("ach", a); self.calc(); } });
  };

  P.newOrder = function () {
    var made = Math.max(this.rate[2], .5) , c = this.chain(), lps = Math.max(c.kg, made * .3) * this.f.yield;
    var L = lps * (45 + Math.random() * 150), k = 1.7 + Math.random() * 1.3, cu = D.customers[Math.floor(Math.random() * D.customers.length)];
    var acid = this.s.quality && Math.random() < .4 ? Math.max(.2, Math.round((this.s.acid + (Math.random() - .35) * .25) * 10) / 10) : 0;
    if (acid > .8) acid = .8;
    if (acid) k *= 1.35;
    var m = Math.pow(10, Math.max(0, Math.floor(Math.log10(L)) - 1)); L = Math.max(5, Math.ceil(L / m) * m);
    return { who: cu[0], why: cu[1], litres: L, have: 0, pay: L * BASE_PRICE * this.f.price * Math.max(1, this.gradeMult(this.s.acid)) * k, k: k, acid: acid, t: 420, on: false };
  };
  P.slots = function () { return this.s.heir.h5 ? 2 : 1; };
  P.accept = function (o) { if (this.s.orders.filter(function (q) { return q.on; }).length >= this.slots()) return false; o.on = true; o.t = Math.max(o.t, 360); return true; };
  P.fill = function (o) {
    var s = this.s; this.earn(o.pay); s.rep++; s.st.orders++; s.orders.splice(s.orders.indexOf(o), 1); this.on("filled", o);
  };

  /* golden olives */
  P.golden = function () {
    var s = this.s, L = this.f.last, c = this.chain(), r = Math.random(); s.st.gold++;
    if (r < .34) { this.buff("frenzy", "Bumper crop", 45 * L, { all: 5 }); return ["Bumper crop", "Everything works 5 times faster"]; }
    if (r < .62) { var x = Math.max(25, Math.min(s.money * .15 + 20, c.income * 900), c.income * 120); this.earn(x); return ["Found in the cellar", x]; }
    if (r < .82) { this.buff("novo", "Azeite novo", 50 * L, { price: 3 }); return ["Azeite novo", "Oil sells for 3 times as much"]; }
    this.buff("festa", "Village party", 20 * L, { tapBuff: 15 }); return ["Village party", "Taps do 15 times the work"];
  };

  /* a finished job: score 0..1 */
  var JOB = ["Ripe harvest", "Open road", "Cold press", "Good word"];
  P.job = function (k, score) {
    var s = this.s, c = this.chain(), pay = Math.max(20, c.income * 240) * score;
    s.best[k] = Math.max(s.best[k], score); s.done[k]++; s.ready[k] = 300 * this.f.cool;
    this.earn(pay);
    var fx = k === 3 ? { price: 1 + score } : k === 2 ? { s2: 1 + 1.5 * score, acid: .15 * score } : k === 1 ? { s1: 1 + 2 * score } : { s0: 1 + 2 * score };
    if (score > .15) this.buff("job" + k, JOB[k], 90, fx);
    return pay;
  };

  /* prestige */
  /* a grown child who takes over knows the land already */
  P.heirMult = function () { var m = this; return this.s.kids.some(function (k) { return m.kidStage(k) === "son"; }) ? 1.15 : 1; };
  P.rootsFor = function () { return Math.floor(Math.pow(this.s.run / 1e9, .3) * this.heirMult() + 1e-9); };
  P.nextRoot = function () { return Math.pow((this.rootsFor() + 1) / this.heirMult(), 1 / .3) * 1e9; };
  P.handDown = function () {
    var o = this.s, g = this.rootsFor(); if (g < 1) return 0;
    var s = fresh(); s.roots = o.roots + g; s.spent = o.spent; s.heir = o.heir; s.ach = o.ach; s.st = o.st; s.total = o.total; s.gen = o.gen + 1;
    s.best = o.best; s.done = o.done; s.quality = true; s.step = 99; s.clock = o.clock; s.set = o.set; s.lab = o.lab; s.land = o.land; s.village = o.village; s.hill = o.hill; s.mix = o.mix; s.uid = o.uid; s.org.luck = o.org.luck; for (var q in s.land) { var pl = s.land[q]; if (pl.v && pl.grown >= 1 && pl.soil > .5) pl.old = Math.min(5, pl.old + 1); } s.wave = o.wave; s.hist = o.hist;
    if (o.heir.h4) s.rep = o.rep;
    if (o.heir.h1) s.money = 2000;
    this.s = s; this.calc(); return g;
  };
  P.buyHeir = function (h) { if (this.s.heir[h.id] || this.rootsLeft() < h.cost) return false; this.s.heir[h.id] = 1; this.s.spent += h.cost; if (h.id === "h1") this.s.money += 2000; this.calc(); return true; };
  /* time away: the slowest stage sets the pace */
  P.away = function (secs) {
    var s = this.s, t = Math.min(secs, 12 * 3600), i; s.st.away = Math.max(s.st.away, secs);
    this.labStep(secs); this.folkStep(Math.min(secs, SEASON * 4), true); s.crew.forEach(function (w) { w.st = ""; }); s.buffs = []; s.fly = 0; this.landStep(Math.min(secs, SEASON * 3), true); if (s.org.on) s.org.luck = .9; s.orders = s.orders.filter(function (o) { return (o.t -= secs) > 0; });
    for (i = 0; i < 4; i++) s.ready[i] = Math.max(0, s.ready[i] - secs);
    this.calc();
    var x = this.chain().income / this.wave() * (1 + HELP * this.landInfo().org) * (s.hold ? 0 : 1) * t * (s.heir.h3 ? .8 : .5);
    this.earn(x); return x;
  };
  P.save = function () { this.s.last = Date.now(); return JSON.stringify(this.s); };
  P.load = function (txt) {
    var o = JSON.parse(txt), s = fresh(), k; if (!o || o.v !== 1 || typeof o.money !== "number" || !isFinite(o.money)) throw new Error("not a save");
    for (k in o) if (k !== "st") s[k] = o[k];
    for (k in o.st) s.st[k] = o.st[k];
    if (!o.mix) { s.mix = {}; s.mix[o.chan || "market"] = D.CRATES; delete s.chan; delete s.chanT; }
    if (!o.land) { s.land.home.v = (o.cult || ["galega"])[0]; if (o.org && o.org.on) { s.land.home.care = "org"; s.land.home.conv = o.org.conv; } delete s.cult; }
    this.s = s; this.calc(); return s;
  };
  P.reset = function () { this.s = fresh(); this.calc(); };

  root.OlvGame = Game;
})(typeof window !== "undefined" ? window : globalThis);
