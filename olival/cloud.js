/* Olival: the same farm on several devices. The game always saves on the device first; with a code it also sends the save online (cloud/worker.js).
   One open page at a time plays a farm. When another device opens it, this one stops and offers to take it back.
   Nothing is ever thrown away: a farm that gives way to another one is put aside on the device (`kept`). */
import { DAY } from "./sim.js?v=472";
import { slotNow, holdOf, swapTo } from "./story.js?v=472";

const HOME = location.hostname === "localhost" ? "http://localhost:8787" : "";
export const ready = !!HOME;
/* the farm without a story and the farm of the story each have their own save and their own code */
const FARM = slotNow(), KEY = holdOf(FARM), linkOf = f => "olival:cloud:" + f, LINK = linkOf(FARM), KEPT = "olival:kept", VER = +(/v=(\d+)/.exec(import.meta.url) || [0, 0])[1], SMALL = 60 /* seconds of play that may give way without asking */;
const rnd = () => [...crypto.getRandomValues(new Uint8Array(9))].map(b => b.toString(36).padStart(2, "0")).join(""), dev = rnd();
const read = (k, no) => { try { return JSON.parse(localStorage.getItem(k)) || no; } catch (e) { return no; } }, write = (k, o) => { if (o) localStorage.setItem(k, JSON.stringify(o)); else localStorage.removeItem(k); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
const parse = t => { try { const o = JSON.parse(t); return o && o.v === 2 && isFinite(o.money) && o.trees && o.workers ? o : null; } catch (e) { return null; } };
const day = t => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }), clock = t => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const kind = o => o.story ? "story" : "free", tell = o => `${o.story ? "Story, day" : "Day"} ${Math.floor((o.t / DAY * 24 + 6) / 24) + 1}, €${Math.round(o.money).toLocaleString("en")}`, show = c => c.slice(0, 4) + "-" + c.slice(4);

/* link: code, at = the state both sides know, sent = states on their way, un = seconds played since then, copy = the online state must stay as a copy */
let link = read(LINK, null), seat = false, busy = false, off = false, why = "", when = 0, halt = () => {}, halted = false;
const stop = () => { if (halted) return; halted = true; halt(); }; /* the game saves once more on this device and stands still until the page starts again */
const keep = () => { try { write(LINK, link); } catch (e) { /* no room */ } };

async function ask(path, q, wait = 9000, last) {
  const a = new AbortController(), id = setTimeout(() => a.abort(), wait);
  try { const r = await fetch(HOME + path, { method: "POST", body: JSON.stringify(q), signal: a.signal, keepalive: !!last }), o = await r.json(); if (!r.ok) throw Object.assign(new Error(o.error), { status: r.status }); return o; } finally { clearTimeout(id); }
}

/* ---- the window in the middle ---- */
let box = null; function shut() { if (box) box.remove(); box = null; }
function open(title, html, on = {}) {
  shut(); box = document.createElement("div"); box.id = "cloudbox"; box.innerHTML = `<section role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${html}</section>`; for (const n of ["keydown", "keyup"]) box.addEventListener(n, e => e.stopPropagation());
  box.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b && !b.disabled && on[b.dataset.c]) on[b.dataset.c](b); }); document.body.append(box); return box;
}
const btn = (k, t, c = "") => `<button class="btn ${c}" data-c="${k}">${t}</button>`;

/* ---- farms put aside ---- */
function aside(text, auto, from = link) { const o = parse(text); if (!o) return; let l = read(KEPT, []); if (auto) l = l.filter(k => !k.auto); l.unshift({ save: text, when: Date.now(), code: from ? from.code : "", link: from, auto: auto ? 1 : 0 }); l = l.slice(0, 20); for (;;) { try { write(KEPT, l); return; } catch (e) { if (l.length < 2) throw e; l.pop(); } } }
function back(i) {
  const k = read(KEPT, [])[i]; if (!k) return; const go = () => { const f = kind(parse(k.save)); stop(); link = null; let to = read(linkOf(f), null); aside(localStorage.getItem(holdOf(f)), 0, to); localStorage.setItem(holdOf(f), k.save); /* it is on the farm again, so not in the list any more */ write(KEPT, read(KEPT, []).filter(o => o.when !== k.when || o.save !== k.save)); if ((!to || to.code !== k.code) && k.link) to = k.link; /* left by a new game: it goes on where it was */ else { if (!to || to.code !== k.code) to = k.code ? { code: k.code, at: "", sent: [] } : null; if (to) { to.un = SMALL + 1; to.copy = 1; } } write(linkOf(f), to); swapTo(f); location.reload(); };
  open("Bring this farm back?", `<p>${tell(parse(k.save))}. The ${parse(k.save).story ? "story" : "farm"} on this device is put aside.</p><div class="row2">${btn("yes", "Bring back")}${btn("no", "Cancel", "quiet")}</div>`, { yes: go, no: shut });
}

