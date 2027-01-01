/* Olival: the story. João Ribeiro is a boy, and his father Francisco teaches him the whole line of the farm in about five
   minutes: pick, carry, drive, press, sell, hire, plant. Then a truck of a Spanish oil company kills the father, and the
   real game begins ten years later. The childhood is a small farm of its own in the same simulation; STEPS is the list. */
import * as T from "./three.full.js?v=471";
import { by } from "./input.js?v=471";
import { pad } from "./pad.js?v=471";
import * as D from "./models.js?v=471"; import { whole } from "./things.js?v=471";
import * as M from "./people.js?v=471";
import { lastMorning } from "./film.js?v=471";
import { saga } from "./saga.js?v=471";
import { slotNow, holdOf } from "./land.js?v=471";
import { begin, perTime, RIVAL as BAR } from "./clicker.js?v=471";
import { Sim, DAY } from "./sim.js?v=471";
import { PLACE, SLOTS, slot, road, along, foot as ground } from "./map.js?v=471";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no room */ } };
export const RIVAL = "Cuervo Negro";

/* ---- two farms side by side: "free" is the farm without a story, "story" is this one. Each has a save of its own ---- */
export { slotNow, holdOf };
export const swapTo = k => put("olival:slot", k);

/* the farm as it is when the story begins */
const TREE = 10, SECOND = SLOTS / 2 + 10 /* two trees from the start, the place in front of them stays free for the one João plants (Samuel, 31 December 2026) */, BOY = { kid: 1, hat: 1, shirt: 3, cut: 0, pant: 1, hair: 1 }, at = (day, h) => (day * 24 + h - 6) / 24 * DAY;
export function childhood(S) {
  const s = S.s; s.workers = s.workers.filter(w => w.name === "You"); s.workers[0].age = 12; s.workers[0].about = "João Ribeiro. Helps his father."; s.rides = []; /* no vehicle at the beginning: the donkey comes when João buys it */
  s.story = { on: 1, i: 0 }; s.t = at(0, 8.5); s.money = 0; s.label = false; s.press.miller.oil = 0; s.market.stock = 0; s.look = { ...BOY }; s.trees = {};
  /* the only tree of the farm, planted by the grandfather when Francisco was born */ s.trees[TREE] = { i: TREE, age: 1, kg: 20, r: .97, net: 0 }; s.trees[SECOND] = { i: SECOND, age: 1, kg: 20, r: .97, net: 0 }; s.story.v = 2; const q = slot(TREE); s.me = { x: q.x + 7.5, z: q.z + 1.4, a: -1.5 };
}
/* ten years later: a new farm with the usual beginning, with three trees: the two old ones, and the one from then, which has grown */
function grown(S) {
  const old = S.s.story || {}, hard = S.s.hard, n = new Sim().s, me = n.workers.find(w => w.name === "You"); S.s = n; if (hard) n.hard = 1; Object.assign(me, { age: 22, about: "João Ribeiro. Learned everything on this farm from his father." }); n.story = { on: 0, done: 1, tree: old.tree >= 0 ? old.tree : 11, day0: 0 };
  n.trees[n.story.tree] = { i: n.story.tree, age: 1, kg: 30, r: .85, net: 0 }; n.trees[SECOND] = { i: SECOND, age: 1, kg: 30, r: .85, net: 0 }; for (const k of ["beat", "up", "mill", "pressed", "stall", "sell"]) n.done[k] = 1; const q = slot(n.story.tree); n.me = { x: q.x + 2.6, z: q.z + 2.2, a: -2.3 }; begin(S, true); n.t = at(0, 9.5); S.refresh(); S.talking = 0;
}

/* ---- things ---- */
function cartModel() {
  const g = new T.Group(), p = new D.Pile(), W = "#a5753f", K = "#7a5634"; p.box(1.36, .08, 1.9, W, 0, .78, 0).box(.07, .42, 1.9, W, -.67, 1, 0).box(.07, .42, 1.9, W, .67, 1, 0).box(1.36, .42, .07, W, 0, 1, -.94).box(1.36, .3, .07, W, 0, .94, .94).box(1.5, .08, .34, K, 0, 1.24, .74).box(1.62, .1, .1, K, 0, .62, 0);
  for (const s of [-1, 1]) p.box(.08, .08, 2.3, K, s * .5, .78, 1.9); g.add(D.mesh(p, .03)); const wheels = [-1, 1].map(s => { const w = new T.Group(), q = new D.Pile(); q.cyl(.12, .12, .2, 8, K, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; q.box(.09, .1, .28, K, 0, Math.cos(a) * .56, Math.sin(a) * .56, 0, a); } for (let i = 0; i < 4; i++) q.box(.06, 1.08, .07, W, 0, 0, 0, 0, i * .7854); w.add(D.mesh(q, .02)); w.position.set(s * .82, .6, 0); g.add(w); return w; });
  const heap = new T.Group(); heap.add(D.bed(1.26, 1.8, .09), D.mesh(new D.Pile().box(1.27, .06, 1.82, "#1d1920", 0, -.035, 0), 0, false)); heap.position.y = .86; g.add(heap);
  const b = D.twelve(); b.position.set(0, .82, -.35); g.add(b); g.userData = { wheels, heap, b }; return g;
}
/* the truck of the company, with a black raven on its sides */
function side(w, h) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext("2d"), H = c.height; x.fillStyle = "#f2ead6"; x.fillRect(0, 0, 1024, H); x.fillStyle = "#aa151b"; x.fillRect(0, H * .84, 1024, H * .16); x.fillStyle = "#f1bf00"; x.fillRect(0, H * .89, 1024, H * .06);
  x.save(); x.translate(w > 3 ? 190 : 512, H * (w > 3 ? .43 : .32)); x.scale(H / 420 * (w > 3 ? 1 : .55), H / 420 * (w > 3 ? 1 : .55)); x.fillStyle = "#17151a"; x.beginPath(); x.moveTo(150, -62); x.lineTo(92, -84); x.quadraticCurveTo(60, -122, 18, -96); x.quadraticCurveTo(-20, -70, -60, -10); x.lineTo(-165, 92); x.lineTo(-96, 74); x.lineTo(-84, 112); x.lineTo(-34, 70); x.quadraticCurveTo(66, 62, 84, -40); x.closePath(); x.fill(); x.fillRect(-14, 58, 9, 60); x.fillRect(16, 54, 9, 64); x.fillStyle = "#f1bf00"; x.beginPath(); x.arc(66, -82, 7, 0, 7); x.fill(); x.restore();
  x.fillStyle = "#17151a"; x.textBaseline = "middle"; if (w > 3) { x.textAlign = "left"; x.font = `700 ${H * .15}px Georgia, serif`; x.fillText("ACEITES", 385, H * .22); x.font = `700 ${H * .24}px Georgia, serif`; x.fillText("CUERVO", 385, H * .42); x.fillText("NEGRO", 385, H * .65); } else { x.textAlign = "center"; x.font = `700 ${H * .13}px Georgia, serif`; x.fillText("CUERVO", 512, H * .58); x.fillText("NEGRO", 512, H * .73); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }));
}
function ravenTruck() {
  const g = new T.Group(), v = whole("raven"); g.add(v);
  for (const s of [-1, 1]) { const m = side(4.3, 2.3); m.position.set(s * 1.17, 2.42, -1.25); m.rotation.y = s * Math.PI / 2; g.add(m); } const b = side(2.1, 2.3); b.position.set(0, 2.42, -3.56); b.rotation.y = Math.PI; g.add(b); g.userData.wheels = v.userData.wheels; return g;
}

