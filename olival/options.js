/* Olival: the switches for everything you see (Samuel, 30 December 2026, tried out in "Olival Beta" first: "add this as kind of default settings in the website version of the game, and still give me all of these settings").
   O holds them, LIST is the page, Kit does what they say. What is switched off or too far away goes to layer 1, which no camera looks at: `visible` stays with the game, which uses it for its own things */
import * as T from "./three.full.js?v=473"; import * as D from "./models.js?v=473";
import { BACK } from "./harvest/mats.js?h=176"; import { riverAt, h2, inCity, inWest, TOP, YARD } from "./map.js?v=473";
const WHOLE = 310, KEEP = "olival:quality", L3 = ["Low", "Medium", "High"], ALL = 300, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TOUCH = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
/* [id, name, levels, on by default, level by default, which others it needs (then it has no switch of its own)] */
const TREE = ["The tree you pick", [["wood", "Trunk and branches", L3, 1, 1], ["leaf", "Leaves", ["10%", "25%", "50%", "75%", "100%"], 1, 3], ["rear", "Leaves on the far side", null, 1], ["look", "Leaves are drawn as", ["Shapes", "Twig pictures", "Branch pictures"], 1, 0, "leaf"], ["leafd", "Detail of each shape", L3, 1, 1, "leaf"], ["olived", "Olives on the tree", L3, 1, 0, ""], ["olives", "Olives while sorting", L3, 1, 1, ""], ["shade", "Shadow of its leaves", ["Rough", "Fine"], 1, TOUCH ? 0 : 1], ["man", "Your character", null, 1]]];
/* these have a value of their own in each of the three views */
const EACH = [
  ["Render distance", [["cut", "Nothing beyond", { min: 20, max: ALL, step: 5 }, 1, ALL], ["fog", "Fog towards it", ["None", "Light", "Full"], 1, 0, "cut"]]],
  ["Shadows", [["shadow", "Shadows", null, 1], ["sres", "Sharpness", ["512", "1024", "2048", "4096"], 1, 2, "shadow"], ["sfar", "Distance", { min: 10, max: WHOLE, step: 10, top: "Whole valley" }, 1, 60, "shadow"], ["sedge", "Edges", ["Hard", "Soft", "Very soft"], 1, TOUCH ? 1 : 2, "shadow"], ["snew", "Drawn again", ["Every frame", "Every 2nd", "Every 4th"], 1, 0, "shadow"],
    ["stree", "From olive trees", null, 1], ["sbush", "From bushes and pines", null, 1], ["shouse", "From land, walls, houses", null, 1], ["slife", "From people and things", null, 1]]],
  ["Land", [["ground", "Terrain", L3, 1, 2], ["walls", "Terrace walls", ["Low", "High"], 1, 1], ["roads", "Roads and bridge", null, 1], ["river", "River", ["Low", "High"], 1, 1], ["hills", "Hills far away", ["Low", "High"], 1, 1], ["rocks", "Rocks", null, 1]]],
  ["Plants", [["fine", "Your olive trees", L3, 1, 0, ""], ["giestas", "Giestas", L3, 1, 1], ["grass", "Grass", ["Low", "Medium", "High", "Every blade"], 1, 0]]],
  ["Buildings", [["farm", "Farmhouse and barns", null, 1], ["village", "Village", null, 1], ["faces", "Detail of these houses", L3, 1, 1, "farm village"], ["city", "City", null, 1], ["cityd", "Detail of the city", ["Boxes", ...L3], 1, 1, "city"], ["south", "Houses across the river", null, 1], ["southd", "Detail across the river", ["Boxes", ...L3], 1, 1, "south"]]],
  ["Life", [["workers", "Workers and machines", null, 1], ["people", "Villagers", null, 1], ["animals", "Animals", null, 1], ["traffic", "Cars, train, boats", null, 1]]]
];
/* and these are the same in all three: building them again, or another colour of the light, would show at every change of the view */
const SAME = [
  ["Other plants", [["trees", "Olive trees elsewhere", ["Few", "Some", "All"], 0, 0], ["scrub", "Shrubs on the terraces", L3, 1, 0], ["pines", "Pines, cypresses, bushes", L3, 1, 0]]],
  ["Light", [["sky", "Sky", null, 1], ["warm", "Colour temperature", { min: 0, max: 100, step: 5, unit: "%" }, 1, 65, ""], ["mirror", "Light from the sky", null, 0], ["haze", "Haze", null, 1]]],
  ["Picture", [["dots", "Resolution", { min: 40, max: 100, step: 5, unit: "%" }, 1, 75, ""], ["limit", "Pictures a second", ["30", "60"], 1, 1, ""], ["fsr", "Sharp upscaling (FSR 1)", null, 1], ["smooth", "Smooth edges", null, 0]]]
];
/* The three views (Samuel, 30 and 31 December 2026): 0 close up, at one tree; 1 medium, about ten trees at once; 2 far, everything beyond that */
const VIEWS = ["Close up", "Medium", "Far"];
/* Five levels of quality, each with values of its own for the three views and [3] for all of them (Samuel, 31 December 2026: "make 5 settings, with each of the settings adapting to the view"). Aim: 60 pictures a second close up, 30 are enough in medium.
   Always: every leaf of the tree is a leaf (`look_` 0), shadows are on, and so are you, the workers, villagers and animals. What costs most is the work for each dot of the screen: `dots`, the ground and soft shadows, so those give way first. Written here is only what differs from the lists above */
