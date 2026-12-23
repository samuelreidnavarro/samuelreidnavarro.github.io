/* Olival: the people. Realistic procedural 3D characters with multi-material PBR shading (skin SSS, glossy clearcoat eyes,
   combed hair sheen, woven cloth, grained leather, brass), anatomically sculpted faces & bodies, and smooth soft-IK posing.
   100% pure JS code — zero external model or texture files. */
import * as T from "./three.full.js?v=124";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos, abs = Math.abs;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12), 13 the eyelids, 14 15 the toes, 16 the jaw, 17 the irises */
const EYE = [.0360, 1.736, .0765], EYE_R = .0120, TOE = .115, JAW = [0, 1.682, -.010];
const BIND = [[0, .98, 0], [0, 1.2, 0], [0, 1.62, 0], [-.235, 1.52, 0], [-.255, 1.2, 0], [.235, 1.52, 0], [.255, 1.2, 0], [-.105, .94, 0], [-.11, .52, 0], [-.11, .1, 0], [.105, .94, 0], [.11, .52, 0], [.11, .1, 0], [0, EYE[1], EYE[2]], [-.11, .03, TOE], [.11, .03, TOE], JAW, [0, EYE[1], EYE[2]]];
const UP_ARM = .32, FORE = .3, THIGH = .43, SHIN = .42;

