/* Olival: the people. Their shapes are sculpted (shapes.js) and put together in figure.js; here are who looks like what, the skeleton and every movement. */
import * as T from "./three.full.js?v=395";
import * as F from "./figure.js?v=395";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos, abs = Math.abs;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12), 13 eyelids, 14 15 toes, 16 jaw, 17 20 irises, 18 19 fingers, 21 22 hands, 23 24 finger ends */
const EYE = F.EYE.map(x => x / 100), JAW = F.JAW.map(x => x / 100), TOE = .115;
/* the pose the clothes were sculpted in: arms 40 degrees out, legs 8 (F.TA, F.TL) */
const BIND = [[0, .96, 0], [0, 1.22, 0], [0, 1.59, 0], ...[-1, 1].flatMap(s => { const at = l => [s * (.198 + l * Math.sin(F.TA)), 1.455 - l * Math.cos(F.TA), -.008]; return [at(0), at(F.ELBOW / 100)]; }),
  ...[-1, 1].flatMap(s => { const at = l => [s * (.094 + l * Math.sin(F.TL)), .935 - l * Math.cos(F.TL), 0]; return [at(0), at(F.KNEE / 100), at(F.ANKLE / 100)]; }), [0, EYE[1], EYE[2]]];
for (const i of [9, 12]) BIND.push([BIND[i][0], BIND[i][1] - .07, TOE]); BIND.push(JAW, [-EYE[0], EYE[1], EYE[2]]);
BIND[20] = [...EYE];
/* the face: bones 25 and 26 are the brows, 27 and 28 the corners of the mouth. userData.mood (-1 sad to 1 glad) moves them */ const BROW = [.034, 1.758, .088], LIP = [.025, 1.664, .084];
/* the hands: how far down the arm the wrist, the knuckles and the middle of the fingers are; h: how big this person's hands are. The palm closes around things at PALM */
const down = (k, h) => F.WRIST / 100 + (k ? F.JOINTS[k - 1] * h / 100 : 0), HANDS = [[21, 22, 0], [18, 19, 1], [23, 24, 2]], REACH = (F.WRIST - F.ELBOW) / 100, PALM = [.030, .066], JOINT = F.JOINTS.map(x => x / 100);
const place = h => { for (const [l, r, k] of HANDS) for (const [i, s] of [[l, -1], [r, 1]]) BIND[i] = [s * (.198 + down(k, h) * Math.sin(F.TA)), 1.455 - down(k, h) * Math.cos(F.TA), k ? .001 : -.008]; };
const LEAN = i => i > 24 ? 0 : i > 20 ? (i % 2 ? -1 : 1) * F.TA : i > 2 && i < 7 ? (i < 5 ? -1 : 1) * F.TA : i === 7 || i === 8 ? -F.TL : i === 10 || i === 11 ? F.TL : i === 18 ? -F.TA : i === 19 ? F.TA : 0;
const UP_ARM = .290, FORE = .272, THIGH = .428, SHIN = .414;

/* ---- shared lightweight procedural PBR materials (built once, <15 ms total) ---- */
const M_CLOTH = 0, M_SKIN = 1, M_EYE = 2, M_HAIR = 3, M_LEATHER = 4, M_METAL = 5, M_STRAW = 6, M_PLAID = 7, M_WOOL = 8, M_FACE = 9;
let MATS = null, SKIN_NORM = null;
const applySkinSSS = mat => {
  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
      #if ( NUM_DIR_LIGHTS > 0 )
      {
        float ndl = dot(geometryNormal, directLight.direction);
        vec3 wrapNdl = clamp((vec3(ndl) + vec3(0.45, 0.18, 0.07)) / vec3(1.45, 1.18, 1.07), 0.0, 1.0);
        vec3 sss = max(wrapNdl - vec3(max(ndl, 0.0)), 0.0) * vec3(1.02, 0.56, 0.38);
        float back = pow(clamp(dot(-geometryNormal, directLight.direction), 0.0, 1.0), 2.0);
        float rim = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 2.5);
        reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * (sss * 0.46 + vec3(0.95, 0.44, 0.28) * back * rim * 0.14) * RECIPROCAL_PI;
      }
      #endif`).replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vec3(1.55, 1.4, 1.14); /* a face stays readable under a hat and against the sun, and warm */");
  };
  mat.customProgramCacheKey = () => "olival_valley_skin_sss";
  return mat;
};
function getMaterials() {
  if (MATS) return MATS;
  const h2 = (x, y) => { const n = sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const valN = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), ux), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), ux), uy);
  };
  const mkNorm = (fn, str = 2.0, S = 256) => {
    const H = new Float32Array(S * S), out = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = fn(x, y, x / S, y / S);
    for (let y = 0; y < S; y++) {
      const ym = (y - 1 + S) % S, yp = (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
        const dx = (H[y * S + xp] - H[y * S + xm]) * str, dy = (H[yp * S + x] - H[ym * S + x]) * str;
        const l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
        out[k] = clamp((-dx / l * .5 + .5) * 255, 0, 255);
        out[k + 1] = clamp((-dy / l * .5 + .5) * 255, 0, 255);
        out[k + 2] = clamp((1 / l * .5 + .5) * 255, 0, 255);
        out[k + 3] = 255;
      }
    }
    const t = new T.DataTexture(out, S, S, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  };
  const nCloth = mkNorm((x, y, u, v) => .5 + .22 * sin(x * 1.57) * sin(y * 1.57) + .14 * sin((x + y) * 1.1) + (valN(u * 28, v * 28) - .5) * .22, 2.0);
  const nSkin = SKIN_NORM = mkNorm((x, y, u, v) => .5 + (valN(u * 48, v * 48) - .5) * .32 + (valN(u * 120, v * 120) - .5) * .22, 1.0);
  const nHair = mkNorm((x, y, u, v) => .5 + .34 * sin(u * 6.2832 * 44 + sin(v * 12.566) * 1.4) + (valN(u * 96, v * 8) - .5) * .42, 2.5);
  const nLeather = mkNorm((x, y, u, v) => .5 + (valN(u * 26, v * 26) - .5) * .45 + (valN(u * 68, v * 68) - .5) * .28 + .08 * sin(v * 38 + valN(u * 8, v * 8) * 3), 2.1);
  const nStraw = mkNorm((x, y, u, v) => .5 + .30 * sin(v * 6.2832 * 26) + .24 * sin(u * 6.2832 * 22 + (Math.floor(v * 26) % 2) * 3.1416), 2.3);

  const mCloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .87, metalness: 0, normalMap: nCloth, normalScale: new T.Vector2(.60, .60), side: T.DoubleSide });
  const mSkin = applySkinSSS(new T.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: 0, normalMap: nSkin, normalScale: new T.Vector2(.20, .20) }));

  const mEye = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .22, metalness: 0, clearcoat: .5, clearcoatRoughness: .08, envMapIntensity: .3 });
  /* Shared 256x256 procedural eye texture: left half = warm sclera with soft upper-lid shadow,
     right half = detailed radial iris fibers + dark limbal ring + golden collarette + deep black pupil! */
  {
    const ec = document.createElement("canvas"); ec.width = 512; ec.height = 256;
    const g = ec.getContext("2d");
    /* Left half (u: 0..0.5): warm sclera with natural soft upper-eyelid shadow & faint corner tint */
    const sg = g.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0.0, "#b8a89c");
    sg.addColorStop(0.28, "#e6ddd2");
    sg.addColorStop(0.62, "#f5efe6");
    sg.addColorStop(1.0, "#dfd2c8");
    g.fillStyle = sg; g.fillRect(0, 0, 256, 256);
    /* Right half (u: 0.5..1.0): rich radial iris stroma (tinted cleanly per character by vertex color!) */
    const cx = 384, cy = 128, R = 112;
    g.fillStyle = "#1c1612"; g.fillRect(256, 0, 256, 256);
    const ig = g.createRadialGradient(cx, cy, R * .20, cx, cy, R);
    ig.addColorStop(0.0, "#080605");
    ig.addColorStop(0.38, "#d4c8b8");
    ig.addColorStop(0.76, "#968c82");
    ig.addColorStop(0.90, "#2c241e");
    ig.addColorStop(1.0, "#14100d");
    g.fillStyle = ig; g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.fill();
    /* Crisp radial iris stroma fibers + golden-warm inner collarette */
    for (let i = 0; i < 150; i++) {
      const a = i / 150 * 6.2832, f0 = R * (.34 + h2(i, 1) * .08), f1 = R * (.84 + h2(i, 2) * .10);
      const br = h2(i, 3) > .45;
      g.strokeStyle = br ? `rgba(245,235,215,${.18 + h2(i, 4) * .22})` : `rgba(12,8,6,${.28 + h2(i, 5) * .28})`;
      g.lineWidth = 1.2 + h2(i, 6) * 1.4;
      g.beginPath(); g.moveTo(cx + cos(a) * f0, cy + sin(a) * f0); g.lineTo(cx + cos(a + (h2(i, 7) - .5) * .05) * f1, cy + sin(a + (h2(i, 7) - .5) * .05) * f1); g.stroke();
    }
    /* Deep black pupil + natural upper-eyelid shadow over top of iris */
    const pg = g.createRadialGradient(cx, cy, R * .22, cx, cy, R * .40);
    pg.addColorStop(0, "#040303"); pg.addColorStop(0.84, "#0a0807"); pg.addColorStop(1, "rgba(10,8,7,0)");
    g.fillStyle = pg; g.beginPath(); g.arc(cx, cy, R * .40, 0, 6.2832); g.fill();
    const sh = g.createLinearGradient(0, 10, 0, 145);
    sh.addColorStop(0, "rgba(18,10,8,0.58)"); sh.addColorStop(0.60, "rgba(18,10,8,0.16)"); sh.addColorStop(1, "rgba(18,10,8,0)");
    g.fillStyle = sh; g.fillRect(256, 0, 256, 148);
    const et = new T.CanvasTexture(ec); et.colorSpace = T.SRGBColorSpace; et.anisotropy = 4; et.needsUpdate = true;
    mEye.map = et;
  }
  const mHair = new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .02, normalMap: nHair, normalScale: new T.Vector2(.72, .25), side: T.DoubleSide });
  mHair.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
      #if ( NUM_DIR_LIGHTS > 0 )
      {
        vec3 H = normalize(directLight.direction + geometryViewDir);
        float ndh = max(dot(geometryNormal, H), 0.0);
        float band = pow(ndh, 26.0) * 0.15 + pow(ndh, 6.0) * 0.04;
        reflectedLight.directSpecular += directLight.color * (diffuseColor.rgb * 0.65 + vec3(0.24, 0.20, 0.16)) * band;
      }
      #endif`);
  };
  mHair.customProgramCacheKey = () => "olival_valley_hair_aniso";

  const mLeather = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .06, normalMap: nLeather, normalScale: new T.Vector2(.54, .54) });
  const mMetal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .86 });
  const mStraw = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, normalMap: nStraw, normalScale: new T.Vector2(.72, .72), side: T.DoubleSide });

  /* Crisp woven flannel plaid CanvasTexture (multiplied cleanly by shirt vertex color — kills blocky checker triangles!) */
  const pc = document.createElement("canvas"); pc.width = pc.height = 256;
  const pg = pc.getContext("2d");
  pg.fillStyle = "#f2eee6"; pg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 64) {
    pg.fillStyle = "rgba(42,30,24,0.34)"; pg.fillRect(i, 0, 22, 256); pg.fillRect(0, i, 256, 22);
    pg.fillStyle = "rgba(28,22,20,0.22)"; pg.fillRect(i + 30, 0, 8, 256); pg.fillRect(0, i + 30, 256, 8);
    pg.fillStyle = "rgba(255,244,218,0.28)"; pg.fillRect(i + 48, 0, 3, 256); pg.fillRect(0, i + 48, 256, 3);
  }
  /* Fine diagonal flannel twill threads */
  pg.strokeStyle = "rgba(0,0,0,0.06)"; pg.lineWidth = 1;
  for (let i = -256; i < 512; i += 4) { pg.beginPath(); pg.moveTo(i, 0); pg.lineTo(i + 256, 256); pg.stroke(); }
  const plaidTex = new T.CanvasTexture(pc);
  plaidTex.wrapS = plaidTex.wrapT = T.RepeatWrapping; plaidTex.colorSpace = T.SRGBColorSpace; plaidTex.anisotropy = 4; plaidTex.needsUpdate = true;
  const mPlaid = new T.MeshStandardMaterial({ vertexColors: true, map: plaidTex, roughness: .89, metalness: 0, normalMap: nCloth, normalScale: new T.Vector2(.65, .65), side: T.DoubleSide });

  /* Plush curly Douro sheepskin shearling fleece texture & bumpy curl normal map */
  const nWool = mkNorm((x, y, u, v) => {
    const wx = u * 18 + sin(v * 25.13) * .35, wy = v * 18 + cos(u * 25.13) * .35;
    return .25 + .55 * valN(wx, wy) + .20 * valN(u * 48, v * 48);
  }, 3.2);
  const wc = document.createElement("canvas"); wc.width = wc.height = 256;
  const wg = wc.getContext("2d");
  const wi = wg.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = x / 256, v = y / 256;
    const c1 = valN(u * 20 + sin(v * 25.13) * .35, v * 20 + cos(u * 25.13) * .35);
    const c2 = valN(u * 52, v * 52);
    const lum = clamp((.76 + .32 * c1 + (c2 - .5) * .14) * 255, 0, 255);
    const k = (y * 256 + x) * 4;
    wi.data[k] = lum; wi.data[k + 1] = lum * .99; wi.data[k + 2] = lum * .96; wi.data[k + 3] = 255;
  }
  wg.putImageData(wi, 0, 0);
  const woolTex = new T.CanvasTexture(wc);
  woolTex.wrapS = woolTex.wrapT = T.RepeatWrapping; woolTex.colorSpace = T.SRGBColorSpace; woolTex.anisotropy = 4; woolTex.needsUpdate = true;
  const mWool = new T.MeshStandardMaterial({ vertexColors: true, map: woolTex, roughness: .96, metalness: 0, normalMap: nWool, normalScale: new T.Vector2(.95, .95), side: T.DoubleSide });

  MATS = [mCloth, mSkin, mEye, mHair, mLeather, mMetal, mStraw, mPlaid, mWool];
  return MATS;
}

