/* Olival: all olive trees of the valley. They grow by the same rules as the tree you pick (harvest/tree.js), a few kinds of them.
   Close by every leaf is a leaf, further away twigs are little pictures, far away a tree is some forty of them. */
import * as T from "./three.full.js?v=353";
import { made, wood, sprig, leafy, share } from "./harvest/tree.js?h=113"; import { barkMat, leafMat, swaying } from "./harvest/mats.js?h=113";
import { TX, LEAF, WIND, lightsThrough, leafDepth } from "./real.js?v=353"; import { Pile, toon, textured, plain } from "./models.js?v=353";

export const ALL = 16, NEAR = 20;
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
/* a tree from further off is one picture of itself, as big as the tree, that always looks at you. At the start every kind is photographed from ROUND sides at four heights, without any light on it;
   the picture between two sides is mixed from both. The sun shines on it as on a ball, only softer, because leaves stand every way. A real tree a few metres away has fifty thousand corners more */
const ROUND = 12, UP = [5, 32, 60, 88], BRIGHT = 2.4;
function photograph(r, k, bark, leaf, S) {
  const V = new T.Vector3(), mid = (k.t.tall + 1.4) / 2; let R = 0; const box = new T.Box3(); for (const g of [k.wood[0], k.leaf]) { g.computeBoundingBox(); box.union(g.boundingBox); } const y = (box.min.y + box.max.y) / 2; for (const g of [k.wood[0], k.leaf]) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) R = Math.max(R, V.fromBufferAttribute(p, i).sub(this_(y)).length()); } R *= 1.01;
  const t = new T.WebGLRenderTarget(S * ROUND, S * UP.length, { samples: 4, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), scene = new T.Scene(), cam = new T.OrthographicCamera(-R, R, R, -R, .1, 60), off = new T.DirectionalLight(0xffffff, 0); scene.add(new T.AmbientLight(0xffffff, Math.PI * BRIGHT), off);
  const kept = new T.WebGLRenderTarget(t.width, t.height, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 1 }), sheet = new T.Scene(), copy = new T.ShaderMaterial({ uniforms: { m: { value: null } }, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "uniform sampler2D m; void main(){ gl_FragColor = texelFetch(m, ivec2(gl_FragCoord.xy), 0); }", depthTest: false, depthWrite: false, blending: T.NoBlending }), face = new T.Mesh(new T.PlaneGeometry(2, 2), copy); face.frustumCulled = false; sheet.add(face);
  const w = new T.Mesh(k.wood[0], bark), l = new T.Mesh(k.leaf, leaf); w.frustumCulled = l.frustumCulled = false; scene.add(w, l);
  /* takes the pictures; again when the graphics memory was lost */ const shoot = () => {
  const was = [r.getRenderTarget(), r.getClearColor(new T.Color()), r.getClearAlpha(), r.autoClear, r.shadowMap.enabled]; r.shadowMap.enabled = false; r.setClearColor(new T.Color().setRGB(.115 * BRIGHT, .13 * BRIGHT, .08 * BRIGHT), 0); r.autoClear = false; t.scissorTest = true;
  t.scissor.set(0, 0, t.width, t.height); t.viewport.set(0, 0, t.width, t.height); r.setRenderTarget(t); r.clear();
  UP.forEach((e, j) => { for (let i = 0; i < ROUND; i++) { const a = i / ROUND * 2 * Math.PI, b = e * Math.PI / 180; cam.position.set(Math.sin(a) * Math.cos(b) * 25, y + Math.sin(b) * 25, Math.cos(a) * Math.cos(b) * 25); cam.lookAt(0, y, 0); t.viewport.set(i * S, j * S, S, S); t.scissor.set(i * S, j * S, S, S); r.setRenderTarget(t); r.render(scene, cam); } });
  /* only the finished picture is kept: the smooth-edged buffers it was taken with are over twenty megabytes for every kind of tree, and a phone that runs short takes the graphics memory away */ copy.uniforms.m.value = t.texture; r.setRenderTarget(kept); r.render(sheet, cam); t.dispose();
  r.setRenderTarget(was[0]); r.setClearColor(was[1], was[2]); r.autoClear = was[3]; r.shadowMap.enabled = was[4];
  }; shoot(); return { map: kept.texture, R, y, shoot };
}
const this_ = y => new T.Vector3(0, y, 0);
/* where the sun or the moon stands (world.js) */ export const SUNAT = { value: new T.Vector3(0, 1, 0) };
export const CARD = { value: new T.Vector4(.75, .85, .87, .33) };
export const OPEN = { value: new T.Vector2(.10, .75) };
function likeness(pic) {
  const m = new T.MeshStandardMaterial({ roughness: .9 }); Object.assign(m, { alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }); 
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uPic: { value: pic.map }, uAt: { value: new T.Vector2(pic.y, pic.R) }, uCard: CARD, uOpen: OPEN, uSunAt: SUNAT });
    s.vertexShader = "uniform vec3 uSunAt; uniform vec2 uAt; varying vec2 vU; varying vec4 vWay; varying vec3 vX, vY, vZ;\n" + s.vertexShader.replace("#include <begin_vertex>", `mat3 iw = mat3(instanceMatrix); float is = length(iw[0]); vec3 ce = (instanceMatrix * vec4(0., uAt.x, 0., 1.)).xyz, di = cameraPosition - ce, dn = normalize(di), rx = normalize(vec3(di.z, 0., -di.x) + vec3(1e-5, 0., 0.)), uy = cross(dn, rx), dl = normalize(transpose(iw) * dn);
 vec3 transformed = transpose(iw) * (ce + (rx * position.x + uy * position.y) * uAt.y * is - instanceMatrix[3].xyz) / (is * is); vU = position.xy * .5 + .5;
 float az = atan(dl.x, dl.z) / 6.2831853 * ${ROUND.toFixed(1)}, el = degrees(asin(clamp(dl.y, -1., 1.))), ro = clamp(el < 32. ? (el - 5.) / 27. : 1. + (el - 32.) / 28., 0., 2.999); vWay = vec4(floor(az), fract(az), floor(ro), fract(ro));
 mat3 vm = mat3(viewMatrix); vX = vm * rx; vY = vm * uy; vZ = vm * dn;`)
      /* whether another thing's shadow lies on it is asked once, a little in front of the crown: its own shadow is not meant */ .replace("#include <shadowmap_vertex>", "#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n worldPosition = vec4(ce + uSunAt * uAt.y * is * 1.15, 1.);\n#endif\n#include <shadowmap_vertex>");
    s.fragmentShader = `uniform sampler2D uPic; uniform vec4 uCard; uniform vec2 uOpen; varying vec2 vU; varying vec4 vWay; varying vec3 vX, vY, vZ;\nvec4 side(float i, float j){ return texture2D(uPic, (vec2(mod(i, ${ROUND.toFixed(1)}), j) + clamp(vU, .004, .996)) / vec2(${ROUND.toFixed(1)}, 4.), -.6); }\n` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
 vec4 vw = floor(vWay * vec4(1., 0., 1., 0.) + .5); float fa = smoothstep(.25, .75, vWay.y), fb = smoothstep(.2, .8, vWay.w); vec4 pc = mix(mix(side(vw.x, vw.z), side(vw.x + 1., vw.z), fa), mix(side(vw.x, vw.z + 1.), side(vw.x + 1., vw.z + 1.), fa), fb);
 /* as much of the sky shows between the leaves as in the real tree */ float rim = clamp((pc.a - uOpen.x) / uOpen.y, 0., 1.); if (rim <= 0.) discard; vec3 al = pc.rgb / ${BRIGHT.toFixed(1)}; /* leaves shade each other */ al *= pow(clamp(dot(al, vec3(.3, .59, .11)) / .16, .12, 1.8), .55) * uCard.rgb;
