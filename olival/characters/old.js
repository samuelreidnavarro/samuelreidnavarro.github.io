/* An earlier father: the figure code of that day (old/<commit>.js, made by build/old.mjs), standing and walking as it did then. */
/* Some versions rewrote pieces of three.js itself. Each gets the untouched pieces to begin with, keeps its own in its own materials, and leaves the others alone */
let PURE = null, line = Promise.resolve(); const glue = (s, C) => s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (m, k) => C[k] === undefined ? m : glue(C[k], C));
function own(T, o, id) {
  const C = { ...T.ShaderChunk }, same = Object.keys(C).every(k => C[k] === PURE[k]); for (const k in T.ShaderChunk) if (!(k in PURE)) delete T.ShaderChunk[k]; Object.assign(T.ShaderChunk, PURE); if (same) return;
  o.traverse(m => { for (const t of m.material ? [].concat(m.material) : []) if (!t.userData.own) { t.userData.own = 1; const f = t.onBeforeCompile, k = t.customProgramCacheKey(); t.onBeforeCompile = function (s, r) { f.call(t, s, r); s.vertexShader = glue(s.vertexShader, C); s.fragmentShader = glue(s.fragmentShader, C); }; t.customProgramCacheKey = () => k + id; } });
}
export const former = (T, q) => { const p = line.then(() => bring(T, q)); line = p.catch(() => {}); return p; };
async function bring(T, q) {
  if (!PURE) PURE = { ...T.ShaderChunk }; let M, o; try { M = await import(`./old/${q.id}.js`); o = M.person("Francisco Ribeiro"); } finally { own(T, o || new T.Group(), q.id); } const u = o.userData; u.ph = 0; u.step = 0; const skins = [], lines = []; o.traverse(m => { if (m.isSkinnedMesh) skins.push(m); }); for (const m of skins) m.castShadow = m.receiveShadow = true, m.frustumCulled = false;
  const joints = u.bones || skins[0].skeleton.bones, rest = joints.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]); let was = 0, how = "";
  return { ...q, g: o,
    pose(kind, t) {
      if (kind !== how) { joints.forEach((b, i) => { b.position.copy(rest[i][0]); b.quaternion.copy(rest[i][1]); b.scale.copy(rest[i][2]); }); u.p = null; how = kind; if (kind === "bind") { const s = rest.map(r => r[2]); skins[0].skeleton.pose(); joints.forEach((b, i) => b.scale.copy(s[i])); } }
      if (kind === "bind") return; const dt = Math.max(0, Math.min(.1, t - was)); was = t; if (kind === "walk" && M.walk) { u.step += M.paces(1.25) * dt; M.pose(o, M.walk(o, 1.25), 1); } else M.pose(o, M.stand(t, o, 1), 1);
    },
    edges(on) { if (on && !lines.length) for (const m of skins) { const l = new T.SkinnedMesh(m.geometry, new T.MeshBasicMaterial({ color: "#1b1710", wireframe: true, transparent: true, opacity: .4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); l.bind(m.skeleton, m.bindMatrix); l.frustumCulled = false; m.parent.add(l); lines.push(l); } for (const l of lines) l.visible = on; } };
}