/* ---- two states of one farm ---- */
/* the online farm has arrived: true when it now stands on this device instead of what was here, so the page has to start again */
async function settle(a) {
  const mine = localStorage.getItem(KEY), here = parse(mine), there = parse(a.save); if (!there) throw new Error("not a farm");
  const take = () => { localStorage.setItem(KEY, a.save); link.at = a.tag; link.sent = []; link.un = 0; delete link.copy; write(LINK, link); return true; };
  if (!here) return take(); if (a.tag === link.at || link.sent.includes(a.tag)) { link.at = a.tag; link.sent = []; keep(); return false; }
  if (link.un < SMALL) { if (link.un > 1) aside(mine, true); return take(); }
  return new Promise((ok, no) => { const end = f => () => { try { const r = f(); shut(); ok(r); } catch (e) { shut(); no(e); } };
    open("This farm went on in two places", `<p>Which one do you want to play? The other one is put aside, and you find it in Settings.</p>${btn("there", `The one from the other device<small>${tell(there)}, saved ${day(a.at)}</small>`)}${btn("here", `The one on this device<small>${tell(here)}</small>`)}`,
      { there: end(() => { aside(mine); return take(); }), here: end(() => { aside(a.save); link.at = a.tag; link.sent = []; link.copy = 1; write(LINK, link); return false; }) }); });
}
/* a newer game wrote this farm: get the newer game first */
function older(a) { if (a.ver <= VER) return false; const u = new URL(location.href); if (u.searchParams.get("g") !== String(a.ver)) { u.searchParams.set("g", a.ver); stop(); location.replace(u); return true; } off = true; why = "Waiting for the new version of the game."; return false; }
const never = () => new Promise(() => {});
function taken() { seat = false; stop(); open("Playing on another device", `<p>This farm is open on another device now.</p>${btn("go", "Play here")}`, { go: () => location.reload() }); }

