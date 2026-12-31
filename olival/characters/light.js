/* The two lights of the viewer. "picture": the soft studio light of Samuel's picture. "game": the sun, the sky and the eye of the game, the same numbers as light() in ../world.js and the same sky as in ../real.js
   (copied, because those files bring the whole valley with them): change them here too when the game's light changes. */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SKY = `
float hs(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float vs(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
float fs(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vs(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 skyc(vec3 d, vec3 sun){
  float y=max(d.y,0.), e=sun.y, day=smoothstep(-.16,.22,e), gold=smoothstep(-.20,.02,e)*(1.-smoothstep(.06,.42,e)), s=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.40,.58,.86),vec3(.065,.19,.55),pow(y,.5)); c=mix(vec3(.80,.86,.93),c,smoothstep(-.02,.16,y));
  vec3 g=mix(vec3(.95,.52,.26),vec3(.16,.23,.45),smoothstep(0.,.42,pow(y,.72))); float side=.32+.68*pow(max(0.,.5+.5*dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(sun.x,0.,sun.z)+1e-4))),1.5); g=mix(vec3(.34,.36,.50)*mix(1.,.45,smoothstep(0.,.5,y)),g,side);
  c=mix(c,g,gold*(1.-.55*smoothstep(.0,.42,e)));
  c*=day*day; c+=vec3(.0042,.0068,.0150)*(1.+1.4*exp(-y*5.))*(1.-day);
  c+=mix(vec3(1.,.40,.14),vec3(1.,.82,.55),smoothstep(0.,.35,e))*(pow(s,7.)*.16+pow(s,60.)*.35)*smoothstep(-.14,.05,e); return c; }`;
