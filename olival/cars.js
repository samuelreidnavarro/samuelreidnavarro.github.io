/* Olival: the bodies of cars. A body is drawn like a boat: from the back to the front the outline of the car is given (how high the bonnet and the roof are,
   how wide it is, where the wheels sit), and a skin is laid over it, round where a real car is round. Windows, pillars and the gaps of the doors are painted on the skin. */
import * as T from "./three.full.js?v=282";
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/* a line through points [z, value], z rising */
const line = l => z => { if (z <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (z <= l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return lerp(p, q, (z - a) / (b - a || 1)); } return l[l.length - 1][1]; };
const seal = new T.Color("#15171a");
/* car glass: dark inside, a mirror for the sky */
export const windscreen = new T.MeshPhysicalMaterial({ color: 0x0b1012, roughness: .05, metalness: 0, ior: 2.1 });
export const chrome = new T.MeshStandardMaterial({ color: 0xc9ccce, roughness: .18, metalness: 1 });

/* o.top: the outline seen from the side [z, y]; o.belt: where the windows begin; o.half: half the width [z, x]; o.sill: how high the bottom is; o.roof: half the width of the roof
   o.arch: [z, radius, height of the axle]; o.glass: side windows [from, to]; o.screen: windscreen and rear window [from, to] along the length; o.gap: gaps of doors and bonnet
   o.round: how far front and back are rounded off; o.col, o.col2 (the roof), o.low (a second colour below o.lowY) */
export function hull(o, mat) {
  const top = line(o.top), belt = line(o.belt), half = line(o.half), z0 = o.top[0][0], z1 = o.top[o.top.length - 1][0], R = o.round || .16, zs = new Set(), gap = .012;
  for (let i = 0, n = Math.ceil((z1 - z0) / .10); i <= n; i++) zs.add(lerp(z0, z1, i / n)); for (const t of [0, .06, .2, .45, .75, 1]) { zs.add(z0 + R * t); zs.add(z1 - R * t); }
  for (const l of [o.top, o.belt, o.half]) for (const [z] of l) zs.add(z); for (const g of [...(o.glass || []), ...(o.screen || [])]) for (const z of g) zs.add(z); for (const z of o.gap || []) { zs.add(z - gap); zs.add(z + gap); }
  for (const [z, r] of o.arch || []) for (let i = 0; i <= 10; i++) zs.add(z - Math.cos(i / 10 * Math.PI) * r);
  const Z = [...zs].filter(z => z >= z0 - 1e-6 && z <= z1 + 1e-6).sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > .004), inside = (z, l) => (l || []).some(([a, b]) => z > a && z < b), at = z => {
    let w = half(z), t = top(z), b = Math.min(belt(z), t - .015), y0 = o.sill; const e = Math.min(z - z0, z1 - z) / R, k = e < 1 ? Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))) : 1; /* nose and tail */ w *= lerp(o.nose || .90, 1, k); t = lerp(Math.min(t, b) - (o.dip || .10), t, k); b = Math.min(b, t - .012); y0 += (1 - k) * .06;
    let ar = 0; for (const [az, r, ay] of o.arch || []) { const d = Math.abs(z - az); if (d < r) { y0 = Math.max(y0, ay + Math.sqrt(r * r - d * d)); ar = 1; } }
    const h = t - b, up = clamp(h / .40, 0, 1), rw = lerp(w * .90, Math.min(w, o.roof), sm(up)), bulge = o.bulge === undefined ? .035 : o.bulge, side = v => w - bulge * Math.pow(Math.abs(v - .62) / .62, 2.2);
    /* from the sill up over the shoulder and the window to the middle of the roof */
    const P = [[side(0) - .012, y0], [side(.12), lerp(y0, b, .12)], [side(.42), lerp(y0, b, .42)], [side(.72), lerp(y0, b, .72)], [side(.93), lerp(y0, b, .93)], [lerp(w - .022, rw, .02), b], [lerp(w - .03, rw, .10), b + h * .10], [lerp(w - .03, rw, .84), b + h * .82], [rw, b + h * .90], [rw * .95, b + h * .965], [rw * .82, t - .004], [rw * .45, t + .012 * up + .010], [0, t + .018 * up + .014]];
    return { z, P, ar, up };
  }, S = Z.map(at), m = S[0].P.length, C = new T.Color(o.col), C2 = new T.Color(o.col2 || o.col), CL = new T.Color(o.low || o.col), pos = { b: [], g: [] }, nor = { b: [], g: [] }, col = [];
  const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), face = (p, q, r) => { A.set(...p); B.set(...q).sub(A); D.set(...r).sub(A); return B.cross(D).clone(); };
  /* one side; the other is its mirror image. F: the normal of every little face, so that neighbours can share it where the skin is smooth */
  const V = (i, j) => [S[i].P[j][0], S[i].P[j][1], S[i].z], F = S.slice(1).map((_, i) => Array.from({ length: m - 1 }, (_, j) => { const a = face(V(i, j), V(i, j + 1), V(i + 1, j)), b = face(V(i + 1, j + 1), V(i + 1, j), V(i, j + 1)); return a.add(b); }));
  const N = (i, j, fi, fj) => { const f = F[fi][fj], u = f.clone().normalize(), s = new T.Vector3(); for (const a of [i - 1, i]) for (const b of [j - 1, j]) { const g = F[a] && F[a][b]; if (!g) { if (b === m - 1 && F[a] && F[a][m - 2]) { const q = F[a][m - 2].clone(); q.x *= -1; s.add(q); } continue; } if (g.clone().normalize().dot(u) > .72) s.add(g); } return s.lengthSq() ? s.normalize() : u; };
  const quad = (k, vs, ns, c) => { for (const s of [1, -1]) for (const i of s > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 1, 2, 3]) { pos[k].push(vs[i][0] * s, vs[i][1], vs[i][2]); nor[k].push(ns[i].x * s, ns[i].y, ns[i].z); if (k === "b") col.push(c.r, c.g, c.b); } };
  for (let i = 0; i + 1 < S.length; i++) { const z = (S[i].z + S[i + 1].z) / 2, gp = (o.gap || []).some(g => Math.abs(z - g) < gap * .9), win = inside(z, o.glass), scr = inside(z, o.screen), up = Math.min(S[i].up, S[i + 1].up);
    for (let j = 0; j + 1 < m; j++) { const y = (S[i].P[j][1] + S[i + 1].P[j + 1][1]) / 2; let k = "b", c = y < (o.lowY || -1) ? CL : j >= 8 ? C2 : C; if (win && j === 6 && up > .12) k = "g"; else if (scr && j >= 9) k = "g"; else if (win && j === 5 && up > .12) c = seal; else if (gp && (j < 5 || o.hood && j >= 5 && up < .3)) c = seal; else if (j === 0 && o.dark !== 0) c = seal;
      quad(k, [V(i, j), V(i, j + 1), V(i + 1, j), V(i + 1, j + 1)], [N(i, j, i, j), N(i, j + 1, i, j), N(i + 1, j, i, j), N(i + 1, j + 1, i, j)], c); } }
  /* front and back are closed with a flat face; what belongs on it (lamps, grille, plate) is put there by the car itself */
  for (const [i, s] of [[0, -1], [S.length - 1, 1]]) for (let j = 0; j + 1 < m; j++) { const a = V(i, j), b = V(i, j + 1), n = new T.Vector3(0, 0, s), c = a[1] < (o.lowY || -1) ? CL : C; for (const q of s > 0 ? [[a, 1], [b, 1], [a, -1], [a, -1], [b, 1], [b, -1]] : [[a, 1], [a, -1], [b, 1], [a, -1], [b, -1], [b, 1]]) { pos.b.push(q[0][0] * q[1], q[0][1], q[0][2]); nor.b.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } }
  const g = new T.Group(), mk = k => { const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(pos[k], 3)); q.setAttribute("normal", new T.Float32BufferAttribute(nor[k], 3)); if (k === "b") q.setAttribute("color", new T.Float32BufferAttribute(col, 3)); return q; };
  const b = new T.Mesh(mk("b"), mat); b.castShadow = b.receiveShadow = true; g.add(b); if (pos.g.length) { const w = new T.Mesh(mk("g"), windscreen); w.castShadow = true; g.add(w); } return g;
}

