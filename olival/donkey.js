/* Olival: the donkey. One skinned body with real joints: knees that bend forwards, hocks that bend backwards, hoofs that stay where they stand. */
import * as T from "./three.full.js?v=341";
import { along, limb } from "./people.js?v=341";
import { fill, bottleRack } from "./models.js?v=341";
import { shape } from "./figure.js?v=341";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos, wrap = a => Math.atan2(sin(a), cos(a));

/* Shared procedural PBR materials for the Douro donkey (no cartoon ink outline!) */
const D_COAT = 0, D_EYE = 1, D_HOOF = 2, D_BLANKET = 3, D_LEATHER = 4, D_BRASS = 5;
let DMATS = null;
function donkeyMats() {
  if (DMATS) return DMATS;
  const h2 = (x, y) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const valN = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), ux), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), ux), uy);
  };
  const mkN = (fn, str = 2.0, S = 256) => {
    const H = new Float32Array(S * S), out = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = fn(x, y, x / S, y / S);
    for (let y = 0; y < S; y++) {
      const ym = (y - 1 + S) % S, yp = (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
        const dx = (H[y * S + xp] - H[y * S + xm]) * str, dy = (H[yp * S + x] - H[ym * S + x]) * str;
        const l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
        out[k] = clamp((-dx / l * .5 + .5) * 255, 0, 255); out[k + 1] = clamp((-dy / l * .5 + .5) * 255, 0, 255);
        out[k + 2] = clamp((1 / l * .5 + .5) * 255, 0, 255); out[k + 3] = 255;
      }
    }
    const t = new T.DataTexture(out, S, S, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  };
  const nCoat = mkN((x, y, u, v) => .5 + (valN(u * 68, v * 22) - .5) * .45 + (valN(u * 130, v * 50) - .5) * .25, 1.9);
  const nWool = mkN((x, y, u, v) => .5 + .26 * sin(x * 1.4) * sin(y * 1.4) + (valN(u * 26, v * 26) - .5) * .32, 2.2);
  const nLea = mkN((x, y, u, v) => .5 + (valN(u * 30, v * 30) - .5) * .42, 1.8);
  const stripes = () => { const W = 512, d = new Uint8Array(W * 4), BAND = [[0, "#d9ba78"], [.035, "#752a20"], [.055, "#a5402f"], [.16, "#d9ba78"], [.178, "#3f4a50"], [.2, "#d9ba78"], [.218, "#a5402f"], [.34, "#752a20"], [.42, "#d9ba78"], [.434, "#a5402f"], [.566, "#d9ba78"], [.58, "#752a20"], [.66, "#a5402f"], [.782, "#d9ba78"], [.8, "#3f4a50"], [.822, "#d9ba78"], [.84, "#a5402f"], [.945, "#752a20"], [.965, "#d9ba78"]].map(([a, h]) => [a, parseInt(h.slice(1), 16)]); for (let i = 0; i < W; i++) { let h = 0; for (const [a, c] of BAND) if (i / W >= a) h = c; const k = .93 + .07 * sin(i * 1.7); d.set([(h >> 16) * k, (h >> 8 & 255) * k, (h & 255) * k, 255], i * 4); } const t = new T.DataTexture(d, W, 1, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  nWool.repeat.set(3, 3);
  DMATS = [
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, normalMap: nCoat, normalScale: new T.Vector2(.34, .34) }),
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .03, metalness: 0, clearcoat: 1.0, clearcoatRoughness: .02, reflectivity: 1.0 }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, normalMap: nLea, normalScale: new T.Vector2(.45, .45) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, map: stripes(), normalMap: nWool, normalScale: new T.Vector2(.75, .75) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .44, metalness: .04, normalMap: nLea, normalScale: new T.Vector2(.50, .50) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .86 })
  ];
  return DMATS;
}

