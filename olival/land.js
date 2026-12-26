/* Olival: where everything lies. One valley for every farm, laid out for the view from above with north always up and the river at the bottom (Samuel, 26 December 2026:
   "Redesign the map to be more compatible with this cookie clicker style, removing any superfluous parts and just optimizing the layout for north up permanent orientation (default, river down)").
   West the terraces, in the northeast corner the house and the presses, down the east side the road in bends, in the southeast the shops, along the south the river.
   So the oil goes round the picture once, and every page of the phone is one part of it. No drawing here, and nothing from map.js: map.js asks this file. */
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

export function valley() {
  const o = { top: 41, bend: x => { const f = flow(-9, -40, x); return -.33 * (1 - f) + (2.2 + 5.2 * Math.sin(x * .05 + .9) + 1.1 * Math.sin(x * .12)) * f; } };
  /* the river lies across the whole picture from west to east */
  const r = []; for (let x = -330; x <= 330; x += 22) r.push([x, 79 + 4.5 * Math.sin(x * .021 + .6) + 2 * Math.sin(x * .05)]); o.river = curve(r, 4);
  /* the road comes over the hill from the north, passes the house and the presses, goes down in three bends and along the shops out of the valley */
  const pts = [[60, -74.5], [76, -70.5]], turn = (x, z, s, g) => { for (const a of [-1.57, -.8, 0, .8, 1.57]) pts.push([x - s * g * (1 - Math.cos(a)), z + g * Math.sin(a)]); };
  turn(96, -61, 1, 6.6); turn(38, -39, -1, 6.6); turn(98, -17, 1, 6.6); pts.push([70, -9], [50, -4]);
  const down = curve([[16, -78.5], [34, -76], ...pts, [37, 8], [37, 21]], 2.6), l = [0]; for (let i = 1; i < down.length; i++) l.push(l[i - 1] + Math.hypot(down[i][0] - down[i - 1][0], down[i][1] - down[i - 1][1]));
  const long = l[l.length - 1], fall = q => { let b = 0, m = 1e9; for (let i = 0; i < down.length; i++) { const d = Math.hypot(down[i][0] - q[0], down[i][1] - q[1]); if (d < m) { m = d; b = l[i]; } } const t = clamp((b - 48) / (long - 48), 0, 1); return [q[0], q[1], lerp(37.7, 7.4, t)]; };
  o.way = [[-66, -190, 44], [-60, -160, 43], [-50, -134, 41.8], [-38, -112, 40.4], [-24, -96, 39], [-10, -86, 38.2], [-2, -80.5, 38], [16, -78.5, 37.9], [34, -76, 37.8], ...pts.map(fall), fall([37, 8]), [37, 21, 7.4], [43, 32, 6.8], [56, 37, 6.6], [78, 38, 6.6], [100, 38, 6.6], [124, 40, 7], [160, 45, 8], [210, 48, 9], [280, 46, 9]];
  return o;
}
