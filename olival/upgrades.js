/* Olival: the page with the whole tech tree, reached from the Farm page of the notebook and of the smartphone. Eight branches, and on each what you own (a ripe
   olive), what you could get now (a green one, with its price and the way there) and what comes later (an empty ring, with what it needs first).
   Nothing is bought here, a press leads you to whoever sells it (see farm.js). The branches stand in tech.js, prices and places in goods.js */
import { TREE, TECH } from "./tech.js?v=347";
import { SHOPS, title, cost } from "./goods.js?v=347";
import { BOT, GEAR, SHAKERS, MACH } from "./sim.js?v=347";

const NOTE = { sensors: "All trees ripen an eighth faster", nets: "Two more nets, your pickers finish a tree sooner", robot: "Shakes trees from five to eleven at night", drone: "Flies full buckets to the crates", bees: "A swarm that picks whole trees", ship: "Carries olives and oil, without a driver", phone: "Run the farm from anywhere", sky: "See your whole valley from the air" };
const num = k => +k.slice(-1), base = k => k.replace(/\d$/, "");
export function upgrades({ S, eur, go }) {
  const note = k => TECH[k] ? TECH[k].note : NOTE[k] || (base(k) === "shaker" ? `You hit ${SHAKERS[num(k) - 1].x} times faster` : MACH[num(k) - 1].text);
  const all = TREE.flatMap(b => b[2]), own = () => all.filter(k => S.has4(k)).length;
  /* what the way there is called in ACT.go: the shakers and the machines are always the next one */
  const goal = k => base(k) === "shaker" ? "shaker" : base(k) === "mach" ? "mach" : k;
  function step(k) {
    const have = S.has4(k), need = have ? [] : S.lacking(k), n = BOT[k] ? S.botsOf(k) : 0, more = have && BOT[k] && n < BOT[k].most;
    if (have) return `<li class="own"><span><b>${title(k)}</b>${BOT[k] && BOT[k].most > 1 ? `<small>${n} of ${BOT[k].most}</small>` : ""}</span>${more ? way(k) : ""}</li>`;
    if (need.length) return `<li class="far"><span><b>${title(k)}</b><strong>${eur(cost(k), 0)}</strong><small>First: ${need.map(title).join(", ")}</small></span></li>`;
    return `<li class="now"><span><b>${title(k)}</b><strong class="${cost(k) > S.s.money ? "dear" : ""}">${eur(cost(k), 0)}</strong><small>${note(k)}</small></span>${way(k)}</li>`;
  }
  const way = k => { const id = goal(k), on = go() === id; return `<button class="btn go" data-a="go:${id}" aria-pressed="${on}">${on ? "On my way" : id === "mach" ? S.s.set.press === "own" ? "Your press" : "The mill" : SHOPS[id][1]}</button>`; };
  /* what stands on the Farm page and leads here */
  const door = () => `<button class="btn quiet uptree" data-a="tab:tree">All upgrades<small>${own()} of ${all.length}</small></button>`;
  const page = () => `<button class="btn quiet" data-a="tab:farm">Back to the farm</button>` + TREE.map(([name, text, l]) => `<h3>${name}<b>${l.filter(k => S.has4(k)).length} of ${l.length}</b></h3>${text ? `<p class="q">${text}</p>` : ""}<ol class="uptree">${l.map(step).join("")}</ol>`).join("");
  return { page, door };
}
