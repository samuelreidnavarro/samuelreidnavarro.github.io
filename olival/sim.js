/* Olival: the farm itself, with nothing drawn. Every tree, picker, donkey and litre is followed one by one. */
import { tick as clickTick, goal as clickGoal } from "./clicker.js?v=424"; import { GROVE as HARD } from "./hard.js?v=424";
import { FOLK, PEOPLE, SPOTS, HOURS, AROUND, TOWN, ONLINE, WEB, YOUTH, newYouth, inTown } from "./folk.js?v=424";
import { TECH, GROVE } from "./tech.js?v=424"; export { TECH };
import { height, bend, TER, LANE, SLOTS, rowOf, slot, STOP, PLACE, VIL, level, road, along, pad, MOVE, LAND, broad, keep } from "./map.js?v=424";

export const DAY = 1280;               /* seconds in a day at normal speed. Twice as long since 24 December 2026 (Samuel: "I found the days to be too short"), load() doubles the times of older farms */
export const KG = 36, CYCLE = 2, GROWN = 1, CARE = 1.5;  /* a grown tree carries 36 kg, ripe after two days; a sapling needs one day to grow up. Until 25 December 2026 it was 3.5 and 3: far too slow, the hitting is the fun. A tree you picked yourself grows back CARE times as fast, until somebody else picks it: so it always pays to hit one */
/* the places where your oil is sold. All three work alike (Samuel, 24 December 2026): bottles stand on a shelf, customers take them, you set the price and the share.
   crowd: bottles a day at the usual price, shelf: how many fit, base: the usual price for oil of middling quality. Only the stall needs somebody of yours behind it */
export const OUT = ["market", "super", "city", "health"];
export const SHOP = { super: 60, city: 240, health: 40 }, SHELF = { super: 90, city: 240, health: 60 }, KEEP = 60;
export const PRICE = { market: "price", super: "psuper", city: "pcity", health: "phealth" }, BASE = { market: 9.3, super: 6, city: 8.2, health: 15 };
/* the pharmacy makes creams and capsules of your oil: only from a farm without spray, and only after a laboratory has looked at it */
export const LAB = 900;
const BUSY = [1, 1.1, .75, 1, 1.3, .9, 1];
/* shakers: a long pole with a rubber hook that grabs a limb and shakes all of it. Real investments (Samuel). x: how much faster a picker beats with it */
export const SHAKERS = [
  { name: "Cheap shaker", price: 240, x: 2.1, text: "It is loud and it is heavy, but it beats any stick." },
  { name: "Medium shaker", price: 480, x: 2.9, text: "This one shakes a wider piece of the tree, and harder." },
  { name: "Good shaker", price: 1200, x: 4, text: "Carbon pole, the strongest motor I have. Hook it in and stand back." }
];
/* things you buy once, and that go on helping */
export const GEAR = {
  nets: { name: "Wide nets", price: 180, text: "Your pickers open them and draw them in faster." },
  boots: { name: "Good boots", price: 75, text: "Running tires you a third less." },
  sensors: { name: "Soil sensors", price: 1450, text: "They water and feed every tree at the right hour. All your trees ripen an eighth faster." }
};
/* machines that work by themselves, from early morning until late at night: price, electricity a day, how many you can have */
export const BOT = {
  robot: { name: "Picking robot", price: 6900, power: 4, most: 4, hours: [5, 23], text: "It drives to the ripe trees, shakes them and fills the buckets, from five in the morning until eleven at night." },
  drone: { name: "Carrier drone", price: 2400, power: 1.5, most: 4, hours: [5, 23.8], text: "It fetches full buckets from the terraces and flies them up to the crates, 20 kg at a time." },
  bees: { name: "Bee drones", price: 30000, power: 9, most: 2, hours: [5, 23], need: ["rotor", "claw"], text: "A swarm of forty little ones. They fly into the crown, pick every olive one by one and bring them straight to the crates." },
  ship: { name: "Olive airship", price: 26000, power: 7, most: 1, hours: [6, 21], need: ["rotor"], text: "It floats from the crates to the press with 400 kg of olives, and on to the shops with the oil. No driver, no road, no diesel." }
};
export const YOKE = 40, BUCKETS = 20;             /* two buckets of ten kilos */
export const SEASONS = [["Autumn", 1.2], ["Winter", .85], ["Spring", 1], ["Summer", 1.1]], SEASON = 6;

/* everybody does one part of the line. Each job leans on one of the four things a person can be good at (one to five). */
export const JOBS = {
  pick: { name: "Picks", skill: "hands", text: "Beats a tree until it is empty and fills the buckets. Brings them to the crates too, unless somebody carries." },
  carry: { name: "Carries", skill: "back", text: "Brings four full buckets at a time from the trees to the crates or into a vehicle. Worth it as soon as you have several pickers." },
  drive: { name: "Drives", skill: "road", text: "Takes olives to the press and oil to the shops. Nothing on the road moves without a driver." },
  sell: { name: "Sells", skill: "charm", text: "Stands behind a market stall. A stall without a seller stays shut." },
  press: { name: "Presses", skill: "hands", text: "Runs your own press. Without one they help the miller, who then works faster and keeps 4% less." },
  plant: { name: "Plants", skill: "back", text: "Clears the terraces and plants young trees. Buys them from your money, but always leaves enough for the costs of the day and €50." },
  lead: { name: "Cheers", skill: "charm", kid: 1, text: "Only your children can do this. Goes from group to group, and everybody there works faster for a while. Also wakes sleepers." },
  office: { name: "Manages", skill: "hands", kid: 1, text: "Only your children can do this. Talks the presses into a smaller cut (5% less) and the shops into paying 8% more." }
};
/* the jobs that everybody can do, always in this order on every panel. "auto" is no job: such a person looks for the most useful of these */
export const LINE = ["pick", "carry", "drive", "sell", "press", "plant"];
export const SKILL = { hands: "Hands", back: "Back", road: "Road", charm: "Charm" };
export { FOLK };
export const RIDE = {
  donkey: { name: "Donkey", price: 420, keep: 2.5, cap: 40, oil: 12, speed: 4.6, rate: 9, job: "olives", names: ["Estrela", "Jeremias", "Mimosa", "Farrusco", "Pombinha", "Tobias"], text: "Two baskets of 20 kg. Eats hay and carrots." },
  tractor: { name: "Tractor", price: 3400, keep: 4, cap: 240, oil: 80, speed: 9, rate: 30, fuel: .034, job: "olives", names: ["The red one", "The other red one", "The old Ford"], text: "A trailer of 240 kg. Drinks diesel, so empty trips cost money." },
  pickup: { name: "Pickup", price: 1900, keep: 3, cap: 100, oil: 50, speed: 13, rate: 20, fuel: .02, job: "olives", names: ["Grandfather's pickup", "The blue pickup", "The third pickup"], text: "Takes 100 kg of olives or 50 bottles, and it is quick." },
  ape: { name: "Three-wheeler", price: 1100, keep: 2.5, cap: 60, oil: 30, speed: 12, rate: 12, fuel: .012, job: "oil", names: ["The Ape", "The blue Ape", "The third Ape"], text: "Takes 60 kg of olives or 30 bottles. Brings the oil to the shops, and olives to the press when there is no oil to bring." },
  van: { name: "Van", price: 4200, keep: 5, cap: 200, oil: 120, speed: 14, rate: 30, fuel: .022, job: "oil", names: ["The van", "The second van", "The third van"], text: "Takes 200 kg of olives or 120 bottles. Worth it for the city." },
  banger: { name: "Old hatchback", price: 690, keep: 3.5, cap: 45, oil: 24, speed: 10.5, rate: 14, fuel: .02, job: "olives", names: ["The rust bucket", "The other rust bucket", "The third rust bucket"], text: "Takes 45 kg of olives or 24 bottles. It coughs, and now and then it stops for a moment. It always starts again. So far." },
  jeep: { name: "Four-wheel drive", price: 5600, keep: 4.5, cap: 150, oil: 64, speed: 16, rate: 26, fuel: .024, job: "olives", names: ["The jeep", "The second jeep", "The third jeep"], text: "Takes 150 kg of olives or 64 bottles, climbs any hill and hardly slows down off the road." },
  truck: { name: "Truck", price: 11500, keep: 9, cap: 600, oil: 240, speed: 11, rate: 60, fuel: .05, job: "olives", names: ["The truck", "The second truck", "The third truck"], text: "Takes 600 kg of olives or 240 bottles in one trip. Heavy, thirsty and slow uphill." },
  sport: { name: "Sports car", price: 14900, keep: 8, cap: 10, oil: 6, speed: 20, rate: 10, fuel: .034, job: "olives", names: ["The fast one", "The second fast one", "The third fast one"], text: "Six bottles fit behind the seats. Nobody buys it for the bottles." }
};
/* where you stand to tip olives into it: so far back from the middle, and so far to the side (0 = right behind it) */
const BAY = { donkey: [0, 1.05], tractor: [3.1, 1.65], pickup: [1.25, 1.6], ape: [.8, 1.35], van: [3, 0], banger: [1.5, 1.45], jeep: [1.4, 1.75], truck: [1.2, 2.05], sport: [1.3, 1.6] };
export const HOUSES = {
  blue: { name: "The blue house", price: 850, keep: 2, beds: 3, text: "Three beds, for people who come from far away." },
  school: { name: "The old school", price: 1800, keep: 3, beds: 6, text: "Six beds, for people who come from far away." },
  shop: { name: "The corner shop", price: 1500, keep: 12, text: "Your own shop on the square with its own shopkeeper: more customers, and room for 40 more bottles." },
  family: { name: "A bigger family house", price: 1400, keep: 3, kids: 2, text: "Room for two children. They never cost anything: they are born, grow up, and then help for free." },
  manor: { name: "The manor on the hill", price: 4200, keep: 6, kids: 3, text: "Room for three more children." }
};
export const PRESS = {
  miller: { name: "Senhor Albano's mill", short: "Miller", cut: .15, cap: 420, stop: "mill", text: "Down in the valley. He keeps 15% of the oil. Careful work, but only 420 kg a day." },
  coop: { name: "The cooperative", short: "Cooperative", cut: .28, cap: 1800, stop: "coop", blend: .74, text: "In the valley, before the bridge. Keeps 28% of the oil and takes as much as you bring, but mixes yours with everybody else's, so the quality is always middling." },
  own: { name: "Your own press", short: "Own press", cut: 0, cap: 1500, stop: "own", price: 2000, keep: 6, power: .025, text: "Up at the quinta, so the olives never go down the hill. You keep all the oil, but you pay for the machine, the electricity and the person who runs it." }
};
/* better machines for the press you use, the mill of Senhor Albano or your own, one after the other. x: how much faster it works, oil: how much more it gets out */
export const MACH = [{ name: "a steel crusher", price: 300, x: 1.5, oil: 1, text: "It crushes in a minute what the stones need five for." }, { name: "a paste mixer", price: 900, x: 1, oil: 1.08, text: "Slow and warm. The paste gives up its oil much better." }, { name: "a centrifuge", price: 2600, x: 2, oil: 1.08, text: "No more mats. It spins the oil out, day and night." }, { name: "an ultrasound bath", price: 8000, x: 2, oil: 1.12, text: "You hear nothing, but the olives do. The sound opens every little cell." }];
export const KID = { born: 2, days: 5 }; /* two days until the birth, then five days to grow up; children never cost money */
const KIDS = ["Matilde", "Tomás", "Leonor", "Duarte", "Benedita", "Vasco", "Carolina", "Simão"];
export const TERRACE = [0, 140, 220, 360, 560, 850, 1250, 1800, 2500, 3400, 4600, 6200, 8300, 11000], SAPLING = 22, PHONE = 180, SKY = 9500, FUEL = .9, BOTTLE = .3, STALL = 260;
export const LOANS = [
  { id: "small", name: "Harvest credit", amount: 1000, rate: .012, text: "Quick cash for saplings, buckets or a donkey." },
  { id: "mid", name: "Expansion loan", amount: 3500, rate: .01, text: "Enough for a new terrace, house or vehicle." },
  { id: "big", name: "Estate mortgage", amount: 8000, rate: .0085, text: "For building your own press or growing the estate." }
];
/* your own stamina: how much you have after each kind of night, and what things cost. Running is per second, the rest per time */
export const STAMINA = { bed: 100, start: 80, out: 60, none: 45, meal: 10, run: 3.4, jump: 5, climb: 3, hoe: 12, stroke: .4, shaker: .7, winded: 18, pause: 1.1 };
export const SLIDERS = {
  hours: [6, 13, .5], ripe: [40, 100, 5], donkey: [25, 100, 5], pickup: [10, 100, 5], truck: [5, 100, 5], jeep: [10, 100, 5], tractor: [10, 100, 5], oil: [20, 100, 5], price: [2, 20, .5], spray: [0, 100, 5]
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)];
/* how long the hoe, the digging and pressing down the earth take, in seconds for somebody of middling strength */
export const HOE = 7, DIG = 9, SOIL = 4;
const HOMES = { quinta: [PLACE.house[0], PLACE.house[1] + 4], village: [0, 0] };

const spotBy = (k, x, z) => [x + MOVE[k][0], z + MOVE[k][1]];
/* beside the mountain road, part of the way from the house to the mill */
const bank = (t, x, z) => { if (!LAND) return [x, z]; const q = road(STOP.own + (STOP.mill - STOP.own) * t); return [q.x - q.dz * 4.2, q.z + q.dx * 4.2]; };
/* people who order oil and wait for it by the road: name, what for, x, z, the way they talk */
export const ORDERS = [
  ["Padre Anselmo", "for the church lamps and the kitchen", ...spotBy("village", -104, -118), "The Lord provides, but today it is you."], ["Dona Olímpia", "for her daughter's wedding", ...spotBy("village", -66, -117), "Two hundred guests, and my sister forgot the oil!"], ["Vasco Fontes", "for his picnic for forty cyclists", ...bank(.36, 72, -48), "They eat like horses, these cyclists."], ["Irmã Benedita", "for the pilgrims on the road", ...bank(.86, 42, -8), "Hungry feet, hungry people."],
  ["Mateus Rolo", "for the grill by the river", ...spotBy("super", 110, 8), "The sardines are already on the fire."], ["Dona Clotilde", "for her guest house", ...spotBy("super", 148, 16), "The Germans want bread with oil for breakfast."], ["Capitão Brito", "for the river boat", ...spotBy("bridge", 155, 6), "We leave with the tide. Well, there is no tide, but we leave."], ["Yara Lemos", "for her restaurant in the city", ...spotBy("city", 204, 9), "The critic comes tonight. I need the good one."]
];
export class Sim {
  constructor() {
    this.on = () => {}; this.shut = -1;
    const s = this.s = {
      v: 2, meet: 1, coming: [], movers: [], wide: 1, high: 1, real: 1, curve: 1, soft: 1, mix: 1, open: 1, south: 1, north: 1, land: LAND, long: 1, t: DAY * 1.5 / 24, money: 50, uid: 0, trees: {}, terr: [0], combs: 0, workers: [], seek: [], rides: [], folk: [], buckets: [], boxes: [], box: null, pile: 0, pileAge: 0, soil: .9, clean: 6, label: true,
      press: { miller: { kg: 0, age: 0, ripe: .9, oil: 18, q: .85 }, coop: { kg: 0, age: 0, ripe: .9, oil: 0, q: .74 }, own: { kg: 0, age: 0, ripe: .9, oil: 0, q: .85 } }, ownPress: 0, morale: {}, kids: [], market: { stock: 12, q: .85, stalls: 1 }, sent: { market: 0, super: 0, city: 0, health: 0 }, shelf: { super: { stock: 0, q: .85 }, city: { stock: 0, q: .85 }, health: { stock: 0, q: .85 } }, off: { super: 1, city: 1, health: 1 }, keep: 0, come: {}, rush: "", sales: 1, house: {}, stable: 2, shed: 3, deal: {}, asked: {}, mine: {}, loan: { debt: 0, rate: .012, borrowed: 0, paid: 0 },
      set: { hours: 9, ripe: 60, donkey: 75, pickup: 60, truck: 30, jeep: 60, tractor: 60, oil: 50, price: 9, psuper: 7, pcity: 9.5, phealth: 17, market: 90, super: 0, city: 0, health: 0, keep: 10, always: 1, auto: 1, spray: 0, press: "miller" }, books: [], done: {}, st: { kg: 0, litres: 0, sold: 0, refused: 0, trips: 0 }
    };
    this.book(); /* one tree to begin with: the one your grandfather planted for your father (Samuel, 26 December 2026) */ s.trees[10] = { i: 10, age: 1, kg: KG, r: 1, net: 0 };
    this.addRide("donkey"); this.addRide("ape"); this.addRide("pickup");
    this.addWorker(["You", "family", 30, "Came home from the city to try this.", 3, 3, 3, 3], "pick"); Object.assign(this.addWorker(["Avô António", "family", 74, "Raised the donkey. The donkey knows the way.", 2, 1, 4, 3], "drive"), { main: "drive", also: "carry" }); this.addWorker(["Avó Maria", "family", 71, "Has had the same place on the market since 1983.", 2, 1, 1, 4], "sell"); this.offers();
  }
  /* ---- the clock ---- */
  get day() { return Math.floor((this.s.t / DAY * 24 + 6) / 24); }
  /* where the sun stands, as an hour of the day. There is no night (Samuel, 31 December 2026: "sun goes from low to high, then low again then high but never sets"): it climbs from low in the east over the top to low in the west and goes the same way back */
  get light() { const x = (this.s.t / DAY + (6 - 7.5) / 24) % 1, k = 1 - Math.abs(1 - 2 * ((x + 1) % 1)); return 8.2 + 9.6 * k; }
  get hour() { return (this.s.t / DAY * 24 + 6) % 24; }
  get season() { return Math.floor(this.day / SEASON) % 4; }
  get start() { return 7; }
  get stop() { return this.start + this.s.set.hours; }
  /* the picking stops, but whatever lies in the crates can still go to the press in the evening */
  get dusk() { return clamp(this.stop + 3, 19, 21); }
  get working() { return this.hour >= this.start && this.hour < this.stop; }
  /* ---- your stamina ---- */
  /* the last night: in your bed, outside, none yet on the first day, or no sleep for more than a day */
  get lastNight() { if (this.s.click) return "bed"; const q = this.s.slept, d = (this.s.t - (q ? q.t : 0)) / DAY; return d > 1.1 ? "none" : !q ? "start" : q.bed ? "bed" : "out"; }
  get fresh() { return STAMINA[this.lastNight] + (this.s.ate === this.day ? STAMINA.meal : 0); }
  get stamina() { if (this.s.click) return this.fresh; const x = this.s.stam; return Number.isFinite(x) ? clamp(x, 0, this.fresh) : this.fresh; }
  /* out of breath at nothing, and only good for running again after a short rest */
  tire(x) { if (this.s.click) return; /* nobody gets tired any more */ this.s.stam = Math.max(0, this.stamina - x); this.breath = STAMINA.pause; if (this.s.stam <= 0) this.winded = true; }
  recover(rate, dt) { if (this.breath > 0) { this.breath -= dt; return; } this.s.stam = Math.min(this.fresh, this.stamina + rate * dt); if (this.s.stam >= STAMINA.winded) this.winded = false; }
  refresh() { this.s.stam = this.fresh; this.winded = false; this.breath = 0; }
  /* ---- the books: one page a day ---- */
  book() { const b = this.s.books; b.push({ in: {}, out: {}, you: {}, log: {}, kg: 0, litres: 0, sold: 0, cut: 0 }); if (b.length > 29) b.shift(); return b[b.length - 1]; }
  get page() { return this.s.books[this.s.books.length - 1]; }
  earn(k, x) { this.s.money += x; this.page.in[k] = (this.page.in[k] || 0) + x; }
  /* what: the name of a thing you bought, so that the notebook can say where the money went */
  pay(k, x, what) { this.s.money -= x; const p = this.page; p.out[k] = (p.out[k] || 0) + x; if (what) { const l = p.log || (p.log = {}); l[what] = (l[what] || 0) + x; } }
  /* what you moved with your own hands today, in kilos (pick, drive, press) or bottles (sell): the overview counts you in */
  own(k, x) { const y = this.page.you || (this.page.you = {}); y[k] = (y[k] || 0) + x; }
  can(x) { return this.s.money >= x; }
  /* totals over the last n finished days (today when there are none) */
  sums(n) {
    const b = this.s.books, l = b.length > 1 ? b.slice(Math.max(0, b.length - 1 - n), -1) : b, o = { in: {}, out: {}, kg: 0, litres: 0, sold: 0, cut: 0, n: l.length };
    for (const p of l) { for (const k in p.in) o.in[k] = (o.in[k] || 0) + p.in[k]; for (const k in p.out) o.out[k] = (o.out[k] || 0) + p.out[k]; o.kg += p.kg; o.litres += p.litres; o.sold += p.sold; o.cut += p.cut || 0; } return o;
  }
  /* what a litre costs to make: everything except things you buy to keep or loan principal */
  litreCost() { const o = this.sums(6); let x = 0; for (const k in o.out) if (k !== "invest" && k !== "repay") x += o.out[k]; return o.litres > 1 ? x / o.litres : 0; }
  /* ---- Banco do Douro: farm credit & loans ---- */
  /* the farm starts easy and gets harder as people hear of it (Samuel, 24 December 2026: "It should be easy and get harder with time").
     Wages, upkeep and interest: half as much for the first 60 bottles, the full price at about 1,100, a quarter more from 2,500 on */
  tough() { return .5 + .75 * Math.sqrt(clamp((this.s.st.sold - 60) / 2440, 0, 1)); }
  creditLimit() { const s = this.s; return 4500 + (s.terr.length - 1) * 1500 + Object.keys(s.house).length * 1200 + (s.ownPress ? 2800 : 0); }
  loanInfo() { const l = this.s.loan || (this.s.loan = { debt: 0, rate: .012, borrowed: 0, paid: 0 }); return { debt: l.debt || 0, rate: l.rate || .012, limit: this.creditLimit(), left: Math.max(0, this.creditLimit() - (l.debt || 0)) }; }
  takeLoan(amount, rate = .012) {
    const info = this.loanInfo(); if (amount <= 0 || amount > info.left + .01) return false;
    const l = this.s.loan, next = l.debt + amount;
    l.rate = next > 0 ? ((l.debt * (l.rate || rate)) + amount * rate) / next : rate;
    l.debt = next; l.borrowed = (l.borrowed || 0) + amount;
    this.earn("loan", amount); return true;
  }
  repayLoan(amount) {
    const l = this.s.loan; if (!l || l.debt < .01) return 0;
    const x = Math.min(amount, l.debt, Math.max(0, this.s.money)); if (x < .01) return 0;
    l.debt = Math.max(0, l.debt - x); if (l.debt < .05) l.debt = 0;
    l.paid = (l.paid || 0) + x; this.pay("repay", x); return x;
  }
  dailyCosts() {
    const s = this.s, l = [], e = this.tough(); const add = (k, name, x, n) => l.push({ k, name, x: k === "wages" || k === "care" ? x : x * e, n });
    for (const w of s.workers) if (this.wage(w)) add("wages", w.name, this.wage(w), JOBS[w.job].name.toLowerCase() + ", " + FOLK[w.kind].name.toLowerCase());
    for (const b of s.bots || []) add("power", BOT[b.kind].name + " " + b.n, BOT[b.kind].power, "charging");
    for (const r of s.rides) add(r.kind === "donkey" ? "feed" : "upkeep", r.name, RIDE[r.kind].keep, r.kind === "donkey" ? "hay, carrots and a bed in the stable" : "a place in the shed, oil and repairs");
    if (s.ownPress) add("upkeep", PRESS.own.name, PRESS.own.keep, "repairs and cleaning");
    for (const h in s.house) add("upkeep", HOUSES[h].name, HOUSES[h].keep, "repairs and taxes"); if (!s.off.market) add("upkeep", s.market.stalls > 1 ? s.market.stalls + " market stalls" : "Market stall", 2.5 * s.market.stalls, "rent on the square");
    const n = Object.keys(s.trees).length; if (s.set.spray) add("care", "Spray for the trees", n * .0012 * s.set.spray, s.set.spray + "% on " + n + " trees");
    if (s.loan && s.loan.debt > .5) add("interest", "Banco do Douro loan", s.loan.debt * (s.loan.rate || .012), `${(s.loan.rate * e * 100).toFixed(2)}% on €${Math.round(s.loan.debt).toLocaleString("en")}`);
    return l;
  }
  wage(w) { const h = this.s.set.hours, d = FOLK[w.kind]; if (w.kid || w.name === "You") return 0; return w.wage * this.tough() * (h > 9 && w.kind !== "family" && w.kind !== "wwoof" ? 1 + (h - 9) * .12 : 1); }

