/* Olival: showing the game your controller. Needed when a browser numbers the buttons in its own way:
   the game asks for one button after the other and keeps the answer (pad.learn in pad.js). */
import { pad } from "./pad.js?v=257";
let box = null;
export function padset(done) {
  if (box || !pad.on) return; const s = pad.steps(); box = document.createElement("div"); box.id = "cloudbox"; box.className = "padset";
  box.innerHTML = `<section role="dialog" aria-modal="true" aria-label="Set up the controller"><h2>Set up the controller</h2><p></p><p class="q"></p><button class="btn quiet" data-c="skip">My controller does not have this</button><button class="btn quiet" data-c="stop">Cancel</button></section>`;
  const [ask, nr] = box.querySelectorAll("p"), shut = ok => { pad.stopLearn(); box.remove(); box = null; removeEventListener("keydown", key, true); done(ok); }, key = e => { e.stopPropagation(); if (e.key === "Escape") shut(false); };
  document.getElementById("game").append(box); addEventListener("keydown", key, true);
  const skip = pad.learn((i, n) => { if (i < 0) return shut(true); ask.textContent = `${i > 13 && i < 18 ? "Push" : "Press"} ${s[i]}.`; nr.textContent = `${i + 1} of ${n}`; });
  box.querySelector("[data-c=skip]").onclick = skip; box.querySelector("[data-c=stop]").onclick = () => shut(false);
}
export const setting = () => !!box;
