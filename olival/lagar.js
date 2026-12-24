/* Olival: the machine that makes the oil, and working it yourself. Everything you need to know is on the machine: two dials
   with a green part, a crank, a valve, the mats, the oil. Nothing of it is drawn over the picture (Samuel, 2026-12-23).
   presser() is what stands in the mill and in your own press; pressing() is the work, seen with your own eyes. */
import * as T from "./three.full.js?v=190";
import * as D from "./models.js?v=190";
import { by, both, kb } from "./input.js?v=190";
import { pad } from "./pad.js?v=190";

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);

/* ---- surfaces: metal needs something to reflect, a small drawn room with bright windows ---- */
let M = null;
function mats() {
  if (M) return M; const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, "#6d5f4c"); l.addColorStop(.45, "#a8967a"); l.addColorStop(.55, "#6b5a45"); l.addColorStop(1, "#2a2119"); g.fillStyle = l; g.fillRect(0, 0, 256, 128);
  g.filter = "blur(2px)"; for (const [x, w, b] of [[20, 16, "#fff8e6"], [62, 12, "#e6efff"], [120, 26, "#fffaf0"], [186, 14, "#e6efff"], [226, 14, "#fff3d8"]]) { g.fillStyle = b; g.fillRect(x, 36, w, 26); } g.filter = "none"; const env = new T.CanvasTexture(c); env.mapping = 303; env.colorSpace = "srgb";
  const std = (o, kind) => { const m = new T.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity: .8, ...o }); return kind === undefined ? m : D.textured(m, kind); };
  M = { stone: std({ roughness: .85, envMapIntensity: .35 }, 2), wood: std({ roughness: .8, envMapIntensity: .35 }, 5), iron: std({ roughness: .5, metalness: .35 }), steel: std({ roughness: .24, metalness: .9 }), brass: std({ roughness: .22, metalness: .95 }), straw: std({ roughness: .95, envMapIntensity: .3 }), paste: std({ roughness: .3, envMapIntensity: .7 }),
    oil: new T.MeshStandardMaterial({ color: "#a8960f", roughness: .06, metalness: .1, envMap: env, envMapIntensity: 1.1, transparent: true, opacity: .93 }), glass: new T.MeshStandardMaterial({ color: "#ffffff", roughness: .03, envMap: env, envMapIntensity: .9, transparent: true, opacity: .16, depthWrite: false }) };
  M.all = Object.values(M).map(m => [m, m.envMapIntensity]); return M;
}
/* the reflections go dark at night like everything else */
export const lagarLight = day => { if (M) for (const [m, k] of M.all) m.envMapIntensity = k * (.12 + .88 * day); };

/* something turned on a lathe: [radius, height] from the bottom up */
const lathe = (p, pts, n, col, x, y, z, rx = 0, rz = 0) => { const a = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)), v = new T.Vector3(); for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (Math.abs(y1 - y0) < 1e-4) { const f = new T.RingGeometry(Math.min(r0, r1), Math.max(r0, r1), n, 1); f.rotateX(r1 < r0 ? -PI / 2 : PI / 2); v.set(0, y0, 0).applyMatrix4(a); p.add(f, col, x + v.x, y + v.y, z + v.z, rx, 0, rz); continue; } v.set(0, (y0 + y1) / 2, 0).applyMatrix4(a); const down = y1 < y0, q = new T.CylinderGeometry(down ? r0 : r1, down ? r1 : r0, Math.abs(y1 - y0), n, 1, true); if (down) { q.scale(1, 1, 1); const t = q.toNonIndexed(), o = t.attributes.position.array; for (let k = 0; k < o.length; k += 9) for (let j = 0; j < 3; j++) { const w = o[k + j]; o[k + j] = o[k + 3 + j]; o[k + 3 + j] = w; } p.add(t, col, x + v.x, y + v.y, z + v.z, rx, 0, rz); } else p.add(q, col, x + v.x, y + v.y, z + v.z, rx, 0, rz); } return p; };
const ringOf = (p, R, r, col, x, y, z, rx = 0, n = 28) => p.add(new T.TorusGeometry(R, r, 8, n), col, x, y, z, rx, 0, 0);
const put = (g, p, m, shadow = true) => { const o = D.mesh(p, 0, shadow, m); g.add(o); return o; };

