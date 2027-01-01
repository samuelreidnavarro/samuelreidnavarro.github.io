/* The valley is worked out with fewer dots than the screen has (options.js, `dots`) and then brought to full size by FSR 1 (Samuel, 31 December 2026: "Yeah also do fsr").
   Two steps, after AMD FidelityFX Super Resolution 1.0 (Copyright (c) 2021 Advanced Micro Devices, Inc., MIT licence): EASU looks at 12 dots, finds which way an edge runs and draws it along that way, so that slanting lines
   have no steps and no blur; RCAS then sharpens as far as each place bears it without a rim of light. The menus and labels are not touched: they always had every dot.
   The picture is written as if for the screen (isXRRenderTarget: with its colours finished), so that every material stays the one that was prepared */
import * as T from "./three.full.js?v=466";
const VS = "void main() { gl_Position = vec4(position.xy, 0., 1.); }", HEAD = "precision highp float; precision highp sampler2D; uniform sampler2D t; uniform vec2 from, to;\n";
const EASU = HEAD + `
  void dirs(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) { /* a above, b left, c the dot itself, d right, e below */
    float dc = d - c, cb = c - b, x = d - b, lx = clamp(abs(x) / max(max(abs(dc), abs(cb)), 1e-5), 0., 1.), ec = e - c, ca = c - a, y = e - a, ly = clamp(abs(y) / max(max(abs(ec), abs(ca)), 1e-5), 0., 1.);
    dir += vec2(x, y) * w; len += (lx * lx + ly * ly) * w; }
  void tap(inout vec3 sum, inout float all, vec2 off, vec2 dir, vec2 len, float lob, float clp, vec3 c) { vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len; float d2 = min(dot(v, v), clp), b = .4 * d2 - 1., a = lob * d2 - 1.; b *= b; a *= a; b = 1.5625 * b - .5625; float w = b * a; sum += c * w; all += w; }
  #define AT(x, y) texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), m), 0).rgb
  #define LU(c) (c.g + .5 * (c.r + c.b))
  void main() {
    vec2 pp = gl_FragCoord.xy * from / to - .5, fp = floor(pp); pp -= fp; ivec2 p = ivec2(fp), m = ivec2(from) - 1;
    vec3 b = AT(0, -1), c = AT(1, -1), e = AT(-1, 0), f = AT(0, 0), g = AT(1, 0), h = AT(2, 0), i = AT(-1, 1), j = AT(0, 1), k = AT(1, 1), l = AT(2, 1), n = AT(0, 2), o = AT(1, 2);
    float bL = LU(b), cL = LU(c), eL = LU(e), fL = LU(f), gL = LU(g), hL = LU(h), iL = LU(i), jL = LU(j), kL = LU(k), lL = LU(l), nL = LU(n), oL = LU(o);
    vec2 dir = vec2(0.); float len = 0.;
    dirs(dir, len, (1. - pp.x) * (1. - pp.y), bL, eL, fL, gL, jL); dirs(dir, len, pp.x * (1. - pp.y), cL, fL, gL, hL, kL); dirs(dir, len, (1. - pp.x) * pp.y, fL, iL, jL, kL, nL); dirs(dir, len, pp.x * pp.y, gL, jL, kL, lL, oL);
    float r = dot(dir, dir); if (r < 1. / 4096.) { /* nothing but an even surface here */ gl_FragColor = vec4(mix(mix(f, g, pp.x), mix(j, k, pp.x), pp.y), 1.); return; }
    dir *= inversesqrt(r); len *= .5; len *= len; float stretch = 1. / max(abs(dir.x), abs(dir.y)); vec2 l2 = vec2(1. + (stretch - 1.) * len, 1. - .5 * len); float lob = .5 - .29 * len, clp = 1. / lob, all = 0.; vec3 sum = vec3(0.);
    tap(sum, all, vec2(0., -1.) - pp, dir, l2, lob, clp, b); tap(sum, all, vec2(1., -1.) - pp, dir, l2, lob, clp, c); tap(sum, all, vec2(-1., 1.) - pp, dir, l2, lob, clp, i); tap(sum, all, vec2(0., 1.) - pp, dir, l2, lob, clp, j);
    tap(sum, all, -pp, dir, l2, lob, clp, f); tap(sum, all, vec2(-1., 0.) - pp, dir, l2, lob, clp, e); tap(sum, all, vec2(1., 1.) - pp, dir, l2, lob, clp, k); tap(sum, all, vec2(2., 1.) - pp, dir, l2, lob, clp, l);
    tap(sum, all, vec2(2., 0.) - pp, dir, l2, lob, clp, h); tap(sum, all, vec2(1., 0.) - pp, dir, l2, lob, clp, g); tap(sum, all, vec2(1., 2.) - pp, dir, l2, lob, clp, o); tap(sum, all, vec2(0., 2.) - pp, dir, l2, lob, clp, n);
    gl_FragColor = vec4(clamp(sum / all, min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1.);
  }`;
