"""The father from the neck down, as slices with few corners, measured on Samuel's picture (31 December 2026)."""
from kit import *
TAU = 2 * np.pi
def strip(R, shift, closed_end=(False, False)):
    """a skin over slices of n corners each. shift: 0 or .5 per slice; neighbours that differ interlock like teeth, which gives the large triangles of the picture"""
    n = len(R[0]); v = np.vstack(R); t = []
    for i in range(len(R) - 1):
        for j in range(n):
            a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; t += [(a, b, d), (b, c, d)] if shift[i + 1] > shift[i] else [(a, b, c), (a, c, d)]
    for k, on in enumerate(closed_end):
        if on: o = (len(R) - 1) * n * k; t += [(o, o + j, o + j + 1)[::1 if k else -1] for j in range(1, n - 1)]
    t = np.array(t); m = n * 2; a, b, c = v[t[:m, 0]], v[t[:m, 1]], v[t[:m, 2]]; out = (np.cross(b - a, c - a) * ((a + b + c) / 3 - (R[0].mean(0) + R[1].mean(0)) / 2)).sum()
    return v, (t if out > 0 else t[:, ::-1])
def slice_(y, w, b, f, n, s, e=2.4, dy=None, bump=None, cx=0):
    """a level slice: half width w, back b, front f; e: how square"""
    a = (np.arange(n) + s) * TAU / n; S, C = np.sin(a), np.cos(a); k = (np.abs(S) ** e + np.abs(C) ** e) ** (-1 / e); m = 1 + (0 if bump is None else np.asarray(bump)); return np.stack([cx + S * k * w * m, y + 0 * a + (0 if dy is None else np.asarray(dy)), (b + f) / 2 + C * k * (f - b) / 2 * m], 1)
def tube(c, d, r, n, s, up=(0, 0, 1), flat=1, dt=None, bump=None):
    """a slice across direction d"""
    d = unit(d); w = unit(np.cross(d, up)); u = np.cross(w, d); a = (np.arange(n) + s) * TAU / n; m = 1 + (0 if bump is None else np.asarray(bump)); return np.asarray(c) + np.outer(np.cos(a) * m * r * flat, u) + np.outer(np.sin(a) * m * r, w) + np.outer(np.zeros(n) if dt is None else np.asarray(dt), d)
sym = lambda n, s, r, amp: (lambda q: np.array([q[min(j, int(n - 2 * s - j) % n)] for j in range(n)]))(r.uniform(-amp, amp, n))      # the same left and right

SH, EL, WR = V(20.3, 126.6, -1.4), V(33.4, 103, -1.0), V(40.8, 85.8, 1.6); aD = unit(EL - SH)
TOR = [(88.5, 19.4, -13.4, 13.6), (92, 20.4, -14.4, 14.9), (96.5, 21.3, -15.2, 16.0), (104, 20.7, -15.4, 16.2), (113, 20.2, -15.5, 15.7), (122, 20.0, -15.4, 14.6), (129.5, 19.2, -14.6, 12.8), (135, 16.6, -12.8, 10.6), (139.6, 11.4, -10.8, 8.4), (141.5, 8.6, -9.4, 7.0)]
def torso(r):
    R, s = [], []
    for i, (y, w, b, f) in enumerate(TOR): q = .5 * (i % 2); n = 16; soft = 1 < i < 7; R.append(slice_(y, w, b, f, n, q, 2.45, sym(n, q, r, 1.4) if soft else None, sym(n, q, r, .012) if soft else None)); s.append(q)
    for q in R[8:]: q[:, 1] -= .55 * q[:, 2] + .2                         # the neckline lies lower in front
    return strip(R, s, (False, True))
