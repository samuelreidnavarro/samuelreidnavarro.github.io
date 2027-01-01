/* Olival: the clicker (Samuel, 26 December 2026: "Oliveiro, but in 3D"). Five steps in a row (Samuel: "harvesting, transport to press, press, transport to retail, retail", and planting before them). Everything is bought on the phone
   (shop.js) and stands in the valley (units.js). The slowest step decides what comes in. Here are only the numbers: no picture, no buttons.
   Everything lives in s.click of the save: n how many of each unit you have, b how many you ever bought, up its upgrades. The older parts of the save stay as they are. */
import { TER, SLOTS, placesOf, slot, rowOf, nth } from "./map.js?v=470";
import { TECH, GROVE } from "./tech.js?v=470"; import * as H from "./hard.js?v=470";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* hardcore mode: other numbers for everything (hard.js). The childhood is the same in both. The flag is S.s.hard */ export const hard = S => !!S.s.hard && !(S.s.story && S.s.story.on);
/* price, kilos a second and the cut of one unit */ const cost = (S, u) => hard(S) && H.UNIT[u.id] ? H.UNIT[u.id][0] : u.cost, pace = (S, u) => hard(S) ? (H.UNIT[u.id] || [0, 0])[1] / 60 : u.rate, exists = (S, id) => !hard(S) || !!H.UNIT[id];
/* twenty places for the harvesters, ten for each step after them (Samuel, 29 December 2026: "10 slots for shops, 2 shops, press, 2 press", so that people go to the next tier and the valley does not fill with stands); big things take more than one */
export const PLACES = 20, places = st => st ? 10 : PLACES, needs = st => st ? [2, 4, 7, 10] : NEED;
/* kilos: a grown tree bears 30 at first (Samuel, 27 December 2026: "a realistic cap for a starting tree is 30 kilos"), it was 135 before. KILO makes every amount of olives smaller by as much and the price of a kilo higher by as much, so that no farm earns more or less than it did */
const KILO = 30 / 135;
export const STEPS = [{ id: "grove", name: "Harvest", verb: "picked", at: "the harvest" }, { id: "road", name: "To press", verb: "brought to the press", at: "the way to the press" }, { id: "press", name: "Press", verb: "pressed", at: "the press" }, { id: "out", name: "To shops", verb: "brought to the shops", at: "the way to the shops" }, { id: "market", name: "Shops", verb: "sold", at: "the shops" }];
const COST = [40, 420, 4500, 5e4, 6e5, 8e6, 1.1e8], RATE = [1, 7, 40, 200, 1300, 8000, 32000], DEAR = [.85, .75, .95, .75, .9], SIZE = [1, 1, 1, 1, 2, 4, 5];
/* id (an old one, the saved farms know it), name, a line about it, four upgrades. Each makes all of them 70% faster */
const LIST = [
  [["picker", "Drunkard", "Paid in wine. Hits most of the trees.", ["Better wine", "Even better wine", "A barrel under the tree", "The key to the cellar"]],
    ["pole", "WWOOFer", "Works for soup, a bed and a sunset.", ["A second soup", "A hammock each", "Wi-Fi in the olive grove", "A certificate with a stamp"]],
    ["rake", "Professional", "Sends an invoice, and it is worth it.", ["Their own gloves", "A company car", "A bonus in olive oil", "An office up in the tree"]],
    ["shaker", "Shaker tractor", "Grabs the trunk and says good morning.", ["Rubber jaws", "Umbrella catcher", "Second gear", "Earthquake permit"]],
    ["straddle", "Harvesting machine", "Drives over the whole tree, politely.", ["Night lights", "Wider arches", "Row memory", "It hums fado"]],
    ["robots", "Robot team", "Each one has a name. They insisted.", ["Softer fingers", "Night vision", "Self-repair", "They hum in thirds"]],
    ["swarm", "Bee drones", "Forty little rotors, one opinion.", ["Bigger hive", "Formation flying", "Honey batteries", "The queen takes over"]]],
  [["donkey", "Donkey", "Knows the way. Disagrees with the time.", ["Carrots", "New shoes", "A second opinion", "Donkey foreman"]],
    ["ape", "Three-wheeler", "Forty years old and one careful owner.", ["Roof rack", "New clutch", "Shortcut past the chapel", "A fourth wheel"]],
    ["tractor", "Tractor", "Top speed: a queue of fourteen cars.", ["Second trailer", "Fresh diesel", "Road tyres", "They finally wave you past"]],
    ["lorry", "Lorry", "Olives to the brim, tarpaulin flapping.", ["Tipping bed", "Second driver", "Double shift", "Convoy"]],
    ["cable", "Cable car", "Olives with a view of the river.", ["Bigger cabins", "Thicker rope", "It runs at night", "A window seat"]],
    ["drones", "Carrier drones", "One crate each, straight down the hill.", ["Longer rotors", "Second crate", "No queue in the sky", "They land on a coin"]],
    ["airship", "Olive airship", "Shaped like the cargo.", ["Lighter crates", "Tailwind contract", "Rooftop landing", "Second moon"]]],
  [["mortar", "Stone mortar", "Arms, stone, patience.", ["Heavier pestle", "Taller stool", "Both cousins", "Patience, bottled"]],
    ["stones", "Millstones", "Granite wheels that go round all winter.", ["Dressed granite", "Third wheel", "Water power", "They sing in tune"]],
    ["beam", "Beam press", "A whole tree trunk, used as a lever.", ["Longer beam", "New mats", "Heavier stone", "Archimedes approves"]],
    ["hydraulic", "Hydraulic press", "Quiet, and then very serious.", ["Taller stack", "Double pump", "Steel columns", "Four hundred bars"]],
    ["decanter", "Press factory", "Olives in at one end, oil out at the other.", ["A second line", "Night shift", "Robots at the belt", "It runs itself"]],
    ["sonic", "Sound press", "Plays one note, and the oil comes out.", ["Second octave", "Tuned to A", "Bats as consultants", "Perfect fifth"]],
    ["cathedral", "Black hole press", "Olives fall in. Only the oil gets out.", ["A stronger pull", "A third ring", "Time runs slower inside", "It asks for more olives"]]],
  [["bike", "Delivery bicycle", "Six bottles, two wheels, one hill.", ["Bigger basket", "New brakes", "Strong legs", "Downhill both ways"]],
    ["van", "Delivery van", "Smells of oil, sounds like a van.", ["Shelves inside", "Knows every alley", "Early start", "Parks anywhere"]],
    ["trailer", "Long lorry", "It needs the whole bend.", ["Motorway pass", "Second trailer", "Night route", "Eighteen more wheels"]],
    ["rabelo", "River boat", "It used to carry port. It was bored.", ["Broader sail", "Longer oar", "River lights", "Tide timetable"]],
    ["plane", "Cargo plane", "Lands in the vineyard, says sorry.", ["More seats out", "Shorter runway", "Tailwind friend", "Window seats for bottles"]],
    ["train", "Oil train", "One line, one whistle, all your oil.", ["More wagons", "Electrified line", "Skip the small stations", "On time, once"]],
    ["rocket", "Oil rocket", "Extra virgin, extra terrestrial.", ["It comes back", "Second stage", "Olive wood nose", "Weekly service"]]],
  [["door", "Kitchen door", "Bring your own bottle.", ["Bigger funnel", "A sign on the road", "Free taste of bread", "Everyone's cousin"]],
    ["fair", "Fair stall", "Between the socks and the live chickens.", ["Front row", "Louder uncle", "Striped awning", "Fairs on weekdays"]],
    ["grocer", "Corner grocer", "Third shelf, next to the candles.", ["Eye level", "Paper wrapping", "Credit in a notebook", "Second shelf too"]],
    ["tasca", "Tasca", "Every cod arrives swimming.", ["Bottle on the table", "Cod on Tuesdays", "Cod on all days", "Refill the refill"]],
    ["super", "Supermarket", "Aisle seven smells better now.", ["End of the aisle", "Loyalty card", "Five-litre jug", "Aisles six to nine"]],
    ["ship", "Export ship", "Next stop, São Paulo.", ["More containers", "Newark stop", "Macau stop", "The whole fleet"]],
    ["moon", "Moon tasca", "The cod floats. So does the bill.", ["Magnetic plates", "View of the Douro", "Crater terrace", "Mars wants one too"]]]
];
export const NEED = [3, 8, 14, 20], UPCOST = [12, 150, 3000, 6e4];
export const UNITS = [], UNIT = {};
LIST.forEach((l, st) => l.forEach(([id, name, note, ups], t) => { const u = { id, name, note, ups, st, t, cost: Math.round(COST[t] * DEAR[st]), rate: RATE[t] * KILO, size: SIZE[t] }; UNITS.push(u); UNIT[id] = u; }));

