/* The music of Olival: two pieces of its own, written for the game and played by the computer. No recordings, no borrowed tunes.
   GUITAR: a slow three-beat song for a Portuguese guitar (pairs of steel strings) and a classical guitar.
   VOICES: women from the hill, after the way they sing in the Minho: one begins the "baixo", the "meio" joins a third above, the "guincho" a fifth,
   and in the last phrase the "sobreguincho" an octave above. Runs in a worker (music.js) and in Node. */
export const RATE = 32000;
const NAME = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, num = n => NAME[n[0]] + (n[1] === "#" ? 1 : n[1] === "b" ? -1 : 0) + 12 * (+n.slice(-1) + 1), hz = m => 440 * Math.pow(2, (m - 69) / 12);
/* chance that is the same every time, so that a piece always sounds the way it was checked */
function dice(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---- the guitars ---- */
/* a plucked string: noise goes round a line as long as the wave and loses its edge. steel: brighter and longer; at: where it is plucked */
function string(out, from, m, v, len, o, R) {
  const f = hz(m) * Math.pow(2, (o.cent || 0) / 1200), P = RATE / f, S = Math.min(.5, o.dull * Math.pow(2, (57 - m) / (o.even || 14))), N = Math.floor(P - S - .1), fr = P - S - N, C = (1 - fr) / (1 + fr), line = new Float32Array(N), ex = new Float32Array(N), t60 = o.ring * Math.pow(2, (57 - m) / 36), rho = Math.pow(.001, 1 / (f * t60));
  let lp = 0, mean = 0; const soft = Math.min(.95, o.soft + v * .18); for (let i = 0; i < N; i++) { lp += (R() * 2 - 1 - lp) * soft; ex[i] = lp; mean += lp / N; }
  const b = Math.max(1, Math.round(N * o.at)); let top = .001; for (let i = 0; i < N; i++) { line[i] = ex[i] - mean - .9 * (ex[(i - b + N) % N] - mean); top = Math.max(top, Math.abs(line[i])); }
  const n = Math.floor(len * RATE), gone = Math.floor(.07 * RATE), g = v / top; let last = 0, ax = 0, ay = 0, p = 0;
  for (let i = 0; i < n + gone && from + i < out.length; i++) { const x = line[p], y0 = rho * ((1 - S) * x + S * last), y = C * y0 + ax - C * ay; last = x; ax = y0; ay = y; line[p] = y; if (++p === N) p = 0; out[from + i] += x * g * Math.min(1, i / 24) * (i > n ? 1 - (i - n) / gone : 1); }
}
const STEEL = { ring: 4.2, dull: .22, soft: .5, at: .19 }, NYLON = { ring: 3.2, even: 24, dull: .36, soft: .2, at: .3 };
/* the wooden box: a few places where it hums along */
function box(d, list, dry) { const n = d.length, o = new Float32Array(n); for (const [f, q, v] of list) { const w = 2 * Math.PI * f / RATE, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const y = b0 * (d[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = d[i]; y2 = y1; y1 = y; o[i] += y * v; } } for (let i = 0; i < n; i++) d[i] = d[i] * dry + o[i]; }

/* the song: a bar is [chord, tune]; the tune is note and length in half beats */
const A1 = [["Am", "E5 3 D5 1 C5 2"], ["Dm", "F5 3 E5 1 D5 2"], ["G7", "D5 3 C5 1 B4 2"], ["C", "C5 4 C5 1 D5 1"], ["F", "A5 3 G5 1 F5 2"], ["Dm", "F5 2 E5 2 D5 2"], ["E7", "C5 2 B4 2 G#4 2"], ["Am", "A4 6"]],
  A2 = [...A1.slice(0, 4), ["F", "A5 2 G5 1 F5 1 E5 2"], ["Dm", "D5 3 E5 1 F5 2"], ["E7", "E5 2 D5 1 C5 1 B4 2"], ["Am", "A4 6"]],
  B1 = [["A", "E5 2 C#5 1 D5 1 E5 2"], ["A", "A5 4 E5 2"], ["E7", "B4 2 C#5 1 D5 1 F#5 2"], ["E7", "E5 4 D5 2"], ["E7", "D5 2 B4 1 C#5 1 D5 2"], ["E7", "G#5 4 F#5 2"], ["A", "E5 3 D5 1 C#5 2"], ["A7", "C#5 3 D5 1 E5 2"]],
  B2 = [["D", "F#5 3 G#5 1 A5 2"], ["D", "B5 2 A5 2 F#5 2"], ["A", "A5 2 E5 1 F#5 1 E5 2"], ["A", "C#5 4 C#5 2"], ["E7", "D5 3 E5 1 F#5 2"], ["E7", "E5 2 D5 2 B4 2"], ["A", "A4 6"], ["E7", "- 6"]],
  IN = [["Am", "- 6"], ["Dm", "- 6"], ["E7", "- 6"], ["Am", "- 4 C5 1 D5 1"]], END = [["Dm", "F5 3 E5 1 D5 2"], ["E7", "C5 2 B4 2 G#4 2"], ["Am", "A4 6"], ["Am!", "- 6"]];
/* bass, bass of a second bar, and the three upper strings */
const CHORD = { Am: ["A2", "E3", "A3 C4 E4"], Dm: ["D3", "A2", "A3 D4 F4"], G7: ["G2", "D3", "G3 B3 F4"], C: ["C3", "G2", "G3 C4 E4"], F: ["F2", "C3", "A3 C4 F4"], E7: ["E2", "B2", "G#3 D4 E4"], A: ["A2", "E3", "A3 C#4 E4"], A7: ["A2", "E3", "G3 C#4 E4"], D: ["D3", "A2", "A3 D4 F#4"] };
const SONG = [{ bars: IN }, { bars: A1 }, { bars: A2, two: 1 }, { bars: B1, two: 1 }, { bars: B2, two: 1 }, { bars: A1, low: 1 }, { bars: A2, two: 1 }, { bars: END, two: 1, slow: 1 }], BEAT = .7;
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
/* the second voice: a third below in the key, or the next note of the chord when a long note would rub */
function under(m, name, long, key) {
  const pcs = CHORD[name].join(" ").split(" ").map(n => num(n) % 12), inKey = k => { const q = (k - 69 + 120) % 12; return name === "E7" && key === MINOR && q > 9 ? q === 11 : key.includes(q); };
  let k = m - 3; if (!inKey(k)) k--; if (!inKey(k)) k = m - 3; if (long && !pcs.includes(k % 12)) for (k = m - 3; !pcs.includes(k % 12);) k--; return k;
}
function guitar(i, R) {
  const s = SONG[i], n = s.bars.length, at = [0]; for (let b = 0; b < n * 6; b++) { const slow = s.slow ? 1 + .5 * Math.pow(b / (n * 6), 2) : 1, end = b % 48 >= 45 ? 1.07 : 1; at.push(at[b] + BEAT / 2 * slow * end * (b % 6 < 3 ? 1.012 : .988)); }
  const len = at[n * 6], N = Math.ceil((len + 5) * RATE), lead = new Float32Array(N), back = new Float32Array(N), key = s.bars === B1 || s.bars === B2 ? MAJOR : MINOR;
  s.bars.forEach(([c, tune], b) => {
    const stop = c.endsWith("!"), ch = CHORD[c.replace("!", "")], up = ch[2].split(" ").map(num), t = k => at[Math.min(n * 6, b * 6 + k)], pos = x => Math.floor((x + .02 + R() * .012) * RATE), swell = .85 + .15 * Math.sin(Math.PI * ((b % 8) + .5) / 8);
    if (stop) { [ch[0], "E3"].map(num).concat(up).forEach((m, k) => string(back, pos(t(0) + k * .07), m, .36, 4, NYLON, R)); }
    else { string(back, pos(t(0)), num(b % 2 && s.bars[b - 1][0] === c ? ch[1] : ch[0]), .56 * swell, t(6) - t(0) + .1, NYLON, R);
      [0, 1, 2, 1, 0].forEach((k, j) => { if (s.bars === IN || (b + j) % 4 !== 3) string(back, pos(t(j + 1)), up[k], (j % 2 ? .27 : .2) * swell * (.9 + R() * .2), t(6) - t(j + 1) + .12, NYLON, R); }); }
    const w = tune.split(" "); let k = 0; for (let q = 0; q < w.length; q += 2) { const L = +w[q + 1]; if (w[q] !== "-") {
      const m = num(w[q]) - (s.low ? 12 : 0), v = (k === 0 ? .46 : .38) * swell * (.92 + R() * .16), d = t(k + L) - t(k) + (L > 3 ? .5 : .05), x = pos(t(k) + (k === 0 ? .012 : 0));
      const pair = (m, v, x, d) => { string(lead, x, m, v, d, { ...STEEL, cent: 1.6 }, R); string(lead, x + 90 + Math.floor(R() * 120), m + (m < 57 ? 12 : 0), v * .7, d, { ...STEEL, cent: -1.9 }, R); };
      /* a quick turn from above on some long first notes */ const turn = k === 0 && L === 3 && b % 4 === 1 && !s.slow; if (turn) { const h = key.map(z => z + 69).flatMap(z => [z - 24, z - 12, z, z + 12]).filter(z => z > m).sort((a, b) => a - b)[0]; pair(m, v * .8, x, .08); pair(h, v * .55, x + .08 * RATE | 0, .07); pair(m, v * .85, x + .16 * RATE | 0, d - .16); } else pair(m, v, x, d);
      if (s.two && !turn) pair(under(m, c, L > 1, key), v * .6, x + 160, d); } k += L; }
  });
  box(lead, [[290, 3, .5], [560, 4, .5], [1150, 3, .45], [2500, 2, .3]], .62); box(back, [[105, 4, .9], [205, 5, .7], [420, 3, .35]], .8);
  return { len, parts: [[lead, .32, .5], [back, -.28, .62]], room: [.24, 1.5] };
}

/* ---- the voices ---- */
/* a mouth: three hollow places and the singer's own ring, frequency and strength */
const VOWEL = { a: [[820, 1], [1250, .55], [2850, .2], [3700, .09]], o: [[500, 1], [880, .5], [2700, .1], [3600, .05]], e: [[520, 1], [1950, .32], [2700, .22], [3650, .1]], i: [[350, 1], [2250, .22], [2950, .2], [3750, .09]], u: [[370, 1], [760, .35], [2600, .06], [3500, .03]] };
/* small mouths ring louder on high notes */
const EVEN = { a: 1, o: .88, e: .84, i: .66, u: .66 };
/* the phrases: step of the scale (1 is the home note), beats, mouth. "who": one voice, or everybody; top: the octave joins */
const VERSE = [
  { who: 1, n: "1 1 a,1 1 i,2 1 o,3 1.5 i,4 .5 e,3 1 a,2 1 a,3 3 a" }, { n: "4 1 a,4 1 e,3 1 o,2 1.5 a,3 .5 e,2 1 i,1 1 a,2 4 a" },
  { n: "2 1 o,3 1 i,4 1 a,5 2 a,4 1 e,3 1 a,2 .5 o,3 .5 o,4 3.5 a" }, { top: 1, n: "4 1 a,3 1 i,4 1 a,3 1.5 a,2 .5 e,2 1 o,0 1.5 i,1 5.5 a" },
  { who: 1, n: "5 1.5 a,4 .5 i,5 1 o,4 1 a,3 1 e,2 1 a,1 1 o,2 3 a" }, { n: "3 1 a,3 1 i,4 1 o,3 1.5 a,2 .5 e,1 1 a,0 1 o,2 4 a" },
  { n: "2 1 a,3 1 e,4 1 o,5 1.5 a,4 .5 i,5 1 a,4 1 e,3 1 o,4 3.5 a" }, { top: 1, end: 1, n: "4 1 a,3 1 e,4 1 a,3 1.5 o,2 .5 e,2 1 a,0 2 i,1 7 a" }], PACE = .98, HOME = 62;
const step = k => HOME + MAJOR[((k - 1) % 7 + 7) % 7] + 12 * Math.floor((k - 1) / 7);
/* how far above the "baixo" each part sings. Below the home note it takes the chord that leads home, so no false fifth */
const PART = { baixo: () => 0, meio: () => 2, guincho: k => k === 0 ? 5 : 4, sobre: () => 7, fundo: () => -7 };
function singer(out, notes, part, me, R) {
  const N = out.length, dt = 1 / RATE, F = [0, 1, 2, 3].map(() => ({ f: 600, v: 0, y1: 0, y2: 0, a: 0, b: 0, g: 0 })), vib = 4.7 + R() * .7, deep = .0035 + R() * .003, off = (R() - .5) * .006, late = R() * .045, size = 1 + (R() - .5) * .07, air = .018 + R() * .012;
  let ph = R(), f = 0, tilt = 0, t2 = 0, amp = 0, drift = 0, want = 0, j = 0, hush = 0; const list = notes.map(n => ({ ...n, a: n.a + late * (n.first ? 1 : .6), f: hz(step(n.k + PART[part](n.k))) })), end = list[list.length - 1], stop = end.a + end.d;
  for (let i = Math.max(0, Math.floor((list[0].a - .02) * RATE)); i < N; i++) {
    const t = i * dt; if (t > stop + .5) break; while (j + 1 < list.length && t >= list[j + 1].a) j++; const n = list[j], u = t - n.a, left = stop - t;
    if (i % 32 === 0) {
      if (i % 3200 === 0) want = (R() - .5) * .007; drift += (want - drift) * .012;
      /* the voice slides into the note, a little from below; at the very end it lets go and falls */
      const to = n.f * (1 + off + drift) * (n.first && u < .16 ? 1 - .03 * (1 - Math.max(0, u) / .16) : 1) * (left < .12 ? 1 - .05 * (1 - Math.max(-.4, left) / .12) : 1); f = f ? f + (to - f) * .045 : to;
      const mouth = VOWEL[n.v], shut = u < .05 && u > -.03 ? .45 : 1; for (let q = 0; q < 4; q++) { const z = F[q]; z.f += (mouth[q][0] * size * (shut < 1 && q ? .85 : 1) * (q === 0 ? Math.max(1, f * 1.2 / mouth[0][0]) : 1) - z.f) * .03; z.v += (mouth[q][1] * (shut < 1 && q ? .4 : 1) - z.v) * .035; const w = 2 * Math.PI * z.f / RATE, r = Math.exp(-Math.PI * [Math.max(90, f * .3), 120, 170, 230][q] / RATE); z.a = 2 * r * Math.cos(w); z.b = -r * r; z.g = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r); }
      const long = n.d > 2.5 ? .8 + .3 * Math.min(1, u / (n.d * .7)) : .92; hush = EVEN[n.v] * (left < 0 ? 0 : left < .22 ? left / .22 : 1) * shut * long * (n.first ? Math.min(1, Math.max(0, u) / .12) : 1); }
    amp += (hush - amp) * .0016; const g = f * (1 + deep * Math.min(1, Math.max(0, u - .35) / .5) * Math.sin(6.2832 * vib * t + off * 900)) * dt; ph += g; if (ph >= 1) ph -= 1;
    let s = 2 * ph - 1; if (ph < g) { const x = ph / g; s -= x + x - x * x - 1; } else if (ph > 1 - g) { const x = (ph - 1) / g; s -= x * x + x + x + 1; }
    tilt += (s - tilt) * .24; t2 += (tilt - t2) * .5; const src = t2 + (R() * 2 - 1) * air; let o = 0; for (let q = 0; q < 4; q++) { const z = F[q], y = src * z.g + z.a * z.y1 + z.b * z.y2; z.y2 = z.y1; z.y1 = y; o += y * z.v; } out[i] += o * amp * me;
  }
}
function voices(i, R) {
  const p = VERSE[i], notes = []; let t = .12; p.n.split(",").forEach((w, q, all) => { const [k, d, v] = w.split(" "), slow = p.end && q > all.length - 3 ? 1.15 : 1; notes.push({ k: +k, a: t, d: +d * PACE * slow, v, first: q === 0 }); t += +d * PACE * slow; }); const last = notes[notes.length - 1]; last.d -= .35;
  const len = t + (p.top ? 1.6 : .3), N = Math.ceil((len + 4) * RATE), parts = [], put = (part, n, v, pan) => { for (let k = 0; k < n; k++) { const d = new Float32Array(N); singer(d, notes, part, v * (.85 + R() * .3), R); parts.push([d, Math.max(-.9, Math.min(.9, pan + (R() - .5) * .35)), .5]); } };
  if (p.who) put("baixo", 1, .95, -.12); else { put("baixo", 3, .52, -.15); put("meio", 2, .5, -.5); put("guincho", 2, .44, .45); if (p.top) { put("sobre", 1, .3, .15); put("fundo", 1, .3, 0); } }
  return { len, parts, room: [.42, 2.6] };
}

/* ---- the place it is heard in ---- */
function room(L, R, wet, secs) {
  const n = L.length, inn = new Float32Array(n), hold = Math.floor(.018 * RATE); for (let i = hold; i < n; i++) inn[i] = (L[i - hold] + R[i - hold]) * .5;
  [[L, [1187, 1283, 1423, 1571, 1693, 1867]], [R, [1213, 1307, 1451, 1549, 1733, 1831]]].forEach(([out, T]) => {
    const sum = new Float32Array(n); for (const c0 of T) { const c = Math.round(c0 * 1.15), b = new Float32Array(c), g = Math.pow(.001, c / RATE / secs); let p = 0, lp = 0; for (let i = 0; i < n; i++) { const y = b[p]; lp += (y - lp) * .55; b[p] = inn[i] + lp * g; if (++p === c) p = 0; sum[i] += y; } }
    for (const a of [241, 397, 83]) { const b = new Float32Array(a); let p = 0; for (let i = 0; i < n; i++) { const y = b[p] - .6 * sum[i]; b[p] = sum[i] + .6 * y; sum[i] = y; if (++p === a) p = 0; } }
    for (let i = 0; i < n; i++) out[i] += sum[i] * wet * .42;
  });
}
/* ---- for the story: the same song in other lights ---- */
const warm = (i, R) => { const s = guitar(1, R); s.parts[0][2] *= .7; return s; };
/* the truck: one low string, struck again and again, closer and closer, with the note beside it creeping in */
function dread(i, R) { const len = 15, d = new Float32Array(Math.ceil((len + 4) * RATE)); let t = .05, k = 0; while (t < len) { const v = .3 + .5 * t / len; string(d, Math.floor(t * RATE), 40, v, 1.6, NYLON, R); if (t > 5 && k % 2) string(d, Math.floor((t + .01) * RATE), 41, v * .55 * (t - 5) / 10, 1.4, NYLON, R); if (t > 9) string(d, Math.floor((t + .02) * RATE), 52 + (k % 2), v * .4, .8, NYLON, R); t += .95 - .62 * t / len; k++; } box(d, [[105, 4, 1], [205, 5, .6]], .8); return { len, parts: [[d, 0, .8]], room: [.3, 2.2] }; }
/* afterwards: the guitarra alone, very slowly, with a low string under it now and then */
function mourn(i, R) {
  const T = "E5 3 D5 1.5 C5 3.5 F5 3 E5 1.5 D5 4 C5 2 B4 2 G#4 2.5 A4 5 E5 2.5 D5 1.5 C5 2 B4 3 A4 7".split(" "), low = { 0: 45, 3: 50, 6: 52, 9: 45, 13: 40, 14: 45 }; let t = .1; const len = 46, d = new Float32Array((len + 4) * RATE), b = new Float32Array(d.length), beat = .98;
  for (let q = 0, n = 0; q < T.length; q += 2, n++) { const L = +T[q + 1] * beat, m = num(T[q]), v = .4 + R() * .06, x = Math.floor(t * RATE); string(d, x, m, v, L + .8, { ...STEEL, ring: 6, cent: 1.6 }, R); string(d, x + 150, m, v * .7, L + .8, { ...STEEL, ring: 6, cent: -1.9 }, R); if (low[n]) string(b, x + 400, low[n], .34, 5, { ...NYLON, ring: 5 }, R); t += L; }
  box(d, [[290, 3, .5], [560, 4, .5], [1150, 3, .45]], .62); box(b, [[105, 4, .9], [205, 5, .7]], .8); return { len, parts: [[d, .1, .55], [b, -.15, .5]], room: [.5, 3] };
}
export const PIECES = { warm: { n: 1, make: warm, loud: 1.6 }, dread: { n: 1, make: dread, loud: 1.7 }, mourn: { n: 1, make: mourn, loud: 2 }, guitar: { n: SONG.length, make: guitar, loud: 1.7 }, voices: { n: VERSE.length, make: voices, loud: .7 } };
/* one section of a piece: two channels with the last echo in them, and after how many seconds the next one begins */
export function section(name, i) {
  const P = PIECES[name], q = P.make(i, dice(i * 977 + name.length * 13 + 5)), n = q.parts[0][0].length, L = new Float32Array(n), R = new Float32Array(n);
  for (const [d, pan, v] of q.parts) { const a = (pan + 1) * Math.PI / 4, l = Math.cos(a) * v * P.loud, r = Math.sin(a) * v * P.loud; for (let k = 0; k < n; k++) { L[k] += d[k] * l; R[k] += d[k] * r; } }
  room(L, R, q.room[0], q.room[1]); const f = Math.floor(RATE * .4); for (let k = 0; k < f; k++) { const g = k / f; L[n - 1 - k] *= g; R[n - 1 - k] *= g; } return { L, R, len: q.len, last: i === P.n - 1 };
}
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) self.onmessage = e => { const { name, i } = e.data, s = section(name, i); self.postMessage({ name, i, ...s }, [s.L.buffer, s.R.buffer]); };
