"""Where the oil is sold (ids of units.js): the front looks along +z, the ground is y = 0. A house goes on below the ground, for places on a slope."""
from thing import *
def table(D, w, d, y, col, n=3, leg=5, name="t"):
    for i in range(n): D.add(block((0, y - 2, -d / 2 + d * (i + .5) / n), (w, 5, d / n - .8), 0), col, jit=.08, name="%stop%d" % (name, i), keep=1.2)
    for s in (1, -1):
        for q in (1, -1): D.add(beam((s * (w / 2 - 7), -12, q * (d / 2 - 6)), (s * (w / 2 - 9), y - 4, q * (d / 2 - 8)), leg, r=0), WOOD2, name="%sleg%d%d" % (name, s, q), keep=.8)
        D.add(block((s * (w / 2 - 9), y - 12, 0), (3.5, 9, d - 14), 0), WOOD2, name="%sside%d" % (name, s), keep=.4)
    D.add(block((0, y - 12, d / 2 - 7), (w - 18, 9, 3.5), 0), WOOD2, name=name + "rail", keep=.4)
def door():
    """a table before the door with six bottles, and a board on a stake"""
    D = Thing(31); table(D, 140, 60, 80, WOOD, 3, 6); D.add(sheet([[V(x, y, z) for x in (-24, 24)] for y, z in ((52, -32), (81.5, -30.5), (81.8, 31), (58, 33))], 1), CREAM, name="cloth", keep=1)
    for s in (1, -1): D.add(block((s * 17, 70, 33.2), (5, 24, 1), 0), RED, name="stripe%d" % s, keep=.4)
    bottles(D, [-56, -38, -18, 0, 20, 52], 81.6, 2, seed=2); D.add(beam((-25, -14, -32), (-25, 192, -34), 6, r=0), WOOD2, name="stake", keep=1); D.add(block((20, 160, -31), (92, 54, 5), 0, rz=.03), WOOD3, name="board", keep=1.5); D.add(block((20, 160, -28.6), (84, 46, 2), 0, rz=.03), CREAM, name="paper", keep=1.5); text(D, "AZEITE", (20, 154, -27), 17, OLIVE); D.add(block((20, 174, -27.4), (56, 3, 1), 0), OCHRE, name="line", keep=.3); return D
def fair():
    """a stall of the market with a striped cloth"""
    D = Thing(32)
    for i in range(3): D.add(block((0, 88, -30 + i * 32), (262, 6, 31), 0), WOOD, jit=.08, name="top%d" % i, keep=1.3)
    for i in range(9): D.add(block((-116 + i * 29, 44, 48), (28, 84, 4), 0), OLIVE if i % 2 else mix(OLIVE, MOSS, .5), name="front%d" % i, keep=1.2)
    for s in (1, -1):
        for z, h in ((-56, 262), (56, 226)): D.add(beam((s * 126, -14, z), (s * 126, h, z), 8, r=1), WOOD2, name="post%d%d" % (s, z), keep=1.2)
        D.add(beam((s * 126, 258, -62), (s * 126, 218, 66), 6, r=0), WOOD2, name="slope%d" % s, keep=.8); D.add(block((s * 126, 80, 0), (6, 8, 108), 0), WOOD2, name="rail%d" % s, keep=.6)
    D.add(beam((-134, 226, 56), (134, 226, 56), 6, r=0), WOOD2, name="bar", keep=.8); n = 9; w = 300 / n
    for i in range(n):
        l, r = -150 + i * w, -150 + (i + 1) * w; f = lambda x: -5 * (1 - (x / 150) ** 2); c = CREAM if i % 2 else OLIVE; D.add(sheet([[V(x, y + f(x) * k, z) for x in (l, r)] for y, z, k in ((270, -76, 1), (245, 0, 2.2), (229, 78, 1))], 1.8), c, name="cloth%d" % i, keep=1.6)
        for z, y, e in ((78, 229, 1), (-76, 270, -1)): m = (l + r) / 2; v = np.array([V(l, y + f(l), z), V(r, y + f(r), z), V(r, y - 12, z + e), V(m, y - 21, z + e), V(l, y - 12, z + e)]); t = [(0, 3, 1), (1, 3, 2), (0, 4, 3)]; D.add((np.vstack([v, v - V(0, 0, e)]), np.array([q[::e] for q in t] + [tuple(5 + k for k in q[::-1])[::e] for q in t])), c, name="edge%d%d" % (i, z), flip=False, keep=.8)
    bottles(D, [-112 + i * 28 for i in range(9)], 91, 30, "ba", seed=3); D.add(block((0, 96, -6), (244, 11, 20), 0), WOOD3, name="step", keep=.8); bottles(D, [-108 + i * 27 for i in range(9)], 101.5, -6, "bb", seed=4); return D