/* tools: whoever picks has them in the hands, you and everybody you hired (Samuel, 26 December 2026: "it's just tools, and workers"). Every tool makes the people half as fast again. And the net below the tree. And what makes the trees bigger (tech.js has the words) */
export const TOOLS = [["shaker1", "Vibrator", "Hooks on to a branch and shakes it.", 250], ["nets", "Lighter net", "Opens and folds with two taps, not four.", 1500], ["shaker2", "Strong vibrator", "Twice as many olives with every shake.", 9e3], ["fold", "", "", 6e4], ["shaker3", "Carbon vibrator", "The branch gives up at once.", 4e5], ["blast", "", "", 6e6], ["ray", "", "", 3e7], ["root", "", "", 1.5e8]].map(([id, name, note, cost]) => ({ id, name: name || TECH[id].name, note: note || TECH[id].note, cost, net: id === "nets" || id === "fold" }));
/* tools against the leaves in the heap (Samuel, 27 December 2026). Each takes the place of the one before, and all oil of the farm sells for 10% more. s.click.sieve: 0 to 4 */
export const LEAF = [["sieve1", "Olive rake", "Combs every leaf out within a hand's width.", 400], ["sieve2", "Leaf blower", "Hold it over the heap and the leaves fly off.", 2.5e4], ["sieve3", "Shaking sieve", "Shakes two of three leaves out before you begin.", 8e5], ["sieve4", "Leaf cyclone", "Sucks out every leaf by itself.", 4e7]].map(([id, name, note, cost]) => ({ id, name, note, cost, leaf: 1 }));
/* what the six older upgrades of the soil cost. A farm that had some of them gets every step of the new tree up to that price */ const OLDSOIL = [["compost", 300], ["prune", 3500], ["water", 4e4], ["graft", 5e5], ["fungus", 9e6], ["giant", 2.5e8]];
export const BRANCHES = Object.keys(GROVE), soil = (S, k) => (C(S).soil || {})[k] || 0;
export const nextSoil = S => BRANCHES.filter(k => soil(S, k) < 4).map(k => { const n = soil(S, k), q = hard(S) ? { ...GROVE[k], ...H.GROVE[k] } : GROVE[k]; return { id: k, to: n + 1, name: q.step[n], branch: q.name, note: hard(S) && k !== "fast" && k !== "kind" ? H.more(1, (q.at[n + 1] / q.at[n]) ** ((k === "many" ? 1 : 3) * H.YIELD)) : q.say(q.at[n], q.at[n + 1]), cost: q.cost[n], pic: q.pic[n] }; });
export function better(S, k) { const q = nextSoil(S).find(q => q.id === k); if (!q || S.s.money < q.cost) return false; spend(S, q.cost, q.name); (C(S).soil || (C(S).soil = {}))[k] = q.to; return true; }
const LAND = [0, 250, 1500, 9e3, 6e4, 4e5, 3e6, 2.5e7, 2e8, 2e9, 2e10, 2e11, 2e12, 2e13];

