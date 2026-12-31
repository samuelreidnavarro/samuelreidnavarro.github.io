"""Things in the style of the people of ../../characters: few, well placed facets, one flat colour each, soft contact shade. Centimetres; x = its left, y = up, z = front.
A Thing collects pieces; pack() gives every corner its shade, makes three lighter versions and returns the bytes that ../../things.js reads."""
import sys, os, struct, json; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "characters", "build"))
import numpy as np
from kit import V, unit, ell, cone, box as dbox, ellax, smin, smax, carve, even, mirror, join, tree, rings, lock, plank
from finish import shade
from lod import lighter
import lod
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.
mix = lambda a, b, k: rgb(a) * (1 - k) + rgb(b) * k if isinstance(a, str) else a + (b - a) * k
# ---- the palette: the clothes, leather, wool and wood of the people, and what goes with them ----
CREAM, BONE, SAND = "#e6dfce", "#dacdb2", "#b9a583"; ORANGE, RED, WINE = "#c9643a", "#a8432f", "#7a3a34"; OCHRE, OLIVE, MOSS = "#c79b52", "#6d7b4c", "#54593f"; BLUE, SLATE, NAVY = "#476a8c", "#647f94", "#3f5468"
LEATHER, BARK, COAL, IRON, STEEL = "#85603f", "#60462f", "#2f2b28", "#47443f", "#9a9a94"; WOOD, WOOD2, WOOD3 = "#a47a4c", "#8a633c", "#bd9561"; STONE, STONE2, STONE3 = "#b7ab93", "#a3967e", "#c9bfa8"; TILE, TILE2 = "#b5613c", "#9c4d31"; GLASS, SKY, PLASTER = "#33424a", "#8fa9b0", "#ece2cc"; OIL, BLACK, WHITE = "#c9a53a", "#231f1d", "#f3eddd"

# ---- solids: all give (v, t) ----
def turned(m, rx=0, ry=0, rz=0, at=(0, 0, 0)):
    v, t = m; c, s = np.cos, np.sin; X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]]); return v @ (Y @ X @ Z).T + V(*at), t
