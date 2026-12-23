/* Olival: the people. One skinned body each, with a face, clothes and shoes. A pose says where hands, feet, hips and head
   should be, and the elbows and knees follow. Poses flow into each other. */
import * as T from "./three.full.js?v=121";
import { cloth } from "./models.js?v=121";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12), 13 the eyelids, 14 15 the toes, 16 the jaw, 17 the irises */
const EYE = [.053, 1.842, .1], TOE = .115, JAW = [0, 1.8, -.035];
const BIND = [[0, .98, 0], [0, 1.2, 0], [0, 1.62, 0], [-.235, 1.52, 0], [-.255, 1.2, 0], [.235, 1.52, 0], [.255, 1.2, 0], [-.105, .94, 0], [-.11, .52, 0], [-.11, .1, 0], [.105, .94, 0], [.11, .52, 0], [.11, .1, 0], [0, EYE[1], EYE[2]], [-.11, .03, TOE], [.11, .03, TOE], JAW, [0, EYE[1], EYE[2]]];
const UP_ARM = .32, FORE = .3, THIGH = .43, SHIN = .42;

/* ---- building a body out of rings ---- */
/* a smooth line through a list of [place, values...] */
export const along = (tab, y) => { const m = tab.length - 1; let i = 0; while (i < m - 1 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], o = tab[i - 1] || a, e = tab[i + 2] || b, h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return a.slice(1).map((v, k) => { k++; const s0 = (b[k] - o[k]) / (b[0] - o[0] || 1) * h, s1 = (e[k] - a[k]) / (e[0] - a[0] || 1) * h; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * s0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * s1; }); };
const bump = (d, s) => Math.exp(-d * d / (s * s)), wrap = a => Math.atan2(sin(a), cos(a));
export class Body {
  constructor() { this.p = []; this.c = []; this.si = []; this.sw = []; this.k = new T.Color(); this.w = []; this.line = .014; this.map = null; this.cols = new Map(); }
  v(p, col, w, line = this.line) { if (this.map) p = this.map(p); let k = this.cols.get(col); if (!k) this.cols.set(col, k = december(new T.Color(col))); this.p.push(p[0], p[1], p[2]); this.c.push(k.r, k.g, k.b); this.w.push(line); for (let i = 0; i < 4; i++) { this.si.push(w[i] ? w[i][0] : 0); this.sw.push(w[i] ? w[i][1] : 0); } }
  /* a sheet of m by n squares. at(i, a) is a place, i counts upwards; W(i, a) the bones, paint(i, a) one colour for a square, or with soft one for each corner. line may differ from row to row */
  grid(m, n, at, W, paint, o = {}) {
    const a0 = o.a0 || 0, a1 = o.a1 === undefined ? 6.283185 : o.a1, L = o.line === undefined ? () => this.line : typeof o.line === "function" ? o.line : () => o.line, A = j => { const t = j / n; let a = lerp(a0, a1, t); if (o.dense) a -= o.dense * sin(a); return a; };
    const P = [], G = [], C = []; for (let i = 0; i <= m; i++) { P.push([]); G.push([]); C.push([]); for (let j = 0; j <= n; j++) { const a = A(j); P[i].push(at(i, a)); G[i].push(W(i, a)); if (o.soft) C[i].push(paint(i, a)); } }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const c = o.soft ? 0 : paint(i, (A(j) + A(j + 1)) / 2, j); if (!o.soft && !c) continue; const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]; for (const [r, s] of o.back ? q.reverse() : q) this.v(P[r][s], o.soft ? C[r][s] : c, G[r][s], L(r)); }
    return this;
  }
  /* rings: [centre, rx, rz, bones, bend(angle) multiplies the radius, line]. paint(i, angle, j) gives the colour of the band above ring i */
  tube(rings, n, paint, cap = true, o = {}) {
    const m = rings.length; if (rings[m - 1][0][1] < rings[0][0][1]) { const old = paint; rings = rings.slice().reverse(); paint = (i, a, j) => old(m - 2 - i, a, j); }
    const at = (i, a) => { const r = rings[i], e = r[4] ? r[4](a) : 1; return [r[0][0] + sin(a) * r[1] * e, r[0][1], r[0][2] + cos(a) * r[2] * e]; }, W = (i, a) => typeof rings[i][3] === "function" ? rings[i][3](a) : rings[i][3], line = i => rings[i][5] === undefined ? this.line : rings[i][5];
    this.grid(m - 1, n, at, W, paint, Object.assign({ line }, o));
    if (cap) for (const i of [0, m - 1]) for (let j = 0; j < n; j++) { const a = j / n * 6.283185, b = (j + 1) / n * 6.283185, col = paint(i ? m - 2 : 0, (a + b) / 2, j); if (!col) continue; const w = W(i, a), l = line(i); this.v(at(i, i ? a : b), col, w, l); this.v(at(i, i ? b : a), col, w, l); this.v(rings[i][0], col, w, l); } return this;
  }
  shape(g, col, x, y, z, bone, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, line) { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)), v = V(0, 0, 0), w = typeof bone === "number" ? [[bone, 1]] : bone; for (let i = 0; i < a.count; i++) { v.set(a.getX(i) * sx, a.getY(i) * sy, a.getZ(i) * sz).applyMatrix4(m); this.v([v.x + x, v.y + y, v.z + z], col, w, line); } return this; }
  ball(r, col, x, y, z, bone, sx, sy, sz, rx, rz, line, n = 8) { return this.shape(new T.SphereGeometry(r, n, Math.ceil(n * .75)), col, x, y, z, bone, sx, sy, sz, rx, rz, line); }
  box(w, h, d, col, x, y, z, bone, rx, rz, line) { return this.shape(new T.BoxGeometry(w, h, d), col, x, y, z, bone, 1, 1, 1, rx, rz, line); }
  geo(lines = true) {
    const g = new T.BufferGeometry(), A = (g, n, a, s, U) => g.setAttribute(n, new T.BufferAttribute(U ? new Uint16Array(a) : new Float32Array(a), s)); A(g, "position", this.p, 3); A(g, "color", this.c, 3); A(g, "skinIndex", this.si, 4, true); A(g, "skinWeight", this.sw, 4); g.computeVertexNormals();
    const a = g.attributes.normal, p = this.p, m = new Map(), keys = [], N = a.count; for (let i = 0; i < N; i++) { const k = Math.round(p[i * 3] * 900) + "," + Math.round(p[i * 3 + 1] * 900) + "," + Math.round(p[i * 3 + 2] * 900); keys.push(k); let s = m.get(k); if (!s) m.set(k, s = [0, 0, 0]); s[0] += a.getX(i); s[1] += a.getY(i); s[2] += a.getZ(i); }
    /* the ink line: the same shape a little fatter, without the parts that have no line */
    const o = [], fat = [], si = [], sw = []; for (let i = 0; i < N; i++) { const s = m.get(keys[i]), l = Math.hypot(...s) || 1; a.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
    /* painted once, for nothing in the game: folds and hollows darker, light from the sky on top, dust of the terraces on boots and trousers */
    const col = g.attributes.color, dust = new T.Color("#85704f"), q = (x, y, z) => sin(x * 31 + sin(y * 17) * 2) * sin(y * 23 + z * 19) ; for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], ny = a.getY(i); if (y > 1.63 && z > .02 && y < 1.93) continue; /* the face stays clean */ const low = clamp((.5 - y) / .5, 0, 1), k = (1 + .1 * ny - .16 * Math.max(0, -ny)) * (1 + .055 * q(x, y, z)) * (1 - .2 * bump(y - 1.6, .045)) * (1 - .13 * bump(y - 1.02, .05)) * (1 - .2 * bump(Math.abs(x) - .2, .022) * bump(y - 1.33, .12)); col.setXYZ(i, lerp(col.getX(i), dust.r, low * .42) * k, lerp(col.getY(i), dust.g, low * .42) * k, lerp(col.getZ(i), dust.b, low * .42) * k); }
    if (!lines) return [g]; for (let i = 0; i < N; i += 3) if (this.w[i] + this.w[i + 1] + this.w[i + 2] > 0) for (let q = i; q < i + 3; q++) { o.push(p[q * 3] + a.getX(q) * this.w[q], p[q * 3 + 1] + a.getY(q) * this.w[q], p[q * 3 + 2] + a.getZ(q) * this.w[q]); fat.push(a.getX(q) * this.w[q], a.getY(q) * this.w[q], a.getZ(q) * this.w[q]); for (let e = 0; e < 4; e++) { si.push(this.si[q * 4 + e]); sw.push(this.sw[q * 4 + e]); } }
    const h = new T.BufferGeometry(); A(h, "position", o, 3); A(h, "fat", fat, 3); A(h, "skinIndex", si, 4, true); A(h, "skinWeight", sw, 4); return [g, h];
  }
}

