/* Olival: a person from a baked file. The shapes are formulas in build/, written to e.g. father.bin by build/father.py; this reads the file, builds the mesh with its bones and moves it.
   Everything in the file is centimetres; the mesh is metres, feet at 0, looking along +z. */
const { sin, cos, max, min, PI, sqrt } = Math, U8 = Uint8Array;
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
/** T: three.js. Gives {mesh, bones, tris, verts, parts, bytes} */
export async function load(T, url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ": " + r.status); return build(T, await r.arrayBuffer());
}
export const build = (T, buf) => make(T, read(buf));
/** the file as arrays. lod: a lighter version (build/lod.py) as [numbers of the triangles that stay, their corners] */
export function read(buf, lod) {
  const len = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new U8(buf, 4, len))), n = H.verts, m = H.tris; let at = 4 + len;
  const take = (A, k) => { const a = new A(buf.slice(at, at + k * A.BYTES_PER_ELEMENT)); at += k * A.BYTES_PER_ELEMENT; return a; };
  const P = take(Int16Array, n * 3), I = take(Uint16Array, m * 3), J = take(U8, n * 4), W = take(U8, n * 4), C = take(U8, m * 3), A = take(U8, m * 3);
  if (!lod) return { P, I, J, W, C, A, parts: H.parts, bones: H.bones, bytes: buf.byteLength };
  const [Q, I2] = lod, C2 = new U8(Q.length * 3), A2 = new U8(Q.length * 3), parts = H.parts.map(([n]) => [n, 0]); let e = 0, end = H.parts[0][1]; Q.forEach((t, i) => { while (t >= end) end += H.parts[++e][1]; parts[e][1]++; for (let x = 0; x < 3; x++) { C2[i * 3 + x] = C[t * 3 + x]; A2[i * 3 + x] = A[t * 3 + x]; } });
  return { P, I: I2, J, W, C: C2, A: A2, parts, bones: H.bones, bytes: buf.byteLength };
}
/** P points (1/100 cm), I corners, J and W bones and their pull, C colour per triangle, A shade per corner, parts [[name, triangles]], bones [[name, parent, x, y, z]] */
export function make(T, H) {
  const { P, I, J, W, C, A } = H, m = I.length / 3, n = P.length / 3;
  /* every triangle gets corners of its own: one flat colour, its own soft shade */
  const p = new Float32Array(m * 9), q = new Float32Array(m * 9), c = new U8(m * 9), j = new U8(m * 12), w = new U8(m * 12), L = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255)), warm = [.77, 1, 1.19];
  for (let t = 0; t < m; t++) {
    for (let k = 0; k < 3; k++) {
      const o = t * 3 + k, v = I[o], s = .34 + .66 * (A[o] / 255) ** .95;
      for (let x = 0; x < 3; x++) { p[o * 3 + x] = P[v * 3 + x] / 1e4; const l = L[C[t * 3 + x]] * s ** warm[x]; c[o * 3 + x] = Math.round(255 * sqrt(l)); }          /* square root: enough steps in the dark, undone in the shader */
      for (let x = 0; x < 4; x++) { j[o * 4 + x] = J[v * 4 + x]; w[o * 4 + x] = W[v * 4 + x]; }
    }
    const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
    for (let k = 0; k < 9; k += 3) { q[o + k] = nx / l; q[o + k + 1] = ny / l; q[o + k + 2] = nz / l; }
  }
  /* soft light on the face: its facets are lit half by their own direction, half by the direction of the skin around them (only across flat edges, so that lids, lips and nostrils stay sharp) */
  { const SOFT = { Head: .5, Eye: 1 }, at = new Map(), f = q.slice(); let t0 = 0; const key = i => Math.round(p[i * 3] * 5e3) + "," + Math.round(p[i * 3 + 1] * 5e3) + "," + Math.round(p[i * 3 + 2] * 5e3);
    for (const [name, count] of H.parts) { const k = SOFT[name]; if (k) { at.clear(); for (let i = t0 * 3; i < (t0 + count) * 3; i++) { const s = key(i); at.has(s) ? at.get(s).push(i) : at.set(s, [i]); }
      for (const l of at.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) { const d = f[i * 3] * f[j * 3] + f[i * 3 + 1] * f[j * 3 + 1] + f[i * 3 + 2] * f[j * 3 + 2]; if (d > .72) { x += f[j * 3]; y += f[j * 3 + 1]; z += f[j * 3 + 2]; } } const l1 = Math.hypot(x, y, z) || 1, v = [x / l1, y / l1, z / l1].map((c, n) => c * k + f[i * 3 + n] * (1 - k)), l2 = Math.hypot(...v); for (let n = 0; n < 3; n++) q[i * 3 + n] = v[n] / l2; } } t0 += count; } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(q, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3, true)); g.setAttribute("skinIndex", new T.BufferAttribute(j, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(w, 4, true));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vColor.rgb * vColor.rgb;"); };
  const bones = {}, rest = {}, list = H.bones.map(([id, up, x, y, z]) => { const b = new T.Bone(), u = up < 0 ? [0, 0, 0] : H.bones[up].slice(2); b.name = id; b.position.set(x - u[0], y - u[1], z - u[2]).divideScalar(100); rest[id] = b.position.clone(); return bones[id] = b; });
  H.bones.forEach(([, up], i) => up >= 0 && list[up].add(list[i])); const mesh = new T.SkinnedMesh(g, mat); mesh.add(list[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(list)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, bones, rest, tris: m, verts: n, parts: H.parts, bytes: H.bytes };
}

/* ---- movements. Turns are around the person's own axes: x = to their left, y = up, z = front; angles in degrees ---- */
const D = PI / 180;
function turn(b, x = 0, y = 0, z = 0) { b.rotation.set(x * D, y * D, z * D, "YXZ"); }
/** kind: "bind" (arms out, as sculpted), "stand", "walk"; t seconds; speed in m/s for the walk */
export function pose(o, kind, t, speed = 1.25) {
  const b = o.bones, R = o.rest; for (const k in b) { b[k].rotation.set(0, 0, 0); b[k].position.copy(R[k]); } if (kind === "bind") return;
  const S = [["L", 1], ["R", -1]];
  if (kind === "stand") {
    const u = t * 1.7, e = sin(u), look = sin(t * .5) * max(0, sin(t * .23));
    turn(b.spine, .5 * e); turn(b.chest, -1.2 * e); turn(b.neck, .6 * e, 6 * look); turn(b.head, 1.2 * sin(t * .7), 13 * look, 1.5 * look);
    for (const [s, k] of S) { turn(b["upperarm." + s], 3 + e, 0, -k * (13.5 + .5 * e)); turn(b["forearm." + s], -13 - 1.5 * e, 0, -k * 3); turn(b["hand." + s], -4); }
    return;
  }
  const len = .74, a = t * speed / len * PI, l1 = R["shin.L"].length(), l2 = R["foot.L"].length(), hipY = R.hips.y + R["thigh.L"].y; let low = 0;
  turn(b.hips, 0, -5 * cos(a), 1.6 * sin(a)); turn(b.spine, 2.5, 3 * cos(a)); turn(b.chest, 1.5, 7 * cos(a), -1.8 * sin(a)); turn(b.head, -3 + sin(2 * a), -5 * cos(a));
  for (const [s, k] of S) {
    const p = a + (k < 0 ? PI : 0), sw = max(0, -sin(p)), th = -23 * cos(p) - 9 * sw + 2, kn = 5 + 52 * sw ** 1.3 + 9 * max(0, sin(p)) * max(0, cos(p - .6));           /* cos 1 = heel just down in front, sin > 0 = foot on the ground */
    const roll = -15 * max(0, cos(p)) ** 4 + 24 * max(0, -cos(p - .15)) ** 3 + 10 * sw; turn(b["thigh." + s], th, 0, k * .8); turn(b["shin." + s], kn); turn(b["foot." + s], roll - th - kn); turn(b["toe." + s], -.75 * max(0, roll));
    const r = roll * D; low = max(low, l1 * cos(th * D) + l2 * cos((th + kn) * D) + .11 * cos(r) + (r > 0 ? .085 : -.075) * sin(r));
    turn(b["upperarm." + s], 27 * cos(p) + 3, 0, -k * 13.5); turn(b["forearm." + s], -20 - 11 * max(0, -cos(p)), 0, -k * 3); turn(b["hand." + s], -5);
  }
  b.hips.position.y += low - hipY; b.hips.position.x += .012 * sin(a);
}
