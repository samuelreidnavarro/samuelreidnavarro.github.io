/* Olival: the last morning of Francisco Ribeiro, a film of about 45 seconds. story.js starts it and goes on after it.
   SHOTS is the whole cut, one line of time after another: each shot has its length, what happens at its start (`go`) and what
   happens in every picture (`run`, with k from 0 to 1). Nothing cruel is shown: dark at the blow, then the hat in the air.
   All places come from the road in front of the house, so it works in every valley. P(a, h, b): a metres along the road away from
   the coming truck, h above the road, b away from the house; 0, 0, 0 is where he stands. */
import * as T from "./three.full.js?v=295";
import { by } from "./input.js?v=295";
import { pad } from "./pad.js?v=295";
import * as M from "./people.js?v=295";
import { along, road, foot as ground } from "./map.js?v=295";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const LANE = 1.1 /* metres from the middle of the road */, NOSE = 3.3 /* from the middle of the truck to its front */;

/* a glow in front of each lamp of the truck */
function glow() {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,250,225,1)"); g.addColorStop(.25, "rgba(255,236,170,.75)"); g.addColorStop(1, "rgba(255,220,140,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: 2 /* light adds up */, fog: false }), o = new T.Group(); for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(1, 1), m); q.position.set(s * .78, 1.22, NOSE + .02); o.add(q); } return o;
}

