/* Olival: everybody you can hire, where you meet them, and what they are like. No drawing in here.
   In the village: drunkards at the tavern, young people at the fountain, neighbours at the tables.
   In the city: people you have to meet in person, and the internet café, where you write to WWOOFers far away. */
import { VIL, PLACE, MOVE } from "./map.js?v=341";

export const FOLK = {
  family: { name: "Family", wage: 3 },
  local: { name: "From the village", wage: 10, fee: 0 },
  drunk: { name: "Village drunkard", wage: 7, fee: 0 },
  young: { name: "Young, from the village", wage: 8, fee: 0, learn: .14 },
  wwoof: { name: "WWOOFer", wage: 5, fee: 0, bed: 1, stay: 14, learn: .22 },
  season: { name: "Seasonal worker", wage: 15, fee: 10, stay: 24, town: 1 },
  city: { name: "From the city", wage: 13, fee: 0, town: 1 },
  mover: { name: "Moved to the city", wage: 14, fee: 0, town: 1 },
  pro: { name: "Professional", wage: 22, fee: 40, town: 1 }
};
/* the young ones get a year older every four days, and move to the city at twenty */
export const YOUTH = { year: 4, leave: 20 };
/* how many of each sit in the village at a time, how many people you can meet in the city, how many WWOOFers are online on a day */
export const AROUND = { drunk: 2, young: 2, local: 2 }, TOWN = 4, ONLINE = 4, WEB = 2;

/* name, kind, age, about, hands, back, road, charm; for WWOOFers also where they are from and how many days they travel */
export const PEOPLE = [
  ["Zé da Adega", "drunk", 58, "Knows every tree by name. Sleeps under half of them.", 3, 4, 1, 4], ["Tó Garrafão", "drunk", 49, "Strongest arms in the village, until lunch.", 2, 5, 1, 2], ["Chico Tinto", "drunk", 63, "Sang fado once. Will tell you about it.", 2, 2, 2, 5], ["Quim Bagaço", "drunk", 54, "Was a stonemason. The walls still stand, he does not always.", 4, 3, 1, 3], ["Adelaide Copinhos", "drunk", 61, "Beats everybody at cards, and at drinking.", 3, 2, 2, 5],
  ["Rafael Seixas", "young", 17, "Fixes mopeds. Wants to see the sea.", 2, 3, 4, 2], ["Mariana Cruz", "young", 16, "Films everything. Dreams of Porto.", 2, 2, 1, 5], ["Diogo Leal", "young", 18, "Plays football against the church wall.", 1, 4, 2, 3], ["Catarina Vale", "young", 17, "First in her class, and the class has three pupils.", 4, 2, 2, 3], ["Bruno Pires", "young", 16, "Has never been further than the bridge.", 2, 3, 2, 2], ["Sofia Antunes", "young", 18, "Saves for a flat in the city.", 3, 2, 3, 4],
  ["Finn", "wwoof", 19, "I just did my Abitur. I can bring my guitar.", 1, 3, 1, 3, "Kiel", 1], ["Lena", "wwoof", 18, "I am finding myself, and I read every manual first.", 3, 2, 2, 3, "Freiburg", 1], ["Jonas", "wwoof", 19, "I have a theory about compost.", 2, 2, 2, 2, "Leipzig", 1], ["Malte", "wwoof", 20, "I am two metres tall. Is the bed long enough?", 1, 4, 1, 2, "Husum", 1], ["Frieda", "wwoof", 18, "I talk to animals, and they listen. Do you have a donkey?", 2, 2, 4, 3, "Kassel", 1],
  ["Yuki", "wwoof", 24, "I pruned pine trees with my grandfather. I am very careful.", 4, 1, 2, 2, "Kyoto", 2], ["Oona", "wwoof", 26, "I have picked berries in the dark at minus five. Olives sound nice.", 3, 4, 2, 1, "Rovaniemi", 1], ["Caleb", "wwoof", 22, "I grew up on a farm the size of your whole valley.", 2, 4, 4, 2, "Saskatoon", 2], ["Valentina", "wwoof", 25, "I sold jam at every market in my city.", 2, 2, 2, 4, "Mendoza", 2], ["Eilidh", "wwoof", 21, "I would like to see the sun, please.", 2, 3, 3, 3, "Inverness", 1], ["Tane", "wwoof", 23, "I sheared sheep last year. Trees hold still, that is easier.", 3, 4, 2, 2, "Rotorua", 2],
  ["Rosa Teixeira", "local", 44, "Sold fish for twenty years. Nobody leaves her stall empty-handed.", 2, 2, 2, 5], ["Amadeu Pinto", "local", 61, "Picked for your grandfather.", 4, 2, 2, 2], ["Fátima Lopes", "local", 37, "Quick, exact, home by six.", 4, 2, 3, 3], ["Joaquim Reis", "local", 52, "Drove the school bus until the school closed.", 2, 3, 5, 3], ["Celeste Moura", "local", 29, "Runs up the terraces for fun.", 3, 5, 2, 3], ["Alberto Nunes", "local", 66, "Slow, but has never dropped a bucket.", 3, 3, 3, 3], ["Graça Dias", "local", 55, "Knows what everybody paid for everything.", 2, 1, 2, 4], ["Rui Carvalho", "local", 24, "Races his moped on Sundays.", 2, 4, 4, 2], ["Lurdes Paiva", "local", 48, "Worked at the old mill for ten harvests.", 4, 2, 2, 2], ["Nelo Sousa", "local", 33, "Back from Switzerland with a good jacket.", 3, 4, 3, 2],
  ["Ion Popa", "season", 35, "Follows the harvest from Spain to Italy.", 5, 4, 3, 1], ["Marisol Vega", "season", 31, "Olives in autumn, cherries in spring.", 5, 3, 2, 3], ["Bikram Thapa", "season", 27, "Carries two buckets as if they were empty.", 3, 5, 3, 2], ["Oksana Bondar", "season", 40, "Has driven everything that has wheels.", 3, 3, 5, 2],
  ["Sérgio Amaral", "city", 32, "Drove a taxi, is tired of traffic.", 2, 3, 5, 3], ["Patrícia Brandão", "city", 28, "Waited tables by the river. Never forgets a face.", 2, 3, 2, 5], ["Nuno Faria", "city", 41, "The factory closed. Good with machines.", 4, 3, 3, 2],
  ["Helena Matos", "pro", 38, "Agronomist. Sends an invoice, and it is worth it.", 5, 3, 4, 3], ["Duarte Salgado", "pro", 45, "Haulier with his own gloves.", 3, 5, 5, 2], ["Inês Pires", "pro", 34, "Sold wine in Porto. Could sell the bucket too.", 3, 2, 4, 5]
];
/* when the first young ones have all left, others have grown up */
const FIRST = ["Miguel", "Joana", "Tomé", "Marta", "André", "Teresa", "Simão", "Clara", "Gonçalo", "Rita"], LAST = ["Vilar", "Barros", "Queirós", "Fontes", "Neves", "Soares", "Lobo"];
const TALE = ["Bored, and honest about it.", "Knows every shortcut on the hill.", "Practises English with the tourists.", "Grew up in the last row of the church, laughing."];
export function newYouth(taken) { const r = () => 1 + Math.floor(Math.random() * 4), p = l => l[Math.floor(Math.random() * l.length)]; for (let k = 0; k < 60; k++) { const n = p(FIRST) + " " + p(LAST); if (!taken(n)) return [n, "young", 16 + Math.floor(Math.random() * 3), p(TALE), r(), r(), r(), r()]; } return null; }

