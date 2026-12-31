// the net of a worker is your own net, filmed (Samuel, 30 December 2026: "There's still a different animation if NPCs do it versus if I do it"). The Net of net.js is opened, folded and gathered once, by the same steps and at the same speed as at your tree (tug, draw_), on flat ground, and every other knot is kept for each moment.
// A net in the valley plays this back on its own ground (drape() in units.js), which costs next to nothing. Whoever changes net.js changes both
import { gridLand, onLand } from "./land.js?h=161"; import { Net, Cover, pressTex, NU, CELL } from "./net.js?h=161"; import { Round } from "./round.js?h=161";
const STEP = 1 / 45, KEEP = 3, HALF = 2, K = NU / HALF + 1, UNIT = 5e3; /* knots kept to a side; 0.2 mm */
const at = i => Math.min(NU - 1, i * HALF);
export const N = 520, SIZE = .021; /* how many olives there are, a little bigger than yours because you see them from far away */
/* which knots belong together. The slit is closed here, only the hole for the trunk is left */
export const knots = (() => { const cu = [], hem = [], I = []; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { cu.push(at(i) * CELL, at(j) * CELL); hem.push(i && j && i < K - 1 && j < K - 1 ? 0 : 1); const k = j * K + i; if (i && j && !((i === 15 || i === 16) && (j === 15 || j === 16))) I.push(k, k - K, k - 1, k - 1, k - K, k - K - 1); } return { cu, hem, I, n: K * K }; })();
/* a generator, so that it can be made bit by bit while the game runs */
export function* filming() {
  const land = gridLand(() => 0), on = f => onLand(land, f), trunk = { x: 0, z: 0, r: .17 }, reel = { open: [], fold: [], olives: [] }; let net, cover;
  on(() => { net = new Net({ add() { } }, trunk); cover = new Cover([net], pressTex()); });
  const shot = l => { const a = new Int16Array(K * K * 3), p = net.p; for (let j = 0, k = 0; j < K; j++) for (let i = 0; i < K; i++, k += 3) { const e = (at(j) * NU + at(i)) * 3; for (let c = 0; c < 3; c++) a[k + c] = Math.round(p[e + c] * UNIT); } l.push(a); };
  /* where the body is in every picture, x, z, which way, whether it walks, how high the hands are (round.js) */ const go_ = new Round(net, 3, 1.7, 1.7, -2.4), body = l => { const p = go_.at; l.push([p.x, p.z, p.a, p.go ? 1 : 0, p.hold]); }; reel.openAt = []; reel.foldAt = [];
  /* nothing moved since the last picture: the same one again */ const again = (l, mv) => { if (mv || !l.length) shot(l); else l.push(l[l.length - 1]); };
  on(() => net.set(0)); shot(reel.open); body(reel.openAt); let n = 0, time = 0, mv = true;
  for (let end = false; !end;) { on(() => { end = go_.open(STEP); if (net.step(STEP)) mv = true; }); time += STEP; if (++n % KEEP === 0) { again(reel.open, mv); body(reel.openAt); mv = false; yield; } }
  for (let i = 0; i < 18; i++) { on(() => net.step(STEP)); time += STEP; if (++n % KEEP === 0) { shot(reel.open); body(reel.openAt); } } reel.open.time = time; yield;
  /* the olives, the parts of Bits that the net needs */ const B = { n: N, N, r: Math.random, turn() { }, align() { }, put() { }, st: new Uint8Array(N).fill(2), net: new Int8Array(N), rest: new Float32Array(N), rad: new Float32Array(N).fill(SIZE), x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N) };
  on(() => { cover.build(); for (let k = 0; k < N; k++) { const a = k * 2.39996, d = .4 + 1.9 * Math.sqrt(Math.abs(Math.sin(k * 91.7) * 437.5) % 1); B.x[k] = Math.cos(a) * d; B.z[k] = Math.sin(a) * d; B.y[k] = cover.surf(B.x[k], B.z[k]) + SIZE; } });
  const lie = () => { const a = new Int16Array(N * 3); for (let k = 0; k < N; k++) { a[k * 3] = Math.round(B.x[k] * UNIT); a[k * 3 + 1] = Math.round(B.y[k] * UNIT); a[k * 3 + 2] = Math.round(B.z[k] * UNIT); } reel.olives.push(a); };
  go_.at.x = 1.7; go_.at.z = 1.7; shot(reel.fold); lie(); body(reel.foldAt); n = time = 0; const wide = SIZE / .0135;
  /* folding: along two edges, on to a heap at corner 3 */ const heap = () => { net.gather(B, cover); /* the heap is made for your small olives: these need more room */ const M = net.mound; for (const s of net.slots.values()) { s[2] = M.x + (s[2] - M.x) * wide; s[4] = M.z + (s[4] - M.z) * wide; s[3] = M.y + SIZE + Math.max(0, s[3] - M.y - SIZE) * wide; } M.r *= wide; };
  for (let end = false; !end;) { on(() => { end = go_.fold(STEP, heap); if (net.step(STEP)) cover.build(); net.drive(B, cover, STEP); }); time += STEP; if (++n % KEEP === 0) { shot(reel.fold); lie(); body(reel.foldAt); yield; } }
  /* it comes to rest */ for (let i = 0; i < 27; i++) { on(() => { if (net.step(STEP)) cover.build(); net.drive(B, cover, STEP); }); time += STEP; if (++n % KEEP === 0) { shot(reel.fold); lie(); body(reel.foldAt); yield; } } reel.fold.time = time; on(() => { reel.heap = net.heap({ set: (x, y, z) => [x, z] }); }); net.g.dispose(); return reel;
}
/* one place at moment f, 0 to 1: v gets x, y, z */
export function look(l, f, k, v) { const s = Math.max(0, Math.min(1, f)) * (l.length - 1), i = Math.min(l.length - 2, s | 0), u = (s - i) / UNIT, w = 1 / UNIT - u, a = l[i], b = l[i + 1]; k *= 3; v[0] = a[k] * w + b[k] * u; v[1] = a[k + 1] * w + b[k + 1] * u; v[2] = a[k + 2] * w + b[k + 2] * u; }
/* where the body is at moment f, turned by `turn` right angles like the net */
export function stand(l, f, turn) { const s = Math.max(0, Math.min(1, f)) * (l.length - 1), i = Math.min(l.length - 2, s | 0), u = s - i, a = l[i], b = l[i + 1], far = Math.hypot(a[0] - b[0], a[1] - b[1]) > .6; let x = far ? a[0] : a[0] + (b[0] - a[0]) * u, z = far ? a[1] : a[1] + (b[1] - a[1]) * u; for (let k = 0; k < turn; k++) [x, z] = [z, -x]; return { x, z, a: a[2] + turn * Math.PI / 2, go: !!a[3], hold: a[4] }; }
