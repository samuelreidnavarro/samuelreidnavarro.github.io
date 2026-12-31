"""Francisco Ribeiro, the father, after Samuel's picture of 31 December 2026.
Every part is a formula, cut down to few triangles, coloured, tied to bones, and saved as one small file. Run: python3 father.py ../father.bin"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
rng = np.random.default_rng(7); PARTS = []; E = 160.2
def part(name, mesh, color, bones, jitter=.045): PARTS.append((name, mesh[0], np.asarray(mesh[1]), color, bones, jitter))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def flat(h): return lambda c, n: np.tile(hexc(h), (len(c), 1))
bell = lambda x, s: np.exp(-(x / s) ** 2)
SKIN, HAIR, HAT, SHIRT, STRAP, SCARF, PANTS, BOOT = "#e0b08c", "#684f38", "#a38560", "#dacdb2", "#85603f", "#c9643a", "#60553a", "#885a3a"

# ================= head =================
EYE = V(5.2, E - .05, 12.55); ER = 2.65
import face as FC, cloth as CL
def painted(m, name, jit=.02):
    v, t, col = m; c = np.array([hexc(q) for q in col])
    for s in (1, -1): part(name, (v * V(s, 1, 1), t if s > 0 else t[:, ::-1]), lambda a, b: c, "head", jit)
part("Head", FC.skin_mesh(), FC.skin, "head", .012)
for s in (1, -1): part("Head", FC.rim_mesh("e1 e2 e3 e4", .9, s), flat("#50301f"), "head", .01); part("Head", FC.rim_mesh("e4 e5 e6 e7 e1", .9, s), flat("#e8b18c"), "head", .01)
painted(FC.ear(), "Head"); ang = (np.arange(12) + .5) * np.pi / 6; nk = [CL.scarf(ang) * V(.96, 1, .96) - V(0, 1.6, 0)] + [np.array([(7.9 * k * np.sin(a), E + y, z + 7.9 * k * np.cos(a)) for a in (np.arange(12) + .5) * np.pi / 6]) for y, z, k in ((-15.5, .4, 1.06), (-8, 1.2, 1.06))]; part("Head", rings(nk, caps=False), flat("#dfa37b"), "head", .02)

# eyeballs: the pole looks to the front
for s in (1, -1):
    R = []; N = 16; A = [.0, .27, .285, .455, .46, .9, 1.45]
    for a in A[1:]: R.append(np.array([(np.sin(a) * np.cos(q), np.sin(a) * np.sin(q), np.cos(a)) for q in np.linspace(0, 2 * np.pi, N, False)]))
    ev, et = rings(R, caps=False); m = len(ev); ev = np.vstack([ev, [(0, 0, 1)]]); et = np.vstack([et, [(m, j, (j + 1) % N) for j in range(N)]])
    if (np.cross(ev[et[0, 1]] - ev[et[0, 0]], ev[et[0, 2]] - ev[et[0, 0]]) @ ev[et[0, 0]]) < 0: et[:len(et) - N] = et[:len(et) - N, ::-1]
    c = EYE * V(s, 1, 1)
    def col_eye(c0, n, c=c):
        d = (c0 - c) / ER; a = np.arccos(np.clip(d[:, 2] / np.linalg.norm(d, axis=1), -1, 1)); o = np.tile(hexc("#fffaf0"), (len(c0), 1)); o[a < .452] = hexc("#4a3a2b"); o[a < .277] = hexc("#17120f"); return o
    part("Eye", (ev * ER + c, et), col_eye, "head", 0)
    g = unit((.13, .17, 1)); a = unit(np.cross((0, 1, 0), g)); b = np.cross(g, a); gc = c + g * (ER + .05)
    part("Eye", (np.array([gc + (a * np.cos(q) + b * np.sin(q)) * .23 for q in np.arange(6) * np.pi / 3]), [(0, i, i + 1) for i in range(1, 5)]), flat("#ffffff"), "head", 0)

# hair: back of the head, and tufts before the ears
def back(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1] - E, P[:, 2]; a = np.arctan2(P[:, 0], -(z - 2)); w = .55 * np.abs(((a * 5.2 + .25 * np.sin(y)) % 2) - 1) + .3 * np.sin(y * 1.1 + 2 * np.sin(a * 5))
    f = stack(P, [(E - 10.6, 7.0, -7.0, 6), (E - 8, 9.4, -8.4, 8), (E - 4, 11.6, -9.6, 10), (E + 1, 11.9, -10.4, 10), (E + 6, 12.0, -10.4, 12)], 2.5) + w
    return np.maximum(f, z - (-1.0 - .25 * np.maximum(0, -y)) + .6 * np.sin(y * 1.7))
v, t = carve(back, (0, E - 12, -14), (15, E + 7, 4), .4); part("Hair", even(v, t, lambda v: 4.0 + 0 * v[:, 0], None, True), flat(HAIR), "head", .07)
painted(FC.BURN_MESH, "Hair", .03); painted(FC.BROW_MESH, "Hair", .03); painted(FC.TACHE_MESH, "Hair", .03)

# hat: panels, folded rim, tilted back
N = 16; tl = np.arctan(.40); up, fr = V(0, np.cos(tl), -np.sin(tl)), V(0, np.sin(tl), np.cos(tl)); H0 = V(0, 163.0, 3.4)
def hr(rx, rz, h, sh=0, wob=0): return np.array([H0 + V(1, 0, 0) * rx * np.sin(a) + fr * (rz * np.cos(a) + sh) + up * (h + wob * np.sin(i * 2.4)) for i, a in enumerate((np.arange(N)) * 2 * np.pi / N)])
K = 1.065; rr = [hr(r, r * K, h, s) for r, h, s in ((12.2, 3, 0), (12.7, .3, 0), (13.9, -.35, 0), (14.7, .6, 0), (14.4, 6.2, 0), (13.8, 6.7, 0), (13.6, 6.2, 0), (13.1, 8.9, 0), (11.6, 12.3, .3), (7.9, 14.9, .9), (.05, 16.4, 1.6))]      # like slices of one cone: every panel is flat
ht0 = rings(rr, caps=False); hv0, htt = ht0
def col_hat(c, n):
    i = np.arange(len(c)) // 2; k = i % N; h = (c - H0) @ up; tone = np.array([.0, .07, -.05, .03, -.08, .05, 0, -.03, .08, -.05, .02, -.08, .05, -.02, .07, -.04]); q = tone[k % N] + .25 * tone[(k + (i // N) * 5) % N]; o = hexc(HAT) * (1 + q[:, None] * 1.15); o[(h < .2) | ((h > 5.9) & (h < 6.6))] *= .82; return o
part("Hat", (hv0, htt), col_hat, "head", .035)

# ================= shirt =================
import cloth as CL
from cloth import SH, EL, WR, aD, hD, hW, hN, HIP, KN, AN, F0, fz
r_ = lambda k: np.random.default_rng(k)
SV, ST = CL.torso(r_(5)); SL = CL.sleeve(r_(11))
def w_shirt(v): y = v[:, 1]; ch = np.clip((y - 104) / 16, 0, 1); sp = np.clip((y - 90) / 10, 0, 1) * (1 - ch); return [{"chest": ch[i], "spine": sp[i], "hips": 1 - ch[i] - sp[i]} for i in range(len(v))]
def w_sleeve(v): s = "L" if v[:, 0].mean() > 0 else "R"; q = np.abs(v) * V(1, 1, 0) + v * V(0, 0, 1); t = (q - SH) @ aD; a = np.clip((t + 5) / 9, 0, 1); fo = np.clip((t - 23) / 9, 0, 1) * a; return [{"chest": 1 - a[i], "upperarm." + s: a[i] - fo[i], "forearm." + s: fo[i]} for i in range(len(v))]
part("Shirt", (SV, ST), flat(SHIRT), w_shirt, .02)
for m in (SL, mirror(*SL)): part("Shirt", m, flat(SHIRT), w_sleeve, .02)
SV, ST = join((SV, ST), SL, mirror(*SL))
stree = tree(SV, ST)
def on(x, y, frm):
    """the point on the shirt at height y, seen from the front (1) or back (-1)"""
    return stree.hit((x, y, 40 * frm), (0, 0, -frm))
Y = np.linspace(133, 92.5, 14); L, R = [], []
for y in Y: L.append(on(-.22, y, 1)); R.append(on(.22, y, 1))
part("Shirt", plank(np.array(L) - V(0, 0, .3), np.array(R) - V(0, 0, .3), np.tile((0, 0, 1.), (len(L), 1)), .42), flat("#b7a88a"), w_shirt, 0)

# braces: over the shoulder, together at the back
def strap_line(o):
    """front from the waist up, over the shoulder, down the back: the outermost point of the shirt along rays from the body's middle"""
    q = []
    for a in np.linspace(0, 1, 34):
        if a < .42: k = a / .42; y = 93 + k * 36; p = V(12.7 + 2.9 * k ** 1.3, y, 0); d = V(0, .0, 1)
        elif a < .60: k = (a - .42) / .18; an = k * np.pi; p = V(15.7 - .4 * k, 129.5, -1); d = V(0, np.sin(an), np.cos(an)); 
        else: k = (a - .60) / .40; p = V(15.2 - 8.7 * k, 129 - 36 * k, 0); d = V(0, 0, -1)
        q.append((p, d))
    return q
