// the way of whoever opens and folds a net, step by step: to a corner, throw it out, on to the next one; then along two edges with the cloth in both hands, and to the buckets. The body and the cloth move together here,
// so nothing of a net ever moves without somebody (Samuel, 31 December 2026: "He unfolds the net exactly in the same speed like you... There's no other mechanism"). For the net with all its olives (crew.js) and for the filmed one (reel.js).
// The cloth itself is moved by tug() and draw_() of net.js, as at your own tree. All places are counted from the foot of the tree
import * as T from "./three.js?v=3"; import { top } from "./land.js?h=166";
const CX = [-1, 1, -1, 1], CZ = [-1, -1, 1, 1], RING = [0, 1, 3, 2], STAND = .82, OUT = .42, cp = new T.Vector3(); export const PACE = 2.7;
export class Round {
  /* to: the corner where the heap ends; x, z: where the body is */
  constructor(net, to, x, z, a = 0) { this.net = net; this.to = to; this.at = { x, z, a, go: false, hold: 0, low: false }; this.q = null; this.leg = 0; }
  /* one step towards a place, round the trunk. True when it is there */
  walk(x, z, dt, v = PACE) {
    const p = this.at, { trunk } = this.net, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = v * dt; p.hold = 0; if (d <= m + .02) { p.x = x; p.z = z; p.go = false; return true; }
    let ux = dx / d, uz = dz / d; { /* the trunk is in the way: along its side */ const ox = p.x - trunk.x, oz = p.z - trunk.z, r = Math.hypot(ox, oz) + 1e-5, near = trunk.r + .55, ahead = -(ox * ux + oz * uz); if (r < near + .35 && ahead > 0 && d > ahead * .5) { const s = ox * uz - oz * ux >= 0 ? 1 : -1, tx = oz / r * s, tz = -ox / r * s, k = Math.min(1, Math.max(0, (near + .35 - r) / .35)), g = tx * ux + tz * uz < 0 ? -1 : 1; ux = ux * (1 - k) + tx * g * k; uz = uz * (1 - k) + tz * g * k; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; if (r < near) { ux += ox / r * .3; uz += oz / r * .3; } } }
    p.x += ux * m; p.z += uz * m; p.a = Math.atan2(ux, uz); p.go = true; return false;
  }
  /* the four corners in a circle, the nearest first. per: how many come out with one throw (your lighter nets), fast: how fast (your net levels). True when all of it lies */
  open(dt, per = 1, fast = 1) {
    const { net, at: p } = this; if (net.out >= 1) { p.go = false; p.hold = 0; return true; }
    if (!this.order) { let b = 0, bd = -1e9; RING.forEach((k, i) => { const d = (p.x - net.trunk.x) * CX[k] + (p.z - net.trunk.z) * CZ[k]; if (d > bd) { bd = d; b = i; } }); this.order = [0, 1, 2, 3].map(i => RING[(b + i) % 4]).filter(k => net.outs[k] < 1); this.n = 0; }
    const k = this.order[0]; if (k === undefined) { this.order = null; return false; }
    if (!this.q) { if (this.n % per === 0 && !this.walk(net.trunk.x + CX[k] * STAND, net.trunk.z + CZ[k] * STAND, dt)) return false; this.q = { k, t: 0, from: net.outs[k] }; }
    p.go = false; p.a = Math.atan2(CX[k], CZ[k]); p.hold = .3 + .6 * Math.sin(Math.PI * Math.min(1, this.q.t * 1.15)); if (net.tug(this.q, dt * 1.7 * fast)) { this.q = null; this.order.shift(); this.n++; if (!this.order.length) { this.order = null; net.fling = 0; } } return false;
  }
  /* two edges, one after the other. last: called when the second one begins, the olives get their places in the heap */
  fold(dt, last, fast = 1) {
    const { net, at: p, to } = this; if (net.heaped) { p.go = false; p.hold = 0; return true; }
    if (!net.part) { const l = net.choices(), w = net.did.length ? to ^ 2 : to ^ 1 /* from the front */, k = l.includes(w) ? w : l[0]; if (k === undefined) return false; const ax = net.next(k) === (k ^ 1) ? 0 : 1, R = net.edgeAt; if (!this.walk(net.trunk.x + CX[k] * (R + (ax ? 0 : OUT)), net.trunk.z + CZ[k] * (R + (ax ? OUT : 0)), dt)) return false; const q = net.begin(k); if (q.last && last) last(); }
    const q = net.part, dx = q.ax ? 0 : -CX[q.k], dz = q.ax ? -CZ[q.k] : 0, was = q.u, end = this.rest > 0 ? (this.rest -= dt, false) : net.draw_(dt, fast); if (end && q.half < 2) this.rest = .45 / fast; /* you wait this long between two pulls too (PAUSE in harvest.js); between corners the walk takes longer than that */ net.hand(cp, q.u); p.x = cp.x - dx * OUT; p.z = cp.z - dz * OUT; p.a = Math.atan2(dx, dz); p.go = q.u - was > dt * .12; p.hold = .55 + .45 * q.u; net.hold(q.k, cp.x, cp.z, top(p.x, p.z) + 1, cp.x, cp.z, dt); if (end && q.half === 2) { net.finish(); net.release(); } return false;
  }
  /* fetch the bucket and set it down beside the heap, then on one knee. pail(x, z): where the bucket is now */
  bring(dt, from, pail) {
    const p = this.at, m = this.net.mound, { trunk } = this.net, a = Math.atan2(m.x - trunk.x, m.z - trunk.z), r = m.r * .7 + .42, px = m.x + Math.sin(a + 1.05) * r, pz = m.z + Math.cos(a + 1.05) * r; p.low = p.two = false;
    if (this.leg === 0) { const dx = from[0] - m.x, dz = from[1] - m.z, l = Math.hypot(dx, dz) || 1; if (this.walk(from[0] - dx / l * .35, from[1] - dz / l * .35, dt)) this.leg = 1; return false; }
    if (this.leg === 1) { const there = this.walk(px + Math.sin(a) * .3, pz + Math.cos(a) * .3, dt, 2); const f = Math.sin(p.a) * .34, g = Math.cos(p.a) * .34; pail(there ? px : p.x + f, there ? pz : p.z + g, there); p.hold = 0; p.two = !there; /* a bucket in each hand */ if (there) this.leg = 2; return false; }
    if (this.leg === 2) { if (this.walk(m.x + Math.sin(a) * (m.r * .6 + .5), m.z + Math.cos(a) * (m.r * .6 + .5), dt)) { this.leg = 3; p.a = a + Math.PI; } return false; } p.low = true; p.go = false; p.a = a + Math.PI; return true;
  }
}
