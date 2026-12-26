/* Olival: the map. A clean illustrated photograph of the valley from straight above, with full 2D pan & zoom and uncluttered landmarks. */
import * as T from "./three.full.js?v=347";
import { chosen, way as wayTo } from "./trail.js?v=347";
import { by } from "./input.js?v=347";
import { road, height, riverAt, X0, X1, Z0, Z1, PLACE, VIL, ROAD, STREET, VLANE } from "./map.js?v=347";

const W0 = X1 - X0, H0 = Z1 - Z0, SCALE = matchMedia("(pointer: coarse)").matches ? 2 : 2.6;
export const NAMES = { house: "Your house", mill: "Mill", coop: "Cooperative", super: "Supermarket", city: "Specialty shop", health: "Pharmacy", garage: "Garage", tools: "Tool shop", stand: "Car dealer", tech: "Robots and drones", cafe: "Internet café", market: "Market", tavern: "Tavern", bank: "Bank", hall: "Mayor" };
const COLOUR = { worker: "#8a6fb0", seek: "#f4e3a0", npc: "#3f7fc0", ride: "#5b626c", mine: "#fff6df", order: "#e87b0c", place: "#fbf5e6", way: "#d6318a" };

export function chart(c) {
  const { S, W, $ } = c, small = $("map"), big = $("bigmap"), x = small.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1); let photo = null, at = 0, open = false, scale = 1;
  small.width = small.height = 168 * dpr;

  function shoot() {
    const w = Math.round(W0 * SCALE), h = Math.round(H0 * SCALE), cam = new T.PerspectiveCamera(2 * Math.atan(H0 / 9000) * 180 / Math.PI, W0 / H0, 4000, 4800), hide = [], fog = W.scene.fog, sky = W.scene.background, see = o => { if (o && o.visible) { o.visible = false; hide.push(o); } };
    cam.position.set((X0 + X1) / 2, 4500, (Z0 + Z1) / 2); cam.up.set(0, 0, -1); cam.lookAt((X0 + X1) / 2, 0, (Z0 + Z1) / 2); cam.updateMatrixWorld();
    for (const m of [W.people, W.rides, W.crowd, W.seekers, W.hosts || new Map()]) for (const o of m.values()) see(o); if (W.big) see(W.big.g); see(W.dome); see(W.ol); see(W.lamp); see(W.pm); see(W.smMesh); see(W.lm); see(W.printMesh); see(W.flowerMesh); see(W.lay); see(W.fl); for (const q of [W.game, W.mine && { l: [], p: W.mine }]) if (q && q.p.ball) { see(q.p.ball); for (const o of q.l) see(o); } if (W.wings) { see(W.wings.body); see(W.wings.wing); } if (W.pets) for (const o of [...(W.pets.dog ? [W.pets.dog] : []), W.pets.cat, W.pets.hens.body, W.pets.hens.leg]) see(o); for (const f of W.flies || []) see(f.g); for (const l of W.locals || []) see(l.o); for (const k of W.kinds) for (const m of k.all) see(m); for (const m of W.hills) see(m); for (const o of W.cars) see(o); for (const r of Object.values(W.rooms)) r.open(null);
    /* no haze and no shadows on the map, but by numbers only: without the haze or the shadows every material would be made a second time, which took most of the start */ const near = fog.near, sh = W.rings.map(l => [l.shadow.matrix.clone(), l.shadow.needsUpdate]); fog.near = 1e7; for (const l of W.rings) { l.shadow.matrix.makeScale(0, 0, 0).setPosition(9, 9, 9); l.shadow.needsUpdate = false; } const sun = W.sun.intensity, amb = W.sky.intensity, sc = W.sun.color.clone(), kc = W.sky.color.clone(); W.sun.intensity = 2.2; W.sky.intensity = 1.5; W.sun.color.set("#fff4e2"); W.sky.color.set("#fff6e4"); const day = W.wm.uniforms.day.value; W.wm.uniforms.day.value = 1;
    const cv = photo || document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d"), pr = W.r.getPixelRatio(); W.r.setPixelRatio(1); W.r.setSize(w, h, false); W.r.render(W.scene, cam); g.drawImage(W.r.domElement, 0, 0, w, h); W.r.setPixelRatio(pr); W.size(); W.sun.intensity = sun; W.sky.intensity = amb; W.sun.color.copy(sc); W.sky.color.copy(kc); W.rings.forEach((l, i) => { l.shadow.matrix.copy(sh[i][0]); l.shadow.needsUpdate = sh[i][1]; }); fog.near = near; W.scene.background = sky; W.wm.uniforms.day.value = day; for (const o of hide) o.visible = true;
    /* crisp Douro river & warm illustrated road */
    g.fillStyle = "#69a0b4"; for (let i = 0; i < w; i += 3) for (let j = 0; j < h; j += 3) { const X = X0 + i / SCALE, Z = Z0 + j / SCALE; if (riverAt(X, Z) < 20 && height(X, Z) < .15) g.fillRect(i, j, 3, 3); }
    g.lineJoin = g.lineCap = "round"; for (const [col, lw] of [["rgba(70,52,34,.55)", 5.6], ["#f3e2bb", 3.6]]) { g.strokeStyle = col; g.lineWidth = lw * SCALE; g.beginPath(); for (const l of [STREET, VLANE, ROAD]) l.forEach((q, i) => g[i ? "lineTo" : "moveTo"]((q[0] - X0) * SCALE, (q[1] - Z0) * SCALE)); g.stroke(); }
    photo = cv; W.dirty = true; keep();
  }
  /* the photograph costs a good part of the start, so it is kept for the next one: same game version, same valley, same buildings */
  const kept = () => [new URL(import.meta.url).search, S.s.land, !!S.s.ownPress, SCALE].join(), shelf = () => self.caches && caches.open("olival-map");
  async function recall() { try { const r = await (await shelf())?.match("photo"); if (!r || r.headers.get("tag") !== kept()) return; const i = await createImageBitmap(await r.blob()), cv = document.createElement("canvas"); cv.width = i.width; cv.height = i.height; cv.getContext("2d").drawImage(i, 0, 0); photo = cv; } catch (e) { /* no room or not allowed: it is taken anew */ } }
  function keep() { const tag = kept(); photo.toBlob(async b => { try { await (await shelf())?.put("photo", new Response(b, { headers: { tag } })); } catch (e) { /* the same */ } }, "image/jpeg", .9); }
  function things(full) {
    const s = S.s, l = []; for (const k in NAMES) l.push([PLACE[k][0], PLACE[k][1], "place", NAMES[k]]); if (s.ownPress) l.push([...PLACE.own, "place", "Your press"]);
    if (!full) for (const b of s.buckets) l.push([b.x, b.z, "bucket"]);
    for (const r of s.rides) { const o = W.rides.get(r.id); if (o && r.by !== -7) l.push([o.position.x, o.position.z, "ride", r.name]); }
    if (!full) for (const n of W.npc) l.push([n.x, n.z, "npc", ""]);
    for (const b of s.bots || []) l.push([b.x, b.z, "ride"]);
    for (const o of W.seekers.values()) if (o.visible) l.push([o.position.x, o.position.z, "seek"]);
    for (const w of s.workers) if (w.st !== "home" && w.st !== "boss") { const o = W.people.get(w.id), p = o && o.visible ? o.position : w; l.push([p.x, p.z, "worker", w.name.split(" ")[0]]); }
    return l;
  }
  const pill = (g, px, py, u, text, bg = "#fbf5e6", fg = "#2b2420") => {
    g.font = `700 ${12.5 * u}px "Alegreya Sans", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const m = g.measureText(text).width + 12 * u, hh = 19 * u, rx = px - m / 2, ry = py - hh / 2;
    g.fillStyle = bg; g.strokeStyle = "#2b2420"; g.lineWidth = 1.6 * u;
    g.beginPath(); g.roundRect ? g.roundRect(rx, ry, m, hh, 6 * u) : g.rect(rx, ry, m, hh); g.fill(); g.stroke();
    g.fillStyle = fg; g.fillText(text, px, py + .5 * u); g.textBaseline = "alphabetic";
  };
  function dot(g, px, py, k, u) {
    g.lineWidth = 1.6 * u; g.strokeStyle = "#2b2420"; g.fillStyle = COLOUR[k] || "#26202a"; g.beginPath();
    if (k === "ride") g.rect(px - 3.6 * u, py - 3.6 * u, 7.2 * u, 7.2 * u);
    else g.arc(px, py, (k === "bucket" ? 2.2 : k === "place" ? 3.5 : 4.1) * u, 0, 7);
    g.fill(); g.stroke();
  }
  const arrow = (g, px, py, a, u) => { g.save(); g.translate(px, py); g.rotate(a); g.beginPath(); g.moveTo(0, -8.5 * u); g.lineTo(6.2 * u, 7.2 * u); g.lineTo(0, 3.6 * u); g.lineTo(-6.2 * u, 7.2 * u); g.closePath(); g.fillStyle = "#fff"; g.strokeStyle = "#2b2420"; g.lineWidth = 2 * u; g.fill(); g.stroke(); g.restore(); };
  const home = (g, px, py, u) => { g.beginPath(); for (const [a, b] of [[-8, 0], [0, -8], [8, 0], [5.5, 0], [5.5, 7], [-5.5, 7], [-5.5, 0]]) g.lineTo(px + a * u, py + b * u); g.closePath(); g.fillStyle = "#2f5d92"; g.strokeStyle = "#fff"; g.lineWidth = 2 * u; g.lineJoin = "round"; g.stroke(); g.fill(); };
  const flag = (g, px, py, u, col = COLOUR.way) => { const w = (performance.now() / 1300) % 1; g.strokeStyle = col; g.globalAlpha = 1 - w; g.lineWidth = 3 * u; g.beginPath(); g.arc(px, py, (6 + 11 * w) * u, 0, 7); g.stroke(); g.globalAlpha = 1; g.fillStyle = col; g.strokeStyle = "#fff"; g.lineWidth = 2 * u; g.beginPath(); g.arc(px, py, 6.6 * u, 0, 7); g.fill(); g.stroke(); };

  /* the way along the road to o, on the round map and on the big one */
  function way_(g, to, me, o, u, most = 1e4) {
    const q = o && wayTo(me.x, me.z, o); if (!q) return; const L = Math.min(most, Math.abs(q.s1 - q.s0)); g.beginPath(); for (let d = 0; ; d = Math.min(L, d + 5)) { const r = road(q.s0 + q.w * d); g[d ? "lineTo" : "moveTo"](...to(r.x, r.z)); if (d >= L) break; }
    g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#fff"; g.lineWidth = 6.5 * u; g.stroke(); g.strokeStyle = o.c; g.lineWidth = 4 * u; g.stroke();
  }
  function mini() {
    const me = c.me(), R = small.width / 2, k = R / (me.ride ? 94 : 56), a = me.yaw, cs = Math.cos(a), sn = Math.sin(a), to = (X, Z) => { const dx = X - me.x, dz = Z - me.z; return [R + (dx * cs - dz * sn) * k, R + (dx * sn + dz * cs) * k]; };
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#a9b183"; x.fillRect(0, 0, R * 2, R * 2); x.save(); x.translate(R, R); x.rotate(a); x.scale(k / SCALE, k / SCALE); x.drawImage(photo, -(me.x - X0) * SCALE, -(me.z - Z0) * SCALE); x.restore();
    /* the way along the road while you drive */
    way_(x, to, me, me.ride && chosen(c.targets()), dpr, 260);
    for (const i in S.s.trees) { const q = W.slots[i], t = S.s.trees[i], [px, py] = to(q.x, q.z); if (Math.hypot(px - R, py - R) > R) continue; x.fillStyle = "#6d8058"; x.beginPath(); x.arc(px, py, 2.5 * k * (.3 + .5 * t.age), 0, 7); x.fill(); if (t.kg > 4 && t.r > .5) { x.fillStyle = "#2b2230"; x.beginPath(); x.arc(px, py, 1.05 * k, 0, 7); x.fill(); } }
    for (const [X, Z, kind] of things(false)) { const [px, py] = to(X, Z); if (Math.hypot(px - R, py - R) < R - 3) dot(x, px, py, kind, dpr); }
    { let [px, py] = to(...PLACE.house); const d = Math.hypot(px - R, py - R), m = R - 10 * dpr; if (d > m) { px = R + (px - R) / d * m; py = R + (py - R) / d * m; } home(x, px, py, dpr); }
    for (const w of c.targets()) { let [px, py] = to(w.x, w.z); const d = Math.hypot(px - R, py - R), m = R - 9 * dpr; if (d > m) { px = R + (px - R) / d * m; py = R + (py - R) / d * m; } flag(x, px, py, dpr, w.c); }
    arrow(x, R, R, a - me.a + Math.PI, dpr);
    const n = [R + sn * -(R - 11 * dpr), R - cs * (R - 11 * dpr)]; x.font = `800 ${12 * dpr}px "Alegreya Sans", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 3 * dpr; x.strokeStyle = "#fbf5e6"; x.fillStyle = "#b2452f"; x.strokeText("N", n[0], n[1]); x.fillText("N", n[0], n[1]); x.textBaseline = "alphabetic";
  }

  const view = { cx: 0, cz: 0, z: 1, ox: 0, oy: 0 };
  function clampView(w, h) {
    const base = Math.min(w / W0, h / H0); scale = base * view.z;
    const mw = W0 * scale, mh = H0 * scale;
    let ox = mw > w ? Math.max(w - mw, Math.min(0, w / 2 - (view.cx - X0) * scale)) : (w - mw) / 2;
    let oy = mh > h ? Math.max(h - mh, Math.min(0, h / 2 - (view.cz - Z0) * scale)) : (h - mh) / 2;
    view.ox = ox; view.oy = oy;
  }
  function whole() {
    if ($("mapoff")) $("mapoff").hidden = !S.s.way;
    const g = big.getContext("2d"), r = big.getBoundingClientRect(), w = big.width = Math.round(r.width * dpr), h = big.height = Math.round(r.height * dpr);
    clampView(w, h); const { ox, oy } = view, me = c.me();
    g.fillStyle = "#a3ab7c"; g.fillRect(0, 0, w, h); g.drawImage(photo, ox, oy, W0 * scale, H0 * scale);
    const to = (X, Z) => [ox + (X - X0) * scale, oy + (Z - Z0) * scale];
    for (const i in S.s.trees) { const q = W.slots[i], t = S.s.trees[i], [px, py] = to(q.x, q.z); g.fillStyle = t.kg > 4 && t.r > .5 ? "#3a3040" : "#6d8058"; g.beginPath(); g.arc(px, py, Math.max(2 * dpr, 2.2 * scale * (.35 + .55 * t.age)), 0, 7); g.fill(); }
    way_(g, to, me, c.targets().find(o => o.id === "way"), dpr);
    const l = things(true);
    for (const [X, Z, k] of l) if (k !== "place") dot(g, ...to(X, Z), k, dpr);
    /* uncluttered place badges — measure actual pill widths & place above or below cleanly */
    const u = w / dpr < 640 ? dpr * .86 : dpr, placed = [], goals = c.targets();
    g.font = `700 ${12.5 * u}px "Alegreya Sans", sans-serif`;
    const fits = (rx, ry, rw, rh) => placed.every(q => rx + rw + 4 * u < q[0] || rx - 4 * u > q[0] + q[2] || ry + rh + 3 * u < q[1] || ry - 3 * u > q[1] + q[3]);
    for (const [X, Z, k, n] of l) if (k === "place") {
      const [px, py] = to(X, Z); dot(g, px, py, k, u); /* a place you are sent to has its own sign */ if (!n || goals.some(o => o.name === n && Math.hypot(o.x - X, o.z - Z) < 25)) continue;
      const rw = g.measureText(n).width + 12 * u, rh = 19 * u;
      let cy = py - 16 * u;
      if (!fits(px - rw / 2, cy - rh / 2, rw, rh)) cy = py + 16 * u;
      if (view.z > 3 || fits(px - rw / 2, cy - rh / 2, rw, rh)) { pill(g, px, cy, u, n); placed.push([px - rw / 2, cy - rh / 2, rw, rh]); }
    }
    home(g, ...to(...PLACE.house), dpr * 1.3);
    for (const w2 of goals) { const [px, py] = to(w2.x, w2.z); flag(g, px, py, dpr * 1.3, w2.c); pill(g, px, py + 21 * dpr, dpr, w2.name, w2.c, "#fff"); }
    arrow(g, ...to(me.x, me.z), Math.PI - me.a, dpr * 1.25);
    if (by.pad) {
      const [cx, cy] = to(view.cx, view.cz), r = 11 * dpr;
      g.strokeStyle = "#2b2420"; g.lineWidth = 3.5 * dpr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx - r * 1.6, cy); g.lineTo(cx + r * 1.6, cy); g.moveTo(cx, cy - r * 1.6); g.lineTo(cx, cy + r * 1.6); g.stroke();
      g.strokeStyle = "#fbf5e6"; g.lineWidth = 1.7 * dpr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx - r * 1.6, cy); g.lineTo(cx + r * 1.6, cy); g.moveTo(cx, cy - r * 1.6); g.lineTo(cx, cy + r * 1.6); g.stroke();
    }
  }
  const pts = new Map(); let drag = null, pinch = 0, pinchAt = [0, 0];
  big.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size > 1) { pinch = 0; drag = null; return; } drag = { x: e.offsetX, y: e.offsetY, m: 0 }; try { big.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } });
  big.addEventListener("pointermove", e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; /* what lies between your fingers stays there */ if (pinch) { const at = [X0 + (pinchAt[0] * dpr - view.ox) / scale, Z0 + (pinchAt[1] * dpr - view.oy) / scale], z = Math.max(1, Math.min(4.6, view.z * d / pinch)), s = scale / view.z * z; view.z = z; view.cx = at[0] + (big.width / 2 - mx * dpr) / s; view.cz = at[1] + (big.height / 2 - my * dpr) / s; whole(); } pinch = d; pinchAt = [mx, my]; return; }
    if (!drag) return; const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; drag.m += Math.hypot(dx, dy); drag.x = e.offsetX; drag.y = e.offsetY;
    if (view.z > 1.01) { view.cx -= dx * dpr / scale; view.cz -= dy * dpr / scale; whole(); }
  });
  const endPtr = e => { pts.delete(e.pointerId); pinch = 0; const d = drag; drag = null; if (!d || d.m > 8 || e.type !== "pointerup") return; const X = X0 + (e.offsetX * dpr - view.ox) / scale, Z = Z0 + (e.offsetY * dpr - view.oy) / scale; let b = [X, Z], bd = 15; for (const [a, q, k] of things(true)) { const l = Math.hypot(a - X, q - Z); if (l < bd) { bd = l; b = [a, q]; } } c.mark(b); whole(); };
  big.addEventListener("pointerup", endPtr); big.addEventListener("pointercancel", endPtr);
  big.addEventListener("wheel", e => { e.preventDefault(); view.z = Math.max(1, Math.min(4.6, view.z * Math.exp(-e.deltaY * .0016))); whole(); }, { passive: false });
  const zoomBtn = f => { view.z = Math.max(1, Math.min(4.6, view.z * f)); whole(); };
  const show = on => { open = on; $("mapbox").hidden = !on; if (on) { const me = c.me(); view.cx = me.x; view.cz = me.z; view.z = innerHeight > innerWidth ? 2.3 : 1.15; c.free(); whole(); /* where you want to go is in the picture as well */ const l = c.targets(), q = l.find(o => o.id === "way") || l.find(o => o.id === "goal"); if (q) { view.cx = (me.x + q.x) / 2; view.cz = (me.z + q.z) / 2; const W1 = innerWidth * dpr * .74, H1 = innerHeight * dpr * .5; for (let k = 0; k < 12; k++) { whole(); if (view.z <= 1 || Math.abs(me.x - q.x) * scale < W1 && Math.abs(me.z - q.z) * scale < H1) break; view.z = Math.max(1, view.z * .92); } } } };
  small.addEventListener("click", () => show(true)); $("mapx").onclick = () => show(false); $("mapoff").onclick = () => { c.mark(null); whole(); };
  if ($("mapin")) $("mapin").onclick = () => zoomBtn(1.35); if ($("mapout")) $("mapout").onclick = () => zoomBtn(1 / 1.35);
  return {
    recall, shoot() { photo && shoot(); }, get open() { return open; }, show,
    pad(dt, P) {
      if (!open || !P || !P.on) return;
      let moved = false;
      const sp = 210 / Math.max(1, view.z);
      if (Math.hypot(P.lx, P.ly) > .01) { view.cx = Math.max(X0, Math.min(X1, view.cx + P.lx * sp * dt)); view.cz = Math.max(Z0, Math.min(Z1, view.cz + P.ly * sp * dt)); moved = true; }
      const z = (P.held(12) ? .9 : 0) - (P.held(13) ? .9 : 0) - (Math.abs(P.ry) > .25 ? P.ry : 0);
      if (Math.abs(z) > .02) { view.z = Math.max(1, Math.min(4.6, view.z * Math.exp(z * 1.35 * dt))); moved = true; }
      if (P.down(0)) {
        let b = [view.cx, view.cz], bd = 16;
        for (const [a, q] of things(true)) { const l = Math.hypot(a - view.cx, q - view.cz); if (l < bd) { bd = l; b = [a, q]; } }
        c.mark(b); moved = true;
      }
      if (P.down(2)) { c.mark(null); moved = true; }
      if (P.down(1) || P.down(8) || P.down(9)) { show(false); return; }
      if (moved) whole();
    },
    step(dt) { at -= dt; if (at > 0) return; at = open ? .3 : .05; if (!photo) shoot(); if (open) whole(); else mini(); }
  };
}