def hit(p, d):
    return stree.hit(p + d * 45, -d)
EDGE = [[], []]
for p, d in strap_line(0):
    e = [hit(p + V(o, 0, 0), d) for o in (-2.5, 0, 2.5)]; h = [float((k - p) @ d) for k in e]; m = max(h[1], (h[0] + h[2]) / 2)
    for j, (o, k) in enumerate(((-2.5, h[0]), (2.5, h[2]))): EDGE[j].append(p + V(o, 0, 0) + d * (k + max(0, m - (h[0] + h[2]) / 2)))
EDGE = np.array(EDGE)
for _ in range(3): EDGE[:, 1:-1] = (EDGE[:, :-2] + EDGE[:, 1:-1] * 2 + EDGE[:, 2:]) / 4
PD = strap_line(0)
for i, (p, d) in enumerate(PD):                                                  # never under the shirt, also not between two steps
    for j, os_ in enumerate(((-2.7, -1.8, -.9, 0), (2.7, 1.8, .9, 0))):
        h = -99
        for o in os_:
            for k in (-.5, 0, .5):
                q = PD[min(max(i + (1 if k > 0 else -1 if k < 0 else 0), 0), len(PD) - 1)]; g = unit(d * .5 + q[1] * .5); w = (p + q[0]) / 2 + V(o, 0, 0); t_ = hit(w, g); h = max(h, float((t_ - p) @ d)) if t_ is not None and abs(k) < 1 and g @ d > .97 else h
        EDGE[j, i] += d * max(0, h + .1 - float((EDGE[j, i] - p) @ d))
