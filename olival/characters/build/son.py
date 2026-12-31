"""João, the son and the player's figure: Francisco twenty-five years younger (Samuel, 31 December 2026: "based on him: no moustache, slight coloration where his beard would be, as if he did not shave for 1 day, and wearing a beanie... stick to the color palette established by this model").
Everything here is a change to the father: face.py and father.py ask this file when they are run as: python3 father.py ../son.bin son"""
import sys                                                       # and as: python3 father.py ../boy.bin boy   for João at twelve, in the childhood ("give me a younger version of the son, for the 'tutorial'")
from kit import *
BOY = "boy" in sys.argv[2:]; SON = "son" in sys.argv[2:] or BOY
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
# the same colours, worn differently: the father's orange is the beanie, his hat's brown the trousers
COL = dict(HAT="#c9643a", PANTS="#5e5347", STRAP="#6f4d33", SHIRT="#dacdb2", BOOT="#885a3a")

# ================= face =================
def face(F, SEG):
    for n in "n1 n2 n3 n4 a2 a3 a4 a5 a6 k1 k2 k3 k4 k5 k6".split():                                     # a smaller, straighter nose
        x, y, z = F[n]; F[n] = (x * .84, y * .94, 17.2 + (z - 17.2) * .74 if z > 17.2 else z)
    F.update(a1=(1.1, 1.65, 17.1), n5=(0, -6.9, 18.1), k7=(1.9, -6.95, 17.3), r6=(4.4, -7.0, 15.8), r1=(4.1, -4.9, 15.9),
        # both lips; the father's upper lip is under his moustache
        v0=(0, -9.75, 18.05), v1=(1.3, -9.55, 17.95), u1=(4.2, -10.15, 16.2), l0=(0, -10.5, 17.75), l1=(0, -11.35, 18.0), x1=(1.7, -11.25, 17.8), x2=(3.6, -10.75, 16.6), l2=(0, -12.2, 17.2), x3=(2.0, -12.1, 17.05), u2=(6.5, -10.8, 14.8),
        # no bags, no furrows, no folds: the same corners, lying in the skin
        b1=(3.3, -1.75, 15.25), b2=(5.6, -2.1, 15.35), b3=(5.6, -2.6, 15.4), b4=(7.7, -1.8, 13.75), d1=(3.7, -2.35, 15.45), d2=(5.7, -3.2, 15.4), d3=(7.4, -2.6, 14.0), c4=(0, -18.5, 11.0), c5=(0, -17.4, 4.0),
        m1=(0, 7.95, 16.6), m1b=(0, 7.05, 16.95), m2=(0, 6.45, 17.15), w1=(1.6, 7.0, 16.85), w2=(4.4, 6.85, 16.2), w3=(1.7, 6.5, 17.1), r2=(6.6, -7.45, 15.0), r4=(6.0, -7.75, 15.2), r3=(8.3, -9.2, 13.3), r5=(8.0, -9.6, 13.3),
        # leaner cheeks, a clear jaw
        q5=(9.6, -5.15, 11.9), q6=(7.9, -6.6, 14.1), q7=(10.5, -5.9, 9.2), q8=(9.7, -8.6, 10.2), j1=(10.3, -12.2, 7.0), j3=(10.9, -8.0, 6.0), j5=(10.7, -9.9, 2.4), y2=(8.4, -12.0, 12.0), y4=(8.0, -14.7, 11.0))
    return SEG + ["v0 v1 u1", "l0 u1"]
def tone(T):
    out = ("m1b w1", "m0 m1", "b1 b2 b3 b4 e4", "b1 b3 b4", "r1 r2 r3 r4", "q3 q5 q6", "q4 q3 q6", "l0 u1 x2", "l1 x1 x2", "d3 q1")
    pale = lambda s, q: "#%02x%02x%02x" % tuple(np.round((hx(q) + (hx("#e6b08b") - hx(q)) * .45) * 255).astype(int)) if s.split()[0] in ("n1", "n2", "n3", "n4", "a3", "a4", "a5", "k1") else q      # the nose less red
    return [(s, pale(s, q)) for s, q in T if not s.startswith(out)] + [("v0 v1 u1 l0", "#c98a70"), ("l0 u1 x2 x1 l1", "#dba085"), ("l1 x1 x2 x3 l2", "#dba380"), ("b1 b2 b3 b4 e4 e5 e6 e7 e1 f4", "#f0c39c"), ("b1 b2 b3 b4 d1 d2 d3", "#eabb93"), ("q3 q5 q6 q8 r3 q7 r2", "#e8a985"), ("q4 q3 q6 r2 r1", "#ebb38c"), ("d3 q1 q2 q3 d2", "#f0c49e")]
