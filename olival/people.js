/* Olival: the people. One skinned body each, with a face, clothes and shoes. A pose says where hands, feet, hips and head
   should be, and the elbows and knees follow. Poses flow into each other. */
import * as T from "./three.min.js?v=41";
import { cloth, ink } from "./models.js?v=41";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12) */
const BIND = [[0, .98, 0], [0, 1.2, 0], [0, 1.62, 0], [-.235, 1.52, 0], [-.255, 1.2, 0], [.235, 1.52, 0], [.255, 1.2, 0], [-.105, .94, 0], [-.11, .52, 0], [-.11, .1, 0], [.105, .94, 0], [.11, .52, 0], [.11, .1, 0]];
const UP_ARM = .32, FORE = .3, THIGH = .43, SHIN = .42;

/* ---- building a body out of rings ---- */
class Body {
  constructor() { this.p = []; this.c = []; this.si = []; this.sw = []; this.k = new T.Color(); this.w = []; this.line = .016; }
  v(p, col, w) { this.k.set(col); this.p.push(p[0], p[1], p[2]); this.c.push(this.k.r, this.k.g, this.k.b); this.w.push(this.line); const a = [w[0][0], (w[1] || w[0])[0], 0, 0], b = [w[0][1], w[1] ? w[1][1] : 0, 0, 0]; this.si.push(...a); this.sw.push(...b); }
  tri(a, b, c, col, w) { this.v(a, col, w); this.v(b, col, w); this.v(c, col, w); }
  /* rings: [centre, rx, rz, weights, bend(angle) adds to the radius]. paint(i, angle) gives the colour of the band above ring i */
  tube(rings, n, paint, cap = true, inside = false) {
    const m = rings.length; if ((rings[m - 1][0][1] < rings[0][0][1]) !== inside) { const old = paint; rings = rings.slice().reverse(); paint = (i, a) => old(m - 2 - i, a); }
    const at = (r, a) => { const e = r[4] ? r[4](a) : 1; return [r[0][0] + sin(a) * r[1] * e, r[0][1], r[0][2] + cos(a) * r[2] * e]; }, W = r => r[3];
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = j / n * 6.28318, b = (j + 1) / n * 6.28318, A = rings[i], B = rings[i + 1], col = paint(i, (a + b) / 2); if (!col) continue; this.v(at(A, a), col, W(A)); this.v(at(A, b), col, W(A)); this.v(at(B, b), col, W(B)); this.v(at(A, a), col, W(A)); this.v(at(B, b), col, W(B)); this.v(at(B, a), col, W(B)); }
    if (cap) for (const [r, f] of [[rings[0], 1], [rings[rings.length - 1], 0]]) for (let j = 0; j < n; j++) { const a = j / n * 6.28318, b = (j + 1) / n * 6.28318, col = paint(f ? 0 : rings.length - 2, (a + b) / 2); if (f) { this.v(at(r, b), col, W(r)); this.v(at(r, a), col, W(r)); } else { this.v(at(r, a), col, W(r)); this.v(at(r, b), col, W(r)); } this.v(r[0], col, W(r)); } return this;
  }
  shape(g, col, x, y, z, bone, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)), v = V(0, 0, 0); for (let i = 0; i < a.count; i++) { v.set(a.getX(i) * sx, a.getY(i) * sy, a.getZ(i) * sz).applyMatrix4(m); this.v([v.x + x, v.y + y, v.z + z], col, [[bone, 1]]); } return this; }
  ball(r, col, x, y, z, bone, sx, sy, sz, rx, rz) { return this.shape(new T.SphereGeometry(r, 8, 6), col, x, y, z, bone, sx, sy, sz, rx, rz); }
  box(w, h, d, col, x, y, z, bone, rx, rz) { return this.shape(new T.BoxGeometry(w, h, d), col, x, y, z, bone, 1, 1, 1, rx, rz); }
  geo() { const g = new T.BufferGeometry(), A = (n, a, s, U) => g.setAttribute(n, new T.BufferAttribute(U ? new Uint16Array(a) : new Float32Array(a), s)); A("position", this.p, 3); A("color", this.c, 3); A("skinIndex", this.si, 4, true); A("skinWeight", this.sw, 4); g.computeVertexNormals(); const a = g.attributes.normal, p = this.p, m = new Map(), key = i => Math.round(p[i * 3] * 900) + "," + Math.round(p[i * 3 + 1] * 900) + "," + Math.round(p[i * 3 + 2] * 900); for (let i = 0; i < a.count; i++) { const k = key(i), s = m.get(k) || [0, 0, 0]; s[0] += a.getX(i); s[1] += a.getY(i); s[2] += a.getZ(i); m.set(k, s); } const o = new Float32Array(p.length); for (let i = 0; i < a.count; i++) { const s = m.get(key(i)), l = Math.hypot(...s) || 1; a.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); for (let e = 0; e < 3; e++) o[i * 3 + e] = p[i * 3 + e] + s[e] / l * this.w[i]; }
    const h = new T.BufferGeometry(); h.setAttribute("position", new T.BufferAttribute(o, 3)); h.setAttribute("skinIndex", g.attributes.skinIndex); h.setAttribute("skinWeight", g.attributes.skinWeight); return [g, h]; }
}