export const LEVELS = ["Lowest", "Low", "Medium", "High", "Highest"];
/* The lowest is what was called Medium for an hour (Samuel, 31 December 2026, on the iPad: "I prefer medium over lowest, what the game suggested. Use medium as lowest, and add more iterations between it and highest"). Each step adds dots first, then shadows, then plants and ground */
const QUALITY = [
  [{ ground_: 1, cut_: 75, fog_: 2, sfar_: 20, sedge_: 1 }, { ground_: 1, sfar_: 60, sedge_: 1 }, { ground_: 1, sfar_: 260, sedge_: 1, faces_: 0, grass: false }, { shade_: 0 }],
  [{ ground_: 1, cut_: 80, fog_: 2, sfar_: 22 }, { ground_: 1, sfar_: 60 }, { ground_: 1, sfar_: 260, faces_: 0, grass: false }, { dots_: 80, shade_: 1 }],
  [{ ground_: 1, cut_: 90, fog_: 2, grass_: 1, sfar_: 25, sres_: 3 }, { ground_: 1, fine_: 1, sfar_: 70, sres_: 3 }, { ground_: 1, sfar_: 260, sres_: 3, grass: false }, { dots_: 85, shade_: 1, olived_: 1 }],
  [{ cut_: 110, fog_: 2, grass_: 1, sfar_: 25, sres_: 3 }, { fine_: 1, grass_: 1, sfar_: 90, sres_: 3 }, { fine_: 1, sfar_: 280, sres_: 3, grass: false }, { dots_: 95, shade_: 1, olived_: 1, leafd_: 2 }],
  [{ cut_: 150, fog_: 2, grass_: 2, giestas_: 2, sfar_: 30, sres_: 3, faces_: 2 }, { fine_: 2, grass_: 2, giestas_: 2, sfar_: 110, sres_: 3, faces_: 2, cityd_: 2, southd_: 2 }, { fine_: 1, sfar_: 300, sres_: 3, cityd_: 2, southd_: 2, grass: false }, { dots_: 100, leaf_: 4, leafd_: 2, wood_: 2, shade_: 1, olived_: 1, olives_: 2 }]
];
/* what a switch does, under its name (Samuel, 30 December 2026, about the shadows: "Right now it's not very clear what it does") */
const TELL = { rear: "Off: the third of the leaves furthest from you is not drawn. It follows as you go round the tree.", fsr: "Brings the picture from the resolution above to every dot of your screen: clear edges instead of a blur. Without effect at 100%.", dots: "How many of the dots of your screen are worked out. Usually the strongest help on a tablet: 75% is about half the work.", look: "Shapes: every leaf is cut out of triangles. Twig pictures: 10 leaves on one flat picture. Branch pictures: 50 leaves on one, the fewest polygons.", shade: "Rough: one simple form for each twig. Fine: single leaves.", sres: "How many dots wide the shadow picture is. Twice as wide means four times as many dots to fill.", sfar: "How far from the middle of the picture there are shadows. Shorter is also sharper, because the same dots cover less ground.", sedge: "Hard looks once for each point, soft 4 times, very soft 9 times.", snew: "The shadows are a second drawing of everything. Every 2nd frame halves that work, but moving shadows are less smooth." };
const MUTES = { stree: 1, sbush: 1, shouse: 1, slife: 1 }, OF = { pines: "sbush", scrub: "sbush", walls: "shouse", ground: "shouse", hills: "shouse", rocks: "shouse", roads: "shouse", river: "shouse", town: "shouse", south: "shouse", farm: "shouse", village: "shouse", city: "shouse" };
const rows = l => l.flatMap(q => q[1]), OWN = rows(EACH), COMMON = rows([TREE, ...SAME]), ROWS = [...OWN, ...COMMON], plainly = (l, more) => { const o = {}; for (const [k, , lv, on, n] of l) { o[k] = !!on; if (lv) o[k + "_"] = n; } return Object.assign(o, more); };
/* what this device plays with. level: 0 to 4. auto: the test chose it, so it may still go down by itself; own: what you changed yourself under Advanced; ms: what the test measured in the three views */
const Q = { level: 0, auto: true, tested: 0, own: null, ms: null, v: 2 }; try { const was = JSON.parse(localStorage.getItem(KEEP)); if (was && was.v !== 2) { /* the first set of levels: what you chose stays the same picture, what the test chose is tested again */ if (was.auto) was.tested = 0; was.level = [0, 0, 0, 2, 4][was.level] || 0; was.v = 2; } Object.assign(Q, was); } catch (e) { /* first time, or a private window */ } Q.level = clamp(Q.level | 0, 0, 4);
const usual = () => { const l = QUALITY[Q.level]; return [plainly(OWN, l[0]), plainly(OWN, l[1]), plainly(OWN, l[2]), plainly(COMMON, l[3])]; }, SETS = usual(), take_ = (o, was) => { for (const k in o) if (was && typeof was[k] === typeof o[k]) o[k] = was[k]; };
if (Q.own) SETS.forEach((o, i) => take_(o, Q.own[i]));
/* what counts now: the set of the view you are in, and the common one */
export const O = { ...SETS[1], ...SETS[3] };
/* only what you changed is kept, so that new defaults reach everybody else */
const store = () => { const d = usual(), l = SETS.map((o, i) => { const q = {}; for (const k in o) if (o[k] !== d[i][k]) q[k] = o[k]; return q; }); Q.own = l.some(q => Object.keys(q).length) ? l : null; try { localStorage.setItem(KEEP, JSON.stringify(Q)); } catch (e) { /* private window */ } };
/* another level: its values for all views. How many pictures a second at most, smooth edges and FSR stay as you set them */
const setLevel = n => { const { limit_, smooth, fsr } = SETS[3]; Q.level = clamp(n, 0, 4); usual().forEach((o, i) => Object.assign(SETS[i], o)); Object.assign(SETS[3], { limit_, smooth, fsr }); };

const plain = new T.MeshLambertMaterial({ vertexColors: true }), HOMES = ["farm", "village", "city", "south"], LAND = ["ground", "roads", "river", "hills"];
const area = (x, z) => { if (inCity(x, z, 1.15)) return "city"; if (inWest(x, z, 1.2)) return "village"; return Math.hypot(x - YARD[0] - 8, z - YARD[1] + 11) < Math.hypot(x - TOP[0], z - TOP[1]) ? "farm" : "village"; };
const veil = (o, off) => o.traverse(q => { if (!q.isLight) q.layers.mask = off ? 2 : 1; });

