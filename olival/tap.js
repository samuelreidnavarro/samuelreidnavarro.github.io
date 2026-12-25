/* Olival: the other way to play, point and click. You look down from the south, always the same way. Tap a place and you walk there,
   tap it twice and you run, tap somebody or something and you go there and use it. This file finds the way and walks it;
   walk.js still moves the body, so that walls, stamina, climbing and footsteps are the same in both ways. */
import { TER, LANE, X0, X1, Z0, Z1, flatZ, bend } from "./map.js?v=239";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* how high above the ground the middle of a thing is, and how big it is to a finger, in metres */
const SIZE = { person: [1.1, 1], seek: [1.1, 1], folk: [1.1, 1], npc: [1.1, 1.1], kid: [.7, .9], tree: [2.4, 3.3], clear: [.8, 1.6], bucket: [.3, .8], cratebox: [.3, .8], ride: [1, 1.7], fill: [1, 1.7], cratein: [1, 1.7], crates: [.5, 1.6], scoop: [.5, 1.6], market: [1.2, 1.7], cratestall: [1.2, 1.7], board: [1.1, 1.6], home: [.7, 1.3], table: [.7, 1.1], mirror: [1.2, .9], chest: [.4, .8], pressit: [1, 1.3] };
/* these only make sense as a button once you are there: buying a tree by a stray tap would be a pity */
const NOT = { loadup: 1, tostall: 1, plant: 1, ridemenu: 1, sleep: 1 };
const key = n => n.k + "|" + (n.id !== undefined ? n.id : n.o ? n.o.t + n.o.id : "");