export const PRICE = .8 / KILO, SPELL = 60; /* euros for a kilo that went all the way, and how many seconds of the farm's work a full tree picked by hand is worth on top */
const GROW = 180, grow1 = S => hard(S) ? H.GROW : GROW, full_ = S => S.grove("fast"); /* seconds until a young tree is grown, and until an empty one is full again */
export const RIVAL = 1000;    /* what the Spanish company earns a second: with more you have won */

const C = S => S.s.click, N = (S, id) => C(S).n[id] || 0;
export const count = N, lvl = (S, id) => C(S).up[id] || 0, bought = (S, id) => C(S).b[id] || 0;
export const used = (S, st) => UNITS.reduce((a, u) => a + (u.st === st ? N(S, u.id) * u.size : 0), 0);
/* what an upgrade and a tool make faster */ export const better_ = S => hard(S) ? H.UP : 1.7, handy = S => hard(S) ? H.HAND : 1.5;
export const each = (S, id) => pace(S, UNIT[id]) * better_(S) ** lvl(S, id) * (PEOPLE.includes(id) ? handy(S) ** hands(S) * (hard(S) ? H.SKILL : 1.08) ** learnt(S) : 1);
/* ---- the olives on the trees (Samuel, 27 December 2026: "I can just keep upgrading the rest without ever having to plant more trees... it should be painful") ----
   Everything the farm sells grew on a tree before. A full tree bears CROWN kilos at first. How many more later follows from what you see on it: how big the tree is, how many olives hang there and how thick they are (GROVE in tech.js). The harvesters empty one tree after the other; when all are bare, only what grows comes in.
   t.kg is what the picture shows (S.full kilos are a full crown); crown() says how many kilos of the farm's account that is */
const CROWN = 30;
export const trees = S => Object.keys(S.s.trees).length, crown = S => CROWN * (S.grove("size") ** 3 * S.grove("many") / GROVE.many.at[0] * S.grove("big") ** 3) ** (hard(S) ? H.YIELD : 1);
export const load = (S, t) => t.kg / S.full * crown(S), hanging = S => Object.values(S.s.trees).reduce((a, t) => a + load(S, t), 0), room_ = S => Object.values(S.s.trees).reduce((a, t) => a + (t.age >= .35 ? t.age * crown(S) : 0), 0);
export const grows = S => room_(S) / full_(S);
export const rate = (S, st) => UNITS.reduce((a, u) => a + (u.st === st ? N(S, u.id) * each(S, u.id) : 0), 0);
export const rates = S => STEPS.map((_, i) => rate(S, i));
/* the slowest of the five steps, or "you" (the page Planting) when less grows than they could take */
export const slowest = S => { const r = rates(S), m = Math.min(...r); return grows(S) < m ? "you" : r.indexOf(m); };
/* what a kilo sells for, and what stays of it. In hardcore everybody on its way takes a cut, the average of those who do the step */
export const sieved = S => hard(S) ? H.SIEVE : .1, full$ = S => (hard(S) ? H.PRICE : PRICE) * (1 + sieved(S) * (C(S).sieve || 0)) * S.grove("kind");
export const cut = (S, st) => { if (!hard(S)) return 0; let a = 0, b = 0; for (const u of UNITS) if (u.st === st && N(S, u.id) && H.UNIT[u.id]) { const x = N(S, u.id) * each(S, u.id); a += x; b += x * H.UNIT[u.id][2]; } return a ? b / a : 0; }, cutOf = (S, id) => hard(S) && H.UNIT[id] ? H.UNIT[id][2] : 0, cuts = S => hard(S) ? STEPS.reduce((a, _, i) => a + cut(S, i), 0) : 0;
/* six kilos of olives make a litre of oil, as in a real press (Samuel, 31 December 2026: "realistic amounts: amounts of olives per tree, amount of oil per kg"). In hardcore the litre sells for 9 euros, which is where the price of a kilo comes from */ export const LITRE = 6, litres = kg => { const l = kg / LITRE; return `${l < 10 ? l.toFixed(1) : l < 1e4 ? Math.round(l).toLocaleString("en") : l < 1e6 ? (l / 1e3).toFixed(1) + "k" : (l / 1e6).toFixed(1) + "M"} litres`; };
const oil_ = S => hard(S) ? Math.max(.1, full$(S) - cuts(S)) : full$(S);
/* what the farm can keep up, and what comes in right now */ const steady = S => C(S) ? Math.min(grows(S), ...rates(S)) * oil_(S) : 0;
export const income = S => !C(S) ? 0 : C(S).flow === undefined || S.s.story && S.s.story.on ? steady(S) : C(S).flow * oil_(S);
/* how large the farm is, always on the scale of the normal game: there it is the income, in hardcore the slow income is put on that scale. Whoever asks "is it big enough for this" (goals, story, news) asks here, with euros a second of the normal game. perTime() says such a sum in words, as it is in this farm */
export const fame = S => hard(S) ? H.fame(income(S)) : income(S), perTime = (S, x) => { const m = hard(S) ? H.minute(x) : x; return `€${m >= 1e9 ? m / 1e9 + " billion" : m >= 1e6 ? m / 1e6 + " million" : m.toLocaleString("en")} a ${hard(S) ? "minute" : "second"}`; };
/* hitting a tree yourself drives the whole farm on (Samuel, 27 December 2026: "should give a temporary bonus, because otherwise it doesn't really make a lot of sense to do it"). s.click.rush goes from 0 to 1 while olives come down, a whole tree fills it, and it runs out within RUSH seconds after you stop. Full, everything works three times as fast */
export const RUSH = 90, boost = S => 1 + (hard(S) ? .5 : 2) * Math.min(1, (C(S) && C(S).rush || 0) * 1.25), spur = (S, part) => { C(S).rush = Math.min(1, (C(S).rush || 0) + part * 1.1); };
/* what olives in the hand bring: the kilos, and the whole farm works a little harder for them */
export const worth = (S, kg) => hard(S) ? /* you pick and sell them yourself: nobody takes a cut, and there is nothing on top */ kg / S.full * crown(S) * full$(S) : kg / S.full * crown(S) * oil_(S) + income(S) * SPELL * Math.min(1.5, kg / S.full);