/* bones: 0 trunk, 1 neck, 2 head, 3 4 ears, 5 6 tail, then three for each leg (upper, lower, hoof): front left 7, front right 10, back left 13, back right 16; 19 the eyelids */
const NECK = [0, 1.36, .6], POLL = [0, 1.95, 1.06], HD = .6, HA = 2.42; /* the head is HD long and hangs at the angle HA */
const LEG = [[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([s, f]) => f ? { s, f, top: [s * .165, 1.12, .5], foot: [s * .165, .15, .5], l: [.55, .43], pole: 1 } : { s, f, top: [s * .175, 1.06, -.5], foot: [s * .17, .15, -.7], l: [.54, .445], pole: -1 });
/* ---- the body ---- sculpted in olival/sculpt/donkey.mjs, in centimetres. Along the head from the poll to the nose (s) and across it (j > 0: towards the jaw) */
const { abs, hypot, atan2, min, max } = Math, cH = cos(HA), sH = sin(HA), ss = (a, b, x) => smooth((x - a) / (b - a)), bell = (d, s) => Math.exp(-d * d / (s * s));
const headAt = (y, z) => { const a = y - POLL[1] * 100, b = z - POLL[2] * 100; return [a * cH + b * sH, -a * sH + b * cH]; }, fromHead = (x, s, j) => [x, POLL[1] + (s * cH - j * sH) / 100, POLL[2] + (s * sH + j * cH) / 100], neckAt = (y, z) => ((y - 132) * .7923 + (z - 57) * .6101) / 77;
const hash = (x, y, z) => { const n = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }, noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = smooth(x - X), b = smooth(y - Y), c = smooth(z - Z), h = (i, j, k) => hash(X + i, Y + j, Z + k); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), a), lerp(h(0, 1, 0), h(1, 1, 0), a), b), lerp(lerp(h(0, 0, 1), h(1, 0, 1), a), lerp(h(0, 1, 1), h(1, 1, 1), a), b), c) * 2 - 1; };
const C3 = h => new T.Color(h), COAT = C3("#8f8378"), BACK = C3("#756a60"), PALE = C3("#dccfbd"), NOSE = C3("#e9dfd0"), DARK = C3("#4b413a"), SKIN = C3("#3f3532"), MANE = C3("#4d423a"), MANE2 = C3("#6d6054"), HORN = C3("#3a312b"), HORN2 = C3("#6a5a4b"), STRAP = C3("#7d3a26"), BROWN = C3("#5e3f24"), REED = C3("#b98d52"), REED2 = C3("#8d6233");
const EYE = [9.3, 17.6, -4.3];
const isHead = (y, z) => { if (z < 78) return 0; const [s, j] = headAt(y, z); return ss(-9, 5, s - 1.1 * max(0, j - 10)); };
/* which bone moves what */
const wLeg = (X, y, z, s) => { const f = z > 0, u = 7 + (f ? 0 : 6) + (s > 0 ? 3 : 0), jy = f ? 56 : 58.5, top = ss(130, 97, y) * lerp(1, ss(f ? 30 : 36, 15, abs(z - (f ? 49 : -54))) * ss(3, 11, X), ss(80, 96, y)), h = ss(18.5, 13.5, y), k = ss(jy - 6.5, jy + 6.5, y); return [[u + 2, top * h], [u + 1, top * (1 - h) * (1 - k)], [u, top * (1 - h) * k], [0, 1 - top]]; };
const wHead = (x, y, z) => { const h = isHead(y, z), n = ss(-.1, .46, neckAt(y, z)) * ss(110, 142, y); return h > .999 ? [[2, 1]] : [[2, h], [1, (1 - h) * n], [0, (1 - h) * (1 - n)]]; };
const wBody = (x, y, z) => { if (y > 198.5 && z < 112) { const e = ss(199, 206, y); return [[x < 0 ? 3 : 4, e], [2, 1 - e]]; } return z > 40 && y > 118 || z > 70 ? wHead(x, y, z) : wLeg(abs(x), y, z, x); };
const wTail = (x, y) => { const a = ss(152, 141, y), b = ss(108, 97, y); return [[0, 1 - a], [5, a * (1 - b)], [6, a * b]]; };
/* how the hairs lie: along the trunk, the neck, the face, and down the legs */
const hairs = (x, y, z) => { const X = abs(x), [s, j] = headAt(y, z), t = neckAt(y, z), u = (y - 132) * .6101 - (z - 57) * .7923, h = isHead(y, z), n = z > 30 ? ss(.05, .35, t) * (1 - h) : 0, l = (1 - h) * ss(104, 90, y), zc = z > 0 ? 50 : -68, mix = (a, b, c, d) => ((a * (1 - n) * (1 - l) + b * n * (1 - l)) * (1 - h) + c * l + d * h) * .012; return [mix(atan2(X, y - 126) * 28, atan2(X, u) * 14, atan2(abs(X - 17), z - zc) * 7, atan2(X, -j) * 9), mix(z, t * 77, y, s)]; };
/* its coat: darker along the back, the cross on the shoulders, pale belly, muzzle, eyes and inner legs, faint rings on the legs */
const coat = (x, y, z, c, nx, ny, nz) => {
  const X = abs(x), out = nx * (x < 0 ? -1 : 1), [s, j] = headAt(y, z), head = isHead(y, z), ear = z < 112 ? ss(201, 205, y) : 0; c.copy(COAT).lerp(BACK, .55 * ss(.2, .95, ny) * (1 - head) + .22 * noise(x * .06, y * .05, z * .06));
  if (head < 1) {  const legs = ss(98, 84, y); c.lerp(PALE, .85 * ss(-.25, -.8, ny) * ss(60, 40, z) * ss(118, 104, y) + .6 * legs * ss(.1, -.65, out)); if (y > 118) c.lerp(DARK, .9 * max(bell(X, 3.2) * ss(.6, .85, ny), bell(z - 44 + .12 * (y - 140), 3.6) * ss(116, 130, y))); c.lerp(DARK, .3 * legs * ss(-.1, .5, out) * ss(.35, .75, sin(y * .62 + .9 * noise(y * .1, z * .3, 2))) * ss(34, 44, y)); c.lerp(DARK, .5 * ss(24, 15, y)); const t = neckAt(y, z); if (t > .1 && nz + -ny > .5) c.lerp(PALE, .45 * ss(.5, 1.2, nz - ny) * ss(.1, .4, t)); }
  if (head > 0 && !ear) { c.lerp(PALE, .5 * head * ss(4, 11, j) * ss(44, 20, s)); c.lerp(NOSE, ss(41, 47.5, s + 1.6 * noise(x * .3, y * .3, z * .3))); const e = hypot((X - EYE[0]) * .6, s - EYE[1], (j - EYE[2] - .2) * 1.15); c.lerp(NOSE, .85 * ss(6.4, 4.2, e)); c.lerp(SKIN, .92 * ss(4.15, 3.5, e) * ss(7, 8, X)); c.lerp(SKIN, .8 * ss(3.4, 1.4, hypot((X - 6.6) * .7, s - 58, (j + 4.8) * 1.3))); const m = j - 4.6 + .05 * (62 - s) - .5 * bell(X - 4, 2); c.lerp(SKIN, .55 * bell(m, .6) * ss(47, 50, s)); }
  if (ear) { const q = y - 202.5, a = X - 6.2 - .14 * q - .0016 * q * q, inn = ss(.1, .5, nz) * ss(4, 9, q); c.lerp(PALE, .7 * inn); c.lerp(DARK, ear * max(.9 * ss(35, 43, q), .55 * (1 - inn) * ss(3.4, 5, abs(a)))); } };
