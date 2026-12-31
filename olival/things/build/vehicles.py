"""What fetches the olives and brings the oil away. All look along +z and stand on the ground; the places of the load in ../../units.js (LOAD) must fit the beds here."""
from thing import *
def crate_bed(D, w, z0, z1, y, h, col, post, n=3, name="bed", floor=WOOD2, tail=True):
    """floor of planks and boarded sides"""
    k = 4
    for i in range(k): D.add(block(((i + .5) / k * 2 * w - w, y - 2, (z0 + z1) / 2), (2 * w / k - .8, 5, z1 - z0), .6), floor, jit=.1, name=name + "f%d" % i, keep=1.5)
    for s in (1, -1): slats(D, z0, z1, y, y + h, n, 4, col, x=s * w, name=name + "s%d_" % s)
    slats(D, -w, w, y, y + h, n, 4, col, z=z1, name=name + "a")
    if tail: slats(D, -w, w, y, y + h, n, 4, col, z=z0, name=name + "b")
    if post:
        m = max(2, round((z1 - z0) / 75) + 1)
        for s in (1, -1):
            for i in range(m): D.add(block((s * (w + 3), y + h / 2 - 1, z0 + 4 + (z1 - z0 - 8) * i / (m - 1)), (3.4, h + 7, 6), .7), post, name=name + "p%d%d" % (s, i), keep=.6)
def ape():
    D = Thing(11); B, C = SLATE, CREAM
    S = [(34, [(0, 40), (52, 40), (59, 52), (61, 82), (60, 114), (51, 164), (30, 173), (0, 175)]), (44, [(0, 38), (54, 38), (62, 50), (64, 82), (63, 114), (53, 170), (31, 180), (0, 182)]), (90, [(0, 38), (54, 38), (62, 50), (64, 82), (63, 114), (53, 171), (31, 181), (0, 183)]), (104, [(0, 38), (52, 38), (60, 50), (62, 82), (60, 112), (50, 164), (30, 173), (0, 175)]), (129, [(0, 42), (42, 42), (50, 54), (52, 82), (49, 106), (45, 112), (26, 113.5), (0, 114)]), (142, [(0, 50), (26, 50), (32, 60), (34, 80), (30, 98), (26, 102), (15, 105), (0, 106)])]
    roof = lambda c, n: np.where((c[:, 1] > 166)[:, None], rgb(C), rgb(B)); windscreen(D, S, 3); body = shell(S); D.add(body, roof, name="cab", keep=2.5)
    P = lambda i, j: V(*S[i][1][j], S[i][0]); m = V(-1, 1, 1)
    for s in (1, -1):
        pane(D, onto(body, s, [(48, 117), (48, 162), (89, 162), (101, 117)], .4), 3.6, 1.4, C, "side%d" % s); D.add(plate([V(s * 63.6, 52, 48), V(s * 64.2, 110, 48), V(s * 63.6, 110, 97), V(s * 62.6, 52, 97)], 0, 1.2, 1, .5), mix(B, C, .1), name="door%d" % s, keep=.5); D.add(block((s * 66.5, 103, 56), (2.4, 2.6, 9), .5), STEEL, name="grip%d" % s, keep=.1)
        D.add(beam((s * 60, 118, 108), (s * 73, 126, 110), 1.6), IRON, name="arm%d" % s, keep=.1); D.add(block((s * 77, 131, 110), (10, 13, 3), 1), C, name="mirror%d" % s, keep=.4)
    lamp(D, 23, 70, 141, 7.5); D.add(block((0, 84, 142), (20, 14, 3), 1), C, name="grille", keep=.4)
    for i in range(3): D.add(block((0, 80.5 + i * 3.6, 143.6), (15, 1.5, 1), .2), IRON, name="gr%d" % i, keep=.05)
    D.add(block((0, 92.5, 141.6), (28, 3, 2), .6), OCHRE, name="line", keep=.2); D.add(guard(0, 31, 106, 37, 24, 20, 165, 6), B, name="guard", keep=1); D.add(block((0, 46, 143), (64, 6, 5), 1.6), C, name="bump", keep=.8)
    for s in (1, -1): D.add(block((s * 24, 56, -52), (7, 9, 176), 1), IRON, name="frame%d" % s, keep=.8); D.add(guard(s * 58, 31, -74, 38, 26, 20, 160, 5), B, name="gd%d" % s, keep=.8); D.add(block((s * 50, 62, -131), (12, 8, 3), .8), RED, name="tail%d" % s, keep=.4)
    crate_bed(D, 70, -128, 30, 74, 32, mix(B, C, .12), C, 2); wheel(D, 0, 31, 106, 31, 17, C, name="a", both=True)
    for s in (1, -1): wheel(D, s * 58, 31, -74, 31, 19, C, name="b%d" % s)
    return D