def sleeve(r):
    R, s = [], []; n = 10
    for i, (t, q, dt, bm) in enumerate(((-9, 4.2, 0, 0), (-3.5, 7.3, .2, .01), (4, 8.7, 1.2, .025), (12.5, 7.8, 1.3, .035), (18.3, 7.4, .5, .02), (18.9, 8.5, .5, .03), (21.0, 9.1, .5, .03), (22.4, 8.5, .5, .03), (22.8, 8.1, .3, .02), (23.4, 8.8, .3, .03), (25.6, 8.7, .3, .02), (26.2, 7.9, .1, 0), (25.8, 6.4, 0, 0), (20, 6.2, 0, 0))):
        h = .5 * (i % 2) if i < 9 else .5 * ((i + 1) % 2); R.append(tube(SH + aD * t, aD, q, n, h, dt=r.uniform(-dt, dt, n), bump=r.uniform(-bm, bm, n))); s.append(h)
    return strip(R, s)
# hand: hD down, hW towards the thumb, hN out of the palm
hD = unit((.05, -1, .10)); hW = unit(np.cross(np.cross(hD, unit((-.74, 0, .67))), hD)); hN = np.cross(hW, hD); hN = hN if hN[0] < 0 else -hN
def hand():
    P = lambda w, d, n: WR + (hW * w + hD * d + hN * n) * 1.13; M = []
    # forearm and palm are one skin, so that the wrist has no seam
    d = unit(WR - EL); k = lambda w, a, n, r, th: tube(P(w, a, n), hD, r * 1.13, 8, 0, up=-hN, flat=th / r); R = [tube(EL - aD * 7, aD, 5.4, 8, 0), tube(EL + d * .5, aD + d, 5.5, 8, .5), tube(EL + d * 7, d, 5.35, 8, 0, flat=.98), tube(EL + d * 13.5, d, 4.25, 8, .5, up=V(0, 0, 1) - hN * .8, flat=.9), tube(WR, d + hD, 3.55, 8, 0, up=-hN, flat=.78)]
    R += [k(.3, 4.3, .1, 4.25, 2.3), k(.2, 8.0, .25, 4.6, 2.0), k(.05, 10.9, .45, 4.1, 1.15)]; M.append(strip(R, [0, .5, 0, .5, 0, 0, 0, 0], (False, True)))
    for w, l, r, k in ((3.05, 1.0, 1.12, .18), (1.05, 1.08, 1.16, .24), (-.98, 1.02, 1.12, .3), (-2.9, .82, 1.0, .38)):
        c = np.array([w, 9.7 + .3 * (1 - abs(w - 1) / 4), .3]); R = []; q = k
        for i, (st, rr) in enumerate(((0, 1.08), (3.9, 1.06), (3.0, .98), (2.0, .86), (.55, .45))):
            c = c + np.array([.02 * w, np.cos(q), np.sin(q)]) * st * (l if i < 4 else 1); x = np.array([0, -np.sin(q), np.cos(q)]); R.append(np.array([P(*(c + np.array([1, 0, 0]) * a * r * rr + x * b * r * rr)) for a, b in ((.96, .35), (0, 1.0), (-.96, .35), (-.72, -.88), (.72, -.88))])); q += (.3, .36, .3, 0, 0)[i]
        M.append(strip(R, [0] * 5, (False, True)))
    R = []; c = np.array([2.6, 2.6, .7])
    for g, rr in (((0, 0, 0), 1.9), ((2.0, 2.7, .7), 1.75), ((1.5, 2.6, .7), 1.4), ((.5, 2.5, .45), 1.2), ((.1, 1.2, .1), .6)):
        c = c + np.array(g); d = unit(np.array(g) if any(g) else (2.0, 2.7, .7)); a = unit(np.cross(d, (0, 0, 1))); b = np.cross(a, d); R.append(np.array([P(*(c + a * np.cos(h) * rr + b * np.sin(h) * rr * .85)) for h in (np.arange(6) + .5) * TAU / 6]))
    M.append(strip(R, [0] * 5, (False, True))); return join(*M)

