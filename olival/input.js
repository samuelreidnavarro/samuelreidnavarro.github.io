/* Olival: what you play with right now — fingers, keyboard and mouse, or a Bluetooth controller. The last thing you used counts, so that
   every button and hint names the key, controller button or gesture that works for you at this moment. The style sheet shows .bk/<kbd> (keys/pad) or .bt (touch) */
const root = document.documentElement; root.dataset.pad = "xbox";
export const by = { touch: matchMedia("(pointer: coarse)").matches, pad: false };
const set = (t, p = false) => {
  const mode = p ? "pad" : t ? "touch" : "keys";
  if (by.touch === t && by.pad === p && root.dataset.by === mode) return;
  by.touch = t; by.pad = p; root.dataset.by = mode; dispatchEvent(new Event("byinput"));
};
export const setPad = on => set(on ? false : matchMedia("(pointer: coarse)").matches, !!on);
set(by.touch, false);
addEventListener("pointerdown", e => set(e.pointerType === "touch", false), true);
/* a controller that rumbles on the table nudges the mouse beside it: only a real movement takes over from the controller */
let nudge = 0, nudgeAt = 0;
addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !e.movementX && !e.movementY) return; if (by.pad) { if (e.timeStamp - nudgeAt > 400) nudge = 0; nudgeAt = e.timeStamp; if ((nudge += Math.hypot(e.movementX, e.movementY)) < 40) return; } nudge = 0; set(false, false); }, true);
addEventListener("keydown", () => set(false, false), true);
/* a sentence in two versions, and the key on a button */
export const both = (touch, keys) => `<span class="bt">${touch}</span><span class="bk">${keys}</span>`;
export const kb = k => `<kbd>${k}</kbd>`;
/* with a controller in your hands every button looks like the one on it: the four letters in their colours, sticks, triggers and the cross (olival.css). They are told apart by what is written on them */
let dressing = 0; const looks = () => { dressing = 0; if (!by.pad) return; const l = document.getElementsByTagName("kbd"); for (let i = 0; i < l.length; i++) { const t = l[i].textContent; if (l[i].dataset.k !== t) l[i].dataset.k = t; } dressing = requestAnimationFrame(looks); };
addEventListener("byinput", () => { if (by.pad && !dressing) looks(); });
/* the row of keys in the corner: [["W A S D", "walk"], ...] */
export const legend = l => l.map(([k, t]) => `<span>${k.split(" ").map(kb).join("")}${t}</span>`).join("");
