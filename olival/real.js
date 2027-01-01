/* Olival: what makes the valley look real. Surfaces worked out once at the start, leaves, the sky, and the light with its three rings of shadows.
   models.js makes the materials from this, world.js the light and the plants. The surfaces of the harvest (harvest/tex.js) are used here too. */
import * as T from "./three.full.js?v=452";
import { surface as made, litter, pass } from "./harvest/tex.js?h=169";

/* ---- light. Three directional lights stand in the scene: the first one shines, the other two only bring their shadow map, one ring around the other.
   A dot asks the innermost ring it lies in. Scenes with fewer lights (the harvest, the small pictures) are not touched by this ---- */
export const RINGS = 3;
/* a big shadow map, drawn a little at a time: every picture adds some of the things that throw shadows to a second map, and once all of them are on it the two change places.
   three.js draws all of a map at once, so this steps in where it begins (getFrameExtents) and where it says that it is done (needsUpdate = false). Which part a thing belongs to is a layer of its own that only the shadow camera looks at */
export function inParts(r, scene, sh, parts, small) {
  const FIRST = 2, own = Math.min(parts, 29), clear = r.clear, front = { map: null, m: new T.Matrix4() }; let part = -1, back = null, wants = true, keep = false, inside = false;
  r.clear = function (...a) { if (keep) { keep = false; return; } return clear.apply(this, a); };
  const deal = () => { const l = []; let sum = 0; scene.traverseVisible(o => { o.layers.mask &= 3; if (!(o.layers.mask & 1) || !o.castShadow || !o.geometry || o.frustumCulled && small(o)) return; const g = o.geometry, c = 6e3 + (g.index || g.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1); sum += c; l.push(o, c); }); let at = 0; for (let i = 0; i < l.length; i += 2) { l[i].layers.enable(FIRST + Math.min(own - 1, Math.floor((at + l[i + 1] / 2) / sum * own))); at += l[i + 1]; } };
  const extents = sh.getFrameExtents; sh.getFrameExtents = function () { if (part >= 0 && !inside) { inside = true; front.map = sh.map; front.m.copy(sh.matrix); sh.map = back; keep = part > 0; sh.camera.layers.set(FIRST + part); } return extents.call(this); };
  Object.defineProperty(sh, "needsUpdate", { get: () => wants, set(v) { wants = v; if (v || !inside) return; inside = keep = false; sh.camera.layers.set(0); if (++part >= own) { back = front.map; part = -1; } else { back = sh.map; sh.map = front.map; sh.matrix.copy(front.m); } } });
  return { get busy() { return part >= 0; }, begin(whole) { part = whole || !sh.map ? -1 : 0; if (part === 0) deal(); }, drop() { if (back) { back.dispose(); back = null; } part = -1; } };
}
{ const C = T.ShaderChunk, put = (k, a, b) => { if (C[k].includes(b)) return; if (!C[k].includes(a)) throw new Error("three.js piece missing: " + k); C[k] = C[k].replace(a, b); };
  put("shadowmap_pars_fragment", "#if NUM_SUN_LIGHT_SHADOWS > 0\n\t\tfloat getSunShadow(", `#if NUM_DIR_LIGHT_SHADOWS > 2 && defined( SHADOWMAP_TYPE_PCF )
	/* Soft shadows (Samuel, 29 December 2026: they were "very blocky"). The looks lie between the dots of the map, and where and how much each counts depends on where in its dot a point lies (Castano's tent filter): four looks are a smooth edge three dots wide, nine are five wide. The steps of the map cannot be seen any more, at the same price */
	float ring( sampler2DShadow m, vec2 size, float bias, float soft, vec3 p ) {
		p.z += bias; vec2 u = p.xy * size, b = floor( u + .5 ), f = u + .5 - b; b -= .5;
		/* hard, soft or very soft: the settings say it (options.js), as the radius of the first lamp */ if( soft < .5 ) return texture( m, p );
		if( soft > 1.2 ) { vec3 wx = vec3( 4. - 3. * f.x, 7., 1. + 3. * f.x ), wy = vec3( 4. - 3. * f.y, 7., 1. + 3. * f.y ), x = vec3( ( 3. - 2. * f.x ) / wx.x - 2., ( 3. + f.x ) / 7., f.x / wx.z + 2. ), y = vec3( ( 3. - 2. * f.y ) / wy.x - 2., ( 3. + f.y ) / 7., f.y / wy.z + 2. ); x = ( x + b.x ) / size.x; y = ( y + b.y ) / size.y;
			return ( wy.x * ( wx.x * texture( m, vec3( x.x, y.x, p.z ) ) + wx.y * texture( m, vec3( x.y, y.x, p.z ) ) + wx.z * texture( m, vec3( x.z, y.x, p.z ) ) ) + wy.y * ( wx.x * texture( m, vec3( x.x, y.y, p.z ) ) + wx.y * texture( m, vec3( x.y, y.y, p.z ) ) + wx.z * texture( m, vec3( x.z, y.y, p.z ) ) ) + wy.z * ( wx.x * texture( m, vec3( x.x, y.z, p.z ) ) + wx.y * texture( m, vec3( x.y, y.z, p.z ) ) + wx.z * texture( m, vec3( x.z, y.z, p.z ) ) ) ) / 144.; }
		vec2 w0 = 3. - 2. * f, w1 = 1. + 2. * f, a = ( ( 2. - f ) / w0 - 1. + b ) / size, c = ( f / w1 + 1. + b ) / size;
		return ( w0.y * ( w0.x * texture( m, vec3( a, p.z ) ) + w1.x * texture( m, vec3( c.x, a.y, p.z ) ) ) + w1.y * ( w0.x * texture( m, vec3( a.x, c.y, p.z ) ) + w1.x * texture( m, vec3( c, p.z ) ) ) ) / 16.;
	}
	float inside( vec3 p ) { vec2 e = abs( p.xy - .5 ); /* a wide seam, or you see the sharp ring sweep over the ground while you walk */ return p.z > 1. ? 0. : 1. - smoothstep( .36, .49, max( e.x, e.y ) ); }
	float rings() {
		vec3 a = vDirectionalShadowCoord[ 0 ].xyz, b = vDirectionalShadowCoord[ 1 ].xyz, c = vDirectionalShadowCoord[ 2 ].xyz; float s = 1., i = inside( c ), hw = directionalLightShadows[ 0 ].shadowRadius, h1 = min( hw, 1. );
		float ka = inside( a ), kb = inside( b );
		if ( i > 0. && kb < 1. && ka < 1. ) s = mix( 1., ring( directionalShadowMap[ 2 ], directionalLightShadows[ 2 ].shadowMapSize, directionalLightShadows[ 2 ].shadowBias, h1, c ), i );
		if ( kb > 0. && ka < 1. ) s = mix( s, ring( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, h1, b ), kb );
		if ( ka > 0. ) s = mix( s, ring( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, hw, a ), ka );
		return s;
	}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(`);
  const L = "lights_fragment_begin", a0 = "directionalLightShadow = directionalLightShadows[ i ];\n", i0 = C[L].indexOf(a0), i1 = C[L].indexOf("#endif", i0); if (i0 < 0 || i1 < 0) throw new Error("three.js piece missing: " + L);
  if (!C[L].includes("rings()")) C[L] = C[L].slice(0, i0) + `#if NUM_DIR_LIGHT_SHADOWS > 2
			#if UNROLLED_LOOP_INDEX == 0
			directLight.color *= receiveShadow ? rings() : 1.0; lampOne = directLight;
			#else
			directLight.color *= 0.;
			#endif
		#else
		` + C[L].slice(i0, i1) + "#endif\n\t\t" + C[L].slice(i1);
  /* the harvest's leaves and net ask after all lamps for the light of the last one: that has to be the sun, not one of the two that only bring shadows */
  if (!C[L].includes("lampOne;")) { C[L] = "IncidentLight lampOne;\n" + C[L]; const e = C[L].indexOf("#pragma unroll_loop_end", C[L].indexOf("lampOne = directLight")); C[L] = C[L].slice(0, e) + "#pragma unroll_loop_end\n\t#if NUM_DIR_LIGHT_SHADOWS > 2\n\tdirectLight = lampOne;\n\t#endif" + C[L].slice(e + 23); }
  /* the lamps after the first only bring their shadow maps, and the lamp of the sky is out: whoever still worked out their shine paid for four suns at every dot of the picture */
  if (!C[L].includes("/*SUN*/")) { const a = C[L].indexOf("\t\tRE_Direct( directLight", C[L].indexOf("lampOne = directLight")), b = C[L].indexOf(";", a) + 1; if (a < 0) throw new Error("three.js piece missing: RE_Direct"); C[L] = C[L].slice(0, a) + "\t\t#if NUM_DIR_LIGHT_SHADOWS < 3 || UNROLLED_LOOP_INDEX == 0\n/*SUN*/" + C[L].slice(a, b) + "\n\t\t#endif" + C[L].slice(b); }
  /* nothing to mirror while the sky gives no light of its own (Advanced, "Light from the sky"), and nothing to work out where the sun does not reach: the very same picture */
  put("lights_fragment_end", "#if defined( RE_IndirectSpecular )", "#if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )"); put("lights_physical_pars_fragment", "vec3 irradiance = dotNL * directLight.color;\n", "if( dotNL * ( directLight.color.r + directLight.color.g + directLight.color.b ) <= 0. ) return;\n\tvec3 irradiance = dotNL * directLight.color;\n");
  /* what is not metal (nearly everything): the same light with one number for the shine instead of three colours, and without the two roots for its own shadow (Hammon). Nothing of it can be seen */
  put("lights_physical_pars_fragment", "vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );", `#if ! defined( IOR ) && ! defined( USE_RETROREFLECTION )
	if( material.metalness <= 0. ) { vec3 hv = normalize( directLight.direction + geometryViewDir ); float nh = saturate( dot( geometryNormal, hv ) ), vh = saturate( dot( geometryViewDir, hv ) ), nv = saturate( dot( geometryNormal, geometryViewDir ) ), ar = material.roughness * material.roughness, a2 = ar * ar, dd = nh * nh * ( a2 - 1. ) + 1., fr = .04 + .96 * exp2( ( - 5.55473 * vh - 6.98316 ) * vh );
		reflectedLight.directSpecular += irradiance * ( fr * RECIPROCAL_PI * a2 / ( dd * dd ) * .5 / max( mix( 2. * dotNL * nv, dotNL + nv, ar ), 1e-4 ) ) * material.multiScatteringCompensation; reflectedLight.directDiffuse += irradiance * RECIPROCAL_PI * material.diffuseContribution * ( 1. - fr ); return; }
	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );`);
  put("lights_physical_pars_fragment", "vec3 singleScattering = vec3( 0.0 );\n", `#if ! defined( IOR ) && ! defined( USE_DIFFUSE_ROUGHNESS )
	if( material.metalness <= 0. ) { float e1 = .04 * material.dfg.x + material.dfg.y, m1 = 1. - material.dfg.x - material.dfg.y; reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * material.diffuseContribution * ( 1. - e1 - e1 * .085714 * m1 / ( 1. - m1 * .085714 ) ); return; }
	#endif
	vec3 singleScattering = vec3( 0.0 );\n`);
  /* a tablet or a phone: what is not smooth mirrors the sky as one soft light, which is known already. Looking it up a second and third time for every dot of the picture cost as much as the rest of the light together */
  if (matchMedia("(pointer: coarse)").matches) { put("lights_fragment_maps", "irradiance += getIBLIrradiance( geometryNormal );", "vec3 skyLit = getIBLIrradiance( geometryNormal ); irradiance += skyLit;"); put("lights_fragment_maps", "vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );", "vec3 iblRadiance = material.roughness > .39 ? skyLit * RECIPROCAL_PI : getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );"); 
    /* and what is really dull (earth, plaster, tiles, bark) has no shine at all: one light from the sun, one from the sky */
    const K = "lights_physical_pars_fragment", D = "const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {", from = C[K].indexOf("void RE_IndirectSpecular_Physical("), at = C[K].indexOf(D, from); if (at < 0) throw new Error("three.js piece missing: " + K); if (!C[K].includes("/*DULL*/")) C[K] = C[K].slice(0, at + D.length) + "\n/*DULL*/ if( material.roughness > .75 ) return;" + C[K].slice(at + D.length);
    put(K, "vec3 irradiance = dotNL * directLight.color;\n", "vec3 irradiance = dotNL * directLight.color;\n\tif( material.roughness > .75 ) { reflectedLight.directDiffuse += irradiance * RECIPROCAL_PI * ( material.diffuseContribution + .02 ); return; }\n");
    put("lights_fragment_begin", "material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;", "material.dfg = material.roughness > .75 ? vec2( .5, .012 ) : textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;"); }
  /* haze: worked out in light, before the picture is turned into colours of the screen. fogFar is the distance at which about two thirds of a thing are gone */
  put("opaque_fragment", "gl_FragColor = vec4( outgoingLight, diffuseColor.a );", `#if defined( USE_FOG ) && ! defined( FOG_EXP2 )
	{ float hz = ( fogFar < 0. ? .62 : 1. ) * ( 1. - exp( - pow( max( 0., vFogDepth - fogNear ) / abs( fogFar ), 1.25 ) ) ); /* below 0 = light fog, which never hides a thing wholly */
	outgoingLight = mix( outgoingLight, pow( fogColor, vec3( 2.2 ) ), hz ); }
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  C.fog_fragment = "#if defined( USE_FOG ) && defined( FOG_EXP2 )\n float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth ); gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );\n#endif";
}

/* ---- surfaces. Each is a pair: colour with the height in alpha, and the direction of the little bumps. They are read back from the graphics chip, because the small pictures of people and things are drawn by other canvases ---- */
const slot = () => ({ value: null }), blank = (r, g, b, a) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
export const TX = {}; for (const k of ["dirt", "turf", "rock", "bark", "wood", "bush", "plaster", "sett"]) { TX[k] = slot(); TX[k].value = blank(90, 80, 60, 128); TX[k + "N"] = slot(); TX[k + "N"].value = blank(128, 128, 255, 128); } for (const k of ["dirtQ", "turfQ", "rockQ"]) { TX[k] = slot(); TX[k].value = blank(128, 128, 128, 128); }
export const ATLAS = slot(); ATLAS.value = blank(128, 128, 128, 255);
const LIB = `varying vec2 vUv; uniform vec2 px;
float h1(vec2 p){ p = fract(p * vec2(.1031,.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n(vec2 p, vec2 P){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+vec2(1,1),P)),f.x),f.y); }
float fb(vec2 p, vec2 P){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p,P); p*=2.; P*=2.; a*=.5; } return s; }
float rg(vec2 p, vec2 P){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*(1.-abs(2.*n(p,P)-1.)); p*=2.; P*=2.; a*=.5; } return s; }
vec4 cell(vec2 p, vec2 P){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; vec2 id=vec2(0); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), k=mod(i+g,P), o=.5+.62*(h22(k)-.5); float d=length(g+o-f); if(d<a){ b=a; a=d; id=k; } else if(d<b) b=d; } return vec4(a,b,h1(id+7.7),h1(id+3.1)); }
`;
const MADE = {
  /* lime plaster, painted over many times: the brush, patches where it has come off, fine cracks, rain. Grey in the middle, the paint comes from the thing itself */
  plaster: `void main(){ vec2 u=vUv; float a=fb(u*4.,vec2(4)), b=fb(u*17.+3.,vec2(17)), f=fb(u*70.,vec2(70)), t=fb(vec2(u.x*22.,u.y*3.),vec2(22,3)); float cr=smoothstep(.90,.965,rg(u*4.+a*.8,vec2(4)))*smoothstep(.45,.6,fb(u*3.+9.,vec2(3)));
    float off=smoothstep(.675,.70,a*.62+b*.30+f*.10); float h=.6+.16*b+.10*f-.30*cr-.34*off+.1*off*f; float v=.50+.10*(a-.5)+.07*(b-.5)+.05*(f-.5)-.035*smoothstep(.45,.75,t); vec3 c=vec3(v); c*=mix(vec3(1.),vec3(.98,.965,.93),smoothstep(.4,.7,t)); c=mix(c,vec3(.40,.345,.27)*(.8+.5*f),off*.75); c*=1.-.45*cr; gl_FragColor=vec4(c,h); }`,
  /* granite setts: hand-cut, no two alike, sand and a little moss between them */
  sett: `void main(){ vec2 u=vUv, p=u*vec2(12.); float row=floor(p.y); p.x+=mod(row,2.)*.5+.12*(h1(vec2(row,4.))-.5); vec2 id=vec2(mod(floor(p.x),12.),row), f=fract(p)-.5; vec2 r=h22(id+3.); f=mat2(1.,(r.x-.5)*.16,-(r.x-.5)*.16,1.)*f; vec2 hs=vec2(.445-.05*r.y,.44-.05*r.x); float wob=(n(u*96.,vec2(96))-.5)*.055+(n(u*40.,vec2(40))-.5)*.05; vec2 e=abs(f)-hs+.13; float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.13+wob;
    float top=smoothstep(.035,-.05,d), g=fb(u*60.,vec2(60)), g2=n(u*260.,vec2(260)); float k=h1(id+9.); vec3 st=mix(vec3(.225,.215,.20),vec3(.40,.375,.33),k); st=mix(st,vec3(.34,.27,.19),step(.82,h1(id+5.))*.6); st*=.72+.35*g+.28*g2; vec3 jo=mix(vec3(.13,.105,.07),vec3(.085,.10,.04),smoothstep(.45,.62,fb(u*5.,vec2(5)))); jo*=.7+.6*n(u*200.,vec2(200)); float h=mix(.12+.1*g,.62+.12*h1(id+1.)+.10*g+.06*g2+(f.x*(r.x-.5)+f.y*(r.y-.5))*.5,top); gl_FragColor=vec4(mix(jo,st,top),h); }`
};
const NRM = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec2 g=vec2(0); for(int i=1;i<=2;i++){ vec2 e=px*float(i); g+=vec2(texture2D(t,vUv-vec2(e.x,0)).a-texture2D(t,vUv+vec2(e.x,0)).a, texture2D(t,vUv-vec2(0,e.y)).a-texture2D(t,vUv+vec2(0,e.y)).a)/float(i); } vec3 m=normalize(vec3(g*k,1.)); gl_FragColor=vec4(m*.5+.5, texture2D(t,vUv).a); }`;
let ready = false;
/* works all surfaces out. Has to run once before the first picture */
export function prepare(R, small) {
  if (ready) return; ready = true; const S = small ? 512 : 1024;
  const back = (rt, w, h) => { const d = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, d); const t = new T.DataTexture(d, w, h); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; return t; };
  const own = (kind, w, k) => { const px = new T.Vector2(1 / w, 1 / w), a = pass(R, LIB + MADE[kind], { px: { value: px } }, w, w), b = pass(R, NRM, { t: { value: a.texture }, px: { value: px }, k: { value: k } }, w, w); return [a, b]; };
  /* the blotches that would show the repeat are taken out of the earth once, here; its grain stays */
  const even = (d, w) => { const C = 12, s = new Float64Array(C * C * 4), M = [29.3, 19.1, 12]; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const k = (Math.floor(y * C / w) * C + Math.floor(x * C / w)) * 4, i = (y * w + x) * 4; s[k] += d[i]; s[k + 1] += d[i + 1]; s[k + 2] += d[i + 2]; s[k + 3]++; }
    for (let k = 0; k < s.length; k += 4) for (let n = 0; n < 3; n++) s[k + n] = M[n] / Math.max(1, s[k + n] / s[k + 3]); for (let y = 0; y < w; y++) { const v = (y + .5) * C / w - .5 + C, j = Math.floor(v), b = v - j, J = j % C * C, J1 = (j + 1) % C * C; for (let x = 0; x < w; x++) { const u = (x + .5) * C / w - .5 + C, i = Math.floor(u), a = u - i, I = i % C, I1 = (i + 1) % C, q = (y * w + x) * 4; for (let n = 0; n < 3; n++) d[q + n] = Math.min(255, d[q + n] * ((s[(J + I) * 4 + n] * (1 - a) + s[(J + I1) * 4 + n] * a) * (1 - b) + (s[(J1 + I) * 4 + n] * (1 - a) + s[(J1 + I1) * 4 + n] * a) * b) + .5); } } };
  const keep = (k, a, b, w, h = w) => { TX[k].value = back(a, w, h); if (k === "dirt") even(TX[k].value.image.data, w); TX[k + "N"].value = back(b, w, h); a.dispose(); b.dispose(); };
  /* tex.js gives textures, not the targets they were drawn on: copy them */
  const copy = (t, w, h) => pass(R, "varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vUv); }", { t: { value: t } }, w, h);
  for (const [k, w, h, b] of [["dirt", S, S, 4.5], ["rock", S, S, 6], ["bark", 512, S, 7], ["wood", 512, 512, 4], ["bush", S, S, 5]]) { const m = made(R, k, w, h, b); keep(k, copy(m.map, w, h), copy(m.normalMap, w, h), w, h); m.free(); }
  { const m = litter(R, S); keep("turf", copy(m.map, S, S), copy(m.normalMap, S, S), S); m.free(); } keep("plaster", ...own("plaster", S, 3.2), S); keep("sett", ...own("sett", S, 5.5), S);
  /* grain and bumps of the ground in one picture, so that a dot of the simpler ground looks up one instead of two: bumps across and along, how light compared with the mean (a root), how warm (soil) or green (grass) */
  const both = k => { const c = TX[k].value.image, n = TX[k + "N"].value.image.data, a = c.data, o = new Uint8Array(a.length), r = [0, 0, 0]; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) r[j] += a[i + j]; for (let j = 0; j < 3; j++) r[j] = 1 / Math.max(1, r[j] / (a.length / 4));
    /* rock: how light it is by itself (a root), and its height */ if (k === "rock") for (let i = 0; i < a.length; i += 4) { o[i] = n[i]; o[i + 1] = n[i + 1]; o[i + 2] = Math.sqrt((a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255) * 255 + .5; o[i + 3] = a[i + 3]; } else
    for (let i = 0; i < a.length; i += 4) { const x = a[i] * r[0], y = a[i + 1] * r[1], z = a[i + 2] * r[2], l = (x + y + z) / 3; o[i] = n[i]; o[i + 1] = n[i + 1]; o[i + 2] = Math.min(255, Math.sqrt(l / 4) * 255 + .5); o[i + 3] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (k === "dirt" ? x - z : y - x) / (2 * l + 1e-3))); }
    const t = new T.DataTexture(o, c.width, c.height); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; TX[k + "Q"].value = t; }; both("dirt"); both("turf"); both("rock");
  ATLAS.value = atlas(small ? 256 : 512);
}