/* ---- a dial. x: where the needle stands, m and w: the middle and half the width of the green part, all from 0 to 1 ---- */
const A0 = PI * 1.25, SWEEP = PI * 1.5, ang = x => A0 - SWEEP * x;
function dial(R, unit, top) {
  const g = new T.Group(), S = 512, c = document.createElement("canvas"); c.width = c.height = S; const q = c.getContext("2d"), at = (x, r) => [S / 2 + Math.cos(ang(x)) * r, S / 2 - Math.sin(ang(x)) * r];
  const paper = q.createRadialGradient(S * .45, S * .4, 20, S / 2, S / 2, S / 2); paper.addColorStop(0, "#fbf5e3"); paper.addColorStop(.8, "#efe4c6"); paper.addColorStop(1, "#cdbb91"); q.fillStyle = paper; q.fillRect(0, 0, S, S);
  q.strokeStyle = "#b5301f"; q.lineWidth = 34; q.beginPath(); q.arc(S / 2, S / 2, 203, -ang(.9), -ang(1)); q.stroke(); q.strokeStyle = q.fillStyle = "#1f1a16"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = "700 40px Georgia, serif";
  for (let i = 0; i <= 40; i++) { const big = i % 10 === 0, [a, b] = at(i / 40, 224), [d, e] = at(i / 40, big ? 180 : i % 5 ? 206 : 194); q.lineWidth = big ? 8 : 4; q.beginPath(); q.moveTo(a, b); q.lineTo(d, e); q.stroke(); if (big) { const [u, v] = at(i / 40, 140); q.fillText(String(top * i / 40), u, v); } }
  q.font = "italic 30px Georgia, serif"; q.fillText(unit, S / 2, S * .72);
  const map = new T.CanvasTexture(c); map.colorSpace = "srgb"; map.anisotropy = 8; const face = new T.Mesh(new T.CircleGeometry(R, 48), new T.MeshStandardMaterial({ map, roughness: .6, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: .16 })); face.receiveShadow = true; g.add(face);
  const N = 20, arc = new T.RingGeometry(R * .7, R * .87, N, 1), P = arc.attributes.position, green = new T.Mesh(arc, new T.MeshStandardMaterial({ color: "#2f9a3c", roughness: .5, emissive: "#2f9a3c", emissiveIntensity: .25, side: 2, transparent: true, opacity: .82 })); green.position.z = .003; green.frustumCulled = false; g.add(green);
  const nd = new D.Pile(); nd.box(R * .82, R * .045, .004, "#17120f", R * .37, 0, 0).box(R * .16, R * .1, .004, "#17120f", -R * .16, 0, 0); const needle = put(g, nd, mats().iron); needle.position.z = .014;
  const p = new D.Pile(); lathe(p, [[R * 1.02, -.09], [R * 1.12, -.08], [R * 1.14, .012], [R * 1.1, .035], [R * 1.0, .03], [R * .99, 0]], 40, "#c99a3f", 0, 0, 0, PI / 2).cyl(R * .075, R * .075, .02, 14, "#d8ab50", 0, 0, .016, PI / 2); p.cyl(R * 1.02, R * 1.02, .01, 30, "#8a6a2c", 0, 0, -.085, PI / 2); put(g, p, mats().brass); const gl = new T.Mesh(new T.CircleGeometry(R, 40), mats().glass); gl.position.z = .026; g.add(gl);
  let was = -9; g.userData.set = (x, m, w) => { needle.rotation.z = ang(clamp(x, -.02, 1.03)); const k = m * 97 + w; if (Math.abs(k - was) < 1e-4) return; was = k; const a = ang(m - w), b = ang(m + w); for (let i = 0; i <= N; i++) { const t = lerp(a, b, i / N), C = Math.cos(t), s = Math.sin(t); P.setXY(i, C * R * .7, s * R * .7); P.setXY(i + N + 1, C * R * .87, s * R * .87); } P.needsUpdate = true; }; g.userData.set(0, .6, .1); return g;
}

/* ---- a slate: what came out is written on it with chalk ---- */
function slate() {
  const g = new T.Group(), c = document.createElement("canvas"); c.width = 400; c.height = 500; const map = new T.CanvasTexture(c); map.colorSpace = "srgb"; map.anisotropy = 8; const p = new D.Pile(); for (const [w, h, x, y] of [[.52, .04, 0, .32], [.52, .04, 0, -.32], [.04, .6, -.24, 0], [.04, .6, .24, 0]]) p.box(w, h, .03, "#8a623a", x, y, 0); put(g, p, mats().wood); const f = new T.Mesh(new T.PlaneGeometry(.45, .61), new T.MeshStandardMaterial({ map, roughness: .9, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: .12 })); f.receiveShadow = true; g.add(f);
  g.userData.write = l => { const q = c.getContext("2d"); q.fillStyle = "#2a302e"; q.fillRect(0, 0, 400, 500); q.globalAlpha = .05; q.fillStyle = "#fff"; for (let i = 0; i < 16; i++) { q.beginPath(); q.ellipse(rnd(0, 400), rnd(0, 500), rnd(50, 130), rnd(14, 36), rnd(-.5, .5), 0, 7); q.fill(); } q.globalAlpha = .93; q.fillStyle = "#f4f1e6"; q.textAlign = "center"; q.textBaseline = "middle"; let y = 0; const sum = l.reduce((a, r) => a + r[1] * 1.34, 0); y = 250 - sum / 2; for (const [t, s, col] of l) { let z = s; q.font = `italic 700 ${z}px Georgia, serif`; const w = q.measureText(t).width; if (w > 360) { z = z * 360 / w; q.font = `italic 700 ${z}px Georgia, serif`; } q.fillStyle = col || "#f4f1e6"; y += s * .67; q.fillText(t, 200, y); y += s * .67; } /* the grain of chalk */ q.globalAlpha = .5; q.fillStyle = "#2a302e"; for (let i = 0; i < 2600; i++) q.fillRect(rnd(0, 400), rnd(0, 500), 1.6, 1.6); q.globalAlpha = 1; map.needsUpdate = true; }; g.userData.write([]); return g;
}