  /* ---- people: every one has a name, and only one of each exists ---- */
  beds() { let n = 0; for (const h in this.s.house) n += HOUSES[h].beds || 0; return [this.s.workers.filter(w => FOLK[w.kind].bed).length + (this.s.coming || []).length, n + 1]; }
  /* a free bed for somebody from far away: first the guest room at home, then the houses you bought in the village */
  bedFor() { const s = this.s, n = b => s.workers.filter(w => w.bed === b).length; return !n("quinta") ? "quinta" : Object.keys(HOUSES).find(h => s.house[h] && n(h) < (HOUSES[h].beds || 0)) || "quinta"; }
  lodge(w) { w.bed = this.bedFor(); w.home = w.bed === "quinta" ? "quinta" : "village"; }
  make(p) { const d = FOLK[p[1]], skill = { hands: p[4], back: p[5], road: p[6], charm: p[7] }, best = Math.max(p[4], p[5], p[6], p[7]), more = p[1] === "young" ? { since: this.day, age0: p[2] } : p[8] ? { from: p[8], far: p[9] } : {}; return { ...more, id: ++this.s.uid, name: p[0], kind: p[1], age: p[2], about: p[3], skill, wage: d.wage + (p[1] === "local" ? best - 3 : 0) }; }
  addWorker(p, job) {
    const w = Object.assign(Array.isArray(p) ? this.make(p) : p, { home: "village", x: 0, z: 0, k: -1, load: 0, st: "home", tree: -1, path: [], day: 0, t: 0, kg: 0, today: 0, a: 0, s: STOP.market, job: job || "pick" });
    if (w.kind === "family") { w.home = "quinta"; w.s = STOP.load; } if (FOLK[w.kind].bed) { this.lodge(w); w.s = this.base[w.home]; } this.place(w); this.s.workers.push(w); return w;
  }
  best(w) { const s = this.s, n = j => s.workers.filter(q => q.job === j).length; let b = "pick", v = -1; for (const j of ["pick", "carry", "drive", "sell"]) { let x = w.skill[JOBS[j].skill]; if (j === "sell" && n("sell") >= s.market.stalls) x = 0; if (j === "drive" && n("drive") >= s.rides.length) x = 0; if (j === "carry" && n("carry") * 2 >= n("pick")) x = 0; if (x > v) { v = x; b = j; } } return b; }
  /* children live in the family house; at sixteen they start to help */
  kidAge(k) { return k.day < KID.born ? -1 : Math.min(16, Math.floor((k.day - KID.born) * 16 / KID.days)); }
  family() { return [this.s.kids.length + this.s.workers.filter(w => w.kid).length, (this.s.house.family ? HOUSES.family.kids : 0) + (this.s.house.manor ? HOUSES.manor.kids : 0)]; }
  haveKid() { const s = this.s, f = this.family(); if (f[0] >= f[1] || s.kids.some(k => k.day < KID.born)) return null; const k = { id: ++s.uid, name: pick(KIDS.filter(n => !s.kids.some(k => k.name === n) && !s.workers.some(w => w.name === n))), day: 0, x: 0, z: 0 }; s.kids.push(k); return k; }
  growUp(k) { const s = this.s, r = () => 3 + Math.floor(Math.random() * 3); s.kids = s.kids.filter(q => q !== k); const w = this.make([k.name, "family", 16, "Your child. Grew up between these trees and works for free.", r(), r(), r(), r()]); w.kid = 1; this.addWorker(w, "pick"); w.auto = 1; w.home = "village"; w.s = STOP.market + 3; this.place(w); this.on("grown", w); return w; }
  /* who you can meet today: in the village and in the city. Nobody is there twice, and nobody who already works for you */
  taken(n) { const s = this.s, is = l => (l || []).some(w => w.name === n); return is(s.workers) || is(s.seek) || is(s.coming) || is(s.movers) || s.lastGone === n; }
  offers() {
    const s = this.s, add = (p, o) => s.seek.push(Object.assign(Array.isArray(p) ? this.make(p) : p, o)), free = f => PEOPLE.filter(p => f(p) && !this.taken(p[0]));
    for (const k in AROUND) while (s.seek.filter(q => !q.town && q.kind === k).length < AROUND[k]) { const l = free(p => p[1] === k), p = l.length ? pick(l) : k === "young" ? newYouth(n => this.taken(n)) : null; if (!p) break; add(p); }
    while (s.seek.filter(q => q.town).length < TOWN) { if (s.movers.length && s.seek.filter(q => q.kind === "mover").length < 2) { add(s.movers.shift(), { town: 1 }); continue; } const l = free(p => inTown({ kind: p[1] }) && (p[1] !== "pro" || this.day > 5)); if (!l.length) break; add(pick(l), { town: 1 }); }
  }
  /* every night some of them go somewhere else, and the young ones who did not find work with you grow up too */
  turnover() {
    const s = this.s, go = q => { s.seek = s.seek.filter(o => o !== q); if (q.kind === "mover") this.away(q); }; for (const q of s.seek.filter(q => q.kind === "young")) if (this.older(q)) { go(q); this.away(q); }
    for (const l of [s.seek.filter(q => !q.town), s.seek.filter(q => q.town)]) if (l.length > 1) go(l[0]); this.offers();
  }
  /* the age of somebody young today; tells whether it is time to go */
  older(w) { if (w.age0 === undefined) { w.age0 = w.age; w.since = this.day; } w.age = w.age0 + Math.floor((this.day - w.since) / YOUTH.year); return w.age >= YOUTH.leave; }
  daysHere(w) { return w.kind === "young" && w.age0 !== undefined ? Math.max(0, (YOUTH.leave - w.age0) * YOUTH.year - (this.day - w.since)) : FOLK[w.kind].stay ? FOLK[w.kind].stay - (w.day || 0) : 0; }
  /* moved to the city: there you may meet them again, with everything they learned */
  away(w) { const l = this.s.movers, was = w.kind === "young"; if (l.some(q => q.name === w.name)) return; l.push({ id: ++this.s.uid, name: w.name, kind: "mover", age: w.age, about: was ? "Grew up in your village. The city is loud, and the rent is high." : w.about, skill: { ...w.skill }, wage: FOLK.mover.wage, knows: w.knows || w.day !== undefined ? 1 : 0 }); if (l.length > 10) l.shift(); }
  grows(w) { if (this.older(w)) { this.fire(w.id, 1); this.away(w); this.on("moved", w); return true; } if (this.daysHere(w) === 2) this.on("soon", w); return false; }
  /* cheap, but some mornings they do not turn up, and now and then one is gone with money from the chest */
  drinks(w) {
    const s = this.s, m = this.mood(w); if (w.day > 2 && s.money > 60 && Math.random() < (m < .45 ? .07 : .02)) { const x = Math.round(Math.min(60, 15 + s.money * .03)); this.pay("stolen", x); (s.owes || (s.owes = {}))[w.name] = x; this.fire(w.id, 1); this.on("ran", { w, x }); return true; }
    if (w.day > 1 && Math.random() < .26 - .15 * m) w.skip = this.day; return false;
  }
  /* the internet café: other people are online every day. Whoever you invite travels for a day or two and then sleeps in your house */
  web() { const s = this.s; if (!s.web || s.web.day !== this.day) { const l = PEOPLE.filter(p => p[1] === "wwoof" && !this.taken(p[0])), o = []; while (o.length < ONLINE && l.length) o.push(this.make(l.splice(Math.floor(Math.random() * l.length), 1)[0])); s.web = { day: this.day, l: o }; } return s.web.l; }
  surf() { const s = this.s; if (s.surfed === this.day) return true; if (!this.can(WEB)) return false; this.pay("cafe", WEB); s.surfed = this.day; return true; }
  invite(id) { const s = this.s, p = this.web().find(q => q.id === id); if (!p || this.why(p)) return null; s.web.l = s.web.l.filter(q => q !== p); p.due = this.day + p.far; s.coming.push(p); s.mine.woof = 1; return p; }
  arrive() { const s = this.s; if (!s.coming.length || this.hour < 7) return; for (const p of s.coming.filter(p => this.day >= p.due)) { s.coming = s.coming.filter(q => q !== p); const w = this.addWorker(p, this.best(p)); w.auto = 1; this.on("came", w); } }
  why(c) { const d = FOLK[c.kind], b = this.beds(); return d.bed && b[0] >= b[1] ? "No free bed. Buy a house in the village first." : !this.can(d.fee) ? "Not enough money for the fee." : ""; }
  hire(id, job) { const c = this.s.seek.find(q => q.id === id); if (!c || this.why(c)) return null; if (FOLK[c.kind].fee) this.pay("wages", FOLK[c.kind].fee, "Paid " + c.name + " to start"); this.s.seek = this.s.seek.filter(q => q !== c); const own = !job || job === "auto", w = this.addWorker(c, own ? this.best(c) : job); if (own) w.auto = 1; return w; }
  fire(id, calm) { const w = this.s.workers.find(w => w.id === id); if (!w || w.kind === "family") return false; if (w.st !== "home" && w.st !== "drive") { const x = w.k >= 0 ? LANE : w.x + 22; this.s.folk.push({ id: ++this.s.uid, name: w.name, x: w.x, z: w.z, hx: x, hz: w.k >= 0 ? w.z + bend(x) - bend(w.x) : w.z - 6, n: 0, st: "leave", t: 0, a: w.a, path: [], to: -1, k: -1 }); } this.free(w); this.s.workers = this.s.workers.filter(q => q !== w); this.s.lastGone = w.name; if (w.kind === "mover") this.away(w); if (!calm) for (const q of this.s.workers) this.feel(q, q.job === w.job ? -.07 : -.03); return true; }
  /* somebody who should work now, but sleeps or finds nothing to do */
  waits(w) { return this.working && this.skips(w) || w.st === "nap" || this.working && (w.st === "idle" || w.st === "free" || w.st === "post" && !!w.why); }
  /* put down whatever they hold */
  free(w) { const s = this.s; w.into = 0; w.spot = -1; w.car = 0; if (w.hop) this.pour(w); this.release(w); for (const b of s.buckets) if (b.by === w.id) b.by = 0; if (w.load > .1) { if (w.k >= 0) s.buckets.push({ id: ++s.uid, ...this.freeSpot(w.x, w.z), k: w.k, kg: w.load, r: w.ripe || .8, by: 0 }); else this.toPile(w.load, w.ripe); w.load = 0; } for (const r of s.rides) if (r.by === w.id) { r.by = 0; } w.ride = 0; w.stall = undefined; w.path = []; }
  /* everybody has a first job, and can have a second one for when there is nothing to do in the first */
  setJob(id, job) { if (job === "auto") return this.setAuto(id); if (job === "drive") this.lend(); const w = this.s.workers.find(w => w.id === id); if (!w || (JOBS[job].kid && !w.kid)) return false; delete w.back; if (w.also === job) w.also = this.first(w) === job ? "" : this.first(w); w.auto = 0; w.main = job; this.change(w, job); return true; }
  setAlso(id, job) { if (job === "drive") this.lend(); const w = this.s.workers.find(w => w.id === id); if (!w || job && JOBS[job].kid) return false; if (job === this.first(w)) return false; w.auto = 0; const was = w.also; w.main = this.first(w); w.also = job; if (was && w.job === was) this.change(w, w.main); return true; }
  first(w) { return w.main || w.job; }
  /* nobody told them what to do: they look for the most useful work themselves, and again after every tree, trip or load */
  setAuto(id) { const w = this.s.workers.find(w => w.id === id); if (!w) return false; if (w.auto) return true; w.auto = 1; w.also = ""; w.main = ""; w.unit = 1; w.sw = 0; w.on = DAY; if (JOBS[w.job].kid) this.change(w, this.useful(w) || "pick"); return true; }
  /* how useful a job would be right now for this person: what they are good at, and what the farm is waiting for */
  worth(w, job) {
    /* a driver who still has no vehicle after a moment found nothing to drive */
    if (!this.has(w, job) || job === "drive" && w.job === job && w.st === "free" && w.on > 3) return -9; const s = this.s, l = s.workers.filter(q => q !== w && q.job === job && q.st !== "home" && q.st !== "leave" && q.st !== "boss"), x = w.skill[JOBS[job].skill] * .6; switch (job) {
      case "pick": { const need = s.set.ripe / 100; let n = 0; for (const i in s.trees) { const t = s.trees[i]; if (!t.by && (t.kg > 3 && t.r >= need || t.spread)) n++; } return x + Math.min(2.5, n * .6); }
      case "carry": { const kg = s.buckets.reduce((a, b) => a + (b.by ? 0 : b.kg), 0); return x + (kg > 35 * (l.length + 1) ? 3 : kg > 25 ? 1 : -1.5); }
      case "drive": return x + 2.5 - 4 * l.filter(q => !q.ride).length;
      case "sell": return x + 2;
      case "press": return l.length >= (s.ownPress ? 2 : 1) ? -9 : x + (s.ownPress ? l.length ? -1.5 : 3.5 : -1);
      case "plant": return x + .5 - .7 * l.length;
    } return -9;
  }
  useful(w) { let b = "", v = -9; for (const j of LINE) { const x = this.worth(w, j); if (x > v) { v = x; b = j; } } return b; }
  /* how many of your people have this as their first and as their second job. You yourself are not counted */
  crew(job) { const l = this.s.workers.filter(w => w.name !== "You"); return { first: l.filter(w => job === "auto" ? w.auto : this.first(w) === job).length, also: l.filter(w => w.also === job).length }; }
  /* is there something to do in this job right now? */
  has(w, job) {
    const s = this.s, h = this.hour, day = this.working && h < this.stop - .3; switch (job) {
      case "pick": return day && !!this.find(Object.assign({ any: w.any }, { k: -1, x: 0 }));
      case "carry": return h >= this.start && h < this.stop + .3 && s.buckets.some(b => !b.by);
      case "drive": return s.rides.some(r => { const n = this.need(r), all = Math.min(s.pile, this.kgFree(r)) + r.load; return n > 0 && (r.next === "oil" || all >= RIDE[r.kind].cap * this.least(r) || all > 3 && h > this.stop - 1 || all > 12 && (w.st === "idle" || w.job === "drive")); });
      case "plant": return day && this.spotFor(w) >= 0;
      case "sell": return h >= 7.6 && h < 18 && !s.off.market && s.market.stock >= 1 && s.workers.filter(q => q !== w && q.job === "sell").length < s.market.stalls;
      case "press": return h >= 8 && h < 20 && ((s.ownPress ? s.press.own.kg > 1 : s.press.miller.kg > 1) || this.brought().length > 0);
    } return false;
  }
  /* one after the other: a tree, a trip or a load of the first job, then what there is to do in the second, and back. Only when their hands are empty */
  swap(w, dt) {
    if (!w.also && !w.auto) return false; w.on = (w.on || 0) + dt; w.sw = (w.sw || 0) - dt; if ((w.st !== "seek" && w.st !== "free" && w.st !== "idle" && w.st !== "work" && w.st !== "post") || w.load > .1 || w.ride || w.sw > 0) return false; w.sw = .8;
    if (w.auto) {
      const now = w.job, can = this.worth(w, now) > -9, stand = now === "sell" || now === "press"; if (can && !(stand ? w.on > DAY / 8 : w.unit)) return false;
      const to = this.useful(w); if (!to || to === now || can && this.worth(w, to) < this.worth(w, now) + 1) { w.unit = 0; if (stand) w.on = 0; return false; } this.change(w, to); return true;
    }
    const now = w.job, a = this.first(w), to = now === a ? w.also : a, stand = now === "sell" || now === "press" || now === "office", own = now === "pick" && this.s.buckets.some(b => !b.by) && !this.s.workers.some(q => q.job === "carry" && q.st !== "home");
    if (own || !(stand ? !this.has(w, now) || (now !== a && w.on > DAY / 12) : w.unit || w.st === "idle" || w.st === "free") || !this.has(w, to)) return false; this.change(w, to); return true;
  }
  change(w, job) { if (w.job === job) return false; const onRoad = w.ride || w.job === "sell" || w.job === "press" || w.job === "office" || w.job === "drive"; if (w.ride) w.s = this.s.rides.find(r => r.id === w.ride).s; this.free(w); w.job = job; w.why = ""; w.unit = 0; w.on = 0; w.sw = 0; w.today = 0; w.lane = onRoad ? "road" : "farm"; w.st = w.st === "home" ? "home" : "start"; return true; }
  /* what a carrier takes in one go */ get yoke() { return YOKE * (this.tech("suit") ? 2 : 1); }
  speed(w) { const h = this.s.set.hours; return (.5 + .18 * w.skill[JOBS[w.job].skill]) * (h > 10 ? 1 - (h - 10) * .07 : 1) * this.boost(w.job) * (.8 + .2857 * this.mood(w)) * (w.push > this.s.t ? 1.35 : 1); }
  /* how somebody feels, from 0 to 1. Happy people work faster; somebody who has had enough leaves in the night */
  mood(w) { return w.mood === undefined ? .7 : w.mood; }
  feel(w, d) { w.mood = clamp(this.mood(w) + d, 0, 1); }
  harder(id) { const w = this.s.workers.find(w => w.id === id); if (!w) return ""; if (w.st === "nap") this.wake(id); const again = w.push > this.s.t; this.feel(w, again ? -.12 : -.15); if (!again) w.push = this.s.t + DAY * .2; return again ? "again" : this.mood(w) < .3 ? "angry" : "ok"; }
  thank(id) { const w = this.s.workers.find(w => w.id === id); if (!w) return ""; if (w.thanked === this.day) return "again"; w.thanked = this.day; this.feel(w, .1); return "ok"; }
  raise(id) { const w = this.s.workers.find(w => w.id === id); if (!w || w.kid) return false; w.wage += 2; this.feel(w, .22); return true; }
  /* you pick up buckets one by one, and empty them into the crates or straight into a cart */
  grab(x, z) { const s = this.s, b = s.buckets.map(b => ({ b, d: Math.hypot(b.x - x, b.z - z) })).sort((p, q) => p.d - q.d)[0]; if (!b || b.d > 3.2) return null; const n = b.b.kg > 11 ? 10 : b.b.kg; b.b.kg -= n; if (b.b.kg < .3) s.buckets = s.buckets.filter(q => q !== b.b); return { kg: n, r: b.b.r }; }
  /* a free place on the ground as near as possible to x, z, so that buckets and crates never stand in each other. half: half the size of the thing in x and z */
  freeSpot(x, z, half = [.6, .28]) {
    const { buckets, boxes } = this.s, g = height(x, z), L = PLACE.load, hit = (a, b) => { const on = (x, z, w, d) => Math.abs(a - x) < half[0] + w && Math.abs(b - z) < half[1] + d; return buckets.some(q => on(q.x, q.z, .6, .28)) || boxes.some(q => on(q.x, q.z, .36, .28)) || on(L[0] + 3.28, L[1] - 4.32, 2.45, .88); };
    if (!hit(x, z)) return { x, z }; for (let r = 1; r < 9; r++) for (let i = 0; i < 8; i++) { const n = i * .785, a = x + Math.cos(n) * r * .66, b = z + Math.sin(n) * r * .66; if (!hit(a, b) && Math.abs(height(a, b) - g) < .4) return { x: a, z: b }; } return { x, z };
  }
  setDown(x, z, k, l) { this.s.buckets.push({ id: ++this.s.uid, ...this.freeSpot(x, z), k, kg: l.kg, r: l.r, by: 0 }); }
  fillRide(id, l) { const r = this.s.rides.find(r => r.id === id), x = Math.min(l.kg, this.kgFree(r)); r.ripe = (r.ripe * r.load + l.r * x) / (r.load + x || 1); r.load += x; l.kg -= x; this.s.st.kg += x; this.page.kg += x; return x; }
  /* the boss came by and worked along: for a while everybody in that job works faster */
  boost(j) { const m = this.s.morale[j]; return m && m.t > this.s.t ? m.x : 1; }
  cheer(j, score) { const x = 1.1 + .3 * clamp(score, 0, 1), len = DAY * (.35 + .65 * clamp(score, 0, 1)); this.s.morale[j] = { t: this.s.t + len, x }; return { x, hours: len / DAY * 24 }; }
  release(w) { const t = this.s.trees[w.tree]; if (t && t.by === w.id) { t.by = 0; this.lies(t); } w.tree = -1; }
  /* somebody stopped under a tree: net and fallen olives stay there (t.spread, t.net), whoever comes next goes on. t.lie is how exactly they lie, only the first person harvest knows it */
  lies(t) { if (t.net > .3) t.spread = 1; }
  took(t) { t.spread = 0; delete t.lie; }
  /* a way on foot: along the terrace, up or down the farm track, along the other terrace */
  route(w, x, z, k) {
    const p = [], lane = LANE - .9 + (w.id % 4) * .55, at = (k, x) => TER.z - (level(k) + .12) * TER.step + bend(x) - .4, tr = (k, a, b) => { const n = Math.max(1, Math.round(Math.abs(a - b) / 6)); for (let i = 1; i <= n; i++) { const q = a + (b - a) * i / n; p.push([q, at(k, q)]); } };
    if (w.k !== k) { if (w.k >= 0) tr(w.k, w.x, lane); else p.push([lane, w.z]); if (k >= 0) { p.push([lane, at(k, lane)]); tr(k, lane, x); } else p.push([lane, z]); } else if (k >= 0) tr(k, w.x, x);
    p.push([x, z]); w.path = p; w.to = k;
  }
  move(w, v, dt) {
    let d = v * dt; while (d > 0 && w.path.length) { const q = w.path[0], dx = q[0] - w.x, dz = q[1] - w.z, l = Math.hypot(dx, dz); if (l > .01) w.a = Math.atan2(dx, dz); if (l <= d) { w.x = q[0]; w.z = q[1]; d -= l; w.path.shift(); } else { w.x += dx / l * d; w.z += dz / l * d; d = 0; } }
    if (!w.path.length) { w.k = w.to; return true; } return false;
  }
  find(w) {
    /* first what is as ripe as you want it; rather than stand around they then take what is nearly there, or anything at all if you told them so */
    const s = this.s, need = s.set.ripe / 100, low = w.any === this.day ? .15 : Math.min(need, .5); let best = null, bd = 1e9;
    for (const i in s.trees) { const t = s.trees[i]; if (t.by || !t.spread && (t.kg < 3 || t.r < low)) continue; const q = slot(t.i), d = (w.k === q.k ? 0 : w.k < 0 ? q.k * 9 - q.x - 8 : 30 + Math.abs(q.k - w.k) * 9 - q.x - w.x) + (w.k === q.k ? Math.abs(q.x - w.x) : 0) + (t.spread ? -25 : t.r < need ? 500 - t.r * 200 : 0); if (d < bd) { bd = d; best = t; } } return best;
  }
  /* a small farm is picked clean by noon. Nothing is left to hit until the trees have grown again: then you may go to bed early */
  pickedClean() { return !this.s.click && this.hour > 8 && !(this.s.story && this.s.story.on) && !Object.values(this.s.trees).some(t => t.age > .35 && (t.spread || t.kg > 6 && t.r > .3)); }
  /* where somebody could plant next: the nearest free place of yours that nobody else works at. Without money they only cut the giestas */
  spotFor(w) {
    const s = this.s, rich = this.spare(), taken = s.workers.filter(q => q !== w && q.job === "plant" && q.spot >= 0).map(q => q.spot); let best = -1, bd = 1e9;
    for (const k of s.terr) for (let i = k * TER.per; i < (k + 1) * TER.per; i++) { if (s.trees[i] || taken.includes(i) || this.bare(i) && !rich) continue; const q = slot(i), d = (w.k === k ? Math.abs(q.x - w.x) : 30 + Math.abs(k - Math.max(0, w.k)) * 9 - q.x) + (this.bare(i) ? 0 : 6); if (d < bd) { bd = d; best = i; } } return best;
  }
  places0() { return this.s.terr.length * TER.per - Object.keys(this.s.trees).length; }
  /* is there money for a sapling, with the costs of the day and a little more left over? */
  spare() { return this.s.money >= SAPLING + 50 + this.dailyCosts().reduce((a, c) => a + c.x, 0); }
  place(w) { const q = road(w.s), o = keep(w.s, 1.5) + .5 * broad(w.s); w.x = q.x - q.dz * o; w.z = q.z + q.dx * o; w.k = -1; }
  /* longer ways go along the road by bicycle */
  cycle(w, to, dt) { const l = to - w.s, x = Math.min(Math.abs(l), 8.5 * dt); w.s += Math.sign(l) * x; this.place(w); const q = road(w.s); w.a = Math.atan2(q.dx * Math.sign(l || 1), q.dz * Math.sign(l || 1)); return Math.abs(to - w.s) < .05; }
  get base() { return { quinta: STOP.load, village: STOP.market + 3 }; }
  /* olives out of somebody's bucket, into vehicle r or into the crates. w.old: they come from the crates and were counted before */
  tipIn(w, r, x) {
    const s = this.s; if (!r) { const k = s.st.kg, p = this.page.kg; this.toPile(x, w.ripe); if (w.old) { s.st.kg = k; this.page.kg = p; } return; }
    const n = r.load + x || 1; r.ripe = (r.ripe * r.load + (w.ripe || .8) * x) / n; r.age = ((r.age || 0) * r.load + (w.old || 0) * x) / n; r.load += x; if (!w.old) { s.st.kg += x; this.page.kg += x; }
  }
  toPile(kg, ripe) { const s = this.s, n = s.pile + kg; s.pileAge = s.pile * s.pileAge / n; s.pileRipe = ((s.pileRipe || .8) * s.pile + (ripe || .8) * kg) / n; s.pile = n; s.st.kg += kg; this.page.kg += kg; }
  person(w, dt) {
    const s = this.s, v = this.speed(w), farm = w.job === "pick" || w.job === "carry" || w.job === "plant" || w.job === "lead", walk = 4.6 * (.75 + w.skill.back * .09) * (w.load > 12 ? .9 : 1) * (this.tech("suit") && (w.job === "carry" || w.load > 1) ? 1.25 : 1), on = w.job === "sell" ? this.hour >= 7.6 && this.hour < 18.4 : w.job === "press" || w.job === "office" ? this.hour >= 8 && this.hour < 21 : w.job === "drive" ? this.hour >= this.start && this.hour < Math.max(this.stop, 17) || this.hour < this.dusk && this.hour > this.start && (!!w.ride || this.has(w, "drive")) : this.hour >= this.start - .4 && this.hour < this.stop - 1;
    switch (w.st) {
      case "boss": return; }
    if (this.talking === w.id) return; /* you are talking to them */
    if (this.swap(w, dt)) return;
    switch (w.st) {
      case "home": if (on && w.skip === this.day) { if (w.told !== this.day) { w.told = this.day; this.on("skip", w); } return; } if (on) { /* not all at the same moment, or they ride through each other: everybody waits for the one before */ const ahead = s.workers.some(o => o !== w && (o.st === "start" || o.st === "toride") && o.home === w.home && o.lane === "road" && Math.abs(o.s - this.base[w.home]) < 3.2); if (ahead) return; w.st = "start"; w.today = 0; w.lane = "road"; w.s = this.base[w.home]; } return;
      case "start":
        if (farm) { if (w.lane === "farm" || this.cycle(w, STOP.load, dt)) { w.st = "seek"; w.lane = "farm"; } }
        else if (w.lane === "farm") { this.route(w, PLACE.load[0], PLACE.load[1] + 1.5, -1); w.st = "down"; }
        else if (w.job === "drive") w.st = "free"; else if (this.cycle(w, w.job === "sell" ? STOP.market : w.job === "office" ? STOP.load : this.s.ownPress ? STOP.own : STOP.mill, dt)) w.st = "post"; return;
      case "down": if (this.move(w, walk, dt)) { w.s = STOP.load; w.lane = "road"; w.st = "start"; } return;
      case "leave": if (w.lane === "mill") { if (this.move(w, walk, dt)) w.lane = "road"; } else if (w.lane === "farm") { if (this.move(w, walk, dt)) { w.lane = "road"; w.s = STOP.load; } } else if (this.cycle(w, this.base[w.home], dt)) { w.st = "home"; w.path = []; } return;
      case "nap": if ((w.t -= dt) <= 0) w.st = s.trees[w.tree] ? "beat" : "seek"; return;
    }
    if (w.job === "drive") return this.driver(w, dt, on, v); if (w.job === "sell" || w.job === "press" || w.job === "office") return this.post(w, dt, on, v); if (w.job === "lead") return this.lead(w, dt, walk);
    switch (w.st) {
      case "seek": {
        if (w.job === "plant") {
          const i = this.working && this.hour < this.stop - .3 ? this.spotFor(w) : -1; if (i >= 0) { const q = slot(i); w.spot = i; w.why = ""; this.route(w, q.x + .95, q.z + .95, q.k); w.st = "tospot"; return; }
          if (w.back && !this.places0()) { const j = w.back; this.on("planted all", w); this.setJob(w.id, j); return; } if (!this.working && this.hour > this.start) { w.why = ""; return this.goHome(w); } w.why = !this.working ? "" : this.places0() ? "Waits until there is enough money for saplings." : "Every place on your terraces has a tree."; w.st = "idle"; w.t = 2; return;
        }
        if (w.job === "carry") {
          if (w.load >= this.yoke - 4) return this.carry(w); let best = null, bd = 1e9; for (const b of s.buckets) if (!b.by) { const d = Math.abs(b.k - (w.k < 0 ? 0 : w.k)) * 9 + (b.k === w.k ? Math.abs(b.x - w.x) : -b.x) - b.kg * .5; if (d < bd) { bd = d; best = b; } }
          if (best && this.hour < this.stop + .6) { best.by = w.id; this.route(w, best.x + .8, best.z, best.k); w.st = "fetch"; return; } if (w.load > 0) return this.carry(w); if (this.hour >= this.stop) return this.goHome(w); if (s.pile > 1) { const b = this.bay(w); if (b && !(b.r.by > 0) && !s.workers.some(q => q.st === "crates")) { this.route(w, PLACE.load[0] + 1.1, PLACE.load[1] - 2.7, -1); w.st = "crates"; return; } } w.st = "idle"; w.t = 1.5; return;
        }
        if (w.load < 1 && this.hour < this.stop + 1.5 && s.buckets.length && (w.also === "carry" || !s.workers.some(q => q.job === "carry" && q.st !== "home"))) { const b = s.buckets.filter(b => !b.by).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0]; if (b) { b.by = w.id; this.route(w, b.x + .8, b.z, b.k); w.st = "fetch"; return; } }
        const t = this.working && this.hour < this.stop - .3 && w.load < BUCKETS - .5 ? this.find(w) : null;
        if (!t) {
          if (w.load > 0) return this.carry(w);
          /* no ripe trees left: help carry any waiting buckets instead of standing idle */
          if (this.hour < this.stop + 1.2 && s.buckets.length) { const b = s.buckets.filter(b => !b.by).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0]; if (b) { b.by = w.id; this.route(w, b.x + .8, b.z, b.k); w.st = "fetch"; return; } }
          if (!this.working && this.hour > this.start) return this.goHome(w); w.st = "idle"; w.t = 2; return;
        }
        t.by = w.id; w.tree = t.i; const q = slot(t.i); this.route(w, q.x + 1.7, q.z + 1.5, q.k); w.st = "go"; break;
      }
      case "idle": if ((w.t -= dt) <= 0) w.st = "seek"; if (w.k >= 0 && !w.path.length) this.route(w, PLACE.load[0] - 1 + (w.id % 3), PLACE.load[1] + 3 + (w.id % 2), -1); if (w.path.length) this.move(w, walk, dt); break;
      case "fetch": if (this.move(w, walk, dt)) { const b = s.buckets.find(b => b.by === w.id); if (b) { const x = Math.min(b.kg, (w.job === "carry" ? this.yoke : BUCKETS) - w.load); w.ripe = ((w.ripe || .8) * w.load + b.r * x) / (w.load + x); w.load += x; b.kg -= x; b.by = 0; if (b.kg < .1) s.buckets = s.buckets.filter(q => q !== b); } w.st = "seek"; } break;
      case "tospot": if (this.move(w, walk, dt)) { const q = slot(w.spot); w.a = Math.atan2(q.x - w.x, q.z - w.z); if (s.trees[w.spot]) { w.spot = -1; w.st = "seek"; } else if (this.bare(w.spot)) { w.st = "dig"; w.t = DIG; } else { w.st = "hoe"; w.t = HOE; } } break;
      case "hoe": { /* four blows, as you do it */ if (s.trees[w.spot]) { w.spot = -1; w.st = "seek"; return; } const n = Math.floor((1 - w.t / HOE) * 4 + .26); w.t -= dt * v; if (Math.floor((1 - w.t / HOE) * 4 + .26) > n && w.t > 0) this.on("hoe", w); if (w.t > 0) break; this.clear(w.spot); if (this.spare()) { w.st = "dig"; w.t = DIG; } else { w.spot = -1; w.unit = 1; w.st = "seek"; } break; }
      case "dig": { /* a hole, the young tree in it, and then the earth is pressed down with both hands */
        const t = w.t; w.t -= dt * v; if (t > SOIL && w.t <= SOIL) { if (!this.spare() || !this.plant(w.spot)) { w.spot = -1; w.st = "seek"; return; } w.today++; this.on("planted", w); } if (w.t <= 0) { w.spot = -1; w.unit = 1; w.st = "seek"; } break;
      }
      case "go": if (this.move(w, walk, dt)) { const t = s.trees[w.tree]; w.st = "net"; w.len = w.t = t && t.spread ? .01 : this.owns("nets") ? 10 : 13; const q = slot(w.tree); w.a = Math.atan2(q.x - w.x, q.z - w.z); } break;
      case "net": if ((w.t -= dt * v) <= 0) { w.st = "beat"; w.t = .5; if (s.trees[w.tree]) this.took(s.trees[w.tree]); } break;
      case "beat": {
        const t = s.trees[w.tree]; if (!t) { w.st = "seek"; return; }
        if ((w.t -= dt * v * (this.combed(w) ? SHAKERS[this.shaker(this.pickers().indexOf(w)) - 1].x : 1)) > 0) return; w.t = 1;
        if (w.kind === "drunk" && Math.random() < .006) { w.st = "nap"; w.t = DAY * .14; this.on("nap", w); return; }
        const x = Math.min(t.kg, 1.2 * this.yields); t.kg -= x; t.net += x; this.on("beat", { w, t, x });
        if (t.kg < .3 || this.hour > this.stop + .3) { w.st = "gather"; w.len = w.t = this.owns("nets") ? 12 : 15; } break;
      }
      case "gather": { /* lift the net, then fill two buckets at a time and stand them beside the tree */
        const t = s.trees[w.tree]; if (!t) { w.st = "seek"; return; } if ((w.t -= dt * v) > 0) return; const x = Math.min(t.net, dt * 4 * v * Math.sqrt(this.yields), BUCKETS - w.load); t.net -= x; w.load += x; w.ripe = t.r;
        const end = t.net <= .001; if (end) t.net = 0; if (w.load >= BUCKETS - .01 || end) { if (w.load > .3) s.buckets.push({ id: ++s.uid, ...this.freeSpot(w.x + .9, w.z + .5), k: w.k, kg: w.load, r: w.ripe, by: 0 }); w.kg += w.load; w.today += w.load; w.load = 0; }
        if (end) { if (t.kg < .5) { t.kg = 0; t.r = 0; delete t.care; } t.by = 0; w.tree = -1; w.unit = 1; w.st = "seek"; } break;
      }
      case "carry": if (this.move(w, walk, dt)) { const b = w.into ? this.bay(w, w.into) : null; if (w.into && !(b && Math.hypot(b.x - w.x, b.z - w.z) < .6)) { this.carry(w); break; } if (!w.into) { const c = this.bay(w); if (c && Math.hypot(c.x - w.x, c.z - w.z) < 14) { this.carry(w); break; } } w.st = "drop"; w.t = 2.6; w.a = b ? b.a : Math.PI; } break;
      case "crates": if (this.move(w, walk, dt)) { const x = this.bay(w) ? Math.min(this.yoke, s.pile) : 0; if (x > 1) { w.ripe = s.pileRipe || .8; w.load = x; w.old = s.pileAge + .001; s.pile -= x; this.carry(w); } else w.st = "seek"; } break;
      case "drop": { /* the buckets are tipped into the crates or the vehicle one after the other */ w.t -= dt; const r = w.into && s.rides.find(r => r.id === w.into); if (w.into && w.load > 0 && !this.bay(w, w.into)) { this.carry(w); break; } if (w.t < 1.9 && w.load > 0) { const x = Math.min(w.load, dt * 24, r ? this.kgFree(r) : 1e9); this.tipIn(w, r, x); if (w.job === "carry") { w.kg += x; w.today += x; } w.load -= x; if (w.load < .01) w.load = 0; } if (w.t <= 0 && !w.load) { w.into = 0; w.old = 0; this.on("drop", w); if (w.job === "carry") w.unit = 1; w.st = "seek"; } break; }
      default: w.st = "seek";
    }
  }
  /* behind the stall, or at your own press */
  post(w, dt, on) {
    const s = this.s; if (w.job === "press" && (on || w.st !== "work") && this.haul(w, dt)) return; if (w.st === "post") {
      let n = 0; if (w.job === "sell") { const used = s.workers.filter(q => q !== w && q.job === "sell" && q.stall !== undefined).map(q => q.stall); while (used.includes(n)) n++; if (n >= s.market.stalls || s.off.market) { w.why = s.off.market ? "The stall is closed." : "There is no stall left."; if (!on) this.leaveRoad(w); return; } w.stall = n; w.path = [[VIL[0] + 69.5 + n * 4.4, VIL[1] - 1.5]]; }
      else if (w.job === "office") w.path = [[PLACE.house[0] - 4, PLACE.house[1] + 5]]; else { /* side by side, not inside each other */ const side = s.workers.filter(q => q !== w && q.job === "press" && (q.st === "work" || q.st === "topost")).length * .95; w.path = s.ownPress ? [[PLACE.own[0], PLACE.own[1] + 5], [PLACE.own[0], PLACE.own[1] + 1.6], [PLACE.own[0] - .6 + side, PLACE.own[1] + .6]] : [...[5, 1.6].map(z => [PLACE.mill[0] + .4, PLACE.mill[1] + z]), [PLACE.mill[0] - .6, PLACE.mill[1] + .6]]; } w.why = ""; w.to = -1; w.st = "topost";
    }
    if (w.st === "topost") { if (this.move(w, 3.4, dt)) { w.st = "work"; w.a = w.job === "press" ? -2.4 : 0; } } else if (w.st === "work") { if (!on) this.leaveRoad(w); else if (w.job === "sell" && s.off.market) { w.stall = undefined; w.st = "post"; } } else w.st = "post";
  }
  /* whoever works at a press also takes in what you bring: they walk to your vehicle, take the olives out and carry them to the press */
  get pressAt() { const own = this.s.ownPress, P = own ? PLACE.own : PLACE.mill; return { k: own ? "own" : "miller", door: [P[0] + .4, P[1] + 5], way: [[P[0] + .4, P[1] + 1.6], [P[0] - .6, P[1] + .6]], R: own ? 12 : 16 }; }
  brought() { const p = this.pressAt; return this.s.rides.filter(r => r.by <= 0 && r.by !== -7 && r.free && r.load > .5 && Math.abs(r.free.v || 0) < .4 && Math.hypot(r.free.x - p.door[0], r.free.z - p.door[1]) < p.R); }
  pour(w) { const m = this.s.press[w.hop], x = w.load, n = m.kg + x; if (x > 0) { m.age = (m.age * m.kg + (w.old || 0) * x) / n; m.ripe = (m.ripe * m.kg + (w.ripe || .8) * x) / n; m.kg = n; this.s.mine.press = 1; } w.load = 0; w.hop = ""; w.old = 0; }
  haul(w, dt) {
    const s = this.s, p = this.pressAt, back = () => { w.path = [p.door, ...p.way]; w.to = -1; w.st = "tohop"; };
    if (w.st === "work") { const r = this.brought().find(r => !s.workers.some(q => q !== w && q.car === r.id && q.st === "tocar" && r.load <= YOKE)); if (!r) return false; const b = this.beside(w, r, r.free.x, r.free.z, r.free.a, p.door); w.car = r.id; w.path = [p.way[0], p.door, [b.x, b.z]]; w.to = -1; w.st = "tocar"; return true; }
    if (w.st === "tocar") { if (this.move(w, 4, dt)) { const r = this.brought().find(r => r.id === w.car && Math.hypot(r.free.x - w.x, r.free.z - w.z) < 4.2); if (r) { const x = Math.min(BUCKETS, r.load); w.load = x; w.ripe = r.ripe; w.old = r.age || 0; w.hop = p.k; r.load -= x; if (r.load < .05) { r.load = 0; r.age = 0; s.st.trips++; } } w.car = 0; back(); } return true; }
    if (w.st === "tohop") { if (this.move(w, 3.6, dt)) { if (w.hop) { this.pour(w); this.on("drop", w); } w.st = "work"; w.a = -2.4; } return true; }
    return false;
  }
  /* a grown child goes round the farm: works along with somebody, and that whole group speeds up */
  lead(w, dt, walk) {
    const s = this.s; if (this.hour >= this.stop) { if (w.st !== "leave") this.goHome(w); return; }
    if (w.st === "round") { if (this.move(w, walk, dt)) { w.st = "cheer"; w.t = 7; } return; }
    if (w.st === "cheer") { if ((w.t -= dt) <= 0) { const o = s.workers.find(q => q.id === w.with); if (o) { if (o.st === "nap") this.wake(o.id); if (this.boost(o.job) < 1.2) { s.morale[o.job] = { t: s.t + DAY * .4, x: 1.08 + .02 * w.skill.charm }; this.on("cheer", { w, job: o.job }); } } w.st = "seek"; } return; }
    const l = s.workers.filter(q => q !== w && (q.job === "pick" || q.job === "carry" || q.job === "plant") && q.k >= 0); if (!l.length) { w.st = "seek"; return; } l.sort((a, b) => (b.st === "nap") * 9 - (a.st === "nap") * 9 + this.boost(a.job) - this.boost(b.job)); const o = l[0]; w.with = o.id; this.route(w, o.x + 1.6, o.z + .6, o.k); w.st = "round";
  }
  office() { return this.s.workers.some(w => w.job === "office"); }
  cut(k) { return Math.max(0, PRESS[k].cut - (this.s.deal[k] || 0) - (this.office() ? .05 : 0) - (k === "miller" && !this.s.ownPress && this.miller() ? .04 : 0)); }
  leaveRoad(w) { w.stall = undefined; w.st = "leave"; w.lane = "road"; if (w.job === "press" && !this.s.ownPress && Math.hypot(w.x - PLACE.mill[0], w.z - PLACE.mill[1]) < 8) { const p = this.pressAt; w.lane = "mill"; w.path = [p.way[0], p.door]; w.to = -1; } }
  selling(n) { return this.s.workers.find(w => w.job === "sell" && w.stall === n && w.st === "work"); }
  /* a driver looks for the thing on wheels or hooves that needs them most */
  /* what a vehicle would do next, and how badly it is needed. Everything with wheels or legs carries both olives and oil, one of the two per trip */
  /* what you drove yourself waits for you while you are close, and for a few hours after. Then the drivers may take it, unless you said that it is yours alone */
  kept(r) { if (r.lock) return true; if (!r.mine) return false; const h = this.hero, f = r.free; return !!(h && f && Math.hypot(h.x - f.x, h.z - f.z) < 25) || this.s.t - (r.left || 0) < DAY / 6; }
  /* you told somebody to drive: then everything that stands around may be used at once */
  lend() { for (const r of this.s.rides) if (r.by !== -7 && !r.lock) r.mine = 0; }
  /* why a driver stands around */
  idleWhy(w) {
    const s = this.s, h = this.hour, l = s.rides.filter(r => !r.by); if (!s.rides.length) return "We have nothing to drive."; if (!l.length) return "Somebody else drives everything we have."; if (h < this.start) return `I start at ${this.start}.`; if (h >= this.dusk) return "It is too late now. Tomorrow.";
    if (l.every(r => this.kept(r))) return "You keep the vehicles for yourself."; const kg = Math.round(s.pile + l.reduce((a, r) => a + r.load, 0)); return kg < 3 ? "There are no olives in the crates to bring away." : `Only ${kg} kg of olives so far. I wait for more.`;
  }
  /* somebody waits by the road for oil. A driver goes when you said so: for this one (send), or for all of them (set.always) */
  orderFor(r) {
    const s = this.s, o = s.order; if (!o || o.done || !o.send || s.rides.some(q => q !== r && q.by > 0 && q.to === "order" && q.task === "oil")) return null;
    const d = RIDE[r.kind]; let n = Math.min(o.n, d.oil); const oil = (r.at ? s.press[r.at].oil : this.fullest().oil) + (r.ob || 0), at = along(o.x, o.z), from = STOP[PRESS[this.fullest().at].stop], far = r.ob >= n - .01 ? Math.abs(at - r.s) : Math.abs(r.s - from) + Math.abs(at - from);
    /* time is running out: better bring what there is than nothing, every bottle is paid */ if (oil < n && oil >= 4 && s.t + far / d.speed * 1.15 + DAY * 2.5 / 24 > o.end) n = Math.floor(oil);
    return oil >= n && s.t + far / d.speed * 1.15 + 6 < o.end ? { o, at, n } : null;
  }
  sendOrder(on = 1) { const o = this.s.order; if (!o || o.done) return false; o.send = on ? 1 : 0; if (on) this.lend(); return true; }
  /* what became of it, for the board and the phone: [state, ride, driver] */
  orderNews() {
    const s = this.s, o = s.order; if (!o || o.done) return null; const oil = Object.values(s.press).reduce((a, m) => a + m.oil, 0), go = s.rides.find(r => r.by > 0 && r.task === "oil" && (r.to === "order" || this.orderFor(r) && (r.st === "fetch" || r.st === "load"))); if (o.send && go) return ["way", go, s.workers.find(w => w.id === go.by)];
    if (!s.workers.some(w => this.first(w) === "drive" || w.also === "drive" || w.auto)) return ["nobody"]; if (Math.max(this.fullest().oil, ...s.rides.map(r => r.by <= 0 ? r.ob || 0 : 0)) + .01 < Math.min(o.n, Math.max(...s.rides.map(r => RIDE[r.kind].oil), 0))) return ["short", oil]; return o.send ? ["soon"] : ["ready"];
  }
  need(r) {
    const s = this.s, d = RIDE[r.kind], h = this.hour, ob = r.ob || 0, van = d.job === "oil", say = (n, k) => { r.next = k; return n; }; if (r.by || this.kept(r)) return -1;
    const best = this.fullest(), out = this.outlet(r), all = out ? this.lacks(r) : 0;
    /* a shelf is nearly empty and there is something to bring: do not wait for a full load */
    const thin = out && this.shelf(out).stock < 3 && best.out + ob >= (out === "market" ? 5 : 10);
    const sweep = h >= 15 && best.out >= 6 && s.pile < 2 && !Object.values(s.press).some(m => m.kg > 2);
    const oil = r.load < .5 && h >= 7.5 && h < 17.8 && out && (ob >= 4 || sweep || thin || best.out + ob >= Math.min(all, d.oil * s.set.oil / 100)) ? van ? 3 : r.kind === "donkey" ? 1.1 : 1.7 : -1; if (r.load < .5 && h >= 7.5 && h < 19.5 && this.orderFor(r)) return say(d.oil >= s.order.n ? 5 : 4.5, "oil"); if (s.rush && out === s.rush && r.load < .5 && h >= 7.5 && h < 17.8 && best.out + ob >= 1) return say(van ? 4 : 3.5, "oil"); /* bottles and olives on board at once: the olives have to go to the press first, or it would stand there for good */ if (ob > .5 && r.load >= .5) return say(1.6, "olives"); if (ob > .5) return say(oil, "oil");
    const work = h >= this.start && (h < this.stop - .3 || h < this.dusk - .3 && s.pile + r.load > 3), full = s.pile + r.load >= d.cap * this.least(r); let ol = r.load > 1 ? 1.5 : -1; if (work) ol = van ? full ? 1.9 : s.pile > 8 && !s.rides.some(q => RIDE[q.kind].job === "olives" && !this.kept(q)) ? .9 : ol : (full ? 2 : .9) + /* the one that brings away the most goes first, the donkey when nothing better is free */ 1.2 * Math.sqrt(d.cap * d.speed / 6600); else if (ol < 0 && !van && Math.abs(r.s - STOP.stable) > 1) ol = 1;
    /* bottles pile up at the press and the shops ask for them: then no more olives first */ if (oil > 0 && r.load < .5 && r.kind !== "donkey" && best.out >= 150 && this.lacks(r) >= Math.min(40, d.oil * .7)) return say(4.2, "oil");
    return oil > ol ? say(oil, "oil") : say(ol, "olives");
  }
  /* how full it has to be before it leaves with olives */
  least(r) { const x = this.s.set[r.kind]; return (x === undefined ? this.s.set.pickup : x) / 100; }
  fullest() { const p = this.s.press; let b = "miller"; for (const k in p) if (p[k].oil > p[b].oil) b = k; return { at: b, oil: p[b].oil, out: this.free4(b) }; }
  /* bottles at this press that may go to the shops: the reserve for special orders stays, and while an order waits for its driver every bottle it needs: it pays more than any shop */
  free4(k) { const s = this.s, p = s.press, o = s.order, held = o && o.send && !o.done && !s.rides.some(r => r.by > 0 && r.to === "order" && r.task === "oil") ? Math.max(o.n, s.keep) : s.keep; let all = 0; for (const j in p) if (j !== k) all += p[j].oil; return Math.max(0, p[k].oil - Math.max(0, held - all)); }
  driver(w, dt, on, v) {
    const s = this.s; if (w.st === "free") {
      let b = null, bv = 0; if (!w.also && !w.auto || this.has(w, "drive")) for (const r of s.rides) { const n = this.need(r), k = n > 0 ? n - Math.min(.5, Math.abs(r.s - w.s) * .004) - (r.mine ? .3 : 0) : -1; if (k > bv) { bv = k; b = r; } }
      if (b) { b.by = w.id; w.ride = b.id; w.st = "toride"; return; } w.why = this.idleWhy(w); if (!on) { w.st = "leave"; w.lane = "road"; } return;
    }
    const r = s.rides.find(r => r.id === w.ride); if (!r) { w.st = "free"; return; } w.why = "";
    if (w.st === "toride") { if (this.cycle(w, r.s, dt)) { w.st = "drive"; delete r.free; r.mine = 0; r.task = r.next || RIDE[r.kind].job; if (r.task === "oil") r.st = "fetch"; else r.st = r.load > 1 && (r.load >= RIDE[r.kind].cap * this.least(r) || s.pile < 1 && this.hour > this.stop - .3 || Math.abs(r.s - STOP.mill) < 35) ? "tomill" : this.hour < this.stop - .3 || s.pile > 1 && this.hour < this.dusk ? "toload" : r.load > 1 ? "tomill" : "tosleep"; } return; }
    if (w.st !== "drive") { w.st = "free"; return; }
    if (w.kind === "drunk" && r.speed > 0 && Math.random() < dt * .006) { r.stuck = 9; this.on("ditch", w); }
    if (this.talking === w.id) { r.speed = 0; return; } if (r.stuck > 0) { r.stuck -= dt; r.speed = 0; r.why = "is stuck in the ditch"; return; }
    r.speed = 0; r.hand = .82 + .06 * w.skill.road; w.today = r.today; r.task === "oil" ? this.oil(r, dt) : this.olives(r, dt); w.s = r.s; this.place(w); w.a = Math.atan2(road(r.s).dx * r.dir, road(r.s).dz * r.dir);
    if (r.st === "tied") { r.by = 0; w.ride = 0; r.speed = 0; w.st = "free"; }
  }
  pickers() { return this.s.workers.filter(q => q.job === "pick"); }
  combed(w) { return this.pickers().indexOf(w) < this.s.combs && w.job === "pick"; }
  /* all shakers from the best down: which kind (1 to 3) number i is, 0 if there are not so many. combs counts them all, comb2 and comb3 the better ones, so older farms own cheap ones */
  shaker(i = 0) { const s = this.s, a = s.comb3 || 0, b = a + (s.comb2 || 0); return i < 0 || i >= s.combs ? 0 : i < a ? 3 : i < b ? 2 : 1; }
  owns(k) { return !!(this.s.gear && this.s.gear[k]); }
  buyGear(k) { if (this.owns(k) || !this.can(GEAR[k].price)) return false; this.pay("invest", GEAR[k].price, GEAR[k].name); (this.s.gear || (this.s.gear = {}))[k] = 1; return true; }
  /* ---- the tech tree (tech.js): what you own of it, and what it does to the farm ---- */
  tech(k) { return !!(this.s.tech && this.s.tech[k]); }
  /* everything of the tree by its name, the older things too */
  has4(k) { const s = this.s, n = +k.slice(-1); return TECH[k] ? this.tech(k) : GEAR[k] ? this.owns(k) : BOT[k] ? this.botsOf(k) > 0 : k === "phone" || k === "sky" ? !!s[k] : /^shaker/.test(k) ? this.shaker(0) >= n : /^mach/.test(k) ? Math.max(s.press.miller.up || 0, s.press.own.up || 0) >= n : false; }
  /* what is still missing before you can have it */
  lacking(k) { const s = this.s, n = +k.slice(-1), q = TECH[k] || BOT[k]; return q ? (q.need || []).filter(j => !this.has4(j)) : k === "sensors" ? [] : k === "sky" ? s.phone ? [] : ["phone"] : /^mach[2-4]/.test(k) && !this.has4("mach" + (n - 1)) ? ["mach" + (n - 1)] : []; }
  times(w) { if (this.s.click && (w === "y" || w === "size" || w === "ripe")) return 1; /* the clicker has its own skill tree, see grove() */ let x = 1; for (const k in this.s.tech || {}) x *= TECH[k] && TECH[k][w] || 1; return x; }
  /* how many times as much a tree bears as at the beginning, how many kilos a full one carries, and how big the trees stand */
  get yields() { return this.times("y"); }
  get full() { return KG * this.yields; }
  /* how far a branch of the skill tree is, as what you see of it: GROVE in tech.js */ grove(k) { const q = this.s.click && this.s.click.soil; return (this.s.hard && !(this.s.story && this.s.story.on) && HARD[k].at || GROVE[k].at)[q && q[k] || 0]; }
  get size() { return this.s.click ? this.grove("size") : this.times("size"); }
  /* olives on a full tree */ get many() { return this.s.story && this.s.story.on ? 1500 : this.s.click ? this.grove("many") : 3200; }
  /* and how big an olive looks */ get plump() { return this.s.click ? this.grove("big") : Math.min(1.45, Math.cbrt(this.yields)); }
  buyTech(k) {
    const d = TECH[k], s = this.s; if (!d || this.tech(k) || this.lacking(k).length || !this.can(d.price)) return false; this.pay("invest", d.price, d.name); (s.tech || (s.tech = {}))[k] = 1;
    /* you see it at once: what hangs on your trees grows with it */ if (d.y) for (const t of Object.values(s.trees)) if (!t.by) t.kg *= d.y; return true;
  }
  /* ---- robots and drones. They claim trees and buckets with a minus sign, so that nobody mistakes them for people ---- */
  botsOf(k) { return (this.s.bots || []).filter(b => b.kind === k).length; }
  buyBot(k) {
    const d = BOT[k], s = this.s; if (this.botsOf(k) >= d.most || (d.need || []).some(j => !this.has4(j)) || !this.can(d.price)) return null; this.pay("invest", d.price, d.name); const l = s.bots || (s.bots = []), p = pad(l.length), b = { id: ++s.uid, kind: k, n: this.botsOf(k) + 1, x: p[0], z: p[1], k: -1, a: 0, st: "pad", load: 0, t: 0, path: [], to: -1, today: 0, tree: -1 }; l.push(b); return b;
  }
  bot(b, dt) {
    const s = this.s, d = BOT[b.kind], on = this.hour >= d.hours[0] && this.hour < d.hours[1], home = pad(s.bots.indexOf(b));
    const strong = this.tech("rotor"), fly = (x, z, sp = strong ? 14 : 9) => { const dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz), v = sp * dt; if (l > .05) b.a = Math.atan2(dx, dz); if (l <= v) { b.x = x; b.z = z; return true; } b.x += dx / l * v; b.z += dz / l * v; return false; };
    if (b.kind === "ship") return this.ship(b, dt, on, fly, home); if (b.kind === "bees") return this.swarm(b, dt, on, fly, home);
    if (b.kind === "drone") {
      const lift = strong ? 60 : BUCKETS, near = (R, x = b.x, z = b.z) => { let best = null, bd = R; for (const o of s.buckets) if (!o.by) { const e = Math.hypot(o.x - x, o.z - z); if (e < bd) { bd = e; best = o; } } return best; }, q = b.bk && s.buckets.find(q => q.id === b.bk && q.by === -b.id);
      switch (b.st) {
        case "out": if (!q) { b.bk = 0; b.st = b.load > .1 ? "back" : "pad"; } else if (fly(q.x, q.z)) { b.st = "lift"; b.t = 1.6; } return;
        case "lift": if (!q) { b.bk = 0; b.st = b.load > .1 ? "back" : "pad"; } else if ((b.t -= dt) <= 0) { const x = Math.min(q.kg, lift - b.load); b.ripe = ((b.ripe || .8) * b.load + q.r * x) / (b.load + x || 1); b.load += x; q.kg -= x; q.by = 0; if (q.kg < .1) s.buckets = s.buckets.filter(o => o !== q); b.bk = 0; b.st = "back"; /* room for one more that stands close by */ const o = lift - b.load > 5 && near(9); if (o) { o.by = -b.id; b.bk = o.id; b.st = "out"; } } return;
        case "back": if (fly(PLACE.load[0] + 2.4, PLACE.load[1] - 3.6)) { b.st = "drop"; b.t = 1.4; } return;
        case "drop": if ((b.t -= dt) <= 0) { const v = this.bay({ x: b.x, z: b.z, id: b.id }), x = v ? Math.min(b.load, this.kgFree(v.r)) : b.load; this.tipIn(b, v ? v.r : null, x); if (b.load - x > .05) this.toPile(b.load - x, b.ripe); b.today += b.load; b.load = 0; b.st = "pad"; } return;
        default: { const best = on && near(1e9); if (best) { best.by = -b.id; b.bk = best.id; b.st = "out"; } else fly(home[0], home[1]); }
      } return;
    }
    const t = s.trees[b.tree], off = () => { if (t && t.by === -b.id) t.by = 0; b.tree = -1; b.st = "pad"; b.home = 0; }, put = () => { if (b.load > .3) { s.buckets.push({ id: ++s.uid, ...this.freeSpot(b.x + 1, b.z + .4), k: b.k, kg: b.load, r: b.ripe || .8, by: 0 }); b.today += b.load; } b.load = 0; };
    switch (b.st) {
      case "go": if (!t || t.by !== -b.id) return off(); if (this.move(b, 3.4, dt)) { const q = slot(b.tree); b.a = Math.atan2(q.x - b.x, q.z - b.z); b.st = "grip"; b.t = 2.5; } return;
      case "grip": if ((b.t -= dt) <= 0) b.st = "shake"; return;
      case "shake": { if (!t || t.by !== -b.id) { put(); return off(); } if (t.net > 0 || t.spread) { t.kg += t.net || 0; t.net = 0; this.took(t); } const x = Math.min(t.kg, 1.05 * this.yields * (this.tech("claw") ? 2.4 : 1) * dt, BUCKETS - b.load); t.kg -= x; b.load += x; b.ripe = t.r; if (b.load >= BUCKETS - .01) { put(); } if (t.kg < .3) { t.kg = 0; t.r = 0; delete t.care; put(); off(); } return; }
      case "home": if (this.move(b, 3.4, dt)) { b.st = "pad"; b.home = 1; b.a = 0; } if (!on || (b.t -= dt) > 0) return; b.t = 4; /* falls through to look for work on the way */
      default: { const q = on ? this.find(b) : null; if (q) { q.by = -b.id; b.tree = q.i; b.home = 0; const e = slot(q.i); /* with its claws it holds the trunk itself */ this.route(b, e.x + (this.tech("claw") ? 1.05 : 1.9), e.z + (this.tech("claw") ? .75 : 1.3), e.k); b.st = "go"; } else if (!b.home && b.st !== "home") { this.route(b, home[0], home[1], -1); b.st = "home"; b.t = 4; } }
    }
  }
  /* the airship: olives from the crates to the press, and from there oil to the shops, all by itself */
  ship(b, dt, on, fly, home) {
    const s = this.s, at = p => { const q = road(p); return [q.x, q.z]; }, V = 15, CAP = 400, L = 300; b.ob = b.ob || 0; b.load = b.load || 0; b.why = "";
    switch (b.st) {
      case "tocrates": if (fly(PLACE.load[0], PLACE.load[1], V)) { b.st = "fill"; b.t = 6; } return;
      case "fill": { const x = Math.min(s.pile, CAP - b.load, 90 * dt); if (x > 0) { b.ripe = ((b.ripe || .8) * b.load + (s.pileRipe || .8) * x) / (b.load + x); b.age = ((b.age || 0) * b.load + s.pileAge * x) / (b.load + x); b.load += x; s.pile -= x; } if ((b.t -= dt) <= 0 || b.load >= CAP - .1) b.st = b.load > 1 ? "topress" : "pad"; return; }
      case "topress": b.at = b.load > .1 || !b.at ? b.load > .1 ? s.set.press : this.fullest().at : b.at; if (fly(...at(STOP[PRESS[b.at].stop]), V)) { b.st = "tip"; b.t = 1.5; } return;
      case "tip": {
        const m = s.press[b.at]; if (b.load > 0) { const x = Math.min(b.load, 110 * dt), n = m.kg + x; m.age = (m.age * m.kg + (b.age || 0) * x) / n; m.ripe = (m.ripe * m.kg + (b.ripe || .8) * x) / n; m.kg = n; b.load -= x; b.today += x; if (b.load < .05) { b.load = 0; b.age = 0; s.st.trips++; } return; }
        const x = Math.min(this.free4(b.at), L - b.ob, Math.max(0, this.lacks(b) - b.ob), 90 * dt); if (x > .001 && this.hour < 18) { b.q = ((b.q || .8) * b.ob + m.q * x) / (b.ob + x); b.ob += x; m.oil -= x; return; }
        if ((b.t -= dt) > 0) return; b.to = b.ob >= 1 ? this.outlet(b) : ""; b.st = b.to ? "toshop" : "pad"; return;
      }
      case "toshop": if (!b.to || s.off[b.to]) { b.to = b.ob >= 1 ? this.outlet(b) : ""; if (!b.to) b.st = "pad"; return; } if (fly(...at(STOP[b.to]), V)) { b.st = "give"; b.t = 1.5; b.quota = Math.min(b.ob, Math.max(4, this.lack(b.to, b))); } return;
      case "give": { const x = this.put(b.to, b, Math.min(b.quota, 90 * dt)); b.quota -= x; if (x > 0 && b.quota > .01) return; if ((b.t -= dt) > 0) return; b.to = b.ob >= 1 ? this.outlet(b) : ""; b.st = b.to ? "toshop" : "pad"; return; }
      default: if ((b.t -= dt) > 0) { fly(home[0], home[1], V); return; } b.t = 3; if (!on) { fly(home[0], home[1], V); b.t = 0; return; }
        /* full crates first, then oil that a shop waits for */ if (s.pile >= 60 && this.hour < this.dusk + 1) { b.st = "tocrates"; return; } if (this.hour < 17.8 && this.hour > 7 && (this.fullest().out >= 12 || b.ob >= 1) && this.lacks(b) >= 10) { b.at = this.fullest().at; b.st = b.ob >= 1 ? "tip" : "topress"; if (b.st === "tip") b.t = 0; return; } b.t = 0; fly(home[0], home[1], V);
    }
  }
  /* the bee drones: they claim a tree like a robot, hover in it until it is empty or they are full, and bring the olives to the crates */
  swarm(b, dt, on, fly, home) {
    const s = this.s, t = s.trees[b.tree], CAP = 160, off = () => { if (t && t.by === -b.id) t.by = 0; b.tree = -1; b.st = b.load > 1 ? "back" : "pad"; };
    switch (b.st) {
      case "go": { if (!t || t.by !== -b.id) return off(); const q = slot(b.tree); if (fly(q.x, q.z, 12)) b.st = "shake"; return; }
      case "shake": { if (!t || t.by !== -b.id) return off(); if (t.net > 0 || t.spread) { t.kg += t.net || 0; t.net = 0; this.took(t); } const x = Math.min(t.kg, 3.4 * Math.sqrt(this.yields) * dt, CAP - b.load); t.kg -= x; b.ripe = ((b.ripe || .8) * b.load + t.r * x) / (b.load + x || 1); b.load += x; if (t.kg < .3) { t.kg = 0; t.r = 0; delete t.care; off(); } else if (b.load >= CAP - .01) off(); return; }
      case "back": if (fly(PLACE.load[0] + 1.2, PLACE.load[1] - 2.6, 12)) { b.st = "drop"; b.t = 1.6; } return;
      case "drop": if ((b.t -= dt) <= 0) { this.toPile(b.load, b.ripe); b.today += b.load; b.load = 0; b.st = "pad"; } return;
      default: { const q = on ? this.find(b) : null; if (q) { q.by = -b.id; b.tree = q.i; b.st = "go"; } else fly(home[0], home[1], 12); }
    }
  }
  /* with eight shakers only a better one still fits: it takes the place of the cheapest */
  fits(k) { const s = this.s; return s.combs < 8 || k > 1 && (s.combs - (s.comb2 || 0) - (s.comb3 || 0) > 0 || k > 2 && !!s.comb2); }
  buyComb(k = 1) { const s = this.s, x = SHAKERS[k - 1].price; const full = s.combs >= 8, low = s.combs - (s.comb2 || 0) - (s.comb3 || 0) > 0; /* with eight of them a better one takes the place of the cheapest */ if (!this.fits(k) || !this.can(x)) return false; this.pay("invest", x, SHAKERS[k - 1].name); if (!full) s.combs++; else if (!low) s.comb2--; if (k > 1) s["comb" + k] = (s["comb" + k] || 0) + 1; return true; }
  /* the person called You stops their own work while you do it yourself, and goes on afterwards */
  boss(on) { const w = this.s.workers.find(w => w.name === "You"); if (!w) return; if (on && w.st !== "boss") { if (w.ride) w.s = this.s.rides.find(r => r.id === w.ride).s; w.lane = w.k >= 0 || w.job === "pick" || w.job === "carry" || w.job === "plant" ? "farm" : "road"; this.free(w); w.st = "boss"; } else if (!on && w.st === "boss") { w.st = "start"; w.path = []; } }
  /* a drunkard who did not turn up sits at the tavern until you fetch him */
  skips(w) { return w.skip === this.day && w.st === "home"; }
  fetch(id) { const w = this.s.workers.find(w => w.id === id); if (!w || !this.skips(w)) return false; w.skip = -1; this.feel(w, -.05); return true; }
  /* where somebody is whom you can meet: [x, z, looks towards, what they do, height of the floor], or nothing when they are not there */
  spot(p) {
    const h = this.hour, H = p.town ? HOURS.town : HOURS[p.kind] || HOURS.village; if (h < H[0] || h > H[1]) return null; const l = SPOTS[p.town ? "town" : p.kind] || SPOTS.local, g = this.s.seek.filter(q => p.town ? q.town : !q.town && q.kind === p.kind);
    if (p.at === undefined || p.at >= l.length || g.some(q => q !== p && q.id < p.id && q.at === p.at)) { const used = g.filter(q => q !== p).map(q => q.at), free = l.map((_, i) => i).filter(i => !used.includes(i)); p.at = free.length ? p.town ? pick(free) : free[0] : p.id % l.length; } return l[p.at];
  }
  /* people who work for you, in their free time: a drunkard at the tavern, WWOOFers before the house where they sleep */
  leisure(w) {
    if (w.st !== "home") return null; const h = this.hour; if (this.skips(w)) return h > 8 && h < 23 ? [VIL[0] + 66 - (w.id % 3) * 4, VIL[1] - 6.3 + (w.id % 2) * .5, 2.9, "glass", 0] : null;
    if (w.kind !== "wwoof" || h < this.stop || h > 22.5) return null; const n = this.s.workers.filter(q => q.bed === w.bed && q.id < w.id).length, P = w.bed && w.bed !== "quinta" ? PLACE[w.bed] : null; return P ? [P[0] - 1.6 + n * 1.3, P[1] + 3.6, n % 2 ? -.9 : .9, "stand", 0] : [PLACE.house[0] - 4.4, PLACE.house[1] + 2.4, -2.2, "stand", 0];
  }
  wake(id) { const w = this.s.workers.find(w => w.id === id); if (w && w.st === "nap") { w.st = "beat"; w.t = .3; return true; } }
  /* nobody may hold on to a tree, a bucket or a vehicle that they no longer work with: otherwise the others would leave it alone for ever */
  unclaim() {
    const s = this.s, who = {}; for (const w of s.workers) who[w.id] = w;
    for (const t of Object.values(s.trees)) if (t.by > 0) { const w = who[t.by]; if (w && (w.tree === t.i || w.st === "boss")) continue; t.by = 0; this.lies(t); }
    for (const b of s.buckets) if (b.by > 0 && !(who[b.by] && who[b.by].st === "fetch")) b.by = 0;
    for (const r of s.rides) if (r.by > 0 && !(who[r.by] && who[r.by].ride === r.id)) { r.by = 0; r.speed = 0; }
  }
  /* a vehicle at the loading place with room for olives: one whose driver waits there, or one you parked close by. Tells where to stand to tip buckets into it */
  bay(w, id) {
    const s = this.s, P = PLACE.load, near = r => r.free && Math.hypot(r.free.x - P[0], r.free.z - P[1]) < 16 && !(Math.abs(r.free.v || 0) > .4) && !r.out;
    const l = s.rides.filter(r => (!id || r.id === id) && this.kgFree(r) > .1 && (r.by > 0 ? r.st === "load" : near(r))).sort((a, b) => (b.by > 0) - (a.by > 0) || (a.since || 0) - (b.since || 0)), r = l[0]; if (!r) return null;
    let x, z, a; if (r.by > 0) { const q = road(r.s), o = r.dir > 0 ? keep(r.s) : -keep(r.s); x = q.x - q.dz * o; z = q.z + q.dx * o; a = Math.atan2(q.dx * r.dir, q.dz * r.dir); } else { x = r.free.x; z = r.free.z; a = r.free.a; }
    return { r, ...this.beside(w, r, x, z, a, P) };
  }
  /* where somebody stands to reach into a vehicle at x, z that looks towards a; on the side of P */
  beside(w, r, x, z, a, P) {
    const [back, side] = BAY[r.kind], fx = Math.sin(a), fz = Math.cos(a), sd = (P[0] - x) * fz - (P[1] - z) * fx > 0 ? 1 : -1, b = back + (side ? (w.id % 3 - 1) * .4 : 0), e = side ? 0 : (w.id % 3 - 1) * .5;
    return { x: x - fx * b + fz * (side * sd + e), z: z - fz * b - fx * (side * sd + e), a: side ? Math.atan2(-fz * sd, fx * sd) : a };
  }
  carry(w) { this.release(w); const b = this.bay(w); w.into = b ? b.r.id : 0; if (b) { this.route(w, b.x, b.z, -1); w.st = "carry"; return; } this.route(w, PLACE.load[0] + 1.1 + (w.id % 4) * 1.1, PLACE.load[1] - 2.7, -1); w.st = "carry"; }
  goHome(w) { if (w.auto && w.load < .1) { const o = this.useful(w); if (o && o !== w.job) { this.change(w, o); return; } } if (w.also && w.load < .1) { const o = w.job === w.also ? this.first(w) : w.also; if (this.has(w, o)) { this.change(w, o); return; } /* the last buckets are still on their way */ if (o === "drive" && this.hour < this.dusk - .5 && this.s.workers.some(q => q !== w && q.st !== "boss" && (q.load > .5 && (q.job === "pick" || q.job === "carry") || q.st === "beat" || q.st === "gather"))) { w.st = "idle"; w.t = 2; return; } } this.release(w); this.route(w, PLACE.load[0], PLACE.load[1] + 1.5, -1); w.st = "leave"; w.lane = "farm"; }

  /* ---- donkeys and wheels ---- */
  addRide(kind) {
    const d = RIDE[kind], used = this.s.rides.map(r => r.name), free = d.names.filter(n => !used.includes(n)), r = { id: ++this.s.uid, kind, name: free[0] || d.name + " " + (this.s.rides.length + 1), s: d.job === "oil" ? STOP.mill : STOP.stable, dir: 1, st: "tied", by: 0, load: 0, q: .8, ripe: .8, age: 0, trips: 0, today: 0, fuel: 0, to: "", why: "" };
    this.s.rides.push(r); return r;
  }
  places(kind) { return kind === "donkey" ? [this.s.rides.filter(r => r.kind === "donkey").length, this.s.stable] : [this.s.rides.filter(r => r.kind !== "donkey").length, this.s.shed]; }
  buyRide(kind) { const p = this.places(kind), d = RIDE[kind]; if (p[0] >= p[1] || !this.can(d.price)) return null; this.pay("invest", d.price, d.name); const r = this.addRide(kind); if (kind === "sport") r.lock = 1; return r; }
  sellRide(id) { const r = this.s.rides.find(r => r.id === id); if (!r) return false; const w = this.s.workers.find(w => w.ride === id); if (w) { w.s = r.s; w.ride = 0; w.st = "free"; } if (r.load > .1) { this.toPile(r.load, r.ripe); this.s.st.kg -= r.load; this.page.kg -= r.load; } this.s.press.miller.oil += r.ob || 0; this.earn("sale", Math.round(RIDE[r.kind].price * .5)); this.s.rides = this.s.rides.filter(q => q !== r); return true; }
  drive(r, to, dt) {
    const d = RIDE[r.kind], left = to - r.s; if (Math.abs(left) < .02) return true; r.dir = Math.sign(left); const x = Math.min(Math.abs(left), d.speed * (r.hand || 1) * dt * (r.kind === "donkey" && r.load > 30 ? .88 : 1)); r.s += r.dir * x; r.speed = d.speed;
    if (d.fuel) { const e = x * d.fuel * (.8 + .4 * Math.min(1, r.load / d.cap + (r.ob || 0) / d.oil)) * FUEL; r.fuel += e; this.pay("fuel", e); } return Math.abs(to - r.s) < .02;
  }
  /* are more olives on their way to the crates soon: somebody picks or carries, or full buckets stand on the terraces? */
  coming() { const s = this.s; return s.buckets.length > 0 || s.workers.some(w => w.load > .5 && w.st !== "boss" || w.st === "net" || w.st === "beat" || w.st === "gather" || w.st === "go") || s.hands; }
  olives(r, dt) {
    const s = this.s, d = RIDE[r.kind], open = this.hour >= this.start && this.hour < Math.max(this.stop + 1.5, this.dusk), late = this.hour > this.stop - .3 && !s.workers.some(w => w.k >= 0 && w.st !== "boss"), min = late ? 2 : d.cap * this.least(r);
    switch (r.st) {
      case "toload": if (this.drive(r, STOP.load + 1.2, dt)) { r.st = "load"; r.since = s.t; } break;
      case "load": {
        /* packed: a few bottles left on board take room too. Without counting them it once waited all day for olives that no longer fitted */
        const packed = this.kgFree(r) <= .15, first = !s.rides.some(q => q !== r && q.st === "load" && q.since < r.since); r.why = first ? "" : "waits for its turn";
        if (first) { const x = Math.min(s.pile, this.kgFree(r), d.rate * dt); if (x > 0) { r.ripe = (r.ripe * r.load + (s.pileRipe || .8) * x) / (r.load + x); r.age = (r.age * r.load + s.pileAge * x) / (r.load + x); r.load += x; s.pile -= x; } else if (r.load < min) r.why = "waits until it is " + Math.round(this.least(r) * 100) + "% full"; }
        if (s.workers.some(q => q.into === r.id && q.st === "drop" && q.load > 0) && !packed) { r.wait = 0; break; } r.wait = r.load >= min ? 0 : (r.wait || 0) + dt; r.age += dt / DAY; { const w = r.wait > 6 && s.workers.find(q => q.ride === r.id); if (w && (w.also || w.auto) && s.pile < 1) { r.wait = 0; r.why = ""; r.st = r.load > 3 ? "tomill" : "tied"; break; } } if (r.wait > 8 && r.load > 8 && s.pile < 1 && RIDE[r.kind].job === "oil" && this.outlet() && this.fullest().out >= d.oil * s.set.oil / 100) { r.wait = 0; r.why = ""; r.st = "tomill"; break; } if (r.wait > 8 && r.load < 1 && RIDE[r.kind].job === "oil" && s.pile < 1) { r.wait = 0; r.st = "tied"; break; } if (r.wait > 8 && s.rides.some(q => q !== r && this.need(q) > 1)) { r.wait = 0; r.st = "tied"; break; } if (packed || r.load >= min && s.pile < .1 || r.load > 8 && r.wait > 25 && s.pile < .1 && !this.coming()) { r.st = "tomill"; r.why = ""; } else if (!open) { r.st = r.load > d.cap * .1 ? "tomill" : "tosleep"; r.why = ""; } break;
      }
      case "tomill": if (!r.at || r.load > 0 && r.at !== s.set.press && !r.locked) r.at = s.set.press; if (this.drive(r, STOP[PRESS[r.at].stop] - 1.5, dt)) { r.st = "unload"; r.trips++; s.st.trips++; r.today += r.load; } break;
      case "unload": { const x = Math.min(r.load, d.rate * 1.4 * dt), m = s.press[r.at], n = m.kg + x; if (x > 0) { m.age = (m.age * m.kg + r.age * x) / n; m.ripe = (m.ripe * m.kg + r.ripe * x) / n; m.kg = n; r.load -= x; } if (r.load < .05) { r.load = 0; r.age = 0; r.st = RIDE[r.kind].job === "oil" || s.rides.some(q => RIDE[q.kind].job === "oil" && this.need(q) > 0 && q.next === "oil") ? "tied" : open && this.hour < this.stop - .3 ? "toload" : "tosleep"; } break; }
      case "tosleep": if (this.drive(r, STOP.stable, dt)) r.st = "tied"; break;
    }
  }
  /* tidy: how clean your own olives were when you picked them, .6 = nobody sorted them */ quality(ripe, age, tidy = this.s.tidy === undefined ? .6 : this.s.tidy) { return clamp(1.12 + .15 * (tidy - .6) - .24 * ripe - .3 * Math.max(0, age - .4) - .0032 * this.s.set.spray, .3, 1.1); }
  mult(q) { return (.45 + .65 * q) * (this.s.label ? 1.15 : 1); }
  /* ---- the places that sell: shelf, customers, price and share, the same four things everywhere ---- */
  shelf(o) { return o === "market" ? this.s.market : this.s.shelf[o]; }
  holds(o) { const s = this.s; return o === "market" ? 45 * s.market.stalls + (s.house.shop ? 40 : 0) : Math.ceil(SHELF[o] * this.times("sell")); }
  room(o) { return Math.max(0, this.holds(o) - this.shelf(o).stock); }
  isOpen(o) { return !this.s.off[o]; }
  setOpen(o, on) { const s = this.s; if (on) { delete s.off[o]; (s.met || (s.met = {}))[o] = 1; if (!(s.set[o] > 0)) this.setShare(o, 20); this.autoSell(o); for (const k in s.sent) s.sent[k] = 0; } else { s.off[o] = 1; if (s.rush === o) s.rush = ""; } }
  /* the reserve for special orders ("keep") comes first, the open places share the rest. Together 1 */
  shares() { const s = this.s, l = OUT.filter(o => !s.off[o]), n = l.reduce((a, o) => a + s.set[o], 0), k = clamp(s.set.keep / 100, 0, 1), r = { market: 0, super: 0, city: 0, health: 0, keep: k }; for (const o of l) r[o] = (n ? s.set[o] / n : 1 / l.length) * (1 - k); return r; }
  /* one share changes and the others make room, in the same proportion as before. The reserve only shrinks when there is no other room */
  setShare(o, v) {
    const s = this.s, old = this.shares(), l = OUT.filter(k => k !== o && !s.off[k]), sum = l.reduce((a, k) => a + old[k], 0); v = clamp(v, 0, 100); if (o === "keep") { s.set.keep = v; if (!v) s.keep = 0; } else { if (!l.length) v = 100 - s.set.keep; s.set.keep = Math.min(s.set.keep, 100 - v); s.set[o] = v; }
    const rest = 100 - s.set.keep - (o === "keep" ? 0 : v); if (rest > .01 || o !== "keep") for (const k of l) s.set[k] = sum > .001 ? old[k] / sum * rest : rest / l.length; /* what was sent before no longer counts, so that the new shares show at once */ for (const k in s.sent) s.sent[k] = 0;
  }
  price(o) { return this.s.set[PRICE[o]]; }
  setPrice(o, p) { const [a, b] = SLIDERS.price; this.s.set[PRICE[o]] = clamp(Math.round(p * 2) / 2, a, b); if (o === "market") this.s.done.price = 1; }
  /* what people there find normal for oil like yours. Haggling raises it for good */
  usual(o, q) { const m = this.shelf(o); if (q === undefined) q = m.stock >= 1 ? m.q : this.s.press[this.s.set.press].q; return BASE[o] * (1 + (this.s.deal[o] || 0)) * (o !== "market" && this.office() ? 1.08 : 1) * this.mult(q); }
  busy(o) { return this.s.story && this.s.story.on ? 1 : BUSY[(this.day * 5 + OUT.indexOf(o) * 3) % 7]; }
  /* the shops order more the more people have tasted your oil: a fifth more after 2,500 bottles, half as much again after 9,000. So a full hill still earns more every day */
  known() { return 1 + .25 * Math.log2(1 + this.s.st.sold / 3000); }
  /* how many bottles a day the customers there want at this price */
  demand(o, p = this.price(o)) { if (o === "health" && !this.s.label) return 0; return this.busy(o) * (o === "market" ? this.visitors() * this.odds(p) * 1.3 : SHOP[o] * this.known() * this.times("sell") * clamp(1 + 2.5 * (1 - p / this.usual(o)), 0, 1.6)); }
  /* the same on an ordinary day, and with what you might add: more stalls, more sellers */
  wanted(o, p, m = {}) {
    const s = this.s; if (o !== "market") return o === "health" && !s.label ? 0 : SHOP[o] * this.known() * this.times("sell") * clamp(1 + 2.5 * (1 - p / this.usual(o)), 0, 1.6);
    const n = Math.min(4, s.market.stalls + (m.stall || 0)), at = s.workers.filter(w => w.name !== "You" && (this.first(w) === "sell" || w.also === "sell")).length + (m.sell || 0), shop = s.house.shop || m.shop; return (36 * [1, 1.65, 2.15, 2.5][n - 1] + (shop ? 14 : 0)) * (shop ? 1 : Math.min(1, at / n)) * this.odds(p) * 1.3;
  }
  /* who would do this job best of all the people who look for work, for the least money. A drunkard only when nobody else is there */
  looks(job) { const v = c => c.skill[JOBS[job].skill] * 3 - c.wage * .45 - (FOLK[c.kind].fee || 0) * .1 - (c.kind === "drunk" ? 8 : 0); return this.s.seek.filter(c => !this.why(c)).sort((a, b) => (this.spot(a) ? 0 : 1) - (this.spot(b) ? 0 : 1) || (a.town || 0) - (b.town || 0) || v(b) - v(a))[0] || null; }
  /* who plants already, and who would go: somebody who picks or carries, from the bigger group, with the strongest back */
  planter() { return this.s.workers.find(w => w.name !== "You" && this.first(w) === "plant") || null; }
  sender() { const l = this.s.workers.filter(w => w.name !== "You" && !w.kid && /^(pick|carry)$/.test(this.first(w)) && !w.auto), n = j => l.filter(w => this.first(w) === j).length; return l.sort((a, b) => n(this.first(b)) - n(this.first(a)) || b.skill.back - a.skill.back)[0] || null; }
  /* sent to plant until every place on your terraces has a tree, then back to the old job */
  sendPlant(id) { const w = this.s.workers.find(w => w.id === id); if (!w || !this.places0()) return null; const old = this.first(w); this.setJob(id, "plant"); if (old !== "plant") w.back = old; return w; }
  /* somebody left the farm: the next one takes over the same job, so that nothing stops while you hit your trees */
  follow(w) { const j = this.first(w), c = JOBS[j].kid ? null : this.looks(j); if (!c || w.kid) return null; const n = this.hire(c.id, j); if (n) { if (w.auto) this.setAuto(n.id); this.offers(); this.on("follow", { w, n }); } return n; }
  /* the best prices for so many bottles a day: every place gets the price at which one more bottle brings the same everywhere.
     m also names places that are still closed ({ super: 1 }). most: as many as you could sell before more bottles bring less */
  best4(n, m = {}) {
    const [a, b, st] = SLIDERS.price, l = OUT.filter(o => this.isOpen(o) || m[o]).map(o => { const g = []; for (let p = a; p <= b; p += st) { const d = this.wanted(o, p, m); if (d > .3) g.push([p, d]); } return { o, g }; }).filter(q => q.g.length);
    const at = c => { const r = { p: {}, d: {}, all: 0, money: 0 }; for (const { o, g } of l) { let v = 0, x = null; for (const q of g) { const w = (q[0] - BOTTLE - c) * q[1]; if (w > v) { v = w; x = q; } } if (x) { r.p[o] = x[0]; r.d[o] = x[1]; r.all += x[1]; r.money += (x[0] - BOTTLE) * x[1]; } } return r; };
    const top = at(0); let r = top; if (n < top.all) { let lo = 0, hi = b; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2, q = at(c); if (q.all >= n) { lo = c; r = q; } else hi = c; } } const k = r.all > 0 ? Math.min(1, n / r.all) : 0; return { p: r.p, d: r.d, most: top.all, sold: r.all * k, money: r.money * k };
  }
  /* as long as you leave it to your people (set.auto), prices and shares follow what the farm makes, half a euro an hour at most */
  autoSell(at) {
    const s = this.s, set = s.set; if (!set.auto || s.story && s.story.on) return; const o = this.sums(2), day = clamp((this.hour - 8) / 11, .1, 1), made = Math.max(o.litres / o.n, s.books.length < 2 ? this.page.litres / day : 0, this.page.litres), lie = OUT.reduce((a, k) => a + (s.off[k] ? 0 : this.shelf(k).stock), 0) + Object.values(s.press).reduce((a, m) => a + m.oil, 0) - s.keep;
    const n = Math.max(6, made * (1 - set.keep / 100) + Math.max(0, lie - made) / 2), q = this.best4(n); if (!Object.keys(q.d).length) return;
    for (const k of OUT) { if (s.off[k]) continue; if (q.p[k]) { const p = this.price(k); set[PRICE[k]] = k === at || Math.abs(q.p[k] - p) < .5 ? q.p[k] : p + Math.sign(q.p[k] - p) * .5; } set[k] = q.d[k] ? q.d[k] / OUT.reduce((a, j) => a + (q.d[j] || 0), 0) * (100 - set.keep) : 0; }
  }
  /* somebody has to stand behind the stall, the shops sell by themselves */
  manned(o) { return o !== "market" || !!this.s.house.shop || this.s.workers.some(w => this.first(w) === "sell" || w.also === "sell" || w.job === "sell"); }
  /* a shelf should hold what is wanted in a day. Without a seller the stall gets nothing */
  aim(o) { return Math.min(this.holds(o), this.manned(o) ? Math.max(this.demand(o) >= 1 ? 6 : 0, Math.ceil(this.demand(o))) : 0); }
  onway(o, not) { return this.s.rides.reduce((a, r) => a + (r !== not && r.by > 0 && r.task === "oil" && r.to === o && (r.st === "out" || r.st === "sell") ? r.st === "sell" && r.quota !== undefined ? r.quota : r.ob || 0 : 0), 0) + (this.s.bots || []).reduce((a, b) => a + (b.kind === "ship" && b !== not && b.to === o && /^(toshop|give)$/.test(b.st) ? b.ob : 0), 0); }
  lack(o, not) { const s = this.s; if (s.off[o]) return 0; if (s.rush === o) return this.room(o); return s.set[o] > 0 ? Math.max(0, Math.min(this.room(o), this.aim(o) - this.shelf(o).stock - this.onway(o, not))) : 0; }
  lacks(not) { return OUT.reduce((a, o) => a + this.lack(o, not), 0); }
  /* where the next bottles go: the place that is behind on its share, and the emptier its shelf the sooner. A place with enough is left out, its part goes to the others */
  outlet(not) {
    const s = this.s; if (s.rush && !s.off[s.rush] && this.room(s.rush) >= 1) return s.rush; const l = OUT.filter(o => !s.off[o] && s.set[o] > 0), sum = l.reduce((a, o) => a + s.set[o], 0), all = l.reduce((a, o) => a + s.sent[o], 0) + 1; let best = null, bv = -1e9;
    for (const o of l) { const aim = this.aim(o), n = this.lack(o, not); if (n < Math.max(4, aim * .4)) continue; const v = s.set[o] / sum - s.sent[o] / all + .35 * n / aim; if (v > bv) { bv = v; best = o; } } return best;
  }
  /* bottles onto a shelf, from a vehicle, a crate or a driver */
  put(o, r, n) { const m = this.shelf(o), x = this.takeB(r, Math.min(n, this.room(o))); if (x > 0) { m.q = (m.q * m.stock + (r.q || .8) * x) / (m.stock + x); m.stock += x; this.s.sent[o] += x; } return x; }
  /* somebody buys: the money comes when the bottle leaves the shelf */
  sale(o, x, p) { const s = this.s, b = this.page.by || (this.page.by = {}); this.shelf(o).stock -= x; b[o] = (b[o] || 0) + x; this.earn(o, x * p); this.pay("bottles", x * BOTTLE); this.page.sold += x; s.st.sold += x; }
  missed(o, x) { const m = this.page.miss || (this.page.miss = {}); m[o] = (m[o] || 0) + x; }
  trade(dt) {
    const s = this.s, h = this.hour; if (h <= 8.5 || h >= 19) return; for (const o in SHOP) { if (s.off[o]) continue; s.come[o] = (s.come[o] || 0) + this.demand(o) * dt / (DAY * 10.5 / 24); while (s.come[o] >= 1) { s.come[o]--; if (this.shelf(o).stock >= 1) this.sale(o, 1, this.price(o)); else this.missed(o, 1); } }
  }
  oil(r, dt) {
    r.ob = r.ob || 0; const s = this.s, d = RIDE[r.kind], open = this.hour >= 7.5 && this.hour < 18.5;
    switch (r.st) {
      case "fetch": r.at = r.at && this.free4(r.at) > 5 && !(s.order && s.order.send) ? r.at : this.fullest().at; if (this.drive(r, STOP[PRESS[r.at].stop], dt)) r.st = "load"; break;
      case "load": {
        const m = s.press[r.at], w = this.orderFor(r), there = w ? m.oil : this.free4(r.at), all = this.lacks(r), full = w ? w.n : Math.min(d.oil, Math.max(all, r.ob)), x = Math.min(there, Math.max(0, Math.min(full, r.ob + this.roomB(r)) - r.ob), d.rate * dt);
        if (x > 0) { r.q = (r.q * r.ob + m.q * x) / (r.ob + x); r.ob += x; m.oil -= x; if (w) s.keep = Math.max(0, s.keep - x); r.why = ""; }
        if (w) { r.why = ""; if (r.ob >= w.n - .01) { r.to = "order"; r.st = "out"; } break; }
        if (x > 0 && there - x >= .1 && r.ob < full - .01) break;
        const o = this.outlet(r); if (!o || r.ob < 1 || r.ob < 4 && !s.rush) { r.why = ""; r.st = "tied"; break; } if (!open) { r.st = "tied"; r.why = ""; break; } r.to = o; r.why = ""; r.st = "out"; break;
      }
      case "out": if (r.to === "order") {
        const o = s.order; if (!o || o.done) { r.to = this.outlet(r) || ""; if (!r.to) r.st = "back"; break; }
        if (this.drive(r, along(o.x, o.z), dt)) { const had = r.ob, x = this.bring([r]); r.today += had - r.ob; r.trips++; this.on("brought", { r, o, x, n: had - r.ob }); r.to = r.ob >= 1 ? this.outlet(r) || "" : ""; if (!r.to) r.st = "back"; } break;
      } if (s.off[r.to]) { r.to = this.outlet(r) || ""; if (!r.to) r.st = "back"; break; } if (this.drive(r, STOP[r.to] - (r.to === "market" ? 1 : 0), dt)) { r.st = "sell"; r.quota = undefined; r.trips++; } break;
      case "sell": {
        /* everything on board when this is the only place that needs some, otherwise what is missing here, and the rest goes on to the next */
        if (r.quota === undefined) { const n = this.lack(r.to, r); r.quota = Math.min(r.ob, this.room(r.to), this.lacks(r) - n >= 4 ? n : r.ob); r.drop = r.quota; }
        const x = this.put(r.to, r, Math.min(r.quota, d.rate * dt)); r.quota -= x; r.today += x;
        if (r.quota < .01 || x <= 0) { if (s.rush === r.to) s.rush = ""; const n = r.drop - r.quota; if (n >= 1) this.on("stocked", { r, o: r.to, n }); delete r.quota; delete r.drop; const o = r.ob >= 1 && open ? this.outlet(r) : null; if (o && o !== r.to) { r.to = o; r.st = "out"; } else r.st = "back"; } break;
      }
      case "back": { const at = this.fullest(); r.to = ""; r.at = at.oil > 1 ? at.at : s.set.press; if (this.drive(r, STOP[PRESS[r.at].stop], dt)) r.st = "tied"; break; }
    }
  }

  /* ---- the square: people come, look at the price, and buy or go home ---- */
  odds(p, n = 0) { const w = this.selling(n), c = w ? w.skill.charm : 3; return clamp(1.2 + c * .03 + (this.boost("sell") - 1) * .5 - p / this.mult(this.s.market.q) * .075, 0, .97); }
  visitors() { const s = this.s; return 36 * [1, 1.65, 2.15, 2.5][s.market.stalls - 1] + (s.house.shop ? 14 : 0); }
  square(dt) {
    const s = this.s, h = this.hour, open = h > 8.5 && h < 19; if (open && !s.off.market && Math.random() < this.visitors() * this.busy("market") * dt / (DAY * 10.5 / 24) && s.folk.length < 22) {
      const a = Math.random() * 6.28, n = Math.floor(Math.random() * s.market.stalls); if (n !== this.shut && (this.selling(n) || s.house.shop)) s.folk.push({ id: ++s.uid, x: VIL[0] + 74 + Math.cos(a) * 19, z: VIL[1] + 4 + Math.abs(Math.sin(a)) * 6, hx: VIL[0] + 74 + Math.cos(a) * 19, hz: VIL[1] + 4 + Math.abs(Math.sin(a)) * 6, n, st: "come", look: Math.floor(Math.random() * 6), t: 0, a: 0, path: [], to: -1, k: -1 });
    }
    /* everybody comes and goes along the open side of the square, in front of the stalls: behind them stand houses, tables and the fountain */
    for (const c of s.folk) {
      if (c.id === this.talking) continue; 
      const q = s.folk.filter(o => o !== c && o.n === c.n && (o.st === "buy" || o.st === "line") && o.id < c.id).length, tx = VIL[0] + 69.5 + c.n * 4.4, tz = VIL[1] + 1.5 + q * 1.1;
      if (c.st === "stroll") { if (this.move(c, 3.4, dt)) c.gone = 1; continue; }
      if (c.st === "come" || c.st === "line") { c.path = [[tx, tz]]; if (this.move(c, 3, dt)) { c.st = q ? "line" : "buy"; c.a = Math.PI; if (!q && !c.t) c.t = 1.1; } }
      else if (c.st === "buy") { if ((c.t -= dt) <= 0) { const m = s.market, want = Math.random() < .3 ? 2 : 1; c.st = "leave"; if (m.stock < 1) { c.say = "sold out"; this.missed("market", want); } else if (Math.random() < this.odds(s.set.price, c.n) + (c.called ? .25 : 0)) { const x = Math.min(want, m.stock); c.has = x; this.sale("market", x, s.set.price); c.say = "+€" + (x * s.set.price).toFixed(0); this.on("buy", c); } else { c.say = "too dear"; s.st.refused++; this.on("dear", c); } } }
      else { c.path = [[c.hx, c.hz]]; if (this.move(c, 3, dt)) c.gone = 1; }
    }
    s.folk = s.folk.filter(c => !c.gone && !(h > 21));
  }
  /* the machines at a press: s.press[k].up of them are bought */
  mach(k, w) { let x = 1; for (let i = 0; i < (this.s.press[k].up || 0); i++) x *= MACH[i][w]; return x; }
  buyMach(k) { const m = this.s.press[k], d = MACH[m.up || 0]; if (k === "coop" || !d || !this.can(d.price)) return null; this.pay("invest", d.price, "Press: " + d.name); m.up = (m.up || 0) + 1; return d; }
  miller() { return this.s.workers.find(w => w.job === "press" && w.st === "work"); }
  pressRate(k) { if (k !== "own") return PRESS[k].cap * this.mach(k, "x") * (k === "miller" && !this.s.ownPress && this.miller() ? 1.5 : 1); const ws = this.s.ownPress ? this.s.workers.filter(w => w.job === "press" && w.st === "work") : []; if (!ws.length) return 0; return PRESS.own.cap * this.mach(k, "x") * ws.reduce((a, w, i) => a + this.speed(w) * (i ? .45 : 1), 0); }
  press(dt) {
    const s = this.s; for (const k in s.press) {
      const m = s.press[k], d = PRESS[k], rate = this.pressRate(k); m.on = false; if (this.hour < 7 || this.hour > 22 || m.kg <= 0 || !rate) continue; m.on = true;
      const x = Math.min(m.kg, rate * dt / (DAY * (k === "own" ? 11 : 15) / 24)), all = x * (.145 + .07 * m.ripe) * this.mach(k, "oil"), l = all * (1 - this.cut(k)), q = d.blend || this.quality(m.ripe, m.age), n = m.oil + l;
      m.kg -= x; m.q = (m.q * m.oil + q * l) / n; m.oil = n; this.save4(l); if (d.power) this.pay("power", x * d.power); this.page.cut = (this.page.cut || 0) + all - l; s.st.litres += l; this.page.litres += l;
    }
  }
  /* a part of the new oil is put aside for special orders. It stays at the press until somebody brings it */
  save4(l) { const s = this.s; if (!(s.story && s.story.on)) s.keep = Math.min(KEEP, s.keep + l * this.shares().keep); }
  buyPress() { if (this.s.ownPress || !this.can(PRESS.own.price)) return false; this.pay("invest", PRESS.own.price, PRESS.own.name); this.s.ownPress = 1; /* the better machines you paid for at the mill come along */ this.s.press.own.up = Math.max(this.s.press.own.up || 0, this.s.press.miller.up || 0); /* until somebody runs it the olives go where they went before */ if (this.s.workers.some(w => this.first(w) === "press")) this.s.set.press = "own"; else this.s.newPress = 1; for (const w of this.s.workers) if (w.job === "press" && w.st !== "home" && w.st !== "boss") { w.car = 0; if (w.hop) this.pour(w); w.path = []; w.lane = "road"; w.st = "start"; } return true; }
  /* why your own press stands still, or what it is doing: it needs a person (Samuel, 26 December: "I don't see why not") */
  pressNews() {
    const s = this.s, kg = Math.round(s.press.own.kg), l = s.workers.filter(w => this.first(w) === "press"), wait = kg > 0 ? ` ${kg} kg of olives are waiting.` : "", away = s.set.press !== "own";
    if (!l.length) return `Nothing is pressed here: the press needs a person.${wait} Send one of your people, or hire somebody outside the tavern.${away ? ` Until then your olives go to ${s.set.press === "coop" ? "the cooperative" : "the mill"}.` : ""}`;
    if (away && !kg) return `The press is ready, but your olives go to ${s.set.press === "coop" ? "the cooperative" : "the mill"}. Choose "Send all olives here".`;
    if (this.hour < 7 || this.hour > 22) return `The press rests until 7 in the morning.${wait}`;
    if (!l.some(w => w.st === "work")) return `${l[0].name} runs this press and is not here yet.${wait}`;
    return kg > 0 ? `Pressing. ${kg} kg of olives to go.` : "The press is ready and waits for olives.";
  }
  usePress(k) { if (k === "own" && !this.s.ownPress) return false; delete this.s.newPress; this.s.set.press = k; return true; }
  /* ---- buying land, trees and houses ---- */
  /* wild broom, giesta, grows on every place that nobody has worked; it has to be cut down before a tree can go there */
  bare(i) { return !!(this.s.clear && this.s.clear[i]); }
  clear(i) { if (this.s.trees[i] || !this.s.terr.includes(rowOf(i))) return false; (this.s.clear || (this.s.clear = {}))[i] = 1; return true; }
  plant(i) { const k = rowOf(i); if (this.s.trees[i] || !this.s.terr.includes(k) || !this.bare(i) || !this.can(SAPLING)) return false; this.pay("invest", SAPLING, "Young trees"); this.s.trees[i] = { i, age: .02, kg: 0, r: 0, net: 0, first: 1 }; return true; }
  fell(i) { const t = this.s.trees[i]; if (!t) return false; if (t.net > .3) this.leave(i, t.net); delete this.s.trees[i]; (this.s.clear || (this.s.clear = {}))[i] = 1; for (const w of this.s.workers) if (w.tree === i) { w.tree = -1; if (w.st !== "nap") w.st = "seek"; } return true; }
  buyTerrace(k) { if (this.s.terr.includes(k) || !this.can(TERRACE[k])) return false; this.pay("invest", TERRACE[k], "Terrace " + (k + 1)); this.s.terr.push(k); return true; }
  buyHouse(h) { if (this.s.house[h] || !this.can(HOUSES[h].price)) return false; this.pay("invest", HOUSES[h].price, HOUSES[h].name); this.s.house[h] = 1; return true; }
  /* the camera drone: the view from above, late in the game. It is flown with the smartphone */
  buySky() { if (this.s.sky || !this.s.phone || !this.can(SKY)) return false; this.pay("invest", SKY, "Camera drone"); this.s.sky = 1; return true; }
  buyPhone() { if (this.s.phone || !this.can(PHONE)) return false; this.pay("invest", PHONE, "Smartphone"); this.s.phone = 1; return true; }
  extra(k) { const c = k === "stall" ? STALL * this.s.market.stalls : k === "stable" ? 320 : 550; if (!this.can(c) || (k === "stall" && this.s.market.stalls >= 4) || (k !== "stall" && this.s[k] >= 6)) return false; this.pay("invest", c); if (k === "stall") this.s.market.stalls++; else this.s[k] += 2; return true; }

  /* how much riper a tree gets in a day, and what that is made of */
  ripening() { return this.times("ripe") * (this.owns("sensors") ? 1.125 : 1) * SEASONS[this.season][1] * this.s.soil * (1 + .008 * this.s.set.spray) / CYCLE; }
  daysLeft(t) { const w = Math.max(0, this.s.set.ripe / 100 - t.r) / this.ripening(); return t.age < .35 ? (.35 - t.age) * GROWN / (.5 + .5 * this.s.soil) + w : w; }
  acid(q) { return .15 + Math.pow(Math.max(0, 1.05 - q), 1.3) * 4; }
  grade(q) { const a = this.acid(q); return a <= .8 ? "extra virgin" : a <= 2 ? "virgin" : "lamp oil"; }

  /* ---- what you do yourself ---- */
  /* you take the reins or the wheel; whoever was driving looks for something else */
  /* somebody drives it. A driver who is still on his way to it has not got it yet: whoever stands beside it comes first */
  gone(r) { if (!(r.by > 0)) return false; const w = this.s.workers.find(w => w.id === r.by); return !w || w.st !== "toride"; }
  /* you load or empty it: for a while (see kept) nobody drives off with it */
  claim(r) { const w = r.by > 0 && this.s.workers.find(w => w.id === r.by); if (w) { w.ride = 0; w.st = "free"; } if (!(r.by < 0)) r.by = 0; r.mine = 1; r.left = this.s.t; }
  takeRide(id) { const s = this.s, r = s.rides.find(r => r.id === id); if (!r) return null; const w = s.workers.find(w => w.ride === id); if (w) { if (w.st === "drive") w.s = r.s; w.ride = 0; w.st = "free"; } Object.assign(r, { by: -7, mine: 1, out: 0, st: "tied", speed: 0, stuck: 0, why: "" }); return r; }
  parkRide(r) { r.by = 0; r.left = this.s.t; r.speed = 0; if (r.free) r.s = along(r.free.x, r.free.z); }
  /* the others may use it again */
  shareRide(r) { if (r.by === -7) return false; r.mine = 0; r.lock = 0; r.st = "tied"; r.at = ""; if (r.free) r.s = along(r.free.x, r.free.z); return true; }
  /* olives and bottles share the room on board */
  capB(r) { return RIDE[r.kind].oil; }
  bottles(r) { return r.ob || 0; }
  roomB(r) { return Math.max(0, this.capB(r) * (1 - r.load / RIDE[r.kind].cap) - (r.ob || 0)); }
  kgFree(r) { return Math.max(0, RIDE[r.kind].cap * (1 - (r.ob || 0) / this.capB(r)) - r.load); }
  putB(r, n, q) { const h = r.ob || 0, x = Math.min(n, this.roomB(r)); if (x <= 0) return 0; r.q = ((r.q || q) * h + q * x) / (h + x); r.ob = h + x; return x; }
  takeB(r, n) { const x = Math.min(n, r.ob || 0); r.ob = (r.ob || 0) - x; if (r.ob < .01) r.ob = 0; return x; }
  /* olives go from one place to another, x kg at a time */
  shift(r, to, x) { const s = this.s; if (r === "pile") { x = Math.min(x, s.pile, this.kgFree(to)); if (x <= 0) return 0; to.ripe = (to.ripe * to.load + (s.pileRipe || .8) * x) / (to.load + x); to.load += x; s.pile -= x; return x; } x = Math.min(x, r.load, to === "pile" ? 1e9 : this.kgFree(to)); if (x <= 0) return 0; if (to === "pile") { r.out = 1; const k = s.st.kg, p = this.page.kg; this.toPile(x, r.ripe); s.st.kg = k; this.page.kg = p; } else { to.ripe = (to.ripe * to.load + r.ripe * x) / (to.load + x); to.load += x; } r.load -= x; if (r.load < .05) r.load = 0; return x; }
  deliver(k, l, most = 1e9) { const m = this.s.press[k], x = Math.min(most, l.load === undefined ? l.kg : l.load), n = m.kg + x; if (x <= 0) return 0; this.own("drive", x); m.age = (m.age * m.kg + (l.age || 0) * x) / n; m.ripe = (m.ripe * m.kg + (l.ripe || l.r || .8) * x) / n; m.kg = n; if (l.load === undefined) { l.kg -= x; if (!l.old) { this.s.st.kg += x; this.page.kg += x; } } else { l.load -= x; if (l.load < .05) l.load = l.age = 0; } if (!(l.load || l.kg)) this.s.st.trips++; this.s.mine.press = 1; return x; }
  fetchOil(k, r) { const m = this.s.press[k], x = this.putB(r, m.oil, m.q); m.oil -= x; return x; }
  /* a crate of twelve bottles that you carry yourself. It counts as a very small vehicle: ob = bottles, q = how good */
  crateUp(from) { const s = this.s, m = from.oil === undefined ? from : null; let n, q; if (m) { n = Math.min(12, Math.floor((m.ob || 0) + .01)); q = m.q; if (n < 1) return 0; this.takeB(m, n); } else { n = Math.min(12, Math.floor(from.oil + .01)); q = from.q; if (n < 1) return 0; from.oil = Math.max(0, from.oil - n); } s.box = { ob: n, q }; return n; }
  crateIn(r) { const b = this.s.box; if (!b) return 0; const x = this.putB(r, b.ob, b.q); b.ob -= x; this.crateGone(); return x; }
  crateBack(k) { const b = this.s.box, m = this.s.press[k]; if (!b) return; m.q = (m.q * m.oil + b.q * b.ob) / (m.oil + b.ob || 1); m.oil += b.ob; this.s.box = null; }
  crateDown(x, z) { const b = this.s.box; if (!b) return; this.s.boxes.push({ id: ++this.s.uid, ...this.freeSpot(x, z, [.36, .28]), ob: b.ob, q: b.q }); this.s.box = null; }
  crateGone() { if (this.s.box && this.s.box.ob < .5) this.s.box = null; }
  toStall(r) { const x = this.put("market", r, 1e9); if (x > 0) this.s.mine.stall = 1; return x; }
