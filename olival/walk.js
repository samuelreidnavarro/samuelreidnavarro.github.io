/* Olival: walking around in your own farm, seen from behind your shoulder or through your own eyes.
   You can talk to everybody, take buckets, carry them up the hill, empty them, and ride along. */
import * as T from "./three.min.js?v=5";
import * as M from "./people.js?v=5";
import * as D from "./models.js?v=5";
import { TER, LANE, PLACE, X0, X1, Z0, Z1, SLOTS, bend, level, height, onRoad, ROAD } from "./map.js?v=5";
import { JOBS, FOLK, RIDE, KG, SAPLING, KID } from "./sim.js?v=5";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)], angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const FULL = 20, REACH = 2.9;
/* the crates at the loading place, where buckets are emptied */
const CRATES = [PLACE.load[0] + 2.8, PLACE.load[1] - 1.6];

/* the ground you stand on; the road also carries you over the bridge */
export function ground(x, z) { const q = onRoad(x, z), h = height(x, z); if (q.d > 2.4) return h; const a = ROAD[q.k], b = ROAD[q.k + 1], r = a[2] + (b[2] - a[2]) * q.t + .1; return Math.max(h, r); }
/* the terrace under your feet, or -1 */
const rowAt = (x, z) => { if (x > LANE - 3 || x < TER.x0 - 3) return -1; const k = Math.floor((TER.z - (z - bend(x))) / TER.step); return k >= 0 && k < TER.n ? level(k) : -1; };

/* ---- what people say ---- */
const HELLO = {
  "Avó Maria": ["Have you eaten? You look thin.", "I sold oil here before you were born. Stand up straight.", "Smile at them first, then name the price."], "Avô António": ["The donkey knows the way. I only walk next to it.", "In my day we carried everything on our heads.", "Do not hurry the donkey. The donkey hurries nobody."],
  drunk: ["Is it lunch already?", "I was only resting my eyes, boss.", "This tree and I go back a long way."], wwoof: ["This is so much better than school.", "Do you have oat milk?", "My hands hurt, but in a good way."], season: ["Good trees. I have seen worse.", "Next month I am in Italy.", "We start early, we finish early."], pro: ["You could prune these trees harder.", "I keep a list of what I would change.", "Clean nets, clean oil."], local: ["Good olives this year, if the rain waits.", "My cousin asked how the farm is going.", "You can see the whole river from up here."], kid: ["Can I drive the tractor?", "I did three trees, I counted.", "Avó said I am doing well."]
};
const GLAD = ["A good day, boss. Everything goes by itself.", "I like it here, you know.", "Look at that view. And I get paid for it."], SOUR = ["What is it now?", "My back says no.", "I am working, as you can see.", "Other farms are looking for people too."];
const PUSHED = ["All right, all right. Faster.", "If you say so.", "Fine. But I will feel this tomorrow."], ANGRY = ["One more word and I am gone.", "Do it yourself, then.", "I am not your donkey."], AGAIN = ["You said that already.", "I am going as fast as I can!"], THANKS = ["Thank you. That is nice to hear.", "Finally somebody noticed.", "Obrigado, boss."], ENOUGH = ["You said that this morning.", "Thank you, but now let me work."], RICHER = ["Two euros more! You will not regret it.", "Now we are talking."], GONE = ["Then find somebody better.", "I see. Good luck with your trees.", "Fine. The tavern is nicer anyway."];
const STRANGER = ["Bom dia!", "What a view you have up here.", "Is it true that you came back from the city for this?", "My grandmother puts your oil on everything.", "I am only looking."];
export const moodWord = m => m > .85 ? "very happy" : m > .62 ? "content" : m > .42 ? "tired of it" : m > .25 ? "unhappy" : "about to leave";

