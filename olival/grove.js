/* Olival: all olive trees of the valley. They grow by the same rules as the tree you pick (harvest/tree.js), a few kinds of them.
   Close by every leaf is a leaf, further away twigs are little pictures, far away a tree is some forty of them. */
import * as T from "./three.full.js?v=214";
import { made, wood, sprig } from "./harvest/tree.js?h=57"; import { leafMat, swaying } from "./harvest/mats.js?h=57";
import { TX, LEAF, WIND, lightsThrough, leafDepth } from "./real.js?v=214"; import { Pile, toon, textured, plain } from "./models.js?v=214";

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
/* one tree gives way to a finer or coarser one of itself dot by dot, in FADE seconds: of the coming one more and more dots are drawn, of the going one all the others.
   fade: 1 = all of it, .3 = three dots in ten, -.3 = the seven in ten that .3 leaves out. Only trees that are changing use these materials: throwing dots away costs time */
const FADE = .5, DOTS = "{ float n = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); if( vFd > 0. ? n > vFd : n < - vFd ) discard; }\n";
function fading(m, own) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m); m.onBeforeCompile = (s, r) => { was && was.call(m, s, r); if (own) s.uniforms.uFade = own; s.vertexShader = (own ? "uniform float uFade;" : "attribute float fade;") + " varying float vFd;\n" + s.vertexShader.replace("void main() {", `void main() {\n vFd = ${own ? "uFade" : "fade"};`); s.fragmentShader = "varying float vFd;\n" + s.fragmentShader.replace("void main() {", "void main() {\n" + DOTS); };
  m.customProgramCacheKey = () => key() + "|fade" + (own ? 1 : 0); return m;
}
/* leaves in the light of three rings, trembling in the wind */
function leaves() {
  const m = leafMat(), was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.uWind = WIND; s.vertexShader = "uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { vec3 w=position*7.; transformed+=vec3(sin(uWind*1.7+w.x+w.y),.5*sin(uWind*2.3+w.z),cos(uWind*1.5+w.z+w.y))*.006*length(position.xz); }");
    const a = s.fragmentShader.indexOf("#include <lights_fragment_begin>"), b = s.fragmentShader.indexOf("#include <lights_fragment_maps>"); s.fragmentShader = s.fragmentShader.slice(0, a) + lightsThrough("true").replace(/diffuseColor\.rgb\*vec3\(1\.1,1\.15,\.5\)/, "vec3(.17,.20,.045)*vK*1.6") + "\n" + s.fragmentShader.slice(b); }; m.customProgramCacheKey = () => "valleyleaf"; return m;
}
export class Grove {
  constructor(scene, small) {
    this.scene = scene; this.small = small; this.kinds = Array.from({ length: small ? 3 : 5 }, (_, v) => kind(v, small)); this.still = []; this.at = null; const bark = new T.MeshStandardMaterial({ map: TX.bark.value, normalMap: TX.barkN.value, normalScale: new T.Vector2(1.5, 1.5), color: 0xd3d2ca, roughness: .95 }), lm = leaves(), none = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const bark2 = fading(new T.MeshStandardMaterial({ map: TX.bark.value, normalMap: TX.barkN.value, normalScale: new T.Vector2(1.5, 1.5), color: 0xd3d2ca, roughness: .95 })), lm2 = fading(leaves()), card2 = fading(textured(plain(), 0));
    this.parts = this.kinds.map(k => { const make = (g, m, n, cast, depth, soft) => { /* the same shape, with a number of its own for every tree */ if (soft) { const e = new T.BufferGeometry(); for (const a in g.attributes) e.setAttribute(a, g.attributes[a]); e.setIndex(g.index); e.setAttribute("fade", new T.InstancedBufferAttribute(new Float32Array(n), 1)); g = e; } const o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = m !== none; if (depth) o.customDepthMaterial = depth; scene.add(o); return o; };
      return { near: [make(k.wood[0], bark, 40, true)], cast: [make(k.mid, none, 40, true, leafDepth)], leaf: [make(k.leaf, lm, 40, false)], mid: [make(k.wood[1], bark, 400, true), make(k.mid, toon, 400, true, leafDepth)], far: [make(k.far, toon, 1600, true, leafDepth)],
        near2: [make(k.wood[0], bark2, 24, true, null, 1)], leaf2: [make(k.leaf, lm2, 24, false, null, 1)], mid2: [make(k.wood[1], bark2, 60, true, null, 1), make(k.mid, card2, 60, true, leafDepth, 1)], far2: [make(k.far, card2, 160, true, leafDepth, 1)] }; });
    /* seen from everywhere, but the rings of shadows close by may leave them out (world.js) */ for (const q of this.parts) for (const o of [...q.far, ...q.far2]) { o.userData.far = 1; o.frustumCulled = true; o.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); }
    /* the trees right next to you have every leaf, the same ones as when you pick */
    const G = [0, 1, 2, 3].map(k => sprig(k + 1, 12, 1, false, !small)); this.warm = []; this.heroes = Array.from({ length: small ? 1 : 2 }, () => { /* own: the blows this very tree feels (harvest/crew.js) */ const own = { uHit: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)) }, uDir: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 99)) }, uShake: { value: new T.Vector4(0, -99, 0, 0) } }, fine = swaying(leafMat(), { fixed: "1.", key: "leaf", own }), rind = swaying(bark.clone(), { key: "bark", own }), uF = { value: 1 }, mats = [[rind, fine], [fading(swaying(bark.clone(), { key: "bark", own }), uF), fading(swaying(leafMat(), { fixed: "1.", key: "leaf", own }), uF)]], g = new T.Group(), w = new T.Mesh(new T.BufferGeometry(), rind); w.userData.whole = 1; w.castShadow = w.receiveShadow = true; w.frustumCulled = false; g.add(w); const l = G.map(q => { const o = new T.InstancedMesh(q.clone(), fine, 1850); o.geometry.setAttribute("ao", new T.InstancedBufferAttribute(new Float32Array(1850), 1)); o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }); g.visible = false; g.matrixAutoUpdate = false; scene.add(g); /* prepared at the start, or the first change of a tree would make the picture stop */ for (const [a, b] of [mats[1], ...(this.warm.length ? [] : [mats[0]])]) { const x = new T.Mesh(w.geometry, a), y = new T.InstancedMesh(l[0].geometry, b, 1); y.count = 0; x.frustumCulled = y.frustumCulled = false; x.receiveShadow = y.receiveShadow = true; scene.add(x, y); this.warm.push(x, y); }
      return { g, w, l, own, v: -1, by: null, fade(f) { uF.value = f; const m = mats[f === 1 ? 0 : 1]; if (w.material !== m[0]) { w.material = m[0]; for (const o of l) o.material = m[1]; } } }; });
    this.bark = bark; this.f = new T.Vector3(); this.O = new T.Object3D(); this.c = new T.Color();
  }
  /* trees that never change: [x, y, z, size, turn] */
  plant(list) { for (const q of list) this.still.push({ m: null, x: q[0], y: q[1], z: q[2], s: q[3], ry: q[4], v: this.still.length % this.kinds.length }); this.at = null; }
  /* live: trees that can grow and shake, [{x, y, z, s, ry, v, rx, rz}]. Only sorted anew when you have moved or something about them changed */
  draw(cam, live, changed) {
    const p = cam.position, f = cam.getWorldDirection(this.f), a = this.at, far_ = a ? Math.hypot(p.x - a[0], p.z - a[2]) + Math.abs(p.y - a[1]) : 99; if (!changed && !this.soft && a && far_ < 1.5 && f.x * a[3] + f.y * a[4] + f.z * a[5] > .996) return; this.at = [p.x, p.y, p.z, f.x, f.y, f.z];
    /* what you cannot see is left out: the leaves right away, and further away the coarsest tree does: it has to stay, or its shadow would be missing for a moment when you turn round */ const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .16, O = this.O, n = this.parts.map(q => { const c = {}; for (const k in q) c[k] = 0; return c; });
    /* while you pick, all other trees are simpler: this is the moment when you need every picture there is */ const near = NEAR * (this.busy ? this.small ? .22 : .33 : this.thin ? .6 : this.small ? .5 : 1), mid = MID * (this.busy ? .5 : 1);
    const now = performance.now() / 1000, turn = this.turn = (this.turn || 0) + 1, /* you are somewhere else all at once */ leap = far_ > 9; this.soft = false;
    if (turn === 9) { for (const o of this.warm) this.scene.remove(o); this.warm = []; }
    /* who stands closest */
    const top = []; if (!this.busy) for (const l of [live, this.still]) for (const t of l) { const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z); if (d < ALL) top.push([(this.you ? Math.hypot(t.x - this.you.x, t.z - this.you.z) + d * .1 - (t.busy ? 3 : 0) : d) - (t.lod === "hero" ? .6 : 0), t, d]); } top.sort((a, b) => a[0] - b[0]); top.length = Math.min(top.length, this.heroes.length); /* a second one only if it is really close */ if (top[1] && top[1][2] > (top[1][1].lod === "hero" ? 9.5 : 8.5)) top.length = 1; const best = new Set(top.map(q => q[1]));
    for (const l of [live, this.still]) for (const t of l) t.turn = turn; for (const h of this.heroes) { h.on = false; if (h.by && h.by.turn !== turn) { h.by.hero = null; h.by = null; } }
    const hire = t => { if (t.hero) return true; const free = this.heroes.filter(h => !h.by), h = free.find(h => h.v === t.v) || free[0]; if (!h) return false; h.by = t; t.hero = h; if (h.v !== t.v) this.become(h, t.v); return true; }, fire = t => { if (t.hero) { t.hero.by = null; t.hero = null; } };
    /* draws tree t as k; v: how much of it, see FADE */
    const show = (t, k, e, v, seen) => { const q = this.parts[t.v], c = n[t.v], add = (k, v) => { const l = v === 1 ? q[k] : q[k + "2"], j = v === 1 ? k : k + "2"; if (c[j] >= l[0].instanceMatrix.count) return false; for (const o of l) { o.setMatrixAt(c[j], e); if (v !== 1) o.geometry.attributes.fade.array[c[j]] = v; } c[j]++; return true; };
      if (k === "hero") { const h = t.hero; if (!h) return; h.on = true; h.fade(v); h.g.matrix.copy(e); h.g.matrixWorldNeedsUpdate = true; } else if (k === "near") { add("near", v); if (seen) add("leaf", v); } else add(k, v); };
    const put = (t, e) => { const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z), seen = d < 9 || Math.acos(Math.min(1, ((t.x - p.x) * f.x + (t.y + 2 - p.y) * f.y + (t.z - p.z) * f.z) / d)) < half + Math.min(.6, 3.5 / d); if (!seen && d > 160) { t.seen = false; return; }
      let k = best.has(t) ? "hero" : d < near * (t.lod === "near" ? 1.08 : 1) ? "near" : d < mid * (t.lod === "mid" ? 1.06 : 1) ? "mid" : "far"; if (!seen && d > 55) k = "far";
      /* nobody saw it a moment ago, or sees it now: no need to fade */ const once = leap || !seen || !t.seen || t.last !== turn - 1; t.seen = seen; t.last = turn;
      if (once && t.was) { if (t.was === "hero" && t.lod !== "hero") fire(t); t.was = null; } if (t.was && now - t.from > FADE) { if (t.was === "hero") fire(t); t.was = null; }
      if (k !== t.lod && !t.was) { if (k === "hero" && !hire(t)) this.soft = true, k = t.lod === "hero" || !t.lod ? "near" : t.lod; if (k !== t.lod) { if (once) { if (t.lod === "hero") fire(t); } else { t.was = t.lod; t.from = now; } t.lod = k; } }
      const w = t.was, v = w ? Math.min(.99, Math.max(.01, (now - t.from) / FADE)) : 1; if (w) this.soft = true;
      if (t.lod === "hero" || t.lod === "near" || w === "hero" || w === "near") { const c = n[t.v], o = this.parts[t.v].cast[0]; if (c.cast < 40) o.setMatrixAt(c.cast++, e); }
      show(t, t.lod, e, v, seen); if (w) show(t, w, e, -v, seen); };
    for (const t of this.still) { if (!t.m) { O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.ry, 0); O.scale.setScalar(t.s); O.updateMatrix(); t.m = O.matrix.clone(); } put(t, t.m); }
    for (const t of live) { O.position.set(t.x, t.y, t.z); O.rotation.set(t.rx || 0, t.ry, t.rz || 0); O.scale.setScalar(t.s); O.updateMatrix(); put(t, O.matrix); }
    for (const h of this.heroes) h.g.visible = h.on;
    this.parts.forEach((q, v) => { for (const k in q) for (const o of q[k]) { o.count = n[v][k]; const F = o.geometry.attributes.fade; if (!o.count && !F) continue; for (const [a, w] of [[o.instanceMatrix, 16], [F, 1]]) if (a && o.count) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * w); a.needsUpdate = true; } } });
  }
  become(h, v) { const { t, all } = this.kinds[v]; h.v = v; h.w.geometry = this.kinds[v].fine || (this.kinds[v].fine = wood(t)); h.l.forEach((o, k) => { const a = o.geometry.attributes.ao; for (let i = k, j = 0; i < all.M.length; i += 4, j++) { o.setMatrixAt(j, all.M[i]); a.array[j] = all.ao[i]; } a.needsUpdate = o.instanceMatrix.needsUpdate = true; }); }
  get meshes() { return this.parts.flatMap(q => Object.values(q).flat()); }
}
