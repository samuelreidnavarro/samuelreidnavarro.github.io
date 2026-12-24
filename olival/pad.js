/* Olival: Bluetooth and USB controller support via the standard Gamepad API.
   Works natively with Xbox Wireless, PlayStation DualSense/DualShock, Nintendo Switch Pro, 8BitDo and Apple MFi
   Bluetooth controllers across macOS, iOS/iPadOS, Windows and Android. */
import { by, setPad } from "./input.js?v=200";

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
function trig(v) {
  return v < .08 ? 0 : Math.min(1, (v - .08) / .92);
}

const cur = new Uint8Array(N), prev = new Uint8Array(N), spent = new Uint8Array(N);
let idx = -1, navDir = "", navT = 0, lastAt = 0, hooks = [], push = 0;
/* not every browser numbers the buttons in the standard way (Firefox, some USB cables). What the player showed us once is kept per controller */
const SHOWN = "olival:padmap"; let maps = {}; try { maps = JSON.parse(localStorage.getItem(SHOWN) || "{}"); } catch (e) { /* not kept */ }
const rests = {}; let rest = null;
/* an axis that stands at its end from the start is a trigger, not a stick */
function resting(gp) { const k = gp.index + gp.id; return rests[k] || (rests[k] = [...(gp.axes || [])]); }
const val = b => !b ? 0 : typeof b === "number" ? b : Math.max(b.value || 0, b.pressed ? 1 : 0);
/* one input: ["b", button], ["a", axis, value at rest, direction] or ["h", axis, value], a cross that is one axis with eight places */
const from = (gp, m) => !m ? 0 : m[0] === "b" ? val(gp.buttons[m[1]]) : m[0] === "h" ? Math.abs((gp.axes[m[1]] || 0) - m[2]) < .1 ? 1 : 0 : Math.max(0, Math.min(1, ((gp.axes[m[1]] || 0) - m[2]) * m[3] / (Math.abs(m[2]) > .7 ? 2 : 1)));
/* the controller in the standard order: four axes in A, the buttons in V */
const A = [0, 0, 0, 0], V = new Float32Array(N);
function read(gp) {
  const m = maps[gp.id]; if (m) { for (let i = 0; i < N; i++) V[i] = from(gp, m.b[i]); for (let i = 0; i < 4; i++) A[i] = m.a[i] && m.a[i][0] === "a" ? Math.max(-1, Math.min(1, ((gp.axes[m.a[i][1]] || 0) - m.a[i][2]) * m.a[i][3])) : 0; return; }
  const ax = gp.axes || [], bt = gp.buttons || []; rest = resting(gp); for (let i = 0; i < 4; i++) A[i] = Math.abs(rest[i] || 0) > .7 && gp.mapping !== "standard" ? 0 : ax[i] || 0; for (let i = 0; i < N; i++) V[i] = val(bt[i]);
}
const isOn = i => V[i] > (i === 6 || i === 7 ? .35 : .5);
/* a keyboard or mouse can also call itself a controller: only something with sticks and enough buttons counts */
const real = g => !!g && g.connected !== false && !!g.buttons && g.buttons.length >= 6 && !!g.axes && g.axes.length >= 2;
/* quick presses between two pictures are not lost */
const was = new Uint8Array(N), latch = new Uint8Array(N); let timer = 0;
function watch() { const gp = pad.raw(); if (!gp || pad.learning) return; read(gp); for (let i = 0; i < N; i++) { const on = isOn(i); if (!on) spent[i] = 0; else if (!was[i] && !spent[i]) latch[i] = 1; was[i] = on ? 1 : 0; } }
/* what the player chose in the notebook: how fast the right stick looks around, up and down swapped, vibration */
const KEEP = "olival:pad", prefs = { speed: 1, flip: false, buzz: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEEP) || "{}")); } catch (e) { /* not kept */ }
/* the names of the buttons that the style sheet draws */
const names = () => { for (const k of ["b", "lb", "rb"]) document.documentElement.style.setProperty("--pad-" + k, `"${pad.label(k)}"`); };

