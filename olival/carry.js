/* through your own eyes: one or two buckets in your fists, in front of you to the left and right, and the full bucket while you empty it. Everybody else sees the figure from people.js; this only shows while you look out of it */
import * as T from "./three.full.js?v=349";
import * as D from "./models.js?v=349";
import { Hands, worn } from "./harvest/hands.js?h=109";
import { wearing } from "./people.js?v=349";
import { GRIP } from "./harvest/tools.js?h=109";
const GX = GRIP.x * D.TUB, GY = GRIP.y * D.TUB;
const V = () => new T.Vector3(), UP = new T.Vector3(0, 1, 0), F = V(), R = V(), E = V(), P = V(), Q = V(), L = V();
/* your own hands and sleeves look like those of the figure */ wearing.tell = w => { Object.assign(worn, w); worn.n++; };
export function carried(W) {
  let g = null, hands = null, pails = null, ropes = null, sway = [0, 0], fall = 1;
  const make = () => { g = new T.Group(); hands = new Hands(g); pails = [0, 1, 2, 3].map(i => { const p = new T.Group(), b = D.bucket(.2); /* it hangs from one of its grips, beside your fist */ b.position.set((i % 2 ? -1 : 1) * GX, -GY, 0); p.add(b); p.fill = b.userData.fill; b.traverse(q => { q.castShadow = false; }); g.add(p); return p; }); ropes = [0, 1, 2, 3].map(() => { const r = new T.Mesh(new T.CylinderGeometry(.009, .009, 1, 7).translate(0, .5, 0), new T.MeshStandardMaterial({ color: 0xa8905f, roughness: .95 })); r.receiveShadow = true; r.visible = false; g.add(r); return r; }); W.scene.add(g); };
  /* twelve bottles in a crate of slats, held by its short sides */
  let twelve = null; const pack = () => {
    const G = new T.Group(), wood = new T.MeshStandardMaterial({ color: 0xa9824e, roughness: .85 }), slat = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.receiveShadow = true; G.add(m); };
    for (const s of [-1, 1]) { for (const y of [.035, .105, .175]) slat(.50, .055, .012, 0, y, s * .175); for (const y of [.035, .105]) slat(.012, .055, .34, s * .244, y, 0); slat(.014, .035, .34, s * .244, .185, 0); for (const z of [-1, 1]) slat(.028, .20, .028, s * .224, .10, z * .156); } slat(.48, .012, .34, 0, .006, 0);
    const line = [[0, 0], [.034, 0], [.037, .006], [.037, .165], [.034, .185], [.022, .212], [.0145, .228], [.0135, .275], [.0165, .277], [.0165, .286], [.012, .288]].map(q => new T.Vector2(...q)), glass = new T.InstancedMesh(new T.LatheGeometry(line, 22), new T.MeshStandardMaterial({ color: 0x2c3c12, roughness: .13, metalness: .1, envMapIntensity: 1.4 }), 12), cork = new T.InstancedMesh(new T.CylinderGeometry(.0118, .0108, .024, 16).translate(0, .294, 0), new T.MeshStandardMaterial({ color: 0xb98f5c, roughness: .9 }), 12), label = new T.InstancedMesh(new T.CylinderGeometry(.0376, .0376, .075, 22, 1, true).translate(0, .095, 0), new T.MeshStandardMaterial({ color: 0xe9dfc4, roughness: .8 }), 12), M = new T.Matrix4();
    for (let i = 0; i < 12; i++) { M.makeRotationY(i * 1.7).setPosition((i % 4 - 1.5) * .108 + Math.sin(i * 5) * .004, .012, ((i / 4 | 0) - 1) * .104 + Math.cos(i * 7) * .004); for (const m of [glass, cork, label]) m.setMatrixAt(i, M); } for (const m of [glass, cork, label]) { m.receiveShadow = true; m.frustumCulled = false; G.add(m); } G.fill = n => { for (const m of [glass, cork, label]) { m.count = n; m.visible = n > 0; } }; g.add(G); return G;
  };

  const air = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  return {
    /* what the figure carries stays there for its shadow only */
    ghost(o, on) { if (!o || !!o.userData.ghost === on) return; o.userData.ghost = on; o.traverse(q => { if (!q.isMesh) return; if (on) { q.userData.real = q.material; q.material = air; } else q.material = q.userData.real || q.material; }); },
    hide() { if (g) g.visible = false; fall = 1; },
    /* n: how many buckets, f: how full (0 to 1), you: { yaw, v, step }, tip: 0 to 1 while a bucket is emptied, or undefined */
    show(n, f, you, dt, tip) {
      const e = W.eye; if (!e || !e.first) return this.hide(); if (!g) make(); g.visible = true; hands.hide(); if (twelve) twelve.visible = false; for (const p of pails) p.visible = false; for (const r of ropes) r.visible = false; fall += -fall * Math.min(1, dt * 7);
      F.set(-Math.sin(e.yaw), 0, -Math.cos(e.yaw)); R.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); E.set(e.x + F.x * .16, e.y + e.h, e.z + F.z * .16); if (tip !== undefined) { F.set(-Math.sin(you.yaw), 0, -Math.cos(you.yaw)); R.set(Math.cos(you.yaw), 0, -Math.sin(you.yaw)); } const yaw = tip === undefined ? e.yaw : you.yaw, tall = W.w < W.h, ph = you.step * 6.283, go = Math.min(1, you.v / 1.6);
      if (tip !== undefined) { /* one hand on the handle, the other one lifts the bottom */ const p = pails[0], k = Math.min(1, tip / .3), a = Math.min(1, Math.max(0, (tip - .22) / .3)) * (1 - Math.min(1, Math.max(0, (tip - .86) / .14))); p.visible = true; D.level(p.fill, f); P.copy(E).addScaledVector(F, tall ? .98 : .86).addScaledVector(UP, -.62 + .18 * k); P.addScaledVector(R, -GX); p.position.copy(P); p.rotation.set(-1.9 * a, yaw, 0, "YXZ"); p.updateMatrixWorld(); hands.put(0, p.localToWorld(P.set(0, 0, 0)), L.set(0, 1, .2).applyQuaternion(p.quaternion), Q.copy(P).addScaledVector(F, -.3).addScaledVector(R, .14).addScaledVector(UP, -.02)); hands.put(1, p.localToWorld(P.set(GX + .14, -GY + .02, .08)), L.set(-.2, 0, -1).applyQuaternion(p.quaternion), Q.copy(P).addScaledVector(F, -.3).addScaledVector(R, -.14).addScaledVector(UP, -.04), true); return; }
      if (n > 2) { /* the yoke lies behind your neck: what you see are the ropes in your fists and the buckets below */
        for (let i = 0; i < n; i++) { const p = pails[i], r = ropes[i], s = i % 2 ? -1 : 1, out = i > 1 ? 1 : 0; p.visible = r.visible = true; D.level(p.fill, Math.min(1, f * 2 / n)); sway[i] = (sway[i] || 0) + (Math.sin(ph + i * 2.2 - .7) * .10 * go - (sway[i] || 0)) * Math.min(1, dt * 8);
          P.copy(E).addScaledVector(F, .56 - .30 * out).addScaledVector(R, s * ((tall ? .27 : .46) + .30 * out)).addScaledVector(UP, -.60 - .4 * fall + Math.cos(ph * 2 + i) * .014 * go); p.position.copy(P); p.rotation.set(sway[i], e.yaw + s * .25, s * .05, "YXZ");
          Q.copy(E).addScaledVector(F, .06).addScaledVector(R, s * (.36 + .3 * out)).addScaledVector(UP, -.20); r.position.copy(P); L.copy(Q).sub(P); r.scale.set(1, L.length(), 1); L.normalize(); r.quaternion.setFromUnitVectors(UP, L);
          if (!out) hands.put(i, Q.copy(P).addScaledVector(L, .20), L, P.copy(Q).addScaledVector(F, -.30).addScaledVector(R, s * .10).addScaledVector(UP, -.10)); } return; }
      for (const i of [0, 1]) { const p = pails[i], s = i ? -1 : 1; p.visible = n > 1 || !i; if (!p.visible) continue; D.level(p.fill, n > 1 ? f : Math.min(1, f * 2));
        P.copy(E).addScaledVector(F, .60 + Math.sin(ph + i * 3.14) * .035 * go).addScaledVector(R, s * (tall ? .25 : .43)).addScaledVector(UP, -.43 - .5 * fall + Math.cos(ph * 2) * .012 * go); sway[i] += (Math.sin(ph + i * 3.14 - .7) * .11 * go - sway[i]) * Math.min(1, dt * 8); p.position.copy(P); p.rotation.set(sway[i], e.yaw, s * .03, "YXZ");
        hands.put(i, Q.copy(P).addScaledVector(UP, .012), L.copy(F).addScaledVector(UP, .08), P.addScaledVector(F, -.31).addScaledVector(R, s * .03).addScaledVector(UP, .10)); }
    },
    /* n: how many bottles are in the crate */
    crate(n, you, dt) {
      const e = W.eye; if (!e || !e.first) return this.hide(); if (!g) make(); if (!twelve) twelve = pack(); g.visible = twelve.visible = true; hands.hide(); for (const p of pails) p.visible = false; for (const r of ropes) r.visible = false; fall += -fall * Math.min(1, dt * 7); twelve.fill(Math.min(12, Math.round(n)));
      F.set(-Math.sin(e.yaw), 0, -Math.cos(e.yaw)); R.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); const tall = W.w < W.h, ph = you.step * 6.283, go = Math.min(1, you.v / 1.6); E.set(e.x + F.x * .16, e.y + e.h, e.z + F.z * .16);
      P.copy(E).addScaledVector(F, tall ? .60 : .52).addScaledVector(R, Math.sin(ph) * .012 * go).addScaledVector(UP, -.60 - .4 * fall + Math.cos(ph * 2) * .010 * go); twelve.position.copy(P); twelve.rotation.set(.10, e.yaw, Math.sin(ph) * .018 * go, "YXZ"); twelve.updateMatrixWorld();
      for (const i of [0, 1]) { const s = i ? -1 : 1; twelve.localToWorld(Q.set(s * .250, .172, .03)); hands.put(i, Q, L.copy(F).addScaledVector(UP, .15), P.copy(Q).addScaledVector(F, -.30).addScaledVector(R, s * .07).addScaledVector(UP, .06)); }
    }
  };
}
