/* Olival: every model, built from simple shapes with a colour on each. What it is made of (plaster, tiles, wood, stone, leaves) comes from real.js. */
import * as T from "./three.full.js?v=429";
import { hull as shell, tyre, chrome } from "./cars.js?v=429";
import { PR, PH, tubMat, handles, litter, litterMat, pailShape, heapShape, bedShape } from "./harvest/tools.js?h=161"; import { oliveMat } from "./harvest/mats.js?h=161";
import { h2, height, bend, TER, wallTop, X0, X1, Z0, Z1 } from "./map.js?v=429";
import { TX, ATLAS, LEAF, LEAFV, LEAFF, leafDepth, lightsThrough } from "./real.js?v=429";

/* ---- a surface for everything. The graphics card finds out from the place on the object, its colour and its slope what it is made of, and lays the pictures of real.js over it.
   kind 0: things (plaster, tiles, wood, metal, leaves), 1: the ground, 2: rock, 3: clothes and skin, 4: roads (asphalt of the yards), 5: bark, 6: the valley road and the farm track, 7: slabs of schist, 8: painted metal ---- */
/* the dice of s2(): 256 x 256 thrown numbers in a small picture. Looking one up is much cheaper than working out four of them, for every dot on the screen several times */
export const DICE = { value: new T.DataTexture(Uint8Array.from({ length: 65536 }, (_, i) => h2(i & 255, (i >> 8) + 4000) * 255.99), 256, 256, T.RedFormat) }; Object.assign(DICE.value, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearFilter, needsUpdate: true });
/* a tablet or a phone: fewer looks into the pictures for every dot of the ground */ const LEAN = matchMedia("(pointer: coarse)").matches;
/* how much of a house is drawn. 0: always only the large faces, 1: by distance as in the game, 2: always every face */ /* the ground painted from above into two pictures */ export const PAINT = { on: matchMedia("(pointer: coarse)").matches };
export const FACES = {}, mode = o => FACES[o.userData.house] ?? 1; /* PLAIN.on: every house is also noted down here, for the simple boxes in the distance */ export const PLAIN = { on: false, list: [] };
const SURFACE = `
varying vec3 sP; varying vec3 sN;
float s1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
uniform sampler2D tRockQ, dice, tDirt, tDirtN, tTurf, tTurfN, tRock, tRockN, tBark, tBarkN, tWood, tWoodN, tPlaster, tPlasterN, tSett, tSettN;
float s2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(dice,(i+f+.5)/256.,0.).r; }
float far(float f,float w){ return 1.-smoothstep(.22,.75,f*w); }
/* what the surface tells the light: bumps (as on the plane gQ), how rough, how much of the sky it sees, metal */
vec3 rN=vec3(0.,0.,1.); float rR=.9, rA=1., rM=0.; vec2 gQ,gX,gY;
uniform float uKeen; /* below 1: the finer copy of a picture, see keen() */
vec4 tx(sampler2D t,float s){ float e=s*uKeen; return textureGrad(t,gQ*s,gX*e,gY*e); }
vec3 bump(sampler2D t,float s,float k){ float e=s*uKeen; vec3 n=textureGrad(t,gQ*s,gX*e,gY*e).xyz*2.-1.; n.xy*=k; return n; }
vec4 turned(sampler2D t,float s){ const mat2 R=mat2(.8,.6,-.6,.8); float e=s*uKeen; return textureGrad(t,R*gQ*s,R*gX*e,R*gY*e); }
/* little stones: x = how much of one is here, y = which one */
vec2 pebble(vec2 p,float big){ vec2 i=floor(p),f=fract(p)-.5; float r=s1(i),q=s1(i+7.3); vec2 o=(vec2(r,q)-.5)*.5; float d=length((f-o)*vec2(1.,1.+q*.6)); float z=big*(.35+.65*s1(i+3.1)); return vec2(1.-smoothstep(z*.75,z,d),q); }
vec3 surface(vec3 c){
  vec3 n=normalize(sN), a=abs(n), dX=dFdx(sP), dY=dFdy(sP); bool fy=a.y>.72, fx=a.x>a.z; vec2 q=fy?sP.xz:(fx?sP.zy:sP.xy); gQ=q; gX=fy?dX.xz:(fx?dX.zy:dX.xy); gY=fy?dY.xz:(fx?dY.zy:dY.xy); float w=max(length(dFdx(sP)),length(dFdy(sP))); vec3 s=pow(max(c,0.),vec3(.4545)); float hi=max(s.r,max(s.g,s.b)),lo=min(s.r,min(s.g,s.b)),sat=(hi-lo)/max(hi,.01),k=1.;
`, KIND = [
  /* things: roof tiles, wood, plaster, stone, and paint on whatever is left */ `
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.80)*.80;
  if(vLeaf.z<-2.95){ float a1=s2((sP.xy+sP.zz*.6)*vec2(9.,90.)), a2=s2((sP.zy*mat2(.8,.6,-.6,.8))*vec2(10.,80.)), a3=s2((sP.xz*mat2(.5,.86,-.86,.5)+sP.y)*vec2(80.,9.)); c*=mix(.95,.35+1.5*max(a1*a2,a3*a2),far(40.,w)); rR=.9; k=1.; }
  else if(vLeaf.z<-.5){
    /* shutters and doors: painted wood with slats, boards or panels, and paint that comes off at the edges */
    vec2 u=vLeaf.xy; float kd=-vLeaf.z, su=sign(dFdx(u.x)*gX.x+dFdy(u.x)*gY.x), dk=0., wx=0., wy=0.; vec4 t=textureGrad(tWood,q.yx*.8,gX.yx*.8,gY.yx*.8); vec2 mu=max(fwidth(u),1e-4);
    if(kd<1.5){ float fr=max(step(min(u.x,1.-u.x),.17),max(step(min(u.y,1.-u.y),.07),step(abs(u.y-.5),.035))), l=fract(u.y*26.), g=1.-smoothstep(.02,.05,mu.y*1.6); dk=(1.-fr)*mix(.30,(1.-smoothstep(.0,.34,l))*.85+.10,g); wy=(1.-fr)*.55*g; vec2 e=min(u,1.-u)-vec2(.17,.07); dk=max(dk,(1.-smoothstep(.0,.03,abs(e.x)))*.5*g); }
    else { float st=fract(kd)/.9; vec2 pu=u*vec2(.92,1.76);
      if(st<.36){ float b=pu.x/.153, f=fract(b); dk=(1.-smoothstep(.0,.07+mu.x*4.,min(f,1.-f)))*.8; wx=(smoothstep(.88,1.,f)-smoothstep(.12,0.,f))*.5; c*=.86+.28*s1(vec2(floor(b),3.)); }
      else { vec2 n=st<.72?vec2(2.,3.):vec2(2.,2.); vec2 g=u*n, f=fract(g); vec2 sz=vec2(.92,1.76)/n, m=min(f,1.-f)*sz; vec2 sg=sign(f-.5); float e=min(m.x,m.y), on=smoothstep(.055,.062,e), bev=on*(1.-smoothstep(.095,.10,e)); dk=(1.-smoothstep(.0,.008+mu.x*.9,abs(e-.058)))*.7; if(m.x<m.y) wx=sg.x*bev*.6; else wy=sg.y*bev*.6; if(st>=.72) dk=max(dk,1.-smoothstep(.004,.008+mu.x*.9,abs(u.x-.5)*.92)); } }
    float worn=smoothstep(.69,.77,s2(q*13.)*.5+s2(q*vec2(41.,17.))*.25+.25*(1.-u.y)+.08*dk); c*=.80+.35*t.r/.33*.6; c=mix(c,t.rgb*vec3(.95,.98,1.05),worn*.75); c*=1.-dk*.75; rA=1.-dk*.5; rR=mix(.52,.9,worn); rN=normalize(vec3(wx*su,wy,1.)); k=1.; }
  else   if(s.r>.62&&s.g<s.r*.58&&n.y>.2&&n.y<.97){
    /* a roof of half-round clay tiles in rows that lie over each other */
    vec2 d=normalize(vec2(-n.z,n.x)+1e-4); float slope=max(.25,length(n.xz)), u=dot(sP.xz,d)*4.6,v=sP.y/slope*2.9,r=floor(v),t=fract(v); vec2 id=vec2(floor(u),r); u+=(s1(id+4.)-.5)*.10; float x=fract(u)*2.-1., up=abs(x)<.62?1.:0., g=far(4.6,w); float e=up>.5?x/.62:(abs(x)-1.)/.38; float dome=up>.5?sqrt(max(0.,1.-e*e)):-.55*sqrt(max(0.,1.-e*e));
    float i1=s1(id), i2=s1(id+31.); vec3 clay=mix(vec3(.30,.125,.062),vec3(.44,.225,.125),i1); clay=mix(clay,vec3(.20,.105,.07),step(.84,i2)*.7); clay=mix(clay,vec3(.46,.33,.22),step(.93,i1)*.6); vec4 pl=tx(tRock,.9); clay*=.72+.75*pl.a;
    float old=smoothstep(.52,.74,s2(q*1.1)*.6+s2(q*4.7)*.4); clay=mix(clay,vec3(.155,.15,.115),old*.6); clay=mix(clay,vec3(.36,.35,.25),smoothstep(.72,.80,s2(q*7.)*.7+pl.a*.3)*.45);
    float lap=smoothstep(.0,.10,t), groove=up>.5?1.:.42; c=mix(vec3(.26,.125,.075)*(.85+.3*s2(q*.8)),clay*mix(1.,groove*mix(.5,1.,lap),1.),g*.92+.08); k=1.; rR=.88; rA=mix(1.,mix(.45,1.,smoothstep(-.5,.5,dome))*mix(.6,1.,lap),g);
    vec2 side=vec2(up>.5?e:-e*.7,0.)*.95*g; /* across the tiles, laid into the plane that is used here */ vec2 ax=fy?d:(fx?vec2(d.y,0.):vec2(d.x,0.)); rN=normalize(vec3(ax*side.x,1.)); }
  else if(sat>.30&&s.r>s.b*1.3&&s.r<.75&&s.g<s.r*.93&&s.g>s.r*.5){ /* wood, the grain runs along the longer way */ bool up=!fy&&(vLeaf.z>-.2||vLeaf.z<-.4); /* -.3: a board on its side */ if(up){ gQ=gQ.yx; gX=gX.yx; gY=gY.yx; } vec4 t=tx(tWood,.8); c*=t.rgb/vec3(.33,.265,.19)*1.05; rN=bump(tWoodN,.8,.9); if(up) rN.xy=rN.yx; rR=.78; k=1.; }
  else if(abs(s.r-.549)<.03&&abs(s.b-.627)<.03&&n.y>.2&&n.y<.97){ /* corrugated iron: waves down the slope, sheets that overlap, rust along their edges and round the nails */
    vec2 d=normalize(vec2(-n.z,n.x)+1e-4); float u=dot(sP.xz,d), v=sP.y/max(.25,length(n.xz)), g=far(7.,w), x=u*7.*6.283, sh=floor(u/.9), l=fract(v/1.7+s1(vec2(sh,3.))*.5), ed=min(fract(u/.9),1.-fract(u/.9))*.9; vec4 t=tx(tPlaster,.5);
    c=mix(vec3(.30,.33,.34),vec3(.40,.42,.42),s1(vec2(sh,floor(v/1.7+s1(vec2(sh,3.))*.5))))*(.7+.5*t.r)*mix(1.,.80+.20*cos(x),g); float ru=smoothstep(.52,.80,s2(vec2(u*1.7,v*.6)+5.)*.55+s2(vec2(u*9.,v*2.))*.25+.35*(1.-smoothstep(.0,.10,l))+.25*(1.-smoothstep(.0,.05,ed))); c=mix(c,mix(vec3(.20,.085,.035),vec3(.30,.15,.07),t.r),ru*.85); c*=1.-.45*(1.-smoothstep(.0,.02+w,l))*g;
    vec2 ax=fy?d:(fx?vec2(d.y,0.):vec2(d.x,0.)); rN=normalize(vec3(ax*sin(x)*.75*g,1.)); rR=mix(.42,.9,ru); rM=.35*(1.-ru); k=1.; }
  else if(hi>.50&&w<4.){ /* lime plaster and dressed stone: brush marks, stains, places where it has come off */ vec4 t=tx(tPlaster,.33); float big=s2(q*.33+7.)*.6+s2(q*1.3)*.4; c*=t.rgb*2.*(.86+.26*big); c=mix(c,c*vec3(.72,.68,.60),smoothstep(.55,.8,s2(vec2(q.x*2.3,q.y*.35)+3.))*.35*step(a.y,.5)); rN=bump(tPlasterN,.33,.9); rR=.93; }
  else if(s.g>s.r*1.02&&s.g>s.b*1.12){ c*=.55+.9*s2(q*5.)*far(4.,w)+.25*(1.-far(4.,w)); rR=.8; }
  else { vec4 t=tx(tPlaster,.7); c*=mix(1.,t.r*2.,.45); rN=bump(tPlasterN,.7,.35); rR=.62; }
  `,
  /* ground: earth, dry and green grass and rock, mixed by the colour of the land, by chance and by the slope; setts on the squares */ `
  vec3 gn=abs(normalize(cross(dX,dY)+1e-9)); /* where the ground really drops, whatever the soft normal says, the pictures lie on the side */ bool dropp=gn.y<.60; q=sP.xz; if(dropp){ bool ax=gn.x>gn.z; gQ=ax?sP.zy:sP.xy; gX=ax?dX.zy:dX.xy; gY=ax?dY.zy:dY.xy; } else { gQ=q; gX=dX.xz; gY=dY.xz; } float cob=smoothstep(.24,.17,sat)*smoothstep(.62,.70,hi)*smoothstep(.90,.96,a.y); k=1.;
  float n1=s2(q*.071+3.),n2=s2(q*.31),n3=s2(q*1.3+9.),off=smoothstep(.02,.20,w); /* from far away the finest noise would only show how it repeats */ float n4=mix(s2(q*4.7),.5,off);
  vec4 d1=tx(tDirt,.62),d2=vec4(vec3(.115,.075,.047)*1.35*(.75+.5*n3),.45),g1=tx(tTurf,.95),g2=vec4(g1.rgb*(.80+.40*n4),g1.a); float lum=max(.02,dot(c,vec3(.3,.59,.11)));
  /* the land is painted roughly in world.js: green, straw or bare. That decides how much grows here, and its tint */
  float grow=smoothstep(-.085,.035,s.g-s.r), green=smoothstep(-.02,.075,s.g-s.r);
  vec3 dc=d1.rgb*vec3(1.72,2.05,2.35)*(.55+1.1*d2.rgb/vec3(.19,.13,.085)*.45)*(.8+.45*n2), gc=mix(g1.rgb,g2.rgb,.42); float gl=dot(gc,vec3(.33)); gc=mix(mix(gc,vec3(gl)*vec3(1.25,1.08,.72),.6)*1.12,gl*vec3(.80,1.02,.42),smoothstep(.35,.75,n1*.5+n2*.35+n3*.15)*(.25+.65*green));
  float S=.18+.62*grow+1.15*(n2*.34+n3*.38+n4*.28-.5)+.25*(n1-.5); /* along the river: bare earth and gravel, dark and shining where the water has been */ float wy=sP.y+(n3-.5)*.5+(n4-.5)*.2, wet=1.-smoothstep(.42,.95,wy); S-=.9*(1.-smoothstep(.7,1.7,wy)); float m=smoothstep(-.12,.12,S-.5+(g1.a-d1.a)*.55+(g2.a-d2.a)*.25);
  vec3 land=mix(dc*mix(vec3(1.),c/lum*.9,.35),gc*mix(vec3(1.),c/lum,.40),m)*(.72+.34*n1+.22*n2); /* bumps only where they can be seen, and only those of what lies there */ float cl=1.-smoothstep(.022,.045,w); ${ LEAN ? "if(cl>0.){ rN=m<.5?bump(tDirtN,.62,1.15):bump(tTurfN,.95,.62); rN.xy*=cl; }" : "if(cl>0.){ vec3 nd=vec3(0.,0.,1.), nt=nd; if(m<.98) nd=bump(tDirtN,.62,1.); if(m>.02) nt=bump(tTurfN,.95,.55); rN=mix(nd,nt,m); rN.xy=(rN.xy+(turned(tDirtN,.17).xy*2.-1.)*.45)*cl; }" } rA=.6+.4*mix(d1.a,g1.a,m); rR=.97;
  /* from further away: the grain of scrub and grass that the small pictures have lost */
  if(off>0.) { vec2 tq=mat2(.78,.63,-.63,.78)*q; float gr=s2(tq*.83+17.)*.45+s2(tq*.247+41.)*.35+s2(q*.53+5.)*.2; land*=mix(1.,.62+.80*gr+.35*(n3-.5),off*.75); }
  /* rock comes out where it is steep */
  float ro=smoothstep(.82,.64,clamp(n.y,gn.y-.10,gn.y+.12)+.16*(n3-.5)+.10*(n4-.5)); /* on the terraces the only steep strip is the soil behind the top of a wall */ if(sP.x>-140.&&sP.x<-8.&&sP.z>-80.&&sP.z<42.) ro=0.; if(ro>.01){ bool ax=gn.x>gn.z; vec2 s0=ax?sP.zy:sP.xy, sx=ax?dX.zy:dX.xy, sy=ax?dY.zy:dY.xy; vec4 r1=textureGrad(tRock,s0*.62,sx*.62,sy*.62), r2=textureGrad(tRock,s0.yx*.21+.3,sx.yx*.21,sy.yx*.21); float lr=dot(r1.rgb,vec3(.333)), l2=dot(r2.rgb,vec3(.333));
    /* beds of schist, a little tilted, broken into blocks: every block stands out differently, the joints between them are dark */
    vec2 b0=s0; b0.y+=.30*s0.x+1.1*s2(s0*.23)+.22*s2(s0*1.3); vec2 vp=b0*vec2(.62,1.75)+vec2(1.3*s2(s0*.5+3.),.35*s2(s0*2.1)), vi=floor(vp), vf=fract(vp), vb=vec2(0.); float f1=9., f2=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float r=s1(vi+g), r_=s1(vi+g+11.7); vec2 o=g+vec2(r,r_)*.86+.07-vf; float l=max(abs(o.x)*.92+abs(o.y)*.28,abs(o.y)); if(l<f1){ f2=f1; f1=l; vb=vi+g; } else if(l<f2) f2=l; }
    float hb=s1(vb+3.1), h2_=s1(vb+5.3), wr=max(length(sx),length(sy)), ed=(f2-f1)*.45+.035*(lr*3.-.5), bf=clamp(.5-(vf.y-(vb.y-vi.y)-.5),0.,1.), str=s2(vec2(b0.x*.7,b0.y*11.))*.6+s2(vec2(b0.x*1.6,b0.y*27.))*.4;
    float joint=(1.-smoothstep(.0,.045+wr*.8,ed))*(.35+.65*smoothstep(.3,.6,n2*.5+s2(s0*.9)*.5))*(1.-smoothstep(.10,.45,wr)), ledge=smoothstep(.45,.62,s2(vec2(b0.x*.35,b0.y*1.1)+9.))*(1.-smoothstep(.3,.9,wr)); /* thin layers */ hb=mix(hb,str,.45); vec3 rc=mix(mix(vec3(.17,.155,.135),vec3(.29,.225,.145),smoothstep(.2,.9,hb*.6+.5*n2)),vec3(.23,.12,.065),smoothstep(.62,.95,h2_)*.55); rc*=(.62+.55*hb*(1.-smoothstep(.2,.8,wr))+.27*smoothstep(.2,.8,wr))*clamp(.42+lr*2.1,.42,1.3)*(.66+l2*1.0); rc=mix(rc,vec3(.36,.35,.29),smoothstep(.60,.75,s2(s0*2.3+hb*9.)*.6+lr*.9)*.45);
    rc=mix(rc,vec3(.13,.145,.05)*(.6+g1.a),ledge*smoothstep(.35,.65,n4*.5+n2*.5)*.8); rc*=1.-.58*joint; ro=smoothstep(.30,.55,ro+(lr*2.-.6)*.35+(hb-.5)*.35*step(ro,.98)); land=mix(land,rc,ro); vec3 rn=textureGrad(tRockN,s0*.62,sx*.62,sy*.62).xyz*2.-1.; rn.xy+=(vec2(hb,h2_)-.5)*.75*(1.-smoothstep(.15,.7,wr))+vec2(0.,(str-.5)*1.1)*(1.-smoothstep(.05,.3,wr)); rN=mix(rN,rn,ro); rA=mix(rA,(.55+.45*r1.a)*(1.-.6*joint),ro); rR=mix(rR,.86,ro); }
  if(cob>.01){ vec4 t=tx(tSett,.52); vec3 cc=t.rgb*vec3(1.42,1.34,1.18)*(.80+.40*s2(q*.4)); land=mix(land,cc,cob); rN=mix(rN,bump(tSettN,.52,1.),cob); rA=mix(rA,.5+.5*smoothstep(.1,.5,t.a),cob); rR=mix(rR,.78,cob); }
  if(wet>.0){ land*=mix(vec3(1.),vec3(.44,.43,.42),wet); rR=mix(rR,.36,wet); rA=mix(rA,1.,wet*.4); }
  c=land;
  /* old groves: narrow tracks along the contours, bare earth with a darker bank above it */
  if(sG>.02){ float cy=(sP.y+(s2(q*.23)-.5)*.5)/CONTOUR, t2=fract(cy), wy=max(fwidth(cy),1e-4), fade=(1.-smoothstep(.12,.45,wy))*sG*smoothstep(.998,.985,a.y)*step(.18,s2(vec2(floor(cy)*7.3,q.x*.05+q.y*.03)));
    float track=smoothstep(.0,.06,t2)*(1.-smoothstep(.2,.27,t2)), bank=smoothstep(.24,.3,t2)*(1.-smoothstep(.36,.6,t2)); c=mix(c,dc*1.15,track*.75*fade); k=1.-bank*.35*fade; }`,
  /* rock */ `
  vec4 r1=tx(tRock,.55),r2=turned(tRock,.21); float l0=max(.05,dot(c,vec3(.3,.59,.11))); c=mix(r1.rgb,r2.rgb,.35)*mix(vec3(1.),c/l0,.4)*1.15; rN=bump(tRockN,.55,1.1); rA=.5+.5*r1.a; rR=.9; c=mix(c,vec3(.14,.16,.06)*(.6+.8*r1.a),smoothstep(.56,.72,s2(q*1.9+20.))*smoothstep(.1,.7,n.y)*.55);`,
  /* clothes and skin: people.js paints them; close by you see that cloth is woven */ `
  c*=.86; k=1.+(s2(sP.xy*vec2(130.,150.)+sP.z*90.)-.5)*.13*far(130.,w)*step(sP.y,1.58); rR=.86;`,
  /* yards */ `
  gQ=sP.xz; gX=dX.xz; gY=dY.xz; vec4 t=tx(tDirt,.5); c=t.rgb*1.2; rN=bump(tDirtN,.5,1.);`,
  /* bark */ `
  { float an=atan(n.x,n.z); gQ=vec2(an*.42,sP.y)*vec2(1.,.8); vec3 t3=normalize(vec3(n.z,0.,-n.x)+1e-4); gX=vec2(dot(dX,t3)*.42/.25,dX.y*.8); gY=vec2(dot(dY,t3)*.42/.25,dY.y*.8); vec4 t=tx(tBark,1.); c=t.rgb*1.35; rN=bump(tBarkN,1.,1.3); rA=.45+.55*t.a; rR=.95; }`,
  /* the road. sR = metres across, metres along, paving (0 dirt, 1 granite setts with a gravel shoulder, 2 setts in a village), extra width on each side */ `
  q=sP.xz; float x=sR.x,l=sR.y,e=abs(x),side=x<0.?3.:9.;
  float wob=(s2(vec2(l*.5,side))-.5)*.62+(s2(q*2.6)-.5)*.34; /* */
  /* dirt: two worn wheel tracks, a grassy crown between them, loose stones pushed to the sides */
  float cx=x+(s2(vec2(l*.16,2.))-.5)*.22, rut=1.-smoothstep(.16,.34,abs(abs(cx)-.7)+(s2(q*3.3)-.5)*.12), lip=smoothstep(.2,.32,abs(abs(cx)-.7))*(1.-smoothstep(.34,.5,abs(abs(cx)-.7)));
  vec2 p1=pebble(q*3.4,.32); float loose=1.-rut*.85;
  k=1.+(smoothstep(.42,.56,s2(q*.9))-.5)*.1+rut*.1-lip*.08+loose*p1.x*(p1.y-.35)*.5*far(4.,w)-.1*smoothstep(1.2,1.8,e-sR.w);
  vec3 dirt=mix(c,c*vec3(.86,.8,.72),loose*.55)*clamp(k,.5,1.4);
  float blade_=s2(vec2(q.x+q.y*.25,q.y)*vec2(24.,7.)), patch_=s2(vec2(l*.42,4.))*.6+s2(q*2.2+8.)*.4;
  float gr=(1.-smoothstep(.04,.52,abs(cx)+(s2(q*2.9+4.)-.5)*.3))*smoothstep(.36,.62,patch_+(s2(q*1.1+31.)-.5)*.2)*uGrass;
  dirt=mix(dirt,uVerge*(.82+(blade_-.5)*.8*far(16.,w)+.12*patch_),gr*.88);
  float edge=1.86+sR.w+wob; vec3 o=dirt;
  if(sR.z>.01){
    /* granite setts, laid in gentle bows from kerb to kerb; where the paving ends they thin out one by one */
    vec2 g=vec2(x*3.55,(l+.075*x*x)*3.9); float row=floor(g.y); g.x+=mod(row,2.)*.5+(s1(vec2(row,2.))-.5)*.2; vec2 id=floor(g),f=fract(g)-.5; bool kerb=e>1.7+sR.w; float half_=.42;
    if(kerb){ g=vec2((e-1.85-sR.w)/.3,l*1.15+side*.37); id=vec2(side+40.,floor(g.y)); f=vec2(g.x,fract(g.y)-.5); }
    float r1=s1(id+.5),r2=s1(id+17.3); vec2 b=abs(f)-(kerb?vec2(.36,.44):vec2(.43-r2*.05,.41-r1*.05))+.12; float d=length(max(b,0.))+min(max(b.x,b.y),0.)-.12;  float near_=far(4.,w);
    float top=1.-smoothstep(-.03,.035,d), have=step(r2*.98,sR.z);
    vec3 st=r1<.33?vec3(.36,.345,.32):r1<.7?vec3(.46,.435,.39):r1<.9?vec3(.55,.5,.42):vec3(.42,.36,.29); if(kerb) st=mix(st,vec3(.62,.58,.5),.65);
    float worn=1.-smoothstep(.15,.5,abs(e-.72)); st*=1.12+.1*worn+(s2(q*.6)-.5)*.16; st*=1.+near_*(.15*smoothstep(-.02,.3,f.y)*smoothstep(-.2,-.06,d)-.15*smoothstep(.02,.32,-f.y)*smoothstep(-.2,-.06,d));
    float moss=smoothstep(.5,.66,s2(q*.9+31.)*.7+.3*smoothstep(.7,1.8,e))*uGrass; vec3 joint=mix(vec3(.2,.165,.12),uVerge*.6,moss*.8);
    vec3 pave=mix(joint,st,mix(.8,top,near_)); if(e<2.01+sR.w) o=mix(dirt,pave,have);
    edge=mix(edge,sR.w+(sR.z>1.4?2.:2.12+wob*.4),have);
  }
  if(e>edge) discard;
  gQ=q; gX=dX.xz; gY=dY.xz; { vec4 dd=tx(tDirt,.55), d2=turned(tDirt,.19); float paved=smoothstep(.02,.4,sR.z)*step(e,2.02+sR.w); d2.rgb=mix(d2.rgb,vec3(.115,.075,.047)*1.4,.6); vec3 de=dd.rgb*vec3(2.,2.3,2.6)*(.6+.9*d2.rgb/vec3(.19,.13,.085)*.45); de*=mix(.92,1.18,rut)*(1.-.18*lip)*mix(vec3(1.),vec3(1.14,.98,.76),smoothstep(1.1,edge+.1,e)*(1.-paved)); /* the colour of the land creeps in from the side */ vec4 tf=tx(tTurf,.95); de=mix(de,mix(tf.rgb*vec3(1.1,1.15,.85),vec3(.13,.13,.06),.35),smoothstep(-.10,.22,gr*1.15-.85+(tf.a-.42)*1.3)*.9); float over=smoothstep(-.12,.25,.62-(edge-e)*.85+(tf.a-.5)*1.1-.35*s2(q*1.7+5.)); de=mix(de,tf.rgb*.95,over*.75*(1.-paved)); rN=mix(bump(tDirtN,.55,1.),bump(tTurfN,.95,1.),max(gr,over)); rA=.62+.38*dd.a;
    if(sR.z>.01){ vec2 uv=vec2(x*.52,(l+.06*x*x)*.52); vec4 st=textureGrad(tSett,uv,dFdx(uv),dFdy(uv)); float have=smoothstep(.15,.45,sR.z*.55+st.a*.5-.18); vec3 sc=st.rgb*1.2*(.82+.36*s2(q*.5)); sc=mix(sc,sc*vec3(.62,.58,.5),smoothstep(1.55,1.9,e-sR.w)*.5); sc*=.94+.14*(1.-smoothstep(.15,.5,abs(e-.72))); vec3 sn=textureGrad(tSettN,uv,dFdx(uv),dFdy(uv)).xyz*2.-1.; o=mix(de,sc,have*step(e,2.02+sR.w+.06*wob)); rN=mix(rN,sn,have); rA=mix(rA,.5+.5*smoothstep(.1,.5,st.a),have); rR=mix(.97,.72,have); } else o=de; }
  return o;`,
  /* slabs of schist: thin layers on the broken sides, rust and pale lichen on top */ `
  if(a.y<.6){ gQ.y*=2.2; gX.y*=2.2; gY.y*=2.2; } gQ+=floor(vec2(c.r,c.g)*97.)*.37; vec4 r1=tx(tRockQ,1.35), r2=vec4(.5,.5,.4465,.567); /* bumps, light, height (real.js, both). r2: the picture's mean, all that is left of the small copy from further away */ float fine=1.-smoothstep(.012,.024,w); if(fine>0.) r2=mix(r2,turned(tRockQ,3.3),fine);  float l0=max(.05,dot(c,vec3(.3,.59,.11))), l1=r1.b*r1.b, l2=r2.b*r2.b, near_=far(18.,w);
  c=mix(vec3(l0),c,.62); c=c/l0*mix(.20,.33,smoothstep(.12,.5,l0))*mix(1.,(.45+l1*2.2)*(.6+l2*1.6),.85); /* the layers it splits into */ if(a.y<.6&&near_>0.) c*=1.+(s2(vec2(q.x*4.,q.y*85.))-.5)*.75*near_;
  if(a.y>=.6) { float li=s2(q*7.+31.)*.6+s2(q*23.)*.4; c=mix(c,vec3(.40,.405,.35)*(.7+.6*l2),smoothstep(.60,.68,li)*.6); } if(n.y>.1) c=mix(c,vec3(.12,.14,.05)*(.5+l1*2.),smoothstep(.50,.66,s2(q*2.1+20.)*.7+s2(q*11.)*.3)*.7*smoothstep(.1,.7,n.y));
  rN.xy=(r1.xy*2.-1.)*1.1; rN.z=sqrt(max(.04,1.-dot(rN.xy,rN.xy))); rN.xy+=(r2.xy*2.-1.)*.5; rA=.5+.5*r1.a; rR=.92; k=1.;`,
  /* painted metal: cars, tractors. Dust settles low down */ `
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.92)*.72; bool dull=hi<.30; float dust=smoothstep(.75,.15,sP.y)*.55+smoothstep(.45,.8,s2(q*3.))*.12; c=mix(c,vec3(.24,.185,.125),dust*.8); rR=mix(dull?.55:.28,.95,dust); k=1.;`];
/* Tablet and phone (Samuel, 30 December 2026: 20 pictures a second): the earth above asks some twenty times into pictures of noise for every dot, and it fills the screen. So it is worked out once, seen from straight above, and kept as two pictures:
   the farm (7 cm a dot) and the whole valley (33 cm). While you play only those are looked up, and the grain of soil or grass is laid over them. GROUND[k].at: x, z, width, depth */
