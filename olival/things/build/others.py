"""Everything else that moves in the valley (ids of units.js): machines at the trees, boats, train, aircraft."""
from thing import *
from presses import many, TEAL
PALE, FRUIT = "#dcdcd3", ["#3a2f3a", MOSS, "#4a3b46", "#3a2f3a", OLIVE]
def heap(D, c, r, n, name="heap", s=9, seed=5):
    """olives lying in something: a low mound, and some that stand out of it"""
    D.add(blob(c, r, 1, seed=seed, wob=.08), many(FRUIT[:3], seed), jit=.12, name=name, keep=1.3); g = np.random.default_rng(seed)
    for i in range(n): a, q = g.uniform(0, 6.28), g.uniform(.2, .8) ** .5; D.add(blob((c[0] + np.cos(a) * r[0] * q, c[1] + r[1] * np.sqrt(1 - q * q) + s * .2, c[2] + np.sin(a) * r[2] * q), (s, s * .85, s), 0, seed=i), FRUIT[i % 5], name="%s%d" % (name, i), keep=.15)
def blades(D, c, r, w, n, ax, rate, col, name, tilt=.3, hub=7, hubcol=IRON):
    T = (ax, tuple(c), rate)
    for k in range(n):
        a = k / n * 2 * np.pi; m = turned(block((r / 2, 0, 0), (r, 2, w), 0), rx=tilt); m = turned(m, ry=a); m = m if ax == 1 else turned(m, rx=np.pi / 2); D.add((m[0] + V(*c), m[1]), col, turn=T, name="%s%d" % (name, k), keep=1, shadow=False)
    D.add(lathe([(hub, -5), (hub, 4), (hub * .4, 9)], 7, c, "y" if ax == 1 else "z"), hubcol, turn=T, name=name + "h", keep=.8)
def straddle():
    """a high arch on four wheels that drives over a tree"""
    D = Thing(51)
    for s in (1, -1):
        D.add(block((s * 330, 330, 0), (66, 420, 330), 9), OLIVE, name="leg%d" % s, keep=2.2); D.add(block((s * 330, 440, 0), (70, 46, 334), 2), CREAM, name="line%d" % s, keep=1.3); D.add(block((s * 366, 260, 0), (6, 110, 200), 0), MOSS, name="hatch%d" % s, keep=.8)
        for k in range(4): D.add(block((s * 370, 226 + k * 22, 0), (3, 8, 170), 0), IRON, name="slot%d%d" % (s, k), keep=.2)
        for z in (140, -140): wheel(D, s * 330, 80, z, 80, 56, OCHRE, .56, 12, 6, name="%d%d" % (s, z), both=True); D.add(guard(s * 330, 80, z, 96, 62, 12, 168, 7, 4), IRON, name="mud%d%d" % (s, z), keep=.9)
        D.add(block((s * 330, 112, 0), (40, 40, 210), 3), IRON, name="axle%d" % s, keep=1)
        for k in range(6): z = -110 + (k % 3) * 110; y = 200 + k * 58; D.add(rod((s * 300, y, z), (s * 212, y - 10, z), 5, 4, 5), OCHRE, name="rod%d%d" % (s, k), keep=.6); D.add(blob((s * 208, y - 10, z), 9, 0, wob=0), COAL, name="tip%d%d" % (s, k), keep=.2)
        for k in range(8): D.add(block((s * 376, 150 + k * 52, 146), (10, 5, 34), 0), STEEL, name="step%d%d" % (s, k), keep=.3)
    D.add(block((0, 580, 0), (740, 76, 330), 10), OLIVE, name="bridge", keep=2.4); D.add(block((0, 580, 0), (744, 14, 334), 0), CREAM, name="line", keep=1)
    S = [(0, [(0, 618), (74, 618), (80, 640), (80, 676), (72, 742), (0, 748)]), (90, [(0, 618), (74, 618), (80, 640), (80, 676), (72, 742), (0, 748)]), (138, [(0, 618), (74, 618), (78, 640), (76, 672), (74, 678), (0, 684)])]
    S = [(-10, S[0][1]), (92, S[1][1]), (140, S[2][1])]; cab = shell(S); D.add((cab[0] + V(165, 0, 0), cab[1]), CREAM, name="cab", keep=2)
    pane(D, [V(165 - 70, 684, 137), V(165 + 70, 684, 137), V(165 + 68, 738, 96), V(165 - 68, 738, 96)], 2, 1.5, OLIVE, "screen")
    for s in (1, -1): p = [V(165 + s * 80, 676, 8), V(165 + s * 80, 676, 104), V(165 + s * 73, 736, 84), V(165 + s * 73, 736, 8)]; q = np.array(p); q[:, 0] += s * 1.4; v = np.vstack([q, q - V(s * 2, 0, 0)]); t = np.array([(0, 1, 2), (0, 2, 3), (4, 6, 5), (4, 7, 6)]); D.add((v, t if s < 0 else t[:, ::-1]), GLASS, name="sg%d" % s, flip=False, keep=1)
    D.add(block((165, 752, 44), (176, 12, 130), 3), OLIVE, name="roof", keep=1.4); z = 0
    for s in (1, -1): D.add(block((-160 + s * 116, 664, 0), (10, 94, 200), 0), WOOD3, name="boxs%d" % s, keep=1.3); D.add(block((-160, 664, s * 98), (232, 94, 10), 0), WOOD3, name="boxf%d" % s, keep=1.3)
    heap(D, (-160, 690, 0), (108, 34, 92), 14, s=12); lamp(D, 330, 560, 166, 14); D.add(rod((60, 616, -110), (60, 716, -110), 9, 8, 7), IRON, name="pipe", keep=1); return D
