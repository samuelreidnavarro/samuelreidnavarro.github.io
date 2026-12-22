/* Olival: the shape of the land, with no drawing in it. One unit is about a metre and a half.
   x runs east, z runs south (towards the river and the viewer), heights go up. The simulation and the pictures both use this file. */
export const X0 = -205, X1 = 235, Z0 = -150, Z1 = 146;

export function h2(i, j) { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function ramp(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* ---- the river: along the south, then a bend to the north between the village and the city ---- */
const RIVER = [[-260, 30], [-215, 38], [-175, 52], [-130, 52], [-90, 47], [-50, 50], [-10, 53], [30, 51], [68, 52], [98, 46], [115, 32], [121, 12], [121, -14], [128, -44], [142, -70], [150, -100], [146, -130], [152, -190]];
function near(path, x, z) {
  let best = 1e9, at = 0, k = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; at = t; k = i; }
  }
  return { d: best, k, t: at };
}
export const riverAt = (x, z) => near(RIVER, x, z).d;
export const RIVER_W = 9.5;

/* the village stands on top of the hill, the farmyard next to it; both were drawn around another point first */
export const VIL = [-124, -92], YARD = [0, -62];
const inV = (x, z) => [x + VIL[0], z + VIL[1]], inY = (x, z) => [x + YARD[0], z + YARD[1]];

/* ---- the terraces of the olival: the first one is at the top, next to the village, and you buy your way down ---- */
export const TER = { n: 10, x0: -109.6, x1: -12, step: 9.2, rise: 3.2, base: 4.2, z: 30, per: 12 };
export const bend = x => 4.5 * Math.sin(x * .052 + .6) + 1.6 * Math.sin(x * .13);
export const level = k => TER.n - 1 - k; /* row k counted from the river */
/* height on the terraces: flat ground, then a wall */
function terraceH(x, z) {
  const u = (TER.z - (z - bend(x))) / TER.step, k = Math.floor(u), f = u - k;
  return TER.base + (clamp(k, -1, TER.n) + ramp(.848, .872, f)) * TER.rise;
}
export const LANE = -8.5; /* the farm track that climbs along the east side of the terraces */
const laneH = z => TER.base + clamp((TER.z - z) / TER.step - .4, -1, TER.n) * TER.rise;
export function slot(i) { /* place i for a tree: twelve on every terrace */
  const k = Math.floor(i / TER.per), c = i % TER.per, x = TER.x0 + 4.5 + c * 7.9 + (h2(i, 3) - .5) * 1.2, z = TER.z - (level(k) + .43) * TER.step + bend(x) + (h2(i, 8) - .5) * 1.3;
  return { i, k, x, z };
}
export const SLOTS = TER.n * TER.per;