const one = (S, u, n) => cost(S, u) * (hard(S) ? H.DEARER : 1.15) ** n;
export const price = (S, id, k = 1) => { let x = 0; const n = N(S, id); for (let i = 0; i < k; i++) x += one(S, UNIT[id], n + i); return Math.ceil(x); };
export const back = (S, id) => Math.floor(one(S, UNIT[id], Math.max(0, N(S, id) - 1)) * .5);
/* is there a place for one more? Otherwise which old ones go, the weakest first. null: only better ones are left */
export function room(S, id) {
  const u = UNIT[id]; let need = used(S, u.st) + u.size - places(u.st); const out = []; if (need <= 0) return out;
  for (const o of UNITS.filter(o => o.st === u.st && o.t < u.t)) for (let i = N(S, o.id); i > 0 && need > 0; i--) { out.push(o.id); need -= o.size; }
  return need > 0 ? null : out;
}
/* the price after the old ones are traded in */
export function deal(S, id) { const out = room(S, id); if (!out) return null; const c = { ...C(S).n }; let x = 0; for (const o of out) { c[o]--; x += one(S, UNIT[o], c[o]) * .5; } return { out, back: Math.floor(x), cost: Math.max(0, price(S, id) - Math.floor(x)) }; }
/* shown as soon as the one before it is there: you always see the next thing, not the last */
export const known = (S, u) => exists(S, u.id) && (u.t === 0 || bought(S, u.id) > 0 || UNITS.some(o => o.st === u.st && o.t >= u.t - 1 && bought(S, o.id) > 0));
const spend = (S, x, what) => { S.pay("invest", x, what); C(S).at++; };
export function buy(S, id) {
  const d = deal(S, id); if (!d || S.s.money < d.cost) return null; for (const o of d.out) C(S).n[o]--; C(S).n[id] = N(S, id) + 1; C(S).b[id] = bought(S, id) + 1; spend(S, d.cost, UNIT[id].name); S.on("unit", { id, out: d.out }); return d;
}
export function sell(S, id) { if (!N(S, id)) return 0; const x = back(S, id); C(S).n[id]--; C(S).at++; S.earn("sold", x); S.on("unit", { id, sold: 1 }); return x; }
export const upPrice = (S, id) => cost(S, UNIT[id]) * (hard(S) ? H.UPCOST : UPCOST)[lvl(S, id)];
export const upReady = (S, id) => { const l = lvl(S, id); return l < 4 && bought(S, id) >= needs(UNIT[id].st)[l]; };
export function upgrade(S, id) { if (!upReady(S, id) || S.s.money < upPrice(S, id)) return false; const x = upPrice(S, id); C(S).up[id] = lvl(S, id) + 1; spend(S, x, UNIT[id].ups[lvl(S, id) - 1]); S.on("unit", { id, up: 1 }); return true; }

