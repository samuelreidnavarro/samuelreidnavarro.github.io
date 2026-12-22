/* Olival: two pieces of work you can do yourself. Pressing: keep the stones turning, then hold the pressure.
   Selling: people come to your stall, make an offer, and you decide how far you go. */
import * as M from "./people.js?v=26";
import { VIL, height } from "./map.js?v=26";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = l => l[Math.floor(Math.random() * l.length)], half = x => Math.round(x * 2) / 2;

/* ---- at the press ---- */
export function pressing(c, k, body) {
  const { S, W, play, eur, btn } = c, room = W.rooms[k === "own" ? "own" : "mill"], P = room.press.userData, [mx, mz] = [room.press.position.x, room.press.position.z], tall = W.w < W.h;
  const g = { body, k: "press", phase: "grind", t: 0, v: .25, f: 0, good: [0, 0], burst: 0, hold: false, kg: 0, fast: false };
  const place = (lx, lz, tx, tz) => { const [x, z] = room.world(lx, lz), [ax, az] = room.world(tx, tz); body.position.set(x, room.y + .05, z); body.rotation.set(0, Math.atan2(ax - x, az - z), 0); body.userData.left = [x, z]; };
  const shot = (lx, ly, lz, ax, ay, az) => { const a = room.world(lx, lz), b = room.world(ax, az); W.shot = { ...(W.shot || {}), from: [a[0], room.y + ly, a[1]], at: [b[0], room.y + ay, b[1]], room: room.id }; };
  function begin() { Object.assign(g, { phase: "grind", t: 0, v: .25, f: 0, good: [0, 0], burst: 0, hold: false, ui: "", kg: Math.min(60, S.s.press[k].kg), out: null }); room.busy = true; /* nobody else stands in your way */ W.alone = o => room.holds(o.position.x, o.position.z, .6); place(mx - .2, mz + 2, mx, mz); shot(mx + .6, 3.1, mz + (tall ? 8.6 : 6.6), mx + .15, tall ? .5 : 1, mz); }
  const band = () => g.phase === "grind" ? [.62, .13] : [.4 + .36 * clamp(g.t / 13, 0, 1) + .09 * Math.sin(g.t * 1.25) + .04 * Math.sin(g.t * 2.9), .105 - .03 * clamp(g.t / 16, 0, 1)];
  g.down = () => { g.hold = true; if (g.phase === "grind") { g.v = Math.min(1, g.v + .15); play("knock"); } }; g.up = () => { g.hold = false; };
  g.step = (dt, t) => {
    if (g.phase === "done") { P.set(dt, 0, .2, 1, 0); M.pose(body, M.stand(t, body), Math.min(1, dt * 8)); return; } g.t += dt; const [m, w] = band(), x = g.phase === "grind" ? g.v : g.f, inside = Math.abs(x - m) < w;
    if (g.phase === "grind") {
      g.v *= Math.exp(-dt * .62); g.good[0] += inside ? dt / 10 : 0; P.set(dt, g.v * 1.6, 0, 0, 0); const p = M.toil(body, t * (.6 + g.v)); M.pose(body, p, Math.min(1, dt * 9)); g.snd = (g.snd || 0) - dt * g.v; if (g.snd < 0) { g.snd = .4; play("grind"); }
      if (g.t > 10) { g.phase = "press"; g.t = 0; g.hold = false; place(mx + 1.55, mz + 1.15, mx + 2.9, mz); shot(mx + 3.5, 2.7, mz + (tall ? 8 : 6), mx + 2.7, tall ? .7 : 1.25, mz); play("press"); }
    } else {
      if (g.burst > 0) { g.burst -= dt; g.f = Math.max(0, g.f - dt * 1.6); } else { g.f = clamp(g.f + (g.hold ? .44 : -.36) * dt, 0, 1); if (g.f > .985) { g.burst = 1.3; g.oops = (g.oops || 0) + 1; play("whack"); c.say("A mat burst. Too much pressure."); } }
      g.good[1] += inside ? dt / 16 : 0; P.set(dt, 0, g.f, clamp(g.t / 16, 0, 1) * .98, g.burst > 0 ? 0 : inside ? 1 : g.f * .45); const p = M.toil(body, t * (g.hold ? 1.5 : .2)); p[11] += .32; p[14] += .32; M.pose(body, p, Math.min(1, dt * 9)); if (g.hold && (g.snd = (g.snd || 0) - dt) < 0) { g.snd = .36; play("creak"); }
      if (g.t > 16) { const s = clamp(.34 * Math.min(1, g.good[0] / .75) + .66 * Math.min(1, g.good[1] / .72) - (g.oops || 0) * .06, 0, 1); g.score = s; g.out = S.pressBy(k, 60, s); g.oops = 0; g.phase = "done"; W.beat = 0; play("award"); }
    } g.draw();
  };
  g.draw = () => {
    const el = c.el, m = S.s.press[k]; if (g.ui !== g.phase) { g.ui = g.phase; const o = g.out; el.innerHTML = g.phase === "done" ? (o ? `<div><b>${o.l.toFixed(1)} litres, ${S.acid(o.q).toFixed(1)}% acidity</b></div><p>From ${Math.round(o.kg)} kg of olives. ${o.all >= o.plain ? `You got ${Math.round((o.all / o.plain - 1) * 100)}% more out of them than usual.` : `${Math.round((1 - o.all / o.plain) * 100)}% less than usual. Stay in the green part.`}${k === "own" ? "" : ` He keeps ${Math.round(S.cut(k) * 50)}%.`} ${g.score > .85 ? "Nobody could do it better." : ""}</p><div class="row2">${m.kg >= 4 ? btn("pressmore", `Press ${Math.round(Math.min(60, m.kg))} kg more`) : ""}${btn("stopjoin", "Done", m.kg >= 4 ? "quiet" : "")}</div>` : "") : `<div><b>${g.phase === "grind" ? "Tap to keep the stones turning" : "Hold to screw the press down, let go to ease it"}</b></div><div class="gauge"><i id="jg"></i><u id="jn2"></u></div><i class="bar"><u id="jb"></u></i><div class="row2">${btn("stopjoin", "Stop", "quiet")}</div>`; }
    if (g.phase === "done") return; const [b, w] = band(), x = g.phase === "grind" ? g.v : g.f, q = c.$("jg"), n = c.$("jn2"); q.style.left = (b - w) * 100 + "%"; q.style.width = w * 200 + "%"; n.style.left = x * 100 + "%"; n.classList.toggle("in", Math.abs(x - b) < w); c.$("jb").style.width = g.t / (g.phase === "grind" ? 10 : 16) * 100 + "%";
  };
  g.more = begin; g.end = () => { room.busy = false; W.shot = null; W.alone = null; }; begin(); return g;
}