/* ---- drops: they run down the mats, fall, and jump over the rim when you overdo it ---- */
class Drops {
  constructor(g, n) { this.m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .12, envMap: mats().oil.envMap, envMapIntensity: .8 }), n); this.m.frustumCulled = false; this.m.visible = false; g.add(this.m); this.l = Array.from({ length: n }, () => ({ on: 0 })); this.i = 0; this.o = new T.Object3D(); this.c = new T.Color(); for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set("#a8960f")); }
  add(q, col) { const i = this.i = (this.i + 1) % this.l.length; Object.assign(this.l[i], { vx: 0, vy: 0, vz: 0, run: 0, s: .012, t: 3, floor: .02 }, q, { on: 1 }); this.m.setColorAt(i, this.c.set(col)); this.m.instanceColor.needsUpdate = true; }
  step(dt) { let any = false; const o = this.o; this.l.forEach((d, i) => { if (d.on) { any = true; d.t -= dt; if (d.run) { d.y -= d.run * dt; d.run += dt * .35; if (d.y < d.end) d.on = 0; } else { d.vy -= 9.8 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.floor) { d.y = d.floor; d.vx = d.vz = d.vy = 0; d.t = Math.min(d.t, 1.6); d.flat = 1; } } if (d.t < 0) d.on = 0; } const s = d.on ? d.s * Math.min(1, d.t * 2) : 0; o.position.set(d.x || 0, d.y || 0, d.z || 0); o.scale.set(s * (d.flat && d.on ? 1.6 : 1), s * (d.run ? 4 : d.flat ? .3 : 1.3), s * (d.flat ? 1.6 : 1)); if (d.on !== 1) d.flat = 0; o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.visible = any; this.m.instanceMatrix.needsUpdate = true; }
}

