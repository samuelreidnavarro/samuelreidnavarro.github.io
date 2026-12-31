/* Olival: the shape of the land, with no drawing in it. One unit is about a metre and a half.
   x runs east, z runs south (towards the river and the viewer), heights go up. The simulation and the pictures both use this file. */
import { plan, flow, slotNow, holdOf } from "./land.js?v=413";
export const X0 = -245, X1 = 430, Z0 = -195, Z1 = 185;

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

/* ---- which valley this is: 0 is the first one, drawn by hand, for saves from before 2026-12-23. Any other number grows a valley of its own in land.js.
   It is read once, when the page opens, because everything below is worked out from it: whoever changes it has to load the page again ---- */
export const LAND = (() => {
  if (globalThis.OLIVAL_LAND !== undefined) return globalThis.OLIVAL_LAND; if (typeof localStorage === "undefined" || typeof location === "undefined") return 0;
  if (location.hostname === "localhost") { const q = /[?&]land=(\d+)/.exec(location.search); if (q) return +q[1]; if (location.hash === "#still") return 0; /* tests get the first valley unless they ask for another */ }
  try { const t = localStorage.getItem(holdOf(slotNow())), o = t && JSON.parse(t); if (o && o.v === 2) return o.land || 0; } catch (e) { /* a new game */ }
  return newLand();
})();
export function newLand() { return 1 + Math.floor(Math.random() * 999999999); }
const L = LAND ? plan(LAND) : null, still = [0, 0];
/* how far the places stand from where they are in the first valley: numbers written for that one are moved by these */
export const MOVE = { village: L ? L.vil : still, city: L ? L.city : still, mill: L ? L.mill : still, coop: L ? L.coop : still, super: L ? L.super : still, bridge: L ? L.bridge : still, vine: L ? L.vine : still };
const by = (m, x, z, ...r) => [x + MOVE[m][0], z + MOVE[m][1], ...r];

/* ---- the river: a wide, sweeping Douro bend along the south and up the east before the city ---- */
export const RIVER = L ? L.river : [[-310, 44], [-255, 56], [-200, 68], [-145, 70], [-90, 64], [-35, 68], [20, 72], [75, 68], [125, 60], [154, 42], [170, 16], [170, -18], [178, -56], [192, -92], [202, -135], [196, -175], [204, -230]];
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
const river = L ? finder(RIVER) : (x, z) => near(RIVER, x, z);
export const riverAt = (x, z) => river(x, z).d;
export const RIVER_W = 11;
export const BRIDGE = by("bridge", 170, 12);

/* the hilltop village stands apart to the northwest; the farmyard opens wide above the terraces */
export const VIL = by("village", -164, -124), YARD = [12, -80];
const inV = (x, z) => [x + VIL[0], z + VIL[1]], inY = (x, z) => [x + YARD[0], z + YARD[1]];

/* ---- spacious Douro terraces: generous sunlit benches with sweeping contour curves ---- */
/* narrow (Samuel, 27 December 2026): 14 of 8.1 m where 10 of 11.4 m were, on the same hillside, so that nothing around them moves */
export const TER = { n: 14, x0: -136, x1: -12, step: 114 / 14, rise: 33 / 14, base: 4.5, z: 38, per: 12 };
export const bend = L ? L.bend : x => 5.4 * Math.sin(x * .042 + .5) + 1.8 * Math.sin(x * .11);
/* z as if the terraces ran straight: use it to ask whether something lies in the grove. The first valley always asked with z itself */
export const flatZ = L ? (x, z) => z - bend(Math.max(TER.x0 - 14, Math.min(LANE, x))) : (x, z) => z;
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
/* The first TER.n * TER.per numbers are the places there always were, ten metres apart; saved farms know them. The numbers after them are the places in between, one on the left of each (Samuel, 27 December 2026: "the trees need to be closer to each other"), so that trees stand five metres apart.
   rowOf: the terrace of a place. nth: how many places are left of it, all terraces after each other */