/* ---- who looks like what ---- */
/* every colour of a person goes through this: the clothes are dyed with what grows and lies in the valley, so nothing shines brighter than the terracotta roofs */
const december = c => { const g = c.r * .3 + c.g * .59 + c.b * .11; return c.setRGB(g + (c.r - g) * .69, g + (c.g - g) * .71, g + (c.b - g) * .74).multiplyScalar(.94); };
const SKIN = ["#e2ae88", "#d1976d", "#bd8156", "#ecc4a2", "#a06a45"], SHIRT = ["#ae462c", "#476a8c", "#cfa147", "#66804f", "#7f5a74", "#bd7443", "#d8cfba", "#4c7780"], PANT = ["#59616c", "#6b5644", "#3f454d", "#7f7058", "#53593f"], HAIR = ["#3a2a20", "#6b4a2c", "#d8b36a", "#a9a7a2", "#1f1a18", "#a4532c"];
const LOOKS = {
  "You": { skin: 0, shirt: "#ae462c", pant: 1, hat: "straw", hair: 0, plaid: 1, roll: 1, vest: "#3f5c7c", wool: "#e6dabb", tall: 1 }, "Avô António": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, vest: "#4b443c", tache: 1, old: 1 }, "Avó Maria": { fem: 1, skin: 0, shirt: "#3b3d47", pant: 2, hat: "scarf", hair: 3, skirt: "#34343d", apron: "#d9cfc0", old: 1, cloth: "#8a3b3b" },
  "Francisco Ribeiro without hat": { skin: 1, shirt: "#5e7f9a", pant: 1, hat: "hair", hair: 0, vest: "#5b4c39", wool: "#d9cbaa", tall: 1, tache: 1, roll: 1 },
  "Francisco Ribeiro": { skin: 1, shirt: "#5e7f9a", pant: 1, hat: "straw", hair: 0, vest: "#5b4c39", wool: "#d9cbaa", tall: 1, tache: 1, roll: 1 },
  "Padre Anselmo": { skin: 1, shirt: "#26262c", pant: 2, hair: 3, belly: .25 },
  "Senhor Albano": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, apron: "#6b5a44", tache: 1, belly: .3, roll: 1 }, "Dona Teresa": { fem: 1, skin: 0, shirt: "#66804f", pant: 2, hat: "bun", hair: 0, skirt: "#3c4652" }, "Sónia Prates": { fem: 1, skin: 3, shirt: "#a8402f", pant: 2, hat: "long", hair: 4, roll: 1 }, "Senhor Vasconcelos": { skin: 0, shirt: "#f3ebdc", pant: 2, hat: "hair", hair: 3, vest: "#2f3f5a", beard: 1 }, "Dona Amélia": { fem: 1, skin: 1, shirt: "#7f5a74", pant: 2, hat: "bun", hair: 3, skirt: "#4a4152", cloth: "#d9a441" }, "Dr. Henrique": { skin: 0, shirt: "#f5efe0", pant: 2, hat: "hair", hair: 3, vest: "#263c52", tache: 1 }, "Zeca": { skin: 2, shirt: "#d8d2c2", pant: 0, hat: "cap", hair: 4, bib: "#3f5f86", tache: 1, roll: 1 },
  "Zé da Adega": { skin: 1, shirt: "#7f5a74", pant: 1, hat: "cap", hair: 3, belly: .3, tache: 1, nose: 1 }, "Tó Garrafão": { skin: 2, shirt: "#66804f", pant: 1, hat: "bald", hair: 0, belly: .42, beard: 1, nose: 1 }, "Chico Tinto": { skin: 1, shirt: "#bd7443", pant: 0, hat: "cap", hair: 3, vest: "#5a4a3a", nose: 1 },
  "Quim Bagaço": { skin: 1, shirt: "#d8d2c2", pant: 3, hat: "straw", hair: 3, belly: .3, beard: 1, nose: 1, vest: "#5a4f42" }, "Adelaide Copinhos": { fem: 1, skin: 1, shirt: "#a5452f", pant: 2, hat: "bun", hair: 3, skirt: "#4a4152", old: 1, nose: 1 },
  "Rafael Seixas": { skin: 1, shirt: "#476a8c", pant: 0, hat: "hair", hair: 4, roll: 1 }, "Mariana Cruz": { fem: 1, skin: 0, shirt: "#bd7443", pant: 0, hat: "long", hair: 0, roll: 1 }, "Diogo Leal": { skin: 2, shirt: "#a8402f", pant: 2, hat: "beanie", hair: 4, shorts: 1, roll: 1 }, "Catarina Vale": { fem: 1, skin: 3, shirt: "#66804f", pant: 0, hat: "bun", hair: 1, cloth: "#cfa147" }, "Bruno Pires": { skin: 0, shirt: "#cfa147", pant: 0, hat: "hair", hair: 1, plaid: 1 }, "Sofia Antunes": { fem: 1, skin: 1, shirt: "#7f5a74", pant: 2, hat: "long", hair: 4, roll: 1 },
  "Vera Falcão": { fem: 1, skin: 0, shirt: "#7d4a78", pant: 2, hat: "long", hair: 5, apron: "#e4dccb", roll: 1 }, "Yuki": { skin: 3, shirt: "#47808a", pant: 2, hat: "hair", hair: 4, vest: "#5a4f42" }, "Oona": { fem: 1, skin: 3, shirt: "#476a8c", pant: 1, hat: "beanie", hair: 2, cloth: "#a5452f" }, "Caleb": { skin: 3, shirt: "#a5452f", pant: 0, hat: "cap", hair: 5, plaid: 1, beard: 1 }, "Tane": { skin: 2, shirt: "#66804f", pant: 3, hat: "hair", hair: 4, shorts: 1, roll: 1 },
  "Eilidh": { fem: 1, skin: 3, shirt: "#66804f", pant: 0, hat: "long", hair: 5, plaid: 1, roll: 1 },
  "Finn": { skin: 3, shirt: "#47808a", pant: 1, hat: "hair", hair: 2, beard: 1, shorts: 1, roll: 1 }, "Lena": { fem: 1, skin: 3, shirt: "#cfa147", pant: 0, hat: "long", hair: 2, roll: 1, bib: "#5b7596" }, "Jonas": { skin: 0, shirt: "#66804f", pant: 3, hat: "beanie", hair: 1, beard: 1, cloth: "#a5452f" }, "Malte": { skin: 3, shirt: "#bd7443", pant: 0, hat: "straw", hair: 2, shorts: 1, roll: 1 }, "Frieda": { fem: 1, skin: 3, shirt: "#a5452f", pant: 0, hat: "long", hair: 5, bib: "#4f7a5a", roll: 1 }, "Bikram Thapa": { skin: 2, shirt: "#476a8c", pant: 1, hat: "hair", hair: 4, vest: "#39506b" }
};
export function looks(name) {
  if (LOOKS[name]) return LOOKS[name]; let s = 0; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; if (/^v\d/.test(name)) s = s * 7919 % 9973; /* neighbours in the list should not look alike */ const r = k => (Math.floor(s / k) % 97) / 97, woman = /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]) || (/\d/.test(name) && s % 2);
  return { kid: /^kid/.test(name) ? 1 : 0, fem: woman, skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5, hair: (s >> 3) % 6, cloth: SHIRT[(s >> 4) % 8], hat: woman ? ["long", "scarf", "straw", "bun"][s % 4] : ["straw", "hair", "cap", "beanie", "hair"][s % 5], roll: r(7) > .4, plaid: r(11) > .7, vest: !woman && r(13) > .66 ? "#5a4f42" : 0, skirt: woman && r(17) > .5 ? PANT[(s >> 2) % 5] : 0, apron: woman && r(19) > .55 ? "#e4dccb" : 0, beard: !woman && !/^kid/.test(name) && r(23) > .6, tache: !woman && !/^kid/.test(name) && r(29) > .6, belly: r(31) > .75 ? .22 : 0, bib: r(37) > .8 ? "#55708f" : 0 };
}
const shade = (c, k) => "#" + new T.Color(c).multiplyScalar(k).getHexString();
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t, 0, 1));

/* the head from chin to crown: height, half width, front, back */
const HEAD = [[1.645, .02, .088, .03], [1.655, .05, .114, -.012], [1.675, .079, .127, -.045], [1.7, .098, .131, -.07], [1.735, .114, .133, -.1], [1.775, .126, .134, -.13], [1.82, .134, .133, -.15], [1.865, .138, .134, -.162], [1.91, .139, .137, -.166], [1.955, .131, .126, -.155], [1.995, .11, .098, -.128], [2.022, .078, .058, -.09], [2.036, .042, .02, -.05], [2.041, .002, -.012, -.016]];
/* waist to neck: height, half width, middle, half depth. Natural athletic male and tailored female silhouettes */
const TRUNK = [[.8, .135, -.004, .112], [.86, .178, -.008, .134], [.93, .188, -.009, .141], [1, .172, -.003, .126], [1.04, .168, 0, .124], [1.075, .174, .002, .128], [1.15, .182, .004, .134], [1.24, .198, .008, .144], [1.33, .215, .011, .151], [1.41, .222, .006, .145], [1.47, .214, -.003, .130], [1.51, .186, -.009, .112], [1.545, .138, -.013, .094], [1.575, .092, -.011, .079], [1.6, .068, -.007, .068], [1.65, .061, .002, .064], [1.7, .06, .012, .066]];
const TRUNK_F = [[.8, .14, -.006, .116], [.86, .184, -.011, .139], [.93, .196, -.012, .146], [1, .170, -.005, .126], [1.04, .154, 0, .116], [1.075, .150, .002, .114], [1.15, .150, .004, .116], [1.24, .168, .011, .132], [1.33, .184, .018, .149], [1.41, .188, .007, .133], [1.47, .182, -.003, .116], [1.51, .162, -.009, .101], [1.545, .120, -.013, .085], [1.575, .078, -.011, .070], [1.6, .057, -.007, .059], [1.65, .052, .002, .056], [1.7, .052, .012, .058]];
/* where the hair begins, going round from the forehead (0) to the back of the head (3.14) */
const LINE = { short: [[0, 1.958], [.55, 1.95], [.95, 1.925], [1.15, 1.875], [1.3, 1.826], [1.42, 1.832], [1.52, 1.872], [1.75, 1.862], [1.95, 1.78], [2.3, 1.71], [3.15, 1.7]], long: [[0, 1.975], [.5, 1.953], [.85, 1.91], [1.1, 1.85], [1.3, 1.822], [1.45, 1.835], [1.58, 1.872], [1.8, 1.83], [2.1, 1.72], [3.15, 1.66]], up: [[0, 1.96], [.55, 1.945], [.95, 1.91], [1.25, 1.85], [1.5, 1.862], [1.9, 1.78], [2.4, 1.73], [3.15, 1.72]], ring: [[0, 2.05], [.8, 2.05], [1.12, 1.9], [1.3, 1.81], [1.42, 1.82], [1.52, 1.872], [1.75, 1.862], [1.95, 1.78], [2.3, 1.71], [3.15, 1.7]], scarf: [[0, 1.95], [.5, 1.935], [.85, 1.88], [1.05, 1.79], [1.15, 1.7], [1.35, 1.655], [3.15, 1.65]] };