/* ---- what main.js calls ---- */
/* before the farm is loaded */
export async function begin() {
  if (!HOME || !link) return; open("Olival", `<p>Fetching your farm</p>`);
  try { const a = await ask("/open", { code: link.code, dev }, 5000); if (older(a)) return await never(); if (off) return; seat = true; when = a.at; if (await settle(a)) { location.reload(); return await never(); } }
  catch (e) { failed(e); } finally { if (box) shut(); }
}
function failed(e) { why = e.status === 404 ? "This code does not exist any more. The farm is safe on this device." : "No connection. The farm is saved on this device and goes online later."; if (e.status === 404) off = true; }
/* the farm on this device cannot be read: put it aside and leave the online one alone */
export function broken(text) { try { const l = read(KEPT, []); l.unshift({ save: text, when: Date.now(), code: link ? link.code : "", auto: 0 }); write(KEPT, l.slice(0, 4)); } catch (e) { /* no room */ } link = null; keep(); }
export function onStop(f) { halt = f; }
export function played(dt) { if (link) link.un += dt; }
/* the farm was just saved on this device */
export async function saved(text) {
  if (!HOME || !link) return; keep(); if (off || halted) return; const last = document.hidden; if (busy && !last) return;
  if (!seat) { if (last) return; busy = true; try { const a = await ask("/open", { code: link.code, dev }); if (older(a) || off) return; if (a.tag === link.at || link.sent.includes(a.tag)) { seat = true; why = ""; } else { stop(); await settle(a); location.reload(); } } catch (e) { failed(e); } finally { busy = false; } return; }
  const tag = rnd(), un = link.un, me = link; link.sent = [...link.sent, tag].slice(-6); keep(); busy = true;
  try { const q = { code: link.code, dev, save: text, tag, ver: VER }; if (link.copy) q.copy = 1; await ask("/save", q, 9000, last); if (link !== me) return; link.at = tag; link.sent = link.sent.slice(link.sent.indexOf(tag) + 1); link.un = Math.max(0, link.un - un); delete link.copy; keep(); when = Date.now(); why = ""; }
  catch (e) { if (link !== me) return; if (e.status === 409) taken(); else failed(e); } finally { busy = false; }
}
/* back on the screen: did somebody else play meanwhile? */
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !HOME || !link || !seat || off || halted) return; try { const a = await ask("/look", { code: link.code }); if (a.dev === dev || !seat || halted) return; if (a.now - a.at < 45000) taken(); else { stop(); location.reload(); } } catch (e) { /* the next save finds out */ }
});
/* a new game: the player picks the story or a free farm. The farm it takes the place of is put aside together with its code, the new one has no code yet */
const untouched = o => o.story ? o.story.on && !o.story.i : !o.st.kg && o.money === 600 && o.workers.length === 3;
export function fresh(now) {
  now(); const old = f => localStorage.getItem(holdOf(f)), note = f => { const o = parse(old(f)); return o && !untouched(o) ? `Your current one (${tell(o).replace("Story, ", "")}) is put aside.` : ""; };
  const go = (f, hard) => { const t = old(f), o = parse(t); try { if (t && !(o && untouched(o))) { if (o) aside(t, 0, read(linkOf(f), null)); else broken(t); } } catch (e) { return open("New game", `<p>There is no room on this device to put your farm aside, so nothing was changed.</p>${btn("no", "Go on with my farm")}`, { no: shut }); } stop(); link = null; localStorage.removeItem(holdOf(f)); write(linkOf(f), null); if (hard) localStorage.setItem("olival:hard", "1"); else localStorage.removeItem("olival:hard"); swapTo(f); location.reload(); };
  open("New game", `<p>No farm is lost. You can bring a farm that is put aside back in Settings.</p>${btn("story", `Story<small>João's childhood, then his farm. ${note("story")}</small>`)}${btn("free", `Free farm<small>A farm without a story, in a new valley. ${note("free")}</small>`)}${btn("no", "Cancel", "quiet")}`, { story: () => go("story"), free: () => open("How hard should it be?", `${btn("easy", "Normal<small>The money comes fast and gets absurd.</small>")}${btn("hard", "Hardcore<small>Real prices and real wages, nothing absurd, about eight times slower. And you walk to every corner of the net.</small>")}${btn("no", "Cancel", "quiet")}`, { easy: () => go("free"), hard: () => go("free", 1), no: shut }), no: shut });
}

/* ---- Settings ---- */
export function page(act) {
  const l = read(KEPT, []);
  return (!HOME ? "" : `<h3>Play on another device</h3>` + (link ? `<p class="code">${show(link.code)}</p><p class="q">${why || (when ? `Saved online at ${clock(when)}.` : "")} Enter this code on the other device. Anyone with the code can play this farm.</p><div class="row2">${act("code:copy", "Copy the code")}${act("code:enter", "Enter another code", false, "quiet")}${act("code:off", "Disconnect", false, "quiet")}</div>`
    : `<p class="q">Get a code here and enter it on the other device. Both then have the same farm.</p><div class="row2">${act("code:get", "Get a code")}${act("code:enter", "Enter a code", false, "quiet")}</div>`))
    + (l.length ? `<h3>Farms put aside</h3>` + l.map((k, i) => { const o = parse(k.save); return o ? `<div class="aside"><span><b>${tell(o)}</b>put aside ${day(k.when)}</span>${act("code:back:" + i, "Bring back", false, "quiet")}</div>` : ""; }).join("") : "");
}
/* the buttons there. `now()` saves on this device and gives the text */
export async function press(k, i, now, say) {
  if (k === "copy") { try { await navigator.clipboard.writeText(show(link.code)); say("The code is copied."); } catch (e) { say("The code is " + show(link.code)); } }
  else if (k === "back") back(+i);
  else if (k === "off") { link = null; seat = false; keep(); say("This device is disconnected. The farm stays here and online."); }
  else if (k === "get") { if (busy) return; busy = true; const text = now(), tag = rnd(); try { const a = await ask("/new", { save: text, tag, ver: VER, dev }); link = { code: a.code, at: a.tag, sent: [], un: 0 }; seat = true; off = false; why = ""; when = Date.now(); keep(); } catch (e) { say(e.status === 429 ? "Too many new codes today. Try again tomorrow." : "No connection. Try again later."); } finally { busy = false; } }
  else if (k === "enter") enter(now);
}
export function enter(now) {
  const b = open("Enter a code", `<p>The farm on this device is put aside, and you can bring it back in Settings.</p><input type="text" maxlength="20" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX" aria-label="Code"><p class="warn" role="alert"></p><div class="row2">${btn("go", "Play this farm")}${btn("no", "Cancel", "quiet")}</div>`, { go: b => go(b), no: shut }), f = b.querySelector("input"), bad = t => { b.querySelector(".warn").textContent = t; };
  f.addEventListener("keydown", e => { if (e.key === "Enter") go(b.querySelector("[data-c=go]")); }); f.focus();
  async function go(x) {
    const code = f.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (code.length !== 8) return bad("A code has eight letters and numbers."); if (link && link.code === code) return bad("This device already has this farm."); if (x.disabled) return; x.disabled = true; bad("");
    try { const a = await ask("/open", { code, dev }); if (!parse(a.save)) throw new Error("not a farm"); const k = kind(parse(a.save)); now(); stop(); link = null; aside(localStorage.getItem(holdOf(k)), 0, read(linkOf(k), null)); localStorage.setItem(holdOf(k), a.save); write(linkOf(k), { code, at: a.tag, sent: [], un: 0 }); swapTo(k); location.reload(); }
    catch (e) { x.disabled = false; bad(e.status === 404 ? "There is no farm with this code." : "No connection. Try again."); }
  }
}
