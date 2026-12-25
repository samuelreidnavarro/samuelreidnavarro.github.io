// your own hands in first person, clear round shapes without visible polygons (Samuel, 25 Dec), closed round a stick or the hem of the net, or half open like a bowl. The forearm turns at the wrist, the shirt is rolled up to the elbow
import * as T from "./three.js?v=3"; import { mix } from "./util.js?h=100";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
/* a rounded limb: slices one behind the other, bent softly from one to the next, with a round end at both sides. slices: [middle, wide, thick (both directions), half the width, half the thickness], round: how square a slice is (2 is a circle), n: corners around */
function loft(P, C, I, slices, round, n, t) {
  const line = new T.CatmullRomCurve3(slices.map(q => q[0]), false, "centripetal"), N = slices.length - 1, S = [], soft = x => x * x * (3 - 2 * x), at = k => { const i = Math.min(N - 1, Math.floor(k)), f = k - i, [, u, v, a, b] = slices[i], [, U, W, A, B] = slices[i + 1], g = soft(f); return [line.getPoint(k / N), u.clone().lerp(U, f).normalize(), v.clone().lerp(W, f).normalize(), a + (A - a) * g, b + (B - b) * g]; };
  for (let k = 0; k <= N * 4; k++) S.push(at(k / 4)); const end = (q, from) => { const d = q[0].clone().sub(from[0]).normalize(), h = Math.min(q[3], q[4]) * .85; return [.45, .8, 1].map((x, i) => { const r = [.88, .58, .02][i]; return [q[0].clone().addScaledVector(d, h * x), q[1], q[2], q[3] * r, q[4] * r]; }); };
  const R = [...end(S[0], S[1]).reverse(), ...S, ...end(S[S.length - 1], S[S.length - 2])], o = P.length / 3, p = V(), pw = x => Math.sign(x) * Math.pow(Math.abs(x), 2 / round);
  for (const [m, u, v, a, b] of R) for (let j = 0; j < n; j++) { const w = j / n * Math.PI * 2; p.copy(m).addScaledVector(u, pw(Math.cos(w)) * a).addScaledVector(v, pw(Math.sin(w)) * b); P.push(p.x, p.y, p.z); C.push(...t); }
  /* which way round is outside */ const [, u, v] = S[0], flip = u.clone().cross(v).dot(V().subVectors(S[1][0], S[0][0])) > 0;
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const a = o + i * n + j, b = o + i * n + (j + 1) % n, c = a + n, d = b + n; flip ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
}
const shape_ = (P, C, I) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
/* where the arm turns, and how long it is */ const AT = [-.057, 0, -.100], LONG = .27;
/* the right hand and its forearm, stretched out. The stick runs through the middle along y (thumb up), the knuckles are at -x, the arm leaves towards -z */
function handShape(cup) {
  const P = [], C = [], I = [], up = V(0, 1, 0), ring = (deg, r, y) => V(Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r), skin = k => [.60 * k, .335 * k, .205 * k];
  /* across the way from slice to slice, away from the palm */ const out = (a, b, from) => { const d = b.clone().sub(a).normalize(), v = up.clone().cross(d).normalize(); if (from && v.dot(from) < 0) v.negate(); return v; };
  [[.0345, 1, 0], [.0115, 1.06, 3], [-.0115, 1, 0], [-.0335, .86, -8]].forEach(([y, s, a], f) => {
    const k0 = ring(152 + a, .037, y * 1.04), on = (o, deg, l, dy) => o.clone().add(V(Math.sin(deg * Math.PI / 180) * l, dy, Math.cos(deg * Math.PI / 180) * l)), o1 = on(k0, 20 + f * 5, .043 * s, 0), o2 = on(o1, 44 + f * 5, .028 * s, -y * .03), o3 = on(o2, 62 + f * 5, .022 * s, -y * .03);
    const q = cup ? [k0, o1, o2, o3] : [k0, ring(84 + a, .0385, y), ring(14 + a, .0320, y * .98), ring(-58 + a, .0265, y * .95)], w = [.0112, .0108, .0100, .0086], b = [.0115, .0105, .0095, .0080];
    loft(P, C, I, q.map((p, i) => { const l = q[Math.max(0, i - 1)], n = q[Math.min(3, i + 1)], v = out(l, n, cup ? V(-1, 0, .4) : p.clone().setY(0)); return [p, up, v, w[i] * s, b[i] * s]; }), 2.5, 12, skin(f % 2 ? .985 : 1.015)); });
  /* the back of the hand, from the wrist to the knuckles */
  { const W = V(-.056, 0, -.112), M = V(-.050, .002, -.040), K = ring(148, .0395, .001), v = V(-1, 0, .25).normalize(); loft(P, C, I, [[W, up, v, .0170, .0130], [M, up, v, .0390, .0180], [K, up, out(M, K, V(-1, 0, 0)), .0455, .0125]], 2.7, 16, skin(1)); }
  /* the thumb */
  { const q = [V(-.044, .020, -.064), V(-.020, .046, -.040), cup ? V(.002, .060, -.013) : V(.012, .056, -.0285), cup ? V(.018, .058, .016) : V(.029, .050, -.0045)], w = [.016, .0135, .0112, .0085]; loft(P, C, I, q.map((p, i) => { const d = q[Math.min(3, i + 1)].clone().sub(q[Math.max(0, i - 1)]).normalize(), v = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), u = d.clone().cross(v); return [p, u, v, w[i], w[i] * .92]; }), 2.4, 12, skin(1)); }
  const A = [], D = [], J = [], x = V(1, 0, 0); loft(A, D, J, [[-.074, .0235, .0165], [-.112, .0230, .0190], [-.200, .0290, .0255], [AT[2] - LONG, .042, .038]].map(([z, a, b], i) => [V(AT[0] + (i === 3 ? .004 : 0), 0, z), up, x, a, b]), 2, 16, skin(1)); return [shape_(P, C, I), shape_(A, D, J)];
}
/* the rolled up sleeve: a thick roll and the shirt behind it */
function sleeveShape() { const pr = [[.044, .012], [.057, .004], [.058, -.032], [.053, -.037], [.061, -.11], [.070, -.32], [.086, -.95]], g = new T.LatheGeometry(pr.map(q => new T.Vector2(q[0], q[1])), 20); g.rotateX(Math.PI / 2).translate(AT[0], 0, AT[2] - LONG * .72); return g; }
const PLAIN = new T.Color(.30, .045, .024), plaid = () => { const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"); x.fillStyle = "#7a2a1e"; x.fillRect(0, 0, S, S); for (const [a, w, k] of [[24, 46, "rgba(22,17,22,.66)"], [152, 46, "rgba(22,17,22,.66)"], [104, 7, "rgba(214,184,140,.34)"], [232, 7, "rgba(214,184,140,.34)"]]) { x.fillStyle = k; x.fillRect(a, 0, w, S); x.fillRect(0, a, S, w); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 8); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
/* the wrist bends in the picture chip: everything behind it turns by uQ. Nothing else: plain colours */
const bend = (m, q, skin) => { m.onBeforeCompile = s => { s.uniforms.uQ = { value: q }; s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
varying vec3 vO; uniform vec4 uQ; vec4 qBend(float z){ return normalize(mix(vec4(0.,0.,0.,1.),uQ,smoothstep(.030,-.045,z-(${AT[2].toFixed(3)})))); } vec3 qTurn(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal=qTurn(qBend(position.z),objectNormal);").replace("#include <begin_vertex>", `#include <begin_vertex>
vO=position; { vec3 a=vec3(${AT.map(v => v.toFixed(3)).join()}); transformed=a+qTurn(qBend(position.z),position-a); }`); }; m.customProgramCacheKey = () => skin ? "hand" : "sleeve"; return m; };
let made = null; const shapes = () => { if (!made) { const [fist, arm] = handShape(false); made = { skin: [fist, arm], cup: handShape(true)[0], sleeve: sleeveShape(), map: plaid() }; } return made; };
/* whose hands they are: shades of the skin and the shirt, 1 is João's; chequered or plain. people.js knows, see wearing there */ export const worn = { skin: [1, 1, 1], shirt: [1, 1, 1], plaid: 1, n: 0 };
const X = V(), Y = V(), Z = V(), m4 = new T.Matrix4(), AHEAD = V(0, 0, -1), none = new T.Quaternion();
export class Hands {
  constructor(scene, size = 1) { this.size = size; const s = shapes(); this.both = [1, -1].map(side => { const g = new T.Group(), Q = new T.Vector4(0, 0, 0, 1), skin = bend(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), Q, true), cloth = bend(new T.MeshStandardMaterial({ map: s.map, roughness: 1, side: T.DoubleSide }), Q, false); const [fist, , , cup] = [[s.skin[0], skin], [s.skin[1], skin], [s.sleeve, cloth], [s.cup, skin]].map(([q, m]) => { const o = new T.Mesh(q, m); o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }); g.visible = false; scene.add(g); return { g, fist, cup, Q, side, turn: new T.Quaternion(), mats: [skin, cloth] }; }); }
  hide() { for (const q of this.both) q.g.visible = false; }
  fade(k) { for (const q of this.both) for (const m of q.mats) { m.transparent = k < 1; m.opacity = k; } }
  /* i: 0 the right one, 1 the left one. at: the middle of what it holds, along: its direction (towards the thumb), elbow: where the arm comes from */
  put(i, at, along, elbow, open = false) {
    if (this.n !== worn.n) { this.n = worn.n; for (const { mats: [s, c] } of this.both) { s.color.setRGB(...worn.skin); c.color.setRGB(...worn.shirt); const m = worn.plaid ? shapes().map : null; if (c.map !== m) { c.map = m; c.needsUpdate = true; } if (!m) c.color.multiply(PLAIN); } }
    const q = this.both[i], g = q.g; q.fist.visible = !open; q.cup.visible = open; g.visible = true; Y.copy(along).normalize(); Z.copy(at).sub(elbow); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); m4.makeBasis(X, Y, Z); g.position.copy(at); g.quaternion.setFromRotationMatrix(m4); /* the left one is the right one in a mirror */ g.scale.set(q.side * this.size, this.size, this.size);
    X.copy(elbow).sub(at).applyQuaternion(q.turn.copy(g.quaternion).invert()); X.x *= q.side; X.divideScalar(this.size); X.x -= AT[0]; X.z -= AT[2]; q.turn.setFromUnitVectors(AHEAD, X.normalize()); const a = 2 * Math.acos(Math.min(1, Math.abs(q.turn.w))); if (a > 1.1) q.turn.slerp(none, 1 - 1.1 / a); q.Q.copy(q.turn);
  }
}
