"""What makes oil out of olives (ids of units.js). Where the people of CREW in units.js stand depends on the sizes here. What turns has a `turn`: by the clock (ROTOR in units.js), the stones by how far they went round."""
from thing import *
TEAL, PASTE, MAT, MAT2 = "#7fc4b8", "#5b5230", "#c7b183", "#8c7a4d"
def many(cols, seed=1):
    """stones or staves: every facet row its own colour of a few"""
    g = np.random.default_rng(seed); K = np.array([rgb(c) for c in cols]); return lambda c, n: K[g.integers(len(K), size=len(c))]
def rows(cols, n, at=(0, 0), seed=2):
    """the same colour for a whole stone: n round the axle y"""
    g = np.random.default_rng(seed); K = np.array([rgb(c) for c in cols]); pick = g.integers(len(K), size=n * 40); return lambda c, nn: K[pick[(np.floor((np.arctan2(c[:, 2] - at[1], c[:, 0] - at[0]) / 2 / np.pi % 1) * n).astype(int) + n * (c[:, 1] // 24).astype(int)) % len(pick)]]
def pot(D, x, z, s, name, col=TILE): D.add(lathe([(13 * s, 0), (20 * s, 12 * s), (19 * s, 26 * s), (12 * s, 34 * s), (15 * s, 38 * s), (11.5 * s, 38 * s), (10 * s, 33 * s)], 8, (x, 0, z)), lambda c, n: np.where((c[:, 1] > 36 * s)[:, None], rgb(TILE2), rgb(col)), name=name, keep=1)
def mortar():
    D = Thing(41); D.add(lathe([(34, -10), (32, 6), (26, 14), (30, 26), (43, 62), (43, 70), (35, 70), (31, 56), (8, 50)], 10), rows([STONE, STONE2, STONE3], 10), name="bowl", keep=2); D.add(lathe([(32, 59), (31, 62), (6, 65)], 9), PASTE, jit=.12, name="paste", keep=1)
    for i in range(7): a = i * 2.4; D.add(blob((np.cos(a) * 22, 64, np.sin(a) * 20), (4, 3.4, 4), 0), ["#3a2f3a", MOSS, OLIVE][i % 3], name="o%d" % i, keep=.2)
    for i in range(3): D.add(block((100, 46, -20 + 20 * i), (64, 5, 19), 0), WOOD, jit=.09, name="top%d" % i, keep=1)
    for s in (1, -1):
        for q in (1, -1): D.add(beam((100 + s * 27, -8, q * 25), (100 + s * 24, 44, q * 21), 6, r=0), WOOD2, name="leg%d%d" % (s, q), keep=.8)
    pot(D, -80, 20, .95, "pot"); return D
bowl = mortar
def stones():
    D = Thing(42); T = lambda s: (0, (s * .60 * 100, 132, 0), .48 * s / 1.); B = (1, (0, 0, 0), .5)
    D.add(lathe([(150, -14), (146, 30), (143, 60), (138, 72), (122, 72), (116, 62)], 14), rows([STONE, STONE2, STONE3, "#aea08a"], 14), name="basin", keep=2, turn=B); D.add(lathe([(118, 58), (117, 67), (10, 70)], 14), many([PASTE, "#6a5f36", "#4d4629"]), name="paste", keep=1.5, turn=B)
    for i in range(16): a = i * 2.4; r = 78 + 30 * (i % 3) / 2; D.add(blob((np.cos(a) * r, 70, np.sin(a) * r), (4.4, 3.6, 4.4), 0), ["#3a2f3a", MOSS, OLIVE][i % 3], name="o%d" % i, keep=.15, turn=B)
    D.add(rod((0, 60, 0), (0, 252, 0), 12, 10, 8), WOOD2, name="post", keep=1.5); D.add(lathe([(14, 118), (14, 126)], 8), IRON, name="ring1", keep=.5); D.add(lathe([(13, 206), (13, 213)], 8), IRON, name="ring2", keep=.5); D.add(beam((-104, 132, 0), (182, 137, 0), 12, r=1.5), WOOD, name="bar", keep=1.3)
    for s in (1, -1):
        D.add(lathe([(16, -20), (56, -20), (64, -14), (64, 14), (56, 20), (16, 20)], 14, (s * 60, 132, 0), "x"), many([STONE, STONE3, "#c0b49c"], 4), jit=.03, name="stone%d" % s, keep=2, turn=T(s)); D.add(lathe([(19, -23), (19, 23)], 6, (s * 60, 132, 0), "x"), IRON, name="hub%d" % s, keep=.8, turn=T(s))
        for q in (1, -1):
            for k in range(6): a = k / 6 * 2 * np.pi; D.add(turned(block((0, 0, 0), (1.4, 30, 4), 0), rx=a, at=(s * 60 + q * 20.4, 132 + np.cos(a) * 36, np.sin(a) * 36)), STONE2, jit=0, name="cut%d%d%d" % (s, q, k), shadow=False, keep=.1, turn=T(s))
    return D
def mats(D, r, y0, h, n, name="mat", at=(0, 0), col=(MAT, MAT2)):
    for i in range(n): D.add(lathe([(r * .95, y0 + i * h), (r * 1.02, y0 + (i + .5) * h), (r * .95, y0 + (i + 1) * h - .6)], 11, (at[0], 0, at[1]), off=(i * .37) % 1), many([col[0], mix(col[0], col[1], .35), mix(col[0], col[1], .7)], i), name="%s%d" % (name, i), keep=1)
def beam_():
    D = Thing(43); D.add(lathe([(106, -12), (104, 12), (99, 23), (88, 23), (84, 17), (78, 17), (76, 24), (10, 25)], 14), rows([STONE, STONE2, STONE3], 14), name="base", keep=1.6); D.add(lathe([(86, 17.5), (79, 18)], 14), OIL, name="oil", keep=.6); mats(D, 71, 24, 21, 7); D.add(lathe([(56, 171), (54, 184)], 8), WOOD2, name="block", keep=1); D.add(block((0, 192, 0), (46, 18, 60), 2), WOOD2, name="block2", keep=1)
    v, t = beam((0, 224, -262), (0, 186, 340), 56, 52, 5); D.add((v, t), many([WOOD2, "#7d5936", "#936a42"]), name="beam", keep=2.2)
    for z in (-120, 160): D.add(turned(block((0, 0, 0), (61, 57, 10), 0), rx=.063, at=(0, 215 - (z + 120) * .063, z)), IRON, name="band%d" % z, keep=.5)
    for s in (1, -1):
        for z in (-196, -236): D.add(beam((s * 40, -16, z), (s * 40, 290, z), 15, r=2), WOOD, name="post%d%d" % (s, z), keep=1.2)
    D.add(block((0, 270, -216), (112, 16, 62), 2), WOOD, name="lintel", keep=1); D.add(rod((-52, 238, -216), (52, 238, -216), 6, 6, 6), WOOD3, name="pin", keep=.6)
    D.add(lathe([(56, -10), (55, 20), (50, 84), (42, 92), (16, 92)], 9, (0, 0, 300)), rows([STONE, STONE2, STONE3], 9, (0, 300)), name="weight", keep=1.6); D.add(rod((0, 90, 300), (0, 246, 300), 8.5, 8.5, 8), WOOD3, name="screw", keep=1)
    for i in range(9): D.add(lathe([(8.4, 0), (11, 2.6), (8.4, 5.2)], 8, (0, 150 + i * 10 - (52 if i < 4 else 0) + (0 if i < 4 else 50), 300)), WOOD2, name="thread%d" % i, keep=.3)
    D.add(rod((-46, 122, 300), (46, 122, 300), 4, 4, 6), WOOD2, name="bar", keep=.7); pot(D, 122, 40, 1.35, "jar"); pot(D, 138, -16, .8, "jar2", OCHRE); D.add(turned(tube([np.array([(x, y, z) for x, z in ((8, 7), (-8, 7), (-8, -7), (8, -7))]) for y in (0, 26)]), rx=0, rz=-1.35, at=(98, 20, 38)), STONE2, name="spout", keep=.4); return D
def hydraulic():
    D = Thing(44); D.add(block((0, 8, 0), (196, 40, 156), 5), IRON, name="foot", keep=1.6); D.add(block((0, 30, 0), (150, 8, 130), 2), STEEL, name="tray", keep=1); D.add(lathe([(64, 34), (64, 36)], 12), OIL, name="oil", keep=.6)
    for s in (1, -1): D.add(rod((s * 76, 20, 0), (s * 76, 326, 0), 9, 9, 8), STEEL, name="col%d" % s, keep=1.3); [D.add(lathe([(14, y), (14, y + 9)], 6, (s * 76, 0, 0)), OCHRE, name="nut%d%d" % (s, y), keep=.5) for y in (30, 292, 345)]
    D.add(block((0, 322, 0), (196, 46, 118), 6), OLIVE, name="head", keep=2); D.add(block((0, 322, 60), (120, 24, 4), 0), CREAM, name="plate", keep=.8); text(D, "PRESS", (0, 322, 62.8), 14, MOSS); D.add(rod((0, 232, 0), (0, 302, 0), 23, 23, 9), STEEL, name="piston", keep=1); D.add(lathe([(56, 220), (56, 229), (30, 236)], 11), OLIVE, name="press", keep=1)
    for i in range(9): D.add(lathe([(56, 36 + i * 20.4), (59, 45 + i * 20.4), (56, 55 + i * 20.4)], 11, off=(i * .37) % 1), many([PASTE, "#6a5f36"] if i % 2 else [MAT, mix(MAT, MAT2, .4)], i), name="m%d" % i, keep=1)
    D.add(block((150, 54, 10), (62, 116, 54), 5), OLIVE, name="pump", keep=1.6); D.add(block((150, -2, 10), (72, 10, 64), 2), IRON, name="pfoot", keep=.8); D.add(lathe([(15, 0), (15, 4)], 10, (150, 94, 37), "z"), IRON, name="dialr", keep=.6); D.add(lathe([(12, 4), (12, 5)], 10, (150, 94, 37), "z"), WHITE, name="dial", keep=.5); D.add(turned(block((0, 5, 0), (2, 11, 1.4), 0), rz=-.7, at=(150, 94, 43)), RED, name="hand", keep=.1)
    D.add(rod((122, 100, 0), (84, 100, 0), 4, 4, 6), OCHRE, name="pipe", keep=.4); D.add(rod((172, 88, 38), (172, 100, 66), 3.4, 3, 6), IRON, name="lever", keep=.4); D.add(blob((172, 101, 68), 5, 1, wob=0), RED, name="knob", keep=.3)
    for k in range(3): D.add(block((150, 34 + k * 9, 37.6), (38, 4, 2), 0), IRON, name="slit%d" % k, keep=.1)
    D.add(rod((-60, 32, 60), (-60, 26, 92), 5, 5, 6), STEEL, name="spout", keep=.4); pot(D, -60, 104, .7, "jar"); return D
def decanter():
    D = Thing(45); W = PLASTER; D.add(block((0, 0, 0), (806, 60, 546), 4), STONE, soft=.4, name="floor", keep=1.6); D.add(block((0, 210, -262), (800, 380, 18), 0), W, jit=0, soft=.4, name="back", keep=2)
    for s in (1, -1): D.add(block((s * 392, 210, -4), (18, 380, 522), 0), W, jit=0, soft=.4, name="side%d" % s, keep=2); D.add(block((s * 392, 62, -4), (22, 66, 528), 0), OLIVE, soft=.4, name="foot%d" % s, keep=1.2); D.add(poly([(-266, 398), (30, 398), (30, 520), (-266, 406)], s * 383, s * 401), W, jit=0, soft=.4, name="gable%d" % s, keep=1.3)
    D.add(block((0, 62, -262), (806, 66, 22), 0), OLIVE, soft=.4, name="footb", keep=1); D.add(poly([(-292, 384), (-292, 393), (32, 520), (32, 511)], -410, 410), WOOD2, name="slab", keep=1.6); tiles(D, -412, 412, (-294, 392), (34, 521), 17, 3); 
    # a band of glass under the high edge, and a flat roof in front of it
    D.add(block((0, 402, 146), (806, 14, 236), 3), OLIVE, name="canopy", keep=1.6)
    for i in range(6): a = -390 + i * 130; pane(D, [V(a + 4, 412, 28), V(a + 126, 412, 28), V(a + 126, 506, 28), V(a + 4, 506, 28)], 0, .5, None, "high%d" % i); D.add(block((a, 458, 30), (8, 100, 8), 0), CREAM, name="hb%d" % i, keep=.6)
    D.add(block((390, 458, 30), (8, 100, 8), 0), CREAM, name="hbe", keep=.6); D.add(block((0, 509, 31), (806, 8, 12), 0), OLIVE, name="hbt", keep=.8)
    for x in (-385, 0, 385): D.add(block((x, 210, 252), (18, 380, 18), 2, full=True), OLIVE, name="post%d" % x, keep=1.3)
    D.add(block((0, 372, 262), (300, 66, 8), 0), WOOD2, name="signb", keep=1.2); D.add(block((0, 372, 265), (286, 54, 6), 0), CREAM, name="sign", keep=1.5); text(D, "AZEITE", (30, 372, 268.6), 32, OLIVE); olive_sign(D, (-104, 366, 270), 17)
    for k, z in enumerate((-130, 60)):
        D.add(block((60, 54, z), (440, 50, 92), 4), IRON, name="bed%d" % k, keep=1.2); T = (0, (0, 120, z), 3.2 if k else 2.7); C = lambda c, n: np.where((np.floor(np.arctan2(n[:, 1], n[:, 2]) / 2 / np.pi * 12 + 100).astype(int) % 6 == 0)[:, None], rgb(OLIVE), rgb("#c2c5c0"))
        D.add(lathe([(30, -122), (47, -112), (47, 146), (22, 254), (8, 262)], 12, (20, 120, z), "x"), C, name="drum%d" % k, turn=T, keep=1.8); [D.add(lathe([(52, x - 7), (52, x + 7)], 12, (0, 120, z), "x"), OLIVE, name="band%d%d" % (k, x), turn=T, keep=1) for x in (-76, 108)]
        for x in (-124, 178): D.add(block((x, 104, z), (22, 62, 74), 4), OLIVE, name="bear%d%d" % (k, x), keep=1)
        D.add(rod((140, 150, z), (140, 262, z), 7, 7, 6), OCHRE, name="pipe%d" % k, keep=.6); D.add(block((-170, 118, z), (52, 72, 70), 5), OCHRE, name="motor%d" % k, keep=1); [D.add(block((-170, 96 + q * 13, z + 35.8), (36, 5, 2), 0), IRON, name="mv%d%d" % (k, q), keep=.1) for q in range(4)]
    D.add(rod((140, 258, -136), (140, 258, 66), 7, 7, 6), OCHRE, name="pipe", keep=.6)
    # the belt that brings the olives in
    a, b = V(-655, 84, 60), V(-335, 189, 60); D.add(beam(a, b, 70, 9, r=0, up=(0, 0, 1)), COAL, name="belt", keep=1.2) if 0 else None; u = unit(b - a); n = V(-u[1], u[0], 0); 
    def strip(z0, z1, lo, hi, col, nm, **k): D.add(tube([np.array([p + n * h + V(0, 0, z) for z, h in ((z1, lo), (z0, lo), (z0, hi), (z1, hi))]) for p in (a, b)]), col, name=nm, **k)
    strip(-34, 34, -5, 4, COAL, "belt", keep=1.2); strip(33, 39, -9, 17, ORANGE, "rail1", keep=1.2); strip(-39, -33, -9, 17, ORANGE, "rail2", keep=1.2)
    for i in range(15): p = a + (b - a) * (i + .6) / 16 + n * 10; D.add(blob(p + V(0, 0, (i * 7 % 5 - 2) * 11), (12, 9, 12), 0, seed=i), ["#3a2f3a", MOSS, "#4a3b46"][i % 3], name="ol%d" % i, keep=.4)
    for x, y in ((-620, 80), (-460, 134)): [D.add(beam((x, -10, 60 + s * 33), (x, y, 60 + s * 33), 8, r=0), IRON, name="bl%d%d" % (x, s), keep=.8) for s in (1, -1)]; D.add(block((x, 30, 60), (6, 6, 62), 0), IRON, name="bc%d" % x, keep=.4)
    for k, z in enumerate((-160, 20)):
        D.add(lathe([(84, -14), (84, 26), (80, 28), (80, 296), (50, 326), (14, 334)], 14, (506, 0, z)), lambda c, nn: np.where((c[:, 1] < 28)[:, None], rgb(STONE2), np.where((nn[:, 1] > .3)[:, None], rgb("#d5d6cf"), rgb("#c2c5c0"))), jit=.03, name="tank%d" % k, keep=2); [D.add(lathe([(82, y), (82, y + 13)], 14, (506, 0, z)), c, name="tb%d%d" % (k, y), keep=1) for y, c in ((92, "#a9aca7"), (226, OCHRE))]; D.add(block((506, 60, z + 82), (30, 36, 8), 0), IRON, name="hatch%d" % k, keep=.5); D.add(rod((506, 44, z + 84), (506, 38, z + 104), 4, 4, 6), OCHRE, name="tap%d" % k, keep=.3)
    D.add(lathe([(46, -14), (44, 60), (32, 610), (39, 616), (39, 646), (30, 648)], 8, (-300, 0, -312)), lambda c, nn: np.where((c[:, 1] > 612)[:, None], rgb(CREAM), np.where(((c[:, 1] // 60).astype(int) % 2 == 0)[:, None], rgb(TILE), rgb(TILE))), jit=.06, name="chimney", keep=1.6)
    for y in (200, 380): D.add(lathe([(44 - y * .018, y), (43.6 - y * .018, y + 12)], 8, (-300, 0, -312)), TILE2, name="cb%d" % y, keep=.6)
    return D
def sonic():
    D = Thing(46); D.add(lathe([(192, -20), (190, 18), (176, 44), (150, 50), (20, 50)], 16), many([COAL, IRON, "#3b3835"]), name="base", keep=1.6); D.add(lathe([(158, 50), (154, 54), (120, 54)], 16), TEAL, name="ring0", keep=.8)
    D.add(lathe([(96, 50), (102, 66), (102, 300), (84, 344), (48, 372), (10, 380)], 14), many(["#dedfd8", "#d3d6d0", "#e6e6de"]), name="body", keep=2)
    for i, y in enumerate((98, 182, 266)): D.add(lathe([(103, y - 4), (111, y), (111, y + 18), (103, y + 22)], 14), TEAL, jit=.09, name="ring%d" % i, keep=1.2, turn=(1, (0, 0, 0), .35 * (1 if i % 2 else -1)))
    for i in range(3):
        a = i * 2 * np.pi / 3; c = V(np.sin(a) * 170, 0, np.cos(a) * 170); D.add(rod(c + V(0, 40, 0), c + V(0, 160, 0), 8, 7, 7), IRON, name="leg%d" % i, keep=.9); m = lathe([(11, 0), (15, 14), (30, 36), (56, 52), (50, 54), (24, 42), (6, 30)], 10); D.add(turned(turned(m, rx=.35), ry=a + np.pi, at=c + V(0, 158, 0)), OCHRE, jit=.07, name="horn%d" % i, keep=1.3)
    D.add(rod((0, 378, 0), (0, 402, 0), 5, 4, 6), IRON, name="mast", keep=.5); D.add(blob((0, 408, 0), 9, 1, wob=0), TEAL, name="tip", keep=.6); D.add(block((0, 140, 103), (44, 60, 8), 0), IRON, name="door", keep=.6); D.add(block((0, 148, 107.6), (30, 24, 2), 0), TEAL, name="lamp", keep=.4); return D
def cathedral():
    D = Thing(47); D.add(lathe([(402, -20), (398, 22), (372, 50), (318, 50), (312, 57), (290, 57), (282, 86), (20, 87)], 20), lambda c, n: np.where((c[:, 1] > 70)[:, None], rgb("#dcdcd3"), np.where((c[:, 1] > 50)[:, None], rgb(TEAL), rgb(IRON))), jit=.05, name="base", keep=1.6)
    D.add(lathe([(60, 86), (52, 96), (96, 150), (102, 152), (92, 152), (60, 120)], 12), OCHRE, jit=.07, name="bowl", keep=1.4); D.add(lathe([(90, 143), (88, 146), (6, 146)], 12), OIL, name="oil", keep=1); D.add(rod((0, 144, 0), (0, 392, 0), 8, 4, 6), OIL, name="thread", keep=.8)
    for i in range(3):
        a = i * 2 * np.pi / 3; e = V(np.sin(a), 0, np.cos(a)); R = [];
        for k in range(8): u = k / 7; r = 300 + 84 * np.sin(u * np.pi * .8); w = 24 - 12 * u; p = e * r + V(0, 60 + u * 520, 0); s = V(np.cos(a), 0, -np.sin(a)); R.append(np.array([p + s * w + e * w, p - s * w + e * w, p - s * w * .8 - e * w, p + s * w * .8 - e * w]))
        D.add(tube(R), many(["#dcdcd3", "#cfd0c8", "#e6e6de"], i), name="arm%d" % i, keep=1.8); D.add(blob(e * R[-1].mean(0)[2] / e[2] + V(0, 606, 0) if abs(e[2]) > .1 else R[-1].mean(0) + V(0, 26, 0), 27, 1, wob=0), TEAL, jit=.08, name="ball%d" % i, keep=1)
    c = V(0, 500, 0)
    for nm, R, w, h, col, tilt, ax, sp, n in (("r1", 312, 24, 20, OCHRE, None, 1, .30, 26), ("r2", 258, 20, 17, "#dcdcd3", 1.25, 1, -.5, 24)):
        v, t = hoop(R, w, h, n); v = turned((v, t), rz=np.pi / 2 - (.25 if tilt is None else tilt))[0]; D.add((v + c, t), col, jit=.07, name=nm, keep=1.6, turn=(1, tuple(c), sp))
    D.add(blob(c, 116, 2, wob=.01), COAL, jit=.12, name="core", keep=1.5)
    for i, (r0, r1, col) in enumerate(((128, 152, "#f1e2b0"), (152, 182, OCHRE), (182, 210, ORANGE), (210, 232, WINE))): v = np.vstack([[(np.cos(a) * r, h, np.sin(a) * r) for a in np.arange(22) / 22 * 2 * np.pi] for r, h in ((r0, 2.5), (r1, 2.5), (r1, -2.5), (r0, -2.5))]); t = sum(([(q * 22 + j, ((q + 1) % 4) * 22 + j, ((q + 1) % 4) * 22 + (j + 1) % 22), (q * 22 + j, ((q + 1) % 4) * 22 + (j + 1) % 22, q * 22 + (j + 1) % 22)] for q in range(4) for j in range(22)), []); D.add((v @ turned((np.eye(3), 0), rz=.16, rx=.1)[0] + c, np.array(t)), col, jit=.1, name="disc%d" % i, keep=1.3, turn=None)
    for i in range(24): u = i / 23; a = u * 9; r = 260 - 170 * u; D.add(blob((np.cos(a) * r, 920 - 320 * u, np.sin(a) * r), (12, 15, 12), 0, seed=i), OLIVE if i % 5 == 0 else "#3a2f3a", name="ol%d" % i, keep=.8, turn=(1, (0, 0, 0), -.6))
    return D
def ALL(): return dict(mortar=mortar, bowl=bowl, stones=stones, beam=beam_, hydraulic=hydraulic, decanter=decanter, sonic=sonic, cathedral=cathedral)
