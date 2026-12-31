"""Things in the style of the people of ../../characters: few, well placed facets, one flat colour each, soft contact shade. Centimetres; x = its left, y = up, z = front.
A Thing collects pieces; pack() gives every corner its shade, makes three lighter versions and returns the bytes that ../../things.js reads."""
import sys, os, struct, json; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "characters", "build"))
import numpy as np
from kit import V, unit, ell, cone, box as dbox, ellax, smin, smax, carve, even, mirror, join, tree, rings, lock, plank
from finish import shade
from lod import lighter
import lod
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255. if isinstance(h, str) else h
mix = lambda a, b, k: rgb(a) * (1 - k) + rgb(b) * k
# ---- the palette: the clothes, leather, wool and wood of the people, and what goes with them ----
CREAM, BONE, SAND = "#e6dfce", "#dacdb2", "#b9a583"; ORANGE, RED, WINE = "#c9643a", "#a8432f", "#7a3a34"; OCHRE, OLIVE, MOSS = "#c79b52", "#6d7b4c", "#54593f"; BLUE, SLATE, NAVY = "#476a8c", "#647f94", "#3f5468"
LEATHER, BARK, COAL, IRON, STEEL = "#85603f", "#60462f", "#2f2b28", "#47443f", "#9a9a94"; WOOD, WOOD2, WOOD3 = "#a47a4c", "#8a633c", "#bd9561"; STONE, STONE2, STONE3 = "#b7ab93", "#a3967e", "#c9bfa8"; TILE, TILE2 = "#b5613c", "#9c4d31"; GLASS, SKY, PLASTER = "#33424a", "#8fa9b0", "#ece2cc"; OIL, BLACK, WHITE = "#c9a53a", "#231f1d", "#f3eddd"

# ---- solids: all give (v, t) ----
def turned(m, rx=0, ry=0, rz=0, at=(0, 0, 0)):
    v, t = m; c, s = np.cos, np.sin; X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return v @ (Y @ X @ Z).T + V(*at), t
def block(c, s, r=1.2, top=1., rx=0, ry=0, rz=0, shift=(0, 0), full=None):
    """a box. Large ones have all edges cut (they catch the light), longish ones the four long edges, small ones none. s: whole sizes; top: how much smaller it is at the top"""
    h = V(*s) / 2; r = min(r, h.min() * .9); o = np.argsort(h); full = (h.min() > 9 or (h.min() > 4 and h[o[1]] > 25)) if full is None else full
    if r > 0 and not full:
        if top != 1 or h.min() < 2.6 or h[o[1]] < 4: r = 0
        else:
            k = int(o[2]); a, b = [q for q in range(3) if q != k]; R = []
            for y in (-h[k], h[k]):
                L = []
                for sa, sb, f in ((1, 1, 0), (-1, 1, 1), (-1, -1, 0), (1, -1, 1)):
                    q = [(sa * h[a], sb * (h[b] - r)), (sa * (h[a] - r), sb * h[b])]; L += q[::-1] if f else q
                Q = np.zeros((8, 3)); Q[:, a], Q[:, b] = np.array(L).T; Q[:, k] = y; R.append(Q)
            return turned(tube(R), rx, ry, rz, c)
    Y = [(-h[1], 0), (h[1], 0)] if r <= 0 else [(-h[1], r), (-h[1] + r, 0), (h[1] - r, 0), (h[1], r)]
    R = []
    for y, i in Y:
        k = 1 + (top - 1) * (y / h[1] + 1) / 2; a, b = h[0] * k - i, h[2] * k - i; e = r * .7 if r > 0 else 0; dx, dz = shift[0] * (y / h[1] + 1) / 2, shift[1] * (y / h[1] + 1) / 2
        q = [(a, b)] if r <= 0 else [(a, b - e), (a - e, b)]; L = q + [(-x, z) for x, z in q[::-1]] + [(-x, -z) for x, z in q] + [(x, -z) for x, z in q[::-1]]; R.append(np.array([(x + dx, y, z + dz) for x, z in L]))
    return turned(tube(R), rx, ry, rz, c)