/* ---- the story itself ---- */
export function tale(c) {
  const { S, W, $, play, walk, join } = c, V3 = (a, b, d) => new T.Vector3(a, b, d);
  const G = { scene: 0 }, lines = []; let said = 0, stepAt = -1, near0 = 0, told = {}, cart = null, dir = null, truck = null, hat = null, clock = 0, cut = null, late = 0;
  const st = () => S.s.story, donkey = () => S.s.rides.find(r => r.cart), beast = () => { const r = donkey(); return r && W.rides.get(r.id); };
  const pai = { id: "pai", room: "tale", name: "Francisco Ribeiro", sub: "Your father", x: 0, z: 0, a: 0, how: "stand", open: 0 };

  /* what somebody says, as a line at the bottom of the picture */
  function tell(...l) { for (const q of l) lines.push(q); }
  const once = (k, ...l) => { if (!told[k]) { told[k] = 1; tell(...l); } };
  /* the grandmother has had her place on the square for ever */
  const avo = { id: "avo", room: "tale", name: "Avó Maria", sub: "Your grandmother", x: PLACE.market[0] - 6.5, z: PLACE.market[1] - 1.5, a: 0, open: 1, say: null, hello: () => avo.say ? avo.say[0] : "Go on, child.", options: t => avo.say ? avo.say[1](t) : [["Yes, Avó.", () => walk.bye()]] };
  const quiet = () => { said = 0; $("tale").hidden = true; wait.hidden = true; document.body.classList.remove("telling", "listening"); pai.says = 0; G.says = ""; for (const q of W.units ? W.units.list : []) if (q.man) q.man.userData.say = 0; }, hush = () => { lines.length = 0; quiet(); };
  /* A line waits until you have read it: a tap anywhere, E, space or A goes on, and until then nothing else can be pressed (Samuel, 29 December 2026: the father's message "you can just overlook... the order in which things appear needs to be revised"). Only the film goes by itself */
  const wait = document.createElement("button"), listening = () => !cut && (lines.length > 0 || said > 0); wait.id = "talewait"; wait.hidden = true; wait.setAttribute("aria-label", "Go on"); document.getElementById("game").append(wait); let since = 0, held = true;
  const onward = () => { if (cut) return; if (said > 0) { if (performance.now() - since > 350) quiet(); } else if (act && act.t > .7) act.skip = 1; };
  /* on touch the browser forgets the click when the finger slides a little or stays for a second, so the finger that lifts counts */ let lifted = 0; const press = (e, f) => { e.stopPropagation(); if (e.type === "pointerup") { if (e.button) return; lifted = performance.now(); } else if (performance.now() - lifted < 700) return; f(); }; wait.onpointerup = wait.onclick = e => press(e, onward);
  addEventListener("keydown", e => { if (wait.hidden || !/^(e|enter| |f)$/i.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) onward(); }, true);
  function speak(dt) {
    const e = $("tale"); if (said > 0 && cut && (said -= dt) <= 0) quiet(); if (!wait.hidden) { const a = [...(navigator.getGamepads ? navigator.getGamepads() : [])].some(g => g && g.buttons[0] && g.buttons[0].pressed); if (a && !held) onward(); held = a; /* his lips rest after a while */ if (performance.now() - since > 5000) pai.says = 0; }
    if (said > 0 || !lines.length || walk.talk || !$("scene").hidden || !cut && join()) { if (walk.talk && !e.hidden) hush(); return; }
    const q = lines.shift(), [who, txt] = q.includes("|") ? q.split("|") : ["Father", q]; e.innerHTML = "<b></b><span></span>"; e.firstChild.textContent = who; e.lastChild.textContent = txt; e.hidden = false; document.body.classList.add("telling"); said = clamp(txt.length * .058, 2, 6); if (!cut) { since = performance.now(); held = true; wait.hidden = false; document.body.classList.add("listening"); toward(who); e.insertAdjacentHTML("beforeend", `<i>${by.pad ? "A" : by.touch ? "Tap" : "Click"} to go on ›</i>`); } pai.says = who === "Father" ? 1 : 0; G.says = who; { const f = unit(UNIT_OF[who]); if (f && f.man) f.man.userData.say = 1; } if (!cut && !(window.OlvSound && window.OlvSound.voice)) play("note"); c.fx("voice", who, txt, who === "João" ? { kid: G.on, fem: false } : /^(Avó|Aurora|Rosa|Luc|Francisca)/.test(who) ? { fem: true } : {});
  }

  /* ---- the camera goes to whoever speaks, and shows what you bought (Samuel, 31 December 2026: "every time someone speaks... the camera should zoom into that person actually appearing in the map", "make all these events more like cutscenes") ----
     toward(who): a close picture of that person for as long as the words are there. play_(shots): a little film; a shot has its length `len` or an end `till`, `go` at its start and `run(k, dt, t)` in every picture. A tap goes on to the next one */
  const UNIT_OF = { "Zé": "picker", Aurora: "mortar", Quim: "bike", Estrela: "donkey" }, unit = id => id && W.units && W.units.list.find(q => q.id === id), tall = () => W.h > W.w * 1.05; let act = null, shown_ = false, veil = 0, mind = 0, side_ = null, boy = null, home = "tree";
  const people = who => { const m = more && more.cast[who]; if (m) return m; if (who === "Father") return pai.how === "bed" ? { bed: 1 } : { x: pai.x, z: pai.z, y: pai.y, a: pai.a, h: 1.62 }; if (who === "João") return boy && { ...boy, h: G.on ? 1.62 * .76 : 1.62 }; if (who === "Avó Maria") return { x: avo.x, z: avo.z, a: avo.a, h: 1.5 }; const q = unit(UNIT_OF[who]); if (!q) return null; if (q.man) { const m = q.man; return { x: m.position.x, y: m.position.y, z: m.position.z, a: m.rotation.y, h: 1.58 }; } return { x: q.x, y: q.y, z: q.z, a: q.a, h: q.id === "donkey" ? 1.35 : 1.6, off: q.id === "donkey" ? .95 : 0, r: q.id === "donkey" ? 2.7 : 2.5 }; };
  /* the chapters after the childhood, and the visit of Don Ramón */ let back = null;
  const more = saga({ S, W, tell, play_, page, aim, tall, clear: () => clear(), fx: c.fx, truck: ravenTruck, first: TREE, tree: () => st().tree, says: () => G.says, save: () => c.save(), boy: q => { boy = q; }, boyOut: () => { if (boy) boy.out = 1; }, boyTurns: p => { if (boy) boy.a = Math.atan2(p[0] - boy.x, p[1] - boy.z); }, /* where the player was looking */ keep: () => { const t = W.to; back = { x: t.x, z: t.z, d: t.d, pitch: t.pitch, lift: t.lift }; } });
  /* the picture itself: from and at are [x, y, z]. A long way off it jumps there, else it flies */
  function aim(from, at, fov = 42, room) {
    from = [from[0], room ? from[1] : Math.max(ground(from[0], from[2]) + .3, from[1]), from[2]]; /* a bank between the camera and what it looks at hides the legs: over it */ if (!room) { let y = from[1]; for (let t = .15; t < .92; t += .12) y = Math.max(y, (ground(from[0] + (at[0] - from[0]) * t, from[2] + (at[2] - from[2]) * t) + .35 - .3 * t - (at[1] - .5) * t) / (1 - t)); from[1] = Math.min(y, from[1] + 5); } let q = W.shot; const e = W.cam.position, far = Math.hypot(from[0] - e.x, from[2] - e.z) > 45;
    if (!q || !q.tale) { q = W.shot = { tale: 1, p: e.clone(), l: e.clone().add(new T.Vector3(0, 0, -12).applyQuaternion(W.cam.quaternion)), lens: C => { const f = q.fov; if (Math.abs(C.fov - f) > .05) { C.fov += (f - C.fov) * .16; C.updateProjectionMatrix(); } } }; shown_ = true; }
    if (far || q.room !== room || q.cut) { q.p.set(...from); q.l.set(...at); q.cut = 0; W.cam.fov = tall() ? Math.min(75, fov * 1.25) : fov; W.cam.updateProjectionMatrix(); W.dirty = true; M.fine(W.scene, from, W.cam.fov); } q.room = room; q.from = from; q.at = at; q.fov = tall() ? Math.min(75, fov * 1.25) : fov; if (!room) { Object.assign(W.look, { x: at[0], z: at[2] }); Object.assign(W.to, { x: at[0], z: at[2] }); }
  }
  const cutTo = () => { if (W.shot && W.shot.tale) W.shot.cut = 1; };
  function closeUp(who) {
    const p = people(who); if (!p) return false; if (p.bed) { const h = W.rooms.house, [x, z] = h.world(1.95, -.55), [bx, bz] = h.world(2.7, -2.15); aim([x, h.y + 1.7, z], [bx, h.y + (tall() ? .95 : 1.1), bz], 40, "house"); return true; }
    const y = p.y === undefined ? ground(p.x, p.z) : p.y, x = p.x + Math.sin(p.a) * (p.off || 0), z = p.z + Math.cos(p.a) * (p.off || 0), r = p.r || 1.9, eye = y + p.h;
    if (!side_ || side_.who !== who) { let best = 1e9, s = .5; for (const k of [.5, -.5, .85, -.85, 1.2, -1.2]) { const cx = x + Math.sin(p.a + k) * r, cz = z + Math.cos(p.a + k) * r; let bad = Math.abs(k) * .5 + (who === "Aurora" && k < 0 ? .6 : 0) /* there her arm is before her face */ + Math.max(0, ground(cx, cz) + .3 - eye) * 4; for (const i in S.s.trees) { const t = slot(+i); if (S.s.trees[i].age > .3) bad += Math.max(0, 3 - Math.hypot(t.x - cx, t.z - cz)); } if (bad < best) { best = bad; s = k; } } side_ = { who, s }; }
    const a = p.a + side_.s; aim([x + Math.sin(a) * r, eye + .02, z + Math.cos(a) * r], [x, eye - (tall() ? .2 : .14), z], 38); return true;
  }
  function toward(who) { mind = 0; side_ = null; if (act && act.l[act.i] && act.l[act.i].run && !act.l[act.i].close) return; closeUp(who); }
  /* back to the view from above, on the place the page is about */
  function release() { veil = 0; side_ = null; if (!shown_) return; shown_ = false; if (W.shot && W.shot.tale) { const near = !W.shot.room; W.shot = null; if (G.on) c.lookAt(home); else if (back) Object.assign(W.to, back); else c.home(); { const n = now(); if (n && n.tree !== undefined) { /* the tree you are to tap, close by */ const t = slot(n.tree); W.fly(t.x + 1, t.z, tall() ? 24 : 19, 0); W.to.lift = 2; W.to.pitch = .38; } } const e = W.cam.position, t = W.to; if (near && Math.hypot(e.x - t.x, e.z - t.z) < 70) { Object.assign(W.look, { d: t.d, pitch: t.pitch, x: t.x, z: t.z, lift: t.lift }); W.look.y0 = undefined; W.ease(1.3); } else { Object.assign(W.look, { d: t.d, pitch: t.pitch, x: t.x, z: t.z, lift: t.lift }); W.look.y0 = undefined; } W.dirty = true; } W.size(); }
  function play_(l, end) { act = { l, i: -1, t: 0, end, skip: 0 }; c.cell.lesson("", null); }
  function acting(dt) {
    if (!act) return; const A = act, q = A.l[A.i]; if (q && A.i >= 0) { A.t += dt; if (q.run) q.run(Math.min(1, A.t / (q.len || 8)), dt, A.t); if (act !== A) return; const over = q.till ? A.t > .3 && q.till(A.t) || A.t > (q.max || 14) : A.t >= (q.len || 0); if ((!over && !A.skip) || lines.length || said > 0) { if (A.skip && !(lines.length || said > 0)) A.skip = 0; else return; } }
    A.skip = 0; A.i++; A.t = 0; const n = A.l[A.i]; if (!n) { act = null; A.end && A.end(); return; } side_ = null; if (n.cut !== false) cutTo(); n.go && n.go(); if (n.run) n.run(0, 0, 0);
  }
  /* beside something that moves: s to its side, f in front, h above it */
  const beside = (q, s, f, h, up = 1, fov = 44) => { const a = q.a, S_ = Math.sin(a), C_ = Math.cos(a), w = W.shot; if (tall()) { s *= 1.35; f *= 1.1; } /* the camera moves with it, only the rest is smooth */ if (w && w.tale && w.sub && w.sub.q === q && Math.hypot(q.x - w.sub.x, q.z - w.sub.z) < 2) for (const v of [w.p, w.l]) { v.x += q.x - w.sub.x; v.y += q.y - w.sub.y; v.z += q.z - w.sub.z; } aim([q.x + S_ * f + C_ * s, q.y + h, q.z + C_ * f - S_ * s], [q.x, q.y + up, q.z], tall() ? fov * 1.15 : fov); W.shot.sub = { q, x: q.x, y: q.y, z: q.z }; };
  /* two places side by side, whatever shape the screen has: seen from the side of `to`, from as far as it takes */
  const pair = (a, b, to, up = 1.1, rise = 1, fov = 44) => { const k = tall() ? .95 : .25 /* on an upright phone from beside b, so that a stands behind it and both are big */; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if (nx * (to[0] - x) + nz * (to[1] - z) < 0) { nx = -nx; nz = -nz; } nx = nx * Math.cos(k) + (b[0] - a[0]) / l * Math.sin(k); nz = nz * Math.cos(k) + (b[1] - a[1]) / l * Math.sin(k); const v = (tall() ? Math.min(75, fov * 1.25) : fov) * Math.PI / 360, d = Math.max(5, (l / 2 * Math.cos(k) + 1) / (Math.tan(v) * W.w / W.h) + l / 2 * Math.sin(k)), y = Math.max(ground(...a), ground(...b)); aim([x + nx * d, y + up + rise + d * .06, z + nz * d], [x, y + up, z], fov); };
  /* João, while you look on from above */
  function boyStep(dt) { const o = walk.body; if (!boy || !o || join() || cut || walk.talk) return; if (G.scene === 2) return; const u = o.userData, y = ground(boy.x, boy.z); o.visible = !boy.out; boy.out = 0; boy.turn = boy.turn === undefined ? boy.a : boy.turn + angle(boy.a - boy.turn) * Math.min(1, dt * 8); o.position.set(boy.x, y, boy.z); o.rotation.y = boy.turn; W.prop(o, ""); u.say = G.says === "João" ? 1 : 0; const p = boy.pose ? boy.pose(o, W.t) : u.say ? M.talk(o, W.t) : M.stand(W.t, o, 0); M.pose(o, p, 1 - Math.exp(-dt * 10)); }
  /* "tap here" on the tree */
  const here = document.createElement("div"); here.id = "taphere"; here.hidden = true; here.innerHTML = "<i></i><b></b>"; document.getElementById("game").append(here);
  function pointer() { const q = now(), on = !!(q && q.tree !== undefined && !act && !listening() && !join() && !G.scene && !cut && !(G.wait > 0) && !W.shot && $("scene").hidden && !S.s.mine.beat); let p = null; if (on) { const t = slot(q.tree); p = W.screen(t.x, ground(t.x, t.z) + 2.4, t.z); } if (here.hidden === !!p) here.hidden = !p; if (p) { here.style.transform = `translate(${Math.round(clamp(p[0], 60, W.w - 60))}px,${Math.round(clamp(p[1], 80, W.h - 90))}px)`; const w = `${by.pad ? "Press " + pad.label("x") : by.touch ? "Tap" : "Click"} here to harvest`; if (here.lastChild.textContent !== w) here.lastChild.textContent = w; } }

  /* a dark page with words and buttons */
  function page(title, text, btns) {
    const e = $("scene"); hush(); act = null; stepAt = -1; /* the last picture stays while the page darkens: no buttons, no flight in between */ if (shown_ && !(veil > 0)) veil = .7; else if (!shown_) release(); $("news").innerHTML = ""; G.scene = 1; walk.free(); walk.clear(); if (walk.talk) walk.bye(true); e.innerHTML = `<div><h2></h2>${text.map(() => "<p></p>").join("")}<nav>${btns.map((_, i) => `<button class="btn ${i ? "quiet" : ""}"></button>`).join("")}</nav></div>`; e.querySelector("h2").textContent = title; e.querySelectorAll("p").forEach((p, i) => { p.textContent = text[i]; });
    let all = null; e.querySelectorAll("button").forEach((b, i) => { b.textContent = btns[i][0]; if (i < 2) { const q = document.createElement("kbd"); q.className = "nk"; q.dataset.i = i; q.textContent = by.pad ? i ? "" : pad.label("a") : i ? "F" : "E"; q.hidden = !q.textContent; b.prepend(q); } let gone = 0; const go = () => { if (gone) return; gone = 1; setTimeout(() => { gone = 0; }, 600); play("up"); btns[i][1](); }; b.onpointerup = b.onclick = ev => { if (performance.now() - opened < 400) return; press(ev, go); }; if (btns.length === 1) all = go; }); /* one button: a tap anywhere on the page will do */ e.onpointerup = ev => { if (all && performance.now() - opened > 700) press(ev, all); }; const opened = performance.now(); e.hidden = false; requestAnimationFrame(() => e.classList.add("on"));
  }
  addEventListener("keydown", e => { if (!G.scene || $("scene").hidden || e.repeat || e.target.tagName === "BUTTON") return; const b = $("scene").querySelectorAll("button")[/^(e|enter|1)$/i.test(e.key) ? 0 : /^[f2]$/i.test(e.key) ? 1 : 9]; if (b) { e.preventDefault(); e.stopImmediatePropagation(); /* the same E must not start a harvest behind the page */ b.click(); } });
  addEventListener("byinput", () => { for (const q of $("scene").querySelectorAll(".nk")) { const i = +q.dataset.i; q.textContent = by.pad ? i ? "" : pad.label("a") : i ? "F" : "E"; q.hidden = !q.textContent; } });
  const clear = () => { if (veil > 0) release(); const e = $("scene"); e.classList.remove("on"); G.scene = 0; setTimeout(() => { if (!G.scene) e.hidden = true; }, 700); };

  /* ---- where the father is ---- */
  const put = (x, z, a, how = "stand", y) => { const jump = Math.hypot(pai.x - x, pai.z - z) > 30; Object.assign(pai, { x, z, how, y }); if (a !== undefined) pai.a = a; if (jump) pai.new = 1; }, facing = () => Math.atan2(walk.me.x - pai.x, walk.me.z - pai.z);
  /* he walks to a place, along the terrace and round the tree */
  function goTo(x, z, dt, v = 2.6) { const dx = x - pai.x, dz = z - pai.z, l = Math.hypot(dx, dz); if (l < .12) { pai.how = "stand"; pai.a = facing(); return true; } const m = Math.min(1, v * dt / l); pai.x += dx * m; pai.z += dz * m; pai.y = undefined; pai.a = Math.atan2(dx, dz); pai.how = "walk"; pai.v = v; return false; }
  /* in bed he has no hat: it hangs on the bedpost */
  let ill = null; const well = () => { if (ill) for (const q of ill) q.visible = false; };
  function sick(o, t, E, tk, y) {
    if (!ill) { ill = [M.person("Francisco Ribeiro in bed"), M.strawHat()]; for (const q of ill) W.scene.add(q); } const h = W.rooms.house, [q, hat] = ill, u = q.userData, [hx, hz] = h.world(3.38, -2.6); q.visible = hat.visible = true; o.visible = false; o.position.set(pai.x, y, pai.z); o.userData.face = 1.42;
    hat.position.set(hx, h.y + 1.06, hz); hat.rotation.set(.32, .5, .12); u.say = o.userData.say; u.nap = o.userData.nap; const [bx, bz] = h.world(2.7, -1.8); q.position.set(bx, y, bz); q.rotation.y = pai.a; M.pose(q, M.abed(q, t, u.say), E);
    /* while you talk you see him with João's eyes */ if (S.talking === "pai" && walk.talk) { const me = walk.me, [fx, fz] = h.world(2.7, -2.2), dx = me.x - fx, dz = me.z - fz, l = Math.hypot(dx, dz) || 1, d = clamp(l - .4, 1.2, 1.9), low = W.h > W.w; if (!W.shot) { W.ease(.8); W.shot = { room: "house", bed: 1, p: new T.Vector3(fx + dx / l * d, h.y + 1.62, fz + dz / l * d), l: new T.Vector3(fx, h.y + 1, fz) }; } W.shot.from = [fx + dx / l * d, h.y + 1.62, fz + dz / l * d]; W.shot.at = [fx, h.y + (low ? 1.0 : 1.22), fz]; u.bones[2].updateWorldMatrix(true, false); const b = u.bones[2].matrixWorld.elements; W.shot.face = [b[12], b[13] + .12, b[14]]; } else if (W.shot && W.shot.bed) { W.shot = null; W.ease(.7); }
  }
  pai.play = (o, dt, E) => { if (pai.how !== "bed") { well(); o.userData.face = 0; if (W.shot && W.shot.bed) W.shot = null; }
    const t = W.t, u = o.userData, tk = S.talking === "pai", h = W.rooms.house; u.say = pai.says || (tk && performance.now() < S.saying) ? 1 : 0; u.nap = pai.pose ? 0 : pai.how === "bed" && !tk && !pai.says && walk.me.room !== "house"; W.prop(o, ""); let p, y = pai.y === undefined ? ground(pai.x, pai.z) : pai.y, a = pai.a;
    if (pai.pose) p = pai.pose(o, t, dt); else if (pai.how === "bed") return sick(o, t, E, tk || pai.says, y); else if (pai.how === "sit") p = M.sit(o, t, .4); else if (pai.how === "walk") { u.step += M.paces(pai.v) * dt; p = M.walk(o, pai.v); } else { if (tk) a = pai.look === undefined ? a : pai.look; p = pai.how === "wave" ? M.sell(o, 1.2 + (t % 1.6)) : tk || pai.says ? M.talk(o, t) : M.stand(t, o); }
    if (o.userData.first === undefined || pai.new) { o.userData.first = 0; pai.new = 0; o.rotation.y = a; } o.position.set(pai.x, y, pai.z); o.rotation.y += angle(a - o.rotation.y) * (pai.how === "sit" || pai.how === "bed" ? 1 : E); M.pose(o, p, E); o.visible = !pai.off;
  };
  pai.hello = () => pai.say ? pai.say[0] : "Go on, João."; pai.options = t => pai.say ? pai.say[1](t) : [["Yes, father.", () => walk.bye()]];

  /* ---- the steps: text of the mission, where it is, when it is done, and what happens on the way ---- */
  const bedside = () => { const h = W.rooms.house, [x, z] = h.world(2.7, -1.32); put(x, z, 0, "bed", h.y + .05); h.cover.visible = true; };
  /* the camera goes along: to a tree, or to the road before the house */
  const seeTree = i => { const q = slot(i); c.lookAt("tree", i); return q; }, bought = (l, done) => (id, all) => { told["b" + id] = 1; if (all) setTimeout(done, 900); };
  const lesson = (title, l) => { G.done = 0; c.cell.lesson(title, l, bought(l, () => { G.done = 1; c.cell.lesson("", null); })); }, purse = x => { if (S.s.money < x) S.s.money = x; };
  const byTree = i => { const q = slot(i); return [q.x + 3.4, q.z + 1.9]; };
  /* all from above: harvest with the father, a year later harvest alone, buy the first help on the phone, buy the rest of the line, plant the own tree */
  const wide = (i, k = 0) => { const q = slot(i), y = ground(q.x, q.z), t = tall(); aim([q.x + 5 - (t ? 1.5 : 2) * k, y + 3.2 + k, q.z + (t ? 14.5 : 9.5) + 2 * k], [q.x + (t ? 2.1 : .8), y + 1.9, q.z], 46); };
  const atTree = () => { const q = slot(TREE); boy = { x: q.x + 4.6, z: q.z + 3.2, a: 0 }; boy.a = Math.atan2(q.x + 3.4 - boy.x, q.z + 1.9 - boy.z); return q; };
  const buy = (title, l) => { home = l[0].at === undefined ? ({ picker: 0, donkey: 1, mortar: 2, bike: 3, door: 4 })[l[0].id] : l[0].at; lesson(title, l); }, U = () => W.units, fresh = id => { U().sync(); const q = unit(id); if (q) q.new = 0; return q; };
  /* Zé comes along the terrace, says his line, picks the second tree and takes the buckets to its edge */
  function seeZe() {
    const q = fresh("picker"), m = slot(SECOND), f = slot(freeAt()); if (!q || !q.man) return next(); const start = () => { q.path = null; q.full = 0; q.k = m.k; q.x = f.x + .6; q.z = f.z + 1.6; q.a = q.face = .5; q.chat = 1; q.tree = SECOND; q.to = [q.x, q.z]; }; start(); boy = { x: q.x + .9, z: q.z + 1.9, a: 0 }; boy.a = Math.atan2(q.x - boy.x, q.z - boy.z);
    let since_ = 0; const work = () => { q.chat = 0; q.tree = SECOND; q.k = m.k; q.to = [m.x + 2.1, m.z + .7]; q.face = Math.atan2(m.x - q.to[0], m.z - q.to[1]); q.left = 60; };
    play_([{ go() { tell("Zé|Good morning, little boss! For a barrel of red I would pick the whole valley.", "Zé|You did that one already? Then I take the second tree."); } },
      { cut: false, till: () => !(q.path && q.path.length), max: 9, go() { work(); q.path = [...U().walk(m.k, q.x, m.x + 3).slice(1), q.to]; boy = null; walk.body.visible = false; }, run() { const y = ground(m.x, m.z), w = W.shot; if (w.sub) for (const v of [w.p, w.l]) v.x += q.x - w.sub.x; aim([q.x + 1.2, y + 2, m.z + (tall() ? 9.5 : 7)], [q.x - (tall() ? .1 : .9), y + 1.1, q.z], 42); W.shot.sub = { x: q.x }; } },
      /* he opens his net by the four corners and hits the tree, at the same speed as you */ { till: () => { const c = U().nets && U().nets.get(SECOND); return c && c.on >= 1 && W.t - (since_ = since_ || W.t) > 6.5; }, max: 17, go() { if (q.path) { q.path = null; [q.x, q.z] = q.to; } }, run(k, dt, t) { const y = ground(m.x, m.z), f = Math.min(1, t / 14); aim([m.x + 6 - 2 * f, y + 2.5, m.z + (tall() ? 11.5 : 8)], [m.x + (tall() ? 1.3 : .9), y + 1.5, m.z], 46); } },
      /* a little later the tree is empty: he folds the net and fills the buckets */ { till: () => q.full, max: 22, go() { const t = S.s.trees[SECOND]; t.kg = Math.min(t.kg, S.full * .06); const k = U().crew && U().crew(SECOND); if (k) k.later(t.kg); W.dirty = true; }, run(k, dt, t) { const y = ground(m.x, m.z), f = Math.min(1, t / 14); aim([m.x + 2 + 2.4 * f, y + 3.2 - .6 * f, m.z + (tall() ? 10.5 : 8.5)], [m.x + (tall() ? 1.1 : .7), y + 1, m.z + .6], 46); } },
      { till: () => !q.full, max: 16, go() { const e = U().spot(q.k, 0), t = S.s.trees[SECOND], c = U().nets && U().nets.get(SECOND); t.kg = Math.min(t.kg, S.full * .03); if (c) c.gone = c.gone || .001; U().away_(q); q.x = e[0] - 7; const w = U().lane(q.k, q.x); q.z = w[1]; q.path = [...U().walk(q.k, q.x, -11.9), [e[0] + .9, e[1]]]; }, run(k, dt, t) { const e = U().spot(q.k, 0), y = ground(e[0], e[1]); aim([e[0] + 4.4, y + 1.9, e[1] + 4.2], [Math.min(q.x, e[0]) * .6 + e[0] * .4, y + .9, (q.z + e[1]) / 2], 44); } },
      { len: 2.6, cut: false, run() { const e = U().spot(q.k, 0), y = ground(e[0], e[1]); aim([e[0] + 1.6, y + 1.2, e[1] + 2.2], [e[0], y + .2, e[1]], 40); } }], next);
  }
  /* Estrela goes to the buckets at the edge of the terrace, takes them, and brings them up to the press */
  function seeDonkey() {
    const q = fresh("donkey"); if (!q) return next(); const u = U(), w = u.way(1), row = slot(TREE).k, r = u.rows[row]; r.n = Math.max(2, r.n); r.c = 0; q.claim = 0; q.load = 0; const mark = u.mark(row), jump = (m, d) => { q.m = m; q.d = d; q.turn = 0; const p = w.at(m); q.off = 1; q.x = p.x - p.dz * d; q.z = p.z + p.dx * d; q.y = ground(q.x, q.z); q.a = Math.atan2(p.dx * d, p.dz * d); };
    q.row = row; const off = () => { q.do = "wait"; q.wait = 99; jump(mark + 9, -1); }; u.drive(q, 0, () => {}, () => {}); off(); boy = null; walk.body.visible = false;
    play_([{ close: 1, go() { c.fx("bray"); off(); tell("Estrela|Hee-haw!"); }, run() { closeUp("Estrela"); } },
      { cut: false, till: () => q.do === "stand", max: 12, go() { r.c = 0; if (u.claim(q, 2, mark)) { q.goal = u.mark(q.row); q.do = "go"; q.wait = 0; } }, run() { beside(q, 4.6, 2.4, 2, 1.05); } },
      { cut: false, till: () => q.do === "home", max: 8, run() { const e = u.spot(row, 0); pair([q.x, q.z], e, [q.x, q.z + 50], .9, 1.1, 42); } },
      { len: 5, go() { if (q.do !== "home") { if (q.claim) u.take(q); q.do = "home"; } }, run() { beside(q, -4.6, 2.8, 2, 1.05); } },
      { till: () => !q.load && q.do !== "home", max: 14, go() { q.do = "home"; q.load = Math.max(1, q.load || 0); jump(w.b - 9, 1); }, run() { const p = w.at(w.b); aim([p.x + 3.2, ground(p.x, p.z) + 2.4, p.z + 6.4], [q.x, q.y + .9, q.z], 44); } },
      { len: 1, cut: false, run() { const p = w.at(w.b); aim([p.x + 3.2, ground(p.x, p.z) + 2.4, p.z + 6.4], [q.x, q.y + .9, q.z], 44); } }], next);
  }
  function seePress() {
    const q = fresh("mortar"); if (!q) return next(); play_([{ close: 1, go() { tell("Aurora|Are those your olives, João? Give them to me. First I crush them..."); }, run() { closeUp("Aurora"); } },
      { len: 5, cut: false, run(k) { const a = q.a + .5 + k * .7; const r = tall() ? 3.7 : 2.7; aim([q.x + Math.sin(a) * r, q.y + 1.7 - .3 * k, q.z + Math.cos(a) * r], [q.x, q.y + (tall() ? .95 : .75), q.z], 42); } }, { close: 1, go() { tell("Aurora|...and here is your oil. Green as the valley."); }, run() { closeUp("Aurora"); } }], next);
  }
  /* a vehicle to the shops: m along the road, d which way */
  const ride = (q, m, d) => { q.m = m; q.d = d; q.turn = 0; const p = road(m); q.off = 1.5; q.x = p.x - p.dz * 1.5 * d; q.z = p.z + p.dx * 1.5 * d; q.y = ground(q.x, q.z); q.a = Math.atan2(p.dx * d, p.dz * d); };
  function seeBike() {
    const q = fresh("bike"); if (!q) return next(); const u = U(), w = u.way(3), d = Math.sign(w.b - w.a) || 1; u.drive(q, 0, () => {}, () => {}); const off = () => { q.do = "wait"; q.wait = 99; ride(q, w.a + 6 * d, d); }; off();
    play_([{ close: 1, go() { off(); tell("Quim|Bottles in the basket? Then hold on to your hat, down the mountain I go!"); }, run() { closeUp("Quim"); } },
      { cut: false, len: 5, go() { q.wait = 0; q.goal = w.b; q.do = "go"; }, run() { beside(q, 3.4, 2.8, 1.8, 1); } }, { len: 5, go() { ride(q, (w.a + w.b) / 2, d); }, run() { beside(q, -4.5, 5, 2.6, 1); } }], next);
  }
  function seeDoor() {
    const q = fresh("door"), b = unit("bike"); if (!q || q.gone) return next(); const f = (s, z) => [q.x + Math.cos(q.a) * s + Math.sin(q.a) * z, q.z - Math.sin(q.a) * s + Math.cos(q.a) * z], old = [avo.x, avo.z, avo.a], e = f(1.25, .1); avo.x = e[0]; avo.z = e[1]; avo.a = q.a + .5; /* so that you see the bottles beside her */
    play_([{ close: 1, go() { tell("Avó Maria|Oil from the trees of my son! Come in, neighbours, before it is all gone."); }, run() { closeUp("Avó Maria"); } },
      { len: 6, go() { if (b) { const m = along(q.x, q.z), d = Math.sign(m - U().way(3).a) || 1; b.goal = m; b.do = "go"; b.wait = 0; ride(b, m - 13 * d, d); } }, run(k) { const m = road(along(q.x, q.z)), e = f(.6, .4), l = Math.hypot(m.x - e[0], m.z - e[1]) || 1; pair([m.x + (m.x - e[0]) / l * 2.4, m.z + (m.z - e[1]) / l * 2.4] /* Quim keeps to the far side of the road */, e, f(0, 60), 1, 1.2 - .5 * k, 46); } }], () => { [avo.x, avo.z, avo.a] = old; more.visit(next); });
  }
  const STEPS = [
    { id: "pick", tree: TREE, text: "Harvest the olive tree with your father", at: () => null, done: () => S.s.mine.beat && !join(), begin: () => { home = "tree"; const [x, z] = byTree(TREE); atTree(); put(x, z, Math.atan2(boy.x - x, boy.z - z)); seeTree(TREE);
      play_([{ go() { tell("João! Come here, my boy.", "Look, this is our tree. Your grandfather planted it the day I was born. Go and harvest it!"); } }, { cut: false, len: 4.2, go() { const q = slot(TREE); boy.a = Math.atan2(q.x - boy.x, q.z - boy.z); }, run(k) { wide(TREE, k); } }]); },
      run: dt => { const j = join(), q = slot(TREE); if (!j) { pai.a = boy ? Math.atan2(boy.x - pai.x, boy.z - pai.z) : pai.a; return; } goTo(q.x + 5.6, q.z + .6, dt); }, end: () => { const [x, z] = byTree(TREE); atTree(); put(x, z, Math.atan2(boy.x - x, boy.z - z)); tell("Look at that, your first harvest! Your grandfather would be proud.", "And this came today, from Spain. Cuervo Negro, the big oil company, wants to buy our trees. It is their third letter.", "Do you know what I do with it? Tonight it lights the stove. These trees are not for sale."); late = 0; G.wait = 1.2; } },
    /* one year has gone by (Samuel, 27 December 2026): the olives have grown back, the father is ill, you do it alone and need help */
    { id: "alone", tree: TREE, text: "Harvest the first tree on your own", at: () => null, done: () => S.s.mine.beat && !join(), begin: () => { home = "tree"; ripe(); bedside(); S.s.mine.beat = 0; seeTree(TREE); const q = atTree(); boy.a = Math.atan2(q.x - boy.x, q.z - boy.z);
      play_([{ go() { tell("I have to stay in bed, João. You know how it goes: first the net, then the stick.", "Take the first tree. Hold on longer, and you hit harder."); } }, { len: 3.6, run(k) { wide(TREE, k); } }]); }, run: bedside },
    { id: "hire", text: "Hire your first helper on the phone", at: () => null, done: () => G.done, begin: () => { bedside(); atTree(); purse(20); tell("All of it, alone! But the second tree is too much for one boy.", "Take the phone and get help. Zé from the tavern works for wine."); buy("Your first helper", [{ id: "picker", name: "Drunkard", note: "Paid in wine. Picks all day, also when you do not", cost: 15 }]); }, run: bedside, end: () => seeZe() },
    { id: "donkey", text: "Get a donkey for the buckets", at: () => null, done: () => G.done, begin: () => { boy = null; bedside(); purse(20); tell("Zé leaves the buckets at the edge of the terrace, but nobody fetches them.", "Get Estrela, the donkey. She knows the way up to the press."); buy("From the tree to the press", [{ id: "donkey", name: "Estrela the donkey", note: "To the press: carries the olives", cost: 11 }]); }, run: bedside, end: () => seeDonkey() },
    { id: "press", text: "Get a press for the olives", at: () => null, done: () => G.done, begin: () => { bedside(); purse(20); tell("Olives are not oil yet. Aurora still has the stone mortar of her mother."); buy("From the olive to the oil", [{ id: "mortar", name: "Stone mortar", note: "Press: makes oil of the olives", cost: 12 }]); }, run: bedside, end: () => seePress() },
    { id: "bike", text: "Get somebody who takes the oil to the village", at: () => null, done: () => G.done, begin: () => { bedside(); purse(20); tell("Now the bottles must go down to the people. The big shops only take Cuervo Negro, the one with the raven. But Quim has a bicycle, and he is never tired."); buy("From the press to the shops", [{ id: "bike", name: "Quim with the bicycle", note: "To the shops: takes the bottles along", cost: 13 }]); }, run: bedside, end: () => seeBike() },
    { id: "door", text: "Open your first shop", at: () => null, done: () => G.done, begin: () => { bedside(); purse(20); tell("And somebody has to sell them. Ask your grandmother: her kitchen door is the best shop of the village."); buy("Your first shop", [{ id: "door", name: "Kitchen door", note: "Shops: sells the oil", cost: 14 }]); }, run: bedside, end: () => seeDoor() },
    { id: "plant", text: "Plant your own tree", at: () => null, done: () => G.done, begin: () => { home = "tree"; clock = 0; bedside(); purse(12); tell("I heard a truck. The man from Cuervo Negro again? Let him talk, João. Whoever threatens you has nothing better to offer.", "You did well. Now it runs by itself: tree, donkey, press, bicycle, shop. The slowest of the five decides how much you earn.", "One more thing. My father gave me these two trees. In front of them there is still a place: plant a tree of your own."); buy("Your own tree", [{ id: "tree", name: "A young olive tree", note: "It will still stand when you are old", cost: 10, at: "tree11" }]); }, run: () => { bedside(); if (told.btree && !told.grown_) { told.grown_ = 1; const i = freeAt(); (S.s.clear || (S.s.clear = {}))[i] = 1; S.s.trees[i] = { i, age: .08, kg: 0, r: 0, net: 0, first: 1 }; st().tree = i; W.dirty = true; play("rustle"); } },
      end: () => { const q = slot(st().tree >= 0 ? st().tree : freeAt()), y = ground(q.x, q.z); boy = { x: q.x + 1, z: q.z + 1.1, a: 0, pose: (o, w) => M.scoop(o, w, .45) }; boy.a = Math.atan2(q.x - boy.x, q.z - boy.z); play_([{ len: 4, run(k) { const t = tall() ? 1.7 : 1.25; aim([q.x + .4 + (-2.1 + .5 * k) * t, y + 1.3, q.z + .4 + (2.6 - .6 * k) * t], [q.x + .45, y + .7, q.z + .4], 42); } }, { close: 1, go() { boy.pose = null; boy.a = .5; tell("João|There you are, little one. We will grow up together."); }, run() { closeUp("João"); } }], next); } },
    { id: "last", text: "Look, your father is coming out of the house", at: () => null, done: () => false, begin: () => { late = 1.2; boy = null; release(); /* the last morning is a morning */ const n = S.hour; if (n > 16 || n < 7.5) S.s.t += ((33 - n) % 24) / 24 * DAY; W.rooms.house.cover.visible = false; const d = W.rooms.house.doorAt; put(d[0], d[1] - .4, 0); W.fly(d[0], d[1] + 3, 26); }, run: dt => { if ((late -= dt) < 0 && !walk.me.busy && !walk.talk) finale(); } }
  ];
  const freeAt = () => { /* right beside the first one (Samuel, 30 December 2026: they were too far apart, and the third came between them) */ for (const i of [SLOTS / 2 + 11, SLOTS / 2 + 10, 6, 5, 4]) if (!S.s.trees[i]) return i; return 3; };
  const now = () => st() && st().on ? STEPS[st().i] : null;
  function next() { G.busy = 0; st().i++; stepAt = -1; c.save(); }
  /* every olive hangs on the tree again, and no net from last time lies there */
  function ripe() { for (const t of Object.values(S.s.trees)) if (t.age > .5) { Object.assign(t, { kg: 22, r: .92, net: 0, by: 0, spread: 0 }); delete t.lie; } for (const i of [...W.rests.keys()]) W.unrest(i); S.refresh(); W.dirty = true; W.beat = 0; }
  /* a year later: other light, the father in bed */
  function winter() {
    const s = S.s, h = W.rooms.house; s.t = at(7, 9.2); s.story.heard = 0; s.press.miller = { kg: 0, age: 0, ripe: .9, oil: 0, q: .85 }; s.hands = null; s.box = null; s.buckets = []; s.boxes = []; s.pile = 0; s.money = Math.max(4, Math.round(s.money)); /* a year passes, and what was earned stays earned */ s.market.stock = 0; s.order = null; if (walk.me.ride) walk.off(); cart = drop(cart); s.mine.sold = s.mine.stall = 0;
    ripe(); if (s.workers[0]) s.workers[0].age = 13; bedside();
  }
  /* the donkey stands on the road near the house, on its way to the village */
  const byHouse = back => { const d = W.rooms.house.doorAt, p = road(along(...d) - back); return { x: p.x, z: p.z, a: Math.atan2(-p.dx, -p.dz), v: 0 }; };
  const drop = m => { if (m) W.dismiss(m.g || m); return null; };

  /* ---- the last morning: film.js shows it, here is only what comes before and after ---- */
  function finale() {
    hush(); act = null; boy = null; release(); shown_ = false; W.shot = null; c.cell.lesson("", null); G.scene = 2; c.down(); walk.hold(); document.body.classList.add("film"); G.scene = 2; if (!truck) { truck = ravenTruck(); W.scene.add(truck); } if (!hat) { hat = M.strawHat(); W.scene.add(hat); } hat.visible = truck.visible = false;
    S.s.rides = []; cart = drop(cart);
    cut = lastMorning({ W, $, play, fx: c.fx, tell, hush, who: () => G.says, sad: () => M.dress(walk.body, { ...S.s.look, sad: 1 }), body: walk.body, pai, truck, hat, end: () => { cut.done = 1; ending(); } });
  }
  function ending() {
    document.body.classList.remove("grief"); /* the grey picture costs a tablet a lot, and the page covers it anyway */
    page("Francisco Ribeiro", ["He died on the road in front of his own house, killed by a truck with a black raven on its side: Aceites Cuervo Negro, olive oil from Spain.", "He had refused to sell them his trees. The road is narrow, Don Ramón said, accidents happen. Nobody in the village believed it."], [["Go on", () => page("Ten years later", ["Now Cuervo Negro sells its oil in every shop from here to the city, and people say the company belongs to the mafia.", "You are João Ribeiro. You still have the land, your grandparents, and everything your father taught you.", "You will not forgive them. You will make better oil than they do, and sell more of it, until nobody needs theirs."], [["Begin", adult]])]]);
  }
  /* every part on its own: whatever goes wrong with one of them, the dark page closes and the farm is saved (Samuel, 31 December 2026: "after the death scene and the time jump, I just couldn't move into the game") */
  function adult() {
    const each = (...l) => { for (const f of l) try { f(); } catch (e) { console.error(e); try { localStorage.setItem("olival:lasterror", `${new Date().toISOString().slice(0, 16)} growing up: ${String(e && e.stack || e).slice(0, 500)}`); } catch (x) { /* no room */ } } };
    each(() => { if (G.on || !st() || !st().done) grown(S); }, () => clear(), () => c.save(), () => { for (const m of [W.people, W.rides, W.seekers, W.crowd, W.hosts || new Map()]) { for (const o of m.values()) W.dismiss(o); m.clear(); } },
      () => { W.npc = W.npc.filter(n => n !== pai && n !== avo); cart = drop(cart); if (truck) truck = drop(truck); W.rooms.house.cover.visible = false; }, () => { if (cut && cut.clear) cut.clear(); }, () => { cut = null; W.shot = null; pai.pose = null; document.body.classList.remove("film", "grief"); told = {}; act = null; home = "tree"; stepAt = -1; }, /* João is put on his feet again and takes the camera with him: first down from above, so that hover() in main.js lifts it up again. Without this the view stayed beside the tree and nothing could move it (Samuel, 31 December 2026: "I just couldn't move into the game") */ () => { c.down(); walk.reborn(); }, () => { W.paint(); W.dirty = true; W.beat = 0; }, () => c.fresh(),
      () => { const q = slot(st().tree), x = q.x + 1.5, z = q.z + 1.1; boy = { x: x + 1.1, z: z + .9, a: .6 }; tell("João|My tree. It has become a real one, father.", `João|Cuervo Negro earns ${perTime(S, BAR)} in this valley. I will earn more.`); }, () => c.save());
  }
  /* normal or hardcore, asked once when a game begins (Samuel, 31 December 2026). What it changes: hard.js and "walks" in harvest.js */
  const pace = go => page("How hard should it be?", ["Normal: the money comes fast and gets absurd.", "Hardcore: real prices and real wages, nothing absurd, about eight times slower. And you walk to every corner of the net."], [["Normal", () => { delete S.s.hard; go(); }], ["Hardcore", () => { S.s.hard = 1; go(); }]]);
  const skip = () => { hush(); adult(); };

  /* the cart rolls behind the donkey on its two wheels */
  function roll(dt) {
    const r = donkey(), o = beast(); if (!o) { cart = drop(cart); return; } const a = o.rotation.y, hx = o.position.x - Math.sin(a) * .1, hz = o.position.z - Math.cos(a) * .1, L = 2.75;
    if (!cart) { cart = { g: cartModel(), x: hx - Math.sin(a) * L, z: hz - Math.cos(a) * L }; W.scene.add(cart.g); } let dx = hx - cart.x, dz = hz - cart.z, l = Math.hypot(dx, dz) || 1; const m = l - L; cart.x += dx / l * m; cart.z += dz / l * m;
    const g = cart.g, b = Math.atan2(dx, dz), y = ground(cart.x, cart.z), c2 = Math.cos(b) * .8, s2 = Math.sin(b) * .8; g.visible = o.visible; g.position.set(cart.x, y, cart.z); g.rotation.set(-Math.atan2(o.position.y - y, L), b, Math.atan2(ground(cart.x + c2, cart.z - s2) - ground(cart.x - c2, cart.z + s2), 1.6), "YXZ"); for (const w of g.userData.wheels) w.rotation.x += m / .6;
    const f = clamp(r.load / 40, 0, 1); g.userData.heap.visible = f > .02; g.userData.heap.position.y = .85 + .2 * f; g.userData.b.visible = r.ob >= 1; if (r.ob >= 1) g.userData.b.userData.set(Math.min(12, r.ob));
    /* you walk around it, not through it */ const me = walk.me; if (!me.ride && !me.paused) { const x = me.x - cart.x, z = me.z - cart.z, d = Math.hypot(x, z); if (d < 1.25 && d > .01) { me.x = cart.x + x / d * 1.25; me.z = cart.z + z / d * 1.25; } }
  }

  /* ---- called by main.js ---- */
  Object.defineProperties(G, Object.getOwnPropertyDescriptors({
    get film() { return cut; }, saga: more, get tree() { const q = now(); return q && q.tree !== undefined && stepAt === st().i && !act && !(q.done() && !join()) ? q.tree : -1; /* not before the father has begun to speak, and not again between two years: the dark page of the next year came up over the tree */ }, get lesson() { const q = now(); return q ? q.id : ""; }, get on() { return !!(st() && st().on); }, get i() { return st() ? st().i : -1; }, pai, STEPS, skip, tell, /* for tests: straight to a step */ jump(id) { hush(); act = null; boy = null; G.busy = 0; G.wait = 0; release(); clear(); st().i = STEPS.findIndex(q => q.id === id); stepAt = -1; },
    get stage() { const q = now(); return q ? q.id : ""; }, goal() { const q = now(); return q ? { id: "tale", text: q.text, short: q.short, n: st().i + 1, of: STEPS.length } : null; }, at() { const q = now(); return q ? q.at() : null; },
    /* the first page: a new player starts the story, somebody with a farm is asked once */
    hello(fresh) {
      if (G.on && S.s.story.i === 0 && !S.s.mine.beat /* the first harvest is done: a reload does not begin again */) return page("João Ribeiro", ["Portugal, a hill above the river Douro. You are twelve years old, and your father Francisco grows olives, like his father before him.", "Today he wants to show you everything."], [["Begin", () => pace(clear)], ["Skip the childhood", () => pace(skip)], ...(c.code ? [["I have a code", c.code]] : [])]);
      if (!G.on && fresh && !st()) page("Olival has a story now", ["You are João, a boy who learns the farm from his father. It begins with a few minutes that show you everything.", "It is a new farm of its own. The farm you have now stays as it is, and you can change between the two under Settings, the O at the top."], [["Play the story", () => c.change("story")], ["Go on with my farm", () => { swapTo("free"); clear(); }], ...(c.code ? [["I have a code", c.code]] : [])]);
    },
    step(dt) {
      if (st() && G.on && st().v !== 2) { /* a childhood saved before 31 December 2026: the same place in the new list */ const old = ["pick", "alone", "hire", "donkey", "donkey", "plant", "last"][st().i] || "pick"; st().v = 2; st().i = STEPS.findIndex(q => q.id === old); if (!S.s.trees[SECOND]) S.s.trees[SECOND] = { i: SECOND, age: 1, kg: 20, r: .97, net: 0 }; }
      acting(cut || G.scene ? 0 : dt); speak(dt); /* the picture stays with the one who speaks, also when he moves */ const talks = said > 0 && !cut, busy = !cut && !G.scene && !join() && (talks || lines.length > 0 || act); if (talks && !(act && act.l[act.i] && act.l[act.i].run)) closeUp(G.says); if (busy) mind = 0; else if (veil > 0) { if ((veil -= dt) <= 0) release(); } else if (shown_ && (mind += dt) > .12) release();
      if (!cut) { document.body.classList.toggle("film", !!((busy || veil > 0) && shown_)); if (act && !talks && !join() && !G.scene) { if (wait.hidden) wait.hidden = false; } else if (!talks && !wait.hidden) wait.hidden = true; } boyStep(dt); pointer(); if (!st()) return; if (!G.on) { if (boy && !shown_ && !lines.length && !said) { boy = null; if (walk.me.sky) walk.body.visible = false; } /* his hat hangs on a stake beside the tree */ if (st().done && !G.stake) { const q = slot(st().tree), g = G.stake = new T.Group(), x = q.x + 1.5, z = q.z + 1.1; g.add(D.mesh(new D.Pile().cyl(.045, .055, 1.25, 7, "#7a5634", 0, .62, 0), .015)); if (hat) W.scene.remove(hat); hat = M.strawHat(); hat.position.set(0, 1.2, 0); hat.rotation.set(.16, .4, .1); g.add(hat); g.position.set(x, ground(x, z), z); W.scene.add(g); }
        more.step(dt, !join() && !act && !listening() && !walk.talk && !G.scene && $("scene").hidden && $("gazette").hidden && !document.body.classList.contains("sheeted")); return; }
      if (!W.npc.includes(pai)) W.npc.push(pai, avo); more.step(dt); roll(dt); if (cut) { if (!cut.done) cut.step(dt); return; } if (G.scene) return;
      if (act) { const q = now(); q && q.id !== "pick" && q.run && !cut && bedside(); return; } if (G.wait > 0) { if (!listening() && (G.wait -= dt) <= 0) page("One year later", ["A year has gone by. The rain came, the sun came, and your tree is full of olives again.", "But your father has coughed since the autumn, and this morning he did not get up.", "The olives do not wait. Today you go to the tree alone."], [["Go", () => { winter(); next(); clear(); }]]); return; }
      const q = now(); if (!q) return; if (stepAt !== st().i) { stepAt = st().i; pai.say = null; q.begin && q.begin(); return; }
      q.run && q.run(listening() ? 0 : dt); pai.open = 1; if (!listening() && !G.busy && !walk.me.busy && q.done()) { play("award"); G.busy = q.id !== "pick" ? 1 : 0; if (q.id === "alone") next(); else if (q.end) q.end(); else next(); }
    }
  })); return G;
}