/* ---- street lamps. The nearest ones light everything around them, without shadows. xyz: where they are, seen from the camera; w: how strong, 0 by day. Every standard material of three.js hears them ---- */
/* the lamps of cars: two for each of the three nearest. First where (xyz, seen from the camera) and how strong, then which way they shine */
export const HEADS = new Float32Array(24);
const MANY = matchMedia("(pointer: coarse)").matches ? 5 : 8; export const LAMPS = new Float32Array(MANY * 4); /* one flat list, so that every material shares the very same numbers */
/* the sun never sets any more (Samuel, 31 December 2026), so no lamp is ever lit: every surface went without this light but still asked for it at every dot */ const NIGHT = false; if (NIGHT) {
for (const k of ["standard", "physical"]) { T.ShaderLib[k].uniforms.uLamps = { value: LAMPS }; T.ShaderLib[k].uniforms.uHeads = { value: HEADS }; }
T.ShaderChunk.lights_pars_begin += `\nuniform vec4 uLamps[ ${MANY} ];\nuniform vec4 uHeads[ 6 ];\n`;
T.ShaderChunk.lights_fragment_end += `
#if defined( STANDARD )
if( uLamps[ 0 ].w > 0. ) for( int i = 0; i < ${MANY}; i ++ ) { vec3 l = uLamps[ i ].xyz - geometryPosition; float d2 = dot( l, l ), a = uLamps[ i ].w * max( 0., 1. - d2 / 300. ); if( a > 0. ) { l *= inversesqrt( d2 ); float n = saturate( dot( geometryNormal, l ) * .85 + .15 ), h = saturate( dot( geometryNormal, normalize( l + geometryViewDir ) ) ); a *= a / uLamps[ i ].w / ( d2 + 1.2 ); reflectedLight.directDiffuse += vec3( 1., .60, .27 ) * a * n * ( material.diffuseColor + ( 1. - material.roughness ) * .6 * pow( h, 40. ) ); } }
for( int i = 0; i < 3; i ++ ) if( uHeads[ i * 2 ].w > 0. ) { vec3 v = geometryPosition - uHeads[ i * 2 ].xyz, dir = uHeads[ i * 2 + 1 ].xyz, up = viewMatrix[ 1 ].xyz; float f = dot( v, dir ); if( f > 0. && f < 46. ) {
 /* dipped light: wide and low, cut off just above the height of the lamps */
 float y = dot( v, up ), s = length( v - dir * f - up * y ), e = s / ( .75 + .30 * f ), t = y / ( f + .4 ), a = exp( - e * e * 1.6 ) * ( .05 + .95 * smoothstep( .035, - .012, t ) ) * smoothstep( - 1.6, - .12, t ) * smoothstep( 46., 18., f ) * ( .12 * smoothstep( .0, 1.6, f ) + .88 * smoothstep( 1., 13., f ) ) / ( 1. + .006 * f * f );
 reflectedLight.directDiffuse += vec3( 1., .88, .68 ) * uHeads[ i * 2 ].w * a * saturate( dot( geometryNormal, - normalize( v ) ) * .75 + .16 ) * ( material.diffuseColor + ( 1. - material.roughness ) * .05 ); } }
#endif
`;
}

