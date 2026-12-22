/* Olival: the shape of the land, with no drawing in it. One unit is about a metre and a half.
   x runs east, z runs south (towards the river and the viewer), heights go up. The simulation and the pictures both use this file. */
export const X0 = -245, X1 = 290, Z0 = -195, Z1 = 185;

export function h2(i, j) { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function ramp(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* ---- the river: a wide, sweeping Douro bend along the south and up the east before the city ---- */
const RIVER = [[-310, 44], [-255, 56], [-200, 68], [-145, 70], [-90, 64], [-35, 68], [20, 72], [75, 68], [125, 60], [154, 42], [170, 16], [170, -18], [178, -56], [192, -92], [202, -135], [196, -175], [204, -230]];
function near(path, x, z) {
  let best = 1e9, at = 0, k = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; at = t; k = i; }
  }
  return { d: best, k, t: at };
}
export const riverAt = (x, z) => near(RIVER, x, z).d;
export const RIVER_W = 11;
export const BRIDGE = [170, 12];

/* the hilltop village stands apart to the northwest; the farmyard opens wide above the terraces */
export const VIL = [-164, -124], YARD = [12, -80];
const inV = (x, z) => [x + VIL[0], z + VIL[1]], inY = (x, z) => [x + YARD[0], z + YARD[1]];

/* ---- spacious Douro terraces: generous sunlit benches with sweeping contour curves ---- */
export const TER = { n: 10, x0: -136, x1: -12, step: 11.4, rise: 3.3, base: 4.5, z: 38, per: 12 };
export const bend = x => 5.4 * Math.sin(x * .042 + .5) + 1.8 * Math.sin(x * .11);
export const level = k => TER.n - 1 - k; /* row k counted from the river */
/* height on the terraces: flat ground, then a dry-stone wall */
function terraceH(x, z) {
  const u = (TER.z - (z - bend(x))) / TER.step, k = Math.floor(u), f = u - k;
  return TER.base + (clamp(k, -1, TER.n) + ramp(.852, .876, f)) * TER.rise;
}
export const LANE = -7.5; /* the farm track that climbs along the east side of the terraces */
const laneH = z => TER.base + clamp((TER.z - z) / TER.step - .4, -1, TER.n) * TER.rise;
export function slot(i) { /* place i for a tree: twelve generously spaced trees on every terrace */
  const k = Math.floor(i / TER.per), c = i % TER.per, x = TER.x0 + 6 + c * 10.1 + (h2(i, 3) - .5) * 1.4, z = TER.z - (level(k) + .44) * TER.step + bend(x) + (h2(i, 8) - .5) * 1.4;
  return { i, k, x, z };
}
export const SLOTS = TER.n * TER.per;