idx = [0, 3, 6, 9, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 24, 27, 30, 33]; L, R = EDGE[:, idx]; C = (L + R) / 2; NN = []
for i in range(len(C)): d = unit(C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]); NN.append(unit(np.cross(R[i] - L[i], d)))
if (NN[0] @ V(0, 0, 1)) < 0: NN = [-q for q in NN]
NN = np.array(NN); L, R = L - NN * .7, R - NN * .7
st = plank(L, R, NN, 1.7)
for m in (st, mirror(*st)): part("Braces", m, flat(STRAP), lambda v: [{k: q for k, q in w.items() if "arm" not in k} for w in w_shirt(v)], .05)

# ================= neckerchief =================
def col_scarf(c, n): o = np.tile(hexc(SCARF), (len(c), 1)); o[n[:, 1] < -.35] *= .88; return o
part("Scarf", CL.scarf(), col_scarf, lambda v: [{"chest": .75, "neck": .25}] * len(v), .03)
def knot(P): f = box(P, (0, 134.6, 14.1), (2.5, 3.1, 2.2), 1.3); return f + .28 * np.cos(P[:, 0] * 2.6) * 1.0 + .012 * (P[:, 1] - 134.6) ** 2 * -1
v, t = carve(knot, (0, 130, 9), (5, 142, 19), .35); part("Scarf", even(v, t, lambda v: 1.5 + 0 * v[:, 0], None, True), col_scarf, "chest", .05)
for s in (1, -1):
    p = [V(.9 * s, 134.6, 14.9), V(3.0 * s, 131.8, 16.0), V(5.3 * s, 128.6, 16.8), V(7.4 * s, 124.6, 16.9)]
    part("Scarf", lock(p, [1.1, 2.0, 2.5, .25], [1.1, 1.2, 1.1, .3], (.1 * s, .15, 1), 5), col_scarf, "chest", .06)
    part("Scarf", lock([q + V(-.9 * s, -.2, .5) for q in p[:3]], [.8, 1.0, .3], [.7, .9, .2], (0, .1, 1)), col_scarf, "chest", .06)