/* ---- building a body out of rings ---- */
export const along = (tab, y) => { const m = tab.length - 1; let i = 0; while (i < m - 1 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], o = tab[i - 1] || a, e = tab[i + 2] || b, h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return a.slice(1).map((v, k) => { k++; const s0 = (b[k] - o[k]) / (b[0] - o[0] || 1) * h, s1 = (e[k] - a[k]) / (e[0] - a[0] || 1) * h; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * s0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * s1; }); };
const bump = (d, s) => Math.exp(-d * d / (s * s)), wrap = a => Math.atan2(sin(a), cos(a));
export class Body {
  constructor() { this.p = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.mv = []; this.k = new T.Color(); this.w = []; this.line = .014; this.map = null; this.mat = 0; this.cols = new Map(); }
  v(p, col, w, line = this.line, uv) {
    if (this.map) p = this.map(p);
    const m = this.mat, key = m + ":" + (typeof col === "string" ? col : col.getHexString());
    let k = this.cols.get(key);
    if (!k) {
      k = new T.Color(col);
      if (m === M_EYE || m === M_METAL || m === M_FACE) { /* preserve luminous eye/brass and crisp painted face albedo */ }
      else if (m === M_SKIN) { const g = k.r * .3 + k.g * .59 + k.b * .11; k.setRGB(g + (k.r - g) * .90, g + (k.g - g) * .89, g + (k.b - g) * .87).multiplyScalar(.96); }
      else december(k);
      this.cols.set(key, k);
    }
    this.p.push(p[0], p[1], p[2]); this.c.push(k.r, k.g, k.b);
    this.uv.push(uv ? uv[0] : (p[0] * 3.5 + p[2] * 3.5), uv ? uv[1] : p[1] * 3.5);
    this.w.push(line); this.mv.push(m);
    for (let i = 0; i < 4; i++) { this.si.push(w[i] ? w[i][0] : 0); this.sw.push(w[i] ? w[i][1] : 0); }
  }
  grid(m, n, at, W, paint, o = {}) {
    const a0 = o.a0 || 0, a1 = o.a1 === undefined ? 6.283185 : o.a1, L = o.line === undefined ? () => this.line : typeof o.line === "function" ? o.line : () => o.line;
    const A = j => { const t = j / n; let a = lerp(a0, a1, t); if (o.dense) a -= o.dense * sin(a); return a; };
    const uvU = o.uvU || 2.2, uvV = o.uvV || 2.2;
    const P = [], G = [], C = [], U = [];
    for (let i = 0; i <= m; i++) {
      P.push([]); G.push([]); C.push([]); U.push([]);
      for (let j = 0; j <= n; j++) {
        const a = A(j); P[i].push(at(i, a)); G[i].push(W(i, a)); U[i].push(o.uvAt ? o.uvAt(i, a) : [j / n * uvU, i / m * uvV]);
        if (o.soft) C[i].push(paint(i, a));
      }
    }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      const c = o.soft ? 0 : paint(i, (A(j) + A(j + 1)) / 2, j); if (!o.soft && !c) continue;
      const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]];
      for (const [r, s] of o.back ? q.reverse() : q) this.v(P[r][s], o.soft ? C[r][s] : c, G[r][s], L(r), U[r][s]);
    }
    return this;
  }
  tube(rings, n, paint, cap = true, o = {}) {
    const m = rings.length; if (rings[m - 1][0][1] < rings[0][0][1]) { const old = paint; rings = rings.slice().reverse(); paint = (i, a, j) => old(m - 2 - i, a, j); }
    const at = (i, a) => { const r = rings[i], e = r[4] ? r[4](a) : 1; return [r[0][0] + sin(a) * r[1] * e, r[0][1], r[0][2] + cos(a) * r[2] * e]; };
    const W = (i, a) => typeof rings[i][3] === "function" ? rings[i][3](a) : rings[i][3], line = i => rings[i][5] === undefined ? this.line : rings[i][5];
    this.grid(m - 1, n, at, W, paint, Object.assign({ line }, o));
    if (cap) for (const i of [0, m - 1]) for (let j = 0; j < n; j++) {
      const a = j / n * 6.283185, b = (j + 1) / n * 6.283185, col = paint(i ? m - 2 : 0, (a + b) / 2, j); if (!col) continue;
      const w = W(i, a), l = line(i); this.v(at(i, i ? a : b), col, w, l); this.v(at(i, i ? b : a), col, w, l); this.v(rings[i][0], col, w, l);
    }
    return this;
  }
  shape(g, col, x, y, z, bone, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, line) {
    const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, uvA = q.attributes.uv;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)), v = V(0, 0, 0), w = typeof bone === "number" ? [[bone, 1]] : bone;
    for (let i = 0; i < a.count; i++) {
      v.set(a.getX(i) * sx, a.getY(i) * sy, a.getZ(i) * sz).applyMatrix4(m);
      this.v([v.x + x, v.y + y, v.z + z], col, w, line, uvA ? [uvA.getX(i), uvA.getY(i)] : null);
    }
    return this;
  }
  ball(r, col, x, y, z, bone, sx, sy, sz, rx, rz, line, n = 8) { return this.shape(new T.SphereGeometry(r, n, Math.ceil(n * .75)), col, x, y, z, bone, sx, sy, sz, rx, rz, line); }
  box(w, h, d, col, x, y, z, bone, rx, rz, line) { return this.shape(new T.BoxGeometry(w, h, d), col, x, y, z, bone, 1, 1, 1, rx, rz, line); }
  geo(lines = true) {
    const N = this.p.length / 3;
    let hasMulti = false;
    for (let i = 0; i < N; i++) if (this.mv[i] !== 0) { hasMulti = true; break; }

    const raw = new T.BufferGeometry(), A = (g, n, a, s, U) => g.setAttribute(n, new T.BufferAttribute(U ? new Uint16Array(a) : new Float32Array(a), s));
    A(raw, "position", this.p, 3); raw.computeVertexNormals();
    const na = raw.attributes.normal, p = this.p, mp = new Map(), keys = [];
    for (let i = 0; i < N; i++) {
      const k = this.mv[i] + ":" + Math.round(p[i * 3] * 900) + "," + Math.round(p[i * 3 + 1] * 900) + "," + Math.round(p[i * 3 + 2] * 900);
      keys.push(k); let s = mp.get(k); if (!s) mp.set(k, s = [0, 0, 0]);
      s[0] += na.getX(i); s[1] += na.getY(i); s[2] += na.getZ(i);
    }
    const norm = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const s = mp.get(keys[i]), l = Math.hypot(...s) || 1; norm[i * 3] = s[0] / l; norm[i * 3 + 1] = s[1] / l; norm[i * 3 + 2] = s[2] / l; }
    raw.dispose();

    const col = this.c.slice(), dust = new T.Color("#85704f"), q = (x, y, z) => sin(x * 31 + sin(y * 17) * 2) * sin(y * 23 + z * 19);
    for (let i = 0; i < N; i++) {
      const m = this.mv[i], x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], ny = norm[i * 3 + 1];
      if (m === M_EYE || m === M_METAL) continue;
      if (m === M_SKIN || m === M_FACE) {
        const k = 1 + .035 * ny - .065 * Math.max(0, -ny);
        col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; continue;
      }
      if (m === M_HAIR) {
        const k = 1 + .07 * ny - .14 * Math.max(0, -ny);
        col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; continue;
      }
      const low = m === M_LEATHER || m === M_CLOTH || m === M_PLAID || m === M_WOOL ? clamp((.42 - y) / .42, 0, 1) : 0;
      /* soft anatomical cloth occlusion: collar shadow, belt tuck shadow, armpit crease, back-of-knee fold */
      const k = (1 + .08 * ny - .14 * Math.max(0, -ny)) * (1 + .038 * q(x, y, z))
        * (1 - .14 * bump(y - 1.54, .035))
        * (1 - .14 * bump(y - 1.08, .038))
        * (1 - .12 * bump(abs(x) - .175, .026) * bump(y - 1.36, .09))
        * (1 - .09 * bump(y - .505, .045) * smooth((-z - .02) / .06));
      col[i * 3] = lerp(col[i * 3], dust.r, low * .30) * k;
      col[i * 3 + 1] = lerp(col[i * 3 + 1], dust.g, low * .30) * k;
      col[i * 3 + 2] = lerp(col[i * 3 + 2], dust.b, low * .30) * k;
    }

    const g = new T.BufferGeometry();
    if (!hasMulti) {
      A(g, "position", this.p, 3); A(g, "normal", norm, 3); A(g, "uv", this.uv, 2); A(g, "color", col, 3); A(g, "skinIndex", this.si, 4, true); A(g, "skinWeight", this.sw, 4);
    } else {
      const buckets = Array.from({ length: 10 }, () => []);
      for (let t = 0; t < N; t += 3) buckets[this.mv[t] || 0].push(t);
      const P = [], NN = [], UV = [], CC = [], SI = [], SW = [];
      let cursor = 0;
      for (let m = 0; m < buckets.length; m++) {
        const list = buckets[m]; if (!list.length) continue;
        const start = cursor;
        for (const t of list) for (let v = t; v < t + 3; v++) {
          P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]);
          NN.push(norm[v * 3], norm[v * 3 + 1], norm[v * 3 + 2]);
          UV.push(this.uv[v * 2], this.uv[v * 2 + 1]);
          CC.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
          for (let e = 0; e < 4; e++) { SI.push(this.si[v * 4 + e]); SW.push(this.sw[v * 4 + e]); }
          cursor++;
        }
        g.addGroup(start, cursor - start, m);
      }
      A(g, "position", P, 3); A(g, "normal", NN, 3); A(g, "uv", UV, 2); A(g, "color", CC, 3); A(g, "skinIndex", SI, 4, true); A(g, "skinWeight", SW, 4);
    }
    if (!lines) return [g];
    const o = [], fat = [], si = [], sw = [];
    for (let i = 0; i < N; i += 3) if (this.w[i] + this.w[i + 1] + this.w[i + 2] > 0) for (let u = i; u < i + 3; u++) {
      o.push(p[u * 3] + norm[u * 3] * this.w[u], p[u * 3 + 1] + norm[u * 3 + 1] * this.w[u], p[u * 3 + 2] + norm[u * 3 + 2] * this.w[u]);
      fat.push(norm[u * 3] * this.w[u], norm[u * 3 + 1] * this.w[u], norm[u * 3 + 2] * this.w[u]);
      for (let e = 0; e < 4; e++) { si.push(this.si[u * 4 + e]); sw.push(this.sw[u * 4 + e]); }
    }
    const h = new T.BufferGeometry(); A(h, "position", o, 3); A(h, "fat", fat, 3); A(h, "skinIndex", si, 4, true); A(h, "skinWeight", sw, 4);
    return [g, h];
  }
}

