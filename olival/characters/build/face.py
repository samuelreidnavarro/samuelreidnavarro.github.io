"""The father's head, corner by corner, traced from Samuel's picture (31 December 2026) with a grid of 1 cm over it: x and y from the front view, z from the side view.
Heights are measured from the middle of the eyes. Only the left half is written down. The computer only fills in the triangles between the corners; the lines in SEG are always edges."""
from kit import *
import triangle as tri, son
E = 160.2
def fill(P, lines, uv, loop=None, hole=None):
    """triangles between named corners; uv(p) lays them flat"""
    N = list(P); ix = {n: i for i, n in enumerate(N)}; X = np.array([P[n] for n in N], float); d = dict(vertices=uv(X)); s = [(ix[a], ix[b]) for l in lines for a, b in zip(l.split(), l.split()[1:])]
    if loop: l = loop.split(); s += [(ix[a], ix[b]) for a, b in zip(l, l[1:] + l[:1])]
    d["segments"] = np.array(sorted({(min(a), max(a)) for a in s}))
    if hole is not None: d["holes"] = uv(np.array(hole, float))
    r = tri.triangulate(d, "p" if loop else "pc"); assert len(r["vertices"]) == len(N), ("lines cross", r["vertices"][len(N):]); return N, X, r["triangles"]
def both(X, t, name=None):
    """the right half too"""
    a, b, c = X[t[:, 0]], X[t[:, 1]], X[t[:, 2]]; n = len(X); k = np.where(np.abs(X[:, 0]) < 1e-6, np.arange(n), np.arange(n) + n); return np.vstack([X, X * V(-1, 1, 1)]), np.vstack([t, k[t][:, ::-1]])