const OLD = TER.n * TER.per;
export const SLOTS = OLD * 2, ROOM = TER.per * 2, rowOf = i => Math.floor(i % OLD / TER.per), nth = i => i % OLD * 2 + (i < OLD ? 1 : 0);
/* the places of terrace k from the farm track to the left */ export const placesOf = k => Array.from({ length: ROOM }, (_, j) => { const n = (k + 1) * ROOM - 1 - j; return n % 2 ? (n - 1) / 2 : OLD + n / 2; });
export function slot(i) {
  if (i >= OLD) { const m = i - OLD, k = rowOf(m), b = slot(m).x, a = m % TER.per ? slot(m - 1).x : b - 10.1, x = (a + b) / 2, z = TER.z - (level(k) + .38) * TER.step + bend(x) + (h2(i, 8) - .5) * .9; return { i, k, x, z }; }
  const k = Math.floor(i / TER.per), c = i % TER.per, x = TER.x0 + 6 + c * 10.1 + (h2(i, 3) - .5) * 1.4, z = TER.z - (level(k) + .38) * TER.step + bend(x) + (h2(i, 8) - .5) * .9;
  return { i, k, x, z };
}

/* ---- the road: winds gracefully from the hilltop village, past the spacious quinta, down through the valley and over the iron bridge ---- */
const WAY = L ? L.way : [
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
  if (!l) { const cx = (i + .5) * CELL, cz = (j + .5) * CELL, ds = []; let m = 1e9; for (let k = 0; k < ROAD.length - 1; k++) { const d = off(ROAD[k], ROAD[k + 1], cx, cz); ds.push(d); m = Math.min(m, d); } l = []; ds.forEach((d, k) => { if (d <= m + CELL * 1.42) l.push(k); }); cells.set(key, l); }
  let best = 1e9, at = 0, k = 0; for (let i = 0; i < l.length; i++) { const c = l[i], d = off(ROAD[c], ROAD[c + 1], x, z); if (d < best) { best = d; at = offT; k = c; } } return { d: best, k, t: at };
}
export const along = (x, z) => { const q = nearRoad(x, z); return LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t; };
export const STOP = { market: along(...by("village", -88, -116)), load: along(-2, -80.5), stable: along(18, -78.5), own: along(34, -76), mill: along(...by("mill", 58, 26.2)), coop: along(...by("coop", 88, 13.5)), super: along(...by("super", 136, 11.5)), city: along(...by("city", 206, 12.5)), health: along(...by("city", 243, 13)) };
/* the city on the far bank: a wide flat place [middle x, z, half width, half depth, height], the avenue runs through it and one street goes round the middle blocks */
export const CITY = by("city", 300, 10, 100, 62, 6.8), END = LEN[LEN.length - 1];
/* where robots and drones stand and charge, behind the shed */
export const pad = i => [9.4 + i % 2 * 2.4, -100.6 - Math.floor(i / 2) * 2.3];
export const inWest = (x, z, m = 1) => Math.hypot((x - WEST[0]) / (WEST[2] * m), (z - WEST[1]) / (WEST[3] * m)) < 1;
export const inCity = (x, z, m = 1) => Math.hypot((x - CITY[0]) / (CITY[2] * m), (z - CITY[1]) / (CITY[3] * m)) < 1;
export const STREET = (() => { const [x0, z0, x1, z1, r] = [...by("city", 262, -34), ...by("city", 338, 50), 9], p = []; for (const [x, z, a] of [[x1 - r, z0 + r, -1.5708], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1.5708], [x0 + r, z0 + r, 3.1416]]) for (let k = 0; k <= 6; k++) p.push([x + Math.cos(a + k * .2618) * r, z + Math.sin(a + k * .2618) * r]); p.push(p[0]); return p; })();
/* the west end of the village: the lane goes on from the square to the tool shop and the paddock [middle x, z, half width, half depth, height] */
const HIGH = L ? L.top : 41.2;
export const WEST = by("village", -181, -121, 40, 31, HIGH), VLANE = [[-119, -114], [-134, -114.2], [-150, -115], [-166, -117], [-182, -119], [-200, -120]].map(q => by("village", ...q));
const streetD = (x, z) => { const [cx, cz] = MOVE.city, [vx, vz] = MOVE.village, l = x > 250 + cx && x < 350 + cx && z > -46 + cz && z < 62 + cz ? STREET : x > -212 + vx && x < -116 + vx && z > -132 + vz && z < -102 + vz ? VLANE : null; let m = 1e9; if (l) for (let i = 1; i < l.length; i++) m = Math.min(m, off(l[i - 1], l[i], x, z)); return m; };
export const onRoad = (x, z) => { const q = nearRoad(x, z), d = streetD(x, z); return d < q.d ? { ...q, d, street: 1 } : q; };
/* the mountain road is wider: this much more on each side, s metres along */
const M0 = along(...by("village", -60, -114)), M1 = along(...by("mill", 43, 20));
/* the iron bridge and the last metres before it are broad enough for two lorries side by side: BROAD more on each side, broad(s) says how much of that there is (0 to 1) */
export const BROAD = 1.6; export const MB = along(...BRIDGE); export const broad = s => 1 - ramp(17, 29, Math.abs(s - MB));
export const wide = s => .85 * ramp(M0, M0 + 14, s) * (1 - ramp(M1, M1 + 9, s)) + BROAD * broad(s);
/* how far from the middle whoever drives keeps to the right: d on the valley road, further out on the bridge, so that two can pass */
export const keep = (s, d = .75) => d + .95 * broad(s);
/* what you stand on: the ground, or the road where there is one */
export function ground(x, z) { const q = nearRoad(x, z), h = height(x, z); const w = q.d > 4.1 ? 0 : wide(LEN[q.k] + (LEN[q.k + 1] - LEN[q.k]) * q.t); if (q.d > 2.4 + w) return q.d > 3.2 && streetD(x, z) < 2.4 ? h + .08 : h; const a = ROAD[q.k], b = ROAD[q.k + 1]; return Math.max(h, a[2] + (b[2] - a[2]) * q.t + .1); }
/* where feet and wheels stand: ground(), but beside the roads exactly as the land is drawn. Its triangles are a metre and a half wide, so that on a bumpy slope they lie up to 15 cm beside height(): boots sank in or stood in the air. world.js puts in seen.y */
export const seen = { y: null };
export function foot(x, z) { const g = ground(x, z); if (!seen.y) return g; const d = seen.y(x, z) - g, a = Math.abs(d); if (!(a > .004 && a < .5)) return g; const q = onRoad(x, z), w = q.street || q.d > 4.6 + BROAD ? 0 : wide(along(x, z)); let k = (1 - ramp(.25, .5, a)) * ramp(2.7 + w, 3.4 + w, q.d); if (z < TER.z + 2) k *= ramp(2.4, 3, Math.abs(x - LANE)); return g + d * k; }

