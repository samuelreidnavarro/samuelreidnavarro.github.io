"""The kit for the people of the village: heads, hats, hair, beards and clothes that ../village.js puts together by the roll of the dice (Samuel, 31 December 2026: "a system in which the village drunkards are procedurally generated... in the style that we have established now").
Everything comes from the father (father.py, face.py) and his son (son.py), in the father's measures. Colours are not baked: each triangle knows its slot (skin, shirt, hair ...) and how much lighter or darker than the slot it is.
Run: python3 village.py ../village.bin (needs shapely too)"""
import sys, json, struct, contextlib, io; OUT = sys.argv[1] if len(sys.argv) > 1 else None; sys.argv = ["father.py"]
from kit import *
G = {"__name__": "father", "__file__": "father.py"}
with contextlib.redirect_stdout(io.StringIO()): exec(compile(open("father.py").read(), "father.py", "exec"), G)
import son, face as FC, cloth as CL
from finish import shade
E, hexc, flat, PARTS = G["E"], G["hexc"], G["flat"], G["PARTS"]
SLOT = ["skin", "nose", "blush", "bag", "lip", "hair", "brow", "beard", "hat", "band", "shirt", "placket", "strap", "scarf", "vest", "pants", "boot", "clip", "white", "iris", "black", "lid"]
BASE = dict(skin="#e9b890", nose="#e19377", blush="#e39a74", bag="#d8935f", lip="#d98f74", hair="#684f38", brow="#7a6049", beard="#6a523e", hat="#6f6154", band="#4b443d", shirt="#dacdb2", placket="#dacdb2", strap="#85603f", scarf="#c9643a", vest="#60553a", pants="#60553a", boot="#885a3a", clip="#a7a6a2", white="#f7eee2", iris="#5f4833", black="#17120f", lid="#50301f")
K = []                                                           # the pieces
def piece(id, name, v, t, color, bones, slot, jit=.02, beard=None, moves=None, solid=True):
    v, t = np.asarray(v, float), np.asarray(t); a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-3; t = t[ok]; n = n[ok] / ar[ok, None]; col = color(((a + b + c) / 3)[ok], n) if callable(color) else np.asarray(color)[ok]
    if len(col) != len(t): col = np.asarray(col)[ok]
    s = np.array([slot] * len(t)) if isinstance(slot, str) else np.asarray(slot)[ok]; base = np.array([hexc(BASE[q]) for q in s]); K.append(dict(id=id, name=name, v=v, t=t, tone=col / base * (1 + jit * rng.uniform(-1, 1, len(t)))[:, None], slot=np.array([SLOT.index(q) for q in s]), bn=[{bones: 1}] * len(v) if isinstance(bones, str) else bones(v), beard=np.zeros(len(t), int) if beard is None else np.asarray(beard)[ok], moves=moves, solid=solid))
rng = np.random.default_rng(11); mirrored = lambda m, s: (m[0] * V(s, 1, 1), m[1] if s > 0 else m[1][:, ::-1])

# ================= the face: the father's, with the son's mouth, so that it also works without a moustache =================
OLD = dict(FC.F); YOUNG = dict(FC.F); LINES = son.face(YOUNG, FC.SEG); MOUTH = "v0 v1 u1 l0 l1 x1 x2 l2 x3 u2 k7 r6".split()
for n in MOUTH: OLD[n] = YOUNG[n]
# drinking makes the lids heavy
SLEEPY = dict(OLD); SLEEPY.update({n: (OLD[n][0], OLD[n][1] - d, OLD[n][2] + z) for n, d, z in (("e2", .62, .12), ("e3", .66, .15), ("f1", .42, .1), ("f2", .46, .12), ("e4", .12, 0), ("f3", .2, 0), ("e5", -.12, 0), ("e6", -.14, 0), ("b2", .2, .15), ("d2", .35, .1), ("b3", .3, .2), ("d3", .15, .1), ("d1", .15, 0))})
names, X, tr = FC.fill(OLD, LINES, FC.U, None, [(5.3, 0, 15)]); at = {n: i for i, n in enumerate(names)}; half = lambda D: np.array([D[n] for n in names], float); v, t = FC.both(FC.at(half(OLD)), tr); vy, _ = FC.both(FC.at(half(YOUNG)), tr); vs, _ = FC.both(FC.at(half(SLEEPY)), tr)
KIND = [("lip", "v0 v1 u1 l0", "#c98a70"), ("lip", "l0 u1 x2 x1 l1", "#dba085"), ("skin", "l1 x1 x2 x3 l2", "#d8a07c")] + [({"b1 b3 b4 d1 d2": "bag", "n1 a3 n2": "nose", "n2 a3 a4": "nose", "n2 n3 a4 a5": "nose", "n3 n4 a5 a6": "nose", "n4 n5 a6 k3": "nose", "a3 a4 k1 k4": "nose", "a4 a5 k1 k2": "nose", "a5 a6 k2 k3": "nose", "k1 k2 k4 k5": "nose", "q3 q5 q6 q8": "blush", "q4 q3 q6 r2": "blush", "q2 q3 q5 q9": "blush"}.get(" ".join(s.split()[:5 if s.startswith("b1") else 4]), "skin"), s, q) for s, q in FC.TONE if not s.startswith(("l0 u1", "l1 x1"))]
mid = half(OLD)[tr].mean(1); slot, col = [], []
for i, k in enumerate(tr):
    g = next(((a, q) for a, s, q in KIND if all(names[j] in s.split() for j in k)), None); y = mid[i, 1]; a, q = g or ("skin", "#cf8f68" if y < -17.4 else "#e4b28e" if y < -11.6 else "#e9b890"); slot.append(a); col.append(hexc(q))
