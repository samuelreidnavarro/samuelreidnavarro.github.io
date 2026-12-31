/* Olival: the donkey, in the style of the people (Samuel, 31 December 2026: "the character model for the donkey needs to be in the same low polygon style as the humans"). Its shape is made by things/build/donkey.py;
   here are its joints and how it moves: knees that bend forwards, hocks that bend backwards, hoofs that stay where they stand. */
import * as T from "./three.full.js?v=425";
import { along, limb } from "./people.js?v=425";
import { fill, bottleRack, hookLevels } from "./models.js?v=425";
import { thing, file, merge } from "./things.js?v=425";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;

/* bones: 0 trunk, 1 neck, 2 head, 3 4 ears, 5 6 tail, then three for each leg (upper, lower, hoof): front left 7, front right 10, back left 13, back right 16; 19 the eyelids. These places must agree with warp() in donkey.py */
const NECK = [0, 1.2175, .6], POLL = [0, 1.7025, .985], HA = 2.42, HS = 1.14; /* the head hangs at the angle HA and is HS times as large as it was drawn */
const LEG = [[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([s, f]) => f ? { s, f, top: [s * .165, .9775, .5], foot: [s * .165, .1275, .5], l: [.4935, .3665], pole: 1 } : { s, f, top: [s * .175, .9175, -.5], foot: [s * .17, .1275, -.7], l: [.494, .38], pole: -1 });
/* along the head from the poll to the nose (s) and across it (j > 0: towards the jaw), in centimetres as drawn */
const cH = cos(HA), sH = sin(HA), fromHead = (x, s, j) => [x * HS, POLL[1] + (s * cH - j * sH) / 100 * HS, POLL[2] + (s * sH + j * cH) / 100 * HS], EYE = [10.2, 15.6, -5.2];
export const SKIN = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86 }); let ROPE = null;
/* where the two baskets hang, and how high the olives in them stand */
export const BASKET = [.62, .52, -.08], FILL = [.29, .55];
/* the reins: from the rings of the halter along the neck to the hands. hold(o, [left, right]) every frame, hands in the world; one hand is a lead rope */
const RN = 11, RL = V(0, 0, 0), RH = V(0, 0, 0), RP = V(0, 0, 0);
function reins(g, M) { const P = new Float32Array(RN * 9), N = new Float32Array(RN * 9), K = new Float32Array(RN * 9), I = []; for (let i = 0; i < RN * 3; i++) K.set([.2, .1, .055], i * 3); for (let i = 0; i < RN - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); } const q = new T.BufferGeometry(); q.setAttribute("position", new T.BufferAttribute(P, 3)); q.setAttribute("normal", new T.BufferAttribute(N, 3)); q.setAttribute("color", new T.BufferAttribute(K, 3)); q.setAttribute("uv", new T.BufferAttribute(new Float32Array(RN * 6), 2)); q.setIndex(I); const m = new T.Mesh(q, M); m.frustumCulled = false; m.castShadow = true; m.visible = false; g.add(m); return m; }
export function hold(o, hands) {
  const u = o.userData, l = u.reins, one = hands.length === 1; o.updateMatrixWorld(); u.held = 3; [-1, 1].forEach((s, i) => { const m = l[i], h = hands[one ? 0 : i]; if (one) { RH.copy(h); o.worldToLocal(RH); if (Math.sign(RH.x) !== s) { m.visible = false; return; } } else { RH.copy(h); o.worldToLocal(RH); } m.visible = true;
    RL.set(...fromHead(s * .103, 37.4, 1.4)).applyQuaternion(u.bones[2].quaternion).add(u.bones[2].position); const d = RL.distanceTo(RH), sag = one ? .1 + .12 * d : .05 + .03 * d, P = m.geometry.attributes.position, N = m.geometry.attributes.normal;
    for (let k = 0; k < RN; k++) { const t = k / (RN - 1), b = sin(t * Math.PI); RP.lerpVectors(RL, RH, t); RP.y -= sag * b; if (!one) RP.x += s * .075 * b; for (let j = 0; j < 3; j++) { const a = j * 2.0944, c = cos(a), e = sin(a); P.setXYZ(k * 3 + j, RP.x + c * .0075, RP.y + e * .0075, RP.z); N.setXYZ(k * 3 + j, c, e, 0); } } P.needsUpdate = N.needsUpdate = true; });
}
let hide = null; const still = id => { const m = new T.Mesh(thing(id), SKIN); m.castShadow = m.receiveShadow = true; hookLevels(m); return m; };
export function donkey() {
  const g = new T.Group(), bones = Array.from({ length: 20 }, () => new T.Bone()), sk = new T.Skeleton(bones), pack = new T.Group(); ROPE = ROPE || new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }); g.add(...bones, pack);
  const loads = [-1, 1].map(s => { const b = new T.Group(); b.position.set(s * BASKET[0], BASKET[1], BASKET[2]); b.add(still("basket")); const f = fill(...FILL); b.add(f); pack.add(b); return f; }); pack.add(still("straps"));
  /* 12 bottles look out of the baskets (6 left, 6 right) */
  const slots = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const a = i * 1.047 + .3, rr = .14; slots.push([s * BASKET[0] + cos(a) * rr, BASKET[1] + .39, BASKET[2] + sin(a) * rr, .84]); } const rack = bottleRack(slots, []); pack.add(rack.g);
  g.userData = { bones, pack, loads, bottles: rack, seat: null, donkey: 1, ph: 0, hoofs: 0, bob: 0 }; g.userData.reins = [reins(g, ROPE), reins(g, ROPE)]; trot(g, { rest: 1 }); g.updateMatrixWorld(true); sk.calculateInverses(); g.userData.sk = sk;
  hide = hide || thing("donkey", { skin: 1 }); const body = new T.SkinnedMesh(hide, SKIN); body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.1, .1), 2); body.castShadow = body.receiveShadow = true; hookLevels(body); g.add(body); return g;
}
/** the donkey as it stands now, with its baskets, as one shape without bones */
export function frozen(o) {
  const u = o.userData, f = file("donkey"), P = new Float32Array(f.P.length), M = u.bones.map((b, i) => { b.updateMatrix(); return new T.Matrix4().multiplyMatrices(b.matrix, u.sk.boneInverses[i]).elements; }), n = P.length / 3;
  for (let i = 0; i < n; i++) { const x = f.P[i * 3], y = f.P[i * 3 + 1], z = f.P[i * 3 + 2]; for (let k = 0; k < 4; k++) { const w = f.W[i * 4 + k] / 255; if (!w) continue; const e = M[f.J[i * 4 + k]]; P[i * 3] += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); P[i * 3 + 1] += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); P[i * 3 + 2] += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } }
  u.pack.updateMatrix(); const at = s => u.pack.matrix.clone().multiply(new T.Matrix4().makeTranslation(s * BASKET[0], BASKET[1], BASKET[2])); return merge([[thing("donkey", { P })], [thing("basket"), at(1)], [thing("basket"), at(-1)], [thing("straps"), u.pack.matrix]]);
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
  u.bob = y; QB.setFromEuler(E.set(pitch, 0, roll)); const C = [0, 1.1375, 0], place = p => from(p, C).applyQuaternion(QB).add(V(C[0], C[1] + y, C[2])); b[0].position.copy(place([0, 0, 0])); b[0].quaternion.copy(QB); u.pack.position.copy(b[0].position); u.pack.quaternion.copy(QB);
  /* neck and head answer each other, so that the eyes stay level */
  const nod = on * lerp(.055 * W(2, .2), .035 * W(2, .1), tr), look = q.rest ? 0 : (calm * (1 - eat) * .3 * smooth(sin(t * .31 + id * 3) * 1.5) - calm * (1 - eat) * .15 + (q.steer || 0) * .3), nx = q.rest ? 0 : nod + eat * (q.hay ? .62 : 1.62) - br * .32 - on * fast * -.12 + calm * (1 - eat) * .02 * sin(t * 1.4 + id), hx = q.rest ? 0 : -nod * .7 - eat * (q.hay ? -.1 : .5) - br * .55 + chew * .02 + br * sin(t * 14) * .06 - on * fast * .1;
  QN.setFromEuler(E.set(nx, look * .6, 0, "YXZ")).premultiply(QB); const N = place(NECK).clone(); b[1].position.copy(N).sub(A.set(...NECK).applyQuaternion(QN)); b[1].quaternion.copy(QN); const P = from(POLL, NECK).applyQuaternion(QN).add(N).clone(); QH.setFromEuler(E.set(hx, look * .7, 0, "YXZ")).premultiply(QN); b[2].position.copy(P).sub(A.set(...POLL).applyQuaternion(QH)); b[2].quaternion.copy(QH);
  const hang = (k, piv, e) => { const p = from(piv, POLL).applyQuaternion(QH).add(P); b[k].quaternion.copy(QH).multiply(Q.setFromEuler(e)); b[k].position.copy(p).sub(A.set(...piv).applyQuaternion(b[k].quaternion)); };
  for (const i of [0, 1]) { const s = i ? 1 : -1, tw = q.rest ? 0 : Math.pow(Math.max(0, sin(t * (1.7 + i * .6) + id * 4)), 14); hang(3 + i, [s * .073, POLL[1] + .07, POLL[2] - .05], E.set(q.rest ? 0 : -on * (.2 + .25 * fast) - br * .5 + tw * .35 + on * .05 * W(2, .3 + i * .1), -s * tw * .7, -s * (tw * .2 + on * .04))); }
  const bl = (t + id * 1.3) % 4.3, shut = q.rest ? 0 : bl < .2 ? sin(bl / .2 * 3.1416) : br * .6, ey = fromHead(0, EYE[1], EYE[2]); hang(19, [0, ey[1], ey[2]], E.set(0, 0, 0)); /* the lid slides down over the eye */ b[19].position.addScaledVector(A.set(0, sH, -cH).applyQuaternion(QH), -.052 * shut);
  /* tail: a swing, and a flick after a fly */
  const flick = q.rest ? 0 : on * .12 * W(1, .1) + calm * .5 * sin(t * 6) * Math.pow(Math.max(0, sin(t * .7 + id)), 6) + .05 * sin(t * 1.3), T1 = [0, 1.29, -.80], T2 = [0, .8775, -.985]; const R1 = QN.setFromEuler(E.set(q.rest ? 0 : on * (.1 + .3 * fast), 0, flick)).premultiply(QB), t1 = place(T1).clone(); b[5].position.copy(t1).sub(A.set(...T1).applyQuaternion(R1)); b[5].quaternion.copy(R1); const t2 = from(T2, T1).applyQuaternion(R1).add(t1).clone(); Q.setFromEuler(E.set(0, 0, flick * 1.4)); R1.multiply(Q); b[6].position.copy(t2).sub(A.set(...T2).applyQuaternion(R1)); b[6].quaternion.copy(R1);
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
