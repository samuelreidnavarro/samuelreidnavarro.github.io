/* through your own eyes: one or two buckets in your fists, in front of you to the left and right, and the full bucket while you empty it. Everybody else sees the figure from people.js; this only shows while you look out of it */
import * as T from "./three.full.js?v=163";
import * as D from "./models.js?v=163";
import { Hands, worn } from "./harvest/hands.js?h=30";
import { wearing } from "./people.js?v=163";
const V = () => new T.Vector3(), UP = new T.Vector3(0, 1, 0), F = V(), R = V(), E = V(), P = V(), Q = V(), L = V();
/* your own hands and sleeves look like those of the figure */ wearing.tell = w => { Object.assign(worn, w); worn.n++; };
export function carried(W) {
  let g = null, hands = null, pails = null, sway = [0, 0], fall = 1;
  const make = () => { g = new T.Group(); hands = new Hands(g); pails = [0, 1].map(() => { const p = new T.Group(), b = D.bucket(.2); b.rotation.y = Math.PI / 2; b.position.y = -.535; p.add(b); p.fill = b.userData.fill; b.traverse(q => { q.castShadow = false; }); g.add(p); return p; }); W.scene.add(g); };
  const air = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  return {
    /* what the figure carries stays there for its shadow only */
    ghost(o, on) { if (!o || !!o.userData.ghost === on) return; o.userData.ghost = on; o.traverse(q => { if (!q.isMesh) return; if (on) { q.userData.real = q.material; q.material = air; } else q.material = q.userData.real || q.material; }); },
    hide() { if (g) g.visible = false; fall = 1; },
    /* n: how many buckets, f: how full (0 to 1), you: { yaw, v, step }, tip: 0 to 1 while a bucket is emptied, or undefined */
    show(n, f, you, dt, tip) {
      const e = W.eye; if (!e || !e.first) return this.hide(); if (!g) make(); g.visible = true; hands.hide(); fall += -fall * Math.min(1, dt * 7);
      F.set(-Math.sin(e.yaw), 0, -Math.cos(e.yaw)); R.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); E.set(e.x + F.x * .16, e.y + e.h, e.z + F.z * .16); if (tip !== undefined) { F.set(-Math.sin(you.yaw), 0, -Math.cos(you.yaw)); R.set(Math.cos(you.yaw), 0, -Math.sin(you.yaw)); } const yaw = tip === undefined ? e.yaw : you.yaw, tall = W.w < W.h, ph = you.step * 6.283, go = Math.min(1, you.v / 1.6);
      if (tip !== undefined) { /* one hand on the handle, the other one lifts the bottom */ const p = pails[0], k = Math.min(1, tip / .3), a = Math.min(1, Math.max(0, (tip - .22) / .3)) * (1 - Math.min(1, Math.max(0, (tip - .86) / .14))); pails[1].visible = false; p.visible = true; D.level(p.fill, f); P.copy(E).addScaledVector(F, tall ? .98 : .86).addScaledVector(UP, -.62 + .18 * k); p.position.copy(P); p.rotation.set(-1.9 * a, yaw, 0, "YXZ"); p.updateMatrixWorld(); hands.put(0, p.localToWorld(P.set(.205, -.24, 0)), L.set(0, 1, .2).applyQuaternion(p.quaternion), Q.copy(P).addScaledVector(F, -.3).addScaledVector(R, .14).addScaledVector(UP, -.02)); hands.put(1, p.localToWorld(P.set(-.17, -.50, .06)), L.set(-.2, 0, -1).applyQuaternion(p.quaternion), Q.copy(P).addScaledVector(F, -.3).addScaledVector(R, -.14).addScaledVector(UP, -.04), true); return; }
      for (const i of [0, 1]) { const p = pails[i], s = i ? -1 : 1; p.visible = n > 1 || !i; if (!p.visible) continue; D.level(p.fill, n > 1 ? f : Math.min(1, f * 2));
        P.copy(E).addScaledVector(F, .60 + Math.sin(ph + i * 3.14) * .035 * go).addScaledVector(R, s * (tall ? .25 : .43)).addScaledVector(UP, -.43 - .5 * fall + Math.cos(ph * 2) * .012 * go); sway[i] += (Math.sin(ph + i * 3.14 - .7) * .11 * go - sway[i]) * Math.min(1, dt * 8); p.position.copy(P); p.rotation.set(sway[i], e.yaw, s * .03, "YXZ");
        hands.put(i, Q.copy(P).addScaledVector(UP, .012), L.copy(F).addScaledVector(UP, .08), P.addScaledVector(F, -.31).addScaledVector(R, s * .03).addScaledVector(UP, .10)); }
    }
  };
}
