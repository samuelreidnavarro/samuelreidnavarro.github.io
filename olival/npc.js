/* Olival: what you can say to the people behind the counters, and what you can do with a cart, a donkey or a bed.
   Every option is [text, what happens, disabled]. */
import { ORDERS, PRESS, RIDE, HOUSES, TERRACE, STALL, SHAKERS, LOANS, GEAR, MACH, LAB, PHONE, SKY, BOT, FOLK, TECH } from "./sim.js?v=394";
import { WEB, letter } from "./folk.js?v=394";
import { PLACE } from "./map.js?v=394";
import { SHELVES, SOIL, ASK } from "./tech.js?v=394"; import { goods, title, cost, room as shed } from "./goods.js?v=394"; import { flow, waiting, why, advice, money, STAGES } from "./advice.js?v=394";

const pick = l => l[Math.floor(Math.random() * l.length)], sum = (l, f) => l.reduce((a, x) => a + f(x), 0), n0 = x => Math.floor(x + .01);
const NO = ["Not today. Ask me again tomorrow.", "I have a family too, you know.", "Hm. No. But I like that you ask."], YES = ["You bargain like your grandmother. Fine.", "All right. But do not tell the others.", "Because it is you."], WORSE = ["That much? Now I feel insulted. It just got worse for you.", "Ha! For that joke you pay extra."], MAX = ["Lower than this I cannot go. Really.", "This is my last word, for good."], AGAIN = ["We talked about that today. Tomorrow is another day."];
const JOBOF = { mill: "miller", coop: "coop", own: "own" };