def stubble(o, c, lips):
    """one day without shaving: facets below the line from the sideburns over the cheeks to the nose lose some of their red"""
    if BOY: return o
    x, y, z = c.T; line = np.interp(x, [0, 3.6, 5, 7, 8.6, 9.6, 10.3, 10.8], [-7.2, -7.2, -8.0, -9.0, -9.3, -8.4, -7.0, -3.4]); on = (y < line) & ~lips & (z > .5)
    k = on * np.where((y < -13.6) | ((x < 3.4) & (y > -10.6)), .36, .30) * np.where(y > line - 1.2, .8, 1); return o + (hx("#6b5a4e") - o) * k[:, None]
def brow(B):
    """thinner"""
    for n, (x, y, z) in B.items(): lo = np.interp(x, [2.1, 2.6, 6.55, 8.75, 9.9], [3.0, 2.95, 2.75, 1.6, 1.6]); B[n] = (x * .97, lo + (y - lo) * .66 + .15 + (x - 5) * .11, z - .25)
# ================= beanie: a knitted rim, turned up, and a crown with ribs that run together =================
def beanie(E, part, hexc):
    N = 36; tl = np.arctan(.36); up, fr = V(0, np.cos(tl), -np.sin(tl)), V(0, np.sin(tl), np.cos(tl)); H = V(0, E + 3.2, 2.7); rib = lambda i, k: 1 + k * .3 * (1 if i % 2 else -1)
    ring = lambda r, h, sh, k: np.array([H + V(1, 0, 0) * r * rib(i, k) * np.sin(a) + fr * (r * 1.08 * rib(i, k) * np.cos(a) + sh) + up * h for i, a in enumerate(np.arange(N) * 2 * np.pi / N)])
    R = [ring(*q) for q in ((12.0, 3, 0, 0), (12.6, .1, 0, .01), (13.6, -.35, 0, .018), (14.0, .7, 0, .02), (13.9, 4.9, 0, .02), (13.4, 5.5, 0, .018), (12.9, 5.0, 0, .018), (13.1, 8.0, -.2, .02), (12.0, 11.4, -.7, .02), (8.8, 14.1, -1.4, .02), (4.4, 14.9, -1.4, 0), (.05, 15.2, -1.5, 0))]
    def col(c, n): i = np.arange(len(c)) // 2; row = i // N; k = i % N; o = np.tile(hexc(COL["HAT"]), (len(c), 1)) * np.where(k % 2, 1.03, .9)[:, None]; o[(row >= 6)] *= .94; o[(row <= 1) | (row == 5)] *= .8; return np.clip(o, 0, 1)
    part("Beanie", rings(R, caps=False), col, "head", .012)
    # hair that looks out below the rim, combed to his left
    for p, w, t in (([(-3.6, 9.2, 14.8), (-1.4, 7.7, 16.5), (1.4, 6.6, 17.4), (3.4, 6.5, 17.3)], [1.3, 1.9, 1.5, .2], [.9, 1.0, .8, .2]), ([(-.6, 9.3, 14.9), (2.0, 7.9, 16.4), (4.8, 7.0, 16.4), (6.8, 7.0, 15.5)], [1.2, 1.7, 1.3, .2], [.9, 1.0, .8, .2]), ([(-4.4, 9.1, 14.4), (-4.9, 7.8, 15.9), (-4.2, 6.7, 16.6)], [1.0, 1.2, .2], [.7, .8, .2])):
        part("Hair", lock([V(x, E + y, z) for x, y, z in p], w, t, (0, .35, 1), 5), lambda c, n: np.tile(hexc("#745941"), (len(c), 1)), "head", .08)
