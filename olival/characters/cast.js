/* Olival: everybody's shape out of ../bodies.js (written by build/lod.py). The game and the viewer both get their people here.
   Level 0 = the whole model, 1 = half the polygons, 2 = about a sixth, for far away. */
import * as BOX from "../bodies.js?s=c87999bd"; import { read } from "./person.js?v=6"; import { parse, shapeOf } from "./village.js?v=3";
const { AT, DATA } = BOX;
const bytes = s => { const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; };
/* undoes build/squeeze.py: first the runs that were there before, then the differences */
function unpack() {
  const L = bytes(DATA), H = BOX.HOW; if (!H) return L; const F = new Uint8Array(H.size), out = new Uint8Array(H.size), R = new Uint32Array(bytes(H.runs).buffer), n = R.length / 3; let i = 0, o = 0; for (let k = 0; k < n; k++) { const l = R[k], m = R[n + k], p = R[2 * n + k]; F.set(L.subarray(i, i + l), o); i += l; o += l; F.copyWithin(o, p, p + m); o += m; } F.set(L.subarray(i), o);
  for (let q = 0, at = 0; q < H.plan.length; q += 2) { const n = H.plan[q], k = H.plan[q + 1], h = n / 2, was = [0, 0, 0]; if (!k) out.set(F.subarray(at, at + n), at); else for (let i = 0; i < h; i++) { const z = F[at + i] | F[at + h + i] << 8, v = was[i % k] = was[i % k] + (z >> 1 ^ -(z & 1)) & 65535; out[at + i * 2] = v & 255; out[at + i * 2 + 1] = v >> 8; } at += n; } return out;
}
let raw = null; const files = new Map();
function file(name) {
  let f = files.get(name); if (f) return f; if (!raw) raw = unpack();
  const [at, n, less] = AT[name], buf = raw.slice(at, at + n).buffer, lod = []; let p = at + n; for (const k of less) { const q = new Uint16Array(raw.slice(p, p + k * 2).buffer), i = new Uint16Array(raw.slice(p + k * 2, p + k * 8).buffer); lod.push([q, i]); p += k * 8; } files.set(name, f = { buf, lod }); return f;
}
/** father, son or boy */
export const body = (name, level = 0) => { const f = file(name); return read(f.buf, level ? f.lod[level - 1] : null); };
const kits = new Map(), kit = name => { if (!kits.has(name)) { const f = file(name); kits.set(name, parse(f.buf, f.lod)); } return kits.get(name); };
/** somebody rolled by the dice of village.js */
export const villager = (m, level = 0) => shapeOf(kit(m.her ? "women" : "village"), m, level);
