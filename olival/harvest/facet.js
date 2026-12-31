// the style of the people and vehicles for shapes that are made here: few corners, every facet flat and a little lighter or darker than the next
import * as T from "./three.js?v=3";
/** the same shape in flat facets. jit: how much they differ */
export function facet(g, jit = .07) {
  const o = g.index ? g.toNonIndexed() : g, p = o.attributes.position, n = p.count / 3, c = new Float32Array(n * 9); for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "color") o.deleteAttribute(k); const was = o.attributes.color;
  o.computeVertexNormals(); for (let i = 0; i < n; i++) { const x = Math.sin(i * 78.233 + 4.1) * 43758.5453, k = 1 + jit * ((x - Math.floor(x)) * 2 - 1); for (let j = 0; j < 9; j++) c[i * 9 + j] = k * (was ? was.array[i * 9 + j] : 1); } o.setAttribute("color", new T.BufferAttribute(c, 3)); return o;
}
const few = (n, most) => Math.max(3, Math.min(n || most, most));
/** the shapes of three.js with few corners, already faceted */
export const cyl = (a, b, h, n = 8, open = false) => facet(new T.CylinderGeometry(a, b, h, few(n, 9), 1, open)), ball = (r, n = 8, m = 5) => facet(new T.SphereGeometry(r, few(n, 8), few(m, 5))), hoop = (R, r, n = 5, m = 12, arc) => facet(new T.TorusGeometry(R, r, few(n, 5), few(m, 12), arc)), pipe = (l, r, n = 10) => facet(new T.TubeGeometry(l, few(n, 12), r, 6)), pill = (r, h) => facet(new T.CapsuleGeometry(r, h, 2, 8)), turned = (l, n = 9) => facet(new T.LatheGeometry(l.map(q => new T.Vector2(Math.max(0, q[0]), q[1])), n)), crate = (x, y, z) => facet(new T.BoxGeometry(x, y, z));
/** matt paint for them; o: what else the material should have */
export const matt = (c, o = {}) => new T.MeshStandardMaterial({ color: c, vertexColors: true, metalness: 0, roughness: .8, ...o });
