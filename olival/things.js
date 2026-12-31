/* Olival: things in the style of the people (donkey, vehicles, shops, presses), out of stock.js, which things/build/all.py writes. Every facet has one flat colour and its own soft shade.
   A shape holds the whole model and three lighter ones one after the other, as hookLevels() in models.js draws them (userData.lod). */
import * as T from "./three.full.js?v=407"; import { AT, DATA } from "./stock.js?s=bea94e5e";
let raw = null; const files = new Map(), LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), WARM = [.77, 1, 1.19];
export const has = id => id in AT;
/** the lists of a thing: P corners in metres, I three corners a triangle, C its colour, A shade of its corners, L [[triangles that stay, their corners]], J W bones, X what turns: [from corner, to corner, axis, middle x y z, turn for a metre] */
export function file(id) {
  let f = files.get(id); if (f) return f; const H = AT[id]; if (!raw) { const s = atob(DATA); raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i); }
  let at = H.at; const take = (A, n) => { const a = new A(raw.slice(at, at + n * A.BYTES_PER_ELEMENT).buffer); at += n * A.BYTES_PER_ELEMENT; return a; }, pad = () => { at = Math.ceil(at / 4) * 4; };
  const Q = take(Int16Array, H.v * 3), P = Float32Array.from(Q, x => x * H.s / 100), I = take(Uint16Array, H.t * 3), C = take(Uint8Array, H.t * 3), A = take(Uint8Array, H.t * 3); pad(); const L = H.lod.map(n => [take(Uint16Array, n), take(Uint16Array, n * 3)]); f = { P, I, C, A, L, X: H.turn || [] }; if (H.skin) { f.J = take(Uint8Array, H.v * 4); f.W = take(Uint8Array, H.v * 4); } files.set(id, f); return f;
}
/** a shape. o.P: other places for the corners (a pose), o.dye: [[from, to]] colours to change (0 to 255 each) */
export function thing(id, o = {}) {
  const f = file(id), P = o.P || f.P, all = [[null, f.I], ...f.L], n = all.reduce((s, l) => s + l[1].length, 0), p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), ji = f.J && o.skin ? new Uint8Array(n * 4) : null, jw = ji && new Uint8Array(n * 4), turn = f.X.length ? new Float32Array(n * 4) : null, lod = []; let k = 0, from = 0;
  for (const [T_, I] of all) {
    for (let t = 0; t < I.length / 3; t++) { const u = T_ ? T_[t] : t, a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, d = I[t * 3 + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b] - ax, by = P[b + 1] - ay, bz = P[b + 2] - az, dx = P[d] - ax, dy = P[d + 1] - ay, dz = P[d + 2] - az; let nx = by * dz - bz * dy, ny = bz * dx - bx * dz, nz = bx * dy - by * dx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let j = 0; j < 3; j++, k++) { const v = I[t * 3 + j], s = .34 + .66 * (f.A[u * 3 + j] / 255) ** .95; for (let x = 0; x < 3; x++) { p[k * 3 + x] = P[v * 3 + x]; c[k * 3 + x] = LIN[f.C[u * 3 + x]] * s ** WARM[x]; } q[k * 3] = nx; q[k * 3 + 1] = ny; q[k * 3 + 2] = nz; if (ji) for (let x = 0; x < 4; x++) { ji[k * 4 + x] = f.J[v * 4 + x]; jw[k * 4 + x] = f.W[v * 4 + x]; }
        if (turn) for (const [v0, v1, axis, x, y, z, r] of f.X) if (v >= v0 && v < v1) { const m = [[y, z], [x, z], [x, y]][axis]; turn[k * 4] = axis + 1; turn[k * 4 + 1] = m[0]; turn[k * 4 + 2] = m[1]; turn[k * 4 + 3] = r; } } }
    lod.push([from, k - from]); from = k;
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(q, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3)); if (ji) { g.setAttribute("skinIndex", new T.BufferAttribute(ji, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(jw, 4, true)); } if (turn) g.setAttribute("turn", new T.BufferAttribute(turn, 4));
  g.userData.lod = lod; g.setDrawRange(...lod[0]); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
/** several shapes as one: [[shape, matrix]] */
export function merge(l) {
  const n = l.reduce((s, [g]) => s + g.attributes.position.count, 0), out = {}, lod = []; let k = 0; const names = new Set(l.flatMap(([g]) => Object.keys(g.attributes))); for (const a of names) { const s = l.find(([g]) => g.attributes[a])[0].attributes[a].itemSize; out[a] = new Float32Array(n * s); } const N = new T.Matrix3(), v = new T.Vector3();
  for (let q = 0; q < 4; q++) { const from = k; for (const [g, m] of l) { const [a, c] = g.userData.lod[q], p = g.attributes.position, r = g.attributes.normal; if (m) N.getNormalMatrix(m); for (let i = a; i < a + c; i++, k++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(out.position, k * 3); v.fromBufferAttribute(r, i); if (m) v.applyMatrix3(N).normalize(); v.toArray(out.normal, k * 3); for (const x of names) if (x !== "position" && x !== "normal" && g.attributes[x]) { const e = g.attributes[x], s = e.itemSize; for (let j = 0; j < s; j++) out[x][k * s + j] = e.array[i * s + j]; } } } lod.push([from, k - from]); }
  const g = new T.BufferGeometry(); for (const x of names) g.setAttribute(x, new T.BufferAttribute(out[x], out[x].length / n)); g.userData.lod = lod; g.setDrawRange(...lod[0]); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
