/* Olival: everything that makes the farm bigger, in one list: what it costs, what it brings and where to get it. The notebook and the phone show it
   and lead you there; you buy in the shops and hire by talking (Samuel, 25 December 2026: "buying from the menu kind of defeats the purpose of having a 3D world").
   Tia Albertina picks her advice from it. Every line belongs to a step from the tree to the customer. gain: what it brings a day, wages and upkeep already taken off. */
import { TER } from "./map.js?v=340";
import { SAPLING, TERRACE, STALL, SHAKERS, GEAR, BOT, RIDE, PRESS, HOUSES, FOLK, LAB, SHOP, MACH, TECH, PHONE, SKY } from "./sim.js?v=340";
import { flow, makes, income } from "./advice.js?v=340";

const here = w => w.name !== "You", SHED = 550, STABLE = 320;
const next = S => [1, 2, 3, 4, 5, 6, 7, 8, 9].find(k => !S.s.terr.includes(k));
/* where you get it: [place, name of the place]. People are looked for where they are */
export const SHOPS = { terrace: ["hall", "Town hall"], stall: ["hall", "Town hall"], shop: ["hall", "Town hall"], shaker: ["tools", "Tool shop"], nets: ["tools", "Tool shop"], robot: ["tech", "Robot shop"], drone: ["tech", "Robot shop"], sensors: ["tech", "Robot shop"], tractor: ["garage", "Garage"], van: ["stand", "Car dealer"], truck: ["stand", "Car dealer"], coop: ["coop", "Cooperative"], press: ["own", "Your quinta"], super: ["super", "Supermarket"], city: ["city", "Specialty shop"], health: ["health", "Pharmacy"], bees: ["tech", "Robot shop"], ship: ["tech", "Robot shop"], phone: ["tools", "Tool shop"], sky: ["tech", "Robot shop"] };
const NAMED = { coop: "Cooperative", tech: "Robot shop", hall: "Town hall", cafe: "Internet café" }; for (const k in TECH) SHOPS[k] = [TECH[k].at, NAMED[TECH[k].at]];
/* to which step from the tree to the customer an upgrade belongs */
const STEP = { blast: "pick", root: "pick", fold: "pick", claw: "pick", suit: "carry", rotor: "carry", label: "sell", web: "sell", world: "sell" };
/* a vehicle and, when the shed is full, the room for it */
export const room = (S, k) => S.places(k)[0] < S.places(k)[1] ? 0 : S.s[k === "donkey" ? "stable" : "shed"] >= 6 ? null : k === "donkey" ? STABLE : SHED;

