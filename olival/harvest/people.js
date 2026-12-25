// Olival realistic mode: procedural 3D characters, anatomically sculpted faces, hair, eyes, and PBR Douro clothing.
// 100% pure code (zero external model or texture files), compatible with the 18-bone Olival skeleton.
import * as T from "./three.js?v=3";
import { rng, noise, fbm, clamp, mix, smooth } from "./util.js?h=105";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const sin = Math.sin, cos = Math.cos, abs = Math.abs, exp = Math.exp, pow = Math.pow, sqrt = Math.sqrt, PI = Math.PI, TAU = PI * 2;
const bump = (d, s) => exp(-(d * d) / (s * s));
const wrap = a => Math.atan2(sin(a), cos(a));
const sstep = (a, b, x) => smooth(a, b, x);
const lerp = mix;

/* ---- realistic 18-bone skeleton (1.76 m adult male baseline, ~7.55 heads tall) ----
   0 hips, 1 chest, 2 head, 3-4 left arm, 5-6 right arm, 7-9 left leg, 10-12 right leg,
   13 eyelids, 14-15 toes, 16 jaw, 17 irises */
export const EYE_Y = 1.644, EYE_X = 0.0312, EYE_Z = 0.0728, EYE_R = 0.0117;
const HEAD_Y = 1.555, TOE_Z = 0.115, JAW_P = [0, 1.592, 0.010];
export const BIND = [
  [0, 0.93, 0], [0, 1.18, 0], [0, HEAD_Y, 0],
  [-0.205, 1.435, 0], [-0.225, 1.135, 0],
  [0.205, 1.435, 0], [0.225, 1.135, 0],
  [-0.095, 0.915, 0], [-0.098, 0.50, 0], [-0.098, 0.09, 0],
  [0.095, 0.915, 0], [0.098, 0.50, 0], [0.098, 0.09, 0],
  [0, EYE_Y, EYE_Z], [-0.098, 0.025, TOE_Z], [0.098, 0.025, TOE_Z],
  JAW_P, [0, EYE_Y, EYE_Z]
];
const UP_ARM = 0.305, FORE = 0.268, THIGH = 0.42, SHIN = 0.41;

