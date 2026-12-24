import * as S from "./sc.mjs"; const { smin, smax, ball, ell, cap, line, clamp, lerp, ss, bell, abs, sin, cos, max, min, len, rot } = S;
/* a head in centimetres, in the place where the game has it: eyes at y 173.4, chin near 160.5. q: fem, jaw, nose, old, kid */
export const EY = [3.45, 173.4, 6.85, 1.62];
export const squash = q => (q.fem || 0) * .17 + (q.kid || 0) * .3, eye = q => [EY[0], EY[1], EY[2], EY[3] + (q.fem || 0) * .08 + (q.kid || 0) * .26];
export function head(q = {}) {
  const f = q.fem || 0, K = q.kid || 0, J = (q.jaw ?? 1) - f * 1.3 - K * 1.9, N = q.nose ?? (f ? .62 : 1) - K * .5, o = q.old || 0, L = (q.lips ?? 1) * (1 + f * .12), [ex, ey, ez, er] = eye(q), sq = squash(q);
  const helix = line([[7.75, 175.0, -.3, .3], [8.35, 176.1, -.9, .33], [8.8, 176.4, -1.9, .34], [9.0, 175.7, -2.9, .34], [8.9, 174.2, -3.2, .32], [8.45, 172.4, -2.7, .33], [7.85, 171.1, -1.65, .4], [7.4, 170.6, -1.0, .4]]);
  const lipU = line([[0, 166.85, 9.85, .4 * L], [.7, 167.0, 9.75, .38 * L], [1.55, 166.75, 9.2, .3 * L], [2.5, 166.52, 8.3, .1]]), lipL = line([[0, 165.65, 9.5, .56 * L], [.95, 165.75, 9.3, .5 * L], [1.75, 166.05, 8.8, .32 * L], [2.45, 166.46, 8.25, .1]]);
  return (X, y, z) => {
    let x = abs(X); const yy = y; if (y < 172) y = 172 - (172 - y) * (1 + sq * ss(172, 169, y)); if (K) x /= 1 + .05 * K * bell(y - 169, 5); 
    let d = ell(x, y, z, 0, 176.9, -1.4, 7.75, 8.7, 9.3); /* skull */
    d = smin(d, ell(x, y, z, 0, 173.6, 1.9, 6.75, 9.0, 6.9), 3); /* forehead and face */
    d = smin(d, ell(x, y, z, 0, 167.9, 2.4, 5.55 + .35 * J, 6.6, 6.3), 4); /* lower face */
    d = smin(d, ball(x, y, z, 4.0 + .5 * J, 167.0 + f * .9, .2, 1.5 + .3 * J), 5); /* corner of the jaw */
    d = smin(d, cap(x, y, z, 3.9 + .45 * J, 165.9 + f * .9, 1, 1.0, 162.2 + f * .9, 6.6, 1.25, 1.25), 4); /* its edge */
    d = smin(d, ell(x, y, z, 0, 162.75 + f * .9 + K * .7, 6.95 - f * .2 - K * .5, 1.9 - f * .5 - K * .3, 1.65, 1.8 - K * .2), 3); /* chin */
    d = smin(d, cap(x, y, z, 0, 150, -2.6, 0, 168, -1.0, 5.2 - f * 1.1 - K * 1.2, 4.9 - f * .9 - K * 1.0), 3); /* neck */
    if (!q.noear) d = smin(d, ell(x, y, z, 0, 141, -1.0, 14, 11, 8.7), 5); d = smin(d, ell(x, y, z, 3.1, 169.4, 5.1, 2.95 + K * .3 + f * .1, 3.4, 3.2 + K * .3), 3.5); /* cheek */
    d = smin(d, ell(x, y, z, 4.35, 170.9 + f * .3, 5.0, 2.1, 1.35 + K * .6, 2.0), 3.5 + K); /* cheekbone */
    d = smax(d, -ell(x, y, z, 7.6 + f * .5 + K * 4, 167.0, 6.4, 1.9 - f * .3, 2.8, 3.0), 5 + f * 3); /* hollow below */
    d = smin(d, cap(x, y, z, .8, 175.85, 8.0, 4.7, 176.0, 5.9, .95 - f * .25 - K * .4, .8 - f * .15 - K * .3), 2.2 + f + K); /* brow */
    d = smax(d, -ell(x, y, z, ex + .1, ey + .1, ez + 2.55, 2.2, 1.35, 1.25), 2); /* eye socket */
    /* nose */
    const tip = 169.75 + f * .3, tz = 10.75 + (N - 1) * 2.1, bz = 9.0 + (N - 1) * 1.2;
    let n = cap(x, y, z, 0, 175.4, 7.9, 0, 172.7, bz, .72, .82); n = smin(n, cap(x, y, z, 0, 172.7, bz, 0, tip, tz, .82, 1.0 * (.7 + .3 * N) - f * .08), .9);
    n = smin(n, cap(x, y, z, 0, 171.8, 8.1, 0, 170.0, 8.6, 1.0, 1.35 * (.7 + .3 * N)), 1.6);
    n = smin(n, ell(x, y, z, 1.2 * (.7 + .3 * N) - f * .12, 169.45, 9.3, .78 * (.7 + .3 * N), .8, 1.1), .55); n = smax(n, -ell(x, y, z, .62, 168.7, 9.95, .33, .42, .6), .3);
    d = smin(d, n, 1.5);
    /* mouth: lips, the line between them and the hollows around */
    d = smin(d, ell(x, y, z, 0, 166.6, 6.2, 3.1, 2.9, 3.05), 2.6);
    d = smin(d, lipU(x, y, z), .8); d = smin(d, lipL(x, y, z), .8); d = smax(d, -cap(x, y, z, 0, 168.4, 10.2, 0, 167.5, 10.35, .3), .7);
    d = smax(d, -ell(x, y, z, 0, 164.4, 9.75, 1.8, .5, .7), 1.2);
    const my = 166.27 + .045 * x * x; d = smax(d, -max(abs(y - my) - .13 * ss(2.42, 2.0, x), x - 2.4, 6 - z), .1 );
    d = smax(d, -ball(x, y, z, 2.85, 166.5, 9.0, .42), 1);
    /* lids: a thin shell around the eye with an almond cut out */
    const u = x - ex, v = y - ey, w = z - ez, r = len(u, v, w), a = clamp((u + er) / (2 * er + .06)), up = (.8 + f * .13 + K * .3 - o * .16) * Math.pow(sin(Math.PI * Math.pow(a, .82)), .8) + .2 * a - .06, dn = -(.62 + K * .16) * Math.pow(sin(Math.PI * Math.pow(a, 1.15)), .85) + .2 * a - .06, open = min(up - v, v - dn), inside = min(open * .8, u + er, er + .06 - u);
    d = smin(d, max(r - er - .22, -w - .2), 1.5); /* lids bulge */
    d = smin(d, max(abs(v - up - .18) - .17, abs(r - er - .27) - .1, abs(u) - er - .13, -w), .5); /* the thick edge above */
    d = smax(d, -max(-inside, r - er - 1.6, -w), .1); d = smax(d, -(r - er - .09), .06);
    if (o) { d = smax(d, -cap(x, y, z, 1.9, 169.6, 9.55, 3.7, 166.0, 8.15, .1 * o, .2 * o), 1.3); d += .13 * o * bell(len(x - 3.4, (y - 172.6) * 1.0) - 1.75, .3) * ss(172.4, 171.5, y) * ss(0, 4, z); d = smin(d, ell(x, y, z, 3.6, 165.2, 5.2, 1.6, 1.7, 1.8), 1 + 2.5 * o); for (const h of [178.4, 179.8, 181.1]) d += .1 * o * bell(y - h - .25 * cos(x * .9), .28) * ss(5.5, 2.5, x) * ss(0, 4, z); }
    /* ear */
    if (x > 5 && !q.noear) { const [a, b] = rot(x - 7.7, z + 1.5, -.42); let e = ell(a, y, b, 0, 173.6, 0, .8, 2.95, 1.85); e = smax(e, -ell(x, y, z, 9.0, 173.6, -1.0, .95, 1.8, 1.0), .5); e = smin(e, helix(x, y, z), .4); e = smin(e, ball(x, y, z, 7.65, 173.2, .1, .4), .5); e = smin(e, ball(x, y, z, 7.5, 171.0, -.85, .5), .6); d = smin(d, e, .8); }
    return d;
  };
}