const RCAS = HEAD + `
  uniform float keen;
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), m = ivec2(to) - 1; vec3 b = texelFetch(t, max(p - ivec2(0, 1), ivec2(0)), 0).rgb, d = texelFetch(t, max(p - ivec2(1, 0), ivec2(0)), 0).rgb, e = texelFetch(t, p, 0).rgb, f = texelFetch(t, min(p + ivec2(1, 0), m), 0).rgb, h = texelFetch(t, min(p + ivec2(0, 1), m), 0).rgb;
    vec3 lo = min(min(b, d), min(f, h)), hi = max(max(b, d), max(f, h)), under = min(lo, e) / max(4. * hi, vec3(1e-4)), over = (1. - max(hi, e)) / min(4. * lo - 4., vec3(-1e-4)), l = max(-under, over);
    float lobe = max(-.1875, min(max(l.r, max(l.g, l.b)), 0.)) * keen; gl_FragColor = vec4((lobe * (b + d + f + h) + e) / (4. * lobe + 1.), 1.);
  }`;
export class Sharp {
  constructor(r) {
    this.r = r; this.on = false; this.cam = new T.Camera(); this.scene = new T.Scene(); this.quad = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.scene.add(this.quad); this.scene.matrixWorldAutoUpdate = false;
    const mat = (f, more) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, uniforms: { t: { value: null }, from: { value: new T.Vector2() }, to: { value: new T.Vector2() }, ...more } }); this.easu = mat(EASU); this.rcas = mat(RCAS, { keen: { value: .5 } });
  }
  /* w, h: of the screen in dots. k: which share of them is worked out. smooth: four samples for every dot at the edges */
  size(w, h, k, smooth, keen = true) {
    this.on = k < .995 || smooth; if (!this.on) return this.drop(); const a = Math.max(1, Math.round(w * k)), b = Math.max(1, Math.round(h * k)), old = this.small; if (old && old.width === a && old.height === b && this.w === w && this.h === h && this.smooth === smooth && this.keen === keen) return; this.drop(); this.keen = keen; this.w = w; this.h = h; this.smooth = smooth;
    const s = this.small = new T.WebGLRenderTarget(a, b, { samples: smooth ? 4 : 0, minFilter: T.NearestFilter, magFilter: T.NearestFilter, colorSpace: T.SRGBColorSpace, generateMipmaps: false }); s.isXRRenderTarget = true; /* the colours are finished: kept as they are, not worked out once more */ s.texture.internalFormat = "RGBA8";
    if (k < .995) this.full = new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    this.rcas.uniforms.keen.value = keen ? .5 : 0; for (const m of [this.easu, this.rcas]) { m.uniforms.from.value.set(a, b); m.uniforms.to.value.set(w, h); } this.rcas.uniforms.t.value = (this.full || s).texture; this.easu.uniforms.t.value = s.texture;
  }
  /* how many dots high the valley is worked out */ get high() { return this.on ? this.small.height : this.r.domElement.height; }
  drop() { for (const k of ["small", "full"]) if (this[k]) { this[k].dispose(); this[k] = null; } }
  /* f draws the valley */
  draw(f) {
    const r = this.r; if (!this.on) return f(); r.setRenderTarget(this.small); try { f(); } finally { r.setRenderTarget(null); }
    const q = this.quad; if (this.full) { q.material = this.easu; r.setRenderTarget(this.full); try { r.render(this.scene, this.cam); } finally { r.setRenderTarget(null); } } q.material = this.rcas; r.render(this.scene, this.cam);
  }
}