def tractor_body(D):
    R, C = ORANGE, CREAM
    S = [(-6, [(0, 84), (24, 84), (31, 92), (33, 128), (27, 145), (0, 150)]), (60, [(0, 84), (24, 84), (31, 92), (33, 128), (27, 145), (0, 150)]), (150, [(0, 86), (22, 86), (28, 94), (30, 124), (25, 138), (0, 142)]), (166, [(0, 90), (18, 90), (23, 97), (25, 120), (20, 130), (0, 133)])]
    D.add(shell(S), R, name="hood", keep=2.5); D.add(block((0, 108, 167), (38, 30, 4), 1.5), IRON, name="grille", keep=1.4)
    for i in range(4): D.add(block((0, 98 + i * 6.4, 169), (31, 2.4, 2), .4), C, name="gr%d" % i, keep=.1)
    lamp(D, 36, 118, 150, 9)
    for s in (1, -1):
        D.add(block((s * 32.6, 110, 66), (2, 22, 74), .8), IRON, name="vent%d" % s, keep=.6)
        for i in range(3): D.add(block((s * 33.8, 104 + i * 6, 66), (1.4, 2, 66), .4), "#6b655c", name="ve%d%d" % (s, i), keep=.05)
        D.add(guard(s * 72, 78, -50, 90, 42, 12, 158, 7, 3), R, name="guard%d" % s, keep=2); D.add(poly([(28, 92), (24, 128), (-10, 158), (-48, 168), (-90, 160), (-124, 134), (-120, 118), (-50, 100)], *(sorted((s * 48, s * 51.5)))), R, name="wing%d" % s, keep=1.6)
        wheel(D, s * 72, 78, -50, 78, 36, OCHRE, .58, 12, 6, name="b%d" % s); wheel(D, s * 52, 42, 116, 42, 24, OCHRE, .58, 10, 5, name="f%d" % s); D.add(rod((s * 20, 46, 116), (s * 44, 42, 116), 5, 5, 6), IRON, name="ax%d" % s, keep=.4)
        for k in range(11): a = k / 11 * 2 * np.pi; D.add(turned(block((0, 0, 0), (34, 5, 9), .8, ry=s * .28), rx=-a, at=(s * 72, 78 + np.sin(a) * 78.5, -50 + np.cos(a) * 78.5)), "#3a3532", turn=(0, (s * 72, 78, -50), 100 / 78.), name="tread%d%d" % (s, k), keep=.15, shadow=False)
    D.add(block((0, 76, 48), (40, 30, 150), 3), IRON, name="engine", keep=1.5); D.add(block((0, 88, -52), (66, 40, 62), 4), IRON, name="gear", keep=1); D.add(block((0, 116, -58), (46, 9, 42), 2.5), LEATHER, name="seat", keep=1); D.add(block((0, 138, -80), (44, 36, 8), 2.5, rx=-.16), LEATHER, name="back", keep=1)
    D.add(rod((0, 132, 0), (0, 158, -16), 2.4, 2.4, 6), IRON, name="column", keep=.4); D.add(turned((lambda a: (a[0], a[1]))(lathe([(17, -1.5), (20, 0), (17, 1.5), (14.4, 0), (17, -1.5)][:4], 10)), rx=.55, at=(0, 160, -17)), COAL, name="steer", keep=.8)
    D.add(rod((21, 138, 98), (21, 202, 98), 4, 4, 6), IRON, name="pipe", keep=1); D.add(rod((21, 200, 98), (21, 210, 90), 4.6, 4.6, 6), COAL, name="pipe2", keep=.5); D.add(block((0, 72, -104), (12, 9, 60), 1), IRON, name="bar", keep=.4); D.add(block((0, 128.6, 159), (18, 3, 12), .8), C, name="badge", keep=.1)