function build(L, crowd) {
  if (L.apron && L.bib) L = Object.assign({}, L, { bib: 0 });
  const b = new Body(), skin = SKIN[L.skin], pant = PANT[L.pant], hair = HAIR[L.hair], shirt = L.shirt, dark = shade(shirt, .74), fem = L.fem, belly = L.belly || 0, F = cos, H = [[2, 1]], leg = L.bib || pant, one = i => [[i, 1]];
  const blush = mix(skin, "#d4553f", .34), lip = mix(skin, "#a8392f", fem ? .55 : .3), stubble = mix(skin, hair, fem || L.old || L.kid || L.hair === 2 ? 0 : L.tall ? .3 : .2);

  /* ---- the trunk ---- */
  const body = fem ? TRUNK_F : TRUNK, n = crowd ? 10 : 20, ys = crowd ? [.8, .88, .96, 1, 1.04, 1.12, 1.26, 1.4, 1.49, 1.545, 1.59, 1.7] : [.8, .84, .89, .94, .99, 1.035, 1.06, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.44, 1.48, 1.515, 1.545, 1.57, 1.595, 1.64, 1.7];
  const spine = y => { const c = smooth((y - 1) / .28), h = smooth((y - 1.6) / .12); return h > 0 ? [[1, 1 - h * .65], [2, h * .65]] : c <= 0 ? one(0) : c >= 1 ? one(1) : [[0, 1 - c], [1, c]]; };
  const round = y => a => 1 + (belly ? belly * 1.15 * bump(y - 1.14, .17) * Math.max(0, F(a)) : 0) + (fem && !crowd ? .11 * bump(y - 1.335, .062) * Math.max(0, bump(Math.abs(wrap(a)) - .52, .4)) : !fem && !crowd ? .045 * bump(y - 1.35, .06) * Math.max(0, bump(Math.abs(wrap(a)) - .48, .38)) : 0) + (!crowd && y > 1.03 && y < 1.52 ? .015 * sin(a * 6 + y * 19) : 0);
  const ring = (y, k = 0, l) => { let [x, z, d] = along(body, y); if (!fem) { const u = smooth((y - 1.56) / .05); x += .009 * u; d += .007 * u; } return [[0, y, z], x + k, d + k, spine(y), round(y), l]; };
  b.tube(ys.map(y => ring(y)), n, (i, a, j) => {
    const y = (ys[i] + ys[i + 1]) / 2, f = F(a), s = Math.abs(sin(a)); if (y < 1) return leg; if (y < 1.037) return L.bib || (L.skirt ? shade(L.skirt, .85) : "#3a2a1e"); if (y > 1.575 || (y > 1.548 && f > .58)) return skin;
    if (L.plaid && !crowd) { const u = i % 2, w = j % 2; return u && w ? dark : u || w ? shade(shirt, .87) : shirt; } return shirt;
  }, false, { line: i => ys[i] < .9 ? 0 : b.line });
  /* clothes that lie over it: a waistcoat, dungarees, an apron. Each is a second skin with an opening */
  const skinAt = (y, a, k) => { const r = ring(y, k), e = r[4](a); return [sin(a) * r[1] * e, y, r[0][2] + cos(a) * r[2] * e]; };
  const over = (lo, hi, k, col, from, to, m = 8, w = 12) => b.grid(crowd ? 4 : m, crowd ? Math.ceil(w / 2) : w, (i, t) => { const y = lerp(lo, hi, i / (crowd ? 4 : m)); return skinAt(y, lerp(from(y), to(y), t), k); }, i => spine(lerp(lo, hi, i / (crowd ? 4 : m))), () => col, { a1: 1, line: .009 });
  const half = (lo, hi, k, col, w, m, c = 0) => over(lo, hi, k, col, y => c - w(y), y => c + w(y), m), strap = (lo, hi, k, col, c, w, m = 5) => { for (const s of [-1, 1]) over(lo, hi, k, col, y => s * c(y) - w, y => s * c(y) + w, m, 2); };
  if (L.vest) { const w = y => .12 + .72 * Math.pow(clamp((y - 1.22) / .33, 0, 1), 1.3); const k = L.wool ? .019 : .012; over(1.0, 1.55, k, L.vest, w, y => 6.28319 - w(y), 12, 22);
    if (!crowd) for (const s of [-1, 1]) over(1.06, 1.15, k + .005, shade(L.vest, .86), () => s > 0 ? .36 : 6.28319 - .78, () => s > 0 ? .78 : 6.28319 - .36, 2, 4);
    if (L.wool) { /* a sheepskin waistcoat, the samarra of the hills: soft wavy wool trim and a thick shawl collar */ const wo = L.wool, wd = shade(wo, .88), curl = (i, a) => (Math.floor(a * 9) + i) % 2 ? wo : wd, r = 6.28319;
      b.grid(3, crowd ? 10 : 24, (i, t) => { const y = lerp(.982, 1.036, i / 3), a = lerp(w(1.02) - .02, r - w(1.02) + .02, t), wob = crowd ? 0 : .0045 * sin(a * 17 + i * 2); return skinAt(y, a, .027 + .005 * sin(i / 3 * 3.1416) + wob); }, i => spine(lerp(.982, 1.036, i / 3)), (i, a) => curl(i, a * 6), { a1: 1, line: .005 });
      if (!crowd) for (const s of [0, 1]) b.grid(10, 3, (i, t) => { const y = lerp(1.025, 1.5, i / 10), a = s ? lerp(r - w(y) - .12, r - w(y) + .02, t) : lerp(w(y) - .02, w(y) + .12, t), wob = .0035 * sin(i * 2.1 + t * 4); return skinAt(y, a, .024 + .005 * sin(t * 3.1416) + wob); }, i => spine(lerp(1.025, 1.5, i / 10)), (i, a) => curl(i, a * 9), { a1: 1, line: .005 });
      const C = [[.142, .095], [.166, .114], [.172, .138], [.152, .156], [.102, .148]]; b.grid(4, crowd ? 10 : 26, (i, t) => { const a = lerp(.4, r - .4, t), f = .5 + .5 * cos(a), wob = crowd || !i || i > 3 ? 0 : .0055 * sin(a * 21 + i * 2); return [sin(a) * (C[i][0] + wob), 1.4 + C[i][1] + .024 * i * (1 - f) - .056 * f * f, -.014 + cos(a) * (C[i][0] - .012 + wob)]; }, () => one(1), (i, a) => curl(i, a * 6), { a1: 1, line: .006 }); } }
  if (L.bib) { over(1, 1.1, .01, L.bib, () => 0, () => 6.28319, 3, 20); half(1.09, 1.41, .012, L.bib, y => .92 - .32 * smooth((y - 1.1) / .3), 7); strap(1.39, 1.572, .016, shade(L.bib, .88), y => .47 + .35 * smooth((y - 1.45) / .12), .11); strap(1.09, 1.572, .012, shade(L.bib, .88), y => 3.1416 - .35 - .3 * smooth((y - 1.35) / .2), .1, 9);
    if (!crowd) { for (const s of [-1, 1]) { const q = skinAt(1.39, s * .47, .02); b.ball(.013, "#d8b44c", q[0], q[1], q[2], 1, 1, 1, .5, 0, 0, 0); } half(1.22, 1.33, .017, shade(L.bib, .9), () => .3, 3); } }
  if (!crowd && !L.bib && !L.apron && !L.skirt) { const [, z, d] = along(body, 1.018); b.box(.052, .04, .016, "#d8b44c", 0, 1.016, z + d + .006 + belly * .06, 0, 0, 0, .005).box(.03, .02, .018, "#6b4f2a", 0, 1.016, z + d + .008 + belly * .06, 0, 0, 0, 0); }
  /* buttons and an open collar */
  if (!crowd && !L.bib && !L.cloth) { const front = y => { const [, z, d] = along(body, y); return z + d * round(y)(0); }; if (!L.apron) for (const y of [1.12, 1.21, 1.3, 1.39]) b.ball(.0085, L.vest ? "#e9dcc0" : shade(shirt, .58), 0, y, front(y) + .002, y < 1.15 ? [[0, .5], [1, .5]] : 1, 1, 1, .5, 0, 0, 0, 6);
    const lay = [[1.556, .128, .104], [1.582, .104, .093], [1.612, .084, .085], [1.617, .075, .076]], gap = [.5, .3, .2, .2]; b.grid(3, 18, (i, t) => { const [y, x, z] = lay[i], a = lerp(gap[i], 6.28319 - gap[i], t); return [sin(a) * x, y - .012 * bump(Math.abs(wrap(a)) - .55, .3) * (i === 0), -.01 + cos(a) * z]; }, () => one(1), i => shade(shirt, i ? .93 : .88), { a1: 1, line: i => i === 3 ? 0 : .007 }); }
  if (L.cloth && !crowd && L.hat !== "scarf") b.tube([[[0, 1.54, -.004], .125, .118, one(1)], [[0, 1.572, .002], .115, .112, one(1)], [[0, 1.602, .002], .094, .096, one(1)], [[0, 1.63, 0], .072, .076, one(1)]], n, i => i % 2 ? L.cloth : shade(L.cloth, .88), false).ball(.024, L.cloth, .02, 1.572, .118, 1, 1.1, 1, .8, 0, 0, .006).box(.036, .1, .014, shade(L.cloth, .92), .034, 1.52, .125, 1, .15, .28, .006).box(.032, .08, .014, L.cloth, .004, 1.525, .13, 1, .12, -.12, .006);

  /* ---- arms: full sculpted deltoid, smooth elbow blend, clean wrist (no dark seam!), natural curved hand ---- */
  const thin = fem ? .87 : 1.03;
  for (const s of [-1, 1]) {
    const u = s < 0 ? 3 : 5, f = u + 1, O = one(f), U = one(u), up = k => k >= 1 ? U : [[1, 1 - k], [u, k]], el = k => k >= 1 ? O : k <= 0 ? U : [[u, 1 - k], [f, k]], x0 = fem ? -.024 : 0, X = (x, y) => s * (x + x0 * smooth((y - 1.2) / .3)), end = L.roll ? 1.14 : .945;
    const R = [[1.515, .155, .022, .030, .20, 0], [1.505, .178, .042, .052, .38, 0], [1.488, .198, .058, .066, .58, 0], [1.458, .214, .067, .073, .78, .004], [1.422, .225, .070, .074, .95], [1.365, .233, .066, .069, 1], [1.295, .240, .061, .064, -.08], [1.245, .245, .058, .061, -.28], [1.200, .249, .057, .060, -.52], [1.155, .252, .056, .059, -.76], [1.100, .254, .053, .056, -.94], [1.020, .255, .045, .048, -1], [.952, .255, .036, .040, -1]];
    const pick = crowd ? R.filter((_, i) => i % 2 === 0 || i === 8) : R, w = r => r[4] > 0 ? up(r[4]) : el(-r[4]), nn = crowd ? 7 : 14;
    /* bare forearm seamlessly transitioning into wrist (cap=false eliminates the dark wrist pinch ring!) */
    const bare = pick.filter(r => r[0] < end + .075); b.tube(bare.map(r => [[X(r[1], r[0]), r[0], r[4] < -.85 ? .004 : 0], r[2] * thin * .90, r[3] * thin * .90, w(r)]), nn, () => skin, false);
    const sl = pick.filter(r => r[0] > end + .01).map(r => [[X(r[1], r[0]), r[0], r[4] < -.85 ? .004 : 0], (r[2] + .004) * thin, (r[3] + .004) * thin, w(r), 0, r[5]]); const e = along(R.slice().reverse(), end), hem = (k, ex) => [[X(e[0], end), end + k, .002], (e[1] + ex) * thin, (e[2] + ex) * thin, el(-e[3])]; sl.push(hem(L.roll ? .038 : .03, .012), hem(.004, .011), hem(0, .002));
    b.tube(sl, nn, (i, a, j) => i >= sl.length - 3 ? shade(shirt, .88) : L.plaid && !crowd ? (i % 2 && j % 2 ? dark : i % 2 || j % 2 ? shade(shirt, .87) : shirt) : shirt, false);
    /* hand: natural relaxed palm curving gently inward toward the thigh */
    const hx = s * .255, h = fem ? .9 : 1; if (crowd) { b.ball(.045, skin, hx, .875, .006, f, .6, 1.35, .95, 0, 0, .012, 6); continue; }
    b.tube([[[hx, .955, .004], .032 * h, .036 * h, O], [[hx, .925, .006], .028 * h, .040 * h, O], [[hx - s * .002, .892, .008], .025 * h, .046 * h, O], [[hx - s * .006, .860, .009], .021 * h, .045 * h, O], [[hx - s * .009, .848, .009], .014 * h, .038 * h, O]], 10, () => skin, true, { line: i => i > 1 ? .009 : 0 });
    for (let q = 0; q < 4; q++) { const z = .008 + (1.5 - q) * .021 * h, l = [.9, 1, .95, .75][q] * h, r = .0112 * h; b.tube([[[hx - s * .006, .866, z], r, r, O], [[hx - s * .011, .866 - .034 * l, z], r * 1.02, r, O], [[hx - s * .022, .866 - .058 * l, z], r * .95, r * .95, O], [[hx - s * .036, .866 - .076 * l, z - .001], r * .8, r * .8, O]], 6, () => skin, true, { line: i => i > 1 ? .005 : 0 }); }
    b.tube([[[hx - s * .006, .922, .036 * h], .013 * h, .015 * h, O], [[hx - s * .013, .896, .052 * h], .013 * h, .014 * h, O], [[hx - s * .019, .870, .058 * h], .0115 * h, .012 * h, O], [[hx - s * .023, .852, .060 * h], .008 * h, .009 * h, O]], 7, () => skin, true, { line: i => i > 1 ? .005 : 0 });
  }

  /* ---- legs: fuller tailored trousers, smooth 5-ring knee & hip blend (zero pinching!), sculpted boots ---- */
  for (const s of [-1, 1]) {
    const t = s < 0 ? 7 : 10, k = t + 1, e = t + 2, o = s < 0 ? 14 : 15, kn = y => { const q = smooth((.63 - y) / .22); return q <= 0 ? one(t) : q >= 1 ? one(k) : [[t, 1 - q], [k, q]]; }, nn = crowd ? 7 : 16, fat = fem ? 1.04 : 1.06;
    const R = [[.96, .072, .092, .122, -.004], [.90, .086, .100, .126, -.002], [.83, .096, .102, .120, 0], [.76, .101, .096, .110, .001], [.68, .104, .089, .100, .005], [.61, .106, .084, .094, .009], [.55, .107, .081, .090, .011], [.50, .108, .080, .088, .008], [.44, .109, .078, .086, -.002], [.38, .109, .076, .084, -.008], [.31, .109, .072, .080, -.009], [.25, .110, .067, .074, -.005], [.19, .110, .065, .072, -.002]];
    const W = y => { const h = smooth((y - .82) / .16); return h > 0 ? [[0, h * .65], [t, 1 - h * .65]] : kn(y); }, fold = y => a => 1 + (!crowd && y > .25 ? .018 * sin(a * 4 + y * 15) : 0), row = (r, m, l) => [[s * r[1], r[0], r[4]], r[2] * m * fat, r[3] * m * fat, W(r[0]), fold(r[0]), l], P = crowd ? R.filter((_, i) => i % 2 === 0) : R;
    if (L.shorts || L.skirt) { const lk = L.skirt ? .80 : .84; b.tube(P.filter(r => r[0] < .72).map(r => row(r, lk)), nn, i => L.skirt ? "#4a3f41" : skin, true); if (L.shorts) { const T0 = R.filter(r => r[0] > .6).map(r => row(r, 1.02, r[0] > .87 ? 0 : undefined)); b.tube([...T0, [[s * .107, .565, .01], .098, .108, W(.565)]], nn, i => i > 4 ? shade(leg, .9) : leg, true); b.tube([[[s * .11, .3, -.006], .060, .068, one(k)], [[s * .11, .27, -.006], .063, .070, one(k)], [[s * .11, .14, 0], .056, .062, one(k)]], nn, i => i ? "#d9d0bd" : "#b8483a", false); } }
    else if (L.tall) { const T0 = P.filter(r => r[0] > .4).map(r => row(r, 1, r[0] > .87 ? 0 : undefined)), lea = "#5f422c"; b.tube([...T0, [[s * .11, .385, -.008], .084, .092, W(.41)], [[s * .11, .35, -.009], .074, .082, one(k)]], nn, () => leg, false);
      b.tube([[[s * .11, .40, -.008], .074, .084, one(k)], [[s * .11, .396, -.008], .085, .095, one(k)], [[s * .11, .35, -.009], .084, .094, one(k)], [[s * .11, .344, -.009], .076, .086, one(k)], [[s * .11, .26, -.006], .069, .078, one(k)], [[s * .11, .19, -.002], .061, .070, one(k)], [[s * .11, .14, 0], .061, .069, [[k, .5], [e, .5]]], [[s * .11, .1, .002], .059, .068, one(e)]], nn, i => i < 3 ? L.wool || shade(lea, .8) : lea, false); }
    else { const T0 = P.map(r => row(r, 1, r[0] > .87 ? 0 : undefined)); b.tube([...T0, [[s * .11, .16, .004], .072, .081, one(k)], [[s * .11, .122, .008], .074, .086, [[k, .75], [e, .25]]], [[s * .11, .114, .008], .066, .076, [[k, .75], [e, .25]]]], nn, (i, a) => !crowd && i >= T0.length ? shade(leg, .88) : leg, false); }
    /* the boot lies along z: rings from the heel to the toes */
    const boot = L.tall ? "#5f422c" : L.shorts ? "#7d5a38" : L.skirt ? "#3a2c27" : "#4a3527", bx = s * .11, fs = (fem ? .92 : 1), toe = z => { const q = smooth((z - TOE + .025) / .05); return q <= 0 ? one(e) : q >= 1 ? one(o) : [[e, 1 - q], [o, q]]; };
    b.tube([[[bx, .2, -.004], .052 * fs, .059 * fs, [[k, .85], [e, .15]]], [[bx, .15, 0], .055 * fs, .062 * fs, [[k, .5], [e, .5]]], [[bx, .1, .002], .057 * fs, .066 * fs, one(e)], [[bx, .05, .002], .056 * fs, .068 * fs, one(e)]], nn, i => boot, false);
    /* [z, half width, top] */ const Z = crowd ? [[-.075, .035, .07], [-.03, .054, .105], [.06, .056, .098], [.12, .06, .076], [.18, .046, .056], [.2, .02, .036]] : [[-.082, .024, .05], [-.072, .044, .085], [-.045, .054, .108], [0, .055, .12], [.045, .054, .112], [.085, .058, .092], [.115, .061, .079], [.15, .058, .07], [.18, .046, .058], [.198, .028, .044], [.205, .01, .032]];
    const len = crowd ? 6 : 12, lay = (rows, col, y0, grow, line) => b.grid(rows.length - 1, len, (i, a) => { const [z, w, h] = rows[i], hh = (y0 === undefined ? h : y0) - (y0 === undefined ? .018 : 0), c = -cos(a), sx = sin(a), y = y0 === undefined ? .018 + hh * Math.max(0, .5 + .5 * c) ** .8 : Math.max(0, .5 + .5 * c) * y0; return [bx + s * (z > .05 ? -.006 * smooth((z - .05) / .1) : 0) - sx * (w * fs + grow) * (y0 === undefined ? 1 : Math.abs(sx) > .1 ? 1 / Math.max(.75, Math.abs(sx)) * .92 : 1), y, z * fs + (grow ? Math.sign(z - .06) * grow * smooth(Math.abs(z - .06) / .14) : 0)]; }, i => toe(rows[i][0]), () => col, { line, back: 1 }); lay(Z, boot, undefined, 0, .012); lay(Z, "#241b16", .026, .006, .008);
    if (!crowd) for (const [z, y] of [[.05, .112], [.073, .101], [.095, .09]]) b.box(.052, .007, .01, "#cdbb95", bx, y * .98, z, e, .4, 0, 0);
  }
  if (L.skirt) { /* natural pleated cloth drape following both thighs softly (not a rigid cone!) */ const hang = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1), w = q * .8; return [[0, 1 - w], [7, w * (1 - r)], [10, w * r]]; }, rows = [[1.035, .162, .122, 0], [1, .184, .142, 0], [.93, .204, .166, 0], [.84, .216, .184, .15], [.74, .226, .198, .45], [.63, .236, .208, .75], [.52, .244, .218, .9], [.42, .252, .226, 1]], fold = q => a => 1 + (crowd ? 0 : .048 * q * sin(a * 11) + .022 * q * sin(a * 5 + .8)), S = (m, d = 0) => rows.map(([y, x, z, q]) => [[0, y + d, -.004], x + m, z + m, hang(q), fold(q)]);
    b.tube(S(0), crowd ? 12 : 36, (i, a) => i === rows.length - 2 ? shade(L.skirt, .84) : L.skirt, false); b.tube(S(-.008), crowd ? 12 : 36, () => shade(L.skirt, .5), false, { back: 1, line: 0 });
    if (L.apron) b.tube(S(.011).slice(0, 7), crowd ? 12 : 36, (i, a) => Math.abs(wrap(a)) < .78 ? i === 0 ? shade(L.apron, .86) : L.apron : i === 0 ? shade(L.apron, .86) : null, false, { back: 0 }); }
  else if (L.apron) { const w = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1); return [[0, 1 - q], [7, q * (1 - r)], [10, q * r]]; }; b.tube([[1.04, 0], [1, 0], [.93, .1], [.84, .4], [.74, .7], [.64, .85]].map(([y, q], i) => [[0, y, .012], .198 + i * .004, .16 + i * .002, w(q), a => i < 2 ? 1 + belly * .4 * Math.max(0, F(a)) : 1]), n, (i, a) => i === 0 ? shade(L.apron, .84) : Math.abs(wrap(a)) < .95 ? L.apron : null, false); }
  if (L.apron) half(1.03, 1.4, .014, L.apron, y => .95 - .4 * smooth((y - 1.06) / .3), 7), strap(1.385, 1.575, .016, shade(L.apron, .88), y => .44 + .35 * smooth((y - 1.45) / .12), .09);

  /* ---- the head: one sculpted surface; hair, beard, brows and lips are laid on it ---- */
  const wide = fem ? .95 : 1, jaw = fem || L.kid ? 0 : .007, big = L.nose ? 1.22 : L.kid ? .74 : fem ? .84 : 1;
  const surf = (a, y, k = 0) => { a = wrap(a); const [w0, f, c] = along(HEAD, clamp(y, 1.645, 2.041)), w = w0 * wide + jaw * bump(y - 1.71, .04), z0 = (f + c) / 2, r = (f - c) / 2; let x = sin(a) * w, z = z0 + cos(a) * r; if (cos(a) > 0) { const e = Math.abs(x); z += -.017 * bump(e - .053, .03) * bump(y - 1.842, .026) + .006 * bump(e - .05, .04) * bump(y - 1.888, .016) + .009 * bump(e - .078, .03) * bump(y - 1.782, .028) + .011 * bump(e, .036) * bump(y - 1.727, .02) + .012 * bump(e, .035) * bump(y - 1.672, .018) - .004 * bump(e, .04) * bump(y - 1.7, .009); x += Math.sign(x) * .006 * bump(e - .1, .03) * bump(y - 1.785, .03); } const v = smooth((y - 1.93) / .11); return [x + sin(a) * k * (1 - v * .6), y + k * v, z + cos(a) * k * (1 - v * .6)]; };
  const HY = crowd ? [1.645, 1.67, 1.71, 1.77, 1.84, 1.91, 1.97, 2.02, 2.041] : [1.645, 1.652, 1.664, 1.68, 1.697, 1.712, 1.727, 1.742, 1.76, 1.78, 1.8, 1.82, 1.838, 1.856, 1.874, 1.892, 1.915, 1.945, 1.975, 2.003, 2.024, 2.041];
  /* the chin and the lower lip hang from the jaw, so that a mouth can speak */
  const jawed = k => k <= 0 ? H : k >= 1 ? [[16, 1]] : [[2, 1 - k], [16, k]], JW = (y, a) => crowd ? H : jawed(smooth((1.738 - y) / .018) * smooth((cos(a) + .1) / .55));
  const sk = new T.Color(skin); b.grid(HY.length - 1, crowd ? 12 : 30, (i, a) => surf(a, HY[i]), (i, a) => JW(HY[i], a), (i, a) => { const y = HY[i], x = Math.abs(sin(a) * .13), c = new T.Color().copy(sk); if (y > 2 && L.hat && L.hat !== "bald") return hair; /* under hair and hats */ if (cos(a) > 0) c.lerp(blush, .75 * bump(x - .083, .03) * bump(y - 1.782, .026)); if (!fem) c.lerp(stubble, smooth((1.76 - y) / .03) * smooth(cos(a) + .5)); return c; }, { soft: 1, dense: crowd ? 0 : .42 });
  /* lo and hi: where it begins and ends, thick: how far it stands off */
  const lay = (lo, hi, thick, col, o = {}) => { const rows = o.rows || 6, T0 = i => i === 0 ? 0 : i === 1 ? .015 : (i - 1) / (rows - 1); return b.grid(rows, o.n || (crowd ? 12 : 28), (i, a) => { const A = Math.abs(wrap(a)), l = lo(A, a), h = hi(A, a), t = T0(i); const c = smooth((t - .6) / .4) * (h > 2.03); return surf(a, lerp(l, h, t), i === 0 ? -.004 : o.flat && i === rows ? -.004 : lerp(thick(a, t, A), thick(2, t, 2), c)); }, o.W || (() => H), typeof col === "function" ? col : () => col, Object.assign({ line: .011 }, o)); };
  const strands = (k, d) => (a, t, A) => k * (1 + d * sin(a * 11 + t * 2) * (1 - t) + d * .6 * sin(a * 5 + 1)), edge = q => A => along(LINE[q], A)[0], top = () => 2.041;
  const streak = (i, a) => shade(hair, .93 + .05 * sin(a * 13 + i * .5) + .04 * sin(a * 5.3 - i * .3) - .05 * (i < 1));
  /* ears */
  if (L.hat !== "scarf") for (const s of [-1, 1]) { const x = surf(1.5, 1.82)[0] * s; b.ball(.031, skin, x + s * .005, 1.822, -.012, 2, .42, 1.18, .82, 0, -s * .16, .009, crowd ? 6 : 9); if (!crowd) b.ball(.018, shade(skin, .8), x + s * .013, 1.824, -.008, 2, .4, 1.15, .75, 0, -s * .16, 0, 7); }
  /* the nose: from between the brows to the tip, with two wings */
  { const nz = y => surf(0, y)[2], red = L.nose ? mix(skin, "#c2402f", .5) : mix(skin, "#d4553f", .13), N = [[1.862, .008, .004, -.002], [1.84, .011, .012, .004], [1.815, .0135, .018, .011], [1.795, .0185, .021, .02], [1.779, .021, .021, .026], [1.767, .017, .018, .021], [1.759, .008, .01, .012]]; b.tube(N.map(([y, w, d, z]) => [[0, y, nz(1.8) - .012 + z * big], w * (big * .5 + .5), d * big, H]), crowd ? 6 : 10, i => i > 2 ? red : skin, true, { line: i => i > 1 && i < 6 ? .005 : 0 }); if (!crowd) for (const s of [-1, 1]) b.ball(.0125 * big, red, s * .017 * big, 1.772, nz(1.772) + .003, 2, 1, .82, 1, 0, 0, 0, 7); }
  if (crowd) for (const s of [-1, 1]) { const q = surf(s * .4, 1.842); b.ball(.015, "#2b2017", q[0], 1.842, q[2] + .001, 2, 1, 1.3, .5, 0, 0, 0, 6); }
  else {
    const hatless = L.hat === "hair" || L.hat === "bald" || !L.hat, iris = L.eyes || ["#4a2f1c", "#5a3a20", "#33220f", "#4b6f86", "#2a1a10"][L.skin]; for (const s of [-1, 1]) {
      const [x, y, z] = [EYE[0] * s * wide, EYE[1], EYE[2]]; b.ball(.0315, "#ece4d6", x, y, z - .002, 2, 1, .92, .9, 0, 0, 0, 12); b.ball(.0162, iris, x - s * .002, y, z + .0205, 17, 1, 1.05, .5, 0, 0, 0, 12); b.ball(.009, "#140e0a", x - s * .002, y, z + .0255, 17, 1, 1.05, .45, 0, 0, 0, 10); b.ball(.0036, "#ffffff", x + .005, y + .006, z + .0288, 17, 1, 1, .5, 0, 0, 0, 5);
      /* the upper lid closes when somebody blinks; its rim is the lash line */ const lid = (r, t0, t1, col, sx) => b.shape(new T.SphereGeometry(r, 14, 4, 0, 6.2832, t0, t1 - t0), col, x, y, z - .002, 13, 1.02 * (sx || 1), .96, .95, -.42, 0, 0); lid(.0338, 0, 1.6, shade(skin, .93)); lid(.0349, 1.5, 1.66, "#2a1b14", fem ? 1.04 : 1);
      /* the lower lid */ b.shape(new T.SphereGeometry(.0334, 12, 3, 0, 6.2832, 2.2, .94), shade(skin, .95), x, y, z - .002, 2, 1.02, .96, .95, -.12, 0, 0);
      const brow = L.old ? "#b9b5ac" : shade(hair, .78), bt = fem || L.kid ? .005 : L.old ? .0095 : .0078, mid = A => 1.893 + (L.sad ? .016 * (1 - Math.abs(A) / .45) : 0) + .008 * sin((A - .15) * 4.2) - .01 * smooth((A - .5) / .3); lay(A => mid(A) - bt * (1 - .55 * smooth((A - .4) / .35)), A => mid(A) + bt * (1 - .7 * smooth((A - .4) / .35)), () => .0065, brow, { a0: s > 0 ? .16 : -.74, a1: s > 0 ? .74 : -.16, n: 7, rows: 3, flat: 1, line: 0 });
    }
    /* the mouth: the dark line between the lips opens into a gap when the jaw drops, with the upper teeth in it */
    const LIP = "#" + lip.getHexString(), my = A => 1.7285 + (L.sad ? -.075 : .06) * A * A + (L.old ? -.05 * A * A : 0) /* the corners go down when somebody is sad */, lp = A => Math.sqrt(Math.max(0, 1 - A * A / .075)), gape = a => smooth(lp(Math.abs(wrap(a))) * 1.3), low = (i, a) => jawed(gape(a)), up = () => H;
    lay(A => my(A) - .0022, A => my(A) + .0022, () => .0034, "#6d2b24", { a0: -.3, a1: .3, n: 12, rows: 2, line: 0, W: (i, a) => i > 1 ? H : low(i, a) });
    lay(A => my(A) - .0006, A => my(A) + .001, () => .0038, "#efe7d6", { a0: -.2, a1: .2, n: 8, rows: 2, line: 0, W: (i, a) => i > 1 ? H : jawed(gape(a) * .36) });
    lay(A => my(A) - .0025 - .0105 * lp(A), A => my(A) - .0012, () => .0042, LIP, { a0: -.27, a1: .27, n: 12, rows: 2, line: 0, W: low }); lay(A => my(A) - .0004, A => my(A) + .002 + (fem ? .007 : .0036) * lp(A) * (1 - .25 * bump(A, .06)), () => .0042, LIP, { a0: -.27, a1: .27, n: 12, rows: 2, line: 0, W: up });
    /* age draws lines: beside the nose, across the forehead, at the corners of the eyes */
    if (L.old || L.hair === 3) { const crease = "#" + mix(skin, "#6b3a24", fem ? .26 : .34).getHexString(), fold = (a0, a1, y, w, both = 1) => { for (const s of both ? [-1, 1] : [1]) lay((A, a) => y(Math.abs(a)) - w * lp2((Math.abs(a) - a0) / (a1 - a0)), (A, a) => y(Math.abs(a)) + w * lp2((Math.abs(a) - a0) / (a1 - a0)), () => .0014, crease, both ? { a0: s > 0 ? a0 : -a1, a1: s > 0 ? a1 : -a0, n: 7, rows: 2, line: 0 } : { a0: -a1, a1, n: 14, rows: 2, line: 0 }); }, lp2 = t => Math.sqrt(clamp(t * (1 - t) * 4, 0, 1));
      fold(.2, .43, a => 1.773 - (a - .2) * .15, .0017); if (hatless) fold(0, .42, a => 1.922 + .012 * a, .0012, 0); fold(0, .36, a => 1.9135 + .012 * a, .0012, 0); for (const k of [-1, 0, 1]) fold(.88, 1.06, a => 1.84 + k * (.003 + (a - .88) * .045), .0011); fold(.24, .5, a => 1.812 - .012 * sin((a - .24) * 9), .0012); }
  }
  if (L.beard) { lay(() => 1.6465, A => along([[0, 1.712], [.2, 1.711], [.34, 1.735], [.5, 1.755], [.85, 1.765], [1.15, 1.8], [1.36, 1.84]], A)[0], (a, t) => .017 * (1 - .55 * t) * (1 + .12 * sin(a * 13)), (i, a) => Math.floor((a + 9) * 4) % 3 ? hair : shade(hair, .9), { a0: -1.36, a1: 1.36, n: crowd ? 9 : 24, rows: 5, line: .009, W: (i, a) => JW(i < 4 ? 1.65 : 1.732, a) }); }
  if (L.beard || L.tache) for (const s of [-1, 1]) { const q = surf(s * .2, 1.748); b.ball(.03, L.tache ? shade(hair, .92) : hair, s * .024, 1.7475, q[2] + .004, 2, 1.05, .36, .5, 0, -s * .3, L.tache ? .006 : 0, crowd ? 6 : 9); }

  /* ---- hair and hats ---- */
  const under = 1.99, short = (hi, k = .013) => lay(edge(L.fem ? "up" : "short"), () => hi, strands(k, .12), streak, { soft: 1, rows: 5 }), hat = L.hat;
  if (hat === "hair") { lay(edge("short"), top, (a, t, A) => (.014 + .022 * smooth(t * 1.6) + .018 * bump(A, .8) * smooth(t * 4)) * (1 + .13 * sin(a * 9 + t * 3) + .1 * sin(a * 4 + 2)), streak, { soft: 1, rows: 8 }); }
  else if (hat === "bald") lay(edge("ring"), A => Math.max(edge("ring")(A), along([[0, 2.05], [1, 1.95], [1.4, 1.945], [3.15, 1.93]], A)[0]), strands(.013, .15), streak, { soft: 1, rows: 4, flat: 1, a0: 1.13, a1: 5.153 });
  else if (hat === "long") {
    lay(edge("long"), top, (a, t, A) => .017 + .016 * smooth(t * 2) + .01 * sin(a * 7) * (1 - t), (i, a) => Math.abs(wrap(a)) < .09 && i > 5 ? shade(hair, .8) : streak(i, a), { soft: 1, rows: 8 });
    b.tube([[[0, 1.42, -.165], .02, .014, one(1)], [[0, 1.46, -.17], .062, .032, one(1)], [[0, 1.54, -.165], .09, .044, [[1, .75], [2, .25]]], [[0, 1.62, -.145], .108, .055, [[1, .3], [2, .7]]], [[0, 1.7, -.115], .125, .068, H], [[0, 1.79, -.1], .125, .075, H], [[0, 1.88, -.1], .08, .06, H]], crowd ? 8 : 16, (i, a) => streak(i, a * 1.7), true);
  } else if (hat === "bun") { lay(edge("up"), top, (a, t, A) => .015 + .012 * smooth(t * 2) + .003 * sin(a * 12) * (1 - t), streak, { soft: 1, rows: 7 }); b.ball(.066, hair, 0, 1.965, -.175, 2, 1.05, .95, .9, 0, 0, .011, crowd ? 7 : 12); if (!crowd) b.shape(new T.TorusGeometry(.047, .009, 5, 14), L.cloth || shade(hair, .7), 0, 1.945, -.135, 2, 1, 1, 1, -.35, 0, .004); }
  else if (hat === "scarf") { const c = L.cloth || "#8a3b3b"; lay(A => 1.945 - .02 * A, () => 1.985, strands(.008, .2), hair, { a0: -.8, a1: .8, n: 12, rows: 3, line: 0 }); lay(edge("scarf"), top, (a, t) => .021 + .008 * sin(a * 3 + 1) * (1 - t) + .006 * smooth(t * 3), (i, a) => i === 1 ? shade(c, .82) : c, { rows: 8 }); if (!crowd) b.tube([[[0, 1.6, -.02], .1, .1, one(1)], [[0, 1.63, -.006], .088, .098, [[1, .5], [2, .5]]], [[0, 1.665, .004], .09, .105, H]], 18, () => shade(c, .92), false).ball(.022, c, 0, 1.63, .1, 2, 1.2, 1, .8, 0, 0, .006).box(.034, .075, .014, c, -.024, 1.59, .108, 1, -.25, -.35, .006).box(.034, .07, .014, shade(c, .9), .024, 1.592, .106, 1, -.25, .4, .006); b.tube([[[0, 1.47, -.15], .012, .012, one(1)], [[0, 1.56, -.15], .085, .02, one(1)], [[0, 1.66, -.135], .11, .04, H]], 10, () => shade(c, .86), true); }
  else if (hat === "beanie") { const c = L.cloth || "#c0503c"; short(1.93); lay(A => 1.925 - .03 * smooth((A - .8) / 1), top, (a, t) => t < .16 ? .031 : .024 + .02 * smooth(t * 1.3), (i, a) => i < 2 ? (Math.floor(a * 6) % 2 ? shade(c, .8) : shade(c, .9)) : c, { rows: 8 }); if (!crowd) b.ball(.03, shade(c, 1.12), 0, 2.09, -.02, 2, 1, .9, 1, 0, 0, .009, 8); }
  else if (hat === "cap") { /* the flat cap */ short(1.955); const c = L.capc || "#6b6055", d = shade(c, .86); b.tube([[[0, 1.925, -.016], .147, .163, H], [[0, 1.95, -.014], .156, .172, H], [[0, 1.978, -.002], .172, .192, H], [[0, 2.008, .006], .168, .192, H], [[0, 2.034, .006], .14, .166, H], [[0, 2.052, 0], .09, .112, H], [[0, 2.06, -.004], .03, .04, H]], crowd ? 10 : 20, (i, a) => i === 0 ? shade(c, .72) : Math.floor(a / 6.2832 * 8) % 2 ? c : d, true); b.grid(2, 10, (i, a) => { const k = [0, .7, 1][i]; return [sin(a) * (.142 + .012 * k), 1.945 - .024 * k - .02 * k * (1 - cos(a)), .0 + cos(a) * (.148 + .064 * k)]; }, () => H, () => shade(c, .7), { a0: -1.05, a1: 1.05, line: .008 }); b.grid(2, 10, (i, a) => { const k = [0, .7, 1][i]; return [sin(a) * (.142 + .012 * k), 1.938 - .024 * k - .02 * k * (1 - cos(a)), .0 + cos(a) * (.148 + .064 * k)]; }, () => H, () => shade(c, .45), { a0: -1.05, a1: 1.05, line: 0, back: 1 }); }
  else if (hat === "straw") { /* a worn field hat: low crown pinched in front, brim lifted gently in front so sunlight reaches the face */
    short(1.95); const s1 = "#e2c993", s2 = "#d5b980", N = crowd ? 12 : 26, wob = (a, k) => 1 + k * (.03 * sin(a * 2 + .6) + .018 * sin(a * 5 + 1)), RIM = [.156, .2, .25, .3, .332], brim = d => (i, a) => { const k = i / 4, r = RIM[i] * wob(a, k); return [sin(a) * r, 1.958 - d - .006 * k + k * k * (.048 * sin(a) ** 2 - .022 * cos(a) ** 2 + .022 * cos(a)), -.014 + cos(a) * (r * 1.02 + .014)]; };
    b.grid(4, N, (i, a) => brim(0)(4 - i, a), () => H, i => i === 0 ? "#b8965f" : i % 2 ? s1 : s2, { line: .007 }); b.grid(4, N, brim(.006), () => H, () => "#8d7046", { line: 0 });
    const pin = k => a => 1 - k * (.3 * bump(Math.abs(wrap(a)) - .62, .4) + .05 * cos(a) ** 2); b.tube([[[0, 1.942, -.012], .157, .177, H], [[0, 1.95, -.012], .161, .181, H], [[0, 1.98, -.012], .158, .178, H], [[0, 2.015, -.014], .15, .17, H, pin(.35)], [[0, 2.05, -.016], .14, .16, H, pin(.8)], [[0, 2.072, -.018], .118, .14, H, pin(1)], [[0, 2.078, -.02], .07, .1, H, pin(1)], [[0, 2.07, -.022], .002, .03, H]], N, (i, a, j) => i < 2 ? "#4f3826" : (i + (crowd ? 0 : j % 2)) % 2 ? s1 : s2, false); }
  return b.geo(false);
}
const made = new Map();
export function person(name, small = 1, crowd = false) {
  const id = name + crowd, L = looks(name); if (!made.has(id)) made.set(id, build(L, crowd)); const [g] = made.get(id), o = new T.Group(), bones = BIND.map(q => { const x = new T.Bone(); x.position.set(...q); return x; }), sk = new T.Skeleton(bones), body = new T.SkinnedMesh(g, cloth); o.add(...bones); for (const x of bones) x.updateMatrixWorld(); sk.calculateInverses();
  body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.1, 0), 1.9); o.add(body); body.castShadow = body.receiveShadow = true; o.scale.setScalar(small); o.userData = { bones, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; head(o, L); pose(o, stand(0, o)); return o;
}

