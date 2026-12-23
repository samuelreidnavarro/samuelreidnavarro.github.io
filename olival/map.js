/* Olival: the shape of the land, with no drawing in it. One unit is about a metre and a half.
   x runs east, z runs south (towards the river and the viewer), heights go up. The simulation and the pictures both use this file. */
export const X0 = -245, X1 = 430, Z0 = -195, Z1 = 185;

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
/* the wall at the back of row k (-1 is the lowest wall): where it stands, and its face at a height above its foot, with the direction it looks */
export const wallZ = (k, x) => TER.z - (k + .855) * TER.step + bend(x), wallFoot = k => TER.base + k * TER.rise;
export function wallAt(k, x, h) { const m = (bend(x + .1) - bend(x - .1)) / .2, l = Math.hypot(1, m), f = .24 + .1 * (1 - clamp((h + .3) / 3.42, 0, 1)); return { x: x - m / l * f, z: wallZ(k, x) + f / l, nx: -m / l, nz: 1 / l }; }
/* the long stones that stick out of it, for hands and feet: column i, line j. Drawn by walls() in world.js, held by the climber in walk.js */
export const HOLD = { dx: .8, lines: 6, x0: TER.x0 - 2.7, n: Math.floor((LANE - 3.5 - TER.x0 + 2.7) / .8) - 1 };
export const holdAt = (k, i, j) => ({ x: HOLD.x0 + (i + .5 + (j % 2) * .5 + (h2(i + k * 61, j + 930) - .5) * .5) * HOLD.dx, h: .42 + j * .5 + (h2(i + k * 61, j + 940) - .5) * .2, w: .24 + h2(i + k * 61, j + 950) * .18, t: .12 + h2(i + k * 61, j + 960) * .07 });
const laneH = z => TER.base + clamp((TER.z - z) / TER.step - .4, -1, TER.n) * TER.rise;
export function slot(i) { /* place i for a tree: twelve generously spaced trees on every terrace */
  const k = Math.floor(i / TER.per), c = i % TER.per, x = TER.x0 + 6 + c * 10.1 + (h2(i, 3) - .5) * 1.4, z = TER.z - (level(k) + .44) * TER.step + bend(x) + (h2(i, 8) - .5) * 1.4;
  return { i, k, x, z };
}
export const SLOTS = TER.n * TER.per;