/* ---- who looks like what ---- */
const SKIN = ["#e8b48c", "#d79a6e", "#c58557", "#f0c5a0", "#a86d45"], SHIRT = ["#c0503c", "#3f6d9a", "#e2b344", "#5e8a5a", "#8a5a86", "#d98148", "#d8d2c2", "#47808a"], PANT = ["#4a5a76", "#6b5644", "#3c4652", "#7f7058", "#53624c"], HAIR = ["#3a2a20", "#6b4a2c", "#d8b36a", "#a9a7a2", "#1f1a18", "#a4532c"];
const LOOKS = {
  "You": { skin: 0, shirt: "#c0503c", pant: 0, hat: "straw", hair: 0, plaid: 1, roll: 1 }, "Avô António": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, vest: "#4b443c", tache: 1, old: 1 }, "Avó Maria": { skin: 0, shirt: "#3b3d47", pant: 2, hat: "scarf", hair: 3, skirt: "#34343d", apron: "#d9cfc0", old: 1, cloth: "#8a3b3b" },
  "Padre Anselmo": { skin: 1, shirt: "#26262c", pant: 2, hair: 3, belly: .25 },
  "Senhor Albano": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, apron: "#6b5a44", tache: 1, belly: .3, roll: 1 }, "Dona Teresa": { skin: 0, shirt: "#5e8a5a", pant: 2, hat: "bun", hair: 0, skirt: "#3c4652" }, "Sónia Prates": { skin: 3, shirt: "#c9382b", pant: 2, hat: "long", hair: 4, roll: 1 }, "Senhor Vasconcelos": { skin: 0, shirt: "#f3ebdc", pant: 2, hat: "hair", hair: 3, vest: "#2f3f5a", beard: 1 }, "Dona Amélia": { skin: 1, shirt: "#8a5a86", pant: 2, hat: "bun", hair: 3, skirt: "#4a4152", cloth: "#d9a441" }, "Dr. Henrique": { skin: 0, shirt: "#f5efe0", pant: 2, hat: "hair", hair: 3, vest: "#263c52", tache: 1 }, "Zeca": { skin: 2, shirt: "#d8d2c2", pant: 0, hat: "cap", hair: 4, bib: "#3f5f86", tache: 1, roll: 1 },
  "Zé da Adega": { skin: 1, shirt: "#8a5a86", pant: 1, hat: "cap", hair: 3, belly: .3, tache: 1, nose: 1 }, "Tó Garrafão": { skin: 2, shirt: "#5e8a5a", pant: 1, hat: "bald", hair: 0, belly: .42, beard: 1, nose: 1 }, "Chico Tinto": { skin: 1, shirt: "#d98148", pant: 0, hat: "cap", hair: 3, vest: "#5a4a3a", nose: 1 },
  "Finn": { skin: 3, shirt: "#47808a", pant: 1, hat: "hair", hair: 2, beard: 1, shorts: 1, roll: 1 }, "Lena": { skin: 3, shirt: "#e2b344", pant: 0, hat: "long", hair: 2, roll: 1, bib: "#5b7596" }, "Jonas": { skin: 0, shirt: "#5e8a5a", pant: 3, hat: "beanie", hair: 1, beard: 1, cloth: "#c0503c" }, "Malte": { skin: 3, shirt: "#d98148", pant: 0, hat: "straw", hair: 2, shorts: 1, roll: 1 }, "Frieda": { skin: 3, shirt: "#c0503c", pant: 0, hat: "long", hair: 5, bib: "#4f7a5a", roll: 1 }, "Bikram Thapa": { skin: 2, shirt: "#3f6d9a", pant: 1, hat: "hair", hair: 4, vest: "#39506b" }
};
function looks(name) {
  if (LOOKS[name]) return LOOKS[name]; let s = 0; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; const r = k => (Math.floor(s / k) % 97) / 97, woman = /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]) || (/\d/.test(name) && s % 2);
  return { skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5, hair: (s >> 3) % 6, cloth: SHIRT[(s >> 4) % 8], hat: woman ? ["long", "scarf", "straw", "bun"][s % 4] : ["straw", "hair", "cap", "beanie", "hair"][s % 5], roll: r(7) > .4, plaid: r(11) > .7, vest: !woman && r(13) > .66 ? "#5a4f42" : 0, skirt: woman && r(17) > .5 ? PANT[(s >> 2) % 5] : 0, apron: woman && r(19) > .55 ? "#e4dccb" : 0, beard: !woman && r(23) > .6, tache: !woman && r(29) > .6, belly: r(31) > .75 ? .22 : 0, bib: r(37) > .8 ? "#55708f" : 0 };
}
const shade = (c, k) => "#" + new T.Color(c).multiplyScalar(k).getHexString();

