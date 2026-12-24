/* Olival: the donkey. One skinned body with real joints: knees that bend forwards, hocks that bend backwards, hoofs that stay where they stand. */
import * as T from "./three.full.js?v=164";
import { Body, along, limb } from "./people.js?v=164";
import { Pile, mesh, fill, bottleRack } from "./models.js?v=164";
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
  DMATS = [
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, normalMap: nCoat, normalScale: new T.Vector2(.55, .55) }),
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .03, metalness: 0, clearcoat: 1.0, clearcoatRoughness: .02, reflectivity: 1.0 }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, normalMap: nLea, normalScale: new T.Vector2(.45, .45) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, normalMap: nWool, normalScale: new T.Vector2(.75, .75) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .44, metalness: .04, normalMap: nLea, normalScale: new T.Vector2(.50, .50) }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .86 })
  ];
  return DMATS;
}

/* bones: 0 trunk, 1 neck, 2 head, 3 4 ears, 5 6 tail, then three for each leg (upper, lower, hoof): front left 7, front right 10, back left 13, back right 16; 19 the eyelids */
const NECK = [0, 1.36, .6], POLL = [0, 1.95, 1.06], HD = .6, HA = 2.42; /* the head is HD long and hangs at the angle HA */
const LEG = [[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([s, f]) => f ? { s, f, top: [s * .165, 1.12, .5], foot: [s * .165, .15, .5], l: [.55, .43], pole: 1 } : { s, f, top: [s * .175, 1.06, -.5], foot: [s * .17, .15, -.7], l: [.54, .445], pole: -1 });
const onHead = (s, a, r = 1, side = 1) => { const [w, h, q] = along(HEAD, s), c = [0, POLL[1] + cos(HA) * s, POLL[2] + sin(HA) * s]; return [c[0] + sin(a) * w * r * side, c[1] - sin(HA) * (cos(a) * h * r + q), c[2] + cos(HA) * (cos(a) * h * r + q)]; };
/* along the head: half width, half height, how far it sags towards the jaw */
const HEAD = [[-.05, .03, .04, .02], [-.03, .07, .085, .02], [.03, .1, .118, .02], [.1, .112, .142, .026], [.18, .11, .142, .026], [.26, .096, .12, .014], [.35, .079, .096, .004], [.43, .076, .084, 0], [.5, .084, .086, .002], [.56, .083, .082, .004], [.605, .064, .062, .006], [.63, .02, .02, .008]];
/* along the trunk from the rump to the chest: middle, half width, up, down */
const TRUNK = [[-.9, 1.33, .02, .03, .03], [-.88, 1.33, .11, .13, .13], [-.8, 1.32, .225, .25, .25], [-.66, 1.31, .295, .31, .29], [-.45, 1.3, .325, .315, .31], [-.18, 1.27, .345, .315, .345], [.12, 1.26, .345, .325, .345], [.36, 1.27, .322, .35, .325], [.54, 1.29, .28, .35, .33], [.68, 1.3, .225, .29, .3], [.79, 1.29, .15, .18, .2], [.84, 1.29, .03, .04, .04]];
const COAT = "#91877d", PALE = "#d8cebf", DARK = "#574d46", RED = "#a8432f";

function build() {
  const b = new Body(), one = i => [[i, 1]], mix = (i, j, k) => k <= 0 ? one(i) : k >= 1 ? one(j) : [[i, 1 - k], [j, k]]; b.line = .02;
  /* a pipe of rings that may lean forwards by the angle p */
  const pipe = (rows, n, paint, o = {}) => { const at = (i, a) => { const [c, w, h, p, , low] = rows[i], ch = cos(a) * (cos(a) > 0 && low ? low : h); return [c[0] + sin(a) * w, c[1] - sin(p) * ch, c[2] + cos(p) * ch]; }; return b.grid(rows.length - 1, n, at, (i, a) => typeof rows[i][4] === "function" ? rows[i][4](a) : rows[i][4], paint, o); };
  const H = Math.PI / 2, back = a => Math.abs(wrap(a - Math.PI));
  /* trunk: pale belly, a dark stripe down the back and over the shoulders */
  const Z = []; for (let z = -.9; z < .84; z += .058) Z.push(z); Z.push(.84); pipe(Z.map(z => { const [y, w, u, d] = along(TRUNK, z); return [[0, y, z], w, u, H, one(0), d]; }), 22, (i, a) => { const z = Z[i] + .03, q = back(a); return q < .15 || (Math.abs(z - .47) < .04 && q < 1.5) ? DARK : q > 2.35 && z < .55 ? PALE : COAT; });
  /* neck, with a stiff mane */
  const NP = Math.atan2(POLL[2] - NECK[2], POLL[1] - NECK[1]), nk = (t, w, h, k, d = 0) => [[0, lerp(NECK[1], POLL[1], t) + sin(NP) * d, lerp(NECK[2], POLL[2], t) - cos(NP) * d], w, h, lerp(NP + .25, NP, smooth(t * 2)), k];
  pipe([nk(-.22, .2, .29, one(0)), nk(-.05, .185, .27, mix(0, 1, .2)), nk(.12, .165, .235, mix(0, 1, .5)), nk(.3, .145, .2, mix(0, 1, .8)), nk(.5, .125, .17, one(1)), nk(.7, .112, .15, one(1)), nk(.86, .104, .138, mix(1, 2, .3)), nk(1, .092, .118, mix(1, 2, .75)), nk(1.06, .05, .07, one(2))], 16, (i, a) => i > 1 && back(a) > 2.5 ? PALE : COAT);
  const crest = [[-.02, .275, .5], [.12, .235, .5], [.3, .2, .8], [.5, .17, 1], [.7, .15, 1], [.88, .135, 1], [1.02, .11, 1], [1.12, .06, 1]]; pipe(crest.map(([t, h, k], i) => nk(t, i % 7 ? .026 : .01, i % 7 ? .062 : .03, i > 4 ? mix(1, 2, (i - 4) / 3) : mix(0, 1, k), h + .022)), 8, i => i % 2 ? "#463d37" : "#514740");
  /* head: pale muzzle and pale rings round the eyes */
  const S = [-.05, -.03, 0, .04, .08, .13, .18, .23, .29, .35, .4, .44, .48, .52, .56, .59, .612, .63]; b.grid(S.length - 1, 18, (i, a) => onHead(S[i], a), () => one(2), (i, a) => S[i] >= .4 ? "#e4dccf" : back(a) > 2.5 && S[i] > .06 ? PALE : COAT, { back: 0 });
  for (const s of [-1, 1]) {
    const e = onHead(.165, 2.04, .87, s);
    b.mat = D_COAT; b.ball(.044, PALE, e[0] - s * .002, e[1], e[2] - .002, 2, .52, .95, 1.04, 0, 0, 0, 10);
    b.mat = D_EYE; b.ball(.027, "#1e140e", e[0] + s * .008, e[1], e[2] + .004, 2, .62, .96, 1.02, 0, 0, 0, 12);
    b.ball(.0055, "#ffffff", e[0] + s * .023, e[1] + .009, e[2] + .010, 2, .55, 1, 1, 0, 0, 0, 6);
    b.mat = D_COAT; b.shape(new T.SphereGeometry(.032, 12, 4, 0, 6.2832, 0, 1.52), "#9c9186", e[0] + s * .007, e[1] + .001, e[2] + .003, 19, .72, 1, 1.04, 0, s * .32, 0);
    const n = onHead(.572, 2.0, .97, s); b.ball(.02, "#4a3d38", n[0], n[1], n[2], 2, .5, 1.1, .75, .5, 0, 0, 8);
    /* long ears, pale inside */
    const E0 = [[-.02, .02, .02], [.03, .034, .032], [.12, .054, .034], [.24, .06, .03], [.35, .046, .024], [.43, .024, .016], [.47, .004, .004]], ex = q => s * (.062 + q * .14); pipe(E0.map(([q, w, h]) => [[ex(q), POLL[1] + .075 + q, POLL[2] - .01 - q * .12], w, h, -.12, one(s < 0 ? 3 : 4)]), 12, (i, a) => i > 0 && i < 5 && Math.abs(wrap(a - s * .35)) < .9 ? "#dcc5b4" : i > 3 ? DARK : COAT);
  }
  b.mat = D_COAT; b.box(.09, .008, .01, "#7d6a60", ...onHead(.6, .55, 1.0), 2, .9, 0, 0);
  /* waxed red leather halter + gleaming brass cheek rings */
  b.mat = D_LEATHER;
  const strap = (s, w, k = 1.05) => b.grid(1, 18, (i, a) => onHead(s + i * w, a, k), () => one(2), () => RED); strap(.355, .035, 1.07); strap(.035, .03, 1.06); for (const s of [-1, 1]) b.grid(6, 2, (i, t) => onHead(lerp(.05, .37, i / 6), s * (1.5 + (s > 0 ? t : 1 - t) * .2), 1.07), () => one(2), () => RED, { a1: 1, back: s < 0 ? 1 : 0 });
  b.mat = D_BRASS;
  for (const s of [-1, 1]) { const hr = onHead(.37, s * 1.6, 1.09); b.shape(new T.TorusGeometry(.022, .005, 6, 12), "#d9b44a", hr[0], hr[1], hr[2], 2, .35, 1, 1, 0, 0, 0); }
  /* legs & polished dark hooves */
  LEG.forEach((L, i) => {
    const u = 7 + i * 3, l = u + 1, h = u + 2, x = L.s, R = L.f ? [[.15, .165, .5, .053, .058], [.2, .165, .5, .047, .052], [.32, .165, .5, .04, .046], [.44, .165, .505, .045, .05], [.53, .165, .515, .057, .062], [.59, .165, .515, .059, .066], [.67, .166, .508, .055, .066], [.8, .17, .5, .07, .092], [.93, .175, .49, .088, .125], [1.05, .175, .485, .1, .16], [1.18, .165, .48, .1, .18], [1.32, .15, .47, .08, .15], [1.42, .13, .46, .02, .04]]
      : [[.15, .17, -.7, .054, .058], [.2, .17, -.705, .048, .053], [.32, .17, -.72, .043, .05], [.45, .17, -.735, .05, .062], [.55, .17, -.745, .058, .078], [.62, .171, -.725, .057, .08], [.7, .174, -.685, .06, .09], [.8, .178, -.63, .08, .125], [.92, .18, -.57, .102, .175], [1.05, .18, -.53, .12, .215], [1.18, .175, -.52, .13, .24], [1.32, .16, -.52, .11, .22], [1.44, .14, -.52, .03, .08]];
    const jy = L.f ? .56 : .585, W = y => y < .19 ? mix(h, l, (y - .14) / .05) : y < jy + .07 ? mix(l, u, .5 + (y - jy) / .13) : y < 1.02 ? one(u) : mix(u, 0, (y - 1.02) / .3);
    b.mat = D_COAT; pipe(R.map(([y, px, z, w, d]) => [[x * px, y, z], w, d, 0, W(y)]), 12, (k, a) => k < 1 ? DARK : k < 7 && cos(a) * (L.f ? 1 : -1) < .2 && Math.abs(sin(a)) > .5 && sin(a) * x < 0 ? PALE : COAT);
    const hx = x * (L.f ? .165 : .17), z = L.foot[2];
    b.mat = D_HOOF; pipe([[[hx, 0, z + .055], .07, .082, 0, one(h)], [[hx, .012, z + .053], .071, .083, 0, one(h)], [[hx, .085, z + .026], .054, .06, 0, one(h)], [[hx, .1, z + .022], .049, .055, 0, one(h)]], 12, k => k < 2 ? "#2a221e" : "#443830");
    b.mat = D_COAT; pipe([[[hx, .095, z + .022], .050, .056, 0, one(h)], [[hx, .16, z], .048, .053, 0, mix(h, l, .5)]], 12, () => DARK);
  });
  /* tail */
  b.mat = D_COAT; pipe([[[0, .72, -1.02], .01, .01, .1, one(6)], [[0, .78, -1.02], .04, .036, .1, one(6)], [[0, .9, -1.015], .052, .045, .1, one(6)], [[0, 1.02, -1.005], .034, .032, .1, mix(6, 5, .5)], [[0, 1.2, -.98], .028, .028, .15, one(5)], [[0, 1.4, -.925], .034, .034, .35, one(5)], [[0, 1.5, -.84], .04, .04, .6, one(0)]], 9, i => i < 3 ? "#3b332e" : COAT);
  /* hand-woven Portuguese wool saddle blanket & leather girth */
  const over = (z0, z1, k, a0, a1, paint, m) => b.grid(m, 16, (i, t) => { const z = lerp(z0, z1, i / m), [y, w, u, d] = along(TRUNK, z), a = lerp(a0, a1, t), c = cos(a); return [sin(a) * (w + k), y - c * ((c > 0 ? d : u) + k), z]; }, () => one(0), paint, { a1: 1, uvU: 2.5, uvV: 2.5 });
  b.mat = D_BLANKET; over(-.55, .36, .03, 1.75, 4.53, (i, t) => i === 0 || i === 8 || t < .07 || t > .93 ? "#e2c27a" : i === 2 || i === 6 ? "#7f2f22" : RED, 9);
  b.mat = D_LEATHER; over(.06, .13, .012, 0, 6.28319, () => "#5e3f24", 1);
  return b.geo(false);
}
let shape = null;
export function donkey() {
  shape = shape || build(); const g = new T.Group(), bones = Array.from({ length: 20 }, () => new T.Bone()), sk = new T.Skeleton(bones), body = new T.SkinnedMesh(shape[0], donkeyMats()), pack = new T.Group(); g.add(...bones, pack);
  for (const s of [-1, 1]) pack.add(mesh(new Pile().box(.36, .05, .05, "#8a6638", s * .33, 1.63, .1).box(.36, .05, .05, "#8a6638", s * .33, 1.63, -.3), .02));
  const loads = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * .7, .92, -.1); const p = new Pile().cyl(.36, .27, .66, 14, "#c39a5a", 0, .33, 0).cyl(.4, .38, .07, 14, "#a67c40", 0, .68, 0).cyl(.33, .33, .02, 14, "#5a4326", 0, .715, 0); for (const y of [.14, .3, .46]) p.cyl(.29 + y * .14, .285 + y * .14, .035, 14, "#a9803f", 0, y, 0); b.add(mesh(p, .022)); const f = fill(.34, .7); b.add(f); pack.add(b); return f; });
  /* 12 exact olive oil bottles peeking out of both wicker panniers (6 left, 6 right) */
  const slots = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = i * 1.047 + .3, rr = .16; slots.push([s * .7 + cos(a) * rr, 1.36, -.1 + sin(a) * rr, .84]); } const rack = bottleRack(slots, []); pack.add(rack.g);
  g.userData = { bones, pack, loads, bottles: rack, seat: null, donkey: 1, ph: 0, hoofs: 0, bob: 0 }; trot(g, { rest: 1 }); g.updateMatrixWorld(true); sk.calculateInverses(); body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.1, .1), 2); g.add(body); body.castShadow = body.receiveShadow = true; return g;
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
  const f0 = u.ph; u.ph += (q.go || 0) / L; const beats = tr > .5 ? 2 : 4; if (Math.floor(f0 * beats) !== Math.floor(u.ph * beats)) u.hoofs++; const f = u.ph % 1, fast = clamp((v - 3) / 6, 0, 1), W = (n, k) => cos(6.28319 * n * (f - k));
  /* idle: it breathes, shifts its weight, looks round and now and then puts its head down to graze */
  const br = q.bray || 0, calm = 1 - on, eat = u.eat = (u.eat || 0) + ((!br && calm > .8 && !q.rest && sin(t * .17 + id * 2.1) > .35 ? 1 : 0) - (u.eat || 0)) * Math.min(1, (q.dt || 0) * 1.6), chew = eat * sin(t * 5.5);
  const bob = on * lerp(.012 * W(2, .1), (.03 + .035 * fast) * W(2, .42), tr) + calm * .005 * sin(t * 1.5), pitch = on * lerp(.012 * W(2, .35), .018 * W(2, .2) - .03 * fast, tr), roll = on * lerp(.03, .012, tr) * W(1, .3) + calm * .015 * sin(t * .4 + id), y = q.rest ? 0 : bob - on * tr * .03;
  u.bob = y; QB.setFromEuler(E.set(pitch, 0, roll)); const C = [0, 1.28, 0], place = p => from(p, C).applyQuaternion(QB).add(V(C[0], C[1] + y, C[2])); b[0].position.copy(place([0, 0, 0])); b[0].quaternion.copy(QB); u.pack.position.copy(b[0].position); u.pack.quaternion.copy(QB);
  /* neck and head answer each other, so that the eyes stay level */
  const nod = on * lerp(.055 * W(2, .2), .035 * W(2, .1), tr), look = q.rest ? 0 : (calm * (1 - eat) * .3 * smooth(sin(t * .31 + id * 3) * 1.5) - calm * (1 - eat) * .15 + (q.steer || 0) * .3), nx = q.rest ? 0 : nod + eat * (q.hay ? .62 : 1.62) - br * .32 - on * fast * -.12 + calm * (1 - eat) * .02 * sin(t * 1.4 + id), hx = q.rest ? 0 : -nod * .7 - eat * (q.hay ? -.1 : .5) - br * .55 + chew * .02 + br * sin(t * 14) * .06 - on * fast * .1;
  QN.setFromEuler(E.set(nx, look * .6, 0, "YXZ")).premultiply(QB); const N = place(NECK).clone(); b[1].position.copy(N).sub(A.set(...NECK).applyQuaternion(QN)); b[1].quaternion.copy(QN); const P = from(POLL, NECK).applyQuaternion(QN).add(N).clone(); QH.setFromEuler(E.set(hx, look * .7, 0, "YXZ")).premultiply(QN); b[2].position.copy(P).sub(A.set(...POLL).applyQuaternion(QH)); b[2].quaternion.copy(QH);
  const hang = (k, piv, e) => { const p = from(piv, POLL).applyQuaternion(QH).add(P); b[k].quaternion.copy(QH).multiply(Q.setFromEuler(e)); b[k].position.copy(p).sub(A.set(...piv).applyQuaternion(b[k].quaternion)); };
  for (const i of [0, 1]) { const s = i ? 1 : -1, tw = q.rest ? 0 : Math.pow(Math.max(0, sin(t * (1.7 + i * .6) + id * 4)), 14); hang(3 + i, [s * .062, POLL[1] + .075, POLL[2] - .01], E.set(q.rest ? 0 : -on * (.2 + .25 * fast) - br * .5 + tw * .35 + on * .05 * W(2, .3 + i * .1), -s * tw * .7, -s * (tw * .2 + on * .04))); }
  const bl = (t + id * 1.3) % 4.3, shut = q.rest ? 0 : bl < .2 ? sin(bl / .2 * 3.1416) : br * .6, ey = onHead(.165, 2.08, .93); hang(19, [0, ey[1], ey[2]], E.set(shut * .9, 0, 0));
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
