/* Olival: how the farm runs as a whole. Every step of the line from the tree to the customer gets one number, how many bottles
   a day it can handle; the smallest one holds up all the others. What Tia Albertina says and the first page of the notebook come
   from here (Samuel, 24 December 2026: "see which part of the process is the slowest"). It only counts, nothing here changes the farm. */
import { STOP, LANE, TER, slot } from "./map.js?v=350";
import { goods, ranked } from "./goods.js?v=350";
import { DAY, BUCKETS, RIDE, PRESS, SHAKERS, MACH, OUT, BOTTLE, CARE } from "./sim.js?v=350";

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), here = w => w.name !== "You", HOUR = DAY / 24;
export const STAGES = { trees: "Trees", pick: "Picking", carry: "Carrying", drive: "Driving", press: "Pressing", sell: "Selling" };

/* all steps of the line. m: what would be different, to find out what helps ({ trees: 4, pick: 1, shaker: 1, ... }) */
export function flow(S, m = {}) {
  const s = S.s, set = s.set, trees = Object.values(s.trees), /* a young tree counts for as much as its first olives are ripe, so the number goes up while you watch it grow */ grown = m.soon ? trees.map(t => ({ ...t, age: 1 })) : trees.filter(t => t.age >= .35).map(t => t.first ? { ...t, age: Math.min(t.age, t.r / .6) } : t), l = s.workers.filter(here), at = j => l.filter(w => (w.back || S.first(w)) === j), press = m.press || set.press, cut = Math.max(0, S.cut(press) - (press === "miller" && m.helper && !S.s.workers.some(w => S.first(w) === "press") ? .04 : 0)), up = m.mach && MACH[(s.press[press].up || 0)], oil = (.145 + .07 * .75) * (1 - cut) * S.mach(press, "oil") * (up ? up.oil : 1), out = [], add = (id, kg, o) => out.push({ id, name: STAGES[id], kg, cap: kg * oil, ...o });
  /* your own part: the average of the last days and today, as far as you did something */
  const pages = s.books.slice(-4), mine = k => { const d = pages.map(p => p.you && p.you[k] || 0), n = Math.max(1, Math.min(d.length - 1 + Math.max(.2, Math.min(1, (S.hour - 6) / 12)), 3.6)); return sum(d, x => x) / n; };
  add("trees", (sum(grown, t => t.age * (t.care ? CARE : 1)) + (m.trees || 0)) * S.full * .88 * S.ripening() * (m.sensors && !S.owns("sensors") ? 1.125 : 1), { n: grown.length, young: trees.length - grown.length });
  /* one tree after the other: walk, net, beat, gather, and the way to the crates when nobody carries */
  const Y = S.yields, load = S.full * .85, way = grown.length ? sum(grown, t => { const q = slot(t.i); return Math.abs(LANE - q.x) + (q.k + 1) * TER.step + 10; }) / grown.length : 40, carriers = at("carry").length + (m.carry || 0) + (S.botsOf("drone") + (m.drone || 0) > 0 ? 1 : 0), secs = Math.max(1, set.hours - .9) * HOUR;
  const P = at("pick").map(w => [S.speed(w), 4.6 * (.75 + w.skill.back * .09)]); for (let i = 0; i < (m.pick || 0); i++) P.push([.93, 4.6 * .98]);
  const combs = Array.from({ length: s.combs }, (_, i) => S.shaker(i)).concat(m.comb || []).sort((a, b) => b - a), beat = i => combs[i] ? SHAKERS[combs[i] - 1].x : 1, net = S.owns("nets") || m.nets ? 22 : 28;
  const bees = S.botsOf("bees") + (m.bees || 0), ship = S.botsOf("ship") + (m.ship || 0); let pick = sum(P.map(([v, walk], i) => load / (net / v + load / 1.2 / Y / (v * beat(i)) + load / (4 * Math.sqrt(Y) * v) + 9 + (carriers ? 0 : load / BUCKETS * (2 * way / walk + 5)))), x => x) * secs; pick += (S.botsOf("robot") + (m.robot || 0)) * .8 * Y * (S.tech("claw") ? 2.1 : 1) * 18 * HOUR * .6 + bees * 2.4 * Math.sqrt(Y) * 18 * HOUR; add("pick", pick + mine("pick"), { n: P.length, you: mine("pick") });
  if (carriers) add("carry", sum([...at("carry"), ...Array(m.carry || 0).fill({ skill: { back: 3 } })], w => S.yoke / (2 * way / (4.6 * (S.tech("suit") ? 1.25 : 1) * (.75 + w.skill.back * .09)) + 14)) * secs + (S.botsOf("drone") + (m.drone || 0)) * (S.tech("rotor") ? 60 / (2 * way / 14 + 9) : 20 / (2 * way / 9 + 4)) * 18 * HOUR + bees * 2.4 * Math.sqrt(Y) * 18 * HOUR + mine("pick"), { n: carriers });
  /* one trip down with olives and one with oil; the drivers take the vehicles that carry most */
  const part = S.shares(), shops = OUT.filter(k => part[k] > 0), far = shops.length ? sum(shops, k => Math.abs(STOP[k] - STOP[PRESS[press].stop]) * part[k]) / sum(shops, k => part[k]) : 0, down = Math.abs(STOP[PRESS[press].stop] - STOP.load), D = [...at("drive"), ...Array(m.drive || 0).fill({ skill: { road: 3 } })];
  const each = r => { const d = RIDE[r.kind], full = Math.max(.6, S.least(r)); return { ol: (2 * down / d.speed + d.cap * full * (1 / d.rate + 1 / d.rate / 1.4) + 8) / (d.cap * full), oi: (2 * far / d.speed + d.oil * .6 * 2 / d.rate + 6) / (d.oil * .6) }; };
  const R = [...s.rides.filter(r => !r.lock && r.by !== -7), ...(m.ride ? [{ kind: m.ride }] : [])].map(each), per = R.map(a => a.ol + oil * Math.min(...R.map(b => b.oi))).sort((a, b) => a - b), dsecs = Math.max(4, S.dusk - S.start - .5) * HOUR * .8;
  add("drive", sum(D.map((w, i) => per[i] ? dsecs * (.82 + .06 * w.skill.road) / per[i] : 0), x => x) + ship * 13 * HOUR * .8 / ((2 * down / 15 + 16) / 400 + oil * (2 * far / 15 + 14) / 260) + mine("drive"), { n: D.length, you: mine("drive") });
  const helper = m.helper || S.s.workers.some(w => S.first(w) === "press") ? 1.5 : 1, own = at("press"); add("press", S.mach(press, "x") * (up ? up.x : 1) * (press === "own" ? own.length || m.helper ? PRESS.own.cap * 13 / 11 * Math.max(.8, own.map(w => S.speed(w)).concat(m.helper ? .93 : []).reduce((a, v, i) => a + v * (i ? .45 : 1), 0)) : 0 : PRESS[press].cap * (press === "miller" && !s.ownPress ? helper : 1)) + mine("press"), { you: mine("press") });
  /* what the open places would buy at the prices that bring the most, or at the prices you set yourself */
  const sellers = at("sell").length + (m.sell || 0), auto = !!set.auto && !(s.story && s.story.on), market = S.isOpen("market") ? S.wanted("market", set.price, m) : 0, bottles = (auto ? S.best4(1e9, m).most : sum(OUT, k => S.isOpen(k) || m[k] ? S.wanted(k, S.price(k), m) : 0)) + mine("sell"); add("sell", bottles / oil, { n: sellers, you: mine("sell"), market });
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
export function worth(S) { const q = S.shares(), a = sum(OUT, k => q[k]) || 1; return sum(OUT, k => q[k] * S.price(k)) / a - BOTTLE; }
export const bills = S => sum(S.dailyCosts(), c => c.x);
/* what the farm makes a day when everything runs as it does now, before the bills. With m: after something new */
export function makes(S, m = {}, f = flow(S, m)) { const n = Math.min(...f.l.filter(q => q.id !== "sell").map(q => q.cap)); return S.s.set.auto && !(S.s.story && S.s.story.on) ? S.best4(n, m).money : f.now * worth(S); }
/* what so many kilos of olives will bring once they are oil on a shelf */
export const kilos = (S, kg) => kg * flow(S).oil * worth(S);
/* the number beside your money: what comes in an hour, wages and upkeep already taken off */
export const income = S => (makes(S) - bills(S)) / 24;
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
  if (s.money < 0) out.push({ id: "minus", txt: `The chest is empty. Buy nothing now. Pick yourself, that costs nothing. There is still something to sell: ${waiting(S, "sell")}, ${waiting(S, "drive")}.` });
  if (lazy.length) { const w = lazy[0]; out.push({ id: "lazy", txt: `${w.name} stood around for most of yesterday and costs you ${eur(S.wage(w))} a day. Put them on Auto, or let them go until there is more to do.` }); }
  const back = () => { if (debt > 1 && spare > Math.min(debt, 250) + 60) out.push({ id: "debt", txt: `Pay back ${eur(Math.min(debt, Math.floor((spare - 60) / 10) * 10), 0)} of your loan. It costs you ${eur(debt * s.loan.rate * S.tough())} every night.` }); };
  /* a loan costs about one per cent a day, a tree brings far more: pay it back at once only when the money lies around */ if (spare > debt + 500) back();
  /* only for those who set the prices themselves */
  const p0 = s.set.price, p1 = S.best4(Math.min(...f.l.filter(q => q.id !== "sell").map(q => q.cap))).p.market || p0, price = () => { if (!s.set.auto && m.days && S.isOpen("market") && Math.abs(p1 - p0) >= .75) out.push({ id: "price", txt: `${p1 > p0 ? "You have few bottles, so they may cost more." : "You have more bottles than buyers, so make them cheaper."} Try ${eur(p1)} each on the square, or let your people set the prices.` }); };
  if (f.low.id === "sell") price();
  for (const q of ranked(S).slice(0, 4)) { const h = Math.round(q.gain / 24 * 10) / 10, price = q.price ? `It costs ${eur(q.price, 0)}${h > 0 ? ` and brings about ${eur(h, 1)} an hour` : ""}.` : h > 0 ? `That brings about ${eur(h, 1)} an hour.` : ""; out.push({ id: q.id, go: q.id, txt: `${q.can ? "" : `Save ${eur(q.price, 0)} for the next step. `}${q.txt} ${q.can ? price : h > 0 ? `That brings about ${eur(h, 1)} an hour.` : ""}`.trim() }); }
  if (f.low.id !== "sell") price();
  if (!out.some(o => o.id === "debt")) back();
  if (!out.length) out.push({ id: "fine", txt: "I would change nothing today. Pick, press and sell, and save some money." }); return out[skip % out.length];
}
/* why this step is the slowest, in one sentence */
export function why(S, f = flow(S)) {
  const b = n0(f.now), k = { trees: `Your ${f.l[0].n} trees give enough olives for about ${b} bottles a day. Everybody else could do more.`, pick: `The pickers manage about ${b} bottles a day, and the trees give more.`, carry: `The buckets do not get to the crates fast enough: about ${b} bottles a day.`, drive: `Your drivers bring away about ${b} bottles a day, the olives and the oil together.`, press: `The press makes about ${b} bottles a day, and more olives than that arrive.`, sell: `You can sell about ${b} bottles a day, and you make more than that.` }; if (f.now < .6) return { drive: "Nobody drives, so nothing leaves the farm unless you take it yourself.", press: "Nobody works at your press.", sell: "Nobody sells your oil.", pick: "Nobody picks, unless you do it yourself.", trees: "You have no tree that bears olives yet.", carry: "Nobody carries the buckets." }[f.low.id]; return k[f.low.id];
}
