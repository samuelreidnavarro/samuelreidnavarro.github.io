"""The donkey (Samuel, 31 December 2026: "the character model for the donkey needs to be in the same low polygon style as the humans"). Bones and how it moves: ../../donkey.js; the numbers of the joints here and there must agree."""
from thing import *
COAT, BACK, PALE, DARK, MANE, HOOF = "#94877a", "#7d7165", "#d9ccb8", "#54483f", "#4a3f37", "#40372f"
POLL, HA = (0, 195., 106.), 2.42; cH, sH = np.cos(HA), np.sin(HA)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def head(x, s, j): x, s, j = np.broadcast_arrays(np.asarray(x, float), s, j); return np.stack([x, POLL[1] + s * cH - j * sH, POLL[2] + s * sH + j * cH], -1)
def headAt(P): a, b = P[:, 1] - POLL[1], P[:, 2] - POLL[2]; return a * cH + b * sH, -a * sH + b * cH
neckAt = lambda P: ((P[:, 1] - 132) * .7923 + (P[:, 2] - 57) * .6101) / 77

def flesh(P):
    X = np.abs(P[:, 0]); Q = np.column_stack([X, P[:, 1:]]); N = Q * V(1.45, 1, 1)
    d = smin(ell(P, (0, 115, 22), (26, 30, 44)), ell(P, (0, 112, -14), (31, 29, 46)), 12); d = smin(d, ell(P, (0, 120, -52), (27, 27, 34)), 12)
    d = smin(d, ell(P, (0, 136, 34), (13, 16, 26)), 12)                                                      # withers
    d = smin(d, cone(N, (0, 124, 56), (0, 186, 96), 24, 15.5) / 1.2, 13)
    f = smin(ell(Q, (17, 108, 47), (11, 27, 18)), cone(Q, (16.5, 96, 49), (16.5, 60, 50.5), 10.5, 7), 8); f = smin(f, ell(Q, (16.5, 57, 51), (6.9, 8, 7.4)), 3); f = smin(f, cone(Q, (16.5, 54, 50), (16.5, 22, 50), 6.4, 5.5), 3); f = smin(f, cone(Q, (16.5, 19, 50), (16.5, 8, 54), 6.2, 6.4), 3)
    h = smin(ell(Q, (17, 106, -54), (13.5, 29, 24)), cone(Q, (17.5, 92, -56), (17, 62, -73), 14, 7), 8); h = smin(h, ell(Q, (17, 59, -75), (6.4, 8.5, 8)), 3); h = smin(h, cone(Q, (17, 56, -75.5), (17, 22, -70.5), 6.7, 5.7), 3); h = smin(h, cone(Q, (17, 19, -70), (17, 8, -66), 6.4, 6.6), 3)
    d = smin(d, f, 7); d = smin(d, h, 7); return np.maximum(d, 7 - P[:, 1])
def coat(c, n):
    X, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]; out = n[:, 0] * np.sign(c[:, 0]); K = np.tile(rgb(COAT), (len(c), 1)); m = lambda col, k: np.where(True, K + (rgb(col) - K) * np.clip(k, 0, 1)[:, None], 0)
    K = m(BACK, .8 * ss(.3, .9, n[:, 1]) * ss(100, 120, y)); K = m(PALE, .95 * ss(-.35, -.7, n[:, 1]) * ss(120, 106, y) * ss(62, 45, z)); K = m(PALE, .55 * ss(90, 76, y) * ss(.2, -.4, out)); K = m(DARK, .75 * ((X < 5) & (y > 128) & (n[:, 1] > .5))); K = m(DARK, .7 * (np.abs(z - 40 + .1 * (y - 140)) < 5) * ss(112, 118, y))
    K = m(DARK, .55 * ss(30, 18, y)); K = m(PALE, .6 * ((neckAt(c) > .15) & (n[:, 2] - n[:, 1] > .9))); return K
def wLeg(p):
    x, y, z = p; X = abs(x); f = z > 0; u = 7 + (0 if f else 6) + (3 if x > 0 else 0); jy = 56 if f else 58.5; top = ss(130, 97, y); w = ss(30 if f else 36, 15, abs(z - (49 if f else -54))) * ss(3, 11, X); w = w + (1 - w) * (1 - ss(80, 96, y)); top = top * w; h = ss(18.5, 13.5, y); k = ss(jy - 6.5, jy + 6.5, y); return [(u + 2, top * h), (u + 1, top * (1 - h) * (1 - k)), (u, top * (1 - h) * k), (0, 1 - top)]