HIP, KN, AN = V(10.6, 84, -.4), V(13.4, 49, .8), V(14.7, 11, -2)
def hips(r):
    R, s = [], []
    for i, (y, w, b, f) in enumerate(((94.2, 20.6, -14.8, 15.4), (88, 21.0, -15.2, 15.3), (81, 21.5, -15.5, 14.5), (73.5, 17.0, -11.6, 9.6), (67.6, 6, -5, 4.2))): q = .5 * (i % 2); R.append(slice_(y, w, b, f, 16, q, 2.5, sym(16, q, r, .9) if 0 < i < 3 else None)); s.append(q)
    return strip(R, s, (False, True))
def leg(r):
    n = 10; R, s = [], []                                         # y, middle, half width, back, front, unrest up and down, in and out
    for i, (y, c, w, b, f, dy, bm) in enumerate(((84, 10.6, 10.2, -14.2, 13.9, 0, 0), (70, 11.3, 10.7, -13.6, 13.0, .8, .012), (61, 12.6, 9.7, -11.4, 11.1, 1.2, .012), (53.5, 13.4, 9.1, -10.2, 11.0, 1.2, .075), (48.5, 13.5, 8.2, -10.3, 9.4, 1.2, .075), (43, 13.9, 8.7, -9.6, 10.6, 1.4, .075), (36.5, 14.6, 7.9, -9.6, 8.8, 1.4, .075), (31.5, 14.8, 8.7, -10.6, 9.8, 1.0, .075), (27.6, 14.8, 8.1, -9.6, 8.8, .8, .05), (25.0, 14.8, 9.3, -11.2, 10.0, .5, .04), (21.6, 14.8, 7.4, -9.4, 7.7, .3, .02), (22.6, 14.8, 6.2, -8.2, 6.6, 0, 0))):
        q = .5 * (i % 2) if i > 2 else 0; R.append(slice_(y, w, b, f, n, q, 2.2, r.uniform(-dy, dy, n), r.uniform(-bm, bm, n), c)); s.append(q)
    R = [np.maximum(q, V(.35, -99, -99)) for q in R]; return strip(R, s)

# boots: fx across, fz along the foot, turned out a little
FT = np.radians(19); fx, fz = V(np.cos(FT), 0, -np.sin(FT)), V(np.sin(FT), 0, np.cos(FT)); F0 = V(14.8, 0, -2.0)
def G(x, y, z): return F0 + fx * x + V(0, y, 0) + fz * z
RIM = [(-3.0, -9.6), (-5.2, -7.8), (-5.8, -2), (-5.9, 4), (-6.7, 10.5), (-6.4, 15.6), (-4.4, 19.2), (-1.2, 20.7), (2.2, 20.5), (5.2, 18.6), (7.1, 15.0), (7.2, 10.2), (6.0, 4), (5.8, -2), (5.2, -7.8), (3.0, -9.6)]
def boot():
    M = []; shaft = [np.array([G(x * w, y, (z + 1) * (d if z > 0 else dz) - .6) for x, z in ((0, 1), (.62, .82), (1, .2), (.9, -.55), (.42, -1.05), (-.42, -1.05), (-.9, -.55), (-1, .2), (-.62, .82))]) for y, w, d, dz in ((3, 5.4, 4.6, 7.2), (9, 5.3, 4.2, 6.9), (13.5, 5.35, 3.5, 6.6), (18.5, 5.9, 3.5, 6.9), (23.6, 6.3, 3.6, 7.2), (23.6, 5.5, 3.1, 6.3), (20, 5.4, 3, 6))]
    M.append(strip(shaft, [0] * 7, (False, True)))
    foot = []
    for z, w, h, o in ((-6, 4.6, 8.5, 0), (0, 5.3, 11.6, 0), (5.0, 5.6, 11.4, .05), (9.2, 6.2, 9.5, .15), (13.6, 6.5, 8.4, .3), (17.2, 5.6, 7.0, .4), (19.6, 3.6, 4.9, .5)): foot.append(np.array([G(o + x * w, 2.6 + y * (h - 2.6), z + e * (1 if z > 15 else 0)) for x, y, e in ((.88, 0, 0), (.97, .42, .1), (.74, .8, .1), (.3, 1, 0), (-.3, 1, 0), (-.74, .8, .1), (-.97, .42, .1), (-.88, 0, 0))]))
    M.append(strip(foot, [0] * 7, (True, True))); return M
