"""The small animals of the yard (../../animals.js: how they move)."""
from thing import *
from others import many
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def pick(*l):
    """l: (mask, colour) one over the other"""
    K = np.tile(rgb(l[0][1]), (len(l[1][0]), 1))
    for m, c in l[1:]: K[m] = rgb(c)
    return K
def hen():
    """stands on y = 0, the legs (henleg) hang from 14 cm; what is over 19 cm and in front bows when it pecks"""
    D = Thing(91); RUST, GOLD, DARK_, COMB, HORN = "#a5582e", "#c98a42", "#3a2c26", "#c0392b", "#d9a441"
    def f(P):
        X = np.abs(P[:, 0]); d = smin(ell(P, (0, 20.5, -1.5), (7.2, 7.2, 10.5)), ell(P, (0, 19.5, 4), (6.6, 6.8, 7)), 3); d = smin(d, cone(P, (0, 24, 5.5), (0, 33.5, 9.8), 5.2, 2.9), 3); d = smin(d, ell(P, (0, 35.6, 10.8), (3., 3.1, 3.5)), 1.5); return smin(d, cone(P, (0, 22, -9), (0, 29, -14.5), 4.6, 2.2), 3)
    v, t = carve(f, (0, 10, -20), (10, 42, 18), .6); v, t = even(v, t, lambda P: 3.6 - 1.5 * ss(26, 32, P[:, 1]), sym=True, seed=2, rounds=14)
    D.add((v, t), lambda c, n: pick((0, RUST), (c[:, 1] > 25.5 - .3 * (c[:, 2] - 8), GOLD), ((c[:, 1] < 15.5) & (n[:, 1] < -.3), "#8a4526"), ((c[:, 2] < -11) & (c[:, 1] > 24), DARK_)), jit=.05, name="body", keep=2)
    for s in (1, -1):
        w = blob((0, 0, 0), (1.3, 3.7, 7), 1, seed=4, wob=.02)[0]; w[:, 1] -= .12 * np.clip(-w[:, 2], 0, 9); D.add((w * V(s, 1, 1) + V(s * 6.6, 21.4, -2.2), blob((0, 0, 0), 1, 1)[1]), "#8a4526", jit=.08, name="wing%d" % s, keep=1.2)
        D.add(blob((s * 2.75, 36.3, 12.2), .62, 0, wob=0), "#120d0b", jit=0, name="eye%d" % s, keep=2, shadow=False); D.add(blob((s * 1., 32., 13.6), (.7, 1.7, .9), 0), COMB, name="wattle%d" % s, keep=.6)
    for i, (a, l) in enumerate([(-.5, 10), (-.1, 13), (.35, 13.5), (.8, 11)]): b = V(0, 27, -12); u = V(0, np.cos(a - .25), -np.sin(a + .45)); w = np.cross(u, (1, 0, 0)); D.add(join(*[(np.array([b - w * 1.6 + V(s * .5, 0, 0), b + w * 1.6 + V(s * .5, 0, 0), b + u * l * .75 + w * 2.6 + V(s * .5, 0, 0), b + u * l + V(s * .3, 0, 0), b + u * l * .72 - w * 1.9 + V(s * .5, 0, 0)]), np.array([[0, 1, 2], [0, 2, 3], [0, 3, 4]])[:, ::s]) for s in (1, -1)]), DARK_ if i % 2 else "#4c382d", jit=.06, name="tail%d" % i, keep=1.5, flip=False)
    for i, (z, y, r) in enumerate([(13.6, 39, 1.3), (11.6, 40.1, 1.9), (9.2, 39.7, 1.7), (7.4, 38.2, 1.3)]): D.add(blob((0, y, z), (.62, r * 1.25, r * .95), 0), COMB, name="comb%d" % i, keep=1.2)
    D.add(rings([np.array([(1.2, 34.6, 13.4), (0, 36.4, 13.8), (-1.2, 34.6, 13.4), (0, 33.9, 13.4)]), np.array([(.1, 34.2, 17.2), (0, 34.4, 17.2), (-.1, 34.2, 17.2), (0, 34.1, 17.2)])]), HORN, name="beak", keep=2); return D
def henleg():
    D = Thing(92); D.add(rod((0, 3, 0), (0, -5, -.6), 2.4, .9, 6), "#8a4526", name="thigh", keep=1); D.add(rod((0, -4.6, -.6), (0, -13, 0), .72, .6, 5), "#d9a441", name="shin", keep=1.4)
    for i, a in enumerate((0, .6, -.6, 3.14)): l = 4.4 if i < 3 else 2; D.add(beam((0, -13.2, 0), (np.sin(a) * l, -13.7, np.cos(a) * l), 1., .8, r=0), "#d9a441", name="toe%d" % i, keep=.7)
    return D
