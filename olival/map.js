/* Olival: the shape of the land, with no drawing in it. One unit is about a metre and a half.
   x runs east, z runs south (towards the river and the viewer), heights go up. The simulation and the pictures both use this file. */
import { valley, flow } from "./land.js?v=369";
export const X0 = -190, X1 = 262, Z0 = -160, Z1 = 140;

export function h2(i, j) { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
/* the corners of the noise are asked for again and again (millions of times at the start), so the last ones are remembered. Same numbers as h2 */
const KI = new Int32Array(16384).fill(-2147483648), KJ = new Int32Array(16384), KV = new Float64Array(16384);
function knot(i, j) { const k = (i * 97 + j * 1571) & 16383; if (KI[k] === i && KJ[k] === j) return KV[k]; KI[k] = i; KJ[k] = j; return KV[k] = h2(i, j); }
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (knot(i, j) * (1 - u) + knot(i + 1, j) * u) * (1 - v) + (knot(i, j + 1) * (1 - u) + knot(i + 1, j + 1) * u) * v;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function ramp(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* there is one valley for all farms (land.js). A save from another one says so in its field "land": sim.js then sends everybody home once */
export const LAND = 2000000000;
const L = valley();
/* the village, the city and the shops of the time before the clicker are no part of the valley any more. The story, the old rules in sim.js and old farms still ask where they are: far away, where nothing is drawn */
const AWAY = [0, -3000], OFF = [3000, 0];
export const MOVE = { village: AWAY, city: OFF, mill: OFF, coop: OFF, super: OFF, bridge: OFF };
const by = (m, x, z, ...r) => [x + MOVE[m][0], z + MOVE[m][1], ...r];

export const RIVER = L.river;
function near(path, x, z) {
  let best = 1e9, at = 0, k = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; at = t; k = i; }
  }
  return { d: best, k, t: at };
}
/* how far (x, z) is from the piece a to b; offT says where on it. Asked a million times at the start, so it makes no lists */
let offT = 0; function off(a, b, x, z) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), u = x - a[0] - dx * t, v = z - a[1] - dz * t; offT = t; return Math.sqrt(u * u + v * v); }
/* the nearest place on a long path. A grid of cells remembers which pieces can be the nearest there */
function finder(path) {
  const C = 10, cells = new Map(); return (x, z) => {
    const i = Math.floor(x / C), j = Math.floor(z / C), key = i * 4096 + j; let l = cells.get(key);
    if (!l) { const cx = (i + .5) * C, cz = (j + .5) * C, ds = []; let m = 1e9; for (let k = 0; k < path.length - 1; k++) { const d = off(path[k], path[k + 1], cx, cz); ds.push(d); m = Math.min(m, d); } l = []; ds.forEach((d, k) => { if (d <= m + C * 1.42) l.push(k); }); cells.set(key, l); }
    let best = 1e9, at = 0, k = 0; for (let i = 0; i < l.length; i++) { const c = l[i], d = off(path[c], path[c + 1], x, z); if (d < best) { best = d; at = offT; k = c; } } return { d: best, k, t: at };
  };
}
const river = finder(RIVER);
export const riverAt = (x, z) => river(x, z).d;
export const RIVER_W = 11;

/* the farmyard opens wide above the terraces, the presses stand east of it */
export const VIL = by("village", -164, -124), YARD = [12, -80];
const inV = (x, z) => [x + VIL[0], z + VIL[1]], inY = (x, z) => [x + YARD[0], z + YARD[1]];

/* ---- spacious Douro terraces: generous sunlit benches with sweeping contour curves ---- */
export const TER = { n: 10, x0: -136, x1: -12, step: 11.4, rise: 3.3, base: 4.5, z: 38, per: 12 };
export const bend = L.bend;
/* z as if the terraces ran straight: use it to ask whether something lies in the grove */
export const flatZ = (x, z) => z - bend(Math.max(TER.x0 - 14, Math.min(LANE, x)));
export const level = k => TER.n - 1 - k; /* row k counted from the river */
/* height on the terraces: the ground slopes gently (SLOPE of the rise, about 10 degrees), then a dry stone wall of WALL metres, chest high. wallFoot and wallTop say
   where wall k begins and ends. In the middle of a terrace the ground is as high as the farm track beside it */
