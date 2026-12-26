/* Olival: the view from above, the usual way to look at the farm (Samuel, 26 December 2026: "you're going to be in God mode with the free cam, being able to look all over").
   One finger or the left mouse button moves over the land, two fingers or the wheel come closer, two fingers or the right button turn and tilt, down to the grass and out until
   the whole valley is in the picture. A tap shows what is there; a tap on a ripe tree begins picking (main.js). The camera is the free one in world.js (W.to), used while W.eye is empty. */
import { by } from "./input.js?v=362";
import { X0, X1, Z0, Z1 } from "./map.js?v=362";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), LOW = 5;
export function sky(c) {
  const { S, W, $, walk, tap, play, blocked } = c, pts = new Map(), keys = {}; let on = false, m = 0, t0 = 0, last = null, lean = 0, vx = 0, vy = 0, vt = 0;
  /* so far out that all of the valley fits, on an upright phone too */
  const high = () => { const k = Math.tan(W.cam.fov * Math.PI / 360); return clamp(Math.max((Z1 - Z0) / 2 / k, (X1 - X0) / 2 / k / Math.max(.4, W.w / W.h)) * .92, 300, 880); };
  /* close by you look along the land, from far away down on it; lean is what the player has added */
  const auto = () => .5 + .62 * clamp(Math.log(W.to.d / 9) / Math.log(30), 0, 1), tilt = () => { W.to.pitch = clamp(auto() + lean, .04, 1.5); }, leaning = v => { lean = clamp(auto() + lean + v, .04, 1.5) - auto(); tilt(); };
  /* closer to what lies under the finger or the mouse */
  const zoom = (f, x, y) => { const was = W.to.d; W.to.d = clamp(was * f, LOW, high()); const k = 1 - W.to.d / was; if (x !== undefined && k > 0) { const g = W.under(x, y); if (g) { W.to.x += (g[0] - W.to.x) * k; W.to.z += (g[1] - W.to.z) * k; } } tilt(); };
  function show(want, quiet) {
    if (want === on || want && blocked()) return; if (want) c.opened(); on = want; pts.clear(); vx = vy = 0; for (const k in keys) delete keys[k]; walk.aloft(on); document.body.classList.toggle("flying", on); $("fly").hidden = !on;
    if (on) { const e = W.look, far = W.w < W.h ? 74 : 56; Object.assign(W.to, { x: walk.me.x, z: walk.me.z, yaw: e.yaw, lift: 1, d: far }); Object.assign(W.look, { x: walk.me.x, z: walk.me.z, d: far, lift: 1 }); lean = 0; tilt(); W.look.pitch = W.to.pitch; } if (!quiet) play(on ? "up" : "knock");
  }
  const pair = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[1] - a[1], b[0] - a[0]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  return {
    get on() { return on; }, show, get far() { return W.to.d; },
    lean() { lean = 0; tilt(); },
    /* fly to a place, a bit lower than now if you are high up */
    to(x, z, d = 38) { W.fly(x, z, Math.min(W.to.d, d)); tilt(); },
    down(e) { pts.set(e.pointerId, [e.offsetX, e.offsetY]); vx = vy = 0; if (pts.size === 1) { m = 0; t0 = e.timeStamp; } else m = 99; last = pts.size === 2 ? pair() : null; },
    move(e) {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      /* two fingers: apart is closer, round is turning, both up or down is the tilt */
      if (pts.size === 2) { const q = pair(); if (last && last[0] > 8) { zoom(last[0] / Math.max(8, q[0])); W.to.yaw += Math.atan2(Math.sin(q[1] - last[1]), Math.cos(q[1] - last[1])); W.pan(q[2] - last[2], 0); leaning((q[3] - last[3]) * .006); } last = q; return; }
      if (pts.size > 2) return; m += Math.hypot(dx, dy); if (e.buttons === 2) { W.to.yaw -= dx * .006; leaning(dy * .005); return; } if (m > 7) { W.pan(dx, dy); const d = clamp((e.timeStamp - vt) / 1000, .006, .1); vx += (dx / d - vx) * .5; vy += (dy / d - vy) * .5; vt = e.timeStamp; }
    },
    up(e) { const had = pts.delete(e.pointerId); last = null; if (e.timeStamp - vt > 90) vx = vy = 0; if (had && !pts.size && m <= 9 && e.type === "pointerup" && e.button !== 2 && e.timeStamp - t0 < 450) tap(W.hit(e.offsetX, e.offsetY)); },
    wheel(e) { zoom(Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0014)), e.offsetX, e.offsetY); },
    key(e, down) { const k = e.key.toLowerCase(); if (!/^(arrow(up|down|left|right)|[wasdzxrf]|\+|-)$/.test(k)) return false; if (down) keys[k] = 1; else delete keys[k]; return true; },
    clear() { pts.clear(); vx = vy = 0; for (const k in keys) delete keys[k]; },
    step(dt) {
      if (!on) return; const k = q => keys[q] ? 1 : 0, x = k("d") + k("arrowright") - k("a") - k("arrowleft"), y = k("s") + k("arrowdown") - k("w") - k("arrowup"), r = k("z") - k("x"), u = k("r") - k("f"), z = k("-") - k("+");
      if (x || y) W.pan(-x * W.h * .9 * dt, -y * W.h * .9 * dt); if (r) W.to.yaw += r * 1.5 * dt; if (u) leaning(-u * dt); if (z) zoom(Math.exp(z * 1.4 * dt));
      /* a flick goes on for a moment */ if (!pts.size && Math.abs(vx) + Math.abs(vy) > 12) { W.pan(vx * dt, vy * dt); const q = Math.exp(-dt * 4); vx *= q; vy *= q; }
    },
    pad(dt, P) {
      if (!on || !P || !P.on) return; if (Math.hypot(P.lx, P.ly) > .01) W.pan(-P.lx * W.h * 1.05 * dt, -P.ly * W.h * 1.05 * dt); if (Math.abs(P.rx) > .01) W.to.yaw -= P.rx * 2.1 * dt; if (Math.abs(P.ry) > .12) leaning(P.ry * 1.1 * dt);
      const z = (P.held(13) ? 1 : 0) - (P.held(12) ? 1 : 0); if (z) zoom(Math.exp(z * 1.35 * dt)); if (P.down(0)) tap(W.hit(W.w / 2, W.h / 2)); if (P.down(2)) c.harvest();
    }
  };
}
