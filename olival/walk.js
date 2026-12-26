/* Olival: you, in your own farm, seen from behind your shoulder or through your own eyes. You talk to everybody,
   take buckets and carry them, load carts and donkeys, ride and drive them, and walk into the buildings. */
import * as T from "./three.full.js?v=364";
import * as M from "./people.js?v=364";
import * as D from "./models.js?v=364";
import { hold as holdReins } from "./donkey.js?v=364";
import { keepers } from "./npc.js?v=364";
import { tapper } from "./tap.js?v=364";
import { by, both, kb, legend } from "./input.js?v=364";
import { pad as GP } from "./pad.js?v=364";
import { hints } from "./hints.js?v=364";
import { menus } from "./menu.js?v=364";
import { carried } from "./carry.js?v=364";
import { pair } from "./harvest/fingers.js?h=120";
import { JOBS, LINE, FOLK, RIDE, KG, SAPLING, KID, STAMINA } from "./sim.js?v=364";
import { WEB } from "./folk.js?v=364";
import { TER, LANE, PLACE, X0, X1, Z0, Z1, SLOTS, bend, level, height, onRoad, foot as ground, wallAt, wallFoot, along, broad, BROAD, road as roadAt } from "./map.js?v=364";
import { cab } from "./cars.js?v=364";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)], angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const FULL = 20, REACH = 2.9;
/* the crates at the loading place, where buckets are emptied */
const CRATES = [PLACE.load[0] + 3.2, PLACE.load[1] - 3.4];

/* how each of them drives: top speed, how fast it gets there, how fast it turns, how much it minds rough ground */
const DRIVE = { donkey: [9, 6, 2.7, .92], tractor: [13, 5, 1.7, .85], pickup: [30, 10, 1.9, .55], ape: [20, 8, 2.2, .5], van: [26, 8, 1.7, .5], banger: [19, 6, 2, .5], jeep: [30, 11, 2, .86], truck: [22, 5, 1.35, .5], sport: [44, 17, 2.1, .34] };
/* where you sit: [x, height, z], and where your eyes are when you look through them */
const SEAT = { donkey: [0, 1.16, -.12], tractor: [0, .92, -.5] }, EYES = { donkey: [2.75, -.1], tractor: [2.3, -.3], pickup: [2.02, .75], ape: [2, .9], van: [1.98, 1.3], jeep: [2.1, .4], banger: [1.72, 0], truck: [2.7, 2.2], sport: [1.35, -.1] };
/* half width, half length, and how far the middle lies behind */
const BODY = { donkey: [.45, .9, 0], tractor: [.95, 3.1, -1.5], pickup: [.82, 2.2, 0], ape: [.7, 1.5, 0], van: [.9, 2.1, 0], jeep: [.92, 2.2, 0], banger: [.74, 1.6, 0], truck: [1.1, 3.3, -.1], sport: [.86, 2, 0] };
/* walking with 0, 1, 2, 3 or 4 buckets */
const REIN = [new T.Vector3(), new T.Vector3()], PACE = [2.4, 2.3, 2.1, 1.8, 1.5], RUN = [9.4, 6, 4.1, 2.4, 1.8];

/* the ground you stand on; the road also carries you over the bridge */
export { ground };
/* the terrace under your feet, or -1 */
const rowAt = (x, z) => { if (x > LANE - 3 || x < TER.x0 - 3) return -1; const k = Math.floor((TER.z - (z - bend(x))) / TER.step); return k >= 0 && k < TER.n ? level(k) : -1; };

/* ---- what people say ---- */
const HELLO = {
  "Avó Maria": ["Have you eaten? You look thin.", "I sold oil here before you were born. Stand up straight.", "Smile at them first, then name the price."], "Avô António": ["The donkey knows the way. I only walk next to it.", "In my day we carried everything on our heads.", "Do not hurry the donkey. The donkey hurries nobody."],
  young: ["Is there signal up here?", "Everybody I know has left already.", "One day I live in a flat with a lift."], mover: ["I had forgotten how quiet it is.", "In the city nobody says good morning.", "Same trees. I am the one who changed."], city: ["No traffic. I could get used to it.", "My shoes are ruined, but I like it.", "Where is the nearest bakery? Down there? Oh."],
  drunk: ["Is it lunch already?", "I was only resting my eyes, boss.", "This tree and I go back a long way."], wwoof: ["This is so much better than school.", "Do you have oat milk?", "My hands hurt, but in a good way."], season: ["Good trees. I have seen worse.", "Next month I am in Italy.", "We start early, we finish early."], pro: ["You could prune these trees harder.", "I keep a list of what I would change.", "Clean nets, clean oil."], local: ["Good olives this year, if the rain waits.", "My cousin asked how the farm is going.", "You can see the whole river from up here."], kid: ["Can I drive the tractor?", "I did three trees, I counted.", "Avó said I am doing well."]
};
const GLAD = ["A good day, boss. Everything goes by itself.", "I like it here, you know.", "Look at that view. And I get paid for it."], SOUR = ["What is it now?", "My back says no.", "I am working, as you can see.", "Other farms are looking for people too."];
const PUSHED = ["All right, all right. Faster.", "If you say so.", "Fine. But I will feel this tomorrow."], ANGRY = ["One more word and I am gone.", "Do it yourself, then.", "I am not your donkey."], AGAIN = ["You said that already.", "I am going as fast as I can!"], THANKS = ["Thank you. That is nice to hear.", "Finally somebody noticed.", "Obrigado, boss."], ENOUGH = ["You said that this morning.", "Thank you, but now let me work."], RICHER = ["Two euros more! You will not regret it.", "Now we are talking."], GONE = ["Then find somebody better.", "I see. Good luck with your trees.", "Fine. The tavern is nicer anyway."];
const STRANGER = ["Bom dia!", "What a view you have up here.", "Is it true that you came back from the city for this?", "My grandmother puts your oil on everything.", "I am only looking."];
export const moodWord = m => m > .85 ? "very happy" : m > .62 ? "content" : m > .42 ? "tired of it" : m > .25 ? "unhappy" : "about to leave";