export function tapper({ S, W, me, floor, solid, list, fire, hands, say, tags }) {
  let go = null, last = null, clock = 0, held = null;
  const el = document.createElement("div"); el.className = "tapmark"; el.hidden = true; el.innerHTML = `<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>`; tags.append(el);

  /* ---- finding a way: A* over squares of half a metre nearby and one metre far away ---- */
  function plan(ax, az, bx, bz, rad, crowd, wide) {
    const D = Math.hypot(bx - ax, bz - az), close = D < 34 && !wide, c = close ? .5 : 1, m = close ? 26 : 95, x0 = Math.max(X0 + 3, Math.min(ax, bx) - m), z0 = Math.max(Z0 + 3, Math.min(az, bz) - m), nx = Math.floor((Math.min(X1 - 3, Math.max(ax, bx) + m) - x0) / c) + 1, nz = Math.floor((Math.min(Z1 - 3, Math.max(az, bz) + m) - z0) / c) + 1, N = nx * nz;
    const H = new Float32Array(N).fill(NaN), free = new Uint8Array(N), cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), X = i => x0 + (i % nx) * c, Z = i => z0 + Math.floor(i / nx) * c, at = (x, z) => clamp(Math.round((z - z0) / c), 0, nz - 1) * nx + clamp(Math.round((x - x0) / c), 0, nx - 1);
    const h = i => { if (H[i] !== H[i]) H[i] = floor(X(i), Z(i)); return H[i]; }, w = Math.round(1 / c);
    /* can you stand there: not in the river, not in a wall, not right under a terrace wall */
    const open = i => { if (free[i]) return free[i] === 1; const a = i % nx, b = Math.floor(i / nx), x = X(i), z = Z(i), y = h(i); let ok = y > .3; if (ok && Math.hypot(x - ax, z - az) > .8) { for (const j of [a >= w ? i - w : i, a < nx - w ? i + w : i, b >= w ? i - w * nx : i, b < nz - w ? i + w * nx : i]) if (h(j) - y > 1) { ok = false; break; } if (ok) { const [sx, sz] = solid(x, z, .5, 0, !crowd); ok = Math.hypot(sx - x, sz - z) < .1; } } free[i] = ok ? 1 : 2; return ok; };
    const walls = (x, z) => x > TER.x0 - 1 && x < LANE - 5 && flatZ(x, z) > TER.z - TER.n * TER.step - 12 && flatZ(x, z) < TER.z + 12, climb = !hands();
    /* which terrace a cell is on. You never just walk up onto the next one, even where a cell lies halfway up the wall */
    const row = i => walls(X(i), Z(i)) ? Math.floor((TER.z - Z(i) + bend(X(i))) / TER.step - .855) : NaN, over = (i, j) => row(j) > row(i);
    /* the finger may be on a wall or in a bush: take the nearest place where you can stand */
    if (!rad) { const g = at(bx, bz); if (!open(g)) { let best = -1, bd = 1e9; const a = g % nx, b = Math.floor(g / nx), R = Math.round(5 / c); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { if (a + i < 0 || a + i >= nx || b + j < 0 || b + j >= nz) continue; const q = g + i + j * nx, d = Math.hypot(i, j) * c + Math.abs(h(q) - h(g)) * .6; if (d < bd && open(q)) { bd = d; best = q; } } if (best >= 0) { bx = X(best); bz = Z(best); } } }
    const by = floor(bx, bz), heap = [], push = (i, f) => { let k = heap.length; heap.push([f, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= f) break; heap[k] = heap[p]; k = p; } heap[k] = [f, i]; }, pop = () => { const top = heap[0], e = heap.pop(), n = heap.length; if (n) { let k = 0; for (;;) { let q = 2 * k + 1; if (q >= n) break; if (q + 1 < n && heap[q + 1][0] < heap[q][0]) q++; if (heap[q][0] >= e[0]) break; heap[k] = heap[q]; k = q; } heap[k] = e; } return top[1]; };
    const left = i => Math.hypot(X(i) - bx, Z(i) - bz), s = at(ax, az); cost[s] = 0; push(s, left(s)); let end = -1, near = s, nd = 1e9, n = 0; const most = c < 1 ? 45000 : 220000;
    const reach = (i, j, k) => { const q = cost[i] + k; if (q < cost[j] - 1e-4) { cost[j] = q; from[j] = i; push(j, q + left(j) * 1.05); } };
    while (heap.length && n++ < most) {
      const i = pop(); if (shut[i]) continue; shut[i] = 1; const d = left(i), a = i % nx, b = Math.floor(i / nx), y = h(i), level = Math.abs(y - by); if (d + level * 2 < nd) { nd = d + level * 2; near = i; } if (d <= Math.max(rad, c * .75) && level < 1.6) { end = i; break; }
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v || a + u < 0 || a + u >= nx || b + v < 0 || b + v >= nz) continue; const j = i + u + v * nx; if (shut[j] || !open(j) || u && v && !(open(i + u) && open(i + v * nx))) continue; const l = c * (u && v ? 1.4142 : 1), r = h(j) - y; if (r > l * .9 || r < -l * 2.2 || over(i, j)) continue; reach(i, j, l * (1 + Math.max(0, r / l) * .7)); }
      /* over a terrace wall: climbing up takes a moment, jumping down is quick */
      if (walls(X(i), Z(i))) for (const v of [-1, 1]) { const q = i + v * nx; if (b + v < 0 || b + v >= nz || v < 0 && !climb) continue; if (open(q) && Math.abs(h(q) - y) < .9 && row(q) === row(i)) continue; for (let k = 1; k * c <= 3.6; k++) { if (b + v * k < 0 || b + v * k >= nz) break; const j = i + v * k * nx, r = h(j) - y; if (v * r > -1 || !open(j)) continue; if (Math.abs(r) < 4.6) reach(i, j, v < 0 ? 5 : 2); break; } }
    }
    let i = end >= 0 ? end : near; const cells = []; while (i >= 0) { cells.push(i); i = from[i]; } cells.reverse();
    /* pull the string tight: straight lines wherever nothing is in between */
    const line = (p, q) => { const l = Math.hypot(X(q) - X(p), Z(q) - Z(p)), k = Math.ceil(l / (c * .5)); let was = h(p), i = p; for (let t = 1; t <= k; t++) { const j = at(X(p) + (X(q) - X(p)) * t / k, Z(p) + (Z(q) - Z(p)) * t / k); if (!open(j) || Math.abs(h(j) - was) > c * .9 || over(i, j)) return false; was = h(j); i = j; } return true; };
    const hop = k => k > 0 && Math.abs(cells[k] - cells[k - 1]) > nx + 1, pts = []; let k = 0; while (k < cells.length - 1) { let q = k + 1; if (!hop(q)) for (let t = q + 1; t < cells.length && t < k + 80 && !hop(t); t++) if (line(cells[k], cells[t])) q = t; pts.push({ x: X(cells[q]), z: Z(cells[q]), h: h(cells[q]), up: hop(q) && h(cells[q]) > h(cells[k]) ? 1 : 0, hop: hop(q) ? 1 : 0 }); k = q; }
    if (end >= 0 && !rad && pts.length) Object.assign(pts[pts.length - 1], { x: bx, z: bz }); return { pts, ok: end >= 0, n };
  }
  const roomAt = (x, z) => { for (const k in W.rooms) if ((k !== "own" || S.s.ownPress) && W.rooms[k].holds(x, z)) return W.rooms[k]; return null; };
  const inside = (R, deep = 1.5) => R.world(R.o.dx, R.d / 2 - deep);
  /* into and out of a building it goes through the door */
  function route(x, z, rad, crowd) {
    const A = roomAt(me.x, me.z), B = roomAt(x, z), pts = []; let p = [me.x, me.z], ok = true; const leg = (q, r = 0) => { let w = plan(p[0], p[1], q[0], q[1], r, crowd); /* with your hands full the way round a wall is long */ if (!w.ok) { const v = plan(p[0], p[1], q[0], q[1], r, crowd, true); if (v.ok) w = v; } pts.push(...w.pts); ok = ok && w.ok; p = q; }, step = q => { pts.push({ x: q[0], z: q[1], door: 1 }); p = q; };
    if (A !== B) { if (A) { leg(inside(A)); step(A.doorAt); } if (B) { leg(B.doorAt); step(inside(B)); } } leg([x, z], rad); return { pts, ok };
  }

  /* ---- what is under the finger ---- */
  function under(px, py) {
    const a = W.ray(px, py), o = W.cam.position; for (let t = 1; t < 170; t += .25) {
      const x = o.x + a.x * t, y = o.y + a.y * t, z = o.z + a.z * t; if (x < X0 + 3 || x > X1 - 3 || z < Z0 + 3 || z > Z1 - 3) continue; if (y < floor(x, z)) return { x, z, t }; if (me.room) continue;
      for (const b of W.solid) { const dx = x - b[0], dz = z - b[1]; if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || b[7] && b[7] !== "camera" || b[5] < 2.4 || b[6] === "own" && !S.s.ownPress) continue; const q = Math.cos(b[2]), s = Math.sin(b[2]); if (Math.abs(dx * q - dz * s) < b[3] && Math.abs(dx * s + dz * q) < b[4] && y < floor(b[0], b[1]) + b[5]) return { x, z, t, house: b[6] || 1 }; }
    } return null;
  }
  function find(px, py) {
    const G = under(px, py), all = list(true).filter(n => n.x !== undefined && !NOT[n.k]); let best = null, bd = 1; const per = W.h / (2 * Math.tan(W.cam.fov * Math.PI / 360)), o = W.cam.position;
    for (const n of all) {
      if (n.k === "see" && n.o.t === "place") continue; const z = n.k === "see" ? SIZE.tree : SIZE[n.k] || [.8, 1.1], y = floor(n.x, n.z) + z[0], p = W.screen(n.x, y, n.z); if (!p) continue; const far = Math.hypot(n.x - o.x, y - o.y, n.z - o.z); if (G && G.house && far > G.t + 2.5) continue; const R = roomAt(n.x, n.z); if ((R ? R.id : "") !== (me.room || "") && n.k !== "npc") continue;
      const d = Math.hypot(p[0] - px, p[1] - py) / Math.max(22, z[1] * per / far) + (n.s || 0) * .02; if (d < bd) { bd = d; best = n; }
    }
    if (best) return { x: best.x, z: best.z, want: best }; if (!G) return null; if (G.house) { const R = W.rooms[G.house]; if (R) { const [x, z] = inside(R, 2); return { x, z, enter: 1 }; } let n = null, d = 7; for (const q of all) if (q.k === "see" && q.o.t === "place") { const e = Math.hypot(q.x - G.x, q.z - G.z); if (e < d) { d = e; n = q; } } if (n) return { x: n.x, z: n.z, want: n }; } return G;
  }

  /* ---- going there ---- */
  function set(q, run) { go = { x: q.x, z: q.z, want: q.want || null, hot: !!(q.want || q.enter), run: !!run, i: 0, tries: 0, age: 0, slow: 0, best: 1e9, look: 0, f: 0, s: 0 }; way(); el.className = "tapmark" + (go.hot ? " hot" : ""); el.hidden = false; void el.offsetWidth; el.classList.add("new"); mark(); }
  function way(crowd) { const r = route(go.x, go.z, go.want ? go.want.r * .7 : 0, crowd); go.pts = r.pts; go.ok = r.ok; go.i = 0; go.best = 1e9; go.slow = 0; }
  function stop() { go = null; el.hidden = true; }
  function mark() { const p = W.screen(go.x, floor(go.x, go.z) + .1, go.z); if (p) el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; el.style.opacity = p ? 1 : 0; }
  /* ---- hold to walk: the finger (or the mouse button) stays down and you go towards it; near you walk, further away you run ---- */
  function hold(p, r) {
    if (!p) { held = null; return; } const was = held || {}, o = W.cam.position, a = W.ray(p.x, p.y), y = me.y + (r ? 0 : .8), t = a.y < -.05 ? (y - o.y) / a.y : 200, dx = o.x + a.x * t - me.x, dz = o.z + a.z * t - me.z, l = Math.hypot(dx, dz) || 1, q = W.screen(me.x, y, me.z) || [W.w / 2, W.h / 2], px = Math.hypot(p.x - q[0], p.y - q[1]) / Math.min(W.w, W.h, 620);
    if (go) stop(); held = { f: 0, s: 0, run: false, back: false }; if (px < (r ? .07 : .045)) { if (r && r.free.v > 1) held.f = -1; return; }
    if (!r) { held.run = px > (was.run ? .25 : .29); const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw); held.f = (dx * fx + dz * fz) / l; held.s = (dz * fx - dx * fz) / l; return; }
    /* a vehicle turns towards the finger, faster the further away it is; just behind it, it goes backwards */
    const turn = b => Math.atan2(Math.sin(b - r.free.a), Math.cos(b - r.free.a)), to = Math.atan2(dx, dz), d = turn(to); held.back = was.back ? Math.abs(d) > 1.5 && px < .42 : Math.abs(d) > 2.2 && px < .34 && r.free.v < 3;
    if (held.back) { held.f = -1; held.s = clamp(turn(to + Math.PI) * 1.6, -1, 1); } else { held.f = clamp(Math.pow(Math.max(0, px - .03) / .5, 1.35), .14, 1) * (1 - .6 * clamp((Math.abs(d) - .5) / 1.2, 0, 1)); held.s = clamp(-d * 1.6, -1, 1); }
  }
  return {
    hold, get held() { return held; },
    get on() { return !!go; }, get go() { return go; }, stop, plan, route, find,
    to(x, z, run) { set({ x, z }, run); },
    /* a finger; the second one soon after the first, near the same spot, makes you run */
    tap(px, py) { const now = performance.now(), twice = last && now - last.t < 380 && Math.hypot(px - last.x, py - last.y) < 44; last = { t: now, x: px, y: py }; if (twice && go) { go.run = true; return; } const q = find(px, py); if (q) set(q, twice); },
    /* where the stick would be: forward and sideways as the camera sees it */
    input() { return go ? [go.f, go.s] : null; },
    step(dt, off) {
      clock += dt; if (!go) return; if (off) return stop(); go.age += dt; go.f = go.s = 0; const w = go.want;
      if (me.climb) { go.f = 1; go.slow = 0; mark(); return; }
      if (w && (go.look -= dt) < 0) {
        /* somebody who walks on is followed */
        go.look = .15; const d = Math.hypot(w.x - me.x, w.z - me.z), done = go.i >= go.pts.length; if (d < w.r + .6 && go.age > .4 && (d < w.r * .75 + .3 || done)) { const l = list("near"), n = l.find(n => key(n) === key(w)) || l.find(n => n.x !== undefined && !NOT[n.k] && Math.hypot(n.x - w.x, n.z - w.z) < .5); if (n) { stop(); return fire(n); } }
        if ((go.see = (go.see || 0) + 1) % 4 === 0) { const n = list(true).find(n => key(n) === key(w)); if (n && Math.hypot(n.x - w.x, n.z - w.z) > .05) { const moved = Math.hypot(n.x - go.x, n.z - go.z) > 1; w.x = n.x; w.z = n.z; if (moved) { go.x = n.x; go.z = n.z; way(); } } }
      }
      const p = go.pts[go.i]; if (!p) { if (!w) stop(); else if ((go.end = (go.end || 0) + dt) > 1) { stop(); say("I can't reach that from here."); } else mark(); return; }
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz), final = go.i === go.pts.length - 1, high = p.hop && Math.abs(floor(me.x, me.z) - p.h) > .75; if (d < (final || p.door ? .3 : go.run ? .7 : .45) && !high) { go.i++; go.best = 1e9; go.slow = 0; return this.step(0, off); }
      go.wall = !!p.up && high;
      if (d < go.best - .12) { go.best = d; go.slow = 0; } else if ((go.slow += dt) > (p.up ? 2.2 : .8)) { if (++go.tries > 4) { stop(); return; } way(true); mark(); return; }
      const l = final && !w ? clamp(d / (go.run ? 1.6 : .5), .25, 1) : 1, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), ux = go.wall ? clamp(dx * .5, -.3, .3) : dx / d, uz = go.wall ? -1 : dz / d; go.f = (ux * fx + uz * fz) * l; go.s = (uz * fx - ux * fz) * l; mark();
    }
  };
}
