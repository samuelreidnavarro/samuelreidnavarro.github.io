"""The kit for the women of the village (Samuel, 31 December 2026: "now do this with the women"), in the same way and the same file layout as village.py; ../village.js rolls the dice for both.
The face comes from the son's (young) and the father's (old) corners with a softer jaw, a smaller nose and fuller lips; the body from the father's slices with a waist; hair, headscarves, skirts and aprons are new.
Run: python3 women.py ../women.bin"""
import sys; FILE = sys.argv[1]; sys.argv = ["village.py"]
import village as VG
from village import *
VG.SLOT += ["skirt", "apron", "sock", "gold"]; VG.BASE.update(skirt="#5e5347", apron="#dacdb2", sock="#b9a583", gold="#c99b3c"); BASE = VG.BASE
MEN = list(VG.K); K = VG.K; K.clear(); S_ = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))

# ================= face =================
def soft(F):
    o = {}
    for n, (x, y, z) in F.items():
        if n[0] in "nak" and n not in ("k7", "n5", "a1") and y < -.3: x *= .74; z = 17.0 + (z - 17.0) * .66 if z > 17 else z; y *= .9
        x *= 1 - .14 * S_((-4 - y) / 9); z -= .5 * S_((-12 - y) / 3); y = -12.4 + (y + 12.4) * .84 if y < -12.4 else y; z -= .45 * S_((y - 2.2) / 1) * S_((8 - y) / 2) * (z > 12); o[n] = (x, y, z)
    g = lambda n, dx=0, dy=0, dz=0: o.__setitem__(n, (o[n][0] + dx, o[n][1] + dy, o[n][2] + dz))
    for n, dx, dy, dz in (("u1", -.1, .75, .1), ("x2", 0, .45, 0), ("v0", 0, .38, .2), ("v1", .1, .42, .2), ("u1", -.1, .05, .1), ("l1", 0, -.35, .3), ("x1", 0, -.35, .3), ("x2", 0, -.12, .15), ("l2", 0, -.4, 0), ("x3", 0, -.4, 0), ("e2", 0, .22, 0), ("e3", .1, .25, 0), ("f1", 0, .15, 0), ("f2", 0, .15, 0), ("e5", 0, -.1, 0), ("e6", 0, -.1, 0), ("e4", .1, .18, 0), ("f3", .1, .1, .05)): g(n, dx, dy, dz)
    return o
mixF = lambda A, B, k: {n: tuple(np.array(A[n]) * (1 - k) + np.array(B[n]) * k) for n in A}
yng, old, slp = soft(VG.YOUNG), soft(mixF(VG.YOUNG, VG.OLD, .62)), soft(mixF(VG.YOUNG, VG.SLEEPY, .62)); names, X, tr = FC.fill(old, VG.LINES, FC.U, None, [(5.3, 0, 15)]); half = lambda D: np.array([D[n] for n in names], float)
v, t = FC.both(FC.at(half(old)), tr); vy, _ = FC.both(FC.at(half(yng)), tr); vs, _ = FC.both(FC.at(half(slp)), tr); mid = half(old)[tr].mean(1); slot, col = [], []
for i, k in enumerate(tr):
    g = next(((a, q) for a, s, q in VG.KIND if all(names[j] in s.split() for j in k)), None); y = mid[i, 1]; a, q = g or ("skin", "#cf8f68" if y < -16.6 else "#e9b890"); slot.append(a); col.append(hexc(q))
ar_ = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if ((v[t].mean(1) - V(0, E - 4, 3)) * ar_).sum() > 0 else t[:, ::-1]
piece("face", "Head", v, t, np.array(col * 2), "head", slot * 2, .012, None, (vy - v, vs - v))
for s in (1, -1):
    for nms, back_, sl in (("e1 e2 e3 e4", .55, "lid"), ("e4 e5 e6 e7 e1", .9, "skin")): o, y_, z_ = (VG.rim(nms, back_, s, D) for D in (old, yng, slp)); piece("face", "Head", *o, flat(BASE["lid"] if sl == "lid" else "#e8b18c"), "head", sl, .01, None, (y_[0] - o[0], z_[0] - o[0]))
    # lashes: the dark edge of the lid, drawn out at the corner
    L = lambda D: (np.array([D["e3"], D["e4"], np.array(D["e4"]) + V(1.15, .75, -.5), np.array(D["e3"]) + V(.35, .5, .25), np.array(D["e4"]) * .5 + np.array(D["e3"]) * .5 + V(.5, .5, .3)], float) + V(0, E, .12)) * V(s, 1, 1)
    lt = np.array([(0, 1, 4), (1, 2, 4), (0, 4, 3)]); a, b, c = L(old)[lt[1]]; lt = lt if np.cross(b - a, c - a)[2] > 0 else lt[:, ::-1]; piece("face", "Head", L(old), lt, flat(BASE["lid"]), "head", "lid", 0, None, (L(yng) - L(old), L(slp) - L(old)), solid=False)