hairy = lambda c: (c[:, 1] < np.interp(c[:, 0], [0, 3.6, 5, 7, 8.6, 9.6, 10.3, 10.8], [-7.2, -7.2, -8.0, -9.0, -9.3, -8.4, -7.0, -3.4])) & (c[:, 2] > .5) & (np.array(slot) != "lip")
hb = hairy(mid); area = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); out = ((v[t].mean(1) - V(0, E - 4, 3)) * area).sum() > 0; t = t if out else t[:, ::-1]; skin_t = t
piece("face", "Head", v, t, np.array(col * 2), "head", slot * 2, .012, np.r_[hb, hb], (vy - v, vs - v))
def rim(nms, back, s, D): keep = dict(FC.F); FC.F.clear(); FC.F.update(D); m = FC.rim_mesh(nms, back, s); FC.F.clear(); FC.F.update(keep); return m
for s in (1, -1):
    for nms, back, sl in (("e1 e2 e3 e4", .55, "lid"), ("e4 e5 e6 e7 e1", .9, "skin")): o, y_, z_ = (rim(nms, back, s, D) for D in (OLD, YOUNG, SLEEPY)); piece("face", "Head", *o, flat(BASE["lid"] if sl == "lid" else "#e8b18c"), "head", sl, .01, None, (y_[0] - o[0], z_[0] - o[0]))
def painted(id, name, m, slot, jit=.03, two=True):
    c = np.array([hexc(q) for q in m[2]])
    for s in (1, -1) if two else (1,): piece(id, name, *mirrored(m, s), c, "head", slot, jit)
painted("ear", "Head", FC.ear(), "skin", .02); painted("brow", "Hair", FC.BROW_MESH, "brow"); painted("tache", "Hair", FC.TACHE_MESH, "beard"); bm = FC.BURN_MESH; painted("burn", "Hair", (bm[0], bm[1], ["#%02x%02x%02x" % tuple(int(int(q[i:i + 2], 16) * .87) for i in (1, 3, 5)) for q in bm[2]]), "hair")
for nm, v_, t_, c_, b_, j_ in PARTS:
    if nm == "Eye": piece("eye", nm, v_, t_, c_, b_, "white", 0, solid=False); k = K[-1]; cc = k["tone"] * hexc(BASE["white"]); dark = cc.max(1); k["slot"] = np.where(dark < .12, SLOT.index("black"), np.where(dark < .6, SLOT.index("iris"), SLOT.index("white"))); k["tone"] = cc / np.array([hexc(BASE[SLOT[q]]) for q in k["slot"]])
