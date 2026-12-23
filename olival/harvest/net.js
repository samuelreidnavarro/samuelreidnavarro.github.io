// the net: one piece of real cloth with a hole in the middle for the trunk and a slit from there to one side. The cloth finds its own wrinkles, but it runs on rails (aim()): folded in a pile round the trunk, walked out by its four corners, and lifted at the corners it is a funnel in which the olives roll into one heap
import * as T from "./three.js?v=3"; import { noise, clamp, smooth } from "./util.js?h=13"; import { top, base } from "./land.js?h=13"; import { netMat } from "./mats.js?h=13";
export const NU = 62, NV = 62, CELL = .1, LEN = (NU - 1) * CELL, WID = (NV - 1) * CELL;
/* the missing cells: the hole in the middle for the trunk, and the slit from there to the edge on the left (-x) */
const H0 = 28, H1 = 32, SL = 30; export const hole = (i, j) => i >= H0 && i <= H1 && j >= H0 && j <= H1, open = (i, j) => hole(i, j) || j === SL && i < H0;
/* corners 0 to 3: (-x -z) (+x -z) (-x +z) (+x +z). LO: how far the folded pile reaches from the trunk, R: how far the net reaches when it is open. HEAP: where the olives go, seen from the trunk, on the lower side and not behind the slit */
const CX = [-1, 1, -1, 1], CZ = [-1, -1, 1, 1], LO = .78, R = LEN / 2, FOLD = .4, HX = 1.3, HZ = -.6;
const tv = new T.Vector3(); export class Net {
  constructor(scene, trunk) {
    const n = NU * NV; this.trunk = trunk; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.load = new Float32Array(n); this.lift = new Float32Array(n); this.lay = new Float32Array(n); this.outs = [0, 0, 0, 0]; this.ups = [0, 0, 0, 0]; this.wants = [0, 0, 0, 0]; this.did = [0, 0, 0, 0]; this.grip = null; this.goals = new Float32Array(n * 4); this.gy = new Float32Array(n); this.was = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.awake = 200;
    const id = (i, j) => j * NU + i, cell = (i, j) => i >= 0 && j >= 0 && i < NU - 1 && j < NV - 1 && !open(i, j), sx = (i, j) => cell(i, j) || cell(i, j - 1), sz = (i, j) => cell(i, j) || cell(i - 1, j); this.dead = new Uint8Array(n); this.bl = new Float32Array(n * 4); this.nb = new Uint16Array(n * 4);
    for (let j = 0, k = 0; j < NV; j++) for (let i = 0; i < NU; i++, k++) { const a = i / (NU - 1), b = j / (NV - 1); this.bl.set([(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], k * 4); if (!cell(i, j) && !cell(i - 1, j) && !cell(i, j - 1) && !cell(i - 1, j - 1)) this.dead[k] = 1; this.nb.set([sx(i - 1, j) && i ? k - 1 : k, sx(i, j) && i < NU - 1 ? k + 1 : k, sz(i, j - 1) && j ? k - NU : k, sz(i, j) && j < NV - 1 ? k + NU : k], k * 4); }
    this.aim(); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) this.p[k * 3 + c] = this.goals[k * 4 + c];
    this.q.set(this.p); const L = [], add = (a, b, r, s) => L.push([a, b, r, s]); const D = CELL * Math.SQRT2;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { if (i && sx(i - 1, j)) add(id(i - 1, j), id(i, j), CELL, 1); if (j && sz(i, j - 1)) add(id(i, j - 1), id(i, j), CELL, 1); if (cell(i - 1, j - 1)) { add(id(i - 1, j - 1), id(i, j), D, .22); add(id(i, j - 1), id(i - 1, j), D, .22); } if (i > 1 && sx(i - 1, j) && sx(i - 2, j)) add(id(i - 2, j), id(i, j), CELL * 2, .05); if (j > 1 && sz(i, j - 1) && sz(i, j - 2)) add(id(i, j - 2), id(i, j), CELL * 2, .05); }
    for (let i = L.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } this.A = Uint16Array.from(L, l => l[0]); this.B = Uint16Array.from(L, l => l[1]); this.Rl = Float32Array.from(L, l => l[2]); this.K = Float32Array.from(L, l => l[3] * .5);
    const g = this.g = new T.BufferGeometry(), I = [], cu = [], he = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { cu.push(i * CELL, j * CELL); he.push(cell(i, j) && cell(i - 1, j) && cell(i, j - 1) && cell(i - 1, j - 1) ? 0 : 1); if (cell(i - 1, j - 1)) { const k = id(i, j); I.push(k, k - 1, k - NU, k - 1, k - NU - 1, k - NU); } } this.at = new T.BufferAttribute(this.p, 3); this.an = new T.BufferAttribute(this.n, 3); this.at.usage = this.an.usage = T.DynamicDrawUsage; g.setAttribute("position", this.at); g.setAttribute("normal", this.an); g.setAttribute("cu", new T.Float32BufferAttribute(cu, 2)); g.setAttribute("hem", new T.Float32BufferAttribute(he, 1)); g.setIndex(I);
    const m = netMat(); m.userData.size.value.set(LEN, WID); this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; const inv = new T.MeshDepthMaterial({ side: T.DoubleSide }); this.mesh.customDepthMaterial = inv; inv.alphaHash = true; inv.opacity = .72; scene.add(this.mesh); this.normals(); this.lifted();
  }
  /* how far it is out: at every corner, and the furthest */
  get out() { return Math.min(...this.outs); } get wide() { return Math.max(...this.outs); } get up() { return Math.max(...this.ups); }
  /* tufts and leaves of grass keep it a little off the ground, everywhere a bit different; folds lie on top of each other */
  lifted() { const p = this.p; for (let k = 0; k < NU * NV; k++) { const x = p[k * 3], z = p[k * 3 + 2], h = noise(x * 2.6 + 31, z * 2.6), h2 = noise(x * 7 + 3, z * 7); this.lift[k] = .012 + .085 * h * h * h2 * 2 + .025 * h2 + this.lay[k]; } }
  /* where every knot would like to be: x, y, z and how strongly. outs: how far each corner is walked out (0: folded in a pile round the trunk). ups: how high each corner is lifted: with all four up the net is one funnel that ends at the heap. grip: the corner in your hands */
  aim() {
    const g = this.goals, { outs, ups, bl, trunk } = this, ox = trunk.x, oz = trunk.z, hx = ox + HX, hz = oz + HZ, hy = top(hx, hz), G = this.grip, flat = outs.every(o => o >= 1), peak = Math.max(...ups), high = peak > 0;
    for (let j = 0, k = 0, e = 0; j < NV; j++) for (let i = 0; i < NU; i++, k++, e += 4) {
      const X = i * CELL - R, Z = j * CELL - R, b = k * 4; let ax = Math.abs(X), az = Math.abs(Z), m = 0, w = .05, wy = 0;
      if (!flat) { const E = LO + (outs[0] * bl[b] + outs[1] * bl[b + 1] + outs[2] * bl[b + 2] + outs[3] * bl[b + 3]) * (R - LO); if (ax > E) { const f = (ax - E) / FOLD, q = Math.floor(f); ax = E - (q % 2 ? 1 - f + q : f - q) * FOLD * .92; m += q + 1; } if (az > E) { const f = (az - E) / FOLD, q = Math.floor(f); az = E - (q % 2 ? 1 - f + q : f - q) * FOLD * .92; m += q + 1; } if (m) { w = .3; wy = .06; } }
      this.lay[k] = m * .011; let x = X < 0 ? -ax : ax, z = Z < 0 ? -az : az; const far = Math.max(Math.abs(X), Math.abs(Z));
      /* the two sides of the slit lie one over the other */ if (!m && X < -.25 && az < .7) { z -= Math.sign(Z) * .085 * (1 - (az - .05) / .65) * Math.min(1, (-X - .25) / .4); w = .2; if (Z > 0 && az < .2) this.lay[k] = .012; }
      let A = 0; if (high) { A = ups[0] * bl[b] + ups[1] * bl[b + 1] + ups[2] * bl[b + 2] + ups[3] * bl[b + 3]; /* the rest of the net comes up a little too, or the olives would run off the lower edge */ A = Math.max(A, .35 * peak + .65 * A); const s = 1 - .055 * A; x *= s; z *= s; }
      x += ox; z += oz; let y = top(x, z) + .02 + this.lay[k];
      /* a collar round the trunk, so that nothing rolls into the hole */ if (far < .6) { y += .13 * (1 - Math.max(0, far - .25) / .35); wy = Math.max(wy, .25); }
      if (A > 0) { const d = Math.hypot(x - hx, z - hz), h = .29 * d + .36 * (1 - Math.exp(-d / .45)), a = Math.min(1, A * 1.15); y += Math.max(0, hy + .02 + h - y) * a; w = Math.max(w, .05 + .25 * A); wy = Math.max(wy, .35 * Math.min(1, A * 3)); }
      if (G) { const c = G.k, dx = X - CX[c] * R, dz = Z - CZ[c] * R, f = G.s * Math.exp(-(dx * dx + dz * dz) / .5); if (f > .01) { x += (G.x + dx * .8 - x) * f; z += (G.z + dz * .8 - z) * f; y += (Math.max(G.y - .25 * Math.hypot(dx, dz), y) - y) * f; w = Math.max(w, .4 * f); wy = Math.max(wy, .4 * f); } }
      g[e] = x; g[e + 1] = y; g[e + 2] = z; g[e + 3] = w; this.gy[k] = wy;
    }
  }
  /* put it down at once as it was left */
  set(out) { this.outs = Array.isArray(out) ? out.slice() : [out, out, out, out]; this.aim(); for (let k = 0; k < NU * NV; k++) for (let c = 0; c < 3; c++) this.p[k * 3 + c] = this.goals[k * 4 + c]; this.q.set(this.p); this.lifted(); this.awake = 60; this.alone = 0; this.moved = true; }
  /* a corner, the place it belongs to, and the heap */
  edge(o, k) { const e = ((k > 1 ? NV - 1 : 0) * NU + (k % 2 ? NU - 1 : 0)) * 3; return o.set(this.p[e], this.p[e + 1], this.p[e + 2]); }
  place(o, k) { const x = this.trunk.x + CX[k] * R, z = this.trunk.z + CZ[k] * R; return o.set(x, top(x, z), z); }
  heap(o) { const x = this.trunk.x + HX, z = this.trunk.z + HZ; return o.set(x, top(x, z), z); }
  /* how far from the trunk towards corner k a place is, 0 to 1 between the pile and the open net */
  along(k, x, z) { return (((x - this.trunk.x) * CX[k] + (z - this.trunk.z) * CZ[k]) / 2 - LO) / (R - LO); }
  /* how much a place belongs to corner k */
  share(k, x, z) { const a = clamp((x - this.trunk.x) / R / 2 + .5), b = clamp((z - this.trunk.z) / R / 2 + .5); return (k % 2 ? a : 1 - a) * (k > 1 ? b : 1 - b); }
  /* corner k in the hand at x, z: it stays near its way, whatever you do */
  hold(k, x, z, y, t, dt) { const lim = .9, d = LO + t * (R - LO), rx = this.trunk.x + CX[k] * d, rz = this.trunk.z + CZ[k] * d; let dx = x - rx, dz = z - rz; const m = Math.hypot(dx, dz); if (m > lim) { dx *= lim / m; dz *= lim / m; } const G = this.grip || (this.grip = { k, s: 0, x: rx, z: rz, y: 0 }); if (G.k !== k) Object.assign(G, { k, s: 0 }); const f = Math.min(1, dt * 9); if (G.s === 0) { this.edge(tv, k); G.x = tv.x; G.z = tv.z; } G.s = Math.min(1, G.s + dt * 5); G.x += (rx + dx - G.x) * f; G.z += (rz + dz - G.z) * f; G.y = y; }
  step(dt) {
    const { ups, wants } = this, off = ups.some((u, k) => u !== wants[k]), up = this.up; if (!this.grip && !off && this.awake <= 0) return false; const busy = !!this.grip || off || up > .5; if (off) for (let k = 0; k < 4; k++) { const d = wants[k] - ups[k], m = dt * (d > 0 ? .9 : .8); ups[k] += clamp(d, -m, m); } this.aim(); this.alone = busy ? 0 : (this.alone || 0) + dt;
    const calm = Math.max(0, 1 - Math.max(0, this.alone - .9) * .35), pw = dt * 60, tr0 = this.dt ? Math.min(2, dt / this.dt) : 1, fx = Math.pow(.975 * (.45 + .55 * calm), pw) * tr0, fy = Math.pow(.985 * (.45 + .55 * calm), pw) * tr0, p = this.p, q = this.q, n = NU * NV, A = this.A, B = this.B, Rl = this.Rl, K = this.K, g = -9.8 * dt * dt, ld = this.load; this.dt = dt; const soft = up > .02 ? .08 : .45, was = this.was, V = this.v; was.set(p); let mv = 0; const tx = this.trunk.x, tz = this.trunk.z, tr = this.trunk.r; if ((this.tick = (this.tick || 0) + 1) % 6 === 0) this.lifted();
    for (let k = 0, e = 0; k < n; k++, e += 3) { const vx = (p[e] - q[e]) * fx, vy = (p[e + 1] - q[e + 1]) * fy, vz = (p[e + 2] - q[e + 2]) * fx; q[e] = p[e]; q[e + 1] = p[e + 1]; q[e + 2] = p[e + 2]; p[e] += vx; p[e + 1] += vy + g; p[e + 2] += vz; }
    for (let it = 0; it < 7; it++) {
      for (let c = 0; c < A.length; c++) { const a = A[c] * 3, b = B[c] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-7, r = Rl[c]; let f = (d - r) / d * K[c]; if (d < r) f *= soft; p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f; p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f; }
    }
    { const G = this.goals, gy = this.gy; for (let k = 0, e = 0, f = 0; k < n; k++, e += 3, f += 4) { const w = 1 - Math.pow(1 - G[f + 3], pw), wy = gy[k] ? 1 - Math.pow(1 - gy[k], pw) : 0, dx = (G[f] - p[e]) * w, dy = (G[f + 1] - p[e + 1]) * wy, dz = (G[f + 2] - p[e + 2]) * w; p[e] += dx; p[e + 1] += dy; p[e + 2] += dz; /* led, not thrown */ q[e] += dx * .8; q[e + 1] += dy * .8; q[e + 2] += dz * .8; } }
    for (let k = 0, e = 0; k < n; k++, e += 3) {
      const x = p[e], z = p[e + 2], w = ld[k], y = top(x, z) + Math.max(.006, this.lift[k] - w * .02); if (p[e + 1] < y) { p[e + 1] = y; const fr = w > .1 ? .75 : .55; p[e] -= (p[e] - q[e]) * fr; p[e + 2] -= (p[e + 2] - q[e + 2]) * fr; if (q[e + 1] < y) q[e + 1] = y; } else if (w > 0) p[e + 1] -= Math.min(.004, w * .0006);
      const dx = p[e] - tx, dz = p[e + 2] - tz, d = dx * dx + dz * dz; if (d < tr * tr && p[e + 1] < this.trunk.top) { const s = tr / (Math.sqrt(d) + 1e-5); p[e] = tx + dx * s; p[e + 2] = tz + dz * s; }
      const m = Math.abs(p[e] - q[e]) + Math.abs(p[e + 1] - q[e + 1]) + Math.abs(p[e + 2] - q[e + 2]); if (m > .06) { /* never faster than the eye can follow */ const s = .06 / m; q[e] = p[e] - (p[e] - q[e]) * s; q[e + 1] = p[e + 1] - (p[e + 1] - q[e + 1]) * s; q[e + 2] = p[e + 2] - (p[e + 2] - q[e + 2]) * s; } if (m > mv) mv = m; ld[k] = w * .96;
    }
    /* how fast it really moves, for what lies on it */ for (let e = 0; e < n * 3; e++) V[e] = (p[e] - was[e]) / dt;
    this.awake = busy || mv > .0022 ? 60 : this.awake - 1; if (this.alone > 4) { this.awake = 0; q.set(p); } this.moved = true; return true;
  }
  normals() { const p = this.p, n = this.n, nb = this.nb; for (let e = 0, k = 0; e < NU * NV * 4; e += 4, k += 3) { const l = nb[e] * 3, r = nb[e + 1] * 3, u = nb[e + 2] * 3, d = nb[e + 3] * 3, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = Math.sqrt(x * x + y * y + z * z) + 1e-9; n[k] = x / m; n[k + 1] = y / m; n[k + 2] = z / m; } }
  draw() { if (!this.moved) return; this.moved = false; this.normals(); this.at.needsUpdate = this.an.needsUpdate = true; }
}
// which net lies uppermost at a place: for olives that fall, for feet, and for the grass that gets pressed down
const GC = .1, GN = 160; export class Cover {
  constructor(nets, tex) { this.nets = nets; this.k = new Int32Array(GN * GN); this.y = new Float32Array(GN * GN); this.tex = tex; this.build(); }
  build() { const { k, y } = this; k.fill(-1); y.fill(-1e3); this.nets.forEach((n, w) => { const p = n.p; for (let i = 0, e = 0; i < NU * NV; i++, e += 3) { if (n.dead[i]) continue; const a = Math.floor(p[e] / GC) + GN / 2, b = Math.floor(p[e + 2] / GC) + GN / 2, h = p[e + 1]; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = a + dx, z = b + dz; if (x < 0 || z < 0 || x >= GN || z >= GN) continue; const c = z * GN + x, hh = h - (dx || dz ? .06 : 0); if (hh > y[c]) { y[c] = hh; k[c] = w * 65536 + i; } } } }); }
  at(x, z) { const a = Math.floor(x / GC) + GN / 2, b = Math.floor(z / GC) + GN / 2; return a < 0 || b < 0 || a >= GN || b >= GN ? -1 : b * GN + a; }
  over(x, z) { const c = this.at(x, z); return c < 0 || this.k[c] < 0 ? -1e3 : this.y[c]; }
  press(B) { const d = this.tex.image.data; for (let j = 0, c = 0; j < GN; j++) for (let i = 0; i < GN; i++, c++) d[c * 4] = this.k[c] < 0 ? 255 : clamp((this.y[c] - base((i + .5 - GN / 2) * GC, (j + .5 - GN / 2) * GC)) / .25) * 250; /* olives in the grass press it down, so that none is lost from sight */ if (B) for (let i = 0; i < B.N; i++) if (B.net[i] < 0 && (B.st[i] === 1 || B.st[i] === 2)) { const c = this.at(B.x[i], B.z[i]); if (c >= 0 && this.k[c] < 0) d[c * 4] = 10; } this.tex.needsUpdate = true; }
}
export const pressTex = () => { const t = new T.DataTexture(new Uint8Array(GN * GN * 4).fill(255), GN, GN); t.needsUpdate = true; return t; };