# ================= the body: the father's, with a waist =================
KY = [0, 30, 55, 70, 84, 92, 100, 106, 114, 122, 130, 140, 150]; KX = [.76, .76, .78, .85, .91, .86, .755, .74, .79, .82, .81, .74, .74]; KZ = [.86, .82, .82, .9, .95, .88, .75, .73, .80, .84, .84, .82, .82]
def femme(p):
    p = np.atleast_2d(np.asarray(p, float)); x, y, z = p.T; ax = np.abs(x); kx, kz = np.interp(y, KY, KX), np.interp(y, KY, KZ); bust = 3.9 * np.exp(-((ax - 7.6) / 6.2) ** 2 - ((y - 117.5) / 6.6) ** 2) * S_((z - 5) / 6)
    return np.stack([np.sign(x) * (np.minimum(ax, 20) * kx + np.maximum(ax - 20, 0)), y, z * kz + bust], 1)
SH, EL, WR, hD = G["SH"], G["EL"], G["WR"], G["hD"]; JO = [SH - G["aD"] * 12, SH, EL, WR, WR + hD * 30]; IN = V(4.9, 0, 0)
def arm(p, thin=.80):
    p = np.atleast_2d(np.asarray(p, float)); sd = np.where(p[:, 0] < 0, -1, 1)[:, None] * V(1, 0, 0) + V(0, 1, 1); q = p * sd; best = np.full(len(q), 1e9); foot = q.copy()
    for a, b in zip(JO, JO[1:]): d = b - a; k = np.clip((q - a) @ d / (d @ d), 0, 1); f = a + k[:, None] * d; e = np.linalg.norm(q - f, axis=1); foot[e < best] = f[e < best]; best = np.minimum(best, e)
    hand = np.clip(((q - WR) @ hD) / 5, 0, 1)[:, None]; r = foot + (q - foot) * (thin + (.76 - thin) * hand); return (r - IN) * sd
n_sh = 0
for k in MEN:
    k = dict(k); id, nm = k["id"], k["name"]
    if id in ("face", "brow", "tache", "burn", "beard", "beanie", "fringe", "cap", "crown", "messy", "combed", "braces"): 
        if id == "brow": K.append(k)
        continue
    if id == "body":
        if nm == "Shirt": n_sh += 1; k["v"] = femme(k["v"]) if n_sh == 1 else arm(k["v"], .84)
        elif nm == "Arms": k["v"] = arm(k["v"])
        elif nm == "Head": k["v"] = (k["v"] - V(0, 0, -.6)) * V(.80, 1, .80) + V(0, 0, -.6)
        else: k["v"] = femme(k["v"])
        if nm == "Trousers": k["id"] = "trousers"
    elif id in ("open", "scarf", "vest"): k["v"] = femme(k["v"])
    elif id == "ear": k["v"] = (k["v"] - V(0, E - 3, 1)) * V(1, .84, .84) + V(0, E - 3, 1); k["v"][:, 0] = np.sign(k["v"][:, 0]) * (11.0 + (np.abs(k["v"][:, 0]) - 11.4) * .8)
    K.append(k)
bones = [(b, p, (np.where(x[0] < 0, -1, 1) * V(1, 0, 0) + V(0, 1, 1)) * 0 + (arm(x)[0] if b.startswith(("upperarm", "forearm", "hand")) else femme(x)[0] if b != "head" else np.asarray(x))) for b, p, x in G["BONES"]]

