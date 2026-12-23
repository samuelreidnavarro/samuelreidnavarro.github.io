// materials: physically based, with the few extra lines that leaves, ground and net need
import * as T from "./three.js?v=3";
export const SUN = new T.Vector3(-.74, .50, .42).normalize();
export const expo = (e, f) => e + 10 * Math.round(f * 100);
export const U = { uT: { value: 0 }, uHit: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, -99, 0, 0)) }, uDir: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 99)) }, uNet: { value: null }, uShake: { value: new T.Vector4(0, -99, 0, 0) }, uFocus: { value: 0 } };
// focus: everything turns black and white, only olives shine like gold. It rides on the exposure, a number that every material knows already: tens are the focus (100 of them is all of it), the rest is the exposure itself
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) { float k = floor( toneMappingExposure * .1 ), f = k * .01; vec3 c = ACESFilmicToneMapping( color * ( toneMappingExposure - 10. * k ) / toneMappingExposure ); float l = dot( c, vec3( .3, .59, .11 ) );
#ifdef OLIVE
 return mix( c, vec3( 1., .62, .09 ) * ( .75 + 1.6 * l ) + l * .25, f );
#else
 return mix( c, vec3( l * l * .55 + l * .22 ), f );
#endif
}`);
// everything on the tree moves by this one rule: a breath of wind, and the last four blows running through the crown
export const SWAY = `uniform float uT; uniform vec4 uHit[4]; uniform vec4 uDir[4]; uniform vec4 uShake;
vec3 sway(vec3 p, float f){ float g=.5+.5*sin(uT*.55+p.x*.6+p.z*.4); vec3 o=vec3(sin(uT*1.7+p.x*2.1+p.y*1.3),.4*sin(uT*2.3+p.z*3.),cos(uT*1.5+p.z*2.+p.y))*.011*g*f; o+=vec3(sin(uT*7.+p.x*19.+p.y*11.),sin(uT*8.3+p.z*23.),cos(uT*6.1+p.y*17.))*.0022*g*f;
 for(int i=0;i<4;i++){ vec3 d=p-uHit[i].xyz; float t=uDir[i].w-length(d)*.05; if(t>0.&&t<2.4){ float a=uHit[i].w*exp(-dot(d,d)*2.6)*exp(-t*3.1)*f; o+=(uDir[i].xyz*sin(t*21.+p.y*2.)+vec3(sin(p.x*31.+t*33.),cos(p.y*27.+t*37.),sin(p.z*29.+t*31.))*.3)*a; } }
 if(uShake.w>0.){ vec3 d=p-uShake.xyz; float a=uShake.w*exp(-dot(d,d)*.9)*f; o+=vec3(sin(uT*95.+p.y*9.),sin(uT*88.+p.x*11.),cos(uT*91.+p.z*9.))*a; } return o; }
`;
const INST = `#ifdef USE_INSTANCING
  { vec3 w=(instanceMatrix*vec4(transformed,1.)).xyz, o=sway(w,fl); mat3 m=mat3(instanceMatrix); transformed+=(o*m)/dot(m[0],m[0]); }
#else
  transformed+=sway(transformed,fl);
