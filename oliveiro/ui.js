/* Oliveiro: the page. Draws the panels, fills the shops, listens to taps, saves. */
(function () {
  var D = OLV, S = OlvSound, icon = OlvIcon, G = new OlvGame(), KEY = "oliveiro:save", $ = function (q) { return document.getElementById(q); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wide = matchMedia("(min-width: 1100px)");
  var SUF = ["", "k", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
  function num(v) { if (!isFinite(v)) return "∞"; if (v < 0) return "-" + num(-v); if (v < 10) return String(+v.toFixed(v < 1 ? 2 : 1)); if (v < 1000) return String(Math.floor(v)); var e = Math.min(SUF.length - 1, Math.floor(Math.log10(v) / 3)), m = v / Math.pow(1000, e); if (m >= 999.5 && e < SUF.length - 1) { m /= 1000; e++; } return (m >= 1e4 ? m.toExponential(2) : m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : Math.floor(m)) + SUF[e]; }
  function eur(v) { return "€" + (v < 100 && v % 1 ? v.toFixed(2) : num(v)); }
  function kg(v) { return v < 1000 ? num(v) + " kg" : num(v / 1000) + " t"; }
  function lit(v) { return num(v) + " L"; }
  function clock(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function long(s) { return s < 90 ? Math.round(s) + " seconds" : s < 5400 ? Math.round(s / 60) + " minutes" : num(s / 3600) + " hours"; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function put(e, s) { if (e._s !== s) { e._s = s; e.textContent = s; } }
  function html(e, s) { if (e._h !== s) { e._h = s; e.innerHTML = s; } }
  function cls(e, c, on) { if (e["_" + c] !== on) { e["_" + c] = on; e.classList.toggle(c, on); } }
  function toast(s) { var t = $("toasts"), d = el("div", "", s); t.appendChild(d); while (t.children.length > (wide.matches ? 3 : 2)) t.removeChild(t.firstChild); setTimeout(function () { d.remove(); }, 3600); }
  function set() { return G.s.set || (G.s.set = { sound: true, music: false }); }

  /* ---- saving ---- */
  var dead = false;
  function save() { if (dead) return; try { localStorage.setItem(KEY, G.save()); } catch (e) {} }
  var back = null;
  try { var old = localStorage.getItem(KEY); if (old) { G.load(old); var gone = (Date.now() - G.s.last) / 1000; if (gone > 60) back = { secs: gone, got: G.away(gone) }; } } catch (e) { try { localStorage.setItem(KEY + ":broken", old); } catch (e2) {} }
  setInterval(save, 10000); addEventListener("pagehide", save);

  /* ---- panels ---- */
  var panels = [], sel = 0, qty = 1, page = "shop", rows = {}, jobs = [], kits = [], leads = [], ways = {};
  D.STAGES.forEach(function (st, k) {
    var b = el("button", "panel-b", "<canvas aria-hidden=true></canvas><span class=cap><span class=r><b>" + st.name + "</b><span class=rate></span></span><span class=pile></span><i></i></span>");
    b.dataset.k = k; b.setAttribute("aria-label", st.verb + " (" + st.name + ")"); $("panels").appendChild(b);
    var p = new OlvArt.Panel(b.querySelector("canvas"), st.id, calm); p.b = b; p.rate = b.querySelector(".rate"); p.pile = b.querySelector(".pile"); p.bar = b.querySelector("i"); panels.push(p);
    b.addEventListener("pointerdown", function (e) { if (e.button) return; tap(k, e.clientX, e.clientY); });
    b.addEventListener("click", function (e) { if (e.detail === 0) tap(k); });
  });
  function tap(k, cx, cy) {
    S.wake(); pick(k); var p = panels[k], a = 200, b = 150; if (cx != null && p.k) { var q = p.at(cx, cy); a = q[0]; b = q[1]; }
    if (p.isCat && p.isCat(a, b)) { p.cat = 2.5; G.s.st.cat++; S.play("cat"); return; }
    var x = G.tap(k, k === 1 && a < 150); p.hit(a, b, k === 1 ? G.leg : 0);
    if (x > 0) { p.say("+" + (k < 2 ? kg(x) : k === 2 ? lit(x) : eur(x)), a, b, k > 1 ? "#7a5200" : null); S.play(k === 1 && !G.leg ? "pick" : ["pick", "drive", "press", "sell"][k]); }
    else { p.say(["Nets are full", G.s.nets + G.s.lot <= 0 ? "No olives picked" : "Mill yard is full", G.s.yard <= 0 ? "No olives at the mill" : "Tank is full", "No oil to sell"][k], a, b, "#a83f22"); S.play("no"); }
    steps();
  }
  function pick(k) { if (sel !== k) { sel = k; if (!wide.matches) $("shops").children[k].scrollTop = 0; } panels.forEach(function (p, i) { cls(p.b, "sel", i === k); }); [].forEach.call($("shops").children, function (s, i) { cls(s, "sel", i === k); }); }

  /* ---- shops ---- */
  D.STAGES.forEach(function (st, k) {
    var s = el("section", "shop"), h = el("div", "head"), j = el("button", "job", "<span>" + ["Pick it yourself", "Drive it yourself", "Press it yourself", "Haggle yourself"][k] + "</span><span></span>"), q = el("button", "qty", "×1"); s.setAttribute("aria-label", st.name + " shop");
    j.onclick = function () { play(k); }; q.setAttribute("aria-label", "How many to buy at once"); q.onclick = function () { qty = qty === 1 ? 10 : qty === 10 ? 0 : 1; refresh(); }; h.append(j, q); s.append(h); jobs.push({ b: j, t: j.lastChild, q: q });
    D.buildings.forEach(function (b) {
      if (b.stage !== k) return; var r = el("button", "row", "<img alt='' src='" + icon(b.id) + "'><span><span class=n>" + b.name + " <em>" + b.pt + "</em></span><span class='d one'></span><span class='d one'>" + b.note + "</span></span><span><span class=own></span><span class=c></span></span>");
      r.title = b.note; r.onclick = function () { var n = qty || Math.max(1, G.maxBuy(b)); S.wake(); if (G.buy(b, n)) { S.play("buy"); r.classList.remove("pop"); void r.offsetWidth; r.classList.add("pop"); refresh(); steps(); } else S.play("no"); };
      s.append(r); rows[b.id] = { r: r, d: r.querySelector(".d"), o: r.querySelector(".own"), c: r.querySelector(".c") };
    });
    $("shops").append(s);
    var ld = el("button", "lead", "<span></span><span>Choose</span>"); ld.onclick = function () { S.wake(); open("folk"); }; s.insertBefore(ld, h.nextSibling); leads.push({ r: ld, n: ld.firstChild });
    /* the tools of this stage, and the choice that belongs to it */
    var t = el("button", "row kit", "<img alt=''><span><span class=n></span><span class=d></span></span><span class=c></span>"); t.onclick = function () { S.wake(); if (G.buyKit(k)) { S.play("up"); toast("<b>" + D.kits[k][G.s.kit[k]][0] + "</b>"); refresh(); if (k === 0) setTimeout(function () { S.play("pick"); }, 420); } else S.play("no"); };
    kits.push({ r: t, i: t.querySelector("img"), n: t.querySelector(".n"), d: t.querySelector(".d"), c: t.querySelector(".c") }); h.after(t);
    if (k !== 2) { var w = el("button", "row way", "<img alt=''><span><span class=n></span><span class=d></span></span><span class=c>" + (k === 1 ? "" : k ? "Change" : "Map") + "</span>"); w.onclick = k === 3 ? buyers : k === 1 ? function () { S.wake(); if (G.buyHill()) { S.play("up"); toast("<b>" + D.hill[G.s.hill].name + "</b>"); refresh(); } else S.play("no"); } : function () { S.wake(); open("land"); }; t.before(w); ways[k] = { r: w, i: w.querySelector("img"), n: w.querySelector(".n"), d: w.querySelector(".d"), c: w.querySelector(".c") }; if (k === 1) w.classList.add("kit"); }
  });
  function src(i, id) { var u = icon(id); if (i._u !== u) { i._u = u; i.src = u; } }
  function tools() {
    var team = G.hands(); leads.forEach(function (q, k) {
      var on = team.filter(function (w) { return w.job === k || (k === 1 && w.job === 4); }), sum = on.reduce(function (a, w) { return a + (w.job === k ? G.power(w) : 0); }, 0); q.r.style.display = G.s.total < 300 || G.s.step < 6 ? "none" : "";
      html(q.n, on.length ? "In charge: <b>" + on.map(function (w) { return w.name + (w.st === "nap" ? " (asleep)" : w.st ? " (away)" : w.job === 4 ? " (climb)" : ""); }).join(", ") + "</b>" + (sum ? ". Helpers here work " + Math.round(sum * 100) + "% faster" : "") : "Nobody is in charge of the helpers here"); cls(q.r, "none", !on.length);
    });
    kits.forEach(function (q, k) {
      var l = G.s.kit[k], next = D.kits[k][l + 1], c = G.kitCost(k); q.r.style.display = G.s.step < 6 ? "none" : ""; cls(q.r, "can", c <= G.s.money); cls(q.r, "done", !next);
      if (next) { src(q.i, "k" + k + (l + 1)); html(q.n, "New tools: " + next[0]); put(q.d, next[1] + ". Makes this stage 30% faster."); put(q.c, eur(c)); } else { src(q.i, "k" + k + l); html(q.n, D.kits[k][l][0]); put(q.d, "As modern as it gets."); put(q.c, ""); }
    });
    var s = G.s, o = s.org, a = ways[0], b = ways[3], u = ways[1]; a.r.style.display = s.total < 2e4 ? "none" : ""; b.r.style.display = s.total < 1e4 ? "none" : "";
var L = G.landInfo(); src(a.i, L.org > .5 ? "organic" : L.spray > .5 ? "spray" : "leaf"); put(a.n, "Your land: " + L.n + (L.n > 1 ? " plots" : " plot")); put(a.d, "Soil " + ground(L.soil) + (o.on ? ". Organic harvest: " + G.harvest() + ", subsidy so far " + eur(o.sub) : ""));
    var on = D.channels.filter(function (c) { return s.mix[c.id] > 0; }), top = on.slice().sort(function (c, d) { return s.mix[d.id] - s.mix[c.id]; })[0]; src(b.i, top.icon); put(b.n, "Selling to: " + top.name.toLowerCase() + (on.length > 1 ? " and " + (on.length - 1) + " more" : "")); put(b.d, on.length > 1 ? on.map(function (c) { return s.mix[c.id] + " " + SHORT[c.id]; }).join(", ") : top.good);
    var h = D.hill[s.hill + 1], hc = G.hillCost(), pace = Math.round(G.climb * 100); u.r.style.display = s.step < 6 ? "none" : ""; src(u.i, "h" + (h ? s.hill + 1 : s.hill)); cls(u.r, "can", hc <= s.money); cls(u.r, "done", !h); put(u.n, (h ? "Up the hill: " + h.name : D.hill[s.hill].name)); put(u.d, (h ? h.text + ". " : "") + (pace < 100 ? "Now the climb holds the road back to " + pace + "%." : "The climb keeps up now. More land makes it longer.")); put(u.c, h ? eur(hc) : "");
  }
  function choice(title, intro, list) {
    var c = el("div", "card wide", "<h2>" + title + "</h2>" + (intro ? "<p>" + intro + "</p>" : ""));
    list.forEach(function (q) { var r = el("button", "opt" + (q.on ? " on" : ""), "<img alt='' src='" + icon(q.icon) + "'><span><b>" + q.name + "</b>" + (q.on ? " <em>now</em>" : "") + "<br>" + q.text + "</span>"); r.disabled = !!q.lock; r.onclick = function () { if (q.on) return close(); q.go(); close(); refresh(); }; c.append(r); });
    var w = el("div", "btns"); w.append(button("Close", close)); c.append(w); dialog(c);
  }
  var SHORT = { market: "market", super: "supermarket", deli: "fine shops", export: "export", online: "web", pills: "pills" };
  function jobName(j) { return j === 4 ? "climb" : D.STAGES[j].name.toLowerCase(); }
  function buyers() {
    var c = el("div", "card wide", "<h2>Who buys the oil</h2><p>Divide six crates. Every extra buyer makes all of them pay 6% more.</p><p class=sum></p>"), rows = []; 
    D.channels.slice().sort(function (a, b) { return a.need - b.need; }).forEach(function (q) {
      var open = G.s.total >= q.need, h = el("div", "opt buyer" + (open ? "" : " shut"), "<img alt='' src='" + icon(q.icon) + "'><div><b>" + q.name + "</b> <em></em><br>" + (open ? q.good + " <i>" + q.bad + "</i>" : "Opens when you have earned " + eur(q.need) + " in all.") + "</div>");
      if (open) { var w = el("div", "share"), n = el("b"), less = button("−", function () { G.crate(q.id, -1) ? S.play("buy") : S.play("no"); fill(); }), more = button("+", function () { G.crate(q.id, 1) ? S.play("buy") : S.play("no"); fill(); }); less.setAttribute("aria-label", "One crate less for " + q.name); more.setAttribute("aria-label", "One crate more for " + q.name); w.append(less, n, more); h.append(w); rows.push({ q: q, h: h, n: n, e: h.querySelector("em") }); }
      c.append(h);
    });
    function fill() { var o = G.sales(); rows.forEach(function (z) { var k = G.s.mix[z.q.id] || 0; put(z.n, "▪".repeat(k) + "▫".repeat(D.CRATES - k)); z.h.classList.toggle("on", k > 0); put(z.e, eur(+(4 * G.f.price * G.pays(z.q) * G.swing(z.q)).toFixed(2)) + " a litre"); }); put(c.querySelector(".sum"), "Together: " + eur(+G.priceNow.toFixed(2)) + " a litre, selling at " + Math.round(o.speed * 100) + "% speed, " + eur(G.chain().income) + " a second."); refresh(); }
    fill(); var w = el("div", "btns"); w.append(button("Done", close, "main")); c.append(w); dialog(c);
  }

  /* ---- the land ---- */
  var LD = $("p-land"), ldSel = 4, ldSig = "", ldMap = null, ldPic = "", live = null;
  D.plots.forEach(function (d) { d.price = eur(d.cost); });
  function ground(s) { return Math.round(s * 100) + "%, " + (s < .15 ? "dying" : s < .4 ? "worn out" : s < .75 ? "tired" : s < 1.05 ? "healthy" : s < 1.35 ? "rich" : "full of life"); }
  function variety(id) { return D.cultivars.filter(function (c) { return c.id === id; })[0]; }
  function redrawMap() { ldPic = ""; }
  function land() {
    var s = G.s, d = D.plots[ldSel], p = s.land[d.id], sig = [ldSel, !!p, p && p.v, p && p.way, p && p.care, p && p.soil < .3, p && p.grown >= 1, p && p.old, G.reach(ldSel), Object.keys(s.land).length].join();
    if (!ldMap) { ldMap = el("canvas", "map"); ldMap.setAttribute("aria-label", "Map of your land"); ldMap.onclick = function (e) { var b = ldMap.getBoundingClientRect(), i = OlvLand.at((e.clientX - b.left) / b.width * OlvLand.W, (e.clientY - b.top) / b.height * OlvLand.H); if (i >= 0) { ldSel = i; S.wake(); S.play("note"); land(); } }; LD.append(ldMap, el("div")); }
    var pic = ldSel + "|" + set().plain + "|" + D.plots.map(function (q) { var o = s.land[q.id]; return o ? [o.v, o.way, o.care, Math.round(o.soil * 40), Math.round(o.grown * 12)].join() : q.cost <= s.money; }).join("|");
    if (pic !== ldPic) { ldPic = pic; OlvLand.draw(ldMap, G, ldSel, redrawMap); }
    var B = LD.lastChild;
    if (sig !== ldSig || !B.firstChild) {
      ldSig = sig; B.innerHTML = ""; live = null; B.append(el("h2", "", d.name), el("p", "soft", d.note));
      if (!p) {
        B.append(el("p", "", "Size " + d.size + " against your first terrace. Soil " + ground(d.soil) + ". " + variety(d.likes).name + " does best here."));
        var w = el("div", "btns"), b = button("Buy for " + eur(d.cost), function () { if (G.buyPlot(ldSel)) { S.play("up"); toast("<b>" + d.name + "</b> is yours. Now plant it."); refresh(); } else S.play("no"); }, "main"); w.append(b); B.append(w); if (!G.reach(ldSel)) B.append(el("p", "soft", "You can only buy land next to your own.")); live = { buy: b };
      } else {
        var f = el("div", "stats"); B.append(f); live = { f: f }; w = el("div", "btns"); live.plant = button(p.v ? "Replant" : "Plant olive trees", planting, p.v ? "" : "main"); w.append(live.plant); B.append(w);
        B.append(el("h2", "", "How you treat this plot"));
        D.cares.forEach(function (c) { var on = p.care === c.id, h = el("button", "opt" + (on ? " on" : ""), "<img alt='' src='" + icon(c.icon) + "'><span><b>" + c.name + "</b>" + (on ? " <em>now</em>" : "") + "<br>" + c.text + "</span>"); h.onclick = function () { if (G.treat(ldSel, c.id)) { S.play(c.id === "spray" ? "no" : "buy"); refresh(); } }; B.append(h); });
        if (Object.keys(s.land).length > 1) { w = el("div", "btns"); w.append(button("Treat all my land this way", function () { D.plots.forEach(function (q, i) { G.treat(i, p.care); }); S.play("up"); refresh(); })); B.append(w); }
        B.append(el("p", "soft", "Land and trees stay when the quinta is handed down. Trees older than one generation give 10% more each time, up to 50%."));
      }
    }
    if (live.buy) live.buy.disabled = !G.reach(ldSel) || d.cost > s.money;
    if (live.f) {
      var q = G.plotInfo(ldSel), v = p.v && variety(p.v), rows = [["Soil", ground(p.soil) + (Math.abs(q.rate) < .001 || (q.rate > 0 && p.soil >= q.care.to) || (q.rate < 0 && p.care !== "spray" && p.soil <= q.care.to) ? "" : q.rate > 0 ? " ▲" : " ▼")]];
      if (v) { rows.push(["Trees", v.name + ", " + q.way.name.toLowerCase()], [q.fit ? "Loves this ground" : "Would rather have", q.fit ? "+25%" : variety(d.likes).name]); if (p.grown < 1) rows.push(["Grown", Math.round(p.grown * 100) + "%"]); if (q.bees) rows.push(["Bees from organic neighbours", "+" + q.bees * 10 + "%"]); if (p.old) rows.push(["Old trees", "+" + p.old * 10 + "%"]); if (p.care === "org") rows.push(["Organic label", q.drift ? "blocked by spray from next door" : p.conv > 0 ? "in " + clock(p.conv) : "yes"], ["This season", G.harvest() + ", " + Math.round(s.org.luck * 100) + "%"]); }
      rows.push(["Harvest", v ? Math.round(q.yield * 100) + "%" : "none"], ["All your land together", Math.round(G.landInfo().sum * 100) + "%"]);
      html(live.f, rows.map(function (r) { return "<span>" + r[0] + "</span><span>" + r[1] + "</span>"; }).join("")); live.plant.disabled = p.soil < .3 || G.plantCost(ldSel) > s.money; put(live.plant, p.soil < .3 ? "Soil too poor to plant" : (p.v ? "Replant for " : "Plant olive trees for ") + eur(G.plantCost(ldSel)));
    }
  }
  function planting() {
    var i = ldSel, d = D.plots[i], old = G.s.land[d.id].v, way = "old", c = el("div", "card wide", "<h2>Plant: " + d.name + "</h2>" + (old ? "<p>The trees that stand there now are pulled out.</p>" : "")), list = el("div"); c.append(list);
    function fill() {
      list.innerHTML = ""; D.spacings.forEach(function (w) { var h = el("button", "opt" + (w.id === way ? " on" : ""), "<img alt='' src='" + icon(w.icon) + "'><span><b>" + w.name + "</b><br>" + w.text + "</span>"); h.onclick = function () { way = w.id; fill(); }; list.append(h); });
      list.append(el("p", "big2", "Which olive?")); D.cultivars.forEach(function (v) { var open = G.s.total >= v.need, h = el("button", "opt", "<img alt='' src='" + icon("leaf") + "'><span><b>" + (open ? v.name : "Another variety") + "</b>" + (open && v.id === d.likes ? " <em>loves this ground, +25%</em>" : "") + "<br>" + (open ? v.text + " Grown on all your land: " + v.eff + "." : "Earn " + eur(v.need) + " in all.") + "</span>"); h.disabled = !open; h.onclick = function () { if (G.plant(i, v.id, way)) { S.play("pick"); S.play("up"); close(); refresh(); } else S.play("no"); }; list.append(h); });
    }
    fill(); var w = el("div", "btns"); w.append(button("Close", close)); c.append(w); dialog(c);
  }

  /* ---- the people ---- */
  var FO = $("p-folk"), foSig = "", foRows = [], street = null, stSig = "";
  function person(w) { return "<b>" + w.name + "</b>"; }
  function doing(w) {
    if (!w.k) { var g = G.kidStage(w); return g === "egg" ? "On the way. Born in " + clock(G.kidLeft(w)) : g === "kid" ? "Plays between the trees. Grown up in " + clock(G.kidLeft(w)) : g === "teen" ? "Helps a little, sighs a lot. Grown up in " + clock(G.kidLeft(w)) : "Family. Helpers at the " + jobName(w.job) + " work " + Math.round(G.power(w) * 100) + "% faster"; }
    if (w.st === "nap") return "Asleep on the job"; if (w.st === "away") return "Did not show up today";
    return "Helpers at the " + jobName(w.job) + " work " + Math.round(G.power(w) * 100) + "% faster" + (w.k === "wwoof" ? ", learning, leaves in " + clock((4 * (G.s.village.guest ? 2 : 1) - w.age) * 240) : "");
  }
  function people() {
    var s = G.s, sig = [s.crew.map(function (w) { return w.id + "," + w.job + w.st; }).join("|"), s.kids.map(function (k) { return k.id + G.kidStage(k) + k.job; }).join("|"), Object.keys(s.village).join(), D.folk.filter(function (d) { return s.total >= d.need; }).length].join("/");
    if (sig !== foSig || !FO.firstChild) {
      foSig = sig; var top = FO.scrollTop; FO.innerHTML = ""; foRows = []; var full = s.crew.length >= G.beds(); FO.append(el("h2", "", "Who is in charge"), el("p", "", "The helpers you buy in each place do the work. The people you hire here lead them: put someone in charge of a place, and every helper there works faster.")); var note = el("p", "soft"); FO.append(note); FO._note = note;
      s.crew.concat(s.kids).forEach(function (w) {
        var g = w.k ? w.k : G.kidStage(w), can = w.k || g === "teen" || g === "son", c = el("div", "mate" + (w.st ? " idle" : ""), "<img alt='' src='" + icon(w.st === "nap" ? "nap" : "f_" + g) + "'><div><div class=r>" + person(w) + "</div><span class=d></span><div class=jobs></div></div>"), j = c.querySelector(".jobs");
        if (can) [[0, "Grove"], [4, "Climb"], [1, "Road"], [2, "Mill"], [3, "Market"]].forEach(function (t) { var k = t[0], b = el("button", w.job === k ? "on" : "", t[1]); b.onclick = function () { w.job = k; G.calc(); S.play("buy"); refresh(); }; j.append(b); });
        if (w.st === "nap") c.querySelector(".r").append(button("Wake", function () { G.wake(w); S.play("no"); refresh(); }, "main")); else if (w.k) c.querySelector(".r").append(button("Let go", function () { G.fire(w); refresh(); }));
        FO.append(c); foRows.push({ w: w, d: c.querySelector(".d") });
      });
      var h = el("button", "row", "<img alt='' src='" + icon("f_egg") + "'><span><span class=n>Have a child</span><span class=d>Born after a season, grown up after five. Then works for nothing, gets better with the years, and may take over the quinta: 15% more roots.</span></span><span class=c></span>"); h.onclick = function () { if (G.haveKid()) { S.play("award"); toast("A child is on the way."); refresh(); } else S.play("no"); }; if (s.total >= 5e3 && s.kids.length < G.maxKids()) { FO.append(h); foRows.push({ kid: h, c: h.querySelector(".c") }); }
      FO.append(el("h2", "", "Looking for a job")); if (full) FO.append(el("p", "soft", "Every bed is taken. Buy a house in the village, or let somebody go."));
      D.folk.forEach(function (d) { var open = s.total >= d.need, q = el("button", "row" + (open ? "" : " off"), open ? "<img alt='' src='" + icon("f_" + d.id) + "'><span><span class=n>" + d.name + "</span><span class=d>" + d.text + "</span></span><span class=c></span>" : "<span class=q>?</span><span><span class=n>Somebody else</span><span class=d>Earn " + eur(d.need) + " in all</span></span><span></span>"); if (open) { q.onclick = function () { var w = G.hire(d); if (w) { S.play("up"); toast(person(w) + " now leads the helpers at the " + jobName(w.job) + "."); refresh(); } else S.play("no"); }; foRows.push({ hire: d, r: q, c: q.querySelector(".c") }); } FO.append(q); });
      FO.append(el("h2", "", "The village")); street = el("canvas", "map"); stSig = ""; FO.append(street, el("p", "soft", "Houses stay in the family when the quinta is handed down."));
      D.village.forEach(function (d) { var own = s.village[d.id], q = el("button", "row house" + (own ? " can off" : ""), "<span class=beds>" + d.beds + "</span><span><span class=n>" + d.name + "</span><span class=d>" + (d.beds > 1 ? d.beds + " beds. " : "One bed. ") + d.text + "</span></span><span class=c>" + (own ? "Yours" : eur(d.cost)) + "</span>"); if (!own) { q.onclick = function () { if (G.buyHouse(d)) { S.play("up"); toast("<b>" + d.name + "</b> is yours."); refresh(); } else S.play("no"); }; foRows.push({ house: d, r: q }); } FO.append(q); });
      FO.scrollTop = top;
    }
    var z = Object.keys(s.village).join() + set().plain + OlvLand.ready(); if (z !== stSig) { stSig = z; OlvLand.street(street, s.village); }
    put(FO._note, s.crew.length + " of " + G.beds() + " beds taken. Wages take " + (Math.round((1 - G.f.keep) * 1000) / 10) + "% of what the market earns.");
    foRows.forEach(function (q) {
      if (q.w) put(q.d, doing(q.w)); if (q.kid) { var c = G.kidCost(); put(q.c, eur(c)); cls(q.kid, "can", c <= s.money); }
      if (q.hire) { var f = G.fee(q.hire); put(q.c, f ? eur(f) : "free"); cls(q.r, "can", f <= s.money && s.crew.length < G.beds()); } if (q.house) cls(q.r, "can", q.house.cost <= s.money);
    });
  }

  /* ---- upgrades, orders, tiles, estate ---- */
  var UP = $("b-up"), upSig = "", upRows = [];
  function upgrades() {
    var list = D.upgrades.filter(function (u) { return G.upVisible(u); }), sig = list.map(function (u) { return u.id; }).join();
    if (sig !== upSig || !UP.firstChild) {
      upSig = sig; UP.innerHTML = ""; upRows = []; var all = el("button", "btn main", "Buy all I can afford"), w = el("div", "btns"); w.append(all); if (list.length) UP.append(w);
      all.onclick = function () { var n = 0; list.forEach(function (u) { if (G.buyUp(u)) n++; }); S.play(n ? "up" : "no"); refresh(); };
      list.forEach(function (u) { var r = el("button", "row", "<img alt='' src='" + icon(u.icon || u.b) + "'><span><span class=n>" + u.name + "</span><span class=d>" + u.text + "</span></span><span class=c>" + eur(u.cost) + "</span>"); r.onclick = function () { if (G.buyUp(u)) { S.play("up"); refresh(); } else S.play("no"); }; UP.append(r); upRows.push([r, u]); });
      if (!list.length) UP.append(el("p", "soft", "No upgrades yet. They appear when you own five of something, or have earned enough."));
      upRows.all = all;
    }
    var any = false; upRows.forEach(function (q) { var can = q[1].cost <= G.s.money; if (can) any = true; cls(q[0], "can", can); }); if (upRows.all) upRows.all.disabled = !any;
  }
  var OR = $("p-orders"), orSig = "", orRows = [];
  function orders() {
    var o = G.s.orders, sig = o.map(function (q) { return q.who + q.litres + q.on; }).join() + G.s.heir.h5;
    if (sig !== orSig || !OR.firstChild) {
      orSig = sig; OR.innerHTML = ""; orRows = [];
      OR.append(el("p", "soft", "An accepted order is filled from the tank before the market sells. Orders pay well, and each one filled raises your price by 1%, up to 100%."));
      if (!o.length) OR.append(el("p", "", "No orders right now. The next one comes within two minutes, once all four stages run by themselves."));
      o.forEach(function (q) {
        var d = el("div", "order", "<div class=r><b>" + q.who + "</b><span class=pay>" + eur(q.pay) + "</span></div><div>" + lit(q.litres) + ", " + q.why + "</div>" + (q.acid ? "<div class=need></div>" : "") + "<div class=prog><span></span></div><div class=r><span class=t></span></div>"), b = el("button", "btn main", "Accept");
        if (q.on) b.remove(); else { d.lastChild.append(b); b.onclick = function () { if (G.accept(q)) { S.play("buy"); refresh(); } else { S.play("no"); toast("Finish the order you have first."); } }; }
        OR.append(d); orRows.push([d, q, d.querySelector(".t"), d.querySelector(".prog span"), d.querySelector(".need")]);
      });
    }
    orRows.forEach(function (r) { var q = r[1]; put(r[2], (q.on ? lit(q.have) + " delivered, " : "") + clock(q.t) + " left"); r[3].style.width = q.have / q.litres * 100 + "%"; if (r[4]) { var ok = G.s.acid <= q.acid; put(r[4], "Acidity at most " + q.acid.toFixed(1) + "%" + (ok ? "" : ", yours is " + G.s.acid.toFixed(2) + "%")); r[4].style.color = ok ? "var(--olive)" : ""; } });
  }
  var TI = $("b-tiles"), tiSig = -1, tiSel = -1, walls = [{ n0: 0, rows: 6, art: "mural" }, { n0: 48, rows: 3, art: "mural2" }];
  TI.innerHTML = "<p class=soft id=ti-n></p><p id=ti-t></p>";
  walls.forEach(function (w) { var c = w.c = el("canvas", "mural"); c.width = 1120; c.height = w.rows * 140; TI.append(c); c.onclick = function (e) { var b = c.getBoundingClientRect(); tiSel = w.n0 + Math.floor((e.clientX - b.left) / b.width * 8) + 8 * Math.floor((e.clientY - b.top) / b.height * w.rows); tiSig = -1; tiles(); }; });
  function tiles() {
    var n = G.f.tiles; if (tiSig === n) return; tiSig = n;
    walls.forEach(function (w) {
      w.img = w.img || OlvArt[w.art](140); var x = w.c.getContext("2d"), z = 140; x.fillStyle = "#c6d3ea"; x.fillRect(0, 0, 1120, w.c.height);
      D.achievements.slice(w.n0, w.n0 + w.rows * 8).forEach(function (a, i) { var u = i % 8 * z, v = Math.floor(i / 8) * z; if (G.s.ach[a.id]) x.drawImage(w.img, u, v, z, z, u + 2, v + 2, z - 4, z - 4); else { x.fillStyle = "#f8f4e9"; x.fillRect(u + 2, v + 2, z - 4, z - 4); x.strokeStyle = "#d3dced"; x.lineWidth = 4; x.beginPath(); x.moveTo(u + 70, v + 30); x.lineTo(u + 110, v + 70); x.lineTo(u + 70, v + 110); x.lineTo(u + 30, v + 70); x.closePath(); x.stroke(); } if (w.n0 + i === tiSel) { x.strokeStyle = "#dda31f"; x.lineWidth = 9; x.strokeRect(u + 5, v + 5, z - 10, z - 10); } });
    });
    put($("ti-n"), n + " of " + D.achievements.length + " tiles. Each one makes everything work 1% faster."); var a = D.achievements[tiSel]; html($("ti-t"), a ? "<b>" + a.name + "</b><br>" + a.text + (G.s.ach[a.id] ? " Done." : "") : "Tap a tile to see what it is for.");
  }
  var LA = $("b-lab"), laSig = "", laRun = null;
  function lab() {
    var b = G.s.lab, open = G.s.total >= 5e4, sig = [Object.keys(b.done).length, b.on, b.auto, open].join();
    if (sig !== laSig || !LA.firstChild) {
      laSig = sig; LA.innerHTML = ""; laRun = null; LA.append(el("p", "soft", open ? "One project at a time. It goes on while you are away, and what is known stays known when the quinta is handed down." : "The laboratory opens when you have earned €50,000 in all."));
      if (!open) return; var ahead = 0;
      if (b.done.steward) { var w = el("div", "btns"); w.append(button("Robot steward: " + (b.auto ? "on" : "off"), function () { b.auto = !b.auto; S.play("buy"); lab(); })); LA.append(w); }
      D.lab.forEach(function (l) {
        var done = b.done[l.id], on = b.on === l.id; if (!done && !on && ++ahead > 4) return;
        var h = el("button", "row lab" + (done ? " can off" : on ? " kit off" : ""), "<img alt='' src='" + icon(l.icon) + "'><span><span class=n>" + l.name + "</span><span class=d>" + l.text + (done || on ? "" : " Takes " + l.mins + " minutes.") + "</span>" + (on ? "<span class=prog><span></span></span>" : "") + "</span><span class=c>" + (done ? "Known" : on ? "" : eur(l.cost)) + "</span>");
        if (on) laRun = { l: l, c: h.querySelector(".c"), p: h.querySelector(".prog span") };
        if (!done && !on) { h._l = l; h.onclick = function () { if (G.study(l)) { S.play("up"); refresh(); } else { S.play("no"); if (b.on) toast("Finish the project that is running first."); } }; }
        if (on && LA.children[1]) LA.insertBefore(h, LA.children[1]); else LA.append(h);
      });
    }
    if (laRun) { put(laRun.c, clock(b.left)); laRun.p.style.width = (1 - b.left / laRun.l.mins / 60) * 100 + "%"; } [].forEach.call(LA.children, function (h) { if (h._l) cls(h, "can", !b.on && h._l.cost <= G.s.money); });
  }
  var ES = $("b-estate"), esSig = "", sure = false;
  function estate() {
    var s = G.s, g = G.rootsFor(), sig = [g, s.roots, s.spent, Object.keys(s.heir).join(), sure].join();
    if (sig !== esSig || !ES.firstChild) {
      esSig = sig; ES.innerHTML = "<h2>Hand down the quinta</h2><p>Give it to the next generation. Money, helpers and upgrades start again. Land, village houses, tiles and heirlooms stay, and you gain <b>roots</b>: each of the first 60 makes everything work 5% faster, for ever, and later ones a little less.</p><p id=es-r></p>";
      var w = el("div", "btns"), b = el("button", "btn main", g < 1 ? "Not enough earned yet" : sure ? "Yes, hand it down for " + g + (g > 1 ? " roots" : " root") : "Hand it down: +" + g + (g > 1 ? " roots" : " root")); b.disabled = g < 1; w.append(b); if (sure) { var no = el("button", "btn", "Not yet"); no.onclick = function () { sure = false; estate(); }; w.append(no); } ES.append(w);
      b.onclick = function () { if (!sure) { sure = true; estate(); return; } sure = false; var got = G.handDown(); S.play("award"); save(); upSig = orSig = "?"; refresh(); toast("Generation <b>" + G.s.gen + "</b> takes over with " + got + " new roots."); };
      ES.append(el("h2", "", "Heirlooms")); ES.append(el("p", "soft", "You have " + G.rootsLeft() + " roots to spend. Spent roots keep their bonus."));
      D.heirlooms.forEach(function (h) { var own = s.heir[h.id], can = !own && G.rootsLeft() >= h.cost, r = el("button", "row" + (can || own ? " can" : ""), "<img alt='' src='" + icon("ancient") + "'><span><span class=n>" + h.name + "</span><span class=d>" + h.text + "</span></span><span class=c>" + (own ? "Yours" : h.cost + (h.cost > 1 ? " roots" : " root")) + "</span>"); r.onclick = function () { if (G.buyHeir(h)) { S.play("up"); refresh(); } else if (!own) S.play("no"); }; ES.append(r); });
      ES.append(el("h2", "", "The books")); ES.append(el("div", "stats")); ES.lastChild.id = "es-s";
    }
    html($("es-r"), "Earned in this generation: <b>" + eur(s.run) + "</b>. Next root at " + eur(G.nextRoot()) + ".");
    html($("es-s"), [["Age", D.ages[G.age()]], ["Generation", s.gen], ["Roots", s.roots], ["Earned in all", eur(s.total)], ["Olives picked", kg(s.st.kg)], ["Oil pressed", lit(s.st.litres)], ["Oil per kg", G.f.yield.toFixed(3) + " L"], ["Orders filled", s.st.orders], ["Price bonus from orders", "+" + Math.min(100, s.rep) + "%"], ["Golden olives", s.st.gold], ["Taps", s.st.taps.toLocaleString("en")], ["Time played", long(s.st.time)]].map(function (r) { return "<span>" + r[0] + "</span><span>" + r[1] + "</span>"; }).join(""));
  }

  /* ---- tabs ---- */
  /* two pages can share one tab */
  var PAIR = { up: [["up", "Upgrades"], ["lab", "Laboratory"]], estate: [["estate", "The quinta"], ["tiles", "Tiles"]] }, HOME = { lab: "up", tiles: "estate" };
  Object.keys(PAIR).forEach(function (k) { PAIR[k].forEach(function (q) { var g = el("div", "seg"); PAIR[k].forEach(function (z) { var b = el("button", z[0] === q[0] ? "on" : "", z[1]); b.onclick = function () { open(z[0]); }; g.append(b); }); $("p-" + q[0]).prepend(g); }); });
  function open(p) { page = p; sure = false; document.body.dataset.page = p; [].forEach.call(document.querySelectorAll(".page"), function (e) { e.hidden = e.id !== "p-" + p; }); [].forEach.call($("tabs").children, function (b) { b.setAttribute("aria-selected", b.dataset.p === (HOME[p] || p)); }); refresh(); }
  $("tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) open(b.dataset.p); });
  function layout() { document.documentElement.style.setProperty("--ph", $("panels").offsetHeight + "px"); if (wide.matches && page === "shop") open("up"); }
  addEventListener("resize", layout);

  /* ---- numbers on screen ---- */
  var seenOrders = 0;
  function refresh() {
    var s = G.s, wv = G.wave(), c = G.chain(), auto = c.r.every(function (r) { return r > 0; });
    put($("money"), eur(s.money)); put($("inc"), auto ? eur(G.holding ? 0 : c.income) + " a second" : D.STAGES.map(function (q, i) { return c.r[i] > 0 ? "" : q.name.toLowerCase(); }).filter(Boolean).length + " stages by hand");
    put($("price"), eur(+G.priceNow.toFixed(2)) + (wv > 1.15 ? " ▲" : wv < .87 ? " ▼" : "")); $("f-price").className = wv > 1.15 ? "good" : wv < .87 ? "bad" : "";
    $("f-acid").hidden = !s.quality; put($("acid"), s.acid.toFixed(2) + "%"); put($("grade"), G.grade()); $("f-acid").className = s.acid > .8 ? "bad" : s.acid <= .5 ? "good" : "";
    var se = D.seasons[G.season()]; put($("season"), se.name); put($("season2"), "for " + clock(G.seasonLeft())); $("f-season").title = se.text;
    panels.forEach(function (p, k) {
      var st = D.STAGES[k], r = k < 2 ? kg(c.r[k]) : k === 2 ? lit(G.rate[2] * G.f.yield) : lit(G.sellRate()); put(p.rate, G.rate[k] > 0 ? r + "/s" : "by hand"); cls(p.b, "slow", auto && c.stage === k);
      var have = [s.nets, s.yard, s.oil][k], cap = [G.netCap, G.yardCap, G.tankCap][k];
      put(p.pile, k === 3 ? (G.holding ? "holding the oil" : se.stage === 3 ? "August rush" : "selling at " + eur(+G.priceNow.toFixed(2))) : k === 1 && G.climb < .98 && r && G.rate[1] > 0 ? "the climb is too slow" : k === 1 && s.lot > s.yard ? kg(s.lot) + " at the tractor" : (k < 2 ? kg(have) : lit(have)) + " " + st.pile); p.bar.style.setProperty("--f", k === 3 ? Math.min(1, Math.max(0, (s.wave - .6) / 1.1)) : Math.min(1, have / cap)); cls(p.b, "full", k < 3 && have > cap * .98);
      var j = jobs[k], wait = s.ready[k]; j.b.disabled = wait > 0; put(j.t, wait > 0 ? clock(wait) : s.best[k] ? "best " + Math.round(s.best[k] * 100) + "%" : "bonus"); if (wait > 0) j.b.style.setProperty("--p", (1 - wait / (300 * G.f.cool)) * 100 + "%"); put(j.q, qty ? "×" + qty : "max");
    });
    tools(); S.mat = s.kit[0];
    var top = [-1, -1, -1, -1]; D.buildings.forEach(function (b) { if (s.n[b.id]) top[b.stage] = Math.max(top[b.stage], b.tier); });
    D.buildings.forEach(function (b) {
      var r = rows[b.id], show = b.tier <= top[b.stage] + 2; r.r.style.display = show ? "" : "none"; if (!show) return; var n = qty || Math.max(1, G.maxBuy(b)), cost = G.cost(b, n), own = G.count(b.id), one = G.each[b.id];
      put(r.o, own ? String(own) : ""); put(r.c, eur(cost) + (n > 1 ? " ×" + n : "")); cls(r.r, "can", cost <= s.money); put(r.d, "+" + (b.stage < 2 ? kg(one) : b.stage === 2 ? lit(one * G.f.yield) : lit(one * .15)) + "/s each");
    });
    var ups = D.upgrades.filter(function (u) { return u.cost <= s.money && G.upVisible(u); }).length;  var wait = s.orders.filter(function (o) { return !o.on; }).length; put($("n-or"), wait ? String(wait) : ""); put($("n-es"), G.rootsLeft() && D.heirlooms.some(function (h) { return !s.heir[h.id] && h.cost <= G.rootsLeft(); }) ? "!" : "");
    if (page === "up") upgrades(); if (page === "orders") orders(); if (page === "tiles") tiles(); if (page === "estate") estate(); if (page === "lab") lab(); if (page === "land") land(); if (page === "folk") people(); put($("n-fo"), s.crew.some(function (w) { return w.st === "nap"; }) ? "z" : D.village.some(function (h) { return !s.village[h.id] && h.cost <= s.money; }) || (s.total > 300 && !s.crew.length && s.step > 5) ? "!" : ""); put($("n-ld"), D.plots.some(function (d, i) { var p = s.land[d.id]; return p ? !p.v && p.soil >= .3 && G.plantCost(i) <= s.money : d.cost <= s.money && G.reach(i); }) ? "!" : ""); var free = !s.lab.on && s.total >= 5e4 && D.lab.filter(function (l) { return !s.lab.done[l.id]; }).slice(0, 4).some(function (l) { return l.cost <= s.money; }); put($("n-up"), ups ? String(ups) : free ? "!" : ""); if (s.lab.done.leaf) { var tip = G.advice(); D.buildings.forEach(function (b) { cls(rows[b.id].r, "best", b === tip); }); }
    var bf = s.buffs.map(function (b) { return "<span style='--p:" + Math.round(b.t / b.max * 100) + "%'>" + b.name + " " + Math.ceil(b.t) + "</span>"; }); if (s.fly > 0) bf.unshift("<span class=bad>Olive fly</span>"); html($("buffs"), bf.join(""));
    var m = $("hold"); m.hidden = s.total < 3000; put(m, s.broker && G.f.broker ? "Broker sells" : s.hold ? "Holding oil" : "Selling"); m.setAttribute("aria-pressed", !s.hold);
  }
  $("hold").onclick = function () { var s = G.s; if (s.broker) { s.broker = false; s.hold = false; } else if (s.hold) { s.hold = false; s.broker = !!G.f.broker; } else s.hold = true; S.play("buy"); toast(s.broker ? "The broker sells only when the price is fair." : s.hold ? "Oil stays in the tank. Wait for a better price." : "Selling again."); G.tick(.001); refresh(); };

  /* ---- first steps ---- */
  function steps() {
    var s = G.s, t = "", w = -1, r = G.rate; if (s.step >= 6) { put($("hint"), ""); panels.forEach(function (p) { cls(p.b, "want", false); }); return; }
    if (s.step === 0 && (s.nets >= 10 || s.lot + s.yard > 0)) s.step = 1; if (s.step === 1 && s.nets < 1 && s.lot < 1 && s.yard > 0) s.step = 2; if (s.step === 2 && s.oil > 0 && s.yard < .5) s.step = 3; if (s.step === 3 && s.total > 0 && s.oil < .05) s.step = 4; if (s.step < 5 && G.owned() > 0) s.step = 5; if (r.every(function (x) { return x > 0; })) { s.step = 6; toast("It runs by itself now. The chain is as fast as its <b>slowest</b> stage."); refresh(); }
    if (s.step === 0) { t = "Tap the tree until ten kilos are in the nets"; w = 0; } if (s.step === 1) { t = s.lot > 0 && s.nets < 1 ? "Now tap the road: on to the mill" : "Tap the steps: carry them up the hill to the road"; w = 1; } if (s.step === 2) { t = "Tap the mill to press the oil"; w = 2; } if (s.step === 3) { t = "Tap the market to sell it"; w = 3; }
    if (s.step === 4) t = s.money >= 15 ? "Hire a basket picker in the grove list" : "Again! At €15 you can hire help"; if (s.step === 5) { w = r.findIndex(function (x) { return !(x > 0); }); t = ["The grove needs a picker", "The road needs a donkey", "The mill needs a mortar", "The market needs a kitchen door"][w]; }
    put($("hint"), t); panels.forEach(function (p, i) { cls(p.b, "want", i === w); });
  }

  /* ---- golden olives and flies ---- */
  var gold = null, fly = null;
  function spot(e, k) { var P = $("panels").getBoundingClientRect(), b = k == null ? P : panels[k].b.getBoundingClientRect(); e.style.left = b.left - P.left + 6 + Math.random() * Math.max(0, b.width - 90) + "px"; e.style.top = b.top - P.top + 4 + Math.random() * Math.max(0, b.height - 110) + "px"; }
  function flyer(kind, k, hit) { var b = el("button", "flyer " + kind, "<img alt='' src='" + icon(kind) + "'>"); b.setAttribute("aria-label", kind === "gold" ? "Golden olive" : kind === "nap" ? "Wake up" : "Olive fly"); spot(b, k); b.addEventListener("pointerdown", function (e) { e.stopPropagation(); b._hit = 1; hit(); }); b.onclick = function () { if (!b._hit) hit(); }; $("panels").append(b); return b; }
  function visitors(dt) {
    var s = G.s; if (s.step < 6) return;
    if (gold) { gold.t -= dt; if (s.lab.done.magpie && gold.t < 6) gold.take(); else if (gold.t <= 0) { gold.e.remove(); gold = null; } }
    else { s.nextGold -= dt * G.f.luck; if (s.nextGold <= 0) { s.nextGold = 110 + Math.random() * 120; var take = function () { if (!gold) return; gold.e.remove(); gold = null; S.wake(); S.play("gold"); var g = G.golden(); toast("<b>" + g[0] + "</b><br>" + (typeof g[1] === "number" ? eur(g[1]) : g[1])); refresh(); }; gold = { t: 14, take: take, e: flyer("gold", null, take) }; } }
    if (s.fly > 0) { if (!fly) { fly = { t: 0, e: flyer("fly", 0, function () { if (!fly) return; fly.e.remove(); fly = null; G.s.fly = 0; G.s.st.flies++; S.wake(); S.play("buzz"); G.calc(); refresh(); }) }; } fly.t += dt; if (fly.t > 1.3 && !calm) { fly.t = 0; spot(fly.e, 0); } }
    else { if (fly) { fly.e.remove(); fly = null; } if (s.quality) { s.nextFly -= dt * (1 + G.landInfo().org - .9 * G.landInfo().spray); if (s.nextFly <= 0) { s.nextFly = 260 + Math.random() * 260; if (s.lab.done.scare) { s.st.flies++; toast("The scarecrow drone chased off an olive fly."); return; } s.fly = 60; toast("An olive fly. The grove works 30% slower until you chase it off."); } } }
  }
  var naps = {};
  function sleepers() {
    var on = {}; G.s.crew.forEach(function (w) { if (w.st !== "nap") return; on[w.id] = 1; if (!naps[w.id]) naps[w.id] = flyer("nap", w.job === 4 ? 1 : w.job, function () { G.wake(w); S.wake(); S.play("whack"); sleepers(); refresh(); }); });
    for (var k in naps) if (!on[k]) { naps[k].remove(); delete naps[k]; }
  }
  G.on = function (what, a) {
    if (what === "ach") { toast("New tile: <b>" + a.name + "</b>"); S.play("award"); }
    if (what === "filled") { toast(a.who + " paid <b>" + eur(a.pay) + "</b>"); S.play("sell"); }
    if (what === "lost") toast(a.who + " got tired of waiting."); if (what === "order" && page !== "orders") S.play("note");
    if (what === "age") { toast("<b>" + D.ages[a] + "</b> begins. Everything works 15% faster."); S.play("award"); }
    if (what === "lab") { toast("Now known: <b>" + a.name + "</b>"); S.play("award"); }
    if (what === "label") { toast("<b>" + a.name + "</b> has the organic label. Its oil sells for 50% more."); S.play("award"); }
    if (what === "nap") toast(person(a) + " fell asleep on the job. Tap to wake.");
    if (what === "away") toast(person(a) + " did not show up for work.");
    if (what === "ran") { toast(a[1] > 0 ? person(a[0]) + " ran off with <b>" + eur(a[1]) + "</b>." : person(a[0]) + " ran off, but spent it all in your tavern."); S.play("no"); }
    if (what === "bye") toast(person(a) + " goes home to study something with sustainability, and tells everyone about your oil.");
    if (what === "kid") { toast(a[1] === "kid" ? "It is a " + a[0].sex + "! " + person(a[0]) + " is born." : a[1] === "teen" ? person(a[0]) + " is a teenager now. Good luck." : person(a[0]) + " is grown up and works for the family."); S.play(a[1] === "teen" ? "no" : "award"); }
    if (what === "tired") { toast("The soil of <b>" + a.name + "</b> is worn out. Trees are losing their leaves."); S.play("no"); }
    if (what === "dead") { toast("<b>" + a.name + "</b> is dead ground. The trees are gone, and only clover grows there now."); S.play("no"); }
    if (what === "subsidy") { toast("EU subsidy: <b>" + eur(a) + "</b><br>New season: " + G.harvest() + " harvest, " + Math.round(G.s.org.luck * 100) + "%"); S.play("sell"); }
    if (what === "quality") toast("People now ask about <b>acidity</b>. Olives that wait too long go sour. Under 0.8% is extra virgin and pays more.");
  };

  /* ---- the ticker ---- */
  var newsLast = "", newsT = 0, seasonLast = -1;
  function ticker(dt) { newsT -= dt; var k = G.season(), s = null; if (k !== seasonLast) { if (seasonLast >= 0 || G.s.step >= 6) s = D.seasons[k].name + ". " + D.seasons[k].text + "."; seasonLast = k; } if (!s && newsT > 0) return; newsT = 11; if (!s) { var l = D.news.filter(function (n) { return n[0] !== newsLast && (!n[1] || n[1](G)); }); s = newsLast = l[Math.floor(Math.random() * l.length)][0]; } $("news").style.opacity = 0; setTimeout(function () { $("news").textContent = s; $("news").style.opacity = 1; }, 380); }

  /* ---- dialogs ---- */
  function dialog(c) { var v = $("veil"); v.innerHTML = ""; v.append(c); v.hidden = false; var b = c.querySelector("button"); if (b) b.focus({ preventScroll: true }); }
  function close() { $("veil").hidden = true; $("veil").innerHTML = ""; job = null; }
  function button(s, f, c) { var b = el("button", "btn " + (c || ""), s); b.onclick = f; return b; }
  $("set").onclick = function settings() {
    var c = el("div", "card", "<h2>Settings</h2>"), w = el("div", "btns"); w.append(button("Sounds: " + (set().sound ? "on" : "off"), function () { sound(); settings(); }), button("Tiles: " + (set().plain ? "off" : "on"), function () { set().plain = !set().plain; look(); settings(); }), button("Guitar: " + (set().music ? "on" : "off"), function () { music(); settings(); })); c.append(w);
    c.append(el("p", "", "The game saves itself in this browser. Copy this code to move it to another device, or paste one here.")); var t = el("textarea"); t.setAttribute("aria-label", "Save code"); t.spellcheck = false; t.value = btoa(unescape(encodeURIComponent(G.save()))); c.append(t); w = el("div", "btns");
    w.append(button("Copy", function () { t.select(); var ok = function () { toast("Copied."); }; if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, function () { document.execCommand("copy"); ok(); }); else { document.execCommand("copy"); ok(); } }), button("Load this code", function () { try { G.load(decodeURIComponent(escape(atob(t.value.trim())))); apply(); upSig = orSig = esSig = "?"; tiSig = -1; close(); save(); refresh(); steps(); toast("Loaded."); } catch (e) { toast("That is not an Oliveiro code."); } })); c.append(w);
    var z = button("Start over", function () { if (!z._s) { z._s = 1; z.textContent = "Really erase everything?"; return; } var q = set(); G.reset(); G.s.set = q; upSig = orSig = esSig = "?"; tiSig = -1; panels[1].cars = []; close(); save(); refresh(); steps(); }, "warn"); w = el("div", "btns"); w.append(z, button("Close", close, "main")); c.append(w); dialog(c);
  };
  function apply() { var q = set(); S.on = q.sound; S.setMusic(q.music); if (!!q.plain !== OlvArt.isPlain()) look(); $("snd").setAttribute("aria-pressed", q.sound); $("mus").setAttribute("aria-pressed", q.music); }
  function look() {
    var on = !!set().plain; OlvArt.setPlain(on); document.body.classList.toggle("plain", on); icon.clear(); panels.forEach(function (p) { p.w = 0; });
    D.buildings.forEach(function (b) { rows[b.id].r.querySelector("img").src = icon(b.id); }); UP.innerHTML = ES.innerHTML = OR.innerHTML = LA.innerHTML = ""; upSig = esSig = orSig = "?"; refresh();
  }
  function sound() { set().sound = !set().sound; apply(); S.wake(); S.play("pick"); } function music() { set().music = !set().music; S.wake(); apply(); }
  $("snd").onclick = sound; $("mus").onclick = music;

  /* ---- the four jobs ---- */
  var job = null;
  function play(k) {
    S.wake(); var J = OlvJobs.list[k], c = el("div", "card play", "<div class=r><h2>" + J.info.title + "</h2></div><canvas></canvas><p>" + J.info.how + "</p><div class=btns></div>"), cv = c.querySelector("canvas"), bt = c.querySelector(".btns"); c.querySelector(".r").append(button("Leave", close)); dialog(c);
    var w = cv.clientWidth * Math.min(2.5, devicePixelRatio || 1); cv.width = w; cv.height = w * .75; var z = w / 400, j = new J(); job = { j: j, k: k, x: cv.getContext("2d"), z: z, bg: OlvJobs.backdrop(k, z), wait: true, bt: bt, p: c.querySelector("p") }; if (j.init) j.init(z);
    var go = button("Start", function () { bt.innerHTML = ""; job.wait = false; J.info.buttons.forEach(function (q) { var b = el("button", "hold", q[1]); b.type = "button"; function on(e) { e.preventDefault(); j[q[0]] = true; if (j.press) j.press(q[0]); b.classList.add("on"); } function off() { j[q[0]] = false; b.classList.remove("on"); } b.addEventListener("pointerdown", function (e) { try { b.setPointerCapture(e.pointerId); } catch (x) {} on(e); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { b.addEventListener(n, off); }); b.addEventListener("contextmenu", function (e) { e.preventDefault(); }); bt.append(b); }); }, "main"); bt.append(go); go.focus({ preventScroll: true });
    if (j.move) { cv.addEventListener("pointermove", function (e) { var b = cv.getBoundingClientRect(); if (e.pointerType === "mouse") j.move((e.clientX - b.left) / b.width * 400, (e.clientY - b.top) / b.height * 300); }); cv.addEventListener("pointerleave", function () { j.hover = null; }); }
    cv.addEventListener("pointerdown", function (e) { e.preventDefault(); if (!job || job.wait || !j.down) return; var b = cv.getBoundingClientRect(); j.down((e.clientX - b.left) / b.width * 400, (e.clientY - b.top) / b.height * 300); });
    job.draw = function () { OlvArt.use(["leaf", "land", "metal", "town"][job.k]); var x = job.x; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(job.bg, 0, 0, cv.width, cv.height); x.setTransform(z, 0, 0, z, 0, 0); x.lineJoin = x.lineCap = "round"; j.draw(x); OlvArt.use(""); }; job.draw();
  }
  function jobStep(dt) {
    if (!job || job.wait) return; var n = Math.max(1, Math.ceil(dt / .009)), end = false; for (var i = 0; i < n && !end; i++) end = job.j.step(dt / n); job.draw(); if (!end) return;
    if (job.j.dbl) G.s.st.dbl++; var sc = job.j.score(), k = job.k, pay = G.job(k, sc), w = job.bt; job.wait = true; w.innerHTML = ""; var what = ["the grove works " + num(1 + 2 * sc) + " times as fast", "the road works " + num(1 + 2 * sc) + " times as fast", "the mill works " + num(1 + 1.5 * sc) + " times as fast and acidity is lower", "oil sells for " + Math.round(sc * 100) + "% more"][k];
    job.p.innerHTML = "<span class=big>" + Math.round(sc * 100) + "%</span><br>" + (sc > 0 ? "You earned <b>" + eur(pay) + "</b>." + (sc > .15 ? " For 90 seconds " + what + "." : "") : k === 1 ? "The olives did not make it to the mill." : "Better luck next time."); w.append(button("Back to the quinta", close, "main")); S.play(sc > .6 ? "award" : "up"); refresh();
  }
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$("veil").hidden) return close(); if (/TEXTAREA|INPUT/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return;
    if (job && !job.wait) { var j = job.j, a = { ArrowRight: "gas", ArrowUp: "gas", ArrowLeft: "brake", ArrowDown: "brake", " ": job.k === 3 ? "deal" : "gas" }[e.key]; if (a) { e.preventDefault(); j[a] = true; if (j.press && !e.repeat) j.press(a); } return; }
    if (!e.repeat && $("veil").hidden && "1234".indexOf(e.key) >= 0) tap(+e.key - 1);
  });
  addEventListener("keyup", function (e) { if (job) { if (/ArrowRight|ArrowUp| /.test(e.key)) job.j.gas = false; if (/ArrowLeft|ArrowDown/.test(e.key)) job.j.brake = false; } });

  /* ---- the clock ---- */
  var last = performance.now(), ui = 0, art = 0;
  function frame(now) {
    requestAnimationFrame(frame); var dt = (now - last) / 1000; last = now; if (dt <= 0) return;
    if (dt > 60) { var x = G.away(dt); save(); if (x > 0) welcome(dt, x); dt = .1; } else if (dt > 1) { for (var i = 0; i < 60; i++) G.tick(dt / 60); dt = .05; } else G.tick(dt);
    jobStep(Math.min(dt, .05)); visitors(dt); sleepers(); ui += dt; art += dt; if (ui > .12) { ticker(ui); ui = 0; refresh(); if (G.s.step < 6 || $("hint")._s) steps(); }
    if (art > .03 && !job) { panels.forEach(function (p) { p.draw(G, Math.min(art, .1)); }); art = 0; }
  }
  function welcome(secs, x) { if (!$("veil").hidden) return; var c = el("div", "card", "<h2>Welcome back</h2><p>You were away for " + long(secs) + ". The quinta kept going and earned</p><p class=big>" + eur(x) + "</p>"), w = el("div", "btns"); w.append(button("Thank you", close, "main")); c.append(w); dialog(c); }
  if (document.fonts && document.fonts.load) document.fonts.load("700 15px 'Alegreya Sans'");
  if (set().plain === undefined) set().plain = true;
  setTimeout(function () { OlvLand.prepare(); panels.forEach(function (p) { p.w = 0; }); }, 300);
  apply(); ["pointerup", "click", "keydown"].forEach(function (n) { addEventListener(n, function () { S.wake(); if (set().music) S.setMusic(true); }, true); }); pick(0); open(wide.matches ? "up" : "shop"); layout(); steps(); refresh(); if (back && back.got > 0) welcome(back.secs, back.got); requestAnimationFrame(frame);
  if (location.hostname === "localhost") window.OLVTEST = { G: G, refresh: refresh, open: open, play: play, job: function () { return job; } };
})();