/* you bring bottles to a shop yourself: that opens it, and they stand on the shelf until somebody buys them */
  toShop(o, r) { const x = this.put(o, r, 1e9); if (x > 0) { this.own("sell", x); this.s.mine[o] = 1; if (this.s.off[o]) this.setOpen(o, 1); } return x; }
  /* asking for a better deal: once a day with everybody. k is who, big how much you dare */
  haggle(k, big) {
    const s = this.s, max = { miller: .07, coop: .1, super: .15, city: .2 }[k], have = s.deal[k] || 0, step = max / (big ? 2 : 5); if (s.asked[k] === this.day) return "again"; s.asked[k] = this.day; if (have >= max - .001) return "max";
    const p = clamp((big ? .28 : .62) + Math.min(.25, s.st.trips * .01 + s.st.sold * .0006) + .04 * (this.me ? this.me.skill.charm - 3 : 0) - have / max * .3, .08, .92); if (Math.random() < p) { s.deal[k] = Math.min(max, have + step); return "yes"; } if (big && Math.random() < .5) { s.deal[k] = Math.max(-max * .3, have - step * .4); return "worse"; } return "no";
  }
  get me() { return this.s.workers.find(w => w.name === "You"); }
  /* once a day somebody needs oil quickly and pays well for it, if it is there in time. s.fame grows with every delivery */
  orders() {
    const s = this.s, o = s.order; if (s.story && s.story.on) return; if (o) { if (o.done ? s.t > o.done + 14 : s.t > o.end) { s.order = null; if (!o.done && !o.got) this.on("late", o); } return; } const h = this.hour; if (h < 7.5 || h > 14 || s.orderDay === this.day || !s.mine.pressed && !s.mine.sold && this.day < 1) return;
    const have = s.market.stock * .5 + Object.values(s.press).reduce((a, m) => a + m.oil, 0) + s.rides.reduce((a, r) => a + this.bottles(r), 0); if (have < 4 && s.keep < 4) return; s.orderDay = this.day; let i = Math.floor(Math.random() * ORDERS.length); if (i === s.lastOrder) i = (i + 1) % ORDERS.length; s.lastOrder = i; const q = ORDERS[i], p = this.sums(3), n = Math.round(clamp(Math.max(have, p.litres / p.n) * (.35 + Math.random() * .4), 4, 12 + 4 * (s.fame || 0)));
    s.order = { id: ++s.uid, i, name: q[0], x: q[2], z: q[3], n: Math.min(48, n), price: Math.round(9.3 * this.mult(.8) * (1.3 + Math.random() * .25 + Math.min(.3, (s.fame || 0) * .02)) * 2) / 2, from: s.t, end: s.t + DAY * (7 + Math.random() * 3) / 24, done: 0, send: s.set.always ? 1 : 0 }; this.on("order", s.order);
  }
  /* what the order still brings now: a fifth more if you are there in the first half of the time */
  tip(o) { return this.s.t < (o.from + o.end) / 2 ? 1.2 : 1; }
  bring(l) { const s = this.s, o = s.order; if (!o || o.done) return 0; let left = o.n, q = 0; for (const r of l) { const x = this.takeB(r, left); q += (r.q || .8) * x; left -= x; } const x = o.n - left; if (x < .5) return 0; o.got = 1; if (l.some(r => r.by === undefined || r.by <= 0)) s.keep = Math.max(0, s.keep - x); const b = this.page.by || (this.page.by = {}); b.orders = (b.orders || 0) + x; const e = x * o.price * this.tip(o) * (q / x < .5 ? .7 : 1); this.earn("orders", e); this.pay("bottles", x * BOTTLE); this.page.sold += x; s.st.sold += x; if (left < 1) { o.done = s.t; s.fame = (s.fame || 0) + 1; } else o.n = left; return e; }

  /* ---- one step ---- */
  step(dt) { while (dt > 0) { const d = Math.min(.1, dt); this.tick(d); dt -= d; } }
  tick(dt) {
    if (this.s.click) return clickTick(this, dt); /* the clicker (clicker.js); what follows is the older farm with its people and errands, which still helps to read old farms */
    const s = this.s, d0 = this.day; s.t += dt; /* as long as João is a boy, the afternoon waits for him */ if (s.story && s.story.on && this.hour >= 15) s.t -= dt; const part = dt / DAY, full = this.full, grow = this.ripening() * CYCLE;
    for (const i in s.trees) { const t = s.trees[i]; if (t.age < 1) t.age = Math.min(1, t.age + part / GROWN * (.5 + .5 * s.soil)); if (t.age < .35 || t.by) continue; if (t.r < 1) { const d = Math.min(1 - t.r, part / CYCLE * grow * (t.care ? CARE : 1)); t.r += d; t.kg += full * d * t.age; } if (t.first && t.r >= .6) delete t.first; }
    s.soil = clamp(s.soil + (.35 - s.set.spray / 100) * .035 * part, .25, 1.25); s.pileAge += s.pile > 0 ? part : -s.pileAge; for (const k in s.press) { const m = s.press[k]; m.age += m.kg > 0 ? part : -m.age; }
    for (const w of s.workers) { this.person(w, dt); /* how much of the working day somebody only stands around */ if (this.working) { if (w.slackDay !== d0) { w.slack = w.lazy || 0; w.lazy = 0; w.slackDay = d0; } if (this.waits(w)) w.lazy += dt / DAY * 24 / s.set.hours; } } if (s.bots) for (const b of s.bots) this.bot(b, dt); for (const r of s.rides) if (!r.by) { r.speed = 0; r.why = this.kept(r) ? r.lock ? "only for you" : "waits for you" : r.load > 1 || this.need(r) > 0 ? "waits for a driver" : ""; } this.press(dt); this.square(dt); this.trade(dt); if (s.keep > 0) { const p = s.press; s.keep = Math.min(s.keep, p.miller.oil + p.coop.oil + p.own.oil); }
    this.orders(); if (Math.floor(s.t / 2) !== Math.floor((s.t - dt) / 2)) { this.unclaim(); this.arrive(); if (s.newPress && s.workers.some(w => this.first(w) === "press")) { this.usePress("own"); this.on("ownpress"); } } if (Math.floor(s.t / DAY * 24) !== Math.floor((s.t - dt) / DAY * 24)) { this.autoSell(); if (!(this.s.story && this.s.story.on)) this.offers(); /* whoever you hired leaves a free chair, and an hour later somebody else sits there */ } if (this.day !== d0) this.night();
  }
  /* the boss calls people over: somebody strolls across the square, and comes to the stall when asked */
  stroll() { const s = this.s, l = Math.random() < .5 ? 1 : -1, z = VIL[1] + 4.5 + Math.random() * 4.5, X = VIL[0] + 74, c = { id: ++s.uid, x: X - l * 17, z, hx: X + l * 17, hz: z + Math.random() * 3, n: Math.floor(Math.random() * s.market.stalls), st: "stroll", t: 0, a: 0, path: [[X + l * 17, z]], to: -1, k: -1 }; s.folk.push(c); return c; }
  call(id) { const c = this.s.folk.find(c => c.id === id); if (!c || c.st !== "stroll") return false; c.st = "come"; c.called = 1; return true; }
  /* olives the boss knocked down stand in buckets under the tree */
  leave(i, kg, at) { this.own("pick", kg); const q = slot(i), t = this.s.trees[i]; if (t && kg > 5) t.care = 1; for (let n = 0; kg > .3; n++) { const x = Math.min(20, kg); this.s.buckets.push({ id: ++this.s.uid, ...(at && at[n] ? { x: at[n][0], z: at[n][1] } : this.freeSpot(q.x + 1.5, q.z + .9)), k: q.k, kg: x, r: t ? t.r || .8 : .8, by: 0 }); kg -= x; } }
  /* at midnight the day is settled */
  night() {
    const s = this.s; for (const c of this.dailyCosts()) this.pay(c.k, c.x); if (s.money < 0) this.pay("interest", -s.money * .02);
    s.clean = s.set.spray === 0 ? s.clean + 1 : 0; const l = s.clean >= 6; if (l !== s.label) { s.label = l; this.on("label", l); }
    const was = [...s.workers]; for (const w of was) { w.day++; const k = JOBS[w.job].skill; w.skill[k] = Math.min(5, w.skill[k] + (FOLK[w.kind].learn || .04)); const l = FOLK[w.kind].stay; if (l && w.day >= l) { this.fire(w.id, 1); this.on("bye", w); continue; } if (w.kind === "drunk" && this.drinks(w) || w.kind === "young" && this.grows(w)) continue; const h = s.set.hours, m = this.mood(w); this.feel(w, clamp(.7 - m, -.05, .05) - (h > 9 && w.kind !== "family" ? (h - 9) * .035 : 0)); if (this.mood(w) < .16 && w.kind !== "family" && Math.random() < .7) { this.fire(w.id, 1); this.on("quit", w); } }
    for (const w of was) if (!s.workers.includes(w)) this.follow(w);
    for (const k of [...s.kids]) if (++k.day >= KID.born + KID.days) this.growUp(k); for (const r of s.rides) r.today = 0; for (const b of s.bots || []) b.today = 0; this.turnover(); for (const o in s.sent) s.sent[o] *= .6; const p = this.page; this.on("day", p); this.book();
  }
  /* what to do next, in the order a new farmer needs it */
  goal() {
    if (this.s.click && !(this.s.story && this.s.story.on)) return clickGoal(this);
    if (this.s.story && this.s.story.on) return this.tale ? this.tale() : null;
    const s = this.s, n = Object.keys(s.trees).length, has = j => s.workers.some(w => w.name !== "You" && this.first(w) === j), g = [
      ["beat", "Walk to a ripe tree and hit it until it is empty", s.mine.beat], ["hire", "Talk to somebody outside the tavern and hire them to pick", has("pick")], ["shaker", s.money >= SHAKERS[0].price ? "Buy the cheap shaker in the tool shop. You hit twice as fast with it" : `Save €${SHAKERS[0].price} for the cheap shaker in the tool shop`, s.combs > 0], ["plant", this.sender() ? "Fill your terrace with trees. Plant them yourself, or send somebody from the notebook" : "Plant young trees on the free places of your terrace", n >= 12],
      ["super", "Ask in the supermarket by the river if they sell your oil", !s.off.super || s.sent.super > 0], ["terr", "Buy your second terrace from the mayor on the square", s.terr.length >= 2], ["carry", "Hire a carrier, so that your pickers stay at the trees", /* with four pickers who carry their own buckets nobody needs one yet, and the notebook says so too */ has("carry") || s.workers.filter(w => w.name !== "You" && this.first(w) === "pick").length >= 4], ["mach", "Buy a steel crusher for the press, inside Senhor Albano's mill", s.press.miller.up > 0 || !!s.ownPress],
      ["city", "Ask in the specialty shop in the city if they sell your oil", (s.done.city = s.done.city || !s.off.city)], ["forty", "Let 32 trees grow", n >= 32], ["drive", "Hire a second driver", s.workers.filter(w => this.first(w) === "drive").length >= 2], ["press", "Build your own press at the quinta", !!s.ownPress], ["health", "Talk to the pharmacist in the city, who makes creams and capsules of oil", !!s.lab], ["all", "Let 64 trees grow", n >= 64], ["tractor", "Buy a tractor in the garage", s.rides.some(r => r.kind === "tractor" || r.kind === "truck")],
      ["day", s.story ? "Sell more than 200 bottles in one day, more than Cuervo Negro" : "Sell more than 200 bottles in one day", s.books.some(p => p.sold > 200)], ["whole", "Fill the whole hill: 120 trees", n >= 120], ["top", "Sell more than 500 bottles in one day", s.books.some(p => p.sold > 500)],
      ["blast", "Buy the air blaster in the robot shop in the city", this.tech("blast")], ["root", "Buy the root shaker and shake a whole tree at once", this.tech("root")], ["world", "Ship your oil to the whole world", this.tech("world")], ["max", "Sell more than 2,000 bottles in one day", s.books.some(p => p.sold > 2000)]
    ]; const o = g.find(q => !q[2] && !s.done[q[0]]); for (const q of g) if (q[2]) s.done[q[0]] = 1; return o ? { id: o[0], text: o[1], n: g.indexOf(o) + 1, of: g.length } : null;
  }
  save() { return JSON.stringify(this.s); }


  load(txt) { const o = JSON.parse(txt); if (!o || o.v !== 2 || !isFinite(o.money)) throw new Error("not a save"); const f = this.s;
    if (!o.wide) { /* terraces used to have eight places, now there are four more on the west side */ const to = i => Math.floor(i / 8) * 12 + i % 8 + 4, t = {}; for (const i in o.trees) { const n = to(+i); t[n] = Object.assign(o.trees[i], { i: n }); } o.trees = t; for (const w of o.workers) if (w.tree >= 0 && w.tree !== undefined) w.tree = to(w.tree); o.wide = 1; }
    if (!o.high) { /* the village moved up the hill, and a day got longer: everybody starts again from home */ o.t *= 640 / 480; for (const k in o.morale) o.morale[k].t *= 640 / 480; for (const w of o.workers) { if (w.load > .1) o.pile += w.load; Object.assign(w, { st: "home", load: 0, k: -1, tree: -1, path: [], ride: 0, lane: "road", s: w.home === "quinta" ? STOP.load : STOP.market + 3 }); this.place(w); } for (const t of Object.values(o.trees)) { t.by = 0; o.pile += t.net || 0; t.net = 0; } for (const b of o.buckets) o.pile += b.kg; o.buckets = []; o.folk = []; for (const r of o.rides) { const oil = RIDE[r.kind].job === "oil"; Object.assign(r, { st: "tied", by: 0, s: oil ? STOP.mill : STOP.stable }); } o.high = 1; }
    if (!o.mix) { /* the Ape and the van used to carry bottles only */ for (const r of o.rides || []) { r.task = RIDE[r.kind].job; if (r.task === "oil") { r.ob = r.load; r.load = 0; } } o.mix = 1; }
    if (!o.soft) { if (o.set && o.set.ripe === 80) o.set.ripe = 60; o.soft = 1; }
    if (!o.sales && o.set) { /* since 24 December 2026 every shop has a shelf, a price and a share in per cent. What was 0 is closed now */
      const n = OUT.reduce((a, k) => a + (o.set[k] || 0), 0); o.off = {}; for (const k of OUT) { if (!o.set[k]) o.off[k] = 1; o.set[k] = o.set[k] ? o.set[k] / n * 90 : 0; } o.set.keep = 10; if (!n) { o.off = { super: 1, city: 1 }; o.set.market = 90; } if (o.set.price) o.set.price = clamp(Math.round(o.set.price * 2) / 2, 2, 20); for (const r of o.rides || []) if (r.task === "oil" && r.st === "sell") { r.st = "out"; }
    }
    if (o.set) { if (o.set.truck === undefined) o.set.truck = 30; if (o.set.jeep === undefined) o.set.jeep = 60; }
    if (!o.long) { /* a day is twice as long now, the hour stays the same. And small farms get help, because the start was far too hard */
      const twice = (q, ...l) => { for (const k of l) if (q && q[k] > 0) q[k] *= 2; }; twice(o, "t"); for (const k in o.morale || {}) twice(o.morale[k], "t"); twice(o.order, "from", "end", "done"); twice(o.slept, "t"); for (const r of o.rides || []) twice(r, "left", "since"); for (const w of o.workers || []) twice(w, "push"); o.long = 1;
      if (!(o.story && o.story.on)) { const n = () => Object.keys(o.trees).length, was = n(); for (let i = 11; i >= 0 && n() < 8; i--) if (!o.trees[i]) o.trees[i] = { i, age: 1, kg: KG * .5, r: .5, net: 0 }; const gift = Math.max(0, 350 - o.money); o.money += gift; if (gift || n() > was) o.helped = { trees: n() - was, money: Math.round(gift) }; }
    }
    if (!o.curve) { /* the mountain road got longer bends: what stood beyond them moves along with the places */ o.curve = 1; for (const q of [...o.rides || [], ...o.workers || []]) if (q.s > 163) q.s += 12.5 * Math.min(1, (q.s - 163) / 141); }
    if (!o.real) { /* everybody gets grandfather's pickup, and a place to park it */ o.shed = (o.shed || 2) + 1; o.real = 1; o.uid++; o.rides.push({ id: o.uid, kind: "pickup", name: "Grandfather's pickup", s: STOP.stable, dir: 1, st: "tied", by: 0, load: 0, q: .8, ripe: .8, age: 0, trips: 0, today: 0, fuel: 0, to: "", why: "" }); }
    /* for a few hours on 26 December 2026 (v367 to v370) every farm was in one valley with other places; those have the number 2000000000. The old valleys are back, and everybody starts again from home once */ if (o.land === 2000000000 && !o.back) { o.back = 1; o.open = 0; o.boxes = []; o.box = null; }
    if (!o.open) { /* the valley opened up: place everyone cleanly on the new spacious roads & courtyard without losing any progress */
      for (const w of o.workers || []) { if (w.load > .1) o.pile = (o.pile || 0) + w.load; Object.assign(w, { st: "home", load: 0, k: -1, tree: -1, path: [], ride: 0, lane: "road", s: w.home === "quinta" ? STOP.load : STOP.market + 3 }); this.place(w); }
      for (const t of Object.values(o.trees || {})) { t.by = 0; o.pile = (o.pile || 0) + (t.net || 0); t.net = 0; }
      for (const b of o.buckets || []) o.pile = (o.pile || 0) + b.kg; o.buckets = []; o.folk = []; o.order = null;
      for (const r of o.rides || []) { const oil = RIDE[r.kind].job === "oil"; delete r.free; Object.assign(r, { st: "tied", by: 0, mine: 0, s: oil ? STOP.mill : STOP.stable }); }
      delete o.me; o.open = 1;
    }
    if (!o.south) { /* the mill turned round, the garage and the internet café moved to where their doors look south: nothing may be left inside a wall */
      const C = MOVE.city, was = [PLACE.garage, PLACE.cafe, [VIL[0] + 57, VIL[1] + 20], [322 + C[0], 24.4 + C[1]], [328 + C[0], 24.4 + C[1]]], in_ = q => was.some(p => Math.abs(q.x - p[0]) < 6.6 && Math.abs(q.z - p[1]) < 5);
      for (const r of o.rides || []) if (r.free && in_(r.free)) { delete r.free; Object.assign(r, { st: "tied", by: 0, mine: 0, s: STOP.stable }); } for (const q of o.boxes || []) if (in_(q)) q.z += 8; for (const w of o.workers || []) if (w.job === "press" && w.st === "work" && !o.ownPress) w.st = "post"; if (o.me && in_(o.me)) delete o.me; o.south = 1;
    }
    if (!o.north) { /* the mill moved to the other side of its road, with the door onto it: whatever stood at the old one or stands where it is now goes to the roadside in front, and whoever works there walks over */
      const [x, z] = PLACE.mill, [ox, oz] = [48 + MOVE.mill[0], 38 + MOVE.mill[1]], was = along(ox, oz - 10), in_ = q => q.x > x - 6 && q.x < x + 10.5 && Math.abs(q.z - z) < 5.2 || Math.abs(q.x - ox) < 12 && Math.abs(q.z - oz) < 11;
      let n = 0; const out = d => { const q = road(STOP.mill + (n++ % 6 - 2) * 4.8); return { x: q.x - q.dz * d, z: q.z + q.dx * d, a: Math.atan2(q.dx, q.dz) }; };
      for (const r of o.rides || []) { if (r.free && in_(r.free)) r.free = { ...out(4.6), v: 0 }; if (Math.abs((r.s || 0) - was) < 2) r.s = STOP.mill; } for (const l of [o.boxes, o.buckets]) for (const q of l || []) if (in_(q)) { const p = out(7.4); q.x = p.x; q.z = p.z; }
      for (const w of o.workers || []) if (!o.ownPress && w.job === "press" && w.st !== "home" && Math.hypot(w.x - ox, w.z - oz) < 26) { if (w.hop && w.load > 0) o.press.miller.kg += w.load; Object.assign(w, { st: "post", lane: "road", path: [], load: 0, hop: "", car: 0 }); }
      if (o.me && in_(o.me)) Object.assign(o.me, { x: x + .4, z: z + 6.5 }); o.north = 1;
    }
    /* professionals and seasonal workers wait in the city now, WWOOFers are only reached from the internet café */ const meet = o.meet; o.meet = 1; if (!meet) o.seek = (o.seek || []).filter(q => q.kind !== "wwoof").map(q => inTown(q) ? Object.assign(q, { town: 1 }) : q);
    for (const r of o.rides) if (r.by === -7) r.by = 0; for (const c of o.folk) if (c.mg) c.gone = 1; o.folk = o.folk.filter(c => !c.gone);
    this.s = Object.assign({}, f, o); this.s.set = Object.assign({}, f.set, o.set); this.s.shelf = Object.assign({}, f.shelf, o.shelf); this.s.sent = Object.assign({}, f.sent, o.sent); if (!this.s.met) { this.s.met = {}; /* grandfather brings the buckets up when there is nothing to drive */ const w = this.s.workers.find(w => w.name === "Avô António"); if (w && w.job === "drive" && !w.also && !w.auto) { w.main = "drive"; w.also = "carry"; } for (const k of OUT) if (!this.s.off[k] || this.s.mine[k]) this.s.met[k] = 1; } if (!this.s.lab) { this.s.off.health = 1; this.s.set.health = 0; } this.s.st = Object.assign({}, f.st, o.st); this.s.loan = Object.assign({}, f.loan, o.loan || {}); if (!meet) { for (const w of this.s.workers) if (FOLK[w.kind].bed && !w.bed) w.bed = this.bedFor(); this.offers(); } if (!o.sales) { this.s.sales = 1; for (const k of ["super", "city"]) this.setPrice(k, this.usual(k)); } return this; }
}
export { SLOTS };
