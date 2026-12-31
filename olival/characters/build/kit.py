"""Tools for building Olival's characters with nothing but code (numpy). Centimetres, x = the character's left, y = up, z = front."""
import numpy as np, trimesh
from numba import njit
import heapq
from skimage.measure import marching_cubes
V = lambda *a: np.array(a, float)
unit = lambda a: np.asarray(a, float) / np.linalg.norm(a)

# ---- distance formulas: negative inside. P is an (n,3) array ----
def ell(P, c, r):
    q = P - V(*c); r = V(*r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cone(P, a, b, ra, rb):
    a, b = V(*a), V(*b); d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def box(P, c, h, r=0, ax=None):
    q = P - V(*c)
    if ax is not None: q = q @ np.array(ax, float).T
    q = np.abs(q) - V(*h) + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def ellax(P, c, r, ax): return ell((P - V(*c)) @ np.array(ax, float).T, (0, 0, 0), r)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def stack(P, rows, n=2.4):
    """rows: (y, half width, back z, front z), a body made of rounded slices"""
    R = np.array(sorted(rows), float); y = P[:, 1]; w, b, f = (np.interp(y, R[:, 0], R[:, i]) for i in (1, 2, 3))
    c, d = (b + f) / 2, (f - b) / 2; e = ((np.abs(P[:, 0]) / w) ** n + (np.abs(P[:, 2] - c) / d) ** n) ** (1 / n)
    return np.maximum((e - 1) * np.minimum(w, d), np.maximum(R[0, 0] - y, y - R[-1, 0]))

# ---- from formula to facets ----
def carve(f, lo, hi, step):
    ax = [np.arange(a, b + step, step) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing="ij"), -1); s = g.shape[:3]
    v, t, _, _ = marching_cubes(f(g.reshape(-1, 3)).reshape(s), 0, spacing=(step,) * 3); v = v + V(*lo)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    if (np.cross(a, b) * c).sum() < 0: t = t[:, ::-1]
    return v, t
@njit(cache=True)
def _err(Q, p):
    x, y, z = p; return Q[0]*x*x + 2*Q[1]*x*y + 2*Q[2]*x*z + 2*Q[3]*x + Q[4]*y*y + 2*Q[5]*y*z + 2*Q[6]*y + Q[7]*z*z + 2*Q[8]*z + Q[9]
@njit(cache=True)
def _best(Q, a, b, ca, cb):
    """the point that keeps the surface best when a and b become one; points on the middle plane stay on it"""
    m = (a + b) / 2; e = 1e-3 * (Q[0] + Q[4] + Q[7]) + 1e-12
    M = np.array([[Q[0] + e, Q[1], Q[2]], [Q[1], Q[4] + e, Q[5]], [Q[2], Q[5], Q[7] + e]]); r = np.array([e * m[0] - Q[3], e * m[1] - Q[6], e * m[2] - Q[8]])
    if ca or cb: M[0, 0] = 1.; M[0, 1] = 0.; M[0, 2] = 0.; r[0] = 0.; M[1, 0] = 0.; M[2, 0] = 0.
    p = np.linalg.solve(M, r)
    if ((p - m) ** 2).sum() > 2 * ((a - b) ** 2).sum(): p = m
    if ca or cb: p[0] = 0.
    return p
