/* Olival: buildings you can walk into. Every wall is a separate piece, so that the ones between you and the camera can
   step aside, like in a doll's house. Each room has somebody behind the counter. */
import * as T from "./three.min.js?v=106";
import * as D from "./models.js?v=106";
import { h2, height, PLACE } from "./map.js?v=106";

const PI = Math.PI, WOOD = "#a5753f", DARK = "#7a5634", STEEL = "#cfd3d2";

/* ---- the press: a stone mill that crushes, and a screw press that squeezes ---- */
export function presser() {
  const g = new T.Group(), p = new D.Pile();
  p.cyl(1.35, 1.45, .75, 18, "#b7ab93", 0, .38, 0).cyl(1.18, 1.18, .04, 18, "#5b5138", 0, .77, 0).cyl(.1, .12, 1.9, 8, DARK, 0, 1.6, 0);
  p.box(1.9, .34, 1.5, "#b7ab93", 2.9, .17, 0).box(.2, 2.9, .24, DARK, 2.1, 1.45, 0).box(.2, 2.9, .24, DARK, 3.7, 1.45, 0).box(2, .34, .4, DARK, 2.9, 2.85, 0).cyl(.78, .82, .16, 16, STEEL, 2.9, .44, 0).box(.16, .1, .5, STEEL, 2.9, .42, .92, 0, .25); g.add(D.mesh(p, .03));
  const mill = new T.Group(); mill.position.y = 1.33; const stones = [-1, 1].map(s => { const w = new T.Group(); w.position.x = s * .68; w.add(D.mesh(new D.Pile().cyl(.56, .56, .32, 16, "#cdbfa6", 0, 0, 0, 0, PI / 2).box(.34, .18, .9, "#a89a84", 0, 0, 0).box(.34, .9, .18, "#a89a84", 0, 0, 0), .025)); mill.add(w); return w; }); mill.add(D.mesh(new D.Pile().box(2.6, .1, .1, DARK, 0, 0, 0), .02)); g.add(mill);
  const mats = new T.Group(); mats.position.set(2.9, .52, 0); const m = new D.Pile(); for (let i = 0; i < 9; i++) m.cyl(.6, .6, .13, 14, i % 2 ? "#8a7a4a" : "#a08c58", 0, .08 + i * .16, 0).cyl(.55, .55, .04, 14, "#33291f", 0, .16 + i * .16, 0); mats.add(D.mesh(m, .02)); g.add(mats);
  const ram = new T.Group(); ram.add(D.mesh(new D.Pile().cyl(.66, .66, .14, 14, "#5a5a5a", 0, .07, 0).cyl(.12, .12, 1.7, 10, "#8d9698", 0, .95, 0), .025)); const wheel = new T.Group(); wheel.position.y = 1.55; const w = new D.Pile(); w.box(1.9, .1, .1, WOOD, 0, 0, 0).box(.1, .1, 1.9, WOOD, 0, 0, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; w.box(.4, .1, .1, WOOD, Math.cos(a) * .95, 0, Math.sin(a) * .95, -a + PI / 2); } wheel.add(D.mesh(w, .02)); ram.add(wheel); ram.position.set(2.9, 2, 0); g.add(ram);
  const vat = new D.Pile().cyl(.36, .3, .56, 12, STEEL, 2.9, .28, 1.38); g.add(D.mesh(vat, .025)); const oil = new T.Mesh(new T.CylinderGeometry(.32, .32, .03, 14), new T.MeshBasicMaterial({ color: "#c8b428" })), jet = new T.Mesh(new T.CylinderGeometry(.035, .03, .4, 7), oil.material); oil.position.set(2.9, .1, 1.38); jet.position.set(2.9, .42, 1.24); jet.visible = false;
  /* diegetic crushed olives sitting in the granite trough whenever olives wait to be pressed */
  const olp = new D.Pile(); for (let i = 0; i < 18; i++) { const a = i * .35, r = .45 + (i % 3) * .25; olp.ball(.11, ["#26202a", "#1d191f", "#455228"][i % 3], Math.cos(a) * r, .82, Math.sin(a) * r, 1.2, .75, 1.1, 0); }
  const trough = D.mesh(olp, 0, false); trough.visible = false; g.add(oil, jet, trough);
  /* k: how fast the stones go; f: pressure from 0 to 1; done: how far the batch is; kgF/oilF: diegetic hopper & vat levels */
  g.userData = { set(dt, k, f, done, flow, kgF = 0, oilF = 0) { mill.rotation.y += dt * k * 2.6; for (const s of stones) s.rotation.x += dt * k * 3.4; const h = 1 - .42 * Math.max(f * .35, done); mats.scale.y = h; ram.position.y = .54 + 1.44 * h; wheel.rotation.y = -ram.position.y * 14; jet.visible = flow > .03; jet.scale.set(.5 + flow, 1, .5 + flow); const lvl = Math.max(done, oilF); oil.visible = lvl > .02; oil.position.y = .1 + .42 * lvl; trough.visible = kgF > .02; trough.scale.set(1, .4 + .8 * Math.min(1, kgF), 1); } }; g.userData.set(0, 0, 0, 0, 0); return g;
}