def robots():
    """tracks, a round white body, two eyes, a long arm with a claw"""
    D = Thing(52); W = "#e4e2d8"
    for s in (1, -1):
        D.add(poly([(-58, 16), (-44, 2), (44, 2), (58, 16), (58, 28), (46, 42), (-46, 42), (-58, 28)], s * 42 - 13, s * 42 + 13, 2), COAL, name="track%d" % s, keep=1.8)
        for z in (-42, -14, 14, 42): D.add(lathe([(11, 0), (11, 2.5), (4, 4)] if s > 0 else [(11, 0), (11, -2.5), (4, -4)], 8, (s * 55, 21, z), "x"), STEEL, name="roll%d%d" % (s, z), keep=.5, turn=(0, (s * 55, 21, z), 9))
        D.add(block((s * 42, 46, 0), (30, 7, 84), 2), ORANGE, name="fender%d" % s, keep=1)
    D.add(block((0, 42, 0), (66, 20, 88), 3), STEEL, name="base", keep=1); D.add(lathe([(30, 50), (40, 58), (41, 84), (35, 122), (22, 132)], 9, (0, 0, -6)), W, name="body", keep=2); D.add(lathe([(40, 108), (41, 112), (39, 119), (35, 120)], 9, (0, 0, -6)), ORANGE, name="belt", keep=1)
    slats(D, -26, 26, 54, 88, 2, 4, WOOD3, z=70, name="ba"); slats(D, -26, 26, 54, 88, 2, 4, WOOD3, z=32, name="bb"); [slats(D, 32, 70, 54, 88, 2, 4, WOOD3, x=s * 26, name="bc%d" % s) for s in (1, -1)]; heap(D, (0, 78, 51), (24, 11, 18), 6, s=5)
    D.add(block((0, 150, -5), (58, 36, 42), 6, full=True), W, name="head", keep=2); D.add(block((0, 150, 16.5), (47, 23, 3), 0), COAL, name="face", keep=1.2); D.add(rod((20, 166, -5), (20, 188, -5), 1.6, 1.2, 5), IRON, name="mast", keep=.4); D.add(blob((20, 191, -5), 4.6, 0, wob=0), ORANGE, name="bulb", keep=.5); D.add(rod((0, 128, -5), (0, 136, -5), 13, 13, 8), IRON, name="neck", keep=.5)
    for s in (1, -1): D.add(lathe([(6.4, 0), (6.4, 1.4)], 8, (s * 11, 151, 18.2), "z"), "#a8efe0", jit=0, name="eye%d" % s, keep=1, shadow=False); D.add(lathe([(9, 0), (9, 4)] if s > 0 else [(9, 0), (9, -4)], 7, (s * 29, 150, -5), "x"), ORANGE, name="ear%d" % s, keep=.6)
    a, b = V(44, 112, 0), V(44, 252, 36); D.add(blob(a, 14, 1, wob=0), ORANGE, name="shoulder", keep=1); D.add(rod(a, b, 6.5, 5, 7), STEEL, name="arm", keep=1.2); D.add(rod(a + (b - a) * .45, a + (b - a) * .55, 8.6, 8.6, 7), ORANGE, name="elbow", keep=.7); D.add(blob(b, 8, 0, wob=0), ORANGE, name="wrist", keep=.7)
    for s in (1, -1): D.add(beam(b, b + V(s * 11, 14, 4), 5, r=0), IRON, name="cl%d" % s, keep=.6); D.add(beam(b + V(s * 11, 13, 4), b + V(s * 7, 32, 9), 4.4, r=0), IRON, name="cm%d" % s, keep=.6)
    D.add(rod((-44, 112, 0), (-50, 78, 26), 6, 5, 7), STEEL, name="arm2", keep=1); D.add(blob((-44, 112, 0), 13, 1, wob=0), ORANGE, name="shoulder2", keep=.8); D.add(blob((-50, 77, 27), 8, 0, wob=0), IRON, name="fist", keep=.5); return D
