/* Olival: buildings you can walk into. Every wall is a separate piece, so that the ones between you and the camera can
   step aside, like in a doll's house. */
import * as T from "./three.full.js?v=453";
import * as D from "./models.js?v=453";
import { height, PLACE } from "./map.js?v=453";

const PI = Math.PI, WOOD = "#a5753f", DARK = "#7a5634";

/* what stands inside. x to the right, z towards the door. Returns the places you cannot walk through: [x, z, half width, half depth] */
const INSIDE = {
  house(p, g) {
    /* the bed */ p.box(1.7, .3, 2.3, DARK, 2.7, .25, -1.5).box(1.6, .22, 2.2, "#fffaf0", 2.7, .5, -1.5).box(1.66, .12, 1.45, "#2f5d92", 2.7, .62, -1.12).box(1.66, .02, .16, "#fffaf0", 2.7, .69, -.75).box(1.2, .16, .4, "#fffaf0", 2.7, .69, -2.25).box(1.7, .95, .1, DARK, 2.7, .55, -2.62).box(.5, .5, .4, WOOD, 1.45, .25, -2.5).cyl(.05, .07, .22, 6, "#e2c35a", 1.45, .61, -2.5).cyl(.15, .2, .2, 8, "#fff2cc", 1.45, .8, -2.5);
    /* the fireplace, a pot over glowing embers */ p.box(1.7, 1.2, .7, "#efe3cf", -2.6, .6, -2.55).box(1, .8, .1, "#2b2420", -2.6, .45, -2.18).box(1.9, .12, .85, DARK, -2.6, 1.25, -2.5).box(1.1, 2.2, .5, "#efe3cf", -2.6, 2.4, -2.65).cyl(.26, .2, .3, 9, "#3a3a3e", -2.6, .42, -2.1).cyl(.07, .07, .25, 6, "#55702f", -3.2, 1.43, -2.4).cyl(.1, .07, .16, 7, "#3f6d9a", -2.1, 1.39, -2.4);
    const fl = new T.Group(); fl.position.set(-2.6, .16, -2.06); const f1 = new T.Mesh(new T.IcosahedronGeometry(.17, 1), new T.MeshBasicMaterial({ color: "#ff7228" })), f2 = new T.Mesh(new T.IcosahedronGeometry(.13, 1), new T.MeshBasicMaterial({ color: "#ffd24a" })); f1.position.set(-.15, 0, -.02); f2.position.set(.14, .03, .02); fl.add(f1, f2); g.add(fl); g.userData.fire = fl;
    /* the table: bread, oil and soup */ p.box(1.9, .08, 1, WOOD, -2.2, .78, .6); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.box(.09, .76, .09, DARK, -2.2 + a * .82, .39, .6 + b * .4); for (const [a, b] of [[-2.7, -.25], [-1.7, -.25], [-2.7, 1.45], [-1.7, 1.45]]) p.box(.42, .06, .42, WOOD, a, .46, b).box(.36, .44, .36, DARK, a, .22, b).box(.42, .5, .05, WOOD, a, .74, b + (b > 0 ? .2 : -.2)); p.ball(.17, "#b9773a", -2.2, .9, .6, 1.5, .8, 1).cyl(.06, .06, .24, 6, "#6d7f2e", -1.75, .94, .5).cyl(.14, .1, .08, 9, "#fffaf0", -2.7, .86, .35).cyl(.14, .1, .08, 9, "#fffaf0", -2.6, .86, .88);
    /* the wardrobe with a mirror, a rug, a chest (with diegetic growing gold coins & framed organic certificate!) */
    p.box(1.2, 2.1, .55, WOOD, .1, 1.05, -2.6).box(.5, 1.6, .03, "#bcd3da", -.17, 1.1, -2.31).box(.04, .2, .05, "#e2c35a", .2, 1.05, -2.3).box(2.2, .03, 1.5, "#b2452f", 1.3, .07, .9).box(1.9, .03, 1.2, "#e6cf9c", 1.3, .078, .9).box(1, .5, .5, DARK, 3.3, .25, 1.9).box(1.04, .1, .54, WOOD, 3.3, .53, 1.9);
    const gp = new D.Pile(); for (let i = 0; i < 6; i++) gp.cyl(.09, .09, .08 + (i % 3) * .05, 8, i % 2 ? "#f0c846" : "#dfad32", (i % 3 - 1) * .22, .04 + (i % 3) * .025, Math.floor(i / 3) * .16 - .08);
    const gold = D.mesh(gp, .01, false); gold.position.set(3.3, .58, 1.9); g.add(gold); g.userData.gold = gold;
    const cert = new T.Group(), cf = D.mesh(new D.Pile().box(.76, .58, .05, DARK, 0, 0, 0), .012, false), cs = D.sign("BIO · AZEITE", .66, .46, "#f7f0da", "#466832"); cs.position.z = .03; cert.add(cf, cs); cert.position.set(-1.05, 2.1, -2.86); g.add(cert); g.userData.cert = cert;
    return [[2.7, -1.5, .85, 1.15], [1.45, -2.5, .25, .2], [-2.6, -2.5, .9, .45], [-2.2, .6, 1, .75], [.1, -2.6, .6, .3], [3.3, 1.9, .5, .25]];
  }
};