/* ---- furniture ---- */
const shelf = (p, x, z, w, ry = 0, n = 3) => { p.at(p.gx + x, p.gy, p.gz + z, ry); p.box(w, .06, .42, WOOD, 0, .1, 0).box(.06, .5 * n + .5, .42, DARK, -w / 2, (.5 * n + .5) / 2, 0).box(.06, .5 * n + .5, .42, DARK, w / 2, (.5 * n + .5) / 2, 0); for (let k = 0; k < n; k++) { const y = .45 + k * .52; p.box(w, .05, .42, WOOD, 0, y, 0); const kind = p.mixed ? Math.floor(h2(k, Math.round(x * 5 + z * 7)) * 4) : 0;
  if (kind === 1) { /* boxes */ for (let i = 0; i < w / .27 - 1; i++) { const q = h2(i + k * 9, Math.round(x * 4 + z)); p.box(.2, .26 + .1 * (Math.floor(i / 3) % 2), .24, ["#c96a3a", "#e2c35a", "#3f7d8a", "#efe3cf", "#8c3f52"][Math.floor(i / 3 + k * 2) % 5], -w / 2 + .2 + i * .27, y + .155 + .05 * (Math.floor(i / 3) % 2), (q - .5) * .05); } continue; }
  if (kind === 2) { /* tins, two high */ for (let i = 0; i < w / .19 - 1; i++) for (let j = 0; j < 2; j++) p.cyl(.075, .075, .15, 8, ["#b23a2c", "#5e8a5a", "#d8b44c", "#d8d2c2"][Math.floor(i / 4 + k) % 4], -w / 2 + .14 + i * .19, y + .1 + j * .155, 0); continue; }
  for (let i = 0; i < w / .2 - 1; i++) { const a = -w / 2 + .15 + i * .2, c = ["#6d7f2e", "#55702f", "#a8432f", "#e2b344", "#3f6d9a", "#8a5a86"][Math.floor(h2(i + k * 7, Math.round(x * 3 + z * 5)) * (p.mixed ? 6 : 2))]; p.cyl(.06, .06, .24, 6, c, a, y + .15, 0).cyl(.02, .035, .1, 5, "#e2c35a", a, y + .31, 0); } } p.at(p.gx, p.gy, p.gz); };
const counter = (p, x, z, w, c = WOOD) => p.box(w, .95, .62, c, x, .48, z).box(w + .12, .07, .74, "#e9dfca", x, .98, z);
const tank = (p, x, z, r = .62, h = 2.4) => p.cyl(r, r, h, 14, STEEL, x, h / 2 + .15, z).add(new T.ConeGeometry(r * 1.03, .35, 14), "#aab2b2", x, h + .32, z).cyl(.05, .05, .16, 6, "#5a5a5a", x, .5, z + r, PI / 2).box(.24, .24, .03, "#f3ebdc", x, h * .62, z + r);

