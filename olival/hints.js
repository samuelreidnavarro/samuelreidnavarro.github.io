/* the first minutes in the view from above: a ring shows where to put your finger and what happens.
   Each hint goes away for good once you did it, and none is shown over a talk, a panel or a piece of the story. */
import { pad } from "./pad.js?v=293";
import { by } from "./input.js?v=293";
const KEY = "olival:hints";
export function hints({ W, me, box }) {
  const put = () => by.touch ? "Hold" : "Hold the mouse button", LIST = [
    ["walk", () => `${put()} here to walk`, 1e9], ["run", () => `${put()} further away to run`, 30], ["tap", () => by.touch ? "Or tap where you want to go" : "Or click where you want to go", 30],
    ["zoom", () => by.touch ? "Pinch to zoom" : "Scroll to zoom", 15], ["turn", () => by.touch ? "Turn two fingers to turn the camera" : "Drag with the right mouse button to turn the camera", 15],
    ["tilt", () => by.touch ? "Move two fingers up or down to tilt the camera" : "Hold Z or X to tilt the camera", 15]];
  /* the same with a controller, which has no place to tap */
  const PAD = { walk: () => `Move ${pad.label("ls")} to walk`, run: () => `Press ${pad.label("ls")} in like a button to run`, zoom: () => "D-Pad up and down: closer and further away", turn: () => `Move ${pad.label("rs")} sideways to turn the camera`, tilt: () => `Move ${pad.label("rs")} up and down to tilt the camera` };
  let n = 0, did = 0, seen = 0, wait = .8, shown = -1, el = null; try { n = Math.min(LIST.length, +localStorage.getItem(KEY) || 0); } catch (e) { /* not kept */ }
  const next = () => { n++; did = seen = 0; wait = .9; try { localStorage.setItem(KEY, n); } catch (e) { /* not kept */ } };
  return {
    get at() { return n < LIST.length ? LIST[n][0] : ""; },
    /* you did something: how much of it is enough to know that you have understood */
    did(k, much) { if (n < LIST.length && (k === LIST[n][0] || k === "run" && n === 0) && wait <= 0 && (did += much) >= 1) next(); },
    step(dt, ok) {
      if (n >= LIST.length) { if (el) { el.remove(); el = null; } return; }
      if (wait > 0) wait -= dt; const on = ok && wait <= 0; if (!el) { if (!on) return; el = document.createElement("div"); el.id = "hint"; el.innerHTML = "<i></i><i></i><b></b>"; box.append(el); }
      el.hidden = !on; if (!on) return; const [k, words, most] = LIST[n], txt = by.pad ? PAD[k] : words; if (!txt) return next(); if ((seen += dt) > most) return next();
      const id = [n, by.touch, by.pad, pad.style].join("|"); if (shown !== id) { shown = id; el.className = k; el.lastChild.textContent = txt(); }
      el.classList.toggle("words", by.pad); const q = W.screen(me.x, me.y + .8, me.z) || [W.w / 2, W.h / 2], s = Math.min(W.w, W.h, 620), l = (k === "walk" ? .2 : k === "run" ? .39 : k === "tap" ? .3 : 0) * s, up = W.w < W.h; /* never over the buttons */ const d = document.getElementById("wdo"), t = up && d && d.firstChild ? d.getBoundingClientRect().top - box.getBoundingClientRect().top : 1e9, v = Math.min(l, t - q[1] - 104); el.hidden = v < Math.min(l, 40);
      el.style.transform = `translate(${Math.round(q[0] + (up ? 0 : l))}px,${Math.round(q[1] + (up ? v : l ? 0 : s * .2))}px)`;
    }
  };
}
