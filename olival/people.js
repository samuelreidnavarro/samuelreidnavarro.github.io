/* Olival: the people. Their shapes are the models of characters/, hung on this skeleton by mannequin.js; here are who is who and every movement. */
import * as T from "./three.full.js?v=450";
import * as F from "./mannequin.js?v=450";
const V = (x, y, z) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos, abs = Math.abs;

/* bones: 0 hips 1 chest 2 head, then upper arm, forearm (left 3 4, right 5 6), then thigh, shin, foot (left 7 8 9, right 10 11 12), 13 eyelids, 14 15 toes, 16 jaw, 17 20 eyes, 18 19 fingers, 21 22 hands, 23 24 finger ends, 25 26 brows, 27 28 corners of the mouth. userData.mood (-1 sad to 1 glad) moves the face.
   Every figure has its own measures: userData.rig, see measure() in mannequin.js. The palm closes around things at PALM, times userData.hs */
const TOE = .115, PALM = [.030, .066], JOINT = [.083, .124];

/* ---- who is who ---- */
const LOOKS = {}; for (const n of ["You", "Francisco Ribeiro without hat", "Francisco Ribeiro in bed", "Francisco Ribeiro", "Zeca", "Tó Garrafão", "Quim Bagaço", "Rafael Seixas", "Diogo Leal", "Bruno Pires", "Yuki", "Caleb", "Tane", "Finn", "Jonas", "Malte", "Bikram Thapa"]) LOOKS[n] = {};
for (const n of ["Avó Maria", "Tia Albertina", "Dona Teresa", "Sónia Prates", "Dona Amélia", "Adelaide Copinhos", "Mariana Cruz", "Catarina Vale", "Sofia Antunes", "Vera Falcão", "Oona", "Eilidh", "Lena", "Frieda"]) LOOKS[n] = { fem: 1 };
for (const n of ["Avô António", "Avó Maria", "Padre Anselmo", "Tia Albertina", "Senhor Albano", "Senhor Vasconcelos", "Dr. Henrique", "Zé da Adega", "Chico Tinto", "Adelaide Copinhos"]) LOOKS[n] = { ...LOOKS[n], old: 1 };
/** fem, old, kid: for the figure and for the voice. A name that is not in the lists says it by itself */
export function looks(name) {
  if (LOOKS[name]) return LOOKS[name]; let s = 0; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 9973; if (/^v\d/.test(name)) s = s * 7919 % 9973;
  const kid = /^kid/.test(name) ? 1 : 0; return { fem: /a$|e$|^(Inês|Carmo|Isabel)/.test(name.split(" ")[0]) || (/\d/.test(name) && s % 2) ? 1 : 0, kid, old: !kid && (s >> 3) % 6 === 3 ? 1 : 0 };
}

