/* Olival: the men of the village tavern, by the roll of the dice (Samuel, 31 December 2026). `village.bin` holds the parts (build/village.py); a man is a number for his figure and a number for his colours: the same two numbers always give the same man.
   roll(figure, colours) decides everything about him, dress(T, kit, man) builds him (also gives him the bones of the father, so person.js moves him). */
import { make } from "./person.js?v=5";
/* ---- the palette: the colours of Francisco and João, and the quiet blue, plum, gold and brick of the game's village ---- */
export const PALETTE = {
  shirt: ["#dacdb2", "#e6dfce", "#b9a583", "#8f9a9c", "#647f94", "#97986d", "#c79b52", "#a65a45", "#8b6170", "#7f8f86"],
  pants: ["#60553a", "#5e5347", "#47443f", "#4a5761", "#74513a", "#8d7a59", "#54593f"],
  vest: ["#60553a", "#4b443d", "#6f4d33", "#4a5b69", "#7a4038", "#6b4b58", "#7c6d50"],
  hat: ["#6f6154", "#4b443d", "#7d6a4b", "#5a5b41", "#4c5a66", "#7a4a3a"],
  beanie: ["#c9643a", "#476a8c", "#6d7b4c", "#b98a3c", "#7f4a5a", "#6f6154", "#8f3f33"],
  scarf: ["#c9643a", "#8f3f33", "#c4943f", "#476a8c", "#66804f", "#7f5a74", "#d6c7a6"],
  strap: ["#85603f", "#6f4d33", "#4f4138"], boot: ["#885a3a", "#6b4a35", "#54443a", "#94704a"],
  hair: ["#684f38", "#46352a", "#2f2824", "#7d5334", "#9a7850"], grey: ["#8b8276", "#aaa194", "#c2baac", "#6f675d"],
  skin: ["#e9b890", "#efc49f", "#dda67c", "#cf9168", "#bd8059"], iris: ["#5f4833", "#4b3727", "#6c6a48", "#5f7685"],
};
const FIRST = ["Zé", "Tó", "Chico", "Quim", "Manel", "Toino", "Berto", "Xico", "Nelo", "Zeca", "Beto", "Tino", "Armindo", "Abílio", "Horácio", "Custódio", "Albano", "Joca", "Neca", "Lelo"], LAST = ["da Adega", "Garrafão", "Tinto", "Meia Pipa", "da Pinga", "Bagaço", "Três Copos", "da Tasca", "Sem Rolha", "Vinagre", "do Tonel", "Jeropiga", "Mata-Bicho", "Aguardente", "da Ramada", "Só Mais Um", "Barrica", "Fecha a Porta", "Palhinha", "Verdasco"];
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), apart = (a, b) => { a = rgb(a); b = rgb(b); return Math.hypot((a[0] - b[0]) * .8, a[1] - b[1], (a[2] - b[2]) * .7); };
export const fresh = () => 1 + Math.floor(Math.random() * 99999);
export function roll(figure, colours) {
  let r = dice(figure * 7919); const pick = l => l[Math.floor(r() * l.length)], one = o => { let x = r(); for (const k in o) if ((x -= o[k]) < 0) return k; return Object.keys(o)[0]; }, on = p => r() < p, to = (a, b) => a + (b - a) * r(), mid = (a, b) => a + (b - a) * (r() + r()) / 2;
  const name = pick(FIRST) + " " + pick(LAST), hat = one({ cap: .34, felt: .24, beanie: .17, none: .25 }), face = one({ stubble: .3, tache: .33, beard: .15, both: .22 }), age = r(), neck = on(.36) ? "scarf" : "open", over = one({ braces: .38, vest: .36, none: .26 }), top = one({ bald: .42, messy: .33, combed: .25 });
  const m = { figure, colours, name, hat, face, neck, over, top, fringe: (hat === "beanie" || hat === "cap") && on(.45), burn: !(hat === "none" && top === "bald"), young: .75 * (1 - age) ** 1.4, sleepy: to(.1, 1), red: to(.25, 1), stubble: face === "stubble" ? to(.3, .62) : to(.05, .35),
    noseW: mid(.72, 1.55), noseL: mid(.6, 1.6), droop: mid(-.7, 1.5), wide: mid(.91, 1.09), jaw: mid(-.16, .14), cheeks: mid(-.05, .13), long: mid(.92, 1.08), ears: mid(.75, 1.4), stick: to(-.4, .9), browT: mid(.55, 1.4), browUp: to(-.25, .5), browTilt: mid(-.24, .2), tacheW: mid(.72, 1.14), tacheH: mid(.5, 1.35), beard: to(.6, 1.5), size: mid(.9, 1.03), fat: to(-1, 1.15), tall: mid(-13, 8) };
  r = dice(colours * 104729 + 13); const P = PALETTE, far = (l, not, d) => { const ok = l.filter(c => not.every(n => apart(c, n) > d)); return pick(ok.length ? ok : l); }, c = {};
  c.skin = pick(P.skin); c.shirt = far(P.shirt, [c.skin], 46); c.pants = far(P.pants, [c.shirt], 42); c.vest = far(P.vest, [c.shirt, c.pants], 34); c.hat = hat === "beanie" ? far(P.beanie, [c.shirt], 48) : far(P.hat, [c.shirt], 34); c.scarf = far(P.scarf, [c.shirt, hat === "beanie" ? c.hat : "#000000"], 62); c.strap = far(P.strap, [c.pants], 18); c.boot = pick(P.boot);
  c.hair = r() < .15 + .75 * age ? pick(P.grey) : pick(P.hair); c.iris = pick(P.iris); m.c = c; return m;
}
export async function kit(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ": " + res.status); const buf = await res.arrayBuffer(), len = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))); let at = 4 + len;
  const nv = H.pieces.reduce((s, p) => s + p[2], 0), nt = H.pieces.reduce((s, p) => s + p[3], 0), nm = H.pieces.reduce((s, p) => s + p[2] * p[4], 0), take = (A, k) => { const a = new A(buf.slice(at, at + k * A.BYTES_PER_ELEMENT)); at += k * A.BYTES_PER_ELEMENT; return a; };
  const D = { P: take(Int16Array, nv * 3), I: take(Uint16Array, nt * 3), J: take(Uint8Array, nv * 4), W: take(Uint8Array, nv * 4), slot: take(Uint8Array, nt), beard: take(Uint8Array, nt), tone: take(Uint8Array, nt * 3), A: take(Uint8Array, nt * 3), M: take(Int16Array, nm * 6) };
  let v = 0, t = 0, m = 0; const pieces = H.pieces.map(([id, name, n, k, mv, head]) => { const p = { id, name, n, k, mv, head, v, t, m }; v += n; t += k; m += n * mv * 6; return p; }); return { ...D, pieces, slots: H.slots, bones: H.bones, bytes: buf.byteLength };
}
const E = 160.2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, bell = (x, s) => Math.exp(-((x / s) ** 2));
const table = (X, Y) => x => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x < X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Y[Y.length - 1]; };
const KY = [0, 22, 50, 70, 88, 100, 112, 124, 150], THINX = table(KY, [.94, .94, .9, .89, .87, .85, .9, .97, 1]), THINZ = table(KY, [1, .96, .88, .86, .82, .77, .84, .92, 1]), FATX = table(KY, [1, 1, 1.04, 1.07, 1.12, 1.15, 1.09, 1.02, 1]), FATZ = table(KY, [1, 1, 1.04, 1.08, 1.22, 1.36, 1.2, 1.05, 1]), FATB = table(KY, [1, 1, 1.04, 1.08, 1.08, 1.08, 1.05, 1.02, 1]);
/** which parts he wears */
export function worn(m) { const w = ["face", "ear", "brow", "eye", "body", m.neck]; if (m.over !== "none") w.push(m.over); if (m.burn) w.push("burn"); if (m.face === "tache" || m.face === "both") w.push("tache"); if (m.face === "beard" || m.face === "both") w.push("beard");
  if (m.hat === "none") { w.push("wreath"); w.push(...(m.top === "bald" ? ["bald"] : ["crown", m.top])); } else w.push(m.hat, "hairlow"); if (m.fringe) w.push("fringe"); return w; }
