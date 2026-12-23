/* Olival: what you play with right now, fingers or keyboard and mouse. The last thing you used counts, so that every button and hint
   names the key or the gesture that works for you at this moment. The style sheet shows either .bk and <kbd> (keys) or .bt (touch) */
const root = document.documentElement;
export const by = { touch: matchMedia("(pointer: coarse)").matches };
const set = t => { if (by.touch === t && root.dataset.by) return; by.touch = t; root.dataset.by = t ? "touch" : "keys"; dispatchEvent(new Event("byinput")); };
set(by.touch);
addEventListener("pointerdown", e => set(e.pointerType === "touch"), true);
addEventListener("pointermove", e => { if (e.pointerType === "mouse" && (e.movementX || e.movementY)) set(false); }, true);
addEventListener("keydown", () => set(false), true);
/* a sentence in two versions, and the key on a button */
export const both = (touch, keys) => `<span class="bt">${touch}</span><span class="bk">${keys}</span>`;
export const kb = k => `<kbd>${k}</kbd>`;
/* the row of keys in the corner: [["W A S D", "walk"], ...] */
export const legend = l => l.map(([k, t]) => `<span>${k.split(" ").map(kb).join("")}${t}</span>`).join("");
