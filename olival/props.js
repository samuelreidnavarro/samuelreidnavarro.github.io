/* Olival: the things that stand in the streets. Lamps, fountains, benches, flags, awnings: turned, bent and chamfered as a mason, a smith or a tailor would make them */
import * as T from "./three.full.js?v=225";
import { WIND, LEAF } from "./real.js?v=225";
import { h2 } from "./map.js?v=225";
import { Pile, mesh, toon2, schist } from "./models.js?v=225";
const lathe = (l, n = 20) => new T.LatheGeometry(l.map(q => new T.Vector2(q[0], q[1])), n), IRON = "#26272a", tube = (pts, r, n = 14, m = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n, r, m, false);

/* a street lamp of cast iron: a plinth, a fluted post with rings, and a lantern with a little roof. p gets the iron, l the light (a box: its middle is where the light comes from, see lanterns() in world.js) */
export function lamppost(p, l, x, y, z, h = 3.8) {
  const S = lathe([[.17, 0], [.17, .10], [.135, .14], [.13, .42], [.16, .46], [.16, .50], [.10, .58], [.075, .72], [.062, .80], [.075, .84], [.062, .88], [.05, h * .62], [.066, h * .63], [.066, h * .645], [.046, h * .66], [.042, h - .22], [.075, h - .19], [.055, h - .14], [.10, h - .04], [.10, h - .015], [.0, h - .01]], 12);
  p.add(S, IRON, x, y, z); for (const s of [-1, 1]) p.add(tube([[0, h - .72, 0], [s * .10, h - .64, 0], [s * .20, h - .48, 0], [s * .16, h - .34, 0], [s * .08, h - .38, 0]], .013, 12, 5), IRON, x, y, z);
  l.box(.24, .32, .24, "#ffffff", x, y + h + .16, z); for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(.024, .36, .024, IRON, x + a * .13, y + h + .16, z + b * .13);
  p.box(.32, .03, .32, IRON, x, y + h - .01, z).box(.34, .025, .34, IRON, x, y + h + .34, z).add(lathe([[.26, 0], [.20, .05], [.12, .13], [.07, .17], [.06, .22], [.075, .235], [.02, .28], [.028, .31], [0, .35]], 4), IRON, x, y + h + .35, z, 0, Math.PI / 4);
}

/* running water: white streaks that travel along v */
const flow = new T.MeshStandardMaterial({ color: 0xdfeef2, roughness: .12, transparent: true, depthWrite: false, side: T.DoubleSide });
flow.onBeforeCompile = s => { s.uniforms.uT = WIND; s.vertexShader = "varying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vS = uv;"); s.fragmentShader = "varying vec2 vS; uniform float uT; float fh(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5); } float fn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n { float t=uT*2.4, a=fn(vec2(vS.x*9.,vS.y*5.-t))*.6+fn(vec2(vS.x*21.,vS.y*11.-t*1.7))*.4; diffuseColor.a=(.10+.75*smoothstep(.42,.78,a))*smoothstep(0.,.05,vS.y)*(1.-.35*vS.y); }"); };
/* a still surface with rings that run outwards from where the jets fall */
const pool = new T.MeshPhysicalMaterial({ color: 0x24423f, roughness: .06, ior: 1.6, metalness: 0 });
pool.onBeforeCompile = s => { s.uniforms.uT = WIND; s.vertexShader = "varying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vS = position.xz;"); s.fragmentShader = "varying vec2 vS; uniform float uT;\n" + s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n { vec2 g=vec2(0.); for(int i=0;i<4;i++){ float a=float(i)*1.5708+.785; vec2 q=vS-vec2(cos(a),sin(a))*1.32; float r=length(q); g+=q/max(r,.05)*sin(r*26.-uT*9.+float(i))*exp(-r*2.2)*.22; } g+=.05*vec2(sin(vS.x*7.+uT*1.3),cos(vS.y*8.-uT)); normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }"); };
/* a stone fountain: a round basin, a turned column with a bowl, four jets. r: size, 1 is a basin of 2.2 m */
export function fountain(r = 1) {
  const g = new T.Group(), p = new Pile(), C = "#c3b69e"; p.add(lathe([[2.42, 0], [2.42, .14], [2.26, .16], [2.20, .22], [2.16, .50], [2.20, .56], [2.32, .60], [2.34, .68], [2.30, .74], [1.94, .74], [1.90, .70], [1.90, .30], [0, .28]], 40), C, 0, 0, 0);
  p.add(lathe([[.62, .28], [.62, .62], [.50, .70], [.34, .78], [.25, .95], [.23, 1.15], [.30, 1.42], [.27, 1.55], [.33, 1.60], [.33, 1.65], [.26, 1.70], [.42, 1.80], [.78, 1.92], [1.02, 2.06], [1.05, 2.12], [1.0, 2.14], [.70, 2.03], [.3, 1.99], [.16, 2.02], [.13, 2.22], [.19, 2.36], [.15, 2.46], [.20, 2.52], [.12, 2.62], [.05, 2.70], [0, 2.72]], 32), C, 0, 0, 0); g.add(mesh(p, .02));
  for (const [R, y] of [[1.92, .60], [.92, 2.10]]) { const o = new T.Mesh(new T.CircleGeometry(R, 40).rotateX(-Math.PI / 2), pool); o.position.y = y; o.receiveShadow = true; g.add(o); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), at = (d, y) => new T.Vector3(c * d, y, s * d), t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([at(1.0, 2.11), at(1.10, 2.08), at(1.19, 1.86), at(1.26, 1.45), at(1.31, .98), at(1.34, .60)]), 18, .045, 7, false), flow); { const u = t.geometry.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getY(k), u.getX(k)); } g.add(t); }
  const j = new T.Mesh(new T.CylinderGeometry(.03, .06, .42, 8, 4, true), flow); j.position.y = 2.86; g.add(j); g.scale.setScalar(r); return g;
}