/* ---- who looks like what ---- */
const december = c => { const g = c.r * .3 + c.g * .59 + c.b * .11; return c.setRGB(g + (c.r - g) * .72, g + (c.g - g) * .74, g + (c.b - g) * .76).multiplyScalar(.95); };
const SKIN = ["#dda781", "#cc9268", "#b97c52", "#e8be9c", "#9c6642"], SHIRT = ["#ae462c", "#476a8c", "#cfa147", "#66804f", "#7f5a74", "#8f4a5e", "#d8cfba", "#4c7780"], PANT = ["#59616c", "#6b5644", "#3f454d", "#7f7058", "#53593f"], HAIR = ["#342319", "#654326", "#cca660", "#b2afa9", "#1d1816", "#984b26"];
const LOOKS = {
  "You": { skin: 0, shirt: "#ae462c", pant: 1, hat: "straw", hair: 0, plaid: 1, roll: 1, vest: "#3f5c7c", wool: "#e6dabb", tall: 1 }, "Avô António": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, vest: "#4b443c", tache: 1, old: 1 }, "Avó Maria": { fem: 1, skin: 0, shirt: "#3b3d47", pant: 2, hat: "scarf", hair: 3, skirt: "#34343d", apron: "#d9cfc0", old: 1, cloth: "#8a3b3b" },
  "Francisco Ribeiro without hat": { skin: 1, shirt: "#5e7f9a", pant: 1, hat: "hair", hair: 0, vest: "#5b4c39", wool: "#d9cbaa", tall: 1, tache: 1, roll: 1 },
  "Francisco Ribeiro in bed": { skin: 1, shirt: "#dcd3c0", pant: 1, hat: "hair", hair: 0, tall: 1, tache: 1, sad: 1 },
  "Francisco Ribeiro": { skin: 1, shirt: "#5e7f9a", pant: 1, hat: "straw", hair: 0, vest: "#5b4c39", wool: "#d9cbaa", tall: 1, tache: 1, roll: 1 },
  "Padre Anselmo": { skin: 1, shirt: "#26262c", pant: 2, hair: 3, belly: .25 },
  "Tia Albertina": { fem: 1, skin: 1, shirt: "#5d6f8c", pant: 2, hat: "bun", hair: 3, skirt: "#3f3a4a", cloth: "#c98a3c", old: 1 }, "Senhor Albano": { skin: 1, shirt: "#e4ddcd", pant: 1, hat: "cap", hair: 3, apron: "#6b5a44", tache: 1, belly: .3, roll: 1 }, "Dona Teresa": { fem: 1, skin: 0, shirt: "#66804f", pant: 2, hat: "bun", hair: 0, skirt: "#3c4652" }, "Sónia Prates": { fem: 1, skin: 3, shirt: "#a8402f", pant: 2, hat: "long", hair: 4, roll: 1 }, "Senhor Vasconcelos": { skin: 0, shirt: "#f3ebdc", pant: 2, hat: "hair", hair: 3, vest: "#2f3f5a", beard: 1 }, "Dona Amélia": { fem: 1, skin: 1, shirt: "#7f5a74", pant: 2, hat: "bun", hair: 3, skirt: "#4a4152", cloth: "#d9a441" }, "Dr. Henrique": { skin: 0, shirt: "#f5efe0", pant: 2, hat: "hair", hair: 3, vest: "#263c52", tache: 1 }, "Zeca": { skin: 2, shirt: "#d8d2c2", pant: 0, hat: "cap", hair: 4, bib: "#3f5f86", tache: 1, roll: 1 },
  "Zé da Adega": { skin: 1, shirt: "#7f5a74", pant: 1, hat: "cap", hair: 3, belly: .3, tache: 1, nose: 1 }, "Tó Garrafão": { skin: 2, shirt: "#66804f", pant: 1, hat: "bald", hair: 0, belly: .42, beard: 1, nose: 1 }, "Chico Tinto": { skin: 1, shirt: "#8f4a5e", pant: 0, hat: "cap", hair: 3, vest: "#5a4a3a", nose: 1 },
  "Quim Bagaço": { skin: 1, shirt: "#d8d2c2", pant: 3, hat: "straw", hair: 3, belly: .3, beard: 1, nose: 1, vest: "#5a4f42" }, "Adelaide Copinhos": { fem: 1, skin: 1, shirt: "#a5452f", pant: 2, hat: "bun", hair: 3, skirt: "#4a4152", old: 1, nose: 1 },
  "Rafael Seixas": { skin: 1, shirt: "#476a8c", pant: 0, hat: "hair", hair: 4, roll: 1 }, "Mariana Cruz": { fem: 1, skin: 0, shirt: "#8f4a5e", pant: 0, hat: "long", hair: 0, roll: 1 }, "Diogo Leal": { skin: 2, shirt: "#a8402f", pant: 2, hat: "beanie", hair: 4, shorts: 1, roll: 1 }, "Catarina Vale": { fem: 1, skin: 3, shirt: "#66804f", pant: 0, hat: "bun", hair: 1, cloth: "#cfa147" }, "Bruno Pires": { skin: 0, shirt: "#cfa147", pant: 0, hat: "hair", hair: 1, plaid: 1 }, "Sofia Antunes": { fem: 1, skin: 1, shirt: "#7f5a74", pant: 2, hat: "long", hair: 4, roll: 1 },
  "Vera Falcão": { fem: 1, skin: 0, shirt: "#7d4a78", pant: 2, hat: "long", hair: 5, apron: "#e4dccb", roll: 1 }, "Yuki": { skin: 3, shirt: "#47808a", pant: 2, hat: "hair", hair: 4, vest: "#5a4f42" }, "Oona": { fem: 1, skin: 3, shirt: "#476a8c", pant: 1, hat: "beanie", hair: 2, cloth: "#a5452f" }, "Caleb": { skin: 3, shirt: "#a5452f", pant: 0, hat: "cap", hair: 5, plaid: 1, beard: 1 }, "Tane": { skin: 2, shirt: "#66804f", pant: 3, hat: "hair", hair: 4, shorts: 1, roll: 1 },
  "Eilidh": { fem: 1, skin: 3, shirt: "#66804f", pant: 0, hat: "long", hair: 5, plaid: 1, roll: 1 },
  "Finn": { skin: 3, shirt: "#47808a", pant: 1, hat: "hair", hair: 2, beard: 1, shorts: 1, roll: 1 }, "Lena": { fem: 1, skin: 3, shirt: "#cfa147", pant: 0, hat: "long", hair: 2, roll: 1, bib: "#5b7596" }, "Jonas": { skin: 0, shirt: "#66804f", pant: 3, hat: "beanie", hair: 1, beard: 1, cloth: "#a5452f" }, "Malte": { skin: 3, shirt: "#8f4a5e", pant: 0, hat: "straw", hair: 2, shorts: 1, roll: 1 }, "Frieda": { fem: 1, skin: 3, shirt: "#a5452f", pant: 0, hat: "long", hair: 5, bib: "#4f7a5a", roll: 1 }, "Bikram Thapa": { skin: 2, shirt: "#476a8c", pant: 1, hat: "hair", hair: 4, vest: "#39506b" }
};
export function looks(name) {
  if (LOOKS[name]) return LOOKS[name]; let s = 0; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; if (/^v\d/.test(name)) s = s * 7919 % 9973; const r = k => (Math.floor(s / k) % 97) / 97, woman = /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]) || (/\d/.test(name) && s % 2);
  const kid = /^kid/.test(name), grey = (s >> 3) % 6 === 3; /* children wear what children wear: no aprons, no kerchiefs */ if (kid) return { kid: 1, tot: 1, fem: woman, skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5, hair: grey ? 1 : (s >> 3) % 6, hat: woman ? ["long", "bun", "long"][s % 3] : ["hair", "cap", "hair", "hair"][(s >> 1) % 4], roll: 1, plaid: r(11) > .7, skirt: woman && r(17) > .4 ? PANT[(s >> 2) % 5] : 0, shorts: !woman && r(13) > .3 ? 1 : 0, bib: !woman && r(37) > .7 || woman && r(17) <= .4 ? "#55708f" : 0 };
  return { kid: 0, old: grey ? 1 : 0, fem: woman, skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5, hair: kid && grey ? 1 : (s >> 3) % 6, cloth: SHIRT[(s >> 4) % 8], hat: woman ? ["long", "scarf", "straw", "bun"][s % 4] : ["straw", "hair", "cap", "beanie", "hair"][s % 5], roll: r(7) > .4, plaid: r(11) > .7, vest: !woman && r(13) > .66 ? "#5a4f42" : 0, skirt: woman && r(17) > .5 ? PANT[(s >> 2) % 5] : 0, apron: woman && r(19) > .55 ? "#e4dccb" : 0, beard: !woman && !/^kid/.test(name) && r(23) > .6, tache: !woman && !/^kid/.test(name) && r(29) > .6, belly: r(31) > .75 ? .22 : 0, bib: r(37) > .8 ? "#55708f" : 0 };
}
const shade = (c, k) => "#" + new T.Color(c).multiplyScalar(k).getHexString();
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t, 0, 1));