/* the blanket over somebody who lies in the bed with the feet towards +z: it shows the legs, falls over the edge, and the sheet is turned down */
function blanket() {
  const N = 56, M = 46, P = [], K = [], I = [], ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, c = new T.Color(), blue = new T.Color("#3f5b7c"), cream = new T.Color("#d8c9a6"), linen = new T.Color("#efe8da");
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = (i / N * 2 - 1) * 1.16, v = j / M * 1.72, X = Math.abs(u), over = Math.max(0, X - .83), x = Math.sign(u) * Math.min(X, .83 + .05 * ss(0, .1, over)), z = -1.98 + Math.min(v, 1.58) + (v > 1.58 ? .03 : 0);
    const f = v / 1.58, legs = Math.exp(-Math.pow((Math.abs(x) - .12) / .115, 2)), body = Math.exp(-Math.pow(x / .3, 4)), toes = .16 * Math.exp(-Math.pow((z + .86) / .15, 2)) * legs; let y = .748 + (body * .6 + legs * .4) * (.235 - .05 * f) * ss(-.72, -.92, z) + toes + .02 * Math.sin(x * 9 + z * 5 + 1.3 * Math.sin(z * 4)) * ss(0, .3, X) + .012 * Math.sin(x * 21 - z * 11);
    y -= Math.max(0, over - .02) + (v > 1.58 ? (v - 1.58) : 0); const w = over > 0 ? .02 * Math.sin(z * 15) * ss(0, .2, over) : 0; P.push(x + Math.sign(u) * w, y + (v < .2 ? .018 * Math.sin(Math.min(1, v / .2) * 3.14) + .012 : 0), z); const st = (v * 1.0) % .34; c.copy(v < .2 ? linen : v > .24 && (st > .1 && st < .125 || st > .15 && st < .163) ? cream : blue); K.push(c.r, c.g, c.b); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true;
  /* two pillows to lean on */ const q = new T.SphereGeometry(1, 24, 14), at = q.attributes.position; for (let i = 0; i < at.count; i++) { const e = v => Math.sign(v) * Math.pow(Math.abs(v), .62); at.setXYZ(i, e(at.getX(i)) * .46, at.getY(i) * .13, e(at.getZ(i)) * .27); } q.computeVertexNormals(); const pm = new T.MeshStandardMaterial({ color: "#efe9dd", roughness: .95 }), G = new T.Group(); G.add(m); for (const [y, z, r, w] of [[.86, -2.28, .75, 1.08], [1.03, -2.36, 1.0, 1]]) { const o = new T.Mesh(q, pm); o.position.set(0, y, z); o.rotation.x = r; o.scale.x = w; o.castShadow = o.receiveShadow = true; G.add(o); } return G;
}

