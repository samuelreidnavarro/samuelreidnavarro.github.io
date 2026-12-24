/* Olival: the picture. Builds the valley once, then follows the simulation every frame. */
import * as T from "./three.full.js?v=183";
import * as D from "./models.js?v=183";
import { RIDE, HOUSES, KID, KG, HOE, DIG, SOIL } from "./sim.js?v=183";
import * as M from "./people.js?v=183";
import { donkey, trot, hold as holdRope } from "./donkey.js?v=183";
import { Room, ROOMS } from "./rooms.js?v=183";
import { lagarLight } from "./lagar.js?v=183";
import { BigTree, N, U } from "./bigtree.js?v=183";
import { LAMPS, HEADS, horizon } from "./real.js?v=183"; /* the light of the street lamps and the haze */
import * as Q from "./props.js?v=183";
import { RIVER, X0, X1, Z0, Z1, h2, noise, ramp, riverAt, bend, TER, LANE, slot, SLOTS, ROAD, road, STOP, onRoad, PLACE, BRIDGE, height, southern, riverZ, RAIL, SOUTH, VIL, YARD, TOP, level, along, wide, ground, WALL, wallFoot, wallAt, wallZ, CITY, END, WEST, STREET, inCity, VLANE, inWest, pad, MOVE, LAND, flatZ, QUINTA, EAST } from "./map.js?v=183";
import { prepare, SKYV, SKYF, SKY, WIND, TX, LEAF, RINGS, inParts, leafDepth, lightsThrough } from "./real.js?v=183"; import { Grove, seedOf } from "./grove.js?v=183"; import { expo, U as HU, rockMat } from "./harvest/mats.js?h=43"; import { Crew } from "./harvest/crew.js?h=43"; import { rod as rodOf, shaker as shakerOf, heapShape } from "./harvest/tools.js?h=43"; import { stone as pebble, blade } from "./harvest/land.js?h=43"; import { rng } from "./harvest/util.js?h=43";
const groundAt = height, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, S = (s, v) => s[Object.keys(s).find(k => k === v)];
const P = 150, FULL = 600; /* olives drawn on a full tree: far away, and within the render distance */
/* There are no settings for the picture (Samuel, 2026-12-23): it has every pixel of the screen and should run at 60 a second. Sun shadows everywhere */
const SIGHT = 12, FINGERS = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

