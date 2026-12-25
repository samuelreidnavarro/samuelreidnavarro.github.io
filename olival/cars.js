/* Olival: the bodies of cars. A body is drawn like a boat: from the back to the front the outline of the car is given (how high the bonnet and the roof are,
   how wide it is, where the wheels sit), and a skin is laid over it, round where a real car is round. Windows, pillars and the gaps of the doors are painted on the skin. */
import * as T from "./three.full.js?v=342";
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
    const P = [[side(0) - .012, y0], ...[0, 1, 2].map(k => { const v = [.12, .42, .72][k], y = !o.lowY ? lerp(y0, b, v) : /* the second row lies right on the line between the two colours, so that it is straight */ [lerp(y0, Math.max(y0, o.lowY), .4), Math.max(y0, o.lowY), lerp(Math.max(y0, o.lowY), b, .5)][k]; return [side(o.lowY ? clamp((y - o.sill) / (b - o.sill), 0, 1) : v), y]; }), [side(.93), lerp(y0, b, .93)], [lerp(w - .022, rw, .02), b], [lerp(w - .03, rw, .10), b + h * .10], [lerp(w - .03, rw, .84), b + h * .82], [rw, b + h * .90], [rw * .95, b + h * .965], [rw * .82, t - .004], [rw * .45, t + .012 * up + .010], [0, t + .018 * up + .014]];
    return { z, P, ar, up };
  }, S = Z.map(at), m = S[0].P.length, C = new T.Color(o.col), C2 = new T.Color(o.col2 || o.col), CL = new T.Color(o.low || o.col), pos = { b: [], g: [] }, nor = { b: [], g: [] }, col = [];
  const A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3(), face = (p, q, r) => { A.set(...p); B.set(...q).sub(A); D.set(...r).sub(A); return B.cross(D).clone(); };
  /* one side; the other is its mirror image. F: the normal of every little face, so that neighbours can share it where the skin is smooth */
  const V = (i, j) => [S[i].P[j][0], S[i].P[j][1], S[i].z], F = S.slice(1).map((_, i) => Array.from({ length: m - 1 }, (_, j) => { const a = face(V(i, j), V(i, j + 1), V(i + 1, j)), b = face(V(i + 1, j + 1), V(i + 1, j), V(i, j + 1)); return a.add(b); }));
  const N = (i, j, fi, fj) => { const f = F[fi][fj], u = f.clone().normalize(), s = new T.Vector3(); for (const a of [i - 1, i]) for (const b of [j - 1, j]) { const g = F[a] && F[a][b]; if (!g) { if (b === m - 1 && F[a] && F[a][m - 2]) { const q = F[a][m - 2].clone(); q.x *= -1; s.add(q); } continue; } if (g.clone().normalize().dot(u) > .72) s.add(g); } return s.lengthSq() ? s.normalize() : u; };
  const quad = (k, vs, ns, c) => { for (const s of [1, -1]) for (const i of s > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 1, 2, 3]) { pos[k].push(vs[i][0] * s, vs[i][1], vs[i][2]); nor[k].push(ns[i].x * s, ns[i].y, ns[i].z); if (k === "b") col.push(c.r, c.g, c.b); } };
  for (let i = 0; i + 1 < S.length; i++) { const z = (S[i].z + S[i + 1].z) / 2, gp = (o.gap || []).some(g => Math.abs(z - g) < gap * .9), win = inside(z, o.glass), scr = inside(z, o.screen), up = Math.min(S[i].up, S[i + 1].up);
    for (let j = 0; j + 1 < m; j++) { let k = "b", c = o.lowY && j < 2 ? CL : j >= 8 ? C2 : C; if (win && j === 6 && up > .12) k = "g"; else if (scr && j >= 9) k = "g"; else if (win && j === 5 && up > .12) c = seal; else if (gp && (j < 5 || o.hood && j >= 5 && up < .3)) c = seal; else if (j === 0 && o.dark !== 0) c = seal;
      quad(k, [V(i, j), V(i, j + 1), V(i + 1, j), V(i + 1, j + 1)], [N(i, j, i, j), N(i, j + 1, i, j), N(i + 1, j, i, j), N(i + 1, j + 1, i, j)], c); } }
  /* front and back are closed with a flat face; what belongs on it (lamps, grille, plate) is put there by the car itself */
  for (const [i, s] of [[0, -1], [S.length - 1, 1]]) for (let j = 0; j + 1 < m; j++) { const a = V(i, j), b = V(i, j + 1), n = new T.Vector3(0, 0, s), c = o.lowY && j < 2 ? CL : C; for (const q of s > 0 ? [[a, 1], [b, 1], [a, -1], [a, -1], [b, 1], [b, -1]] : [[a, 1], [a, -1], [b, 1], [a, -1], [b, -1], [b, 1]]) { pos.b.push(q[0][0] * q[1], q[0][1], q[0][2]); nor.b.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } }
  const g = new T.Group(), mk = k => { const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(pos[k], 3)); q.setAttribute("normal", new T.Float32BufferAttribute(nor[k], 3)); if (k === "b") q.setAttribute("color", new T.Float32BufferAttribute(col, 3)); return q; };
  const b = new T.Mesh(mk("b"), mat); b.castShadow = b.receiveShadow = true; b.userData.hull = o; g.add(b); if (pos.g.length) { const w = new T.Mesh(mk("g"), windscreen); w.castShadow = true; g.add(w); } return g;
}