export const WALL = 1.25;
const SLOPE = 1 - WALL / TER.rise, EVEN = .54 * SLOPE;
export const wallFoot = k => TER.base + (k + SLOPE - EVEN) * TER.rise, wallTop = k => wallFoot(k) + WALL;
function terraceH(x, z) {
  const u = (TER.z - (z - bend(x))) / TER.step, k = Math.floor(u), f = u - k;
  return TER.base + clamp(k - EVEN + SLOPE * (Math.min(f, .852) + Math.max(f - .876, 0) + .124) / .976 + (1 - SLOPE) * ramp(.852, .876, f), -1, TER.n) * TER.rise;
}
export const LANE = -7.5; /* the farm track that climbs along the east side of the terraces */
/* the wall at the back of row k (-1 is the lowest wall): where it stands, and its face at a height above its foot, with the direction it looks */
export const wallZ = (k, x) => TER.z - (k + .855) * TER.step + bend(x);
export function wallAt(k, x, h) { const m = (bend(x + .1) - bend(x - .1)) / .2, l = Math.hypot(1, m), f = .24 + .1 * (1 - clamp((h + .35) / (WALL + .17), 0, 1)); return { x: x - m / l * f, z: wallZ(k, x) + f / l, nx: -m / l, nz: 1 / l }; }
const laneH = z => TER.base + clamp((TER.z - z) / TER.step - .4, -1, TER.n) * TER.rise;
export function slot(i) { /* place i for a tree: twelve generously spaced trees on every terrace */
  const k = Math.floor(i / TER.per), c = i % TER.per, x = TER.x0 + 6 + c * 10.1 + (h2(i, 3) - .5) * 1.4, z = TER.z - (level(k) + .44) * TER.step + bend(x) + (h2(i, 8) - .5) * 1.4;
  return { i, k, x, z };
}
export const SLOTS = TER.n * TER.per;