/* what stands inside. x to the right, z towards the door. Returns the places you cannot walk through: [x, z, half width, half depth] */
const INSIDE = {
  mill(p, g) { counter(p, 2.5, -.9, 2.2); shelf(p, 2.7, -2.9, 2.6); p.box(1.3, .7, .05, "#f3ebdc", 2.4, 2.3, -3.18); const m = presser(); m.position.set(-2.6, .12, -1.3); g.add(m); g.userData.press = m; return [[2.5, -.9, 1.2, .4], [2.7, -2.9, 1.4, .3], [-2.6, -1.3, 1.45, 1.4], [.3, -1.3, 1.1, .8]]; },
  coop(p) { counter(p, 0, -.6, 3.4, "#5e8a5a"); for (let i = 0; i < 6; i++) tank(p, -4.9 + i * 1.95, -3.1, .74, 2.7); p.box(4.6, .1, .8, "#33343a", 3.5, .8, 1).box(.1, .8, .7, "#5f7480", 1.5, .4, 1).box(.1, .8, .7, "#5f7480", 5.5, .4, 1); for (let i = 0; i < 4; i++) p.ball(.3, "#29232c", 1.9 + i * 1.05, .95, 1, 1.4, .5, 1, 0); return [[0, -.6, 1.8, .4], [0, -3.1, 5.8, .8], [3.5, 1, 2.3, .45]]; },
  super(p) { p.mixed = 1; for (const x of [-4.6, -2.4]) shelf(p, x, -.6, 3.6, PI / 2, 3); shelf(p, .2, -3.4, 5, 0, 4); shelf(p, 4.6, -3.4, 3, 0, 4); counter(p, 2.6, .6, 2.6, "#c9382b"); p.box(.5, .3, .4, "#33343a", 3.1, 1.17, .6).box(1.7, 1.7, .7, "#e9f0f0", 5.4, .85, -1).box(1.5, .5, .1, "#79aebb", 5.4, 1.2, -.63); return [[-4.6, -.6, .3, 1.8], [-2.4, -.6, .3, 1.8], [.2, -3.4, 2.5, .3], [4.6, -3.4, 1.5, .3], [2.6, .6, 1.4, .4], [5.4, -1, .9, .4]]; },
  city(p) { shelf(p, -1.9, -2.6, 3.4, 0, 4); shelf(p, 1.9, -2.6, 3.4, 0, 4); shelf(p, -3.6, .2, 2.8, PI / 2, 4); counter(p, .6, -.9, 3, "#2f5d92"); p.cyl(.4, .36, 1, 12, DARK, 3, .5, 1.6).cyl(.42, .42, .08, 12, "#5a4326", 3, .75, 1.6).cyl(.42, .42, .08, 12, "#5a4326", 3, .25, 1.6); return [[0, -2.6, 3.7, .3], [-3.6, .2, .3, 1.4], [.6, -.9, 1.6, .4], [3, 1.6, .4, .4]]; },
  own(p, g) { for (let i = 0; i < 2; i++) tank(p, 3.1, -2 + i * 1.4, .56, 2); const m = presser(); m.position.set(-2.1, .12, -1); g.add(m); g.userData.press = m; return [[3.1, -1.3, .6, 1.3], [-2.1, -1, 1.45, 1.4], [.8, -1, 1.1, .8]]; },
  house(p, g) {
    /* the bed */ p.box(1.7, .3, 2.3, DARK, 2.7, .25, -1.5).box(1.6, .22, 2.2, "#fffaf0", 2.7, .5, -1.5).box(1.66, .12, 1.45, "#2f5d92", 2.7, .62, -1.12).box(1.66, .02, .16, "#fffaf0", 2.7, .69, -.75).box(1.2, .16, .4, "#fffaf0", 2.7, .69, -2.25).box(1.7, .95, .1, DARK, 2.7, .55, -2.62).box(.5, .5, .4, WOOD, 1.45, .25, -2.5).cyl(.05, .07, .22, 6, "#e2c35a", 1.45, .61, -2.5).cyl(.15, .2, .2, 8, "#fff2cc", 1.45, .8, -2.5);
    /* the fireplace, a pot over glowing embers */ p.box(1.7, 1.2, .7, "#efe3cf", -2.6, .6, -2.55).box(1, .8, .1, "#2b2420", -2.6, .45, -2.18).box(1.9, .12, .85, DARK, -2.6, 1.25, -2.5).box(1.1, 2.2, .5, "#efe3cf", -2.6, 2.4, -2.65).cyl(.26, .2, .3, 9, "#3a3a3e", -2.6, .42, -2.1).cyl(.07, .07, .25, 6, "#55702f", -3.2, 1.43, -2.4).cyl(.1, .07, .16, 7, "#3f6d9a", -2.1, 1.39, -2.4);
    const fl = new T.Group(); fl.position.set(-2.6, .16, -2.06); const f1 = new T.Mesh(new T.IcosahedronGeometry(.17, 1), new T.MeshBasicMaterial({ color: "#ff7228" })), f2 = new T.Mesh(new T.IcosahedronGeometry(.13, 1), new T.MeshBasicMaterial({ color: "#ffd24a" })); f1.position.set(-.15, 0, -.02); f2.position.set(.14, .03, .02); fl.add(f1, f2); g.add(fl); g.userData.fire = fl;
    /* the table: bread, oil and soup */ p.box(1.9, .08, 1, WOOD, -2.2, .78, .6); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(.09, .76, .09, DARK, -2.2 + a * .82, .39, .6 + b * .4); for (const [a, b] of [[-2.7, -.25], [-1.7, -.25], [-2.7, 1.45], [-1.7, 1.45]]) p.box(.42, .06, .42, WOOD, a, .46, b).box(.36, .44, .36, DARK, a, .22, b).box(.42, .5, .05, WOOD, a, .74, b + (b > 0 ? .2 : -.2)); p.ball(.17, "#b9773a", -2.2, .9, .6, 1.5, .8, 1).cyl(.06, .06, .24, 6, "#6d7f2e", -1.75, .94, .5).cyl(.14, .1, .08, 9, "#fffaf0", -2.7, .86, .35).cyl(.14, .1, .08, 9, "#fffaf0", -2.6, .86, .88);
    /* the wardrobe with a mirror, a rug, a chest (with diegetic growing gold coins & framed organic certificate!) */
    p.box(1.2, 2.1, .55, WOOD, .1, 1.05, -2.6).box(.5, 1.6, .03, "#bcd3da", -.17, 1.1, -2.31).box(.04, .2, .05, "#e2c35a", .2, 1.05, -2.3).box(2.2, .03, 1.5, "#b2452f", 1.3, .07, .9).box(1.9, .035, 1.2, "#e6cf9c", 1.3, .07, .9).box(1, .5, .5, DARK, 3.3, .25, 1.9).box(1.04, .1, .54, WOOD, 3.3, .53, 1.9);
    const gp = new D.Pile(); for (let i = 0; i < 6; i++) gp.cyl(.09, .09, .08 + (i % 3) * .05, 8, i % 2 ? "#f0c846" : "#dfad32", (i % 3 - 1) * .22, .04 + (i % 3) * .025, Math.floor(i / 3) * .16 - .08);
    const gold = D.mesh(gp, .01, false); gold.position.set(3.3, .58, 1.9); g.add(gold); g.userData.gold = gold;
    const cert = new T.Group(), cf = D.mesh(new D.Pile().box(.76, .58, .05, DARK, 0, 0, 0), .012, false), cs = D.sign("BIO · AZEITE", .66, .46, "#f7f0da", "#466832"); cs.position.z = .03; cert.add(cf, cs); cert.position.set(-1.05, 2.1, -2.86); g.add(cert); g.userData.cert = cert;
    return [[2.7, -1.5, .85, 1.15], [1.45, -2.5, .25, .2], [-2.6, -2.5, .9, .45], [-2.2, .6, 1, .75], [.1, -2.6, .6, .3], [3.3, 1.9, .5, .25]];
  },
  garage(p) { p.box(2.4, .9, .6, "#5f7480", -1.6, .45, -2.1).box(2.4, 1, .05, "#a5753f", -1.6, 1.9, -2.42).box(.6, .1, .06, "#5a5a5a", -2.2, 2.1, -2.38).box(.1, .5, .06, "#5a5a5a", -1.4, 1.9, -2.38).box(.1, .6, .06, "#a8432f", -.9, 1.9, -2.38); for (let i = 0; i < 4; i++) p.cyl(.4, .4, .22, 12, "#2a2a2e", 2.6, .12 + i * .23, -1.9); p.box(.7, .8, .5, "#a8432f", 2.9, .4, .6).cyl(.28, .28, .8, 10, "#3f6d9a", 1.8, .4, -2.2); return [[-1.6, -2.1, 1.3, .4], [2.6, -1.9, .4, .4], [2.9, .6, .4, .3], [1.8, -2.2, .3, .3]]; },
  stand(p, g) { /* a bright showroom with the fast one in the middle */ counter(p, 4.4, -1.6, 2.8, "#33424f"); p.box(.5, .34, .06, "#26262a", 4.2, 1.2, -1.7).box(.12, .1, .12, "#26262a", 4.2, 1.02, -1.7).cyl(2.5, 2.5, .12, 28, "#e9e4d8", -2.2, .1, -.3).box(3.6, 1.5, .05, "#c0392b", -2.2, 2.3, -3.86).box(3.3, 1.2, .06, "#f3ebdc", -2.2, 2.3, -3.84).box(.7, .42, .7, "#2f5d92", 6.4, .24, 1.6).box(.7, .5, .14, "#264b76", 6.4, .6, 1.9).cyl(.26, .2, .42, 8, "#b85c38", -6.7, .21, 3).ball(.4, "#587d42", -6.7, .8, 3, 1, 1.3, 1); const s = D.sport(0); s.position.set(-2.2, .16, -.3); s.rotation.y = .7; g.add(s); return [[4.4, -1.6, 1.5, .4], [-2.2, -.3, 1.9, 1.9], [6.4, 1.6, .4, .4], [-6.7, 3, .3, .3]]; },
  tools(p) { /* a wall of tools, nets in rolls, boots, buckets */ counter(p, 1.4, -.9, 2.8); p.box(6.6, 1.7, .06, "#8a6a42", 0, 1.9, -2.66); for (let i = 0; i < 13; i++) { const x = -3 + i * .5, k = i % 4; k === 0 ? p.box(.06, 1.1, .06, WOOD, x, 1.9, -2.58).box(.34, .1, .08, STEEL, x, 2.42, -2.56) : k === 1 ? p.cyl(.025, .025, 1.3, 5, "#b9c0c2", x, 1.9, -2.56).box(.12, .24, .1, "#e2762c", x, 1.3, -2.56) : k === 2 ? p.box(.3, .12, .05, "#c9382b", x, 2.3, -2.58).box(.05, .5, .05, WOOD, x, 2, -2.58) : p.cyl(.16, .16, .05, 10, "#d2c29d", x, 2, -2.58, PI / 2); }
    for (let k = 0; k < 3; k++) p.cyl(.24, .24, 1.7, 9, ["#4f7a4a", "#3f6d4a", "#5e8a5a"][k], -2.6 + (k % 2) * .25, .26 + Math.floor(k / 2) * .44, .3 + k * .42 - Math.floor(k / 2) * .6, 0, PI / 2); for (let k = 0; k < 4; k++) p.cyl(.2, .15, .32, 9, "#9fb0b5", 2.9, .16 + k * .13, 1.5); p.box(1.4, .08, .4, WOOD, -2.6, .7, -1.7); for (let k = 0; k < 4; k++) p.box(.16, .3, .18, "#6b4a2c", -3.1 + k * .34, .9, -1.72).box(.16, .1, .3, "#5a3d24", -3.1 + k * .34, .79, -1.66); p.box(1.3, .7, .06, DARK, -2.6, .36, -1.86); return [[1.4, -.9, 1.5, .4], [-2.5, .6, .95, .55], [-2.6, -1.7, .8, .3], [2.9, 1.5, .25, .25]]; },
  tech(p, g) { /* a robot and a drone on white stands, screens on the wall */ counter(p, 3, -1.2, 2.6, "#e9f0f2"); p.cyl(1.25, 1.35, .22, 24, "#ffffff", -3.4, .15, -.9).cyl(.9, 1, .9, 20, "#ffffff", -.4, .45, -1.7).box(2.6, 1.3, .08, "#26262a", -2.6, 2.1, -3.56).box(2.4, 1.1, .09, "#3fa7b8", -2.6, 2.1, -3.55).box(1.3, 1.3, .08, "#26262a", 2.9, 2.1, -3.56).box(1.1, 1.1, .09, "#e2a23a", 2.9, 2.1, -3.55).box(2.2, .7, .7, "#ffffff", 3.9, .35, 1.9); for (let k = 0; k < 4; k++) p.cyl(.05, .05, .3, 6, "#33424f", 3.1 + k * .5, .85, 1.9).ball(.09, "#5fbf7a", 3.1 + k * .5, 1.04, 1.9);
    const r = D.robot(), d = D.drone(); r.position.set(-3.4, .26, -.9); r.rotation.y = .5; d.position.set(-.4, 1.05, -1.7); d.rotation.y = -.4; g.add(r, d); return [[3, -1.2, 1.4, .4], [-3.4, -.9, 1.2, 1.2], [-.4, -1.7, .9, .9], [3.9, 1.9, 1.15, .4]]; },
  cafe(p, g) { /* three computers in a row, the bar with the coffee machine, a small table */
    counter(p, 3.2, -1.3, 2.8, "#7d4a78"); shelf(p, 3.3, -3.2, 2.8, 0, 3); p.box(.8, .55, .5, STEEL, 4.1, 1.3, -1.3).box(.5, .08, .3, "#26262a", 4.1, 1.62, -1.3).cyl(.05, .04, .1, 8, "#fffaf0", 3.3, 1.06, -1.1).cyl(.05, .04, .1, 8, "#fffaf0", 3.1, 1.06, -1.2);
    p.box(5.4, .07, .8, WOOD, -2.3, 1, -2.95); for (const x of [-4.9, -3.2, -1.4, .3]) p.box(.07, 1, .7, DARK, x, .5, -2.95);
    const glow = new D.Pile(), S = ["#7fc4d6", "#9ad0a0", "#e6c36a"]; for (let i = 0; i < 3; i++) { const x = -4 + i * 1.7; p.box(.92, .6, .06, "#26262a", x, 1.5, -3.12).box(.1, .2, .1, "#26262a", x, 1.12, -3.14).box(.36, .03, .24, "#26262a", x, 1.05, -3.1).box(.62, .03, .2, "#e9e4d8", x, 1.05, -2.74).box(.1, .03, .14, "#e9e4d8", x + .45, 1.05, -2.74); glow.box(.84, .52, .02, S[i], x, 1.5, -3.08).box(.5, .04, .025, "#ffffff", x - .1, 1.66, -3.08).box(.62, .03, .025, "#ffffff", x, 1.56, -3.08).box(.56, .03, .025, "#ffffff", x - .03, 1.48, -3.08); }
    g.add(new T.Mesh(glow.geo(), new T.MeshBasicMaterial({ vertexColors: true })));
    p.box(1.9, .7, .05, "#f3ebdc", -2.3, 2.5, -3.36).cyl(.24, .24, .02, 16, "#3f7fa8", -2.8, 2.5, -3.32, PI / 2).box(.9, .06, .03, "#7d4a78", -1.95, 2.62, -3.32).box(.7, .05, .03, "#7d4a78", -2.05, 2.46, -3.32);
    p.cyl(.55, .55, .06, 14, WOOD, 3.4, .78, 1.6).cyl(.06, .06, .78, 6, DARK, 3.4, .39, 1.6); for (const s of [-1, 1]) p.cyl(.24, .24, .06, 10, "#7d4a78", 3.4 + s * .95, .5, 1.6).cyl(.04, .04, .5, 6, DARK, 3.4 + s * .95, .25, 1.6); p.cyl(.26, .2, .42, 8, "#b85c38", -4.6, .21, 2.6).ball(.42, "#587d42", -4.6, .85, 2.6, 1, 1.3, 1);
    return [[3.2, -1.3, 1.5, .4], [3.3, -3.2, 1.5, .3], [-2.3, -2.95, 2.75, .42], [3.4, 1.6, .6, .6], [-4.6, 2.6, .3, .3]];
  },
  bank(p) {
    /* mahogany teller desk with brass bars, green banker's lamp, steel vault door & velvet seating */
    counter(p, 0, -.75, 4.2, "#634128");
    for (let i = 0; i < 9; i++) p.cyl(.022, .022, .72, 6, "#d9b44a", -1.8 + i * .45, 1.38, -.46);
    p.box(3.8, .06, .06, "#d9b44a", 0, 1.74, -.46).box(.46, .08, .32, "#f3e8d0", -1.1, 1.05, -.75).cyl(.05, .07, .24, 6, "#d9b44a", 1.25, 1.14, -.7).box(.24, .14, .18, "#356b46", 1.25, 1.32, -.7);
    /* heavy round steel vault door on the back wall */
    p.box(1.9, 2.2, .16, "#7b848a", -2.1, 1.1, -2.72).cyl(.66, .66, .16, 14, "#5d666c", -2.1, 1.15, -2.6, PI / 2).cyl(.28, .28, .12, 10, "#d9b44a", -2.1, 1.15, -2.5, PI / 2);
    /* ledger bookcase with leather-bound account books & waiting armchair */
    p.box(2.2, 1.9, .4, DARK, 2.3, .95, -2.55);
    for (let k = 0; k < 3; k++) { const y = .45 + k * .52; p.box(2.1, .05, .42, WOOD, 2.3, y, -2.52); for (let i = 0; i < 9; i++) p.box(.14, .32 + (i % 3) * .04, .28, ["#7a2f2a", "#2f4d6e", "#3e6340", "#8a6638", "#5a4258"][(i + k * 2) % 5], 1.48 + i * .2, y + .2, -2.48); }
    p.box(.85, .44, .82, "#356b46", -2.65, .24, 1.45).box(.85, .56, .18, "#2c593a", -2.65, .64, 1.78).cyl(.28, .22, .45, 8, "#b85c38", 2.85, .22, 1.75).ball(.38, "#587d42", 2.85, .74, 1.75, 1, 1.2, 1, 1);
    return [[0, -.75, 2.2, .42], [2.3, -2.55, 1.2, .35], [-2.65, 1.45, .5, .5], [2.85, 1.75, .35, .35]];
  }
};