/* ---- the road: winds gracefully from the hilltop village, past the spacious quinta, down through the valley and over the iron bridge ---- */
export const ROAD = [
  [-118, -114, 41.2], [-96, -116, 41.2], [-70, -115, 41.1], [-44, -110, 40.2], [-22, -98, 39.0],
  [-10, -86, 38.2], [-2, -80.5, 38.0], [16, -78.5, 37.9], [34, -76, 37.2],
  [54, -64, 33.4], [74, -46, 27.0], [76, -34, 24.4], [46, -12, 16.8], [42, 4, 12.6],
  [44, 22, 7.8], [48, 28, 6.2], [60, 26, 6.4], [76, 15, 7.2], [88, 13.5, 7.4],
  [108, 12, 7.6], [136, 11.5, 7.6], [154, 12, 8.2], [162, 12, 8.8], [170, 12, 9.2],
  [178, 12, 8.8], [190, 12.5, 7.2], [206, 12.5, 6.8], [220, 13.5, 6.6]
];
const LEN = [0]; for (let i = 1; i < ROAD.length; i++) LEN.push(LEN[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
export function road(s) { /* the point s metres along the road, with its direction */
  s = clamp(s, 0, LEN[LEN.length - 1]); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++;
  const a = ROAD[i - 1], b = ROAD[i], t = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* round the corners gently */
  const n = ROAD[Math.min(ROAD.length - 1, i + 1)], p = ROAD[Math.max(0, i - 2)]; let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  const soft = 3.6; let w = 0, ex = 0, ez = 0; if ((LEN[i] - s) < soft && n !== b) { const m = Math.hypot(n[0] - b[0], n[1] - b[1]); w = .5 * (1 - (LEN[i] - s) / soft); ex = (n[0] - b[0]) / m; ez = (n[1] - b[1]) / m; } else if (s - LEN[i - 1] < soft && p !== a) { const m = Math.hypot(a[0] - p[0], a[1] - p[1]); w = .5 * (1 - (s - LEN[i - 1]) / soft); ex = (a[0] - p[0]) / m; ez = (a[1] - p[1]) / m; }
  dx = dx * (1 - w) + ex * w; dz = dz * (1 - w) + ez * w; const q = Math.hypot(dx, dz) || 1;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: a[2] + (b[2] - a[2]) * t, dx: dx / q, dz: dz / q };
}
export const along = (x, z) => { const q = near(ROAD, x, z); return LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t; };
export const STOP = { market: along(-88, -116), load: along(-2, -80.5), stable: along(18, -78.5), own: along(34, -76), mill: along(48, 28), coop: along(88, 13.5), super: along(136, 11.5), city: along(206, 12.5) };
export const onRoad = (x, z) => near(ROAD, x, z);

/* ---- flat places: centre, size, height ---- */
export const TOP = [VIL[0] + 74, VIL[1] - 6, 48, 41.2];
export const FLAT = [[...inY(8, -11), 29, 38.0], [48, 36, 15, 6.0], [88, 3, 18, 7.3, 2.0], [136, 1, 19, 7.5], [210, 9, 25, 6.8]];
export const PLACE = {
  load: inY(-14, -1), house: inY(6, -13), stable: inY(21, -8), shed: inY(-7, -17), own: inY(25, -19),
  mill: [48, 38], coop: [88, 3], super: [138, 1], city: [208, 4],
  blue: inV(88, -15), school: inV(103, -15), shop: inV(62, -1.5), family: inV(110, -2), manor: inV(86, -33),
  tavern: inV(60, -13), market: inV(76, 0), garage: inV(57, 19), hall: inV(81, -8), bank: inV(49, -1.5)
};

/* the other bank: sweeping terraced vineyards, white hamlets and the riverside railway */
export const RAIL = 19, SOUTH = [[-85, 124, 20], [28, 130, 22], [126, 118, 18]];
export const southern = (x, z) => z > riverZ(x) && x < 156;
export function riverZ(x) { for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (b[0] > a[0] && x >= a[0] && x < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (b[0] <= a[0]) break; } return 240; }
function rawSouth(x, z, d) { const n = noise(x * .026 + 40, z * .026), m = noise(x * .09, z * .09 + 30); return 1.2 + 38 * Math.pow(clamp((d - 10) / 112, 0, 1.25), 1.1) * (.65 + n * .75) + (m - .5) * 2 * ramp(16, 46, d); }
export function height(x, z) {
  const rv = near(RIVER, x, z), d = rv.d, south = southern(x, z), west = !south && x < 170 + (z < 0 ? -z * .25 : 0) && z < 78;
  const n = noise(x * .028 + 9, z * .028 + 4), m = noise(x * .09, z * .09 + 30);
  const se = south || (x >= 156 && z > 40), e = se ? ramp(136, 174, x) : 1;
  let h = se && e === 0 ? rawSouth(x, z, d) : west ? 1.2 + 36 * Math.pow(clamp((d - 10) / 112, 0, 1.3), 1.12) * (.7 + n * .75) + (m - .5) * 2.3 * ramp(14, 48, d)
    : 1.2 + 17 * Math.pow(clamp((d - 9) / 52, 0, 1.9), 1.2) * (.6 + n * .9) * (z > 48 ? 1.2 : .7 + .5 * ramp(44, 100, d)) + (m - .5) * 1.8 * ramp(14, 44, d);
  if (se && e > 0 && e < 1) h = rawSouth(x, z, d) * (1 - e) + h * e;
  if (z < -55 && west) h += ramp(-55, -110, z) * 14 * (.4 + n) + ramp(-110, -195, z) * 18 * (.3 + noise(x * .018 + 3, z * .018));
  if (south) { for (const f of SOUTH) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; if (q < 1.6) { const w = 1 - ramp(.75, 1.6, q); h = h * (1 - w) + (13 + (z - f[1]) * .11) * w; } } if (d < 27) { const w = 1 - ramp(21, 27, d); h = h * (1 - w) + 3.4 * w; } }
  /* the hilltop village plateau */
  if (west && z < 0) { const c = 1 - ramp(72, 136, Math.hypot((x - TOP[0] - 16) / 1.35, z - TOP[1] - 6)); if (c > 0) h = h * (1 - c) + Math.min(h, 33 + 8 * n) * c; const q = Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) / TOP[2]; if (q < 1.55) { const w = 1 - ramp(.92, 1.55, q); h = h * (1 - w) + TOP[3] * w; } }
  /* the olival */
  const edge = ramp(TER.x0 - 11, TER.x0 - 1, x) * (1 - ramp(LANE - .5, LANE + 6, x)) * ramp(TER.z - TER.n * TER.step - 14, TER.z - TER.n * TER.step - 1, z) * (1 - ramp(TER.z + 5, TER.z + 14, z));
  if (edge > 0) { const lane = ramp(LANE - 4.8, LANE - 2.6, x), t = terraceH(x, z) * (1 - lane) + laneH(z) * lane; h = h * (1 - edge) + t * edge; }
  for (const f of FLAT) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; const o = f[4] || 1.48; if (q < o) { let w = 1 - ramp(.84, o, q); if (f === FLAT[0]) w *= Math.max(ramp(LANE - 1, LANE + 3, x), ramp(-83, -91, z)); h = h * (1 - w) + f[3] * w; } }
  const r = near(ROAD, x, z); if (r.d < 7.2) { const a = ROAD[r.k], b = ROAD[r.k + 1], rh = a[2] + (b[2] - a[2]) * r.t; h += (rh - h) * (1 - ramp(2.4, 7.2, r.d)); }
  /* the bed of the river */
  if (d < 16) h = Math.min(h, -2.8 + 4.4 * ramp(7.2, 15.2, d) + (d > 11.5 ? (d - 11.5) * .4 : 0));
  return h;
}
