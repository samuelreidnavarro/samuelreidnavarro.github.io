/* Soft music in the background: a piece, a long stretch of only the valley, then the other piece. tunes.js makes it section by section in a worker, so nothing is downloaded and the game does not stop. */
import { PIECES, RATE } from "./tunes.js?v=296";
const LOUD = .27, SCENE = .42, ORDER = ["guitar", "voices"];
export function music(snd, wanted) {
  let worker = null, desk = null, gain = null, piece = 0, i = 0, at = 0, quiet = 5, last = 0, ready = null, asked = false, now = null, play = [], on = false, mood = "", scene = null; const kept = {};
  const wake = () => { if (!worker) { worker = new Worker(new URL("./tunes.js?v=296", import.meta.url), { type: "module" }); worker.onmessage = e => { const d = e.data; if (d.name !== "guitar" && d.name !== "voices") { kept[d.name] = d; if (mood === d.name) act(); return; } asked = false; if (d.name === ORDER[piece] && d.i === i) ready = d; }; worker.onerror = () => { clearInterval(clock); }; } return worker; };
  const ask = () => { if (asked || ready) return; asked = true; try { wake().postMessage({ name: ORDER[piece], i }); } catch (e) { clearInterval(clock); /* no workers, no music */ } };
  const sound = (s, t, from) => { const b = desk.ac.createBufferSource(); b.buffer = s.buf; b.connect(gain); b.start(t, from); play.push(b); b.onended = () => { play = play.filter(x => x !== b); }; now = { ...s, at: t - from }; };
  const hush = fast => { if (gain) { const g = gain, old = play; try { g.gain.setTargetAtTime(0, desk.ac.currentTime, fast ? .008 : .25); setTimeout(() => { for (const b of old) try { b.stop(); } catch (e) { /* over already */ } g.disconnect(); }, 1500); } catch (e) { /* gone */ } } gain = null; play = []; now = null; ready = null; i = 0; };
  /* the story: "warm", "dread" and "mourn" play once, "none" is silence at once, "" gives the music of the valley back */
  const act = (from = 0) => { const d = snd.desk && snd.desk(), s = kept[mood]; if (!s || !d || !wanted()) return; const b = d.ac.createBuffer(2, s.L.length, RATE), n = d.ac.createBufferSource(), g = d.ac.createGain(); b.copyToChannel(s.L, 0); b.copyToChannel(s.R, 1); n.buffer = b; g.gain.value = SCENE; n.connect(g); g.connect(d.out); if (from < b.duration) n.start(0, from); scene = { n, g, ac: d.ac, t0: d.ac.currentTime - from }; };
  const drop = fast => { if (!scene) return; const { n, g, ac } = scene; scene = null; try { g.gain.setTargetAtTime(0, ac.currentTime, fast ? .008 : .5); n.stop(ac.currentTime + (fast ? .1 : 3)); } catch (e) { /* gone */ } };
  snd.mood = k => { k = k || ""; if (k === mood) return; drop(k === "none"); if (on) { on = false; hush(k === "none"); } mood = k; at = 0; quiet = 12; if (!k) { for (const q in kept) delete kept[q]; return; } if (k === "none") return; try { for (const q of k === "warm" ? ["warm", "dread", "mourn"] : [k]) if (!kept[q]) wake().postMessage({ name: q, i: 0 }); } catch (e) { return; } act(); };
  const tick = () => {
    const d = snd.desk && snd.desk(); if (!wanted()) drop(); if (mood) { const d = snd.desk && snd.desk(); if (scene && d && d.ac !== scene.ac) act(scene.ac.currentTime - scene.t0); return; } if (!wanted()) { if (on) { on = false; hush(); quiet = 1; at = 0; } return; } if (!d || d.ac.state !== "running") return;
    const t = d.ac.currentTime;
    if (!desk || desk.n !== d.n || !gain) {
      /* the first time, or the sound system was made anew: go on where the music was */
      const gone = desk && desk.n !== d.n ? last : t; desk = d; gain = d.ac.createGain(); gain.gain.value = LOUD; gain.connect(d.out); play = [];
      if (now && gone < now.at + now.len) { const from = Math.max(0, gone - now.at); at = t + .2 + now.len - from; sound(now, t + .2, from); } else at = t + (on ? Math.max(.2, at - gone) : quiet); on = true;
    }
    last = t; ask(); if (!ready || at - t > 1.5) return;
    const b = d.ac.createBuffer(2, ready.L.length, RATE); b.copyToChannel(ready.L, 0); b.copyToChannel(ready.R, 1); const t0 = Math.max(at, t + .05); sound({ buf: b, len: ready.len }, t0, 0); at = t0 + ready.len; ready = null;
    if (++i >= PIECES[ORDER[piece]].n) { i = 0; piece = (piece + 1) % ORDER.length; at += 45 + Math.random() * 45; }
  };
  const clock = setInterval(tick, 400); return { tick, state: () => ({ piece: ORDER[piece], i, at, last, playing: play.length, on, mood, scene: !!scene }) };
}
