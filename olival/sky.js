/* Olival: the view from above, the usual way to look at the farm (Samuel, 26 December 2026: "you're going to be in God mode with the free cam, being able to look all over").
   One finger or the left mouse button moves over the land, two fingers or the wheel come closer, two fingers up and down or the right button tilt, down to the grass and out until
   the whole valley is in the picture. North is always up (Samuel, 26 December 2026). A tap shows what is there; a tap on a ripe tree begins picking (main.js). The camera is the free one in world.js (W.to), used while W.eye is empty. */
import { by } from "./input.js?v=385";
import { X0, X1, Z0, Z1, height } from "./map.js?v=385";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), LOW = 5;
/* how steep the view is. Samuel, 27 December 2026, with a screenshot: "This should be the default viewing angle": low over the land, so that you see the hill in front of you. Only from far away it looks down more, or the way to the shops would hide behind the hill */
const slant = d => .38 + .42 * clamp(Math.log(d / 60) / Math.log(7), 0, 1);
export function sky(c) {
  const { S, W, $, walk, tap, play, blocked } = c, pts = new Map(), keys = {}; let on = false, m = 0, t0 = 0, last = null, lean = 0, vx = 0, vy = 0, vt = 0;
  /* so far out that all of the valley fits, on an upright phone too */
  const high = () => { const k = Math.tan(W.cam.fov * Math.PI / 360); return clamp(Math.max((Z1 - Z0) / 2 / k, (X1 - X0) / 2 / k / Math.max(.4, W.w / W.h)) * .92, 300, 880); };
  /* close by you look along the land, from far away down on it; lean is what the player has added */
  const auto = () => slant(W.to.d), tilt = () => { W.to.pitch = clamp(auto() + lean, .04, 1.5); }, leaning = v => { lean = clamp(auto() + lean + v, .04, 1.5) - auto(); tilt(); };
  /* closer to what lies under the finger or the mouse */
  const zoom = (f, x, y) => { const was = W.to.d; W.to.d = clamp(was * f, LOW, high()); const k = 1 - W.to.d / was; if (x !== undefined && k > 0) { const g = W.under(x, y); if (g) { W.to.x += (g[0] - W.to.x) * k; W.to.z += (g[1] - W.to.z) * k; } } tilt(); };
  function show(want, quiet) {
    if (want === on || want && blocked()) return; if (want) c.opened(); on = want; pts.clear(); vx = vy = 0; for (const k in keys) delete keys[k]; walk.aloft(on); document.body.classList.toggle("flying", on); $("fly").hidden = !on;
    if (on) { const e = W.look, far = W.w < W.h ? 74 : 56; e.yaw = Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw)); Object.assign(W.to, { x: walk.me.x, z: walk.me.z, yaw: 0, lift: 1, d: far }); Object.assign(W.look, { x: walk.me.x, z: walk.me.z, d: far, lift: 1 }); lean = 0; tilt(); W.look.pitch = W.to.pitch; } if (!quiet) play(on ? "up" : "knock");
  }
  const pair = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[1] - a[1], b[0] - a[0]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  return {
    get on() { return on; }, show, get far() { return W.to.d; },
    lean() { lean = 0; tilt(); },
    /* a whole place or a whole way in the part of the screen that the phone leaves free. l: [x, z, how high above the ground], free: [left, top, right, bottom] in points */
    frame(l, free) {
      const f = 1 / Math.tan(W.cam.fov * Math.PI / 360), H = W.h, P = l.map(q => [q[0], height(q[0], q[1]) + q[2], q[1]]), fw = free[2] - free[0], fh = free[3] - free[1], X = (free[0] + free[2]) / 2 - W.w / 2, Y = (free[1] + free[3]) / 2 - H / 2; let best = null; lean = 0;
      {
        const at = d => { const p = slant(d), sy = 0, cy = 1, sp = Math.sin(p), cp = Math.cos(p); let x = 0, z = 0, fit = 9; for (const q of P) { x += q[0] / P.length; z += q[2] / P.length; }
          for (let n = 0; n < 9; n++) { const y = Math.max(1, height(x, z)) + 1; let a = 1e9, b = -1e9, c = 1e9, e = -1e9, near = false; for (const q of P) { const dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, u = dx * sy + dz * cy, D = d - (u * cp + dy * sp); if (D < 3) { near = true; break; } const sx = (dx * cy - dz * sy) / D * f * H / 2, v = -(dy * cp - u * sp) / D * f * H / 2; a = Math.min(a, sx); b = Math.max(b, sx); c = Math.min(c, v); e = Math.max(e, v); }
            if (near) return null; fit = Math.max((b - a) / fw, (e - c) / fh); const k = d / f / H * 2, mx = ((a + b) / 2 - X) * k, mz = ((c + e) / 2 - Y) * k / Math.max(.35, sp); x += mx * cy + mz * sy; z += -mx * sy + mz * cy; }
          return { x, z, d, fit }; };
        let lo = 24, hi = 420; for (let i = 0; i < 9; i++) { const m = Math.sqrt(lo * hi), q = at(m); if (q && q.fit < 1) hi = m; else lo = m; } const q = at(hi); if (q && (!best || q.d < best.d * .97)) best = q;
      }
      if (best) { W.fly(best.x, best.z, best.d, 0); tilt(); }
    },
    /* the view the game begins with (Samuel, 27 December 2026: "zoom in more on the tree"): the tree q close by, at the angle of his screenshot of the same night. px: how far to the side of the middle, in points, because the phone covers a part */
    home(px = 0, q) { lean = 0; const d = W.w < W.h ? 21 : 18; W.fly(q.x + px * 2 * Math.tan(W.cam.fov * Math.PI / 360) * d / W.h, q.z, d, 0); W.to.lift = 2; tilt(); },
    /* fly to a place, a bit lower than now if you are high up */
    to(x, z, d = 38) { W.fly(x, z, Math.min(W.to.d, d)); tilt(); },
    down(e) { pts.set(e.pointerId, [e.offsetX, e.offsetY]); vx = vy = 0; if (pts.size === 1) { m = 0; t0 = e.timeStamp; } else m = 99; last = pts.size === 2 ? pair() : null; },
    move(e) {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      /* two fingers: apart is closer, both up or down is the tilt */
      if (pts.size === 2) { const q = pair(); if (last && last[0] > 8) { zoom(last[0] / Math.max(8, q[0])); W.pan(q[2] - last[2], 0); leaning((q[3] - last[3]) * .006); } last = q; return; }
      if (pts.size > 2) return; m += Math.hypot(dx, dy); if (e.buttons === 2) { leaning(dy * .005); return; } if (m > 7) { W.pan(dx, dy); const d = clamp((e.timeStamp - vt) / 1000, .006, .1); vx += (dx / d - vx) * .5; vy += (dy / d - vy) * .5; vt = e.timeStamp; }
    },
    up(e) { const had = pts.delete(e.pointerId); last = null; if (e.timeStamp - vt > 90) vx = vy = 0; if (had && !pts.size && m <= 9 && e.type === "pointerup" && e.button !== 2 && e.timeStamp - t0 < 450) tap(W.hit(e.offsetX, e.offsetY)); },
    wheel(e) { zoom(Math.exp(e.deltaY * (e.ctrlKey ? .02 : .0035)), e.offsetX, e.offsetY); }, pinch(f, x, y) { zoom(f, x, y); },
    key(e, down) { const k = e.key.toLowerCase(); if (!/^(arrow(up|down|left|right)|[wasdrf]|\+|-)$/.test(k)) return false; if (down) keys[k] = 1; else delete keys[k]; return true; },
    clear() { pts.clear(); vx = vy = 0; for (const k in keys) delete keys[k]; },
    step(dt) {
      if (!on) return; const k = q => keys[q] ? 1 : 0, x = k("d") + k("arrowright") - k("a") - k("arrowleft"), y = k("s") + k("arrowdown") - k("w") - k("arrowup"), u = k("r") - k("f"), z = k("-") - k("+");
      if (x || y) W.pan(-x * W.h * .9 * dt, -y * W.h * .9 * dt); if (u) leaning(-u * dt); if (z) zoom(Math.exp(z * 1.4 * dt));
      /* a flick goes on for a moment */ if (!pts.size && Math.abs(vx) + Math.abs(vy) > 12) { W.pan(vx * dt, vy * dt); const q = Math.exp(-dt * 4); vx *= q; vy *= q; }
    },
    pad(dt, P) {
      if (!on || !P || !P.on) return; if (Math.hypot(P.lx, P.ly) > .01) W.pan(-P.lx * W.h * 1.05 * dt, -P.ly * W.h * 1.05 * dt); if (Math.abs(P.ry) > .12) leaning(P.ry * 1.1 * dt);
      const z = (P.held(13) ? 1 : 0) - (P.held(12) ? 1 : 0); if (z) zoom(Math.exp(z * 1.35 * dt)); if (P.down(0)) tap(W.hit(W.w / 2, W.h / 2)); if (P.down(2)) c.harvest();
    }
  };
}