# a beard: the shaded part of the face, lifted off the skin, longer at the chin
ctr = v[t].mean(1) - V(0, E, 0); on = np.r_[hb, hb] & (ctr[:, 2] > 3) & ~((ctr[:, 1] > -10.4) & (np.abs(ctr[:, 0]) < 4.4)); use = np.unique(t[on]); edge = np.intersect1d(use, np.unique(t[~on])); mp = np.full(len(v), -1); mp[use] = np.arange(len(use)); rel = v[use] - V(0, E, 0); o = rel * V(1, 0, 1) - V(0, 0, 4); o /= np.linalg.norm(o, axis=1)[:, None]; low = np.clip((-9 - rel[:, 1]) / 8, 0, 1); lift = np.where(np.isin(use, edge) & (rel[:, 1] > -16.5), .22, 1.0 + .8 * low)
under = np.clip((-15.5 - rel[:, 1]) / 2, 0, 1) * np.clip(rel[:, 2] / 9, 0, 1); bv = v[use] + o * lift[:, None] + V(0, -1, 0) * (under * 2.1)[:, None]; bt = mp[t[on]]; r_ = np.random.default_rng(4); h_ = len(bt) // 2; bc = r_.uniform(.8, 1.12, h_); bc = np.r_[bc, bc]
piece("beard", "Hair", bv, bt, hexc(BASE["beard"]) * bc[:, None], "head", "beard", .03, None, (vy[use] - v[use], vs[use] - v[use]))

# ================= hair and hats =================
fh = [p for p in PARTS if p[0] == "Hair"]; back = fh[0]; strips = fh[-2:]
piece("hairlow", "Hair", *back[1:3], back[3], "head", "hair", .07)
for p in strips: piece("hairlow", "Hair", *p[1:3], p[3], "head", "hair", .05)
for p in PARTS:
    if p[0] == "Hat": c_ = p[3](p[1][p[2]].mean(1), None) if len(p[2]) > 100 else None; piece("felt", "Hat", p[1], p[2], p[3], "head", "hat", .03)
for k in K:                                                       # the band, and the lining, by their colour
    if k["id"] == "felt": q = (k["tone"] * hexc(BASE["hat"])); isb = np.abs(q / hexc(BASE["band"]) - 1).max(1) < .12; k["slot"] = np.where(isb, SLOT.index("band"), k["slot"]); k["tone"] = np.where(isb[:, None], q / hexc(BASE["band"]), k["tone"])
def takes(id, name, slot, base, only=None):
    def f(nm, mesh, color, bones, jitter=.045):
        if only is None or nm == only: n0 = len(mesh[1]); vv, tt = np.asarray(mesh[0], float), np.asarray(mesh[1]); a, b, c = vv[tt[:, 0]], vv[tt[:, 1]], vv[tt[:, 2]]; nn = np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); ok = ar > 1e-3; piece(id, name, vv, tt[ok], color(((a + b + c) / 3)[ok], nn[ok] / ar[ok, None]) / hexc(base) * hexc(BASE[slot]), bones, slot, jitter)
    return f
son.beanie(E, takes("beanie", "Hat", "hat", son.COL["HAT"], "Beanie"), hexc); son.beanie(E, takes("fringe", "Hair", "hair", "#745941", "Hair"), hexc)
# flat cap: a low crown that leans over a short peak
def cap():
    N = 18; tl = .20; up, fr = V(0, np.cos(tl), -np.sin(tl)), V(0, np.sin(tl), np.cos(tl)); H = V(0, E + 5.0, 2.6); A = np.arange(N) * 2 * np.pi / N
    ring = lambda r, h, sh, drop=0., k=1.08: np.array([H + V(1, 0, 0) * r * np.sin(a) + fr * (r * k * np.cos(a) + sh) + up * (h - drop * max(0, np.cos(a)) ** 2) for a in A])
    R = [ring(12.0, 2.6, 0), ring(12.5, .1, 0), ring(13.0, -.1, 0), ring(13.6, 1.2, 0), ring(15.0, 3.7, .7, 1.3), ring(14.6, 5.0, .9, 1.7), ring(11.6, 6.6, .3, 1.2), ring(6.0, 7.5, -.4, .3), ring(.05, 7.7, -.5)]
    q = np.array([.0, .05, -.05, .04, -.06, .03, .06, -.04, -.02]); piece("cap", "Hat", *rings(R, caps=False), lambda c, n: hexc(BASE["hat"]) * (1 + q[np.abs(np.round(np.arctan2(c[:, 0], c[:, 2] - 2) / (2 * np.pi / N) - .5).astype(int)) % 9])[:, None], "head", "hat", .03)
    L = []
    for a in np.radians(np.linspace(-68, 68, 10)):
        k = np.cos(a / np.radians(68) * np.pi / 2) ** .55; o = V(1, 0, 0) * np.sin(a) + fr * np.cos(a) * 1.08; i = H + o * 12.4 + up * .3; e = H + o * (13.2 + 5.6 * k) - up * (1.5 * k + .1); L.append(np.array([i, i + up * .9, e + up * .45, e]))
    piece("cap", "Hat", *rings(L), lambda c, n: np.tile(hexc(BASE["hat"]) * .9, (len(c), 1)), "head", "hat", .03)
