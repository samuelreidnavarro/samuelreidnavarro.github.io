/* Every page: one small "S" square in the top left corner instead of a row of tabs. A click on it goes Home.
   It also opens a list of all the pages that drops straight down below it:
   - mouse: resting on the S opens the list; it closes shortly after the mouse leaves S and list;
   - touch: a tap on the S opens the list (its first line is Home); a tap on a line goes there, a tap anywhere else closes it;
   - keyboard: the S is a link (Enter goes Home); Arrow down opens the list and walks through it, Escape closes it. */
(function () {
  var nav = document.querySelector(".sitenav");
  if (!nav) return;
  var icon = nav.querySelector(".site-icon"), list = nav.querySelector(".site-menu");
  var open = false, closeTimer = 0, lastType = "mouse";
  function set(o) {
    clearTimeout(closeTimer);
    if (o === open) return;
    open = o;
    nav.classList.toggle("open", o);
    icon.setAttribute("aria-expanded", o ? "true" : "false");
  }
  icon.setAttribute("aria-haspopup", "true");
  icon.setAttribute("aria-expanded", "false");
  nav.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") set(true); });
  nav.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") closeTimer = setTimeout(function () { set(false); }, 350); });
  icon.addEventListener("pointerdown", function (e) { lastType = e.pointerType; });
  icon.addEventListener("click", function (e) { if (lastType !== "mouse" && !open) { e.preventDefault(); set(true); } });
  document.addEventListener("pointerdown", function (e) { if (open && !nav.contains(e.target)) set(false); }, true);
  list.addEventListener("click", function () { set(false); });
  nav.addEventListener("keydown", function (e) {
    var a = list.querySelectorAll("a"), i = [].indexOf.call(a, document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); set(true); (a[i + 1] || a[0]).focus(); }
    else if (e.key === "ArrowUp" && open) { e.preventDefault(); (i > 0 ? a[i - 1] : icon).focus(); }
    else if (e.key === "Escape" && open) { set(false); icon.focus(); }
  });
  nav.addEventListener("focusout", function () { setTimeout(function () { if (!nav.contains(document.activeElement)) set(false); }, 0); });
  /* an app in a frame on this site (Timelines, Mensurator): a tap or click in it closes the list */
  [].forEach.call(document.querySelectorAll("main iframe"), function (f) {
    function hook() { try { var d = f.contentDocument; if (d && !d.__siteNav) { d.__siteNav = true; d.addEventListener("pointerdown", function () { set(false); }, true); } } catch (err) {} }
    f.addEventListener("load", hook); hook();
  });
})();
