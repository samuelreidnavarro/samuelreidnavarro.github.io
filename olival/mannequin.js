/* Olival: who looks like what, and how the shapes of characters/ (Samuel's models of 31 December 2026) hang on the skeleton of people.js.
   João = son, as a child = boy, Francisco = father; everybody else comes out of the dice of characters/village.js, always the same for the same name. */
import * as T from "./three.full.js?v=471";
import { body, villager } from "./characters/cast.js?v=2";
import { roll, rollHer, PALETTE, HERS } from "./characters/village.js?v=3";
const { max, min, abs, hypot, round } = Math, V = (x, y, z) => new T.Vector3(x, y, z), S = x => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); }, lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const seedOf = name => { let s = 17; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; return s; };
const DRUNK = /^(Zé da Adega|Tó Garrafão|Chico Tinto|Quim|Adelaide)/, YOUNG = /^(Finn|Lena|Jonas|Malte|Frieda|Yuki|Oona|Caleb|Tane|Eilidh|Rafael|Mariana|Diogo|Catarina|Bruno|Sofia|Vera|Sónia)/;
/** what the dice say for a name. L: its looks() in people.js */
export function rolled(name, L) {
  const s = seedOf(name), m = L.fem ? rollHer(s, s * 3 + 1) : roll(s, s * 3 + 1), P = L.fem ? HERS : PALETTE, c = m.c, drunk = DRUNK.test(name), fresh = YOUNG.test(name) || L.kid, dark = c => P.grey.includes(c);
  if (!L.fem && !drunk) { m.red *= .3; m.sleepy *= .35; m.fat = min(m.fat, .5); }
  if (fresh) { m.young = L.kid ? 1 : max(m.young, .7); if (dark(c.hair)) c.hair = P.hair[s % P.hair.length]; m.fat = min(m.fat, .1); if (!L.fem) { m.stubble = min(m.stubble, .15); m.noseW = min(m.noseW, 1.05); m.droop = min(m.droop, 0); m.browT = min(m.browT, .9); if (m.face !== "stubble" && s % 3) m.face = "stubble"; if (m.top === "bald" && m.hat === "none") m.top = "messy"; } }
  if (L.old) { m.young = 0; if (!dark(c.hair)) c.hair = P.grey[s % P.grey.length]; }
  if (L.kid && L.fem) Object.assign(m, { head: "none", hair: ["braid", "bob", "long"][s % 3], apron: "", low: "midi", vest: false, rings: false, widow: false, neck: "open", red: .1, noseW: .8, noseL: .6, droop: -.6, browT: .3, jaw: -.06, cheeks: .12, fat: -.6 });
  /* João many years later (saga.js) */ if (name === "João, old") { Object.assign(m, { hat: "beanie", over: "braces", neck: "open", face: "tache", tacheH: 1, tacheW: .95, fringe: true, burn: true, fat: .2, stubble: .3, red: .1, young: 0, sleepy: .4, noseW: 1, noseL: 1, droop: 0, tall: 0, size: 1 }); Object.assign(c, { skin: "#e9b890", shirt: "#dacdb2", pants: "#5e5347", hat: "#c9643a", strap: "#6f4d33", hair: "#aaa194", boot: "#885a3a" }); }
  /* girls do not wear the black of the widows */ if (L.kid && L.fem && c.shirt === "#47443f") { c.shirt = P.shirt[s % P.shirt.length]; c.skirt = P.skirt[1 + s % 5]; }
  /* the man from Cuervo Negro, in his dark suit */ if (name === "Don Ramón") { Object.assign(m, { hat: "felt", over: "vest", neck: "scarf", face: "tache", top: "combed", tacheH: .55, tacheW: .8, fat: .4, stubble: .05, red: .1, young: 0, sleepy: .5, browTilt: .22, browT: 1.2 }); Object.assign(c, { shirt: "#e6dfce", vest: "#3b3734", pants: "#3b3734", hat: "#2f2824", scarf: "#8f3f33", hair: "#6f675d", boot: "#54443a" }); }
  if (name === "Padre Anselmo") { m.hat = "none"; m.over = "none"; m.neck = "open"; m.top = "combed"; c.shirt = "#47443f"; c.pants = "#3b3734"; m.face = "stubble"; }
  return m;
}
/* some parts of a shape only */
function only(H, keep) { const l = []; let at = 0; const parts = []; for (const [n, k] of H.parts) { let c = 0; for (let t = at; t < at + k; t++) if (keep(n, t)) { l.push(t); c++; } if (c) parts.push([n, c]); at += k; } const pick = A => { const o = new A.constructor(l.length * 3); l.forEach((t, i) => { for (let x = 0; x < 3; x++) o[i * 3 + x] = A[t * 3 + x]; }); return o; }; return { ...H, I: pick(H.I), C: pick(H.C), A: pick(H.A), parts }; }
/* a second shape on the same bones */
function plus(a, b) { const n = a.P.length / 3, cat = (x, y) => { const o = new x.constructor(x.length + y.length); o.set(x); o.set(y, x.length); return o; }; return { ...a, P: cat(a.P, b.P), I: cat(a.I, b.I.map(i => i + n)), J: cat(a.J, b.J), W: cat(a.W, b.W), C: cat(a.C, b.C), A: cat(a.A, b.A), parts: [...a.parts, ...b.parts] }; }
const bareHead = level => { const m = { ...roll(1, 1), hat: "none", top: "combed", fringe: false, burn: false, young: 0, sleepy: 0, red: 0, stubble: 0, noseW: 1, noseL: 1, droop: 0, wide: 1, jaw: 0, cheeks: 0, long: 1, ears: 1, stick: 0, browT: 1, browUp: 0, browTilt: 0, size: 1, fat: 0, tall: 0 }; m.c = { ...m.c, hair: "#684f38", skin: "#e9b890" };
  const H = villager(m, level), hat = new Set(H.from.filter(p => !/^(body|eye|brow|tache|beard|burn|braces|face|ear|open|scarf)/.test(p))); return only(H, (n, t) => (n === "Hair" || n === "Head") && hat.has(H.from[H.I[t * 3]])); };