/* ---- the road: winds gracefully from the hilltop village, past the spacious quinta, down through the valley and over the iron bridge ---- */
const WAY = [
  [-118, -114, 41.2], [-96, -116, 41.2], [-70, -115, 41.1], [-44, -110, 40.2], [-22, -98, 39.0],
  [-10, -86, 38.2], [-2, -80.5, 38.0], [16, -78.5, 37.9], [34, -76, 37.2],
  [54, -65, 33.6], [71, -52, 29.2], [82, -40, 25.9], [80, -29, 23.6], [68, -23.5, 21.3], [54, -18, 18.6], [43, -8, 15.6], [40.5, 6, 11.8],
  [43, 20, 8.1], [49, 27.5, 6.3], [60, 26, 6.4], [76, 15, 7.2], [88, 13.5, 7.4],
  [108, 12, 7.6], [136, 11.5, 7.6], [154, 12, 8.2], [162, 12, 8.8], [170, 12, 9.2],
  [178, 12, 8.8], [190, 12.5, 7.2], [206, 12.5, 6.8], [220, 13.5, 6.6], [238, 14, 6.8], [262, 14, 6.8], [300, 14, 6.8], [338, 14, 6.8], [374, 14, 6.8]
];
/* a smooth curve through the way points (centripetal Catmull-Rom), as short straight pieces */
export const ROAD = (() => {
  const out = [], n = WAY.length, mix = (a, b, ta, tb, t) => a.map((v, i) => (v * (tb - t) + b[i] * (t - ta)) / (tb - ta));
  for (let i = 0; i < n - 1; i++) {
    const b = WAY[i], c = WAY[i + 1], a = WAY[i - 1] || b.map((v, k) => 2 * v - c[k]), d = WAY[i + 2] || c.map((v, k) => 2 * v - b[k]), gap = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1]));
    const t0 = 0, t1 = gap(a, b), t2 = t1 + gap(b, c), t3 = t2 + gap(c, d), m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2.6));
    for (let k = 0; k < m; k++) { const t = t1 + (t2 - t1) * k / m, A = mix(a, b, t0, t1, t), B = mix(b, c, t1, t2, t), C = mix(c, d, t2, t3, t); out.push(mix(mix(A, B, t0, t2, t), mix(B, C, t1, t3, t), t1, t2, t)); }
  }
  out.push(WAY[n - 1]); return out;
})();
const LEN = [0]; for (let i = 1; i < ROAD.length; i++) LEN.push(LEN[i - 1] + Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]));
export function road(s) { /* the point s metres along the road, with its direction */
  s = clamp(s, 0, LEN[LEN.length - 1]); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++;
  const a = ROAD[i - 1], b = ROAD[i], t = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), p = ROAD[Math.max(0, i - 2)], n = ROAD[Math.min(ROAD.length - 1, i + 1)];
  /* the direction turns evenly from one piece to the next */
  const dx = (b[0] - p[0]) * (1 - t) + (n[0] - a[0]) * t, dz = (b[1] - p[1]) * (1 - t) + (n[1] - a[1]) * t, q = Math.hypot(dx, dz) || 1;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: a[2] + (b[2] - a[2]) * t, dx: dx / q, dz: dz / q };
}
/* the nearest place on the road. A grid of cells remembers which pieces can be the nearest there */
const CELL = 8, cells = new Map();
function nearRoad(x, z) {
  const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = i * 4096 + j; let l = cells.get(key);
  if (!l) { const cx = (i + .5) * CELL, cz = (j + .5) * CELL, ds = []; let m = 1e9; for (let k = 0; k < ROAD.length - 1; k++) { const d = seg(ROAD[k], ROAD[k + 1], cx, cz)[0]; ds.push(d); m = Math.min(m, d); } l = []; ds.forEach((d, k) => { if (d <= m + CELL * 1.42) l.push(k); }); cells.set(key, l); }
  let best = 1e9, at = 0, k = 0; for (const c of l) { const q = seg(ROAD[c], ROAD[c + 1], x, z); if (q[0] < best) { best = q[0]; at = q[1]; k = c; } } return { d: best, k, t: at };
}
function seg(a, b, x, z) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; }
export const along = (x, z) => { const q = nearRoad(x, z); return LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t; };
export const STOP = { market: along(-88, -116), load: along(-2, -80.5), stable: along(18, -78.5), own: along(34, -76), mill: along(48, 28), coop: along(88, 13.5), super: along(136, 11.5), city: along(206, 12.5) };
/* the city on the far bank: a wide flat place [middle x, z, half width, half depth, height], the avenue runs through it and one street goes round the middle blocks */
export const CITY = [300, 10, 100, 62, 6.8], END = LEN[LEN.length - 1];
/* where robots and drones stand and charge, behind the shed */
export const pad = i => [9.4 + i % 2 * 2.4, -100.6 - Math.floor(i / 2) * 2.3];
export const inWest = (x, z, m = 1) => Math.hypot((x - WEST[0]) / (WEST[2] * m), (z - WEST[1]) / (WEST[3] * m)) < 1;
export const inCity = (x, z, m = 1) => Math.hypot((x - CITY[0]) / (CITY[2] * m), (z - CITY[1]) / (CITY[3] * m)) < 1;
export const STREET = (() => { const [x0, z0, x1, z1, r] = [262, -34, 338, 50, 9], p = []; for (const [x, z, a] of [[x1 - r, z0 + r, -1.5708], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1.5708], [x0 + r, z0 + r, 3.1416]]) for (let k = 0; k <= 6; k++) p.push([x + Math.cos(a + k * .2618) * r, z + Math.sin(a + k * .2618) * r]); p.push(p[0]); return p; })();
/* the west end of the village: the lane goes on from the square to the tool shop and the paddock [middle x, z, half width, half depth, height] */
export const WEST = [-181, -121, 40, 31, 41.2], VLANE = [[-119, -114], [-134, -114.2], [-150, -115], [-166, -117], [-182, -119], [-200, -120]];
const streetD = (x, z) => { const l = x > 250 && x < 350 && z > -46 && z < 62 ? STREET : x > -212 && x < -116 && z > -132 && z < -102 ? VLANE : null; let m = 1e9; if (l) for (let i = 1; i < l.length; i++) m = Math.min(m, seg(l[i - 1], l[i], x, z)[0]); return m; };
export const onRoad = (x, z) => { const q = nearRoad(x, z), d = streetD(x, z); return d < q.d ? { ...q, d, street: 1 } : q; };
/* the mountain road is wider: this much more on each side, s metres along */
const M0 = along(-60, -114), M1 = along(43, 20);
export const wide = s => .85 * ramp(M0, M0 + 14, s) * (1 - ramp(M1, M1 + 9, s));
/* what you stand on: the ground, or the road where there is one */
export function ground(x, z) { const q = nearRoad(x, z), h = height(x, z); if (q.d > 3.2) return streetD(x, z) < 2.4 ? h + .08 : h; if (q.d > 2.4 + wide(LEN[q.k])) return h; const a = ROAD[q.k], b = ROAD[q.k + 1]; return Math.max(h, a[2] + (b[2] - a[2]) * q.t + .1); }