/* ---- the whole machine: a stone mill that crushes, driven by a crank, and a hydraulic press with its valve ---- */
const X = 2.9, WHEEL = [1.5, 1.04, 1.05], VALVE = [3.82, 1.16, 1.2], BASE = .66, N = 9, OAK = "#8a623a", IRON = "#2f4a3c", DARK = "#33373a", GRAN = "#a9a294";
export function presser() {
  const g = new T.Group(), k = mats(), stone = new D.Pile(), wood = new D.Pile(), iron = new D.Pile(), steel = new D.Pile(), brass = new D.Pile();
  /* the trough of granite */
  lathe(stone, [[1.5, 0], [1.5, .1], [1.4, .16], [1.36, .7], [1.42, .78], [1.42, .92], [1.38, .95], [1.28, .95], [1.24, .92], [1.2, .77], [.2, .77]], 40, GRAN, 0, 0, 0); lathe(stone, [[.24, .77], [.2, .96], [.12, .98]], 16, GRAN, 0, 0, 0); lathe(iron, [[.07, .9], [.07, 2.3], [.1, 2.32], [.1, 2.4], [0, 2.42]], 16, DARK, 0, 0, 0);
  /* the two stones on their beam */
  const mill = new T.Group(); mill.position.y = 1.35; g.add(mill); const stones = [-1, 1].map(s => { const w = new T.Group(), p = new D.Pile(), q = new D.Pile(); w.position.x = s * .7; lathe(p, [[.1, -.17], [.5, -.17], [.555, -.13], [.57, 0], [.555, .13], [.5, .17], [.1, .17]], 36, "#b4ab9a", 0, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (const e of [-1, 1]) p.box(.012, .3, .03, "#7d7566", e * .172, Math.cos(a) * .31, Math.sin(a) * .31, 0, a); } put(w, p, k.stone); q.cyl(.12, .12, .4, 16, DARK, 0, 0, 0, 0, PI / 2).cyl(.05, .05, .5, 12, "#8d9698", 0, 0, 0, 0, PI / 2); put(w, q, k.iron); mill.add(w); return w; });
  { const w = new D.Pile(), q = new D.Pile(); w.box(2.02, .12, .12, OAK, 0, 0, 0); w.box(.26, .5, .26, OAK, 0, .1, 0); for (const s of [-1, 1]) { q.box(.05, .15, .15, DARK, s * .36, 0, 0).box(.05, .15, .15, DARK, s * 1.0, 0, 0); /* the scraper that brings the paste back under the stones */ q.box(.03, .5, .03, DARK, s * .2, -.3, s * .95).box(.34, .12, .02, "#6c7478", s * .3, -.5, s * .98, s * .5); q.box(.03, .03, .95, DARK, s * .2, -.06, s * .48); } q.cyl(.15, .15, .06, 18, DARK, 0, .36, 0).cyl(.15, .15, .06, 18, DARK, 0, -.14, 0); put(mill, w, k.wood); put(mill, q, k.iron); }
  /* whole olives that turn into paste */
  const ol = new D.Pile(); for (let i = 0; i < 150; i++) { const a = i * 2.39996, r = .34 + .82 * Math.sqrt((i + .5) / 150); ol.ball(rnd(.035, .046), ["#26202a", "#1d191f", "#3b2a38", "#455228", "#2f2733"][i % 5], Math.cos(a) * r, .8 + (i % 7) * .008, Math.sin(a) * r, 1.25, .95, 1, 1); } const olives = put(g, ol, k.paste, false); olives.visible = false;
  const pg = new T.RingGeometry(.22, 1.22, 48, 9); pg.rotateX(-PI / 2); { const a = pg.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z), t = Math.atan2(z, x); a.setY(i, r > 1.2 || r < .23 ? -.02 : .03 + .022 * Math.sin(r * 34 + t * 2) + .012 * Math.sin(t * 9 + r * 11)); } pg.computeVertexNormals(); } const pulp = new T.Mesh(pg, new T.MeshStandardMaterial({ color: "#4a3a34", roughness: .34, envMap: k.oil.envMap, envMapIntensity: .6 })); pulp.receiveShadow = true; pulp.position.y = .74; pulp.visible = false; g.add(pulp); const PA = new T.Color("#2c2028"), PB = new T.Color("#6e5a35");
  /* the crank with its heavy wheel; under the floor it drives the stones */
  const [wx, wy, wz] = WHEEL; for (const s of [-1, 1]) iron.box(.06, 1.1, .07, IRON, wx + s * .15, .52, wz - .14, 0, 0, s * .26); iron.box(.62, .06, .2, IRON, wx, .03, wz - .14).box(.16, .16, .2, IRON, wx, wy, wz - .14).box(.05, .62, .05, IRON, wx, wy + .3, wz - .18); lathe(iron, [[.13, 0], [.13, .06], [.07, .1], [.07, wy - .08], [.12, wy - .06], [.12, wy + .1], [0, wy + .13]], 16, IRON, wx, 0, .1); steel.cyl(.032, .032, wz - .1, 12, "#b9c0c2", wx, wy, (wz + .1) / 2, PI / 2);
  const crank = new T.Group(); crank.position.set(wx, wy, wz); { const p = new D.Pile(), w = new D.Pile(), s = new D.Pile(); ringOf(p, .36, .035, "#8f2a1e", 0, 0, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.box(.34, .045, .03, "#8f2a1e", Math.cos(a) * .18, Math.sin(a) * .18, 0, 0, 0, a); } p.cyl(.075, .075, .1, 18, "#7a2318", 0, 0, 0, PI / 2); s.cyl(.03, .03, .14, 12, "#c9ced0", 0, 0, .02, PI / 2).cyl(.012, .012, .06, 10, "#c9ced0", .3, 0, .05, PI / 2); lathe(w, [[.012, 0], [.026, .01], [.032, .07], [.026, .14], [.012, .155]], 14, "#a5753f", .3, 0, .07, PI / 2); put(crank, p, k.iron); put(crank, s, k.steel); put(crank, w, k.wood); } g.add(crank);
  const turns = dial(.18, "turns", 40); turns.position.set(wx, wy + .68, wz - .1); turns.rotation.set(-.12, -.06, 0, "YXZ"); g.add(turns);
  /* the press: two columns, a beam, a cylinder with a bright piston */
  iron.box(2.1, .5, 1.5, IRON, X, .25, 0).box(2.16, .06, 1.56, "#26392f", X, .03, 0).box(2.1, .3, .46, IRON, X, 2.95, 0).box(2.14, .05, .52, "#26392f", X, 3.1, 0).box(2.14, .05, .52, "#26392f", X, 2.8, 0); for (const s of [-1, 1]) { lathe(steel, [[.075, .5], [.075, 2.8]], 20, "#aab1b3", X + s * .84, 0, 0); for (const y of [.5, 2.7, 3.12]) iron.cyl(.13, .13, .1, 6, DARK, X + s * .84, y + .04, 0); }
  lathe(iron, [[.17, 2.6], [.24, 2.62], [.24, 2.72], [.21, 2.76], [.21, 3.26], [.12, 3.32], [0, 3.32]], 26, IRON, X, 0, 0); lathe(steel, [[.72, .5], [.74, .52], [.8, .54], [.82, .62], [.8, .63], [.77, .56], [0, .555]], 40, "#c6ccca", X, 0, 0); steel.box(.17, .012, .46, "#c6ccca", X, .553, .93, 0, .1).box(.012, .05, .46, "#c6ccca", X - .085, .575, .93, 0, .1).box(.012, .05, .46, "#c6ccca", X + .085, .575, .93, 0, .1);
  const pan = new T.Mesh(new T.CylinderGeometry(.775, .775, .012, 40), k.oil); pan.position.set(X, .565, 0); pan.visible = false; g.add(pan);
  /* the mats of woven grass, dark paste between them */
  const stack = new T.Group(); stack.position.set(X, BASE - .1, 0); g.add(stack); { const m = new D.Pile(), q = new D.Pile(); for (let i = 0; i < N; i++) { const y = .085 + i * .155, r = .572 + .014 * Math.sin(i * 2.3), dx = .008 * Math.sin(i * 4.1), dz = .008 * Math.cos(i * 3.3); for (let j = 0; j < 4; j++) ringOf(m, r + .006 * Math.sin(j * PI / 3), .0195, ["#8d7f58", "#7d6f49", "#978a64", "#857650"][(i + j * 3) % 4], dx, y + j * .031, dz, PI / 2, 44); m.cyl(r, r, .1, 24, "#6f6342", dx, y + .046, dz); q.cyl(r - .004, r + .004, .036, 30, "#2e211e", dx, y + .124, dz); } put(stack, m, k.straw); put(stack, q, k.paste); }
  const ram = new T.Group(); { const p = new D.Pile(), s = new D.Pile(); lathe(p, [[0, 0], [.62, 0], [.64, .03], [.64, .1], [.6, .13], [.2, .15], [.17, .22], [.12, .24]], 36, DARK, 0, 0, 0); lathe(s, [[.12, .14], [.12, 1.12]], 24, "#e2e6e6", 0, 0, 0); put(ram, p, k.iron); put(ram, s, k.steel); } ram.position.x = X; g.add(ram);
  /* the valve on its stand, the pipe up to the cylinder, the dial above it */
  const [vx, vy, vz] = VALVE; lathe(iron, [[.2, 0], [.2, .03], [.08, .08], [.05, .14], [.05, .98], [.075, 1]], 20, IRON, vx, 0, vz); lathe(brass, [[.05, 1], [.075, 1.03], [.085, vy], [.075, 1.29], [.045, 1.32], [.03, 1.33], [.03, 1.47], [.05, 1.48], [.05, 1.53]], 22, "#c99a3f", vx, 0, vz); lathe(brass, [[.06, 0], [.06, .06], [.035, .07], [.035, .12]], 18, "#c99a3f", vx, vy, vz + .05, PI / 2); const CU = "#b8703c"; brass.cyl(.026, .026, vz - .1, 12, CU, vx, vy, vz / 2, PI / 2).ball(.034, CU, vx, vy, .06).cyl(.026, .026, 1.78, 12, CU, vx, vy + .87, .06).ball(.034, CU, vx, 2.95, .06).cyl(.026, .026, .75, 12, CU, vx - .36, 2.95, .3, 0, PI / 2).ball(.034, CU, vx, 2.95, .3).cyl(.026, .026, .26, 12, CU, vx, 2.95, .18, PI / 2).ball(.034, CU, vx - .74, 2.95, .3).cyl(.026, .026, .2, 12, CU, vx - .76, 2.95, .2, PI / 2);
  const valve = new T.Group(); valve.position.set(vx, vy, vz + .2); { const p = new D.Pile(), b = new D.Pile(); ringOf(p, .165, .02, "#b5301f", 0, 0, 0, 0, 36); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.box(.15, .026, .018, "#b5301f", Math.cos(a) * .085, Math.sin(a) * .085, 0, 0, 0, a); } b.cyl(.035, .035, .05, 6, "#d8ab50", 0, 0, .005, PI / 2).cyl(.02, .02, .1, 12, "#c9ced0", 0, 0, -.03, PI / 2); put(valve, p, k.iron); put(valve, b, k.brass); } g.add(valve);
  const force = dial(.22, "bar", 400); force.position.set(vx, vy + .56, vz + .1); force.rotation.set(-.08, -.26, 0, "YXZ"); g.add(force);
  /* the vat the oil runs into, with a tube of glass that shows how full it is */
  lathe(steel, [[.3, .02], [.32, .03], [.335, .43], [.35, .44], [.35, .455], [.325, .45], [.31, .06], [0, .055]], 32, "#c6ccca", X, 0, 1.4); brass.cyl(.022, .022, .04, 12, "#c99a3f", X, .1, 1.75).cyl(.022, .022, .04, 12, "#c99a3f", X, .42, 1.76).cyl(.01, .01, .06, 8, "#c99a3f", X, .1, 1.73, PI / 2).cyl(.01, .01, .06, 8, "#c99a3f", X, .42, 1.74, PI / 2);
  const tube = new T.Mesh(new T.CylinderGeometry(.018, .018, .29, 14), k.glass), level = new T.Mesh(new T.CylinderGeometry(.0145, .0145, 1, 12), k.oil), oil = new T.Mesh(new T.CylinderGeometry(.318, .318, .012, 32), k.oil), jet = new T.Mesh(new T.CylinderGeometry(1, .72, 1, 10), k.oil); tube.position.set(X, .26, 1.755); level.position.set(X, .12, 1.755); jet.position.set(X, .4, 1.19); jet.visible = oil.visible = level.visible = false; g.add(tube, level, oil, jet);
  const board = slate(); board.position.set(X - .84, 1.72, .13); board.rotation.set(-.05, .12, 0); g.add(board);
  put(g, stone, k.stone); put(g, wood, k.wood); put(g, iron, k.iron); put(g, steel, k.steel); put(g, brass, k.brass); const drops = new Drops(g, 150);
  let clock = 0, spin = 0, runs = 0; const u = g.userData;
  /* v: how fast the stones go; f: pressure from 0 to 1; done: how far the batch is; kgF, oilF: how much waits and how full the vat is; more: what only the work by hand knows */
  u.set = (dt, v, f, done, flow, kgF = 0, oilF = 0, more = 0) => {
    clock += dt; mill.rotation.y += dt * v * 2.3; for (const s of [0, 1]) stones[s].rotation.x += dt * v * 2.9 * (s ? 1 : -1); crank.rotation.z -= dt * v * 5.2; spin += ((more ? more.hold ? 2.6 : more.f > .01 ? -2.2 : 0 : 0) - spin) * Math.min(1, dt * 9); valve.rotation.z -= spin * dt;
    const h = 1 - .42 * Math.max(f * .35, done), fat = 1 + .035 * f + .05 * Math.max(0, f - .85) * 6 * (.5 + .5 * Math.sin(clock * 40)); stack.scale.set(fat, h, fat); ram.position.y = BASE - .1 + .055 + 1.4 * h; const near = f > .86 ? Math.sin(clock * 61) * .012 : Math.sin(clock * 23) * .003 * (f > .03 ? 1 : 0);
    turns.userData.set(v / 1.6 + (v > .02 ? Math.sin(clock * 19) * .004 : 0), ...(more && more.k === "grind" ? more.band : [.62, .13])); force.userData.set(f + near, ...(more && more.k !== "grind" ? more.band : [.55, .1]));
    const lvl = clamp(Math.max(done, oilF), 0, 1), y = .07 + .34 * lvl; oil.visible = level.visible = lvl > .02; oil.position.set(X, y, 1.4); level.scale.y = Math.max(.01, .28 * lvl); level.position.y = .12 + .14 * lvl; pan.visible = flow > .02 || lvl > .1; jet.visible = flow > .03; { const len = .55 - y, r = .008 + .016 * flow; jet.scale.set(r * (1 + .12 * Math.sin(clock * 31)), len, r); jet.position.y = y + len / 2; }
    /* the mats sweat: the better the pressure, the more runs down */
    if (flow > .02) { runs += dt * 46 * flow; while (runs > 1) { runs--; const a = rnd(-.2, PI + .2), r = .6 * fat; drops.add({ x: X + Math.cos(a) * r, z: Math.sin(a) * r, y: BASE + rnd(.1, 1.3) * h, run: rnd(.12, .3), end: .58, s: rnd(.005, .009) }, "#9c8a10"); } }
    const mush = more ? more.mush : kgF > .02 ? .5 : 0, any = more ? 1 : clamp(kgF * 3, 0, 1); olives.visible = any > .02 && mush < .97; olives.scale.set(1, Math.max(.05, 1 - mush), 1); olives.position.y = .79 * (1 - Math.max(.05, 1 - mush)) - .02 * mush; pulp.visible = any > .02 && mush > .04; pulp.position.y = .74 + .045 * Math.min(1, mush * 2.2); pulp.material.color.copy(PA).lerp(PB, clamp(mush, 0, 1)); pulp.rotation.y = mill.rotation.y * .16; drops.step(dt);
  };
  /* too fast: paste jumps over the rim. A mat bursts: paste everywhere */
  u.splash = n => { for (let i = 0; i < n; i++) { const a = mill.rotation.y + (Math.random() < .5 ? 0 : PI) + rnd(-.4, .4), r = rnd(.8, 1.15); drops.add({ x: Math.cos(a) * r, z: -Math.sin(a) * r, y: .9, vx: Math.cos(a) * rnd(.3, 1.3), vz: -Math.sin(a) * rnd(.3, 1.3), vy: rnd(1.4, 2.8), s: rnd(.012, .024), t: 2.4 }, "#5a4630"); } };
  u.burst = () => { for (let i = 0; i < 90; i++) { const a = rnd(-.2, PI + .2), v = rnd(.6, 3.2); drops.add({ x: X + Math.cos(a) * .6, z: Math.sin(a) * .6, y: BASE + rnd(.2, 1), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(-.2, 2.2), s: rnd(.01, .028), t: 2.6 }, Math.random() < .3 ? "#9c8a10" : "#4a382c"); } };
  u.write = l => board.userData.write(l); u.crank = crank; u.valve = valve; u.set(0, 0, 0, 0, 0); return g;
}
/* what stands on the floor and stops your feet, from the middle of the machine */
export const LEGS = [[WHEEL[0], WHEEL[2] - .08, .3, .2], [VALVE[0], VALVE[2], .16, .16], [X, 1.4, .3, .3]];