function build(L, crowd) {
  const b = new Body(), skin = SKIN[L.skin], pant = PANT[L.pant], hair = HAIR[L.hair], shirt = L.shirt, dark = shade(shirt, .72), n = crowd ? 8 : 12, belly = L.belly || 0, F = a => cos(a);  /* 1 in front, -1 behind */
  /* trunk of the body: natural tapered shoulders, collar & brass belt buckle */
  const round = a => 1 + belly * Math.max(0, F(a)), hip = [[0, 1]], mid = [[0, .5], [1, .5]], ch = [[1, 1]];
  const rings = [[[0, .82, 0], .148, .112, hip], [[0, .9, 0], .192, .146, hip], [[0, 1, 0], .186, .142, hip, round], [[0, 1.038, 0], .188, .144, hip, round], [[0, 1.12, 0], .184, .14, mid, round], [[0, 1.24, 0], .202, .146, ch, round], [[0, 1.40, 0], .236, .152, ch], [[0, 1.505, -.004], .228, .138, ch], [[0, 1.565, -.008], .142, .106, ch], [[0, 1.6, -.004], .074, .074, ch], [[0, 1.7, .005], .068, .07, [[1, .4], [2, .6]]]];
  b.tube(rings, n, (i, a) => { const f = F(a), s = sin(a); if (i < 2) return L.apron && f > .45 ? L.apron : L.bib || pant; if (i === 2) return L.apron ? shade(L.apron, .86) : L.bib || "#3b2c20"; if (i >= 9) return skin; if (i === 8) return f > .52 ? skin : shirt; if (L.bib && ((i < 7 && f > .35 && Math.abs(s) < .8) || (i >= 5 && Math.abs(Math.abs(s) - .55) < .22))) return L.bib; if (L.apron && i < 6 && f > .5) return L.apron; if (L.vest && !(f > .86)) return L.vest; if (L.plaid && (i % 2 ^ (Math.floor(a / 6.2832 * n) % 2))) return dark; return shirt; });
  if (!crowd && !L.apron && !L.bib) b.line = .006, b.box(.065, .042, .024, "#d8b44c", 0, 1.018, .146 + belly * .14, 0), b.line = .016;
  if (!crowd && !L.cloth) b.line = .008, b.tube([[[0, 1.555, -.004], .112, .106, ch], [[0, 1.592, -.004], .092, .092, ch]], n, (i, a) => F(a) > .78 ? null : shade(shirt, .92), false), b.line = .016;
  if (L.cloth && !crowd) b.tube([[[0, 1.555, .005], .14, .125, ch], [[0, 1.6, .012], .105, .105, ch], [[0, 1.635, .008], .088, .09, ch]], n, () => L.cloth, false).box(.07, .09, .03, L.cloth, 0, 1.545, .128, 1, .2);
  /* arms with blended shoulder sockets, rolled sleeve cuffs and sculpted hands */
  for (const s of [-1, 1]) {
    const u = s < 0 ? 3 : 5, f = u + 1, x = s * .224, S0 = [[1, .55], [u, .45]], S1 = [[1, .22], [u, .78]], U = [[u, 1]], E = [[u, .5], [f, .5]], O = [[f, 1]];
    b.tube([[[x * .86, 1.535, -.004], .042, .046, S0], [[x * .96, 1.515, -.002], .062, .068, S1], [[x, 1.47, 0], .066, .072, U], [[x * 1.02, 1.38, 0], .062, .066, U], [[x * 1.05, 1.25, 0], .055, .058, E], [[x * 1.06, 1.18, 0], .056, .058, E], [[x * 1.08, 1.07, 0], .048, .051, O], [[x * 1.08, .96, 0], .038, .042, O], [[x * 1.08, .925, 0], .035, .04, O]], crowd ? 6 : 8, i => i >= (L.roll ? 5 : 7) ? skin : L.roll && i === 4 ? shade(shirt, .84) : L.vest && i < 2 ? L.vest : shirt);
    b.ball(.046, skin, x * 1.08, .885, .004, f, .8, 1.12, 1.02); if (!crowd) b.line = .006, b.ball(.019, skin, x * 1.08 - s * .034, .895, .034, f, .8, 1.65, .9).box(.052, .068, .046, skin, x * 1.08, .836, .008, f), b.line = .016;
  }
  /* legs and refined boots */
  for (const s of [-1, 1]) {
    const t = s < 0 ? 7 : 10, k = t + 1, e = t + 2, x = s * .102, A = [[0, .35], [t, .65]], B = [[t, 1]], K = [[t, .5], [k, .5]], C = [[k, 1]], bare = L.shorts || L.skirt, leg = L.bib || pant, boot = L.shorts ? "#7a5a3c" : "#3d3129"; b.tube([[[x * .95, .93, 0], .106, .122, A], [[x, .82, 0], .102, .112, B], [[x, .66, 0], .086, .092, B], [[x, .56, 0], .075, .081, K], [[x, .48, 0], .071, .078, K], [[x, .36, -.006], .07, .076, C], [[x, .24, 0], .058, .062, C], [[x, .16, 0], .054, .058, C]], crowd ? 6 : 8, i => bare && i >= (L.skirt ? 0 : 3) ? (L.skirt ? "#3a3337" : skin) : leg);
    b.tube([[[x, .235, 0], .064, .068, C], [[x, .13, 0], .061, .066, [[k, .5], [e, .5]]], [[x, .068, .018], .062, .088, [[e, 1]]]], crowd ? 6 : 8, () => boot); b.shape(new T.SphereGeometry(.07, 8, 6), boot, x, .056, .068, e, .9, .74, 1.65); b.box(.122, .026, .265, "#231c18", x, .013, .054, e);
  }
  if (L.skirt) { const w = (s, y) => a => 1; b.tube([[[0, 1.02, 0], .2, .155, hip], [[0, .85, 0], .245, .215, hip], [[0, .62, .01], .285, .265, [[0, .75], [8, .25]]], [[0, .36, .01], .31, .29, [[0, .75], [8, .25]]]], n + 2, (i, a) => L.apron && F(a) > .55 ? L.apron : i % 2 ? shade(L.skirt, .93) : L.skirt, false); b.tube([[[0, .36, .01], .3, .28, [[0, .75], [8, .25]]], [[0, .62, .01], .275, .255, [[0, .75], [8, .25]]]], n + 2, () => shade(L.skirt, .5), false, true); }
  /* the head: jaw, cheeks, skull */
  const H = [[2, 1]], q = .012, jaw = a => 1 + .13 * Math.max(0, F(a)); b.tube([[[0, 1.655, .035], .055, .06, H, jaw], [[0, 1.685, .03], .1, .105, H, jaw], [[0, 1.745, .018], .132, .138, H, jaw], [[0, 1.82, .006], .15, .155, H], [[0, 1.89, 0], .152, .16, H], [[0, 1.96, -.006], .132, .142, H], [[0, 2.01, -.01], .088, .096, H], [[0, 2.03, -.01], .03, .034, H]], n, (i, a) => L.beard && i < 3 && F(a) > -.25 && !(i === 2 && F(a) > .55) ? hair : i < 1 ? skin : skin);
  b.line = .006; b.ball(.03, L.nose ? "#c9705a" : shade(skin, .93), 0, 1.795, .168, 2, .8, 1.2, 1.05); for (const s of [-1, 1]) { b.ball(.032, skin, s * .152, 1.81, .0, 2, .45, 1.15, .8); if (!crowd) { b.ball(.024, "#fbf6ea", s * .055, 1.838, .137, 2, 1.05, 1, .5); b.ball(.0155, "#241a12", s * .054, 1.837, .148, 2, 1, 1.15, .6); b.ball(.024, "#df9682", s * .088, 1.788, .128, 2, 1.1, .65, .4); b.box(.052, .012, .014, L.old ? "#b9b5ac" : shade(hair, .8), s * .056, 1.878, .148, 2, 0, s * -.1); } else b.ball(.017, "#2b2017", s * .055, 1.838, .148, 2, 1, 1.2, .5); }
  if (!crowd) b.box(.055, .01, .012, "#8a4a3c", 0, 1.732, .155, 2); if (L.tache) b.box(.1, .024, .024, hair, 0, 1.757, .158, 2).box(.03, .035, .02, hair, -.052, 1.747, .147, 2).box(.03, .035, .02, hair, .052, 1.747, .147, 2);
  b.line = .013; /* hair and hats */
  const crownOf = (g, c, low, back) => b.tube([[[0, low, -.02], .158 * g, .162 * g, H], [[0, 1.9, -.008], .162 * g, .17 * g, H], [[0, 1.975, -.012], .14 * g, .15 * g, H], [[0, 2.03, -.014], .09 * g, .1 * g, H], [[0, 2.05, -.014], .02, .02, H]], n, () => c, false); const fringe = (c, down) => { for (let i = 0; i < 9; i++) { const a = 1.25 + i * .473; b.ball(.052, c, sin(a) * .135, 1.87 - down * .5, cos(a) * .142, 2, 1, 1.2 + down * 6, 1); } };
  if (L.hat !== "bald") fringe(hair, L.hat === "long" ? .06 : .012); if (L.hat === "bald") fringe(hair, 0);
  if (L.hat === "straw") b.tube([[[0, 1.925, -.005], .335, .345, H, a => 1 + .03 * sin(a * 3)], [[0, 1.952, -.005], .165, .175, H], [[0, 1.985, -.008], .163, .172, H], [[0, 2.06, -.01], .15, .158, H], [[0, 2.085, -.01], .1, .1, H], [[0, 2.08, -.01], .01, .01, H]], n + 4, (i, a) => i === 1 ? "#8f3b2a" : i % 2 ? "#e6cc82" : "#dcbf72", false).tube([[[0, 1.925, -.005], .335, .345, H, a => 1 + .03 * sin(a * 3)], [[0, 1.93, -.005], .15, .16, H]], n + 4, () => "#b89a56", false, true);
  else if (L.hat === "cap") b.tube([[[0, 1.9, 0], .165, .172, H], [[0, 1.94, .004], .19, .2, H], [[0, 1.99, .006], .18, .195, H], [[0, 2.045, .002], .11, .12, H], [[0, 2.06, 0], .01, .01, H]], n, (i, a) => i % 2 ? "#6b6055" : "#5f554b", false).ball(.1, "#4d443c", 0, 1.915, .165, 2, 1.25, .2, .8, .15);
  else if (L.hat === "beanie") crownOf(1.05, L.cloth || "#c0503c", 1.885); else if (L.hat === "scarf") { crownOf(1.07, L.cloth || "#8a3b3b", 1.885); b.tube([[[0, 1.66, -.03], .115, .125, H], [[0, 1.78, -.02], .165, .17, H], [[0, 1.9, -.012], .172, .18, H]], n * 2, (i, a) => F(a) > .3 ? null : L.cloth || "#8a3b3b", false).box(.07, .05, .04, L.cloth || "#8a3b3b", 0, 1.655, .1, 2).box(.2, .16, .03, shade(L.cloth || "#8a3b3b", .85), 0, 1.6, -.15, 2, .35); }
  else if (L.hat === "long") { crownOf(1.03, hair, 1.9); b.tube([[[0, 1.93, -.09], .13, .09, H], [[0, 1.75, -.125], .135, .07, H], [[0, 1.55, -.15], .1, .05, [[2, .6], [1, .4]]], [[0, 1.45, -.16], .05, .03, [[2, .4], [1, .6]]]], 8, i => i % 2 ? shade(hair, .9) : hair); b.ball(.07, hair, .05, 1.955, .115, 2, 1.5, .55, .6, 0, -.35); } else if (L.hat === "bun") { crownOf(1.03, hair, 1.88); b.ball(.08, shade(hair, .92), 0, 1.98, -.16, 2); b.ball(.07, hair, 0, 1.95, .125, 2, 1.8, .5, .5); } else if (L.hat === "hair") { crownOf(1.04, hair, 1.885); b.ball(.07, hair, -.03, 1.97, .11, 2, 1.7, .7, .7, 0, .2); }
  return b.geo();
}
const made = new Map();
export function person(name, small = 1, crowd = false) {
  const id = name + crowd, L = looks(name); if (!made.has(id)) made.set(id, build(L, crowd)); const [g, h] = made.get(id), o = new T.Group(), bones = BIND.map(q => { const x = new T.Bone(); x.position.set(...q); return x; }), sk = new T.Skeleton(bones), body = new T.SkinnedMesh(g, cloth), line = new T.SkinnedMesh(h, ink); o.add(...bones); for (const x of bones) x.updateMatrixWorld(); sk.calculateInverses();
  for (const m of [body, line]) { m.bind(sk, new T.Matrix4()); m.boundingSphere = new T.Sphere(V(0, 1.1, 0), 1.9); o.add(m); } body.castShadow = body.receiveShadow = true; o.scale.setScalar(small); o.userData = { bones, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; pose(o, stand(0, o)); return o;
}

/* what you wear, chosen in front of the mirror: each part has a few kinds, numbered from 0 */
export const WEAR = { hat: ["straw", "cap", "beanie", "scarf", "hair", "long", "bun", "bald"], shirt: ["#c0503c", "#3f6d9a", "#5e8a5a", "#e2b344", "#e4ddcd", "#8a5a86", "#26262c", "#d98148"], cut: 4, pant: PANT.length, hair: HAIR.length, skin: SKIN.length, face: 3 };
export function dress(o, w) {
  const L = LOOKS.You = { skin: w.skin || 0, shirt: WEAR.shirt[w.shirt || 0], pant: w.pant || 0, hat: WEAR.hat[w.hat || 0], hair: w.hair || 0, plaid: (w.cut || 0) === 0 ? 1 : 0, roll: 1, vest: w.cut === 2 ? "#4b443c" : 0, bib: w.cut === 3 ? "#3f5f86" : 0, beard: w.face === 1 ? 1 : 0, tache: w.face === 2 ? 1 : 0, cloth: WEAR.shirt[((w.shirt || 0) + 3) % 8] }; if (w.hat < 2 || w.hat > 3) L.cloth = 0;
  made.delete("Youfalse"); const g = build(L, false); made.set("Youfalse", g); if (o) o.children.filter(m => m.isSkinnedMesh).forEach((m, i) => { m.geometry.dispose(); m.geometry = g[i]; });
}

/* ---- from a pose to the bones ---- */
/* a pose: [hip x y z, lean, side, twist, chest lean, chest twist, head nod, head turn, left hand xyz, right hand xyz, left foot xyz pitch, right foot xyz pitch, elbows out] */
const P0 = [0, .94, 0, 0, 0, 0, .04, 0, 0, 0, -.3, .92, .07, .3, .92, .07, -.12, .1, 0, 0, .12, .1, 0, 0, .25];
const E = new T.Euler(), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new T.Matrix4(), QH = new T.Quaternion(), QC = new T.Quaternion();
const aim = (bone, from, to, pole) => { bone.position.copy(from); Y.copy(from).sub(to).normalize(); Z.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize(); X.copy(Y).cross(Z); M.makeBasis(X, Y, Z); bone.quaternion.setFromRotationMatrix(M); };
function limb(b1, b2, from, to, l1, l2, pole) { const d = C.copy(to).sub(from), l = clamp(d.length(), .05, (l1 + l2) * .999); d.normalize(); const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), k = A.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), end = B.copy(from).addScaledVector(d, l), mid = from.clone().addScaledVector(d, a).addScaledVector(k, h), pl = pole.clone(), e2 = end.clone(), f = from.clone(); aim(b1, f, mid, pl); aim(b2, mid, e2, pl); return e2; }
export function pose(o, p, k = 1) {
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones; /* once a walk is under way the body follows it exactly, so that feet neither lag nor slide */ u.live = p.live ? Math.min(1, (u.live || 0) + k * .35) : 0; k = Math.max(k, u.live * u.live); for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * k;
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .04, q[2]); b[0].quaternion.copy(QH); const base = V(q[0], q[1] + .04, q[2]), chest = V(0, .22, 0).applyQuaternion(QH).add(base); QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .3, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC); b[2].position.copy(V(0, .42, 0).applyQuaternion(QC).add(chest)); b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  for (const s of [0, 1]) { const sg = s ? 1 : -1, sh = V(sg * .235, .32, 0).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]), pl = V(sg * q[24], -.35, -1).applyQuaternion(QC); u.hands[s].copy(limb(b[3 + s * 2], b[4 + s * 2], sh, to, UP_ARM, FORE, pl)); const hp = V(sg * .105, -.04, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4], q[18 + s * 4]), kn = V(sg * .12, 0, 1).applyQuaternion(QH), e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn); b[9 + s * 3].position.copy(e); b[9 + s * 3].quaternion.setFromEuler(E.set(q[19 + s * 4], q[5] * .6, 0)); }
}

