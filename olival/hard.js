/* Olival: hardcore mode (Samuel, 31 December 2026: "I want you to have a hardcore mode in which this money doesn't go so crazy"). Real prices, real wages, real trees. Only numbers and words; clicker.js asks here when S.s.hard is set.
   A kilo of olives sells, as oil, for PRICE. Everybody who touches it on the way takes a cut of every kilo, so wages can never eat more than what comes in: there are no debts and no dead ends.
   Nothing absurd: no black hole press, no rocket, no tasca on the moon, no airship, bee drones, ray gun or sound press. */
export const PRICE = 1.5, UP = 1.2, HAND = 1.08, SKILL = 1.01, DEARER = 1.05, SIEVE = .03, GROW = 300;
/* price, kilos a minute, what one takes of every kilo */
export const UNIT = {
  picker: [60, 6, .4], pole: [260, 15, .3], rake: [950, 40, .35], shaker: [8000, 200, .18], straddle: [48000, 900, .12], robots: [230000, 4400, .08],
  donkey: [90, 15, .1], ape: [600, 50, .09], tractor: [4800, 170, .07], lorry: [21000, 480, .05], cable: [56000, 2200, .03], drones: [360000, 9000, .03],
  mortar: [80, 12, .2], stones: [600, 45, .16], beam: [4200, 145, .13], hydraulic: [16000, 440, .09], decanter: [52000, 2200, .06],
  bike: [45, 12, .1], van: [700, 55, .1], trailer: [9500, 220, .07], rabelo: [30000, 650, .05], plane: [80000, 3000, .05], train: [420000, 12000, .03],
  door: [35, 12, .02], fair: [300, 36, .12], grocer: [1500, 110, .15], tasca: [7500, 320, .14], super: [28000, 1500, .2], ship: [240000, 7000, .1]
};
/* the four upgrades of a unit, in prices of the unit */ export const UPCOST = [1, 2, 4, 7];
export const TOOL = { shaker1: 400, nets: 250, shaker2: 1600, fold: 9000, shaker3: 6500, blast: 22000, root: 60000, sieve1: 60, sieve2: 700, sieve3: 5000, sieve4: 24000 };
export const LEVEL = { stick: [40, 120, 350, 900], net: [80, 250, 700, 1800], shaker: [300, 900, 2500, 6000], blast: [4000, 8000, 15000, 28000], root: [9000, 16000, 28000, 45000] };
/* the first of a farm's trees, and the terraces */ export const TREES = [12, 12, 16, 20, 25], tree = n => n < 5 ? TREES[n] : Math.ceil(30 * 1.009 ** (n - 4));
export const LAND = [0, 600, 1300, 2600, 4500, 7500, 11000, 15000, 20000, 26000, 33000, 41000, 50000, 60000];
/* the trees: what you see of size, number and thickness is the same as in the normal game, but the kilos grow only like this power of it: 30 to about 90 kg */ export const YIELD = .3;
const kg = x => `Every tree bears ${x}% more`, pct = (a, b) => Math.round((b / a - 1) * 100);
export const GROVE = {
  size: { cost: [250, 2400, 14000, 60000] }, many: { cost: [450, 3800, 18000, 75000] }, big: { cost: [800, 5500, 24000, 90000] },
  fast: { at: [300, 270, 240, 215, 195], cost: [1500, 9000, 32000, 100000], step: ["Drip irrigation", "Rain tanks", "Water at the right hour", "A well of your own"], say: (a, b) => `An empty tree is full again in ${b} seconds, not ${a}` },
  kind: { name: "Better oil", at: [1, 1.1, 1.22, 1.36, 1.5], cost: [2000, 11000, 40000, 120000], step: ["Organic certificate", "Protected origin: Douro", "Early harvest oil", "Gold medal in Lisbon"], pic: ["compost", "prune", "water", "graft"], say: (a, b) => `Every kilo sells for ${pct(a, b)}% more` }
};
export const more = (a, b) => kg(pct(a, b));
/* how large a farm is on the scale of the normal game, from what it earns a second there and here. In between the logarithm goes in a straight line */
const SCALE = [[0, 0], [1, 5], [10, 30], [100, 200], [1e3, 1000], /* from here on spread so that the last chapters of the story do not all come at once */ [1e4, 2000], [1.8e4, 2600], [3e4, 3700], [6e4, 6000], [1e5, 9000], [3e5, 12500], [5e5, 15500], [1e6, 17500], [1e8, 20000]];
export function fame(x) { x = Math.min(x * 60, 30000); for (let i = 1; i < SCALE.length; i++) { const [a, p] = SCALE[i - 1], [b, q] = SCALE[i]; if (x > q && i < SCALE.length - 1) continue; const f = (x - p) / (q - p); return a ? a * (b / a) ** f : b * Math.max(0, f); } }
/* the other way round: euros a minute */ export function minute(y) { for (let i = 1; i < SCALE.length; i++) { const [a, p] = SCALE[i - 1], [b, q] = SCALE[i]; if (y > b && i < SCALE.length - 1) continue; const f = a ? Math.log(y / a) / Math.log(b / a) : y / b, x = p + (q - p) * f, u = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / u) * u; } }
