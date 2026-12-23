/* Olival: a new valley for every new game. plan(seed) decides where everything lies, always by the same rules: the farm keeps its place,
   the village stands on the hill above it, the road winds down in hairpin bends to the mill by the river, over the bridge and into the city,
   which lies on the wide flat bank inside a loop of the river. The same seed gives the same valley on every device, so use only rand() here,
   never Math.random(). No drawing, and nothing from map.js: map.js asks this file. */
/* two farms side by side, each with a save of its own: "free" is the farm without a story, "story" is the one of João Ribeiro */
const HOLDS = { free: "olival:save", story: "olival:story" }, get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
export const slotNow = () => { const q = get("olival:slot"); if (HOLDS[q]) return q; return get(HOLDS.free) || location.hostname === "localhost" && location.hash === "#still" ? "free" : "story"; };
export const holdOf = k => HOLDS[k];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
export const flow = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* a smooth curve through points (centripetal Catmull-Rom), as short straight pieces. Points may have a height as third number */
export function curve(way, piece = 2.6) {
  const out = [], n = way.length, mix = (a, b, ta, tb, t) => a.map((v, i) => (v * (tb - t) + b[i] * (t - ta)) / (tb - ta));
  for (let i = 0; i < n - 1; i++) {
    const b = way[i], c = way[i + 1], a = way[i - 1] || b.map((v, k) => 2 * v - c[k]), d = way[i + 2] || c.map((v, k) => 2 * v - b[k]), gap = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1]));
    const t0 = 0, t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d), m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / piece));
    for (let k = 0; k < m; k++) { const t = t1 + (t2 - t1) * k / m, A = mix(a, b, t0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, d, t2, t3, t); out.push(mix(mix(A, B, t0, t2, t), mix(B, C, t1, t3, t), t1, t2, t)); }
  }
  out.push(way[n - 1]); return out;
}

