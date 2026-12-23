/* Olival: Bluetooth and USB controller support via the standard Gamepad API.
   Works natively with Xbox Wireless, PlayStation DualSense/DualShock, Nintendo Switch Pro, 8BitDo and Apple MFi
   Bluetooth controllers across macOS, iOS/iPadOS, Windows and Android. */
import { by, setPad } from "./input.js?v=153";

const DZ = .16, N = 18;
const LABELS = {
  xbox: { a: "A", b: "B", x: "X", y: "Y", lb: "LB", rb: "RB", lt: "LT", rt: "RT", back: "View", start: "Menu", l3: "L3", r3: "R3", ls: "L", rs: "R", dpad: "D-Pad" },
  ps: { a: "✕", b: "○", x: "□", y: "△", lb: "L1", rb: "R1", lt: "L2", rt: "R2", back: "Share", start: "Options", l3: "L3", r3: "R3", ls: "L", rs: "R", dpad: "D-Pad" },
  nintendo: { a: "B", b: "A", x: "Y", y: "X", lb: "L", rb: "R", lt: "ZL", rt: "ZR", back: "−", start: "+", l3: "L3", r3: "R3", ls: "L", rs: "R", dpad: "D-Pad" }
};

function family(id = "") {
  if (/dualsense|dualshock|playstation|sony|054c/i.test(id)) return "ps";
  if (/nintendo|switch|joy-?con|pro controller|057e/i.test(id)) return "nintendo";
  return "xbox";
}
function cleanName(id = "") {
  const s = id.replace(/\s*\([^)]*\)/g, "").replace(/\s+STANDARD GAMEPAD/i, "").trim();
  return s ? s.slice(0, 34) : "Controller";
}
function curve(x, y) {
  const m = Math.hypot(x, y);
  if (m <= DZ) return [0, 0];
  const s = Math.min(1, (m - DZ) / (1 - DZ)), c = s * (.42 + .58 * s);
  return [x / m * c, y / m * c];
}
function trig(b) {
  if (!b) return 0;
  const v = typeof b.value === "number" ? b.value : b.pressed ? 1 : 0;
  return v < .08 ? 0 : Math.min(1, (v - .08) / .92);
}

const cur = new Uint8Array(N), prev = new Uint8Array(N);
let idx = -1, navDir = "", navT = 0, lastAt = 0, hooks = [];

