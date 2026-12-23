/* Olival: the people. Realistic procedural 3D characters with true human proportions (~7.4 heads tall),
   sculpted anatomical torsos/shoulders/glutes/limbs/hands, tailored layered PBR clothing, sculpted faces,
   and smooth soft-IK posing. 100% pure JS code — zero external model or texture files. */
import * as T from "./three.full.js?v=146";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos, abs = Math.abs;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12), 13 eyelids, 14 15 toes, 16 jaw, 17 irises */
const EYE = [.0345, 1.734, .0745], EYE_R = .0116, TOE = .115, JAW = [0, 1.680, -.010];
const BIND = [
  [0, .96, 0], [0, 1.22, 0], [0, 1.59, 0],
  [-.198, 1.455, -.008], [-.212, 1.170, -.014],
  [.198, 1.455, -.008], [.212, 1.170, -.014],
  [-.094, .935, 0], [-.096, .508, .004], [-.096, .095, 0],
  [.094, .935, 0], [.096, .508, .004], [.096, .095, 0],
  [0, EYE[1], EYE[2]], [-.096, .025, TOE], [.096, .025, TOE], JAW, [0, EYE[1], EYE[2]]
];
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
        vec3 sss = max(wrapNdl - vec3(max(ndl, 0.0)), 0.0) * vec3(1.08, 0.44, 0.24);
        float back = pow(clamp(dot(-geometryNormal, directLight.direction), 0.0, 1.0), 2.0);
        float rim = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 2.5);
        reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * (sss * 0.46 + vec3(0.95, 0.34, 0.18) * back * rim * 0.26) * RECIPROCAL_PI;
      }
      #endif`);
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

  const mEye = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .03, metalness: 0, clearcoat: 1.0, clearcoatRoughness: .018, reflectivity: 1.0 });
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
const SKIN = ["#dda781", "#cc9268", "#b97c52", "#e8be9c", "#9c6642"], SHIRT = ["#ae462c", "#476a8c", "#cfa147", "#66804f", "#7f5a74", "#bd7443", "#d8cfba", "#4c7780"], PANT = ["#59616c", "#6b5644", "#3f454d", "#7f7058", "#53593f"], HAIR = ["#342319", "#654326", "#cca660", "#b2afa9", "#1d1816", "#984b26"];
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
  if (LOOKS[name]) return LOOKS[name]; let s = 0; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; if (/^v\d/.test(name)) s = s * 7919 % 9973; const r = k => (Math.floor(s / k) % 97) / 97, woman = /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]) || (/\d/.test(name) && s % 2);
  return { kid: /^kid/.test(name) ? 1 : 0, fem: woman, skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5, hair: (s >> 3) % 6, cloth: SHIRT[(s >> 4) % 8], hat: woman ? ["long", "scarf", "straw", "bun"][s % 4] : ["straw", "hair", "cap", "beanie", "hair"][s % 5], roll: r(7) > .4, plaid: r(11) > .7, vest: !woman && r(13) > .66 ? "#5a4f42" : 0, skirt: woman && r(17) > .5 ? PANT[(s >> 2) % 5] : 0, apron: woman && r(19) > .55 ? "#e4dccb" : 0, beard: !woman && !/^kid/.test(name) && r(23) > .6, tache: !woman && !/^kid/.test(name) && r(29) > .6, belly: r(31) > .75 ? .22 : 0, bib: r(37) > .8 ? "#55708f" : 0 };
}
const shade = (c, k) => "#" + new T.Color(c).multiplyScalar(k).getHexString();
const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t, 0, 1));

/* realistic adult head (~25.0 cm chin-to-crown, width-to-height 0.69): [y, half-width, front-z, back-z] */
const HEAD = [
  [1.586, .048, .042, -.042], [1.600, .036, .072, -.026], [1.608, .032, .084, -.022],
  [1.624, .052, .093, -.034], [1.646, .068, .095, -.054], [1.670, .078, .097, -.074],
  [1.694, .084, .098, -.090], [1.718, .087, .098, -.102], [1.742, .087, .098, -.109],
  [1.768, .085, .099, -.113], [1.796, .082, .093, -.112], [1.824, .071, .073, -.096],
  [1.846, .048, .041, -.064], [1.858, .003, -.004, -.016]
];
/* True anatomical torso profiles: [y, half-width, z-center (natural S-spine), front-depth, back-depth]
   Smooth rounded glutes flowing seamlessly into upper thigh, high anatomical waistband (1.075),
   natural waist taper, graceful sloping trapezius into rounded deltoids (ZERO boxy football shoulder pads!). */
const TRUNK_M = [
  [.820, .086, -.005, .070, .076], /* tapers seamlessly into inner thighs (zero horizontal seat step!) */
  [.855, .142, -.009, .098, .112], /* lower gluteal fold */
  [.905, .170, -.013, .106, .120], /* natural rounded glutes */
  [.960, .176, -.010, .112, .118], /* greater trochanter / hip */
  [1.020, .170, -.005, .112, .112], /* iliac crest */
  [1.075, .160, 0, .110, .104],    /* trouser waistband / belt */
  [1.115, .163, .004, .114, .102], /* shirt blousing gather above belt */
  [1.170, .162, .006, .114, .102], /* natural waist */
  [1.245, .176, .003, .122, .112], /* lower ribcage / lats */
  [1.330, .190, -.002, .130, .120], /* chest / pectorals */
  [1.400, .190, -.006, .120, .118], /* axillary chest shelf */
  [1.448, .172, -.009, .100, .104], /* smooth clavicle curve into deltoid */
  [1.488, .138, -.010, .084, .088], /* graceful fuller trapezius slope */
  [1.538, .094, -.009, .068, .072], /* grounded collar base */
  [1.574, .065, -.007, .058, .060]  /* natural neck base */
];
const TRUNK_F = [
  [.820, .088, -.006, .070, .078],
  [.855, .146, -.010, .098, .114],
  [.908, .178, -.015, .106, .124], /* natural feminine glute curve */
  [.965, .186, -.012, .110, .122], /* hip curve */
  [1.022, .170, -.005, .105, .110],
  [1.075, .146, .002, .100, .098], /* natural waistband */
  [1.125, .140, .006, .100, .094], /* slender waist */
  [1.180, .144, .006, .102, .094],
  [1.255, .158, .002, .114, .104], /* underbust */
  [1.330, .168, -.002, .130, .110], /* sculpted bust line */
  [1.395, .164, -.006, .110, .108], /* upper chest */
  [1.445, .148, -.009, .090, .094], /* graceful narrow feminine shoulder */
  [1.488, .120, -.009, .076, .080], /* slender trapezius */
  [1.536, .084, -.008, .062, .066], /* grounded feminine collar base */
  [1.572, .057, -.007, .052, .054]
];
const LINE = {
  short: [[0, 1.804], [.48, 1.798], [.86, 1.782], [1.14, 1.746], [1.30, 1.712], [1.44, 1.718], [1.56, 1.742], [1.78, 1.732], [2.02, 1.676], [2.42, 1.640], [3.15, 1.634]],
  long: [[0, 1.810], [.45, 1.802], [.82, 1.778], [1.08, 1.738], [1.28, 1.714], [1.45, 1.720], [1.58, 1.744], [1.82, 1.720], [2.12, 1.654], [3.15, 1.618]],
  up: [[0, 1.806], [.50, 1.796], [.90, 1.774], [1.22, 1.736], [1.50, 1.742], [1.88, 1.696], [2.40, 1.658], [3.15, 1.652]],
  ring: [[0, 1.868], [.85, 1.868], [1.16, 1.768], [1.32, 1.710], [1.44, 1.718], [1.56, 1.742], [1.78, 1.732], [2.02, 1.676], [2.42, 1.640], [3.15, 1.634]],
  scarf: [[0, 1.802], [.48, 1.792], [.84, 1.760], [1.06, 1.700], [1.18, 1.646], [1.36, 1.610], [3.15, 1.604]]
};