/* a house for the distance: walls, a roof, and flat dark squares for the windows and the door. About 30 triangles instead of some thousand */
function boxes(list) {
  const p = new D.Pile(), q = (a, b, c, d, col) => p.tri([a, b, c], col).tri([a, c, d], col); for (const [x, y, z, ry, w, h, d, rh, wall, roof, trim] of list) { p.at(x, y, z, ry); const a = w / 2, b = d / 2, e = -1.5, A = a + .35, B = b + .4;
    q([-a, e, b], [a, e, b], [a, h, b], [-a, h, b], wall); q([a, e, -b], [-a, e, -b], [-a, h, -b], [a, h, -b], wall); q([a, e, b], [a, e, -b], [a, h, -b], [a, h, b], wall); q([-a, e, -b], [-a, e, b], [-a, h, b], [-a, h, -b], wall);
    q([-A, h - .1, B], [A, h - .1, B], [A, h + rh, 0], [-A, h + rh, 0], roof); q([A, h - .1, -B], [-A, h - .1, -B], [-A, h + rh, 0], [A, h + rh, 0], roof); p.tri([[a, h, b], [a, h, -b], [a, h + rh * .9, 0]], wall).tri([[-a, h, -b], [-a, h, b], [-a, h + rh * .9, 0]], wall);
    const n = Math.max(1, Math.floor(w / 1.75)), fl = Math.max(1, Math.floor((h - .1) / 2.1)), f = b + .03, pane = (X, Y, s, t, c) => q([X - s, Y - t, f], [X + s, Y - t, f], [X + s, Y + t, f], [X - s, Y + t, f], c); pane(0, .95, .45, .95, trim); for (let i = 0; i < fl; i++) for (let j = 0; j < n; j++) { const X = (j - (n - 1) / 2) * w / n; if (i || Math.abs(X) > .9) pane(X, 1.35 + i * 2.1, .3, .4, "#39424a"); } }
  p.at(0, 0, 0); return p.p.length ? D.spread(p, 0, true, plain, 40) : null;
}
/* grass as flat pictures: two of them crossed for a tuft, painted once at the start, and only round your feet. Four triangles a tuft */
const MOST = 9000;
function lawn() {
  const c = document.createElement("canvas"), X = c.getContext("2d"); c.width = 256; c.height = 128; for (let i = 0; i < 90; i++) { const x = 40 + 176 * h2(i, 501), l = 30 + 94 * h2(i, 502) ** 1.5, b = (x - 128) * .28 + (h2(i, 503) - .5) * 70, w = 1.5 + 1.5 * h2(i, 504), g = X.createLinearGradient(0, 128, 0, 128 - l), v = 150 + 90 * h2(i, 505); g.addColorStop(0, `rgb(${v * .5},${v * .5},${v * .4})`); g.addColorStop(1, `rgb(${v},${v},${v * .82})`); X.fillStyle = g; X.beginPath(); X.moveTo(x - w, 128); X.quadraticCurveTo(x - w * .4 + b * .2, 128 - l * .6, x + b, 128 - l); X.quadraticCurveTo(x + w * .8 + b * .2, 128 - l * .55, x + w, 128); X.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const P = [], U = [], I = []; for (const a of [.3, 1.87]) { const s = Math.sin(a) * .5, q = Math.cos(a) * .5, n = P.length / 3; P.push(-q, 0, -s, q, 0, s, q, .5, s, -q, .5, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  /* two of them, so that one can go while another one comes (Samuel, 30 December 2026: "there's no pop-in... That should be a fade"): dot by dot, as the trees (grove.js). Where the grass ends round you, and where a net is laid, it fades in the same way and keeps its size (Samuel, 31 December 2026: "Grass should fade in, not grow in scale until visible") */
  const round = { value: new T.Vector3() }, flat = { value: Array.from({ length: 8 }, () => new T.Vector4(0, 0, 1, 0)) }; const make = () => { const fade = { value: 0 }, m = new T.MeshLambertMaterial({ map: t, alphaTest: .3, side: T.DoubleSide }); /* lit from above on both sides, like the ground */ m.onBeforeCompile = s => { Object.assign(s.uniforms, { uRound: round, uFlat: flat, uFade: fade }); s.vertexShader = "varying float vHere; uniform vec3 uRound; uniform vec4 uFlat[8];\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n { vec2 gp = instanceMatrix[3].xz; float e = clamp((uRound.z - distance(gp, uRound.xy)) / (uRound.z * .45 + .01), 0., 1.); for (int i = 0; i < 8; i++) { vec2 a = abs(gp - uFlat[i].xy); e *= 1. - uFlat[i].w * (1. - smoothstep(.96, 1.06, (uFlat[i].z < 4. ? max(a.x, a.y) : length(a)) / uFlat[i].z)); } vHere = e; if (e < .02) transformed *= 0.; }"); s.fragmentShader = "varying float vHere; uniform float uFade;\n" + s.fragmentShader.replace("void main() {", "void main() {\n if (uFade < 1. || vHere < 1.) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (n >= vHere || (uFade > 0. ? n > uFade : n < -uFade)) discard; }"); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;"); };
  const o = new T.InstancedMesh(g, m, MOST); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.visible = false; o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); o.fade = fade; return o; };
  return { two: [make(), make()], round, flat, R: 0, laid: new Map() };
}

export class Kit {
  constructor(W) { this.W = W; this.unit = []; this.move = []; this.noted = { city: [], south: [] }; this.built = {}; this.sq = new Map(); this.t = 0; this.view = 1; this.wait = 0; this.since = 9; }
  /* which of the three views it is: picking, or right above one tree; a terrace; more than that. A little apart, so that it does not go to and fro at the edge */
  look() {
    const W = this.W, d = W.look.d, v = this.view, eye = W.eye && !W.guest, n = W.guest ? 0 : eye ? 1 : d < (v === 0 ? 14 : 12) ? 0 : d > (v === 2 ? 95 : 110) ? 2 : 1; if (n === v) return;
    /* the fog comes and goes within a second, and what it hides goes only when it is there */ const was = this.far, f = W.scene.fog; this.from = [f.near, f.far]; this.since = 0; this.view = n; this.pick(); this.was = was; this.wait = this.goal < was ? 1 : 0; if (this.seen) this.seen();
  }
  /* ---- the test of the device (Samuel, 31 December 2026: "a function which tests your device for performance, before setting the graphics") ----
     Behind the loading screen it draws the real farm in the three views and waits for the graphics chip after every picture, so the time does not depend on how often the screen shows one. Low first; good enough: one better, too slow: one worse */
  get due() { return !Q.tested; }
  get quality() { return Q; }
  again() { Q.tested = 0; store(); }
  async test(told = () => {}) {
    const W = this.W, gl = W.r.getContext(), px = new Uint8Array(4), look = { ...W.look }, to = { ...W.to }, eye = W.eye, t0 = performance.now(), pause = () => new Promise(ok => setTimeout(ok, 0)), tree = Object.keys(W.sim.s.trees)[0], q = tree === undefined ? look : W.slots[tree];
    const one = () => { const t = performance.now(); W.frameAt(1 / 60, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const time = async v => { W.eye = null; const d = [11, 55, 170][v]; Object.assign(W.look, { x: q.x, z: q.z, d }); Object.assign(W.to, W.look); this.view = v; this.since = 9; this.pick(); /* new materials and shadow maps, and a chip that has to wake up */ for (let i = 0; i < 4; i++) one(); await pause(); const l = [], t = performance.now(); while (l.length < 24 && (l.length < 4 || performance.now() - t < 350)) l.push(one()); await pause(); return l.sort((a, b) => a - b)[l.length >> 1]; };
    /* milliseconds: 60 and 30 pictures a second, with room for picking, sound and a warm phone */ const MOST_ = [11.5, 25, 28], tries = {}; let best = -1, n = 1;
    try { for (;;) { setLevel(n); const ms = []; for (let v = 0; v < 3; v++) { ms.push(await time(v)); if (ms[v] > MOST_[v]) break; } tries[n] = ms.map(x => +x.toFixed(1)); const good = ms.length === 3 && ms[2] <= MOST_[2]; told(Object.keys(tries).length / 3); if (good) best = Math.max(best, n); if (good ? n === 4 || tries[n + 1] : n === 0 || tries[n - 1]) break; if (performance.now() - t0 > 9000) { if (!good) n--; break; } n += good ? 1 : -1; } if (best < 0) best = clamp(n, 0, 4); }
    finally { setLevel(best < 0 ? 1 : best); Object.assign(W.look, look); Object.assign(W.to, to); W.eye = eye; this.view = 1; this.since = 9; this.pick(); W.even = null; }
    Object.assign(Q, { tested: Date.now(), auto: true, ms: tries }); store(); return Q.level;
  }
  choose(n) { setLevel(n); Q.auto = false; store(); this.pick(); }
  /* twice a second, with the pictures a second: when the test was too hopeful (a warm phone, a bigger farm) the level goes down by one. Where that brings nothing, because the browser draws 30 and no more, it goes back up and that is the end of it */
  watch(f) {
    const w = this.slack || (this.slack = { bad: 0, n: 0, sum: 0, from: 0, off: false }); if (!Q.auto || Q.own || w.off || this.view > 1 || document.hidden) { w.bad = 0; return; }
    if (w.from) { if (this.view !== w.view) { w.from = 0; return; } if (++w.n <= 6) return; w.sum += f; if (w.n < 14) return; const now = w.sum / 8; if (now < w.from * 1.08) { setLevel(Q.level + 1); this.pick(); store(); w.off = true; } else if (this.said) this.said(LEVELS[Q.level]); w.from = 0; w.bad = 0; return; }
    if (f >= (this.view || !O.limit_ ? 26 : 50)) { w.bad = Math.max(0, w.bad - 1); return; } if (++w.bad < 12 || !Q.level) return; Object.assign(w, { from: f, n: 0, sum: 0, view: this.view }); setLevel(Q.level - 1); this.pick(); store();
  }
  /* the switches of this view count from now on */
  pick() { Object.assign(O, SETS[this.view], SETS[3]); this.wait = 0; this.apply(); }
  /* whatever f adds to the valley belongs to k */
  stage(k, f) { const l = this.W.scene.children, had = new Set(l); const P = D.PLAIN; P.list = []; P.on = k === "town" || k === "south"; try { f(); } finally { P.on = false; } if (k === "town") this.noted.city = P.list.filter(q => area(q[0], q[2]) === "city"); if (k === "south") this.noted.south = P.list; if (k) for (const o of l) if (!had.has(o)) { o.userData.kit = k; if (k === "hills" && o.isMesh && !o.material.transparent) o.renderOrder = 1; /* after the bushes, pines and houses that stand before them: what is hidden costs nothing */ } }
  green() { const W = this.W; this.stage("rocks", () => W.green(4)); /* every face of a rock flat, with sharp edges */ for (const o of W.scene.children) if (o.userData.kit === "rocks") o.traverse(q => { if (q.isMesh) q.geometry.computeVertexNormals(); }); for (const k of ["pines", "scrub"]) this.grow(k); }
  grow(k) { const W = this.W; W.many = [90, 230, 430][O.pines_]; W.twigs_ = [20, 40, 84][O.scrub_]; this.built[k] = O[k + "_"]; this.stage(k, () => W.green(k === "pines" ? 1 : 5)); }
  regrow(k) {
    const W = this.W, S = W.scene, seen = k === "scrub" ? W.scrub.map(m => m.visible) : null; for (const o of S.children.filter(o => o.userData.kit === k)) { S.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); } this.unit = this.unit.filter(u => u.k !== k); this.grow(k); if (seen) W.scrub.forEach((m, i) => { m.visible = seen[i]; });
    for (const o of S.children) if (o.userData.kit === k) { o.updateMatrixWorld(true); o.traverse(q => { if (q.isMesh && q.geometry.attributes.color) { D.coarse(q); D.pack(q.geometry); } }); this.note(o); } W.lots();
  }
  /* one thing with its place: everything that never moves is asked piece by piece whether it is near enough */
  note(o) {
    const k = o.userData.kit; let n = 0; o.traverse(q => { if (!(q.isMesh || q.isPoints || q.isLine || q.isSprite)) return; const b = new T.Box3(); if (q.isInstancedMesh) { const was = q.boundingSphere; q.boundingSphere = null; q.computeBoundingSphere(); const s = q.boundingSphere; q.boundingSphere = was; if (s && s.radius > 0 && s.radius < 500) s.clone().getBoundingBox(b); } else if (q.isMesh && q.geometry.attributes.position) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); }
      if (b.isEmpty() || !isFinite(b.min.x + b.max.x)) b.setFromCenterAndSize(new T.Vector3().setFromMatrixPosition(q.matrixWorld), new T.Vector3(1, 1, 1)); const u = { o: q, k, first: !n++ && o === this.wall0, box: !!o.userData.boxes, x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, off: false }; if (k === "town") u.k = area((u.x0 + u.x1) / 2, (u.z0 + u.z1) / 2); if (k === "walls") u.first = o === this.wall0; if (o.userData.boxes) u.k = o.userData.boxes; if (HOMES.includes(u.k) && !u.box) q.userData.house = u.k; this.unit.push(u); });
  }
  /* the valley stands */
  begin() {
    const W = this.W, S = W.scene; for (const k in this.noted) { const g = boxes(this.noted[k]); if (g) { g.userData.kit = k; g.userData.boxes = k; S.add(g); } } S.updateMatrixWorld(true);
    const goes = new Map(); for (const [l, k] of [[W.cars, "traffic"], [W.far2, "traffic"], [W.boats, "traffic"], [W.train, "traffic"], [W.graze, "animals"], [(W.locals || []).map(q => q.o), "people"]]) for (const o of l || []) goes.set(o, k);
    this.wall0 = S.children.find(o => o.userData.kit === "walls"); for (const o of S.children) { const k = o.userData.kit; if (!k) continue; const m = goes.get(o) || (k === "animals" ? k : null); if (m) this.move.push([o, m]); else this.note(o); }
    this.wet = this.unit.filter(u => u.k === "river" && u.o.material === W.wm).map(u => u.o); this.lawn = lawn(); S.add(...this.lawn.two); this.silent(); W.r.domElement.addEventListener("webglcontextrestored", () => this.silent()); this.apply();
  }
  /* what harvest.js has to know */
  tree() { return { wood: O.wood, woodDetail: O.wood_, leaves: O.leaf ? [.1, .25, .5, .75, 1][O.leaf_] : 0, leafDetail: O.leafd_, cards: O.look_, shadeDetail: O.shade_, oliveDetail: O.olived_, shade: O.shade }; }
  get goal() { return O.cut && O.cut_ < ALL ? O.cut_ : Infinity; }
  get far() { return this.wait > 0 ? this.was : this.goal; }
  get simple() { return O.fine_ < 2; }
  /* does what the switches say, and only what has changed */
  apply() {
    const W = this.W, was = this.done || {}, now = { ...O }, new_ = (...l) => l.some(k => was[k] !== now[k]); this.done = now; BACK.value = O.rear ? 1 : .18;
    for (const k of ["pines", "scrub"]) if (O[k] && this.built[k] !== O[k + "_"]) this.regrow(k);
    if (new_("trees", "trees_") && (O.trees || was.trees)) W.strays(O.trees ? [25, 200, 1e9][O.trees_] : 0); { const G = W.olives, f = [.3, 1, 1][O.fine_]; if (G && G.fine !== f) { G.fine = f; G.at = null; W.dirty = true; W.sig = -1; } }
    if (W.olives) W.olives.dress(this.tree()); if (W.guest && W.guest.api && W.guest.api.dress && W.guest.api.dress(this.tree())) W.guest.sorted = 0; if (new_("ground_")) { const m = O.ground_ === 2 ? null : O.ground_ ? this.soft || (this.soft = D.textured(D.plain(), 1, false, true)) : this.bare_ || (this.bare_ = D.groundOnly()); if (m) { D.PAINT.on = true; W.paint(); } for (const u of this.unit) if (u.k === "ground") { const o = u.o, own = o.userData.own || (o.userData.own = o.material); o.material = m || own; } }
    if (new_("river_")) for (const o of this.wet) o.material = O.river_ ? W.wm : this.dull || (this.dull = new T.MeshLambertMaterial({ color: "#4c6761" }));
    if (new_("hills_")) { const o = W.hills[0], own = o.userData.own || (o.userData.own = o.material); o.material = O.hills_ ? own : this.dry || (this.dry = new T.MeshLambertMaterial({ color: "#565d3c" })); }
    if (new_("faces_", "cityd_", "southd_")) { for (const k of HOMES) D.FACES[k] = k === "city" ? Math.max(0, O.cityd_ - 1) : k === "south" ? Math.max(0, O.southd_ - 1) : O.faces_; for (const { o } of this.unit) { const k = o.userData.house; if (!k) continue; const own = o.userData.own || (o.userData.own = o.material); o.material = !D.FACES[k] && !o.userData.room /* one house more or less: without its tiles it stood out of the row */ && [D.toon, D.toon2, D.stone, D.schist].includes(own) ? plain : own; } }
    if (new_("shadow", "sres_", "sfar_")) W.rings.forEach((r, i) => { const n = Math.max(512, 512 << O.sres_ >> (i ? 1 : 0)), q = r.shadow; r.fresh = 0; if (q.mapSize.x === n) return; q.mapSize.set(n, n); if (q.map) { q.map.dispose(); q.map = null; } if (r.parts) r.parts.drop(); });
    for (const r of W.rings) r.shadow.radius = O.sedge_; if (new_(...Object.keys(MUTES))) for (const r of W.rings) r.fresh = 0;
    { const n = [1, 1, 1, 2, 8][Q.level]; if (this.keen !== n) D.keen(W.r, this.keen = n); }
    if (new_("dots_", "fsr", "smooth")) W.size(); this.lawnAt = null; this.at = null; W.broomed = null; if (W.gi) W.broom(); if (new_("grass", "grass_") && W.mead && !(O.grass && O.grass_ === 3)) { for (const m of [...W.mead.mesh, ...W.mead.fan.flat()]) W.scene.remove(m); W.mead = null; }
    this.slow = 0;
  }
  /* no giesta there */
  bare(i, q) { return !O.giestas || O.giestas_ === 0 && i % 3 > 0 || Math.hypot(q.x - this.W.look.x, q.z - this.W.look.z) > this.far; }
  get bush() { return O.giestas_ === 2 ? 24 : 0; }
  /* only as many rings of shadows as you want */
  lit() { const n = !O.shadow ? 0 : O.sfar_ >= WHOLE ? 3 : 1; this.W.rings.forEach((l, i) => { l.visible = i < Math.max(1, n); l.castShadow = i < n; }); return n; }
  shadows(dir) { const W = this.W, all = W.rings, n = this.lit(); /* the olive trees ask these two which shadows are near enough */ if (W.olives) W.olives.eyes = [0, n > 1 ? 1 : 0].map(i => all[i].shadow.camera); if (!n) { const l = all[0]; l.target.position.set(W.look.x, W.look.y0 || 0, W.look.z); l.target.updateMatrixWorld(); l.position.copy(l.target.position).addScaledVector(dir, 100); return; } W.rings = all.slice(0, n); try { W.ringsOf(dir, n === 1, this.view === 2, O.sfar_, 1 << O.snew_); } finally { W.rings = all; } }
  /* the drawing of the shadows: whoever must not throw one is away for that moment. Counts what it costs */
  silent() {
    const W = this.W, sm = W.r.shadowMap, was = sm.render, info = W.r.info.render, kit = this; this.cost = { tri: 0, n: 0, last: 0, lastN: 0 };
    sm.render = function (...a) { const gone = [], t = info.triangles, n = info.calls; if (Object.keys(MUTES).some(k => !O[k])) { const hush = (o, k) => { if (!O[k] && o.visible && !o.isLight) { o.visible = false; gone.push(o); } }; for (const o of W.scene.children) if (W.guest && o === W.guest.g) for (const q of o.children) hush(q, q.name === "shade" || q.name === "wood" ? "stree" : "slife"); else hush(o, kit.throws(o)); } try { was.apply(this, a); } finally { for (const o of gone) o.visible = true; } const c = kit.cost; c.tri += c.last = info.triangles - t; c.n += c.lastN = info.calls - n; };
  }
  throws(o) { let k = o.userData.throws; if (!k) { const W = this.W, G = W.olives, u = o.userData.kit; k = G && (G.meshes.includes(o) || G.outer && G.outer.includes(o) || G.heroes.some(h => h.g === o)) ? "stree" : o === W.gi || o === W.gi2 ? "sbush" : OF[u] || (o.userData.whole ? "shouse" : "slife"); o.userData.throws = k; } return k; }
  /* right after the light of this picture: fog, sky and the light from it */
  air() {
    const W = this.W, S = W.scene, f = S.fog, R = this.goal; if (R < Infinity && O.fog_) { const full = O.fog_ > 1; f.near = R * .3; f.far = (R - f.near) / Math.pow(-Math.log(full ? .03 : .3), .8) * (full ? 1 : -1); W.wm.uniforms.fogs.value.set(f.near, f.far); } else if (!O.haze) { f.near = 1e6; W.wm.uniforms.fogs.value.set(f.near, f.far); }
    if (this.since < 1) { const k = this.since * this.since * (3 - 2 * this.since), mix = (a, b) => Math.exp(Math.log(Math.max(1, Math.abs(a))) * (1 - k) + Math.log(Math.max(1, Math.abs(b))) * k); f.near = mix(this.from[0], f.near); f.far = mix(this.from[1], f.far) * Math.sign(f.far); W.wm.uniforms.fogs.value.set(f.near, Math.abs(f.far)); }
    if (!O.sky) { if (!this.blue) this.blue = { bg: S.background }; W.dome.visible = false; S.background = f.color; } else if (this.blue) { S.background = this.blue.bg; W.dome.visible = true; this.blue = null; }
    const day = W.wm.uniforms.day.value; if (!O.mirror) S.environment = null; if (!O.mirror && !(W.eye && W.eye.room)) { W.sky.intensity = .3 + 1.3 * day; W.sky.color.set("#5a72a8").lerp(this.c1 || (this.c1 = new T.Color("#c9dcf2")), day); W.sky.groundColor.set("#2a3042").lerp(this.c2 || (this.c2 = new T.Color("#a08a68")), day); } else if (O.mirror && !S.environment && W.env) S.environment = W.env.texture;
    /* the colour temperature, 50 is neutral: only the light itself is tinted, that costs nothing */ const w = O.warm_ / 50 - 1, r = 1 + .14 * w, g = 1 + .01 * w, b = 1 - .24 * w, tint = q => { q.r *= r; q.g *= g; q.b *= b; }; tint(W.sun.color); tint(W.sky.color); tint(W.sky.groundColor);
  }
  tick(dt) {
    this.look(); this.since += dt; if (this.wait > 0 && (this.wait -= dt) <= 0) this.W.broomed = null;
    const W = this.W, x = W.look.x, z = W.look.z, R = this.far, a = this.at, G = W.guest && W.guest.api; if (G && G.B && G.B.detail) G.B.detail(G.sorting ? O.olives_ : O.olived_);
    if (!a || Math.hypot(a[0] - x, a[1] - z) > 1.5 || a[2] !== R) { this.at = [x, z, R]; if (R < Infinity || a && a[2] !== R) W.broom(); for (const u of this.unit) { const box = u.k === "city" ? !O.cityd_ : u.k === "south" ? !O.southd_ : false, off = !O[u.k] || (u.box ? !box : box && !!u.o.userData.town) || u.k === "walls" && !O.walls_ && !u.first || (!LAND.includes(u.k) || O.fog_ > 1) && Math.hypot(Math.max(u.x0 - x, 0, x - u.x1), Math.max(u.z0 - z, 0, z - u.z1)) > R; if (off !== u.off) { u.off = off; if (!u.o.isLight) u.o.layers.mask = off || u.sunk ? 2 : 1; } } const c = W.olives.cut; if (R < Infinity) { W.olives.cut = { x, z, r: R }; W.olives.at = null; } else if (c) { W.olives.cut = null; W.olives.at = null; } }
    this.horizon(); if ((this.slow -= dt) < 0) { this.slow = .4; const l = this.move.slice(), add = (m, k) => { for (const o of m || []) l.push([o, k]); }; for (const m of [W.people, W.rides]) add(m && m.values(), "workers"); for (const m of [W.crowd, W.hosts, W.seekers]) add(m && m.values && m.values(), "people"); if (W.units) l.push([W.units.g, "workers"]); if (this.body) l.push([this.body, "man"]);
      const was = this.veiled || new Set(), now = this.veiled = new Set(); for (const [o, k] of l) { if (!o || !o.isObject3D) continue; const p = o.position; if (!O[k] || k !== "man" && (p.x || p.z) && Math.hypot(p.x - x, p.z - z) > R) { now.add(o); veil(o, true); } else if (was.has(o)) veil(o, false); } }
  }
  /* The hills and the river are single shapes too wide to be left out by their place. When nine looks along the upper edge of the picture all end on the ground near you, everything below them does too, and neither can be seen; full fog hides the river as well */
  horizon() {
    const W = this.W, c = W.cam, e = c.position, v = this.ray || (this.ray = new T.Vector3()); let end = 0; c.updateMatrixWorld(); for (let i = 0; i < 9 && end < 1e9; i++) { v.set(-1.1 + i * .275, 1.15, .5).unproject(c).sub(e).normalize(); let t = 2; if (v.y < -.01) for (; t < 170; t += 2) if (W.rough(e.x + v.x * t, e.z + v.z * t) > e.y + v.y * t) break; end = v.y < -.01 && t < 170 ? Math.max(end, t) : 1e9; }
    const wet = riverAt(e.x, e.z) - 16, dry = wet > end || O.fog_ > 1 && riverAt(W.look.x, W.look.z) - 16 > this.far; this.wide = this.wide || this.unit.filter(u => u.k === "hills" || u.k === "river"); for (const u of this.wide) { const sunk = u.k === "hills" ? end < 1e9 : dry; if (sunk !== !!u.sunk) { u.sunk = sunk; if (!u.o.isLight) u.o.layers.mask = sunk || u.off ? 2 : 1; } }
  }
  /* true: the flat pictures stand for the grass. dt: since the last picture */
  mow(dt = .016) {
    const W = this.W, L = this.lawn; if (!L) return true; const blades = O.grass && O.grass_ === 3, on = O.grass && !blades && !(!W.eye && !W.guest && W.look.d > (L.tiny ? 66 : 74)); L.tiny = !on && O.grass && !blades; let [now, was] = L.two;
    /* from above you see more of it, with wider gaps; it ends softly */ const x = W.look.x, z = W.look.z, up = !W.eye && !W.guest, [R0, E0] = [[16, .9], [22, .8], [30, .72]][Math.min(2, O.grass_)], R = Math.min(up ? clamp(W.look.d * .9, R0, 46) : R0, this.far), /* two widths, a little apart, or it would go to and fro */ wide_ = up && W.look.d > (L.wide ? 24 : 28), E = wide_ ? E0 * 1.4 : E0; L.wide = wide_;
    if (Math.hypot(L.round.value.x - x, L.round.value.y - z) > 30) { L.R = R; now.fade.value = on ? 1 : 0; } else L.R += (R - L.R) * (1 - Math.exp(-dt * 4)); L.round.value.set(x, z, Math.max(.01, L.R));
    /* where nets lie */ { const l = []; if (W.guest) l.push([W.guest.g.position, 6.2]); if (W.crews) for (const k of W.crews.values()) if (k.g.visible) l.push([k.g.position, 3.4]); for (const k of W.rests.values()) if (k.net) l.push([k.position, 3.4]); if (W.units && W.units.nets) for (const [i, c] of W.units.nets) if (c.G.visible) l.push([W.slots[i], 3.4]); for (const q of L.laid.values()) q.on = false; for (const [p, r] of l) { const k = Math.round(p.x) + "," + Math.round(p.z), q = L.laid.get(k); if (q) { q.on = true; q.r = Math.max(r, q.r - dt * 5); } else L.laid.set(k, { x: p.x, z: p.z, r, s: 0, on: true }); } for (const [k, q] of L.laid) if ((q.s = clamp(q.s + (q.on ? dt * 3 : -dt * 1.2), 0, 1)) <= 0 && !q.on) L.laid.delete(k); const a = [...L.laid.values()].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); L.flat.value.forEach((v, i) => { const q = a[i]; if (q) v.set(q.x, q.z, q.r, q.s); else v.set(0, 0, 1, 0); }); }
    /* another pattern, or none at all: what stands there goes, the new one comes */ const kind = on ? E : 0; if (kind !== L.kind && was.fade.value >= 0) { L.kind = kind; L.two = [now, was] = [was, now]; was.fade.value = was.visible ? -Math.max(.001, 1 - Math.min(1, now.fade.value || 1)) : 0; now.fade.value = on ? .001 : 0; now.visible = false; if (on) this.lawnAt = null; }
    const step = dt / .6; if (was.fade.value < 0 && (was.fade.value -= step) <= -1) { was.fade.value = 0; was.visible = false; } if (now.fade.value > 0) now.fade.value = Math.min(1, now.fade.value + step); if (!on || !L.kind) return !blades;
    const far_ = Math.ceil((Math.max(R, L.R) + 2) / 4) * 4, key = L.kind + "|" + far_, a = this.lawnAt; if (a && a[2] === key && Math.hypot(a[0] - x, a[1] - z) < 2) return true; if (this.gap !== L.kind || this.sq.size > 20000) this.sq.clear(); this.gap = L.kind; this.lawnAt = [x, z, key];
    const E_ = L.kind, r = far_ + 2; let n = 0; const q = W.O, col = W.col, X = Math.round(x / E_), Z = Math.round(z / E_), K = Math.ceil(r / E_), wide = E_ / E0 * .3 + .7;
    for (let i = X - K; i <= X + K; i++) for (let j = Z - K; j <= Z + K; j++) { const px = (i + (h2(i, j * 3 + 7) - .5) * .95) * E_, pz = (j + (h2(j, i * 3 + 11) - .5) * .95) * E_, d = Math.hypot(px - x, pz - z); if (d > r || n >= MOST) continue; const k = i * 100003 + j; let y = this.sq.get(k); if (y === undefined) this.sq.set(k, y = h2(i + 5, j) > .8 || !W.okGrass(px, pz) || W.paved(px, pz) ? NaN : W.lay_(px, pz)); if (y !== y) continue;
      const s = (.65 + .7 * h2(i, j + 90)) * wide; q.position.set(px, y - .03, pz); q.rotation.set(0, h2(i, j + 40) * 6.28, 0); q.scale.set(s * 1.3, s * .85, s * 1.3); q.updateMatrix(); now.setMatrixAt(n, q.matrix); const f = h2(Math.floor(px * .16), Math.floor(pz * .16)) * .5 + h2(i, j + 9) * .5; col.setRGB(.62 + .42 * f, .60 + .24 * f, .30 + .16 * f); now.setColorAt(n++, col); }
    now.count = n; now.visible = n > 0; now.instanceMatrix.needsUpdate = now.instanceColor.needsUpdate = true; return true;
  }
}