const made = new Map(), lin = c => december(new T.Color(c)), IRIS = ["#784620", "#8c572a", "#5c3618", "#5582a2", "#422714"];
const tan = c => { const k = new T.Color(c), g = k.r * .3 + k.g * .59 + k.b * .11; return k.setRGB(g + (k.r - g) * .84, g + (k.g - g) * .86, g + (k.b - g) * .88); };
const nameSeed = name => { let s = 17; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; return s; };
const build = (L, crowd, seed, how = F.build) => {
  if (L.apron && L.bib) L = Object.assign({}, L, { bib: 0 }); const sk = tan(SKIN[L.skin]), boot = L.tall ? "#5b3e29" : L.shorts ? "#7d5a38" : L.skirt ? "#3a2c27" : "#4a3527";
  const r = how(L, crowd, seed, { skin: sk, hair: new T.Color(L.old && L.hair !== 3 ? "#8f8a82" : HAIR[L.hair]), shirt: lin(L.shirt), pant: lin(PANT[L.pant]), leather: lin("#3f2b1d"), cream: lin("#d9d0bd"), vest: lin(L.vest || "#4b443c"), wool: lin(L.wool || "#e6dabb"), skirt: lin(L.skirt || "#34343d"), apron: lin(L.apron || "#d9cfc0"), bib: lin(L.bib || "#5b7596"), cloth: lin(L.cloth || "#c0503c"), scarf: lin(L.cloth || "#8a3b3b"), beanie: lin(L.cloth || "#c0503c"), cap: lin(L.capc || (L.old ? "#635a4e" : "#55504a")), straw: lin("#e2c993"), boot: lin(boot), sole: lin("#2a2019"), iris: new T.Color(L.eyes || IRIS[L.skin]) });
  return r.next ? r : dressed(r);
};
const dressed = ([g, used]) => [g, used.map(i => getMaterials()[i])];
const shaped = (name, low) => { const id = name + (low ? "~" : ""); let m = made.get(id); if (!m) made.set(id, m = build(looks(name), low, nameSeed(name))); return m; };
/* from far away, and from above, a person has a simple body, near you a fine one. The fine one is built a few milliseconds per picture while the simple one is still shown, and the eight last ones are kept */
let job = null, last = 0; const SIZE = 7.2, eye = V(0, 0, 0), at = V(0, 0, 0), kept = [];
const work = () => { const t = performance.now(); if (!job || t - last < 7) return; last = t; let r; do r = job.g.next(); while (!r.done && performance.now() - t < 2.5); if (r.done) { made.set(job.id, dressed(r.value)); job = null; } };
const keep = (o, name) => { const u = o.userData; for (const k of kept) k.who.delete(o); if (u.coarse) return; let k = kept.find(k => k.name === name); if (k) kept.splice(kept.indexOf(k), 1); else k = { name, who: new Set() }; k.who.add(o); kept.push(k); if (kept.length > 8) { const i = kept.findIndex(k => !k.who.size); if (i >= 0) { const id = kept[i].name; kept.splice(i, 1); if (made.has(id)) { made.get(id)[0].dispose(); made.delete(id); } } } };
const choose = (o, body) => (r, scene, cam) => {
  const u = o.userData; if (u.crowd || !cam.isPerspectiveCamera) return; work(); eye.setFromMatrixPosition(cam.matrixWorld); at.setFromMatrixPosition(o.matrixWorld).y += 1.2;
  const d = eye.distanceTo(at) / cam.projectionMatrix.elements[5], far = u.name === "You" ? SIZE * 2 : SIZE, low = d > (u.coarse ? far : far * 1.15); if (low === u.coarse) return;
  const id = u.name + (low ? "~" : ""); if (!made.has(id)) { if (!job) job = { id, g: build(looks(u.name), low, nameSeed(u.name), F.steps) }; return; }
  u.coarse = low; [body.geometry, body.material] = shaped(u.name, low); keep(o, u.name);
};
/* a straw hat on its own, its brim at the height 0 */
export function strawHat() { const [g, m] = build({ skin: 0, shirt: "#888888", pant: 0, hair: 0, hat: "straw", only: ["straw", "band"] }, 0, 1), o = new T.Mesh(g, m); g.translate(0, -1.794, .01); g.scale(1.15, 1.15, 1.15); o.castShadow = o.receiveShadow = true; return o; }
export function person(name, small = 1, crowd = false) {
  const L = looks(name), near = !crowd && name === "You" || /Ribeiro/.test(name), [g, mats] = shaped(name, !near), o = new T.Group(), fem = L.fem ? 1 : 0, sh = fem ? .168 : L.kid ? .186 : .198;
  const hs = F.HAND[fem ? 1 : L.kid ? 2 : 0]; place(hs); if (!BIND[25]) for (const q of [BROW, LIP]) for (const s of [-1, 1]) BIND.push([s * q[0], q[1], q[2]]); const bones = BIND.map((q, i) => { const x = new T.Bone(), arm = i > 2 && i < 7 || i === 18 || i === 19 || i > 20 && i < 25; x.position.set(arm ? q[0] - Math.sign(q[0]) * (.198 - sh) : q[0], q[1], q[2]); x.rotation.z = LEAN(i); return x; });
  const sk = new T.Skeleton(bones), body = new T.SkinnedMesh(g, mats);
  o.add(...bones); for (const x of bones) x.updateMatrixWorld(); sk.calculateInverses();
  body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.05, 0), 1.85); o.add(body); body.castShadow = body.receiveShadow = true; if (!crowd) body.onAfterRender = choose(o, body);
  o.scale.setScalar(small); o.userData = { bones, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, kid: L.kid ? 1 : 0, fem, sh, name, wide: L.apron || L.skirt ? 1 : 0, sad: L.sad ? 1 : 0, coarse: !near, fist: .3, grip: 0, axis: V(0, 0, 1), hs, size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; head(o, L); pose(o, stand(0, o)); return o;
}

const head = (o, L) => { const k = o.userData.head = L.tot ? 1.5 : L.kid ? 1.3 : L.fem ? 1.14 : 1.15; o.userData.bones[2].scale.setScalar(k); };

export const WEAR = { hat: ["straw", "cap", "beanie", "scarf", "hair", "long", "bun", "bald"], shirt: ["#ae462c", "#476a8c", "#66804f", "#cfa147", "#e0d6c0", "#7f5a74", "#2e2d31", "#8f4a5e"], cut: 5, pant: PANT.length, hair: HAIR.length, skin: SKIN.length, face: 3 };
/* what you wear, for the hands you see through your own eyes: how much lighter or darker than João's skin and red shirt */
export const wearing = { tell: null };
const times = (a, b) => [a.r / b.r, a.g / b.g, a.b / b.b];
export function dress(o, w) {
  const L = LOOKS.You = { sad: w.sad || 0, kid: w.kid || 0, skin: w.skin || 0, shirt: WEAR.shirt[w.shirt || 0], pant: [1, 0, 2, 3, 4][w.pant || 0], hat: WEAR.hat[w.hat || 0], hair: w.hair || 0, plaid: (w.cut || 0) % 4 === 0 ? 1 : 0, roll: 1, tall: 1, vest: !w.cut ? "#3f5c7c" : w.cut === 2 ? "#4b443c" : 0, wool: w.cut ? 0 : "#e6dabb", bib: w.cut === 3 ? "#3f5f86" : 0, beard: w.face === 1 ? 1 : 0, tache: w.face === 2 ? 1 : 0, cloth: WEAR.shirt[((w.shirt || 0) + 3) % 8] }; if (w.hat < 2 || w.hat > 3) L.cloth = 0;
  if (job && /^You~?$/.test(job.id)) job = null; for (const id of ["You", "You~"]) if (made.has(id)) { made.get(id)[0].dispose(); made.delete(id); } if (o) { const m = o.children.find(m => m.isSkinnedMesh); [m.geometry, m.material] = shaped("You", o.userData.coarse);  o.userData.sh = L.kid ? .186 : .198; o.userData.kid = L.kid ? 1 : 0; o.userData.sad = L.sad ? 1 : 0; head(o, L); }
  if (wearing.tell) wearing.tell({ skin: times(tan(SKIN[L.skin]), tan(SKIN[0])), shirt: times(lin(L.shirt), lin(WEAR.shirt[0])), plaid: L.plaid });
}