function build(low) {
  const P = [], N = [], K = [], UV = [], SI = [], SW = [], IX = [[], [], [], [], [], []], c = new T.Color(); let n = 0;
  const vert = (p, q, col, uv, w) => { P.push(...p); N.push(...q); K.push(col.r, col.g, col.b); UV.push(...uv); w = w.filter(v => v[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4); const t = w.reduce((s, v) => s + v[1], 0) || 1; for (let j = 0; j < 4; j++) { SI.push(w[j] ? w[j][0] : 0); SW.push(w[j] ? w[j][1] / t : 0); } n++; };
  const add = (name, mat, paint, w, o = {}) => { const m = shape(name, low), dx = o.dx || 0, dz = o.dz || 0; for (const s of o.side ? [o.side] : m.half ? [1, -1] : [1]) { const n0 = n; for (let i = 0; i < m.a.length; i++) { const x = m.p[i * 3] * s, y = m.p[i * 3 + 1], z = m.p[i * 3 + 2] + dz, nx = m.n[i * 3] * s, ny = m.n[i * 3 + 1], nz = m.n[i * 3 + 2]; if (paint.isColor) c.copy(paint); else paint(x, y, z, c, nx, ny, nz); c.multiplyScalar((.4 + .6 * (mat === 0 && y > 206 ? max(.7, m.a[i]) : m.a[i])) * (1 + .05 * ny)); vert([x / 100, y / 100, z / 100], [nx, ny, nz], c, o.lay ? o.lay(x, y, z) : low ? [z * .0012 + x * .0005, y * .0012] : [(z + x * .6) * .012 * (o.uv || 1), y * .012 * (o.uv || 1)], w(x, y, z)); } for (let i = 0; i < m.ix.length; i += 3) s > 0 ? IX[mat].push(n0 + m.ix[i], n0 + m.ix[i + 1], n0 + m.ix[i + 2]) : IX[mat].push(n0 + m.ix[i], n0 + m.ix[i + 2], n0 + m.ix[i + 1]); void dx; } };
  const solid = (g, mat, col, at, bone, sc = [1, 1, 1], r = [0, 0, 0]) => { const m = new T.Matrix4().compose(V(...at), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...sc)), nm = new T.Matrix3().getNormalMatrix(m), n0 = n, p = g.attributes.position, q = g.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); b.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); vert([a.x, a.y, a.z], [b.x, b.y, b.z], typeof col === "function" ? col(p.getX(i), p.getY(i), p.getZ(i)) : col, [0, 0], [[bone, 1]]); } for (const i of g.index.array) IX[mat].push(n0 + i); g.dispose(); };
  const lay = low ? undefined : hairs; add("beast", 0, coat, wBody, { lay }); add("beastH", 0, coat, wBody, { lay });
  add("mane", 0, (x, y, z, c) => c.copy(MANE).lerp(MANE2, .5 + .5 * noise(x * .8, y * .35, z * .35)), wHead); add("tail", 0, (x, y, z, c) => { c.copy(COAT).lerp(MANE, ss(112, 98, y)); c.lerp(MANE2, .4 * ss(104, 90, y) * noise(x, y * .1, z)); }, wTail);
  for (const f of [0, -120]) for (const s of [1, -1]) add("hoof", 2, (x, y, z, c) => { c.copy(HORN2).lerp(HORN, ss(9, 1, y)); if (y > 10.6) c.copy(DARK); }, () => [[f ? s > 0 ? 18 : 15 : s > 0 ? 12 : 9, 1]], { dz: f, side: s });
  add("halter", 4, STRAP, () => [[2, 1]]); add("girth", 4, BROWN, () => [[0, 1]], { uv: 3 });
  /* blanket: the stripes are in its picture */
  add("saddle", 3, C3("#ffffff"), () => [[0, 1]], { lay: (x, y, z) => [(z + 54) / 92, (abs(x) * .6 - y * .8) / 92] });
  /* eyes: brown, a wide dark pupil, light that catches in them; lids that close */
  const S = low ? [8, 6] : [18, 12], IRIS = C3("#3c2214"), PUP = C3("#0a0606"), RIM = C3("#1a100b"), W1 = C3("#ffffff");
  for (const s of [-1, 1]) { const e = fromHead(s * (EYE[0] - 1.9) / 100, EYE[1], EYE[2]), out = V(s * .93, .12, .35).normalize(); solid(new T.SphereGeometry(.031, ...S), 1, (x, y, z) => { const d = (x * out.x + y * out.y + z * out.z) / .031; return d > .9 ? PUP : d > .62 ? IRIS : RIM; }, e, 2);
    if (!low) solid(new T.SphereGeometry(.0042, 8, 6), 1, W1, [e[0] + s * .0275, e[1] + .0135, e[2] + .0095], 2);
    solid(new T.SphereGeometry(.0345, low ? 8 : 16, low ? 3 : 7, 0, 6.2832, 0, 1.2), 0, BACK, e, 19, [1, 1, 1], [-.12, 0, -s * .3]); if (!low) solid(new T.TorusGeometry(.0325, .0022, 5, 18), 0, SKIN, [e[0] + s * .0034, e[1] + .0122, e[2] - .0012], 19, [1, 1, 1], [1.45, -s * .3, 0]);
    if (!low) { const r = fromHead(s * .0985, 37, 1.2); solid(new T.TorusGeometry(.019, .0036, 6, 14), 5, C3("#d9b44a"), r, 2, [1, 1, 1], [0, 1.5708 - s * .16, 0]); } }
  const g = new T.BufferGeometry(), l = []; g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); g.setAttribute("skinIndex", new T.Uint8BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new T.Float32BufferAttribute(SW, 4)); IX.forEach((q, i) => { if (!q.length) return; g.addGroup(l.length, q.length, i); for (const v of q) l.push(v); }); g.setIndex(l); return g;
}
/* the baskets of split chestnut and the straps that carry them do not bend */
function still(name, low, paint, uv = 1) { const m = shape(name, low), P = [], N = [], K = [], UV = [], I = [], c = new T.Color(); let n0 = 0; for (const s of m.half ? [1, -1] : [1]) { for (let i = 0; i < m.a.length; i++) { const x = m.p[i * 3] * s, y = m.p[i * 3 + 1], z = m.p[i * 3 + 2], nx = m.n[i * 3] * s; P.push(x / 100, y / 100, z / 100); N.push(nx, m.n[i * 3 + 1], m.n[i * 3 + 2]); paint(x, y, z, c); c.multiplyScalar(.32 + .68 * m.a[i]); K.push(c.r, c.g, c.b); UV.push((x + z) * .03 * uv, y * .03 * uv); } for (let i = 0; i < m.ix.length; i += 3) s > 0 ? I.push(n0 + m.ix[i], n0 + m.ix[i + 1], n0 + m.ix[i + 2]) : I.push(n0 + m.ix[i], n0 + m.ix[i + 2], n0 + m.ix[i + 1]); n0 += m.a.length; } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g; }
/* the reins: from the rings of the halter along the neck to the hands. hold(o, [left, right]) every frame, hands in the world; one hand is a lead rope */
const RN = 11, RL = V(0, 0, 0), RH = V(0, 0, 0), RP = V(0, 0, 0);
function reins(g, M) { const P = new Float32Array(RN * 9), N = new Float32Array(RN * 9), K = new Float32Array(RN * 9), I = []; for (let i = 0; i < RN * 3; i++) K.set([.2, .1, .055], i * 3); for (let i = 0; i < RN - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); } const q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(P, 3)); q.setAttribute("normal", new T.BufferAttribute(N, 3)); q.setAttribute("color", new T.BufferAttribute(K, 3)); q.setAttribute("uv", new T.BufferAttribute(new Float32Array(RN * 6), 2)); q.setIndex(I); const m = new T.Mesh(q, M); m.frustumCulled = false; m.castShadow = true; m.visible = false; g.add(m); return m; }
export function hold(o, hands) {
  const u = o.userData, l = u.reins, one = hands.length === 1; o.updateMatrixWorld(); u.held = 3; [-1, 1].forEach((s, i) => { const m = l[i], h = hands[one ? 0 : i]; if (one) { RH.copy(h); o.worldToLocal(RH); if (Math.sign(RH.x) !== s) { m.visible = false; return; } } else { RH.copy(h); o.worldToLocal(RH); } m.visible = true;
    RL.set(...fromHead(s * .103, 38.5, 1.8)).applyQuaternion(u.bones[2].quaternion).add(u.bones[2].position); const d = RL.distanceTo(RH), sag = one ? .1 + .12 * d : .05 + .03 * d, P = m.geometry.attributes.position, N = m.geometry.attributes.normal;
    for (let k = 0; k < RN; k++) { const t = k / (RN - 1), b = sin(t * Math.PI); RP.lerpVectors(RL, RH, t); RP.y -= sag * b; if (!one) RP.x += s * .075 * b; for (let j = 0; j < 3; j++) { const a = j * 2.0944, c = cos(a), e = sin(a); P.setXYZ(k * 3 + j, RP.x + c * .0075, RP.y + e * .0075, RP.z); N.setXYZ(k * 3 + j, c, e, 0); } } P.needsUpdate = N.needsUpdate = true; });
}
const SHAPES = [null, null]; const shapes = low => SHAPES[low] = SHAPES[low] || { body: build(low), basket: still("basket", low, (x, y, z, c) => c.copy(REED).lerp(REED2, y > 63 ? .8 : Math.round(y / 7) % 2 ? .1 : .6)), straps: still("straps", low, (x, y, z, c) => c.copy(BROWN), 2) };
const CP = V(0, 0, 0);
export function donkey() {
  const g = new T.Group(), bones = Array.from({ length: 20 }, () => new T.Bone()), sk = new T.Skeleton(bones), M = donkeyMats(), pack = new T.Group(), kinds = [[], []]; g.add(...bones, pack); const show = (o, low) => { o.castShadow = o.receiveShadow = true; o.visible = !low; kinds[low].push(o); return o; };
  const loads = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .7, .92, -.1); for (const low of [0, 1]) b.add(show(new T.Mesh(shapes(low).basket, M[2]), low)); const f = fill(.34, .7); b.add(f); pack.add(b); return f; }); for (const low of [0, 1]) pack.add(show(new T.Mesh(shapes(low).straps, M[4]), low));
  /* 12 exact olive oil bottles peeking out of both baskets (6 left, 6 right) */
  const slots = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = i * 1.047 + .3, rr = .16; slots.push([s * .7 + cos(a) * rr, 1.36, -.1 + sin(a) * rr, .84]); } const rack = bottleRack(slots, []); pack.add(rack.g);
  g.userData = { bones, pack, loads, bottles: rack, seat: null, donkey: 1, ph: 0, hoofs: 0, bob: 0, /* far away the simple body will do */ far: d => { const low = (g.userData.low ? d > 19 : d > 23) ? 1 : 0; if (low === g.userData.low) return; g.userData.low = low; kinds.forEach((l, i) => { for (const o of l) o.visible = i === low; }); } }; g.userData.reins = [reins(g, M[4]), reins(g, M[4])]; trot(g, { rest: 1 }); g.updateMatrixWorld(true); sk.calculateInverses();
  for (const low of [0, 1]) { const body = new T.SkinnedMesh(shapes(low).body, M); body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.1, .1), 2); body.onAfterRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) g.userData.far(CP.setFromMatrixPosition(cam.matrixWorld).distanceTo(g.position)); }; g.add(show(body, low)); } return g;
}

