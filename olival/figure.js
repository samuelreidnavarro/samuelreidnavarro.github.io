/* Puts a person together from the sculpted shapes in shapes.js: which parts, whose measures, which colours, and which bone moves what.
   All measures here are centimetres in the pose of the sculptor: arms held out by TA, legs by TL, so that armpits and crotch are one clean surface. BIND in people.js is that pose. */
import * as T from "./three.full.js?v=224";
import { LIST, DATA } from "./shapes.js?v=224";
const { sin, cos, abs, max, min, hypot, atan2, exp, floor } = Math, PI2 = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (d, s) => exp(-d * d / (s * s));
export const TA = 40 * Math.PI / 180, TL = 8 * Math.PI / 180, SH = [19.8, 145.5, -.8], HI = [9.4, 93.5, 0], ELBOW = 29, WRIST = 56.2, KNEE = 42.8, ANKLE = 84.2, JOINTS = [8.3, 12.4], HAND = [1.09, .92, .98], NARROW = [1, 3.8, 4];
export const EYE = [3.75, 172.7, 6.0], JAW = [0, 168.6, -.6];
const sA = sin(TA), cA = cos(TA), sL = sin(TL), cL = cos(TL);

/* ---- unpacking ---- */
let RAW = null; const parts = new Map();
export function shape(name, low) {
  const id = name + (low ? 1 : 0); let m = parts.get(id); if (m) return m; if (!RAW) { const s = atob(DATA); RAW = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) RAW[i] = s.charCodeAt(i); }
  const L = LIST[name], q = L[0]; let at = L[low && L[3] !== undefined ? 3 : 2]; const vi = () => { let n = 0, s = 0, b; do { b = RAW[at++]; n |= (b & 127) << s; s += 7; } while (b > 127); return n; }, zz = () => { const n = vi(); return n & 1 ? -(n + 1) / 2 : n / 2; };
  const N = vi(), M = vi(), p = new Float32Array(N * 3), n = new Float32Array(N * 3), a = new Float32Array(N), ix = new Uint16Array(M); for (let k = 0; k < 3; k++) { let l = 0; for (let i = 0; i < N; i++) { l += zz(); p[i * 3 + k] = l * q; } }
  for (let i = 0; i < N; i++) { let x = (RAW[at + i] - 127) / 126, y = (RAW[at + N + i] - 127) / 126; const z = 1 - abs(x) - abs(y); if (z < 0) { const X = x; x = (1 - abs(y)) * (x < 0 ? -1 : 1); y = (1 - abs(X)) * (y < 0 ? -1 : 1); } const l = hypot(x, y, z) || 1; n[i * 3] = x / l; n[i * 3 + 1] = y / l; n[i * 3 + 2] = z / l; a[i] = RAW[at + 2 * N + i] / 252; } at += 3 * N;
  let h = 0; for (let i = 0; i < M; i++) { ix[i] = h - vi(); if (ix[i] === h) h++; } m = { p, n, a, ix, half: L[1] }; parts.set(id, m); return m;
}

/* ---- where a point is on the body ---- */
export const onArm = (x, y) => [(x - SH[0]) * sA + (SH[1] - y) * cA, (x - SH[0]) * cA + (y - SH[1]) * sA], onLeg = (x, y) => [(x - HI[0]) * sL + (HI[1] - y) * cL, (x - HI[0]) * cL + (y - HI[1]) * sL];
const armOf = (x, y) => { const [s, u] = onArm(x, y); return ss(-4, 9, s + .3 * u) * ss(-11.5, -6, u); };
/* which bones move the clothes above the belt, and below it */
const upper = (x, y, z) => { const X = abs(x), s = onArm(X, y)[0], k = armOf(X, y), f = ss(ELBOW - 5, ELBOW + 5, s), u = x < 0 ? 3 : 5, c = ss(103, 126, y), h = ss(152, 159, y) * .45; return [[0, (1 - k) * (1 - c)], [1, (1 - k) * c * (1 - h)], h > 0 ? [2, h * (1 - k)] : [u + 1, k * f], [u, k * (h > 0 ? 1 : 1 - f)]]; };
const legs = (x, y, z) => { const X = abs(x), s = onLeg(X, y)[0], k = ss(-7, 9, s) * ss(-1, 4.5, X + (93 - y) * .05), f = ss(KNEE - 7, KNEE + 7, s), t = x < 0 ? 7 : 10; return [[0, 1 - k], [t, k * (1 - f)], [t + 1, k * f]]; };
const hangs = (x, y) => { const k = ss(100, 58, y) * .85, r = clamp(.5 + x / 26); return [[0, 1 - k], [7, k * (1 - r)], [10, k * r]]; };
const one = i => [[i, 1]], headW = () => [[2, 1]];

