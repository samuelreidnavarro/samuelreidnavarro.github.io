/* Olival: Bluetooth and USB controller support via the standard Gamepad API.
   Works natively with Xbox Wireless, PlayStation DualSense/DualShock, Nintendo Switch Pro, 8BitDo and Apple MFi
   Bluetooth controllers across macOS, iOS/iPadOS, Windows and Android. */
import { by, setPad } from "./input.js?v=255";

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
const SHOWN = "olival:padmap2"; let maps = {}; try { maps = JSON.parse(localStorage.getItem(SHOWN) || "{}"); } catch (e) { /* not kept */ }
const val = b => !b ? 0 : typeof b === "number" ? b : Math.max(b.value || 0, b.pressed ? 1 : 0), num = v => Number.isFinite(v) ? v : 0;
/* a keyboard or mouse can also call itself a controller: only something with sticks and enough buttons counts */
const real = g => !!g && g.connected !== false && !!g.buttons && g.buttons.length >= 6 && !!g.axes && g.axes.length >= 2;
const all = () => { let l = null; try { l = navigator.getGamepads && navigator.getGamepads(); } catch (e) { /* not allowed here */ } return l ? [...l].filter(real) : []; };
/* what we know of every controller: how each axis and button stood when we first saw it, whether it has come to rest in the middle or moved since, and how far it goes both ways */
const known = {};
function about(gp) {
  const k = gp.index + gp.id, n = gp.axes.length; let s = known[k];
  if (!s || s.first.length !== n) s = known[k] = { first: gp.axes.map(num), mid: Array(n).fill(0), lo: Array(n).fill(0), hi: Array(n).fill(0), moved: Array(n).fill(false), b0: gp.buttons.map(val), free: gp.buttons.map(b => val(b) < .3), A: [0, 0, 0, 0], V: new Float32Array(N), at: 0 };
  for (let i = 0; i < n; i++) { const v = num(gp.axes[i]); s.mid[i] = s.mid[i] > 20 ? 99 : Math.abs(v) < .25 ? s.mid[i] + 1 : 0; s.lo[i] = Math.min(s.lo[i], v); s.hi[i] = Math.max(s.hi[i], v); if (Math.abs(v - s.first[i]) > .15 || Math.abs(s.first[i]) < .25) s.moved[i] = true; }
  for (let i = 0; i < gp.buttons.length; i++) if (val(gp.buttons[i]) < .3) s.free[i] = true;
  return s;
}
/* an axis that stands at its end from the start and never rests in the middle is a trigger, not a stick. A stick that was only being pushed at that moment is a stick again as soon as you let it go */
const trigger = (s, k) => k > 1 && Math.abs(s.first[k]) > .7 && Math.abs(s.first[k]) < 1.05 && s.mid[k] < 20;
/* one input: ["b", button], ["a", axis, value at rest, direction] or ["h", axis, value], a cross that is one axis with eight places */
const from = (gp, m) => !m ? 0 : m[0] === "b" ? val(gp.buttons[m[1]]) : m[0] === "h" ? Math.abs(num(gp.axes[m[1]]) - m[2]) < .1 ? 1 : 0 : Math.max(0, Math.min(1, (num(gp.axes[m[1]]) - m[2]) * m[3] / (Math.abs(m[2]) > .7 ? 2 : 1)));
/* the Xbox controllers over Bluetooth, when the browser leaves the numbers as they come */
const XBOX = [0, 1, 3, 4, 6, 7, -1, -1, 10, 11, 13, 14];
/* one controller in the standard order: four axes in s.A, the buttons in s.V */
function read(gp, alone) {
  const s = about(gp), { A, V } = s, ax = i => alone || s.moved[i] ? num(gp.axes[i]) : 0, bt = i => i < 0 || !alone && !s.free[i] ? 0 : val(gp.buttons[i]), m = maps[gp.id];
  if (m) { for (let i = 0; i < N; i++) V[i] = from(gp, m.b[i]); for (let i = 0; i < 4; i++) { const q = m.a[i]; A[i] = q && q[0] === "a" ? Math.max(-1, Math.min(1, (num(gp.axes[q[1]]) - q[2]) * q[3])) : ax(i); } return s; }
  if (gp.mapping === "standard") { for (let i = 0; i < 4; i++) A[i] = ax(i); for (let i = 0; i < N; i++) V[i] = bt(i); return s; }
  /* any other: the left stick always comes first. The right one is the next two that are neither trigger nor cross, and rather those that have been seen to go both ways */
  const n = gp.axes.length, trigs = [], rest = []; let hat = -1; for (let i = 2; i < n; i++) if (Math.abs(s.first[i]) > 1.05 || Math.abs(num(gp.axes[i])) > 1.05 || i === 9) hat = i; else (trigger(s, i) ? trigs : rest).push(i);
  const both = rest.filter(i => s.lo[i] < -.4 && s.hi[i] > .4), rx = both.length > 1 ? both[0] : rest[0], ry = both.length > 1 ? both[1] : !trigs.length && n > 6 && rest.includes(5) ? 5 : rest[1];
  A[0] = ax(0); A[1] = ax(1); A[2] = rx === undefined ? 0 : ax(rx); A[3] = ry === undefined ? 0 : ax(ry);
  const x = /045e|45e-|xbox/i.test(gp.id) && gp.buttons.length >= 14 && gp.buttons.length !== 17; for (let i = 0; i < N; i++) V[i] = x ? i < 12 ? bt(XBOX[i]) : 0 : bt(i);
  trigs.slice(0, 2).forEach((k, i) => { V[6 + i] = Math.max(V[6 + i], Math.min(1, Math.abs(num(gp.axes[k]) - s.first[k]) / 2)); });
  if (hat >= 0) { const v = num(gp.axes[hat]), q = Math.round((v + 1) * 3.5); if (Math.abs(v) <= 1.02 && (s.moved[hat] || Math.abs(s.first[hat]) > 1.05) && (v || Math.abs(s.first[hat]) > 1.05)) { if (q === 7 || q < 2) V[12] = 1; if (q > 0 && q < 4) V[15] = 1; if (q > 2 && q < 6) V[13] = 1; if (q > 4) V[14] = 1; } }
  return s;
}
/* everything that is connected plays together. The same controller can be in the browser's list twice, and one of the two may be half dead (Samuel's Mac, 24 Dec: only left and right came through), so the stick that is pushed furthest counts, and a button that is down on either */
const A = [0, 0, 0, 0], V = new Float32Array(N); let front = null;
function gather() {
  const l = all(), one = l.length === 1; A.fill(0); V.fill(0); let best = null, most = -1; const now = performance.now();
  for (const gp of l) {
    const s = read(gp, one); let busy = 0; for (const j of [0, 2]) { const h = Math.hypot(s.A[j], s.A[j + 1]); if (h > Math.hypot(A[j], A[j + 1])) { A[j] = s.A[j]; A[j + 1] = s.A[j + 1]; } if (h > DZ) busy = 1; }
    for (let i = 0; i < N; i++) { if (s.V[i] > V[i]) V[i] = s.V[i]; if (s.V[i] > .3) busy = 1; } if (busy) s.at = now;
    const w = s.at + (gp.mapping === "standard" ? 5 : 0) + (gp.index === idx ? 400 : 0); if (w > most) { most = w; best = gp; }
  }
  front = best; idx = best ? best.index : -1; return best;
}
const isOn = i => V[i] > (i === 6 || i === 7 ? .35 : .5);
/* quick presses between two pictures are not lost */
const was = new Uint8Array(N), latch = new Uint8Array(N); let timer = 0;
function watch() { if (pad.learning || !gather()) return; for (let i = 0; i < N; i++) { const on = isOn(i); if (!on) spent[i] = 0; else if (!was[i] && !spent[i]) latch[i] = 1; was[i] = on ? 1 : 0; } }
/* what the player chose in the notebook: how fast the right stick looks around, up and down swapped, vibration */
const KEEP = "olival:pad", prefs = { speed: 1, flip: false, buzz: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEEP) || "{}")); } catch (e) { /* not kept */ } if (!(prefs.speed >= .4 && prefs.speed <= 2)) prefs.speed = 1;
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
  /* the one in your hands, for its name and its vibration */
  raw() { const l = all(); return l.find(g => g.index === idx) || l[0] || null; },
  poll(dt = .016) {
    prev.set(cur); const gp = this.learning ? this.raw() : gather();
    if (!gp) {
      this.on = false; this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0;
      cur.fill(0); spent.fill(0); this.sprint = false; navDir = ""; navT = 0; return false;
    }
    this.on = true; if (!timer) timer = setInterval(watch, 8);
    const st = family(gp.id);
    if (st !== this.style) {
      this.style = document.documentElement.dataset.pad = st;
      names();
      if (by.pad) dispatchEvent(new Event("byinput"));
    }
    this.name = cleanName(gp.id);
    if (this.learning) { this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0; cur.fill(0); latch.fill(0); this.learning(gp); return true; }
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
  told: false, learning: null,
  /* the player presses what we ask for, one after the other. say(step, how many) is called for each one, and with -1 at the end */
  learn(say) {
    const b = [], a = [], used = []; let i = -1, free = false, base = null, t0 = 0;
    const next = m => { if (m) { if (LEARN[i][0] === "s") a[LEARN[i][1]] = m; else b[LEARN[i][1]] = m; used.push(m.slice(0, m[0] === "h" ? 3 : m[0] === "a" ? 4 : 2).join()); } i++; free = false; t0 = performance.now(); if (i < LEARN.length) return say(i, LEARN.length); const gp = pad.raw(); if (gp) { maps[gp.id] = { b, a }; try { localStorage.setItem(SHOWN, JSON.stringify(maps)); } catch (e) { /* no room */ } } pad.stopLearn(); say(-1); };
    this.learning = gp => {
      const ax = gp.axes, bt = gp.buttons.map(val); if (!base) base = ax.map((v, k) => { const r = about(gp).first[k] || 0; return Math.abs(r) > .7 ? r : 0; });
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
  /* for the picture in Settings: what arrives here from every controller, and what the game makes of it */
  live: () => ({ A, V, list: all().map(g => ({ name: cleanName(g.id), id: g.id, mapping: g.mapping || "own", axes: g.axes.map(num), down: g.buttons.map((b, i) => val(b) > .3 ? i : -1).filter(i => i >= 0) })) }),
  get recent() { return performance.now() - lastAt < 8000; }
};

addEventListener("gamepadconnected", e => {
  const gp = e.gamepad;
  if (!real(gp)) return;
  about(gp); if (pad.on && pad.raw() && gp.index !== idx) return; /* a second one takes over once you press something on it */
  idx = gp.index;
  pad.on = true;
  pad.style = document.documentElement.dataset.pad = family(gp.id);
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