#if NUM_DIR_LIGHTS > 0
 /* with the sun behind it the edge of the crown glows yellow and green, most where the sun stands, and the middle is dark */ { vec2 e = vU * 2. - 1.; vec3 L = directionalLights[ 0 ].direction; float ba = smoothstep(-.35, .7, -dot(vZ, L)), ed = smoothstep(.15, .85, length(e) + .25 * dot(e, vec2(dot(vX, L), dot(vY, L)))) * step(.32, vU.y); al *= mix(vec3(1.), mix(vec3(.86, .86, .76) * mix(.62, 1., smoothstep(.22, .34, vU.y)), vec3(1.58, 1.50, .62), ed), ba); }
#endif
 diffuseColor = vec4(al, rim);`)
      .replace("#include <normal_fragment_begin>", `vec2 cu = vU * 2. - 1.; vec3 normal = normalize(vX * cu.x + vY * cu.y + vZ * sqrt(max(.05, 1. - dot(cu, cu))));
#if NUM_DIR_LIGHTS > 0
 { vec3 L = directionalLights[ 0 ].direction; float a = dot(normal, L); normal = normalize((normal - L * a) + L * uCard.w * max(.32, .60 + .22 * a + .10 * dot(vZ, L))); }
#endif
 vec3 nonPerturbedNormal = normal; float faceDirection = 1.;`); }; m.customProgramCacheKey = () => "likeness"; return m;
}
/* leaves in the light of three rings, trembling in the wind */
function leaves() {
  const m = leafMat(), was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.uWind = WIND; s.vertexShader = "uniform float uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { vec3 w=position*7.; transformed+=vec3(sin(uWind*1.7+w.x+w.y),.5*sin(uWind*2.3+w.z),cos(uWind*1.5+w.z+w.y))*.006*length(position.xz); }");
    const a = s.fragmentShader.indexOf("#include <lights_fragment_begin>"), b = s.fragmentShader.indexOf("#include <lights_fragment_maps>"); s.fragmentShader = s.fragmentShader.slice(0, a) + lightsThrough("true").replace(/diffuseColor\.rgb\*vec3\(1\.1,1\.15,\.5\)/, "vec3(.20,.22,.045)*vK*1.6") + "\n" + s.fragmentShader.slice(b); }; m.customProgramCacheKey = () => "valleyleaf"; return m;
}
export class Grove {
  constructor(scene, small, r) {
    this.scene = scene; this.small = small; this.kinds = Array.from({ length: small ? 3 : 5 }, (_, v) => kind(v, small)); this.still = []; this.at = null; const skin = { map: TX.bark.value, normalMap: TX.barkN.value }, bark = barkMat(skin), lm = leaves(), none = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const bark2 = fading(barkMat(skin)), lm2 = fading(leaves()), quad = new T.PlaneGeometry(2, 2); { const L = leafMat(); for (const k of this.kinds) k.pic = photograph(r, k, bark, L, 256); }
    this.parts = this.kinds.map(k => { const make = (g, m, n, cast, depth, soft) => { /* the same shape, with a number of its own for every tree */ if (soft) { const e = new T.BufferGeometry(); for (const a in g.attributes) e.setAttribute(a, g.attributes[a]); e.setIndex(g.index); share(g, e); e.setAttribute("fade", new T.InstancedBufferAttribute(new Float32Array(n), 1)); g = e; } const o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = cast; o.receiveShadow = m !== none; if (depth) o.customDepthMaterial = depth; /* what only throws a shadow costs nothing in the picture itself */ if (m === none) { let n = 0; o.onBeforeRender = () => { n = o.count; o.count = 0; }; o.onAfterRender = () => { o.count = n; }; } scene.add(o); return o; };
      return { near: [make(k.wood[0], bark, 40, true)], cast: [make(k.mid, none, 40, true, leafDepth)], leaf: [make(k.leaf, lm, 40, false)], far: [make(quad, likeness(k.pic), 1800, false), make(k.far, none, 1800, true, leafDepth)],
        near2: [make(k.wood[0], bark2, 24, true, null, 1)], leaf2: [make(k.leaf, lm2, 24, false, null, 1)], far2: [make(quad, fading(likeness(k.pic)), 160, false, null, 1), make(k.far, none, 160, true, leafDepth, 1)] }; });
    /* seen from everywhere, but the rings of shadows close by may leave them out (world.js) */ for (const q of this.parts) for (const o of [q.far[1], q.far2[1]]) { o.userData.far = 1; let all = 0; o.onBeforeShadow = (r, q, c, eye) => { all = o.count; const k = o.userData.ring, E = this.eyes; if (k && E) o.count = Math.min(all, eye === E[0] ? k[0] : eye === E[1] ? k[1] : all); }; o.onAfterShadow = () => { o.count = all; }; o.frustumCulled = true; o.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); }
    /* the trees right next to you have every leaf, the same ones as when you pick */
    const G = [0, 1, 2, 3].map(k => leafy(k + 1, 12, 1, false, !small)); this.warm = []; /* one triangle without size: a shape without corners would be skipped, and its material not prepared */ const dot = new T.BufferGeometry(); dot.setAttribute("position", new T.BufferAttribute(new Float32Array(9), 3)); dot.setAttribute("normal", new T.BufferAttribute(new Float32Array(9), 3)); this.heroes = Array.from({ length: small ? 1 : 2 }, () => { /* own: the blows this very tree feels (harvest/crew.js) */ const own = { uHit: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)) }, uDir: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 99)) }, uShake: { value: new T.Vector4(0, -99, 0, 0) }, uRoot: { value: 0 } }, fine = swaying(leafMat(), { fixed: "1.", key: "leaf", own }), rind = swaying(bark.clone(), { key: "bark", own }), uF = { value: 1 }, mats = [[rind, fine], [fading(swaying(bark.clone(), { key: "bark", own }), uF), fading(swaying(leafMat(), { fixed: "1.", key: "leaf", own }), uF)]], g = new T.Group(), w = new T.Mesh(new T.BufferGeometry(), rind); w.userData.whole = 1; w.castShadow = w.receiveShadow = true; w.frustumCulled = false; g.add(w); const l = G.map(q => { const o = new T.InstancedMesh(q.clone(), fine, 1850); o.geometry.setAttribute("ao", new T.InstancedBufferAttribute(new Float32Array(1850), 1)); o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }); g.visible = false; g.matrixAutoUpdate = false; scene.add(g); /* prepared at the start, or the first change of a tree would make the picture stop */ for (const [a, b] of [mats[1], ...(this.warm.length ? [] : [mats[0]])]) { const x = new T.Mesh(dot, a), y = new T.InstancedMesh(l[0].geometry, b, 1); y.count = 0; x.frustumCulled = y.frustumCulled = false; x.receiveShadow = y.receiveShadow = true; scene.add(x, y); this.warm.push(x, y); }
      return { g, w, l, own, v: -1, by: null, fade(f) { uF.value = f; const m = mats[f === 1 ? 0 : 1]; if (w.material !== m[0]) { w.material = m[0]; for (const o of l) o.material = m[1]; } } }; });
    this.bark = bark; this.f = new T.Vector3(); this.O = new T.Object3D(); this.c = new T.Color();
  }
  /* the tree you pick has its real shadow only close by. t: where it stands, or null */
  stand(t) { const l = this.outer; if (!t) { if (l) l.forEach(o => { o.count = 0; }); return; } const v = t.v % this.kinds.length; if (!l) this.outer = this.parts.map(q => { const o = new T.InstancedMesh(q.far[1].geometry, q.far[1].material, 1); o.count = 0; o.castShadow = true; o.customDepthMaterial = leafDepth; o.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); o.userData.outer = 1; this.scene.add(o); return o; });
    const O = this.O; O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.ry, 0); O.scale.setScalar(t.s); O.updateMatrix(); this.outer.forEach((o, i) => { o.count = i === v ? 1 : 0; if (i === v) { o.setMatrixAt(0, O.matrix); o.instanceMatrix.needsUpdate = true; } }); }
  /* trees that never change: [x, y, z, size, turn] */
  plant(list) { for (const q of list) this.still.push({ m: null, x: q[0], y: q[1], z: q[2], s: q[3], ry: q[4], v: this.still.length % this.kinds.length }); this.at = null; }
  /* live: trees that can grow and shake, [{x, y, z, s, ry, v, rx, rz}]. Only sorted anew when you have moved or something about them changed */
  draw(cam, live, changed) {
    const p = cam.position, f = cam.getWorldDirection(this.f), a = this.at, far_ = a ? Math.hypot(p.x - a[0], p.z - a[2]) + Math.abs(p.y - a[1]) : 99; const E = this.eyes, e0 = this.eye0 || (this.eye0 = new T.Vector3(1e9)), sun = !E || e0.distanceTo(E[0].position) < 3 && Math.abs(E[0].right - this.reach) < 2; if (!changed && sun && !this.soft && a && far_ < 1.5 && f.x * a[3] + f.y * a[4] + f.z * a[5] > .996) return; this.at = [p.x, p.y, p.z, f.x, f.y, f.z];
    /* what you cannot see is left out: the leaves right away, and further away the coarsest tree does: it has to stay, or its shadow would be missing for a moment when you turn round */ const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .16, O = this.O, n = this.parts.map(q => { const c = {}; for (const k in q) c[k] = 0; return c; });
    /* while you pick, all other trees are simpler: this is the moment when you need every picture there is */ const near = NEAR * (this.busy ? this.small ? .45 : .56 : this.thin ? .7 : this.small ? .65 : 1);
    if (E) { e0.copy(E[0].position); this.reach = E[0].right; } const now = performance.now() / 1000, turn = this.turn = (this.turn || 0) + 1, /* you are somewhere else all at once */ leap = far_ > 9; this.soft = false;
    if (turn === 9) { for (const o of this.warm) this.scene.remove(o); this.warm = []; }
    /* who stands closest */
    const top = []; if (!this.busy) for (const l of [live, this.still]) for (const t of l) { const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z); if (d < ALL) top.push([(this.you ? Math.hypot(t.x - this.you.x, t.z - this.you.z) + d * .1 - (t.busy ? 3 : 0) : d) - (t.lod === "hero" ? .6 : 0), t, d]); } top.sort((a, b) => a[0] - b[0]); top.length = Math.min(top.length, this.heroes.length); /* a second one only if it is really close */ if (top[1] && top[1][2] > (top[1][1].lod === "hero" ? 9.5 : 8.5)) top.length = 1; const best = new Set(top.map(q => q[1]));
    for (const l of [live, this.still]) for (const t of l) t.turn = turn; for (const h of this.heroes) { h.on = false; if (h.by && h.by.turn !== turn) { h.by.hero = null; if (h.by.lod === "hero") h.by.lod = null; /* it has to ask for its leaves again, or it would stay invisible after you have picked it */ h.by.was = null; h.by = null; } }
    const hire = t => { if (t.hero) return true; const free = this.heroes.filter(h => !h.by), h = free.find(h => h.v === t.v) || free[0]; if (!h) return false; h.by = t; t.hero = h; if (h.v !== t.v) this.become(h, t.v); return true; }, fire = t => { if (t.hero) { t.hero.by = null; t.hero = null; } };
    /* draws tree t as k; v: how much of it, see FADE */
    const show = (t, k, e, v, seen) => { const q = this.parts[t.v], c = n[t.v], add = (k, v) => { const l = v === 1 ? q[k] : q[k + "2"], j = v === 1 ? k : k + "2"; if (c[j] >= l[0].instanceMatrix.count) return false; for (const o of l) { o.setMatrixAt(c[j], e); if (v !== 1) o.geometry.attributes.fade.array[c[j]] = v; } if (j === "far") this.rank(l[1], c[j], e); c[j]++; return true; };
      if (k === "hero") { const h = t.hero; if (!h) return; h.on = true; h.fade(v); h.g.matrix.copy(e); h.g.matrixWorldNeedsUpdate = true; } else if (k === "near") { add("near", v); if (seen) add("leaf", v); } else add(k, v); };
    const put = (t, e) => { const d = Math.hypot(t.x - p.x, t.y + 2 - p.y, t.z - p.z), seen = d < 9 || Math.acos(Math.min(1, ((t.x - p.x) * f.x + (t.y + 2 - p.y) * f.y + (t.z - p.z) * f.z) / d)) < half + Math.min(.6, 3.5 / d); if (!seen && d > 160) { t.seen = false; return; }
      let k = best.has(t) ? "hero" : d < near * (t.lod === "near" ? 1.08 : 1) ? "near" : "far"; if (!seen && d > 55) k = "far";
      /* nobody saw it a moment ago, or sees it now: no need to fade */ const once = leap || !seen || !t.seen || t.last !== turn - 1; t.seen = seen; t.last = turn;
      if (once && t.was) { if (t.was === "hero" && t.lod !== "hero") fire(t); t.was = null; } if (t.was && now - t.from > FADE) { if (t.was === "hero") fire(t); t.was = null; }
      if (k !== t.lod && !t.was) { if (k === "hero" && !hire(t)) this.soft = true, k = t.lod === "hero" || !t.lod ? "near" : t.lod; if (k !== t.lod) { if (once) { if (t.lod === "hero") fire(t); } else { t.was = t.lod; t.from = now; } t.lod = k; } }
      const w = t.was, v = w ? Math.min(.99, Math.max(.01, (now - t.from) / FADE)) : 1; if (w) this.soft = true;
      if (t.lod === "hero" || t.lod === "near" || w === "hero" || w === "near") { const c = n[t.v], o = this.parts[t.v].cast[0]; if (c.cast < 40) o.setMatrixAt(c.cast++, e); }
      if (t.veil > .01) return void show(t, t.lod, e, Math.max(.01, 1 - .84 * t.veil), seen); /* in front of you: a veil */ show(t, t.lod, e, v, seen); if (w) show(t, w, e, -v, seen); };
    for (const t of this.still) { if (!t.m) { O.position.set(t.x, t.y, t.z); O.rotation.set(0, t.ry, 0); O.scale.setScalar(t.s); O.updateMatrix(); t.m = O.matrix.clone(); } put(t, t.m); }
    for (const t of live) { O.position.set(t.x, t.y, t.z); O.rotation.set(t.rx || 0, t.ry, t.rz || 0); O.scale.setScalar(t.s); O.updateMatrix(); put(t, O.matrix); }
    for (const h of this.heroes) h.g.visible = h.on;
    this.parts.forEach((q, v) => { for (const k in q) for (const o of q[k]) { o.count = n[v][k]; const F = o.geometry.attributes.fade; if (!o.count && !F) continue; for (const [a, w] of [[o.instanceMatrix, 16], [F, 1]]) if (a && o.count) { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * w); a.needsUpdate = true; } } });
  }
  /* the trees whose shadow can fall into the sharp ring stand at the front of the list, then those of the second one, so that each ring stops after its own: a dozen instead of all the trees of the valley */
  rank(o, i, m) {
    const k = o.userData.ring || (o.userData.ring = [0, 0]), a = o.instanceMatrix.array, E = this.eyes, V = this.v3 || (this.v3 = new T.Vector3()); if (!i) k[0] = k[1] = 0; if (!E) { k[0] = k[1] = i + 1; return; }
    const into = c => { V.setFromMatrixPosition(m).applyMatrix4(c.matrixWorldInverse); const r = c.right + 9; return Math.abs(V.x) < r && Math.abs(V.y) < r; }, swap = (x, y) => { if (x !== y) for (let j = 0; j < 16; j++) { const t = a[x * 16 + j]; a[x * 16 + j] = a[y * 16 + j]; a[y * 16 + j] = t; } };
    if (!into(E[1])) return; swap(i, k[1]); if (into(E[0])) { swap(k[1], k[0]); k[0]++; } k[1]++;
  }
  become(h, v) { const { t, all } = this.kinds[v]; h.v = v; h.w.geometry = this.kinds[v].fine || (this.kinds[v].fine = wood(t)); h.l.forEach((o, k) => { const a = o.geometry.attributes.ao; for (let i = k, j = 0; i < all.M.length; i += 4, j++) { o.setMatrixAt(j, all.M[i]); a.array[j] = all.ao[i]; } a.needsUpdate = o.instanceMatrix.needsUpdate = true; }); }
  get meshes() { return this.parts.flatMap(q => Object.values(q).flat()); }
}