export function walker(c) {
  const { S, W, $, say, play, begin, pickOut, card, face, doing, eur, esc, act, ended } = c, V = new T.Vector3();
  const me = { on: 0, first: false, x: 0, z: 0, y: 0, vy: 0, a: 0, yaw: 0, pitch: .2, v: 0, d: 6.2, ride: 0, busy: null, paused: false }; let body = null, talk = null, near = null, nearAt = 0, shown = "", stick = null, looking = null, locked = false;
  const you = () => S.s.workers.find(w => w.name === "You"), hands = () => S.s.hands || null;
  const key = {}, touch = matchMedia("(pointer: coarse)").matches;

  /* ---- coming and going ---- */
  function start() {
    const w = you(); if (w && w.st !== "home" && w.st !== "drive" && w.st !== "boss") { me.x = w.x; me.z = w.z; me.a = w.a; } else { me.x = PLACE.house[0]; me.z = PLACE.house[1] + 4.5; me.a = 0; }
    S.boss(true); if (!body) { body = M.person("You"); W.scene.add(body); } me.on = 1; me.y = ground(me.x, me.z); me.yaw = angle(me.a + Math.PI); me.pitch = .2; me.ride = 0; me.busy = null; me.paused = false; body.visible = true; body.rotation.y = me.a; document.body.classList.add("walking"); $("walk").hidden = false; shown = ""; pickOut(null); eye(true); play("up");
  }
  function stop() { if (!me.on) return; bye(); free(); if (hands()) putDown(); me.on = 0; W.eye = null; W.size(); body.visible = false; W.dirty = true; document.body.classList.remove("walking"); $("walk").hidden = true; for (const k in key) delete key[k]; const w = you(); S.boss(false); if (w) { w.x = me.x; w.z = me.z; w.k = rowAt(me.x, me.z); w.lane = "farm"; if (w.job !== "pick" && w.job !== "carry") w.st = "start"; } Object.assign(W.to, { x: me.x, z: me.z, d: 40, pitch: .7, yaw: me.yaw, lift: 1 }); ended(); }
  const free = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  function eye(now) { const e = W.eye || (W.eye = {}), was = e.first; Object.assign(e, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, d: talk ? Math.min(me.d, 5) : me.d, talk: !!talk, first: me.first, h: 1.83 + (body.userData.p[1] - .935) }); if (now || was !== me.first) { W.size(); W.dirty = true; } body.userData.bones[2].scale.setScalar(me.first ? .001 : 1); body.visible = me.first || (e.now || 9) > 1.25; }
  function view(f) { me.first = f; if (!f) me.pitch = clamp(me.pitch, -.2, 1.1); shown = ""; ui(); }

  /* ---- walking ---- */
  function solid(x, z) { /* houses and trunks push you aside */
    const r = .5; for (const [bx, bz, ry, hw, hd] of W.solid) { const dx = x - bx, dz = z - bz; if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue; const c = Math.cos(ry), s = Math.sin(ry); let lx = dx * c - dz * s, lz = dx * s + dz * c; const ox = hw + r - Math.abs(lx), oz = hd + r - Math.abs(lz); if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; x = bx + lx * c + lz * s; z = bz - lx * s + lz * c; } }
    for (const i in S.s.trees) { const q = W.slots[i], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = .4 + .55 * S.s.trees[i].age; if (d < m && d > .001) { x = q.x + dx / d * m; z = q.z + dz / d * m; } } return [x, z];
  }
  function move(dt) {
    let f = 0, s = 0; if (key.w || key.arrowup) f++; if (key.s || key.arrowdown) f--; if (key.d || key.arrowright) s++; if (key.a || key.arrowleft) s--; let run = key.shift ? 1 : 0; if (stick) { f = -stick.y; s = stick.x; if (Math.hypot(f, s) > .92) run = 1; }
    const l = Math.hypot(f, s), load = hands(), want = talk || me.busy || l < .12 ? 0 : (run ? (load ? 5.2 : 7.4) : (load ? 3.4 : 4.2)) * Math.min(1, l); me.v += (want - me.v) * Math.min(1, dt * 9); if (me.v < .05) me.v = 0;
    if (l > .12 && want) { const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), dir = Math.atan2(fx * f - fz * s, fz * f + fx * s); me.a += angle(dir - me.a) * Math.min(1, dt * 11); me.go = dir; }
    if (me.v) {
      const dx = Math.sin(me.go), dz = Math.cos(me.go), g0 = ground(me.x, me.z), rise = (ground(me.x + dx * .45, me.z + dz * .45) - g0) / .45, k = rise > 1.2 ? .3 : rise > .5 ? .75 : 1; let x = me.x + dx * me.v * k * dt, z = me.z + dz * me.v * k * dt; [x, z] = solid(x, z); x = clamp(x, X0 + 3, X1 - 3); z = clamp(z, Z0 + 3, Z1 - 3); me.climb = rise > 1.2;
      if (ground(x, z) > .25 || ground(x, z) > g0) { me.x = x; me.z = z; } else me.v = 0; /* the river is too deep */
      const u = body.userData, c = Math.min(3.4, me.v / ((.5 + .3 * clamp((me.v - 2.2) / 3, 0, 1)) / .56)); u.step += c * dt; if ((u.foot || 0) !== Math.floor(u.step * 2)) { u.foot = Math.floor(u.step * 2); }
    } else me.climb = false;
    const g = ground(me.x, me.z); if (me.y > g + .05) { me.vy -= 16 * dt; me.y = Math.max(g, me.y + me.vy * dt); if (me.y === g) me.vy = 0; } else { me.vy = 0; me.y += (g - me.y) * Math.min(1, dt * 14); }
  }

  /* ---- your body ---- */
  function show(dt) {
    const o = body, u = o.userData, t = W.t, load = hands(); let p, prop = "";
    if (me.busy) { const b = me.busy; b.t += dt; const k = Math.min(1, b.t / b.len); if (b.k === "lift") { p = M.bend(o, k); if (k > .5 && !b.done) { b.done = true; b.fn(); } if (load && k > .5) prop = "hands"; } else if (b.k === "tip") { prop = "tip"; const h = M.tip(o, k); p = h.p; tipping(o, h, k, b); } if (k >= 1) { if (!b.done && b.fn) b.fn(); me.busy = null; } }
    else if (me.ride) p = M.sit(o, t, 1); else if (talk) p = M.talk(o, t, true); else if (load) { prop = "hands"; p = M.buckets(o, me.v); } else p = me.v > .3 ? M.walk(o, Math.min(6, me.v)) : M.stand(t, o); if (load && talk && !me.busy) { prop = "hands"; p = M.buckets(o, 0); }
    if (prop === "hands") W.pails(o, load.kg / FULL, me.v > .3); else if (prop !== "tip") W.prop(o, ""); M.pose(o, p, Math.min(1, dt * 11)); o.position.set(me.x, me.y, me.z); o.rotation.y += angle(me.a - o.rotation.y) * Math.min(1, dt * 14); if (me.first && !me.v && !talk && !me.busy) me.a += angle(me.yaw + Math.PI - me.a) * Math.min(1, dt * 6);
  }
  /* olives run out of the bucket: into the crates, or into a basket */
  function tipping(o, h, k, b) { W.tipped(o, h, clamp(b.kg / FULL * (1 - (k - .3) / .5), 0, 1)); if (k > .32 && k < .82 && (b.n = (b.n || 0) + 1) % 2 === 0) { V.set(h.x, h.y - .1, h.z + .34); o.localToWorld(V); W.spill(V, Math.sin(o.rotation.y) * .8, Math.cos(o.rotation.y) * .8, me.y + (b.up || .35), b.r, 3); } if (k > .3 && !b.snd) { b.snd = 1; play("pick"); } }
  function empty(up, fn) { const l = hands(); me.busy = { k: "tip", t: 0, len: 2.4, kg: l.kg, r: l.r, up, fn }; me.v = 0; }
  const putDown = () => { const l = hands(); if (!l) return; const a = me.a, x = me.x + Math.sin(a) * .8, z = me.z + Math.cos(a) * .8; S.setDown(x, z, rowAt(x, z), l); S.s.hands = null; W.beat = 0; };

  /* ---- what is in front of you ---- */
  function look() {
    const s = S.s, l = hands(), out = [], fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), add = (x, z, r, w, o) => { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d > r) return; const f = d < .5 ? 1 : (dx * fx + dz * fz) / d; if (f < -.1 && d > 1.3) return; out.push({ ...o, x, z, s: d * (1.6 - .6 * f) + w }); };
    if (me.ride) return { k: "off", txt: "Get off" };
    for (const w of s.workers) { const o = W.people.get(w.id); if (o && o.visible) add(o.position.x, o.position.z, w.st === "drive" ? 3.6 : REACH, 0, { k: "person", id: w.id, txt: w.st === "nap" ? `Wake ${w.name}` : `Talk to ${w.name}` }); }
    for (const q of s.seek) { const o = W.seekers.get(q.id); if (o && o.visible) add(o.position.x, o.position.z, REACH, 0, { k: "seek", id: q.id, txt: `Talk to ${q.name}` }); } for (const f of s.folk) add(f.x, f.z, 2.4, .8, { k: "folk", id: f.id, txt: "Say hello" }); s.kids.forEach((k, i) => { if (k.day >= KID.born && W.kids[i].visible) add(k.x, k.z, 3, 0, { k: "kid", id: k.id, txt: `Talk to ${k.name}` }); });
    if (l) add(CRATES[0], CRATES[1], 4.2, -1.5, { k: "crates", txt: "Empty the buckets into the crates" }); else for (const b of s.buckets) add(b.x, b.z, 2.5, -.4, { k: "bucket", txt: `Take the buckets, ${Math.round(b.kg)} kg` });
    for (const r of s.rides) { const o = W.rides.get(r.id); if (!o) continue; const ol = RIDE[r.kind].job === "olives", stand = !r.speed; if (l && ol && stand && r.load < RIDE[r.kind].cap - 1) add(o.position.x, o.position.z, 3.6, -1, { k: "fill", id: r.id, txt: r.kind === "donkey" ? `Fill ${r.name}'s baskets` : `Fill the trailer` }); else if (!l && r.by && r.kind !== "donkey") add(o.position.x, o.position.z, 4.2, .6, { k: "ride", id: r.id, txt: `Ride along with ${r.name[0].toLowerCase() + r.name.slice(1)}` }); else if (!l) add(o.position.x, o.position.z, 3, 1, { k: "see", o: { t: "ride", id: r.id }, txt: `Look at ${r.kind === "donkey" ? r.name : r.name[0].toLowerCase() + r.name.slice(1)}` }); }
    if (!l) for (let i = 0; i < SLOTS; i++) { const q = W.slots[i], t = s.trees[i]; if (Math.abs(q.x - me.x) > 5 || Math.abs(q.z - me.z) > 5) continue; if (t && !t.by && t.kg > 4 && t.r > .3) add(q.x, q.z, 4, .9, { k: "tree", id: i, txt: "Beat this tree" }); else if (t) add(q.x, q.z, 3, 2, { k: "see", o: { t: "tree", id: i }, txt: "Look at the tree" }); else if (s.terr.includes(q.k)) add(q.x, q.z, 2.6, 1.6, { k: "plant", id: i, txt: `Plant a tree here, ${eur(SAPLING, 0)}` }); }
    const P = { own: 6.5, stable: 5, house: 5, shed: 5, mill: 6.5, coop: 7, shop: 4.6, super: 6.5, blue: 4.8, school: 5.2, family: 5, manor: 5.8, market: 4 }, N = { own: "your own press", stable: "the stable", house: "the quinta", shed: "the shed", mill: "the mill", coop: "the cooperative", shop: "the corner shop", super: "the supermarket", blue: "the blue house", school: "the old school", family: "the family house", manor: "the manor", market: "the market" }; for (const k in P) add(PLACE[k][0], PLACE[k][1], P[k], 3, { k: "see", o: { t: "place", id: k }, txt: `Look at ${N[k]}` });
    const row = rowAt(me.x, me.z); if (!l && row >= 0 && !s.terr.includes(row)) out.push({ k: "see", o: { t: "terrace", id: row }, txt: "Look at this terrace", s: 9 }); return out.sort((a, b) => a.s - b.s)[0] || null;
  }
  function use() {
    if (!me.on || me.busy || me.paused) return; if (talk) return choose(0); const n = near; if (!n) return; const s = S.s; if (n.x !== undefined && n.k !== "see") { me.a = Math.atan2(n.x - me.x, n.z - me.z); me.v = 0; }
    if (n.k === "person") { const w = s.workers.find(w => w.id === n.id); if (!w) return; if (w.st === "nap") { S.wake(w.id); S.feel(w, -.03); play("whack"); return open(w, "worker", "What? Where? I was only looking for a net."); } open(w, "worker"); } else if (n.k === "seek") { const q = s.seek.find(q => q.id === n.id); if (q) open(q, "seek"); } else if (n.k === "folk") { const f = s.folk.find(f => f.id === n.id); if (f) open(f, "folk"); } else if (n.k === "kid") { const k = s.kids.find(k => k.id === n.id); if (k) open(k, "kid"); }
    else if (n.k === "bucket") me.busy = { k: "lift", t: 0, len: .9, fn: () => { const l = S.grab(me.x, me.z); if (l) { s.hands = l; W.beat = 0; play("pick"); } } };
    else if (n.k === "crates") { me.a = Math.PI; empty(.35, () => { const l = hands(); S.toPile(l.kg, l.r); s.hands = null; W.beat = 0; S.cheer("carry", .3); play("sell"); say(`${Math.round(l.kg)} kg in the crates. The carriers saw it and walk faster for a while.`); }); } else if (n.k === "fill") empty(n.up || 1, () => { const l = hands(), r = s.rides.find(r => r.id === n.id); if (!r) return; S.fillRide(r.id, l); if (l.kg < .3) s.hands = null; play("sell"); });
    else if (n.k === "ride") { me.ride = n.id; me.v = 0; } else if (n.k === "off") getOff(); else if (n.k === "tree" || n.k === "market") { me.paused = true; W.eye = null; W.size(); body.visible = false; free(); $("walk").hidden = true; begin(n.k, n.id); if (!c.joined()) back(); } else if (n.k === "plant") c.ACT.plantat(n.id); else if (n.k === "see") { free(); pickOut(n.o); play("up"); } nearAt = 0;
  }
  function getOff() { const o = W.rides.get(me.ride); me.ride = 0; if (o) { me.x = o.position.x + Math.cos(o.rotation.y) * 2.2; me.z = o.position.z - Math.sin(o.rotation.y) * 2.2; me.y = ground(me.x, me.z); } }
  /* after beating a tree you stand next to it again */
  function back() { me.paused = false; S.boss(true); body.visible = true; $("walk").hidden = false; shown = ""; eye(true); }

  /* ---- talking ---- */
  function open(w, k, txt) {
    talk = { w, k, step: "", txt: txt || hello(w, k) }; S.talking = w.id; free(); play("note"); draw(); const o = who(); if (o) me.aim = Math.atan2(me.x - o.position.x, me.z - o.position.z) + (me.first ? 0 : .62);
  }
  const who = () => talk.k === "worker" ? W.people.get(talk.w.id) : talk.k === "seek" ? W.seekers.get(talk.w.id) : talk.k === "folk" ? W.crowd.get(talk.w.id) : null;
  function bye() { if (!talk) return; talk = null; S.talking = 0; $("talk").hidden = true; me.aim = undefined; }
  function hello(w, k) {
    if (k === "seek") return `${w.about} Looking for work, yes. ${eur(w.wage, 0)} a day.`; if (k === "folk") return w.st === "leave" && w.has ? "I just bought some. My kitchen smells of it already." : pick(STRANGER); if (k === "kid") return S.kidAge(w) < 5 ? "…" : pick(["Catch me!", "When can I help?", "The donkey bit my hat."]);
    const m = S.mood(w); if (m < .42) return pick(SOUR); if (m > .85 && Math.random() < .6) return pick(GLAD); return pick(HELLO[w.name] || HELLO[w.kid ? "kid" : w.kind] || HELLO.local);
  }
  function options() {
    const { w, k, step } = talk; if (k === "seek") { if (step === "job") return [...["pick", "carry", "drive", "sell"].map(j => [`${JOBS[j].name} <i>${"●".repeat(Math.round(w.skill[JOBS[j].skill]))}${"○".repeat(5 - Math.round(w.skill[JOBS[j].skill]))}</i>`, () => take(j)]), ["Let me think about it.", () => say2("Take your time. I am here all day.")]]; const no = S.why(w); return [[no ? no : `Come and work for me.${FOLK[w.kind].fee ? ` <i>${eur(FOLK[w.kind].fee, 0)} first</i>` : ""}`, () => { talk.step = "job"; talk.txt = "Good. What should I do?"; }, !!no], ["Not today.", bye]]; }
    if (k === "folk") return [...(w.st === "stroll" || w.st === "leave" && !w.has ? [["Come and try my oil.", () => { if (w.st === "leave") { w.st = "come"; w.called = 1; } else S.call(w.id); say2(pick(["Why not?", "Only a small bottle, then.", "If it is as good as they say."])); }]] : []), ["Good day.", bye]]; if (k === "kid") return [["Play nicely.", bye]];
    if (step === "gone") return [["Goodbye.", bye]]; if (step === "job") return [...Object.keys(JOBS).filter(j => j !== w.job && (!JOBS[j].kid || w.kid) && (j !== "press" || S.s.ownPress)).map(j => [`${JOBS[j].name} <i>${"●".repeat(Math.round(w.skill[JOBS[j].skill]))}${"○".repeat(5 - Math.round(w.skill[JOBS[j].skill]))}</i>`, () => { S.setJob(w.id, j); talk.step = ""; say2(pick(["Good, a change.", "All right, I will do that.", "If you think I can."])); }]), ["Stay with what you do.", () => { talk.step = ""; }]];
    if (step === "fire") return [["Yes. Take your things.", () => { const n = w.name; S.fire(w.id); play("whack"); talk.step = "gone"; talk.txt = pick(GONE); say(`${n} no longer works for you. The others saw it.`); }], ["No, stay.", () => { talk.step = ""; talk.txt = "You scared me."; }]];
    const rd = w.st === "drive" && S.s.rides.find(r => r.id === w.ride && r.kind !== "donkey");
    return [...(rd ? [["Can I ride along?", () => { bye(); me.ride = rd.id; me.v = 0; if (hands()) putDown(); }]] : []), ["Well done.", () => { const r = S.thank(w.id); say2(pick(r === "again" ? ENOUGH : THANKS)); play("award"); }], ["Work harder!", () => { const r = S.harder(w.id); say2(pick(r === "again" ? AGAIN : r === "angry" ? ANGRY : PUSHED)); play("whack"); }], ["Do something else.", () => { talk.step = "job"; talk.txt = "What do you want me to do?"; }], ...(w.kid ? [] : [["Here is a raise. <i>€2 a day more</i>", () => { S.raise(w.id); say2(pick(RICHER)); play("sell"); }]]), ...(w.kind === "family" ? [] : [["I am letting you go.", () => { talk.step = "fire"; talk.txt = S.mood(w) > .6 ? "Me? But I like it here." : "Are you serious?"; }]]), ["Carry on.", bye]];
  }
  const say2 = t => { if (talk) { talk.txt = t; talk.step = ""; } };
  function take(j) { const q = S.hire(talk.w.id, j); if (!q) return say2("Something is in the way."); play("buy"); talk = { w: q, k: "worker", step: "gone", txt: pick(["Then I start right away.", "You will see, I am worth it.", "Good. Where are the nets?"]) }; S.talking = q.id; say(`${q.name} works for you now and ${JOBS[j].name.toLowerCase()}.`); }
  function choose(i) { if (!talk) return; const o = talk.o[i]; if (!o || o[2]) return; o[1](); draw(); }
  function draw() {
    const el = $("talk"); if (!talk) { el.hidden = true; return; } const { w, k, step } = talk; talk.o = options(); const known = k === "worker" || k === "seek", mine = k === "worker" && step !== "gone", m = mine ? S.mood(w) : 0;
    el.innerHTML = `<header>${known ? `<img class="pic" src="${face(w)}" alt="">` : ""}<div><b>${esc(known || k === "kid" ? w.name : "Somebody from the village")}</b><span>${mine ? `<u id="tdo">${doing(w)}</u> ${w.kid ? "Your child" : `${eur(S.wage(w))} a day`}, ${moodWord(m)}${w.push > S.s.t ? ", hurrying" : ""}.` : k === "seek" ? `${FOLK[w.kind].name}, ${w.age}` : k === "kid" ? S.kidAge(w) + " years old" : ""}</span>${mine ? `<i class="bar ${m < .42 ? "out" : ""}"><u style="width:${m * 100}%"></u></i>` : ""}</div><button class="x" data-t="x" aria-label="Close">×</button></header><p>${esc(talk.txt)}</p><div class="opts">${talk.o.map((o, i) => `<button data-t="${i}" ${o[2] ? "disabled" : ""}>${touch ? "" : `<kbd>${i + 1}</kbd>`}<span>${o[0]}</span></button>`).join("")}</div>`; el.hidden = false;
  }
  $("talk").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; if (b.dataset.t === "x") bye(); else choose(+b.dataset.t); });

  /* ---- buttons, keys and fingers ---- */
  function ui() {
    if (!me.on || me.paused) return; const l = hands(), txt = talk || me.busy ? "" : near ? near.txt : "", h = [me.first, txt, l ? Math.round(l.kg) : 0, talk ? 1 : 0].join("|"); if (h === shown) return; shown = h;
    $("wbar").innerHTML = `<div class="seg"><button data-w="third" class="${me.first ? "" : "on"}">Third person</button><button data-w="first" class="${me.first ? "on" : ""}">First person</button></div><button class="btn quiet" data-w="stop">Back to the map</button>`;
    $("wdo").innerHTML = `${txt ? `<button class="btn" data-w="use">${touch ? "" : "<kbd>E</kbd>"}${esc(txt)}</button>` : ""}${l && !talk && !me.busy ? `<button class="btn quiet" data-w="down">${touch ? "" : "<kbd>Q</kbd>"}Put down ${Math.round(l.kg)} kg</button>` : ""}`; $("whelp").hidden = !!(txt || l || talk || touch || me.told);
  }
  $("walk").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (!b) return; const k = b.dataset.w; if (k === "third") view(false); else if (k === "first") view(true); else if (k === "stop") stop(); else if (k === "use") use(); else if (k === "down") putDown(); b.blur(); });
  const pad = $("stick"), knob = pad.firstElementChild; function lever(e) { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; knob.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; }
  pad.addEventListener("pointerdown", e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } lever(e); }); pad.addEventListener("pointermove", e => { if (stick) lever(e); }); for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, () => { stick = null; knob.style.transform = ""; });
  const turn = (dx, dy) => { me.yaw -= dx * .0045; me.pitch = clamp(me.pitch + dy * .0038, me.first ? -1.25 : -.35, me.first ? 1.3 : 1.25); };
  document.addEventListener("pointerlockchange", () => { locked = !!document.pointerLockElement; }); document.addEventListener("mousemove", e => { if (locked && me.on && !talk) turn(e.movementX, e.movementY); });

  return {
    get on() { return !!me.on && !me.paused; }, get open() { return !!me.on; }, me, start, stop, use, view, choose, look, get talk() { return talk; }, get near() { return near; },
    /* a finger or the mouse on the picture */
    down(e) { looking = { id: e.pointerId, x: e.offsetX, y: e.offsetY, m: 0, t: performance.now() }; }, move(e) { if (!looking || looking.id !== e.pointerId || locked) return; const dx = e.offsetX - looking.x, dy = e.offsetY - looking.y; looking.m += Math.hypot(dx, dy); looking.x = e.offsetX; looking.y = e.offsetY; turn(dx * (touch ? 1.5 : 1.2), dy * (touch ? 1.4 : 1.2)); },
    up(e) { const l = looking; looking = null; if (!l || l.m > 8) return; if (e.pointerType === "mouse" && !locked && !talk && $("card").hidden) { try { const p = $("view").requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (x) { /* dragging works too */ } if (!me.told) { me.told = 1; shown = ""; } return; } if (!talk) use(); },
    wheel(e) { if (!me.first) { me.d = clamp(me.d * Math.exp(e.deltaY * .0012), 2.6, 16); if (me.d < 2.7 && e.deltaY < 0) { view(true); me.d = 3.4; } } else if (e.deltaY > 0) view(false); },
    key(e, down) { const k = e.key.toLowerCase(); if (!down) { delete key[k]; return false; } if (talk) { if (k === "escape") { bye(); return true; } if (/^[1-9]$/.test(k)) { choose(+k - 1); return true; } if (k === "e" || k === "enter") return true; return false; } if (k === "e") { if (!e.repeat) use(); return true; } if (k === "q") { if (hands() && !me.busy) putDown(); return true; } if (k === "v") { view(!me.first); return true; } if (k === "escape") { if (!$("card").hidden) pickOut(null); else stop(); return true; } if (/^(arrow|[wasd]$|shift)/.test(k)) { key[k] = 1; if (!me.told) { me.told = 1; shown = ""; } return true; } return false; }, clear() { for (const k in key) delete key[k]; },
    step(dt) {
      if (!me.on) return; if (me.paused) { if (!c.joined()) back(); else return; }
      if (talk) { const w = talk.w, list = { worker: S.s.workers, seek: S.s.seek, folk: S.s.folk, kid: S.s.kids }[talk.k], o = talk.k === "worker" ? W.people.get(w.id) : talk.k === "seek" ? W.seekers.get(w.id) : talk.k === "folk" ? W.crowd.get(w.id) : null; if (o && talk.step !== "gone") { me.a = Math.atan2(o.position.x - me.x, o.position.z - me.z); w.look = angle(me.a + Math.PI); if (Math.hypot(o.position.x - me.x, o.position.z - me.z) > 9) bye(); } else if (talk.step !== "gone" && !list.includes(w)) bye(); if (talk && $("tdo")) { const d = doing(w); if ($("tdo").textContent !== d) $("tdo").textContent = d; } }
      if (talk && me.aim !== undefined) { me.yaw += angle(me.aim - me.yaw) * Math.min(1, dt * 5); me.pitch += ((me.first ? .26 : .14) - me.pitch) * Math.min(1, dt * 5); }
      if (me.ride) { const r = S.s.rides.find(r => r.id === me.ride), o = r && W.rides.get(r.id); if (!r || !o || !r.by) getOff(); else { const a = o.rotation.y, [b, h] = { tractor: [3.6, 1.05], ape: [1, 1.15], van: [.6, 2.05] }[r.kind] || [0, 1.5]; me.yaw += angle(a - (me.ra === undefined ? a : me.ra)); me.ra = a; me.x = o.position.x - Math.sin(a) * b; me.z = o.position.z - Math.cos(a) * b; me.y = o.position.y + h; me.a = a; body.rotation.y = a; } } else { me.ra = undefined; move(dt); }
      show(dt); eye(); nearAt -= dt; if (nearAt < 0) { nearAt = .12; near = look(); ui(); }
    }
  };
}