export class World {
  constructor(canvas, sim) {
    this.cv = canvas; this.sim = sim; this.small = Math.min(innerWidth, innerHeight) < 600;
    this.sunny = true; try { localStorage.removeItem("olival:gfx"); } catch (e) { /* private */ }
    const r = this.r = new T.WebGLRenderer({ canvas, /* smooth edges on every screen: a phone gets two dots for every point, not three, and then steps would show */ antialias: true, powerPreference: "high-performance" }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.CustomToneMapping; /* ACES, with the black and white of the focus in it (harvest/mats.js) */ r.toneMappingExposure = 1; r.shadowMap.autoUpdate = true;
    this.scene = new T.Scene(); this.scene.background = new T.Color("#c5dce2"); this.scene.fog = new T.Fog("#c5dce2", 180, 640); this.cam = new T.PerspectiveCamera(34, 1, .2, 5200);
    this.sky = new T.HemisphereLight("#e6f2ff", "#727858", 0); /* three lights for one sun, each with the shadows of its own ring (real.js) */ this.rings = Array.from({ length: RINGS }, (_, i) => { const l = new T.DirectionalLight("#fff3dc", i ? 0 : 4.6), S = FINGERS ? [1536, 1024, 1024][i] : [4096, 2048, 2048][i]; l.castShadow = true; l.shadow.mapSize.set(S, S); l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; l.shadow.bias = [-.00025, -.0005, -.0009][i]; l.shadow.normalBias = [.02, .08, .35][i]; l.at = new T.Vector3(); /* what is smaller than about two dots of the map leaves no shadow on it */ if (i) { const f = l.shadow.getFrustum(), was = f.intersectsObject, least = i === 1 ? .28 : 1.6; l.tiny = o => { const b = o.boundingSphere || o.geometry.boundingSphere; return !o.isInstancedMesh && !!b && b.radius * o.matrixWorld.getMaxScaleOnAxis() <= least; }; f.intersectsObject = function (o) { /* trees further off than the first two rings reach */ if (o.userData.far && l.shadow.camera.right < 56 || o.userData.close) return false; return was.call(this, o) && !l.tiny(o); }; } return l; }); this.sun = this.rings[0]; this.rings[2].parts = inParts(this.r, this.scene, this.rings[2].shadow, 26, this.rings[2].tiny);
    this.fill = new T.DirectionalLight("#9ec4ee", .34); this.scene.add(this.sky, ...this.rings, ...this.rings.map(l => l.target), this.fill);
    this.look = { x: this.small ? -42 : -38, z: this.small ? -50 : -53, d: this.small ? 50 : 54, yaw: .32, pitch: .74, lift: 1 }; this.to = { ...this.look }; this.t = 0; this.col = new T.Color(); this.col2 = new T.Color(); this.v = new T.Vector3(); this.sunDir = new T.Vector3(.5, .7, .4).normalize(); this.moonDir = new T.Vector3(-.5, .5, .3).normalize(); this.people = new Map(); this.rides = new Map(); this.crowd = new Map(); this.shake = new Float32Array(SLOTS); this.dirty = true; this.spin = 0;
    this.solid = []; this.rests = new Map(); this.hung = new Map(); this.guest = null; }
  /* builds the valley piece by piece. After every piece tell(0 to 1) shows how far it is; the numbers are the share of the time each one takes */
  async build(tell) {
    const l = [[21, () => prepare(this.r, FINGERS)], [2, () => this.skyDome()], [15, () => this.land()], [5, () => this.far()], [2, () => this.water()], [4, () => this.roads()], [14, () => this.walls()], [20, () => this.town()], [2, () => this.across()], [8, () => this.green()], [8, () => this.grove()], [7, () => this.things()], [2, () => { this.wildlife(); this.softShadows(); this.shadows(this.sunny); }], [6, () => { this.pieces(); this.lots(); this.size(); this.lanterns(); }]], all = l.reduce((a, q) => a + q[0], 0); let n = 0;
    for (const [k, f] of l) { f(); n += k; await tell(n / all); }
  }
  /* the first picture, without drawing it: then the chip prepares all materials side by side, while the bar still moves */
  async ready() { this.dry = true; this.frameAt(1 / 60, 1); this.dry = false; this.asked = true; const c = this.r.compileAsync && this.r.compileAsync(this.scene, this.cam).catch(() => {}); if (c) await Promise.race([c, new Promise(ok => setTimeout(ok, 12000))]); }
  /* real shadows from the sun, or soft spots */
  shadows(sun) { this.r.shadowMap.enabled = sun; this.soft.visible = !sun; }
  /* Aims at 60 pictures a second; 50 on his phone is fine for Samuel. When it stays under 46 for some seconds, something gives way: first grass, then dots, then the shadow maps get coarser.
     The shadows never go (Samuel: "shadows are unmissable") and are never renewed less often than the picture: that stutters as soon as you move. If all of it together does not help, the device itself shows
     fewer pictures (an iPhone in Low Power Mode shows 30), and everything comes back */
  pace(dt) {
    if (dt > .09 || dt <= 0) return; this.fps = (this.fps || 60) * .97 + .03 / Math.max(dt, .004); this.late = (this.late || 0) * .985 + (this.fps < 46 ? .015 : 0);
    const n = this.less || 0; if (n < 0 || this.late < .5 || this.t < (this.paceAt || (this.paceAt = this.t + 4))) return;
    if (!n) this.was = this.fps; this.late = .2; this.paceAt = this.t + 4;
    if (n >= 3) { if (this.fps < this.was * 1.12) { this.lighter(0); this.less = -1; } else this.paceAt = 1e9; return; } this.less = n + 1; this.lighter(this.less);
  }
  lighter(n) {
    const thin = k => { this.thin = k; if (this.mead) this.mead.key = "-"; };
    if (n === 0) { thin(1); this.dim = 1; this.soften = 1; this.size(); this.dots(1); }
    if (n === 1) thin(.45);
    if (n === 2) { this.soften = .8; this.size(); this.olives.thin = true; this.olives.at = null; }
    if (n === 3) { this.soften = .62; this.dim = .7; this.size(); this.dots(.67); }
  }
  /* finer or coarser shadow maps */
  dots(k) { for (const l of this.rings) { const s = l.shadow, S = Math.round((l.full = l.full || s.mapSize.x) * k); if (s.mapSize.x === S) continue; s.mapSize.set(S, S); if (s.map) { s.map.dispose(); s.map = null; } if (l.parts) l.parts.drop(); l.fresh = 0; } }
  /* walls, streets and other big things that throw shadows, cut into squares, so that neither the picture nor the shadow map has to draw the whole valley */
  pieces() { const l = []; this.scene.traverse(o => { if (!o.isMesh || o.userData.whole || o.isInstancedMesh || o.isSkinnedMesh || !o.castShadow || (o.parent && o.parent.userData.lots)) return; const g = o.geometry; if ((g.index || g.attributes.position).count < 9000) return; g.computeBoundingSphere(); if (g.boundingSphere.radius > 30) l.push(o); }); for (const o of l) D.chop(o);
    this.scene.traverse(o => { if (o.isMesh && o.castShadow && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.whole && !o.userData.bones && o.geometry.attributes.color) D.coarse(o); }); }
  /* what stands in lots (D.scatter, D.spread) is drawn only as far as you can see it: grass 120 metres, the rest until it is lost in the haze */
  lots() {
    this.lot = []; for (const g of this.scene.children) if (g.userData.lots) for (const c of g.children) { const b = c.isInstancedMesh ? (c.computeBoundingSphere(), c.boundingSphere) : (c.geometry.computeBoundingSphere(), c.geometry.boundingSphere); this.lot.push([c, b.center.x + g.position.x, b.center.z + g.position.z, b.radius, this.plants.includes(c) ? 120 : 0]); }
  }
  lotTick() { const p = this.cam.position, far = this.scene.fog.far; for (const q of this.lot) q[0].visible = Math.hypot(q[1] - p.x, q[2] - p.z) - q[3] < (q[4] || far); }
  /* the height of the land for the camera, which asks hundreds of times in every picture: remembered on a grid of half metres */
  rough(x, z) {
    const NX = 1400, g = this.grid2 || (this.grid2 = new Float32Array(NX * 800).fill(NaN)), u = clamp((x - X0) * 2, 0, NX - 2), v = clamp((z - Z0) * 2, 0, 798), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, at = (i, j) => { const k = j * NX + i, h = g[k]; return h === h ? h : g[k] = this.lie(X0 + i / 2, Z0 + j / 2); };
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }
  size() { const e = this.eye; const w = this.cv.clientWidth || innerWidth, h = this.cv.clientHeight || innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(Math.min(2, devicePixelRatio || 1) * (this.soften || 1)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = e ? e.tap ? (w < h ? 46 : 38) : (e.first ? (w < h ? 78 : 64) : w < h ? 62 : 48) : w < h ? 44 : 34; this.cam.updateProjectionMatrix(); }

  /* ---- the sky: cel-shaded Douro gradient, moving sun & moon, stars and painterly stepped clouds ---- */
  skyDome() {
    const u = { t: { value: 0 }, env: { value: 0 }, fx: { value: 1 }, sun: { value: new T.Vector3(.5, .6, .4) }, moon: { value: new T.Vector3(-.5, .5, .3) } }, mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: SKYV, fragmentShader: SKYF }); this.sm = mat;
    this.dome = new T.Mesh(new T.SphereGeometry(4900, 48, 24), mat); this.dome.frustumCulled = false; this.dome.renderOrder = 5; /* after everything else, so that only the free sky is worked out */ this.scene.add(this.dome);
    /* the light that comes from the whole sky: a small picture of it, made anew as the sun moves */
    const e = mat.clone(); e.uniforms.env.value = 1; this.envMat = e; this.envScene = new T.Scene(); this.envScene.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), e)); this.pm2 = new T.PMREMGenerator(this.r);
  }
  skyLight() {
    if (this.envSun && this.envSun.distanceTo(this.sunDir) < (FINGERS ? .024 : .012)) return; this.envSun = (this.envSun || new T.Vector3()).copy(this.sunDir); const u = this.envMat.uniforms; u.sun.value.copy(this.sunDir); u.moon.value.copy(this.moonDir);
    const tm = this.r.toneMapping; this.r.toneMapping = T.NoToneMapping; const was = this.env; this.env = this.pm2.fromScene(this.envScene, 0, .1, 100, { size: 128 }); this.r.toneMapping = tm; this.scene.environment = this.env.texture; if (was) was.dispose();
  }
  /* ---- the ground ---- */
  land() {
    const sx = 1.6, sz = 1.4, nx = Math.round((X1 - X0) / sx), nz = Math.round((Z1 - Z0) / sz), p = new Float32Array((nx + 1) * (nz + 1) * 3), id = []; this.grid = { sx, sz, nx, nz };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * sx, k = (j * (nx + 1) + i) * 3; let z = Z0 + j * sz, y = height(x, z);
      /* at a terrace wall the ground runs level up to the stones and starts again at their foot, so that no ditch shows behind them */
      if (x > TER.x0 - 2 && x < LANE - 3.6) { const q = (TER.z + bend(x) - z) / TER.step - .855, n = Math.round(q), zc = TER.z - (n + .855) * TER.step + bend(x), d = z - zc; if (n >= -1 && n < TER.n) { if (d < 0 && d > -1.8) { y = height(x, Math.min(z, zc - .32)); if (d > -sz) z = zc - .12; } else if (d >= 0 && d <= sz) { y = height(x, zc + .06); z = zc + .12; } } }
      /* the ground lies a little lower under a road, so that it never shows through */
      const rd = onRoad(x, z).d, wd = rd < 4 ? wide(along(x, z)) : 0; if (rd < 2.6 + wd) y -= .14 * (1 - ramp(1.3 + wd, 2.6 + wd, rd)); else if (Math.abs(x - LANE) < 2.4 && z < TER.z + 2 && z > TER.z - TER.n * TER.step - 1) y -= .12 * (1 - ramp(1.2, 2.4, Math.abs(x - LANE)));
      p[k] = x; p[k + 1] = y; p[k + 2] = z; if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; id.push([a, b, c, d]); } }
    const Y = i => p[i * 3 + 1], tri = id.flatMap(([a, b, c, d]) => Math.abs(Y(a) - Y(d)) < Math.abs(Y(b) - Y(c)) ? [a, c, d, a, d, b] : [a, c, b, b, c, d]);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); { const gr = new Float32Array(p.length / 3); for (let i = 0; i < gr.length; i++) gr[i] = this.contours(p[i * 3], p[i * 3 + 2], p[i * 3 + 1]); g.setAttribute("grove", new T.BufferAttribute(gr, 1)); g.setAttribute("sunlit", new T.BufferAttribute(new Float32Array(p.length / 3).fill(1), 1)); } g.setAttribute("color", new T.BufferAttribute(new Float32Array(p.length), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(tri), 1)); g.computeVertexNormals(); this.ground = new T.Mesh(g, D.earth);
    /* drawn in squares that share their points, so that what lies behind you costs nothing */
    { const C = 54, m = new Map(); for (let i = 0; i < tri.length; i += 3) { const a = tri[i], k = Math.floor((a % (nx + 1)) / C) * 99 + Math.floor(Math.floor(a / (nx + 1)) / C); let l = m.get(k); if (!l) m.set(k, l = []); l.push(a, tri[i + 1], tri[i + 2]); }
      for (const l of m.values()) { const q = new T.BufferGeometry(); for (const n of ["position", "normal", "color", "grove", "sunlit"]) q.setAttribute(n, g.attributes[n]); q.setIndex(new T.BufferAttribute(new Uint32Array(l), 1)); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of l) for (let n = 0; n < 3; n++) { const v = p[i * 3 + n]; if (v < lo[n]) lo[n] = v; if (v > hi[n]) hi[n] = v; } const c = new T.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2); q.boundingSphere = new T.Sphere(c, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2); const o = new T.Mesh(q, D.earth); o.receiveShadow = o.castShadow = true; o.userData.whole = 1; this.scene.add(o); } }
    this.paint();
  }
  /* the height of the ground exactly as it is drawn, triangle by triangle: for things as small as an olive */
  lay_(x, z) {
    const { sx, sz, nx, nz } = this.grid, p = this.ground.geometry.attributes.position.array, i = clamp(Math.floor((x - X0) / sx), 0, nx - 1), j = Math.floor((z - Z0) / sz), Y = k => p[k * 3 + 1]; let best = -1e9;
    const tri = (a, b, c) => { a *= 3; b *= 3; c *= 3; const x0 = p[a], z0 = p[a + 2], x1 = p[b] - x0, z1 = p[b + 2] - z0, x2 = p[c] - x0, z2 = p[c + 2] - z0, d = x1 * z2 - x2 * z1; if (Math.abs(d) < 1e-6) return; const u = ((x - x0) * z2 - x2 * (z - z0)) / d, v = (x1 * (z - z0) - (x - x0) * z1) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0002) return; best = Math.max(best, p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v); };
    for (let k = Math.max(0, j - 2); k <= Math.min(nz - 1, j + 2); k++) { const a = k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.abs(Y(a) - Y(d)) < Math.abs(Y(b) - Y(c))) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); } }
    return best > -1e8 ? best : height(x, z);
  }
  /* ---- you pick: the tree you stand at becomes the tree of harvest/, with every leaf and every olive, and the valley goes on around it. What harvest() needs to know about the place.
     All its things hang in one group at the foot of the tree. i: which tree, me: where you stand and look, body: you ---- */
  invite(i, me, body) {
    const q = this.slots[i], g = new T.Group(), p = g.position.set(q.x, q.y - .05, q.z); g.visible = false; this.scene.add(g); const old = this.rests.get(+i);
    const G = { i: +i, g, on: false, api: null, focus: 0 };
    G.host = { R: this.r, cv: this.cv, group: g, height: (x, z) => this.lay_(x + p.x, z + p.z) - p.y, size: this.scale(this.sim.s.trees[i]), turn: q.ry, bark: this.olives.bark, rock: { normalMap: TX.rockN.value }, wood: { map: TX.wood.value, normalMap: TX.woodN.value }, at: { x: me.x - p.x, z: me.z - p.z, yaw: me.yaw, pitch: -me.pitch }, focus: f => { G.focus = f; }, tall: 1.83 * ((body.userData && body.userData.size) || 1) - .07,
      /* from behind you the farm's own camera looks, so that nothing jumps when you begin or stop. m: where you stand and look; gives the camera back, in the valley's places */
      sight: (m, dt, above) => { const e = this.eye || (this.eye = {}); Object.assign(e, { x: m.x + p.x, y: m.y + p.y, z: m.z + p.z, yaw: m.yaw, pitch: -m.pitch, d: me.d, first: false, tap: !!above, hosted: true, talk: false, drive: 0, ahead: 0, room: "", face: null, fovBoost: 0, dir: 0 }); if (above) { Object.assign(e, { yaw: above.turn, pitch: above.tilt, d: me.td = above.d }); } this.sight(dt); const t = this.w < this.h, f = above ? t ? 46 : 38 : t ? 62 : 48; G.now = e.now; return { p: this.v.copy(this.cam.position).sub(p), q: this.cam.quaternion, fov: f, near: e.now }; }, zoom: k => { me.d = clamp(me.d * k, 2.6, 16); },
      ready: async () => { this.uncrew(+i); if (this.r.compileAsync) await this.r.compileAsync(g, this.cam, this.scene).catch(() => {}); if (old) this.unrest(+i); this.guest = G; G.on = g.visible = true; g.add(body); body.position.sub(p); body.visible = true; this.dirty = true; this.meadow_(p, HU.uNet.value); } }; G.you = me;
    return G;
  }
  /* you stop: the tree is one of many again. What lies on the ground stays there: the net with every olive on it */
  farewell(G, l, body, spread) {
    const p = G.g.position; if (body.parent === G.g) { this.scene.add(body); body.position.add(p); } if (this.guest === G) this.guest = null; G.on = false; this.scene.remove(G.g); this.cam.near = .2; this.cam.updateProjectionMatrix(); this.dirty = true; this.sig = -1;
    if (!l) { this.meadow_(null); return; } const { net, B } = l, r = new T.Group(); r.position.copy(p); for (let k = 0; k < B.N; k++) if (!B.st[k]) { B.st[k] = 5; B.put(k); } B.flush(); B.om.castShadow = false; r.idle = !spread; if (!spread) this.meadow_(null); r.add(net.mesh, B.om, B.lm, B.tm, ...(l.stay || [])); r.net = spread ? HU.uNet.value : 0; { const a = new Uint8Array(B.N); for (let k = 0; k < B.N; k++) a[k] = l.up[k]; this.hung.set(G.i, { a }); } this.scene.add(r); this.rests.set(G.i, r); for (const k of this.rests.keys()) if (this.rests.size > 4) this.unrest(k);
  }
  unrest(i) { const r = this.rests.get(i); if (!r) return; this.rests.delete(i); this.scene.remove(r); r.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); if (this.pressed === r.net) this.meadow_(null); }
  /* the grass lies flat below the net */
  meadow_(p, tex) { const u = this.mead && this.mead.tree; this.pressed = tex || null; if (u) u.value.set(p ? p.x : 0, p ? p.z : 0, p ? 1 : 0); }
  /* while you pick, the harvest says where you look from */
  hosted(dt) {
    const { api: a, g } = this.guest, m = a.me, l = a.cam, p = g.position, hold = a.view === "hold", c = this.cam, e = this.eye || (this.eye = {}), at = { x: m.x + p.x, z: m.z + p.z, yaw: hold ? a.look.turn : m.yaw, pitch: hold ? a.look.tilt : -m.pitch };
    c.up.set(0, 1, 0); c.position.copy(l.position).add(p); c.quaternion.copy(l.quaternion); c.fov = l.fov; c.near = hold ? .2 : .06; this.slide(0, dt); c.updateProjectionMatrix(); c.updateMatrixWorld();
    Object.assign(this.guest.you, { x: at.x, z: at.z, y: m.y + p.y, yaw: at.yaw }); /* the map and what you hear go along */ Object.assign(e, at, { y: m.y + p.y, h: m.eye, first: a.view === "first", tap: hold, d: hold ? a.look.d : this.guest.you.d, now: this.guest.now || 3, room: "", face: null, talk: false, drive: 0, ahead: 0 }); Object.assign(this.look, at, { y0: e.y, d: 8, lift: 1 }); Object.assign(this.to, at, { d: 8, lift: 1 });
  }
  /* how much of an old olive grove with tracks along the contours is here, 0 to 1 */
  contours(x, z, y) {
    if (y < 3 || (x > TER.x0 - 9 && x < LANE + 6 && flatZ(x, z) > TER.z - TER.n * TER.step - 8 && flatZ(x, z) < TER.z + 10) || Math.hypot(x - 8 - YARD[0], z + 11 - YARD[1]) < 30 || Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) < 52 || inCity(x, z, 1.12) || inWest(x, z, 1.2)) return 0;
    if (x > 86 + MOVE.vine[0] && x < 134 + MOVE.vine[0] && z > -76 && z < -24 || southern(x, z) && this.vines(x, z)) return 0;
    return ramp(.36, .5, noise(x * .015 + 70, z * .015 + 20)) * ramp(3.6, 7, onRoad(x, z).d);
  }
  /* the land goes on beyond the valley you can walk in: hills with scrub and old terraces, the river between them, mountains behind */
  far() {
    const w = X1 - X0, d = Z1 - Z0, ax = n => { const l = []; for (let i = -n; i <= n; i++) { const t = i / n; l.push(Math.sign(t) * (260 * Math.abs(t) + 3300 * Math.pow(Math.abs(t), 3.2))); } return l; }, U1 = ax(FINGERS ? 80 : 120), cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, xs = [...new Set([...U1.map(u => cx + u * (u < 0 ? 1 : 1)), X0, X1])].sort((a, b) => a - b), zs = [...new Set([...U1.map(u => cz + u), Z0, Z1])].sort((a, b) => a - b);
    /* the river runs on from both ends in long bends */
    const A = RIVER[0], A2 = RIVER[1], B = RIVER[RIVER.length - 1], B2 = RIVER[RIVER.length - 2], run = (p, q, k) => { let a = Math.atan2(p[1] - q[1], p[0] - q[0]), x = p[0], z = p[1]; const l = [[x, z]]; for (let i = 0; i < 60; i++) { a += Math.sin(i * .35 + k) * .10; x += Math.cos(a) * 70; z += Math.sin(a) * 70; l.push([x, z]); } return l; }, L1 = run(A, A2, 1), L2 = run(B, B2, 2.4), dist = (x, z) => { let m = 1e9; for (const L of [L1, L2]) for (let i = 1; i < L.length; i++) { const [px, pz] = L[i - 1], ex = L[i][0] - px, ez = L[i][1] - pz, t = clamp(((x - px) * ex + (z - pz) * ez) / (ex * ex + ez * ez), 0, 1), q = Math.hypot(px + ex * t - x, pz + ez * t - z); if (q < m) m = q; } return m; };
    const fb = (x, z) => noise(x, z) * .5 + noise(x * 2.1 + 9, z * 2.1) * .27 + noise(x * 4.3, z * 4.3 + 5) * .15 + noise(x * 9.1, z * 9.1) * .08, high = (x, z) => {
      const ex = clamp(x, X0, X1), ez = clamp(z, Z0, Z1), out = Math.hypot(x - ex, z - ez); if (!out) return height(x, z) - 6; const edge = height(ex, ez), rv = dist(x, z), rid = 1 - Math.abs(2 * fb(x / 520 + 40, z / 520 + 40) - 1), up = 26 + 150 * fb(x / 700 + 60, z / 700 + 60) * ramp(0, 700, out) + 170 * rid * ramp(60, 900, out) + 330 * ramp(900, 3000, out) * fb(x / 1300 + 30, z / 1300 + 30), h = lerp(edge, up, ramp(0, 230, out));
      return lerp(-3, h, ramp(13, 40 + Math.min(430, out * 1.3), rv)) - (out < 1 ? .4 : 0); };
    const nx = xs.length, nz = zs.length, pos = [], id = [], uv = []; for (const z of zs) for (const x of xs) { pos.push(x, high(x, z), z); uv.push(x / 90, z / 90); }
    for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) { if (xs[i] <= X1 && xs[i - 1] >= X0 && zs[j] <= Z1 && zs[j - 1] >= Z0) continue; const k = j * nx + i; id.push(k, k - nx, k - 1, k - 1, k - nx, k - nx - 1); }
    /* no crack where the two lands meet: along the seam the heights are the same, and the outer land has a hem */
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; if (xs[i] >= X0 && xs[i] <= X1 && zs[j] >= Z0 && zs[j] <= Z1) pos[k + 1] = height(xs[i], zs[j]) - .05; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ roughness: 1 }); m.onBeforeCompile = s => { s.uniforms.tB = TX.bush; s.uniforms.tBN = TX.bushN; s.uniforms.dice = D.DICE; s.uniforms.uSun = { value: this.sunDir }; s.vertexShader = "varying vec3 vP, vG;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vP=position; vG=normal;"); s.fragmentShader = "varying vec3 vP, vG; uniform sampler2D tB, tBN, dice; float s2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(dice,(i+f+.5)/256.,0.).r; } vec3 hn; uniform vec3 uSun; float one(vec2 i){ return textureLod(dice,(floor(i)+.5)/256.,0.).r; }\n      /* one tree in every square of S metres, or none: which way its side looks (xy), its shadow (z) and whether it is here (w). A tree stands up, so it is looked for at two heights along the line of sight: eye = metres sideways for every metre above the slope */\n      vec4 trees(vec2 p,float S,float many,float R,vec2 sun,vec2 eye){ if(many<=.01) return vec4(0.); vec4 o=vec4(0.); for(int k=0;k<3;k++){ vec2 u=(k==0?p+sun*S*.5:p+eye*S*R*(k==1?.5:1.25))/S,i=floor(u); float r=one(i+3.),z=R*(.62+.38*one(i+19.)); if(one(i+41.)>many) continue; vec2 e=(fract(u)-.5-(vec2(r,one(i+71.))-.5)*(1.-2.*R)*.9)/z; float l=length(e); if(k==0) o.z=1.-smoothstep(.6,1.1,l); else { float h=1.-smoothstep(.72,1.02,l); if(h>=o.w){ o.xy=e*.55; o.w=h; } } } return o; }\n" + s.fragmentShader.replace("#include <color_fragment>", `
      vec2 p=vP.xz; float d=length(vViewPosition); vec4 a=texture2D(tB,p/23.), b=texture2D(tB,mat2(.8,.6,-.6,.8)*p/67.); float nr=1.-smoothstep(200.,900.,d), up=normalize(vG).y, m1=s2(p/170.)*.6+s2(p/57.)*.4, m2=s2(p/19.)*.6+s2(p/8.)*.4, m3=s2(p/330.+11.);
      /* dry grass and scrub, woods of oak and pine, bare rock where it is steep */
      vec3 c=mix(vec3(.215,.180,.105),vec3(.120,.124,.058),smoothstep(.3,.7,m1*.6+m2*.4)); c*=mix(1.,.45+(a.g+b.g)*4.2,.35+.45*nr); float wd=smoothstep(.50,.56,m3*.55+m1*.30+m2*.22); vec2 bump=vec2(0.);
      /* the slopes are cut up into fields: groves of olive trees, terraces of vines, fallow land. Walls and hedges run between them */
      vec2 q=p+vec2(s2(p/38.),s2(p/38.+9.))*46., fi=floor(q/105.), ff=fract(q/105.), nb=vec2(0.); float f1=9., f2=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g_=vec2(x,y), o=g_+vec2(one(fi+g_),one(fi+g_+31.))*.8+.1-ff; float l=dot(o,o); if(l<f1){ f2=f1; f1=l; nb=fi+g_; } else if(l<f2) f2=l; }
      float kind=one(nb+57.), tint=one(nb+83.), w_=max(length(dFdx(p)),length(dFdy(p))), edge=sqrt(f2)-sqrt(f1), free=(1.-wd)*smoothstep(.70,.80,up), flat_=smoothstep(.992,.97,up);
      vec3 straw=mix(vec3(.275,.225,.125),vec3(.165,.165,.075),tint)*(.75+.5*m2);
      /* terraces: a pale wall in every one of them, its shadow above, rows of vines or grass on the step */
      float st=mix(3.6,5.4,tint), hy=(vP.y+1.8*(s2(p/22.)-.5))/st, wy=fwidth(hy), l=fract(hy), fine=1.-smoothstep(.16,.45,wy); float wall=smoothstep(.0,.08,l)*(1.-smoothstep(.20,.28,l)), row=.5+.5*sin((l-.3)*6.283*3.)*(1.-smoothstep(.05,.16,wy));
      vec3 vine=mix(vec3(.200,.095,.035),mix(vec3(.225,.155,.050),vec3(.110,.115,.045),step(.55,tint)),smoothstep(.2,.8,one(nb+11.)))*(.65+.7*s2(p/3.1)); vec3 step_=mix(straw*.9,vine,row*.8); step_=mix(step_,vec3(.255,.225,.170),wall*.75); step_*=1.-.45*smoothstep(.86,1.,l); vec3 vines=mix(mix(straw,vine,.45)*.92,step_,fine);
      vec3 grove=mix(straw,mix(straw,vec3(.215,.19,.13),wall*.6)*(1.-.3*smoothstep(.88,1.,l)),fine*flat_);
      float isV=step(kind,.36)*flat_, isO=step(.36,kind)*step(kind,.72); c=mix(c,vines,isV*free); c=mix(c,grove,isO*free); c=mix(c,straw*(.6+(a.g+b.g)*2.2),step(.86,kind)*free);
      /* trees: olives in rows, single oaks and bushes anywhere, woods where they stand close. Every one has a lit side and lies in front of its shadow */
      vec3 toE=normalize(cameraPosition-vP); vec2 eye=toE.xz/max(.16,dot(toE,normalize(vG))); mat2 M1=mat2(.8,.6,-.6,.8), M2=mat2(.6,-.8,.8,.6); vec2 sun=uSun.xz/max(.22,uSun.y)*.62; vec4 T1=trees(p,7.6,.93*isO*free,.33,sun,eye), T2=trees(p*M1,13.,(.16+.5*smoothstep(.10,.02,edge))*free+.9*smoothstep(.1,.6,wd),.36,sun*M1,eye*M1), T3=trees(p*M2+5.,8.3,.95*wd,.44,sun*M2,eye*M2);
      float s7=1.-smoothstep(1.6,4.6,w_), s13=1.-smoothstep(2.8,8.,w_); vec3 gO=vec3(.088,.098,.058), gT=vec3(.052,.064,.026)*(.7+.7*m2);
      c=mix(c,vec3(.040,.046,.020),wd*.85); c*=1.-.62*T1.z*s7; c*=1.-.62*T2.z*s13; c=mix(c,gO*.85+c*.3,isO*free*.36*(1.-s7)); c=mix(c,gT,wd*.85*(1.-s7));
      c=mix(c,gT*1.15,T3.w*s7); bump+=T3.xy*T3.w*s7; c=mix(c,gO*(.75+.5*T1.w),T1.w*s7); bump+=T1.xy*T1.w*s7; c=mix(c,gT,T2.w*s13); bump+=T2.xy*mat2(.8,-.6,.6,.8)*T2.w*s13;
      float ro=smoothstep(.80,.68,up+.12*(m2-.5)); c=mix(c,vec3(.20,.175,.14)*(.55+.9*s2(vec2(p.x+p.y,vP.y*3.)/9.)),ro*.85);
      /* gullies that the mesh is too coarse for */
      { float e=5., g0=s2(p/41.)+.45*s2(p/17.); vec2 gu=vec2(g0-s2((p+vec2(e,0.))/41.)-.45*s2((p+vec2(e,0.))/17.),g0-s2((p+vec2(0.,e))/41.)-.45*s2((p+vec2(0.,e))/17.)); bump+=gu*1.5*(1.-smoothstep(7.,26.,w_)); }
      diffuseColor.rgb=c; hn=vec3(bump*1.5,0.)+(texture2D(tBN,p/23.).xyz*2.-1.)*nr*.45;`).replace("#include <normal_fragment_maps>", "normal=normalize(normal+(viewMatrix*vec4(hn.x,0.,hn.y,0.)).xyz*.6);"); }; m.customProgramCacheKey = () => "farland";
    const o = new T.Mesh(g, m); o.receiveShadow = true; o.userData.whole = 1; this.scene.add(o); this.hills = [o];
  }
  paint() {
    const g = this.ground.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, k = new T.Color(), m = new T.Color(), own = this.sim.s.terr, se = this.sim.season || 0;
    this.lastSeason = se;
    const PAL = [
      /* the colours of the land come from Samuel's photo of the Douro in December: olive green, dry straw, ochre earth */
      ["#8b935a", "#bfae7c", "#667044", "#a08a62", "#9a9665", "#7a844d", "#a39c68"], /* Autumn */
      ["#87935a", "#b0a57c", "#5f6c44", "#93815c", "#8b8f5a", "#73804c", "#989667"], /* Winter: fresh grass between the dry */
      ["#84a048", "#aead5a", "#5f8040", "#b08c5c", "#97a452", "#75944a", "#9aa854"], /* Spring */
      ["#a89a5a", "#cdb06e", "#7c7d48", "#b88f60", "#b8a05e", "#98905a", "#bda566"]  /* Summer: straw */
    ][se];
    D.VERGE.value.set(PAL[0]); const yard = (n, a, b, c2, d, q) => [a + MOVE[n][0], b + MOVE[n][1], c2 + MOVE[n][0], d + MOVE[n][1], q];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n.getY(i), v = noise(x * .08, z * .08), f = h2(Math.round(x * 3), Math.round(z * 3)); k.set(PAL[0]).lerp(m.set(PAL[1]), ramp(.35, .75, v)).lerp(m.set(PAL[2]), ramp(.58, .9, noise(x * .025 + 5, z * .025)));
      /* dry, pale soil shows through between the trees of the groves */
      const gv = g.attributes.grove.getX(i); if (gv > 0) k.lerp(m.set(["#b08f62", "#9c8560", "#ab935f", "#bf9c68"][se]), gv * (.45 + .35 * noise(x * .06 + 3, z * .06)) * ramp(.99, .95, up) || gv * .5 * (up < .97));
      if (up < .8) k.lerp(m.set("#8f7a56"), ramp(0, 1, (.8 - up) * 3.5) * .72); if (y < 1.5) k.lerp(m.set("#b59f72"), ramp(1.5, .6, y) || 1 - ramp(.6, 1.5, y));
      let ao = 1;
      if (x > TER.x0 - 2 && x < LANE - 3 && flatZ(x, z) < TER.z + 3 && flatZ(x, z) > TER.z - TER.n * TER.step - 1) { const u = (TER.z - (z - bend(x))) / TER.step, t = Math.floor(u), frac = u - t; if (t >= 0 && t < TER.n) { if (own.includes(level(t))) k.set(PAL[3]).lerp(m.set(PAL[4]), .45 + .55 * ramp(.2, .6, v)); else k.set(PAL[5]).lerp(m.set(PAL[6]), v); if (frac > .72 && frac < .95) ao *= .86; } }
      if (Math.abs(x - LANE) < 2.4 && z < TER.z + 2 && z > TER.z - TER.n * TER.step - 3) k.set("#bd9d6c");
      if (Math.hypot(x - 8 - YARD[0], z + 11 - YARD[1]) < 21 && x > LANE + 1) k.lerp(m.set("#c0a577"), .74);
      if (Math.hypot((x - 74 - VIL[0]) / 38, (z + 6 - VIL[1]) / 26) < 1) k.lerp(m.set("#bdb092"), .72);
      if (Math.hypot((x - 76 - VIL[0]) / 22, (z + 3 - VIL[1]) / 14) < 1) k.set("#d4c9b0");
      if (inWest(x, z, .92) && z < -107 + MOVE.village[1] && z > -138 + MOVE.village[1]) k.lerp(m.set("#bdb092"), .75);
      const cx = x - MOVE.city[0], cz = z - MOVE.city[1]; if (cx > 192 && !LAND && (Math.hypot(cx - 210, cz - 10) < 26 || inCity(x, z, .97))) k.lerp(m.set("#c8bda7"), .8);
      /* no ruler was used here: the paving ends where the last houses stand, sometimes sooner, sometimes later */
      if (LAND && cx > 180) { const e = 5 * (noise(x * .13, z * .13) - .5) + 9 * (noise(x * .04 + 9, z * .04) - .5), box = (x0, z0, x1, z1) => Math.max(x0 - cx, cx - x1, z0 - cz, cz - z1), q = Math.min(box(186, -20, 262, 37), box(250, -44, 350, 60), box(340, -4, 391, 32)); k.lerp(m.set("#c8bda7"), .8 * (1 - ramp(1, 5, q + e))); } if (cx > 293 && cx < 311 && cz > 17 && cz < 45 || cx > 262 && cx < 338 && cz > -31 && cz < -14) k.lerp(m.set(PAL[2]), .75);
      /* paved yards in front of the places you drive to */
      for (const [a, b, c2, d, q] of [yard("mill", 49, 11, 68, 32, "#c8b58c"), yard("coop", 73, 6, 102, 13, "#b8b0a0"), yard("super", 124, 5, 150, 10, "#b8b0a0"), [PLACE.garage[0] - 5, PLACE.garage[1] + 1, PLACE.garage[0] + 8, PLACE.garage[1] + 9, "#c8b58c"], [PLACE.stable[0] - 5, PLACE.stable[1] - 6, PLACE.own[0] + 5, PLACE.stable[1] + 5, "#cfbb8f"]]) if (x > a && x < c2 && z > b && z < d) k.lerp(m.set(q), .85);
      const j = (.94 + f * .11) * ao; c.setXYZ(i, k.r * j, k.g * j, k.b * j);
    } c.needsUpdate = true;
  }
  /* the heights of the valley as a small picture */
  relief() { const W = 384, H = 256, d = new Uint16Array(W * H), k = T.DataUtils.toHalfFloat; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) d[j * W + i] = k(height(lerp(X0, X1, (i + .5) / W), lerp(Z0, Z1, (j + .5) / H))); const t = new T.DataTexture(d, W, H, T.RedFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
  water() {
    this.wm = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, day: { value: 1 }, low: { value: 0 }, fx: { value: 1 }, fogc: { value: new T.Color("#c5dce2") }, fogs: { value: new T.Vector2(80, 900) }, sun: { value: new T.Vector3(.5, .6, .4) }, shine: { value: new T.Vector3(.5, .6, .4) }, glow: { value: new T.Color(1, 1, 1) }, land: { value: this.relief() }, box: { value: new T.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) } },
      vertexShader: "attribute float aDepth; varying vec3 w; varying float dep; void main(){ dep = aDepth; w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }",
      fragmentShader: `uniform float t, day, low, fx; uniform vec3 fogc, sun, shine, glow; uniform vec2 fogs; uniform sampler2D land; uniform vec4 box; varying vec3 w; varying float dep; ${SKY}
        /* the banks and hills in the water: walk along the mirrored ray over the relief of the valley until it goes into the ground */
        vec4 shore(vec3 p, vec3 r, vec3 lit){ float a=0., b=0., s=1.6; vec2 u; bool hit=false; float m0=9., bm=0.; for(int i=0;i<26;i++){ a=b; b+=s; s*=1.19; vec3 q=p+r*b; u=(q.xz-box.xy)*box.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||q.y>90.) break; float cl=(q.y-texture2D(land,u).r)/b; if(cl<=0.){ hit=true; break; } if(cl<m0&&i>3){ m0=cl; bm=b; } } /* a ray that only just passes over the bank still takes some of its colour: no hard rim */ float al=hit?1.:1.-smoothstep(0.,.055,m0); if(al<=0.) return vec4(0.); if(!hit){ a=b=bm; }
          for(int i=0;i<5;i++){ float m=(a+b)*.5; vec3 q=p+r*m; if(texture2D(land,(q.xz-box.xy)*box.zw).r>q.y) b=m; else a=m; } vec3 q=p+r*b; u=(q.xz-box.xy)*box.zw; vec4 h=texture2D(land,u); vec2 e=vec2(2.5,0.); float hx=texture2D(land,u+e.xy*box.zw).r-texture2D(land,u-e.xy*box.zw).r, hz=texture2D(land,u+e.yx*box.zw).r-texture2D(land,u-e.yx*box.zw).r; vec3 n=normalize(vec3(-hx,5.,-hz));
          float n1=vs(q.xz*.35+q.y*.6), n2=vs(q.xz*1.7+q.y*2.); vec3 c=mix(vec3(.13,.115,.055),vec3(.20,.15,.09),n1); c=mix(vec3(.17,.155,.13)*(.6+.8*n2),c,smoothstep(.62,.86,n.y)); c*=.7+.6*n2; c=c*(lit*.75+glow*max(dot(n,shine),0.)*.30); return vec4(c, al*smoothstep(0.,.06,min(min(u.x,1.-u.x),min(u.y,1.-u.y)))); }
        /* the slope of small waves, worked out from three noises that drift over each other */
        vec2 wave(vec2 p, float d){ vec2 e=vec2(.06+d*.0012,0.); float k1=1.-smoothstep(25.,120.,d); 
          #define WV(q) (vs((q)*vec2(.32,.75)+vec2(t*.22,t*.05))*.55+vs((q)*vec2(.95,1.9)-vec2(t*.30,t*.12))*.24+k1*vs((q)*vec2(2.9,5.2)+vec2(t*.5,-t*.4))*.10)
          float a=WV(p); return vec2(WV(p+e.xy)-a,WV(p+e.yx)-a)/e.x; }
        void main(){
          vec3 V=normalize(cameraPosition-w); float d=distance(cameraPosition,w); vec2 s=wave(w.xz,d); s*=.13*mix(1.,.30,smoothstep(40.,400.,d)); vec3 N=normalize(vec3(-s.x,1.,-s.y)); vec3 R=reflect(-V,N); R.y=abs(R.y)+.03;
          float f=.025+.975*pow(1.-max(dot(N,V),0.),5.); f=mix(f,min(f,.72),.8); vec3 up=skyc(normalize(vec3(0.,1.,.3)),sun);
          /* what lies under it: brown-green water, the sand of the banks shows where it is shallow */
          float D=max(dep,0.); vec3 deep=vec3(.020,.040,.036), bed=vec3(.20,.165,.11)*(.7+.6*vs(w.xz*2.)); vec3 lit=up*.9+glow*max(shine.y,0.)*.16; vec3 under=mix(bed*lit,deep*lit*2.2,1.-exp(-D*vec3(3.2,2.2,2.6)));
          /* far hills beyond the valley, and the banks themselves */ float hill=smoothstep(.20,.13,R.y+.06*(vs(R.xz*6.)-.5)); vec3 sky=mix(skyc(R,sun),mix(vec3(.10,.105,.06)*lit,pow(fogc,vec3(2.2)),.35),hill*.8); vec4 sh=shore(w,R,lit); sky=mix(sky,sh.rgb,sh.a); vec3 c=mix(under,sky,f);
          vec3 H=normalize(shine+V); float sp=pow(max(dot(N,H),0.),420.)*18.+pow(max(dot(N,H),0.),60.)*.35; c+=glow*sp*.22*fx;
          float lap=sin(t*1.6-D*16.+vs(w.xz*.8)*6.)*.5+.5, foam=smoothstep(.16+.10*lap,.0,D)*smoothstep(.35,.7,vs(w.xz*3.+t*.2)); c=mix(c,vec3(.75,.76,.72)*lit*1.6,foam*.5);
          float hz=1.-exp(-pow(max(0.,d-fogs.x)/fogs.y,1.25)); c=mix(c,pow(fogc,vec3(2.2)),hz); gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const wg = new T.PlaneGeometry(X1 - X0, Z1 - Z0, 140, 96); wg.rotateX(-Math.PI / 2);
    const wp = wg.attributes.position, dep = new Float32Array(wp.count), cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    for (let i = 0; i < wp.count; i++) dep[i] = Math.max(0, .35 - height(wp.getX(i) + cx, wp.getZ(i) + cz));
    wg.setAttribute("aDepth", new T.BufferAttribute(dep, 1));
    const m = new T.Mesh(wg, this.wm); m.position.set(cx, .35, cz); this.scene.add(m);
    /* and the river outside the valley */ { const g = new T.PlaneGeometry(9000, 9000, 1, 1); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, this.wm); g.setAttribute("aDepth", new T.BufferAttribute(new Float32Array(4).fill(3), 1)); o.position.set(cx, .30, cz); this.scene.add(o); this.sea = o; }
    this.boats = [[-60, LAND ? riverZ(-60) : 66, .1], [55, LAND ? riverZ(55) : 68, -.1], [BRIDGE[0] - (LAND ? 0 : 2), BRIDGE[1] - (LAND ? 22 : 40), 1.6]].map(b => { const o = Q.boat(); o.position.set(b[0], .35, b[1]); o.rotation.y = b[2]; this.scene.add(o); return o; });
  }
  roads() {
    /* a ribbon laid over the ground. The surface itself (wheel tracks, setts, ragged edges) is drawn by D.lane from metres across, metres along and paving */
    const ribbon = (at, len, pave, up, grow) => {
      const O = [-2.6, -2, -1, 0, 1, 2, 2.6], W = O.length, /* the last number: how much wider than the valley road */ n = Math.ceil(len / .7), pos = [], lane = [], col = [], id = [], c = new T.Color("#c4a678");
      for (let i = 0; i <= n; i++) { const s = i / n * len, a = at(Math.max(0, s - .4)), b = at(Math.min(len, s + .4)), q = at(s), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, over = Math.abs(q[0] - BRIDGE[0]) < 17, w = grow(s);
        for (let k = 0; k < W; k++) { const o = over ? clamp(O[k], -2.1, 2.1) : O[k] + w * Math.sign(O[k]) * (Math.abs(O[k]) > 1.5), x = q[0] - dz * o, z = q[1] + dx * o; pos.push(x, up(x, z) - (Math.abs(O[k]) > 2.3 && !over ? .05 : 0), z); lane.push(o, s, pave(s), w); col.push(c.r, c.g, c.b); if (i < n && k < W - 1) { const v = i * W + k; id.push(v, v + 1, v + W, v + 1, v + W + 1, v + W); } } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("lane", new T.BufferAttribute(new Float32Array(lane), 4)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(col), 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(id), 1)); g.computeVertexNormals(); const m = new T.Mesh(g, D.lane); m.receiveShadow = true; this.scene.add(m);
    };
    /* the valley road, with its corners rounded: setts in the village and from the mill to the city, dirt in between */
    const end = END, soft = s => { let x = 0, z = 0, w = Math.min(3, s, end - s); for (let k = -3; k <= 3; k++) { const q = road(s + k / 3 * w); x += q.x / 7; z += q.z / 7; } return [x, z]; };
    ribbon(soft, end, s => s < STOP.mill - 28 ? 2 * (1 - ramp(52, 64, s)) : ramp(STOP.mill - 18, STOP.mill - 10, s) + ramp(STOP.city - 22, STOP.city - 14, s), (x, z) => { const h = height(x, z); return Math.max(ground(x, z), h + .1); }, wide);
    /* the street round the middle of the city */
    { const L = [0]; for (let i = 1; i < STREET.length; i++) L.push(L[i - 1] + Math.hypot(STREET[i][0] - STREET[i - 1][0], STREET[i][1] - STREET[i - 1][1])); const len = L[L.length - 1], at = s => { s = (s + len) % len; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]); return [lerp(STREET[i - 1][0], STREET[i][0], t), lerp(STREET[i - 1][1], STREET[i][1], t)]; }; ribbon(at, len - .01, () => 2, (x, z) => height(x, z) + .07, () => 0);
      const l = VLANE.reduce((a, q, i) => i ? a + Math.hypot(q[0] - VLANE[i - 1][0], q[1] - VLANE[i - 1][1]) : 0, 0); ribbon(s => { let i = 1, d; for (; i < VLANE.length; i++) { d = Math.hypot(VLANE[i][0] - VLANE[i - 1][0], VLANE[i][1] - VLANE[i - 1][1]); if (s <= d || i === VLANE.length - 1) break; s -= d; } const t = Math.min(1, s / d); return [lerp(VLANE[i - 1][0], VLANE[i][0], t), lerp(VLANE[i - 1][1], VLANE[i][1], t)]; }, l, () => 2, (x, z) => height(x, z) + .07, () => 0); }
    /* the farm track beside the terraces */
    const z0 = TER.z + 2, l0 = TER.n * TER.step + 9.6; ribbon(s => [LANE + Math.sin(s * .13) * .22, z0 - s], l0, () => 0, (x, z) => height(x, z) + .02, () => 0);
    /* the iron arch bridge over the Douro */
    const b = new D.Pile(), I = "#5f7480", s0 = along(...BRIDGE), R = 12.6, n = 17;
    /* it follows the road: at(d, o) is a point d metres past the middle and o to the side, with the height of the road there. The piece between two such points is a beam */
    const at = (d, o) => { const q = road(s0 + d); return [q.x - q.dz * o, q.h, q.z + q.dx * o]; }, beam = (p, q, h, w, y, c = I, more = .06) => { const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dz); b.box(Math.hypot(l, dy) + more, h, w, c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + y, (p[2] + q[2]) / 2, -Math.atan2(dz, dx), 0, Math.atan2(dy, l)); };
    for (let i = 0; i < n; i++) beam(at(-R + i * 2 * R / n, 0), at(-R + (i + 1) * 2 * R / n, 0), .5, 4.7, -.33);
    for (const o of [-2.25, 2.25]) {
      for (let i = 0; i <= n; i++) { const p = at(-R + i * 2 * R / n, o); b.box(.1, 1.3, .1, I, p[0], p[1] + .5, p[2]); if (i < n) { const q = at(-R + (i + 1) * 2 * R / n, o); beam(p, q, .1, .1, 1.15); this.solid.push([(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, -Math.atan2(q[2] - p[2], q[0] - p[0]), R / n + .1, .22, 10]); } }
      let l = null; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, d = -Math.cos(a) * 10.5, top = at(d, o), q = [top[0], .2 + Math.sin(a) * 7.6, top[2]]; if (l) { beam(l, q, .5, .4, 0, I, .15); if (i < 14) b.box(.16, top[1] - .4 - q[1], .16, I, q[0], (top[1] - .4 + q[1]) / 2, q[2]); } l = q; }
    }
    for (const d of [-11.4, 11.4]) { const p = at(d - 1.2, 0), q = at(d + 1.2, 0), y = Math.min(p[1], q[1]) - .2; b.box(2.4, y + .7, 5.4, "#cdbfa6", (p[0] + q[0]) / 2, (y - .7) / 2, (p[2] + q[2]) / 2, -Math.atan2(q[2] - p[2], q[0] - p[0])); } this.scene.add(D.mesh(b, .05));
  }
  walls() { /* dry stone walls: a face of loose stones (D.wallFace), heavy slabs along the top, and stones that have come down at the foot */
    const piles = {}, pos = [], nor = [], col = [], along = [], id = [], tint = ["#8f8369", "#7d725c", "#a2926f", "#857963", "#b39c70", "#96704a", "#77694f", "#a58a5e"], H = WALL + .17;
    for (let k = -1; k < TER.n; k++) {
      const y0 = wallFoot(k) - .35, z = x => TER.z - (k + .855) * TER.step + bend(x), a = TER.x0 - 3, b = LANE - 3.2, off = h2(k, 830) * D.STONES[0], front = .24, thick = .5;
      const col2 = (x, z, u, tx, tz) => { for (const up of [0, 1]) { const lean = up ? 0 : .1; pos.push(x - tz * lean, y0 + up * H, z + tx * lean); nor.push(-tz, .03, tx); col.push(1, 1, 1); along.push(u, up * H, tx, tz); } }, join = i => id.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
      const first = pos.length / 3; let u = off, last = null; const n = Math.ceil((b - a) / 1.2); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, dz = (z(x + .1) - z(x - .1)) / .2, l = Math.hypot(1, dz), tx = 1 / l, tz = dz / l, X = x - tz * front, Z = z(x) + tx * front; if (last) u += Math.hypot(X - last[0], Z - last[1]); last = [X, Z]; col2(X, Z, u, tx, tz); if (i < n) join(pos.length / 3 - 2); }
      /* the two ends turn the corner from the last stones of the face back into the slope */
      const lastCol = pos.length / 3 - 2; for (const [c, x, s] of [[lastCol, b, 1], [first, a, -1]]) { const i = pos.length / 3, F = [0, 1].map(v => pos.slice((c + v) * 3, (c + v) * 3 + 3)), B = [0, 1].map(v => [F[v][0], F[v][1], z(x) - thick]); for (const [P, d] of s > 0 ? [[F, 0], [B, thick + front]] : [[B, 0], [F, thick + front]]) for (const v of [0, 1]) { pos.push(...P[v]); nor.push(s, .03, 0); col.push(1, 1, 1); along.push(off + 3 + d, v * H, 0, -s); } join(i); }
      /* slabs of schist along the top, two or three deep and never level, others stick out of the face, some have come down */
      const lay = (n, x, o, y, w, h, d, tip = 0, turn = .5, roll = .16) => { const s = k * 997 + n, r = i => h2(s + i * 41, i * 13 + 840), l = -Math.atan2(z(x + .2) - z(x - .2), .4); D.slab(piles[k + "," + Math.floor(x / 44)] ||= new D.Pile(), r, tint[Math.floor(r(31) * 8)], w, h, d, x, y, z(x) + o, tip + (r(32) - .5) * .14, l + (r(33) - .5) * turn, (r(34) - .5) * roll); };
      const T0 = y0 + H; for (let x = a, i = 0; x < b; i++) { const q = h2(i, k + 840), w = .28 + q * q * .62, h = .05 + h2(i, k + 850) * .09, m = Math.min(b - .1, x + w / 2), hump = .1 * noise(x * .55 + k * 7, 3); lay(i, m, .02, T0 - .02 + hump * .5, w * 1.12, h, .62 + .2 * q); if (h2(i, k + 860) > .3) lay(i + 400, m + .2, (h2(i, k + 865) - .5) * .22, T0 + .05 + hump, w * (.7 + .4 * h2(i, k + 870)), .045 + .08 * h2(i, k + 875), .5 + .2 * q, 0, .9, .24); x += w; }
      /* behind the top row a second one lies in the soil of the terrace above, flush with it: nothing shows but stone, and the grass that grows over it */
      for (let x = a, i = 0; x < b; i++) { const q = h2(i, k + 950), w = .34 + q * .62, m = Math.min(b - .1, x + w / 2), o = -.30 + .10 * h2(i, k + 955), top = height(x, z(m) - .42); lay(i + 2400, m, o, top - .10 + .05 * h2(i, k + 960), w * 1.2, .16, .50 + .16 * q, .04, .7, .12); x += w; }
      for (let x = a + .4, i = 0; x < b - .3; i++) { const q = h2(i, k + 880); lay(i + 800, x, front - .06 + .07 * h2(i, k + 885), y0 + .4 + (H - .5) * h2(i, k + 890), .22 + q * .4, .04 + .06 * h2(i, k + 895), .3, .06, .4, .1); x += .5 + q * 1.1; }
      for (let i = 0; i < 90; i++) { const x = lerp(a + 1, b - 1, h2(i, k + 900)), w = .14 + h2(i, k + 910) ** 2 * .42; if (noise(x * .12, k * 3) < .42) continue; const o = .36 + h2(i, k + 920) ** 2 * 1.3; lay(i + 1600, x, o, height(x, z(x) + o) + w * .1, w * 1.3, w * .4, w, .1, 6, .6); }
    }
    const g = new T.BufferGeometry(); for (const [n, v, s] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ["along", along, 4]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), s)); g.setIndex(new T.BufferAttribute(new Uint32Array(id), 1));
    const face = new T.Mesh(g, D.wallFace()), tops = Object.values(piles).map(p => { const m = new T.Mesh(p.geo(), D.schist); m.userData.close = 1; /* further away the shadow of the wall itself is enough */ return m; }); for (const m of [face, ...tops]) { m.castShadow = m.receiveShadow = true; this.scene.add(m); }
  }
  /* without the shadow map everything stands on a soft dark spot instead, so that nothing floats: fixed ones under trees, bushes and houses, moving ones under people, animals and vehicles */
  softShadows() {
    const pic = box => { const c = document.createElement("canvas"), S = c.width = c.height = 64, g = c.getContext("2d"), d = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = Math.abs((x + .5) / S * 2 - 1), v = Math.abs((y + .5) / S * 2 - 1), k = clamp((1 - (box ? Math.pow(u ** 8 + v ** 8, .125) : Math.hypot(u, v))) / (box ? .2 : .55), 0, 1), i = (y * S + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * k * k * (3 - 2 * k); } g.putImageData(d, 0, 0); return new T.CanvasTexture(c); };
    const mat = box => new T.MeshBasicMaterial({ color: "#1b2c46", map: pic(box), transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), g = new T.PlaneGeometry(2, 2); g.rotateX(-PI / 2); this.soft = new T.Group(); this.scene.add(this.soft);
    const round = this.softMat = mat(false), box = this.softBox = mat(true), O = new T.Object3D();
    const some = (l, m) => { const q = D.scatter(g, m, l, (o, i, j) => { this.onLand(O.matrix, ...l[i]); o.setMatrixAt(j, O.matrix); }, 90); for (const o of q.children) o.renderOrder = 1; this.soft.add(q); };
    some(this.under0 || [], round); const homes = Object.values(this.rooms).filter(r => r.id !== "own").map(r => { const b = new T.Box3().setFromObject(r.g); return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2 + .7, (b.max.z - b.min.z) / 2 + .7, 0]; }); some(homes.concat(this.solid.filter(b => !b[6] ? b[3] > 1.4 && b[4] > 1.4 && b[5] > 2.5 && b[5] < 9 : 0).map(b => [b[0], b[1], b[3] * 1.22 + .3, b[4] * 1.22 + .3, b[2]])), box);
    this.softOne = [round, box].map(m => { const o = new T.InstancedMesh(g, m, 260); o.frustumCulled = false; o.count = 0; o.renderOrder = 1; this.soft.add(o); return o; });
  }
  /* a flat thing of 2 a by 2 b metres that lies on the land at x, z, as steep as the land there */
  onLand(m, x, z, a, b = a, ry = 0, y) {
    const e = Math.min(1, a * .7), N = this.sN || (this.sN = new T.Vector3()), F = this.sF || (this.sF = new T.Vector3()), R = this.sR || (this.sR = new T.Vector3()), h = this.lie(x, z);
    if (y === undefined) { N.set(this.lie(x - e, z) - this.lie(x + e, z), 2 * e, this.lie(x, z - e) - this.lie(x, z + e)); if (N.y < .7 * N.length()) N.set(0, 1, 0); N.normalize(); } else N.set(0, 1, 0);
    F.set(Math.sin(ry), 0, Math.cos(ry)); F.addScaledVector(N, -F.dot(N)).normalize(); R.crossVectors(N, F); return m.makeBasis(R.multiplyScalar(a), N, F.multiplyScalar(b)).setPosition(x + N.x * .03, (y === undefined ? h : y) + .03, z + N.z * .03);
  }
  softTick() {
    if (!this.soft.visible) return; const d = this.wm.uniforms.day.value; this.softMat.opacity = .14 + .3 * d; this.softBox.opacity = .12 + .24 * d;
    const p = this.cam.position, n = [0, 0], room = this.eye && this.eye.room, near = (x, z, r) => Math.abs(x - p.x) < r && Math.abs(z - p.z) < r, keep = this.softKeep || (this.softKeep = new Map()), /* who: whose spot it is. It is only worked out again when that has moved */ add = (k, who, x, z, a, b = a, ry = 0, y) => { if (n[k] >= 260) return; let e = keep.get(who); if (!e) keep.set(who, e = { m: new T.Matrix4() }); if (!(Math.abs(e.x - x) + Math.abs(e.z - z) < .01 && e.a === a && Math.abs(e.ry - ry) < .01 && e.y === y)) { this.onLand(e.m, x, z, a, b, ry, y); Object.assign(e, { x, z, a, ry, y }); } this.softOne[k].setMatrixAt(n[k]++, e.m); }; if (keep.size > 900) keep.clear();
    /* a body in a room stands on the floor, which lies a little above the land */
    const body = (o, r = .46) => { const q = o.position; if (o.visible && near(q.x, q.z, 60)) { const up = q.y - this.lie(q.x, q.z), floor = up > .015 && up < .5 && (room || this.hosts && [...this.hosts.values()].includes(o)); add(0, o.userData || "hero", q.x, q.z, r, r, 0, floor ? q.y : undefined); } };
    for (const m of [this.people, this.crowd, this.seekers, this.hosts || new Map()]) for (const o of m.values()) if (!o.rotation.x) body(o); for (const l of this.locals || []) body(l.o); for (const o of this.kids) body(o, .34); if (this.hero) body({ position: this.hero, visible: true });
    for (const l of [this.rides.values(), this.cars, this.far2 || [], this.graze]) for (const o of l) if (o.visible && near(o.position.x, o.position.z, 90)) { const e = o.userData.donkey; add(e ? 0 : 1, o.userData, o.position.x, o.position.z, e ? .55 : 1.15, e ? 1.15 : 2.3, o.rotation.y); }
    const t = this.sim.s.trees; for (const i in t) { const q = this.slots[i]; if (near(q.x, q.z, 110)) { const r = 1.9 * this.scale(t[i]); add(0, "t" + i, q.x, q.z, r); } }
    for (const [k, x, z, r] of this.scrubAt) if (near(x, z, 60) && this.scrub[k].visible) add(0, k * 1e6 + x * 100, x, z, r);
    this.pairs.forEach(o => { if (o.visible && near(o.position.x, o.position.z, 40)) add(0, o, o.position.x, o.position.z, .75, .45); });
    this.softOne.forEach((o, k) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; });
  }
  /* ---- grass, stones and little bushes around you. The land is far too big to plant all of it, so squares of eight metres are planted when you come near and taken away behind you ---- */
  meadow() {
    const E = 8, FAR = 36, c = this.look, X = Math.floor(c.x / E), Z = Math.floor(c.z / E), M = this.mead || (this.mead = this.sow()); M.me.value.set(c.x, c.z);
    let made = 0, late = 0; const want = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const d = Math.hypot((X + i + .5) * E - c.x, (Z + j + .5) * E - c.z); if (d < FAR + 3) want.push([d, X + i, Z + j]); } want.sort((a, b) => a[0] - b[0]);
    /* somewhere else all at once: the squares around your feet cannot wait */ const o = M.last || (M.last = [c.x, c.z]), leap = Math.hypot(c.x - o[0], c.z - o[1]) > 14; M.last = [c.x, c.z];
    const all = !M.key, own = this.sim.s.trees, list = []; let key = this.lastSeason + "|"; for (const [d, i, j] of want) { const k = i + "," + j; let q = M.sq.get(k); if (M.job && M.job.k === k) M.job.on = 1; if (!q) { if (!all && !(leap && d < 13)) { late++; if (!M.job) M.job = { k, on: 1, go: M.plant(i, j, E) }; if (M.job.k !== k || !this.sowing(M.job, late)) continue; q = M.job.out; M.job = null; } else { const g = M.plant(i, j, E); let e; while (!(e = g.next()).done); q = e.value; } made++; M.sq.set(k, q); } q.d = d; list.push(q); key += k + ";"; }
    if (M.job) { if (!M.job.on) M.job = null; /* you went another way */ else M.job.on = 0; }
    if (key.length === (M.key || "").length && [X, Z] + "" === M.at && !made && M.se === this.lastSeason) return; M.key = key; M.at = [X, Z] + ""; if (M.se !== this.lastSeason) { M.se = this.lastSeason; }
    /* grass that stands further off is made of fewer, broader blades */
    const fill = (m, n, from, to) => { let k = 0; const A = m.instanceMatrix.array, C = m.instanceColor.array, most = A.length / 16; for (const q of list) { if (q.d < from) continue; if (q.d > to) break; const l = q[n]; if (k + l.n > most) break; A.set(l.m, k * 16); C.set(l.c, k * 3); k += l.n; } m.count = n && n !== 3 ? k : Math.ceil(k * (this.thin || 1)); for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * w); a.needsUpdate = true; } }, half = FINGERS ? 11.5 : 17;
    M.mesh.forEach((m, n) => fill(m, n, 0, n ? n > 4 ? 30 : n > 2 ? 22.5 : 99 : half)); fill(M.low, 0, half + 1e-6, 99);
    if (M.sq.size > 400) for (const k of M.sq.keys()) { const [i, j] = k.split(",").map(Number); if (Math.abs(i - X) > 9 || Math.abs(j - Z) > 9) M.sq.delete(k); }
  }
  /* a square of grass takes long to plant, so it is done bit by bit, a millisecond or two in every picture, the nearest first. True when it stands */
  sowing(job, late) { const end = performance.now() + 1.2 + late * .1; for (;;) { const e = job.go.next(); if (e.done) { job.out = e.value; return true; } if (performance.now() > end) return false; } }
  sow() {
    const me = { value: new T.Vector2() }, tree = { value: new T.Vector3() }, sway = (m, wind) => { m.onBeforeCompile = s => { s.uniforms.uMe = me; s.uniforms.uTree = tree; s.uniforms.uNet = HU.uNet; s.uniforms.uTime = U.time; s.vertexShader = "uniform vec2 uMe; uniform float uTime; uniform vec3 uTree; uniform sampler2D uNet;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vec3 gp = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float dm = distance(gp.xz, uMe); if(uTree.z > .5 && distance(gp.xz, uTree.xy) < 7.5){ float gap = texture2D(uNet, (gp.xz - uTree.xy) / 16. + .5).r * .25, hh = length(instanceMatrix[1].xyz) * .2, kn = gap > .245 ? 1. : clamp((gap - .02) * .5 / hh, 0., 1.); transformed.y *= kn; transformed.xz *= .3 + .7 * kn; } " + (wind ? "float ra = fract(sin(dot(floor(gp.xz * 90.), vec2(12.99, 78.23))) * 4375.85); transformed *= 1. - smoothstep(.8, 1., dm / (13. + 24. * ra * ra)); transformed.xz *= 1. + dm * .035;" : "transformed *= 1. - smoothstep(26., 35., dm);") + (wind ? " float wv = (sin(uTime * 1.7 + gp.x * .21 + gp.z * .16) * .1 + sin(uTime * 3.1 + gp.x * .7 - gp.z * .4) * .04) * .8; transformed.x += wv * position.y; transformed.z += wv * .5 * position.y;" : ""));
      /* a blade is lit the same from both sides */ if (wind) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.;"); }; m.customProgramCacheKey = () => "meadow3" + wind; return m; };
    /* a tuft: thin blades that bend outwards, darker at the foot */
    const pos = [], nor = [], col = []; for (let i = 0; i < 15; i++) { const a = i * 2.4 + h2(i, 900), r = .16 * Math.sqrt(h2(i, 901)), l = .09 + .22 * h2(i, 902) ** 1.4, b = l * (.25 + .85 * h2(i, 903)), w = .0045 + .0035 * h2(i, 904), A = i * 1.7, C = Math.cos(a), N = Math.sin(a), wx = Math.cos(A) * w, wz = Math.sin(A) * w, P = (f, s) => [C * (r + b * f * f) + wx * s, l * f * (1 - .18 * f * f), N * (r + b * f * f) + wz * s], q = [P(0, -1), P(0, 1), P(.55, -.8), P(.55, .8), P(1, 0)], v = i % 4 === 0 ? 1.35 : .85 + .3 * h2(i, 905); for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { pos.push(...q[k]); nor.push(C * .35, .93, N * .35); const u = v * (k < 2 ? .42 : k < 4 ? .95 : 1.25); col.push(u, u, u); } }
    const geo = new T.BufferGeometry(); for (const [n, v] of [["position", pos], ["normal", nor], ["color", col]]) geo.setAttribute(n, new T.BufferAttribute(new Float32Array(v), 3));
    const st = new D.Pile(); D.slab(st, i => h2(i, 915), "#ffffff", .8, .17, .56, 0, .035, 0, .16, 0, .13); const stone = st.geo();
    const bs = D.shrub(new D.Pile(), 0, 0, 0, .62, "#d8dcc0", 40), blades = sway(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 1), was = blades.onBeforeCompile; blades.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_begin>", lightsThrough("true").replace("vec3(1.1,1.15,.5)", "vec3(1.15,1.05,.55)")); };
    const std = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), most = FINGERS ? 9000 : 26000;
    const mesh = [[geo, blades, most, 0], [stone, D.textured(sway(std(), 0), 2), 1800, 1], [bs.geo(), D.textured(sway(std(), 0), 0), 420, 1]].map(([geo, m, n, sh], i) => { const o = new T.InstancedMesh(geo, m, n); o.frustumCulled = false; o.count = 0; o.receiveShadow = true; o.castShadow = !!sh; if (i === 2) o.customDepthMaterial = leafDepth; o.setColorAt(0, new T.Color("#fff")); o.userData.all = n; this.scene.add(o); return o; });
    /* five of its fifteen blades, more than twice as broad. A blade has nine corners: 0, 1 and 4 are at its foot, 8 is the tip, the others are halfway up */
    const lg = new T.BufferGeometry(); for (const n of ["position", "normal", "color"]) { const A = geo.attributes[n].array, B = []; for (const i of [0, 4, 7, 10, 13]) for (let v = 0; v < 9; v++) for (let e = 0; e < 3; e++) { const at = v => A[(i * 9 + v) * 3 + e], m = v === 8 ? at(8) : v < 2 || v === 4 ? (at(0) + at(1)) / 2 : (at(2) + at(5)) / 2; B.push(n === "position" ? m + (at(v) - m) * 2.4 : at(v)); } lg.setAttribute(n, new T.BufferAttribute(new Float32Array(B), 3)); }
    const low = new T.InstancedMesh(lg, blades, most); low.frustumCulled = false; low.count = 0; low.receiveShadow = true; low.setColorAt(0, new T.Color("#fff")); this.scene.add(low);
    /* right around you the ground is that of the harvest: short grass blade by blade, pebbles, pieces of schist. Further away nobody would see it */
    { const lit = (m, far) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uMe = me; s.uniforms.uTree = tree; s.uniforms.uNet = HU.uNet; s.vertexShader = "uniform vec2 uMe; uniform vec3 uTree; uniform sampler2D uNet;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n { vec3 gp = instanceMatrix[3].xyz; float ra = fract(sin(dot(floor(gp.xz * 90.), vec2(12.99, 78.23))) * 4375.85); transformed *= 1. - smoothstep(.85, 1., distance(gp.xz, uMe) / (${far} * (.6 + .4 * ra))); if(uTree.z > .5 && distance(gp.xz, uTree.xy) < 7.5){ float gap = texture2D(uNet, (gp.xz - uTree.xy) / 16. + .5).r * .25; if(gap < .245) transformed *= smoothstep(.02, .10, gap); } }`); }; const k = m.customProgramCacheKey; m.customProgramCacheKey = () => "near" + far + k.call(m); return m; };
      const R = rng(5), turf = blade(R, 9, .095, .085, .0031), n = turf.attributes.tip.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.fill(.42 + .85 * turf.attributes.tip.getX(i), i * 3, i * 3 + 3); turf.setAttribute("color", new T.BufferAttribute(C, 3)); const gm = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); gm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.;").replace("#include <lights_fragment_begin>", lightsThrough("true").replace("vec3(1.1,1.15,.5)", "vec3(1.05,1.,.6)")); };
      const rock = () => rockMat({ map: TX.rock.value, normalMap: TX.rockN.value }); for (const [g, m, most, sh] of [[turf, lit(gm, "17."), FINGERS ? 12000 : 42000, 0], [pebble(41, 0), lit(rock(), "15."), FINGERS ? 2500 : 6000, 0], [pebble(3, 1), lit(rock(), "24."), 700, 1], [pebble(6, 1), lit(rock(), "24.01"), 700, 1]]) { const o = new T.InstancedMesh(g, m, most); o.frustumCulled = false; o.count = 0; o.receiveShadow = true; o.castShadow = !!sh; o.setColorAt(0, new T.Color("#fff")); this.scene.add(o); mesh.push(o); } }
    const O = new T.Object3D(), c = new T.Color(), h = (x, z, n) => h2(Math.round(x * 10) + n * 17, Math.round(z * 10) - n * 31);
    const GRASS = [["#5f6b2c", "#7d7a3c", "#a08d55", "#4c5a24", "#b39f66"], ["#5a6a2a", "#74763a", "#978652", "#4a5b24", "#a89662"], ["#527226", "#6d7d32", "#8f8a48", "#446420", "#a0965a"], ["#857a42", "#9c8850", "#b09c62", "#6c6a36", "#bda86e"]], ROCK = ["#9c8d6e", "#8a7a5c", "#7a6f58", "#ab9670", "#80694f"], BUSH = ["#59683c", "#6f7c4a", "#4b5a38", "#7d7f56", "#8a7f62"];
    const REST = 24, plant = function* (i, j, E) { const L = mesh.map(() => ({ m: [], c: [], n: 0 })), put = (n, col, x, z, s, sy, lift) => { O.position.set(x, this.lie(x, z) + lift, z); O.rotation.set(0, h(x, z, 5) * 6.28, 0); O.scale.set(s, sy, s); O.updateMatrix(); L[n].m.push(...O.matrix.elements); c.set(col).multiplyScalar(.9 + .2 * h(x, z, 6)); L[n].c.push(c.r, c.g, c.b); L[n].n++; }, G = GRASS[this.sim.season || 0];
      const paved = (x, z) => Math.hypot((x - 74 - VIL[0]) / 38, (z + 6 - VIL[1]) / 26) < .95;
      const farm = x => x > TER.x0 - 3 && x < LANE, bare = (x, z, R = 3.4) => farm(x) && this.slots.some(q => (this.sim.s.trees[q.i === undefined ? this.slots.indexOf(q) : q.i]) && Math.abs(q.x - x) < R && Math.abs(q.z - z) < R);
      for (let k = 0; k < (FINGERS ? 200 : 520); k++) { if (k % REST === 0) yield; const x = (i + h2(i * 91 + k, j * 7 + 905)) * E, z = (j + h2(i * 13 + k, j * 87 + 906)) * E, wild = noise(x * .13 + 60, z * .13), dry = noise(x * .06 + 5, z * .06 + 80); if (k > ((farm(x) ? 110 : 60) + 400 * ramp(.2, .7, wild)) * (FINGERS ? .4 : 1) || !this.okGrass(x, z) || paved(x, z)) continue; const near = bare(x, z), t = h(x, z, 1) * .5 + dry * .8; put(0, G[t > .82 ? 4 : t > .62 ? 2 : t > .45 ? 1 : t > .25 ? 0 : 3], x, z, .8 + h(x, z, 2) * .7, near ? .45 : .55 + h(x, z, 3) * .7 + .6 * ramp(.5, .8, wild), -.015); }
      for (let k = 0; k < 16; k++) { const x = (i + h2(i * 37 + k, j * 11 + 907)) * E, z = (j + h2(i * 19 + k, j * 53 + 908)) * E, heap = noise(x * .11 + 30, z * .11 + 9); if (k > 14 * ramp(.42, .75, heap) + (farm(x) ? 3 : .6) || !this.okGrass(x, z) || paved(x, z) || bare(x, z, 5.4)) continue; put(1, ROCK[Math.floor(h(x, z, 1) * 5)], x, z, .2 + h(x, z, 2) ** 3 * 1.5, .22 + h(x, z, 2) ** 3 * (.6 + h(x, z, 3)), -.01); }
      yield; for (let k = 0; k < 5; k++) { const x = (i + h2(i * 29 + k, j * 17 + 909)) * E, z = (j + h2(i * 23 + k, j * 61 + 910)) * E, w = noise(x * .07 + 90, z * .07 + 14); if (k > 9 * ramp(.5, .8, w) - .4 || !this.okGrass(x, z) || paved(x, z) || farm(x) && z < TER.z + 4 && z > TER.z - TER.n * TER.step - 6 || Math.hypot(x - YARD[0], z - YARD[1]) < 28) continue; put(2, BUSH[Math.floor(h(x, z, 1) * 5)], x, z, .7 + h(x, z, 2) * .9, .7 + h(x, z, 3) * .8, -.06); }
      /* grass hangs over the top of the terrace walls, and small green things have taken root in their joints */
      for (let r = -1; r < TER.n; r++) for (let n = 0; n < 34 * (FINGERS ? .5 : 1); n++) { const x = (i + h2(i * 43 + n, r * 37 + j + 931)) * E; if (x < TER.x0 - 2.5 || x > LANE - 3.5) continue; const w = wallZ(r, x); if (Math.floor(w / E) !== j) continue; const a = h(x, r, 61), g = noise(x * .5 + 11, r * 5);
        if (n % 3) { if (a > .25 + .9 * g) continue; const z = w - .24 - .34 * h(x, r, 62); put(0, G[Math.floor(h(x, r, 63) * 5)], x, z, .7 + .6 * h(x, r, 64), .6 + .8 * h(x, r, 65), -.03); }
        else { if (a > ramp(.45, .8, g)) continue; const y = .25 + .85 * h(x, r, 66), p = wallAt(r, x, y); put(0, G[a > .3 ? 0 : 3], p.x, p.z, .45 + .35 * h(x, r, 67), .35 + .4 * h(x, r, 68), 0); L[0].m[L[0].m.length - 3] = wallFoot(r) + y; } }
      yield;
      /* the ground of the harvest */
      const lay = (n, col, x, z, s, sy, tilt, lift) => { const e = .3, y = this.lie(x, z), gx = (this.lie(x + e, z) - y) / e, gz = (this.lie(x, z + e) - y) / e; if (Math.abs(gx) + Math.abs(gz) > 1.2) return; O.position.set(x, y + lift, z); O.rotation.set((h(x, z, 21) - .5) * tilt + gz, h(x, z, 22) * 6.28, (h(x, z, 23) - .5) * tilt - gx, "XZY"); O.scale.set(s, s * sy, s); O.updateMatrix(); O.rotation.order = "XYZ"; L[n].m.push(...O.matrix.elements); L[n].c.push(...col); L[n].n++; }, few = FINGERS ? .4 : 1, open = (x, z) => this.okGrass(x, z) && !paved(x, z);
      for (let k = 0; k < 2300 * few; k++) { if (k % REST === 0) yield; const x = (i + h2(i * 71 + k, j * 5 + 921)) * E, z = (j + h2(i * 17 + k, j * 83 + 922)) * E, p = noise(x * .42 + 20, z * .42) * .6 + noise(x * 1.3 + 7, z * 1.3) * .4; if (h(x, z, 31) > ramp(.20, .56, p) || !open(x, z)) continue; const mo = ramp(.42, .72, noise(x * .23 + 50, z * .23 + 11)), a = h(x, z, 32), b = h(x, z, 33), g = h(x, z, 34) < .30 + .55 * mo; c.setRGB(...(g ? [.16 + a * .10, .21 + b * .10, .05 + a * .03] : [.42 + a * .16, .345 + a * .12, .19 + b * .07])); const s = 1.05 * (.6 + .8 * h(x, z, 35)); lay(3, [c.r, c.g, c.b], x, z, s, .7 + .6 * p, 0, -.004); }
      for (let k = 0; k < 190 * few; k++) { if (k % REST === 0) yield; const x = (i + h2(i * 41 + k, j * 19 + 923)) * E, z = (j + h2(i * 59 + k, j * 3 + 924)) * E; if (h(x, z, 41) < ramp(.45, .7, noise(x * .42 + 20, z * .42)) || !open(x, z)) continue; const s = .014 + .04 * h(x, z, 42) ** 4, t = .6 + .4 * h(x, z, 43); lay(4, [t, t, t * .95], x, z, s, 1.5, .6, s * .1); }
      for (let k = 0; k < 13; k++) { const x = (i + h2(i * 23 + k, j * 47 + 925)) * E, z = (j + h2(i * 67 + k, j * 29 + 926)) * E, s = .05 + .17 * h(x, z, 51) ** 2.4; if (noise(x * .5 + 80, z * .5) < .4 || !open(x, z) || bare(x, z, 3.9)) continue; const t = .75 + .5 * h(x, z, 52); lay(5 + k % 2, [t * 1.04, t, t * .94], x, z, s, 1, .5, s * .05); }
      return L.map(l => ({ m: new Float32Array(l.m), c: new Float32Array(l.c), n: l.n })); };
    return { me, tree, mesh, low, plant: plant.bind(this), sq: new Map(), key: "", at: "" };
  }
  /* what you cannot walk through */
  block(o, m = .3) { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); this.solid.push([(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, 0, (b.max.x - b.min.x) / 2 - m, (b.max.z - b.min.z) / 2 - m, 7]); return o; }
  put(o, x, z, ry = 0, dy = 0) { const [mx, mz] = this.moving || [0, 0]; o.position.set(x, height(x + mx, z + mz) + dy, z); o.rotation.y = ry; this.scene.add(o); return o; }
  /* build something with the numbers of the first valley and then move all of it to where it stands in this one */
  moved(k, build) { const [dx, dz] = MOVE[k], a = this.scene.children.length, b = this.solid.length; this.moving = MOVE[k]; build(); this.moving = null; for (const o of this.scene.children.slice(a)) { o.position.x += dx; o.position.z += dz; } for (const q of this.solid.slice(b)) { q[0] += dx; q[1] += dz; } }
  town() {
    const L = PLACE; this.put(D.quinta(), ...L.house); this.put(Q.stable(), ...L.stable); this.put(Q.shed(), ...L.shed); this.site = this.put(D.site(), ...L.own); this.rooms = {}; for (const k in ROOMS) this.rooms[k] = new Room(k, this.scene, this.solid); this.own = this.rooms.own.g;
    /* solid walls for farmyard structures, open on the front so you can walk and drive right in */
    this.solid.push([L.stable[0], L.stable[1] - 1.55, 0, 3.05, .18, 3], [L.stable[0] - 2.95, L.stable[1], 0, .18, 1.55, 3], [L.stable[0] + 2.95, L.stable[1], 0, .18, 1.55, 3]);
    this.solid.push([L.shed[0], L.shed[1] - 1.7, 0, 2.75, .18, 2.8], [L.shed[0] - 2.7, L.shed[1], 0, .18, 1.75, 2.8], [L.shed[0] + 2.7, L.shed[1], 0, .18, 1.75, 2.8]);
    this.solid.push([L.house[0] - 5.7, L.house[1] + 1, 0, .9, .55, 1.4]); /* quinta pergola table */
    /* iron bridge guardrails so you never fall into the river */
    this.npc = Object.values(this.rooms).filter(r => r.host).map(r => r.host); this.npc.push({ id: "hhall", room: "hall", name: "Dona Amélia", x: L.hall[0], z: L.hall[1], a: .3 });
    const V = (x, z) => [x + VIL[0], z + VIL[1]]; this.block(this.put(D.church(), ...V(73, -23)), .5);
    const t = new D.Town(), col = ["#f5ede0", "#f0e1c4", "#f7f1e4", "#ebd9c5", "#f1d6c6", "#f2dfa6", "#dce5dc", "#e8c4b4"], trim = ["#3f6d9a", "#d9a441", "#a8432f", "#5e8a5a", "#5c6a72"], H = (x, z, ry, w, h, d, o) => { this.solid.push([x, z, ry, w / 2, d / 2, h]); t.house(x, height(x, z), z, ry, w, h, d, o); };
    H(...L.tavern, 0, 6.6, 3.6, 4.8, { trim: "#a8432f", wall: "#f3e2c0", awning: 1 }); H(L.shop[0], L.shop[1], 0, 4.8, 4.8, 4.2, { trim: "#d9a441", wall: "#f6e9c8", awning: 1 }); H(...L.blue, 0, 5.2, 4.6, 4.5, { trim: "#2f5d92", wall: "#8db4cc" }); H(...L.school, 0, 8.2, 3.8, 5.2, { trim: "#d9a441", wall: "#f2dfae" }); H(...L.family, -.3, 6.0, 5.0, 5.2, { trim: "#a8432f", wall: "#f0c9b4" }); H(...L.manor, 0, 9.4, 5.8, 6.2, { trim: "#5e8a5a", wall: "#f7f0e0" });
    /* expansive hilltop Portuguese village: West Quarter, North Alto da Igreja, East Terraced Lane & South Rim */
    [
      /* West Quarter */ [45, -16, .42], [35, -10, .68], [32, 1, 1.35], [38, 17, 2.72], [46, 20.5, 3.05], [38, -25, .32], [48, -27, .22], [27, -18, .55],
      /* North Alto da Igreja */ [58, -32, .12], [67, -37, -.05], [76, -42, 0], [98, -34, -.18], [109, -28, -.35], [96, -24, -.12], [45, -37, .26], [108, -39, -.25],
      /* East Terraced Lane */ [114, -15, -.62], [119, -5, -1.1], [122, 4, -1.35], [114, 19.5, 3.2], [124, 23.8, 3.3],
      /* South Village Rim */ [68, 20, 3.1], [79, 20.5, 3.15], [90, 20, 3.08], [101, 20, 3.2], [73, 29, 3.1], [86, 29, 3.15], [57, 20, 3.12]
    ].forEach((q, i) => H(...V(q[0], q[1]), q[2], 4.4 + h2(i, 2) * 1.8, 3.1 + (h2(i, 4) > .42 ? 2.1 : 0), 4.1 + h2(i, 6) * 1.1, { wall: col[i % col.length], trim: trim[(i * 3 + 1) % 5], chimney: i % 3 ? 1 : 0, awning: i % 7 === 0 ? 1 : 0 }));
    /* a few well-spaced riverside quintas along the approach to the bridge */
    [[112, -3, .1], [122, -6, -.05], [150, -3, .08], [108, 24, 3.1], [122, 26, 3.15], [140, 25, 3.05]].forEach((q, i) => H(q[0] + MOVE.super[0], q[1] + MOVE.super[1], q[2], 4.4, 3.8 + (i % 2) * 2.1, 4.4, { wall: ["#f3ebdc", "#f1d58c", "#e9b0a0", "#a9c4c9", "#f6efe2", "#e8c9a4"][i % 6], trim: trim[i % 5], chimney: i % 2 }));
    /* the city across the bridge: tiered Porto-style pastel townhouses climbing the far bank with open streets */
    const cc = ["#e9b0a0", "#f1d58c", "#a9c4c9", "#f3ebdc", "#d9926e", "#b9c79a", "#e8c9a4"]; let i = 0; for (const row of [[4, 196, 6, 0], [-6, 194, 7, 0], [-16, 198, 6, 0], [23, 196, 6, 3.14], [33, 200, 5, 3.14]]) for (let k = 0; k < row[2]; k++, i++) { const x = row[1] + k * 5.6 + MOVE.city[0], z = row[0] + h2(i, 9) * 1.8 + MOVE.city[1]; if (row[0] === 4 && k > 0 && k < 4) continue; H(x, z, row[3], 4, 4.4 + Math.floor(h2(i, 11) * 3) * 2.1, 4.2, { wall: cc[i % 7], trim: trim[i % 5], chimney: i % 2 }); }
    t.a.at(234 + MOVE.city[0], height(234 + MOVE.city[0], -10 + MOVE.city[1]) - 1, -10 + MOVE.city[1]).box(4.8, 19, 4.8, "#cfc0a2", 0, 9.5, 0).box(5.4, .5, 5.4, "#e9dfca", 0, 15, 0).box(3.6, 5.2, 3.6, "#cfc0a2", 0, 21, 0).add(new T.ConeGeometry(2.4, 4.2, 8), "#b9a98a", 0, 25.6, 0).at(0, 0, 0);
    this.scene.add(t.meshes(.06, 1)); this.moved("city", () => this.city(cc, trim)); this.moved("village", () => this.west(col, trim));
    /* village fountain, stone benches, potted shrubs, wrought-iron streetlamps, festive bunting & painted signs */
    this.stalls = [0, 1, 2, 3].map(i => { const p = V(69.5 + i * 4.4, -.3); this.solid.push([p[0], p[1] + .3, 0, 1.78, .6, 2.6, "stall" + i]); return this.put(D.stall(Q.stand(i)), ...p); }); this.put(Q.fountain(), ...V(76, -9.5)); this.solid.push([...V(76, -9.5), 0, 2.2, 2.2, 2.4]);
    const vp = new D.Pile(), vl = new D.Pile();
    /* stone benches & terracotta olive/citrus planters framing the village square */
    for (const [bx, bz, bry] of [[71.5, -11.8, .4], [80.5, -11.8, -.4], [69.5, -6.5, 1.57], [83, -6.5, -1.57]]) { const p = V(bx, bz), y = height(...p); Q.bench(vp, p[0], y, p[1], bry); this.solid.push([p[0], p[1], bry, .88, .3, .7]); }
    for (const [px, pz] of [[67, -14.5], [84, -14.5], [64.8, 1.5], [85.5, 1.5], [56, -9.5], [94, -10.5]]) { const p = V(px, pz), y = height(...p); vp.at(p[0], y, p[1], 0); Q.pot(vp, 0, 0, 0, .36); vp.ball(.42, "#5b7d42", 0, .92, 0, 1, 1.15, 1, 1); }
    /* wrought-iron streetlamps glowing warmly at dusk/night across the village & farmyard */
    for (const p of [V(67, -3.5), V(84, -3.5), V(66, -15.5), V(84, -15.5), V(54, 4), V(76, 4), V(98, 4), V(44, -8), [PLACE.house[0] - 4, PLACE.house[1] + 8.5], [PLACE.load[0] + 6, PLACE.load[1] + 5.4]]) {
      const y = height(...p); vp.at(0, 0, 0); vl.at(0, 0, 0); Q.lamppost(vp, vl, p[0], y, p[1]);
    }
    /* festive village bunting strung high above the square */
    this.scene.add(Q.bunting([[V(62.5, -10.5), V(71, -18)], [V(75, -18), V(86, -13)], [V(64, -1.5), V(86, -13)]].map(([A, B]) => [[A[0], height(...A) + 4.3, A[1]], [B[0], height(...B) + 4.5, B[1]]])));
    vp.at(0, 0, 0); vl.at(0, 0, 0); this.scene.add(D.mesh(vp, .025), new T.Mesh(vl.geo(), D.lamp));
    /* painted shop & landmark signs */
    for (const [txt, p, dy, ry, w, h, bg, fg] of [
      ["TABERNA", [L.tavern[0], L.tavern[1] + 2.48], 2.95, 0, 2.4, .52, "#7a2c24", "#f7ecd4"] /* the shops you can walk into carry their own sign, see rooms.js: it goes away with the front wall */
    ]) { const sg = D.sign(txt, w, h, bg, fg); sg.position.set(p[0], height(...p) + dy, p[1]); sg.rotation.y = ry; this.scene.add(sg); }
    /* rustic stone water well beside the quinta & wooden crossroads signposts + kilometer stones along the valley road */
    const wp = [L.house[0] + 7.2, L.house[1] + 5.8]; this.put(Q.well(), ...wp); this.solid.push([wp[0], wp[1], 0, .95, .95, 2.8]);
    for (const [p, b] of [
      [[L.load[0] - 4.2, L.load[1] + 3.2], [["← VILA", 2.38, .2], ["LAGAR →", 1.95, -.25]]],
      [[48.6 + MOVE.mill[0], 21.4 + MOVE.mill[1]], [["← QUINTA", 2.38, -.6], ["CIDADE →", 1.95, .25]]],
      [[154 + MOVE.bridge[0], 15.8 + MOVE.bridge[1]], [["← VALE", 2.38, .1], ["PORTO →", 1.95, 0]]]
    ]) { this.put(D.signpost(b), ...p); this.solid.push([p[0], p[1], 0, .25, .25, 2.7]); }
    const km = new D.Pile(); for (let s = 35; s < STOP.city - 10; s += 46) { const q = road(s), x = q.x - q.dz * (2.6 + wide(s)), z = q.z + q.dx * (2.6 + wide(s)); if (Math.abs(x - BRIDGE[0]) < 15) continue; km.at(x, height(x, z), z, Math.atan2(q.dx, q.dz)).box(.28, .66, .18, "#f0e8d6", 0, .33, 0).box(.3, .16, .2, "#b2452f", 0, .6, 0); } km.at(0, 0, 0); this.scene.add(D.mesh(km, .018));
    const tb = new D.Pile(); for (const q of [V(58, -7.2), V(62, -6.8), V(66, -7.8)]) { const y = height(...q); tb.at(q[0], y, q[1]).cyl(.75, .75, .08, 10, "#c9382b", 0, .95, 0).cyl(.07, .07, .95, 6, "#4a4a4a", 0, .47, 0).cyl(.09, .09, .3, 6, "#55702f", .1, 1.14, .1).cyl(.06, .05, .14, 6, "#f3ebdc", -.25, 1.06, -.1); this.solid.push([q[0], q[1], 0, .78, .78, 1.2]); } tb.at(0, 0, 0); this.scene.add(D.mesh(tb, .03));
    this.cars = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const c = D.car(i); this.scene.add(c); c.userData.s = STOP.mill + 8 + i * 32; c.userData.d = i % 2 ? 1 : -1; c.userData.v = 5.4 + i * .7; return c; }); for (const q of [[128 + MOVE.super[0], 7.5 + MOVE.super[1], 0], [147 + MOVE.super[0], 7.5 + MOVE.super[1], 3]]) { this.put(D.car(q[2]), q[0], q[1], 1.57); this.solid.push([q[0], q[1], 1.57, .65, 1.25, 1.5]); }
  }
  /* the west end of the village: tool shop, a few houses, and the paddock where the garage man's cousin keeps his donkeys */
  west(col, trim) {
    const [VX, VZ] = MOVE.village, height = (x, z) => groundAt(x + VX, z + VZ), t = new D.Town(), F = WEST[4], p = new D.Pile(), lamp = new D.Pile(); [[-156, -129, .06], [-181, -130.5, 0], [-190, -131, .05], [-199, -129.5, .3], [-209, -121, 1.45], [-155, -105.5, 3.1], [-203, -107.5, 2.7], [-172, -141, .05], [-184, -142, -.05]].forEach(([x, z, r], i) => { const w = 4.6 + h2(i, 31) * 1.4, h = 3.1 + (i % 3 === 1 ? 2.1 : 0); this.solid.push([x, z, r, w / 2, 2.25, h]); t.house(x, height(x, z), z, r, w, h, 4.5, { wall: col[(i * 3 + 2) % col.length], trim: trim[(i * 2) % 5], chimney: i % 2, awning: i === 1 ? 1 : 0 }); });
    /* the fence */ const [x0, z0, x1, z1] = [-192, -110, -164, -96]; for (const [ax, az, bx, bz] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) { const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 2), ry = -Math.atan2(bz - az, bx - ax); for (let i = 0; i < n; i++) { const a = [lerp(ax, bx, i / n), lerp(az, bz, i / n)], b = [lerp(ax, bx, (i + 1) / n), lerp(az, bz, (i + 1) / n)], ya = height(...a), yb = height(...b), q = Math.atan2(yb - ya, l / n); p.box(.14, 1.2, .14, "#7a5634", a[0], ya + .55, a[1]); for (const y of [.5, .95]) p.box(l / n + .05, .09, .06, "#a5753f", (a[0] + b[0]) / 2, (ya + yb) / 2 + y, (a[1] + b[1]) / 2, ry, 0, q); } this.solid.push([(ax + bx) / 2, (az + bz) / 2, 0, Math.abs(bx - ax) / 2 + .1, Math.abs(bz - az) / 2 + .1, 1.2]); }
    { const y = height(-168, -99.5); p.ball(.9, "#e0c25a", -168, y + .5, -99.5, 1.2, .8, 1).box(2.2, .5, .7, "#8a6a42", -187, height(-187, -107.5) + .35, -107.5).box(2, .06, .5, "#72a6b8", -187, height(-187, -107.5) + .58, -107.5); }
    /* barrels, tools and buckets before the shop */ const S = [PLACE.tools[0] - VX, PLACE.tools[1] - VZ]; p.cyl(.36, .36, .95, 10, "#a5753f", S[0] + 2.9, F + .47, S[1] + 3.5).cyl(.2, .15, .34, 9, "#9fb0b5", S[0] + 2, F + .18, S[1] + 3.5).cyl(.2, .15, .34, 9, "#9fb0b5", S[0] + 1.5, F + .18, S[1] + 3.7); for (let i = 0; i < 4; i++) p.cyl(.025, .025, 1.5, 5, "#a5753f", S[0] + 2.8 + i * .08, F + 1.3, S[1] + 3.4 + (i % 2) * .16, .06, (i - 1.5) * .08); this.solid.push([S[0] + 2.9, S[1] + 3.5, 0, .4, .4, 1.4]);
    for (const [x, z] of [[-146, -118.6], [-176, -122.4], [-196, -116.2]]) { Q.lamppost(p, lamp, x, F, z); this.solid.push([x, z, 0, .2, .2, 4]); }
    this.scene.add(t.meshes(.06), D.mesh(p, .025), new T.Mesh(lamp.geo(), D.lamp)); this.graze = [[-183, -103, .7], [-173, -101, 2.6], [-178, -106.5, -1.2]].map(([x, z, a]) => { const o = donkey(); this.put(o, x, z, a); return o; });
  }
  /* the new part of the city: an avenue with shops, a garden in the middle, houses round it and the station at the end */
  city(cc, trim) {
    const t = new D.Town(), a = t.a, F = CITY[4]; let i = 0; const H = (x, z, ry, big = 0) => { const w = 4.7 + h2(i, 21) * .7, d = 4.4, h = 4.4 + Math.floor(h2(i, 22) * 3 + big) * 2.1; this.solid.push([x, z, ry, w / 2, d / 2, h]); t.house(x, F, z, ry, w, h, d, { wall: cc[(i * 3 + 1) % 7], trim: trim[(i * 2) % 5], chimney: i % 2, awning: i % 3 === 0 ? 1 : 0, balcony: i % 2 }); i++; };
    /* along the avenue, before and behind the middle blocks */
    for (let x = 237; x < 256; x += 6) { H(x, 3.6, 0, 1); H(x, 24.4, PI, 1); } for (let x = 347; x < 368; x += 6) { H(x, 3.6, 0, 1); H(x, 24.4, PI, 1); }
    /* round the street */
    for (let z = -30; z < -4; z += 6) { H(254.6, z, PI / 2); H(345.4, z, -PI / 2); } for (let z = 32; z < 48; z += 6) { H(254.6, z, PI / 2); H(345.4, z, -PI / 2); }
    for (let x = 270; x < 332; x += 6) { H(x, -41.6, 0, 1); H(x, 57.6, PI, 1); }
    /* the middle, south of the avenue: houses left and right of the garden */
    for (const x of [270, 276, 282, 288, 316, 322, 328]) { H(x, 24.4, PI, 1); H(x, 41, 0); }
    /* the station closes the avenue */
    { const x = 384, z = 14; a.at(x, F, z, -PI / 2).box(22, 6.4, 7, "#efe6d2", 0, 3.2, 0).box(22.3, .6, 7.3, "#2f5d92", 0, .3, 0).roof(23, 2.6, 8, "#c4643f", 0, 6.4, 0).box(6.4, 9, 7.6, "#f5eede", 0, 4.5, .2).roof(7, 2.2, 8.6, "#c4643f", 0, 9, .2).box(6.8, .3, 8, "#cfc4ae", 0, 7, .2).cyl(1, 1, .2, 18, "#fffaf0", 0, 7.9, 4.02, PI / 2).box(.1, .75, .06, "#26262a", 0, 8.2, 4.16).box(.5, .1, .06, "#26262a", .2, 7.9, 4.16); for (const k of [-1, 0, 1]) a.box(1.5, 3, .16, "#2d3e4a", k * 1.95, 1.7, 4); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { a.box(1.5, 2.6, .14, "#3f6d9a", s * (4.6 + k * 2.4), 2.2, 3.5); t.win(s * (4.6 + k * 2.4), 5, 3.53, .9, 1.1, 0, "", 1, 0); } this.solid.push([x, z, 0, 3.8, 11, 9]); const sg = D.sign("ESTAÇÃO", 5, .9, "#f7f0e0", "#2f5d92"); sg.position.set(x - 4.35, F + 6.2, z); sg.rotation.y = -PI / 2; this.scene.add(sg); }
    a.at(0, 0, 0); this.scene.add(t.meshes(.06, 1));
    /* the garden: a round basin, trees, benches; trees and lamps along the avenue */
    const g = new D.Pile(), lamp = new D.Pile(), tree = (x, z, s) => { Q.avenue(g, x, F, z, s); this.solid.push([x, z, 0, .25, .25, 3]); };
    { const o = Q.fountain(1.3); o.position.set(302, F, 31); this.scene.add(o); } this.solid.push([302, 31, 0, 2.9, 2.9, 1]);
    for (const [x, z] of [[295, 21], [309, 21], [295, 31], [309, 31], [295, 41], [309, 41], [302, 42]]) tree(x, z, 1 + h2(x, z) * .25); for (const [x, z] of [[298, 26], [306, 26], [298, 36.5], [306, 36.5]]) { g.box(1.8, .12, .5, "#a5753f", x, F + .5, z).box(.2, .46, .46, "#4a4a4a", x - .65, F + .23, z).box(.2, .46, .46, "#4a4a4a", x + .65, F + .23, z); this.solid.push([x, z, 0, .95, .3, .7]); }
    for (const [x, z] of [[272, -20], [284, -23], [296, -18], [308, -24], [320, -19], [331, -23]]) tree(x, z, 1.25);
    for (let x = 232; x < 376; x += 12) { if (Math.abs(x - 262) < 6 || Math.abs(x - 338) < 6) continue; for (const z of [9.7, 18.3]) { if (z < 10 && x > 270 && x < 332) continue; (x / 12) % 2 < 1 ? tree(x, z, .8) : (Q.lamppost(g, lamp, x, F, z, 4.1), this.solid.push([x, z, 0, .2, .2, 4])); } }
    this.scene.add(D.spread(g, .03), new T.Mesh(lamp.geo(), D.lamp));
    /* what the dealer has standing outside */
    for (const [k, x, z, r] of [["truck", 296, .5, .3], ["jeep", 272, 1.4, .5], ["van", 267.6, 1.4, .5]]) { (this.far2 || (this.far2 = [])).push(this.put(D.vehicle(k), x, z, r)); this.solid.push([x, z, r, 1, k === "truck" ? 3 : 2.1, 2]); }
  }
  /* which slopes across the river carry vines */
  vines(x, z) { return noise(x * .024 + 3, z * .03 + 8) > .35; }
  /* the other bank: white hilltop hamlets, a chapel, a Port wine quinta, and the riverside train */
  across() {
    const t = new D.Town(), wall = ["#f3ebdc", "#f6efe2", "#efe0c4", "#f0dcd0", "#e9d9c6"], trim = ["#3f6d9a", "#d9a441", "#a8432f", "#5e8a5a"], H = (x, z, r, w, h, d, o) => { this.solid.push([x, z, r, w / 2, d / 2, h]); t.house(x, height(x, z), z, r, w, h, d, o); }; let i = 0;
    for (const [cx, cz, n, r0] of [[SOUTH[1][0], SOUTH[1][1], 13, 16], [SOUTH[0][0], SOUTH[0][1], 8, 13], [SOUTH[2][0], SOUTH[2][1], 6, 11]]) for (let k = 0; k < n; k++, i++) { const a = k * 2.4 + .4, r = 5 + r0 * Math.sqrt(k / n), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * .75; H(x, z, 3.14 + (h2(i, 5) - .5) * .7, 4 + h2(i, 2) * 2.2, 2.9 + (h2(i, 4) > .55 ? 2.1 : 0), 4 + h2(i, 6), { wall: wall[i % 5], trim: trim[i % 4], chimney: i % 2 }); }
    const [QX, QZ] = QUINTA; H(QX, QZ, 3.14, 12, 5.2, 6.4, { trim: "#a8432f", wall: "#f7f0e0" }); H(QX - 10, QZ + 4, 3, 7.5, 3.4, 5.2, { trim: "#a8432f", wall: "#efe0c4" }); this.scene.add(t.meshes(.06)); const c = this.put(D.church(), SOUTH[1][0], SOUTH[1][1] - 2, 3.14); c.scale.setScalar(.92);
    const sg = D.sign("VINHO DO PORTO", 10, 1.4, "#f7f0e0", "#7a2f2a"); sg.position.set(QX, height(QX, QZ) + 7.6, QZ - 3.6); sg.rotation.y = 3.14; this.scene.add(sg);
    /* the line and its train */
    const p = new D.Pile(), n = 180, X = i => X0 + 1 + i * (EAST - 2 - X0) / n, Y = 3.52; this.track = x => riverZ(x) + RAIL; for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1), za = this.track(a), zb = this.track(b); p.tri([[a, Y, za + 1.3], [b, Y, zb + 1.3], [b, Y, zb - 1.3]], "#9b9184").tri([[a, Y, za + 1.3], [b, Y, zb - 1.3], [a, Y, za - 1.3]], "#9b9184"); const l = Math.hypot(b - a, zb - za), r = -Math.atan2(zb - za, b - a); for (const s of [-.5, .5]) p.box(l, .1, .08, "#5f5750", (a + b) / 2, Y + .14, (za + zb) / 2 + s, r); for (let k = 0; k < 2; k++) p.box(.22, .08, 1.7, "#6d5a45", a + (b - a) * (k + .5) / 2, Y + .06, za + (zb - za) * (k + .5) / 2, r); } const m = new T.Mesh(p.geo(), D.toon2); m.receiveShadow = true; this.scene.add(m);
    this.train = [0, 1, 2, 3].map(k => { const q = new D.Pile(), e = !k, c = e ? "#d9a441" : "#e9e2d2"; q.box(6.2, 1.5, 1.7, c, 0, 1.5, 0).box(6.24, .4, 1.74, "#3f6d9a", 0, 1, 0).box(6.3, .16, 1.8, "#8c8a88", 0, 2.32, 0).box(5.6, .3, 1.3, "#33343a", 0, .58, 0); for (let i = 0; i < 5; i++) q.box(.7, .55, 1.76, "#2d3e4a", -2.2 + i * 1.1, 1.75, 0); for (const x of [-2, -1.2, 1.2, 2]) q.cyl(.34, .34, 1.5, 10, "#26262a", x, .36, 0, Math.PI / 2); if (e) q.box(.1, .6, 1.3, "#2d3e4a", 3.1, 1.75, 0).box(.1, .18, .24, "#ffe9a6", 3.12, 1.15, .5).box(.1, .18, .24, "#ffe9a6", 3.12, 1.15, -.5); const o = D.mesh(q, .045); o.visible = false; this.scene.add(o); return o; }); this.rail = -40;
  }
  trainGo(dt) { this.rail += dt * 11.5; if (this.rail > 540) this.rail = -70; this.train.forEach((o, k) => { const x = X0 + 6 + this.rail - k * 6.6; o.visible = x > X0 + 4 && x < EAST - 6; if (o.visible) { const z = this.track(x), d = this.track(x + 1.5) - this.track(x - 1.5); o.position.set(x, 3.6, z); o.rotation.y = -Math.atan2(d, 3); } }); }
  green() { const low = this.under0 = []; /* where soft shadows go */ /* pines, cypresses, Mediterranean shrubs and the neighbours' vines — airy & uncluttered */
    const p = new D.Pile(), b = new D.Pile(), clear = (x, z) => riverAt(x, z) > 17 && onRoad(x, z).d > 6.5 && !(x > TER.x0 - 8 && x < LANE + 5 && flatZ(x, z) > TER.z - TER.n * TER.step - 6 && flatZ(x, z) < TER.z + 9) && Math.hypot(x - 8 - YARD[0], z + 11 - YARD[1]) > 26 && Math.hypot(x - PLACE.mill[0], z - PLACE.mill[1]) > 15 && Math.hypot((x - PLACE.coop[0]) / 1.3, z - PLACE.coop[1]) > 14 && Math.hypot((x - PLACE.super[0]) / 1.3, z - PLACE.super[1]) > 16 && Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) > 54 && Math.hypot(x - PLACE.city[0], z - PLACE.city[1] - 5) > 34 && !inCity(x, z, 1.06) && !inWest(x, z, 1.08) && !(southern(x, z) && (riverAt(x, z) < 28 || this.vines(x, z) || SOUTH.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] * 1.05)));
    const VX = MOVE.vine[0], vine = (x, z) => x > 86 + VX && x < 134 + VX && z > -74 && z < -26; let n = 0; for (let i = 0; i < 5000 && n < (this.small ? 250 : 430); i++) { const x = lerp(X0 + 4, X1 - 4, h2(i, 71)), z = lerp(Z0 + 4, Z1 - 4, h2(i, 72)); if (!clear(x, z) || vine(x, z)) continue; const y = height(x, z), k = h2(i, 73), s = .85 + h2(i, 74) * .6; n++; low.push([x, z, (k < .44 ? 1.9 : k < .58 ? 1 : 1.25) * s]); if (k < .44) D.pine(p, x, y, z, s); else if (k < .58) D.cypress(p, x, y, z, s); else D.bush(p, x, y, z, s * 1.15, ["#7d8a50", "#8c8a56", "#66764a"][i % 3]); }
    for (let r = 0; r < 14; r++) for (let k = 0; k < 15; k++) { const x = 88 + VX + k * 3, z = -72 + r * 3.1 + Math.sin(x * .08) * 1.8; if (onRoad(x, z).d < 6 || riverAt(x, z) < 19) continue; const y = height(x, z); b.cyl(.03, .05, 1.1, 4, "#6b5a45", x, y + .5, z).crown(LEAF.vine, ["#a99a70", "#b08a5c", "#8f8a58"][(r + k) % 3], x, y + .78, z, .95, .42, .38, 13, .6, -.7, r * 20 + k); }
    /* the nearest place beside q where a tree can stand: never on a road, the farm track or in a building, wherever this valley has put them */
    const stand = q => { const ok = (x, z) => onRoad(x, z).d > 5.2 && Math.abs(x - LANE) > 4 && riverAt(x, z) > 14 && !this.solid.some(b => Math.hypot(x - b[0], z - b[1]) < Math.hypot(b[3], b[4]) + 1.3); for (let r = 0; r < 14; r += .8) for (let i = 0; i < 16; i++) { const x = q[0] + Math.cos(i * .3927) * r, z = q[1] + Math.sin(i * .3927) * r; if (ok(x, z)) return [x, z]; } return null; };
    /* sculptural cypress landmarks framing the quinta, the lane and the hilltop village */
    for (const q of [[-12, -23], [16, -26], [30, -13], [-32, -18], [-54, -29]].map(q => [q[0] + YARD[0], q[1] + YARD[1]]).concat([[64, -29], [82, -29], [27, -8], [46, -11], [96, 15]].map(q => [q[0] + VIL[0], q[1] + VIL[1]])).map(stand)) if (q) D.cypress(p, q[0], height(...q), q[1], 1.25);
    /* old olive groves on the hills: round dark trees standing along the contour tracks (CONTOUR metres of height apart) */
    { const at = [], most = this.small ? 900 : 1900, C = D.CONTOUR; for (let i = 0; i < 12000 && at.length < most; i++) {
        let x = lerp(X0 + 6, X1 - 6, h2(i, 611)), z = lerp(Z0 + 6, Z1 - 6, h2(i, 612)), y = height(x, z); if (this.contours(x, z, y) < .6) continue;
        const gx = height(x + .8, z) - height(x - .8, z), gz = height(x, z + .8) - height(x, z - .8), g2 = (gx * gx + gz * gz) / 2.56; if (g2 > .01) { const to = (Math.floor(y / C) + .55) * C - y, t = clamp(to / g2 / 1.6, -5, 5); x += gx * t; z += gz * t; y = height(x, z); }
        if (!clear(x, z) || at.some(q => Math.abs(q[0] - x) < 3 && Math.abs(q[2] - z) < 3)) continue; at.push([x, y, z, i]); }
      this.wildOlives = at.map(q => [q[0], q[1] - .08, q[2], .62 + h2(q[3], 614) * .55, h2(q[3], 613) * 6.28]); }
    /* vineyards on the other bank, in rows that follow the hill */
    const vg = new D.Pile().cyl(.03, .05, 1.1, 4, "#6b5a45", 0, 0, 0).crown(LEAF.vine, "#ffffff", 0, .22, 0, .95, .42, .38, 12, .66, -.7, 3).geo(), at = []; for (let r = 0; r < 28; r++) for (let x = X0 + 8; x < EAST - 8; x += 2.6) { const z = riverZ(x) + 30 + r * 3.4; if (z > Z1 - 4 || !this.vines(x, z) || SOUTH.some(f => Math.hypot(x - f[0], z - f[1]) < f[2])) continue; at.push([x, z, r]); } const O = new T.Object3D(), vc = new T.Color(), vm = D.scatter(vg, D.toon, at, (m, i, j) => { const q = at[i]; O.position.set(q[0], height(q[0], q[1]) + .55, q[1]); O.scale.set(1.15, 1, 1); O.rotation.y = (h2(i, 6) - .5) * .3; O.updateMatrix(); m.setMatrixAt(j, O.matrix); m.setColorAt(j, vc.set(["#a5a274", "#b09a68", "#b8875a", "#a4704e"][Math.floor(noise(q[0] * .05, q[1] * .05) * 3.99)]).multiplyScalar(.92 + .16 * h2(i, 9))); }); for (const c of vm.children) { c.castShadow = c.receiveShadow = true; c.customDepthMaterial = leafDepth; } this.scene.add(vm);
    /* granite Douro boulders along hillsides & riverbanks */
    const rk = new D.Pile();
    for (let i = 0, rn = 0; i < 1200 && rn < (this.small ? 65 : 130); i++) {
      const x = lerp(X0 + 8, X1 - 8, h2(i, 411)), z = lerp(Z0 + 8, Z1 - 8, h2(i, 412));
      const rv = riverAt(x, z), nearBank = rv > 11.5 && rv < 18.5;
      if (!nearBank && !clear(x, z)) continue;
      if (onRoad(x, z).d < 5 || Math.hypot(x - PLACE.mill[0], z - PLACE.mill[1]) < 14 || Math.hypot(x - BRIDGE[0], z - BRIDGE[1]) < 16) continue;
      if (!nearBank && noise(x * .06, z * .06) < .58) continue;
      D.boulder(rk, x, height(x, z) - .06, z, (nearBank ? .75 : .65) + h2(i, 415) * 1.1); rn++;
    }
    this.scene.add(D.spread(p, 0, true, D.toon, 40), D.spread(b, 0), D.spread(rk, .025, true, D.stone, 40));
    /* light, tasteful Mediterranean scrub on terraces that are not yours yet (12 shrubs instead of 34) */
    this.scrub = []; for (let k = 0; k < TER.n; k++) { const q = new D.Pile(); for (let i = 0; i < 12; i++) { const x = lerp(TER.x0 + 2, LANE - 6, h2(i, k + 80)), z = TER.z - (k + .14 + h2(i, k + 90) * .64) * TER.step + bend(x); (this.scrubAt || (this.scrubAt = [])).push([TER.n - 1 - k, x, z, .55 + h2(i, 83) * .8]); D.shrub(q, x, height(x, z), z, .5 + h2(i, 83) * .75, ["#6f7a48", "#99905a", "#58663c", "#a08a56"][i % 4]); } const m = D.mesh(q, .025); this.scene.add(m); this.scrub.push(m); }
    /* what grows on row i belongs to the terrace with number level(i) */
    this.scrub.reverse();
    /* where grass can grow */
    const okGrass = this.okGrass = (x, z) => {
      if (Math.abs(x - LANE) < 3.2 || riverAt(x, z) < 12.2 || onRoad(x, z).d < 3.6) return false;
      if (Math.hypot(x - 8 - YARD[0], z + 11 - YARD[1]) < 15) return false;
      if (Math.hypot((x - 76 - VIL[0]) / 26, (z + 3 - VIL[1]) / 16) < 1) return false;
      if (Math.hypot(x - PLACE.mill[0], z - PLACE.mill[1]) < 11 || Math.hypot(x - PLACE.coop[0], z - PLACE.coop[1]) < 14 || Math.hypot(x - PLACE.super[0], z - PLACE.super[1]) < 14 || Math.hypot(x - PLACE.city[0], z - PLACE.city[1] - 4) < 25 || inCity(x, z) || (inWest(x, z, .9) && z < -108 + MOVE.village[1])) return false;
      /* the crates of olives stand here */ if (Math.abs(x - PLACE.load[0] - 3.28) < 2.7 && Math.abs(z - PLACE.load[1] + 4.32) < 1.15 || Math.abs(x - PLACE.own[0] - 7.5) < 2.7 && Math.abs(z - PLACE.own[1] - .6) < 2.8) return false;
      if (Math.abs(x - PLACE.shed[0]) < 3 && Math.abs(z - PLACE.shed[1]) < 2 || Math.abs(x - PLACE.stable[0]) < 3.2 && Math.abs(z - PLACE.stable[1]) < 1.9) return false;
      const u = (TER.z - (z - bend(x))) / TER.step, f = u - Math.floor(u);
      if (x > TER.x0 - 3 && x < LANE && u > -1 && u < TER.n && f > .855 - .62 / TER.step && f < .855 + .34 / TER.step) return false;
      return true;
    };
    this.plants = [];
  }
  grove() {
    const O = new T.Object3D(); this.O = O; this.slots = []; for (let i = 0; i < SLOTS; i++) { const q = slot(i); q.y = height(q.x, q.z); q.v = i % 3; q.ry = h2(i, 44) * 6.28; this.slots.push(q); } { let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of this.slots) [q.x, q.y, q.z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); this.farm = new T.Sphere(new T.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 9); }
    this.olives = new Grove(this.scene, FINGERS); this.kinds = this.olives.kinds.map((k, v) => ({ t: { spots: k.spots }, all: v ? [] : this.olives.meshes })); for (const q of this.slots) q.v = (q.i === undefined ? this.slots.indexOf(q) : q.i) % this.kinds.length;
    /* old olive trees that belong to nobody, and the groves of the neighbours */
    const wild = [[], [], []]; for (let i = 0, n = 0; i < 1600 && n < (this.small ? 42 : 82); i++) { const x = lerp(X0 + 10, 186, h2(i, 171)), z = lerp(Z0 + 10, Z1 - 8, h2(i, 172)); if (noise(x * .026 + 20, z * .026) < .52 || riverAt(x, z) < 30 || inWest(x, z, 1.1) || onRoad(x, z).d < 8 || (x > TER.x0 - 10 && x < LANE + 6 && flatZ(x, z) > TER.z - TER.n * TER.step - 7 && flatZ(x, z) < TER.z + 10) || Math.hypot(x - 8 - YARD[0], z + 11 - YARD[1]) < 30 || Math.hypot(x - PLACE.mill[0], z - PLACE.mill[1]) < 16 || Math.hypot((x - PLACE.coop[0]) / 1.3, z - PLACE.coop[1]) < 16 || Math.hypot((x - PLACE.super[0]) / 1.3, z - PLACE.super[1]) < 18 || Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) < 56 || SOUTH.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + 4) || (x > 84 + MOVE.vine[0] && x < 136 + MOVE.vine[0] && z > -76 && z < -24) || Math.hypot(x - QUINTA[0] + 3, z - QUINTA[1] - 2) < 18) continue; wild[n++ % 3].push([x, z, 1 + h2(i, 9) * .45, h2(i, 10) * 6.28]); this.under0.push([x, z, 2.3]); }
    this.olives.plant(wild.flat().map(e => [e[0], height(e[0], e[1]) - .08, e[1], e[2] * .85, e[3]])); this.olives.plant(this.wildOlives || []);
    this.ol = new T.InstancedMesh(new T.SphereGeometry(.05, 5, 3).scale(1, 1.3, 1), new T.MeshStandardMaterial({ roughness: .32 }), SLOTS * FULL); this.ol.material.defines.OLIVE = ""; /* gold in the focus */ this.ol.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n if(length(instanceMatrix[1].xyz)>50.) transformed*=clamp(.19+.012*distance(cameraPosition,instanceMatrix[3].xyz),.22,.62)*.01;"); }; this.ol.boundingSphere = this.farm; this.ol.setColorAt(0, new T.Color("#fff")); this.scene.add(this.ol);
    this.fl = new T.InstancedMesh(D.olive(), this.ol.material, 900); this.fl.frustumCulled = false; this.fl.setColorAt(0, new T.Color("#fff")); this.scene.add(this.fl); this.drops = []; this.bigs = []; this.big = null; this.lay = new T.InstancedMesh(D.olive(), this.ol.material, 20 * 70); this.lay.frustumCulled = false; this.lay.setColorAt(0, new T.Color("#fff")); this.lay.count = 0; this.scene.add(this.lay);
  }
  /* a simple tree that would stand right before the lens is left out */
  /* olives that fell beside the net stay on the ground, the oldest ones give way after a few thousand */
  strew(b) { if (!this.lost) { this.lost = new T.InstancedMesh(new T.SphereGeometry(.028, 5, 4).scale(1, 1.2, 1), new T.MeshLambertMaterial({ color: "#1d1a20" }), 3000); this.lost.count = 0; this.lostAt = 0; this.lost.frustumCulled = false; this.scene.add(this.lost); } const O = this.O, v = this.v; for (const o of b.o) if (o.st === 2 && o.out) { b.world(o.i, v); O.position.copy(v); O.rotation.set(o.rx, 0, 1.4); O.scale.setScalar(1); O.updateMatrix(); this.lost.setMatrixAt(this.lostAt, O.matrix); this.lostAt = (this.lostAt + 1) % 3000; this.lost.count = Math.max(this.lost.count, this.lostAt); if (!this.lostAt) this.lost.count = 3000; o.st = 3; b.moved = true; } this.lost.instanceMatrix.needsUpdate = true; }
  blocks(i) { const c = this.cam.position, q = this.slots[i], e = this.eye; if (this.part && !e && i !== this.only) { /* a free view of the net: no other crown in between */ const l = this.look, dx = l.x - c.x, dz = l.z - c.z, L = dx * dx + dz * dz || 1, t = clamp(((q.x - c.x) * dx + (q.z - c.z) * dz) / L, 0, 1); if (Math.hypot(c.x + dx * t - q.x, c.z + dz * t - q.z) < 6.5) return true; } if (e) { if (e.first || !e.tap) return false; { /* the tree you can pick stays: you are about to tap it */ if (i === this.keep) return false; const x = q.x - e.x, y = q.z - e.z, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw), z = x * sn + y * cs; return z > .2 && z < Math.min(9, 5.1 / Math.tan(e.pitch)) && Math.abs(x * cs - y * sn) < 1.9; } } return c.y < q.y + 8.5 && Math.hypot(c.x - q.x, c.z - q.z) < (this.only !== undefined ? 6.5 : 5); }
  /* close by, one tree becomes the detailed one */
  closeup(dt) {
    const s = this.sim.s; let i = this.only !== undefined ? this.only : -1; if (i < -1) { /* the finest tree is for people at work; the others stay as they are */ let d = 9; for (const k in s.trees) { const w = s.trees[k].by > 0 && s.workers.find(w => w.id === s.trees[k].by); if (!w || this.crews && this.crews.has(+k) || (w.st !== "beat" && w.st !== "gather" && w.st !== "net")) continue; const q = this.slots[k], e = Math.hypot(q.x - this.look.x, q.z - this.look.z) - (this.big && this.big.i === +k ? 1.2 : 0) - (this.eye && s.trees[k].by ? 2 : 0); if (s.trees[k].age > .35 && e < d) { d = e; i = +k; } } }
    const t = s.trees[i]; if (!t) i = -1; if ((this.big ? this.big.i : -1) !== i) { if (this.big) { this.big.g.visible = false; this.big.i = -1; } this.big = null; this.dirty = true; if (i >= 0) { const v = i % 3, b = this.big = this.bigs[v] || (this.bigs[v] = new BigTree(v, this.small)); if (!b.g.parent) this.scene.add(b.g); b.g.visible = true; b.place(i, this.slots[i], this.scale(t), t.r); b.net = this.nets.find(n => n.i === i && n.mesh.visible) || null; b.fill(Math.round(t.kg / KG * N), Math.round(t.net / KG * N)); U.power.value = 0; } }
    const b = this.big; if (!b) return; U.aspect.value = this.w / this.h; /* only a leaf that touches the lens is left out */ U.lens.value = !this.eye ? this.part || .4 : this.eye.first ? 1 : (this.eye.now || 6) + .3; if (this.only === undefined) { /* very close to somebody at work: the leaves in between give way */ const at = this.look.d < 14 && s.workers.find(w => w.tree === i && (w.st === "beat" || w.st === "gather" || w.st === "net")), o = at && this.people.get(at.id), e = o && this.screen(o.position.x, o.position.y + 1.5, o.position.z); if (this.eye) U.aimR.value = 0; else U.aimR.value = e ? .62 : 0; if (e && !this.eye) U.aim.value.set(e[0] / this.w * 2 - 1, 1 - e[1] / this.h * 2); b.net = this.nets.find(n => n.i === i && n.mesh.visible) || null; U.show.value = -9; this.sync = (this.sync || 0) - dt; if (this.sync < 0) { this.sync = .25; const on = Math.round(t.kg / KG * N), ly = Math.round(t.net / KG * N); let a = b.count(0); if (a < on) for (const o of b.o) if (o.st === 3 && a < on) { o.st = 0; o.p.copy(b.home[b.o.indexOf(o)]); a++; b.moved = true; } if (a > on + 25) this.knock(a - on); let n = b.count(2) + b.count(1); if (n > ly) { /* handful after handful from the top of the heap; the hands show the rest */ for (const o of b.o.filter(o => o.st === 2).sort((p, q) => q.p.y - p.p.y).slice(0, n - ly)) o.st = 3; b.moved = true; } if (Math.abs(b.r - t.r) > .04) b.tint(t.r); } }
    /* while the net is drawn together, the olives on it come along */
    if (b.net && b.net.loose) {
      const n = b.net, v = this.v; if (!n.ob) { n.load(N); n.who = []; } for (const o of b.o) if (o.st === 2 && !o.out) { b.world(o.i, v); n.add(v.x, v.y, v.z); n.who.push(o); o.st = 5; b.gone[o.i] = 5; } if (n.roll(dt, b.lay || (b.lay = b.layer(1.55)))) b.ol.instanceMatrix.needsUpdate = true;
    } else if (b.net && b.net.pull > 0) { const v = this.v; for (const o of b.o) if (o.st === 2 && !o.out) { if (o.nu === undefined) { b.world(o.i, v); const n = b.net, dx = v.x - n.q.x, dz = v.z - n.q.z; o.nu = clamp((dx * n.tx + dz * n.tz) / 10.4 + .5, 0, 1); o.nv = clamp((-dx * n.tz + dz * n.tx + 3.3) / 12.6, 0, 1); o.nc = n.pull < .03 ? 1 : 0; } b.net.olive(o.nu, o.nv, v); v.y += .06; const to = b.local(v.x, v.y, v.z); /* one that fell late rolls after the others */ if (o.nc < 1) { o.nc = Math.min(1, o.nc + dt * 1.6); o.p.lerp(to, o.nc * o.nc); } else o.p.copy(to); b.moved = true; } } else for (const o of b.o) o.nu = undefined;
    b.step(dt, height);
  }
  knock(n) { const b = this.big; if (n > 0 && U.gripA.value > 0 && this.only === undefined) { const l = b.o.filter(o => !o.st && o.limb === U.grip.value).slice(0, n); for (const o of l) b.loose(o, .7); n -= l.length; if (n < 1) return; } const on = b.o.map((o, k) => k).filter(k => b.o[k].st === 0); if (!on.length || n < 1) return; const c = b.home[on[Math.floor(Math.random() * on.length)]], l = on.sort((x, y) => b.home[x].distanceTo(c) - b.home[y].distanceTo(c)).slice(0, n); U.hit.value.copy(b.world(l[0])); U.hitT.value = 0; U.power.value = .9; for (const k of l) b.loose(b.o[k]); }
  /* which olives you left hanging, as long as nobody else has been at the tree */
  left_(i, t) { const k = this.crews && this.crews.get(+i); if (k && k.ready) return k.up(); const h = this.hung.get(+i); if (!h) return null; if (h.kg === undefined) h.kg = t.kg; if (Math.abs(h.kg - t.kg) > .3) { this.hung.delete(+i); return null; } return h.a; }
  shown(t) { return Math.round(P * clamp(t.kg / KG, 0, 1)); }
  /* giestas on every place that was never worked, a stake with a ribbon where you can plant. While somebody hacks at one it shakes and gets smaller */
  /* the places where your people swing the hoe right now, how much is gone, and how it shakes after a blow */
  cutting() {
    const m = new Map(), c = this.cam.position; for (const w of this.sim.s.workers) if (w.st === "hoe" && w.spot >= 0) { const k = clamp(1 - w.t / HOE, 0, .9999) * 4 + .26, n = Math.floor(k), a = (k - n) * HOE / 4; m.set(w.spot, { k: n / 4, w: n && a < .8 && Math.hypot(w.x - c.x, w.z - c.z) < 40 ? Math.sin(a * 30) * Math.exp(-a * 6) : 0 }); } return m;
  }
  broom() {
    const cuts = this.cutting(), s = this.sim.s, px = this.cam.position.x, pz = this.cam.position.z, /* the full bush only near you */ sig = Math.round(px / 6) + "," + Math.round(pz / 6) + "|" + s.terr.length + "|" + Object.keys(s.trees).join() + "|" + Object.keys(s.clear || {}).join() + "|" + (this.cut ? this.cut.i + this.cut.k.toFixed(3) + this.cut.w.toFixed(2) : "") + [...cuts].map(c => c[0] + ":" + c[1].k + c[1].w.toFixed(2)).join(); if (sig === this.broomed) return; this.broomed = sig;
    if (!this.gi) { const g = D.giesta(), st = D.stake(), mk = (a, m) => { const q = new T.InstancedMesh(a, m, SLOTS * 3); q.boundingSphere = this.farm; if (a.attributes.leaf) q.customDepthMaterial = leafDepth; this.scene.add(q); return q; }; this.gi = mk(g, D.toon); this.gi2 = mk(D.giesta(true), D.toon); this.gi.castShadow = this.gi.receiveShadow = this.gi2.castShadow = this.gi2.receiveShadow = true; this.st = [mk(st, D.toon)]; this.st[0].castShadow = true; }
    const O = this.O; let n = 0, n2 = 0, m = 0; for (let i = 0; i < SLOTS; i++) { if (s.trees[i]) continue; const q = this.slots[i], own = s.terr.includes(q.k), c = this.cut && this.cut.i === i ? this.cut : cuts.get(i) || null;
      if (!(s.clear && s.clear[i])) for (let j = 0; j < (own ? 3 : 1); j++) { const a = q.ry + j * 2.1, r = j ? .75 : .1, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, f = c ? clamp(1 - (c.k * 3 - j) , 0, 1) : 1; if (f <= 0) continue; O.position.set(x, height(x, z) - .04, z); O.rotation.set(c ? c.w * .16 : 0, a * 3, c ? (1 - f) * 1.1 + c.w * .1 : 0); O.scale.setScalar((own ? .72 : 1.05) * (1 + h2(i, 310 + j) * .5) * (.35 + .65 * f)); O.updateMatrix(); if (Math.hypot(q.x - px, q.z - pz) < 24) this.gi.setMatrixAt(n++, O.matrix); else this.gi2.setMatrixAt(n2++, O.matrix); }
      if (own) { const x = q.x + 1.25, z = q.z + .7; O.position.set(x, height(x, z) - .03, z); O.rotation.set(.04, q.ry, -.05); O.scale.setScalar(1); O.updateMatrix(); for (const e of this.st) e.setMatrixAt(m, O.matrix); m++; } }
    this.gi.count = n; this.gi2.count = n2; for (const e of this.st) e.count = m; for (const e of [this.gi, this.gi2, ...this.st]) e.instanceMatrix.needsUpdate = true;
  }
  spot(i, k, out) { const q = this.slots[i], t = this.sim.s.trees[i], s = this.scale(t), p = this.kinds[q.v % this.kinds.length].t.spots[k % this.kinds[q.v % this.kinds.length].t.spots.length], c = Math.cos(q.ry), n = Math.sin(q.ry); out = out || new T.Vector3(); return out.set(q.x + (p[0] * c + p[2] * n) * s, q.y + p[1] * s, q.z + (-p[0] * n + p[2] * c) * s); }
  scale(t) { return .26 + .74 * Math.pow(t.age, .8); }
  tint(r, i) { /* the colours of the harvest: most are black, some still red or violet */ const a = h2(i, 6), b = h2(i, 7), C = this.col2; a < .58 ? C.setRGB(.020 + b * .012, .009, .016) : a < .84 ? C.setRGB(.055 + b * .055, .012, .022) : a < .92 ? C.setRGB(.17 + b * .09, .045, .045) : C.setRGB(.33, .17, .08); return this.col.set("#7c9440").lerp(C, clamp((r - .42) / .12 + (h2(i, 3) - .5) * 1.8, 0, 1)); }
  trees(dt) {
    const s = this.sim.s, O = this.O; let any = false; for (let i = 0; i < SLOTS; i++) if (this.shake[i] > 0) { this.shake[i] = Math.max(0, this.shake[i] - dt * 1.7); any = true; }
    this.olives.busy = !!this.guest; this.tick = (this.tick || 0) - dt; if (!any && !this.dirty && this.tick > 0) { this.olives.draw(this.cam, this.live || [], false); return; } const full = this.dirty || this.tick <= 0; if (this.tick <= 0) this.tick = .6; this.dirty = false; const live = []; let k = 0, moved = full || any;
    /* the olives are only laid out again when something about them changed */
    const cx = this.cam.position.x, cz = this.cam.position.z, near = this.small ? SIGHT : 28; let sig = near, redo = false; if (full) { for (const i in s.trees) { const t = s.trees[i]; if (this.crews && this.crews.has(+i) && this.crews.get(+i).near) continue; sig = (sig * 31 + +i * 7 + this.shown(t) * 3 + Math.round(t.r * 25) + Math.round(t.age * 60) * 11) % 1e9; } if (this.big) sig += this.big.i + 1; if (Math.hypot(cx - (this.olx || 0), cz - (this.olz || 0)) > 3) redo = true; if (sig !== this.sig) redo = true; if (redo) { this.sig = sig; this.olx = cx; this.olz = cz; } }
    for (let i = 0; i < SLOTS; i++) { const t = s.trees[i]; if (!t || (this.big && this.big.i === i) || (this.guest && this.guest.i === i) || this.blocks(i)) continue; const q = this.slots[i], w = this.shake[i], a = this.scale(t); { const e = q.live || (q.live = { x: q.x, y: q.y - .05, z: q.z, ry: q.ry, v: q.v }); e.s = a; e.rx = Math.sin(this.t * 34) * .035 * w; e.rz = Math.cos(this.t * 29) * .035 * w; live.push(e); }
      /* olives look smaller the further away they are. They only grow a little with the distance, so that you can still tell which trees are full */ const far = Math.hypot(q.x - this.cam.position.x, q.z - this.cam.position.z), many = far < 40 ? 2 : 1, big = (many > 1 ? .55 : .7) * Math.pow(Math.max(far, 15) / 15, .45), out = clamp((far - 9) / 14, 0, 1) * .3, ox = (this.cam.position.x - q.x) / far * out, oz = (this.cam.position.z - q.z) / far * out, few = far > 75 ? 2 : 1; if (this.crews && this.crews.has(i) && this.crews.get(i).ready && this.crews.get(i).near) continue; /* its olives are drawn by harvest/crew.js */ if (redo && far < near + 3) { /* right next to you every olive there is, in its own size; the shader makes them a little bigger with the distance */ /* the very same ones that you find when you begin to pick, and those you left */ const fine = far < 12, h = fine && this.left_(i, t), M = fine ? this.most || 3200 : FULL, z = 100; for (let j = 0, l = h ? h.length : this.shown(t) * M / P; j < l && k < SLOTS * FULL; j++) { if (h && !h[j]) continue; const o = fine ? j : (j * 7) % M; this.spot(i, o, this.v); /* hang them on the outside, where the leaves do not cover them */ const e = 1 + clamp((far - 6) / 200, 0, .12), b = clamp((far - 6) / 30, 0, .22); O.position.set(q.x + (this.v.x - q.x) * e + (cx - q.x) / far * b, this.v.y, q.z + (this.v.z - q.z) * e + (cz - q.z) / far * b); O.rotation.set(0, j, .2); O.scale.setScalar(z); O.updateMatrix(); this.ol.setMatrixAt(k, O.matrix); this.ol.setColorAt(k, this.tint(t.r, o + i)); k++; } } else if (redo) for (let j = 0, l = this.shown(t) * many; j < l; j += few) { const o = (j * 7) % (P * many); this.spot(i, o, this.v); O.position.set(this.v.x + ox, this.v.y, this.v.z + oz); O.rotation.set(0, j, .2); O.scale.setScalar(big); O.updateMatrix(); this.ol.setMatrixAt(k, O.matrix); this.ol.setColorAt(k, this.tint(t.r, o + i)); k++; } }
    this.live = live; this.olives.you = this.look; this.olives.draw(this.cam, live, moved); if (redo) { this.ol.count = k; for (const [a, m] of [[this.ol.instanceMatrix, 16], [this.ol.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * m); a.needsUpdate = true; } }
  }
  /* olives come down */
  drop(i, n, from) { const t = this.sim.s.trees[i]; if (!t) return; if (this.crews && this.crews.has(i) && this.crews.get(i).ready) { if (!this.crews.get(i).near) this.dirty = true; return; } if (this.big && this.big.i === i) return this.knock(this.big.count(0) - Math.round(t.kg / KG * N)); this.shake[i] = 1; this.dirty = true; for (let k = 0; k < n && this.drops.length < 320; k++) { const p = from ? from[k % from.length].clone() : this.spot(i, Math.floor(Math.random() * P)); this.drops.push({ p, v: [(Math.random() - .5) * 2.2, Math.random() * 1.2, (Math.random() - .5) * 2.2], g: this.slots[i].y + .2, c: this.tint(t.r, k + i).getHex(), l: 1.6 + Math.random() }); } }
  fall(dt) { const O = this.O; let n = 0; this.drops = this.drops.filter(d => (d.l -= dt) > 0); for (const d of this.drops) { if (d.p.y > d.g || d.v[1] > 0) { d.v[1] -= 15 * dt; d.p.x += d.v[0] * dt; d.p.y += d.v[1] * dt; d.p.z += d.v[2] * dt; if (d.p.y <= d.g) { d.p.y = d.g; if (d.v[1] < -4) { d.v[1] *= -.28; d.v[0] *= .5; d.v[2] *= .5; } else d.v = [0, 0, 0]; } } O.position.copy(d.p); O.rotation.set(d.l * 4, 0, d.l * 3); O.scale.setScalar(d.s || 1.05); O.updateMatrix(); this.fl.setMatrixAt(n, O.matrix); this.fl.setColorAt(n, this.col.setHex(d.c)); n++; } this.fl.count = n; this.fl.instanceMatrix.needsUpdate = true; if (n) this.fl.instanceColor.needsUpdate = true; }

  /* ---- living Douro wildlife: soaring swallows in the valley sky & butterflies over wildflowers ---- */
  wildlife() {
    this.birds = []; const bg = new D.Pile().box(.14, .1, .52, "#243044", 0, 0, 0).box(.12, .06, .34, "#f3eee2", 0, -.05, .04).tri([[0, .02, -.22], [-.14, .02, -.48], [.14, .02, -.48]], "#243044").geo();
    const wgL = new D.Pile().tri([[0, 0, .12], [-.62, .05, -.08], [0, 0, -.14]], "#243044").geo();
    const wgR = new D.Pile().tri([[0, 0, .12], [0, 0, -.14], [.62, .05, -.08]], "#243044").geo();
    for (let i = 0; i < (this.small ? 10 : 18); i++) {
      const g = new T.Group(), wl = new T.Mesh(wgL, D.toon2), wr = new T.Mesh(wgR, D.toon2);
      g.add(new T.Mesh(bg, D.toon2), wl, wr);
      const cx = lerp(-120, 150, h2(i, 511)), cz = lerp(-125, 45, h2(i, 512));
      this.scene.add(g);
      this.birds.push({ g, wl, wr, cx, cz, rx: 18 + h2(i, 513) * 32, rz: 14 + h2(i, 514) * 26, y: height(cx, cz) + 18 + h2(i, 515) * 22, sp: .14 + h2(i, 516) * .12, ph: h2(i, 517) * 6.28, dir: i % 2 ? 1 : -1 });
    }
    this.flies = []; const fc = ["#f7da48", "#f6f2e2", "#ef8e38", "#e8b44c"];
    const flL = new T.PlaneGeometry(.11, .09); flL.translate(-.055, 0, 0);
    const flR = new T.PlaneGeometry(.11, .09); flR.translate(.055, 0, 0);
    for (let i = 0; i < (this.small ? 14 : 26); i++) {
      const mat = new T.MeshBasicMaterial({ color: fc[i % 4], side: T.DoubleSide });
      const g = new T.Group(), wl = new T.Mesh(flL, mat), wr = new T.Mesh(flR, mat);
      wl.rotation.x = wr.rotation.x = -Math.PI / 2; g.add(wl, wr);
      const cx = lerp(TER.x0 + 8, YARD[0] + 24, h2(i, 531)), cz = lerp(TER.z - TER.n * TER.step - 6, TER.z + 8, h2(i, 532));
      this.scene.add(g);
      this.flies.push({ g, wl, wr, cx, cz, r: 2.2 + h2(i, 533) * 3.8, sp: .55 + h2(i, 534) * .55, ph: h2(i, 535) * 6.28 });
    }
    /* friendly village locals strolling gently around the hilltop square & fountain by day */
    this.locals = [];
    const V = (x, z) => [x + VIL[0], z + VIL[1]];
    [
      ["Beatriz", V(76, -9.5), 7.2, 5.2, .16, 0],
      ["Manuel", V(66, -4), 8.5, 4.4, -.13, 1.8],
      ["Carmo", V(86, -6), 7.8, 5.5, .14, 3.1],
      ["Tiago", V(56, 3), 9.5, 4.0, .15, 4.5],
      ["Isabel", V(76, -16), 9.0, 4.2, -.12, 5.4]
    ].forEach(([name, c, rx, rz, sp, ph]) => {
      const o = M.person(name, .96, true); o.visible = false; this.scene.add(o);
      this.locals.push({ o, cx: c[0], cz: c[1], rx, rz, sp, ph });
    });
  }
  lifeTick(dt) {
    const day = this.wm.uniforms.day.value > .45, t = this.t, h = this.sim.hour;
    if (this.birds) for (const b of this.birds) {
      b.g.visible = day; if (!day) continue;
      const a = t * b.sp * b.dir + b.ph, na = a + .05 * b.dir;
      const x = b.cx + Math.cos(a) * b.rx, z = b.cz + Math.sin(a) * b.rz;
      const nx = b.cx + Math.cos(na) * b.rx, nz = b.cz + Math.sin(na) * b.rz;
      b.g.position.set(x, b.y + Math.sin(t * .7 + b.ph) * 2.4, z);
      b.g.rotation.set(0, Math.atan2(nx - x, nz - z), -b.dir * .28);
      const fl = Math.sin(t * 7.5 + b.ph * 3) > -.2 ? Math.sin(t * 10 + b.ph) * .55 : .08;
      b.wl.rotation.z = fl; b.wr.rotation.z = -fl;
    }
    if (this.flies) for (const f of this.flies) {
      f.g.visible = day && this.sim.season !== 1 && Math.hypot(f.cx - this.cam.position.x, f.cz - this.cam.position.z) < 55;
      if (!f.g.visible) continue;
      const a = t * f.sp + f.ph, x = f.cx + Math.cos(a) * f.r, z = f.cz + Math.sin(a * 1.3) * f.r * .8;
      f.g.position.set(x, height(x, z) + .75 + Math.sin(t * 2.6 + f.ph) * .35, z);
      f.g.rotation.y = Math.atan2(-Math.sin(a) * f.r, Math.cos(a * 1.3) * f.r * 1.04);
      const fl = Math.sin(t * 18 + f.ph) * 1.05;
      f.wl.rotation.z = fl; f.wr.rotation.z = -fl;
    }
    if (this.locals && !this.rounds) { /* everybody gets a round that leads past houses, stalls and the fountain, not through them */
      const free = (x, z) => !this.solid.some(b => { if (b[7] === "camera") return false; const dx = x - b[0], dz = z - b[1]; if (Math.abs(dx) > 14 || Math.abs(dz) > 14) return false; const q = Math.cos(b[2]), s = Math.sin(b[2]); return Math.abs(dx * q - dz * s) < b[3] + .5 && Math.abs(dx * s + dz * q) < b[4] + .5; }) && !Object.values(this.rooms).some(r => r.holds(x, z, .5));
      this.rounds = this.locals.map((l, i) => { const { cx, cz, rx, rz } = l; for (let k = 0; k < 900; k++) { const far = Math.min(9, k * .012), X = cx + (h2(k, i * 3) * 2 - 1) * far, Z = cz + (h2(k, i * 3 + 1) * 2 - 1) * far, m = 1 - h2(k, i * 3 + 2) * Math.min(.62, k * .003), A = k ? rx * m : rx, B = k ? rz * (.55 + .45 * m) : rz; let ok = 1; for (let q = 0; q < 64 && ok; q++) if (!free(X + Math.cos(q * .09817) * A, Z + Math.sin(q * .09817) * B)) ok = 0; if (ok) { Object.assign(l, { cx: X, cz: Z, rx: A, rz: B, sp: l.sp * Math.min(2, rx / A) }); return 1; } } l.off = 1; return 0; });
    }
    if (this.locals) for (const l of this.locals) { if (l.off) continue; l.o.userData.seen = this.frame;
      const show = h > 8 && h < 20.5 && Math.hypot(l.cx - this.cam.position.x, l.cz - this.cam.position.z) < 120;
      l.o.visible = show; if (!show) continue;
      const pause = Math.sin(t * .22 + l.ph * 2) > .72;
      if (!pause) l.at = (l.at || l.ph) + dt * l.sp;
      const a = l.at || l.ph, x = l.cx + Math.cos(a) * l.rx, z = l.cz + Math.sin(a) * l.rz;
      const vx = -Math.sin(a) * l.rx * l.sp, vz = Math.cos(a) * l.rz * l.sp, spd = pause ? 0 : Math.hypot(vx, vz);
      l.o.position.set(x, height(x, z), z);
      if (spd > .2) { l.o.rotation.y = Math.atan2(vx, vz); l.o.userData.step += M.paces(Math.min(2.6, spd)) * dt; }
      M.pose(l.o, spd > .2 ? M.walk(l.o, Math.min(2.6, spd)) : M.stand(t, l.o), Math.min(1, dt * 8));
    }
  }
  /* ---- things that come and go ---- */
  pool(make, n) { return Array.from({ length: n }, () => { const o = make(); o.visible = false; this.scene.add(o); return o; }); }
  things() {
    this.nets = Array.from({ length: this.small ? 8 : 14 }, () => { const n = new D.Net(); this.scene.add(n.mesh); return n; }); this.pairs = this.pool(() => { const g = new T.Group(); for (const x of [-.32, .32]) { const b = D.bucket(.27); b.position.x = x; g.add(b); } return g; }, 24); const box = () => { const g = new T.Group(); g.add(D.chest(1.1, .5, .75, "#b98f55")); const o = new T.Group(), q = D.bed(.99, .64, .06, 480); q.position.y = .455; o.add(q, D.mesh(new D.Pile().box(1.04, .02, .69, "#1d1920", 0, .43, 0), 0, false)); g.add(o); return g; };
    this.pile = this.pool(box, 24); this.solid.push([PLACE.load[0] + 3.28, PLACE.load[1] - 4.32, 0, 2.43, .86, 1.2, "crates"]); this.crates12 = this.pool(D.twelve, 10); const can = () => D.mesh(new D.Pile().cyl(.32, .32, .85, 10, "#cfd3d2", 0, .42, 0).cyl(.12, .3, .18, 8, "#aab2b2", 0, .94, 0).box(.34, .3, .04, "#e2c35a", 0, .45, .31), .03); this.yard = {}; for (const k of ["miller", "coop", "own"]) this.yard[k] = { box: this.pool(box, 14), can: this.pool(can, 12) };
    this.kids = [0, 1, 2, 3, 4].map(i => { const o = M.person("kid" + i, .62); o.visible = false; this.scene.add(o); return o; }); this.seekers = new Map(); this.ring = new T.Mesh(new T.RingGeometry(1.15, 1.35, 32), new T.MeshBasicMaterial({ color: 0xfff3c4, side: T.DoubleSide, depthTest: false, transparent: true })); this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; this.ring.renderOrder = 9; this.scene.add(this.ring);
  }
  yardAt(k) { return k === "miller" ? [PLACE.mill[0] + 5.3, PLACE.mill[1] - 3.3, PLACE.mill[0] + 5.2, PLACE.mill[1] - 1.4] : k === "coop" ? [PLACE.coop[0] - 12, PLACE.coop[1] + 2.5, PLACE.coop[0] - 11.8, PLACE.coop[1] + 6] : [PLACE.own[0] + 5.6, PLACE.own[1] + 1.4, PLACE.own[0] + 5.7, PLACE.own[1] - 1.5]; }
  /* crates and cans outside are as solid as walls, as far as they reach */
  inYard(k, a, b) { const y = this.yard[k], [x, z, cx, cz] = this.yardAt(k), set = (o, x, z, n, w, dx, dz, hw, hd) => { const c = Math.min(n, w) - 1, r = n > w ? 1 : 0; o[0] = x + c * dx / 2; o[1] = z + r * dz / 2; o[3] = n ? hw + c * dx / 2 : -9; o[4] = hd + r * dz / 2; }; if (!y.solid) { y.solid = [0, 1].map(() => [0, 0, 0, -9, 0, 1, "crates"]); this.solid.push(...y.solid); } set(y.solid[0], x, z, Math.min(a, 14), 4, 1.25, .95, .55, .38); set(y.solid[1], cx, cz, Math.min(b, 12), 6, .72, .8, .32, .32); }
  heaps() {
    const s = this.sim.s, lay = (l, n, x, z, w, dx, dz, dy, m = 0) => l.forEach((o, i) => { o.visible = i < Math.max(n, m); /* a crate with another one on it has no olives above its rim */ if (o.children[1]) o.children[1].visible = i < n && i + w * 2 >= Math.max(n, m); if (o.visible) { const c = i % w, r = Math.floor(i / w) % 2, y = Math.floor(i / (w * 2)); o.position.set(x + c * dx, height(x, z) + y * dy, z + r * dz); } }); lay(this.pile, Math.ceil(s.pile / 20), PLACE.load[0] + 1.4, PLACE.load[1] - 4.8, 4, 1.25, .95, .5, 8);
    for (const k in this.yard) { const m = s.press[k], [x, z, cx, cz] = this.yardAt(k), R = this.rooms[k === "miller" ? "mill" : k], [kg, oil] = R.stock(m.kg, m.oil); R.st.visible = Math.hypot(R.x - this.cam.position.x, R.z - this.cam.position.z) < 50; lay(this.yard[k].box, Math.ceil(kg / 20), x, z, 4, 1.25, .95, .5); this.inYard(k, Math.ceil(kg / 20), Math.ceil(oil / 6)); lay(this.yard[k].can, Math.ceil(oil / 6), cx, cz, 6, .72, .8, 0); }
    /* the bottles you brought to the shops */ for (const k of ["super", "city"]) { const R = this.rooms[k]; R.stock(0, s.sent[k]); R.st.visible = Math.hypot(R.x - this.cam.position.x, R.z - this.cam.position.z) < 50; }
    this.crates12.forEach((o, i) => { const b = s.boxes[i]; o.visible = !!b; if (b) { o.position.set(b.x, this.lie(b.x, b.z), b.z); o.userData.set(b.ob); } });
    this.pairs.forEach((o, i) => { const b = s.buckets[i]; o.visible = !!b; if (b) { o.position.set(b.x, height(b.x, b.z), b.z); this.load(o, b.kg / 20); o.children[1].visible = b.kg > 10.2; } }); this.stalls.forEach((o, i) => { o.visible = i < s.market.stalls; const n = Math.max(0, Math.min(45, s.market.stock - i * 45)); if (o.userData.bottles && o.userData.bottles.set) o.userData.bottles.set(n, 45); }); this.scrub.forEach((m, k) => m.visible = !s.terr.includes(k)); this.broom(); this.own.visible = !!s.ownPress; this.site.visible = !s.ownPress;
    /* update seasonal ground, grass & wildflower visuals automatically when the season turns */
    if (this.lastSeason !== this.sim.season) { this.mead = this.mead && ([...this.mead.mesh, this.mead.low].forEach(m => this.scene.remove(m)), null);
      this.paint();
      const se = this.sim.season || 0;

      
    }
    /* diegetic farmhouse interior: gold stack scales with cash & organic certificate hangs on the wall when earned */
    const hr = this.rooms && this.rooms.house && this.rooms.house.g.userData;
    if (hr && hr.gold) { const gLvl = clamp(s.money / 6000, 0, 1.6); hr.gold.visible = s.money > 150; hr.gold.scale.set(1, .35 + gLvl * 1.1, 1); }
    if (hr && hr.cert) hr.cert.visible = !!s.label;
  }

  /* ---- people ---- */
  away(q) { const e = this.eye || this.look; return Math.hypot(e.x - q[0], e.z - q[1]) > 95; }
  /* somebody who has time: at a table with a glass, looking at a phone, at a computer. q comes from spot() or leisure() in sim.js */
  idle(o, c, q, E) {
    const t = this.t, tk = this.sim.talking === c.id, da = (tk && c.look !== undefined ? c.look : q[2]) - o.rotation.y; o.visible = true; o.position.set(q[0], height(q[0], q[1]) + (q[4] || 0), q[1]); o.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * E; const how = tk && q[3] !== "glass" ? "talk" : q[3]; let p;
    if (how === "glass") { const g = this.prop(o, "glass", () => D.mesh(new D.Pile().cyl(.045, .035, .13, 7, "#7a2f3c", 0, 0, 0), .01, false)); g.position.copy(o.userData.hands[1]); g.position.z += .05; g.position.y += .03; p = M.drink(o, t); }
    else if (how === "cell") { const g = this.prop(o, "cell", D.cell), h = o.userData.hands[1]; g.position.set(h.x, h.y + .05, h.z + .03); g.rotation.set(-.75, 0, 0); p = M.ring(o, t, false); }
    else { this.prop(o, ""); p = how === "talk" ? M.talk(o, t) : how === "type" ? M.toil(o, t * 1.4) : M.stand(t, o); } M.pose(o, p, E);
  }
  prop(o, name, make) { const p = o.userData.props; for (const k in p) p[k].visible = k === name; if (name && !p[name]) { p[name] = make(); o.add(p[name]); } return name ? p[name] : null; }
  /* somebody in the crowd gets a proper face once you talk with them. saying: until when the words last, so that the mouth moves with them */
  someone(map, id, name, scale, crowd) { let o = map.get(id); const was = o && !crowd && o.userData.crowd ? o : null; if (was) { this.scene.remove(was); o = null; } if (!o) { o = M.person(name, scale, crowd); this.scene.add(o); map.set(id, o); o.userData.crowd = crowd; if (was) { const { p, step, v, pos } = was.userData; Object.assign(o.userData, { p, step, v, pos }); o.position.copy(was.position); o.rotation.copy(was.rotation); } } o.userData.seen = this.frame; o.userData.say = this.sim.talking === id && performance.now() < this.sim.saying ? 1 : 0; return o; }
  /* a tool that both hands hold: it starts at b and points along d */
  held(o, name, make, h) { const m = this.prop(o, name, make); m.position.copy(h.b); m.quaternion.setFromUnitVectors(this.up || (this.up = new T.Vector3(0, 1, 0)), h.d); return m; }
  /* the net that belongs to a tree which somebody is working on */
  netOf(i) { let n = this.nets.find(n => n.i === i); if (!n) { n = this.nets.find(n => n.use !== this.frame && n.use !== this.frame - 1); if (!n) return null; n.k = 1; n.pull = 0; n.place(this.slots[i], i); } n.use = this.frame; return n; }
  /* the very tools you pick with: which one this person has, and how to make it */
  tool(w) { const k = this.sim.combed(w) ? this.sim.shaker(this.sim.pickers().indexOf(w)) : 0; return k ? ["shaker" + k, () => shakerOf(k)] : ["pole", () => rodOf(this.olives.bark, 7)]; }
  /* whoever picks near you does it with the net, the olives and the tools of harvest/ (Samuel: "it should look the same as when I do it"). The nearest few trees, also those that somebody left with a net below */
  crewsAt(dt, run_) {
    const s = this.sim.s, m = this.crews || (this.crews = new Map()), c = this.cam.position, want = []; for (const i in s.trees) { const t = s.trees[i]; if (t.by < 0 || this.guest && this.guest.i === +i || +i === this.only) continue; const w = t.by > 0 && s.workers.find(w => w.id === t.by && w.tree === +i), q = this.slots[i], d = Math.hypot(q.x - c.x, q.y + 1 - c.y, q.z - c.z) - (m.has(+i) ? 6 : 0); if (d > 68 || !(w ? ["net", "beat", "gather", "nap"].includes(w.st) || w.st === "go" && (t.spread || Math.hypot(w.x - q.x, w.z - q.z) < 14) : t.spread && !this.rests.has(+i))) continue; want.push([d, +i, t, w]); }
    want.sort((a, b) => a[0] - b[0]); want.length = Math.min(want.length, this.small ? 2 : 4); const keep = new Set(want.map(q => q[1])); let made = false;
    for (const [i, k] of m) if (!keep.has(i)) { const t = s.trees[i], w = k.w; /* done: the net stays until its picker needs it at the next tree */ if (k.ready && t && !t.by && !t.spread && !(this.guest && this.guest.i === i) && w && w.st !== "net" && (k.late = (k.late || 0) + dt) < 25 && Math.hypot(k.g.position.x - c.x, k.g.position.z - c.z) < 74) { if (k.pail.visible) k.rest(); k.step(dt * run_, true); continue; } this.uncrew(i); }
    for (const [, i, t, w] of want) {
      let k = m.get(i); if (!k && !made) { made = true; const q = this.slots[i], p = this.v.set(q.x, q.y - .05, q.z); try { k = new Crew({ scene: this.scene, pos: p, seed: seedOf(q.v), size: this.scale(t), turn: q.ry, height: (x, z) => this.lay_(x + q.x, z + q.z) - q.y + .05, kg: t.kg, net: t.net, lie: t.lie, full: KG, rock: TX.rockN.value }); } catch (e) { console.error(e); continue; } m.set(i, k); const on = () => { k.ready = true; this.dirty = true; this.sig = -1; }; if (this.r.compileAsync) this.r.compileAsync(k.g, this.cam, this.scene).then(on, on); else on(); }
      if (!k || !k.ready) continue; const d = Math.hypot(k.g.position.x - c.x, k.g.position.y + 1.5 - c.y, k.g.position.z - c.z); if (k.close(d)) { this.dirty = true; this.sig = -1; } k.g.visible = !w || w.st !== "go"; k.busy = !!w && w.st !== "go"; k.d = d; k.tier = w && this.sim.combed(w) ? this.sim.shaker(this.sim.pickers().indexOf(w)) : 0;
      /* somebody stopped halfway: how it lies goes into the farm, only the last few trees keep it */ if (!w && t.spread && !t.lie) { t.lie = k.keep(); t.lay = ++s.uid; Object.values(s.trees).filter(q => q.lie).sort((a, b) => (b.lay || 0) - (a.lay || 0)).slice(4).forEach(q => { delete q.lie; }); k.stage = ""; k.hum = k.swing = null; k.busy = false; }
    }
    /* the grass lies flat below the nearest net */ if (!this.guest && (this.flat = (this.flat || 0) - dt) < 0) { this.flat = .4; let b = null, bd = 60; for (const k of m.values()) if (k.g.visible && k.d < bd) { bd = k.d; b = [k.g.position, k.tex]; } for (const r of this.rests.values()) if (r.net) { const d = r.position.distanceTo(c); if (d < bd) { bd = d; b = [r.position, r.net]; } } if ((b && b[1] || null) !== this.pressed) { if (b) HU.uNet.value = b[1]; this.meadow_(b && b[0], b && b[1]); } }
    /* and the tree next to you feels the blows */ for (const h of this.olives.heroes) h.k = null; for (const [i, k] of m) { const l = this.slots[i].live, h = l && l.hero; if (l) l.busy = k.busy; if (!h || !k.ready || !k.busy) continue; h.k = k; for (let j = 0; j < 4; j++) { h.own.uHit.value[j].copy(k.sway.uHit[j]); h.own.uDir.value[j].copy(k.sway.uDir[j]); } h.own.uShake.value.copy(k.sway.uShake); } for (const h of this.olives.heroes) if (!h.k) { h.own.uShake.value.w = 0; h.own.uHit.value.forEach(v => v.set(0, -99, 0, 0)); }
  }
  uncrew(i) { const k = this.crews && this.crews.get(i); if (!k) return; this.crews.delete(i); /* the first one's materials stay prepared for the next ones */ if (this.pressed === k.tex) this.meadow_(null); if (!this.warm) { this.warm = k; k.g.removeFromParent(); } else k.dispose(); this.dirty = true; this.sig = -1; const l = this.slots[i].live; if (l) l.busy = false; }
  folk(dt, run) {
    this.crewsAt(dt, run || 0); const s = this.sim.s, t = this.t, go = dt * (run || 0), W = this.v, E = Math.min(1, dt * (8 + 3 * run)); let ln = 0, gripping = false;
    for (const w of s.workers) {
      const o = this.someone(this.people, w.id, w.name, w.kid && w.age < 17 ? .92 : 1), u = o.userData, home = w.st === "home" || w.st === "boss"; o.visible = !home; if (home) { u.pos = null; u.nap = false; const q = this.sim.leisure(w); if (q && !this.away(q)) this.idle(o, w, q, E); continue; }
      let x = w.x, z = w.z, y, ang = w.a, prop = "", p = null, fast = 9, flat = false, ride = null; const tree = w.tree >= 0 && s.trees[w.tree] ? s.trees[w.tree] : null, q = tree && this.slots[w.tree], busy = tree && (w.st === "net" || w.st === "beat" || w.st === "gather" || w.st === "nap"), k_ = busy && this.crews.get(w.tree), crew = k_ && k_.ready ? k_ : null, net = busy && !k_ ? this.netOf(w.tree) : null, bike = (w.lane === "road" && (w.st === "start" || w.st === "leave")) || w.st === "toride";
      if (w.st === "drive") { const r = s.rides.find(r => r.id === w.ride), m = r && this.rides.get(r.id); if (m) { const a = m.rotation.y; if (r.kind !== "donkey" && r.kind !== "tractor" && r.st !== "load" && r.st !== "sell" && r.st !== "unload") { o.visible = false; u.pos = null; continue; } ang = a; if (r.kind === "tractor") { x = m.position.x - Math.sin(a) * .5; z = m.position.z - Math.cos(a) * .5; y = m.position.y + .92; ride = "sit"; } else { x = m.position.x + Math.sin(a) * 1.35 + Math.cos(a) * 1.02; z = m.position.z + Math.cos(a) * 1.35 - Math.sin(a) * 1.02; ride = r.kind; } } }
      /* where the work happens around the tree */
      let task = null; if (crew) { const g = crew.g.position, at = u.pos || w; task = crew.plan(w, tree, at.x - g.x, at.z - g.z, go); x = task.x + g.x; z = task.z + g.z; ang = task.a; fast = 4.4; }
      if (net) {
        const [px, pz] = net.spot, down = Math.atan2(-net.tz, net.tx), slow = this.sim.owns("nets") ? 1 : 2; net.tug = 0; net.full = clamp(tree.net / KG, .04, 1);
        if (w.st === "net") { /* throw it out, then walk to the corner and pull it straight */ net.k = clamp(1.02 - w.t / (3 * slow), .04, .999); net.pull = 0; x = px; z = pz; ang = net.look; fast = 4 * run + 1; if (net.fresh) net.clock = Math.max(0, 3 * slow - w.t); if (net.clock > 2.4) { const e = net.at(1.02, .03, W); x = e.x; z = e.z; ang = net.look; } }
        else if (w.st === "beat" || w.st === "nap") { net.k = 1; net.pull = 0; const n = Math.floor((1 - tree.kg / KG) * 11), a = down + ((w.tree + w.id) % 2 ? 1 : -1) * (1.35 - n * .27), r = 3.15; /* on the open side, where you can see them */ x = q.x + Math.sin(a) * r; z = q.z + Math.cos(a) * r; ang = Math.atan2(q.x - x, q.z - z); fast = 2.2 * run + .5; }
        else { net.k = 1; fast = 5 * run + 1; net.pull = w.t > 0 ? clamp(1 - w.t / (slow > 1 ? 7.8 : 5), .001, .999) : 1; const e = net.body(); x = e.x; z = e.z; ang = e.look; if (net.pull === 1) { x = px; z = pz; } }
      }
      /* whoever sleeps lies where they fell asleep */ if (w.st === "nap") { if (u.lay === undefined) u.lay = o.rotation.y; if (u.pos) { x = u.pos.x; z = u.pos.z; } ang = u.lay; } else u.lay = undefined;
      /* nobody jumps: the body walks to where it should be */
      const at = u.pos || (u.pos = { x, z }); let dx = x - at.x, dz = z - at.z, l = Math.hypot(dx, dz); const most = l > 9 || ride || bike ? 1e9 : Math.max(.001, fast * Math.max(1, run) * dt), m = l > most ? most / l : 1; dx *= m; dz *= m; at.x += dx; at.z += dz; const v = run && dt > 0 ? Math.min(6, Math.hypot(dx, dz) / dt / run) : 0; u.v = (u.v || 0) + (v - (u.v || 0)) * Math.min(1, dt * 12); const move = u.v > .35, sp = u.v; x = at.x; z = at.z; if (l > .25 && net && move && w.st !== "net" && !(w.st === "gather" && net.bo && net.bo.hold && l < 1)) ang = w.st === "beat" ? ang : Math.atan2(dx, dz); if (task && move && l > .3 && !task.hold && !task.aim) ang = Math.atan2(dx, dz); if (move && !bike && !ride) { const st0 = Math.floor(u.step * 2); u.step += M.paces(sp) / sp * Math.hypot(dx, dz) / u.size; const st1 = Math.floor(u.step * 2); if (Math.hypot(x - this.cam.position.x, z - this.cam.position.z) < 28) { if (st1 !== st0) { this.stepPrint(x, z, o.rotation.y, st1 % 2 ? 1 : -1, "boot", M.landing(sp)); if (this.heard) this.heard(this.paved(x, z) ? "stone" : onRoad(x, z).d < 2.7 ? "road" : "grass", x, z, sp); } const gx = Math.sin(o.rotation.y) * .4, gz = Math.cos(o.rotation.y) * .4; u.grade = (u.grade || 0) + (clamp((height(x + gx, z + gz) - height(x - gx, z - gz)) / .8, -.45, .45) - (u.grade || 0)) * Math.min(1, dt * 8); } else u.grade = 0; } if (y === undefined) { y = bike ? road(w.s).h + .12 : height(x, z); if (net && w.st !== "nap") { const n = (net.pull < .3 || (net.bo && !net.bo.hold)) && net.k > .9 ? net.under(x, z) : null; if (n && n.y < y + .5) y = Math.max(y, n.y); } }
      if (ride === "sit") p = M.steer(o, t, run ? 1 : 0); else if (ride === "donkey") p = M.hold(o, t, sp > .3 ? sp : 0, true); else if (ride) p = sp > .3 ? M.hold(o, t, sp) : M.stand(t, o); else if (bike) { prop = "bike"; u.pedal = (u.pedal || 0) + Math.hypot(dx, dz) * 1.5; p = M.bike(o, u.pedal); }
      else if (task && w.st !== "nap") { const g = crew.g.position, r = crew.act(o, { x: x - g.x, y: y - g.y, z: z - g.z, a: o.rotation.y }, move, sp, t, M); p = r.p; if (r.h) { const q = this.tool(w); this.held(o, prop = q[0], q[1], r.h); } /* and you hear it: the blow or the motor, then the olives on the net */ if (this.heard) { if (crew.hit) { this.heard("branch", x, z); crew.rain = .22; } if (crew.hum && (crew.buzz = (crew.buzz || 0) - dt) < 0) { crew.buzz = .24; this.heard("shake", x, z); if ((crew.drum = !crew.drum)) this.heard("patter", g.x, g.z); } if (crew.rain > 0 && (crew.rain -= dt) <= 0) this.heard("patter", g.x, g.z); } crew.hit = false; }
      else if (w.st === "net") { if (move && sp > 1) p = M.walk(o, sp); else if (net && net.clock > 2.4) { const c = Math.max(0, Math.sin((net.clock - 2.4) * 3.2)); net.tug = c; p = M.tug(o, t, c); } else p = M.cast(o, t, net ? net.clock / .62 : 2); }
      else if (w.st === "beat") {
        const legs = move ? M.walk(o, sp) : null; if (this.sim.combed(w)) { const big = this.big && this.big.i === w.tree && this.only === undefined ? this.big : null, h = M.shaker(o, t, run && !move, legs); if (big && !move && run) { if (u.limbAt === undefined || (u.limbAt -= go) < 0 || !big.left(u.limb)) { u.limbAt = 5; let best = -1, bn = 0; big.k.limbs.forEach((node, li) => { const n = big.left(li), e = W.copy(big.k.nodes[node].p).applyMatrix4(big.g.matrixWorld), d = Math.hypot(e.x - x, e.z - z); if (n * (1 / (1 + d)) > bn) { bn = n / (1 + d); best = li; } }); u.limb = best; } if (u.limb >= 0) { gripping = true; U.grip.value = u.limb; } } h.d.set(-.06, 1, .42).normalize(); this.held(o, prop = this.tool(w)[0], this.tool(w)[1], h); p = h.p; }
        else { const h = M.beat(o, t, move ? .3 : ((1 - w.t) + .76) % 1, legs); this.held(o, prop = "pole", this.tool(w)[1], h); p = h.p; } }
      else if (w.st === "gather" && w.t > 0) { const e = net && net.body(); p = e && e.hold && Math.hypot(e.x - x, e.z - z) < .7 ? M.lift(o, t, e.high, move ? sp : 0) : move && sp > .4 ? M.walk(o, sp) : M.stand(t, o, 0); }
      else if (w.st === "gather") { /* handful after handful, first one bucket, then the other */ prop = "pair"; const g = this.prop(o, prop, this.fillmaker), far = w.load > 10, f = (u.sc = (u.sc || 0) + go * .52) % 1, h = M.fill(o, t, f, far), l = g.children[2]; this.load(g, w.load / 20); p = h.p; l.visible = h.held; l.position.set((u.hands[0].x + u.hands[1].x) / 2, (u.hands[0].y + u.hands[1].y) / 2 + .03, (u.hands[0].z + u.hands[1].z) / 2 + .04); if (h.pour && run && (u.sp = !u.sp)) { const v = new T.Vector3(l.position.x, l.position.y - .02, l.position.z); o.localToWorld(v); this.spill(v, 0, 0, y + .12 + .3 * clamp(w.load / 10 - (far ? 1 : 0), 0, 1), tree ? tree.r : .8, 3); } }
      else if (w.st === "hoe" || w.st === "dig" && w.t > SOIL) { const k = w.st === "hoe" ? (1 - w.t / HOE) * 4 : (1 - (w.t - SOIL) / (DIG - SOIL)) * 3, h = M.chop(o, t, clamp(k, 0, 3.999) % 1); this.held(o, prop = "hoe", D.hoe, h); p = h.p; }
      else if (w.st === "dig") p = M.scoop(o, t);
      else if (w.st === "drop") { const h = M.tip(o, clamp(1 - w.t / 2.6, 0, 1)); prop = "tip"; this.tipped(o, h, w.load > 0 ? clamp(w.load / 20, .1, 1) : 0); p = h.p; if (w.load > 0 && w.t < 1.9 && run && (u.sp = !u.sp)) { const v = new T.Vector3(h.x, h.y - .1, h.z + .34); o.localToWorld(v); this.spill(v, Math.sin(o.rotation.y) * .8, Math.cos(o.rotation.y) * .8, y + (w.into ? .85 : .4), w.ripe || .8, 3); } }
      else if (w.st === "nap") { flat = true; prop = ""; p = M.stand(t * .5, o, 0); p[10] = -.12; p[11] = 1.2; p[12] = .16; p[13] = .12; p[14] = 1.16; p[15] = .17; p[9] = .3; }
      else if (w.job === "carry" && w.load > .5) { prop = "yoke"; const g = this.prop(o, prop, D.yoke); g.position.set(0, 1.52 + (u.p[1] - .93), -.02); g.rotation.z = Math.sin(u.step * 6.283) * .05; g.userData.b.forEach((b, i) => { b.visible = w.load > i * 10 + .5; b.rotation.x = Math.sin(u.step * 12.566 + i) * (move ? .1 : .02); b.position.y = -.95 + (move ? Math.sin(u.step * 12.566 + i) * .03 : 0); }); p = M.yoke(o, sp); }
      else if (w.load > .5) { prop = "hands"; this.pails(o, w.load / 20, move); p = M.buckets(o, sp); }
      else if (w.st === "cheer") p = M.cheer(o, t); else if (w.st === "work") p = w.job === "sell" ? M.sell(o, t) : w.job === "press" && !s.press[this.sim.pressAt.k].on ? M.stand(t, o) : M.toil(o, t);
      else if (move) { p = M.walk(o, sp); if ((w.job === "pick" || w.job === "plant") && w.k >= 0) { prop = w.job === "plant" ? "hoe" : this.tool(w)[0]; const h = { b: W.set(.33, .7, -.35), d: (this.sd || (this.sd = new T.Vector3())).set(.02, .8, .62).normalize() }; this.held(o, prop, prop === "hoe" ? D.hoe : this.tool(w)[1], h); p[13] = .34; p[14] = 1.2; p[15] = .06; } }
      else p = M.stand(t, o);
      /* whoever talks with you stops and looks at you */
      if (this.sim.talking === w.id && !ride && !flat) { if (!move && !bike && prop !== "pair") { p = prop === "hands" || prop === "yoke" ? p : M.talk(o, t); if (prop === "pole" || prop === "hoe" || prop.startsWith("shaker") || prop === "tip") prop = ""; } ang = w.look === undefined ? ang : w.look; }
      if (!prop || prop === "bike") this.prop(o, prop, D.bicycle); if (prop === "bike") u.props.bike.userData.spin(Math.hypot(dx, dz), u.pedal || 0); u.nap = w.st === "nap"; M.pose(o, p, E); let da = ang - o.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.rotation.set(flat ? -1.5 : 0, flat ? ang : o.rotation.y + da * Math.min(1, dt * (6 + 4 * run)), 0); if (flat) o.rotation.order = "YXZ"; o.position.set(x, y + (flat ? .22 : 0), z); if (ride === "donkey" && o.visible) { o.updateMatrixWorld(); const m = this.rides.get(w.ride); if (m) holdRope(m, [(this.rope || (this.rope = new T.Vector3())).copy(u.hands[0]).applyMatrix4(o.matrixWorld)]); }
      if (net) { if ((w.st === "net" && net.clock < .75) || (w.st === "gather" && w.t > 0 && net.bo && net.bo.hold)) net.grab(o); else if (w.st === "gather") net.hand = null; if (w.st === "gather" && w.t <= 0) { net.mesh.visible = tree.net > .2; } else net.mesh.visible = true; if (!(this.big && this.big.i === w.tree)) for (let j = 0, c = this.eye || this.only !== undefined ? Math.min(170, Math.round(tree.net / KG * 170)) : Math.min(70, Math.round(tree.net / KG * 70)); j < c && ln < 1390; j++) { const O = this.O, e = net.olive(.1 + .8 * h2(j, 41), .05 + .75 * h2(j, 42), W); O.position.set(e.x, e.y + .06, e.z); O.rotation.set(1.4, 0, j); O.scale.setScalar(this.eye || this.only !== undefined ? .6 : 1.3); O.updateMatrix(); this.lay.setMatrixAt(ln, O.matrix); this.lay.setColorAt(ln, this.tint(tree.r, j)); ln++; } }
    }
    for (const k of this.crews.values()) if (k.ready && k.g.visible && !k.late) k.step(k.busy || k.net.awake > 0 || (k.calm = (k.calm || 0) + 1) < 90 ? go : 0, k.d > 40);
    /* nets that somebody left lying under a tree, with the olives on them */
    for (const i in s.trees) { const tr = s.trees[i]; if (this.rests.has(+i)) { if (!tr.by && (tr.spread || Math.hypot(this.slots[i].x - this.cam.position.x, this.slots[i].z - this.cam.position.z) < 60)) continue; if (tr.by !== -1) this.unrest(+i); } if (!tr.spread || tr.by || +i === this.only || this.crews.has(+i)) continue; const q = this.slots[i], e = this.eye || this.look; if (Math.hypot(q.x - e.x, q.z - e.z) > 70) continue; const n = this.netOf(+i); if (!n) continue; n.k = 1; n.pull = 0; n.hand = null; n.mesh.visible = true; for (let j = 0, c = Math.min(170, Math.round(tr.net / KG * 170)); j < c && ln < 1390; j++) { const O = this.O, e = n.olive(.1 + .8 * h2(j, 41), .05 + .75 * h2(j, 42), W); O.position.set(e.x, e.y + .06, e.z); O.rotation.set(1.4, 0, j); O.scale.setScalar(.8); O.updateMatrix(); this.lay.setMatrixAt(ln, O.matrix); this.lay.setColorAt(ln, this.tint(tr.r, j)); ln++; } }
    for (const n of this.nets) { if (n.use !== this.frame) { n.mesh.visible = false; if (n.i !== -1 && n.use < this.frame - 2) n.i = -1; } else { const e = this.eye || this.look; n.update(dt * (run || 0), Math.hypot(n.q.x - e.x, n.q.z - e.z) < 45); } } if (this.only === undefined) U.gripA.value += ((gripping ? .8 : 0) - U.gripA.value) * Math.min(1, dt * 9); this.lay.count = ln; if (ln) { this.lay.instanceMatrix.needsUpdate = true; this.lay.instanceColor.needsUpdate = true; }
    /* people of the village */
    for (const c of s.folk) { const o = this.someone(this.crowd, c.id, c.name || "v" + c.id % 23, .96, !c.name && c.mg !== 2 && this.sim.talking !== c.id && !(this.crowd.has(c.id) && !this.crowd.get(c.id).userData.crowd)), u = o.userData, d = u.pos ? Math.hypot(c.x - u.pos.x, c.z - u.pos.z) : 0, v = run && dt ? d / dt / run : 0; u.pos = { x: c.x, z: c.z }; u.v = (u.v || 0) + (Math.min(6, v) - (u.v || 0)) * Math.min(1, dt * 12); if (u.v > .3) u.step += M.paces(Math.min(3.4, u.v)) / Math.min(3.4, u.v) * d; o.position.set(c.x, height(c.x, c.z), c.z); const tk = this.sim.talking === c.id; let da = (tk && c.look !== undefined ? c.look : c.a) - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * E; M.pose(o, u.v > .3 ? M.walk(o, Math.min(3.4, u.v)) : tk ? M.talk(o, t) : M.stand(t, o), E); }
    /* whom you can meet, in the village and in the city */
    for (const c of s.seek) { const q = this.sim.spot(c); if (q && !this.away(q)) this.idle(this.someone(this.seekers, c.id, c.name, c.kind === "young" ? .97 : 1), c, q, E); }
    for (const c of this.npc) { const e = this.eye; if (e && Math.hypot(e.x - c.x, e.z - c.z) > 80) continue; const o = this.someone(this.hosts || (this.hosts = new Map()), c.id, c.name, 1), tk = this.sim.talking === c.id, d = (tk && c.look !== undefined ? c.look : c.a) - o.rotation.y; o.position.set(c.x, c.y === undefined ? height(c.x, c.z) : c.y, c.z); if (c.play) { c.play(o, dt, E); continue; } o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * E; M.pose(o, tk ? M.talk(o, t) : M.stand(t, o), E); }
    this.kids.forEach((o, i) => { const k = s.kids[i]; o.visible = !!k && k.day >= KID.born && this.sim.hour > 8 && this.sim.hour < 20; if (!o.visible) return; const a = t * .55 + i * 2, x = PLACE.family[0] - 4 + Math.cos(a) * 2.4, z = PLACE.family[1] + 6 + Math.sin(a) * 1.8, z0 = .4 + .035 * this.sim.kidAge(k); o.scale.setScalar(z0); const kv = 1.15 / z0; if (run) o.userData.step += M.paces(kv) * dt; o.position.set(x, height(x, z), z); o.rotation.y = -a; k.x = x; k.z = z; M.pose(o, M.walk(o, kv), E); });
    this.apart(dt);
    for (const m of [this.people, this.crowd, this.seekers, this.hosts || new Map()]) for (const [id, o] of m) if (o.userData.seen !== this.frame) { this.scene.remove(o); m.delete(id); }
  }
  /* two people never stand in the same place: they step aside, and drift back when there is room again */
  apart(dt) {
    const l = [], R = .68; /* while you press or sell, whoever is in the same place steps out for a moment */ for (const m of [this.people, this.crowd, this.seekers, this.hosts || new Map()]) for (const o of m.values()) { const u = o.userData; if (u.hid) { u.hid = false; if (m === this.hosts || m === this.crowd) o.visible = true; } if (this.alone && o.visible && this.alone(o)) { o.visible = false; u.hid = true; } }
    for (const m of [this.people, this.crowd, this.seekers, this.hosts || new Map(), this.strolling || (this.strolling = new Map((this.locals || []).map((l, i) => [i, l.o])))]) for (const o of m.values()) if (o.visible && o.userData.seen === this.frame) { const u = o.userData, fix = m === this.hosts || m === this.seekers || o.rotation.x !== 0; u.bx = o.position.x; u.bz = o.position.z; if (!fix && u.ax) { o.position.x += u.ax; o.position.z += u.az; } l.push([o, fix ? 0 : 1]); }
    if (this.hero) l.push([{ position: this.hero, userData: {} }, 0]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], n = a[1] + b[1]; if (!n) continue; const p = a[0].position, q = b[0].position; let dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs(p.y - q.y) > 1.6) continue; let d = Math.hypot(dx, dz); if (d >= R) continue; if (d < .02) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; } const k = (R - (d === 1 ? 0 : d)) / d / n; p.x -= dx * k * a[1]; p.z -= dz * k * a[1]; q.x += dx * k * b[1]; q.z += dz * k * b[1]; }
    const back = Math.exp(-dt * 2.5), most = dt * 3 + .02; for (const [o, m] of l) if (m) { const u = o.userData; let x = (o.position.x - u.bx), z = (o.position.z - u.bz); const wx = x - (u.ax || 0), wz = z - (u.az || 0), w = Math.hypot(wx, wz); if (w > most && w > 0) { x = (u.ax || 0) + wx * most / w; z = (u.az || 0) + wz * most / w; } o.position.x = u.bx + x; o.position.z = u.bz + z; u.ax = x * back; u.az = z * back; if (Math.hypot(u.ax, u.az) < .003) u.ax = u.az = 0; }
  }
  /* a pair of buckets in the hands of whoever carries them */
  pails(o, f, move, n = 2) { const u = o.userData, g = this.prop(o, "hands", () => { const g = new T.Group(); for (const x of [-1, 1]) g.add(D.bucket(.2)); return g; }); g.children.forEach((b, i) => { const h = u.hands[i]; b.position.set(h.x * 1.12, h.y - .56, h.z); b.rotation.x = move ? Math.sin(u.step * 6.283 + i * 3.14) * .12 : 0; b.visible = n > 1 || i === 1; }); if (n > 1) this.load(g, f); else { const h = g.children[1].userData.fill, q = clamp(f * 2, 0, 1); D.level(h, q); } }
  /* a crate of bottles in both hands */
  cratePut(o, n, move) { const u = o.userData, g = this.prop(o, "twelve", D.twelve); g.userData.set(n); g.position.set(u.p[0], (u.hands[0].y + u.hands[1].y) / 2 - .1, .42 + (move ? 0 : .01)); g.rotation.z = move ? Math.sin(u.step * 6.283) * .03 : 0; }
  /* a bucket that is being tipped out */
  tipped(o, h, f) { const g = this.prop(o, "tip", () => { const g = new T.Group(), b = D.bucket(.22); b.position.y = -.2; g.add(b); return g; }); g.position.set(h.x, h.y, h.z); g.rotation.x = h.tilt; const q = g.children[0].userData.fill; D.level(q, f); }
  /* a few olives on their way down */
  spill(v, vx, vz, g, r, n = 2) { for (let k = 0; k < n * 5 && this.drops.length < 900; k++) this.drops.push({ p: new T.Vector3(v.x + (Math.random() - .5) * .16, v.y + (Math.random() - .5) * .08, v.z + (Math.random() - .5) * .16), v: [vx + (Math.random() - .5) * .3, -.3, vz + (Math.random() - .5) * .3], g, c: this.tint(r, k + Math.floor(Math.random() * 40)).getHex(), l: .75, s: .3 }); }
  /* a stream of olives from one place to another */
  arc(a, b, r, n = 3) { for (let k = 0; k < n && this.drops.length < 320; k++) { const T1 = .62 + Math.random() * .1, q = () => (Math.random() - .5) * .4; this.drops.push({ p: new T.Vector3(a.x + q(), a.y, a.z + q()), v: [(b.x - a.x + q()) / T1, (b.y - a.y) / T1 + 7.5 * T1, (b.z - a.z + q()) / T1], g: b.y - .1, c: this.tint(r, k + Math.floor(Math.random() * 40)).getHex(), l: T1 + .12, s: 1 }); } }
  fillmaker() { const g = new T.Group(); for (const [x, z] of [[.57, .46], [.62, -.06]]) { const b = D.bucket(.23); b.position.set(x, 0, z); g.add(b); } g.add(D.manyOlives("hand", () => heapShape(.085, 0, 1.1))); return g; }
  pairmaker() { const g = new T.Group(); for (const x of [-.34, .34]) { const b = D.bucket(.27); b.position.x = x; g.add(b); } return g; }
  load(g, f) { g.children.forEach((b, i) => { if (!b.userData.fill) return; const h = b.userData.fill, q = clamp(f * 2 - i, 0, 1); D.level(h, q); }); }
  /* robots and drones: the simulation says where they are and what they do, here they get height, tilt and moving parts */
  machines(dt, run) {
    const s = this.sim.s, l = s.bots || [], m = this.bots || (this.bots = []); l.forEach((b, i) => {
      let o = m[i]; if (!o) { o = m[i] = b.kind === "robot" ? D.robot() : D.drone(); this.scene.add(o); const p = pad(i), q = this.put(D.mesh(new D.Pile().cyl(.95, 1, .1, 20, "#8d9698", 0, .05, 0).cyl(.6, .6, .11, 20, b.kind === "robot" ? "#e2762c" : "#2b8a99", 0, .06, 0), .02), ...p); q.receiveShadow = true; o.position.set(b.x, height(b.x, b.z) + .1, b.z); }
      const u = o.userData, p = o.position, near = Math.hypot(b.x - this.cam.position.x, b.z - this.cam.position.z) < 170, k = Math.min(1, dt * 7), dx = b.x - p.x, dz = b.z - p.z; o.visible = near; const v = Math.hypot(dx, dz) / Math.max(dt, .001); u.v = (u.v || 0) + (Math.min(12, v) - (u.v || 0)) * k; let da = b.a - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(da), Math.cos(da)) * Math.min(1, dt * 5); p.x += dx * Math.min(1, dt * 12); p.z += dz * Math.min(1, dt * 12); if (Math.hypot(dx, dz) > 12) { p.x = b.x; p.z = b.z; }
      const g = height(p.x, p.z); if (b.kind === "drone") {
        const idle = b.st === "pad" && Math.hypot(b.x - pad(i)[0], b.z - pad(i)[1]) < .1, low = b.st === "lift" || b.st === "drop", want = idle ? g + .1 : low ? g + 1.5 : Math.max(g, height(b.x + Math.sin(b.a) * 9, b.z + Math.cos(b.a) * 9)) + 8.5; p.y += (want - p.y) * Math.min(1, dt * (low ? 2.6 : 2)); const spin = idle && p.y - g < .3 ? 0 : 1; u.sp = (u.sp || 0) + (spin - (u.sp || 0)) * Math.min(1, dt * 2); u.rot.forEach((r, j) => { r.rotation.y += dt * 46 * u.sp * (j % 2 ? 1 : -1); }); o.rotation.x = clamp(u.v * .022, 0, .24); o.rotation.z = Math.sin(this.t * 1.7 + i) * .03 * u.sp; u.hang.visible = b.load > .1; u.hang.rotation.x = -o.rotation.x + Math.sin(this.t * 2.3) * .06;
      } else {
        const shake = b.st === "shake" && run; p.y = g; const c = Math.cos(o.rotation.y), n = Math.sin(o.rotation.y); o.rotation.x = -Math.atan2(height(p.x + n * .5, p.z + c * .5) - height(p.x - n * .5, p.z - c * .5), 1); const up = b.st === "grip" || b.st === "shake" ? .62 : .12; u.arm.rotation.x += (up - u.arm.rotation.x) * Math.min(1, dt * 3); u.arm.rotation.z = shake ? Math.sin(this.t * 44) * .05 : 0; u.head.rotation.y = b.st === "pad" ? Math.sin(this.t * .5 + i) * .5 : Math.sin(this.t * 1.1 + i) * .18; u.head.rotation.x = b.st === "shake" ? -.35 : 0;
        if (shake && near && (u.at = (u.at || 0) - dt) < 0) { u.at = .16; const q = this.slots[b.tree]; if (q) this.arc({ x: q.x + (Math.random() - .5) * 2, y: q.y + 2.6 + Math.random(), z: q.z + (Math.random() - .5) * 2 }, { x: p.x + n * .5, y: p.y + .9, z: p.z + c * .5 }, b.ripe || .8, 2); }
      }
    });
    while (m.length > l.length) this.scene.remove(m.pop());
  }
  wheels(dt, run) {
    const s = this.sim.s, idle = {}, near = p => Math.round(p / 25); for (const r of s.rides) {
      let o = this.rides.get(r.id); if (!o) { o = r.kind === "donkey" ? donkey() : D.vehicle(r.kind, r.kind === "ape" ? r.id : r.name.length); this.scene.add(o); this.rides.set(r.id, o); } o.userData.seen = this.frame; const u = o.userData, q = road(r.s), f = r.load / RIDE[r.kind].cap; let side = r.dir > 0 ? .75 : -.75, x = q.x - q.dz * side, z = q.z + q.dx * side, y = q.h + .12, a = Math.atan2(q.dx * r.dir, q.dz * r.dir);
      if (r.st === "tied" && Math.abs(r.s - STOP.stable) < 1) { const n = idle[r.kind] = (idle[r.kind] || 0) + 1; if (r.kind === "truck") { x = PLACE.shed[0] - 7 - n * 3; z = PLACE.shed[1] + 5; a = .2; } else if (r.kind === "pickup" || r.kind === "banger" || r.kind === "jeep" || r.kind === "sport") { if (r.kind !== "pickup") idle.pickup = (idle.pickup || 0) + 1; x = PLACE.shed[0] + 1.4 + (idle.pickup || 1) * 3.1; z = PLACE.shed[1] + 6.8; a = Math.PI * .92; } else if (r.kind === "donkey") { x = PLACE.stable[0] - 2.1 + (n - 1) % 4 * 1.4; z = PLACE.stable[1] + .2 + Math.floor((n - 1) / 4) * 3; a = 0; } else { x = PLACE.shed[0] - 1.5 + n * 2.7; z = PLACE.shed[1] + 1.2; a = 0; } y = height(x, z); } else if (r.st === "tied") { const n = idle[near(r.s)] = (idle[near(r.s)] || 0) + 1, sd = 3 + n * 1.5; x = q.x - q.dz * sd; z = q.z + q.dx * sd; y = height(x, z) + .02; }
      /* where you drove it, or where you left it */ if (r.free) { const e = r.free; x = e.x; z = e.z; a = e.a; y = e.y === undefined ? this.lie(x, z) : e.y; u.gl = 1; } else if (u.gl > 0) { u.gl -= dt * .8; const k = 1 - Math.pow(.02, dt); x = o.position.x + (x - o.position.x) * k; z = o.position.z + (z - o.position.z) * k; y = this.lie(x, z) + .08; }
      let da = a - (o.userData.ang === undefined ? a : o.userData.ang); da = Math.atan2(Math.sin(da), Math.cos(da)); u.ang = (u.ang === undefined ? a : u.ang) + da * Math.min(1, dt * 7); o.position.set(x, y, z); o.rotation.set(r.stuck > 0 ? .25 : 0, u.ang, r.stuck > 0 ? .3 : 0); if (r.free) { u.ang = r.free.a; o.rotation.set(r.free.tilt || 0, u.ang, r.free.roll || 0, "YXZ"); } u.lit = r.kind !== "donkey" && (r.by === -7 || r.by > 0 && r.st !== "tied"); const go = r.by === -7 ? Math.abs(r.speed) > .2 : run && r.speed > 0 && r.by, extra = u.crates || u.bottles ? 0 : r.ob || 0; if (extra > .3 && !u.more) { u.more = D.bottles(4); const at = { donkey: [0, 1.72, -.1, .55], pickup: [0, .82, -1.75, .9], tractor: [0, 1.02, -3.7, 1] }[r.kind]; if (at) { u.more.position.set(at[0], at[1], at[2]); u.more.scale.setScalar(at[3]); u.more.children.forEach((c, i) => c.position.set(i % 2 ? .3 : -.3, 0, Math.floor(i / 2) * .46)); o.add(u.more); } } if (u.more) u.more.children.forEach((c, i) => { c.visible = extra > .3 && extra > i * 12; });
      if (u.donkey) {
        const v = go ? Math.abs(r.speed) : 0, near2 = Math.hypot(x - this.cam.position.x, z - this.cam.position.z); u.v = (u.v || 0) + (v - (u.v || 0)) * Math.min(1, dt * 8); u.loads.forEach(h => { h.visible = f > .02; h.position.y = -.5 * (1 - f); if (r.kind === "donkey") h.scale.x = h.scale.z = 1 - .27 * (1 - f); /* the baskets are narrower further down */ });
        if (near2 < 140) trot(o, { v: u.v < .1 ? 0 : u.v, go: v * dt * (r.by === -7 ? 1 : run), t: this.t, dt, id: r.id, hay: !r.free, bray: r.brayAt !== undefined && this.t - r.brayAt < 2.2 ? Math.sin((this.t - r.brayAt) / 2.2 * Math.PI) : 0, steer: r.free ? r.free.steer || 0 : 0 }); if (r.by !== -7 && u.hoofs !== u.heardHoof) { u.heardHoof = u.hoofs; if (this.heard && near2 < 34 && go) this.heard("hoof", x, z, 5); }
      }
      if (u.wheels && go) for (const [w, k] of u.wheels) w.rotation.x += r.speed * dt / k;
      if (u.steer) { const wantSt = r.free ? (r.free.steer || 0) : clamp(da * 2.2, -.42, .42); u.st = (u.st || 0) + (wantSt - (u.st || 0)) * Math.min(1, dt * 10); for (const piv of u.steer) piv.rotation.y = u.st; }
      /* subtle engine rumble & AI dust/exhaust */
      if (r.kind !== "donkey" && (r.by === -7 || (run && r.by))) {
        if (r.kind === "tractor" || r.kind === "ape") o.position.y += Math.sin(this.t * 42 + r.id) * .006;
        if (r.by > 0 && go && r.s < STOP.mill && (u.dust = (u.dust || 0) - dt * Math.abs(r.speed)) < 0) { u.dust = 1.6; this.puff(x - Math.sin(u.ang) * 1.6, y + .28, z - Math.cos(u.ang) * 1.6, .28); }
        if (r.kind === "tractor" && (u.exh = (u.exh || 0) - dt) < 0) { u.exh = .36; this.smoke(x + Math.sin(u.ang) * .95 + Math.cos(u.ang) * .28, y + 2.4, z + Math.cos(u.ang) * .95 - Math.sin(u.ang) * .28, .18); }
      }
      if (u.heap) { u.heap.visible = f > .01; u.heap.position.y = lerp(u.lift[0], u.lift[1], f); if (u.bottles && u.bottles.pack && r.kind !== "van") { const e = u.bottles.pack(u.heap.visible && (r.ob || 0) >= .5), h = u.heap; if (h.userData.z === undefined) h.userData.z = h.position.z; h.scale.z = e ? e[0] : 1; h.position.z = h.userData.z - (e ? e[1] : 0); if (e) h.position.y = lerp(u.lift[0], u.lift[1], f * .35); } }
      if (u.bottles && u.bottles.set) u.bottles.set(r.ob || 0, RIDE[r.kind].oil);
      else if (u.crates) u.crates.forEach((c, i) => c.visible = (r.ob || 0) / RIDE[r.kind].oil * u.crates.length > i + .05);
    } for (const [id, o] of this.rides) if (o.userData.seen !== this.frame) { this.scene.remove(o); this.rides.delete(id); }
    /* cars far away are not drawn at all: each has many small parts */ { const e = this.cam.position, hide = o => { const d = Math.hypot(o.position.x - e.x, o.position.z - e.z); o.visible = d < 170; if (o.userData.far) o.userData.far(d); }; this.cars.forEach(hide); this.far2.forEach(hide); this.graze.forEach((o, i) => { hide(o); if (Math.hypot(o.position.x - e.x, o.position.z - e.z) < 70) trot(o, { v: 0, go: 0, t: this.t + i * 7, dt, id: 90 + i, hay: true, bray: 0, steer: 0 }); }); for (const o of this.rides.values()) hide(o); }
    for (const c of this.cars) { const u = c.userData; if (run) { const e = this.eye, f = road(u.s + u.d * 5.6), f2 = road(u.s + u.d * 2.8); const stop = (e && (Math.hypot(e.x - f.x, e.z - f.z) < 4.4 || Math.hypot(e.x - f2.x, e.z - f2.z) < 3.6)) || s.rides.some(r => { const o = this.rides.get(r.id); return o && (Math.hypot(o.position.x - f.x, o.position.z - f.z) < 4.2 || Math.hypot(o.position.x - f2.x, o.position.z - f2.z) < 3.4); }); /* keep behind the car in front */ let gap = 99; for (const o of this.cars) if (o !== c) { const k = o.userData, g = (k.s - u.s) * u.d; if (k.d === u.d && (g > 0 || g === 0 && o.id > c.id)) gap = Math.min(gap, g); } /* whoever blocks the road is honked at; after a moment the car squeezes past on its own side, so that nobody is stuck for good. Somebody on foot has to step aside */ const mine = e && Math.hypot(e.x - c.position.x, e.z - c.position.z) < 9; u.wait = stop ? (u.wait || 0) + dt : Math.max(0, (u.wait || 0) - dt * 2); if (stop && u.wait > 1.4 && u.wait - dt <= 1.4 && this.heard) this.heard("horn", c.position.x, c.position.z); u.thin = u.wait > 2.2 && !(mine && !e.drive); u.wait = Math.min(u.wait, 6); const want = stop ? u.thin ? 2.2 : 0 : Math.min(u.v, Math.max(0, (gap - 4.6) * 1.1)) * (1 - .8 * Math.min(1, Math.abs(u.off || 0))); u.now = (u.now || 0) + (want - (u.now || 0)) * Math.min(1, dt * (want < (u.now || 0) ? 6 : 1.6)); u.s += u.d * u.now * dt; for (const w of u.wheels) w[0].rotation.x += u.now * dt / .28; } const back = u.s > END - 9 ? -1 : u.s < STOP.mill + 5 ? 1 : 0; if (back) { u.s = clamp(u.s, STOP.mill + 5, END - 9); if (u.d !== back && !this.cars.some(o => o !== c && o.userData.d === back && Math.abs(o.userData.s - u.s) < 5.5)) u.d = back; } const q = road(u.s), sd = (u.d > 0 ? .8 : -.8) * (u.thin ? 1.75 : 1), na = Math.atan2(q.dx * u.d, q.dz * u.d), cda = Math.atan2(Math.sin(na - (u.ca === undefined ? na : u.ca)), Math.cos(na - (u.ca === undefined ? na : u.ca))); u.ca = na; if (u.steer) { u.st = (u.st || 0) + (clamp(cda * 4, -.35, .35) - (u.st || 0)) * Math.min(1, dt * 10); for (const piv of u.steer) piv.rotation.y = u.st; } /* at the end of the road it turns round, slowly, instead of flipping over */ u.sd = u.sd === undefined ? sd : u.sd + (sd - u.sd) * Math.min(1, dt * 2.2); u.ry = u.ry === undefined ? na : u.ry; u.off = Math.atan2(Math.sin(na - u.ry), Math.cos(na - u.ry)); u.ry += u.off * Math.min(1, dt * (Math.abs(u.off) > .5 ? 2.6 : 8)); c.position.set(q.x - q.dz * u.sd, q.h + .12, q.z + q.dx * u.sd); c.rotation.y = u.ry; }
    for (const k of ["mill", "own"]) { const r = this.rooms[k], m = s.press[k === "mill" ? "miller" : "own"], on = m.on && run; if (!r.busy) r.press.userData.set(dt * (run || 0), on ? .8 : 0, on ? .5 + .4 * Math.sin(this.t * .4) : 0, on ? (this.t * .05) % 1 : 0, on ? .7 : 0, clamp(m.kg / 40, 0, 1), clamp(m.oil / 30, 0, 1)); }
    this.boats.forEach((b, i) => { b.position.y = .35 + Math.sin(this.t * 1.2 + i) * .05; b.rotation.z = Math.sin(this.t * .9 + i) * .025; b.rotation.x = Math.cos(this.t * .7 + i * 2) * .018; const w = b.userData.wake; if (w) { const p = (this.t * .38 + i * .33) % 1; w.scale.set(2.4 + p * 1.4, 1, 1.0 + p * .7); w.material.opacity = .48 * (1 - p); } });
  }
  /* ---- global sun & moon cel-shaded lighting ---- */
  light() {
    const h = this.sim.hour, day = ramp(5.6, 7.6, h) * (1 - ramp(18.6, 20.6, h)), low = 1 - ramp(6.4, 9.8, h) * (1 - ramp(15.6, 19.2, h)), night = 1 - day, a = this.a || (this.a = new T.Color()), b = this.b || (this.b = new T.Color());
    /* true continuous 24h orbit: sun rises east (+X) at 6h, arcs south (+Z), sets west (-X) at 20h; moon arcs across the night sky opposite */
    const sa = ((h - 6) / 14) * Math.PI, ma = (((h + 5) % 24) / 11.5) * Math.PI;
    /* a winter sun: never high, so that shadows are long all day */ this.sunDir.set(Math.cos(sa) * .9, Math.sin(sa) * .56, .42 + .3 * Math.max(0, Math.sin(sa))).normalize();
    this.moonDir.set(Math.cos(ma) * .88, Math.sin(ma) * .82, .38).normalize();
    const useMoon = this.sunDir.y < .04 && this.moonDir.y > .04, active = useMoon ? this.moonDir : this.sunDir;
    const distScale = (this.small ? 1 : 1.45) * (this.dim || 1);
    const S = this.sunDir, up = S.y, gold = 1 - ramp(.05, .42, up), K = this.colour || (this.colour = [new T.Color(), new T.Color()]); this.skyLight();
    /* the haze has the colour of the sky low over the hills */
    { const v = this.v.set(0, 0, -1).applyQuaternion(this.cam.quaternion), l = Math.hypot(v.x, v.z) * Math.hypot(S.x, S.z) || 1; horizon(S, clamp((v.x * S.x + v.z * S.z) / l, -1, 1), a); a.multiplyScalar(lerp(.80, .86, day)); a.convertLinearToSRGB(); } this.scene.background = null;
    { const l = K[0].copy(a).convertSRGBToLinear(); this.scene.fog.color.setRGB(l.r, l.g, l.b); } this.scene.fog.near = 60; this.scene.fog.far = lerp(2600, 4200, day) * (this.dim || 1);
    if (this.dome) { this.dome.position.copy(this.cam.position); const u = this.sm.uniforms; u.t.value = this.t; u.sun.value.copy(S); u.moon.value.copy(this.moonDir); }
    const w = this.wm.uniforms; w.fogc.value.copy(this.scene.fog.color).convertLinearToSRGB(); w.fogs.value.set(60, this.scene.fog.far); w.day.value = .16 + .84 * day; w.low.value = low * day; w.t.value = WIND.value = this.t; w.sun.value.copy(S); w.shine.value.copy(active);
    const moonLit = clamp(this.moonDir.y * 3.5, 0, 1);
    /* the lower the sun, the longer its way through the air: weaker and redder */
    if (useMoon) { this.sun.color.setRGB(.55, .70, 1); this.sun.intensity = .30 * moonLit * ramp(.04, .12, active.y); } else { this.sun.color.setRGB(1, .36, .12).lerp(b.setRGB(1, .60, .30), ramp(.03, .16, up)).lerp(b.setRGB(1, .775, .50), ramp(.12, .45, up)).lerp(b.setRGB(1, .84, .62), ramp(.4, .62, up)); this.sun.intensity = 5.2 * ramp(-.01, .30, up); }
    w.glow.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);
    this.scene.environmentIntensity = lerp(1.5, .66, ramp(-.12, .25, up)); this.sky.intensity = lerp(.10, 0, day); this.sky.color.set("#6a86c2"); this.sky.groundColor.set("#222b3e"); this.fill.intensity = 0; this.fill.color.set("#9ec4ee"); this.fill.position.set(-active.x * 60, 32, -active.z * 60);
    /* the eye opens when it gets dark */ this.r.toneMappingExposure = lerp(3.6, 1, ramp(-.14, .10, up));