def wNeck(p):
    P = V(*p)[None]; n = float(ss(-.1, .46, neckAt(P))[0] * ss(110, 142, p[1])); return [(1, n), (0, 1 - n)]
wBody = lambda v: [[q for q in ((wNeck(p) if p[2] > 40 and p[1] > 118 or p[2] > 70 else wLeg(p))) if q[1] > .004] for p in v]
wNecks = lambda v: [wNeck(p) for p in v]

def build(pack=True):
    D = Thing(5); hd = dict(bone=2)
    v, t = carve(flesh, (0, 5, -92), (36, 206, 116), 2.); size = lambda P: 7.2 + 6.5 * ss(70, 104, P[:, 1]) * ss(104, 84, P[:, 2]) - 1.5 * ss(26, 12, P[:, 1]); v, t = even(v, t, size, sym=True, seed=4, rounds=16); D.add((v, t), coat, wBody, .04, name="body", keep=1.4)
    # ---- head: rings from the poll to the nose, half a ring each: (x, j)
    R = [(-5, [(0, -8), (6, -7.5), (9, -1), (8, 8), (5, 14), (0, 15)]), (7, [(0, -12.5), (7.5, -11), (11.6, -4.5), (11.8, 7), (7.4, 18.5), (0, 20)]), (13.5, [(0, -13), (8.4, -11.4), (12.6, -7), (11.8, 7.5), (7, 19.6), (0, 21)]), (22.5, [(0, -11.6), (7.6, -10.6), (11.2, -4.6), (10, 6.4), (6, 17), (0, 18)]), (33, [(0, -9.4), (5.8, -8.8), (8.6, -3.6), (8.4, 5.2), (5.2, 12.4), (0, 13.2)]), (43, [(0, -7.8), (5.2, -7.4), (7.8, -3), (7.8, 4.4), (5.2, 9), (0, 9.4)]), (50.5, [(0, -8), (6.2, -7.6), (9.4, -3), (9, 4.6), (5.8, 8.2), (0, 8.6)]), (58.5, [(0, -7.2), (6.6, -6.8), (9.8, -1.8), (8.8, 4.6), (5.6, 7.6), (0, 8)]), (63.5, [(0, -4.4), (4.8, -4), (6.8, -.6), (6, 4), (3.6, 6), (0, 6.2)])]
    full = lambda r: r + [(-x, j) for x, j in r[-2:0:-1]]; ring = lambda s, r, k=1.: np.array([head(x * k, s, (j - 1) * k + 1) for x, j in full(r)]); H = rings([ring(s, r) for s, r in R])
    def face(c, n):
        s, j = headAt(c); X = np.abs(c[:, 0]); K = np.tile(rgb(COAT), (len(c), 1)); K[(j < -6) & (s < 40)] = rgb(BACK); K[(j > 9) & (s < 44)] = mix(COAT, PALE, .6); K[s > 44] = rgb(PALE); K[(s > 46) & (j > 2)] = mix(PALE, COAT, .18); K[s > 60] = mix(PALE, "#a8958a", .45); return K
    D.add(H, face, 2, .03, name="head", keep=4)
    chin = [(47, [(0, 6.4), (4.6, 6), (6.2, 8), (4.4, 12.4), (0, 13)]), (54, [(0, 6.6), (5.4, 6.2), (6.8, 8.2), (4.8, 12.8), (0, 13.6)]), (60.5, [(0, 6.4), (4, 6.2), (5, 7.6), (3.4, 11), (0, 11.6)])]; D.add(rings([ring(s, r) for s, r in chin]), lambda c, n: np.tile(mix(PALE, COAT, .22), (len(c), 1)), 2, .03, name="chin", keep=2)
    def at(s):
        for (s0, r0), (s1, r1) in zip(R, R[1:]):
            if s0 <= s <= s1: k = (s - s0) / (s1 - s0); return [(1 - k) * V(*a) + k * V(*b) for a, b in zip(r0, r1)]
    for sd in (1, -1):
        e = head(sd * 10.2, 15.6, -5.2); out = unit(V(sd * .9, .18, .38)); bv, bt = blob(e, 3.9, 1, wob=0); bv = e + (bv - e); a = (bv[bt].mean(1) - e) @ out / 3.9
        D.add((bv, bt), lambda c, n: np.where(((c - e) @ out / 3.9)[:, None] > .86, rgb("#0f0b0a"), np.where(((c - e) @ out / 3.9)[:, None] > .5, rgb("#3a2618"), rgb("#1b1410"))), 2, 0, name="eye%d" % sd, shadow=False, keep=3)
        D.add(blob(e + out * 3.6 + V(0, 1.3, .7), .75, 0, wob=0), WHITE, 2, 0, name="spark%d" % sd, shadow=False, keep=1)
        # lids: caps on the eyeball, a heavy brown one above and a pale one below; under the upper one the lid that shuts (bone 19, slides down)
        up = unit(V(sd * -.1, .85, .1)); sv, st = blob((0, 0, 0), 1., 1, wob=0)
        def cap(r, keepf, col, b, nm):
            q = sv[st].mean(1) @ up; f = st[keepf(q)]; u, i = np.unique(f, return_inverse=True); D.add((e + sv[u] * r, i.reshape(-1, 3)), col, b, .03, name=nm + str(sd), shadow=False, keep=2)
        cap(4.75, lambda q: q > .38, BACK, 2, "brow"); cap(4.6, lambda q: q < -.42, PALE, 2, "bag"); cap(4.3, lambda q: q > .3, BACK, 19, "lid")
        D.add(rings([np.array([head(sd * 6.4, 54.4, -7.2), head(sd * 8.9, 55.8, -5.2), head(sd * 9.7, 58.6, -3.2), head(sd * 7.4, 58.8, -6.6)]), np.array([head(sd * 5.6, 55.4, -5), head(sd * 7.4, 56.6, -4), head(sd * 7.8, 58, -2.4), head(sd * 6.2, 58, -4.8)])]), "#2b221f", 2, 0, name="nostril%d" % sd, shadow=False, keep=1)
        # ears: an open leaf, pale inside, dark rim and tip
        B = V(sd * 6.4, 201, 101.5); L = [(0, 4., 3.8, 0), (9, 6.6, 4.8, 2.6), (20, 7.8, 4.6, 3.6), (31, 6.2, 3.4, 2.8), (39, 3., 1.8, 1.2)]; E = []
        for q, w, d, hol in L: o = B + V(sd * (q * .34 + q * q * .003), q, 1.5 + q * .07 - .0035 * q * q); fr = unit(V(sd * .35, 0, 1)); si = unit(np.cross((0, 1., 0), fr)) ; E.append(np.array([o + si * w, o + fr * -d * .6 + si * w * .55, o - fr * d, o + fr * -d * .6 - si * w * .55, o - si * w, o - fr * (hol * .55 - d * .1)]))
        tip = B + V(sd * (45 * .34 + 45 * 45 * .003), 46, 1.5 + 45 * .07 - 7); E.append(np.array([tip] * 6) + (E[-1] - E[-1].mean(0)) * .08)
        D.add(rings(E), lambda c, n: np.where((c[:, 1] > 236)[:, None], rgb(DARK), np.where(((n @ unit(V(sd * .35, 0, 1))) > .35)[:, None], mix(PALE, "#c9a58e", .35), rgb(BACK))), 3 if sd < 0 else 4, .03, name="ear%d" % sd, keep=3)
    # ---- mane: upright tufts from the poll to the withers, and a forelock
    crest = lambda k: V(0, 0, 0) + np.array([(1 - k) ** 2 * V(0, 202, 98) + 2 * k * (1 - k) * V(0, 178, 72) + k * k * V(0, 150.5, 50)])[0]
    for i in range(8):
        k = i / 7.6; p = crest(k); u = unit(V(0, .74, -.67)); a = unit(V(0, .6, .8)); h = 9.6 - 4.2 * abs(k - .35) * 1.6; b = [p - u * 5 + a * 5, p - u * 5 - a * 5.6]; w = 2.7
        D.add(rings([np.array([b[0], (b[0] + b[1]) / 2 + V(w, 0, 0), b[1], (b[0] + b[1]) / 2 - V(w, 0, 0)]), np.array([p + a * 4.6 + u * h * .55, p + V(w * .8, 0, 0) + u * h * .5, p - a * 5.4 + u * h * .4, p - V(w * .8, 0, 0) + u * h * .5]), np.array([p - a * 1 + u * h, p - a * 1.6 + V(.6, 0, 0) + u * h * .95, p - a * 4.4 + u * h * .82, p - a * 1.6 - V(.6, 0, 0) + u * h * .95])]), MANE if i % 2 else "#574a40", wNecks if i > 1 else 2, .05, name="mane%d" % i, keep=1.2)
    for x, l in ((-2.6, 13), (0, 17), (2.6, 14)): D.add(lock([head(x, -4, -9), head(x * 1.3, 4, -15), head(x * 1.6, 4 + l * .6, -14.2), head(x * 1.5, 4 + l, -12.6)], [2.2, 2.8, 2, .3], [1.6, 2, 1.4, .3], head(0, 0, -1) - head(0, 0, 0)), MANE, 2, .05, name="lock%d" % x, keep=1)
    # ---- tail
    wT = lambda v: [[(0, 1 - a), (5, a * (1 - b)), (6, a * b)] for y in v[:, 1] for a, b in [(float(ss(152, 141, y)), float(ss(108, 97, y)))]]
    D.add(rings([np.array([(np.cos(q) * r, y + .4 * np.sin(q) * r, z + np.sin(q) * r) for q in np.arange(5) / 5 * 6.2832 + .3]) for y, z, r in ((143, -72, 5.4), (137, -88, 4.4), (118, -96, 3.), (100, -98, 2.6))]), COAT, wT, .03, name="tail", keep=1.5)
    for i, (x, z) in enumerate(((0, 1.6), (1.7, -1), (-1.7, -1))): D.add(lock([(x * .5, 104, -98 + z * .5), (x * 1.3, 92, -99.5 + z * 1.4), (x * 1.5, 78, -100 + z * 1.6), (x, 64 + 3 * i, -99 + z)], [2., 3.4, 3.2, .4], [1.8, 2.8, 2.6, .4], (x, 0, z)), MANE, wT, .05, name="tuft%d" % i, keep=1.5)
    # ---- hoofs
    for f, zc, b in ((1, 54.5, 9), (0, -65.5, 15)):
        for sd in (1, -1):
            xc = sd * (16.5 if f else 17); q = np.array([(5.4, 7), (7, 2), (6.4, -5.4), (-6.4, -5.4), (-7, 2), (-5.4, 7)]); hoof = [np.array([(xc + x * k, y, zc + dz + z * k) for x, z in q]) for y, k, dz in ((0, 1.14, 1.8), (2, 1.13, 1.6), (9.4, .98, 0), (12, .9, -.8))]
            D.add(rings(hoof), lambda c, n: np.where((c[:, 1] > 9)[:, None], rgb(DARK), rgb(HOOF)), b + (3 if sd > 0 else 0), .05, name="hoof%d%d" % (f, sd), keep=1.5)
    # ---- halter: bands that follow the head
    def band(s0, s1, k, col, nm):
        A, B = ([(1 + k / 9) * V(x, 0) + V(0, (j - 1) * (1 + k / 9) + 1) for x, j in full([tuple(p) for p in at(s)])] for s in (s0, s1)); r = len(A); In = [[head(p[0] * .9, s, (p[1] - 1) * .9 + 1) for p in Q] for Q, s in ((A, s0), (B, s1))]; Ou = [[head(p[0], s, p[1]) for p in Q] for Q, s in ((A, s0), (B, s1))]; D.add(rings([np.array(In[0]), np.array(Ou[0]), np.array(Ou[1]), np.array(In[1])]), col, 2, .03, name=nm, keep=1)
    if pack:
        band(35.5, 39.3, .75, RED, "nose"); band(-1.6, 1.8, .9, RED, "poll")
        for sd in (1, -1):
            pts = [(1, 9.8, 4), (10, 12.4, 4.6), (22, 10.8, 3.4), (33, 9., 2.2), (37, 8.9, 1.4)]; D.add(rings([np.array([head(sd * (x - 1), s, j - 1.5), head(sd * (x + .7), s, j - 1.5), head(sd * (x + .7), s, j + 1.5), head(sd * (x - 1), s, j + 1.5)]) for s, x, j in pts]), RED, 2, .03, name="cheek%d" % sd, keep=.8); D.add(lathe([(2.3, -.7), (2.3, .7)], 6, ax="x", at=head(sd * 9.7, 37.4, 1.4)), OCHRE, 2, .02, name="ringlet%d" % sd, keep=.5)
        # ---- blanket: laid over the back by shooting rays at the body
        tr = tree(v, t); 
        def over(z, a, lift): o = V(0, 116, z); d = V(np.sin(a), np.cos(a), 0); r = tr.far(np.array([o + d * 70]), np.array([-d]))[0]; r = 70 - (r if np.isfinite(r) else 40); return o + d * (r + lift)
        Z = [-41, -36, -25, -20, -8, -3, 9, 14, 25, 30]; AN = np.radians([-104, -84, -62, -40, -20, 0, 20, 40, 62, 84, 104]); cols = [WINE, ORANGE, CREAM, ORANGE, NAVY, ORANGE, CREAM, ORANGE, WINE]
        def dye(c, n): return np.array([rgb(cols[int(np.clip(np.searchsorted(Z, z) - 1, 0, 8))]) for z in c[:, 2]])
        D.add(sheet([[over(z, a, 2.2 + .5 * ((i * 7 + k * 5) % 3 - 1)) for k, a in enumerate(AN)] for i, z in enumerate(Z)], 1.6), dye, 0, .035, name="blanket", keep=1)
        for z0, w in ((-12, 5.),): D.add(sheet([[over(z, a, .9) for a in np.radians(np.arange(96, 266, 21))] for z in (z0, z0 + w)], 1.2), LEATHER, 0, .03, name="girth", keep=.7)
    for p in D.P: p["w"] = p["bone"](p["v"]) if callable(p["bone"]) else [[(p["bone"], 1)]] * len(p["v"]); p["v"] = warp(p["v"], p); p["bone"] = lambda v, w=p["w"]: w
    return D