# ================= skin =================
F = dict(
    # middle line: forehead, two furrows, nose, lip, chin
    m0=(0, 10.5, 15.2), m1=(0, 7.95, 16.65), m1b=(0, 7.05, 16.85), m2=(0, 6.45, 17.2), m3=(0, 4.4, 17.95), m4=(0, 3.0, 17.9), m5=(0, 1.65, 17.1), n1=(0, -2.0, 19.35), n2=(0, -3.9, 20.75), n3=(0, -5.7, 21.3), n4=(0, -7.0, 20.5), n5=(0, -7.35, 18.8),
    l0=(0, -10.9, 17.5), l1=(0, -11.95, 18.2), l2=(0, -13.0, 17.1), c1=(0, -15.2, 18.0), c2=(0, -17.1, 17.1), c3=(0, -18.3, 16.5), c4=(0, -18.8, 11.0), c5=(0, -19.2, 6.0),
    # forehead
    h1=(4.2, 10.3, 14.4), h2=(7.8, 9.8, 12.0), h3=(10.0, 8.8, 7.5), h4=(10.4, 7.5, 1.0), o1=(2.2, 8.05, 16.6), o2=(4.6, 8.3, 15.6), o3=(6.4, 7.4, 15.2), o4=(8.0, 6.8, 13.4), w1=(1.6, 7.0, 16.8), w2=(4.4, 6.85, 16.4), w3=(1.7, 6.5, 17.2),
    g1=(1.5, 5.5, 17.7), g2=(.7, 4.3, 18.0), t1=(2.5, 5.2, 17.5), t2=(5.2, 5.4, 16.9), t3=(8.0, 4.8, 14.6), t4=(9.4, 3.8, 12.6), p1=(9.9, 5.4, 10.2), p2=(10.4, 2.9, 8.8), p3=(10.6, .2, 7.6), p4=(10.9, 3.0, 2.0),
    # between brow and lid
    s0=(1.9, 3.0, 17.4), s1=(2.4, 2.6, 16.9), s2=(4.3, 2.7, 16.6), s3=(6.5, 2.6, 16.2), s4=(8.5, 1.5, 14.0), s5=(9.8, 1.5, 11.6), s6=(8.8, .35, 12.7), s7=(9.4, -.25, 11.6),
    # upper lid, a band with a flat front; the opening of the eye; bags
    f0=(2.75, .55, 14.9), f1=(4.3, 1.85, 16.0), f2=(6.3, 1.9, 15.7), f3=(7.9, .75, 14.4), f4=(8.55, -.95, 12.7), e1=(2.8, -.4, 14.5), e2=(4.35, .98, 15.6), e3=(6.1, 1.0, 15.35), e4=(7.75, -.5, 14.05), e5=(6.8, -1.08, 14.7), e6=(5.3, -1.28, 15.3), e7=(3.8, -1.0, 15.1),
    b1=(3.2, -1.6, 15.5), b2=(5.6, -2.2, 15.9), b3=(5.6, -2.55, 15.95), b4=(7.7, -1.75, 14.1), d1=(3.9, -2.35, 15.6), d2=(5.7, -3.05, 15.7), d3=(7.3, -2.35, 14.3),
    # nose: flat ridge, side, tip, wing
    a1=(1.2, 1.65, 17.1), a2=(1.35, -.4, 18.2), a3=(1.5, -2.9, 20.0), a4=(1.9, -4.7, 20.7), a5=(1.8, -5.75, 20.9), a6=(1.7, -6.75, 20.0), i1=(2.35, .4, 15.4), i2=(2.9, -1.8, 15.9), i3=(3.35, -3.2, 16.0), k1=(3.0, -4.0, 19.0), k2=(3.2, -5.6, 19.1), k3=(3.0, -6.35, 18.6), k4=(3.4, -3.3, 17.8), k5=(4.15, -4.6, 17.4), k6=(3.95, -6.3, 17.2), k7=(2.3, -7.4, 17.1),
    # fold beside the moustache, cheek
    r1=(4.3, -4.9, 15.8), r2=(6.6, -7.45, 14.9), r3=(8.35, -9.2, 13.1), r4=(5.9, -7.7, 14.9), r5=(8.1, -9.6, 12.9), r6=(4.6, -7.0, 15.7), q1=(8.9, -1.35, 12.6), q2=(9.3, -2.55, 12.0), q3=(7.5, -4.4, 14.6), q4=(5.3, -5.4, 15.8), q5=(9.9, -5.15, 11.9), q6=(8.1, -6.6, 14.4), q7=(10.9, -5.9, 9.2), q8=(10.2, -8.6, 10.2), q9=(10.3, -2.4, 9.8), q10=(10.1, -.95, 10.0),
    # mouth, chin, jaw
    u1=(3.0, -10.6, 16.6), u2=(6.6, -10.9, 14.3), x1=(1.6, -11.95, 18.0), x2=(3.7, -11.55, 16.2), x3=(2.1, -13.0, 16.9), x4=(5.2, -14.2, 16.0), x5=(1.9, -15.2, 17.9), x6=(2.8, -17.05, 17.0), x7=(4.3, -17.7, 14.4), y1=(6.9, -12.2, 14.4), y2=(8.9, -12.0, 12.0), y3=(6.4, -15.0, 14.2), y4=(8.4, -14.5, 11.0), y5=(5.4, -16.7, 14.9), y6=(6.6, -16.4, 11.8), j1=(10.75, -12.2, 7.0), j2=(8.8, -15.0, 7.6), j3=(11.4, -8.0, 6.0), j4=(11.4, -4.8, 5.6), j5=(11.0, -9.9, 2.4), j6=(9.3, -13.2, 3.4),
    # out of sight: under the ear, the hair, the neck
    z1=(9.5, 3.0, -3.0), z2=(9.4, -3.0, -3.5), z3=(8.0, -8.0, -3.0), z4=(7.6, -12.5, -2.0), z5=(6.4, -16.2, 3.5), z6=(4.4, -18.2, 9.5), z7=(10.8, -4.0, .5))
