/* Unpacks the sculpted shapes in shapes.js (donkey, hens, cat, birds). People are in mannequin.js. */
import { LIST, DATA } from "./shapes.js?s=b64924ef";
const { abs, hypot } = Math;
/* ---- unpacking ---- */
let RAW = null; const parts = new Map();
export function shape(name, low) {
  const id = name + (low ? 1 : 0); let m = parts.get(id); if (m) return m; if (!RAW) { const s = atob(DATA); RAW = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) RAW[i] = s.charCodeAt(i); }
  const L = LIST[name], q = L[0]; let at = L[low && L[3] !== undefined ? 3 : 2]; const vi = () => { let n = 0, s = 0, b; do { b = RAW[at++]; n |= (b & 127) << s; s += 7; } while (b > 127); return n; }, zz = () => { const n = vi(); return n & 1 ? -(n + 1) / 2 : n / 2; };
  const N = vi(), M = vi(), p = new Float32Array(N * 3), n = new Float32Array(N * 3), a = new Float32Array(N), ix = new Uint16Array(M); for (let k = 0; k < 3; k++) { let l = 0; for (let i = 0; i < N; i++) { l += zz(); p[i * 3 + k] = l * q; } }
  for (let i = 0; i < N; i++) { let x = (RAW[at + i] - 127) / 126, y = (RAW[at + N + i] - 127) / 126; const z = 1 - abs(x) - abs(y); if (z < 0) { const X = x; x = (1 - abs(y)) * (x < 0 ? -1 : 1); y = (1 - abs(X)) * (y < 0 ? -1 : 1); } const l = hypot(x, y, z) || 1; n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; a[i] = RAW[at + 2 * N + i] / 252; } at += 3 * N;
  let h = 0; for (let i = 0; i < M; i++) { ix[i] = h - vi(); if (ix[i] === h) h++; } m = { p, n, a, ix, half: L[1] }; parts.set(id, m); return m;
}
