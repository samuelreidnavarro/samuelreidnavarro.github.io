/* Olival: the story. João Ribeiro is a boy, and his father Francisco teaches him the whole line of the farm in about five
   minutes: pick, carry, drive, press, sell, hire, plant. Then a truck of a Spanish oil company kills the father, and the
   real game begins ten years later. The childhood is a small farm of its own in the same simulation; STEPS is the list. */
import * as T from "./three.full.js?v=272";
import { by } from "./input.js?v=272";
import { pad } from "./pad.js?v=272";
import * as D from "./models.js?v=272";
import * as M from "./people.js?v=272";
import { lastMorning } from "./film.js?v=272";
import { slotNow, holdOf } from "./land.js?v=272";
import { Sim, DAY } from "./sim.js?v=272";
import { PLACE, STOP, SLOTS, LANE, TER, slot, road, along, foot as ground } from "./map.js?v=272";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no room */ } };
export const RIVAL = "Cuervo Negro";

/* ---- two farms side by side: "free" is the farm without a story, "story" is this one. Each has a save of its own ---- */
export { slotNow, holdOf };
export const swapTo = k => put("olival:slot", k);

/* the farm as it is when the story begins */
const TREE = 10, BOY = { kid: 1, hat: 1, shirt: 3, cut: 0, pant: 1, hair: 1 }, at = (day, h) => (day * 24 + h - 6) / 24 * DAY;
export function childhood(S) {
  const s = S.s, r = s.rides.find(r => r.kind === "donkey"); s.workers = s.workers.filter(w => w.name === "You"); s.workers[0].age = 12; s.workers[0].about = "João Ribeiro. Helps his father."; s.rides = [r]; Object.assign(r, { cart: 1, lock: 1, free: { x: PLACE.load[0] - 3, z: PLACE.load[1] + 1.5, a: 1.5, v: 0 } });
  s.story = { on: 1, i: 0 }; s.t = at(0, 8.5); s.money = 0; s.label = false; s.press.miller.oil = 0; s.market.stock = 0; s.look = { ...BOY }; s.trees = {};
  for (const [i, k, q] of [[7, 6, .3], [8, 12, .55], [9, 14, .6], [TREE, 20, .97]]) s.trees[i] = { i, age: 1, kg: k, r: q, net: 0 }; const q = slot(TREE); s.me = { x: q.x + 7.5, z: q.z + 1.4, a: -1.5 };
}
/* ten years later: a new farm with the usual beginning, only the tree from then has grown */
function grown(S) {
  const old = S.s.story || {}, n = new Sim().s, me = n.workers.find(w => w.name === "You"); S.s = n; Object.assign(me, { age: 22, about: "João Ribeiro. Learned everything on this farm from his father." }); n.story = { on: 0, done: 1, tree: old.tree >= 0 ? old.tree : 11, day0: 0 };
  n.trees[n.story.tree] = { i: n.story.tree, age: 1, kg: 30, r: .85, net: 0 }; for (const k of ["beat", "up", "mill", "pressed", "stall", "sell"]) n.done[k] = 1; const q = slot(n.story.tree); n.me = { x: q.x + 2.6, z: q.z + 2.2, a: -2.3 }; S.refresh(); S.talking = 0; S.offers();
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
  const g = new T.Group(), v = D.truck(1); g.add(v, D.mesh(new D.Pile().box(2.24, 2.5, 4.5, "#f2ead6", 0, 2.4, -1.25).box(2.3, .12, 4.56, "#aa151b", 0, 3.68, -1.25), .05));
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
  const hush = () => { lines.length = 0; said = 0; $("tale").hidden = true; document.body.classList.remove("telling"); pai.says = 0; G.says = ""; };
  function speak(dt) {
    const e = $("tale"); if (said > 0 && (said -= dt) <= 0) { e.hidden = true; document.body.classList.remove("telling"); pai.says = 0; G.says = ""; } if (said > 0 || !lines.length || walk.talk || !$("scene").hidden) { if (walk.talk && !e.hidden) hush(); return; }
    const q = lines.shift(), [who, txt] = q.includes("|") ? q.split("|") : ["Father", q]; e.innerHTML = "<b></b><span></span>"; e.firstChild.textContent = who; e.lastChild.textContent = txt; e.hidden = false; document.body.classList.add("telling"); said = clamp(txt.length * .058, 2, 6); pai.says = who === "Father" ? 1 : 0; G.says = who; if (!cut && !(window.OlvSound && window.OlvSound.voice)) play("note"); c.fx("voice", who, txt, who === "João" ? { kid: G.on, fem: false } : {});
  }
  /* a dark page with words and buttons */
  function page(title, text, btns) {
    const e = $("scene"); hush(); $("news").innerHTML = ""; G.scene = 1; walk.free(); walk.clear(); if (walk.talk) walk.bye(true); e.innerHTML = `<div><h2></h2>${text.map(() => "<p></p>").join("")}<nav>${btns.map((_, i) => `<button class="btn ${i ? "quiet" : ""}"></button>`).join("")}</nav></div>`; e.querySelector("h2").textContent = title; e.querySelectorAll("p").forEach((p, i) => { p.textContent = text[i]; });
    e.querySelectorAll("button").forEach((b, i) => { b.textContent = btns[i][0]; if (i < 2) { const q = document.createElement("kbd"); q.className = "nk"; q.dataset.i = i; q.textContent = by.pad ? i ? "" : pad.label("a") : i ? "F" : "E"; q.hidden = !q.textContent; b.prepend(q); } b.onclick = () => { play("up"); btns[i][1](); }; }); e.hidden = false; requestAnimationFrame(() => e.classList.add("on"));
  }
  addEventListener("keydown", e => { if (!G.scene || $("scene").hidden || e.repeat || e.target.tagName === "BUTTON") return; const b = $("scene").querySelectorAll("button")[/^(e|enter|1)$/i.test(e.key) ? 0 : /^[f2]$/i.test(e.key) ? 1 : 9]; if (b) { e.preventDefault(); b.click(); } });
  addEventListener("byinput", () => { for (const q of $("scene").querySelectorAll(".nk")) { const i = +q.dataset.i; q.textContent = by.pad ? i ? "" : pad.label("a") : i ? "F" : "E"; q.hidden = !q.textContent; } });
  const clear = () => { const e = $("scene"); e.classList.remove("on"); G.scene = 0; late = 1; setTimeout(() => { if (!G.scene) e.hidden = true; }, 700); };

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
  const seat = dt => { const r = donkey(), m = beast(); if (!cart || !m) return; if (walk.me.ride === r.id) { const u = cart.g.rotation, a = u.y; put(cart.g.position.x + Math.sin(a) * .62, cart.g.position.z + Math.cos(a) * .62, a, "sit", cart.g.position.y + .74); } else { const b = r.free ? r.free.a : 0, x = cart.x + Math.cos(b) * 1.9, z = cart.z - Math.sin(b) * 1.9; if (pai.how === "sit") put(x, z, facing()); goTo(x, z, dt); } };
  const cartAt = () => cart ? [cart.x, cart.z] : PLACE.load, stop = () => [PLACE.market[0] - 6.5, PLACE.market[1] - .3], bedside = () => { const h = W.rooms.house, [x, z] = h.world(2.7, -1.32); put(x, z, 0, "bed", h.y + .05); h.cover.visible = true; };
  const freeSlot = () => { let b = 11, bd = 1e9; for (let i = 0; i < SLOTS; i++) { const q = slot(i); if (S.s.trees[i] || !S.s.terr.includes(q.k)) continue; const d = Math.hypot(q.x - walk.me.x, q.z - walk.me.z) + (i === 11 ? -40 : 0); if (d < bd) { bd = d; b = i; } } const q = slot(b); return [q.x, q.z]; };
  const STEPS = [
    { id: "pick", text: "Go to your father and harvest the olive tree with him", at: () => { const q = slot(TREE); return [q.x, q.z]; }, done: () => S.s.mine.beat && !join(),
      begin: () => { const q = slot(TREE); put(q.x + 3.4, q.z + 1.9, 1.4); tell("João! Come here, my boy.", "Today you do it all yourself: tree, cart and mill."); },
      run: dt => { const j = join(), q = slot(TREE); if (!j) { pai.a = facing(); if (Math.hypot(walk.me.x - q.x, walk.me.z - q.z) < 5) once("t1", "This one is ripe. Start harvesting it."); return; } goTo(q.x + 5.6, q.z + .6, dt); if (j.phase === "beat") { once("t2", "Now hit the branches. Go round the tree and find where the olives hang."); if (W.big && W.big.count(0) * j.unit < 9) once("t3", "Good! That is enough. Now fold the net."); } if (j.phase === "gather") once("t4", "Take the corners, one after the other, and bring all the olives together."); } },
    { id: "load", text: "Take the buckets and tip them into the cart", at: () => S.s.hands || !S.s.buckets.length ? cartAt() : [S.s.buckets[0].x, S.s.buckets[0].z], done: () => { const r = donkey(); return r.load > .5 && !S.s.hands && !S.s.buckets.some(b => b.kg > 2); },
      begin: () => tell("Look at that, your first harvest.", "Now carry the buckets to the cart. You can take both."), run: dt => { const q = slot(TREE); goTo(q.x + 9, q.z + 2.2, dt); if (S.s.hands && Math.hypot(walk.me.x - cart.x, walk.me.z - cart.z) < 7) once("l1", "Tip them in. Estrela does not mind."); if (S.s.pile > 1 && !S.s.hands) once("l2", "Not in the crates, João. Into the cart!"); } },
    { id: "mill", text: "Drive the cart down the road to Senhor Albano's mill", at: () => walk.me.ride ? W.rooms.mill.doorAt : donkey().load > .5 ? walk.me.x > 0 && Math.hypot(walk.me.x - W.rooms.mill.doorAt[0], walk.me.z - W.rooms.mill.doorAt[1]) < 24 ? W.rooms.mill.doorAt : cartAt() : cartAt(), done: () => S.s.mine.press,
      begin: () => { const r = donkey(); if (r.load < 18) r.load = Math.min(38, r.load + 14); r.ripe = r.ripe || .9; tell("I put my own buckets in too. Now get on and take the reins."); },
      run: dt => { seat(dt); const d = W.rooms.mill.doorAt, far = Math.hypot(walk.me.x - d[0], walk.me.z - d[1]); if (walk.me.ride) { once("m1", "Down the hill, along the road. Slowly in the bends."); if (far < 88) once("m2", "Yesterday a man from Cuervo Negro was here. That is a big oil company from Spain.", "They want to buy our trees. I told them no."); if (far < 18) once("m3", "Here we are. Get off and bring the olives in."); } } },
    { id: "press", text: "Go inside and see how the oil is made", at: () => { const R = W.rooms.mill, w = R.press.position; return walk.me.room === "mill" ? R.world(w.x + .6, w.z + 1.6) : R.doorAt; }, done: () => st().seen > 11,
      begin: () => { st().seen = 0; const m = S.s.press.miller; if (m.kg < 12) m.kg = 12; tell("Now go in, to the big stones. Senhor Albano is pressing already."); }, run: dt => { const R = W.rooms.mill, [x, z] = R.world(1.5, 1.9); if (walk.me.room === "mill") { const m = S.s.press.miller; if (m.kg < 6) m.kg = 6; if (S.hour > 21) S.s.t -= DAY / 12; if (Math.hypot(pai.x - x, pai.z - z) > 2) put(x, z, 0, "stand", R.y + .05); pai.a = facing(); st().seen += dt; once("p1", "Look. The stones crush them, and the press does the rest.", "There it comes, João. Green and gold."); } else { const d = R.doorAt; if (pai.how === "sit" || Math.hypot(pai.x - d[0], pai.z - d[1]) > 9) put(d[0] + 2.2, d[1] + .5, 0); pai.a = facing(); } },
      end: () => page("The first oil", ["It ran out of the press green and gold. Your father dipped a piece of bread in it and gave it to you.", "That winter he began to cough, and one morning he did not get up."], [["Go to him", () => { winter(); next(); clear(); }]]) },
    { id: "bed", text: "Talk to your father, he is in bed", at: () => [pai.x, pai.z], done: () => st().heard === 1, run: () => bedside(),
      begin: () => { bedside(); pai.say = ["João. My chest is on fire, and the doctor says I must stay in bed. But the oil has to be sold, and the trees do not wait.", t => t.step === "b" ? [["I am going, father.", () => { st().heard = 1; walk.bye(); }]] : [["What can I do?", () => { t.step = "b"; t.txt = "Eight bottles are on the cart. Bring them to your grandmother on the square, she sells them. With that money hire somebody at the tavern who does my work. Can you do that?"; }]]]; } },
    { id: "stall", text: "Drive the oil to your grandmother on the village square", at: () => { const r = donkey(), o = beast(); return S.s.box || walk.me.ride || o && Math.hypot(o.position.x - PLACE.market[0], o.position.z - PLACE.market[1]) < 17 ? stop() : cartAt(); }, done: () => S.s.mine.stall || S.s.market.stock >= 1,
      begin: () => { pai.say = ["Take the cart, up the road to the village. It is not far.", () => [["I am going.", () => walk.bye()]]]; tell("Take the cart. It stands outside, the village is up the road."); }, run: () => { bedside(); const p = PLACE.market; if (Math.hypot(walk.me.x - p[0], walk.me.z - p[1]) < 17) once("s1", by.touch ? "João|There is Avó Maria with our stall. I stop here, get off, and unload the bottles." : by.pad ? `João|There is Avó Maria with our stall. I stop here, get off (${pad.label("b")}), and unload the bottles (${pad.label("a")}).` : "João|There is Avó Maria with our stall. I stop here, get off (Q), and unload the bottles (E)."); } },
    { id: "sell", text: "Talk to your grandmother", at: () => [avo.x, avo.z], done: () => S.s.mine.sold,
      begin: () => { avo.say = ["Eight bottles, and you came all the way alone! Leave them with me, child. I have sold oil on this square since before your father was born.", () => [["Thank you, Avó.", () => { const n = Math.max(8, S.s.market.stock); S.s.market.stock = n; S.sale("market", n, 5); S.s.mine.sold = 1; play("sell"); walk.bye(); tell("Avó Maria|Here is the money, count it. Whoever stands here for you sells for you, always."); }]]]; }, run: bedside },
    { id: "hire", text: "Hire somebody outside the tavern to pick olives", at: () => PLACE.tavern, done: () => S.s.workers.length > 1, begin: () => { avo.say = null; if (S.s.money < 30) S.s.money = 30; tell("João|I have the money. Now somebody for father's work. They sit outside the tavern."); }, run: bedside },
    { id: "home", text: "Go home and tell your father", at: () => [pai.x, pai.z], done: () => st().heard === 2,
      begin: () => { const w = S.s.workers.find(w => w.name !== "You"), n = w ? w.name : "Somebody"; if (w) { S.setJob(w.id, "pick"); w.lane = "farm"; w.s = STOP.load; w.x = LANE; w.z = -76; w.k = -1; w.st = "seek"; } tell(`${n}|I start right away. Go and tell your father!`);
        pai.say = ["You sold it all, and you found somebody? You are twelve, João! When I was twelve I fell off the donkey.", t => t.step === "b" ? [["I will plant it.", () => { st().heard = 2; walk.bye(); }]] : [["What else can I do?", () => { t.step = "b"; t.txt = "One more thing. The day I was born, my father planted a tree. Now you plant yours. Cut the giestas on the terrace, and put a young tree there. I will watch from the window."; }]]]; }, run: bedside },
    { id: "plant", text: "Cut the giestas on the terrace and plant your own tree", at: freeSlot, done: () => Object.values(S.s.trees).some(t => t.age < .5), begin: () => { if (S.s.money < 30) S.s.money = 30; told.had = 1; }, run: () => { bedside(); if (Object.keys(S.s.clear || {}).length) once("g1", "João|Now the young tree goes in."); }, end: () => { const t = Object.values(S.s.trees).find(t => t.age < .5); st().tree = t ? t.i : 11; next(); } },
    { id: "last", text: "Look, your father is coming out of the house", at: () => [pai.x, pai.z], done: () => false, begin: () => { late = 2.2; /* the last morning is a morning */ const n = S.hour; if (n > 16 || n < 7.5) S.s.t += ((33 - n) % 24) / 24 * DAY; W.rooms.house.cover.visible = false; const d = W.rooms.house.doorAt; put(d[0], d[1] - .4, 0); }, run: dt => { if ((late -= dt) < 0 && !walk.me.busy && !walk.talk) finale(); } }
  ];
  const now = () => st() && st().on ? STEPS[st().i] : null;
  function next() { st().i++; stepAt = -1; c.save(); }
  /* the winter: other light, the cart with the oil in front of the house, you at the bed */
  function winter() {
    const s = S.s, r = donkey(), h = W.rooms.house; s.t = at(7, 9.2); s.story.heard = 0; s.press.miller = { kg: 0, age: 0, ripe: .9, oil: 0, q: .85 }; s.hands = null; s.box = null; s.buckets = []; s.boxes = []; s.pile = 0; s.money = 4; s.market.stock = 0; s.order = null; Object.assign(r, { load: 0, ob: 8, q: .88, by: 0 }); if (walk.me.ride) walk.off(); r.free = byHouse(5); cart = drop(cart); s.mine.sold = s.mine.stall = 0;
    for (const t of Object.values(s.trees)) Object.assign(t, { kg: 22, r: .92, net: 0, by: 0 }); S.refresh(); const [x, z] = h.world(1.1, .7); walk.put(x, z, 2.4); bedside(); W.dirty = true; W.beat = 0;
  }
  /* the donkey stands on the road near the house, on its way to the village */
  const byHouse = back => { const d = W.rooms.house.doorAt, p = road(along(...d) - back); return { x: p.x, z: p.z, a: Math.atan2(-p.dx, -p.dz), v: 0 }; };
  const drop = m => { if (m) W.scene.remove(m.g || m); return null; };

  /* ---- the last morning: film.js shows it, here is only what comes before and after ---- */
  function finale() {
    hush(); walk.hold(); document.body.classList.add("film"); G.scene = 2; if (!truck) { truck = ravenTruck(); W.scene.add(truck); } if (!hat) { hat = M.strawHat(); W.scene.add(hat); } hat.visible = truck.visible = false;
    const r = donkey(); r.free = { x: PLACE.load[0] - 3, z: PLACE.load[1] - 5, a: 1.5, v: 0 }; cart = drop(cart);
    cut = lastMorning({ W, $, play, fx: c.fx, tell, hush, who: () => G.says, sad: () => M.dress(walk.body, { ...S.s.look, sad: 1 }), body: walk.body, pai, truck, hat, end: () => { cut.done = 1; ending(); } });
  }
  function ending() {
    page("Francisco Ribeiro", ["He died on the road in front of his own house, killed by a truck with a black raven on its side: Aceites Cuervo Negro, olive oil from Spain.", "He had refused to sell them his trees. They called it an accident. Nobody in the village believed it."], [["Go on", () => page("Ten years later", ["Now Cuervo Negro sells its oil in every shop from here to the city, and people say the company belongs to the mafia.", "You are João Ribeiro. You still have the land, your grandparents, and everything your father taught you.", "You will not forgive them. You will make better oil than they do, and sell more of it, until nobody needs theirs."], [["Begin", adult]])]]);
  }
  function adult() {
    grown(S); for (const m of [W.people, W.rides, W.seekers, W.crowd, W.hosts || new Map()]) { for (const o of m.values()) W.scene.remove(o); m.clear(); }
    W.npc = W.npc.filter(n => n !== pai && n !== avo); cart = drop(cart); if (truck) truck = drop(truck); W.rooms.house.cover.visible = false; W.shot = null; if (cut && cut.clear) cut.clear(); cut = null; pai.pose = null; document.body.classList.remove("film", "grief"); told = {}; walk.reborn(); W.paint(); W.dirty = true; W.beat = 0; c.fresh(); stepAt = -1; c.save(); clear();
    tell("João|My tree. It has become a real one, father.", "João|Cuervo Negro sells 200 bottles a day in this valley. I will sell more."); 
  }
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
    get film() { return cut; }, get on() { return !!(st() && st().on); }, get i() { return st() ? st().i : -1; }, pai, STEPS, skip, tell,
    get stage() { const q = now(); return q ? q.id : ""; }, goal() { const q = now(); return q ? { id: "tale", text: q.text, short: q.short, n: st().i + 1, of: STEPS.length } : null; }, at() { const q = now(); return q ? q.at() : null; },
    /* the first page: a new player starts the story, somebody with a farm is asked once */
    hello(fresh) {
      if (G.on && S.s.story.i === 0) return page("João Ribeiro", ["Portugal, a hill above the river Douro. You are twelve years old, and your father Francisco grows olives, like his father before him.", "Today he wants to show you everything."], [["Begin", clear], ["Skip the childhood", skip], ...(c.code ? [["I have a code", c.code]] : [])]);
      if (!G.on && fresh) page("Olival has a story now", ["You are João, a boy who learns the farm from his father. It begins with about five minutes that show you everything.", "It is a new farm of its own. The farm you have now stays as it is, and you can change between the two in the notebook, under Settings."], [["Play the story", () => c.change("story")], ["Go on with my farm", () => { swapTo("free"); clear(); }], ...(c.code ? [["I have a code", c.code]] : [])]);
    },
    step(dt) {
      speak(dt); if (!st()) return; if (!G.on) { /* his hat hangs on a stake beside the tree */ if (st().done && !G.stake) { const q = slot(st().tree), g = G.stake = new T.Group(), x = q.x + 1.5, z = q.z + 1.1; g.add(D.mesh(new D.Pile().cyl(.045, .055, 1.25, 7, "#7a5634", 0, .62, 0), .015)); if (hat) W.scene.remove(hat); hat = M.strawHat(); hat.position.set(0, 1.2, 0); hat.rotation.set(.16, .4, .1); g.add(hat); g.position.set(x, ground(x, z), z); W.scene.add(g); }
        if (st().done && !st().won && S.s.books.some(b => b.sold >= 200)) { st().won = 1; c.save(); page("More than Cuervo Negro", ["More than 200 bottles in one day. In this valley people buy the oil of João Ribeiro now, and the truck with the raven drives home full.", "They will not like that."], [["Good", clear]]); } return; }
      if (!W.npc.includes(pai)) W.npc.push(pai, avo); roll(dt); if (cut) { if (!cut.done) cut.step(dt); return; } if (G.scene) return; const q = now(); if (!q || !cart) return; if (stepAt !== st().i) { stepAt = st().i; pai.say = null; q.begin && q.begin(); return; }
      q.run && q.run(dt); pai.open = 1; if (!walk.me.busy && q.done()) { play("award"); if (q.end) q.end(); else next(); }
    }
  })); return G;
}