SEG = ["m1 o1 o2", "m1b w1 w2", "m2 w3 w2", "m3 g2 g1 t1", "m4 s0", "m5 a1", "g2 s0 t1", "t1 t2 t3 t4 p2", "s0 s1 s2 s3 s4 s5", "s1 i1", "a1 s1", "e1 f0 f1 f2 f3 f4", "e2 f1", "e3 f2", "e4 f4", "f0 i1", "f3 s6", "s4 s6 s7 q10", "f4 s7", "f1 s2", "f2 s3",
       "e1 e2 e3 e4 e5 e6 e7 e1", "e1 b1 b3 b4 f4", "b1 b2 f4", "b2 b3", "d1 d2 d3", "b1 d1", "b4 d3 q1", "b3 d2", "a1 a2 a3 a4 a5 a6", "n1 a3 n2 a4 n3 a5 n4 a6", "i1 i2 i3 k4 k5 k6", "a3 k4 k1 a4", "k1 k2 k5", "a5 k2 k3 k6", "a6 k3", "n5 k7 k6", "i1 e1", "i2 b1", "i3 r1 r2 r3", "r1 r4 r5 r3", "r1 r6", "k5 r1", "d1 i3",
       "f4 q1 q2 q3 q4 r1", "q3 q5 q2", "q3 q6 q5", "q4 q6 r2", "q6 r3", "q6 q8 r3", "q5 q8", "q2 q9 q5", "q9 q7 q5", "q7 q8", "f4 q10 q9", "l0 u1 x2 u2", "l1 x1 x2", "l2 x3 x2", "x1 x3", "c1 x5 x4 y1", "x3 x5", "x3 x4", "x5 x6 c2", "x4 x6", "x4 y5 x6", "x6 x7 c3", "x4 y3 y4 j2", "y1 y3", "y1 y2 y4", "y2 j1 y4", "j1 j2", "y5 y6 j2", "y5 x7", "y3 y5", "r5 y2", "j2 j6", "c4 z6 x7", "z6 y6", "z6 z5 j2"]
if son.SON: SEG = son.face(F, SEG)
U = lambda X: np.stack([np.arctan2(X[:, 0], X[:, 2] - 4) * 12, X[:, 1]], 1)
_n, _x, _t = fill(F, SEG, U, None, [(5.3, 0, 15)]); SETS = lambda s: set(s.split())
TONE = [("m1b w1 w2 m2 w3", "#dfa57b"), ("m0 m1 o1 o2 h1", "#e0a47c"), ("s0 s1 s2 s3 s4 i1 a1 f0 f1 f2", "#d08a5f"), ("s3 s4 s5 s6 s7 f2 f3 f4", "#dc9c72"), ("e1 e2 e3 e4 f0 f1 f2 f3 f4", "#f3c4a0"), ("s0 m4 m5 a1 s1", "#e6af87"), ("b1 b2 b3 b4 e4 e5 e6 e7 e1 f4", "#f4c9a4"), ("b1 b3 b4 d1 d2 d3", "#d8935f"), ("r1 r2 r3 r4 r5", "#da9468"), ("l0 u1 x2 x1 l1", "#eba986"), ("l1 x1 x2 x3 l2", "#edb08c"),
        ("a1 a2 a3 s1 i1 i2 i3 k4", "#dca680"), ("n1 a3 n2", "#e8a688"), ("n2 a3 a4", "#eda98d"), ("n2 n3 a4 a5", "#e19377"), ("n3 n4 a5 a6", "#d97f66"), ("n4 n5 a6 k3 k7 k6", "#c4705a"), ("a3 a4 k1 k4", "#eeae90"), ("a4 a5 k1 k2", "#e2936f"), ("a5 a6 k2 k3 k6", "#d87d64"), ("k1 k2 k4 k5 k6", "#e19270"), ("q3 q5 q6 q8 r3 q7 r2", "#e39a74"), ("q4 q3 q6 r2 r1", "#eaaa84"), ("q2 q3 q5 q9 q7", "#e7a680"), ("d3 q1 q2 q3 d2", "#f3c9a6")]
if son.SON: TONE = son.tone(TONE)
def skin(c, n, _t=_t):
    h = lambda q: np.array([int(q[i:i + 2], 16) / 255 for i in (1, 3, 5)]); o = np.tile(h("#e9b890"), (len(_t), 1)); o[_x[_t].mean(1)[:, 1] < -11.6] = h("#e4b28e"); o[_x[_t].mean(1)[:, 1] < -17.4] = h("#cf8f68"); done = np.zeros(len(_t), bool)
    for s, q in TONE:
        s = SETS(s)
        for i, k in enumerate(_t):
            if not done[i] and all(_n[j] in s for j in k): o[i] = h(q); done[i] = True
    if son.SON: o = son.stubble(o, _x[_t].mean(1), np.array([all(_n[j] in ("v0", "v1", "u1", "l0", "l1", "x1", "x2") for j in k) for k in _t]))
    return np.vstack([o, o])[KEEP]