/* ---- 512x512 procedural portrait face texture (100% pure JS Canvas2D, cached once per character) ---- */
function makeFaceMat(L, skinHex, hairHex, wide, big, fem, seed) {
  getMaterials();
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d");
  const base = new T.Color(skinHex);
  { const lum = base.r * .3 + base.g * .59 + base.b * .11; base.setRGB(lum + (base.r - lum) * .90, lum + (base.g - lum) * .89, lum + (base.b - lum) * .87).multiplyScalar(.96); }
  const rgb = (col, a = 1) => { const k = new T.Color(col); return `rgba(${Math.round(k.r * 255)},${Math.round(k.g * 255)},${Math.round(k.b * 255)},${a})`; };
  const srgb = col => "#" + col.getHexString();
  const rnd = n => { const x = sin(seed * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
  const ax = a => (.5 + a / 6.2831853) * 512;
  const hy = y => (1 - (y - 1.586) / (1.858 - 1.586)) * 512;

  /* 1. Exact neck-matched base skin */
  g.fillStyle = srgb(base); g.fillRect(0, 0, 512, 512);

  /* 2. Artistic 3-zone Mediterranean facial undertone (warm golden brow, rosy vascular cheeks/nose, cooler lower jaw) */
  const rad = (x, y, r0, r1, c0, c1) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r1, 0, 6.2832); g.fill(); };
  /* Warm sun-kissed forehead & crown */
  rad(256, hy(1.792), 6, 86, "rgba(235,178,118,0.16)", "rgba(235,178,118,0)");
  /* Rosy malar cheeks & warm sun-weathered nasal bridge */
  const blushStr = fem ? .28 : L.nose ? .32 : .21;
  for (const s of [-1, 1]) {
    rad(ax(s * .58), hy(1.708), 4, 52, `rgba(196,72,54,${blushStr})`, "rgba(196,72,54,0)");
    rad(ax(s * .85), hy(1.668), 4, 38, "rgba(110,64,46,0.11)", "rgba(110,64,46,0)"); /* subtle cheek hollow contour */
  }
  rad(256, hy(1.698), 2, 24, `rgba(198,74,52,${L.nose ? .40 : .17})`, "rgba(198,74,52,0)");
  /* Subtle warm-golden nasal dorsum, brow-bone, cheekbone & jawline highlights + soft nasal-side depth shading */
  g.save();
  g.filter = "blur(4px)";
  for (const s of [-1, 1]) {
    g.strokeStyle = "rgba(88,46,30,0.20)"; g.lineWidth = 6.5; g.lineCap = "round";
    g.beginPath(); g.moveTo(ax(s * .105 * (big / wide)), hy(1.740)); g.quadraticCurveTo(ax(s * .115 * (big / wide)), hy(1.718), ax(s * .142 * (big / wide)), hy(1.696)); g.stroke();
    /* Subtle supraorbital brow-bone light catch above eyebrow arch */
    rad(ax(s * .38), hy(1.766), 2, 18, "rgba(255,242,222,0.14)", "rgba(255,242,222,0)");
  }
  g.restore();
  rad(256, hy(1.718), 1, 14, "rgba(255,242,220,0.18)", "rgba(255,242,220,0)");
  rad(256, hy(1.696), 1, 10, "rgba(255,244,224,0.22)", "rgba(255,244,224,0)");
  for (const s of [-1, 1]) rad(ax(s * .56), hy(1.716), 2, 24, "rgba(255,238,215,0.16)", "rgba(255,238,215,0)");
  rad(256, hy(1.626), 2, 20, "rgba(255,238,216,0.14)", "rgba(255,238,216,0)"); /* chin tip highlight */

  /* 3. Organic skin pores, subtle sun-tan mottling & natural Mediterranean freckles */
  for (let i = 0; i < 1600; i++) {
    const px = 110 + rnd(i * 3 + 1) * 292, py = 105 + rnd(i * 3 + 2) * 380;
    const warm = rnd(i * 3 + 3);
    g.fillStyle = warm > .52 ? `rgba(118,68,42,${.025 + warm * .035})` : `rgba(255,236,212,${.02 + warm * .03})`;
    g.fillRect(px, py, 1.3 + warm * 1.4, 1.3 + warm * 1.4);
  }
  if (!L.old && (L.skin === 0 || L.skin === 3)) {
    for (let i = 0; i < 42; i++) {
      const fx = ax((rnd(i + 500) - .5) * 1.1), fy = hy(1.692 + rnd(i + 600) * .036);
      g.fillStyle = `rgba(135,76,44,${.07 + rnd(i + 700) * .08})`;
      g.beginPath(); g.arc(fx, fy, 1.0 + rnd(i + 800) * 1.1, 0, 6.2832); g.fill();
    }
  }

  /* 4. Orbital ambient occlusion, upper-lid crease & gentle infraorbital tear-trough */
  for (const s of [-1, 1]) {
    const ex = ax(s * .415), ey = hy(EYE[1]);
    rad(ex, ey - 3, 4, 24, "rgba(74,40,28,0.22)", "rgba(74,40,28,0)");
    rad(ex - s * 11, ey - 1, 2, 16, "rgba(68,36,26,0.20)", "rgba(68,36,26,0)"); /* medial bridge pocket */
    /* Soft upper-lid fold crease */
    g.strokeStyle = "rgba(82,44,30,0.26)"; g.lineWidth = 2.0; g.lineCap = "round";
    g.beginPath(); g.moveTo(ex - s * 14, ey - 5); g.quadraticCurveTo(ex, ey - 14, ex + s * 15, ey - 5); g.stroke();
    /* Subtle lower-lid tear-trough shadow (stronger on older characters) */
    g.strokeStyle = `rgba(88,48,38,${L.old ? .28 : .13})`; g.lineWidth = L.old ? 3.2 : 2.2;
    g.beginPath(); g.moveTo(ex - s * 11, ey + 11); g.quadraticCurveTo(ex + s * 1, ey + 16, ex + s * 14, ey + 11); g.stroke();
  }

  /* 5. Crisp sculpted nose shading: nostril openings, alar-facial crease, subnasal shadow & philtrum */
  const nScale = big / wide;
  rad(256, hy(1.685), 2, 18 * nScale, "rgba(76,40,26,0.22)", "rgba(76,40,26,0)");
  for (const s of [-1, 1]) {
    /* Soft warm anatomical nostril cavity (blended cleanly so it never looks like harsh black dots!) */
    g.save();
    g.filter = "blur(1.2px)";
    g.translate(ax(s * .094 * nScale), hy(1.6868));
    g.rotate(s * -.35);
    g.fillStyle = "rgba(44,22,16,0.62)";
    g.beginPath(); g.ellipse(0, 0, 4.0 * big, 2.3 * big, 0, 0, 6.2832); g.fill();
    g.restore();
    /* Delicate curved alar crease wrapping around nostril wing */
    g.strokeStyle = "rgba(86,46,32,0.34)"; g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(ax(s * .145 * nScale), hy(1.698));
    g.quadraticCurveTo(ax(s * .185 * nScale), hy(1.691), ax(s * .142 * nScale), hy(1.684));
    g.stroke();
  }
  /* Philtrum center hollow + twin subtle highlight columns */
  g.strokeStyle = "rgba(92,50,36,0.18)"; g.lineWidth = 3.2;
  g.beginPath(); g.moveTo(256, hy(1.684)); g.lineTo(256, hy(1.671)); g.stroke();
  g.strokeStyle = "rgba(255,238,218,0.15)"; g.lineWidth = 1.6;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(ax(s * .038), hy(1.683)); g.lineTo(ax(s * .048), hy(1.671)); g.stroke(); }

  /* 6. Pixel-sharp realistic lips (Cupid's bow, darker upper vermilion, fuller warm lower lip, recessed parting seam & corner dimples) */
  const lipW = .305 * (fem ? .96 : 1.0), mY = hy(1.6650), sad = L.sad ? 4.2 : -2.2;
  const xL = ax(-lipW), xR = ax(lipW);
  const upCol = new T.Color(skinHex).lerp(new T.Color(fem ? "#9e3b38" : "#87473c"), fem ? .56 : .28);
  const loCol = new T.Color(skinHex).lerp(new T.Color(fem ? "#b8554e" : "#9c594b"), fem ? .48 : .24);
  /* Soft outer vermilion feather glow */
  g.save();
  g.filter = "blur(2.5px)";
  g.fillStyle = rgb(loCol, .38);
  g.beginPath(); g.ellipse(256, mY + 1, (xR - xL) * .52, 9.0, 0, 0, 6.2832); g.fill();
  g.filter = "blur(0.7px)";
  /* Upper lip with sculpted Cupid's bow */
  g.fillStyle = rgb(upCol, .84);
  g.beginPath();
  g.moveTo(xL, mY + sad * .55);
  g.bezierCurveTo(xL + 10, mY - 7.0, 248, mY - 10.8, 251, mY - 8.2);
  g.quadraticCurveTo(256, mY - 5.4, 261, mY - 8.2);
  g.bezierCurveTo(264, mY - 10.8, xR - 10, mY - 7.0, xR, mY + sad * .55);
  g.quadraticCurveTo(256, mY + 1.6, xL, mY + sad * .55);
  g.closePath(); g.fill();
  /* Lower lip fuller cushion */
  g.fillStyle = rgb(loCol, .82);
  g.beginPath();
  g.moveTo(xL + 2, mY + sad * .55);
  g.quadraticCurveTo(256, mY + 1.3, xR - 2, mY + sad * .55);
  g.bezierCurveTo(xR - 8, mY + 11.2, xL + 8, mY + 11.2, xL + 2, mY + sad * .55);
  g.closePath(); g.fill();
  g.filter = "none";
  /* Delicate hydration sheen on center lower lip & fine vertical lip texture lines */
  rad(256, mY + 5.6, 1, 10, "rgba(255,232,220,0.20)", "rgba(255,232,220,0)");
  g.strokeStyle = "rgba(85,32,26,0.12)"; g.lineWidth = .85;
  for (let i = -5; i <= 5; i++) {
    g.beginPath(); g.moveTo(256 + i * 3.4, mY + 1.5); g.lineTo(256 + i * 3.6, mY + 8.0 - abs(i) * .6); g.stroke();
  }
  /* Crisp recessed mouth parting seam & subtle corner commissure dimples */
  g.strokeStyle = "rgba(58,24,20,0.62)"; g.lineWidth = 1.6; g.lineCap = "round";
  g.beginPath(); g.moveTo(xL, mY + sad * .65); g.quadraticCurveTo(256, mY + 1.4, xR, mY + sad * .65); g.stroke();
  for (const s of [-1, 1]) rad(ax(s * (lipW + .018)), mY + sad * .65, 1, 7, "rgba(72,36,28,0.28)", "rgba(72,36,28,0)");
  /* Soft mentolabial crease shadow tucked directly beneath lower lip */
  g.filter = "blur(2.5px)";
  g.strokeStyle = "rgba(76,40,28,0.24)"; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(240, hy(1.649)); g.quadraticCurveTo(256, hy(1.645), 272, hy(1.649)); g.stroke();
  g.restore();

  /* 7. Soft blurred weathered creases: wide outward-sweeping nasolabial folds, forehead expression furrows & crow's feet */
  const age = L.old ? 1.0 : L.hair === 3 ? .70 : L.kid ? 0 : .16;
  if (age > .1) {
    g.save();
    for (const s of [-1, 1]) {
      /* Wide outward-curving soft nasolabial fold (NEVER cuts straight down through mouth corners!) */
      g.filter = "blur(3.2px)";
      g.strokeStyle = `rgba(74,38,24,${.28 * age})`; g.lineWidth = 3.4 + age * 1.4; g.lineCap = "round";
      g.beginPath();
      g.moveTo(ax(s * .19), hy(1.693));
      g.quadraticCurveTo(ax(s * .38), hy(1.678), ax(s * .45), hy(1.656));
      g.stroke();
      g.strokeStyle = `rgba(255,235,212,${.14 * age})`; g.lineWidth = 3.0;
      g.beginPath();
      g.moveTo(ax(s * .22), hy(1.696));
      g.quadraticCurveTo(ax(s * .41), hy(1.681), ax(s * .48), hy(1.659));
      g.stroke();
      /* Subtle crow's feet fanning gently from outer eye corners */
      if (age > .45) {
        g.filter = "blur(1.2px)";
        g.strokeStyle = `rgba(78,42,28,${.24 * age})`; g.lineWidth = 1.25;
        for (const dy of [-5, 0, 5]) {
          g.beginPath(); g.moveTo(ax(s * .59), hy(1.732) + dy * .4); g.lineTo(ax(s * .73), hy(1.732) + dy * 1.5); g.stroke();
        }
      }
    }
    /* Soft forehead expression furrows & gentle glabella crease */
    if (age > .45) {
      g.filter = "blur(1.6px)";
      g.strokeStyle = `rgba(80,44,30,${.21 * age})`; g.lineWidth = 1.6;
      for (const fy of [1.773, 1.783, 1.792]) {
        g.beginPath(); g.moveTo(ax(-.42), hy(fy) + 2); g.quadraticCurveTo(256, hy(fy) - 2, ax(.42), hy(fy) + 2); g.stroke();
      }
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(ax(s * .055), hy(1.762)); g.lineTo(ax(s * .042), hy(1.747)); g.stroke(); }
    }
    g.restore();
  }

  /* 8. Velvety male 5-o'clock beard stubble & cool lower-jaw follicle undertone */
  if (!fem && !L.kid && !L.old && L.hair !== 2) {
    const stCol = new T.Color(hairHex);
    const stAlpha = L.beard ? .28 : L.tall ? .15 : .10;
    g.save();
    g.filter = "blur(7px)";
    g.fillStyle = rgb(stCol, stAlpha);
    g.beginPath();
    g.moveTo(ax(-1.12), hy(1.694));
    g.quadraticCurveTo(ax(-.62), hy(1.674), 256, hy(1.682));
    g.quadraticCurveTo(ax(.62), hy(1.674), ax(1.12), hy(1.694));
    g.lineTo(ax(1.06), hy(1.602));
    g.quadraticCurveTo(256, hy(1.588), ax(-1.06), hy(1.602));
    g.closePath(); g.fill();
    g.filter = "blur(0.6px)";
    /* Fine soft micro-follicle stipple (organic velvet texture, zero harsh pepper dots!) */
    g.fillStyle = rgb(stCol, stAlpha * .68);
    for (let i = 0; i < 900; i++) {
      const a = (rnd(i + 2000) - .5) * 2.02;
      const yTop = 1.674 + .018 * abs(a) + (abs(a) < .24 ? .008 : 0);
      const y = 1.600 + rnd(i + 3000) * (yTop - 1.600);
      if (abs(a) < .32 && y > 1.655 && y < 1.674) continue;
      g.fillRect(ax(a), hy(y), .9, .9);
    }
    g.restore();
  }

  /* 9. Photorealistic multi-stroke painted eyebrows (feathered inner head, arched body, tapered tail) */
  const browHex = L.old ? "#b7b3aa" : shade(hairHex, .76);
  const bThick = fem || L.kid ? .72 : L.old ? 1.25 : 1.0;
  g.lineCap = "round";
  for (const s of [-1, 1]) {
    /* Soft brow-bone hair shadow bed */
    g.save();
    g.filter = "blur(2.5px)";
    g.strokeStyle = rgb(browHex, .35); g.lineWidth = 6.5 * bThick;
    g.beginPath();
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, A = lerp(.16, .63, t);
      const by = 1.755 + (L.sad ? .007 * (1 - A / .46) : 0) + .0045 * sin((A - .16) * 4.2) - .0055 * smooth((A - .50) / .28);
      if (k === 0) g.moveTo(ax(s * A), hy(by)); else g.lineTo(ax(s * A), hy(by));
    }
    g.stroke();
    g.filter = "none";
    /* 42 fine individual directional eyebrow hairs per brow */
    for (let k = 0; k < 42; k++) {
      const t = k / 41, A = lerp(.15, .64, t);
      const by = 1.755 + (L.sad ? .007 * (1 - A / .46) : 0) + .0045 * sin((A - .16) * 4.2) - .0055 * smooth((A - .50) / .28);
      const spread = (rnd(k + (s > 0 ? 4100 : 4200)) - .5) * .0055 * bThick * (1 - .55 * t);
      const x0 = ax(s * A), y0 = hy(by + spread);
      const len = (4.5 + 3.2 * sin(t * 3.1416)) * bThick;
      const ang = t < .18 ? -1.15 : lerp(-.55, .28, t);
      g.strokeStyle = rgb(browHex, .52 + .35 * sin(clamp(t, .05, .95) * 3.1416));
      g.lineWidth = 1.15 + .45 * bThick * (1 - t * .5);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + s * cos(ang) * len, y0 + sin(ang) * len); g.stroke();
    }
    g.restore();
  }

  /* 10. Soft under-jaw shadow (fades cleanly back to base skin at neck join y=1.586 so ZERO collar seam!) & hairline blend */
  const chinSh = g.createLinearGradient(0, hy(1.620), 0, 512);
  chinSh.addColorStop(0, "rgba(56,30,18,0)");
  chinSh.addColorStop(0.55, "rgba(56,30,18,0.16)");
  chinSh.addColorStop(1, "rgba(56,30,18,0)");
  g.fillStyle = chinSh; g.fillRect(0, hy(1.620), 512, 512 - hy(1.620));
  if (L.hat && L.hat !== "bald") {
    const hl = g.createLinearGradient(0, 0, 0, hy(1.792));
    hl.addColorStop(0, rgb(hairHex, .92));
    hl.addColorStop(.78, rgb(hairHex, .65));
    hl.addColorStop(1, rgb(hairHex, 0));
    g.fillStyle = hl; g.fillRect(0, 0, 512, hy(1.792));
  }

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
  return applySkinSSS(new T.MeshStandardMaterial({
    vertexColors: true, map: tex, roughness: .50, metalness: 0,
    normalMap: SKIN_NORM, normalScale: new T.Vector2(.18, .18)
  }));
}

