/* Olival: the overview of the farm, the first page of the notebook and of the smartphone: what you sell, what the people cost, and where everybody is.
   It only shows. Nothing here changes what somebody does. */
import { PLACE, VIL, inCity } from "./map.js?v=202";
import { NAMES } from "./chart.js?v=202";
import { flow, waiting, why, advice } from "./advice.js?v=202";
import { JOBS, FOLK, LINE, OUT } from "./sim.js?v=202";

const NEAR = { ...NAMES, house: "Your house", load: "The crates", stable: "The stable", shed: "The shed", own: "Your press", family: "The village", blue: "The village", school: "The village", manor: "The village" };
const SOLD = { market: "The square", super: "Supermarket", city: "City", orders: "Special orders" };

export function report({ S, W, face, doing, esc, eur }) {
  const crew = () => S.s.workers.filter(w => w.name !== "You");
  /* the name of the place where somebody is right now */
  function spot(w) {
    if (w.st === "home") return w.home === "quinta" ? "At your quinta" : "At home in the village";
    const o = w.st === "drive" && W.rides.get(w.ride), x = o ? o.position.x : w.x, z = o ? o.position.z : w.z; if (!o && w.k >= 0) return `Terrace ${w.k + 1}`;
    let best = "", bd = 17; for (const k in NEAR) { const p = PLACE[k]; if (!p || k === "own" && !S.s.ownPress) continue; const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = NEAR[k]; } }
    if (best) return best; if (inCity(x, z)) return "In the city"; if (Math.hypot(VIL[0] + 74 - x, VIL[1] - z) < 60) return "In the village"; return Math.hypot(PLACE.load[0] - x, PLACE.load[1] - z) < 45 ? "At your quinta" : "On the road";
  }
  const tile = (a, b, c = "") => `<div class="${c}"><b>${b}</b><span>${a}</span></div>`, ln = (a, b, small = "") => `<div class="ln wide"><span>${a}${small ? `<small>${small}</small>` : ""}</span><b>${b}</b></div>`;
  /* the whole line from the tree to the customer: how many bottles a day every step can handle. The shortest bar holds up all the others */
  function line() {
    const f = flow(S), top = Math.max(f.now * 2.5, 12), n = x => x < .6 ? "0" : String(Math.max(1, Math.round(x)));
    return `<h3>From tree to customer<b>bottles a day</b></h3><div class="flow">${f.l.map(q => `<div class="${q === f.low ? "slow" : ""}"><span>${q.name}${q === f.low ? "<em>Slowest</em>" : ""}</span><i><u style="width:${Math.max(2, Math.min(100, q.cap / top * 100)).toFixed(0)}%"></u></i><b>${n(q.cap)}</b><small>${waiting(S, q.id)}</small></div>`).join("")}</div><p class="tip"><b>${why(S, f)}</b> ${esc(advice(S, eur).txt)}</p>`;
  }
  function overview(day) {
    const s = S.s, young = s.books.length < 2; if (young) day = "0"; const n = +day, o = n ? S.sums(n) : { ...S.page, n: 1 }, d = o.n || 1, per = n > 1 ? " a day" : "", l = crew(), pay = l.reduce((a, w) => a + S.wage(w), 0), wages = n ? (o.out.wages || 0) / d : pay, made = Object.keys(SOLD).reduce((a, k) => a + (o.in[k] || 0), 0) / d, sold = o.sold / d, oil = Object.values(s.press).reduce((a, m) => a + m.oil, 0);
    const by = LINE.concat(Object.keys(JOBS).filter(j => JOBS[j].kid)).map(j => [j, l.filter(w => w.job === j)]).filter(q => q[1].length);
    let h = (s.story && s.story.on ? "" : line()) + `<div class="seg">${[["0", "Today"], ["1", "Yesterday"], ["6", "Average day"]].map(q => `<button data-a="book:${q[0]}" class="${day === q[0] ? "on" : ""}" ${young && q[0] !== "0" ? "disabled" : ""}>${q[1]}</button>`).join("")}</div>`;
    h += `<div class="tiles">${tile("bottles sold" + per, Math.round(sold))}${tile("earned with oil" + per, eur(made, 0))}${tile("for wages" + (n ? per : " tonight"), eur(wages, 0))}${tile("oil less wages", eur(made - wages, 0), made < wages ? "bad" : "")}</div>`;
    h += `<h3>Sales</h3>` + (Object.keys(SOLD).filter(k => o.in[k]).map(k => ln(SOLD[k], eur(o.in[k] / d))).join("") || `<p class="none">Nothing sold ${n ? "" : "yet "}${n ? "that day" : "today"}.</p>`) + OUT.filter(k => S.isOpen(k)).map(k => ln({ market: "On your stall", super: "In the supermarket", city: "In the city" }[k], `${Math.floor(S.shelf(k).stock + .01)} bottles`, `${Math.round(S.demand(k))} wanted a day`)).join("") + ln("Ready to fetch", `${Math.floor(oil + .01)} bottles`, "at the press") + ln("In the crates", `${Math.round(s.pile)} kg`, "olives for the press");
    h += `<h3>What people cost<b>${eur(pay)} a day</b></h3>` + by.map(([j, q]) => ln(JOBS[j].name, eur(q.reduce((a, w) => a + S.wage(w), 0)), `${q.length} ${q.length === 1 ? "person" : "people"} now`)).join("");
    if (sold >= 1 && wages) h += `<p class="q">Wages are ${eur(wages / sold)} of every bottle ${n ? "you sold" : "sold so far"}.</p>`;
    h += `<h3>Where everybody is<b>${l.length}</b></h3><p class="q">Tap somebody to see them on the map.</p>` + l.map(w => `<button class="pr" data-a="find:person:${w.id}"><img src="${face(w)}" alt=""><span><b>${esc(w.name)}</b><small class="at" data-at="${w.id}"></small><small data-now="${w.id}"></small></span><em>${S.wage(w) ? eur(S.wage(w)) : "free"}<small>${w.kid ? "your child" : FOLK[w.kind].name.toLowerCase()}</small></em></button>`).join("");
    return h;
  }
  /* where somebody is and what they do changes all the time: only those words are renewed, so that a button never disappears under the finger */
  function live(el) {
    for (const [k, f] of [["at", spot], ["now", doing]]) for (const n of el.querySelectorAll(`[data-${k}]`)) { const w = S.s.workers.find(w => w.id === +n.dataset[k]), t = w ? f(w) : ""; if (n.textContent !== t) n.textContent = t; }
  }
  return { overview, live, spot };
}