# ================= arms =================
A = CL.hand()
def w_arm(v):
    side = "L" if v[0, 0] > 0 else "R"; q = v.copy(); q[:, 0] = np.abs(q[:, 0]); h = np.clip(((q - WR) @ hD + 1.8) / 4, 0, 1); u = np.clip(-((q - EL) @ unit(WR - EL)) / 5 + .3, 0, 1) * (1 - h); return [{"hand." + side: h[i], "upperarm." + side: u[i], "forearm." + side: 1 - h[i] - u[i]} for i in range(len(v))]
def col_arm(c, n): o = np.tile(hexc(SKIN), (len(c), 1)); q = c.copy(); q[:, 0] = np.abs(q[:, 0]); k = np.clip(((q - WR) @ hD - 6) / 10, 0, 1) * .4; return o + (hexc("#e08e6c") - o) * k[:, None]
for m in (A, mirror(*A)): part("Arms", m, col_arm, w_arm, .03)

# ================= trousers =================
PH, PL = CL.hips(r_(3)), CL.leg(r_(8)); PV, PT = join(PH, PL, mirror(*PL))
def w_pants(v):
    x, y = v[:, 0], v[:, 1]; s = np.where(x > 0, "L", "R"); hp = np.clip((y - 66) / 18, 0, 1); hp = np.maximum(hp, bell(x, 3.5) * .75 * (y > 62)); sh = np.clip((55 - y) / 12, 0, 1); return [{"hips": hp[i], "thigh." + s[i]: (1 - hp[i]) * (1 - sh[i]), "shin." + s[i]: (1 - hp[i]) * sh[i]} for i in range(len(v))]
part("Trousers", PH, flat(PANTS), w_pants, .035)
for m in (PL, mirror(*PL)): part("Trousers", m, flat(PANTS), w_pants, .035)
band = [np.array([(np.sign(np.sin(a)) * abs(np.sin(a)) ** .8 * (w), y, .3 + np.sign(np.cos(a)) * abs(np.cos(a)) ** .8 * d) for a in np.arange(20) * 2 * np.pi / 20 + 2 * np.pi / 40]) for y, w, d in ((89.3, 21.0, 15.4), (89.5, 21.6, 16.1), (94.4, 21.4, 16.0), (94.8, 20.8, 15.4), (94.0, 19.6, 14.0))]
part("Trousers", rings(band, caps=False), flat("#5d5137"), "hips", .05)
ptree = tree(PV, PT)
def seam(pts, w=.22, lift=.35):
    L, R = [], []
    for x, y in pts:
        for o, q in ((-w, L), (w, R)): q.append(ptree.hit((x + o, y, 40), (0, 0, -1)) - V(0, 0, .3))
    part("Trousers", plank(L, R, np.tile((0, 0, 1.), (len(L), 1)), lift + .3), flat("#4a412c"), w_pants, 0)
