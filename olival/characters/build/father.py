"""Francisco Ribeiro, the father, after Samuel's picture of 31 December 2026.
Every part is a formula, cut down to few triangles, coloured, tied to bones, and saved as one small file. Run: python3 father.py ../father.bin"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
rng = np.random.default_rng(7); PARTS = []; E = 160.2
def part(name, mesh, color, bones, jitter=.045): PARTS.append((name, mesh[0], np.asarray(mesh[1]), color, bones, jitter))
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def flat(h): return lambda c, n: np.tile(hexc(h), (len(c), 1))
bell = lambda x, s: np.exp(-(x / s) ** 2)
SKIN, HAIR, HAT, SHIRT, STRAP, SCARF, PANTS, BOOT = "#efba95", "#75593f", "#a5835d", "#e6d8bb", "#93613f", "#d05a38", "#706343", "#96633f"

# ================= head =================
EYE = V(5.2, E - .05, 12.55); ER = 2.65
import face as FC
def painted(m, name, jit=.02):
    v, t, col = m; c = np.array([hexc(q) for q in col])
    for s in (1, -1): part(name, (v * V(s, 1, 1), t if s > 0 else t[:, ::-1]), lambda a, b: c, "head", jit)
part("Head", FC.skin_mesh(), FC.skin, "head", .012)
for s in (1, -1): part("Head", FC.rim_mesh("e1 e2 e3 e4", .9, s), flat("#7d4f38"), "head", .01); part("Head", FC.rim_mesh("e4 e5 e6 e7 e1", .9, s), flat("#e8b18c"), "head", .01)
painted(FC.ear(), "Head"); nk = [np.array([(7.9 * k * np.sin(a), E + y, z + 7.9 * k * np.cos(a)) for a in (np.arange(12) + .5) * np.pi / 6]) for y, z, k in ((-26, -.5, 1.05), (-17, .6, .98), (-9, 1.4, .95))]; part("Head", rings(nk, caps=False), flat("#dfa37b"), "head", .02)

# eyeballs: the pole looks to the front
for s in (1, -1):
    R = []; N = 12; A = [.0, .225, .24, .445, .46, .9, 1.45]
    for a in A[1:]: R.append(np.array([(np.sin(a) * np.cos(q), np.sin(a) * np.sin(q), np.cos(a)) for q in np.linspace(0, 2 * np.pi, N, False)]))
    ev, et = rings(R, caps=False); m = len(ev); ev = np.vstack([ev, [(0, 0, 1)]]); et = np.vstack([et, [(m, j, (j + 1) % N) for j in range(N)]])
    if (np.cross(ev[et[0, 1]] - ev[et[0, 0]], ev[et[0, 2]] - ev[et[0, 0]]) @ ev[et[0, 0]]) < 0: et[:len(et) - N] = et[:len(et) - N, ::-1]
    c = EYE * V(s, 1, 1)
    def col_eye(c0, n, c=c):
        d = (c0 - c) / ER; a = np.arccos(np.clip(d[:, 2] / np.linalg.norm(d, axis=1), -1, 1)); o = np.tile(hexc("#fffaf0"), (len(c0), 1)); o[a < .452] = hexc("#4a3a2b"); o[a < .232] = hexc("#17120f"); return o
    part("Eye", (ev * ER + c, et), col_eye, "head", 0)
    g = unit((.13, .15, 1)); a = unit(np.cross((0, 1, 0), g)); b = np.cross(g, a); gc = c + g * (ER + .05)
    part("Eye", (np.array([gc + (a * np.cos(q) + b * np.sin(q)) * .2 for q in np.arange(6) * np.pi / 3]), [(0, i, i + 1) for i in range(1, 5)]), flat("#ffffff"), "head", 0)

# hair: back of the head, and tufts before the ears
def back(P):
    x, y, z = np.abs(P[:, 0]), P[:, 1] - E, P[:, 2]; a = np.arctan2(P[:, 0], -(z - 2)); w = .55 * np.abs(((a * 5.2 + .25 * np.sin(y)) % 2) - 1) + .3 * np.sin(y * 1.1 + 2 * np.sin(a * 5))
    f = stack(P, [(E - 11.2, 7.2, -8.6, 6), (E - 8, 10.0, -10.8, 8), (E - 3, 12.0, -11.7, 10), (E + 6, 12.0, -11.7, 12)], 2.5) + w
    return np.maximum(f, z - (-1.0 - .25 * np.maximum(0, -y)) + .6 * np.sin(y * 1.7))
v, t = carve(back, (0, E - 12, -14), (15, E + 7, 4), .4); part("Hair", even(v, t, lambda v: 2.7 + 0 * v[:, 0], None, True), flat(HAIR), "head", .07)
painted(FC.BURN_MESH, "Hair", .03); painted(FC.BROW_MESH, "Hair", .03); painted(FC.TACHE_MESH, "Hair", .03)

# hat: panels, folded rim, tilted back
N = 16; tl = np.arctan(.40); up, fr = V(0, np.cos(tl), -np.sin(tl)), V(0, np.sin(tl), np.cos(tl)); H0 = V(0, 163.3, 2.6)
def hr(rx, rz, h, sh=0, wob=0): return np.array([H0 + V(1, 0, 0) * rx * np.sin(a) + fr * (rz * np.cos(a) + sh) + up * (h + wob * np.sin(i * 2.4)) for i, a in enumerate((np.arange(N) + .5) * 2 * np.pi / N)])
K = 1.065; rr = [hr(r, r * K, h, s) for r, h, s in ((12.2, 3, 0), (12.7, .3, 0), (13.9, -.35, 0), (14.7, .6, 0), (14.4, 6.2, 0), (13.7, 6.7, 0), (13.3, 6.0, 0), (13.2, 9.0, -.1), (11.6, 12.6, .4), (7.8, 15.6, 1.3), (.05, 17.2, 2.4))]      # like slices of one cone: every panel is flat
ht0 = rings(rr, caps=False); hv0, htt = ht0
def col_hat(c, n):
    i = np.arange(len(c)) // 2; k = i % N; h = (c - H0) @ up; tone = np.array([.0, .07, -.05, .03, -.08, .05, 0, -.03, .08, -.05, .02, -.08, .05, -.02, .07, -.04]); q = tone[(k + (i // N) * 5) % N]; o = hexc(HAT) * (1 + q[:, None] * 1.5); o[(h < .2) | ((h > 5.9) & (h < 6.6))] *= .82; return o
part("Hat", (hv0, htt), col_hat, "head", .02)

# ================= shirt =================
TOR = [(88, 19.6, -13.6, 13.8), (92, 20.6, -14.6, 15), (96, 21.3, -15.2, 15.8), (103, 20.7, -15.4, 16.0), (112, 20.2, -15.5, 15.6), (122, 20.4, -15.6, 14.8), (129, 20.3, -15.0, 13.4), (134, 18.4, -13.4, 11.6), (138, 14.8, -11.2, 9.6), (141, 11.5, -9.6, 8.6), (145, 9, -8.4, 7.8)]
SH, EL, WR = V(19.4, 127.2, -1.2), V(31.5, 104, -1.0), V(38.6, 85, 2.0)
aD = unit(EL - SH)
def torso(P): return stack(P, TOR, 2.5)
def shirt(P):
    P = P.copy(); s = P[:, 0]; P[:, 0] = np.abs(s); x, y, z = P.T
    f = torso(P) + .35 * np.sin(y * .42 + x * .3) * bell(y - 98, 12) + .3 * np.sin(x * .55 + z * .4 + 1) * np.sin(y * .23)
    a = smin(cone(P, SH, SH + aD * 13, 8.3, 7.7), cone(P, SH + aD * 13, SH + aD * 25, 7.7, 7.6), 1); t = (P - SH) @ aD; a = a + .35 * np.sin(t * .7 + z * .5)
    c = np.linalg.norm(P - SH - t[:, None] * aD, axis=1); roll = np.minimum(np.maximum(c - 8.7 - .4 * np.sin(z * .9), np.abs(t - 21.6) - 1.9), np.maximum(c - 8.5 - .4 * np.sin(z * .7 + 2), np.abs(t - 25.6) - 2.3)); a = smin(a, roll, .5)
    f = smin(f, a, 3.0); f = np.maximum(f, -np.maximum(c - 6.9, 20 - t)); return np.maximum(np.maximum(f, 90.5 - y), y - 138.8 + .3 * z)
v, t = carve(shirt, (0, 90, -19), (46, 146, 19), .6)
def keep_shirt(v): t = (np.abs(v) * V(1, 1, 0) + v * V(0, 0, 1) - SH) @ aD; return .55 * (t > 17) * (np.abs(v[:, 0]) > 21)
SV, ST = even(v, t, lambda v: 7.0 - 6.2 * keep_shirt(v), None, True)
def w_shirt(v):
    x, y = np.abs(v[:, 0]), v[:, 1]; Q = v * V(1, 1, 1); Q[:, 0] = x; t = (Q - SH) @ aD; r = np.linalg.norm(Q - SH - t[:, None] * aD, axis=1)
    arm = np.clip((x - 16.0) / 7.5, 0, 1) * np.clip((t + 6) / 9, 0, 1) * (r < 12.5); inner = np.clip((21.5 - x) / 2.5, 0, 1) * (t > 6); arm = arm * (1 - inner * .8); fo = arm * np.clip((t - 25) / 7, 0, 1); side = np.where(v[:, 0] > 0, "L", "R")
    ch = np.clip((y - 104) / 16, 0, 1); sp = np.clip((y - 90) / 10, 0, 1) * (1 - ch); hp = 1 - ch - sp; b = 1 - arm
    return [{"chest": b[i] * ch[i], "spine": b[i] * sp[i], "hips": b[i] * hp[i], "upperarm." + side[i]: arm[i] - fo[i], "forearm." + side[i]: fo[i]} for i in range(len(v))]
part("Shirt", (SV, ST), flat(SHIRT), w_shirt, .035)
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
SEC = np.array([(-2.2, 2.6), (-1.0, 4.0), (.9, 3.3), (2.5, 1.0), (2.2, .1), (4.2, -1.9), (3.9, -4.2), (.2, -4.2)]); rr = []; M = 20
for i in range(M):
    a = (i + .5) * 2 * np.pi / M; c, s = np.cos(a), np.sin(a); front = max(0, c); k = 1 - .42 * front ** 3; ctr_ = V(9.8 * s, 143.6 - 7.2 * front ** 1.6 + (.9 if c < 0 else 0), .4 + (10.6 if c > 0 else 9.2) * c); rad = unit((s, 0, c)); wv = .35 * np.sin(i * 2.1)
    rr.append(np.array([ctr_ + rad * (u * k) + V(0, 1, 0) * (h * k * (.95 if c > 0 else 1.05) + wv) for u, h in SEC + .32 * np.stack([np.sin(i * 1.9 + np.arange(8) * 2.3), np.sin(i * 2.7 + np.arange(8) * 1.7)], 1) * (1 - max(0, front - .8) * 4)]))
scw = lambda v: [{"chest": .75, "neck": .25}] * len(v)
def col_scarf(c, n): o = np.tile(hexc(SCARF), (len(c), 1)); o[n[:, 1] < -.35] *= .86; return o
part("Scarf", rings(rr, closed=True), col_scarf, scw, .05)
def knot(P): f = box(P, (0, 134.6, 14.1), (2.5, 3.1, 2.2), 1.3); return f + .28 * np.cos(P[:, 0] * 2.6) * 1.0 + .012 * (P[:, 1] - 134.6) ** 2 * -1
v, t = carve(knot, (0, 130, 9), (5, 142, 19), .35); part("Scarf", even(v, t, lambda v: 1.5 + 0 * v[:, 0], None, True), col_scarf, "chest", .05)
for s in (1, -1):
    p = [V(.9 * s, 134.6, 14.9), V(3.0 * s, 131.8, 16.0), V(5.3 * s, 128.6, 16.8), V(7.4 * s, 124.6, 16.9)]
    part("Scarf", lock(p, [1.1, 2.0, 2.5, .25], [1.1, 1.2, 1.1, .3], (.1 * s, .15, 1), 5), col_scarf, "chest", .06)
    part("Scarf", lock([q + V(-.9 * s, -.2, .5) for q in p[:3]], [.8, 1.0, .3], [.7, .9, .2], (0, .1, 1)), col_scarf, "chest", .06)

# ================= arms =================
hD = unit((.10, -1, .16)); hW = unit(np.cross(np.cross(hD, unit((-.72, 0, .69))), hD)); hN = np.cross(hW, hD); hN = hN if hN[0] < 0 else -hN   # down the hand, towards the thumb, out of the palm
def arm(P):
    d = unit(WR - EL); f = smin(cone(P, EL - d * 3, EL + d * 6, 5.6, 5.9), cone(P, EL + d * 6, WR, 5.9, 3.7), 1.5); f = smin(f, cone(P, SH + aD * 18, EL, 5.6, 5.5), 1); f = np.maximum(f, 21.5 - (P - SH) @ aD)
    ax = [hW, hD, hN]; pc = WR + hD * 6.3; f = smin(f, box(P, pc, (4.1, 4.6, 1.75), 1.6, ax), 2.4); f = smin(f, cone(P, WR + hD * 2 + hW * 1.5, WR + hD * 5.5 + hW * 3.4 + hN * .8, 2.2, 2.0), 1.2)
    for i, (o, ln, r) in enumerate(((3.3, 1.0, 1.12), (1.1, 1.08, 1.16), (-1.1, 1.02, 1.12), (-3.2, .84, 1.0))):
        a = WR + hD * (10.0 - .25 * abs(i - 1)) + hW * o; q = .22 + .07 * i; b = a + (hD * np.cos(q) + hN * np.sin(q) + hW * o * .03) * 4.0 * ln; q += .42; c = b + (hD * np.cos(q) + hN * np.sin(q)) * 3.0 * ln; q += .35; e = c + (hD * np.cos(q) + hN * np.sin(q)) * 2.0 * ln
        g = np.minimum(np.minimum(cone(P, a, b, r * 1.08, r * 1.02), cone(P, b, c, r * 1.02, r * .95)), cone(P, c, e, r * .95, r * .8)); f = smin(f, g, .25)
    a = WR + hD * 4.6 + hW * 3.9 + hN * 1.0; b = a + (hD * .75 + hW * .62 + hN * .35) * 3.6; c = b + (hD * .97 + hW * .18 + hN * .3) * 3.6; return smin(f, np.minimum(cone(P, a, b, 1.75, 1.5), cone(P, b, c, 1.5, 1.15)), .6)
v, t = carve(arm, (22, 62, -13), (50, 114, 16), .27); A = even(v, t, lambda v: np.interp((v - WR) @ hD, [-4, 3, 8, 10], [4.6, 3.2, 1.7, 1.2]))
def w_arm(v):
    side = "L" if v[0, 0] > 0 else "R"; q = v.copy(); q[:, 0] = np.abs(q[:, 0]); h = np.clip(((q - WR) @ hD + 1.8) / 4, 0, 1); u = np.clip(-((q - EL) @ unit(WR - EL)) / 5 + .3, 0, 1) * (1 - h); return [{"hand." + side: h[i], "upperarm." + side: u[i], "forearm." + side: 1 - h[i] - u[i]} for i in range(len(v))]
def col_arm(c, n): o = np.tile(hexc(SKIN), (len(c), 1)); q = c.copy(); q[:, 0] = np.abs(q[:, 0]); k = np.clip(((q - WR) @ hD - 6) / 10, 0, 1) * .4; return o + (hexc("#e08e6c") - o) * k[:, None]
for m in (A, mirror(*A)): part("Arms", m, col_arm, w_arm, .03)

# ================= trousers =================
HIP, KN, AN = V(10.2, 84, -.4), V(12.9, 49, .6), V(13.6, 11, -2)
def pants(P):
    P = P.copy(); P[:, 0] = np.abs(P[:, 0]); x, y, z = P.T
    f = stack(P, [(68, 18.5, -13, 12.5), (74, 20.6, -14.8, 14), (82, 21.4, -15.4, 14.9), (89, 20.9, -15.0, 15.2), (94.3, 20.7, -14.7, 15.3)], 2.5)
    leg = smin(cone(P, (10.9, 74, -.4), (13.0, 48, .4), 11.4, 10.0), cone(P, (13.0, 48, .4), (13.9, 28, -.6), 10.0, 9.2), 2)
    leg = smin(leg, ell(P, (13.7, 28.5, -.4), (9.9, 5.2, 10.4)), 1.5); f = np.maximum(f, 69 + 0 * y - y + .0 * x); f = smin(f, leg, 1.6); 
    g = smin(stack(P, [(70, 19, -13, 12.5), (82, 21.4, -15.4, 14.9), (94.3, 20.7, -14.7, 15.3)], 2.5), leg, 1.6); f = np.where(y > 70.5, np.minimum(f, g), f)
    a = np.arctan2(z, x - 13); fold = bell(y - 50, 9) * np.sin(y * .62 + 2.2 * np.cos(a * 1 + .6)) * 1.15 + bell(y - 31, 9) * np.sin(y * .85 + 2.6 * np.sin(a * 1.5 + 1)) * 1.3 + bell(y - 73, 7) * np.sin((y * .75 - x * .9)) * .6 * (z > 0) + .5 * np.sin(a * 3 + y * .11) * (y < 80)
    f = f + fold * (y < 84); f = np.maximum(f, 22.2 + .5 * np.sin(a * 4) - y); return np.maximum(f, y - 94.3)
v, t = carve(pants, (0, 20, -18), (26, 96, 18), .6); PV, PT = even(v, t, lambda v: np.interp(v[:, 1], [22, 34, 60, 80], [3.6, 5.0, 6.6, 7.6]), None, True)
def w_pants(v):
    x, y = v[:, 0], v[:, 1]; s = np.where(x > 0, "L", "R"); hp = np.clip((y - 66) / 18, 0, 1); hp = np.maximum(hp, bell(x, 3.5) * .75 * (y > 62)); sh = np.clip((55 - y) / 12, 0, 1); return [{"hips": hp[i], "thigh." + s[i]: (1 - hp[i]) * (1 - sh[i]), "shin." + s[i]: (1 - hp[i]) * sh[i]} for i in range(len(v))]
part("Trousers", (PV, PT), flat(PANTS), w_pants, .06)
band = [np.array([(np.sign(np.sin(a)) * abs(np.sin(a)) ** .8 * (w), y, .3 + np.sign(np.cos(a)) * abs(np.cos(a)) ** .8 * d) for a in np.arange(20) * 2 * np.pi / 20 + 2 * np.pi / 40]) for y, w, d in ((89.3, 21.0, 15.4), (89.5, 21.6, 16.1), (94.4, 21.4, 16.0), (94.8, 20.8, 15.4), (94.0, 19.6, 14.0))]
part("Trousers", rings(band, caps=False), flat("#675a3c"), "hips", .05)
ptree = tree(PV, PT)
def seam(pts, w=.22, lift=.35):
    L, R = [], []
    for x, y in pts:
        for o, q in ((-w, L), (w, R)): q.append(ptree.hit((x + o, y, 40), (0, 0, -1)) - V(0, 0, .3))
    part("Trousers", plank(L, R, np.tile((0, 0, 1.), (len(L), 1)), lift + .3), flat("#4a412c"), w_pants, 0)
seam([(-.5, y) for y in np.linspace(89.6, 75.5, 7)]); seam([(-.5, 75.5), (.6, 74.5), (1.1, 73.8)])
for s in (1, -1): seam([(s * (15.2 + 3.6 * k ** 1.4), 89.6 - 10 * k) for k in np.linspace(0, 1, 6)])
part("Trousers", plank([(-.5, 89.5, 15.9), (-.5, 94.7, 15.8)], [(-.1, 89.5, 15.9), (-.1, 94.7, 15.8)], [(0, 0, 1), (0, 0, 1)], .65), flat("#4a412c"), "hips", 0)
# clips
for s in (1, -1):
    for x, z, d in ((12.7, 15.4, 1), (6.4, -15.3, -1)):
        q = V(x * s, 91.6, z); w, h = 2.35, 2.6; zz = lambda e: z + d * e
        part("Clips", rings([np.array([(x * s - w - g, 91.7 - h - g, zz(e)), (x * s + w + g, 91.7 - h - g, zz(e)), (x * s + w + g, 91.7 + h + g, zz(e)), (x * s - w - g, 91.7 + h + g, zz(e))]) for g, e in ((.1, -1.5), (.1, .9), (-.4, 1.35))]), flat("#a7a6a2"), "hips", .05)

# ================= boots =================
FT = np.radians(17); fx, fz = V(np.cos(FT), 0, -np.sin(FT)), V(np.sin(FT), 0, np.cos(FT)); F0 = V(13.5, 0, -1.5)
def loc(P): q = P - F0; return np.stack([q @ fx, P[:, 1], q @ fz], 1)
def outline(Q, g=0):
    x, z = Q[:, 0], Q[:, 2]; w = np.interp(z, [-9.5, -7.5, -2, 4, 11, 16, 19.5, 21.2], [3.2, 5.0, 5.4, 5.6, 6.7, 6.2, 4.2, 1.5]) + g; return np.maximum(np.abs(x - .25 * np.clip(z / 10, 0, 1)) - w, np.maximum(-9.4 - g - z, z - 21.0 - g)) 
def boot(P):
    Q = loc(P); x, y, z = Q.T; sh = stack(Q, [(3, 5.6, -8.2, 8), (9, 5.4, -7.6, 7.0), (14, 5.6, -7.2, 5.8), (20, 6.3, -7.4, 6.2), (24.2, 6.7, -7.7, 6.5)], 2.4)
    ft = smin(cone(Q, (0, 5.6, 1), (.3, 5.2, 13), 5.6, 5.7), ell(Q, (.3, 5.0, 13.8), (6.3, 4.9, 6.6)), 1.5); ft = smax(ft, outline(Q, -.2), 1.2); f = smin(sh, ft, 2.5); f = np.maximum(f, 2.6 - y)
    f = smin(f, np.maximum(np.abs(x) - 3.3 + .1 * (y - 12), np.maximum(ell(Q, (0, 11.0, 5.0), (5.6, 5.5, 5.8)), 9.0 - y)), .3)              # flap
    f = np.minimum(f, np.maximum(stack(Q, [(3, 6.0, -8.7, -1), (12.5, 5.7, -8.0, -1.4), (13, 5.2, -7.4, -1.8)], 2.4), 0 * y - 10))                       # heel piece
    f = np.maximum(f, -np.maximum(np.abs(x - .0) - .35, np.maximum(16.3 - y, 3 - z)))
    return np.maximum(f, y - 23.6)
v, t = carve(boot, (2, 2, -14), (32, 25, 24), .4); B = even(v, t, lambda v: 3.3 + 0 * v[:, 0])
def col_boot(c, n): q = c.copy(); q[:, 0] = np.abs(q[:, 0]); Q = loc(q); o = np.tile(hexc(BOOT), (len(c), 1)); o[(np.abs(Q[:, 0]) < 3.4) & (Q[:, 1] > 8.8) & (Q[:, 2] > 3)] *= .9; o[(Q[:, 1] > 23.2)] *= .55; o[(Q[:, 2] < -1.2) & (Q[:, 1] < 12.8)] *= .93; return o
RIM = [(-3.0, -9.9), (-5.3, -8.0), (-5.9, -2), (-6.0, 4), (-7.0, 11), (-6.5, 16.2), (-4.2, 19.9), (-.9, 21.4), (2.2, 21.2), (5.3, 19.2), (7.3, 15.5), (7.4, 10.5), (6.2, 4), (5.9, -2), (5.3, -8.0), (3.0, -9.9)]
def slab(pts, lo, hi, g=0): return rings([np.array([F0 + fx * x * k + fz * (z * k + (1 - k) * 5) + V(0, y, 0) for x, z in pts]) for y, k in ((lo, 1 - g), (hi, 1))])
heel = [q for q in RIM if q[1] <= -2]; tread = [q for q in RIM if q[1] >= 4]
S = join(slab(RIM, 1.1, 3.2), slab(heel, 0, 1.4, .0), slab(tread, 0, 1.4, .03))
def w_boot(v):
    s = "L" if v[0, 0] > 0 else "R"; q = v.copy(); q[:, 0] = np.abs(q[:, 0]); Q = loc(q); k = np.clip((Q[:, 1] - 9) / 7, 0, 1); to = np.clip((Q[:, 2] - 9) / 4, 0, 1) * (1 - k); return [{"shin." + s: k[i], "toe." + s: to[i], "foot." + s: 1 - k[i] - to[i]} for i in range(len(v))]
for m in (B, mirror(*B)): part("Boots", m, col_boot, w_boot, .06)
for m in (S, mirror(*S)): part("Boots", m, flat("#5e4735"), w_boot, .05)

# ================= put together: one mesh, one material, colours in the corners =================
toe = F0 + fz * 11 + V(0, 3, 0); BONES = [("hips", None, V(0, 88, 0)), ("spine", "hips", V(0, 98, 0)), ("chest", "spine", V(0, 112, 0)), ("neck", "chest", V(0, 138, 0)), ("head", "neck", V(0, 146, 1))]
for s, x in (("L", V(1, 1, 1)), ("R", V(-1, 1, 1))): BONES += [("upperarm." + s, "chest", SH * x), ("forearm." + s, "upperarm." + s, EL * x), ("hand." + s, "forearm." + s, WR * x), ("thigh." + s, "hips", HIP * x), ("shin." + s, "thigh." + s, KN * x), ("foot." + s, "shin." + s, AN * x), ("toe." + s, "foot." + s, toe * x)]
if len(sys.argv) > 1:
    from finish import finish
    finish(PARTS, sys.argv[1], BONES, rng)
