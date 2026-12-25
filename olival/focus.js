/* Olival: Focus while you walk the orchard (C, LT or the button). The valley turns grey and every tree that is ready to pick glows like gold, also behind a wall or another tree.
   At a tree Focus shows the olives instead (harvest/harvest.js) */
import * as T from "./three.full.js?v=234";
const LAST = 9, MOST = 200, FAR = 30;
export class Sight {
  constructor(W) { this.W = W; this.on = false; this.k = 0; this.t = 0; this.wait = 0; this.here = false; }
  /* ready: a hired hand would pick it now, by the ripeness you set */
  ready(t) { return !t.by && !!(t.spread || t.kg > 4 && t.r >= this.W.sim.s.set.ripe / 100); }
  list() { const s = this.W.sim.s.trees, l = []; for (const i in s) if (this.ready(s[i])) l.push(+i); return l; }
  toggle() { this.on = !this.on; this.t = this.on ? LAST : 0; this.wait = 0; return this.on; }
  /* what there is to say about it */
  words() {
    const S = this.W.sim, n = this.list().length; if (n) return n === 1 ? "One tree is ready to pick." : `${n} trees are ready to pick.`;
    let d = 1e9; for (const i in S.s.trees) if (!S.s.trees[i].by) d = Math.min(d, S.daysLeft(S.s.trees[i])); return d > 1e8 ? "No tree is ready yet." : `No tree is ready yet. The next one ${d < 1 ? `in ${Math.max(1, Math.round(d * 24))} hours` : `in ${d.toFixed(1)} days`}.`;
  }
  make() {
    this.k3 = { value: 0 }; const g = new T.SphereGeometry(1, 20, 14), mat = (behind) => new T.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: behind ? T.GreaterDepth : T.LessEqualDepth, blending: T.AdditiveBlending, toneMapped: false, uniforms: { k: this.k3, far: { value: behind ? .30 : 1 } },
      vertexShader: "varying vec3 vN,vP; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); vP=p.xyz; vN=normalize((modelViewMatrix*instanceMatrix*vec4(normal,0.)).xyz); gl_Position=projectionMatrix*p; }",
      fragmentShader: "varying vec3 vN,vP; uniform float k,far; void main(){ float f=max(0.,dot(normalize(vN),normalize(-vP))); float d=smoothstep(2.5,8.,length(vP)); gl_FragColor=vec4(vec3(1.,.66,.14)*pow(f,1.7)*(.34+.30*smoothstep(12.,90.,length(vP)))*k*far*d,1.); }" });
    this.glow = [false, true].map(b => { const o = new T.InstancedMesh(g, mat(b), MOST); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = 30; o.visible = false; this.W.scene.add(o); return o; }); this.O = new T.Object3D();
  }
  /* returns how grey the world is, 0 to 1 */
  step(dt, off) {
    const W = this.W, me = W.look; if (off) this.on = false; if (this.on && (this.t -= dt) <= 0) this.on = false;
    if ((this.wait -= dt) <= 0) { this.wait = .5; this.here = false; const s = W.sim.s.trees, l = []; for (const i in s) { const q = W.slots[i]; if (Math.hypot(q.x - me.x, q.z - me.z) < FAR && s[i].age >= .35) this.here = true; if (this.on && this.ready(s[i]) && l.length < MOST) l.push(i); }
      if (this.on) { if (!this.glow) this.make(); const O = this.O; l.forEach((i, k) => { const q = W.slots[i], a = W.scale(s[i]); O.position.set(q.x, q.y + 2.25 * a, q.z); O.scale.set(2.35 * a, 1.9 * a, 2.35 * a); O.updateMatrix(); for (const o of this.glow) o.setMatrixAt(k, O.matrix); }); for (const o of this.glow) { o.count = l.length; o.instanceMatrix.needsUpdate = true; } } }
    this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 7)); if (!this.on && this.k < .01) this.k = 0; if (this.glow) { this.k3.value = this.k * (.92 + .08 * Math.sin(W.t * 3)); for (const o of this.glow) o.visible = this.k > 0; } return this.k * .72;
  }
}