export function lastMorning(c) {
  const { W, $, play, fx, tell, hush, body, pai, truck, hat } = c, d = W.rooms.house.doorAt, s1 = along(...d), p0 = road(s1), tall = () => W.w < W.h;
  const f = [p0.x + p0.dz * LANE, p0.z - p0.dx * LANE], q0 = road(s1 + 26), y0 = ground(...f); let ux = f[0] - q0.x, uz = f[1] - q0.z, wx = f[0] - d[0], wz = f[1] - d[1]; { const l = Math.hypot(ux, uz), m = Math.hypot(wx, wz); ux /= l; uz /= l; wx /= m; wz /= m; }
  const P = (a, h, b) => [f[0] + ux * a + wx * b, y0 + h, f[1] + uz * a + wz * b], G = (a, b, h = 0) => { const q = P(a, 0, b); q[1] = ground(q[0], q[2]) + h; return q; }, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), head = (from, to) => Math.atan2(to[0] - from[0], to[2] - from[2]);
  const boy = { at: G(1.2, 7.4), a: 0, v: 0, pose: null, look: 0 }, lamps = glow(); truck.add(lamps); let shake = 0, s = s1 + 120, v = 0, t = 0, n = -1, beat = 0, lens = 0, late = null, over = false; const bag = [];

  /* ---- camera, truck and people ---- */
  const cam = (from, at, fov = 48) => { const q = W.shot && W.shot.lens ? W.shot : (W.shot = { p: new T.Vector3(), l: new T.Vector3(), lens: C => { if (lens && C.fov !== lens) { C.fov = lens; C.updateProjectionMatrix(); } if (shake) { const w = performance.now() / 1000; C.position.x += Math.sin(w * 71) * shake; C.position.y += Math.sin(w * 83 + 1) * shake; C.rotateZ(Math.sin(w * 47) * shake * .25); } } }); const g = ground(from[0], from[2]) + .22; q.from = [from[0], Math.max(g, from[1]), from[2]]; q.at = at; q.p.set(...q.from); q.l.set(...at); lens = tall() ? Math.min(100, fov * 1.36) : fov; };
  const drive = (speed, dt) => { v = speed; s -= v * dt; }, side = (s, l = LANE) => { const q = road(s); return [q.x + q.dz * l, q.h, q.z - q.dx * l]; };
  function truckAt(dt) {
    const [x, , z] = side(s), a = road(s + 1.7), b = road(s - 1.7), h1 = ground(a.x, a.z), h2 = ground(b.x, b.z); truck.position.set(x, ground(x, z), z); truck.rotation.set(-Math.atan2(h2 - h1, 3.4), Math.atan2(b.x - a.x, b.z - a.z), v > 9 ? Math.sin(t * 31) * .008 : 0, "YXZ"); for (const [w, r] of truck.userData.wheels || []) w.rotation.x += v * dt / r;
    if (truck.visible && v > 3 && (beat -= dt * v) < 0) { beat = 1.1; const [q, , r] = side(s + 3); for (const e of [-1, 1]) W.puff(q + p0.dz * e, ground(q, r) + .35, r - p0.dx * e, .55); }
  }
  const front = () => { const [x, , z] = side(s - NOSE); return [x, ground(x, z), z]; };
  const father = (at, a, pose) => { pai.x = at[0]; pai.z = at[2]; pai.y = undefined; pai.a = a; pai.how = "stand"; pai.pose = pose; };
  const goes = (from, to, k, speed) => { const at = mix(from, to, k); father(at, head(from, to), (o, w, dt) => { o.userData.step += M.paces(speed) * dt; return M.walk(o, speed); }); return at; };
  const runs = (from, to, k, speed) => { boy.at = mix(from, to, k); boy.at[1] = ground(boy.at[0], boy.at[2]); boy.a = head(from, to); boy.v = speed; boy.pose = null; };
  const looks = (a, nod = 0) => { boy.look = a; boy.nod = nod; };
  /* on his knees, with the hat in both hands before his chest */
  const kneel = low => (o, w) => { const p = M.stand(w, o, 0), b = Math.sin(w * 9) * .008; p[1] = .47 + b; p[2] = -.06; p[3] = .16 + .3 * low; p[6] = .12 + .2 * low; p[8] = .15 + .5 * low; for (const i of [10, 13]) { p[i] = i === 10 ? -.265 : .265; p[i + 1] = .74 - .12 * low + b; p[i + 2] = .37 + .06 * low; } p.fist = 1; p.axis = BRIM; p[16] = -.13; p[17] = .1; p[18] = -.34; p[19] = .9; p[20] = .13; p[21] = .1; p[22] = -.34; p[23] = .9; return p; };
  function boyAt(dt, E) {
    const o = body, u = o.userData, z = u.size || 1; o.visible = true; o.position.set(...boy.at); o.rotation.y += angle(boy.a - o.rotation.y) * (boy.snap ? 1 : E); boy.snap = 0; let p; if (boy.pose) p = boy.pose(o, W.t); else if (boy.v) { u.step += M.paces(boy.v) / z * dt; p = M.walk(o, boy.v); } else p = M.stand(W.t, o, 0); if (boy.look) p[9] = (p[9] || 0) + boy.look; if (boy.nod) p[8] = (p[8] || 0) + boy.nod; u.say = c.who() === "João" ? 1 : 0; u.fear = boy.cry ? 1 : 0; if (boy.cry) u.jaw = .4; M.pose(o, p, E);
  }
  const BRIM = new T.Vector3(0, -.87, .5);
  const wave = (o, w) => { const p = M.stand(w, o, 0); p[13] = .34 + .12 * Math.sin(w * 11); p[14] = 1.86; p[15] = .1; p[8] = -.12; return p; };
  const holds = (x, y) => { const a = body.rotation.y, z = body.userData.size || 1; hat.position.set(boy.at[0] + Math.sin(a) * x * z, boy.at[1] + y * z, boy.at[2] + Math.cos(a) * x * z); hat.rotation.set(1.05, a, 0, "YXZ"); };
  const dark = on => { const e = $("scene"); if (on) { e.innerHTML = ""; e.hidden = false; e.classList.add("now", "on"); } else { e.classList.remove("on", "now"); setTimeout(() => { if (!over) e.hidden = true; }, 700); } };

  /* where he comes out, where he falls, where the hat comes down */
  const out = [d[0] - wx * .5, 0, d[1] - wz * .5], edge = P(0, 0, -4.6), mid = P(0, 0, 0), lies = G(3.4, -.2), falls = G(5.2, 1.5), stand0 = G(1.2, 7.4), near = G(3.1, 2.1);
  const EYE = 1.62, BOY = 1.24;
  const SHOTS = [
    /* 1. over the shoulder of the boy: the door opens, and there he is */
    { len: 4.4, go() { fx("mood", "warm"); play("creak"); tell("João|Father! You are up!"); }, run(k) { goes(out, edge, ease(k * 1.05) * .62, 1.2); boy.pose = k < .62 ? wave : null; boy.v = 0; boy.a = head(boy.at, [d[0], 0, d[1]]); const e = boy.at, l = lerp(2.7, 2.1, ease(k)), q = tall() ? .5 : .8; cam([e[0] + wx * l + ux * q, e[1] + 1.62, e[2] + wz * l + uz * q], [d[0] + wx * 1.5 + ux * .3, y0 + 1.2, d[1] + wz * 1.5 + uz * .3], 32); } },
    /* 2. walking backwards before him, the sun in his face */
    { len: 5.6, go() { tell("Three weeks I looked at a ceiling, João. Smell that air!", "Now show me this tree of yours."); }, run(k) { const at = goes(mix(out, edge, .5), mid, k * .82, 1.3), y = ground(at[0], at[2]); cam([at[0] + wx * 3.1 + ux * .9, y + 1.5, at[2] + wz * 3.1 + uz * .9], [at[0], y + 1.42, at[2]], 34); } },
    /* 3. somewhere up the road */
    { len: 2.5, go() { fx("mood", "dread"); s = s1 + 100; truck.visible = true; c.sad(); }, run(k, dt) { drive(33, dt); const a = side(s1 + 56, 5.6), T_ = front(); cam([a[0], ground(a[0], a[2]) + .42, a[2]], [lerp(T_[0], truck.position.x, .5), T_[1] + 1.7, lerp(T_[2], truck.position.z, .5)], 46); shake = .06 * clamp(1 - Math.abs(s - s1 - 56) / 30, 0, 1); fx("lorry", clamp(1.1 - Math.abs(s - s1 - 56) / 60, .15, 1), lerp(-.6, .6, k)); } },
    /* 4. he stops in the middle of the road, and behind him it comes round the bend */
    { len: 4.4, go() { shake = 0; s = s1 + 98; tell("My father planted one. I planted one. And now you."); }, run(k, dt) { drive(14, dt); const q = P(0, 0, 0); if (k < .16) goes(mix(edge, mid, .75), q, k / .16, 1.3); else father(q, head(q, P(5, 0, 6)), (o, w) => M.talk(o, w)); const a = side(s1 + 40), l = Math.hypot(f[0] - a[0], f[1] - a[2]), x = (f[0] - a[0]) / l, z = (f[1] - a[2]) / l; cam([f[0] + x * 7.4 + wx * .9, y0 + 1.5, f[1] + z * 7.4 + wz * .9], [f[0] - x * 6 + wx * .1, y0 + 1.42, f[1] - z * 6 + wz * .1], lerp(27, 23, k)); fx("lorry", .2 + .28 * k, 0); } },
    /* 5. the boy sees it */
    { len: 1.5, go() { hush(); s = s1 + 38; fx("airhorn"); fx("heart"); tell("João|FATHER!"); boy.cry = 1; }, run(k, dt) { drive(8, dt); boy.pose = (o, w) => { const p = M.stand(w, o, 0), q = ease(k * 3); p[3] = .16 * q; for (const i of [10, 13]) { p[i] = lerp(p[i], i === 10 ? -.26 : .26, q); p[i + 1] = lerp(p[i + 1], 1.36, q); p[i + 2] = lerp(p[i + 2], .5, q); } return p; }; boy.v = 0; boy.a = head(boy.at, P(-8, 0, 0)); const e = [boy.at[0], boy.at[1] + BOY, boy.at[2]], r = lerp(2.6, .95, ease(k)); cam([e[0] - ux * r * .72 - wx * r * .7, e[1] + .02, e[2] - uz * r * .72 - wz * r * .7], e, lerp(28, 58, ease(k))); shake = .01 + .02 * k; fx("lorry", .5 + .15 * k, -.3); } },
    /* 6. from the truck: he turns his head */
    { len: 1.25, go() { s = s1 + 36; truck.visible = false; boy.cry = 0; boy.pose = null; }, run(k, dt) { drive(22, dt); father(P(0, 0, 0), head(P(0, 0, 0), k < .35 ? boy.at : P(-9, 0, 0)), null); pai.pose = (o, w) => M.stand(w, o, 0); runs(stand0, near, k * .3, 5); const T_ = front(); cam([T_[0], T_[1] + 1.75, T_[2]], P(2, 1.15, .4), 50); shake = .05; fx("lorry", .7 + .2 * k, 0); } },
    /* 7. the boy runs, everything is slow */
    { len: 1.9, go() { s = s1 + 15.5; truck.visible = true; fx("heart"); }, run(k, dt) { drive(3.6, dt); runs(stand0, near, .3 + .3 * k, 3); father(P(0, 0, 0), head(P(0, 0, 0), P(-9, 0, .5)), (o, w) => { const p = M.stand(w, o, 0); const r = ease(k * 1.6); p[10] = lerp(-.3, -.2, r); p[11] = lerp(.92, 1.66, r); p[12] = lerp(.07, .46, r); p[3] = -.1 * r; p[2] = -.06 * r; return p; }); cam(mix(P(6.6, 1.25, 5.4), P(5.6, 1.2, 4.9), k), mix(P(-1.6, 1.25, 1.3), P(-.8, 1.25, tall() ? 1.9 : 1), k), tall() ? 68 : 44); shake = .012; fx("lorry", .9, -.2); } },
    /* 8. the light on his face, and dark */
    { len: 1.05, go() { s = s1 + 9.6; fx("heart"); }, run(k, dt) { drive(4.6, dt); father(P(0, 0, 0), head(P(0, 0, 0), P(-9, 0, .5)), pai.pose); cam(mix(P(2.5, 1.35, 1.1), P(2, 1.45, .8), k), P(-1.4, 1.62, -.1), 44); shake = .02 + .05 * k; fx("lorry", 1, 0); } },
    /* 9. */
    { len: 2.3, go() { hush(); shake = 0; fx("lorry", 0); fx("mood", "none"); fx("calm", 0); fx("crash"); setTimeout(() => fx("ringing"), 250); dark(true); pai.off = 1; truck.visible = false; for (const w of [1100, 1900]) setTimeout(() => fx("heart"), w); }, run() { cam(P(2, 1.4, 2), P(-3, 1.4, 0), 44); } },
    /* 10. his hat in the air, behind it the truck, which does not brake */
    { len: 4.4, go() { dark(false); document.body.classList.add("grief"); s = s1 - 13; truck.visible = true; hat.visible = true; for (let i = 0; i < 9; i++) W.puff(...P(Math.random() * 3 - 1, .3, Math.random() * 2 - 1), .7); }, run(k, dt) { drive(13, dt); const j = clamp(k / .74, 0, 1), a = P(lerp(1.2, 5.2, j), 0, lerp(0, 1.5, j)), g = ground(a[0], a[2]), h = 2.3 + 6.2 * j - 8.48 * j * j; hat.position.set(a[0], g + Math.max(.02, h), a[2]); const r = (1 - j) * 7; hat.rotation.set(lerp(.05, r * .8, clamp((1 - j) * 5, 0, 1)), r * 1.3 + .6, .1 + Math.sin(r) * .7 * (1 - j)); if (j >= 1 && !hat.userData.down) { hat.userData.down = 1; W.puff(a[0], g + .05, a[2], .3); play("thud"); } const l = ease(clamp(k / .7, 0, 1)); cam(P(1.5, .62, 3.1), [lerp(hat.position.x, falls[0], l * .4), Math.max(y0 + .45, hat.position.y * lerp(1, .8, l) + (y0 + .5) * lerp(0, .2, l)), lerp(hat.position.z, falls[2], l * .4)], lerp(44, 25, ease(k))); } },
    /* 11. the boy comes running and stands still */
    { len: 3.6, go() { boy.snap = 1; tell("João|Father?"); }, run(k, dt) { drive(13, dt); const end = G(4.6, 2.6), j = clamp(k / .42, 0, 1); if (j < 1) runs(G(1.6, 6.8), end, j, 4.4); else { boy.at = end; boy.v = 0; boy.a = head(end, lies); looks(0, .28); } const e = [boy.at[0], boy.at[1] + 1.12, boy.at[2]]; cam([lies[0] - wx * lerp(1.7, .5, ease(k)), e[1] - .28, lies[2] - wz * lerp(1.7, .5, ease(k))], [e[0], e[1] + .06 * k, e[2]], lerp(40, 21, ease(k))); } },
    /* 12. on his knees beside him, and the camera goes up and away */
    { len: 8.6, go() { fx("mood", "mourn"); fx("calm", .5); truck.visible = false; pai.off = 1; if (!late) { late = M.person("Francisco Ribeiro without hat"); W.scene.add(late); bag.push(late); } boy.snap = 1; boy.at = G(3.72, .66); boy.at[1] += .01; boy.a = head(boy.at, lies); boy.pose = kneel(1); looks(0, 0); tell("João|Father, get up. You have not seen the tree.", "João|Get up. Please."); for (const w of [2500, 5600, 8700]) setTimeout(() => { if (!over) fx("toll"); }, w); }, run(k) { boy.pose = kneel(1); holds(.43, .62); const e = ease(clamp((k - .12) / .88, 0, 1)); cam(mix(P(6.3, .95, 3.3), P(10.8, 6.2, 8.4), e), mix(P(3.2, .55, .2), P(1.2, .2, -1), e), lerp(40, 44, e)); } },
    /* 13. what he will not forget */
    { len: 6, go() { hush(); fx("calm", .25); s = s1 - 34; truck.visible = true; boy.snap = 1; boy.pose = kneel(0); boy.a = head(boy.at, P(20, 0, .5)); looks(0, .06); tell("João|It did not brake. It did not even stop.", "João|Cuervo Negro."); }, run(k, dt) { drive(8, dt); holds(.37, .74); late.visible = k >= .42; if (k < .42) { const a = P(-1.4, 0, 3.2); cam([a[0], y0 + .95, a[2]], [truck.position.x, truck.position.y + 1.6, truck.position.z], lerp(21, 17, k / .42)); } else { const e = [boy.at[0], boy.at[1] + .92, boy.at[2]], r = lerp(2.3, 1.35, ease((k - .42) / .58)); cam([e[0] + ux * r * .95 + wx * r * .3, e[1] - .02, e[2] + uz * r * .95 + wz * r * .3], [e[0], e[1] - .06, e[2]], 34); } } }
  ];
  /* he lies on his side of the road as if asleep, turned away */
  function rest() { if (!late) return; const u = late.userData; u.nap = 1; u.say = 0; u.sad = 0; late.position.set(...lies); late.position.y -= .045; late.rotation.y = head([0, 0, 0], [ux, 0, uz]) + 3.25; const p = M.doze(late, 0, 2); p[13] = .52; p[14] = .1; p[15] = -.12; p[10] = -.3; p[11] = .12; p[12] = .3; p[3] = -1.54; p[6] = -.06; p[8] = -.3; p[9] = .42; for (const i of [16, 20]) { p[i] = i === 16 ? -.16 : .2; p[i + 1] = .09; p[i + 2] = i === 16 ? .86 : .8; p[i + 3] = -1.2; } M.pose(late, p, 1); }

  Object.assign(W.look, { x: f[0], z: f[1] }); Object.assign(W.to, { x: f[0], z: f[1] }); W.dirty = true; hat.visible = false; hat.userData.down = 0; pai.off = 0;
  const lift = e => { e.preventDefault(); finish(); }, skip = document.createElement("button"); skip.className = "btn quiet"; skip.id = "skipfilm"; const word = () => { skip.innerHTML = `<kbd>${by.pad ? pad.label("b") : "Q"}</kbd>Skip`; }; word(); addEventListener("byinput", word); skip.onclick = lift; const key = e => { if (/^(q|enter)$/i.test(e.key) && !e.repeat) lift(e); }; addEventListener("keydown", key); $("tale").after(skip);
  function finish() { if (over) return; over = true; skip.remove(); removeEventListener("keydown", key); hush(); shake = 0; fx("lorry", 0); fx("calm", .4); fx("mood", "mourn"); W.size(); c.end(); }
  return {
    get shot() { return n; }, SHOTS,
    step(dt) {
      if (over) return; for (const o of W.cars) if (Math.hypot(o.position.x - f[0], o.position.z - f[1]) < 130) o.visible = false;
      if (n < 0 || t >= SHOTS[n].len) { t = 0; if (++n >= SHOTS.length) { n--; return finish(); } SHOTS[n].go && SHOTS[n].go(); }
      t += dt; SHOTS[n].run(clamp(t / SHOTS[n].len, 0, 1), dt); truckAt(dt); { const near = truck.visible ? clamp(1.5 - Math.abs(s - s1) / 60, .5, 1.5) : 1; lamps.children.forEach(q => q.scale.setScalar(1.5 * near)); lamps.visible = s > s1 - 5; } boyAt(dt, 1 - Math.exp(-dt * 11)); rest();
    },
    clear() { for (const o of bag) W.scene.remove(o); truck.remove(lamps); skip.remove(); removeEventListener("keydown", key); over = true; fx("lorry", 0); fx("calm", 1); fx("mood", ""); looks(0, 0); W.size(); }
  };
}