def drones():
    """four rotors and a crate of olives"""
    D = Thing(53); D.add(block((0, 92, 0), (74, 26, 74), 7, full=True), CREAM, name="body", keep=2); D.add(block((0, 107, 0), (44, 7, 44), 2), OLIVE, name="lid", keep=1); D.add(block((0, 92, 38), (30, 12, 3), 0), COAL, name="eye", keep=.8); [D.add(lathe([(4, 0), (4, 2)], 6, (s * 8, 92, 39), "z"), "#a8efe0", name="e%d" % s, keep=.5, shadow=False) for s in (1, -1)]
    for i, (x, z) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        D.add(beam((x * 24, 94, z * 24), (x * 85, 97, z * 85), 8, r=0), IRON, name="arm%d" % i, keep=1); D.add(lathe([(11, 90), (12, 98), (8, 106)], 7, (x * 85, 0, z * 85)), ORANGE, name="pod%d" % i, keep=.9); blades(D, (x * 85, 110, z * 85), 50, 9, 2, 1, 17 * (1 if i % 2 else -1), "#6f6c66", "rot%d" % i, .25, 4)
        D.add(beam((x * 30, 82, z * 30), (x * 38, 58, z * 38), 4, r=0), IRON, name="hold%d" % i, keep=.5)
    for s in (1, -1): slats(D, -48, 48, 4, 56, 3, 5, WOOD3, z=s * 38, name="a%d" % s); slats(D, -38, 38, 4, 56, 3, 5, WOOD3, x=s * 47, name="b%d" % s)
    D.add(block((0, 6, 0), (92, 5, 74), 0), WOOD2, name="bottom", keep=.8); heap(D, (0, 47, 0), (42, 14, 34), 10, s=7); return D
def cable():
    """hangs on the rope at 0"""
    D = Thing(54); D.add(block((0, -2, 0), (24, 18, 86), 2), IRON, name="carriage", keep=1.2); [D.add(lathe([(11, -4), (8, 0), (11, 4)], 9, (0, 6, z), "x"), STEEL, name="roll%d" % z, keep=.7) for z in (-30, 30)]; D.add(beam((0, -8, 0), (0, -136, 0), 11, 13, 1.5), IRON, name="arm", keep=1.3)
    S = [(-136, [(0, -286), (62, -286), (78, -268), (92, -222), (94, -196), (84, -146), (54, -134), (0, -132)]), (-126, [(0, -290), (66, -290), (84, -270), (98, -222), (100, -196), (90, -140), (58, -127), (0, -125)])]; S = S + [(126, S[1][1]), (136, S[0][1])]
    body = shell(S); D.add(body, lambda c, n: np.where((c[:, 1] > -140)[:, None], rgb(CREAM), np.where((c[:, 1] > -223)[:, None] & (c[:, 1] < -205)[:, None], rgb(CREAM), rgb(RED))), name="body", keep=2.2); D.add(block((0, -214, 0), (203, 9, 262), 0), CREAM, name="line", keep=1)
    for s in (1, -1):
        for i in range(3): z = -80 + i * 80; pane(D, onto(body, s, [(z - 36, -200), (z - 36, -150), (z + 36, -150), (z + 36, -200)]), 2, 1.4, CREAM, "side%d%d" % (s, i))
        pane(D, [V(-78, -200, s * 136), V(78, -200, s * 136), V(72, -150, s * 136), V(-72, -150, s * 136)], 2, 1.4, CREAM, "end%d" % s); D.add(block((0, -278, s * 134), (120, 9, 8), 0), IRON, name="bump%d" % s, keep=.8)
    return D