/* ---- poses ---- */
export function stand(t, o, look = 1) { const p = P0.slice(), i = o.userData.ph, w = sin(t * .45 + i); p[0] = w * .025; p[1] = .935 + sin(t * 1.7 + i) * .006; p[4] = w * .02; p[6] = .05 + sin(t * 1.7 + i) * .012 + (o.userData.old ? .16 : 0); p[9] = look * .55 * smooth(sin(t * .33 + i * 2) * 1.6) - look * .25; p[8] = .05 * sin(t * .5 + i); p[11] += sin(t * 1.7 + i) * .008; p[14] += sin(t * 1.7 + i) * .008; return p; }
/* walking and running. run: 0 is a stroll, 1 a sprint; D: the part of a step the foot is on the ground; S: how far the body travels over it.
   Long strides and few of them: about three steps a second when walking, four when sprinting */
const GAIT = [[0, .64, .3], [1.3, .6, .6], [3, .47, .8], [5.5, .33, .92], [9.4, .215, .97], [14, .2, 1]];
const gait = v => { let i = 1; while (i < GAIT.length - 1 && v > GAIT[i][0]) i++; const a = GAIT[i - 1], b = GAIT[i], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [clamp((v - 3.4) / 4, 0, 1), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
export const paces = v => { const [, D, S] = gait(v); return v * D / S; };
/* the feet stay where they are on the ground while the body moves over them */
export function walk(o, v = 4) {
  const u = o.userData, p = P0.slice(), f = u.step % 1, [run, D, S] = gait(v), H = lerp(.1, .36, run), W = (a, b = 0) => cos(a * 6.283 * (f - D / 2 - b));
  for (const s of [0, 1]) {
    const a = (f + s * .5) % 1, i = 16 + s * 4;
    if (a < D) { /* on the ground: heel first, then flat, then over the toes */ const k = a / D; p[i + 2] = S * (.5 - k); p[i + 1] = .1 + .13 * smooth((k - .6) / .4) + .025 * (1 - smooth(k / .16)); p[i + 3] = k < .2 ? -.4 * (1 - run * .55) * (1 - smooth(k / .2)) : .95 * smooth((k - .58) / .42); }
    else { /* in the air: the heel comes up behind, the knee swings through, the leg reaches forward */ const k = (a - D) / (1 - D), lift = sin(3.1416 * Math.pow(k, .75)); p[i + 2] = S * (-.5 + smooth(k * 1.04)) - run * .12 * sin(k * 3.14); p[i + 1] = lerp(.23, .125, smooth(k)) + H * lift; p[i + 3] = lerp(.95, -.4 * (1 - run * .55), smooth(k * 1.15)) + run * .8 * lift * (1 - k); }
    p[i] = (s ? 1 : -1) * lerp(.08, .045, run); /* the arm on the other side swings along; when running the elbows are bent */
    const c = cos((f + s * .5) * 6.283 - .12), h = 10 + (1 - s) * 3, sg = s ? -1 : 1; p[h] = sg * (lerp(.285, .26, run) - (.06 + .08 * run) * Math.max(0, c)); p[h + 1] = lerp(.9 + .085 * Math.max(0, c) + .03 * c * c, 1.12 + .16 * c, run); p[h + 2] = lerp(.045 + c * .3, .12 + c * .31, run);
   
  }
  /* walking you are highest over the standing leg, running you are lowest there and fly in between */
  p[1] = lerp(lerp(.945 - S * S * .06, .958, .5 + .5 * W(2)) - S * S * .035, .885 - .055 * W(2), run);
  p[0] = -.034 * (1 - run * .55) * W(1); p[4] = .055 * W(1); p[3] = .035 + run * .17; p[5] = lerp(.17, .24, run) * cos(f * 6.283); p[7] = -lerp(.33, .52, run) * cos(f * 6.283); p[6] = .03 + run * .05 + .018 * W(2) + (u.old ? .2 : 0); p[8] = -.04 - run * .11 - .018 * W(2); p[24] = lerp(.2, .38, run); p.live = 1; return p;
}
/* both hands on a stick that starts at b and points along d: hands at a and c along it */
const clamp01 = x => Math.max(0, Math.min(1, x));
export const grip = (p, b, d, a, c) => { for (const [i, k] of [[13, a], [10, c]]) { p[i] = b.x + d.x * k; p[i + 1] = b.y + d.y * k; p[i + 2] = b.z + d.z * k; } return p; };
/* beating, k runs from 0 to 1 in one blow: the weight goes onto the back foot while the stick rises, hangs for a moment, then hips, shoulders and arms
   follow each other into the blow, and the stick springs back a little from the branches */
export function beat(o, t, k, feet) {
  const p = feet || stand(t, o, 0), late = d => k < .52 + d ? smooth((k - d) / .5) : 1 - Math.pow(clamp01((k - .62 - d) / .13), 1.7), hip = late(-.045), up = late(.01), arm = late(.03), q = Math.max(0, k - .78), hit = q > 0 ? Math.exp(-q * 17) * sin(q * 62) * (1 - smooth(q / .22)) : 0, low = 1 - up;
  const b = V(lerp(.21, .15, up), lerp(1.0, 1.15, up) + hit * .02, lerp(.25, .06, up)), d = V(lerp(-.13, -.02, arm), 1, lerp(.68, .05, arm) - hit * .07).normalize(); grip(p, b, d, .08, .6);
  p[2] = lerp(.075, -.085, hip); p[1] -= .045 * (1 - hip) + .015 * hit; p[0] = lerp(-.03, .035, hip); p[5] = lerp(.2, -.24, hip); p[3] = lerp(.13, -.1, up); p[6] = lerp(.13, -.15, up) + hit * .03; p[7] = lerp(.12, -.26, up); p[8] = -.6 + .1 * low + hit * .04; p[9] = lerp(-.2, .22, hip); p[24] = .7;
  if (!feet) { p[16] = -.15; p[18] = .22; p[20] = .18; p[22] = -.24; p[21] = lerp(.17, .1, hip); p[23] = lerp(.62, .05, hip); p[19] = lerp(0, -.12, hip); } return { p, b, d };
}
/* the hoe comes up over the shoulder and down into the roots */
export function chop(o, t, k) { const p = stand(t, o, 0), up = k < .55 ? smooth(k / .5) : 1 - Math.pow(clamp01((k - .58) / .16), 1.8), a = lerp(-.62, 2.05, up), b = V(.04, lerp(.86, 1.36, up), lerp(.34, .3, up)), d = V(0, sin(a), cos(a)); grip(p, b, d, .06, .5); p[10] = -.05; p[13] = .08; p[1] -= .13 * (1 - up); p[2] = lerp(-.1, -.03, up); p[3] = lerp(.52, -.08, up); p[6] = lerp(.3, -.06, up); p[8] = lerp(-.12, .1, up); p[9] = 0; p[16] = -.17; p[18] = -.16; p[20] = .17; p[22] = .24; p[24] = .8; return { p, b, d }; }
/* the shaker: legs apart, the machine at the hip, everything trembles */
export function shaker(o, t, on, feet) { const p = feet || stand(t, o, 0), j = on ? .012 : 0, b = V(.24 + sin(t * 71) * j, .98 + sin(t * 83) * j, .05), d = V(-.1, 1, .5).normalize(); grip(p, b, d, .1, .62); p[1] -= .05; p[3] = .03; p[6] = -.05 + sin(t * 77) * j * .8; p[8] = -.6; if (!feet) { p[16] = -.2; p[18] = .2; p[20] = .2; p[22] = -.16; } p[24] = .8; return { p, b, d }; }
/* bent over, pushing the rolled net along */
export function push(o, v) { const p = walk(o, v); p[1] = .83; p[3] = .72; p[6] = .35; p[8] = -.35; p[2] = -.12; for (const i of [10, 13]) { p[i] = i === 10 ? -.24 : .24; p[i + 1] = .38; p[i + 2] = .66; } return p; }
/* hand over hand, hauling the net in */
export function haul(o, t) { const p = stand(t, o, 0), f = (t * .75) % 1; p[1] = .86; p[3] = -.1 + .16 * sin(f * 6.283); p[6] = .12 - .1 * sin(f * 6.283); p[8] = .25; p[16] = -.18; p[18] = .3; p[20] = .18; p[22] = -.16; for (const s of [0, 1]) { const a = (f + s * .5) % 1, r = a < .6 ? 1 - a / .6 : smooth((a - .6) / .4), i = 10 + s * 3; p[i] = (s ? 1 : -1) * (.1 + .08 * (1 - r)); p[i + 1] = .98 + .06 * sin(a * 6.283) - .14 * r; p[i + 2] = .22 + .4 * r; } p[7] = .18 * cos(f * 6.283); return p; }
/* on one knee next to the net: both hands go into the olives, lift a heap of them, and let them run into a bucket. f runs from 0 to 1 in one go */
export function fill(o, t, f, far) { const p = stand(t, o, 0), down = smooth(1 - Math.abs(f - .12) / .12), lift = smooth((f - .2) / .26) * (1 - smooth((f - .76) / .2)), pour = smooth((f - .5) / .1) * (1 - smooth((f - .72) / .08)); p[1] = .52; p[2] = -.1; p[3] = lerp(.5 + .1 * down, .2, lift); p[5] = lerp(0, .3, lift); p[6] = lerp(.32, .12, lift); p[7] = lerp(0, far ? .75 : .5, lift); p[8] = .12; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; const x = lerp(0, far ? .6 : .56, lift), y = lerp(.13 - .05 * down, .66, lift), z = lerp(.68, far ? .02 : .44, lift); for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, g = .09 + .07 * pour + .08 * Math.max(0, 1 - f / .1); p[i] = x + s * g * (lift > .5 && far ? .6 : 1); p[i + 1] = y + .04 * pour; p[i + 2] = z + (lift > .5 ? s * -.05 : 0); } return { p, x, y, z, held: f > .16 && f < .66, pour: f > .52 && f < .72 }; }
/* bending down for a pair of buckets */
export function bend(o, k) { const p = stand(0, o, 0), b = smooth(1 - Math.abs(k - .5) * 2.1); p[1] = lerp(.935, .72, b); p[2] = -.12 * b; p[3] = .75 * b; p[6] = .05 + .3 * b; p[8] = -.3 * b; for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * .33; p[i + 1] = lerp(.92, .5, b); p[i + 2] = lerp(.05, .4, b); } return p; }
/* lifting a bucket in front of you and tipping it out */
export function tip(o, k) { const p = stand(0, o, 0), up = smooth(k / .24) * (1 - smooth((k - .84) / .16)), t = smooth((k - .26) / .3) * (1 - smooth((k - .8) / .08)), x = 0, y = lerp(.72, 1.12, up), z = lerp(.3, .56, up); p[3] = .1 * up + .1 * t; p[6] = .08 + .12 * t; p[8] = .22; p[1] -= .02 * up; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .24; p[i + 1] = y + (s < 0 ? -.1 : .02) + .06 * t; p[i + 2] = z - .1 + (s < 0 ? -.1 * t : 0); } p[18] = .16; p[22] = -.1; p[24] = .8; return { p, x, y, z, tilt: t * 2.05 }; }
/* a chat: the weight on one leg, a hand that helps with the words */
export function talk(o, t, mine) { const p = stand(t, o, 0), i = o.userData.ph, w = smooth(sin(t * .9 + i) * 1.6 + .2), g = sin(t * 5.2 + i) * .05 * w; p[4] = .05; p[0] = .03; p[6] += .02; p[8] = .05 * sin(t * 2.6 + i) - (mine ? .02 : 0); p[9] = .07 * sin(t * 1.1 + i); p[13] = lerp(.3, .26, w); p[14] = lerp(.92, 1.2, w) + g; p[15] = lerp(.07, .36, w) + g * .6; if (!mine) { p[10] = -.24; p[11] = lerp(.92, 1.05, w * .5); p[12] = lerp(.07, .22, w * .5); } return p; }
/* on one knee, scooping olives into the bucket */
export function scoop(o, t) { const p = stand(t, o, 0), f = (t * .8) % 1, k = f < .5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1); p[1] = .52; p[2] = -.1; p[3] = .45 - .12 * k; p[6] = .3 - .1 * k; p[8] = .1; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .11; p[i + 1] = lerp(.14, .52, k); p[i + 2] = lerp(.62, .52, k) + .04 * k; } p[7] = lerp(-.25, .3, k); p[10] += lerp(-.18, .22, k); p[13] += lerp(-.18, .22, k); return p; }
/* walking under a load: lower, wider, rolling from foot to foot, the shoulders kept still */
const laden = (o, v, w) => { const p = walk(o, v); p[1] -= .03 * w; p[0] *= 1 + .5 * w; p[4] *= 1 + .9 * w; p[5] *= 1 - .25 * w; p[7] *= 1 - .7 * w; p[16] -= .02 * w; p[20] += .02 * w; p[3] += .05 * w; return p; };
export function yoke(o, v) { const p = v > .2 ? laden(o, v, 1) : stand(o.userData.ph, o, 0); p[10] = -.52; p[13] = .52; p[11] = 1.5 + (p[1] - .93) - p[4] * .4; p[14] = 1.5 + (p[1] - .93) + p[4] * .4; p[12] = p[15] = .04; p[6] = .1; p[8] = -.12; p[24] = 1; return p; }
/* a bucket in each hand, or one: then you lean away from it and the free arm goes out for balance */
export function buckets(o, v, n = 2) { const go = v > .2, p = go ? laden(o, v, .8) : stand(o.userData.ph, o, 0), s = go ? sin(o.userData.step * 6.283) : 0, c = go ? cos(o.userData.step * 12.566) : 0, f = n === 1 ? p[10] : 0, g = p[11], h = p[12]; p[10] = -.33 + p[0]; p[13] = .33 + p[0]; p[11] = p[14] = .89 + (p[1] - .92) * .8 - .012 * c; p[12] = .03 + s * .075; p[15] = .03 - s * .075; p[6] = .12; if (n === 1) { p[4] += .1; p[13] = .35; p[10] = f - .15; p[11] = g + .1; p[12] = h * .8; } return p; }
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
export function mount(o, t, v) { const p = P0.slice(), j = v ? sin(t * 9) * .02 : 0; p[1] = .56 + j; p[2] = 0; p[3] = .06; p[6] = .06; p[10] = -.13; p[13] = .13; p[11] = p[14] = .84 + j; p[12] = p[15] = .4; p[16] = -.46; p[20] = .46; p[17] = p[21] = -.12; p[18] = p[22] = .14; p[8] = -.04; p[9] = .2 * sin(t * .5); p[24] = .5; return p; }
/* calling people over, serving, working at a machine, drinking, cheering on */
export function sell(o, t) { const p = stand(t, o), f = (t * .16 + o.userData.ph) % 1; if (f < .4) { p[10] = -.18; p[11] = 1.14; p[12] = .36; const w = smooth(f * 10) * (1 - smooth((f - .33) * 14)); p[13] = lerp(.3, .46, w); p[14] = lerp(.92, 1.92 + .05 * sin(t * 9), w); p[15] = lerp(.07, .16 + .1 * sin(t * 9), w); p[8] = -.1 * w; } else { const g = sin(t * 2.2) * .5 + .5; p[10] = lerp(-.26, .02, g); p[13] = lerp(.3, .14, g); p[11] = 1.16 + .1 * sin(t * 4.4); p[14] = 1.16 - .08 * sin(t * 4.4); p[12] = p[15] = .4; p[6] = .14; p[8] = .2; p[9] = .3 * sin(t * .8); } return p; }
export function toil(o, t) { const p = stand(t, o, 0), a = t * 2.6; p[10] = -.16; p[13] = .16; p[11] = 1.1 + .13 * sin(a); p[14] = 1.1 + .13 * sin(a + 3.14); p[12] = .4 + .1 * cos(a); p[15] = .4 + .1 * cos(a + 3.14); p[3] = .12; p[6] = .12; p[8] = .12; p[7] = .12 * sin(a); return p; }
export function drink(o, t) { const p = stand(t, o), f = (t * .11 + o.userData.ph) % 1, w = smooth(f * 9) * (1 - smooth((f - .24) * 11)); p[13] = lerp(.24, .05, w); p[14] = lerp(1.12, 1.72, w); p[15] = lerp(.34, .25, w); p[8] -= .28 * w; p[10] = -.27; p[11] = 1.02; p[12] = -.02; return p; }
export function cheer(o, t) { const p = stand(t, o, 0), c = Math.abs(sin(t * 6)); p[1] += .03 * c; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * (.04 + .16 * c); p[i + 1] = 1.42 + .06 * c; p[i + 2] = .38; } p[8] = -.08; return p; }
export function hold(o, t, v) { const p = v > .2 ? walk(o, v) : stand(t, o); p[13] = .36; p[14] = 1.18; p[15] = .16; return p; }