def grocer():
    """the little shop: a blue door, a window full of bottles, a red and white awning"""
    D = Thing(33); W = PLASTER; D.add(block((0, 110, -22), (396, 380, 276), 0), W, jit=0, soft=.22, name="body", keep=2.5); facade(D, -200, 200, -80, 300, 116, 44, [(-158, -62, 0, 214), (-14, 160, 78, 214)], W)
    D.add(block((0, -18, -2), (408, 76, 326), 4), STONE, name="base", keep=1.5); D.add(block((-110, 5, 172), (120, 14, 40), 3), STONE3, name="step", keep=1)
    D.add(block((-110, 108, 130), (96, 214, 8), 0), BLUE, name="door", keep=2); D.add(block((-110, 160, 135), (62, 78, 4), 0), mix(BLUE, COAL, .25), name="pane0", keep=.8); pane(D, [V(-136, 126, 137.4), V(-84, 126, 137.4), V(-84, 194, 137.4), V(-136, 194, 137.4)], 0, .4, None, "doorglass"); D.add(block((-110, 62, 135), (62, 66, 4), 0), mix(BLUE, CREAM, .12), name="panel", keep=.6); D.add(block((-74, 100, 137), (4, 16, 5), 0), OCHRE, name="grip", keep=.2)
    frame(D, -158, -62, 21, 214, 160, BLUE, 8, 4, name="df"); frame(D, -14, 160, 78, 214, 160, BLUE, 8, 4, STONE3, "wf")
    D.add(block((73, 146, 124), (174, 136, 10), 0), "#3a3430", name="dark", keep=1.5)
    for i, y in enumerate((80, 122, 164)): D.add(block((73, y, 139), (174, 4, 26), 0), WOOD, name="shelf%d" % i, keep=.8); bottles(D, [0 + k * 24.5 + (i % 2) * 5 for k in range(7)], y + 2, 143, "s%d_" % i, 32, seed=5 + i)
    D.add(block((73, 146, 157), (5, 136, 4), 0), BLUE, name="mull", keep=.8)
    awning(D, -186, 186, 262, 160, 98, 42, 9, RED, CREAM)
    for s in (1, -1): D.add(beam((s * 180, 190, 160), (s * 180, 219, 254), 3, r=0), IRON, name="stay%d" % s, keep=.3)
    D.add(block((0, 281, 163), (250, 32, 6), 0), CREAM, name="sign", keep=1.5); D.add(block((0, 281, 161.5), (260, 41, 5), 0), OCHRE, name="signb", keep=1); text(D, "MERCEARIA", (0, 281, 166.8), 21, MOSS)
    gable(D, -200, 200, -160, 160, 300, 74, (16, 16), 11, 3, W); D.add(block((112, 372, -78), (42, 78, 38), 0), W, name="chimney", keep=1.2); D.add(block((112, 414, -78), (54, 8, 50), 0), TILE2, name="cap", keep=.8)
    for x in (72,):  # the crate before the window
        D.add(block((x, 28, 200), (168, 5, 58), 0), WOOD2, name="cratef", keep=.8); slats(D, -12, 156, 4, 50, 3, 4, WOOD3, z=229, name="ca"); slats(D, -12, 156, 4, 50, 3, 4, WOOD3, z=171, name="cb"); slats(D, 173, 229, 4, 50, 3, 4, WOOD3, x=-12, name="cc"); slats(D, 173, 229, 4, 50, 3, 4, WOOD3, x=156, name="cd"); bottles(D, [4 + k * 23 for k in range(7)], 31, 212, "c", 34, seed=9); bottles(D, [14 + k * 23 for k in range(6)], 31, 188, "d", 34, seed=10)
    for i, z in enumerate((-20,)):  # a window in each side wall
        for s in (1, -1): pane(D, [V(s * 198.4, 120, z - 38), V(s * 198.4, 120, z + 38), V(s * 198.4, 206, z + 38), V(s * 198.4, 206, z - 38)], 4, .8, BLUE, "side%d" % s)
    return D