/* a bench of granite: a slab with a worn edge on two shaped feet */
export function bench(p, x, y, z, ry) {
  p.at(x, y, z, ry).box(1.74, .09, .50, "#c2b8a5", 0, .475, 0).box(1.68, .03, .45, "#cbc1ae", 0, .53, 0).box(1.62, .03, .42, "#a89e8c", 0, .418, 0);
  for (const s of [-1, 1]) p.box(.20, .07, .44, "#ada390", s * .60, .035, 0).box(.13, .32, .32, "#b8ae9b", s * .60, .22, 0).box(.18, .05, .40, "#b8ae9b", s * .60, .385, 0);
}
/* a round pot of clay with a rolled rim */
export const pot = (p, x, y, z, r) => p.add(lathe([[0, 0], [r * .62, 0], [r * .66, r * .06], [r * .80, r * .62], [r * .90, r * 1.10], [r * .92, r * 1.18], [r * 1.05, r * 1.22], [r * 1.08, r * 1.36], [r * 1.02, r * 1.42], [r * .90, r * 1.42], [r * .88, r * 1.28], [0, r * 1.26]], 18), "#c96a44", x, y, z);

/* little flags on a cord, from a to b (each [x, y, z]). They hang a little askew and move in the wind */
export function bunting(list) {
  const P = [], C = [], F = [], cols = ["#b23a2e", "#d8ae3a", "#3b648f", "#567f55", "#ece2cc"].map(c => new T.Color(c)), cord = new Pile(), v = (a, b, u) => { const s = Math.sin(u * Math.PI) * .95; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s, a[2] + (b[2] - a[2]) * u]; };
  for (const [a, b] of list) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / .42), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L; cord.add(tube(Array.from({ length: 13 }, (_, i) => v(a, b, i / 12)), .008, 40, 4), "#d8cfba"); for (let k = 1; k < n; k++) { const q = v(a, b, k / n), c = cols[k % 5]; for (const [o, d] of [[-.13, 0], [.13, 0], [0, .34]]) { P.push(q[0] + ux * o, q[1] - d, q[2] + uz * o); C.push(c.r, c.g, c.b); F.push(d / .34, k * 1.7, uz); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("flap", new T.Float32BufferAttribute(F, 3)); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = WIND; s.vertexShader = "attribute vec3 flap; uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { float w=(sin(uT*2.1+flap.y)+.5*sin(uT*4.7+flap.y*2.3)+.6)*.09*flap.x; transformed+=vec3(flap.z,.25*abs(w)*4.,-.6)*w; }"); };
  const o = new T.Group(), f = new T.Mesh(g, m); f.castShadow = true; o.add(f, mesh(cord, 0, false)); return o;
}