# ================= open collar instead of the neckerchief =================
def collar(E, part, flat, on, w_shirt):
    S = []
    for a in np.radians(np.linspace(17, 343, 17)):
        s, c = np.sin(a), np.cos(a); base = V(s * 8.3, 141.4 - .55 * (c * 8.2 - 1.2), -1.2 + c * 8.2); o = V(s, 0, c); f = max(0, c) ** 2; S.append(np.array([base - o * .3 - V(0, 1.6, 0), base + V(0, 2.9 - .9 * f, 0) - o * .1, base + V(0, 3.1 - .9 * f, 0) + o * .7, base + o * (2.9 + .5 * f) + V(0, -.9 - 2.2 * f, 0), base + o * (2.3 + .3 * f) + V(0, -1.4 - 2.2 * f, 0)]))
    part("Shirt", rings(S), flat("#e2d6bd"), lambda v: [{"chest": .8, "neck": .2}] * len(v), .03)
    # skin where the two upper buttons are open
    Y = [138.9, 135.4, 134.2, 131.5, 127.5]; W = [2.2, 2.7, 2.6, 1.6, .12]; L, R = ([on(k * w, y, 1) if y < 135 else V(k * w, y, {138.9: 6.9, 135.4: 10.9}[y]) for y, w in zip(Y, W)] for k in (-1, 1)); up = np.array([(0, .95, .3), (0, .6, .8), (0, .3, .95), (0, .2, .98), (0, .2, .98)])
    part("Head", plank(np.array(L) - V(0, 0, .6), np.array(R) - V(0, 0, .6), up, .85), flat("#d99f79"), w_shirt, .01)
    for k in (-1, 1):
        a = [on(k * w, y, 1) for y, w in zip(Y[2:], W[2:])]; b = [on(k * (w + 1.2 - .3 * i), y, 1) for i, (y, w) in enumerate(zip(Y[2:], W[2:]))]; a, b = (a, b) if k > 0 else (b, a); part("Shirt", plank(np.array(a) - V(0, 0, .4), np.array(b) - V(0, 0, .4), up[2:], .95), flat("#e2d6bd"), w_shirt, .02)
# ================= build: taller, slimmer =================
KY = [0, 22, 50, 70, 88, 104, 114, 124, 150]; KX = [.95, .95, .92, .91, .885, .87, .92, .985, 1]; KZ = [1, .97, .90, .88, .85, .79, .86, .93, 1]; O = V(0, 146, 1); LIFT = 5.
def slim(p):
    p = np.atleast_2d(np.asarray(p, float)); x, y, z = p.T; ax = np.abs(x); kx, kz = np.interp(y, KY, KX), np.interp(y, KY, KZ); arm = np.clip((ax - 18.5) / 4, 0, 1) * (y > 70); return np.stack([np.sign(x) * (np.minimum(ax, 18) * kx + np.maximum(ax - 18, 0)), y + LIFT * np.clip(y / 88, 0, 1), z * (kz + (1 - kz) * arm)], 1)
OB = V(0, 146 + LIFT, 1)
def head(p): return O + (np.asarray(p) - O) * V(.93, .965, .95) + V(0, LIFT, 0)
# ================= João at twelve: the same corners again =================
S_ = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); YOUNG = .76
def child(p):
    """a big round head: short jaw, small nose, large eyes, high thin brows"""
    p = np.atleast_2d(np.asarray(p, float)).copy(); s = np.where(p[:, 0] < 0, -1, 1); x, y, z = np.abs(p[:, 0]), p[:, 1] - 160.2, p[:, 2]
    n = S_((z - 15.9) / 2) * S_((y + 8.6) / 1) * S_((2.2 - y) / 3) * S_((5.4 - x) / 1.4); x = x * (1 - .22 * n); z = z - np.maximum(z - 16.6, 0) * .42 * n; y = y + 1.1 * n * S_((-2 - y) / 4)
    d = np.sqrt(((x - 5.3) / 1.15) ** 2 + (y / .8) ** 2); k = S_((6.4 - d) / 3.4) * S_((z - 8) / 3); x = 5.3 + (x - 5.3) * (1 + .13 * k); y = y * (1 + .2 * k); z = z + .25 * k
    x = x * (1 + .05 * np.exp(-((y + 6.5) / 4) ** 2) * S_((x - 4) / 4) - .10 * S_((-10 - y) / 8)); low = S_((-7.5 - y) / 3); y = np.where(y < -7.5, -7.5 + (y + 7.5) * .84, y); z = z - .9 * low * S_((z - 8) / 6)
    return np.stack([x * s, y + 160.2, z], 1)
