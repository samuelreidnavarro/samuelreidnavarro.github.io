/* Olival: the phone. Everything is hired, bought, improved and sold here, and from nowhere else (Samuel, 26 December 2026: "the only way to interact with the world is through your phone").
   Six pages: planting, harvest, to the press, press, to the shops and shops, with the slowest one marked. The numbers are in clicker.js, what you bought stands in the valley (units.js). */
import * as C from "./clicker.js?v=387";
import { GROVE } from "./tech.js?v=387";
import { by } from "./input.js?v=387";
import { icons } from "./icons.js?v=387";
/* big numbers, as in Oliveiro */
const WORD = ["", "k", "M", "B", "T", "Qa", "Qi"]; export const big = (x, d = 0) => { const a = Math.abs(x); if (a < 1e4) return x.toLocaleString("en", { maximumFractionDigits: a < 10 ? d : 0 }); const k = Math.min(WORD.length - 1, Math.floor(Math.log10(a * 1.0005) / 3)), v = x / 1000 ** k; return v.toFixed(Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0) + WORD[k]; };
export const euro = (x, d = 0) => (x < 0 ? "−" : "") + "€" + big(Math.abs(x), d);
const TIMES = ["", "", "one", "two", "three", "four", "five", "six"], some = n => TIMES[n + 1] || String(n);
/* what is on the page becomes what should be there, piece by piece. A button stays the same button while its price changes, so a tap that has begun always arrives */
const next = document.createElement("template");
function same(a, b) {
  const l = [...b.childNodes]; l.forEach((n, i) => {
    const o = a.childNodes[i]; if (!o) return void a.append(n); if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.nodeType === 1 && o.dataset.p !== n.dataset.p && (o.dataset.p || n.dataset.p)) return void o.replaceWith(n);
    if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (o.isEqualNode(n)) return; for (const q of [...o.attributes]) if (!n.hasAttribute(q.name)) o.removeAttribute(q.name); for (const q of n.attributes) if (o.getAttribute(q.name) !== q.value) o.setAttribute(q.name, q.value); same(o, n);
  }); while (a.childNodes.length > l.length) a.lastChild.remove();
}
export function phone(c) {
  const { S, $, play, blocked, look } = c, el = $("phone"), shots = icons(c.W), EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", pic = id => `<img decoding="sync" data-i="${id}" src="${shots.get(id) || EMPTY}" alt="">`;
  let lesson = null, open = true, tab = "you", shown = "", more = "", only = null;
  const can = x => S.s.money >= x, cost = (x, act, on, word = "Buy", note = "") => `<button class="btn buy ${on && can(x) ? "" : "far"}" data-p="${act}" data-x="${x}" ${on ? "" : "disabled"} style="--f:${Math.min(100, Math.floor(S.s.money / x * 20) * 5)}%"><span>${word}</span><b>${euro(x)}</b>${note ? `<small>${note}</small>` : ""}</button>`;
  /* one thing for yourself or your trees */
  const thing = (q, act, extra = "") => `<div class="un"><span class="ic">${pic(q.id)}</span><span class="tx"><b>${q.name}</b><small>${q.note}${extra}</small></span>${cost(q.cost, act, true)}</div>`;
  /* what goes when all places are taken, in words */
  const gone = d => { const n = {}; for (const o of d.out) n[o] = (n[o] || 0) + 1; const l = Object.entries(n).map(([k, x]) => `${x} × ${C.UNIT[k].name.toLowerCase()}`); return l.join(", "); };
  function unit(u) {
    const n = C.count(S, u.id), l = C.lvl(S, u.id), d = C.deal(S, u.id), new_ = !C.bought(S, u.id), next = l < 4 ? C.needs(u.st)[l] - C.bought(S, u.id) : 0, sel = more === u.id;
    return `<div class="un ${sel ? "sel" : ""} ${new_ ? "new" : ""}"><button class="ic" data-p="more:${u.id}" aria-label="More about ${u.name}" aria-expanded="${sel}">${pic(u.id)}${n ? `<i>${n}</i>` : ""}</button><button class="tx" data-p="more:${u.id}" tabindex="-1"><b>${u.name}</b><small>${big(C.each(S, u.id) * 60, 0)} kg/min each${l ? `, <u>${"★".repeat(l)}</u>` : ""}</small>${d && d.out.length ? `<small class="tr">Trades in ${gone(d)}</small>` : ""}</button><span class="pm">${n ? `<button class="btn quiet minus" data-p="sell:${u.id}" aria-label="Sell one ${u.name}, ${euro(C.back(S, u.id))}"><span>−</span><small>+${euro(C.back(S, u.id))}</small></button>` : ""}${d ? cost(d.cost, "buy:" + u.id, true) : `<span class="full">All places<br>are taken</span>`}</span>${sel ? `<p>${u.note}${u.size > 1 ? ` Takes ${u.size} places.` : ""} ${next > 0 ? `Next upgrade after ${next} more.` : ""}${n ? ` The minus sells one for half of what it cost.` : ""}</p>` : ""}</div>`;
  }
  /* one upgrade of a unit. What people get into their hands is shown as it is */
  const up = u => { const k = C.lvl(S, u.id); return `<div class="un upg"><span class="ic">${pic(u.id)}<i>★</i></span><span class="tx"><b>${u.ups[k]}</b><small>${u.name}: ${C.PEOPLE.includes(u.id) ? "picks" : "works"} 70% faster</small></span>${cost(C.upPrice(S, u.id), "up:" + u.id, true)}</div>`; };
  /* the next level of a tool: its picture already has the rings it will get, the dots say how far it is */
  const lifted = q => `<div class="un upg"><span class="ic">${pic(q.id === "net" ? "nets" : (q.id === "shaker" ? "shaker" + S.shaker(0) : q.id) + "@" + (q.to - 1))}<i>${q.to}</i></span><span class="tx"><b>${q.name}, level ${q.to}</b><small>${q.note}</small><span class="dots" role="img" aria-label="Level ${q.to - 1} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i < q.to ? "on" : ""}"></i>`).join("")}</span></span>${cost(q.cost, "lv:" + q.id, true)}</div>`;
  /* the next step of a branch of the skill tree: what it is, what you will see on the trees, and how far the branch is */
  const grown = q => `<div class="un upg soil"><span class="ic">${pic(q.pic)}<i>${q.to}</i></span><span class="tx"><b>${q.name}</b><small>${q.note}</small><span class="dots" role="img" aria-label="${q.branch}, ${q.to - 1} of 4"><small>${q.branch}</small>${[1, 2, 3, 4].map(i => `<i class="${i < q.to ? "on" : ""}"></i>`).join("")}</span></span>${cost(q.cost, "soil:" + q.id, true)}</div>`;
  /* the cheapest on top (Samuel, 26 December 2026). l: [name, price, how it looks]. While you are buying nothing changes its place under your finger: the page is put in order again when you open it, or five seconds after the last touch */
  let ranks = {}, calm = 0; const sorted = (l, part = "") => { let rank = ranks[part] || []; const by_ = new Map(l.map(q => [q[0], q])), now = performance.now(); if (now - calm > 5000) rank = []; rank = rank.filter(k => by_.has(k)); for (const q of [...l].sort((a, b) => a[1] - b[1])) if (!rank.includes(q[0])) { const i = rank.findIndex(k => by_.get(k)[1] > q[1]); rank.splice(i < 0 ? rank.length : i, 0, q[0]); } ranks[part] = rank; return rank.map(k => by_.get(k)[2]()).join(""); };
  function step(st) {
    const r = C.rates(S), slow = C.slowest(S) === st, n = C.used(S, st), q = C.STEPS[st], us = C.UNITS.filter(u => u.st === st), l = us.filter(u => C.known(S, u) && (C.count(S, u.id) || C.room(S, u.id))).map(u => { const d = C.deal(S, u.id); return [u.id, d ? d.cost : 1e300, () => unit(u)]; });
    for (const u of us) if (C.count(S, u.id) && C.upReady(S, u.id)) l.push(["up" + u.id, C.upPrice(S, u.id), () => up(u)]); const own = [], leaf = []; if (!st) for (const t of C.nextTools(S)) (t.leaf ? leaf : own).push([t.id, t.cost, () => thing(t, "tool:" + t.id, t.leaf ? `<br>All your oil sells for 10% more.` : t.net ? "" : `<br>Every picker is 50% faster.`)]);
    if (!st) for (const q of C.nextLevels(S)) own.push(["lv" + q.id, q.cost, () => lifted(q)]);
    return `<div class="sum ${slow ? "slow" : ""}"><b>${big(r[st] * 60, 0)} kg/min ${q.verb}</b><span>${slow ? `The slowest step. More here brings more money.` : `Fast enough for now. What holds you up is ${C.slowest(S) === "you" ? "your trees: too few olives grow. Plant more" : C.STEPS[C.slowest(S)].at}.`}</span><div class="pl" style="grid-template-columns:repeat(${C.places(st)},1fr)" role="img" aria-label="${n} of ${C.places(st)} places taken">${Array.from({ length: C.places(st) }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div><small>${n} of ${C.places(st)} places</small></div>` + (st ? sorted(l) : /* three parts (Samuel, 27 December 2026) */ [["Harvesting tools", own, "own"], ["Cleaning tools", leaf, "leaf"], ["Workers", l, "men"]].map(([h, q, k]) => `<h3>${h}</h3>${q.length ? sorted(q, k) : `<p>You have them all.</p>`}`).join(""));
  }
  function you() {
    const free = C.spots(S).length, k = C.nextLand(S), n = C.trees(S), l = []; if (free) l.push(["plant", C.treePrice(S), () => thing({ id: "plant", name: "Plant a tree", note: `${free} free ${free === 1 ? "place" : "places"}`, cost: C.treePrice(S) }, "plant")]);
    if (k >= 0) l.push(["land", C.landPrice(S), () => thing({ id: "land", name: "A new terrace", note: "Room for 24 more trees", cost: C.landPrice(S) }, "land")]);
    const h = C.hanging(S), full = Math.max(1, C.room_(S)), pc = Math.min(100, Math.round(h / full * 50) * 2), done = C.BRANCHES.filter(k => C.soil(S, k) > 3), slow = C.slowest(S) === "you", most = Math.min(...C.rates(S));
    return `<div class="sum ${slow ? "slow" : ""}"><b>${n === 1 ? "1 tree" : `${n} trees`}: ${big(h, h < 1e3 ? 0 : 1)} of ${big(full, full < 1e3 ? 0 : 1)} kg hang on ${n === 1 ? "it" : "them"}</b><div class="fill" role="img" aria-label="${pc}% full"><i style="width:${pc}%"></i></div><span>${big(C.grows(S) * 60, 0)} kg/min grow. Your farm could sell ${big(most * 60, 0)} kg/min. ${slow ? "Plant more, or make them better below." : "Your trees keep up for now."}</span><small>A tree holds up to ${big(C.crown(S), 0)} kg and is full again after ${S.grove("fast")} seconds. Hit one yourself: about ${euro(C.worth(S, S.full))} for its olives, and the whole farm works up to 3 times as fast for a while.</small></div>` + (free ? "" : `<p>Every place has a tree. A new terrace has room for 24 more.</p>`) + sorted(l.concat(C.nextSoil(S).map(q => ["soil" + q.id, q.cost, () => grown(q)]))) + (done.length ? `<p>Finished: ${done.map(k => GROVE[k].name.toLowerCase()).join(", ")}.</p>` : "");
  }
  /* Samuel's drawing of 26 December 2026: on a phone the page fills the lower part of the screen from side to side, with its name on top and six small pictures at the bottom:
     tree, olive, wheel, drop, wheel, euro. On an iPad or a computer the same page floats on the right as a phone. Folded away, only the six pictures stay */
  const PAGES = ["you", 0, 1, 2, 3, 4], line = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, wheel = line(`<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1.600" fill="currentColor"/><path d="M12 3.500v17M4.600 7.700l14.800 8.600M19.400 7.700L4.600 16.300"/>`);
  const IC = [line(`<path d="M12 21v-9M12 15l-4-3.500M12 13l3.500-3"/><path d="M7.500 14.500A4.500 4.500 0 0 1 5.500 6.800 5.500 5.500 0 0 1 15.800 4.800 4.800 4.800 0 0 1 17 14.300"/>`), line(`<ellipse cx="11" cy="14.500" rx="5" ry="6.300" fill="currentColor"/><path d="M12 8q1-4 3-5M14 6q4-3 7 0-4 3-7 0z"/>`), wheel, line(`<path d="M12 3q6.500 8 6.500 12a6.500 6.500 0 0 1-13 0Q5.500 11 12 3z"/>`), wheel, line(`<path d="M18 6.500A7 7 0 1 0 18 17.500M4 10.500h9M4 13.800h8"/>`)];
  const named = k => k === "you" ? "Planting" : C.STEPS[k].name, page = () => only ? only() : (tab === "you" ? you() : step(tab));
  function draw(fresh) {
    if (el.hidden) return; const h = open ? page() : "", slow = C.slowest(S), r = C.rates(S), nav = PAGES.map((k, i) => `<button data-p="tab:${k}" class="${k === tab && open && !only ? "on" : ""} ${k === slow && !only ? "slow" : ""}" aria-label="${named(k)}" title="${named(k)}" ${only ? "disabled" : ""}>${IC[i]}<small>${k === "you" ? C.trees(S) : big(r[k] * 60, 0)}</small></button>`).join(""), key = tab + open + h + nav; if (key === shown) return;
    shown = key; next.innerHTML = (open ? `<header data-p="off"><h2>${only ? "Your phone" : named(tab)}</h2><button class="x" data-p="off" aria-label="Fold away"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg></button></header><div class="pb">${h}</div>` : "") + (only ? "" : `<nav>${nav}</nav>`); same(el, next.content); if (fresh === "top" && open) el.querySelector(".pb").scrollTop = 0;
  }
  /* open: the page is there. held: keys and controller move through the page and not over the valley */
  let held = false; const kid = () => !!(S.s.story && S.s.story.on);
  function there() { const on = !blocked() && !(kid() && !only); if (el.hidden === on) { el.hidden = !on; shown = ""; } const b = document.body.classList; b.toggle("phoning", on && held); b.toggle("paged", on && open); b.toggle("tabbed", on && !open); }
  function free() { held = false; there(); }
  function show(on, quiet) {
    if (on && blocked()) return; held = on && !by.touch && !quiet; if (on === open) return there(); open = on; calm = -1e9; shown = ""; there(); if (on) c.opened(); draw(true); if (!quiet) play(on ? "up" : "knock"); if (on && !only) look(tab);
  }
  let hit = null; const no = () => { play("knock"); /* you see that the tap arrived, and what is missing */ if (hit && hit.classList.contains("far")) { const x = +hit.dataset.x - S.s.money; hit.animate([{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "none" }], { duration: 170 }); if (x > 0) c.tell(`You need ${euro(Math.ceil(x))} more.`); } }, bump = () => { shown = ""; draw(true); };
  const DO = {
    kid: id => lesson && lesson(id),
    off: () => show(false), tab: k => { k = k === "you" ? k : +k; if (open && k === tab) return show(false); tab = k; more = ""; calm = -1e9; if (!open) return show(true); draw("top"); play("up"); look(tab); }, more: id => { more = more === id ? "" : id; draw(); },
    buy: id => { const d = C.buy(S, id); if (!d) return no(); play("sell"); look(tab); bump(); }, sell: id => { if (C.sell(S, id)) play("sell"); if (!C.count(S, id)) more = ""; bump(); }, up: id => { if (!C.upgrade(S, id)) return no(); play("award"); look(tab); bump(); },
    soil: id => { if (!C.better(S, id)) return no(); play("award"); look("you"); bump(); }, lv: id => { if (!C.levelUp(S, id)) return no(); play("award"); bump(); }, tool: id => { if (!C.tool(S, id)) return no(); play("award"); c.got && c.got(id); bump(); }, plant: () => { const i = C.plant(S); if (i < 0) return no(); play("rustle"); look("you"); bump(); }, land: () => { const k = C.land(S); if (k < 0) return no(); play("award"); look("you"); bump(); }
  };
  const act = b => { if (!b || b.disabled) return; hit = b; const go = b.dataset.p.startsWith("tab") || b.dataset.p === "off"; if (!go) calm = performance.now(); const [k, a, o] = b.dataset.p.split(":"); DO[k](a, o); };
  /* fingers: a tab answers the moment it is touched, a button when the finger leaves it without having scrolled. Safari on the iPhone leaves the click out when something on the page changes between touch and lift,
     and here the numbers change all the time (Samuel, 26 December 2026: "tapping on the tab bar doesn't work"). So the click only counts for the mouse and the keyboard */
  let tip = null, tipped = -1e9; el.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") return; const b = e.target.closest("[data-p]"); tip = null; tipped = e.timeStamp; if (!b) return; if (b.closest("nav")) return act(b); tip = { id: e.pointerId, p: b.dataset.p, x: e.clientX, y: e.clientY }; });
  addEventListener("pointerup", e => { if (!tip || tip.id !== e.pointerId) return; const t = tip; tip = null; tipped = e.timeStamp; if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 14) act([...el.querySelectorAll("[data-p]")].find(b => b.dataset.p === t.p)); });
  addEventListener("pointercancel", () => { tip = null; });
  el.addEventListener("click", e => { if (e.detail && e.timeStamp - tipped < 900) return; act(e.target.closest("[data-p]")); });

  return {
    get open() { return open && held; }, get up() { return open && !el.hidden; }, free, get tab() { return tab; }, show, page: k => { tab = k; shown = ""; calm = -1e9; }, call: () => {}, draw: () => bump(), icons: shots, /* the story: a page with only what you can buy now. l: [{ id, name, note, cost }], got(id) when one is bought */
    lesson(title, l, got) { if (!l) { only = null; shown = ""; there(); return; } const own = {}; tab = "you"; shown = ""; only = () => `<div class="sum"><b>${title}</b><span>You have ${euro(S.s.money)}</span></div>` + l.map(q => `<div class="un"><span class="ic">${pic(q.pic || q.id)}</span><span class="tx"><b>${q.name}</b><small>${q.note}</small></span>${own[q.id] ? `<span class="full">Yours</span>` : cost(q.cost, "kid:" + q.id, true)}</div>`).join(""); lesson = id => { const q = l.find(q => q.id === id); if (!q || own[id] || !can(q.cost)) return no(); own[id] = 1; S.pay("invest", q.cost, q.name); if (C.UNIT[id]) { const c_ = S.s.click; c_.n[id] = C.count(S, id) + 1; c_.b[id] = C.bought(S, id) + 1; S.on("unit", { id }); } play("sell"); got(id, l.every(q => own[q.id])); look(q.at === undefined ? C.UNIT[id].st : q.at); bump(); }; open = true; there(); draw(true); play("note"); },
    /* a few times a second */
    step() { there(); draw(); }
  };
}