export function along(tab, y) {
  const m = tab.length - 1;
  let i = 0;
  while (i < m - 1 && y > tab[i + 1][0]) i++;
  const a = tab[i], b = tab[i + 1], o = tab[i - 1] || a, e = tab[i + 2] || b;
  const h = b[0] - a[0] || 1e-6, t = clamp((y - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
  const out = [];
  for (let k = 1; k < a.length; k++) {
    const s0 = (b[k] - o[k]) / (b[0] - o[0] || 1e-6) * h;
    const s1 = (e[k] - a[k]) / (e[0] - a[0] || 1e-6) * h;
    out.push((2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * s0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * s1);
  }
  return out;
}

/* ---- Olival cast looks (rich natural Mediterranean Douro December palette) ---- */
const SKIN = ["#d49e7a", "#c58d68", "#b27953", "#ddb495", "#996545"];
const HAIR = ["#322015", "#5c3d22", "#be9a5b", "#b8b4ac", "#1e1714", "#8a4324"];
const EYES = ["#57371d", "#634323", "#3d2715", "#4c6f82", "#301f13"];
const PANT = ["#565f6b", "#6a5643", "#414852", "#766852", "#525a41"];
const SHIRT = ["#a5462e", "#4b6a88", "#bf964a", "#627a4c", "#7a5870", "#b26f43", "#d6cdb8", "#4a727a"];

export const LOOKS = {
  "You": { skin: 0, shirt: "#a5462e", pant: 1, hat: "straw", hair: 0, eyes: "#56361c", plaid: 1, roll: 1, vest: "#405c7a", wool: "#e5dac0", tall: 1, stubble: 0.36, age: 26, smile: 0.30 },
  "You without hat": { skin: 0, shirt: "#a5462e", pant: 1, hat: "hair", hair: 0, eyes: "#56361c", plaid: 1, roll: 1, vest: "#405c7a", wool: "#e5dac0", tall: 1, stubble: 0.36, age: 26, smile: 0.30 },
  "Avô António": { skin: 1, shirt: "#e0d8c6", pant: 1, hat: "cap", hair: 3, eyes: "#523721", vest: "#544c44", tache: 1, old: 1, stubble: 0.20, age: 71, smile: 0.34 },
  "Avó Maria": { fem: 1, skin: 0, shirt: "#434652", pant: 2, hat: "scarf", hair: 3, eyes: "#503723", skirt: "#3a3c48", apron: "#dcd2bf", old: 1, cloth: "#8f393d", age: 69, smile: 0.52 },
  "Francisco Ribeiro": { skin: 1, shirt: "#597792", pant: 1, hat: "straw", hair: 0, eyes: "#4c321d", vest: "#5e4f3d", wool: "#d9ceb0", tall: 1, tache: 1, roll: 1, stubble: 0.46, age: 52, smile: 0.18 },
  "Francisco Ribeiro without hat": { skin: 1, shirt: "#597792", pant: 1, hat: "hair", hair: 0, eyes: "#4c321d", vest: "#5e4f3d", wool: "#d9ceb0", tall: 1, tache: 1, roll: 1, stubble: 0.46, age: 52, smile: 0.18 },
  "Sónia Prates": { fem: 1, skin: 3, shirt: "#a44232", pant: 2, hat: "long", hair: 4, eyes: "#49311d", roll: 1, age: 29, smile: 0.46 },
  "Dona Teresa": { fem: 1, skin: 0, shirt: "#627a4c", pant: 2, hat: "bun", hair: 0, eyes: "#50351f", skirt: "#424c5a", age: 48, smile: 0.38 },
  "Padre Anselmo": { skin: 1, shirt: "#2c2d34", pant: 2, hat: "hair", hair: 3, eyes: "#526a78", belly: 0.22, old: 1, age: 64, smile: 0.28 },
  "Senhor Vasconcelos": { skin: 0, shirt: "#ece4d4", pant: 2, hat: "hair", hair: 3, eyes: "#4e697c", vest: "#344560", beard: 1, old: 1, age: 62, smile: 0.18 },
  "Caleb": { skin: 3, shirt: "#a24430", pant: 0, hat: "cap", hair: 5, eyes: "#4d7082", plaid: 1, beard: 1, age: 31, smile: 0.30 },
  "Eilidh": { fem: 1, skin: 3, shirt: "#627a4c", pant: 0, hat: "long", hair: 5, eyes: "#4e736b", plaid: 1, roll: 1, age: 27, smile: 0.40 }
};

export function looks(name) {
  if (LOOKS[name]) return LOOKS[name];
  let s = 0;
  for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973;
  const r = k => (Math.floor(s / k) % 97) / 97;
  const woman = /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]);
  return {
    fem: woman ? 1 : 0, skin: s % 5, shirt: SHIRT[(s >> 2) % 8], pant: (s >> 1) % 5,
    hair: (s >> 3) % 6, eyes: EYES[s % 5], cloth: SHIRT[(s >> 4) % 8],
    hat: woman ? ["long", "scarf", "bun"][s % 3] : ["straw", "hair", "cap"][s % 3],
    roll: r(7) > 0.4 ? 1 : 0, plaid: r(11) > 0.65 ? 1 : 0,
    vest: !woman && r(13) > 0.6 ? "#52493e" : 0,
    skirt: woman && r(17) > 0.5 ? PANT[(s >> 2) % 5] : 0,
    apron: woman && r(19) > 0.55 ? "#ded5c4" : 0,
    beard: !woman && r(23) > 0.65 ? 1 : 0,
    tache: !woman && r(29) > 0.65 ? 1 : 0,
    stubble: !woman ? 0.22 + r(41) * 0.30 : 0,
    age: 24 + Math.floor(r(43) * 40),
    smile: 0.24 + r(47) * 0.22
  };
}

function hexBytes(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const shadeHex = (hex, k) => {
  const [r, g, b] = hexBytes(hex);
  const toH = v => clamp(Math.round(v * k), 0, 255).toString(16).padStart(2, "0");
  return "#" + toH(r) + toH(g) + toH(b);
};

/* ============================================================================
   1. PROCEDURAL PBR TEXTURES & CUSTOM SHADERS (SKIN SSS, EYES, HAIR, CLOTH)
   ============================================================================ */
const TEX_CACHE = new Map();

function normalFromHeight(hData, w, h, strength = 2.5) {
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h, yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w, xp = (x + 1) % w;
      const dx = (hData[y * w + xp] - hData[y * w + xm]) * strength;
      const dy = (hData[yp * w + x] - hData[ym * w + x]) * strength;
      const len = sqrt(dx * dx + dy * dy + 1);
      const k = (y * w + x) * 4;
      out[k] = clamp((-dx / len * 0.5 + 0.5) * 255, 0, 255);
      out[k + 1] = clamp((-dy / len * 0.5 + 0.5) * 255, 0, 255);
      out[k + 2] = clamp((1 / len * 0.5 + 0.5) * 255, 0, 255);
      out[k + 3] = 255;
    }
  }
  const tex = new T.DataTexture(out, w, h, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const HEAD_Y0 = 1.475, HEAD_Y1 = 1.766;
const uvToAngle = u => (u - 0.5) * TAU;
const uvToY = v => lerp(HEAD_Y0, HEAD_Y1, v);

/* 1024x1024 Face Albedo, Pore/Wrinkle Normal Map, and Zone Roughness Map */
function makeFaceTextures(L) {
  const key = `face:${L.skin}:${L.hair}:${L.fem ? 1 : 0}:${L.old ? 1 : 0}:${L.stubble || 0}:${L.beard ? 1 : 0}:${L.tache ? 1 : 0}:${L.hat}:${L.smile || 0}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  const W = 1024, H = 1024;
  const baseRGB = hexBytes(SKIN[L.skin || 0]);
  const hairRGB = hexBytes(HAIR[L.hair || 0]);
  const old = L.old ? 1 : 0;
  const fem = L.fem ? 1 : 0;
  const stub = fem ? 0 : (L.stubble || 0);
  const smile = L.smile || 0.28;

  const colBuf = new Uint8Array(W * H * 4);
  const roughBuf = new Uint8Array(W * H * 4);
  const heightBuf = new Float32Array(W * H);

  for (let py = 0; py < H; py++) {
    const v = (py + 0.5) / H;
    const y = uvToY(v);
    for (let px = 0; px < W; px++) {
      const u = (px + 0.5) / W;
      const a = uvToAngle(u);
      const A = abs(a);
      const front = clamp(cos(a), 0, 1);
      const fx = sin(a) * (fem ? 0.069 : 0.0735);
      const afx = abs(fx);

      const nMacro = fbm(u * 12 + 3.1, v * 12 + 1.7, 3) - 0.5;
      const nMed = fbm(u * 44 + 11.4, v * 44 + 7.2, 3) - 0.5;
      const nFine = noise(u * 210, v * 210) - 0.5;
      const nPore = noise(u * 400 + 5.1, v * 400 + 2.3);

      let r = baseRGB[0], g = baseRGB[1], b = baseRGB[2];

      // 3-zone natural facial color theory
      const foreZone = sstep(1.655, 1.71, y) * front;
      const midZone = bump(y - 1.615, 0.036) * sstep(0.25, 0.85, front);
      const lowerZone = sstep(1.585, 1.545, y) * front;

      r += foreZone * 6 + midZone * 13 - lowerZone * 5;
      g += foreZone * 4 - midZone * 4 - lowerZone * 3;
      b -= foreZone * 6 + midZone * 7 - lowerZone * 4;

      r += nMacro * 10 + nMed * 6 + nFine * 3;
      g += nMacro * 7 + nMed * 5 + nFine * 2;
      b += nMacro * 5 + nMed * 4 + nFine * 2;

      // Subtle Douro sun-kissed freckles
      const frArea = bump(y - 1.618, 0.020) * bump(afx - 0.025, 0.030) * front;
      const frCell = noise(u * 155 + 19.3, v * 155 + 41.7);
      const freckle = sstep(0.80, 0.90, frCell) * frArea * (L.skin === 3 ? 0.36 : 0.16);
      r = lerp(r, r * 0.78, freckle);
      g = lerp(g, g * 0.68, freckle);
      b = lerp(b, b * 0.60, freckle);

      // Malar cheek flush & nose-tip capillary warmth
      const blush = bump(afx - 0.037, 0.022) * bump(y - 1.616, 0.017) * front;
      r = lerp(r, 202, blush * (fem ? 0.24 : 0.15));
      g = lerp(g, 112, blush * (fem ? 0.22 : 0.13));
      b = lerp(b, 92, blush * (fem ? 0.22 : 0.13));

      const noseWarm = bump(afx, 0.015) * bump(y - 1.606, 0.013) * front;
      r = lerp(r, 194, noseWarm * 0.13);
      g = lerp(g, 112, noseWarm * 0.11);
      b = lerp(b, 94, noseWarm * 0.11);

      // Nostril interior darkening
      const nost = bump(afx - 0.0075, 0.0036) * bump(y - 1.5968, 0.0026) * front;
      const nostAO = sstep(0.32, 0.80, nost);
      r *= 1 - nostAO * 0.74;
      g *= 1 - nostAO * 0.78;
      b *= 1 - nostAO * 0.80;

      // Alar-facial crease soft shadow
      const alarCrease = bump(afx - 0.0162, 0.0026) * bump(y - 1.602, 0.0060) * front;
      r *= 1 - alarCrease * 0.18;
      g *= 1 - alarCrease * 0.22;
      b *= 1 - alarCrease * 0.22;

      // Soft orbital socket & under-eye tone
      const eyeD = sqrt(((afx - EYE_X) / 0.018) ** 2 + ((y - EYE_Y) / 0.012) ** 2);
      const orbitAO = exp(-eyeD * eyeD * 0.9) * front;
      const underEye = bump(afx - EYE_X, 0.014) * bump(y - (EYE_Y - 0.0115), 0.0048) * front;
      r *= 1 - orbitAO * 0.14 - underEye * (0.07 + old * 0.08);
      g *= 1 - orbitAO * 0.18 - underEye * (0.10 + old * 0.10);
      b *= 1 - orbitAO * 0.16 - underEye * (0.06 + old * 0.06);

      // Upper eyelid crease (palpebral sulcus)
      const lidCreaseY = EYE_Y + 0.0074 - 0.0020 * ((afx - EYE_X) / 0.015) ** 2;
      const lidCrease = bump(y - lidCreaseY, 0.0016) * sstep(0.015, 0.019, afx) * (1 - sstep(0.043, 0.047, afx)) * front;
      r *= 1 - lidCrease * 0.34;
      g *= 1 - lidCrease * 0.38;
      b *= 1 - lidCrease * 0.38;

      // Delicate lash-line darkening along almond eye rim
      const eyeU = (afx - EYE_X) / 0.0136;
      const arch = sqrt(Math.max(0, 1 - clamp(eyeU, -1, 1) ** 2));
      const tilt = 0.0014 * clamp(eyeU, -1, 1);
      const upRimY = EYE_Y + 0.0043 * arch + tilt;
      const loRimY = EYE_Y - 0.0036 * arch + tilt * 0.5;
      const inEyeX = abs(eyeU) < 1.05 ? 1 : 0;
      const upLash = inEyeX * bump(y - upRimY, 0.0016) * front;
      const loLash = inEyeX * bump(y - loRimY, 0.0013) * front;
      r *= 1 - upLash * (fem ? 0.56 : 0.44) - loLash * 0.24;
      g *= 1 - upLash * (fem ? 0.60 : 0.48) - loLash * 0.27;
      b *= 1 - upLash * (fem ? 0.60 : 0.48) - loLash * 0.27;

      // Natural feathered Eyebrows (directional angled micro-hairs painted into skin)
      const browT = clamp((afx - 0.011) / 0.036, 0, 1);
      const browArch = 1.660 + 0.0048 * sin(browT * PI * 0.88) + (fem ? 0.0022 : -0.0010);
      const browW = (fem ? 0.0032 : 0.0046) * (1 - 0.58 * sstep(0.55, 1.0, browT));
      const browMask = sstep(0.010, 0.014, afx) * (1 - sstep(0.045, 0.051, afx)) * bump(y - browArch, browW) * front;
      const stroke = 0.45 + 0.55 * sin((afx * 1300 - (y - browArch) * 650) + nMed * 5);
      const browAmt = clamp(browMask * (0.45 + 0.55 * stroke) * (old ? 0.68 : 0.84), 0, 1);
      const brColR = old ? lerp(hairRGB[0], 178, 0.48) : hairRGB[0] * 0.80;
      const brColG = old ? lerp(hairRGB[1], 174, 0.48) : hairRGB[1] * 0.80;
      const brColB = old ? lerp(hairRGB[2], 168, 0.48) : hairRGB[2] * 0.80;
      r = lerp(r, brColR, browAmt);
      g = lerp(g, brColG, browAmt);
      b = lerp(b, brColB, browAmt);

      // Sculpted Lips vermilion coloring
      const mw = fem ? 0.0242 : 0.0262;
      const mx = afx / mw;
      let lipMask = 0, lipCore = 0, mouthLine = 0;
      if (mx < 1.15 && front > 0.4) {
        const curve = 0.0030 * smile * mx * mx;
        const mY = 1.572 + curve;
        const bow = 1 - 0.22 * bump(afx, 0.0042);
        const upH = (fem ? 0.0066 : 0.0052) * sqrt(Math.max(0, 1 - mx * mx)) * bow;
        const loH = (fem ? 0.0084 : 0.0072) * sqrt(Math.max(0, 1 - mx * mx * 0.96));
        if (y >= mY && y <= mY + upH + 0.0025) lipMask = sstep(mY + upH + 0.0020, mY + upH - 0.0012, y) * (1 - sstep(0.86, 1.04, mx));
        if (y < mY && y >= mY - loH - 0.0025) lipMask = Math.max(lipMask, sstep(mY - loH - 0.0020, mY - loH + 0.0012, y) * (1 - sstep(0.86, 1.04, mx)));
        lipCore = lipMask;
        mouthLine = bump(y - mY, 0.0014) * (1 - sstep(0.84, 1.05, mx));
        const cornerAO = bump(afx - mw * 0.95, 0.0036) * bump(y - (1.572 + 0.0030 * smile), 0.0034);
        const lipLines = 0.5 + 0.5 * sin(fx * 1450 + nMed * 5);
        const lipR = lerp(baseRGB[0] * 0.88, fem ? 174 : 156, 0.60) - lipLines * 8;
        const lipG = lerp(baseRGB[1] * 0.60, fem ? 86 : 82, 0.60) - lipLines * 6;
        const lipB = lerp(baseRGB[2] * 0.56, fem ? 82 : 76, 0.60) - lipLines * 5;
        r = lerp(r, lipR, lipMask * (fem ? 0.78 : 0.64));
        g = lerp(g, lipG, lipMask * (fem ? 0.78 : 0.64));
        b = lerp(b, lipB, lipMask * (fem ? 0.78 : 0.64));
        const seam = clamp(mouthLine * 0.60 + cornerAO * 0.30, 0, 0.70);
        r *= 1 - seam * 0.54;
        g *= 1 - seam * 0.64;
        b *= 1 - seam * 0.64;
      }

      // Natural micro-follicle facial stubble
      if (stub > 0.02 || L.beard || L.tache) {
        const jawY = 1.594 - 0.024 * sstep(0.012, 0.066, afx) + 0.044 * sstep(0.056, 0.072, afx);
        const inJaw = sstep(jawY + 0.010, jawY - 0.008, y) * sstep(1.512, 1.530, y) * sstep(0.08, 0.55, cos(a * 0.82));
        const inUpperLip = bump(y - 1.585, 0.0068) * (1 - sstep(0.020, 0.030, afx)) * front;
        const inChin = bump(afx, 0.024) * sstep(1.564, 1.552, y) * sstep(1.524, 1.536, y) * front;
        const beardZone = clamp(Math.max(inJaw * 0.85, inUpperLip * 0.9, inChin) * (1 - lipCore), 0, 1);
        const follicle = sstep(0.45, 0.84, noise(u * 480 + 7.3, v * 480 + 3.1)) * 0.65 + 0.35;
        const strength = (L.beard ? 0.56 : stub) * beardZone * follicle;
        const stR = old ? lerp(hairRGB[0], 178, 0.45) : hairRGB[0];
        const stG = old ? lerp(hairRGB[1], 174, 0.45) : hairRGB[1];
        const stB = old ? lerp(hairRGB[2], 168, 0.45) : hairRGB[2];
        r = lerp(r, stR * 0.86, strength * 0.48);
        g = lerp(g, stG * 0.86, strength * 0.48);
        b = lerp(b, stB * 0.86, strength * 0.48);
      }

      // Soft feathered hairline root tinting
      if (L.hat !== "bald") {
        const hlY = 1.712 - 0.014 * sstep(0.35, 0.85, A) - 0.062 * sstep(0.88, 1.35, A)
          + 0.024 * bump(A - 1.52, 0.16) - 0.095 * sstep(1.65, 2.35, A);
        const feather = (noise(u * 240, v * 36) - 0.5) * 0.011;
        const inScalp = sstep(hlY - 0.005 + feather, hlY + 0.016 + feather, y);
        const hairNoise = 0.86 + 0.24 * noise(u * 240, v * 40);
        r = lerp(r, hairRGB[0] * hairNoise, inScalp * 0.94);
        g = lerp(g, hairRGB[1] * hairNoise, inScalp * 0.94);
        b = lerp(b, hairRGB[2] * hairNoise, inScalp * 0.94);
      }

      // Refined natural age lines (gentle & photorealistic, never harsh stripes)
      let wrk = 0;
      const nlX = 0.019 + (1.602 - y) * 0.56;
      const nlMask = bump(afx - nlX, 0.0024) * sstep(1.564, 1.576, y) * (1 - sstep(1.598, 1.608, y)) * front;
      wrk += nlMask * (0.16 + old * 0.52);
      if (old) {
        const fZone = (1 - sstep(0.040, 0.058, afx)) * sstep(1.676, 1.686, y) * (1 - sstep(1.706, 1.714, y)) * front;
        const fLines = pow(0.5 + 0.5 * sin((y - 1.676) * 620 + cos(afx * 32) * 1.1), 8);
        wrk += fZone * fLines * 0.42;
        const glb = bump(afx - 0.006, 0.0016) * bump(y - 1.662, 0.0075) * front;
        wrk += glb * 0.34;
        const dxC = afx - 0.045, dyC = y - EYE_Y;
        if (dxC > -0.001 && dxC < 0.016 && abs(dyC) < 0.013) {
          const ang = Math.atan2(dyC, dxC + 0.003);
          const rays = pow(0.5 + 0.5 * cos(ang * 9.0), 7) * (1 - dxC / 0.016) * sstep(-0.001, 0.003, dxC);
          wrk += rays * 0.48 * front;
        }
        const mar = bump(afx - 0.026, 0.0024) * sstep(1.542, 1.552, y) * (1 - sstep(1.568, 1.576, y)) * front;
        wrk += mar * 0.32;
      }
      r *= 1 - wrk * 0.18;
      g *= 1 - wrk * 0.22;
      b *= 1 - wrk * 0.22;

      // Subtle submental AO under jaw
      const neckAO = sstep(1.534, 1.512, y) * (1 - sstep(1.480, 1.500, y)) * (0.35 + 0.55 * front);
      r *= 1 - neckAO * 0.12;
      g *= 1 - neckAO * 0.14;
      b *= 1 - neckAO * 0.14;

      const poreSize = 0.30 + 0.65 * bump(afx, 0.024) * bump(y - 1.608, 0.028);
      let hVal = 0.5 + (nPore - 0.5) * 0.12 * poreSize + nFine * 0.06;
      hVal -= wrk * 0.28 + lidCrease * 0.20;
      hVal += browAmt * 0.14 * stroke;
      if (lipCore > 0.1) hVal += sin(fx * 1450 + nMed * 4) * 0.09 * lipCore;

      let rough = 0.54;
      const tZone = (bump(afx, 0.022) * bump(y - 1.612, 0.030) + bump(afx, 0.042) * bump(y - 1.688, 0.022)) * front;
      rough -= tZone * 0.14;
      rough = lerp(rough, 0.32, lipCore * 0.85);
      rough += wrk * 0.14 + nostAO * 0.28 + browAmt * 0.22 + (nPore - 0.5) * 0.05;
      rough = clamp(rough, 0.28, 0.88);

      const idx = (py * W + px) * 4;
      colBuf[idx] = clamp(r, 0, 255);
      colBuf[idx + 1] = clamp(g, 0, 255);
      colBuf[idx + 2] = clamp(b, 0, 255);
      colBuf[idx + 3] = 255;

      const rv = clamp(rough * 255, 0, 255);
      roughBuf[idx] = roughBuf[idx + 1] = roughBuf[idx + 2] = rv;
      roughBuf[idx + 3] = 255;

      heightBuf[py * W + px] = hVal;
    }
  }

  const map = new T.DataTexture(colBuf, W, H, T.RGBAFormat);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.wrapT = T.ClampToEdgeWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;

  const roughnessMap = new T.DataTexture(roughBuf, W, H, T.RGBAFormat);
  roughnessMap.wrapS = T.RepeatWrapping;
  roughnessMap.wrapT = T.ClampToEdgeWrapping;
  roughnessMap.magFilter = T.LinearFilter;
  roughnessMap.minFilter = T.LinearMipmapLinearFilter;
  roughnessMap.generateMipmaps = true;
  roughnessMap.needsUpdate = true;

  const normalMap = normalFromHeight(heightBuf, W, H, 1.9);
  normalMap.wrapT = T.ClampToEdgeWrapping;

  const res = { map, normalMap, roughnessMap };
  TEX_CACHE.set(key, res);
  return res;
}

function makeBodySkinTexture(skinIdx, tintMul = 1.0, isEar = false) {
  const key = `bodySkinTex:${skinIdx}:${tintMul.toFixed(2)}:${isEar ? 1 : 0}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
  const S = 256, buf = new Uint8Array(S * S * 4), h = new Float32Array(S * S);
  const rgb = hexBytes(SKIN[skinIdx || 0]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S;
    const n1 = fbm(x / 24 + 2, y / 24 + 5, 3) - 0.5;
    const n2 = noise(x / 4, y / 4) - 0.5;
    let k = (1 + n1 * 0.08 + n2 * 0.03) * tintMul;
    let warm = 0;
    if (isEar) {
      // Subtle concha bowl shadow + warm capillary rim on ear
      const d = Math.hypot((u - 0.5) * 2.2, (v - 0.5) * 2.0);
      k *= 0.84 + 0.20 * sstep(0.15, 0.75, d);
      warm = 0.14 * sstep(0.4, 0.9, d);
    }
    const idx = (y * S + x) * 4;
    buf[idx] = clamp(lerp(rgb[0] * k, 200, warm), 0, 255);
    buf[idx + 1] = clamp(lerp(rgb[1] * k * 0.99, 114, warm), 0, 255);
    buf[idx + 2] = clamp(lerp(rgb[2] * k * 0.98, 96, warm), 0, 255);
    buf[idx + 3] = 255;
    h[y * S + x] = 0.5 + n1 * 0.20 + n2 * 0.14;
  }
  const map = new T.DataTexture(buf, S, S, T.RGBAFormat);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const normalMap = normalFromHeight(h, S, S, 1.5);
  normalMap.repeat.set(3, 3);
  const out = { map, normalMap };
  TEX_CACHE.set(key, out);
  return out;
}

function makeSkinMaterial(L, mode = "face") {
  const key = `skinMat:${mode}:${L.skin}:${L.hair}:${L.fem ? 1 : 0}:${L.old ? 1 : 0}:${L.stubble || 0}:${L.beard ? 1 : 0}:${L.hat}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  let mat;
  if (mode === "face") {
    const tex = makeFaceTextures(L);
    mat = new T.MeshPhysicalMaterial({
      map: tex.map,
      normalMap: tex.normalMap,
      normalScale: new T.Vector2(0.45, 0.45),
      roughnessMap: tex.roughnessMap,
      roughness: 1.0,
      metalness: 0.0,
      sheen: 0.16,
      sheenRoughness: 0.72,
      sheenColor: new T.Color("#f5dfd2")
    });
  } else {
    const tint = mode === "lid" ? 0.88 : 0.98;
    const bt = makeBodySkinTexture(L.skin || 0, tint, mode === "ear");
    mat = new T.MeshPhysicalMaterial({
      map: bt.map,
      normalMap: bt.normalMap,
      normalScale: new T.Vector2(0.28, 0.28),
      roughness: 0.56,
      metalness: 0.0,
      sheen: 0.15,
      sheenRoughness: 0.75,
      sheenColor: new T.Color("#f3d9c8")
    });
  }

  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      `#include <lights_fragment_begin>
      {
        float ndl = dot(geometryNormal, directLight.direction);
        vec3 wrapNdl = clamp((vec3(ndl) + vec3(0.46, 0.18, 0.07)) / vec3(1.46, 1.18, 1.07), 0.0, 1.0);
        vec3 stdNdl = vec3(max(ndl, 0.0));
        vec3 sss = max(wrapNdl - stdNdl, 0.0) * vec3(1.08, 0.44, 0.24);
        float back = pow(clamp(dot(-geometryNormal, directLight.direction), 0.0, 1.0), 2.0);
        float rim = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 2.5);
        reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * (sss * 0.50 + vec3(0.95, 0.34, 0.18) * back * rim * 0.32) * RECIPROCAL_PI;
      }`
    );
  };
  mat.customProgramCacheKey = () => "olival_sss_skin";
  TEX_CACHE.set(key, mat);
  return mat;
}

/* ---- Realistic Eyeball Texture ---- */
function makeEyeMaterial(irisHex) {
  const key = `eye:${irisHex}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");

  const scleraGrad = g.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S * 0.48);
  scleraGrad.addColorStop(0, "#eae2d8");
  scleraGrad.addColorStop(0.42, "#e2d8cc");
  scleraGrad.addColorStop(0.75, "#d2bfb4");
  scleraGrad.addColorStop(1, "#ba9b93");
  g.fillStyle = scleraGrad;
  g.fillRect(0, 0, S, S);

  const r = rng(101);
  g.lineWidth = 1.0;
  for (let i = 0; i < 24; i++) {
    const a = r() * TAU, d0 = S * (0.28 + r() * 0.12), d1 = S * 0.49;
    g.strokeStyle = `rgba(175,92,86,${0.07 + r() * 0.09})`;
    g.beginPath();
    g.moveTo(S / 2 + cos(a) * d0, S / 2 + sin(a) * d0);
    g.quadraticCurveTo(S / 2 + cos(a + (r() - 0.5) * 0.2) * (d0 + d1) * 0.5, S / 2 + sin(a + (r() - 0.5) * 0.2) * (d0 + d1) * 0.5, S / 2 + cos(a) * d1, S / 2 + sin(a) * d1);
    g.stroke();
  }

  const cx = S / 2, cy = S / 2, ir = S * 0.240;
  const [irR, irG, irB] = hexBytes(irisHex);
  const darkLimb = shadeHex(irisHex, 0.28);
  const brightIris = `rgb(${Math.min(255, irR * 1.28 + 34) | 0},${Math.min(255, irG * 1.22 + 22) | 0},${Math.min(255, irB * 1.12 + 8) | 0})`;

  const ig = g.createRadialGradient(cx, cy, ir * 0.26, cx, cy, ir * 1.05);
  ig.addColorStop(0.0, "#0d0806");
  ig.addColorStop(0.38, brightIris);
  ig.addColorStop(0.76, irisHex);
  ig.addColorStop(0.92, darkLimb);
  ig.addColorStop(1.0, "rgba(40,30,25,0)");
  g.fillStyle = ig;
  g.beginPath();
  g.arc(cx, cy, ir * 1.05, 0, TAU);
  g.fill();

  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * TAU + (r() - 0.5) * 0.03;
    const f0 = ir * (0.34 + r() * 0.08), f1 = ir * (0.86 + r() * 0.09);
    const bright = r() > 0.45;
    g.strokeStyle = bright
      ? `rgba(${Math.min(255, irR * 1.48 + 50) | 0},${Math.min(255, irG * 1.38 + 32) | 0},${Math.min(255, irB * 1.18 + 14) | 0},${0.18 + r() * 0.25})`
      : `rgba(14,9,6,${0.18 + r() * 0.24})`;
    g.lineWidth = 1.0 + r() * 1.6;
    g.beginPath();
    g.moveTo(cx + cos(a) * f0, cy + sin(a) * f0);
    g.lineTo(cx + cos(a + (r() - 0.5) * 0.05) * f1, cy + sin(a + (r() - 0.5) * 0.05) * f1);
    g.stroke();
  }

  g.strokeStyle = `rgba(200,148,80,0.28)`;
  g.lineWidth = 3.2;
  g.beginPath();
  g.arc(cx, cy, ir * 0.46, 0, TAU);
  g.stroke();

  const pg = g.createRadialGradient(cx, cy, ir * 0.24, cx, cy, ir * 0.37);
  pg.addColorStop(0, "#040303");
  pg.addColorStop(0.84, "#090605");
  pg.addColorStop(1, "rgba(10,7,6,0)");
  g.fillStyle = pg;
  g.beginPath();
  g.arc(cx, cy, ir * 0.37, 0, TAU);
  g.fill();

  // Natural upper-eyelid ambient shadow over top of sclera & iris
  const sh = g.createLinearGradient(0, cy - ir * 1.45, 0, cy + ir * 0.18);
  sh.addColorStop(0, "rgba(24,14,10,0.62)");
  sh.addColorStop(0.55, "rgba(24,14,10,0.20)");
  sh.addColorStop(1, "rgba(24,14,10,0)");
  g.fillStyle = sh;
  g.fillRect(0, 0, S, S);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new T.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    reflectivity: 1.0
  });
  TEX_CACHE.set(key, mat);
  return mat;
}