/* where they are: x, z, which way they look, what they do there, and how far the floor is above the ground */
const V = (x, z, a, how) => [x + VIL[0], z + VIL[1], a, how, 0];
const C = (x, z, a, how) => [x + MOVE.city[0], z + MOVE.city[1], a, how, 0];
export const SPOTS = {
  drunk: [V(56.6, -6.3, 1.2, "glass"), V(60.4, -6.4, -1.4, "glass"), V(63.6, -5.6, 2.6, "glass")],
  local: [V(64.8, -8.2, .9, "glass"), V(67.2, -6.8, -1.6, "glass")],
  young: [V(80.3, -5.3, -.7, "cell"), V(81.6, -4.3, -1.1, "stand"), V(79.2, -4.2, .4, "cell")],
  /* the garden, the station, before the internet café, before the technology shop, and one at a computer inside */
  town: [C(299.6, 27.2, 2.6, "stand"), C(375.5, 9, -1.3, "stand"), C(301.6, 6, .5, "cell"), C(313.6, 5.6, .4, "stand"), [PLACE.cafe[0] - .6, PLACE.cafe[1] - 2.35, Math.PI, "type", .11]]
};
/* when you can find them there */
export const HOURS = { village: [7, 23], young: [9, 22], town: [8, 21.5] };
export const inTown = p => !!FOLK[p.kind].town;
/* what somebody writes about themselves, made of what they are good and bad at */
const GOOD = { hands: "I am good with my hands", back: "I can carry a lot", road: "I drive anything", charm: "people like to buy from me" }, BAD = { hands: "I break things sometimes", back: "I am not strong", road: "I should not drive", charm: "I am shy with customers" };
export function letter(p) { const k = Object.keys(GOOD).sort((a, b) => p.skill[b] - p.skill[a]), w = k[3], t = `${GOOD[k[0]]}${p.skill[w] < 2 ? ", but " + BAD[w] : ""}`; return `${p.about} ${t[0].toUpperCase()}${t.slice(1)}.`; }