/* the five levels, always on the page "Settings"; everything else unfolds under Advanced */
export function quality(el, kit, again) {
  el.innerHTML = `<h3>Graphics quality</h3><div class="five" role="group" aria-label="Graphics quality">${LEVELS.map((n, i) => `<button data-q="${i}">${n}</button>`).join("")}</div><p class="now"></p><button class="btn quiet" data-test>Test this device again</button>`;
  const show = () => { for (const b of el.querySelectorAll("[data-q]")) b.setAttribute("aria-pressed", +b.dataset.q === Q.level); const t = el.querySelector(".now"); t.textContent = (Q.auto ? Q.tested ? "Chosen by the test of this device." : "Not tested on this device yet." : "Chosen by you.") + (Q.own ? " With your own changes under Advanced." : "") + " Each level has its own settings for close up, medium and far."; };
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (e.detail) b.blur(); if (b.dataset.q) { kit.choose(+b.dataset.q); show(); if (kit.shown) kit.shown(); } else { kit.again(); again(); } }); kit.changed = show; show();
}

/* the switches, inside the page "Settings". again: saves the farm and starts anew, for the one switch that needs it. The three names at the top choose the view the switches below belong to; they follow the camera by themselves */
export function options(el, kit, again) {
  const row = ([k, n, lv, , , need]) => `<div class="row" data-k="${k}">${need === undefined ? `<label><input type="checkbox" data-c="${k}">${n}</label>` : `<span>${n}</span>`}${!lv ? "" : lv.max ? `<div class="slide"><input type="range" data-r="${k}" min="${lv.min}" max="${lv.max}" step="${lv.step}" aria-label="${n}"><output></output></div>` : `<div class="lv" role="group" aria-label="${n}">${lv.map((q, i) => `<button data-l="${k}" data-i="${i}">${q}</button>`).join("")}</div>`}${TELL[k] ? `<small>${TELL[k]}</small>` : ""}</div>`, part = ([t, l], c = "") => `<section class="${c}"><h3>${t}</h3>${t === "Shadows" ? `<p class="dot"></p>` : ""}${l.map(row).join("")}</section>`;
  el.innerHTML = `<div class="views" role="group" aria-label="View">${VIEWS.map((v, i) => `<button data-v="${i}">${v}</button>`).join("")}</div><p class="now"></p><div class="two"><button data-p="most">This view on high</button><button data-p="usual">Undo my changes</button></div>${part(TREE, "tree")}${EACH.map(q => part(q)).join("")}<h2 class="same">In all three views</h2>${SAME.map(q => part(q)).join("")}`;
  let tab = kit.view; const at = k => k in SETS[3] ? SETS[3] : SETS[tab], val = k => at(k)[k];
  /* what sharpness and distance come to, in a number you can picture */ const dots = () => { const p = el.querySelector(".dot"), q = kit.W.rings[0].shadow, cm = 200 * q.camera.right / q.mapSize.x; p.hidden = tab !== kit.view || !O.shadow; const t = `One dot of the shadow is ${cm < 10 ? cm.toFixed(1) : Math.round(cm)} cm wide on the ground here.`; if (p.textContent !== t) p.textContent = t; }; setInterval(() => { if (el.offsetParent) dots(); }, 500);
  const show = () => {
    for (const b of el.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", +b.dataset.v === tab); el.querySelector(".now").textContent = tab === kit.view ? "You are in this view now. It changes by itself with the camera." : `You are in "${VIEWS[kit.view]}" now. What you set here shows when you get to "${VIEWS[tab]}".`; el.querySelector(".tree").hidden = tab !== 0;
    for (const [k, , lv, , , need] of ROWS) { const r = el.querySelector(`[data-k=${k}]`), c = r.querySelector("[data-c]"), s = r.querySelector("[data-r]"), n = val(k + "_"); if (c) c.checked = val(k); if (s) { s.value = n; s.nextElementSibling.textContent = lv.unit ? n + lv.unit : n >= lv.max ? lv.top || "No limit" : n + " m"; } for (const b of r.querySelectorAll("[data-l]")) b.setAttribute("aria-pressed", n === +b.dataset.i); r.classList.toggle("off", need === undefined ? !val(k) : !!need && !need.split(" ").some(val) || k === "leafd" && val("look_") > 0 || k in MUTES && !val("shadow")); } dots();
  };
  const act = () => { store(); kit.pick(); show(); if (kit.changed) kit.changed(); }; kit.shown = show; kit.seen = () => { tab = kit.view; show(); };
  /* the keys belong to the map again as soon as a switch is set */ el.addEventListener("change", e => { const k = e.target.dataset.c; e.target.blur(); if (!k) return; at(k)[k] = e.target.checked; act(); });
  el.addEventListener("input", e => { const k = e.target.dataset.r; if (!k) return; at(k)[k + "_"] = +e.target.value; at(k)[k] = true; act(); });
  el.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; if (e.detail) b.blur(); const k = b.dataset.l, p = b.dataset.p; if (b.dataset.v) { tab = +b.dataset.v; return show(); } if (k) { at(k)[k + "_"] = +b.dataset.i; at(k)[k] = true; return act(); } if (!p) return;
    if (p === "usual") usual().forEach((o, i) => Object.assign(SETS[i], o)); else for (const [k, , lv] of tab ? OWN : [...OWN, ...TREE[1]]) { at(k)[k] = true; if (lv) at(k)[k + "_"] = k === "fog" ? 0 : lv.max || lv.length - 1; } act();
  });
  show();
}