/* ---- the road: one line with stops on it, measured in metres from the loading place ---- */
/* it starts in the village, passes the farmyard, winds down the hill to the mill, and crosses the river to the city */
export const ROAD = [[-78, -81, 37.700], [-62, -82.5, 37.7], [-38, -83, 37.7], [-22, -81.5, 37.6], [-13, -72, 36.8], [-6, -62, 36.4], [6, -60.5, 36.2], [15, -59, 35.6], [26, -53, 33.2], [48, -38, 26.6], [51, -30, 24.8], [32, -12, 17.4], [29, -3, 15], [30, 9, 10.2], [34, 18.5, 6], [42, 18, 6], [54, 12, 6.9], [64, 9.5, 7.2], [78, 9, 7.2], [92, 9.5, 7.2], [103, 10, 7.6], [112, 10, 8.4], [121, 10, 8.8], [130, 10, 8.4], [140, 11, 7], [152, 12, 6.6]];
const LEN = [0]; for (let i = 1; i < ROAD.length; i++) LEN.push(LEN[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
export function road(s) { /* the point s metres along the road, with its direction */
  s = clamp(s, 0, LEN[LEN.length - 1]); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++;
  const a = ROAD[i - 1], b = ROAD[i], t = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* round the corners a little */
  const n = ROAD[Math.min(ROAD.length - 1, i + 1)], p = ROAD[Math.max(0, i - 2)]; let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  const soft = 3; let w = 0, ex = 0, ez = 0; if ((LEN[i] - s) < soft && n !== b) { const m = Math.hypot(n[0] - b[0], n[1] - b[1]); w = .5 * (1 - (LEN[i] - s) / soft); ex = (n[0] - b[0]) / m; ez = (n[1] - b[1]) / m; } else if (s - LEN[i - 1] < soft && p !== a) { const m = Math.hypot(a[0] - p[0], a[1] - p[1]); w = .5 * (1 - (s - LEN[i - 1]) / soft); ex = (a[0] - p[0]) / m; ez = (a[1] - p[1]) / m; }
  dx = dx * (1 - w) + ex * w; dz = dz * (1 - w) + ez * w; const q = Math.hypot(dx, dz) || 1;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: a[2] + (b[2] - a[2]) * t, dx: dx / q, dz: dz / q };
}
export const along = (x, z) => { const q = near(ROAD, x, z); return LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t; };
export const STOP = { market: along(-48, -83), load: along(-6, -62), stable: along(6, -60.5) - 1, own: along(15, -59) + 1, mill: along(33.5, 18), coop: along(53, 12.2), super: along(92, 9.5), city: along(140, 11) };
export const onRoad = (x, z) => near(ROAD, x, z);

/* ---- flat places: centre, size, height ---- */
export const TOP = [VIL[0] + 76, VIL[1] - 2, 31, 37.6];
export const FLAT = [[...inY(5, -10), 20, 36.3], [33, 26.5, 12, 5.8], [52, 2, 16.5, 6.9, 2.1], [92, 0, 18, 7.1], [146, 8, 22, 6.4]];
export const PLACE = { load: inY(-6, -1.6), house: inY(6, -10), stable: inY(15.500, -6), shed: inY(-3, -14), own: inY(19, -15), mill: [33, 28], coop: [52, 1.5], blue: inV(84, -13), school: inV(96, -14), shop: inV(63.5, -1.5), family: inV(104, -3), manor: inV(84, -29), tavern: inV(61, -12), market: inV(76, 0), garage: inV(58, 17.5), hall: inV(80.500, -7.500), super: [94, 0], city: [146, 3] };

/* the other bank: vineyards, a village and the railway along the water */
export const RAIL = 16.5, SOUTH = [[-62, 96, 17], [22, 100, 20], [96, 92, 15]];
export const southern = (x, z) => z > riverZ(x) && x < 112;
export function riverZ(x) { for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (b[0] > a[0] && x >= a[0] && x < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (b[0] <= a[0]) break; } return 200; }
function rawSouth(x, z, d) { const n = noise(x * .03 + 40, z * .03), m = noise(x * .11, z * .11 + 30); return 1.2 + 34 * Math.pow(clamp((d - 9) / 95, 0, 1.2), 1.1) * (.65 + n * .75) + (m - .5) * 1.8 * ramp(14, 40, d); }
export function height(x, z) {
  const rv = near(RIVER, x, z), d = rv.d, south = southern(x, z), west = !south && x < 121 + (z < 0 ? -z * .25 : 0) && z < 60;
  const n = noise(x * .035 + 9, z * .035 + 4), m = noise(x * .11, z * .11 + 30);
  const se = south || (x >= 112 && z > 32), e = se ? ramp(98, 126, x) : 1;
  let h = se && e === 0 ? rawSouth(x, z, d) : west ? 1.2 + 32 * Math.pow(clamp((d - 9) / 92, 0, 1.3), 1.12) * (.7 + n * .75) + (m - .5) * 2.2 * ramp(12, 40, d)
    : 1.2 + 15 * Math.pow(clamp((d - 8) / 45, 0, 1.9), 1.2) * (.6 + n * .9) * (z > 40 ? 1.2 : .7 + .5 * ramp(40, 90, d)) + (m - .5) * 1.6 * ramp(12, 40, d);
  if (se && e > 0 && e < 1) h = rawSouth(x, z, d) * (1 - e) + h * e;
  if (z < -40 && west) h += ramp(-40, -84, z) * 13 * (.4 + n) + ramp(-84, -150, z) * 16 * (.3 + noise(x * .02 + 3, z * .02));
  if (south) { for (const f of SOUTH) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; if (q < 1.6) { const w = 1 - ramp(.75, 1.6, q); h = h * (1 - w) + (12 + (z - f[1]) * .12) * w; } } if (d < 24) { const w = 1 - ramp(18.5, 24, d); h = h * (1 - w) + 3.3 * w; } }
  /* the hill of the village is the highest one around, and it is flat on top */
  if (west && z < 0) { const c = 1 - ramp(50, 100, Math.hypot((x - TOP[0] - 14) / 1.35, z - TOP[1] - 4)); if (c > 0) h = h * (1 - c) + Math.min(h, 30 + 8 * n) * c; const q = Math.hypot((x - TOP[0]) / 1.12, z - TOP[1]) / TOP[2]; if (q < 1.5) { const w = 1 - ramp(.95, 1.5, q); h = h * (1 - w) + TOP[3] * w; } }
  /* the olival */
  const edge = ramp(TER.x0 - 9, TER.x0 - 1, x) * (1 - ramp(LANE - .5, LANE + 5, x)) * ramp(TER.z - TER.n * TER.step - 12, TER.z - TER.n * TER.step - 1, z) * (1 - ramp(TER.z + 4, TER.z + 12, z));
  if (edge > 0) { const lane = ramp(LANE - 4.4, LANE - 2.6, x), t = terraceH(x, z) * (1 - lane) + laneH(z) * lane; h = h * (1 - edge) + t * edge; }
  for (const f of FLAT) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; const o = f[4] || 1.45; if (q < o) { let w = 1 - ramp(.85, o, q); if (f === FLAT[0]) w *= Math.max(ramp(LANE - 1, LANE + 2.5, x), ramp(-67, -73, z)); h = h * (1 - w) + f[3] * w; } }
  const r = near(ROAD, x, z); if (r.d < 6.500) { const a = ROAD[r.k], b = ROAD[r.k + 1], rh = a[2] + (b[2] - a[2]) * r.t; h += (rh - h) * (1 - ramp(2.3, 6.5, r.d)); }
  /* the bed of the river */
  if (d < 14) h = Math.min(h, -2.6 + 4.2 * ramp(6.5, 13.500, d) + (d > 10 ? (d - 10) * .4 : 0));
  return h;
}