export const pad = {
  on: false, style: "xbox", name: "",
  lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0,
  label(k) { return (LABELS[this.style] || LABELS.xbox)[k] || k.toUpperCase(); },
  held(i) { return !!cur[i]; },
  down(i) { return !!cur[i] && !prev[i]; },
  up(i) { return !cur[i] && !!prev[i]; },
  anyDown() { for (let i = 0; i < N; i++) if (cur[i] && !prev[i]) return true; return false; },
  /* active gamepad for haptics */
  raw() {
    if (!navigator.getGamepads) return null;
    const list = navigator.getGamepads();
    if (!list) return null;
    if (idx >= 0 && list[idx] && list[idx].connected) return list[idx];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].connected) { idx = i; return list[i]; }
    idx = -1; return null;
  },
  poll(dt = .016) {
    prev.set(cur);
    let gp = null;
    if (navigator.getGamepads) {
      const list = navigator.getGamepads();
      if (list) {
        if (idx >= 0 && list[idx] && list[idx].connected) gp = list[idx];
        /* if another paired Bluetooth controller receives input, switch to it automatically */
        for (let i = 0; i < list.length; i++) {
          const g = list[i];
          if (!g || !g.connected) continue;
          if (!gp) { gp = g; idx = i; }
          else if (i !== idx && g.buttons && g.buttons.some(b => b && b.pressed)) { gp = g; idx = i; }
        }
      }
    }
    if (!gp) {
      this.on = false; this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0;
      cur.fill(0); navDir = ""; navT = 0; return false;
    }
    this.on = true;
    const st = family(gp.id);
    if (st !== this.style) {
      this.style = st;
      document.documentElement.style.setProperty("--pad-b", `"${this.label("b")}"`);
      if (by.pad) dispatchEvent(new Event("byinput"));
    }
    this.name = cleanName(gp.id);
    const ax = gp.axes || [], bt = gp.buttons || [];
    [this.lx, this.ly] = curve(ax[0] || 0, ax[1] || 0);
    [this.rx, this.ry] = curve(ax[2] || 0, ax[3] || 0);
    this.lt = trig(bt[6]); this.rt = trig(bt[7]);
    let active = Math.hypot(this.lx, this.ly) > .18 || Math.hypot(this.rx, this.ry) > .18 || this.lt > .2 || this.rt > .2;
    for (let i = 0; i < N; i++) {
      const b = bt[i];
      const on = !!(b && (b.pressed || (i === 6 || i === 7 ? b.value > .35 : b.value > .5)));
      cur[i] = on ? 1 : 0;
      if (on) active = true;
    }
    if (active) {
      lastAt = performance.now();
      if (!by.pad) {
        document.documentElement.style.setProperty("--pad-b", `"${this.label("b")}"`);
        setPad(true);
        if (window.OlvSound && window.OlvSound.wake) try { window.OlvSound.wake(); } catch (e) { /* silent */ }
      }
    }
    return true;
  },
  /* directional navigation for menus (D-Pad or Left Stick with repeat) */
  nav(dt = .016) {
    if (!this.on) { navDir = ""; navT = 0; return null; }
    let dx = (cur[15] ? 1 : 0) - (cur[14] ? 1 : 0), dy = (cur[13] ? 1 : 0) - (cur[12] ? 1 : 0);
    if (!dx && !dy) {
      if (Math.abs(this.lx) > .5 || Math.abs(this.ly) > .5) {
        if (Math.abs(this.lx) >= Math.abs(this.ly)) dx = this.lx > 0 ? 1 : -1;
        else dy = this.ly > 0 ? 1 : -1;
      }
    }
    const key = dx || dy ? `${dx},${dy}` : "";
    if (!key) { navDir = ""; navT = 0; return null; }
    if (key !== navDir) { navDir = key; navT = .34; return [dx, dy]; }
    if ((navT -= dt) <= 0) { navT = .12; return [dx, dy]; }
    return null;
  },
  /* gentle haptic feedback when supported by the Bluetooth controller & browser */
  rumble(ms = 40, weak = .32, strong = .22) {
    if (!by.pad || !this.on) return;
    const gp = this.raw();
    if (!gp) return;
    try {
      if (gp.vibrationActuator && gp.vibrationActuator.playEffect) {
        gp.vibrationActuator.playEffect("dual-rumble", { startDelay: 0, duration: ms, weakMagnitude: Math.min(1, weak), strongMagnitude: Math.min(1, strong) }).catch(() => {});
      } else if (gp.hapticActuators && gp.hapticActuators[0] && gp.hapticActuators[0].pulse) {
        gp.hapticActuators[0].pulse(Math.min(1, Math.max(weak, strong)), ms);
      }
    } catch (e) { /* unsupported */ }
  },
  onChange(fn) { hooks.push(fn); },
  get recent() { return performance.now() - lastAt < 8000; }
};

addEventListener("gamepadconnected", e => {
  const gp = e.gamepad;
  if (!gp) return;
  idx = gp.index;
  pad.on = true;
  pad.style = family(gp.id);
  pad.name = cleanName(gp.id);
  document.documentElement.style.setProperty("--pad-b", `"${pad.label("b")}"`);
  setPad(true);
  for (const fn of hooks) fn(true, pad.name);
});
addEventListener("gamepaddisconnected", e => {
  const name = e.gamepad ? cleanName(e.gamepad.id) : pad.name;
  if (e.gamepad && e.gamepad.index === idx) idx = -1;
  if (!pad.raw()) {
    pad.on = false;
    cur.fill(0); prev.fill(0);
    if (by.pad) setPad(false);
  }
  for (const fn of hooks) fn(false, name);
});
