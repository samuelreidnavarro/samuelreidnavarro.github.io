/* Olival: menus with the keyboard or controller, and the mouse that belongs to the camera.
   In first and third person the mouse stays captured while you talk to somebody or stand at your bed: arrows, W A S D or a controller choose,
   E/Enter/A takes it, Q/B goes back, and moving the mouse shows a pointer of our own. The notebook and the phone let the mouse go and take it back when they close. */
const MOVE = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
export function menus({ $, view, wants, close }) {
  let box = null, at = 0, since = 0, sel = null, own = false, padBox = null, had = false, was = true, tried = 0, x = 0, y = 0, dot = null; const down = new Set();
  const seen = e => e.offsetWidth > 0 && getComputedStyle(e).visibility !== "hidden";
  const list = () => [...box.querySelectorAll("button, input, select")].filter(e => !e.disabled && !e.classList.contains("x") && seen(e));
  const mark = (l, i) => { at = Math.max(0, Math.min(l.length - 1, i)); if (sel !== l[at]) { if (sel) sel.classList.remove("sel"); sel = l[at] || null; if (sel) sel.classList.add("sel"); } };
  /* the menu that is open now. What is drawn again keeps its place in the list */
  function look() {
    const b = ["cloudbox", "scene", "talk", "phone", "sheet", "fold", "card"].map($).find(e => e && !e.hidden) || null;
    if (b !== box) { if (sel) sel.classList.remove("sel"); sel = null; box = b; since = performance.now(); down.clear(); point(false); if (b) { const l = list(), on = l.findIndex(e => e.classList.contains("on")); mark(l, (b.id === "talk" || b.id === "fold") && on > 0 ? on : Math.max(0, l.indexOf(b.querySelector(".top button")))); } }
    else if (b && (!sel || !sel.isConnected)) { /* the same button again, even if it is too dear now: a second press must never buy something else */ const k = sel && (sel.dataset.a || sel.dataset.p), top = sel && k && /^buy:/.test(k) && sel.closest(".top"), e = top ? b.querySelector(".top button") : k && [...b.querySelectorAll("button")].find(n => (n.dataset.a || n.dataset.p) === k && !n.closest(".top")), l = list(), i = e ? l.indexOf(e) : -1; if (e && i < 0) { sel = e; e.classList.add("sel"); } else mark(l, i >= 0 ? i : at); }
    return b;
  }
  /* the nearest one in that direction, what lies straight ahead first */
  function go([dx, dy]) {
    const l = list(); if (!sel || !sel.isConnected) return mark(l, at); const r = sel.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = -1, bd = 1e9;
    l.forEach((e, i) => { if (e === sel) return; const q = e.getBoundingClientRect(), along = dx ? (q.left + q.width / 2 - cx) * dx : (q.top + q.height / 2 - cy) * dy; if (along < 4) return; const gap = dx ? Math.max(0, q.top - r.bottom + 4, r.top - q.bottom + 4) : Math.max(0, q.left - r.right + 4, r.left - q.right + 4), mid = dx ? Math.abs(q.top + q.height / 2 - cy) : Math.abs(q.left + q.width / 2 - cx), d = along + gap * 4 + mid * .3; if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { mark(l, best); sel.scrollIntoView({ block: "nearest" }); }
  }
  function change(e, d) { if (e.tagName === "SELECT") { const i = e.selectedIndex + d; if (i < 0 || i >= e.options.length) return; e.selectedIndex = i; } else if (d > 0) e.stepUp(); else e.stepDown(); for (const n of ["input", "change"]) e.dispatchEvent(new Event(n, { bubbles: true })); }
  function take() { if (performance.now() - since < 250) return; if (sel && sel.tagName === "BUTTON") sel.click(); }
  function stepTab(d) {
    if (!box) return false;
    const tabs = box.id === "sheet" ? [...box.querySelectorAll("header .seg button")] : box.id === "phone" ? [...box.querySelectorAll("nav button")] : [];
    if (tabs.length < 2) return false;
    const i = tabs.findIndex(b => b.classList.contains("on"));
    const next = tabs[((i < 0 ? 0 : i) + d + tabs.length) % tabs.length];
    if (next) { next.click(); return true; }
    return false;
  }
  function point(on) { if (!dot) { if (!on) return; dot = document.createElement("div"); dot.id = "pointer"; dot.innerHTML = '<svg viewBox="0 0 20 26" width="20" height="26"><path d="M2 1.500v19l5-4.500 3.200 7.500 3.300-1.400-3.200-7.300H17z" fill="#fff" stroke="#2b2420" stroke-width="1.600" stroke-linejoin="round"/></svg>'; $("game").append(dot); } dot.hidden = !on; }
  /* asking for the mouse can be refused without a key or a click just before it, so the next key asks again */
  function grab() { if (document.pointerLockElement || !view.requestPointerLock || performance.now() - tried < 300) return; tried = performance.now(); try { const p = view.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* dragging works too */ } }
  document.addEventListener("pointerlockchange", () => { if (document.pointerLockElement) { had = true; own = false; if (document.pointerLockElement === view && !wants()) { own = true; document.exitPointerLock(); } return; } /* Esc: the browser lets the mouse go and tells nobody which key it was */ if (!own && look() && (box.id === "talk" || box.id === "card")) close(box.id); own = false; point(false); });
  document.addEventListener("mousemove", e => {
    if (!document.pointerLockElement || !look() || box.id !== "talk") return; const g = $("game").getBoundingClientRect(); if (!dot || dot.hidden) { if (Math.hypot(e.movementX, e.movementY) < 2) return; const r = box.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; point(true); }
    x = Math.max(g.left, Math.min(g.right - 4, x + e.movementX)); y = Math.max(g.top, Math.min(g.bottom - 4, y + e.movementY)); dot.style.transform = `translate(${x - g.left}px,${y - g.top}px)`; const b = under(), l = list(), i = l.indexOf(b); if (i >= 0) mark(l, i);
  });
  const under = () => { const e = document.elementFromPoint(x, y); return e && e.closest("button"); };
  addEventListener("pointerdown", e => { if (!document.pointerLockElement || !look() || box.id !== "talk") return; e.stopPropagation(); e.preventDefault(); if (dot && !dot.hidden) { const b = under(); if (b && box.contains(b) && !b.disabled) b.click(); } }, true);
  return {
    /* true: this key was for the menu */
    key(e) {
      if (!look() || box.id === "scene" || box.id === "cloudbox") return false; const k = e.key.toLowerCase(), card = box.id === "card"; if (k === "escape" && box.id === "fold") { close("fold"); return true; } if (e.repeat && !down.has(k)) return !card && !!MOVE[k];
      if (MOVE[k] && !(card && k.length === 1)) { down.add(k); if (MOVE[k][0] && sel && (sel.type === "range" || sel.tagName === "SELECT")) change(sel, MOVE[k][0]); else go(MOVE[k]); return true; }
      if (e.repeat) return false; /* V turns the page, as it changes the view outside */ if (k === "v" && stepTab(e.shiftKey ? -1 : 1)) return true; if (k === "enter" || k === "e" || k === " " && !card) { if (card && !sel) close("card"); else take(); return true; }
      if (k === "q" || k === "backspace") { close(box.id); return true; } return false;
    },
    /* controller navigation for any open menu, talk, phone, notebook, card, story page or modal */
    pad(dt, P) {
      if (!P || !P.on || !look()) { padBox = null; return false; }
      /* the press that opened this menu does not choose anything in it */ if (box !== padBox) { padBox = box; P.cut(); return true; }
      const mv = P.nav(dt);
      if (mv) {
        if (mv[0] && sel && (sel.type === "range" || sel.tagName === "SELECT")) change(sel, mv[0]);
        else go(mv);
      }
      if (Math.abs(P.ry) > .12) {
        const sc = box.id === "phone" ? box.querySelector(".pb") : box.id === "talk" ? box.querySelector(".top") : box;
        if (sc) sc.scrollTop += P.ry * 480 * dt;
      }
      if (P.down(4)) stepTab(-1);
      if (P.down(5)) stepTab(1);
      if (P.down(0)) {
        if (box.id === "card" && !sel) close("card");
        else take();
        return true;
      }
      if (P.down(1) || (P.down(9) && box.id === "sheet") || (P.down(4) && box.id === "fold") || (P.down(14) && !mv && box.id === "phone")) {
        if (box.id === "cloudbox") { const q = box.querySelector(".quiet"); if (q) q.click(); }
        else if (box.id !== "scene") close(box.id);
        return true;
      }
      return true;
    },
    grab, get had() { return had; },
    free() { if (document.pointerLockElement) { own = true; document.exitPointerLock(); } },
    step() { if (!look()) padBox = null; const w = wants(); if (w && !was && had) grab(); was = w; }
  };
}