def tasca():
    """the tavern: white with a blue foot, a tiled roof, two tables outside"""
    D = Thing(34); W = PLASTER; D.add(block((0, 110, -22), (496, 380, 336), 0), W, jit=0, soft=.22, name="body", keep=2.5); facade(D, -250, 250, -80, 300, 146, 44, [(-206, -114, 108, 212), (-58, 58, 0, 216), (114, 206, 108, 212)], W)
    for a, b in ((-254, -62), (62, 254)): D.add(block(((a + b) / 2, -6, 172), (b - a, 134, 42), 0), BLUE, name="foot%d" % a, soft=.4, keep=1.5)
    for s in (1, -1): D.add(block((s * 249, -6, -4), (12, 134, 382), 0), BLUE, name="footside%d" % s, keep=1.5); D.add(block((s * 243, 180, 186), (16, 240, 12), 0), BLUE, name="corner%d" % s, keep=1)
    D.add(block((0, -6, -192), (508, 134, 10), 0), BLUE, name="footback", keep=1); D.add(block((0, 5, 206), (150, 14, 44), 3), STONE3, name="step", keep=1)
    for s in (1, -1):
        D.add(block((s * 29, 108, 160), (57, 216, 8), 0), LEATHER, name="door%d" % s, keep=1.5)
        for i, (y, h) in enumerate(((52, 74), (150, 92))): D.add(block((s * 29, y + 4, 165), (40, h, 4), 0), mix(LEATHER, BARK, .5), name="panel%d%d" % (s, i), keep=.6)
        D.add(block((s * 7, 104, 167), (4, 14, 5), 0), OCHRE, name="grip%d" % s, keep=.2); a, b = (114, 206) if s > 0 else (-206, -114)
        window(D, a, b, 108, 212, 154, CREAM, name="w%d" % s); frame(D, a, b, 108, 212, 190, STONE3, 7, 3, STONE3, "f%d" % s); shutter(D, a - 8, 106, 214, 45, 191, BLUE, "sa%d" % s, .16, -1); shutter(D, b + 8, 106, 214, 45, 191, BLUE, "sb%d" % s, .16, 1)
    frame(D, -58, 58, 12, 216, 190, STONE3, 9, 3, name="df"); D.add(block((0, 263, 193), (188, 46, 7), 0), WOOD2, name="signb", keep=1.2); D.add(block((0, 263, 196), (176, 36, 5), 0), OCHRE, name="sign", keep=1.5); text(D, "TASCA", (0, 263, 199), 25, "#4a3426")
    gable(D, -250, 250, -190, 190, 300, 96, (20, 24), 13, 3, W); D.add(block((-150, 388, -70), (50, 96, 44), 0), W, name="chimney", keep=1.2); D.add(block((-150, 440, -70), (62, 9, 56), 0), TILE2, name="cap", keep=.8)
    for s in (1, -1): pane(D, [V(s * 248.4, 118, -44), V(s * 248.4, 118, 44), V(s * 248.4, 212, 44), V(s * 248.4, 212, -44)], 4, .8, BLUE, "side%d" % s)
    for q, x in enumerate((-170, 170)):
        D.add(lathe([(46, 0), (48, 2.5), (46, 6)], 9, (x, 72, 300)), WOOD, jit=.07, name="table%d" % q, keep=1.3); D.add(rod((x, -10, 300), (x, 73, 300), 5, 5, 6), IRON, name="leg%d" % q, keep=.8); D.add(lathe([(22, 0), (5, 7)], 7, (x, 0, 300)), IRON, name="plate%d" % q, keep=.5); bottles(D, [x], 78, 300, "tb%d" % q, 30, seed=20 + q)
        for k, (dx, dz) in enumerate(((14, 14), (-16, 10))): D.add(lathe([(2.6, 0), (3.4, 9)], 6, (x + dx, 78, 300 + dz)), RED, name="glass%d%d" % (q, k), keep=.2)
        for s in (1, -1): D.add(lathe([(16, -10), (20, 16), (19, 40), (17, 45)], 8, (x + s * 74, 0, 300)), lambda c, n: np.where(((c[:, 1] > 8) & (c[:, 1] < 30))[:, None], rgb(WOOD2), rgb(WOOD)), jit=.07, name="stool%d%d" % (q, s), keep=1)
    return D