/* ---- trees, terraces and tools ---- */
export const treePrice = S => { const n = trees(S); if (hard(S)) return H.tree(n); return n < 5 ? [10, 10, 14, 19, 25][n] : Math.ceil(30 * 1.085 ** (n - 4)); };
export const spots = S => { const l = []; for (const k of S.s.terr) for (const i of placesOf(k)) if (!S.s.trees[i]) l.push(i); return l; };
/* the next tree goes beside those that stand already, never far off with a gap in between */
export const nextSpot = S => { const all = spots(S), k = all.length ? rowOf(all[0]) : 0, on = Object.keys(S.s.trees).filter(i => rowOf(+i) === k).map(i => nth(+i)); let best = all[0], d = 1e9; if (on.length) for (const i of all) if (rowOf(i) === k) { const e = Math.min(...on.map(n => Math.abs(n - nth(i)))); if (e < d) { d = e; best = i; } } return best; };
/* farms that began with a gap between the first two trees: the second one moves up */
const closeUp = S => { const t = S.s.trees, a = SLOTS / 2 + 11; if (Object.keys(t).length === 2 && t[10] && t[11] && !(S.s.story && S.s.story.on)) { t[a] = { ...t[11], i: a }; delete t[11]; if (S.s.story && S.s.story.tree === 11) S.s.story.tree = a; } };
export function plant(S) { const i = nextSpot(S), x = treePrice(S); if (i === undefined || S.s.money < x) return -1; spend(S, x, "Young trees"); (S.s.clear || (S.s.clear = {}))[i] = 1; S.s.trees[i] = { i, age: .06, kg: 0, r: 0, net: 0, first: 1 }; S.on("planted", { spot: i, ...slot(i) }); return i; }
export const nextLand = S => { for (let k = 0; k < TER.n; k++) if (!S.s.terr.includes(k)) return k; return -1; };
/* the same as slowest, but "full" when the whole hill is planted and every tree is at its best: then nothing holds you up that money could change */ export const held = S => { const k = slowest(S); return k === "you" && nextLand(S) < 0 && !nextSoil(S).length && !spots(S).length ? "full" : k; };
export const landPrice = S => (hard(S) ? H.LAND : LAND)[Math.min(LAND.length - 1, S.s.terr.length)];
export function land(S) { const k = nextLand(S), x = landPrice(S); if (k < 0 || S.s.money < x) return -1; spend(S, x, "Terrace"); S.s.terr.push(k); return k; }
export const has = (S, id) => id === "nets" ? S.owns("nets") : /^shaker/.test(id) ? S.shaker(0) >= +id.slice(-1) : /^sieve/.test(id) ? (C(S).sieve || 0) >= +id.slice(-1) : S.tech(id);
/* who picks by hand, how many tools there are for them, and the best one */ export const PEOPLE = ["picker", "pole", "rake"], hands = S => TOOLS.filter(t => !t.net && has(S, t.id)).length, inHand = S => { const l = TOOLS.filter(t => !t.net && has(S, t.id)); return l.length ? l[l.length - 1].id : "stick"; };
/* every tool has five levels (Samuel, 26 December 2026): harder, faster to charge, wider. What they cost from the second to the fifth. The three vibrators share theirs, so a better one is never worse. The people who pick have the same tools: 8% faster with every level */
export const LEVELS = { stick: ["Stick", "Hits harder and wider, charges faster", [40, 250, 2500, 3e4]], net: ["Net", "Opens and folds faster. From level 3 a lighter net needs one tap", [120, 900, 8e3, 7e4]], shaker: ["Vibrator", "Shakes harder, more branch at once", [900, 6e3, 5e4, 6e5]], blast: ["", "Fills faster, a wider and harder ring", [9e6, 3e7, 1e8, 4e8]], ray: ["", "Warms up faster, a wider and stronger beam", [5e7, 2e8, 8e8, 3e9]], root: ["", "At full strength sooner, shakes harder", [3e8, 1.2e9, 5e9, 2e10]] };
export const level = (S, k) => (C(S).lv || {})[k] || 1, learnt = S => Object.keys(LEVELS).reduce((n, k) => n + (k === "net" ? 0 : level(S, k) - 1), 0);
export const nextLevels = S => Object.keys(LEVELS).filter(k => level(S, k) < 5 && (!hard(S) || H.LEVEL[k]) && (k === "stick" || k === "net" || has(S, k === "shaker" ? "shaker1" : k))).map(k => ({ id: k, name: LEVELS[k][0] || TECH[k].name, note: LEVELS[k][1], to: level(S, k) + 1, cost: (hard(S) ? H.LEVEL[k] : LEVELS[k][2])[level(S, k) - 1] }));
export function levelUp(S, k) { const q = nextLevels(S).find(q => q.id === k); if (!q || S.s.money < q.cost) return false; spend(S, q.cost, q.name); (C(S).lv || (C(S).lv = {}))[k] = q.to; return true; }
const toolPrice = (S, t) => hard(S) ? H.TOOL[t.id] : t.cost;
/* the next one for the hands and the next net */ export const nextTools = S => [TOOLS.find(t => !t.net && !has(S, t.id) && toolPrice(S, t)), TOOLS.find(t => t.net && !has(S, t.id)), LEAF.find(t => !has(S, t.id))].filter(Boolean).map(t => ({ ...t, cost: toolPrice(S, t) }));
export function tool(S, id) {
  const q = TOOLS.find(t => t.id === id) || LEAF.find(t => t.id === id), s = S.s; if (!q || has(S, id) || !toolPrice(S, q) || s.money < toolPrice(S, q)) return false; spend(S, toolPrice(S, q), q.name);
  if (/^sieve/.test(id)) s.click.sieve = +id.slice(-1); else if (id === "nets") (s.gear || (s.gear = {})).nets = 1; else if (/^shaker/.test(id)) { const n = +id.slice(-1); s.combs = (s.combs || 0) + 1; if (n > 1) s["comb" + n] = (s["comb" + n] || 0) + 1; }
  else { (s.tech || (s.tech = {}))[id] = 1; } return true;
}

/* Developer mode (Samuel, 31 December 2026: "unlimited money and all the tools"). What you had is kept in s.dev and comes back when it is switched off; units and trees bought meanwhile stay */
const RICH = 1e18, OWNED = ["money", "combs", "comb2", "comb3", "gear", "tech"];
export function dev(S, on) {
  const s = S.s; if (!!s.dev === on) return; if (!on) { const q = s.dev; delete s.dev; for (const k of OWNED) if (q[k] === undefined) delete s[k]; else s[k] = q[k]; s.click.sieve = q.sieve || 0; return; }
  s.dev = JSON.parse(JSON.stringify({ ...Object.fromEntries(OWNED.map(k => [k, s[k]])), sieve: s.click.sieve })); s.money = RICH; s.combs = Math.max(3, s.combs || 0); s.comb2 = Math.max(1, s.comb2 || 0); s.comb3 = Math.max(1, s.comb3 || 0); s.gear = { ...s.gear, nets: 1 }; s.tech = { ...s.tech }; for (const t of TOOLS) if (TECH[t.id]) s.tech[t.id] = 1; s.click.sieve = LEAF.length;
}