export const GROUND = [[-145, -95, 180, 155, 2560, 2204], [X0, Z0, X1 - X0, Z1 - Z0, 2048, 1152]].map(q => ({ at: { value: new T.Vector4(...q.slice(0, 4)) }, map: { value: null }, size: q.slice(4) })), MEAN = [new T.Vector4(.09, .06, .04, .5), new T.Vector4(.09, .08, .04, .5)];
const QUICK = `
  vec3 gn=abs(normalize(cross(dX,dY)+1e-9)); q=sP.xz; vec2 qx=dX.xz, qy=dY.xz; if(gn.y<.60){ bool ax=gn.x>gn.z; gQ=ax?sP.zy:sP.xy; gX=ax?dX.zy:dX.xy; gY=ax?dY.zy:dY.xy; } else { gQ=q; gX=qx; gY=qy; }
  k=1.; vec2 h=(q-uAt0.xy)/uAt0.zw; vec4 b=max(abs(h.x-.5),abs(h.y-.5))<.497?textureGrad(tLand0,h,qx/uAt0.zw,qy/uAt0.zw):textureGrad(tLand1,(q-uAt1.xy)/uAt1.zw,qx/uAt1.zw,qy/uAt1.zw);
  vec3 land=b.rgb*b.rgb*1.08; rA=.82; rR=.97; float cl=1.-smoothstep(.022,.045,w), cob=smoothstep(.24,.17,sat)*smoothstep(.62,.70,hi)*smoothstep(.90,.96,a.y);
  if(cob>.5&&w<.3){ vec4 t=tx(tSett,.52); land=t.rgb*vec3(1.42,1.34,1.18); rA=.5+.5*smoothstep(.1,.5,t.a); rR=.8; if(cl>0.) rN=bump(tSettN,.52,cl); }
else if(w<.12){ bool so=b.a<.5; vec4 t=so?tx(tDirtQ,.62):tx(tTurfQ,.95); float l=4.*t.b*t.b, ch=2.*t.a-1.; land*=mix(l*(1.+ch*(so?vec3(1.,0.,-1.):vec3(-1.,1.,0.))),vec3(1.),smoothstep(.05,.12,w)); rA=clamp(.62+.2*l,0.,1.); if(cl>0.) { vec2 b2=(t.rg*2.-1.)*cl*(so?1.15:.62); rN=vec3(b2,sqrt(max(.04,1.-dot(b2,b2)))); } } /* grain and bumps in one picture (real.js, both) */
  if(sP.y<1.) { float wet=1.-smoothstep(.42,.95,sP.y); rR=mix(rR,.36,wet); }
  c=land;`, QUICK_IN = "uniform sampler2D tLand0, tLand1, tDirtQ, tTurfQ; uniform vec4 uAt0, uAt1, uMean0, uMean1;\n", quick = u => { u.tLand0 = GROUND[0].map; u.tLand1 = GROUND[1].map; u.uAt0 = GROUND[0].at; u.uAt1 = GROUND[1].at; u.uMean0 = { value: MEAN[0] }; u.uMean1 = { value: MEAN[1] }; };
