"""Tools for building Olival's characters with nothing but code (numpy). Centimetres, x = the character's left, y = up, z = front."""
import numpy as np, trimesh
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
def even(v, t, size, fix=None, sym=False, rounds=14, seed=1, sharp=1.):
    """the same shape in even, irregular facets. size(v): how long an edge should be at each point. fix: points that must become corners (feature lines). sym: v is only the left half.
    How: scatter seeds, let every point of the fine surface belong to its nearest seed, move seeds to the middle of their cell, repeat; seeds whose cells touch are joined."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
    r = np.random.default_rng(seed); P = v.astype(float).copy(); T = np.array(t); h = len(P); P[np.abs(P[:, 0]) < 1e-6, 0] = 0; mid = P[:, 0] == 0; twin = None
    if sym:
        k = np.arange(h) + h; k[mid] = np.arange(h)[mid]; A = np.vstack([P, P * V(-1, 1, 1)]); T = np.vstack([T, k[T][:, ::-1]]); u, i = np.unique(T, return_inverse=True); T = i.reshape(-1, 3); back = np.full(2 * h, -1); back[u] = np.arange(len(u)); o = np.where(u < h, k[np.minimum(u, h - 1)], u - h); twin = back[o]; P = A[u]
    n = len(P); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; N = np.cross(b - a, c - a); ar = np.linalg.norm(N, axis=1) / 2 + 1e-12; N = N / 2 / ar[:, None]; va = np.bincount(T.ravel(), np.repeat(ar / 3, 3), n); s = np.asarray(size(P), float) * np.ones(n)
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); ln = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1) * 2 / (s[e[:, 0]] + s[e[:, 1]]) + 1e-9; G = coo_matrix((ln, (e[:, 0], e[:, 1])), (n, n)).tocsr(); G = G.maximum(G.T)
    from scipy.spatial import cKDTree
    left = P[:, 0] >= 0 if sym else np.ones(n, bool); w = va / s ** 2; m = int(w[left].sum() / .87); fx = np.zeros(0, int)
    if fix is not None and len(fix): fx = np.unique(cKDTree(P).query(np.array(fix))[1])
    pick = r.choice(n, m * 6, p=w * left / (w * left).sum()); S = list(fx); K = P[S] / 1. if len(S) else np.zeros((0, 3)); got = [(p, s[i]) for p, i in zip(K, S)]
    X = np.array([p for p, _ in got] + [(1e9,) * 3]); 
    for q in pick:                                                                  # not too near to another one
        if len(S) >= m + 0 * len(fx): break
        if (np.linalg.norm(X - P[q], axis=1) > .62 * s[q]).all(): S.append(q); X = np.vstack([X, P[q]])
    S = np.array(S); nf = len(fx)
    for it in range(rounds + 1):
        if sym: S = np.concatenate([S, np.setdiff1d(twin[S], S)])
        _, _, src = dijkstra(G, directed=False, indices=S, min_only=True, return_predecessors=True); lab = np.full(n, -1); lab[S] = np.arange(len(S)); lab = np.where(src >= 0, lab[src], -1)
        if it == rounds: break
        ok = lab >= 0; C = np.stack([np.bincount(lab[ok], (w * P[:, j])[ok], len(S)) for j in range(3)], 1) / np.bincount(lab[ok], w[ok], len(S))[:, None]; d = np.where(ok, ((P - C[lab]) ** 2).sum(1), 1e9); o = np.lexsort((d, lab)); f = np.r_[True, lab[o][1:] != lab[o][:-1]] & (lab[o] >= 0); new = S.copy(); new[lab[o][f]] = o[f]; keep = np.isin(S, fx); S2 = np.where(keep, S, new)
        S = S2[P[S2, 0] >= 0] if sym else S2; S = np.unique(np.concatenate([fx, S]))
    L = lab[T]; good = (L[:, 0] != L[:, 1]) & (L[:, 1] != L[:, 2]) & (L[:, 0] != L[:, 2]) & (L >= 0).all(1); F = L[good]; q = np.sort(F, 1); _, i = np.unique(q, axis=0, return_index=True); F = F[i]
    # every corner goes where its cell's planes meet, so edges stay sharp
    A = np.zeros((len(S), 3, 3)); B_ = np.zeros((len(S), 3)); D = (N * a).sum(1)
    for j in range(3):
        l = L[:, j]; g = l >= 0; np.add.at(A, l[g], (N[g, :, None] * N[g, None, :]) * ar[g, None, None]); np.add.at(B_, l[g], (N * (D * ar)[:, None])[g])
    c0 = P[S]; tr = np.trace(A, axis1=1, axis2=2); A += (.06 / sharp * tr + 1e-9)[:, None, None] * np.eye(3); B_ += (.06 / sharp * tr + 1e-9)[:, None] * c0; X = np.linalg.solve(A, B_[:, :, None])[:, :, 0]; d = X - c0; l = np.linalg.norm(d, axis=1); X = c0 + d * np.minimum(1, .6 * s[S] / np.maximum(l, 1e-9))[:, None]
    fixd = np.isin(S, fx) | (np.isin(S, twin[fx]) if sym else False); X[fixd] = c0[fixd]
    if sym: X[np.abs(c0[:, 0]) < 1e-9, 0] = 0
    u, i = np.unique(F, return_inverse=True); return X[u], i.reshape(-1, 3)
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
