/* Olival: the tech tree. Everything the farm can grow into, in one table: from a barrow of compost to a swarm of bee drones (Samuel, 25 December 2026:
   "the whole tech tree needs to be expanded", bigger trees that bear more, an air blaster, a machine that takes the tree by its roots, all together with
   drones and carriers). Only numbers and words, nothing here changes the farm: sim.js keeps what you own in s.tech, goods.js sells it, upgrades.js draws it.
   y: how much more a full tree bears, size: how much bigger the trees stand, ripe: how much sooner they are ripe, sell: how much more the shops order.
   need: what has to be there first, of this table or of the older things (see has() in sim.js). at: where you buy it, always from somebody in the valley */
export const TECH = {
  compost: { name: "Olive compost", price: 120, at: "coop", y: 1.15, need: [], note: "Every tree bears 15% more", text: "What the presses leave over goes back under your trees. Every tree bears 15% more from today." },
  prune: { name: "Pruning course", price: 380, at: "coop", y: 1.2, need: ["compost"], note: "More light in the crowns, 20% more olives", text: "Open the middle, so that a swallow can fly through. The light does the rest: 20% more olives on every tree." },
  water: { name: "Drip irrigation", price: 1200, at: "coop", ripe: 1.15, size: 1.05, need: ["prune"], note: "Ripe sooner, and the trees grow bigger", text: "A black pipe to every tree, and one drop after the other. They ripen sooner and grow a little bigger." },
  graft: { name: "Grafted branches", price: 3800, at: "coop", y: 1.3, size: 1.07, need: ["water"], note: "Bigger crowns, 30% more olives", text: "Two branches of the best tree in the valley on every one of yours. You will see it from the road." },
  fungus: { name: "Root fungus", price: 8500, at: "coop", y: 1.35, size: 1.05, need: ["graft"], note: "Roots twice as deep, 35% more olives", text: "It lives on the roots and feeds them. They go twice as deep and hold like iron. 35% more olives." },
  giant: { name: "Giant olives", price: 24000, at: "coop", y: 1.6, size: 1.08, need: ["fungus", "sensors"], note: "Olives as big as plums, 60% more", text: "Twenty years of work in our little laboratory. Olives as big as plums, and trees that carry them." },
  blast: { name: "Air gun", price: 4200, at: "tech", need: ["shaker3"], own: 1, note: "Rings of air that fly through the crown", text: "Hold it, let it fill, let go. A ring of air flies through the whole crown and shakes the olives off. You can stand eight metres away." },
  ray: { name: "Ray gun", price: 9000, at: "tech", need: ["blast"], own: 1, note: "A beam that every olive lets go for", text: "Hold it on the tree and draw it slowly through the crown. Wherever the beam lands, the olives let go." },
  root: { name: "Root shaker", price: 15000, at: "tech", need: ["blast", "fungus"], own: 1, note: "Shakes the whole tree at once by its roots", text: "It takes hold of the tree where the roots begin, and then the whole tree shakes at once. Hold on tight. Only strong roots can bear it, and yours can." },
  fold: { name: "Self-folding net", price: 3600, at: "tech", need: ["nets"], own: 1, note: "Opens by itself, gathers in one tap", text: "It opens by itself when you come, and one tap gathers it up instead of four." },
  suit: { name: "Carrying suits", price: 2200, at: "tech", need: ["nets"], note: "Your people carry twice as much, and faster", text: "A light frame with small motors at the hips. Everybody who carries for you lifts twice as much and walks a quarter faster." },
  rotor: { name: "Stronger rotors", price: 5200, at: "tech", need: ["drone"], note: "Every carrier drone lifts 60 kg, and faster", text: "For all your carrier drones, also the ones you buy later. They lift 60 kg instead of 20 and fly half as fast again." },
  claw: { name: "Root claws for robots", price: 9800, at: "tech", need: ["robot", "root"], note: "Your robots empty a tree in half the time", text: "The same grip that you have. Your picking robots now shake the whole tree by its roots, more than twice as fast." },
  label: { name: "Your own label", price: 600, at: "hall", sell: 1.2, need: [], note: "The shops order a fifth more", text: "Registered: your name, your hill, your oil. With a beautiful label on it the shops order a fifth more." },
  web: { name: "Web shop", price: 3500, at: "cafe", sell: 1.35, need: ["label", "phone"], note: "The shops send your oil to people at home", text: "Now people order your oil from their sofa, and the shops send it to them. They will order a third more from you." },
  world: { name: "Shipping to the whole world", price: 12000, at: "cafe", sell: 1.8, need: ["web", "ship"], note: "Tokyo, New York, Lisbon: 80% more", text: "Tokyo wants forty bottles, New York wants ninety. The shops will need almost twice as much from you." }
};
/* the page with the whole tree: every branch from the first step to the last, the older things of the farm among them. s1 to s3 are the three shakers, m1 to m4 the machines of the press */
export const TREE = [
  ["Your trees", "Bigger, and full of olives", ["compost", "prune", "water", "sensors", "graft", "fungus", "giant"]],
  ["In your hands", "Every tree is empty sooner", ["shaker1", "shaker2", "shaker3", "blast", "ray", "root"]],
  ["The net", "Less folding, more hitting", ["nets", "fold"]],
  ["Robots", "They pick while you do something else", ["robot", "claw", "bees"]],
  ["Carrying", "From the tree to the crates and on", ["suit", "drone", "rotor", "ship"]],
  ["The press", "More oil from the same olives", ["mach1", "mach2", "mach3", "mach4"]],
  ["Selling", "More people who want your oil", ["label", "phone", "web", "world"]],
  ["The view from above", "", ["sky"]]
];
/* what the robot shop has on its three shelves, and the words you ask for them with */
export const SHELVES = { own: ["Something for my own hands", ["blast", "ray", "root", "fold"]], pick: ["Something that picks for me", ["robot", "claw", "bees", "sensors"]], fly: ["Something that carries or flies", ["suit", "drone", "rotor", "ship", "sky"]] };
export const SOIL = ["compost", "prune", "water", "graft", "fungus", "giant"], ASK = "Something for my trees";
/* the line in a talk behind which you find it */
export const askFor = k => SOIL.includes(k) ? ASK : (Object.values(SHELVES).find(q => q[1].includes(k)) || [""])[0];
