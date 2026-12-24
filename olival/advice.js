/* Olival: how the farm runs as a whole. Every step of the line from the tree to the customer gets one number, how many bottles
   a day it can handle; the smallest one holds up all the others. What Tia Albertina says and the first page of the notebook come
   from here (Samuel, 24 December 2026: "see which part of the process is the slowest"). It only counts, nothing here changes the farm. */
import { STOP, LANE, TER, slot } from "./map.js?v=206";
import { DAY, KG, YOKE, BUCKETS, RIDE, PRESS, SHAKERS, SAPLING, TERRACE, STALL, FOLK, GROWN, SLIDERS, OUT } from "./sim.js?v=206";

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), here = w => w.name !== "You", HOUR = DAY / 24;
export const STAGES = { trees: "Trees", pick: "Picking", carry: "Carrying", drive: "Driving", press: "Pressing", sell: "Selling" };

/* all steps of the line. m: what would be different, to find out what helps ({ trees: 4, pick: 1, shaker: 1, ... }) */
export function flow(S, m = {}) {
  const s = S.s, set = s.set, trees = Object.values(s.trees), grown = trees.filter(t => t.age >= .35), l = s.workers.filter(here), at = j => l.filter(w => w.job === j), press = m.press || set.press, cut = Math.max(0, S.cut(press) - (press === "miller" && m.helper && !S.s.workers.some(w => w.job === "press") ? .04 : 0)), oil = (.145 + .07 * .75) * (1 - cut), out = [], add = (id, kg, o) => out.push({ id, name: STAGES[id], kg, cap: kg * oil, ...o });
  /* your own part: the average of the last days and today, as far as you did something */
  const pages = s.books.slice(-4), mine = k => { const d = pages.map(p => p.you && p.you[k] || 0), n = Math.max(1, Math.min(d.length - 1 + Math.max(.2, Math.min(1, (S.hour - 6) / 12)), 3.6)); return sum(d, x => x) / n; };
  add("trees", (sum(grown, t => t.age) + (m.trees || 0)) * KG * S.ripening(), { n: grown.length, young: trees.length - grown.length });
  /* one tree after the other: walk, net, beat, gather, and the way to the crates when nobody carries */
  const load = KG * .85, way = grown.length ? sum(grown, t => { const q = slot(t.i); return Math.abs(LANE - q.x) + (q.k + 1) * TER.step + 10; }) / grown.length : 40, carriers = at("carry").length + (m.carry || 0) + (S.botsOf("drone") > 0 ? 1 : 0), secs = Math.max(1, set.hours - .9) * HOUR;
  const P = at("pick").map(w => [S.speed(w), 4.6 * (.75 + w.skill.back * .09)]); for (let i = 0; i < (m.pick || 0); i++) P.push([.93, 4.6 * .98]);
  const beat = i => { const k = Math.max(S.shaker(i), i === 0 && m.shaker || 0); return k ? SHAKERS[k - 1].x : 1; }, net = S.owns("nets") ? 22 : 28;
  let pick = sum(P.map(([v, walk], i) => load / (net / v + load / 1.2 / (v * beat(i)) + load / (4 * v) + 9 + (carriers ? 0 : load / BUCKETS * (2 * way / walk + 5)))), x => x) * secs; pick += S.botsOf("robot") * .8 * 18 * HOUR * .6; add("pick", pick + mine("pick"), { n: P.length, you: mine("pick") });
  if (carriers) add("carry", sum([...at("carry"), ...Array(m.carry || 0).fill({ skill: { back: 3 } })], w => YOKE / (2 * way / (4.6 * (.75 + w.skill.back * .09)) + 14)) * secs + S.botsOf("drone") * 20 / (2 * way / 9 + 4) * 18 * HOUR + mine("pick"), { n: carriers });
  /* one trip down with olives and one with oil; the drivers take the vehicles that carry most */
  const part = S.shares(), shops = OUT.filter(k => part[k] > 0), far = shops.length ? sum(shops, k => Math.abs(STOP[k] - STOP[PRESS[press].stop]) * part[k]) / sum(shops, k => part[k]) : 0, down = Math.abs(STOP[PRESS[press].stop] - STOP.load), D = [...at("drive"), ...Array(m.drive || 0).fill({ skill: { road: 3 } })];
  const each = r => { const d = RIDE[r.kind], full = Math.max(.6, S.least(r)); return { ol: (2 * down / d.speed + d.cap * full * (1 / d.rate + 1 / d.rate / 1.4) + 8) / (d.cap * full), oi: (2 * far / d.speed + d.oil * .6 * 2 / d.rate + 6) / (d.oil * .6) }; };
  const R = [...s.rides.filter(r => !r.lock && r.by !== -7), ...(m.ride ? [{ kind: m.ride }] : [])].map(each), per = R.map(a => a.ol + oil * Math.min(...R.map(b => b.oi))).sort((a, b) => a - b), dsecs = Math.max(4, S.dusk - S.start - .5) * HOUR * .8;
  add("drive", sum(D.map((w, i) => per[i] ? dsecs * (.82 + .06 * w.skill.road) / per[i] : 0), x => x) + mine("drive"), { n: D.length, you: mine("drive") });
  const helper = m.helper || S.s.workers.some(w => w.job === "press") ? 1.5 : 1, own = at("press"); add("press", (press === "own" ? own.length || m.helper ? PRESS.own.cap * 13 / 11 * Math.max(.8, sum(own, (w, i) => S.speed(w))) : 0 : PRESS[press].cap * (press === "miller" && !s.ownPress ? helper : 1)) + mine("press"), { you: mine("press") });
  /* customers on the square, and what the shops take */
  const sellers = at("sell").length + (m.sell || 0), stalls = s.market.stalls + (m.stall || 0), open = Math.min(stalls, sellers) / stalls, price = m.price || set.price; let crowd = 36 * [1, 1.65, 2.15, 2.5][Math.min(4, stalls) - 1] + (s.house.shop ? 14 : 0);
  const market = S.isOpen("market") ? crowd * Math.max(open, s.house.shop ? 1 : 0) * S.odds(price) * 1.3 : 0, more = k => S.isOpen(k) || m[k] ? S.demand(k) / S.busy(k) : 0, bottles = market + more("super") + more("city") + mine("sell"); add("sell", bottles / oil, { n: sellers, you: mine("sell"), market });
  const low = out.reduce((a, b) => b.cap < a.cap ? b : a), next = out.filter(o => o !== low).reduce((a, b) => b.cap < a.cap ? b : a); return { l: out, low, next, now: low.cap, oil, market };
}