def young(v, t, q):
    """the face without a line in it: the skin's corners settle between their neighbours, except round the eyes, mouth and ears; its colours come closer together, with warm cheeks"""
    k, at = np.unique(np.round(v, 2), axis=0, return_inverse=True); at = at.reshape(-1); e = at[t]; e = np.unique(np.sort(np.concatenate([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]
    x, y, z = np.abs(k[:, 0]), k[:, 1] - 160.2, k[:, 2]; eye = np.sqrt(((x - 5.3) / 4.2) ** 2 + ((y - .1) / 2.05) ** 2); lips = np.sqrt((x / 4.6) ** 2 + ((y + 10.0) / 1.7) ** 2); nose = np.sqrt((x / 3.4) ** 2 + ((y + 5.2) / 2.4) ** 2)
    w = S_((eye - 1) / .35) * S_((lips - 1) / .4) * np.where(z > 12, S_((nose - .9) / .5), 1) * S_((11.6 - x) / 1.2) * S_((z - 1) / 3) * S_((7.6 - y) / 1.6); p = k.copy()
    for _ in range(9):
        a = np.zeros_like(p); n = np.zeros(len(p)); np.add.at(a, e[:, 0], p[e[:, 1]]); np.add.at(a, e[:, 1], p[e[:, 0]]); np.add.at(n, e[:, 0], 1); np.add.at(n, e[:, 1], 1); g = a / np.maximum(n, 1)[:, None]; g[k[:, 0] == 0, 0] = 0; p += (g - p) * (.6 * w)[:, None]
    c = k[at[t]].mean(1); x, y, z = np.abs(c[:, 0]), c[:, 1] - 160.2, c[:, 2]; m = w[at[t]].mean(1); skin = hx("#f0c199"); warm = np.exp(-((x - 7.4) / 2.6) ** 2 - ((y + 5.4) / 2.4) ** 2)[:, None] * (z > 8)[:, None]
    p[:, 1] += .75 * S_((np.abs(k[:, 0]) - 1.2) / 3) * S_((8.2 - np.abs(k[:, 0])) / 3) * S_((2.4 - np.abs(k[:, 1] - 150.0)) / 1.6) * (k[:, 2] > 10)         # the corners of the mouth a little up
    m = np.maximum(m, .75 * ((x < 3.4) & (y > -7.6) & (y < -1.5) & (z > 14)))
    return p[at], q + (skin + (hx("#e9a07f") - skin) * .75 * warm - q) * (.8 * m)[:, None]
def small(p, big=1.):
    """narrow shoulders, thin arms and legs; all of it three quarters as large"""
    p = np.atleast_2d(np.asarray(p, float)).copy(); s = np.where(p[:, 0] < 0, -1, 1); ax = np.abs(p[:, 0]); y = p[:, 1]; k = np.interp(y, [0, 25, 90, 105, 135, 150], [.86, .82, .86, .9, .84, .92]); p[:, 0] = s * (np.minimum(ax, 19) * k + np.maximum(ax - 19, 0) * .9); p[:, 2] *= np.interp(y, [0, 14, 50, 90, 110, 140, 150], [.86, .84, .84, .86, .9, .88, .95]); return p * YOUNG
def warp(PARTS, BONES):
    """colours and bones are worked out on the father's measures, then everything moves"""
    out = []
    for nm, v, t, color, bn, jit in PARTS:
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-3; t = t[ok]; q = color(((a + b + c) / 3)[ok], n[ok] / ar[ok, None]); w = bn if isinstance(bn, str) else bn(v)
        if BOY and bn == "head" and nm == "Head" and len(t) > 300: v, q = young(v, t, q)
        if BOY and bn == "head" and nm == "Hair" and np.ptp(v[:, 1]) < 4 and v[:, 1].mean() < 165: v = v.copy(); m = np.interp(np.abs(v[:, 0]), [2, 6, 10], [162.7, 163.5, 162.4]); v[:, 1] = m + (v[:, 1] - m) * .62 + .5; v[:, 2] -= .85 + .35 * (np.abs(v[:, 0]) < 5)
        out.append((nm, (OB + (head(child(v)) - OB) * V(1.3, 1.27, 1.26)) * YOUNG if BOY and bn == "head" else small(slim(v)) if BOY else head(v) if bn == "head" else slim(v), t, lambda c, n, q=q: q, w if isinstance(w, str) else (lambda v, w=w: w), jit))
    return out, [(k, p, (OB * YOUNG if BOY else head(at)) if k == "head" else (small(slim(at)) if BOY else slim(at))[0]) for k, p, at in BONES]