const LEARN = [["b", 0, "A"], ["b", 1, "B"], ["b", 2, "X"], ["b", 3, "Y"], ["b", 4, "LB, above the left trigger"], ["b", 5, "RB, above the right trigger"], ["b", 6, "LT, the left trigger"], ["b", 7, "RT, the right trigger"], ["b", 8, "View, the small button left of the middle"], ["b", 9, "Menu, the small button right of the middle"], ["b", 12, "D-Pad up"], ["b", 13, "D-Pad down"], ["b", 14, "D-Pad left"], ["b", 15, "D-Pad right"], ["s", 0, "the left stick to the right"], ["s", 1, "the left stick down"], ["s", 2, "the right stick to the right"], ["s", 3, "the right stick down"], ["b", 10, "the left stick in, like a button"], ["b", 11, "the right stick in, like a button"]];
export const pad = {
  on: false, style: "xbox", name: "",
  lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0,
  /* running: a click on the left stick keeps you running until you let the stick go */
  sprint: false, prefs,
  set(k, v) { prefs[k] = v; try { localStorage.setItem(KEEP, JSON.stringify(prefs)); } catch (e) { /* no room */ } },
  /* another menu, game or view has just opened or closed: a button that is still down belongs to the one before, until it is let go. The same for the stick in a menu */
  cut() { for (let i = 0; i < N; i++) if (cur[i]) spent[i] = 1; latch.fill(0); cur.fill(0); prev.fill(0); navDir = "wait"; },
  /* how far the right stick turns you in this moment, in radians: exact near the middle, and faster after a moment at the edge */
  look(dt, k = 1) {
    const m = Math.hypot(this.rx, this.ry); push = m > .9 ? Math.min(1, push + dt * 3.2) : Math.max(0, push - dt * 8);
    const v = k * prefs.speed * dt * (1 + push * .5); return [this.rx * 2.5 * v, this.ry * 1.75 * v * (prefs.flip ? -1 : 1)];
  },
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
    if (idx >= 0 && real(list[idx])) return list[idx];
    for (let i = 0; i < list.length; i++) if (real(list[i])) { idx = i; return list[i]; }
    idx = -1; return null;
  },
  poll(dt = .016) {
    prev.set(cur);
    let gp = null;
    if (navigator.getGamepads) {
      const list = navigator.getGamepads();
      if (list) {
        if (idx >= 0 && real(list[idx])) gp = list[idx];
        /* if another paired Bluetooth controller receives input, switch to it automatically */
        for (let i = 0; i < list.length; i++) {
          const g = list[i];
          if (!real(g)) continue;
          if (!gp) { gp = g; idx = i; }
          else if (i !== idx && g.buttons && g.buttons.some(b => b && b.pressed)) { gp = g; idx = i; }
        }
      }
    }
    if (!gp) {
      this.on = false; this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0;
      cur.fill(0); spent.fill(0); this.sprint = false; navDir = ""; navT = 0; return false;
    }
    this.on = true; this.standard = gp.mapping === "standard" || !!maps[gp.id]; if (!timer) timer = setInterval(watch, 8);
    const st = family(gp.id);
    if (st !== this.style) {
      this.style = st;
      names();
      if (by.pad) dispatchEvent(new Event("byinput"));
    }
    this.name = cleanName(gp.id);
    if (this.learning) { this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0; cur.fill(0); latch.fill(0); this.learning(gp); return true; }
    read(gp);
    [this.lx, this.ly] = curve(A[0], A[1]);
    [this.rx, this.ry] = curve(A[2], A[3]);
    this.lt = trig(V[6]); this.rt = trig(V[7]);
    let active = Math.hypot(this.lx, this.ly) > .18 || Math.hypot(this.rx, this.ry) > .18 || this.lt > .2 || this.rt > .2;
    for (let i = 0; i < N; i++) {
      const on = isOn(i);
      if (!on) spent[i] = 0;
      cur[i] = on && !spent[i] || latch[i] ? 1 : 0;
      if (on || latch[i]) active = true;
    }
    latch.fill(0);
    if (Math.hypot(this.lx, this.ly) < .2) this.sprint = false; else if (this.down(10)) this.sprint = !this.sprint;
    if (active) {
      lastAt = performance.now();
      if (!this.told) { this.told = true; for (const fn of hooks) fn(true, this.name); }
      if (!by.pad) {
        names();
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
    if (navDir === "wait") return null;
    if (key !== navDir) { navDir = key; navT = .34; return [dx, dy]; }
    if ((navT -= dt) <= 0) { navT = .12; return [dx, dy]; }
    return null;
  },
  /* gentle haptic feedback when supported by the Bluetooth controller & browser */
  rumble(ms = 40, weak = .32, strong = .22) {
    if (!by.pad || !this.on || !prefs.buzz) return;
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
  onChange(fn) { hooks.push(fn); if (this.told) fn(true, this.name); },
  told: false, standard: true, learning: null,
  /* the player presses what we ask for, one after the other. say(step, how many) is called for each one, and with -1 at the end */
  learn(say) {
    const b = [], a = [], used = []; let i = -1, free = false, base = null, t0 = 0;
    const next = m => { if (m) { if (LEARN[i][0] === "s") a[LEARN[i][1]] = m; else b[LEARN[i][1]] = m; used.push(m.slice(0, m[0] === "h" ? 3 : m[0] === "a" ? 4 : 2).join()); } i++; free = false; t0 = performance.now(); if (i < LEARN.length) return say(i, LEARN.length); const gp = pad.raw(); if (gp) { maps[gp.id] = { b, a }; try { localStorage.setItem(SHOWN, JSON.stringify(maps)); } catch (e) { /* no room */ } } pad.stopLearn(); say(-1); };
    this.learning = gp => {
      const ax = gp.axes, bt = gp.buttons.map(val); if (!base) base = ax.map((v, k) => { const r = resting(gp)[k] || 0; return Math.abs(r) > .7 ? r : 0; });
      const moved = ax.findIndex((v, k) => Math.abs(v - base[k]) > .6), pressed = bt.findIndex(v => v > .5); if (!free) { if (moved < 0 && pressed < 0 && performance.now() - t0 > 150) free = true; return; }
      const stick = LEARN[i][0] === "s"; let m = null; if (!stick && pressed >= 0) m = ["b", pressed]; else if (moved >= 0) m = Math.abs(base[moved]) > 1.05 ? stick ? null : ["h", moved, ax[moved]] : ["a", moved, base[moved], Math.sign(ax[moved] - base[moved])];
      if (m && !used.includes(m.join())) next(m);
    };
    next(null); return () => next(null);
  },
  stopLearn() { this.learning = null; spent.fill(1); latch.fill(0); },
  /* forget what was shown */
  forget() { const gp = this.raw(); if (gp) delete maps[gp.id]; try { localStorage.setItem(SHOWN, JSON.stringify(maps)); } catch (e) { /* not kept */ } },
  get shown() { const gp = this.raw(); return !!(gp && maps[gp.id]); },
  steps: () => LEARN.map(q => q[2]),
  get recent() { return performance.now() - lastAt < 8000; }
};

addEventListener("gamepadconnected", e => {
  const gp = e.gamepad;
  if (!real(gp)) return;
  resting(gp); if (pad.on && pad.raw() && gp.index !== idx) return; /* a second one takes over once you press something on it */
  idx = gp.index;
  pad.on = true;
  pad.style = family(gp.id);
  pad.name = cleanName(gp.id);
  names();
  setPad(true);
  if (!pad.told) { pad.told = true; for (const fn of hooks) fn(true, pad.name); }
});
addEventListener("gamepaddisconnected", e => {
  const name = e.gamepad ? cleanName(e.gamepad.id) : pad.name; if (e.gamepad && !(e.gamepad.buttons && e.gamepad.buttons.length >= 6)) return; pad.told = false;
  if (e.gamepad && e.gamepad.index === idx) idx = -1;
  if (!pad.raw()) {
    pad.on = false;
    cur.fill(0); prev.fill(0);
    if (by.pad) setPad(false);
  }
  for (const fn of hooks) fn(false, name);
});