# ================= skirt, apron, stockings =================
SK = [(98.6, 14.9, 10.9), (95.2, 15.6, 11.7), (88, 18.6, 14.2), (75, 21.2, 16.6), (58, 23.3, 18.8), (42, 25.2, 20.6), (30.5, 26.6, 21.9)]; NS = 24
def hoop(y, w, d, fold, grow=0., A=None):
    A = np.arange(NS) * 2 * np.pi / NS if A is None else A; f = 1 + fold * np.cos(A * NS / 2); return np.stack([np.sin(A) * (w * f + grow), np.full(len(A), y, float), -.6 + np.cos(A) * (d * f + grow)], 1)
def w_skirt(v):
    x, y = v[:, 0], v[:, 1]; dn = S_((92 - y) / 42) * .86; l = S_(.5 + x / 15); sh = np.clip((48 - y) / 60, 0, .3); return [{"hips": 1 - dn[i], "thigh.L": dn[i] * l[i] * (1 - sh[i]), "thigh.R": dn[i] * (1 - l[i]) * (1 - sh[i]), "shin.L": dn[i] * l[i] * sh[i], "shin.R": dn[i] * (1 - l[i]) * sh[i]} for i in range(len(v))]
fold = [0, .004, .012, .028, .04, .05, .056]
def skirt(id, rows):
    R = [hoop(*r, f) for r, f in rows]; last = R[-1]; C = V(0, 0, -.6); R += [(last - C) * V(.95, 1, .95) + C + V(0, .6, 0), (last - C) * V(.86, 1, .86) + C + V(0, 16, 0)]
    m = rings(R, caps=False); stripes = lambda c, n: hexc(BASE["skirt"]) * np.where((np.arange(len(c)) // (2 * NS))[:, None] >= len(rows) - 1, .6, 1.0); piece(id, "Skirt", *m, stripes, w_skirt, "skirt", .035)
skirt("skirt", list(zip(SK, fold))); skirt("midi", list(zip(SK[:5], fold[:5])) + [((47, 24.4, 19.9), .046)])
band = [hoop(y, w, d, 0) for y, w, d in ((95.0, 15.8, 11.9), (95.4, 16.5, 12.6), (99.4, 15.7, 11.8), (99.6, 14.6, 10.6))]
for id in ("skirt", "midi"): piece(id, "Skirt", *rings(band, caps=False), lambda c, n: np.tile(hexc(BASE["skirt"]) * .84, (len(c), 1)), "hips", "skirt", .03)
def apron(id, y1):
    A = np.arange(-4, 5) * 2 * np.pi / NS; ys = [98.2, 95, 88, 75, 58, y1] if y1 < 55 else [98.2, 95, 88, 75, y1]; T_ = np.array(SK)[::-1]; out = []
    for y in ys: w, d = np.interp(y, T_[:, 0], T_[:, 1]), np.interp(y, T_[:, 0], T_[:, 2]); f = np.interp(y, T_[:, 0], fold[::-1]); g = 1.15 + (.35 if 93 < y < 99 else 0); out.append(hoop(y, w, d, f, g, A * (.72 if y > 97 else .9 if y > 90 else 1)))
    v_ = np.vstack(out); n = len(A); t_ = np.array([q for i in range(len(ys) - 1) for j in range(n - 1) for q in ((i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1), (i * n + j, (i + 1) * n + j + 1, i * n + j + 1))]); a, b, c = v_[t_[0]]; t_ = t_ if np.cross(b - a, c - a)[2] > 0 else t_[:, ::-1]
    hem = lambda c, n_: hexc(BASE["apron"]) * np.where((np.arange(len(c)) // (2 * (n - 1)))[:, None] == len(ys) - 2, 1.0, 1.0); piece(id, "Apron", v_, t_, hem, w_skirt, "apron", .03)
    B_ = [hoop(y, w, d, 0, g) for y, w, d, g in ((94.6, 15.8, 11.9, .8), (94.8, 15.8, 11.9, 1.35), (97.9, 15.6, 11.7, 1.2), (98.1, 15.4, 11.5, .6))]; piece(id, "Apron", *rings(B_, caps=False), lambda c, n: np.tile(hexc(BASE["apron"]) * .9, (len(c), 1)), "hips", "apron", .02)
    for s in (1, -1): p = [V(.6 * s, 96, -12.9), V(3.4 * s, 97.6 if s > 0 else 98, -14.6), V(5.2 * s, 94.5, -14.4)]; piece(id, "Apron", *lock(p, [.7, 1.7, .4], [.6, 1.0, .3], (0, .2, -1)), flat(BASE["apron"]), "hips", "apron", .05); piece(id, "Apron", *lock([V(.5 * s, 95.6, -13.2), V(2.0 * s, 88, -15.6), V(3.2 * s, 80, -17.6)], [.7, 1.3, 1.2], [.4, .5, .3], (0, .1, -1)), flat(BASE["apron"]), "hips", "apron", .05)
apron("apron", 46); apron("apronshort", 57)
def w_leg(v): s = np.where(v[:, 0] > 0, "L", "R"); k = np.clip((54 - v[:, 1]) / 9, 0, 1); return [{"thigh." + s[i]: 1 - k[i], "shin." + s[i]: k[i]} for i in range(len(v))]
C_ = lambda y: femme((np.interp(y, [11, 49, 84], [14.7, 13.4, 10.6]), y, np.interp(y, [11, 49, 84], [-2, .8, -.4])))[0]
for s in (1, -1): R = [CL.tube(C_(y), V(0, 1, 0), r, 8, .5 * (i % 2)) for i, (y, r) in enumerate(((14, 3.9), (24, 4.5), (33, 5.6), (42, 5.2), (50, 5.5), (62, 6.8), (72, 7.4)))]; piece("legs", "Legs", *VG.mirrored(CL.strip(R, [.5 * (i % 2) for i in range(7)]), s), flat(BASE["sock"]), w_leg, "sock", .02)

# ================= hair =================
HW = [(0, 10.4, 15.6), (4.4, 10.1, 15.1), (8.6, 8.2, 12.9), (11.4, 4.6, 9.0), (12.3, .9, 4.2), (12.6, -.8, -2.4), (10.8, -2.4, -9.4), (5.8, -3.0, -12.4), (0, -3.0, -13.0)]
def crown(id, slot, HR, jit, amp, top=17.0, seed=5, e=.62):
    r_ = np.random.default_rng(seed); dv, dt = VG.dome(HR, top, .1, (0, .13, .4, .67, .88), e); inn = dv[:16] * V(.9, 1, .9) + V(0, .4, 0); n_ = r_.uniform(-amp, amp, (48, 3)); dv[:48] += n_; dv[16:32] += (dv[16:32] - V(0, E + 6, 1.6)) * .05
    if slot == "hair": dv[[16, 32, 48]] -= V(0, .75, .35)             # the parting
    dv = np.vstack([inn, dv]); dt = np.vstack([dt + 16, [q for k in range(16) for q in ((k, (k + 1) % 16, (k + 1) % 16 + 16), (k, (k + 1) % 16 + 16, k + 16))]]); a, b, c = (dv[dt[-32:, i]] for i in range(3)); dt[-32:] = dt[-32:] if np.cross(b - a, c - a)[:, 1].sum() < 0 else dt[-32:, ::-1]; piece(id, "Hair" if slot == "hair" else "Hat", dv, dt, flat(BASE[slot]), "head", slot, jit)
crown("crown", "hair", HW, .11, .3, 18.3)
def sweep():
    """the hair in front: parted in the middle, over the temples and behind the ears, in three wide locks a side"""
    for s in (1, -1):
        for P, w, th in (([(.1, 12.4, 15.0), (4.6, 10.7, 15.9), (9.2, 6.9, 13.1), (12.0, 2.4, 8.2), (12.6, -2.6, 3.4)], [1.7, 2.4, 2.5, 2.2, .7], [.5, .9, 1.0, .9, .4]), ([(.2, 16.4, 10.6), (5.4, 14.4, 11.8), (10.4, 9.8, 8.6), (13.0, 3.6, 3.0), (12.9, -1.8, -2.4)], [1.0, 2.6, 2.8, 2.5, .8], [.4, .8, .9, .8, .4])):
            Q = [V(x * s, y + E, z) for x, y, z in P]; piece("sweep", "Hair", *lock(Q, w, th, (.75 * s, .35, .55), 5), flat(BASE["hair"]), "head", "hair", .09)
sweep()
def ball(c, r, n=8):
    c = V(*c); r = V(*r); R = [np.array([c + r * V(np.sin(b) * np.sin(a + k * .4), np.sin(b) * np.cos(a + k * .4), -np.cos(b)) for a in np.arange(n) * 2 * np.pi / n]) for k, b in enumerate((.25, .85, 1.5, 2.15, 2.8))]; return rings(R)
piece("bun", "Hair", *ball((0, E + 7.5, -13.6), (4.9, 4.7, 4.2)), flat(BASE["hair"]), "head", "hair", .1)
piece("lowbun", "Hair", *ball((0, E - 7.2, -12.6), (5.2, 4.2, 3.6)), flat(BASE["hair"]), "head", "hair", .1)
def curtain(id, a0, rows, seed=3):
    """hair that hangs down round the back of the head, from ear to ear"""
    r_ = np.random.default_rng(seed); n = 13; A = np.linspace(a0, 2 * np.pi - a0, n); out = []
    for i, (y, w, f, b) in enumerate(rows): c, d = (f + b) / 2, (f - b) / 2; out.append(np.stack([np.sin(A) * w, y + E + (r_.uniform(-1.1, .9, n) if i == len(rows) - 1 else r_.uniform(-.4, .4, n)), c + np.cos(A) * d], 1) * V(1, 1, 1) * (1 + (np.arange(n) % 2)[:, None] * V(.035, 0, .035) * (i > 0)))
    O = np.stack(out); I_ = O * V(.86, 1, .86) + V(0, .8, 0); slices = [np.vstack([O[:, j], I_[::-1, j]]) for j in range(n)]; piece(id, "Hair", *rings(slices), flat(BASE["hair"]), "head", "hair", .08)
curtain("long", 1.18, [(7.0, 11.3, 10.6, -11.6), (2.0, 13.2, 12.0, -13.9), (-5, 13.5, 12.2, -13.9), (-13, 13.2, 11.0, -13.6), (-21, 12.4, 8.6, -13.8), (-28, 10.6, 6.0, -13.9)])
curtain("bob", .92, [(7.0, 11.3, 10.8, -11.6), (2.0, 13.3, 12.6, -13.9), (-4, 13.8, 13.0, -13.8), (-10, 13.8, 12.6, -13.0), (-14.5, 12.4, 11.4, -11.4)], 8)
def braid(id, P, r0):
    P = [V(x, y + E, z) for x, y, z in P]; from_ = np.array(P); tt = np.linspace(0, len(P) - 1, 17); q = np.stack([np.interp(tt, range(len(P)), from_[:, i]) for i in range(3)], 1); R = []
    for i, p in enumerate(q): d = unit(q[min(i + 1, 16)] - q[max(i - 1, 0)]); w = unit(np.cross(d, (0, 0, 1))); u = np.cross(w, d); r = r0 * (1.12 if i % 2 else .78) * (1 - .35 * i / 16) * (1 if i < 15 else .55 if i == 15 else 1.0); sw = .35 * r0 * (1 if i // 2 % 2 else -1); R.append(np.array([p + w * (np.cos(a) * r + sw) + u * np.sin(a) * r * .85 for a in np.arange(6) * np.pi / 3]))
    piece(id, "Hair", *rings(R), flat(BASE["hair"]), "head", "hair", .1)
braid("braid", [(8.6, -5, -7.5), (11.2, -13, -2.0), (10.6, -20, 6.4), (9.0, -28, 12.0), (8.4, -36, 16.2), (8.0, -43, 17.6)], 2.6)

# ================= headscarf, tied under the chin; and one tied at the nape =================
FR = [[(0, 8.9, 17.7), (5.6, 8.4, 16.7), (9.6, 5.9, 13.7), (11.5, .8, 10.0), (11.4, -6.0, 9.6), (9.2, -12.0, 10.6), (5.4, -16.4, 12.6), (1.0, -18.9, 13.4)],
      [(0, 14.9, 12.6), (6.0, 13.8, 11.4), (11.0, 9.6, 8.2), (13.4, 2.4, 4.9), (13.1, -5.5, 4.2), (10.6, -12.2, 5.4), (6.5, -17.2, 8.4), (1.5, -19.8, 11.4)],
      [(0, 17.9, 1.2), (6.8, 16.3, .2), (11.8, 11.0, -1.4), (14.0, 3.0, -2.4), (13.2, -5.0, -2.8), (10.6, -11.4, -1.8), (7.6, -16.4, 2.2), (1.9, -19.9, 7.8)],
      [(0, 8.4, -13.2), (5.8, 7.6, -12.4), (10.2, 4.2, -10.4), (12.1, -2.0, -8.8), (11.3, -8.0, -7.0), (9.6, -12.6, -4.2), (7.6, -16.4, -.2), (2.0, -19.6, 5.4)],
      [(0, -7.0, -13.9), (3.2, -6.8, -13.4), (6.0, -7.2, -12.3), (8.0, -8.8, -10.6), (8.8, -11.2, -8.0), (8.6, -14.2, -4.6), (7.0, -17.0, -.6), (2.0, -19.4, 4.6)],
      [(0, -19.0, -15.6), (2.2, -17.4, -15.0), (4.4, -15.8, -13.8), (6.4, -14.8, -12.0), (7.8, -14.8, -8.8), (8.0, -16.0, -5.0), (6.8, -17.6, -.9), (2.0, -19.4, 4.2)]]
def kerchief():
    P = np.array(FR, float); P = np.concatenate([P[:1] * V(.95, .97, 1) - V(0, 0, 1.6), P]); h_, n = P.shape[:2]; P[..., 1] += E; vv = P.reshape(-1, 3); q = np.array([z for i in range(h_ - 1) for j in range(n - 1) for z in ((i * n + j, i * n + j + 1, (i + 1) * n + j + 1), (i * n + j, (i + 1) * n + j + 1, (i + 1) * n + j))]); row = np.array([i for i in range(h_ - 1) for j in range(n - 1) for z in (0, 1)]); a, b, c = (vv[q[row > 0]][:, i] for i in range(3)); flip = (np.cross(b - a, c - a) * ((a + b + c) / 3 - V(0, E, 0))).sum() < 0; q = q[:, ::-1] if flip else q
    sl = np.where(row <= 1, "band", "hat"); cc = np.array([hexc(BASE[x]) for x in sl])
    for s in (1, -1): piece("kerchief", "Headscarf", *VG.mirrored((vv, q), s), cc, "head", sl, .035)
    piece("kerchief", "Headscarf", *ball((0, E - 19.6, 13.0), (1.9, 1.7, 1.5), 6), flat(BASE["band"]), "head", "band", .05)
    for s in (1, -1): piece("kerchief", "Headscarf", *lock([V(.8 * s, E - 19.8, 13.4), V(2.8 * s, E - 22.6, 15.0), V(4.6 * s, E - 26.6, 15.4)], [.9, 1.9, .4], [.7, .8, .3], (.1 * s, .2, 1), 5), flat(BASE["band"]), "head", "band", .06)
kerchief()
HB = [(0, 12.4, 15.2), (5.0, 11.9, 14.5), (9.8, 9.6, 11.2), (12.8, 5.0, 6.8), (13.5, 1.2, 1.8), (13.2, -2.0, -4.0), (11.0, -4.6, -10.0), (6.0, -6.0, -13.0), (0, -6.6, -13.8)]; crown("bandana", "hat", HB, .035, .12, 19.0, 7)
piece("bandana", "Headscarf", *ball((0, E - 5.6, -14.4), (2.0, 1.7, 1.5), 6), flat(BASE["hat"]), "head", "hat", .05)
for s in (1, -1): piece("bandana", "Headscarf", *lock([V(.6 * s, E - 6.0, -14.8), V(2.8 * s, E - 9.8, -16.2), V(4.2 * s, E - 15, -16.0)], [.9, 2.0, .4], [.6, .7, .3], (.1 * s, .1, -1), 5), flat(BASE["hat"]), "head", "hat", .06)
for s in (1, -1): piece("rings", "Earrings", *VG.mirrored(ball((12.9, E - 8.9, 2.6), (.55, 1.25, .8), 5), s), flat(BASE["gold"]), "head", "gold", .05, solid=False)

if __name__ == "__main__":
    under = ("face", "ear", "body", "hairlow", "open", "skirt", "legs"); shade_all(K, under, {"scarf": ("open",), "kerchief": ("ear", "hairlow"), "bandana": ("hairlow",), "sweep": ("hairlow",), "bald": ("hairlow",), "crown": ("hairlow",), "wreath": ("hairlow",), "midi": ("skirt",), "trousers": ("skirt", "legs")}); save(K, bones, FILE)