/* ---- the road ---- */
const WAY = L.way;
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
  if (!l) { const cx = (i + .5) * CELL, cz = (j + .5) * CELL, ds = []; let m = 1e9; for (let k = 0; k < ROAD.length - 1; k++) { const d = off(ROAD[k], ROAD[k + 1], cx, cz); ds.push(d); m = Math.min(m, d); } l = []; ds.forEach((d, k) => { if (d <= m + CELL * 1.42) l.push(k); }); cells.set(key, l); }
  let best = 1e9, at = 0, k = 0; for (let i = 0; i < l.length; i++) { const c = l[i], d = off(ROAD[c], ROAD[c + 1], x, z); if (d < best) { best = d; at = offT; k = c; } } return { d: best, k, t: at };
}
export const along = (x, z) => { const q = nearRoad(x, z); return LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t; };
/* where people live and buy: the white village on the slope between the grove and the road, and the city down the river. Your shops stand between them, the small ones towards the village, the large ones towards the city (Samuel, 26 December 2026: "add the village back. Also the city") */
export const HAMLET = [21, 30], PORTO = [160, 32], SQUARE = [20, 39];
export const PRESSES = [56, -100], SHOPS = [76, 27]; /* the two flat places: the presses beside the farmyard, the shops by the river */
export const END = LEN[LEN.length - 1];
export const STOP = { market: 2, load: along(-2, -80.5), stable: along(18, -78.5), own: along(50, -75.5), mill: along(48, 34), coop: along(60, 38), super: along(SHOPS[0], 38), town: along(166, 45.5), city: along(100, 38), health: along(110, 38.5) };
export const CITY = by("city", 300, 10, 100, 62, 6.8);
/* where robots and drones stand and charge, behind the shed */
export const pad = i => [9.4 + i % 2 * 2.4, -100.6 - Math.floor(i / 2) * 2.3];
export const inWest = (x, z, m = 1) => Math.hypot((x - WEST[0]) / (WEST[2] * m), (z - WEST[1]) / (WEST[3] * m)) < 1;
export const inCity = (x, z, m = 1) => Math.hypot((x - CITY[0]) / (CITY[2] * m), (z - CITY[1]) / (CITY[3] * m)) < 1;
/* the west end of the village: the lane goes on from the square to the tool shop and the paddock [middle x, z, half width, half depth, height] */
const HIGH = L.top;
export const WEST = by("village", -181, -121, 40, 31, HIGH);
export const onRoad = nearRoad;
/* the mountain road is wider: this much more on each side, s metres along */
const M0 = 4, M1 = along(37, 10);
/* there is no bridge any more: nothing on the road is broader than the rest */ export const BROAD = 0, broad = () => 0;
export const wide = s => .85 * ramp(M0, M0 + 14, s) * (1 - ramp(M1, M1 + 9, s));
/* how far from the middle whoever drives keeps to the right */
export const keep = (s, d = .75) => d;
/* what you stand on: the ground, or the road where there is one */
export function ground(x, z) { const q = nearRoad(x, z), h = height(x, z); const w = q.d > 4.1 ? 0 : wide(LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t); if (q.d > 2.4 + w) return h; const a = ROAD[q.k], b = ROAD[q.k + 1]; return Math.max(h, a[2] + (b[2] - a[2]) * q.t + .1); }
/* where feet and wheels stand: ground(), but beside the roads exactly as the land is drawn. Its triangles are a metre and a half wide, so that on a bumpy slope they lie up to 15 cm beside height(): boots sank in or stood in the air. world.js puts in seen.y */
export const seen = { y: null };
export function foot(x, z) { const g = ground(x, z); if (!seen.y) return g; const d = seen.y(x, z) - g, a = Math.abs(d); if (!(a > .004 && a < .5)) return g; const q = onRoad(x, z), w = q.d > 4.6 ? 0 : wide(along(x, z)); let k = (1 - ramp(.25, .5, a)) * ramp(2.7 + w, 3.4 + w, q.d); if (z < TER.z + 2) k *= ramp(2.4, 3, Math.abs(x - LANE)); return g + d * k; }

/* ---- flat places: centre, size, height, how far the slope around them reaches ---- */
export const TOP = [VIL[0] + 74, VIL[1] - 6, 48, HIGH];
export const FLAT = [[...inY(8, -11), 29, 38.0], [...PRESSES, 27, 38.0], [SHOPS[0], SHOPS[1], 24, 6.6, 1.3], [SHOPS[0] + 22, SHOPS[1] + 6, 18, 6.6, 1.4], [SHOPS[0] - 14, SHOPS[1] + 18, 16, 6.2, 1.4], [...SQUARE, 13, 6.5, 1.7], [136, 27, 20, 7.6, 1.3], [160, 27, 24, 8, 1.3], [186, 30, 22, 8.4, 1.3]];
/* every place you use stands on the north side of its road with its door to the south, onto the road, so that it looks at you in the view from above, where north is always up (Samuel, 2026-12-23) */
export const PLACE = {
  board: inY(-4.6, -5.4),
  load: inY(-14, -1), house: inY(6, -13), stable: inY(21, -8), shed: inY(-7, -17), own: inY(28, -19),
  mill: by("mill", 57, 15.5), coop: by("coop", 88, 3), super: by("super", 138, 1), city: by("city", 208, 4),
  blue: inV(88, -15), school: inV(103, -15), shop: inV(62, -1.5), family: inV(110, -2), manor: inV(86, -33),
  tavern: inV(60, -13), market: inV(76, 0), garage: inV(40.2, -1.3), hall: inV(81, -8), bank: inV(49, -1.5),
  stand: by("city", 283, .4), tools: by("village", -168, -128), tech: by("city", 322, .6), cafe: by("city", 307, .6), health: by("city", 243, 6.4)
};