function build(L, crowd, seed = 1) {
  if (L.apron && L.bib) L = Object.assign({}, L, { bib: 0 });
  const b = new Body(), skin = SKIN[L.skin], pant = PANT[L.pant], hair = HAIR[L.hair], shirt = L.shirt, dark = shade(shirt, .74), fem = L.fem, belly = L.belly || 0, F = cos, H = [[2, 1]], leg = L.bib || pant, one = i => [[i, 1]];
  const blush = mix(skin, "#c95843", .30), lipCol = mix(skin, "#9e3b35", fem ? .68 : .44), lipLow = mix(skin, "#b54f46", fem ? .58 : .36);
  const stubble = mix(skin, hair, fem || L.old || L.kid || L.hair === 2 ? 0 : L.tall ? .25 : .17);
  const noseRed = L.nose ? mix(skin, "#b84435", .42) : mix(skin, "#c9624c", .12);
  const shadowSkin = mix(skin, "#6a3a26", .32);

  /* ---- 1. ANATOMICAL TORSO (ASYMMETRIC FRONT/BACK S-SPINE, SCULPTED GLUTES, WAIST, PECS/BUST, BLOUSED SHIRT) ---- */
  const body = fem ? TRUNK_F : TRUNK_M, n = crowd ? 10 : 28;
  const ys = crowd
    ? [.820, .87, .93, .99, 1.05, 1.09, 1.16, 1.26, 1.37, 1.45, 1.525, 1.574]
    : [.820, .855, .895, .94, .99, 1.04, 1.068, 1.092, 1.118, 1.155, 1.20, 1.25, 1.30, 1.35, 1.40, 1.445, 1.482, 1.515, 1.545, 1.574];
  const spine = y => { const c = smooth((y - 1.03) / .24), h = smooth((y - 1.55) / .08); return h > 0 ? [[1, 1 - h * .60], [2, h * .60]] : c <= 0 ? one(0) : c >= 1 ? one(1) : [[0, 1 - c], [1, c]]; };

  const torsoPt = (y, a, k = 0) => {
    const [rx0, zc, df0, db0] = along(body, clamp(y, .820, 1.574));
    const sa = sin(a), ca = cos(a), A = abs(wrap(a));
    const sq = smooth((y - 1.18) / .24) * (1 - smooth((y - 1.44) / .08));
    const corner = 1 + .020 * sq * (sin(2 * a) ** 2);
    const blouse = (!L.bib && !L.skirt) ? .0085 * bump(y - 1.112, .036) * (1 + .25 * sin(a * 7 + .4)) : 0;
    const bel = belly ? belly * .145 * bump(y - 1.17, .15) * Math.max(0, ca) ** 1.2 : 0;
    const pec = !fem && !crowd ? .011 * bump(y - 1.355, .048) * bump(A - .52, .38) * Math.max(0, ca) : 0;
    const bust = fem && !crowd ? .020 * bump(y - 1.325, .052) * bump(A - .48, .36) * Math.max(0, ca) : 0;
    const glute = !crowd ? .008 * bump(y - .915, .058) * bump(abs(wrap(a - 3.1416)) - .52, .46) * Math.max(0, -ca) : 0;
    const spineDip = !crowd ? -.006 * bump(y - 1.22, .16) * bump(abs(wrap(a - 3.1416)), .24) : 0;
    const fold = !crowd && y > 1.08 && y < 1.46 ? .0026 * sin(a * 6 + y * 22) + .0014 * cos(a * 9 - y * 16) : 0;
    const rx = (rx0 + k + blouse) * corner + fold;
    const rz = ((ca >= 0 ? df0 : db0) + k + blouse * .85) * corner + bel + pec + bust + glute + spineDip + fold;
    return [sa * rx, y, zc + ca * rz];
  };

  /* Build torso grid: trousers pelvis (M_CLOTH, y < 1.068) + woven shirt trunk (M_PLAID or M_CLOTH, y >= 1.092) */
  const pantYs = ys.filter(y => y <= 1.068);
  b.mat = M_CLOTH;
  b.grid(pantYs.length - 1, n, (i, a) => torsoPt(pantYs[i], a), i => spine(pantYs[i]), (i, a) => {
    const y = (pantYs[i] + pantYs[i + 1]) / 2, wa = abs(wrap(a));
    if (!crowd && y > .90 && wa < .09) return shade(leg, .84); /* trouser fly seam */
    if (!crowd && !L.skirt && y > .95 && y < 1.03 && abs(wa - 1.25) < .10) return shade(leg, .88); /* side pocket slant */
    if (!crowd && !L.skirt && y > .94 && y < .99 && abs(abs(wrap(a - 3.1416)) - .55) < .24) return shade(leg, .87); /* back welt pockets */
    return leg;
  }, { uvU: 2.6, uvV: .9 });
  if (L.bib || L.skirt) {
    b.grid(1, n, (i, a) => torsoPt(i ? 1.094 : 1.064, a), () => one(0), () => L.bib || shade(L.skirt, .85), { uvU: 2.4, uvV: .2 });
  }
  const shirtYs = ys.filter(y => y >= 1.092);
  b.mat = L.plaid && !crowd ? M_PLAID : M_CLOTH;
  b.grid(shirtYs.length - 1, n, (i, a) => torsoPt(shirtYs[i], a), i => spine(shirtYs[i]), (i, a) => {
    if (!crowd && abs(abs(wrap(a)) - 1.57) < .10) return shade(shirt, .94);
    return shirt;
  }, { uvU: 2.6, uvV: 1.8 });

  /* Structured trouser waistband + leather belt + 5 real belt loops + gleaming 3D brass frame buckle */
  if (!L.bib && !L.skirt) {
    b.mat = M_CLOTH;
    b.grid(1, n, (i, a) => torsoPt(i ? 1.094 : 1.056, a, .003), () => one(0), () => shade(leg, .92), { uvU: 2.4, uvV: .2 });
    b.mat = M_LEATHER;
    b.grid(2, n, (i, a) => torsoPt(lerp(1.060, 1.090, i / 2), a, .006 + .0015 * sin(i / 2 * 3.1416)), () => one(0), () => "#3f2b1d", { uvU: 2.4, uvV: .2 });
    if (!crowd) {
      b.mat = M_CLOTH;
      for (const la of [-2.45, -1.15, -.38, .38, 1.15, 2.45]) {
        const p = torsoPt(1.075, la, .009);
        b.box(.012, .038, .008, shade(leg, .86), p[0], p[1], p[2], 0, 0, 0, 0);
      }
      const bp = torsoPt(1.075, 0, .011);
      b.mat = M_METAL;
      b.box(.044, .036, .010, "#d9b44a", bp[0], bp[1], bp[2], 0, 0, 0, 0);
      b.mat = M_LEATHER;
      b.box(.024, .020, .012, "#3f2b1d", bp[0], bp[1], bp[2] + .001, 0, 0, 0, 0);
      b.mat = M_METAL;
      b.box(.005, .024, .013, "#e4c462", bp[0] - .003, bp[1], bp[2] + .001, 0, 0, 0, 0); /* buckle prong */
    }
  }

  /* Grounded sculpted neck (with subtle throat/clavicle shading!) & open V-throat collarbone skin patch */
  b.mat = M_SKIN;
  const nRx = fem ? .051 : .061, nRz = fem ? .048 : .057;
  b.tube([
    [[0, 1.522, -.005], nRx * 1.14, nRz * 1.14, one(1)],
    [[0, 1.558, -.007], nRx * 1.03, nRz * 1.03, [[1, .76], [2, .24]]],
    [[0, 1.584, -.005], nRx * .98, nRz * .98, [[1, .38], [2, .62]]],
    [[0, 1.610, -.002], nRx * .95, nRz * .95, [[1, .10], [2, .90]]],
    [[0, 1.644, .002], nRx * .94, nRz * .94, H]
  ], crowd ? 8 : 20, (i, a) => i >= 2 && cos(a) > 0 ? shade(skin, .94) : skin, false, { uvU: 1.5, uvV: 1.0 });
  if (!crowd && !L.cloth && !L.bib) {
    /* Smooth open V-collar throat skin merging seamlessly into neck (zero hairline seam!) */
    b.grid(6, 12, (i, t) => {
      const vi = i / 6, y = lerp(1.500, 1.580, vi), w = lerp(.02, .40, Math.pow(vi, .85));
      return torsoPt(y, lerp(-w, w, t), .0048 - .0020 * smooth((vi - .75) / .25));
    }, () => one(1), () => skin, { a1: 1, uvU: 1, uvV: 1 });
  }

  /* Tailored outer garments: waistcoat, Douro sheepskin samarra, dungarees, apron */
  b.mat = M_CLOTH;
  const over = (lo, hi, k, col, from, to, m = 9, w = 14) => b.grid(crowd ? 4 : m, crowd ? Math.ceil(w / 2) : w, (i, t) => { const y = lerp(lo, hi, i / (crowd ? 4 : m)); return torsoPt(y, lerp(from(y), to(y), t), k); }, i => spine(lerp(lo, hi, i / (crowd ? 4 : m))), typeof col === "function" ? col : () => col, { a1: 1, uvU: 2.5, uvV: 1.8 });
  const half = (lo, hi, k, col, w, m, c = 0) => over(lo, hi, k, col, y => c - w(y), y => c + w(y), m);
  const strap = (lo, hi, k, col, c, w, m = 5) => { for (const s of [-1, 1]) over(lo, hi, k, col, y => s * c(y) - w, y => s * c(y) + w, m, 2); };

  if (L.vest) {
    /* Tailored waistcoat: crisp V-opening, notched bottom hem, welt pockets & real carved armholes! */
    const open = y => .08 + .66 * Math.pow(clamp((y - 1.24) / .28, 0, 1), 1.22) + (y < 1.08 ? .24 * smooth((1.08 - y) / .05) : 0);
    const k = L.wool ? .017 : .011;
    const vm = crowd ? 5 : 16, vw = crowd ? 12 : 28;
    b.grid(vm, vw, (i, t) => {
      const y = lerp(1.03, 1.530, i / vm), a = lerp(open(y), 6.28319 - open(y), t);
      return torsoPt(y, a, k);
    }, i => spine(lerp(1.03, 1.530, i / vm)), (i, t) => {
      const y = lerp(1.03, 1.530, (i + .5) / vm), a = lerp(open(y), 6.28319 - open(y), t);
      /* Real tailored armhole cut on left & right sides so shirt sleeves emerge cleanly! */
      const sideD = abs(abs(wrap(a)) - 1.5708);
      if (y > 1.335 && y < 1.495 && sideD < .44 * sin((y - 1.335) / .160 * 3.1416)) return null;
      return !crowd && (t < .06 || t > .94) ? shade(L.vest, .86) : L.vest;
    }, { a1: 1, uvU: 2.5, uvV: 1.8 });
    if (!crowd) {
      /* Welt pockets + tailored waistcoat buttons */
      for (const s of [-1, 1]) over(1.12, 1.18, k + .005, shade(L.vest, .80), () => s > 0 ? .36 : 6.28319 - .76, () => s > 0 ? .76 : 6.28319 - .36, 2, 4);
      if (!L.wool) for (const y of [1.10, 1.16, 1.22]) { const p = torsoPt(y, 0, k + .004); b.ball(.0065, shade(L.vest, .55), p[0], p[1], p[2], 1, 1, 1, .45, 0, 0, 0, 6); }
    }
    if (L.wool) { /* Douro sheepskin samarra waistcoat: plush curly shearling hem, lapel border & shawl collar (M_WOOL) */
      b.mat = M_WOOL;
      const wo = L.wool, r = 6.28319;
      b.grid(3, crowd ? 10 : 26, (i, t) => { const y = lerp(1.015, 1.062, i / 3), a = lerp(open(1.05) - .02, r - open(1.05) + .02, t), wob = crowd ? 0 : .0045 * sin(a * 17 + i * 2); return torsoPt(y, a, .024 + .005 * sin(i / 3 * 3.1416) + wob); }, i => spine(lerp(1.015, 1.062, i / 3)), () => wo, { a1: 1, uvU: 3.5, uvV: .55 });
      if (!crowd) for (const s of [0, 1]) b.grid(11, 3, (i, t) => { const y = lerp(1.052, 1.495, i / 11), a = s ? lerp(r - open(y) - .10, r - open(y) + .02, t) : lerp(open(y) - .02, open(y) + .10, t), wob = .0035 * sin(i * 2.1 + t * 4); return torsoPt(y, a, .022 + .005 * sin(t * 3.1416) + wob); }, i => spine(lerp(1.052, 1.495, i / 11)), () => wo, { a1: 1, uvU: .65, uvV: 2.6 });
      const C = [[.144, .090], [.160, .108], [.162, .128], [.140, .142], [.098, .136]];
      b.grid(4, crowd ? 10 : 26, (i, t) => { const a = lerp(.50, r - .50, t), f = .5 + .5 * cos(a), wob = crowd || !i || i > 3 ? 0 : .0045 * sin(a * 21 + i * 2); return [sin(a) * (C[i][0] + wob), 1.416 + C[i][1] + .018 * i * (1 - f) - .040 * f * f, -.016 + cos(a) * (C[i][0] - .014 + wob)]; }, () => one(1), () => wo, { a1: 1, uvU: 3.5, uvV: .85 });
      b.mat = M_CLOTH;
    }
  }
  if (L.bib) {
    over(1.04, 1.13, .01, L.bib, () => 0, () => 6.28319, 3, 22);
    half(1.12, 1.41, .012, L.bib, y => .90 - .32 * smooth((y - 1.13) / .28), 7);
    strap(1.39, 1.555, .014, shade(L.bib, .88), y => .46 + .32 * smooth((y - 1.44) / .11), .105);
    strap(1.12, 1.555, .012, shade(L.bib, .88), y => 3.1416 - .35 - .28 * smooth((y - 1.35) / .2), .10, 9);
    if (!crowd) {
      b.mat = M_METAL;
      for (const s of [-1, 1]) { const q = torsoPt(1.39, s * .46, .018); b.ball(.0105, "#d8b44c", q[0], q[1], q[2], 1, 1, 1, .45, 0, 0, 0); }
      b.mat = M_CLOTH; half(1.23, 1.33, .016, shade(L.bib, .9), () => .28, 3);
    }
  }
  /* Raised center button placket, buttons & crisp sculpted 3D turned-down shirt collar framing the open V-throat */
  b.mat = L.plaid && !crowd ? M_PLAID : M_CLOTH;
  if (!crowd && !L.bib && !L.cloth) {
    if (!L.apron) {
      half(1.095, 1.482, .0038, shade(shirt, .94), () => .095, 9);
      b.mat = M_CLOTH;
      for (const y of [1.14, 1.22, 1.30, 1.38, 1.46]) {
        const p = torsoPt(y, 0, .0055);
        b.ball(.0062, L.vest ? "#e9dcc0" : shade(shirt, .62), p[0], p[1], p[2], y < 1.16 ? [[0, .4], [1, .6]] : 1, 1, 1, .45, 0, 0, 0, 6);
      }
      b.mat = L.plaid ? M_PLAID : M_CLOTH;
    }
    const cr = fem ? .90 : 1.03;
    const lay = [[1.546, .108 * cr, .100 * cr], [1.568, .088 * cr, .084 * cr], [1.588, .071 * cr, .069 * cr], [1.582, .062 * cr, .060 * cr]], gap = [.44, .32, .24, .26];
    b.grid(3, 26, (i, t) => {
      const [y, x, z] = lay[i], a = lerp(gap[i], 6.28319 - gap[i], t);
      const tip = i === 0 ? -.028 * bump(abs(wrap(a)) - .48, .18) : 0;
      return [sin(a) * x, y + tip, -.007 + cos(a) * z];
    }, () => one(1), i => shade(shirt, i ? .94 : .88), { a1: 1, uvU: 2.2, uvV: .5 });
  }
  if (L.cloth && !crowd && L.hat !== "scarf") {
    b.tube([[[0, 1.535, -.006], .106, .100, one(1)], [[0, 1.562, -.003], .092, .090, one(1)], [[0, 1.584, -.002], .074, .076, one(1)], [[0, 1.604, 0], .060, .062, one(1)]], n, i => i % 2 ? L.cloth : shade(L.cloth, .88), false, { uvU: 2, uvV: .6 })
      .ball(.019, L.cloth, .016, 1.558, .096, 1, 1.1, 1, .8, 0, 0, 0).box(.028, .082, .011, shade(L.cloth, .92), .028, 1.515, .104, 1, .15, .28, 0).box(.026, .068, .011, L.cloth, .004, 1.520, .108, 1, .12, -.12, 0);
  }

  /* ---- 2. SEAMLESS ANATOMICAL ARMS (BURIED DELTOID CAP, BICEP/FOREARM TAPER, ROLLED CUFF, SCULPTED 5-FINGERED HANDS) ---- */
  const thin = fem ? .84 : 1.0, shOff = fem ? -.031 : 0;
  for (const s of [-1, 1]) {
    const u = s < 0 ? 3 : 5, f = u + 1, O = one(f), U = one(u);
    const up = k => k >= 1 ? U : [[1, 1 - k], [u, k]], el = k => k >= 1 ? O : k <= 0 ? U : [[u, 1 - k], [f, k]];
    const X = (x, y) => s * (x + shOff * smooth((y - .90) / .50)), end = L.roll ? 1.125 : .915;
    /* Anatomical sloped shoulder-to-wrist arm with angle-aware deltoid/armpit skinning:
       top deltoid follows the upper arm smoothly while the inner armpit crease blends gently with the chest
       so raising arms overhead (beat, chop, cast, yoke, cheer) NEVER pinches or collapses the shoulder! */
    const R = [
      [1.490, .112, .034, .048, .10, -.010, .036],
      [1.472, .142, .051, .063, .28, -.010, .032],
      [1.448, .168, .060, .069, .54, -.009, .024],
      [1.415, .188, .062, .069, .78, -.008, .012],
      [1.372, .197, .058, .063, .95, -.009, .003],
      [1.312, .202, .053, .057, 1.0, -.011, 0],
      [1.244, .205, .049, .053, -.12, -.013, 0],
      [1.200, .208, .047, .051, -.34, -.014, 0],
      [1.164, .209, .050, .054, -.58, -.013, 0],
      [1.110, .210, .047, .050, -.82, -.009, 0],
      [1.042, .210, .040, .043, -.96, -.003, 0],
      [.972, .210, .033, .036, -1.0, .001, 0],
      [.912, .210, .028, .033, -1.0, .004, 0]
    ];
    const pick = crowd ? R.filter((_, i) => i % 2 === 0 || i === 8) : R, nn = crowd ? 7 : 16;
    const armW = (r, a = 0) => {
      if (r[4] <= 0) return el(-r[4]);
      if (r[4] >= .99) return U;
      /* outer deltoid (s*sin(a) > 0) carries slightly more upper-arm weight; inner armpit stays softly anchored to ribcage */
      const out = s * sin(a);
      const k = clamp(r[4] + out * .14 * (1 - abs(r[4] - .5) * 1.6), .06, .98);
      return up(k);
    };
    /* Bare forearm & wrist (M_SKIN) */
    b.mat = M_SKIN;
    const bare = pick.filter(r => r[0] < end + .075);
    b.tube(bare.map(r => [[X(r[1], r[0]), r[0], r[5]], r[2] * thin * .91, r[3] * thin * .91, a => armW(r, a)]), nn, () => skin, false, { uvU: 1.4, uvV: 1.6 });
    /* Tailored sleeve with sloped anatomical deltoid cap & 3D rolled cuff (uses crisp woven M_PLAID when plaid!) */
    b.mat = L.plaid && !crowd ? M_PLAID : M_CLOTH;
    const slRows = pick.filter(r => r[0] > end + .008);
    const e = along(R.slice().reverse(), end);
    const allSl = [
      ...slRows.map(r => [X(r[1], r[0]), r[0], r[5], (r[2] + .007) * thin, (r[3] + .007) * thin, a => armW(r, a), r[6]]),
      [X(e[0], end), end + (L.roll ? .044 : .034), e[4], (e[1] + .016) * thin, (e[2] + .016) * thin, () => el(-e[3]), 0],
      [X(e[0], end), end + .022, e[4], (e[1] + .017) * thin, (e[2] + .017) * thin, () => el(-e[3]), 0],
      [X(e[0], end), end + .004, e[4], (e[1] + .014) * thin, (e[2] + .014) * thin, () => el(-e[3]), 0],
      [X(e[0], end), end, e[4], (e[1] + .004) * thin, (e[2] + .004) * thin, () => el(-e[3]), 0]
    ];
    b.grid(allSl.length - 1, nn, (i, a) => {
      const r = allSl[allSl.length - 1 - i];
      const fold = !crowd && r[1] < 1.38 ? 1 + .024 * sin(a * 5 + r[1] * 28) : 1;
      const dy = -r[6] * Math.max(0, s * sin(a));
      return [r[0] + sin(a) * r[3] * fold, r[1] + dy, r[2] + cos(a) * r[4] * fold];
    }, (i, a) => allSl[allSl.length - 1 - i][5](a), (i) => {
      const k = allSl.length - 2 - i;
      if (k >= slRows.length) return shade(shirt, k === slRows.length + 1 ? .86 : .93);
      return shirt;
    }, { uvU: 1.5, uvV: 1.8 });
    /* Sculpted anatomical hand: cupped palm, thenar pad, articulated thumb & gently curled tapered fingers */
    b.mat = M_SKIN;
    const hx = X(.210, .90), h = fem ? .88 : 1.0;
    if (crowd) { b.ball(.040, skin, hx, .845, .008, f, .55, 1.4, .92, 0, 0, 0, 6); continue; }
    b.tube([
      [[hx, .918, .004], .027 * h, .033 * h, O],
      [[hx - s * .002, .886, .008], .024 * h, .042 * h, O],
      [[hx - s * .005, .852, .011], .021 * h, .046 * h, O],
      [[hx - s * .009, .824, .012], .017 * h, .044 * h, O],
      [[hx - s * .011, .812, .012], .011 * h, .036 * h, O]
    ], 12, () => skin, true, { uvU: 1, uvV: 1 });
    /* 4 tapered fingers with natural relaxed inward curl (index slightly straighter, pinky slightly more curled!) */
    for (let q = 0; q < 4; q++) {
      const z = .012 + (1.5 - q) * .0205 * h, l = [.90, 1.02, .94, .74][q] * h, r = (.0098 - q * .0004) * h, curl = 1 + q * .16;
      b.tube([
        [[hx - s * .008, .828, z], r, r * 1.04, O],
        [[hx - s * (.013 + .002 * curl), .828 - .032 * l, z + .001], r * .94, r * .96, O],
        [[hx - s * (.025 + .006 * curl), .828 - .058 * l, z + .001], r * .84, r * .86, O],
        [[hx - s * (.040 + .011 * curl), .828 - .076 * l, z], r * .68, r * .70, O]
      ], 6, () => skin, true);
    }
    /* Opposed anatomical thumb with fuller base pad */
    b.tube([
      [[hx - s * .008, .892, .032 * h], .014 * h, .017 * h, O],
      [[hx - s * .015, .866, .050 * h], .0125 * h, .0135 * h, O],
      [[hx - s * .022, .838, .057 * h], .0108 * h, .0112 * h, O],
      [[hx - s * .027, .818, .059 * h], .0080 * h, .0084 * h, O]
    ], 7, () => skin, true);
  }

  /* ---- 3. ANATOMICAL LEGS (QUADS, HAMSTRINGS, KNEE, CALF CURVE), TAILORED TROUSERS & SCULPTED WORK BOOTS ---- */
  for (const s of [-1, 1]) {
    const t = s < 0 ? 7 : 10, k = t + 1, e = t + 2, o = s < 0 ? 14 : 15;
    const kn = y => { const q = smooth((.61 - y) / .20); return q <= 0 ? one(t) : q >= 1 ? one(k) : [[t, 1 - q], [k, q]]; };
    const W = y => { const h = smooth((y - .83) / .14); return h > 0 ? [[0, h * .65], [t, 1 - h * .65]] : kn(y); };
    const nn = crowd ? 7 : 18, fat = fem ? .98 : 1.02;
    /* True anatomical leg contour: fuller upper thigh overlapping cleanly into pelvis, tapered knee with patella forward,
       sculpted gastrocnemius calf curving back at y=0.35, slender ankle taper at y=0.16! */
    const R = [
      [.955, .076, .092, .102, -.008], /* blends seamlessly into pelvis seat with zero back crease */
      [.895, .085, .094, .108, -.008],
      [.825, .092, .092, .105, -.003], /* strong upper thigh */
      [.740, .096, .086, .098, .004],  /* mid quad forward */
      [.650, .097, .079, .089, .008],
      [.570, .098, .072, .080, .011],  /* above knee */
      [.505, .098, .068, .076, .012],  /* knee cap */
      [.445, .098, .067, .076, -.002], /* upper calf */
      [.360, .098, .071, .082, -.012], /* gastrocnemius calf peak curving back! */
      [.280, .098, .064, .073, -.010], /* lower calf taper */
      [.210, .098, .054, .061, -.004], /* Achilles / slender ankle */
      [.155, .098, .048, .054, .000]
    ];
    const fold = y => a => 1 + (!crowd && y > .22 ? .022 * sin(a * 4 + y * 16) + .010 * cos(a * 6 - y * 11) : 0);
    const row = (r, m) => [[s * r[1], r[0], r[4]], r[2] * m * fat, r[3] * m * fat, W(r[0]), fold(r[0])];
    const P = crowd ? R.filter((_, i) => i % 2 === 0) : R;

    if (L.shorts || L.skirt) {
      const lk = L.skirt ? .82 : .86; b.mat = L.skirt ? M_CLOTH : M_SKIN;
      b.tube(P.filter(r => r[0] < .74).map(r => row(r, lk)), nn, () => L.skirt ? "#463d3f" : skin, true);
      if (L.shorts) {
        b.mat = M_CLOTH; const T0 = R.filter(r => r[0] > .56).map(r => row(r, 1.03));
        b.tube([...T0, [[s * .098, .545, .010], .082, .090, W(.545)]], nn, i => i > 4 ? shade(leg, .9) : leg, true, { uvU: 1.8, uvV: 1.4 });
        b.tube([[[s * .098, .28, -.008], .054, .062, one(k)], [[s * .098, .25, -.008], .057, .065, one(k)], [[s * .098, .13, 0], .050, .056, one(k)]], nn, i => i ? "#d9d0bd" : "#b8483a", false);
      }
    } else if (L.tall) {
      b.mat = M_CLOTH; const T0 = P.filter(r => r[0] > .38).map(r => row(r, 1.02)), lea = "#5b3e29";
      /* Soft trouser blouse fold right above the tall boot top! */
      b.tube([...T0, [[s * .098, .410, -.008], .082 * fat, .091 * fat, one(k)], [[s * .098, .385, -.010], .074 * fat, .083 * fat, one(k)], [[s * .098, .350, -.010], .064, .072, one(k)]], nn, () => leg, false, { uvU: 1.9, uvV: 2.2 });
      if (L.wool) {
        b.mat = M_WOOL;
        b.tube([[[s * .098, .396, -.010], .071, .080, one(k)], [[s * .098, .388, -.010], .081, .091, one(k)], [[s * .098, .352, -.010], .080, .090, one(k)], [[s * .098, .344, -.010], .072, .081, one(k)]], nn, () => L.wool, false, { uvU: 2.4, uvV: .55 });
      }
      b.mat = M_LEATHER;
      b.tube([[[s * .098, .365, -.010], .073, .083, one(k)], [[s * .098, .280, -.008], .066, .076, one(k)], [[s * .098, .200, -.003], .056, .064, one(k)], [[s * .098, .135, .001], .055, .064, [[k, .5], [e, .5]]], [[s * .098, .095, .003], .054, .063, one(e)]], nn, () => lea, false, { uvU: 1.6, uvV: 1.6 });
    } else {
      b.mat = M_CLOTH; const T0 = P.map(r => row(r, 1.02));
      /* Tailored relaxed trouser leg with natural fabric break cuff over the ankle boot */
      b.tube([...T0, [[s * .098, .148, .004], .063, .072, one(k)], [[s * .098, .112, .008], .067, .078, [[k, .75], [e, .25]]], [[s * .098, .104, .008], .058, .068, [[k, .75], [e, .25]]]], nn, i => !crowd && i >= T0.length ? shade(leg, .88) : leg, false, { uvU: 1.9, uvV: 2.8 });
    }

    /* Sculpted Leather Boot with stacked heel block, recessed arch instep, reinforced toe cap & laces! */
    const boot = L.tall ? "#5b3e29" : L.shorts ? "#7d5a38" : L.skirt ? "#3a2c27" : "#4a3527", bx = s * .098, fs = fem ? .91 : 1.0;
    const toe = z => { const q = smooth((z - TOE + .025) / .05); return q <= 0 ? one(e) : q >= 1 ? one(o) : [[e, 1 - q], [o, q]]; };
    b.mat = M_LEATHER;
    b.tube([[[bx, .195, -.004], .048 * fs, .055 * fs, [[k, .85], [e, .15]]], [[bx, .145, 0], .050 * fs, .058 * fs, [[k, .5], [e, .5]]], [[bx, .095, .003], .052 * fs, .062 * fs, one(e)], [[bx, .048, .003], .051 * fs, .064 * fs, one(e)]], nn, () => boot, false, { uvU: 1.5, uvV: 1.2 });
    /* Boot upper profile [z, half-width, top-height] with distinct ankle vamp & toe box */
    const Z = crowd
      ? [[-.075, .034, .070], [-.030, .050, .102], [.055, .052, .094], [.120, .055, .072], [.180, .042, .052], [.200, .018, .034]]
      : [[-.080, .022, .050], [-.070, .042, .084], [-.042, .050, .106], [0, .051, .118], [.042, .050, .108], [.082, .054, .086], [.115, .057, .074], [.150, .054, .064], [.180, .043, .054], [.198, .026, .040], [.206, .009, .028]];
    const len = crowd ? 6 : 14;
    const layB = (rows, col, isSole) => b.grid(rows.length - 1, len, (i, a) => {
      const [z, w, h] = rows[i], c = -cos(a), sx = sin(a), up = Math.max(0, .5 + .5 * c);
      /* Stacked heel block at back (z < 0.015), recessed arch instep (0.015..0.065), sturdy forefoot tread! */
      const archLift = isSole && z > .012 && z < .068 ? .0085 * sin((z - .012) / .056 * 3.1416) : 0;
      const soleH = z < .012 ? .028 : .022;
      const y = isSole ? archLift + up * (soleH - archLift) : .020 + (h - .020) * (up ** .80);
      const grow = isSole ? .0055 : 0;
      const inCurve = z > .05 ? -.006 * smooth((z - .05) / .10) : 0;
      return [bx + s * inCurve - sx * (w * fs + grow) * (isSole && abs(sx) > .1 ? 1 / Math.max(.75, abs(sx)) * .92 : 1), y, z * fs + (grow ? Math.sign(z - .06) * grow * smooth(abs(z - .06) / .14) : 0)];
    }, i => toe(rows[i][0]), (i) => isSole ? "#201814" : (i >= 7 ? shade(boot, .92) : boot), { back: 1, uvU: 1.6, uvV: 1.6 });
    layB(Z, boot, false); b.mat = M_CLOTH; layB(Z, "#201814", true);
    if (!crowd) {
      for (const [z, y] of [[.046, .106], [.068, .095], [.090, .084]]) b.box(.044, .0055, .0085, "#cdbb95", bx, y * .98, z * fs, e, .4, 0, 0);
      b.mat = M_METAL;
      for (const [z, y] of [[.046, .106], [.068, .095], [.090, .084]]) for (const es of [-1, 1]) b.ball(.0032, "#c6a452", bx + es * .022, y * .98, z * fs, e, 1, 1, .5, 0, 0, 0, 5);
    }
  }

  /* High-waisted traditional pleated skirt & linen apron with waist sash & sculpted back bow */
  b.mat = M_CLOTH;
  if (L.skirt) {
    const hang = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1), w = q * .8; return [[0, 1 - w], [7, w * (1 - r)], [10, w * r]]; };
    const rows = [[1.085, .152, .108, 0], [1.03, .178, .134, 0], [.95, .202, .162, .05], [.84, .218, .184, .20], [.72, .230, .200, .48], [.60, .242, .212, .75], [.48, .254, .224, .92], [.38, .266, .236, 1.0]];
    const fold = q => a => 1 + (crowd ? 0 : .052 * q * sin(a * 12) + .024 * q * sin(a * 5 + .8));
    const S = (m, d = 0) => rows.map(([y, x, z, q]) => [[0, y + d, -.012], x + m, z + m, hang(q), fold(q)]);
    b.tube(S(0), crowd ? 12 : 38, i => i === rows.length - 2 ? shade(L.skirt, .84) : L.skirt, false, { uvU: 3.2, uvV: 2.2 });
    if (L.apron) {
      b.tube(S(.011).slice(0, 7), crowd ? 12 : 38, (i, a) => abs(wrap(a)) < .80 ? (i === 0 ? shade(L.apron, .86) : L.apron) : (i === 0 ? shade(L.apron, .86) : null), false, { uvU: 2.2, uvV: 1.8 });
      if (!crowd) {
        /* Sculpted apron back bow + hanging waist ribbons cleanly outside the skirt waistband! */
        const bz = -.130;
        b.ball(.020, L.apron, 0, 1.072, bz, 0, 1.2, .9, .75, 0, 0, 0, 9);
        for (const s of [-1, 1]) {
          b.ball(.034, shade(L.apron, .95), s * .034, 1.070, bz - .006, 0, 1.35, .58, .38, 0, s * .25, 0, 8);
          b.tube([[[s * .014, 1.066, bz - .004], .014, .006, one(0)], [[s * .026, .985, bz - .026], .017, .006, one(0)], [[s * .034, .910, bz - .046], .014, .005, one(0)]], 8, () => shade(L.apron, .92), true);
        }
      }
    }
  } else if (L.apron) {
    const w = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1); return [[0, 1 - q], [7, q * (1 - r)], [10, q * r]]; };
    b.tube([[1.085, 0], [1.02, 0], [.94, .1], [.84, .4], [.74, .7], [.64, .85]].map(([y, q], i) => [[0, y, .008], .190 + i * .004, .152 + i * .002, w(q), a => i < 2 ? 1 + belly * .4 * Math.max(0, F(a)) : 1]), n, (i, a) => i === 0 ? shade(L.apron, .84) : abs(wrap(a)) < .95 ? L.apron : null, false);
  }
  if (L.apron) { half(1.08, 1.40, .014, L.apron, y => .92 - .40 * smooth((y - 1.10) / .28), 7); strap(1.385, 1.555, .015, shade(L.apron, .88), y => .44 + .32 * smooth((y - 1.44) / .11), .085); }

  /* ---- 4. ANATOMICALLY SCULPTED REALISTIC HEAD & FACE (ZERO CENTERLINE SEAM + 512x512 PORTRAIT TEXTURE) ---- */
  const hRand = k => { const x = sin(seed * 9.13 + k * 41.7) * 43758.5453; return x - Math.floor(x); };
  const wide = (fem ? .935 : 1.0) * (.96 + .08 * hRand(1));
  const jawW = fem || L.kid ? -.0045 : .0055 + .005 * hRand(2) + (belly ? .0055 : 0);
  const big = (L.nose ? 1.24 : L.kid ? .74 : fem ? .84 : 1.0) * (.94 + .12 * hRand(3));
  const aquiline = (!fem && !L.kid && (L.old || hRand(4) > .55)) ? .0024 : 0;
  const cheekH = (fem ? 1.12 : 1.0) * (.90 + .22 * hRand(5));
  const gaunt = L.old && !belly ? 1.35 : belly ? .15 : .85;

  const surf = (a, y, k = 0) => {
    a = wrap(a); const A = abs(a), ca = cos(a), sa = sin(a);
    const [w0, f, c] = along(HEAD, clamp(y, 1.586, 1.858));
    /* Individualized jaw width, soft rounded jowl fullness & subtle mandibular angle */
    const gonion = bump(y - 1.650, .028) * smooth((A - .45) / .65) * (1 - smooth((A - 1.55) / .55));
    const jowl = belly ? belly * .009 * bump(y - 1.650, .042) * smooth((ca + .25) / .65) : 0;
    const w = w0 * wide + jawW * bump(y - 1.654, .032) + (.0035 * (fem ? -.3 : 1) * gonion) + jowl - (fem ? .0045 : 0) * bump(y - 1.622, .020);
    const z0 = (f + c) / 2, r = (f - c) / 2;
    let x = sa * w, z = z0 + ca * r;
    if (ca > -.15) {
      const e = abs(x), fc = smooth((ca + .15) / .45);
      /* Deep recessed orbital socket + supraorbital brow ridge + zygomatic arch + buccal hollow */
      const sock = bump(e - EYE[0] * wide, .0175) * bump(y - EYE[1], .0130);
      const brow = bump(e - .033 * wide, .025) * bump(y - 1.756, .0105) * (fem ? .62 : 1.18);
      const glabella = bump(e, .011) * bump(y - 1.743, .0085);
      const cheek = bump(e - .050 * wide, .024) * bump(y - 1.712, .020) * cheekH;
      const hollow = bump(e - .046 * wide, .024) * bump(y - 1.670, .021) * gaunt;
      /* Crisp sculpted nose: root dip -> dorsum/aquiline bridge -> cartilaginous tip -> flared alar wings -> recessed nostrils */
      const noseY = smooth((y - 1.685) / .008) * (1 - smooth((y - 1.741) / .013));
      const bridgeW = lerp(.0105, .0062, smooth((y - 1.694) / .044)) * (.58 + .42 * big);
      const hump = aquiline * bump(y - 1.720, .012);
      const tipH = (.0105 + .0205 * smooth((1.742 - y) / .045) * smooth((y - 1.684) / .009) + hump) * big;
      const noseBridge = noseY * bump(e, bridgeW) * tipH;
      const noseTip = bump(e, .0092 * big) * bump(y - 1.696, .0082) * .0108 * big;
      const alar = bump(e - .0132 * big, .0062 * big) * bump(y - 1.6915, .0056) * .0095 * big;
      const nostril = bump(e - .0076 * big, .0036 * big) * bump(y - 1.6865, .0032) * .0055 * big;
      /* Sculpted philtrum, barrel muzzle, defined Cupid's bow upper lip, full lower lip, tucked corners & chin */
      const philtrum = bump(e, .0042) * bump(y - 1.678, .0060) * .0028;
      const muzzle = bump(e, .030) * bump(y - 1.665, .018) * .0065;
      const bow = 1 - .32 * bump(e, .0042);
      const upLip = bump(e, .0205) * bump(y - 1.6700, .0040) * .0082 * bow;
      const loLip = bump(e, .0182) * bump(y - 1.6598, .0048) * .0094;
      const mouthIn = bump(e, .0225) * bump(y - 1.6650, .0022) * .0052;
      const cornerDip = bump(e - .0235, .0050) * bump(y - 1.6650, .0045) * .0032;
      const chinCrease = bump(e, .021) * bump(y - 1.647, .0058) * .0046;
      const chinPad = bump(e, .0185) * bump(y - 1.624, .013) * (fem ? .0055 : .0090);
      const temple = bump(A - 1.12, .26) * bump(y - 1.756, .024);
      const nlfCrease = L.old ? bump(e - (.017 + clamp((1.694 - y) * .68, 0, .028)), .0055) * smooth((1.695 - y) / .008) * smooth((y - 1.656) / .012) * .0016 : 0;
      z += fc * (-.0155 * sock + .0074 * brow - .0020 * glabella + .0068 * cheek - .0024 * hollow + noseBridge + noseTip + alar - nostril - philtrum + muzzle + upLip + loLip - mouthIn - cornerDip - chinCrease + chinPad - nlfCrease);
      /* Use smooth sa instead of Math.sign(x || 1) so the nose centerline (a = 0) NEVER splits or creates a dark seam! */
      x += sa * fc * (.0058 * cheek - .0036 * temple);
    }
    const v = smooth((y - 1.798) / .060);
    return [x + sa * k * (1 - v * .55), y + k * v, z + ca * k * (1 - v * .55)];
  };

  const HY = crowd
    ? [1.586, 1.608, 1.640, 1.672, 1.706, 1.738, 1.776, 1.818, 1.846, 1.858]
    : [1.586, 1.600, 1.608, 1.618, 1.630, 1.642, 1.651, 1.658, 1.662, 1.6650, 1.6680, 1.6720, 1.678, 1.684, 1.688, 1.692, 1.697, 1.704, 1.712, 1.720, 1.728, 1.734, 1.741, 1.748, 1.756, 1.766, 1.778, 1.792, 1.806, 1.822, 1.838, 1.850, 1.858];
  const jawed = k => k <= 0 ? H : k >= 1 ? [[16, 1]] : [[2, 1 - k], [16, k]];
  const JW = (y, a) => crowd ? H : jawed(smooth((1.6650 - y) / .010) * smooth((cos(a) + .05) / .50));

  const faceMat = crowd ? null : makeFaceMat(L, skin, hair, wide, big, fem, seed);
  if (crowd) {
    b.mat = M_SKIN;
    b.grid(HY.length - 1, 12, (i, a) => surf(a, HY[i]), (i, a) => JW(HY[i], a), (i) => HY[i] > 1.822 && L.hat && L.hat !== "bald" ? hair : skin, { a0: 3.141593, a1: 9.424778, uvU: 2.0, uvV: 2.0 });
  } else {
    /* Non-crowd characters use the crisp 512x512 procedural face portrait texture on M_FACE, with seam tucked cleanly at the BACK (a = PI)! */
    b.mat = M_FACE;
    b.grid(HY.length - 1, 52, (i, a) => surf(a, HY[i]), (i, a) => JW(HY[i], a), () => "#ffffff", {
      a0: 3.14159265, a1: 9.42477796, dense: .48,
      uvAt: (i, a) => [(a - 3.14159265) / 6.2831853, (HY[i] - 1.586) / (1.858 - 1.586)]
    });
  }

  const lay = (lo, hi, thick, col, o = {}) => {
    const rows = o.rows || 6, T0 = i => i === 0 ? 0 : i === 1 ? .02 : (i - 1) / (rows - 1);
    return b.grid(rows, o.n || (crowd ? 12 : 30), (i, a) => {
      const A = abs(wrap(a)), l = lo(A, a), h = hi(A, a), t = T0(i);
      const c = smooth((t - .6) / .4) * (h > 1.852);
      return surf(a, lerp(l, h, t), i === 0 ? -.0025 : o.flat && i === rows ? -.0025 : lerp(thick(a, t, A), thick(2, t, 2), c));
    }, o.W || (() => H), typeof col === "function" ? col : () => col, o);
  };
  const strands = (k, d) => (a, t) => k * (1 + d * sin(a * 11 + t * 2) * (1 - t) + d * .6 * sin(a * 5 + 1)), edge = q => A => along(LINE[q], A)[0], top = () => 1.858;
  const streak = (i, a) => shade(hair, .92 + .06 * sin(a * 13 + i * .5) + .04 * sin(a * 5.3 - i * .3) - .05 * (i < 1));

  /* Sculpted 3D ears: fuller anatomical pinna shell, curved raised helix rim, antihelix ridge, tragus flap & soft lobe */
  if (L.hat !== "scarf") {
    b.mat = M_SKIN;
    for (const s of [-1, 1]) {
      const ex = surf(1.54, 1.720)[0] * s, ez = -.009;
      b.ball(.024, skin, ex + s * .0038, 1.720, ez, 2, .44, 1.18, .74, .16, -s * .20, 0, crowd ? 6 : 12);
      if (!crowd) {
        b.ball(.0150, shade(skin, .78), ex + s * .0074, 1.720, ez + .0018, 2, .36, 1.02, .58, .16, -s * .20, 0, 9);
        b.ball(.0084, skin, ex + s * .0034, 1.698, ez + .0016, 2, .50, .82, .64, 0, -s * .14, 0, 8);
        b.ball(.0048, shade(skin, .95), ex + s * .0062, 1.716, ez + .0088, 2, .55, 1.15, .65, 0, 0, 0, 6); /* tragus */
        const hxPts = [];
        for (let k = 0; k <= 10; k++) {
          const t = k / 10, ang = lerp(-.65, 2.55, t);
          const hy = sin(ang) * .024, hz = -cos(ang) * .013;
          hxPts.push(V(ex + s * (.0062 + .0034 * sin(t * 3.1416)), 1.721 + hy * .95 - hz * .20, ez + hz * .95 + hy * .20));
        }
        b.shape(new T.TubeGeometry(new T.CatmullRomCurve3(hxPts), 12, .0032, 5, false), shade(skin, .98), 0, 0, 0, 2);
      }
    }
  }

  /* Photorealistic Textured Eyes (radial iris fibers, limbal ring, upper-lid shadow, clearcoat catchlights),
     lacrimal caruncle, curved 3D eyelashes, relaxed almond lids & arched brows */
  if (crowd) {
    b.mat = M_EYE;
    for (const s of [-1, 1]) { const q = surf(s * .42, EYE[1]); b.ball(.008, "#2b2017", q[0], EYE[1], q[2] + .001, 2, 1, 1.1, .5, 0, 0, 0, 6); }
  } else {
    const iris = L.eyes || ["#784620", "#8c572a", "#5c3618", "#5582a2", "#422714"][L.skin];
    /* Pre-mapped sclera sphere (left half of eyeTex: u = 0.05..0.45) and properly oriented radial iris cornea dome (right half) */
    const scGeo = new T.SphereGeometry(EYE_R, 18, 14);
    { const uv = scGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .06 + uv.getX(i) * .38, uv.getY(i)); }
    const irGeo = new T.SphereGeometry(.0064, 18, 12, 0, 6.2832, 0, 1.57);
    irGeo.rotateX(Math.PI / 2);
    { const pos = irGeo.attributes.position, uv = irGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, .75 + (pos.getX(i) / .0064) * .225, .5 + (pos.getY(i) / .0064) * .45);
      }
    }
    for (const s of [-1, 1]) {
      const [x, y, z] = [EYE[0] * s * wide, EYE[1], EYE[2] - .0020];
      b.mat = M_EYE;
      b.shape(scGeo, "#ffffff", x, y, z, 2, 1.04, .98, .96, 0, 0, 0);
      b.shape(irGeo, iris, x + s * .0004, y - .0001, z + .0084, 17, 1.0, 1.02, .50, 0, 0, 0);
      /* Tiny flush crisp sky catchlight dot on cornea */
      b.ball(.0010, "#ffffff", x + s * .0004 + .0017, y + .0018, z + .0116, 17, 1, 1, .14, 0, 0, 0, 6);
      /* Soft pink inner lacrimal caruncle nestled at inner corner */
      b.mat = M_SKIN;
      b.ball(.0020, "#c2756a", x - s * .0102, y - .0006, z + .0068, 2, 1.1, .85, .8, 0, 0, 0, 6);
      /* Alert, relaxed almond upper eyelid (covers top ~16% of iris, blinks via bone 13) */
      const lid = (r, t0, t1, col, sx = 1) => b.shape(new T.SphereGeometry(r, 16, 6, 0, 6.2832, t0, t1 - t0), col, x, y, z, 13, 1.09 * sx, 1.02, 1.03, -.32, 0, 0);
      lid(EYE_R + .0013, 0, 1.54, shade(skin, .91));
      /* Dark upper lash line + delicate curved 3D eyelashes! */
      b.mat = M_HAIR;
      lid(EYE_R + .0017, 1.46, 1.58, "#1c120d", fem ? 1.04 : 1.01);
      const lashLen = fem ? .0036 : .0022;
      for (let k = 0; k < 9; k++) {
        const t = (k + .5) / 9, u = lerp(-.75, .85, t), arch = Math.sqrt(Math.max(0, 1 - u * u));
        const lx = x + s * u * .0116, ly = y + .0038 * arch + .0012 * u;
        const lz = z + Math.sqrt(Math.max(1e-5, (EYE_R + .0018) ** 2 - (u * .0116) ** 2 - (ly - y) ** 2));
        const ln = lashLen * (.55 + .5 * sin(t * 3.1416) + .18 * t);
        b.v([lx - .0004, ly, lz], "#1a110c", [[13, .45], [2, .55]], 0);
        b.v([lx + .0004, ly, lz], "#1a110c", [[13, .45], [2, .55]], 0);
        b.v([lx + s * u * ln * .35, ly + ln * .42, lz + ln * .86], "#1a110c", [[13, .45], [2, .55]], 0);
      }
      /* Fitted lower eyelid cradling the bottom of the iris */
      b.mat = M_SKIN;
      b.shape(new T.SphereGeometry(EYE_R + .0011, 14, 4, 0, 6.2832, 2.08, 1.00), shade(skin, .95), x, y, z, 2, 1.08, 1.02, 1.02, -.06, 0, 0);
      /* Flush sculpted brow ridge hair highlight (works in tandem with the 42-stroke painted portrait eyebrows!) */
      b.mat = M_HAIR;
      const brow = L.old ? "#b7b3aa" : shade(hair, .78), bt = fem || L.kid ? .0018 : L.old ? .0034 : .0026;
      const mid = A => 1.755 + (L.sad ? .007 * (1 - abs(A) / .46) : 0) + .0045 * sin((A - .16) * 4.2) - .0055 * smooth((A - .50) / .28);
      lay(A => mid(A) - bt * (1 - .55 * smooth((A - .42) / .30)), A => mid(A) + bt * (1 - .70 * smooth((A - .42) / .30)), () => .0012, brow, { a0: s > 0 ? .18 : -.63, a1: s > 0 ? .63 : -.18, n: 9, rows: 2, flat: 1 });
    }
    b.mat = M_SKIN;
    b.ball(.016, "#421917", 0, 1.664, .080, 2, 1.25, .42, .65, 0, 0, 0, 8);
  }

  b.mat = M_HAIR;
  if (L.beard) {
    /* Tapered sculpted full beard: fuller rounded chin mass, softly feathered cheek line & natural hair-strand depth */
    lay(() => 1.592, A => along([[0, 1.652], [.22, 1.652], [.36, 1.672], [.54, 1.686], [.86, 1.696], [1.14, 1.716], [1.32, 1.734]], A)[0], (a, t, A) => {
      const chinFull = 1 + .42 * bump(A, .42) * (1 - t);
      const edgeTaper = smooth((1.32 - A) / .24) * (1 - .68 * Math.pow(t, 1.3));
      return (.0095 * chinFull * edgeTaper + .0022) * (1 + .16 * sin(a * 17 + t * 2) + .08 * sin(a * 9));
    }, (i, a) => shade(hair, .88 + .08 * sin(a * 15 + i * .7) + .04 * cos(a * 7)), { soft: 1, a0: -1.32, a1: 1.32, n: crowd ? 9 : 30, rows: 7, W: (i, a) => JW(i < 5 ? 1.61 : 1.670, a), uvU: 3.2, uvV: 1.6 });
  }
  if (L.beard || L.tache) {
    /* Continuous contoured 3D moustache hugging the upper lip (replaces floating oval blobs!) */
    const mPts = [], mR = [];
    const M = crowd ? 6 : 12;
    for (let k = 0; k <= M; k++) {
      const t = k / M, u = (t - .5) * 2, au = abs(u);
      const a = u * .44, y = 1.6795 - .0075 * au * au - .0018 * bump(au, .18);
      const p = surf(a, y, .0038 + .0025 * (1 - au * au));
      mPts.push(V(p[0], p[1], p[2]));
      mR.push((.0068 * (1 - .62 * au * au) - .0012 * bump(au, .16)) * (L.old ? 1.18 : 1.0));
    }
    const mg = new T.TubeGeometry(new T.CatmullRomCurve3(mPts), crowd ? 8 : 20, 1, 7, false);
    const mp = mg.attributes.position, cu = new T.CatmullRomCurve3(mPts), cc = V(0, 0, 0);
    const segs = crowd ? 8 : 20;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs, r = along(mR.map((v, j) => [j / M, v]), f)[0];
      cu.getPointAt(f, cc);
      for (let j = 0; j <= 7; j++) {
        const idx = i * 8 + j;
        mp.setXYZ(idx, cc.x + (mp.getX(idx) - cc.x) * r * 1.1, cc.y + (mp.getY(idx) - cc.y) * r * .78, cc.z + (mp.getZ(idx) - cc.z) * r * .68);
      }
    }
    mg.computeVertexNormals();
    b.shape(mg, L.tache ? shade(hair, .92) : hair, 0, 0, 0, 2);
  }

  /* ---- 5. REALISTIC HAIRSTYLES (SCULPTED VOLUME + ORGANIC FLOWING LOCKS) & PROPORTIONATE HEADWEAR ---- */
  const addLock = (pts, wBase, thick, col = hair, bone = H) => {
    const m = pts.length;
    b.grid(m - 1, 2, (i, t) => {
      const u = i / (m - 1), p = pts[i], nxt = pts[Math.min(m - 1, i + 1)], prv = pts[Math.max(0, i - 1)];
      const tx = nxt[0] - prv[0], ty = nxt[1] - prv[1], tz = nxt[2] - prv[2], tl = Math.hypot(tx, ty, tz) || 1;
      const ox = p[0], oy = p[1] - 1.73, oz = p[2] + .01, ol = Math.hypot(ox, oy, oz) || 1;
      const sx = (ty * oz - tz * oy) / (tl * ol), sy = (tz * ox - tx * oz) / (tl * ol), sz = (tx * oy - ty * ox) / (tl * ol);
      const sl = Math.hypot(sx, sy, sz) || 1;
      const w = wBase * Math.pow(sin(clamp(u, .04, .96) * 3.1416), .6), arch = thick * sin(clamp(u, .04, .96) * 3.1416);
      const sideK = (t - .5) * 2, midK = 1 - abs(sideK);
      return [p[0] + sx / sl * sideK * w + ox / ol * midK * arch, p[1] + sy / sl * sideK * w + oy / ol * midK * arch, p[2] + sz / sl * sideK * w + oz / ol * midK * arch];
    }, () => bone, () => col, { a1: 1, uvU: .6, uvV: 1.8 });
  };
  const short = (hi, k = .0085) => { b.mat = M_HAIR; lay(edge(L.fem ? "up" : "short"), () => hi, strands(k, .12), streak, { soft: 1, rows: 5, uvU: 4, uvV: 2 }); };
  const hat = L.hat;
  if (hat === "hair") {
    b.mat = M_HAIR;
    const partA = -.48;
    lay(edge("short"), top, (a, t) => {
      const partDip = 1 - .42 * bump(wrap(a - partA), .16) * smooth((t - .15) / .45);
      const quiff = .011 * bump(wrap(a - .18), .82) * sin(t * 3.1416) * smooth(t * 3);
      return (.010 + .014 * smooth(t * 1.6) + quiff) * partDip * (1 + .14 * sin(a * 11 + t * 3) + .09 * sin(a * 5 + 1.5));
    }, streak, { soft: 1, rows: 9, uvU: 4.5, uvV: 2.2 });
    if (!crowd) {
      /* Coherent swept front & crown wave locks (breaks up the smooth hairline cap organically!) */
      for (let k = 0; k < 10; k++) {
        const f = k / 9, a0 = lerp(-.44, .72, f), pts = [];
        for (let m = 0; m <= 6; m++) {
          const t = m / 6, a = wrap(a0 + .38 * t);
          const y = clamp(lerp(1.802 + .010 * sin(f * 3.1416), 1.848 - .016 * f, t) + .006 * sin(t * 3.1416), 1.792, 1.856);
          pts.push(surf(a, y, .012 + .006 * sin(t * 3.1416)));
        }
        addLock(pts, .014, .0036, k % 2 ? shade(hair, .94) : shade(hair, 1.04));
      }
    }
  } else if (hat === "bald") {
    b.mat = M_HAIR;
    lay(edge("ring"), A => Math.max(edge("ring")(A), along([[0, 1.868], [1, 1.788], [1.4, 1.778], [3.15, 1.766]], A)[0]), strands(.008, .15), streak, { soft: 1, rows: 4, flat: 1, a0: 1.15, a1: 5.133, uvU: 3, uvV: 1.2 });
  } else if (hat === "long") {
    b.mat = M_HAIR;
    lay(edge("long"), top, (a, t) => (.011 + .012 * smooth(t * 2) + .005 * sin(a * 9) * (1 - t)) * (1 - .32 * bump(wrap(a), .10) * smooth((t - .3) / .5)), (i, a) => abs(wrap(a)) < .08 && i > 4 ? shade(hair, .78) : streak(i, a), { soft: 1, rows: 9, uvU: 4.5, uvV: 2.4 });
    const rows = crowd ? 6 : 16, cols = crowd ? 8 : 22;
    for (const side of [-1, 1]) {
      b.grid(rows, cols, (i, t) => {
        const vi = i / rows, vj = t;
        const aPart = side * lerp(.18, 3.1416, vj), aFrame = side * lerp(1.52, 3.1416, Math.pow(vj, .72));
        const a = lerp(aPart, aFrame, smooth(vi / .44)) + .022 * sin(vi * 6 + vj * 5);
        const y = lerp(1.852 - vj * .008, 1.460 - .034 * sin(vj * 3.1416), vi);
        const wave = crowd ? 0 : .0038 * sin(vj * 18 + vi * 5) + .0028 * bump(vj - .14, .14) * sin(vi * 3.1416);
        if (y > 1.638) return surf(a, y, .012 + .010 * sin(vi * 2.5) + wave);
        const fall = (1.638 - y) / .18, q = surf(a, 1.638, .015 + wave);
        return [q[0] * (1 + .30 * fall * (1 - .40 * vj)) + side * (.010 * fall + .005 * sin(fall * 4 + vj * 4)), y, q[2] - .036 * fall - .016 * vj * fall];
      }, i => { const vi = i / rows; return vi > .66 ? [[2, .52], [1, .48]] : H; }, (i, t) => streak(i, t * 5), { a1: 1, back: side < 0, uvU: 2.8, uvV: 2.8 });
    }
  } else if (hat === "bun") {
    b.mat = M_HAIR;
    lay(edge("up"), top, (a, t) => .011 + .010 * smooth(t * 2) + .003 * sin(a * 12) * (1 - t), streak, { soft: 1, rows: 9, uvU: 4.5, uvV: 2.0 });
    /* Sculpted coiled chignon bun + braided twist ring + fabric hair tie */
    b.ball(.041, hair, 0, 1.764, -.124, 2, 1.08, .96, .88, 0, 0, 0, crowd ? 7 : 16);
    if (!crowd) {
      b.shape(new T.TorusGeometry(.034, .011, 8, 18), shade(hair, .94), 0, 1.762, -.116, 2, 1.04, .96, .85, -.28, 0, 0);
      b.mat = M_CLOTH;
      b.shape(new T.TorusGeometry(.032, .0062, 6, 16), L.cloth || shade(hair, .68), 0, 1.760, -.103, 2, 1, 1, 1, -.32, 0, 0);
    }
  } else if (hat === "scarf") {
    const c = L.cloth || "#8a3b3b";
    b.mat = M_HAIR;
    lay(A => 1.792 - .018 * A, () => 1.816, strands(.006, .2), hair, { a0: -.85, a1: .85, n: 14, rows: 3, uvU: 2.5, uvV: .8 });
    if (!crowd) for (const s of [-1, 1]) {
      const pts = []; for (let m = 0; m <= 7; m++) { const t = m / 7; pts.push(surf(s * lerp(.06, .92, t), lerp(1.800, 1.770, Math.pow(t, 1.25)), .0045 + .003 * sin(t * 3.1416))); }
      addLock(pts, .010, .0024, shade(hair, 1.04));
    }
    b.mat = M_CLOTH;
    lay(edge("scarf"), top, (a, t) => .014 + .005 * sin(a * 4 + 1) * (1 - t) + .005 * smooth(t * 3), (i, a) => i === 1 ? shade(c, .82) : c, { rows: 9, uvU: 2.5, uvV: 2.2 });
    if (!crowd) {
      b.tube([[[0, 1.546, -.016], .088, .084, one(1)], [[0, 1.574, -.005], .074, .080, [[1, .5], [2, .5]]], [[0, 1.600, .004], .074, .084, H]], 18, () => shade(c, .92), false, { uvU: 2, uvV: .8 })
        .ball(.016, c, 0, 1.576, .078, 2, 1.25, .95, .85, 0, 0, 0, 10)
        .tube([[[0, 1.574, .082], .012, .008, one(1)], [[-.016, 1.546, .092], .015, .007, one(1)], [[-.024, 1.520, .095], .012, .005, one(1)]], 8, () => c, true)
        .tube([[[0, 1.574, .082], .012, .008, one(1)], [[.016, 1.548, .090], .015, .007, one(1)], [[.024, 1.524, .092], .012, .005, one(1)]], 8, () => shade(c, .88), true);
    }
    b.tube([[[0, 1.458, -.112], .012, .012, one(1)], [[0, 1.536, -.112], .072, .018, one(1)], [[0, 1.614, -.100], .088, .034, H]], 12, () => shade(c, .86), true);
  } else if (hat === "beanie") {
    const c = L.cloth || "#c0503c"; short(1.790); b.mat = M_CLOTH;
    /* Knit rib-cuff beanie with textured vertical knit ribs & soft crown slouch */
    lay(A => 1.778 - .022 * smooth((A - .8) / 1), top, (a, t) => (t < .24 ? .022 + .0025 * sin(a * 24) : .014 + .012 * smooth(t * 1.3) + .0016 * sin(a * 24)), (i, a) => i < 3 ? shade(c, .86 + .08 * sin(a * 24)) : shade(c, .95 + .05 * sin(a * 24)), { soft: 1, rows: 9, uvU: 3.4, uvV: 1.8 });
    if (!crowd) b.ball(.020, shade(c, 1.08), 0, 1.890, -.016, 2, 1, .88, 1, 0, 0, 0, 10);
  } else if (hat === "cap") {
    short(1.796); b.mat = M_CLOTH; const c = L.capc || (L.old ? "#635a4e" : "#55504a");
    /* Tailored Portuguese tweed flat cap (boina): sleek forward-draped crown, curved sewn brim & top covered button */
    b.tube([
      [[0, 1.786, -.008], .088, .104, H],
      [[0, 1.805, -.002], .095, .114, H],
      [[0, 1.825, .009], .101, .125, H],
      [[0, 1.845, .014], .096, .123, H],
      [[0, 1.860, .007], .078, .102, H],
      [[0, 1.870, -.002], .046, .064, H],
      [[0, 1.874, -.006], .012, .018, H]
    ], crowd ? 10 : 28, (i, a) => i === 0 ? shade(c, .76) : shade(c, .93 + .06 * sin(a * 16 + i * .9)), true, { soft: 1, uvU: 2.8, uvV: 1.6 });
    if (!crowd) b.ball(.0095, shade(c, .78), 0, 1.876, -.006, 2, 1, .45, 1, 0, 0, 0, 8); /* top cap button */
    /* Naturally arched tweed visor tucked smoothly into the crown front */
    b.grid(3, 16, (i, a) => {
      const k = [0, .35, .72, 1][i], arch = cos(a * 1.15);
      return [sin(a) * (.084 + .009 * k), 1.796 - .011 * k - .014 * k * (1 - arch) + .003 * sin(k * 3.1416), .006 + cos(a) * (.096 + .052 * k)];
    }, () => H, (i) => shade(c, lerp(.80, .68, i / 3)), { soft: 1, a0: -1.04, a1: 1.04 });
    b.grid(3, 16, (i, a) => {
      const k = [0, .35, .72, 1][i], arch = cos(a * 1.15);
      return [sin(a) * (.084 + .009 * k), 1.791 - .011 * k - .014 * k * (1 - arch) + .003 * sin(k * 3.1416), .006 + cos(a) * (.096 + .052 * k)];
    }, () => H, () => shade(c, .44), { a0: -1.04, a1: 1.04, back: 1 });
  } else if (hat === "straw") {
    short(1.796); const s1 = "#e2c993", s2 = "#d4b77d", N = crowd ? 12 : 28;
    const wob = (a, k) => 1 + k * (.028 * sin(a * 2 + .6) + .016 * sin(a * 5 + 1)), RIM = [.096, .126, .162, .196, .220];
    const brim = d => (i, a) => { const k = i / 4, r = RIM[i] * wob(a, k); return [sin(a) * r, 1.802 - d - .004 * k + k * k * (.032 * sin(a) ** 2 - .014 * cos(a) ** 2 + .018 * cos(a)), -.010 + cos(a) * (r * 1.03 + .010)]; };
    b.mat = M_STRAW;
    /* Natural horizontal braided golden straw bands (zero checkerboard pattern!) */
    b.grid(4, N, (i, a) => brim(0)(4 - i, a), () => H, (i, a) => i === 0 ? "#b8965f" : shade(s1, .94 + .05 * sin(i * 1.9 + sin(a * 3) * .5)), { soft: 1, uvU: 3.8, uvV: 1.3 });
    b.grid(4, N, brim(.005), () => H, () => "#8d7046", { uvU: 3.8, uvV: 1.3 });
    const pin = k => a => 1 - k * (.28 * bump(abs(wrap(a)) - .62, .4) + .05 * cos(a) ** 2);
    b.mat = M_LEATHER;
    b.tube([[[0, 1.794, -.009], .098, .114, H], [[0, 1.812, -.009], .100, .116, H]], N, () => "#4a3322", false, { uvU: 2, uvV: .2 });
    b.mat = M_STRAW;
    b.tube([[[0, 1.810, -.009], .099, .115, H], [[0, 1.834, -.010], .096, .112, H, pin(.35)], [[0, 1.860, -.012], .088, .104, H, pin(.78)], [[0, 1.878, -.014], .072, .090, H, pin(1)], [[0, 1.886, -.015], .044, .064, H, pin(1)], [[0, 1.880, -.016], .002, .018, H]], N, (i, a) => shade(s1, .95 + .04 * sin(i * 2.2 + a * .5)), false, { soft: 1, uvU: 3.8, uvV: 1.5 });
  }
  return [b.geo(false)[0], faceMat];
}
const made = new Map();
const nameSeed = name => { let s = 17; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; return s; };
export function person(name, small = 1, crowd = false) {
  const id = name + crowd, L = looks(name); if (!made.has(id)) made.set(id, build(L, crowd, nameSeed(name)));
  const [g, faceMat] = made.get(id), o = new T.Group(), fem = L.fem ? 1 : 0;
  const bones = BIND.map((q, i) => {
    const x = new T.Bone();
    /* Keep female shoulder & elbow bones tucked naturally to female shoulder width so arms NEVER pull out of sockets! */
    const bx = fem && (i === 3 || i === 4 || i === 5 || i === 6) ? q[0] * .85 : q[0];
    x.position.set(bx, q[1], q[2]); return x;
  });
  const mats = faceMat ? [...getMaterials(), faceMat] : getMaterials();
  const sk = new T.Skeleton(bones), body = new T.SkinnedMesh(g, mats);
  o.add(...bones); for (const x of bones) x.updateMatrixWorld(); sk.calculateInverses();
  body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.05, 0), 1.85); o.add(body); body.castShadow = body.receiveShadow = true;
  o.scale.setScalar(small); o.userData = { bones, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, fem, size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; head(o, L); pose(o, stand(0, o)); return o;
}

