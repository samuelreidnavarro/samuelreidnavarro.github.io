/* Olival: farms online. A Cloudflare Worker with one D1 database (binding DB). No secrets in here.
   Every request is a POST with JSON in the body and gets JSON back. Whoever knows a code may read and write that farm.
     /new   {save, tag, ver, dev}        puts a farm online                     → {code, tag}
     /open  {code, dev}                  fetches it, this device plays it now   → {save, tag, ver, at}
     /save  {code, dev, save, tag, ver}  only from the device that plays it     → {tag}, or 409 when another device took over
     /look  {code}                       who plays it, without taking over      → {dev, tag, at, now}
   `tag` names one saved state, `dev` one open page. */
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ", BIG = 600000, COPY = 20 * 60000, COPIES = 12, NEW = 40;
const SITES = /^(https:\/\/samuelreidnavarro\.github\.io|http:\/\/localhost(:\d+)?)$/;

const fail = (status, error) => Object.assign(new Error(error), { status });
const word = (x, n = 40) => { if (typeof x !== "string" || !x || x.length > n) throw fail(400, "bad request"); return x; };
const code = x => { const c = String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 8) throw fail(404, "no such code"); return c; };
function farm(x) { let o; try { o = JSON.parse(word(x, BIG)); } catch (e) { throw fail(400, "not a farm"); } if (!o || o.v !== 2 || !Number.isFinite(o.money) || !o.trees || !Array.isArray(o.workers)) throw fail(400, "not a farm"); return x; }
function fresh() { let c = ""; while (c.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && c.length < 8) c += ABC[b % 31]; return c; }
async function hash(t) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].slice(0, 12).map(b => b.toString(16).padStart(2, "0")).join(""); }

const DO = {
  async "/new"(q, db, now, req) {
    const save = farm(q.save), tag = word(q.tag), dev = word(q.dev), ver = +q.ver || 0, day = Math.floor(now / 864e5), who = await hash(day + "|" + (req.headers.get("CF-Connecting-IP") || ""));
    const n = await db.prepare("INSERT INTO visits (who, day, n) VALUES (?1, ?2, 1) ON CONFLICT (who) DO UPDATE SET n = n + 1 RETURNING n").bind(who, day).first("n"); if (n > NEW) throw fail(429, "too many new codes today");
    if (n === 1) await db.prepare("DELETE FROM visits WHERE day < ?1").bind(day).run();
    const c = fresh(); await db.prepare("INSERT INTO farms (code, save, tag, ver, dev, at, copied, made) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, ?6)").bind(c, save, tag, ver, dev, now).run(); return { code: c, tag };
  },
  async "/open"(q, db) { const r = await db.prepare("UPDATE farms SET dev = ?2 WHERE code = ?1 RETURNING save, tag, ver, at").bind(code(q.code), word(q.dev)).first(); if (!r) throw fail(404, "no such code"); return r; },
  async "/look"(q, db, now) { const r = await db.prepare("SELECT dev, tag, at FROM farms WHERE code = ?1").bind(code(q.code)).first(); if (!r) throw fail(404, "no such code"); return { ...r, now }; },
  async "/save"(q, db, now) {
    const c = code(q.code), dev = word(q.dev), tag = word(q.tag), save = farm(q.save), old = q.copy ? now + 1 : now - COPY;
    /* every 20 minutes of play, and always when somebody chose one of two farms, the state before stays as a copy */
    const r = await db.batch([
      db.prepare("INSERT INTO copies (code, save, at) SELECT code, save, at FROM farms WHERE code = ?1 AND dev = ?2 AND copied < ?3").bind(c, dev, old),
      db.prepare("UPDATE farms SET save = ?3, tag = ?4, ver = ?5, at = ?6, copied = CASE WHEN copied < ?7 THEN ?6 ELSE copied END WHERE code = ?1 AND dev = ?2").bind(c, dev, save, tag, +q.ver || 0, now, old)
    ]);
    if (r[0].meta.changes) await db.prepare("DELETE FROM copies WHERE code = ?1 AND id NOT IN (SELECT id FROM copies WHERE code = ?1 ORDER BY id DESC LIMIT ?2)").bind(c, COPIES).run();
    if (!r[1].meta.changes) { if (!await db.prepare("SELECT 1 FROM farms WHERE code = ?1").bind(c).first()) throw fail(404, "no such code"); throw fail(409, "another device plays this farm"); }
    return { tag };
  }
};

export default {
  async fetch(req, env) {
    const site = req.headers.get("Origin") || "", head = { "Content-Type": "application/json", "Cache-Control": "no-store", Vary: "Origin" }; if (SITES.test(site)) head["Access-Control-Allow-Origin"] = site;
    const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: head }), path = new URL(req.url).pathname;
    if (req.method === "GET" && path === "/") return say({ olival: "farms online" });
    if (req.method !== "POST" || !Object.hasOwn(DO, path)) return say({ error: "not found" }, 404);
    try { const t = await req.text(); if (t.length > BIG * 1.3) throw fail(413, "too big"); let q; try { q = JSON.parse(t); } catch (e) { throw fail(400, "bad request"); } if (!q || typeof q !== "object") throw fail(400, "bad request"); return say(await DO[path](q, env.DB, Date.now(), req)); }
    catch (e) { if (!e.status) console.error(e); return say({ error: e.status ? e.message : "out of order" }, e.status || 500); }
  }
};