/* children have a bigger head for their size */
const head = (o, L) => { const k = o.userData.head = L.kid ? 1.17 : 1; o.userData.bones[2].scale.setScalar(k); };

/* what you wear, chosen in front of the mirror: each part has a few kinds, numbered from 0 */
export const WEAR = { hat: ["straw", "cap", "beanie", "scarf", "hair", "long", "bun", "bald"], shirt: ["#ae462c", "#476a8c", "#66804f", "#cfa147", "#e0d6c0", "#7f5a74", "#2e2d31", "#bd7443"], cut: 5, pant: PANT.length, hair: HAIR.length, skin: SKIN.length, face: 3 };
export function dress(o, w) {
  const L = LOOKS.You = { sad: w.sad || 0, kid: w.kid || 0, skin: w.skin || 0, shirt: WEAR.shirt[w.shirt || 0], pant: [1, 0, 2, 3, 4][w.pant || 0], hat: WEAR.hat[w.hat || 0], hair: w.hair || 0, plaid: (w.cut || 0) % 4 === 0 ? 1 : 0, roll: 1, tall: 1, vest: !w.cut ? "#3f5c7c" : w.cut === 2 ? "#4b443c" : 0, wool: w.cut ? 0 : "#e6dabb", bib: w.cut === 3 ? "#3f5f86" : 0, beard: w.face === 1 ? 1 : 0, tache: w.face === 2 ? 1 : 0, cloth: WEAR.shirt[((w.shirt || 0) + 3) % 8] }; if (w.hat < 2 || w.hat > 3) L.cloth = 0;
  made.delete("Youfalse"); const g = build(L, false); made.set("Youfalse", g); if (o) { const m = o.children.find(m => m.isSkinnedMesh); m.geometry.dispose(); m.geometry = g[0]; head(o, L); }
}