def tube(R):
    """rings joined, the ends closed without a corner in the middle"""
    n = len(R[0]); v = np.vstack(R); t = []; k = (len(R) - 1) * n
    for i in range(len(R) - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; t += [(a, b, c), (a, c, d)]
    for j in range(1, n - 1): t += [(0, j + 1, j), (k, k + j, k + j + 1)]
    return v, np.array(t)
def beam(a, b, w, d=None, r=.8, up=(0, 1, 0)):
    """a bar with cut edges from a to b"""
    a, b = V(*a), V(*b); l = np.linalg.norm(b - a); y = (b - a) / l; x = np.cross(V(*up), y); x = np.cross((0, 0, 1.), y) if np.linalg.norm(x) < 1e-3 else x; x = unit(x); z = np.cross(x, y); v, t = block((0, l / 2, 0), (w, l, d or w), r); return v @ np.array([x, y, z]) + a, t
def rod(a, b, ra, rb=None, n=6, caps=True, off=.5):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; y = unit(b - a); x = unit(np.cross((0, 0, 1.) if abs(y[2]) < .9 else (1., 0, 0), y)); z = np.cross(x, y); A = (np.arange(n) + off) / n * 2 * np.pi; ring = lambda p, r: np.array([p + x * np.cos(q) * r + z * np.sin(q) * r for q in A]); return rings([ring(a, ra), ring(b, rb)], caps=caps)
def lathe(prof, n=10, at=(0, 0, 0), ax="y", off=.5, sq=1.):
    """a profile [(radius, height)] turned round. ax: the axle"""
    A = (np.arange(n) + off) / n * 2 * np.pi; R = [np.array([(r * np.cos(q), y, r * np.sin(q) * sq) for q in A]) for r, y in prof]; v, t = rings([np.where(np.abs(r) < 1e-6, 1e-4, r) if 0 else r for r in R]); v = {"y": v, "x": v[:, [1, 0, 2]] * V(1, -1, 1), "z": v[:, [0, 2, 1]] * V(1, -1, 1)}[ax]; return v + V(*at), t
def blob(c, r, n=1, seed=1, wob=.06):
    """a ball of few facets, a little uneven"""
    import trimesh; m = trimesh.creation.icosphere(subdivisions=n); g = np.random.default_rng(seed); v = m.vertices * (1 + wob * g.uniform(-1, 1, (len(m.vertices), 1))); return v * V(*(r if np.ndim(r) else (r, r, r))) + V(*c), m.faces
def sheet(P, thick):
    """a bent sheet: P[i][j] corners, thick downwards along its own direction"""
    P = np.array(P, float); m, n = P.shape[:2]; du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=2)[:, :, None] + 1e-9; Q = P - N * thick; v = np.vstack([P.reshape(-1, 3), Q.reshape(-1, 3)]); t = []; k = m * n; I = lambda i, j: i * n + j
    for i in range(m - 1):
        for j in range(n - 1):
            a, b, c, d = I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j); T = [(a, b, c), (a, c, d)] if (i + j) % 2 else [(a, b, d), (b, c, d)]; t += T + [(x + k, z + k, y + k) for x, y, z in T]
    edge = [I(0, j) for j in range(n)] + [I(i, n - 1) for i in range(1, m)] + [I(m - 1, j) for j in range(n - 2, -1, -1)] + [I(i, 0) for i in range(m - 2, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]): t += [(a, a + k, b + k), (a, b + k, b)]
    t = np.array(t); a, b, c = v[t[0, 0]], v[t[0, 1]], v[t[0, 2]]
    if np.cross(b - a, c - a) @ N[0, 0] < 0: t = t[:, ::-1]
    return v, t