/* id, middle, size, colours */
export const ROOMS = {
  mill: { w: 9, d: 6.6, h: 3.5, ry: 0, wall: "#e9dfca", trim: "#5e8a5a", roof: "gable", dx: .4, door: 2.2, sign: ["LAGAR", 3, .6, "#5e8a5a"] },
  coop: { w: 12.4, d: 8, h: 3.9, ry: 0, wall: "#e4ddcd", trim: "#5e8a5a", roof: "saw", dx: -.4, door: 3, sign: ["COOPERATIVA", 5.4, .7, "#5e8a5a"] },
  super: { w: 12.6, d: 7.6, h: 3.6, ry: 0, wall: "#efeae0", trim: "#c9382b", roof: "flat", dx: .4, door: 2.8, sign: ["SUPERMERCADO", 7, .8, "#c9382b"] },
  city: { w: 8.2, d: 6, h: 3.5, ry: 0, wall: "#f3ebdc", trim: "#2f5d92", roof: "gable", dx: 1.4, door: 2, sign: ["AZEITES", 4, .7, "#2f5d92"] },
  house: { w: 8, d: 6, h: 3.4, ry: 0, wall: "#f8efdd", trim: "#2f5d92", roof: "gable", dx: .5, door: 1.5 },
  garage: { w: 7, d: 5.4, h: 3.3, ry: 0, wall: "#dfe3dc", trim: "#5f7480", roof: "gable", dx: .5, door: 3.4, sign: ["GARAGEM", 3.4, .6, "#5f7480"] },
  own: { w: 8.4, d: 6, h: 3.5, ry: 0, wall: "#ece4d4", trim: "#5c6a58", roof: "gable", dx: .5, door: 2.6, sign: ["LAGAR", 2.6, .55, "#5c6a58"] },
  stand: { w: 15, d: 8, h: 4, ry: 0, wall: "#eef0ee", trim: "#33424f", roof: "flat", dx: .8, door: 3, sign: ["STAND DOURO", 6, .8, "#33424f"] },
  tools: { w: 7.6, d: 5.6, h: 3.4, ry: 0, wall: "#f2dfae", trim: "#7a4a2a", roof: "gable", dx: -.4, door: 2, sign: ["FERRAGENS", 3.4, .6, "#7a4a2a"] },
  tech: { w: 11, d: 7.4, h: 3.8, ry: 0, wall: "#f4f7f7", trim: "#2b8a99", roof: "flat", dx: 0, door: 2.6, sign: ["ROBÓTICA", 5, .85, "#2b8a99"] },
  cafe: { w: 10.6, d: 7, h: 3.6, ry: 0, wall: "#f6e3cf", trim: "#7d4a78", roof: "flat", dx: .4, door: 2.2, sign: ["CIBERCAFÉ", 4.6, .8, "#7d4a78"] },
  bank: { w: 7.4, d: 5.8, h: 3.8, ry: 0, wall: "#eee7d8", trim: "#2d4c68", roof: "flat", dx: 0, door: 2.2, sign: ["BANCO DO DOURO", 4.6, .68, "#2d4c68"] }
};