def tractor():
    D = Thing(12); tractor_body(D); z = -300
    crate_bed(D, 84, z - 125, z + 125, 93, 44, mix(BLUE, CREAM, .1), CREAM, 3, "trail")
    for s in (1, -1): D.add(block((s * 40, 82, z), (8, 12, 236), 1), IRON, name="tf%d" % s, keep=.6); wheel(D, s * 74, 46, z - 8, 46, 22, OCHRE, .56, 10, 5, name="t%d" % s); D.add(block((s * 66, 78, z - 126), (13, 10, 4), 1), RED, name="tl%d" % s, keep=.3)
    D.add(beam((0, 78, z + 122), (0, 70, -128), 9), IRON, name="draw", keep=.6); return D
def shaker():
    D = Thing(13); tractor_body(D); D.add(beam((0, 84, 120), (0, 104, 400), 18, 18, 2), OCHRE, name="arm", keep=2); D.add(rod((13, 80, 150), (13, 100, 290), 4.5, 4.5, 6), STEEL, name="ram", keep=.6); D.add(block((0, 104, 408), (96, 20, 22), 3), IRON, name="head", keep=1.5)
    for s in (1, -1): D.add(block((s * 42, 104, 446), (16, 34, 74), 3), IRON, name="jaw%d" % s, keep=1.5); D.add(block((s * 31, 104, 448), (9, 30, 62), 2.5), COAL, name="pad%d" % s, keep=.8)
    D.add(block((0, 124, 402), (40, 24, 32), 3), OCHRE, name="motor", keep=1); return D
def lorry_cab(D, B, C):
    S = [(118, [(0, 70), (92, 70), (100, 84), (102, 128), (100, 172), (90, 238), (60, 250), (0, 253)]), (128, [(0, 68), (96, 68), (105, 82), (107, 128), (105, 172), (94, 246), (62, 258), (0, 261)]), (206, [(0, 68), (96, 68), (105, 82), (107, 128), (105, 172), (93, 247), (62, 259), (0, 262)]), (224, [(0, 68), (95, 68), (104, 82), (106, 128), (103, 170), (90, 238), (60, 249), (0, 252)]), (262, [(0, 66), (92, 66), (101, 80), (103, 126), (99, 160), (92, 168), (58, 170), (0, 171)]), (292, [(0, 68), (80, 68), (89, 80), (91, 122), (86, 146), (78, 153), (50, 157), (0, 158)])]
    windscreen(D, S, 3); body = shell(S); D.add(body, lambda c, n: np.where((c[:, 1] > 240)[:, None], rgb(C), rgb(B)), name="cab", keep=2.5); P = lambda i, j: V(*S[i][1][j], S[i][0]); m = V(-1, 1, 1)
    D.add(block((0, 204, 245), (4, 66, 3), .8, rx=-.5), C, name="mid", keep=.5)
    D.add(block((0, 112, 292), (118, 46, 6), 2.5), C, name="face", keep=1.5)
    for i in range(4): D.add(block((0, 98 + i * 9.4, 295), (72, 4.6, 3), .8), IRON, name="gr%d" % i, keep=.15)
    lamp(D, 48, 112, 296, 10.5); D.add(block((0, 76, 296), (200, 17, 13), 4), C, name="bump", keep=1.5); D.add(block((0, 76, 303.6), (40, 9, 1.6), .4), WHITE, name="sign", keep=.1); D.add(block((0, 142, 293), (150, 5, 5), 1), C, name="line", keep=.4)
    for s in (1, -1):
        pane(D, onto(body, s, [(133, 176), (133, 234), (205, 234), (222, 176)], .5), 5, 1.6, C, "side%d" % s); D.add(plate([V(s * 106, 84, 134), V(s * 106.4, 168, 134), V(s * 105.4, 168, 222), V(s * 105.4, 84, 222)], 0, 1.8, 1, .8), mix(B, C, .1), name="door%d" % s, keep=.4); D.add(block((s * 109, 160, 146), (3, 4, 14), .8), STEEL, name="grip%d" % s, keep=.1)
        D.add(beam((s * 100, 186, 236), (s * 122, 198, 240), 2.4), IRON, name="arm%d" % s, keep=.1); D.add(block((s * 126, 200, 240), (15, 30, 5), 1.6), IRON, name="mirror%d" % s, keep=.5); D.add(guard(s * 88, 48, 206, 60, 34, 8, 172, 7, 3), mix(B, COAL, .3), name="guard%d" % s, keep=1); wheel(D, s * 88, 48, 206, 48, 28, CREAM, .6, 12, 6, name="a%d" % s); D.add(block((s * 86, 60, 150), (24, 5, 30), 1), IRON, name="step%d" % s, keep=.3)
    D.add(rod((-88, 90, 108), (-88, 272, 108), 5.5, 5.5, 7), STEEL, name="pipe", keep=1); D.add(rod((-88, 268, 108), (-88, 282, 100), 6.4, 6.4, 7), IRON, name="pipe2", keep=.4)