/* ---- shared lightweight procedural PBR materials (built once, <15 ms total for the whole valley) ---- */
const M_CLOTH = 0, M_SKIN = 1, M_EYE = 2, M_HAIR = 3, M_LEATHER = 4, M_METAL = 5, M_STRAW = 6;
let MATS = null;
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
  const nCloth = mkNorm((x, y, u, v) => .5 + .22 * sin(x * 1.57) * sin(y * 1.57) + .14 * sin((x + y) * 1.1) + (valN(u * 28, v * 28) - .5) * .22, 1.9);
  const nSkin = mkNorm((x, y, u, v) => .5 + (valN(u * 48, v * 48) - .5) * .32 + (valN(u * 120, v * 120) - .5) * .22, 1.0);
  const nHair = mkNorm((x, y, u, v) => .5 + .34 * sin(u * 6.2832 * 44 + sin(v * 12.566) * 1.4) + (valN(u * 96, v * 8) - .5) * .42, 2.5);
  const nLeather = mkNorm((x, y, u, v) => .5 + (valN(u * 26, v * 26) - .5) * .45 + (valN(u * 68, v * 68) - .5) * .28 + .08 * sin(v * 38 + valN(u * 8, v * 8) * 3), 2.0);
  const nStraw = mkNorm((x, y, u, v) => .5 + .30 * sin(v * 6.2832 * 26) + .24 * sin(u * 6.2832 * 22 + (Math.floor(v * 26) % 2) * 3.1416), 2.3);

  const mCloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, normalMap: nCloth, normalScale: new T.Vector2(.55, .55), side: T.DoubleSide });
  const mSkin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .52, metalness: 0, normalMap: nSkin, normalScale: new T.Vector2(.20, .20) });
  mSkin.onBeforeCompile = s => {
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
  mSkin.customProgramCacheKey = () => "olival_valley_skin_sss";

  const mEye = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .03, metalness: 0, clearcoat: 1.0, clearcoatRoughness: .02, reflectivity: 1.0 });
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

  const mLeather = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .05, normalMap: nLeather, normalScale: new T.Vector2(.52, .52) });
  const mMetal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .84 });
  const mStraw = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, normalMap: nStraw, normalScale: new T.Vector2(.72, .72), side: T.DoubleSide });
  MATS = [mCloth, mSkin, mEye, mHair, mLeather, mMetal, mStraw];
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
      if (m === M_EYE || m === M_METAL) { /* preserve natural luminous eye sclera/iris and brass sheen */ }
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
        const a = A(j); P[i].push(at(i, a)); G[i].push(W(i, a)); U[i].push([j / n * uvU, i / m * uvV]);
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
      if (m === M_SKIN) {
        const k = 1 + .04 * ny - .08 * Math.max(0, -ny);
        col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; continue;
      }
      if (m === M_HAIR) {
        const k = 1 + .07 * ny - .14 * Math.max(0, -ny);
        col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; continue;
      }
      const low = m === M_LEATHER || m === M_CLOTH ? clamp((.46 - y) / .46, 0, 1) : 0;
      const k = (1 + .09 * ny - .15 * Math.max(0, -ny)) * (1 + .048 * q(x, y, z)) * (1 - .15 * bump(y - 1.56, .04)) * (1 - .12 * bump(y - 1.02, .045)) * (1 - .16 * bump(abs(x) - .2, .022) * bump(y - 1.33, .12));
      col[i * 3] = lerp(col[i * 3], dust.r, low * .34) * k;
      col[i * 3 + 1] = lerp(col[i * 3 + 1], dust.g, low * .34) * k;
      col[i * 3 + 2] = lerp(col[i * 3 + 2], dust.b, low * .34) * k;
    }

    const g = new T.BufferGeometry();
    if (!hasMulti) {
      A(g, "position", this.p, 3); A(g, "normal", norm, 3); A(g, "uv", this.uv, 2); A(g, "color", col, 3); A(g, "skinIndex", this.si, 4, true); A(g, "skinWeight", this.sw, 4);
    } else {
      const buckets = Array.from({ length: 7 }, () => []);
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

/* realistic adult head (~25.0 cm chin-to-crown, width-to-height 0.69, natural neck length): [y, half-width, front-z, back-z] */
const HEAD = [
  [1.588, .048, .042, -.042], /* smooth submental transition into neck */
  [1.602, .036, .072, -.026], /* underside of chin */
  [1.610, .032, .084, -.022], /* chin tip */
  [1.626, .052, .093, -.034], /* chin pad */
  [1.648, .068, .095, -.054], /* lower jaw / mentolabial */
  [1.672, .078, .097, -.074], /* mouth level & jaw angle */
  [1.696, .084, .098, -.090], /* nose base / lower cheek */
  [1.720, .087, .098, -.102], /* zygomatic arch */
  [1.744, .087, .098, -.109], /* eye / temple level */
  [1.770, .085, .099, -.113], /* supraorbital / forehead */
  [1.798, .082, .093, -.112], /* upper forehead / occiput */
  [1.826, .071, .073, -.096], /* parietal curve */
  [1.848, .048, .041, -.064], /* upper crown */
  [1.860, .003, -.004, -.016] /* apex */
];
/* waist to neck: natural athletic male & tailored female silhouettes with realistic neck length */
const TRUNK = [[.8, .135, -.004, .112], [.86, .178, -.008, .134], [.93, .188, -.009, .141], [1, .172, -.003, .126], [1.04, .168, 0, .124], [1.075, .174, .002, .128], [1.15, .182, .004, .134], [1.24, .198, .008, .144], [1.33, .215, .011, .151], [1.41, .222, .006, .145], [1.47, .212, -.003, .128], [1.51, .182, -.009, .109], [1.545, .126, -.012, .086], [1.572, .074, -.010, .066], [1.592, .058, -.006, .056], [1.622, .055, -.002, .053], [1.648, .055, .002, .053]];
const TRUNK_F = [[.8, .14, -.006, .116], [.86, .184, -.011, .139], [.93, .196, -.012, .146], [1, .170, -.005, .126], [1.04, .154, 0, .116], [1.075, .150, .002, .114], [1.15, .150, .004, .116], [1.24, .168, .011, .132], [1.33, .184, .018, .149], [1.41, .188, .007, .133], [1.47, .180, -.003, .114], [1.51, .158, -.009, .098], [1.545, .110, -.012, .078], [1.572, .064, -.010, .058], [1.592, .049, -.006, .047], [1.622, .047, -.002, .045], [1.648, .047, .002, .045]];
/* hairlines around the 1.610..1.860 head */
const LINE = {
  short: [[0, 1.806], [.48, 1.800], [.86, 1.784], [1.14, 1.748], [1.30, 1.714], [1.44, 1.720], [1.56, 1.744], [1.78, 1.734], [2.02, 1.678], [2.42, 1.642], [3.15, 1.636]],
  long: [[0, 1.812], [.45, 1.804], [.82, 1.780], [1.08, 1.740], [1.28, 1.716], [1.45, 1.722], [1.58, 1.746], [1.82, 1.722], [2.12, 1.656], [3.15, 1.620]],
  up: [[0, 1.808], [.50, 1.798], [.90, 1.776], [1.22, 1.738], [1.50, 1.744], [1.88, 1.698], [2.40, 1.660], [3.15, 1.654]],
  ring: [[0, 1.870], [.85, 1.870], [1.16, 1.770], [1.32, 1.712], [1.44, 1.720], [1.56, 1.744], [1.78, 1.734], [2.02, 1.678], [2.42, 1.642], [3.15, 1.636]],
  scarf: [[0, 1.804], [.48, 1.794], [.84, 1.762], [1.06, 1.702], [1.18, 1.648], [1.36, 1.612], [3.15, 1.606]]
};

function build(L, crowd) {
  if (L.apron && L.bib) L = Object.assign({}, L, { bib: 0 });
  const b = new Body(), skin = SKIN[L.skin], pant = PANT[L.pant], hair = HAIR[L.hair], shirt = L.shirt, dark = shade(shirt, .74), fem = L.fem, belly = L.belly || 0, F = cos, H = [[2, 1]], leg = L.bib || pant, one = i => [[i, 1]];
  const blush = mix(skin, "#c95843", .30), lipCol = mix(skin, "#9e3b35", fem ? .68 : .44), lipLow = mix(skin, "#b54f46", fem ? .58 : .36);
  const stubble = mix(skin, hair, fem || L.old || L.kid || L.hair === 2 ? 0 : L.tall ? .25 : .17);
  const noseRed = L.nose ? mix(skin, "#b84435", .42) : mix(skin, "#c9624c", .12);
  const shadowSkin = mix(skin, "#6a3a26", .32);

  /* ---- 1. THE TRUNK & TAILORED LAYERED CLOTHING ---- */
  const body = fem ? TRUNK_F : TRUNK, n = crowd ? 10 : 22;
  const ys = crowd ? [.8, .88, .96, 1, 1.04, 1.12, 1.26, 1.4, 1.49, 1.545, 1.572] : [.8, .84, .89, .94, .99, 1.035, 1.06, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.44, 1.48, 1.515, 1.545, 1.568];
  const spine = y => { const c = smooth((y - 1) / .28), h = smooth((y - 1.56) / .09); return h > 0 ? [[1, 1 - h * .65], [2, h * .65]] : c <= 0 ? one(0) : c >= 1 ? one(1) : [[0, 1 - c], [1, c]]; };
  const round = y => a => 1 + (belly ? belly * 1.15 * bump(y - 1.14, .17) * Math.max(0, F(a)) : 0) + (fem && !crowd ? .11 * bump(y - 1.335, .062) * Math.max(0, bump(abs(wrap(a)) - .52, .4)) : !fem && !crowd ? .045 * bump(y - 1.35, .06) * Math.max(0, bump(abs(wrap(a)) - .48, .38)) : 0) + (!crowd && y > 1.03 && y < 1.52 ? .014 * sin(a * 6 + y * 19) : 0);
  const ring = (y, k = 0, l) => { const [x, z, d] = along(body, y); return [[0, y, z], x + k, d + k, spine(y), round(y), l]; };

  b.mat = M_CLOTH;
  b.tube(ys.map(y => ring(y)), n, (i, a, j) => {
    const y = (ys[i] + ys[i + 1]) / 2;
    if (y < 1) return leg;
    if (y < 1.037) return L.bib || (L.skirt ? shade(L.skirt, .85) : null);
    if (L.plaid && !crowd) { const u = i % 2, w = j % 2; return u && w ? dark : u || w ? shade(shirt, .87) : shirt; }
    return shirt;
  }, false, { uvU: 2.6, uvV: 2.4 });
  if (!L.bib && !L.skirt) {
    b.mat = M_LEATHER;
    b.tube([.998, 1.038].map(y => ring(y, .003)), n, () => "#442f20", false, { uvU: 2.2, uvV: .2 });
  }
  /* Clean cylindrical neck strictly inside collar, rising smoothly into skull base */
  b.mat = M_SKIN;
  const nRx = fem ? .048 : .057, nRz = fem ? .046 : .054;
  b.tube([
    [[0, 1.525, -.008], nRx * 1.10, nRz * 1.08, one(1)],
    [[0, 1.552, -.007], nRx * 1.02, nRz * 1.02, [[1, .80], [2, .20]]],
    [[0, 1.580, -.005], nRx * .97, nRz * .97, [[1, .42], [2, .58]]],
    [[0, 1.610, -.002], nRx * .95, nRz * .95, [[1, .10], [2, .90]]],
    [[0, 1.644, .002], nRx * .94, nRz * .94, H]
  ], crowd ? 8 : 18, () => skin, false, { uvU: 1.5, uvV: 1.0 });

  b.mat = M_CLOTH;
  const skinAt = (y, a, k) => { const r = ring(y, k), e = r[4](a); return [sin(a) * r[1] * e, y, r[0][2] + cos(a) * r[2] * e]; };
  const over = (lo, hi, k, col, from, to, m = 8, w = 12) => b.grid(crowd ? 4 : m, crowd ? Math.ceil(w / 2) : w, (i, t) => { const y = lerp(lo, hi, i / (crowd ? 4 : m)); return skinAt(y, lerp(from(y), to(y), t), k); }, i => spine(lerp(lo, hi, i / (crowd ? 4 : m))), () => col, { a1: 1, uvU: 2.4, uvV: 1.8 });
  const half = (lo, hi, k, col, w, m, c = 0) => over(lo, hi, k, col, y => c - w(y), y => c + w(y), m);
  const strap = (lo, hi, k, col, c, w, m = 5) => { for (const s of [-1, 1]) over(lo, hi, k, col, y => s * c(y) - w, y => s * c(y) + w, m, 2); };

  if (L.vest) {
    const w = y => .12 + .70 * Math.pow(clamp((y - 1.22) / .31, 0, 1), 1.3), k = L.wool ? .018 : .012;
    over(1.0, 1.535, k, L.vest, w, y => 6.28319 - w(y), 12, 22);
    if (!crowd) for (const s of [-1, 1]) over(1.06, 1.15, k + .005, shade(L.vest, .86), () => s > 0 ? .36 : 6.28319 - .78, () => s > 0 ? .78 : 6.28319 - .36, 2, 4);
    if (L.wool) { /* Douro sheepskin samarra waistcoat: curly shearling trim & neat shawl collar */
      const wo = L.wool, wd = shade(wo, .88), curl = (i, a) => (Math.floor(a * 9) + i) % 2 ? wo : wd, r = 6.28319;
      b.grid(3, crowd ? 10 : 24, (i, t) => { const y = lerp(.982, 1.036, i / 3), a = lerp(w(1.02) - .02, r - w(1.02) + .02, t), wob = crowd ? 0 : .0045 * sin(a * 17 + i * 2); return skinAt(y, a, .026 + .005 * sin(i / 3 * 3.1416) + wob); }, i => spine(lerp(.982, 1.036, i / 3)), (i, a) => curl(i, a * 6), { a1: 1, uvU: 3, uvV: .5 });
      if (!crowd) for (const s of [0, 1]) b.grid(10, 3, (i, t) => { const y = lerp(1.025, 1.495, i / 10), a = s ? lerp(r - w(y) - .10, r - w(y) + .02, t) : lerp(w(y) - .02, w(y) + .10, t), wob = .0035 * sin(i * 2.1 + t * 4); return skinAt(y, a, .024 + .005 * sin(t * 3.1416) + wob); }, i => spine(lerp(1.025, 1.495, i / 10)), (i, a) => curl(i, a * 9), { a1: 1, uvU: .6, uvV: 2.2 });
      const C = [[.146, .092], [.162, .110], [.164, .130], [.142, .145], [.098, .138]];
      b.grid(4, crowd ? 10 : 26, (i, t) => { const a = lerp(.52, r - .52, t), f = .5 + .5 * cos(a), wob = crowd || !i || i > 3 ? 0 : .0045 * sin(a * 21 + i * 2); return [sin(a) * (C[i][0] + wob), 1.404 + C[i][1] + .018 * i * (1 - f) - .042 * f * f, -.016 + cos(a) * (C[i][0] - .014 + wob)]; }, () => one(1), (i, a) => curl(i, a * 6), { a1: 1, uvU: 3, uvV: .7 });
    }
  }
  if (L.bib) {
    over(1, 1.1, .01, L.bib, () => 0, () => 6.28319, 3, 20);
    half(1.09, 1.41, .012, L.bib, y => .92 - .32 * smooth((y - 1.1) / .3), 7);
    strap(1.39, 1.565, .015, shade(L.bib, .88), y => .47 + .35 * smooth((y - 1.45) / .12), .11);
    strap(1.09, 1.565, .012, shade(L.bib, .88), y => 3.1416 - .35 - .3 * smooth((y - 1.35) / .2), .1, 9);
    if (!crowd) {
      b.mat = M_METAL;
      for (const s of [-1, 1]) { const q = skinAt(1.39, s * .47, .019); b.ball(.011, "#d8b44c", q[0], q[1], q[2], 1, 1, 1, .45, 0, 0, 0); }
      b.mat = M_CLOTH; half(1.22, 1.33, .016, shade(L.bib, .9), () => .3, 3);
    }
  }
  if (!crowd && !L.bib && !L.apron && !L.skirt) {
    const [, z, d] = along(body, 1.018);
    b.mat = M_METAL; b.box(.048, .036, .012, "#d8b44c", 0, 1.018, z + d + .006 + belly * .06, 0, 0, 0, 0);
    b.mat = M_LEATHER; b.box(.028, .018, .014, "#4b3322", 0, 1.018, z + d + .008 + belly * .06, 0, 0, 0, 0);
  }
  /* Placket buttons & snug turned-down shirt collar */
  b.mat = M_CLOTH;
  if (!crowd && !L.bib && !L.cloth) {
    const front = y => { const [, z, d] = along(body, y); return z + d * round(y)(0); };
    if (!L.apron) for (const y of [1.12, 1.21, 1.3, 1.39, 1.47]) b.ball(.0072, L.vest ? "#e9dcc0" : shade(shirt, .62), 0, y, front(y) + .002, y < 1.15 ? [[0, .5], [1, .5]] : 1, 1, 1, .45, 0, 0, 0, 6);
    const cr = fem ? .88 : 1.0;
    const lay = [[1.550, .103 * cr, .093 * cr], [1.568, .086 * cr, .080 * cr], [1.584, .070 * cr, .068 * cr], [1.578, .061 * cr, .059 * cr]], gap = [.22, .14, .08, .10];
    b.grid(3, 26, (i, t) => {
      const [y, x, z] = lay[i], a = lerp(gap[i], 6.28319 - gap[i], t);
      const tip = i === 0 ? -.018 * bump(abs(wrap(a)) - .32, .18) : 0;
      return [sin(a) * x, y + tip, -.007 + cos(a) * z];
    }, () => one(1), i => shade(shirt, i ? .94 : .88), { a1: 1, uvU: 2.2, uvV: .5 });
  }
  if (L.cloth && !crowd && L.hat !== "scarf") {
    b.tube([[[0, 1.535, -.006], .106, .100, one(1)], [[0, 1.562, -.003], .092, .090, one(1)], [[0, 1.584, -.002], .074, .076, one(1)], [[0, 1.604, 0], .060, .062, one(1)]], n, i => i % 2 ? L.cloth : shade(L.cloth, .88), false, { uvU: 2, uvV: .6 })
      .ball(.019, L.cloth, .016, 1.558, .096, 1, 1.1, 1, .8, 0, 0, 0).box(.028, .082, .011, shade(L.cloth, .92), .028, 1.515, .104, 1, .15, .28, 0).box(.026, .068, .011, L.cloth, .004, 1.520, .108, 1, .12, -.12, 0);
  }

  /* ---- 2. ARMS & HANDS ---- */
  const thin = fem ? .87 : 1.03;
  for (const s of [-1, 1]) {
    const u = s < 0 ? 3 : 5, f = u + 1, O = one(f), U = one(u), up = k => k >= 1 ? U : [[1, 1 - k], [u, k]], el = k => k >= 1 ? O : k <= 0 ? U : [[u, 1 - k], [f, k]], x0 = fem ? -.024 : 0, X = (x, y) => s * (x + x0 * smooth((y - 1.2) / .3)), end = L.roll ? 1.14 : .945;
    const R = [[1.515, .155, .022, .030, .20, 0], [1.505, .178, .042, .052, .38, 0], [1.488, .198, .058, .066, .58, 0], [1.458, .214, .067, .073, .78, .004], [1.422, .225, .070, .074, .95], [1.365, .233, .066, .069, 1], [1.295, .240, .061, .064, -.08], [1.245, .245, .058, .061, -.28], [1.200, .249, .057, .060, -.52], [1.155, .252, .056, .059, -.76], [1.100, .254, .053, .056, -.94], [1.020, .255, .045, .048, -1], [.952, .255, .036, .040, -1]];
    const pick = crowd ? R.filter((_, i) => i % 2 === 0 || i === 8) : R, w = r => r[4] > 0 ? up(r[4]) : el(-r[4]), nn = crowd ? 7 : 14;
    b.mat = M_SKIN;
    const bare = pick.filter(r => r[0] < end + .075); b.tube(bare.map(r => [[X(r[1], r[0]), r[0], r[4] < -.85 ? .004 : 0], r[2] * thin * .90, r[3] * thin * .90, w(r)]), nn, () => skin, false, { uvU: 1.4, uvV: 1.6 });
    b.mat = M_CLOTH;
    const sl = pick.filter(r => r[0] > end + .01).map(r => [[X(r[1], r[0]), r[0], r[4] < -.85 ? .004 : 0], (r[2] + .004) * thin, (r[3] + .004) * thin, w(r), 0, r[5]]);
    const e = along(R.slice().reverse(), end), hem = (k, ex) => [[X(e[0], end), end + k, .002], (e[1] + ex) * thin, (e[2] + ex) * thin, el(-e[3])];
    sl.push(hem(L.roll ? .038 : .03, .012), hem(.004, .011), hem(0, .002));
    b.tube(sl, nn, (i, a, j) => i >= sl.length - 3 ? shade(shirt, .88) : L.plaid && !crowd ? (i % 2 && j % 2 ? dark : i % 2 || j % 2 ? shade(shirt, .87) : shirt) : shirt, false, { uvU: 1.6, uvV: 2.0 });
    b.mat = M_SKIN;
    const hx = s * .255, h = fem ? .9 : 1;
    if (crowd) { b.ball(.043, skin, hx, .875, .006, f, .6, 1.35, .95, 0, 0, 0, 6); continue; }
    b.tube([[[hx, .955, .004], .032 * h, .036 * h, O], [[hx, .925, .006], .028 * h, .040 * h, O], [[hx - s * .002, .892, .008], .025 * h, .046 * h, O], [[hx - s * .006, .860, .009], .021 * h, .045 * h, O], [[hx - s * .009, .848, .009], .014 * h, .038 * h, O]], 10, () => skin, true, { uvU: 1, uvV: 1 });
    for (let q = 0; q < 4; q++) { const z = .008 + (1.5 - q) * .021 * h, l = [.9, 1, .95, .75][q] * h, r = .0110 * h; b.tube([[[hx - s * .006, .866, z], r, r, O], [[hx - s * .011, .866 - .034 * l, z], r * 1.02, r, O], [[hx - s * .022, .866 - .058 * l, z], r * .95, r * .95, O], [[hx - s * .036, .866 - .076 * l, z - .001], r * .8, r * .8, O]], 6, () => skin, true); }
    b.tube([[[hx - s * .006, .922, .036 * h], .013 * h, .015 * h, O], [[hx - s * .013, .896, .052 * h], .013 * h, .014 * h, O], [[hx - s * .019, .870, .058 * h], .0115 * h, .012 * h, O], [[hx - s * .023, .852, .060 * h], .008 * h, .009 * h, O]], 7, () => skin, true);
  }

  /* ---- 3. LEGS, TROUSERS / SKIRT & BOOTS ---- */
  for (const s of [-1, 1]) {
    const t = s < 0 ? 7 : 10, k = t + 1, e = t + 2, o = s < 0 ? 14 : 15, kn = y => { const q = smooth((.63 - y) / .22); return q <= 0 ? one(t) : q >= 1 ? one(k) : [[t, 1 - q], [k, q]]; }, nn = crowd ? 7 : 16, fat = fem ? 1.04 : 1.06;
    const R = [[.96, .072, .092, .122, -.004], [.90, .086, .100, .126, -.002], [.83, .096, .102, .120, 0], [.76, .101, .096, .110, .001], [.68, .104, .089, .100, .005], [.61, .106, .084, .094, .009], [.55, .107, .081, .090, .011], [.50, .108, .080, .088, .008], [.44, .109, .078, .086, -.002], [.38, .109, .076, .084, -.008], [.31, .109, .072, .080, -.009], [.25, .110, .067, .074, -.005], [.19, .110, .065, .072, -.002]];
    const W = y => { const h = smooth((y - .82) / .16); return h > 0 ? [[0, h * .65], [t, 1 - h * .65]] : kn(y); }, fold = y => a => 1 + (!crowd && y > .25 ? .018 * sin(a * 4 + y * 15) : 0), row = (r, m, l) => [[s * r[1], r[0], r[4]], r[2] * m * fat, r[3] * m * fat, W(r[0]), fold(r[0]), l], P = crowd ? R.filter((_, i) => i % 2 === 0) : R;
    if (L.shorts || L.skirt) {
      const lk = L.skirt ? .80 : .84; b.mat = L.skirt ? M_CLOTH : M_SKIN;
      b.tube(P.filter(r => r[0] < .72).map(r => row(r, lk)), nn, () => L.skirt ? "#4a3f41" : skin, true);
      if (L.shorts) { b.mat = M_CLOTH; const T0 = R.filter(r => r[0] > .6).map(r => row(r, 1.02, 0)); b.tube([...T0, [[s * .107, .565, .01], .098, .108, W(.565)]], nn, i => i > 4 ? shade(leg, .9) : leg, true); b.tube([[[s * .11, .3, -.006], .060, .068, one(k)], [[s * .11, .27, -.006], .063, .070, one(k)], [[s * .11, .14, 0], .056, .062, one(k)]], nn, i => i ? "#d9d0bd" : "#b8483a", false); }
    } else if (L.tall) {
      b.mat = M_CLOTH; const T0 = P.filter(r => r[0] > .4).map(r => row(r, 1, 0)), lea = "#5f422c";
      b.tube([...T0, [[s * .11, .385, -.008], .084, .092, W(.41)], [[s * .11, .35, -.009], .074, .082, one(k)]], nn, () => leg, false, { uvU: 1.8, uvV: 2.2 });
      if (L.wool) {
        b.mat = M_CLOTH;
        b.tube([[[s * .11, .40, -.008], .074, .084, one(k)], [[s * .11, .396, -.008], .085, .095, one(k)], [[s * .11, .35, -.009], .084, .094, one(k)], [[s * .11, .344, -.009], .076, .086, one(k)]], nn, () => L.wool, false, { uvU: 2.2, uvV: .5 });
      }
      b.mat = M_LEATHER;
      b.tube([[[s * .11, .36, -.009], .076, .086, one(k)], [[s * .11, .26, -.006], .069, .078, one(k)], [[s * .11, .19, -.002], .061, .070, one(k)], [[s * .11, .14, 0], .061, .069, [[k, .5], [e, .5]]], [[s * .11, .1, .002], .059, .068, one(e)]], nn, () => lea, false, { uvU: 1.6, uvV: 1.6 });
    } else {
      b.mat = M_CLOTH; const T0 = P.map(r => row(r, 1, 0));
      b.tube([...T0, [[s * .11, .16, .004], .072, .081, one(k)], [[s * .11, .122, .008], .074, .086, [[k, .75], [e, .25]]], [[s * .11, .114, .008], .066, .076, [[k, .75], [e, .25]]]], nn, i => !crowd && i >= T0.length ? shade(leg, .88) : leg, false, { uvU: 1.8, uvV: 2.8 });
    }
    const boot = L.tall ? "#5f422c" : L.shorts ? "#7d5a38" : L.skirt ? "#3a2c27" : "#4a3527", bx = s * .11, fs = fem ? .92 : 1, toe = z => { const q = smooth((z - TOE + .025) / .05); return q <= 0 ? one(e) : q >= 1 ? one(o) : [[e, 1 - q], [o, q]]; };
    b.mat = M_LEATHER;
    b.tube([[[bx, .2, -.004], .052 * fs, .059 * fs, [[k, .85], [e, .15]]], [[bx, .15, 0], .055 * fs, .062 * fs, [[k, .5], [e, .5]]], [[bx, .1, .002], .057 * fs, .066 * fs, one(e)], [[bx, .05, .002], .056 * fs, .068 * fs, one(e)]], nn, () => boot, false, { uvU: 1.5, uvV: 1.2 });
    const Z = crowd ? [[-.075, .035, .07], [-.03, .054, .105], [.06, .056, .098], [.12, .06, .076], [.18, .046, .056], [.2, .02, .036]] : [[-.082, .024, .05], [-.072, .044, .085], [-.045, .054, .108], [0, .055, .12], [.045, .054, .112], [.085, .058, .092], [.115, .061, .079], [.15, .058, .07], [.18, .046, .058], [.198, .028, .044], [.205, .01, .032]];
    const len = crowd ? 6 : 12, layB = (rows, col, y0, grow) => b.grid(rows.length - 1, len, (i, a) => { const [z, w, h] = rows[i], hh = (y0 === undefined ? h : y0) - (y0 === undefined ? .018 : 0), c = -cos(a), sx = sin(a), y = y0 === undefined ? .018 + hh * Math.max(0, .5 + .5 * c) ** .8 : Math.max(0, .5 + .5 * c) * y0; return [bx + s * (z > .05 ? -.006 * smooth((z - .05) / .1) : 0) - sx * (w * fs + grow) * (y0 === undefined ? 1 : abs(sx) > .1 ? 1 / Math.max(.75, abs(sx)) * .92 : 1), y, z * fs + (grow ? Math.sign(z - .06) * grow * smooth(abs(z - .06) / .14) : 0)]; }, i => toe(rows[i][0]), () => col, { back: 1, uvU: 1.6, uvV: 1.6 });
    layB(Z, boot, undefined, 0); b.mat = M_CLOTH; layB(Z, "#221914", .026, .006);
    if (!crowd) for (const [z, y] of [[.05, .112], [.073, .101], [.095, .09]]) b.box(.048, .006, .009, "#cdbb95", bx, y * .98, z, e, .4, 0, 0);
  }
  b.mat = M_CLOTH;
  if (L.skirt) {
    const hang = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1), w = q * .8; return [[0, 1 - w], [7, w * (1 - r)], [10, w * r]]; };
    const rows = [[1.035, .162, .122, 0], [1, .184, .142, 0], [.93, .204, .166, 0], [.84, .216, .184, .15], [.74, .226, .198, .45], [.63, .236, .208, .75], [.52, .244, .218, .9], [.42, .252, .226, 1]];
    const fold = q => a => 1 + (crowd ? 0 : .048 * q * sin(a * 11) + .022 * q * sin(a * 5 + .8)), S = (m, d = 0) => rows.map(([y, x, z, q]) => [[0, y + d, -.004], x + m, z + m, hang(q), fold(q)]);
    b.tube(S(0), crowd ? 12 : 36, i => i === rows.length - 2 ? shade(L.skirt, .84) : L.skirt, false, { uvU: 3, uvV: 2.2 });
    if (L.apron) b.tube(S(.011).slice(0, 7), crowd ? 12 : 36, (i, a) => abs(wrap(a)) < .78 ? (i === 0 ? shade(L.apron, .86) : L.apron) : (i === 0 ? shade(L.apron, .86) : null), false, { uvU: 2.2, uvV: 1.8 });
  } else if (L.apron) {
    const w = q => a => { const r = clamp(.5 + sin(a) * .9, 0, 1); return [[0, 1 - q], [7, q * (1 - r)], [10, q * r]]; };
    b.tube([[1.04, 0], [1, 0], [.93, .1], [.84, .4], [.74, .7], [.64, .85]].map(([y, q], i) => [[0, y, .012], .198 + i * .004, .16 + i * .002, w(q), a => i < 2 ? 1 + belly * .4 * Math.max(0, F(a)) : 1]), n, (i, a) => i === 0 ? shade(L.apron, .84) : abs(wrap(a)) < .95 ? L.apron : null, false);
  }
  if (L.apron) { half(1.03, 1.4, .014, L.apron, y => .95 - .4 * smooth((y - 1.06) / .3), 7); strap(1.385, 1.568, .015, shade(L.apron, .88), y => .44 + .35 * smooth((y - 1.45) / .12), .09); }

  /* ---- 4. ANATOMICALLY SCULPTED REALISTIC HEAD & FACE (TRUE PROPORTIONS, DEEP EYES, CRISP NOSE, NATURAL LIPS) ---- */
  const wide = fem ? .945 : 1.0, jawW = fem || L.kid ? -.002 : .0060, big = L.nose ? 1.24 : L.kid ? .74 : fem ? .85 : 1.0;
  const surf = (a, y, k = 0) => {
    a = wrap(a); const A = abs(a), ca = cos(a), sa = sin(a);
    const [w0, f, c] = along(HEAD, clamp(y, 1.588, 1.860));
    const w = w0 * wide + jawW * bump(y - 1.654, .028) - (fem ? .0035 : 0) * bump(y - 1.630, .022);
    const z0 = (f + c) / 2, r = (f - c) / 2;
    let x = sa * w, z = z0 + ca * r;
    if (ca > -.15) {
      const e = abs(x), fc = smooth((ca + .15) / .45);
      /* Deep anatomical orbital sockets & prominent supraorbital brow ridge */
      const sock = bump(e - EYE[0] * wide, .0185) * bump(y - EYE[1], .0140);
      const brow = bump(e - .034 * wide, .026) * bump(y - 1.758, .0115) * (fem ? .68 : 1.08);
      const glabella = bump(e, .012) * bump(y - 1.745, .009);
      /* Zygomatic cheekbones & gentle buccal cheek planes (butter-smooth shading) */
      const cheek = bump(e - .051 * wide, .026) * bump(y - 1.714, .021);
      const hollow = bump(e - .048 * wide, .025) * bump(y - 1.674, .022) * (belly ? .2 : 1.0);
      /* Crisp 3D Mediterranean nose: prominent bridge, rounded tip, flared alar wings, recessed underside nostrils */
      const noseY = smooth((y - 1.686) / .010) * (1 - smooth((y - 1.742) / .015));
      const bridgeW = lerp(.0115, .0068, smooth((y - 1.696) / .042)) * (.55 + .45 * big);
      const tipH = (.010 + .0185 * smooth((1.744 - y) / .044) * smooth((y - 1.686) / .010)) * big;
      const noseBridge = noseY * bump(e, bridgeW) * tipH;
      const noseTip = bump(e, .010 * big) * bump(y - 1.699, .0090) * .0092 * big;
      const alar = bump(e - .0135 * big, .0068 * big) * bump(y - 1.694, .0062) * .0088 * big;
      const nostril = bump(e - .0076 * big, .0038 * big) * bump(y - 1.6885, .0034) * .0048 * big;
      /* Philtrum, full sculpted Cupid's bow lips, subtle mouth crease, sculpted chin pad */
      const philtrum = bump(e, .0046) * bump(y - 1.680, .0065) * .0024;
      const muzzle = bump(e, .031) * bump(y - 1.667, .018) * .0060;
      const bow = 1 - .28 * bump(e, .0045);
      const upLip = bump(e, .0215) * bump(y - 1.6725, .0045) * .0065 * bow;
      const loLip = bump(e, .0190) * bump(y - 1.6620, .0054) * .0074;
      const mouthIn = bump(e, .0230) * bump(y - 1.6675, .0024) * .0038;
      const chinCrease = bump(e, .022) * bump(y - 1.650, .0062) * .0036;
      const chinPad = bump(e, .019) * bump(y - 1.628, .013) * (fem ? .0052 : .0076);
      const temple = bump(A - 1.15, .28) * bump(y - 1.758, .024);
      z += fc * (-.0145 * sock + .0062 * brow - .0016 * glabella + .0056 * cheek - .0014 * hollow + noseBridge + noseTip + alar - nostril - philtrum + muzzle + upLip + loLip - mouthIn - chinCrease + chinPad);
      x += Math.sign(x || 1) * fc * (.0046 * cheek - .0032 * temple);
    }
    const v = smooth((y - 1.800) / .060);
    return [x + sa * k * (1 - v * .55), y + k * v, z + ca * k * (1 - v * .55)];
  };

  const HY = crowd
    ? [1.588, 1.610, 1.642, 1.674, 1.708, 1.740, 1.778, 1.820, 1.848, 1.860]
    : [1.588, 1.602, 1.610, 1.620, 1.632, 1.645, 1.654, 1.661, 1.665, 1.6675, 1.6705, 1.6745, 1.680, 1.686, 1.690, 1.694, 1.699, 1.706, 1.714, 1.722, 1.730, 1.736, 1.743, 1.750, 1.758, 1.768, 1.780, 1.794, 1.808, 1.824, 1.840, 1.852, 1.860];
  const jawed = k => k <= 0 ? H : k >= 1 ? [[16, 1]] : [[2, 1 - k], [16, k]];
  const JW = (y, a) => crowd ? H : jawed(smooth((1.6675 - y) / .010) * smooth((cos(a) + .05) / .50));

  const sk = new T.Color(skin);
  b.mat = M_SKIN;
  b.grid(HY.length - 1, crowd ? 12 : 48, (i, a) => surf(a, HY[i]), (i, a) => JW(HY[i], a), (i, a) => {
    const y = HY[i], wa = wrap(a), ca = cos(wa), e = abs(sin(wa) * .086 * wide);
    const c = new T.Color().copy(sk);
    if (y > 1.824 && L.hat && L.hat !== "bald") return hair;
    if (ca > 0) {
      /* 3-zone natural Mediterranean facial warmth & sculptural AO */
      c.lerp(blush, .44 * bump(e - .048 * wide, .022) * bump(y - 1.712, .018));
      c.lerp(noseRed, .48 * bump(e, .014 * big) * bump(y - 1.698, .011));
      /* orbital socket depth shadow & nasal underside shadow */
      c.lerp(shadowSkin, .42 * bump(e - EYE[0] * wide, .016) * bump(y - EYE[1] - .003, .011));
      c.lerp(shadowSkin, .76 * bump(e - .0076 * big, .0042 * big) * bump(y - 1.6885, .0035));
      c.lerp(shadowSkin, .32 * smooth((1.614 - y) / .022)); /* submental shadow under jaw */
      /* natural sculpted lips painted directly into the face skin (ZERO floating buck-tooth gap!) */
      const smileY = 1.6675 + (L.sad ? -.0045 : .0030) * clamp((e / .024) ** 2, 0, 1);
      const lipW = .0235 * (fem ? .96 : 1.0);
      const env = Math.sqrt(Math.max(0, 1 - (e / lipW) ** 2));
      if (env > 0) {
        const upH = (fem ? .0068 : .0054) * env * (1 - .25 * bump(e, .0045));
        const loH = (fem ? .0076 : .0066) * env;
        const inUp = smooth((y - (smileY - .0008)) / .0014) * smooth(((smileY + upH) - y) / .0020);
        const inLo = smooth(((smileY + .0006) - y) / .0014) * smooth((y - (smileY - loH)) / .0022);
        const seam = bump(y - smileY, .0016) * env;
        c.lerp(lipCol, .92 * inUp);
        c.lerp(lipLow, .86 * inLo);
        c.lerp(shadowSkin, .58 * seam);
      }
      /* smooth baked age creases for older villagers (nasolabial, forehead, crow's feet — zero floating strips!) */
      if (L.old || L.hair === 3) {
        const nlf = bump(e - (.015 + clamp((1.696 - y) * .56, 0, .024)), .0045) * smooth((1.698 - y) / .008) * smooth((y - 1.656) / .012);
        const fore1 = bump(y - 1.778, .0022) * bump(e, .036);
        const fore2 = bump(y - 1.788, .0020) * bump(e, .032);
        const crows = bump(e - .055 * wide, .007) * bump(y - 1.734, .006);
        c.lerp(shadowSkin, .45 * nlf + .26 * (fore1 + fore2) + .24 * crows);
      }
      if (!fem) c.lerp(stubble, .72 * smooth((1.686 - y) / .022) * smooth((y - 1.598) / .016) * smooth(ca + .25));
    }
    return c;
  }, { soft: 1, dense: crowd ? 0 : .48, uvU: 2.0, uvV: 2.0 });

  const lay = (lo, hi, thick, col, o = {}) => {
    const rows = o.rows || 6, T0 = i => i === 0 ? 0 : i === 1 ? .02 : (i - 1) / (rows - 1);
    return b.grid(rows, o.n || (crowd ? 12 : 30), (i, a) => {
      const A = abs(wrap(a)), l = lo(A, a), h = hi(A, a), t = T0(i);
      const c = smooth((t - .6) / .4) * (h > 1.854);
      return surf(a, lerp(l, h, t), i === 0 ? -.0025 : o.flat && i === rows ? -.0025 : lerp(thick(a, t, A), thick(2, t, 2), c));
    }, o.W || (() => H), typeof col === "function" ? col : () => col, o);
  };
  const strands = (k, d) => (a, t) => k * (1 + d * sin(a * 11 + t * 2) * (1 - t) + d * .6 * sin(a * 5 + 1)), edge = q => A => along(LINE[q], A)[0], top = () => 1.860;
  const streak = (i, a) => shade(hair, .92 + .06 * sin(a * 13 + i * .5) + .04 * sin(a * 5.3 - i * .3) - .05 * (i < 1));

  /* Smooth sculpted 3D ears nestled naturally at temple-to-nose height */
  if (L.hat !== "scarf") {
    b.mat = M_SKIN;
    for (const s of [-1, 1]) {
      const ex = surf(1.54, 1.722)[0] * s, ez = -.009;
      b.ball(.021, skin, ex + s * .0018, 1.722, ez, 2, .42, 1.18, .72, .16, -s * .14, 0, crowd ? 6 : 12);
      if (!crowd) {
        b.ball(.0135, shade(skin, .80), ex + s * .0056, 1.722, ez + .0020, 2, .36, 1.02, .60, .16, -s * .14, 0, 9);
        b.ball(.0078, skin, ex + s * .0020, 1.701, ez + .0015, 2, .48, .80, .64, 0, -s * .10, 0, 8);
      }
    }
  }

  /* Deep-set glossy eyes (M_EYE), bright alert almond eyelids (M_SKIN), lash rim & arched brows (M_HAIR) */
  if (crowd) {
    b.mat = M_EYE;
    for (const s of [-1, 1]) { const q = surf(s * .42, EYE[1]); b.ball(.008, "#2b2017", q[0], EYE[1], q[2] + .001, 2, 1, 1.1, .5, 0, 0, 0, 6); }
  } else {
    const iris = L.eyes || ["#4f321c", "#5e3e22", "#382412", "#4c6d82", "#2d1d12"][L.skin];
    const limbal = shade(iris, .36);
    for (const s of [-1, 1]) {
      const [x, y, z] = [EYE[0] * s * wide, EYE[1], EYE[2] - .0020];
      /* Deep-set glossy clearcoat eyeball: warm sclera + centered dark limbal ring + iris + pupil + flush sky catchlight */
      b.mat = M_EYE;
      b.ball(EYE_R, "#e9e2d6", x, y, z, 2, 1.04, .98, .96, 0, 0, 0, 16);
      b.ball(.0062, limbal, x + s * .0004, y - .0001, z + .0092, 17, 1, 1.02, .44, 0, 0, 0, 14);
      b.ball(.0055, iris, x + s * .0004, y - .0001, z + .0097, 17, 1, 1.02, .42, 0, 0, 0, 14);
      b.ball(.0028, "#0a0705", x + s * .0004, y - .0001, z + .0108, 17, 1, 1.02, .36, 0, 0, 0, 12);
      b.ball(.0011, "#ffffff", x + s * .0004 + .0018, y + .0018, z + .0113, 17, 1, 1, .16, 0, 0, 0, 6);
      /* Alert, relaxed almond upper eyelid (covers top ~15% of iris naturally, blinks cleanly via bone 13!) */
      b.mat = M_SKIN;
      const lid = (r, t0, t1, col, sx = 1) => b.shape(new T.SphereGeometry(r, 16, 6, 0, 6.2832, t0, t1 - t0), col, x, y, z, 13, 1.09 * sx, 1.02, 1.03, -.32, 0, 0);
      lid(EYE_R + .0013, 0, 1.54, shade(skin, .91));
      /* Dark upper lash line hugging the almond eyelid edge */
      b.mat = M_HAIR;
      lid(EYE_R + .0017, 1.46, 1.58, "#1e130e", fem ? 1.04 : 1.01);
      /* Fitted lower eyelid cradling the bottom of the iris */
      b.mat = M_SKIN;
      b.shape(new T.SphereGeometry(EYE_R + .0011, 14, 4, 0, 6.2832, 2.08, 1.00), shade(skin, .95), x, y, z, 2, 1.08, 1.02, 1.02, -.06, 0, 0);
      /* Natural arched eyebrows along supraorbital brow ridge */
      b.mat = M_HAIR;
      const brow = L.old ? "#b7b3aa" : shade(hair, .78), bt = fem || L.kid ? .0028 : L.old ? .0052 : .0042;
      const mid = A => 1.757 + (L.sad ? .008 * (1 - abs(A) / .45) : 0) + .0045 * sin((A - .16) * 4.2) - .0055 * smooth((A - .50) / .28);
      lay(A => mid(A) - bt * (1 - .52 * smooth((A - .42) / .32)), A => mid(A) + bt * (1 - .68 * smooth((A - .42) / .32)), () => .0026, brow, { a0: s > 0 ? .17 : -.66, a1: s > 0 ? .66 : -.17, n: 9, rows: 3, flat: 1 });
    }
    /* Recessed inner mouth cavity (ONLY visible when jaw drops during speaking — zero buck teeth when closed!) */
    b.mat = M_SKIN;
    b.ball(.016, "#421917", 0, 1.666, .080, 2, 1.25, .42, .65, 0, 0, 0, 8);
  }

  /* Sculpted mustache & jaw-weighted beard */
  b.mat = M_HAIR;
  if (L.beard) {
    lay(() => 1.602, A => along([[0, 1.656], [.2, 1.656], [.34, 1.674], [.52, 1.688], [.85, 1.696], [1.14, 1.716], [1.32, 1.734]], A)[0], (a, t) => .0105 * (1 - .52 * t) * (1 + .14 * sin(a * 15)), (i, a) => Math.floor((a + 9) * 5) % 3 ? hair : shade(hair, .88), { a0: -1.32, a1: 1.32, n: crowd ? 9 : 26, rows: 6, W: (i, a) => JW(i < 4 ? 1.61 : 1.672, a), uvU: 3, uvV: 1.5 });
  }
  if (L.beard || L.tache) {
    for (const s of [-1, 1]) {
      const q = surf(s * .19, 1.680);
      b.ball(.0195, L.tache ? shade(hair, .92) : hair, s * .0145, 1.6795, q[2] + .0022, 2, 1.08, .34, .46, 0, -s * .28, 0, crowd ? 6 : 10);
    }
  }

  /* ---- 5. REALISTIC HAIRSTYLES (M_HAIR, DOUBLE-SIDED) & PROPORTIONATE HEADWEAR ---- */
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
  } else if (hat === "bald") {
    b.mat = M_HAIR;
    lay(edge("ring"), A => Math.max(edge("ring")(A), along([[0, 1.870], [1, 1.790], [1.4, 1.780], [3.15, 1.768]], A)[0]), strands(.008, .15), streak, { soft: 1, rows: 4, flat: 1, a0: 1.15, a1: 5.133, uvU: 3, uvV: 1.2 });
  } else if (hat === "long") {
    b.mat = M_HAIR;
    lay(edge("long"), top, (a, t) => (.011 + .012 * smooth(t * 2) + .005 * sin(a * 9) * (1 - t)) * (1 - .32 * bump(wrap(a), .10) * smooth((t - .3) / .5)), (i, a) => abs(wrap(a)) < .08 && i > 4 ? shade(hair, .78) : streak(i, a), { soft: 1, rows: 9, uvU: 4.5, uvV: 2.4 });
    /* Symmetric flowing hair drape framing temples and sweeping cleanly behind & over both shoulders (zero spiky neck clips!) */
    const rows = crowd ? 6 : 16, cols = crowd ? 8 : 22;
    for (const side of [-1, 1]) {
      b.grid(rows, cols, (i, t) => {
        const vi = i / rows, vj = t;
        const aPart = side * lerp(.18, 3.1416, vj), aFrame = side * lerp(1.52, 3.1416, Math.pow(vj, .72));
        const a = lerp(aPart, aFrame, smooth(vi / .44)) + .022 * sin(vi * 6 + vj * 5);
        const y = lerp(1.854 - vj * .008, 1.462 - .034 * sin(vj * 3.1416), vi);
        const wave = crowd ? 0 : .0034 * sin(vj * 20 + vi * 5);
        if (y > 1.640) return surf(a, y, .012 + .010 * sin(vi * 2.5) + wave);
        const fall = (1.640 - y) / .18, q = surf(a, 1.640, .015 + wave);
        return [q[0] * (1 + .30 * fall * (1 - .40 * vj)) + side * (.010 * fall + .005 * sin(fall * 4 + vj * 4)), y, q[2] - .036 * fall - .016 * vj * fall];
      }, i => { const vi = i / rows; return vi > .66 ? [[2, .52], [1, .48]] : H; }, (i, t) => streak(i, t * 5), { a1: 1, back: side < 0, uvU: 2.8, uvV: 2.8 });
    }
  } else if (hat === "bun") {
    b.mat = M_HAIR;
    lay(edge("up"), top, (a, t) => .010 + .009 * smooth(t * 2) + .0025 * sin(a * 14) * (1 - t), streak, { soft: 1, rows: 8, uvU: 4.5, uvV: 2.0 });
    b.ball(.040, hair, 0, 1.768, -.124, 2, 1.06, .95, .86, 0, 0, 0, crowd ? 7 : 14);
    if (!crowd) { b.mat = M_CLOTH; b.shape(new T.TorusGeometry(.032, .0065, 6, 16), L.cloth || shade(hair, .7), 0, 1.762, -.104, 2, 1, 1, 1, -.32, 0, 0); }
  } else if (hat === "scarf") {
    const c = L.cloth || "#8a3b3b";
    b.mat = M_HAIR;
    lay(A => 1.794 - .018 * A, () => 1.818, strands(.006, .2), hair, { a0: -.85, a1: .85, n: 14, rows: 3, uvU: 2.5, uvV: .8 });
    b.mat = M_CLOTH;
    lay(edge("scarf"), top, (a, t) => .014 + .005 * sin(a * 4 + 1) * (1 - t) + .005 * smooth(t * 3), (i, a) => i === 1 ? shade(c, .82) : c, { rows: 9, uvU: 2.5, uvV: 2.2 });
    if (!crowd) {
      b.tube([[[0, 1.548, -.016], .088, .084, one(1)], [[0, 1.576, -.005], .074, .080, [[1, .5], [2, .5]]], [[0, 1.602, .004], .074, .084, H]], 18, () => shade(c, .92), false, { uvU: 2, uvV: .8 })
        .ball(.016, c, 0, 1.578, .078, 2, 1.25, .95, .85, 0, 0, 0, 10)
        .tube([[[0, 1.576, .082], .012, .008, one(1)], [[-.016, 1.548, .092], .015, .007, one(1)], [[-.024, 1.522, .095], .012, .005, one(1)]], 8, () => c, true)
        .tube([[[0, 1.576, .082], .012, .008, one(1)], [[.016, 1.550, .090], .015, .007, one(1)], [[.024, 1.526, .092], .012, .005, one(1)]], 8, () => shade(c, .88), true);
    }
    b.tube([[[0, 1.460, -.112], .012, .012, one(1)], [[0, 1.538, -.112], .072, .018, one(1)], [[0, 1.616, -.100], .088, .034, H]], 12, () => shade(c, .86), true);
  } else if (hat === "beanie") {
    const c = L.cloth || "#c0503c"; short(1.792); b.mat = M_CLOTH;
    lay(A => 1.782 - .022 * smooth((A - .8) / 1), top, (a, t) => t < .18 ? .020 : .015 + .013 * smooth(t * 1.3), (i, a) => i < 2 ? (Math.floor(a * 7) % 2 ? shade(c, .82) : shade(c, .92)) : c, { rows: 8, uvU: 3, uvV: 1.8 });
    if (!crowd) b.ball(.021, shade(c, 1.1), 0, 1.894, -.014, 2, 1, .9, 1, 0, 0, 0, 8);
  } else if (hat === "cap") {
    short(1.798); b.mat = M_CLOTH; const c = L.capc || "#6b6055", d = shade(c, .86);
    b.tube([[[0, 1.782, -.010], .092, .108, H], [[0, 1.804, -.008], .100, .116, H], [[0, 1.828, .002], .110, .130, H], [[0, 1.852, .006], .106, .128, H], [[0, 1.870, .004], .086, .108, H], [[0, 1.880, -.002], .052, .070, H], [[0, 1.884, -.004], .016, .022, H]], crowd ? 10 : 22, (i, a) => i === 0 ? shade(c, .74) : Math.floor(a / 6.2832 * 8) % 2 ? c : d, true, { uvU: 2.5, uvV: 1.5 });
    b.grid(2, 12, (i, a) => { const k = [0, .65, 1][i]; return [sin(a) * (.088 + .008 * k), 1.796 - .016 * k - .012 * k * (1 - cos(a)), .004 + cos(a) * (.100 + .054 * k)]; }, () => H, () => shade(c, .72), { a0: -1.05, a1: 1.05 });
    b.grid(2, 12, (i, a) => { const k = [0, .65, 1][i]; return [sin(a) * (.088 + .008 * k), 1.791 - .016 * k - .012 * k * (1 - cos(a)), .004 + cos(a) * (.100 + .054 * k)]; }, () => H, () => shade(c, .48), { a0: -1.05, a1: 1.05, back: 1 });
  } else if (hat === "straw") {
    short(1.798); const s1 = "#e2c993", s2 = "#d4b77d", N = crowd ? 12 : 28;
    const wob = (a, k) => 1 + k * (.028 * sin(a * 2 + .6) + .016 * sin(a * 5 + 1)), RIM = [.096, .126, .162, .196, .220];
    const brim = d => (i, a) => { const k = i / 4, r = RIM[i] * wob(a, k); return [sin(a) * r, 1.804 - d - .004 * k + k * k * (.032 * sin(a) ** 2 - .014 * cos(a) ** 2 + .018 * cos(a)), -.010 + cos(a) * (r * 1.03 + .010)]; };
    b.mat = M_STRAW;
    b.grid(4, N, (i, a) => brim(0)(4 - i, a), () => H, i => i === 0 ? "#b8965f" : i % 2 ? s1 : s2, { uvU: 3.5, uvV: 1.2 });
    b.grid(4, N, brim(.005), () => H, () => "#8d7046", { uvU: 3.5, uvV: 1.2 });
    const pin = k => a => 1 - k * (.28 * bump(abs(wrap(a)) - .62, .4) + .05 * cos(a) ** 2);
    b.mat = M_LEATHER;
    b.tube([[[0, 1.796, -.009], .098, .114, H], [[0, 1.814, -.009], .100, .116, H]], N, () => "#4a3322", false, { uvU: 2, uvV: .2 });
    b.mat = M_STRAW;
    b.tube([[[0, 1.812, -.009], .099, .115, H], [[0, 1.836, -.010], .096, .112, H, pin(.35)], [[0, 1.862, -.012], .088, .104, H, pin(.78)], [[0, 1.880, -.014], .072, .090, H, pin(1)], [[0, 1.888, -.015], .044, .064, H, pin(1)], [[0, 1.882, -.016], .002, .018, H]], N, (i, a, j) => (i + (crowd ? 0 : j % 2)) % 2 ? s1 : s2, false, { uvU: 3.5, uvV: 1.4 });
  }
  return b.geo(false);
}
const made = new Map();
export function person(name, small = 1, crowd = false) {
  const id = name + crowd, L = looks(name); if (!made.has(id)) made.set(id, build(L, crowd));
  const [g] = made.get(id), o = new T.Group(), bones = BIND.map(q => { const x = new T.Bone(); x.position.set(...q); return x; }), sk = new T.Skeleton(bones), body = new T.SkinnedMesh(g, getMaterials());
  o.add(...bones); for (const x of bones) x.updateMatrixWorld(); sk.calculateInverses();
  body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.05, 0), 1.85); o.add(body); body.castShadow = body.receiveShadow = true;
  o.scale.setScalar(small); o.userData = { bones, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; head(o, L); pose(o, stand(0, o)); return o;
}

