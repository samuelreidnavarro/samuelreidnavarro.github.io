/* ChoirBook and its sister apps now live at choirbook.org.
   Visitors who have scores or settings saved here are offered a one-click move (the new tab receives them by postMessage;
   nothing already saved at choirbook.org is overwritten). Everyone else goes straight on. */
(function () {
  var NEW = "https://choirbook.org", to = (window.MOVED_TO || "/") + location.search + location.hash;
  var RE = /^(choirbook|cfirmus|canonmaker|catmelodia|catcontra|scriptorium|organ|cantus-firmus)[:]/;
  var items = {}, n = 0;
  try {
    if (localStorage.getItem("scriptorium:movedToChoirbookOrg")) { location.replace(NEW + to); return; }
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (RE.test(k)) { items[k] = localStorage.getItem(k); n++; } }
  } catch (e) {}
  if (!n) { location.replace(NEW + to); return; }
  document.addEventListener("DOMContentLoaded", function () {
    var box = document.getElementById("moved"), btn = document.getElementById("movedBtn");
    box.hidden = false;
    btn.addEventListener("click", function () {
      var w = window.open(NEW + "/import.html", "_blank");
      if (!w) { location.href = NEW + to; return; }
      window.addEventListener("message", function (e) {
        if (e.origin !== NEW || e.source !== w || !e.data) return;
        if (e.data.scriptoriumReady) w.postMessage({ scriptoriumMove: { items: items, to: to } }, NEW);
        if (typeof e.data.scriptoriumMoved === "number") {
          try { localStorage.setItem("scriptorium:movedToChoirbookOrg", new Date().toISOString()); } catch (err) {}
          btn.hidden = true; document.getElementById("movedDone").hidden = false;
        }
      });
    });
  });
})();