const head = (o, L) => { const k = o.userData.head = L.kid ? 1.16 : 1; o.userData.bones[2].scale.setScalar(k); };

export const WEAR = { hat: ["straw", "cap", "beanie", "scarf", "hair", "long", "bun", "bald"], shirt: ["#ae462c", "#476a8c", "#66804f", "#cfa147", "#e0d6c0", "#7f5a74", "#2e2d31", "#bd7443"], cut: 5, pant: PANT.length, hair: HAIR.length, skin: SKIN.length, face: 3 };
export function dress(o, w) {
  const L = LOOKS.You = { sad: w.sad || 0, kid: w.kid || 0, skin: w.skin || 0, shirt: WEAR.shirt[w.shirt || 0], pant: [1, 0, 2, 3, 4][w.pant || 0], hat: WEAR.hat[w.hat || 0], hair: w.hair || 0, plaid: (w.cut || 0) % 4 === 0 ? 1 : 0, roll: 1, tall: 1, vest: !w.cut ? "#3f5c7c" : w.cut === 2 ? "#4b443c" : 0, wool: w.cut ? 0 : "#e6dabb", bib: w.cut === 3 ? "#3f5f86" : 0, beard: w.face === 1 ? 1 : 0, tache: w.face === 2 ? 1 : 0, cloth: WEAR.shirt[((w.shirt || 0) + 3) % 8] }; if (w.hat < 2 || w.hat > 3) L.cloth = 0;
  made.delete("Youfalse"); const built = build(L, false, nameSeed("You")); made.set("Youfalse", built); if (o) { const m = o.children.find(m => m.isSkinnedMesh); m.geometry.dispose(); m.geometry = built[0]; m.material = built[1] ? [...getMaterials(), built[1]] : getMaterials(); head(o, L); }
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
const TB = V(0, 0, 0);
export function pose(o, p, k = 1) {
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones, shX = u.fem ? .168 : .198;
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * 1.15), kFoot = Math.max(kBody, u.live * u.live * .92);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : kBody);
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .03, q[2]); b[0].quaternion.copy(QH);
  const base = V(q[0], q[1] + .03, q[2]), chest = V(0, .26, 0).applyQuaternion(QH).add(base);
  QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .28, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC);
  b[2].position.copy(V(0, .37, 0).applyQuaternion(QC).add(chest));
  b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  const now = typeof performance === "undefined" ? 0 : performance.now() / 1000, per = 3.1 + u.ph * .3, bl = (now + u.ph * 3.1) % per;
  /* Natural blinks with occasional human double-blink */
  const shut = u.nap ? 1 : bl < .15 ? sin(bl / .15 * 3.1416) : (u.ph > 4.5 && bl > .24 && bl < .38) ? sin((bl - .24) / .14 * 3.1416) * .85 : 0;
  const on = (i, x, y, z) => { b[i].position.set(x, y - 1.59, z).applyQuaternion(b[2].quaternion).multiplyScalar(b[2].scale.x).add(b[2].position); b[i].scale.copy(b[2].scale); b[i].quaternion.copy(b[2].quaternion); };
  on(13, 0, EYE[1], EYE[2]); b[13].quaternion.multiply(QH.setFromEuler(E.set(shut * .88, 0, 0)));
  const say = u.say || 0, syl = say && Math.max(0, sin(now * 17 + u.ph) * .6 + sin(now * 11.3 + u.ph * 2) * .55) * (sin(now * 2.1 + u.ph) > -.75 ? 1 : 0), open = u.nap ? .04 : say * (.016 + .095 * syl); u.jaw = (u.jaw || 0) + (open - (u.jaw || 0)) * .45; on(16, ...JAW); b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));
  const g = Math.floor(now * .8 + u.ph), rest = say || g % 3 === 0 ? 0 : 1, ex = rest * sin(g * 7.3) * .0020, ey = rest * sin(g * 4.1) * .0010; u.ex = (u.ex || 0) + (ex - (u.ex || 0)) * .4; u.ey = (u.ey || 0) + (ey - (u.ey || 0)) * .4; on(17, u.ex, EYE[1] + u.ey, EYE[2] - abs(u.ex) * .22);
  QH.copy(b[0].quaternion);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = V(sg * shX, .235, -.008).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]);
    const raise = smooth((to.y - sh.y + .22) / .55), reach = smooth((to.z - sh.z - .18) / .35);
    const pl = V(sg * (q[24] + .32 * raise + .18 * reach), lerp(-.35, -1.05, raise), lerp(-1, -.28, raise)).applyQuaternion(QC);
    u.hands[s].copy(limb(b[3 + s * 2], b[4 + s * 2], sh, to, UP_ARM, FORE, pl, -1));
    const hp = V(sg * .094, -.025, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4], q[18 + s * 4]), kn = V(sg * (p.knees || .09), 0, 1).applyQuaternion(QH), e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn);
    const t = q[19 + s * 4], F = b[9 + s * 3], N = b[14 + s], yaw = sg * .080 + q[5] * .5 * (1 - u.live); F.position.copy(e); F.quaternion.setFromEuler(E.set(t, yaw, 0, "YXZ")); TB.set(0, -.07, TOE).applyQuaternion(F.quaternion).add(e); const near = 1 - smooth((TB.y - (p.grade || 0) * TB.z - .035) / .1), turn = t > 0 ? -Math.min(1.05, t) * (.25 + .75 * near) : 0; N.position.copy(TB); N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
  }
}