def rabelo():
    """the boat of the Douro with its square sail, six barrels, a long oar behind"""
    D = Thing(55); n = 10; Z = np.linspace(-600, 600, n + 1); w = lambda u: 155 * np.sqrt(max(0.003, 1 - abs(u / 610) ** 2.4)); k = lambda u: abs(u / 560) ** 3 * 130; R = []
    for z in Z: a, b = w(z), k(z); R.append(np.array([(a * .5, b - 50, z), (a * .92, b + 8, z), (a, b + 62, z), (a * .9, b + 62, z), (a * .8, b + 24, z), (-a * .8, b + 24, z), (-a * .9, b + 62, z), (-a, b + 62, z), (-a * .92, b + 8, z), (-a * .5, b - 50, z)]))
    g = np.random.default_rng(1); D.add(tube(R), lambda c, nn: np.where((np.abs(nn[:, 1]) > .8)[:, None], rgb(WOOD), np.where((c[:, 1] - np.array([k(z) for z in c[:, 2]]) > 25)[:, None], rgb(WOOD2), rgb(BARK))), jit=.1, name="hull", keep=2.4)
    for z in (-300, -80, 140, 340): D.add(block((0, k(z) + 50, z), (w(z) * 1.86, 9, 26), 0), WOOD, name="seat%d" % z, keep=1)
    D.add(rod((0, 10, 60), (0, 678, 60), 13, 8, 7), WOOD2, name="mast", keep=1.6); D.add(rod((-216, 644, 74), (216, 644, 74), 7, 7, 6), WOOD2, name="yard", keep=1.2); D.add(rod((-200, 300, 92), (200, 300, 92), 5, 5, 6), WOOD2, name="foot", keep=.8)
    m, q = 6, 5; bel = lambda i, j: 34 * np.sin(np.pi * i / m) * (1 - (2 * j / q - 1) ** 2 * .5)
    for i in range(m): D.add(sheet([[V(-198 + 396 * j / q, 640 - 340 * e / m, 80 + 12 * e / m + bel(e, j)) for j in range(q + 1)] for e in (i, i + 1)], 2), OLIVE if i == 2 else CREAM, jit=.05, name="sail%d" % i, keep=1.8)
    olive_sign(D, (0, 412, 124), 40, OLIVE)
    for s in (1, -1): D.add(rod((0, 660, 60), (s * 140, 70, -120), 1.6, 1.6, 4), "#6b5b43", name="rope%d" % s, keep=.4); D.add(rod((s * 212, 644, 74), (s * 120, 90, 250), 1.4, 1.4, 4), "#6b5b43", name="line%d" % s, keep=.3)
    for i in range(6): x, z = (i % 2 - .5) * 96, -250 + (i // 2) * 124; D.add(lathe([(33, -55), (42, -20), (42, 20), (33, 55)], 9, (x, 72, z), "z"), lambda c, nn, z=z: np.where(((np.abs(np.abs(c[:, 2] - z) - 30) < 0))[:, None], rgb(IRON), rgb(WOOD if i % 3 else WOOD3)), jit=.1, name="barrel%d" % i, keep=1.3); [D.add(lathe([(40.5, e - 4), (41.5, e + 4)], 9, (x, 72, z), "z"), IRON, name="hoop%d%d" % (i, e), keep=.5) for e in (-28, 28)]
    D.add(rod((0, 196, -300), (0, 96, -960), 7, 6, 6), WOOD2, name="oar", keep=1); D.add(block((0, 84, -960), (8, 40, 150), 0, rx=-.15), WOOD, name="blade", keep=1); [D.add(beam((s * 40, 40, -430), (s * 14, 186, -380), 9, r=0), WOOD2, name="tower%d" % s, keep=.8) for s in (1, -1)]; return D
def airship():
    """a long cream body with olive bands, fins, two rotors, and a basket of olives below"""
    D = Thing(56); y = 545; P = [(8, 850), (55, 832), (125, 760), (205, 600), (262, 360), (292, 90), (286, -200), (248, -490), (180, -710), (95, -850), (10, -884)]; n = 12
    D.add(lathe([(r, z) for r, z in P[::-1]], n, (0, y, 0), "z"), lambda c, nn: np.where(((c[:, 2] > 760) | (c[:, 2] < -712) | ((c[:, 2] > 96) & (c[:, 2] < 0)))[:, None], rgb(OLIVE), rgb(CREAM)), jit=.05, name="hull", keep=2.4)
    for z, r in ((225, 280), (-345, 270)): D.add(lathe([(r - 6, z - 26), (r + 5, z - 22), (r + 5, z + 22), (r - 6, z + 26)], n, (0, y, 0), "z"), OLIVE, name="band%d" % z, keep=1.2)
    for i in range(4): a = i * np.pi / 2; D.add(turned(poly([(-846, 70), (-560, 190), (-600, 330), (-760, 420), (-880, 400)], -7, 7, 2), rz=a, at=(0, y, 0)), OLIVE if i % 2 == 0 else mix(OLIVE, MOSS, .5), name="fin%d" % i, keep=1.6); D.add(turned(block((0, 300, -856), (10, 170, 60), 0), rz=a, at=(0, y, 0)), ORANGE, name="rud%d" % i, keep=1)
    for s in (1, -1): slats(D, -240, 240, 50, 148, 3, 12, WOOD3, x=s * 106, name="sa%d" % s); slats(D, -106, 106, 50, 148, 3, 12, WOOD3, z=s * 240, name="sb%d" % s); D.add(block((0, 152, s * 240), (236, 12, 18), 0), LEATHER, name="rim%d" % s, keep=1); D.add(block((s * 106, 152, 0), (18, 12, 490), 0), LEATHER, name="rims%d" % s, keep=1)
    D.add(block((0, 50, 0), (216, 14, 486), 0), WOOD2, name="floor", keep=1); heap(D, (0, 122, 0), (96, 56, 220), 18, s=16)
    for s in (1, -1):
        for z in (-226, 0, 226): D.add(rod((s * 104, 150, z), (s * 128, 306, z * .9), 3.4, 3.4, 5), IRON, name="rope%d%d" % (s, z), keep=.7)
        D.add(beam((s * 104, 250, -70), (s * 246, 256, -70), 16, r=0), IRON, name="arm%d" % s, keep=1); D.add(lathe([(18, -62), (30, -40), (30, 30), (20, 52)], 9, (s * 250, 256, -70), "z"), ORANGE, name="motor%d" % s, keep=1.3); blades(D, (s * 250, 256, -138), 98, 20, 4, 2, 9 * s, IRON, "prop%d" % s, .3, 12, ORANGE)
    return D
def plane():
    D = Thing(57); S = [(-585, [(0, 172), (10, 172), (18, 182), (22, 198), (18, 214), (10, 222), (0, 224)]), (-440, [(0, 116), (30, 118), (48, 142), (54, 172), (48, 206), (28, 226), (0, 230)]), (-300, [(0, 78), (46, 82), (76, 116), (86, 160), (76, 208), (44, 238), (0, 244)]), (180, [(0, 76), (48, 80), (78, 114), (88, 160), (78, 210), (46, 240), (0, 246)]), (250, [(0, 78), (46, 82), (76, 116), (86, 158), (74, 196), (60, 206), (0, 214)]), (350, [(0, 94), (36, 98), (58, 122), (64, 152), (56, 178), (40, 188), (0, 190)]), (408, [(0, 126), (14, 128), (24, 140), (26, 152), (22, 164), (14, 170), (0, 172)])]
    windscreen(D, S, 3, 5, 3, OLIVE, j=4); body = shell(S); D.add(body, lambda c, n: np.where((c[:, 2] > 350)[:, None], rgb(OLIVE), rgb(CREAM)), name="body", keep=2.4)
    for s in (1, -1):
        for i in range(5): z = -210 + i * 78; pane(D, onto(body, s, [(z - 17, 166), (z - 17, 204), (z + 17, 204), (z + 17, 166)]), 1, 1.4, OLIVE, "win%d%d" % (s, i))
        D.add(tube([np.array([(x, y, z) for z, y in ((60 + 88 * k, h), (60, h + 9 * k), (60 - 84 * k, h), (60, h - 9 * k))]) for x, k, h in ((s * 60, 1, 240), (s * 420, .86, 250), (s * 610, .6, 262))]), lambda c, n: np.where((np.abs(c[:, 0]) > 440)[:, None], rgb(ORANGE), rgb(OLIVE)), name="wing%d" % s, keep=2); D.add(tube([np.array([(x, y, z) for z, y in ((-530 + 50 * k, h), (-530, h + 6 * k), (-530 - 48 * k, h), (-530, h - 6 * k))]) for x, k, h in ((s * 14, 1, 200), (s * 205, .7, 208))]), OLIVE, name="tail%d" % s, keep=1.5)
        D.add(lathe([(18, -80), (36, -50), (40, 40), (28, 84)], 9, (s * 280, 222, 120), "z"), IRON, name="motor%d" % s, keep=1.3); D.add(lathe([(41, 24), (41, 38)], 9, (s * 280, 222, 120), "z"), CREAM, name="mring%d" % s, keep=.6); blades(D, (s * 280, 222, 212), 100, 17, 3, 2, 19 * s, "#6f6c66", "prop%d" % s, .35, 13, ORANGE)
        D.add(beam((s * 116, 60, 90), (s * 70, 110, 90), 12, r=0), IRON, name="strut%d" % s, keep=.8); wheel(D, s * 122, 34, 90, 34, 22, CREAM, .5, 10, 4, name="w%d" % s, both=True, turn=False)
    D.add(poly([(-588, 214), (-430, 214), (-540, 372), (-604, 372)], -6, 6, 1), RED, name="fin", keep=1.8); wheel(D, 0, 20, -500, 20, 14, CREAM, .5, 8, 4, name="tw", both=True, turn=False); D.add(beam((0, 22, -500), (0, 130, -480), 9, r=0), IRON, name="ts", keep=.7); return D
def rocket():
    D = Thing(58); D.add(lathe([(96, 150), (106, 176), (106, 780), (92, 870), (62, 965), (24, 1040), (4, 1056)], 12), lambda c, n: np.where((c[:, 1] > 786)[:, None], rgb(RED), np.where((((c[:, 1] > 176) & (c[:, 1] < 786)))[:, None], rgb(CREAM), rgb(OLIVE))), name="body", keep=2.4)
    for y, h, c in ((224, 30, OLIVE), (636, 50, OLIVE), (776, 16, OCHRE)): D.add(lathe([(107, y), (111, y + 3), (111, y + h), (107, y + h + 3)], 12), c, name="ring%d" % y, keep=1.2)
    D.add(lathe([(88, 60), (76, 76), (60, 130), (64, 154)], 11), IRON, name="nozzle", keep=1.4); D.add(lathe([(80, 64), (52, 118)], 11), COAL, name="nozzle2", keep=.5) if 0 else None
    D.add(lathe([(46, 98), (46, 114), (38, 114)], 10, (0, 740 - 30, 0), "z"), OCHRE, name="wr", keep=1.2); D.add(lathe([(36, 100), (36, 117)], 10, (0, 710, 0), "z"), "#8fb4bb", name="win", keep=1); D.add(block((0, 470, 106), (74, 128, 8), 0), mix(CREAM, STONE, .4), name="door", keep=1); D.add(block((24, 470, 111), (6, 20, 4), 0), OCHRE, name="grip", keep=.3); olive_sign(D, (0, 336, 110), 32)
    for i in range(4): a = i * np.pi / 2 + np.pi / 4; D.add(turned(poly([(94, 110), (94, 330), (150, 250), (236, 110), (236, 6), (206, 6), (176, 74)], -9, 9, 2), ry=a), RED, name="fin%d" % i, keep=1.8); D.add(turned(block((0, 4, 221), (30, 10, 46), 2), ry=a), IRON, name="pad%d" % i, keep=.8)
    return D
def ship():
    """a container ship, small enough for the river"""
    D = Thing(59); H = lambda z, a, top: (z, [(0, -45), (a * .74, -45), (a * .95, 20), (a, 120), (a, top), (a * .93, top), (a * .93, 188), (0, 188)])
    S = [H(-800, 180, 232), H(-760, 212, 226), H(400, 222, 222), H(640, 190, 232), H(860, 92, 268), H(985, 12, 300)]; D.add(shell(S), lambda c, n: np.where(((n[:, 1] > .8))[:, None], rgb(STONE2), np.where((c[:, 1] > 125)[:, None], rgb(CREAM), np.where((c[:, 1] > 30)[:, None], rgb(WINE), rgb(COAL)))), name="hull", keep=2.4)
    D.add(block((0, 300, -620), (350, 230, 270), 6), CREAM, name="house", keep=2); D.add(block((0, 450, -610), (380, 74, 250), 6), CREAM, name="bridge", keep=1.8); D.add(block((0, 492, -610), (396, 12, 268), 3), OLIVE, name="roof", keep=1.2)
    for i in range(5): pane(D, [V(-176 + i * 71, 432, -484.6), V(-108 + i * 71, 432, -484.6), V(-108 + i * 71, 474, -484.6), V(-176 + i * 71, 474, -484.6)], 0, 1, None, "win%d" % i)
    for s in (1, -1):
        for i in range(3): pane(D, [V(s * 190, 432, -710 + i * 70), V(s * 190, 432, -648 + i * 70), V(s * 190, 474, -648 + i * 70), V(s * 190, 474, -710 + i * 70)], 0, 1, None, "ws%d%d" % (s, i)); D.add(lathe([(17, 0), (17, 3)] if s > 0 else [(17, 0), (17, -3)], 8, (s * 175, 330, -700 + i * 80), "x"), GLASS, name="port%d%d" % (s, i), keep=.6)
    for i in range(4): D.add(lathe([(15, 0), (15, 3)], 8, (-120 + i * 80, 330, -485), "z"), GLASS, name="pf%d" % i, keep=.6)
    D.add(lathe([(60, 498), (50, 640), (54, 640), (46, 646)], 9, (0, 0, -660)), lambda c, n: np.where((c[:, 1] > 600)[:, None], rgb(COAL), rgb(OCHRE)), name="funnel", keep=1.4); D.add(lathe([(56, 548), (54, 580)], 9, (0, 0, -660)), CREAM, name="fband", keep=.8); D.add(rod((0, 498, -540), (0, 660, -540), 5, 3, 5), IRON, name="mast", keep=.6)
    K = [OLIVE, OCHRE, RED, BLUE, CREAM]
    for i in range(4):
        for j in range(2):
            for k in range(2 - (i + j) % 2):
                c = K[(i * 2 + j + k * 3) % 5]; x, y, z = (j - .5) * 200, 254 + k * 133, -330 + i * 258; D.add(block((x, y, z), (190, 130, 240), 3), c, name="box%d%d%d" % (i, j, k), keep=1.8)
                for s in (1, -1): [D.add(block((x + s * 95.5, y, z - 100 + q * 40), (3, 112, 8), 0), mix(c, COAL, .2), name="rib%d%d%d%d%d" % (i, j, k, s, q), keep=.25) for q in range(6) if (s > 0) == (j > 0)]
                D.add(block((x, y, z + 121), (6, 116, 3), 0), mix(c, COAL, .35), name="gap%d%d%d" % (i, j, k), keep=.3)
    return D
def moon():
    """a small moon with a tavern on it"""
    D = Thing(60); import trimesh; m = trimesh.creation.icosphere(subdivisions=3); g = np.random.default_rng(7); v = m.vertices.copy(); C = []
    for i in range(15): a = i * 2.4; y = 1 - (i + .5) / 7.5; r = np.sqrt(max(0, 1 - y * y)); C += [(V(np.cos(a) * r, y, np.sin(a) * r), .16 + .07 * (i % 4))] if y < .72 else []
    h = np.ones(len(v)) + .018 * g.uniform(-1, 1, len(v))
    for c, r in C: d = np.linalg.norm(v - c, axis=1) / r; h += np.where(d < .8, -.05, np.where(d < 1.25, .022, 0))
    in_ = lambda c, n: np.min([np.linalg.norm(c / (np.linalg.norm(c, axis=1)[:, None]) - q, axis=1) / r for q, r in C], axis=0)
    D.add((v * h[:, None] * 555, m.faces), lambda c, n: np.where((in_(c, n) < .75)[:, None], rgb(STONE2), rgb("#d3ccb9")), jit=.05, name="moon", keep=2.4)
    W = PLASTER; b = 548; D.add(block((0, b + 90, 0), (340, 230, 250), 0), W, jit=0, soft=.3, name="house", keep=2); D.add(block((0, b + 16, 0), (346, 84, 256), 0), BLUE, soft=.4, name="foot", keep=1.4); gable(D, -170, 170, -125, 125, b + 205, 70, (16, 18), 9, 2, W)
    D.add(block((0, b + 78, 126), (74, 146, 8), 0), LEATHER, name="door", keep=1.3); frame(D, -37, 37, b + 5, b + 151, 125, STONE3, 7, 5, name="df")
    for s in (1, -1): pane(D, [V(s * 105 - 30, b + 84, 125), V(s * 105 + 30, b + 84, 125), V(s * 105 + 30, b + 146, 125), V(s * 105 - 30, b + 146, 125)], 3, 1.5, STONE3, "w%d" % s)
    D.add(block((0, b + 180, 128), (124, 32, 7), 0), OCHRE, name="sign", keep=1.4); text(D, "TASCA", (0, b + 180, 132.4), 18, "#4a3426"); D.add(rod((222, b - 60, 80), (222, b + 170, 80), 4.5, 4, 6), IRON, name="pole", keep=.8); D.add(sheet([[V(222 + i * 34, y + np.sin(i * 1.3) * 3, 80 + np.sin(i * 1.5) * 9) for y in (b + 164, b + 104)] for i in range(4)], 1.6), OLIVE, name="flag", keep=1.1); return D
def engine():
    D = Thing(61); D.add(block((0, 78, 0), (136, 30, 590), 3), IRON, name="frame", keep=1.4); D.add(block((0, 158, 40), (164, 134, 508), 9), OLIVE, name="body", keep=2.2); D.add(block((0, 128, 40), (170, 26, 512), 0), CREAM, name="line", keep=1.2); D.add(block((0, 146, 296), (120, 80, 8), 0), IRON, name="face", keep=.8)
    for i in range(4): D.add(block((0, 122 + i * 15, 301), (100, 5, 3), 0), CREAM, name="gr%d" % i, keep=.2)
    for s in (1, -1):
        for i in range(3): D.add(block((s * 83, 176, 60 + i * 74), (5, 60, 52), 0), MOSS, name="hatch%d%d" % (s, i), keep=.7); [D.add(block((s * 86, 156 + q * 13, 60 + i * 74), (3, 5, 44), 0), IRON, name="slit%d%d%d" % (s, i, q), keep=.12) for q in range(4)]
    S = [(-250, [(0, 200), (78, 200), (84, 212), (84, 262), (76, 322), (46, 338), (0, 340)]), (-80, [(0, 200), (78, 200), (84, 212), (84, 262), (76, 322), (46, 338), (0, 340)]), (-62, [(0, 200), (76, 200), (80, 212), (78, 256), (70, 318), (44, 332), (0, 334)])]; S[1:1] = [(-240, S[0][1])]; cab = shell(S); D.add(cab, lambda c, n: np.where((c[:, 1] > 322)[:, None], rgb(CREAM), rgb(OLIVE)), name="cab", keep=2)
    for s in (1, -1): pane(D, onto(cab, s, [(-226, 258), (-226, 314), (-164, 314), (-164, 258)]), 1, 1.4, CREAM, "side%d" % s); pane(D, onto(cab, s, [(-154, 258), (-154, 314), (-92, 314), (-92, 258)]), 1, 1.4, CREAM, "sidb%d" % s); pane(D, [V(s * 37 - 28, 258, -62), V(s * 37 + 28, 258, -62), V(s * 37 + 26, 314, -62), V(s * 37 - 26, 314, -62)], 1, 3, CREAM, "front%d" % s)
    D.add(lathe([(24, 222), (21, 274), (28, 280), (26, 296), (18, 296)], 8, (0, 0, 196)), IRON, name="funnel", keep=1); lamp(D, 58, 196, 296, 11); D.add(block((0, 70, 304), (170, 24, 14), 2), RED, name="buffer", keep=1.2); [D.add(lathe([(12, 0), (12, 12), (17, 14), (17, 19)], 8, (s * 52, 72, 308), "z"), IRON, name="bf%d" % s, keep=.6) for s in (1, -1)]; wheels(D); return D
def wheels(D):
    for z in (-200, -120, 120, 200):
        for s in (1, -1): T = (0, (0, 40, z), 1 / .36); D.add(lathe([(37, 46), (40, 50), (36, 60), (28, 61), (26, 57), (12, 57), (9, 66)] if s > 0 else [(37, -46), (40, -50), (36, -60), (28, -61), (26, -57), (12, -57), (9, -66)], 10, (0, 40, z), "x"), lambda c, n, z=z: np.where((np.hypot(c[:, 1] - 40, c[:, 2] - z) > 28)[:, None], rgb(STEEL), np.where((np.floor(np.arctan2(c[:, 1] - 40, c[:, 2] - z) / np.pi * 5 + 20).astype(int) % 2 == 0)[:, None], rgb(IRON), rgb("#6b655c"))), turn=T, name="wh%d%d" % (z, s), keep=1)
    for z in (-160, 160):
        for s in (1, -1): D.add(block((s * 66, 46, z), (6, 20, 126), 0), IRON, name="bogie%d%d" % (z, s), keep=.7)
def wagon():
    D = Thing(62); D.add(block((0, 78, 0), (130, 24, 580), 3), IRON, name="frame", keep=1.3); D.add(block((0, 92, 0), (172, 7, 562), 0), WOOD2, name="floor", keep=1)
    for s in (1, -1): slats(D, -280, 280, 94, 176, 3, 7, WOOD, x=s * 88, name="a%d" % s); slats(D, -88, 88, 94, 176, 3, 7, WOOD, z=s * 280, name="b%d" % s); [D.add(block((s * 93, 132, -270 + i * 108), (6, 96, 12), 0), IRON, name="post%d%d" % (s, i), keep=.6) for i in range(6)]; D.add(block((0, 72, s * 296), (150, 20, 12), 0), RED, name="buf%d" % s, keep=.8)
    heap(D, (0, 158, 0), (84, 44, 270), 22, s=13); wheels(D); return D
def coach(cab):
    """the little passenger train across the river: the first car has a face, 6.2 m from coupling to coupling"""
    def make():
        D = Thing(64 + cab); C = OCHRE if cab else CREAM; D.add(block((0, 74, 0), (150, 24, 590), 3), IRON, name="frame", keep=1.2); wheels(D)
        D.add(block((0, 112, 0), (172, 54, 604), 3), BLUE, name="skirt", keep=2.4); D.add(block((0, 187, 0), (172, 98, 604), 3, top=.96), C, name="body", keep=2.8); D.add(block((0, 141, 0), (175, 6, 607), 0), BONE, name="line", keep=.8); D.add(block((0, 243, 0), (150, 16, 596), 5, top=.86), IRON if cab else STEEL, name="roof", keep=1.8)
        for s in (1, -1):
            for i in range(5): z = -224 + i * 112 - (14 if cab else 0); D.add(block((s * 86, 188, z), (4, 58, 84), 0, rz=s * .02), BONE, jit=.02, name="rim%d%d" % (s, i), keep=1); D.add(block((s * 87.4, 188, z), (4, 48, 74), 0, rz=s * .02), GLASS, jit=.05, name="win%d%d" % (s, i), keep=1.5)
            D.add(block((0, 78, s * 304), (120, 14, 12), 0), RED, name="buf%d" % s, keep=.7)
            if cab: lamp(D, s * 58, 116, 304, 9, name="l%d" % s)
        if cab: D.add(block((0, 192, 301), (128, 58, 5), 0), BONE, name="frim", keep=1); D.add(block((0, 192, 303), (118, 48, 5), 0), GLASS, name="front", keep=1.6); D.add(block((0, 192, 305), (6, 50, 4), 0), BONE, name="bar", keep=.6)
        return D
    return make
def ALL(): return dict(straddle=straddle, robots=robots, drones=drones, cable=cable, rabelo=rabelo, airship=airship, plane=plane, rocket=rocket, ship=ship, moon=moon, engine=engine, wagon=wagon, railcar=coach(1), coach=coach(0))
