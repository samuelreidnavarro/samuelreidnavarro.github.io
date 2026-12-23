/* Olival: the things that stand in the streets. Lamps, fountains, benches, flags, awnings: turned, bent and chamfered as a mason, a smith or a tailor would make them */
import * as T from "./three.full.js?v=147";
import { Pile, mesh, toon2 } from "./models.js?v=147";
import { WIND, LEAF } from "./real.js?v=147";
import { h2 } from "./map.js?v=147";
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