cap()
# nothing on the head: a bald crown, or hair over it
RIM = [(0, 10.5, 15.2), (4.2, 10.3, 14.4), (7.8, 9.8, 12.0), (10.0, 8.8, 7.5), (10.4, 7.5, 1.0), (10.3, 5.0, -3.6), (8.3, 4.8, -7.4), (4.4, 5.0, -9.0), (0, 5.0, -9.4)]
full = lambda P: np.array(P + [(-x, y, z) for x, y, z in P[-2:0:-1]], float)
def dome(P, top, grow, us=(0, .34, .66, .88), e=.8):
    P = full(P); c = V(0, 0, 1.6); R = []
    for u in us: k = np.cos(u * np.pi / 2) ** e; s = np.sin(u * np.pi / 2); q = P * V(1, 0, 1); q = c + (q - c) * (k * (1 + grow / 11)) ; q[:, 1] = P[:, 1] * (1 - s) + top * s; R.append(q)
    R.append(np.tile(V(0, top + .25, .8), (len(P), 1)) + (P - c) * V(.004, 0, .004)); return rings([r + V(0, E, 0) for r in R], caps=False)
bv_, bt_ = dome(RIM, 17.0, 0); lowr = bv_[:16].copy(); bk_ = lowr[:, 2] < 0; lowr[bk_] = lowr[bk_] * V(.9, 1, .86) - V(0, 8, 0); lowr[~bk_] = lowr[~bk_] * V(.985, 1, .985) - V(0, 3, 0); bt_ = np.vstack([bt_ + 16, [q for k in range(16) for q in ((k, (k + 1) % 16 + 16, (k + 1) % 16), (k, k + 16, (k + 1) % 16 + 16))]]); bv_ = np.vstack([lowr, bv_]); q_ = bt_[-32:]; a, b, c = (bv_[q_[:, i]] for i in range(3)); bt_[-32:] = q_ if (np.cross(b - a, c - a) * ((a + b + c) / 3 - V(0, E + 5, 2)) * V(1, 0, 1)).sum() > 0 else q_[:, ::-1]
piece("bald", "Head", bv_, bt_, flat("#e4ae86"), "head", "skin", .02)
v_, t_ = carve(G["back"], (0, E - 12, -14), (15, E + 7, 4), .4); piece("wreath", "Hair", *even(v_, t_, lambda v: 4.0 + 0 * v[:, 0], None, True), flat(BASE["hair"]), "head", "hair", .07)
hr_ = np.random.default_rng(2); HR = [(0, 8.8, 16.4), (4.2, 9.5, 15.6), (7.7, 9.7, 13.4), (10.9, 6.0, 9.2), (11.5, 5.0, 3.0), (11.8, 2.6, -4.0), (9.7, 1.6, -9.6), (5.2, 1.4, -11.6), (0, 1.4, -12.1)]
dv, dt = dome(HR, 17.4, .1, (0, .13, .4, .67, .88), .62); inn = dv[:16] * V(.9, 1, .9) + V(0, .5, 0); dv[:48] += hr_.uniform(-.38, .38, (48, 3)) * V(1, 1, 1); dv[16:32] += (dv[16:32] - V(0, E + 6, 1.6)) * .05
dv = np.vstack([inn, dv]); dt = np.vstack([dt + 16, [q for k in range(16) for q in ((k, (k + 1) % 16, (k + 1) % 16 + 16), (k, (k + 1) % 16 + 16, k + 16))]]); a, b, c = (dv[dt[-32:, i]] for i in range(3)); dt[-32:] = dt[-32:] if (np.cross(b - a, c - a)[:, 1]).sum() < 0 else dt[-32:, ::-1]
piece("crown", "Hair", dv, dt, flat(BASE["hair"]), "head", "hair", .09); ctree = tree(dv, dt)
def tufts(id, L):
    for p, w, th in L:
        q = []
        for x, y, z in p: h = ctree.hit((x, E + 40, z), (0, -1, 0)) if y is None or y < 3 else None; q.append(V(x, h[1] + (y or 0), z) if h is not None else V(x, E + (y or 0), z))
        piece(id, "Hair", *lock(q, w, th, (q[1][0] * .06, .6, .8), 5), flat(BASE["hair"]), "head", "hair", .1)