/* ---- working it yourself. First the crank: every push gives the stones a shove. Then the valve: open it to raise the pressure, let go and it falls ---- */
const GRIND = 10, SQUEEZE = 16;
export function pressing(c, k, body) {
  const { S, W, play, btn } = c, room = W.rooms[k === "own" ? "own" : "mill"], P = room.press.userData, [mx, mz] = [room.press.position.x, room.press.position.z], my = room.press.position.y;
  const g = { body, k: "press", phase: "grind", t: 0, v: .25, f: 0, good: [0, 0], burst: 0, hold: false, kg: 0 }, v3 = new T.Vector3(), ring = document.createElement("div"); ring.id = "lring"; W.cv.after(ring); let fov = 0, shake = 0, clock = 0;
  const place = (lx, lz, tx, tz) => { const [x, z] = room.world(lx, lz), [ax, az] = room.world(tx, tz); body.position.set(x, room.y + .05, z); body.rotation.set(0, Math.atan2(ax - x, az - z), 0); body.userData.left = [x, z]; };
  /* your eyes: where they are, what they look at, and how much has to fit from left to right */
  const lens = C => { const wide = W.w / W.h, want = clamp(2 * Math.atan(Math.tan(fov / 2) / wide) * 180 / PI, 50, 92), d = want - C.fov; if (Math.abs(d) > .02) { C.fov += d * .09; C.updateProjectionMatrix(); } shake *= .9; const s = shake * .02 + (g.phase === "press" && g.f > .86 ? .0022 : 0); C.position.x += Math.sin(clock * .9) * .006 + Math.sin(clock * 67) * s; C.position.y += Math.sin(clock * 1.7) * .005 + Math.sin(clock * 59) * s; };
  const see = (x, y, z, ax, ay, az, w) => { const a = room.world(mx + x, mz + z), b = room.world(mx + ax, mz + az); fov = w; W.shot = { ...(W.shot || {}), from: [a[0], room.y + my + y, a[1]], at: [b[0], room.y + my + ay, b[1]], room: room.id, lens }; };
  const tall = () => W.w < W.h, atMill = () => { place(mx + 1.35, mz + 2.6, mx, mz); see(1.22, 1.78, tall() ? 3 : 2.85, tall() ? 1 : .78, tall() ? 1.1 : 1.16, 0, .92); }, atPress = () => { place(mx + 3.2, mz + 2.5, mx + X, mz); see(3.2, 1.78, tall() ? 3.3 : 3.1, tall() ? 3.17 : 3.12, tall() ? 1.0 : .9, 0, .92); }, atSlate = () => see(2.3, 1.74, tall() ? 1.75 : 1.5, 2.12, 1.69, 0, .6);
  function begin() {
    Object.assign(g, { phase: "grind", t: 0, v: .25, f: 0, good: [0, 0], burst: 0, hold: false, ui: "", kg: Math.min(60, S.s.press[k].kg), out: null }); /* you stopped halfway: the paste and the mats are as you left them */ const was = S.s.press[k].mine; if (was) Object.assign(g, { phase: was.p, t: was.t, good: [...was.g] });
    room.busy = true; document.body.classList.add("lagar"); /* whoever stands at the machine steps aside, the miller stays behind his counter */ W.alone = o => { if (!room.holds(o.position.x, o.position.z, .6)) return false; const [a, b] = room.local(o.position.x, o.position.z); return a - mx < 4.3 || b - mz > .8; }; P.write([]); if (g.phase === "press") atPress(); else atMill();
  }
  /* where the green part is: on the crank it stands still, at the valve it creeps up, because dry mats need more */
  const band = () => g.phase === "grind" ? [.62, .13] : [.4 + .36 * clamp(g.t / 13, 0, 1) + .09 * Math.sin(g.t * 1.25) + .04 * Math.sin(g.t * 2.9), .105 - .03 * clamp(g.t / 16, 0, 1)];
  g.down = () => { if (g.phase === "done") return; g.hold = true; if (g.phase === "grind") { g.v = Math.min(1, g.v + .15); play("knock"); pad.rumble(26, .25, .18); } }; g.up = () => { g.hold = false; };
  g.step = (dt, t) => {
    clock += dt; body.visible = false;
    if (g.phase === "done") { P.set(dt, 0, .2, 1, 0, 0, 0, { k: "press", f: 0, band: [.6, .08], mush: 1 }); g.draw(); return; }
    g.t += dt; const b = band(), [m, w] = b, x = g.phase === "grind" ? g.v : g.f, inside = Math.abs(x - m) < w;
    if (g.phase === "grind") {
      g.v *= Math.exp(-dt * .62); g.good[0] += inside ? dt / GRIND : 0; P.set(dt, g.v * 1.6, 0, 0, 0, 0, 0, { k: "grind", f: 0, band: b, mush: clamp(g.t / GRIND, 0, 1) }); if (g.v > m + w && Math.random() < dt * 14) P.splash(3); g.snd = (g.snd || 0) - dt * g.v; if (g.snd < 0) { g.snd = .4; play("grind"); }
      if (g.t > GRIND) { g.phase = "press"; g.t = 0; g.hold = false; atPress(); play("press"); pad.rumble(60, .4, .3); }
    } else {
      if (g.burst > 0) { g.burst -= dt; g.f = Math.max(0, g.f - dt * 1.6); } else { g.f = clamp(g.f + (g.hold ? .44 : -.36) * dt, 0, 1); if (g.f > .985) { g.burst = 1.3; g.oops = (g.oops || 0) + 1; shake = 1; P.burst(); play("whack"); pad.rumble(180, .8, .9); } }
      g.good[1] += inside ? dt / SQUEEZE : 0; P.set(dt, 0, g.f, clamp(g.t / SQUEEZE, 0, 1) * .98, g.burst > 0 ? 0 : inside ? 1 : g.f * .3, 0, 0, { k: "press", f: g.f, hold: g.hold, band: b, mush: 1 }); if (g.hold && (g.snd = (g.snd || 0) - dt) < 0) { g.snd = .36; play("creak"); pad.rumble(45, .18, .12 + g.f * .22); }
      if (g.t > SQUEEZE) finish();
    } g.draw();
  };
  function finish() {
    const s = clamp(.34 * Math.min(1, g.good[0] / .75) + .66 * Math.min(1, g.good[1] / .72) - (g.oops || 0) * .06, 0, 1); g.score = s; const o = g.out = S.pressBy(k, 60, s); g.oops = 0; g.phase = "done"; g.hold = false; delete S.s.press[k].mine; W.beat = 0; play("award"); if (!o) return;
    const d = Math.round((o.all / o.plain - 1) * 100); P.write([[`${Math.round(o.kg)} kg of olives`, 40], [`${o.l.toFixed(1)} litres`, 84, "#f3d54a"], [`${S.acid(o.q).toFixed(1)}% acidity`, 46], [S.grade(o.q), 42], [d >= 0 ? `${d}% more than usual` : `${-d}% less than usual`, 38, d >= 0 ? "#a9dc8c" : "#f0a08c"], ...(k === "own" ? [] : [[`The miller keeps ${Math.round(S.cut(k) * 50)}%`, 34]])]); atSlate();
  }
  /* on the screen only the way out, and which key or gesture does it */
  g.draw = () => {
    const o = g.phase === "grind" ? P.crank : P.valve, p = g.phase !== "done" && (o.getWorldPosition(v3), W.screen(v3.x, v3.y, v3.z)); ring.hidden = !p; if (p) { ring.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; ring.classList.toggle("on", g.hold); }
    const el = c.el, m = S.s.press[k], q = g.phase + (tall() ? 1 : 0) + (by.pad ? pad.style : ""); if (g.ui === q) return; const turned = g.ui && g.ui !== q && g.ui.replace(/1$|xbox$|ps$|nintendo$/, "") === g.phase; g.ui = q; /* the phone was turned: look at it anew */ if (turned) (g.phase === "grind" ? atMill : g.phase === "press" ? atPress : atSlate)();
    const pk = by.pad ? kb(pad.label("a")) : kb("Space"), pk2 = by.pad ? kb(pad.label("rt")) : "the mouse button";
    el.innerHTML = g.phase === "done" ? `<div class="row2">${m.kg >= 4 ? btn("pressmore", `${by.pad ? kb(pad.label("a")) : ""}Press ${Math.round(Math.min(60, m.kg))} kg more`) : ""}${btn("stopjoin", "Done", m.kg >= 4 ? "quiet" : "")}</div>` : `<p>${g.phase === "grind" ? both("Tap again and again to turn the crank", `Press ${pk} or ${by.pad ? pk2 : "click"} again and again to turn the crank`) : both("Hold your finger down to open the valve, let go to ease it", `Hold ${pk} or ${pk2} to open the valve, let go to ease it`)}<br>Keep the needle in the green</p>${btn("stopjoin", "Stop", "quiet")}`;
  };
  g.more = begin; g.end = () => { if (g.phase !== "done") S.s.press[k].mine = { p: g.phase, t: g.t, g: [...g.good] }; room.busy = false; W.shot = null; W.alone = null; body.visible = true; ring.remove(); document.body.classList.remove("lagar"); }; begin(); return g;
}
