/* Olival: keeps the files of the game on the device. Their addresses carry a version (?v=, ?h=, ?s=), so what is kept is right and is given at once.
   For a day after it arrived a file is still compared with the server in the background: just after a publish the server may have handed out an older one. */
const KEEP = "olival-files", DAY = 864e5, ours = u => u.origin === location.origin && /^\/(olival|oliveiro)\//.test(u.pathname) && /[?&][vhs]=\w+/.test(u.search);
addEventListener("install", () => skipWaiting());
addEventListener("activate", e => e.waitUntil(clients.claim()));
async function fetched(q, mode) {
  const r = await fetch(q, mode ? { cache: mode } : undefined); if (r.ok && r.type === "basic") { const c = await caches.open(KEEP), u = new URL(q.url); await c.put(q, r.clone()); for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); } } return r;
}
addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET" || !ours(new URL(q.url))) return;
  e.respondWith((async () => {
    let old = null; try { old = await (await caches.open(KEEP)).match(q); } catch (x) { /* no room on this device */ } if (!old) return fetched(q).catch(() => fetch(q));
    if (Date.now() - Date.parse(old.headers.get("date") || 0) < DAY) e.waitUntil(new Promise(ok => setTimeout(ok, 15000)).then(() => fetched(q, "no-cache")).catch(() => {})); return old;
  })());
});