/* the counter in the corner, always there: pictures a second. While the graphics settings are open also the longest wait, script, graphics chip (only where the browser tells), triangles and draws (Samuel, 30 December 2026) */
export function counter(W) {
  const el = document.createElement("div"); el.id = "count"; document.body.append(el); const gl = W.r.getContext(), Q = gl.getExtension("EXT_disjoint_timer_query_webgl2"), N = { n: 0, t: 0, worst: 0, js: 0 }, big = n => n > 1e6 ? (n / 1e6).toFixed(1) + " M" : Math.round(n / 1e3) + " k"; let asked = [], chip = 0, all = false;
  return {
    /* f draws one picture */
    round(f) { const on = document.body.classList.contains("tuning"); if (on !== all) { all = on; el.classList.toggle("all", on); N.t = 1e9; chip = 0; } if (!on || !Q || asked.length > 3 || gl.isContextLost()) return f(); const q = gl.createQuery(); gl.beginQuery(Q.TIME_ELAPSED_EXT, q); try { f(); } finally { gl.endQuery(Q.TIME_ELAPSED_EXT); asked.push(q); } },
    told(ms, js) {
      if (Q && gl.isContextLost()) asked = []; while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) { const q = asked.shift(); if (!gl.getParameter(Q.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; chip = chip ? chip * .9 + v * .1 : v; } gl.deleteQuery(q); }
      if (N.t >= 1e9) { N.n = N.t = N.js = N.worst = 0; } N.n++; N.t += ms; N.js += js; N.worst = Math.max(N.worst, ms); if (N.t < 500) return; const C = W.kit.cost || { tri: 0, n: 0 }, st = C.tri / N.n, sn = C.n / N.n; C.tri = C.n = 0; const f = N.n * 1000 / N.t, i = W.r.info.render;
      el.innerHTML = `<b class="${f < 40 ? "bad" : f < 56 ? "mid" : ""}">${Math.round(f)}</b> fps` + (all ? `\n${(N.t / N.n).toFixed(1)} ms a frame\nslowest ${N.worst.toFixed(0)} ms\nscript ${(N.js / N.n).toFixed(1)} ms${chip ? `\ngraphics ${chip.toFixed(1)} ms` : ""}\n${big(Math.max(0, i.triangles - (C.last || 0)))} triangles\n+ ${big(st)} for shadows\n${Math.round(Math.max(0, i.calls - (C.lastN || 0)))} + ${Math.round(sn)} draws` : ""); N.n = N.t = N.js = N.worst = 0;
    }
  };
}