# uncombed: locks that fall over the forehead, a few that stand up. combed: long strands from one side to the other
tufts("messy", [([(x, .2, 12.2), (x + a, 9.6 + b, 16.4 - abs(x) * .24), (x + 2 * a, 7.2 + b, 17.0 - abs(x) * .3)], [1.6, 2.0, .25], [1.0, 1.1, .2]) for x, a, b in ((-6.6, -.7, .2), (-3.4, .9, -.5), (.2, .6, .3), (3.4, .9, -.7), (6.4, .5, .4))] + [([(x, 0, z), (x + a, 1.5, z - 1.6), (x + 2.2 * a, 2.0, z - 3.6)], [2.0, 1.9, .3], [.9, 1.0, .2]) for x, z, a in ((-3.6, 6, -1), (2.0, 7, .9), (.2, 1, -.6), (5.4, 2, 1.2), (-6.2, 0, -1.4))])
tufts("combed", [([(-8.6, .1, z), (-3.0, .5, z + 1.2), (3.6, .5, z + .9), (8.6, .1, z - .6)], [1.2, 1.9, 1.8, .4], [.7, .9, .9, .3]) for z in (11.0, 7.6, 4.0, .4)])

# ================= clothes =================
neck = np.array([(7.7 * np.sin(a), 137, -.6 + 7.4 * np.cos(a)) for a in G["ang"]]); piece("body", "Head", *rings([neck] + [np.array([(8.37 * np.sin(a), E + y, z + 8.37 * np.cos(a)) for a in G["ang"]]) for y, z in ((-15.5, .4), (-8, 1.2))], caps=False), flat("#d99f79"), "head", "skin", .02)
sh = [p for p in PARTS if p[0] == "Shirt"]
for p in sh[:3]:
    if p is not sh[0]:                                            # without braces nothing hides the tops of the sleeves: they start inside the shoulder
        q = p[1].copy(); sd = np.sign(q[:, 0].mean()); c = (G["SH"] - G["aD"] * 9) * V(sd, 1, 1); i = np.abs((q * V(sd, 1, 1) - G["SH"]) @ G["aD"] + 9) < 1; q[i] = c + (q[i] - c) * .55 + V(-2.2 * sd, -.3, 0)
        p = (p[0], q, *p[2:])
    piece("body", "Shirt", *p[1:3], p[3], p[4], "shirt", .02)
piece("scarf", "Head", *rings([CL.scarf(G["ang"]) * V(.96, 1, .96) - V(0, 1.6, 0), np.array([(7.4 * np.sin(a), E - 14, .6 + 7.4 * np.cos(a)) for a in G["ang"]])], caps=False), flat("#d99f79"), lambda v: [{"chest": .75, "neck": .25}] * len(v), "skin", .02)
piece("scarf", "Shirt", *sh[3][1:3], flat("#b7a88a"), sh[3][4], "placket", 0, solid=False)
Y = np.linspace(127, 92.5, 13); L, R = ([G["on"](k * .22, y, 1) - V(0, 0, .3) for y in Y] for k in (-1, 1)); piece("open", "Shirt", *plank(L, R, np.tile((0, 0, 1.), (13, 1)), .42), flat("#b7a88a"), sh[3][4], "placket", 0, solid=False)
def collar(nm, mesh, color, bones, jitter=.045): piece("open", nm, mesh[0], mesh[1], color, bones, "skin" if nm == "Head" else "shirt", jitter)
son.collar(E, collar, flat, G["on"], G["w_shirt"])
for a, id, s in (("Scarf", "scarf", "scarf"), ("Braces", "braces", "strap"), ("Clips", "braces", "clip"), ("Trousers", "body", "pants"), ("Arms", "body", "skin"), ("Boots", "body", "boot")):
    for p in PARTS:
        if p[0] == a: piece(id, a, p[1], p[2], p[3], p[4], s, p[5])