/* a wheel: a tyre with round shoulders, a pressed steel rim with holes, a hub cap. The axle lies along x */
const RIMS = new Map(), TYRE = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true });
export function tyre(r, w, hub) {
  const key = [r, w, hub].join(); let G = RIMS.get(key); if (!G) {
    const turn = (l, n = 16) => { const g = new T.LatheGeometry(l.map(q => new T.Vector2(...q)), n); g.rotateZ(-Math.PI / 2); return g; }, h = w / 2, R = r * .64, paint = (g, c, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new T.Color(c), p = g.attributes.position; for (let i = 0; i < n; i++) { const q = f ? f(p.getX(i), Math.hypot(p.getY(i), p.getZ(i)), Math.atan2(p.getY(i), p.getZ(i))) : 1; a[i * 3] = k.r * q; a[i * 3 + 1] = k.g * q; a[i * 3 + 2] = k.b * q; } g.setAttribute("color", new T.BufferAttribute(a, 3)); return g; };
    const ty = paint(turn([[R, -h * .82], [r * .80, -h], [r * .93, -h * .92], [r * .985, -h * .66], [r, -h * .3], [r, h * .3], [r * .985, h * .66], [r * .93, h * .92], [r * .80, h], [R, h * .82]]), "#1d1d1f", (x, d) => d > r * .97 ? .75 : 1);
    /* both faces the same, so that a wheel can sit on either side */
    const rim = [1, -1].map(s => { const l = [[R, h * .84], [R * .95, h * .80], [R * .90, h * .42], [R * .62, h * .38], [R * .50, h * .60], [R * .34, h * .66], [R * .30, h * .80], [R * .16, h * .92], [.0005, h * .95]]; const g = turn(s > 0 ? l.map(([a, b]) => [a, b]) : l.map(([a, b]) => [a, -b]).reverse(), 20); return paint(g, hub, (x, d, a) => (d > R * .60 && d < R * .92 && Math.cos(a * 10) > .2 ? .10 : 1) * (d > R * .93 ? .8 : 1)); });
    /* one shape, so that a wheel is drawn in one go: a street full of cars has eighty of them */ G = new T.BufferGeometry(); const all = [ty, ...rim], I = []; let b = 0; for (const n of ["position", "normal", "color"]) { const l = all.map(q => q.attributes[n].array), out = new Float32Array(l.reduce((a, q) => a + q.length, 0)); let at = 0; for (const q of l) { out.set(q, at); at += q.length; } G.setAttribute(n, new T.BufferAttribute(out, 3)); } for (const q of all) { for (const i of q.index.array) I.push(b + i); b += q.attributes.position.count; } G.setIndex(I); RIMS.set(key, G);
  }
  const o = new T.Mesh(G, TYRE); o.castShadow = o.receiveShadow = true; return o;
}
