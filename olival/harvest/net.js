// the net: one piece of cloth with a hole in the middle for the trunk and a slit from there to one side. It is not simulated: every knot follows a prepared movement (aim()), a little late, so that it looks soft and costs almost nothing.
// Folded in a pile round the trunk, walked out by its four corners; then two steps: lift a corner, walk along the edge, and that side of the net is drawn in and drives the olives ahead of it. After the second everything lies in one heap
import * as T from "./three.js?v=3"; import { noise, clamp, smooth } from "./util.js?h=158"; import { top, base } from "./land.js?h=158"; import { netMat } from "./mats.js?h=158";
export const NU = 62, NV = 62, CELL = .1, LEN = (NU - 1) * CELL, WID = (NV - 1) * CELL;
/* the missing cells: the hole in the middle for the trunk, and the slit from there to the edge on the left (-x) */
const H0 = 28, H1 = 32, SL = 30; export const hole = (i, j) => i >= H0 && i <= H1 && j >= H0 && j <= H1, open = (i, j) => hole(i, j) || j === SL && i < H0;
/* corners 0 to 3: (-x -z) (+x -z) (-x +z) (+x +z), so k ^ 1 is the neighbour along x and k ^ 2 the one along z. LO: how far the folded pile reaches from the trunk, R: how far the open net reaches */
const CX = [-1, 1, -1, 1], CZ = [-1, -1, 1, 1], LO = .78, R = LEN / 2, FOLD = .4;
/* drawing in: F0 where the drawn-in side ends, seen from the trunk, BACK how deep it lies there in folds, LAST how far the last corner comes in, HEAP where the olives go (in the last corner) */
const F0 = .12, BACK = .5, LAST = .42, HEAP = 1.35, back = L => BACK * (1 - Math.exp(-L / BACK)), front = f => R - f * (R - F0);
const tv = new T.Vector3(); export class Net {
  constructor(scene, trunk) {
    const n = NU * NV; this.trunk = trunk; this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.goals = new Float32Array(n * 3); /* how much a knot is held by a hand */ this.near = new Float32Array(n); this.outs = [0, 0, 0, 0]; this.fx = [0, 0, 0, 0]; this.fz = [0, 0, 0, 0]; this.did = []; this.part = null; this.high = 0; this.heaped = false; this.grip = null; this.awake = 1;
    const id = (i, j) => j * NU + i, cell = (i, j) => i >= 0 && j >= 0 && i < NU - 1 && j < NV - 1 && !open(i, j), sx = (i, j) => cell(i, j) || cell(i, j - 1), sz = (i, j) => cell(i, j) || cell(i - 1, j); this.dead = new Uint8Array(n); this.bl = new Float32Array(n * 4); this.nb = new Uint16Array(n * 4); this.bump = new Float32Array(n);
    for (let j = 0, k = 0; j < NV; j++) for (let i = 0; i < NU; i++, k++) { const a = i / (NU - 1), b = j / (NV - 1), h = noise(i * .26 + 31, j * .26), h2 = noise(i * .42 + 3, j * .42); /* it lies on the ground (Samuel), only the flattened grass keeps it off by a finger */ this.bump[k] = .006 + .035 * h * h2 + .012 * h2; this.bl.set([(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], k * 4); if (!cell(i, j) && !cell(i - 1, j) && !cell(i, j - 1) && !cell(i - 1, j - 1)) this.dead[k] = 1; this.nb.set([sx(i - 1, j) && i ? k - 1 : k, sx(i, j) && i < NU - 1 ? k + 1 : k, sz(i, j - 1) && j ? k - NU : k, sz(i, j) && j < NV - 1 ? k + NU : k], k * 4); }
    const g = this.g = new T.BufferGeometry(), I = [], cu = [], he = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { cu.push(i * CELL, j * CELL); he.push(cell(i, j) && cell(i - 1, j) && cell(i, j - 1) && cell(i - 1, j - 1) ? 0 : 1); if (cell(i - 1, j - 1)) { const k = id(i, j); I.push(k, k - NU, k - 1, k - 1, k - NU, k - NU - 1); } } this.tri = Uint16Array.from(I); this.at = new T.BufferAttribute(this.p, 3); this.an = new T.BufferAttribute(this.n, 3); this.at.usage = this.an.usage = T.DynamicDrawUsage; g.setAttribute("position", this.at); g.setAttribute("normal", this.an); g.setAttribute("cu", new T.Float32BufferAttribute(cu, 2)); g.setAttribute("hem", new T.Float32BufferAttribute(he, 1)); g.setIndex(I);
    const m = netMat(); m.userData.size.value.set(LEN, WID); this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; const inv = new T.MeshDepthMaterial({ side: T.DoubleSide }); this.mesh.customDepthMaterial = inv; scene.add(this.mesh); this.jump();
  }
  /* how far it is out: at the corner that is least and most */
  get out() { return Math.min(...this.outs); } get edgeAt() { return R; } get wide() { return Math.max(...this.outs); } get up() { return this.high; }
  /* all four corners are folded in: each is pulled out with a tap of its own (Samuel, 26 Dec) */
  closeUp() { this.set(0); }
  /* ---- the two steps ----
     First you take any corner and walk along the edge: that whole side comes in to the trunk, the far corner a little later. Then one of the two that are left, along the other edge: everything goes into one heap at the last corner.
     did: the corners that are done, two for every step (the one in your hands and the one that came with it) */
  choices() { if (this.heaped || this.out < 1) return []; if (this.part) return [this.part.k]; return [0, 1, 2, 3].filter(k => !this.did.includes(k)); }
  /* the corner it goes to */
  next(k) { return this.did.includes(k ^ 1) ? k ^ 2 : k ^ 1; }
  step_(k) { const to = this.next(k), ax = to === (k ^ 1) ? 0 : 1, last = this.did.length > 0; /* mate: what comes along, the other corner of that side or the last one */ return { k, to, u: 0, ax, last, mate: last ? to : k ^ (ax ? 1 : 2), was: [this.fx.slice(), this.fz.slice()] }; }
  begin(k) { if (!this.part) { this.part = this.step_(k); (this.was = this.was || {})[k] = this.part.was; } this.lifted = true; return this.part; }
  /* the folds of a step that has come as far as u */
  /* the last step has two halves: first the side comes in and pushes everything before it, then the edges that are left rise like a bag (`bag`), and the olives roll down to its lowest place */
  fold(q, v) { this.bag = q.last ? smooth(.42, 1, v) : 0; const u = q.last ? Math.min(1, v / .6) : v; const { k, ax, was } = q, f = ax ? this.fz : this.fx, w = was[ax]; f[k] = Math.max(w[k], u); if (!q.last) { f[q.mate] = Math.max(w[q.mate], u >= 1 ? 1 : clamp((u - .10) / .90) * (.86 + .14 * u)); return; } const c = k ^ (ax ? 1 : 2); f[c] = Math.max(w[c], u); this.fx[q.to] = Math.max(was[0][q.to], u * u * LAST); this.fz[q.to] = Math.max(was[1][q.to], u * u * LAST); }
  /* the net moves by itself, at your tree and at that of a worker (reel.js). One corner is pulled out and shaken like a sheet: q = { k, t, from }, d: how much further. True when it lies */
  tug(q, d) { q.t = Math.min(1, q.t + d); this.outs[q.k] = q.from + (1 - q.from) * smooth(0, 1, q.t); this.fling = q.t < 1 ? .35 * Math.sin(Math.PI * q.t) : 0; this.awake = 40; return q.t >= 1; }
  /* one side is drawn in, in two pulls. True at the end of each; half is then 1 or 2 */
  draw_(dt, fast = 1) { const q = this.part; this.lifted = true; q.half ??= q.u < .5 ? 0 : 1; const goal = (q.half + 1) / 2; q.t = Math.min(goal, (q.t ?? q.u) + dt * (q.last && q.half ? .36 : .75) * fast); q.u = (q.half + smooth(0, 1, q.t * 2 - q.half)) / 2; this.fold(q, q.u); this.awake = 40; if (q.t < goal) return false; q.half++; return true; }
  finish() { const q = this.part; this.fold(q, 1); this.did.push(q.k, q.mate); this.part = null; this.done = q; this.lifted = false; this.grip = null; this.near.fill(0); this.awake = 40; if (this.did.length === 4) this.heaped = true; return q; }
  /* going back: the last step that is done, or the one on its way. u then runs back to 0 and unpart() has everything as it was before */
  undo() { if (!this.part) { if (!this.did.length) return null; const k = this.did[this.did.length - 2]; this.did.length -= 2; this.heaped = false; this.still = false; this.opening = false; const q = this.part = this.step_(k); q.was = this.was && this.was[k] || [[0, 0, 0, 0], [0, 0, 0, 0]]; q.u = 1; } this.awake = 40; return this.part; }
  unfold(q, u) { this.fold(q, u); this.awake = 40; }
  unpart() { const q = this.part; if (!q) return; for (let i = 0; i < 4; i++) { this.fx[i] = q.was[0][i]; this.fz[i] = q.was[1][i]; } this.part = this.done = null; this.slots = this.mound = null; this.release(); }
  release() { this.near.fill(0); this.lifted = false; this.grip = null; this.awake = 40; }
  /* the net lies open again */
  spread() { this.did = []; this.part = this.done = null; this.heaped = false; this.lifted = false; this.opening = true; this.awake = 40; }
  /* as it was left. Farms from before the two steps: four corners done one by one end in the same last corner, anything in between lies open again */
  replay(l) { if (l.length === 4 && (l[1] ^ l[0]) !== 2) l = [l[3] ^ 3, l[3] ^ 1, l[3] ^ 2, l[3]]; else if (l.length === 2 && (l[1] ^ l[0]) !== 2 || l.length % 2) l = []; for (let i = 0; i < l.length; i += 2) { if (!this.choices().includes(l[i])) break; this.begin(l[i]); this.finish(); } this.done = null; this.jump(); }
  /* how far a place is on the way of the step, 0 to 1 */
  way(x, z) { const q = this.part, a = (x - this.trunk.x) * CX[q.k], b = (z - this.trunk.z) * CZ[q.k], c = q.ax ? b : a; let L = 0; for (let i = 0; i < 5; i++) L = Math.max(0, R - c + back(L)); return clamp(L / (R - F0)); }
  /* where the hand is, or has to go (u = 1) */
  hand(o, u) { const q = this.part, L = u * (R - F0), c = R - L + back(L), x = this.trunk.x + CX[q.k] * (q.ax === 1 ? this.side(0) : c), z = this.trunk.z + CZ[q.k] * (q.ax === 0 ? this.side(1) : c); return o.set(x, top(x, z), z); }
  side(ax) { const f = (ax ? this.fz : this.fx)[this.part.k], L = f * (R - F0); return R - L + back(L); }
  heap(o) { const k = this.heaped ? this.did[3] : this.part && this.part.last ? this.part.to : 3, x = this.trunk.x + CX[k] * HEAP, z = this.trunk.z + CZ[k] * HEAP; return o.set(x, top(x, z), z); }
  /* how much of a fold there is at a place across: the one corner's here, the other's there */
  static mixed(f, a, b, c) { return f[a] === f[b] ? f[a] : f[a] + (f[b] - f[a]) * smooth(-.42, .42, c); }
  /* where every knot belongs at this moment */
  aim() {
    const g = this.goals, { outs, fx, fz, bl, trunk, bump, near } = this, ox = trunk.x, oz = trunk.z, G = this.grip, flat = outs.every(o => o >= 1), q = this.part || this.done, up = this.high, tr = trunk.r + .03, hurry = this.hurry || 0, bag = q && q.last ? (this.bag || 0) * up : 0, bk = bag ? q.to : 0, bx = CX[bk] * HEAP, bz = CZ[bk] * HEAP;
    for (let j = 0, k = 0, e = 0; j < NV; j++) for (let i = 0; i < NU; i++, k++, e += 3) {
      const X = i * CELL - R, Z = j * CELL - R, b = k * 4, sx = X < 0 ? 0 : 1, sz = Z < 0 ? 0 : 2; let ax = Math.abs(X), az = Math.abs(Z), m = 0, y = bump[k], hx = 0, hz = 0;
      if (!flat) { const E = LO + (outs[0] * bl[b] + outs[1] * bl[b + 1] + outs[2] * bl[b + 2] + outs[3] * bl[b + 3]) * (R - LO); if (ax > E) { const f = (ax - E) / FOLD, n = Math.floor(f); ax = E - (n % 2 ? 1 - f + n : f - n) * FOLD * .92; m += n + 1; } if (az > E) { const f = (az - E) / FOLD, n = Math.floor(f); az = E - (n % 2 ? 1 - f + n : f - n) * FOLD * .92; m += n + 1; } y += m * .011; /* a wave runs out through it while it is thrown open */ if (this.fling) { const d = Math.hypot(X, Z) / R; y += this.fling * d * (.16 + .11 * Math.sin(d * 8 - this.clock * 11)); } if (m) y += .02 * Math.sin(X * 9 + Z * 7) * Math.min(1, m); }
      else { /* drawn in: what lies behind the front is pushed together into folds */
        const f1 = Net.mixed(fx, sx, sx + 2, Z), f2 = Net.mixed(fz, sz, sz + 1, X); let c = 0;
        if (f1 > 0) { const F = front(f1), L = R - F, d = ax - F; if (d > 0) { const w = back(L) / L; hx = d / L; c = 1 - w; const h = noise(Z * 1.9 + 5, d * 1.1), t = d * 12 + 9 * h + Z * 1.4; ax = F + d * w + c * (.045 * Math.cos(t) + .09 * (noise(Z * 1.6 + 40, 2) - .5)) * Math.min(1, d * 3); y += c * (.02 + .10 * noise(Z * 2.7 + 9, d * 2.2) * (.55 + .45 * Math.sin(t))) * Math.min(1, d * 5); } }
        if (f2 > 0) { const F = front(f2), L = R - F, d = az - F; if (d > 0) { const w = back(L) / L; hz = d / L; const c2 = 1 - w; const h = noise(X * 1.9 + 15, d * 1.1), t = d * 12 + 9 * h + X * 1.4; az = F + d * w + c2 * (.045 * Math.cos(t) + .09 * (noise(X * 1.6 + 70, 2) - .5)) * Math.min(1, d * 3); y += c2 * (.02 + .10 * noise(X * 2.7 + 19, d * 2.2) * (.55 + .45 * Math.sin(t))) * Math.min(1, d * 5); } }
      }
      let x = X < 0 ? -ax : ax, z = Z < 0 ? -az : az; const far = Math.max(Math.abs(X), Math.abs(Z));
      /* the two sides of the slit lie one over the other */ if (!m && X < -.25 && Math.abs(Z) < .7) { z -= Math.sign(Z) * .085 * (1 - (Math.abs(Z) - .05) / .65) * Math.min(1, (-X - .25) / .4); if (Z > 0 && Z < .2) y += .012; }
      { const d = Math.hypot(x, z); if (d < tr) { const s = tr / (d + 1e-4); x *= s; z *= s; } } x += ox; z += oz; y += top(x, z) + .01;
      /* a collar round the trunk, so that nothing rolls into the hole */ if (far < .6) y += .04 * (1 - Math.max(0, far - .25) / .35);
      /* the lifted side rises from the front to the hand */ if (up > 0 && q) { const h = q.ax ? hz : hx, mine = q.ax ? sz === (q.k & 2) : sx === (q.k & 1); if (h > 0 && mine) { const t = clamp((q.ax ? X * CX[q.k] : Z * CZ[q.k]) / R); y += up * .95 * Math.pow(h, 1.45) * (.2 + .8 * smooth(-.1, 1, t));
        /* it hangs in soft folds that fan out from the hand, and a wave runs through it while you walk */ const ex = R - X * CX[q.k], ez = R - Z * CZ[q.k], r = Math.hypot(ex, ez), a = Math.min(1, h * 3) * Math.min(1, r * 1.6) * up; y += a * (.045 * Math.exp(-r * .55) * Math.sin(Math.atan2(ex, ez + .001) * 13 + r * .8) + .05 * hurry * Math.exp(-r * .35) * Math.sin(r * 4.2 - this.clock * 7)); } }
      /* the bag: everything round the heap comes up and closer */
      if (bag > .001) { const dx = x - ox - bx, dz = z - oz - bz, d = Math.hypot(dx, dz), w = bag * smooth(.28, 1.15, d) * smooth(tr + .1, tr + .75, Math.hypot(x - ox, z - oz)); x -= dx * w * .3; z -= dz * w * .3; y += w * (.62 + .05 * Math.sin(Math.atan2(dx, dz) * 9 + d * 2)); }
      if (G) { const c = G.k, dx = X - CX[c] * R, dz = Z - CZ[c] * R, r2 = dx * dx + dz * dz; if (r2 < 1.6) { const f = G.s * Math.exp(-r2 / .3); near[k] = f; x += (G.x + dx * .7 - x) * f; z += (G.z + dz * .7 - z) * f; y += (Math.max(G.y - .3 * Math.sqrt(r2), y) - y) * f; } }
      g[e] = x; g[e + 1] = y; g[e + 2] = z;
    }
  }
  /* everything at its place at once */
  jump() { this.aim(); this.p.set(this.goals); this.awake = 3; this.moved = true; }
  set(out) { this.outs = Array.isArray(out) ? out.slice() : [out, out, out, out]; this.jump(); }
  /* a corner, and the place it belongs to */
  edge(o, k) { const e = ((k > 1 ? NV - 1 : 0) * NU + (k % 2 ? NU - 1 : 0)) * 3; return o.set(this.p[e], this.p[e + 1], this.p[e + 2]); }
  place(o, k) { const x = this.trunk.x + CX[k] * R, z = this.trunk.z + CZ[k] * R; return o.set(x, top(x, z), z); }
  /* how far from the trunk towards corner k a place is, 0 to 1 between the pile and the open net */
  along(k, x, z) { return (((x - this.trunk.x) * CX[k] + (z - this.trunk.z) * CZ[k]) / 2 - LO) / (R - LO); }
  /* corner k in the hand at x, z: it stays near its way (rx, rz), whatever you do */
  hold(k, x, z, y, rx, rz, dt, lim = .5) { let dx = x - rx, dz = z - rz; const m = Math.hypot(dx, dz); if (m > lim) { dx *= lim / m; dz *= lim / m; } let G = this.grip; if (!G || G.k !== k) { this.edge(tv, k); G = this.grip = { k, s: 0, x: tv.x, z: tv.z, y: tv.y }; } const f = 1 - Math.exp(-dt * (lim > .5 ? 14 : 9)); G.s = Math.min(1, G.s + dt * 4); G.x += (rx + dx - G.x) * f; G.z += (rz + dz - G.z) * f; G.y += (y - G.y) * f; }
  /* you at a corner: the way is fixed, you only walk. Where you stand (x, z), where the corner is (hx, hz), which way it goes (dx, dz). k: the corner you walk out, or undefined while you draw in; reach: how far in front of you your hands are */
  rail(o, k, reach) {
    const S = Math.SQRT1_2; if (k !== undefined) { const d = LO + this.outs[k] * (R - LO); o.hx = this.trunk.x + CX[k] * d; o.hz = this.trunk.z + CZ[k] * d; o.dx = CX[k] * S; o.dz = CZ[k] * S; /* backwards, with the net in front of you */ o.x = o.hx + o.dx * reach; o.z = o.hz + o.dz * reach; }
    else { const q = this.part; this.hand(tv, q.u); o.hx = tv.x; o.hz = tv.z; o.dx = q.ax === 1 ? 0 : -CX[q.k]; o.dz = q.ax === 0 ? 0 : -CZ[q.k]; /* a little outside the edge, so that you see what the net does */ const a = q.ax === 1 ? CX[q.k] : 0, b = q.ax === 0 ? CZ[q.k] : 0; o.x = o.hx - o.dx * reach * .86 + a * reach * .5; o.z = o.hz - o.dz * reach * .86 + b * reach * .5; }
    o.yaw = Math.atan2(o.x - o.hx, o.z - o.hz); return o;
  }
  /* which way you will look with corner k in your hands: known before you get there, so that you arrive facing the right way */
  facing(k, out) { if (out) return Math.atan2(CX[k], CZ[k]); const ax = this.next(k) === (k ^ 1) ? 0 : 1, x = ax === 1 ? 0 : CX[k], z = ax === 0 ? 0 : CZ[k]; return Math.atan2(x * .86 + (ax === 1 ? CX[k] * .5 : 0), z * .86 + (ax === 0 ? CZ[k] * .5 : 0)); }
  /* how much of the way (0 to 1) you do when you walk s metres */
  stride(s, k) { if (k !== undefined) return s / (R - LO) * Math.SQRT1_2; const L = this.part.u * (R - F0); return s / (R - F0) / Math.max(.6, 1 - Math.exp(-L / BACK)); }
  /* the corner is in your hands, exactly there */
  carry(k, x, z, y, dt) { let G = this.grip; if (!G || G.k !== k) { this.edge(tv, k); G = this.grip = { k, s: 0, x: tv.x, z: tv.z, y: tv.y }; } const f = 1 - Math.exp(-dt * 26); G.s = Math.min(1, G.s + dt * 3.5); G.x += (x - G.x) * f; G.z += (z - G.z) * f; G.y += (y - G.y) * (1 - Math.exp(-dt * 8)); }
  pull(k, x, z, y, dt, lim) { const d = LO + this.outs[k] * (R - LO); this.hold(k, x, z, y, this.trunk.x + CX[k] * d, this.trunk.z + CZ[k] * d, dt, lim); }
  step(dt) {
    { const u = this.part ? this.part.u : 0, v = this.lifted ? Math.min(1, Math.abs(u - (this.u0 || 0)) / dt * 3) : 0; this.u0 = u; this.hurry = (this.hurry || 0) + (v - (this.hurry || 0)) * Math.min(1, dt * 4); this.clock = (this.clock || 0) + dt; }
    const want = this.lifted ? 1 : 0; if (this.high !== want) { this.high = clamp(this.high + clamp(want - this.high, -dt * 1.7, dt * 2.2)); this.awake = 40; } if (!this.high && !this.part) this.done = null;
    if (this.opening) { let on = 0; for (const f of [this.fx, this.fz]) for (let k = 0; k < 4; k++) { f[k] = Math.max(0, f[k] - dt * .9); if (f[k]) on = 1; } this.awake = 40; if (!on) this.opening = false; }
    if (this.grip) this.awake = 40; if (this.awake <= 0) return false; this.awake--; this.aim(); const p = this.p, g = this.goals, w = this.near, f = 1 - Math.exp(-dt * 13), f1 = 1 - Math.exp(-dt * 45) - f; for (let e = 0, k = 0; e < p.length; e += 3, k++) { const a = f + f1 * w[k]; p[e] += (g[e] - p[e]) * a; p[e + 1] += (g[e + 1] - p[e + 1]) * a; p[e + 2] += (g[e + 2] - p[e + 2]) * a; } if (!this.awake) p.set(g); return this.moved = true;
  }
  normals() { const p = this.p, n = this.n, nb = this.nb; for (let e = 0, k = 0; e < NU * NV * 4; e += 4, k += 3) { const l = nb[e] * 3, r = nb[e + 1] * 3, u = nb[e + 2] * 3, d = nb[e + 3] * 3, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = Math.sqrt(x * x + y * y + z * z) + 1e-9; n[k] = x / m; n[k + 1] = y / m; n[k + 2] = z / m; }
    /* soft cloth: every knot takes the light together with its neighbours, twice, so that no triangle shows */ const o = this.n2 = this.n2 || new Float32Array(n.length); for (let t = 0; t < 2; t++) { const a = t ? o : n, b = t ? n : o; for (let e = 0, k = 0; k < n.length; e += 4, k += 3) { const l = nb[e] * 3, r = nb[e + 1] * 3, u = nb[e + 2] * 3, d = nb[e + 3] * 3; for (let c = 0; c < 3; c++) b[k + c] = (a[k + c] * 2 + a[l + c] + a[r + c] + a[u + c] + a[d + c]) / 6; } } }
  draw() { if (!this.moved) return; this.moved = false; this.normals(); this.at.needsUpdate = this.an.needsUpdate = true; }
  /* ---- the olives on it, driven by the front. B: all that lies about; cover: how high the net is ---- */
  drive(B, cover, dt) {
    const q = this.part || this.done, { x: ox, z: oz } = this.trunk, tr = this.trunk.r + .07; let busy = 0; if (this.slots) return this.still ? 0 : this.pile(B, cover, dt);
    const f = q && (q.ax ? this.fz : this.fx), a = 1 - Math.exp(-dt * 7), lim = 2.4 * dt, ease = 1 - Math.exp(-dt * 18);
    for (let i = 0; i < B.n; i++) {
      if (B.net[i] < 0 || B.st[i] !== 1 && B.st[i] !== 2) continue; let x = B.x[i], z = B.z[i], mv = 0;
      if (q) { const s = q.ax ? CZ[q.k] : CX[q.k], w = Net.mixed(f, q.ax ? q.k & 2 : q.k & 1, q.ax ? (q.k & 2) + 1 : (q.k & 1) + 2, q.ax ? x - ox : z - oz); if (w > 0) { const r = (i * .61803399) % 1, c = ((q.ax ? z - oz : x - ox)) * s, to = front(w) - .05 - .62 * r * Math.sqrt(r); if (c > to + .002) { mv = -Math.min(lim, (c - to) * a) * s; if (q.ax) z += mv; else x += mv; const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz); if (d < tr) { x = ox + dx / (d + 1e-5) * tr; z = oz + dz / (d + 1e-5) * tr; } } } }
      const h = cover.surf(x, z); if (h < -50) { if (mv) continue; B.st[i] = 1; B.net[i] = -1; B.rest[i] = 0; continue; } const r = B.rad[i], y = h + r, hop = mv ? Math.abs(mv) / lim * .012 * Math.abs(Math.sin(i + B.x[i] * 40 + B.z[i] * 40)) : 0; if (mv) { busy++; B.st[i] = 2; B.vx[i] = B.vy[i] = B.vz[i] = 0; if (i < B.N) B.turn(i, q.ax ? 1 : 0, 0, q.ax ? 0 : -1, mv / r * .7); else B.turn(i, 1, .4, .6, mv * 6); } else if (Math.abs(B.y[i] - y) < .001 || B.st[i] === 1) continue;
      B.x[i] = x; B.z[i] = z; B.y[i] = B.y[i] < y ? y + hop : B.y[i] + (y + hop - B.y[i]) * ease; B.put(i);
    }
    B.dirty = true; return busy;
  }
  /* the second step: every olive gets its place in the heap, and rolls there as you walk */
  gather(B, cover) {
    const c = this.heap(new T.Vector3()), l = [], d = []; for (let i = 0; i < B.n; i++) if (B.net[i] >= 0 && (B.st[i] === 1 || B.st[i] === 2)) (i < B.N ? l : d).push(i); const dist = i => (B.x[i] - c.x) ** 2 + (B.z[i] - c.z) ** 2; l.sort((a, b) => dist(a) - dist(b));
    const S = .0212, H = .0165, SLOPE = .42, count = r => Math.floor(r * r / (S * S) * 3.3); let r0 = .06; for (; r0 < .8; r0 += .004) { let n = 0; for (let r = r0; r > 0; r -= H / SLOPE) n += count(r) || 1; if (n >= l.length) break; } const P = []; for (let r = r0, y = 0; r > 0 && P.length < l.length; r -= H / SLOPE, y += H) { const n = count(r) || 1; for (let j = 0; j < n && P.length < l.length; j++) { const a = j * 2.39996 + y * 700, /* a heap that was tipped together, not a cake: its edge goes in and out */ q = Math.sqrt((j + .5) / n) * r * (1 + (.13 * Math.sin(2 * a + 1.3) + .08 * Math.sin(3 * a + l.length) + .05 * Math.sin(7 * a)) * (1 - .6 * y / (r0 * SLOPE + .01))), w = .006 * Math.sin(j * 7.7 + y * 900); P.push([c.x + Math.cos(a) * q + w, y, c.z + Math.sin(a) * q - w]); } }
    const tall = (x, z) => { let y = 0; for (const p of P) if (p[1] > y && Math.abs(p[0] - x) < .026 && Math.abs(p[2] - z) < .026) y = p[1]; return y; }, slots = this.slots = new Map(); this.mound = { x: c.x, y: c.y, z: c.z, r: r0, h: r0 * SLOPE, got: l, dirt: [], lost: [] }; const set = (i, x, y, z, k) => slots.set(i, [B.x[i], B.z[i], x, Math.max(-50, cover.surf(x, z)) < -49 ? top(x, z) + y : cover.surf(x, z) + y, z, k]);
    /* the nearest olives arrive first and lie at the bottom, the others come to lie on them */ P.sort((a, b) => a[1] + .1 * Math.hypot(a[0] - c.x, a[2] - c.z) - b[1] - .1 * Math.hypot(b[0] - c.x, b[2] - c.z)); l.forEach((i, j) => { /* a few roll out of the heap and lie around it */ if (j % 23 === 7) { const a = Math.sin(j * 91.7) * 9, q = r0 * (1.04 + .7 * (Math.sin(j * 37.1) * .5 + .5) ** 2), x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q; return set(i, x, B.rad[i], z, j / l.length); } set(i, P[j][0], P[j][1] + B.rad[i], P[j][2], j / l.length); });
    /* leaves and twigs: as many as you can sort out by hand, on the heap and just below its skin. The wind takes the others */ const r = B.r, most = Math.round(Math.min(d.length, 12 + l.length / 90)); d.sort(() => r() - .5); d.forEach((i, j) => { if (j >= most) { this.mound.lost.push(i); return; } this.mound.dirt.push(i); const a = r() * 6.3, q = Math.sqrt(r()) * r0 * .88, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q; set(i, x, tall(x, z) + (j % 3 === 0 ? .008 : .024 + r() * .008), z, .5 + r() * .5); }); this.ease = 0; this.still = false; return this.mound;
  }
  /* where an olive is depends only on how far the step has come, so it also rolls back when you undo. First the side of the net that comes in pushes it along; then the net rises round the heap and it rolls down, faster and faster, the near ones first (Samuel, 27 December 2026: not "magically get in a bunch") */
  pile(B, cover, dt) {
    const part = this.part || this.done, u = this.part ? this.part.u : 1; this.ease += (u - this.ease) * (1 - Math.exp(-dt * 9)); if (u >= 1 && this.ease > .985) this.ease = 1; const E = this.ease, M = this.mound, { x: ox, z: oz } = this.trunk, tr = this.trunk.r + .07; this.still = E >= 1; if (part && part.last) this.pushed = part; const q_ = this.pushed || { k: 1, ax: 1, to: 3 };
    const F = front(Math.min(1, E / .6)), L = front(Math.min(1, E / .6) ** 2 * LAST), b = clamp((E - .26) / .74), /* the rim of the bag closes round them: who lies outside it rolls down, faster and faster, and pushes the inner ones together */ rim_ = M.r + (3.3 - M.r) * (1 - b * b * (3 - 2 * b)), near = 1 - Math.min(1, Math.max(0, rim_ - M.r) / (1.6 * M.r + .1)), on = M.on || 0; let in_ = 0, all = 0;
    for (const [i, q] of this.slots) {
      if (B.st[i] !== 1 && B.st[i] !== 2) continue; const r = (i * .61803399) % 1; let x = q[0] - ox, z = q[1] - oz; const s = q_.ax ? CZ[q_.k] : CX[q_.k], t = q_.ax ? CX[q_.to] : CZ[q_.to], to = F - .05 - .62 * r * Math.sqrt(r), rim = L - .08 - .3 * r;
      if (q_.ax) { if (z * s > to) z = to * s; if (x * t > rim) x = rim * t; } else { if (x * s > to) x = to * s; if (z * t > rim) z = rim * t; } { const d = Math.hypot(x, z); if (d < tr) { x *= tr / (d + 1e-5); z *= tr / (d + 1e-5); } } x += ox; z += oz;
      /* inside the rim they lie as thick everywhere, and the last bit is the way to their own place in the heap */ { const dx = x - M.x, dz = z - M.z, d = Math.hypot(dx, dz) + 1e-4, r2 = (i * .754877666) % 1, w = rim_ * (.3 + .7 * Math.sqrt(r2)); if (d > w && b > 0) { const k = w / d, sw = (r - .5) * .35 * b * (1 - near); x = M.x + dx * k - dz * k * sw; z = M.z + dz * k + dx * k * sw; const ex = x - ox, ez = z - oz, g = Math.hypot(ex, ez); if (g < tr) { x = ox + ex / (g + 1e-5) * tr; z = oz + ez / (g + 1e-5) * tr; } } }
      const e = E >= 1 ? 1 : near * near * (3 - 2 * near); all++; if (e >= .97) in_++; x += (q[2] - x) * e; z += (q[4] - z) * e;
      /* the heap grows: what arrives climbs on what lies there already */ const hill = Math.max(0, M.r * (1.25 - .25 * e) - Math.hypot(x - M.x, z - M.z)) * .42 * b * b * ((i * .4142) % 1 * (1 - e) + e * .8), dx = x - B.x[i], dz = z - B.z[i], h = cover.surf(x, z), y0 = (h < -50 ? top(x, z) : h) + B.rad[i], y = e >= .97 ? q[3] : y0 + hill; B.st[i] = 2; B.x[i] = x; B.z[i] = z; B.y[i] = E >= 1 ? q[3] : B.y[i] + (y - B.y[i]) * (1 - Math.exp(-dt * 16)); const m = Math.hypot(dx, dz); if (m > 1e-4) B.turn(i, dz, 0, -dx, Math.min(.6, m / B.rad[i] * .6)); if (i >= B.N && e > .6) B.align(i, .3 * Math.sin(i), 1, .3 * Math.cos(i), .2); B.put(i);
    } M.on = all ? in_ / all : 0;
    for (const i of this.mound.lost) if (B.st[i] !== 5 && (i * .618) % 1 < E) { B.st[i] = 5; B.put(i); } B.dirty = true; return E < 1 ? 1 : 0;
  }
}
// how high the net lies at a place: for olives that fall and lie, for feet, and for the grass that gets pressed down
const GC = .05, GN = 320, TN = 160; export class Cover {
  constructor(nets, tex) { this.nets = nets; this.y = new Float32Array(GN * GN); this.tex = tex; this.build(); }
  build() { const y = this.y; y.fill(-1e3); for (const n of this.nets) { const p = n.p, I = n.tri; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = p[a] / GC + GN / 2 - .5, az = p[a + 2] / GC + GN / 2 - .5, bx = p[b] / GC + GN / 2 - .5, bz = p[b + 2] / GC + GN / 2 - .5, cx = p[c] / GC + GN / 2 - .5, cz = p[c + 2] / GC + GN / 2 - .5, D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (D < 1e-4 && D > -1e-4) continue; const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .05)), x1 = Math.min(GN - 1, Math.floor(Math.max(ax, bx, cx) + .05)), z0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .05)), z1 = Math.min(GN - 1, Math.floor(Math.max(az, bz, cz) + .05)); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const v = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D, w = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D; if (v < -.05 || w < -.05 || v + w > 1.05) continue; const h = p[a + 1] + (p[b + 1] - p[a + 1]) * v + (p[c + 1] - p[a + 1]) * w, k = z * GN + x; if (h > y[k]) y[k] = h; } } } }
  /* -1000 where there is none */
  surf(x, z) { const f = x / GC + GN / 2 - .5, g = z / GC + GN / 2 - .5, i = Math.floor(f), j = Math.floor(g); if (i < 0 || j < 0 || i >= GN - 1 || j >= GN - 1) return -1e3; const u = f - i, v = g - j, k = j * GN + i, y = this.y, a = y[k], b = y[k + 1], c = y[k + GN], d = y[k + GN + 1]; if (a > -99 && b > -99 && c > -99 && d > -99) return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; return y[(v < .5 ? j : j + 1) * GN + (u < .5 ? i : i + 1)]; }
  over(x, z) { return this.surf(x, z); }
  press(B) { const d = this.tex.image.data, y = this.y; for (let c = 0; c < TN * TN; c++) d[c * 4] = 255; /* no net is further out than 3.6 m */ const n0 = TN / 2 - 36, n1 = TN / 2 + 36; for (let j = n0; j < n1; j++) for (let i = n0, c = j * TN + n0; i < n1; i++, c++) { let h = -1e3; for (let b = Math.max(0, j * 2 - 1); b < Math.min(GN, j * 2 + 3); b += 1) for (let a = Math.max(0, i * 2 - 1); a < Math.min(GN, i * 2 + 3); a += 1) { const q = y[b * GN + a]; if (q > h) h = q; } d[c * 4] = h < -99 ? 255 : clamp((h - base((i + .5 - TN / 2) * .1, (j + .5 - TN / 2) * .1)) / .25) * 250; } /* olives in the grass press it down, so that none is lost from sight */ if (B) for (let i = 0; i < B.N; i++) if (B.net[i] < 0 && (B.st[i] === 1 || B.st[i] === 2)) { const a = Math.floor(B.x[i] / .1) + TN / 2, b = Math.floor(B.z[i] / .1) + TN / 2, c = b * TN + a; if (a >= 0 && b >= 0 && a < TN && b < TN && d[c * 4] === 255) d[c * 4] = 10; } this.tex.needsUpdate = true; }
}
export const pressTex = () => { const t = new T.DataTexture(new Uint8Array(TN * TN * 4).fill(255), TN, TN); t.needsUpdate = true; return t; };