/* ---- from a pose to the bones ---- */
/* a pose: [hip x y z, lean, side, twist, chest lean, chest twist, head nod, head turn, left hand xyz, right hand xyz, left foot xyz pitch, right foot xyz pitch, elbows out] */
const P0 = [0, .93, 0, 0, 0, 0, .03, 0, 0, 0, -.265, .91, .06, .265, .91, .06, -.11, .1, .02, 0, .11, .1, -.02, 0, .20];
const E = new T.Euler(), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new T.Matrix4(), QH = new T.Quaternion(), QC = new T.Quaternion(), QF = new T.Quaternion();
/* singularity-safe bone aiming: never flips 180 degrees when limb aligns with pole */
const aim = (bone, from, to, pole) => {
  bone.position.copy(from); Y.copy(from).sub(to); if (Y.lengthSq() < 1e-8) Y.set(0, 1, 0); else Y.normalize();
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y));
  if (Z.lengthSq() < 1e-4) { Z.set(Math.abs(Y.z) < .8 ? 0 : 1, 0, Math.abs(Y.z) < .8 ? 1 : 0).addScaledVector(Y, -Y.dot(Z)); }
  Z.normalize(); X.copy(Y).cross(Z); M.makeBasis(X, Y, Z); bone.quaternion.setFromRotationMatrix(M);
};
/* soft-IK two-bone solver: gently cushions near full extension so knees and elbows never snap or pop */
export function limb(b1, b2, from, to, l1, l2, pole, face = 1) {
  const d = C.copy(to).sub(from), maxL = l1 + l2, softStart = maxL * .94, raw = d.length();
  let l = raw < .05 ? .05 : raw;
  if (l > softStart) { const ex = (l - softStart) / (maxL * .06); l = softStart + maxL * .054 * (ex / (1 + ex)); }
  if (raw > 1e-6) d.multiplyScalar(1 / raw); else d.set(0, -1, 0);
  const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const k = A.copy(pole).addScaledVector(d, -pole.dot(d));
  if (k.lengthSq() < 1e-4) k.set(0, 0, face).addScaledVector(d, -d.z * face);
  k.normalize();
  const end = B.copy(from).addScaledVector(d, l), mid = from.clone().addScaledVector(d, a).addScaledVector(k, h), pl = k.clone().multiplyScalar(face), e2 = end.clone(), f = from.clone();
  aim(b1, f, mid, pl); aim(b2, mid, e2, pl); return e2;
}
const TB = V(0, 0, 0);
export function pose(o, p, k = 1) {
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones;
  /* smooth per-channel blending: feet track crisply while walking so boots never slide, while torso, head and arms blend smoothly with zero snap! */
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * 1.15), kFoot = Math.max(kBody, u.live * u.live * .92);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : kBody);
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .04, q[2]); b[0].quaternion.copy(QH); const base = V(q[0], q[1] + .04, q[2]), chest = V(0, .22, 0).applyQuaternion(QH).add(base); QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .3, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC); b[2].position.copy(V(0, .42, 0).applyQuaternion(QC).add(chest)); b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  /* the lids go with the head and close for a moment now and then */
  const now = typeof performance === "undefined" ? 0 : performance.now() / 1000, bl = (now + u.ph * 3.1) % (3.1 + u.ph * .3), shut = u.nap ? 1 : bl < .16 ? sin(bl / .16 * 3.1416) : 0, on = (i, x, y, z) => { b[i].position.set(x, y - 1.62, z).applyQuaternion(b[2].quaternion).multiplyScalar(b[2].scale.x).add(b[2].position); b[i].scale.copy(b[2].scale); b[i].quaternion.copy(b[2].quaternion); };
  on(13, 0, EYE[1], EYE[2]); b[13].quaternion.multiply(QH.setFromEuler(E.set(shut * 1.05, 0, 0)));
  /* the jaw: syllables of uneven length while somebody speaks (u.say, 0 to 1), a slack mouth asleep. The eyes dart about, and rest on you while you talk */
  const say = u.say || 0, syl = say && Math.max(0, sin(now * 17 + u.ph) * .6 + sin(now * 11.3 + u.ph * 2) * .55) * (sin(now * 2.1 + u.ph) > -.75 ? 1 : 0), open = u.nap ? .05 : say * (.02 + .13 * syl); u.jaw = (u.jaw || 0) + (open - (u.jaw || 0)) * .45; on(16, ...JAW); b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));
  const g = Math.floor(now * .8 + u.ph), rest = say || g % 3 === 0 ? 0 : 1, ex = rest * sin(g * 7.3) * .0075, ey = rest * sin(g * 4.1) * .003; u.ex = (u.ex || 0) + (ex - (u.ex || 0)) * .4; u.ey = (u.ey || 0) + (ey - (u.ey || 0)) * .4; on(17, u.ex, EYE[1] + u.ey, EYE[2] - Math.abs(u.ex) * .12);
  QH.copy(b[0].quaternion);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = V(sg * .235, .32, 0).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]);
    /* anatomical elbow pole: drops downward & outward as hands lift overhead so arms never twist like broken chicken wings! */
    const raise = smooth((to.y - sh.y + .22) / .55), reach = smooth((to.z - sh.z - .18) / .35);
    const pl = V(sg * (q[24] + .32 * raise + .18 * reach), lerp(-.35, -1.05, raise), lerp(-1, -.28, raise)).applyQuaternion(QC);
    u.hands[s].copy(limb(b[3 + s * 2], b[4 + s * 2], sh, to, UP_ARM, FORE, pl, -1));
    const hp = V(sg * .105, -.04, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4], q[18 + s * 4]), kn = V(sg * (p.knees || .10), 0, 1).applyQuaternion(QH), e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn);
    /* a planted foot does not turn with the hips. When the heel comes up, the toes stay flat on the ground */
    const t = q[19 + s * 4], F = b[9 + s * 3], N = b[14 + s], yaw = sg * .085 + q[5] * .5 * (1 - u.live); F.position.copy(e); F.quaternion.setFromEuler(E.set(t, yaw, 0, "YXZ")); TB.set(0, -.07, TOE).applyQuaternion(F.quaternion).add(e); const near = 1 - smooth((TB.y - (p.grade || 0) * TB.z - .035) / .1), turn = t > 0 ? -Math.min(1.05, t) * (.25 + .75 * near) : 0; N.position.copy(TB); N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
  }
}