/* ---- Hair Material ---- */
function makeHairMaterial(hairHex, old = 0) {
  const key = `hair:${hairHex}:${old}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  const W = 512, H = 512;
  const col = new Uint8Array(W * H * 4);
  const hgt = new Float32Array(W * H);
  const base = hexBytes(hairHex);
  const r = rng(303);

  const strandTone = new Float32Array(W);
  const strandSilver = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    strandTone[x] = 0.70 + 0.58 * noise(x * 0.42, 1.3) + (r() - 0.5) * 0.20;
    strandSilver[x] = old && r() < 0.42 ? 0.55 + r() * 0.45 : 0;
  }

  for (let y = 0; y < H; y++) {
    const v = y / H;
    const rootDark = 0.72 + 0.28 * sstep(0.0, 0.22, v);
    const tipLight = 1.0 + 0.14 * sstep(0.65, 1.0, v);
    for (let x = 0; x < W; x++) {
      const wave = sin(v * 14 + x * 0.04) * 2.2;
      const sx = ((Math.round(x + wave) % W) + W) % W;
      const fine = 0.78 + 0.44 * noise(sx * 0.75, v * 8);
      const t = strandTone[sx] * rootDark * tipLight * fine;
      const sil = strandSilver[sx];
      const cr = lerp(base[0] * t, 214 * rootDark, sil);
      const cg = lerp(base[1] * t, 210 * rootDark, sil);
      const cb = lerp(base[2] * t, 202 * rootDark, sil);
      const k = (y * W + x) * 4;
      col[k] = clamp(cr, 0, 255);
      col[k + 1] = clamp(cg, 0, 255);
      col[k + 2] = clamp(cb, 0, 255);
      col[k + 3] = 255;
      hgt[y * W + x] = clamp(0.5 + (strandTone[sx] - 1.0) * 0.48 + (fine - 1.0) * 0.30, 0, 1);
    }
  }

  const map = new T.DataTexture(col, W, H, T.RGBAFormat);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const normalMap = normalFromHeight(hgt, W, H, 2.8);
  const mat = new T.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new T.Vector2(0.75, 0.25),
    roughness: 0.46,
    metalness: 0.02,
    side: T.DoubleSide
  });

  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      `#include <lights_fragment_begin>
      {
        vec3 H = normalize(directLight.direction + geometryViewDir);
        float ndh = max(dot(geometryNormal, H), 0.0);
        float band = pow(ndh, 24.0) * 0.16 + pow(ndh, 6.0) * 0.05;
        reflectedLight.directSpecular += directLight.color * (diffuseColor.rgb * 0.65 + vec3(0.24, 0.20, 0.17)) * band;
      }`
    );
  };
  mat.customProgramCacheKey = () => "olival_hair_aniso";
  TEX_CACHE.set(key, mat);
  return mat;
}

/* ---- Procedural Cloth, Suede, Shearling Wool, Leather, Straw PBR Materials ---- */
function makeClothMaterial(kind, baseHex, accentHex = null) {
  const key = `cloth:${kind}:${baseHex}:${accentHex || ""}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  const S = 512, col = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S);
  const rgb = hexBytes(baseHex);
  const acc = accentHex ? hexBytes(accentHex) : [rgb[0] * 0.58, rgb[1] * 0.58, rgb[2] * 0.58];

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      let r = rgb[0], g = rgb[1], b = rgb[2], h = 0.5;
      const n1 = fbm(u * 12 + 2.1, v * 12 + 4.3, 3) - 0.5;
      const n2 = noise(u * 90, v * 90) - 0.5;

      if (kind === "plaid") {
        const twill = sin((x + y) * 1.4) * 0.5 + 0.5;
        const gx = (x % 64) / 64, gy = (y % 64) / 64;
        const bx = gx < 0.28 ? 1 : (gx > 0.44 && gx < 0.52 ? 0.5 : 0);
        const by = gy < 0.28 ? 1 : (gy > 0.44 && gy < 0.52 ? 0.5 : 0);
        const check = bx * 0.5 + by * 0.5;
        const thinLine = (abs(gx - 0.72) < 0.03 || abs(gy - 0.72) < 0.03) ? 1 : 0;
        r = lerp(r, r * 0.56, check); g = lerp(g, g * 0.52, check); b = lerp(b, b * 0.58, check);
        if (thinLine) { r = lerp(r, 218, 0.34); g = lerp(g, 200, 0.32); b = lerp(b, 168, 0.28); }
        const weave = 0.90 + 0.20 * twill + n1 * 0.14;
        r *= weave; g *= weave; b *= weave;
        h = 0.5 + (twill - 0.5) * 0.26 + n2 * 0.10;
      } else if (kind === "suede") {
        const grain = fbm(u * 38 + 5, v * 38 + 2, 3), wear = fbm(u * 6 + 1.2, v * 6 + 8.4, 3);
        const k = 0.86 + 0.26 * wear + (grain - 0.5) * 0.16;
        r *= k; g *= k; b *= k;
        h = 0.5 + (grain - 0.5) * 0.32 + n2 * 0.12;
      } else if (kind === "wool") {
        const curl1 = fbm(u * 26 + sin(v * 20) * 0.4, v * 26 + cos(u * 20) * 0.4, 4), curl2 = noise(u * 75, v * 75);
        const k = 0.76 + 0.44 * curl1 + (curl2 - 0.5) * 0.14;
        r *= k; g *= k; b *= k;
        h = clamp(curl1 * 0.8 + curl2 * 0.25, 0, 1);
      } else if (kind === "corduroy") {
        const rib = 0.5 + 0.5 * sin(x * 1.15);
        const k = 0.88 + 0.18 * rib + n1 * 0.16;
        r *= k; g *= k; b *= k;
        h = 0.5 + (rib - 0.5) * 0.32 + n2 * 0.1;
      } else if (kind === "leather") {
        const crease = fbm(u * 14, v * 28, 3), peb = noise(u * 110, v * 110);
        const k = 0.82 + 0.30 * crease + (peb - 0.5) * 0.12;
        r *= k; g *= k; b *= k;
        h = 0.5 + (crease - 0.5) * 0.30 + (peb - 0.5) * 0.14;
      } else if (kind === "straw") {
        const braidY = Math.floor(y / 14), phase = (braidY % 2) ? x : -x;
        const strand = 0.5 + 0.5 * sin(phase * 0.45 + (y % 14) * 0.25);
        const rowGap = sstep(0.0, 2.5, y % 14) * sstep(14, 11.5, y % 14);
        const k = (0.76 + 0.28 * strand) * (0.78 + 0.22 * rowGap) + n1 * 0.14;
        r *= k; g *= k; b *= k;
        h = clamp(strand * 0.45 + rowGap * 0.45 + n2 * 0.1, 0, 1);
      } else if (kind === "herringbone") {
        const zig = Math.floor(x / 12) % 2 ? 1 : -1;
        const pat = 0.5 + 0.5 * sin((x * zig + y) * 1.35);
        const k = 0.88 + 0.22 * pat + n1 * 0.14;
        r = lerp(r, acc[0], (1 - pat) * 0.24) * k;
        g = lerp(g, acc[1], (1 - pat) * 0.24) * k;
        b = lerp(b, acc[2], (1 - pat) * 0.24) * k;
        h = 0.5 + (pat - 0.5) * 0.32;
      } else {
        const wv = (sin(x * 1.8) * 0.5 + 0.5) * 0.5 + (sin(y * 1.8) * 0.5 + 0.5) * 0.5;
        const k = 0.90 + 0.14 * wv + n1 * 0.12;
        r *= k; g *= k; b *= k;
        h = 0.5 + (wv - 0.5) * 0.22 + n2 * 0.08;
      }

      const idx = (y * S + x) * 4;
      col[idx] = clamp(r, 0, 255); col[idx + 1] = clamp(g, 0, 255); col[idx + 2] = clamp(b, 0, 255); col[idx + 3] = 255;
      hgt[y * S + x] = h;
    }
  }

  const map = new T.DataTexture(col, S, S, T.RGBAFormat);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;

  const nStrength = kind === "wool" ? 4.0 : kind === "straw" ? 3.2 : kind === "leather" ? 2.2 : 1.8;
  const normalMap = normalFromHeight(hgt, S, S, nStrength);
  const rep = kind === "plaid" ? 3 : kind === "wool" ? 4 : kind === "straw" ? 3 : 5;
  map.repeat.set(rep, rep);
  normalMap.repeat.set(rep, rep);

  const mat = new T.MeshStandardMaterial({
    map, normalMap,
    normalScale: new T.Vector2(kind === "wool" ? 1.2 : 0.70, kind === "wool" ? 1.2 : 0.70),
    roughness: kind === "leather" ? 0.44 : kind === "wool" ? 0.92 : kind === "straw" ? 0.80 : 0.85,
    metalness: 0.0,
    side: kind === "herringbone" || kind === "straw" ? T.DoubleSide : T.FrontSide
  });
  TEX_CACHE.set(key, mat);
  return mat;
}

/* ============================================================================
   2. SKINNED MULTI-MATERIAL BUILDER
   ============================================================================ */