/* ---- from a pose to the bones ---- */
const P0 = [0, .936, 0, 0, 0, 0, .025, 0, 0, 0, -.216, .882, .042, .216, .882, .042, -.096, .095, .015, 0, .096, .095, -.015, 0, .16];
const E = new T.Euler(), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new T.Matrix4(), QH = new T.Quaternion(), QC = new T.Quaternion(), QF = new T.Quaternion();
const aim = (bone, from, to, pole) => {
  bone.position.copy(from); Y.copy(from).sub(to); if (Y.lengthSq() < 1e-8) Y.set(0, 1, 0); else Y.normalize();
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y));
  if (Z.lengthSq() < 1e-4) { Z.set(abs(Y.z) < .8 ? 0 : 1, 0, abs(Y.z) < .8 ? 1 : 0).addScaledVector(Y, -Y.dot(Z)); }
  Z.normalize(); X.copy(Y).cross(Z); M.makeBasis(X, Y, Z); bone.quaternion.setFromRotationMatrix(M);
};
export function limb(b1, b2, from, to, l1, l2, pole, face = 1) {
  const d = C.copy(to).sub(from), maxL = l1 + l2, softStart = maxL * .984, raw = d.length();
  let l = raw < .05 ? .05 : raw;
  if (l > softStart) { const ex = (l - softStart) / (maxL * .016); l = softStart + maxL * .0148 * (ex / (1 + ex)); }
  if (raw > 1e-6) d.multiplyScalar(1 / raw); else d.set(0, -1, 0);
  const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const k = A.copy(pole).addScaledVector(d, -pole.dot(d));
  if (k.lengthSq() < 1e-4) k.set(0, 0, face).addScaledVector(d, -d.z * face);
  k.normalize();
  const end = B.copy(from).addScaledVector(d, l), mid = from.clone().addScaledVector(d, a).addScaledVector(k, h), pl = k.clone().multiplyScalar(face), e2 = end.clone(), f = from.clone();
  aim(b1, f, mid, pl); aim(b2, mid, e2, pl); return e2;
}
const TB = V(0, 0, 0), PV = V(0, 0, 0), WV = V(0, 0, 0), QG = new T.Quaternion();
/* a hand at the end of the forearm, turned so that its fingers curl around the direction ax (in the person's own space) */
const clasp = (hand, arm, ax, g) => { hand.quaternion.copy(arm.quaternion); Z.set(0, 0, 1).applyQuaternion(arm.quaternion); const side = Z.dot(ax) < 0 ? -1 : 1; Y.set(0, 1, 0).applyQuaternion(arm.quaternion); Z.copy(ax).multiplyScalar(side); const along = Y.dot(Z); if (abs(along) > .82) Z.addScaledVector(Y, -(along - Math.sign(along) * .82)).normalize(); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.copy(Y).cross(Z); M.makeBasis(X, Y, Z); hand.quaternion.slerp(QG.setFromRotationMatrix(M), g); };
/* the ground under somebody who stands at o: u.grade uphill to the front, u.side uphill to the right. pose() then puts each foot on the slope and lets the hips down so that the lower one reaches. on = false: riding, climbing, in a room */
export function slope(o, dt, ground, on = true) {
  const u = o.userData, { x, z } = o.position, a = o.rotation.y, w = u.lay || (u.lay = [1e9, 0, 0, 0, 0]);
  if (!on) w[0] = 1e9, w[3] = w[4] = 0; else if (abs(x - w[0]) + abs(z - w[1]) + abs(a - w[2]) * .3 > .06) { const s = sin(a) * .22, c = cos(a) * .22; w[0] = x; w[1] = z; w[2] = a; w[3] = clamp((ground(x + s, z + c) - ground(x - s, z - c)) / .44, -.45, .45); w[4] = clamp((ground(x + c, z - s) - ground(x - c, z + s)) / .44, -.4, .4); }
  const k = u.side === undefined ? 1 : Math.min(1, dt * 9); u.grade = (u.grade || 0) + (w[3] - (u.grade || 0)) * k; u.side = (u.side || 0) + (w[4] - (u.side || 0)) * k;
}
export function pose(o, p, k = 1) {
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones, shX = u.sh;
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * lerp(1.15, 3.6, u.live * u.live)) /* while walking, hips and arms must not trail behind the feet */, kFoot = Math.max(kBody, u.live * u.live * .92);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : kBody);
  /* on a slope: how much the ground rises to the front (a walk has that in its own steps already) and to the side, and how far the hips go down for it */
  const up = smooth((q[1] - .55) / .2), gz = up * (1 - u.live) * (u.grade || 0), gx = up * (u.side || 0), low = Math.min(0, gx * q[16] + gz * q[18], gx * q[20] + gz * q[22]) * .85; u.low = low;
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .03 + low, q[2]); b[0].quaternion.copy(QH);
  const base = V(q[0], q[1] + .03 + low, q[2]), chest = V(0, .26, 0).applyQuaternion(QH).add(base);
  QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .28, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC);
  b[2].position.copy(V(0, u.fem || u.kid ? .345 : .352, 0).applyQuaternion(QC).add(chest));
  b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  const now = typeof performance === "undefined" ? 0 : performance.now() / 1000, per = 3.1 + u.ph * .3, bl = (now + u.ph * 3.1) % per;
  /* Natural blinks with occasional human double-blink */
  const shut = u.nap ? 1 : bl < .15 ? sin(bl / .15 * 3.1416) : (u.ph > 4.5 && bl > .24 && bl < .38) ? sin((bl - .24) / .14 * 3.1416) * .85 : 0;
  const on = (i, x, y, z) => { b[i].position.set(x, y - 1.59, z).applyQuaternion(b[2].quaternion).multiplyScalar(b[2].scale.x).add(b[2].position); b[i].scale.copy(b[2].scale); b[i].quaternion.copy(b[2].quaternion); };
  const say = u.say || 0, syl = say && Math.max(0, sin(now * 17 + u.ph) * .6 + sin(now * 11.3 + u.ph * 2) * .55) * (sin(now * 2.1 + u.ph) > -.75 ? 1 : 0), open = u.nap ? .04 : say * (.016 + .095 * syl); u.jaw = (u.jaw || 0) + (open - (u.jaw || 0)) * .45; on(16, ...JAW); b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));
  { const want = u.nap ? 0 : u.sad ? -1 : u.mood === undefined ? .35 + .3 * sin(u.ph * 3) : clamp(u.mood, -1, 1), /* working with both hands: a face that looks at the work */ keen = say || u.nap || u.sad ? 0 : u.grip, m = u.feel = u.feel === undefined ? want : u.feel + (want * (1 - .7 * keen) - u.feel) * Math.min(1, k * .35), low = Math.max(0, -m), up = Math.max(0, m), fear = u.fear || 0;
    /* brows go up on the words that matter, and now and then by themselves */ const lift = u.nap ? -.001 : fear * .007 + (say ? .0025 + .005 * smooth(sin(now * 2.7 + u.ph) * 1.4) : .003 * smooth(sin(now * .37 + u.ph * 5) * 3 - 1.6)) - low * .001 - keen * .003, tilt = low * .3 + fear * .22 - keen * .13;
    for (const s of [-1, 1]) { const i = s < 0 ? 25 : 26, c = s < 0 ? 27 : 28; on(i, s * BROW[0], BROW[1] + lift * (s < 0 && !say && !fear ? .5 : 1), BROW[2]); b[i].quaternion.multiply(QH.setFromEuler(E.set(0, 0, -s * tilt)));
      on(c, s * (LIP[0] + .0022 * up - .0015 * fear), LIP[1] - .0012 + .0036 * up - .0085 * low - .085 * .42 * sin(u.jaw), LIP[2] - .001 * up); b[c].quaternion.multiply(QH.setFromEuler(E.set(0, 0, s * (.12 * up - .75 * low)))); }
    on(13, 0, EYE[1], EYE[2]); b[13].quaternion.multiply(QH.setFromEuler(E.set(Math.max(shut, low * .2 - fear * .1, 0) * 1.06, 0, 0))); }
  const g = Math.floor(now * .8 + u.ph), rest = say || g % 3 === 0 ? 0 : 1, ex = rest * sin(g * 7.3) * .2, ey = rest * sin(g * 4.1) * .09; u.ex = (u.ex || 0) + (ex - (u.ex || 0)) * .4; u.ey = (u.ey || 0) + (ey - (u.ey || 0)) * .4; for (const i of [17, 20]) { on(i, i < 18 ? -EYE[0] : EYE[0], EYE[1], EYE[2]); b[i].quaternion.multiply(QH.setFromEuler(E.set(-u.ey, u.ex, 0))); }
  QH.copy(b[0].quaternion); u.grip += ((p.axis ? 1 : 0) - u.grip) * Math.min(1, k * 1.5); if (p.axis) u.axis.copy(p.axis).normalize(); u.fist += ((p.fist === undefined ? .3 : p.fist) - u.fist) * Math.min(1, k * 1.5);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = V(sg * shX, .235, -.008).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]); if (!p.axis) to.y += low; if (u.wide && !p.axis) { /* hands swing beside a skirt or an apron, not through it */ const k = smooth((1.04 - to.y) / .08) * smooth((.24 - to.z) / .06), x = to.x * sg; if (x > .1 && x < .272) to.x = sg * lerp(x, .272, k); }
    const raise = smooth((to.y - sh.y + .22) / .55), reach = smooth((to.z - sh.z - .18) / .35);
    const pl = V(sg * (q[24] + .32 * raise + .18 * reach), lerp(-.35, -1.05, raise), lerp(-1, -.28, raise)).applyQuaternion(QC);
    const a1 = b[3 + s * 2], a2 = b[4 + s * 2], hand = b[21 + s], G = u.grip; let end = limb(a1, a2, sh, to, UP_ARM, FORE, pl, -1); u.hands[s].copy(end);
    if (G > .01) { /* the hand turns until the fingers can close around the thing, and the palm goes where it is held */ for (let n = 0; n < 2; n++) { clasp(hand, a2, u.axis, G); PV.set(-sg * PALM[0], -PALM[1], 0).multiplyScalar(u.hs).applyQuaternion(hand.quaternion); end = limb(a1, a2, sh, WV.copy(to).addScaledVector(PV, -G), UP_ARM, lerp(FORE, REACH, G), pl, -1); } clasp(hand, a2, u.axis, G); } else { const m = u.palm || (u.palm = [0, 0]); m[s] += ((p.palm ? p.palm[s] : 0) - m[s]) * Math.min(1, k * 1.2); hand.quaternion.copy(a2.quaternion); if (m[s]) hand.quaternion.multiply(QF.setFromEuler(E.set(0, sg * m[s], 0))); }
    hand.position.set(0, -REACH, 0).applyQuaternion(a2.quaternion).add(a2.position); const fi = b[18 + s], tips = b[23 + s];
    fi.position.set(0, -JOINT[0] * u.hs, .009).applyQuaternion(hand.quaternion).add(hand.position); fi.quaternion.copy(hand.quaternion).multiply(QF.setFromEuler(E.set(0, 0, -sg * u.fist * 1.05)));
    tips.position.set(0, (JOINT[0] - JOINT[1]) * u.hs, 0).applyQuaternion(fi.quaternion).add(fi.position); tips.quaternion.copy(fi.quaternion).multiply(QF.setFromEuler(E.set(0, 0, -sg * u.fist * 1.25)));
    const hp = V(sg * .094, -.025, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4] + gx * q[16 + s * 4] + gz * q[18 + s * 4], q[18 + s * 4]), kn = V(sg * (p.knees || .09), 0, 1).applyQuaternion(QH), e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn);
    const t = q[19 + s * 4] - Math.atan(gz), F = b[9 + s * 3], N = b[14 + s], yaw = sg * .080 + q[5] * .5 * (1 - u.live); F.position.copy(e); F.quaternion.setFromEuler(E.set(t, yaw, Math.atan(gx), "YXZ")); TB.set(0, -.07, TOE).applyQuaternion(F.quaternion).add(e); const near = 1 - smooth((TB.y - ((p.grade || 0) + gz) * TB.z - gx * TB.x - .035) / .1), turn = t > 0 ? -Math.min(1.05, t) * (.25 + .75 * near) : 0; N.position.copy(TB); N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
  }
}