/* what lies in front of a step and waits for it */
export function waiting(S, id) {
  const s = S.s, n = x => Math.round(x), oil = sum(Object.values(s.press), p => p.oil), b = sum(s.buckets, b => b.kg);
  if (id === "trees") { const t = Object.values(s.trees), y = t.filter(t => t.age < .35).length; return `${t.length - y} bear olives${y ? `, ${y} still small` : ""}`; }
  if (id === "pick") { const l = Object.values(s.trees).filter(t => t.kg > 3 && t.r >= s.set.ripe / 100); return l.length ? `${l.length} ripe ${l.length === 1 ? "tree waits" : "trees wait"}` : "no ripe tree waits"; }
  if (id === "carry") return b > 1 ? `${n(b)} kg in buckets wait` : "no full bucket waits";
  if (id === "drive") { const l = [s.pile > 1 && `${n(s.pile)} kg in the crates`, oil >= 1 && `${Math.floor(oil)} bottles at the press`].filter(Boolean); return l.length ? l.join(", ") + " wait" : "nothing waits for a driver"; }
  if (id === "press") { const k = sum(Object.values(s.press), p => p.kg); return k > 1 ? `${n(k)} kg wait at the press` : "the press waits for olives"; }
  const n1 = Math.floor(sum(OUT, k => S.isOpen(k) ? S.shelf(k).stock : 0)); return n1 >= 1 ? `${n1} ${n1 === 1 ? "bottle" : "bottles"} on the shelves` : "all shelves are empty";
}

/* what a bottle brings on average, after glass */
export function worth(S) { const q = S.shares(), a = sum(OUT, k => q[k]) || 1; return sum(OUT, k => q[k] * S.price(k)) / a - .3; }
/* the price on the square that brings the most when so many bottles a day are there to sell */
export function bestPrice(S, supply) { const [a, b, st] = SLIDERS.price; let best = S.s.set.price, v = 0; for (let p = a; p <= b; p += st) { const f = flow(S, { price: p }), x = Math.min(f.market, supply) * (p - .3); if (x > v * 1.005) { v = x; best = p; } } return best; }