/* the colour of the sky low over the hills, the same sum as skyc() below. to: +1 towards the sun, -1 away from it */
export function horizon(sun, to, out) {
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, y = .035, e = sun.y, day = ss(-.16, .22, e), gold = ss(-.20, .02, e) * (1 - ss(.06, .42, e)), side = .32 + .68 * Math.pow(Math.max(0, .5 + .5 * to), 1.5), s = Math.max(0, to * Math.hypot(sun.x, sun.z) + y * e), g0 = ss(0, .42, Math.pow(y, .72)), dim = 1 + (.45 - 1) * ss(0, .5, y), k = ss(-.02, .16, y);
  const A = [.40, .58, .86], B = [.065, .19, .55], H = [.80, .86, .93], G = [.95, .52, .26], G2 = [.16, .23, .45], F = [.34, .36, .50], N = [.0042, .0068, .0150], P = [1, .40, .14], Q = [1, .82, .55], l = (a, b, t) => a + (b - a) * t, pw = Math.sqrt(y), f = Math.pow(s, 7) * .16 * ss(-.14, .05, e), t = ss(0, .35, e);
  const c = [0, 1, 2].map(i => { let c = l(H[i], l(A[i], B[i], pw), k); c = l(c, l(F[i] * dim, l(G[i], G2[i], g0), side), gold * (1 - .55 * ss(0, .42, e))); return c * day * day + N[i] * (1 + 1.4 * Math.exp(-y * 5)) * (1 - day) + l(P[i], Q[i], t) * f; }); return out.setRGB(c[0], c[1], c[2]);
}