def chassis(D, z0, z1, axles, name="c"):
    for s in (1, -1):
        D.add(block((s * 42, 78, (z0 + z1) / 2), (13, 22, z1 - z0), 2), IRON, name=name + "f%d" % s, keep=1)
        for i, z in enumerate(axles): wheel(D, s * 82, 48, z, 48, 34, CREAM, .58, 12, 6, name="%s%d%d" % (name, s, i))
        D.add(block((s * 60, 86, z0 - 1), (17, 12, 4), 1), RED, name=name + "t%d" % s, keep=.4)
    for z in axles: D.add(rod((-70, 48, z), (70, 48, z), 7, 7, 6), IRON, name=name + "x%d" % z, keep=.3)
def lorry(): D = Thing(14); lorry_cab(D, BLUE, CREAM); chassis(D, -340, 150, (-150, -258)); crate_bed(D, 102, -338, 102, 110, 74, WOOD, BLUE, 4); return D
def box(D, z0, z1, y0, y1, w, col, band, name):
    D.add(block((0, (y0 + y1) / 2, (z0 + z1) / 2), (2 * w, y1 - y0, z1 - z0), 5), col, name=name, keep=2.5); D.add(block((0, y0 + (y1 - y0) * .44, (z0 + z1) / 2), (2 * w + 2.4, 30, z1 - z0 + 2.4), 1), band, name=name + "b", keep=1.5)
    n = round((z1 - z0) / 95)
    for s in (1, -1):
        for i in range(n + 1): D.add(block((s * (w + 1), (y0 + y1) / 2, z0 + 6 + (z1 - z0 - 12) * i / n), (3.4, y1 - y0 - 8, 6), 1), mix(col, COAL, .22) if isinstance(col, str) else col, name="%sr%d%d" % (name, s, i), keep=.5)
        c = V(s * (w + 1.6), y0 + (y1 - y0) * .44 + 1, (z0 + z1) / 2); D.add(turned(lathe([(27, 0), (27, 1.6), (25, 2.4)], 10, ax="x"), at=c + V(-1 if s > 0 else -1.4, 0, 0), ry=0 if s > 0 else np.pi), WHITE, name=name + "d%d" % s, keep=.7); D.add(turned(blob((0, 0, 0), (2.6, 13, 9), 1, wob=0), rx=.35, at=c + V(s * 1.6, -1, 0)), OLIVE, name=name + "o%d" % s, keep=.7); D.add(turned(blob((0, 0, 0), (1.6, 4, 11), 0, wob=0), rx=-.5, at=c + V(s * 1.6, 13, 9)), MOSS, name=name + "l%d" % s, keep=.2)