const hourly = x => x > -1 && x < .05 ? "€0" : `${x < -.05 ? "−" : "+"}€${Math.abs(x) < 9.95 ? Math.abs(x).toFixed(1) : Math.round(Math.abs(x)).toLocaleString("en")}`;
export function keepers(c) {
  const { S, eur, W } = c, i = t => ` <i>${t}</i>`;
  /* carts and animals of yours that stand close enough to carry things to and fro */
  const about = (p, R) => S.s.rides.filter(r => { const o = W.rides.get(r.id); return o && r.by <= 0 && Math.hypot(o.position.x - p[0], o.position.z - p[1]) < R; });
  const line = r => ({ yes: pick(YES), no: pick(NO), worse: pick(WORSE), max: pick(MAX), again: pick(AGAIN) })[r];
  const bargain = (t, k, what) => [[`A little ${what}, for me?`, () => { const r = S.haggle(k, false); c.sound(r === "yes" ? "award" : "no"); t.txt = line(r); t.step = ""; }], [`A lot ${what}, or we stop talking.${i("risky")}`, () => { const r = S.haggle(k, true); c.sound(r === "yes" ? "award" : "no"); t.txt = line(r); t.step = ""; }], ["Leave it as it is.", () => { t.step = ""; t.txt = "Good."; }]];

  /* what something would bring, to say it where it is sold */
  const list = () => { const l = goods(S); return id => { const q = l.find(q => q.id === id); return q && q.gain > 1.2 ? `, ${hourly(q.gain / 24)} an hour` : ""; }; };
  /* one line for something of the tech tree: what it costs and brings, or what has to be there first */
  const ware = (t, k, plus, own = S.has4(k)) => { const no = S.lacking(k), d = TECH[k] || BOT[k], many = BOT[k] && S.botsOf(k), full = BOT[k] ? many >= d.most : own; return [`${title(k)}${many && !full ? ", one more" : ""}${i(full ? many > 1 ? "you have " + many : "yours already" : no.length ? "first: " + no.map(title).join(", ") : eur(cost(k), 0) + plus(k))}`, () => { if (!(TECH[k] ? S.buyTech(k) : BOT[k] ? S.buyBot(k) : k === "sky" ? S.buySky() : S.buyGear(k))) return; c.sound("award"); W.dirty = true; W.beat = 0; t.txt = k === "sky" ? "You fly it with your smartphone. Press the drone button outside, and you see your whole farm from above. You never have to walk again, if you do not want to." : (d || GEAR[k]).text + (BOT[k] ? ` It waits for you ${k === "ship" ? "above" : "behind"} the shed at your quinta.` : TECH[k] && TECH[k].own ? " It is ready at your next tree." : ""); }, !!full || !!no.length || !S.can(cost(k))]; };
  /* the better machine, sold where the press stands */
  const machine = (t, k) => { const m = S.s.press[k], d = MACH[m.up || 0]; return d ? [`Buy ${d.name}${i(eur(d.price, 0) + (S.s.set.press === k ? list()("mach") : ""))}`, () => { if (!S.buyMach(k)) return; c.sound("award"); W.beat = 0; t.txt = `${d.text}${d.x > 1 ? ` The press works ${d.x === 2 ? "twice" : "half as"} fast${d.x === 2 ? "" : " again"} now.` : ""}${d.oil > 1 ? ` ${Math.round(d.oil * 100 - 100)}% more oil from the same olives.` : ""}`; }, !S.can(d.price)] : [`The best machines there are${i("all yours")}`, () => {}, true]; };
  /* nobody stands at your press: send somebody of yours there from where you are */
  const runner = t => { const s = S.s, w = !s.workers.some(q => S.first(q) === "press") && S.sender(); return w ? [[`Send ${w.name} to run the press.`, () => { if (!S.setJob(w.id, "press")) return; S.usePress("own"); c.sound("award"); t.txt = S.pressNews(); }]] : []; };
  function press(t, id, only) {
    const s = S.s, k = JOBOF[id], m = s.press[k], door = W.rooms[id].doorAt, l = about(door, 26), full = l.filter(r => r.load > .5), h = c.hands(), kg = sum(full, r => r.load) + (h ? h.kg : 0), room = l.filter(r => S.roomB(r) >= 1), free = !h && !c.box(), mine = id === "own", out = [];
    if (t.step === "terms") return bargain(t, k, "less"); if (t.step === "trees") { const plus = list(); return [...SOIL.map(q => ware(t, q, plus)), ["Something else.", () => { t.step = ""; }]]; }
    /* the same lines in the same places every time: what is not possible now is grey, not gone */
    if (kg > .5 || !only) out.push([kg > .5 ? `${mine ? "Bring in" : "I brought"} ${Math.round(kg)} kg of olives.` : `I bring olives.${i("none at the door")}`, () => { for (const r of full) S.deliver(k, r); if (h) { S.deliver(k, h); c.empty(); } c.sound("sell"); W.beat = 0; t.txt = mine ? "They lie in the hopper." : m.ripe > .85 ? "Black and soft. That gives a lot of oil." : m.ripe > .6 ? "Nice colour. Good olives." : "Still very green. Little oil, but a fine one."; }, kg <= .5]);
    if (m.oil >= 1 || !only) out.push([m.oil < 1 ? `My oil, please.${i("none ready yet")}` : `${mine ? "Load" : "I will take my oil,"} ${n0(m.oil)} bottles${mine ? "" : "."}${room.length ? "" : i(free ? "twelve at a time in a crate" : "your hands are full")}`, () => { if (!room.length) return c.crate(m); let x = 0; for (const r of room.sort((a, b) => S.roomB(b) - S.roomB(a))) x += S.fetchOil(k, r); c.sound("buy"); W.beat = 0; t.txt = `${n0(x)} bottles are on ${c.the(room[0])}. ${m.oil >= 1 ? "The rest did not fit." : "Drive carefully."}`; }, !room.length && !free || m.oil < 1]);
    if (only) return out; if (k !== "coop") out.push(machine(t, k)); if (mine) return [...out, [s.set.press === k ? "My people bring the olives here" : "Send all olives here", () => { S.usePress(k); t.txt = s.workers.some(w => S.first(w) === "press") ? "From now on everything is pressed here." : S.pressNews(); }, s.set.press === k], ...runner(t), ["Leave it", c.bye]];
    if (s.set.press === k) { if (k !== "coop") out.push(["My people bring their olives here.", () => {}, true]); else out.push(["I want to leave the cooperative.", () => { S.usePress(s.ownPress ? "own" : "miller"); c.sound("press"); t.txt = `Then I cross out your name. Your people bring their olives to ${s.ownPress ? "your own press" : "Senhor Albano"} from now on. What is pressed here is still yours.`; }]); }
    else out.push([k === "coop" ? "I want to join the cooperative." : "My people will bring all olives here.", () => { S.usePress(k); c.sound("press"); t.txt = k === "coop" ? "Welcome. You can leave whenever you like, just tell me." : "Good. Fresh ones, please, not from last week."; }]);
    if (k === "coop") out.push([ASK, () => { t.step = "trees"; t.txt = "Our agronomist has thought of nothing else for twenty years. One thing after the other, please."; }]);
    out.push([`How much do you keep?${i(Math.round(S.cut(k) * 100) + "% now")}`, () => { t.step = "terms"; t.txt = k === "coop" ? `${Math.round(S.cut(k) * 100)}% of the oil, and we mix everything. In return we take as much as you bring.` : `${Math.round(S.cut(k) * 100)}% of the oil. I work slowly, but it is your own oil that you get back.`; }], ["Até logo.", c.bye]); return out;
  }
  function shop(t, id) {
    const s = S.s, l = [...(c.box() ? [c.box()] : []), ...about(W.rooms[id].doorAt, 28).filter(r => S.bottles(r) >= 1)], n = Math.min(sum(l, r => S.bottles(r)), S.room(id)), out = [], on = S.isOpen(id); if (t.step === "terms") return bargain(t, id, "more");
    const now = () => { const u = Math.round(S.wanted(id, S.usual(id))); /* with few bottles your people ask a high price; without this line the small number contradicts what the notebook promised */ return s.set.auto && S.price(id) > S.usual(id) && S.demand(id) < u * .7 ? `At the usual ${eur(Math.round(S.usual(id) * 2) / 2)} I could sell about ${u} a day. You do not make that many yet, so your people ask ${eur(S.price(id))} each.` : `They cost ${eur(S.price(id))} each, and about ${Math.round(S.demand(id))} a day go at that price.`; };
    out.push([!l.length ? `I bring oil.${i("no bottles at the door")}` : `I brought ${n0(sum(l, r => S.bottles(r)))} bottles.${i(n < 1 ? "the shelf is full" : "for the shelf")}`, () => { let x = 0; for (const r of l) x += S.toShop(id, r); S.crateGone(); c.sound("clink"); W.beat = 0; t.txt = `${n0(x)} on the shelf. ${now()} You get the money when they are sold.`; }, n < 1]);
    out.push([`Tell people what good oil costs.${i("usual price " + eur(S.usual(id)))}`, () => { t.step = "terms"; t.txt = "So you want my customers to pay more? Tell me what you have in mind."; }]);
    out.push(on ? ["My driver will not come any more.", () => { S.setOpen(id, 0); t.txt = "A pity. The door is open."; }] : ["My driver can bring you oil regularly.", () => { S.setOpen(id, 1); (s.met || (s.met = {}))[id] = 1; c.sound("award"); t.txt = `Good. ${now()} You need nobody here, I sell it for you. Price and share stand on your sales board.`; }], ["Good day.", c.bye]); return out;
  }
  /* the pharmacist: once enough people know your oil, the laboratory looks at it */
  function health(t) {
    const s = S.s, on = S.isOpen("health"), few = s.st.sold <= 400;
    return [!s.lab ? [`Have a look at my oil in your laboratory.${i(few ? `after 400 bottles, ${n0(s.st.sold)} so far` : !s.label ? "only without spray on your trees" : eur(LAB, 0) + list()("health"))}`, () => { S.pay("invest", LAB, "Laboratory for your oil"); s.lab = 1; S.setOpen("health", 1); c.sound("award"); t.txt = "Excellent. This is not only for salad. My customers pay a very good price for it. Your drivers can bring it here."; }, few || !s.label || !S.can(LAB)]
      : on ? ["My driver will not come any more.", () => { S.setOpen("health", 0); t.txt = "What a pity, for the skin of the whole city."; }] : ["My driver can bring you oil again.", () => { S.setOpen("health", 1); t.txt = "At last. The shelf is empty."; }, !s.label], ["What do you make of it?", () => { t.txt = "Cream for dry hands, capsules for the heart, soap for people who like to smell of the country."; }], ["Good day.", c.bye]];
  }
  function hall(t) {
    const s = S.s, plus = list(), next = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(k => !s.terr.includes(k)), buy = (txt, x, fn, thanks) => [`${txt}${i(eur(x, 0))}`, () => { fn(); t.txt = thanks; }, !S.can(x)];
    if (t.step === "house") return [...Object.keys(HOUSES).filter(h => !s.house[h] && (h !== "manor" || s.house.family)).map(h => buy(HOUSES[h].name, HOUSES[h].price, () => c.ACT.house(h), `${HOUSES[h].text} Here is the key.`)), ["Something else.", () => { t.step = ""; }]];
    const out = []; if (next) out.push(buy(`Terrace ${next + 1} of the hill`, TERRACE[next], () => c.ACT.terrace(next), "Signed and stamped. Room for twelve trees.")); out.push(["A house in the village", () => { t.step = "house"; t.txt = "Houses, yes. Too many are empty since the young ones left."; }]);
    if (s.market.stalls < 4) out.push(buy("Another place on the market", STALL * s.market.stalls, () => c.ACT.extra("stall"), "It is the one next to yours. Somebody has to stand behind it.")); out.push(ware(t, "label", plus)); out.push(["Only saying hello.", c.bye]); return out;
  }
  function garage(t, car) {
    const s = S.s, at = car ? [PLACE.stand[0] + 1, PLACE.stand[1] + 7.3, 1.57] : [PLACE.garage[0] + 5.2, PLACE.garage[1] + 5.8, 1.5], plus = t.step === "ride" ? list() : null, buy = (txt, x, fn, no, more = "") => [`${txt}${i(no || eur(x, 0) + more)}`, fn, !!no || !S.can(x)];
    if (t.step === "sell") return [...s.rides.filter(r => r.by <= 0).map(r => [`${r.name}${i(eur(RIDE[r.kind].price / 2, 0))}`, () => { S.sellRide(r.id); c.sound("sell"); t.txt = "Deal. I will find somebody for it."; t.step = ""; }]), ["I keep them all.", () => { t.step = ""; }]];
    if (t.step === "ride") return [...(car ? ["van", "jeep", "truck", "sport"] : ["donkey", "banger", "ape", "pickup", "tractor"]).map(k => { /* the room for it in the shed or the stable is sold along with it */ const x = shed(S, k); return buy(RIDE[k].name, RIDE[k].price + (x || 0), () => { if (x) S.extra(k === "donkey" ? "stable" : "shed"); const r = S.buyRide(k); if (!r) return; r.mine = 1; r.free = { x: at[0], z: at[1], a: at[2], v: 0 }; c.sound("buy"); t.step = ""; t.txt = `${r.name} stands outside. ${RIDE[k].text}`; }, x === null ? k === "donkey" ? "no place in your stable" : "no place in your shed" : "", (x ? ", with a place in your " + (k === "donkey" ? "stable" : "shed") : "") + plus(k)); }), ["Something else.", () => { t.step = ""; }]];
    return [["Show me what you have.", () => { t.step = "ride"; t.txt = car ? "All of it new, all of it washed this morning." : "Four wheels, three wheels, four legs. Not one of them is new. My cousin breeds the donkeys."; }], ["I want to sell something.", () => { t.step = "sell"; t.txt = "Half of what it cost. I have to live too."; }], ...(car ? [["Drive safely.", c.bye]] : []), ...(car ? [] : [...(s.shed < 7 ? [buy("Make my shed bigger", 550, () => { c.ACT.extra("shed"); t.txt = "Two more fit in now."; })] : []), ...(s.stable < 6 ? [buy("Make my stable bigger", 320, () => { c.ACT.extra("stable"); t.txt = "Two more donkeys can sleep there."; })] : []), ["Goodbye.", c.bye]])];
  }
  /* simple things for the work: always the same lines in the same places */
  function tools(t) {
    const s = S.s, plus = list(), buy = (txt, x, fn, no, more = "") => [`${txt}${i(no || eur(x, 0) + more)}`, () => { fn(); c.sound("buy"); }, !!no || !S.can(x)];
    return [...SHAKERS.map((q, k) => buy(q.name, q.price, () => { c.ACT.comb(k + 1); t.txt = q.text + " You and one of your pickers can use it."; }, s.combs >= 8 ? "you have enough" : "", `, ${q.x} times as fast`)),
      ...["nets", "boots"].map(k => buy(GEAR[k].name, GEAR[k].price, () => { S.buyGear(k); t.txt = GEAR[k].text; }, S.owns(k) ? "yours already" : "", plus(k))), [`A smartphone${i(s.phone ? "yours already" : eur(PHONE, 0))}`, () => { if (!S.buyPhone()) return; c.sound("ring"); t.txt = "The numbers of all your people are in it. Now you can call them from anywhere and give them other work."; }, !!s.phone || !S.can(PHONE)], ["Até logo.", c.bye]];
  }
  /* the near future, in the city */
  function tech(t) {
    const shelf = SHELVES[t.step]; if (shelf) { const plus = list(); return [...shelf[1].map(k => ware(t, k, plus)), ["Something else.", () => { t.step = ""; }]]; }
    return [...Object.entries(SHELVES).map(([k, q]) => [q[0], () => { t.step = k; t.txt = { own: "You still want to do it yourself? Good. Then at least with the best there is.", pick: "They start at five in the morning and never ask for coffee.", fly: "Look up. That is where the future is." }[k]; }]), ["What do they do?", () => { t.txt = `The robot shakes the trees. The carrier drone brings the buckets to the crates. The camera drone carries nothing: it shows you the farm from above. The sensors look after the soil. Electricity is ${eur(BOT.robot.power)} a day for a robot and ${eur(BOT.drone.power)} for a carrier drone.`; }], ["See you in the future.", c.bye]];
  }
  /* the internet café: Vera at the bar, and the computer where you write to WWOOFers */
  function cafe(t) {
    const plus = list(); return [ware(t, "web", plus), ware(t, "world", plus), [`A coffee, please.${i(eur(1.5) + ", stamina")}`, () => { S.pay("cafe", 1.5); S.s.stam = Math.min(S.fresh, S.stamina + 25); c.sound("clink"); t.txt = "Um cafezinho. Strong enough to walk home on."; }, !S.can(1.5)],
      ["How do I find WWOOFers?", () => { t.txt = "Sit down at the free computer. They are from everywhere, they work for food and a bed, and the bed has to be in your house. They stay two weeks."; }],
      ["Does anybody here look for work?", () => { t.txt = "In the city, always. But nobody signs anything with a stranger. Look for them in the garden, at the station or in here, and talk to them yourself."; }], ["Até logo.", c.bye]];
  }
  function web(t) {
    const s = S.s, l = S.web(), p = t.pic && l.find(q => q.id === t.pic.id), days = q => q.far === 1 ? "tomorrow" : `in ${q.far} days`;
    if (p) { const no = S.why(p); return [[`Come and stay with us.${i(no || `${eur(FOLK.wwoof.wage, 0)} a day for food, arrives ${days(p)}`)}`, () => { if (!S.invite(p.id)) return; c.sound("award"); t.pic = null; t.txt = `${p.name} answers at once: "Yes! I am packing." ${p.name} arrives ${days(p)} and sleeps in your house.`; }, !!no], ["Look at the others", () => { t.pic = null; t.txt = WEBTXT(l); }]]; }
    return [...l.map(q => [`${q.name}, ${q.age}, from ${q.from}`, () => { t.pic = q; t.txt = letter(q); }]), ["Log off", c.bye]];
  }
  const WEBTXT = l => { const b = S.beds(), n = S.s.coming; return `${l.length ? "These people want to work on a farm." : "Nobody new today."} ${b[0]} of ${b[1]} beds in your houses are taken.${n.length ? ` On the way: ${n.map(q => q.name).join(", ")}.` : ""}`; };
  function bank(t) {
    const info = S.loanInfo();
    if (t.step === "borrow") {
      return [
        ...LOANS.map(l => {
          const ok = l.amount <= info.left + .01;
          return [`${l.name}: ${eur(l.amount, 0)}${i(`${(l.rate * S.tough() * 100).toFixed(2)}%/day · ${eur(l.amount * l.rate * S.tough())}/day`)}`, () => {
            if (!S.takeLoan(l.amount, l.rate)) return;
            c.sound("sell"); t.step = "";
            t.txt = `${eur(l.amount, 0)} is in your purse. ${l.text} Interest is charged at midnight, and you may pay it back whenever you like.`;
          }, !ok];
        }),
        ["Never mind.", () => { t.step = ""; t.txt = "Prudence is also a virtue."; }]
      ];
    }
    if (t.step === "repay") {
      const cash = Math.max(0, S.s.money), out = [];
      for (const amt of [250, 1000]) if (info.debt > amt + 50) out.push([`Repay ${eur(amt, 0)}`, () => { const x = S.repayLoan(amt); c.sound("buy"); t.step = ""; t.txt = `${eur(x, 0)} paid down. You still owe ${eur(S.loanInfo().debt, 0)}.`; }, cash < amt]);
      out.push([`Pay off everything${i(eur(info.debt, 0))}`, () => { const x = S.repayLoan(info.debt + 1); c.sound("award"); t.step = ""; t.txt = S.loanInfo().debt < 1 ? "Settled in full! Your olive grove is completely free of debt." : `${eur(x, 0)} paid down. ${eur(S.loanInfo().debt, 0)} remains.`; }, cash < 1]);
      out.push(["Not right now.", () => { t.step = ""; t.txt = "Whenever it suits you."; }]);
      return out;
    }
    const out = [
      [`I would like a loan.${i(info.left >= 1000 ? "up to " + eur(info.left, 0) + " available" : "limit reached")}`, () => { t.step = "borrow"; t.txt = `With your land and buildings, your credit limit is ${eur(info.limit, 0)} (${eur(info.left, 0)} available).`; }, info.left < 1000]
    ];
    if (info.debt >= 1) out.push([`I want to repay my loan.${i(eur(info.debt, 0) + " owed")}`, () => { t.step = "repay"; t.txt = `You owe ${eur(info.debt, 0)} at ${(info.rate * S.tough() * 100).toFixed(2)}% a day (${eur(info.debt * info.rate * S.tough())}/day). No early repayment fee.`; }]);
    out.push(["How does credit work here?", () => { t.txt = `Your credit limit is ${eur(info.limit, 0)} — buying terraces, village houses or your own press raises it. Interest is settled at midnight, and you can pay back at any time.`; }], ["Bom dia.", c.bye]);
    return out;
  }
  function order(t) {
    const o = S.s.order; if (!o || o.done) return [["Adeus!", c.bye]]; const l = [...(c.box() ? [c.box()] : []), ...about([o.x, o.z], 17).filter(r => S.bottles(r) >= 1)], n = Math.min(o.n, sum(l, r => S.bottles(r)));
    return [[`Here ${n0(n) === 1 ? "is 1 bottle" : `are ${n0(n)} bottles`}.${i(l.length ? eur(n * o.price * S.tip(o), 0) : "park close by with the oil first")}`, () => { const e = S.bring(l); S.crateGone(); c.sound("award"); W.beat = 0; t.txt = S.s.order.done ? `${eur(e, 0)}. Thank you! I will tell everybody about you.` : `${eur(e, 0)} for these. But I still need ${n0(S.s.order.n)} more.`; }, !l.length], [o.send ? "Wait here, my driver is coming." : "I will send somebody.", () => { S.sendOrder(); c.sound("up"); t.txt = `Good. Before ${String(Math.floor((o.end / 1280 * 24 + 6) % 24)).padStart(2, "0")}:00, please.`; }, !!o.send], ["I am on my way.", c.bye]];
  }
  /* Tia Albertina kept the books of the cooperative for thirty years. She says what holds the farm up, what to do next, and where the money goes */
  function counsel(t) {
    const s = S.s, m = money(S), up = f => () => { f(); s.mine.advice = 1; };
    return [["What should I do next?", up(() => { t.n = t.n === undefined ? 0 : t.n + 1; const a = advice(S, eur, t.n); t.txt = a.txt; t.go = a.go || ""; })], ["Show me the way there.", () => { const id = t.go; c.bye(); c.ACT.go(id); }, !t.go], ["What slows us down?", up(() => { const f = flow(S); t.txt = `${STAGES[f.low.id]}. ${why(S, f)} Right now ${waiting(S, f.low.id)}. After that comes ${STAGES[f.next.id].toLowerCase()}, with about ${Math.round(f.next.cap)} bottles.`; })],
      ["Where does my money go?", up(() => { const l = {}, N = { wages: "wages", feed: "the donkeys", upkeep: "vehicles, houses and the stall", interest: "interest", power: "electricity", care: "spray" }; for (const c of S.dailyCosts()) l[c.k] = (l[c.k] || 0) + c.x; const q = Object.entries(l).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => `${eur(e[1], 0)} for ${N[e[0]] || e[0]}`); t.txt = `Every night you pay ${eur(m.bills, 0)}: ${q.join(", ")}.${m.days ? ` Lately ${eur(m.in, 0)} a day comes in and ${eur(m.out, 0)} goes out. ${m.in >= m.out ? `That leaves ${eur(m.in - m.out, 0)}.` : `You lose ${eur(m.out - m.in, 0)} a day.`}` : " Ask me again tomorrow, then I can tell you what comes in."}${S.tough() < 1 ? " People are kind to a small farm. They will ask more once your oil is known." : ""}`; })], ["Thank you, Tia.", c.bye]];
  }
  const JOBG = { pick: "picker", carry: "carrier", drive: "driver", sell: "seller" };
  return {
    /* what one more person in each job would bring */
    jobs() { const p = list(), o = {}; for (const j in JOBG) o[j] = p(JOBG[j]).slice(2); o.press = (p("helper") || p("presser")).slice(2); return o; },
    about, /* the people you pay at the press can do the same for you as the miller */
    helper: t => press(t, S.s.ownPress ? "own" : "mill", 1),
    hello(id) {
      const s = S.s; if (id === "health") return s.lab ? "Your oil is in our best cream. People ask for it by name." : "Good day. We make creams and capsules here, only from very good oil."; if (id === "own") return S.pressNews() + (s.press.own.oil >= 1 ? ` ${n0(s.press.own.oil)} bottles are ready.` : "");
      if (id === "mill" || id === "coop") { const m = s.press[JOBOF[id]], x = m.kg > 1 ? `${Math.round(m.kg)} kg of yours are waiting` : "Nothing of yours is waiting", y = m.oil >= 1 ? `, and ${n0(m.oil)} bottles are ready` : ""; return `${id === "mill" ? pick(["Bom dia. Mind the step.", "Do you smell that? That is money.", "This press is older than both of us."]) : pick(["Good morning. Name and number, please.", "Please do not lean on the tanks."])} ${x}${y}.`; }
      if (id === "advice") { const f = flow(S); return `${pick(["Sit down, child. I have done the sums.", "Thirty years of bookkeeping, and nobody ever asked me nicely.", "Bom dia. Numbers do not lie, people do."])} ${why(S, f)}`; } if (id === "pc") return WEBTXT(S.web()); if (id === "order") { const o = S.s.order; return o ? `${ORDERS[o.i][4]} I need ${n0(o.n)} bottles ${ORDERS[o.i][1]}, and I pay ${eur(o.price)} each.${S.tip(o) > 1 ? " A fifth more if I get them soon." : ""}` : "Good day."; }
      return { super: "Welcome. People ask for your oil, but they also look at the price.", city: "Come in, come in. In the city they pay for a good story, and for a good oil.", hall: "The mayor, the land office and the post office, that is all me. What do you need?", tech: pick(["Boa tarde. Do not mind the drone, it is only curious.", "Everything in here is awake. You can touch it."]), stand: "Welcome to Stand Douro. Please do not touch the red one unless you mean it.", garage: "If it has wheels, I can fix it. If it has legs, I know somebody. Tools? Go to Firmino, down the lane.", cafe: pick(["Olá! Coffee, or the internet? Both are fast here.", "Take any computer that hums."]), tools: pick(["Bom dia. If it is made of iron or rope, I have it.", "Touch it, lift it, that costs nothing."]), bank: S.loanInfo().debt >= 1 ? `Bom dia. Your loan stands at ${eur(S.loanInfo().debt, 0)} (${eur(S.loanInfo().debt * S.loanInfo().rate)} a day). How may Banco do Douro assist you?` : `Bom dia! A fine olive grove is better collateral than gold. Your credit limit is ${eur(S.loanInfo().limit, 0)}.` }[id];
    },
    sub(id) { return { advice: "Kept the books of the cooperative for thirty years", order: "Waits for your oil", mill: "The miller", coop: "The cooperative", super: "The supermarket", city: "Oil merchant in the city", hall: "Mayor", health: "Pharmacist", garage: "The garage", tools: "Tool shop", tech: "Robots and drones", cafe: "Internet café", pc: `${eur(WEB, 0)} a day`, stand: "Car dealer in the city", own: "At the quinta", bank: "Banco do Douro" }[id]; },
    options(t) { const id = t.w.room; return id === "advice" ? counsel(t) : id === "order" ? order(t) : id === "hall" ? hall(t) : id === "health" ? health(t) : id === "garage" ? garage(t) : id === "stand" ? garage(t, 1) : id === "tools" ? tools(t) : id === "tech" ? tech(t) : id === "cafe" ? cafe(t) : id === "pc" ? web(t) : id === "bank" ? bank(t) : JOBOF[id] ? press(t, id) : shop(t, id); },
    /* what can be done with something that has wheels or legs */
    ride(t) {
      const s = S.s, r = t.w.r, o = W.rides.get(r.id), out = []; if (!o) return [["Leave it", c.bye]]; const at = [o.position.x, o.position.z], d = p => Math.hypot(p[0] - at[0], p[1] - at[1]), crates = d(c.CRATES) < 11, h = c.hands();
      if (r.load > .5) { for (const q of about(at, 9)) if (q !== r && S.kgFree(q) > 1) out.push([`Move the olives to ${c.the(q)}`, () => c.shift(r, q)]); if (crates) out.push(["Unload the olives into the crates", () => c.shift(r, "pile")]); if (!h || h.kg < 31) out.push(["Take a bucket down", () => { c.bye(); c.take(r); }]); }
      if (crates && s.pile > .5 && S.kgFree(r) > 1) out.push([`Load it from the crates${i(Math.round(Math.min(s.pile, S.kgFree(r))) + " kg")}`, () => c.shift("pile", r)]);
      if (r.load > .5) for (const id of ["mill", "coop", "own"]) if ((id !== "own" || s.ownPress) && d(W.rooms[id].doorAt) < 26) { out.push([`Bring the olives in ${id === "mill" ? "to the miller" : id === "coop" ? "to the cooperative" : "to your press"}${i(Math.round(r.load) + " kg")}`, () => { const x = S.deliver(JOBOF[id], r); c.sound("sell"); W.beat = 0; c.say(`${Math.round(x)} kg wait to be pressed.`); c.bye(); }]); break; }
      if (S.bottles(r) >= 1 && !h && !c.box()) out.push([`Take a crate of bottles down${i(n0(Math.min(12, S.bottles(r))) + " of " + n0(S.bottles(r)))}`, () => c.crate(r)]);
      if (S.bottles(r) >= 1 && d(PLACE.market) < 17) out.push([`Put the bottles on the stall${i(n0(Math.min(S.bottles(r), S.room("market"))) + " fit")}`, () => { const x = S.toStall(r); c.sound("sell"); W.beat = 0; c.say(`${n0(x)} bottles stand on your stall.`); c.bye(); }, S.room("market") < 1]);
      if (r.by <= 0) out.push(!r.lock && !(r.mine && S.kept(r)) ? ["Keep it for me alone", () => { r.lock = 1; r.mine = 1; c.say(`Nobody else drives ${c.the(r)} now.`); c.bye(); }] : [`The others may use it${r.ob > .5 ? i("they deliver the bottles") : ""}`, () => { S.shareRide(r); c.say(`Your drivers can use ${c.the(r)} again.`); c.bye(); }]);
      out.push(["Leave it", c.bye]); return out;
    },
rideText(r) { const d = RIDE[r.kind], o = S.bottles(r); return `${Math.round(r.load)} of ${d.cap} kg of olives, ${n0(o)} of ${d.oil} bottles. ${d.text}`; },
    /* at home */
    home() { const h = S.hour, m = (h > 7 ? 31 : 7) - h; return [[`Sleep until morning${i(Math.round(m) + " hours, full stamina")}`, () => { c.bye(); c.rest(m, 1); }], [`Rest for three hours`, () => { c.bye(); c.rest(3, 0, 1); }], ["Look at the house", () => { c.bye(); c.see({ t: "place", id: "house" }); }], ["Go on working", c.bye]]; }
  };
}