seam([(-.5, y) for y in np.linspace(89.6, 78, 6)])
for s in (1, -1): seam([(s * (15.2 + 3.6 * k ** 1.4), 89.6 - 10 * k) for k in np.linspace(0, 1, 6)])
part("Trousers", plank([(-.5, 89.5, 15.9), (-.5, 94.7, 15.8)], [(-.1, 89.5, 15.9), (-.1, 94.7, 15.8)], [(0, 0, 1), (0, 0, 1)], .65), flat("#4a412c"), "hips", 0)
# clips
for s in (1, -1):
    for x, z, d in ((12.7, 15.4, 1), (6.4, -15.3, -1)):
        q = V(x * s, 91.6, z); w, h = 2.35, 2.6; zz = lambda e: z + d * e
        part("Clips", rings([np.array([(x * s - w - g, 91.7 - h - g, zz(e)), (x * s + w + g, 91.7 - h - g, zz(e)), (x * s + w + g, 91.7 + h + g, zz(e)), (x * s - w - g, 91.7 + h + g, zz(e))]) for g, e in ((.1, -1.5), (.1, .9), (-.4, 1.35))]), flat("#a7a6a2"), "hips", .05)

# ================= boots =================
def loc(P): q = P - F0; return np.stack([q @ CL.fx, P[:, 1], q @ fz], 1)
B = join(*CL.boot()); S = CL.sole(); FL = CL.flap()
def col_boot(c, n): q = c.copy(); q[:, 0] = np.abs(q[:, 0]); Q = loc(q); o = np.tile(hexc(BOOT), (len(c), 1)); o[(Q[:, 1] > 23)] *= .55; o[(Q[:, 2] > 12) & (Q[:, 1] < 9)] *= 1.05; return o
def w_boot(v):
    s = "L" if v[0, 0] > 0 else "R"; q = v.copy(); q[:, 0] = np.abs(q[:, 0]); Q = loc(q); k = np.clip((Q[:, 1] - 9) / 7, 0, 1); to = np.clip((Q[:, 2] - 9) / 4, 0, 1) * (1 - k); return [{"shin." + s: k[i], "toe." + s: to[i], "foot." + s: 1 - k[i] - to[i]} for i in range(len(v))]
for m in (B, mirror(*B)): part("Boots", m, col_boot, w_boot, .06)
for m in (FL, mirror(*FL)): part("Boots", m, flat("#8a5a3a"), w_boot, .04)
for m in (S, mirror(*S)): part("Boots", m, flat("#5e4735"), w_boot, .05)

# ================= put together: one mesh, one material, colours in the corners =================
toe = F0 + fz * 11 + V(0, 3, 0); BONES = [("hips", None, V(0, 88, 0)), ("spine", "hips", V(0, 98, 0)), ("chest", "spine", V(0, 112, 0)), ("neck", "chest", V(0, 138, 0)), ("head", "neck", V(0, 146, 1))]
for s, x in (("L", V(1, 1, 1)), ("R", V(-1, 1, 1))): BONES += [("upperarm." + s, "chest", SH * x), ("forearm." + s, "upperarm." + s, EL * x), ("hand." + s, "forearm." + s, WR * x), ("thigh." + s, "hips", HIP * x), ("shin." + s, "thigh." + s, KN * x), ("foot." + s, "shin." + s, AN * x), ("toe." + s, "foot." + s, toe * x)]
if len(sys.argv) > 1:
    from finish import finish
    finish(PARTS, sys.argv[1], BONES, rng)
