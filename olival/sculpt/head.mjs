import * as S from "./sc.mjs"; const { smin, smax, ball, ell, cap, line, clamp, lerp, ss, bell, abs, sin, cos, max, min, len, rot } = S;
/* a head in centimetres, in the place where the game has it: eyes at y 172.7, chin near 161. Few, big, round shapes: large eyes, soft cheeks, a clear nose, a simple smile (Samuel, 24 Dec: no uncanny valley). q: fem, jaw, nose, old, kid */
export const EY = [3.75, 172.7, 6.0, 2.42];
export const squash = q => (q.fem || 0) * .1 + (q.kid || 0) * .24, eye = q => [EY[0], EY[1], EY[2], EY[3] + (q.fem || 0) * .1 + (q.kid || 0) * .22];
/* the line between the lips, and how wide the mouth is */
export const MW = 2.55, mouth = x => 166.2 + .075 * x * x;
/* how far the lids are open above and below the middle of the eye, a: 0 at the nose, 1 outside */
export const lids = q => { const f = q.fem || 0, K = q.kid || 0, o = q.old || 0; return a => [(1.36 + f * .14 + K * .24 - o * .26) * Math.pow(max(0, sin(Math.PI * Math.pow(a, .88))), .62) - .1 * o * a + .12 * f * a, -(1.24 + K * .14 - o * .1) * Math.pow(max(0, sin(Math.PI * a)), .7)]; };
export function head(q = {}) {
  const f = q.fem || 0, K = q.kid || 0, J = (q.jaw ?? 1) - f * 1.1 - K * 1.3, N = q.nose ?? (f ? .55 : 1) - K * .45, o = q.old || 0, [ex, ey, ez, er] = eye(q), sq = squash(q), LID = lids(q);
  const helix = line([[7.95, 174.6, -.3, .42], [8.75, 175.7, -.9, .48], [9.35, 176.0, -1.9, .5], [9.6, 175.2, -2.9, .5], [9.4, 173.6, -3.2, .46], [8.85, 171.7, -2.7, .46], [8.15, 170.3, -1.65, .55], [7.6, 169.8, -1.0, .5]]);
  return (X, y, z) => {
    let x = abs(X); const yy = y; if (y < 172) y = 172 - (172 - y) * (1 + sq * ss(172, 169, y));
    let d = ell(x, y, z, 0, 176.6, -1.3, 7.95, 8.8, 9.3); /* skull */
    d = smin(d, ell(x, y, z, 0, 173.2, 1.6, 7.35, 8.6, 7.0), 3.5); /* forehead and face */
    d = smin(d, ell(x, y, z, 0, 167.6, 2.3, 5.75 + .45 * J, 6.0, 6.35), 5); /* lower face */
    d = smin(d, ell(x, y, z, 3.55, 168.9 + f * .3, 4.5, 3.15 + f * .1 + K * .3, 2.9 + K * .3, 3.5 + K * .2), 4); /* cheek */
    d = smin(d, ball(x, y, z, 3.9 + .55 * J, 165.6 + f * .8, 1.2, 1.7 + .5 * J), 5); /* corner of the jaw */
    d = smin(d, ell(x, y, z, 0, 163.3 + f * .5 + K * .5, 5.9 - f * .1 - K * .3, 2.5 + J * .45, 1.9, 2.2), 3.5); /* chin */
    d = smin(d, cap(x, y, z, 0, 150, -2.4, 0, 168, -1.0, 4.9 - f * 1.1 - K * 1.0, 4.5 - f * .9 - K * .8), 3); /* neck */
    if (!q.noear) d = smin(d, ell(x, y, z, 0, 141, -1.0, 14, 11, 8.7), 5);
    d = smin(d, cap(x, y, z, 1.2, 176.1, 7.3, 5.2, 176.2, 5.0, .8 + .2 * J, .6), 3); /* brow */
    d = smax(d, -ell(x, y, z, ex + .15, ey + .1, ez + 3.6, 3.1, 2.3, 1.5), 2.2); /* a shallow bowl for the eye */
    /* nose: a soft bridge and a round tip */
    const tip = 169.5 + f * .25 + K * .2, k = .62 + .38 * N, tz = 9.9 + N * 1.15;
    let n = cap(x, y, z, 0, 174.6, 6.6, 0, tip + .4, tz - 1.1, .75, .95 * k);
    n = smin(n, ell(x, y, z, 0, tip, tz - .55, 1.42 * k, 1.22 * k, 1.35 * k), 1.6); n = smin(n, ell(x, y, z, 1.35 * k, tip - .28, tz - 1.55, .85 * k, .8 * k, 1.15 * k), .9);
    n = smax(n, -ell(x, y, z, .7 * k, tip - 1.38 * k, tz - 1.15, .3, .34, .42), .5); d = smin(d, n, 1.7);
    /* mouth: a soft muzzle, a fuller lower lip, one clean line that goes up at the ends */
    d = smin(d, ell(x, y, z, 0, 166.3, 5.6, 3.5, 2.7, 3.25), 3); d = smin(d, cap(x, y, z, 0, 165.45, 8.35, 1.25, 165.6, 8.0, .42 + f * .16, .3 + f * .1), 1.2); if (f) d = smin(d, cap(x, y, z, .35, 166.75, 8.7, 1.3, 166.72, 8.2, .24, .14), .9);
    d = smax(d, -max(abs(y - mouth(x)) - .15 * ss(MW, MW - .7, x), x - MW, 5 - z), .22);
    d = smax(d, -ball(x, y, z, MW + .25, mouth(MW) + .05, 8.45, .2), 1.7); /* the corner */
    /* lids: a shell around the ball with a wide opening */
    const u = x - ex, v = y - ey, w = z - ez, r = len(u, v, w), a = clamp((u + er) / (2 * er)), [up, dn] = LID(a), open = min(up - v, v - dn), inside = min(open * .9, u + er * .97, er * .97 - u);
    d = smin(d, max(r - er - .24, -w - .2), 1.7);
    d = smin(d, max(abs(v - up - .2) - .16, abs(r - er - .3) - .1, abs(u) - er * .92, -w), .55); /* the edge above */
    d = smax(d, -max(-inside, r - er - 2.2, -w), .14); d = smax(d, -(r - er - .09), .06);
    if (o) { d = smax(d, -cap(x, y, z, 2.35, 169.0, 9.0, 4.05, 166.4, 7.4, .12 * o, .2 * o), 1.7); d = smin(d, ell(x, y, z, 3.7, 169.7, 6.6, 1.5, .6, 1.3), 1.6 * o); d = smin(d, ell(x, y, z, 3.8, 164.9, 4.8, 1.7, 1.7, 1.8), 1 + 2.5 * o); }
    /* ear */
    if (x > 5 && !q.noear) { const [a, b] = rot(x - 8.0, z + 1.5, -.5), yr = y - 173.1; let e = ell(a, yr, b, .35, 0, 0, .62, 3.1, 1.95); e = smax(e, -ell(a, yr, b, 1.0, .35, .15, .75, 1.75, 1.0), .5); e = smin(e, helix(x, y, z), .45); e = smin(e, ball(x, y, z, 7.9, 170.2, -.9, .75), .7); d = smin(d, e, .9); }
    return d * .9;
  };
}
