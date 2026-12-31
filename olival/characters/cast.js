/* Olival: everybody's shape out of ../bodies.js (written by build/lod.py). The game and the viewer both get their people here.
   Level 0 = the whole model, 1 = half the polygons, 2 = about a sixth, for far away. */
import { AT, DATA } from "../bodies.js?b=0"; import { read } from "./person.js?v=6"; import { parse, shapeOf } from "./village.js?v=3";
let raw = null; const files = new Map();
function file(name) {
  let f = files.get(name); if (f) return f; if (!raw) { const s = atob(DATA); raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i); }
  const [at, n, less] = AT[name], buf = raw.slice(at, at + n).buffer, lod = []; let p = at + n; for (const k of less) { const q = new Uint16Array(raw.slice(p, p + k * 2).buffer), i = new Uint16Array(raw.slice(p + k * 2, p + k * 8).buffer); lod.push([q, i]); p += k * 8; } files.set(name, f = { buf, lod }); return f;
}
/** father, son or boy */
export const body = (name, level = 0) => { const f = file(name); return read(f.buf, level ? f.lod[level - 1] : null); };
const kits = new Map(), kit = name => { if (!kits.has(name)) { const f = file(name); kits.set(name, parse(f.buf, f.lod)); } return kits.get(name); };
/** somebody rolled by the dice of village.js */
export const villager = (m, level = 0) => shapeOf(kit(m.her ? "women" : "village"), m, level);