const SKYV = "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
const SKYF = `varying vec3 vD; uniform vec3 sun, moon; uniform float env, t, fx; ${SKY}
void main(){ vec3 d=normalize(vD), c=skyc(d,sun); float e=sun.y, day=smoothstep(-.16,.22,e), night=1.-smoothstep(-.18,-.02,e), gold=smoothstep(-.20,.02,e)*(1.-smoothstep(.06,.42,e)); float cl=0.;
  if(d.y>.01){ vec2 p=d.xz/(d.y+.12)+vec2(t*.0035,t*.0012); float w=fs(p*.55+4.), a=fs(vec2(p.x*.7+w*1.3,p.y*2.1-p.x*.5)+w), b=fs(p*3.3+w*2.); cl=smoothstep(.46,.86,a*.72+b*.30+.14*w)*smoothstep(0.,.14,d.y); float s=max(dot(d,sun),0.);
    vec3 cc=mix(vec3(.80,.84,.91),vec3(1.18,1.12,1.03),.5+.5*b); cc=mix(cc,mix(vec3(.42,.34,.42),vec3(1.35,.60,.30),.25+.75*pow(s,1.5)),gold*.85); cc*=day*day; cc+=vec3(.010,.013,.022)*night; c=mix(c,cc*(1.+.8*pow(s,8.)),cl*.82); }
  if(env>.5){ if(d.y<0.) c=vec3(.21,.18,.11)*(1.-.35*abs(d.y))*(.02+day*day); }
  else {
    float s=dot(d,sun); c+=mix(vec3(1.,.42,.15),vec3(1.,.93,.8),smoothstep(0.,.3,e))*(smoothstep(.99955,.9998,s)*30.+pow(max(s,0.),900.)*2.5)*(1.-.75*cl)*smoothstep(-.03,.0,d.y);
    if(night>.01&&d.y>0.){ vec2 q=d.xz/(d.y+.34)*150., i=floor(q), f=fract(q)-.5; float r=hs(i), r2=hs(i+19.3); vec2 o=(vec2(r,r2)-.5)*.6; c+=mix(vec3(.75,.86,1.),vec3(1.,.9,.75),r2)*step(.955,r)*smoothstep(.10+.10*r2*r2,.0,length(f-o))*(.65+.35*sin(t*(1.6+r*4.)+r*62.))*smoothstep(.02,.25,d.y)*night*(.25+r2*r2)*(1.-cl);
      vec3 mn=normalize(moon); float md=dot(d,mn); if(mn.y>-.05){ vec3 X=normalize(cross(vec3(0,1,0),mn)),Y=cross(mn,X); vec2 u=vec2(dot(d,X),dot(d,Y))*46.; float disc=smoothstep(.99968,.99978,md); c+=vec3(.55,.66,.9)*(pow(max(md,0.),700.)*.10+pow(max(md,0.),40.)*.012)*night; c=mix(c,vec3(.92,.93,.88)*(.55+.5*fs(u*1.7+3.)),disc*night*(1.-.6*cl)); } }
  }
  /* one broken number in here would spread through the light of the sky and turn the whole world black */ if(!(c.r+c.g+c.b<1e4)) c=vec3(.2,.25,.35); c=clamp(c,0.,1000.);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function lights(T, R, S) {
  const fill = new T.HemisphereLight(), sun = new T.DirectionalLight(), rim = new T.DirectionalLight(), moon = new T.Vector3(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); S.add(fill, sun, sun.target, rim); let kind = "", hour = 10;
  const u = { t: { value: 3 }, env: { value: 0 }, sun: { value: new T.Vector3() }, moon: { value: moon } }, mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: SKYV, fragmentShader: SKYF }), dome = new T.Mesh(new T.SphereGeometry(300, 48, 24), mat); dome.frustumCulled = false;
  const e = mat.clone(); e.uniforms.env.value = 1; const small = new T.Scene(); small.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), e)); const pm = new T.PMREMGenerator(R); let env = null;
  const shade = new T.Mesh(new T.CircleGeometry(8, 48).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .2 })), land = new T.Mesh(new T.CircleGeometry(290, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: "#80775a", roughness: 1 })); shade.receiveShadow = land.receiveShadow = true; S.add(shade, land, dome); land.position.y = -.004;
  const c = new T.Color(), at = new T.Vector3();
  /* how big the lit place is: 1.3 m around one person, more for all of them */
  const room = (r, y, k = 1) => { const q = sun.shadow.camera; Object.assign(q, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 40 }); q.updateProjectionMatrix(); sun.target.position.set(0, y, 0); sun.position.copy(at).multiplyScalar(20).add(sun.target.position); sun.shadow.normalBias = (kind === "game" ? .012 : .03) * k; };
  function set(k, h = hour) {
    kind = k; hour = h; const game = k === "game"; dome.visible = land.visible = game; shade.visible = !game; rim.visible = !game; fill.groundColor.set("#b89a80");
    if (!game) { S.background = new T.Color("#d9d9d9"); S.environment = null; S.fog = null; R.toneMapping = T.NoToneMapping; R.toneMappingExposure = 1; fill.color.set("#f3f4ff"); fill.intensity = 1.2; sun.color.set("#fff3ec"); sun.intensity = 3.35; at.set(2.7, 2.6, 3.0).normalize(); rim.color.set("#c9d4f5"); rim.intensity = 1; rim.position.set(-3, 2, -2.4); sun.shadow.radius = 5; sun.shadow.intensity = .5; sun.shadow.bias = -.0004; return; }
    /* light() of the game; seen from the south, like the camera of the game */
    const day = ramp(5.6, 7.6, h) * (1 - ramp(18.6, 20.6, h)), sa = (h - 6) / 14 * Math.PI, ma = (h + 5) % 24 / 11.5 * Math.PI, s = u.sun.value.set(Math.cos(sa) * .9, Math.sin(sa) * .56, .42 + .3 * Math.max(0, Math.sin(sa))).normalize(), up = s.y; moon.set(Math.cos(ma) * .88, Math.sin(ma) * .82, .38).normalize();
    const dark = up < .04 && moon.y > .04; at.copy(dark ? moon : s); if (at.y < .06) at.setY(.06).normalize(); S.background = null; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = lerp(3.6, 1, ramp(-.14, .18, up)) * lerp(1, .85, ramp(.38, .62, up));
    if (dark) { sun.color.setRGB(.55, .7, 1); sun.intensity = .3 * clamp(moon.y * 3.5, 0, 1) * ramp(.04, .12, moon.y); } else { sun.color.setRGB(1, .45, .2).lerp(c.setRGB(1, .62, .33), ramp(.03, .16, up)).lerp(c.setRGB(1, .775, .5), ramp(.12, .45, up)).lerp(c.setRGB(1, .84, .62), ramp(.4, .62, up)); sun.intensity = 5.2 * ramp(-.01, .3, up); }
    fill.color.set("#6a86c2").multiplyScalar(1 - day); fill.groundColor.set("#222b3e").lerp(c.set("#c4b092"), day); fill.intensity = lerp(.1, .25, day); e.uniforms.sun.value.copy(s); e.uniforms.moon.value.copy(moon);
    const tm = R.toneMapping; R.toneMapping = T.NoToneMapping; const was = env; env = pm.fromScene(small, 0, .1, 100, { size: 128 }); R.toneMapping = tm; S.environment = env.texture; if (was) was.dispose(); S.environmentIntensity = lerp(2.3, .66, ramp(-.12, .25, up)); sun.shadow.radius = 2; sun.shadow.intensity = 1; sun.shadow.bias = -.00025;
    S.fog = new T.Fog(0, 8, 180); S.fog.color.setRGB(...[.80, .86, .93].map((x, i) => lerp([.55, .36, .28][i], x, ramp(.02, .4, up)) * lerp(.02, .82, day)));
  }
  /* the haze begins behind the people, however far away the camera is */ const haze = d => { if (S.fog) { S.fog.near = d + 6; S.fog.far = d + 180; } };
  return { set, room, haze, get kind() { return kind; }, get hour() { return hour; } };
}