/* everything that could be done now: what it costs once, what it costs a day and what it brings a day */
export function ideas(S) {
  const s = S.s, f = flow(S), v = worth(S), e = S.tough(), l = [], n = Object.keys(s.trees).length, free = S.places0(), at = j => s.workers.filter(w => here(w) && w.job === j).length, wage = FOLK.local.wage * e;
  const add = (id, stage, txt, m, once = 0, daily = 0) => { const g = flow(S, m), gain = (g.now - f.now) * v - daily; l.push({ id, stage, txt, once, gain, more: g.now - f.now, can: s.money >= once }); };
  if (free) { const k = Math.min(free, 4); add("plant", "trees", `Plant ${k} young ${k === 1 ? "tree" : "trees"} on your free places. Cut the giestas there first. The trees bear after a day or two and are grown after ${GROWN} days.`, { trees: k }, k * SAPLING); }
  else { const k = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(k => !s.terr.includes(k)); if (k) add("terrace", "trees", `Buy terrace ${k + 1} from Dona Amélia on the square, and plant six trees there to begin with.`, { trees: 6 }, TERRACE[k] + 6 * SAPLING); }
  add("picker", "pick", at("pick") ? "Hire one more picker." : "Hire somebody who picks. They sit outside the tavern and at the fountain.", { pick: 1 }, 0, wage);
  if (at("pick") && S.shaker(0) < 3) { const k = S.shaker(0) + 1; add("shaker", "pick", `Buy the ${SHAKERS[k - 1].name.toLowerCase()} from Firmino in the tool shop.`, { shaker: k }, SHAKERS[k - 1].price); }
  if (at("pick") > 1 && !at("carry") || f.low.id === "carry") add("carrier", at("carry") ? "carry" : "pick", "Hire somebody who only carries, so that the pickers stay at the trees.", { carry: 1 }, 0, wage);
  if (at("drive") < s.rides.length) add("driver", "drive", at("drive") ? "Hire a second driver. You have vehicles that stand still." : "Give somebody the job of driving. Nothing on the road moves alone.", { drive: 1 }, 0, wage);
  const big = s.rides.some(r => r.kind === "tractor") ? "truck" : "tractor"; if (at("drive") && S.places(big)[0] < S.places(big)[1] && !s.rides.some(r => r.kind === big)) add("ride", "drive", `Buy a ${RIDE[big].name.toLowerCase()} ${big === "truck" ? "from the dealer in the city" : "at the garage"}: ${RIDE[big].cap} kg in one trip.`, { ride: big }, RIDE[big].price, RIDE[big].keep * e);
  if (!s.ownPress) { if (!S.s.workers.some(w => w.job === "press") && s.set.press === "miller") add("helper", "press", "Let somebody help Senhor Albano at the mill. He then works half as fast again.", { helper: 1 }, 0, wage); if (s.set.press === "miller") add("coop", "press", "Join the cooperative. It keeps more, but it takes all you bring.", { press: "coop" }); add("press", "press", "Build your own press at the quinta. You keep all the oil.", { press: "own", helper: 1 }, PRESS.own.price, PRESS.own.keep * e + wage); }
  else if (!at("press")) add("presser", "press", "Put somebody at your press. It stands still.", { helper: 1 }, 0, wage);
  if (S.isOpen("market") && at("sell") < s.market.stalls) add("seller", "sell", "Put somebody behind your stall. Without a seller it is shut.", { sell: 1 }, 0, wage);
  else if (S.isOpen("market") && s.market.stalls < 4) add("stall", "sell", "Buy another place on the market and put a seller there.", { stall: 1, sell: 1 }, STALL * s.market.stalls, wage + 2.5 * e);
  for (const [k, n] of [["super", "supermarket"], ["city", "city"]]) if (!S.isOpen(k)) { add(k, "sell", `Open the ${n} on your sales board. It needs no seller, only a driver.`, { [k]: 1 }); break; }
  return l.sort((a, b) => b.gain - a.gain);
}