def trailer():
    D = Thing(15); lorry_cab(D, MOSS, CREAM); chassis(D, -360, 150, (-150, -258)); box(D, -362, 104, 106, 326, 118, OLIVE, CREAM, "one"); z = -760
    chassis(D, z - 300, z + 320, (z + 210, z - 120, z - 222), "d"); box(D, z - 322, z + 322, 106, 326, 118, OLIVE, CREAM, "two"); D.add(beam((0, 74, z + 326), (0, 74, -352), 14, 12), IRON, name="draw", keep=.8); return D
def van():
    D = Thing(16); B, C = CREAM, OLIVE
    S = [(-172, [(0, 38), (62, 38), (70, 50), (73, 84), (72, 118), (65, 176), (40, 186), (0, 188)]), (-160, [(0, 34), (68, 34), (77, 47), (80, 84), (79, 118), (70, 184), (43, 195), (0, 197)]), (56, [(0, 34), (68, 34), (77, 47), (80, 84), (79, 118), (70, 184), (43, 195), (0, 197)]), (78, [(0, 34), (67, 34), (76, 47), (79, 84), (78, 118), (67, 178), (42, 188), (0, 190)]), (126, [(0, 34), (66, 34), (75, 46), (78, 82), (75, 112), (68, 119), (42, 121), (0, 122)]), (166, [(0, 36), (60, 36), (69, 46), (71, 78), (66, 100), (59, 106), (37, 110), (0, 111)]), (180, [(0, 42), (48, 42), (56, 50), (58, 76), (53, 92), (47, 97), (30, 100), (0, 101)])]
    windscreen(D, S, 3); body = shell(S); D.add(body, lambda c, n: np.where((c[:, 1] < 84)[:, None], rgb(C), rgb(B)), name="body", keep=2.5); P = lambda i, j: V(*S[i][1][j], S[i][0]); m = V(-1, 1, 1)
    D.add(block((0, 85, -52), (162, 4, 236), 1), WHITE, name="line", keep=.6)
    for s in (1, -1):
        pane(D, onto(body, s, [(22, 122), (22, 178), (55, 178), (55, 122)]), 4, 1, WHITE, "side%d" % s); pane(D, onto(body, s, [(59, 122), (59, 176), (74, 172), (103, 124)], .6), 4, 1.4, WHITE, "quarter%d" % s); D.add(plate(onto(body, s, [(18, 85), (18, 118), (77, 118), (106, 112), (106, 85)]), 0, 1.6, 1.4), mix(B, "#ffffff", .15), name="door%d" % s, keep=.4); D.add(plate(onto(body, s, [(18, 50), (18, 83), (106, 83), (106, 50)]), 0, 1.6, 1.4), mix(C, B, .08), name="doorl%d" % s, keep=.4); D.add(block((s * 81, 108, 30), (2.6, 3, 11), .6), IRON, name="grip%d" % s, keep=.1)
        c = V(s * 77.6, 132, -72); D.add(turned(lathe([(27, 0), (27, 2), (25, 3)], 10, ax="x"), at=c, ry=0 if s > 0 else np.pi, rz=0), C, name="disc%d" % s, keep=1); D.add(turned(blob((0, 0, 0), (2.4, 12, 8.5), 1, wob=0), rx=.35, at=c + V(s * 3, -1, 0)), WHITE, name="ol%d" % s, keep=.6); D.add(turned(blob((0, 0, 0), (1.6, 3.6, 10), 0, wob=0), rx=-.5, at=c + V(s * 3, 12, 8)), WHITE, name="le%d" % s, keep=.2)
        D.add(beam((s * 72, 124, 100), (s * 86, 131, 102), 2), IRON, name="arm%d" % s, keep=.1); D.add(block((s * 91, 135, 102), (12, 16, 4), 1.4), C, name="mirror%d" % s, keep=.5)
        for z in (116, -104): D.add(guard(s * 71, 37, z, 46, 24, 2, 178, 7, 3), mix(C, COAL, .25), name="g%d%d" % (s, z), keep=.8); wheel(D, s * 71, 37, z, 37, 23, CREAM, .6, 12, 5, name="%d%d" % (s, z))
        D.add(block((s * 62, 98, -173), (11, 26, 4), 1), RED, name="tail%d" % s, keep=.5); pane(D, [V(s * 6, 124, -172), V(s * 60, 124, -172), V(s * 56, 172, -169), V(s * 6, 172, -169)], 3, 1.4, None, "back%d" % s)
    lamp(D, 42, 78, 176, 9.5); D.add(block((0, 78, 180), (42, 17, 4), 1.4), IRON, name="grille", keep=.8)
    for z, k in ((184, 1), (-176, 2)): D.add(block((0, 46, z), (146, 13, 11), 3.4), IRON, name="bump%d" % k, keep=1.2)
    D.add(block((0, 47, 190), (34, 9, 1.4), .3), WHITE, name="sign", keep=.1); D.add(block((0, 110, -174), (2.4, 126, 2), .3), "#8d8674", name="gap", keep=.2)
    for s in (1, -1): D.add(block((s * 50, 201, -60), (4, 5, 170), 1), IRON, name="rail%d" % s, keep=.5)
    for i in range(3): D.add(block((0, 204, -132 + i * 72), (106, 4, 6), 1), IRON, name="bar%d" % i, keep=.3)
    for i, z in enumerate((-104, -38)):
        slats(D, -40, 40, 206, 226, 2, 3, WOOD3, z=z - 24, name="ca%d" % i); slats(D, -40, 40, 206, 226, 2, 3, WOOD3, z=z + 24, name="cb%d" % i)
        for s in (1, -1): slats(D, z - 24, z + 24, 206, 226, 2, 3, WOOD3, x=s * 40, name="cc%d%d" % (i, s))
        D.add(block((0, 209, z), (76, 5, 45), 1), WOOD2, name="cf%d" % i)
    return D
