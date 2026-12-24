/* Olival: the smartphone. With it you call people, share out the work and see your vehicles from wherever you are.
   Calling somebody opens the same talk as standing in front of them (walk.js), so every button lies in its usual place. */
import { JOBS, LINE, RIDE } from "./sim.js?v=205";
import { by } from "./input.js?v=205";

const TABS = { all: "Farm", crew: "People", jobs: "Jobs", sales: "Sales", farm: "Vehicles" };
export function phone(c) {
  const { S, $, play, face, ridePic, doing, riding, esc, call, hhmm, blocked } = c, el = $("phone"), btn = $("pb"), badge = btn.querySelector("b");
  let open = false, tab = "crew", job = "pick", second = 0, shown = "", down = false;
  const crew = () => S.s.workers.filter(w => w.name !== "You"), waits = w => S.waits(w);
  const dots = (w, j) => { const n = Math.round(w.skill[JOBS[j].skill]); return `<i class="dots">${"●".repeat(n)}${"○".repeat(5 - n)}</i>`; };
  const does = w => w.auto ? `Auto<small>now ${JOBS[w.job].name.toLowerCase()}</small>` : `${JOBS[S.first(w)].name}${w.also ? `<small>then ${JOBS[w.also].name.toLowerCase()}</small>` : ""}`;
  const PAGE = {
    sales: () => c.shops.page("data-p"),
    all: () => c.view.overview(c.day()),
    crew() {
      const l = crew(), n = l.filter(waits).length, idle = l.filter(w => waits(w) && !w.auto && w.st !== "nap").length;
      return `<p>${n ? `${n} of ${l.length} ${n === 1 ? "has" : "have"} nothing to do right now.` : `${by.pad ? "Choose" : by.touch ? "Tap" : "Click"} somebody to call them.`}</p>${idle ? `<button class="btn wide" data-p="find:0">Set ${idle === 1 ? "this one" : `these ${idle}`} to Auto<small>They find useful work alone</small></button>` : ""}` + l.map(w => `<button class="pr" data-p="call:${w.id}"><img src="${face(w)}" alt=""><span><b>${esc(w.name)}</b><small data-now="${w.id}" class="${waits(w) ? "bad" : ""}"></small></span><em>${does(w)}</em></button>`).join("");
    },
    jobs() {
      const l = crew(), first = j => S.crew(j).first, also = j => S.crew(j).also;
      const room = { drive: `You have ${S.s.rides.length} ${S.s.rides.length === 1 ? "thing" : "things"} to drive.`, sell: `You have ${S.s.market.stalls} ${S.s.market.stalls === 1 ? "stall, for one seller" : "stalls, one seller each"}.`, plant: `${S.places0()} free ${S.places0() === 1 ? "place" : "places"} on your terraces.`, press: S.s.ownPress ? "At your own press." : "Helps Senhor Albano at the mill." }[job] || "";
      return `<div class="pj">${LINE.map(j => `<button data-p="job:${j}" class="${j === job ? "on" : ""}" aria-pressed="${j === job}"><b>${first(j)}</b>${JOBS[j].name}</button>`).join("")}<button data-p="job:auto" class="two ${job === "auto" ? "on" : ""}" aria-pressed="${job === "auto"}"><b>${first("auto")}</b>Auto</button></div><div class="seg"><button data-p="kind:0" class="${second ? "" : "on"}">First job</button><button data-p="kind:1" ${job === "auto" ? "disabled" : ""} class="${second ? "on" : ""}">Second job</button></div>
        <p>${second ? `${also(job)} ${also(job) === 1 ? "person does" : "people do"} this when their first job is done. ${by.pad ? "Choose" : by.touch ? "Tap" : "Click"} to add or remove.` : job === "auto" ? `Whoever is on Auto finds the most useful work alone. ${by.pad ? "Choose" : by.touch ? "Tap" : "Click"} to add or remove.` : `${by.pad ? "Choose" : by.touch ? "Tap" : "Click"} somebody to make this their first job. ${room}`}</p>` + l.map(w => {
          const one = S.first(w), on = job === "auto" ? !!w.auto : second ? w.also === job : one === job && !w.auto, no = second && (w.auto || one === job || JOBS[one].kid);
          return `<button class="pr ${on ? "on" : ""}" data-p="give:${w.id}" aria-pressed="${on}" ${no ? "disabled" : ""}><img src="${face(w)}" alt=""><span><b>${esc(w.name)}</b><small>${job === "auto" ? `<u data-now="${w.id}"></u>` : dots(w, job)}</small></span><em>${does(w)}</em></button>`;
        }).join("");
    },
    farm() {
      const s = S.s, oil = Object.values(s.press).reduce((a, m) => a + m.oil, 0), kg = Object.values(s.press).reduce((a, m) => a + m.kg, 0), kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
      return kv("In the crates", Math.round(s.pile) + " kg") + kv("At the press", `${Math.round(kg)} kg, ${Math.floor(oil + .01)} bottles ready`) + kv("On the stall", Math.floor(s.market.stock + .01) + " bottles") + s.rides.map(r => {
        const w = r.by > 0 && s.workers.find(w => w.id === r.by), mine = r.by === -7, kept = !!r.lock || !!(r.mine && S.kept(r));
        return `<div class="pr"><img src="${ridePic(r.kind)}" alt=""><span><b>${esc(r.name)}</b><small data-ride="${r.id}"></small></span>${w ? `<button class="btn quiet" data-p="call:${w.id}">Call ${esc(w.name.split(" ")[0])}</button>` : mine ? `<em>You have it</em>` : `<button class="btn ${kept ? "" : "quiet"}" data-p="${kept ? "share" : "keep"}:${r.id}">${kept ? "Let them use it" : "Keep for me"}</button>`}</div>`;
      }).join("");
    }
  };
  /* what somebody does right now changes all the time: only that text is renewed, so that a button never disappears under the finger */
  function live() {
    c.view.live(el);
    for (const n of el.querySelectorAll("[data-now]")) { const w = S.s.workers.find(w => w.id === +n.dataset.now), t = w ? doing(w) : ""; if (n.textContent !== t) n.textContent = t; }
    for (const n of el.querySelectorAll("[data-ride]")) { const r = S.s.rides.find(r => r.id === +n.dataset.ride), t = r ? riding(r) : ""; if (n.textContent !== t) n.textContent = t; }
    const k = el.querySelector(".pt"); if (k) k.textContent = hhmm(S.hour - S.hour % (1 / 6));
  }
  function draw(fresh) {
    if (!open || down && !fresh) return; const h = PAGE[tab](), key = tab + h;
    if (key !== shown) { shown = key; const b = el.querySelector(".pb"), y = b && !fresh ? b.scrollTop : 0; el.innerHTML = `<header><span class="pt"></span><b>${TABS[tab]}</b><button class="x" data-p="off" aria-label="Put the phone away">×</button></header><div class="pb">${h}</div><nav>${Object.keys(TABS).map(k => `<button data-p="tab:${k}" class="${k === tab ? "on" : ""}">${TABS[k]}</button>`).join("")}</nav>`; el.querySelector(".pb").scrollTop = y; }
    live();
  }
  function show(on) {
    if (on && (!S.s.phone || blocked())) return; if (on === open) return; open = on; down = false; shown = ""; el.hidden = !on; document.body.classList.toggle("phoning", on); if (on) { c.opened(); draw(true); }
  }
  const DO = {
    sale: (k, o) => { play(c.shops.act(k, o) ? "up" : "no"); draw(); }, off: () => show(false), tab: k => { tab = k; draw(true); }, job: j => { job = j; if (j === "auto") second = 0; draw(); }, kind: k => { second = +k; draw(); },
    call: id => { show(false); play("ring"); call(+id); },
    give: id => { const w = S.s.workers.find(w => w.id === +id); if (!w) return; if (job === "auto") S.setJob(w.id, w.auto ? w.job : "auto"); else if (second) S.setAlso(w.id, w.also === job ? "" : job); else if (w.auto || S.first(w) !== job) S.setJob(w.id, job); else return; play("up"); draw(); },
    find: () => { for (const w of crew()) if (waits(w) && w.st !== "nap") S.setAuto(w.id); play("up"); draw(); },
    keep: id => { const r = S.s.rides.find(r => r.id === +id); if (r && r.by <= 0 && r.by !== -7) { r.lock = 1; r.mine = 1; play("up"); draw(); } },
    share: id => { const r = S.s.rides.find(r => r.id === +id); if (r && r.by <= 0 && S.shareRide(r)) { play("up"); draw(); } }
  };
  el.addEventListener("click", e => { down = false; const b = e.target.closest("[data-p]"); if (!b || b.disabled) return; const [k, a, o] = b.dataset.p.split(":"); DO[k](a, o); });
  el.addEventListener("pointerdown", () => { down = true; }); for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { setTimeout(() => { down = false; }, 60); });
  btn.onclick = () => { show(!open); btn.blur(); };
  return {
    get open() { return open; }, show, page: k => { tab = k; }, call: id => { if (S.s.phone && !blocked()) DO.call(id); },
    /* a few times a second: the button with the number of people who stand around, and the page that is open */
    step() { const n = S.s.phone ? crew().filter(waits).length : 0, t = n ? String(n) : ""; btn.hidden = !S.s.phone; if (badge.textContent !== t) { badge.textContent = t; badge.hidden = !n; btn.setAttribute("aria-label", n ? `Phone, ${n} with nothing to do` : "Phone"); } draw(); }
  };
}