/* ---- flat places: centre, size, height. The second one is where the mill used to stand, now a meadow by the river; the last one is the mill's yard, cut into the foot of the hill.
   It only shapes the ground on the spot and is left out of the grid of a grown valley, so that valleys people already play in stay as they are ---- */
export const TOP = [VIL[0] + 74, VIL[1] - 6, 48, HIGH];
export const FLAT = [[...inY(8, -11), 29, 38.0], by("mill", 48, 36, 15, 6.0), by("coop", 88, 3, 18, 7.3, 2.0), by("super", 136, 1, 19, 7.5), by("city", 210, 9, 25, 6.8), by("mill", 57, 17, 12.5, 6.5, 1.65)];
/* every place you use stands on the north side of its road with its door to the south, onto the road, so that it looks at you in the view from above, where north is always up (Samuel, 2026-12-23) */
export const PLACE = {
  board: inY(-4.6, -5.4),
  load: inY(-14, -1), house: inY(6, -13), stable: inY(21, -8), shed: inY(-7, -17), own: inY(25, -19),
  mill: by("mill", 57, 15.5), coop: by("coop", 88, 3), super: by("super", 138, 1), city: by("city", 208, 4),
  blue: inV(88, -15), school: inV(103, -15), shop: inV(62, -1.5), family: inV(110, -2), manor: inV(86, -33),
  tavern: inV(60, -13), market: inV(76, 0), garage: inV(40.2, -1.3), hall: inV(81, -8), bank: inV(49, -1.5),
  stand: by("city", 283, .4), tools: by("village", -168, -128), tech: by("city", 322, .6), cafe: by("city", 307, .6), health: by("city", 243, 6.4)
};
/* the row of your own shops along the road before the bridge: nothing else stands or grows here, nor between it and the camera, which always looks north (Samuel, 27 December 2026: "a building is blocking it") */
export const SHOPS = (x, z) => Math.abs(x - PLACE.super[0] + 7) < 39 && z > PLACE.super[1] - 24 && z < PLACE.super[1] + 26;