/* the squashed lower half of the face of women and children, undone, so that all faces are painted by the same numbers */
const SQ = { m: 0, o: 0, f: .1, g: .08, k: .24 };

const CUTS = { vest: (x, y, z) => { const X = abs(x), a = atan2(X, z + .5), op = .1 + .62 * Math.pow(clamp((y - 121) / 32), 1.15) + .3 * ss(108, 102.5, y), [s, u] = onArm(X, y); return y > 106 && y < 143 && a > op + .3 && (y < 141 && s > 5 && armOf(X, y) < .5 || hypot(u + .5, z + .8) > 11.5 - 2 * ss(10, 0, s) - 2.6 * ss(5, 12, s) && !(s > 2 && u > -8.6 + 1.6 * ss(5, 12, s))); } };

/* ---- building ---- in small steps, so that nobody notices when a person near you gets the fine body: call next() until done, value is [geometry, materials used] */
export const build = (...a) => { const g = steps(...a); let r; while (!(r = g.next()).done); return r.value; };
export function* steps(L, low, seed, C) {
  const rnd = k => { const x = sin(seed * 9.13 + k * 41.7) * 43758.5453; return x - floor(x); }, r2 = k => rnd(k) * 2 - 1, fem = L.fem ? 1 : 0, kid = L.kid ? 1 : 0, old = L.old ? 1 : 0, belly = L.belly || 0, type = kid ? "k" : fem ? old ? low ? "f" : "g" : "f" : old ? low ? "m" : "o" : "m";
  const P = [], N = [], UV = [], K = [], SI = [], SW = [], IX = [[], [], [], [], [], [], [], [], []]; let n0 = 0;
  /* ---- measures: what makes this body different from the sculpted one ---- */
  const wide = 1 + .035 * r2(1) - .02 * fem, jaw = kid ? 0 : .5 * r2(2) + belly * 1.1, nose = L.nose ? 1.25 : kid ? .95 : 1 + .16 * r2(3), noseY = kid ? 0 : .45 * r2(4), hook = !fem && !kid ? max(0, r2(5)) * .7 + old * .3 : 0, cheek = .35 * r2(6) + belly * .9, chin = kid ? 0 : .5 * r2(7), browY = .22 * r2(8), lips = .12 * r2(9) + fem * .08, face = [0, 0, 0];
  const warpHead = (x, y, z) => {
    const X = abs(x), f = ss(1, 6, z); let dx = 0, dy = 0, dz = 0; if (y < 178 && y > 152) {
      dx += jaw * bell(y - 165, 5) * ss(1.5, 5, X); dz += .4 * belly * bell(y - 161, 4) * f; dx += cheek * .55 * bell(y - 169.5, 3.6) * ss(1.5, 4.5, X) * ss(-3, 4, z); dz += cheek * .6 * bell(y - 169.5, 3) * bell(X - 3.6, 2.4) * f; dy -= chin * ss(166, 162, y) * ss(154, 160, y) * f;
      const q = bell(X, 2.2) * ss(8.6, 9.8, z) * ss(174.6, 172.5, y) * ss(167.7, 168.8, y); dz += q * ((nose - 1) * 3.2 * ss(173, 170, y) + hook * bell(y - 172, 1.5)); dx += q * (nose - 1) * X * .8; dy -= q * noseY; { const my = 166.2 + .075 * X * X, o = 172 - (172 - y) * (1 + SQ[type] * ss(172, 169, y)), v = (y < 172 ? o : y) - my; if (z > 6 && X < 3.2) dy -= Math.sign(v) * .1 * ss(.7, .13, abs(v)) * ss(2.55, 2, X); } dz += lips * 1.2 * bell(y - 166.3, 1) * bell(X, 2) * f; }
    x += x < 0 ? -dx : dx; if (L.hat === "scarf" && X > 7 && z < 4) x = Math.sign(x) * (7 + (X - 7) * .25); face[0] = x * wide * (y > 158 ? 1 : lerp(1 / wide * (fem ? .84 : kid ? .66 : .95), 1, ss(148, 158, y))); face[1] = y + dy; face[2] = z + dz - (1.9 * fem + 4.8 * kid + (low ? .8 : 0)) * ss(154, 149, y) * ss(0, 4, z) + 3 * kid * ss(156, 150, y) * ss(-1, -5, z); return face; };
  const warpBrow = (x, y, z) => { const X = abs(x); y += browY + (old && !fem ? .1 : 0); return warpHead(x, y, z); };
  /* how wide the body is at each height: a woman's hips and waist, a man's shoulders over a narrower waist, a child without either */
  const build = 1 + .05 * r2(11), W = (fem ? [[80, .99], [92, 1.03], [98, 1.0], [107, .85], [114, .8], [122, .8], [131, .84], [142, .8], [150, .8], [156, .86], [170, .92]] : kid ? [[80, .88], [92, .88], [107, .9], [120, .88], [140, .82], [150, .8], [158, .88], [170, .9]] : [[80, .93], [92, .92], [100, .91], [108, .9], [116, .89], [126, .94], [136, .99], [146, .98], [154, .95], [170, .96]]).map(([y, w]) => [y, y < 150 ? w * build : w]), wF = y => { let i = 0; while (i < W.length - 2 && y > W[i + 1][0]) i++; return lerp(W[i][1], W[i + 1][1], ss(W[i][0], W[i + 1][0], y)); };
  const bodyAt = [0, 0, 0], warp = (x, y, z) => { const X = abs(x), sg = x < 0 ? -1 : 1, k = armOf(X, y) * ss(98, 104, y + X * .5); let bx = X, bz = z;
    bx *= wF(y); bz *= kid ? .9 : lerp(1, .92, bell(y - 114, 13)); if (fem) { if (y > 112) bz += 2.7 * bell(y - 130.5, 5.6) * bell(X - 7, 5.2) * ss(1, 7, z); }
    if (belly) { const b = belly * bell(y - 114, 13); bx *= 1 + .42 * b; bz += b * 19 * ss(-3, 12, z) * (1 - .35 * ss(8, 17, X)) + b * -2 * ss(0, -8, z); }
    if (k > 0) { const [s, u] = onArm(X, y), q = (fem ? .82 : kid ? .84 : .96) * lerp(1, .93, ss(20, 45, s)), m = SH[0] - NARROW[fem ? 1 : kid ? 2 : 0]; bx = lerp(bx, m + s * sA + u * q * cA, k); y = lerp(y, SH[1] - s * cA + u * q * sA, k); bz = lerp(bz, SH[2] + (z - SH[2]) * q, k); }
    bodyAt[0] = bx * sg; bodyAt[1] = y; bodyAt[2] = bz; return bodyAt; };
  /* hands and boots were sculpted hanging straight down: into the pose of the sculptor */
  const turn = (x, y, z) => { const X = abs(x), h = HAND[fem ? 1 : kid ? 2 : 0], s = SH[1] - y, thin = L.roll ? 1 : lerp(1, .6, ss(89, 99, y)) /* out of sight in a long sleeve */, u = (X - SH[0]) * h * thin, S = s > WRIST ? WRIST + (s - WRIST) * h : s, m = SH[0] - NARROW[fem ? 1 : kid ? 2 : 0]; bodyAt[0] = (m + S * sA + u * cA) * (x < 0 ? -1 : 1); bodyAt[1] = SH[1] - S * cA + u * sA; bodyAt[2] = z * h * thin + SH[2]; return bodyAt; };
  /* legs get slimmer towards the ankle, and stand on clear, solid boots */
  const slim = s => lerp(1, fem ? .8 : kid ? .84 : .86, ss(4, 48, s)), warpLeg = (x, y, z) => { const X = abs(x), [s, u] = onLeg(X, y), q = warp(x, y, z); if (s <= 0) return q; const k = ss(0, 16, s), t = slim(s), U = u * t, bx = HI[0] + s * sL + U * cL, by = HI[1] - s * cL + U * sL; q[0] = lerp(q[0], bx * Math.sign(x || 1), k); q[1] = lerp(q[1], by, k); q[2] = lerp(q[2], z * t, k); return q; };
  const fs = fem ? .95 : 1.06, stand = (x, y, z) => { const sm = lerp(1, slim(80) / fs, ss(12, 26, y)), X = (abs(x) - 9.8) * fs * sm, k = ss(9, 17, y), zz = z * fs * sm, s = HI[1] - y, ax = HI[0] + s * sL + X * cL, ay = HI[1] - s * cL + X * sL, bx = HI[0] + ANKLE * sL + X, by = HI[1] - ANKLE * cL + y - 9.5; bodyAt[0] = lerp(bx, ax, k) * (x < 0 ? -1 : 1); bodyAt[1] = lerp(by, ay, k); bodyAt[2] = zz; return bodyAt; };

  const col = new T.Color(), tmp = new T.Color(), a3 = [0, 0, 0], b3 = [0, 0, 0], c3 = [0, 0, 0];
  /* name, material, colour (or a function that paints), bones, measures; o.uv: how cloth lies on it, o.side: only -1 or 1, o.cut: hidden below something */
  const jobs = [], add = (...a) => jobs.push(a), put = function* (name, mat, colour, skin, wp, o = {}) {
    const m = shape(name, low), sides = o.side ? [o.side] : m.half ? [1, -1] : [1], base = typeof colour === "function" ? null : colour, skinny = mat === 1, hairy = mat === 3; if (low) mat = 0;
    for (const sg of sides) { const N1 = m.p.length / 3, at = new Int32Array(N1).fill(-1), more = new Map(), V = (i, shift, chart) => {
      const key = shift || chart ? i + 65536 * (shift + 4 * chart) : -1; if (key < 0 ? at[i] >= 0 : more.has(key)) return key < 0 ? at[i] : more.get(key);
      const x = m.p[i * 3] * sg, y = m.p[i * 3 + 1], z = m.p[i * 3 + 2], nx = m.n[i * 3] * sg, ny = m.n[i * 3 + 1], nz = m.n[i * 3 + 2];
      let q = wp(x, y, z); a3[0] = q[0]; a3[1] = q[1]; a3[2] = q[2]; const e = .25; let tx = abs(ny) < .8 ? nz : 0, ty = abs(ny) < .8 ? 0 : -nz, tz = abs(ny) < .8 ? -nx : ny; const tl = hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      q = wp(x + tx * e, y + ty * e, z + tz * e); b3[0] = q[0] - a3[0]; b3[1] = q[1] - a3[1]; b3[2] = q[2] - a3[2]; q = wp(x + bx * e, y + by * e, z + bz * e); c3[0] = q[0] - a3[0]; c3[1] = q[1] - a3[1]; c3[2] = q[2] - a3[2]; let ux = b3[1] * c3[2] - b3[2] * c3[1], uy = b3[2] * c3[0] - b3[0] * c3[2], uz = b3[0] * c3[1] - b3[1] * c3[0]; const ul = hypot(ux, uy, uz) || 1;
      P.push(a3[0] / 100, a3[1] / 100, a3[2] / 100); N.push(ux / ul, uy / ul, uz / ul);
      const ao = m.a[i]; if (base) col.copy(base); else colour(x, y, z, ao, col, nx, ny, nz); if (o.raw) { /* painted already */ } else if (skinny) { const d = (1 - ao) * (kid && y > 156 ? .45 : 1); col.r *= 1 - .44 * d; col.g *= 1 - .55 * d; col.b *= 1 - .56 * d; if (low) col.multiplyScalar(1.13); /* this material lets less light into the shade */ } else { const d = .42 + .58 * ao; col.multiplyScalar(d * (1 + .05 * ny)); } K.push(col.r, col.g, col.b);
      const w = skin(x, y, z).filter(q => q[1] > .004).sort((p, q) => q[1] - p[1]).slice(0, 4), t = w.reduce((s, q) => s + q[1], 0) || 1; for (let j = 0; j < 4; j++) { SI.push(w[j] ? w[j][0] : 0); SW.push(w[j] ? w[j][1] / t : 0); }
      const c = low && (skinny || hairy) ? [x * .0012 + z * .0005, y * .0012] : o.uv ? o.uv(x, y, z, chart) : [x * .12 + z * .05, y * .12]; UV.push(c[0] + (shift === 1 ? o.round[chart] : 0), c[1]); if (key < 0) at[i] = n0; else more.set(key, n0); return n0++; };
    const I = m.ix, out = IX[mat]; for (let t = 0; t < I.length; t += 3) { if (t % 600 === 0) yield; const i = I[t], j = I[t + 1], k = I[t + 2], x = (m.p[i * 3] + m.p[j * 3] + m.p[k * 3]) / 3 * sg, y = (m.p[i * 3 + 1] + m.p[j * 3 + 1] + m.p[k * 3 + 1]) / 3, z = (m.p[i * 3 + 2] + m.p[j * 3 + 2] + m.p[k * 3 + 2]) / 3; if (o.cut && o.cut(x, y, z)) continue;
      let c = 0, s0 = 0, s1 = 0, s2 = 0; if (o.uv) { c = o.chart ? o.chart(x, y, z) : 0; const R = o.round[c], u = [i, j, k].map(v => o.uv(m.p[v * 3] * sg, m.p[v * 3 + 1], m.p[v * 3 + 2], c)[0]), hi = max(...u); if (hi - min(...u) > R / 2) [s0, s1, s2] = u.map(v => hi - v > R / 2 ? 1 : 0); }
      const A = V(i, s0, c), B = V(j, s1, c), D = V(k, s2, c); if (sg > 0 || !m.half && !o.flip) out.push(A, B, D); else out.push(A, D, B); } } };
  /* how the pattern lies: around the trunk, around an arm, around a leg. A square of cloth is 20 cm wide */
  const cloth = { round: [6, 2, 2], uv: (x, y, z, c) => { if (c) { const X = abs(x), [s, u] = onArm(X, y); return [(atan2(z + .8, u) / PI2 + .5) * 2, s / 20]; } return [(atan2(-x, -z) / PI2 + .5) * 6, y / 20]; }, chart: (x, y) => armOf(abs(x), y) > .55 ? 1 : 0 }, pants = { round: [6, 3], uv: (x, y, z, c) => c ? [(atan2(onLeg(abs(x), y)[1], z) / PI2 + .5) * 3, y / 20] : [(atan2(-x, -z) / PI2 + .5) * 6, y / 20], chart: (x, y) => y < 85 ? 1 : 0 }, wool = { round: [7], uv: (x, y, z) => [(atan2(-x, -z) / PI2 + .5) * 7, y / 14] };

  const button = (x, y, z, c, w) => { const s = n0; for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const a = j / 6 * PI2, r = [.6, .52, 0][i]; P.push((x + cos(a) * r) / 100, (y + sin(a) * r) / 100, (z + [0, .22, .16][i]) / 100); const k = [.9, .5, 0][i]; N.push(cos(a) * k, sin(a) * k, Math.sqrt(1 - k * k)); K.push(c.r, c.g, c.b); UV.push(x * .002 + cos(a) * .001, y * .002 + sin(a) * r * .002); for (let j = 0; j < 4; j++) { SI.push(w[j] ? w[j][0] : 0); SW.push(w[j] ? w[j][1] : 0); } n0++; } for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) { const a = s + i * 7 + j, b = a + 7; IX[4].push(a, a + 1, b, b, a + 1, b + 1); } };

  /* ---- the clothes ---- */
  const { skin, hair, shirt, pant, leather, cream } = C, dust = new T.Color("#7d6748"), k3 = c => new T.Color(c), mulc = (c, k) => c.clone().multiplyScalar(k);
  const leg = L.bib ? C.bib : pant, dusty = (c, top, amount) => (x, y, z, ao, o) => { o.copy(c).lerp(dust, amount * ss(top, 0, y)); };
  const under = (x, y, z) => { /* below a waistcoat the shirt lies closer, or it comes through at the armpit */ const X = abs(x), k = ss(1, .72, armOf(X, y)) * ss(4, 8, onArm(X, y)[0]) * ss(142, 138, y) * ss(104, 108, y), q = warp(x, y, z); q[0] *= 1 - .1 * k; q[2] *= 1 - .16 * k; return q; };
  add(L.roll ? "shirtR" : "shirt", L.plaid ? 7 : 0, low && L.plaid ? mulc(shirt, .6) : shirt, upper, L.vest ? under : warp, { ...cloth, cut: L.vest ? CUTS.vest : null });
  if (!L.cloth && L.hat !== "scarf") add("collar", L.plaid ? 7 : 0, mulc(shirt, low && L.plaid ? .6 : .97), () => [[1, .85], [2, .15]], warp, { uv: cloth.uv, round: cloth.round });
  if (L.cloth && L.hat !== "scarf") add("cloth", 0, C.cloth, () => [[1, .8], [2, .2]], warp);
  const outer = low ? (x, y, z) => { const q = warp(x, y, z), r = hypot(x, z) || 1; q[0] += x / r * .8; q[2] += z / r * .8; return q; } : warp;
  if (L.vest) add("vest", 0, C.vest, upper, outer, wool);
  if (L.wool) add("fleece", 8, C.wool, upper, (x, y, z) => { /* the collar lies against the neck */ const k = ss(147, 154, y) * ss(2, -5, z); return outer(x, y - 1.2 * k, z * (1 - .16 * k)); }, wool);
  if (L.skirt) add("skirt", 0, dusty(C.skirt, 60, .25), hangs, (x, y, z) => { /* the waistband goes up under the shirt */ const k = ss(97.5, 101, y), q = warp(x, y, z); q[0] *= 1 - .1 * k; q[1] += 2.4 * k; q[2] *= 1 - .17 * k; return q; }, wool);
  else if (L.shorts) add("shorts", 0, leg, legs, warpLeg, pants); else add(L.tall ? "trousersT" : "trousers", 0, dusty(leg, 55, .5), legs, low ? (x, y, z) => { const k = 1 - .07 * ss(101.5, 104, y); return warpLeg(x * k, y, z * k); } : warpLeg, pants);
  if (!L.skirt && !L.bib) { add("belt", 4, leather, () => [[0, .9], [1, .1]], warp); if (!low && !L.apron) add("buckle", 4, k3("#c99a3c"), () => [[0, .9], [1, .1]], warp); }
  if (L.bib) add("bib", 0, C.bib, upper, outer, wool); if (L.apron) add("apron", 0, C.apron, (x, y, z) => y < 106 ? hangs(x, y) : upper(x, y, z), (x, y, z) => { const q = outer(x, y, z); q[2] += ((low ? 3.4 : 2.4) * ss(106, 84, y) + 3 * belly * ss(127, 118, y) * ss(100, 106, y)) * ss(0, 6, z); if (y < 100) q[0] *= 1 + .05 * ss(100, 80, y); return q; }, wool);
  const bootC = C.boot, dirt = (x, y, z, ao, o) => { o.copy(y < 2.7 ? C.sole : bootC).lerp(dust, .42 * ss(9, 0, y)); };
  for (const sg of [1, -1]) {
    const u = sg < 0 ? 4 : 6, e = sg < 0 ? 7 : 10, toe = sg < 0 ? 14 : 15, fist = sg < 0 ? 18 : 19, wrist = sg < 0 ? 21 : 22, tips = sg < 0 ? 23 : 24;
    add("hand", 1, (x, y, z, ao, o) => { o.copy(skin); const k = ss(82, 76, y); o.r *= 1 + .05 * k; o.g *= 1 - .1 * k; o.b *= 1 - .12 * k; }, (x, y, z) => { const a = ss(97, 88.5, y), thumb = abs(x) < 19 && z > 3.6 && y > 77.5 + (z > 4.4 ? 0 : 4), f = thumb ? 0 : ss(82.4, 79.6, y), t = thumb ? 0 : ss(78.3, 75.7, y); return [[u, 1 - a], [wrist, a * (1 - f)], [fist, f * (1 - t)], [tips, f * t]]; }, turn, { side: sg, flip: 1, cut: (x, y) => y > (L.roll ? 122 : 107) });
    const foot = (x, y, z) => { const s = ss(9, 17, y), t = ss(9.5, 13.5, z) * ss(12, 9, y); return [[e + 1, s], [e + 2, (1 - s) * (1 - t)], [toe, (1 - s) * t]]; }; add(L.tall ? "bootT" : "boot", 4, dirt, foot, stand, { side: sg, flip: 1 });
    const shinW = (x, y) => { const f = ss(58, 43, y); return [[e, 1 - f], [e + 1, f]]; }; if (L.shorts || L.skirt) add("shin", L.skirt ? 0 : 1, L.skirt ? k3("#4a4044") : skin, shinW, stand, { side: sg, flip: 1 }); if (L.shorts) add("sock", 0, cream, shinW, stand, { side: sg, flip: 1 });
  }

  /* ---- the head ---- */
  const sq = SQ[type], own = y => y < 172 ? 172 - (172 - y) * (1 + sq * ss(172, 169, y)) : y, stubble = fem || kid || old || L.beard ? 0 : L.tache ? .2 : .13, lipC = k3(fem ? "#a5453d" : "#91483b");
  /* how much a corner of the mouth pulls here */ const corner = (X, y, z) => .9 * bell(len2(X - 2.75, (y - 166.8) * 1.15), 2.05) * ss(3.5, 6.5, z), tacheW = (x, y, z) => { const c = .7 * corner(abs(x), y, z); return [[2, 1 - c], [x < 0 ? 27 : 28, c]]; };
  add("head_" + type, 1, (x, Y, z, ao, o, nx, ny) => {
    const X = abs(x), y = own(Y), f = ss(2, 6, z); o.copy(skin); const warm = f * (.62 * bell(len2(X - 4.5, y - 168.9), 2.3) + (L.nose ? .95 : .5) * bell(len2(X, (y - 169.5) * 1.1), 2) * ss(8.3, 9.8, z) + .12 * bell(y - 178, 4)) + .35 * ss(8.2, 9.2, X); o.r *= 1 + .04 * warm; o.g *= 1 - .3 * warm; o.b *= 1 - .36 * warm;
    const under = f * bell(len2(X - 3.7, (y - 170.6) * 1.7), 1.5); o.multiplyScalar(1 - (.05 + .08 * old) * under);
    if (stubble && y < 168.6) { const s = stubble * ss(168.6, 167, y + ss(2.6, 5.5, X) * -2.2) * ss(158.5, 161, y) * ss(-2, 3, z) * (1 - bell(X, 2.6) * bell(y - 166.4, 1.1)); o.lerp(tmp.copy(hair).lerp(skin, .35), s); }
    const my = 166.2 + .075 * X * X, l = X < 2.45 && z > 6.6 ? ss(.12, -.12, abs(y - my + .12) - (y > my ? .78 - .12 * X * X * .9 + .12 * bell(X - .75, .5) : 1.02 - .16 * X * X)) : 0; if (l > 0) o.lerp(lipC, l * (fem ? .62 : .32)); if (X < 2.7 && z > 4.5 && y < my + .1 && y > my - .6) o.lerp(tmp.setRGB(.2, .035, .03), .85 * ss(.25, .75, ny)); if (X < 2.6 && z > 4.5 && abs(y - my) < .5) { const d = ss(.35, .75, 8.95 - .17 * X * X - z); if (d > 0) { o.r = lerp(o.r, .09, d); o.g = lerp(o.g, .018, d); o.b = lerp(o.b, .016, d); } }
    if (L.hat !== "bald" && y > 180) o.lerp(hair, .8 * ss(180, 182, y)); },
    (x, Y, z) => { const y = own(Y), X = abs(x), nk = ss(161, 153, Y) * (z > 5 && Y > 158 ? 0 : 1); if (nk > 0) { const k = ss(161, 153, Y); return [[2, 1 - k], [1, k]]; } const my = 166.2 + .075 * X * X, d = X < 2.55 ? (y < my ? Math.sqrt(ss(3.3, .4, X)) : 0) : .45 * ss(-.5, .5, (my - y) / (.4 + (X - 2.55) * 1.6)), j = low ? 0 : d * ss(-2.5, 3.5, z), c = corner(X, y, z); return [[2, (1 - j) * (1 - c)], [16, j * (1 - c)], [x < 0 ? 27 : 28, c]]; }, warpHead, { cut: (x, y, z) => y < (low || kid ? 155.8 : 152.5) && abs(x) > 2.6 || /^(scarf|long)$/.test(L.hat) && (abs(x) > 7.3 && z < 2.4 && y > 163 && y < 180 || y > 176 && z < -1) });
  const chinW = low ? headW : (x, y, z) => { const j = ss(168, 165.4, y) * ss(-2.5, 3.5, z); return [[2, 1 - j], [16, j]]; }, lockC = (x, y, z, ao, o) => { o.copy(hair).multiplyScalar(.82 + .32 * ss(.35, .95, ao) + .1 * ss(172, 185, y)); }, browC = old ? hair : mulc(hair, .72);
  for (const sg of [1, -1]) { add("brow_" + type, 3, browC, () => [[sg < 0 ? 25 : 26, 1]], warpBrow, { side: sg, flip: 1, uv: (x, y) => [x * .002, y * .002], round: [9] }); if (!low) add("lash_" + type, 3, k3("#1d120d"), headW, warpHead, { side: sg, flip: 1 }); }
  if (L.beard) add("beard", 3, lockC, chinW, warpHead); if (L.tache || L.beard) add("tache", 3, lockC, tacheW, warpHead, { cut: x => abs(x) > 4.4 });
  const hat = L.hat, hatW = (x, y, z) => { face[0] = x * wide; face[1] = y - .8; face[2] = z; return face; }, S = fem ? "sidesF" : "sides";
  if (hat === "hair") add("short", 3, lockC, headW, warpHead); else if (hat === "bald") add("ring", 3, lockC, headW, warpHead); else if (hat === "bun") add("bun", 3, lockC, headW, warpHead); else if (hat === "long") add("long", 3, lockC, (x, y) => { const k = ss(170, 156, y) * .7; return [[2, 1 - k], [1, k]]; }, warpHead); else if (hat !== "scarf") add(S, 3, lockC, headW, warpHead);
  if (hat === "straw") { add("straw", 6, (x, y, z, ao, o) => { const r = hypot(x, z + 1); o.copy(C.straw).multiplyScalar(.93 + .08 * sin(r * 3.4) * ss(9, 10, r)); }, headW, hatW, { round: [8], uv: (x, y, z) => { const r = hypot(x, z + 1); return [(atan2(x, z + 1) / PI2 + .5) * 8, r > 10.2 ? r / 9 : 1.1 + y / 9]; } }); add("band", 4, k3("#4a3322"), headW, hatW); }
  if (hat === "cap") add("flat", 0, C.cap, headW, hatW, { round: [4], uv: (x, y, z) => [(atan2(-x, -z) / PI2 + .5) * 4, y / 14] }); if (hat === "beanie") add("beanie", 0, C.beanie, headW, hatW); if (hat === "scarf") add("scarf", 0, C.scarf, (x, y) => { const k = ss(162, 154, y); return [[2, 1 - k], [1, k]]; }, warpHead, { round: [4], uv: (x, y, z) => [(atan2(-x, -z) / PI2 + .5) * 4, y / 14] });

  /* buttons */ if (!low && !L.bib && !L.apron) { const front = [[104, 11.2], [111, 12.2], [117, 11.9], [125, 12.9], [133, 13.3], [140, 12.2], [145, 9.7]], at = y => { let i = 0; while (i < 5 && y > front[i + 1][0]) i++; return lerp(front[i][1], front[i + 1][1], (y - front[i][0]) / (front[i + 1][0] - front[i][0])); }, c = L.vest ? cream : mulc(shirt, .5); for (const y of [113.5, 121, 128.5, 136, 143]) { const q = warp(0, y, at(y) + .35); button(q[0], q[1], q[2], c, upper(0, y, 9)); } }

  /* ---- the eyes: the ball, the iris on it (bones 17, 20), the lid that closes (bone 13), teeth and tongue ---- */
  const ball = (r, w, h, t0, t1, cx, cy, cz, tilt, mat, c, bone, uv, sx = 1, sy = 1, sz = 1, ox = 0, oy = 0) => { const start = n0; for (let i = 0; i <= h; i++) for (let j = 0; j <= w; j++) { const a = j / w * PI2, t = lerp(t0, t1, i / h), X = sin(t) * cos(a) + ox, Y = cos(t), Z = sin(t) * sin(a), y1 = Y * cos(tilt) - Z * sin(tilt) + oy, z1 = (Y * sin(tilt) + Z * cos(tilt)) * Math.sqrt(1 - ox * ox - oy * oy); P.push((cx + X * r * sx) / 100, (cy + y1 * r * sy) / 100, (cz + z1 * r * sz) / 100); N.push(X, y1, z1); K.push(c.r, c.g, c.b); SI.push(bone, 0, 0, 0); SW.push(1, 0, 0, 0); const q = uv ? uv(X, y1, z1, t) : [X * .5, y1 * .5]; UV.push(q[0], q[1]); n0++; } for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const a = start + i * (w + 1) + j, b = a + w + 1; IX[mat].push(a, a + 1, b, b, a + 1, b + 1); } };
  const er = 2.42 + fem * .1 + kid * .22, white = k3("#ffffff"), dark = k3("#1c120d");
  for (const s of [-1, 1]) { const x = EYE[0] * s * wide; if (low) { ball(er, 7, 3, 0, 1.25, x, EYE[1], EYE[2] + .02, Math.PI / 2, 0, k3("#d8d0c4"), 2); ball(er + .07, 9, 2, 0, .62, x, EYE[1], EYE[2] + .02, Math.PI / 2, 0, mulc(C.iris, .55), 2); ball(er + .13, 7, 1, 0, .34, x, EYE[1], EYE[2] + .02, Math.PI / 2, 0, dark, 2); continue; }
    ball(er, 18, 10, 0, 1.9, x, EYE[1], EYE[2], Math.PI / 2, 2, white, 2, (X, Y) => [.25 + X * .2, .5 + Y * .5]);
    ball(er + .07, 20, 6, 0, .7, x, EYE[1], EYE[2], Math.PI / 2, 2, C.iris, s < 0 ? 17 : 20, (X, Y, Z, t) => { const q = t / (.64) * .437, l = hypot(X, Y) || 1; return [.75 + X / l * q * .5, .5 + Y / l * q]; });
    ball(er + .13, 8, 2, 0, .13, x, EYE[1], EYE[2], Math.PI / 2, 2, white, s < 0 ? 17 : 20, () => [.25, .62], 1, 1, 1, .27, .3);
    ball(er + .15, 16, 5, 0, .8, x, EYE[1], EYE[2], -.02, 1, mulc(skin, .86), 13); }
  if (!low) { const y = 172 - (172 - 166.52) / (1 + sq); ball(1, 12, 4, 0, 1.57, 0, y, 5.2, Math.PI / 2, 2, k3("#e6dccb"), 2, () => [.25, .4], 2.5, .42, 2.45); ball(1, 10, 4, 0, 1.57, 0, y - 1.3, 5.2, 1.2, 1, k3("#8a3a34"), 16, null, 1.7, .5, 2.6); }

  if (L.only) { for (const l of [P, N, UV, K, SI, SW, ...IX]) l.length = 0; n0 = 0; }
  for (const a of jobs) if (!L.only || L.only.includes(a[0])) yield* put(...a); yield;
  const u16 = l => { const r = new Uint16Array(l.length); for (let i = 0; i < r.length; i++) r[i] = Math.round(clamp(l[i]) * 65535); return r; }, g = new T.BufferGeometry(), A = (n, a, s, Q = Float32Array) => g.setAttribute(n, a.buffer ? new T.BufferAttribute(a, s, true) : new T.BufferAttribute(new Q(a), s)); A("position", P, 3); A("normal", N, 3); A("uv", UV, 2); yield; A("color", u16(K), 3); A("skinIndex", SI, 4, Uint8Array); A("skinWeight", u16(SW), 4); yield;
  const all = [], used = []; for (let m = 0; m < IX.length; m++) if (IX[m].length) { g.addGroup(all.length, IX[m].length, used.length); used.push(m); for (const i of IX[m]) all.push(i); } g.setIndex(n0 > 65535 ? new T.BufferAttribute(new Uint32Array(all), 1) : new T.BufferAttribute(new Uint16Array(all), 1)); return [g, used];
}
const len2 = (x, y) => hypot(x, y);
