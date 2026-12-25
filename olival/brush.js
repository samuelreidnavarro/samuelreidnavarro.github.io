/* Olival: the paint on people and animals. One plain material for a whole body, so that somebody is drawn in one go: what each corner is (skin, hair, chequered cloth ...) stands in the attribute "kind", and patterns are worked out here instead of coming from pictures. Light and shade come from real.js like everywhere else */
import * as T from "./three.full.js?v=327";
export const CLOTH = 0, SKIN = 1, EYE = 2, HAIR = 3, LEATHER = 4, METAL = 5, STRAW = 6, PLAID = 7, WOOL = 8, STRIPES = 9;
let one = null;
export function brush() {
  if (one) return one; const m = one = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: T.DoubleSide, flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float kind; varying float vKind; varying vec2 vOn; varying vec3 vRound;").replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n vRound = transformedNormal;").replace("#include <begin_vertex>", "#include <begin_vertex>\n float back = floor((kind + .5) / 100.); vKind = kind - 100. * back; vOn = uv;").replace("#include <project_vertex>", "#include <project_vertex>\n if(back>.5){ vec4 q = projectionMatrix * (mvPosition - vec4(0., 0., back > 1.5 ? .075 : .02, 0.)); gl_Position.z = q.z * gl_Position.w / q.w; } /* a shirt never comes through the waistcoat over it, nor a knee through an apron */");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying float vKind; varying vec2 vOn; varying vec3 vRound;
/* a stripe from a to b in a pattern that repeats, soft when it is far away */
float bs(float x,float a,float b,float w){ x=fract(x); return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x); }`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n if(vKind>1.5&&vKind<2.5) normal=normalize(vRound); /* an eye is round, everything else has flat facets, softer ones on skin */ else if(vKind>.5&&vKind<1.5) normal=normalize(mix(normal,normalize(vRound)*(dot(normal,vRound)<0.?-1.:1.),.6));")
      .replace("#include <color_fragment>", `#include <color_fragment>
{ int k=int(vKind+.5); vec3 c=diffuseColor.rgb;
  if(k==2){ if(vOn.x<.5){ c*=mix(vec3(.93,.90,.87),vec3(.60,.55,.56),smoothstep(.62,.98,vOn.y)); }
    else { vec2 q=(vOn-vec2(.75,.5))*vec2(2.,1.)/.437; float r=length(q), w=fwidth(r)+.02; vec3 iris=c*mix(.62,1.5,smoothstep(.5,-.75,q.y)); c=mix(vec3(.012,.008,.008),iris,smoothstep(.47-w,.47+w,r)); c=mix(c,c*.22,smoothstep(.84-w,.84+w,r)); c*=mix(1.,.5,smoothstep(.25,.85,q.y)); } }
  else {
    if(k==7){ vec2 u=vOn*4., w=max(fwidth(u)*.7,vec2(.012)); float z=1.-smoothstep(.25,.9,max(w.x,w.y)), a=bs(u.x,.06,.42,w.x), b=bs(u.y,.06,.42,w.y), t=max(bs(u.x,.68,.74,w.x),bs(u.y,.68,.74,w.y)); c*=mix(.72,mix(1.,.52,a)*mix(1.,.52,b),z); c=mix(c,vec3(.80,.66,.44),t*.45*z); }
    else if(k==9){ float x=fract(vOn.x), w=fwidth(vOn.x); vec3 A=vec3(.62,.45,.19),B=vec3(.36,.05,.034),D=vec3(.16,.022,.016),E=vec3(.055,.085,.10); float m=abs(x-.5); c=mix(B,A,bs(m,-1.,.066,w)); c=mix(c,D,bs(m,.08,.16,w)); c=mix(c,A,bs(m,.282,.30,w)+bs(m,.322,.34,w)); c=mix(c,E,bs(m,.30,.322,w)); c=mix(c,D,bs(m,.445,.465,w)); c=mix(c,A,bs(m,.465,1.2,w)); }
  }
  diffuseColor.rgb=c; }`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n if(vKind>.5&&vKind<1.5) reflectedLight.indirectDiffuse*=vec3(1.42,1.22,1.04); /* a face stays readable under a hat and against the sun, and warm */")
      ;
  };
  m.customProgramCacheKey = () => "olival_brush"; return m;
}