function draft(seed) {
  let a = seed >>> 0; const rand = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, R = (x, y) => lerp(x, y, rand()), way = () => rand() < .5 ? -1 : 1;
  const o = { seed };
  /* how far each place is moved from where it stands in the first valley [x, z] */
  const vil = o.vil = [R(-11, 7), R(-7, 7)], bridge = o.bridge = [R(-12, 14), R(-15, 13)], city = o.city = [clamp(bridge[0] + R(-4, 5), -10, 16), clamp(bridge[1] + R(-5, 5), -14, 16)], mill = o.mill = [R(-3, 7), R(-6, 6)], shop = o.super = [bridge[0] + R(-5, 0), bridge[1] + R(-3, 3)], coop = o.coop = [clamp(shop[0] * .5 + R(-5, 5), -9, 7), clamp(lerp(mill[1], shop[1], .6) + R(-3, 3), -12, 12)];
  o.top = 41.4 + R(0, 1.4) + Math.max(0, -vil[0]) * .16;
  /* the terraces wind round spurs and into hollows. Beside the farm track they come back to where the track expects them */
  const A = R(10, 14.5) * way(), k1 = R(.038, .052), p1 = R(0, 6.28), B = R(1, 2.2), k2 = R(.08, .11), p2 = R(0, 6.28), up = R(3, 9), wave = x => up + A * Math.sin(x * k1 + p1) + B * Math.sin(x * k2 + p2);
  o.bend = x => { const f = flow(-9, -52, x); return -.33 * (1 - f) + wave(clamp(x, -175, 0)) * f; };
  /* the river follows the foot of the terraces, turns north under the bridge and swings round the city */
  const south = x => 71 + .75 * (up + A * Math.sin(clamp(x, -400, -20) * k1 + p1)) * flow(10, -40, x), xb = 170 + bridge[0], zb = 12 + bridge[1], w1 = R(-5, 7), w2 = R(-6, 6), w3 = R(4, 14), r = [];
  for (let x = -330; x <= -30; x += 24) r.push([x, south(x)]);
  r.push([0, 71 + w1 * .6], [38, 73 + mill[1] + Math.max(0, w1)], [80, Math.max(66 + w2 + coop[1], zb + 47)], [xb - 48, zb + 51], [xb - 21, zb + 36], [xb - 3, zb + 14], [xb, zb], [xb, zb - 16], [xb + 3, zb - 36], [xb + 12 + R(0, 6), zb - 66], [xb + 36 + R(-4, 6), zb - 92 - w3 * .4], [xb + 78, zb - 104 - w3], [xb + 128, zb - 103 - R(0, 16)], [xb + 178, zb - 96 - R(0, 22)], [xb + 228, zb - 106 + R(-22, 8)], [xb + 290, zb - 110 + R(-40, 8)], [xb + 340, zb - 112]);
  o.river = curve(r, 4); o.eastEnd = xb - 14;
  /* the other bank: two hamlets and the third by the bend, always the same way above the river */
  const zr = x => { for (let i = 1; i < o.river.length; i++) if (o.river[i][0] >= x) return o.river[i][1]; return 70; };
  o.south = [[-85 + R(-16, 16), 20], [28 + R(-18, 14), 22], [112 + R(-6, 8), 18]].map(([x, r0]) => [x, Math.min(zr(x) + R(56, 62), 158), r0]); { const x = -168 + R(-10, 8); o.quinta = [x, Math.min(zr(x) + 53, 158)]; }
  o.southUp = o.south.map(() => R(13, 19));
  /* the road: out of the village, past the house, down in hairpins, past the mill and along the river over the bridge */
  const V = (x, z, h) => [x + vil[0], z + vil[1], h], legs = o.legs = rand() < .62 ? 4 : 2, last = [43 + mill[0] * .5, -7 + mill[1] * .7], pts = [], turn = (x, z, s, g) => { for (const a of [-1.57, -.8, 0, .8, 1.57]) pts.push([x - s * g * (1 - Math.cos(a)), z + g * Math.sin(a)]); };
  let far = 0; if (legs === 4) { const z = q => lerp(-57, last[1], q), x1 = R(76, 96), x2 = R(76, 98); far = Math.max(x1, x2); turn(x1, z(.13), 1, 6.6); turn(R(49, 57), z(.43), -1, 6.6); turn(x2, z(.72), 1, 6.6); } else { const x1 = far = R(80, 102), z = R(-42, -34); pts.push([58, -64 + R(-2, 2)], [x1 - 12, z - 13]); pts.push([x1 - 1.5, z - 5], [x1 - .5, z + 3], [x1 - 9, z + 11], [lerp(x1, last[0], .6), lerp(z + 11, last[1], .55) + R(-3, 3)]); }
  o.vine = [Math.max(0, far - 82), 0];
  const start = [[16, -78.5], [34, -76]], end = [last, [40.5 + mill[0], 6 + mill[1]], [43 + mill[0], 20 + mill[1]]], down = curve([...start, ...pts, ...end], 2.6), l = [0]; for (let i = 1; i < down.length; i++) l.push(l[i - 1] + Math.hypot(down[i][0] - down[i - 1][0], down[i][1] - down[i - 1][1]));
  const long = l[l.length - 1], fall = q => { let b = 0, m = 1e9; for (let i = 0; i < down.length; i++) { const d = Math.hypot(down[i][0] - q[0], down[i][1] - q[1]); if (d < m) { m = d; b = l[i]; } } const t = clamp((b - 10) / (long - 10), 0, 1); return [q[0], q[1], lerp(37.2, 8.1, t - .012 * Math.sin(t * 6.283))]; };
  o.steep = 29.1 / (long - 10);
  const C = (x, z, h) => [x + city[0], z + city[1], h], S = (x, z, h) => [x + shop[0], z + shop[1], h], K = (x, z, h) => [x + coop[0], z + coop[1], h], M = (x, z, h) => [x + mill[0], z + mill[1], h], Q = (x, z, h) => [x + bridge[0], z + bridge[1], h];
  const v3 = V(-45, -111.5, o.top - .1), v4 = V(-33.5, -109, o.top - .9), mid = [lerp(v4[0], -10, .55) + R(-1, 2), lerp(v4[1], -86, .45) + R(-1.5, 1.5), lerp(o.top - .9, 38.2, .6)];
  o.way = [V(-118, -114, o.top), V(-96, -116, o.top), V(-70, -115, o.top), v3, v4, mid, [-10, -86, 38.2], [-2, -80.5, 38], [16, -78.5, 37.9], [34, -76, 37.2], ...pts.map(fall), fall(last), fall(end[1]), [...end[2], 8.1],
    M(49, 27.5, 6.3), M(60, 26, 6.4), [lerp(60 + mill[0], 88 + coop[0], .6), lerp(26 + mill[1], 13.5 + coop[1], .68), 7.1], K(88, 13.5, 7.4), [lerp(88 + coop[0], 136 + shop[0], .45), lerp(13.5 + coop[1], 11.5 + shop[1], .5) + R(-1.5, 1.5), 7.6], S(136, 11.5, 7.6), Q(154, 12, 8.2), Q(162, 12, 8.8), Q(170, 12, 9.2), Q(178, 12, 8.8), C(191, 12.3, 7), C(206, 12.5, 6.8), C(220, 13.5, 6.6), C(238, 14, 6.8), C(262, 14, 6.8), C(300, 14, 6.8), C(338, 14, 6.8), C(374, 14, 6.8)];
  o.drift = [R(20, 400), R(20, 400)];
  return o;
}
/* is this valley good to live in: nothing on top of anything else, no wall too steep to follow, no road that touches itself */
function good(o) {
  let hi = -99, lo = 99; for (let x = -138; x < -8; x += 1) { const b = o.bend(x); hi = Math.max(hi, b); lo = Math.min(lo, b); if (Math.abs(o.bend(x + 1) - b) > .8) return "steep bend"; }
  if (lo < -6.5 || hi > 25) return "bend"; if (hi - lo < 18) return "straight";
  const near = (x, z) => o.river.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - z)), 1e9);
  for (let x = -138; x < 0; x += 4) if (near(x, 40 + o.bend(x)) < 24) return "river at terraces"; for (const q of o.river) if (q[1] > 104 && q[0] < 150) return "river south";
  for (let i = 1; i < o.river.length; i++) { const p = o.river[i - 1], q = o.river[i]; if (q[0] < o.eastEnd - 26 && q[0] > -260 && Math.abs(q[1] - p[1]) > .62 * Math.abs(q[0] - p[0])) return "river steep"; }
  for (const [x, z, d] of [[48 + o.mill[0], 44 + o.mill[1], 23], [88 + o.coop[0], 14 + o.coop[1], 28], [140 + o.super[0], 27 + o.super[1], 17], [146 + o.super[0], 2 + o.super[1], 17]]) if (near(x, z) < d) return "river at a place";
  for (let t = 0; t < 6.28; t += .2) if (near(300 + o.city[0] + 100 * Math.cos(t), 10 + o.city[1] + 62 * Math.sin(t)) < 22) return "river at the city";
  const last = -7, r = curve(o.way, 2.6), L = [0]; for (let i = 1; i < r.length; i++) L.push(L[i - 1] + Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]));
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (L[j] - L[i] > 26 && Math.hypot(r[i][0] - r[j][0], r[i][1] - r[j][1]) < 10.5) return "road touches itself";
  for (let i = 1; i < r.length; i++) { if (Math.abs(r[i][2] - r[i - 1][2]) > .27 * (L[i] - L[i - 1])) return "road too steep " + Math.round(r[i][0] / 20) * 20 + " " + Math.round(r[i][1] / 20) * 20; if (Math.abs(r[i][0] - 170 - o.bridge[0]) > 17 && near(r[i][0], r[i][1]) < 16.6) return "road in the river"; if (i > 1) { const a = Math.atan2(r[i][1] - r[i - 1][1], r[i][0] - r[i - 1][0]) - Math.atan2(r[i - 1][1] - r[i - 2][1], r[i - 1][0] - r[i - 2][0]); if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > .74) return "sharp corner " + (r[i][0] > 100 ? "far" : r[i][1] < -76 ? "top" : r[i][1] > last ? "mill" : "legs") + o.legs; } }
  /* the mountain road keeps away from the cooperative, the houses behind the supermarket and the mill */
  for (const q of r) for (const [x, z, w, d] of [[88 + o.coop[0], 2 + o.coop[1], 14, 8], [117 + o.super[0], -4 + o.super[1], 8, 6], [48 + o.mill[0], 38 + o.mill[1], 6, 6]]) if (Math.abs(q[0] - x) < w + 3.4 && Math.abs(q[1] - z) < d) return "road through a house";
  for (const s of o.south) if (near(s[0], s[1] - s[2] * .62) < 28) return "hamlet";
  return "";
}
export function plan(seed) { let o, why; for (let i = 0; i < 400; i++) { o = draft(seed + i * 7919); why = good(o); plan.why[why] = (plan.why[why] || 0) + 1; if (!why) { o.seed = seed; o.tries = i + 1; return o; } } return o; }
plan.why = {};