/* ---- how it moves ---- */
/* speed, the part of a stride each hoof is on the ground, the length of a stride. Below 2 it walks (one hoof after the other), above 3 it trots (two and two) */
const GAIT = [[0, .7, .7], [1.6, .6, 1.3], [3, .46, 1.75], [4.6, .36, 2.3], [9, .25, 3.4]];
const gait = v => { v = clamp(v, 0, 9); const [D, L] = along(GAIT, v); return [D, L, smooth((v - 1.8) / 1.3)]; };
const E = new T.Euler(), Q = new T.Quaternion(), QB = new T.Quaternion(), QN = new T.Quaternion(), QH = new T.Quaternion(), A = V(0, 0, 0);
const from = (p, o) => A.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
/* q: v speed, go metres since the last frame, t time, id, bray, steer, idle grazing allowed */
export function trot(o, q) {
  const u = o.userData, b = u.bones, v = q.v || 0, t = q.t || 0, id = q.id || 0, [D, L, tr] = gait(v), on = u.on = q.rest ? 0 : (u.on || 0) + ((v > .15 ? 1 : 0) - (u.on || 0)) * Math.min(1, (q.dt || 0) * 7), S = D * L;
  if (u.held && !--u.held) for (const m of u.reins) m.visible = false;
  const f0 = u.ph; u.ph += (q.go || 0) / L; const beats = tr > .5 ? 2 : 4; if (Math.floor(f0 * beats) !== Math.floor(u.ph * beats)) u.hoofs++; const f = u.ph % 1, fast = clamp((v - 3) / 6, 0, 1), W = (n, k) => cos(6.28319 * n * (f - k));
  /* idle: it breathes, shifts its weight, looks round and now and then puts its head down to graze */
  const br = q.bray || 0, calm = 1 - on, eat = u.eat = (u.eat || 0) + ((!br && !q.up && calm > .8 && !q.rest && sin(t * .17 + id * 2.1) > .35 ? 1 : 0) - (u.eat || 0)) * Math.min(1, (q.dt || 0) * (q.up ? 5 : 1.6)), chew = eat * sin(t * 5.5);
  const bob = on * lerp(.012 * W(2, .1), (.03 + .035 * fast) * W(2, .42), tr) + calm * .005 * sin(t * 1.5), pitch = on * lerp(.012 * W(2, .35), .018 * W(2, .2) - .03 * fast, tr), roll = on * lerp(.03, .012, tr) * W(1, .3) + calm * .015 * sin(t * .4 + id), y = q.rest ? 0 : bob - on * tr * .03;
  u.bob = y; QB.setFromEuler(E.set(pitch, 0, roll)); const C = [0, 1.28, 0], place = p => from(p, C).applyQuaternion(QB).add(V(C[0], C[1] + y, C[2])); b[0].position.copy(place([0, 0, 0])); b[0].quaternion.copy(QB); u.pack.position.copy(b[0].position); u.pack.quaternion.copy(QB);
  /* neck and head answer each other, so that the eyes stay level */
  const nod = on * lerp(.055 * W(2, .2), .035 * W(2, .1), tr), look = q.rest ? 0 : (calm * (1 - eat) * .3 * smooth(sin(t * .31 + id * 3) * 1.5) - calm * (1 - eat) * .15 + (q.steer || 0) * .3), nx = q.rest ? 0 : nod + eat * (q.hay ? .62 : 1.62) - br * .32 - on * fast * -.12 + calm * (1 - eat) * .02 * sin(t * 1.4 + id), hx = q.rest ? 0 : -nod * .7 - eat * (q.hay ? -.1 : .5) - br * .55 + chew * .02 + br * sin(t * 14) * .06 - on * fast * .1;
  QN.setFromEuler(E.set(nx, look * .6, 0, "YXZ")).premultiply(QB); const N = place(NECK).clone(); b[1].position.copy(N).sub(A.set(...NECK).applyQuaternion(QN)); b[1].quaternion.copy(QN); const P = from(POLL, NECK).applyQuaternion(QN).add(N).clone(); QH.setFromEuler(E.set(hx, look * .7, 0, "YXZ")).premultiply(QN); b[2].position.copy(P).sub(A.set(...POLL).applyQuaternion(QH)); b[2].quaternion.copy(QH);
  const hang = (k, piv, e) => { const p = from(piv, POLL).applyQuaternion(QH).add(P); b[k].quaternion.copy(QH).multiply(Q.setFromEuler(e)); b[k].position.copy(p).sub(A.set(...piv).applyQuaternion(b[k].quaternion)); };
  for (const i of [0, 1]) { const s = i ? 1 : -1, tw = q.rest ? 0 : Math.pow(Math.max(0, sin(t * (1.7 + i * .6) + id * 4)), 14); hang(3 + i, [s * .062, POLL[1] + .075, POLL[2] - .01], E.set(q.rest ? 0 : -on * (.2 + .25 * fast) - br * .5 + tw * .35 + on * .05 * W(2, .3 + i * .1), -s * tw * .7, -s * (tw * .2 + on * .04))); }
  const bl = (t + id * 1.3) % 4.3, shut = q.rest ? 0 : bl < .2 ? sin(bl / .2 * 3.1416) : br * .6, ey = fromHead(0, EYE[1], EYE[2]); hang(19, [0, ey[1], ey[2]], E.set(shut * .9, 0, 0));
  /* tail: a swing, and a flick after a fly */
  const flick = q.rest ? 0 : on * .12 * W(1, .1) + calm * .5 * sin(t * 6) * Math.pow(Math.max(0, sin(t * .7 + id)), 6) + .05 * sin(t * 1.3), T1 = [0, 1.45, -.88], T2 = [0, 1.02, -1.005]; const R1 = QN.setFromEuler(E.set(q.rest ? 0 : on * (.1 + .3 * fast), 0, flick)).premultiply(QB), t1 = place(T1).clone(); b[5].position.copy(t1).sub(A.set(...T1).applyQuaternion(R1)); b[5].quaternion.copy(R1); const t2 = from(T2, T1).applyQuaternion(R1).add(t1).clone(); Q.setFromEuler(E.set(0, 0, flick * 1.4)); R1.multiply(Q); b[6].position.copy(t2).sub(A.set(...T2).applyQuaternion(R1)); b[6].quaternion.copy(R1);
  /* legs: each hoof stands still on the ground for its part of the stride and then swings forward */
  LEG.forEach((G, i) => {
    const a = (((f + (G.s > 0 ? .5 : 0) - (G.f ? lerp(.25, .5, tr) : 0)) % 1) + 1) % 1, mid = G.f ? .02 : .06; let z = 0, h = 0, r = 0;
    if (on > .01) { if (a < D) { const k = a / D; z = S * (.5 - k) + mid * tr; r = .75 * Math.pow(clamp((k - .7) / .3, 0, 1), 2); h = .05 * Math.pow(clamp((k - .7) / .3, 0, 1), 2); } else { const k = (a - D) / (1 - D), k2 = k * k, k3 = k2 * k, m = -S * (1 - D) / D * .6, arc = Math.pow(sin(3.14159 * Math.pow(k, .8)), 1.4); z = (2 * k3 - 3 * k2 + 1) * -.5 * S + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * .5 * S + (k3 - k2) * m + mid * tr; h = .05 * (1 - smooth(k * 2)) + lerp(.1, .24, tr) * arc; r = lerp(.75, -.12, smooth(k * 1.15)) + (G.f ? .7 : .35) * arc * (.4 + .6 * tr); } }
    /* standing, one back leg rests */ const lazy = q.rest ? 0 : calm * (1 - eat) * smooth(sin(t * .13 + id + (G.s > 0 ? 0 : 3.14)) * 3 - 1.6) * (G.f ? 0 : 1), foot = V(G.foot[0] * (1 - .12 * on), G.foot[1] + on * h + lazy * .03, G.foot[2] + on * z + lazy * .1 + eat * (G.f ? (G.s > 0 ? .16 : -.06) : 0)), gr = q.grade || 0; foot.y += gr * foot.z;
    const top = place(G.top).clone(), k = 7 + i * 3, e = limb(b[k], b[k + 1], top, foot, G.l[0], G.l[1], V(0, G.f ? 0 : -.1, G.pole), G.pole); b[k + 2].position.copy(e); b[k + 2].quaternion.setFromEuler(E.set(on * r + lazy * .55, 0, 0));
  });
}
/* metres a second to hoof beats, for whoever needs to know */
export const stride = v => gait(v)[1];
