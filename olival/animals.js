/* Olival: the small animals of the farm: hens in the yard, a cat that sleeps in the sun, swallows. Shapes: things/build/beasts.py, in centimetres.
   The dog left the game on 25 December 2026 (Samuel: "really very unnecessary"); it is in the history of this file before v420. */
import * as T from "./three.full.js?v=450";
import { thing } from "./things.js?v=450"; import { hookLevels } from "./models.js?v=450";
const V = (x, y, z) => new T.Vector3(x, y, z), { sin, cos, abs, max, min, hypot, atan2, PI } = Math, clamp = (x, a, b) => max(a, min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = a => atan2(sin(a), cos(a)), C3 = h => new T.Color(h);
const hash = (x, y, z) => { const n = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const MAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
const E = new T.Euler(), Q = new T.Quaternion(), QB = new T.Quaternion(), QN = new T.Quaternion(), A = V(0, 0, 0);

/* ---- hens ---- */
function henMat() { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float peck;\nvec3 bow(vec3 v, float k) { float c = cos(k), s = sin(k); return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nfloat nk = peck * smoothstep(.19, .33, position.y) * smoothstep(0., .05, position.z);\nobjectNormal = bow(objectNormal, nk);").replace("#include <begin_vertex>", "vec3 transformed = bow(position - vec3(0., .235, .055), nk) + vec3(0., .235, .055);"); }; m.customProgramCacheKey = () => "hen"; return m; }
const TINT = [[1, 1, 1], [.5, .42, .42], [1.05, 1.02, .95], [1.5, 1.75, 2.1], [.8, .78, .75], [1.1, .95, .8]];
class Hens {
  constructor(scene, n, home, ground, clear) {
    this.home = home; this.ground = ground; this.clear = clear; this.l = Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = .6 + .5 * i; return { x: home[0] + cos(a) * r, z: home[1] + sin(a) * r, a: a * 1.7, w: i * .7, to: null, p: 0, v: 0, ph: i, i }; });
    const g = thing("hen"), l = thing("henleg"); this.peck = new T.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute("peck", this.peck);
    this.body = new T.InstancedMesh(g, henMat(), n); this.leg = new T.InstancedMesh(l, MAT, n * 2); for (const m of [this.body, this.leg]) { m.castShadow = m.receiveShadow = true; m.boundingSphere = new T.Sphere(V(home[0], ground(...home), home[1]), 12); hookLevels(m); scene.add(m); } this.l.forEach((h, i) => this.body.setColorAt(i, new T.Color(...TINT[i % TINT.length])));
  }
  show(on) { this.body.visible = this.leg.visible = on; }
  tick(dt, t, scare) {
    const M4 = Hens.m, P = Hens.p, S = Hens.s; for (const h of this.l) {
      let run = 0; for (const p of scare) { const d = hypot(h.x - p.x, h.z - p.z); if (d < 1.5 && d > .01) { run = 1; const a = atan2(h.x - p.x, h.z - p.z) + (h.i % 2 ? .5 : -.5); h.to = this.spot(h.x + sin(a) * 2.6, h.z + cos(a) * 2.6); h.w = 1.2; h.fast = 1; } }
      if (!h.to && (h.w -= dt) < 0) { const a = hash(h.i, Math.floor(t), 3) * 6.28, r = 1 + hash(h.i, Math.floor(t), 7) * 2.6; const far = hypot(h.x - this.home[0], h.z - this.home[1]) > 5; h.to = far ? this.spot(...this.home) : this.spot(h.x + sin(a) * r, h.z + cos(a) * r); h.fast = 0; h.w = 2.5 + hash(h.i, Math.floor(t), 9) * 5; }
      let v = 0; if (h.to) { const dx = h.to[0] - h.x, dz = h.to[1] - h.z, d = hypot(dx, dz); if (d < .12) h.to = null; else { const turn = wrap(atan2(dx, dz) - h.a); h.a += clamp(turn, -dt * (h.fast ? 12 : 4), dt * (h.fast ? 12 : 4)); v = (h.fast ? 2.1 : .42) * (abs(turn) > 1 ? .25 : 1); const [x, z] = this.clear(h.x + sin(h.a) * v * dt, h.z + cos(h.a) * v * dt); if (hypot(x - h.x, z - h.z) < v * dt * .4 && abs(turn) < .5) h.to = null; h.x = x; h.z = z; } } void run;
      h.v += (v - h.v) * min(1, dt * 10); const g = h.v > .06, L = h.fast ? .34 : .17; h.ph += h.v * dt / L; h.up = (h.up || 0) + ((g ? 0 : 1) - (h.up || 0)) * min(1, dt * 5);
      /* standing it picks a few times, looks up, and picks again; walking the head goes forward in jerks */
      const c = (t * .9 + h.i * 1.7) % 4.4, dip = c < 2.4 ? ss(0, .3, c) * ss(2.4, 2.1, c) * (.82 + .18 * sin(t * 13 + h.i)) : 0, pk = h.up * dip * 1.75 + (1 - h.up) * .2 * sin(h.ph * 12.566); this.peck.setX(h.i, pk + (h.fast ? .3 * (1 - h.up) : 0));
      const y = this.ground(h.x, h.z), low = h.up * dip; E.set(low * .42 + (1 - h.up) * (h.fast ? .22 : .03), h.a, (1 - h.up) * .06 * sin(h.ph * 6.283), "YXZ"); QB.setFromEuler(E); P.set(0, .155, 0).applyQuaternion(QB); M4.compose(A.set(h.x - P.x, y + .155 - P.y + .008 * abs(sin(h.ph * 6.283)) * (1 - h.up), h.z - P.z), QB, S); this.body.setMatrixAt(h.i, M4);
      for (const s of [0, 1]) { const f = h.ph * 6.283 + s * PI, sw = (1 - h.up) * (h.fast ? .75 : .5) * sin(f), lift = (1 - h.up) * max(0, cos(f)) * .035, sx = s ? .03 : -.03; Q.setFromEuler(E.set(-sw, h.a, 0, "YXZ")); M4.compose(A.set(h.x + sx * cos(h.a), y + .14 + lift, h.z - sx * sin(h.a)), Q, S); this.leg.setMatrixAt(h.i * 2 + s, M4); }
    } this.peck.needsUpdate = this.body.instanceMatrix.needsUpdate = this.leg.instanceMatrix.needsUpdate = true;
  }
  spot(x, z) { const [a, b] = this.clear(x, z); return hypot(a - x, b - z) > .05 ? null : [x, z]; }
}
Hens.m = new T.Matrix4(); Hens.p = V(0, 0, 0); Hens.s = V(1, 1, 1);

/* ---- the cat, that dozes ---- */
const cat = () => { const m = new T.Mesh(thing("cat"), MAT); m.castShadow = m.receiveShadow = true; hookLevels(m); return m; };

/* ---- birds in the air ---- one body and two wings each, all in two draws */
const NAVY = C3("#26303f");
export class Birds {
  constructor(scene, n) { const b = thing("bird"); /* a long wing, bent back like a sickle */ const R = [[0, 4.6, -4.2, 0], [5, 5.6, -3.6, .7], [11, 4.4, -4.4, 1], [18, .6, -6.4, .8], [24, -5.4, -9.2, .3], [28.5, -12, -12.6, -.4]], g = new T.BufferGeometry(), P = [], K = [], I = []; R.forEach(([x, f, r, y], i) => { P.push(x / 50, y / 50, f / 50, x / 50, y / 50 + .002, r / 50); for (const c of [NAVY, C3("#3d4a5e")]) K.push(c.r, c.g, c.b); if (i) I.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
    this.body = new T.InstancedMesh(b, MAT, n); this.wing = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide }), n * 2); for (const m of [this.body, this.wing]) { m.frustumCulled = false; scene.add(m); } }
  show(on) { this.body.visible = this.wing.visible = on; }
  set(i, x, y, z, a, bank, flap) { const M4 = Hens.m, S = Hens.s; QB.setFromEuler(E.set(0, a, bank, "YXZ")); M4.compose(A.set(x, y, z), QB, S); this.body.setMatrixAt(i, M4); for (const s of [0, 1]) { QN.setFromEuler(E.set(0, 0, s ? -flap : flap)).premultiply(QB); Hens.p.set(s ? -1 : 1, 1, 1); M4.compose(A, QN, Hens.p); this.wing.setMatrixAt(i * 2 + s, M4); } }
  done() { this.body.instanceMatrix.needsUpdate = this.wing.instanceMatrix.needsUpdate = true; }
}

/* ---- the yard: who is where and what they do ---- */
export class Yard {
  /* run: the middle of the hens' ground; sun: where the cat lies, [x, z, turn] */
  constructor(scene, { run, sun, small }, ground, clear) { this.at = run; this.hens = new Hens(scene, small ? 5 : 6, run, ground, clear); this.cat = cat(); this.cat.position.set(sun[0], sun[3] === undefined ? ground(sun[0], sun[1]) : sun[3], sun[1]); this.cat.rotation.y = sun[2] || 0; scene.add(this.cat); }
  /* me: João (x, z). cam: the camera's place. on: false while a film plays */
  tick(dt, t, me, cam, on, night) {
    const c = this.cat, p = c.position, d = hypot(this.at[0] - cam.x, this.at[1] - cam.z), hen = on && !night && d < 60; this.hens.show(hen); if (hen) { this.hens.body.userData.dist = this.hens.leg.userData.dist = max(0, hypot(d, cam.y - this.hens.ground(...this.at)) - 3); this.hens.tick(dt, t, me && me.y !== undefined ? [me] : []); }
    c.visible = on && hypot(p.x - cam.x, p.z - cam.z) < 40; if (c.visible) c.scale.set(1, 1 + .022 * sin(t * 1.9), 1);
  }
}