/* ---- leaves: eight little pictures of twigs, drawn leaf by leaf. A crown is made of many of them. Colours are light and nearly grey, the plant tints them ---- */
export const LEAF = { olive: 0, shrub: 1, pine: 2, cypress: 3, broom: 4, vine: 5, broad: 6, dry: 7 };
function atlas(S) {
  const c = document.createElement("canvas"); c.width = S * 4; c.height = S * 2; const x = c.getContext("2d", { willReadFrequently: true }); let sd = 77; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const leaf = (px, py, a, l, w, col, k) => { const v = k * shade * (.72 + .5 * R()); x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = `rgb(${col.map(q => Math.min(255, q * v) | 0)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .45, -w, l, 0); x.quadraticCurveTo(l * .45, w, 0, 0); x.fill(); x.strokeStyle = `rgba(255,255,235,.22)`; x.lineWidth = Math.max(.6, w * .14); x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); };
  const twig = (x0, y0, a, len, o) => { let p = [x0, y0]; const n = Math.round(len / o.gap); for (let i = 0; i <= n; i++) { const q = [p[0] + Math.cos(a) * len / n, p[1] + Math.sin(a) * len / n]; x.strokeStyle = o.stem || "rgb(120,104,78)"; x.lineWidth = Math.max(.8, S / 512 * (o.thick || 3.4) * (1 - .7 * i / n)); x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); o.at(q, a, i / n, i); if (o.kid && i > 0 && i < n && R() < o.kid.p) twig(q[0], q[1], a + (R() < .5 ? -1 : 1) * (.5 + R() * .5), len * (.35 + .3 * R()) * (1 - .4 * i / n), { ...o, ...o.kid.o, kid: null }); p = q; a += (R() - .5) * (o.bend || .16); } };
  const u = S / 512, cell = (i, draw) => { x.save(); x.beginPath(); x.rect((i % 4) * S + 2, (i >> 2) * S + 2, S - 4, S - 4); x.clip(); x.translate((i % 4) * S, (i >> 2) * S); draw(); x.restore(); };
  /* every twig grows from the middle of the left side to the right */
  let shade = 1; /* twigs further in are darker, so a crown has depth */ const spray = (o, n, len, spread) => { const order = Array.from({ length: n }, (_, i) => (i * 3 + 1) % n === 0 || n % 3 ? (i * 3) % n : i); for (let j = 0; j < n; j++) { const i = order[j]; shade = .5 + .5 * j / (n - 1 || 1); twig(S * (.02 + .1 * R()), S * (.5 + (R() - .5) * .12), (i / (n - 1 || 1) - .5) * spread, S * len * (.7 + .3 * R()) * (1 - .3 * Math.abs(i / (n - 1 || 1) - .5) * 2), o); } };
  const O = { gap: 15 * u, thick: 3, kid: { p: .5, o: {} }, at: (q, a, f) => { for (const s of [-1, 1]) leaf(q[0], q[1], a + s * (.35 + R() * .7), u * (44 + 22 * R()), u * (6.2 + 2.6 * R()), R() < .3 ? [196, 202, 176] : [142, 152, 112], .95); } };
  cell(0, () => spray({ ...O, gap: 22 * u }, 4, .84, 1.35));
  cell(1, () => spray({ gap: 13 * u, thick: 3, bend: .22, kid: { p: .5, o: { thick: 2 } }, at: (q, a) => { for (const s of [-1, 1]) if (R() < .85) leaf(q[0], q[1], a + s * (.5 + R() * .9), u * (14 + 9 * R()), u * (4.6 + 3 * R()), R() < .2 ? [172, 176, 124] : [146, 154, 108], .95); } }, 6, .9, 1.75));
  /* a pine twig: forks, and at every end a tuft of needles with air around it */
  const tuft = (q, a, n, l0) => { for (let k = 0; k < n; k++) { const b = a + (R() - .5) * 3.6, l = u * l0 * (.65 + .5 * R()), v = (100 + R() * 85) * (.75 + .25 * shade); x.lineWidth = u * (1.3 + .7 * R()); x.strokeStyle = `rgb(${v * .84 | 0},${v | 0},${v * .60 | 0})`; x.beginPath(); x.moveTo(...q); x.quadraticCurveTo(q[0] + Math.cos(b) * l * .55, q[1] + Math.sin(b) * l * .55 + 2 * u, q[0] + Math.cos(b) * l, q[1] + Math.sin(b) * l); x.stroke(); } };
  cell(2, () => spray({ gap: 40 * u, thick: 5, bend: .3, stem: "rgb(112,88,64)", kid: { p: .95, o: { gap: 30 * u, thick: 2.6 } }, at: (q, a, f, i) => { if (f > .3 && (f > .97 || R() < .75)) tuft(q, a, f > .97 ? 34 : 20, f > .97 ? 34 : 25); } }, 6, .88, 1.9));
  cell(3, () => spray({ gap: 8 * u, thick: 4, kid: { p: .30, o: {} }, at: (q, a) => { for (let k = 0; k < 3; k++) leaf(q[0], q[1], a + (R() - .5) * 1.5, u * (16 + 14 * R()), u * (3.2 + 2 * R()), [128, 146, 104], .9); } }, 5, .86, 1.1));
  /* broom in winter: a sheaf of thin green rods with hardly a leaf, and here and there a flower that is early */
  cell(4, () => spray({ gap: 15 * u, thick: 2.7, stem: "rgb(82,94,56)", bend: .07, kid: { p: .55, o: { thick: 1.9, stem: "rgb(96,108,66)" } }, at: (q, a, f) => { if (R() < .5) leaf(q[0], q[1], a + (R() - .5) * 1.1, u * (8 + 5 * R()), u * 2.1, [104, 116, 72], 1); if (f > .5 && R() < .055) for (let k = 0; k < 2; k++) leaf(q[0], q[1], a + (R() - .5) * 2.2, u * (8 + 3 * R()), u * (3.6 + 1.4 * R()), [218, 176, 62], 1); } }, 15, .97, 1.15));
  cell(5, () => spray({ gap: 34 * u, thick: 4, kid: { p: .5, o: {} }, at: (q, a) => { const b = a + (R() - .5) * 2, w = u * (26 + 16 * R()), col = [[152, 120, 76], [144, 94, 66], [136, 124, 80], [112, 86, 62]][R() * 4 | 0]; for (let k = -2; k <= 2; k++) leaf(q[0], q[1], b + k * .52, w * (1.25 - .14 * Math.abs(k)), w * .34, col, 1.05); } }, 5, .8, 1.5));
  cell(6, () => spray({ gap: 17 * u, bend: .24, thick: 3.6, kid: { p: .6, o: { thick: 2 } }, at: (q, a) => { for (const s of [-1, 1]) if (R() < .8) leaf(q[0], q[1], a + s * (.4 + R() * 1.1), u * (19 + 11 * R()), u * (7 + 4 * R()), R() < .25 ? [170, 176, 116] : [146, 156, 104], .95); } }, 6, .88, 1.8));
  cell(7, () => spray({ gap: 40 * u, thick: 2.4, stem: "rgb(190,170,120)", bend: .1, at: (q, a) => { for (let k = 0; k < 2; k++) leaf(q[0], q[1], a + (R() - .5) * .9, u * (70 + 50 * R()), u * 3.4, [198, 178, 124], 1); } }, 12, .9, 1.5));
  /* where nothing is, the colour of the leaves goes on, else far away every leaf gets a dark rim */
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, out = new Uint8Array(d.length); for (let k = 0; k < 8; k++) { const X = (k % 4) * S, Y = (k >> 2) * S, m = [0, 0, 0, 0]; for (let j = 0; j < S; j += 2) for (let i = 0; i < S; i += 2) { const q = ((Y + j) * c.width + X + i) * 4; if (d[q + 3] > 200) { m[0] += d[q]; m[1] += d[q + 1]; m[2] += d[q + 2]; m[3]++; } } for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = ((Y + j) * c.width + X + i) * 4, a = d[q + 3] / 255; for (let n = 0; n < 3; n++) out[q + n] = d[q + n] * a + m[n] / (m[3] || 1) * (1 - a); out[q + 3] = d[q + 3]; } }
  const t = new T.DataTexture(out, c.width, c.height); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* in a shader: attribute leaf = place in the little picture and its number + 1, 0 = not a leaf at all */
export const LEAFV = "attribute vec3 leaf; varying vec3 vLeaf;", LEAFF = `varying vec3 vLeaf; uniform sampler2D atlas;
vec4 leafy(){ float k=floor(vLeaf.z-.5); vec2 u=clamp(vLeaf.xy,.006,.994), s=vec2(4.,2.), at=(vec2(mod(k,4.),floor(k/4.))+u)/s; vec4 t=texture2D(atlas,at,-1.4); vec2 d=max(abs(dFdx(vLeaf.xy)),abs(dFdy(vLeaf.xy)))*512.; float m=max(0.,log2(max(max(d.x,d.y),1.))); /* small pictures lose their holes: keep the crown loose by letting the rim and some of the middle go */ float r=length(u-.5); m=min(m,5.); m=max(0.,m-1.4); t.a*=1.+m*.05; t.a*=1.-smoothstep(1.,3.5,m)*smoothstep(.34,.56,r); return t; }`;
export const leafDepth = (() => { const m = new T.MeshDepthMaterial({ side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.atlas = ATLAS; s.vertexShader = LEAFV + "\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vLeaf=leaf;"); s.fragmentShader = LEAFF + "\n" + s.fragmentShader.replace("#include <map_fragment>", "if(vLeaf.z>.5&&leafy().a<.45) discard;"); }; m.customProgramCacheKey = () => "leafdepth"; return m; })();
/* light that comes through a leaf from behind */
export const THROUGH = `{ float bk=saturate(dot(-geometryNormal,directLight.direction)*.8+.2), vw=pow(saturate(dot(-geometryViewDir,directLight.direction)),4.); reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(1.1,1.15,.5)*bk*RECIPROCAL_PI*(.45+.9*vw); }`;
export const WIND = { value: 0 };

/* ---- the sky. One function for the dome, the water and the light that comes from everywhere. sun: where the sun stands, also below the horizon ---- */
export const SKY = `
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
export const SKYV = "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
export const SKYF = `varying vec3 vD; uniform vec3 sun, moon; uniform float env, t, fx; ${SKY}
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
/* the light of three.js with a line added to every lamp: what is a leaf also shines when the light stands behind it. when: a condition in the shader */
export const lightsThrough = when => T.ShaderChunk.lights_fragment_begin.replace("/*SUN*/", `\t\tif( ${when} ) ${THROUGH}\n`);