/* ---- behind the stall ---- */
const WHO = [
  { n: "A grandmother", lim: .95, buy: [1, 2], w: 3, hi: ["My daughter says your oil is good. Is it?", "I knew your grandfather."] }, { n: "A tourist", lim: 1.5, buy: [1, 3], w: 2, hi: ["Is this, how do you say, extra virgin?", "What a lovely little market!"] }, { n: "A cook", lim: 1.12, buy: [4, 7], w: 1.4, hi: ["I need a few. For the restaurant.", "If it is good, I take more."] },
  { n: "A neighbour", lim: .88, buy: [1, 2], w: 3, hi: ["You know I have trees myself.", "For you I come out of the house."] }, { n: "A student", lim: .74, buy: [1, 1], w: 1.6, hi: ["Do you have a small bottle?", "I can only pay in coins."] }, { n: "A woman from Porto", lim: 1.32, buy: [2, 3], w: 1.6, hi: ["In Porto they ask twelve for this.", "Only if it is from this year."] }
];
const TASTE = ["Mm. Pepper at the end. Very good.", "Oh. That tastes of grass and almonds."], BAD = ["Hm. It is a bit flat.", "My lamp would like it."], UP = ["That is a lot. I can give you", "Come on. Let us say", "My last offer is"], LEAVE = ["No, no. Goodbye.", "Then I buy it at the supermarket."], DEAL = ["Here you are.", "Good. Wrap it well, please.", "All right, all right."];
export function selling(c, stall, body) {
  const { S, W, play, eur, btn } = c, s = S.s, X = VIL[0] + 69.5 + stall * 4.4, Z = VIL[1], g = { body, stall, k: "market", left: 80, got: 0, sold: 0, line: [], cur: null, next: .3, walk: 1, ui: "" }, mate = s.workers.find(w => w.stall === stall && w.st === "work"), tall = W.w < W.h;
  const x0 = X; if (mate) W.alone = o => o === W.people.get(mate.id); body.position.set(x0, height(x0, Z - 1.5), Z - 1.5); body.rotation.set(0, 0, 0); body.userData.left = [x0, Z - 1.5]; const y = body.position.y; W.shot = { from: tall ? [X + 1.2, y + 3.9, Z - 8.4] : [X + 2.6, y + 3.1, Z - 6.8], at: [X + (tall ? .3 : -.2), y + (tall ? .6 : 1), Z + 2] }; S.shut = stall; for (const f of s.folk) if (f.n === stall && (f.st === "come" || f.st === "line" || f.st === "buy")) f.st = "leave";
  const fair = () => 9.3 * S.mult(s.market.q), rnd = (a, b) => a + Math.random() * (b - a);
  function guest(near) { let r = Math.random() * WHO.reduce((a, w) => a + w.w, 0), t = WHO[0]; for (const w of WHO) if ((r -= w.w) < 0) { t = w; break; } const sd = Math.random() < .5 ? -1 : 1, q = { id: ++s.uid, mg: 1, t, x: near ? near.x : X + sd * rnd(11, 15), z: near ? near.z : Z + rnd(6, 12), hx: X - sd * 16, hz: Z + rnd(5, 11), n: stall, st: "mg", a: 0, path: [], to: -1, k: -1, want: Math.round(rnd(t.buy[0], t.buy[1])), lim: fair() * t.lim * rnd(.86, 1.14), pat: 3, wait: 26, taste: 0 }; q.offer = Math.max(1, half(q.lim * rnd(.55, .74))); s.folk.push(q); g.line.push(q); return q; }
  function passer() { const l = Math.random() < .5 ? 1 : -1, z = Z + rnd(5.500, 9.500), q = { id: ++s.uid, mg: 2, x: X - l * 15, z, hx: X + l * 16, hz: z + rnd(-1, 1), n: stall, st: "mg", a: 0, path: [[X + l * 16, z]], to: -1, k: -1, pass: 1 }; s.folk.push(q); }
  const go = (q, say) => { q.mg = 2; q.path = [[q.hx, q.hz]]; q.out = 1; g.line = g.line.filter(o => o !== q); if (g.cur === q) { g.cur = null; g.word = say || ""; g.pause = 1.1; } g.ui = ""; };
  function deal(price) { const q = g.cur; if (!q || g.pause > 0) return; const n = Math.min(q.want, Math.floor(s.market.stock)), e = S.sellAt(n, price); g.got += e; g.sold += n; q.has = n; W.beat = 0; play("sell"); c.float("+" + eur(e), q.x, y + 2.6, q.z, "in"); go(q, pick(DEAL)); }
  function ask(price) { const q = g.cur; if (!q || g.pause > 0) return; if (price <= q.lim * rnd(.96, 1.05)) return deal(price); q.pat -= price > q.lim * 1.3 ? 2 : 1; if (q.pat <= 0) { s.st.refused++; play("no"); return go(q, pick(LEAVE)); } const o = half(q.offer + (q.lim - q.offer) * rnd(.35, .7)); q.offer = Math.max(q.offer, o); q.txt = `${q.pat === 1 ? UP[2] : pick(UP.slice(0, 2))} ${eur(q.offer)}.`; play("up"); g.ui = ""; }
  function taste() { const q = g.cur; if (!q || q.taste || g.pause > 0) return; q.taste = 1; g.pause = 1.3; const ql = s.market.q; q.lim *= 1 + clamp((ql - .62) * .75, -.12, .3); q.offer = Math.min(half(q.lim), half(q.offer * (ql > .7 ? 1.12 : 1))); q.txt = ql > .7 ? pick(TASTE) : pick(BAD); play("note"); g.ui = ""; }
  g.act = (a, v) => a === "deal" ? deal(+v) : a === "ask" ? ask(+v) : taste();
  g.down = (px, py) => { let b = null, bd = 60; for (const q of s.folk) if (q.pass && !q.out) { const p = W.screen(q.x, height(q.x, q.z) + 1.2, q.z), d = p ? Math.hypot(p[0] - px, p[1] - py) : 1e9; if (d < bd) { bd = d; b = q; } } if (b && g.line.length < 5) { b.gone = 1; const q = guest(b); q.lim *= 1.04; c.float("Bom dia!", q.x, height(q.x, q.z) + 2.6, q.z, "in"); play("note"); } }; g.up = () => {};
  g.step = (dt, t) => {
    if (g.phase === "done") { M.pose(body, M.cheer(body, t), Math.min(1, dt * 8)); return; } g.left -= dt; g.pause = Math.max(0, (g.pause || 0) - dt); if ((g.next -= dt) < 0) { g.next = rnd(6, 10); if (g.line.length < 3) guest(); } if ((g.walk -= dt) < 0) { g.walk = rnd(1.6, 3); passer(); } for (const q of s.folk) if (q.mg === 2 && !q.path.length) q.gone = 1;
    g.line.forEach((q, i) => { const tz = Z + 1.5 + i * 1.15; if (Math.abs(q.z - tz) > .05 || Math.abs(q.x - X) > .05) q.path = [[X, tz]]; else q.a = Math.PI; if (q !== g.cur && (q.wait -= dt) < 0) go(q); }); if (!g.cur && !(g.pause > 0)) { const q = g.line[0]; if (q && Math.abs(q.z - Z - 1.5) < .1 && Math.abs(q.x - X) < .1) { g.cur = q; q.txt = pick(q.t.hi); g.word = ""; g.ui = ""; play("up"); } }
    M.pose(body, g.cur ? (g.cur.taste && g.pause > 0 ? M.sell(body, .1) : M.talk(body, t, true)) : M.sell(body, t), Math.min(1, dt * 9)); if (g.left <= 0 || s.market.stock < 1) return finish(); g.draw();
  };
  function finish() { g.phase = "done"; const avg = g.sold ? g.got / g.sold : 0; g.score = clamp((g.sold ? avg / fair() * .55 : 0) + Math.min(.5, g.sold / 24), 0, 1); if (g.sold) S.cheer("sell", g.score); if (S.me) S.me.skill.charm = Math.min(5, S.me.skill.charm + .06); clear(); g.ui = ""; play("award"); g.draw(); }
  function clear() { for (const q of s.folk) if (q.mg) { q.mg = 0; q.st = "leave"; if (q.has === undefined) q.has = 0; } g.line = []; g.cur = null; S.shut = -1; W.alone = null; }
  g.draw = () => {
    const el = c.el, q = g.cur, k = g.phase === "done" ? "done" : (q ? q.id + "|" + q.offer + "|" + q.txt : "w" + (g.word || "")) + (g.pause > 0 ? "p" : ""); if (g.ui !== k) {
      g.ui = k; if (g.phase === "done") el.innerHTML = `<div><b>${g.sold} bottles for ${eur(g.got, 0)}</b></div><p>${g.sold ? `${eur(g.got / g.sold)} each. ` : ""}${s.market.stock < 1 ? "The stall is empty. " : ""}${g.sold ? "Your sellers watched you and do better for a while." : ""}</p><div class="row2">${s.market.stock >= 1 && S.hour < 18.5 && S.hour > 8 ? btn("again", "Go on selling") : ""}${btn("stopjoin", "Done", "quiet")}</div>`;
      else if (q) { const a = half(q.offer * 1.16 + .25), b = half(q.offer * 1.42 + .5), off = g.pause > 0 ? " disabled" : ""; el.innerHTML = `<div><b>${q.t.n}, ${q.want} ${q.want === 1 ? "bottle" : "bottles"}</b><span>${"●".repeat(q.pat)}${"○".repeat(3 - q.pat)}</span></div><p>“${q.txt}” ${/€/.test(q.txt) ? "" : `Offers <strong>${eur(q.offer)}</strong> each.`}</p><div class="hag"><button class="btn" data-a="hag:deal:${q.offer}"${off}>Deal<small>${eur(q.offer)}</small></button><button class="btn quiet" data-a="hag:ask:${a}"${off}>Ask<small>${eur(a)}</small></button><button class="btn quiet" data-a="hag:ask:${b}"${off}>Ask<small>${eur(b)}</small></button><button class="btn quiet" data-a="hag:taste"${q.taste ? " disabled" : off}>Taste<small>once</small></button></div><i class="bar"><u id="jb"></u></i>`; }
      else el.innerHTML = `<div><b>${g.word ? "“" + g.word + "”" : g.line.length ? "Somebody is coming" : "Tap people to call them over"}</b><span id="jn"></span></div><i class="bar"><u id="jb"></u></i><div class="row2">${btn("stopjoin", "Stop", "quiet")}</div>`;
    } if (g.phase === "done") return; c.$("jb").style.width = g.left / 80 * 100 + "%"; if (c.$("jn")) c.$("jn").textContent = `${g.sold} sold, ${eur(g.got, 0)}`;
  };
  g.end = () => { if (g.phase !== "done") { if (g.sold) S.cheer("sell", clamp(g.sold / 20, .1, .6)); clear(); } W.shot = null; }; return g;
}
