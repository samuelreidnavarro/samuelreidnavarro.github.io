/* Olival: the camera drone. Late in the game you see the farm from above and can stay there: you stand still, the picture flies.
   One finger moves over the land, two fingers come closer and turn, a tap shows what is there. The camera is the free one in world.js (W.look and W.to), used when W.eye is empty. */
import { by } from "./input.js?v=325";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), LOW = 16, HIGH = 170;
export function sky(c) {
  const { S, W, $, walk, tap, say, play, blocked } = c, btn = $("sb"), box = $("fly"), pts = new Map(), keys = {}; let on = false, m = 0, t0 = 0, last = null;
  const tilt = () => .72 + .5 * clamp((W.to.d - LOW) / (HIGH - LOW), 0, 1);
  const zoom = f => { W.to.d = clamp(W.to.d * f, LOW, HIGH); W.to.pitch = tilt(); };
  function show(want) {
    if (want === on) return; if (want) { if (!S.s.sky || blocked()) return; if (walk.me.ride) return say("Get out first, then the drone can fly."); if (walk.me.room) return say("Go outside first. The drone needs the open sky."); c.opened(); }
    on = want; pts.clear(); for (const k in keys) delete keys[k]; walk.aloft(on); btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); document.body.classList.toggle("flying", on); box.hidden = !on;
    if (on) { const e = W.look; Object.assign(W.to, { x: walk.me.x, z: walk.me.z, yaw: e.yaw, lift: 1, d: W.w < W.h ? 105 : 70 }); W.to.pitch = tilt(); play("up"); if (!S.s.flew) { S.s.flew = 1; say(by.pad ? "The left stick moves the drone, the right one turns it and comes closer. Hold the circle over somebody or something to see more." : "One finger moves the drone, two fingers come closer and turn it. Tap somebody or something to see more."); } } else play("knock");
  }
  btn.onclick = () => { show(!on); btn.blur(); }; box.querySelector("button").onclick = () => show(false);
  const pair = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.atan2(b[1] - a[1], b[0] - a[0]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  return {
    get on() { return on; }, show,
    /* fly to a place, a bit lower than now if you are high up */
    to(x, z) { W.fly(x, z, Math.min(W.to.d, 38)); W.to.pitch = tilt(); },
    down(e) { pts.set(e.pointerId, [e.offsetX, e.offsetY]); if (pts.size === 1) { m = 0; t0 = e.timeStamp; } else m = 99; last = pts.size === 2 ? pair() : null; },
    move(e) {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.offsetX - p[0], dy = e.offsetY - p[1]; pts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (pts.size === 2) { const q = pair(); if (last && last[0] > 8) { zoom(last[0] / Math.max(8, q[0])); W.to.yaw += Math.atan2(Math.sin(q[1] - last[1]), Math.cos(q[1] - last[1])); W.pan(q[2] - last[2], q[3] - last[3]); } last = q; return; }
      if (pts.size > 2) return; m += Math.hypot(dx, dy); if (e.buttons === 2) { W.to.yaw -= dx * .006; return; } if (m > 7) W.pan(dx, dy);
    },
    up(e) { const had = pts.delete(e.pointerId); last = null; if (had && !pts.size && m <= 9 && e.type === "pointerup" && e.button !== 2 && e.timeStamp - t0 < 450) tap(W.hit(e.offsetX, e.offsetY)); },
    wheel(e) { zoom(Math.exp(e.deltaY * (e.ctrlKey ? .01 : .0012))); },
    key(e, down) { const k = e.key.toLowerCase(); if (!/^(arrow(up|down|left|right)|[wasdzx])$/.test(k)) return false; if (down) keys[k] = 1; else delete keys[k]; return true; },
    clear() { pts.clear(); for (const k in keys) delete keys[k]; },
    step(dt) {
      if (!on) return; const k = q => keys[q] ? 1 : 0, x = k("d") + k("arrowright") - k("a") - k("arrowleft"), y = k("s") + k("arrowdown") - k("w") - k("arrowup"), r = k("z") - k("x");
      if (x || y) W.pan(-x * W.h * .9 * dt, -y * W.h * .9 * dt); if (r) W.to.yaw += r * 1.5 * dt;
    },
    pad(dt, P) {
      if (!on || !P || !P.on) return;
      if (Math.hypot(P.lx, P.ly) > .01) W.pan(-P.lx * W.h * 1.05 * dt, -P.ly * W.h * 1.05 * dt);
      if (Math.abs(P.rx) > .01) W.to.yaw -= P.rx * 2.1 * dt;
      const z = (P.held(13) ? .8 : 0) - (P.held(12) ? .8 : 0) + (Math.abs(P.ry) > .25 ? P.ry : 0);
      if (Math.abs(z) > .02) zoom(Math.exp(z * 1.35 * dt));
      if (P.down(0)) tap(W.hit(W.w / 2, W.h / 2));
      if (P.down(1) || P.down(15)) show(false);
    }
  };
}