def poly(pts, x0, x1, bev=0, inner=1.):
    """a flat outline [(z, y)] made thick from x0 to x1 (convex or not); bev: cut edge, outline shrinks by it"""
    from shapely.geometry import Polygon; import trimesh
    p = Polygon(pts); q = np.array(pts, float); 
    if p.exterior.is_ccw is False: q = q[::-1]
    def cap(q): vv, tt = trimesh.creation.triangulate_polygon(Polygon(q), engine="triangle"); return vv, tt
    L = [(x0, q), (x1, q)]
    if bev:
        s = np.array(Polygon(q).buffer(-bev, join_style=2).exterior.coords)[:-1]; s = np.array([s[np.argmin(np.linalg.norm(s - a, axis=1))] for a in q]); L = [(x0, s), (x0 + bev, q), (x1 - bev, q), (x1, s)]
    n = len(q); v = np.vstack([np.column_stack([np.full(n, x), o[:, 1], o[:, 0]]) for x, o in L]); t = []
    for i in range(len(L) - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; t += [(a, b, c), (a, c, d)]
    for i, s in ((0, 1), (len(L) - 1, -1)):
        o = L[i][1]; vv, tt = cap(o); near = [int(np.argmin(np.linalg.norm(o - w, axis=1))) for w in vv]
        for f in tt:
            f = [near[k] for k in f]
            if len(set(f)) < 3: continue
            a, b, c = (o[k] for k in f); cc = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; f = f if cc == (s > 0) else f[::-1]; t.append(tuple(i * n + k for k in f))
    t = np.array(t); a, b, c = (v[t[:, k]] for k in range(3)); vol = (np.cross(a - v.mean(0), b - v.mean(0)) * (c - v.mean(0))).sum(); return v, t if vol > 0 else t[:, ::-1]
def both(m): return join(m, mirror(*m))

BONES = 20
class Thing:
    def __init__(o, seed=3): o.P = []; o.rng = np.random.default_rng(seed)
    def add(o, m, col, bone=None, jit=.035, turn=None, name="", shadow=True, keep=1., flip=True, soft=1.):
        """col: "#hex", a colour or f(centres, normals) -> colours. turn: (axis 0-2, centre, how many radians a metre of the way) for wheels and rotors. bone: number or f(v) -> [[(bone, weight)]]. keep: how much the lighter versions care for it (0 = gone first)"""
        v, t = np.asarray(m[0], float), np.asarray(m[1], int); w = v - v.mean(0)
        if flip and (np.cross(w[t[:, 0]], w[t[:, 1]]) * w[t[:, 2]]).sum() < 0: t = t[:, ::-1]
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-4; t = t[ok]; n = n[ok] / ar[ok, None]; mid = ((a + b + c) / 3)[ok]
        C = np.tile(rgb(col), (len(t), 1)) if not callable(col) else np.asarray(col(mid, n)); J = np.round(o.rng.uniform(-7.49, 7.49, len(t))).astype(int); C = np.round(np.clip(C, 0, 1) * 85) * 3; o.P.append(dict(v=v, t=t, b=C.astype(int), j=J + 7, js=round(jit / 7, 4), c=np.clip(C / 255 * (1 + jit / 7 * J)[:, None], 0, 1), bone=bone, turn=turn, name=name or str(len(o.P)), shadow=shadow, keep=keep, soft=soft)); return o
    def pack(o, goals=(.5, .2, .06), far=60, ao=1.):
        n = 0; T = []; 
        for p in o.P: T.append(p["t"] + n); n += len(p["v"])
        P, I, C = np.vstack([p["v"] for p in o.P]), np.vstack(T), np.vstack([p["c"] for p in o.P]); part = sum(([(p["name"], p["name"])] * len(p["t"]) for p in o.P), []); keep = {p["name"]: p["keep"] for p in o.P}
        Q = P[I].reshape(-1, 3); a, b, c = Q[0::3], Q[1::3], Q[2::3]; N = np.cross(b - a, c - a); N = np.repeat(N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9), 3, 0); solid = np.concatenate([[p["shadow"]] * len(p["t"]) for p in o.P]); G = np.array([[-900., 0, -900], [900, 0, -900], [900, 0, 900], [-900, 0, 900]]) - V(0, .3, 0)
        tr = tree(np.vstack([P, G]), np.vstack([I[solid], [[len(P), len(P) + 2, len(P) + 1], [len(P), len(P) + 3, len(P) + 2]]])); A = shade(Q + (np.repeat((a + b + c) / 3, 3, 0) - Q) * .06, N, tr, 96, far); m = np.repeat(A.reshape(-1, 3).mean(1), 3); size = np.repeat(np.linalg.norm(np.cross(b - a, c - a), axis=1), 3); k = np.clip(np.sqrt(size) / 60, .2, .8); A = 1 - (1 - (A * k + m * (1 - k))) * ao * np.repeat(np.concatenate([[p['soft']] * len(p['t']) for p in o.P]), 3)    # small facets one tone, large walls a soft fall-off
        old = lod.care; lod.care = lambda id, nm: keep[id]; L = lighter(P / 1., I, C, part, goals); lod.care = old
        # what is tiny and hangs loose goes away with distance
        S = np.abs(P).max() / 32000; skin = any(p["bone"] is not None for p in o.P); H = dict(v=n, t=len(I), s=round(float(S), 7), lod=[len(q[0]) for q in L]); S = H["s"]; assert n < 65536
        # the numbers in rows of the same kind, each as the step from the one before, so that the server's gzip finds little to send
        two = lambda d: (lambda z: (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes())(((d << 1) ^ (d >> 31)) & 65535)
        q = np.round(P / S).astype(np.int64); d = q.copy(); d[1:] -= q[:-1]; d = ((d + 32768) & 65535) - 32768; raw = b"".join(two(d[:, k]) for k in range(3)); i = I.astype(np.int64).ravel(); d = i.copy(); d[1:] -= i[:-1]; raw += two(d)
        B = np.vstack([p["b"] for p in o.P]); pal, ix = np.unique(B, axis=0, return_inverse=True); assert len(pal) < 256, len(pal); H["pal"] = pal.ravel().tolist(); H["jit"] = [x for p in o.P for x in (len(p["t"]), p["js"])]; raw += ix.astype(np.uint8).tobytes() + np.concatenate([p["j"] for p in o.P]).astype(np.uint8).tobytes() + np.round(np.clip(A, 0, 1).reshape(-1, 3).T.ravel() * 40).astype(np.uint8).tobytes()
        run = []; 
        for a, b in zip(H["jit"][::2], H["jit"][1::2]):
            if run and run[-1] == b: run[-2] += a
            else: run += [a, b]
        H["jit"] = run
        for q, t in L: q = q.astype(np.int64); d = q.copy(); d[1:] -= q[:-1]; raw += two(d) + two((t.astype(np.int64).reshape(-1, 3) - I[q]).T.ravel())
        if skin:
            J, W = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.uint8); i = 0
            for p in o.P:
                for w in ([[(p["bone"], 1)]] * len(p["v"]) if not callable(p["bone"]) else p["bone"](p["v"])):
                    w = sorted(w, key=lambda q: -q[1])[:4]; s = sum(q[1] for q in w); r = [round(q[1] / s * 255) for q in w]; r[0] += 255 - sum(r)
                    for j, q in enumerate(w): J[i, j], W[i, j] = q[0], r[j]
                    i += 1
            H["skin"] = 1; raw += J.tobytes() + W.tobytes()
        turn = []; i = 0
        for p in o.P:
            if p["turn"]:
                ax, c, r = p["turn"]; e = [ax, *[round(float(x) / 100, 4) for x in c], round(float(r), 4)]
                if turn and turn[-1][1] == i and turn[-1][2:] == e: turn[-1][1] = i + len(p["v"])
                else: turn.append([i, i + len(p["v"]), *e])
            i += len(p["v"])
        if turn: H["turn"] = turn
        return H, raw