/* what everything of the tree is called and what it costs, wherever it is sold */
export const title = k => { const n = +k.slice(-1) - 1, a = q => q[2].toUpperCase() + q.slice(3); return TECH[k] ? TECH[k].name : GEAR[k] ? GEAR[k].name : BOT[k] ? BOT[k].name : /^shaker/.test(k) ? SHAKERS[n].name : /^mach/.test(k) ? a(MACH[n].name.replace(/^an /, "a ")) : k === "sky" ? "Camera drone" : "Smartphone"; };
export const cost = k => { const n = +k.slice(-1) - 1; return (TECH[k] || GEAR[k] || BOT[k] || (/^shaker/.test(k) ? SHAKERS[n] : /^mach/.test(k) ? MACH[n] : { price: k === "sky" ? SKY : PHONE })).price; };
export function goods(S) {
  const s = S.s, e = S.tough(), l = [], n = Object.keys(s.trees).length, free = S.places0(), base = makes(S, { soon: 1 }), f0 = flow(S, { soon: 1 }).now, at = j => s.workers.filter(w => here(w) && S.first(w) === j).length;
  /* m: how the farm would be with it; day: what it costs every day from then on */
  const add = (id, step, name, have, price, m, day, txt, o = {}) => { /* an upgrade of the tech tree is tried on for a moment */ const k = m.tech, had = s.tech; if (k) s.tech = { ...had, [k]: 1 }; let g, gain; try { g = flow(S, { soon: 1, ...m }); gain = makes(S, { soon: 1, ...m }, g) - base - day; } finally { if (k) { if (had) s.tech = had; else delete s.tech; } } l.push({ id, step, name, have, price, day, gain, more: g.now - f0, txt, can: price !== null && s.money >= price && !o.no, ...o }); };
  const man = (id, step, job, name, m, txt) => { const c = S.looks(job), w = c ? c.wage * e : FOLK.local.wage * e, fee = c ? FOLK[c.kind].fee || 0 : 0; add(id, step, name, at(job), fee, m, w, txt, { job, who: c, no: c ? "" : "Nobody looks for work today" }); };
  /* trees */
  if (free) add("tree", "trees", "Olive tree", n, SAPLING, { trees: 1 }, 0, `Plant ${free === 1 ? "a tree on your last free place" : `trees on your ${free} free places`}. Your people cut the giestas there.`, { left: free, all: free > 1 ? free : 0, unit: SAPLING });
  const k = next(S); if (k) add("terrace", "trees", "Terrace " + (k + 1), s.terr.length, TERRACE[k], { trees: free ? 0 : TER.per }, 0, `Buy terrace ${k + 1}. It has room for ${TER.per} trees.`, { also: free ? 0 : TER.per * SAPLING });
  if (!S.owns("sensors") && n >= 24) add("sensors", "trees", GEAR.sensors.name, 0, GEAR.sensors.price, { sensors: 1 }, 0, "Buy soil sensors. All your trees ripen an eighth faster.");
  /* the next steps of the tech tree: what they need is there already */
  if (!(s.story && s.story.on)) for (const k in TECH) { const d = TECH[k]; if (S.tech(k) || S.lacking(k).length || d.y && n < 8) continue; add(k, STEP[k] || "trees", d.name, 0, d.price, { tech: k }, 0, `${d.name}: ${d.note[0].toLowerCase()}${d.note.slice(1)}.`, { own: d.own }); }
  /* picking */
  man("picker", "pick", "pick", "Picker", { pick: 1 }, at("pick") ? "Hire one more picker." : "Hire somebody who picks.");
  const sh = S.shaker(0); const top = [3, 2, 1].find(k => S.fits(k)) || 0; if ((at("pick") || sh < 3) && S.shaker(7) < 3 && top) { const u = sh < 3 && s.combs < 1 + sh ? sh + 1 : [1, 2, 3].reduce((a, k) => s.money > SHAKERS[k - 1].price * 1.5 && S.fits(k) ? k : a, S.fits(1) ? 1 : top); add("shaker", "pick", SHAKERS[u - 1].name, s.combs, SHAKERS[u - 1].price, { comb: u }, 0, `Buy the ${SHAKERS[u - 1].name.toLowerCase()}. You and your best picker empty a tree much faster with it.`, { kind: u }); }
  if (!S.owns("nets") && at("pick")) add("nets", "pick", GEAR.nets.name, 0, GEAR.nets.price, { nets: 1 }, 0, "Buy wide nets. Your pickers open them and draw them in faster.");
  if (n >= 60 && S.botsOf("robot") < BOT.robot.most) add("robot", "pick", BOT.robot.name, S.botsOf("robot"), BOT.robot.price, { robot: 1 }, BOT.robot.power * e, "Buy a picking robot. It works from five in the morning until eleven at night.");
  if (n >= 60 && S.botsOf("bees") < BOT.bees.most && !S.lacking("bees").length) add("bees", "pick", BOT.bees.name, S.botsOf("bees"), BOT.bees.price, { bees: 1 }, BOT.bees.power * e, "Buy a swarm of bee drones. It picks whole trees and brings the olives to the crates by itself.");
  /* carrying */
  if (at("pick") || at("carry")) man("carrier", at("carry") ? "carry" : "pick", "carry", "Carrier", { carry: 1 }, at("carry") ? "Hire one more carrier." : "Hire somebody who only carries, so that the pickers stay at the trees.");
  if (n >= 40 && S.botsOf("drone") < BOT.drone.most) add("drone", at("carry") ? "carry" : "pick", BOT.drone.name, S.botsOf("drone"), BOT.drone.price, { drone: 1 }, BOT.drone.power * e, "Buy a carrier drone. It flies the full buckets up to the crates.");
  if (n >= 40 && S.botsOf("ship") < BOT.ship.most && !S.lacking("ship").length) add("ship", "drive", BOT.ship.name, 0, BOT.ship.price, { ship: 1 }, BOT.ship.power * e, "Buy the olive airship. It brings olives to the press and oil to the shops, without a driver.");
  /* driving */
  man("driver", "drive", "drive", "Driver", { drive: 1 }, at("drive") ? "Hire one more driver. You have vehicles that stand still." : "Hire a driver. Nothing on the road moves alone."); if (at("drive") >= s.rides.length) l[l.length - 1].no = "Buy a vehicle first";
  for (const r of ["tractor", "van", "truck"]) { if (r === "truck" && !s.rides.some(q => q.kind === "tractor" || q.kind === "van")) continue; const p = room(S, r), h = s.rides.filter(q => q.kind === r).length; if (h >= 3) continue; add(r, "drive", RIDE[r].name, h, p === null ? null : RIDE[r].price + p, { ride: r }, RIDE[r].keep * e, `Buy a ${RIDE[r].name.toLowerCase()}: ${RIDE[r].cap} kg in one trip.`, { cap: RIDE[r].cap, no: p === null ? "Your shed is full" : "" }); }
  /* pressing */
  if (!s.ownPress) {
    if (s.set.press === "miller" && !at("press")) man("helper", "press", "press", "Help for the miller", { helper: 1 }, "Let somebody help Senhor Albano at the mill. He then works half as fast again."); 
    if (s.set.press === "miller" && n >= 20) add("coop", "press", "The cooperative", 0, 0, { press: "coop" }, 0, "Join the cooperative. It keeps more, but it takes all you bring.");
    if (n >= 20) { const c = S.looks("press"); add("press", "press", PRESS.own.name, 0, PRESS.own.price, { press: "own", helper: 1 }, PRESS.own.keep * e + (at("press") ? 0 : c ? c.wage * e : 5), "Build your own press at the quinta, with somebody who runs it. You keep all the oil."); }
  } else if (at("press") < 4) man("presser", "press", "press", at("press") ? "One more at your press" : "Somebody at your press", { press: "own", helper: 1 }, at("press") ? "Put one more person at your press." : "Put somebody at your press. It stands still.");
  { const k = s.set.press, d = MACH[s.press[k].up || 0]; if (k !== "coop" && d && n >= 12) add("mach", "press", title("mach" + ((s.press[k].up || 0) + 1)), 0, d.price, { mach: 1 }, 0, `Buy ${d.name} for the press. ${d.text}`, { mill: k === "own" ? "own" : "mill" }); }
  /* selling */
  const st = s.market.stalls; if (S.isOpen("market") && at("sell") < st) man("seller", "sell", "sell", "Seller", { sell: 1 }, "Put somebody behind your stall. Without a seller it is shut."); else if (S.isOpen("market") && st < 4) { const c = S.looks("sell"); add("stall", "sell", "Market stall and seller", st, STALL * st, { stall: 1, sell: 1 }, 2.5 * e + (c ? c.wage * e : 5), "Buy another place on the market, with a seller.", { who: c, no: c ? "" : "Nobody looks for work today" }); }
  if (S.tech("label") && !s.phone) add("phone", "sell", "Smartphone", 0, PHONE, {}, 0, "Buy a smartphone. Without one there is no web shop.");
  const open = (k, name, txt, when) => { if (!S.isOpen(k) && when) add(k, "sell", name, 0, k === "health" && !s.lab ? LAB : 0, { [k]: 1 }, 0, txt, { crowd: SHOP[k], no: k === "health" && !s.label ? "Only without spray on your trees" : "" }); };
  open("super", "Supermarket", "Sell to the supermarket by the river. It needs no seller, only a driver.", 1); open("city", "Specialty shop", "Sell to the specialty shop in the city. People there pay well for good oil.", !!s.st.sold && (n >= 20 || s.st.sold > 60)); open("health", "Pharmacy", "Let a laboratory look at your oil. Then the pharmacy in the city makes creams and capsules of it and pays the best price of all.", s.st.sold > 400);
  if (!s.house.shop && st >= 2) add("shop", "sell", HOUSES.shop.name, 0, HOUSES.shop.price, { shop: 1 }, HOUSES.shop.keep * e, "Buy the corner shop on the square. It has its own shopkeeper and draws more people.");
  return l;
}
/* the best thing to buy now: the one that pays for itself soonest. A better shaker for your own hands comes first as soon as it costs less than
   the farm makes in a day: hitting faster is the fun, and no sum of bottles says that */