const head = (o, L) => { const k = o.userData.head = L.kid ? 1.16 : 1; o.userData.bones[2].scale.setScalar(k); };

export const WEAR = { hat: ["straw", "cap", "beanie", "scarf", "hair", "long", "bun", "bald"], shirt: ["#ae462c", "#476a8c", "#66804f", "#cfa147", "#e0d6c0", "#7f5a74", "#2e2d31", "#bd7443"], cut: 5, pant: PANT.length, hair: HAIR.length, skin: SKIN.length, face: 3 };
export function dress(o, w) {
  const L = LOOKS.You = { sad: w.sad || 0, kid: w.kid || 0, skin: w.skin || 0, shirt: WEAR.shirt[w.shirt || 0], pant: [1, 0, 2, 3, 4][w.pant || 0], hat: WEAR.hat[w.hat || 0], hair: w.hair || 0, plaid: (w.cut || 0) % 4 === 0 ? 1 : 0, roll: 1, tall: 1, vest: !w.cut ? "#3f5c7c" : w.cut === 2 ? "#4b443c" : 0, wool: w.cut ? 0 : "#e6dabb", bib: w.cut === 3 ? "#3f5f86" : 0, beard: w.face === 1 ? 1 : 0, tache: w.face === 2 ? 1 : 0, cloth: WEAR.shirt[((w.shirt || 0) + 3) % 8] }; if (w.hat < 2 || w.hat > 3) L.cloth = 0;
  made.delete("Youfalse"); const g = build(L, false); made.set("Youfalse", g); if (o) { const m = o.children.find(m => m.isSkinnedMesh); m.geometry.dispose(); m.geometry = g[0]; m.material = getMaterials(); head(o, L); }
}