/* ---- the farm works ---- */
/* Only hands take olives off a tree (Samuel, 31 December 2026: "They are harvested by a single NPC... He hits the tree with the same tools as you, in the same speed as you. Right? There's no other mechanism to make olives fall"): units.js calls fell() for every blow that lands, and nothing else ever lowers t.kg of a tree.
   TOOK: how many seconds you need for a whole tree with a tool (measured at your own tree, 95 of 100 olives down, with took.mjs), so they need as long. Machines have a pace of their own.
   The money goes on in its own time, as before: pick() sells what the farm can sell, and c.due is what was sold and has not been seen coming down yet (below zero: what stands in buckets). grow() pays it off with what would have grown, so a farm that sells all it grows has bare trees, and one with too few people has full ones */
export const TOOK = { stick: 75, shaker1: 35, shaker2: 21, shaker3: 13, blast: 18.5, ray: 5.4, root: 5.5 }, MACHINES = { shaker: 9, straddle: 7, robots: 20, swarm: 12 };
export const clearing = (S, id) => { if (MACHINES[id]) return MACHINES[id]; const k = inHand(S); return TOOK[k] / (1 + .22 * (level(S, /^shaker/.test(k) ? "shaker" : k) - 1)); };
/* the tree your grandfather planted is yours: they leave it alone as soon as there is another one, and before that they leave half of it */
const MINE = 10, theirs = (S, t) => t.i !== MINE || S.s.story && S.s.story.on || trees(S) < 2, rest_ = S => trees(S) < 2 && !(S.s.story && S.s.story.on) ? .5 : .04;
/* is there enough on it to begin (no trees with a red circle, Samuel, 27 December 2026)? Is it picked clean? */
export const ripe = (S, t) => !!t && t.age >= .35 && !t.by && !t.spread && !(t.net > .5) && theirs(S, t) && t.kg > S.full * t.age * .6, bare = (S, t) => !t || t.kg <= S.full * t.age * rest_(S);
/* a blow, or a moment with a machine: part of a full tree comes down. Gives back how much */
export function fell(S, t, part) { const c = C(S), x = Math.max(0, Math.min(t.kg - S.full * t.age * rest_(S) * .5, S.full * t.age * part)); t.kg -= x; t.r = Math.min(1, t.kg / (S.full * t.age)); if (!(S.s.story && S.s.story.on)) c.due = Math.max(-2 * crown(S), (c.due || 0) - x / S.full * crown(S)); return x; }
function pick(S, dt) {
  const s = S.s, c = s.click, can = Math.min(...rates(S)), u = crown(S) / S.full; let have = 0; for (const t of Object.values(s.trees)) if (t.age >= .35 && !t.by && !t.spread && theirs(S, t)) have += t.kg * u; const got = Math.max(0, Math.min(can * dt, have - (c.due || 0)));
  c.due = (c.due || 0) + got; c.flow = (c.flow === undefined ? got / dt : c.flow) + (got / dt - (c.flow || 0)) * Math.min(1, dt / 4); return got;
}
/* what grows. While somebody picks a tree (c.pk, units.js) nothing grows back on it, so the ring goes down (Samuel, 30 December 2026); it catches up afterwards. kid: in the childhood nothing is owed */
function grow(S, dt, kid) {
  const s = S.s, c = s.click, time = kid ? 60 : full_(S), u = crown(S) / S.full, on = c.pk || [], l = []; let free = 0, all = 0; for (const t of Object.values(s.trees)) { if (t.age < 1) t.age = Math.min(1, t.age + dt / grow1(S)); if (t.age < .35 || t.by) continue; const top = S.full * t.age, x = top * dt / time, busy = t.spread || on.includes(t.i), own = !theirs(S, t); if (own); else if (busy || t.kg >= top) free += x * u; else all += x * u; l.push([t, top, x, busy, own]); }
  let due = kid ? 0 : Math.max(0, c.due || 0); const a = Math.min(due, free); due -= a; const b = Math.min(due * dt / 60, all * .9), f = all > 0 ? 1 - b / all : 1, g = free > 0 ? 1 - a / free : 1; if (!kid) c.due = (c.due || 0) - a - b;
  for (const [t, top, x, busy, own] of l) { if (busy) t.owe = Math.min(top, (t.owe || 0) + (own ? x : x * g)); else if (t.kg < top) { const o = Math.min(t.owe || 0, x * 2); if (t.owe) t.owe -= o; t.kg = Math.min(top, t.kg + (own ? x : x * f) + o); } else if (t.owe) delete t.owe; t.r = Math.min(1, t.kg / top); if (t.first && t.r >= .6) delete t.first; }
}
/* a farm from before the skill tree of 27 December 2026: a full crown was S.full with everything the soil gave; the steps it gets cost as much as the last one it had */
function moved(S) { const c = C(S), had = OLDSOIL.filter(q => S.tech(q[0])), top = had.length ? had[had.length - 1][1] * 1.6 : 0; let y = 1; for (const k in S.s.tech || {}) y *= TECH[k] && TECH[k].y || 1; for (const t of Object.values(S.s.trees)) { t.kg = Math.min(S.full, t.kg / y); delete t.lie; if (t.spread || t.net) { t.kg = Math.min(S.full, t.kg + (t.net || 0) / y); t.net = t.spread = 0; } } c.v = 3; c.soil = {}; for (const k of BRANCHES) c.soil[k] = GROVE[k].cost.filter(x => x <= top).length; /* and more of them, the cheapest first, until the farm earns what it earned before */ const was = (c.flow || 0) * PRICE * (1 + .1 * (c.sieve || 0)); for (let i = 0; i < 20 && steady(S) < was; i++) { const q = nextSoil(S).sort((a, b) => a.cost - b.cost)[0]; if (!q) break; c.soil[q.id] = q.to; } delete c.flow; }
/* a farm with more than ten of a step: the weakest go, for what they cost */
function fewer(S) { const c = C(S); c.v = 4; for (let st = 1; st < 5; st++) while (used(S, st) > places(st)) { const u = UNITS.find(u => u.st === st && N(S, u.id)); if (!u) break; c.n[u.id]--; S.s.money += one(S, u, c.n[u.id]); } c.at++; }
/* how long a net you left waits for you, in seconds; who can fold it: people, not machines */
const WAITS = 40, harvesters = S => UNITS.reduce((a, q) => a + (q.st ? 0 : N(S, q.id)), 0); export const folders = S => ["picker", "pole", "rake"].reduce((a, k) => a + N(S, k), 0);
/* what lay on it is sold. name: who gathered it, main.js tells you */
export function gathered(S, t, name = "") { const kg = t.net || 0; let x = 0; if (kg > .3) { x = worth(S, kg); S.earn("oil", x); S.s.click.sum = (S.s.click.sum || 0) + x; if (name) S.s.click.got = { kg, x, name }; } t.net = t.spread = 0; t.r = Math.min(1, t.kg / (S.full * Math.max(.1, t.age))); delete t.lie; delete t.wait; delete t.help; return x; }
export function tick(S, dt) {
  if (S.s.dev) S.s.money = RICH;
  /* the self-folding net took the leaves out too until 27 December 2026: whoever has it gets the cyclone for that */ if (S.s.click.sieve === undefined) S.s.click.sieve = S.tech("fold") ? 4 : 0; if (S.s.click.v < 2) { /* counted in the smaller kilos */ S.s.click.v = 2; if (S.s.click.flow) S.s.click.flow *= KILO; } if (S.s.click.v < 3) moved(S); if (S.s.click.v < 4) fewer(S);
  /* a net you left lying under a tree: you may come back to it; after a while one of your harvesters goes there, folds it and carries the olives away (units.js). If nobody can be seen doing it, it is done all the same */
  if (!(S.s.story && S.s.story.on)) for (const t of Object.values(S.s.trees)) if (!t.by && (t.spread || t.net)) { if (!t.spread) { gathered(S, t); continue; } t.wait = (t.wait || 0) + dt; const n = folders(S); if (n && t.wait > WAITS) t.help = 1; if (n && t.wait > WAITS + 240 || !n && t.wait > WAITS && harvesters(S)) gathered(S, t); }
  const s = S.s, d0 = S.day, kid = s.story && s.story.on, h = S.hour, x = (kid ? steady(S) * dt : pick(S, dt) * oil_(S)) * boost(S); if (s.click.rush) s.click.rush = Math.max(0, s.click.rush - dt / RUSH);
  /* no clock and no working hours (Samuel, 26 December 2026): the sun only wanders slowly round the sky, half an hour from one low place to the other, and never sets (`light` in sim.js). As long as João is a boy it stays light */ const go = .4; if (!kid || h < 15) s.t += dt * go;
  /* in the childhood it grows back faster */ if (!kid || s.story.i > 1) grow(S, dt, kid);
  if (x) { S.earn("oil", x); s.click.sum = (s.click.sum || 0) + x; } if (S.day !== d0) S.book();
}
/* what came in while nobody looked: half of it, for eight hours at most */
export function away(S, now = Date.now()) { closeUp(S); const c = C(S), t = c.seen; c.seen = now; if (!t || S.s.story && S.s.story.on) return 0; const sec = clamp((now - t) / 1000, 0, 8 * 3600); if (sec < 90) return 0; c.due = 0; const x = steady(S) * sec * .5; if (x > 0) S.earn("oil", x); let more = 0; for (const q of Object.values(S.s.trees)) { if (q.spread && !q.by && folders(S)) more += gathered(S, q); if (q.spread) continue; if (q.age < 1) q.age = Math.min(1, q.age + sec / grow1(S)); if (q.by || q.net > .5) continue; q.kg = Math.min(S.full * q.age, q.kg + S.full * q.age * sec / full_(S) * .5); q.r = Math.min(1, q.kg / (S.full * Math.max(.1, q.age))); } return x + more; }