/* the other bank: sweeping terraced vineyards, white hamlets and the riverside railway */
export const RAIL = 19, SOUTH = L ? L.south : [[-85, 124, 20], [28, 130, 22], [126, 118, 18]], QUINTA = L ? L.quinta : [-152, 122], EAST = L ? L.eastEnd : 156; /* where the south bank ends: there the river turns north */
export const southern = (x, z) => z > riverZ(x) && x < EAST;
const riverX = z => { for (let i = 10; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (z >= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } return 204; };
export function riverZ(x) { for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i]; if (b[0] > a[0] && x >= a[0] && x < b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (b[0] <= a[0]) break; } return 240; }
/* long spurs and shallow valleys instead of single round bumps: the hills are bent by slower noise, with smaller folds on top */
function folds(x, z) {
  const u = x + 34 * (noise(x * .011 + 31, z * .011) - .5), v = z + 34 * (noise(x * .011, z * .011 + 57) - .5);
  const r = 1 - Math.abs(noise(u * .021 + 13, v * .021 + 2) * 2 - 1);
  return .5 * noise(u * .014 + 9, v * .014 + 4) + .3 * r + .14 * noise(u * .045, v * .045 + 7) + .06 * noise(x * .1, z * .1 + 30);
}
function rawSouth(x, z, d) { const n = folds(x + 400, z), m = noise(x * .07, z * .07 + 30) * .5 + .25; return 1.2 + 38 * Math.pow(clamp((d - 10) / 112, 0, 1.25), 1.1) * (.65 + n * .75) + (m - .5) * 2 * ramp(16, 46, d); }
const RV = L ? [] : ROAD.map(q => riverAt(q[0], q[1])), MT = L ? [] : ROAD.map((q, i) => ramp(M0 - 10, M0 + 20, LEN[i]) * (1 - ramp(M1 - 4, M1 + 26, LEN[i])));
function shelf(x, z, h, d, near) {
  /* every piece of the road within reach has a say, the nearest one by far the most, so that nothing jumps between two bends */
  let W = 0, hi = 0, lo = 0, on = 0; for (let i = 0; i < ROAD.length; i += 2) { const q = ROAD[i], e = Math.hypot(x - q[0], z - q[1]); if (e > near.d * 2.2 + 12) continue; const w = Math.pow(e + 1, -5), down = clamp((RV[i] - d) / Math.max(e, 1), -1, 1), f = Math.max(0, e - 4.2); W += w; on += w * MT[i];
    hi += w * (q[2] + (down > 0 ? .16 - .46 * ramp(0, .55, down) : .16 + .4 * ramp(0, .8, -down)) * Math.min(f, 34) + Math.max(0, f - 34) * .5); lo += w * (q[2] - .5 * f); }
  if (!W) return h; hi /= W; lo /= W; on = on / W * (1 - ramp(52, 74, near.d)); const s = 3, soft = (a, b) => { const k = Math.max(0, s - Math.abs(a - b)) / s; return Math.min(a, b) - k * k * s * .25; };
  const t = -soft(-soft(h, hi), -lo); return h + (t - h) * on;
}
function first(x, z) { /* the first valley */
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

/* ---- a valley grown from a number. First the bare hills: spurs and ravines that run down to the river, higher the further you go, and the wide flat bank by the city.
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
  const rv = river(x, z), a = RIVER[rv.k], b = RIVER[rv.k + 1], d = rv.d, over = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0, X = x + L.drift[0], Z = z + L.drift[1];
  /* spurs run down to the river, so everything is longer from north to south than from east to west, and bent a little */
  const u = X + 60 * (noise(X * .012 + 31, Z * .012) - .5) + 16 * (noise(X * .035, Z * .035 + 11) - .5), v = Z + 40 * (noise(X * .012, Z * .012 + 57) - .5);
  const big = Math.abs(noise(u * .0165 + 13, v * .0062 + 2) * 2 - 1), side = Math.abs(noise(u * .034 + 40, v * .015 + 9) * 2 - 1), broad = noise(u * .009 + 4, v * .009 + 8);
  const up = clamp((d - 12) / 122, 0, 1), dry = flow(16, 60, d), hollow = 1 - dry * (.42 * (1 - flow(-.1, .9, big)) + .2 * (1 - flow(-.1, .8, side)));
  let h = 1.6 + (46 * Math.pow(up, 1.02) * (.62 + .55 * broad) + 9 * flow(150, 250, d) * broad) * hollow; h += (noise(X * .06, Z * .06 + 30) - .5) * 3 * flow(14, 44, d);
  if (over) { const cx = CITY[0], cz = CITY[1], e = x - cx, q = Math.hypot((e > 0 ? e * .35 : e) / 116, (z - cz) / (z > cz ? 74 : 96)) + .5 * (noise(X * .02 + 7, Z * .02) - .5), w = 1 - flow(.98, 1.95, q); h = h * (1 - w) + (6.2 + 1.6 * noise(X * .03, Z * .03)) * w; }
  return Math.max(h, 1.6);
}
const G = L && (() => {
  const P = [], put = (x, z, h, w = 1) => P.push([x, z, h - hills(x, z), w]), disc = (x, z, rx, rz, h, s, w) => { for (let i = -Math.floor(rx / s); i * s <= rx; i++) for (let j = -Math.floor(rz / s); j * s <= rz; j++) if (Math.hypot(i * s / rx, j * s / rz) <= 1) put(x + i * s, z + j * s, h, w); };
  /* the grove and a strip around it, on the slope of the terraces */
  const low = TER.z - TER.n * TER.step, tilt = (x, z) => TER.base - .4 + clamp((TER.z - flatZ(x, z)) / TER.step, -1, TER.n) * TER.rise;
  for (let x = TER.x0 - 12; x <= LANE; x += 9) for (let f = low - 5; f <= TER.z + 4; f += 9) { const z = f + bend(Math.max(TER.x0 - 14, x)); put(x, z, tilt(x, z)); }
  /* no hole between the highest terrace and the village */
  for (let x = TER.x0 - 12; x <= LANE - 6; x += 9) for (const f of [low - 13, low - 21]) { const z = f + bend(Math.max(TER.x0 - 14, x)); if (Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) > 46 && z > TOP[1] + 20) put(x, z, f === low - 13 ? 38.2 : (38.6 + HIGH) / 2, .7); }
  for (let z = low; z < TER.z; z += 8) for (const e of [8, 17]) put(LANE + e, z, laneH(z) + .5 + e * .12, .6);
  disc(YARD[0] + 8, YARD[1] - 11, 27, 27, 38, 8, 1); disc(TOP[0], TOP[1], 54, 46, HIGH, 10, 1); disc(WEST[0], WEST[1], 39, 30, HIGH, 10, 1); disc(CITY[0], CITY[1], 100, 62, CITY[4], 14, 1);
  for (const f of FLAT.slice(1, 5)) disc(f[0], f[1], f[2], f[2], f[3], 7, 1);
  SOUTH.forEach((f, i) => { for (let a = 0; a < 6.2; a += .7) for (const r of [.3, .65, 1]) { const z = f[1] + Math.sin(a) * f[2] * r; put(f[0] + Math.cos(a) * f[2] * r, z, L.southUp[i] + (z - f[1]) * .11); } }); disc(QUINTA[0] - 4, QUINTA[1] + 2, 14, 9, 14, 6, 1);
  for (let s = 0; s < END; s += 3) { const q = road(s); put(q.x, q.z, q.h, s < STOP.mill ? 1.3 : .8); }
  /* how far the ground has to go up or down, on wide squares */
  const n = Math.ceil((GN * MESH) / WIDE) + 4, m = Math.ceil((GM * MESH) / WIDE) + 4, D = new Float32Array(n * m), free = Math.pow(46, -4);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = GX + i * WIDE, z = GZ + j * WIDE; let a = 0, b = free; for (const p of P) { const e = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z) + 20, w = p[3] / (e * e); a += w * p[2]; b += w; } D[j * n + i] = a / b; }
  const g = new Float32Array(GN * GM); for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) { const x = GX + i * MESH, z = GZ + j * MESH; g[j * GN + i] = hills(x, z) + read(D, WIDE, n, m, x, z); } return g;
})();
function grown(x, z) {
  const d = river(x, z).d, r = nearRoad(x, z), n = noise(x * .11 + L.drift[0], z * .11); let h = read(G, MESH, GN, GM, x, z) + (n - .5) * .9 * flow(6, 16, r.d) * flow(14, 30, d);
  const to = (q, a, b, y) => { if (q < b) { const w = 1 - flow(a, b, q); h = h * (1 - w) + y * w; } };
  if (d < 27 && southern(x, z)) to(d, 21, 27, 3.4);
  if (x < 0 && z < -40) { to(Math.hypot((x - TOP[0]) / 1.18, z - TOP[1]) / TOP[2], .96, 1.3, HIGH); to(Math.hypot((x - WEST[0]) / WEST[2], (z - WEST[1]) / WEST[3]), 1, 1.35, HIGH); }
  if (x > 160) to(Math.hypot((x - CITY[0]) / CITY[2], (z - CITY[1]) / CITY[3]), 1, 1.3, CITY[4]);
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
export const height = L ? grown : first;