def block(c, s, r=1.2, top=1., rx=0, ry=0, rz=0, shift=(0, 0)):
    """a box with cut edges (they catch the light). s: whole sizes; top: how much smaller it is at the top"""
    h = V(*s) / 2; r = min(r, h.min() * .9); P = []; r_ = lambda y: 1 if y < 0 else top
    if r <= 0: Y = [(-h[1], 0), (h[1], 0)]
    else: Y = [(-h[1], r), (-h[1] + r, 0), (h[1] - r, 0), (h[1], r)]
    R = []
    for y, i in Y:
        k = 1 + (top - 1) * (y / h[1] + 1) / 2; a, b = h[0] * k - i, h[2] * k - i; e = r * .7 if r > 0 else 0; dx, dz = shift[0] * (y / h[1] + 1) / 2, shift[1] * (y / h[1] + 1) / 2
        q = [(a, b)] if r <= 0 else [(a, b - e), (a - e, b)]; L = q + [(-x, z) for x, z in q[::-1]] + [(-x, -z) for x, z in q] + [(x, -z) for x, z in q[::-1]]; R.append(np.array([(x + dx, y, z + dz) for x, z in L]))
    return turned(rings(R), rx, ry, rz, c)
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
    def add(o, m, col, bone=None, jit=.035, turn=None, name="", shadow=True, keep=1.):
        """col: "#hex" or f(centres, normals) -> colours. turn: (axis 0-2, centre, how many radians a metre of the way) for wheels and rotors. bone: number or f(v) -> [[(bone, weight)]]. keep: how much the lighter versions care for it (0 = gone first)"""
        v, t = np.asarray(m[0], float), np.asarray(m[1], int); w = v - v.mean(0)
        if (np.cross(w[t[:, 0]], w[t[:, 1]]) * w[t[:, 2]]).sum() < 0: t = t[:, ::-1]
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-4; t = t[ok]; n = n[ok] / ar[ok, None]; mid = ((a + b + c) / 3)[ok]
        C = np.tile(rgb(col), (len(t), 1)) if isinstance(col, str) else np.asarray(col(mid, n)); C = C * (1 + jit * o.rng.uniform(-1, 1, len(t)))[:, None]; o.P.append(dict(v=v, t=t, c=np.clip(C, 0, 1), bone=bone, turn=turn, name=name or str(len(o.P)), shadow=shadow, keep=keep)); return o
    def pack(o, goals=(.5, .2, .06), far=60, ao=1.):
        n = 0; T = []; 
        for p in o.P: T.append(p["t"] + n); n += len(p["v"])
        P, I, C = np.vstack([p["v"] for p in o.P]), np.vstack(T), np.vstack([p["c"] for p in o.P]); part = sum(([(p["name"], p["name"])] * len(p["t"]) for p in o.P), []); keep = {p["name"]: p["keep"] for p in o.P}
        Q = P[I].reshape(-1, 3); a, b, c = Q[0::3], Q[1::3], Q[2::3]; N = np.cross(b - a, c - a); N = np.repeat(N / (np.linalg.norm(N, axis=1)[:, None] + 1e-9), 3, 0); solid = np.concatenate([[p["shadow"]] * len(p["t"]) for p in o.P]); G = np.array([[-900., 0, -900], [900, 0, -900], [900, 0, 900], [-900, 0, 900]]) - V(0, .3, 0)
        tr = tree(np.vstack([P, G]), np.vstack([I[solid], [[len(P), len(P) + 2, len(P) + 1], [len(P), len(P) + 3, len(P) + 2]]])); A = shade(Q + (np.repeat((a + b + c) / 3, 3, 0) - Q) * .06, N, tr, 96, far); m = np.repeat(A.reshape(-1, 3).mean(1), 3); size = np.repeat(np.linalg.norm(np.cross(b - a, c - a), axis=1), 3); k = np.clip(np.sqrt(size) / 60, .2, .8); A = 1 - (1 - (A * k + m * (1 - k))) * ao    # small facets one tone, large walls a soft fall-off
        old = lod.care; lod.care = lambda id, nm: keep[id]; L = lighter(P / 1., I, C, part, goals); lod.care = old
        # what is tiny and hangs loose goes away with distance
        S = np.abs(P).max() / 32000; skin = any(p["bone"] is not None for p in o.P); turn = [p["turn"] for p in o.P if p["turn"]]; H = dict(v=n, t=len(I), s=round(float(S), 7), lod=[len(q[0]) for q in L]); S = H["s"]; raw = np.round(P / S).astype("<i2").tobytes() + I.astype("<u2").tobytes(); assert n < 65536
        raw += np.round(C * 255).astype(np.uint8).tobytes() + np.round(np.clip(A, 0, 1) * 255).astype(np.uint8).tobytes(); raw += b"\0" * (-len(raw) % 4)
        for q, t in L: raw += q.astype("<u2").tobytes() + t.astype("<u2").tobytes()
        if skin:
            J, W = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.uint8); i = 0
            for p in o.P:
                for w in ([[(p["bone"], 1)]] * len(p["v"]) if not callable(p["bone"]) else p["bone"](p["v"])):
                    w = sorted(w, key=lambda q: -q[1])[:4]; s = sum(q[1] for q in w); r = [round(q[1] / s * 255) for q in w]; r[0] += 255 - sum(r)
                    for j, q in enumerate(w): J[i, j], W[i, j] = q[0], r[j]
                    i += 1
            H["skin"] = 1; raw += J.tobytes() + W.tobytes()
        if turn:
            H["turn"] = []; i = 0
            for p in o.P:
                if p["turn"]: ax, c, r = p["turn"]; H["turn"].append([i, i + len(p["v"]), ax, *[round(float(x) / 100, 4) for x in c], round(float(r), 4)])
                i += len(p["v"])
        return H, raw + b"\0" * (-len(raw) % 4)
def ship(things, out):
    """{name: Thing} -> one file"""
    import base64, gzip, hashlib; at, raw = {}, b""
    for k, (H, b) in things.items(): H["at"] = len(raw); raw += b; at[k] = H
    s = "/* written by things/build/all.py. Do not edit */\nexport const AT = " + json.dumps(at, separators=(",", ":")) + ";\nexport const DATA = \"" + base64.b64encode(raw).decode() + "\";\n"; open(out, "w").write(s); print("file", len(s), "sent", len(gzip.compress(s.encode())), hashlib.md5(s.encode()).hexdigest()[:8]); return hashlib.md5(s.encode()).hexdigest()[:8]