export function walker(c) {
  const { S, W, $, say, play, begin, pickOut, face, doing, eur, esc, ACT } = c, V = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3();
  const me = { on: 0, first: false, x: 0, z: 0, y: 0, vy: 0, a: 0, yaw: 0, pitch: .2, v: 0, s: 1, d: 6.2, ride: 0, busy: null, paused: false, room: "", still: 9 }; let body = null, talk = null, near = null, more = null, nearAt = 0, nearGone = 0, shown = "", stick = null, stickId = null, looking = null, locked = false;
  const you = () => S.s.workers.find(w => w.name === "You"), hands = () => S.s.hands || null, box = () => S.s.box || null, count = () => { const l = hands(); return l ? Math.min(4, Math.ceil(l.kg / 10 - .02)) : box() ? 1 : 0; }, the = r => r.kind === "donkey" || !/^The /.test(r.name) ? r.name : "the" + r.name.slice(3), ridden = () => me.ride ? S.s.rides.find(r => r.id === me.ride) : null;
  const key = {}, pedal = { gas: 0, brake: 0, left: 0, right: 0 }, handsOff = [];
  const K = keepers({ S, W, ACT, eur, say, hands, the, CRATES, sound: play, bye: () => bye(), empty: () => { S.s.hands = null; }, box, crate: from => { bye(); crate(from); }, rest: c.rest, see: o => pickOut(o), begin: (k, x) => { bye(); play_(k, x); }, take: r => lift(() => { const l = hands(), x = Math.min(10, r.load, 40 - (l ? l.kg : 0)); r.load -= x; S.s.hands = { kg: x + (l ? l.kg : 0), r: r.ripe }; }), shift: (a, b) => { bye(); shift(a, b); } });

  /* ---- point and click: the third way to play, see tap.js. It holds while you are on foot; in a vehicle you drive as always ---- */
  const T_ = tapper({ S, W, me, floor: (x, z) => floor(x, z), solid: (...a) => solid(...a), list: how => look(how), fire: n => { near = n; use(); }, hands: () => !!(hands() || box()), say, tags: $("tags") }), H_ = hints({ W, me, box: $("walk") }), PITCH = .88, LOW = .5, STEEP = 1.45; let tilt = PITCH; try { tilt = clamp(+localStorage.getItem("olival:tilt") || PITCH, LOW, STEEP); } catch (e) { /* not kept */ }
  /* how steeply you look down in the view from above, the same next time */
  const lean = v => { tilt = clamp(v, LOW, STEEP); try { localStorage.setItem("olival:tilt", tilt.toFixed(3)); } catch (e) { /* no room */ } };
  const dress = () => { document.body.classList.toggle("taps", !!me.tap); document.body.classList.toggle("holds", !!me.hold); document.querySelector("#mapbox header b").textContent = by.pad ? `${GP.label("ls")} move · ${GP.label("a")} ${me.tap ? "walk there" : "mark"} · D-Pad zoom` : `${by.touch ? "Tap" : "Click"} a place to ${me.tap ? "walk there" : "mark it"}`; };
  /* three ways to play. From above (me.tap, and me.hold with it) you keep the finger down to go that way, also in a vehicle, or tap a place to go there */
  let edge = 0; const MODES = { hold: "From above", third: "Third person", first: "First person" }, way = () => me.tap ? "hold" : me.first ? "first" : "third", TOLD = {}, far = () => me.td || (W.w < W.h ? 38 : 28);
  /* from above north is up, but you can turn the view: two fingers, or the right mouse button. The button that appears then (or R) puts it back */
  const north = () => { if (!me.tap || !me.turn) return; me.turn = 0; play("up"); };
  /* walking and driving each remember the view you chose last; before that both are views from behind. (At a tree the harvest has its own, through your eyes.) */
  const views = { walk: "third", ride: "third" }; try { const l = JSON.parse(localStorage.getItem("olival:views") || "{}"); for (const k in views) if (MODES[l[k]]) views[k] = l[k]; } catch (e) { /* not kept */ }
  const keepView = () => { views[me.ride ? "ride" : "walk"] = way(); try { localStorage.setItem("olival:views", JSON.stringify(views)); } catch (e) { /* no room */ } };
  /* getting on, getting off or beginning: the view that belongs there, without a word */
  const usual = () => { const m = views[me.ride ? "ride" : "walk"]; if (m !== way()) sees(m); };
  function sees(m) {
    const was = me.tap; me.hold = me.tap = m === "hold"; me.turn = 0; T_.stop(); T_.hold(null); dress(); if (me.tap) { free(); letGo(); for (const f of handsOff) f(); me.yaw = 0; me.pitch = tilt; } else if (was) me.yaw = angle(me.a + Math.PI); view(m === "first"); if (m === "third") me.pitch = .2;
  }
  function mode(m) {
    me.hold = me.tap = m === "hold"; me.turn = 0; T_.stop(); T_.hold(null); dress(); if (me.tap) { free(); letGo(); for (const f of handsOff) f(); }
    say(TOLD[m] ? MODES[m] : { third: MODES.third, first: MODES.first, hold: by.pad ? "From above: you see the farm around you." : `From above: hold ${by.touch ? "" : "the mouse button "}where you want to go, or ${by.touch ? "tap" : "click"} a place to go there.` }[m]); TOLD[m] = 1; view(m === "first"); if (m === "third") me.pitch = .2; keepView();
  }
  /* ---- where you are ---- */
  function start() {
    const w = you(), at = S.s.me; if (at) { me.x = at.x; me.z = at.z; me.a = at.a; } else if (w && w.st !== "home" && w.st !== "drive" && w.st !== "boss") { me.x = w.x; me.z = w.z; me.a = w.a; } else { me.x = PLACE.house[0] + 1; me.z = PLACE.house[1] + 9.2; me.a = 2.85; }
    S.boss(true); if (!body) { if (S.s.look) M.dress(null, S.s.look); body = M.person("You"); W.scene.add(body); } size(); me.on = 1; me.y = ground(me.x, me.z); me.yaw = angle(me.a + Math.PI); me.pitch = .2; me.ride = 0; usual(); me.busy = null; me.paused = false; body.visible = true; body.rotation.y = me.a; document.body.classList.add("walking"); $("walk").hidden = false; shown = ""; pickOut(null); eye(true);
  }
  /* João is a boy in the first part of the story */ const size = () => { const k = S.s.story && S.s.story.on ? .76 : 1; body.scale.setScalar(k); body.userData.size = k; };
  /* the mouse belongs to the camera in first and third person, as long as nothing is open that needs a pointer */
  const wants = () => $("fold").hidden && (c.looks() || !!me.on && !me.paused && !me.sky && !me.tap && !by.touch && !by.pad && !document.body.matches(".sheeted, .joined, .phoning, .flying, .film") && $("scene").hidden && $("mapbox").hidden && !$("cloudbox"));
  const X_ = menus({ $, view: $("view"), wants, close: id => { /* Q does what the button marked Q says, not only shut the words */ if (id === "talk") { if (talk && talk.o) choose(talk.o.length - 1); else bye(true); } else c.shut(id); } }), free = () => X_.free();
  /* in a talk you see the face of the other one from near, past João. Not where leaves would hang in the picture */
  function nearby(o, face) {
    const s = W.shot; if (!o || !face || me.first || me.ride || me.paused || document.body.matches(".film") || s && !s.talk) { if (s && s.talk) { W.shot = null; W.ease(.55); } return; } if (!s || s.id !== talk.w.id) {
      const dx = me.x - face[0], dz = me.z - face[2], l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), d = talk.left ? 2.3 : 2.6, tw = me.room ? [] : W.twigs(face[0], face[2], 6), turn = me.aim !== undefined && angle(me.aim - a) < 0 ? -1 : 1;
      for (const off of [.5, -.5, .75, -.75]) { const b = a + off * turn, x = face[0] + Math.sin(b) * d, z = face[2] + Math.cos(b) * d, y = Math.max(face[1] + (me.room === "bank" ? .3 : .06), me.room ? 0 : ground(x, z) + .5); if (tw.length && [.35, .6, .8, 1].some(k => W.leafy(tw, face[0] + (x - face[0]) * k, face[1] + (y - face[1]) * k, face[2] + (z - face[2]) * k))) continue;
        W.ease(.7); W.shot = { talk: 1, id: talk.w.id, room: me.room, from: [x, y, z], at: face.slice(), p: new T.Vector3(x, y, z), l: new T.Vector3(...face), dx: x - face[0], dz: z - face[2] }; return; }
      return; }
    /* whoever walks on is followed */ s.at = face.slice(); s.from[0] = face[0] + s.dx; s.from[2] = face[2] + s.dz;
  }
  /* the car as its driver sees it (cab() in cars.js): only through your own eyes; the car itself then just throws its shadow */
  const CABS = new Map(); let inCab = null;
  function cabin(r) {
    const o = r && me.first && !talk && !(W.mix && W.mix.t < W.mix.s * .7) && W.rides.get(r.id); let C = o && CABS.get(o); if (o && C === undefined) { let h = null; o.traverse(q => { h = h || q.userData.hull; }); C = h && h.screen ? cab(h) : null; CABS.set(o, C); if (C) W.scene.add(C.g); }
    if (inCab && inCab.o !== o) { C_.ghost(inCab.o, false); inCab.C.g.visible = false; inCab = null; } if (C && !inCab) { inCab = { o, C }; C.g.visible = true; C_.ghost(o, true); } return C || null;
  }
  function eye(now) {
    const o = talk && who(), at = o ? o.position : talk && !me.first && !me.ride ? me : null; /* at the mirror or on the phone you look at yourself */
    const e = W.eye || (W.eye = {}), was = e.first, r = ridden(), q = r && EYES[r.kind]; Object.assign(e, { x: me.x, y: me.y - (me.low || 0), z: me.z, yaw: me.yaw, pitch: me.pitch, d: talk ? Math.min(me.d, o && o.userData && o.userData.face ? 2.5 : (talk.top < W.h * .45 || talk.left) && !me.ride ? 3.3 : 5) : r && me.hold ? far() * (r.kind === "donkey" ? 1 : 1.12) + Math.abs(me.v) * .5 : r && r.kind !== "donkey" ? me.d * 1.45 + Math.abs(me.v) * .09 : me.tap ? far() : me.d, talk: !!talk, ahead: r && me.hold ? me.v * .3 : 0, dir: me.a, tap: !!me.tap && !talk && (!r || me.hold) && (!me.busy || me.busy.k !== "sleep"), face: at ? [at.x, (at.y === undefined ? ground(at.x, at.z) : at.y) + (o && o.userData && o.userData.face || 1.75), at.z] : null, top: talk ? talk.top : 0, left: talk ? talk.left : 0, first: me.first, room: me.room, drive: r ? 1.9 : 0, fovBoost: r && r.kind !== "donkey" ? clamp(Math.abs(me.v) / 30, 0, 1) * 9 : 0, h: r ? q[0] : (1.83 + (body.userData.p[1] - .935)) * body.userData.size });
    nearby(o, e.face);
    const C = cabin(r); if (r && me.first) { const E = C ? C.eye : [0, ...q], S = Math.sin(r.free.a), K = Math.cos(r.free.a); e.x += S * E[2] + K * E[0]; e.z += K * E[2] - S * E[0]; e.y = r.free.y; if (C) e.h = E[1]; } e.cab = C && { C, a: r.free.a, tilt: (r.free.tilt || 0) * .6, roll: (r.free.roll || 0) * .6, wheel: me.wheel || 0 }; if (now || was !== me.first) { W.size(); W.dirty = true; } body.userData.bones[2].scale.setScalar(me.first && !(W.mix && W.mix.t < W.mix.s * .7) ? .001 : body.userData.head || 1); body.visible = r && !SEAT[r.kind] ? false : me.first ? !r : (e.now || 9) > 1.25;
  }
  function view(f) { me.first = f; if (!f) me.pitch = clamp(me.pitch, -.2, 1.1); shown = ""; ui(); }
  const jump = () => { if (me.climb || me.ride || talk || me.busy || me.vy || count() > 2 || me.y > floor(me.x, me.z) + .1) return; me.vy = count() || S.winded ? 4.4 : 6.6; S.tire(STAMINA.jump); c.step("land", 5); };
  const inRoom = () => { for (const k in W.rooms) if (W.rooms[k].holds(me.x, me.z) && (k !== "own" || S.s.ownPress)) return k; return ""; };
  const floor = (x, z) => { let g = ground(x, z); for (const k in W.rooms) { const r = W.rooms[k]; if ((k !== "own" || S.s.ownPress) && r.holds(x, z, .3)) g = Math.max(g, r.y + .05); } return g; };

  /* ---- walking ---- */
  function solid(x, z, r = .5, trunk = 0, still = false) { /* walls and trunks push you aside; still leaves out whoever moves */
    /* so do people */ if (!me.ride && !still) for (const m of [W.people, W.crowd, W.seekers, W.hosts]) if (m) for (const o of m.values()) { if (!o.visible || Math.abs(o.position.y - me.y) > 1.6) continue; const dx = x - o.position.x, dz = z - o.position.z, d = Math.hypot(dx, dz); if (d < .62) { const q = d > .01 ? .62 / d : 0; x = o.position.x + (q ? dx * q : .62); z = o.position.z + dz * q; } }
    for (const [bx, bz, ry, hw, hd, , id, only] of W.solid) { if (only || (id === "own" && !S.s.ownPress) || (typeof id === "string" && id.startsWith("stall") && +id.slice(5) >= S.s.market.stalls)) continue; const dx = x - bx, dz = z - bz; if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue; const c = Math.cos(ry), s = Math.sin(ry); let lx = dx * c - dz * s, lz = dx * s + dz * c; const q = id ? Math.min(r, .42) : r, ox = hw + q - Math.abs(lx), oz = hd + q - Math.abs(lz); if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; x = bx + lx * c + lz * s; z = bz - lx * s + lz * c; } }
    /* carts, vehicles and road traffic are solid too */
    for (const v of S.s.rides) { const o = v.id !== me.ride && W.rides.get(v.id); if (!o || still && v.by > 0) continue; const p = o.position, dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 5.5 || Math.abs(dz) > 5.5) continue; const a = o.rotation.y, c = Math.cos(a), s = Math.sin(a), b = BODY[v.kind]; let lx = dx * c - dz * s, lz = dx * s + dz * c - b[2]; const q = Math.min(r, .5), ox = b[0] + q - Math.abs(lx), oz = b[1] + q - Math.abs(lz); if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; lz += b[2]; x = p.x + lx * c + lz * s; z = p.z - lx * s + lz * c; } }
    if (W.cars && !still) for (const o of W.cars) { if (o.userData.thin) continue; const p = o.position, dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 4.5 || Math.abs(dz) > 4.5) continue; const a = o.rotation.y, c = Math.cos(a), s = Math.sin(a); let lx = dx * c - dz * s, lz = dx * s + dz * c; const q = Math.min(r, .55), ox = .65 + q - Math.abs(lx), oz = 1.25 + q - Math.abs(lz); if (ox > 0 && oz > 0) { if (ox < oz) lx += Math.sign(lx || 1) * ox; else lz += Math.sign(lz || 1) * oz; x = p.x + lx * c + lz * s; z = p.z - lx * s + lz * c; } }
    for (const i in S.s.trees) { const q = W.slots[i], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = .4 + trunk + .55 * S.s.trees[i].age; if (d < m && d > .001) { x = q.x + dx / d * m; z = q.z + dz / d * m; } } return [x, z];
  }
  W.clear = (x, z) => solid(x, z, .28, 0, true); W.mate = me;
  /* a terrace wall is too high to walk up: it keeps you at arm's length, so that you never stand inside the stones */
  function wall(x, z) { for (let pass = 0; pass < 2; pass++) { const g = floor(x, z); for (let i = 0; i < 8; i++) { const a = i * .7854, dx = Math.sin(a), dz = Math.cos(a); for (const l of [.38, .76, 1.1]) if (floor(x + dx * l, z + dz * l) - g > .75 + l * .3) { x -= dx * (1.18 - l) * .48; z -= dz * (1.18 - l) * .48; break; } } } return [x, z]; }
  /* how fast you walk or run without a load, for the harvest: the same legs */
  const pace = (run, dt) => { const r = run && !S.winded; if (r) S.tire(STAMINA.run * (S.owns("boots") ? .67 : 1) * dt); return (r ? RUN : PACE)[0] * fit(); };
  const input = () => {
    if (by.pad && !$("fold").hidden) return [0, 0]; /* the stick is choosing something */
    let f = 0, s = 0; if (key.w || key.arrowup) f++; if (key.s || key.arrowdown) f--; if (key.d || key.arrowright) s++; if (key.a || key.arrowleft) s--;
    if (stick) { f = -stick.y; s = stick.x; }
    if (!f && !s && T_.held) return [T_.held.f, T_.held.s];
    if (me.ride) {
      if (pedal.gas) f = Math.max(f, 1); if (pedal.brake) f = pedal.gas ? 1 : -1; /* both thumbs of the right side at once: the handbrake */ s += pedal.right - pedal.left;
      if (GP.on) {
        const trig = GP.rt - GP.lt;
        if (Math.abs(trig) > .01) f = trig;
        else if (!f && Math.abs(GP.ly) > .35 && Math.abs(GP.ly) > Math.abs(GP.lx) * .8) f = -GP.ly; /* steering a little crookedly is neither gas nor brake */
        if (!s && Math.abs(GP.lx) > .01) s = GP.lx;
      }
    } else {
      if (!f && !s && GP.on && Math.hypot(GP.lx, GP.ly) > .01) { f = -GP.ly; s = GP.lx; }
      else if (!f && !s && T_.on) return T_.input();
    }
    return [f, s];
  };
  /* a night in your bed makes you quick, a night outside less so, and no sleep at all makes you slow */
  const fit = () => { const q = S.lastNight; return q === "none" ? .82 : (q === "bed" ? 1.15 : 1) * (S.s.ate === S.day ? 1.06 : 1); };
  const late = () => S.hour > 19.5 || S.hour < 5.5;
  /* ---- over the terrace walls: they are chest high, so walk against one and you put your hands on top and climb over ---- */
  const GAP = .43;
  /* the wall in front of you when you stand below it */
  function wallBy() { const x = me.x, u = (TER.z - (me.z - bend(x))) / TER.step - .855; if (x < TER.x0 - 2 || x > LANE - 4 || me.room) return null; const k = Math.ceil(u); if (k < -1 || k >= TER.n || (k - u) * TER.step > 1.75) return null; const z = wallAt(k, x, 0).z, top = floor(x, z - .7), low = floor(x, z + .3); return top - low > .8 && Math.abs(me.y - low) < 1.6 ? { k, top: top - wallFoot(k), low: low - wallFoot(k) } : null; }
  function takeHold(q) {
    if (count() || box()) { if (!me.toldHands) { me.toldHands = 1; say("You need both hands to climb. Put down what you carry first."); } return false; }
    me.climb = { k: q.k, x: me.x, h0: clamp(me.y - wallFoot(q.k), q.low, q.top), top: q.top, t: 0, on: 0 }; me.v = me.vy = 0; me.grab = 0; me.bank = 0; shown = ""; nearAt = 0; c.step("stone", 2); GP.rumble(35, .28, .22); S.tire(STAMINA.climb * (S.owns("boots") ? .67 : 1)); return true;
  }
  const soft = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function climbing(dt) {
    const b = me.climb; b.on += dt; me.still += dt; b.t = Math.min(1, b.t + dt / .8); const t = b.t; b.h = b.h0 + (b.top - b.h0) * soft(t / .72); b.in = soft((t - .38) / .62) * (GAP + 1);
    const w = wallAt(b.k, b.x, b.h), k = b.on < .3 ? 1 - Math.exp(-dt * 12) : 1, o = GAP - b.in; me.x += (w.x + w.nx * o - me.x) * k; me.z += (w.z + w.nz * o - me.z) * k; me.y += (wallFoot(b.k) + b.h - me.y) * k; me.a += angle(Math.atan2(-w.nx, -w.nz) - me.a) * Math.min(1, dt * 14); me.v = 0;
    if (t >= 1) { me.y = floor(me.x, me.z); me.climb = null; me.grab = 0; shown = ""; nearAt = 0; c.step("grass", 3); }
  }
  /* hands on top of the wall, then one foot after the other */
  function scaling(o) {
    const b = me.climb, T = b.t, ca = Math.cos(me.a), a = o.rotation.y, cs = Math.cos(a), sn = Math.sin(a);
    return M.scale([0, 1, 2, 3].map(i => {
      const hand = i < 2, sg = (i % 2 ? 1 : -1) * (ca < 0 ? -1 : 1), on = hand ? soft(T / .2) : soft((T - (i === 2 ? .3 : .55)) / .28), x = b.x + sg * (hand ? .3 : .15), h = hand ? b.h0 + 1 + (b.top + .02 - b.h0 - 1) * on : b.h0 + .1 + (b.top - b.h0) * on + Math.sin(on * Math.PI) * .16, out = hand ? .3 - .42 * on : .4 - (i === 2 ? 1 : 1.18) * on;
      const w = wallAt(b.k, x, h), dx = w.x + w.nx * out - me.x, dz = w.z + w.nz * out - me.z, p = [dx * cs - dz * sn, wallFoot(b.k) + h - me.y, dx * sn + dz * cs];
      if (T > .62 && hand) { const r = soft((T - .62) / .38), sd = i ? 1 : -1; p[0] += (sd * .3 - p[0]) * r; p[1] += (.95 - p[1]) * r; p[2] += (.1 - p[2]) * r; } return p; }), 0, Math.sin(T * Math.PI) * .6);
  }
  function move(dt) {
    if (me.climb) return climbing(dt);
    const [f, s] = input(), l = Math.hypot(f, s), ask = key.shift || GP.sprint || (stick && stick.run) || (T_.on && T_.go.run && !T_.go.wall) || (T_.held && T_.held.run), n = count(), run = ask && !S.winded, want = talk || me.busy || l < .12 ? 0 : (run ? RUN : PACE)[n] * fit() * Math.min(1, l), v0 = me.v; let turn = 0;
    if (want && by.pad) H_.did(run ? "run" : "walk", dt * 1.6);
    pad.classList.toggle("sprint", !!stick && run && !!want); const x0 = me.x, z0 = me.z, y0 = floor(me.x, me.z);
    if (l > .12 && want) { const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), dir = Math.atan2(fx * f - fz * s, fz * f + fx * s), da = angle(dir - me.a); me.a += da * Math.min(1, dt * 11); me.bank = (me.bank || 0) + (clamp(da, -1, 1) * clamp((me.v - 3) / 5, 0, 1) - (me.bank || 0)) * Math.min(1, dt * 8);
      /* whoever runs cannot turn on the spot: brakes first, and goes round in a small arc */ const fast = clamp((me.v - 2.6) / 4, 0, 1), dg = me.v < .3 ? 0 : angle(dir - me.go); turn = fast * clamp((Math.abs(dg) - .8) / 1.6, 0, 1); me.go = me.v < .3 ? dir : me.go + dg * Math.min(1, dt * (30 - 18 * fast)); }
    else me.bank = (me.bank || 0) * Math.exp(-dt * 10);
    me.v += (want * (1 - .75 * turn) - me.v) * Math.min(1, dt * (want < me.v ? 11 : 9)); if (me.v < .05) me.v = 0; /* leaning into a start, back when stopping */ me.lean = (me.lean || 0) + (clamp((me.v - v0) / (dt || 1) * .012, -.16, .12) - (me.lean || 0)) * Math.min(1, dt * 9);
    if (me.v) {
      const dx = Math.sin(me.go), dz = Math.cos(me.go), g0 = floor(me.x, me.z), slopeAt = (ax, az) => (floor(me.x + ax * .45, me.z + az * .45) - g0) / .45;
      let mx = dx, mz = dz, rise = slopeAt(dx, dz);
      /* if walking diagonally into a terrace wall or steep cliff, slide smoothly along it */
      if (rise > 1.55) {
        let best = null, bs = -1;
        for (const off of [.7, -.7, 1.15, -1.15]) { const tx = Math.sin(me.go + off), tz = Math.cos(me.go + off), r = slopeAt(tx, tz), sc = Math.cos(off) * (r > 1.55 ? -1 : 1); if (r <= 1.55 && sc > bs) { bs = sc; best = [tx, tz, r]; } }
        if (best) { mx = best[0]; mz = best[1]; rise = best[2]; } else { mx = mz = 0; }
      }
      const k = rise > 1.55 ? 0 : rise > .5 ? .78 : 1; let x = me.x + mx * me.v * k * dt, z = me.z + mz * me.v * k * dt; [x, z] = solid(x, z); if (!me.room) [x, z] = wall(x, z); x = clamp(x, X0 + 3, X1 - 3); z = clamp(z, Z0 + 3, Z1 - 3);
      if (floor(x, z) > .25 || floor(x, z) > g0) { me.x = x; me.z = z; } else me.v = 0; /* the river is too deep */
      /* the legs go as fast as the ground passes, not as fast as you push against a wall */ me.s += (Math.min(1, Math.hypot(me.x - x0, me.z - z0) / (dt || 1) / (me.v || 1)) - me.s) * Math.min(1, dt * 14); const u = body.userData, st0 = Math.floor(u.step * 2); u.step += M.paces(me.v * me.s) / u.size * dt;
      /* every time a foot comes down: sound, visible footprint on earth/grass, and sprint dust puff */
      const st1 = Math.floor(u.step * 2);
      if (me.y < floor(me.x, me.z) + .12 && st1 !== st0 && me.v > .5) {
        c.step(me.room ? me.room === "coop" || me.room === "garage" || me.room === "stand" ? "stone" : "wood" : W.paved(me.x, me.z) ? "stone" : onRoad(me.x, me.z).d < 2.7 + broad(along(me.x, me.z)) * BROAD ? "road" : "grass", me.v);
        if (!me.room) {
          W.stepPrint(me.x, me.z, me.go, st1 % 2 ? 1 : -1, "boot", M.landing(me.v));
          if (me.v > 5.2) W.puff(me.x - Math.sin(me.a) * .25, me.y + .1, me.z - Math.cos(me.a) * .25, .16);
        }
      }
    }
    /* pushing against a terrace wall for a moment, or jumping at it: you climb over */
    if (l > .5 && want) { const q = wallBy(), w = q && wallAt(q.k, me.x, 0); if (q && -(Math.sin(me.go) * w.nx + Math.cos(me.go) * w.nz) > .7) { me.grab = (me.grab || 0) + dt * (me.y > floor(me.x, me.z) + .3 ? 4 : 1); if (me.grab > .1 && takeHold(q)) return; } else me.grab = Math.min(0, (me.grab || 0) + dt); } else me.grab = Math.min(0, (me.grab || 0) + dt);
    /* running costs stamina: more with buckets, more uphill, less downhill. Walking, standing and sitting give it back */
    const far = Math.hypot(me.x - x0, me.z - z0), climb = far > .001 ? clamp((floor(me.x, me.z) - y0) / far, -.4, 1) : 0;
    if (run && want && far > .001) { S.tire(STAMINA.run * (S.owns("boots") ? .67 : 1) * (1 + .3 * n) * (1 + climb) * dt); if (S.winded) { play("no"); if (!me.toldTired) { me.toldTired = 1; say("You are out of breath. Walk or stand still for a moment."); } } }
    else if (!me.busy || me.busy.k !== "hack") S.recover(me.v > .3 ? (n > 2 ? 1 : 4) : 9, dt);
    const g = floor(me.x, me.z); if (me.vy > 0 || me.y > g + .05) { me.vy -= 17 * dt; me.y = Math.max(g, me.y + me.vy * dt); if (me.y === g) { if (me.vy < -2.5) { c.step(me.room ? "wood" : "land", 7); GP.rumble(45, .32, .38); me.land = clamp(-me.vy / 8.5, .25, 1); if (!me.room) { W.stepPrint(me.x, me.z, me.a, -1, "boot"); W.stepPrint(me.x, me.z, me.a, 1, "boot"); W.puff(me.x, me.y + .12, me.z, .26); } } me.vy = 0; } } else { me.vy = 0; me.y += (g - me.y) * Math.min(1, dt * 14); }
    if (me.land > 0) me.land = Math.max(0, me.land - dt * 4.2);
  }

  /* ---- riding and driving ---- */
  function mount(r) {
    if (hands() || box()) return say(`Put the ${box() ? "bottles" : "buckets"} down first, or load them.`); const o = W.rides.get(r.id); if (!o) return; if (!r.free) r.free = { x: o.position.x, z: o.position.z, a: o.rotation.y, v: 0 }; S.takeRide(r.id); Object.assign(r.free, { v: 0, y: o.position.y }); me.hop = { t: 0, len: r.kind === "donkey" ? .85 : .7, on: 1, x: me.x, y: me.y, z: me.z, a: body.rotation.y }; W.ease(.6); me.ride = r.id; usual(); me.v = 0; me.still = 9; me.room = ""; play("drive"); shown = "";
    letGo(); me.wheel = 0; me.halt = 0; me.swing = 0; me.ra = undefined; if (!me.toldDrive) { me.toldDrive = 1; say(by.pad ? `${GP.label("rt")} to go, ${GP.label("lt")} to brake, ${GP.label("ls")} to steer, ${GP.label("b")} to get off.` : !by.touch ? "W to go, S to brake, A and D to turn, Space for the handbrake, Q to get off." : me.hold ? "Hold your finger where you want to go. Further away is faster, just behind you is backward." : "Left and right on the left side, forward and backward on the right side."); }
  }
  const horn = () => { const r = ridden(); if (!r) return; play(r.kind === "donkey" ? "bray" : "horn"); GP.rumble(r.kind === "donkey" ? 65 : 40, .25, .2); if (r.kind === "donkey") r.brayAt = W.t; for (const w of S.s.workers) if (w.st === "nap" && Math.hypot(w.x - me.x, w.z - me.z) < 18) { S.wake(w.id); say(`${w.name} is awake again.`); } };
  function getOff() {
    for (const f of handsOff) f(); me.wheel = 0;
    const r = ridden(); me.ride = 0; usual(); shown = ""; c.motor(); c.skid(0); if (!r || !r.free) return; me.hop = { t: 0, len: r.kind === "donkey" ? .7 : .6, x: me.x, y: me.y, z: me.z, a: me.a, kind: r.kind }; W.ease(.5); const f = r.free, w = r.kind === "donkey" ? 1.15 : 1.7; /* out of the door on the left or right; if a wall is there, wherever you can walk on from */ const back = r.kind === "donkey" ? 1.4 : 3.1, C = Math.cos(f.a), D = Math.sin(f.a), y0 = ground(f.x, f.z), to = c.goal && c.goal(), far = to ? Math.hypot(to[0] - f.x, to[1] - f.z) : 99; /* and rather on the side of where you are going */ let best = null; for (const [s, l, cost] of [[1, 0, 0], [-1, 0, .1], [1, -1, .7], [-1, -1, .7], [0, -1.2, .8], [1, 1, .9], [-1, 1, .9], [0, 1.2, 1]]) { const x = f.x + C * w * s + D * back * l, z = f.z - D * w * s + C * back * l, [sx, sz] = solid(x, z); let d = cost + (z < f.z ? .3 : 0) + (far < 40 ? .4 * (Math.hypot(to[0] - x, to[1] - z) - far) : 0) + Math.hypot(sx - x, sz - z) * 2 + Math.abs(ground(x, z) - y0); for (let k = 0; k < 8; k++) { const px = sx + Math.cos(k * .785) * 1.1, pz = sz + Math.sin(k * .785) * 1.1, [qx, qz] = solid(px, pz); if (Math.hypot(qx - px, qz - pz) > .15 || Math.abs(ground(px, pz) - ground(sx, sz)) > 1) d += .28; } if (!best || d < best[2]) best = [sx, sz, d]; } me.x = best[0]; me.z = best[1]; me.y = ground(me.x, me.z); me.a = f.a; me.v = 0; f.v = 0; S.parkRide(r); r.speed = 0;
  }
  /* a wall met at an angle turns the car along it and takes some speed, the more the steeper, instead of stopping it dead. by: how far to turn until you go along it */
  function graze(f, by, dt) { const k = Math.min(1, Math.abs(by) / 1.1), first = !(f.hit > 0); if (first && k > .3 && Math.abs(f.v) > 5) { play("whack"); GP.rumble(60, .25 + .3 * k, .3 + .3 * k); } f.v *= (first ? 1 - .55 * k * k : 1) * Math.exp(-dt * (.5 + 3 * k)); f.hit = .3; f.a += clamp(by, -dt * 5, dt * 5); f.side = 0; }
  function drive(dt) {
    S.recover(6, dt);
    const r = ridden(); if (!r) return getOff(); const f = r.free, [top, acc, turn, rough] = DRIVE[r.kind]; let [g, s] = me.busy ? [0, 0] : input(); if (Math.abs(g) < .15) g = 0; if (Math.abs(s) < .12) s = 0;
    /* a button is pressed or not, but a wheel turns: it goes over quickly, gently at high speed, and comes back faster */
    me.wheel = me.wheel || 0; { const to = s * (r.kind === "donkey" ? 1 : 1 - .4 * clamp(Math.abs(f.v) / 30, 0, 1)), go = (Math.abs(to) < Math.abs(me.wheel) || to * me.wheel < 0 ? 7 : 3.6) * dt; me.wheel += clamp(to - me.wheel, -go, go); s = me.wheel; }
    /* backward: a moving car stops first, stands for a blink and then goes backwards */
    if (g < 0) { if (f.v > .3) me.halt = .15; else if (me.halt > 0) { me.halt -= dt; f.v = 0; g = 0; } } else me.halt = 0;
    /* the handbrake: straight on it stops you, in a bend the back swings out and you slide round */ const car = r.kind !== "donkey", hand = (key[" "] || GP.held(0) || pedal.gas && pedal.brake) && Math.abs(f.v) > .1, slide = hand && car && Math.abs(s) > .15 && f.v > 6, fly = car && f.airT > .12; if (hand && !fly) { f.v *= Math.pow(slide ? .5 : .04, dt); if (!slide) g = 0; }
    const on = onRoad(f.x, f.z), s0 = along(f.x, f.z), road = on.d < 3.4 + broad(s0) * BROAD, fx = Math.sin(f.a), fz = Math.cos(f.a), y0 = ground(f.x, f.z), hill = (ground(f.x + fx * 1.2, f.z + fz * 1.2) - y0) / 1.2, load = r.load / RIDE[r.kind].cap, max = top * (road ? 1 : rough) * (1 - .14 * load) * clamp(1 - hill * .55, .35, 1.12);
    /* on the road and heading along it: with your hands off the wheel it follows the bends on your side of the road, and with your foot down it slows for a bend in time. As soon as you steer it is all yours */
    me.steered = Math.abs(s) > .3 ? .9 : (me.steered || 0) - dt; let pull = 0, most = max; if (road && !on.street && f.v > 2.5 && !me.busy && !hand && !fly) {
      const q = roadAt(s0), c = fx * q.dx + fz * q.dz, w = Math.sign(c); if (Math.abs(c) > .72) {
        const A = roadAt(s0 + w * (4 + f.v * .42)), own = (f.x - q.x) * -q.dz + (f.z - q.z) * q.dx, o = own + clamp(w * 1.25 - own, -1.1, 1.1); /* over to your own side, a little at a time */ const e = angle(Math.atan2(A.x - A.dz * o - f.x, A.z + A.dx * o - f.z) - f.a); pull = clamp(e * 4.4, -2.6, 2.6) * clamp(1 - Math.abs(s) / .45, 0, 1); /* half as much while you have just steered yourself: a turn of your own should not feel like braking */ if (Math.abs(e) > .22) { const own = me.steered > 0; most = Math.min(most, Math.max(own ? 9 : 5, (own ? 17 : 11) / (.4 + Math.abs(e) * 2.6))); }
        if (r.kind !== "donkey") for (const t of [.25, .6, .95, 1.3]) { const a = roadAt(s0 + w * f.v * t), b = roadAt(s0 + w * (f.v * t + 7)), k = Math.acos(clamp(a.dx * b.dx + a.dz * b.dz, -1, 1)) / 7; if (k > .008) most = Math.min(most, Math.max(6.5, Math.sqrt(11 / k)) + t * 3); }
      }
    }
    /* and it keeps behind whoever drives in front of you, until you pull out to overtake. In every street too, not only where it finds the way itself */
    if ((road || on.street) && f.v > 2.5 && !me.busy && !hand && !fly) {
      const wide = Math.abs(s) < .3 ? 1.5 : 1.25, behind = (o, v) => { const dx = o.position.x - f.x, dz = o.position.z - f.z, l = dx * fx + dz * fz; if (l > 1 && l < 8 + f.v * 2 && Math.abs(dx * fz - dz * fx) < wide) most = Math.min(most, Math.max(0, v * Math.cos(o.rotation.y - f.a)) + Math.sqrt(Math.max(0, l - 5.4) * acc * 1.6)); };
      /* small corrections do not switch this off (keys and the buttons on a phone know no small ones), turning out does */
      for (const o of W.cars || []) if (!o.userData.thin) behind(o, o.userData.now || 0); for (const v of S.s.rides) { const o = v.id !== r.id && W.rides.get(v.id); if (o) behind(o, v.speed || 0); }
    }
    const prevV = f.v; if (f.hit > 0) f.hit -= dt; if (f.v > 4) f.nose = 0;
    /* the old hatchback coughs and stops for a moment, then it starts again */
    if (r.kind === "banger") { if (f.dead > 0) { f.dead -= dt; g = 0; if ((me.fume = (me.fume || 0) - dt) < 0) { me.fume = .16; W.smoke(f.x + Math.sin(f.a) * 1.5, f.y + 1, f.z + Math.cos(f.a) * 1.5, .3); } if (f.dead <= 0) play("drive"); } else if (f.v > 5 && (f.cough = (f.cough === undefined ? 14 : f.cough) - dt) < 0) { f.cough = 18 + Math.random() * 30; f.dead = 1.5; play("whack"); if (!me.toldCough) { me.toldCough = 1; say("It coughed and stopped. Give it a moment, it starts again."); } } }
    if (g > 0 && f.v > -.1) f.v += f.v > most * g ? -Math.min((f.v - most * g) * 7, acc * 2.4) * dt : Math.min(most * g - f.v, acc) * dt * .95; else if (g < 0 && f.v > .3) f.v -= acc * 2.6 * dt; else if (g < 0) f.v += (Math.max(-top * .3, -4) - f.v) * dt * 2; else if (g > 0) f.v += acc * 2.4 * dt; else f.v *= Math.pow(r.kind === "donkey" ? .08 : .34, dt); if (!g && Math.abs(f.v) < .12) f.v = 0;
    const bite = r.kind === "donkey" ? .45 + .55 * clamp(Math.abs(f.v) / 3, 0, 1) : clamp(Math.abs(f.v) / 4.5, 0, 1) * (1 - .35 * clamp(f.v / 18, 0, 1)); const dA = -(s * turn * (slide ? 1.5 : 1) * (f.v < -.1 ? -1 : 1) - pull) * bite * dt * (fly ? .25 : 1); f.a += dA;
    /* tyres hold only so much: whoever turns in goes on sideways for a moment, a little on the road, more on earth, a lot with the handbrake. f.side: metres a second to the side */
    if (car) { const c = Math.cos(dA), q = Math.sin(dA), v = f.v, u = f.side || 0; f.v = v * c + u * q; f.side = (u * c - v * q) * Math.exp(-dt * (fly ? 0 : hand ? 1.5 : pull ? 14 : road ? 8 : 4.5)); if (Math.abs(f.side) < .02 || Math.abs(f.v) < .5) f.side = 0; } const skid = fly ? 0 : Math.abs(f.side || 0); if (pull) s = clamp(s - pull / turn, -1, 1); /* the wheel and the body show it too */
    /* smooth steering angle & dynamic suspension pitch/roll */
    f.steer = (f.steer || 0) + (-s * .44 - (f.steer || 0)) * Math.min(1, dt * 10);
    const dv = dt > .001 ? clamp((f.v - prevV) / dt / 18, -1, 1) : 0;
    f.pitchDyn = (f.pitchDyn || 0) + (-dv * (r.kind === "donkey" ? .02 : .065) - (f.pitchDyn || 0)) * Math.min(1, dt * 8);
    f.rollDyn = (f.rollDyn || 0) + (s * clamp(f.v / top, -.5, 1) * (r.kind === "donkey" ? .03 : .11) - (f.rollDyn || 0)) * Math.min(1, dt * 7);
    if (f.v) {
      const w = Math.sign(f.v), dx = Math.sin(f.a), dz = Math.cos(f.a), n = r.kind === "donkey" ? .9 : 1.7, rad = r.kind === "donkey" ? .6 : 1.02;
      const step = ground(f.x + dx * w * n, f.z + dz * w * n) - y0;
      /* a terrace wall is too high for wheels, also where the ground before it helps */ const edge = Math.max(...[.3, .65, 1].map(q => Math.abs(ground(f.x + dx * w * n * q, f.z + dz * w * n * q) - ground(f.x + dx * w * (n * q - .45), f.z + dz * w * (n * q - .45)))));
      if (step > n * .92 || step < -n * 1.05 || edge > .7) {
        /* along the terrace wall if there is a way past it, otherwise it bumps back */
        const open = a => { const X = Math.sin(a) * w, Z = Math.cos(a) * w, q = d => ground(f.x + X * d, f.z + Z * d); return Math.abs(q(n) - y0) < n * .8 && [.3, .65, 1].every(d => Math.abs(q(n * d) - q(n * d - .45)) < .6); }, by = [.3, -.3, .6, -.6, .9, -.9, 1.2, -1.2].find(a => open(f.a + a));
        if (by === undefined) { if (Math.abs(f.v) > 5) { play("whack"); GP.rumble(85, .5, .65); } f.v *= -.22; if (Math.abs(f.v) < .4) f.v = 0; } else graze(f, by, dt);
      }
      const vx = f.x + (dx * f.v + dz * (f.side || 0)) * dt, vz = f.z + (dz * f.v - dx * (f.side || 0)) * dt;
      /* check both leading and trailing halves so long vehicles never clip corners */
      let [x, z] = solid(vx + dx * w * n * .5, vz + dz * w * n * .5, rad, .3); x -= dx * w * n * .5; z -= dz * w * n * .5;
      [x, z] = solid(x - dx * w * n * .45, z - dz * w * n * .45, rad * .9, .25); x += dx * w * n * .45; z += dz * w * n * .45;
      const px = x - vx, pz = z - vz, push = Math.hypot(px, pz);
      if (push > .015) {
        /* slide smoothly along walls/guardrails on glancing hits, only brake hard on head-on impacts */
        const nx = px / push, nz = pz / push, headOn = Math.max(0, -(dx * w * nx + dz * w * nz));
        if (headOn > .55 && push > .08 && Math.abs(f.v) > 5.5) { play("whack"); GP.rumble(85, .5, .65); }
        const side = w * (dx * nz - dz * nx), wall = [.5, -.45].some(q => { const X = vx + dx * w * n * q, Z = vz + dz * w * n * q, [a, b] = solid(X, Z, rad, .3, true); return Math.hypot(a - X, b - Z) > .01; }); /* only what stands still turns the car, not somebody in front of it */ if (wall && headOn < .97) graze(f, Math.asin(headOn) * (side > 0 ? -1 : 1), dt); else if (wall && w > 0 && (Math.abs(s) > .15 || g > 0 && (f.nose = (f.nose || 0) + dt * 4) > .35)) { /* straight into it: you choose the side with the wheel, and with your foot down it turns to the side of the road after a moment */
          const q = roadAt(along(f.x, f.z)); graze(f, 1.3 * (Math.abs(s) > .15 ? -Math.sign(s) : Math.sign(angle(Math.atan2(q.x - f.x, q.z - f.z) - f.a)) || 1), dt); f.v = Math.max(f.v, 1.2);
        }
        else f.v *= Math.max(0, 1 - headOn * .65) * Math.pow(.45, dt * 3);
      }
      x = clamp(x, X0 + 4, X1 - 4); z = clamp(z, Z0 + 4, Z1 - 4);
      if (ground(x, z) < .3) f.v = 0; else { const m = Math.hypot(x - f.x, z - f.z), d = RIDE[r.kind]; f.x = x; f.z = z; if (d.fuel && m) { const e = m * d.fuel * (.8 + .4 * load) * 1.7; r.fuel += e; S.pay("fuel", e); } }
    }
    /* what you hear and what you leave behind: hoofprints, tire tracks, and dirt dust */
    if (r.kind === "donkey") {
      const du = W.rides.get(r.id), hn = du ? du.userData.hoofs : 0; if (f.v && hn !== me.hoof) { me.hoof = hn; c.step(W.paved(f.x, f.z) ? "clop" : "hoof", 5); me.hs = -(me.hs || 1); W.stepPrint(f.x - Math.sin(f.a) * .5, f.z - Math.cos(f.a) * .5, f.a, me.hs, "hoof"); }
    } else {
      const q = Math.abs(f.v) / top; c.motor(r.kind, clamp(q, 0, 1), Math.abs(g)); c.skid(clamp((skid - 1.8) / 5, 0, 1), W.paved(f.x, f.z)); if (skid > 2.4) { GP.rumble(60, .05, .16); if ((me.skidT = (me.skidT || 0) - dt) < 0) { me.skidT = .05; for (const s of [-.7, .7]) W.puff(f.x - Math.sin(f.a) * 1.4 + Math.cos(f.a) * s, f.y + .2, f.z - Math.cos(f.a) * 1.4 - Math.sin(f.a) * s, .2 + Math.min(8, skid) * .04); } }
      /* the tread of the back wheels, piece after piece without gaps, however fast you go */
      if (Math.abs(f.v) > .3) { const w = { tractor: .86, ape: .6, van: .7 }[r.kind] || .68, back = r.kind === "tractor" ? 3.1 : 1.15, sx = Math.sin(f.a), cx = Math.cos(f.a); me.tr = (me.tr || 0) + Math.abs(f.v) * dt; for (; me.tr > .75; me.tr -= .75) for (const q of [-1, 1]) W.stepPrint(f.x - sx * (back + Math.sign(f.v) * me.tr), f.z - cx * (back + Math.sign(f.v) * me.tr), f.a, q * w / .68, "tire"); }
      if (Math.abs(f.v) > 3 && !road && (me.dust = (me.dust || 0) - dt * Math.abs(f.v)) < 0) { me.dust = .9; for (const s of [-.7, .7]) W.puff(f.x - Math.sin(f.a) * 1.5 + Math.cos(f.a) * s, f.y + .25, f.z - Math.cos(f.a) * 1.5 - Math.sin(f.a) * s, .22 + Math.min(18, Math.abs(f.v)) * .016); }
    }
    const h = (a, b) => ground(f.x + Math.sin(f.a) * a + Math.cos(f.a) * b, f.z + Math.cos(f.a) * a - Math.sin(f.a) * b), k = Math.min(1, dt * (fly ? 1.5 : 10)); let y = ground(f.x, f.z) + .02;
    /* fast over the top of a hill the wheels leave the road for a moment */
    if (car && dt > 0) { f.vg = (f.vg || 0) + (clamp((y - (f.gy === undefined ? y : f.gy)) / dt, -14, 14) - (f.vg || 0)) * Math.min(1, dt * 12); f.gy = y; if (Math.abs(f.v) < 9 || f.hy === undefined || Math.abs(f.hy - y) > 6) { f.hy = y; f.vy = f.vg; f.airT = 0; } else { f.vy -= 15 * dt; f.hy += f.vy * dt; if (f.hy <= y) { const hit = f.vg - f.vy; if (f.airT > .25 && hit > 2) { c.step("land", 8); GP.rumble(90, clamp(hit / 12, .2, .7), .5); f.pitchDyn = (f.pitchDyn || 0) + clamp(hit * .012, 0, .1); for (const s of [-.8, .8]) W.puff(f.x + Math.cos(f.a) * s, y + .15, f.z - Math.sin(f.a) * s, .35); } f.hy = y; f.vy = f.vg; f.airT = 0; } else { f.airT += dt; y = f.hy; } } }
    f.y = f.y === undefined ? y : f.y + (y - f.y) * Math.min(1, dt * 16); f.tilt = (f.tilt || 0) + (-Math.atan2(h(1.2, 0) - h(-1.2, 0), 2.4) + (f.pitchDyn || 0) - (f.tilt || 0)) * k; f.roll = (f.roll || 0) + (Math.atan2(h(0, .7) - h(0, -.7), 1.4) + (f.rollDyn || 0) - (f.roll || 0)) * k; r.speed = f.v; r.s = 0;
    const q = SEAT[r.kind] || [0, .5, 0]; me.x = f.x + Math.sin(f.a) * q[2]; me.z = f.z + Math.cos(f.a) * q[2]; me.y = f.y + q[1]; me.a = f.a; me.v = f.v; body.rotation.y = f.a;
    me.still += dt; if (me.hold) { /* the view from above does not turn */ } else {
      /* the camera swings in behind you like something with weight: it starts and stops softly, and a bump or going backwards never turns it round. Through your own eyes you also turn along with the ride */
      if (me.first) me.yaw += angle(f.a - (me.ra === undefined ? f.a : me.ra)); const go = me.still > 1.1 && Math.abs(f.v) > .8 ? clamp(angle(f.a + Math.PI + (f.v > 3 ? Math.atan2(f.side || 0, f.v) * .5 : 0) - me.yaw) * (me.first ? 2.2 : 3.6), -2.6, 2.6) : 0;
      me.swing = me.still < .1 ? 0 : (me.swing || 0) + (go - (me.swing || 0)) * (1 - Math.exp(-dt * 9)); me.yaw += me.swing * dt;
    } me.ra = f.a;
  }

  /* ---- four blows with the hoe, and the giestas are gone ---- */
  function hack(i) { const q = W.slots[i], d = Math.hypot(me.x - q.x, me.z - q.z) || 1, a = Math.atan2(q.x - me.x, q.z - me.z); me.v = 0; me.busy = { k: "hack", t: 0, len: 3.5, i, n: 0, x: me.x, z: me.z, tx: q.x - Math.sin(a) * 1.35, tz: q.z - Math.cos(a) * 1.35, a, fn: () => { W.cut = null; S.clear(i); play("up"); W.dirty = true; } }; }
  function hacking(o, b, dt) { const k = clamp((b.t - .3) / 3.1, 0, .9999) * 4, n = Math.floor(k + .26), m = clamp(b.t / .3, 0, 1); me.x = b.x + (b.tx - b.x) * m; me.z = b.z + (b.tz - b.z) * m; me.a = b.a; if (!me.first) { me.yaw += angle(b.a + Math.PI - 1 - me.yaw) * Math.min(1, dt * 2.5); me.still = 0; } if (n > b.n) { b.n = n; b.hit = W.t; S.tire(STAMINA.hoe / 4); play("branch"); c.step("grass", 5); } W.cut = { i: b.i, k: b.n / 4, w: b.hit ? Math.sin((W.t - b.hit) * 30) * Math.exp(-(W.t - b.hit) * 6) : 0 }; W.broom(); const h = M.chop(o, W.t, k % 1); W.held(o, "hoe", D.hoe, h); return h.p; }

  /* ---- going to sleep: outside you lie down where you are, at home you walk to the bed, sit on it and get in ---- */
  const BED = [1.62, -1.32, 2.7], HIGH = .69;
  function lie(bed, fn) { const h = W.rooms.house; me.v = 0; me.busy = { k: "sleep", t: 0, len: 1e9, bed, fn, first: me.first, x: me.x, z: me.z, a: me.a, go: bed ? Math.max(.01, Math.hypot(h.world(...BED)[0] - me.x, h.world(...BED)[1] - me.z) / 1.7) : 0 }; view(false); if (bed) me.pitch = .55; else me.pitch = Math.max(.3, me.pitch); }
  function dozing(o, b, dt) {
    const t = W.t, h = W.rooms.house; let q = b.t - b.go; me.low = b.bed ? 0 : clamp(q / 2, 0, 1) * .75; if (b.up !== undefined) { b.up += dt; q = 3.1 - b.up * 1.25; me.low = b.bed ? 0 : clamp(q / 2, 0, 1) * .75; if (q <= 0) { me.busy = null; h.cover.visible = false; view(b.first); return M.stand(t, o); } }
    if (b.bed) {
      const [sx, sz] = h.world(BED[0], BED[1]), [lx] = h.world(BED[2], 0);
      if (q < 0) { const k = clamp(b.t / b.go, 0, 1), s0 = Math.floor(o.userData.step * 2); me.x = b.x + (sx - b.x) * k; me.z = b.z + (sz - b.z) * k; me.a = Math.atan2(sx - b.x, sz - b.z); o.userData.step += M.paces(1.7) * dt; if (Math.floor(o.userData.step * 2) !== s0) c.step("wood", 1.7); return M.walk(o, 1.7); }
      const s = clamp((q - 1.35) / .9, 0, 1), e = s * s * (3 - 2 * s); me.x = sx + .2 * clamp(q / .5, 0, 1) + (lx - sx - .2) * e; me.z = sz; me.a = -Math.PI / 2 * (1 - e); h.cover.visible = q > 2.3;
    }
    if (!b.bed && b.up === undefined) { me.yaw += angle(b.a + Math.PI - 1.25 - me.yaw) * Math.min(1, dt * 1.6); me.pitch += (.42 - me.pitch) * Math.min(1, dt * 1.6); me.still = 0; }
    if (q > .55 && !b.rus) { b.rus = 1; c.step(b.bed ? "wood" : "grass", 1.6); }
    if (q > 2.7 && !b.done) { b.done = true; b.fn(); }
    return M.doze(o, t, clamp(q / .75, 0, 1) + clamp((q - 1.25) / 1, 0, 1), b.bed ? HIGH : 0);
  }

  /* getting on and off: only the picture takes its time, you can already ride or walk. On: a step to its side, then up and over; off: down beside it, with a soft landing */
  function hopping(dt, o, r) {
    const h = me.hop; if (!h) return null; h.t += dt; const k = h.t / h.len; if (k >= 1 || me.busy || me.climb || h.on && !r || !h.on && r) { if (!h.on && k >= 1) me.land = Math.max(me.land || 0, .7); me.hop = null; return null; }
    const ss = (a, b) => { const q = clamp((k - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); }, mix = (a, b, q) => a + (b - a) * q, u = o.userData;
    if (h.on) { const ride = W.rides.get(r.id), ty = me.y + (r.kind === "donkey" && ride ? ride.userData.bob : 0), C = Math.cos(me.a), D = Math.sin(me.a), w = r.kind === "donkey" ? .62 : 1.2; h.s = h.s || Math.sign((h.x - me.x) * C - (h.z - me.z) * D) || 1; const sx = me.x + C * w * h.s, sz = me.z - D * w * h.s, a = ss(0, .42), b = ss(.36, 1), gy = ground(sx, sz), go = Math.hypot(sx - h.x, sz - h.z); if (k < .4) u.step += dt * 1.6 * Math.min(1, go);
      return { k, x: mix(mix(h.x, sx, a), me.x, b), z: mix(mix(h.z, sz, a), me.z, b), y: mix(mix(h.y, gy, a), ty, b) + Math.sin(b * Math.PI) * .2, a: h.a + angle(me.a - h.a) * ss(.1, .7), p: k < .3 ? (go > .3 ? M.walk(o, 1.6) : M.stand(W.t, o)) : k < .46 ? M.jump(o, 2) : null }; }
    const b = ss(.08, .86); return { k, x: mix(h.x, me.x, b), z: mix(h.z, me.z, b), y: mix(h.y, me.y, ss(.2, .95)) + Math.sin(Math.min(1, k * 1.3) * Math.PI) * .14, a: h.a + angle(me.a - h.a) * b, p: k < .22 ? (h.kind === "donkey" ? M.mount(o, W.t, 0) : M.steer(o, W.t, 1, 0)) : k < .8 ? M.jump(o, -1.5) : null };
  }
  /* ---- your body ---- */
  const C_ = carried(W);
  function show(dt) {
    const o = body, u = o.userData, t = W.t, sp = me.v * me.s, load = hands(), n = load ? count() : 0, r = ridden(); let p, prop = "";
    if (me.busy) { const b = me.busy; b.t += dt; const k = Math.min(1, b.t / b.len); if (b.k === "lift") { p = M.bend(o, k); if (k > .5 && !b.done) { b.done = true; b.fn(); } if (n && k > .5) prop = "hands"; } else if (b.k === "tip") { prop = "tip"; const h = M.tip(o, k); p = h.p; tipping(o, h, k, b); } else if (b.k === "hack") { p = hacking(o, b, dt); prop = "hoe"; } else if (b.k === "sleep") p = dozing(o, b, dt); else if (b.k === "shift") { p = M.toil(o, t * 1.6); shifting(b, dt); } if (b.k === "lift" && box() && k > .5) prop = "twelve"; if (k >= 1) { if (!b.done && b.fn) b.fn(); if (me.busy === b) me.busy = null; shown = ""; } }
    else if (me.climb) p = scaling(o); else if (r) p = r.kind === "donkey" ? M.mount(o, t, me.v) : M.steer(o, t, 1, me.wheel || 0); else if (n) { prop = "hands"; } else if (box()) { prop = "twelve"; if (!me.first || talk) p = M.carryCrate(o, talk ? 0 : sp); else p = sp > .18 ? M.walk(o, sp) : M.stand(t, o); /* your own hands are in carry.js */ } else if (talk) p = talk.w.id === "pc" ? M.toil(o, t * 1.3) : M.talk(o, t, true); else if (me.y > floor(me.x, me.z) + .14) p = M.jump(o, me.vy); else p = sp > .18 ? M.walk(o, sp) : M.stand(t, o);
    if (!me.busy && !me.climb && !r && !n && !box() && !me.first && (talk ? talk.call : c.reading())) { p = M.ring(o, t, !!talk); prop = "cell"; const g = W.prop(o, "cell", D.cell), h = u.hands[1]; g.position.set(h.x, h.y + .05, h.z + (talk ? 0 : .03)); g.rotation.set(talk ? .15 : -.75, talk ? 1.35 : 0, 0); }
    if (prop === "hands") { const v = talk || me.busy ? 0 : sp; if (n > 2) { const g = W.prop(o, "yoke", D.yoke), q = p || M.yoke(o, v); g.position.set(0, 1.52 + (u.p[1] - .93) + (u.low || 0), -.02); g.rotation.z = Math.sin(u.step * 6.283) * .05; g.userData.b.forEach((b, i) => { b.visible = i === 0 || i === 3 || n === 4 || i === 2; b.rotation.x = Math.sin(u.step * 12.566 + i) * (v > .3 ? .1 : .02); b.position.y = -.95 + (v > .3 ? Math.sin(u.step * 12.566 + i) * .03 : 0); }); p = q; } else { p = p || M.buckets(o, v, n); W.pails(o, load.kg / 20, v > .3, n); } } else if (prop === "twelve") W.cratePut(o, box() ? box().ob : 0, me.v > .3); else if (prop !== "tip" && prop !== "hoe" && prop !== "cell") W.prop(o, "");
    /* landing cushion, turn banking, and subtle head-look toward nearby interest */
    if (!me.busy && !r && !me.climb && p) {
      if (me.land > 0) { const sq = Math.sin(me.land * Math.PI); p[1] -= sq * .12; p[3] += sq * .18; p[6] += sq * .12; }
      if (me.bank) p[4] += me.bank * .16; if (me.lean && sp > .1) { p[3] += me.lean; p[6] += me.lean * .4; }
      /* out of breath: bent forward, chest going up and down */
      const puffed = me.v < 1.2 && !n ? clamp(1 - S.stamina / 30, 0, 1) : 0; if (puffed) { p[3] += puffed * (.2 + Math.sin(t * 7) * .035); p[6] += puffed * .12; }
      if (!talk && me.v < 1.2 && near && near.x !== undefined) { const da = clamp(angle(Math.atan2(near.x - me.x, near.z - me.z) - me.a), -.65, .65); p[9] = p[9] * .3 + da * .7; }
    }
    const hop = hopping(dt, o, r); if (hop && hop.p) p = hop.p; W.hero = r ? null : o.position; S.hero = me; if (W.rooms.house.swing(dt, me.x, me.z)) play("creak"); u.nap = me.busy && me.busy.k === "sleep"; /* the feet feel the slope */ M.slope(o, dt, floor, !r && !me.climb && !me.room && !hop && me.y < floor(me.x, me.z) + .14); M.pose(o, p, Math.min(1, dt * 11)); o.position.set(me.x, me.y + (r && r.kind === "donkey" && W.rides.get(r.id) ? W.rides.get(r.id).userData.bob : 0), me.z); if (r) { const f = r.free, q = SEAT[r.kind]; o.rotation.set(f.tilt || 0, me.a, f.roll || 0, "YXZ"); if (q) { /* the seat leans with the vehicle: on a slope it is not straight above the ground point */ const up = o.position.y - (f.y || 0); o.position.set(0, up, q[2]).applyEuler(o.rotation); o.position.x += f.x; o.position.y += f.y || 0; o.position.z += f.z; } } else { o.rotation.x = o.rotation.z = 0; o.rotation.y += angle(me.a - o.rotation.y) * Math.min(1, dt * 14); } if (hop) { o.position.set(hop.x, hop.y, hop.z); if (hop.a !== undefined) o.rotation.set(0, hop.a, 0); } if (r && r.kind === "donkey" && (!hop || hop.k > .75) && W.rides.get(r.id)) { o.updateMatrixWorld(); holdReins(W.rides.get(r.id), [0, 1].map(i => o.localToWorld(REIN[i].copy(u.hands[i])))); } if (me.first && !me.v && !talk && !me.busy && !r) me.a += angle(me.yaw + Math.PI - me.a) * Math.min(1, dt * 6);
    /* the same buckets, as your own eyes see them */ if (me.first && !r && !talk && !me.climb && prop === "twelve") { C_.ghost(u.props.twelve, true); C_.crate(box().ob, { v: me.v, step: u.step }, dt); } else if (me.first && !r && !talk && !me.climb && (prop === "hands" && n || prop === "tip" && me.busy)) { const b = me.busy, tip = prop === "tip" ? clamp(b.t / b.len, 0, 1) : undefined; C_.ghost(u.props[n > 2 && prop === "hands" ? "yoke" : prop], true); C_.show(n, tip === undefined ? load.kg / 20 : clamp(b.kg / FULL * (1 - (tip - .3) / .5), 0, 1), { v: me.v, step: u.step, yaw: me.a + Math.PI }, dt, tip); } else { C_.hide(); for (const k of ["hands", "tip", "yoke", "twelve"]) C_.ghost(u.props[k], false); }
  }
  /* olives run out of the bucket: into the crates, or into a basket */
  function tipping(o, h, k, b) { W.tipped(o, h, clamp(b.kg / FULL * (1 - (k - .3) / .5), 0, 1)); if (k > .32 && k < .82 && (b.n = (b.n || 0) + 1) % 2 === 0) { V.set(h.x, h.y - .1, h.z + .34); o.localToWorld(V); W.spill(V, Math.sin(o.rotation.y) * .8, Math.cos(o.rotation.y) * .8, me.y + (b.up || .35), b.r, 3); } if (k > .3 && !b.snd) { b.snd = 1; play("pick"); } }
  function empty(up, fn) { const l = hands(); me.busy = { k: "tip", t: 0, len: 1.7 + count() * .35, kg: l.kg, r: l.r, up, fn }; me.v = 0; }
  const lift = (fn, snd = "pick") => { me.v = 0; me.busy = { k: "lift", t: 0, len: .9, fn: () => { fn(); W.beat = 0; play(snd); } }; };
  /* bucket after bucket goes over from one cart to another, or to and from the crates */
  function shift(a, b) { const kg = a === "pile" ? Math.min(S.s.pile, S.kgFree(b)) : b === "pile" || b.press ? a.load : Math.min(a.load, S.kgFree(b)); if (kg < .1) return; me.v = 0; me.busy = { k: "shift", t: 0, len: .5 + kg / 22, a, b, at: 0, all: kg, moved: 0, fn: () => { if (b.press) { S.deliver(b.press, a); W.beat = 0; play("sell"); return say(`${Math.round(kg)} kg wait to be pressed. They stand in the crates inside.`); } S.shift(a, b, 999); W.beat = 0; S.s.mine.up = 1; if (b !== "pile") b.mine = 1; play("sell"); say(`${Math.round(kg)} kg moved ${b === "pile" ? "into the crates" : "to " + the(b)}.`); } }; }
  const spotOf = (q, out) => { if (q === "pile") return out.set(CRATES[0], height(...CRATES) + .8, CRATES[1]); if (q.press) return out.set(q.door[0], floor(...q.door) + .9, q.door[1]); const o = W.rides.get(q.id), z = { donkey: -.1, pickup: -1.2, tractor: -3, jeep: -1.4, truck: -1.2, sport: -1.4 }[q.kind] || 0; return out.set(o.position.x + Math.sin(o.rotation.y) * z, o.position.y + 1.25, o.position.z + Math.cos(o.rotation.y) * z); };
  function shifting(b, dt) { const want = b.all * clamp(b.t / (b.len - .3), 0, 1); if (want > b.moved) { if (b.b.press) S.deliver(b.b.press, b.a, want - b.moved); else S.shift(b.a, b.b, want - b.moved); b.moved = want; } b.at -= dt; spotOf(b.a, A); spotOf(b.b, B); me.a = Math.atan2((A.x + B.x) / 2 - me.x, (A.z + B.z) / 2 - me.z); if (b.at < 0) { b.at = .05; W.arc(A, B, b.a === "pile" ? S.s.pileRipe || .8 : b.a.ripe, 4); b.n = (b.n || 0) + 1; if (b.n % 8 === 1) play("pick"); } }
  /* a crate of bottles: from the table in a press, or from a vehicle */
  const crate = from => lift(() => { const n = S.crateUp(from); if (n && !me.toldCrate) { me.toldCrate = 1; say(`${n} bottles. Carry them to a vehicle, to your stall, or to whoever buys them.`); } }, "clink");
  const PRESS = { mill: "miller", coop: "coop", own: "own" }, byDoor = (x, z, R) => { for (const k in PRESS) if (k !== "own" || S.s.ownPress) { const d = W.rooms[k].doorAt; if (Math.hypot(d[0] - x, d[1] - z) < R) return k; } return ""; };
  const waiting = d => S.s.rides.filter(r => { const o = W.rides.get(r.id); return o && r.by <= 0 && Math.hypot(o.position.x - d[0], o.position.z - d[1]) < 26; });
  const putDown = () => { if (box()) { const x = me.x + Math.sin(me.a) * .75, z = me.z + Math.cos(me.a) * .75; S.crateDown(x, z); W.beat = 0; play("clink"); return; } const l = hands(); if (!l) return; const a = me.a; S.s.hands = null; let i = 0; for (let kg = l.kg; kg > .2; kg -= 20, i++) { const x = me.x + Math.sin(a) * .8 + Math.cos(a) * i * .9, z = me.z + Math.cos(a) * .8 - Math.sin(a) * i * .9; S.setDown(x, z, rowAt(x, z), { kg: Math.min(20, kg), r: l.r }); } W.beat = 0; };

  /* ---- what is in front of you: one thing for E, and one for F ---- */
  function look(how) {
    if (S.s.click) { /* everything else happens on the phone */ more = null; if (me.ride || me.busy || me.climb) return how ? [] : null; const l = []; for (let i = 0; i < SLOTS; i++) { const q = W.slots[i], t = S.s.trees[i], d = Math.hypot(q.x - me.x, q.z - me.z); if (t && !t.by && (t.kg > 1.5 && t.r > .3 || t.spread) && (how === true || d < 4.4)) l.push({ k: "tree", id: i, txt: "Harvest this tree", x: q.x, z: q.z, r: 4.4, s: d }); } l.sort((a, b) => a.s - b.s); return how ? l : l[0] || null; } const keep = more, all = how === true;
    const s = S.s, held = hands() || box(), l = hands(), out = [], two = [], fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), add = (x, z, r, w, o, to = out) => { if (all) return void to.push({ ...o, x, z, r, s: w }); const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); if (d > r) return; const f = d < .5 || me.tap ? 1 : (dx * fx + dz * fz) / d; /* right behind you still counts: after getting off, the cart you got off from */ if (f < -.1 && d > 2.2) return; to.push({ ...o, x, z, r, s: d * (1.6 - .6 * f) + w }); }, best = q => q.sort((a, b) => a.s - b.s)[0] || null; more = null;
    if (me.ride) { const r = ridden(); if (r && Math.abs(r.free.v) < (more && more.k === "ridemenu" ? 2.4 : .7)) more = { k: "ridemenu", id: r.id, txt: "Load and unload" }; return { k: "off", txt: "Get off" }; } if (me.busy) return how ? [] : null; if (me.climb) return how ? [] : null;
    for (const w of s.workers) { const o = W.people.get(w.id); if (o && o.visible) add(o.position.x, o.position.z, w.st === "drive" ? 3.6 : REACH, 0, { k: "person", id: w.id, txt: w.st === "nap" ? `Wake ${w.name}` : `Talk to ${w.name}` }); }
    for (const q of s.seek) { const o = W.seekers.get(q.id); if (o && o.visible) add(o.position.x, o.position.z, REACH, 0, { k: "seek", id: q.id, txt: `Talk to ${q.name}` }); } for (const f of s.folk) add(f.x, f.z, 2.4, .8, { k: "folk", id: f.id, txt: "Say hello" }); s.kids.forEach((k, i) => { if (k.day >= KID.born && W.kids[i].visible) add(k.x, k.z, 3, 0, { k: "kid", id: k.id, txt: `Talk to ${k.name}` }); });
    for (const n of W.npc) if (n.room === "tale" ? n.open && !n.off && n.how !== "sit" && n.say : /* a child buys nothing */ !(s.story && s.story.on) && (n.room === "hall" || n.room === "health" || n.room === "order" || n.room === "advice" && n.here || n.room === me.room)) add(n.x, n.z, /^(hall|health)$/.test(n.room) ? 3.2 : 4.2, /* whoever you were sent to comes first */ n.room === me.room && c.sent() ? -3 : -.6, { k: "npc", id: n.id, txt: `Talk to ${n.id === "pai" ? "your father" : n.name}` }); if (me.room === "cafe") { const q = W.rooms.cafe.world(-4, -2.2); add(q[0], q[1], 2.6, -1, { k: "npc", id: "pc", txt: s.surfed === S.day ? "Use the computer" : `Use the computer, ${eur(WEB, 0)}` }); } if (me.room === "own" && s.ownPress) { const q = W.rooms.own.world(-1, -1); add(q[0], q[1], 4.4, -1, { k: "npc", id: "own", txt: "Use the press" }); }
    if (me.room === "house" && !(s.story && s.story.on)) { const h = W.rooms.house, at = (a, b, r, o) => { const q = h.world(a, b); add(q[0], q[1], r, 0, o); }; at(2, -1.2, 2.2, { k: "home", txt: late() || S.pickedClean() ? "Sleep until morning" : "Your bed" }); at(-2.2, .6, 2.1, { k: "table", txt: "Sit down and eat" }); at(.1, -2.5, 2, { k: "mirror", txt: "Change your clothes" }); at(3.3, 1.9, 1.7, { k: "chest", txt: "Count your money" }); }
    const b = box(), pk = PRESS[me.room];
    if (pk && W.rooms[me.room].spots) {
      const R = W.rooms[me.room], m = s.press[pk], q = R.world(...R.spots.olives), o = R.world(...R.spots.oil), rs = waiting(R.doorAt), full = rs.filter(r => r.load > .5), n = Math.floor(m.oil + .01), kg = Math.round(full.reduce((a, r) => a + r.load, 0)), van = rs.filter(r => S.roomB(r) >= 1).sort((a, b) => S.roomB(b) - S.roomB(a))[0];
      if (l) add(q[0], q[1], 3, -1.6, { k: "hopper", id: pk, txt: `Empty into the crates, ${Math.round(l.kg)} kg` }); else if (!b && kg) add(q[0], q[1], 2.8, -1, { k: "bringin", id: full[0].id, press: me.room, txt: `Bring in ${Math.round(full[0].load)} kg from ${the(full[0])}` });
      if (b) add(o[0], o[1], 2.4, -1.4, { k: "crateback", id: pk, txt: "Put the bottles back" }); else if (n && !l) { add(o[0], o[1], 2.4, -1.4, { k: "crate", id: pk, txt: `Take ${n > 12 ? 12 + " of " + n : n} bottle${n > 1 ? "s" : ""}` }); if (van) add(o[0], o[1], 2.4, -1.4, { k: "loadall", id: van.id, press: pk, txt: `Load ${Math.floor(Math.min(n, S.roomB(van)))} onto ${the(van)}` }, two); }
    }
    /* the table for your oil in the shops: put the bottles down there, no need to ask */
    if (s.sent[me.room] !== undefined && W.rooms[me.room].spots && !l) {
      const R = W.rooms[me.room], o = R.world(...R.spots.oil), r = b || waiting(R.doorAt).filter(r => S.bottles(r) >= 1).sort((a, b) => S.bottles(b) - S.bottles(a))[0], n = r ? Math.floor(Math.min(S.bottles(r), S.room(me.room))) : 0;
      if (n >= 1) add(o[0], o[1], 2.6, -1.4, { k: "shopin", id: me.room, from: r, txt: `${b ? "Put" : "Bring in"} ${n} bottle${n > 1 ? "s" : ""}${b ? " on the shelf" : " from " + the(r)}` });
    }
    if (b && !me.room) { /* with bottles in your hands: where they can go */
      for (const r of s.rides) { const o = W.rides.get(r.id); if (o && !S.gone(r) && S.roomB(r) >= 1) add(o.position.x, o.position.z, { tractor: 5.4, truck: 5.2 }[r.kind] || 4.2, -.6, { k: "cratein", id: r.id, txt: `Load the bottles onto ${the(r)}` }); }
      if (S.room("market") >= 1) for (let i = 0; i < s.market.stalls; i++) add(PLACE.market[0] - 6.5 + i * 4.4, PLACE.market[1] - .3, 3.4, -.8, { k: "cratestall", txt: "Put the bottles on your stall" });
    } else if (!l) for (const q of s.boxes) if (Math.abs(floor(q.x, q.z) - me.y) < 1.5) add(q.x, q.z, 2.3, -.5, { k: "cratebox", id: q.id, txt: `Take the ${Math.round(q.ob)} bottles` });
    if (!me.room && !(s.story && s.story.on)) add(PLACE.board[0], PLACE.board[1] + .4, 3, -.4, { k: "board", txt: "Sales board" });
    if (!me.room && !b) {
      if (l) add(CRATES[0], CRATES[1], 4.2, -1.5, { k: "crates", txt: "Empty into the crates" }); else if (s.pile > 1) add(CRATES[0], CRATES[1], 3.4, 1.2, { k: "scoop", txt: "Fill a bucket from the crates" }, two); /* never the first button: it would lie under the finger that has just emptied one */ if (count() < 4) for (const b of s.buckets) add(b.x, b.z, 2.5, -.4, { k: "bucket", txt: beside() > 1 ? "Take the buckets" : l ? "Take another bucket" : `Take a bucket, ${Math.round(Math.min(10, b.kg))} kg` });
      for (const r of s.rides) { const o = W.rides.get(r.id); if (!o || S.gone(r)) continue; const p = r.cart ? { x: o.position.x - Math.sin(o.rotation.y) * 1.7, z: o.position.z - Math.cos(o.rotation.y) * 1.7 } : o.position, R = r.cart ? 4.4 : { tractor: 5.4, pickup: 4.2, van: 4.1, jeep: 4.2, truck: 5.2 }[r.kind] || 3.6; if (l && S.kgFree(r) > 1) add(p.x, p.z, R, -1, { k: "fill", id: r.id, txt: r.cart ? "Tip into the cart" : r.kind === "donkey" ? `Fill ${r.name}'s baskets` : `Tip into ${the(r)}` }); else if (!l) add(p.x, p.z, R, .4, { k: "ride", id: r.id, txt: r.cart ? "Drive the cart" : `${r.kind === "donkey" ? "Ride" : "Drive"} ${the(r)}` }); add(p.x, p.z, R, 0, { k: "ridemenu", id: r.id, txt: "Load and unload" }, two); { const kg = Math.min(s.pile, S.kgFree(r)); if (!l && kg >= 5 && Math.hypot(p.x - CRATES[0], p.z - CRATES[1]) < 14) add(p.x, p.z, R, -.6, { k: "loadup", id: r.id, txt: `Load ${Math.round(kg)} kg of olives` }, two); } const door = !l && (r.load > .5 ? byDoor(p.x, p.z, 26) : ""); if (door) add(p.x, p.z, R, -1, { k: "bringin", id: r.id, press: door, txt: `Bring in ${Math.round(r.load)} kg of olives` }, two); /* also at the door itself, where the arrow leads */ if (door) { const q = W.rooms[door].doorAt; add(q[0], q[1], 2.4, -1, { k: "bringin", id: r.id, press: door, txt: `Bring in ${Math.round(r.load)} kg of olives` }); } }
      if (!l) for (let i = 0; i < SLOTS; i++) { const q = W.slots[i], t = s.trees[i], reach = all ? 60 : 5; if (Math.abs(q.x - me.x) > reach || Math.abs(q.z - me.z) > reach) continue; if (t && !t.by && (t.kg > 4 && t.r > .3 || t.spread)) { add(q.x, q.z, 4.4, .5, { k: "tree", id: i, txt: t.spread ? "Go on with this tree" : "Harvest this tree" }); add(q.x, q.z, 4.4, 2, { k: "see", o: { t: "tree", id: i }, txt: "Look at it" }, two); } else if (t) add(q.x, q.z, 3, 2, { k: "see", o: { t: "tree", id: i }, txt: t.by ? "Look at the tree" : `Not ripe yet, look at it` }); else if (s.terr.includes(q.k)) add(q.x, q.z, 2.6, 1.6, S.bare(i) ? { k: "plant", id: i, txt: `Plant a tree here, ${eur(SAPLING, 0)}` } : { k: "clear", id: i, txt: "Cut down the giestas" }); }
      /* oil that came in a car: one button puts it on the stall, at the car and at the stall */
      if (!l && Math.hypot(me.x - PLACE.market[0], me.z - PLACE.market[1]) < 24 && S.room("market") >= 1) for (const r of s.rides) { const o = W.rides.get(r.id), n = o && r.by <= 0 ? Math.floor(Math.min(S.bottles(r), S.room("market"))) : 0; if (n < 1 || Math.hypot(o.position.x - PLACE.market[0], o.position.z - PLACE.market[1]) > 17) continue; const q = { k: "tostall", id: r.id, txt: `Put ${n} bottles on your stall` }; add(o.position.x, o.position.z, 4.4, -.7, q, two); for (let i = 0; i < s.market.stalls; i++) add(PLACE.market[0] - 6.5 + i * 4.4, PLACE.market[1] - .3, 3.6, -.9, q); break; }
      const P = { own: 6.5, stable: 4, shed: 5, shop: 4.2, blue: 4.4, school: 4.8, family: 4.8, manor: 5.4 }, N = { own: "a place for your own press", stable: "the stable", shed: "the shed", shop: "the corner shop", blue: "the blue house", school: "the old school", family: "the family house", manor: "the manor" }; for (const k in P) if (k !== "own" || !s.ownPress) add(PLACE[k][0], PLACE[k][1], P[k], 6, { k: "see", o: { t: "place", id: k }, txt: `Look at ${N[k]}` });
      const row = rowAt(me.x, me.z); if (!l && row >= 0 && !s.terr.includes(row)) out.push({ k: "see", o: { t: "terrace", id: row }, txt: "Look at this terrace", s: 9 });
    }
    if (how) { more = keep; return out.concat(two); }
    more = best(two); if (!more && !me.room && !held && (late() || S.pickedClean())) { const d = W.rooms.house.doorAt; more = Math.hypot(d[0] - me.x, d[1] - me.z) < 3.6 ? { k: "home", txt: "Go to bed until morning" } : late() ? { k: "sleep", txt: "Sleep outside until morning" } : null; }
    /* what the car came for is the big button, driving off again the small one */ const top = best(out); if (top && more && top.k === "ride" && /^(loadup|tostall|bringin)$/.test(more.k)) { const q = more; more = top; return q; }
    /* work beside somebody comes first and talking is the second button, unless you were sent to talk */ if (top && /^(person|npc|seek|folk|kid)$/.test(top.k) && !me.room && (S.goal() || {}).id !== "advice") { const q = more && /^(loadup|tostall|bringin)$/.test(more.k) ? more : out.find(o => /^(cratestall|fill|bucket)$/.test(o.k)); if (q) { more = top; return q; } }
    /* there is never a second choice without a first */ if (!top && more && !/^(sleep|home)$/.test(more.k)) { const q = more; more = null; return q; }
    return top;
  }
  function use(second) {
    if (!me.on || me.busy || me.paused) return; if (talk) return; const n = second ? more : near; if (!n) return; const s = S.s; if (n.x !== undefined && n.k !== "see") { me.a = Math.atan2(n.x - me.x, n.z - me.z); me.v = 0; } nearAt = 0;
    if (/^(fill|ridemenu|loadup|bringin|cratein|tostall)$/.test(n.k)) { const r = s.rides.find(r => r.id === n.id); if (r) { if (S.gone(r)) return; S.claim(r); } }
    
    if (n.k === "person") { const w = s.workers.find(w => w.id === n.id); if (!w) return; if (w.st === "nap") { S.wake(w.id); S.feel(w, -.03); play("knock"); return open(w, "worker", "What? Where? I was only looking for a net."); } return open(w, "worker"); }
    if (n.k === "seek") { const q = s.seek.find(q => q.id === n.id); return q && open(q, "seek"); } if (n.k === "folk") { const f = s.folk.find(f => f.id === n.id); return f && open(f, "folk"); } if (n.k === "kid") { const k = s.kids.find(k => k.id === n.id); return k && open(k, "kid"); }
    if (n.k === "board") { s.mine.board = 1; play("up"); return ACT.tab("sales"); }
    if (n.k === "npc") { const h = W.npc.find(h => h.id === n.id) || (n.id === "pc" ? { id: "pc", room: "pc", name: "Farm stays worldwide", x: n.x, z: W.rooms.cafe.world(-4, -3.1)[1] } : { id: "own", room: "own", name: "Your own press", x: n.x, z: n.z }); if (n.id === "pc" && !S.surf()) return say("You need two euros for the computer."); return open(h, "npc", h.hello ? h.hello() : K.hello(h.room)); }
    if (n.k === "sleep") { c.rest((S.hour > 7 ? 31 : 7) - S.hour); return; } if (n.k === "table") { if (s.ate === S.day) return say("You have already eaten today."); s.ate = S.day; S.refresh(); play("sell"); return say(pick(["Bread, soup and your own oil. You have more stamina today, and everybody at the table is happier."])), s.workers.forEach(w => { if (w.kind === "family") S.feel(w, .08); }); } if (n.k === "mirror") { me.a = angle(me.yaw + .15); return open({ id: "mirror", name: "The mirror", x: me.x, z: me.z }, "mirror", `${by.pad ? "Choose" : by.touch ? "Tap" : "Click"} what you want to change.`); } if (n.k === "chest") return ACT.tab("money"); if (n.k === "home") return late() || S.pickedClean() ? c.rest((S.hour > 7 ? 31 : 7) - S.hour, 1) : open({ id: "home", name: "Your house", x: PLACE.house[0], z: PLACE.house[1] - 1 }, "home", "Your bed is where it always was."); if (n.k === "ridemenu") { const r = s.rides.find(r => r.id === n.id), o = r && W.rides.get(r.id); return o && open({ id: "ride" + r.id, r, name: r.name, x: o.position.x, z: o.position.z }, "ride", K.rideText(r)); }
    if (n.k === "crate") return crate(s.press[n.id]); if (n.k === "crateback") return lift(() => S.crateBack(n.id), "clink");
    if (n.k === "cratebox") return lift(() => { const q = s.boxes.find(q => q.id === n.id); if (!q) return; s.boxes = s.boxes.filter(o => o !== q); s.box = { ob: q.ob, q: q.q }; }, "clink");
    if (n.k === "loadall") { const r = s.rides.find(r => r.id === n.id); return lift(() => { const x = S.fetchOil(n.press, r); say(`${Math.floor(x + .01)} bottles are on ${the(r)}.`); }, "clink"); }
    if (n.k === "cratein") { const r = s.rides.find(r => r.id === n.id); return lift(() => { const x = S.crateIn(r); r.mine = 1; say(`${Math.round(S.bottles(r))} of ${RIDE[r.kind].oil} bottles are on ${the(r)}.`); if (!x) play("no"); }, "clink"); }
    if (n.k === "shopin") return lift(() => { const x = S.toShop(n.id, n.from); S.crateGone(); W.beat = 0; if (x > 0) say(`${Math.floor(x + .01)} on the shelf at ${eur(S.price(n.id))} each. The money comes when they are sold.`); }, "clink");
    if (n.k === "tostall") return lift(() => { const r = s.rides.find(r => r.id === n.id), x = r ? S.toStall(r) : 0; if (x) say(`${Math.round(x)} bottles stand on your stall.`); }, "clink");
    if (n.k === "cratestall") return lift(() => { const x = S.toStall(box()); S.crateGone(); say(`${Math.round(x)} bottles more on your stall.`); }, "clink");
    if (n.k === "bringin") { const r = s.rides.find(r => r.id === n.id); return r && shift(r, { press: PRESS[n.press], door: W.rooms[n.press].doorAt }); }
    if (n.k === "hopper") return empty(.35, () => { const h = hands(), x = Math.round(h.kg); S.deliver(n.id, h); s.hands = null; play("sell"); say(`${x} kg wait to be pressed.`); });
    if (n.k === "loadup") { const r = s.rides.find(r => r.id === n.id); return r && shift("pile", r); } if (n.k === "bucket") gatherUp(); else if (n.k === "scoop") lift(() => { const x = Math.min(10, s.pile); s.pile -= x; s.hands = { kg: x, r: s.pileRipe || .8, old: 1 }; });
    else if (n.k === "crates") { me.a = Math.PI; empty(.35, () => { const l = hands(); S.toPile(l.kg, l.r); if (l.old) { S.s.st.kg -= l.kg; S.page.kg -= l.kg; } s.hands = null; W.beat = 0; s.mine.up = 1; S.cheer("carry", .3); play("sell"); say(`${Math.round(l.kg)} kg in the crates. The carriers saw it and walk faster for a while.`); }); }
    else if (n.k === "fill") empty(1, () => { const l = hands(), r = s.rides.find(r => r.id === n.id); if (!r) return; const x = S.fillRide(r.id, l); if (l.old) { S.s.st.kg -= x; S.page.kg -= x; } r.mine = 1; s.mine.up = 1; if (l.kg < .3) s.hands = null; play("sell"); });
    else if (n.k === "ride") { const r = s.rides.find(r => r.id === n.id); if (r && !S.gone(r)) mount(r); } else if (n.k === "off") { if (Math.abs(ridden() ? ridden().free.v : 0) > 6) return say("Slow down first."); getOff(); } else if (n.k === "tree") play_(n.k, n.id); else if (n.k === "plant") ACT.plantat(n.id); else if (n.k === "clear") hack(n.id); else if (n.k === "see") { free(); pickOut(n.o); play("up"); }
  }
  /* a game takes over the picture, and gives it back afterwards */
  /* one more bucket into your hands */
  /* one press takes all the buckets that stand beside you, up to four */
  const beside = () => { let n = 0; for (const b of S.s.buckets) if (Math.hypot(b.x - me.x, b.z - me.z) < 3.2) n += Math.max(1, Math.ceil(b.kg / 10 - .05)); return Math.min(n, 4 - count()); };
  function gatherUp() { lift(() => { hold(); if (count() < 4 && beside() > 0) { gatherUp(); me.busy.len = .6; } }); }
  function hold() { const l = S.grab(me.x, me.z), h = hands(), s = S.s; if (l) s.hands = h ? { kg: Math.min(40, h.kg + l.kg), r: (h.r * h.kg + l.r * l.kg) / (h.kg + l.kg) } : l; }
  function play_(k, x) { kept = hands_(); if (hands() || box()) putDown(); me.v = 0; me.paused = true; if (k === "tree" && c.inside()) { /* you pick where you stand: nothing moves, and the mouse goes on looking around */ letGo(); c.motor(); begin(k, x, body); if (!c.joined()) back(); return; } free(); outside(k); $("walk").hidden = true; W.prop(body, ""); begin(k, x, body); if (!c.joined()) back(); }
  function outside(k = "tree") { if (k === "tree") W.ease(1); /* here you see yourself, with your head on */ body.userData.bones[2].scale.setScalar(body.userData.head || 1); W.eye = null; c.motor(); c.skid(0); W.size(); }
  function back() { me.paused = false; W.shot = null; S.boss(true); if (body.userData.left) { [me.x, me.z] = body.userData.left; body.userData.left = null; me.y = floor(me.x, me.z); me.a = body.rotation.y; me.yaw = angle(me.a + Math.PI); if (body.userData.look) { [me.yaw, me.pitch] = body.userData.look; body.userData.look = null; } } me.room = inRoom(); body.visible = true; W.prop(body, ""); $("walk").hidden = false; shown = ""; eye(true); if (me.all) { me.all = 0; lift(() => { for (let k = 0; k < 4 && count() < 4; k++) hold(); }); } }

  /* ---- talking ---- */
  function open(w, k, txt, call) {
    talk = { w, k, call, step: "", txt: txt || hello(w, k) }; S.talking = call || k === "ride" || k === "home" || k === "mirror" ? 0 : w.id; if (!speaks()) play("note"); draw(); const o = who(); if (o && !me.ride) me.aim = Math.atan2(me.x - o.position.x, me.z - o.position.z) + (me.first ? 0 : me.room ? .35 : .62);
  }
  /* a person, not a bed, a cart, a mirror or a computer */
  const speaks = () => /^(worker|seek|folk|kid)$/.test(talk.k) || talk.k === "npc" && talk.w.id !== "own" && talk.w.id !== "pc";
  const who = () => talk.call ? null : ({ worker: () => W.people.get(talk.w.id) || talk.prev, seek: () => W.seekers.get(talk.w.id), folk: () => W.crowd.get(talk.w.id), npc: () => ({ position: talk.w }) }[talk.k] || (() => null))();
  function bye(off) { if (!talk) return; const call = talk.call && !off; talk = null; S.talking = 0; $("talk").hidden = true; document.body.classList.remove("talking"); me.aim = undefined; shown = ""; if (call) c.hungUp(); }
  /* the same talk over the phone: wherever they are, whatever they do */
  function call(id) {
    const w = S.s.workers.find(w => w.id === id); if (!w || talk || me.paused || !me.on) return; let t = "";
    if (w.st === "nap") { S.wake(id); S.feel(w, -.03); t = "What? Yes! I am awake. I was only looking for a net."; } else if (S.hour > 22 || S.hour < 5.5) { S.feel(w, -.04); t = pick(["Boss? Do you know what time it is?", "Is something on fire? No? Then why do you call?"]); } else if (S.skips(w)) t = "Boss! Come here, sit down with us! No, today I do not work.";
    me.v = 0; open(w, "worker", t, 1);
  }
  function hello(w, k) {
    if (k === "seek" && S.s.owes && S.s.owes[w.name]) return `Ah. Boss. About those ${eur(S.s.owes[w.name], 0)}. I was going to bring them back. ${eur(S.wage(w))} a day, like before?`; if (k === "seek" && w.kind === "drunk") return `${w.about} Work? If it must be. ${eur(S.wage(w))} a day.`; if (k === "seek" && w.kind === "young") return `${w.about} I would work for you for ${eur(S.wage(w))} a day, until I move to the city.`;
    if (k === "seek" && w.kind === "mover") return w.knows ? `Boss! You, here? I still know everything you taught me. For ${eur(S.wage(w))} a day I come back.` : `You are from the village too! ${w.about} ${eur(S.wage(w))} a day and I come home.`;
    if (k === "seek") return `${w.about} Looking for work, yes. ${eur(S.wage(w))} a day.`; if (k === "folk") return w.st === "leave" && w.has ? "I just bought some. My kitchen smells of it already." : pick(STRANGER); if (k === "kid") return S.kidAge(w) < 5 ? "…" : pick(["Catch me!", "When can I help?", "The donkey bit my hat."]);
    if (S.skips(w)) return pick(["Work? Today? Sit down first, have a glass.", "Is it not Sunday? It feels like Sunday."]);
    const m = S.mood(w); if (m < .42) return pick(SOUR); if (m > .85 && Math.random() < .6) return pick(GLAD); return pick(HELLO[w.name] || HELLO[w.kid ? "kid" : w.kind] || HELLO.local);
  }
  /* the jobs of the line, always in the order of LINE */
  const DO = { pick: "Pick", carry: "Carry", drive: "Drive", sell: "Sell", press: "Press", plant: "Plant" }, DOING = { pick: "Picking", carry: "Carrying", drive: "Driving", sell: "Selling", press: "Pressing", plant: "Planting", lead: "Cheering", office: "Managing" };
  const heads = n => `<small>${n ? n + (n === 1 ? " person" : " people") : "nobody"}</small>`;
  const dots = (w, j) => `<i>${"●".repeat(Math.round(w.skill[JOBS[j].skill]))}${"○".repeat(5 - Math.round(w.skill[JOBS[j].skill]))}</i>`;
  function options() {
    const { w, k, step } = talk; if (k === "npc") return w.options ? w.options(talk) : K.options(talk); if (k === "ride") return K.ride(talk); if (k === "home") return K.home(); if (k === "mirror") { const v = S.s.look || (S.s.look = {}), N = { hat: "Hat or hair", shirt: "Colour of the shirt", cut: "Kind of shirt", pant: "Trousers", hair: "Colour of the hair", skin: "Skin", face: "Beard" }; return [...Object.keys(N).map(q => { const n = M.WEAR[q].length || M.WEAR[q]; return [`${N[q]} <i>${(v[q] || 0) + 1} of ${n}</i>`, () => { v[q] = ((v[q] || 0) + 1) % n; M.dress(body, v); play("up"); }]; }), ["Done.", bye]]; }
    if (k === "seek") { const no = S.why(w); const g = K.jobs(); return [...LINE.map(j => [`${DO[j]}${dots(w, j)}${g[j] ? `<small class="plus">${g[j]}</small>` : heads(S.crew(j).first)}`, () => take(j), !!no, "a", ""]), ...LINE.map(j => [`${DO[j]}${heads(S.crew(j).also)}`, () => {}, true, "b", ""]), ["Auto <i>finds work alone</i>", () => take("auto"), !!no, "h", ""], ["Not today.", bye]]; }
    if (k === "folk") return [...(w.st === "stroll" || w.st === "leave" && !w.has ? [["Come and try my oil.", () => { if (w.st === "leave") { w.st = "come"; w.called = 1; } else S.call(w.id); say2(pick(["Why not?", "Only a small bottle, then.", "If it is as good as they say."])); }]] : []), ["Good day.", bye]]; if (k === "kid") return [["Play nicely.", bye]];
    if (step === "gone") return [["Goodbye.", bye]];
    const rd = !talk.call && w.st === "drive" && S.s.rides.find(r => r.id === w.ride);
    const one = S.first(w), lead = JOBS[one].kid, soon = () => { talk.step = ""; }, r2 = "talk-red";
    /* always the same buttons in the same places: first job, second job, what you say, goodbye. What only sometimes makes sense stands above them. */
    const first = j => { if (j === one && !w.auto) return say2(`${DOING[j]} is what I do, boss.`); S.setJob(w.id, j); say2(j === "drive" && !S.has(w, "drive") ? "All right. " + S.idleWhy(w) : pick(["Good, a change.", "All right, I will do that.", "If you think I can."])); };
    const second = j => { if (j === w.also) { S.setAlso(w.id, ""); return say2("Good. One thing at a time."); } S.setAlso(w.id, j); say2(`${DOING[one]} first, then ${DOING[j].toLowerCase()}. ${j === "drive" ? "When there are olives in the crates, I bring them away." : "I will remember."}`); };
    return [
      ...LINE.map(j => [`${DO[j]}${dots(w, j)}${heads(S.crew(j).first)}`, () => first(j), false, "a", j === one && !w.auto ? "on" : ""]),
      ...LINE.map(j => [`${DO[j]}${heads(S.crew(j).also)}`, () => second(j), lead || !!w.auto || j === one, "b", j === w.also ? "on" : ""]),
      ...(step === "fire" ? [["Yes. Take your things.", () => { const n = w.name; S.fire(w.id); play("knock"); talk.step = "gone"; talk.txt = pick(GONE); say(`${n} no longer works for you. The others saw it.`); }, false, "x", r2], ["No, stay.", () => { soon(); talk.txt = "You scared me."; }, false, "x"]] : [
        ...(S.skips(w) ? [["Put the glass down and come to work.", () => { S.fetch(w.id); say2("Fine, fine. I am coming. Who moved the road?"); play("knock"); }, !!talk.call]] : []),
        ...(!talk.call && w.job === "press" && ["work", "tocar", "tohop"].includes(w.st) ? K.helper(talk) : []),
        ...(rd ? [[`I will take ${the(rd)} from here.`, () => { bye(); mount(rd); }]] : []),
        ...(S.s.order && !S.s.order.done && !S.s.order.send && (S.first(w) === "drive" || w.also === "drive") ? [[`Bring ${S.s.order.name} the ${Math.round(S.s.order.n)} bottles.`, () => { S.sendOrder(); say2(S.orderNews()[0] === "short" ? "As soon as there are enough at the press." : w.ride ? "I finish this trip, then I go." : "I am on my way."); }]] : []),
        ...(w.job === "pick" && w.any !== S.day ? [["Pick olives now, ripe or not.", () => { w.any = S.day; if (w.st === "idle") w.t = 0; const t = S.find(w); say2(t ? "If you say so. I am on my way." : S.hour > S.stop - .3 || S.hour < S.start ? "Now? The working day is over, boss. You can make it longer in the notebook." : "There is nothing on the trees, boss."); }]] : [])].map(o => [o[0], o[1], o[2], "x"])),
      ["Well done.", () => { const r = S.thank(w.id); say2(pick(r === "again" ? ENOUGH : THANKS)); play("award"); }, false, "c"],
      ["Work harder!", () => { const r = S.harder(w.id); say2(pick(r === "again" ? AGAIN : r === "angry" ? ANGRY : PUSHED)); play("knock"); }, false, "c"],
      ...(w.kid ? ["lead", "office"].map(j => [j === "lead" ? "Cheer the others" : "Manage the farm", () => first(j), false, "c", j === one && !w.auto ? "on" : ""]) : [
        ["A raise <i>€2 a day</i>", () => { S.raise(w.id); say2(pick(RICHER)); play("sell"); }, false, "c"],
        [talk.call ? "Let go <i>face to face</i>" : "Let go", () => { talk.step = "fire"; talk.txt = S.mood(w) > .6 ? "Me? But I like it here." : "Are you serious?"; }, w.kind === "family" || step === "fire" || !!talk.call, "c"]]),
      ["Auto <i>finds work alone</i>", () => { if (w.auto) { S.setJob(w.id, w.job); return say2(`Then I stay with this: ${DOING[w.job].toLowerCase()}.`); } S.setAuto(w.id); say2("Good. I look for what the farm needs most, and do that."); }, false, "h", w.auto ? "on" : ""],
      [talk.call ? "Hang up" : "Carry on.", () => bye()]
    ];
  }
  const say2 = t => { if (talk) { talk.txt = t; talk.step = ""; } };
  function take(j) { /* whoever you hire stays where you met them until you have finished talking: home, where they now belong, would take the picture away */ const there = who(), spot = S.spot(talk.w), q = S.hire(talk.w.id, j); if (!q) return say2("Something is in the way."); if (spot) q.stay = spot; c.got(); play("buy"); talk = { w: q, k: "worker", step: "", fresh: 1, txt: pick(["Then I start right away.", "You will see, I am worth it.", { pick: "Good. Where are the nets?", carry: "Good. Where are the buckets?", drive: "Good. Where are the keys?", press: "Good. I like the smell of a press.", sell: "Good. I like talking to people.", plant: "Good. Where is the hoe?" }[j] || "Good. I will find something to do."]) }; S.talking = q.id; say(`${q.name} works for you now and ${q.auto ? "looks for work alone" : JOBS[j].name.toLowerCase()}.`); talk.prev = there; }
  let paidAt = 0; function choose(i) { if (!talk || performance.now() - paidAt < 350) return; const o = talk.o[i]; if (!o || o[2]) return; const t = talk, had = S.s.money; o[1](); const paid = S.s.money < had - .5; if (paid) { c.got(); paidAt = performance.now(); } if (talk === t || talk) { $("talk").classList.toggle("paid", paid); draw(); } }
  function draw() {
    const el = $("talk"); if (!talk) { el.hidden = true; return; } const { w, k, step } = talk; if (talk.txt !== talk.told) { talk.told = talk.txt; if (speaks()) { const q = talk.pic || talk.w; c.voice(q.name || "v" + q.id, talk.txt, { fem: k === "npc" && !q.name ? undefined : !!M.looks(q.name || "v" + q.id).fem, kid: k === "kid", age: q.age, phone: !!talk.call }); } S.saying = performance.now() + clamp(talk.txt.length * 62, 700, 4500); } talk.o = options(); const known = k === "worker" || k === "seek" || (k === "npc" && w.id !== "own" && w.id !== "pc") || !!talk.pic, P = talk.pic || w, mine = k === "worker" && step !== "gone", m = mine ? S.mood(w) : 0;
    /* the last option is always the way out and always lies at the bottom; everything is measured from the bottom, so a long answer never moves a button */
    const low = {}, last = talk.o.length - 1; talk.o.forEach((o, i) => { if (i < last) (low[o[3] || ""] = low[o[3] || ""] || []).push(i); });
    const btn = (i, cls = "") => { const o = talk.o[i]; return `<button data-t="${i}" class="${cls} ${o[4] || ""}" ${o[4] === "on" ? 'aria-pressed="true"' : ""} ${o[2] ? "disabled" : ""}>${i > 9 || by.pad ? "" : `<kbd>${(i + 1) % 10}</kbd>`}<span>${o[0]}</span></button>`; }, row = (g, cls) => low[g] ? `<div class="${cls}">${low[g].map(i => btn(i)).join("")}</div>` : "";
    el.classList.toggle("work", !!low.a); el.innerHTML = `<div class="top"><header>${known ? `<img class="pic" src="${face(P)}" alt="">` : ""}<div><b>${esc(k === "folk" ? "Somebody from the village" : P.name)}</b><span>${mine ? `${talk.call ? "On the phone. " : ""}<u id="tdo">${doing(w)}</u> ${w.kid ? "Your child" : `${eur(S.wage(w))} a day`}, ${moodWord(m)}${w.push > S.s.t ? ", hurrying" : ""}.` : k === "seek" ? `${FOLK[w.kind].name}, ${w.age}` : k === "kid" ? S.kidAge(w) + " years old" : talk.pic ? `WWOOFer, ${P.age}, from ${P.from}` : k === "npc" ? w.sub || K.sub(w.room) : k === "ride" ? RIDE[w.r.kind].name : ""}</span>${mine ? `<i class="bar ${m < .42 ? "out" : ""}"><u style="width:${m * 100}%"></u></i>` : ""}</div><button class="x" data-t="x" aria-label="Close">×</button></header><p>${esc(talk.txt)}</p>${low.a ? `${row("x", "opts")}</div><div class="fix">${row("c", "opts say")}<div class="jobs"><div class="jh"><h4>${k === "seek" ? S.why(w) || `Hire them. First job${FOLK[w.kind].fee ? ` <i>${eur(FOLK[w.kind].fee, 0)} to start</i>` : ""}` : "First job"}</h4>${low.h ? btn(low.h[0], "auto") : ""}</div>${row("a", "five")}<h4>Second job <i>${k === "seek" ? "once they work for you" : w.auto ? "not needed with Auto" : w.also ? `${by.touch ? "tap" : "press"} again for none` : "when the first is done"}</i></h4>${row("b", "five")}</div>` : `${row("", "opts")}</div><div class="fix">`}${btn(talk.o.length - 1, "leave").replace(/<kbd>.*?<.kbd>|(?=<span>)/, `<kbd>${by.pad ? GP.label("b") : "Q"}</kbd>`)}</div>`; { /* what you came for stands out, and is the first choice for keys and controller */ const re = (k === "seek" || k === "npc") && !el.querySelector(".on") && c.want(); if (re) { const b = [...el.querySelectorAll(".opts button, .five button")].find(b => { const q = b.cloneNode(true); for (const x of q.querySelectorAll("kbd")) x.remove(); return !b.disabled && re.test(q.textContent.trim()); }); if (b) b.classList.add("on", "came"); } }
    el.hidden = false; document.body.classList.add("talking"); room(); if (seen !== talk.w) { seen = talk.w; el.firstChild.scrollTop = 0; }
  }
  /* the part of the picture that stays open beside the words: talk.top is its lower edge, talk.left its right edge (0: the whole width) */
  function room() { const el = $("talk"), side = getComputedStyle(el).transform === "none", o = el.offsetParent.getBoundingClientRect(), [r, a, b] = [el, ...el.children].map(n => n.getBoundingClientRect()), two = b.left > a.left + 40; talk.top = two ? a.top - o.top : side ? W.h : r.top - o.top; talk.left = two ? b.left - o.left : side ? r.left - o.left : 0; }
  let seen = null; $("talk").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; if (b.dataset.t === "x") bye(true); else choose(+b.dataset.t); });

  /* ---- buttons, keys and fingers ---- */
  function ui() {
    if (!me.on || me.paused) return; /* while your hands are busy for a moment the buttons stay where they are, only paler (Samuel, 24 Dec: buttons disappear) */ const wait = !!me.busy && !talk && me.busy.k !== "sleep" && !!$("wdo").firstChild; $("wdo").classList.toggle("wait", wait); if (wait) return; const l = hands(), r = ridden(), quiet = talk || me.busy, txt = quiet ? "" : near ? near.txt : "", two = quiet ? "" : more ? more.txt : "", h = [way(), txt, two, l ? Math.round(l.kg) : box() ? -1 : 0, talk ? 1 : 0, W.golden && !me.ride && (W.golden.on ? 2 : W.golden.here ? 1 : 0), me.told, me.ride, me.tap, by.touch, by.pad, GP.style].join("|");
    { /* on the move only what you use on the move; what is for standing still comes back in its place when you stop */ const v = r && r.free ? Math.abs(r.free.v || 0) : 0, C = document.body.classList; C.toggle("rolling", v > (C.contains("rolling") ? 1.2 : 3) && !!near && near.k === "off"); /* just got on: driving off is the next thing, not getting off again */ if (!r) me.drove = 0; else if (v > 3) me.drove = 1; C.toggle("seated", !!r && !me.drove); }
    if (h === shown) return; shown = h;
    document.body.classList.toggle("driving", !!r);
    
    const kHorn = by.pad ? GP.label("y") : "H", kUse = by.pad ? GP.label("a") : "E", kMore = by.pad ? GP.label("x") : "F", kOff = by.pad ? GP.label("b") : "Q", kDown = by.pad ? GP.label("b") : "Q";
    const list = [me.ride && !quiet && ["horn", kb(kHorn) + (ridden() && ridden().kind === "donkey" ? "Hee-haw" : "Horn")], txt && ["use", kb(near.k === "off" ? kOff : kUse) + esc(txt)], two && ["more", kb(kMore) + esc(two)], !me.ride && !quiet && W.golden && (W.golden.here || W.golden.on) && ["focus", kb(by.pad ? GP.label("lt") : "C") + "Focus"], (l || box()) && !quiet && ["down", `${kb(kDown)}Put down ${!l ? "the bottles" : count() === 1 ? "the bucket" : count() + " buckets"}`]].filter(Boolean);
    /* a button that stays is the same button: a finger on it is never lost because a number in it changed */
    const D = $("wdo"); for (const b of [...D.children]) if (!list.some(q => q[0] === b.dataset.w)) b.remove(); list.forEach(([w, t], i) => { let b = D.querySelector(`[data-w="${w}"]`); if (!b) { b = document.createElement("button"); b.className = w === "use" ? "btn" : "btn quiet"; b.dataset.w = w; } if (D.children[i] !== b) D.insertBefore(b, D.children[i] || null); if (b.said !== t) { b.said = t; b.innerHTML = t; } }); $("whelp").hidden = !!talk;
    $("whelp").innerHTML = legend(by.pad
      ? (r ? [[GP.label("rt"), r.kind === "donkey" ? "go" : "gas"], [GP.label("lt"), "brake"], [GP.label("ls"), "steer"], ...(r.kind === "donkey" ? [] : [[GP.label("a"), "handbrake"]]), ["↑↓", "view"]]
        : me.tap ? [[GP.label("ls"), "walk"], [GP.label("l3"), "press: run"], [GP.label("rs"), "turn & tilt"], ["↑↓", "closer, further"]]
        : [[GP.label("ls"), "walk"], [GP.label("l3"), "press: run"], [GP.label("y"), "jump"], [GP.label("rs"), "look"], ["↑↓", "closer, further"]])
      : (r ? [["W S", r.kind === "donkey" ? "go, back" : "drive, brake"], ["A D", "steer"], ["Space", "handbrake"], ["V", "view"]]
        : me.tap ? [["W A S D", "walk"], ["Shift", "run"], ["Right-drag", "turn"], ["Z X", "tilt"], ["Scroll", "zoom"], ["V", "view"]]
        : [["W A S D", "walk"], ["Shift", "run"], ["Space", "jump"], [locked ? "Mouse" : "Click", "look around"], ["V", "view"]]));
  }
  addEventListener("byinput", () => { shown = ""; ui(); if (me.on) dress(); if (talk) draw(); });
  /* which trees are ready (focus.js) */ const focus = () => { const F = W.golden; if (!F || me.ride || me.sky || talk || !F.on && !F.here) return; const on = F.toggle(); play(on ? "up" : "down"); if (on) say(F.words()); shown = ""; ui(); };
  const press = k => { if (k === "focus") focus(); else if (k === "use") use(); else if (k === "more") use(true); else if (k === "down") putDown(); else if (k === "horn") horn(); else if (k === "jump") jump(); };
  /* an iPhone sends no click for a second finger, so fingers act at once when they land, and the click that would follow is stopped */
  $("walk").addEventListener("pointerdown", e => { if (e.pointerType === "mouse") return; const b = e.target.closest("[data-w]"); if (!b) return; b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 140); press(b.dataset.w); });
  $("walk").addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  $("walk").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (!b) return; press(b.dataset.w); b.blur(); });
  /* the stick: hold the ring, or put the thumb down anywhere in the lower left and the ring comes to it. Past the ring you run. */
  const pad = $("stick"), knob = pad.firstElementChild, zone = $("thumb"); let mid = null;
  function lever(e) { const R = mid[2]; let x = (e.clientX - mid[0]) / R, y = (e.clientY - mid[1]) / R; const l = Math.hypot(x, y), run = l > (stick && stick.run ? 1.05 : 1.22); if (l > 1) { x /= l; y /= l; } stick = { x, y, run }; const far = run ? .92 : .6; knob.style.transform = `translate(${x * R * far}px,${y * R * far}px)`; }
  function letGo() { stickId = null; stick = null; pad.classList.remove("sprint", "held"); knob.style.transform = pad.style.transform = ""; }
  /* a thumb and a finger that stay down when picking begins or ends go on doing the same */
  const place = (x, y) => { const r = pad.getBoundingClientRect(), R = r.width / 2 || 64; mid = [x, y, R]; pad.style.transform = `translate(${x - r.left - R}px,${y - r.top - R}px)`; pad.classList.add("held"); };
  function adopt(l) { if (me.tap) return; for (const p of l) if (p.k === "move" && stickId === null) { letGo(); stickId = p.id; place(p.x0, p.y0); lever({ clientX: p.x, clientY: p.y }); } else if (p.k === "look") { fingers.set(p.id, [p.x, p.y]); looking = { id: p.id, x: p.x, y: p.y, m: 99, late: 1, at: performance.now() }; } }
  let kept = []; addEventListener("pointermove", e => { for (const p of kept) if (p.id === e.pointerId) { p.x = e.clientX; p.y = e.clientY; } }, true); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (kept.length) kept = kept.filter(p => p.id !== e.pointerId); }, true);
  const hands_ = () => [...(stickId !== null && mid ? [{ id: stickId, k: "move", x0: mid[0], y0: mid[1], x: mid[0] + (stick ? stick.x * mid[2] : 0), y: mid[1] + (stick ? stick.y * mid[2] : 0) }] : []), ...(looking && !me.tap ? [{ id: looking.id, k: "look", x: looking.x, y: looking.y }] : [])];
  const grab = e => { if (stickId !== null) return; e.preventDefault(); const r = pad.getBoundingClientRect(), R = r.width / 2, cx = r.left + R, cy = r.top + R; mid = [cx, cy, R]; if (Math.hypot(e.clientX - cx, e.clientY - cy) > R * 1.1) { mid[0] = Math.max(R + 6, e.clientX); mid[1] = Math.min(innerHeight - R - 6, e.clientY); pad.style.transform = `translate(${mid[0] - cx}px,${mid[1] - cy}px)`; } stickId = e.pointerId; pad.classList.add("held"); try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } lever(e); };
  for (const n of [pad, zone]) { n.addEventListener("pointerdown", grab); n.addEventListener("pointermove", e => { if (stickId === e.pointerId) lever(e); }); for (const q of ["pointerup", "pointercancel", "lostpointercapture"]) n.addEventListener(q, e => { if (stickId === e.pointerId) letGo(); }); }
  /* driving: left and right under the left thumb, backward and forward under the right one. A thumb may slide from one button to its neighbour */
  for (const box of [$("wheel"), $("pedals")]) {
    const on = new Map(), set = () => { const l = [...on.values()]; for (const b of box.children) { const d = l.includes(b); b.classList.toggle("on", d); pedal[b.dataset.p] = d ? 1 : 0; } };
    const at = e => { let best = null, bd = 1e9; for (const b of box.children) { const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2); if (d < bd) { bd = d; best = b; } } return best; };
    box.addEventListener("pointerdown", e => { e.preventDefault(); on.set(e.pointerId, at(e)); set(); try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
    box.addEventListener("pointermove", e => { if (!on.has(e.pointerId)) return; const b = at(e); if (on.get(e.pointerId) !== b) { on.set(e.pointerId, b); set(); } });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) box.addEventListener(n, e => { if (on.delete(e.pointerId)) set(); });
    handsOff.push(() => { on.clear(); set(); });
  }
  const turn = (dx, dy) => { if (me.tap) return; { /* the mouse turns you as fast here as at a tree */ const k = locked ? .003 : .0045; me.yaw -= dx * k; dy *= k / .0045; } me.still = 0; me.pitch = clamp(me.pitch + dy * .0045, me.first ? -1.25 : -.35, me.first ? 1.3 : 1.25); };
  document.addEventListener("pointerlockchange", () => { locked = !!document.pointerLockElement; shown = ""; }); document.addEventListener("mousemove", e => { locked = !!document.pointerLockElement; if (locked && me.on && !talk && !me.paused) turn(e.movementX, e.movementY); });
  const fingers = new Map(); const duo = pair(); let gap = 0;

  return {
    get on() { return !!me.on && !me.paused; }, me, outside() { free(); outside(); $("walk").hidden = true; W.prop(body, ""); }, get body() { return body; }, grab() { gatherUp(); }, start, use, view, mode, pace, far, north, adopt, get fingers() { return kept; }, menu: X_, get tilt() { return tilt; }, lean, tapper: T_, MODES, get way() { return way(); }, next() { const l = Object.keys(MODES); mode(l[(l.indexOf(way()) + 1) % l.length]); }, call,
    /* the camera drone is in the air (sky.js): you stand where you are and look at your phone, and the picture no longer follows you */
    aloft(on) { me.sky = on; T_.stop(); this.clear(); free(); me.v = 0; near = more = null; shown = ""; if (on) { W.eye = null; body.visible = false; body.userData.bones[2].scale.setScalar(body.userData.head || 1); W.size(); W.dirty = true; ui(); } else eye(true); }, choose, look, bye, free, mount, get talk() { return talk; }, get near() { return near; }, get more() { return more; }, get ride() { return ridden(); },
    /* a finger or the mouse on the picture; two fingers come closer or go further away */
    down(e) { fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (fingers.size > 1) { gap = 0; duo.reset(); looking = null; return; } looking = { spin: me.tap && e.button === 2, id: e.pointerId, x: e.offsetX, y: e.offsetY, m: 0, t: e.timeStamp, at: performance.now() }; },
    move(e) { if (e.pointerId === stickId) return lever(e); if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.offsetX, e.offsetY]); if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!me.tap) { if (gap) zoom(gap / d); gap = d; return; } const g = duo.move(e.pointerId, a, b); if (g.zoom) zoom(Math.exp(g.zoom)); if (g.turn) { me.turn = angle((me.turn || 0) + g.turn); me.yaw = angle(me.yaw + g.turn); H_.did("turn", Math.abs(g.turn) * 2); } if (g.tilt) { lean(tilt + g.tilt * .0055); me.pitch = tilt; H_.did("tilt", Math.abs(g.tilt) * .012); } return; } if (!looking || looking.id !== e.pointerId || locked) return; const dx = e.offsetX - looking.x, dy = e.offsetY - looking.y; looking.m += Math.hypot(dx, dy); looking.x = e.offsetX; looking.y = e.offsetY; if (looking.spin) { me.turn = angle((me.turn || 0) - dx * .007); H_.did("turn", Math.abs(dx) * .014); me.yaw = angle(me.yaw - dx * .007); lean(tilt + dy * .005); me.pitch = tilt; H_.did("tilt", Math.abs(dy) * .012); return; } { const t = e.pointerType !== "mouse"; turn(dx * (t ? 1.5 : 1.2), dy * (t ? 1.4 : 1.2)); } },
    up(e) { if (e.pointerId === stickId) return letGo(); const was = fingers.size; fingers.delete(e.pointerId); const l = looking; looking = null; if ((duo.turned || l && l.spin) && Math.abs(me.turn) < .2) me.turn = 0; duo.reset(); gap = 0; if (l && l.spin) return; if (me.tap && was > 1) return; /* after a pinch the finger that stays goes on looking around; from above it does nothing, or you would walk off */ if (fingers.size === 1) { const [id, p] = [...fingers][0]; looking = { id, x: p[0], y: p[1], m: 99, late: 1, at: performance.now() }; return; } if (!l || l.late || l.id !== e.pointerId || l.m > (me.tap ? 16 : 8) || e.type !== "pointerup" || (e.pointerType !== "mouse" || me.hold) && e.timeStamp - l.t > 350) return; if (!$("card").hidden) { pickOut(null); if (!me.tap || me.ride) return; } if (me.tap && !me.ride) { if (!talk && !me.busy) { if (!me.told) { me.told = 1; shown = ""; } T_.tap(e.offsetX, e.offsetY); if (T_.on) H_.did("tap", 1); } return; } if (e.pointerType === "mouse" && !locked && !talk && !me.tap) { X_.grab(); if (!me.told) { me.told = 1; shown = ""; } return; } if (!talk && !me.ride) use(); },
    wheel(e) { if (me.tap && (!me.ride || me.hold)) zoom(Math.exp(e.deltaY * .0012)); else if (!me.first) { zoom(Math.exp(e.deltaY * .0012)); if (me.d < 2.7 && e.deltaY < 0) { view(true); me.d = 3.4; keepView(); } } else if (e.deltaY > 0) { view(false); keepView(); } },
    key(e, down) { const k = e.key.toLowerCase(); if (!down) { delete key[k]; return false; } if (talk) { if (k === "escape") { bye(); return true; } if (/^[0-9]$/.test(k)) { if (!e.repeat) choose((+k + 9) % 10); return true; } return X_.key(e); } if ((!$("card").hidden || !$("fold").hidden) && X_.key(e)) return true; if (wants() && k !== "escape" && !/^(meta|control|alt)/.test(k)) X_.grab(); if (k === "e") { if (!e.repeat && !(near && near.k === "off")) use(); return true; } if (k === "f") { if (!e.repeat) use(true); return true; } /* Q goes back everywhere: put down, get off */ if (k === "q") { if (e.repeat) return true; if (near && near.k === "off") use(); else if ((hands() || box()) && !me.busy) putDown(); return true; } if (k === "c" && !me.ride) { if (!e.repeat) focus(); return true; } if (k === " ") { if (me.ride) { key[" "] = 1; return true; } if (!e.repeat) jump(); return true; } if (k === "h" && me.ride) { if (!e.repeat) horn(); return true; } if (k === "v") { this.next(); return true; } if (k === "r" && me.tap) { north(); return true; } if (k === "escape" && !$("card").hidden) { pickOut(null); return true; } if (me.tap && (k === "z" || k === "x")) { key[k] = 1; return true; } if (/^(arrow|[wasd]$|shift)/.test(k)) { key[k] = 1; if (!me.told) { me.told = 1; shown = ""; } return true; } return false; }, clear() { for (const k in key) delete key[k]; for (const f of handsOff) f(); letGo(); fingers.clear(); looking = null; },
    /* for the story: stand somewhere else, give the picture away for a film, and begin again as a grown man */
    put(x, z, a) { me.x = x; me.z = z; me.a = a; me.yaw = angle(a + Math.PI); me.y = floor(x, z); me.v = me.vy = 0; me.room = inRoom(); if (body) body.rotation.y = a; }, off() { getOff(); }, hold() { if (me.ride) getOff(); if (talk) bye(true); free(); me.v = 0; me.busy = null; me.paused = true; W.eye = null; c.motor(); c.skid(0); W.size(); $("walk").hidden = true; W.prop(body, ""); M.pose(body, M.stand(W.t, body), 1); body.position.set(me.x, me.y, me.z); },
    reborn() { me.ride = 0; me.busy = null; me.climb = null; me.paused = false; talk = null; S.talking = 0; near = more = null; S.s.look = S.s.look || { hat: 0 }; M.dress(body, S.s.look); W.shot = null; start(); },
    play: (k, x) => play_(k, x), takeAll() { me.all = 1; }, drop(e) { fingers.delete(e.pointerId); looking = null; },
    lie, wake() { if (me.busy && me.busy.k === "sleep") me.busy.up = 0; },
    keep() { if (me.on && !me.paused) S.s.me = { x: me.x, z: me.z, a: me.a, first: me.first ? 1 : 0 }; },
    step(dt) {
      X_.step(); if (!me.on) return; if (me.paused) { if (!c.joined()) back(); else return; }
      if (talk) { const w = talk.w, list = { worker: S.s.workers, seek: S.s.seek, folk: S.s.folk, kid: S.s.kids }[talk.k], o = talk.fresh ? null : who(); if (o && talk.step !== "gone") { me.a = Math.atan2(o.position.x - me.x, o.position.z - me.z); w.look = angle(me.a + Math.PI); if (Math.hypot(o.position.x - me.x, o.position.z - me.z) > 9) bye(); } else if (talk.step !== "gone" && list && !list.includes(w)) bye(); if (talk && $("tdo")) { const d = doing(w); if ($("tdo").textContent !== d) $("tdo").textContent = d; } }
      if (talk && me.aim !== undefined) { me.yaw += angle(me.aim - me.yaw) * Math.min(1, dt * 5); me.pitch += ((me.first ? .16 : me.room ? .3 : .14) - me.pitch) * Math.min(1, dt * 5); }
      T_.hold(me.hold && looking && !looking.spin && fingers.size === 1 && !talk && !me.busy && (looking.m > 10 || performance.now() - looking.at > 180) ? looking : null, ridden()); if (T_.held && !me.ride) H_.did(T_.held.run ? "run" : "walk", dt * 1.6); document.body.classList.toggle("turned", !!me.tap && !!me.turn);
      H_.step(dt, me.tap && !talk && !me.busy && !me.ride && !me.climb && !T_.held && !T_.on && !document.body.matches(".sheeted, .joined, .phoning, .flying, .telling, .film") && $("scene").hidden && $("card").hidden);
      if (T_.on) T_.step(dt, talk || me.busy || me.ride || key.w || key.a || key.s || key.d || key.arrowup || key.arrowdown || key.arrowleft || key.arrowright || (GP.on && Math.hypot(GP.lx, GP.ly) > .15)); if (me.paused) return; /* arriving there started a game: the camera is no longer yours */
      const freePlay = GP.on && !me.sky && !document.body.matches(".sheeted, .joined, .phoning, .flying, .film") && $("scene").hidden && $("mapbox").hidden && !$("cloudbox");
      if (freePlay) {
        if (talk || !$("card").hidden) { X_.pad(dt, GP); }
        else if ($("fold").hidden) {
          if (!me.tap) { const [a, b] = GP.look(dt); if (a || b) { me.yaw -= a; me.still = 0; me.pitch = clamp(me.pitch + b, me.first ? -1.25 : -.35, me.first ? 1.3 : 1.25); } }
          else {
            if (Math.abs(GP.rx) > .01) { const a = GP.rx * 2.2 * GP.prefs.speed * dt; me.turn = angle((me.turn || 0) - a); me.yaw = angle(me.yaw - a); H_.did("turn", Math.abs(GP.rx) * dt * 2); }
            if (Math.abs(GP.ry) > .01) { lean(tilt + GP.ry * 1.15 * dt); me.pitch = tilt; H_.did("tilt", Math.abs(GP.ry) * dt * 2); }
            if (GP.down(11)) north();
          }
          /* up and down on the cross are the whole camera: closer and further, from high above to through your own eyes */
          if (GP.held(12) || GP.held(13)) {
            closer(GP.held(12) ? 1 : -1, dt, GP.down(12) || GP.down(13));
          }
          /* the same on foot, in a talk, at a tree and in every game: A does it, B goes back, X is the second choice */
          if (GP.down(0) && !me.ride) use();
          else if (GP.down(2)) use(true); else if (GP.down(6) && !me.ride) focus();
          else if (GP.down(3)) { if (me.ride) horn(); else jump(); }
          else if (GP.down(1)) { if (me.ride) use(); else if ((hands() || box()) && !me.busy) putDown(); }
        }
      }
      if (me.tap && !talk && (key.z || key.x)) { lean(tilt + ((key.x ? 1 : 0) - (key.z ? 1 : 0)) * dt * .7); H_.did("tilt", dt * 2); }
      if (me.tap && !talk && (!me.ride || me.hold) && !me.busy) { const k = Math.min(1, dt * 4); me.yaw = angle(me.yaw + angle((me.turn || 0) - me.yaw) * k); me.pitch += (tilt - me.pitch) * k; } else if (me.tap && me.ride) me.pitch += (.26 - me.pitch) * Math.min(1, dt * 4);
      if (me.ride) drive(dt); else { me.ra = undefined; move(dt); me.room = inRoom(); }
      show(dt); if (me.sky) return ui(); eye(); nearAt -= dt; if (nearAt < 0) { nearAt = .12; { const was = near, two = more; near = look(); /* at the edge of its reach a button does not flicker */ if (near) nearGone = 0; else if (was && !me.busy && !me.climb && (nearGone += .12) < .4) { near = was; more = two; } } W.keep = near && near.k === "tree" ? near.id : -1; ui(); }
    }
  };
  /* closer (1) or further (-1), through all three views in one line: from above, third person, first person. At the end of a view a new press goes on into the next one, and so does holding on for a moment */
  function closer(to, dt, fresh) {
    if (me.first ? to > 0 : me.tap && to < 0 && far() > 54.5) return; const end = me.first || (me.tap ? to > 0 && far() < 11.5 : to > 0 ? me.d < 2.75 : me.d > 15.5); if (!end) { edge = 0; return zoom(Math.exp(-to * 1.9 * dt)); }
    if (!fresh && (edge += dt) < .3) return; edge = -.2; if (me.first) { mode("third"); me.d = 3.4; } else if (me.tap) { mode("third"); me.d = 10; } else if (to > 0) { mode("first"); me.d = 3.4; } else { mode("hold"); me.td = 14; }
  }
  function zoom(f) { if (f > 0) H_.did("zoom", Math.abs(Math.log(f)) * 4); if (me.tap && (!me.ride || me.hold)) { me.td = clamp(far() * f, 11, 55); return; } me.d = clamp(me.d * f, 2.6, 16); }
}
