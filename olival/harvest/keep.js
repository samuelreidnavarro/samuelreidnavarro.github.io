// what stays under the tree when you stop: which olives still hang, where the fallen ones and the leaves lie, how the nets lie. Small enough for the saved farm
import { rng, clamp } from "./util.js?h=101"; import { top } from "./land.js?h=101"; import { HANG, LOOSE, REST, WAIT, GONE, RAD } from "./bits.js?h=101";
const W = 8.5, pack = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ""; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); }, open = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), put = v => clamp(Math.round((v + W) / (2 * W) * 255), 0, 255), get = b => b / 255 * 2 * W - W;
const down = s => s === LOOSE || s === REST || s === WAIT;
export function keep(B, net) {
  const up = new Uint8Array(Math.ceil(B.N / 8)), lie = [], dirt = []; for (let i = 0; i < B.n; i++) if (i < B.N && B.st[i] === HANG) up[i >> 3] |= 1 << (i & 7); else if (down(B.st[i])) (i < B.N ? lie : dirt).push(...(i < B.N ? [] : [i < B.N + B.nl ? 0 : 1]), put(B.x[i]), put(B.z[i]));
  return { n: B.N, up: pack(up), lie: pack(Uint8Array.from(lie)), dirt: pack(Uint8Array.from(dirt)), nets: net.outs.map(o => +o.toFixed(2)), did: net.did.slice() };
}
/* k: what keep() gave. Without it (a worker was here since) share: how many of the olives are down, they then lie below their branches */
export function restore(B, net, cover, k, share, seed) {
  const r = rng(seed + 41), N = B.N; if (k && k.n !== N) k = null; /* older farms: two halves, one on each side of the trunk */ const o = k && k.nets || [], q = i => typeof o[i] === "number" ? clamp(o[i]) : 1; net.set(o.length === 4 ? [0, 1, 2, 3].map(q) : [q(0), q(0), q(1), q(1)]); if (k && k.did) net.replay(k.did); cover.build(); cover.press();
  const heap = new Map(), lie = (i, x, z) => { x += (r() - .5) * .07; z += (r() - .5) * .07; const c = Math.round(x / .05) * 999 + Math.round(z / .05), m = heap.get(c) || 0; heap.set(c, m + 1); B.x[i] = x; B.z[i] = z; B.y[i] = Math.max(top(x, z), cover.over(x, z)) + .012 + Math.floor(m / 5) * RAD * 1.7; B.loosen(i, 0, 0, 0); B.put(i); };
  if (k) { const up = open(k.up), l = open(k.lie), d = open(k.dirt); let j = 0; for (let i = 0; i < N; i++) if (!(up[i >> 3] >> (i & 7) & 1)) { if (j < l.length) { lie(i, get(l[j]), get(l[j + 1])); j += 2; } else { B.st[i] = GONE; B.put(i); } } for (let j = 0; j < d.length; j += 3) { const i = B.spawn(d[j], 0, 0, 0, 0, 0, 0); if (i >= 0) lie(i, get(d[j + 1]), get(d[j + 2])); } }
  else for (let i = 0; i < N; i++) if (r() < share) { lie(i, B.x[i] + (r() - .5) * .5, B.z[i] + (r() - .5) * .5); if (r() < .06) { const j = B.spawn(0, 0, 0, 0, 0, 0, 0); if (j >= 0) lie(j, B.x[i], B.z[i]); } }
  B.flush();
  /* all four corners were done: it lies in one heap */ if (net.heaped) { for (let i = 0; i < B.n; i++) if (down(B.st[i])) { B.st[i] = REST; if (cover.surf(B.x[i], B.z[i]) > -50) B.net[i] = 0; if (i < N) B.iflex.array[i] = 0; } net.gather(B, cover); net.ease = 1; net.pile(B, cover, 0); B.flush(); }
}
