/* Olival: everything that makes the farm bigger, in one list, and one way to buy it from wherever you are (Samuel, 25 December 2026:
   "scaling your business up should be pretty painless", "it's a 3D cookie clicker"). The Farm page of the notebook and of the phone shows it,
   Tia Albertina picks her advice from it. The shops, the tavern and the garage sell the same things face to face.
   Every line belongs to a step from the tree to the customer. gain: what it brings a day, wages and upkeep already taken off. */
import { TER } from "./map.js?v=223";
import { SAPLING, TERRACE, STALL, SHAKERS, GEAR, BOT, RIDE, PRESS, HOUSES, FOLK, JOBS, LAB, SHOP } from "./sim.js?v=223";
import { flow, makes, income } from "./advice.js?v=223";

const here = w => w.name !== "You", SHED = 550, STABLE = 320;
/* what the first contract with a shop costs. Whoever brings the first bottles there in person gets it for nothing */
export const DEAL = { super: 90, city: 400, health: LAB };
/* the next free places on your terraces, the lowest terrace first */
export function gaps(S) { const l = []; for (const k of [...S.s.terr].sort((a, b) => a - b)) for (let n = TER.per - 1; n >= 0; n--) if (!S.s.trees[k * TER.per + n]) l.push(k * TER.per + n); return l; }
const next = S => [1, 2, 3, 4, 5, 6, 7, 8, 9].find(k => !S.s.terr.includes(k));
/* a vehicle and, when the shed is full, the room for it */
const room = (S, k) => S.places(k)[0] < S.places(k)[1] ? 0 : S.s[k === "donkey" ? "stable" : "shed"] >= 6 ? null : k === "donkey" ? STABLE : SHED;