/* other colours for the boy's clothes: the children of the village */
function dyed(H, s) { const at = (l, k) => rgb(l[(s >> k) % l.length]), want = { Shirt: at(PALETTE.shirt, 0), Trousers: at(PALETTE.pants, 2), Beanie: at(PALETTE.beanie, 1), Hair: at(PALETTE.hair, 3), Braces: at(PALETTE.strap, 1) }, was = { Shirt: "#dacdb2", Trousers: "#5e5347", Beanie: "#c9643a", Hair: "#684f38", Braces: "#6f4d33" }, C = H.C.slice(); let t = 0; for (const [n, k] of H.parts) { const a = want[n], b = a && rgb(was[n]); if (a) for (let i = t * 3; i < (t + k) * 3; i++) C[i] = min(255, round(C[i] * a[i % 3] / b[i % 3])); t += k; } return { ...H, C }; }
/** the shape for a name. level: 0 whole, 1 half, 2 a sixth */
export function shapeFor(name, L, level) {
  if (name === "You") return body(L.kid ? "boy" : "son", level);
  if (/^Francisco Ribeiro/.test(name)) { const H = body("father", level); return name === "Francisco Ribeiro" ? H : plus(only(H, n => n !== "Hat"), bareHead(level)); }
  if (L.kid && !L.fem) { return dyed(body("boy", level), seedOf(name)); }
  return villager(rolled(name, L), level);
}
/** the father's hat by itself, its brim at the height 0 */
export function hat() { const H = only(body("father"), n => n === "Hat"); return mesh(H, 1.098, null).translate(0, -1.735, -.047) /* it is cut out of the whole figure, where it sits up on the head */; }