class SkinnedBuilder {
  constructor() { this.parts = new Map(); }
  part(key, mat) {
    let g = this.parts.get(key);
    if (!g) { g = { mat, p: [], uv: [], si: [], sw: [], idx: [] }; this.parts.set(key, g); }
    return g;
  }
  addVert(g, pos, uv, w) {
    const id = g.p.length / 3;
    g.p.push(pos[0], pos[1], pos[2]);
    g.uv.push(uv[0], uv[1]);
    for (let i = 0; i < 4; i++) { g.si.push(w[i] ? w[i][0] : 0); g.sw.push(w[i] ? w[i][1] : 0); }
    return id;
  }
  grid(g, rows, cols, at, W, uvAt, o = {}) {
    const a0 = o.a0 !== undefined ? o.a0 : -PI, a1 = o.a1 !== undefined ? o.a1 : PI, dense = o.dense || 0;
    const A = j => { let a = lerp(a0, a1, j / cols); if (dense) a -= dense * sin(a); return a; };
    const ids = [];
    for (let i = 0; i <= rows; i++) {
      const row = [], vi = i / rows;
      for (let j = 0; j <= cols; j++) {
        const a = A(j), vj = j / cols;
        row.push(this.addVert(g, at(i, a, vi, vj), uvAt ? uvAt(i, a, vi, vj) : [vj, vi], W(i, a, vi, vj)));
      }
      ids.push(row);
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      if (o.skip && o.skip(i, j, (A(j) + A(j + 1)) * 0.5)) continue;
      const i00 = ids[i][j], i01 = ids[i][j + 1], i10 = ids[i + 1][j], i11 = ids[i + 1][j + 1];
      if (o.back) g.idx.push(i00, i11, i01, i00, i10, i11);
      else g.idx.push(i00, i01, i11, i00, i11, i10);
    }
  }
  tube(g, rings, segs, o = {}) {
    const m = rings.length, uvScaleU = o.uvU || 1, uvScaleV = o.uvV || 1, ids = [];
    for (let i = 0; i < m; i++) {
      const r = rings[i], row = [], vi = i / (m - 1);
      for (let j = 0; j <= segs; j++) {
        const t = j / segs, a = t * TAU, e = r[4] ? r[4](a) : 1;
        row.push(this.addVert(g, [r[0][0] + sin(a) * r[1] * e, r[0][1], r[0][2] + cos(a) * r[2] * e], [t * uvScaleU, vi * uvScaleV], typeof r[3] === "function" ? r[3](a) : r[3]));
      }
      ids.push(row);
    }
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < segs; j++) {
      const a = ids[i][j], b = ids[i][j + 1], c = ids[i + 1][j + 1], d = ids[i + 1][j];
      if (o.back) g.idx.push(a, c, b, a, d, c); else g.idx.push(a, b, c, a, c, d);
    }
    if (o.capBot) {
      const r = rings[0], ci = this.addVert(g, r[0], [0.5, 0], typeof r[3] === "function" ? r[3](0) : r[3]);
      for (let j = 0; j < segs; j++) g.idx.push(ci, ids[0][j + 1], ids[0][j]);
    }
    if (o.capTop) {
      const r = rings[m - 1], ci = this.addVert(g, r[0], [0.5, 1], typeof r[3] === "function" ? r[3](0) : r[3]);
      for (let j = 0; j < segs; j++) g.idx.push(ci, ids[m - 1][j], ids[m - 1][j + 1]);
    }
  }
  addGeo(g, geo, x, y, z, w, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const mat4 = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")), V(sx, sy, sz));
    const v = V(), base = g.p.length / 3, weight = typeof w === "number" ? [[w, 1]] : w;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mat4);
      this.addVert(g, [v.x, v.y, v.z], uv ? [uv.getX(i), uv.getY(i)] : [0.5, 0.5], weight);
    }
    if (geo.index) { const arr = geo.index.array; for (let i = 0; i < arr.length; i++) g.idx.push(base + arr[i]); }
    else for (let i = 0; i < pos.count; i++) g.idx.push(base + i);
  }
  compile() {
    const P = [], UV = [], SI = [], SW = [], IDX = [], mats = [], groups = [];
    let vOff = 0, iOff = 0, mi = 0;
    for (const { mat, p, uv, si, sw, idx } of this.parts.values()) {
      if (!idx.length) continue;
      for (let i = 0; i < p.length; i++) P.push(p[i]);
      for (let i = 0; i < uv.length; i++) UV.push(uv[i]);
      for (let i = 0; i < si.length; i++) SI.push(si[i]);
      for (let i = 0; i < sw.length; i++) SW.push(sw[i]);
      for (let i = 0; i < idx.length; i++) IDX.push(idx[i] + vOff);
      groups.push({ start: iOff, count: idx.length, materialIndex: mi++ });
      mats.push(mat);
      vOff += p.length / 3; iOff += idx.length;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(UV, 2));
    geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4));
    geo.setAttribute("skinWeight", new T.Float32BufferAttribute(SW, 4));
    geo.setIndex(IDX);
    geo.computeVertexNormals();
    for (const gr of groups) geo.addGroup(gr.start, gr.count, gr.materialIndex);
    return { geo, mats };
  }
}

/* ============================================================================
   3. HIGH-RESOLUTION ANATOMICAL HEAD & FACE SCULPTING (SMOOTH SUBMENTAL & ZERO EYE CLIP)
   ============================================================================ */
const HEAD_PROF_M = [
  [1.475, 0.062, 0.044, -0.052, 2.0],
  [1.498, 0.056, 0.045, -0.050, 2.0],
  [1.516, 0.054, 0.050, -0.052, 2.0],
  [1.525, 0.047, 0.068, -0.054, 2.05], // smooth submental under-chin transition!
  [1.532, 0.041, 0.088, -0.057, 2.15], // menton
  [1.542, 0.049, 0.097, -0.062, 2.25], // pogonion
  [1.554, 0.056, 0.094, -0.068, 2.25],
  [1.572, 0.064, 0.096, -0.075, 2.20],
  [1.595, 0.069, 0.097, -0.082, 2.15],
  [1.618, 0.0725, 0.096, -0.089, 2.10],
  [1.644, 0.0735, 0.095, -0.095, 2.05],
  [1.664, 0.073, 0.099, -0.098, 2.10],
  [1.692, 0.074, 0.096, -0.096, 2.05],
  [1.720, 0.069, 0.082, -0.086, 2.00],
  [1.744, 0.054, 0.055, -0.065, 2.00],
  [1.758, 0.030, 0.025, -0.036, 2.00],
  [1.765, 0.002, -0.006, -0.009, 2.00]
];

const HEAD_PROF_F = [
  [1.475, 0.052, 0.039, -0.046, 2.0],
  [1.498, 0.047, 0.040, -0.045, 2.0],
  [1.516, 0.046, 0.045, -0.047, 2.0],
  [1.526, 0.040, 0.064, -0.050, 2.0],
  [1.533, 0.035, 0.084, -0.054, 2.0],
  [1.543, 0.042, 0.093, -0.060, 2.05],
  [1.555, 0.050, 0.091, -0.066, 2.05],
  [1.572, 0.058, 0.094, -0.073, 2.05],
  [1.595, 0.065, 0.095, -0.081, 2.05],
  [1.618, 0.0695, 0.095, -0.088, 2.05],
  [1.644, 0.070, 0.094, -0.094, 2.00],
  [1.664, 0.070, 0.095, -0.096, 2.00],
  [1.692, 0.071, 0.093, -0.094, 2.00],
  [1.720, 0.066, 0.079, -0.084, 2.00],
  [1.744, 0.052, 0.053, -0.063, 2.00],
  [1.758, 0.029, 0.024, -0.035, 2.00],
  [1.765, 0.002, -0.006, -0.009, 2.00]
];

function makeHeadSurface(L) {
  const fem = L.fem ? 1 : 0, old = L.old ? 1 : 0, smile = L.smile || 0.28;
  const prof = fem ? HEAD_PROF_F : HEAD_PROF_M;
  const noseScale = fem ? 0.82 : 0.94;

  // Natural relaxed almond eye opening (upper lid subtly rests over top ~15% of iris!)
  const eyeBounds = afx => {
    const ex = (afx - EYE_X) / 0.0124;
    if (abs(ex) >= 1.0) return null;
    const arch = sqrt(Math.max(0, 1 - ex * ex));
    const tilt = 0.0014 * ex;
    return [EYE_Y - 0.0036 * arch + tilt * 0.5, EYE_Y + 0.0045 * arch + tilt, ex];
  };

  const eyeAperture = (afx, y) => {
    const b = eyeBounds(afx);
    if (!b) return -1;
    if (y > b[0] && y < b[1]) return Math.min(b[1] - y, y - b[0]);
    return -Math.min(abs(y - b[1]), abs(y - b[0]));
  };

  const surf = (a, y, offset = 0) => {
    a = wrap(a);
    const yc = clamp(y, HEAD_Y0, 1.765);
    const [w0, f0, b0, sq] = along(prof, yc);
    const z0 = (f0 + b0) * 0.5, rz = (f0 - b0) * 0.5;
    const sa = sin(a), ca = cos(a), expP = 2 / sq;
    let x = Math.sign(sa) * pow(abs(sa), expP) * w0;
    let z = z0 + Math.sign(ca) * pow(abs(ca), expP) * rz;

    if (yc < 1.568) {
      const chinBlend = sstep(1.520, 1.546, yc);
      const backMask = sstep(0.15, -0.35, ca);
      const neckW = fem ? 0.048 : 0.056;
      x = lerp(x, sin(a) * neckW, backMask * (1 - sstep(1.535, 1.568, yc)));
      z = lerp(z, -0.005 + cos(a) * neckW, backMask * (1 - chinBlend));
    }

    if (yc < 1.535) {
      const nt = clamp((yc - 1.475) / 0.060, 0, 1);
      const scmX = 0.012 + nt * 0.042;
      z += bump(abs(x) - scmX, 0.010) * sstep(-0.2, 0.7, ca) * sin(nt * PI) * 0.0035;
      if (!fem) z += bump(abs(x), 0.010) * bump(yc - 1.512, 0.010) * sstep(0.6, 1.0, ca) * 0.0028;
    }

    if (ca > -0.15) {
      const fMask = sstep(-0.12, 0.25, ca);
      const afx = abs(x);
      let dz = 0, dx = 0, dy = 0;

      // 1. Orbital socket & brow ridge
      const orbX = (afx - EYE_X) / 0.020, orbY = (yc - (EYE_Y + 0.001)) / 0.014;
      dz -= 0.0072 * exp(-(orbX * orbX + orbY * orbY) * 1.1);

      const browY = 1.662 + 0.0032 * sin(clamp((afx - 0.01) / 0.038, 0, 1) * PI * 0.85);
      dz += (fem ? 0.0028 : 0.0062) * bump(yc - browY, 0.009) * (1 - sstep(0.048, 0.068, afx));
      dx -= Math.sign(x) * 0.0026 * bump(afx - 0.068, 0.012) * bump(yc - 1.674, 0.016);

      // Sculpted Upper & Lower Eyelid Hoods
      const ex = (afx - EYE_X) / 0.0142;
      if (abs(ex) < 1.55 && abs(yc - EYE_Y) < 0.019) {
        const lidWrap = bump(ex, 1.0);
        const cx = clamp(ex, -1, 1), tilt = 0.0014 * cx, arch = sqrt(Math.max(0, 1 - cx * cx));
        const upMargin = EYE_Y + 0.0044 * arch + tilt;
        const loMargin = EYE_Y - 0.0036 * arch + tilt * 0.5;
        const upLid = bump(yc - (upMargin + 0.0032), 0.0044) * lidWrap;
        const crease = bump(yc - (upMargin + 0.0074), 0.0018) * lidWrap;
        const loLid = bump(yc - (loMargin - 0.0026), 0.0040) * lidWrap;
        dz += upLid * 0.0085 - crease * 0.0024 + loLid * 0.0072;
        dz -= bump(yc - (EYE_Y - 0.0130), 0.0042) * lidWrap * (0.0018 + old * 0.0018);
      }

      // 2. Sculpted Nose
      if (afx < 0.035 && yc > 1.584 && yc < 1.662) {
        dz -= 0.0036 * bump(afx, 0.010) * bump(yc - 1.648, 0.008);
        const nt = clamp((1.647 - yc) / 0.043, 0, 1);
        if (yc >= 1.594 && yc <= 1.652) {
          const bridgeW = lerp(0.0072, 0.0110, nt) * (fem ? 0.88 : 1.02);
          const profile = sin(nt * PI * 0.52) * sstep(1.592, 1.604, yc);
          dz += 0.0178 * noseScale * exp(-pow(afx / bridgeW, 1.9)) * profile;
        }
        const tip = bump(afx, 0.0102 * noseScale) * bump(yc - 1.605, 0.0078);
        dz += 0.0052 * noseScale * tip; dy -= 0.0016 * tip;
        dz += 0.0044 * noseScale * bump(afx, 0.0044) * bump(yc - 1.597, 0.0042);
        const wingX = 0.0122 * noseScale;
        const wing = bump(afx - wingX, 0.0060 * noseScale) * bump(yc - 1.602, 0.0058);
        dz += 0.0102 * noseScale * wing; dx += Math.sign(x) * 0.0024 * noseScale * wing;
        dz -= 0.0024 * bump(afx - (wingX + 0.0056 * noseScale), 0.0024) * bump(yc - 1.602, 0.0065);
        const nar = bump(afx - 0.0075 * noseScale, 0.0034) * bump(yc - 1.5968, 0.0028);
        dz -= 0.0048 * nar; dy += 0.0024 * nar;
      }

      // 3. Cheekbones, Buccal Plane & Nasolabial Fold
      const cheek = bump(afx - 0.042, 0.020) * bump(yc - 1.617, 0.016);
      dz += (fem ? 0.0064 : 0.0052) * cheek; dx += Math.sign(x) * (fem ? 0.0028 : 0.0034) * cheek;

      const hollow = bump(afx - 0.046, 0.015) * bump(yc - 1.586, 0.016);
      dz -= (fem ? 0.0018 : 0.0030) * hollow; dx -= Math.sign(x) * (fem ? 0.0012 : 0.0020) * hollow;

      const nlX = 0.019 + (1.602 - yc) * 0.56;
      const nlYMask = sstep(1.560, 1.576, yc) * (1 - sstep(1.598, 1.608, yc));
      dz -= (0.0010 + old * 0.0020) * bump(afx - nlX, 0.0026) * nlYMask;
      dz += (0.0015 + old * 0.0022) * bump(afx - (nlX + 0.0055), 0.0052) * nlYMask;

      // 4. Muzzle, Philtrum & Sculpted Lips
      dz += 0.0052 * bump(afx, 0.032) * bump(yc - 1.574, 0.020);
      const phY = bump(yc - 1.586, 0.0065);
      dz -= 0.0020 * bump(afx, 0.0036) * phY; dz += 0.0012 * bump(afx - 0.0056, 0.0024) * phY;

      const mw = fem ? 0.0242 : 0.0262, mx = afx / mw;
      if (mx < 1.25 && abs(yc - 1.572) < 0.020) {
        const mCurve = 0.0030 * smile * mx * mx, mY = 1.572 + mCurve;
        const mSpan = sqrt(Math.max(0, 1 - clamp(mx, 0, 1) ** 2)), bow = 1 - 0.22 * bump(afx, 0.0042);
        const upLip = bump(yc - (mY + 0.0035 * mSpan * bow), 0.0032) * mSpan;
        const loLip = bump(yc - (mY - 0.0044 * mSpan), 0.0038) * mSpan;
        const seam = bump(yc - mY, 0.0015) * (1 - sstep(0.88, 1.08, mx));
        const corner = bump(afx - mw * 0.96, 0.0042) * bump(yc - (1.572 + 0.0030 * smile), 0.0042);
        dz += (fem ? 0.0068 : 0.0054) * upLip + (fem ? 0.0074 : 0.0060) * loLip;
        dz -= 0.0040 * seam + 0.0028 * corner;
      }

      // 5. Chin & Jawline
      dz -= 0.0040 * bump(afx, 0.022) * bump(yc - 1.554, 0.0055);
      dz += (fem ? 0.0040 : 0.0062) * bump(afx, fem ? 0.018 : 0.023) * bump(yc - 1.540, 0.0095);
      if (!fem) dx += Math.sign(x) * 0.0028 * bump(afx - 0.056, 0.012) * bump(yc - 1.564, 0.014);

      x += dx * fMask; y += dy * fMask; z += dz * fMask;

      // MATHEMATICAL GUARANTEE: Skin around the eye NEVER dips behind the eyeball sphere!
      if (!offset && ca > 0.4 && abs(y - EYE_Y) < 0.017) {
        const dxE = abs(x) - EYE_X, dyE = y - EYE_Y;
        const r2 = dxE * dxE + dyE * dyE;
        const safeR = EYE_R + 0.0024;
        if (r2 < safeR * safeR) {
          const ap = eyeAperture(abs(x), y);
          if (ap <= 0.0002) {
            const minZ = EYE_Z + sqrt(safeR * safeR - r2);
            if (z < minZ) z = minZ;
          }
        }
      }
    }

    if (offset) {
      const topW = sstep(1.72, 1.765, yc);
      x += sin(a) * offset * (1 - topW * 0.7);
      y += offset * topW;
      z += cos(a) * offset * (1 - topW * 0.7);
    }
    return [x, y, z];
  };

  return { surf, eyeAperture, eyeBounds };
}