/* ---- the next goal, in the order somebody new needs it ---- */
const GOALS = [
  ["tree", "Tap a ripe tree, hit it and gather the olives", S => S.s.mine.beat], ["way", "The buckets wait at the terrace: buy a donkey on the page To press", S => rate(S, 1) > 0], ["way2", "The oil waits at the press: buy a bicycle on the page To shops", S => rate(S, 3) > 0], ["t4", "Plant trees until you have 4: the page Planting", S => trees(S) >= 4], ["lv", "Make your stick better: level 2 on the page Harvest", S => level(S, "stick") > 1], ["buy", "Hire a second harvester: the page Harvest", S => bought(S, "picker") >= 2],
  ["line", "Buy one more for each step from the tree to the shops", S => [1, 2, 3, 4].every(i => rate(S, i) > pace(S, UNITS[i * 7]) * 1.01)], ["shaker", "Buy a vibrator, for you and your pickers: the page Harvest", S => S.shaker(0) > 0], ["pole", "Hire a WWOOFer", S => bought(S, "pole") > 0],
  ["trees", "Let 12 trees grow", S => trees(S) >= 12], ["i10", S => `Earn ${perTime(S, 10)}`, S => fame(S) >= 10], ["up", "Buy the first upgrade for one of your units", S => Object.keys(C(S).up).length > 0], ["terr", "Buy a second terrace", S => S.s.terr.length >= 2], ["i100", S => `Earn ${perTime(S, 100)}`, S => fame(S) >= 100],
  ["lorry", "Put a lorry on the road", S => bought(S, "lorry") > 0], ["t32", "Let 32 trees grow", S => trees(S) >= 32], ["raven", S => `Earn ${perTime(S, RIVAL)}, more than Cuervo Negro`, S => fame(S) >= RIVAL], ["boat", "Send a boat down the river", S => bought(S, "rabelo") > 0], ["i1e4", S => `Earn ${perTime(S, 1e4)}`, S => fame(S) >= 1e4],
  ["train", "Get your own olive train", S => bought(S, "train") > 0], ["t64", "Let 64 trees grow", S => trees(S) >= 64], ["i1e5", S => `Earn ${perTime(S, 6e4)}, more than anybody in Iberia`, S => fame(S) >= 6e4], ["cathedral", "Switch on the black hole press", S => bought(S, "cathedral") > 0], ["moon", "Open a tasca on the moon", S => bought(S, "moon") > 0], ["i1e6", S => `Earn ${perTime(S, 1e6)}`, S => fame(S) >= 1e6], ["all", `Fill the whole hill with ${SLOTS} trees`, S => trees(S) >= SLOTS]
];
export function goal(S) { const d = C(S).done || (C(S).done = {}); let o = null; const l = GOALS.filter(g => !UNIT[g[0]] || exists(S, g[0])); for (const g of l) { if (!d[g[0]] && g[2](S)) d[g[0]] = 1; if (!o && !d[g[0]]) o = g; } return o ? { id: o[0], text: typeof o[1] === "function" ? o[1](S) : o[1], n: l.indexOf(o) + 1, of: l.length } : null; }