lagarLight(day);
    D.glow.emissive.set("#ffa24a"); D.glow.emissiveIntensity = .85 * night; D.lamp.color.set("#fff6cc").multiplyScalar(1 + 3 * night); this.lampOn = night; D.tail.color.set("#ff3b28").multiplyScalar(.35 + 1.4 * night);
    const hr = this.rooms && this.rooms.house;
    if (hr && hr.g.userData.fire) { const fl = hr.g.userData.fire, f = 1 + .14 * Math.sin(this.t * 11) + .08 * Math.sin(this.t * 19.3); fl.scale.set(f, .9 + .25 * Math.sin(this.t * 14), f); }
    const inId = (this.shot && this.shot.room) || (this.eye && this.eye.room) || "";
    if (inId && this.rooms && this.rooms[inId]) {
      const flk = inId === "house" ? 1 + .1 * Math.sin(this.t * 10.5) + .06 * Math.cos(this.t * 17.2) : 1;
      const warm = inId === "house" ? "#ffad5c" : "#ffe0a8";
      this.sky.color.set("#dfe8f2").lerp(b.set(warm), .30 + .5 * night); this.sky.groundColor.set("#7a6a52"); this.sky.intensity = lerp(1.5, 1.1, day) * flk; this.r.toneMappingExposure = 1.15; if (night < .5) { D.glow.emissive.set("#cfe2f5"); D.glow.emissiveIntensity = 1.1 * day; }
      this.fill.color.lerp(b.set(warm), .35 + .55 * night); this.fill.intensity = (.7 + .9 * night) * flk;
    }
    this.shadowRings(active);
  }
  /* where the street lamps are, read from the scene; and the halo each of them has in the evening */
  lanterns() {
    const V = new T.Vector3(), l = this.lampAt = []; for (const o of this.scene.children) if (o.isMesh && o.material === D.lamp) { o.updateMatrixWorld(); const p = o.geometry.attributes.position; for (let i = 0; i + 35 < p.count; i += 36) { let x = 0, y = 0, z = 0; for (let j = i; j < i + 36; j++) { x += p.getX(j) / 36; y += p.getY(j) / 36; z += p.getZ(j) / 36; } l.push(V.set(x, y, z).applyMatrix4(o.matrixWorld).clone()); } }
    if (!l.length) return; const g = new T.BufferGeometry().setFromPoints(l), m = this.haloMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, h: { value: 1 } }, vertexShader: "uniform float h; varying float f; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); f=smoothstep(260.,40.,-p.z); p.xyz*=1.-.5/max(1.,length(p.xyz)); gl_Position=projectionMatrix*p; gl_PointSize=clamp(h*projectionMatrix[1][1]*1.5/-p.z,2.,512.); }", fragmentShader: "uniform float k; varying float f; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-r); gl_FragColor=vec4(vec3(1.,.62,.28)*(a*a*a*.30+pow(a,12.)*.5)*k*f,1.); }" });
    const o = this.halo = new T.Points(g, m); o.frustumCulled = false; o.visible = false; this.scene.add(o);
  }
  /* before every picture: the nearest lamps, seen from the camera. The furthest of them is always at nought, so none switches on or off */
  lampLight() {
    const l = this.lampAt, k = this.lampOn || 0; if (this.halo) { this.halo.visible = k > .01; this.haloMat.uniforms.k.value = k; this.haloMat.uniforms.h.value = this.r.domElement.height; } if (!l || k <= .01) { LAMPS[3] = 0; return; }
    const c = this.cam, near = this.lampNear || (this.lampNear = l.map(p => ({ p, d: 0 }))), e = this.eye, at = e ? this.v.set(e.x, c.position.y, e.z) : this.v.set(this.look.x, 0, this.look.z); for (const q of near) q.d = Math.hypot(q.p.x - at.x, q.p.z - at.z); near.sort((a, b) => a.d - b.d); const n = LAMPS.length / 4, last = near[n] ? near[n].d : 1e9;
    c.updateMatrixWorld(); for (let i = 0; i < n; i++) { const q = near[i]; if (!q) { LAMPS[i * 4 + 3] = 0; continue; } const p = this.v.copy(q.p).applyMatrix4(c.matrixWorldInverse); LAMPS.set([p.x, p.y - .12, p.z, Math.max(i ? 0 : 1e-6, 5 * k * clamp((last - q.d) / Math.max(1, last * .25), 0, 1) * clamp((90 - q.d) / 30, 0, 1))], i * 4); }
  }
  /* the lamps of the cars that are on the road: the nearest three light what is in front of them, all of them glow */
  headLights() {
    const k = this.lampOn || 0, g = this.glows || (this.scene.add(this.glows = new Q.Glows(96)), this.glows); HEADS[3] = HEADS[11] = HEADS[19] = 0; if (k <= .01) { g.done(1); return; }
    const c = this.cam, l = []; for (const o of this.cars) if (o.visible) l.push(o); for (const o of this.rides.values()) if (o.visible && o.lights && o.userData.lit) l.push(o); for (const o of l) o.far = o.position.distanceToSquared(c.position); l.sort((a, b) => a.far - b.far);
    l.forEach((o, i) => { const q = o.lights; if (!q) return; o.updateMatrixWorld(); const m = o.matrixWorld.elements, L = Math.hypot(m[8], m[9], m[10]), dx = m[8] / L, dy = m[9] / L, dz = m[10] / L, p = this.v, face = (x, y, z) => { p.set(x, y, z).applyMatrix4(o.matrixWorld); const ex = c.position.x - p.x, ey = c.position.y - p.y, ez = c.position.z - p.z; return (ex * dx + ey * dy + ez * dz) / Math.hypot(ex, ey, ez); };
      for (const s of [-1, 1]) { let f = face(s * q.x, q.y, q.z + .06); if (f > 0) { f = k * (.25 + 1.1 * f * f * f); g.put(p.x, p.y, p.z, f, f * .88, f * .66); } f = -face(s * q.bx, q.by, q.b - .05); if (f > 0) { f *= k * .55; g.put(p.x, p.y, p.z, f, f * .07, f * .04); } }
      if (i < 3) { face(0, q.y, q.z); p.applyMatrix4(c.matrixWorldInverse); HEADS.set([p.x, p.y, p.z, 4.2 * k * clamp((90 - Math.sqrt(o.far)) / 25, 0, 1)], i * 8); p.set(dx, dy - .02, dz).normalize().transformDirection(c.matrixWorldInverse); HEADS.set([p.x, p.y, p.z, 0], i * 8 + 4); } }); g.done(this.r.domElement.height);
  }
  /* three rings of shadows around you: sharp close by, coarser further out, the last one holds the whole valley with its hills.
     The first two are renewed in every picture, so that everything that moves has its shadow under it. The last one is drawn in many small parts, one in every picture (inParts), so that no picture takes longer than the others.
     Every map moves in whole dots, counted from where it stood last. So neither walking nor the moving sun makes the edges crawl */
  shadowRings(dir) {
    const e = this.eye, c = this.look, R0 = e ? (e.tap ? clamp((e.d || 20) * .95, 20, 34) : 17) : clamp(c.d * .6 + (c.pitch < .5 ? 8 : 0), 13, 60), R = [R0, Math.max(FINGERS ? 55 : 75, R0 * 2.6), 420], n = this.frame || 0, elev = Math.max(.10, dir.y), hz = Math.hypot(dir.x, dir.z) || 1, k = Math.sqrt(1 - elev * elev) / hz, lx = dir.x * k, lz = dir.z * k, lh = Math.hypot(lx, lz) || 1, r = [lz / lh, 0, -lx / lh], u = [-elev * lx / lh, lh, -elev * lz / lh], ahead = e && !e.tap ? .55 : 0;
    this.rings.forEach((l, i) => {
      const now = !l.fresh || (e && e.jump); if (i === 2 && l.parts.busy && !now) { l.shadow.needsUpdate = true; return; }
      if (now || i < 2 || n % 30 === 2) { const q = l.shadow.camera, big = i === 2, P = l.at, fx = big ? 92 : c.x - Math.sin(c.yaw) * R[i] * ahead, fy = big ? 20 : c.y0 || 0, fz = big ? 0 : c.z - Math.cos(c.yaw) * R[i] * ahead, dot = 2 * R[i] / l.shadow.mapSize.x, dx = fx - P.x, dy = fy - P.y, dz = fz - P.z, a = Math.round((dx * r[0] + dz * r[2]) / dot) * dot, b = Math.round((dx * u[0] + dy * u[1] + dz * u[2]) / dot) * dot;
        P.x += r[0] * a + u[0] * b; P.y += u[1] * b; P.z += r[2] * a + u[2] * b; /* back to the height you stand on, along the light: that moves nothing on the map */ const back = clamp((fy - P.y) / Math.max(.2, elev), -60, 60); P.x += lx * back; P.y += elev * back; P.z += lz * back;
        const far = big ? 700 : 330; l.position.set(P.x + lx * far, P.y + elev * far, P.z + lz * far); l.target.position.copy(P); l.target.updateMatrixWorld(); if (q.right !== R[i]) { q.left = q.bottom = -R[i]; q.right = q.top = R[i]; q.near = 1; q.far = far + (big ? 700 : 160); q.updateProjectionMatrix(); } if (big) l.parts.begin(now); l.shadow.needsUpdate = true; l.fresh = 1; }
    });
  }
  /* light on the ground in front of you at night: two headlights, or a lantern. A sheet that lies on the land */
  beam(x, z, a, kind) {
    const NX = 12, NZ = 16; let b = this.lamp; if (!b) { const g = new T.PlaneGeometry(1, 1, NX, NZ), n = (NX + 1) * (NZ + 1); g.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3), 3)); b = this.lamp = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, blending: 2, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); b.frustumCulled = false; b.renderOrder = 3; this.scene.add(b); }
    const h = this.sim.hour, night = 1 - ramp(5.8, 7.2, h) * (1 - ramp(18.6, 20.2, h)); b.visible = !!kind && night > .02; if (!b.visible) return; const p = b.geometry.attributes.position, c = b.geometry.attributes.color, s = Math.sin(a), k = Math.cos(a), car = kind === "car";
    for (let j = 0, i = 0; j <= NZ; j++) for (let m = 0; m <= NX; m++, i++) { const u = m / NX * 2 - 1, v = j / NZ, f = car ? 2.1 + v * v * 24 : -4.5 + v * 11, w = car ? u * (1.3 + f * .36) : u * 5.5, X = x + s * f + k * w, Z = z + k * f - s * w; p.setXYZ(i, X, this.lie(X, Z) + .09, Z); const e = car ? (Math.exp(-Math.pow((Math.abs(u) - .36) * 2.7, 2)) * (1 - u * u)) * (1 - v) * Math.min(1, v * 9 + .25) * .62 : Math.max(0, 1 - Math.hypot(w, f - .6) / 5) * .36, q = e * night; c.setXYZ(i, q, q * .82, q * .5); } p.needsUpdate = c.needsUpdate = true;
  }
  lie(x, z) { return ground(x, z); }
  /* setts or plaster under your feet: the square, the city and the road in and near them */
  paved(x, z) { if (inCity(x, z)) return true; const q = onRoad(x, z); if (q.d < 2.6) { const s = along(x, z); return s < 58 || s > STOP.mill - 14; } return Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) < TOP[2] * .52; }
  /* clouds of dust behind the wheels, soft chimney smoke, fluttering olive leaves, and footprints/tracks */
  /* boot: x, z is the body, and the foot has just come down `ahead` metres in front of it. side: 1 left, -1 right */
  stepPrint(x, z, ang, side = 1, kind = "boot", ahead = 0) {
    /* skip deep water and the paved stretches: the village, and everything east of the mill */
    if (this.paved(x, z)) return;
    const off = (kind === "boot" ? .1 : kind === "hoof" ? .15 : kind === "tire" ? .68 : kind) * side, sa = Math.sin(ang), ca = Math.cos(ang), px = x + ca * off + sa * ahead, pz = z - sa * off + ca * ahead, h = height(px, pz); if (h < .42) return;
    const long = typeof kind === "number" || kind === "tire", e = long ? .4 : .13, k = long ? "tire" : kind, y = this.lie(px, pz);
    /* it lies on the ground as steep as the ground is there: up = the ground's own up, the length points where you go */
    const N = new T.Vector3(this.lie(px - e, pz) - this.lie(px + e, pz), 2 * e, this.lie(px, pz - e) - this.lie(px, pz + e)); if (N.y < .55 * N.length()) return; N.normalize(); const F = new T.Vector3(sa, 0, ca); F.addScaledVector(N, -F.dot(N)).normalize(); const R = new T.Vector3().crossVectors(N, F);
    const l = this.prints || (this.prints = []); if (l.length >= 300) l.shift(); l.push({ m: new T.Matrix4().makeBasis(R, N, F).setPosition(px + N.x * .022, y + N.y * .022, pz + N.z * .022), k: k === "boot" ? side > 0 ? "left" : "right" : k, t: 0, max: k === "tire" ? 14 : 20 });
  }
  /* what is pressed into the ground: a boot with heel and sole for each foot, a small hoof, and the tread of a tyre. The toes are at the top of the picture */
  printMaker(k) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), W = c.width = 64, H = c.height = 128; g.fillStyle = "#43331f"; const blob = f => { g.beginPath(); f(); g.fill(); };
    if (k === "tire") { for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const y = i * 16 + (s > 0 ? 8 : 0); blob(() => { g.moveTo(32 + s * 3, y + 9); g.lineTo(32 + s * 27, y); g.lineTo(32 + s * 27, y + 8); g.lineTo(32 + s * 3, y + 17); }); } g.globalAlpha = .4; g.fillRect(4, 0, 56, 128); }
    else if (k === "hoof") { blob(() => g.ellipse(32, 60, 25, 34, 0, 0, 7)); g.globalCompositeOperation = "destination-out"; blob(() => { g.moveTo(32, 62); g.lineTo(20, 100); g.lineTo(44, 100); }); }
    else { if (k === "right") { g.translate(64, 0); g.scale(-1, 1); } /* a left foot: the big toe is on the right, the arch is cut in there */ blob(() => { g.moveTo(37, 3); g.bezierCurveTo(56, 4, 59, 24, 55, 42); g.bezierCurveTo(52, 58, 46, 64, 45, 76); g.lineTo(18, 76); g.bezierCurveTo(17, 62, 8, 52, 9, 36); g.bezierCurveTo(10, 16, 22, 2, 37, 3); }); blob(() => { g.moveTo(17, 85); g.lineTo(46, 85); g.bezierCurveTo(50, 108, 46, 125, 32, 125); g.bezierCurveTo(17, 125, 13, 108, 17, 85); });
      g.globalCompositeOperation = "destination-out"; g.globalAlpha = .55; for (let y = 14; y < 72; y += 11) g.fillRect(4, y, 56, 3.500); for (let y = 95; y < 120; y += 11) g.fillRect(4, y, 56, 3.500); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const q = new T.PlaneGeometry(...{ tire: [.24, .8], hoof: [.13, .15] }[k] || [.125, .3]); q.rotateX(-Math.PI / 2); q.rotateY(Math.PI);
    const m = new T.InstancedMesh(q, new T.MeshBasicMaterial({ map: t, transparent: true, opacity: k === "tire" ? .34 : .5, depthWrite: false }), 300); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; this.scene.add(m); return m;
  }
  puff(x, y, z, s) { const l = this.puffs || (this.puffs = []); if (l.length < 60) l.push({ x: x + (Math.random() - .5) * .5, y, z: z + (Math.random() - .5) * .5, s: s * (.7 + Math.random() * .6), t: 0 }); }
  smoke(x, y, z, s = .35) { const l = this.smokes || (this.smokes = []); if (l.length < 44) l.push({ x: x + (Math.random() - .5) * .16, y, z: z + (Math.random() - .5) * .16, s: s * (.8 + Math.random() * .4), t: 0, max: 3.4 + Math.random() * 1.4 }); }
  leaves(p, n = 10) { const l = this.flut || (this.flut = []); for (let i = 0; i < n && l.length < 90; i++) l.push({ x: p.x + (Math.random() - .5) * 1.1, y: p.y + (Math.random() - .5) * .6, z: p.z + (Math.random() - .5) * 1.1, vx: (Math.random() - .5) * 1.6, vy: .3 + Math.random() * .8, vz: (Math.random() - .5) * 1.6, a: Math.random() * 6.28, s: .7 + Math.random() * .6, t: 0, max: 1.6 + Math.random() * 1.1 }); }
  dusty(dt) {
    const O = this.O;
    if (this.puffs) {
      if (!this.pm) this.scene.add(this.pm = new Q.Vapour(60));
      this.puffs = this.puffs.filter(p => (p.t += dt) < 1.7); this.puffs.forEach((p, i) => { const k = p.t / 1.7; this.pm.set(i, p.x + k * .5, p.y + .15 + k * .8, p.z + k * .2, p.s * (1.6 + 4.2 * k), .75 * Math.min(1, k * 9) * Math.pow(1 - k, 1.5), p.x * 5.1 + p.z * 3.7 + p.t * .2); }); this.pm.done(this.puffs.length); this.pm.material.uniforms.colour.value.set("#2b2824").lerp(this.col.set("#c9ae84"), this.wm.uniforms.day.value);
    }
    if (this.flut) {
      if (!this.lm) { const g = new T.PlaneGeometry(.12, .042); this.lm = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: "#7d8a62", roughness: .6, side: T.DoubleSide }), 90); this.lm.frustumCulled = false; this.scene.add(this.lm); }
      this.flut = this.flut.filter(f => (f.t += dt) < f.max);
      this.flut.forEach((f, i) => { f.vy = Math.max(-1.05, f.vy - 2.6 * dt); f.vx *= Math.exp(-dt * 1.8); f.vz *= Math.exp(-dt * 1.8); f.x += (f.vx + Math.sin(f.t * 6 + f.a) * .45) * dt; f.y += f.vy * dt; f.z += (f.vz + Math.cos(f.t * 5 + f.a) * .45) * dt; const k = f.t / f.max; O.position.set(f.x, f.y, f.z); O.rotation.set(f.t * 5 + f.a, f.t * 3.5, Math.sin(f.t * 8 + f.a)); O.scale.setScalar(f.s * Math.min(1, (1 - k) * 3)); O.updateMatrix(); this.lm.setMatrixAt(i, O.matrix); });
      this.lm.count = this.flut.length; this.lm.instanceMatrix.needsUpdate = true;
    }
    /* farmhouse & tavern chimney smoke */
    this.smAt = (this.smAt || 0) - dt;
    if (this.smAt < 0) {
      this.smAt = .2;
      const hx = PLACE.house[0] + 2.4, hz = PLACE.house[1] - .96; this.smoke(hx, height(hx, hz) + 6.4, hz, .36);
      const tx = PLACE.tavern[0] + 1.8, tz = PLACE.tavern[1] - .55; this.smoke(tx, height(tx, tz) + 5.45, tz, .32);
    }
    if (this.smokes) {
      if (!this.smMesh) this.scene.add(this.smMesh = new Q.Vapour(44));
      this.smokes = this.smokes.filter(p => (p.t += dt) < p.max);
      this.smokes.forEach((p, i) => { const k = p.t / p.max; this.smMesh.set(i, p.x + k * 2.4 + Math.sin(p.t * 1.4 + p.x) * .25, p.y + k * 5.2, p.z + k * .8, p.s * (2.2 + 9 * k), .85 * Math.min(1, k * 7) * Math.pow(1 - k, 1.3), p.x * 7.3 + p.max * 31 + p.t * .25); });
      this.smMesh.done(this.smokes.length); this.smMesh.material.uniforms.colour.value.set("#2c3340").lerp(this.col.set("#d9d6cf"), this.wm.uniforms.day.value);
    }
    if (this.prints) {
      const P = this.printMesh || (this.printMesh = { left: this.printMaker("left"), right: this.printMaker("right"), hoof: this.printMaker("hoof"), tire: this.printMaker("tire") }), m = this.pmx || (this.pmx = new T.Matrix4()); for (const k in P) P[k].count = 0;
      this.prints = this.prints.filter(p => (p.t += dt) < p.max); for (const p of this.prints) { const f = Math.min(1, (1 - p.t / p.max) * 4), q = P[p.k]; m.copy(p.m); if (f < 1) m.scale(this.v.set(f, 1, p.k === "tire" ? 1 : f)); q.setMatrixAt(q.count++, m); }
      for (const k in P) if (P[k].count) P[k].instanceMatrix.needsUpdate = true;
    }
  }
  /* ---- the camera ---- */
  /* the whole picture slides up by so many points (or down, below 0), to make room for a panel */
  slide(to, dt, side = 0) { const go = (a, b) => Math.abs(b - a) < .4 ? b : a + (b - a) * (1 - Math.exp(-dt * 6)), oy = this.oy || 0, ox = this.ox || 0, ny = go(oy, to), nx = go(ox, side); if (ny === oy && nx === ox && (!(nx || ny) || this.oh === this.h + this.w)) return; this.oy = ny; this.ox = nx; this.oh = this.h + this.w; if (nx || ny) this.cam.setViewOffset(this.w, this.h, nx, ny, this.w, this.h); else this.cam.clearViewOffset(); this.cam.updateMatrixWorld(); }
  camera(dt) {
    if (this.shot) return this.film(dt); if (this.guest) return this.hosted(dt); if (this.eye) return this.sight(dt);
    const c = this.look, t = this.to; t.d = clamp(t.d, this.only !== undefined ? 1.2 : 3.5, 230); t.pitch = clamp(t.pitch, this.only !== undefined ? -1.2 : .03, 1.555); t.x = clamp(t.x, X0 + 8, X1 - 8); t.z = clamp(t.z, Z0 + 10, Z1 - 8); const k = 1 - Math.exp(-dt * 9); const y0 = c.yaw; for (const q of ["x", "z", "d", "yaw", "pitch", "lift"]) c[q] += (t[q] - c[q]) * k; /* never a jerk round the tree */ if (this.only !== undefined) c.yaw = y0 + clamp(c.yaw - y0, -2.4 * dt, 2.4 * dt); /* at a tree the height is that of the tree, whatever part of it you look at */ const y = this.base !== undefined ? this.base : Math.max(1, height(c.x, c.z)); c.y0 = c.y0 === undefined ? y : c.y0 + (y - c.y0) * k;
    /* a terrace wall between you and the tree: look over it */ let over = 0; if (this.base !== undefined && c.d > 4) { const clear = u => { const h = Math.cos(c.pitch + u) * c.d, x = c.x + Math.sin(c.yaw) * h, z = c.z + Math.cos(c.yaw) * h, y = c.y0 + c.lift + Math.sin(c.pitch + u) * c.d; for (let i = 1; i < 14; i++) { const f = i / 14; if (height(lerp(x, c.x, f), lerp(z, c.z, f)) + .85 > lerp(y, c.y0 + 1.1, f)) return false; } return true; }; while (over < .8 && !clear(over)) over += .04; } this.over = (this.over || 0) + (over - (this.over || 0)) * (1 - Math.exp(-dt * 6)); if (this.over < .001) this.over = 0; const tilt = Math.min(1.5, c.pitch + this.over);
    const h = Math.cos(tilt) * c.d, p = this.cam.position; p.set(c.x + Math.sin(c.yaw) * h, c.y0 + c.lift + Math.sin(tilt) * c.d, c.z + Math.cos(c.yaw) * h); const g = Math.max(1.4, height(clamp(p.x, X0, X1), clamp(p.z, Z0, Z1))) + .7; if (p.y < g) p.y = g;
    if (this.punch > 0) { this.punch = Math.max(0, this.punch - dt * 5.5); const sh = this.punch * this.punch * .14 * Math.min(1, c.d / 13); p.x += Math.sin(this.t * 68) * sh; p.y += Math.cos(this.t * 59) * sh; }
    this.cam.up.set(-Math.sin(c.yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(c.yaw) * Math.sin(tilt)); this.cam.lookAt(c.x, c.y0 + c.lift, c.z); this.cam.updateMatrixWorld(); this.slide(this.only !== undefined ? -(this.panel || 0) / 2 : 0, dt);
  }
  /* a fixed look at something, for the games at the press and the stall */
  film(dt) { const q = this.shot, e = this.eye || {}, p = this.cam.position; if (!q.p) { q.p = p.clone(); q.l = new T.Vector3(e.x || p.x, (e.y || p.y) + 1.5, e.z || p.z); } const k = 1 - Math.exp(-dt * 4); q.p.lerp(this.v.set(...q.from), k); q.l.lerp(this.v.set(...q.at), k); p.copy(q.p); this.cam.up.set(0, 1, 0); this.cam.lookAt(q.l); /* a film shakes the camera and changes the lens itself */ if (q.lens) q.lens(this.cam); this.cam.updateMatrixWorld(); if (q.talk) this.free(dt, e); else this.slide(-(this.panel || 0) * .45, dt); for (const r of Object.values(this.rooms)) r.open(r.id === q.room ? p : null); }
  /* while you talk, the picture slides up until the face you talk to is in the free part above the words */
  free(dt, e) { const oy = this.oy || 0, at = e.face && this.screen(...e.face), right = e.left > 200; /* the panel stands at the bottom, or on the right */ this.slide(!at ? 0 : right ? clamp(at[1] + oy - this.h * .4, -this.h * .2, this.h * .5) : clamp(at[1] + oy - e.top * .6, 0, this.h * .5), dt, at && right ? clamp(at[0] + (this.ox || 0) - e.left * .62, -this.w * .4, this.w * .4) : 0); }
  /* is there a twig of an olive tree here? near: trees that can be in the way, [tree, its twigs] */
  twigs(x, z, r) { const l = [], s = this.sim.s; for (const i in s.trees) { const q = this.slots[i]; if (Math.hypot(q.x - x, q.z - z) > r) continue; const k = this.olives.kinds[q.v % this.olives.kinds.length]; l.push([q, this.scale(s.trees[i]), k.twigs]); } return l; }
  leafy(l, x, y, z) { for (const [q, s, a] of l) { const X = x - q.x, Z = z - q.z; if (X * X + Z * Z > 11 * s * s) continue; const c = Math.cos(q.ry), n = Math.sin(q.ry), u = (X * c - Z * n) / s, w = (X * n + Z * c) / s, v = (y - q.y + .05) / s; if (u * u + w * w < .09 && v < 1.6) return true; for (let i = 0; i < a.length; i += 3) { const d = a[i] - u, e = a[i + 1] - v, f = a[i + 2] - w; if (d * d + e * e + f * f < .075) return true; } } return false; }
  /* through your eyes, or over your shoulder; a wall or a slope brings the camera closer */
  sight(dt) {
    const e = this.eye, c = this.look, p = this.cam.position, cp = Math.cos(e.pitch), f = [-Math.sin(e.yaw) * cp, -Math.sin(e.pitch), -Math.cos(e.yaw) * cp]; Object.assign(c, { x: e.x, z: e.z, y0: e.y, yaw: e.yaw, pitch: e.pitch, d: 8, lift: 1 }); Object.assign(this.to, { x: e.x, z: e.z, yaw: e.yaw, pitch: e.pitch, d: 8, lift: 1 }); this.cam.up.set(0, 1, 0);
    if (e.first) { p.set(e.x - Math.sin(e.yaw) * .16, e.y + e.h, e.z - Math.cos(e.yaw) * .16); this.cam.lookAt(p.x + f[0], p.y + f[1], p.z + f[2]); }
    else { const lift = [0, .3, .6, .9, 1.15, 1.32], In = e.room, off = e.tap ? 0 : e.drive || In ? .15 : .55; if (In) { e.pitch = Math.max(e.pitch, .3); f[0] = -Math.sin(e.yaw) * Math.cos(e.pitch); f[1] = -Math.sin(e.pitch); f[2] = -Math.cos(e.yaw) * Math.cos(e.pitch); } const far = e.tap ? (In ? Math.min(e.d, this.w < this.h ? 22 : 14) : e.d) : In ? Math.min(e.d, 6.4) : e.d; e.sy = e.sy === undefined ? e.y : e.sy + (e.y - e.sy) * (1 - Math.exp(-dt * 18)); { /* from above you look a little ahead of a vehicle */ const k = 1 - Math.exp(-dt * 1.6); e.ax = (e.ax || 0) + ((e.tap && e.ahead ? Math.sin(e.dir) * e.ahead : 0) - (e.ax || 0)) * k; e.az = (e.az || 0) + ((e.tap && e.ahead ? Math.cos(e.dir) * e.ahead : 0) - (e.az || 0)) * k; if (!e.tap) e.ax = e.az = 0; } const hx = e.x + e.ax + Math.cos(e.yaw) * off, hy = e.sy + (e.drive || 1.75), hz = e.z + e.az - Math.sin(e.yaw) * off, near = e.tap || In ? null : this.twigs(hx, hz, far + 3.4), back = f => { let d = .6; for (; d < far; d += .2) { if (near && near.length && this.leafy(near, hx - f[0] * (d + .2), hy - f[1] * (d + .2), hz - f[2] * (d + .2))) break; const x = hx - f[0] * (d + .3), y = hy - f[1] * (d + .3), z = hz - f[2] * (d + .3); const w = Math.min(.9, d * .3); if (y < Math.max(this.rough(x, z), this.rough(x, z - w), this.rough(x, z + w), this.rough(x - w, z), this.rough(x + w, z)) + .28 || this.solid.some(b => { if (In ? b[6] === In : b[6] && !b[7] || b[6] === "own" && !this.own.visible || (typeof b[6] === "string" && b[6].startsWith("stall") && +b[6].slice(5) >= this.sim.s.market.stalls)) return false; const dx = x - b[0], dz = z - b[1]; if (Math.abs(dx) > 13 || Math.abs(dz) > 13) return false; const q = Math.cos(b[2]), s = Math.sin(b[2]); return Math.abs(dx * q - dz * s) < b[3] + .28 && Math.abs(dx * s + dz * q) < b[4] + .28 && y < this.rough(b[0], b[1]) + b[5] + 1.5; })) break; } return d; }, dir = q => [-Math.sin(e.yaw) * Math.cos(q), -Math.sin(q), -Math.cos(e.yaw) * Math.cos(q)]; /* no room behind you: look from higher up */ let up = 0, d = e.tap && In ? far : back(f); if (e.tap) { /* the camera never comes closer, it only looks over a house that stands in the way */ if (d < far - .3) for (const u of [.12, .24, .36, .5]) { up = u; if (back(dir(Math.min(1.45, e.pitch + u))) >= far - .3) break; } } else if (d < Math.min(3.4, far) && !(e.hosted && e.pitch < -.1)) for (const u of lift) { const q = back(dir(Math.min(1.47, e.pitch + u))); if (q > d + .3) { d = q; up = u; } if (d > 3.4) break; } e.up = (e.up || 0) + (up - (e.up || 0)) * (1 - Math.exp(-dt * 6)); const g = dir(Math.min(1.47, e.pitch + e.up)); f[0] = g[0]; f[1] = g[1]; f[2] = g[2]; d = e.tap ? far : Math.min(d, Math.max(back(f), .6)); e.now = e.now === undefined ? d : e.now + (d - e.now) * (1 - Math.exp(-dt * (d < e.now ? 22 : 3))); d = e.now; p.set(hx - f[0] * d, hy - f[1] * d, hz - f[2] * d); e.low = (e.low || 0) + ((e.talk ? 1.05 : 0) - (e.low || 0)) * (1 - Math.exp(-dt * 6)); this.cam.lookAt(hx, hy - e.low, hz); }
    /* subtle speed FOV sense when driving */
    const baseFov = e.tap ? (this.w < this.h ? 46 : 38) : e.first ? (this.w < this.h ? 78 : 64) : this.w < this.h ? 62 : 48, wantFov = baseFov + (e.fovBoost || 0);
    if (Math.abs(this.cam.fov - wantFov) > .05) { this.cam.fov += (wantFov - this.cam.fov) * (1 - Math.exp(-dt * 5)); this.cam.updateProjectionMatrix(); }
    this.cam.updateMatrixWorld();
    this.free(dt, e);
    for (const r of Object.values(this.rooms)) if (r.id === e.room && !e.first) r.open(p); else r.open(null);
  }
  pan(dx, dy) { const c = this.to, k = 2 * Math.tan(this.cam.fov * Math.PI / 360) * this.look.d / this.h, a = this.look.yaw, x = -dx * k, z = -dy * k / Math.max(.35, Math.sin(this.look.pitch)); c.x += x * Math.cos(a) + z * Math.sin(a); c.z += -x * Math.sin(a) + z * Math.cos(a); }
  ray(px, py) { return new T.Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(); }
  fly(x, z, d, yaw) { this.to.x = x; this.to.z = z; this.to.lift = 1; if (d) this.to.d = d; if (yaw !== undefined) this.to.yaw = yaw; }
  screen(x, y, z) { const v = (this.pv || (this.pv = new T.Vector3())).set(x, y, z).project(this.cam); return v.z > 1 ? null : [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; }
  /* the place on the ground under a finger */
  under(px, py) { const a = new T.Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(), o = this.cam.position; for (let t = 1; t < 480; t += t < 60 ? .3 : .9) { const x = o.x + a.x * t, y = o.y + a.y * t, z = o.z + a.z * t; if (x < X0 || x > X1 || z < Z0 || z > Z1) continue; if (y < height(x, z)) return [x, z]; } return null; }
  /* what is under a finger: people and animals first, then trees, then houses and land */
  hit(px, py) {
    const s = this.sim.s; let best = null, bd = 1e9; const test = (x, y, z, r, o, w = 1) => { const q = this.screen(x, y, z); if (!q) return; const m = Math.max(r * this.h / (2 * Math.tan(this.cam.fov * Math.PI / 360) * this.look.d), o.min || 15), d = Math.hypot(q[0] - px, q[1] - py) / m; if (d < 1 && d * w < bd) { bd = d * w; best = o; } };
    for (const w of s.workers) if (w.st !== "home" && w.st !== "boss" && w.st !== "drive") { const o = this.people.get(w.id), p = o && o.visible ? o.position : { x: w.x, y: height(w.x, w.z), z: w.z }; test(p.x, p.y + 1.1, p.z, 1.1, { t: "person", id: w.id, min: 22 }, .5); } for (const r of s.rides) { const o = this.rides.get(r.id); if (o) test(o.position.x, o.position.y + 1.2, o.position.z, 1.8, { t: "ride", id: r.id }, .6); } for (const c of s.seek) { const o = this.seekers.get(c.id); if (o && o.visible) test(o.position.x, o.position.y + 1.1, o.position.z, 1.2, { t: "seek", id: c.id }, .5); } if (best) return best;
    for (const i in s.trees) { const q = this.slots[i], k = this.scale(s.trees[i]); test(q.x, q.y + 2.6 * k, q.z, 2.3 * k, { t: "tree", id: +i, min: 11 }); } if (best) return best;
    const G = this.under(px, py); if (!G) return null; const [x, z] = G; const near = (p, r) => Math.hypot(x - p[0], z - p[1]) < r;
    if (x > TER.x0 - 3 && x < LANE - 2.5) { const u = (TER.z - (z - bend(x))) / TER.step, ro = Math.floor(u); let k = ro; if (k >= 0 && k < TER.n) { k = level(k); if (!s.terr.includes(k)) return { t: "terrace", id: k }; let b = -1, d = 4.2; for (let i = k * TER.per; i < (k + 1) * TER.per; i++) { const q = this.slots[i], e = Math.hypot(q.x - x, q.z - z); if (!s.trees[i] && e < d) { d = e; b = i; } } return b >= 0 ? { t: "slot", id: b } : null; } }
    for (const [k, r] of [["own", 6], ["stable", 4.5], ["house", 5.5], ["shed", 4.5], ["mill", 7], ["coop", 8], ["shop", 4], ["super", 8], ["stand", 8], ["tools", 5], ["tech", 7], ["cafe", 7], ["tavern", 5], ["bank", 5], ["blue", 4.5], ["school", 5.5], ["family", 5], ["manor", 6.5]]) if (near(PLACE[k], r)) return { t: "place", id: k }; if (near([76 + VIL[0], 1 + VIL[1]], 10)) return { t: "place", id: "market" }; if (near([PLACE.city[0] + 2, PLACE.city[1] + 2], 28)) return { t: "place", id: "city" }; if (near(PLACE.load, 5)) return { t: "place", id: "load" }; return null;
  }
  /* from where the camera is now it glides to wherever it belongs next, in s seconds */
  ease(s) { this.mix = { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), f: this.mix && this.mix.b ? this.mix.f : this.cam.fov, t: 0, s }; }
  blend(dt) { const m = this.mix, c = this.cam; m.t += dt; const k = Math.min(1, m.t / m.s), e = k * k * (3 - 2 * k); m.b = c.fov; if (k >= 1) { this.mix = null; c.updateProjectionMatrix(); return; } c.position.lerpVectors(m.p, c.position, e); c.quaternion.copy(m.q.clone().slerp(c.quaternion, e)); c.fov = m.f + (m.b - m.f) * e; const g = height(clamp(c.position.x, X0, X1), clamp(c.position.z, Z0, Z1)) + .5; if (c.position.y < g) c.position.y = g; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  frameAt(dt, run) { this.frame = (this.frame || 0) + 1; this.t += dt; U.time.value = this.t; if (!this.guest) HU.uT.value = this.t; if (this.mix && this.mix.b) this.cam.fov = this.mix.b; this.camera(dt); if (this.mix) this.blend(dt); this.light(); if (this.guest && this.guest.focus) this.r.toneMappingExposure = expo(this.r.toneMappingExposure, this.guest.focus); this.closeup(dt * (run ? 1 : .0001)); if (this.look.pitch < .6 || (this.eye && this.eye.tap) || this.only !== undefined) { const m = Object.keys(this.sim.s.trees).filter(i => this.blocks(i)).join(); if (m !== this.hid) { this.hid = m; this.dirty = true; } } this.trees(dt); if (run) this.fall(dt); this.dusty(dt); this.lifeTick(dt); this.wheels(dt * (run || 0), run > 0); this.machines(dt * (run || 0), run > 0); this.trainGo(dt * (run || 0)); this.folk(dt, run || 0); this.beat = (this.beat || 0) - dt; if (this.beat < 0) { this.beat = .25; this.heaps(); } this.pace(dt); this.lotTick(); this.meadow(); this.softTick(); /* the first picture: ask for all materials at once, so that the chip can prepare them side by side */ this.lampLight(); this.headLights(); if (this.dry) return; if (!this.asked) { this.asked = true; this.r.compile(this.scene, this.cam); } this.r.render(this.scene, this.cam); }
}