/* somebody who already works for you and would bring more in this job than where they are now: { w, gain a day }, or null */
export const called = w => /^(Av|Tia|Dona|Senhor)/.test(w.name) ? w.name : w.name.split(" ")[0];
export function spare(S, job) {
  const l = S.s.workers.filter(here).sort((a, b) => (a.kind === "family") - (b.kind === "family")), v = () => makes(S, { soon: 1 }), v0 = v(), tried = {}; let b = null;
  for (const w of l) { const j = S.first(w); if (j === job || w.auto || w.kid || w.back || j === "plant" || (tried[j] = (tried[j] || 0) + 1) > 3) continue; const m = w.main; w.main = job; const g = v() - v0; w.main = m; if (g > 6 && (!b || g > b.gain)) b = { w, gain: g }; }
  return b;
}
/* how many days until it has paid for itself */
const back = q => q.gain > .5 && !q.no && q.price !== null ? (q.price + (q.also || 0) + 12) / q.gain : 1e9;
/* first what is soonest worth it: the days until the money is there and the days until it has paid for itself. Somebody who would bring next to nothing comes last, and so does what needs more than forty days to pay for itself */
const more = q => q.step === "trees" && /^(tree|terrace)$/.test(q.id) && !q.no && q.price !== null;
/* the money lies around: then the next step of the tech tree is right, also when it only opens the way to the one after it */
const rich = (S, q) => (TECH[q.id] || q.id === "bees" || q.id === "ship" || q.id === "phone") && !q.no && q.price < S.s.money * .65;
const order = (S, l) => { const s = S.s, /* more olives do not help while nobody buys the oil: first what brings customers, and what leads there */ full = flow(S).low.id === "sell", day = Math.max(30, 24 * income(S)), few = Math.max(10, day * .025), sc = q => /* when nothing is really worth it the hill grows: more trees are never wrong */ rich(S, q) && back(q) > 40 ? 3e4 + q.price * (full && (q.step === "sell" || /^(rotor|ship)$/.test(q.id) && !S.tech("world")) ? .2 : 1) : more(q) && back(q) > 40 ? 5e4 + q.price : back(q) + Math.max(0, (q.price || 0) + (q.also || 0) - s.money) / day + (q.job && q.gain < few ? 1e6 : back(q) > 40 ? 1e5 : 0); return l.slice().sort((a, b) => sc(a) - sc(b)); };
export function best(S, l = goods(S)) {
  const h = l.find(q => q.id === "shaker" && q.kind > S.shaker(0)); if (h && S.s.mine.beat && (h.can ? h.price < 24 * income(S) : h.price < 8 * income(S))) return h;
  /* so do the tools of the future, for the same reason */ const o = l.find(q => q.own && q.id !== "fold"); if (o && S.s.mine.beat && (o.can ? o.price < 40 * income(S) : o.price < 12 * income(S))) return o;
  const q = order(S, l)[0]; return q && (back(q) < 1e9 || more(q) || rich(S, q)) ? q : null; }
/* the same order for the one you ask for advice, so that she never says anything else than the notebook */
export const ranked = (S, l = goods(S)) => { const b = best(S, l); return b ? [b, ...order(S, l).filter(q => q !== b && (back(q) < 1e9 || rich(S, q)))] : []; };
