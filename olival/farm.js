/* Olival: the Farm page, the first page of the notebook and of the smartphone. What you earn an hour, the steps from the tree to the customer,
   and under every step what makes it bigger, to buy with one press from wherever you are (Samuel, 25 December 2026: "a 3D cookie clicker").
   What can be bought and what it brings stands in goods.js, how the farm runs in advice.js. */
import { flow, waiting, why, income } from "./advice.js?v=227";
import { goods, best } from "./goods.js?v=227";
import { SHAKERS, FOLK } from "./sim.js?v=227";

/* money an hour: small sums with ten cents, so that every new tree shows. A farm that has not begun to earn stands at 0, not in the red */
export const hourly = x => x > -1 && x < .05 ? "€0" : `${x < -.05 ? "−" : "+"}€${Math.abs(x) < 9.95 ? Math.abs(x).toFixed(1) : Math.round(Math.abs(x)).toLocaleString("en")}`;
const NOTE = { sensors: "All trees ripen an eighth faster", nets: "Your pickers finish a tree sooner", robot: "Shakes trees from five to eleven at night", drone: "Flies full buckets to the crates", coop: "Takes all you bring, keeps 28% of the oil", press: "Never full, and you keep all the oil", shop: "More people come to the square" };
/* after buying: the income runs up to its new value with what was added beside it, and the row that was bought lights up. The pages are written anew
   all the time, so it looks up its places in every frame instead of holding on to them */
let run = 0;
export function cheer(id, from, to) {
  const t0 = performance.now(), me = ++run, gain = to - from;
  const frame = () => {
    const t = performance.now() - t0, k = Math.min(1, t / 700), over = t > 1700; if (me !== run) return;
    for (const p of document.querySelectorAll(".inc")) {
      const b = p.querySelector("b"), old = p.querySelector("em"); b.textContent = hourly(from + gain * (1 - (1 - k) ** 3)); p.classList.toggle("bad", from + gain * k < -1);
      if (over) { if (old) old.remove(); } else if (!old && Math.abs(gain) >= .05) { const e = document.createElement("em"); e.textContent = hourly(gain); e.style.animationDelay = `-${t.toFixed(0)}ms`; b.after(e); }
    }
    for (const b of document.querySelectorAll(`[data-a^="buy:${id}:"]`)) { const r = b.closest(".buyrow"); if (over) r.classList.remove("got"); else if (!r.classList.contains("got")) { r.style.setProperty("--at", `-${t.toFixed(0)}ms`); r.classList.add("got"); } }
    if (!over) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
export function farm({ S, eur, esc }) {
  const n0 = x => x < .6 ? "0" : String(Math.max(1, Math.round(x)));
  /* one thing to buy: how many you have, what it is, what it brings, and the button with the price */
  function row(q, f, top) {
    const s = S.s, w = q.who, wage = w ? w.wage * S.tough() : 0, few = q.price > 0 ? Math.min(1, Math.max(0, s.money / q.price)) : 1;
    const small = q.no ? q.no : w ? `${esc(w.name)}, ${FOLK[w.kind].name.toLowerCase()}, ${eur(wage)} a day` : q.id === "tree" ? `${q.left} free ${q.left === 1 ? "place" : "places"}` : q.id === "terrace" ? "Room for 12 trees" : q.id === "shaker" ? `You hit ${SHAKERS[q.kind - 1].x} times faster` : q.cap ? `${q.cap} kg in one trip` : q.crowd ? `About ${q.crowd} bottles a day${q.id === "health" || !q.price ? "" : ". Free if you go there and talk"}` : NOTE[q.id] || (q.day > .05 ? `${eur(q.day)} a day to keep` : "");
    const gain = q.gain / 24, g = gain >= .05 ? `<em>${hourly(gain)} an hour</em>` : q.no || q.price === null || q.step === "trees" || q.id === "shaker" || q.crowd ? "" : `<em class="q">Not needed yet</em>`;
    const btn = (n, x, t) => `<button class="btn buy ${few < 1 ? "far" : ""}" style="--f:${(few * 100).toFixed(0)}%" data-a="buy:${q.id}:${n}" ${q.no || s.money < x ? "disabled" : ""}>${t}</button>`;
    return `<div class="buyrow ${top ? "top" : q.gain > 0 ? "" : "wait"}"><i>${q.have || ""}</i><span><b>${esc(q.name)}</b>${small ? `<small>${small}</small>` : ""}${g}</span><div>${btn(1, q.price, q.price ? eur(q.price, 0) : q.price === null ? "Full" : w ? "Hire" : "Start")}${q.all && s.money >= q.unit * 2 ? (() => { const n = Math.min(q.all, Math.floor(s.money / q.unit)); return btn(n, q.unit * n, `${n} for ${eur(q.unit * n, 0)}`); })() : ""}</div></div>`;
  }
  function page() {
    if (S.s.story && S.s.story.on) return `<h3>The farm</h3><p class="q">It is your father's farm. Once you are grown up, you buy trees, tools and vehicles here and hire people.</p>`;
    const s = S.s, f = flow(S), l = goods(S), b = best(S, l), inc = income(S), show = q => q === b || q.price === null || q.price <= Math.max(700, s.money * 6 + 400) || q.id === "terrace", top = Math.max(f.now * 2.5, 12);
    let h = `<div class="inc ${inc < -1 ? "bad" : ""}"><b>${hourly(inc)}</b><span>an hour<small>wages and upkeep already paid</small></span></div>`;
    if (b) h += `<h3>Best next step</h3>${row(b, f, 1)}`;
    for (const q of f.l) {
      const m = l.filter(g => g.step === q.id && g !== b && show(g)); h += `<h3 class="${q === f.low ? "slow" : ""}">${q.name}${q === f.low ? "<em>Slowest</em>" : ""}<b>${n0(q.cap)} bottles a day</b></h3><i class="bar ${q === f.low ? "slow" : ""}"><u style="width:${Math.max(2, Math.min(100, q.cap / top * 100)).toFixed(0)}%"></u></i><p class="q">${q === f.low ? `${why(S, f)} Now ${waiting(S, q.id)}.` : `Now ${waiting(S, q.id)}.`}</p>` + m.map(g => row(g, f)).join("");
    }
    return h + `<button class="btn quiet" data-a="tab:run">Working hours, ripeness and other settings</button>`;
  }
  return { page };
}