export function goods(S) {
  const s = S.s, e = S.tough(), l = [], n = Object.keys(s.trees).length, free = S.places0(), base = makes(S, { soon: 1 }), f0 = flow(S, { soon: 1 }).now, at = j => s.workers.filter(w => here(w) && S.first(w) === j).length;
  /* m: how the farm would be with it; day: what it costs every day from then on */
  const add = (id, step, name, have, price, m, day, txt, o = {}) => { const g = flow(S, { soon: 1, ...m }), gain = makes(S, { soon: 1, ...m }, g) - base - day; l.push({ id, step, name, have, price, day, gain, more: g.now - f0, txt, can: price !== null && s.money >= price && !o.no, ...o }); };
  const man = (id, step, job, name, m, txt) => { const c = S.looks(job), w = c ? c.wage * e : FOLK.local.wage * e, fee = c ? FOLK[c.kind].fee || 0 : 0; add(id, step, name, at(job), fee, m, w, txt, { who: c, no: c ? "" : "Nobody looks for work today" }); };
  /* trees */
  if (free) add("tree", "trees", "Olive tree", n, SAPLING, { trees: 1 }, 0, `Plant ${free === 1 ? "a tree on your last free place" : `trees on your ${free} free places`}. Your people cut the giestas there.`, { left: free, all: free > 1 ? free : 0, unit: SAPLING });
  const k = next(S); if (k) add("terrace", "trees", "Terrace " + (k + 1), s.terr.length, TERRACE[k], { trees: free ? 0 : TER.per }, 0, `Buy terrace ${k + 1}. It has room for ${TER.per} trees.`, { also: free ? 0 : TER.per * SAPLING });
  if (!S.owns("sensors") && n >= 24) add("sensors", "trees", GEAR.sensors.name, 0, GEAR.sensors.price, { sensors: 1 }, 0, "Buy soil sensors. All your trees ripen an eighth faster.");
  /* picking */
  man("picker", "pick", "pick", "Picker", { pick: 1 }, at("pick") ? "Hire one more picker." : "Hire somebody who picks.");
  const sh = S.shaker(0); if ((at("pick") || sh < 3) && S.shaker(7) < 3) { const u = sh < 3 && s.combs < 1 + sh ? sh + 1 : [1, 2, 3].reduce((a, k) => s.money > SHAKERS[k - 1].price * 1.5 ? k : a, 1); add("shaker", "pick", SHAKERS[u - 1].name, s.combs, SHAKERS[u - 1].price, { comb: u }, 0, `Buy the ${SHAKERS[u - 1].name.toLowerCase()}. You and your best picker empty a tree much faster with it.`, { kind: u }); }
  if (!S.owns("nets") && at("pick")) add("nets", "pick", GEAR.nets.name, 0, GEAR.nets.price, { nets: 1 }, 0, "Buy wide nets. Your pickers open them and draw them in faster.");
  if (n >= 60 && S.botsOf("robot") < BOT.robot.most) add("robot", "pick", BOT.robot.name, S.botsOf("robot"), BOT.robot.price, { robot: 1 }, BOT.robot.power * e, "Buy a picking robot. It works from five in the morning until eleven at night.");
  /* carrying */
  if (at("pick") || at("carry")) man("carrier", at("carry") ? "carry" : "pick", "carry", "Carrier", { carry: 1 }, at("carry") ? "Hire one more carrier." : "Hire somebody who only carries, so that the pickers stay at the trees.");
  if (n >= 40 && S.botsOf("drone") < BOT.drone.most) add("drone", at("carry") ? "carry" : "pick", BOT.drone.name, S.botsOf("drone"), BOT.drone.price, { drone: 1 }, BOT.drone.power * e, "Buy a carrier drone. It flies the full buckets up to the crates.");
  /* driving */
  man("driver", "drive", "drive", "Driver", { drive: 1 }, at("drive") ? "Hire one more driver. You have vehicles that stand still." : "Hire a driver. Nothing on the road moves alone."); if (at("drive") >= s.rides.length) l[l.length - 1].no = "Buy a vehicle first";
  for (const r of ["tractor", "van", "truck"]) { if (r === "truck" && !s.rides.some(q => q.kind === "tractor" || q.kind === "van")) continue; const p = room(S, r), h = s.rides.filter(q => q.kind === r).length; if (h >= 3) continue; add(r, "drive", RIDE[r].name, h, p === null ? null : RIDE[r].price + p, { ride: r }, RIDE[r].keep * e, `Buy a ${RIDE[r].name.toLowerCase()}: ${RIDE[r].cap} kg in one trip.`, { cap: RIDE[r].cap, no: p === null ? "Your shed is full" : "" }); }
  /* pressing */
  if (!s.ownPress) {
    if (s.set.press === "miller" && !at("press")) man("helper", "press", "press", "Help for the miller", { helper: 1 }, "Let somebody help Senhor Albano at the mill. He then works half as fast again."); 
    if (s.set.press === "miller" && n >= 20) add("coop", "press", "The cooperative", 0, 0, { press: "coop" }, 0, "Join the cooperative. It keeps more, but it takes all you bring.");
    if (n >= 20) { const c = S.looks("press"); add("press", "press", PRESS.own.name, 0, PRESS.own.price, { press: "own", helper: 1 }, PRESS.own.keep * e + (at("press") ? 0 : c ? c.wage * e : 5), "Build your own press at the quinta, with somebody who runs it. You keep all the oil."); }
  } else if (at("press") < 4) man("presser", "press", "press", at("press") ? "One more at your press" : "Somebody at your press", { helper: 1 }, at("press") ? "Put one more person at your press." : "Put somebody at your press. It stands still.");
  /* selling */
  const st = s.market.stalls; if (S.isOpen("market") && at("sell") < st) man("seller", "sell", "sell", "Seller", { sell: 1 }, "Put somebody behind your stall. Without a seller it is shut."); else if (S.isOpen("market") && st < 4) { const c = S.looks("sell"); add("stall", "sell", "Market stall and seller", st, STALL * st, { stall: 1, sell: 1 }, 2.5 * e + (c ? c.wage * e : 5), "Buy another place on the market, with a seller.", { who: c, no: c ? "" : "Nobody looks for work today" }); }
  const open = (k, name, txt, when) => { if (!S.isOpen(k) && when) add(k, "sell", name, 0, k === "health" ? s.lab ? 0 : LAB : (s.met || {})[k] ? 0 : DEAL[k], { [k]: 1 }, 0, txt, { crowd: SHOP[k], no: k === "health" && !s.label ? "Only without spray on your trees" : "" }); };
  open("super", "Supermarket", "Sell to the supermarket by the river. It needs no seller, only a driver.", 1); open("city", "Specialty shop in the city", "Sell to the specialty shop in the city. People there pay well for good oil.", !!s.st.sold && (n >= 20 || s.st.sold > 60)); open("health", "Pharmacy, for health products", "Let a laboratory look at your oil. Then the pharmacy in the city makes creams and capsules of it and pays the best price of all.", s.st.sold > 400);
  if (!s.house.shop && st >= 2) add("shop", "sell", HOUSES.shop.name, 0, HOUSES.shop.price, { shop: 1 }, HOUSES.shop.keep * e, "Buy the corner shop on the square. It has its own shopkeeper and draws more people.");
  return l;
}
/* the best thing to buy now: the one that pays for itself soonest. A better shaker for your own hands comes first as soon as it costs less than
   the farm makes in a day: hitting faster is the fun, and no sum of bottles says that */