/* Sculpted Solid 3D Ears (tapered helix merging cleanly into fleshy earlobe + antihelix + tragus!) */
function addSculptedEars(B, gEar, L) {
  const fem = L.fem ? 1 : 0, sc = fem ? 0.88 : 0.96;
  const baseX = fem ? 0.066 : 0.070, baseY = 1.622, baseZ = -0.010, H = [[2, 1]];

  for (const s of [-1, 1]) {
    // Main auricle dish & soft earlobe
    const earDish = new T.SphereGeometry(0.026 * sc, 18, 14);
    const ep = earDish.attributes.position;
    for (let i = 0; i < ep.count; i++) {
      let ex = ep.getX(i), ey = ep.getY(i), ez = ep.getZ(i);
      ey *= 1.15; ez *= 0.68; ex *= 0.28;
      const r2 = (ey / (0.022 * sc)) ** 2 + ((ez - 0.003) / (0.014 * sc)) ** 2;
      if (ex * s > 0) ex -= s * 0.0048 * exp(-r2 * 1.4);
      ex += s * 0.006 * clamp(-ez / (0.018 * sc), 0, 1);
      ep.setXYZ(i, ex, ey, ez);
    }
    B.addGeo(gEar, earDish, s * (baseX + 0.004 * sc), baseY, baseZ, H, 1, 1, 1, 0.22, -s * 0.24, -s * 0.08);

    // Tapered Outer Helix Rim (sweeps cleanly into the earlobe with zero overhang!)
    const helixPts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, ang = lerp(-1.05, 3.35, t);
      const rx = 0.0155 * sc, ry = 0.028 * sc;
      const hy = sin(ang) * ry, hz = -cos(ang) * rx - 0.003 * sc;
      const hx = s * (baseX + 0.0045 * sc + 0.0080 * sc * sstep(-0.3, 0.8, cos(ang)) * sin(t * PI) ** 0.4);
      const ty = hy * 0.96 - hz * 0.24, tz = hz * 0.96 + hy * 0.24;
      helixPts.push(V(hx, baseY + ty, baseZ + tz));
    }
    B.addGeo(gEar, new T.TubeGeometry(new T.CatmullRomCurve3(helixPts), 24, 0.0036 * sc, 8, false), 0, 0, 0, H);

    // Inner Antihelix curved ridge
    const antiPts = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8, ang = lerp(-0.5, 2.2, t);
      const hy = sin(ang) * 0.018 * sc, hz = -cos(ang) * 0.010 * sc - 0.002 * sc;
      const hx = s * (baseX + 0.0075 * sc + 0.003 * sin(t * PI));
      antiPts.push(V(hx, baseY + hy * 0.96 - hz * 0.24, baseZ + hz * 0.96 + hy * 0.24));
    }
    B.addGeo(gEar, new T.TubeGeometry(new T.CatmullRomCurve3(antiPts), 14, 0.0028 * sc, 6, false), 0, 0, 0, H);

    // Tragus flap
    B.addGeo(gEar, new T.SphereGeometry(0.0055 * sc, 10, 8), s * (baseX + 0.0068 * sc), baseY - 0.004 * sc, baseZ + 0.0075 * sc, H, 0.65, 1.25, 0.78);
  }
}

/* ---- Deep-Set Eyes, Fitted Sculpted Eyelid Rims, Soft Blink Lid & Delicate Eyelashes ---- */
function addEyesAndLashes(B, L) {
  const gEye = B.part("eye", makeEyeMaterial(L.eyes || EYES[L.skin || 0]));
  const gLash = B.part("lash", new T.MeshStandardMaterial({ color: shadeHex(HAIR[L.hair || 0], 0.32), roughness: 0.55, side: T.DoubleSide }));
  const gLid = B.part("lid", makeSkinMaterial(L, "lid"));
  const gCar = B.part("caruncle", new T.MeshStandardMaterial({ color: "#b0665c", roughness: 0.30 }));
  const gMouth = B.part("mouth", new T.MeshStandardMaterial({ color: "#3d1816", roughness: 0.75 }));
  const gTooth = B.part("tooth", new T.MeshStandardMaterial({ color: "#e6decb", roughness: 0.24 }));

  const eyeGeo = new T.SphereGeometry(EYE_R, 26, 20);
  const ep = eyeGeo.attributes.position, euv = eyeGeo.attributes.uv;
  for (let i = 0; i < ep.count; i++) {
    const x = ep.getX(i) / EYE_R, y = ep.getY(i) / EYE_R, z = ep.getZ(i) / EYE_R;
    const scale = z > -0.2 ? 0.44 : 0.48;
    euv.setXY(i, clamp(0.5 + x * scale, 0.02, 0.98), clamp(0.5 + y * scale, 0.02, 0.98));
  }

  for (const s of [-1, 1]) {
    const ex = s * EYE_X;
    // Slightly fuller lateral eyeball curvature so inner/outer canthus show warm sclera with zero dark corner gap
    B.addGeo(gEye, eyeGeo, ex, EYE_Y, EYE_Z + 0.0005, 17, 1.08, 1.02, 1.02);
    // Soft pink lacrimal caruncle nestled gently inside inner corner
    B.addGeo(gCar, new T.SphereGeometry(0.0018, 8, 6), ex - s * 0.0108, EYE_Y - 0.0005, EYE_Z + 0.0076, 2, 1.1, 0.85, 0.8);
    // Animated upper blink lid (tucked inside socket when open)
    const lidGeo = new T.SphereGeometry(EYE_R + 0.0008, 20, 8, 0, TAU, 0.05, 1.12);
    B.addGeo(gLid, lidGeo, ex, EYE_Y, EYE_Z + 0.0005, 13, 1.08, 1.02, 1.02, -0.82, 0, 0);

    // Smooth upper lash-line rim & delicate curved eyelashes
    const fem = L.fem ? 1 : 0;
    const rimPts = [];
    for (let k = 0; k <= 14; k++) {
      const u = lerp(-0.96, 0.98, k / 14), arch = sqrt(Math.max(0, 1 - u * u)), tilt = 0.0014 * u;
      const lx = ex + s * u * 0.0124, ly = EYE_Y + 0.0045 * arch + tilt;
      const lz = EYE_Z + 0.0005 + sqrt(Math.max(0.00001, (EYE_R + 0.0020) ** 2 - (u * 0.0124) ** 2 - (ly - EYE_Y) ** 2));
      rimPts.push(V(lx, ly, lz));
    }
    B.addGeo(gLash, new T.TubeGeometry(new T.CatmullRomCurve3(rimPts), 18, fem ? 0.00090 : 0.00072, 5, false), 0, 0, 0, [[13, 0.3], [2, 0.7]]);

    const lashLen = fem ? 0.0042 : 0.0028;
    for (let k = 0; k < 15; k++) {
      const t = (k + 0.5) / 15, u = lerp(-0.80, 0.88, t), arch = sqrt(Math.max(0, 1 - u * u)), tilt = 0.0014 * u;
      const lx = ex + s * u * 0.0124, ly = EYE_Y + 0.0045 * arch + tilt;
      const lz = EYE_Z + 0.0005 + sqrt(Math.max(0.00001, (EYE_R + 0.0021) ** 2 - (u * 0.0124) ** 2 - (ly - EYE_Y) ** 2));
      const len = lashLen * (0.5 + 0.55 * sin(t * PI) + 0.2 * t), w = 0.00040;
      const i0 = B.addVert(gLash, [lx - w, ly, lz], [0, 0], [[13, 0.4], [2, 0.6]]);
      const i1 = B.addVert(gLash, [lx + w, ly, lz], [1, 0], [[13, 0.4], [2, 0.6]]);
      const i2 = B.addVert(gLash, [lx + s * u * len * 0.35, ly + len * 0.45, lz + len * 0.85], [0.5, 1], [[13, 0.4], [2, 0.6]]);
      gLash.idx.push(i0, i1, i2);
    }
  }

  B.addGeo(gMouth, new T.SphereGeometry(0.020, 12, 8), 0, 1.571, 0.075, 2, 1.15, 0.60, 0.80);
  B.addGeo(gTooth, new T.CylinderGeometry(0.019, 0.018, 0.008, 14, 1, true, -0.9, 1.8), 0, 1.574, 0.073, 2);
}

/* ---- Silky Sculpted Hair Mass + Coherent Flow-Field Locks (ZERO intersecting polygon shards!) ---- */
function addHairAndBrows(B, L, headSurf) {
  const hairHex = HAIR[L.hair || 0];
  const gHair = B.part("hair", makeHairMaterial(hairHex, L.old ? 1 : 0));
  const H = [[2, 1]], fem = L.fem ? 1 : 0, hat = L.hat || "hair";

  const addLock = (pts, wBase, thick, bone = H) => {
    const n = pts.length, ids = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = pts[i];
      const next = pts[Math.min(n - 1, i + 1)], prev = pts[Math.max(0, i - 1)];
      const tang = V(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      const out = V(p[0], p[1] - 1.64, p[2] + 0.01).normalize();
      const side = V().crossVectors(tang, out).normalize();
      const w = wBase * pow(sin(clamp(t, 0.03, 0.97) * PI), 0.62);
      const arch = thick * sin(clamp(t, 0.04, 0.96) * PI);
      const iL = B.addVert(gHair, [p[0] - side.x * w, p[1] - side.y * w, p[2] - side.z * w], [0, t], bone);
      const iC = B.addVert(gHair, [p[0] + out.x * arch, p[1] + out.y * arch, p[2] + out.z * arch], [0.5, t], bone);
      const iR = B.addVert(gHair, [p[0] + side.x * w, p[1] + side.y * w, p[2] + side.z * w], [1, t], bone);
      ids.push([iL, iC, iR]);
    }
    for (let i = 0; i < n - 1; i++) {
      const [a0, a1, a2] = ids[i], [b0, b1, b2] = ids[i + 1];
      gHair.idx.push(a0, a1, b1, a0, b1, b0, a1, a2, b2, a1, b2, b1);
    }
  };

  // 1. Sleek Continuous Sculpted Eyebrows (delicate & flush with brow ridge)
  for (const s of [-1, 1]) {
    const browPts = [];
    for (let k = 0; k <= 12; k++) {
      const f = k / 12, a = s * lerp(0.15, 0.64, f);
      const y = 1.660 + 0.0046 * sin(f * PI * 0.88) + (fem ? 0.0022 : -0.0010);
      browPts.push(headSurf(a, y, 0.0009 + 0.0009 * sin(f * PI)));
    }
    addLock(browPts, fem ? 0.0025 : 0.0038, fem ? 0.0008 : 0.0013);
  }

  // 2. High-Resolution Sculpted Cranial Hair Surface (smooth combed wave clumps — ZERO spiky shards!)
  if (hat !== "bald") {
    const underHat = hat === "straw" || hat === "cap" || hat === "scarf";
    const hairTop = underHat ? 1.734 : 1.765;
    const hairlineY = A => 1.712 - 0.014 * sstep(0.35, 0.85, A) - 0.062 * sstep(0.88, 1.35, A)
      + 0.024 * bump(A - 1.52, 0.16) - (fem ? 0.095 : 0.088) * sstep(1.65, 2.35, A);

    const partA = -0.58; // natural left-side hair part
    const capRows = 34, capCols = 76;
    B.grid(gHair, capRows, capCols, (i, a, vi) => {
      const A = abs(wrap(a));
      // Organic hairline micro-scallop (subtle, never sawtooth)
      const hlWave = 0.0025 * sin(a * 9 + 0.8) + 0.0014 * sin(a * 19);
      const y0 = hairlineY(A) + hlWave;
      const y = lerp(y0, hairTop, vi);
      // Tapered thickness: zero at hairline edge, lush sculpted volume across crown & swept front wave!
      const edgeTaper = sstep(0.0, 0.22, vi);
      const earTuck = 1 - 0.50 * bump(A - 1.48, 0.20) * (1 - vi);
      const partDip = !underHat && !fem ? 1 - 0.42 * bump(wrap(a - partA), 0.14) * sstep(0.15, 0.85, vi) : 1;
      const frontQuiff = !underHat && !fem ? 0.012 * bump(wrap(a - 0.18), 0.85) * sin(vi * PI) * sstep(0.08, 0.5, vi) : 0;
      const baseVol = underHat ? 0.0055 : (fem ? 0.0135 : 0.0155);
      // Smooth sculpted combed-wave ridges flowing away from the part!
      const flowA = a + (a > partA ? -0.45 : 0.35) * vi;
      const clumpWaves = 0.0028 * sin(flowA * 18) + 0.0018 * sin(flowA * 31 + vi * 6) + 0.0015 * cos(a * 9 - vi * 8);
      const puff = (baseVol * edgeTaper + frontQuiff + clumpWaves * edgeTaper * (underHat ? 0.35 : 1.0)) * earTuck * partDip;
      return headSurf(a, y, vi === 0 ? -0.0012 : puff);
    }, () => H, (i, a, vi, vj) => [vj * 7, vi * 2.4], { a0: -PI, a1: PI });

    if (!underHat) {
      if (hat === "long") {
        // Silky, high-segment S-waving long hair curtain parting cleanly at crown & framing cheekbones!
        const rows = 26, cols = 56;
        // Build continuous draped back & side hair sheet (no angular bends, no gaps!)
        for (const side of [-1, 1]) {
          B.grid(gHair, rows, cols / 2, (i, t, vi, vj) => {
            const aPart = side * lerp(0.14, PI, vj);
            const aFrame = side * lerp(1.14, PI, pow(vj, 0.72));
            const a = lerp(aPart, aFrame, sstep(0.0, 0.42, vi)) + 0.035 * sin(vi * 7.5 + vj * 5);
            const y = lerp(1.762 - vj * 0.010, 1.415 - 0.045 * sin(vj * PI), vi);
            const waveR = 0.0032 * sin(vj * 24 + vi * 5) + 0.0018 * cos(vj * 38 - vi * 4);
            if (y > 1.54) {
              const off = 0.011 + 0.010 * sin(vi * PI * 0.85) + waveR * sstep(0.0, 0.2, vi);
              return headSurf(a, y, off);
            } else {
              const fall = (1.54 - y) / 0.14;
              const q = headSurf(a, 1.54, 0.014 + waveR);
              const outX = q[0] * (1 + 0.24 * fall * (1 - 0.5 * vj)) + side * 0.006 * sin(fall * 4.5 + vj * 4);
              const outZ = q[2] - 0.018 * fall - 0.012 * vj * fall + 0.005 * cos(fall * 4 + vj * 5);
              return [outX, y, outZ];
            }
          }, (i, t, vi) => vi > 0.68 ? [[2, 0.55], [1, 0.45]] : H, (i, t, vi, vj) => [vj * 3.5, vi * 3.0], { a0: 0, a1: 1, back: side < 0 });
        }
      } else if (hat === "bun") {
        B.addGeo(gHair, new T.TorusGeometry(0.036, 0.019, 14, 28), 0, 1.648, -0.105, 2, 1.0, 0.92, 0.78);
        B.addGeo(gHair, new T.SphereGeometry(0.031, 16, 14), 0, 1.648, -0.107, 2, 1.05, 0.95, 0.85);
      } else {
        // Soft coherent crown wave locks nestled flush into the sculpted hair volume (zero detached corners!)
        for (let k = 0; k < 16; k++) {
          const f = k / 15;
          const a0 = lerp(-0.46, 0.76, f);
          const pts = [];
          for (let m = 0; m <= 8; m++) {
            const t = m / 8;
            const a = wrap(a0 + 0.42 * t);
            const y = clamp(lerp(1.716 + 0.014 * sin(f * PI), 1.756 - 0.018 * f, t) + 0.006 * sin(t * PI), 1.698, 1.765);
            const lift = 0.013 + 0.006 * sin(t * PI) + 0.002 * sin(f * 13);
            pts.push(headSurf(a, y, lift));
          }
          addLock(pts, 0.013, 0.0034);
        }
      }
    } else if (hat === "scarf") {
      // Soft silver-grey hair waves tucked naturally beneath Avó Maria's headscarf edge!
      for (const s of [-1, 1]) {
        const pts = [];
        for (let m = 0; m <= 10; m++) {
          const t = m / 10;
          const a = s * lerp(0.06, 0.92, t);
          const y = lerp(1.716, 1.686, pow(t, 1.3)) + 0.002 * sin(t * PI * 2);
          pts.push(headSurf(a, y, 0.0035 + 0.0028 * sin(t * PI)));
        }
        addLock(pts, 0.0095, 0.0022);
      }
    }
  }

  // 3. Sculpted 3D Mustache & Beard
  const jawW = (y, a) => {
    const k = sstep(1.576, 1.560, y) * sstep(-0.1, 0.45, cos(a));
    return k <= 0 ? H : k >= 1 ? [[16, 1]] : [[2, 1 - k], [16, k]];
  };
  if (L.tache || L.beard) {
    for (let k = 0; k < 24; k++) {
      const f = (k / 23) * 2 - 1, s = f < 0 ? -1 : 1, af = abs(f);
      const pts = [];
      for (let m = 0; m <= 5; m++) {
        const t = m / 5, a = f * 0.34 + s * t * 0.12;
        const y = 1.588 - t * (0.012 + 0.005 * af) - af * af * 0.004;
        pts.push(headSurf(a, y, 0.0030 + 0.0038 * sin(t * PI)));
      }
      addLock(pts, 0.0048, 0.0022, H);
    }
  }
  if (L.beard) {
    const r = rng(707);
    for (let k = 0; k < 56; k++) {
      const f = (k / 55) * 2 - 1, a0 = f * 1.15, A = abs(a0);
      const yTop = lerp(1.564, 1.590, sstep(0.25, 1.0, A));
      const pts = [];
      for (let m = 0; m <= 5; m++) {
        const t = m / 5, y = yTop - t * lerp(0.042, 0.025, A / 1.2);
        pts.push(headSurf(a0 + (r() - 0.5) * 0.04, clamp(y, 1.522, 1.61), 0.0040 + 0.0068 * sin(t * PI * 0.85)));
      }
      addLock(pts, 0.0082, 0.0032, jawW(yTop - 0.018, a0));
    }
  }
}