def ship(things, out):
    """{name: Thing} -> one file. A byte is one letter: small ones, which are most, stay plain letters"""
    import gzip, hashlib; at, raw = {}, b""
    for k, (H, b) in things.items(): H["at"] = len(raw); H["n"] = len(b); raw += b; at[k] = H
    text = "".join(map(chr, np.where(np.frombuffer(raw, np.uint8).astype(int) + 35 == 92, 291, np.frombuffer(raw, np.uint8).astype(int) + 35).tolist()))
    s = "/* written by things/build/all.py. Do not edit */\nexport const AT = " + json.dumps(at, separators=(",", ":")) + ";\nexport const DATA = \"" + text + "\";\n"; e = s.encode(); open(out, "wb").write(e); h = hashlib.md5(e).hexdigest()[:8]; print("file", len(e), "sent", len(gzip.compress(e)), h); return h

# ---- vehicles and houses ----
def shell(S, thin=False):
    """sections [(z, [(x, y) ... from the bottom outwards up to the roof])], mirrored: a car body"""
    S = [(z, [(*p, z)[:3] for p in h]) for z, h in S]; R = [np.array(h + [(-x, y, q) for x, y, q in h[::-1] if x > 0]) for z, h in S]; n = len(R[0]); v = np.vstack(R); t = []; m = len(R)
    for i in range(m - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; t += [(a, b, c), (a, c, d)] if j < n / 2 else [(a, b, d), (b, c, d)]
    for k in (0, (m - 1) * n):
        o = V(*R[k // n]).mean(0) if 0 else R[k // n].mean(0); c = len(v); v = np.vstack([v, o[None]]); t += [(k + j, k + (j + 1) % n, c)[::(1 if k else -1)] for j in range(n)]
    return v, np.array(t)
def plate(P, shrink=0., out=1., deep=1., bev=0):
    """a slab on top of a flat outline of corners (any order round it): windows, doors, signs. shrink in cm"""
    P = np.array(P, float); c = P.mean(0); n = np.zeros(3)
    for i in range(len(P)): n += np.cross(P[i] - c, P[(i + 1) % len(P)] - c)
    n = unit(n); Q = []
    for i in range(len(P)):
        a, b = unit(P[i - 1] - P[i]), unit(P[(i + 1) % len(P)] - P[i]); s = max(.25, np.linalg.norm(np.cross(a, b))); Q.append(P[i] + (a + b) * shrink / s)
    Q = np.array(Q); R = [Q - n * deep, Q + n * out]
    if bev: R = [Q - n * deep, Q + n * (out - bev), Q + (c - Q) / np.linalg.norm(c - Q, axis=1)[:, None] * bev * 1.4 + n * out]
    return rings(R)
def pane(D, P, shrink=4., out=.7, frame=None, name="glass", up=1.):
    """a window: dark glass, lighter where it mirrors the sky. frame: colour of the frame around it"""
    P = np.array(P, float); q = P - P.mean(0); k = np.linalg.svd(q)[2][2]; P = P - (q @ k)[:, None] * k; hi, lo = P[:, 1].max(), P[:, 1].min()
    n = sum(np.cross(P[i] - P.mean(0), P[(i + 1) % len(P)] - P.mean(0)) for i in range(len(P))); n = unit(n); n = -n if n[0] * P[:, 0].mean() + n[2] * P[:, 2].mean() < 0 else n; A, B = inset(P, max(0, shrink - 3.2)), inset(P, shrink); out = out + (1.4 if frame else 0)
    if frame: m = len(P); v = np.vstack([A - n * 1.5, A + n * (out + .7), B + n * (out + .7), B + n * (out - .4)]); t = sum(([(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m), (i * m + j, (i + 1) * m + (j + 1) % m, (i + 1) * m + j)] for i in range(3) for j in range(m)), []); D.add((v, facing(v, t, n, m)), frame, name=name + "f", keep=.8, flip=False)
    c = len(B); v = np.vstack([B + n * out, B.mean(0) + n * out]); t = np.array([(j, (j + 1) % c, c) for j in range(c)]) if c > 5 else np.array([(0, j, j + 1) for j in range(1, c - 1)]); e = np.cross(v[t[0, 1]] - v[t[0, 0]], v[t[0, 2]] - v[t[0, 0]]) @ n; t = t if e > 0 else t[:, ::-1]
    D.add((v, t), lambda c, n: np.array([mix(rgb(GLASS), rgb(SKY), .6 * up * np.clip((y - lo) / (hi - lo + 1e-6) - .3, 0, 1)) for y in c[:, 1]]), name=name, jit=.07, keep=1.2, flip=False)
def inset(P, k):
    """a flat outline, its corners moved inwards"""
    Q = []
    for i in range(len(P)): a, b = unit(P[i - 1] - P[i]), unit(P[(i + 1) % len(P)] - P[i]); s = max(.25, np.linalg.norm(np.cross(a, b))); Q.append(P[i] + (a + b) * k / s if np.dot(a, b) > -.98 else P[i] + unit(P.mean(0) - P[i]) * k)
    return np.array(Q)
def facing(v, t, n, m):
    """a frame: its broad face (the second band) must look along n"""
    t = np.array(t); a, b, c = v[t[2 * m]]; return t if np.cross(b - a, c - a) @ n > 0 else t[:, ::-1]
def wheel(D, x, y, z, r, w, hub=CREAM, rim=.62, n=12, spokes=5, name="", turn=True, both=False):
    """a chunky tyre and a hub with dark fields, so that one sees it turn. x: the middle of the tyre; both: seen from both sides"""
    T = (0, (x, y, z), 100. / r) if turn else None; h = w / 2; o = 1 if x >= 0 else -1; q = dict(turn=T, name="wheel" + name); D.add(lathe([(r * rim * .96, -h * .72 * o), (r * .92, -h * o), (r, -h * .5 * o), (r, h * .5 * o), (r * .9, h * o), (r * rim * .96, h * .72 * o)], n, (x, y, z), "x"), COAL, jit=.06, keep=1., **q)
    def paint(c, nn):
        d = c - V(x, y, z); l = np.hypot(d[:, 1], d[:, 2]) / (r * rim); a = np.floor(np.arctan2(d[:, 2], d[:, 1]) / (np.pi / spokes) + .5 / 1 * 0).astype(int) % 2; return np.where(((l > .3) & (l < .78) & (a == 0))[:, None], rgb(IRON), rgb(hub))
    for s in ((1, -1) if both else (o,)): m = lathe([(r * rim, h * .5 * s), (r * rim, h * .88 * s), (r * rim * .8, h * .96 * s), (r * rim * .74, h * .82 * s), (r * rim * .3, h * .84 * s), (r * rim * .22, h * 1.08 * s)], spokes * 2, (x, y, z), "x", off=0); D.add(m, paint, jit=.03, keep=.5, turn=T, name="hub%s%d" % (name, s))
def guard(x, y, z, r, w, a0, a1, n=6, thick=1.6):
    """a mudguard: a band round a wheel from angle a0 to a1 (0 = front, 90 = top)"""
    return sheet([[V(x + q * w / 2 * (1 if abs(q) < 1 else 1), y + np.sin(a) * (r - (2.2 if abs(q) == 1 else 0)), z + np.cos(a) * (r - (2.2 if abs(q) == 1 else 0))) for q in (-1, -.6, .6, 1)] for a in np.radians(np.linspace(a0, a1, n))], thick)
def lamp(D, x, y, z, r=7, name="", col="#f6ecc9", rim=STEEL, ry=0, n=7):
    for s in (1, -1): D.add(lathe([(r * 1.18, -3), (r * 1.18, .8), (r, 1.4)], n, (s * x, y, z), "z"), rim, name="lr%s%d" % (name, s), keep=.6); D.add(lathe([(r, 1.0), (r * .7, 2.6), (.01, 3.2)], n, (s * x, y, z), "z"), col, name="l%s%d" % (name, s), keep=1.2, shadow=False)
def windscreen(D, S, i, shrink=5., out=3., frame=CREAM, name="screen", j=5):
    """leans the front of a body between sections i and i + 1 into one plane from corner j upwards and glazes it. Call before shell()"""
    (z0, a), (z1, b) = S[i], S[i + 1]; g = (z1 - z0) / (b[j][1] - a[j][1]); lean = lambda h: [(x, y, *(r or ())) if q < j else (x, y, z0 + (y - a[j][1]) * g) for q, (x, y, *r) in enumerate(h)]
    S[i], S[i + 1] = (z0, lean(a)), (z1, lean(b)); up, lo = [V(*p) for p in S[i][1][j:]], [V(*p) for p in S[i + 1][1][j:]]; m = V(-1, 1, 1)
    pane(D, up + [p * m for p in up[::-1] if p[0] > 0] + [p * m for p in lo if p[0] > 0] + lo[::-1], shrink, out, frame, name)
def onto(m, s, pts, out=0.):
    """places [(z, y)] put on the side s of a body, so that windows and doors follow it"""
    import trimesh; q = trimesh.Trimesh(*m, process=False); P = []
    for z, y in pts:
        t = q.vertices[q.faces]; a, b, c = t[:, 0], t[:, 1], t[:, 2]; d = (b[:, 1] - a[:, 1]) * (c[:, 2] - a[:, 2]) - (c[:, 1] - a[:, 1]) * (b[:, 2] - a[:, 2]); d = np.where(np.abs(d) < 1e-9, 1e-9, d); u = ((y - a[:, 1]) * (c[:, 2] - a[:, 2]) - (c[:, 1] - a[:, 1]) * (z - a[:, 2])) / d; w = ((b[:, 1] - a[:, 1]) * (z - a[:, 2]) - (y - a[:, 1]) * (b[:, 2] - a[:, 2])) / d; ok = (u > -1e-6) & (w > -1e-6) & (u + w < 1 + 1e-6); x = (a[:, 0] + u * (b[:, 0] - a[:, 0]) + w * (c[:, 0] - a[:, 0]))[ok]; P.append(V((x * s).max() * s + out * s, y, z))
    return P
def slats(D, a, b, y0, y1, n, thick, col, x=None, z=None, jit=.09, gap=.8, r=.7, name="p", keep=1.):
    """boards one above the other: along z at x, or along x at z"""
    h = (y1 - y0) / n
    for i in range(n): c = y0 + h * (i + .5); D.add(block(((a + b) / 2, c, z) if x is None else (x, c, (a + b) / 2), (b - a, h - gap, thick) if x is None else (thick, h - gap, b - a), 0), col, jit=jit, name="%s%d" % (name, i), keep=keep)
def hoop(R, w, h, n, at=(0, 0, 0)):
    """a ring round the x axle: w wide, h thick, R its outer radius"""
    A = np.arange(n) / n * 2 * np.pi; L = [(R, -w / 2), (R, w / 2), (R - h, w / 2), (R - h, -w / 2)]; v = np.array([(x, np.cos(a) * r, np.sin(a) * r) for a in A for r, x in L]) + V(*at); t = []
    for i in range(n):
        for j in range(4): a, b, c, d = i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) % n * 4 + (j + 1) % 4, (i + 1) % n * 4 + j; t += [(a, b, c), (a, c, d)]
    return v, np.array(t)

# ---- houses ----
R_ = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
FONT = dict(T=(3, [R_(0, 4, 3, 5), R_(1, 0, 2, 4)]), A=(3.2, [[(0, 0), (1.05, 0), (2.05, 5), (1.15, 5)], [(2.15, 0), (3.2, 0), (2.05, 5), (1.15, 5)], R_(.8, 1.2, 2.4, 2.1)]), S=(3, [R_(0, 4, 3, 5), R_(0, 3, 1, 4), R_(0, 2, 3, 3), R_(2, 1, 3, 2), R_(0, 0, 3, 1)]), C=(3, [R_(0, 0, 1, 5), R_(1, 4, 3, 5), R_(1, 0, 3, 1)]), M=(4, [R_(0, 0, 1, 5), R_(3, 0, 4, 5), [(1, 5), (1, 3.4), (2.4, 1.6), (2.4, 3.2)], [(3, 5), (1.6, 3.2), (1.6, 1.6), (3, 3.4)]]), E=(2.8, [R_(0, 0, 1, 5), R_(1, 4, 2.8, 5), R_(1, 2, 2.5, 3), R_(1, 0, 2.8, 1)]), R=(3.1, [R_(0, 0, 1, 5), R_(1, 4, 3, 5), R_(2, 3, 3, 4), R_(1, 2, 3, 3), [(1.3, 2), (2.1, 0), (3.1, 0), (2.3, 2)]]), I=(1, [R_(0, 0, 1, 5)]), U=(3, [R_(0, 0, 1, 5), R_(2, 0, 3, 5), R_(1, 0, 2, 1)]), P=(3, [R_(0, 0, 1, 5), R_(1, 4, 3, 5), R_(2, 3, 3, 4), R_(1, 2, 3, 3)]), Z=(3, [R_(0, 4, 3, 5), R_(0, 0, 3, 1), [(0, 1), (1.1, 1), (3, 4), (1.9, 4)]]))
def text(D, s, c, h, col, name="text"):
    """painted letters on a board that looks along z; c: the middle"""
    k = h / 5; w = sum(FONT[q][0] + .9 for q in s) - .9; x = -w / 2; v = []; t = []
    for q in s:
        for p in FONT[q][1]:
            a = sum(p[i][0] * p[(i + 1) % 4][1] - p[(i + 1) % 4][0] * p[i][1] for i in range(4)); p = p if a > 0 else p[::-1]; n = len(v); v += [(c[0] + (x + u) * k, c[1] + (y - 2.5) * k, c[2]) for u, y in p]; t += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
        x += FONT[q][0] + .9
    D.add((np.array(v, float), np.array(t)), col, jit=0, name=name, flip=False, shadow=False, keep=2.5)
def tiles(D, x0, x1, eave, ridge, n, m, col=TILE, col2=TILE2, name="roof", hump=5.5):
    """one side of a tiled roof: n rows of clay tiles from the eave (z, y) up to the ridge (z, y), each in m steps"""
    e, r = V(0, eave[1], eave[0]), V(0, ridge[1], ridge[0]); u = r - e; N = unit(np.cross(u, (1, 0, 0))); N = N if N[1] > 0 else -N; s = 1 if N[2] > 0 else -1; g = np.random.default_rng(len(name) + n); w = (x1 - x0) / n
    for j in range(m):
        v, t, C = [], [], []
        for i in range(n):
            k = len(v); X = [x0 + i * w, x0 + (i + .5) * w, x0 + (i + 1) * w]; A, B = e + u * (j / m) - u * .02, e + u * ((j + 1) / m)
            v += [A + N * (3 + (hump if q == 1 else 0)) + V(X[q], 0, 0) for q in range(3)] + [B + N * (.4 + (hump * .9 if q == 1 else 0)) + V(X[q], 0, 0) for q in range(3)] + [A + V(X[1], 0, 0) - N * 2]
            f = [(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4), (0, 6, 1), (1, 6, 2)]; t += [tuple(k + q for q in (f_ if s > 0 else f_[::-1])) for f_ in f]; C += [mix(col, col2, g.random() * .9)] * 6
        D.add((np.array(v), np.array(t)), lambda c, nn, C=np.array(C): C, jit=.04, name="%s%d" % (name, j), flip=False, keep=1.2)
def gable(D, x0, x1, z0, z1, y, up, over=(18, 22), n=11, m=3, wall=PLASTER, name="g"):
    """a roof with the ridge along x: the two walls under it, slabs, tiles and the ridge stones"""
    zm = (z0 + z1) / 2; ox, oz = over; k = up / (z1 - zm); D.add(poly([(z0, y - 1), (z1, y - 1), (zm, y + up)], x0, x1), wall, jit=0, soft=.22, name=name + "wall", keep=1.5)
    for s in (1, -1):
        e = (zm + s * (z1 - zm + oz), y - k * oz); r = (zm, y + up); D.add(poly([(e[0], e[1] + 1), (e[0], e[1] + 8), (r[0], r[1] + 8), (r[0], r[1] + 1)], x0 - ox, x1 + ox), WOOD2, name=name + "slab%d" % s, keep=1.5); tiles(D, x0 - ox - 2, x1 + ox + 2, (e[0] + s * 4, e[1] + 8 - k * 4), (r[0], r[1] + 8), n, m, name=name + "t%d" % s)
    q = 5
    for i in range(q): a, b = x0 - ox - 3 + (x1 - x0 + 2 * ox + 6) * i / q, x0 - ox - 3 + (x1 - x0 + 2 * ox + 6) * (i + 1) / q; D.add(rod((a, y + up + 9, zm), (b + 3, y + up + 9, zm), 10, 8, 6, off=0), mix(TILE, TILE2, i % 2 * .6), name=name + "ridge%d" % i, keep=1)
def facade(D, x0, x1, y0, y1, z, depth, holes, col, name="front"):
    """a wall with openings [(x0, x1, y0, y1)] from left to right, in front of z"""
    at = x0; B = lambda a, b, c, d, k: D.add(block(((a + b) / 2, (c + d) / 2, z + depth / 2), (b - a, d - c, depth), 0), col, jit=0, soft=.22, name=name + k, keep=2) if b - a > .1 and d - c > .1 else None
    for i, (a, b, c, d) in enumerate(holes): B(at, a, y0, y1, "p%d" % i); B(a, b, y0, c, "u%d" % i); B(a, b, d, y1, "o%d" % i); at = b
    B(at, x1, y0, y1, "e")
def frame(D, a, b, c, d, z, col, w=6, t=6, sill=None, name="fr"):
    """a frame round an opening, sticking out by t"""
    for i, q in enumerate(((a - w, a, c, d), (b, b + w, c, d), (a - w, b + w, d, d + w))): D.add(block(((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, z + t / 2 - 1), (q[1] - q[0], q[3] - q[2], t + 2), 0), col, name="%s%d" % (name, i), keep=.8)
    if sill: D.add(block(((a + b) / 2, c - w / 2, z + t), (b - a + 3 * w, w, t * 2 + 4), 0), sill, name=name + "s", keep=.8)
def window(D, a, b, c, d, z, col, glass=True, name="w", bars=1):
    """panes set back in an opening, with a cross of wood"""
    if glass: v = [V(a, c, z), V(b, c, z), V(b, d, z), V(a, d, z)]; pane(D, v, 0, 0, None, name + "g", .9)
    for i in range(1, bars + 1): x = a + (b - a) * i / (bars + 1); D.add(block((x, (c + d) / 2, z + 1.4), (4, d - c, 3), 0), col, name=name + "v%d" % i, keep=.5)
    D.add(block(((a + b) / 2, c + (d - c) * .62, z + 1.4), (b - a, 4, 3), 0), col, name=name + "h", keep=.5)
def shutter(D, x, c, d, w, z, col, name, open_=.25, side=1):
    """x: the hinge; side: to which side it hangs when open"""
    m = block((side * w / 2, (c + d) / 2, 2), (w, d - c, 4), 0); D.add(turned(m, ry=-side * open_, at=(x, 0, z)), col, name=name, keep=.9)
    for i, q in enumerate((.25, .75)): D.add(turned(block((side * w / 2, c + (d - c) * q, 5), (w - 6, (d - c) * .36, 2.4), 0), ry=-side * open_, at=(x, 0, z)), mix(col, COAL, .16), name=name + "p%d" % i, keep=.3)
def awning(D, x0, x1, y, z, out, drop, n, a, b, name="aw", edge=14):
    """striped cloth on a bar, with a hanging edge cut in tongues"""
    w = (x1 - x0) / n
    for i in range(n):
        l, r = x0 + i * w, x0 + (i + 1) * w; m = (l + r) / 2; c = a if i % 2 == 0 else b; D.add(sheet([[V(q, y, z) for q in (l, r)], [V(q, y - drop * .62 - 2, z + out * .55) for q in (l, r)], [V(q, y - drop, z + out) for q in (l, r)]], 1.6), c, name=name + "%d" % i, keep=1.3)
        v = np.array([V(l, y - drop + .4, z + out), V(r, y - drop + .4, z + out), V(r, y - drop - edge * .55, z + out + 1), V(m, y - drop - edge, z + out + 1), V(l, y - drop - edge * .55, z + out + 1)]); t = [(0, 3, 1), (1, 3, 2), (0, 4, 3)]; D.add((np.vstack([v, v - V(0, 0, 1)]), np.array(t + [tuple(5 + q for q in f[::-1]) for f in t])), c, name=name + "e%d" % i, flip=False, keep=.8)
def bottles(D, xs, y, z, name="b", h=30, seed=1):
    g = np.random.default_rng(seed); K = ["#4d5a22", "#3d4a1c", "#66752c", "#59662a"]
    for i, x in enumerate(xs): c = K[g.integers(4)]; q = h * (1 + .06 * g.uniform(-1, 1)); D.add(lathe([(3.9, 0), (3.9, q * .6), (1.5, q * .76), (1.7, q)], 6, (x + g.uniform(-.8, .8), y, z + g.uniform(-1.5, 1.5))), lambda p, n, c=c, y=y, q=q: np.where((p[:, 1] > y + q * .84)[:, None], rgb(OCHRE), np.where(((p[:, 1] > y + q * .1) & (p[:, 1] < y + q * .5) & (n[:, 2] > .3))[:, None], rgb(CREAM), rgb(c))), name="%s%d" % (name, i), keep=.5)
def olive_sign(D, c, r, col=OLIVE, leaf=MOSS, name="ol"):
    D.add(turned(blob((0, 0, 0), (r * .72, r, r * .28), 1, wob=0), rz=-.3, at=c), col, name=name, keep=1.2); D.add(turned(blob((0, 0, 0), (r * .8, r * .26, r * .12), 0, wob=0), rz=.5, at=V(*c) + V(r * .7, r * .95, 0)), leaf, name=name + "l", keep=.6)