/* the other bank */
export const RAIL = 19, EAST = X1;
export const southern = (x, z) => z > riverZ(x);
export function riverZ(x) { for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (b[0] > a[0] && x >= a[0] && x < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 80; }
/* ---- the ground. First the bare hills: spurs and ravines that run down to the river, higher the further you go.
   Then every place, the road and the terraces pull the ground to their own height, each a little less the further away, so that everything lies in the land
   and nothing stands on an island. This is worked out once on a grid; height() reads it with a soft curve between the points ---- */
const MESH = 2.5, WIDE = 7.5, GX = X0 - 30, GZ = Z0 - 30, GN = Math.ceil((X1 + 30 - GX) / MESH) + 4, GM = Math.ceil((Z1 + 30 - GZ) / MESH) + 4;
/* the four weights of a soft curve (B-spline) */
const soft4 = (t, o) => { const u = 1 - t; o[0] = u * u * u / 6; o[1] = (3 * t * t * t - 6 * t * t + 4) / 6; o[2] = (3 * u * u * u - 6 * u * u + 4) / 6; o[3] = t * t * t / 6; }, wx = [0, 0, 0, 0], wz = [0, 0, 0, 0];
function read(g, step, n, m, x, z) {
  const u = clamp((x - GX) / step, 1, n - 2.001), v = clamp((z - GZ) / step, 1, m - 2.001), i = Math.floor(u), j = Math.floor(v); soft4(u - i, wx); soft4(v - j, wz); let h = 0;
  for (let b = 0; b < 4; b++) { const k = (j + b - 1) * n + i - 1; h += wz[b] * (g[k] * wx[0] + g[k + 1] * wx[1] + g[k + 2] * wx[2] + g[k + 3] * wx[3]); } return h;
}
function hills(x, z) {
  const d = river(x, z).d, X = x + 137, Z = z + 214;
  /* spurs run down to the river, so everything is longer from north to south than from east to west, and bent a little */
  const u = X + 60 * (noise(X * .012 + 31, Z * .012) - .5) + 16 * (noise(X * .035, Z * .035 + 11) - .5), v = Z + 40 * (noise(X * .012, Z * .012 + 57) - .5);
  const big = Math.abs(noise(u * .0165 + 13, v * .0062 + 2) * 2 - 1), side = Math.abs(noise(u * .034 + 40, v * .015 + 9) * 2 - 1), broad = noise(u * .009 + 4, v * .009 + 8);
  const up = clamp((d - 12) / 122, 0, 1), dry = flow(16, 60, d), hollow = 1 - dry * (.42 * (1 - flow(-.1, .9, big)) + .2 * (1 - flow(-.1, .8, side)));
  let h = 1.6 + (46 * Math.pow(up, 1.02) * (.62 + .55 * broad) + 9 * flow(150, 250, d) * broad) * hollow; h += (noise(X * .06, Z * .06 + 30) - .5) * 3 * flow(14, 44, d);
  /* the other bank stays low, or its hills would stand before everything else */ if (southern(x, z)) h = 1.6 + (h - 1.6) * .55;
  return Math.max(h, 1.6);
}
const G = (() => {
  const P = [], put = (x, z, h, w = 1) => P.push([x, z, h - hills(x, z), w]), disc = (x, z, rx, rz, h, s, w) => { for (let i = -Math.floor(rx / s); i * s <= rx; i++) for (let j = -Math.floor(rz / s); j * s <= rz; j++) if (Math.hypot(i * s / rx, j * s / rz) <= 1) put(x + i * s, z + j * s, h, w); };
  /* the grove and a strip around it, on the slope of the terraces */
  const low = TER.z - TER.n * TER.step, tilt = (x, z) => TER.base - .4 + clamp((TER.z - flatZ(x, z)) / TER.step, -1, TER.n) * TER.rise;
  for (let x = TER.x0 - 12; x <= LANE; x += 9) for (let f = low - 5; f <= TER.z + 4; f += 9) { const z = f + bend(Math.max(TER.x0 - 14, x)); put(x, z, tilt(x, z)); }
  for (let z = low; z < TER.z; z += 8) for (const e of [8, 17]) put(LANE + e, z, laneH(z) + .5 + e * .12, .6);
  for (const f of FLAT) disc(f[0], f[1], f[2], f[2], f[3], 7, 1);
  for (let s = 0; s < END; s += 3) { const q = road(s); put(q.x, q.z, q.h, s < STOP.mill ? 1.3 : .8); }
  /* how far the ground has to go up or down, on wide squares */
  const n = Math.ceil((GN * MESH) / WIDE) + 4, m = Math.ceil((GM * MESH) / WIDE) + 4, D = new Float32Array(n * m), free = Math.pow(46, -4);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = GX + i * WIDE, z = GZ + j * WIDE; let a = 0, b = free; for (const p of P) { const e = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z) + 20, w = p[3] / (e * e); a += w * p[2]; b += w; } D[j * n + i] = a / b; }
  const g = new Float32Array(GN * GM); for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) { const x = GX + i * MESH, z = GZ + j * MESH; g[j * GN + i] = hills(x, z) + read(D, WIDE, n, m, x, z); } return g;
})();
export function height(x, z) {
  const d = river(x, z).d, r = nearRoad(x, z), n = noise(x * .11 + 137, z * .11); let h = read(G, MESH, GN, GM, x, z) + (n - .5) * .9 * flow(6, 16, r.d) * flow(14, 30, d);
  const to = (q, a, b, y) => { if (q < b) { const w = 1 - flow(a, b, q); h = h * (1 - w) + y * w; } };
  if (d < 27 && southern(x, z)) to(d, 21, 27, 3.4);
  /* beside the farm track the hill rises gently, so that you look over it */
  { const e = x - LANE - 2, w = e > -3 && e < 40 ? (1 - flow(18, 40, e)) * flow(TER.z - TER.n * TER.step - 10, TER.z - TER.n * TER.step + 8, z) * (1 - flow(TER.z - 4, TER.z + 16, z)) : 0; if (w > 0) { const top = laneH(z) + .4 + .13 * Math.max(0, e) + 1.2 * n * flow(3, 14, e); if (h > top) h += (top - h) * w; } }
  /* the olival */
  const f = flatZ(x, z), edge = flow(TER.x0 - 14, TER.x0 - 1, x) * (1 - flow(LANE - .5, LANE + 6, x)) * flow(TER.z - TER.n * TER.step - 12, TER.z - TER.n * TER.step - 1, f) * (1 - flow(TER.z + 5, TER.z + 14, f));
  if (edge > 0) { const lane = flow(LANE - 4.8, LANE - 2.6, x), t = terraceH(x, z) * (1 - lane) + laneH(z) * lane; h = h * (1 - edge) + t * edge; }
  for (const f of FLAT) { const q = Math.hypot(x - f[0], z - f[1]) / f[2], o = f[4] || 1.48; if (q < o) { let w = 1 - flow(.84, o, q); if (f === FLAT[0]) w *= Math.max(flow(LANE - 1, LANE + 3, x), flow(-83, -91, z)); h = h * (1 - w) + f[3] * w; } }
  if (r.d < 9) { const a = ROAD[r.k], b = ROAD[r.k + 1], rh = a[2] + (b[2] - a[2]) * r.t; h += (rh - h) * (1 - flow(3.6, 9, r.d)); }
  if (d < 16) h = Math.min(h, -2.8 + 4.4 * flow(7.2, 15.2, d) + (d > 11.5 ? (d - 11.5) * .4 : 0));
  return h;
}