/* near you somebody has the whole model, a little away the one with half the polygons, far away the one with a sixth. One change per picture; the whole ones of the eight people seen last are kept */
const STEPS = [6.5, 24], eye = V(0, 0, 0), at = V(0, 0, 0), kept = []; let last = 0;
const keep = (o, u) => { for (const k of kept) k.who.delete(o); if (u.level) return; let k = kept.find(k => k.name === u.name && k.kid === u.kid); if (k) kept.splice(kept.indexOf(k), 1); else k = { name: u.name, kid: u.kid, who: new Set() }; k.who.add(o); kept.push(k); if (kept.length > 8) { const i = kept.findIndex(k => !k.who.size); if (i >= 0) { const k = kept.splice(i, 1)[0]; F.forget(k.name, { ...looks(k.name), kid: k.kid }, 0); } } };
const wear = (o, body, level) => { const u = o.userData; body.geometry = F.geometry(u.name, u.mien, level); u.level = level; keep(o, u); };
const choose = (o, body) => (r, scene, cam) => {
  if (!cam.isPerspectiveCamera) return; const u = o.userData; eye.setFromMatrixPosition(cam.matrixWorld); at.setFromMatrixPosition(o.matrixWorld).y += 1.2;
  const d = eye.distanceTo(at) / cam.projectionMatrix.elements[5] / (u.name === "You" ? 2 : 1), far = k => d > STEPS[k] * (u.level > k ? 1 : 1.15), want = far(1) ? 2 : u.crowd || far(0) ? 1 : 0; if (want === u.level) return;
  if (!F.ready(u.name, u.mien, want)) { const t = performance.now(); if (t - last < 60) return; last = t; } wear(o, body, want);
};
/* a picture that jumps somewhere (story.js): whoever is close there has the whole face from the first picture on, not one later. from: the camera, fov: how wide it looks */
export function fine(scene, from, fov) { eye.set(...from); const z = Math.tan(fov * Math.PI / 360); scene.traverseVisible(o => { const u = o.userData; const k = u.crowd ? 1 : 0; if (!u.body || !u.bones || !(u.level > k)) return; if (eye.distanceTo(at.copy(o.position).setY(o.position.y + 1.2)) * z < STEPS[0]) wear(o, u.body, k); }); }
/* the father's hat on its own, its brim at the height 0 */
export function strawHat() { const o = new T.Mesh(F.hat(), F.skin); o.castShadow = o.receiveShadow = true; return o; }
/* the bones where they are in the shape as it was sculpted */
const fit = (o, L) => { const u = o.userData, { R, B } = F.rig(u.name, L); u.mien = L; /* not `look`: main.js and walk.js keep there which way you looked before a tree, and set it to null. Then the next change of level failed in every picture and the game stood still after the film */ u.rig = R; u.hs = R.hs; u.sh = R.shX; u.kid = L.kid ? 1 : 0; u.sad = L.sad ? 1 : 0; u.head = L.kid && L.fem ? 1.22 : 1; u.bones[2].scale.setScalar(u.head); u.bones.forEach((_, i) => u.body.skeleton.boneInverses[i].copy(B[i])); };
export function person(name, small = 1, crowd = false) {
  const L = looks(name), o = new T.Group(), bones = Array.from({ length: 29 }, () => new T.Bone()), sk = new T.Skeleton(bones, bones.map(() => new T.Matrix4())), body = new T.SkinnedMesh(new T.BufferGeometry(), F.skin), level = crowd ? 1 : name === "You" || /Ribeiro/.test(name) ? 0 : 1;
  o.add(...bones); body.bind(sk, new T.Matrix4()); body.boundingSphere = new T.Sphere(V(0, 1.05, 0), 1.85); o.add(body); body.castShadow = body.receiveShadow = true; body.onAfterRender = choose(o, body);
  o.scale.setScalar(small); o.userData = { bones, body, props: {}, ph: Math.random() * 9, p: null, old: L.old ? 1 : 0, fem: L.fem ? 1 : 0, name, crowd, fist: .3, grip: 0, axis: V(0, 0, 1), size: small, step: 0, hands: [V(0, 0, 0), V(0, 0, 0)] }; o.userData.fat = name === "You" || /^Francisco Ribeiro/.test(name) ? 0 : Math.max(0, F.rolled(name, L).fat); fit(o, L); wear(o, body, level); pose(o, stand(0, o)); return o;
}
/* João grown up or as a child (w.kid), sad or not */
export function dress(o, w) {
  const L = LOOKS.You = { sad: w.sad || 0, kid: w.kid || 0, skin: 0, tall: 1 }; if (o) { fit(o, L); wear(o, o.userData.body, o.userData.level); }
}