/* cloth with stripes that sags between its bars and hangs over the front edge in scallops. w: width, d: depth, h0, h1: height at the back and in front */
export function awning(w, d, h0, h1, a, b, n = 7) {
  const P = [], C = [], I = [], A = new T.Color(a), B = new T.Color(b), S = n * 6, R = 9; const put = (x, y, z, c) => { P.push(x, y, z); C.push(c.r, c.g, c.b); };
  for (let i = 0; i < S; i++) for (const e of [0, 1]) { const u = (i + e) / S, c = Math.floor(i / 6) % 2 ? B : A, k = ((i + e) % 6) / 6 || (e && (i + 1) % 6 === 0 ? 1 : 0); for (let j = 0; j <= R; j++) { const v = j / R, sag = -.05 * Math.sin(v * Math.PI) - .02 * Math.sin(u * Math.PI * n) * Math.sin(v * Math.PI); put((u - .5) * w, h0 + (h1 - h0) * v + sag, d * v, c); } put((u - .5) * w, h1 - .17 - .10 * Math.sin(k * Math.PI), d + .02, c); }
  const row = R + 2; for (let i = 0; i < S; i++) for (let j = 0; j + 1 < row; j++) { const q = (i * 2) * row + j; I.push(q, q + 1, q + row, q + row, q + 1, q + row + 1); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide })); o.castShadow = o.receiveShadow = true; return o;
}
/* a market stall: a counter of planks, a frame of poles, the awning, boxes with fruit underneath */
export function stand(i) {
  const g = new T.Group(), p = new Pile(), W = "#9a7146", c = ["#a8483a", "#3b648f", "#567f55", "#c4983f"][i % 4]; for (const x of [-1.62, 1.62]) { p.cyl(.045, .05, 2.86, 8, W, x, 1.43, -.72).cyl(.045, .05, 2.36, 8, W, x, 1.18, .94).cyl(.03, .03, 1.75, 6, W, x, 2.58, .12, Math.PI / 2 + .30); } p.cyl(.03, .03, 3.3, 6, W, 0, 2.84, -.72, 0, Math.PI / 2).cyl(.03, .03, 3.3, 6, W, 0, 2.33, .94, 0, Math.PI / 2);
  for (let k = 0; k < 6; k++) p.box(3.5, .045, .158, k % 2 ? "#b58a55" : "#a87f4d", 0, 1.125, -.02 + k * .165); for (let k = 0; k < 17; k++) p.box(.19, .98, .03, k % 3 ? "#a87f4d" : "#94693e", -1.6 + k * .2, .56, .84); p.box(3.4, .08, .05, "#8a6238", 0, .95, .82).box(3.4, .08, .05, "#8a6238", 0, .22, .82);
  for (const x of [-1.6, 1.6]) p.box(.05, .98, .8, "#94693e", x, .56, .42); g.add(mesh(p, .02)); const a = awning(3.62, 2.24, 2.92, 2.40, "#ece3cf", c, 9); a.position.z = -.90; g.add(a); return g;
}

/* a limb that gets thinner: through the points, from radius a to radius b */
export function limb(pts, a, b, n = 7, m = 7) {
  const c = new T.CatmullRomCurve3(pts), g = new T.TubeGeometry(c, n, 1, m, false), q = g.attributes.position, v = new T.Vector3(), o = new T.Vector3(); for (let i = 0; i <= n; i++) { const u = i / n, r = a + (b - a) * u; c.getPointAt(u, o); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j, w = 1 + .10 * Math.sin(j / m * Math.PI * 4 + i); v.fromBufferAttribute(q, k).sub(o).multiplyScalar(r * w).add(o); q.setXYZ(k, v.x, v.y, v.z); } } return g;
}
/* a tree of the avenue (plane, lime): a trunk that flares at the foot, boughs that fork twice, and twigs with leaves at the outer ends, so that the sky shows between them */
export function avenue(p, x, y, z, s) {
  const W = "#75604b", id = Math.abs(Math.round(x * 13 + z * 7)), r = k => h2(id + k, 611), P = (a, b, c) => new T.Vector3(a, b, c), top = 1.95 + r(1) * .35, lx = (r(2) - .5) * .3, lz = (r(3) - .5) * .3, put = g => p.add(g, W, x, y, z), greens = ["#5f7443", "#6b7d49", "#556a3e", "#758551"], base = new T.Color(greens[id % 4]), c = new T.Color();
  put(limb([P(0, -.1, 0), P(.01, .22, 0), P(lx * .3, 1.0, lz * .3), P(lx, top, lz)].map(q => q.multiplyScalar(s)), .20 * s, .145 * s, 8, 9)); put(limb([P(0, -.1, 0), P(0, .12, 0), P(0, .34, 0)].map(q => q.multiplyScalar(s)), .31 * s, .17 * s, 3, 9));
  const tips = [], n = 6; for (let i = 0; i < n; i++) { const a = i * 2.39996 + r(4), up = i === 0 ? 1.7 : .85 + r(i + 10) * .75, out = i === 0 ? .15 : .75 + r(i + 20) * .45, h = top - (i === 0 ? .1 : r(i + 30) * .35), A = P(lx * h / top, h, lz * h / top), B = P(A.x + Math.cos(a) * out * .55, h + up * .42, A.z + Math.sin(a) * out * .55), D = P(A.x + Math.cos(a) * out, h + up, A.z + Math.sin(a) * out), k = .088 - .02 * r(i + 40); put(limb([A, B, D].map(q => q.clone().multiplyScalar(s)), k * s, k * .55 * s, 5, 6));
    for (let j = 0; j < 4; j++) { const e = a + (j - 1.5) * .75 + (r(i * 5 + j) - .5) * .5, l = .5 + .4 * r(i * 7 + j + 50), b = j < 2 ? B.clone().lerp(D, .55) : D, t = P(b.x + Math.cos(e) * l, b.y + .15 + .55 * r(i * 9 + j + 70), b.z + Math.sin(e) * l); put(limb([b, b.clone().lerp(t, .5).add(P(0, .06, 0)), t].map(q => q.clone().multiplyScalar(s)), .042 * s, .014 * s, 3, 5)); tips.push(t, b.clone().lerp(t, .45)); } }
  const mid = P(lx, top + 1.15, lz); for (let i = 0; i < tips.length; i++) for (let j = 0; j < 7; j++) { const t = tips[i], q = k => h2(i * 31 + j * 7 + k, id + 77), o = P(q(1) - .5, q(2) - .4, q(3) - .5).multiplyScalar(.62), d = P(o.x, o.y, o.z).multiplyScalar(1.6).add(t.clone().sub(mid).multiplyScalar(.5)).add(P(0, .1, 0)), e = t.clone().add(o.multiplyScalar(.55)), f = e.clone().sub(mid); c.copy(base).multiplyScalar((.62 + .26 * Math.min(1.5, f.length()) + .12 * f.y) * (.84 + .32 * q(4)));
    p.leaf(LEAF.broad, c, x + e.x * s, y + e.y * s, z + e.z * s, [d.x, d.y, d.z], (.52 + .26 * q(5)) * s, [f.x, f.y + .4, f.z], q(6) * 3.14); }
}