/* ---- flat places: centre, size, height ---- */
export const TOP = [VIL[0] + 74, VIL[1] - 6, 48, 41.2];
export const FLAT = [[...inY(8, -11), 29, 38.0], [48, 36, 15, 6.0], [88, 3, 18, 7.3, 2.0], [136, 1, 19, 7.5], [210, 9, 25, 6.8]];
export const PLACE = {
  load: inY(-14, -1), house: inY(6, -13), stable: inY(21, -8), shed: inY(-7, -17), own: inY(25, -19),
  mill: [48, 38], coop: [88, 3], super: [138, 1], city: [208, 4],
  blue: inV(88, -15), school: inV(103, -15), shop: inV(62, -1.5), family: inV(110, -2), manor: inV(86, -33),
  tavern: inV(60, -13), market: inV(76, 0), garage: inV(57, 19), hall: inV(81, -8), bank: inV(49, -1.5),
  stand: [283, .4], tools: [-168, -128], tech: [322, .6], cafe: [325, 25.4]
};

/* the other bank: sweeping terraced vineyards, white hamlets and the riverside railway */
export const RAIL = 19, SOUTH = [[-85, 124, 20], [28, 130, 22], [126, 118, 18]];
export const southern = (x, z) => z > riverZ(x) && x < 156;
const riverX = z => { for (let i = 10; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (z >= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return 204; };
export function riverZ(x) { for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (b[0] > a[0] && x >= a[0] && x < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (b[0] <= a[0]) break; } return 240; }
/* long spurs and shallow valleys instead of single round bumps: the hills are bent by slower noise, with smaller folds on top */
function folds(x, z) {
  const u = x + 34 * (noise(x * .011 + 31, z * .011) - .5), v = z + 34 * (noise(x * .011, z * .011 + 57) - .5);
  const r = 1 - Math.abs(noise(u * .021 + 13, v * .021 + 2) * 2 - 1);
  return .5 * noise(u * .014 + 9, v * .014 + 4) + .3 * r + .14 * noise(u * .045, v * .045 + 7) + .06 * noise(x * .1, z * .1 + 30);
}
function rawSouth(x, z, d) { const n = folds(x + 400, z), m = noise(x * .07, z * .07 + 30) * .5 + .25; return 1.2 + 38 * Math.pow(clamp((d - 10) / 112, 0, 1.25), 1.1) * (.65 + n * .75) + (m - .5) * 2 * ramp(16, 46, d); }
const RV = ROAD.map(q => riverAt(q[0], q[1])), MT = ROAD.map((q, i) => ramp(M0 - 10, M0 + 20, LEN[i]) * (1 - ramp(M1 - 4, M1 + 26, LEN[i])));
function shelf(x, z, h, d, near) {
  /* every piece of the road within reach has a say, the nearest one by far the most, so that nothing jumps between two bends */
  let W = 0, hi = 0, lo = 0, on = 0; for (let i = 0; i < ROAD.length; i += 2) { const q = ROAD[i], e = Math.hypot(x - q[0], z - q[1]); if (e > near.d * 2.2 + 12) continue; const w = Math.pow(e + 1, -5), down = clamp((RV[i] - d) / Math.max(e, 1), -1, 1), f = Math.max(0, e - 4.2); W += w; on += w * MT[i];
    hi += w * (q[2] + (down > 0 ? .16 - .46 * ramp(0, .55, down) : .16 + .4 * ramp(0, .8, -down)) * Math.min(f, 34) + Math.max(0, f - 34) * .5); lo += w * (q[2] - .5 * f); }
  if (!W) return h; hi /= W; lo /= W; on = on / W * (1 - ramp(52, 74, near.d)); const s = 3, soft = (a, b) => { const k = Math.max(0, s - Math.abs(a - b)) / s; return Math.min(a, b) - k * k * s * .25; };
  const t = -soft(-soft(h, hi), -lo); return h + (t - h) * on;
}
export function height(x, z) {
  const rv = near(RIVER, x, z), d = rv.d, south = southern(x, z), west = !south && x < (z < 16 ? riverX(z) : 170) && z < 78;
  const n = folds(x, z), m = noise(x * .07, z * .07 + 30) * .5 + .25;
  const se = south || (x >= 156 && z > 40), e = se ? ramp(136, 174, x) : 1;
  let h = se && e === 0 ? rawSouth(x, z, d) : west ? 1.2 + 36 * Math.pow(clamp((d - 10) / 112, 0, 1.3), 1.12) * (.7 + n * .75) + (m - .5) * 2.3 * ramp(14, 48, d)
    : 1.2 + 17 * Math.pow(clamp((d - 9) / 52, 0, 1.9), 1.2) * (.6 + n * .9) * (z > 48 ? 1.2 : .7 + .5 * ramp(44, 100, d)) + (m - .5) * 1.8 * ramp(14, 44, d);
  if (se && e > 0 && e < 1) h = rawSouth(x, z, d) * (1 - e) + h * e;
  if (z < -55 && west) h += ramp(13, 62, d) * (ramp(-55, -110, z) * 14 * (.4 + n) + ramp(-110, -195, z) * 18 * (.3 + folds(x - 300, z)));
  if (south) { for (const f of SOUTH) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; if (q < 1.6) { const w = 1 - ramp(.75, 1.6, q); h = h * (1 - w) + (13 + (z - f[1]) * .11) * w; } } if (d < 27) { const w = 1 - ramp(21, 27, d); h = h * (1 - w) + 3.4 * w; } }
  /* the hilltop village plateau */
  if (west && z < 0) { const c = 1 - ramp(72, 136, Math.hypot((x - TOP[0] - 16) / 1.35, z - TOP[1] - 6)); if (c > 0) h = h * (1 - c) + Math.min(h, 33 + 8 * n) * c; const q = Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) / TOP[2]; if (q < 1.55) { const w = 1 - ramp(.92, 1.55, q); h = h * (1 - w) + TOP[3] * w; } }
  if (x < -120 && z < -60) { const q = Math.hypot((x - WEST[0]) / WEST[2], (z - WEST[1]) / WEST[3]); if (q < 1.7) { const w = 1 - ramp(1, 1.7, q); h = h * (1 - w) + WEST[4] * w; } }
  /* the city lies flat on its own bank, the hills begin behind the last houses */
  if (x > 180 && !west) { const q = Math.hypot((x - CITY[0]) / CITY[2], (z - CITY[1]) / CITY[3]); if (q < 1.5) { const w = 1 - ramp(1, 1.5, q); h = h * (1 - w) + CITY[4] * w; } }
  /* the mountain road lies on the slope like a shelf: a bank on the hill side, and on the river side the land falls away, so that the valley is open */
  const r = nearRoad(x, z); if (west && r.d < 74) h = shelf(x, z, h, d, r);
  /* beside the farm track the hill rises gently, so that you look over it */
  { const e = x - LANE - 2, w = e > -3 && e < 46 ? (1 - ramp(24, 46, e)) * ramp(TER.z - TER.n * TER.step - 10, TER.z - TER.n * TER.step + 8, z) * (1 - ramp(TER.z - 4, TER.z + 16, z)) : 0; if (w > 0) { const top = laneH(z) + .4 + .13 * Math.max(0, e) + 1.6 * folds(x, z) * ramp(3, 14, e); if (h > top) h += (top - h) * w; } }
  /* the olival */
  const edge = ramp(TER.x0 - 11, TER.x0 - 1, x) * (1 - ramp(LANE - .5, LANE + 6, x)) * ramp(TER.z - TER.n * TER.step - 14, TER.z - TER.n * TER.step - 1, z) * (1 - ramp(TER.z + 5, TER.z + 14, z));
  if (edge > 0) { const lane = ramp(LANE - 4.8, LANE - 2.6, x), t = terraceH(x, z) * (1 - lane) + laneH(z) * lane; h = h * (1 - edge) + t * edge; }
  for (const f of FLAT) { const q = Math.hypot(x - f[0], z - f[1]) / f[2]; const o = f[4] || 1.48; if (q < o) { let w = 1 - ramp(.84, o, q); if (f === FLAT[0]) w *= Math.max(ramp(LANE - 1, LANE + 3, x), ramp(-83, -91, z)); h = h * (1 - w) + f[3] * w; } }
  if (r.d < 9) { const a = ROAD[r.k], b = ROAD[r.k + 1], rh = a[2] + (b[2] - a[2]) * r.t; h += (rh - h) * (1 - ramp(3.6, 9, r.d)); }
  /* the bed of the river */
  if (d < 16) h = Math.min(h, -2.8 + 4.4 * ramp(7.2, 15.2, d) + (d > 11.5 ? (d - 11.5) * .4 : 0));
  return h;
}