export function best(S, l = goods(S)) {
  const h = l.find(q => q.id === "shaker" && q.kind > S.shaker(0)); if (h && S.s.mine.beat && h.price < 24 * income(S)) return h;
  const v = q => q.gain > .5 && !q.no && q.price !== null ? (q.price + (q.also || 0) + 12) / q.gain : 1e9, q = l.slice().sort((a, b) => v(a) - v(b))[0]; return q && v(q) < 1e9 ? q : null; }

/* buys it, and does everything that belongs to it: the ground is cleared, the new person starts at once in the right job.
   Returns "" when it worked, otherwise why not */
export function buy(S, id, times = 1) {
  const s = S.s, q = goods(S).find(g => g.id === id); if (!q) return "That is not for sale now."; if (q.no) return q.no + "."; if (!S.can(q.price)) return "Not enough money.";
  const hire = job => { const c = S.looks(job), w = c && S.hire(c.id, job); S.offers(); return w; };
  if (id === "tree") { let n = 0; for (const i of gaps(S)) { if (n >= times || !S.can(SAPLING)) break; S.clear(i); if (S.plant(i)) n++; } return n ? "" : "Not enough money."; }
  if (id === "terrace") return S.buyTerrace(next(S)) ? "" : "Not enough money.";
  if (id === "shaker") return S.buyComb(q.kind) ? "" : "Not enough money."; if (GEAR[id]) return S.buyGear(id) ? "" : "Not enough money."; if (BOT[id]) return S.buyBot(id) ? "" : "Not enough money.";
  if (RIDE[id]) { if (S.places(id)[0] >= S.places(id)[1]) S.extra(id === "donkey" ? "stable" : "shed"); return S.buyRide(id) ? "" : "Not enough money."; }
  if (id === "coop") return S.usePress("coop") ? "" : "Not now.";
  if (id === "press") { if (!S.buyPress()) return "Not enough money."; if (!s.workers.some(w => here(w) && S.first(w) === "press")) hire("press"); return ""; }
  if (id === "shop") return S.buyHouse("shop") ? "" : "Not enough money.";
  if (id === "stall") { if (!S.extra("stall")) return "Not enough money."; hire("sell"); return ""; }
  if (DEAL[id]) { if (q.price) S.pay("invest", q.price, q.name); if (id === "health") s.lab = 1; else (s.met || (s.met = {}))[id] = 1; S.setOpen(id, 1); return ""; }
  const job = { picker: "pick", carrier: "carry", driver: "drive", helper: "press", presser: "press", seller: "sell" }[id]; return hire(job) ? "" : "Nobody looks for work today.";
}