/* smoke and dust: n soft puffs that always face you, each a torn cloud of its own. set(i, x, y, z, size, alpha, seed) */
export class Vapour extends T.Mesh {
  constructor(n) {
    const q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute("position", q.attributes.position); const at = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), as = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute("spot", at); g.setAttribute("look", as); g.instanceCount = 0;
    super(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { colour: { value: new T.Color() }, up: { value: new T.Vector3(0, 1, 0) } },
      vertexShader: "attribute vec4 spot; attribute vec2 look; varying vec2 p; varying vec2 vL; void main(){ p=position.xy*2.; vL=look; vec4 m=viewMatrix*vec4(spot.xyz,1.); m.xy+=position.xy*spot.w; gl_Position=projectionMatrix*m; }",
      fragmentShader: `varying vec2 p; varying vec2 vL; uniform vec3 colour; float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.2)))*43758.5); } float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float cloud(vec2 q){ return n(q)*.5+n(q*2.1+3.)*.28+n(q*4.3+7.)*.15+n(q*8.7)*.07; }
        void main(){ float r=dot(p,p); if(r>1.) discard; vec2 q=p*1.7+vL.y; float c=cloud(q), d=cloud(q+vec2(.12,.22)); float a=pow(1.-r,1.5)*smoothstep(.25,.62,c+.22*(1.-r)); gl_FragColor=vec4(colour*(.86+.9*(c-d)+.10*p.y),clamp(a*vL.x,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` }));
    this.at = at; this.as = as; this.frustumCulled = false; this.renderOrder = 3;
  }
  set(i, x, y, z, s, a, seed) { this.at.setXYZW(i, x, y, z, s); this.as.setXY(i, a, seed % 97); }
  done(n) { this.geometry.instanceCount = n; this.visible = n > 0; this.at.needsUpdate = this.as.needsUpdate = true; }
}
/* the glow around the lamps of cars: spot = where, tint = its colour times how much of it you see */
export class Glows extends T.Points {
  constructor(n) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("tint", new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0);
    super(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 1 } }, vertexShader: "attribute vec3 tint; uniform float h; varying vec3 c; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); c=tint*smoothstep(170.,60.,-p.z); p.xyz*=1.-.25/max(1.,length(p.xyz)); gl_Position=projectionMatrix*p; gl_PointSize=clamp(h*projectionMatrix[1][1]*.55/-p.z,3.,300.); }", fragmentShader: "varying vec3 c; void main(){ float a=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(c*(a*a*a*.35+pow(a,10.)*.9),1.); }" })); this.frustumCulled = false; this.n = 0;
  }
  put(x, y, z, r, g, b) { const p = this.geometry.attributes; if (this.n >= p.position.count) return; p.position.setXYZ(this.n, x, y, z); p.tint.setXYZ(this.n++, r, g, b); }
  done(h) { this.material.uniforms.h.value = h; this.geometry.setDrawRange(0, this.n); this.visible = this.n > 0; this.geometry.attributes.position.needsUpdate = this.geometry.attributes.tint.needsUpdate = true; this.n = 0; }
}