def at(X): return X + V(0, E, 0)
def skin_mesh():
    global KEEP
    v, t = both(at(_x), _t); a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); out = ((a + b + c) / 3 - V(0, E - 4, 3)); f = (n * out).sum(1).sum() < 0
    KEEP = np.linalg.norm(n, axis=1) > 1e-3; t = t[:, ::-1] if f else t; return v, t[KEEP]
def rim_mesh(names, back, s):
    """the thickness of a lid, from its edge back to the eyeball"""
    p = np.array([F[k] for k in names.split()]); q = p + V(0, -.24 if "e2" in names else 0, -back); v = at(np.vstack([p, q])); n = len(p); t = [(i, i + 1, n + i + 1) for i in range(n - 1)] + [(i, n + i + 1, n + i) for i in range(n - 1)]; t = np.array(t); v = v * V(s, 1, 1); a, b, c = v[t[0]]; up = np.cross(b - a, c - a)[1]; want = -1 if "e2" in names else 1; return v, (t if up * want > 0 else t[:, ::-1])

# ================= brows, moustache, tufts: reliefs with a skirt that runs into the face =================
def relief(P, lines, loop, uv, depth, tone):
    """tone: list of (names, colour); the skirt gets the last colour"""
    N, X, t = fill(P, lines, uv, loop); ix = {n: i for i, n in enumerate(N)}; a, b, c = X[t[:, 0]], X[t[:, 1]], X[t[:, 2]]; nn = np.cross(b - a, c - a).sum(0); t = t if nn @ -V(*depth) > 0 else t[:, ::-1]; col = []
    for k in t: col.append(next((q for s, q in tone[:-1] if all(N[j] in s.split() for j in k)), tone[0][1]))
    l = [ix[k] for k in loop.split() if abs(X[ix[k], 0]) > 1e-6 or True]; m = len(X); B = X[l] + V(*depth); v = np.vstack([X, B]); sk = []
    for i in range(len(l)):
        j = (i + 1) % len(l)
        if abs(X[l[i], 0]) < 1e-6 and abs(X[l[j], 0]) < 1e-6: continue            # no wall on the middle line
        sk += [(l[i], l[j], m + j), (l[i], m + j, m + i)]
    sk = np.array(sk); mid = X[l].mean(0) + V(*depth) / 2; a, b, c = v[sk[:, 0]], v[sk[:, 1]], v[sk[:, 2]]; w = (np.cross(b - a, c - a) * ((a + b + c) / 3 - mid)).sum(1).sum() < 0; sk = sk[:, ::-1] if w else sk; return at(v), np.vstack([t, sk]), col + [tone[-1][1]] * len(sk)
front = lambda X: X[:, :2]; side = lambda X: X[:, [2, 1]]
BROW = dict(T0=(2.7, 5.4, 18.3), Ta=(4.6, 5.62, 17.9), T1=(5.35, 5.68, 17.6), Tb=(7.4, 5.1, 16.2), T2=(8.1, 4.9, 15.6), T3=(9.25, 3.95, 13.9), TIP=(9.9, 1.6, 11.8), R0=(2.7, 3.8, 19.0), Ra=(3.5, 3.72, 18.6), Rb=(4.6, 3.58, 18.7), Rc=(5.7, 3.5, 18.1), Rd=(6.4, 3.45, 18.0), R2=(7.5, 3.2, 17.1), B0=(2.6, 2.85, 17.9), B1=(6.55, 2.65, 16.9), B2=(8.75, 1.5, 14.3), I0=(2.1, 3.6, 18.1), I1=(2.25, 4.7, 18.0), M=(9.3, 1.95, 13.4))
if son.SON: son.brow(BROW)
BROW_MESH = relief(BROW, ["T0 R0 B0", "I0 R0", "R0 Ra Rb Rc Rd R2 M TIP", "T0 Ra", "Ra Ta", "Ta Rb", "Rb T1", "Rb Tb", "Tb Rd", "Rc Tb", "Rd T2", "Rd T3", "T3 R2", "B1 R2", "T3 M", "B2 M"], "T0 Ta T1 Tb T2 T3 TIP B2 B1 B0 I0 I1", front, (0, 0, -2.6),
    [("T0 Ta T1 Tb T2 T3 R0 Rb Rd R2 TIP M", "#86694f"), ("T0 Ra R0 Ta Rb", "#6b543f"), ("Rb Rc Tb Rd", "#6b543f"), ("R0 Ra Rb Rc Rd R2 B0 B1 B2 M TIP", "#755a44"), ("T0 R0 I0 I1 B0", "#563e2d"), ("", "#563e2d")])