/** the man's own shape, in the kit's centimetres. head: moves with the head bone; id: which part */
function bend(m) {
  const f = m.fat, thin = Math.max(0, -f), fat = Math.max(0, f), a = m.size;
  return (p, head, id) => { let [x, y, z] = p;
    if (head) {
      const s = x < 0 ? -1 : 1; x = Math.abs(x); y -= E;
      if (id === "ear") { x = 11 + (x - 11) * (1 + (m.ears - 1) * .8) + m.stick * smooth((x - 11.4) / 4); y = -3 + (y + 3) * m.ears; z = 1 + (z - 1) * m.ears; }
      else if (id === "brow") { const lo = 2.9 - .16 * Math.max(0, x - 5); y = lo + (y - lo) * m.browT + m.browUp + (x - 5.5) * m.browTilt; z += (m.browT - 1) * .5; }
      else if (id === "tache") { x *= m.tacheW; y = -7 + (y + 7) * m.tacheH; z += (m.tacheH - 1) * .4; }
      else if (id === "beard") { const k = smooth((-14.5 - y) / 3); y -= k * (m.beard - .8) * 3; }
      if (id === "face") { const k = smooth((z - 15.7) / 2.6) * smooth((y + 8) / .9) * smooth((1.8 - y) / 2.6) * smooth((5.6 - x) / 1.2); x *= 1 + (m.noseW - 1) * k; z += (z - 15.8) * (m.noseL - 1) * k; y -= m.droop * k * smooth((z - 17.5) / 3); }
      x *= m.wide * (1 + m.jaw * smooth((-5 - y) / 9) + m.cheeks * bell(y + 7, 4.5) * smooth((x - 3) / 5)); if (y < -1) y = -1 + (y + 1) * m.long;
      return [s * x * a, 146 + (y + E - 146) * a + m.tall, 1 + (z - 1) * a];
    }
    const ax = Math.abs(x), arm = clamp((ax - 18.5) / 4) * (y > 70), kx = 1 + (THINX(y) - 1) * thin + (FATX(y) - 1) * fat, kz = 1 + (THINZ(y) - 1) * thin + ((z > 0 ? FATZ : FATB)(y) - 1) * fat;
    return [Math.sign(x) * (Math.min(ax, 18) * kx + Math.max(ax - 18, 0)), y * (1 + m.tall / 88 * (y < 88)) + (y >= 88) * m.tall, z * (kz + (1 - kz) * arm)]; };
}
export function dress(T, K, m) {
  const w = new Set(worn(m)), list = K.pieces.filter(p => w.has(p.id)).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0), n = list.reduce((s, p) => s + p.n, 0), k = list.reduce((s, p) => s + p.k, 0), B = bend(m), c = m.c;
  const P = new Int16Array(n * 3), I = new Uint16Array(k * 3), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), C = new Uint8Array(k * 3), A = new Uint8Array(k * 3), parts = new Map();
  const skin = rgb(c.skin), hair = rgb(c.hair), red = rgb("#b9402f"), col = { skin, nose: mix(mix(skin, rgb("#dd8468"), .75), red, .36 * m.red), blush: mix(mix(skin, rgb("#dd8a66"), .42), red, .2 * m.red), bag: mix(mix(skin, rgb("#c97f55"), .75), skin, m.young), lip: mix(skin, rgb("#c4705a"), .6), hair, brow: mix(hair, rgb("#3a2d24"), .15), beard: hair, hat: rgb(c.hat), band: mix(rgb(c.hat), rgb("#2b2622"), .45), shirt: rgb(c.shirt), placket: rgb(c.shirt), strap: rgb(c.strap), scarf: rgb(c.scarf), vest: rgb(c.vest), pants: rgb(c.pants), boot: rgb(c.boot), clip: rgb("#a7a6a2"), white: mix(rgb("#f7eee2"), rgb("#e8b9a4"), .4 * m.red), iris: rgb(c.iris), black: rgb("#17120f"), lid: mix(rgb("#50301f"), skin, .12) }, slot = K.slots.map(s => col[s]), shadow = mix(hair, rgb("#5f5148"), .5);
  let v = 0, t = 0; for (const p of list) {
    for (let i = 0; i < p.n; i++) { const o = (p.v + i) * 3, q = [0, 1, 2].map(x => K.P[o + x] / 100 + (p.mv ? (K.M[p.m + i * 3 + x] * m.young + K.M[p.m + (p.n + i) * 3 + x] * m.sleepy) / 100 : 0)), g = B(q, p.head, p.id); for (let x = 0; x < 3; x++) P[(v + i) * 3 + x] = Math.round(g[x] * 100); }
    J.set(K.J.subarray(p.v * 4, (p.v + p.n) * 4), v * 4); W.set(K.W.subarray(p.v * 4, (p.v + p.n) * 4), v * 4); A.set(K.A.subarray(p.t * 3, (p.t + p.k) * 3), t * 3);
    for (let i = 0; i < p.k; i++) { const o = p.t + i; let b = slot[K.slot[o]]; if (K.beard[o] && m.stubble) b = mix(b, shadow, m.stubble * .8); for (let x = 0; x < 3; x++) { I[(t + i) * 3 + x] = K.I[o * 3 + x] + v; C[(t + i) * 3 + x] = clamp(Math.round(b[x] * K.tone[o * 3 + x] / 128), 0, 255); } }
    parts.set(p.name, (parts.get(p.name) || 0) + p.k); v += p.n; t += p.k;
  }
  const bones = K.bones.map(([id, up, x, y, z]) => { const g = B([x, y, z], id === "head", ""); return [id, up, ...g]; }); return make(T, { P, I, J, W, C, A, parts: [...parts], bones, bytes: K.bytes });
}
/** in a few words */
export const about = m => { const l = [{ cap: "flat cap", felt: "felt hat", beanie: "beanie", none: { bald: "bald on top", messy: "uncombed hair", combed: "combed hair" }[m.top] }[m.hat], { stubble: "stubble", tache: "moustache", beard: "beard", both: "beard and moustache" }[m.face], { braces: "braces", vest: "waistcoat", none: "" }[m.over], m.neck === "scarf" ? "neckerchief" : ""].filter(Boolean).join(", "); return l[0].toUpperCase() + l.slice(1); };