@njit(cache=True)
def _cut(P, T, W, mid, goal):
    n, m = len(P), len(T); Q = np.zeros((n, 10)); head = np.full(n, -1); tail = np.full(n, -1); nxt = np.full(m * 3, -1); alive = np.ones(m, np.bool_); stamp = np.zeros(n, np.int64); left = m
    for t in range(m):
        a, b, c = P[T[t, 0]], P[T[t, 1]], P[T[t, 2]]; k = np.cross(b - a, c - a); ar = np.sqrt((k * k).sum()) + 1e-12; k = k / ar; d = -(k * a).sum(); x, y, z = k
        q = np.array([x*x, x*y, x*z, x*d, y*y, y*z, y*d, z*z, z*d, d*d]) * ar
        for j in range(3):
            v = T[t, j]; Q[v] += q; i = t * 3 + j
            if head[v] < 0: head[v] = i
            else: nxt[tail[v]] = i
            tail[v] = i
    H = [(0., 0, 0, 0, 0)]; H.pop(); late = [(0., 0, 0, 0, 0)]; late.pop(); level = 0
    for t in range(m):
        for j in range(3):
            a, b = T[t, j], T[t, (j + 1) % 3]
            if a < b or (mid[a] and mid[b]):
                q = Q[a] + Q[b]; p = _best(q, P[a], P[b], mid[a], mid[b]); w = max(W[a], W[b]); H.append(((_err(q, p) + 2e-3 * ((P[a] - P[b]) ** 2).sum() ** 1.5) * w, a, b, 0, 0))
    heapq.heapify(H)
    while left > goal:
        if len(H) == 0:                                                         # what was refused gets another, less strict chance
            if level == 3 or len(late) == 0: break
            level += 1; H = late; late = [(0., 0, 0, 0, 0)]; late.pop(); heapq.heapify(H); continue
        c, a, b, sa, sb = heapq.heappop(H)
        if stamp[a] != sa or stamp[b] != sb or a == b: continue
        q = Q[a] + Q[b]; p = _best(q, P[a], P[b], mid[a], mid[b]); bad = False; shared = 0
        for v, o in ((a, b), (b, a)):
            i = head[v]
            while i >= 0 and not bad:
                t = i // 3
                if alive[t]:
                    if T[t, 0] == o or T[t, 1] == o or T[t, 2] == o: shared += 1
                    else:
                        j = i % 3; u, r = P[T[t, (j + 1) % 3]], P[T[t, (j + 2) % 3]]; k0 = np.cross(u - P[v], r - P[v]); k1 = np.cross(u - p, r - p); l0 = np.sqrt((k0 * k0).sum()); l1 = np.sqrt((k1 * k1).sum())
                        e = max(((u - p) ** 2).sum(), max(((r - p) ** 2).sum(), ((u - r) ** 2).sum()))
                        if (k0 * k1).sum() < (.25, .1, -.1, -.3)[level] * l0 * l1 or level < 2 and l1 < .06 * e and l1 / e < .8 * l0 / max(((u - P[v]) ** 2).sum(), max(((r - P[v]) ** 2).sum(), ((u - r) ** 2).sum())): bad = True
                i = nxt[i]
        if mid[a] and mid[b] and shared == 4: bad = True                      # would pinch the middle line
        if (mid[a] != mid[b]) is False and shared == 0: bad = True
        if not bad:                                                             # both may share only the corners of the triangles that vanish
            na = set(); common = set(); i = head[a]
            while i >= 0:
                if alive[i // 3]:
                    for j in range(3): na.add(T[i // 3, j])
                i = nxt[i]
            i = head[b]
            while i >= 0:
                if alive[i // 3]:
                    for j in range(3):
                        if T[i // 3, j] in na and T[i // 3, j] != a and T[i // 3, j] != b: common.add(T[i // 3, j])
                i = nxt[i]
            if len(common) != shared // 2: bad = True
        if bad: late.append((c, a, b, sa, sb)); continue
        i = head[b]
        while i >= 0:
            t = i // 3
            if alive[t]:
                if T[t, 0] == a or T[t, 1] == a or T[t, 2] == a: alive[t] = False; left -= 1
                else: T[t, i % 3] = a
            i = nxt[i]
        nxt[tail[a]] = head[b]; tail[a] = tail[b]; P[a] = p; Q[a] = q; W[a] = max(W[a], W[b]); mid[a] = mid[a] or mid[b]; stamp[a] += 1; stamp[b] = -1
        seen = set(); seen.add(a); i = head[a]
        while i >= 0:
            t = i // 3
            if alive[t]:
                for j in range(3):
                    v = T[t, j]
                    if v not in seen:
                        seen.add(v); q = Q[a] + Q[v]; p = _best(q, P[a], P[v], mid[a], mid[v]); heapq.heappush(H, ((_err(q, p) + 2e-3 * ((P[a] - P[v]) ** 2).sum() ** 1.5) * max(W[a], W[v]), a, v, stamp[a], stamp[v]))
            i = nxt[i]
    return alive
def facets(v, t, tris, keep=None, factor=6, sym=False):
    """the same shape with `tris` triangles: the edge that matters least goes first. keep(v) 0..1 says where detail must stay. sym: v is only the left half, both halves come back"""
    P, T = v.astype(float).copy(), np.array(t, np.int64); P[np.abs(P[:, 0]) < 1e-6, 0] = 0; mid = (P[:, 0] == 0) if sym else np.zeros(len(P), bool)
    W = np.ones(len(P)) if keep is None else 1 + (3. ** factor) * np.clip(keep(P), 0, 1) ** 2
    T = T[_cut(P, T, W, mid, tris // 2 if sym else tris)]; u, i = np.unique(T, return_inverse=True); P, T, mid = P[u], i.reshape(-1, 3), mid[u]
    if not sym: return P, T
    n = len(P); k = np.arange(n) + n; k[mid] = np.arange(n)[mid]; A, B = np.vstack([P, P * V(-1, 1, 1)]), np.vstack([T, k[T][:, ::-1]]); u, i = np.unique(B, return_inverse=True); return A[u], i.reshape(-1, 3)
def mirror(v, t): return v * V(-1, 1, 1), t[:, ::-1]
def join(*ms):
    vs, ts, n = [], [], 0
    for v, t in ms: vs.append(v); ts.append(np.asarray(t) + n); n += len(v)
    return np.vstack(vs), np.vstack(ts)
class tree:
    """where rays meet a mesh"""
    def __init__(o, v, t):
        from trimesh.ray.ray_pyembree import RayMeshIntersector; o.r = RayMeshIntersector(trimesh.Trimesh(v, t, process=False))
    def far(o, O, D):
        d = np.full(len(O), np.inf); p, i, _ = o.r.intersects_location(O, D, multiple_hits=False); d[i] = np.linalg.norm(p - O[i], axis=1); return d
    def hit(o, O, D): O, D = np.array([O], float), unit(D)[None]; d = o.far(O, D)[0]; return O[0] + D[0] * d if np.isfinite(d) else None

def rings(R, closed=False, caps=True):
    """a skin over rings of equally many points"""
    n = len(R[0]); v = np.vstack(R); t = []; m = len(R)
    for i in range(m if closed else m - 1):
        for j in range(n):
            a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) % m * n + (j + 1) % n, (i + 1) % m * n + j; t += [(a, b, c), (a, c, d)]
    if caps and not closed:
        for k, s in ((0, -1), ((m - 1) * n, 1)):
            for j in range(1, n - 1): t.append((k, k + j, k + j + 1)[::s])
    t = np.array(t); a, b, c = (v[t[:, i]] - v.mean(0) for i in range(3))
    return v, (t if (np.cross(a, b) * c).sum() > 0 else t[:, ::-1])
def lock(path, width, thick, out, sides=4):
    """a tuft: tapering, with a ridge towards `out`"""
    P = np.array(path, float); R = []; out = unit(out)
    for i, p in enumerate(P):
        d = unit(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]); s = unit(np.cross(d, out)); o = np.cross(s, d); w, h = width[i], thick[i]
        R.append(np.array([p + o * h, p + s * w, p - o * h * .6, p - s * w]) if sides == 4 else np.array([p + o * h + s * w * .35, p + o * h * .7 - s * w * .45, p - s * w, p - o * h * .6, p + s * w]))
    return rings(R)
def plank(L, R, N, thick):
    """a band between two edge lines, lifted by thick along N"""
    L, R, N = (np.array(q, float) for q in (L, R, N)); return rings([np.array([l, l + n * thick, r + n * thick, r]) for l, r, n in zip(L, R, N)])
