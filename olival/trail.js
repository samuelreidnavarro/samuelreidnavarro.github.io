/* The way to where you want to go, while you drive: arrows lying on the road in front of you, and the same way as a line on the round map.
   It works for everything in targets() in main.js: your waypoint first, then the mission, then a special order. */
import * as T from "./three.full.js?v=337";
import { road, along, keep, END } from "./map.js?v=337";

const STEP = 9, SEE = 90, N = Math.ceil(SEE / STEP) + 1, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/* which of the signs the road leads to */
export const chosen = l => l.find(o => o.id === "way") || l.find(o => o.id === "goal") || l.find(o => o.id === "order");
/* from here along the road: metres where you join it, metres where you leave it, and which way. Nothing if the road does not help */
export function way(x, z, to) {
  const s0 = along(x, z), at = road(s0), s1 = clamp(along(to.x, to.z), 2, END - 2), w = Math.sign(s1 - s0); if (Math.hypot(at.x - x, at.z - z) > 40 || Math.abs(s1 - s0) < 16) return null; return { s0, s1, w };
}

export function trail(W) {
  const g = new T.BufferGeometry(), a = .9, b = 1.5, c = 1.15; /* a flat arrow head, pointing along z */
  g.setAttribute("position", new T.Float32BufferAttribute([0, 0, b, a, 0, -.35, a, 0, -.35 - c, 0, 0, b - c, -a, 0, -.35, -a, 0, -.35 - c], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4]);
  const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: .86, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), N); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; W.scene.add(m);
  const M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), P = new T.Vector3();
  /* me: where you are; to: where you want to be, or nothing */
  return (me, to) => {
    const q = to && way(me.x, me.z, to); m.visible = !!q; if (!q) return; m.material.color.set(to.c); let n = 0; const first = Math.ceil((q.s0 * q.w + 5) / STEP) * STEP;
    for (let s = first; n < N && s < q.s0 * q.w + SEE && s < q.s1 * q.w + 1; s += STEP) {
      const r = road(s * q.w), o = q.w * keep(s * q.w, 1.15), x = r.x - r.dz * o, z = r.z + r.dx * o, dx = r.dx * q.w, dz = r.dz * q.w, y = W.lie(x, z), k = Math.min(1, (q.s0 * q.w + SEE - s) / 30, (s - q.s0 * q.w - 3) / 7); if (k <= 0) continue;
      Z.set(dx, W.lie(x + dx, z + dz) - y, dz).normalize(); X.set(dz, W.lie(x + dz * .8, z - dx * .8) - W.lie(x - dz * .8, z + dx * .8), -dx); X.y /= 1.6; X.normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z);
      M.makeBasis(X.multiplyScalar(k), Y, Z.multiplyScalar(k)); M.setPosition(P.set(x, y + .07, z)); m.setMatrixAt(n++, M);
    }
    m.count = n; m.instanceMatrix.needsUpdate = true;
  };
}