/* how the pictures on the ground and the walls are read: n looks along the slant, 1, 2 or 8. One look is a third less work for the whole picture (measured 31 December 2026), and with a finer copy of the picture (uKeen) nobody sees the difference from above */
export function keen(R, n) {
  KEEN.value = n > 1 ? 1 : .66; const gl = R.getContext(), x = R.extensions.get("EXT_texture_filter_anisotropic"), top = R.capabilities.getMaxAnisotropy(); if (!x) return;
  for (const t of [...Object.values(TX).map(u => u.value), ...GROUND.map(g => g.map.value), STONE.value]) { if (!t) continue; t.anisotropy = Math.min(n, top); const w = R.properties.get(t).__webglTexture; if (w) { R.state.bindTexture(gl.TEXTURE_2D, w); gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy); } }
}
let painter = null;
export function paintGround(R, meshes) {
  if (!PAINT.on) return; if (!painter) { /* what the grain of the two pictures is on average */ [TX.dirt, TX.turf].forEach((t, n) => { const d = t.value.image.data, m = [0, 0, 0, 0]; let c = 0; for (let i = 0; i < d.length; i += 28, c++) for (let j = 0; j < 4; j++) m[j] += d[i + j]; MEAN[n].fromArray(m.map(v => Math.max(.004, v / c / 255))); });
    let k = KIND[1]; const cut = (a, b) => { if (!k.includes(a)) throw new Error("ground: " + a); k = k.replace(a, b); }; cut("tx(tDirt,.62)", "uMean0"); cut("tx(tTurf,.95)", "uMean1"); cut("off=smoothstep(.02,.20,w)", "off=.35"); cut("mix(s2(q*4.7),.5,off)", "s2(q*4.7)"); cut("if(cob>.01)", "if(false)"); cut("float cl=1.-smoothstep(.022,.045,w)", "float cl=0."); cut("vec3 land=", "gM=m; vec3 land=");
    painter = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending, vertexColors: true, uniforms: { ...PICS, uMean0: { value: MEAN[0] }, uMean1: { value: MEAN[1] }, at: { value: null } }, vertexShader: "attribute float grove; uniform vec4 at; varying vec3 sP, sN, vC; varying float sG; void main(){ sP=position; sN=normal; vC=color.rgb; sG=grove; gl_Position=vec4((position.xz-at.xy)/at.zw*2.-1.,.5,1.); }",
      fragmentShader: "#define CONTOUR " + CONTOUR.toFixed(1) + "\nvarying float sG; varying vec3 vC; uniform vec4 uMean0, uMean1; float gM=0.;\n" + SURFACE + k + "\n  return c*clamp(k,.3,1.6);\n}\nvoid main(){ vec3 c=surface(vC); gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),gM); }" }); }
  const s = new T.Scene(), cam = new T.Camera(), was = R.getRenderTarget(), tone = R.toneMapping; for (const m of meshes) { const o = new T.Mesh(m.geometry, painter); o.frustumCulled = false; s.add(o); } R.toneMapping = T.NoToneMapping;
  for (const g of GROUND) { g.rt = g.rt || new T.WebGLRenderTarget(...g.size, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }); painter.uniforms.at.value = g.at.value; R.setRenderTarget(g.rt); R.render(s, cam); g.map.value = g.rt.texture; } R.setRenderTarget(was); R.toneMapping = tone;
}
/* the painted land without grain and shine, the least work for a dot: the lowest quality */
export function groundOnly() { const m = new T.MeshLambertMaterial(); m.onBeforeCompile = s => { quick(s.uniforms); s.vertexShader = "varying vec2 vG;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vG = position.xz;"); s.fragmentShader = "varying vec2 vG; uniform sampler2D tLand0, tLand1; uniform vec4 uAt0, uAt1;\n" + s.fragmentShader.replace("#include <color_fragment>", "vec2 gh = (vG - uAt0.xy) / uAt0.zw, gx = dFdx(vG), gy = dFdy(vG); vec3 land = max(abs(gh.x - .5), abs(gh.y - .5)) < .497 ? textureGrad(tLand0, gh, gx / uAt0.zw, gy / uAt0.zw).rgb : textureGrad(tLand1, (vG - uAt1.xy) / uAt1.zw, gx / uAt1.zw, gy / uAt1.zw).rgb; diffuseColor.rgb = land * land * 1.08;"); }; return m; }
export const CONTOUR = 2.4;
export const VERGE = { value: new T.Color("#8da158") }; /* the grass on the road follows the season */
export const KEEN = { value: 1 }; const PICS = { dice: DICE, atlas: ATLAS, uKeen: KEEN }; for (const [k, v] of Object.entries(TX)) PICS["t" + k[0].toUpperCase() + k.slice(1)] = v;
const THROUGHS = lightsThrough("isLeaf");
/* the pieces of three.js that listen to what surface() has found out */
const LISTEN = f => f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = rR;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = rM;")
  .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  if( !isLeaf ) { vec3 e0=dFdx(-vViewPosition), e1=dFdy(-vViewPosition), Nn=normal, pa=cross(e1,Nn), pb=cross(Nn,e0), Tt=pa*gX.x+pb*gY.x, Bb=pa*gX.y+pb*gY.y; float dt=max(dot(Tt,Tt),dot(Bb,Bb)); if(dt>0.){ float sc=inversesqrt(dt); normal=normalize(Tt*sc*rN.x+Bb*sc*rN.y+Nn*max(.2,rN.z)); } }`)
  .replace("#include <lights_fragment_begin>", THROUGHS).replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=rA; reflectedLight.indirectSpecular*=rA*rA;");
/* leafy: this one also draws twigs (attribute leaf). Only plants get it: whatever may throw dots away costs more, and houses have no leaves */
export function textured(m, kind, leafy, lean = LEAN) {
  const was = m.onBeforeCompile, all = kind === 0, leaves = all && leafy; if (leaves) Object.assign(m, { alphaToCoverage: true, /* the colour simply replaces what was there, but the picture itself must stay solid, or the page shines through the leaves */ blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }); m.onBeforeCompile = (s, r) => { was && was.call(m, s, r); Object.assign(s.uniforms, PICS); if (kind === 1) { if (lean) quick(s.uniforms); }
    s.vertexShader = (all ? LEAFV + "\n" : "") + s.vertexShader.replace("void main() {", "varying vec3 sP; varying vec3 sN;\nvoid main() {\n sP = position; sN = normal;" + (all ? " vLeaf = leaf;" : ""));
    /* the ends of leaves tremble a little */ if (leaves) s.vertexShader = s.vertexShader.replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>");
    s.fragmentShader = LISTEN(s.fragmentShader).replace("void main() {", (leaves ? LEAFF : all ? "varying vec3 vLeaf;" : "") + (leaves ? "\nbool isLeaf = false;\n" : "\nconst bool isLeaf = false;\n") + (kind === 1 && lean ? QUICK_IN : "") + SURFACE.replace("varying vec3 sP;", "#define CONTOUR " + CONTOUR.toFixed(1) + "\nvarying vec3 sP;") + (kind === 1 && lean ? QUICK : KIND[kind]) + "\n  return c*clamp(k,.3,1.6);\n}\nvoid main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + (leaves ? " isLeaf = vLeaf.z > .5; if( isLeaf ) { vec4 lf = leafy(); /* the rim of a leaf is smoothed too (alphaToCoverage) */ float rim = clamp( ( lf.a - .45 ) / max( fwidth( lf.a ), 1e-3 ) + .5, 0., 1. ); if( rim <= 0. ) discard; diffuseColor.a = rim; diffuseColor.rgb *= lf.rgb * ( vLeaf.z < 1.5 ? 2.1 : abs( vLeaf.z - 5. ) < .5 ? 1.35 : 3. ); rR = .62; rA = .8; } else" : "") + " diffuseColor.rgb = surface(diffuseColor.rgb);"); if (leaves) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n if( isLeaf ) normal = normalize( vNormal );").replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n if( isLeaf ) { /* leaves stand every way: no mirror for the low sun behind them */ material.specularColor *= .4; material.specularF90 = .1; }"); };
  if (kind === 1) { const go = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { go(s, r); s.vertexShader = "attribute float grove; varying float sG;\n" + s.vertexShader.replace("sP = position;", "sP = position; sG = grove;"); s.fragmentShader = "varying float sG;\n" + s.fragmentShader; }; }
  if (kind === 6) { const go = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { go(s, r); s.uniforms.uVerge = VERGE; s.uniforms.uGrass = { value: 1 }; s.vertexShader = "attribute vec4 lane; varying vec4 sR;\n" + s.vertexShader.replace("sP = position;", "sP = position; sR = lane;"); s.fragmentShader = "varying vec4 sR; uniform vec3 uVerge; uniform float uGrass;\n" + s.fragmentShader; }; }
  const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ""; m.customProgramCacheKey = () => key() + "|surface" + kind + (leafy ? "leafy" : "") + (kind === 1 && lean ? "lean" : ""); return m;
}
export const plain = o => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .9 }, o));
export const toon = textured(plain(), 0), toon2 = textured(plain({ side: T.DoubleSide }), 0), earth = textured(plain(), 1), stone = textured(plain(), 2), schist = textured(plain(), 7), cloth = textured(plain(), 3), lane = textured(plain({ side: T.DoubleSide }), 6), bark = textured(plain(), 5), foliage = textured(plain(), 0, true), paint = textured(plain(), 8);
/* ---- dry stone walls. One picture of loose stones is worked out once when the game starts: r = how far a stone stands out, g = which stone,
   b and a = where its face looks. The wall itself is flat; the graphics card looks into the picture at a slant, so the joints are really deep.
   The picture covers STONES[0] metres of wall, STONES[1] high, and repeats. ---- */
export const STONES = [11, 3.42], STONE = { value: null };
function stones() {
  /* schist breaks into thin slabs, so the wall is laid in uneven courses: each course is cut into lots, each lot is one to four slabs on top of each other, some of them broken in two */
  const W = 1024, H = 512, [ax, ay] = STONES, rows = [], wide = []; for (let i = 0; i < 14; i++) wide.push(.17 + .2 * h2(i, 700)); const all = wide.reduce((a, b) => a + b);
  let n = 0, y0 = 0; for (const w of wide) { const j = rows.length, h = w / all * ay, lots = []; let x = 0; while (x < ax - .3) { const l = lots.length, e = x + .28 + .75 * h2(l, j + 710), x1 = ax - e < .3 ? ax : e, m = Math.max(1, Math.min(4, Math.round(h / (.06 + .13 * h2(l, j + 720))))), cut = [0], slabs = []; for (let k = 1; k < m; k++) cut.push((k + (h2(l * 5 + k, j + 730) - .5) * .55) / m * h); cut.push(h);
      for (let k = 0; k < m; k++) slabs.push({ y0: cut[k], y1: cut[k + 1], t0: k ? (h2(l * 5 + k, j + 740) - .5) * .09 : 0, t1: k < m - 1 ? (h2(l * 5 + k + 1, j + 740) - .5) * .09 : 0, at: x1 - x > .5 && h2(l * 5 + k, j + 750) < .55 ? x + (x1 - x) * (.25 + .5 * h2(l * 5 + k, j + 760)) : 0, n: (n += 2) }); lots.push({ x0: x, x1, slabs, lean: (h2(l, j + 770) - .5) * .5 }); x = x1; } rows.push({ y0, h, lots, off: h2(j, 780) * ax }); y0 += h; }
  const hi = new Float32Array(W * H), id = new Uint8Array(W * H), wrap = (v, m) => (v % m + m) % m, nets = [8, 32, 128].map(n => Float64Array.from({ length: n * n / 2 }, (_, k) => h2(k % n, Math.floor(k / n) + 800))), grain = (x, y, n) => { /* noise that repeats after n cells */ const net = nets[n === 8 ? 0 : n === 32 ? 1 : 2], m = n / 2; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => net[b % m * n + a % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const g0 = grain(x / 128, y / 128, 8), g1 = grain(x / 32, y / 32, 32), g2 = grain(x / 8, y / 8, 128), Y = wrap((y + .5) / H * ay + (g0 - .5) * .34 + (g1 - .5) * .05 + (g2 - .5) * .014, ay), R = rows.find(r => Y < r.y0 + r.h) || rows[0], X = wrap((x + .5) / W * ax + R.off + (g2 - .5) * .05, ax), v = Y - R.y0, lean = (v - R.h / 2);
    let l = R.lots.findIndex(q => X < q.x1 + q.lean * lean); if (l < 0) l = 0; const L = R.lots[l], N = R.lots[(l + R.lots.length - 1) % R.lots.length], mid = (L.x0 + L.x1) / 2, u = X - mid;
    let S = L.slabs.find(q => v < q.y1 + q.t1 * u) || L.slabs[L.slabs.length - 1], a = L.x0 + N.lean * lean, b = L.x1 + L.lean * lean, k = S.n; if (S.at) { if (X < S.at) b = S.at; else { a = S.at; k++; } }
    const ex = Math.min(X - a, b - X), ey = Math.min(v - S.y0 - S.t0 * u, S.y1 + S.t1 * u - v), r = Math.min(ex * .7, ey) - .004, t = Math.max(0, Math.min(1, r / .02)), out = h2(k, 820), tilt = (h2(k, 821) - .5) * (X - (a + b) / 2) * .8 + (h2(k, 822) - .35) * (v - (S.y0 + S.y1) / 2) * 2.2;
    hi[y * W + x] = Math.sqrt(1 - (1 - t) * (1 - t)) * Math.max(.22, Math.min(1, .42 + out * .5 + tilt + (g1 - .5) * .16 + (g2 - .5) * .14)); id[y * W + x] = h2(k, 823) * 255;
  }
  const d = new Uint8Array(W * H * 4), n8 = v => Math.max(0, Math.min(255, 127.5 + v * 127.5)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, r = (x + 1) % W, l = (x + W - 1) % W, u = (y + 1) % H, o = (y + H - 1) % H; d[k * 4] = hi[k] * 255; d[k * 4 + 1] = id[k]; d[k * 4 + 2] = n8((hi[y * W + l] - hi[y * W + r]) * 1.7); d[k * 4 + 3] = n8((hi[o * W + x] - hi[u * W + x]) * 1.7); }
  const t = new T.DataTexture(d, W, H); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = 1006; t.minFilter = 1008; /* linear, with smaller copies for far away */ t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/* one slab of schist: a broken outline, thin, a little smaller at the bottom. r: numbers from 0 to 1 */
const SX = new Float64Array(21), SY = new Float64Array(21), SZ = new Float64Array(21), SK = []; /* the corners of the 33 triangles, as numbers in the three rings of seven (bottom, top outside, top inside) */
for (let i = 0; i < 7; i++) { const j = (i + 1) % 7; for (const l of [0, 1]) { const a = (l + 1) * 7 + i, b = (l + 1) * 7 + j, c = l * 7 + i, e = l * 7 + j; SK.push(a, c, b, b, c, e); } if (i && i < 6) SK.push(14, 14 + j, 14 + i); }
export function slab(p, r, col, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  for (let m = 0; m < 7; m++) { const a = (m + .85 * r(m)) / 7 * 6.283, c = Math.cos(a), s = Math.sin(a), b = Math.min(.035, h * .35) * (.4 + 1.4 * r(m + 40)), k0 = (.78 + .44 * r(m + 9)) / Math.pow(c ** 4 + s ** 4, .17), up = h * (.5 + .22 * r(m + 20));
    for (let l = 0; l < 3; l++) { const k = k0 * (l ? 1 : 1.01), X = c * w * .47 * k, Z = s * d * .47 * k, e = Math.sqrt(X * X + Z * Z), f = l > 1 ? (e - b) / e : 1, i = l * 7 + m; SX[i] = X * f; SY[i] = l ? up - (l < 2 ? b * .8 : 0) : -h * .5; SZ[i] = Z * f; } }
  M.makeRotationFromEuler(E.set(rx, ry, rz)); M.setPosition(x, y, z); N.makeRotationY(p.ry); N.setPosition(p.off[0], p.off[1], p.off[2]); M.premultiply(N); dye(C, col); const e = M.elements, P = p.p, K = p.c, R = C.r, G = C.g, B = C.b, put = i => { const x = Math.fround(SX[i]), y = Math.fround(SY[i]), z = Math.fround(SZ[i]); P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); K.push(R, G, B); };
  for (let t = 0; t < SK.length; t += 3) { /* all faces look outwards */ const i = SK[t], j = SK[t + 1], k = SK[t + 2], a = SX[i], b = SY[i], c = SZ[i], E1 = SX[j], f = SY[j], g = SZ[j], l = SX[k], m = SY[k], o = SZ[k], away = ((f - b) * (o - c) - (g - c) * (m - b)) * (a + E1 + l) + ((g - c) * (l - a) - (E1 - a) * (o - c)) * (b + f + m) + ((E1 - a) * (m - b) - (f - b) * (l - a)) * (c + g + o) < 0; put(i); put(away ? k : j); put(away ? j : k); }
  if (p.l) p.even(); return p;
}
/* wall: attribute "along" = metres along, metres up, and the direction of the wall on the ground (x, z) */
export function wallFace() {
  const m = plain(), map = STONE; if (!map.value) map.value = stones(); m.onBeforeCompile = s => {
    s.uniforms.uStones = map; Object.assign(s.uniforms, PICS); s.vertexShader = "attribute vec4 along; varying vec4 sA; varying vec3 sP; varying vec3 sN;\n" + s.vertexShader.replace("void main() {", "void main() {\n sP = position; sN = normal; sA = along;");
    s.fragmentShader = "uniform sampler2D uStones; varying vec4 sA; vec3 wallN = vec3(0., 0., 1.); const bool isLeaf = false;\n" + SURFACE.replace("vec3 surface(vec3 c){", `vec3 surface(vec3 c){
      vec3 T3=normalize(vec3(sA.z,0.,sA.w)),N3=normalize(sN),V=cameraPosition-sP; float dist=length(V); V/=dist; vec2 size=vec2(${STONES[0].toFixed(2)},${STONES[1].toFixed(2)}),uv=sA.xy/size,gx=dFdx(uv),gy=dFdy(uv);
      /* two looks into the wall along the line of sight are enough for joints that look deep: this wall can fill the whole screen, so every look counts */
      float deep=.11*(1.-smoothstep(10.,24.,dist))*smoothstep(.08,.55,dot(V,N3)); if(deep>.004){ vec2 go=-vec2(dot(V,T3),V.y)/max(dot(V,N3),.5)*deep/size; float h=textureGrad(uStones,uv,gx,gy).r; vec2 u1=uv+go*(1.-h); h=.5*(h+textureGrad(uStones,u1,gx,gy).r); uv+=go*(1.-h); }
      vec4 t=textureGrad(uStones,uv,gx,gy); vec2 nn=(t.ba*2.-1.)*(1.-.55*smoothstep(20.,60.,dist)); wallN=normalize(N3+T3*nn.x*1.25+vec3(0.,1.,0.)*nn.y*1.25);
      /* a little shadow from the stone above, looking up towards the light */
      float shade=dist<34.&&t.r<.88?1.-.4*clamp((textureGrad(uStones,uv+vec2(.004,.016),gx,gy).r-t.r-.12)*2.6,0.,1.)*(1.-smoothstep(20.,34.,dist)):1.;
      vec2 p=uv*size; float id=t.g;
      /* schist: grey brown, ochre where it is freshly broken, rust, a few pale ones */
      vec3 st=id<.34?vec3(.200,.182,.155):id<.60?vec3(.285,.255,.210):id<.80?vec3(.365,.315,.240):id<.88?vec3(.300,.205,.135):vec3(.430,.395,.325);
      st=mix(vec3(.285,.250,.195),st,1.-.65*smoothstep(30.,90.,dist)); float near_=1.-smoothstep(12.,28.,dist);
      /* thin layers in the stone, rust that has run out of it */
      float k=1.; if(near_>0.) k+=((s2(p*vec2(3.,46.))-.5)*.5+(s2(p*vec2(17.,23.)+9.)-.5)*.3)*near_; st=mix(st,vec3(.30,.185,.11),smoothstep(.66,.82,s2(p*vec2(1.7,4.)+40.))*.4);
      /* lichen in pale spots, moss in the joints and low down */
      st=mix(st,vec3(.46,.465,.41),smoothstep(.64,.72,s2(p*4.3+70.)*.75+s2(p*19.)*.25)*.75*smoothstep(.35,.6,t.r));
      float joint=smoothstep(.02,.5,t.r); { vec2 rp=p*.8+vec2(id*7.3,id*3.1); vec4 r4=textureGrad(tRockQ,rp,gx*size*.8,gy*size*.8); float rl=r4.b*r4.b, rh=r4.a; vec3 rk=rl*vec3(1.04,1.,.90); st=mix(st*.62,rk*st/max(.10,dot(st,vec3(.3,.59,.11)))*1.05,.72*near_+.25); if(near_>0.) { vec2 rb=r4.xy*2.-1.; wallN=normalize(wallN+(T3*rb.x+vec3(0.,1.,0.)*rb.y)*.7*near_); } rA=mix(.35,1.,joint)*(.6+.4*rh); }
      /* moss lies on top of the stone, thick in the joints and low on the wall, in patches */
      float mo=smoothstep(.60,.72,s2(p*.8+20.)*.62+s2(p*5.3+3.)*.34+.14*(1.-sA.y/size.y))*(1.-.65*smoothstep(.45,.8,t.r)); if(mo>0.) st=mix(st,vec3(.115,.135,.048)*(near_>0.?.55+.9*mix(.5,s2(p*38.),near_):1.),mo*.8);
      rR=.9; return c*st*k*shade*mix(.2,1.,joint);
    }
    vec3 unused(vec3 c){`) + "return c*k;}\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = surface(diffuseColor.rgb);").replace("#include <roughnessmap_fragment>", "float roughnessFactor = rR;").replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=rA; reflectedLight.indirectSpecular*=rA*rA;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(wallN, 0.)).xyz);");
  }; m.customProgramCacheKey = () => "wall"; return m;
}
export const ink = new T.MeshBasicMaterial({ color: 0x241d19, side: T.BackSide });
ink.color.setHex(0x3a2c2a); ink.visible = false; /* the ink line is switched off: the light parts things from each other */
/* windows. The pane sits back in the wall, has a wooden frame with bars, and behind it a dark room with curtains, lace or a blind. Glass mirrors the sky by day; in the evening about half of them are lit.
   Everything is worked out in the shader from pane (place on the pane and its half size, in metres) and pid (its number), see glazed() */
export const glow = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .06, metalness: 0, emissive: 0xffb860, emissiveIntensity: 0 });
glow.defines.GLOSS = ""; glow.onBeforeCompile = s => {
  s.vertexShader = "attribute vec4 pane; attribute float pid; varying vec4 vPane; varying float vPid; varying vec3 vWp, vWn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vPane = pane; vPid = pid; vWp = ( modelMatrix * vec4( position, 1. ) ).xyz; vWn = mat3( modelMatrix ) * normal;");
  s.fragmentShader = `varying vec4 vPane; varying float vPid; varying vec3 vWp, vWn; float wR, wG, wE; float wh( float a ) { return fract( sin( floor( vPid * 7. + .5 ) * 1.8557 + a * 78.233 ) * 43758.5453 ); }
vec3 paneC() {
  vec3 V = normalize( vWp - cameraPosition ), n = normalize( vWn ), t = normalize( cross( vec3( 0., 1., 0. ), n ) + 1e-5 ); vec2 h = vPane.zw, dv = vec2( dot( V, t ), V.y ) / max( .18, -dot( V, n ) ), q = vPane.xy + dv * .07, px = fwidth( vPane.xy ) + 1e-4; wR = .9; wG = 0.; wE = 0.;
  if( abs( n.y ) > .5 ) return vec3( .5, .47, .4 );
  vec2 o = abs( q ) - h; float out_ = max( o.x, o.y ); vec3 niche = vec3( .60, .56, .48 ) * ( q.y > h.y ? .35 : .62 );
  /* frame and bars */
  float rows = max( 1., floor( h.y * 2. / .40 + .5 ) ), row = h.y * 2. / rows, by = abs( mod( q.y + h.y + row * .5, row ) - row * .5 ), bx = h.x > .2 ? abs( q.x ) : 9.; if( h.x > .75 ) bx = min( bx, abs( abs( q.x ) - h.x * .5 ) );
  float w = max( px.x, px.y ), f = max( smoothstep( .055 + w, .055 - w, -out_ ), max( smoothstep( .026 + px.x, .026 - px.x, bx ) , smoothstep( .014 + px.y, .014 - px.y, by ) ) );
  /* behind the glass */
  float r = wh( 1. ), a = 0.; vec2 c = vPane.xy + dv * .19, d = vPane.xy + dv * 2.4; vec3 room = vec3( .040, .033, .026 ) * ( .5 + .9 * smoothstep( -1.4, .6, d.y ) ) + vec3( .05, .042, .03 ) * smoothstep( .08, .0, abs( abs( d.x - ( wh( 3. ) - .5 ) * 1.6 ) - .3 ) - .02 ) * step( abs( d.y - .1 ), .32 ), cl = vec3( .74, .70, .62 );
  float fold = .5 + .5 * sin( c.x * 62. + 2.4 * sin( c.x * 19. + vPid ) + c.y * 1.5 ); fold = mix( .6, fold, smoothstep( .10, .02, px.x ) );
  if( r < .34 ) { float open_ = h.x * ( .42 + .22 * wh( 2. ) + .10 * cos( c.y * 2.6 + .4 ) ); a = smoothstep( open_ - .02, open_ + .02, abs( c.x ) ); cl = mix( vec3( .66, .58, .44 ), wh( 4. ) < .4 ? vec3( .50, .20, .14 ) : vec3( .72, .68, .58 ), .8 ); }
  else if( r < .62 ) { a = .80 * step( c.y, wh( 5. ) < .5 ? h.y : -.02 * h.y ) + .12 * sin( c.x * 190. ) * sin( c.y * 190. ) * smoothstep( .012, .004, px.x ); }
  else if( r < .78 ) { a = step( h.y * ( .75 - 1.3 * wh( 6. ) ), c.y ); fold = .75 + .25 * smoothstep( .3, .5, abs( fract( c.y * 22. ) - .5 ) ); cl = vec3( .62, .56, .44 ); }
  vec3 g = mix( room, cl * ( .30 + .50 * fold ) * .62, clamp( a, 0., 1. ) ); g *= 1. - .45 * smoothstep( .10, .0, h.y - q.y );
  wR = mix( .045, .55, f ); wG = 1. - f; wE = ( 1. - f ) * mix( .55, .35 + .65 * fold, clamp( a, 0., 1. ) );
  g = mix( g, vec3( .72, .69, .62 ), f ); float ni = smoothstep( -w, w, out_ ); wR = mix( wR, .9, ni ); wG *= 1. - ni; wE *= 1. - ni; return mix( g, niche, ni ); }
` + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = paneC();").replace("#include <roughnessmap_fragment>", "float roughnessFactor = wR;")
    /* old glass is never quite flat */
    .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize( normal + wG * .035 * vec3( wh( 7. ) - .5 + .5 * sin( vPane.x * 9. + vPid ), wh( 8. ) - .5 + .5 * sin( vPane.y * 7. + vPid * 2. ), 0. ) );")
    .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n material.specularColor = mix( material.specularColor, vec3( .11 ), wG );")
    /* warm lamps are not on in every room; daylight seen from inside is everywhere */
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance *= wE * ( emissive.r > emissive.b ? step( wh( 9. ), .55 ) * ( .7 + .6 * wh( 10. ) ) : 1. );");
};
/* the shape of a pile of boxes that are window panes, with what the glass needs to know */
export function glazed(pile) {
  const g = pile.geo(), p = g.attributes.position, n = g.attributes.normal, N0 = p.count, P = new Float32Array(N0 * 4), I = new Float32Array(N0);
  for (let i = 0; i + 5 < N0; i += 6) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const a = n.getZ(i), b = -n.getX(i), u = j => p.getX(j) * a + p.getZ(j) * b; for (let j = i; j < i + 6; j++) { const q = u(j), y = p.getY(j); x0 = Math.min(x0, q); x1 = Math.max(x1, q); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const id = (Math.floor(i / 36) * 37 % 997) / 7 + 1; for (let j = i; j < i + 6; j++) { P[j * 4] = u(j) - (x0 + x1) / 2; P[j * 4 + 1] = p.getY(j) - (y0 + y1) / 2; P[j * 4 + 2] = (x1 - x0) / 2; P[j * 4 + 3] = (y1 - y0) / 2; I[j] = id; } }
  g.setAttribute("pane", new T.BufferAttribute(P, 4)); g.setAttribute("pid", new T.BufferAttribute(I, 1)); return g;
}
export const lamp = new T.MeshBasicMaterial({ color: 0xffe9a6 });   /* headlights: soft cream by day, bright warm glow at night */
export const tail = new T.MeshBasicMaterial({ color: 0xa82e24 });   /* taillights: dark red by day, glowing ruby at night */
const C = new T.Color(), C1 = new T.Color(), H1 = {}, M = new T.Matrix4(), N = new T.Matrix4(), V = new T.Vector3(), V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), E = new T.Euler();

/* a pile of coloured shapes that becomes one mesh */
/* a colour from its name. The same few hundred are asked for tens of thousands of times */
const DYES = new Map(); function dye(c, col) { if (typeof col !== "string") return c.set(col); let q = DYES.get(col); if (!q) DYES.set(col, q = new T.Color(col)); return c.copy(q); }
const BOX = new T.BoxGeometry(1, 1, 1).toNonIndexed().attributes.position.array, CYL = new Map();
export class Pile {
  constructor() { this.p = []; this.c = []; this.l = null; this.off = [0, 0, 0]; this.ry = 0; }
  at(x, y, z, ry = 0) { this.off = [x, y, z]; this.ry = ry; return this; }
  add(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, jit = 0) {
    const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position; M.makeRotationFromEuler(E.set(rx, ry, rz)); M.setPosition(x, y, z); N.makeRotationY(this.ry); N.setPosition(...this.off); M.premultiply(N); dye(C, col); const j = jit ? 1 + (h2(this.p.length % 977, 5) - .5) * jit * .7 : 1;
    const e = M.elements, v = a.array, p = this.p, c = this.c, R = C.r * j, G = C.g * j, B = C.b * j; for (let i = 0, n = a.count * 3; i < n; i += 3) { const x = v[i], y = v[i + 1], z = v[i + 2]; p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); c.push(R, G, B); } if (this.l) this.even(); return this;
  }
  /* thousands of boxes at the start: they all come from one, only stretched */
  box(w, h, d, col, x, y, z, ry = 0, rx = 0, rz = 0) {
    M.makeRotationFromEuler(E.set(rx, ry, rz)); M.setPosition(x, y, z); N.makeRotationY(this.ry); N.setPosition(...this.off); M.premultiply(N); dye(C, col); const e = M.elements, p = this.p, c = this.c;
    for (let i = 0; i < 108; i += 3) { const a = BOX[i] * w, b = BOX[i + 1] * h, q = BOX[i + 2] * d; p.push(e[0] * a + e[4] * b + e[8] * q + e[12], e[1] * a + e[5] * b + e[9] * q + e[13], e[2] * a + e[6] * b + e[10] * q + e[14]); c.push(C.r, C.g, C.b); } if (this.l) this.even(); return this; }
  cyl(a, b, h, n, col, x, y, z, rx = 0, rz = 0) { /* five or six sides would show their edges */ if (n > 4 && n < 8) n = 8; else if (n < 14 && n > 7 && Math.max(a, b) > .3) n = 16; const k = a + "," + b + "," + h + "," + n; let g = CYL.get(k); if (!g) CYL.set(k, g = new T.CylinderGeometry(a, b, h, n).toNonIndexed()); return this.add(g, col, x, y, z, rx, 0, rz); }
  ball(r, col, x, y, z, sx = 1, sy = 1, sz = 1, d = r > .12 ? 2 : 1) { /* a green ball is meant to be leaves */ const q = C1.set(col).getHSL(H1); if (r > .09 && q.h > .16 && q.h < .42 && q.s > .12 && q.l > .1 && q.l < .75) return this.crown(r > .8 ? LEAF.broad : LEAF.shrub, col, x, y, z, r * sx, r * sy, r * sz, r > .5 ? 105 : r > .2 ? 34 : 14, r * (r > .5 ? .62 : .95), -.8, Math.round(x * 9 + z * 7));
    const g = new T.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); return this.add(g, col, x, y, z); }
  tri(pts, col) { dye(C, col); N.makeRotationY(this.ry); N.setPosition(...this.off); for (const p of pts) { V.set(...p).applyMatrix4(N); this.p.push(V.x, V.y, V.z); this.c.push(C.r, C.g, C.b); } if (this.l) this.even(); return this; }
  even() { while (this.l.length < this.p.length) this.l.push(0); while (this.n.length < this.p.length) this.n.push(0); }
  /* one twig: the picture k of the atlas, from (x, y, z) in the direction d, s metres long. n: which way is out of the crown, so that light falls on the crown as a whole */
  leaf(k, col, x, y, z, d, s, n, roll = 0, wide = 1) {
    if (!this.l) { this.l = []; this.n = []; this.even(); } N.makeRotationY(this.ry); N.setPosition(...this.off); C.set(col); const a = V1.set(...d).normalize(), b = V2.set(...n).cross(a); if (b.lengthSq() < 1e-4) b.set(a.y, a.z, a.x).cross(a); b.normalize().applyAxisAngle(a, roll); const w = s * .5 * wide, q = [[0, -1], [1, -1], [1, 1], [0, 1]].map(([u, v]) => [x + a.x * u * s + b.x * v * w, y + a.y * u * s + b.y * v * w, z + a.z * u * s + b.z * v * w, u, v * .5 + .5]), m = V3.set(...n).normalize().transformDirection(N), nx = m.x, ny = m.y, nz = m.z;
    for (const i of [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0]) { const e = q[i]; V.set(e[0], e[1], e[2]).applyMatrix4(N); this.p.push(V.x, V.y, V.z); this.c.push(C.r, C.g, C.b); this.l.push(e[3], e[4], k + 1); this.n.push(nx, ny, nz); } return this;
  }
  /* a round, smooth body: every corner knows which way it looks, so no face shows */
  orb(x, y, z, rx, ry, rz, d, col, low = -1) {
    if (!this.l) { this.l = []; this.n = []; } this.even(); const a = new T.IcosahedronGeometry(1, d).attributes.position, c = new T.Color(), b = new T.Color(col); N.makeRotationY(this.ry); N.setPosition(...this.off);
    for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = Math.max(low, a.getY(i)), Z = a.getZ(i); V.set(x + X * rx, y + Y * ry, z + Z * rz).applyMatrix4(N); this.p.push(V.x, V.y, V.z); c.copy(b).multiplyScalar(.86 + .16 * Y); this.c.push(c.r, c.g, c.b); this.l.push(0, 0, .25); V.set(X / rx, Y / ry, Z / rz).normalize().transformDirection(N); this.n.push(V.x, V.y, V.z); } return this;
  }
  /* a crown: a dark round core that keeps its shape clear, and n twigs around it. Size rx, ry, rz; low: how far down it goes (-1 all round) */
  crown(k, col, x, y, z, rx, ry, rz, n, s, low = -.5, seed = 1) {
    const base = new T.Color(col), c = new T.Color(); for (let i = 0; i < n; i++) { const r = j => h2(i * 7 + j, seed * 31 + 941), v = low + (1 - low) * (i + .5) / n, a = i * 2.39996 + r(1), h = Math.sqrt(Math.max(0, 1 - v * v)), f = .35 + .55 * Math.sqrt(r(2)), X = Math.cos(a) * h, Z = Math.sin(a) * h; c.copy(base).multiplyScalar((.55 + .55 * f + .18 * v) * (.82 + .36 * r(3)));
      this.leaf(k, c, x + X * rx * f, y + v * ry * f, z + Z * rz * f, [X + (r(4) - .5) * 1.1, v + (r(5) - .5) * .9 + .1, Z + (r(6) - .5) * 1.1], s * (.75 + .5 * r(7)), [X, v + .35, Z], r(8) * 3.14); } return this;
  }
  /* a stretch of vines along x, 2.6 m: a hedge on wires with flat faces, open at the bottom, so that stretches run into one another. First what counts from afar (VINE corners), then what you see beside it: underside, single leaves, the old trunk, the stake, the wire */
  vines(seed = 1) {
    const R = (a, b) => h2(a * 7 + seed, b * 13 + 5), Q = [[-.13, .44], [-.27, .70], [-.21, .98], [0, 1.10], [.21, .98], [.27, .70], [.13, .44]], S = [0, 1, 2, 3, 4].map(i => Q.map(([z, y], j) => { const e = i % 4 === 0 ? 0 : 1, f = e ? .58 + .86 * R(i, j) : .80; return [-1.3 + i * .65 + e * .30 * (R(j, i + 9) - .5), .74 + (y - .74) * (y > .74 ? f * 1.18 : .7 + .6 * f), z * f + e * .10 * (R(i, 40) - .5)]; })), c = new T.Color(), tone = (i, j) => c.setScalar((.66 + .10 * Math.min(j, 5 - j) + (j === 2 || j === 3 ? .12 : 0)) * (.86 + .26 * R(i * 3 + 1, j + 20)));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const a = S[i][j], b = S[i + 1][j], d = S[i + 1][j + 1], e = S[i][j + 1]; if ((i + j) % 2) this.tri([a, d, b], tone(i, j)).tri([a, e, d], tone(i + 5, j)); else this.tri([a, e, b], tone(i, j)).tri([b, e, d], tone(i + 5, j)); }
    for (let i = 0; i < 4; i++) { const a = S[i][0], b = S[i + 1][0], d = S[i + 1][6], e = S[i][6]; c.setScalar(.42); this.tri([a, b, d], c).tri([a, d, e], c); } for (const i of [0, 4]) for (let j = 1; j < 6; j++) { c.setScalar(.6); i ? this.tri([S[i][0], S[i][j], S[i][j + 1]], c) : this.tri([S[i][0], S[i][j + 1], S[i][j]], c); }
    /* leaves: they lie on the hedge like tiles, one corner lifted, so that they catch its light and break its outline */
    const mix = (k, j, f) => [0, 1, 2].map(q => (S[k][j][q] * (1 - f) + S[k + 1][j][q] * f + S[k][j + 1][q] * (1 - f) + S[k + 1][j + 1][q] * f) / 2), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
    for (let i = 0; i < 40; i++) { const u = R(i, 60) * 3.99, k = Math.floor(u), j = i % 6, p = mix(k, j, u - k), X = unit(S[k + 1][j].map((v, q) => v - S[k][j][q])), Y = unit(S[k][j + 1].map((v, q) => v - S[k][j][q])), n = unit(cross(X, Y).map(v => -v)), a = R(i, 62) * 6.283, D = unit(X.map((v, q) => v * Math.cos(a) + Y[q] * Math.sin(a))), E = cross(n, D), r = .10 + .07 * R(i, 63), P = (d, e, h) => p.map((v, q) => v + D[q] * d * r + E[q] * e * r + n[q] * h * r); c.setScalar(.82 + .34 * R(i, 64)); const A = P(-.9, 0, .12), B = P(.2, .85, .25), C2 = P(1.25, 0, .75), D2 = P(.2, -.85, .25); this.tri([A, C2, B], c).tri([A, D2, C2], c); }
    const w = "#7d6650"; let q = [-.55, 0, 0]; for (const [x, y, z, r] of [[-.50, .20, .03, .055], [-.58, .38, -.02, .045], [-.50, .60, .01, .05]]) { const n = 5, ring = (o, r) => Array.from({ length: n }, (_, i) => [o[0] + Math.cos(i / n * 6.283) * r, o[1], o[2] + Math.sin(i / n * 6.283) * r]), a = ring(q, r * 1.12), b = ring([x, y, z], r); for (let i = 0; i < n; i++) { const k = (i + 1) % n; c.set(w).multiplyScalar(.8 + .3 * R(i, 70)); this.tri([a[i], b[i], b[k]], c).tri([a[i], b[k], a[k]], c); } q = [x, y, z]; }
    return this.box(.05, 1.24, .05, "#8a7660", 1.27, .58, 0).box(2.6, .012, .012, "#5b5b58", 0, .47, 0);
  }
  /* a door leaf or a shutter: a flat box that knows where it is on itself, so that the paint can show slats, boards or panels. k: 1 shutter, 2 to 2.9 a door (the part after the point picks the pattern) */
  board(k, w, h, d, col, x, y, z) {
    if (!this.l) { this.l = []; this.n = []; this.even(); } const at = this.p.length; this.box(w, h, d, col, x, y, z); const g = new T.BoxGeometry(w, h, d).toNonIndexed().attributes.position, side = w < d; for (let i = side ? 0 : 24; i < (side ? 12 : 36); i++) { const o = at + i * 3; this.l[o] = (side ? g.getZ(i) / d : g.getX(i) / w) + .5; this.l[o + 1] = g.getY(i) / h + .5; this.l[o + 2] = -k; } return this;
  }
  /* what was added since corner `at` is straw. Its light comes from the direction it has in the heap: from (x, y, z) outwards */
  straw(at, x, y, z) { if (!this.l) { this.l = []; this.n = []; } this.even(); N.makeRotationY(this.ry); N.setPosition(...this.off); V1.set(x, y, z).applyMatrix4(N); for (let i = at; i < this.p.length; i += 3) { this.l[i + 2] = -3; V.set(this.p[i], this.p[i + 1], this.p[i + 2]).sub(V1).normalize(); this.n[i] = V.x; this.n[i + 1] = V.y; this.n[i + 2] = V.z; } return this; }
  /* what makes a tiled roof thick: the round ends of the tiles along the eaves, a row of ridge tiles, and tiles along the gables. Same measures as roof() */
  crest(w, h, d, x, y, z, col = "#9a4a30") {
    const a = w / 2, b = d / 2, L = Math.hypot(h, b), o = this.off, s = Math.sin(this.ry), c = Math.cos(this.ry), O = o[0] * c - o[2] * s, base = new T.Color(col), t = new T.Color();
    const half = (A, B, X, U, r0, r1, n, id) => { t.copy(base).multiplyScalar(.72 + .55 * h2(id, 71)); const q = (P, r, k) => { const e = k / n * Math.PI, u = Math.cos(e) * r, v = Math.sin(e) * r; return [P[0] + X[0] * u + U[0] * v, P[1] + X[1] * u + U[1] * v, P[2] + X[2] * u + U[2] * v]; }; for (let k = 0; k < n; k++) { const p0 = q(A, r0, k), p1 = q(A, r0, k + 1), p2 = q(B, r1, k + 1), p3 = q(B, r1, k); this.tri([p0, p3, p2], t).tri([p0, p2, p1], t).tri([B, p2, p3], "#3a2219"); } };
    for (const f of [1, -1]) { const N = [0, b / L, f * h / L], D = [0, -h / L, f * b / L], E = u => [0, y + D[1] * u, z + f * b + D[2] * u]; for (let m = Math.ceil((O - a + .1) * 4.6 - .5 + x * 4.6); (m + .5) / 4.6 - O < x + a - .1; m++) { const X = (m + .5) / 4.6 - O, p = E(-.26), q = E(.07); half([X, p[1] - N[1] * .02, p[2] - N[2] * .02], [X, q[1], q[2]], [f, 0, 0], N, .062, .078, 4, m * 3 + f); }
      for (const e of [-1, 1]) for (let u = 0, n = Math.round(L / .42); u < n; u++) { const p = E(-L + L * u / n), q = E(-L + L * (u + 1.12) / n); half([x + e * (a - .02), p[1], p[2]], [x + e * (a - .02), q[1] + .012, q[2]], [f, 0, 0], N, .085, .10, 5, u * 7 + e + f * 3); } }
    for (let u = 0, n = Math.round(w / .42); u < n; u++) half([x - a + w * u / n, y + h - .035, z], [x - a + w * (u + 1.1) / n, y + h - .025, z], [0, 0, 1], [0, 1, 0], .105, .125, 6, u * 11); return this;
  }
  /* a roof with two slopes, ridge along x */
  roof(w, h, d, col, x, y, z, ry = 0) { const a = w / 2, b = d / 2, o = this.off, r = this.ry; const s = Math.sin(r), c = Math.cos(r); this.off = [o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c]; this.ry = r + ry; const q = (p, k, l, m) => this.tri([p, k, l], col).tri([p, l, m], col);
    q([-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0]); q([a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0]); this.tri([[a, 0, b], [a, 0, -b], [a, h, 0]], "#efe3cf").tri([[-a, 0, -b], [-a, 0, b], [-a, h, 0]], "#efe3cf"); q([-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]); this.off = o; this.ry = r; return this; }
  geo(flat = true) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(this.c), 3)); flat3(g); round(g);
    if (this.l) { this.even(); g.setAttribute("leaf", new T.BufferAttribute(new Float32Array(this.l), 3)); const n = g.attributes.normal.array; for (let i = 0; i < this.l.length; i += 3) if (this.l[i + 2] > 0 || this.l[i + 2] < -2.95) { n[i] = this.n[i]; n[i + 1] = this.n[i + 1]; n[i + 2] = this.n[i + 2]; } for (let i = 2; i < this.l.length; i += 3) if (this.l[i] > .5) { g.userData.leafy = true; break; } } return g; }
}
/* which way every face looks, for corners without a list: the same as computeVertexNormals, a good deal faster */
function flat3(g) { const p = g.attributes.position.array, n = new Float32Array(p.length), f = Math.fround; for (let i = 0; i < p.length; i += 9) { const bx = p[i + 3], by = p[i + 4], bz = p[i + 5], cx = p[i + 6] - bx, cy = p[i + 7] - by, cz = p[i + 8] - bz, ax = p[i] - bx, ay = p[i + 1] - by, az = p[i + 2] - bz; let x = f(cy * az - cz * ay), y = f(cz * ax - cx * az), z = f(cx * ay - cy * ax); const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); n[i] = n[i + 3] = n[i + 6] = x * l; n[i + 1] = n[i + 4] = n[i + 7] = y * l; n[i + 2] = n[i + 5] = n[i + 8] = z * l; } g.setAttribute("normal", new T.BufferAttribute(n, 3)); }
/* round things look round: where two faces of the same shape meet at less than about 48 degrees, the light runs smoothly over the edge */
function round(g) {
  const a = g.attributes.position.array, n = g.attributes.normal.array, L = n.length / 3, next = new Int32Array(L).fill(-1), o = new Float32Array(n);
  /* corners at the same place, found by a table of numbers */ let S = 64; while (S < L * 2) S *= 2; const head = new Int32Array(S).fill(-1), key = new Int32Array(S), all = [];
  for (let i = 0; i < L; i++) { const k = Math.round(a[i * 3] * 200) * 73856093 ^ Math.round(a[i * 3 + 1] * 200) * 19349663 ^ Math.round(a[i * 3 + 2] * 200) * 83492791; let q = (k ^ k >>> 15) & S - 1; while (head[q] >= 0 && key[q] !== k) q = q + 1 & S - 1; if (head[q] >= 0) next[i] = head[q]; else { key[q] = k; all.push(q); } head[q] = i; }
  for (let u = 0; u < all.length; u++) { const h = head[all[u]]; if (next[h] < 0) continue; /* a corner that touches no other keeps its face */
    for (let i = h; i >= 0; i = next[i]) { let x = 0, y = 0, z = 0; const p = i * 3, ox = o[p], oy = o[p + 1], oz = o[p + 2], ax = a[p], ay = a[p + 1], az = a[p + 2]; for (let j = h; j >= 0; j = next[j]) { const q = j * 3, qx = o[q], qy = o[q + 1], qz = o[q + 2]; if (ox * qx + oy * qy + oz * qz > .67 && Math.abs(ax - a[q]) + Math.abs(ay - a[q + 1]) + Math.abs(az - a[q + 2]) < .02) { x += qx; y += qy; z += qz; } } const l = Math.sqrt(x * x + y * y + z * z) || 1; n[p] = x / l; n[p + 1] = y / l; n[p + 2] = z / l; } }
}
/* the ink line: the same shape a little fatter, seen from inside. Switched off at present */
export function hull(g, w = .06) {
  const a = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => Math.round(a.getX(i) * 60) + "," + Math.round(a.getY(i) * 60) + "," + Math.round(a.getZ(i) * 60);
  for (let i = 0; i < a.count; i++) { const q = k(i), v = m.get(q) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(q, v); }
  const p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const v = m.get(k(i)), l = Math.hypot(...v) || 1; p[i * 3] = a.getX(i) + v[0] / l * w; p[i * 3 + 1] = a.getY(i) + v[1] / l * w; p[i * 3 + 2] = a.getZ(i) + v[2] / l * w; }
  const o = new T.BufferGeometry(); o.setAttribute("position", new T.BufferAttribute(p, 3)); return o;
}
/* what things are made of that are being built right now: vehicle() turns it to painted metal */
let stuff = null; const AT = new T.Vector3(), MI = new T.Matrix4();
export function mesh(pile, line = .05, shadow = true, mat = stuff || toon) { const g = pile.geo(), o = new T.Mesh(g, g.userData.leafy && mat === toon ? foliage : mat); if (g.userData.leafy) o.customDepthMaterial = leafDepth; o.castShadow = shadow; o.receiveShadow = true; return o; }

/* the same, but cut into squares of the map, so that only the squares in front of you are drawn */
export function spread(pile, line = .05, shadow = true, mat = toon, cell = 36) {
  const g = new T.Group(), m = new Map(), p = pile.p, c = pile.c, l = pile.l; g.userData.lots = 1; if (l) pile.even(); for (let i = 0; i < p.length; i += 9) { const k = Math.round((p[i] + p[i + 3] + p[i + 6]) / 3 / cell) * 999 + Math.round((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / cell), q = m.get(k); q ? q.push(i) : m.set(k, [i]); }
  const part = (from, at) => { const o = new Float32Array(at.length * 9); for (let i = 0, k = 0; i < at.length; i++) for (let j = at[i], e = j + 9; j < e; j++) o[k++] = from[j]; return o; }; for (const [k, at] of m) { const q = new Pile(); q.p = part(p, at); q.c = part(c, at); if (l) { q.l = part(l, at); q.n = part(pile.n, at); } m.set(k, q); }
  for (const q of m.values()) g.add(mesh(q, line, shadow, mat)); return g;
}
/* cuts a big finished mesh into such squares. The first one stays in o, the others hang on it, so showing, hiding and moving o works as before */
export function chop(o, cell = 36) {
  const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position.array, m = new Map(); for (let i = 0; i < p.length; i += 9) { const k = Math.round((p[i] + p[i + 3] + p[i + 6]) / 3 / cell) * 999 + Math.round((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / cell); m.has(k) ? m.get(k).push(i / 3) : m.set(k, [i / 3]); }
  if (m.size < 2) return; let first = true; for (const l of m.values()) { const q = new T.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], z = a.itemSize, out = new a.array.constructor(l.length * 3 * z); l.forEach((v, i) => out.set(a.array.subarray(v * z, (v + 3) * z), i * 3 * z)); q.setAttribute(n, new T.BufferAttribute(out, z, a.normalized)); }
    if (first) { o.geometry = q; first = false; } else { const c = new T.Mesh(q, o.material); c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.renderOrder = o.renderOrder; c.customDepthMaterial = o.customDepthMaterial; o.add(c); } }
}
/* roof tiles, slats and the like are too small for the coarser shadow maps. So the corners are put in order, big faces and leaves first, and those maps stop after them */
const count = n => { const o = new Uint32Array(n); for (let i = 0; i < n; i++) o[i] = i; return o; };
export function coarse(o) {
  const g = o.geometry, p = g.attributes.position.array, L = g.attributes.leaf && g.attributes.leaf.array, old = g.index && g.index.array, n = (old ? old.length : p.length / 3) / 3; if (g.userData.lod) return void hook(o); if (n < 500 || g.userData.few || g.userData.big) return void (g.userData.big && hook(o));
  if (!old && !g.groups.length) g.setIndex(new T.BufferAttribute(count(n * 3), 1)); const boxy = o.material === toon || o.material === foliage || o.material === toon2; if (!boxy && levels(g)) return void hook(o); const list = g.index && g.index.array;
  const cls = new Uint8Array(n), many = [0, 0, 0, 0, 0], at = (t, k) => old ? old[t * 3 + k] : t * 3 + k; for (let t = 0; t < n; t++) { const t3 = t * 3, a = old ? old[t3] * 3 : t3 * 3, b = old ? old[t3 + 1] * 3 : t3 * 3 + 3, c = old ? old[t3 + 2] * 3 : t3 * 3 + 6, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, S = .5 * Math.sqrt(nx * nx + ny * ny + nz * nz); many[cls[t] = S > .3 || L && L[a + 2] > 0 ? 0 : S > .03 ? 1 : S > .006 ? 2 : S > .0012 ? 3 : 4]++; }
  if (many[2] + many[3] + many[4] < n * .2) { if (boxy && levels(g)) hook(o); return; } const I = new Uint32Array(n * 3), w = [0]; for (let i = 0; i < 4; i++) w.push(w[i] + many[i]); const big = w.slice(1).map(v => v * 3); for (let t = 0; t < n; t++) { const k = w[cls[t]]++ * 3; I[k] = at(t, 0); I[k + 1] = at(t, 1); I[k + 2] = at(t, 2); } if (list) g.setIndex(new T.BufferAttribute(list.constructor === Uint32Array || p.length > 196600 ? I : new Uint16Array(I), 1)); else /* without a list of corners: the corners themselves are put in that order */ for (const k in g.attributes) { const q = g.attributes[k], z = q.itemSize, v = q.array, w2 = new v.constructor(I.length * z); for (let i = 0; i < I.length; i++) for (let j = 0; j < z; j++) w2[i * z + j] = v[I[i] * z + j]; const b = new T.BufferAttribute(w2, z, q.normalized); g.setAttribute(k, b); } g.userData.big = big; hook(o);
}
/* finished shapes that nobody changes any more: which way a face looks fits into 4 bytes instead of 12, its colour into 8 instead of 12. That is a third less for a phone to hold and to read for every corner it draws */
const PACKED = new WeakMap();
export function pack(g) {
  const n = g.attributes.position.count; if (n < 300) return; const small = (name, Kind, top, low) => { const a = g.attributes[name]; if (!a || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.itemSize !== 3 || a.usage !== T.StaticDrawUsage) return; let b = PACKED.get(a);
    if (!b) { const v = a.array, o = new Kind(n * 4); for (let i = 0, j = 0, e = n * 3; i < e; i += 3, j += 4) { const x = v[i], y = v[i + 1], z = v[i + 2]; if (!(x >= low - .001 && x <= 1.001 && y >= low - .001 && y <= 1.001 && z >= low - .001 && z <= 1.001)) return; o[j] = Math.floor((x < low ? low : x > 1 ? 1 : x) * top + .5); o[j + 1] = Math.floor((y < low ? low : y > 1 ? 1 : y) * top + .5); o[j + 2] = Math.floor((z < low ? low : z > 1 ? 1 : z) * top + .5); } b = new T.InterleavedBufferAttribute(new T.InterleavedBuffer(o, 4), 3, 0, true); PACKED.set(a, b); } g.setAttribute(name, b); };
  small("normal", Int8Array, 127, -1); small("color", Uint16Array, 65535, 0);
}
/* the same body for further away: corners closer together than `cell` become one, and whatever collapses is left out. It shares all its data with the full one, only the list of triangles is new */
const thinned = new WeakMap();
export function thin(g, cell = .06) {
  if (thinned.has(g)) return thinned.get(g); const p = g.attributes.position, ix = g.index && g.index.array, n = g.userData.lod ? g.userData.lod[0][1] : ix ? ix.length : p.count, first = new Map(), rep = new Uint32Array(p.count), I = [], L = new T.BufferGeometry();
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) / cell) + "," + Math.round(p.getY(i) / cell) + "," + Math.round(p.getZ(i) / cell); if (!first.has(k)) first.set(k, i); rep[i] = first.get(k); }
  const part = (from, to) => { const at = I.length; for (let i = from; i < to; i += 3) { const a = rep[ix ? ix[i] : i], b = rep[ix ? ix[i + 1] : i + 1], c = rep[ix ? ix[i + 2] : i + 2]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } return [at, I.length - at]; };
  for (const k in g.attributes) L.setAttribute(k, g.attributes[k]); if (g.groups.length) for (const q of g.groups) L.addGroup(...part(q.start, q.start + q.count), q.materialIndex); else part(0, n);
  L.setIndex(new T.BufferAttribute(p.count < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1)); L.boundingSphere = g.boundingSphere; L.boundingBox = g.boundingBox; thinned.set(g, L); return L;
}
/* the thin body beyond `d` metres, the full one again a little closer */
export function near(o, dist, d = 26) {
  const u = o.userData, far = dist > (u.thinned ? d - 3 : d); if (far === !!u.thinned) return; u.thinned = far; o.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const g = m.userData.full || m.geometry; if ((g.index || g.attributes.position).count < 4500) return; m.userData.full = g; m.geometry = far ? thin(g) : g; });
}
/* the same body in three simpler models: corners of one colour that look the same way and stand closer together than a cell become one, and what collapses is left out. All four share their corners; the lists of
   triangles stand one after the other in one index, so changing the model only means drawing another part of it */
const CELL = [.1, .26, .65];
export function levels(g) {
  if (g.userData.lod) return true; if (g.groups.length || !g.index) return false; const p = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, L = g.attributes.leaf, ix = g.index.array, n = ix.length, out = [ix], lod = [[0, n]]; let at = n, last = n, prev = ix;
  const V = p.count, size = 1 << Math.ceil(Math.log2(V * 1.6 + 2)), slot = new Int32Array(size), h1 = new Int32Array(V), h2_ = new Int32Array(V), rep = new Int32Array(V), same = new Int32Array(V);
  /* what must be alike for two corners to become one, apart from the place: which way they look and their colour */
  for (let i = 0; i < V; i++) same[i] = L && L.getZ(i) > 0 ? -1 : (N ? (Math.round(N.getX(i) * 2.4) + 3) * 49 + (Math.round(N.getY(i) * 2.4) + 3) * 7 + Math.round(N.getZ(i) * 2.4) + 3 : 0) + 343 * (C ? Math.round(C.getX(i) * 12) * 400 + Math.round(C.getY(i) * 12) * 20 + Math.round(C.getZ(i) * 12) : 0);
  for (const cell of CELL) {
    const I = []; slot.fill(-1); for (let i = 0; i < V; i++) {
      rep[i] = i; if (same[i] < 0) continue; const x = Math.round(p.getX(i) / cell), y = Math.round(p.getY(i) / cell), z = Math.round(p.getZ(i) / cell); h1[i] = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(same[i], 2654435761); h2_[i] = Math.imul(x, 15485863) + Math.imul(y, 32452843) + Math.imul(z, 49979687) + same[i] | 0;
      for (let k = (h1[i] ^ h1[i] >>> 15) & size - 1; ; k = k + 1 & size - 1) { const q = slot[k]; if (q < 0) { slot[k] = i; break; } if (h1[q] === h1[i] && h2_[q] === h2_[i]) { rep[i] = q; break; } }
    }
    for (let i = 0; i < n; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], c = rep[ix[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
    if (I.length > last * .85) { lod.push(lod[lod.length - 1]); continue; } out.push(I); lod.push([at, I.length]); at += I.length; last = I.length;
  }
  if (out.length < 2) return false; const all = p.count < 65536 ? new Uint16Array(at) : new Uint32Array(at); let k = 0; for (const l of out) { all.set(l, k); k += l.length; } g.setIndex(new T.BufferAttribute(all, 1)); g.userData.lod = lod; g.setDrawRange(...lod[0]); return true;
}
/* which model: the shadow maps by the size of their dots, the picture by how large a cell is on the screen, about two points at most. o.userData.dist: how far the nearest of many copies is */
export function hookLevels(o) {
  const use = (g, i) => { const q = g.userData.lod[i]; g.drawRange.start = q[0]; g.drawRange.count = q[1]; };
  o.onBeforeShadow = (r, q, c, eye, g) => { if (g.userData.lod) use(g, eye.right > 200 ? 3 : eye.right > 40 ? 2 : 1); }; o.onAfterShadow = (r, q, c, eye, g) => { if (g.userData.lod) use(g, 0); };
  o.onBeforeRender = (r, q, c, g) => { if (!g.userData.lod || !c.isPerspectiveCamera) return; if (o.userData.house && mode(o) !== 1) { use(g, mode(o) ? 0 : 2); return; } let d = o.userData.dist, k = 1; if (d === undefined) { if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere, m = o.matrixWorld; k = m.getMaxScaleOnAxis(); d = AT.copy(b.center).applyMatrix4(m).distanceTo(c.position) - b.radius * k; }
    const dot = d / (r.domElement.height / r.getPixelRatio() * .5 * c.projectionMatrix.elements[5]) * (o.userData.ease || 2.6) / k; use(g, dot > CELL[2] ? 3 : dot > CELL[1] ? 2 : dot > CELL[0] ? 1 : 0); };
  o.onAfterRender = (r, q, c, g) => { if (g.userData.lod) use(g, 0); };
}
function hook(o) {
  if (o.geometry.userData.lod) return hookLevels(o);
  /* Samuel, 30 December 2026: a house shows its tiles, sills and door handles only when it nearly fills the screen; until then it is a box with windows, doors and shutters. The classes are cut off by how far the nearest corner of the box around the piece is */
  o.onBeforeShadow = (r, q, c, eye, g) => { const b = g.userData.big; if (b) g.drawRange.count = b[eye.right > 200 ? 0 : eye.right > 30 ? 1 : 2]; }; o.onAfterShadow = (r, q, c, eye, g) => { g.drawRange.count = Infinity; };
  o.onBeforeRender = (r, q, c, g) => { const big = g.userData.big; if (!big || !c.isPerspectiveCamera) return; if (o.userData.house && mode(o) !== 1) { g.drawRange.count = mode(o) ? Infinity : big[1]; return; } if (!g.boundingBox) g.computeBoundingBox(); const m = o.matrixWorld, k = m.getMaxScaleOnAxis(), d = g.boundingBox.distanceToPoint(AT.copy(c.position).applyMatrix4(MI.copy(m).invert())) * k / c.projectionMatrix.elements[5] * (LEAN ? 3.4 : 2.2); if (d > 9) g.drawRange.count = big[d > 170 ? 0 : d > 26 ? 1 : d > 14 ? 2 : 3]; };
  o.onAfterRender = (r, q, c, g) => { g.drawRange.count = Infinity; };
}
/* many copies of one thing, also square by square. at: [x, z] of copy i, set: puts copy i into place j of a mesh */
/* corners of a stretch of vines that are drawn from afar */
export const VINE = 144;
export function scatter(geo, mat, at, set, cell = 55) { const g = new T.Group(), m = new Map(); g.userData.lots = 1; at.forEach((q, i) => { const k = Math.round(q[0] / cell) * 999 + Math.round(q[1] / cell); m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }); for (const l of m.values()) { const o = new T.InstancedMesh(geo, mat, l.length); l.forEach((i, j) => set(o, i, j)); g.add(o); } return g; }

/* ---- the olive tree: twisted trunk, silver-green cushions of leaves, and places where the olives hang ---- */
export function tree(v) {
  const p = new Pile(), r = (i) => h2(i, v * 7 + 1); let x = 0, z = 0, a = r(1) * 6; const bark = ["#7a6a58", "#6d5e4d", "#857562"];
  for (let i = 0; i < 4; i++) { const nx = x + Math.cos(a) * .16, nz = z + Math.sin(a) * .16; p.cyl(.34 - i * .05, .42 - i * .06, .62, 6, bark[i % 3], (x + nx) / 2, .28 + i * .5, (z + nz) / 2, Math.sin(a) * .28, -Math.cos(a) * .28); x = nx; z = nz; a += 1.7; }
  const arms = [], n = 4; for (let i = 0; i < n; i++) { const b = i / n * 6.28 + r(9) * 2, l = .9 + r(i + 20) * .3; p.cyl(.1, .19, l * 1.35, 5, bark[i % 3], x + Math.cos(b) * l * .42, 2.3, z + Math.sin(b) * l * .42, Math.sin(b) * .85, -Math.cos(b) * .85); arms.push([x + Math.cos(b) * l, 2.85 + r(i + 30) * .5, z + Math.sin(b) * l]); }
  const leaf = new Pile(), greens = ["#8a9c78", "#768b68", "#a3b18e", "#687f5d", "#95a681"], balls = [[x, 3.75, z, .95], ...arms.map((q, i) => [q[0] * 1.15, q[1] + .1, q[2] * 1.15, .68 + r(i + 40) * .2])]; for (let i = 0; i < 8; i++) { const w = i * .785 + r(50) * 2, d = i % 2 ? 1.25 : .8; balls.push([x + Math.cos(w) * d, (i % 2 ? 2.95 : 3.75) + r(i + 51) * .45, z + Math.sin(w) * d, .52 + r(i + 71) * .24]); }
  balls.forEach((b, i) => { const g = new T.IcosahedronGeometry(b[3], 1), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const j = .86 + .28 * h2(Math.round(q.getX(k) * 90) + i * 13, Math.round(q.getY(k) * 90) + Math.round(q.getZ(k) * 90) * 3 + v); q.setXYZ(k, q.getX(k) * j, q.getY(k) * j * .8, q.getZ(k) * j); } leaf.add(g, greens[b[1] > 3.7 ? (i % 2 ? 2 : 4) : i % 5], b[0], b[1], b[2], 0, 0, 0, .16); });
  /* where olives hang: on the outside of the cushions, mostly low */
  const spots = []; for (let i = 0; spots.length < 34 && i < 900; i++) { const b = balls[i % balls.length], u = h2(i, v + 60) * 6.283, w = h2(i, v + 61) * 1.5 - .95, c = Math.sqrt(Math.max(0, 1 - w * w)), q = [b[0] + Math.cos(u) * c * b[3] * 1.1, b[1] + w * b[3] * .9, b[2] + Math.sin(u) * c * b[3] * 1.1]; if (balls.every(o => o === b || Math.hypot(q[0] - o[0], (q[1] - o[1]) / .8, q[2] - o[2]) > o[3] * .98)) spots.push(q); }
  return { wood: p.geo(), leaf: leaf.geo(), spots };
}
export const olive = () => { const g = new T.SphereGeometry(.062, 6, 4); g.scale(1, 1.3, 1); return g; };

/* a black picking bucket with its olives */
/* olives as they are in the harvest, many in one shape (harvest/tools.js) */
let skin = null; const oliveSkin = () => { if (!skin) { skin = oliveMat(); skin.vertexColors = true; } return skin; }, heaps = new Map();
/* every olive has 36 faces, a full load of a van 45,000. From a few steps away six faces an olive are enough: they stand behind the full list, made of the same corners */
const fewer = g => { const I = [...g.index.array], n = I.length, EV = 35, E = [14, 16, 18, 20]; for (let b = 0; b < g.attributes.position.count; b += EV) for (let i = 0; i < 3; i++) I.push(b, b + E[i], b + E[i + 1], b + E[i + 1], b + E[i], b + 28); g.setIndex(I); g.setDrawRange(0, n); g.userData.few = [n, I.length - n]; return g; };
export const manyOlives = (key, make) => {
  if (!heaps.has(key)) heaps.set(key, fewer(make())); const g = heaps.get(key), m = new T.Mesh(g, oliveSkin()), few = g.userData.few; m.receiveShadow = true;
  m.onBeforeRender = (r, q, c) => { if (AT.setFromMatrixPosition(m.matrixWorld).distanceTo(c.position) > 9) g.setDrawRange(few[0], few[1]); }; m.onAfterRender = () => g.setDrawRange(0, few[0]); return m;
};
export const fill = (r, h) => { const g = new T.Group(); g.add(manyOlives("f" + r, () => heapShape(r * .96, 0, 1.45)), mesh(new Pile().cyl(r * .96, r * .96, .02, 14, "#1d1920", 0, -.012, 0), 0, false)); g.children.forEach(c => { c.position.y = h; }); return g; };
export const bed = (w, d, h, most = 1200) => manyOlives([w, d, h, most].join(), () => bedShape(w, d, h, Math.max(1.3, Math.sqrt(w * d / most) / .0225)));
export function bucket(r = .24) { /* the same tub you pick into (harvest/tools.js), heaped with olives, leaves and twigs */
  if (!tub) tub = { m: tubMat(), body: pailShape(28), grips: handles(), heap: heapShape(), top: litter(PR - .02, PH + .012), skin: litterMat(), floor: new T.CircleGeometry(PR - .02, 20).rotateX(-Math.PI / 2), dark: new T.MeshStandardMaterial({ color: 0x120d10, roughness: 1 }) };
  const g = new T.Group(), s = TUB, put = (a, m, p = g) => { const q = new T.Mesh(a, m); q.castShadow = q.receiveShadow = true; q.scale.setScalar(s); p.add(q); return q; }, f = new T.Group(); put(tub.body, tub.m); put(tub.grips, tub.m); put(tub.heap, oliveSkin(), f); put(tub.top, tub.skin, f).castShadow = false; put(tub.floor, tub.dark, f).position.y = (PH - .045) * s; g.add(f); g.userData.fill = f; return g; }
/* how much bigger it is on the farm, and where its grip is then */
export const TUB = 1.1;
let tub = null;
/* how full it is, 0 to 1; a bucket is narrower further down */
export const level = (f, q) => { f.visible = q > .03; f.position.y = -.37 * (1 - q); f.scale.set(.78 + .22 * q, 1, .78 + .22 * q); };
export const pole = () => mesh(new Pile().cyl(.035, .045, 3.2, 5, "#c49a5e", 0, 1.3, 0), .02);
/* a hoe, and wild broom: a sheaf of thin green rods full of yellow flowers */
export const hoe = () => mesh(new Pile().cyl(.024, .028, 1.25, 6, "#b98a50", 0, .6, 0).box(.2, .035, .3, "#6f757b", 0, 1.2, .14).box(.07, .1, .07, "#4c5157", 0, 1.2, 0), .014);
/* lite: for further away, a third of the twigs and those thicker */
export function giesta(lite) { const p = new Pile(), n = lite ? 16 : 54; for (let i = 0; i < n; i++) { const a = i * 2.4, q = h2(i, 302), t = .12 + .62 * q, r = .05 + .22 * h2(i, 301), x = Math.cos(a), z = Math.sin(a); p.leaf(LEAF.broom, C.setScalar(.75 + .4 * h2(i, 303)).getHex(), x * r, -.04, z * r, [x * Math.sin(t), Math.cos(t), z * Math.sin(t)], (1.05 + .55 * h2(i, 304)) * (lite ? 1.15 : 1), [x, .7, z], h2(i, 305) * 3.14, lite ? .95 : .62); } return p.geo(); }
/* a wild shrub of the hillside: rock rose, heather, young holm oak */
/* cistus and rosemary: many slender shoots that rise from the foot and lean outwards, lighter towards their ends */
export function shrub(p, x, y, z, s, col, n = 84) {
  const id = lot(x, z), k = id % 3 === 1 ? LEAF.shrub : LEAF.olive, base = new T.Color(col).lerp(C.set("#6e7a48"), .25).multiplyScalar(k ? 1.05 : 1.5), c = new T.Color(), r = (i, j) => h2(i * 5 + j, id + 401);
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + r(i, 0) * .8, t = .15 + 1.1 * Math.sqrt(r(i, 1)), f = r(i, 2) * .62, X = Math.cos(a), Z = Math.sin(a), d = f * s * .85, lean = .85 + .3 * r(i, 3); c.copy(base).multiplyScalar((.55 + .75 * f) * (.8 + .4 * r(i, 4))); p.leaf(k, c, x + X * Math.sin(t) * d, y + Math.cos(t) * d * lean - .02, z + Z * Math.sin(t) * d, [X * Math.sin(t) * 1.1, Math.cos(t) + .15, Z * Math.sin(t) * 1.1], s * (.34 + .2 * r(i, 3)) * Math.min(1.6, Math.sqrt(84 / n)), [X * .8, .75, Z * .8], r(i, 4) * 3.14, .58); }
  return p;
}
/* a stake with a ribbon: here is room for a tree */
export const stake = () => new Pile().cyl(.035, .045, 1.25, 5, "#d9b77c", 0, .6, 0).box(.13, .13, .13, "#fffaf0", 0, 1.12, 0).box(.32, .11, .02, "#e0452f", .2, 1.12, 0, .3).geo();
export const yoke = () => { const g = new T.Group(); g.add(mesh(new Pile().box(2.1, .08, .1, "#a5753f", 0, 0, 0), .02)); g.userData.b = [-.95, -.62, .62, .95].map(x => { const b = bucket(.21); b.scale.setScalar(.68); b.add(mesh(new Pile().cyl(.012, .012, .5, 4, "#cdbb94", 0, .72, 0), 0, false)); b.position.set(x, -.95, 0); g.add(b); return b; }); return g; };
/* the net: a big square cloth with a slit from the upper edge to the trunk. It lies over the terrace, hangs down over the wall and goes on over the terrace below.
   k is how far it has been laid out, pull how far it has been hauled in again. In between it is real cloth: every knot has a place it wants to go to (want),
   but it also hangs on its neighbours, falls, drags over the ground and settles by itself (step). All of that happens in the net's own frame: a along the terrace, b downhill */
const wall = (x, z) => { const u = (TER.z - (z - bend(x))) / TER.step, k = Math.floor(u); return u - k > .8 && u - k < .92 && k >= -1 && k < TER.n ? wallTop(k) + .2 : -99; };
let weave, ties; const NX = 30, NZ = 46, WIDE = 10.4, UPHILL = 3.3, LONG = 12.6, HALF = NX / 2, NC = NX + 2, NN = NC * (NZ + 1), SLIT = Math.round(UPHILL / LONG * NZ);
const ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* throwing it: how long the arms take, how long it flies */
const SWING = .62, FLY = 1.25;
/* taking it in: the left side is lifted and walked to the middle, then round to the right side, which is lifted and walked in as well. FOOT: how much cloth slopes from the hands to the ground, over REACH metres */
const LIFT1 = .06, END1 = .38, DOWN = .43, AT2 = .65, LIFT2 = .71, END2 = .9, FOOT = 1.75, REACH = 1.3;
/* the olives in the free cloth are counted in a grid of small squares (GS metres), FLAT of them fit in one layer, OH is how much a layer adds */
const CORNER = [0, NC - 1, NC * NZ, NN - 1], INWARD = [4 * NC + 4, 4 * NC + NC - 5, NC * (NZ - 4) + 4, NC * (NZ - 4) + NC - 5], /* how far each knot may ever be from each corner, along the cloth, round the slit */ SPAN = CORNER.map(c => Float32Array.from({ length: NN }, (_, o) => { const at = i => { const e = i % NC, k = e > HALF ? e - 1 : e; return [(k / NX - .5) * WIDE, Math.floor(i / NC) / NZ * LONG - UPHILL, e > HALF ? 1 : -1]; }, [a, b, s] = at(c), [x, z, t] = at(o), cut = s !== t && a !== x && b + (z - b) * (a / (a - x)) < 0; return 1.02 * (cut ? Math.hypot(a, b) + Math.hypot(x, z) : Math.hypot(a - x, b - z)); })), GS = .14, GA = -8, GB = -6, GX = 115, GZ = 136, FLAT = 8, OH = .042;
export class Net {
  constructor() {
    if (!weave) { const c = document.createElement("canvas"), W = 1024, H = 1240; c.width = W; c.height = H; const x = c.getContext("2d"); x.fillStyle = "rgba(70,138,102,.5)"; x.fillRect(0, 0, W, H); for (let i = 0; i <= 118; i++) { x.strokeStyle = i % 8 ? "rgba(44,106,76,.85)" : "rgba(28,80,56,1)"; x.lineWidth = i % 8 ? 1.9 : 3.2; const q = i * 10.5; x.beginPath(); if (q < W) { x.moveTo(q, 0); x.lineTo(q, H); } x.moveTo(0, q); x.lineTo(W, q); x.stroke(); } x.strokeStyle = "#1d5138"; x.lineWidth = 18; x.strokeRect(6, 6, W - 12, H - 12); weave = new T.MeshStandardMaterial({ roughness: .7, map: new T.CanvasTexture(c), transparent: true, side: T.DoubleSide, depthWrite: false }); weave.map.colorSpace = T.SRGBColorSpace; weave.map.anisotropy = 8;
      /* which knots hang together: neighbours, and one diagonal in every mesh */
      ties = []; const at = (j, e) => j * NC + e; for (let j = 0; j <= NZ; j++) for (let e = 0; e < NC; e++) { const seam = e === HALF; if (e < NC - 1 && !(seam && j < SLIT)) ties.push(at(j, e), at(j, e + 1)); if (j < NZ) ties.push(at(j, e), at(j + 1, e)); if (j < NZ && e < NC - 1 && !seam) ties.push(at(j + (e + j) % 2, e), at(j + 1 - (e + j) % 2, e + 1)); } ties = new Uint16Array(ties); }
    const g = new T.BufferGeometry(), F = () => new Float32Array(NN), uv = new Float32Array(NN * 2), ix = []; this.A = F(); this.B = F();
    for (let j = 0; j <= NZ; j++) for (let e = 0; e < NC; e++) { const o = j * NC + e, u = (e > HALF ? e - 1 : e) / NX; uv[o * 2] = u; uv[o * 2 + 1] = 1 - j / NZ; this.A[o] = (u - .5) * WIDE; this.B[o] = j / NZ * LONG - UPHILL; if (j < NZ && e < NC - 1 && e !== HALF) ix.push(o, o + NC, o + 1, o + NC, o + NC + 1, o + 1); }
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(NN * 3), 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(ix); this.mesh = new T.Mesh(g, weave); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.h = F(); this.G = F(); this.P = new Float32Array(NN * 3); this.O = new Float32Array(NN * 3); this.R = new Float32Array(ties.length / 2); this.D = F(); this.W = new Uint8Array(NN); this.t = new Float32Array(4); this.k = 1; this.pull = 0; this.clock = 9; this.i = -1; this.v = new T.Vector3(); this.c = new T.Vector3(); this.hand = null; this.tug = 0; this.tip = 0; this.full = 1; this.left = 0;
  }
  /* lay it out around the tree at q: along the terrace, and downhill over the edge */
  place(q, i) {
    if (this.i === i) return; this.i = i; this.loose = false; this.soft = undefined; this.ob = null; const s = (bend(q.x + .5) - bend(q.x - .5)), l = Math.hypot(1, s); this.q = q; this.tx = 1 / l; this.tz = s / l; const { A, B, G, h } = this;
    for (let o = 0; o < NN; o++) { const a = A[o], b = B[o], [x, z] = this.out(a, b), up = d => height(x + d * this.tz, z - d * this.tx), e = o % NC, j = (o - e) / NC; G[o] = Math.max(up(0), up(.4), up(.8), up(1.1), wall(x, z)) + .1 + .035 * Math.sin(a * 2.3 + b) * Math.sin(b * 1.9 - a) + (e === 0 || e === NC - 1 || j === 0 || j === NZ ? .05 : 0); h[o] = G[o]; }
    for (let r = 0; r < 14; r++) for (let o = NC; o < NN - NC; o++) h[o] = Math.max(G[o], (h[o - NC] + h[o + NC]) / 2 - .02);
    /* the ground the cloth slides over is a little lower than the cloth at rest */ for (let o = 0; o < NN; o++) G[o] = h[o] - .035;
    for (let n = 0; n < ties.length; n += 2) { const a = ties[n], b = ties[n + 1]; this.R[n / 2] = Math.hypot(A[a] - A[b], h[a] - h[b], B[a] - B[b]); }
    /* the place on the open side of the tree where somebody stands to throw it out and to haul it in, looking over the whole net */
    this.ca = 1.9; this.cb = 2.2; this.fa = -1; this.fb = 0; const [cx, cz] = this.out(this.ca, this.cb); this.c.set(cx, this.floor(this.ca, this.cb), cz); const [sx, sz] = this.out(this.ca - this.fa * .8, this.cb - this.fb * .8); this.spot = [sx, sz]; const [ex, ez] = this.out(this.ca, this.cb + 0), [gx, gz] = this.out(this.ca + this.fa, this.cb + this.fb); this.look = Math.atan2(gx - ex, gz - ez);
    /* how far every knot has to travel to get there. Whatever lies behind the trunk goes round it on the lower side */
    const VA = -.15, VB = .85, vl = Math.hypot(this.ca - VA, this.cb - VB); this.far = 0; for (let o = 0; o < NN; o++) { const a = A[o], b = B[o], left = o % NC <= HALF, cross = a < -.01 ? b + (this.cb - b) * (-a / (this.ca - a)) : b; this.W[o] = left && cross < VB ? 1 : 0; this.D[o] = this.W[o] ? Math.hypot(a - VA, b - VB) + vl : Math.hypot(this.ca - a, this.cb - b); this.far = Math.max(this.far, this.D[o]); }
    this.VA = VA; this.VB = VB; this.vl = vl; this.hand = null; this.tip = 0; this.clock = this.k > .5 ? 9 : 0; this.fresh = true; this.old = ""; this.rest(1);
  }
  out(a, b) { return [this.q.x + a * this.tx - b * this.tz, this.q.z + a * this.tz + b * this.tx]; }
  into(x, z) { const dx = x - this.q.x, dz = z - this.q.z; return [dx * this.tx + dz * this.tz, -dx * this.tz + dz * this.tx]; }
  floor(a, b, H = this.G) { const x = Math.min(NX - .001, Math.max(0, (a / WIDE + .5) * NX)), y = Math.min(NZ - .001, Math.max(0, (b + UPHILL) / LONG * NZ)), i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, o = j * NC + i + (i >= HALF ? 1 : 0); return (H[o] * (1 - f) + H[o + 1] * f) * (1 - g) + (H[o + NC] * (1 - f) + H[o + NC + 1] * f) * g; }
  /* the place of a point of the cloth when it lies still, u across and v downhill, both from 0 to 1 */
  at(u, v, out) { const a = (u - .5) * WIDE, b = v * LONG - UPHILL, [x, z] = this.out(a, b); return (out || new T.Vector3()).set(x, this.floor(a, b, this.h), z); }
  /* the same, wherever it is now */
  now(u, v, out) { const a = Math.min(NX - .001, Math.max(0, u * NX)), b = Math.min(NZ - .001, Math.max(0, v * NZ)), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, o = j * NC + i + (i >= HALF ? 1 : 0), P = this.P, L = c => (P[o * 3 + c] * (1 - f) + P[o * 3 + 3 + c] * f) * (1 - g) + (P[(o + NC) * 3 + c] * (1 - f) + P[(o + NC) * 3 + 3 + c] * f) * g, y = L(1), [x, z] = this.out(L(0), L(2)); return (out || new T.Vector3()).set(x, y, z); }
  /* an olive on the net: the lifted side slopes, so it rolls ahead of it, and ends in the heap in the corner */
  olive(u, v, out) {
    const p = this.now(u, v, out); if (!this.pull) return p; const s = this.sides(), a = (u - .5) * WIDE, b = v * LONG - UPHILL, n = Math.abs(Math.sin(u * 127.1 + v * 311.7) * 43758.5) % 1, m = Math.abs(Math.sin(u * 269.5 + v * 183.3) * 24634.6) % 1, w = Math.abs(Math.sin(u * 91.7 + v * 47.3) * 9631.2) % 1;
    const c = this.c, F1 = this.front(s.m1, b) + FOOT * Math.min(1, s.h1 + s.m1), F2 = this.front(s.m2, b) + FOOT * s.h2, f1 = F1 - (a + WIDE / 2), f2 = F2 - (WIDE / 2 - a), t = ease(-.5, .25, Math.max(f1, f2)); if (t) {
      const one = f1 > f2, f = one ? f1 : f2, k = ease(0, 4.2, f), z = this.cb + (b - this.cb) * (1 - (one ? .72 : .8) * k) + (m - .5) * .5 * k, g = (one ? F1 : F2) + n * n * (.25 + .9 * k), x = one ? g - WIDE / 2 : WIDE / 2 - g, [X, Z] = this.out(x, z); p.x += (X - p.x) * t; p.z += (Z - p.z) * t; p.y += (this.floor(x, z) + .05 + w * (1 - n) * .13 * k - p.y) * t; }
    const e = ease(.76, .96, this.pull); if (!e) return p; const d = Math.sqrt(n) * (.2 + .26 * Math.sqrt(this.full)), y = c.y + .06 + (.06 + .3 * Math.sqrt(this.full)) * (1 - n) * Math.sqrt(w); p.x += (c.x + Math.cos(m * 6.283) * d - p.x) * e; p.z += (c.z + Math.sin(m * 6.283) * d - p.z) * e; p.y += (y - p.y) * e + .26 * Math.sin(3.14159 * e); if (this.tip) { p.x -= this.tx * .26 * this.tip; p.z -= this.tz * .26 * this.tip; p.y += .74 * this.tip; } return p;
  }
  /* height and slope of the cloth at a place in the world, or nothing beside it */
  under(x, z) { const dx = x - this.q.x, dz = z - this.q.z, a = (dx * this.tx + dz * this.tz) / WIDE + .5, b = (-dx * this.tz + dz * this.tx + UPHILL) / LONG; if (a < 0 || a > 1 || b < 0 || b > 1) return null; const o = this.r || (this.r = { y: 0, sx: 0, sz: 0 }), v = this.v, e = .02, y = this.at(a, b, v).y, ya = this.at(a + e, b, v).y - this.at(a - e, b, v).y, yb = this.at(a, b + e, v).y - this.at(a, b - e, v).y, sa = Math.max(-1.2, Math.min(1.2, -ya / (2 * e * WIDE))), sb = Math.max(-1.2, Math.min(1.2, -yb / (2 * e * LONG))); o.y = y; o.sx = sa * this.tx - sb * this.tz; o.sz = sa * this.tz + sb * this.tx; return o; }
  /* the hands that hold it: a point between them, in the world */
  grab(o) { const h = o.userData.hands, v = this.v.copy(h[0]).add(h[1]).multiplyScalar(.5); o.updateMatrixWorld(); o.localToWorld(v); const [a, b] = this.into(v.x, v.z); this.hand = [a, v.y, b]; }
  /* how much of either side has been taken up (m) and how high it is held (h) */
  sides() { const p = this.pull, s = this.S || (this.S = {}); s.m1 = ease(LIFT1, END1, p) * 5.35; s.h1 = ease(0, LIFT1, p) * (1 - .74 * ease(END1, DOWN, p)); s.m2 = ease(LIFT2, END2, p) * (WIDE / 2 - this.ca - .8); s.h2 = ease(AT2, LIFT2, p); return s; }
  /* the ends of a side lag behind the hands */
  front(m, b) { return m - .3 * Math.pow(Math.abs(b - this.cb), 1.1) * Math.min(1, m / 2.5); }
  /* where the one who takes it in is: place, direction, whether the hands hold it and how high, or else walking round */
  body() {
    const p = this.pull, s = this.sides(), o = this.bo || (this.bo = {}), gap = FOOT - REACH - .5; let a, b = this.cb, da = 1, db = 0; o.hold = true;
    if (p < DOWN) { a = -WIDE / 2 + s.m1 + gap; o.high = s.h1; } else if (p < AT2) { const q = (p - DOWN) / (AT2 - DOWN), a0 = -WIDE / 2 + 5.35 + gap, a1 = WIDE / 2 - gap; a = a0 + (a1 - a0) * q; b += 1.9 * Math.sin(3.14159 * q); da = a1 - a0; db = 1.9 * 3.14159 * Math.cos(3.14159 * q); o.hold = false; o.high = 0; } else { a = WIDE / 2 - s.m2 - gap; da = -1; o.high = s.h2 * (1 - .45 * ease(END2, 1, p)); }
    const [x, z] = this.out(a, b); o.x = x; o.z = z; o.look = Math.atan2(da * this.tx - db * this.tz, da * this.tz + db * this.tx); return o;
  }
  get flying() { return Math.min(1, Math.max(0, (this.clock - SWING) / FLY)); }
  /* where a knot wants to be: t = a, height, b and how much it insists */
  want(o) {
    const t = this.t, a = this.A[o], b = this.B[o], D = this.D[o], H = this.hand || [this.ca - this.fa * .35, this.c.y + 1, this.cb - this.fb * .35];
    /* a crumpled bundle: soft waves, so that neighbours stay neighbours */ const ra = Math.sin(a * 1.9 + b * 1.25), rb = Math.sin(b * 2.05 - a * 1.35 + 1), rh = .5 + .5 * Math.sin(a * 1.55 + b * 1.75 + 2);
    if (this.pull > 0) {
      const s = this.sides(), c1 = a + WIDE / 2 - this.front(s.m1, b), c2 = WIDE / 2 - a - this.front(s.m2, b), one = c1 - FOOT < c2 - FOOT + (s.h2 ? 0 : 9), r = one ? c1 : c2, sg = one ? 1 : -1, m = one ? s.m1 : s.m2, high = one ? s.h1 : s.h2;
      /* held at one place, a side is drawn together towards the hands: along it, too */
      const near = ease(5, 0, r) * Math.min(1, m / 3.5), z = this.cb + (b - this.cb) * (1 - (one ? .45 : .5) * near), side = Math.abs(z - this.cb), up = high * (.28 + .72 * Math.exp(-side * side / 2.2)) * Math.min(1, Math.max(0, 1 + this.front(m, b) / .8)); let x = a, y, w = .05;
      if (r < FOOT) {
        const top = 1.12 * up, hand = (one ? a - r : a + r) + sg * (FOOT - REACH) * up; if (r >= 0) { const q = r / FOOT; x = hand + sg * (FOOT + (REACH - FOOT) * up) * q; y = this.floor(x, z) + top * Math.pow(1 - q, 1.5); }
        else { /* what is already taken hangs from the hands in folds */ const l = -r, q = .5 + .5 * Math.cos(l * 3.6); x = hand - sg * (.06 + .1 * Math.sin(l * 2.1 + b * 1.7) + .16 * Math.min(1, l)); y = this.floor(x, z) + .03 + (top * .92 + .1 * rh) * (.12 + .88 * q) * (1 - .35 * Math.min(1, l / 5)); }
        w = .3; const g = Math.max(0, 1 - Math.abs(r - .08) / .5) * Math.exp(-side * side / .16); if (g > .02 && this.hand && high > .3 && (one ? this.pull < DOWN : this.pull > AT2)) { x += (H[0] - x) * g; y += (H[1] - y) * g; w = .3 + .5 * g; t[2] = z + (H[2] - z) * g; } else t[2] = z;
      } else { y = this.floor(x, z); t[2] = z; }
      const n = ease(.74, .97, this.pull); if (n) { const rr = Math.min(1, Math.hypot(ra, rb)), k = this.tip; let px = this.ca + ra * .56, pz = this.cb + rb * .56, py = this.c.y + .03 + .46 * rr * rr * (.5 + .5 * rh); /* tipped over: the side of the hands comes up, the other side becomes a spout */ if (k) { const e = Math.min(1, Math.max(0, (px - this.ca) / 1.12 + .5)); px -= k * (.2 + .22 * e); pz += (this.cb - pz) * .3 * k; py += k * (.3 + .75 * e) - k * .3 * (1 - e) * rr; if (this.hand) { const g = ease(.72, 1, e) * k * .7; px += (H[0] - px) * g; pz += (H[2] - pz) * g * .5; py += (H[1] - py) * g; } } x += (px - x) * n; y += (py - y) * n; t[2] += (pz - t[2]) * n; w += (.35 - w) * n; if (this.soft < 1) w *= .06 + .94 * this.soft * this.soft; }
      t[0] = x; t[1] = y; t[3] = w; return;
    }
    const q = this.flying; if (q <= 0) { t[0] = H[0] + ra * .3; t[1] = H[1] - .12 + (rh - .6) * .42; t[2] = H[2] + rb * .3; t[3] = .6; return; }
    if (q >= 1) { t[0] = a; t[1] = this.h[o]; t[2] = b; t[3] = Math.min(1, .06 + Math.max(0, this.clock - SWING - FLY) * .5); if (this.tug) { const e = Math.max(0, 1 - Math.hypot(a - WIDE / 2, b + UPHILL) / 3.2); t[1] += e * e * .5 * this.tug; } return; }
    /* it flies out all at once, the edges first and highest, with waves running through it */
    const f = 1 - Math.pow(1 - q, 2.1), far = D / this.far, th = Math.atan2(b - this.cb, a - this.ca), arc = Math.sin(3.14159 * Math.pow(q, .75)); this.way(o, D * f); const lie = this.floor(t[0], t[2], this.h), lo = Math.pow(1 - q, 1.6); t[0] += (H[0] - this.ca + ra * .3) * lo; t[2] += (H[2] - this.cb + rb * .3) * lo; t[1] = Math.max(lie, lie + (H[1] - this.c.y) * lo + arc * (.25 + 1.05 * Math.sqrt(far)) + arc * .2 * Math.sin(th * 7 + D * 1.7 - q * 9)); t[3] = .3;
  }
  /* on its way to the middle, with r metres to go */
  way(o, r) { const t = this.t, a = this.A[o], b = this.B[o], D = this.D[o] || 1; if (this.W[o]) { if (r > this.vl) { const k = (r - this.vl) / Math.max(.01, D - this.vl); t[0] = this.VA + (a - this.VA) * k; t[2] = this.VB + (b - this.VB) * k; } else { const k = r / this.vl; t[0] = this.ca + (this.VA - this.ca) * k; t[2] = this.cb + (this.VB - this.cb) * k; } } else { const k = r / D; t[0] = this.ca + (a - this.ca) * k; t[2] = this.cb + (b - this.cb) * k; } }
  /* put every knot straight where it wants to be; flat: simply lying there */
  rest(flat) { const P = this.P, t = this.t; for (let o = 0; o < NN; o++) { if (flat && this.k >= 1 && !this.pull) { t[0] = this.A[o]; t[1] = this.h[o]; t[2] = this.B[o]; } else this.want(o); P[o * 3] = t[0]; P[o * 3 + 1] = t[1]; P[o * 3 + 2] = t[2]; } this.O.set(P); }
  /* one sixtieth of a second of cloth */
  step() {
    const { P, O, R, t } = this, g = -9.8 / 3600; for (let o = 0; o < NN; o++) { const i = o * 3; this.want(o); const w = t[3], air = P[i + 1] - this.floor(P[i], P[i + 2]) > .06 ? .965 : .72; for (let c = 0; c < 3; c++) { const p = P[i + c], v = (p - O[i + c]) * air; O[i + c] = p; P[i + c] = p + v * (1 - w) + (c === 1 ? g * (1 - w) * (this.flying < 1 && !this.pull ? .35 : 1) : 0) + (t[c] - p) * w * (c === 1 && w < .1 ? .2 : 1); } }
    for (let r = 0; r < 4; r++) for (let n = 0; n < ties.length; n += 2) { const a = ties[n] * 3, b = ties[n + 1] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-5, l = R[n / 2]; if (d < l && d > l * .55 && l > .01) continue; const k = (d - l) / d * (d > l ? .5 : .06); P[a] += x * k; P[a + 1] += y * k; P[a + 2] += z * k; P[b] -= x * k; P[b + 1] -= y * k; P[b + 2] -= z * k; }
    for (let o = 0; o < NN; o++) { const i = o * 3, f = this.floor(P[i], P[i + 2]); if (P[i + 1] < f) { P[i + 1] = f; O[i + 1] = f; O[i] += (P[i] - O[i]) * .4; O[i + 2] += (P[i + 2] - O[i + 2]) * .4; } /* the trunk is in the way */ const a = P[i], b = P[i + 2], d = Math.hypot(a, b); if (d < .34 && d > .001 && P[i + 1] < this.h[o] + 3 && (this.pull || this.flying < 1)) { P[i] = a / d * .34; P[i + 2] = b / d * .34; } }
  }
  /* ---- free cloth: nobody but you moves it. pins are the four corners (uphill left, uphill right, downhill left, downhill right), each held somewhere or loose ---- */
  free() { this.loose = true; this.pull = 0; this.tip = 0; this.tug = 0; this.clock = 9; this.pins = [null, null, null, null]; this.from = [0, 0]; this.stir = 0; this.O.set(this.P); this.heap = null; const g = this.gr || (this.gr = { n: 0, c: new Uint16Array(GX * GZ), l: new Uint16Array(GX * GZ) }); g.c.fill(0); g.l.fill(0); this.ob = null; this.old = ""; }
  corner(c, out) { const i = CORNER[c] * 3, P = this.P, [x, z] = this.out(P[i], P[i + 2]); return (out || new T.Vector3()).set(x, P[i + 1], z); }
  hold(c) { const P = this.P, i = CORNER[c] * 3; /* corners that already lie together are taken in one hand */ for (let k = 0; k < 4; k++) { const n = CORNER[k] * 3, x = P[n] - P[i], z = P[n + 2] - P[i + 2]; if (k === c || (!this.pins[k] && Math.hypot(x, z) < 1.1)) this.pins[k] = { a: P[n], y: P[n + 1], b: P[n + 2], ta: P[n], tb: P[n + 2], x: x * .4, z: z * .4, lead: c }; } this.from = [this.A[CORNER[c]], this.B[CORNER[c]]]; this.stir = 0; }
  /* towards a place in the world, at the height of your hip */
  haul(c, x, z) { const p = this.pins[c]; if (!p) return; const [a, b] = this.into(x, z); for (const o of this.pins) if (o && o.lead === c) { o.ta = Math.max(-WIDE / 2 - .4, Math.min(WIDE / 2 + .4, a)) + o.x; o.tb = Math.max(-UPHILL - .6, Math.min(LONG - UPHILL + .6, b)) + o.z; } }
  drop(c) { this.pins = this.pins.map(p => p && p.lead === c ? null : p); }
  /* how high the olives lie at a place, so that cloth folded over them lies on top */
  pile(a, b) { const x = Math.floor((a - GA) / GS), z = Math.floor((b - GB) / GS); return x < 0 || z < 0 || x >= GX || z >= GZ ? 0 : Math.min(.4, this.gr.l[z * GX + x] / FLAT * OH); }
  freeStep() {
    const { P, O, R } = this, g = -9.8 / 3600, up = 1.15 + .2 * this.pins.filter(p => p).length; let most = 0; for (let c = 0; c < 4; c++) { const p = this.pins[c]; if (!p) continue; const i = CORNER[c] * 3, n = INWARD[c] * 3, da = p.ta - p.a, db = p.tb - p.b, l = Math.hypot(da, db), tight = Math.hypot(P[i] - P[n], P[i + 1] - P[n + 1], P[i + 2] - P[n + 2]) / 1.77, v = Math.min(l * .25, 6 / 60 * Math.min(1, Math.max(0, (1.5 - tight) / .3))); if (l > .001) { p.a += da / l * v; p.b += db / l * v; } if (tight > 1.5) { p.a += (P[n] - p.a) * .02; p.b += (P[n + 2] - p.b) * .02; } p.y += (this.floor(p.a, p.b) + up - p.y) * .12; }
    for (let o = 0; o < NN; o++) { const i = o * 3, air = P[i + 1] - this.floor(P[i], P[i + 2]) > .09 ? .975 : .66; for (let c = 0; c < 3; c++) { const p = P[i + c], v = (p - O[i + c]) * air; O[i + c] = p; P[i + c] = p + v + (c === 1 ? g : 0); most = Math.max(most, Math.abs(v)); } }
    const pin = () => { for (let c = 0; c < 4; c++) { const p = this.pins[c]; if (p) { const i = CORNER[c] * 3; P[i] = p.a; P[i + 1] = p.y; P[i + 2] = p.b; } } }, N2 = ties.length; pin();
    /* there and back again, so that a pull goes through the whole cloth at once */
    for (let r = 0; r < 4; r++) { for (let q = 0; q < N2; q += 2) { const n = r & 1 ? N2 - 2 - q : q, a = ties[n] * 3, b = ties[n + 1] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-5, l = R[n / 2]; if (d < l && d > l * .5 && l > .01) continue; const k = (d - l) / d * (d > l ? .5 : .05); P[a] += x * k; P[a + 1] += y * k; P[a + 2] += z * k; P[b] -= x * k; P[b + 1] -= y * k; P[b + 2] -= z * k; } pin(); }
    /* cloth hardly stretches: whatever is farther from a held corner than the cloth is long comes along at once */
    for (let c = 0; c < 4; c++) { if (!this.pins[c]) continue; const i = CORNER[c] * 3, X = P[i], Y = P[i + 1], Z = P[i + 2], far = SPAN[c]; for (let o = 0; o < NN; o++) { const k = o * 3, x = P[k] - X, y = P[k + 1] - Y, z = P[k + 2] - Z, d = x * x + y * y + z * z, l = far[o]; if (d > l * l) { const e = l / Math.sqrt(d); P[k] = X + x * e; P[k + 1] = Y + y * e; P[k + 2] = Z + z * e; } } }
    for (let o = 0; o < NN; o++) { const i = o * 3, e = o % NC, L = o - (e ? 1 : 0), Q = o + (e < NC - 1 ? 1 : 0), U = o >= NC ? o - NC : o, D = o < NN - NC ? o + NC : o, over = (P[Q * 3] - P[L * 3]) * (P[D * 3 + 2] - P[U * 3 + 2]) - (P[Q * 3 + 2] - P[L * 3 + 2]) * (P[D * 3] - P[U * 3]) < 0; const f = this.floor(P[i], P[i + 2]) + (over ? .05 + this.pile(P[i], P[i + 2]) : 0); if (P[i + 1] < f) { P[i + 1] += (f - P[i + 1]) * (over ? .3 : 1); O[i + 1] = P[i + 1]; } const a = P[i], b = P[i + 2], d = a * a + b * b; if (d < .1156 && d > 1e-6 && P[i + 1] < this.h[o] + 3) { const k = .34 / Math.sqrt(d); P[i] = a * k; P[i + 2] = b * k; } }
    pin(); return most;
  }
  /* the olives in the cloth, each one by itself: they lie at a place of the cloth (a, b), go where it goes, roll down where it slopes, and lie on top of each other. put(i, x, y, z, turn) draws number i */
  load(n) { this.ob = { n, a: new Float32Array(n), b: new Float32Array(n), va: new Float32Array(n), vb: new Float32Array(n), x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), r: new Float32Array(n), u: new Float32Array(n), w: new Float32Array(n) }; }
  add(x, y, z) { const o = this.ob, i = o.used = o.used || 0, [a, b] = this.into(x, z); o.used++; o.a[i] = Math.max(-WIDE / 2 + .05, Math.min(WIDE / 2 - .05, a)); o.b[i] = Math.max(-UPHILL + .05, Math.min(LONG - UPHILL - .05, b)); o.x[i] = a; o.y[i] = y; o.z[i] = b; o.r[i] = i * 2.399; this.stir = 0; return i; }
  roll(dt, put) {
    const s = this.ob; if (!s || !s.used || this.stir > .6) return false; const { P, O } = this, g = this.gr, C = g.c, L = g.l, CA = WIDE / NX, CB = LONG / NZ; dt = Math.min(dt, .034); [g.c, g.l] = [L, C]; const now = L; now.fill(0); const was = C, slow = Math.exp(-dt * 2.6), still = Math.exp(-dt * 6), fast = 1 - Math.exp(-dt * 18); let top = 0;
    for (let i = 0; i < s.used; i++) {
      const a = s.a[i], b = s.b[i], fx = Math.min(NX - .001, Math.max(0, (a / WIDE + .5) * NX)), fz = Math.min(NZ - .001, Math.max(0, (b + UPHILL) / LONG * NZ)), I = Math.floor(fx), J = Math.floor(fz), f = fx - I, h = fz - J, k = (J * NC + I + (I >= HALF ? 1 : 0)) * 3, k1 = k + 3, k2 = k + NC * 3, k3 = k2 + 3, f1 = 1 - f, h1 = 1 - h;
      const x = (P[k] * f1 + P[k1] * f) * h1 + (P[k2] * f1 + P[k3] * f) * h, y = (P[k + 1] * f1 + P[k1 + 1] * f) * h1 + (P[k2 + 1] * f1 + P[k3 + 1] * f) * h, z = (P[k + 2] * f1 + P[k1 + 2] * f) * h1 + (P[k2 + 2] * f1 + P[k3 + 2] * f) * h;
      const ax = ((P[k1] - P[k]) * h1 + (P[k3] - P[k2]) * h) / CA, ay = ((P[k1 + 1] - P[k + 1]) * h1 + (P[k3 + 1] - P[k2 + 1]) * h) / CA, az = ((P[k1 + 2] - P[k + 2]) * h1 + (P[k3 + 2] - P[k2 + 2]) * h) / CA, bx = ((P[k2] - P[k]) * f1 + (P[k3] - P[k1]) * f) / CB, by = ((P[k2 + 1] - P[k + 1]) * f1 + (P[k3 + 1] - P[k1 + 1]) * f) / CB, bz = ((P[k2 + 2] - P[k + 2]) * f1 + (P[k3 + 2] - P[k1 + 2]) * f) / CB;
      /* the cloth is pulled away under it: it slides, and so stays behind */
      let va = s.va[i], vb = s.vb[i]; { const u = ((P[k] - O[k]) * 60 - s.u[i]) * .3, w = ((P[k + 2] - O[k + 2]) * 60 - s.w[i]) * .3; s.u[i] += u; s.w[i] += w; va -= (u * ax + w * az) * .85; vb -= (u * bx + w * bz) * .85; } if (ax * bz - az * bx < .02) { /* this piece hangs over: whatever is in it falls out towards the middle */ const da = a - this.from[0], db = b - this.from[1], l = Math.hypot(da, db) || 1; va += (da / l * 3.4 - va) * fast; vb += (db / l * 3.4 - vb) * fast; }
      else { /* on nearly level cloth an olive stays where it is */ const slope = Math.hypot(ay, by), rub = this.stir < .15 ? .07 : .14, w = slope > rub * 1.4 ? 9 * (1 - rub / slope) * dt : 0, c = w ? slow : still; va = (va - w * ay) * c; vb = (vb - w * by) * c; }
      /* too many in one place: the upper ones roll down the heap */
      const X = Math.floor((x - GA) / GS), Z = Math.floor((z - GB) / GS); let up = 0; if (X > 0 && Z > 0 && X < GX - 1 && Z < GZ - 1) { const q = Z * GX + X, n = now[q]++; up = Math.floor(n / FLAT); if (up) { const e = was[q], px = was[q - 1] - was[q + 1], pz = was[q - GX] - was[q + GX], j = ((i * 7919) % 17 - 8) * .5; if (e > FLAT * 1.5 && Math.abs(px) + Math.abs(pz) > FLAT * 1.2 || up > 9) { const w = .5 * dt; va += ((px + j) * ax + (pz - j) * az) * w; vb += ((px + j) * bx + (pz - j) * bz) * w; } } }
      const v = Math.hypot(va, vb); if (v > 5) { va *= 5 / v; vb *= 5 / v; } if (v > top) top = v; let na = a + va * dt, nb = b + vb * dt; if (nb < .05 && na * a <= 0) { na = a; va = 0; } /* the slit */ if (na < -WIDE / 2 + .04 || na > WIDE / 2 - .04) { na = a; va = 0; } if (nb < -UPHILL + .04 || nb > LONG - UPHILL - .04) { nb = b; vb = 0; }
      s.a[i] = na; s.b[i] = nb; s.va[i] = va; s.vb[i] = vb; s.r[i] += v * dt * 2; const Y = y + .035 + up * OH; s.x[i] = x; s.z[i] = z; s.y[i] = Y > s.y[i] ? s.y[i] + (Y - s.y[i]) * Math.min(1, fast * 2) : Math.max(Y, s.y[i] - 5 * dt); put(i, this.q.x + x * this.tx - z * this.tz, s.y[i], this.q.z + x * this.tz + z * this.tx, s.r[i]);
    }
    this.calmOlives = top < .12; return true;
  }
  /* where most of them are (a, b), how wide that heap is, and which part of all olives lies in it */
  gauge() { const s = this.ob; if (!s || !s.used) return null; const n = s.used, r = .8 + .95 * Math.cbrt(n / 4200); /* the fullest place, seen coarsely */ const m = new Map(); let best = 0, a = 0, b = 0; for (let i = 0; i < n; i += 2) { const k = Math.round(s.x[i] / .7) + "," + Math.round(s.z[i] / .7), q = (m.get(k) || 0) + 1; m.set(k, q); if (q > best) { best = q; a = Math.round(s.x[i] / .7) * .7; b = Math.round(s.z[i] / .7) * .7; } } /* from there, from the last heap and from the middle of everything: the best of the three counts */ let ma = 0, mb = 0; for (let i = 0; i < n; i++) { ma += s.x[i] / n; mb += s.z[i] / n; } const old = this.heap; let top = { share: -1 }; for (const [p, q] of [[a, b], [ma, mb], old ? [old.a, old.b] : [a, b]]) { let a = p, b = q, k = 0; for (let t = 0; t < 4; t++) { let x = 0, z = 0; k = 0; for (let i = 0; i < n; i++) if ((s.x[i] - a) * (s.x[i] - a) + (s.z[i] - b) * (s.z[i] - b) < r * r) { x += s.x[i]; z += s.z[i]; k++; } if (k) { a = x / k; b = z / k; } } if (k / n > top.share) top = { a, b, r, share: k / n }; } return this.heap = top; }
  /* picked up with the heap in the middle: from here on it is the old bundle, at another place */
  bundle() { const h = this.heap; this.loose = false; this.pins = [null, null, null, null]; let b = h.b; if (Math.abs(b) < .75 && Math.abs(h.a) < 1.8) b = b < 0 ? -.95 : .95; /* not in the trunk */ this.ca = h.a; this.cb = b; const [x, z] = this.out(h.a, b); this.c.set(x, this.floor(h.a, b), z); this.pull = 1; this.tip = 0; this.soft = 0; this.idle = 0; this.hand = null; this.old = ""; }
  /* dt seconds later. near: somebody can see it well */
  update(dt = 0, near = true) {
    if (this.loose) { if (this.pins.some(p => p) || !this.calmOlives) this.stir = Math.min(this.stir, .3); if (this.stir > .6) return; this.left = Math.min(.05, this.left + dt); let most = 0, n = 0; while (this.left >= 1 / 60 && n++ < 3) { most = Math.max(most, this.freeStep()); this.left -= 1 / 60; } if (n) this.stir = most < .0035 ? this.stir + dt : 0; return this.show(); }
    if (this.soft !== undefined && this.soft < 1) this.soft = Math.min(1, this.soft + dt / 1.1);
    if (this.pull > 0 || this.k >= 1) { if (this.clock < SWING + FLY) this.clock = this.pull ? 9 : Math.max(this.clock, SWING + FLY); } this.clock += dt;
    const still = !this.pull && this.clock > SWING + FLY + 1.6 && !this.tug, key = this.i + "," + (still ? "still" : this.pull === 1 && !this.tip && this.idle > 1.5 ? "heap" : this.pull.toFixed(4) + "," + this.tip.toFixed(3) + "," + this.clock.toFixed(3)); this.idle = this.pull === 1 ? (this.idle || 0) + dt : 0; if (key === this.old) return; this.old = key;
    if (still || !near) this.rest(1); else { if (this.fresh) this.rest(0); this.left = Math.min(.09, this.left + dt); let n = 0; while (this.left >= 1 / 60 && n++ < 5) { this.step(); this.left -= 1 / 60; } } this.fresh = false; this.mesh.castShadow = !still && near; this.show();
  }
  show() {
    const g = this.mesh.geometry, p = g.attributes.position.array, P = this.P; for (let o = 0; o < NN; o++) { const i = o * 3, a = P[i], b = P[i + 2]; p[i] = this.q.x + a * this.tx - b * this.tz; p[i + 1] = P[i + 1]; p[i + 2] = this.q.z + a * this.tz + b * this.tx; } g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
}
/* tools for beating, one unit long, so that they can reach any branch */
export const longpole = () => mesh(new Pile().cyl(.016, .03, 1, 8, "#c49a5e", 0, .5, 0).cyl(.034, .034, .12, 8, "#8a5f35", 0, .1, 0), .008, false);
/* the shaker: a long light tube with a small motor at the bottom and a rubber hook on top. reach(l) makes it l long */
export function shaker(thin = 1) {
  const g = new T.Group(), tube = mesh(new Pile().cyl(.026 * thin, .03 * thin, 1, 8, "#b9c0c2", 0, .5, 0).cyl(.034 * thin, .034 * thin, .02, 8, "#e2762c", 0, .55, 0), .009, false), low = mesh(new Pile().box(.2, .3, .24, "#e2762c", 0, -.08, 0).box(.14, .12, .2, "#33343a", 0, -.28, 0).cyl(.07, .07, .1, 8, "#33343a", 0, .1, 0).cyl(.045, .045, .3, 8, "#26262a", 0, .42, 0).box(.05, .05, .22, "#26262a", 0, .3, .12), .012, false), p = new Pile(), n = 11, r = .15; p.cyl(.036, .036, .16, 8, "#8d9698", 0, -.06, 0); for (let i = 0; i < n; i++) { const a = -1.5 + i / (n - 1) * 4.1, b = a + 4.1 / (n - 1) * .55; p.cyl(.036, .036, .085, 7, "#2c2a2a", r - Math.cos(b) * r * 1, .06 + r * .9 + Math.sin(b) * r, 0, 0, -b); } const top = mesh(p, .012, false); g.add(tube, low, top);
  g.userData = { reach: l => { tube.scale.y = l; top.position.y = l; } }; g.userData.reach(3); return g;
}

/* ---- animals and wheels: each has parts that turn or swing, and a load that rises ---- */
const wheel = (r, w, hub) => tyre(r, w, hub);
/* what sits on the skin of a car: bumpers, grille, lamps with a ring, number plates, mirrors, handles.
   z, b: front and back; w: half the width; lamp: [x, y, r] or [x, y, w, h] when square; grille: [w, h, y]; bump: [y, w, thick] or null; back: [x, y, w, h]; doors: [[z, y]] handles; mir: [z, y, x] */
function trim(g, o) {
  const c = new Pile(), d = new Pile(), l = new Pile(), t = new Pile(), H = Math.PI / 2; const [lx, ly, a, b] = o.lamp; g.lights = { x: lx, y: ly, z: o.z, bx: o.back[0], by: o.back[1], b: o.b };
  for (const s of [-1, 1]) { if (b) { l.box(a, b, .05, "#fff", s * lx, ly, o.z + .005); c.box(a + .05, b + .05, .04, "#fff", s * lx, ly, o.z - .008); } else { l.cyl(a, a * .96, .05, 18, "#fff", s * lx, ly, o.z + .012, H); c.cyl(a * 1.2, a * 1.25, .05, 18, "#fff", s * lx, ly, o.z, H); }
    const [x, y, w, h] = o.back; t.box(w, h, .05, "#fff", s * x, y, o.b - .005); d.box(w + .03, h + .03, .03, "#202225", s * x, y, o.b); d.box(.10, .05, .05, "#c98a2b", s * lx, ly - (b ? b : a) - .07, o.z);
    for (const [z, y2] of o.doors || []) c.box(.03, .03, .13, "#fff", s * (o.w + .006), y2, z);
    if (o.mir) { const [z, y2, x2] = o.mir; d.box(.10, .025, .03, "#202225", s * (x2 + .03), y2 - .02, z).add(new T.SphereGeometry(.075, 10, 8).scale(.75, .9, .55), "#26282b", s * (x2 + .11), y2 + .03, z); } }
  if (o.grille) { const [w, h, y] = o.grille; d.box(w, h, .03, "#121315", 0, y, o.z + .004); const n = Math.round(h / .045); for (let i = 0; i <= n; i++) c.box(w, .010, .02, "#fff", 0, y - h / 2 + h * i / n, o.z + .02); }
  if (o.bump) { const [y, w, k, col] = o.bump; for (const [z, s] of [[o.z + .05, 1], [o.b - .05, -1]]) { const q = col ? d : c; q.add(new T.CapsuleGeometry(k * .5, w * 2 - k, 4, 10).rotateZ(H), col || "#fff", 0, y, z); for (const e of [-1, 1]) d.box(.06, k * .5, .10, "#2b2d30", e * w * .6, y, z - s * .06); } }
  const py = o.plate || (o.bump ? o.bump[0] + .12 : o.lamp[1] - .2); for (const [z, s] of [[o.z + (o.bump ? .09 : .01), 1], [o.b - (o.bump ? .09 : .01), -1]]) d.box(.40, .095, .012, "#e9e9e4", 0, py - (o.bump ? .12 : 0), z + s * .004).box(.035, .095, .014, "#2a4fa0", -.18, py - (o.bump ? .12 : 0), z + s * .005);
  if (o.exhaust) d.cyl(.028, .028, .22, 8, "#6a6762", o.exhaust, o.low || .24, o.b - .02, H);
  g.add(mesh(d, 0, true, paint), new T.Mesh(c.geo(), chrome), new T.Mesh(l.geo(), lamp), new T.Mesh(t.geo(), tail)); return g;
}
/* an open crate of boards, w wide, h high, d deep: a floor, two boards on each side with a finger of air between them, posts in the corners. Never fill it with a block that ends level with the rim: two faces in one plane fight over every pixel */
export function boards(w, h, d, col = "#b98f55", x = 0, y = 0, z = 0, p = new Pile()) {
  const at = p.p.length / 3, t = .011, dark = "#" + new T.Color(col).multiplyScalar(.62).getHexString(), gap = Math.min(.03, h * .08), b = (h - gap - .02) / 2; p.box(w - t * 4, .02, d - t * 4, dark, x, y + .02, z);
  for (const lo of [.02, .02 + b + gap]) for (const s of [-1, 1]) { const m = y + lo + b / 2; p.box(w, b, t, col, x, m, z + s * (d - t) / 2).box(w - t * 4, b - .002, t, dark, x, m - .001, z + s * (d - t * 3) / 2).box(t, b, d - t * 2, col, x + s * (w - t) / 2, m, z).box(t, b - .002, d - t * 4, dark, x + s * (w - t * 3) / 2, m - .001, z); }
  for (const i of [-1, 1]) for (const k of [-1, 1]) p.box(.04, h - .012, .04, dark, x + i * (w / 2 - t * 2 - .02), y + (h - .012) / 2, z + k * (d / 2 - t * 2 - .02)); if (!p.l) { p.l = []; p.n = []; } p.even(); for (let i = at * 3 + 2; i < p.l.length - 432; i += 3) p.l[i] = -.3; return p;
}
/* the same as a thing of its own, always of wood */
export function chest(w, h, d, col) { const m = mesh(boards(w, h, d, col), 0, true, toon); m.customDepthMaterial = undefined; return m; }
const heap = (w, d, h) => { const g = new T.Group(); g.add(bed(w * .97, d * .97, h * .75), mesh(new Pile().box(w, .05, d, "#1d1920", 0, -.03, 0), 0, false)); return g; };
export function tractor() {
  const g = new T.Group(), r = "#c9382b", p = new Pile(); g.add(shell({ top: [[-.10, 1.50], [0, 1.54], [1.2, 1.48], [1.62, 1.40]], belt: [[-.10, 1.40], [1.62, 1.30]], half: [[-.10, .36], [1.62, .33]], roof: .30, sill: .98, col: r, round: .10, nose: .92, dip: .02, bulge: .01 }, paint));
  p.box(.44, .42, 2.0, "#2b2d30", 0, .80, .70).box(.5, .34, .6, "#3a3c40", 0, .88, .55).cyl(.09, .09, .5, 10, "#4a4c50", .30, .92, .5, Math.PI / 2).box(.52, .42, .03, "#17181a", 0, 1.18, 1.625).box(.8, .10, .5, "#2b2d30", 0, .62, 1.15).box(.62, .5, .9, "#2b2d30", 0, .86, -.5).box(1.0, .06, .5, "#33343a", 0, .66, .02).box(.5, .11, .46, "#1c1d1f", 0, 1.22, -.62).box(.5, .42, .09, "#1c1d1f", 0, 1.46, -.86, 0, -.18).box(.40, .30, .06, "#2b2d30", 0, 1.5, -.06); for (let i = 0; i < 7; i++) p.box(.46, .012, .02, "#8d9698", 0, 1.02 + i * .055, 1.645);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = -.15 + i / 8 * 2.7; p.box(.40, .035, .35, r, s * .70, .78 + Math.sin(a) * .90, -.5 + Math.cos(a) * .90, 0, Math.PI / 2 - a); } p.box(.03, .5, .7, r, s * .50, 1.2, -.45); }
  p.cyl(.05, .05, .9, 6, "#4a4a4a", .28, 1.9, .95).add(new T.TorusGeometry(.19, .016, 8, 28), "#1c1d1f", 0, 1.72, -.16, .9).box(.36, .02, .03, "#1c1d1f", 0, 1.72, -.16, 0, -.67).cyl(.02, .02, .34, 6, "#4a4a4a", 0, 1.60, -.06, -.7).box(.1, .1, .8, "#5a5a5a", 0, .7, -1.3); g.add(mesh(p, .05));
  const hl = new Pile().cyl(.085, .08, .06, 16, "#fff", -.42, 1.24, 1.52, Math.PI / 2).cyl(.085, .08, .06, 16, "#fff", .42, 1.24, 1.52, Math.PI / 2); g.add(new T.Mesh(hl.geo(), lamp));
  const tl = new Pile().box(.16, .12, .06, "#fff", -.62, 1.15, -4.26).box(.16, .12, .06, "#fff", .62, 1.15, -4.26); g.add(new T.Mesh(tl.geo(), tail));
  const wh = [], st = []; const W = (rr, w, x, z, front) => { const piv = new T.Group(); piv.position.set(x, rr, z); const o = wheel(rr, w, "#e3b93c"); piv.add(o); g.add(piv); wh.push([o, rr]); if (front) st.push(piv); }; W(.78, .36, -.72, -.5); W(.78, .36, .72, -.5); W(.44, .24, -.52, 1.15, 1); W(.44, .24, .52, 1.15, 1);
  const t = new T.Group(); t.position.set(0, 0, -3); t.add(mesh(new Pile().box(1.7, .12, 2.5, "#8a6a42", 0, .86, 0).box(.1, .62, 2.5, "#3f6d9a", -.84, 1.2, 0).box(.1, .62, 2.5, "#3f6d9a", .84, 1.2, 0).box(1.7, .62, .1, "#3f6d9a", 0, 1.2, 1.22).box(1.7, .62, .1, "#3f6d9a", 0, 1.2, -1.22), .05)); const h = heap(1.5, 2.2, .3); h.position.y = .95; t.add(h); g.add(t); W(.46, .24, -.86, -3.1); W(.46, .24, .86, -3.1);
  /* 80 exact individual olive oil bottles in 8 wooden crates inside the tractor trailer */
  const bRack = gridRack(2, 4, 5, 2, .68, .54, .93, -3, .74); g.add(bRack.g);
  g.userData = { wheels: wh, steer: st, heap: h, bottles: bRack, lift: [.92, 1.38], seat: [0, .72, -.5] }; g.lights = { x: .42, y: 1.24, z: 1.55, bx: .62, by: 1.15, b: -4.29 }; return g;
}
/* one bottle of olive oil, turned on a lathe: dark glass that shines, a paper label with two gold lines, a gold cap */
const GLASS = new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .02 }), BOT = (() => {
  const G = "#3d5a1c", G2 = "#577a2b", L = "#f1e6cb", O = "#c79a3a", R = [[0, 0, G], [.074, 0, G], [.084, .014, G], [.085, .10, G], [.0868, .10, O], [.0868, .112, O], [.0868, .112, L], [.0868, .27, L], [.0868, .27, O], [.0868, .282, O], [.085, .282, G2], [.085, .345, G2], [.076, .386, G2], [.05, .425, G], [.034, .455, G], [.030, .53, G], [.034, .53, O], [.036, .545, O], [.036, .60, O], [.031, .61, O], [0, .612, O]], N = 12, P = [], Q = [], K = [], I = [], c = new T.Color();
  R.forEach(([r, y, h], i) => { const near = (d) => { let k = i + d; while (R[k] && Math.hypot(R[k][0] - r, R[k][1] - y) < 1e-6) k += d; return R[k] && R[k][2] === h ? R[k] : null; }, u = near(-1) || R[i], v = near(1) || R[i], dr = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dr, dy) || 1; c.set(h); for (let k = 0; k <= N; k++) { const a = k / N * 6.28319; P.push(Math.sin(a) * r, y, Math.cos(a) * r); Q.push(Math.sin(a) * dy / l, -dr / l, Math.cos(a) * dy / l); K.push(c.r, c.g, c.b); } if (i) for (let k = 0; k < N; k++) { const p = (i - 1) * (N + 1) + k, q = p + N + 1; I.push(p, p + 1, q, q, p + 1, q + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Q, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3)); g.setIndex(I); return g; })();
export function bottleRack(slots, boxCoords, bw = .56, bd = .44) {
  const g = new T.Group(), im = new T.InstancedMesh(BOT, GLASS, slots.length), O = new T.Object3D();
  slots.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(0, (i * 1.7) % 6.28, 0); O.scale.setScalar(q[3] || .82); O.updateMatrix(); im.setMatrixAt(i, O.matrix); });
  im.count = 0; im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im);
  const crates = boxCoords.map(([x, y, z, start]) => { const m = chest(bw, .24, bd, "#c49a5e"); m.position.set(x, y, z); m.visible = false; m.userData.start = start; g.add(m); return m; });
  return { g, im, crates, max: slots.length, set(count, cap) { const exact = Math.max(0, Math.round(count || 0)), n = cap > slots.length ? (exact > 0 ? Math.max(1, Math.min(slots.length, Math.round(exact / cap * slots.length))) : 0) : Math.min(slots.length, exact); im.count = n; im.visible = n > 0; for (const c of crates) c.visible = n > c.userData.start; } };
}
function gridRack(cx, cz, bx, bz, cw, cd, y, zMid, bScale = .78) {
  const slots = [], boxes = []; const perBox = bx * bz;
  for (let iz = 0; iz < cz; iz++) for (let ix = 0; ix < cx; ix++) {
    const x0 = (ix - (cx - 1) / 2) * (cw + .05), z0 = zMid + ((cz - 1) / 2 - iz) * (cd + .05);
    boxes.push([x0, y, z0, slots.length]);
    for (let kz = 0; kz < bz; kz++) for (let kx = 0; kx < bx; kx++) {
      const lx = bx > 1 ? (kx / (bx - 1) - .5) * (cw - .15) : 0, lz = bz > 1 ? (kz / (bz - 1) - .5) * (cd - .15) : 0;
      slots.push([x0 + lx, y + .05, z0 + lz, bScale]);
    }
  }
  const r = bottleRack(slots, boxes, cw, cd), L = cd + .05, front = Math.ceil(cz / 2), O = new T.Object3D();
  /* olives and bottles on the same bed: the crates at the back go on top of the ones in front, and the olives get the room behind them [how much of the length, how far back] */
  r.pack = on => { if (cz < 2) return null; if (!!on !== !!r.packed) { r.packed = !!on; const at = i => { const iz = Math.floor(i / cx), up = on && iz >= front; return [up ? .5 : 0, up ? front * L : 0]; }; slots.forEach((q, i) => { const [y, z] = at(Math.floor(i / perBox)); O.position.set(q[0], q[1] + y, q[2] + z); O.rotation.set(0, (i * 1.7) % 6.28, 0); O.scale.setScalar(q[3]); O.updateMatrix(); r.im.setMatrixAt(i, O.matrix); }); r.im.instanceMatrix.needsUpdate = true; r.im.boundingSphere = null; r.crates.forEach((c, i) => { const [y, z] = at(i); c.position.y = boxes[i][1] + y; c.position.z = boxes[i][2] + z; }); } return on ? [(cz - front) / cz * .94, front * L / 2 + .03] : null; };
  return r;
}
/* a crate of twelve bottles to carry. set(n): how many are in it */
export function twelve() { const r = gridRack(1, 1, 4, 3, .66, .5, 0, 0, .78); r.g.userData.set = n => r.set(n, 12); r.set(12, 12); return r.g; }
const crate = (n) => { const g = new T.Group(); for (let i = 0; i < n; i++) { const p = boards(.52, .3, .4, "#c49a5e"); for (let k = 0; k < 6; k++) p.cyl(.06, .06, .34, 6, "#55702f", -.16 + (k % 3) * .16, .36, k < 3 ? -.09 : .09).cyl(.025, .03, .16, 5, "#e2c35a", -.16 + (k % 3) * .16, .6, k < 3 ? -.09 : .09); const m = mesh(p, .02); g.add(m); } return g; };
export function ape(v = 0) {
  const g = new T.Group(), c = ["#5f9fb5", "#7fae7a", "#e0a63f"][v % 3], p = new Pile(); p.box(1.4, .1, 1.7, "#d8d2c2", 0, .72, -.45).box(.08, .34, 1.7, c, -.68, .92, -.45).box(.08, .34, 1.7, c, .68, .92, -.45).box(1.4, .34, .08, c, 0, .92, -1.28); g.add(mesh(p, .045));
  g.add(shell({ top: [[.40, 1.72], [.46, 1.80], [.62, 1.84], [.98, 1.80], [1.08, 1.74], [1.30, 1.20], [1.40, .92]], belt: [[.40, 1.24], [1.24, 1.20], [1.40, .90]], half: [[.40, .60], [.9, .60], [1.2, .53], [1.40, .40]], roof: .47, sill: .42, col: c, glass: [[.52, 1.10]], screen: [[1.10, 1.27]], gap: [.48, 1.16], round: .16, nose: .8, dip: .06 }, paint));
  g.add(mesh(new Pile().box(.9, .16, 2.4, "#26272a", 0, .56, -.1).box(.24, .20, .5, c, 0, .62, 1.12).box(.8, .3, .03, "#0d1113", 0, 1.5, .385), 0, true, paint)); trim(g, { z: 1.39, b: -1.32, w: .61, lamp: [.30, .82, .085], bump: null, back: [.55, .78, .12, .10], doors: [[.60, 1.06]], mir: [1.12, 1.34, .57], plate: .60 });
  const wh = [], st = []; for (const q of [[0, 1.05, 1], [-.6, -.75, 0], [.6, -.75, 0]]) { const piv = new T.Group(); piv.position.set(q[0], .3, q[1]); const o = wheel(.3, .2, "#d8d2c2"); piv.add(o); g.add(piv); wh.push([o, .3]); if (q[2]) st.push(piv); }
  /* 30 exact olive oil bottles on the Ape flatbed */
  const bRack = gridRack(2, 3, 3, 2, .56, .46, .78, -.46, .78); g.add(bRack.g);
  const h = heap(1.2, 1.5, .2); h.position.set(0, .78, -.45); g.add(h); g.userData = { wheels: wh, steer: st, bottles: bRack, heap: h, hz: -.45, lift: [.72, .98] }; return g;
}
export function van() {
  const g = new T.Group(), c = "#dcd6c6", p = new Pile();
  g.add(shell({ top: [[-1.74, 1.78], [-1.66, 1.86], [-1.4, 1.90], [.6, 1.90], [.82, 1.85], [1.28, 1.24], [1.62, 1.12], [1.78, .98]], belt: [[-1.74, 1.22], [1.2, 1.20], [1.78, .97]], half: [[-1.74, .73], [-1, .755], [.6, .76], [1.4, .74], [1.78, .67]], roof: .67, sill: .38, col: c, low: "#6d8259", lowY: .86, arch: [[1.15, .44, .36], [-1.05, .44, .36]], glass: [[.22, .98]], screen: [[.86, 1.25]], gap: [.12, 1.04, 1.32, -.95], hood: 1, round: .15 }, paint));
  p.box(1.1, .5, 3, "#17181a", 0, .68, 0).ball(.26, "#5d6b2f", .755, 1.42, -.4, .05, 1.1, .9, 1).ball(.26, "#5d6b2f", -.755, 1.42, -.4, .05, 1.1, .9, 1).box(.02, 1.2, .02, "#15171a", 0, 1.2, -1.752).box(.42, .34, .02, "#0d1113", .32, 1.5, -1.75).box(.42, .34, .02, "#0d1113", -.32, 1.5, -1.75).box(.05, .12, .04, "#202225", .1, 1.05, -1.76); g.add(mesh(p, .05));
  trim(g, { z: 1.78, b: -1.74, w: .765, lamp: [.46, .78, .105], grille: [.5, .16, .78], bump: [.52, .70, .10, "#2b2d30"], back: [.60, .92, .12, .24], doors: [[.32, 1.08], [-.05, 1.08]], mir: [1.02, 1.30, .74], exhaust: -.45, low: .34 });
  const wh = [], st = []; for (const q of [[-.7, 1.15, 1], [.7, 1.15, 1], [-.7, -1.05, 0], [.7, -1.05, 0]]) { const piv = new T.Group(); piv.position.set(q[0], .36, q[1]); const o = wheel(.36, .24, "#c9c9c9"); piv.add(o); g.add(piv); wh.push([o, .36]); if (q[2]) st.push(piv); }
  /* 48 gleaming bottles in 6 crates on the van roof rack (tracks up to 120 capacity smoothly) */
  const bRack = gridRack(2, 3, 4, 2, .58, .54, 1.9, -.15, .74); g.add(bRack.g);
  /* olives in crates on the back roof */ const h = heap(1.2, 1, .16), rack = mesh(new Pile().box(1.3, .22, 1.1, "#b98f55", 0, 1.99, -1.12), .03); h.position.set(0, 1.95, -1.12); g.add(h, rack); g.userData = { wheels: wh, steer: st, bottles: bRack, heap: h, hz: -1.12, lift: [1.9, 2.1] }; return g;
}
export function pickup(v = 0) {
  const g = new T.Group(), c = ["#6f94a0", "#4f73a0", "#a8553f"][v % 3], k = "#e9e2d2", p = new Pile(); p.box(1.5, .1, 2.1, "#8a6a42", 0, .74, -1.2).box(.08, .46, 2.1, c, -.72, .98, -1.2).box(.08, .46, 2.1, c, .72, .98, -1.2).box(1.5, .46, .08, c, 0, .98, -2.22).box(1.5, .46, .08, c, 0, .98, -.18).box(.9, .16, 4.1, "#26272a", 0, .52, -.05).box(1.04, .4, 1.5, "#17181a", 0, .74, 1.1); for (const s of [-1, 1]) { p.box(.13, .10, 1.0, c, s * .75, .92, -1.25); for (const q of [-.9, -1.55, -2.2]) p.box(.03, .44, .05, c, s * .775, .98, q); } p.box(1.52, .05, .1, c, 0, 1.22, -2.22).box(1.52, .05, .1, c, 0, 1.22, -.18); g.add(mesh(p, .045));
  g.add(shell({ top: [[-.14, 1.74], [-.06, 1.82], [.12, 1.86], [.62, 1.85], [.78, 1.80], [1.12, 1.24], [1.9, 1.16], [2.12, 1.04]], belt: [[-.14, 1.22], [1.1, 1.18], [2.12, 1.02]], half: [[-.14, .74], [.6, .76], [1.4, .755], [2.12, .69]], roof: .60, sill: .46, col: c, col2: k, arch: [[1.35, .46, .38]], glass: [[.02, .86]], screen: [[.80, 1.09]], gap: [.92, 1.16], hood: 1, round: .15, nose: .93 }, paint));
  g.add(mesh(new Pile().box(1.1, .40, .05, "#0d1113", 0, 1.50, -.145), 0, false, paint)); trim(g, { z: 2.12, b: -2.27, w: .76, lamp: [.52, .84, .115], grille: [.66, .22, .84], bump: [.60, .74, .11], back: [.62, .88, .10, .20], doors: [[.12, 1.08]], mir: [.92, 1.28, .74], exhaust: -.5, low: .42 });
  const wh = [], st = []; for (const q of [[-.68, 1.35, 1], [.68, 1.35, 1], [-.68, -1.25, 0], [.68, -1.25, 0]]) { const piv = new T.Group(); piv.position.set(q[0], .38, q[1]); const o = wheel(.38, .24, "#d8d2c2"); piv.add(o); g.add(piv); wh.push([o, .38]); if (q[2]) st.push(piv); }
  /* 50+ exact olive oil bottles in 6 wooden crates (3×3 each) filling Grandfather's pickup bed 1-to-1 */
  const bRack = gridRack(2, 3, 3, 3, .62, .58, .80, -1.2, .72); g.add(bRack.g);
  const h = heap(1.3, 1.85, .22); h.position.set(0, .8, -1.2); g.add(h); g.userData = { wheels: wh, steer: st, bottles: bRack, heap: h, hz: -1.2, lift: [.74, 1.02] }; return g;
}
/* wheels for the bigger cars: [x, z, turns with the steering], radius, width */
const axle = (g, l, r, w, hub) => { const wh = [], st = []; for (const q of l) { const piv = new T.Group(); piv.position.set(q[0], r, q[1]); const o = wheel(r, w, hub); piv.add(o); g.add(piv); wh.push([o, r]); if (q[2]) st.push(piv); } return { wheels: wh, steer: st }; };
const lights = (g, p, mat) => { const q = new Pile(); for (const [w, h, x, y, z] of p) q.box(w, h, .06, "#fff", x, y, z).box(w, h, .06, "#fff", -x, y, z); g.add(new T.Mesh(q.geo(), mat)); };
/* the big lorry: a cab, a long bed with wooden sides */
export function truck(v = 0) {
  const g = new T.Group(), c = ["#2f6f8f", "#b2452f", "#4f7a4a"][v % 3], k = "#efe9da", p = new Pile();
  p.box(2, .3, 6.4, "#33343a", 0, .72, -.2).box(1.5, .5, 1.6, "#17181a", 0, 1.1, 2.3).cyl(.07, .07, 1.7, 7, "#8d9698", -.9, 2.3, 1.2)
   .box(2.1, .14, 4.4, "#8a6a42", 0, 1.08, -1.2).box(.08, .75, 4.4, "#a5753f", -1.02, 1.5, -1.2).box(.08, .75, 4.4, "#a5753f", 1.02, 1.5, -1.2).box(2.1, .75, .08, "#a5753f", 0, 1.5, .98).box(2.1, .75, .08, "#a5753f", 0, 1.5, -3.38); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.box(.1, .85, .12, c, s * 1.07, 1.5, .8 - i * 1.32); g.add(mesh(p, .05));
  g.add(shell({ top: [[1.38, 2.62], [1.46, 2.74], [1.7, 2.80], [2.7, 2.79], [2.9, 2.72], [3.08, 1.86], [3.18, 1.70]], belt: [[1.38, 1.84], [3.05, 1.80], [3.18, 1.66]], half: [[1.38, 1.03], [2.6, 1.04], [3.18, .97]], roof: .93, sill: .80, col: c, col2: k, arch: [[2.2, .62, .5]], glass: [[1.75, 2.80]], screen: [[2.93, 3.06]], gap: [1.62, 2.92], round: .12, nose: .95, dip: .05, bulge: .02 }, paint));
  trim(g, { z: 3.17, b: -3.42, w: 1.04, lamp: [.74, 1.16, .13], grille: [1.0, .42, 1.28], bump: [.82, 1.02, .20, "#2f3134"], back: [.85, .85, .22, .20], doors: [[1.78, 1.62]], mir: [2.98, 2.1, 1.04] });
  const b = gridRack(2, 5, 6, 4, .92, .78, 1.16, -1.2, .74); g.add(b.g); const h = heap(1.9, 4, .34); h.position.set(0, 1.1, -1.2); g.add(h);
  g.userData = { ...axle(g, [[-.9, 2.2, 1], [.9, 2.2, 1], [-.9, -1.4, 0], [.9, -1.4, 0], [-.9, -2.5, 0], [.9, -2.5, 0]], .5, .32, k), bottles: b, heap: h, hz: -1.2, lift: [1.1, 1.62] }; return g;
}
/* thirty years old, one door from another car, rust where it likes, a crate on the roof */
export function banger(v = 0) {
  const g = new T.Group(), c = ["#b7a66a", "#8fa08a", "#a88f86"][v % 3], r = "#8a4a2c", p = new Pile();
  g.add(shell({ top: [[-1.5, .84], [-1.42, .92], [-1.15, .96], [-.98, 1.32], [-.8, 1.42], [-.2, 1.45], [.22, 1.40], [.62, .97], [1.25, .90], [1.5, .74]], belt: [[-1.5, .84], [.7, .88], [1.5, .72]], half: [[-1.5, .63], [-.9, .69], [0, .70], [.9, .68], [1.5, .60]], roof: .55, sill: .28, col: c, col2: c, arch: [[.95, .365, .3], [-.95, .365, .3]], glass: [[-.98, -.26], [-.16, .48]], screen: [[-1.12, -.99], [.25, .60]], gap: [-.21, .52, .70, -1.16], hood: 1 }, paint));
  p.box(1, .42, 2.4, "#17181a", 0, .5, 0).box(.012, .42, .66, "#5f7f9a", .697, .62, .14).box(.012, .18, .34, r, -.68, .42, .52).box(.012, .10, .5, r, .69, .36, -.32).box(.42, .012, .40, r, -.30, .945, 1.0).box(1.1, .04, 1.3, "#3a3b3d", 0, 1.49, -.4).box(1.05, .2, 1.2, "#a5753f", 0, 1.6, -.4); for (const e of [-1, 1]) for (const q of [.1, -.9]) p.box(.04, .08, .04, "#3a3b3d", e * .48, 1.45, q); g.add(mesh(p, .04));
  trim(g, { z: 1.5, b: -1.5, w: .695, lamp: [.42, .60, .10], grille: [.46, .12, .60], bump: [.43, .64, .09], back: [.48, .68, .13, .13], doors: [[-.02, .78]], mir: [.50, .93, .67], exhaust: -.4 });
  const b = gridRack(1, 2, 4, 3, .82, .54, 1.58, -.4, .7); g.add(b.g); const h = heap(.95, 1.1, .2); h.position.set(0, 1.6, -.4); g.add(h);
  g.userData = { ...axle(g, [[-.62, .95, 1], [.62, .95, 1], [-.62, -.95, 0], [.62, -.95, 0]], .3, .18, "#a9a393"), bottles: b, heap: h, hz: -.4, lift: [1.56, 1.72] }; return g;
}
/* a new four-wheel drive with a short bed */
export function jeep(v = 0) {
  const g = new T.Group(), c = ["#5d7350", "#c98a35", "#7d8794"][v % 3], d = "#26262a", p = new Pile();
  p.box(1.1, .3, 4.1, d, 0, .62, -.05).box(1.2, .5, 2.6, "#17181a", 0, .86, .7).box(1.66, .1, 1.7, d, 0, .92, -1.4).box(.09, .5, 1.7, c, -.8, 1.14, -1.4).box(.09, .5, 1.7, c, .8, 1.14, -1.4).box(1.66, .5, .09, c, 0, 1.14, -2.24).box(1.2, .42, .04, "#0d1113", 0, 1.68, -.685); for (const s of [-1, 1]) { p.box(.16, .12, 1.05, d, s * .85, 1.03, -1.35).box(.06, .06, 1.5, d, s * .7, 2.09, .08).box(.10, .10, 1.2, d, s * .82, .60, .05); for (const z of [.6, -.45]) p.box(.05, .1, .05, d, s * .7, 2.05, z); } g.add(mesh(p, .045));
  { const w = tyre(.40, .22, "#c9c9c9"); w.rotation.y = Math.PI / 2; w.position.set(0, 1.18, -2.42); g.add(w); }
  g.add(shell({ top: [[-.68, 1.92], [-.60, 2.0], [-.4, 2.03], [.5, 2.03], [.70, 1.98], [.98, 1.38], [1.95, 1.33], [2.12, 1.24]], belt: [[-.68, 1.36], [1, 1.34], [2.12, 1.23]], half: [[-.68, .83], [.8, .83], [2.12, .79]], roof: .73, sill: .66, col: c, col2: c, arch: [[1.45, .56, .46]], glass: [[-.54, .02], [.10, .80]], screen: [[.73, .96]], gap: [.06, .86, 1.06], hood: 1, round: .10, nose: .96, dip: .05, bulge: .02 }, paint));
  trim(g, { z: 2.12, b: -2.29, w: .83, lamp: [.60, 1.06, .12], grille: [.72, .24, 1.06], bump: [.78, .84, .16, "#26262a"], back: [.72, 1.14, .13, .24], doors: [[.22, 1.20], [-.42, 1.20]], mir: [.82, 1.46, .82], exhaust: -.5, low: .5 });
  const b = gridRack(2, 2, 4, 4, .7, .7, .96, -1.4, .7); g.add(b.g); const h = heap(1.45, 1.5, .24); h.position.set(0, .96, -1.4); g.add(h);
  g.userData = { ...axle(g, [[-.78, 1.45, 1], [.78, 1.45, 1], [-.78, -1.35, 0], [.78, -1.35, 0]], .46, .3, "#c9c9c9"), bottles: b, heap: h, hz: -1.4, lift: [.92, 1.24] }; return g;
}
/* the fast one: low, long bonnet, hardly any room */
export function sport(v = 0) {
  const g = new T.Group(), c = ["#c0392b", "#e0a92e", "#2f5d92"][v % 3], p = new Pile();
  g.add(shell({ top: [[-2, .80], [-1.9, .88], [-1.4, .93], [-.72, 1.20], [-.35, 1.24], [.02, 1.21], [.62, .86], [1.5, .72], [2, .52]], belt: [[-2, .78], [-.9, .84], [.6, .80], [2, .50]], half: [[-2, .72], [-1.25, .80], [-.3, .765], [.6, .77], [1.25, .79], [2, .62]], roof: .53, sill: .20, col: c, arch: [[1.25, .41, .34], [-1.2, .41, .34]], glass: [[-1.0, .40]], screen: [[-1.30, -.74], [.06, .60]], gap: [-.62, .44, .70], hood: 1, round: .30, nose: .82, dip: .12, bulge: .05 }, paint));
  p.box(1.12, .3, 3.4, "#17181a", 0, .42, 0).box(1.3, .03, .26, c, 0, 1.06, -1.84).box(.05, .16, .16, "#26262a", -.5, .98, -1.82).box(.05, .16, .16, "#26262a", .5, .98, -1.82).box(.9, .10, .04, "#121315", 0, .33, 1.985); g.add(mesh(p, .04));
  trim(g, { z: 2.0, b: -2.0, w: .79, lamp: [.42, .455, .26, .07], back: [.42, .66, .34, .08], doors: [[-.48, .74]], mir: [.42, .90, .76], plate: .27, exhaust: -.35, low: .26 });
  g.userData = axle(g, [[-.74, 1.25, 1], [.74, 1.25, 1], [-.74, -1.2, 0], [.74, -1.2, 0]], .34, .26, "#d5d5d5"); return g;
}
export const vehicle = (k, v = 0) => { stuff = paint; try { return ({ tractor, ape, pickup, van, truck, jeep, sport, banger }[k] || van)(v); } finally { stuff = null; } };
/* the picking robot: tracks, a round white body, two eyes, and a long arm that grips a branch */
export function robot() {
  const g = new T.Group(), W = "#f1f3f1", O = "#e2762c", d = "#2c3036", p = new Pile(); for (const s of [-1, 1]) p.box(.26, .34, 1.15, d, s * .42, .22, 0).cyl(.17, .17, .27, 10, d, s * .42, .22, .57, 0, Math.PI / 2).cyl(.17, .17, .27, 10, d, s * .42, .22, -.57, 0, Math.PI / 2).box(.28, .1, .7, O, s * .42, .42, 0);
  p.box(.7, .2, .9, "#8d9698", 0, .42, 0).cyl(.34, .42, .8, 14, W, 0, .92, -.05).cyl(.35, .35, .1, 14, O, 0, 1.2, -.05).box(.5, .34, .4, "#c49a5e", 0, .7, .5).box(.44, .05, .34, "#26202a", 0, .86, .5); g.add(mesh(p, .025));
  const head = new T.Group(); head.position.set(0, 1.5, -.05); head.add(mesh(new Pile().box(.56, .34, .4, W, 0, 0, 0).box(.48, .22, .04, d, 0, 0, .2).cyl(.012, .012, .3, 5, d, .2, .3, 0).ball(.04, O, .2, .46, 0), .02)); const e = new T.Mesh(new Pile().cyl(.055, .055, .03, 12, "#fff", -.11, .01, .225, Math.PI / 2).cyl(.055, .055, .03, 12, "#fff", .11, .01, .225, Math.PI / 2).geo(), new T.MeshBasicMaterial({ color: "#7ef0e0" })); head.add(e); g.add(head);
  const arm = new T.Group(); arm.position.set(.42, 1.12, 0); arm.add(mesh(new Pile().ball(.13, O, 0, 0, 0).cyl(.05, .06, 1.5, 8, "#b9c0c2", 0, .75, 0).cyl(.07, .07, .16, 8, O, 0, 1.5, 0).box(.06, .3, .06, d, -.1, 1.68, 0, 0, 0, .25).box(.06, .3, .06, d, .1, 1.68, 0, 0, 0, -.25), .02)); arm.rotation.x = .25; g.add(arm);
  /* the root claws (tech.js): two bright half rings on short arms in front, that close around the foot of the trunk */
  const claws = [-1, 1].map(s => { const c = new T.Group(); c.position.set(s * .3, .34, .72); c.add(mesh(new Pile().ball(.11, O, 0, 0, 0).add(new T.TorusGeometry(.34, .06, 10, 22, 2.5), "#f0b429", -s * .02, 0, .36, Math.PI / 2, 0, s > 0 ? -1.25 : 1.9), .02)); c.visible = false; g.add(c); return c; });
  g.userData = { head, arm, claws }; return g;
}
/* the olive airship (tech.js): a long cream body with olive green bands, four fins, a basket for olives and crates, a propeller on each side */
export function ship() {
  const g = new T.Group(), W = "#efe6cf", G = "#66783a", d = "#2c3036", O = "#e2762c", p = new Pile(), R = [[0, -5.2], [.55, -5.0], [1.05, -4.2], [1.45, -2.9], [1.68, -1.2], [1.72, .5], [1.58, 2.1], [1.22, 3.5], [.7, 4.5], [.3, 4.9], [0, 5.0]], cut = (a, b) => { const c = new T.CatmullRomCurve3(R.map(q => new T.Vector3(q[0], q[1], 0))), l = []; for (let i = 0; i <= 14; i++) { const v = c.getPoint(a + (b - a) * i / 14); l.push(new T.Vector2(Math.max(0, v.x), v.y)); } return new T.LatheGeometry(l, 40); };
  const hull = new T.Group(); for (const [a, b, c] of [[0, .12, G], [.12, .40, W], [.40, .47, G], [.47, .74, W], [.74, .81, G], [.81, 1, W]]) { const m = new T.Mesh(cut(a, b), new T.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; hull.add(m); } hull.rotation.x = Math.PI / 2; hull.position.y = 3.2; g.add(hull);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = new T.Shape(); s.moveTo(.5, -4.9); s.quadraticCurveTo(2.5, -5.4, 2.45, -4.5); s.quadraticCurveTo(2.3, -3.4, 1.15, -2.9); s.lineTo(.5, -4.9); const f = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -.035), new T.MeshStandardMaterial({ color: G, roughness: .85 })); f.castShadow = true; const h = new T.Group(); h.rotation.y = a; h.add(f); hull.add(h); }
  p.box(1.3, .1, 2.9, "#8a6a42", 0, .3, 0).box(.08, .55, 2.9, "#c49a5e", -.62, .6, 0).box(.08, .55, 2.9, "#c49a5e", .62, .6, 0).box(1.3, .55, .08, "#c49a5e", 0, .6, 1.42).box(1.3, .55, .08, "#c49a5e", 0, .6, -1.42).box(1.4, .07, .1, d, 0, .9, 1.42).box(1.4, .07, .1, d, 0, .9, -1.42); for (const x of [-.6, .6]) for (const z of [-1.35, 1.35]) p.cyl(.025, .025, 1.1, 8, d, x, 1.35, z);
  p.box(.1, .1, 2.6, d, -.9, 1.5, 0).box(2.9, .1, .12, d, 0, 1.5, -.4).cyl(.17, .13, .6, 16, O, -1.45, 1.5, -.4, Math.PI / 2).cyl(.17, .13, .6, 16, O, 1.45, 1.5, -.4, Math.PI / 2); g.add(mesh(p, .02));
  const rot = [-1.45, 1.45].map(x => { const r = new T.Group(); r.position.set(x, 1.5, -.75); r.add(new T.Mesh(new Pile().box(1.15, .12, .025, "#4a5058", 0, 0, 0).box(.12, 1.15, .025, "#4a5058", 0, 0, 0).cyl(.07, .07, .12, 14, O, 0, 0, 0, Math.PI / 2).geo(), toon)); g.add(r); return r; });
  const heap = mesh(new Pile().orb(0, .55, 0, .56, .42, 1.3, 3, "#26202a", -.1), 0); const bot = crate(4); bot.position.set(0, .36, 0); heap.visible = bot.visible = false; g.add(heap, bot);
  g.userData = { rot, heap, bot }; return g;
}
/* the bee drones: forty little striped bodies with one rotor each, and the hive they sleep in */
export function bees(n = 40) {
  const g = new T.Group(), p = new Pile().orb(0, 0, 0, .085, .08, .12, 2, "#f0b429").orb(0, 0, -.035, .088, .083, .03, 2, "#26262a").orb(0, 0, .04, .086, .081, .026, 2, "#26262a").orb(0, .01, .12, .045, .045, .045, 2, "#26262a"), m = new T.InstancedMesh(p.geo(), toon, n), w = new T.InstancedMesh(new T.CircleGeometry(.15, 18).rotateX(-Math.PI / 2).translate(0, .11, 0), new T.MeshBasicMaterial({ color: "#eef3f2", transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }), n), o = new T.InstancedMesh(new T.SphereGeometry(.045, 10, 8).scale(1, 1.3, 1).translate(0, -.13, 0), toon2, n); m.castShadow = true; for (const q of [m, w, o]) { q.frustumCulled = false; g.add(q); } o.material = new T.MeshStandardMaterial({ color: "#26202a", roughness: .5 });
  g.userData = { m, w, o, n, seed: Array.from({ length: n }, (_, i) => [h2(i, 501), h2(i, 502), h2(i, 503)]) }; return g;
}
export const hive = () => { const p = new Pile(); [[.62, .3], [.68, .52], [.64, .76], [.52, .98], [.34, 1.16], [.14, 1.28]].forEach(([r, y], i) => p.orb(0, y, 0, r, .17, r, 3, i % 2 ? "#e3b04b" : "#d39a34")); p.orb(0, .5, .62, .15, .15, .08, 2, "#26262a").box(1.2, .1, 1.2, "#8a6a42", 0, .14, 0); return mesh(p, 0); };
/* the carrier drone: four rotors, two skids and a hook */
export function drone() {
  const g = new T.Group(), d = "#2c3036", p = new Pile().box(.62, .2, .8, "#f1f3f1", 0, .42, 0).box(.4, .08, .5, "#2b8a99", 0, .55, 0).box(.16, .1, .06, d, 0, .4, .42), rot = []; for (const s of [-1, 1]) { p.box(.05, .05, .9, d, s * .34, .04, 0).box(.04, .34, .04, d, s * .33, .2, .24).box(.04, .34, .04, d, s * .33, .2, -.24); for (const q of [-1, 1]) { p.box(.07, .06, .75, d, s * .48, .46, q * .48, s * q * .785).cyl(.07, .08, .16, 8, "#e2762c", s * .74, .5, q * .74); const r = new T.Group(); r.position.set(s * .74, .6, q * .74); r.add(new T.Mesh(new Pile().box(.92, .015, .07, "#4a5058", 0, 0, 0).geo(), toon)); g.add(r); rot.push(r); } } g.add(mesh(p, .02));
  const hang = new T.Group(); hang.add(mesh(new Pile().cyl(.012, .012, .8, 4, d, 0, -.1, 0), 0)); const b = bucket(.27); b.position.y = -.96; hang.add(b); hang.visible = false; g.add(hang); /* the second and third bucket for the strong rotors */ hang.more = [-1, 1].map(s => { const q = bucket(.27); q.position.set(s * .58, -1.05, 0); q.visible = false; hang.add(q); return q; }); g.userData = { rot, hang }; return g;
}
/* boxes of bottles that can stand on anything */
export const bottles = n => crate(n);
export function car(v) { stuff = paint; try { return car_(v); } finally { stuff = null; } }
function car_(v) {
  const g = new T.Group(), c = ["#cfc8b6", "#8e3a30", "#4a677f", "#c9a24a", "#53695a"][v % 5], k = v % 3; /* a small hatchback, a saloon, an old box on wheels */
  const S = [
    { top: [[-1.6, .98], [-1.52, 1.04], [-1.2, 1.36], [-.95, 1.41], [0, 1.42], [.26, 1.38], [.74, .96], [1.3, .86], [1.6, .74]], belt: [[-1.6, .90], [.8, .87], [1.6, .72]], half: [[-1.6, .67], [-1.1, .72], [0, .735], [1.1, .71], [1.6, .65]], roof: .54, glass: [[-1.0, -.44], [-.36, .52]], screen: [[-1.50, -1.22], [.30, .73]], gap: [-.40, .56, .80] },
    { top: [[-1.8, .82], [-1.7, .90], [-1.15, .93], [-.72, 1.33], [-.5, 1.385], [.05, 1.39], [.28, 1.35], [.78, .94], [1.5, .83], [1.8, .70]], belt: [[-1.8, .82], [.8, .86], [1.8, .69]], half: [[-1.8, .66], [-1.2, .72], [0, .74], [1.2, .72], [1.8, .64]], roof: .52, glass: [[-.98, -.28], [-.20, .56]], screen: [[-1.10, -.73], [.32, .77]], gap: [-.24, .60, .84, -1.2] },
    { top: [[-1.55, 1.36], [-1.48, 1.44], [-1.2, 1.47], [.3, 1.46], [.44, 1.42], [.80, .98], [1.4, .90], [1.6, .80]], belt: [[-1.6, .90], [.8, .90], [1.6, .78]], half: [[-1.55, .68], [-1, .71], [0, .72], [1.1, .69], [1.6, .63]], roof: .60, glass: [[-1.4, -.92], [-.84, -.22], [-.14, .56]], screen: [[.46, .79]], gap: [-.18, .60, .84, -.88] }][k];
  const z = S.top[S.top.length - 1][0], b = S.top[0][0], a = z * .64, r = .30; g.add(shell({ ...S, col: c, sill: .27, hood: 1, arch: [[a, r + .065, r], [-a, r + .065, r]], round: .17 }, paint));
  trim(g, { z, b, w: .725, lamp: k === 1 ? [.44, .60, .24, .13] : [.44, .60, .095], grille: [.52, .13, .60], bump: [.43, .66, .09, k === 1 ? "#2b2d30" : ""], back: [.50, k === 2 ? .80 : .68, .13, .16], doors: [[-.05, .80]], mir: [.56, .93, .70], exhaust: -.4 });
  g.add(mesh(new Pile().box(1.02, .42, z * 2 - .5, "#17181a", 0, .50, 0), 0, false, paint)); g.userData = axle(g, [[-.61, a, 1], [.61, a, 1], [-.61, -a, 0], [.61, -a, 0]], r, .17, "#b9bbbb"); return g;
}
export function cell() { return mesh(new Pile().box(.075, .16, .024, "#2b2f36", 0, 0, 0).box(.058, .1, .006, "#a9d3dc", 0, .018, -.014), .008, false); }
/* an old village bicycle: round tubes, spokes, a sprung saddle, a basket in front. spin(m, pedal): m metres since the last picture, pedal: where the pedals are */
let BIKE = null, bikes = 0; const PAINTS = ["#2c4a3c", "#7c2f26", "#2f4254", "#34302c"];
function bikeParts() {
  const bag = () => { const P = [], N = [], K = [], c = new T.Color(), v = new T.Vector3(), q = { add(g, col, m) { g = g.index ? g.toNonIndexed() : g; const nm = m && new T.Matrix3().getNormalMatrix(m); c.set(col); for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i); if (m) v.applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); } g.dispose(); return q; },
    tube(a, b, r, col, r2 = r, n = 8) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), new T.Vector3(1, 1, 1)); return q.add(new T.CylinderGeometry(r2, r, d.length(), n, 1), col, m); },
    bend(pts, r, col, n = 24) { return q.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 7), col); },
    geo() { const g = new T.BufferGeometry(); for (const [n, a] of [["position", P], ["normal", N], ["color", K]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return g; } }; return q; };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(...s)), STEEL = "#a9a69d", RUB = "#1d1c1b", LEA = "#5a3a22", REED = "#93784c";
  const frame = PAINTS.map(col => { const b = bag(), F = [0, .36, .57], R = [0, .36, -.55]; b.tube([0, .30, .10], [0, .80, -.21], .017, col).tube([0, .30, .10], [0, .69, .445], .018, col).tube([0, .77, -.2], [0, .83, .405], .015, col).tube([0, .66, .455], [0, .88, .385], .022, col).tube([0, .76, -.2], [0, .90, -.245], .012, STEEL);
    for (const s of [-1, 1]) { b.tube([s * .035, .30, .10], [s * .052, R[1], R[2]], .010, col).tube([s * .02, .76, -.19], [s * .052, R[1], R[2]], .009, col).bend([[s * .02, .67, .452], [s * .05, .60, .475], [s * .052, .45, .52], [s * .052, F[1], F[2]]], .011, col, 12); b.tube([s * .053, .36, -.55], [s * .10, .36, -.55], .008, STEEL); }
    /* handlebar with grips and a bell */ b.tube([0, .88, .385], [0, .985, .35], .012, STEEL).bend([[-.27, .985, .21], [-.27, .995, .30], [-.2, 1.01, .40], [0, .985, .42], [.2, 1.01, .40], [.27, .995, .30], [.27, .985, .21]], .011, STEEL, 32); for (const s of [-1, 1]) b.tube([s * .27, .984, .20], [s * .27, .993, .31], .017, RUB); b.add(new T.SphereGeometry(.026, 10, 6, 0, 6.3, 0, 1.6), "#c9c2ae", at(.15, 1.015, .405)); b.tube([0, .985, .35], [0, .985, .42], .011, STEEL);
    /* saddle */ b.add(new T.SphereGeometry(1, 18, 10), LEA, at(0, .925, -.29, .06, 0, 0, [.105, .035, .12])).add(new T.SphereGeometry(1, 14, 8), LEA, at(0, .925, -.17, .1, 0, 0, [.042, .028, .13])); for (const s of [-1, 1]) b.add(new T.TorusGeometry(.024, .005, 5, 12), STEEL, at(s * .055, .885, -.33, 1.57));
    /* mudguards */ for (const [z, a0, a1] of [[.57, .5, 2.5], [-.55, .35, 3.0]]) { const n = 14, P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([0, .36 + Math.sin(a) * .385, z - Math.cos(a) * .385 * (z > 0 ? 1 : -1) * (z > 0 ? 1 : -1)]); } b.bend(P, .024, col, 22); }
    /* the carrier and its basket, a lamp */ const B = new T.CylinderGeometry(.17, .135, .2, 18, 4, true), p = B.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .035 * (i % 2 ? 1 : -1); p.setXYZ(i, p.getX(i) * k * 1.05, p.getY(i), p.getZ(i) * k * .8); } B.computeVertexNormals(); b.add(B, REED, at(0, .97, .60)).add(new T.CylinderGeometry(.13, .13, .012, 16), REED, at(0, .872, .60, 0, 0, 0, [1.05, 1, .8])).add(new T.TorusGeometry(.176, .013, 6, 22), "#8f6c3e", at(0, 1.07, .60, 1.5708, 0, 0, [1.05, .8, 1])); for (const s of [-1, 1]) b.tube([s * .055, .36, .575], [s * .1, .87, .60], .006, STEEL); b.add(new T.SphereGeometry(.035, 12, 8), "#e8e0c4", at(0, .80, .50, 0, 0, 0, [1, 1, .8])); b.tube([.075, .36, -.55], [.075, .30, .10], .004, "#4a4742").tube([.075, .425, -.55], [.075, .39, .10], .004, "#4a4742"); return b.geo(); });
  const w = bag(); w.add(new T.TorusGeometry(.345, .019, 8, 40), RUB, at(0, 0, 0, 0, 1.5708)).add(new T.TorusGeometry(.322, .011, 6, 40), STEEL, at(0, 0, 0, 0, 1.5708)).tube([-.04, 0, 0], [.04, 0, 0], .018, STEEL); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, s = i % 2 ? .03 : -.03; w.tube([s, Math.cos(a + .35) * .015, Math.sin(a + .35) * .015], [0, Math.cos(a) * .32, Math.sin(a) * .32], .0022, STEEL, .0022, 3); }
  const c = bag(); c.add(new T.TorusGeometry(.055, .009, 5, 24), STEEL, at(.075, 0, 0, 0, 1.5708)).tube([-.085, 0, 0], [.085, 0, 0], .013, STEEL); for (const s of [-1, 1]) { const y = -s * .15; c.tube([s * .085, 0, 0], [s * .085, y, 0], .010, STEEL); if (s > 0) for (const k of [0, 2.09, 4.19]) c.tube([.075, 0, 0], [.075, Math.cos(k) * .055, Math.sin(k) * .055], .005, STEEL); }
  const pd = bag(); pd.add(new T.BoxGeometry(.09, .022, .075), RUB); return { frame, wheel: w.geo(), crank: c.geo(), pedal: pd.geo(), mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .28, side: T.DoubleSide }) };
}
export function bicycle() {
  BIKE = BIKE || bikeParts(); const g = new T.Group(), B = BIKE, put = (geo, x, y, z) => { const m = new T.Mesh(geo, B.mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }; put(B.frame[bikes++ % PAINTS.length], 0, 0, 0); const w = [put(B.wheel, 0, .36, .57), put(B.wheel, 0, .36, -.55)], c = put(B.crank, 0, .30, .10), f = [-1, 1].map(s => put(B.pedal, s * .13, .3, .1)); for (const q of [c, ...f]) q.castShadow = false;
  g.userData.spin = (m, a) => { for (const q of w) q.rotation.x += m / .36; c.rotation.x = a; f.forEach((q, i) => { const k = a + i * 3.1416; q.position.set(q.position.x, .30 + Math.cos(k) * .15, .10 + Math.sin(k) * .15); }); }; return g;
}

/* ---- houses: detailed cel-shaded Portuguese Douro architecture ---- */
const TILE = "#c4643f", WALL = "#f3ebdc";
/* what makes the back of a house look lived in: a back door, a gutter with its pipe, and one of a few things people keep there. Nothing stands out further than .42, that is as close as you can walk.
   a: the pile, turned and moved to the house; bz: the back wall; n: which of the things (0 to 4); door: where the back door is */
function behind(a, w, h, bz, n, door, trim) {
  const z = d => bz - d; a.box(1, 1.86, .08, "#e2d7c2", door, .93, z(.03)).board(2.1, .8, 1.7, .1, n % 2 ? "#8a5f35" : trim, door, .85, z(.04)).box(.62, .05, .02, "#33302c", door, .42, z(.095)).box(.62, .05, .02, "#33302c", door, 1.32, z(.095)).box(.04, .16, .02, "#33302c", door - .31, .9, z(.10)).ball(.028, "#8d7440", door - .31, .92, z(.13)).box(1.1, .13, .36, "#cfc4b0", door, .06, z(.18));
  a.cyl(.05, .05, h - .1, 6, "#8d8f88", w / 2 - .16, h / 2, z(.1)).cyl(.055, .055, .3, 6, "#8d8f88", w / 2 - .16, .14, z(.2), 1.1);
  const s = door > 0 ? -1 : 1, x = s * w * .27;
  if (n === 0) { /* firewood under a little roof */ for (let k = 0; k < 10; k++) a.cyl(.085, .085, .34, 6, ["#a5753f", "#8e663f", "#b98a50"][k % 3], x - .42 + (k % 4) * .19 + (k > 7 ? .1 : 0), .1 + Math.floor(k / 4) * .16, z(.2), Math.PI / 2); a.box(1.15, .06, .42, "#c4643f", x, .8, z(.21), 0, .2).box(.06, .74, .06, "#7a5634", x - .52, .37, z(.36)).box(.06, .74, .06, "#7a5634", x + .52, .37, z(.36)); }
  else if (n === 1) { /* washing on a line */ a.box(1.9, .02, .02, "#f3ebdc", x, 2.12, z(.3)); for (const e of [-.95, .95]) a.box(.05, .05, .34, "#5a4326", x + e, 2.12, z(.17)); [["#f7f1e4", .5, .62], ["#c9382b", .3, .42], ["#4f73a0", .34, .5], ["#f0d9a0", .3, .36]].forEach(([c, b, l], k) => a.box(b, l, .03, c, x - .62 + k * .42, 2.12 - l / 2, z(.3))); }
  else if (n === 2) { /* a rain barrel and flower pots */ a.cyl(.21, .19, .72, 10, "#7a5634", w / 2 - .42, .36, z(.22)).cyl(.215, .215, .05, 10, "#4a4a4a", w / 2 - .42, .56, z(.22)); for (let k = 0; k < 3; k++) a.cyl(.13, .09, .22, 7, "#b85c38", x - .4 + k * .36, .11, z(.2)).ball(.16, ["#5b7d42", "#6d8f4a", "#587d42"][k], x - .4 + k * .36, .32, z(.2), 1, 1.1, 1, 0).ball(.06, ["#d93c34", "#e3b93c", "#d98ab0"][k], x - .4 + k * .36, .47, z(.22), 1, 1, 1, 0); }
  else if (n === 3) { /* a bench under a climbing plant */ a.box(1.15, .07, .34, "#a5753f", x, .44, z(.22)).box(.08, .42, .3, "#7a5634", x - .45, .21, z(.22)).box(.08, .42, .3, "#7a5634", x + .45, .21, z(.22)); for (let k = 0; k < 5; k++) a.ball(.3, k % 2 ? "#5b7d42" : "#6d8f4a", x - .75 + k * .36, 2.02 + (k % 2) * .12, z(.27), 1, .7, .55, 0); a.cyl(.03, .04, 1.9, 5, "#7a5634", x - .82, .95, z(.1)); }
  else { /* boxes and a ladder against the wall */ a.box(.5, .34, .36, "#b98f55", x - .2, .17, z(.2)).box(.42, .3, .34, "#a5753f", x - .16, .49, z(.2)); for (const e of [-.17, .17]) a.box(.05, 2.1, .05, "#8a6a42", x + .55 + e, 1.04, z(.18), 0, .1); for (let k = 0; k < 6; k++) a.box(.36, .04, .04, "#8a6a42", x + .55, .3 + k * .32, z(.26 - k * .032)); }
}
/* the same for the buildings you can walk into. It hangs on the outside of the back wall, so nobody sees it from inside. has: there is already a real window on the right */
export function rear(p, v, w, d, h, trim, has) {
  const door = -w * .06, n = Math.floor(w / 2.3), z = -d / 2 - .13; behind(p, w, h, -d / 2 - .1, Math.round(w * 10 + d * 7) % 5, door, trim);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; if (Math.abs(x - door) < 1.15 || has && Math.abs(x - w * .3) < 1.3) continue; p.box(1.05, 1, .08, "#fffaf0", x, 2, z).box(1.2, .09, .2, "#cfc4ae", x, 1.44, z - .05).box(.05, .8, .05, "#fffaf0", x, 2, z - .06); v.box(.82, .78, .1, "#fff", x, 2, z - .01); }
}
export class Town { /* gathers walls and windows; windows light up at night */
  constructor() { this.a = new Pile(); this.w = new Pile(); }
  win(x, y, z, w = .55, h = .75, side = 0, shut = "", sill = 1, flowers = 0) {
    const o = this.a.off, r = this.a.ry; this.w.off = o; this.w.ry = r;
    if (side) {
      this.a.box(.08, h + .22, w + .22, "#f7f0e2", x, y, z);
      if (sill) this.a.box(.18, .09, w + .32, "#cfc4ae", x + (x > 0 ? .04 : -.04), y - h / 2 - .12, z);
      if (shut) { const sx = x + (x > 0 ? .05 : -.05); this.a.board(1, .05, h + .04, .22, shut, sx, y, z - w / 2 - .14).board(1, .05, h + .04, .22, shut, sx, y, z + w / 2 + .14); }
      this.w.box(.11, h, w, "#ffffff", x, y, z);
    } else {
      this.a.box(w + .22, h + .22, .08, "#f7f0e2", x, y, z);
      if (sill) this.a.box(w + .32, .09, .18, "#cfc4ae", x, y - h / 2 - .12, z + (z > 0 ? .04 : -.04));
      if (shut) { const sz = z + (z > 0 ? .05 : -.05); this.a.board(1, .22, h + .04, .05, shut, x - w / 2 - .14, y, sz).board(1, .22, h + .04, .05, shut, x + w / 2 + .14, y, sz); }
      if (flowers && z > 0) {
        this.a.box(w * .85, .15, .16, "#b45836", x, y - h / 2 - .01, z + .13);
        this.a.ball(.11, "#5c7d3c", x - .14, y - h / 2 + .1, z + .14, 1.2, .8, .9, 0).ball(.11, "#5c7d3c", x + .14, y - h / 2 + .1, z + .14, 1.2, .8, .9, 0);
        this.a.ball(.07, "#d93c34", x - .1, y - h / 2 + .16, z + .17, 1, 1, 1, 0).ball(.07, "#e84a3c", x + .1, y - h / 2 + .17, z + .17, 1, 1, 1, 0);
      }
      this.w.box(w, h, .11, "#ffffff", x, y, z);
    }
  }
  house(x, y, z, ry, w, h, d, o = {}) {
    const a = this.a.at(x, y, z, ry), wall = o.wall || WALL, trim = o.trim || "#3f6d9a", roofCol = o.roof || TILE, rh = o.rh || d * .34; if (PLAIN.on && (x || z)) { this.far = 1; PLAIN.list.push([x, y, z, ry, w, h, d, rh, wall, roofCol, trim]); }
    /* granite foundation plinth, main plaster body, colored Portuguese dado trim & roof eaves */
    a.box(w + .14, 5.1, d + .14, "#9d9483", 0, -2.4, 0).box(w, h, d, wall, 0, h / 2, 0).box(w + .07, .52, d + .07, trim, 0, .28, 0);
    /* stone corner quoins on larger houses */
    if (w >= 4.4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(.24, h, .24, "#e2d7c2", sx * (w / 2 - .05), h / 2, sz * (d / 2 - .05));
    /* terracotta roof with ridge cap & wooden fascia beam */
    a.roof(w + .75, rh, d + .85, roofCol, 0, h, 0).crest(w + .75, rh, d + .85, 0, h, 0).box(w + .76, .12, .12, "#7a5634", 0, h - .02, d / 2 + .36).box(w + .76, .12, .12, "#7a5634", 0, h - .02, -d / 2 - .36);
    /* framed timber doorway with stone lintel, handle & steps */
    const dx = o.dx || 0;
    a.box(1.16, 1.94, .09, "#e2d7c2", dx, .97, d / 2 + .02).board(2 + h2(Math.round(x * 5), Math.round(z * 5)) * .9, .92, 1.76, .11, o.door || trim, dx, .88, d / 2 + .04).box(.05, .20, .02, "#6f5b34", dx + .37, .95, d / 2 + .10).ball(.032, "#b08d45", dx + .37, .98, d / 2 + .135).box(.06, 1.84, .14, "#cbbfa8", dx - .50, .96, d / 2 + .03).box(.06, 1.84, .14, "#cbbfa8", dx + .50, .96, d / 2 + .03).box(1.24, .16, .17, "#cbbfa8", dx, 1.90, d / 2 + .03).box(1.26, .15, .36, "#cfc4b0", dx, .07, d / 2 + .22);
    if (o.awning) {
      const aw = Math.min(w - .6, 3.6);
      for (let k = 0; k < 5; k++) a.box(aw / 5, .07, 1.05, k % 2 ? "#f7f1e3" : trim, dx - aw / 2 + (k + .5) * aw / 5, 2.18, d / 2 + .52, 0, .24);
    }
    const n = Math.max(1, Math.floor(w / 1.75)), fl = Math.max(1, Math.floor((h - .1) / 2.1));
    const shut = o.shut === 0 ? "" : (o.shut || trim);
    const bn = Math.floor(h2(Math.round(x * 3), Math.round(z * 3)) * 5), bd = (n > 1 ? (bn % 2 ? -.5 : .5) * (n % 2 ? 0 : 1) * w / n : 0); behind(a, w, h, -d / 2, bn, bd, trim);
    for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
      const wx = (i - (n - 1) / 2) * w / n;
      if (f || Math.abs(wx - dx) > 1.0) this.win(wx, 1.38 + f * 2.15, d / 2 + .03, .55, .78, 0, shut, 1, f > 0 && ((i + Math.round(x)) % 2 === 0));
      /* the back, as it is lived in */ if (f || Math.abs(wx - bd) > .85) this.win(wx, 1.38 + f * 2.15, -d / 2 - .03, .55, .74, 0, f || i % 2 ? shut : "", 1, 0);
    }
    for (let f = 0; f < fl; f++) { this.win(w / 2 + .03, 1.38 + f * 2.15, 0, .52, .74, 1, shut, 1, 0); this.win(-w / 2 - .03, 1.38 + f * 2.15, 0, .52, .74, 1, shut, 1, 0); }
    /* wrought-iron Portuguese balcony on 2-story facades */
    if (fl >= 2 && o.balcony !== 0) {
      const bw = Math.min(w * .68, 2.8), by = 2.48, bz = d / 2 + .42;
      a.box(bw, .12, .78, "#cfc4b0", 0, by, bz).box(bw, .06, .06, "#2c2b2e", 0, by + .74, bz + .35).box(.06, .06, .74, "#2c2b2e", -bw / 2 + .03, by + .74, bz).box(.06, .06, .74, "#2c2b2e", bw / 2 - .03, by + .74, bz);
      for (let i = 0; i <= 5; i++) a.box(.045, .7, .045, "#2c2b2e", -bw / 2 + .05 + i * (bw - .1) / 5, by + .38, bz + .35);
    }
    if (o.chimney !== 0) a.box(.54, 1.35, .54, wall, w * .28, h + rh * .88, -d * .12).box(.68, .12, .68, roofCol, w * .28, h + rh * .88 + .7, -d * .12).cyl(.1, .12, .26, 6, "#b45836", w * .28, h + rh * .88 + .86, -d * .12);
    return a;
  }
  meshes(line = .06, wide) { const g = new T.Group(); g.add(wide ? spread(this.a, line) : mesh(this.a, line)); if (this.w.p.length) g.add(new T.Mesh(glazed(this.w), glow)); if (this.far) g.traverse(o => { if (o.isMesh) o.userData.town = 1; }); return g; }
}
export function quinta() {
  const t = new Town(), a = t.a; a.at(-1.1, 0, 0);
  /* timber vine pergola with rafters, grapes, stone bench, firewood & terracotta amphorae */
  a.box(2.5, .1, 2.0, "#cfc4b0", -4.6, 2.32, 1).cyl(.1, .11, 2.34, 6, "#7a5634", -5.65, 1.17, 1.75).cyl(.1, .11, 2.34, 6, "#7a5634", -3.65, 1.17, 1.75).cyl(.1, .11, 2.34, 6, "#7a5634", -5.65, 1.17, .25);
  for (let i = 0; i < 4; i++) a.box(.1, .12, 2.2, "#8a6a42", -5.5 + i * .6, 2.38, 1);
  a.ball(.72, "#6a8854", -4.6, 2.58, 1, 1.95, .48, 1.45).ball(.28, "#7e3d72", -4.1, 2.48, 1.55, 1.3, .7, 1).ball(.26, "#8e4682", -5.2, 2.48, 1.35, 1.3, .7, 1).ball(.22, "#7e3d72", -4.6, 2.45, .5, 1.2, .7, 1);
  a.box(1.55, .1, .75, "#a5753f", -4.6, .8, 1).box(.1, .78, .1, "#7a5634", -5.25, .4, .7).box(.1, .78, .1, "#7a5634", -3.95, .4, .7).box(.1, .78, .1, "#7a5634", -5.25, .4, 1.3).box(.1, .78, .1, "#7a5634", -3.95, .4, 1.3).box(1.5, .09, .32, "#a5753f", -4.6, .5, 1.82);
  /* terracotta olive oil amphorae & stacked firewood beside the quinta */
  a.cyl(.18, .26, .68, 8, "#c26a44", -3.2, .34, 2.15).cyl(.13, .19, .2, 8, "#c26a44", -3.2, .74, 2.15).cyl(.14, .21, .52, 8, "#b25d3a", -2.75, .26, 2.28);
  for (let k = 0; k < 5; k++) a.cyl(.09, .09, .75, 6, k % 2 ? "#7a5634" : "#8e663f", -3.55 + (k % 3) * .19, .14 + Math.floor(k / 3) * .16, -1.6, 0, Math.PI / 2);
  return t.meshes();
}
export function stable() { const p = new Pile(); p.box(6, .16, 3.4, "#b89d6c", 0, .06, 0); for (const x of [-2.9, 0, 2.9]) for (const z of [-1.5, 1.5]) p.box(.22, 2.95, .22, "#7a5634", x, 1.48, z); p.box(6, 1.5, .14, "#a5753f", 0, .8, -1.55).box(.14, 1.1, 3, "#a5753f", -2.95, .6, 0).box(.14, 1.1, 3, "#a5753f", 2.95, .6, 0).box(6.2, .16, .16, "#7a5634", 0, 2.9, 1.5).roof(6.8, 1.18, 4.2, "#b35a38", 0, 2.95, 0).crest(6.8, 1.18, 4.2, 0, 2.95, 0).box(1.6, .5, .6, "#8a6a42", -1.5, .4, -1.1).ball(.5, "#e0c25a", -1.5, .7, -1.1, 1.5, .6, .7).ball(.6, "#e0c25a", 3.9, .4, .6, 1, .8, 1).cyl(.32, .28, .65, 8, "#6e5236", -3.45, .33, 1.1).cyl(.3, .3, .05, 8, "#72a6b8", -3.45, .62, 1.1); return mesh(p); }
export function shed() { const p = new Pile(); p.box(5.6, .12, 3.6, "#b4ab98", 0, .05, 0).box(5.4, 2.6, .16, "#9a9a92", 0, 1.3, -1.7).box(.16, 2.6, 3.4, "#9a9a92", -2.7, 1.3, 0).box(.16, 2.6, 3.4, "#9a9a92", 2.7, 1.3, 0).box(5.9, .18, 4.1, "#7c8a90", 0, 2.76, 0, 0, .1).cyl(.4, .4, 1.1, 10, "#a8432f", -2, .55, -1).cyl(.38, .38, 1.05, 10, "#3f6d9a", -1.15, .53, -1.05).box(.9, .7, .9, "#c49a5e", 1.8, .35, -1).box(.7, .55, .7, "#b4864b", 1.75, .96, -1.05, .2); return mesh(p); }
export function mill() { const t = new Town(); t.house(0, 0, 0, 0, 7.5, 4.4, 5, { trim: "#5e8a5a", wall: "#e9dfca", dx: 1 }); t.a.at(0, 0, 0).cyl(.55, .75, 5.2, 8, "#b9785a", -2.6, 4.4, -1).box(3, .14, 2.4, "#8a6a42", 1, 2.5, 3.6).cyl(.1, .1, 2.5, 5, "#7a5634", 2.3, 1.2, 4.6).cyl(.1, .1, 2.5, 5, "#7a5634", -.3, 1.2, 4.6); const g = t.meshes(), w = new T.Group(); w.position.set(-4.4, 1.9, 0); const q = new Pile().cyl(.25, .25, .9, 8, "#5a4326", 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; q.add(new T.BoxGeometry(.8, .14, 2.3), "#8a6a42", 0, Math.sin(a) * 1.15, -Math.cos(a) * 1.15, a).add(new T.BoxGeometry(.9, .5, .1), "#a5753f", 0, Math.sin(a) * 2.2, -Math.cos(a) * 2.2, a); } w.add(mesh(q, .04)); g.add(w); g.userData.turn = w; return g; }
export function coop() { const t = new Town(), a = t.a; a.box(11, 4.6, 6, "#e4ddcd", 0, 1.4, 0); for (let i = 0; i < 4; i++) a.at(-4.1 + i * 2.74, 0, 0, Math.PI / 2).roof(6.2, 1.2, 2.74, "#8c9aa0", 0, 3.7, 0); a.at(0, 0, 0).box(2.4, 2.6, .1, "#5e8a5a", -2.5, 1.3, 3.03).box(2.4, 2.6, .1, "#5e8a5a", 1.4, 1.3, 3.03).box(7, .8, .14, "#5e8a5a", 0, 3.2, 3.08); for (let i = 0; i < 3; i++) a.cyl(.95, .95, 4.4, 12, "#cfd3d2", 6.9, 2.2, -2 + i * 2.1).add(new T.ConeGeometry(1, .7, 12), "#aab2b2", 6.9, 4.75, -2 + i * 2.1); for (let i = 0; i < 4; i++) t.win(3.2 + i * .6, 1.5, 3.03, .4, .7); return t.meshes(); }
export function ownpress() { const t = new Town(), a = t.a; a.box(7, 4.2, 4.6, "#ece4d4", 0, 1.2, 0).box(7.5, .22, 5.2, "#5c6a58", 0, 3.45, 0, 0, .06).box(2.8, 2.4, .1, "#33424f", -1, 1.2, 2.33); for (let i = 0; i < 3; i++) a.cyl(.6, .6, 2.5, 12, "#cfd3d2", 4.5, 1.35, -1.4 + i * 1.4).add(new T.ConeGeometry(.62, .4, 12), "#aab2b2", 4.5, 2.8, -1.4 + i * 1.4); t.win(1.9, 1.7, 2.33, 1.2, 1); return t.meshes(); }
export function site() { const p = new Pile(); p.box(7, .2, 4.6, "#b7ab93", 0, .1, 0).box(.12, 1, .12, "#8a6a42", -3.4, .5, 2.2).box(.12, 1, .12, "#8a6a42", 3.4, .5, 2.2).box(.12, 1, .12, "#8a6a42", 3.4, .5, -2.2).box(.12, 1, .12, "#8a6a42", -3.4, .5, -2.2).box(6.8, .06, .06, "#c8703a", 0, .9, 2.2).box(6.8, .06, .06, "#c8703a", 0, .9, -2.2); return mesh(p); }
export function church() { const t = new Town(), a = t.a; t.house(0, 0, 0, 0, 5.4, 5.6, 9.4, { trim: "#d9a441", rh: 2.1, chimney: 0, roof: TILE, balcony: 0, shut: 0 }); a.at(0, 0, 0).box(1.9, 2.4, .28, "#d5cab2", 0, 1.2, 4.72).board(2.8, 1.4, 2.1, .3, "#7a4a2a", 0, 1.05, 4.74).box(2.4, .22, .65, "#cfc4b0", 0, .11, 5.05).cyl(.68, .68, .12, 28, "#d5cab2", 0, 3.7, 4.72, Math.PI / 2).cyl(.50, .50, .13, 24, "#26323c", 0, 3.7, 4.735, Math.PI / 2).add(new T.TorusGeometry(.53, .075, 8, 28), "#cfc4ac", 0, 3.7, 4.79).add(new T.TorusGeometry(.20, .025, 6, 18), "#cfc4ac", 0, 3.7, 4.81).box(2.5, 9.6, 2.5, WALL, -3.5, 3.8, 3.5).box(2.74, .32, 2.74, "#d9a441", -3.5, 8.6, 3.5).box(2.68, .22, 2.68, "#d5cab2", -3.5, 5.8, 3.5).add(new T.ConeGeometry(1.78, 2.7, 4), "#5f7f8c", -3.5, 10.0, 3.5, 0, Math.PI / 4).box(.1, 1.1, .1, "#5a4326", -3.5, 11.7, 3.5).box(.56, .1, .1, "#5a4326", -3.5, 11.9, 3.5).box(.85, 1.25, .14, "#2d2a26", -3.5, 7.3, 4.76).add(new T.LatheGeometry([[0, .36], [.10, .35], [.17, .28], [.20, .12], [.235, -.08], [.30, -.20], [.34, -.26], [.32, -.27], [.27, -.20], [0, -.12]].map(q => new T.Vector2(...q)), 20), "#8a6d35", -3.5, 7.22, 4.80).ball(.06, "#3a3227", -3.5, 6.95, 4.80).box(.72, .07, .07, "#5a4326", -3.5, 7.62, 4.80); for (let i = 0; i < 6; i++) { const e = i * Math.PI / 3; a.box(.035, .31, .05, "#cfc4ac", Math.sin(e) * .345, 3.7 + Math.cos(e) * .345, 4.81, 0, 0, -e); } for (const [x, y, w, h] of [[-3.98, 7.3, .12, 1.4], [-3.02, 7.3, .12, 1.4], [-3.5, 7.98, 1.08, .12], [-3.5, 6.62, 1.12, .12]]) a.box(w, h, .2, "#d5cab2", x, y, 4.78); return t.meshes(); }
export function stall(g) {
  /* 45 exact individual bottles matching the stall's 45-bottle capacity 1-to-1 */
  const slots = []; for (let row = 0; row < 3; row++) for (let col = 0; col < 15; col++) slots.push([-1.54 + col * .22, 1.15, .12 + row * .26, .82]);
  const bRack = bottleRack(slots, []); g.add(bRack.g); g.userData.bottles = bRack; return g; }
export function market() { const t = new Town(), a = t.a; a.box(12, 4.4, 7, "#efeae0", 0, 1.2, 0).box(12.4, .5, 7.4, "#c9382b", 0, 3.6, 0).box(5, 2.2, .1, "#2d3e4a", 1, 1.1, 3.53).box(6, .14, 1.8, "#c9382b", 1, 2.6, 4.3); for (let i = 0; i < 4; i++) t.win(-.6 + i * 1.1, 1.15, 3.56, .9, 1.7); a.at(0, 0, 0).box(.14, 7, .14, "#7c8a90", -7, 3.5, 4).box(.14, 7, .14, "#7c8a90", -5.2, 3.5, 4); return t.meshes(); }
/* the sales board by the crates: slate in a wooden frame, written with chalk. set(rows) writes it again, only when something changed */
export function salesBoard() {
  const p = new Pile(), W = 2.5, H = 1.5, y = 1.55; for (const x of [-1, 1]) p.box(.11, 2.45, .11, "#7a5a38", x * (W / 2 + .05), 1.22, 0); p.box(W + .3, .1, .13, "#8a6842", 0, y + H / 2 + .05, 0).box(W + .1, .1, .13, "#8a6842", 0, y - H / 2 - .05, 0).box(W, H, .04, "#2c3431", 0, y, -.02).box(W + .4, .05, .2, "#8a6842", 0, 2.5, 0);
  const g = new T.Group(), c = document.createElement("canvas"); c.width = 1000; c.height = 600; const x = c.getContext("2d"), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: t, roughness: .95 })); m.position.set(0, y, .012); m.receiveShadow = true; g.add(mesh(p), m); let was = "";
  g.userData.set = rows => { const k = JSON.stringify(rows); if (k === was) return; was = k; x.fillStyle = "#2c3431"; x.fillRect(0, 0, 1000, 600); x.textBaseline = "middle"; const at = [40, 520, 730, 960], put = (r, y, f, col) => { x.fillStyle = col; x.font = f; r.forEach((q, i) => { x.textAlign = i ? "right" : "left"; x.fillText(q, at[i], y); }); }; put(["Azeite", "shelf", "wanted", "price"], 62, "italic 40px Georgia, serif", "#d9c98f"); x.strokeStyle = "#cfd2c6"; x.lineWidth = 3; x.beginPath(); x.moveTo(36, 104); x.lineTo(964, 101); x.stroke(); rows.forEach((r, i) => put(r, 168 + i * 118, `700 ${r[0].length > 9 ? 56 : 62}px Georgia, serif`, "#f1efe4")); t.needsUpdate = true; };
  return g;
}
/* signs have no light of their own reckoned: all share this colour, which world.js dims as it gets dark, or at night they were white and nobody could read them */
export const SIGN = new T.Color(1, 1, 1);
export function sign(txt, w, h, bg, fg) { const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; let s = c.height * .62; x.font = `700 ${s}px Georgia, serif`; const m = x.measureText(txt).width; if (m > 460) { s *= 460 / m; x.font = `700 ${s}px Georgia, serif`; } x.fillText(txt, 256, c.height * .53); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const mt = new T.MeshBasicMaterial({ map: t }); mt.color = SIGN; return new T.Mesh(new T.PlaneGeometry(w, h), mt); }
export function boat() {
  const p = new Pile(), n = 8; for (let i = 0; i < n; i++) { const a = -3.4 + i * 6.8 / n, b = a + 6.8 / n, w = u => .95 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u) / 3.8, 2.4))), k = u => .1 + Math.pow(Math.abs(u) / 3.4, 3) * .9; for (const s of [-1, 1]) p.tri([[a, k(a) - .5, s * w(a) * .5], [b, k(b) - .5, s * w(b) * .5], [b, k(b) + .4, s * w(b)]], "#6b4a2c").tri([[a, k(a) - .5, s * w(a) * .5], [b, k(b) + .4, s * w(b)], [a, k(a) + .4, s * w(a)]], "#7a5634"); p.tri([[a, .25, -w(a)], [b, .25, -w(b)], [b, .25, w(b)]], "#a5753f").tri([[a, .25, -w(a)], [b, .25, w(b)], [a, .25, w(a)]], "#a5753f"); } p.cyl(.07, .09, 4.6, 6, "#8a6a42", .3, 2.4, 0).box(.05, 2.4, 2.6, "#f3ead6", .42, 3.1, 0).box(.1, .1, 2.9, "#8a6a42", .36, 4.35, 0); for (let i = 0; i < 4; i++) p.cyl(.28, .28, .8, 8, "#a5753f", -1.9 + i * .62, .55, 0, Math.PI / 2);
  const g = new T.Group(); g.add(mesh(p, .05, true, toon2));
  const wk = new T.Mesh(new T.RingGeometry(1.1, 1.38, 20), new T.MeshBasicMaterial({ color: "#eef6f4", transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false }));
  wk.rotation.x = -Math.PI / 2; wk.scale.set(2.8, 1, 1.15); wk.position.y = .04; g.add(wk); g.userData.wake = wk; return g;
}
/* rustic stone Douro water well & wooden crossroads signpost */
export function well() {
  const p = new Pile();
  p.cyl(.86, .94, .92, 12, "#b7ab94", 0, .46, 0).cyl(.76, .76, .08, 12, "#4d7d90", 0, .74, 0)
   .box(.12, 1.55, .12, "#7a5634", -.76, 1.68, 0).box(.12, 1.55, .12, "#7a5634", .76, 1.68, 0)
   .cyl(.06, .06, 1.55, 6, "#8a6a42", 0, 1.72, 0, 0, Math.PI / 2).cyl(.015, .015, .85, 4, "#d2c29d", 0, 1.28, 0)
   .cyl(.18, .14, .28, 8, "#8a6a42", 0, .92, 0)
   .roof(2.1, .68, 1.55, "#c4643f", 0, 2.38, 0);
  return mesh(p, .035);
}
export function signpost(boards) {
  const g = new T.Group(), p = new Pile(); /* the post is thinner than the boards, or it stands in front of the first letter */ p.cyl(.062, .066, 2.75, 6, "#7a5634", 0, 1.37, 0);
  boards.forEach(([txt, y, ry], i) => {
    const bw = 1.65, bh = .36;
    p.at(0, y, 0, ry).box(bw, bh, .15, "#e8dcc0", .52, 0, 0);
    const s1 = sign(txt, bw - .1, bh - .06, "#efe5cd", "#3b2c20"); s1.position.set(Math.cos(ry) * .52 + Math.sin(ry) * .079, y, -Math.sin(ry) * .52 + Math.cos(ry) * .079); s1.rotation.y = ry; g.add(s1);
    const s2 = sign(txt, bw - .1, bh - .06, "#efe5cd", "#3b2c20"); s2.position.set(Math.cos(ry) * .52 - Math.sin(ry) * .079, y, -Math.sin(ry) * .52 - Math.cos(ry) * .079); s2.rotation.y = ry + Math.PI; g.add(s2);
  });
  p.at(0, 0, 0); g.add(mesh(p, .02)); return g;
}
const lot = (x, z) => Math.floor(h2(Math.round(x * 3), Math.round(z * 3)) * 9999);
export function cypress(p, x, y, z, s) {
  const id = lot(x, z), H = 6.1 * s, W = .62 * s; p.cyl(.09 * s, .15 * s, 1.1 * s, 6, "#6b5a49", x, y + .5 * s, z);
  p.cyl(W * .12, W * .55, H * .68, 8, "#1d2a18", x, y + .5 * s + H * .48, z).cyl(W * .55, W * .10, H * .13, 8, "#1d2a18", x, y + .5 * s + H * .075, z);
  for (let i = 0; i < 150; i++) { const f = (i + .5) / 150, a = i * 2.39996 + id, r = W * Math.pow(Math.sin(Math.PI * Math.pow(.06 + f * .94, .62)), .8) * (.72 + .3 * h2(i, id)), X = Math.cos(a), Z = Math.sin(a), v = .6 + .55 * h2(i, id + 3); p.leaf(LEAF.cypress, C.set("#4b5f3c").multiplyScalar(v).getHex(), x + X * r * .55, y + .45 * s + f * H * .97, z + Z * r * .55, [X * .42, 1, Z * .42], s * (.62 + .3 * h2(i, id + 5)), [X, .3, Z], (h2(i, id + 7) - .5) * .9, .8); }
}
export function pine(p, x, y, z, s) {
  /* a stone pine: bare leaning trunk, a few limbs, a wide flat crown */
  const id = lot(x, z), r = i => h2(i, id + 11), lean = (r(1) - .5) * .5 * s, le2 = (r(2) - .5) * .5 * s, H = (3.4 + 1.3 * r(3)) * s, B = "#6f5845", seg = (a, b, r0, r1) => { const d = V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), g = new T.CylinderGeometry(r1, r0, l * 1.03, 6, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V2.set(0, 1, 0), d.normalize())); p.add(g, B, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
  const at = f => [x + lean * f * f, y - .2 + H * f, z + le2 * f * f]; for (let i = 0; i < 4; i++) seg(at(i / 4), at((i + 1) / 4), (.21 - .03 * i) * s, (.18 - .03 * i) * s); const t = at(.86), n = 5; const top = at(1);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(4) * 6, d = (1.15 + .5 * r(i + 20)) * s, e = [t[0] + Math.cos(a) * d, top[1] + (.25 + .3 * r(i + 30)) * s, t[2] + Math.sin(a) * d]; seg(t, e, .075 * s, .04 * s); p.crown(LEAF.pine, ["#4f5645", "#495041", "#575d4b"][i % 3], e[0], e[1] + .1 * s, e[2], 1.05 * s, .52 * s, 1.05 * s, 42, .80 * s, -.25, id + i); }
  p.crown(LEAF.pine, "#555c49", top[0], top[1] + .5 * s, top[2], 1.3 * s, .62 * s, 1.3 * s, 56, .84 * s, -.2, id + 9);
}
/* a bush, or the crown of a small tree when it hangs higher */
export function bush(p, x, y, z, s, c) {
  const id = lot(x, z), k = id % 3 ? LEAF.shrub : LEAF.broad, r = i => h2(i, id + 21); /* one big dome and two smaller ones that lean on it, of many small twigs */
  p.crown(k, c, x, y + .40 * s, z, .66 * s, .56 * s, .66 * s, 58, .40 * s, -.5, id);
  for (const i of [0, 1]) { const a = r(i) * 6.28, d = (.42 + .2 * r(i + 2)) * s, q = (.40 + .22 * r(i + 4)) * s; p.crown(k, c, x + Math.cos(a) * d, y + q * .5, z + Math.sin(a) * d, q, q * .9, q, 24, .36 * s, -.5, id + i + 1); }
}
export function boulder(p, x, y, z, s) {
  const cols = ["#a89878", "#8d7c5e", "#b8a683"];
  const rough = (r, k) => { const g = new T.IcosahedronGeometry(r, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), f = .78 + .42 * h2(Math.round(X / r * 7) * 13 + Math.round(Y / r * 7) * 31 + k, Math.round(Z / r * 7) + Math.round(x * 3)); a.setXYZ(i, X * f * 1.1, Y * f * .85, Z * f); } return g; };
  p.add(rough(.75 * s, 1), cols[Math.abs(Math.round(x + z)) % 3], x, y + .28 * s, z, .2, h2(x, z) * 6, .15, .24);
  if (s > 1.1) p.add(rough(.46 * s, 2), cols[(Math.abs(Math.round(x)) + 1) % 3], x + .55 * s, y + .16 * s, z + .32 * s, -.1, h2(z, x) * 6, .2, .22);
}