/* a smooth line through a table of [y, a, b, ...]: the bodies of the animals */
export const along = (tab, y) => { const m = tab.length - 1; let i = 0; while (i < m - 1 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], o = tab[i - 1] || a, e = tab[i + 2] || b, h = b[0] - a[0], t = clamp((y - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t; return a.slice(1).map((v, k) => { k++; const s0 = (b[k] - o[k]) / (b[0] - o[0] || 1) * h, s1 = (e[k] - a[k]) / (e[0] - a[0] || 1) * h; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * s0 + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * s1; }); };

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
  const u = o.userData, q = u.p || (u.p = p.slice()), b = u.bones, G_ = u.rig, shX = G_.shX, foot = G_.ankle - ANK;
  u.live = (u.live || 0) + ((p.live ? 1 : 0) - (u.live || 0)) * Math.min(1, k * 1.6);
  const kBody = Math.min(1, k * lerp(1.15, 3.6, u.live * u.live)) /* while walking, hips and arms must not trail behind the feet */, kFoot = Math.max(kBody, u.live * u.live * .92);
  /* hands that hold a tool go with it at once: a hand that came later let go of the stick at every blow */ u.tight = p.tight ? Math.min(1, (u.tight || 0) + k * .35) : 0; const kHand = lerp(kBody, 1, u.tight ** 2);
  for (let i = 0; i < q.length; i++) q[i] += (p[i] - q[i]) * (i >= 16 && i <= 23 ? kFoot : i >= 10 && i <= 15 ? kHand : kBody);
  /* on a slope: how much the ground rises to the front (a walk has that in its own steps already) and to the side, and how far the hips go down for it */
  const up = smooth((q[1] - .55) / .2), gz = up * (1 - u.live) * (u.grade || 0), gx = up * (u.side || 0), low = Math.min(0, gx * q[16] + gz * q[18], gx * q[20] + gz * q[22]) * .85; u.low = low;
  QH.setFromEuler(E.set(q[3], q[5], q[4], "YXZ")); b[0].position.set(q[0], q[1] + .03 + low, q[2]); b[0].quaternion.copy(QH);
  const base = V(q[0], q[1] + .03 + low, q[2]), chest = V(0, G_.spine, 0).applyQuaternion(QH).add(base);
  QC.setFromEuler(E.set(q[3] + q[6], q[5] + q[7], q[4] * .28, "YXZ")); b[1].position.copy(chest); b[1].quaternion.copy(QC);
  b[2].position.copy(V(0, G_.neck, G_.neckZ).applyQuaternion(QC).add(chest));
  b[2].quaternion.setFromEuler(E.set((q[3] + q[6]) * .45 + q[8], q[5] + q[7] * .6 + q[9], 0, "YXZ"));
  const now = typeof performance === "undefined" ? 0 : performance.now() / 1000, per = 3.1 + u.ph * .3, bl = (now + u.ph * 3.1) % per;
  /* Natural blinks with occasional human double-blink */
  const shut = u.nap ? 1 : bl < .15 ? sin(bl / .15 * 3.1416) : (u.ph > 4.5 && bl > .24 && bl < .38) ? sin((bl - .24) / .14 * 3.1416) * .85 : 0;
  const on = (i, x, y, z) => { b[i].position.set(x, y, z).applyQuaternion(b[2].quaternion).multiplyScalar(b[2].scale.x).add(b[2].position); b[i].scale.copy(b[2].scale); b[i].quaternion.copy(b[2].quaternion); };
  const say = u.say || 0, syl = say && Math.max(0, sin(now * 17 + u.ph) * .6 + sin(now * 11.3 + u.ph * 2) * .55) * (sin(now * 2.1 + u.ph) > -.75 ? 1 : 0), open = u.nap ? .04 : say * (.016 + .095 * syl); u.jaw = (u.jaw || 0) + (open - (u.jaw || 0)) * .45; on(16, ...G_.JAW); b[16].quaternion.multiply(QH.setFromEuler(E.set(u.jaw, 0, 0)));
  { const want = u.nap ? 0 : u.sad ? -1 : u.mood === undefined ? .35 + .3 * sin(u.ph * 3) : clamp(u.mood, -1, 1), /* working with both hands: a face that looks at the work */ keen = say || u.nap || u.sad ? 0 : u.grip, m = u.feel = u.feel === undefined ? want : u.feel + (want * (1 - .7 * keen) - u.feel) * Math.min(1, k * .35), low = Math.max(0, -m), up = Math.max(0, m), fear = u.fear || 0;
    /* brows go up on the words that matter, and now and then by themselves */ const lift = u.nap ? -.001 : fear * .007 + (say ? .0025 + .005 * smooth(sin(now * 2.7 + u.ph) * 1.4) : .003 * smooth(sin(now * .37 + u.ph * 5) * 3 - 1.6)) - low * .001 - keen * .003, tilt = low * .3 + fear * .22 - keen * .13;
    for (const s of [-1, 1]) { const i = s < 0 ? 25 : 26, c = s < 0 ? 27 : 28; on(i, s * G_.BROW.x, G_.BROW.y + 1.6 * lift * (s < 0 && !say && !fear ? .5 : 1), G_.BROW.z); b[i].quaternion.multiply(QH.setFromEuler(E.set(0, 0, -s * tilt)));
      on(c, s * (G_.LIP.x + .0022 * up - .0015 * fear), G_.LIP.y - .0012 + .0036 * up - .0085 * low - .085 * .42 * sin(u.jaw), G_.LIP.z - .001 * up); b[c].quaternion.multiply(QH.setFromEuler(E.set(0, 0, s * (.12 * up - .75 * low)))); }
    on(13, 0, G_.EYE.y, G_.EYE.z); b[13].quaternion.multiply(QH.setFromEuler(E.set(Math.max(shut, low * .16 - fear * .1, 0) * .82, 0, 0))); }
  const g = Math.floor(now * .8 + u.ph), rest = say || g % 3 === 0 ? 0 : 1, ex = rest * sin(g * 7.3) * .2, ey = rest * sin(g * 4.1) * .09; u.ex = (u.ex || 0) + (ex - (u.ex || 0)) * .4; u.ey = (u.ey || 0) + (ey - (u.ey || 0)) * .4; for (const i of [17, 20]) { on(i, i < 18 ? -G_.EYE.x : G_.EYE.x, G_.EYE.y, G_.EYE.z); b[i].quaternion.multiply(QH.setFromEuler(E.set(-u.ey, u.ex, 0))); b[i].scale.z *= 1 - .16 * shut; }
  QH.copy(b[0].quaternion); u.grip += ((p.axis ? 1 : 0) - u.grip) * Math.min(1, k * 1.5); if (p.axis) u.axis.copy(p.axis).normalize(); u.fist += ((p.fist === undefined ? .3 : p.fist) - u.fist) * Math.min(1, k * 1.5);
  for (const s of [0, 1]) {
    const sg = s ? 1 : -1, sh = V(sg * shX, G_.shY, -.012).applyQuaternion(QC).add(chest), to = V(q[10 + s * 3], q[11 + s * 3], q[12 + s * 3]); if (!p.axis) to.y += low; if (!p.axis) { /* hands swing beside the body, a skirt or an apron, not through it */ const k = smooth((sh.y - .14 - to.y) / .2) * smooth((.26 - to.z) / .08), x = to.x * sg; if (x > .1 && x < G_.out) to.x = sg * lerp(x, G_.out + (x - .21) * .5, k); }
    /* whoever reaches further than the arm is long lifts the shoulder */ { const d = C.copy(to).sub(sh), l = d.length(), far = l - (G_.up + G_.fore) * .96; if (far > 0) sh.addScaledVector(d, Math.min(far, .085) / l); }
    const raise = smooth((to.y - sh.y + .22) / .55), reach = smooth((to.z - sh.z - .18) / .35);
    const pl = V(sg * (q[24] + .32 * raise + .18 * reach), lerp(-.35, -1.05, raise), lerp(-1, -.28, raise)).applyQuaternion(QC);
    const a1 = b[3 + s * 2], a2 = b[4 + s * 2], hand = b[21 + s], G = u.grip; let end = limb(a1, a2, sh, to, G_.up, G_.fore, pl, -1); u.hands[s].copy(end);
    if (G > .01) { /* the hand turns until the fingers can close around the thing, and the palm goes where it is held */ for (let n = 0; n < 2; n++) { clasp(hand, a2, u.axis, G); PV.set(-sg * PALM[0], -PALM[1], 0).multiplyScalar(u.hs).applyQuaternion(hand.quaternion); end = limb(a1, a2, sh, WV.copy(to).addScaledVector(PV, -G), G_.up, G_.fore, pl, -1); } clasp(hand, a2, u.axis, G); } else { const m = u.palm || (u.palm = [0, 0]); m[s] += ((p.palm ? p.palm[s] : 0) - m[s]) * Math.min(1, k * 1.2); hand.quaternion.copy(a2.quaternion); if (m[s]) hand.quaternion.multiply(QF.setFromEuler(E.set(0, sg * m[s], 0))); }
    hand.position.set(0, -G_.fore, 0).applyQuaternion(a2.quaternion).add(a2.position); /* the fingers of the models are a little bent by themselves, that is .3 */ const fi = b[18 + s], tips = b[23 + s];
    fi.position.set(0, -JOINT[0] * u.hs, 0).applyQuaternion(hand.quaternion).add(hand.position); fi.quaternion.copy(hand.quaternion).multiply(QF.setFromEuler(E.set(0, 0, -sg * (u.fist - .3) * 1.35)));
    tips.position.set(0, (JOINT[0] - JOINT[1]) * u.hs, 0).applyQuaternion(fi.quaternion).add(fi.position); tips.quaternion.copy(fi.quaternion).multiply(QF.setFromEuler(E.set(0, 0, -sg * (u.fist - .3) * 1.6)));
    const hp = V(sg * G_.hipX, -G_.drop, 0).applyQuaternion(QH).add(base), ft = V(q[16 + s * 4], q[17 + s * 4] + gx * q[16 + s * 4] + gz * q[18 + s * 4], q[18 + s * 4]), t = q[19 + s * 4] - Math.atan(gz), F = b[9 + s * 3], N = b[14 + s], yaw = sg * .080 + q[5] * .5 * (1 - u.live), kn = V(sg * (p.knees || .09), 0, 1).applyQuaternion(QH); F.quaternion.setFromEuler(E.set(t, yaw, Math.atan(gx), "YXZ")); ft.add(TB.set(0, foot, 0).applyQuaternion(F.quaternion)); const e = limb(b[7 + s * 3], b[8 + s * 3], hp, ft, G_.thigh, G_.shin, kn);
    F.position.copy(e); TB.copy(G_.toe); if (!s) TB.x = -TB.x; TB.applyQuaternion(F.quaternion).add(e); const near = 1 - smooth((TB.y - ((p.grade || 0) + gz) * TB.z - gx * TB.x - G_.toe.y - G_.ankle - .01) / .1), turn = t > 0 ? -Math.min(1.05, t) * (.25 + .75 * near) : 0; N.position.copy(TB); N.quaternion.copy(F.quaternion).multiply(QF.setFromEuler(E.set(turn, 0, 0)));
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
const shoulder = (p, sg, R) => { QH.setFromEuler(E.set(p[3], p[5], p[4], "YXZ")); QC.setFromEuler(E.set(p[3] + p[6], p[5] + p[7], p[4] * .28, "YXZ")); const c = V(0, R.spine, 0).applyQuaternion(QH); return V(sg * R.shX, R.shY, -.012).applyQuaternion(QC).add(c).add(V(p[0], p[1] + .03, p[2])); };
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
  for (const s of [0, 1]) { const sg = s ? 1 : -1, ph = s ? 0 : .5, c = W(1, ph + .03), d = W(1, ph + .075), al = lerp(-.03 + .36 * calm * c, lerp(-.30, -.46, fast) + lerp(.58, .82, fast) * c, run), el = lerp(.18 + .22 * calm * (.5 + .5 * d), lerp(1.42, 1.62, fast) + .34 * d, run), h = shoulder(p, sg, u.rig), a2 = al + el, i = 10 + s * 3;
    /* Natural biomechanical arm arc: forward swing curves gently inward toward sternum instead of rigid piston plane! */
    const crossIn = Math.max(0, c) * lerp(.022 * calm, .062, run);
    p[i] = h.x + sg * (lerp(.05, .06, run) - crossIn); p[i + 1] = h.y - u.rig.up * cos(al) - u.rig.fore * cos(a2); p[i + 2] = h.z + u.rig.up * sin(al) + u.rig.fore * sin(a2); }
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
/* a stick or a vibrator in both hands: the right hand at its end beside the belt, the left one higher up across the body, so that no arm goes through the belly. b where it is held, d which way it points; u and side as in brace(), still: standing */
/* the blaster and the ray gun: right hand on the back handle, left one on the front handle under the barrel, that shoulder forward. b: where the gun is, d: where it points */
export function shoot(p, b, d) { const l = Math.hypot(d.x, d.z) || 1, dn = [d.x * d.y / l, -l, d.z * d.y / l]; for (const [i, a] of [[10, -.02], [13, .34]]) { p[i] = b.x + d.x * a + dn[0] * .15; p[i + 1] = b.y + d.y * a + dn[1] * .15; p[i + 2] = b.z + d.z * a + dn[2] * .15; } p[8] = -.3 * Math.max(0, d.y); p[7] -= .5; p[9] += .3; p[24] = .22; p.tight = 1; p.fist = 1.1; p.axis = new T.Vector3(-dn[0], -dn[1], -dn[2]); return p; }
export function wield(p, b, d, u, side, still = true) { /* the flatter it lies the closer together the hands, or the left arm would not reach */ grip(p, b, d, Math.max(.2, .15 + .28 * d.y), .06); if (still) brace(p, d, u, side); else p[8] = -.2 * Math.max(0, d.y); p[7] -= .32; p[9] += .2; p[24] = .3; p.tight = 1; return p; }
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
  p[10] = spoken[0] * out; p[11] = spoken[1] - beat * .035 * smooth((spoken[1] - .95) * 12); p[12] = spoken[2]; p[13] = spoken[3] * out; p[14] = spoken[4] - beat * .035 * smooth((spoken[4] - .95) * 12); p[15] = spoken[5]; /* round a belly, not through it */ if (u.fat) { const f = .13 * u.fat; p[12] += f; p[15] += f; }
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
  /* the hands rest on the knees */ p[10] = -.15; p[13] = .15; p[11] = .665 + j + br * .3; p[14] = .665 + j + br * .3; p[12] = .27; p[15] = .25;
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