def super_():
    """the supermarket with your sign on the roof"""
    D = Thing(35); W = CREAM; D.add(block((0, 170, -30), (988, 500, 640), 0), W, jit=0, soft=.22, name="body", keep=2.5); D.add(block((0, -26, 0), (1012, 80, 712), 4), STONE, name="base", keep=1.5); D.add(block((0, 7, 366), (700, 16, 40), 3), STONE3, name="step", keep=1)
    facade(D, -500, 500, 0, 420, 290, 60, [(-330, 330, 14, 270)], W); D.add(block((0, 142, 296), (660, 256, 12), 0), "#46545a", name="dark", keep=2)
    # behind the glass: shelves with goods
    g = np.random.default_rng(3); K = [OLIVE, OCHRE, RED, CREAM, BLUE, MOSS, ORANGE]
    for side in (1, -1):
        for y in (22, 84, 146):
            D.add(block((side * 212, y, 312), (216, 5, 22), 0), STEEL, name="shelf%d%d" % (side, y), keep=.6); x = side * 212 - 102
            while x < side * 212 + 92: w = g.uniform(13, 26); h = g.uniform(24, 46); D.add(block((x + w / 2, y + 2 + h / 2, 313), (w - 2, h, 16), 0), K[g.integers(7)], name="good%d%d%d" % (side, y, x), keep=1.6); x += w
    for i, x in enumerate((-326, -100, 0, 100, 326)): D.add(block((x, 142, 340), (9 if i != 2 else 6, 256, 9), 0), OLIVE, name="mull%d" % i, keep=1)
    for i, (y, a) in enumerate(((268, 660), (212, 660))): D.add(block((0, y, 340), (a, 8, 9), 0), OLIVE, name="bar%d" % i, keep=1)
    for s in (1, -1): pane(D, [V(s * 50 - 46, 16, 334), V(s * 50 + 46, 16, 334), V(s * 50 + 46, 208, 334), V(s * 50 - 46, 208, 334)], 0, .5, None, "doorg%d" % s); D.add(block((s * 10, 110, 341), (4, 44, 6), 0), STEEL, name="grip%d" % s, keep=.3)
    for i in range(3): pane(D, [V(-322 + i * 215, 217, 334), V(-108 + i * 215, 217, 334), V(-108 + i * 215, 264, 334), V(-322 + i * 215, 264, 334)], 0, .5, None, "top%d" % i)
    # the edge of the roof, higher than the roof
    for z, d in ((352, 26), (-352, 26)): D.add(block((0, 420, z), (1040, 84, d), 5), OLIVE, name="edge%d" % z, keep=2)
    for s in (1, -1): D.add(block((s * 507, 420, 0), (26, 84, 690), 5), OLIVE, name="edges%d" % s, keep=2); D.add(block((s * 464, 210, 353), (56, 420, 10), 0), mix(W, STONE, .5), soft=.3, name="pillar%d" % s, keep=1)
    D.add(block((0, 419, 0), (1000, 4, 690), 0), STONE2, name="roof", keep=1.5); D.add(block((-250, 446, -120), (130, 56, 100), 4), STONE, name="air", keep=1); D.add(block((-250, 450, -69), (104, 34, 4), 0), IRON, name="air2", keep=.4)
    D.add(block((0, 284, 372), (720, 12, 74), 3), OLIVE, name="canopy", keep=1.3)
    for s in (1, -1): D.add(block((s * 130, 470, 342), (12, 90, 10), 0), IRON, name="mast%d" % s, keep=.6)
    D.add(block((0, 520, 352), (420, 142, 16), 4), OLIVE, name="signb", keep=1.5); D.add(block((0, 520, 361), (396, 118, 6), 0), CREAM, name="sign", keep=1.5); text(D, "SUPER", (52, 520, 365), 66, OLIVE); olive_sign(D, (-140, 512, 366), 38)
    for i in range(3):
        z = 440 + i * 46; x = 390; D.add(turned(tube([np.array([(sx * 25 * k, y, sz * 38 * k) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))]) for y, k in ((44, .8), (88, 1))]), at=(x, 0, z)), STEEL, jit=.05, name="cart%d" % i, keep=1); D.add(block((x, 88.6, z), (43, 1, 68), 0), IRON, name="cin%d" % i, keep=.6); D.add(rod((x - 25, 100, z - 46), (x + 25, 100, z - 46), 2.4, 2.4, 5), RED, name="cg%d" % i, keep=.5)
        for s in (1, -1): D.add(beam((x + s * 22, 86, z - 37), (x + s * 22, 100, z - 46), 2.4, r=0), STEEL, name="ca%d%d" % (i, s), keep=.2); D.add(beam((x + s * 18, 10, z + 26), (x + s * 18, 46, z - 28), 3, r=0), STEEL, name="cl%d%d" % (i, s), keep=.4); [D.add(lathe([(5, -2), (5, 2)], 6, (x + s * 18, 5, z + q), "x"), COAL, name="cw%d%d%d" % (i, s, q), keep=.2) for q in (26, -26)]; D.add(beam((x + s * 18, 10, z - 26), (x + s * 18, 46, z - 28), 3, r=0), STEEL, name="cm%d%d" % (i, s), keep=.3)
    return D
def ALL(): return {"door": door, "fair": fair, "grocer": grocer, "tasca": tasca, "super": super_}
