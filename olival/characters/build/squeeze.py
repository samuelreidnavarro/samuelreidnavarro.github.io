"""Makes bodies.js a good half smaller to download (558 to about 240 kB). Three steps, undone by unpack() in ../cast.js:
1. numbers of 16 bits are written as the difference to the one before (or three before: x, y, z), low bytes first, then high bytes;
2. a run of bytes that was there before is replaced by where it was (five people share heads, hands and boots, but further apart than gzip can see);
3. base64, and the server's gzip does the rest."""
import base64, json, struct, numpy as np
def fold(a, k):
    a = a.astype(np.int64); d = a.copy(); d[k:] -= a[:-k]; z = ((d + 32768) & 65535) - 32768; z = ((z << 1) ^ (z >> 31)) & 65535
    return (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes()
def runs(raw, K=24):
    seen, out, ops, i, lit, n = {}, [], [], 0, 0, len(raw)
    while i < n:
        p = seen.get(raw[i:i + K]) if i + K <= n else None; to = i + 1
        if p is not None and p + K <= i:
            l = K
            while i + l < n and p + l < i and raw[p + l] == raw[i + l]: l += 1
            ops += [i - lit, l, p]; out.append(raw[lit:i]); to = lit = i + l
        for j in range(i + i % 2, min(to, n - K), 2): seen.setdefault(raw[j:j + K], j)
        i = to
    out.append(raw[lit:]); return ops, b"".join(out)
def squeeze(raw, head):
    """raw: all people one after the other; head: {name: [where, how long, [triangles of the lighter ones]]}. Gives the text of bodies.js"""
    plan, F, end = [], b"", 0
    def take(n, k=0):  # k: 0 as it is, else 16 bits and how far back the difference looks
        nonlocal F, end
        if n: b = raw[end:end + n]; F += fold(np.frombuffer(b, "<u2"), k) if k else b; plan.extend([n, k]); end += n
    for at, n, less in head.values():
        take(at - end); k = struct.unpack("<I", raw[at:at + 4])[0]; H = json.loads(raw[at + 4:at + 4 + k]); dice = "pieces" in H
        nv = sum(q[2] for q in H["pieces"]) if dice else H["verts"]; m = sum(q[3] for q in H["pieces"]) if dice else H["tris"]
        take(4 + k); take(nv * 6, 3); take(m * 6, 1); take(at + n - end)
        for c in less: take(c * 2, 1); take(c * 6, 1)
    take(len(raw) - end); ops, L = runs(F)
    return "export const AT = " + json.dumps(head) + ";\nexport const HOW = " + json.dumps({"size": len(raw), "plan": plan, "runs": base64.b64encode(np.array(ops, "<u4").reshape(-1, 3).T.tobytes()).decode()}) + ";\nexport const DATA = \"" + base64.b64encode(L).decode() + "\";\n"
def fresh(D):
    """a new address for bodies.js in everybody who asks for it (the device keeps files by address, see olival-sw.js), and olival.html fetches the same characters/ files early as are asked for later. D: the folder olival"""
    import hashlib, re; h = hashlib.md5(open(D + "/bodies.js", "rb").read()).hexdigest()[:8]; read = lambda f: open(f"{D}/{f}").read()
    cast = read("characters/cast.js"); new = re.sub(r"bodies\.js\?[sb]=\w+", "bodies.js?s=" + h, cast); man = read("mannequin.js"); page = read("../olival.html"); was = page
    for n, s in (("bodies", new), ("person", new), ("village", new), ("cast", man)): page = re.sub(rf"((?:characters/)?{n}\.js)\?[sv]=\w+", lambda m: m[1] + re.search(rf"{n}\.js(\?[sv]=\w+)", s)[1], page)
    new != cast and open(D + "/characters/cast.js", "w").write(new); page != was and open(D + "/../olival.html", "w").write(page)
if __name__ == "__main__":  # an older bodies.js, once
    import re, os, sys; p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../bodies.js"); s = open(p).read()
    if "HOW" in s: sys.exit("already small")
    raw = base64.b64decode(re.search('DATA = "([^"]*)"', s)[1]); head = json.loads(re.search(r"AT = (.*?);\n", s)[1]); open(p, "w").write(s[:s.index("export")] + squeeze(raw, head)); fresh(os.path.dirname(p))