def flap():
    """the tongue folded over the instep, and the welt round the toe"""
    q = []
    for z, w, h, o in ((1.6, 5.75, 13.2, 0), (5.4, 6.05, 12.0, .05), (9.0, 6.5, 10.2, .15)): q.append(np.array([G(o + x * w, 2.6 + y * (h - 2.6), z + e) for x, y, e in ((.99, .52, -2.4), (.77, .83, -.6), (.3, 1.03, .6), (-.3, 1.03, .6), (-.77, .83, -.6), (-.99, .52, -2.4))]))
    inn = [r - V(0, 1.2, 0) for r in q]; return strip([np.vstack([a, b[::-1]]) for a, b in zip(q, inn)], [0, 0, 0], (True, True))
def sole():
    slab = lambda p, lo, hi, g=1.: strip([np.array([G(x * k, y, z * k + (1 - k) * 5) for x, z in p]) for y, k in ((lo, g), (hi, 1))], [0, 0], (True, True)); return join(slab(RIM, 1.2, 3.3), slab([q for q in RIM if q[1] <= -2], 0, 1.4), slab([q for q in RIM if q[1] >= 4], 0, 1.4, .97))

# ================= neckerchief: from its upper edge at the neck to its lower edge on the shoulders =================
def scarf(edge=None):
    from scipy.interpolate import CubicSpline
    A = np.radians([0, 22, 45, 90, 135, 180]); up = [(0, 138.0, 12.4), (3.9, 139.0, 12.1), (7.7, 142.3, 9.4), (10.4, 147.0, 1.2), (7.4, 148.9, -6.2), (0, 149.3, -8.6)]; lo = [(0, 133.0, 14.2), (5.0, 133.4, 14.6), (10.6, 136.2, 11.4), (14.4, 140.4, -.4), (10.8, 139.4, -9.4), (0, 138.9, -13.0)]
    def curve(K): K = np.array(K, float); a = np.r_[A, TAU - A[-2:0:-1], TAU]; k = np.vstack([K, K[-2:0:-1] * V(-1, 1, 1), K[:1]]); return CubicSpline(a, k, bc_type="periodic")
    U_, L_ = curve(up), curve(lo); R = []; n = 22
    if edge is not None: return U_(edge)
    for i in range(n):
        a = i * TAU / n; u, l = U_(a), L_(a); o = unit(np.cross(l - u, np.cross(V(np.sin(a), 0, np.cos(a)), V(0, 1, 0)))); o = o if o @ V(np.sin(a), .3, np.cos(a)) > 0 else -o; g = .5 + .5 * np.cos(a); k = .55 + .45 * min(1, (1 - g) * 5); c1, c2 = .30 + .10 * np.cos(a), .62 + .08 * np.cos(2 * a); f = 1 + .15 * np.cos(i * 2); q1, q2 = .5 + .5 * np.cos(a), .5 - .5 * np.cos(2 * a + .9 * np.cos(a))
        R.append(np.array([u + (l - u) * s + o * h * k for s, h in ((.0, -1.6), (.0, .0), (c1 * .5, .95 * f), (c1, .85), (c1 + .05, .95 - .65 * q1), ((c1 + c2) / 2, 1.35), (c2, 1.05), (c2 + .05, 1.15 - .65 * q2), (.86, .95 * f), (.97, .1), (.95, -1.2))]))
    R.append(R[0]); return strip(R, [0] * len(R))
