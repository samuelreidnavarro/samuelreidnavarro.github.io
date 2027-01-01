/* The Olive Gazette: news of the valley and the two share prices, yours and that of Cuervo Negro (Samuel, 26 December 2026: "Add in game news, including the stock prices of your company and Cuervo negro… this goes in to absurdity of course").
   Only to read: nothing here costs or brings money. The larger the farm, the less sense the news makes.
   Kept in s.click.news = { q: headlines so far, newest first, seen: what was printed, a, b: how far mood moves the two prices, h: [your price, theirs] every 12 seconds } */
import { fame as income /* news and shares follow how large the farm is, in both modes */, trees, bought, level } from "./clicker.js?v=473"; import { euro } from "./shop.js?v=473";
const chapter = S => S.s.story && S.s.story.ch || 0;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RIB = "RIB", CVN = "CVN";

/* what happens because you did it: [id, when, headline, what it does to your price, to theirs] */
const EVENTS = [
  ["e1", S => trees(S) >= 4, "Fourth tree planted beside the other three. Analysts speak of a 33% expansion.", .1, 0],
  ["e2", S => bought(S, "picker") > 1, "Local tavern strangely empty in the mornings. Olive farm denies everything.", .08, 0],
  ["e3", S => S.shaker(0) > 0, "Farmer buys vibrator. Village asks no questions, then asks many.", .1, -.02],
  ["e4", S => bought(S, "pole") > 0, "Young man flies 11,000 km to work for soup. Soup described as authentic.", .06, 0],
  ["e5", S => level(S, "stick") >= 5, "Scientists baffled: stick cannot be improved any further.", .15, -.05],
  ["e6", S => bought(S, "beam") > 0, "Archimedes' lawyers ask for a share of the beam press.", -.04, 0],
  ["e7", S => bought(S, "lorry") > 0, "Lorry meets donkey on the hill. Donkey wins on points.", .08, -.03],
  ["e8", S => S.tech("blast"), "Loud bang over the valley was \"just the olives\", says farm.", .1, -.04],
  ["e9", S => S.tech("ray"), "Ray gun licensed for agricultural use. The form had no box for it, so someone drew one.", .12, -.06],
  ["e10", S => S.tech("root"), "Earthquake of 3.1 on the olive scale. Harvest excellent.", .12, -.06],
  ["e11", S => bought(S, "robots") > 0, "Robots join the harvest. First demand of their union: more olives.", .1, -.05],
  ["e12", S => bought(S, "rabelo") > 0, "River boat leaves retirement for oil. Port wine \"hurt, but understanding\".", .08, -.03],
  ["e13", S => bought(S, "plane") > 0, "Cargo plane lands in vineyard. Vineyard now an airport, says airport.", .1, -.05],
  ["e14", S => bought(S, "train") > 0, "Oil train on time. Passengers across the country demand to be oil.", .12, -.06],
  ["e15", S => bought(S, "rocket") > 0, "Rocket with 400 litres of extra virgin leaves the atmosphere. Atmosphere now smells better.", .15, -.1],
  ["e16", S => bought(S, "cathedral") > 0, "Black hole opens beside farmhouse. Neighbours complain about the hours, which have become longer.", .2, -.12],
  ["e17", S => bought(S, "moon") > 0, "First tasca on the moon fully booked. Waiter \"back in six days\".", .2, -.15],
  ["e18", S => S.tech("giant"), "Olives now the size of melons. Melons ask for a meeting.", .12, -.05],
  /* what the chapters of the story leave behind (saga.js) */
  ["s2", S => chapter(S) >= 2, "Cuervo Negro offers for Ribeiro farm a fourth time. Answer reported to be short.", .05, -.05],
  ["s4", S => chapter(S) >= 4, "Retired driver seen at the Ribeiro gate, with an old logbook under one arm.", .05, -.12],
  ["s5", S => chapter(S) >= 5, "Court in Vila Real: the death of Francisco Ribeiro was no accident. Bells heard as far as the bridge.", .1, -.3],
  ["s6", S => chapter(S) >= 6, "Cuervo Negro closes in Porto on Friday. Forty people start at Ribeiro on Monday.", .12, -.25],
  ["s7", S => chapter(S) >= 7, "Cuervo Negro offered for one euro. Buyer says no. Euro says no, too.", .2, -.5],
  ["s8", S => chapter(S) >= 8, "Ribeiro office stops writing letters. Farmers in Jaén report quiet post.", .05, 0],
  ["s9", S => chapter(S) >= 9 && !S.s.hard, "Visitor from 1974 leaves again after one minute. Said the trees look well.", .1, 0],
  ["e19", S => income(S) >= 1000, "Ribeiro overtakes Cuervo Negro. Raven on their logo seen looking for other work.", .3, -.4],
  ["e20", S => trees(S) >= 120, "The hill is full. The hill has asked for a second hill.", .1, -.05]
];
/* the rest, by how large the farm is: up to 10 euros a second, 1,000, a hundred thousand, ten million, and beyond */
const NEWS = [
  [["Olive falls from tree. Gravity suspected.", .03, 0], ["Cuervo Negro: \"We have never heard of this farm.\" They sent the letter to the farm.", .06, 0], ["Market opens quietly. Market was a man called Quim with a table.", 0, 0], ["Weather: sun, then sun, then your aunt.", 0, 0], ["Ribeiro share now worth more than a coffee, if the coffee is small.", .06, 0], ["Priest blesses olive press. Press makes no comment.", .02, 0], ["Cuervo Negro opens its fortieth car park.", 0, .04], ["Donkey named employee of the month for the ninth time. It was the only candidate.", .03, 0], ["Investor buys one Ribeiro share, asks whether it comes with bread.", .05, 0], ["Village council votes to have a village council.", 0, 0], ["Man from Lisbon says \"interesting\" and leaves.", -.03, .01], ["Bread shortage feared as people start dipping.", .06, 0]],
  [["Cuervo Negro calls Ribeiro oil \"suspiciously good\".", .08, -.05], ["Broker faints after tasting. Upgrades share from \"hold\" to \"hold my spoon\".", .1, -.02], ["Cuervo Negro launches light oil. It contains light.", -.02, -.06], ["Study: people who own olive trees mention it within four minutes.", .02, 0], ["Cod demands to be named in the annual report.", .04, 0], ["Ribeiro share splits in two. Both halves taste of pepper.", .05, 0], ["Cuervo Negro lowers its price, then its voice.", .03, -.08], ["Spanish minister caught with Portuguese salad.", .06, -.1], ["Traffic jam in village: two cars and an opinion.", 0, 0], ["Drunkards ask to be called \"senior harvest consultants\". Granted.", .03, 0], ["Olive oil now accepted as an apology in three districts.", .06, -.02], ["Raven stock falls after actual raven eats the quarterly figures.", 0, -.12], ["Bank calls to ask whether you would like to lend it something.", .07, 0], ["Grandmother rates Ribeiro oil \"not bad\". Shares halted for excitement.", .18, -.04]],
  [["Cuervo Negro hires a new director. He resigns in the lift.", .02, -.12], ["Ribeiro is now larger than the village it is in. Village moves in with Ribeiro.", .06, 0], ["Stock exchange replaces its bell with a jug.", .04, -.02], ["Cuervo Negro sells its headquarters to buy a smaller sign.", 0, -.15], ["WWOOFer writes book: \"I came for a week in 2009\".", .02, 0], ["Swiss bank swaps gold for olives. Gold \"was getting stale\".", .1, -.03], ["River asks to be paid as a supplier.", -.04, 0], ["Three wise men seen. One brought oil. The other two felt silly.", .06, 0], ["Cuervo Negro raven logo replaced by cheaper pigeon.", .02, -.14], ["Doctors recommend one olive a day, or eleven thousand.", .06, 0], ["Robot asks for a day off, spends it picking olives.", .04, 0], ["Economists agree on something for first time: more bread.", .05, 0], ["Ribeiro share reaches record. Record asks for its own share.", .1, -.04], ["Sun cleared of insider trading with olives.", .03, 0]],
  [["Portugal considers renaming itself \"Greater Ribeiro\". Spain considers a salad.", .1, -.1], ["Cuervo Negro shares now sold by weight.", 0, -.2], ["Vibrators audible from space. Space asks for quiet after ten.", -.03, 0], ["Atlantic Ocean 2% oil. Sardines report excellent season.", .08, -.03], ["Pope replaces holy water. Bottles have a familiar label.", .12, -.05], ["Cuervo Negro pays its staff in shares. Staff ask for sardines instead.", 0, -.2], ["Time briefly ran backwards near black hole. Harvest of 1974 delivered twice.", .1, -.02], ["Olives granted the vote. Turnout 100%, all for themselves.", .06, 0], ["Cuervo Negro found behind a sofa.", 0, -.18], ["Italy admits it was Ribeiro oil the whole time.", .15, -.08], ["Drone falls in love with crane. Ceremony on Saturday, bring oil.", .04, 0], ["United Nations meets about bread. There is not enough bread.", .07, 0], ["The number of euros runs out. Bank prints longer numbers.", .1, -.05]],
  [["Moon now slightly slippery.", .08, 0], ["Cuervo Negro pays people to take its shares. People ask for more.", 0, -.2], ["Aliens make contact. First words: \"Extra virgin?\"", .2, -.05], ["Raven buys back company for a button. Keeps the button.", 0, -.15], ["Physicists: universe expands because of demand.", .12, 0], ["God \"flattered\" by comparison with giant olive tree.", .08, 0], ["Gravity now sponsored by Ribeiro. Olives fall 12% better.", .1, -.03], ["Sun switches to olive oil, burns \"rounder, with a peppery finish\".", .15, -.05], ["Future sends complaint: \"You have used all the bread.\"", -.05, 0], ["Ribeiro share buys a share of itself. Lawyers lie down.", .15, 0], ["Cuervo Negro turns out to have been three ravens in a coat.", 0, -.25], ["Dinosaurs return for the oil. Leave a decent review.", .1, 0], ["Quim still at the market with his table. Table now worth €4 billion.", .06, 0], ["Heat death of universe postponed, somebody was still dipping.", .1, 0], ["This newspaper has been bought by an olive. Nothing will change. Olive.", .1, -.05]]
];
/* what the hardcore farm does not have, and who is gone once the story has sold Cuervo Negro */ const ODD = /black hole|from space/i, GONE = /Cuervo Negro|raven/i;
const tier = x => x < 10 ? 0 : x < 1e3 ? 1 : x < 1e5 ? 2 : x < 1e7 ? 3 : 4;
/* what a share costs: yours follows what you earn, theirs sinks as you grow and ends below zero */
const mine = (x, m) => .5 * (1 + x) ** .7 * Math.exp(m), theirs = (x, m) => 100 / (1 + (x / 300) ** .6) * Math.exp(m) - (x > 1e6 ? Math.min(9, (x / 1e6) ** .3) : 0);
const price = v => v >= .05 || v < -.005 ? (Math.abs(v) < 1e3 ? (v < 0 ? "−" : "") + "€" + Math.abs(v).toFixed(2) : euro(v, 1)) : "one button";
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

