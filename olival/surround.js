/* Olival: what you see around the tree you are working on (Samuel, 30 December 2026: "give me an option that I can just cycle through them and see what works best").
   clear: the valley as it is. blur: the valley is drawn very small, softened and laid behind the tree, so it costs a sixteenth of the dots. mist: thick fog right behind the tree, and what lies in it is not drawn at all. alone: nothing but the tree on its piece of ground */
import * as T from "./three.full.js?v=391";
import { FADE } from "./models.js?v=391"; import { MIST } from "./real.js?v=391";
export const AROUND = [["mist", "Thick mist"], ["blur", "Blurred"], ["alone", "Nothing"], ["clear", "Clear"]];
const KEY = "olival:around", TOUCH = matchMedia("(pointer: coarse)").matches;
let mode = (() => { try { return localStorage.getItem(KEY); } catch (e) { return null; } })(); if (!AROUND.some(q => q[0] === mode)) mode = TOUCH ? "mist" : "clear";
export const around = () => mode, aroundName = () => AROUND.find(q => q[0] === mode)[1];
export function cycle() { mode = AROUND[(AROUND.findIndex(q => q[0] === mode) + 1) % AROUND.length][0]; try { localStorage.setItem(KEY, mode); } catch (e) { /* private window */ } return mode; }
const VS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }", FS = `varying vec2 vUv; uniform sampler2D t; uniform vec2 r;
void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<24;i++){ float f=sqrt((float(i)+.5)/24.), a=float(i)*2.39996; c+=min(texture2D(t,vUv+vec2(cos(a),sin(a))*f*r).rgb,vec3(4.)); w+=1.; } gl_FragColor=vec4(c/w,1.); }`;
export class Surround {
  constructor(W) { this.W = W; this.v = new T.Vector3(); this.p = W.scene.background; }
  plainTex(r, g, b) { const d = this.flat || (this.flat = new T.DataTexture(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType)); d.image.data.set([r, g, b, 1]); d.needsUpdate = true; return d; }
  /* draws the picture, whatever is around */
  draw() {
    const W = this.W, R = W.r, G = W.guest, S = W.scene, C = W.cam, on = G && G.on && W.sim.s.click && !(W.sim.s.story && W.sim.s.story.on) && mode !== "clear"; if (!on) return R.render(S, C);
    const at = G.g.position, d = this.v.set(at.x, at.y + 2, at.z).distanceTo(C.position), back = S.background;
    if (mode === "mist") {
      const f = S.fog, was = [f.near, f.far, C.far, f.color.clone(), W.dome.visible], day = Math.max(.12, Math.min(1, f.color.r * 1.6)); f.color.setRGB(.60 * day, .635 * day, .66 * day); FADE.value.set(at.x, at.z, 0, 7.4 * Math.max(1, G.host.size || 1)); MIST.set([at.x, at.z, 2.5 * Math.max(1, G.host.size || 1), 1.35]); C.far = d + 13; C.updateProjectionMatrix(); W.dome.visible = false;
      /* pieces of the valley that lie wholly in the mist */ const gone = []; for (const q of W.lot || []) if (q[0].visible && Math.hypot(q[1] - at.x, q[2] - at.z) - q[3] > 13) { q[0].visible = false; gone.push(q[0]); } for (const o of S.children) if (o.userData.whole && o.visible && !this.near(o, at)) { o.visible = false; gone.push(o); }
      const q = f.color; S.background = this.plainTex(q.r, q.g, q.b); try { R.render(S, C); } finally { MIST[3] = FADE.value.w = 0; [f.near, f.far, C.far] = was; f.color.copy(was[3]); W.dome.visible = was[4]; for (const o of gone) o.visible = true; C.updateProjectionMatrix(); S.background = back; } return;
    }
    if (mode === "blur") this.small(G, C); else { const c = S.fog.color, g = Math.max(.02, Math.min(.5, (c.r + c.g + c.b) / 3)); this.plainTex(g * .92, g * .98, g); }
    /* only the tree, the net, you, and the earth they stand on */
    const hid = []; for (const o of S.children) if (o.visible && !o.isLight && o !== G.g && !(o.userData.whole && this.near(o, at))) { let lit = false; if (o.children.length) o.traverse(q => { if (q.isLight) lit = true; }); if (!lit) { o.visible = false; hid.push(o); } }
    FADE.value.set(at.x, at.z, 0, 6.8); S.background = mode === "blur" ? this.b.texture : this.flat; try { R.render(S, C); } finally { FADE.value.w = 0; S.background = back; for (const o of hid) o.visible = true; }
  }
  near(o, at) { const b = o.geometry.boundingSphere; return !b || Math.hypot(b.center.x - at.x, b.center.z - at.z) < b.radius + 9; }
  small(G, C) {
    const W = this.W, R = W.r, w = Math.max(64, R.domElement.width >> 2), h = Math.max(64, R.domElement.height >> 2);
    if (!this.a || this.a.width !== w || this.a.height !== h) { if (this.a) { this.a.dispose(); this.b.dispose(); } const o = { type: T.HalfFloatType }; this.a = new T.WebGLRenderTarget(w, h, o); this.b = new T.WebGLRenderTarget(w >> 1, h >> 1, { ...o, depthBuffer: false }); }
    if (!this.q) { this.q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { t: { value: null }, r: { value: new T.Vector2() } }, depthTest: false, depthWrite: false })); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); this.k = new T.Camera(); }
    /* the tree itself throws its shadow but leaves no ghost in the soft picture */ const m = new Map(); G.g.traverse(o => { if (o.material) for (const q of [].concat(o.material)) if (!m.has(q)) { m.set(q, [q.colorWrite, q.depthWrite]); q.colorWrite = q.depthWrite = false; } });
    /* off the screen three.js hands the colour of the haze over differently */ const c = W.scene.fog.color, was = c.clone(); c.convertLinearToSRGB(); try { R.setRenderTarget(this.a); R.render(W.scene, C); } finally { c.copy(was); for (const [q, v] of m) [q.colorWrite, q.depthWrite] = v; }
    const u = this.q.material.uniforms; u.t.value = this.a.texture; u.r.value.set(.016 * h / w, .016); R.setRenderTarget(this.b); R.render(this.s, this.k); R.setRenderTarget(null);
  }
}