def raven():
    """the lorry of the company with a closed box; the raven on it is painted in ../../story.js"""
    D = Thing(18); lorry_cab(D, WINE, CREAM); chassis(D, -340, 150, (-150, -258)); D.add(block((0, 240, -125), (224, 250, 450), 5), CREAM, name="box", keep=2); D.add(block((0, 367, -125), (230, 10, 456), 2), RED, name="lid", keep=1); D.add(block((0, 112, -125), (230, 10, 456), 2), RED, name="sill", keep=1); return D
def car(seed, S, col, rear, front, glass, z, r=30, trim=STEEL, square=False, roof=None):
    """the cars of the city. rear, front: between which sections the screens are; glass: side windows as [(z, y)]"""
    D = Thing(seed); windscreen(D, S, front, 4.5, 2.4, trim)
    if rear is not None: windscreen(D, S, rear, 5, 2.4, trim, "rear")
    body = shell(S); top = max(q[1] for h in S for q in h[1]); D.add(body, (lambda c, n: np.where(((c[:, 1] > top - 6) & (np.abs(n[:, 1]) > .5))[:, None], rgb(roof), rgb(col))) if roof else col, name="body", keep=2.5); f, b = S[-1][0], S[0][0]; fy = S[-1][1][3][1]; by = S[0][1][3][1]
    for s in (1, -1):
        for i, g in enumerate(glass): pane(D, onto(body, s, g, .3), 3.6, .9, trim, "side%d%d" % (s, i))
        for i, q in enumerate(z): D.add(guard(s * 61, r + 1, q, r + 8, 24, 0, 180, 7, 2), mix(col, COAL, .3), name="g%d%d" % (s, i), keep=.6); wheel(D, s * 63, r, q, r, 18, CREAM, .6, 11, 5, name="%d%d" % (s, i))
        x = float(onto(body, s, [(-28, 84)])[0][0]); D.add(block((x + s, 84, -28), (2.4, 2.8, 11)), STEEL, name="grip%d" % s, keep=.1); D.add(block((s * 52, by + 6, b - 1), (12, 13, 4)), RED, name="tail%d" % s, keep=.5); D.add(beam((s * 66, 96, 54), (s * 78, 102, 55), 1.8), IRON, name="arm%d" % s, keep=.1); D.add(block((s * 82, 104, 55), (12, 9, 4)), col, name="mirror%d" % s, keep=.4)
    if square:
        for s in (1, -1): D.add(block((s * 44, fy + 2, f - 1), (24, 13, 6)), "#f6ecc9", name="lamp%d" % s, keep=1)
    else: lamp(D, 44, fy + 2, f - 2, 9)
    D.add(block((0, fy + 1, f), (48, 10, 4)), IRON, name="grille", keep=.6)
    for q, k in ((f + 3, 1), (b - 3, 2)): D.add(block((0, 42, q), (132, 10, 9), 3), trim, name="bump%d" % k, keep=1); D.add(block((0, 53 if k == 2 else 43, q + (5 if k == 1 else 1.4)), (34, 9, 1.6)), WHITE, name="sign%d" % k, keep=.1)
    D.add(block((0, 40, 0), (106, 24, f - b - 50)), COAL, name="floor", keep=.8); return D