/* you only walk into your own house, in the story of João. The shops are shut: nobody and nothing stands inside (Samuel, 30 December 2026) */
export class Room {
  constructor(id, scene, solid) {
    const o = ROOMS[id], [x, z] = PLACE[id], { w, d, h, dx, door, trim } = o, c = Math.cos(o.ry), T0 = .2, H = 2.55, g = this.g = new T.Group(); Object.assign(this, { id, x, z, w, d, h, c, o, y: height(x, z) + .06 });
    g.position.set(x, this.y, z); g.rotation.y = o.ry; this.walls = []; const zf0 = d / 2; this.doorAt = [x + dx * c, z + (zf0 + 1.6) * c]; if (!scene) { /* a place that only the rules still know: it has no building */ this.gone = true; this.top = new T.Group(); this.holds = () => false; return; } scene.add(g); const shut = id !== "house";
    const add = (nx, nz, make) => { const p = new D.Pile(), v = new D.Pile(); make(p, v); const m = D.mesh(p, .045); if (v.p.length) m.add(new T.Mesh(D.glazed(v), D.glow)); g.add(m); this.walls.push({ m, nx, nz }); }, low = "#cbbfa6";
    const win = (p, v, x, y, z, s) => { if (s) { p.box(.32, 1.05, 1.15, "#fffaf0", x, y, z); v.box(.36, .85, .95, "#fff", x, y, z); } else { p.box(1.15, 1.05, .32, "#fffaf0", x, y, z); v.box(.95, .85, .36, "#fff", x, y, z); }
      if (o.roof === "gable") { /* shutters, open, on the outside */ const e = s ? Math.sign(x) : Math.sign(z), S = .50; for (const f of [-1, 1]) if (s) p.board(1, .045, 1.02, S, trim, x + e * .135, y, z + f * (.60 + S / 2)).box(.10, .08, 1.35, "#cbbfa8", x + e * .17, y - .58, z); else p.board(1, S * .8, 1.02, .045, trim, x + f * (.59 + S * .4), y, z + e * .135).box(1.35, .08, .10, "#cbbfa8", x, y - .58, z + e * .17); } };
    add(0, -1, (p, v) => { p.box(w, h + 3, T0, o.wall, 0, h / 2 - 1.5, -d / 2).box(w + .06, .4, T0 + .08, trim, 0, .2, -d / 2); /* only where no shelf or board hangs in front */ if (!["coop", "city", "mill", "super", "tools", "tech", "bank", "cafe"].includes(id)) win(p, v, w * .3, 2, -d / 2); D.rear(p, v, w, d, h, trim, ["house", "garage", "own", "stand"].includes(id)); });
    for (const s of [-1, 1]) add(s, 0, (p, v) => { p.box(T0, h + 3, d, o.wall, s * w / 2, h / 2 - 1.5, 0).box(T0 + .08, .4, d + .06, trim, s * w / 2, .2, 0); win(p, v, s * w / 2, 1.9, .9, 1); win(p, v, s * w / 2, 1.9, -d / 2 + 1.3, 1); });
    const L = dx - door / 2 + w / 2, R = w / 2 - dx - door / 2, zf = d / 2; add(0, 1, (p, v) => {
      p.box(L, h + 3, T0, o.wall, -w / 2 + L / 2, h / 2 - 1.5, zf).box(R, h + 3, T0, o.wall, w / 2 - R / 2, h / 2 - 1.5, zf).box(door, h - H, T0, o.wall, dx, H + (h - H) / 2, zf).box(L + .02, .4, T0 + .08, trim, -w / 2 + L / 2, .2, zf).box(R + .02, .4, T0 + .08, trim, w / 2 - R / 2, .2, zf).box(.16, H, .34, trim, dx - door / 2, H / 2, zf).box(.16, H, .34, trim, dx + door / 2, H / 2, zf).box(door + .3, .18, .34, trim, dx, H, zf);
      if (shut) for (const s of [-1, 1]) p.box(door / 2 - .1, H - .12, .1, trim, dx + s * door / 4, H / 2, zf).box(.05, .3, .12, "#d8cba8", dx + s * .12, 1.1, zf + .06);
      if (id === "bank") for (const sx of [-1, 1]) p.cyl(.22, .26, h, 10, "#dfd6c3", sx * (door / 2 + .55), h / 2, zf + .38).box(.62, .22, .62, "#d4cab5", sx * (door / 2 + .55), h - .05, zf + .38).box(.64, .22, .64, "#d4cab5", sx * (door / 2 + .55), .12, zf + .38);
      const n = Math.floor((L - .7) / 1.7), m = Math.floor((R - .7) / 1.7); for (let i = 0; i < n; i++) win(p, v, -w / 2 + L * (i + 1) / (n + 1), 1.75, zf); for (let i = 0; i < m; i++) win(p, v, w / 2 - R * (i + 1) / (m + 1), 1.75, zf);
    });
    if (id === "house") { /* your own door hangs on hinges, see swing() */ const q = new D.Pile(), n = door - .2; q.board(2.5, n, H - .15, .07, trim, n / 2, H / 2, 0).box(.05, .22, .09, "#6f5b34", n - .14, 1.12, 0); q.ball(.055, "#e2c35a", n - .14, 1.15, .09).ball(.055, "#e2c35a", n - .14, 1.15, -.09); this.leaf = D.mesh(q, .03); this.leaf.position.set(dx - door / 2 + .1, 0, zf + .06); this.walls[3].m.add(this.leaf);
      this.cover = blanket(); this.cover.position.set(2.7, 0, 0); this.cover.visible = false; g.add(this.cover); }
    const f = new D.Pile(); f.box(w, .5, d, id === "garage" || id === "coop" || id === "stand" || id === "tech" ? "#b8b2a6" : "#c9a878", 0, -.2, 0).box(door + .8, .16, 1.2, "#cfc4b0", dx, -.06, zf + .5); if (id !== "garage" && id !== "coop") for (let i = 1; i < w / .9; i++) f.box(.03, .02, d - .2, low, -w / 2 + i * .9, .055, 0); const fl = D.mesh(f, 0); fl.castShadow = false; g.add(fl);
    const top = this.top = new T.Group(), r = new D.Pile(), TILE = "#c4643f"; r.box(w - .1, .1, d - .1, "#efe3cf", 0, h + .02, 0); if (o.roof === "gable") r.roof(w + .8, d * .34, d + .9, TILE, 0, h, 0).crest(w + .8, d * .34, d + .9, 0, h, 0).box(.5, 1.2, .5, o.wall, w * .3, h + d * .26, -d * .16).box(.62, .14, .62, TILE, w * .3, h + d * .26 + .66, -d * .16); else if (o.roof === "saw") for (let i = 0; i < 4; i++) r.at(-w * 3 / 8 + i * w / 4, 0, 0, PI / 2).roof(d + .3, 1.2, w / 4, "#8c9aa0", 0, h, 0); else r.box(w + .5, .5, d + .5, trim, 0, h + .28, 0)/* gravel within the coloured edge */.box(w - .1, .08, d - .1, "#b7ab95", 0, h + .54, 0).box(w * .6, .14, 1.6, trim, dx, 2.75, zf + .75);
    r.at(0, 0, 0);
    top.add(D.mesh(r, .05)); g.add(top);
    if (o.sign) { const s = D.sign(o.sign[0], o.sign[1], o.sign[2], o.sign[3], "#fffaf0"); s.position.set(dx, o.roof === "flat" ? h + .28 : h - .42, zf + (o.roof === "flat" ? .29 : .13)); if (o.roof === "flat") s.scale.setScalar(.62); this.walls[3].m.add(s); }
    let hard = []; if (!shut) { const q = new D.Pile(); q.gx = q.gy = q.gz = 0; hard = INSIDE[id](q, g); g.add(D.mesh(q, .022)); } else hard.push([dx, zf, door / 2, .12]);
    const S = (lx, lz, hw, hd, only) => solid.push([x + lx * c, z + lz * c, 0, hw, hd, h, id, only]); S(0, -d / 2, w / 2, .12); S(-w / 2, 0, .12, d / 2); S(w / 2, 0, .12, d / 2); S(-w / 2 + L / 2, zf, L / 2 - .05, .12); S(w / 2 - R / 2, zf, R / 2 - .05, .12); S(0, 0, w / 2, d / 2, "camera"); for (const b of hard) S(...b); g.traverse(m => { m.userData.room = 1; });
  }
  /* the door opens for whoever comes near and falls shut behind them; tells when it starts to open */
  swing(dt, x, z) { const [a, b] = this.local(x, z), near = Math.hypot(a - this.o.dx, b - this.d / 2) < 2.3, was = this.ajar || 0; this.ajar = was + ((near ? 1 : 0) - was) * Math.min(1, dt * (near ? 6 : 2.6)); this.leaf.rotation.y = -1.75 * this.ajar; const go = near && !this.near; this.near = near; return go; }
  local(px, pz) { return [(px - this.x) * this.c, (pz - this.z) * this.c]; }
  world(lx, lz) { return [this.x + lx * this.c, this.z + lz * this.c]; }
  holds(px, pz, m = 0) { const [a, b] = this.local(px, pz); return Math.abs(a) < this.w / 2 + m && Math.abs(b) < this.d / 2 + m; }
  /* walls between the camera and the room are taken away, but only while you are inside */
  open(cam) { const [a, b] = cam ? this.local(cam.x, cam.z) : [0, 0]; for (const w of this.walls) w.m.visible = !cam || (w.nx ? a * w.nx < this.w / 2 - .5 : b * w.nz < this.d / 2 - .5); this.top.visible = !cam || cam.y < this.y + Math.min(2.3, this.h - .5); }
}
