/* Olival: the page where you see where the oil goes. By itself it runs alone: your people set the prices and share the bottles out (sim.js, autoSell).
   Whoever wants to decide presses "I decide" and gets a price and a slider for every place (Samuel, 24 and 25 December 2026:
   "I think having the sliders is gonna work", but "very simple"). The notebook, the board on the farm and the smartphone show the same page. */
import { OUT, DAY, KEEP, SLIDERS } from "./sim.js?v=220";
import { DEAL } from "./goods.js?v=220";

export const SELLS = { market: "Market stall", super: "Supermarket", city: "Specialty shop", health: "Pharmacy" };
export const WHERE = { market: "On the village square", super: "By the river, before the bridge", city: "In the city, over the bridge", health: "In the city. Makes creams and capsules of your oil" };
const n0 = x => Math.floor(x + .01), bottles = n => `${n} ${n === 1 ? "bottle" : "bottles"}`;
export function sales({ S, eur, esc }) {
  const left = o => { const h = (o.end - S.s.t) / DAY * 24; return h > 1 ? `${Math.floor(h)} h` : `${Math.max(1, Math.round(h * 60))} min`; };
  const made = () => { const o = S.sums(3); return Math.max(0, o.litres / Math.max(1, o.n)); }, part = o => { const p = S.shares()[o], n = made() * p; return `${Math.round(p * 100)}%${n >= .5 ? `, about ${Math.round(n)} a day` : ""}`; };
  /* what has become of a special order, in one sentence */
  function news() {
    const q = S.orderNews(), o = S.s.order; if (!q) return ""; const [k, a, w] = q;
    return k === "way" ? `${w ? w.name : "Somebody"} takes it there with ${/^The /.test(a.name) ? "the" + a.name.slice(3) : a.name}.` : k === "nobody" ? "Nobody has the job of driving." : k === "short" ? `Only ${bottles(n0(a))} ready at the press.${o.send ? " A driver goes as soon as there are enough." : ""}` : k === "soon" ? "The next free driver takes it." : "There is enough oil at the press.";
  }
  /* what a place needs to sell, and what is missing */
  function needs(o) {
    const s = S.s, w = s.workers.find(w => S.first(w) === "sell") || s.workers.find(w => w.job === "sell" || w.also === "sell"), drive = s.workers.some(w => S.first(w) === "drive" || w.also === "drive" || w.auto); if (!S.isOpen(o)) return ["Closed. Nobody brings bottles here.", ""];
    if (!drive) return ["Nobody has the job of driving, so only you can bring bottles.", "bad"]; if (!S.manned(o)) return ["Somebody has to stand behind the stall. Give a person the job Sells.", "bad"]; const n = Math.round(S.onway(o)); if (S.s.rush === o) return ["The next trip comes here.", "good"]; if (n >= 1) return [`${bottles(n)} on the way.`, "good"];
    if (S.demand(o) < 1) return ["Too dear. Nobody buys at this price.", "bad"]; return [o === "market" ? `Needs a driver, and ${s.house.shop && !w ? "your shopkeeper" : w ? esc(w.name) : "a seller"} behind the stall.` : "Needs only a driver. The shop sells it for you.", ""];
  }
  function page() {
    const s = S.s, auto = !!s.set.auto, by = S.page.by || {}, miss = S.page.miss || {}, o = s.order, btn = (k, t, c = "", no) => `<button class="btn ${c}" data-a="sale:${k}" ${no ? "disabled" : ""}>${t}</button>`, range = k => `<label class="sl"><span>${k === "keep" ? "Kept back" : "Share of your oil"}<b data-share-v="${k}">${part(k)}</b></span><input type="range" data-share="${k}" min="0" max="100" step="5" value="${Math.round(S.shares()[k] * 100)}"></label>`;
    let h = "";
    if (o && !o.done) h += `<div class="sale order"><div class="sh"><b>${bottles(Math.ceil(o.n - .01))} for ${esc(o.name)}</b><em>${left(o)} left</em></div><p>${eur(o.price)} each${S.tip(o) > 1 ? ", a fifth more if they come soon" : ""}. ${esc(news())}</p>${o.send ? btn("send:0", "Do not send anybody", "quiet") : btn("send:1", "Send a driver", "", !["ready", "short"].includes(S.orderNews()[0]))}</div>`;
    h += `<div class="seg two">${[[1, "My people decide"], [0, "I decide"]].map(([v, t]) => `<button data-a="sale:auto:${v}" class="${auto === !!v ? "on" : ""}" aria-pressed="${auto === !!v}">${t}</button>`).join("")}</div><p class="q">${auto ? "They set the prices and share out the bottles so that you earn the most." : "You set the price and the share of every place."}${S.known() > 1.1 ? ` Your oil has a name now: the shops want ${Math.round(S.known() * 100 - 100)}% more than at the beginning.` : ""}</p>`;
    for (const k of OUT) {
      const m = S.shelf(k), on = S.isOpen(k), met = k === "market" || (s.met || {})[k] || k === "health" && s.lab, where = `<small class="where">${WHERE[k]}<button data-a="find:place:${k}">Map</button></small>`;
      if (!on && !met) { const soon = k === "city" ? !s.st.sold : k === "health" && s.st.sold <= 400; h += `<div class="sale off"><div class="sh"><b>${SELLS[k]}</b>${soon ? `<em class="q">${k === "health" ? `after 400 bottles, ${Math.floor(s.st.sold)} so far` : "after your first sale"}</em>` : `<button class="btn buy" data-a="buy:${k}:1" ${s.money < DEAL[k] || k === "health" && !s.label ? "disabled" : ""}>Open for ${eur(DEAL[k], 0)}</button>`}</div>${where}${k === "health" && !s.label ? `<p class="bad">Only for oil without spray.</p>` : ""}</div>`; continue; }
      const want = Math.round(S.demand(k)), f = Math.min(1, m.stock / Math.max(1, S.aim(k))), [txt, c] = needs(k), b = S.busy(k), p = S.price(k), [lo, hi] = SLIDERS.price, u = S.usual(k);
      h += `<div class="sale ${on ? "" : "off"}"><div class="sh"><b>${SELLS[k]}</b>${on && b > 1.2 ? "<em>Busy today</em>" : on && b < .8 ? "<em class=\"q\">Quiet today</em>" : ""}<button class="sw" data-a="sale:open:${k}" role="switch" aria-checked="${on}" aria-label="${SELLS[k]} open"><i></i>${on ? "Open" : "Closed"}</button></div>${where}`;
      if (on || m.stock >= 1) h += `<i class="bar ${f < .15 ? "low" : ""}"><u style="width:${(f * 100).toFixed(0)}%"></u></i><div class="nums"><span><b>${n0(m.stock)}</b> on the shelf</span>${on ? `<span>people want <b>${want}</b> a day</span>` : ""}</div>`; if (!auto || c === "bad" || !on) h += `<p class="${c}">${txt}</p>`;
      const sold = `${Math.round(by[k] || 0)} sold today${(miss[k] || 0) >= 1 ? `, ${Math.round(miss[k])} more wanted` : ""}`;
      if (on && auto) h += `<div class="foot"><span>${sold}</span><b>${eur(p)} each</b></div>`;
      else if (on) h += `<div class="price"><span>Price<small>usual ${eur(Math.round(u * 2) / 2)}</small></span><button data-a="sale:less:${k}" aria-label="Cheaper" ${p <= lo ? "disabled" : ""}>−</button><b>${eur(p)}</b><button data-a="sale:more:${k}" aria-label="Dearer" ${p >= hi ? "disabled" : ""}>+</button></div>` + (OUT.filter(q => S.isOpen(q)).length > 1 ? range(k) : "") + `<div class="foot"><span>${sold}</span>${btn("rush:" + k, s.rush === k ? "Coming next" : "Bring some now", s.rush === k ? "" : "quiet", S.room(k) < 1)}</div>`;
      h += "</div>";
    }
    return h + `<div class="sale"><div class="sh"><b>Special orders</b><button class="sw" data-a="sale:always" role="switch" aria-checked="${!!s.set.always}"><i></i>${s.set.always ? "Drivers go" : "Only you"}</button></div><p>Once a day somebody pays far more than a shop. ${bottles(n0(s.keep))} of ${KEEP} kept back for them at the press.</p>${auto ? "" : range("keep")}</div>`;
  }
  /* what a button does; true when something changed */
  function act(k, o) {
    const s = S.s; s.mine.board = 1; if (k === "auto") { s.set.auto = +o; if (+o) S.autoSell(); } else if (k === "open") S.setOpen(o, !S.isOpen(o)); else if (k === "less" || k === "more") S.setPrice(o, S.price(o) + (k === "more" ? .5 : -.5)); else if (k === "rush") { s.rush = s.rush === o ? "" : o; if (s.rush) S.lend(); } else if (k === "always") { s.set.always = s.set.always ? 0 : 1; if (s.set.always) S.sendOrder(); } else if (k === "send") return S.sendOrder(+o); else return false; return true;
  }
  /* a share slider moves: the others make room while you look at them */
  function drag(e) {
    const k = e.target.dataset && e.target.dataset.share; if (!k) return; e.target.dataset.busy = 1; S.s.mine.board = 1; S.setShare(k, +e.target.value); const q = S.shares();
    document.querySelectorAll("[data-share]").forEach(n => { if (n !== e.target || +n.value !== Math.round(q[n.dataset.share] * 100)) n.value = Math.round(q[n.dataset.share] * 100); }); document.querySelectorAll("[data-share-v]").forEach(n => { n.textContent = part(n.dataset.shareV); });
  }
  /* the lines on the board itself, big enough to read from the yard */
  const board = () => OUT.filter(k => S.isOpen(k)).map(k => [SELLS[k], String(n0(S.shelf(k).stock)), String(Math.round(S.demand(k))), eur(S.price(k))]);
  return { page, act, drag, board, news };
}