/* ---- poses ---- */
export function stand(t, o, look = 1) {
  const p = P0.slice(), i = o.userData.ph, side = (i % 2) > 1 ? 1 : -1;
  const w = sin(t * .38 + i) * .68 + sin(t * .19 + i * 1.7) * .32, br = sin(t * 1.55 + i);
  const ax = o.userData.fem ? .184 : .212;
  /* Natural contrapposto weight shift (varies subtly per villager so crowds never stand like clones!) */
  p[0] = side * .014 + w * .018; p[1] = .934 + br * .0045; p[4] = side * .016 + w * .018; p[5] = -side * .045 + w * .03;
  p[6] = .022 + br * .012 + (o.userData.old ? .12 : 0); p[7] = side * .032 - w * .025;
  p[9] = look * .54 * smooth(sin(t * .29 + i * 2) * 1.5) - look * .24; p[8] = .042 * sin(t * .45 + i) - .008 * br;
  /* Relaxed arm hang with breathing shoulder rise and gentle elbow curve */
  p[10] = -ax + p[0] * .62; p[13] = ax + p[0] * .62; p[11] = .892 + br * .007; p[14] = .896 + br * .007;
  p[12] = .066 - w * .012; p[15] = .074 + w * .012;
  p[16] = -.098; p[18] = side * .030; p[20] = .098; p[22] = -side * .030; p[24] = .16; return p;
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
  for (const s of [0, 1]) { const sg = s ? 1 : -1, ph = s ? 0 : .5, c = W(1, ph + .03), d = W(1, ph + .075), al = lerp(-.03 + .36 * calm * c, lerp(-.30, -.46, fast) + lerp(.58, .82, fast) * c, run), el = lerp(.18 + .22 * calm * (.5 + .5 * d), lerp(1.08, 1.40, fast) + .26 * d, run), h = shoulder(p, sg, u.fem), a2 = al + el, i = 10 + s * 3;
    /* Natural biomechanical arm arc: forward swing curves gently inward toward sternum instead of rigid piston plane! */
    const crossIn = Math.max(0, c) * lerp(.022 * calm, .062, run);
    p[i] = h.x + sg * (lerp(.022, .036, run) - crossIn); p[i + 1] = h.y - UP_ARM * cos(al) - FORE * cos(a2); p[i + 2] = h.z + UP_ARM * sin(al) + FORE * sin(a2); }
  p[24] = lerp(.17, .15, run); p.live = 1; p.grade = grade; return p;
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
export const grip = (p, b, d, a, c) => { for (const [i, k] of [[13, a], [10, c]]) { p[i] = b.x + d.x * k; p[i + 1] = b.y + d.y * k; p[i + 2] = b.z + d.z * k; } return p; };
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
  const a = lerp(-.68, 1.92, up) + jar * .08, b = V(.05, lerp(.86, 1.32, up) + jar * .02, lerp(.36, .30, up)), d = V(0, sin(a), cos(a));
  grip(p, b, d, .06, .44); p[10] = -.07; p[13] = .09; p[1] -= .12 * (1 - up) + jar * .015; p[2] = lerp(-.10, -.03, up);
  p[3] = lerp(.50, -.08, up); p[5] = lerp(.12, -.16, up); p[6] = lerp(.30, -.06, up); p[7] = lerp(.08, -.14, up); p[8] = lerp(-.08, .10, up); p[9] = 0;
  p[16] = -.16; p[18] = -.18; p[20] = .16; p[22] = .25; p[24] = .58; return { p, b, d };
}
export function shaker(o, t, on, feet) { const p = feet || stand(t, o, 0), j = on ? .012 : 0, b = V(.22 + sin(t * 71) * j, .96 + sin(t * 83) * j, .14), d = V(-.1, 1, .45).normalize(); grip(p, b, d, .08, .50); p[1] -= .045; p[3] = .03; p[6] = -.04 + sin(t * 77) * j * .8; p[8] = -.38; if (!feet) { p[16] = -.18; p[18] = .2; p[20] = .18; p[22] = -.16; } p[24] = .60; return { p, b, d }; }
export function push(o, v) { const p = walk(o, v); p[1] = .83; p[3] = .72; p[6] = .35; p[8] = -.35; p[2] = -.12; for (const i of [10, 13]) { p[i] = i === 10 ? -.21 : .21; p[i + 1] = .38; p[i + 2] = .64; } return p; }
export function lift(o, t, k, v = 0, tip = 0) {
  const go = v > .3, p = go ? walk(o, v) : stand(t, o, 0), y = p[1], liftC = smooth(k);
  if (go) { p[1] = y - .045; p[3] += .12; p[6] += .06; }
  else { p[1] = lerp(.64, .89, liftC); p[2] = lerp(-.16, -.04, liftC); p[3] = lerp(.76, .14, liftC); p[16] = -.16; p[18] = .26; p[20] = .17; p[22] = -.24; p[21] = .11; p[24] = .46; }
  p[6] = lerp(.32, .10, liftC) - .14 * tip; p[8] = lerp(-.08, .15, liftC) + .10 * tip;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * lerp(.17, .22, liftC); p[i + 1] = lerp(.22, 1.08 + (go ? (y - .92) * .75 : 0), liftC) + .16 * tip; p[i + 2] = lerp(.55, .44, liftC) + .10 * tip; }
  return p;
}
export function cast(o, t, k) {
  /* Athletic olive-net cast: deep hip-coiled windup -> sweeping forward launch -> grounded follow-through */
  const p = stand(t, o, 0), w = smooth(k / .52) * (1 - smooth((k - .58) / .38)), up = smooth((k - .60) / .40) * (1 - smooth((k - 1.32) / .85)), end = smooth((k - 1.32) / .85);
  p[1] = .92 - .13 * w + .025 * up; p[2] = -.11 * w + .11 * up; p[3] = .24 * w + .08 * up; p[5] = -.38 * w + .14 * up;
  p[6] = .18 * w - .12 * up; p[7] = -.46 * w + .18 * up; p[8] = -.10 * up + .08 * end; p[9] = .24 * w - .10 * up;
  p[16] = -.16; p[18] = .26; p[20] = .17; p[22] = -.24; p[23] = .48 * up; p[21] = .095 + .055 * up; p[24] = .44;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, x = s * .15, y = 1.00, z = .32; p[i] = lerp(lerp(x, x + .24, w), s * .42, up); p[i + 1] = lerp(lerp(y, .70, w), 1.48, up); p[i + 2] = lerp(lerp(z, .10, w), .58, up); if (end) { p[i] = lerp(p[i], s * .21, end); p[i + 1] = lerp(p[i + 1], .89, end); p[i + 2] = lerp(p[i + 2], .065, end); } }
  return p;
}
export function tug(o, t, k) {
  /* Grounded net haul: weight shifts back into heels as hands heave the olive-laden corner in */
  const p = stand(t, o, 0), pull = smooth(k);
  p[1] = lerp(.68, .75, pull); p[2] = lerp(-.12, -.20, pull); p[3] = lerp(.70, .38, pull);
  p[6] = lerp(.32, .16, pull); p[8] = lerp(-.16, -.26, pull);
  p[16] = -.16; p[18] = .24; p[20] = .17; p[22] = -.24; p[23] = .26; p[24] = .44;
  for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * lerp(.15, .18, pull); p[i + 1] = lerp(.22, .62, pull); p[i + 2] = lerp(.54, .34, pull); }
  return p;
}
export function fill(o, t, f, far) { const p = stand(t, o, 0), down = smooth(1 - abs(f - .12) / .12), lift = smooth((f - .2) / .26) * (1 - smooth((f - .76) / .2)), pour = smooth((f - .5) / .1) * (1 - smooth((f - .72) / .08)); p[1] = .52; p[2] = -.1; p[3] = lerp(.5 + .1 * down, .2, lift); p[5] = lerp(0, .3, lift); p[6] = lerp(.32, .12, lift); p[7] = lerp(0, far ? .75 : .5, lift); p[8] = .12; p[16] = -.14; p[18] = .3; p[20] = .14; p[21] = .16; p[22] = -.42; p[23] = 1.1; const x = lerp(0, far ? .56 : .52, lift), y = lerp(.13 - .05 * down, .66, lift), z = lerp(.65, far ? .02 : .42, lift); for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, g = .09 + .07 * pour + .08 * Math.max(0, 1 - f / .1); p[i] = x + s * g * (lift > .5 && far ? .6 : 1); p[i + 1] = y + .04 * pour; p[i + 2] = z + (lift > .5 ? s * -.05 : 0); } return { p, x, y, z, held: f > .16 && f < .66, pour: f > .52 && f < .72 }; }
export function bend(o, k) {
  /* Natural knee-flex bucket pickup (athletic squat + hip counterbalance, not a rigid waist hinge!) */
  const p = stand(0, o, 0), b = smooth(1 - abs(k - .5) * 2.1);
  p[1] = lerp(.93, .67, b); p[2] = -.15 * b; p[3] = .62 * b; p[6] = .04 + .28 * b; p[8] = -.14 * b;
  p[16] = -.13; p[18] = .14 * b; p[20] = .13; p[22] = -.14 * b; p[24] = .30;
  for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * lerp(.21, .26, b); p[i + 1] = lerp(.89, .46, b); p[i + 2] = lerp(.07, .38, b); }
  return p;
}
export function tip(o, k) {
  /* Grounded two-hand bucket pour: hips brace back, shoulders lift & rotate smoothly as olives tumble out */
  const p = stand(0, o, 0), up = smooth(k / .24) * (1 - smooth((k - .84) / .16)), t = smooth((k - .26) / .3) * (1 - smooth((k - .8) / .08)), x = 0, y = lerp(.72, 1.08, up), z = lerp(.30, .52, up);
  p[1] -= .035 * up; p[2] = -.05 * up - .03 * t; p[3] = .08 * up + .12 * t; p[6] = .07 + .14 * t; p[7] = -.08 * t; p[8] = .18 + .08 * t;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .21; p[i + 1] = y + (s < 0 ? -.09 : .03) + .06 * t; p[i + 2] = z - .09 + (s < 0 ? -.10 * t : 0); }
  p[16] = -.14; p[18] = .18; p[20] = .14; p[22] = -.14; p[24] = .62; return { p, x, y, z, tilt: t * 2.05 };
}
export function talk(o, t, mine) {
  /* Expressive conversation: lively open-hand emphasis & nods while speaking, warm attentive tilt when listening */
  const p = stand(t, o, 0), i = o.userData.ph, ax = o.userData.fem ? .194 : .222, speaking = o.userData.say > .1, say = o.userData.say || (mine ? .32 : .78);
  const w = smooth(sin(t * .85 + i) * 1.4 + .15) * (.35 + .65 * say), g = sin(t * 4.2 + i) * .045 * w, g2 = cos(t * 2.9 + i) * .034 * w;
  p[4] = .040; p[0] = .024; p[5] = -.07; p[7] = .08 + .05 * sin(t * 1.3 + i); p[6] += speaking ? .035 : .015;
  p[8] = (speaking ? .068 * sin(t * 2.8 + i) : .028 * sin(t * 1.4 + i)) - (mine ? .02 : 0); p[9] = .085 * sin(t * 1.05 + i);
  p[13] = lerp(ax, ax - .02, w) + g2; p[14] = lerp(.90, 1.15, w) + g; p[15] = lerp(.07, .32, w) + g * .5;
  p[10] = lerp(-ax, -ax + .03, w * .58) - g2 * .6; p[11] = lerp(.89, 1.06, w * .58) - g * .4; p[12] = lerp(.07, .23, w * .58); p[24] = .28; return p;
}
export function scoop(o, t, f = (t * .8) % 1) {
  /* Grounded one-knee olive scoop: natural spine curl down to heap, sweeping inward two-hand lift, head tracks olives -> bucket! */
  const p = stand(t, o, 0), k = f < .5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1), gather = sin(k * 3.1416);
  p[1] = .52 + .02 * k; p[2] = -.10 + .02 * k; p[3] = .48 - .14 * k; p[6] = .32 - .12 * k; p[8] = .22 - .18 * k;
  p[16] = -.14; p[18] = .30; p[20] = .14; p[21] = .16; p[22] = -.42; p[23] = 1.1;
  for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * (.14 - .055 * gather); p[i + 1] = lerp(.14, .54, k); p[i + 2] = lerp(.60, .48, k) + .04 * gather; }
  p[7] = lerp(-.22, .28, k); p[10] += lerp(-.14, .18, k); p[13] += lerp(-.14, .18, k); p[24] = .38; return p;
}
const laden = (o, v, w) => { const p = walk(o, v); p[1] -= .03 * w; p[0] *= 1 + .5 * w; p[4] *= 1 + .9 * w; p[5] *= 1 - .25 * w; p[7] *= 1 - .7 * w; p[16] -= .02 * w; p[20] += .02 * w; p[3] += .05 * w; return p; };
export function yoke(o, v) { const p = v > .2 ? laden(o, v, 1) : stand(o.userData.ph, o, 0); p[10] = -.48; p[13] = .48; p[11] = 1.46 + (p[1] - .93) - p[4] * .4; p[14] = 1.46 + (p[1] - .93) + p[4] * .4; p[12] = p[15] = .04; p[6] = .1; p[8] = -.12; p[24] = 1; return p; }
export function buckets(o, v, n = 2) {
  const go = v > .2, p = go ? laden(o, v, .8) : stand(o.userData.ph, o, 0), s = go ? sin(o.userData.step * 6.283) : 0, c = go ? cos(o.userData.step * 12.566) : 0, f = n === 1 ? p[10] : 0, g = p[11], h = p[12];
  p[10] = -.29 + p[0]; p[13] = .29 + p[0]; p[11] = p[14] = .86 + (p[1] - .92) * .8 - .014 * c; p[12] = .035 + s * .075; p[15] = .035 - s * .075; p[6] = .11;
  if (n === 1) { p[4] += .12; p[7] -= .06; p[13] = .31; p[10] = f - .16; p[11] = g + .12; p[12] = h * .85; } return p;
}
export function carryCrate(o, v) { const go = v > .2, p = go ? laden(o, v, .5) : stand(o.userData.ph, o, 0), d = p[1] - .93, bob = go ? cos(o.userData.step * 12.566) * .012 : 0; p[6] = -.04; p[8] = .09; p[10] = -.29 + p[0]; p[13] = .29 + p[0]; p[11] = p[14] = 1.03 + d - bob; p[12] = p[15] = .35; p[24] = .82; return p; }
export function bike(o, a) { const p = P0.slice(); p[1] = .93; p[2] = -.22; p[3] = .3; p[6] = .22; p[8] = -.3; p[10] = -.25; p[13] = .25; p[11] = p[14] = 1.02; p[12] = p[15] = .38; for (const s of [0, 1]) { const w = a + s * 3.1416, i = 16 + s * 4; p[i] = s ? .095 : -.095; p[i + 1] = .4 + cos(w) * .15; p[i + 2] = sin(w) * .15; p[i + 3] = .25 + .2 * sin(w); } return p; }
export function sit(o, t, shake = 0) {
  const p = P0.slice(), i = o.userData.ph || 0, j = sin(t * 31) * .008 * shake, br = sin(t * 1.5 + i) * .005;
  p[1] = .52 + j; p[2] = -.10; p[3] = -.07; p[4] = .018 * sin(t * .35 + i); p[6] = .14 + br * 2;
  p[10] = -.18; p[13] = .18; p[11] = .88 + j + br; p[14] = .90 + j + br; p[12] = .38; p[15] = .42;
  p[16] = -.16; p[20] = .16; p[17] = p[21] = .13; p[18] = .44; p[22] = .40;
  p[9] = .34 * sin(t * .52 + i); p[8] = -.04 + .03 * sin(t * .7 + i); p[24] = .26; return p;
}
export function doze(o, t, k, h = 0) {
  const p = stand(t, o, 0), a = smooth(Math.min(1, k)), b = smooth(Math.max(0, k - 1)), br = sin(t * 1.5) * .014, mid = (i, s, l) => { p[i] = lerp(lerp(p[i], s, a), l, b); }, y = h || .1;
  mid(0, 0, 0); mid(1, y + .04, y + .03); mid(2, -.1, 0); mid(3, h ? .08 : -.22, -1.5); mid(4, 0, 0); mid(6, .16, -.03 + br); mid(8, h ? .12 : .05, .16); mid(9, 0, h ? .25 : .12);
  mid(10, h ? -.32 : -.34, -.05); mid(11, y + (h ? .06 : .02), y + .22 + br * 2); mid(12, h ? -.06 : -.42, -.2); mid(13, h ? .32 : .34, h ? .32 : .13); mid(14, y + (h ? .06 : .02), y + (h ? .06 : .08)); mid(15, h ? -.06 : -.42, h ? -.2 : -.68); mid(24, .5, .9);
  for (const i of [16, 20]) { const s = i === 16 ? -1 : 1; mid(i, s * .13, s * .12); mid(i + 1, .08, y + (s > 0 && !h ? .02 : .05)); mid(i + 2, h ? .4 : .56, h ? .78 : s < 0 ? .62 : .84); mid(i + 3, 0, h ? -.8 : s < 0 ? -.3 : -1.25); }
  const l = sin(Math.min(1, k) * 3.1416); p[3] += .42 * l; p[2] -= .1 * l; return p;
}
export function mount(o, t, v) {
  /* Lively donkey riding: hips & torso absorb the trot rhythm smoothly while hands hold the reins steady! */
  const p = P0.slice(), g = clamp(v / 9, 0, 1), j = v ? sin(t * 9.5) : 0, j2 = v ? cos(t * 4.75) : 0;
  p[1] = .52 - .010 * j; p[3] = .05 + .12 * g + .022 * j; p[4] = .028 * g * j2; p[6] = .07 - .025 * j;
  p[10] = -.11; p[13] = .11; p[11] = p[14] = .84 - .008 * j; p[12] = p[15] = .42 + .016 * j;
  p[16] = -.35; p[20] = .35; p[17] = p[21] = -.06; p[18] = p[22] = .50; p[19] = p[23] = -.12;
  p[8] = -.06 - .08 * g; p[9] = v ? .09 * sin(t * .5) : .32 * sin(t * .48); p[24] = .44; return p;
}
export function sell(o, t) {
  /* Warm Douro market vendor: natural shoulder-height beckoning wave & lively bottle-presenting gestures */
  const p = stand(t, o), f = (t * .16 + o.userData.ph) % 1;
  if (f < .4) {
    const w = smooth(f * 10) * (1 - smooth((f - .33) * 14)), sw = sin(t * 7.5);
    p[10] = -.19; p[11] = 1.06; p[12] = .28;
    p[13] = lerp(.23, .36 + .05 * sw, w); p[14] = lerp(.90, 1.56 + .04 * cos(t * 7.5), w); p[15] = lerp(.07, .24 + .04 * sw, w);
    p[4] -= .02 * w; p[7] = -.08 * w; p[8] = -.07 * w; p[24] = .34;
  } else {
    const g = sin(t * 2.2) * .5 + .5;
    p[10] = lerp(-.23, -.04, g); p[13] = lerp(.24, .12, g); p[11] = 1.10 + .07 * sin(t * 4.2); p[14] = 1.10 - .06 * sin(t * 4.2);
    p[12] = p[15] = .34; p[6] = .11; p[8] = .14; p[9] = .28 * sin(t * .8); p[24] = .30;
  }
  return p;
}
export function toil(o, t) {
  const p = stand(t, o, 0), a = t * 2.6;
  p[10] = -.16; p[13] = .16; p[11] = 1.07 + .11 * sin(a); p[14] = 1.07 + .11 * sin(a + 3.14);
  p[12] = .36 + .08 * cos(a); p[15] = .36 + .08 * cos(a + 3.14);
  p[3] = .11; p[6] = .11 + .02 * sin(a * 2); p[7] = .12 * sin(a); p[8] = .12 + .03 * cos(a); p[9] = -.05 * sin(a); p[24] = .32; return p;
}
export function drink(o, t) {
  const p = stand(t, o), f = (t * .11 + o.userData.ph) % 1, w = smooth(f * 9) * (1 - smooth((f - .24) * 11));
  p[13] = lerp(.21, .06, w); p[14] = lerp(1.06, 1.56, w); p[15] = lerp(.29, .24, w);
  p[6] -= .05 * w; p[8] -= .24 * w; p[10] = -.21; p[11] = .96; p[12] = .02; p[24] = .28; return p;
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
  return p;
}
export function hold(o, t, v) { const p = v > .2 ? walk(o, v) : stand(t, o); p[13] = .32; p[14] = 1.16; p[15] = .15; return p; }
