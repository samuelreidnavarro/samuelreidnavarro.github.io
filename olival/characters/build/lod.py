"""Lighter versions of every person (Samuel, 31 December 2026: "a LOD version, with half the polygons"): a corner slides along an edge into its neighbour, always the one that changes the shape least, so every corner left is one of the hand-placed ones and keeps its colour, bones and shade.
Reads father.bin, son.bin, boy.bin, village.bin and women.bin and writes them all with two lighter versions each (half, and about a sixth for far away) into ../../bodies.js, which is all the game loads.
Run last, after any change to a figure: python3 lod.py"""
import struct, json, heapq, base64, gzip, sys, os, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def read(f):
    b = open(f"{D}/{f}.bin", "rb").read(); k = struct.unpack("<I", b[:4])[0]; H = json.loads(b[4:4 + k]); at = 4 + k; dice = "pieces" in H; n = sum(p[2] for p in H["pieces"]) if dice else H["verts"]; m = sum(p[3] for p in H["pieces"]) if dice else H["tris"]
    P = np.frombuffer(b, "<i2", n * 3, at).reshape(-1, 3) / 100.; at += n * 6; I = np.frombuffer(b, "<u2", m * 3, at).reshape(-1, 3).astype(int); at += m * 6 + n * 8; grp = np.zeros(m, int); col = np.zeros((m, 3)); part = []; v0 = t0 = 0
    if dice:
        slot = np.frombuffer(b, np.uint8, m, at); tone = np.frombuffer(b, np.uint8, m * 3, at + 2 * m).reshape(-1, 3) / 128.; I = I.copy(); col = np.stack([slot * .5, tone.mean(1), tone.mean(1)], 1)
        for i, p in enumerate(H["pieces"]): I[t0:t0 + p[3]] += v0; part += [(p[0], p[1])] * p[3]; v0 += p[2]; t0 += p[3]
    else:
        col = np.frombuffer(b, np.uint8, m * 3, at).reshape(-1, 3) / 255.
        for nm, k in H["parts"]: part += [(nm, nm)] * k
    return b, H, P, I, col, part
def care(id, nm): return 5. if nm in ("Head", "Eye") else 2.2 if nm == "Arms" else 1.3 if nm in ("Hair", "Hat", "Beanie", "Headscarf") else 1.
def lighter(P, I, col, part, goals):
    m = len(I); seen = {}; rep = np.arange(len(P)); pid = {}; own = np.array([pid.setdefault(q, len(pid)) for q in part])
    for t in range(m):
        for v in I[t]: rep[v] = seen.setdefault((own[t], *np.round(P[v] * 50).astype(int)), v)
    T = rep[I]; live = np.array([len(set(q)) == 3 for q in T]); Q = {}; at = {}; imp = [care(*q) for q in part]; T = [list(q) for q in T]; fn = lambda q: np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]])
    def add(v, n, d, w): p = np.append(n, d); Q[v] = Q.get(v, 0) + w * np.outer(p, p)
    edges = {}
    for t in range(m):
        if not live[t]: continue
        n = fn(T[t]); a = np.linalg.norm(n)
        for v in T[t]: at.setdefault(v, set()).add(t)
        if a < 1e-9: continue
        n /= a
        for v in T[t]: add(v, n, -n @ P[T[t][0]], a * imp[t])
        for j in range(3): edges.setdefault(tuple(sorted((T[t][j], T[t][(j + 1) % 3]))), []).append((t, n))
    for (a, b), l in edges.items():
        c = abs(col[l[0][0]] - col[l[1][0]]).max() if len(l) == 2 else 1; e = P[b] - P[a]; L = np.linalg.norm(e)
        if len(l) != 2 or c > .13:
            for t, n in l: q = np.cross(e, n); q /= np.linalg.norm(q) + 1e-9; [add(v, q, -q @ P[a], L * L * imp[t] * (3 if len(l) != 2 else 1.2 * min(1, c * 2))) for v in (a, b)]
    ring = lambda v: {w for t in at[v] for w in T[t]} - {v}; stamp = {}; heap = []
    def push(v):
        stamp[v] = stamp.get(v, 0) + 1
        for w in ring(v): p = np.append(P[w], 1); heapq.heappush(heap, (float(p @ (Q[v] + Q[w]) @ p) + 1e-4 * ((P[v] - P[w]) ** 2).sum(), v, w, stamp[v]))
    for v in list(at): v in Q and push(v)
    count = int(live.sum()); out = []; first = count
    for goal in goals:
        while count > first * goal and heap:
            c, v, w, s = heapq.heappop(heap)
            if v not in at or w not in at or stamp[v] != s: continue
            both = at[v] & at[w]
            if len(ring(v) & ring(w)) != len(both) or len(at[v]) <= len(both): continue
            ok = True
            for t in at[v] - both:
                q = [w if x == v else x for x in T[t]]; a, b = fn(T[t]), fn(q); la, lb = np.linalg.norm(a), np.linalg.norm(b)
                if lb < 1e-3 or a @ b < .25 * la * lb: ok = False; break
            if not ok: continue
            near = ring(v)
            for t in both: live[t] = False; count -= 1; [at[x].discard(t) for x in T[t]]
            for t in list(at[v]): T[t] = [w if x == v else x for x in T[t]]; at[w].add(t)
            Q[w] = Q[w] + Q[v]; del at[v]
            for x in near: x in at and x in Q and at[x] and push(x)
        out.append((np.flatnonzero(live), np.array([T[t] for t in np.flatnonzero(live)])))
    return out
if __name__ == "__main__":
    ALL = {}
    for f in ("father", "son", "boy", "village", "women"):
        if not os.path.exists(f"{D}/{f}.bin"): continue
        b, H, P, I, col, part = read(f); L = lighter(P, I, col, part, (.5, .17)); print(f, len(I), [len(q[0]) for q in L]); ALL[f] = (b, L)
    raw = b""; head = {}
    for f, (b, L) in ALL.items():
        e = b"".join(q.astype("<u2").tobytes() + t.astype("<u2").tobytes() for q, t in L); head[f] = [len(raw), len(b), [len(q) for q, _ in L]]; raw += b + e; raw += b"\0" * (-len(raw) % 4)
    open(f"{D}/../bodies.js", "w").write("/* written by characters/build/lod.py: the people, each with two lighter versions. Do not edit */\nexport const AT = " + json.dumps(head) + ";\nexport const DATA = \"" + base64.b64encode(raw).decode() + "\";\n"); print("bytes", len(raw), "sent", len(gzip.compress(open(f"{D}/../bodies.js", "rb").read())))