/* ---- a shape on the game's bones ----
   0 hips 1 chest 2 head, 3 4 / 5 6 upper arm and forearm (left / right), 7 8 9 / 10 11 12 thigh, shin, foot, 13 upper lids, 14 15 toes, 16 jaw, 17 20 eyeballs, 18 19 fingers, 21 22 hands, 23 24 finger ends, 25 26 brows, 27 28 corners of the mouth.
   ".L" of the files is the figure's left, x > 0, the game's "right" */
const HIP = .966, D = V(.05, -1, .1).normalize(), FIST = [8.8, 13.6];
/** the measures of a figure (metres, as large as the game's people): where its joints are; how far the game stretches its arms */
export function measure(H) {
  const at = Object.fromEntries(H.bones.map(([n, , x, y, z]) => [n, V(x, y, z)])), K = HIP * 100 / at.hips.y, k = K / 100, small = at.hips.y / 88, m = v => v.clone().multiplyScalar(k), d = (a, b) => at[a].distanceTo(at[b]) * k;
  /* the eyes: the middle of the ball that x > 0 belongs to */
  let t0 = 0; const box = new T.Box3(), v = V(0, 0, 0); for (const [n, c] of H.parts) { if (n === "Eye") for (let i = t0 * 3; i < (t0 + c) * 3; i++) { const o = H.I[i] * 3; if (H.P[o] > 0) box.expandByPoint(v.set(H.P[o] / 100, H.P[o + 1] / 100, H.P[o + 2] / 100)); } t0 += c; }
  const r = (box.max.x - box.min.x) / 2, eye = V((box.max.x + box.min.x) / 2, (box.max.y + box.min.y) / 2, box.max.z - r), u = r / 2.65, up = d("upperarm.L", "forearm.L"), fore = d("forearm.L", "hand.L"), long = max(1, .535 / (up + fore)), thigh = d("thigh.L", "shin.L"), shin = d("shin.L", "foot.L");
  const drop = (at.hips.y - at["thigh.L"].y) * k, ankle = at["foot.L"].y * k, legs = max(1, (.846 - (drop - .025) - (ankle - .095)) / (thigh + shin));
  return { K, u, small, at, eye, r, spine: (at.chest.y - at.hips.y) * k, neck: (at.head.y - at.chest.y) * k, neckZ: (at.head.z - at.chest.z) * k, shX: at["upperarm.L"].x * k, shY: (at["upperarm.L"].y - at.chest.y) * k, up: up * long, fore: fore * long, long, hipX: at["thigh.L"].x * k, drop, thigh: thigh * legs, shin: shin * legs, legs, ankle, hs: FIST[0] * k * small ** .5 / .083 / 1.0, out: at["hand.L"].x * k * .75,
    /* from the head's joint */ EYE: m(eye.clone().sub(at.head)), JAW: V(0, (eye.y - 5 * u - at.head.y) * k, 2 * u * k), BROW: V(5.4 * u * k, (eye.y + 3.4 * u - at.head.y) * k, (eye.z + r) * k), LIP: V(4.2 * u * k, (eye.y - 10 * u - at.head.y) * k, (eye.z + r + .5 * u) * k) };
}
const basis = (y, z) => { const Y = y.clone().normalize(), Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize(), X = Y.clone().cross(Z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); };
/** where every bone sits in the shape as it was sculpted, turned back; toe: the ball of the foot seen from the ankle */
export function binding(R) {
  const B = [], k = R.K / 100, a = R.at, m = v => v.clone().multiplyScalar(k), head = m(a.head), set = (i, p, q = new T.Quaternion(), long = 1) => B[i] = new T.Matrix4().compose(p, q, V(1, 1 / long, 1)).invert(), flip = v => V(-v.x, v.y, v.z), F = V(0, 0, 1);
  set(0, m(a.hips)); set(1, m(a.chest)); set(2, head);
  for (const s of [-1, 1]) {
    const g = s > 0 ? 1 : 0, w = v => s > 0 ? v.clone() : flip(v), sh = w(m(a["upperarm.L"])), el = w(m(a["forearm.L"])), wr = w(m(a["hand.L"])), hi = w(m(a["thigh.L"])), kn = w(m(a["shin.L"])), an = w(m(a["foot.L"])), to = w(m(a["toe.L"])), d = w(D), thumb = w(V(-.74, 0, .67)), q = basis(d.clone().negate(), thumb);
    set(3 + g * 2, sh, basis(sh.clone().sub(el), F), R.long); set(4 + g * 2, el, basis(el.clone().sub(wr), F.clone().lerp(thumb, .5)), R.long);
    set(21 + g, wr, q); set(18 + g, wr.clone().addScaledVector(d, FIST[0] * k * R.size), q); set(23 + g, wr.clone().addScaledVector(d, FIST[1] * k * R.size), q);
    set(7 + g * 3, hi, basis(hi.clone().sub(kn), F), R.legs); set(8 + g * 3, kn, basis(kn.clone().sub(an), F), R.legs); const f = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), s * .2); set(9 + g * 3, an, f); set(14 + g, to, f); if (g) R.toe = to.clone().sub(an).applyQuaternion(f.clone().invert());
    const on = v => head.clone().add(w(v)); set(g ? 20 : 17, on(R.EYE)); set(25 + g, on(R.BROW)); set(27 + g, on(R.LIP));
  }
  set(13, head.clone().add(V(0, R.EYE.y, R.EYE.z))); set(16, head.clone().add(R.JAW)); return B;
}
const GAME = { hips: 0, chest: 1, head: 2, "upperarm.R": 3, "forearm.R": 4, "upperarm.L": 5, "forearm.L": 6, "thigh.R": 7, "shin.R": 8, "foot.R": 9, "thigh.L": 10, "shin.L": 11, "foot.L": 12, "toe.R": 14, "toe.L": 15 };
/* the brows of father, son and boy belong to their hair: loose pieces above the eyes */
function brows(H, R) {
  const on = new Uint8Array(H.P.length / 3); if (H.from) { H.from.forEach((p, i) => { if (p === "brow") on[i] = 1; }); return on; } let t0 = 0; const up = new Map(), find = a => { while (up.get(a) !== a) a = up.get(a); return a; };
  for (const [n, c] of H.parts) { if (n === "Hair") { for (let t = t0; t < t0 + c; t++) { const l = [0, 1, 2].map(j => H.I[t * 3 + j]); for (const i of l) if (!up.has(i)) up.set(i, i); up.set(find(l[1]), find(l[0])); up.set(find(l[2]), find(l[0])); } } t0 += c; }
  const box = new Map(); for (const i of up.keys()) { const r = find(i), q = [H.P[i * 3] / 100, H.P[i * 3 + 1] / 100, H.P[i * 3 + 2] / 100]; if (!box.has(r)) box.set(r, new T.Box3()); box.get(r).expandByPoint(V(...q)); }
  for (const i of up.keys()) { const b = box.get(find(i)), y = ((b.min.y + b.max.y) / 2 - R.eye.y) / R.u; if (y > 1.5 && y < 5.9 && b.max.z - b.min.z < 12 * R.u && b.max.z > 11 * R.u * 1 && b.max.y - b.min.y < 5 * R.u && (b.min.x > 0 || b.max.x < 0)) on[i] = 1; } return on;
}
/* which bones pull on a point */
function pulls(H, R) {
  const n = H.P.length / 3, J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), names = H.bones.map(b => b[0]), eyes = new Uint8Array(n), cloth = new Uint8Array(n), brow = brows(H, R), a = R.at, sz = R.size, w = new Float32Array(29), u = R.u; let t0 = 0; for (const [p, c] of H.parts) { const l = p === "Eye" ? eyes : p === "Skirt" || p === "Apron" ? cloth : 0; if (l) for (let i = t0 * 3; i < (t0 + c) * 3; i++) l[H.I[i]] = 1; t0 += c; }
  const v = V(0, 0, 0), thumb = V(-.74, 0, .67); for (let i = 0; i < n; i++) {
    w.fill(0); const x = H.P[i * 3] / 100, y = H.P[i * 3 + 1] / 100, z = H.P[i * 3 + 2] / 100, right = x > 0 ? 1 : 0;
    for (let e = 0; e < 4; e++) { const k = H.W[i * 4 + e] / 255; if (!k) continue; const b = names[H.J[i * 4 + e]];
      if (b === "spine") { w[0] += k * .5; w[1] += k * .5; } else if (b === "neck") { w[1] += k * .45; w[2] += k * .55; }
      else if (b.startsWith("hand")) { const g = b.endsWith("L") ? 1 : 0; v.set(g ? x : -x, y, z).sub(a["hand.L"]); const d = v.dot(D) / sz, side = v.dot(thumb) / sz, f = side > 6.4 ? .55 * S((d - 5) / 4) : S((d - FIST[0] + .9) / 1.6), t = side > 6.4 ? 0 : f * S((d - FIST[1] + .8) / 1.6); w[21 + g] += k * (1 - f); w[18 + g] += k * (f - t); w[23 + g] += k * t; }
      else w[GAME[b]] += k; }
    /* a skirt lies over the thighs and falls from the knees, also when she sits */
    if (cloth[i]) { const hy = a["thigh.L"].y, ky = a["shin.L"].y, t = S((hy + 3 - y) / 15), k = .8 * S((ky + 5 - y) / 11), l = S((x + 8) / 16), top = w[0] + w[1] || 1, h = w[0] / top; w.fill(0); w[0] = (1 - t) * h; w[1] = (1 - t) * (1 - h); w[10] = t * l * (1 - k); w[7] = t * (1 - l) * (1 - k); w[11] = t * l * k; w[8] = t * (1 - l) * k; }
    if (w[2] > .9) { const ex = (abs(x) - R.eye.x) / u, ey = (y - R.eye.y) / u, front = S((z - R.eye.z + 4 * u) / (3 * u));
      if (eyes[i]) { w.fill(0); w[right ? 20 : 17] = 1; } else if (brow[i]) { w.fill(0); w[25 + right] = 1; }
      else { const lid = abs(ex) < 2.9 && z > R.eye.z ? S((2.35 - ey) / 1.3) * S((ey + .75) / 1.1) * S((3.1 - abs(ex)) / .8) : 0, jaw = S((-10.15 - ey) / .9) * front, lip = .7 * S(1.6 - hypot(abs(x) / u - 4.4, (ey + 10.2) * 1.1) / 2.6) * front, f = lid > .02 ? lid : 0; w[2] *= (1 - f) * (1 - lip) * (1 - jaw); w[13] = f; w[27 + right] = lip; w[16] = jaw * (1 - lip); } }
    let sum = 0; const best = []; for (let e = 0; e < 4; e++) { let b = -1; for (let q = 0; q < 29; q++) if (w[q] > .004 && (b < 0 || w[q] > w[b])) b = q; if (b < 0) break; best.push([b, w[b]]); sum += w[b]; w[b] = 0; }
    let left = 255; best.forEach(([b, k], e) => { const q = e === best.length - 1 ? left : min(left, round(k / sum * 255)); J[i * 4 + e] = b; W[i * 4 + e] = q; left -= q; });
  } return [J, W];
}
/* the material of everybody: the colour of a facet and its soft shade are in the corners */
export const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 });
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255)), WARM = [.77, 1, 1.19], SHADE = WARM.map(k => Float32Array.from({ length: 256 }, (_, a) => (.34 + .66 * (a / 255) ** .95) ** k));
function mesh(H, K, R) {
  const { P, I, C, A } = H, m = I.length / 3, k = K / 1e4, p = new Float32Array(m * 9), q = new Float32Array(m * 9), c = new Uint16Array(m * 9), g = new T.BufferGeometry();
  for (let t = 0; t < m; t++) { const o = t * 9; for (let j = 0; j < 3; j++) { const v = I[t * 3 + j] * 3, a = A[t * 3 + j]; for (let x = 0; x < 3; x++) { p[o + j * 3 + x] = P[v + x] * k; c[o + j * 3 + x] = round(65535 * LIN[C[t * 3 + x]] * SHADE[x][a]); } }
    const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = hypot(nx, ny, nz) || 1; for (let j = 0; j < 9; j += 3) { q[o + j] = nx / l; q[o + j + 1] = ny / l; q[o + j + 2] = nz / l; } }
  if (R) { /* the face: half its own facets, half the skin around them, as in the viewer */
    const f = q.slice(), at = new Map(), key = i => (round(p[i * 3] * 4e3) * 8192 + round(p[i * 3 + 1] * 4e3)) * 8192 + round(p[i * 3 + 2] * 4e3); let t0 = 0;
    for (const [n, count] of H.parts) { const s = n === "Head" ? .5 : n === "Eye" ? 1 : 0; if (s) { at.clear(); for (let i = t0 * 3; i < (t0 + count) * 3; i++) { const e = key(i), l = at.get(e); l ? l.push(i) : at.set(e, [i]); } for (const l of at.values()) for (const i of l) { let x = 0, y = 0, z = 0; const X = f[i * 3], Y = f[i * 3 + 1], Z = f[i * 3 + 2]; for (const j of l) if (X * f[j * 3] + Y * f[j * 3 + 1] + Z * f[j * 3 + 2] > .72) { x += f[j * 3]; y += f[j * 3 + 1]; z += f[j * 3 + 2]; } const h = hypot(x, y, z) || 1; x = x / h * s + X * (1 - s); y = y / h * s + Y * (1 - s); z = z / h * s + Z * (1 - s); const e = hypot(x, y, z); q[i * 3] = x / e; q[i * 3 + 1] = y / e; q[i * 3 + 2] = z / e; } } t0 += count; }
    const [J, W] = pulls(H, R), j = new Uint8Array(m * 12), w = new Uint8Array(m * 12); for (let i = 0; i < m * 3; i++) for (let e = 0; e < 4; e++) { j[i * 4 + e] = J[I[i] * 4 + e]; w[i * 4 + e] = W[I[i] * 4 + e]; } g.setAttribute("skinIndex", new T.BufferAttribute(j, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(w, 4, true)); }
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(q, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3, true)); return g;
}
const rigs = new Map(), shapes = new Map(), idOf = (name, L) => name === "You" && L.kid ? "You as a child" : name;
/** {R: its measures, B: its bones as sculpted} */
export function rig(name, L) { const id = idOf(name, L); let r = rigs.get(id); if (!r) { const H = shapeFor(name, L, 0), R = measure(H); R.size = (H.bones.find(b => b[0] === "hand.L")[2] - H.bones.find(b => b[0] === "forearm.L")[2]) / 7.5; R.size = R.at["hand.L"].distanceTo(R.at["forearm.L"]) / 18.9; R.hs = FIST[0] * R.K * R.size / 8.3; rigs.set(id, r = { R, B: binding(R) }); } return r; }
export const ready = (name, L, level) => shapes.has(idOf(name, L) + level);
export function geometry(name, L, level) { const id = idOf(name, L) + level; let g = shapes.get(id); if (!g) { const { R } = rig(name, L); shapes.set(id, g = mesh(shapeFor(name, L, level), R.K, R)); } return g; }
export function forget(name, L, level) { const id = idOf(name, L) + level, g = shapes.get(id); if (g) { g.dispose(); shapes.delete(id); } }