/* ============================================================================
   4. HEADWEAR (PLAITED STRAW HAT, TWEED CAP, SOFTLY DRAPED DOURO HEADSCARF)
   ============================================================================ */
function addHeadwear(B, L, headSurf) {
  const hat = L.hat, H = [[2, 1]];
  if (hat === "straw") {
    const gStraw = B.part("straw", makeClothMaterial("straw", "#dfc58d"));
    const gBand = B.part("hatband", makeClothMaterial("leather", "#4f3522"));
    const N = 40, wob = (a, k) => 1 + k * (0.026 * sin(a * 2 + 0.5) + 0.015 * sin(a * 5 + 1.1));
    const RIM = [0.084, 0.115, 0.152, 0.186, 0.208];
    const brimAt = (d, i, a) => {
      const k = i / 4, r = RIM[i] * wob(a, k);
      const y = 1.716 - d - 0.008 * k + k * k * (0.028 * sin(a) ** 2 - 0.022 * cos(a) ** 2 - 0.008 * cos(a));
      return [sin(a) * r, y, -0.010 + cos(a) * (r * 1.08 + 0.008)];
    };
    B.grid(gStraw, 4, N, (i, a) => brimAt(0, 4 - i, a), () => H, (i, a, vi, vj) => [vj * 4, vi], { a0: -PI, a1: PI });
    B.grid(gStraw, 4, N, (i, a) => brimAt(0.0045, i, a), () => H, (i, a, vi, vj) => [vj * 4, vi], { a0: -PI, a1: PI });
    const pin = k => a => 1 - k * (0.24 * bump(abs(wrap(a)) - 0.58, 0.38) + 0.04 * cos(a) ** 2);
    B.tube(gStraw, [
      [[0, 1.712, -0.010], 0.086, 0.104, H], [[0, 1.734, -0.010], 0.085, 0.103, H, pin(0.2)],
      [[0, 1.766, -0.011], 0.080, 0.098, H, pin(0.65)], [[0, 1.792, -0.012], 0.072, 0.089, H, pin(1.0)],
      [[0, 1.802, -0.013], 0.044, 0.062, H, pin(1.0)], [[0, 1.796, -0.014], 0.004, 0.024, H]
    ], N, { uvU: 4, uvV: 1.4, capTop: true });
    B.tube(gBand, [[[0, 1.714, -0.010], 0.088, 0.106, H], [[0, 1.732, -0.010], 0.087, 0.105, H]], N, { uvU: 3, uvV: 0.3 });
  } else if (hat === "cap") {
    const gCap = B.part("cap", makeClothMaterial("herringbone", L.capc || "#706558", "#4d453c"));
    const N = 36;
    B.tube(gCap, [
      [[0, 1.700, -0.012], 0.078, 0.098, H], [[0, 1.724, -0.008], 0.086, 0.108, H],
      [[0, 1.750, 0.002], 0.094, 0.120, H], [[0, 1.772, 0.004], 0.084, 0.108, H],
      [[0, 1.786, -0.004], 0.052, 0.068, H], [[0, 1.790, -0.008], 0.004, 0.006, H]
    ], N, { uvU: 3, uvV: 1.5, capTop: true });
    B.grid(gCap, 4, 20, (i, a, vi) => [
      sin(a) * (0.076 + 0.006 * vi), 1.714 - 0.018 * vi - 0.012 * vi * (1 - cos(a)), 0.012 + cos(a) * (0.088 + 0.048 * vi)
    ], () => H, (i, a, vi, vj) => [vj, vi * 0.5], { a0: -1.05, a1: 1.05 });
  } else if (hat === "scarf") {
    // Softly draped Portuguese Douro wool headscarf (lenço) with natural fabric folds & gentle under-chin tie
    const scHex = L.cloth || "#8f393d";
    const gScarf = B.part("scarf", makeClothMaterial("herringbone", scHex, shadeHex(scHex, 0.72)));
    const scarfEdge = A => 1.716 - 0.022 * sstep(0.25, 0.85, A) - 0.150 * sstep(0.76, 1.42, A) - 0.040 * sstep(1.42, 3.14, A);
    B.grid(gScarf, 18, 48, (i, a, vi) => {
      const A = abs(wrap(a)), y = lerp(scarfEdge(A), 1.766, vi);
      // Soft pleated cloth ripples radiating back from the forehead edge
      const fold = 0.0032 * sin(a * 9 + vi * 6) * (1 - vi * 0.5) + 0.0018 * cos(a * 17 - vi * 4);
      const lift = 0.010 + 0.006 * sin(vi * PI) + 0.005 * sstep(0.8, 1.5, A) * (1 - vi);
      return headSurf(a, y, lift + fold);
    }, () => H, (i, a, vi, vj) => [vj * 4.5, vi * 2.2], { a0: -PI, a1: PI });
    // Softly draped V-wrap under the chin flowing gently down onto collarbones
    B.grid(gScarf, 8, 32, (i, a, vi) => {
      const y = lerp(1.458, 1.522, vi) - 0.024 * (1 - vi) * Math.max(0, cos(a));
      const rx = lerp(0.082, 0.062, vi) + 0.003 * sin(a * 8 + vi * 6);
      const rz = lerp(0.072, 0.066, vi) + 0.003 * cos(a * 6 - vi * 5);
      return [sin(a) * rx, y, -0.004 + cos(a) * rz];
    }, (i, a, vi) => vi > 0.6 ? [[2, 0.65], [1, 0.35]] : [[1, 1]], (i, a, vi, vj) => [vj * 3, vi * 0.9], { a0: -PI, a1: PI });
    // Subtle small folded knot at the front dip
    B.addGeo(gScarf, new T.SphereGeometry(0.013, 12, 10), 0, 1.488, 0.068, [[2, 0.5], [1, 0.5]], 1.3, 0.8, 0.65);
    // Soft draped shoulder tail at back
    B.grid(gScarf, 8, 14, (i, t, vi, vj) => {
      const w = lerp(0.022, 0.110, vi), y = lerp(1.37, 1.54, vi);
      const z = lerp(-0.105, -0.088, vi) - 0.007 * sin(vj * PI * 3);
      return [lerp(-w, w, vj), y, z];
    }, (i, t, vi) => vi > 0.65 ? [[2, 0.5], [1, 0.5]] : [[1, 1]], (i, t, vi, vj) => [vj, vi], { a0: 0, a1: 1 });
  }
}

/* ============================================================================
   5. ANATOMICAL TORSO, SEAMLESS COLLAR, ARMS, HANDS, TAILORED LEGS & BOOTS
   ============================================================================ */
const TRUNK_M = [
  [0.85, 0.145, -0.005, 0.108], [0.90, 0.164, -0.006, 0.116], [0.96, 0.167, -0.006, 0.118],
  [1.04, 0.154, -0.002, 0.108], [1.12, 0.158, 0.002, 0.112], [1.22, 0.174, 0.006, 0.122],
  [1.32, 0.192, 0.010, 0.128], [1.40, 0.200, 0.004, 0.120], [1.445, 0.186, -0.004, 0.104],
  [1.472, 0.126, -0.008, 0.082], [1.495, 0.068, -0.006, 0.062], [1.515, 0.058, -0.004, 0.054]
];

const TRUNK_F = [
  [0.85, 0.156, -0.008, 0.114], [0.90, 0.174, -0.010, 0.122], [0.96, 0.175, -0.010, 0.124],
  [1.04, 0.136, -0.002, 0.096], [1.12, 0.138, 0.002, 0.098], [1.22, 0.154, 0.012, 0.116],
  [1.31, 0.168, 0.016, 0.126], [1.39, 0.172, 0.004, 0.106], [1.44, 0.160, -0.004, 0.092],
  [1.47, 0.106, -0.008, 0.072], [1.495, 0.056, -0.006, 0.054], [1.515, 0.049, -0.004, 0.048]
];

