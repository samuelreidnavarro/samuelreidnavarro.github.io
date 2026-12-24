/* Olival: the page where you decide where the oil goes (Samuel, 24 December 2026: "a stock at each selling point, a demand", "like a slider",
   "like a board or something", "or maybe on the phone"). The board on the farm and the smartphone show the same page and can change it,
   the notebook only shows it. Every place has the same four things in the same order: shelf, customers, price, share. */
import { OUT, DAY, KEEP, SLIDERS } from "./sim.js?v=203";

export const SELLS = { market: "Stall on the square", super: "Supermarket", city: "Oil merchant in the city" };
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
  /* a: how a button calls back ("data-a" in the notebook and on the board, "data-p" on the phone). ro: only to look at */
  function page(a, ro) {
    const s = S.s, by = S.page.by || {}, miss = S.page.miss || {}, o = s.order, btn = (k, t, c = "", no) => `<button class="btn ${c}" ${a}="sale:${k}" ${no ? "disabled" : ""}>${t}</button>`, range = k => ro ? `<div class="kv"><span>Share of your oil</span><b>${part(k)}</b></div>` : `<label class="sl"><span>${k === "keep" ? "Kept back" : "Share of your oil"}<b data-share-v="${k}">${part(k)}</b></span><input type="range" data-share="${k}" min="0" max="100" step="5" value="${Math.round(S.shares()[k] * 100)}"></label>`;
    let h = "";
    if (o && !o.done) h += `<div class="sale order"><div class="sh"><b>${bottles(Math.ceil(o.n - .01))} for ${esc(o.name)}</b><em>${left(o)} left</em></div><p>${eur(o.price)} each${S.tip(o) > 1 ? ", a fifth more if they come soon" : ""}. ${esc(news())}</p>${ro ? "" : o.send ? btn("send:0", "Do not send anybody", "quiet") : btn("send:1", "Send a driver", "", !["ready", "short"].includes(S.orderNews()[0]))}</div>`;
    for (const k of OUT) {
      const m = S.shelf(k), on = S.isOpen(k), want = Math.round(S.demand(k)), f = Math.min(1, m.stock / Math.max(1, S.aim(k))), [txt, c] = needs(k), b = S.busy(k), p = S.price(k), [lo, hi] = SLIDERS.price, u = S.usual(k);
      h += `<div class="sale ${on ? "" : "off"}"><div class="sh"><b>${SELLS[k]}</b>${on && b > 1.2 ? "<em>Busy today</em>" : on && b < .8 ? "<em class=\"q\">Quiet today</em>" : ""}${ro ? `<em class="q">${on ? "Open" : "Closed"}</em>` : `<button class="sw" ${a}="sale:open:${k}" role="switch" aria-checked="${on}" aria-label="${SELLS[k]} open"><i></i>${on ? "Open" : "Closed"}</button>`}</div>`;
      if (on || m.stock >= 1) h += `<i class="bar ${f < .15 ? "low" : ""}"><u style="width:${(f * 100).toFixed(0)}%"></u></i><div class="nums"><span><b>${n0(m.stock)}</b> on the shelf</span>${on ? `<span>customers want <b>${want}</b> a day</span>` : ""}</div>`; h += `<p class="${c}">${txt}</p>`;
      if (on) h += `<div class="price"><span>Price${`<small>usual ${eur(Math.round(u * 2) / 2)}</small>`}</span>${ro ? `<b>${eur(p)}</b>` : `<button ${a}="sale:less:${k}" aria-label="Cheaper" ${p <= lo ? "disabled" : ""}>−</button><b>${eur(p)}</b><button ${a}="sale:more:${k}" aria-label="Dearer" ${p >= hi ? "disabled" : ""}>+</button>`}</div>` + range(k) + `<div class="foot"><span>${Math.round(by[k] || 0)} sold today${(miss[k] || 0) >= 1 ? `, ${Math.round(miss[k])} more wanted` : ""}</span>${ro ? "" : btn("rush:" + k, s.rush === k ? "Coming next" : "Bring some now", s.rush === k ? "" : "quiet", S.room(k) < 1)}</div>`;
      h += "</div>";
    }
    h += `<div class="sale"><div class="sh"><b>Reserve for special orders</b></div><div class="nums"><span><b>${n0(s.keep)}</b> of ${KEEP} at the press</span></div><p>Shops never get these. A special order pays far more than a shop.</p>${range("keep")}${ro ? "" : `<div class="foot"><span>Send a driver with every order</span><button class="sw" ${a}="sale:always" role="switch" aria-checked="${!!s.set.always}"><i></i>${s.set.always ? "Yes" : "No"}</button></div>`}</div>`;
    return h;
  }
  /* what a button does; true when something changed */
  function act(k, o) {
    const s = S.s; s.mine.board = 1; if (k === "open") S.setOpen(o, !S.isOpen(o)); else if (k === "less" || k === "more") S.setPrice(o, S.price(o) + (k === "more" ? .5 : -.5)); else if (k === "rush") { s.rush = s.rush === o ? "" : o; if (s.rush) S.lend(); } else if (k === "always") { s.set.always = s.set.always ? 0 : 1; if (s.set.always) S.sendOrder(); } else if (k === "send") return S.sendOrder(+o); else return false; return true;
  }
  /* a share slider moves: the others make room while you look at them */
  function drag(e) {
    const k = e.target.dataset && e.target.dataset.share; if (!k) return; e.target.dataset.busy = 1; S.s.mine.board = 1; S.setShare(k, +e.target.value); const q = S.shares();
    document.querySelectorAll("[data-share]").forEach(n => { if (n !== e.target || +n.value !== Math.round(q[n.dataset.share] * 100)) n.value = Math.round(q[n.dataset.share] * 100); }); document.querySelectorAll("[data-share-v]").forEach(n => { n.textContent = part(n.dataset.shareV); });
  }
  /* the lines on the board itself, big enough to read from the yard */
  const board = () => OUT.map(k => S.isOpen(k) ? [{ market: "Stall", super: "Supermarket", city: "City" }[k], String(n0(S.shelf(k).stock)), String(Math.round(S.demand(k))), eur(S.price(k))] : [{ market: "Stall", super: "Supermarket", city: "City" }[k], "closed", "", ""]).concat([["Reserve", String(n0(S.s.keep)), "", ""]]);
  return { page, act, drag, board, news };
}
