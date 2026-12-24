import * as S from "./sc.mjs"; import { head, eye, lids } from "./head.mjs"; const { smin, smax, ball, ell, cap, line, clamp, lerp, ss, bell, abs, sin, cos, max, min, len, rot, spline, noise } = S;
const TAB = {
  short: [[0, 180.3], [.35, 180.6], [.62, 180.0], [.86, 178.0], [1.1, 175.8], [1.24, 172.2], [1.36, 171.6], [1.46, 174.9], [1.62, 176.9], [1.85, 175.4], [2.05, 170.6], [2.42, 167.4], [3.15, 166.4]],
  long: [[0, 180.6], [.45, 180.2], [.82, 178.4], [1.08, 175.0], [1.25, 172.2], [1.4, 172.0], [1.58, 173.6], [1.82, 172.0], [2.12, 167.4], [3.15, 164.8]],
  up: [[0, 180.6], [.5, 180.0], [.9, 178.0], [1.12, 175.2], [1.26, 173.4], [1.46, 175.2], [1.62, 176.6], [1.88, 173.6], [2.4, 169.0], [3.15, 168.2]] };
/* locks: ridges that run along the hair, chunky, no fine lines */
const locks = (c, l, k, s) => { const u = c * k + noise(c * .8 + s, l * .16, s) * 1.1, v = u - Math.floor(u); return (4 * v * (1 - v) - .5) * (.6 + .4 * noise(Math.floor(u) * 1.37, l * .12, s + 4)); };
export const hair = {
  /* swept to one side, higher in front */
  short: q => { const h = head({ ...q, noear: 1 }); return (x, y, z) => { const A = Math.atan2(x, z + 1), aa = abs(A), e = spline(TAB.short, aa)[0], d = h(x, y, z), t = ss(0, 1.8, y - e), up = ss(177, 184, y), c = x * .42 - z * .1 + 1.1 * up, l = up > .5 ? z : y; const quiff = 1.7 * bell(A - .25, .75) * ss(179.6, 182.5, y) * ss(-3, 6, z); return d - lerp(-.5, .75 + .85 * up + quiff + .55 * locks(lerp(A * 1.6, c, up), l, 2.0, 3) * t, t); }; },
  /* what a hat leaves to see */
  sides: q => { const h = head({ ...q, noear: 1 }), T = q.fem ? TAB.up : TAB.short; return (x, y, z) => { const A = Math.atan2(x, z + 1), e = spline(T, abs(A))[0], t = ss(0, 1.6, y - e); return h(x, y, z) - lerp(-.5, .62 + .35 * locks(A * 1.6, y, 2.2, 5) * t, t) * ss(183, 180, y); }; },
  ring: q => { const h = head({ ...q, noear: 1 }); return (x, y, z) => { const A = Math.atan2(x, z + 1), e = spline(TAB.short, abs(A))[0], t = ss(0, 1.6, y - e) * ss(180.2 - 1.5 * ss(1.2, 1.8, abs(A)), 177.6 - 1.2 * ss(1.2, 1.8, abs(A)), y) * ss(.95, 1.15, abs(A)); return h(x, y, z) - lerp(-.5, .8 + .4 * locks(A * 1.6, y, 2.2, 7), t); }; },
  /* middle parting, combed back into a knot */
  bun: q => { const h = head({ ...q, noear: 1 }); return (X, y, z) => { const x = abs(X), A = Math.atan2(x, z + 1), e = spline(TAB.up, A)[0], t = ss(0, 1.5, y - e), g = Math.atan2(y - 172, 9 - z); let d = h(x, y, z) - lerp(-.5, .9 + .55 * ss(178, 184, y) + .32 * locks(g * 2.2, x, 2.6, 2) * t - .5 * bell(x, .35) * ss(178, 181, y) * ss(-4, 0, z), t); const by = 177.6, bz = -12.6, b = Math.atan2(y - by, x); d = smin(d, ell(x, y, z, 0, by, bz, 3.9, 3.6, 3.1) - .3 * locks(b * 1.3 + len(x, y - by) * .45, 0, 2.2, 9), 1); return d; }; },
  /* over the shoulders */
  long: q => { const h = head({ ...q, noear: 1 }); return (X, y, z) => { const x = abs(X), A = Math.atan2(x, z + 1), e = spline(TAB.long, A)[0], t = ss(0, 1.5, y - e), up = ss(177, 184, y), lk = locks(lerp(A * 1.5, z * .3, up), y, 2.2, 6); let d = h(x, max(y, 171), z) - lerp(-.5, 1.1 + .7 * up + .42 * lk * t - .6 * bell(x, .4) * up * ss(-6, 0, z), t); d = smax(d, min(172.3 - y, z + 1.5), .8); const k = clamp((176 - y) / 24), w = 1.2 * sin(k * 5 + A * 2), rx = 9.5 + .3 * sin(k * 4) - 2.8 * k * k, rz = 9.2 - 3.4 * k, cz = -2.2 - 2.8 * k + .2 * w; let f = (len(x / rx, (z - cz) / rz) - 1) * 5.5 - .5 * lk; f = smax(f, max(152.5 + 1.0 * sin(A * 11) - y, y - 178), 2.5); f = smax(f, -ell(x, y, z, 0, 164, 6.2, 8.3, 17, 8.6), 1.2); return smin(d, f, 2.5); }; }
};
/* everything that hides inside the head is left away */
export const under = q => { const h = head({ ...q, noear: 1 }); return (x, y, z) => h(x, y, z) < -.18; };
export const face = {
  /* one bold dark edge along the upper lid, a little longer outside for women */
  lash: q => { const f = q.fem || 0, K = q.kid || 0, [ex, ey, ez, er] = eye(q), L = lids(q); return (x, y, z) => { const u = x - ex, v = y - ey, w = z - ez, r = len(u, v, w), a = clamp((u + er) / (2 * er)), up = L(a)[0], t = .07 + (.1 + f * .07) * ss(0, .6, a) + .02 * K; return max(abs(v - up - .06 - f * .12 * ss(.75, 1, a)) - t, abs(r - er - .24 - .1 * f) - .16, -u - er * .93, u - er * .93 - f * .3, -w) * .9; }; },
  /* a thick, simple brow */
  brow: q => { const h = head(q), o = q.old || 0, f = q.fem || 0, K = q.kid || 0; return (x, y, z) => { const t = (x - 1.45) / 4.7, c = clamp(t), my = 176.0 + (f ? .55 : .2) + .25 * K + 1.25 * sin(c * 2.3) - .75 * t * t, th = (f ? .36 : .68 + o * .1 - K * .22) * (1 - .85 * ss(.3, 1.05, t)) * ss(-.16, .2, t), v = y - my; return max(h(x, y, z) - .42 - o * .1 + .12 * ss(.6, 1, t), (abs(v) - th) * .85, -t * 4.7 - .15, (t - 1.02) * 4.7, 2 - z); }; },
  tache: q => { const h = head(q); return (X, y, z) => { const x = abs(X), t = x / 3.6, my = 168.05 - .95 * t * t - .1 * t, th = (.78 - .1 * bell(x, .3)) * Math.sqrt(max(.02, 1 - t * t)); return smax(h(x, max(y, 167.55), z) - .62 * (1 - .45 * t * t) - .14 * locks(x * .5 - (y - my) * .25, y, 2.6, 1), (abs(y - my) - th) * .8, .5); }; },
  beard: q => { const h = head({ ...q, noear: 1 }); return (X, y, z) => { const x = abs(X), A = Math.atan2(x, z + 1), e = spline([[0, 165.0], [.22, 165.0], [.34, 167.4], [.6, 167.8], [.95, 169.2], [1.2, 172.6], [1.36, 174.4]], A)[0], t = ss(0, 1.3, e - y) * ss(1.5, 1.3, A), dr = 1.5 * bell(x, 3.2) * ss(165, 161, y); let d = h(x, y + dr * .5, z) - lerp(-.5, .75 + dr * .6 + .32 * locks(A * 2 + .1 * y, y, 2.6, 3), t); return smax(d, 158.6 + 1.1 * ss(0, 5, x) - y + ss(6, 0, z) * 4, 1.2); }; }
};