TACHE = dict(P0=(0, -6.7, 18.4), P1=(2.2, -6.5, 18.2), P2=(3.8, -6.35, 17.0), P3=(5.3, -7.0, 16.2), P4=(6.7, -7.7, 15.2), Q0=(0, -8.2, 19.3), Qa=(.75, -8.3, 19.9), Q1=(1.5, -8.0, 19.4), Qb=(2.6, -8.7, 19.6), Q2=(3.35, -7.7, 18.6), Qc=(4.7, -8.6, 18.6), Q3=(5.2, -7.55, 17.1), Qd=(5.8, -9.2, 17.6), Qe=(6.9, -9.1, 16.2),
    G0=(0, -9.85, 19.1), Aa=(.22, -9.75, 19.8), Ab=(1.75, -10.6, 19.4), G1=(1.98, -10.0, 18.7), Ba=(2.3, -9.85, 19.3), Bb=(3.5, -10.7, 18.7), G2=(4.45, -10.05, 17.6), Ca=(4.75, -10.1, 18.3), Cb=(6.5, -11.0, 16.7), G3=(6.5, -10.2, 16.4), TIP=(8.3, -10.35, 13.6), U0=(0, -10.6, 18.3), U1=(1.75, -10.95, 18.0), U2=(3.4, -11.25, 17.2), U3=(4.8, -11.1, 16.4), U4=(6.4, -11.45, 15.2), U5=(7.9, -10.85, 13.5))
TACHE_MESH = relief(TACHE, ["P0 Q0 G0 U0", "Q0 Aa G0", "Aa Ab G1 Ba Bb G2 Ca Cb TIP", "Q0 Qa Aa", "Qa Ab", "Q1 Ab", "Q1 G1", "Q1 Ba", "Qa Q1", "Q1 Qb Ba", "Qb Bb", "Q2 Bb", "Q2 G2", "Q2 Ca", "Q2 Qc Ca", "Qc Qd Cb", "Q3 G3 Cb", "Q3 Qd", "Q3 Qe G3", "Qe TIP", "Qe Cb", "P4 Qe", "Q2 P2", "Q1 P1", "G0 U0", "Ab U1", "Bb U2", "G2 U3", "Cb U4", "G1 U1"], "P0 P1 P2 P3 P4 TIP U5 U4 U3 U2 U1 U0 G0 Q0", front, (0, 0, -3.2),
    [("P0 P1 P2 Q0 Qa Q1", "#5f4937"), ("P0 P1 P2 P3 P4 Q0 Qa Q1 Qb Q2 Qc Q3 Qe Aa Ab Ba Bb Ca Cb TIP Qd", "#84694f"), ("Q0 Aa G0", "#604a38"), ("Q1 G1 Ab Ba", "#604a38"), ("Q2 G2 Bb Ca", "#604a38"), ("Q3 Qd G3 Cb", "#65503c"), ("G0 Aa Ab G1 Ba Bb G2 Ca Cb G3 TIP U0 U1 U2 U3 U4 U5", "#6a523e"), ("", "#6a523e")])