const rnd = (a, b) => h2(a * 7.13 + 3, b * 3.77 + 811), grown = (g, x, y, z) => { g.position.set(x, y, z); return g; };
/* a pail of zinc, as at a well */
const pail = (p, x, y, z, r) => p.add(lathe([[0, 0], [r * .74, 0], [r * .76, r * .04], [r * .98, r * 1.5], [r * 1.03, r * 1.52], [r * 1.03, r * 1.58], [r * .97, r * 1.57], [r * .73, r * .1], [0, r * .1]], 20), "#8f979b", x, y, z);
/* loose straw: a rounded heap with stalks sticking out of it on all sides */
export function hay(p, x, y, z, r, h, n = 420, sx = 1) {
  const g = new T.SphereGeometry(1, 22, 12, 0, 6.2832, 0, 1.75), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), k = 1 + .10 * Math.sin(X * 5 + Z * 3 + x) + .08 * Math.sin(Z * 7 - Y * 4 + z); a.setXYZ(i, X * r * sx * k * .93, Math.max(-.1, Y * h * k * .93), Z * r * k * .93); } const from = p.p.length; p.add(g, "#c49c52", x, y, z);
  const C = ["#cfae5a", "#c29f48", "#dcc274", "#c0a052", "#e4ce8c"]; for (let i = 0; i < n; i++) { const f = i * 2.39996, u = rnd(i, 1), s = Math.sqrt(1 - u * u), X = Math.cos(f) * s, Z = Math.sin(f) * s, px = x + X * r * sx * .97, py = y + u * h * .97, pz = z + Z * r * .97, e = rnd(i, 2) * 6.28, l = .10 + .20 * rnd(i, 3), dx = Math.cos(e) * l + X * .07, dy = (rnd(i, 4) - .55) * l * .9 + .02, dz = Math.sin(e) * l + Z * .07, w = .006 + .005 * rnd(i, 5), c = C[i % 5]; p.tri([[px - dz * w / l, py + w, pz + dx * w / l], [px + dz * w / l, py - w, pz - dx * w / l], [px + dx, py + dy, pz + dz]], c).tri([[px + dz * w / l, py - w, pz - dx * w / l], [px - dz * w / l, py + w, pz + dx * w / l], [px + dx, py + dy, pz + dz]], c); } p.straw(from, x, y - h * .25, z);
}
/* the well in the yard: courses of rough stone, a coping of slabs, a windlass with a crank, a pail on its rope, a little tiled roof */
export function well() {
  const g = new T.Group(), s = new Pile(), p = new Pile(), W = "#76552f", C = ["#a2947c", "#8f836f", "#b3a68c", "#9b8a70"];
  for (let r = 0; r < 4; r++) for (let k = 0, n = 13, a = r * .37; k < n; k++) { const f = 6.2832 / n * (.93 + .03 * rnd(k, r)), i = k + r * 20, R0 = .70, R1 = .92 + .035 * rnd(i, 3) - r * .012, H = .205; const q = new T.CylinderGeometry(R1, R1 + .008, H, 3, 1, false, a, f), b = new T.CylinderGeometry(R0, R0, H, 3, 1, true, a, f); b.scale(-1, 1, 1); s.add(q, C[Math.floor(rnd(i, 4) * 4)], 0, .10 + r * .222, 0, (rnd(i, 5) - .5) * .02, 0, (rnd(i, 6) - .5) * .02); a += 6.2832 / n; }
  s.add(lathe([[.66, .10], [.66, .9], [.68, .97], [.94, .97], [.985, .95], [1.0, .90], [.985, .86], [.93, .85]], 30), "#b9ad95", 0, 0, 0); s.cyl(.90, .92, .84, 26, "#4d4438", 0, .44, 0); g.add(mesh(s, .03, true, schist));
  const w = grown(new T.Mesh(new T.CircleGeometry(.68, 28).rotateX(-Math.PI / 2), pool), 0, .885, 0); w.receiveShadow = true; g.add(w);
  for (const e of [-.80, .80]) p.box(.12, 1.52, .12, W, e, 1.70, 0).box(.07, .5, .07, W, e, 2.2, .20, 0, -.85).box(.07, .5, .07, W, e, 2.2, -.20, 0, .85); p.box(1.9, .11, .11, W, 0, 2.42, 0); for (const f of [-1, 1]) p.box(2.0, .07, .09, W, 0, 2.38, f * .66);
  p.cyl(.075, .075, 1.5, 12, "#8d6a40", 0, 1.76, 0, 0, Math.PI / 2).cyl(.018, .018, .2, 6, IRON, .92, 1.76, 0, 0, Math.PI / 2).box(.03, .30, .035, IRON, 1.01, 1.64, 0).cyl(.02, .02, .16, 8, "#8d6a40", 1.08, 1.51, 0, 0, Math.PI / 2); for (let k = 0; k < 11; k++) p.add(new T.TorusGeometry(.085, .013, 5, 14), "#c2ae83", -.10 + k * .021, 1.76, 0, 0, Math.PI / 2); p.cyl(.012, .012, .42, 6, "#c2ae83", .01, 1.56, .084).add(tube([[-.17, 1.17, .084], [-.13, 1.31, .084], [.01, 1.37, .084], [.15, 1.31, .084], [.19, 1.17, .084]], .009, 14, 5), "#71777a"); pail(p, .01, .93, .084, .175);
  p.roof(2.2, .58, 1.62, "#c4643f", 0, 2.42, 0).crest(2.2, .58, 1.62, 0, 2.42, 0); g.add(mesh(p, .02)); return g;
}
/* the donkeys' stable: posts with braces on stone feet, rails and boards, a manger with hay, and the heap outside */
export function stable() {
  const p = new Pile(), W = "#74532f", g = new T.Group(); p.box(6, .12, 3.4, "#9c8c70", 0, .03, 0); for (const x of [-2.9, 0, 2.9]) for (const z of [-1.5, 1.5]) { p.box(.34, .22, .34, "#a79c88", x, .1, z).cyl(.10, .115, 2.8, 10, W, x, 1.52, z); for (const e of [-1, 1]) if (Math.abs(x + e) < 3) p.box(.09, .75, .09, W, x + e * .27, 2.58, z, 0, 0, -e * .8); }
  for (const z of [-1.5, 1.5]) p.box(6.3, .16, .14, W, 0, 2.88, z); for (let i = 0; i < 11; i++) for (const f of [-1, 1]) p.box(.07, .09, 2.35, W, -3.1 + i * .62, 3.45, f * .98, 0, f * .515);
  for (let i = 0; i < 30; i++) p.box(.185, 1.52 + .07 * rnd(i, 7), .035, ["#8f6b40", "#9d7848", "#80603a"][i % 3], -2.86 + i * .197, .86, -1.58, 0, 0, (rnd(i, 8) - .5) * .02); for (const x of [-2.95, 2.95]) for (const y of [.55, 1.05]) p.box(.07, .15, 3, "#8f6b40", x, y, 0);
  p.box(1.9, .06, .62, W, -1.5, .42, -1.12).box(1.9, .34, .05, "#8f6b40", -1.5, .60, -.82).box(.05, .34, .62, "#8f6b40", -2.45, .60, -1.12).box(.05, .34, .62, "#8f6b40", -.55, .60, -1.12); for (const x of [-2.4, -.6]) p.box(.09, .45, .5, W, x, .22, -1.12); hay(p, -1.5, .58, -1.14, .27, .36, 200, 3.2); hay(p, 3.95, 0, .6, .78, .82, 760);
  for (let i = 0; i < 90; i++) { const x = (rnd(i, 11) - .5) * 5.4, z = (rnd(i, 12) - .5) * 2.8, a = rnd(i, 13) * 6.3; p.box(.22, .006, .008, i % 2 ? "#cfae5a" : "#c29f48", x, .098, z, a); }
  p.cyl(.031, .031, 1.3, 7, "#a27c4c", 3.35, .74, .15, .22, .1); for (let k = -1; k < 2; k++) p.cyl(.006, .004, .34, 5, IRON, 3.40 + k * .05, 1.52, .29, .3, .1);
  p.roof(6.8, 1.18, 4.2, "#b35a38", 0, 2.95, 0).crest(6.8, 1.18, 4.2, 0, 2.95, 0); g.add(mesh(p, .03));
  /* the water trough: a barrel cut in half */ const q = new Pile(); q.add(lathe([[0, 0], [.27, 0], [.33, .32], [.32, .62], [.29, .62], [.29, .5], [0, .5]], 20), "#6e5236", -3.45, .02, 1.1); for (const y of [.14, .50]) q.add(new T.TorusGeometry(y < .2 ? .302 : .332, .012, 5, 24).rotateX(Math.PI / 2), IRON, -3.45, y, 1.1); g.add(mesh(q)); g.add(grown(new T.Mesh(new T.CircleGeometry(.30, 24).rotateX(-Math.PI / 2), pool), -3.45, .575, 1.1)); return g;
}
/* corrugated iron: w wide, d deep, waves across the width */
function iron(w, d, wave = .076, amp = .012) { const n = Math.round(w / wave * 5), g = new T.PlaneGeometry(w, d, n, 1).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.sin(a.getX(i) / wave * 6.2832) * amp); g.computeVertexNormals(); return g; }
const rust = new T.MeshStandardMaterial({ color: 0x8d9494, roughness: .55, metalness: .35, side: T.DoubleSide }); rust.onBeforeCompile = s => { s.vertexShader = "varying vec3 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vS=position;"); s.fragmentShader = "varying vec3 vS; float rh(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5); } float rn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y); } float rv=0.;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n { vec2 q=vec2(vS.x,vS.z+vS.y); rv=rn(q*vec2(1.7,.5))*.45+rn(q*vec2(7.,1.6))*.33+rn(q*23.)*.22; float r=smoothstep(.50,.66,rv); diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.5*rn(q*vec2(3.,.7))),mix(vec3(.17,.065,.03),vec3(.32,.14,.06),rn(q*40.)),r); rv=r; }").replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(roughness,.95,rv);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=metalness*(1.-rv);"); };
/* the shed for the vehicles: a frame, boards that have turned grey, a roof of corrugated iron, drums and boxes */
export function shed() {
  const g = new T.Group(), p = new Pile(), B = ["#8b7355", "#7d6749", "#958063", "#86704f"], W = "#6c5436"; p.box(5.6, .12, 3.6, "#a59c89", 0, .05, 0);
  for (let i = 0; i < 29; i++) p.box(.18, 2.62, .03, B[Math.floor(rnd(i, 21) * 4)], -2.62 + i * .187, 1.36 + .03 * rnd(i, 22), -1.7, 0, 0, (rnd(i, 23) - .5) * .012); for (const s of [-1, 1]) for (let i = 0; i < 18; i++) p.box(.03, 2.62 + s * .27 - .0, .18, B[Math.floor(rnd(i, 24 + s) * 4)], s * 2.7, 1.36 + s * .135, -1.6 + i * .187, 0, (rnd(i, 26 + s) - .5) * .012);
  for (const x of [-2.62, 0, 2.62]) { p.box(.13, 2.7 + x * .1, .13, W, x, 1.38 + x * .05, -1.6); if (x) p.box(.15, 2.7 + x * .1, .15, W, x, 1.38 + x * .05, 1.6); } for (const y of [.7, 1.9]) p.box(5.2, .11, .06, W, 0, y, -1.64); for (const z of [-1.6, 0, 1.6]) p.box(5.7, .15, .09, W, 0, 2.72, z, 0, 0, .1);
  const drum = (x, z, c) => p.add(lathe([[0, 0], [.285, 0], [.295, .02], [.285, .05], [.285, .28], [.298, .30], [.285, .32], [.285, .57], [.298, .59], [.285, .61], [.285, .85], [.295, .87], [.29, .885], [.275, .875], [0, .87]], 22), c, x, .11, z).cyl(.03, .03, .03, 10, IRON, x + .16, 1.0, z); drum(-2.15, -1.2, "#7d3226"); drum(-1.48, -1.28, "#33597d"); drum(-1.84, -.62, "#4e5a50");
  const box = (x, y, z, w, h, d, a) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v, e, bw, bh, bd, k) => p.box(bw, bh, bd, k, x + u * c + e * s, y + v, z - u * s + e * c, a); for (let i = 0; i < 3; i++) for (const f of [-1, 1]) { q(0, h * (i + .5) / 3, f * d / 2, w, h / 3 - .02, .02, B[i]); q(f * w / 2, h * (i + .5) / 3, 0, .02, h / 3 - .02, d, B[i + 1]); } for (const e of [-1, 1]) for (const f of [-1, 1]) q(e * (w / 2 - .03), h / 2, f * (d / 2 + .015), .06, h, .02, W); q(0, h - .02, 0, w - .02, .02, d - .02, B[1]); }; box(1.8, .11, -1.05, .9, .62, .8, 0); box(1.76, .73, -1.08, .66, .46, .56, .2); box(.85, .11, -1.2, .6, .4, .5, -.15);
  /* a ladder, a coil of rope, old tyres */ for (const e of [-.18, .18]) p.box(.04, 2.3, .05, "#a27c4c", .2 + e, 1.24, -1.42, 0, -.12); for (let k = 0; k < 7; k++) p.cyl(.014, .014, .36, 6, "#a27c4c", .2, .4 + k * .3, -1.52 + (k * .3 - .84) * -.12 + .1, 0, Math.PI / 2); for (let k = 0; k < 3; k++) p.add(new T.TorusGeometry(.27, .10, 9, 22).rotateX(Math.PI / 2), "#1c1c1d", 2.15, .21 + k * .19, .05, 0, 0, (k - 1) * .03);
  g.add(mesh(p, .02)); for (let i = 0; i < 7; i++) { const o = new T.Mesh(iron(.90, 4.2), rust); const x = -2.58 + i * .86; o.position.set(x, 2.825 + x * .1 + (i % 2) * .008, .02); o.rotation.z = .1; o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}