/* ---- poses ---- (p.fist: 0 open hand, 1.2 closed; p.axis: how the thing lies that both hands hold) */
const ACROSS = V(1, 0, 0), AHEAD = V(0, 0, 1);
export function stand(t, o, look = 1) {
  const p = P0.slice(), i = o.userData.ph, side = ((i % 2) > 1 ? 1 : -1) * (look ? 1 : .35);
  const w = sin(t * .38 + i) * .68 + sin(t * .19 + i * 1.7) * .32, br = sin(t * 1.55 + i);
  const ax = o.userData.fem ? .184 : .212;
  /* Natural contrapposto weight shift (varies subtly per villager so crowds never stand like clones!) */
  /* the weight on one leg: hips to that side and a little higher there, shoulders the other way, the free foot forward and turned out */
  p[0] = side * .034 + w * .016; p[1] = .926 + br * .0045; p[4] = side * .045 + w * .014; p[5] = -side * .1 + w * .03;
  p[6] = .02 + br * .012 + (o.userData.old ? .12 : 0); p[7] = side * .13 - w * .03;
  p[9] = look * .54 * smooth(sin(t * .29 + i * 2) * 1.5) - look * .24; p[8] = .042 * sin(t * .45 + i) - .008 * br;
  /* arms hang loosely, elbows bent, a hand's breadth from the body */
  p[10] = -ax - .012 + p[0] * .5; p[13] = ax + .012 + p[0] * .5; p[11] = .915 + br * .007 + side * .012; p[14] = .915 + br * .007 - side * .012;
  p[12] = .092 - w * .012 - side * .02; p[15] = .092 + w * .012 + side * .02;
  p[16] = -.1 - (side < 0 ? 0 : .025); p[18] = side > 0 ? .1 : -.03; p[20] = .1 + (side > 0 ? 0 : .025); p[22] = side > 0 ? -.03 : .1; p[24] = side > 0 ? .3 : .3; return p;
}
export function jump(o, vy = 0) {
  const p = P0.slice(), up = clamp(vy / 5.5, -1, 1), rise = smooth((up + .2) / 1.2);
  p[1] = .93 + .03 * rise; p[3] = lerp(.14, -.06, rise); p[6] = lerp(.12, .02, rise); p[8] = lerp(.16, -.12, rise);
  p[10] = -.30 - .05 * rise; p[13] = .30 + .05 * rise; p[11] = p[14] = lerp(1.04, 1.20, rise); p[12] = lerp(.12, .22, rise); p[15] = lerp(.16, .08, rise);
  p[16] = -.105; p[17] = lerp(.20, .38, rise); p[18] = lerp(.16, .24, rise); p[19] = lerp(.18, -.22, rise);
  p[20] = .105; p[21] = lerp(.16, .22, rise); p[22] = lerp(-.08, -.26, rise); p[23] = lerp(.28, .55, rise); p[24] = .38; return p;
}
const GAIT = [[0, .68, .3], [.6, .66, .42], [1.3, .61, .63], [1.8, .585, .76], [2.3, .562, .86], [2.8, .545, .95], [3.4, .43, 1.09], [4, .37, 1.25], [5.5, .3, 1.6], [9.4, .215, 2.25], [14, .2, 2.9]];
const gait = v => { let i = 1; while (i < GAIT.length - 1 && v > GAIT[i][0]) i++; const a = GAIT[i - 1], b = GAIT[i], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [smooth((v - 2.6) / 1.7), lerp(a[1], b[1], k), lerp(a[2], b[2], k), clamp((v - 4) / 5.4, 0, 1)]; };
export const paces = v => v / (2 * gait(v)[2]);
export const landing = v => { const [run, D, L] = gait(v); return 2 * L * D * lerp(.42, .38, run); };
const HEEL = .07, BALL = TOE, ANK = .095;
function planted(k, S, front, strike, off, run) {
  const g = front - S * k, land = run ? .22 : .17, lift = lerp(.5, .42, run); if (k < land) { const f = -strike * Math.pow(1 - k / land, 1.4); return [g - HEEL + ANK * sin(f) + HEEL * cos(f), ANK * cos(f) - HEEL * sin(f), f]; }
  const e = clamp((k - lift) / (1 - lift), 0, 1), f = off * (.35 * e * e + .65 * e * e * e); return [g + BALL + ANK * sin(f) - BALL * cos(f), ANK * cos(f) + BALL * sin(f), f];
}
const herm = (a, b, m, w, t) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b + (t3 - t2) * w; };
function swung(k, D, S, front, strike, off, run, fast) {
  const a = planted(1, S, front, strike, off, run), a0 = planted(.98, S, front, strike, off, run), c = planted(0, S, front, strike, off, run), c1 = planted(.02, S, front, strike, off, run), r = (1 - D) / D / .02, m = i => (a[i] - a0[i]) * r, w = i => (c1[i] - c[i]) * r;
  const up = lerp(.075, lerp(.22, .34, fast), run), arc = sin(3.14159 * Math.pow(k, lerp(.52, .76, run))), y = herm(a[1], c[1], Math.min(.35, m(1)), Math.max(-.3, w(1)), k) + up * arc * arc, z = herm(a[0], c[0], clamp(m(0), -.6, .4), clamp(w(0), -.9, 0) * lerp(.5, 1, run), k) - run * .06 * arc;
  const mk = .5, mid = lerp(-.03, .32, run), f = k < mk ? herm(a[2], mid, Math.min(.5, m(2) * mk), -.35 * run - .25, k / mk) : herm(mid, c[2], -.35 * run - .25, 0, (k - mk) / (1 - mk)); return [z, y, f];
}
const shoulder = (p, sg, fem) => { QH.setFromEuler(E.set(p[3], p[5], p[4], "YXZ")); QC.setFromEuler(E.set(p[3] + p[6], p[5] + p[7], p[4] * .28, "YXZ")); const c = V(0, .26, 0).applyQuaternion(QH); return V(sg * (fem ? .168 : .198), .235, -.008).applyQuaternion(QC).add(c).add(V(p[0], p[1] + .03, p[2])); };
export function walk(o, v = 2, grade = o.userData.grade || 0) {
  const u = o.userData, p = P0.slice(), f = u.step % 1, [run, D, L, fast] = gait(v), S = 2 * L * D, calm = smooth(v / 1.7), W = (n, b) => cos(n * 6.28319 * (f - b)), old = u.old;
  const front = S * lerp(.42, .38, run), strike = lerp(.34 * calm, .12, run), off = lerp(.96 * calm, 1.08, run), sides = [];
  for (const s of [0, 1]) { const a = (f + s * .5) % 1, i = 16 + s * 4, [z, y, r] = a < D ? planted(a / D, S, front, strike, off, run) : swung((a - D) / (1 - D), D, S, front, strike, off, run, fast); p[i] = (s ? 1 : -1) * lerp(.082, .058, run); p[i + 2] = z * (0.2 + 0.8 * calm); p[i + 1] = lerp(.095, y + grade * z, 0.25 + 0.75 * calm); p[i + 3] = r * calm - Math.atan(grade) * (a < D ? 1 : .5); sides.push([a, p[i + 2], p[i + 1]]); }
  const mid = D * .5; p[1] = lerp(lerp(.928, .916, calm) + lerp(.004, .022, calm) * W(2, mid + .005), lerp(.908, .898, fast) - lerp(.032, .042, fast) * W(2, mid + .01), run) - old * .012;
  p[0] = -lerp(.024 * calm, .014, run) * W(1, mid); p[4] = lerp(.045 * calm, .042, run) * W(1, mid - .06); p[5] = lerp(.11 * calm, .18, run) * W(1, .02); p[7] = -p[5] - lerp(.11 * calm, .22, run) * W(1, .04);
  p[3] = lerp(.02 + .025 * calm, lerp(.11, .21, fast), run) + clamp(grade, -.5, .5) * .22; p[6] = .025 + .016 * W(2, .06) + run * .035 + old * .15; p[2] = 0;
  /* Vestibulo-ocular head stabilization: keeps gaze smoothly level while torso pitches & twists underneath */
  p[8] = -(p[3] + p[6]) * .48 - .010 * W(2, .10); p[9] = -(p[5] + p[7] * .66);
  let roof = 9; for (const [a, z, y] of sides) if (a < D || a > .93) { const d = z - p[2]; roof = Math.min(roof, y + Math.sqrt(Math.max(.2, .705 - d * d))); } if (p[1] > roof - .010) { const e = p[1] - roof + .010; p[1] -= (e > .024 ? e - .012 : e * e / .048) * (1 - run * .78); }
  for (const s of [0, 1]) { const sg = s ? 1 : -1, ph = s ? 0 : .5, c = W(1, ph + .03), d = W(1, ph + .075), al = lerp(-.03 + .36 * calm * c, lerp(-.30, -.46, fast) + lerp(.58, .82, fast) * c, run), el = lerp(.18 + .22 * calm * (.5 + .5 * d), lerp(1.42, 1.62, fast) + .34 * d, run), h = shoulder(p, sg, u.fem), a2 = al + el, i = 10 + s * 3;
    /* Natural biomechanical arm arc: forward swing curves gently inward toward sternum instead of rigid piston plane! */
    const crossIn = Math.max(0, c) * lerp(.022 * calm, .062, run);
    p[i] = h.x + sg * (lerp(.022, .036, run) - crossIn); p[i + 1] = h.y - UP_ARM * cos(al) - FORE * cos(a2); p[i + 2] = h.z + UP_ARM * sin(al) + FORE * sin(a2); }
  p[24] = lerp(.17, .15, run); p.fist = lerp(.32, .95, run); p.live = 1; p.grade = grade; return p;
}
export function scale(at, sway = 0, lean = 0) {
  /* Dynamic schist terrace wall climb: engaged core, active chest pull over slab, head looking up at coping stones */
  const p = P0.slice();
  p[0] = sway * .07; p[1] = .905 + .018 * abs(sway) + .02 * lean; p[2] = -.04 - .025 * lean;
  p[3] = .12 + lean * 1.15; p[4] = -sway * .07; p[6] = -.04 + .06 * lean; p[7] = sway * .12;
  p[8] = -.30 - lean * .42; p[9] = sway * .14;
  at.forEach((q, i) => { const n = [10, 13, 16, 20][i]; p[n] = q[0]; p[n + 1] = q[1]; p[n + 2] = q[2]; });
  p[19] = p[23] = .22; p[24] = .82; p.knees = 1.12; p.live = 1; return p;
}
const clamp01 = x => Math.max(0, Math.min(1, x));
export const grip = (p, b, d, a, c) => { for (const [i, k] of [[13, a], [10, c]]) { p[i] = b.x + d.x * k; p[i + 1] = b.y + d.y * k; p[i + 2] = b.z + d.z * k; } p.fist = 1.25; p.axis = d; return p; };
/* the body behind the stick, for you and for everybody who picks (Samuel, 30 December 2026): feet apart, knees soft, elbows down, and shoulders and hips turn into the blow. u: seconds since the blow began, below 0 while you only hold it; it lands after .17 */
export function brace(p, d, u, side = 1) {
  const k = u < 0 ? 0 : u < .09 ? -smooth(u / .09) : u < .17 ? -1 + 2 * smooth((u - .09) / .08) : 1 - smooth((u - .17) / .33), s = side * k;
  p[1] -= .035 + .02 * Math.max(0, k); p[2] += .03 * k; p[3] = .05 + .10 * k; p[5] = .16 * s; p[7] = .20 * s; p[8] = -.3 * Math.max(0, d.y) - .05 * k; p[9] = -.2 * s;
  p[16] = -.17; p[18] = -.14; p[20] = .17; p[22] = .17; p[24] = .06; return p;
}
export function beat(o, t, k, feet) {
  /* Athletic two-handed overhead olive pole swing: hips coil & drive forward ahead of shoulders, clean forward strike zone! */
  const p = feet || stand(t, o, 0), late = d => k < .52 + d ? smooth((k - d) / .5) : 1 - Math.pow(clamp01((k - .62 - d) / .13), 1.7), hip = late(-.05), up = late(.005), arm = late(.035), q = Math.max(0, k - .78), hit = q > 0 ? Math.exp(-q * 16) * sin(q * 60) * (1 - smooth(q / .22)) : 0, low = 1 - up;
  const b = V(lerp(.21, .16, up), lerp(.98, 1.12, up) + hit * .025, lerp(.38, .28, up)), d = V(lerp(-.16, -.05, arm), 1, lerp(.62, .24, arm) - hit * .08).normalize(); grip(p, b, d, .06, .42);
  p[2] = lerp(.075, -.072, hip); p[1] -= .042 * (1 - hip) + .016 * hit; p[0] = lerp(-.030, .034, hip); p[5] = lerp(.22, -.26, hip); p[3] = lerp(.13, -.09, up); p[6] = lerp(.12, -.13, up) + hit * .035; p[7] = lerp(.12, -.24, up); p[8] = -.32 + .09 * low + hit * .04; p[9] = lerp(-.18, .20, hip); p[24] = .50;
  if (!feet) { p[16] = -.14; p[18] = .22; p[20] = .17; p[22] = -.24; p[21] = lerp(.15, .095, hip); p[23] = lerp(.55, .05, hip); p[19] = lerp(0, -.12, hip); } return { p, b, d };
}
export function chop(o, t, k) {
  /* Full-body hoe swing: staggered athletic stance, torso coil up, forceful downward drive & elastic soil rebound! */
  const p = stand(t, o, 0), up = k < .54 ? smooth(k / .48) : 1 - Math.pow(clamp01((k - .57) / .16), 1.85), q = Math.max(0, k - .73), jar = q > 0 ? Math.exp(-q * 15) * sin(q * 48) : 0;
  const a = lerp(-.68, 1.92, up) + jar * .08, b = V(lerp(.05, .14, up), lerp(.86, 1.16, up) + jar * .02, lerp(.36, .37, up)), d = V(.05 * up, sin(a), cos(a)).normalize();
  grip(p, b, d, .06, .44); p[1] -= .12 * (1 - up) + jar * .015; p[2] = lerp(-.10, -.03, up);
  p[3] = lerp(.50, -.08, up); p[5] = lerp(.12, -.16, up); p[6] = lerp(.30, -.06, up); p[7] = lerp(.08, -.14, up); p[8] = lerp(-.08, .10, up); p[9] = 0;
  p[16] = -.16; p[18] = -.18; p[20] = .16; p[22] = .25; p[24] = .58; return { p, b, d };
}
export function shaker(o, t, on, feet) { const p = feet || stand(t, o, 0), j = on ? .012 : 0, b = V(.22 + sin(t * 71) * j, .96 + sin(t * 83) * j, .14), d = V(-.1, 1, .45).normalize(); grip(p, b, d, .08, .50); p[1] -= .045; p[3] = .03; p[6] = -.04 + sin(t * 77) * j * .8; p[8] = -.38; if (!feet) { p[16] = -.18; p[18] = .2; p[20] = .18; p[22] = -.16; } p[24] = .60; return { p, b, d }; }
export function push(o, v) { const p = walk(o, v); p[1] = .83; p[3] = .72; p[6] = .35; p[8] = -.35; p[2] = -.12; for (const i of [10, 13]) { p[i] = i === 10 ? -.21 : .21; p[i + 1] = .38; p[i + 2] = .64; } p.axis = ACROSS; p.fist = 1.2; return p; }
export function lift(o, t, k, v = 0, tip = 0) {
  const go = v > .3, p = go ? walk(o, v) : stand(t, o, 0), y = p[1], liftC = smooth(k);
  if (go) { p[1] = y - .045; p[3] += .12; p[6] += .06; }
  else { p[1] = lerp(.64, .89, liftC); p[2] = lerp(-.16, -.04, liftC); p[3] = lerp(.76, .14, liftC); p[16] = -.16; p[18] = .26; p[20] = .17; p[22] = -.24; p[21] = .11; p[24] = .46; }
  p[6] = lerp(.32, .10, liftC) - .14 * tip; p[8] = lerp(-.08, .15, liftC) + .10 * tip;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * lerp(.17, .22, liftC); p[i + 1] = lerp(.22, 1.08 + (go ? (y - .92) * .75 : 0), liftC) + .16 * tip; p[i + 2] = lerp(.55, .44, liftC) + .10 * tip; }
  p.axis = ACROSS; p.fist = 1.2; return p;
}
export function cast(o, t, k) {
  /* Athletic olive-net cast: deep hip-coiled windup -> sweeping forward launch -> grounded follow-through */
  const p = stand(t, o, 0), w = smooth(k / .52) * (1 - smooth((k - .58) / .38)), up = smooth((k - .60) / .40) * (1 - smooth((k - 1.32) / .85)), end = smooth((k - 1.32) / .85);
  p[1] = .92 - .13 * w + .025 * up; p[2] = -.11 * w + .11 * up; p[3] = .24 * w + .08 * up; p[5] = -.38 * w + .14 * up;
  p[6] = .18 * w - .12 * up; p[7] = -.46 * w + .18 * up; p[8] = -.10 * up + .08 * end; p[9] = .24 * w - .10 * up;
  p[16] = -.16; p[18] = .26; p[20] = .17; p[22] = -.24; p[23] = .48 * up; p[21] = .095 + .055 * up; p[24] = .44;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, x = s * .15, y = 1.00, z = .32; p[i] = lerp(lerp(x, x + .24, w), s * .42, up); p[i + 1] = lerp(lerp(y, .70, w), 1.48, up); p[i + 2] = lerp(lerp(z, .10, w), .58, up); if (end) { p[i] = lerp(p[i], s * .21, end); p[i + 1] = lerp(p[i + 1], .89, end); p[i + 2] = lerp(p[i + 2], .065, end); } }
  p.axis = ACROSS; p.fist = lerp(1.2, .2, up); return p;
}
export function tug(o, t, k) {
  /* Grounded net haul: weight shifts back into heels as hands heave the olive-laden corner in */
  const p = stand(t, o, 0), pull = smooth(k);
  p[1] = lerp(.68, .75, pull); p[2] = lerp(-.12, -.20, pull); p[3] = lerp(.70, .38, pull);
  p[6] = lerp(.32, .16, pull); p[8] = lerp(-.16, -.26, pull);
  p[16] = -.16; p[18] = .24; p[20] = .17; p[22] = -.24; p[23] = .26; p[24] = .44;
  for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * lerp(.15, .18, pull); p[i + 1] = lerp(.22, .62, pull); p[i + 2] = lerp(.54, .34, pull); }
  p.axis = ACROSS; p.fist = 1.25; return p;
}
export function fill(o, t, f, far) { const p = stand(t, o, 0), down = smooth(1 - abs(f - .12) / .12), lift = smooth((f - .2) / .26) * (1 - smooth((f - .76) / .2)), pour = smooth((f - .5) / .1) * (1 - smooth((f - .72) / .08)); p[1] = .52; p[2] = -.1; p[3] = lerp(.5 + .1 * down, .2, lift); p[5] = lerp(0, .3, lift); p[6] = lerp(.32, .12, lift); p[7] = lerp(0, far ? .75 : .5, lift); p[8] = .12; p[16] = -.14; p[18] = .3; p[20] = .14; p[21] = .16; p[22] = -.42; p[23] = 1.1; const x = lerp(0, far ? .56 : .52, lift), y = lerp(.13 - .05 * down, .66, lift), z = lerp(.65, far ? .02 : .42, lift); for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, g = .09 + .07 * pour + .08 * Math.max(0, 1 - f / .1); p[i] = x + s * g * (lift > .5 && far ? .6 : 1); p[i + 1] = y + .04 * pour; p[i + 2] = z + (lift > .5 ? s * -.05 : 0); } p.fist = 0.9; return { p, x, y, z, held: f > .16 && f < .66, pour: f > .52 && f < .72 }; }
export function bend(o, k) {
  /* Natural knee-flex bucket pickup (athletic squat + hip counterbalance, not a rigid waist hinge!) */
  const p = stand(0, o, 0), b = smooth(1 - abs(k - .5) * 2.1);
  p[1] = lerp(.93, .67, b); p[2] = -.15 * b; p[3] = .62 * b; p[6] = .04 + .28 * b; p[8] = -.14 * b;
  p[16] = -.13; p[18] = .14 * b; p[20] = .13; p[22] = -.14 * b; p[24] = .30;
  for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * lerp(.21, .26, b); p[i + 1] = lerp(.89, .46, b); p[i + 2] = lerp(.07, .38, b); }
  p.axis = AHEAD; p.fist = lerp(.4, 1.2, smooth(k * 2)); return p;
}
export function tip(o, k) {
  /* Grounded two-hand bucket pour: hips brace back, shoulders lift & rotate smoothly as olives tumble out */
  const p = stand(0, o, 0), up = smooth(k / .24) * (1 - smooth((k - .84) / .16)), t = smooth((k - .26) / .3) * (1 - smooth((k - .8) / .08)), x = 0, y = lerp(.72, 1.08, up), z = lerp(.30, .52, up);
  p[1] -= .035 * up; p[2] = -.05 * up - .03 * t; p[3] = .08 * up + .12 * t; p[6] = .07 + .14 * t; p[7] = -.08 * t; p[8] = .18 + .08 * t;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .21; p[i + 1] = y + (s < 0 ? -.09 : .03) + .06 * t; p[i + 2] = z - .09 + (s < 0 ? -.10 * t : 0); }
  p[16] = -.14; p[18] = .18; p[20] = .14; p[22] = -.14; p[24] = .62; p.axis = ACROSS; p.fist = 1.2; return { p, x, y, z, tilt: t * 2.05 };
}
/* what hands do in a conversation: left x y z, right x y z, how far each palm turns up, fingers closed, chest turned, head tilted. A phrase takes one of them, the next phrase another one */
const SAYS = [[-.225, .92, .10, .25, 1.10, .35, 0, 1.15, .12, -.06, 0], [-.23, 1.05, .33, .23, 1.07, .34, 1.1, 1.1, .12, 0, -.03], [-.225, .92, .10, .05, 1.25, .195, 0, 0, .2, -.05, .05], [-.05, 1.0, .24, .16, 1.15, .36, .5, .15, .5, -.05, .04], [-.35, 1.10, .26, .35, 1.12, .26, 1.3, 1.3, .08, .02, -.05], [-.225, .92, .10, .42, 1.17, .28, 0, .7, .1, .16, 0], [-.26, 1.10, .33, .09, 1.0, .25, 1.1, .4, .15, .07, .02]],
  HEARS = [[-.045, .955, .205, .035, .97, .225, .3, .3, .55, 0, .04], [-.222, .92, .10, .222, .915, .10, 0, 0, .35, .04, 0], [-.222, .92, .10, .222, .915, .10, 0, 0, .35, -.05, .05]];
