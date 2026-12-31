// a tree that somebody else is picking, or that somebody left: the same net, the same stick and shakers, the same olives as when you pick (harvest.js). sim.js only knows how many kilos hang and lie;
// here every one of them hangs, falls and lies somewhere. world.js moves the body: plan() says where it should be, act() what it does there. All places are counted from the foot of the tree
import * as T from "./three.js?v=3"; import { rng, clamp, smooth } from "./util.js?h=146"; import { gridLand, onLand, top } from "./land.js?h=146"; import { made } from "./tree.js?h=146"; import { Net, Cover, pressTex, LEN } from "./net.js?h=146"; import { Bits, HANG, LOOSE, REST, WAIT, FLY, GONE, RAD } from "./bits.js?h=146"; import { keep, restore } from "./keep.js?h=146"; import { bucket, swung, SHK, CAP } from "./tools.js?h=146";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), R = LEN / 2, LO = .78, DX = [-1, 1, -1, 1], DZ = [-1, -1, 1, 1], S2 = Math.SQRT1_2, cp = V(), tmp = V(), hand = V(), idle = V(), tip = V(), right = V(), down = s => s === LOOSE || s === REST || s === WAIT;
let far = null; const farOlive = () => far || (far = new T.OctahedronGeometry(RAD * 1.15).scale(1, 1.3, 1));
/* how long each part of the way round takes, seen as a share: opening (to a corner, out with it, twice), drawing in (to a corner, along the edge, twice) */
const OUT = [.9, 1.2, 1.6, 1.2], IN = [1.2, 1.3, .9, 1.4], part = (W, f) => { if (f >= .9999) return [W.length, 0]; let s = W.reduce((a, b) => a + b) * clamp(f); for (let i = 0; i < W.length; i++) { if (s < W[i]) return [i, s / W[i]]; s -= W[i]; } return [W.length, 0]; };
export class Crew {
  constructor(o) {
    const { t, D } = made(o.seed), N = o.lie ? o.lie.n : Math.max(300, Math.round(D.O.length * clamp((o.kg + o.net) / o.full))), s = o.size, q = new T.Quaternion().setFromAxisAngle(UP, o.turn), m = new T.Matrix4().compose(V(), q, V(s, s, s)), at = i => t.nodes[i].p.clone().applyMatrix4(m), g = this.g = new T.Group(); g.position.copy(o.pos); g.visible = false; o.scene.add(g); this.size = s; this.turn = o.turn; this.rnd = rng(o.seed + 3); this.t = 0; this.ready = false; this.near = true; this.land = gridLand(o.height);
    onLand(this.land, () => {
      const n6 = at(6), r5 = t.nodes[5].r * s, trunk = this.trunk = { x: n6.x, z: n6.z, r: r5 * 1.15 + .03 }; this.net = new Net(g, trunk); this.tex = pressTex(); this.cover = new Cover([this.net], this.tex);
      const B = this.B = new Bits(g, D.O.slice(0, N).map(n => { tmp.set(n.x, n.y, n.z).applyMatrix4(m); return { x: tmp.x, y: tmp.y, z: tmp.z }; }), o.seed, 200, 20, o.plump || 1, /* somebody else's olives, some metres away: the simplest form. They were 280,000 triangles before */ 0); B.om.castShadow = false; this.fine = B.om.geometry; for (const n of t.nodes) if (n.par >= 0 && n.r * s > .02) { const a = t.nodes[n.par].p.clone().applyMatrix4(m), d = n.p.clone().applyMatrix4(m).sub(a); B.limbs.push({ a, d, r: n.r * s, l2: d.lengthSq() }); } B.low = .25; B.trunk = { x: trunk.x, z: trunk.z, r: r5 * 1.1, top: .3 };
      if (o.net > 0 || o.lie) restore(B, this.net, this.cover, o.lie, o.net / (o.kg + o.net || 1), o.seed); else { this.net.set(0); this.cover.build(); } this.unit = (o.kg + o.net) / Math.max(1, this.count(HANG) + this.lying()) || o.full / N;
      this.pail = bucket(B); this.pail.visible = false; g.add(this.pail); this.out = new Set(); B.landed = i => { if (this.out.has(i)) { /* a leaf that was thrown out */ B.st[i] = REST; B.net[i] = 0; B.y[i] = Math.max(top(B.x[i], B.z[i]), this.cover.over(B.x[i], B.z[i])) + .006; B.align(i, 0, 1, 0, 1); return; } (i < B.N ? this.pail.got : this.pail.dirt).push(i); this.pail.stale = true; };
    });
    /* what the leaves and branches of the tree next to you feel, in the tree's own places (grove.js) */ this.sway = { uHit: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)), uDir: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 99)), uShake: new T.Vector4(0, -99, 0, 0) }; this.blow = 0; this.stage = ""; this.swing = null;
  }
  count(s) { const { B } = this; let n = 0; for (let i = 0; i < B.N; i++) if (B.st[i] === s) n++; return n; }
  lying() { const { B } = this; let n = 0; for (let i = 0; i < B.N; i++) if (down(B.st[i])) n++; return n; }
  /* which olives hang, for the valley, which draws them when you are further away */
  up() { const { B } = this, a = this.mask || (this.mask = new Uint8Array(B.N)); for (let i = 0; i < B.N; i++) a[i] = B.st[i] === HANG ? 1 : 0; return a; }
  /* close by it draws the hanging ones itself, each in its own size */
  close(d) { const n = d < (this.near ? 16 : 14); if (n === this.near) return false; const { B } = this; this.near = n; B.hide = !n; for (let i = 0; i < B.N; i++) if (B.st[i] === HANG) B.put(i); if (!n) { const f = farOlive().clone(); f.setAttribute("iflex", B.iflex); B.om.geometry = this.rough = this.rough || f; } else B.om.geometry = this.fine; B.dirty = true; return true; }
  corner(k, r) { return [this.trunk.x + DX[k] * S2 * r, this.trunk.z + DZ[k] * S2 * r]; }
  nearest(x, z) { let b = 0, bd = -1e9; for (let k = 0; k < 4; k++) { const d = x * DX[k] + z * DZ[k]; if (d > bd) { bd = d; b = k; } } return b; }
  /* on the way somewhere, never through the trunk */
  way(a, b, f, out) { let x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; const dx = x - this.trunk.x, dz = z - this.trunk.z, d = Math.hypot(dx, dz) + 1e-5, m = this.trunk.r + .42; if (d < m) { x += dx / d * (m - d); z += dz / d * (m - d); } out.x = x; out.z = z; out.a = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }
  /* ---- where the body goes. w: the person, t: the tree of sim.js, x, z: where the body is ---- */
  plan(w, t, x, z, dt) { return onLand(this.land, () => {
    const to = this.to || (this.to = { x, z, a: 0, hold: 0 }), { net, B } = this; to.hold = 0; to.low = false; this.w = w; this.dt = dt; const st = w.st === "nap" ? "beat" : w.st; if (this.stage !== st) { this.stage = st; this.from = [x, z]; this.at = -1; if (st === "net") { const k = this.home = this.nearest(x, z); if (net.out <= 0 && net.wide <= 0) net.half(x, z); this.order = [k, k ^ 1, k ^ 3, k ^ 2].filter(q => net.outs[q] < 1); if (this.order.length !== 2) this.order = [k, k ^ 1]; } if (this.home === undefined) this.home = this.nearest(x, z); if (st === "gather") { const h = this.home; this.order = [h ^ 3, h ^ 2]; this.net0 = 0; } if (st === "beat") { net.release(); if (net.did.length || net.part) { net.part = null; net.spread(); net.slots = net.mound = null; } else if (!net.opening) for (let k = 0; k < 4; k++) net.outs[k] = 1; net.awake = 40; this.spot = null; } this.swing = null; this.hum = null; }
    if (!this.pail.visible) { const [a, b] = this.corner(this.home, 4.7); this.pail.at(a, b, this.cover); this.pail.visible = true; }
    if (st === "net") this.open(w, to, dt); else if (st === "beat") this.beat(w, t, x, z, dt, to); else if (st === "gather") this.gather(w, t, dt, to); return to; }); }
  /* the net is walked out by its four corners */
  open(w, to, dt) {
    const { net, order } = this, [i, u] = part(OUT, 1 - w.t / Math.max(w.len || w.t, .1)), k = order[i >> 1], y = to.y || 0; for (let j = 0; j < i >> 1; j++) if (net.outs[order[j]] < 1) { net.outs[order[j]] = 1; net.release(); net.awake = 40; } if (i >= OUT.length) { for (let k = 0; k < 4; k++) if (net.outs[k] < 1) { net.outs[k] = 1; net.awake = 40; } return; }
    if (i % 2 === 0) { this.way(i ? this.corner(order[(i >> 1) - 1], 3.9) : this.from, this.corner(k, .85), u, to); return; }
    const r = .85 + u * 3.05, [x, z] = this.corner(k, r), [hx, hz] = this.corner(k, r + .4); to.x = x; to.z = z; to.a = Math.atan2(DX[k], DZ[k]); to.hold = .45; net.outs[k] = Math.max(net.outs[k], clamp(((r + .4) * S2 - LO) / (R - LO))); net.pull(k, hx, hz, top(x, z) + .8, dt);
  }
  /* hits and shakes until as many hang as sim.js says */
  beat(w, t, x, z, dt, to) {
    const { B } = this; let need = this.count(HANG) - Math.round(t.kg / this.unit); if (need > 700) { for (let i = 0; i < B.N && need > 100; i++) if (B.st[i] === HANG && this.rnd() < .5) { B.loosen(i, 0, 0, 0, this.rnd()); need--; } } this.need = need;
    if (!this.spot || !this.swing && !(this.hum && this.hum.t > 0) && --this.left < 0 && this.arrived) this.choose(x, z); const s = this.spot; if (!s) return; to.x = s.x; to.z = s.z; to.a = Math.atan2(s.p.x - x, s.p.z - z); to.aim = true; this.arrived = Math.hypot(s.x - x, s.z - z) < .35; if (w.st === "nap") return;
    if (this.tier) { const h = this.hum; if (!h && this.arrived) this.hum = { p: s.g, t: 2 + this.rnd() * 1.5, n: 0 }; else if (h) { h.t -= dt; if ((h.n -= dt) < 0) { h.n = .1; if (need > 0) this.knock(s.p, Math.min(need, 6 + Math.ceil(need * .22)), 0, -.3, 0, .5); if (this.rnd() < .3) this.leaf(s.p); } if (h.t < 0) { this.hum = null; this.left = 0; } } }
    else if (this.swing) { const b = this.swing.t; this.swing.t += dt; if (b < .17 && this.swing.t >= .17) { const side = this.swing.side, a = to.a, dx = Math.sin(a) * .35 + Math.cos(a) * side * .8, dz = Math.cos(a) * .35 - Math.sin(a) * side * .8, l = Math.hypot(dx, .25, dz); this.knock(s.p, Math.min(need, 420), dx / l, -.25 / l, dz / l, 1); this.struck(s.p, dx / l, -.25 / l, dz / l); for (let i = 0; i < 2; i++) if (this.rnd() < .7) this.leaf(s.p); this.hit = true; } if (this.swing.t > .5) this.swing = null; }
    else if (need > 12 && this.arrived) this.swing = { t: 0, side: this.rnd() < .5 ? 1 : -1 };
  }
  /* where most of them still hang, not far from here */
  choose(x, z) {
    const { B, rnd } = this, l = []; for (let i = 0; i < B.N; i++) if (B.st[i] === HANG) l.push(i); if (!l.length) return; let b = -1, bs = -1e9; for (let n = 0; n < 26; n++) { const i = l[rnd() * l.length | 0], px = B.x[i], py = B.y[i], pz = B.z[i]; let c = 0; for (let j = 0; j < l.length; j += 3) { const k = l[j]; if ((B.x[k] - px) ** 2 + (B.y[k] - py) ** 2 + (B.z[k] - pz) ** 2 < .3) c++; } const r = Math.hypot(px, pz) + .1, q = c - Math.max(0, py - 3.1) * 90 - Math.hypot(px / r * 2.6 - x, pz / r * 2.6 - z) * 9; if (q > bs) { bs = q; b = i; } }
    const p = V(B.x[b], B.y[b], B.z[b]), r = Math.hypot(p.x, p.z) + 1e-3, a = r < .4 ? Math.atan2(x, z) : Math.atan2(p.x, p.z), d = clamp(r + 1.05, 1.5, 3.2); /* the hook of the shaker sits on a branch */ let g = p, gd = .5; if (this.tier) for (const q of B.limbs) { const f = clamp(tmp.copy(p).sub(q.a).dot(q.d) / q.l2), e = tmp.copy(q.a).addScaledVector(q.d, f).distanceTo(p); if (e < gd) { gd = e; g = tmp.clone(); } }
    this.spot = { p, g, x: Math.sin(a) * d, z: Math.cos(a) * d }; this.left = this.tier ? 0 : 3 + (rnd() * 3 | 0); this.arrived = false;
  }
  knock(p, n, dx, dy, dz, f) { if (n <= 0) return; const { B, rnd } = this, l = []; for (let i = 0; i < B.N; i++) if (B.st[i] === HANG) l.push([(B.x[i] - p.x) ** 2 + (B.y[i] - p.y) ** 2 + (B.z[i] - p.z) ** 2, i]); l.sort((a, b) => a[0] - b[0]); for (const [, i] of l.slice(0, n)) B.loosen(i, dx * f + (rnd() - .5) * .9, dy * f + (rnd() - .3) * .8, dz * f + (rnd() - .5) * .9, .02 + rnd() * rnd() * .45); }
  leaf(p) { const r = this.rnd; this.B.spawn(r() < .08 ? 1 : 0, p.x + r() - .5, p.y + r() * .4 - .2, p.z + r() - .5, r() - .5, .2, r() - .5); }
  /* seen from the tree itself */ own(p, v) { const c = Math.cos(this.turn), s = Math.sin(this.turn); return v.set((p.x * c - p.z * s) / this.size, p.y / this.size, (p.x * s + p.z * c) / this.size, v.w); }
  struck(p, dx, dy, dz) { const i = this.blow++ % 4, h = this.sway.uHit[i], d = this.sway.uDir[i]; this.own(p, h); h.w = .085; this.own({ x: dx, y: dy, z: dz }, d); d.w = 0; }
  /* two corners, one after the other, then kneeling at the heap */
  gather(w, t, dt, to) {
    const { net, B, cover, order } = this, [i, u] = part(IN, (1 - Math.max(0, w.t) / Math.max(w.len || w.t, .1)) / .88);
    while (net.did.length < (i >> 1) * 2) { const k = order[net.did.length >> 1]; if (!net.part && !net.choices().includes(k)) break; const q = net.begin(k); if (q.last && !net.slots) net.gather(B, cover); net.finish(); net.release(); this.stop(); }
    if (i >= IN.length) return this.sort(w, t, dt, to); const k = order[i >> 1]; if (this.at !== i) { this.at = i; if (i % 2 === 0) this.from = [to.x, to.z]; }
    if (i % 2 === 0) { const a = i >> 1, ax = a, [x, z] = [this.trunk.x + DX[k] * R, this.trunk.z + DZ[k] * R]; this.way(this.from, [x + (ax !== 1 ? DX[k] * .4 : 0), z + (ax !== 0 ? DZ[k] * .4 : 0)], u, to); return; }
    if (!net.part) { if (!net.choices().includes(k)) return; const q = net.begin(k); if (q.last) net.gather(B, cover); } const q = net.part; q.u = Math.max(q.u, u); net.fold(q, q.u); net.hand(cp, 0); const x0 = cp.x, z0 = cp.z; net.hand(cp, 1); const dx = q.ax === 1 ? 0 : -DX[q.k], dz = q.ax === 0 ? 0 : -DZ[q.k], l = Math.hypot(dx, dz); net.hand(cp, q.u); to.x = cp.x - dx / l * .4; to.z = cp.z - dz / l * .4; to.a = Math.atan2(dx, dz); to.hold = .55 + .45 * q.u; net.hold(q.k, cp.x, cp.z, top(to.x, to.z) + 1, cp.x, cp.z, dt);
  }
  stop() { this.last = null; }
  /* in the clicker the net moves by itself, by the same steps and as fast as at your tree (tug and draw_ in net.js; Samuel, 30 December 2026: "The animations for folding, for beating the tree, for unfolding the net, they're still not the same as when I do it"). c: the net in units.js: on, fold and up say how far it is, end that it is time to fold it, turn at which corner the heap comes to lie */
  self(c, dt) { return onLand(this.land, () => {
    const { net, B, cover, pail } = this, H = [3, 1, 0, 2]; if (!this.begun) { this.begun = true; this.fresh = net.wide <= 0; if (net.did.length) c.turn = [2, 1, 3, 0][net.heaped ? net.did[3] : net.did[0] ^ 3]; } this.age = (this.age || 0) + dt; if (this.fresh && this.age < .5) { const s = smooth(0, .4, this.age); net.mesh.scale.set(s, s, s); net.mesh.position.set(this.trunk.x * (1 - s), 0, this.trunk.z * (1 - s)); }
    if (net.out < 1 && !net.did.length) { if (!this.pullq) { const to = H[c.turn], k = [to, to ^ 1, to ^ 2, to ^ 3].find(k => net.outs[k] < 1); this.pullq = { k, t: 0, from: net.outs[k] }; } if (net.tug(this.pullq, dt * 1.7)) { this.pullq = null; net.fling = 0; } c.on = Math.min(.999, net.outs.reduce((a, b) => a + b) / 4); return; }
    c.on = 1; if (!c.end) return; if (!net.heaped) { if (!net.part) { const to = H[c.turn], q = net.begin(net.did.length ? to ^ 2 : to ^ 3); if (q.last) net.gather(B, cover); } if (net.draw_(dt) && net.part.half === 2) net.finish(); c.fold = Math.min(.95, (net.did.length / 2 + (net.part ? net.part.u : 0)) / 2 * .95 + .001); return; }
    if (!net.slots && !net.mound) net.gather(B, cover); if (net.ease < 1) { c.fold = .97; return; } c.fold = 1; if (!this.pail.visible) { const m = net.mound, a = Math.atan2(m.x - this.trunk.x, m.z - this.trunk.z) + 1.05, r = m.r * .7 + .42; pail.at(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r, cover); pail.visible = true; pail.got = []; pail.dirt = []; pail.stale = true; this.net0 = 0; this.pull = 1; }
    c.up += dt / 3.2; const w = this.w0 || (this.w0 = { load: 0 }), t = this.t0 || (this.t0 = { net: 1 }); t.net = Math.max(0, 1 - c.up * 1.15); if (!this.net0) this.from0 = 1; this.sort(w, t, dt, this.to || (this.to = {})); this.pull = 1;
  }); }
  /* folded and empty: it is drawn together and taken along. s: how much of it is left to see */
  tuck(s) { const m = this.net.mound || this.trunk, q = this.net.mesh; q.scale.set(s, s, s); q.position.set(m.x * (1 - s), top(m.x, m.z) * (1 - s), m.z * (1 - s)); this.pail.visible = false; }
  /* a blow or a shake of somebody at the tree: p where, d which way, strong: a stick, else a machine */
  blow_(kg, p, d, strong) { onLand(this.land, () => { const need = this.count(HANG) - Math.round(kg / this.unit); if (strong) { this.knock(p, Math.min(need, 420), d.x, d.y, d.z, 1); this.struck(p, d.x, d.y, d.z); for (let i = 0; i < 2; i++) if (this.rnd() < .7) this.leaf(p); } else { this.knock(p, Math.min(need, 6 + Math.ceil(need * .22)), 0, -.3, 0, .5); if (this.rnd() < .25) this.leaf(p); } this.B.dirty = true; }); }
  /* where somebody who stands at x, z goes next, and what they hit there. shake: with a machine that takes hold of a branch */
  aim(x, z, shake) { this.tier = shake ? 1 : 0; return onLand(this.land, () => { this.spot = null; this.choose(x, z); this.tier = 0; return this.spot; }); }
  lies() { return this.lying() * this.unit; }
  /* on one knee at the heap: leaves and twigs out, olives into the bucket */
  sort(w, t, dt, to) {
    const { net, B, pail, rnd } = this, m = net.mound; if (!m) return; const a = Math.atan2(m.x - this.trunk.x, m.z - this.trunk.z); to.x = m.x + Math.sin(a) * (m.r * .6 + .5); to.z = m.z + Math.cos(a) * (m.r * .6 + .5); to.a = a + Math.PI; to.low = true;
    if (!this.net0) { this.net0 = Math.max(.01, t.net); this.heap = m.got.filter(i => down(B.st[i])).sort((p, q) => B.y[q] - B.y[p]); this.dirt = m.dirt.slice(); this.n0 = this.heap.length; this.flick = .6; this.pull = 0; this.load = w.load; this.p0 = [pail.position.x, pail.position.z]; }
    if (this.pull < 1) { this.pull = Math.min(1, this.pull + dt / .7); const f = smooth(0, 1, this.pull), b = a + 1.05, r = m.r * .7 + .42; pail.at(this.p0[0] + (m.x + Math.sin(b) * r - this.p0[0]) * f, this.p0[1] + (m.z + Math.cos(b) * r - this.p0[1]) * f, this.cover); return; }
    /* the bucket was full and stands beside the tree now */ if (w.load < this.load - 4) { pail.got = []; pail.dirt = []; pail.stale = true; } this.load = w.load;
    if ((this.flick -= dt) < 0 && this.dirt.length) { this.flick = .16 + rnd() * .22; const i = this.dirt.pop(); if (down(B.st[i])) { const c = a + (rnd() < .5 ? 1 : -1) * (1.2 + rnd() * .9), v = 1 + rnd() * .8; net.slots.delete(i); const r = m.r + .3 + rnd() * .6; this.out.add(i); B.fly(i, m.x + Math.sin(c) * r, B.y[i], m.z + Math.cos(c) * r, .3, .45 * v); } }
    const left = Math.round(this.n0 * clamp(t.net / this.net0)); let n = Math.min(this.heap.length - left, 160); while (n-- > 0) { const i = this.heap.shift(), c = rnd() * 6.3, d = Math.sqrt(rnd()) * .09; net.slots.delete(i); if (pail.got.length >= CAP) { B.st[i] = GONE; B.put(i); continue; } B.fly(i, pail.position.x + Math.cos(c) * d, pail.position.y + (pail.high || .03) + .02, pail.position.z + Math.sin(c) * d, .3 + rnd() * .16, .4 + rnd() * .2); }
  }
  /* ---- what the body does. o: the body, b: its place and direction, M: the movements of people.js. Gives back the pose and the tool with its place ---- */
  act(o, b, move, v, time, M) {
    const to = this.to, sz = o.scale.x || 1, w = this.w; if (to.low && !move) return { p: M.scoop(o, time) }; if (to.hold && this.stage !== "beat") return { p: M.lift(o, time, to.hold, move ? v : 0) };
    const p = move ? M.walk(o, v) : M.stand(time, o, 0); if (this.stage !== "beat") return { p }; const a = b.a, fx = Math.sin(a), fz = Math.cos(a); right.set(-fz, 0, fx); hand.set(b.x + right.x * .2 * sz + fx * .26 * sz, b.y + 1.08 * sz, b.z + right.z * .2 * sz + fz * .26 * sz); idle.set(fx * .4 - right.x * .1, 1, fz * .4 - right.z * .1).normalize(); let slide = 0; const s = this.spot;
    if (this.hum && s) { tip.copy(s.g).sub(hand); slide = clamp(tip.length() - 2.25, -.7, .5) + Math.sin(time * 90) * .006; idle.copy(tip).normalize(); } else if (this.swing && s) { const t = this.swing.t; tip.copy(s.p).sub(hand); const d = tip.length(); swung(idle, tip.normalize(), right, UP, this.swing.side, t); slide = clamp(d - 2.33, -.7, .5) * smooth(0, .15, t) * (1 - smooth(.26, .5, t)); }
    const c = Math.cos(a), n = Math.sin(a), loc = q => { const x = q.x, z = q.z; q.x = x * c - z * n; q.z = x * n + z * c; return q; }; tmp.set(b.x, b.y, b.z); loc(hand.sub(tmp)).divideScalar(sz); loc(idle); M.grip(p, hand, idle, .04, .5); p[8] = -.3 * Math.max(0, idle.y); p[24] = .22; const h = this.h || (this.h = { b: V(), d: V() }); h.d.copy(idle); h.b.copy(hand).addScaledVector(idle, (slide - .12) / sz); return { p, h };
  }
  /* ---- one moment: cloth, olives, leaves ---- */
  step(dt, coarse) {
    if (!(dt > 0)) return; onLand(this.land, () => {
      const { net, B, cover, pail } = this, n = coarse ? 1 : Math.min(3, Math.ceil(dt / .021)), h = Math.min(dt / n, .034); this.t += dt; for (const d of this.sway.uDir) d.w += dt; { const s = this.sway.uShake, on = this.hum && this.spot; if (on) { this.own(this.spot.g, s); s.w = SHK[(this.tier || 1) - 1][2]; } else s.w = 0; }
      for (let i = 0; i < n; i++) { const mv = net.step(h); this.f = (this.f || 0) + 1; if (mv) { if (this.f % 2 === 0 || !cover.old) cover.build(); cover.old = true; if (this.f % 8 === 0) cover.press(B); } else if (cover.old) { cover.build(); cover.old = false; cover.press(B); } if (mv || net.slots && net.ease < 1) net.drive(B, cover, h); if (B.step(h / 2, cover)) B.step(h / 2, cover); }
      if (pail.stale) { pail.stale = false; pail.fill(); } net.draw(); if (B.dirty) { B.flush(); B.dirty = false; } });
  }
  /* the work is done: only the net stays for a while */ rest() { const { B } = this; this.pail.visible = false; for (let i = 0; i < B.n; i++) if (B.st[i] === FLY) { B.st[i] = GONE; B.put(i); } B.dirty = true; }
  keep() { return onLand(this.land, () => keep(this.B, this.net)); }
  dispose() { this.g.removeFromParent(); this.g.traverse(q => { if (q.isMesh) { q.geometry.dispose(); for (const m of [].concat(q.material)) m.dispose(); if (q.customDepthMaterial) q.customDepthMaterial.dispose(); if (q.dispose) q.dispose(); } }); if (this.rough) this.rough.dispose(); this.tex.dispose(); }
}
