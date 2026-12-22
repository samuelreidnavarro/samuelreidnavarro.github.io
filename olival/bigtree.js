/* Olival: one olive tree seen from close by, with every branch, leaf and olive. Only one exists at a time;
   it takes the place of the simple tree when the camera comes near. */
import * as T from "./three.min.js?v=1";
import { toon, hull, ink } from "./models.js?v=2";

export const N = 640;                       /* olives on a full tree */
export const NET = 3.5;                     /* radius of the net */
const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);

/* things that move in the wind, shake when hit, and (leaves) make way where you look */
export const U = { time: { value: 0 }, hit: { value: V(0, 0, 0) }, hitT: { value: 9 }, power: { value: 0 }, aim: { value: new T.Vector2(9, 9) }, aimR: { value: 0 }, aspect: { value: 1 } };
function alive(m, kind) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const inst = kind !== "wood";
    s.vertexShader = "uniform float time,hitT,power,aimR,aspect; uniform vec3 hit; uniform vec2 aim;\n" + s.vertexShader.replace("#include <project_vertex>", `
      vec4 mvPosition = vec4(transformed, 1.); vec3 mid = position;
      ${inst ? "mid = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz;" : ""} vec3 wm = (modelMatrix * vec4(mid, 1.)).xyz;
      ${kind === "leaf" ? "vec4 cp = projectionMatrix * viewMatrix * vec4(wm, 1.); float ad = length((cp.xy / cp.w - aim) * vec2(aspect, 1.)); mvPosition.xyz *= mix(.22, 1., smoothstep(aimR * .5, aimR + .0001, ad));" : ""}
      ${inst ? "mvPosition = instanceMatrix * mvPosition;" : ""} vec4 wp = modelMatrix * mvPosition; float far = length(mid.xz) * .4;
      float f = power * exp(-hitT * 3.2) * smoothstep(2.1, 0., distance(wm, hit));
      wp.xyz += f * vec3(sin(hitT * 41. + wm.x * 4.), .5 * sin(hitT * 37. + wm.z * 5.), cos(hitT * 35. + wm.y * 4.)) * .17 + far * .03 * vec3(sin(time * 1.3 + wm.x * 1.7), .4 * sin(time * 1.9 + wm.z * 2.), cos(time * 1.1 + wm.z * 1.5));
      mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    if (kind === "leaf") s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .78, .66), .55);");
    if (kind === "olive") s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float sh = dot(normalize(vNormal), normalize(vec3(-.42, .72, .55))); outgoingLight += step(.955, sh) * vec3(.42, .42, .36);\n#include <opaque_fragment>");
  }; m.customProgramCacheKey = () => "olival-" + kind; return m;
}

/* the skeleton: a trunk that twists, limbs, branches, twigs */
function grow(seed, fine = 3) {
  const R = rnd(seed), pos = [], col = [], c = new T.Color(), twigs = [], bark = ["#776753", "#6a5b49", "#86765f", "#5f5142"];
  const ring = (p, d, r, n, tw, rough) => { const a = V(1, 0, 0).cross(d).normalize(), b = d.clone().cross(a), o = []; for (let i = 0; i < n; i++) { const t = i / n * 6.2832 + tw, q = r * (1 + rough * (.5 * Math.sin(t * 3 + p.y * 2.2) + .35 * Math.sin(t * 5 - p.y * 3.7))); o.push(p.clone().addScaledVector(a, Math.cos(t) * q).addScaledVector(b, Math.sin(t) * q)); } return o; };
  const face = (a, b, e) => { for (const p of [a, b, e]) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b); } };
  const branch = (p, d, len, r, depth) => {
    const steps = [8, 5, 4, 4][depth], n = [12, 8, 6, 4][depth], pts = [p.clone()]; let dir = d.clone().normalize(), prev = ring(p, dir, r, n, 0, depth ? .12 : .34), at = p.clone();
    for (let s = 1; s <= steps; s++) { const thin = depth > fine; const wob = [.16, .3, .32, .26][depth]; dir.x += (R() - .5) * wob; dir.z += (R() - .5) * wob; dir.y += (R() - .5) * wob * .6 + [0, .05, -.03, -.17][depth]; dir.normalize(); at = at.clone().addScaledVector(dir, len / steps); const f = s / steps, rr = Math.max(.007, r * (1 - f * [.36, .5, .6, .7][depth]) * (depth ? 1 : 1 + .3 * Math.pow(1 - f, 6))), next = ring(at, dir, rr, n, depth ? 0 : s * .22, depth ? .12 : .34); if (!thin) for (let i = 0; i < n; i++) { const j = (i + 1) % n; c.set(bark[(i * 3 + (i >> 2)) % 4]).multiplyScalar(.94 + .12 * R()); if (depth > 1) c.lerp(new T.Color("#7d7a5c"), .4); face(prev[i], prev[j], next[j]); face(prev[i], next[j], next[i]); } prev = next; pts.push(at.clone()); }
    if (depth === 3) { twigs.push(pts); return; } if (depth === 2) twigs.push(pts.slice(1));
    const kids = [5, 5, 5][depth], turn = R() * 6.28; for (let k = 0; k < kids; k++) { const f = depth ? .35 + .65 * (k + .6) / kids : .82 + .18 * R(), i = Math.min(steps, Math.max(1, Math.round(f * steps))), a = turn + k * (depth ? 2.4 : 6.283 / kids) + (R() - .5) * .5, side = V(Math.cos(a), 0, Math.sin(a)), out = V(pts[i].x, 0, pts[i].z); const nd = depth === 0 ? side.multiplyScalar(.8).add(V(0, .82 + R() * .4, 0)) : dir.clone().multiplyScalar(.45).add(side.multiplyScalar(.75)).add(V(0, depth === 1 ? .22 : -.02 + R() * .3, 0)).addScaledVector(out, .16); branch(pts[i], nd, len * [1, .62, .66][depth] * (.8 + R() * .4) * (depth ? 1 : 1.02), r * [.46, .42, .4][depth], depth + 1); }
  };
  branch(V(0, -.15, 0), V(.12, 1, .05), 2.05, .33, 0); const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals(); return { g, twigs, R };
}
const farLeaf = () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, 0, .15, -.008, .042, .3, 0, 0, 0, 0, 0, .3, 0, 0, .15, -.008, -.042]), 3)); return g; };
function leafShape() { /* a narrow leaf, folded along the middle */
  const p = [], q = [[0, 0], [.35, .5], [.7, .42], [1, 0]], L = .3, W = .042; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = q[i], b = q[i + 1], A = [a[0] * L, 0, 0], B = [b[0] * L, 0, 0], C = [a[0] * L, -.012, s * a[1] * 2 * W], D = [b[0] * L, -.012, s * b[1] * 2 * W]; const f = s > 0 ? [[A, C, B], [C, D, B]] : [[A, B, C], [C, B, D]]; for (const t of f) for (const v of t) p.push(...v); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return g;
}
const LEAF = ["#6f8558", "#7d9366", "#8fa479", "#9fb28b", "#64794f", "#a9b897"], RIPE = [["#8fae3f", "#7f9d38", "#9ab84c"], ["#9a8a3c", "#8a5a48", "#7d8f3a"], ["#4d2c4c", "#5c3350", "#3c2440"]];

/* the same tree for looking at from further away: fewer, wider leaves */
export function farTree(v) {
  const k = grow(77 + v * 1009, 1), p = [], col = [], c = new T.Color(), R = rnd(5 + v), m = new T.Matrix4(), q = new T.Quaternion(), leaf = farLeaf(), a = leaf.attributes.position, w = V(0, 0, 0); for (const t of k.twigs) for (let i = 0; i < 7; i++) { const f = .12 + .86 * i / 6, j = Math.min(t.length - 2, Math.floor(f * (t.length - 1))), at = t[j].clone().lerp(t[j + 1], f * (t.length - 1) - j), d = t[j + 1].clone().sub(t[j]).normalize().multiplyScalar(.7).add(V((R() - .5) * 1.5, (R() - .4) * .9, (R() - .5) * 1.5)).normalize(); q.setFromUnitVectors(V(1, 0, 0), d); m.compose(at, q, V(1.7 + R() * .6, 3, 2.5 + R() * .9)); c.set(LEAF[Math.floor(R() * 6)]).multiplyScalar(.8 + .25 * Math.min(1, Math.max(0, (at.y - 1.6) / 2))); for (let n = 0; n < a.count; n++) { w.fromBufferAttribute(a, n).applyMatrix4(m); p.push(w.x, w.y, w.z); col.push(c.r, c.g, c.b); } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals(); /* light the crown as one round thing */ const nn = g.attributes.normal; for (let n = 0; n < nn.count; n++) { w.fromBufferAttribute(g.attributes.position, n).sub(V(0, 2.2, 0)).normalize().multiplyScalar(1.6); w.add(V(nn.getX(n), Math.abs(nn.getY(n)), nn.getZ(n)).multiplyScalar(.6)).normalize(); nn.setXYZ(n, w.x, w.y, w.z); }
  const spots = []; for (let i = 0; spots.length < 34; i++) { const t = k.twigs[(i * 7) % k.twigs.length], e = t[1 + i % (t.length - 1)]; spots.push([e.x * 1.05, e.y - .1, e.z * 1.05]); } return { wood: k.g, leaf: g, spots };
}

export class BigTree {
  constructor(v) {
    const k = grow(77 + v * 1009), R = k.R, O = new T.Object3D(), c = new T.Color(); this.v = v; this.g = new T.Group(); this.tw = k.twigs; this.wood = alive(toon.clone(), "wood"); const w = new T.Mesh(k.g, this.wood); w.castShadow = w.receiveShadow = true; this.g.add(w, new T.Mesh(hull(k.g, .016), alive(ink.clone(), "wood")));
    /* leaves in pairs along the twigs */
    const L = []; for (const t of k.twigs) for (let i = 0; i < 17; i++) { const f = .1 + .9 * i / 16, a = Math.min(t.length - 2, Math.floor(f * (t.length - 1))), p = t[a].clone().lerp(t[a + 1], f * (t.length - 1) - a), d = t[a + 1].clone().sub(t[a]).normalize(); for (const s of [-1, 1]) { const side = V(-d.z, .1, d.x).normalize().multiplyScalar(s).applyAxisAngle(d, i * 1.57 + R() * .7); L.push([p, d.clone().multiplyScalar(.75).add(side).add(V(0, .12 - R() * .4, 0)).normalize(), .75 + R() * .5]); } }
    const lm = alive(new T.MeshToonMaterial({ gradientMap: toon.gradientMap, side: T.DoubleSide }), "leaf"), lv = this.leaves = new T.InstancedMesh(leafShape(), lm, L.length); L.forEach((l, i) => { O.position.copy(l[0]); O.quaternion.setFromUnitVectors(V(1, 0, 0), l[1]); O.rotateX((R() - .5) * 1.6); O.scale.setScalar(l[2]); O.updateMatrix(); lv.setMatrixAt(i, O.matrix); lv.setColorAt(i, c.set(LEAF[Math.floor(R() * 6)])); }); lv.castShadow = lv.receiveShadow = true; lv.frustumCulled = false; this.g.add(lv);
    /* olives in clusters that hang from the twigs */
    const S = [], ts = k.twigs.slice().sort(() => R() - .5); for (let i = 0; S.length < N; i++) { const t = ts[i % ts.length], f = .25 + R() * .7, a = Math.min(t.length - 2, Math.floor(f * (t.length - 1))), p = t[a].clone().lerp(t[a + 1], f * (t.length - 1) - a), n = 4 + Math.floor(R() * 5); for (let j = 0; j < n && S.length < N; j++) S.push(p.clone().add(V((R() - .5) * .23, -.09 - j * .034 - R() * .05, (R() - .5) * .23))); }
    this.home = S; const g = new T.SphereGeometry(.058, 12, 8); g.scale(1, 1.3, 1); this.ol = new T.InstancedMesh(g, alive(new T.MeshToonMaterial({ gradientMap: toon.gradientMap }), "olive"), N); const h = g.clone(); h.scale(1.17, 1.13, 1.17); this.line = new T.InstancedMesh(h, alive(ink.clone(), "olive2"), N); this.line.instanceMatrix = this.ol.instanceMatrix; for (const m of [this.ol, this.line]) m.frustumCulled = false; this.ol.setColorAt(0, c); this.g.add(this.ol, this.line);
    /* state of every olive: on the tree, falling, lying, or gone. seed gives each its own ripeness */
    this.o = S.map((p, i) => ({ st: 0, p: p.clone(), v: V(0, 0, 0), rx: R() * 6, rz: (R() - .5) * .7, sd: R(), ord: (i * 151) % N })); this.O = O; this.i = -1;
  }
  /* stand in for tree i. kg on the tree and on the net decide how many olives there are */
  place(i, q, scale, r) { this.i = i; this.q = q; this.s = scale; this.g.position.set(q.x, q.y - .04, q.z); this.g.rotation.y = q.ry; this.g.scale.setScalar(scale); this.g.updateMatrixWorld(); this.inv = this.g.matrixWorld.clone().invert(); this.tint(r); }
  tint(r) { this.r = r; const c = new T.Color(), d = new T.Color(); this.o.forEach((o, k) => { const x = Math.max(0, Math.min(1, r * 1.25 - .18 + (o.sd - .5) * .55)) * 2, a = Math.min(1, Math.floor(x)); c.set(RIPE[a][k % 3]).lerp(d.set(RIPE[a + 1][k % 3]), x - a); this.ol.setColorAt(k, c); }); this.ol.instanceColor.needsUpdate = true; }
  fill(on, lying) { const l = this.o.slice().sort((a, b) => a.ord - b.ord); l.forEach((o, k) => { if (k < on) { o.st = 0; o.p.copy(this.home[this.o.indexOf(o)]); } else if (k < on + lying) this.rest(o); else o.st = 3; }); this.moved = true; }
  rest(o) { const a = o.sd * 39.7, r = Math.sqrt((o.sd * 7.3) % 1) * NET * .8; o.st = 2; o.p.copy(this.local(this.q.x + Math.cos(a) * r, this.q.y + .1, this.q.z + Math.sin(a) * r)); }
  local(x, y, z) { return V(x, y, z).applyMatrix4(this.inv); }
  world(k, out) { return (out || V(0, 0, 0)).copy(this.o[k].p).applyMatrix4(this.g.matrixWorld); }
  count(st) { let n = 0; for (const o of this.o) if (o.st === st) n++; return n; }
  loose(o, p = 1) { o.st = 1; o.b = 0; o.v.set((Math.random() - .5) * 2.4 * p, Math.random() * 1.3 * p, (Math.random() - .5) * 2.4 * p); }
  /* a blow at a place in the world: near olives come off, ripe ones more easily */
  strike(at, R, power, show = 1) { U.hit.value.copy(at); U.hitT.value = 0; U.power.value = show; const l = V(0, 0, 0); let n = 0; for (let k = 0; k < N; k++) { const o = this.o[k]; if (o.st) continue; const d = this.world(k, l).distanceTo(at) / R; if (d < 1 && Math.random() < (1.15 - d) * power * (.4 + .65 * this.r)) { this.loose(o); n++; } } return n; }
  /* the branch closest to a line of sight, preferring what is in front */
  touch(o, d) { let best = null, bd = .75; const p = V(0, 0, 0); for (const t of this.tw) for (let i = 1; i < t.length; i++) { p.copy(t[i]).applyMatrix4(this.g.matrixWorld).sub(o); const a = p.dot(d), q = Math.sqrt(Math.max(0, p.lengthSq() - a * a)); if (q < .75 && a > 0) { const e = q + a * .14; if (!best || e < bd) { bd = e; best = o.clone().add(p); } } } return best; }
  /* fall, bounce, roll and lie still. ground(x, z) gives the height of the earth */
  step(dt, ground, net) {
    U.time.value += dt; U.hitT.value += dt; let any = this.moved; const O = this.O, s = this.s, p = V(0, 0, 0), wind = 0; for (let k = 0; k < N; k++) {
      const o = this.o[k]; if (o.st === 1) { any = true; this.world(k, p); o.v.y -= 11 * dt; p.addScaledVector(o.v, dt); const r = Math.hypot(p.x - this.q.x, p.z - this.q.z), on = net && r < NET, f = (on ? this.q.y + .09 + .16 * Math.pow(r / NET, 4) : ground(p.x, p.z) + .06); if (p.y < f && o.v.y < 0) { p.y = f; o.b++; if (o.b > 4 || o.v.y > -.9) { o.v.set(0, 0, 0); o.st = 2; o.out = !on; } else { o.v.y *= -(on ? .22 : .36); o.v.x *= .62; o.v.z *= .62; } } o.rx += o.v.z * dt * 6; o.rz -= o.v.x * dt * 6; o.p.copy(p).applyMatrix4(this.inv); }
      else if (o.st === 4) { any = true; o.t += dt * 1.5; const t = Math.min(1, o.t); if (t > 0) { p.copy(o.a).lerp(o.e, t); p.y += Math.sin(t * 3.14) * o.up; o.p.copy(p); } if (o.t >= 1) o.st = 3; }
      if (any) { O.position.copy(o.p); O.rotation.set(o.st ? o.rx : 0, 0, o.st === 2 ? 1.4 : o.rz); O.scale.setScalar(o.st === 3 ? 0 : 1); O.updateMatrix(); this.ol.setMatrixAt(k, O.matrix); }
    } if (any) this.ol.instanceMatrix.needsUpdate = true; this.moved = false;
  }
  /* the net is lifted: what lies on it slides to the middle and goes into the buckets at (x, z) */
  pour(x, z, share = 1) { const e = this.local(x, this.q.y + .5, z); let n = 0; for (const o of this.o) if ((o.st === 2 || o.st === 1) && !o.out && Math.random() < share) { o.st = 4; o.a = o.p.clone(); o.e = e.clone().add(V((Math.random() - .5) * .15, 0, (Math.random() - .5) * .15)); o.up = .5 + Math.random() * .5; o.t = share < 1 ? 0 : -Math.random() * 2.6; n++; } return n; }
}
