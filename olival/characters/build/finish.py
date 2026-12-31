"""Colours with soft contact shade, bones, and the file. Its layout is read by ../person.js."""
from kit import *
import json, struct, gzip, collections
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def shade(P, N, T, rays=64, far=26):
    """how much open sky every corner sees"""
    k = np.arange(rays) + .5; ph = np.arccos(1 - 2 * k / rays); th = np.pi * (1 + 5 ** .5) * k; S = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1); W = np.zeros(len(P)); H = np.zeros(len(P))
    for d in S:
        a = N @ d; i = np.flatnonzero(a > .08); sky = a[i] * (.75 + .25 * d[1]); W[i] += sky; q = T.far(P[i] + N[i] * .12, np.tile(d, (len(i), 1))); H[i] += sky * np.clip(1 - q / far, 0, 1)
    return 1 - H / W

def finish(PARTS, out, bones, rng):
    Vs, Ts, Cs, Ws, solid, sizes, count, n = [], [], [], [], [], [], collections.OrderedDict(), 0
    for nm, v, t, color, bn, jit in PARTS:
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; nn = np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); ok = ar > 1e-4; t, nn, a, b, c = t[ok], nn[ok] / ar[ok, None], a[ok], b[ok], c[ok]
        Cs.append(color((a + b + c) / 3, nn) * (1 + jit * rng.uniform(-1, 1, len(t)))[:, None]); solid += [jit > 0 or nm == "Eye"] * len(t); sizes.append(len(t)); Vs.append(v); Ts.append(t + n); Ws += [{bn: 1}] * len(v) if isinstance(bn, str) else bn(v); n += len(v); count.setdefault(nm, []).append(len(t))
    P0, T0, C0 = np.vstack(Vs), np.vstack(Ts), np.clip(np.vstack(Cs), 0, 1); P = P0[T0].reshape(-1, 3); a, b, c = P[0::3], P[1::3], P[2::3]; N = np.cross(b - a, c - a); N = np.repeat(N / np.linalg.norm(N, axis=1)[:, None], 3, 0)
    ao = shade(P + (np.repeat((a + b + c) / 3, 3, 0) - P) * .06, N, tree(P0, T0[np.array(solid)])); ao = .2 * ao + .8 * np.repeat(ao.reshape(-1, 3).mean(1), 3)      # nearly one tone per facet, so that every facet reads
    ao[np.repeat(np.concatenate([[p[0] == "Eye"] * k for p, k in zip(PARTS, sizes)]), 3)] = 1; ids = [b[0] for b in bones]; J, W = np.zeros((n, 4), np.uint8), np.zeros((n, 4), np.uint8)      # thin lines throw no shade
    for i, w in enumerate(Ws):
        w = sorted(((q, ids.index(k)) for k, q in w.items() if q > .01), reverse=True)[:4]; s = sum(q for q, _ in w); r = [round(q / s * 255) for q, _ in w]; r[0] += 255 - sum(r)
        for j, (_, k) in enumerate(w): J[i, j], W[i, j] = k, r[j]
    head = json.dumps({"verts": n, "tris": len(T0), "parts": [[k, sum(v)] for k, v in count.items()], "bones": [[k, ids.index(p) if p else -1, *np.round(at, 2).tolist()] for k, p, at in bones]}).encode()
    head += b" " * (-len(head) % 4); assert n < 65536
    data = struct.pack("<I", len(head)) + head + np.round(P0 * 100).astype("<i2").tobytes() + T0.astype("<u2").tobytes() + J.tobytes() + W.tobytes() + np.round(C0 * 255).astype(np.uint8).tobytes() + np.round(np.clip(ao, 0, 1) * 255).astype(np.uint8).tobytes()
    open(out, "wb").write(data); print("triangles", len(T0), {k: sum(v) for k, v in count.items()}, "bytes", len(data), "packed", len(gzip.compress(data)))