function buildCharacter(L) {
  const B = new SkinnedBuilder();
  const fem = L.fem ? 1 : 0, belly = L.belly || 0, H = [[2, 1]], one = i => [[i, 1]];

  const gFace = B.part("face", makeSkinMaterial(L, "face"));
  const gEar = B.part("ear", makeSkinMaterial(L, "ear"));
  const gSkin = B.part("bodySkin", makeSkinMaterial(L, "body"));
  const gShirt = B.part("shirt", makeClothMaterial(L.plaid ? "plaid" : "linen", L.shirt || "#a5462e"));
  const gPant = B.part("pant", makeClothMaterial("corduroy", PANT[L.pant || 0]));
  const gBoot = B.part("boot", makeClothMaterial("leather", L.tall ? "#5b3f2b" : L.skirt ? "#3a2c27" : "#4b3526"));
  const gSole = B.part("sole", new T.MeshStandardMaterial({ color: "#211915", roughness: 0.90 }));
  const gBrass = B.part("brass", new T.MeshStandardMaterial({ color: "#c29e4c", metalness: 0.82, roughness: 0.30 }));
  const gButton = B.part("button", new T.MeshStandardMaterial({ color: "#dcd0b2", roughness: 0.44 }));

  /* ---- A. HIGH-RES SCULPTED HEAD WITH ZERO-CLIP EYE OPENINGS ---- */
  const { surf: headSurf, eyeAperture, eyeBounds } = makeHeadSurface(L);

  const HY = [];
  const pushSpan = (y0, y1, n) => { for (let i = 0; i < n; i++) HY.push(lerp(y0, y1, i / n)); };
  pushSpan(1.475, 1.522, 7);
  pushSpan(1.522, 1.560, 13); // denser submental/chin curve!
  pushSpan(1.560, 1.592, 16);
  pushSpan(1.592, 1.628, 16);
  pushSpan(1.628, 1.668, 22);
  pushSpan(1.668, 1.720, 10);
  pushSpan(1.720, 1.765, 9);
  HY.push(1.765);

  const jawWeight = (y, a) => {
    const neckBlend = sstep(1.482, 1.515, y);
    if (neckBlend < 0.99) return [[1, 1 - neckBlend], [2, neckBlend]];
    const j = sstep(1.576, 1.560, y) * sstep(-0.1, 0.45, cos(a));
    return j <= 0 ? H : j >= 1 ? [[16, 1]] : [[2, 1 - j], [16, j]];
  };

  const cols = 112;
  B.grid(gFace, HY.length - 1, cols, (i, a) => {
    const y = HY[i], p = headSurf(a, y);
    if (cos(a) > 0.45 && abs(y - EYE_Y) < 0.011) {
      const afx = abs(p[0]), eb = eyeBounds(afx);
      if (eb) {
        const [lo, hi] = eb, ap = eyeAperture(afx, y);
        if (ap > -0.0018) {
          if (ap > 0) p[1] = abs(y - hi) < abs(y - lo) ? hi : lo;
          const dx = afx - EYE_X, dy = p[1] - EYE_Y;
          const eyeFrontZ = EYE_Z + sqrt(Math.max(0, (EYE_R + 0.0022) ** 2 - dx * dx - dy * dy));
          if (p[2] < eyeFrontZ) p[2] = eyeFrontZ;
        }
      }
    }
    return p;
  }, (i, a) => jawWeight(HY[i], a), (i, a) => [0.5 + a / TAU, (HY[i] - HEAD_Y0) / (HEAD_Y1 - HEAD_Y0)], {
    a0: -PI, a1: PI, dense: 0.45,
    skip: (i, j, aMid) => {
      if (cos(aMid) < 0.5) return false;
      const yMid = (HY[i] + HY[i + 1]) * 0.5;
      if (abs(yMid - EYE_Y) > 0.007) return false;
      const p = headSurf(aMid, yMid);
      return eyeAperture(abs(p[0]), yMid) > 0.0002;
    }
  });

  if (L.hat !== "scarf") addSculptedEars(B, gEar, L);
  addEyesAndLashes(B, L);
  addHairAndBrows(B, L, headSurf);
  addHeadwear(B, L, headSurf);

  /* ---- B. TORSO, CLEAN SHIRT NECKLINE & LAYERED CLOTHING ---- */
  const prof = fem ? TRUNK_F : TRUNK_M;
  const spineW = y => {
    const c = sstep(0.95, 1.24, y), h = sstep(1.46, 1.54, y);
    return h > 0 ? [[1, 1 - h * 0.65], [2, h * 0.65]] : c <= 0 ? one(0) : c >= 1 ? one(1) : [[0, 1 - c], [1, c]];
  };
  const torsoMod = y => a => 1
    + (belly ? belly * 1.1 * bump(y - 1.12, 0.14) * Math.max(0, cos(a)) : 0)
    + (fem ? 0.12 * bump(y - 1.30, 0.055) * bump(abs(wrap(a)) - 0.52, 0.36) : 0.04 * bump(y - 1.33, 0.05) * bump(abs(wrap(a)) - 0.45, 0.35))
    + 0.012 * sin(a * 6 + y * 24) * sstep(1.0, 1.4, y);
  const torsoRing = (y, k = 0) => { const [x, z, d] = along(prof, y); return [[0, y, z], x + k, d + k, spineW(y), torsoMod(y)]; };
  const torsoAt = (y, a, k = 0) => { const r = torsoRing(y, k), e = r[4](a); return [sin(a) * r[1] * e, y, r[0][2] + cos(a) * r[2] * e]; };

  // Smooth trouser pelvis blending into upper thighs
  B.tube(gPant, [0.85, 0.89, 0.94, 0.99, 1.03].map(y => torsoRing(y, 0.005)), 28, { uvU: 2.2, uvV: 0.7 });
  // Shirt trunk rising cleanly up to the neck base (zero square chest notch!)
  B.tube(gShirt, [1.02, 1.06, 1.12, 1.18, 1.24, 1.30, 1.36, 1.41, 1.445, 1.472, 1.486].map(y => torsoRing(y, 0.007)), 32, { uvU: 2.4, uvV: 1.6 });
  // Clean cylindrical neck skin (stays strictly inside shirt collar radius, never pokes through chest!)
  const nRx = fem ? 0.050 : 0.060, nRz = fem ? 0.048 : 0.056;
  B.tube(gSkin, [
    [[0, 1.460, -0.005], nRx * 1.05, nRz * 1.05, [[1, 0.8], [2, 0.2]]],
    [[0, 1.485, -0.004], nRx, nRz, [[1, 0.4], [2, 0.6]]],
    [[0, 1.515, -0.003], nRx * 0.96, nRz * 0.96, H]
  ], 24);

  // Sculpted 3D Turned-Down Shirt Collar sitting cleanly OUTSIDE the shirt & neck!
  if (L.hat !== "scarf") {
    const cr = fem ? 0.86 : 1.0;
    const collarRows = [[1.466, 0.098 * cr, 0.088 * cr], [1.484, 0.084 * cr, 0.078 * cr], [1.500, 0.072 * cr, 0.068 * cr], [1.490, 0.064 * cr, 0.060 * cr]];
    const collarGap = [0.22, 0.14, 0.08, 0.10];
    B.grid(gShirt, 3, 30, (i, t) => {
      const [y, rx, rz] = collarRows[i];
      const a = lerp(collarGap[i], TAU - collarGap[i], t);
      const A = abs(wrap(a));
      const tipDip = i === 0 ? -0.022 * bump(A - 0.34, 0.18) : 0;
      return [sin(a) * rx, y + tipDip, -0.004 + cos(a) * rz];
    }, () => one(1), (i, t, vi, vj) => [vj * 2.2, vi * 0.45], { a0: 0, a1: 1 });
  }

  if (!L.apron) {
    for (const y of [1.11, 1.19, 1.27, 1.35, 1.42]) {
      const p = torsoAt(y, 0, 0.009);
      B.addGeo(gButton, new T.CylinderGeometry(0.0060, 0.0060, 0.003, 10), p[0], p[1], p[2], y < 1.14 ? [[0, 0.5], [1, 0.5]] : 1, 1, 1, 1, PI / 2, 0, 0);
    }
  }
  if (!L.apron && !L.skirt) {
    const gBelt = B.part("belt", makeClothMaterial("leather", "#422d20"));
    B.tube(gBelt, [1.015, 1.045].map(y => torsoRing(y, 0.011)), 28, { uvU: 2.0, uvV: 0.15 });
    const bp = torsoAt(1.03, 0, 0.015);
    B.addGeo(gBrass, new T.BoxGeometry(0.044, 0.034, 0.009), bp[0], bp[1], bp[2], 0);
    B.addGeo(gBelt, new T.BoxGeometry(0.026, 0.018, 0.011), bp[0], bp[1], bp[2] + 0.001, 0);
  }

  if (L.vest) {
    const gVest = B.part("vest", makeClothMaterial("suede", L.vest));
    const vestOpen = y => 0.14 + 0.62 * pow(clamp((y - 1.24) / 0.24, 0, 1), 1.25);
    const kVest = L.wool ? 0.016 : 0.011;
    B.grid(gVest, 12, 26, (i, t, vi) => {
      const y = lerp(1.00, 1.465, vi), a = lerp(vestOpen(y), TAU - vestOpen(y), t);
      return torsoAt(y, a, kVest + 0.003 * sin(a * 5 + vi * 8));
    }, (i, t, vi) => spineW(lerp(1.00, 1.465, vi)), (i, t, vi, vj) => [vj * 2.5, vi * 1.6], { a0: 0, a1: 1 });
    for (const s of [-1, 1]) {
      B.grid(gVest, 3, 5, (i, t, vi) => torsoAt(lerp(1.06, 1.15, vi), s * lerp(0.32, 0.72, t), kVest + 0.006), () => one(1), (i, t, vi, vj) => [vj * 0.4, vi * 0.4], { a0: 0, a1: 1, back: s < 0 });
    }
    if (L.wool) {
      const gWool = B.part("wool", makeClothMaterial("wool", L.wool));
      B.grid(gWool, 4, 30, (i, t, vi) => {
        const y = lerp(0.985, 1.032, vi), a = lerp(vestOpen(1.02) - 0.03, TAU - vestOpen(1.02) + 0.03, t);
        return torsoAt(y, a, 0.024 + 0.006 * sin(vi * PI) + 0.003 * sin(a * 23 + vi * 7));
      }, () => one(0), (i, t, vi, vj) => [vj * 4, vi * 0.6], { a0: 0, a1: 1 });
      for (const s of [-1, 1]) {
        B.grid(gWool, 12, 4, (i, t, vi) => {
          const y = lerp(1.025, 1.44, vi), aBase = vestOpen(y);
          const a = s > 0 ? lerp(aBase - 0.03, aBase + 0.14, t) : lerp(TAU - aBase - 0.14, TAU - aBase + 0.03, t);
          return torsoAt(y, a, 0.022 + 0.005 * sin(t * PI) + 0.003 * sin(vi * 25 + t * 5));
        }, (i, t, vi) => spineW(lerp(1.025, 1.44, vi)), (i, t, vi, vj) => [vj * 0.5, vi * 3], { a0: 0, a1: 1 });
      }
      const C = [[0.118, 0.068], [0.144, 0.082], [0.150, 0.104], [0.130, 0.120], [0.088, 0.114]];
      B.grid(gWool, 4, 30, (i, t) => {
        const a = lerp(0.42, TAU - 0.42, t), f = 0.5 + 0.5 * cos(a);
        const wob = i > 0 && i < 4 ? 0.004 * sin(a * 25 + i * 2.1) : 0, r = C[i][0] + wob;
        return [sin(a) * r, 1.385 + C[i][1] + 0.020 * i * (1 - f) - 0.048 * f * f, -0.012 + cos(a) * (r - 0.010)];
      }, () => one(1), (i, t, vi, vj) => [vj * 4, vi * 0.9], { a0: 0, a1: 1 });
    }
  }

  /* ---- C. ARMS, SLEEVES & HANDS ---- */
  const armThin = fem ? 0.85 : 1.0;
  for (const s of [-1, 1]) {
    const u = s < 0 ? 3 : 5, f = u + 1, O = one(f), U = one(u);
    const upW = k => k >= 1 ? U : [[1, 1 - k], [u, k]];
    const elW = k => k >= 1 ? O : k <= 0 ? U : [[u, 1 - k], [f, k]];
    const xShift = fem ? -0.026 : 0, X = (x, y) => s * (x + xShift * sstep(1.12, 1.43, y));
    const cuffY = L.roll ? 1.11 : 0.895;
    const ARM = [
      [1.435, 0.155, 0.024, 0.032, 0.30], [1.425, 0.178, 0.044, 0.052, 0.50], [1.402, 0.198, 0.056, 0.062, 0.78],
      [1.355, 0.208, 0.052, 0.056, 0.96], [1.275, 0.215, 0.048, 0.052, 1.00], [1.195, 0.220, 0.045, 0.048, -0.15],
      [1.135, 0.224, 0.043, 0.046, -0.50], [1.075, 0.226, 0.044, 0.046, -0.82], [1.000, 0.226, 0.038, 0.040, -1.00],
      [0.930, 0.226, 0.032, 0.035, -1.00], [0.880, 0.225, 0.026, 0.030, -1.00]
    ];
    const wOf = r => r[4] > 0 ? upW(r[4]) : elW(-r[4]);
    B.tube(gSkin, ARM.filter(r => r[0] <= cuffY + 0.05).map(r => [[X(r[1], r[0]), r[0], r[4] < -0.8 ? 0.005 : 0], r[2] * armThin * 0.92, r[3] * armThin * 0.92, wOf(r)]), 16, { capBot: true });
    const sl = ARM.filter(r => r[0] >= cuffY).map(r => [[X(r[1], r[0]), r[0], 0], (r[2] + 0.007) * armThin, (r[3] + 0.007) * armThin, wOf(r)]);
    const e = along(ARM.slice().reverse(), cuffY), cuffW = elW(-e[3]);
    sl.push(
      [[X(e[0], cuffY), cuffY + 0.028, 0.002], (e[1] + 0.013) * armThin, (e[2] + 0.013) * armThin, cuffW],
      [[X(e[0], cuffY), cuffY - 0.004, 0.002], (e[1] + 0.013) * armThin, (e[2] + 0.013) * armThin, cuffW],
      [[X(e[0], cuffY), cuffY - 0.002, 0.002], (e[1] + 0.004) * armThin, (e[2] + 0.004) * armThin, cuffW]
    );
    B.tube(gShirt, sl, 16, { uvU: 1.4, uvV: 1.6 });

    const hx = X(0.225, 0.88), hs = fem ? 0.88 : 1.0;
    B.tube(gSkin, [
      [[hx, 0.885, 0.005], 0.022 * hs, 0.029 * hs, O], [[hx, 0.855, 0.007], 0.020 * hs, 0.036 * hs, O],
      [[hx - s * 0.002, 0.822, 0.009], 0.018 * hs, 0.041 * hs, O], [[hx - s * 0.005, 0.798, 0.009], 0.013 * hs, 0.039 * hs, O]
    ], 14, { capBot: true });
    for (let q = 0; q < 4; q++) {
      const fz = 0.009 + (1.5 - q) * 0.0195 * hs, fl = [0.92, 1.02, 0.96, 0.76][q] * hs, fr = [0.0088, 0.0092, 0.0086, 0.0074][q] * hs;
      B.tube(gSkin, [
        [[hx - s * 0.004, 0.806, fz], fr, fr, O], [[hx - s * 0.007, 0.806 - 0.032 * fl, fz], fr * 0.96, fr * 0.96, O],
        [[hx - s * 0.015, 0.806 - 0.056 * fl, fz], fr * 0.86, fr * 0.86, O], [[hx - s * 0.026, 0.806 - 0.075 * fl, fz - 0.001], fr * 0.68, fr * 0.68, O]
      ], 8, { capBot: true, capTop: true });
    }
    B.tube(gSkin, [
      [[hx - s * 0.004, 0.858, 0.034 * hs], 0.012 * hs, 0.013 * hs, O], [[hx - s * 0.010, 0.832, 0.048 * hs], 0.011 * hs, 0.012 * hs, O],
      [[hx - s * 0.015, 0.806, 0.055 * hs], 0.0095 * hs, 0.010 * hs, O], [[hx - s * 0.018, 0.788, 0.057 * hs], 0.0072 * hs, 0.0078 * hs, O]
    ], 8, { capBot: true, capTop: true });
  }

  /* ---- D. SEAMLESS TAILORED LEGS, TROUSERS / SKIRT & BOOTS ---- */
  for (const s of [-1, 1]) {
    const t = s < 0 ? 7 : 10, k = t + 1, e = t + 2, o = s < 0 ? 14 : 15;
    const knW = y => { const q = sstep(0.58, 0.42, y); return q <= 0 ? one(t) : q >= 1 ? one(k) : [[t, 1 - q], [k, q]]; };
    const legW = y => y > 0.90 ? [[0, 0.55], [t, 0.45]] : y > 0.84 ? [[0, 0.22], [t, 0.78]] : knW(y);
    const fat = fem ? 1.02 : 1.0;
    const LEG = [
      [0.94, 0.076, 0.088, 0.112, -0.004], [0.87, 0.088, 0.092, 0.110, -0.002], [0.78, 0.094, 0.088, 0.100, 0],
      [0.68, 0.096, 0.080, 0.088, 0.003], [0.58, 0.097, 0.074, 0.080, 0.007], [0.50, 0.098, 0.070, 0.076, 0.008],
      [0.42, 0.098, 0.070, 0.078, -0.004], [0.34, 0.098, 0.068, 0.076, -0.008], [0.24, 0.098, 0.058, 0.064, -0.004],
      [0.16, 0.098, 0.054, 0.060, 0.000]
    ];
    const row = (r, m = 1) => [[s * r[1], r[0], r[4]], r[2] * m * fat, r[3] * m * fat, legW(r[0]), a => 1 + 0.018 * sin(a * 4 + r[0] * 18)];

    if (L.skirt) {
      const gStock = B.part("stocking", makeClothMaterial("linen", "#4a4042"));
      B.tube(gStock, LEG.filter(r => r[0] <= 0.60).map(r => row(r, 0.80)), 16);
    } else if (L.tall) {
      B.tube(gPant, [...LEG.filter(r => r[0] >= 0.38).map(r => row(r, 1.02)), [[s * 0.098, 0.34, -0.008], 0.064, 0.072, one(k)]], 18, { uvU: 1.6, uvV: 2.2 });
      B.tube(gBoot, [
        [[s * 0.098, 0.37, -0.008], 0.072, 0.081, one(k)], [[s * 0.098, 0.31, -0.008], 0.070, 0.078, one(k)],
        [[s * 0.098, 0.22, -0.004], 0.058, 0.066, one(k)], [[s * 0.098, 0.14, 0.000], 0.056, 0.064, [[k, 0.5], [e, 0.5]]],
        [[s * 0.098, 0.09, 0.002], 0.054, 0.062, one(e)]
      ], 18, { uvU: 1.5, uvV: 1.5 });
      if (L.wool) {
        const gWool = B.part("wool", makeClothMaterial("wool", L.wool));
        B.tube(gWool, [
          [[s * 0.098, 0.395, -0.008], 0.074, 0.083, one(k)], [[s * 0.098, 0.382, -0.008], 0.081, 0.090, one(k)],
          [[s * 0.098, 0.348, -0.008], 0.079, 0.088, one(k)], [[s * 0.098, 0.342, -0.008], 0.071, 0.080, one(k)]
        ], 18, { uvU: 2.0, uvV: 0.5 });
      }
    } else {
      B.tube(gPant, [...LEG.map(r => row(r, 1.02)), [[s * 0.098, 0.115, 0.004], 0.064, 0.072, [[k, 0.7], [e, 0.3]]]], 18, { uvU: 1.6, uvV: 2.8 });
    }

    const bx = s * 0.098, fs = fem ? 0.90 : 1.0;
    const toeW = z => { const q = sstep(TOE_Z - 0.025, TOE_Z + 0.025, z); return q <= 0 ? one(e) : q >= 1 ? one(o) : [[e, 1 - q], [o, q]]; };
    const Z = [
      [-0.076, 0.022, 0.048], [-0.066, 0.042, 0.082], [-0.040, 0.048, 0.102], [0.000, 0.050, 0.112],
      [0.045, 0.049, 0.104], [0.085, 0.052, 0.084], [0.115, 0.054, 0.072], [0.150, 0.050, 0.062],
      [0.178, 0.040, 0.050], [0.194, 0.022, 0.036], [0.200, 0.006, 0.026]
    ];
    const layBoot = (g, y0, grow) => B.grid(g, Z.length - 1, 16, (i, a) => {
      const [z, w, h] = Z[i], hh = (y0 === undefined ? h : y0) - (y0 === undefined ? 0.018 : 0), c = -cos(a), sx = sin(a);
      const y = y0 === undefined ? 0.018 + hh * pow(Math.max(0, 0.5 + 0.5 * c), 0.78) : Math.max(0, 0.5 + 0.5 * c) * y0;
      const inCurve = z > 0.05 ? -0.005 * sstep(0.05, 0.15, z) : 0;
      return [bx + s * inCurve - sx * (w * fs + grow), y, z * fs + (grow ? Math.sign(z - 0.06) * grow * sstep(0, 0.14, abs(z - 0.06)) : 0)];
    }, i => toeW(Z[i][0]), (i, a, vi, vj) => [vj * 1.4, vi * 1.4], { a0: 0, a1: TAU, back: true });
    layBoot(gBoot, undefined, 0);
    layBoot(gSole, 0.024, 0.005);
    const gLace = B.part("lace", new T.MeshStandardMaterial({ color: "#b69f78", roughness: 0.82 }));
    for (const [lz, ly] of [[0.046, 0.104], [0.068, 0.094], [0.090, 0.083]]) {
      B.addGeo(gLace, new T.BoxGeometry(0.044, 0.005, 0.008), bx, ly, lz * fs, e, 1, 1, 1, 0.35, 0, 0);
    }
  }

  if (L.skirt) {
    const gSkirt = B.part("skirt", makeClothMaterial("corduroy", L.skirt));
    const hangW = q => a => { const r = clamp(0.5 + sin(a) * 0.9, 0, 1), w = q * 0.8; return [[0, 1 - w], [7, w * (1 - r)], [10, w * r]]; };
    const SROWS = [
      [1.04, 0.148, 0.106, 0], [0.98, 0.175, 0.132, 0], [0.90, 0.198, 0.160, 0.08],
      [0.78, 0.218, 0.184, 0.35], [0.64, 0.236, 0.204, 0.68], [0.50, 0.252, 0.220, 0.90], [0.36, 0.264, 0.234, 1.0]
    ];
    B.tube(gSkirt, SROWS.map(([y, rx, rz, q]) => [[0, y, -0.006], rx, rz, hangW(q), a => 1 + 0.036 * q * sin(a * 11)]), 36, { uvU: 3, uvV: 2 });
    if (L.apron) {
      const gApron = B.part("apron", makeClothMaterial("linen", L.apron));
      B.grid(gApron, 5, 18, (i, a) => {
        const [y, rx, rz, q] = SROWS[i], fl = 1 + 0.025 * q * sin(a * 11);
        return [sin(a) * (rx + 0.011) * fl, y, -0.006 + cos(a) * (rz + 0.011) * fl];
      }, (i, a) => hangW(SROWS[i][3])(a), (i, a, vi, vj) => [vj * 1.4, vi * 1.5], { a0: -0.92, a1: 0.92 });
      B.tube(gApron, [1.025, 1.055].map(y => torsoRing(y, 0.012)), 28);
      B.grid(gApron, 6, 12, (i, a, vi) => torsoAt(lerp(1.04, 1.36, vi), lerp(-lerp(0.86, 0.44, vi), lerp(0.86, 0.44, vi), a), 0.014),
        (i, a, vi) => spineW(lerp(1.04, 1.36, vi)), (i, a, vi, vj) => [vj, vi], { a0: 0, a1: 1 });
    }
  }

  return B.compile();
}

