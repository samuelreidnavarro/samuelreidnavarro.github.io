/* Olival: all olive trees of the valley. They grow by the same rules as the tree you pick (harvest/tree.js), a few kinds of them.
   Close by every leaf is a leaf, further away twigs are little pictures, far away a tree is some forty of them. */
import * as T from "./three.full.js?v=193";
import { made, wood, sprig } from "./harvest/tree.js?h=47"; import { leafMat, swaying } from "./harvest/mats.js?h=47";
import { TX, LEAF, WIND, lightsThrough, leafDepth } from "./real.js?v=193"; import { Pile, toon } from "./models.js?v=193";

export const ALL = 16, NEAR = 36, MID = 85;
export const seedOf = v => v * 13 + 7;
function kind(v, small) {
  const { t, D: all } = made(seedOf(v)), D = { ...all, M: all.M.slice(0, 2600), list: all.list.slice(0, 2600) }, V = new T.Vector3(), Nn = new T.Matrix3(), P = [], N = [], K = [], A = [], I = [];
  /* every leaf: the twigs of the harvest with fewer corners, melted into one shape */
  const G = [0, 1, 2, 3].map(i => sprig(i + 1, small ? 8 : 11, small ? 1.45 : 1.3, true)); D.M.forEach((m, i) => { if (small && i % 2) return; const g = G[i % 4], p = g.attributes.position, n = g.attributes.normal, b = P.length / 3; Nn.getNormalMatrix(m); for (let j = 0; j < p.count; j++) { V.fromBufferAttribute(p, j).applyMatrix4(m); P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, j).applyMatrix3(Nn).normalize(); N.push(V.x, V.y, V.z); K.push(1); A.push(D.ao[i]); } for (const e of g.index.array) I.push(b + e); });
  const leaf = new T.BufferGeometry(); leaf.setAttribute("position", new T.Float32BufferAttribute(P, 3)); leaf.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); leaf.setAttribute("kind", new T.Float32BufferAttribute(K, 1)); leaf.setAttribute("ao", new T.Float32BufferAttribute(A, 1)); leaf.setIndex(I);
  /* pictures of twigs */
  const c = new T.Color(), cards = (n, s, trunk) => { const p = new Pile(), L = D.list, step = L.length / n; for (let k = 0; k < n; k++) { const e = L[Math.floor(k * step)], q = e.p, o = V.copy(q).sub(t.C), light = .50 + .62 * Math.min(1, e.e) + .12 * Math.min(1, Math.max(-1, o.y)); c.set(k % 5 ? "#959c8a" : "#b2b8a8").multiplyScalar(light * (.85 + .3 * ((k * .618) % 1))); p.leaf(LEAF.olive, c, q.x - e.d.x * s * .35, q.y - e.d.y * s * .35, q.z - e.d.z * s * .35, [e.d.x, e.d.y, e.d.z], s * (.8 + .4 * ((k * .377) % 1)), [o.x, o.y + 1.3, o.z], k * 1.9); } if (trunk) p.cyl(.10, .17, t.tall + .9, 5, "#5d5145", 0, t.tall / 2 + .1, 0); return p.geo(); };
  return { t, all, twigs: Float32Array.from(all.list.flatMap(q => [q.p.x, q.p.y, q.p.z])), spots: D.O.map(o => [o.x, o.y, o.z]), wood: [wood(t, { seg: [12, 7, 4, 3], min: .006 }), wood(t, { seg: [7, 4, 3, 3], min: .02 })], leaf, mid: cards(small ? 420 : 680, .40), far: cards(small ? 60 : 90, .92, true) };
}
/* leaves in the light of three rings, trembling in the wind */
function leaves() {
  const m = leafMat(), was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.uWind = WIND; s.vertexShader = "uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { vec3 w=position*7.; transformed+=vec3(sin(uWind*1.7+w.x+w.y),.5*sin(uWind*2.3+w.z),cos(uWind*1.5+w.z+w.y))*.006*length(position.xz); }");
    const a = s.fragmentShader.indexOf("#include <lights_fragment_begin>"), b = s.fragmentShader.indexOf("#include <lights_fragment_maps>"); s.fragmentShader = s.fragmentShader.slice(0, a) + lightsThrough("true").replace(/diffuseColor\.rgb\*vec3\(1\.1,1\.15,\.5\)/, "vec3(.17,.20,.045)*vK*1.6") + "\n" + s.fragmentShader.slice(b); }; m.customProgramCacheKey = () => "valleyleaf"; return m;
}
export class Grove {
  constructor(scene, small) {
    this.scene = scene; this.small = small; this.kinds = Array.from({ length: small ? 3 : 5 }, (_, v) => kind(v, small)); this.still = []; this.at = null; const bark = new T.MeshStandardMaterial({ map: TX.bark.value, normalMap: TX.barkN.value, normalScale: new T.Vector2(1.5, 1.5), color: 0xd3d2ca, roughness: .95 }), lm = leaves(), none = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.parts = this.kinds.map(k => { const make = (g, m, n, cast, depth) => { const o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = m !== none; if (depth) o.customDepthMaterial = depth; scene.add(o); return o; };
      return { near: [make(k.wood[0], bark, 40, true)], cast: [make(k.mid, none, 40, true, leafDepth)], leaf: [make(k.leaf, lm, 40, false)], mid: [make(k.wood[1], bark, 400, true), make(k.mid, toon, 400, true, leafDepth)], far: [make(k.far, toon, 1600, true, leafDepth)] }; });
    /* seen from everywhere, but the rings of shadows close by may leave them out (world.js) */ for (const q of this.parts) for (const o of q.far) { o.userData.far = 1; o.frustumCulled = true; o.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); }
    /* the trees right next to you have every leaf, the same ones as when you pick */
    const G = [0, 1, 2, 3].map(k => sprig(k + 1, 12, 1, false, !small)); this.heroes = Array.from({ length: small ? 1 : 2 }, () => { /* own: the blows this very tree feels (harvest/crew.js) */ const own = { uHit: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)) }, uDir: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 99)) }, uShake: { value: new T.Vector4(0, -99, 0, 0) } }, fine = swaying(leafMat(), { fixed: "1.", key: "leaf", own }), g = new T.Group(), w = new T.Mesh(new T.BufferGeometry(), swaying(bark.clone(), { key: "bark", own })); w.userData.whole = 1; w.castShadow = w.receiveShadow = true; w.frustumCulled = false; g.add(w); const l = G.map(q => { const o = new T.InstancedMesh(q.clone(), fine, 1850); o.geometry.setAttribute("ao", new T.InstancedBufferAttribute(new Float32Array(1850), 1)); o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }); g.visible = false; g.matrixAutoUpdate = false; scene.add(g); return { g, w, l, own, v: -1 }; });
    this.bark = bark; this.f = new T.Vector3(); this.O = new T.Object3D(); this.c = new T.Color();
  }
  /* trees that never change: [x, y, z, size, turn] */
  plant(list) { for (const q of list) this.still.push({ m: null, x: q[0], y: q[1], z: q[2], s: q[3], ry: q[4], v: this.still.length % this.kinds.length }); this.at = null; }
  /* live: trees that can grow and shake, [{x, y, z, s, ry, v, rx, rz}]. Only sorted anew when you have moved or something about them changed */
  draw(cam, live, changed) {
    const p = cam.position, f = cam.getWorldDirection(this.f), a = this.at; if (!changed && a && Math.hypot(p.x - a[0], p.z - a[2]) + Math.abs(p.y - a[1]) < 1.5 && f.x * a[3] + f.y * a[4] + f.z * a[5] > .996) return; this.at = [p.x, p.y, p.z, f.x, f.y, f.z];
    /* what you cannot see is left out: the leaves right away, and further away the coarsest tree does: it has to stay, or its shadow would be missing for a moment when you turn round */ const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .16; const O = this.O, n = this.parts.map(() => ({ near: 0, cast: 0, leaf: 0, mid: 0, far: 0 })), near = NEAR * (this.thin ? .6 : this.small ? .5 : 1);
    /* who stands closest */
    const top = []; for (const l of [live, this.still]) for (const t of l) { t.hero = null; const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z); if (d < ALL) top.push([this.you ? Math.hypot(t.x - this.you.x, t.z - this.you.z) + d * .1 - (t.busy ? 3 : 0) : d, t]); } top.sort((a, b) => a[0] - b[0]); top.length = Math.min(top.length, /* a phone has enough to do with the tree you pick */ this.small && this.busy ? 0 : this.heroes.length); const free = this.heroes.slice();
    for (const same of [true, false]) for (const q of top) { if (q[1].hero) continue; const i = same ? free.findIndex(h => h.v === q[1].v) : 0; if (i >= 0) { const h = free.splice(i, 1)[0]; q[1].hero = h; if (h.v !== q[1].v) this.become(h, q[1].v); } } for (const h of free) h.g.visible = false;
    const put = (t, e) => { const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z), w = t.lod === "near" ? 1.08 : 1; let k = d < near * w ? "near" : d < MID * (t.lod === "mid" ? 1.05 : 1) ? "mid" : "far"; const q = this.parts[t.v], c = n[t.v]; if (k === "near" && c.cast >= 40) k = "mid"; if (k === "mid" && c.mid >= 400) k = "far"; if (c[k] >= (k === "far" ? 1600 : 400)) return; t.lod = k; const seen = d < 9 || Math.acos(Math.min(1, ((t.x - p.x) * f.x + (t.y + 2 - p.y) * f.y + (t.z - p.z) * f.z) / d)) < half + Math.min(.6, 3.5 / d); if (!seen && d > 55) { if (d > 160) return; k = "far"; } const h = k === "near" && t.hero; if (t.hero && !h) t.hero.g.visible = false; if (k === "near") { q.cast[0].setMatrixAt(c.cast++, e); if (h) { h.g.visible = true; h.g.matrix.copy(e); h.g.matrixWorldNeedsUpdate = true; return; } }
      for (const o of q[k]) o.setMatrixAt(c[k], e); c[k]++; if (k === "near" && seen) { q.leaf[0].setMatrixAt(c.leaf, e); c.leaf++; } };
    for (const t of this.still) { if (!t.m) { O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.ry, 0); O.scale.setScalar(t.s); O.updateMatrix(); t.m = O.matrix.clone(); } put(t, t.m); }
    for (const t of live) { O.position.set(t.x, t.y, t.z); O.rotation.set(t.rx || 0, t.ry, t.rz || 0); O.scale.setScalar(t.s); O.updateMatrix(); put(t, O.matrix); }
    this.parts.forEach((q, v) => { for (const k in q) for (const o of q[k]) { o.count = n[v][k]; o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, o.count * 16); o.instanceMatrix.needsUpdate = true; } });
  }
  become(h, v) { const { t, all } = this.kinds[v]; h.v = v; h.w.geometry = this.kinds[v].fine || (this.kinds[v].fine = wood(t)); h.l.forEach((o, k) => { const a = o.geometry.attributes.ao; for (let i = k, j = 0; i < all.M.length; i += 4, j++) { o.setMatrixAt(j, all.M[i]); a.array[j] = all.ao[i]; } a.needsUpdate = o.instanceMatrix.needsUpdate = true; }); }
  get meshes() { return this.parts.flatMap(q => Object.values(q).flat()); }
}
