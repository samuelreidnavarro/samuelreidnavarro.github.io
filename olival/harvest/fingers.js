/* Two fingers on the picture, the same on the farm and while picking: apart or together comes closer or goes away, turning them turns the view,
   and both up or down tilts it. Fingers report one after the other, so nothing is decided before both have moved (or one alone for a while). */
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function pair() {
  let s = null; const none = { zoom: 0, turn: 0, tilt: 0 };
  return {
    get kind() { return s ? s.k : ""; }, get turned() { return !!s && s.t; }, reset() { s = null; },
    /* id: the finger that moved; a, b: where both are now, always in the same order. Gives what changed */
    move(id, a, b) {
      const d = Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), q = Math.atan2(b[1] - a[1], b[0] - a[0]), m = (a[1] + b[1]) / 2;
      if (!s) { s = { a: a[1], b: b[1], d, q, m, k: "", t: false, all: 0, z: 0, ids: new Set(), n: 0 }; return none; }
      const by = wrap(q - s.q), z = Math.log(s.d / d), dy = m - s.m; s.q = q; s.d = d; s.m = m; s.all += by; s.z += z;
      if (!s.k) {
        s.ids.add(id); s.n++; if (s.ids.size < 2 && s.n < 4) return none; s.ids.clear(); s.n = 0; const va = a[1] - s.a, vb = b[1] - s.b;
        if (va * vb > 0 && Math.min(Math.abs(va), Math.abs(vb)) > 8 && Math.abs(va - vb) < Math.max(Math.abs(va), Math.abs(vb)) * .6) s.k = "tilt"; else if (Math.abs(s.z) > .07 || Math.abs(s.all) > .14) { s.k = "free"; s.all = 0; } return none;
      }
      if (s.k === "tilt") return { zoom: 0, turn: 0, tilt: dy }; if (!s.t && Math.abs(s.all) > .1) s.t = true; return { zoom: z, turn: s.t ? by : 0, tilt: 0 };
    }
  };
}
