"""Your own right hand through your own eyes (../../harvest/hands.js; the left one is its mirror): closed round a stick, or half open like a bowl. The stick runs through the middle along y (thumb up), the knuckles are at -x, the arm leaves towards -z and turns at the wrist (AT there)."""
from thing import *
SKIN, WARM, NAIL, SHIRT, INNER = "#e0b08c", "#d98f70", "#eec4a6", "#dacdb2", "#c4b594"; AT = V(-5.7, 0, -10.)
deg = np.pi / 180; ring = lambda a, r, y: V(np.cos(a * deg) * r, y, np.sin(a * deg) * r)
def limb(P, R, n=6, flat=.92, twist=.5):
    """a finger: mitred rings round a bent line, a blunt end"""
    P = [V(*p) for p in P]; out = []; up = V(0, 1, 0)
    for i, p in enumerate(P):
        a = unit(P[min(i + 1, len(P) - 1)] - p) if i < len(P) - 1 else unit(p - P[i - 1]); b = unit(p - P[i - 1]) if i else a; d = unit(a + b); s = unit(np.cross(d, up)); u = np.cross(s, d); k = 1 / max(.75, float(d @ b)); w = (np.arange(n) + twist) / n * 2 * np.pi
        out.append(np.array([p + s * np.cos(x) * R[i] * flat * k + u * np.sin(x) * R[i] for x in w]))
    d = unit(P[-1] - P[-2]); out.append(P[-1] + d * R[-1] * .62 + (out[-1] - P[-1]) * .55); return rings(out)
def hand(cup):
    def make():
        D = Thing(71 + cup); q = dict(jit=.035)
        # ---- four fingers
        for i, (y, s, a) in enumerate([(3.4, 1, 0), (1.12, 1.06, 3), (-1.18, 1, 0), (-3.36, .87, -8)]):
            on = lambda o, g, l, dy: o + V(np.sin(g * deg) * l, dy, np.cos(g * deg) * l); k0 = ring(152 + a, 3.75, y * 1.05)
            if cup: o1 = on(k0, 20 + i * 5, 4.3 * s, 0); o2 = on(o1, 44 + i * 5, 2.8 * s, -y * .03); o3 = on(o2, 62 + i * 5, 2. * s, -y * .03); P = [k0 - V(0, 0, 1.4), k0, o1, o2, o3]
            else: P = [ring(176 + a, 4., y * .98), k0, ring(104 + a, 3.95, y * 1.02), ring(58 + a, 3.75, y), ring(8 + a, 3.0, y * .97), ring(-46 + a, 2.6, y * .95)]
            R = np.array([1.2, 1.24, 1.12, 1.02, .82] if cup else [1.2, 1.26, 1.16, 1.12, 1.0, .82]) * s
            j = P[1]; D.add(limb(P, R), lambda c, n, j=j: np.where((np.linalg.norm(c - j, axis=1) < 1.75)[:, None], mix(SKIN, WARM, .55), rgb(SKIN)), name="finger%d" % i, **q)
            d = unit(P[-1] - P[-2]); u = unit(V(P[-1][0], 0, P[-1][2])) if not cup else unit(np.cross(d, (0, 1., 0))); b, t = block((0, 0, 0), (1.1 * s, .24, 1.1 * s), 0); s_ = V(0, 1, 0); f = unit(d - (d @ s_) * s_); m = np.array([s_, u, f]); D.add((b @ m + P[-1] - d * .22 + u * R[-1] * .84, t), NAIL, jit=.01, name="nail%d" % i, keep=1)
        # ---- palm, wrist and forearm in one piece
        W = V(-5, 0, -7.6); pal = [(ring(152, 3.5, y * 1.0), W + V(.2 * i, y * .6, 0)) for i, y in enumerate((3.3, 1.1, -1.15, -3.2))]
        def f(P):
            d = None
            for a, b in pal: e = cone(P, a, b, 1.22, 1.45); d = e if d is None else smin(d, e, 1.)
            d = smin(d, cone(P, (-2.6, -2.6, -1.2), (-4., -1.8, -6.6), 1.3, 1.6), 1.); d = smin(d, cone(P, (-4., 2.2, -6.4), (-1.9, 4.6, -4.), 1.7, 1.45), .8); Q = (P - AT) * V(1, .84, 1); d = smin(d, cone(Q, (.5, 0, 2), (0, 0, -3), 2.3, 2.15), 1.5); return smin(d, cone(Q, (0, 0, -3), (.3, 0, -25), 2.15, 3.9), 2)
        v, t = carve(f, (-14, -8, -32), (3, 8, 3), .45); v, t = even(v, t, lambda P: 1.75 + 1.5 * np.clip((-9 - P[:, 2]) / 8, 0, 1), seed=6, rounds=16)
        D.add((v, t), lambda c, n: np.where(((c[:, 2] > -5) & (n[:, 0] < -.55))[:, None], mix(SKIN, WARM, .22), rgb(SKIN)), name="palm", **q)
        # ---- thumb
        T_ = [V(-3.4, 3.2, -5.4), V(-1.8, 4.7, -4.), V(.2, 6., -1.3), V(1.6, 5.9, 1.4)] if cup else [V(-3.4, 3.2, -5.4), V(-1.8, 4.7, -4.), V(1.4, 5.7, -2.9), V(3., 5.3, -.4)]
        D.add(limb(T_, [1.4, 1.5, 1.24, 1.], flat=1.), lambda c, n: np.where((np.linalg.norm(c - T_[2], axis=1) < 1.5)[:, None], mix(SKIN, WARM, .5), rgb(SKIN)), name="thumb", **q)
        d = unit(T_[3] - T_[2]); o = unit(V(1, .35, -.45) if not cup else V(-.2, .9, .2)); o = unit(o - (o @ d) * d); b, t = block((0, 0, 0), (1.25, .26, 1.3), 0); D.add((b @ np.array([np.cross(o, d), o, d]) + T_[3] - d * .3 + o * .97, t), NAIL, jit=.01, name="nailT", keep=1)
        # ---- the sleeve, rolled up to the elbow: two thick folds and the shirt behind them
        g = np.random.default_rng(4); n = 10; S = []; z0 = AT[2] - 17.
        prof = [(4.1, 0), (5.3, .5), (5.9, -.8), (5.7, -2.5), (5.1, -3.1), (5.9, -3.7), (6.3, -5), (6., -6.4), (5.5, -7), (6.1, -12), (6.8, -24), (7.4, -42), (8.6, -80)]
        for i, (r, z) in enumerate(prof): w = (np.arange(n) + .5 * (i % 2)) / n * 2 * np.pi; k = 1 + g.uniform(-.035, .035, n); S.append(np.column_stack([AT[0] + np.cos(w) * r * k, np.sin(w) * r * k, np.full(n, z0 + z) + g.uniform(-.25, .25, n)]))
        D.add(tube_open(S), lambda c, nn: np.where((c[:, 2] > z0 - 6.7)[:, None], mix(SHIRT, CREAM, .5), rgb(SHIRT)), jit=.05, name="sleeve", flip=False); return D
    return make
def tube_open(R):
    n = len(R[0]); t = []
    for i in range(len(R) - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; t += [(a, c, b), (a, d, c)]
    return np.vstack(R), np.array(t)
ALL = lambda: dict(fist=hand(0), cup=hand(1))