/* where your own things stand in a press: the middle of the crates with olives, and the middle of the table with your bottles */
const STOCK = { mill: [[-2.75, 2.05], [3.95, 1.55]], coop: [[-4.5, 1.9], [5.6, 2.55]], own: [[-2.65, 1.95], [3.65, 1.45]],
  /* in the shops only a table with the bottles you brought; 1: it stands along the front */ super: [null, [5.2, 2.1]], city: [null, [-1.75, 2.4], 1] };
const ROOMY = 240, TABLE = 72; /* kg of olives and bottles that fit inside; what is more stands outside */
/* one crate: a wooden box, and the olives in it as a heap of their own that rises */
function crate20() {
  const p = new D.Pile(), W = "#b98f55"; p.box(.92, .05, .66, "#8a6638", 0, .04, 0); for (const y of [.13, .28, .43]) p.box(.96, .11, .04, W, 0, y, .33).box(.96, .11, .04, W, 0, y, -.33).box(.04, .11, .66, W, .46, y, 0).box(.04, .11, .66, W, -.46, y, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(.07, .5, .07, "#a67c46", a * .43, .25, b * .29);
  const o = new D.Pile(); o.box(.88, .06, .6, "#231d26", 0, -.03, 0); for (let i = 0; i < 70; i++) { const x = (i % 10) / 9 - .5, z = Math.floor(i / 10) / 6 - .5; o.ball(.052, ["#26202a", "#1d191f", "#3d2a3c", "#2f2733", "#56632f"][Math.floor(h2(i, 5) * 4.6)], x * .8 + h2(i, 1) * .05, .02 + (.25 - x * x) * .16 + h2(i, 2) * .03, z * .52 + h2(i, 3) * .04, 1.2, 1, 1, 0); }
  return [D.mesh(p, .014), D.mesh(o, 0, false)];
}
/* id, middle, size, colours, and who works there */
export const ROOMS = {
  mill: { w: 9, d: 6.6, h: 3.5, ry: 0, wall: "#e9dfca", trim: "#5e8a5a", roof: "gable", dx: .4, door: 2.2, sign: ["LAGAR", 3, .6, "#5e8a5a"], host: ["Senhor Albano", 2.4, -1.8] },
  coop: { w: 12.4, d: 8, h: 3.9, ry: 0, wall: "#e4ddcd", trim: "#5e8a5a", roof: "saw", dx: -.4, door: 3, sign: ["COOPERATIVA", 5.4, .7, "#5e8a5a"], host: ["Dona Teresa", 0, -1.5] },
  super: { w: 12.6, d: 7.6, h: 3.6, ry: 0, wall: "#efeae0", trim: "#c9382b", roof: "flat", dx: .4, door: 2.8, sign: ["SUPERMERCADO", 7, .8, "#c9382b"], host: ["Sónia Prates", 2.4, -.4] },
  city: { w: 8.2, d: 6, h: 3.5, ry: 0, wall: "#f3ebdc", trim: "#2f5d92", roof: "gable", dx: 1.4, door: 2, sign: ["AZEITES", 4, .7, "#2f5d92"], host: ["Senhor Vasconcelos", .6, -1.75] },
  house: { w: 8, d: 6, h: 3.4, ry: 0, wall: "#f8efdd", trim: "#2f5d92", roof: "gable", dx: .5, door: 1.5 },
  garage: { w: 7, d: 5.4, h: 3.3, ry: 0, wall: "#dfe3dc", trim: "#5f7480", roof: "gable", dx: .5, door: 3.4, sign: ["GARAGEM", 3.4, .6, "#5f7480"], host: ["Zeca", -.3, -.7] },
  own: { w: 8.4, d: 6, h: 3.5, ry: 0, wall: "#ece4d4", trim: "#5c6a58", roof: "gable", dx: .5, door: 2.6, sign: ["LAGAR", 2.6, .55, "#5c6a58"] },
  stand: { w: 15, d: 8, h: 4, ry: 0, wall: "#eef0ee", trim: "#33424f", roof: "flat", dx: .8, door: 3, sign: ["STAND DOURO", 6, .8, "#33424f"], host: ["Carla Meireles", 4.4, -2.6] },
  tools: { w: 7.6, d: 5.6, h: 3.4, ry: 0, wall: "#f2dfae", trim: "#7a4a2a", roof: "gable", dx: -.4, door: 2, sign: ["FERRAGENS", 3.4, .6, "#7a4a2a"], host: ["Senhor Firmino", 1.4, -1.75] },
  tech: { w: 11, d: 7.4, h: 3.8, ry: 0, wall: "#f4f7f7", trim: "#2b8a99", roof: "flat", dx: 0, door: 2.6, sign: ["ROBÓTICA", 5, .85, "#2b8a99"], host: ["Marta Quintela", 3, -2.2] },
  cafe: { w: 10.6, d: 7, h: 3.6, ry: 0, wall: "#f6e3cf", trim: "#7d4a78", roof: "flat", dx: .4, door: 2.2, sign: ["CIBERCAFÉ", 4.6, .8, "#7d4a78"], host: ["Vera Falcão", 3.2, -2.3] },
  bank: { w: 7.4, d: 5.8, h: 3.8, ry: 0, wall: "#eee7d8", trim: "#2d4c68", roof: "flat", dx: 0, door: 2.2, sign: ["BANCO DO DOURO", 4.6, .68, "#2d4c68"], host: ["Dr. Henrique", 0, -1.65] }
};

export class Room {
  constructor(id, scene, solid) {
    const o = ROOMS[id], [x, z] = PLACE[id], { w, d, h, dx, door, trim } = o, c = Math.cos(o.ry), T0 = .2, H = 2.55, g = this.g = new T.Group(); Object.assign(this, { id, x, z, w, d, h, c, o, y: height(x, z) + .06 });
    g.position.set(x, this.y, z); g.rotation.y = o.ry; scene.add(g); this.walls = [];
    const add = (nx, nz, make) => { const p = new D.Pile(), v = new D.Pile(); make(p, v); const m = D.mesh(p, .045); if (v.p.length) m.add(new T.Mesh(v.geo(), D.glow)); g.add(m); this.walls.push({ m, nx, nz }); }, low = "#cbbfa6";
    const win = (p, v, x, y, z, s) => { if (s) { p.box(.32, 1.05, 1.15, "#fffaf0", x, y, z); v.box(.36, .85, .95, "#fff", x, y, z); } else { p.box(1.15, 1.05, .32, "#fffaf0", x, y, z); v.box(.95, .85, .36, "#fff", x, y, z); } };
    add(0, -1, (p, v) => { p.box(w, h + 3, T0, o.wall, 0, h / 2 - 1.5, -d / 2).box(w + .06, .4, T0 + .08, trim, 0, .2, -d / 2); /* only where no shelf or board hangs in front */ if (!["coop", "city", "mill", "super", "tools", "tech", "bank", "cafe"].includes(id)) win(p, v, w * .3, 2, -d / 2); D.rear(p, v, w, d, h, trim, ["house", "garage", "own", "stand"].includes(id)); });
    for (const s of [-1, 1]) add(s, 0, (p, v) => { p.box(T0, h + 3, d, o.wall, s * w / 2, h / 2 - 1.5, 0).box(T0 + .08, .4, d + .06, trim, s * w / 2, .2, 0); win(p, v, s * w / 2, 1.9, .9, 1); win(p, v, s * w / 2, 1.9, -d / 2 + 1.3, 1); });
    const L = dx - door / 2 + w / 2, R = w / 2 - dx - door / 2, zf = d / 2; add(0, 1, (p, v) => {
      p.box(L, h + 3, T0, o.wall, -w / 2 + L / 2, h / 2 - 1.5, zf).box(R, h + 3, T0, o.wall, w / 2 - R / 2, h / 2 - 1.5, zf).box(door, h - H, T0, o.wall, dx, H + (h - H) / 2, zf).box(L, .4, T0 + .08, trim, -w / 2 + L / 2, .2, zf).box(R, .4, T0 + .08, trim, w / 2 - R / 2, .2, zf).box(.16, H, .34, trim, dx - door / 2, H / 2, zf).box(.16, H, .34, trim, dx + door / 2, H / 2, zf).box(door + .3, .18, .34, trim, dx, H, zf);
      /* the door stands open */ if (id !== "super" && id !== "house" && id !== "stand" && id !== "tech") for (const s of door > 2.5 ? [-1, 1] : [-1]) { const q = door > 2.5 ? door / 2 : door; p.box(.08, H - .15, q * .92, trim, dx + s * (door / 2 + .02), H / 2, zf + .16 + q * .46); }
      if (id === "bank") for (const sx of [-1, 1]) p.cyl(.22, .26, h, 10, "#dfd6c3", sx * (door / 2 + .55), h / 2, zf + .38).box(.62, .22, .62, "#d4cab5", sx * (door / 2 + .55), h - .05, zf + .38).box(.64, .22, .64, "#d4cab5", sx * (door / 2 + .55), .12, zf + .38);
      const n = Math.floor((L - .7) / 1.7), m = Math.floor((R - .7) / 1.7); for (let i = 0; i < n; i++) win(p, v, -w / 2 + L * (i + 1) / (n + 1), 1.75, zf); for (let i = 0; i < m; i++) win(p, v, w / 2 - R * (i + 1) / (m + 1), 1.75, zf);
    });
    if (id === "house") { /* your own door hangs on hinges, see swing() */ const q = new D.Pile(), n = door - .2; q.box(n, H - .15, .09, trim, n / 2, H / 2, 0); for (const y of [.75, 1.8]) q.box(n * .68, .75, .13, "#3f74a8", n / 2, y, 0); q.ball(.055, "#e2c35a", n - .14, 1.15, .09).ball(.055, "#e2c35a", n - .14, 1.15, -.09); this.leaf = D.mesh(q, .03); this.leaf.position.set(dx - door / 2 + .1, 0, zf + .06); this.walls[3].m.add(this.leaf);
      /* the blanket over somebody in bed */ const b = new D.Pile(); b.box(1.62, .16, 1.36, "#2f5d92", 2.7, .74, -1).box(1.02, .4, 1.3, "#2f5d92", 2.7, .88, -.98).box(1.06, .1, .22, "#fffaf0", 2.7, 1.06, -1.54); this.cover = D.mesh(b, .02); this.cover.visible = false; g.add(this.cover); }
    const f = new D.Pile(); f.box(w, .5, d, id === "garage" || id === "coop" || id === "stand" || id === "tech" ? "#b8b2a6" : "#c9a878", 0, -.2, 0).box(door + .8, .16, 1.2, "#cfc4b0", dx, -.06, zf + .5); if (id !== "garage" && id !== "coop") for (let i = 1; i < w / .9; i++) f.box(.03, .02, d - .2, low, -w / 2 + i * .9, .055, 0); const fl = D.mesh(f, 0); fl.castShadow = false; g.add(fl);
    const top = this.top = new T.Group(), r = new D.Pile(), TILE = "#c4643f"; r.box(w - .1, .1, d - .1, "#efe3cf", 0, h + .02, 0); if (o.roof === "gable") r.roof(w + .8, d * .34, d + .9, TILE, 0, h, 0).box(.5, 1.2, .5, o.wall, w * .3, h + d * .26, -d * .16).box(.62, .14, .62, TILE, w * .3, h + d * .26 + .66, -d * .16); else if (o.roof === "saw") for (let i = 0; i < 4; i++) r.at(-w * 3 / 8 + i * w / 4, 0, 0, PI / 2).roof(d + .3, 1.2, w / 4, "#8c9aa0", 0, h, 0); else r.box(w + .5, .5, d + .5, trim, 0, h + .28, 0).box(w * .6, .14, 1.6, trim, dx, 2.75, zf + .75);
    r.at(0, 0, 0); if (id === "coop") for (let i = 0; i < 3; i++) r.cyl(.95, .95, 4.6, 12, STEEL, w / 2 + 1.25, 1.9, -2.4 + i * 2.1).add(new T.ConeGeometry(1, .7, 12), "#aab2b2", w / 2 + 1.25, 4.55, -2.4 + i * 2.1);
    top.add(D.mesh(r, .05)); g.add(top);
    if (o.sign) { const s = D.sign(o.sign[0], o.sign[1], o.sign[2], o.sign[3], "#fffaf0"); s.position.set(dx, o.roof === "flat" ? h + .28 : h - .42, zf + (o.roof === "flat" ? .29 : .13)); if (o.roof === "flat") s.scale.setScalar(.62); this.walls[3].m.add(s); }
    const q = new D.Pile(); q.gx = q.gy = q.gz = 0; const hard = INSIDE[id](q, g); g.add(D.mesh(q, .022)); this.press = g.userData.press;
    if (STOCK[id]) this.stocking(hard);
    const S = (lx, lz, hw, hd, only) => solid.push([x + lx * c, z + lz * c, 0, hw, hd, h, id, only]); S(0, -d / 2, w / 2, .12); S(-w / 2, 0, .12, d / 2); S(w / 2, 0, .12, d / 2); S(-w / 2 + L / 2, zf, L / 2 - .05, .12); S(w / 2 - R / 2, zf, R / 2 - .05, .12); S(0, 0, w / 2, d / 2, "camera"); for (const b of hard) S(...b); if (id === "coop") S(w / 2 + 1.25, 0, .9, 3.3);
    this.doorAt = [x + dx * c, z + (zf + 1.6) * c]; if (o.host) this.host = { id: "h" + id, room: id, name: o.host[0], x: x + o.host[1] * c, z: z + o.host[2] * c, a: o.ry, y: this.y + .05 };
  }
  /* your olives in crates and your bottles on a table, exactly as many as there are */
  stocking(hard) {
    const [crates, [bx, bz], flat] = STOCK[this.id], [ox, oz] = crates || [0, 0], s = this.st = new T.Group(), [wood, heap] = crate20(); this.g.add(s); this.boxes = []; if (crates) for (let i = 0; i < 12; i++) { const a = new T.Group(), o = heap.clone(), f = i % 6; a.add(wood.clone(), o); a.position.set(ox + (f % 3 - 1) * 1.02, .05 + Math.floor(i / 6) * .5, oz + (Math.floor(f / 3) - .5) * -.74); a.rotation.y = (h2(i, 9) - .5) * .06; s.add(a); this.boxes.push([a, o]); }
    const t = new D.Pile(), L = flat ? 2.3 : .86, B = flat ? .86 : 2.3; t.box(L, .07, B, WOOD, bx, .84, bz).box(L - .08, .05, B - .08, WOOD, bx, .2, bz); for (const a of [-1, 1]) for (const b of [-1, 1]) t.box(.08, .84, .08, DARK, bx + a * (L / 2 - .06), .42, bz + b * (B / 2 - .07)); s.add(D.mesh(t, .022));
    const slots = [], box = []; for (const y of [.88, .23]) for (let k = 0; k < 3; k++) { const q = (k - 1) * .74, put = (a, b) => flat ? [bx + b, bz + a] : [bx + a, bz + b], [x, z] = put(0, q); box.push([x, y, z, slots.length]); for (let i = 0; i < 12; i++) { const [u, v] = put((i % 3 - 1) * .19, q + (Math.floor(i / 3) - 1.5) * .165); slots.push([u, y + .05, v, .8]); } } this.rack = D.bottleRack(slots, box, flat ? .7 : .62, flat ? .62 : .7); s.add(this.rack.g);
    if (crates) hard.push([ox, oz, 1.55, .74]); hard.push([bx, bz, L / 2 + .02, B / 2]); this.spots = { olives: [ox, oz], oil: [bx, bz] };
  }
  stock(kg, oil) { const n = Math.ceil(Math.min(kg, ROOMY) / 20 - .01); this.boxes.forEach(([a, o], i) => { a.visible = i < 6 || i < n; const f = Math.max(0, Math.min(1, (kg - i * 20) / 20)); o.visible = f > .02; /* no olives above the rim when another crate stands on it */ o.position.y = .1 + (i + 6 < n ? .22 : .36) * f; }); this.rack.set(Math.min(TABLE, Math.floor(oil + .01)), TABLE); return [Math.max(0, kg - ROOMY), Math.max(0, oil - TABLE)]; }
  /* the door opens for whoever comes near and falls shut behind them; tells when it starts to open */
  swing(dt, x, z) { const [a, b] = this.local(x, z), near = Math.hypot(a - this.o.dx, b - this.d / 2) < 2.3, was = this.ajar || 0; this.ajar = was + ((near ? 1 : 0) - was) * Math.min(1, dt * (near ? 6 : 2.6)); this.leaf.rotation.y = -1.75 * this.ajar; const go = near && !this.near; this.near = near; return go; }
  local(px, pz) { return [(px - this.x) * this.c, (pz - this.z) * this.c]; }
  world(lx, lz) { return [this.x + lx * this.c, this.z + lz * this.c]; }
  holds(px, pz, m = 0) { const [a, b] = this.local(px, pz); return Math.abs(a) < this.w / 2 + m && Math.abs(b) < this.d / 2 + m; }
  /* walls between the camera and the room are taken away, but only while you are inside */
  open(cam) { const [a, b] = cam ? this.local(cam.x, cam.z) : [0, 0]; for (const w of this.walls) w.m.visible = !cam || (w.nx ? a * w.nx < this.w / 2 - .5 : b * w.nz < this.d / 2 - .5); this.top.visible = !cam || cam.y < this.y + Math.min(2.3, this.h - .5); }
}