export function gazette(c) {
  const { S, $, play, still } = c, chip = $("paper"), box = $("gazette"), N = () => { const c = S.s.click; return c.news || (c.news = { q: [], seen: [], a: 0, b: 0, h: [] }); }; let next = 20, moved = 0, point = 0, full = 0, now = 0, open = false, html = "", page = "";
  function print() {
    const n = N(), x = income(S), k = Math.min(tier(x), S.s.hard ? 3 : 4); let e = EVENTS.find(q => !n.seen.includes(q[0]) && q[1](S)), id, text, a, b;
    if (e) [id, , text, a, b] = e; else { const all = NEWS[k].map((q, i) => ["n" + k + "." + i, ...q]).filter(q => !(S.s.hard && ODD.test(q[1])) && !(chapter(S) >= 7 && GONE.test(q[1]))); let l = all.filter(q => !n.seen.includes(q[0])); if (!l.length) { n.seen = n.seen.filter(q => !q.startsWith("n" + k)); l = all.filter(q => q[1] !== n.q[0]); } [id, text, a, b] = l[Math.floor(Math.random() * l.length)]; }
    n.seen.push(id); n.q.unshift(text); n.q.length = Math.min(n.q.length, 7); n.a = clamp(n.a + a * 1.5, -.7, .7); n.b = clamp(n.b + b * 1.5, -.7, .7); full = now + 11; chip.classList.remove("fresh"); void chip.offsetWidth; chip.classList.add("fresh");
  }
  const both = () => { const n = N(), x = income(S); return [mine(x, n.a), theirs(x, n.b)]; };
  /* how much it moved in the last two minutes */
  const trend = i => { const h = N().h, p = both()[i], o = h.length ? h[Math.max(0, h.length - 10)][i] : p, d = o > .05 && p > .05 ? (p / o - 1) * 100 : p < o ? -99 : p > o ? 99 : 0, t = Math.abs(d) < .05 ? "0%" : `${d > 0 ? "▲" : "▼"} ${Math.abs(d) >= 1e3 ? "a lot" : Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0) + "%"}`; return `<i class="${d < 0 ? "gdn" : "gup"}">${t}</i>`; };
  function chart() {
    const h = [...N().h, both()], W = 320, H = 92, line = i => { const l = h.map(q => i ? q[1] : Math.log(q[0])), lo = Math.min(...l), hi = Math.max(...l), r = Math.max(hi - lo, i ? 2 : .08); return l.map((v, k) => `${(k / Math.max(1, l.length - 1) * W).toFixed(1)},${(H - 6 - (v - (lo + hi) / 2 + r / 2) / r * (H - 12)).toFixed(1)}`).join(" "); };
    return h.length < 3 ? "" : `<svg class="cv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Both share prices over the last minutes"><path d="M0 .5h${W}M0 ${H / 2}h${W}M0 ${H - .5}h${W}"/><polyline class="cu" points="${line(1)}"/><polyline class="rb" points="${line(0)}"/></svg>`;
  }
  function draw() {
    const n = N(), [p, q] = both(), big = now < full, h = big && n.q.length ? `<small><span>${RIB} ${price(p)} ${trend(0)}</span><span>${CVN} ${price(q)} ${trend(1)}</span></small>${esc(n.q[0])}` : `<span class="mini"><span>${RIB} ${trend(0) || price(p)}</span><span>${CVN} ${trend(1)}</span></span>`;
    if (h !== html) { chip.innerHTML = html = h; chip.classList.toggle("small", !big); }
    if (!open) return; const g = `<header><button class="x" aria-label="Close the newspaper"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2>The Olive Gazette</h2><p>Oil, shares and weather, since this morning</p></header>${n.q.length ? `<h3>${esc(n.q[0])}</h3>` : ""}<div class="pr"><div class="rb"><b>Ribeiro</b><strong>${price(p)}</strong>${trend(0)}</div><div class="cu"><b>Cuervo Negro</b><strong>${price(q)}</strong>${trend(1)}</div></div>${chart()}${n.q.length > 1 ? `<h4>Earlier</h4><ul>${n.q.slice(1).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}`;
    if (g !== page) { page = g; const at = box.scrollTop; box.innerHTML = g; box.scrollTop = at; }
  }
  function show(on) { if (open === on) return; open = on; box.hidden = !on; page = ""; play(on ? "up" : "knock"); if (on) { draw(); box.scrollTop = 0; } }
  chip.onclick = () => show(!open); box.addEventListener("click", e => { if (e.target.closest(".x")) show(false); });
  addEventListener("pointerdown", e => { if (open && !e.target.closest("#gazette, #paper")) show(false); }, true); addEventListener("keydown", e => { if (open && e.key === "Escape") { show(false); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  /* t: seconds with the game on the screen. busy: something else is being read just now */
  return { show, tick(t, busy) {
    const off = still() || !S.s.click || S.s.story && S.s.story.on; chip.hidden = !!off; if (off) { if (open) show(false); return; } now = t; const n = N();
    if (t >= moved) { moved = t + 3; const go = v => clamp(v * .97 + (Math.random() - .5) * .05, -.7, .7); n.a = go(n.a); n.b = go(n.b); }
    if (t >= point) { point = t + 12; n.h.push(both().map(v => +v.toPrecision(4))); if (n.h.length > 60) n.h.shift(); }
    if (t >= next && !busy) { next = t + 40; print(); } draw();
  } };
}