LOW = [(0, 28), (64, 28), (72, 40)]
def hatch(): return car(21, [(-160, [(0, 34), (56, 34), (64, 44), (67, 66), (64, 86), (58, 91), (36, 93), (0, 94)]), (-150, LOW + [(74, 66), (71, 88), (64, 96), (40, 98), (0, 99)]), (-114, LOW + [(75, 67), (73, 90), (58, 136), (36, 141), (0, 142)]), (22, LOW + [(75, 67), (73, 90), (58, 137), (36, 142), (0, 143)]), (72, LOW + [(74, 66), (70, 88), (62, 94), (38, 97), (0, 98)]), (138, [(0, 30), (60, 30), (68, 42), (70, 64), (65, 80), (58, 85), (36, 88), (0, 89)]), (158, [(0, 36), (48, 36), (56, 46), (58, 62), (54, 72), (48, 76), (30, 78), (0, 79)])], BONE, 1, 3, [[(-112, 94), (-98, 130), (-42, 131), (-42, 94)], [(-37, 94), (-37, 131), (18, 131), (50, 94)]], (100, -98))
def saloon(): return car(22, [(-182, [(0, 36), (56, 36), (64, 46), (66, 66), (62, 80), (54, 84), (34, 86), (0, 87)]), (-172, LOW + [(73, 66), (70, 84), (62, 90), (38, 92), (0, 93)]), (-112, LOW + [(75, 66), (72, 88), (63, 95), (38, 97), (0, 98)]), (-74, LOW + [(75, 67), (73, 90), (56, 133), (34, 138), (0, 139)]), (24, LOW + [(75, 67), (73, 90), (56, 134), (34, 139), (0, 140)]), (78, LOW + [(74, 66), (70, 87), (62, 92), (38, 94), (0, 95)]), (156, [(0, 30), (60, 30), (68, 42), (70, 62), (65, 76), (58, 81), (36, 83), (0, 84)]), (180, [(0, 36), (50, 36), (58, 46), (60, 60), (56, 69), (50, 73), (30, 75), (0, 76)])], WINE, 2, 4, [[(-100, 94), (-70, 128), (-30, 129), (-30, 94)], [(-25, 94), (-25, 129), (20, 129), (54, 94)]], (112, -112), square=True)
def jeep():
    D = car(23, [(-156, LOW + [(74, 66), (72, 90), (62, 140), (38, 146), (0, 147)]), (-148, LOW + [(76, 67), (74, 90), (64, 143), (40, 149), (0, 150)]), (34, LOW + [(76, 67), (74, 90), (64, 143), (40, 149), (0, 150)]), (74, LOW + [(75, 67), (72, 90), (63, 97), (38, 100), (0, 101)]), (142, [(0, 30), (62, 30), (70, 42), (72, 66), (68, 86), (60, 91), (38, 94), (0, 95)]), (158, [(0, 36), (54, 36), (62, 46), (64, 64), (60, 78), (54, 82), (32, 84), (0, 85)])], MOSS, None, 2, [[(-140, 95), (-140, 137), (-92, 137), (-92, 95)], [(-86, 95), (-86, 137), (-28, 137), (-28, 95)], [(-22, 95), (-22, 137), (30, 137), (56, 95)]], (104, -100), 32, roof=CREAM)
    pane(D, [V(-52, 98, -156), V(52, 98, -156), V(46, 137, -156), V(-46, 137, -156)], 3, 1.4, STEEL, "back"); return D