HS = 1.14; SHORT = V(0, -10.5, -7.5); LOW = 14.25
def warp(v, p):
    """stockier than a real one: short legs, a short neck and a large head. The joints in donkey.js are where this puts them"""
    v = v.copy(); b = p["bone"]; headish = b in (2, 3, 4, 19) if not callable(b) else False
    if headish: v = V(*POLL) + (v - V(*POLL)) * HS + SHORT
    elif b is wNecks or b is wBody: m = (v[:, 2] > 40) & (v[:, 1] > 118) | (v[:, 2] > 70); v += (np.clip(neckAt(v), 0, 1) * m * ss(118, 135, v[:, 1]))[:, None] * SHORT
    v[:, 1] = np.where(v[:, 1] < 95, v[:, 1] * .85, v[:, 1] - LOW); return v
def basket():
    """one of the two baskets of split chestnut; the other is its mirror image. Stands at 0, hangs at (62, 52, -8)"""
    B = Thing(8); n = 9; r = [(23, 0), (26.5, 11), (28.5, 22), (29.8, 33), (30.5, 44), (30.8, 53)]
    for i in range(5):
        (a, y0), (b, y1) = r[i], r[i + 1]; B.add(lathe([(a + 1.1, y0), (b + 1.3 if i % 2 else b + .4, y1)] if i else [(a, 0), (b, y1)], n, off=.5 * (i % 2)), (WOOD3, "#a88350")[i % 2], None, .09, name="reed%d" % i)
    B.add(lathe([(24, 34), (31.2, 51.5), (33.6, 53), (33.4, 58), (31, 60), (27.6, 58), (26.6, 50), (25.4, 40), (.1, 39)], n), lambda c, m: np.where(((np.hypot(c[:, 0], c[:, 2]) < 27.5) & (c[:, 1] < 58))[:, None], rgb("#5b452c"), rgb(WOOD2)), None, .06, name="rim", keep=1.5); return B
def straps():
    S = Thing(2)
    for z in (-24, 8): S.add(sheet([[V(x, y, q) for x, y in ((-39, 100), (-36, 113), (-29, 126), (-13, 136 - .06 * abs(z)), (13, 136 - .06 * abs(z)), (29, 126), (36, 113), (39, 100))] for q in (z - 2.6, z + 2.6)], 1.8), LEATHER, None, .04, name="s%d" % z)
    return S