/* ---- from a pose to the bones ---- */
const P0 = [0, .93, 0, 0, 0, 0, .03, 0, 0, 0, -.265, .91, .06, .265, .91, .06, -.11, .1, .02, 0, .11, .1, -.02, 0, .20];
const E = new T.Euler(), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new T.Matrix4(), QH = new T.Quaternion(), QC = new T.Quaternion(), QF = new T.Quaternion();
const aim = (bone, from, to, pole) => {
  bone.position.copy(from); Y.copy(from).sub(to); if (Y.lengthSq() < 1e-8) Y.set(0, 1, 0); else Y.normalize();
  Z.copy(pole).addScaledVector(Y, -pole.dot(Y));
  if (Z.lengthSq() < 1e-4) { Z.set(abs(Y.z) < .8 ? 0 : 1, 0, abs(Y.z) < .8 ? 1 : 0).addScaledVector(Y, -Y.dot(Z)); }
  Z.normalize(); X.copy(Y).cross(Z); M.makeBasis(X, Y, Z); bone.quaternion.setFromRotationMatrix(M);
};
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
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * 1.15), kFoot = Math.max(kBody, u.live * u.live * .92);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : kBody);
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .04, q[2]); b[0].quaternion.copy(QH); const base = V(q[0], q[1] + .04, q[2]), chest = V(0, .22, 0).applyQuaternion(QH).add(base); QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .3, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC); b[2].position.copy(V(0, .42, 0).applyQuaternion(QC).add(chest)); b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  const now = typeof performance === "undefined" ? 0 : performance.now() / 1000, bl = (now + u.ph * 3.1) % (3.1 + u.ph * .3), shut = u.nap ? 1 : bl < .16 ? sin(bl / .16 * 3.1416) : 0, on = (i, x, y, z) => { b[i].position.set(x, y - 1.62, z).applyQuaternion(b[2].quaternion).multiplyScalar(b[2].scale.x).add(b[2].position); b[i].scale.copy(b[2].scale); b[i].quaternion.copy(b[2].quaternion); };
  on(13, 0, EYE[1], EYE[2]); b[13].quaternion.multiply(QH.setFromEuler(E.set(shut * .88, 0, 0)));
  const say = u.say || 0, syl = say && Math.max(0, sin(now * 17 + u.ph) * .6 + sin(now * 11.3 + u.ph * 2) * .55) * (sin(now * 2.1 + u.ph) > -.75 ? 1 : 0), open = u.nap ? .04 : say * (.016 + .095 * syl); u.jaw = (u.jaw || 0) + (open - (u.jaw || 0)) * .45; on(16, ...JAW); b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));
  const g = Math.floor(now * .8 + u.ph), rest = say || g % 3 === 0 ? 0 : 1, ex = rest * sin(g * 7.3) * .0020, ey = rest * sin(g * 4.1) * .0010; u.ex = (u.ex || 0) + (ex - (u.ex || 0)) * .4; u.ey = (u.ey || 0) + (ey - (u.ey || 0)) * .4; on(17, u.ex, EYE[1] + u.ey, EYE[2] - abs(u.ex) * .22);
  QH.copy(b[0].quaternion);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = V(sg * .235, .32, 0).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]);
    const raise = smooth((to.y - sh.y + .22) / .55), reach = smooth((to.z - sh.z - .18) / .35);
    const pl = V(sg * (q[24] + .32 * raise + .18 * reach), lerp(-.35, -1.05, raise), lerp(-1, -.28, raise)).applyQuaternion(QC);
    u.hands[s].copy(limb(b[3 + s * 2], b[4 + s * 2], sh, to, UP_ARM, FORE, pl, -1));
    const hp = V(sg * .105, -.04, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4], q[18 + s * 4]), kn = V(sg * (p.knees || .10), 0, 1).applyQuaternion(QH), e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn);
    const t = q[19 + s * 4], F = b[9 + s * 3], N = b[14 + s], yaw = sg * .085 + q[5] * .5 * (1 - u.live); F.position.copy(e); F.quaternion.setFromEuler(E.set(t, yaw, 0, "YXZ")); TB.set(0, -.07, TOE).applyQuaternion(F.quaternion).add(e); const near = 1 - smooth((TB.y - (p.grade || 0) * TB.z - .035) / .1), turn = t > 0 ? -Math.min(1.05, t) * (.25 + .75 * near) : 0; N.position.copy(TB); N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
  }
}