def cat():
    """dozing, paws tucked under, the tail round it"""
    D = Thing(93); FUR, BAR, MILK = "#cc8a48", "#a0592c", "#f0e2c8"
    def f(P):
        Q = np.column_stack([np.abs(P[:, 0]), P[:, 1:]]); d = smin(ell(P, (0, 7.6, -7), (8.6, 8., 10)), ell(P, (0, 8.2, 4), (6.8, 7.4, 8.5)), 4); d = smin(d, ell(Q, (6.4, 4.8, -9), (4, 5, 7)), 2); return np.maximum(smin(d, ell(P, (0, 11.5, 9.5), (5, 5, 4.6)), 3), .3 - P[:, 1])
    fur = lambda c, n: pick((0, FUR), ((np.sin((c[:, 2] - .3 * np.abs(c[:, 0])) * .92) > .25) & (c[:, 1] > 5), BAR), ((c[:, 2] > 9) & (c[:, 1] < 12.5), MILK), (c[:, 1] < 2.2, MILK))
    v, t = carve(f, (0, 0, -20), (13, 20, 17), .6); v, t = even(v, t, lambda P: 3.1, sym=True, seed=3, rounds=14); D.add((v, t), fur, jit=.05, name="body", keep=1.8)
    def g(P): Q = np.column_stack([np.abs(P[:, 0]), P[:, 1:]]); d = ell(P, (0, 18, 14), (5.9, 5.2, 5.2)); d = smin(d, ell(Q, (3.2, 16.6, 15), (3, 2.9, 3.4)), 1.5); return smin(d, ell(Q, (1.3, 16.1, 18.6), (1.9, 1.7, 1.7)), 1)
    v, t = carve(g, (0, 11, 6), (8, 25, 22), .4); v, t = even(v, t, lambda P: 2.1 - .5 * ss(16, 18.5, P[:, 2]), sym=True, seed=5, rounds=14)
    D.add((v, t), lambda c, n: pick((0, FUR), ((c[:, 1] > 20.8) & (np.abs(np.abs(c[:, 0]) - 1.7) < .8) & (c[:, 2] > 12), BAR), ((np.abs(c[:, 0]) > 4.6) & (c[:, 1] < 18.6) & (c[:, 1] > 16.6), BAR), ((c[:, 2] > 15) & (c[:, 1] < 17.5), MILK), ((c[:, 1] < 14.6), MILK)), jit=.04, name="head", keep=2.4)
    D.add(poly([(0, 16.8), (.75, 17.7), (-.75, 17.7)], 0, .8), "#b5655a", name="nose", keep=1) ; m = D.P[-1]; m["v"] = np.column_stack([m["v"][:, 2], m["v"][:, 1], m["v"][:, 0] + 19.75])
    for s in (1, -1):
        a = V(s * 5.2, 20.6, 13.2); b = V(s * 1.5, 22.4, 13.6); k = V(s * 4.7, 25.6, 12.6); r = V(s * 3.6, 20.8, 10.2); fr = (a + b) / 2 + V(0, .4, .5)
        D.add((np.array([a, b, k, r]), np.array([[0, 1, 2], [1, 3, 2], [3, 0, 2], [0, 3, 1]])), FUR, name="ear%d" % s, keep=2); D.add((np.array([a * .8 + fr * .2, b * .8 + fr * .2, k * .8 + fr * .2, fr - V(0, 0, 1)]) + V(0, 0, .28), np.array([[0, 1, 2], [1, 3, 2], [3, 0, 2], [0, 3, 1]])), "#c98474", name="in%d" % s, keep=1)
        P = [V(s * 1.5, 19.1, 18.9), V(s * 2.3, 18.5, 19), V(s * 3.3, 18.5, 18.5), V(s * 4.2, 19.1, 17.5)]
        for i in range(3): D.add(beam(P[i], P[i + 1], 1.6, .55, r=0), "#2a1c16", jit=0, name="eye%d%d" % (s, i), keep=1, shadow=False)
        D.add(blob((s * 3.3, 2.1, 10.6), (2.4, 2.2, 5.6), 1, seed=2, wob=.03), MILK, jit=.03, name="paw%d" % s, keep=1.4)
    pts = [V(3, 3.4, -16), V(10, 2.7, -14.5), V(13.6, 2.4, -7.5), V(13.4, 2.2, .5), V(10.6, 2, 7), V(8.4, 1.9, 9.2)]; R = []
    for i, p in enumerate(pts): d = unit(pts[min(i + 1, 5)] - pts[max(i - 1, 0)]); s = unit(np.cross((0, 1, 0), d)); r = [2.6, 2.5, 2.3, 2.1, 1.8, .7][i]; R.append(np.array([p + (s * np.cos(a) + V(0, 1, 0) * np.sin(a)) * r for a in np.arange(6) / 6 * 6.2832]))
    q = tube(R); D.add(q, lambda c, n: pick((0, FUR), ((c[:, 2] > -5) & (c[:, 2] < -1) & (c[:, 0] > 9), BAR), ((c[:, 2] < -11), BAR), (c[:, 2] > 5.5, MILK)), jit=.05, name="tail", keep=1.8); return D
def bird():
    """a swallow, twice its size so that one sees it; the wings are in animals.js"""
    D = Thing(95); NAVY, MILK = "#2b3648", "#efe7d8"; D.add(lathe([(.3, -15), (2.6, -9), (4.8, -1), (4.9, 5), (3.4, 10), (3.6, 13), (2.4, 16.5), (.3, 19.5)], 7, (0, 0, 0), "z"), lambda c, n: pick((0, NAVY), ((n[:, 1] < -.15) & (c[:, 2] < 11), MILK), ((c[:, 2] > 11) & (n[:, 1] < 0), "#a0482f")), name="body", keep=2)
    for s in (1, -1): D.add(sheet([[V(s * .2, .3, -11), V(s * 2.4, 0, -11)], [V(s * 2.2, .2, -20), V(s * 4, 0, -21)], [V(s * 4.6, .2, -30), V(s * 5, 0, -30.4)]], .5), NAVY, name="fork%d" % s, keep=1)
    return D
ALL = lambda: dict(hen=hen, henleg=henleg, cat=cat, bird=bird)