BURN = dict(A=(10.6, 6.5, 9.0), B=(10.9, 3.0, 8.9), C=(11.2, 1.7, 7.9), D=(11.2, .4, 7.8), H=(11.3, -.75, 7.3), K=(11.4, -2.9, 7.9), L=(11.7, -4.2, 6.1), M=(11.4, -3.4, 4.1), O=(11.6, -.2, 3.4), Q=(11.6, 1.7, 1.2), S=(11.2, 6.5, 1.0), r1=(12.2, 3.8, 6.4), r2=(12.5, 2.0, 6.7), r3=(13.0, 1.1, 2.9), r4=(12.9, .2, 3.6), r5=(12.6, -1.0, 5.1), r6=(12.5, -3.3, 5.0), r7=(12.3, -3.3, 3.9))
BURN_MESH = relief(BURN, ["B r2 C", "r1 B", "r2 r3", "r2 r4 r5 D", "r5 H", "r5 r6 L", "r6 K", "r6 M", "r4 O", "r3 Q", "r1 r2"], "A B C D H K L M O Q S", side, (-3.4, 0, 0), [("A B C D H K L M O Q S r1 r2 r3 r4 r5 r6 r7", "#7d624a"), ("B C r2", "#6b523d"), ("r2 r3 r4", "#6e5540"), ("H D r5", "#6b523d"), ("K L M r6 r7", "#6b523d"), ("", "#6b523d")])

# ================= ear: slices from the side view, turned a little to the front =================
EAR = dict(O0=(2.7, -.1, 0), O1=(.9, 1.5, 0), O2=(-1.0, 1.4, 0), O3=(-3.0, .1, 0), O4=(-3.4, -3.2, 0), O5=(-1.6, -6.7, 0), O6=(1.1, -8.4, 0), O7=(3.2, -7.0, 0), O8=(3.3, -4.0, 0), R1=(1.0, .75, .5), R2=(-1.0, .7, .55), R3=(-2.4, -.4, .55), R4=(-2.65, -3.2, .5), R5=(-1.2, -6.0, .5), H1=(1.25, -.05, .3), H2=(-.6, -.05, .4), H3=(-1.75, -1.15, .3), H4=(-2.0, -3.3, .3), K1=(.6, -.65, -.5), K2=(-.55, -.6, -.6), A1=(1.15, -1.85, 0), A2=(-.1, -2.75, .3), A3=(-1.4, -3.5, .3), A4=(-.8, -5.1, .3), C2=(.05, -4.75, -1.0), C3=(1.15, -5.15, -1.0), C4=(.75, -3.9, -1.3), W1=(2.2, -2.3, .2), W2=(1.5, -3.85, .5), W3=(2.4, -5.6, .1), L1=(-.6, -5.95, .2), L2=(1.45, -7.6, .45))
def ear():
    N_ = unit((.78, 0, .625)); m = len(EAR); P = {k: tuple(V(11.4 + .74 * (2.7 - z), y + .25, z + .8) + N_ * n) for k, (z, y, n) in EAR.items()}
    v, t, col = relief(P, ["O1 R1", "O2 R2", "O3 R3", "O4 R4", "O5 R5 L2 O6", "O7 L2", "R1 R2 R3 R4 R5", "O0 R1 H1", "H1 H2 H3 H4 L1 R5", "R2 H2", "R3 H3", "H1 K1 K2 H3", "H1 W1 W2 W3 L2", "K1 A1 A2 C2 L1", "A2 A3 A4 C2", "H3 A3", "A1 C4 C2 C3 W3", "C4 W2", "W1 A1", "C3 C4", "C3 L1", "W3 O7", "W2 O8", "W1 O0", "L1 L2"], "O0 O1 O2 O3 O4 O5 O6 O7 O8", side, tuple(-N_ * 1.7), [("O0 O1 O2 O3 O4 O5 O6 O7 O8 R1 R2 R3 R4 R5 H1 L2 W1 W2 W3", "#ecb48c"), ("H1 H2 H3 K1 K2", "#b5693f"), ("K1 A1 H1 W1", "#bf7548"), ("A1 A2 C2 C4", "#cf8a5c"), ("A1 W1 W2 C4", "#ad6139"), ("C2 C3 C4 W2 W3", "#b5683e"), ("R1 R2 R3 R4 R5 H1 H2 H3 H4 L1", "#dd9f76"), ("K1 K2 H3 A1 A2 A3 A4 H4 C2 L1", "#efbb95"), ("C2 C3 L1 W3 L2", "#f2c29c"), ("", "#cf8f69")])
    bk = np.array([(m, m + j, m + j + 1) for j in range(1, 8)]); a, b, c = v[bk[0]]; bk = bk if np.cross(b - a, c - a) @ N_ < 0 else bk[:, ::-1]; return v, np.vstack([t, bk]), col + ["#cf8f69"] * len(bk)      # with a back