/* ============================================================================
   6. CHARACTER INSTANTIATION & 18-BONE POSE ENGINE
   ============================================================================ */
const BUILT = new Map();

export function person(name, scale = 1) {
  const L = looks(name);
  if (!BUILT.has(name)) BUILT.set(name, buildCharacter(L));
  const { geo, mats } = BUILT.get(name);
  const root = new T.Group();
  const bones = BIND.map(q => { const b = new T.Bone(); b.position.set(q[0], q[1], q[2]); return b; });
  const skel = new T.Skeleton(bones);
  const mesh = new T.SkinnedMesh(geo, mats);
  root.add(...bones);
  for (const b of bones) b.updateMatrixWorld();
  skel.calculateInverses();
  mesh.bind(skel, new T.Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  root.add(mesh);
  const hScale = scale * (L.fem ? 0.94 : 1.0);
  root.scale.setScalar(hScale);
  root.userData = {
    bones, name, look: L, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0,
    size: hScale, step: 0, hands: [V(), V()], jaw: 0, ex: 0, ey: 0, say: 0, nap: 0
  };
  pose(root, stand(0, root));
  return root;
}

const P0 = [0, 0.91, 0, 0, 0, 0, 0.03, 0, 0, 0, -0.25, 0.88, 0.08, 0.25, 0.88, 0.08, -0.10, 0.09, 0, 0, 0.10, 0.09, 0, 0, 0.25];
const E = new T.Euler(), A = V(), Bv = V(), Cv = V(), Xv = V(), Yv = V(), Zv = V(), M4 = new T.Matrix4();
const QH = new T.Quaternion(), QC = new T.Quaternion(), QF = new T.Quaternion(), TB = V();

/* singularity-safe bone aiming: never flips 180 degrees when limb aligns with pole */
const aim = (bone, from, to, pole) => {
  bone.position.copy(from);
  Yv.copy(from).sub(to);
  if (Yv.lengthSq() < 1e-8) Yv.set(0, 1, 0); else Yv.normalize();
  Zv.copy(pole).addScaledVector(Yv, -pole.dot(Yv));
  if (Zv.lengthSq() < 1e-4) Zv.set(abs(Yv.z) < 0.8 ? 0 : 1, 0, abs(Yv.z) < 0.8 ? 1 : 0).addScaledVector(Yv, -Yv.dot(Zv));
  Zv.normalize();
  Xv.copy(Yv).cross(Zv);
  M4.makeBasis(Xv, Yv, Zv);
  bone.quaternion.setFromRotationMatrix(M4);
};

/* soft-IK two-bone solver: gently cushions near full extension so knees and elbows never snap or pop */
export function limb(b1, b2, from, to, l1, l2, pole, face = 1) {
  const d = Cv.copy(to).sub(from), maxL = l1 + l2, softStart = maxL * 0.94, raw = d.length();
  let l = raw < 0.05 ? 0.05 : raw;
  if (l > softStart) { const ex = (l - softStart) / (maxL * 0.06); l = softStart + maxL * 0.054 * (ex / (1 + ex)); }
  if (raw > 1e-6) d.multiplyScalar(1 / raw); else d.set(0, -1, 0);
  const a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = sqrt(Math.max(0, l1 * l1 - a * a));
  const k = A.copy(pole).addScaledVector(d, -pole.dot(d));
  if (k.lengthSq() < 1e-4) k.set(0, 0, face).addScaledVector(d, -d.z * face);
  k.normalize();
  const end = Bv.copy(from).addScaledVector(d, l), mid = from.clone().addScaledVector(d, a).addScaledVector(k, h);
  const pl = k.clone().multiplyScalar(face);
  aim(b1, from.clone(), mid, pl);
  aim(b2, mid, end.clone(), pl);
  return end.clone();
}

export function pose(o, p, k = 1, timeOverride = null) {
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones;
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * 1.15), kFoot = Math.max(kBody, u.live * u.live * 0.92);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : kBody);
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ"));
  b[0].position.set(q[0], q[1] + 0.015, q[2]);
  b[0].quaternion.copy(QH);
  const base = V(q[0], q[1] + 0.015, q[2]);
  const chest = V(0, 0.25, 0).applyQuaternion(QH).add(base);
  QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * 0.3, "YXZ"));
  b[1].position.copy(chest);
  b[1].quaternion.copy(QC);
  b[2].position.copy(V(0, HEAD_Y - 1.18, 0).applyQuaternion(QC).add(chest));
  b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * 0.45 + q[8], q[5] + q[7] * 0.6 + q[9], 0, "YXZ"));

  const now = timeOverride !== null ? timeOverride : (typeof performance === "undefined" ? 0 : performance.now() / 1000);
  const bl = (now + u.ph * 3.1) % (3.4 + u.ph * 0.3);
  const shut = u.nap ? 1 : (timeOverride !== null ? 0 : bl < 0.15 ? sin(bl / 0.15 * PI) : 0);
  const onHead = (i, x, y, z) => {
    b[i].position.set(x, y - HEAD_Y, z).applyQuaternion(b[2].quaternion).add(b[2].position);
    b[i].quaternion.copy(b[2].quaternion);
  };
  onHead(13, 0, EYE_Y, EYE_Z);
  b[13].quaternion.multiply(QH.setFromEuler(E.set(shut * 0.92, 0, 0)));

  const say = u.say || 0;
  const syl = say && Math.max(0, sin(now * 16 + u.ph) * 0.6 + sin(now * 11 + u.ph * 2) * 0.5);
  const open = u.nap ? 0.04 : say * (0.015 + 0.11 * syl);
  u.jaw += (open - u.jaw) * 0.45;
  onHead(16, JAW_P[0], JAW_P[1], JAW_P[2]);
  b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));

  const ex = u.lookX !== undefined ? u.lookX : 0;
  const ey = u.lookY !== undefined ? u.lookY : 0;
  onHead(17, 0, EYE_Y, EYE_Z);
  b[17].quaternion.multiply(QH.setFromEuler(E.set(-ey * 0.18, ex * 0.22, 0)));

  QH.copy(b[0].quaternion);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1;
    const sh = V(sg * 0.205, 0.255, 0).applyQuaternion(QC).add(chest);
    const to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]);
    /* anatomical overhead elbow pole so pole swings & carries never twist awkwardly */
    const raise = sstep(-0.22, 0.33, to.y - sh.y), reach = sstep(0.18, 0.53, to.z - sh.z);
    const pl = V(sg * (q[24] + 0.32 * raise + 0.18 * reach), lerp(-0.35, -1.05, raise), lerp(-1, -0.28, raise)).applyQuaternion(QC);
    u.hands[s].copy(limb(b[3 + s * 2], b[4 + s * 2], sh, to, UP_ARM, FORE, pl, -1));
    const hp = V(sg * 0.095, -0.015, 0).applyQuaternion(QH).add(base);
    const ft = V(q[16 + s * 4], q[17 + s * 4], q[18 + s * 4]);
    const kn = V(sg * (p.knees || 0.10), 0, 1).applyQuaternion(QH);
    const an = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, THIGH, SHIN, kn);
    const t = q[19 + s * 4], F = b[9 + s * 3], N = b[14 + s];
    const yaw = sg * 0.08 + q[5] * 0.5 * (1 - u.live);
    F.position.copy(an);
    F.quaternion.setFromEuler(E.set(t, yaw, 0, "YXZ"));
    TB.set(0, -0.065, TOE_Z).applyQuaternion(F.quaternion).add(an);
    const near = 1 - sstep(0.035, 0.135, TB.y - (p.grade || 0) * TB.z);
    const turn = t > 0 ? -Math.min(1.05, t) * (0.25 + 0.75 * near) : 0;
    N.position.copy(TB);
    N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
  }
}

export function stand(t, o, look = 1) {
  const p = P0.slice(), i = o.userData.ph, w = sin(t * 0.45 + i);
  p[0] = w * 0.018; p[1] = 0.91 + sin(t * 1.6 + i) * 0.004; p[4] = w * 0.015;
  p[6] = 0.03 + sin(t * 1.6 + i) * 0.008 + (o.userData.old ? 0.10 : 0);
  p[9] = look * 0.25 * sin(t * 0.35 + i); p[8] = 0.03 * sin(t * 0.5 + i);
  return p;
}

export function portraitPose(o, headYaw = 0, headPitch = 0, bodyYaw = 0, style = 0) {
  const p = P0.slice();
  p[0] = 0.022; p[1] = 0.908; p[4] = 0.028; p[5] = bodyYaw;
  p[6] = o.userData.old ? 0.07 : 0.02; p[7] = -bodyYaw * 0.35;
  p[8] = headPitch; p[9] = headYaw;
  if (style === 1) {
    p[10] = -0.22; p[11] = 0.96; p[12] = 0.12;
    p[13] = 0.24; p[14] = 0.89; p[15] = 0.10;
    p[24] = 0.45;
  } else if (style === 2) {
    p[10] = -0.06; p[11] = 0.96; p[12] = 0.21;
    p[13] = 0.06; p[14] = 0.96; p[15] = 0.21;
    p[24] = 0.42;
  } else {
    p[10] = -0.24; p[11] = 0.89; p[12] = 0.09;
    p[13] = 0.23; p[14] = 0.91; p[15] = 0.11;
    p[24] = 0.30;
  }
  p[16] = -0.10; p[17] = 0.09; p[18] = -0.04;
  p[20] = 0.12; p[21] = 0.09; p[22] = 0.06;
  return p;
}