/* a wheel: a tyre with round shoulders, a pressed steel rim with holes, a hub cap. The axle lies along x */
const RIMS = new Map(), TYRE = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
/* tyre and rim are one shape: what is bright is steel, what is dark is rubber */
TYRE.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", "float steel = smoothstep(.12, .25, vColor.g), roughnessFactor = mix(.92, .42, steel);").replace("#include <metalnessmap_fragment>", "float metalnessFactor = .55 * steel;"); }; TYRE.customProgramCacheKey = () => "tyre";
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

/* the car from the driver's seat. The skin above is for looking at from outside: from within, its roof cut through the view. So through your own eyes the car itself only throws
   its shadow, and this stands in its place, built from the same outline: bonnet, pillars, dashboard, doors and a wheel that turns. Flat facets, one mesh and the wheel.
   It hangs on the eye, not on the car, so nothing trembles in front of you (at() is called after the camera has moved, in sight()). */
const CAB = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide });
export function cab(o) {
  const top = line(o.top), half = line(o.half), z1 = o.top[o.top.length - 1][0], [zt, zb] = o.screen.reduce((a, b) => b[1] > a[1] ? b : a), by = Math.min(top(zb), line(o.belt)(zb) + .08), hb = half(zb), wide = hb > .62;
  const eye = [wide ? hb * .42 : 0, by + .36, Math.min(zt - .30, zb - .74)], [ex, ey, ez] = eye, pos = [], col = [], c = new T.Color(), quad = (a, b, d, e, k, s = 1) => { c.set(k).multiplyScalar(s); for (const v of [a, b, d, a, d, e]) { pos.push(...v); col.push(c.r, c.g, c.b); } };
  const box = (x, y, z, w, h, d, k) => { const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2], P = (i, j, l) => [X[i], Y[j], Z[l]]; quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), k, .8); quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), k, .8); quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), k); quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), k, .6); for (const i of [0, 1]) quad(P(i, 0, 0), P(i, 1, 0), P(i, 1, 1), P(i, 0, 1), k, .7); };
  /* a post between two points, square */
  const post = (a, b, w, d, k) => { const P = [a, b].map(q => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [q[0] + x / 2, q[1], q[2] + z / 2])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(P[0][i], P[0][j], P[1][j], P[1][i], k, [.75, .95, .85, .95][i]); } };
  const paint = o.col, roof = o.col2 || o.col, dark = "#75614a", mid = "#94795a", seat = "#7a5a3c", Y = ey + .36, zh = ez + .40, rw = Math.max(ex + .24, hb * .86), sill = by - .03, back = ez - .62;
  /* bonnet: a flat middle with a fall to both sides, and the wings */
  const zs = [zb - .02, lerp(zb, z1, .33), lerp(zb, z1, .66), z1 - (o.round || .16) * .5, z1]; for (let i = 0; i + 1 < zs.length; i++) { const R = z => { const w = half(z) * (z === z1 ? .93 : 1), y = z === zs[0] ? by : Math.min(top(z), by) - (z === z1 ? .07 : 0); return [[-w, y - .16, z], [-w * .80, y - .035, z], [-w * .42, y, z], [w * .42, y, z], [w * .80, y - .035, z], [w, y - .16, z]]; }, A = R(zs[i]), B = R(zs[i + 1]); for (let j = 0; j < 5; j++) quad(A[j], A[j + 1], B[j + 1], B[j], paint, [.86, .97, 1.04, .97, .86][j]); }
  /* dashboard: a ledge under the window, its face towards you, a hood over two dials */
  const zd = Math.max(ez + .50, zb - .34), w = hb - .02; quad([-w, by + .005, zb], [w, by + .005, zb], [w, by - .02, zd], [-w, by - .02, zd], dark); quad([-w, by - .02, zd], [w, by - .02, zd], [w, by - .12, zd - .05], [-w, by - .12, zd - .05], mid); quad([-w, by - .12, zd - .05], [w, by - .12, zd - .05], [w, by - .55, zd + .10], [-w, by - .55, zd + .10], dark, .8);
  box(ex, by + .02, zd + .06, .36, .07, .16, dark); for (const s of [-1, 1]) { const n = 10, X = ex + s * .085, y = by + .012, z = zd - .022, r = .042; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; quad([X, y, z], [X + Math.cos(a) * r, y + Math.sin(a) * r, z], [X + Math.cos(b) * r, y + Math.sin(b) * r, z], [X, y, z], "#efe6cd"); } quad([X - .004, y, z - .003], [X + .004, y, z - .003], [X + s * .022, y + .030, z - .003], [X + s * .018, y + .031, z - .003], "#b2392b"); }
  /* windscreen: two posts and the edge of the roof; a mirror in the middle */
  for (const s of [-1, 1]) { post([s * (hb - .03), by - .06, zb - .02], [s * rw, Y, zh], .048, .045, roof); post([s * (hb - .03), sill, back], [s * rw, Y, back], .06, .14, roof);
    /* door: lining, and the painted sill you could rest your elbow on */ quad([s * hb, sill, zb], [s * hb, sill, back], [s * (hb - .09), sill, back], [s * (hb - .09), sill, zb], paint); quad([s * (hb - .09), sill, zb], [s * (hb - .09), sill, back], [s * (hb - .11), sill - .55, back], [s * (hb - .11), sill - .55, zb], mid, .9); }
  quad([-rw, Y, zh], [rw, Y, zh], [rw, Y - .045, zh - .02], [-rw, Y - .045, zh - .02], roof, .9); quad([-rw, Y - .045, zh - .02], [rw, Y - .045, zh - .02], [rw, Y + .01, back], [-rw, Y + .01, back], "#b9ab90", .8);
  if (wide) { box(0, Y - .10, zh - .02, .20, .06, .025, "#24262a"); box(-ex, sill - .10, back + .16, .44, .56, .12, seat); }
  quad([-hb, sill, back], [hb, sill, back], [hb, sill - .6, back], [-hb, sill - .6, back], mid, .8);
  /* mirrors outside */ for (const s of [-1, 1]) { box(s * (hb + .13), by + .10, zb - .16, .15, .10, .05, roof); post([s * (hb - .02), by, zb - .12], [s * (hb + .10), by + .07, zb - .15], .025, .025, "#24262a"); }
  const mk = (P, C) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, CAB); m.frustumCulled = false; m.receiveShadow = m.castShadow = false; return m; };
  const g = new T.Group(); g.add(mk(pos.splice(0), col.splice(0)));
  /* the wheel, flat in x and y, leaning towards you */ const r = wide ? .185 : .16, n = 14, rim = (a, q) => { const R = r + Math.cos(q) * .015; return [Math.cos(a) * R, Math.sin(a) * R, Math.sin(q) * .015]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, p = j / 5 * 6.283, q = (j + 1) / 5 * 6.283; quad(rim(a, p), rim(b, p), rim(b, q), rim(a, q), "#26221e"); }
  for (const a of [0, Math.PI, -Math.PI / 2]) { const x = Math.cos(a), y = Math.sin(a), h = .013; quad([-y * h, x * h, .006], [y * h, -x * h, .006], [x * r + y * h, y * r - x * h, 0], [x * r - y * h, y * r + x * h, 0], "#4a4038"); } box(0, 0, .005, .06, .06, .02, "#26221e");
  const turn = mk(pos, col), lean = new T.Group(); lean.position.set(ex, by + .02, Math.min(zd - .08, ez + .46)); lean.rotation.x = .42; lean.add(turn); g.add(lean);
  const E = new T.Vector3(...eye), v = new T.Vector3(); return { g, eye, at(p, a, tilt, roll, wheel) { g.rotation.set(tilt, a, roll, "YXZ"); g.position.copy(p).sub(v.copy(E).applyEuler(g.rotation)); turn.rotation.z = wheel * 1.9; } };
}
