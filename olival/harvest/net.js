// the net: two halves of real cloth, one on each side of the trunk. The cloth finds its own wrinkles, but it runs on rails (goal()): pulled out it always lies wide and flat, lifted at the edge it is always a bowl in which the olives roll into one heap
import * as T from "./three.js?v=3"; import { noise, clamp, smooth } from "./util.js?v=3"; import { top, base } from "./land.js?v=3"; import { netMat } from "./mats.js?v=3";
export const NU = 60, NV = 35, CELL = .092, LEN = (NU - 1) * CELL, WID = (NV - 1) * CELL, HEAP = 1.0;
export class Net {
  constructor(scene, side, trunk) {
    const n = NU * NV; this.side = side; this.trunk = trunk; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.load = new Float32Array(n); this.lift = new Float32Array(n); this.out = 0; this.up = 0; this.pull = 0; this.want = 0; this.goals = new Float32Array(n * 4); this.gy = new Float32Array(n); this.was = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.awake = 200; this.still = 0;
    this.aim(); for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) this.p[k * 3 + c] = this.goals[k * 4 + c];
    this.q.set(this.p); const L = [], add = (a, b, r, s) => L.push([a, b, r, s]), id = (i, j) => j * NU + i; const D = CELL * Math.SQRT2;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { if (i) add(id(i - 1, j), id(i, j), CELL, 1); if (j) add(id(i, j - 1), id(i, j), CELL, 1); if (i && j) { add(id(i - 1, j - 1), id(i, j), D, .22); add(id(i, j - 1), id(i - 1, j), D, .22); } if (i > 1) add(id(i - 2, j), id(i, j), CELL * 2, .05); if (j > 1) add(id(i, j - 2), id(i, j), CELL * 2, .05); }
    for (let i = L.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } this.A = Uint16Array.from(L, l => l[0]); this.B = Uint16Array.from(L, l => l[1]); this.Rl = Float32Array.from(L, l => l[2]); this.K = Float32Array.from(L, l => l[3] * .5);
    const g = this.g = new T.BufferGeometry(), I = [], cu = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { cu.push(i * CELL, j * CELL); if (i && j) { const k = id(i, j); I.push(k, k - 1, k - NU, k - 1, k - NU - 1, k - NU); } } this.at = new T.BufferAttribute(this.p, 3); this.an = new T.BufferAttribute(this.n, 3); this.at.usage = this.an.usage = T.DynamicDrawUsage; g.setAttribute("position", this.at); g.setAttribute("normal", this.an); g.setAttribute("cu", new T.Float32BufferAttribute(cu, 2)); g.setIndex(I);
    const m = netMat(); m.userData.size.value.set(LEN, WID); this.mesh = new T.Mesh(g, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; const inv = new T.MeshDepthMaterial({ side: T.DoubleSide }); this.mesh.customDepthMaterial = inv; inv.alphaHash = true; inv.opacity = .72; scene.add(this.mesh); this.normals();  this.lifted();
  }
  /* tufts and leaves of grass keep it a little off the ground, everywhere a bit different */
  lifted() { const p = this.p; for (let k = 0; k < NU * NV; k++) { const x = p[k * 3], z = p[k * 3 + 2], u = k % NU, v = k / NU | 0; const h = noise(x * 2.6 + 31, z * 2.6), h2 = noise(x * 7 + 3, z * 7); let c = 0; if (v + 5 < NV) { const b = (k + 5 * NU) * 3; c = 1 - Math.min(1, Math.hypot(p[b] - x, p[b + 2] - z) / (5 * CELL)); } if (c > .4) this.fold = 1; this.lift[k] = .012 + .085 * h * h * h2 * 2 + .025 * h2 + c * .02 * (v / 5 % 7); } }
  /* where every knot would like to be: x, y, z and how strongly. out: 0 rolled up at the trunk, 1 all pulled out. pull: the edge is in somebody's hands. up: 0 flat, 1 the edge lifted, so that everything rolls to the lowest place, HEAP metres from the trunk */
  aim() {
    const g = this.goals, s = this.side, W = WID * .985, E = this.out * W, up = smooth(0, 1, this.up), hz = s * (.16 + HEAP), hy = top(0, hz);
    for (let j = 0, e = 0; j < NV; j++) for (let i = 0; i < NU; i++, e += 4) {
      const a = j / (NV - 1) * W, X = (i / (NU - 1) - .5) * LEN * .985; let x = X, z, y, w = .05, wy = 0;
      if (a <= E + 1e-4) { z = .16 + a; y = top(x, s * z) + .02; if (this.pull > 0) { const n = 1 - Math.min(1, (E - a) / .8); y += .7 * this.pull * n * n * Math.exp(-(X * X) / 1.6); wy = n * .3; } } else { const f = (a - E) / .2, m = Math.floor(f), t = m % 2 ? 1 - f + m : f - m; z = .16 + E + t * .15 + noise(i * .3, m * 3.1) * .06; y = top(x, s * z) + .015 + m * .013 + .7 * this.pull * Math.exp(-(X * X) / 1.6); w = .4; wy = this.pull > 0 ? .4 : .05; }
      if (up > 0) { /* a funnel with its lowest point at the heap, steeper towards the trunk, and as much narrower as the cloth needs to go up and down */ const d = a - HEAP, sz = (d > 0 ? .52 : .95) * up, sx = .44 * up, nz = 1 / Math.sqrt(1 + sz * sz), nx = 1 / Math.sqrt(1 + sx * sx), h = Math.sqrt((d * sz) ** 2 + (X * sx) ** 2 + .0016) - .04; x = X * nx; z = .16 + HEAP + d * nz; const lie = top(x, s * z) + .02; y += (Math.max(lie, hy + .02 + h) - y) * Math.min(1, up * 3); w = .05 + .3 * up; wy = .35 * Math.min(1, up * 3); }
      g[e] = x; g[e + 1] = y; g[e + 2] = s * z; g[e + 3] = w; this.gy[e >> 2] = wy;
    }
  }
  /* put it down at once as it was left */
  set(out) { this.out = out; this.aim(); for (let k = 0; k < NU * NV; k++) for (let c = 0; c < 3; c++) this.p[k * 3 + c] = this.goals[k * 4 + c]; this.q.set(this.p); this.lifted(); this.awake = 60; this.alone = 0; this.moved = true; }
  /* the middle of its free edge, where a hand can take it */
  edge(o) { const e = ((NV - 1) * NU + (NU >> 1)) * 3; return o.set(this.p[e], this.p[e + 1], this.p[e + 2]); }
  heap(o) { const z = this.side * (.16 + HEAP); return o.set(0, top(0, z), z); }
  step(dt) {
    if (this.pull <= 0 && this.up === this.want && this.awake <= 0) return false; const busy = this.pull > 0 || this.up !== this.want || this.up > .5; if (this.up !== this.want) { const d = this.want - this.up, m = dt * (d > 0 ? .8 : 1); this.up += clamp(d, -m, m); } this.aim(); this.alone = busy ? 0 : (this.alone || 0) + dt;
    const calm = Math.max(0, 1 - Math.max(0, this.alone - .9) * .35), pw = dt * 60, tr0 = this.dt ? Math.min(2, dt / this.dt) : 1, fx = Math.pow(.975 * (.45 + .55 * calm), pw) * tr0, fy = Math.pow(.985 * (.45 + .55 * calm), pw) * tr0, p = this.p, q = this.q, n = NU * NV, A = this.A, B = this.B, Rl = this.Rl, K = this.K, g = -9.8 * dt * dt, ld = this.load; this.dt = dt; const soft = this.up > .02 ? .08 : .45, was = this.was, V = this.v; was.set(p); let mv = 0; const tx = this.trunk.x, tz = this.trunk.z, tr = this.trunk.r; if ((this.tick = (this.tick || 0) + 1) % 6 === 0) this.lifted();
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
  normals() { const p = this.p, n = this.n; for (let j = 0, k = 0; j < NV; j++) for (let i = 0; i < NU; i++, k += 3) { const l = i ? k - 3 : k, r = i < NU - 1 ? k + 3 : k, u = j ? k - NU * 3 : k, d = j < NV - 1 ? k + NU * 3 : k, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = Math.sqrt(x * x + y * y + z * z) + 1e-9; n[k] = x / m; n[k + 1] = y / m; n[k + 2] = z / m; } }
  draw() { if (!this.moved) return; this.moved = false; this.normals(); this.at.needsUpdate = this.an.needsUpdate = true; }
}
// which net lies uppermost at a place: for olives that fall, for feet, and for the grass that gets pressed down
const GC = .1, GN = 160; export class Cover {
  constructor(nets, tex) { this.nets = nets; this.k = new Int32Array(GN * GN); this.y = new Float32Array(GN * GN); this.tex = tex; this.build(); }
  build() { const { k, y } = this; k.fill(-1); y.fill(-1e3); this.nets.forEach((n, w) => { const p = n.p; for (let i = 0, e = 0; i < NU * NV; i++, e += 3) { const a = Math.floor(p[e] / GC) + GN / 2, b = Math.floor(p[e + 2] / GC) + GN / 2, h = p[e + 1]; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = a + dx, z = b + dz; if (x < 0 || z < 0 || x >= GN || z >= GN) continue; const c = z * GN + x, hh = h - (dx || dz ? .06 : 0); if (hh > y[c]) { y[c] = hh; k[c] = w * 65536 + i; } } } }); }
  at(x, z) { const a = Math.floor(x / GC) + GN / 2, b = Math.floor(z / GC) + GN / 2; return a < 0 || b < 0 || a >= GN || b >= GN ? -1 : b * GN + a; }
  over(x, z) { const c = this.at(x, z); return c < 0 || this.k[c] < 0 ? -1e3 : this.y[c]; }
  press(B) { const d = this.tex.image.data; for (let j = 0, c = 0; j < GN; j++) for (let i = 0; i < GN; i++, c++) d[c * 4] = this.k[c] < 0 ? 255 : clamp((this.y[c] - base((i + .5 - GN / 2) * GC, (j + .5 - GN / 2) * GC)) / .25) * 250; /* olives in the grass press it down, so that none is lost from sight */ if (B) for (let i = 0; i < B.N; i++) if (B.net[i] < 0 && (B.st[i] === 1 || B.st[i] === 2)) { const c = this.at(B.x[i], B.z[i]); if (c >= 0 && this.k[c] < 0) d[c * 4] = 10; } this.tex.needsUpdate = true; }
}
export const pressTex = () => { const t = new T.DataTexture(new Uint8Array(GN * GN * 4).fill(255), GN, GN); t.needsUpdate = true; return t; };