/* ---- a farm begins, or an older farm comes over: nothing of worth is lost ---- */
export function begin(S, fresh) {
  const s = S.s, c = s.click = { v: 4, soil: {}, n: {}, b: {}, up: {}, at: 0, sum: 0, seen: 0, done: {} }, kid = s.story && s.story.on, put = (id, n) => { n = Math.min(n, Math.floor((places(UNIT[id].st) - used(S, UNIT[id].st)) / UNIT[id].size)); if (n > 0) { c.n[id] = N(S, id) + n; c.b[id] = bought(S, id) + n; } };
  s.phone = 1; s.order = null; if (kid) { quiet(s); return c; }
  const old = !fresh && s.st && s.st.sold > 0 || !fresh && trees(S) > 1, rides = k => s.rides.filter(r => r.kind === k).length, first = j => s.workers.filter(w => w.name !== "You" && S.first(w) === j).length, bots = k => (s.bots || []).filter(b => b.kind === k).length;
  if (old) {
    put("robots", bots("robot")); put("swarm", bots("bees") ? 1 : 0); put("shaker", s.comb3 || 0); put("rake", Math.max(0, (s.combs || 0) - (s.comb3 || 0))); put("pole", first("pick")); put("picker", first("carry") + first("plant"));
    put("airship", bots("ship")); put("lorry", rides("truck")); put("trailer", rides("truck") > 1 ? 1 : 0); put("van", rides("van") + rides("jeep")); put("tractor", rides("tractor")); put("ape", rides("ape") + rides("pickup") + rides("sport")); put("donkey", rides("donkey"));
    put("hydraulic", s.ownPress ? Math.max(0, (s.press.own.up || 0) - 1) : 0); put("beam", s.ownPress ? 2 : 0); put("stones", (s.press.miller.up || 0) + first("press"));
    put("super", s.off.super ? 0 : s.st.sold > 1500 ? 1 : 0); put("tasca", s.off.city ? 0 : 1); put("grocer", s.off.super ? 0 : 2); put("fair", s.market.stalls || 0);
  }
  /* a new farm begins without any vehicle (Samuel, 26 December 2026) */ for (const id of old ? ["picker", "donkey", "mortar", "bike", "door"] : ["picker", "mortar", "door"]) if (!N(S, id)) put(id, 1); if (s.money < 0) s.money = 0; /* a free farm in hardcore begins with three trees, as in the story: with one you would wait a quarter of an hour for olives */ if (hard(S) && fresh !== true && trees(S) === 1) for (let k = 0; k < 2; k++) { const i = nextSpot(S); s.trees[i] = { i, age: 1, kg: 24, r: .67, net: 0 }; } if (s.shaker0) delete s.shaker0; quiet(s); return c;
}
/* the older farm's people, orders and heaps leave the valley */
function quiet(s) { const kid = s.story && s.story.on; s.workers = s.workers.filter(w => w.name === "You"); s.rides = kid ? s.rides.filter(r => r.cart) : []; s.bots = []; s.seek = []; s.folk = []; s.coming = []; s.buckets = []; s.boxes = []; s.box = null; s.hands = null; s.pile = 0; s.order = null; s.set.spray = 0; for (const t of Object.values(s.trees)) { if (t.by) t.by = 0; } }