# waistcoat: the shirt's own skin, a little larger, cut open in front
import trimesh
sv, st = sh[0][1:3]; m = trimesh.Trimesh(sv, st, process=False); tv = sv + np.asarray(m.vertex_normals) * V(1, .3, 1) * 1.05; m = trimesh.Trimesh(tv, st, process=False)
cutm = trimesh.intersections.slice_mesh_plane; R_ = cutm(m, (1, 0, 0), (0, 0, 0)); ft = cutm(cutm(R_, (0, 0, 1), (0, 0, 0)), unit((1, -.30, 0)), (3.4, 112, 0)); lowf = cutm(cutm(R_, (0, 0, 1), (0, 0, 0)), (0, -1, 0), (0, 112, 0)); upf = cutm(ft, (0, 1, 0), (0, 112, 0)); lowf = cutm(lowf, unit((1, .16, 0)), (2.6, 112, 0)); bk = cutm(R_, (0, 0, -1), (0, 0, 0))
vm = trimesh.util.concatenate([upf, lowf, bk]); vm = cutm(cutm(vm, (0, -1, 0), (0, 137.5, 0)), (0, 1, 0), (0, 95.6, 0)); keep = vm.area_faces > .02
for s in (1, -1): piece("vest", "Waistcoat", *mirrored((np.asarray(vm.vertices), np.asarray(vm.faces)[keep]), s), flat(BASE["vest"]), G["w_shirt"], "vest", .035)

# ================= soft contact shade: every piece on the bare man =================
def corners(k): P = k["v"][k["t"]].reshape(-1, 3); a, b, c = P[0::3], P[1::3], P[2::3]; n = np.cross(b - a, c - a); n = np.repeat(n / np.linalg.norm(n, axis=1)[:, None], 3, 0); return P + (np.repeat((a + b + c) / 3, 3, 0) - P) * .06, n
BARE = ("face", "ear", "body", "hairlow", "scarf"); INSTEAD = {"open": ("scarf",), **{k: ("hairlow",) for k in ("wreath", "crown", "bald", "messy", "combed")}}
def shade_all(K, BARE=BARE, INSTEAD=INSTEAD):
    """each piece on the bare figure; INSTEAD: what comes off when a piece is worn"""
    basic = [k for k in K if k["id"] in BARE and k["solid"]]
    for id in dict.fromkeys(k["id"] for k in K):
        own = [k for k in K if k["id"] == id]; w = basic if id in BARE else [k for k in basic if k["id"] not in INSTEAD.get(id, ())] + [k for k in own if k["solid"]]; T_ = tree(*join(*[(k["v"], k["t"]) for k in w]))
        for k in own:
            if id == "eye": k["ao"] = np.ones(len(k["t"]) * 3); continue
            ao = shade(*corners(k), T_); k["ao"] = .2 * ao + .8 * np.repeat(ao.reshape(-1, 3).mean(1), 3)

def save(K, bones, out):
    ids = [b[0] for b in bones]; B = [b"", b"", b"", b"", b"", b"", b"", b"", b""]; head = []
    for k in K:
        n = len(k["v"]); J, W = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.uint8)
        for i, w in enumerate(k["bn"]):
            w = sorted(((q, ids.index(b)) for b, q in w.items() if q > .01), reverse=True)[:4]; s = sum(q for q, _ in w); r = [round(q / s * 255) for q, _ in w]; r[0] += 255 - sum(r)
            for j, (_, b) in enumerate(w): J[i, j], W[i, j] = b, r[j]
        B[0] += np.round(k["v"] * 100).astype("<i2").tobytes(); B[1] += k["t"].astype("<u2").tobytes(); B[2] += J.tobytes(); B[3] += W.tobytes(); B[4] += k["slot"].astype(np.uint8).tobytes(); B[5] += k["beard"].astype(np.uint8).tobytes(); B[6] += np.round(np.clip(k["tone"] * 128, 0, 255)).astype(np.uint8).tobytes(); B[7] += np.round(np.clip(k["ao"], 0, 1) * 255).astype(np.uint8).tobytes()
        if k["moves"]: B[8] += b"".join(np.round(q * 100).astype("<i2").tobytes() for q in k["moves"])
        head.append([k["id"], k["name"], n, len(k["t"]), int(bool(k["moves"])), int(k["bn"][0] == {"head": 1})])
    h = json.dumps({"slots": SLOT, "pieces": head, "bones": [[b, ids.index(p) if p else -1, *np.round(x, 2).tolist()] for b, p, x in bones]}).encode(); open(out, "wb").write(struct.pack("<I", len(h)) + h + b"".join(B))
    import collections; c = collections.Counter()
    for k in K: c[k["id"]] += len(k["t"])
    print(dict(c), "bytes", len(h) + sum(map(len, B)))
if __name__ == "__main__": shade_all(K); save(K, G["BONES"], OUT)