#endif`;
const attr = o => o.perInstance ? "attribute float iflex;" : "attribute float flex;";
export function swaying(m, o = {}) {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (prev) prev(s, r); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${SWAY}${o.fixed === undefined ? attr(o) : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n float fl=${o.fixed !== undefined ? o.fixed : o.perInstance ? "iflex" : "flex"};\n${INST}`); }; m.customProgramCacheKey = () => (o.key || "") + "sway" + JSON.stringify(o); return m;
}
export const depthOf = o => swaying(new T.MeshDepthMaterial({ side: T.DoubleSide }), { ...o, key: "d" });
const THROUGH = c => `{ float bk=saturate(dot(-geometryNormal,directLight.direction)); float vw=pow(saturate(dot(-geometryViewDir,directLight.direction)),4.); reflectedLight.directDiffuse+=directLight.color*bk*(${c})*RECIPROCAL_PI*(1.+1.6*vw); }`;
// olive leaves: dull dark green and a little shiny above, silver felt below, yellow-green when the sun shines through
export function leafMat(o = {}) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute float kind; varying float vK, vAo, vR; ${o.single ? "" : "attribute float ao;"}`).replace("#include <uv_vertex>", `#include <uv_vertex>\n vK=kind; ${o.single ? "vAo=1.; vR=.5;" : "vAo=ao;"}\n #if defined(USE_INSTANCING) && ${o.single ? 0 : 1}\n vR=fract(sin(float(gl_InstanceID)*12.9898+floor(float(gl_VertexID)/6.)*4.1)*43758.5);\n #elif ${o.single ? 0 : 1}\n vR=fract(sin(floor(float(gl_VertexID)/4.)*4.1)*43758.5);\n #endif`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vK, vAo, vR;").replace("#include <color_fragment>", `vec3 topc=mix(vec3(.075,.098,.050),vec3(.150,.170,.092),vR); topc=mix(topc,vec3(.30,.27,.09),step(.965,vR)); vec3 low=mix(vec3(.30,.325,.255),vec3(.39,.405,.33),vR); vec3 lc=gl_FrontFacing?topc:low; diffuseColor.rgb=mix(vec3(.16,.135,.095),lc,vK);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=(gl_FrontFacing&&vK>.5)?.40:.85;").replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>\n${THROUGH("vec3(.17,.20,.045)*vK")}`).replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=vAo; reflectedLight.indirectSpecular*=vAo*vAo; reflectedLight.directDiffuse*=.55+.45*vAo;"); }; return m;
}
export function barkMat(t) { return new T.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new T.Vector2(1.5, 1.5), roughness: .95 }); }
// loose olives and hanging ones: wax bloom on the skin, colour of each its own
export function oliveMat() {
  const m = new T.MeshStandardMaterial({ roughness: .3 }); m.defines.OLIVE = ""; m.onBeforeCompile = s => { s.uniforms.uFocus = U.uFocus; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uFocus; varying vec3 vO; varying float vI;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed*=1.+.35*uFocus; vO=position*60.; vI=fract(float(gl_InstanceID)*.61803);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vO; varying float vI; float hh(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); } float blo;`).replace("#include <color_fragment>", `#include <color_fragment>\n vec3 q=vO+vI*50.; float a=vn(q*1.6), b=vn(q*9.); blo=smoothstep(.45,.8,a)*.5*(1.-smoothstep(.10,.22,diffuseColor.g)); diffuseColor.rgb*=.8+.4*a; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.15,.20),blo*.55); diffuseColor.rgb+=step(.86,b)*vec3(.03,.026,.02);`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.24,.62,blo*1.6);"); }; m.customProgramCacheKey = () => "olive"; return m;
}
// ground: earth, dry and green grass and moss, mixed by the map of the place
export function groundMat(dirt, grass, splat, size) {
  const m = new T.MeshStandardMaterial({ roughness: .97 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { dA: { value: dirt.map }, dN: { value: dirt.normalMap }, gA: { value: grass.map }, gN: { value: grass.normalMap }, sp: { value: splat } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform sampler2D dA,dN,gA,gN,sp; vec3 gn; float gao;").replace("#include <color_fragment>", `vec2 p=vW.xz; vec4 S=texture2D(sp,p/${size.toFixed(1)}+.5); mat2 R=mat2(.8,.6,-.6,.8); vec4 d1=texture2D(dA,p*.62), d2=texture2D(dA,R*p*.17), g1=texture2D(gA,p*.95), g2=texture2D(gA,R*p*.31);
      vec3 dc=d1.rgb*(.55+1.1*d2.rgb/vec3(.19,.13,.085)*.45), gc=mix(g1.rgb,g2.rgb,.4); float gl=dot(gc,vec3(.33)); gc=mix(gc*vec3(1.05,1.02,.92),gl*vec3(.72,1.05,.30),S.b*.75); float w=smoothstep(-.12,.12,S.r-.5+(g1.a-d1.a)*.55+(g2.a-d2.a)*.25); diffuseColor.rgb=mix(dc,gc,w)*S.g; gao=S.g*(.6+.4*mix(d1.a,g1.a,w)); gn=mix(texture2D(dN,p*.62).xyz,texture2D(gN,p*.95).xyz,w)*2.-1.; gn.xy+=(texture2D(dN,R*p*.17).xy*2.-1.)*R*.6;`)
      .replace("#include <normal_fragment_maps>", "{ vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz); nw=normalize(nw*gn.z+vec3(gn.x,0.,gn.y)*1.1); normal=normalize((viewMatrix*vec4(nw,0.)).xyz); }").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=gao; reflectedLight.indirectSpecular*=gao;"); }; return m;
}
export function rockMat(t) { const m = new T.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new T.Vector2(1.3, 1.3), roughness: .88 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>\n#ifdef USE_INSTANCING\n vMapUv=vMapUv*length(instanceMatrix[0].xyz)+fract(float(gl_InstanceID)*vec2(.618,.377)); vNormalMapUv=vMapUv;\n#endif`); }; return m; }
export function grassMat() {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform sampler2D uNet; varying float vH; attribute float tip;").replace("#include <begin_vertex>", `#include <begin_vertex>\n vH=tip; { vec3 w=instanceMatrix[3].xyz; float gap=texture2D(uNet,w.xz/16.+.5).r*.25; float hh=length(instanceMatrix[1].xyz)*.2; float k=gap>.245?1.:clamp((gap-.02)*.5/hh,.0,1.); transformed.y*=k; transformed.xz*=.3+.7*k; float g=sin(uT*1.9+w.x*1.3+w.z*.9)+.5*sin(uT*4.7+w.x*5.+w.z*3.); transformed.xz+=vec2(g,g*.6)*.012*tip*tip; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb*=.38+.85*vH;").replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>\n reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*.35*RECIPROCAL_PI*(1.+2.*pow(saturate(dot(-geometryViewDir,directLight.direction)),3.));`); }; return m;
}
// harvest net: a fine green mesh. Close by you see the threads, from further away you look through it a little
export function netMat() {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .62, transparent: true, color: 0xffffff }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vC; varying float vH; attribute vec2 cu; attribute float hem;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=cu; vH=hem;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vC; varying float vH; uniform vec2 uSize; float ln(float x){ float w=fwidth(x)*1.2; float d=abs(fract(x)-.5); return mix(smoothstep(.20+w,.20,.5-d),.42,clamp(w*1.6-.25,0.,1.)); }").replace("#include <color_fragment>", `vec2 e=min(vC,uSize-vC); float hem=max(smoothstep(.055,.045,min(e.x,e.y)),smoothstep(.55,.65,vH)), seam=smoothstep(.022,.016,abs(vC.x-uSize.x*.5))*smoothstep(.7,.75,abs(vC.y-uSize.y*.5)); float a=ln(vC.x*300.), b=ln(vC.y*300.), th=1.-(1.-a)*(1.-b); vec3 c=mix(vec3(.012,.135,.088),vec3(.035,.215,.145),a); c=mix(c,vec3(.23,.25,.43),max(hem,seam*.75)*.85); float gz=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); diffuseColor=vec4(c,mix(mix(.22,.86,th),.97,max(hem,seam))); diffuseColor.a=mix(diffuseColor.a,1.,gz*gz*.8);`).replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>\n${THROUGH("vec3(.03,.26,.17)")}`); s.uniforms.uSize = m.userData.size; }; m.userData.size = { value: new T.Vector2(5.4, 3) }; return m;
}