/* a cask lying on its side along x */
export function cask(p, x, y, z, r, l, ry = 0) { const g = lathe([[0, -.5], [.78, -.5], [.80, -.53], [.84, -.53], [.93, -.30], [1, 0], [.93, .30], [.84, .53], [.80, .53], [.78, .5], [0, .5]].map(q => [q[0] * r, q[1] * l]), 18); p.add(g, "#8f6538", x, y, z, 0, ry, Math.PI / 2); const c = Math.cos(ry), s = Math.sin(ry); for (const [u, k] of [[-.44, .885], [-.20, .975], [.20, .975], [.44, .885]]) p.add(new T.CylinderGeometry(r * k + .006, r * k + .006, .035, 18, 1, true), "#3a3633", x + u * l * c, y, z - u * l * s, 0, ry, Math.PI / 2); }
/* a barco rabelo, the flat boat that carried port wine down the Douro: a hull of overlapping planks, a square sail, casks, and the long oar it is steered with */
export function boat() {
  const g = new T.Group(), p = new Pile(), L = 4.0, N = 26, R = 7, wide = u => 1.04 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.5)), .62) + .015, gun = u => .40 + (u > 0 ? .85 : .62) * Math.pow(Math.abs(u), 3), keel = u => -.42 + (gun(u) + .30) * Math.pow(Math.abs(u), 5), at = (u, v, s, o = 0) => [u * L, keel(u) + (gun(u) - keel(u)) * v, s * (wide(u) * Math.pow(v, .42) + o)], C = ["#5e4125", "#6d4c2c", "#644626", "#735230"];
  for (const s of [-1, 1]) for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, b = a + 2 / N, v0 = j / R, v1 = (j + 1) / R, o0 = .028, o1 = 0, A = at(a, v0, s, o0), B = at(b, v0, s, o0), D = at(b, v1, s, o1), E = at(a, v1, s, o1), c = C[(j * 3 + Math.floor(i / 9) + (s > 0)) % 4]; s > 0 ? p.tri([A, B, D], c).tri([A, D, E], c) : p.tri([A, D, B], c).tri([A, E, D], c); if (j) { const A0 = at(a, v0, s, 0), B0 = at(b, v0, s, 0); p.tri([A0, B0, B], "#2c1d10").tri([A0, B, A], "#2c1d10"); } }
  const rail = s => Array.from({ length: 17 }, (_, i) => { const u = -1 + i / 8, q = at(u, 1, s); return [q[0], q[1] + .02, q[2]]; }); for (const s of [-1, 1]) p.add(tube(rail(s), .045, 40, 6), "#7d5a35"); p.add(tube([[L - .12, .2, 0], [L + .02, 1.0, 0], [L + .10, 1.52, 0]], .06, 6, 6), "#54391f").add(tube([[-L + .12, .1, 0], [-L - .02, .8, 0], [-L - .06, 1.22, 0]], .06, 6, 6), "#54391f");
  for (let i = 0; i < 34; i++) { const u = -.84 + i * 1.68 / 33, w = wide(u) * .9; p.box(.205, .04, w * 2, i % 3 ? "#93704a" : "#866440", u * L, -.02 + .3 * Math.pow(Math.abs(u), 4), 0); } for (const u of [-.5, -.05, .38, .7]) p.box(.2, .06, wide(u) * 1.92, "#7d5a35", u * L, gun(u) - .08, 0);
  /* mast, yard, stays */ p.cyl(.05, .085, 5.2, 10, "#8a6a42", .45, 2.4, 0).cyl(.05, .05, .1, 10, "#54391f", .45, 5.0, 0); p.add(tube([[.5, 4.62, -1.75], [.5, 4.72, 0], [.5, 4.62, 1.75]], .045, 14, 7), "#8a6a42"); for (const [a, b] of [[[.45, 4.95, 0], [3.9, 1.35, 0]], [[.45, 4.95, 0], [-3.7, 1.0, 0]], [[.45, 4.8, 0], [-.35, .45, 1.0]], [[.45, 4.8, 0], [-.35, .45, -1.0]], [[.62, 2.05, 1.62], [-1.5, .5, .95]], [[.62, 2.05, -1.62], [-1.5, .5, -.95]]]) { const m = a.map((v, i) => (v + b[i]) / 2); m[1] -= .05; p.add(tube([a, m, b], .010, 8, 4), "#b9a67d"); }
  /* the platform of the helmsman and the oar */ for (const x of [-3.2, -2.1]) for (const s of [-.5, .5]) p.cyl(.035, .04, 1.3, 7, "#7d5a35", x, .62, s * (x < -3 ? .8 : 1.2)); for (let i = 0; i < 7; i++) p.box(.18, .035, 1.25, "#93704a", -3.25 + i * .19, 1.28, 0); p.add(tube([[-1.7, 2.1, 0], [-3.4, 1.42, 0], [-6.2, .18, 0]], .045, 10, 7), "#8a6a42").box(1.5, .05, .34, "#7d5a35", -6.6, .02, 0, 0, 0, .41);
  for (let i = 0; i < 5; i++) for (const s of [-.42, .42]) cask(p, -1.55 + i * .74 + (i > 2 ? .35 : 0), .31, s, .29, .66); for (let i = 0; i < 2; i++) cask(p, -1.18 + i * .74, .78, 0, .29, .66); g.add(mesh(p, .03, true, toon2));
  /* the sail, full of wind */ const q = new T.PlaneGeometry(3.4, 2.7, 24, 18), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / 1.7, y = a.getY(i) / 1.35, w = 1 - .10 * (1 - y) * .5 * 0; a.setXYZ(i, .56 + .52 * (1 - x * x * .8) * (1 - Math.pow(y, 2) * .75) * (1 - .3 * y) + .018 * Math.sin(x * 19) * (y + 1), 3.30 + y * 1.32 - .07 * x * x * (1 - y), x * 1.7 * w); } q.computeVertexNormals();
  const sail = new T.MeshStandardMaterial({ color: 0xe6dcc4, roughness: .95, side: T.DoubleSide }); sail.onBeforeCompile = s => { s.vertexShader = "varying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vS=uv;"); s.fragmentShader = "varying vec2 vS;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n { float f=fract(vS.x*7.); float e=min(f,1.-f); diffuseColor.rgb*=1.-.22*(1.-smoothstep(.0,.05,e)); diffuseColor.rgb*=.92+.08*sin(floor(vS.x*7.)*2.3); diffuseColor.rgb*=1.-.25*smoothstep(.35,.0,vS.y)*fract(sin(floor(vS.x*7.)*7.7)*43.); }"); };
  const o = new T.Mesh(q, sail); o.castShadow = o.receiveShadow = true; g.add(o);
  const wk = new T.Mesh(new T.RingGeometry(1.1, 1.38, 40), new T.MeshBasicMaterial({ color: "#eef6f4", transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false })); wk.rotation.x = -Math.PI / 2; wk.scale.set(2.8, 1, 1.15); wk.position.y = .04; g.add(wk); g.userData.wake = wk; return g;
}