const spoken = new Array(11).fill(0), nth = (n, i, m) => { const x = sin(n * 12.99 + i * 7.31) * 43758.5; return Math.floor((x - Math.floor(x)) * m); };
export function talk(o, t, mine) {
  const u = o.userData, p = stand(t, o, 0), i = u.ph, on = u.say > .1, L = on ? SAYS : HEARS, len = on ? 1.9 : 6.5, q = t / len + i, n = Math.floor(q), pick = n => { const a = nth(n, i, L.length); return a === nth(n - 1, i, L.length) ? (a + 1) % L.length : a; }, a = L[pick(n - 1)], b = L[pick(n)], w = smooth((q - n) * len / .55);
  for (let j = 0; j < 11; j++) spoken[j] = lerp(a[j], b[j], w);
  /* the stressed words: hands and head go down a little together */ const beat = on ? Math.pow(Math.max(0, sin(t * 5.6 + i)), 3) * (sin(t * 1.1 + i) > -.5 ? 1 : .2) : 0, out = u.kid ? .92 : u.fem ? .96 : 1;
  p[10] = spoken[0] * out; p[11] = spoken[1] - beat * .035 * smooth((spoken[1] - .95) * 12); p[12] = spoken[2]; p[13] = spoken[3] * out; p[14] = spoken[4] - beat * .035 * smooth((spoken[4] - .95) * 12); p[15] = spoken[5];
  p[6] += on ? .035 : .015; p[7] = spoken[9] + .03 * sin(t * .9 + i); p[8] = on ? .03 + .06 * beat - .02 * sin(t * .8 + i) : .02 + .05 * smooth(sin(t * 1.25 + i) * 3 - 1.9) * (1 + sin(t * 7)); p[9] = spoken[10] - spoken[9] * .8 + .05 * sin(t * .7 + i) - (mine ? .01 : 0);
  p[24] = .3; p.palm = [spoken[6], spoken[7]]; p.fist = spoken[8]; return p;
}
/* somebody with the net in their hands, you or a worker: f from 0 to 1 through the four corners of unfolding ("open") or the four pulls of folding */
export const netting = (o, t, f, what) => { const k = Math.abs(Math.sin(f * 4 * Math.PI)); return lift(o, t, what === "open" ? .25 + .3 * k : .25 + .75 * k); };
export function scoop(o, t, f = (t * .8) % 1) {
  /* Grounded one-knee olive scoop: natural spine curl down to heap, sweeping inward two-hand lift, head tracks olives -> bucket! */
  const p = stand(t, o, 0), k = f < .5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1), gather = sin(k * 3.1416);
  p[1] = .52 + .02 * k; p[2] = -.10 + .02 * k; p[3] = .48 - .14 * k; p[6] = .32 - .12 * k; p[8] = .22 - .18 * k;
  p[16] = -.14; p[18] = .30; p[20] = .14; p[21] = .16; p[22] = -.42; p[23] = 1.1;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * (.14 - .055 * gather); p[i + 1] = lerp(.14, .54, k); p[i + 2] = lerp(.60, .48, k) + .04 * gather; }
  p[7] = lerp(-.22, .28, k); p[10] += lerp(-.14, .18, k); p[13] += lerp(-.14, .18, k); p[24] = .38; p.fist = lerp(.75, .2, k); return p;
}
const laden = (o, v, w) => { const p = walk(o, v); p[1] -= .03 * w; p[0] *= 1 + .5 * w; p[4] *= 1 + .9 * w; p[5] *= 1 - .25 * w; p[7] *= 1 - .7 * w; p[16] -= .02 * w; p[20] += .02 * w; p[3] += .05 * w; return p; };
export function yoke(o, v) { const p = v > .2 ? laden(o, v, 1) : stand(o.userData.ph, o, 0); p[10] = -.48; p[13] = .48; p[11] = 1.46 + (p[1] - .93) - p[4] * .4; p[14] = 1.46 + (p[1] - .93) + p[4] * .4; p[12] = p[15] = .04; p[6] = .1; p[8] = -.12; p[24] = 1; p.axis = ACROSS; p.fist = 1.2; return p; }
export function buckets(o, v, n = 2) {
  const go = v > .2, p = go ? laden(o, v, .8) : stand(o.userData.ph, o, 0), s = go ? sin(o.userData.step * 6.283) : 0, c = go ? cos(o.userData.step * 12.566) : 0, f = n === 1 ? p[10] : 0, g = p[11], h = p[12];
  p[10] = -.29 + p[0]; p[13] = .29 + p[0]; p[11] = p[14] = .86 + (p[1] - .92) * .8 - .014 * c; p[12] = .035 + s * .075; p[15] = .035 - s * .075; p[6] = .11;
  if (n === 1) { p[4] += .12; p[7] -= .06; p[13] = .31; p[10] = f - .16; p[11] = g + .12; p[12] = h * .85; } p.axis = AHEAD; p.fist = 1.25; return p;
}
export function carryCrate(o, v) { const go = v > .2, p = go ? laden(o, v, .5) : stand(o.userData.ph, o, 0), d = p[1] - .93, bob = go ? cos(o.userData.step * 12.566) * .012 : 0; p[6] = -.04; p[8] = .09; p[10] = -.29 + p[0]; p[13] = .29 + p[0]; p[11] = p[14] = 1.03 + d - bob; p[12] = p[15] = .35; p[24] = .82; p.axis = AHEAD; p.fist = 1.1; return p; }
export function bike(o, a) { const p = P0.slice(); p[1] = .93; p[2] = -.22; p[3] = .24; p[6] = .2; p[8] = -.24; p[10] = -.272; p[13] = .272; p[11] = p[14] = 1.02; p[12] = p[15] = .255; p[4] = .025 * sin(a); for (const s of [0, 1]) { const w = a + s * 3.1416, i = 16 + s * 4; p[i] = s ? .125 : -.125; p[i + 1] = .405 + cos(w) * .15; p[i + 2] = .015 + sin(w) * .15; p[i + 3] = .12 - .22 * sin(w); } p.axis = AHEAD; p.fist = 1.2; return p; }
export function sit(o, t, shake = 0) {
  const p = P0.slice(), i = o.userData.ph || 0, j = sin(t * 31) * .008 * shake, br = sin(t * 1.5 + i) * .005;
  p[1] = .52 + j; p[2] = -.10; p[3] = -.07; p[4] = .018 * sin(t * .35 + i); p[6] = .14 + br * 2;
  p[10] = -.18; p[13] = .18; p[11] = .88 + j + br; p[14] = .90 + j + br; p[12] = .38; p[15] = .42;
  p[16] = -.16; p[20] = .16; p[17] = p[21] = .13; p[18] = .44; p[22] = .40;
  p[9] = .34 * sin(t * .52 + i); p[8] = -.04 + .03 * sin(t * .7 + i); p[24] = .26; return p;
}
/* on the tractor: both hands on the wheel, turn -1 to 1 */
const RIM = V(0, .62, .78);
export function steer(o, t, shake = 0, turn = 0) {
  const p = sit(o, t, shake); for (const [i, a] of [[10, 2.9], [13, .24]]) { const k = a + turn * .75; p[i] = cos(k) * .19; p[i + 1] = .80 + sin(k) * .118; p[i + 2] = .34 + sin(k) * .148; } p[4] -= turn * .05; p.axis = RIM; p.fist = 1.2; return p;
}
export function doze(o, t, k, h = 0) {
  const p = stand(t, o, 0), a = smooth(Math.min(1, k)), b = smooth(Math.max(0, k - 1)), br = sin(t * 1.5) * .014, mid = (i, s, l) => { p[i] = lerp(lerp(p[i], s, a), l, b); }, y = h || .1;
  mid(0, 0, 0); mid(1, y + .04, y + .03); mid(2, -.1, 0); mid(3, h ? .08 : -.22, -1.5); mid(4, 0, 0); mid(6, .16, -.03 + br); mid(8, h ? .12 : .05, .16); mid(9, 0, h ? .25 : .12);
  mid(10, h ? -.32 : -.34, -.05); mid(11, y + (h ? .06 : .02), y + .22 + br * 2); mid(12, h ? -.06 : -.42, -.2); mid(13, h ? .32 : .34, h ? .32 : .13); mid(14, y + (h ? .06 : .02), y + (h ? .06 : .08)); mid(15, h ? -.06 : -.42, h ? -.2 : -.68); mid(24, .5, .9);
  for (const i of [16, 20]) { const s = i === 16 ? -1 : 1; mid(i, s * .13, s * .12); mid(i + 1, .08, y + (s > 0 && !h ? .02 : .05)); mid(i + 2, h ? .4 : .56, h ? .78 : s < 0 ? .62 : .84); mid(i + 3, 0, h ? -.8 : s < 0 ? -.3 : -1.25); }
  const l = sin(Math.min(1, k) * 3.1416); p[3] += .42 * l; p[2] -= .1 * l; return p;
}
/* half sitting in bed against the pillows, hands on the blanket. say: he lifts one hand while he speaks */
export function abed(o, t, say = 0) {
  const p = P0.slice(), br = sin(t * 1.35), w = say * smooth(sin(t * .8) * 1.6), c = Math.pow(Math.max(0, sin(t * .23)), 40) * (1 - say); /* now and then he coughs */
  p[0] = 0; p[1] = .68; p[2] = 0; p[3] = -.80 + c * .12 * sin(t * 16); p[4] = 0; p[6] = .16 + br * .016 + c * .1; p[8] = .34 + .03 * sin(t * .5) + say * .05 * sin(t * 2.6); p[9] = .10 + .06 * sin(t * .37);
  p[10] = -.20; p[11] = .985 + br * .006; p[12] = .30; p[13] = lerp(.13, .25, w); p[14] = lerp(1.0, 1.18, w) + br * .006 + w * .03 * sin(t * 4.1); p[15] = lerp(.26, .34, w); p[24] = .5; p.fist = .35;
  for (const [i, s] of [[16, -1], [20, 1]]) { p[i] = s * .12; p[i + 1] = .65; p[i + 2] = .84; p[i + 3] = -1.15; } return p;
}
export function mount(o, t, v) {
  /* Lively donkey riding: hips & torso absorb the trot rhythm smoothly while hands hold the reins steady! */
  const p = P0.slice(), g = clamp(v / 9, 0, 1), j = v ? sin(t * 9.5) : 0, j2 = v ? cos(t * 4.75) : 0;
  p[1] = .52 - .010 * j; p[3] = .05 + .12 * g + .022 * j; p[4] = .028 * g * j2; p[6] = .07 - .025 * j;
  p[10] = -.11; p[13] = .11; p[11] = p[14] = .84 - .008 * j; p[12] = p[15] = .42 + .016 * j;
  p[16] = -.35; p[20] = .35; p[17] = p[21] = -.06; p[18] = p[22] = .50; p[19] = p[23] = -.12;
  p[8] = -.06 - .08 * g; p[9] = v ? .09 * sin(t * .5) : .32 * sin(t * .48); p[24] = .44; p.fist = 1.2; return p;
}
export function sell(o, t) {
  /* Warm Douro market vendor: natural shoulder-height beckoning wave & lively bottle-presenting gestures */
  const p = stand(t, o), f = (t * .16 + o.userData.ph) % 1;
  if (f < .4) {
    const w = smooth(f * 10) * (1 - smooth((f - .33) * 14)), sw = sin(t * 7.5);
    p[10] = -.19; p[11] = 1.06; p[12] = .28;
    p[13] = lerp(.23, .36 + .05 * sw, w); p[14] = lerp(.90, 1.56 + .04 * cos(t * 7.5), w); p[15] = lerp(.07, .24 + .04 * sw, w);
    p[4] -= .02 * w; p[7] = -.08 * w; p[8] = -.07 * w; p[24] = .34; p.palm = [.5, -1.25 * w];
  } else {
    const g = sin(t * 2.2) * .5 + .5;
    p[10] = lerp(-.25, -.1, g); p[13] = lerp(.27, .14, g); p[11] = 1.10 + .07 * sin(t * 4.2); p[14] = 1.10 - .06 * sin(t * 4.2);
    p[12] = p[15] = .34; p[6] = .11; p[8] = .14; p[9] = .28 * sin(t * .8); p[24] = .30; p.palm = [1.05, .5 + .5 * g];
  }
  p.fist = .15;
  return p;
}
export function toil(o, t) {
  const p = stand(t, o, 0), a = t * 2.6;
  p[10] = -.16; p[13] = .16; p[11] = 1.07 + .11 * sin(a); p[14] = 1.07 + .11 * sin(a + 3.14);
  p[12] = .36 + .08 * cos(a); p[15] = .36 + .08 * cos(a + 3.14);
  p[3] = .11; p[6] = .11 + .02 * sin(a * 2); p[7] = .12 * sin(a); p[8] = .12 + .03 * cos(a); p[9] = -.05 * sin(a); p[24] = .32; p.fist = 0.7; return p;
}
export function drink(o, t) {
  const p = stand(t, o), f = (t * .11 + o.userData.ph) % 1, w = smooth(f * 9) * (1 - smooth((f - .24) * 11));
  p[13] = lerp(.21, .06, w); p[14] = lerp(1.06, 1.56, w); p[15] = lerp(.29, .24, w);
  p[6] -= .05 * w; p[8] -= .24 * w; p[10] = -.21; p[11] = .96; p[12] = .02; p[24] = .28; p.fist = 0.9; return p;
}
export function cheer(o, t) {
  const p = stand(t, o, 0), c = abs(sin(t * 5.6)), s2 = sin(t * 5.6);
  p[1] += .034 * c; p[4] = .03 * s2; p[6] = -.05 * c; p[8] = -.10 - .05 * c;
  p[10] = -.22 - .08 * c; p[11] = 1.24 + .22 * c; p[12] = .26;
  p[13] = .24 + .09 * c; p[14] = 1.38 + .26 * c; p[15] = .22;
  p[24] = .46; return p;
}
export function ring(o, t, ear) {
  const p = stand(t, o, 0), br = sin(t * 1.4 + o.userData.ph);
  if (ear) { p[13] = .15; p[14] = 1.56 + .005 * br; p[15] = .10; p[7] = -.10; p[4] += .02; p[8] = .03 * sin(t * 1.7); p[24] = .34; }
  else { p[13] = .09; p[14] = 1.18 + .005 * br; p[15] = .32; p[10] = -.16; p[11] = 1.04; p[12] = .22; p[6] += .05; p[8] = .30; p[9] = 0; p[24] = .26; }
  p.fist = 0.9; return p;
}
export function hold(o, t, v, left) { const p = v > .2 ? walk(o, v) : stand(t, o), i = left ? 10 : 13; p[i] = left ? -.32 : .32; p[i + 1] = left ? 1.06 : 1.16; p[i + 2] = .15; p.fist = 1.15; return p; }
