/* Olival: where everybody is and what they do right now, for the notebook and the smartphone. It only shows, nothing here changes what somebody does. */
import { PLACE, VIL, inCity } from "./map.js?v=373";
const NAMES = { house: "Your house", mill: "Mill", coop: "Cooperative", super: "Supermarket", city: "Specialty shop", health: "Pharmacy", garage: "Garage", tools: "Tool shop", stand: "Car dealer", tech: "Robots and drones", cafe: "Internet café", market: "Market", tavern: "Tavern", bank: "Bank", hall: "Mayor" };

const NEAR = { ...NAMES, house: "Your house", load: "The crates", stable: "The stable", shed: "The shed", own: "Your press", family: "The village", blue: "The village", school: "The village", manor: "The village" };
export function report({ S, W, doing }) {
  /* the name of the place where somebody is right now */
  function spot(w) {
    if (w.st === "home") return w.home === "quinta" ? "At your quinta" : "At home in the village";
    const o = w.st === "drive" && W.rides.get(w.ride), x = o ? o.position.x : w.x, z = o ? o.position.z : w.z; if (!o && w.k >= 0) return `Terrace ${w.k + 1}`;
    let best = "", bd = 17; for (const k in NEAR) { const p = PLACE[k]; if (!p || k === "own" && !S.s.ownPress) continue; const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; best = NEAR[k]; } }
    if (best) return best; if (inCity(x, z)) return "In the city"; if (Math.hypot(VIL[0] + 74 - x, VIL[1] - z) < 60) return "In the village"; return Math.hypot(PLACE.load[0] - x, PLACE.load[1] - z) < 45 ? "At your quinta" : "On the road";
  }
  /* where somebody is and what they do changes all the time: only those words are renewed, so that a button never disappears under the finger */
  function live(el) {
    for (const [k, f] of [["at", spot], ["now", doing]]) for (const n of el.querySelectorAll(`[data-${k}]`)) { const w = S.s.workers.find(w => w.id === +n.dataset[k]), t = w ? f(w) : ""; if (n.textContent !== t) n.textContent = t; }
  }
  return { live, spot };
}