/* ---- poses ---- */
/* natural relaxed contrapposto standing with subtle multi-frequency breathing & organic weight shift */
export function stand(t, o, look = 1) {
  const p = P0.slice(), i = o.userData.ph, w = sin(t * .42 + i) * .7 + sin(t * .21 + i * 1.7) * .3, br = sin(t * 1.65 + i);
  p[0] = .012 + w * .022; p[1] = .926 + br * .005; p[4] = .015 + w * .022; p[5] = -.04 + w * .03;
  p[6] = .035 + br * .011 + (o.userData.old ? .14 : 0); p[7] = .03 - w * .025;
  p[9] = look * .52 * smooth(sin(t * .31 + i * 2) * 1.5) - look * .24; p[8] = .04 * sin(t * .47 + i);
  p[10] = -.258 + p[0] * .6; p[13] = .258 + p[0] * .6; p[11] = .908 + br * .007; p[14] = .912 + br * .007; p[12] = .065 - w * .012; p[15] = .072 + w * .012;
  p[16] = -.112; p[18] = .03; p[20] = .112; p[22] = -.03; p[24] = .18; return p;
}
/* dynamic jump pose: athletic knee drive on takeoff (vy > 0), reaching down for landing on descent (vy < 0) */
export function jump(o, vy = 0) {
  const p = P0.slice(), up = clamp(vy / 5.5, -1, 1), rise = smooth((up + .2) / 1.2);
  p[1] = .93 + .03 * rise; p[3] = lerp(.14, -.06, rise); p[6] = lerp(.12, .02, rise); p[8] = lerp(.16, -.12, rise);
  p[10] = -.34 - .06 * rise; p[13] = .34 + .06 * rise; p[11] = p[14] = lerp(1.06, 1.24, rise); p[12] = lerp(.12, .24, rise); p[15] = lerp(.18, .08, rise);
  p[16] = -.12; p[17] = lerp(.20, .38, rise); p[18] = lerp(.16, .24, rise); p[19] = lerp(.18, -.22, rise);
  p[20] = .12; p[21] = lerp(.16, .22, rise); p[22] = lerp(-.08, -.26, rise); p[23] = lerp(.28, .55, rise); p[24] = .42; return p;
}
/* ---- walking and running ---- */
/* speed, the part of a cycle a foot is on the ground, the length of one step. Few and long steps: two and a half a second when walking, four in a sprint */
const GAIT = [[0, .68, .3], [.6, .66, .42], [1.3, .61, .63], [1.8, .585, .76], [2.3, .562, .86], [2.8, .545, .95], [3.4, .43, 1.09], [4, .37, 1.25], [5.5, .3, 1.6], [9.4, .215, 2.25], [14, .2, 2.9]];
const gait = v => { let i = 1; while (i < GAIT.length - 1 && v > GAIT[i][0]) i++; const a = GAIT[i - 1], b = GAIT[i], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [smooth((v - 2.6) / 1.7), lerp(a[1], b[1], k), lerp(a[2], b[2], k), clamp((v - 4) / 5.4, 0, 1)]; };
/* cycles in a second */
export const paces = v => v / (2 * gait(v)[2]);
/* how far in front of the body a foot comes down */
export const landing = v => { const [run, D, L] = gait(v); return 2 * L * D * lerp(.42, .38, run); };
/* one foot during the time it carries you: heel first, then flat, then over the ball. The part that touches the ground moves back at exactly the speed of the ground */
const HEEL = .07, BALL = TOE, ANK = .1;
function planted(k, S, front, strike, off, run) {
  const g = front - S * k, land = run ? .22 : .17, lift = lerp(.5, .42, run); if (k < land) { const f = -strike * Math.pow(1 - k / land, 1.4); return [g - HEEL + ANK * sin(f) + HEEL * cos(f), ANK * cos(f) - HEEL * sin(f), f]; }
  const e = clamp((k - lift) / (1 - lift), 0, 1), f = off * (.35 * e * e + .65 * e * e * e); return [g + BALL + ANK * sin(f) - BALL * cos(f), ANK * cos(f) + BALL * sin(f), f];
}
const herm = (a, b, m, w, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b + (t3 - t2) * w; };
/* and during the time it swings through: it leaves and lands at the speed it had on the ground, so nothing jerks */
function swung(k, D, S, front, strike, off, run, fast) {
  const a = planted(1, S, front, strike, off, run), a0 = planted(.98, S, front, strike, off, run), c = planted(0, S, front, strike, off, run), c1 = planted(.02, S, front, strike, off, run), r = (1 - D) / D / .02, m = i => (a[i] - a0[i]) * r, w = i => (c1[i] - c[i]) * r;
  const up = lerp(.075, lerp(.22, .34, fast), run), arc = sin(3.14159 * Math.pow(k, lerp(.52, .76, run))), y = herm(a[1], c[1], Math.min(.35, m(1)), Math.max(-.3, w(1)), k) + up * arc * arc, z = herm(a[0], c[0], clamp(m(0), -.6, .4), clamp(w(0), -.9, 0) * lerp(.5, 1, run), k) - run * .06 * arc;
  const mk = .5, mid = lerp(-.03, .32, run), f = k < mk ? herm(a[2], mid, Math.min(.5, m(2) * mk), -.35 * run - .25, k / mk) : herm(mid, c[2], -.35 * run - .25, 0, (k - mk) / (1 - mk)); return [z, y, f];
}
/* where a shoulder is in a pose, to hang an arm from */
const shoulder = (p, sg) => { QH.setFromEuler(E.set(p[3], p[5], p[4], "YXZ")); QC.setFromEuler(E.set(p[3] + p[6], p[5] + p[7], p[4] * .3, "YXZ")); const c = V(0, .22, 0).applyQuaternion(QH); return V(sg * .235, .32, 0).applyQuaternion(QC).add(c).add(V(p[0], p[1] + .04, p[2])); };
/* grade: how much the ground rises for every metre ahead */
export function walk(o, v = 2, grade = o.userData.grade || 0) {
  const u = o.userData, p = P0.slice(), f = u.step % 1, [run, D, L, fast] = gait(v), S = 2 * L * D, calm = smooth(v / 1.7), W = (n, b) => cos(n * 6.28319 * (f - b)), old = u.old;
  const front = S * lerp(.42, .38, run), strike = lerp(.34 * calm, .12, run), off = lerp(.96 * calm, 1.08, run), sides = [];
  for (const s of [0, 1]) { const a = (f + s * .5) % 1, i = 16 + s * 4, [z, y, r] = a < D ? planted(a / D, S, front, strike, off, run) : swung((a - D) / (1 - D), D, S, front, strike, off, run, fast); p[i] = (s ? 1 : -1) * lerp(.088, .062, run); p[i + 2] = z * (0.2 + 0.8 * calm); p[i + 1] = lerp(.1, y + grade * z, 0.25 + 0.75 * calm); p[i + 3] = r * calm - Math.atan(grade) * (a < D ? 1 : .5); sides.push([a, p[i + 2], p[i + 1]]); }
  /* walking: graceful rise over standing leg. Running: upright athletic spring (no squatting crab posture!) */
  const mid = D * .5; p[1] = lerp(lerp(.928, .916, calm) + lerp(.004, .022, calm) * W(2, mid + .005), lerp(.908, .898, fast) - lerp(.032, .042, fast) * W(2, mid + .01), run) - old * .012;
  /* hips: natural lateral shift & pelvic rotation countered smoothly by the shoulders */
  p[0] = -lerp(.026 * calm, .014, run) * W(1, mid); p[4] = lerp(.045 * calm, .042, run) * W(1, mid - .06); p[5] = lerp(.11 * calm, .18, run) * W(1, .02); p[7] = -p[5] - lerp(.11 * calm, .22, run) * W(1, .04);
  p[3] = lerp(.02 + .025 * calm, lerp(.11, .21, fast), run) + clamp(grade, -.5, .5) * .22; p[6] = .025 + .014 * W(2, .06) + run * .035 + old * .15; p[2] = 0; p[8] = -(p[3] + p[6]) * .42 - .008 * W(2, .1); p[9] = -(p[5] + p[7] * .62);
  /* soft roof so legs never hyper-extend */
  let roof = 9; for (const [a, z, y] of sides) if (a < D || a > .93) { const d = z - p[2]; roof = Math.min(roof, y + Math.sqrt(Math.max(.2, .705 - d * d))); } if (p[1] > roof - .010) { const e = p[1] - roof + .010; p[1] -= (e > .024 ? e - .012 : e * e / .048) * (1 - run * .78); }
  /* natural athletic arm swing: progressive smooth elbow bend from walk to sprint (no stiff T-rex snap!) */
  for (const s of [0, 1]) { const sg = s ? 1 : -1, ph = s ? 0 : .5, c = W(1, ph + .03), d = W(1, ph + .075), al = lerp(-.03 + .34 * calm * c, lerp(-.32, -.48, fast) + lerp(.56, .80, fast) * c, run), el = lerp(.16 + .20 * calm * (.5 + .5 * d), lerp(1.05, 1.38, fast) + .28 * d, run), h = shoulder(p, sg), a2 = al + el, i = 10 + s * 3; p[i] = h.x + sg * lerp(.026, .042, run) - sg * run * (.03 + .05 * Math.max(0, d)); p[i + 1] = h.y - UP_ARM * cos(al) - FORE * cos(a2); p[i + 2] = h.z + UP_ARM * sin(al) + FORE * sin(a2); }
  p[24] = lerp(.20, .14, run); p.live = 1; p.grade = grade; return p;
}
/* on a wall: hands and feet are on their stones [x, y, z] seen from the body, the hips swing to the side that carries, knees and elbows point outwards */
export function scale(at, sway = 0, lean = 0) { const p = P0.slice(); p[0] = sway * .07; p[1] = .9 + .015 * Math.abs(sway); p[2] = -.05; p[3] = .1 + lean; p[4] = -sway * .06; p[6] = -.03; p[7] = sway * .1; p[8] = -.28 - lean * .45; p[9] = sway * .15; at.forEach((q, i) => { const n = [10, 13, 16, 20][i]; p[n] = q[0]; p[n + 1] = q[1]; p[n + 2] = q[2]; }); p[19] = p[23] = .2; p[24] = .85; p.knees = 1.15; p.live = 1; return p; }
/* both hands on a stick that starts at b and points along d: hands at a and c along it */
const clamp01 = x => Math.max(0, Math.min(1, x));
export const grip = (p, b, d, a, c) => { for (const [i, k] of [[13, a], [10, c]]) { p[i] = b.x + d.x * k; p[i + 1] = b.y + d.y * k; p[i + 2] = b.z + d.z * k; } return p; };
/* beating, k runs from 0 to 1 in one blow: clean athletic two-handed overhead swing with both arms forward (no twisted elbows or hat-clipping head crank!) */
export function beat(o, t, k, feet) {
  const p = feet || stand(t, o, 0), late = d => k < .52 + d ? smooth((k - d) / .5) : 1 - Math.pow(clamp01((k - .62 - d) / .13), 1.7), hip = late(-.045), up = late(.01), arm = late(.03), q = Math.max(0, k - .78), hit = q > 0 ? Math.exp(-q * 17) * sin(q * 62) * (1 - smooth(q / .22)) : 0, low = 1 - up;
  const b = V(lerp(.20, .14, up), lerp(1.02, 1.14, up) + hit * .02, lerp(.32, .22, up)), d = V(lerp(-.14, -.04, arm), 1, lerp(.55, .20, arm) - hit * .07).normalize(); grip(p, b, d, .06, .46);
  p[2] = lerp(.065, -.070, hip); p[1] -= .038 * (1 - hip) + .014 * hit; p[0] = lerp(-.028, .032, hip); p[5] = lerp(.18, -.22, hip); p[3] = lerp(.11, -.08, up); p[6] = lerp(.11, -.12, up) + hit * .03; p[7] = lerp(.10, -.22, up); p[8] = -.34 + .08 * low + hit * .04; p[9] = lerp(-.16, .18, hip); p[24] = .55;
  if (!feet) { p[16] = -.15; p[18] = .22; p[20] = .18; p[22] = -.24; p[21] = lerp(.16, .1, hip); p[23] = lerp(.55, .05, hip); p[19] = lerp(0, -.12, hip); } return { p, b, d };
}
/* the hoe comes up over the shoulder and down into the roots */
export function chop(o, t, k) { const p = stand(t, o, 0), up = k < .55 ? smooth(k / .5) : 1 - Math.pow(clamp01((k - .58) / .16), 1.8), a = lerp(-.62, 1.85, up), b = V(.05, lerp(.88, 1.32, up), lerp(.36, .32, up)), d = V(0, sin(a), cos(a)); grip(p, b, d, .06, .46); p[10] = -.06; p[13] = .09; p[1] -= .11 * (1 - up); p[2] = lerp(-.09, -.03, up); p[3] = lerp(.48, -.06, up); p[6] = lerp(.28, -.05, up); p[8] = lerp(-.10, .08, up); p[9] = 0; p[16] = -.17; p[18] = -.16; p[20] = .17; p[22] = .24; p[24] = .65; return { p, b, d }; }
/* the shaker: legs apart, the machine at the hip, everything trembles */
export function shaker(o, t, on, feet) { const p = feet || stand(t, o, 0), j = on ? .012 : 0, b = V(.24 + sin(t * 71) * j, .98 + sin(t * 83) * j, .14), d = V(-.1, 1, .45).normalize(); grip(p, b, d, .08, .54); p[1] -= .045; p[3] = .03; p[6] = -.04 + sin(t * 77) * j * .8; p[8] = -.38; if (!feet) { p[16] = -.2; p[18] = .2; p[20] = .2; p[22] = -.16; } p[24] = .65; return { p, b, d }; }
/* bent over, pushing the rolled net along */
export function push(o, v) { const p = walk(o, v); p[1] = .83; p[3] = .72; p[6] = .35; p[8] = -.35; p[2] = -.12; for (const i of [10, 13]) { p[i] = i === 10 ? -.24 : .24; p[i + 1] = .38; p[i + 2] = .66; } return p; }
/* holding up the side of a net, k: 0 down at the ground, 1 at the chest; v: walking it along. tip: raising it further, so that everything runs out */
export function lift(o, t, k, v = 0, tip = 0) { const go = v > .3, p = go ? walk(o, v) : stand(t, o, 0), y = p[1]; if (go) { p[1] = y - .05; p[3] += .1; } else { p[1] = lerp(.66, .88, k); p[2] = lerp(-.16, -.05, k); p[3] = lerp(.78, .16, k); p[16] = -.17; p[18] = .26; p[20] = .18; p[22] = -.24; p[21] = .12; p[24] = .5; } p[6] = lerp(.3, .12, k) - .12 * tip; p[8] = lerp(-.1, .16, k) + .1 * tip; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .19; p[i + 1] = lerp(.2, 1.12 + (go ? (y - .92) * .8 : 0), k) + .16 * tip; p[i + 2] = lerp(.58, .46, k) + .1 * tip; } return p; }
/* throwing the net out: k from 0 to 1 is the swing (down and back with the bundle, then up and forward), after that the arms follow and come down */
export function cast(o, t, k) { const p = stand(t, o, 0), w = smooth(k / .55) * (1 - smooth((k - .6) / .4)), up = smooth((k - .62) / .42) * (1 - smooth((k - 1.35) / .9)), end = smooth((k - 1.35) / .9); p[1] = .92 - .12 * w + .02 * up; p[2] = -.1 * w + .1 * up; p[3] = .22 * w + .06 * up; p[5] = -.35 * w; p[6] = .16 * w - .12 * up; p[7] = -.45 * w; p[8] = -.12 * up + .1 * end; p[16] = -.17; p[18] = .26; p[20] = .18; p[22] = -.24; p[23] = .5 * up; p[21] = .1 + .06 * up; p[24] = .5; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, x = s * .15, y = 1.02, z = .34; p[i] = lerp(lerp(x, x + .24, w), s * .5, up); p[i + 1] = lerp(lerp(y, .72, w), 1.6, up); p[i + 2] = lerp(lerp(z, .12, w), .62, up); if (end) { p[i] = lerp(p[i], s * .26, end); p[i + 1] = lerp(p[i + 1], .91, end); p[i + 2] = lerp(p[i + 2], .06, end); } } return p; }
/* stooping to pull a corner straight, k is the tug from 0 to 1 */
export function tug(o, t, k) { const p = stand(t, o, 0); p[1] = .68; p[2] = -.14 - .06 * k; p[3] = .72 - .2 * k; p[6] = .3; p[8] = -.2; p[16] = -.16; p[18] = .2; p[20] = .17; p[22] = -.22; p[23] = .25; p[24] = .5; for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * .16; p[i + 1] = .22 + .34 * k; p[i + 2] = .56 - .14 * k; } return p; }
/* on one knee next to the net: both hands go into the olives, lift a heap of them, and let them run into a bucket. f runs from 0 to 1 in one go */
export function fill(o, t, f, far) { const p = stand(t, o, 0), down = smooth(1 - Math.abs(f - .12) / .12), lift = smooth((f - .2) / .26) * (1 - smooth((f - .76) / .2)), pour = smooth((f - .5) / .1) * (1 - smooth((f - .72) / .08)); p[1] = .52; p[2] = -.1; p[3] = lerp(.5 + .1 * down, .2, lift); p[5] = lerp(0, .3, lift); p[6] = lerp(.32, .12, lift); p[7] = lerp(0, far ? .75 : .5, lift); p[8] = .12; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; const x = lerp(0, far ? .6 : .56, lift), y = lerp(.13 - .05 * down, .66, lift), z = lerp(.68, far ? .02 : .44, lift); for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, g = .09 + .07 * pour + .08 * Math.max(0, 1 - f / .1); p[i] = x + s * g * (lift > .5 && far ? .6 : 1); p[i + 1] = y + .04 * pour; p[i + 2] = z + (lift > .5 ? s * -.05 : 0); } return { p, x, y, z, held: f > .16 && f < .66, pour: f > .52 && f < .72 }; }
/* bending down for a pair of buckets */
export function bend(o, k) { const p = stand(0, o, 0), b = smooth(1 - Math.abs(k - .5) * 2.1); p[1] = lerp(.93, .72, b); p[2] = -.12 * b; p[3] = .75 * b; p[6] = .04 + .3 * b; p[8] = -.28 * b; for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * .31; p[i + 1] = lerp(.91, .5, b); p[i + 2] = lerp(.06, .4, b); } return p; }
/* lifting a bucket in front of you and tipping it out */
export function tip(o, k) { const p = stand(0, o, 0), up = smooth(k / .24) * (1 - smooth((k - .84) / .16)), t = smooth((k - .26) / .3) * (1 - smooth((k - .8) / .08)), x = 0, y = lerp(.72, 1.12, up), z = lerp(.3, .56, up); p[3] = .1 * up + .1 * t; p[6] = .08 + .12 * t; p[8] = .22; p[1] -= .02 * up; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .24; p[i + 1] = y + (s < 0 ? -.1 : .02) + .06 * t; p[i + 2] = z - .1 + (s < 0 ? -.1 * t : 0); } p[18] = .16; p[22] = -.1; p[24] = .72; return { p, x, y, z, tilt: t * 2.05 }; }
/* a natural chat: relaxed weight shift, expressive conversational gestures with both hands softly engaged */
export function talk(o, t, mine) {
  const p = stand(t, o, 0), i = o.userData.ph, say = o.userData.say || (mine ? .35 : .8), w = smooth(sin(t * .85 + i) * 1.4 + .15) * (.45 + .55 * say), g = sin(t * 4.2 + i) * .045 * w, g2 = cos(t * 2.9 + i) * .035 * w;
  p[4] = .045; p[0] = .028; p[5] = -.08; p[7] = .09 + .04 * sin(t * 1.3 + i); p[6] += .02; p[8] = .055 * sin(t * 2.3 + i) - (mine ? .02 : 0); p[9] = .08 * sin(t * 1.05 + i);
  p[13] = lerp(.25, .22, w) + g2; p[14] = lerp(.93, 1.16, w) + g; p[15] = lerp(.08, .33, w) + g * .5;
  p[10] = lerp(-.25, -.20, w * .55) - g2 * .6; p[11] = lerp(.92, 1.07, w * .55) - g * .4; p[12] = lerp(.08, .24, w * .55); p[24] = .30; return p;
}
/* on one knee, scooping olives into the bucket */
export function scoop(o, t) { const p = stand(t, o, 0), f = (t * .8) % 1, k = f < .5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1); p[1] = .52; p[2] = -.1; p[3] = .45 - .12 * k; p[6] = .3 - .1 * k; p[8] = .1; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .11; p[i + 1] = lerp(.14, .52, k); p[i + 2] = lerp(.62, .52, k) + .04 * k; } p[7] = lerp(-.25, .3, k); p[10] += lerp(-.18, .22, k); p[13] += lerp(-.18, .22, k); return p; }
/* walking under a load: lower, wider, rolling from foot to foot, the shoulders kept still */
const laden = (o, v, w) => { const p = walk(o, v); p[1] -= .03 * w; p[0] *= 1 + .5 * w; p[4] *= 1 + .9 * w; p[5] *= 1 - .25 * w; p[7] *= 1 - .7 * w; p[16] -= .02 * w; p[20] += .02 * w; p[3] += .05 * w; return p; };
export function yoke(o, v) { const p = v > .2 ? laden(o, v, 1) : stand(o.userData.ph, o, 0); p[10] = -.52; p[13] = .52; p[11] = 1.5 + (p[1] - .93) - p[4] * .4; p[14] = 1.5 + (p[1] - .93) + p[4] * .4; p[12] = p[15] = .04; p[6] = .1; p[8] = -.12; p[24] = 1; return p; }
/* a bucket in each hand, or one: then you lean away from it and the free arm goes out for balance */
export function buckets(o, v, n = 2) { const go = v > .2, p = go ? laden(o, v, .8) : stand(o.userData.ph, o, 0), s = go ? sin(o.userData.step * 6.283) : 0, c = go ? cos(o.userData.step * 12.566) : 0, f = n === 1 ? p[10] : 0, g = p[11], h = p[12]; p[10] = -.33 + p[0]; p[13] = .33 + p[0]; p[11] = p[14] = .89 + (p[1] - .92) * .8 - .012 * c; p[12] = .03 + s * .075; p[15] = .03 - s * .075; p[6] = .12; if (n === 1) { p[4] += .1; p[13] = .35; p[10] = f - .15; p[11] = g + .1; p[12] = h * .8; } return p; }
/* a crate held in front with both hands, close to the belly, leaning back a little against the weight */
export function carryCrate(o, v) { const p = v > .2 ? laden(o, v, .5) : stand(o.userData.ph, o, 0), d = p[1] - .93; p[6] = -.03; p[8] = .1; p[10] = -.325 + p[0]; p[13] = .325 + p[0]; p[11] = p[14] = 1.03 + d; p[12] = p[15] = .37; p[24] = .9; return p; }
export function bike(o, a) { const p = P0.slice(); p[1] = .93; p[2] = -.22; p[3] = .3; p[6] = .22; p[8] = -.3; p[10] = -.27; p[13] = .27; p[11] = p[14] = 1.03; p[12] = p[15] = .4; for (const s of [0, 1]) { const w = a + s * 3.1416, i = 16 + s * 4; p[i] = s ? .1 : -.1; p[i + 1] = .4 + cos(w) * .15; p[i + 2] = sin(w) * .15; p[i + 3] = .25 + .2 * sin(w); } return p; }
export function sit(o, t, shake = 0) { const p = P0.slice(), j = sin(t * 31) * .008 * shake; p[1] = .52 + j; p[2] = -.1; p[3] = -.08; p[6] = .15; p[10] = -.18; p[13] = .18; p[11] = p[14] = .92 + j; p[12] = p[15] = .42; p[16] = -.19; p[20] = .19; p[17] = p[21] = .14; p[18] = p[22] = .42; p[9] = .3 * sin(t * .6); p[8] = -.05; return p; }
/* going to sleep: k runs from 0 (standing) over 1 (sitting down) to 2 (flat on the back). On the ground, or on a bed that is h high */
export function doze(o, t, k, h = 0) {
  const p = stand(t, o, 0), a = smooth(Math.min(1, k)), b = smooth(Math.max(0, k - 1)), br = sin(t * 1.5) * .014, mid = (i, s, l) => { p[i] = lerp(lerp(p[i], s, a), l, b); }, y = h || .1;
  mid(0, 0, 0); mid(1, y + .04, y + .03); mid(2, -.1, 0); mid(3, h ? .08 : -.22, -1.5); mid(4, 0, 0); mid(6, .16, -.03 + br); mid(8, h ? .12 : .05, .16); mid(9, 0, h ? .25 : .12);
  /* the hands: behind you when you let yourself down, then one on the belly and one under the head */
  mid(10, h ? -.34 : -.36, -.05); mid(11, y + (h ? .06 : .02), y + .22 + br * 2); mid(12, h ? -.06 : -.42, -.2); mid(13, h ? .34 : .36, h ? .34 : .13); mid(14, y + (h ? .06 : .02), y + (h ? .06 : .08)); mid(15, h ? -.06 : -.42, h ? -.2 : -.68); mid(24, .5, .9);
  for (const i of [16, 20]) { const s = i === 16 ? -1 : 1; mid(i, s * .14, s * .13); mid(i + 1, .08, y + (s > 0 && !h ? .02 : .05)); mid(i + 2, h ? .4 : .56, h ? .78 : s < 0 ? .62 : .84); mid(i + 3, 0, h ? -.8 : s < 0 ? -.3 : -1.25); }
  /* leaning forward on the way down and up again */ const l = sin(Math.min(1, k) * 3.1416); p[3] += .42 * l; p[2] -= .1 * l; return p;
}
/* astride a donkey */
export function mount(o, t, v) { const p = P0.slice(), g = clamp(v / 9, 0, 1), j = v ? sin(t * 9) : 0; p[1] = .52 - .008 * j; p[3] = .05 + .1 * g + .015 * j; p[6] = .07 - .02 * j; p[10] = -.1; p[13] = .1; p[11] = p[14] = .84; p[12] = p[15] = .42 + .012 * j; p[16] = -.38; p[20] = .38; p[17] = p[21] = -.06; p[18] = p[22] = .5; p[19] = p[23] = -.12; p[8] = -.06 - .08 * g; p[9] = v ? .08 * sin(t * .5) : .3 * sin(t * .5); p[24] = .5; return p; }
/* calling people over, serving, working at a machine, drinking, cheering on */
export function sell(o, t) { const p = stand(t, o), f = (t * .16 + o.userData.ph) % 1; if (f < .4) { p[10] = -.18; p[11] = 1.14; p[12] = .36; const w = smooth(f * 10) * (1 - smooth((f - .33) * 14)); p[13] = lerp(.3, .46, w); p[14] = lerp(.92, 1.92 + .05 * sin(t * 9), w); p[15] = lerp(.07, .16 + .1 * sin(t * 9), w); p[8] = -.1 * w; } else { const g = sin(t * 2.2) * .5 + .5; p[10] = lerp(-.26, .02, g); p[13] = lerp(.3, .14, g); p[11] = 1.16 + .1 * sin(t * 4.4); p[14] = 1.16 - .08 * sin(t * 4.4); p[12] = p[15] = .4; p[6] = .14; p[8] = .2; p[9] = .3 * sin(t * .8); } return p; }
export function toil(o, t) { const p = stand(t, o, 0), a = t * 2.6; p[10] = -.16; p[13] = .16; p[11] = 1.1 + .13 * sin(a); p[14] = 1.1 + .13 * sin(a + 3.14); p[12] = .4 + .1 * cos(a); p[15] = .4 + .1 * cos(a + 3.14); p[3] = .12; p[6] = .12; p[8] = .12; p[7] = .12 * sin(a); return p; }
export function drink(o, t) { const p = stand(t, o), f = (t * .11 + o.userData.ph) % 1, w = smooth(f * 9) * (1 - smooth((f - .24) * 11)); p[13] = lerp(.24, .05, w); p[14] = lerp(1.12, 1.72, w); p[15] = lerp(.34, .25, w); p[8] -= .28 * w; p[10] = -.27; p[11] = 1.02; p[12] = -.02; return p; }
export function cheer(o, t) { const p = stand(t, o, 0), c = Math.abs(sin(t * 6)); p[1] += .03 * c; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * (.04 + .16 * c); p[i + 1] = 1.42 + .06 * c; p[i + 2] = .38; } p[8] = -.08; return p; }
/* a phone in the right hand: at the ear, or in front of you to look at it */
export function ring(o, t, ear) { const p = stand(t, o, 0); if (ear) { p[13] = .15; p[14] = 1.6; p[15] = .1; p[7] = -.12; p[8] = .03 * sin(t * 1.7); } else { p[13] = .1; p[14] = 1.24; p[15] = .36; p[8] = .34; p[9] = 0; } return p; }
export function hold(o, t, v) { const p = v > .2 ? walk(o, v) : stand(t, o); p[13] = .36; p[14] = 1.18; p[15] = .16; return p; }
