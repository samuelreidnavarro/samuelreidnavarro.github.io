// dev mode (Samuel, 26 Dec): Settings, "Dev mode on", password 67. A small panel over the game with sliders for the leaves; they change while you look.
import { DEV, remake } from "./harvest/tree.js?h=133";
const KEY = "olival:dev", SLIDERS = [["n", "Leaves", 10, 250], ["len", "Leaf length", 30, 250], ["wid", "Leaf width", 30, 400]];
const save = on => { try { localStorage.setItem(KEY, JSON.stringify({ on, ...DEV })); } catch (e) { /* private window */ } dispatchEvent(new Event("olivaldev")); };
const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let box = null, due = 0;
const later = () => { if (!due) due = setTimeout(() => { due = 0; remake(); }, 60); };
function make(html) {
  if (box) box.remove(); box = document.createElement("div"); box.id = "dev"; box.innerHTML = html; document.body.append(box);
  /* buttons of its own colours, the ones of the page are light */ for (const b of box.querySelectorAll("button")) b.style.cssText += ";background:#f4ecd8;color:#26281a;text-shadow:none;border:0;border-radius:6px;padding:3px 10px;font:600 14px system-ui,sans-serif";
  box.style.cssText = "position:fixed;left:calc(8px + env(safe-area-inset-left));top:30%;z-index:99;width:210px;padding:8px 10px;border-radius:10px;background:#1c1d14e8;color:#fff;font:600 14px system-ui,sans-serif;touch-action:manipulation";
  /* what you type or drag here does not move you */ for (const k of ["keydown", "keyup", "pointerdown", "touchstart", "wheel", "click"]) box.addEventListener(k, e => e.stopPropagation());
  return box;
}
function panel(open = true) {
  make(`<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">Dev mode</b><button data-d="fold">${open ? "–" : "+"}</button><button data-d="off">×</button></div>` + (open ? SLIDERS.map(([k, name, lo, hi]) => `<label style="display:block;margin-top:8px">${name} <output>${Math.round(DEV[k] * 100)}%</output><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="5" value="${Math.round(DEV[k] * 100)}" style="width:100%"></label>`).join("") + `<button data-d="reset" style="margin-top:8px">Back to 100%</button><div style="margin-top:8px;font:12px monospace;max-height:80px;overflow:auto;user-select:text"></div>` : ""));
  const last = box.querySelector("div[style*=monospace]"); if (last) { last.style.whiteSpace = "pre-wrap"; last.textContent = `Last fault: ${read("olival:lasterror") || "none"}\nFreezes: ${read("olival:freezes") || "none"}\nLoading, seconds at each step: ${read("olival:loading") || "none"}`; }
  box.oninput = e => { const k = e.target.dataset.k; if (!k) return; DEV[k] = e.target.value / 100; e.target.previousElementSibling.textContent = `${e.target.value}%`; save(true); later(); };
  box.onclick = e => { const d = e.target.dataset.d; if (d === "fold") panel(!open); if (d === "reset" || d === "off") { DEV.n = DEV.len = DEV.wid = 1; save(d === "reset"); later(); if (d === "off") { box.remove(); box = null; } else panel(); } };
}
export function devAsk() {
  make(`<form><label>Password <input type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" style="width:70px"></label> <button>OK</button> <button type="button" data-d="no">×</button></form>`);
  const f = box.querySelector("form"), i = f.querySelector("input"); f.onsubmit = e => { e.preventDefault(); if (i.value === "67") { save(true); panel(); } else { i.value = ""; i.placeholder = "no"; } }; f.querySelector("[data-d=no]").onclick = () => { box.remove(); box = null; }; setTimeout(() => i.focus(), 50);
}
/* once on, it stays on until you close it with the cross */
try { if (JSON.parse(read(KEY)).on) panel(false); } catch (e) { /* never switched on */ }
