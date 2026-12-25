/* Olival: the Farm page, the first page of the notebook and of the smartphone. What you earn an hour, the steps from the tree to the customer, and
   under every step what would make it bigger, what it costs and where to get it. Nothing is bought here: a press leads you to the shop or to the person,
   because the farm is a place and not a menu (Samuel, 25 December 2026). Only people who already work for you can be sent from here.
   What there is and what it brings stands in goods.js, how the farm runs in advice.js. */
import { flow, waiting, why, income } from "./advice.js?v=344";
import { goods, best, spare, called, SHOPS } from "./goods.js?v=344";
import { TECH, SHAKERS, FOLK, MACH } from "./sim.js?v=344";

/* money an hour: small sums with ten cents, so that every new tree shows. A farm that has not begun to earn stands at 0, not in the red */
export const hourly = x => x > -1 && x < .05 ? "€0" : `${x < -.05 ? "−" : "+"}€${Math.abs(x) < 9.95 ? Math.abs(x).toFixed(1) : Math.round(Math.abs(x)).toLocaleString("en")}`;
const NOTE = { sensors: "All trees ripen an eighth faster", nets: "Your pickers finish a tree sooner", robot: "Shakes trees from five to eleven at night", drone: "Flies full buckets to the crates", coop: "Takes all you bring, keeps 28% of the oil", press: "Never full, and you keep all the oil", shop: "More people come to the square", ship: "Olives to the press, oil to the shops, no driver", bees: "They pick whole trees and carry them up", phone: "Opens the way to your own web shop" };
export function farm({ S, eur, esc, go, door }) {
  const n0 = x => x < .6 ? "0" : String(Math.max(1, Math.round(x)));
  const PIN = `<svg viewBox="0 0 16 20" width="11" height="14" aria-hidden="true"><path d="M8 0a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.600A2.600 2.600 0 1 1 8 4.400a2.600 2.600 0 0 1 0 5.200z" fill="currentColor"/></svg>`;
  /* one thing the farm could have: how many there are, what it is, what it costs and brings, and the button that leads you there */
  function row(q, top) {
    const s = S.s, w = q.who, wage = w ? w.wage * S.tough() : 0, dear = q.price > s.money, on = go() === q.id;
    const what = q.no ? q.no : w && !SHOPS[q.id] ? `${esc(w.name)}, ${FOLK[w.kind].name.toLowerCase()}, ${eur(wage)} a day` : q.id === "tree" ? `${q.left} free ${q.left === 1 ? "place" : "places"}` : q.id === "terrace" ? "Room for 12 trees" : q.id === "shaker" ? `You hit ${SHAKERS[q.kind - 1].x} times faster` : q.cap ? `${q.cap} kg in one trip` : q.crowd ? `About ${q.crowd} bottles a day` : q.mill ? MACH[S.s.press[s.set.press].up || 0].text : NOTE[q.id] || (TECH[q.id] || {}).note || "";
    const gain = q.gain / 24, g = gain >= .05 ? `<em>${hourly(gain)} an hour</em>` : q.no || q.price === null || q.step === "trees" || q.id === "shaker" || q.own || q.id === "phone" || q.crowd ? "" : `<em class="q">${q.id === "presser" && !q.have ? "Your press waits for somebody" : "Not needed yet"}</em>`;
    const place = q.id === "tree" ? "Free place" : q.mill ? q.mill === "own" ? "Your press" : "The mill" : SHOPS[q.id] ? SHOPS[q.id][1] : w ? w.town ? "In the city" : "Village" : "";
    const btn = q.no || !place ? "" : `<button class="btn go ${on ? "on" : ""}" data-a="go:${q.id}" aria-pressed="${on}">${PIN}${on ? "On my way" : place}</button>`;
    let send = ""; if (q.id === "tree") { const p = S.planter(), b = p ? null : S.sender(); send = p ? `<small>${esc(p.name)} plants them</small>` : b ? `<button class="btn go send" data-a="plantall:${b.id}">Send ${esc(called(b))}</button>` : ""; }
    if (q.job && !q.no) { const p = q.gain > 0 && spare(S, q.job); if (p) send = `<button class="btn go send" data-a="sendto:${p.w.id}:${q.job}">Send ${esc(called(p.w))}</button>`; }
    return `<div class="buyrow ${top ? "top" : q.gain > 0 ? "" : "wait"}"><i>${q.have || ""}</i><span><b>${esc(q.name)}</b>${q.price ? `<strong class="${dear ? "dear" : ""}">${eur(q.price, 0)}</strong>` : ""}${what ? `<small>${what}</small>` : ""}${g}</span><div>${btn}${send}</div></div>`;
  }
  function page() {
    if (S.s.story && S.s.story.on) return `<h3>The farm</h3><p class="q">It is your father's farm. Once you are grown up, you see here how it runs and what would make it bigger.</p>`;
    const s = S.s, f = flow(S), l = goods(S), b = best(S, l), inc = income(S), show = q => q === b || q.price === null || q.price <= Math.max(700, s.money * 6 + 400) || q.id === "terrace", top = Math.max(f.now * 2.5, 12);
    let h = `<div class="inc ${inc < -1 ? "bad" : ""}"><b>${hourly(inc)}</b><span>an hour<small>wages and upkeep already paid</small></span></div>`;
    if (b) h += `<h3>Best next step</h3>${row(b, 1)}`; h += door();
    for (const q of f.l) {
      const m = l.filter(g => g.step === q.id && g !== b && show(g)); h += `<h3 class="${q === f.low ? "slow" : ""}">${q.name}${q === f.low ? "<em>Slowest</em>" : ""}<b>${n0(q.cap)} bottles a day</b></h3><i class="bar ${q === f.low ? "slow" : ""}"><u style="width:${Math.max(2, Math.min(100, q.cap / top * 100)).toFixed(0)}%"></u></i><p class="q">${q === f.low ? `${why(S, f)} Now ${waiting(S, q.id)}.` : `Now ${waiting(S, q.id)}.`}</p>` + m.map(g => row(g)).join("");
    }
    return h + `<button class="btn quiet" data-a="tab:run">Working hours, ripeness and other settings</button>`;
  }
  return { page };
}
