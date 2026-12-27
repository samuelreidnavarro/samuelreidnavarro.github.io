/* Olival: while you pick, only the tree and the ground around it are drawn for real. Everything further away, the village, the river, the hills, is photographed once
   from the tree into a cube and laid as a soft picture on a rough copy of the land (Samuel, 26 December 2026: "we need 60 FPS across all devices. And we only need the
   tree to be rendered in full detail", "a 2D placeholder", "a depth of field"). The camera then only looks at layer L. The picture is taken again, one side in a picture,
   when the light has changed. Nothing in the valley is hidden or moved for this, so leaving a tree only means looking at everything again. */
import * as T from "./three.full.js?v=382";
const L = 3, FINGERS = matchMedia("(pointer: coarse)").matches, V = new T.Vector3();
export const NEAR = FINGERS ? 17 : 21; /* metres around the tree that are real */

/* only the triangles of a big mesh that come within r of a place; it shares all corners with the big one */
function cut(o, c, r) {
  const g = o.geometry, p = g.attributes.position, ix = g.index && g.index.array, n = g.userData.lod ? g.userData.lod[0][1] : ix ? ix.length : p.count, m = o.matrixWorld.elements, R = r * r, I = [], on = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dx = m[0] * x + m[4] * y + m[8] * z + m[12] - c.x, dz = m[2] * x + m[6] * y + m[10] * z + m[14] - c.z; on[i] = dx * dx + dz * dz < R ? 1 : 0; }
  for (let i = 0; i < n; i += 3) { const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, d = ix ? ix[i + 2] : i + 2; if (on[a] || on[b] || on[d]) I.push(a, b, d); }
  if (!I.length) return null; const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new T.BufferAttribute(p.count < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); q.boundingSphere = new T.Sphere(V.set(c.x, c.y, c.z).clone().applyMatrix4(o.matrixWorld.clone().invert()), r + 14);
  const e = new T.Mesh(q, o.material); e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); e.castShadow = o.castShadow; e.receiveShadow = o.receiveShadow; e.renderOrder = o.renderOrder; e.customDepthMaterial = o.customDepthMaterial; return e;
}
/* only the copies of an instanced mesh that stand within r */
function few(o, c, r) {
  const M = new T.Matrix4(), l = []; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere.radius; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); const e = M.elements; if (Math.hypot(e[12] - c.x, e[14] - c.z) < r + Math.min(6, b * M.getMaxScaleOnAxis())) l.push(i); }
  if (!l.length) return null; if (l.length > o.count * .7) return o; const g = new T.BufferGeometry(), G = o.geometry, own = []; for (const k in G.attributes) { const a = G.attributes[k]; if (a.isInstancedBufferAttribute) own.push([k, a]); else g.setAttribute(k, a); } g.setIndex(G.index); if (G.userData.lod) g.setDrawRange(...G.userData.lod[0]); g.boundingSphere = G.boundingSphere; for (const [k, a] of own) { const z = a.itemSize, w = new a.array.constructor(l.length * z); l.forEach((i, j) => w.set(a.array.subarray(i * z, (i + 1) * z), j * z)); g.setAttribute(k, new T.InstancedBufferAttribute(w, z, a.normalized)); }
  const e = new T.InstancedMesh(g, o.material, l.length), C = o.instanceColor; l.forEach((i, j) => { e.instanceMatrix.array.set(o.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); }); if (C) { e.instanceColor = new T.InstancedBufferAttribute(new Float32Array(l.length * 3), 3); l.forEach((i, j) => e.instanceColor.array.set(C.array.subarray(i * 3, i * 3 + 3), j * 3)); }
  e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); e.castShadow = o.castShadow; e.receiveShadow = o.receiveShadow; e.customDepthMaterial = o.customDepthMaterial; return e;
}
export class Stage {
  constructor(W) {
    this.W = W; this.on = false; this.due = -1; this.g = new T.Group(); this.g.visible = false; W.scene.add(this.g); const S = this.S = Math.floor(Math.min(FINGERS ? 640 : 1024, W.cv.width, W.cv.height));
    this.rt = [0, 1].map(() => new T.WebGLCubeRenderTarget(S, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }));
    this.eye = new T.CubeCamera(.3, 5200, this.rt[0]); this.eye.coordinateSystem = W.r.coordinateSystem; this.eye.updateCoordinateSystem(); this.eye.children.forEach(c => { c.layers.set(0); });
    this.m = new T.ShaderMaterial({ side: T.DoubleSide, fog: false, uniforms: { a: { value: this.rt[0].texture }, b: { value: this.rt[1].texture }, k: { value: 0 }, f: { value: 0 }, c: { value: new T.Vector3() } },
      vertexShader: "uniform vec3 c; varying vec3 d; void main(){ vec4 w = modelMatrix * vec4(position, 1.); d = w.xyz - c; gl_Position = projectionMatrix * viewMatrix * w; }",
      /* five looks a little beside each other: soft like a lens that is set on the tree */
      fragmentShader: "uniform samplerCube a, b; uniform float k, f; varying vec3 d;\nvec3 soft(samplerCube s, vec3 n, vec3 x, vec3 y){ return (textureLod(s, n, 1.).rgb * 2. + textureLod(s, n + x + y * .4, 1.).rgb + textureLod(s, n - x - y * .4, 1.).rgb + textureLod(s, n + y - x * .4, 1.).rgb + textureLod(s, n - y + x * .4, 1.).rgb) / 6.; }\nvoid main(){ vec3 n = normalize(d), x = normalize(cross(n, vec3(.01, 1., .02))) * .0042, y = cross(n, x); vec3 q = k < .001 ? soft(a, n, x, y) : k > .999 ? soft(b, n, x, y) : mix(soft(a, n, x, y), soft(b, n, x, y), k); if (f > 0.) { /* the focus: black and white, as in harvest/mats.js */ vec3 c = pow(q, vec3(2.2)); float l = dot(c, vec3(.3, .59, .11)); q = pow(mix(c, vec3(l * l * .55 + l * .22), f), vec3(1. / 2.2)); } gl_FragColor = vec4(q, 1.);\n}" });
    this.sky = new T.Mesh(new T.SphereGeometry(420, 32, 20), this.m); this.sky.frustumCulled = false; this.land = null; this.put(this.sky); this.g.add(this.sky);
  }
  put(o) { o.traverse(q => q.layers.enable(L)); return o; }
  /* a rough copy of the land from the edge of what is real to the far hills: the picture lies on it, so that it moves rightly when you circle round the tree */
  ground(c) {
    const W = this.W, N = 72, P = [], I = [], rs = []; for (let r = NEAR - 2.5, s = 2.2; r < 330; r += s, s *= 1.17) rs.push(r); rs.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; P.push(x, W.rough(x, z) - (j < 2 ? .35 : .1), z); if (j && i < N) { const k = j * (N + 1) + i, m = k - N - 1; I.push(m, k, m + 1, m + 1, k, k + 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); if (this.land) { this.land.geometry.dispose(); this.land.geometry = g; } else { this.land = new T.Mesh(g, this.m); this.land.frustumCulled = false; this.put(this.land); this.g.add(this.land); }
  }
  /* what is near the tree gets the second layer, or a small copy of it does */
  gather(c) {
    const W = this.W, skip = new Set([this.g, W.guest.g, W.dome, W.ol, W.lay, W.halo, W.glows, W.soft, W.ring, W.units && W.units.g]), S = new T.Sphere(), all = []; for (const m of [W.people, W.rides, W.crowd, W.seekers || new Map(), W.hosts || new Map()]) for (const o of m.values()) skip.add(o); for (const o of W.cars || []) skip.add(o); for (const l of W.locals || []) skip.add(l.o); for (const o of W.kids || []) skip.add(o);
    W.scene.updateMatrixWorld(); const near = o => { const g = o.geometry; let b = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)); S.copy(b).applyMatrix4(o.matrixWorld); return Math.hypot(S.center.x - c.x, S.center.z - c.z) < NEAR + S.radius; };
    const live = new Set([...(W.mead ? [...W.mead.mesh, ...W.mead.fan.flat()] : []), ...W.olives.meshes, W.fl, W.lost, W.flutter]); const go = o => {
      if (skip.has(o) || !o.visible && !live.has(o)) return; if (o.isLight) { o.layers.enable(L); this.mine.push(o); return; }
      if (o.isMesh && !o.isSkinnedMesh) { if (live.has(o) || o.isInstancedMesh && !o.frustumCulled && o.count < 1000) { o.layers.enable(L); this.mine.push(o); } else if (near(o)) all.push(o); } for (const q of o.children) go(q);
    }; for (const o of W.scene.children) go(o); for (const r of W.rests.values()) r.traverse(o => { if (!o.layers.isEnabled(L)) { o.layers.enable(L); this.mine.push(o); } });
    for (const o of all) { const n = o.geometry.userData.lod ? o.geometry.userData.lod[0][1] : (o.geometry.index || o.geometry.attributes.position).count, e = o.isInstancedMesh ? few(o, c, NEAR) : n > 2400 && !Array.isArray(o.material) ? cut(o, c, NEAR) : o; if (!e) continue; e.layers.enable(L); if (e === o) this.mine.push(o); else { e.layers.disable(0); this.copies.push(e); this.g.add(e); } }
  }
  /* one side of the picture. The trees near by are left out, they stand there for real */
  side(i, k) {
    const W = this.W, r = W.r, G = W.olives, c = this.eye.children[i], t = this.rt[k], was = r.shadowMap.autoUpdate, dome = W.dome && W.dome.position.clone(), gone = [W.guest.g, G.outer, W.ol, W.lay, ...[...W.rests.values()]].flat().filter(o => o && o.visible); for (const o of gone) o.visible = false;
    G.zone = { x: this.c.x, z: this.c.z, r: NEAR + 1.5, out: true }; G.at = null; G.draw(c, W.live || [], true); if (W.dome) W.dome.position.copy(this.eye.position); const vis = this.g.visible; this.g.visible = false; const M = W.mead && [...W.mead.mesh, ...W.mead.fan.flat()].filter(o => o.visible); if (M) for (const o of M) o.visible = false;
    this.eye.position.copy(this.p); this.eye.updateMatrixWorld(true); r.shadowMap.autoUpdate = false;
    /* it is drawn on the screen itself, before the real picture of this moment, and copied from there. Into a target of its own every material of the valley would have to be prepared a second time: 55 of them, the game stood still for seconds when you first touched a tree (27 December 2026) */
    { const gl = r.getContext(), S = this.S, pr = r.getPixelRatio(), v = r.getViewport(new T.Vector4()), e = r.toneMappingExposure, col = r.properties.get(t.texture); if (!col.__webglTexture) { r.initRenderTarget(t); } r.setRenderTarget(null); r.toneMappingExposure = e - 10 * Math.floor(e * .1); r.setViewport(0, 0, S / pr, S / pr); r.clear(); r.render(W.scene, c); r.setViewport(v); r.toneMappingExposure = e;
      r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_CUBE_MAP, r.properties.get(t.texture).__webglTexture); gl.copyTexSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, 0, 0, 0, 0, S, S); if (i === 5) gl.generateMipmap(gl.TEXTURE_CUBE_MAP); r.state.unbindTexture(); }
    r.shadowMap.autoUpdate = was; if (dome) W.dome.position.copy(dome);
    for (const o of gone) o.visible = true; if (M) for (const o of M) o.visible = true; this.g.visible = vis; G.zone = this.on ? this.zone : null; G.at = null; if (this.on) G.draw(W.cam, W.live || [], true);
  }
  /* c: the foot of the tree */
  begin(c) {
    this.end(); const W = this.W; this.c = { x: c.x, y: c.y, z: c.z }; this.p = new T.Vector3(c.x, c.y + 4.2, c.z); this.m.uniforms.c.value.copy(this.p); this.mine = []; this.copies = []; this.zone = { x: c.x, z: c.z, r: NEAR + 1.5 }; this.now = 0; this.next = -1; this.m.uniforms.k.value = 0; this.hour = W.sim.hour;
    this.due = 0;
  }
  /* the six sides, the land and what is near, one after the other, so that no picture has to wait long. Then the valley makes way */
  go() {
    const W = this.W, c = this.c, i = this.due++; if (i < 6) return this.side(i, 0); if (i < 7) return this.ground(c); this.due = -1; this.gather(c); this.on = true; W.staged = this; W.olives.zone = this.zone; W.olives.at = null; if (W.mead) W.mead.key = "-";
  }
  end() {
    const W = this.W; this.due = -1; if (!this.on) return; this.on = false; W.staged = null; for (const o of this.mine) o.layers.disable(L); for (const o of this.copies) { this.g.remove(o); o.geometry.setIndex(null); if (o.isInstancedMesh) o.dispose(); } this.mine = []; this.copies = []; this.g.visible = false; W.cam.layers.set(0); W.olives.zone = null; W.olives.at = null; if (W.mead) W.mead.key = "-"; for (const l of W.rings) l.fresh = 0;
  }
  /* before every picture. far: the camera has gone so far away that you want to see the valley itself */
  tick(dt, far) {
    if (!this.on) return; const W = this.W, show = !far; if (show !== this.g.visible) { this.g.visible = show; W.cam.layers.set(show ? L : 0); W.olives.zone = show ? this.zone : null; W.olives.at = null; }
    if (!show) return; W.guest.g.traverse(o => { if (!(o.layers.mask & (1 << L))) o.layers.enable(L); });
    this.m.uniforms.f.value = Math.floor(W.r.toneMappingExposure * .1) * .01; const u = this.m.uniforms.k, d = Math.abs(W.sim.hour - this.hour); if (this.next < 0 && Math.min(d, 24 - d) > 1.1) { this.next = 0; this.hour = W.sim.hour; }
    if (this.next >= 0) { if (this.next < 60) { if (this.next % 10 === 0) this.side(this.next / 10, 1 - this.now); } else { u.value += (this.now ? -1 : 1) * dt / 2; if (u.value <= 0 || u.value >= 1) { u.value = u.value <= 0 ? 0 : 1; this.now = u.value; this.next = -2; } } this.next++; }
  }
}