/* the money: average of the last days, without things bought to keep and without loans */
export const KEEP = { invest: 1, loan: 1, repay: 1 };
export const total = q => Object.entries(q).reduce((a, e) => a + (KEEP[e[0]] ? 0 : e[1]), 0);
export function money(S, n = 3) { const o = S.sums(n), d = S.s.books.length > 1 ? o.n : 1; return { in: total(o.in) / d, out: total(o.out) / d, bills: sum(S.dailyCosts(), c => c.x), days: S.s.books.length - 1 }; }
/* people who get a wage and stood around for most of yesterday, though somebody else does the same work. A lone picker has to wait for the trees now and then */
export const idlers = S => S.s.workers.filter(w => here(w) && S.wage(w) > 0 && w.kind !== "family" && w.slackDay === S.day && (w.slack || 0) > .7 && S.s.workers.some(q => q !== w && here(q) && q.job === w.job));

const n0 = x => String(Math.max(1, Math.round(x)));
/* the one thing to do now. Returns { txt, id }: first what costs money for nothing, then the slowest step */
export function advice(S, eur, skip = 0) {
  const s = S.s, f = flow(S), m = money(S), out = [], lazy = idlers(S), debt = s.loan && s.loan.debt || 0, spare = s.money - m.bills;
  if (s.money < 0) out.push({ id: "minus", txt: `The chest is empty. Buy nothing now. Sell what you have: ${waiting(S, "sell")}, ${waiting(S, "drive")}.` });
  if (lazy.length) { const w = lazy[0]; out.push({ id: "lazy", txt: `${w.name} stood around for most of yesterday and costs you ${eur(S.wage(w))} a day. Put them on Auto, or let them go until there is more to do.` }); }
  const back = () => { if (debt > 1 && spare > Math.min(debt, 250) + 60) out.push({ id: "debt", txt: `Pay back ${eur(Math.min(debt, Math.floor((spare - 60) / 10) * 10), 0)} of your loan. It costs you ${eur(debt * s.loan.rate * S.tough())} every night.` }); };
  /* a loan costs about one per cent a day, a tree brings far more: pay it back at once only when the money lies around */ if (spare > debt + 500) back();
  /* the price goes one step at a time */
  const p0 = s.set.price, p1 = bestPrice(S, Math.min(...f.l.filter(q => q.id !== "sell").map(q => q.cap))), p = Math.max(p0 - 1.5, Math.min(p0 + 1.5, p1)), price = () => { if (m.days && S.isOpen("market") && Math.abs(p - p0) >= .75) out.push({ id: "price", txt: `${p > p0 ? "You have few bottles, so they may cost more." : "You have more bottles than buyers, so make them cheaper."} Try ${eur(p)} each on the square. You change that on the sales board.` }); };
  if (f.low.id === "sell") price();
  const l = ideas(S).filter(q => q.stage === f.low.id && q.gain > 1), good = l.filter(q => q.can && s.money - q.once > m.bills); for (const q of good.sort((a, b) => a.once / a.gain - b.once / b.gain)) out.push({ id: q.id, txt: `${q.txt} ${q.once ? `It costs ${eur(q.once, 0)} and brings` : "That brings"} about ${n0(q.more)} more ${n0(q.more) === "1" ? "bottle" : "bottles"} and ${eur(q.gain, 0)} a day.` });
  if (!good.length && l.length) { const q = l.sort((a, b) => a.once - b.once)[0]; out.push({ id: "save", txt: `Save ${eur(q.once + m.bills, 0)} for the next step. ${q.txt}` }); }
  if (f.low.id !== "sell") price();
  if (!out.some(o => o.id === "debt")) back();
  if (!out.length) out.push({ id: "fine", txt: "I would change nothing today. Pick, press and sell, and save some money." }); return out[skip % out.length];
}
/* why this step is the slowest, in one sentence */
export function why(S, f = flow(S)) {
  const b = n0(f.now), k = { trees: `Your ${f.l[0].n} trees give enough olives for about ${b} bottles a day. Everybody else could do more.`, pick: `The pickers manage about ${b} bottles a day, and the trees give more.`, carry: `The buckets do not get to the crates fast enough: about ${b} bottles a day.`, drive: `Your drivers bring away about ${b} bottles a day, the olives and the oil together.`, press: `The press makes about ${b} bottles a day, and more olives than that arrive.`, sell: `You can sell about ${b} bottles a day, and you make more than that.` }; if (f.now < .6) return { drive: "Nobody drives, so nothing leaves the farm unless you take it yourself.", press: "Nobody works at your press.", sell: "Nobody sells your oil.", pick: "Nobody picks, unless you do it yourself.", trees: "You have no tree that bears olives yet.", carry: "Nobody carries the buckets." }[f.low.id]; return k[f.low.id];
}
