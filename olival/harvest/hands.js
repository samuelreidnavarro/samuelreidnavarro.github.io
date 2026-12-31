// your own hands in first person, in the style of the people: closed round a stick or the hem of the net, or half open like a bowl. Shapes: things/build/hands.py, handed in by units.js (given). The forearm turns at the wrist, the shirt is rolled up to the elbow
import * as T from "./three.js?v=3";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
/* where the arm turns (hands.py has the same numbers) */ const AT = [-.057, 0, -.100];
/** where the shapes come from: name ("fist", "cup") -> geometry */
let from = null; export const given = f => { from = f; };
/* the wrist bends in the picture chip: everything behind it turns by uQ */
const bend = (m, q) => { m.onBeforeCompile = s => { s.uniforms.uQ = { value: q }; s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
uniform vec4 uQ; vec4 qBend(float z){ return normalize(mix(vec4(0.,0.,0.,1.),uQ,smoothstep(.030,-.045,z-(${AT[2].toFixed(3)})))); } vec3 qTurn(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }`).replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal=qTurn(qBend(position.z),objectNormal);").replace("#include <begin_vertex>", `#include <begin_vertex>
{ vec3 a=vec3(${AT.map(v => v.toFixed(3)).join()}); transformed=a+qTurn(qBend(position.z),position-a); }`); }; m.customProgramCacheKey = () => "hand"; return m; };
const X = V(), Y = V(), Z = V(), m4 = new T.Matrix4(), AHEAD = V(0, 0, -1), none = new T.Quaternion();
export class Hands {
  constructor(scene, size = 1) { this.size = size; this.both = [1, -1].map(side => { const g = new T.Group(), Q = new T.Vector4(0, 0, 0, 1), m = bend(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), Q), [fist, cup] = ["fist", "cup"].map(k => { const o = new T.Mesh(from ? from(k) : new T.BufferGeometry(), m); o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }); g.visible = false; scene.add(g); return { g, fist, cup, Q, side, turn: new T.Quaternion(), mats: [m] }; }); }
  hide() { for (const q of this.both) q.g.visible = false; }
  fade(k) { for (const q of this.both) for (const m of q.mats) { m.transparent = k < 1; m.opacity = k; } }
  /* i: 0 the right one, 1 the left one. at: the middle of what it holds, along: its direction (towards the thumb), elbow: where the arm comes from */
  put(i, at, along, elbow, open = false, way = null) { /* way: where the knuckles point; without it, away from the elbow */
    const q = this.both[i], g = q.g; q.fist.visible = !open; q.cup.visible = open; g.visible = true; Y.copy(along).normalize(); if (way) Z.copy(way); else Z.copy(at).sub(elbow); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); m4.makeBasis(X, Y, Z); g.position.copy(at); g.quaternion.setFromRotationMatrix(m4); /* the left one is the right one in a mirror */ g.scale.set(q.side * this.size, this.size, this.size);
    X.copy(elbow).sub(at).applyQuaternion(q.turn.copy(g.quaternion).invert()); X.x *= q.side; X.divideScalar(this.size); X.x -= AT[0]; X.z -= AT[2]; q.turn.setFromUnitVectors(AHEAD, X.normalize()); const a = 2 * Math.acos(Math.min(1, Math.abs(q.turn.w))); if (a > 1.1) q.turn.slerp(none, 1 - 1.1 / a); q.Q.copy(q.turn);
  }
}