/* ---- poses ---- */
export function stand(t, o, look = 1) {
  const p = P0.slice(), i = o.userData.ph, w = sin(t * .42 + i) * .7 + sin(t * .21 + i * 1.7) * .3, br = sin(t * 1.65 + i);
  p[0] = .012 + w * .022; p[1] = .926 + br * .005; p[4] = .015 + w * .022; p[5] = -.04 + w * .03;
  p[6] = .035 + br * .011 + (o.userData.old ? .14 : 0); p[7] = .03 - w * .025;
  p[9] = look * .52 * smooth(sin(t * .31 + i * 2) * 1.5) - look * .24; p[8] = .04 * sin(t * .47 + i);
  p[10] = -.258 + p[0] * .6; p[13] = .258 + p[0] * .6; p[11] = .908 + br * .007; p[14] = .912 + br * .007; p[12] = .065 - w * .012; p[15] = .072 + w * .012;
  p[16] = -.112; p[18] = .03; p[20] = .112; p[22] = -.03; p[24] = .18; return p;
}
export function jump(o, vy = 0) {
  const p = P0.slice(), up = clamp(vy / 5.5, -1, 1), rise = smooth((up + .2) / 1.2);
  p[1] = .93 + .03 * rise; p[3] = lerp(.14, -.06, rise); p[6] = lerp(.12, .02, rise); p[8] = lerp(.16, -.12, rise);
  p[10] = -.34 - .06 * rise; p[13] = .34 + .06 * rise; p[11] = p[14] = lerp(1.06, 1.24, rise); p[12] = lerp(.12, .24, rise); p[15] = lerp(.18, .08, rise);
  p[16] = -.12; p[17] = lerp(.20, .38, rise); p[18] = lerp(.16, .24, rise); p[19] = lerp(.18, -.22, rise);
  p[20] = .12; p[21] = lerp(.16, .22, rise); p[22] = lerp(-.08, -.26, rise); p[23] = lerp(.28, .55, rise); p[24] = .42; return p;
}
const GAIT = [[0, .68, .3], [.6, .66, .42], [1.3, .61, .63], [1.8, .585, .76], [2.3, .562, .86], [2.8, .545, .95], [3.4, .43, 1.09], [4, .37, 1.25], [5.5, .3, 1.6], [9.4, .215, 2.25], [14, .2, 2.9]];
const gait = v => { let i = 1; while (i < GAIT.length - 1 && v > GAIT[i][0]) i++; const a = GAIT[i - 1], b = GAIT[i], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1); return [smooth((v - 2.6) / 1.7), lerp(a[1], b[1], k), lerp(a[2], b[2], k), clamp((v - 4) / 5.4, 0, 1)]; };
export const paces = v => v / (2 * gait(v)[2]);
export const landing = v => { const [run, D, L] = gait(v); return 2 * L * D * lerp(.42, .38, run); };
const HEEL = .07, BALL = TOE, ANK = .1;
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
const shoulder = (p, sg) => { QH.setFromEuler(E.set(p[3], p[5], p[4], "YXZ")); QC.setFromEuler(E.set(p[3] + p[6], p[5] + p[7], p[4] * .3, "YXZ")); const c = V(0, .22, 0).applyQuaternion(QH); return V(sg * .235, .32, 0).applyQuaternion(QC).add(c).add(V(p[0], p[1] + .04, p[2])); };
export function walk(o, v = 2, grade = o.userData.grade || 0) {
  const u = o.userData, p = P0.slice(), f = u.step % 1, [run, D, L, fast] = gait(v), S = 2 * L * D, calm = smooth(v / 1.7), W = (n, b) => cos(n * 6.28319 * (f - b)), old = u.old;
  const front = S * lerp(.42, .38, run), strike = lerp(.34 * calm, .12, run), off = lerp(.96 * calm, 1.08, run), sides = [];
  for (const s of [0, 1]) { const a = (f + s * .5) % 1, i = 16 + s * 4, [z, y, r] = a < D ? planted(a / D, S, front, strike, off, run) : swung((a - D) / (1 - D), D, S, front, strike, off, run, fast); p[i] = (s ? 1 : -1) * lerp(.088, .062, run); p[i + 2] = z * (0.2 + 0.8 * calm); p[i + 1] = lerp(.1, y + grade * z, 0.25 + 0.75 * calm); p[i + 3] = r * calm - Math.atan(grade) * (a < D ? 1 : .5); sides.push([a, p[i + 2], p[i + 1]]); }
  const mid = D * .5; p[1] = lerp(lerp(.928, .916, calm) + lerp(.004, .022, calm) * W(2, mid + .005), lerp(.908, .898, fast) - lerp(.032, .042, fast) * W(2, mid + .01), run) - old * .012;
  p[0] = -lerp(.026 * calm, .014, run) * W(1, mid); p[4] = lerp(.045 * calm, .042, run) * W(1, mid - .06); p[5] = lerp(.11 * calm, .18, run) * W(1, .02); p[7] = -p[5] - lerp(.11 * calm, .22, run) * W(1, .04);
  p[3] = lerp(.02 + .025 * calm, lerp(.11, .21, fast), run) + clamp(grade, -.5, .5) * .22; p[6] = .025 + .014 * W(2, .06) + run * .035 + old * .15; p[2] = 0; p[8] = -(p[3] + p[6]) * .42 - .008 * W(2, .1); p[9] = -(p[5] + p[7] * .62);
  let roof = 9; for (const [a, z, y] of sides) if (a < D || a > .93) { const d = z - p[2]; roof = Math.min(roof, y + Math.sqrt(Math.max(.2, .705 - d * d))); } if (p[1] > roof - .010) { const e = p[1] - roof + .010; p[1] -= (e > .024 ? e - .012 : e * e / .048) * (1 - run * .78); }
  for (const s of [0, 1]) { const sg = s ? 1 : -1, ph = s ? 0 : .5, c = W(1, ph + .03), d = W(1, ph + .075), al = lerp(-.03 + .34 * calm * c, lerp(-.32, -.48, fast) + lerp(.56, .80, fast) * c, run), el = lerp(.16 + .20 * calm * (.5 + .5 * d), lerp(1.05, 1.38, fast) + .28 * d, run), h = shoulder(p, sg), a2 = al + el, i = 10 + s * 3; p[i] = h.x + sg * lerp(.026, .042, run) - sg * run * (.03 + .05 * Math.max(0, d)); p[i + 1] = h.y - UP_ARM * cos(al) - FORE * cos(a2); p[i + 2] = h.z + UP_ARM * sin(al) + FORE * sin(a2); }
  p[24] = lerp(.20, .14, run); p.live = 1; p.grade = grade; return p;
}
export function scale(at, sway = 0, lean = 0) { const p = P0.slice(); p[0] = sway * .07; p[1] = .9 + .015 * abs(sway); p[2] = -.05; p[3] = .1 + lean; p[4] = -sway * .06; p[6] = -.03; p[7] = sway * .1; p[8] = -.28 - lean * .45; p[9] = sway * .15; at.forEach((q, i) => { const n = [10, 13, 16, 20][i]; p[n] = q[0]; p[n + 1] = q[1]; p[n + 2] = q[2]; }); p[19] = p[23] = .2; p[24] = .85; p.knees = 1.15; p.live = 1; return p; }
const clamp01 = x => Math.max(0, Math.min(1, x));
export const grip = (p, b, d, a, c) => { for (const [i, k] of [[13, a], [10, c]]) { p[i] = b.x + d.x * k; p[i + 1] = b.y + d.y * k; p[i + 2] = b.z + d.z * k; } return p; };
export function beat(o, t, k, feet) {
  const p = feet || stand(t, o, 0), late = d => k < .52 + d ? smooth((k - d) / .5) : 1 - Math.pow(clamp01((k - .62 - d) / .13), 1.7), hip = late(-.045), up = late(.01), arm = late(.03), q = Math.max(0, k - .78), hit = q > 0 ? Math.exp(-q * 17) * sin(q * 62) * (1 - smooth(q / .22)) : 0, low = 1 - up;
  const b = V(lerp(.20, .14, up), lerp(1.02, 1.14, up) + hit * .02, lerp(.32, .22, up)), d = V(lerp(-.14, -.04, arm), 1, lerp(.55, .20, arm) - hit * .07).normalize(); grip(p, b, d, .06, .46);
  p[2] = lerp(.065, -.070, hip); p[1] -= .038 * (1 - hip) + .014 * hit; p[0] = lerp(-.028, .032, hip); p[5] = lerp(.18, -.22, hip); p[3] = lerp(.11, -.08, up); p[6] = lerp(.11, -.12, up) + hit * .03; p[7] = lerp(.10, -.22, up); p[8] = -.34 + .08 * low + hit * .04; p[9] = lerp(-.16, .18, hip); p[24] = .55;
  if (!feet) { p[16] = -.15; p[18] = .22; p[20] = .18; p[22] = -.24; p[21] = lerp(.16, .1, hip); p[23] = lerp(.55, .05, hip); p[19] = lerp(0, -.12, hip); } return { p, b, d };
}
export function chop(o, t, k) { const p = stand(t, o, 0), up = k < .55 ? smooth(k / .5) : 1 - Math.pow(clamp01((k - .58) / .16), 1.8), a = lerp(-.62, 1.85, up), b = V(.05, lerp(.88, 1.32, up), lerp(.36, .32, up)), d = V(0, sin(a), cos(a)); grip(p, b, d, .06, .46); p[10] = -.06; p[13] = .09; p[1] -= .11 * (1 - up); p[2] = lerp(-.09, -.03, up); p[3] = lerp(.48, -.06, up); p[6] = lerp(.28, -.05, up); p[8] = lerp(-.10, .08, up); p[9] = 0; p[16] = -.17; p[18] = -.16; p[20] = .17; p[22] = .24; p[24] = .65; return { p, b, d }; }
export function shaker(o, t, on, feet) { const p = feet || stand(t, o, 0), j = on ? .012 : 0, b = V(.24 + sin(t * 71) * j, .98 + sin(t * 83) * j, .14), d = V(-.1, 1, .45).normalize(); grip(p, b, d, .08, .54); p[1] -= .045; p[3] = .03; p[6] = -.04 + sin(t * 77) * j * .8; p[8] = -.38; if (!feet) { p[16] = -.2; p[18] = .2; p[20] = .2; p[22] = -.16; } p[24] = .65; return { p, b, d }; }
export function push(o, v) { const p = walk(o, v); p[1] = .83; p[3] = .72; p[6] = .35; p[8] = -.35; p[2] = -.12; for (const i of [10, 13]) { p[i] = i === 10 ? -.24 : .24; p[i + 1] = .38; p[i + 2] = .66; } return p; }
export function lift(o, t, k, v = 0, tip = 0) { const go = v > .3, p = go ? walk(o, v) : stand(t, o, 0), y = p[1]; if (go) { p[1] = y - .05; p[3] += .1; } else { p[1] = lerp(.66, .88, k); p[2] = lerp(-.16, -.05, k); p[3] = lerp(.78, .16, k); p[16] = -.17; p[18] = .26; p[20] = .18; p[22] = -.24; p[21] = .12; p[24] = .5; } p[6] = lerp(.3, .12, k) - .12 * tip; p[8] = lerp(-.1, .16, k) + .1 * tip; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .19; p[i + 1] = lerp(.2, 1.12 + (go ? (y - .92) * .8 : 0), k) + .16 * tip; p[i + 2] = lerp(.58, .46, k) + .1 * tip; } return p; }
export function cast(o, t, k) { const p = stand(t, o, 0), w = smooth(k / .55) * (1 - smooth((k - .6) / .4)), up = smooth((k - .62) / .42) * (1 - smooth((k - 1.35) / .9)), end = smooth((k - 1.35) / .9); p[1] = .92 - .12 * w + .02 * up; p[2] = -.1 * w + .1 * up; p[3] = .22 * w + .06 * up; p[5] = -.35 * w; p[6] = .16 * w - .12 * up; p[7] = -.45 * w; p[8] = -.12 * up + .1 * end; p[16] = -.17; p[18] = .26; p[20] = .18; p[22] = -.24; p[23] = .5 * up; p[21] = .1 + .06 * up; p[24] = .5; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, x = s * .15, y = 1.02, z = .34; p[i] = lerp(lerp(x, x + .24, w), s * .5, up); p[i + 1] = lerp(lerp(y, .72, w), 1.6, up); p[i + 2] = lerp(lerp(z, .12, w), .62, up); if (end) { p[i] = lerp(p[i], s * .26, end); p[i + 1] = lerp(p[i + 1], .91, end); p[i + 2] = lerp(p[i + 2], .06, end); } } return p; }
export function tug(o, t, k) { const p = stand(t, o, 0); p[1] = .68; p[2] = -.14 - .06 * k; p[3] = .72 - .2 * k; p[6] = .3; p[8] = -.2; p[16] = -.16; p[18] = .2; p[20] = .17; p[22] = -.22; p[23] = .25; p[24] = .5; for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * .16; p[i + 1] = .22 + .34 * k; p[i + 2] = .56 - .14 * k; } return p; }
export function fill(o, t, f, far) { const p = stand(t, o, 0), down = smooth(1 - abs(f - .12) / .12), lift = smooth((f - .2) / .26) * (1 - smooth((f - .76) / .2)), pour = smooth((f - .5) / .1) * (1 - smooth((f - .72) / .08)); p[1] = .52; p[2] = -.1; p[3] = lerp(.5 + .1 * down, .2, lift); p[5] = lerp(0, .3, lift); p[6] = lerp(.32, .12, lift); p[7] = lerp(0, far ? .75 : .5, lift); p[8] = .12; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; const x = lerp(0, far ? .6 : .56, lift), y = lerp(.13 - .05 * down, .66, lift), z = lerp(.68, far ? .02 : .44, lift); for (const i of [10, 13]) { const s = i === 10 ? -1 : 1, g = .09 + .07 * pour + .08 * Math.max(0, 1 - f / .1); p[i] = x + s * g * (lift > .5 && far ? .6 : 1); p[i + 1] = y + .04 * pour; p[i + 2] = z + (lift > .5 ? s * -.05 : 0); } return { p, x, y, z, held: f > .16 && f < .66, pour: f > .52 && f < .72 }; }
export function bend(o, k) { const p = stand(0, o, 0), b = smooth(1 - abs(k - .5) * 2.1); p[1] = lerp(.93, .72, b); p[2] = -.12 * b; p[3] = .75 * b; p[6] = .04 + .3 * b; p[8] = -.28 * b; for (const i of [10, 13]) { p[i] = (i === 10 ? -1 : 1) * .31; p[i + 1] = lerp(.91, .5, b); p[i + 2] = lerp(.06, .4, b); } return p; }
export function tip(o, k) { const p = stand(0, o, 0), up = smooth(k / .24) * (1 - smooth((k - .84) / .16)), t = smooth((k - .26) / .3) * (1 - smooth((k - .8) / .08)), x = 0, y = lerp(.72, 1.12, up), z = lerp(.3, .56, up); p[3] = .1 * up + .1 * t; p[6] = .08 + .12 * t; p[8] = .22; p[1] -= .02 * up; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .24; p[i + 1] = y + (s < 0 ? -.1 : .02) + .06 * t; p[i + 2] = z - .1 + (s < 0 ? -.1 * t : 0); } p[18] = .16; p[22] = -.1; p[24] = .72; return { p, x, y, z, tilt: t * 2.05 }; }
export function talk(o, t, mine) {
  const p = stand(t, o, 0), i = o.userData.ph, say = o.userData.say || (mine ? .35 : .8), w = smooth(sin(t * .85 + i) * 1.4 + .15) * (.45 + .55 * say), g = sin(t * 4.2 + i) * .045 * w, g2 = cos(t * 2.9 + i) * .035 * w;
  p[4] = .045; p[0] = .028; p[5] = -.08; p[7] = .09 + .04 * sin(t * 1.3 + i); p[6] += .02; p[8] = .055 * sin(t * 2.3 + i) - (mine ? .02 : 0); p[9] = .08 * sin(t * 1.05 + i);
  p[13] = lerp(.25, .22, w) + g2; p[14] = lerp(.93, 1.16, w) + g; p[15] = lerp(.08, .33, w) + g * .5;
  p[10] = lerp(-.25, -.20, w * .55) - g2 * .6; p[11] = lerp(.92, 1.07, w * .55) - g * .4; p[12] = lerp(.08, .24, w * .55); p[24] = .30; return p;
}
export function scoop(o, t, f = (t * .8) % 1) { const p = stand(t, o, 0), k = f < .5 ? smooth(f * 2) : 1 - smooth(f * 2 - 1); p[1] = .52; p[2] = -.1; p[3] = .45 - .12 * k; p[6] = .3 - .1 * k; p[8] = .1; p[16] = -.15; p[18] = .3; p[20] = .15; p[21] = .16; p[22] = -.42; p[23] = 1.1; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * .11; p[i + 1] = lerp(.14, .52, k); p[i + 2] = lerp(.62, .52, k) + .04 * k; } p[7] = lerp(-.25, .3, k); p[10] += lerp(-.18, .22, k); p[13] += lerp(-.18, .22, k); return p; }
const laden = (o, v, w) => { const p = walk(o, v); p[1] -= .03 * w; p[0] *= 1 + .5 * w; p[4] *= 1 + .9 * w; p[5] *= 1 - .25 * w; p[7] *= 1 - .7 * w; p[16] -= .02 * w; p[20] += .02 * w; p[3] += .05 * w; return p; };
export function yoke(o, v) { const p = v > .2 ? laden(o, v, 1) : stand(o.userData.ph, o, 0); p[10] = -.52; p[13] = .52; p[11] = 1.5 + (p[1] - .93) - p[4] * .4; p[14] = 1.5 + (p[1] - .93) + p[4] * .4; p[12] = p[15] = .04; p[6] = .1; p[8] = -.12; p[24] = 1; return p; }
export function buckets(o, v, n = 2) { const go = v > .2, p = go ? laden(o, v, .8) : stand(o.userData.ph, o, 0), s = go ? sin(o.userData.step * 6.283) : 0, c = go ? cos(o.userData.step * 12.566) : 0, f = n === 1 ? p[10] : 0, g = p[11], h = p[12]; p[10] = -.33 + p[0]; p[13] = .33 + p[0]; p[11] = p[14] = .89 + (p[1] - .92) * .8 - .012 * c; p[12] = .03 + s * .075; p[15] = .03 - s * .075; p[6] = .12; if (n === 1) { p[4] += .1; p[13] = .35; p[10] = f - .15; p[11] = g + .1; p[12] = h * .8; } return p; }
export function carryCrate(o, v) { const p = v > .2 ? laden(o, v, .5) : stand(o.userData.ph, o, 0), d = p[1] - .93; p[6] = -.03; p[8] = .1; p[10] = -.325 + p[0]; p[13] = .325 + p[0]; p[11] = p[14] = 1.03 + d; p[12] = p[15] = .37; p[24] = .9; return p; }
export function bike(o, a) { const p = P0.slice(); p[1] = .93; p[2] = -.22; p[3] = .3; p[6] = .22; p[8] = -.3; p[10] = -.27; p[13] = .27; p[11] = p[14] = 1.03; p[12] = p[15] = .4; for (const s of [0, 1]) { const w = a + s * 3.1416, i = 16 + s * 4; p[i] = s ? .1 : -.1; p[i + 1] = .4 + cos(w) * .15; p[i + 2] = sin(w) * .15; p[i + 3] = .25 + .2 * sin(w); } return p; }
export function sit(o, t, shake = 0) { const p = P0.slice(), j = sin(t * 31) * .008 * shake; p[1] = .52 + j; p[2] = -.1; p[3] = -.08; p[6] = .15; p[10] = -.18; p[13] = .18; p[11] = p[14] = .92 + j; p[12] = p[15] = .42; p[16] = -.19; p[20] = .19; p[17] = p[21] = .14; p[18] = p[22] = .42; p[9] = .3 * sin(t * .6); p[8] = -.05; return p; }
export function doze(o, t, k, h = 0) {
  const p = stand(t, o, 0), a = smooth(Math.min(1, k)), b = smooth(Math.max(0, k - 1)), br = sin(t * 1.5) * .014, mid = (i, s, l) => { p[i] = lerp(lerp(p[i], s, a), l, b); }, y = h || .1;
  mid(0, 0, 0); mid(1, y + .04, y + .03); mid(2, -.1, 0); mid(3, h ? .08 : -.22, -1.5); mid(4, 0, 0); mid(6, .16, -.03 + br); mid(8, h ? .12 : .05, .16); mid(9, 0, h ? .25 : .12);
  mid(10, h ? -.34 : -.36, -.05); mid(11, y + (h ? .06 : .02), y + .22 + br * 2); mid(12, h ? -.06 : -.42, -.2); mid(13, h ? .34 : .36, h ? .34 : .13); mid(14, y + (h ? .06 : .02), y + (h ? .06 : .08)); mid(15, h ? -.06 : -.42, h ? -.2 : -.68); mid(24, .5, .9);
  for (const i of [16, 20]) { const s = i === 16 ? -1 : 1; mid(i, s * .14, s * .13); mid(i + 1, .08, y + (s > 0 && !h ? .02 : .05)); mid(i + 2, h ? .4 : .56, h ? .78 : s < 0 ? .62 : .84); mid(i + 3, 0, h ? -.8 : s < 0 ? -.3 : -1.25); }
  const l = sin(Math.min(1, k) * 3.1416); p[3] += .42 * l; p[2] -= .1 * l; return p;
}
export function mount(o, t, v) { const p = P0.slice(), g = clamp(v / 9, 0, 1), j = v ? sin(t * 9) : 0; p[1] = .52 - .008 * j; p[3] = .05 + .1 * g + .015 * j; p[6] = .07 - .02 * j; p[10] = -.1; p[13] = .1; p[11] = p[14] = .84; p[12] = p[15] = .42 + .012 * j; p[16] = -.38; p[20] = .38; p[17] = p[21] = -.06; p[18] = p[22] = .5; p[19] = p[23] = -.12; p[8] = -.06 - .08 * g; p[9] = v ? .08 * sin(t * .5) : .3 * sin(t * .5); p[24] = .5; return p; }
export function sell(o, t) { const p = stand(t, o), f = (t * .16 + o.userData.ph) % 1; if (f < .4) { p[10] = -.18; p[11] = 1.14; p[12] = .36; const w = smooth(f * 10) * (1 - smooth((f - .33) * 14)); p[13] = lerp(.3, .46, w); p[14] = lerp(.92, 1.92 + .05 * sin(t * 9), w); p[15] = lerp(.07, .16 + .1 * sin(t * 9), w); p[8] = -.1 * w; } else { const g = sin(t * 2.2) * .5 + .5; p[10] = lerp(-.26, .02, g); p[13] = lerp(.3, .14, g); p[11] = 1.16 + .1 * sin(t * 4.4); p[14] = 1.16 - .08 * sin(t * 4.4); p[12] = p[15] = .4; p[6] = .14; p[8] = .2; p[9] = .3 * sin(t * .8); } return p; }
export function toil(o, t) { const p = stand(t, o, 0), a = t * 2.6; p[10] = -.16; p[13] = .16; p[11] = 1.1 + .13 * sin(a); p[14] = 1.1 + .13 * sin(a + 3.14); p[12] = .4 + .1 * cos(a); p[15] = .4 + .1 * cos(a + 3.14); p[3] = .12; p[6] = .12; p[8] = .12; p[7] = .12 * sin(a); return p; }
export function drink(o, t) { const p = stand(t, o), f = (t * .11 + o.userData.ph) % 1, w = smooth(f * 9) * (1 - smooth((f - .24) * 11)); p[13] = lerp(.24, .05, w); p[14] = lerp(1.12, 1.72, w); p[15] = lerp(.34, .25, w); p[8] -= .28 * w; p[10] = -.27; p[11] = 1.02; p[12] = -.02; return p; }
export function cheer(o, t) { const p = stand(t, o, 0), c = abs(sin(t * 6)); p[1] += .03 * c; for (const i of [10, 13]) { const s = i === 10 ? -1 : 1; p[i] = s * (.04 + .16 * c); p[i + 1] = 1.42 + .06 * c; p[i + 2] = .38; } p[8] = -.08; return p; }
export function ring(o, t, ear) { const p = stand(t, o, 0); if (ear) { p[13] = .15; p[14] = 1.6; p[15] = .1; p[7] = -.12; p[8] = .03 * sin(t * 1.7); } else { p[13] = .1; p[14] = 1.24; p[15] = .36; p[8] = .34; p[9] = 0; } return p; }
export function hold(o, t, v) { const p = v > .2 ? walk(o, v) : stand(t, o); p[13] = .36; p[14] = 1.18; p[15] = .16; return p; }
