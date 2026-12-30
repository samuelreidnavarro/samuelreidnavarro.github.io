/* Olival: menus with the keyboard or controller, and the mouse that belongs to the camera.
   In first and third person the mouse stays captured while you talk to somebody or stand at your bed: arrows, W A S D or a controller choose,
   E/Enter/A takes it, Q/B goes back, and moving the mouse shows a pointer of our own. The notebook and the phone let the mouse go and take it back when they close. */
const MOVE = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
export function menus({ $, view, wants, close }) {
  let box = null, at = 0, since = 0, sel = null, own = false, padBox = null, had = false, was = true, tried = 0, x = 0, y = 0, dot = null; const down = new Set();
  const seen = e => e.offsetWidth > 0 && getComputedStyle(e).visibility !== "hidden";
  /* the pages of the notebook and the phone have buttons of their own (LB and RB, V), so the choice stays in the page itself */ const isTab = e => box.id === "phone" && !!e.closest("nav") || box.id === "sheet" && !!e.closest("header .seg");
  const list = () => { const l = [...box.querySelectorAll("button, input, select, a[href]")].filter(e => !e.disabled && !e.classList.contains("x") && seen(e)), k = l.filter(e => !isTab(e)); return k.length ? k : l; };
  const mark = (l, i) => { at = Math.max(0, Math.min(l.length - 1, i)); if (sel !== l[at]) { if (sel) sel.classList.remove("sel"); sel = l[at] || null; if (sel) sel.classList.add("sel"); } };
  /* the menu that is open now. What is drawn again keeps its place in the list */
  function look() {
    const b = ["cloudbox", "scene", "talk", "phone", "sheet", "fold", "card"].map($).find(e => e && !e.hidden) || null;
    if (b !== box) { if (sel) sel.classList.remove("sel"); sel = null; box = b; since = performance.now(); down.clear(); point(false); if (b) { const l = list(), on = l.findIndex(e => e.classList.contains("on")); mark(l, (b.id === "talk" || b.id === "fold") && on > 0 ? on : Math.max(0, l.indexOf(b.querySelector(".top button")))); } }
    else if (b && (!sel || !sel.isConnected)) { /* you have just paid: the next press says goodbye, it never buys a second one by accident */ if (b.id === "talk" && b.classList.contains("paid")) { b.classList.remove("paid"); const l = list(), i = l.findIndex(e => e.classList.contains("leave")); if (i >= 0) return mark(l, i), b; } /* the same button again, even if it is too dear now: a second press must never buy something else */ const k = sel && (sel.dataset.a || sel.dataset.p), top = sel && k && /^buy:/.test(k) && sel.closest(".top"), e = top ? b.querySelector(".top button") : k && [...b.querySelectorAll("button")].find(n => (n.dataset.a || n.dataset.p) === k && !n.closest(".top")), l = list(), hot = b.id === "talk" && sel ? l.findIndex(n => n.classList.contains("came")) : -1, i = hot >= 0 && !l.some(n => n.textContent === sel.textContent) ? hot : e ? l.indexOf(e) : -1; /* a new page of the talk starts at what you came for */ if (e && i < 0) { sel = e; e.classList.add("sel"); } else mark(l, i >= 0 ? i : at); }
    return b;
  }
  /* left and right stay in the row; up and down go to the next row, to what lies nearest to the column you came from */
  const paper = () => box.id === "phone" ? box.querySelector(".pb") : box.id === "talk" ? box.querySelector(".top") : box;
  let col = null; function go([dx, dy]) {
    const l = list(); if (!sel || !l.includes(sel)) return mark(l, at); const box_ = e => { const q = e.getBoundingClientRect(); return { t: q.top, b: q.bottom, l: q.left, r: q.right, x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, r = box_(sel); let best = -1, bd = 1e9;
    if (dx) { col = null; l.forEach((e, i) => { const q = box_(e), along = (q.x - r.x) * dx, over = Math.min(q.b, r.b) - Math.max(q.t, r.t); if (e === sel || along < 4 || over < Math.min(q.b - q.t, r.b - r.t) * .35) return; if (along < bd) { bd = along; best = i; } }); }
    else {
      const c = col && col.e === sel ? col.x : r.x, l2 = l.map((e, i) => ({ i, q: box_(e) })).map(o => ({ ...o, gap: dy > 0 ? o.q.t - r.b : r.t - o.q.b, along: (o.q.y - r.y) * dy })).filter(o => l[o.i] !== sel && o.along > 4 && o.gap > -Math.min(o.q.b - o.q.t, r.b - r.t) * .35); const near = Math.min(...l2.map(o => o.gap));
      for (const o of l2) if (o.gap < near + 14) { const d = c < o.q.l ? o.q.l - c : c > o.q.r ? c - o.q.r : 0, m = d * 10 + Math.abs(o.q.x - c); if (m < bd) { bd = m; best = o.i; } } 
      /* a long way to the next button: the page scrolls first, so that you can read what lies between */
      const sc = paper(); if (sc && sc.contains(sel) && (best < 0 || sc.contains(l[best]))) { const v = sc.getBoundingClientRect(), q = best >= 0 && box_(l[best]), out = !q || (dy > 0 ? q.b > v.bottom : q.t < v.top), y = sc.scrollTop; if (out && (!q || near > v.height * .35)) { sc.scrollTop += dy * v.height * .45; if (Math.abs(sc.scrollTop - y) > 2) return; } }
      if (best >= 0) col = { e: l[best], x: c };
    }
    if (best >= 0) { mark(l, best); sel.scrollIntoView({ block: "nearest" }); }
  }
  function change(e, d) { if (e.tagName === "SELECT") { const i = e.selectedIndex + d; if (i < 0 || i >= e.options.length) return; e.selectedIndex = i; } else if (d > 0) e.stepUp(); else e.stepDown(); for (const n of ["input", "change"]) e.dispatchEvent(new Event(n, { bubbles: true })); }
  function take() { if (performance.now() - since < 250) return; if (sel && (sel.tagName === "BUTTON" || sel.tagName === "A" || sel.type === "checkbox")) sel.click(); }
  function stepTab(d) {
    if (!box) return false;
    const tabs = box.id === "sheet" ? [...box.querySelectorAll("header .seg button")] : box.id === "phone" ? [...box.querySelectorAll("nav button")] : [];
    if (tabs.length < 2) return false;
    const i = tabs.findIndex(b => b.classList.contains("on"));
    const next = tabs[((i < 0 ? 0 : i) + d + tabs.length) % tabs.length];
    if (next) { next.click(); const sc = box.querySelector(".pb") || box; sc.scrollTop = 0; mark(list(), 0); return true; }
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
        const sc = paper();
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