def cycle():
    """the bicycle; whoever sits on it is a shape of its own (rider in ../../units.js, bike() in ../../people.js). Its pedals turn 2.2 for every metre"""
    D = Thing(17); C = MOSS; r = lambda a, b, w, col=C, n=5, **k: D.add(rod(a, b, w, w, n), col, **k)
    r((0, 30, 10), (0, 80, -21), 2.3); r((0, 30, 10), (0, 69, 44.5), 2.4); r((0, 77, -20), (0, 83, 40.5), 2.1); r((0, 64, 46), (0, 97, 36), 2.5); r((0, 76, -20), (0, 91, -24.5), 1.6, STEEL)
    for s in (1, -1): r((s * 3, 30, 10), (s * 5.2, 36, -55), 1.4, keep=.6); r((s * 2, 76, -19), (s * 5.2, 36, -55), 1.3, keep=.6); r((s * 3, 66, 46), (s * 5.2, 36, 57), 1.5); r((s * 2, 98.5, 37), (s * 22, 101, 38), 1.5, STEEL); r((s * 21, 101, 38.5), (s * 27, 98.5, 20), 1.9, LEATHER)
    D.add(poly([(-40, 91), (-40, 95), (-30, 96.5), (-8, 95), (-8, 92.5), (-28, 89.5)], -5, 5, 1.5), LEATHER, name="saddle"); D.add(block((0, 93.5, -34), (17, 4.5, 13), 1.4, full=True), LEATHER, name="saddle2")
    for i, z in enumerate((57, -55)):
        T = (0, (0, 36, z), 1 / .36); D.add(hoop(36, 3.6, 3.4, 14, (0, 36, z)), COAL, turn=T, name="tyre%d" % i, keep=1.5); D.add(hoop(32.6, 2.2, 1.6, 14, (0, 36, z)), STEEL, turn=T, name="rim%d" % i, keep=.4); r((-5.5, 36, z), (5.5, 36, z), 1.9, STEEL, turn=T, keep=.3)
        for k in range(5): a = k / 5 * 2 * np.pi; r((0, 36, z), (0, 36 + np.cos(a) * 31.4, z + np.sin(a) * 31.4), .55, STEEL, 3, turn=T, name="sp%d%d" % (i, k), keep=.1, shadow=False)
        D.add(guard(0, 36, z, 39.5, 6, 20 if i == 0 else 40, 130 if i == 0 else 165, 6, 1), C, name="mud%d" % i, keep=.8)
    T = (0, (0, 30, 10), 2.2); D.add(lathe([(6.5, 5.2), (6.5, 6.4)], 9, (0, 30, 10), "x"), STEEL, turn=T, name="crank", keep=.3)
    for s in (1, -1): D.add(beam((s * 8, 30, 10), (s * 8, 30 - s * 15, 10), 1.8), STEEL, turn=T, name="arm%d" % s, keep=.3); D.add(block((s * 13, 30 - s * 15, 10), (9, 2.6, 7)), COAL, turn=T, name="pedal%d" % s, keep=.3)
    D.add(turned(tube([np.array([(x * k, y, z * k) for x, z in ((17, 13), (-17, 13), (-17, -13), (17, -13))]) for y, k in ((87, .8), (107, 1))]), at=(0, 0, 60)), WOOD3, name="basket", keep=1.5); D.add(block((0, 107.4, 60), (31, 1, 23)), WOOD2, name="inner", keep=.8); lamp1 = lathe([(4, 0), (4, 3), (2, 4)], 7, (0, 80, 49), "z"); D.add(lamp1, "#f6ecc9", name="lamp", keep=.4); return D
def ALL(): return dict(ape=ape, tractor=tractor, shaker=shaker, lorry=lorry, trailer=trailer, van=van, raven=raven, hatch=hatch, saloon=saloon, jeep=jeep, cycle=cycle)
