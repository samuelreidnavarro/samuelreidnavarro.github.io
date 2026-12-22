/* Oliveiro: everything that can be bought, won or read. Numbers are per second and in kg of olives,
   also for the market, so that the four stages can be compared directly. */
(function (root) {
  var STAGES = [
    { id: "grove", name: "Grove", pt: "Olival", verb: "Pick", pile: "in the nets", unit: "kg" },
    { id: "road", name: "Road", pt: "Estrada", verb: "Drive", pile: "at the mill door", unit: "kg" },
    { id: "mill", name: "Mill", pt: "Lagar", verb: "Press", pile: "in the tank", unit: "L" },
    { id: "market", name: "Market", pt: "Mercado", verb: "Sell", pile: "", unit: "€" }
  ];

  /* id, name, Portuguese name, note, four upgrades (each doubles it) */
  var B = [
    [
      ["picker", "Basket picker", "Apanhadora", "Never drops one. Never stops talking.", ["Wider aprons", "Finger thimbles", "Songs for the row", "Aunts of aunts"]],
      ["pole", "Pole beater", "Varejador", "Hits the tree until the tree agrees.", ["Chestnut poles", "Softer wrists", "Two poles each", "The tree flinches first"]],
      ["nets", "Net crew", "Rancho", "Cloth on the ground, lunch in the shade.", ["Longer nets", "Folding drill", "Second lunch", "Nets under the nets"]],
      ["rake", "Electric rake", "Vareta elétrica", "Buzzes like a wasp with a job.", ["Carbon rods", "Backpack batteries", "Quiet mode", "Fifty fingers"]],
      ["shaker", "Trunk shaker", "Vibrador", "Grabs the trunk and says good morning.", ["Rubber jaws", "Umbrella catcher", "Second gear", "Earthquake permit"]],
      ["straddle", "Straddle harvester", "Máquina cavalgante", "Drives over the whole row, politely.", ["Night lights", "Wider hedgerows", "Row memory", "It hums fado"]],
      ["alqueva", "Pocinho grove", "Olival de regadio", "Drip water and trees to the horizon.", ["Drip lines", "Soil probes", "Second reservoir", "Horizon extension"]],
      ["ancient", "Thousand-year tree", "Oliveira milenar", "It has seen Romans. It was not impressed.", ["Leave it alone", "Ask its advice", "Its older brother", "It remembers the sea"]],
      ["robots", "Robot swarm", "Enxame de robôs", "Each one has a name. They insisted.", ["Softer fingers", "Night vision", "Self-repair", "They hum in thirds"]],
      ["tower", "Vertical grove", "Olival vertical", "Forty floors of trees and one lift.", ["Sun mirrors", "Second lift", "Bees on every floor", "Above the clouds"]]
    ],
    [
      ["donkey", "Donkey", "Burro", "Knows the way. Disagrees with the time.", ["Carrots", "New shoes", "A second opinion", "Donkey foreman"]],
      ["oxcart", "Ox cart", "Carro de bois", "You hear the axle one valley ahead.", ["Greased axle", "Taller sides", "Painted yokes", "Downhill all the way"]],
      ["tractor", "Tractor", "Trator", "Top speed: a queue of fourteen cars.", ["Second trailer", "Fresh diesel", "Road tyres", "They finally wave you past"]],
      ["pickup", "Pickup", "Carrinha", "Forty years old and one careful owner.", ["Roof rack", "New clutch", "Shortcut past the chapel", "Third seat, no belt"]],
      ["lorry", "Lorry", "Camião", "Olives to the brim, tarpaulin flapping.", ["Tipping bed", "Via Verde tag", "Double shift", "Convoy"]],
      ["rabelo", "Rabelo boat", "Barco rabelo", "It used to carry port. It was bored.", ["Broader sail", "Longer oar", "River lights", "Tide timetable"]],
      ["train", "Olive train", "Comboio", "One line, one whistle, forty wagons.", ["More wagons", "Electrified line", "Skip the small stations", "On time, once"]],
      ["airship", "Olive airship", "Dirigível", "Shaped like the cargo.", ["Lighter crates", "Tailwind contract", "Rooftop landing", "Second moon"]],
      ["cargo", "Cargo drones", "Drones de carga", "The storks have filed a complaint.", ["Bigger rotors", "Formation flying", "Charging on chimneys", "Storks join the team"]],
      ["tube", "Vacuum tube", "Tubo de vácuo", "Pinhão to Porto in nine minutes.", ["Smoother bends", "Double tube", "No stop in Entroncamento", "Arrives before it leaves"]]
    ],
    [
      ["mortar", "Stone mortar", "Pilão", "Arms, stone, patience.", ["Heavier pestle", "Taller stool", "Both cousins", "Patience, bottled"]],
      ["stones", "Millstones", "Galgas", "Granite wheels that go round all winter.", ["Dressed granite", "Third wheel", "Water power", "They sing in tune"]],
      ["beam", "Beam press", "Lagar de varas", "A whole tree trunk, used as a lever.", ["Longer beam", "New esparto mats", "Heavier stone", "Archimedes approves"]],
      ["hydraulic", "Hydraulic press", "Prensa hidráulica", "Quiet, and then very serious.", ["Taller stack", "Double pump", "Steel columns", "Four hundred bars"]],
      ["malaxer", "Paste mixer", "Batedeira", "Stirs slowly until the droplets meet.", ["Warm jacket", "Slow blades", "Lids closed", "Six in a row"]],
      ["decanter", "Decanter", "Decanter centrífugo", "Three thousand turns a minute, no spills.", ["Two phases", "Finer scroll", "Night operator", "Spins itself awake"]],
      ["coop", "Cooperative mill", "Lagar cooperativo", "Everyone queues. Everyone has an opinion.", ["Second weighbridge", "Numbered tickets", "Coffee machine", "The queue moves"]],
      ["cathedral", "Oil cathedral", "Catedral do azeite", "The nave is stainless steel.", ["Choir of pumps", "Rose window", "Gold cupola", "Vespers at 27 degrees"]],
      ["sonic", "Ultrasound press", "Prensa de ultrassons", "Asks the oil to come out, very fast.", ["Second octave", "Tuned to A", "Bats as consultants", "Perfect fifth"]],
      ["mind", "Thinking mill", "Lagar pensante", "It has read every recipe for cod.", ["More memory", "A sense of smell", "It dreams of olives", "It writes poems at night"]]
    ],
    [
      ["door", "Kitchen door", "À porta", "Bring your own bottle.", ["Bigger funnel", "A sign on the road", "Free taste of bread", "Everyone's cousin"]],
      ["fair", "Fair stall", "Feira", "Between the socks and the live chickens.", ["Front row", "Louder uncle", "Striped awning", "Fairs on weekdays"]],
      ["grocer", "Corner grocer", "Mercearia", "Third shelf, next to the candles.", ["Eye level", "Paper wrapping", "Credit in a notebook", "Second shelf too"]],
      ["tasca", "Tasca", "Tasca", "Every cod arrives swimming.", ["Bottle on the table", "Cod on Tuesdays", "Cod on all days", "Refill the refill"]],
      ["cannery", "Sardine cannery", "Conserveira", "Ten thousand small tins, all thirsty.", ["Tomato version", "Pretty labels", "Vintage sardines", "Gift shop"]],
      ["super", "Supermarket", "Supermercado", "Aisle seven smells better now.", ["End of the aisle", "Loyalty card", "Five-litre jug", "Aisles six to nine"]],
      ["ship", "Export ship", "Exportação", "Next stop, São Paulo.", ["More containers", "Newark stop", "Macau stop", "The whole fleet"]],
      ["embassy", "Oil embassy", "Embaixada do azeite", "Diplomatic relations with butter are suspended.", ["Bread attaché", "Tasting summit", "Treaty of Moura", "Butter surrenders"]],
      ["printer", "Flavour printer", "Impressora de sabores", "Prints the oil your grandfather remembers.", ["Pepper cartridge", "Memory scanner", "Bread printer", "Prints grandfathers"]],
      ["moon", "Moon tasca", "Tasca lunar", "The cod floats. So does the bill.", ["Magnetic plates", "View of the Douro", "Crater terrace", "Mars wants one too"]]
    ]
  ];
  var COST = [15, 170, 2100, 28e3, 4e5, 6e6, 9.5e7, 1.6e9, 3e10, 6e11];
  var RATE = [0.5, 3.5, 26, 200, 1500, 11500, 9e4, 7.5e5, 6.5e6, 5.8e7];
  var CMUL = [1, 0.9, 1.15, 1.05];
  var AT = [5, 25, 50, 100], UPCOST = [18, 330, 9000, 7e6];

  var buildings = [], byId = {}, upgrades = [];
  B.forEach(function (list, st) {
    list.forEach(function (b, t) {
      var o = { id: b[0], name: b[1], pt: b[2], note: b[3], stage: st, tier: t, cost: Math.round(COST[t] * CMUL[st]), rate: RATE[t] };
      buildings.push(o); byId[o.id] = o;
      b[4].forEach(function (n, i) {
        upgrades.push({ id: b[0] + i, name: n, b: o.id, need: AT[i], cost: Math.round(o.cost * UPCOST[i]), text: b[1] + " works twice as fast.", lvl: i });
      });
    });
  });

  /* The tools of each stage grow up in seven steps; each step makes the stage 30% faster and changes the picture.
     When all four stages have taken a step, a new age begins and everything works 15% faster. */
  var kits = [
    [["Wicker baskets", ""], ["Black plastic buckets", "Light, ugly, never break"], ["Ventilated crates", "The olives can breathe"], ["Bulk bins", "Half a tonne at a time"], ["Drone and soil sensors", "Every tree has a file"], ["Picking robots", "They say good morning to each olive"], ["Climate dome", "It is always October inside"]],
    [["Dirt track", ""], ["Cobbled road", "Slow, but no more mud"], ["Tarmac", "No more lost teeth"], ["Motorway", "With a toll, of course"], ["Electric road", "Charged by the wind on the hill"], ["Driverless road", "The traffic finally listens"], ["Magnetic road", "Wheels are for museums"]],
    [["Oil lamps and mules", ""], ["Diesel engine", "The mule retires with honours"], ["Electric motors", "Light in every corner"], ["Stainless steel", "Clean enough to eat from"], ["Screens and sensors", "The mill sends you messages"], ["Sound waves", "No heat, no pressure, just a hum"], ["Olive hologram", "You see the oil before it exists"]],
    [["Clay jugs", ""], ["Tin cans", "They stack, they shine"], ["Plastic jugs", "Five litres with a handle"], ["Labelled bottles", "Now it is a gift"], ["Bottles with a code", "Scan it and meet the tree"], ["Edible capsules", "Nothing left to recycle"], ["Floating drops", "Gravity is optional"]]
  ];
  var KITCOST = [0, 2500, 5e5, 2.5e8, 1.5e11, 1.2e14, 1e17], ages = ["The old ways", "The age of plastic", "The age of tarmac", "The age of steel", "The age of sensors", "The age of robots", "The day after tomorrow"];

  /* Who buys the oil. swing: how much of the daily price they follow */
  var channels = [
    { id: "market", name: "Village market", need: 0, icon: "fair", good: "Pays the price of the day, and more for low acidity.", bad: "Nothing is promised.", price: 1, speed: 1, swing: 1 },
    { id: "super", name: "Supermarket", need: 1e4, icon: "super", good: "Takes oil 60% faster, at a fixed price whatever the day. Sour oil up to 2% is fine.", bad: "Pays 10% less and nothing extra for quality.", price: .9, speed: 1.6, swing: 0 },
    { id: "deli", name: "Fine shops", need: 1e5, icon: "bottle", good: "Pay 50% more, and low acidity counts double.", bad: "Buy half as fast. Oil above 0.8% goes for next to nothing.", price: 1.5, speed: .5, swing: 1 },
    { id: "export", name: "Export", need: 5e6, icon: "ship", good: "Pays 20% more.", bad: "The price swings twice as wildly, up and down.", price: 1.2, speed: 1, swing: 2 },
    { id: "online", name: "Your own web shop", need: 3e5, icon: "online", good: "No middleman. The price grows with your good name: every order you fill brings a review.", bad: "Parcels take time, 20% slower.", price: .95, speed: .8, swing: 0 },
    { id: "pills", name: "Health line, in pills", need: 5e7, icon: "pills", good: "Olive oil as a food supplement, for more than three times the price.", bad: "Very slow. The laboratory wants acidity of 0.5% or less, and spray in the grove ruins the test.", price: 3.3, speed: .35, swing: 0 }
  ];
  /* Six crates are divided over the buyers; every extra buyer makes all of them pay 6% more. */
  var CRATES = 6;
  /* The climb: from the terraces up to where a tractor can stand. The more land, the longer the climb. This stays with the land for ever. */
  var hill = [
    { name: "Baskets on the shoulder", cost: 0, text: "Two hundred steps, all of them up" },
    { name: "Mule with panniers", cost: 1.2e3, text: "Stronger than an uncle, slightly less stubborn" },
    { name: "Sledge and winch", cost: 4e4, text: "A rope, a drum and an old motorbike engine" },
    { name: "Rack monorail", cost: 3e6, text: "One rail straight up the slope, with a tiny engine" },
    { name: "Cable over the terraces", cost: 4e8, text: "The crates fly over grandfather's walls" },
    { name: "Crawler robots", cost: 8e10, text: "They climb walls and never ask how far it is" },
    { name: "Weightless crates", cost: 2e13, text: "Uphill is only a word" }
  ];

  /* Special upgrades. fx: tap (x), tapPct (+ share of the stage rate per tap), yield (+ L per kg), acid (- %),
     price (x), store (x), all (x), luck (golden olives come x sooner), s0..s3 (stage x), cool (minigame wait x), auto */
  function sp(id, icon, cost, name, text, fx) { upgrades.push({ id: id, icon: icon, cost: cost, name: name, text: text, fx: fx, special: true }); }
  sp("tap1", "hand", 90, "Calloused hands", "Taps do twice the work.", { tap: 2 });
  sp("tap2", "hand", 900, "Good boots", "Taps do twice the work.", { tap: 2 });
  sp("tap3", "hand", 12e3, "Everybody up at five", "Each tap also does 2% of that stage's work per second.", { tapPct: .02 });
  sp("tap4", "hand", 6e5, "Strong coffee", "Each tap does another 3% of that stage's work per second.", { tapPct: .03 });
  sp("tap5", "hand", 9e7, "Stronger coffee", "Each tap does another 5% of that stage's work per second.", { tapPct: .05 });
  sp("tap6", "hand", 6e10, "The good knee", "Taps do three times the work.", { tap: 3 });
  sp("yld1", "drop", 700, "Scrape the mats", "+0.01 L of oil per kg.", { yield: .01 });
  sp("yld2", "drop", 26e3, "Ripe, not rotten", "+0.01 L of oil per kg.", { yield: .01 });
  sp("yld3", "drop", 1.1e6, "Longer stirring", "+0.015 L of oil per kg.", { yield: .015 });
  sp("yld4", "drop", 1.4e8, "Second centrifuge pass", "+0.015 L of oil per kg.", { yield: .015 });
  sp("yld5", "drop", 5e10, "Nothing left but stones", "+0.02 L of oil per kg.", { yield: .02 });
  sp("yld6", "drop", 2e13, "The stones too", "+0.03 L of oil per kg.", { yield: .03 });
  sp("acd1", "leaf", 5e3, "Crates, not sacks", "Acidity falls by 0.10%.", { acid: .1 });
  sp("acd2", "leaf", 9e4, "Press the same day", "Acidity falls by 0.10%.", { acid: .1 });
  sp("acd3", "leaf", 4e6, "Cold extraction", "Never above 27 °C. Acidity falls by 0.12%.", { acid: .12 });
  sp("acd4", "leaf", 8e8, "Nitrogen in the tanks", "Acidity falls by 0.12%.", { acid: .12 });
  sp("acd5", "leaf", 3e11, "Press within the hour", "Acidity falls by 0.13%.", { acid: .13 });
  sp("prc1", "bottle", 1500, "Dark glass bottles", "Oil sells for 25% more.", { price: 1.25 });
  sp("prc2", "bottle", 6e4, "A label with a rooster", "Oil sells for 25% more.", { price: 1.25 });
  sp("prc3", "bottle", 2.5e6, "Protected origin", "A DOP seal on every bottle. Oil sells for 30% more.", { price: 1.3 });
  sp("prc4", "bottle", 3e8, "Gold medal", "Oil sells for 40% more.", { price: 1.4 });
  sp("prc5", "bottle", 1.2e11, "Chef's own reserve", "Oil sells for 50% more.", { price: 1.5 });
  sp("prc6", "bottle", 4e13, "Numbered bottles", "Oil sells for twice as much.", { price: 2 });
  sp("sto1", "tank", 3500, "Clay talhas", "Nets, mill yard and tank hold 50% more.", { store: 1.5 });
  sp("sto2", "tank", 2e6, "Steel tanks", "Nets, mill yard and tank hold twice as much.", { store: 2 });
  sp("sto3", "tank", 9e9, "Underground cellar", "Nets, mill yard and tank hold twice as much.", { store: 2 });
  sp("luk1", "gold", 33e3, "Eye for gold", "Golden olives come 25% sooner.", { luck: 1.33 });
  sp("luk2", "gold", 5e8, "Pockets full of leaves", "Golden olives come 25% sooner and their effects last 30% longer.", { luck: 1.33, last: 1.3 });
  sp("luk3", "gold", 8e11, "Saint on the dashboard", "Golden olives come 25% sooner and their effects last 30% longer.", { luck: 1.33, last: 1.3 });
  sp("col1", "clock", 1.5e5, "Second wind", "The four jobs are ready again 25% sooner.", { cool: .75 });
  sp("col2", "clock", 7e8, "No siesta", "The four jobs are ready again 25% sooner.", { cool: .75 });
  sp("brk", "scale", 8e6, "A broker in Lisbon", "New switch at the market: sells only when the price is fair.", { broker: 1 });
  sp("all1", "sun", 4.5e5, "Family meeting", "Everything works 25% faster.", { all: 1.25 });
  sp("all2", "sun", 3e7, "Field telephone", "Everything works 25% faster.", { all: 1.25 });
  sp("all3", "sun", 1.2e10, "One big spreadsheet", "Everything works 50% faster.", { all: 1.5 });
  sp("all4", "sun", 5e12, "The spreadsheet is alive", "Everything works 50% faster.", { all: 1.5 });
  sp("all5", "sun", 6e14, "Olive standard", "Banks now accept litres. Everything works twice as fast.", { all: 2 });
  upgrades.sort(function (a, b) { return a.cost - b.cost; });

  /* Olive varieties. What a variety does counts for its share of the harvest. */
  var cultivars = [
    { id: "galega", name: "Galega", need: 0, text: "The old one, small and sweet.", eff: "oil sells for 15% more" },
    { id: "cobrancosa", name: "Cobrançosa", need: 5e4, text: "Reliable every year.", eff: "0.03 L more oil per kg" },
    { id: "cordovil", name: "Cordovil", need: 5e6, text: "Green, bitter, peppery.", eff: "acidity is 0.20% lower" },
    { id: "verdeal", name: "Verdeal", need: 1e9, text: "Holds on to the branch.", eff: "olives stay fresh twice as long" },
    { id: "madural", name: "Madural", need: 1e12, text: "Ripens early, falls easily.", eff: "grove and road work 30% faster" }
  ];

  /* The land: four across the valley and three deep, the far hills first, the river in the middle. You can buy a plot next to one you own.
     soil: how it is when you get it (1 = healthy). likes: the variety that gives a quarter more there. */
  var plots = [
    { id: "chapel", name: "Behind the chapel", cost: 5e4, size: .8, soil: .9, likes: "verdeal", note: "Cool evenings, one bell." },
    { id: "schist", name: "Schist terraces", cost: 8e6, size: 1.2, soil: .7, likes: "cobrancosa", note: "Walls built by great-grandparents." },
    { id: "ridge", name: "Eagle cliff", cost: 4e10, size: 2, soil: .8, likes: "madural", note: "Steep. The eagles do not help." },
    { id: "mill", name: "Windmill top", cost: 3e15, size: 3.5, soil: .85, likes: "verdeal", note: "It never stops blowing." },
    { id: "home", name: "Grandmother's terrace", cost: 0, size: 1, soil: 1, likes: "galega", note: "Where it all began." },
    { id: "cousin", name: "The cousin's field", cost: 4e3, size: .6, soil: .85, likes: "galega", note: "Sold after a long lunch." },
    { id: "vineyard", name: "The old vineyard", cost: 1.2e8, size: 1.8, soil: .35, likes: "cordovil", note: "Sprayed for forty years. The soil needs help first." },
    { id: "cork", name: "Cork oak corner", cost: 1e12, size: 2.5, soil: 1.1, likes: "galega", note: "Pigs lived here. The ground is grateful." },
    { id: "meadow", name: "The spring meadow", cost: 6e5, size: 1, soil: 1.1, likes: "cordovil", note: "Deep earth, loud frogs." },
    { id: "plain", name: "The long bend", cost: 2e9, size: 2.4, soil: .75, likes: "madural", note: "The river takes its time here." },
    { id: "lake", name: "The far quay", cost: 4e13, size: 3.5, soil: .9, likes: "cobrancosa", note: "The rabelos used to load here." },
    { id: "border", name: "The border estate", cost: 5e17, size: 6, soil: .6, likes: "cordovil", note: "Half the trees speak Spanish." }
  ];
  /* yield now, change of the soil per season, where the soil ends up */
  var cares = [
    { id: "org", name: "Organic", icon: "organic", yield: .85, soil: .1, to: 1.5, text: "Gives a little less now, but the soil gets richer every season. After three seasons you get the label: that oil sells for 50% more. EU subsidy every season. Harvests vary and flies like it." },
    { id: "conv", name: "Conventional", icon: "k01", yield: 1, soil: -.03, to: .7, text: "Some fertiliser, some care. Steady harvests, and the soil tires slowly." },
    { id: "spray", name: "Glyphosate and insecticide", icon: "spray", yield: 1.7, soil: -.16, to: 0, text: "70% more olives at once and no flies. The soil dies in about six seasons, and the trees with it. The spray drifts onto organic neighbours." },
    { id: "rest", name: "Rest under clover", icon: "clover", yield: 0, soil: .25, to: 1, text: "No harvest. The clover brings tired soil back quickly." }
  ];
  var spacings = [
    { id: "old", name: "Old style", icon: "ancient", yield: 1, grow: 3, soil: 0, text: "Wide apart. Three seasons to grow up, gentle on the soil." },
    { id: "hedge", name: "Hedgerow", icon: "straddle", yield: 1.5, grow: 1, soil: -.05, text: "Close together. Grown in one season, half as many olives again, but it wears the soil out." }
  ];

  /* Heirlooms: bought with roots, kept for ever */
  var heirlooms = [
    { id: "h1", cost: 1, name: "Grandmother's notebook", text: "Every new generation starts with €2,000." },
    { id: "h2", cost: 2, name: "Family tools", text: "Taps do three times the work.", fx: { tap: 3 } },
    { id: "h3", cost: 3, name: "The night watchman", text: "While you are away the quinta works at 80% instead of 50%." },
    { id: "h4", cost: 5, name: "Known at the fair", text: "Reputation is kept when the quinta is handed down." },
    { id: "h5", cost: 6, name: "Two order books", text: "Fill two orders at the same time." },
    { id: "h6", cost: 9, name: "Grafting knife", text: "Trees keep half their growth when you replant a plot." },
    { id: "h7", cost: 12, name: "Deep well", text: "Everything works 50% faster.", fx: { all: 1.5 } },
    { id: "h8", cost: 16, name: "Old customers", text: "Oil sells for 50% more.", fx: { price: 1.5 } },
    { id: "h9", cost: 22, name: "Cool cellar", text: "Acidity falls by 0.10%.", fx: { acid: .1 } },
    { id: "h10", cost: 30, name: "Bargain with the blacksmith", text: "Everything you hire or build costs 10% less." },
    { id: "h11", cost: 45, name: "Golden branch", text: "Golden olives come twice as often.", fx: { luck: 2 } },
    { id: "h12", cost: 70, name: "The first tree", text: "Everything works three times as fast.", fx: { all: 3 } }
  ];

  /* The laboratory: one project at a time, runs by itself, also while you are away. What is known stays known for every generation. */
  var lab = [
    { id: "leaf", icon: "leaf", cost: 1.5e5, mins: 2, name: "Leaf reader", text: "A star marks the best helper to buy next." },
    { id: "scare", icon: "k04", cost: 2e6, mins: 4, name: "Scarecrow drone", text: "Olive flies are chased off by themselves." },
    { id: "worms", icon: "clover", cost: 3e6, mins: 5, name: "Earthworm hotel", text: "Soil that is getting better does so 50% faster." },
    { id: "pomace", icon: "stones", cost: 3e7, mins: 6, name: "Power from the stones", text: "Crushed pits heat the mill and move the lorries. Road and mill work 50% faster.", fx: { s1: 1.5, s2: 1.5 } },
    { id: "genes", icon: "ancient", cost: 4e8, mins: 8, name: "Olive family tree", text: "Acidity falls by 0.10%, and organic harvests never go below 75%.", fx: { acid: .1 } },
    { id: "hedges", icon: "leaf", cost: 2e9, mins: 9, name: "Windbreak hedges", text: "Spray no longer drifts from one plot to the next." },
    { id: "deals", icon: "scale", cost: 5e9, mins: 10, name: "Orders that sign themselves", text: "Orders you can fill are accepted for you." },
    { id: "magpie", icon: "gold", cost: 6e10, mins: 12, name: "Trained magpie", text: "Brings you every golden olive you do not catch yourself." },
    { id: "sunroof", icon: "sun", cost: 8e11, mins: 14, name: "Transparent solar roof", text: "Everything works 50% faster.", fx: { all: 1.5 } },
    { id: "oracle", icon: "k24", cost: 1e13, mins: 16, name: "Price forecast", text: "Your price never falls more than 5% below normal." },
    { id: "steward", icon: "robots", cost: 1.5e14, mins: 18, name: "Robot steward", text: "Hires help for the slowest stage by itself, with small change only. You can switch it off." },
    { id: "carbon", icon: "alqueva", cost: 3e15, mins: 20, name: "Trees that store carbon", text: "The whole world thanks you. Oil sells for 50% more.", fx: { price: 1.5 } },
    { id: "clone", icon: "tower", cost: 8e16, mins: 25, name: "Second first tree", text: "Everything works twice as fast.", fx: { all: 2 } },
    { id: "star", icon: "k26", cost: 5e18, mins: 30, name: "Little sun in the cellar", text: "Everything works three times as fast.", fx: { all: 3 } }
  ];

  var seasons = [
    { id: "autumn", name: "Autumn", text: "Harvest: the grove works 40% faster", stage: 0 },
    { id: "winter", name: "Winter", text: "Mills run all night: the mill works 40% faster", stage: 2 },
    { id: "spring", name: "Spring", text: "Dry roads: driving is 40% faster", stage: 1 },
    { id: "summer", name: "Summer", text: "Everyone is home for August: the market sells 40% faster", stage: 3 }
  ];

  var customers = [
    ["Dona Amélia", "for the whole street"], ["Tasca do Zé", "the cod is already soaking"], ["The parish", "for the lamps and the soup"],
    ["A chef in Lisbon", "for very small plates"], ["The fire brigade", "annual dinner, 200 seats"], ["A bakery in Évora", "for the olive bread"],
    ["The cannery in Matosinhos", "sardines are in"], ["A cousin in Paris", "he says theirs has no taste"], ["The choir of Moura", "for their throats"],
    ["Hotel on the Douro", "breakfast for the tourists"], ["A grocer in São Paulo", "for the Christmas cod"], ["The school canteen", "vegetables need help"],
    ["A soap maker in Porto", "will not say how much is for soap"], ["Tia Lurdes", "five bottles, one for her knees"], ["The football club", "nobody asks why"],
    ["A pharmacist in Régua", "one spoon every morning"], ["The village band", "valves and salads"], ["An inn near Marvão", "for the chestnut soup"]
  ];

  var A = [];
  function ach(id, name, text, test) { A.push({ id: id, name: name, text: text, test: test }); }
  function own(st, n) { return function (g) { return buildings.every(function (b) { return b.stage !== st || (g.s.n[b.id] || 0) >= n; }); }; }
  function has(id, n) { return function (g) { return (g.s.n[id] || 0) >= n; }; }
  function money(x) { return function (g) { return g.s.total >= x; }; }
  ach("a1", "First olive", "Pick one olive.", function (g) { return g.s.st.taps > 0; });
  ach("a2", "First bottle", "Sell some oil.", function (g) { return g.s.total > 0; });
  ach("a3", "The whole chain", "Own something in all four stages.", function (g) { return [0, 1, 2, 3].every(function (k) { return buildings.some(function (b) { return b.stage === k && g.s.n[b.id]; }); }); });
  ach("a4", "Pocket money", "Earn €1,000 in all.", money(1e3));
  ach("a5", "New roof", "Earn €100,000 in all.", money(1e5));
  ach("a6", "Millionaire", "Earn €1 million in all.", money(1e6));
  ach("a7", "Liquid gold", "Earn €1 billion in all.", money(1e9));
  ach("a8", "Bigger than cork", "Earn €1 trillion in all.", money(1e12));
  ach("a9", "Fifth empire", "Earn €1 quadrillion in all.", money(1e15));
  ach("a10", "Sore wrist", "Tap 500 times.", function (g) { return g.s.st.taps >= 500; });
  ach("a11", "Very sore wrist", "Tap 5,000 times.", function (g) { return g.s.st.taps >= 5e3; });
  ach("a12", "See a doctor", "Tap 25,000 times.", function (g) { return g.s.st.taps >= 25e3; });
  ach("b1", "Village choir", "Own 25 basket pickers.", has("picker", 25));
  ach("b2", "Noisy valley", "Own 50 pole beaters.", has("pole", 50));
  ach("b3", "Donkey traffic jam", "Own 25 donkeys.", has("donkey", 25));
  ach("b4", "Slow vehicle ahead", "Own 50 tractors.", has("tractor", 50));
  ach("b5", "Round and round", "Own 50 millstones.", has("stones", 50));
  ach("b6", "Long table", "Own 50 tascas.", has("tasca", 50));
  ach("b7", "It has cousins", "Own 25 thousand-year trees.", has("ancient", 25));
  ach("b8", "Crowded sky", "Own 25 olive airships.", has("airship", 25));
  ach("c1", "Full grove", "Own one of everything in the grove.", own(0, 1));
  ach("c2", "Full road", "Own one of everything on the road.", own(1, 1));
  ach("c3", "Full mill", "Own one of everything in the mill.", own(2, 1));
  ach("c4", "Full market", "Own one of everything in the market.", own(3, 1));
  ach("c5", "Head of household", "Own 200 things.", function (g) { return g.owned() >= 200; });
  ach("c6", "Head of the district", "Own 1,000 things.", function (g) { return g.owned() >= 1000; });
  ach("d1", "Extra virgin", "Reach 0.5% acidity.", function (g) { return g.s.quality && g.s.acid <= .5; });
  ach("d2", "Almost water", "Reach 0.2% acidity.", function (g) { return g.s.quality && g.s.acid <= .205; });
  ach("d3", "Lamp oil", "Let the acidity rise above 2%.", function (g) { return g.s.acid > 2; });
  ach("d4", "Sold at the top", "Sell while the price is 40% above normal.", function (g) { return g.s.wave >= 1.4 && g.flow[3] > 0; });
  ach("e1", "Word of mouth", "Fill 5 orders.", function (g) { return g.s.st.orders >= 5; });
  ach("e2", "Order book", "Fill 30 orders.", function (g) { return g.s.st.orders >= 30; });
  ach("e3", "By appointment", "Fill 100 orders.", function (g) { return g.s.st.orders >= 100; });
  ach("f1", "Something shiny", "Catch a golden olive.", function (g) { return g.s.st.gold >= 1; });
  ach("f2", "Magpie", "Catch 25 golden olives.", function (g) { return g.s.st.gold >= 25; });
  ach("f3", "Swatter", "Chase away 10 olive flies.", function (g) { return g.s.st.flies >= 10; });
  ach("g1", "Only the ripe ones", "Score 90% or more at the harvest.", function (g) { return g.s.best[0] >= .9; });
  ach("g2", "Not one lost", "Score 90% or more on the drive.", function (g) { return g.s.best[1] >= .9; });
  ach("g3", "Cold hands", "Score 90% or more at the press.", function (g) { return g.s.best[2] >= .9; });
  ach("g4", "Silver tongue", "Score 90% or more at the haggle.", function (g) { return g.s.best[3] >= .9; });
  ach("h1", "All four seasons", "Keep the quinta for a whole year.", function (g) { return g.s.st.years >= 1; });
  ach("h2", "Ten harvests", "Keep the quinta for ten years.", function (g) { return g.s.st.years >= 10; });
  ach("i1", "For the grandchildren", "Hand down the quinta.", function (g) { return g.s.gen >= 2; });
  ach("i2", "Dynasty", "Reach the fifth generation.", function (g) { return g.s.gen >= 5; });
  ach("i3", "Deep roots", "Grow 50 roots.", function (g) { return g.s.roots >= 50; });
  ach("j1", "Mill cat", "Stroke the cat.", function (g) { return g.s.st.cat >= 1; });
  ach("j2", "The cat owns the mill", "Stroke the cat 50 times.", function (g) { return g.s.st.cat >= 50; });
  ach("j3", "Welcome back", "Return after an hour away.", function (g) { return g.s.st.away >= 3600; });

  /* the second wall */
  function kitAll(l) { return function (g) { return g.age() >= l; }; }
  function known(n) { return function (g) { return Object.keys(g.s.lab.done).length >= n; }; }
  ach("z1", "First experiment", "Finish a project in the laboratory.", known(1));
  ach("z2", "Half a professor", "Finish 6 laboratory projects.", known(6));
  ach("z3", "Professor", "Finish all 12 laboratory projects.", known(12));
  ach("z4", "Plastic fantastic", "Reach the age of plastic.", kitAll(1));
  ach("z5", "Everything beeps", "Reach the age of sensors.", kitAll(4));
  ach("z6", "The day after tomorrow", "Reach the last age.", kitAll(6));
  ach("z7", "Robot union", "Own 25 robot swarms.", has("robots", 25));
  ach("z8", "Lift out of order", "Own 25 vertical groves.", has("tower", 25));
  ach("z9", "Mind the vacuum", "Own 25 vacuum tubes.", has("tube", 25));
  ach("z10", "It has opinions", "Own 25 thinking mills.", has("mind", 25));
  ach("z11", "One small sip", "Open a tasca on the moon.", has("moon", 1));
  ach("z12", "Certified", "Earn the organic label.", function (g) { return g.s.st.labels >= 1; });
  ach("z13", "Form 27-B", "Receive 10 EU subsidies.", function (g) { return g.s.st.subs >= 10; });
  ach("z14", "Annus mirabilis", "Have an organic harvest of 130% or more.", function (g) { return g.s.org.on && g.s.org.luck >= 1.3; });
  ach("z15", "Friends everywhere", "Sell to the market, the supermarket, fine shops and abroad.", function (g) { return (g.s.st.chans & 15) === 15; });
  ach("z16", "Head of the republic", "Own 2,500 things.", function (g) { return g.owned() >= 2500; });
  ach("z17", "More than all the gold", "Earn €1 quintillion in all.", money(1e18));
  ach("z18", "Numbers stop helping", "Earn €1 sextillion in all.", money(1e21));
  ach("z19", "Golden grove", "Catch 100 golden olives.", function (g) { return g.s.st.gold >= 100; });
  ach("z20", "Family portrait", "Reach the tenth generation.", function (g) { return g.s.gen >= 10; });
  ach("z21", "Two birds, one pole", "Hit two clusters in one swing.", function (g) { return g.s.st.dbl > 0; });
  ach("z22", "Never out of stock", "Fill 250 orders.", function (g) { return g.s.st.orders >= 250; });
  ach("z23", "Older than the village", "Grow 250 roots.", function (g) { return g.s.roots >= 250; });
  ach("z24", "Night shift", "Keep the quinta open for ten hours.", function (g) { return g.s.st.time >= 36000; });

  /* the ticker: text, or [text, test] */
  var news = [
    ["Your grove has one tree and one admirer: you.", function (g) { return g.owned() < 4; }],
    ["The donkey looks at you. You look at the donkey.", function (g) { return g.owned() < 8; }],
    ["Neighbour asks if this olive thing is a phase.", function (g) { return g.s.total < 5e3; }],
    ["Grandmother tastes the oil, says nothing, asks for more bread.", null],
    ["Village fair: your stall smells best. The sock seller is worried.", function (g) { return g.s.n.fair; }],
    ["Local donkey refuses overtime.", function (g) { return g.s.n.donkey > 4; }],
    ["Tractor leads longest parade in the history of the N2.", function (g) { return g.s.n.tractor; }],
    ["Man claims he can tell your oil by its sound.", function (g) { return g.s.total > 2e4; }],
    ["Cod shortage feared: people keep inventing reasons to fry it.", function (g) { return g.s.n.tasca; }],
    ["Sardines report feeling well dressed.", function (g) { return g.s.n.cannery; }],
    ["Rabelo boat seen on the Douro smelling of salad.", function (g) { return g.s.n.rabelo; }],
    ["Train leaves on time. Passengers unprepared.", function (g) { return g.s.n.train; }],
    ["Airship mistaken for a very large olive. It is a very large olive.", function (g) { return g.s.n.airship; }],
    ["Thousand-year tree declines interview.", function (g) { return g.s.n.ancient; }],
    ["Satellite photograph of the Douro is now mostly green dots.", function (g) { return g.s.n.alqueva; }],
    ["Cooperative meeting ends after only five hours.", function (g) { return g.s.n.coop; }],
    ["Pilgrims arrive at the oil cathedral with bread.", function (g) { return g.s.n.cathedral; }],
    ["Butter issues statement.", function (g) { return g.s.n.embassy; }],
    ["Trunk shaker wakes the wrong tree. Tree apologises.", function (g) { return g.s.n.shaker; }],
    ["Lorry driver knows every café between Régua and Bragança.", function (g) { return g.s.n.lorry; }],
    ["Taster detects apple, artichoke, and a little arrogance.", function (g) { return g.s.acid < .5; }],
    ["Inspector finds acidity so low he checks his glasses.", function (g) { return g.s.acid < .3; }],
    ["Oil sold as lamp oil. The lamps complain.", function (g) { return g.s.acid > 2; }],
    ["Price of oil climbs. Grandfathers hide the good bottle.", function (g) { return g.s.wave > 1.25; }],
    ["Price of oil falls. Salads across the country rejoice.", function (g) { return g.s.wave < .8; }],
    ["The mill cat has been promoted.", function (g) { return g.s.st.cat; }],
    ["Olive fly union demands softer olives.", function (g) { return g.s.st.flies; }],
    ["Orange tree next door feels ignored.", null],
    ["Weather: sun, then sun, then a cousin with an umbrella.", null],
    ["Expert says the olive is a fruit. Village does not wish to discuss it.", null],
    ["Tourist asks for balsamic. Silence in the tasca.", function (g) { return g.s.total > 1e4; }],
    ["New generation finds old notebook. Page one says: more bread.", function (g) { return g.s.gen > 1; }],
    ["Someone dipped a pastel de nata in it. We do not judge.", function (g) { return g.s.total > 1e6; }],
    ["Rooster on your label asks for royalties.", function (g) { return g.s.up.prc2; }],
    ["Queue at the kitchen door reaches the next kitchen door.", function (g) { return g.s.n.door > 9; }]
  ];

  news.push(
    ["Black bucket found in tree. Tree unharmed, bucket immortal.", function (g) { return g.s.kit[0] === 1; }],
    ["Last wicker basket retires to become a lampshade.", function (g) { return g.s.kit[0] > 1; }],
    ["Motorway opens. Donkey takes the old road out of principle.", function (g) { return g.s.kit[1] === 3; }],
    ["Mill now sends messages at night. Mostly about temperature.", function (g) { return g.s.kit[2] === 4; }],
    ["Supermarket asks if olives could be more rectangular.", function (g) { return g.s.mix.super > 0; }],
    ["Fine shop describes your oil as shy.", function (g) { return g.s.mix.deli > 0; }],
    ["Container returns from abroad with a postcard.", function (g) { return g.s.mix.export > 0; }],
    ["Inspector finds a ladybird in the grove and gives it a certificate.", function (g) { return g.s.org.on; }],
    ["Brussels sends form about the form.", function (g) { return g.s.org.on; }]
  );

  news.push(
    ["Robots ask for a lunch break. They do not eat. They just like the shade.", function (g) { return g.s.n.robots; }],
    ["Resident of floor 31 of the vertical grove reports excellent olives and no signal.", function (g) { return g.s.n.tower; }],
    ["Stork and cargo drone seen sharing a chimney.", function (g) { return g.s.n.cargo; }],
    ["Passenger tries vacuum tube. Arrives early and slightly pressed.", function (g) { return g.s.n.tube; }],
    ["Ultrasound press runs all night. Only the dogs know.", function (g) { return g.s.n.sonic; }],
    ["Thinking mill asked for the meaning of life. Answer: more bread.", function (g) { return g.s.n.mind; }],
    ["Flavour printer jams. Room now smells of 1974.", function (g) { return g.s.n.printer; }],
    ["Moon tasca fully booked until the next eclipse.", function (g) { return g.s.n.moon; }],
    ["Donkey declines upgrade to version 2.", function (g) { return g.age() >= 5; }],
    ["Scientist leaves laboratory smiling, covered in oil.", function (g) { return Object.keys(g.s.lab.done).length; }]
  );

  news.push(
    ["Earthworms return to the valley. Band plays.", function (g) { return g.landInfo().soil > 1.15; }],
    ["Bee leaves five-star review of your clover.", function (g) { return g.landInfo().org > .3; }],
    ["Birds avoid your field. Birds decline to comment.", function (g) { return g.landInfo().spray > .3; }],
    ["Neighbour asks what that smell is. It is the short term.", function (g) { return g.landInfo().spray > 0; }],
    ["Soil expert digs a hole, looks into it, sighs.", function (g) { return g.landInfo().soil < .5; }],
    ["Boundary stone moves half a metre in the night. Again.", function (g) { return Object.keys(g.s.land).length > 2; }]
  );

  /* People you can hire. fee: seconds of income (at least min); wage: share of what the market earns; power: how much faster the helpers they lead work. */
  var folk = [
    { id: "drunk", name: "The village drunkard", need: 300, fee: 15, min: 30, wage: .005, power: .3, names: ["Zé da Adega", "Tó Garrafão", "Chico Tinto", "Quim Aguardente"], text: "Cheap and strong. Falls asleep, stays home, and one day may run off with some of the cash." },
    { id: "wwoof", name: "WWOOFer from Germany", need: 3e3, fee: 0, min: 0, wage: 0, power: .4, names: ["Finn", "Lena", "Jonas", "Leonie", "Malte", "Frieda"], text: "Just finished the Abitur and calls it agro-fitness. Works for a bed and soup, knows nothing at first, learns fast and leaves after four seasons. Works half as well again if most of your land is organic." },
    { id: "aunt", name: "The widowed aunt", need: 1.5e4, fee: 40, min: 400, wage: .01, power: .12, names: ["Tia Lurdes", "Tia Graça", "Tia Fernanda"], text: "Not fast, but nobody sleeps or steals where she is watching." },
    { id: "pro", name: "The professional", need: 6e4, fee: 150, min: 6e3, wage: .04, power: .7, names: ["Eng. Matos", "Eng. Salgado", "Eng. Pires"], text: "Comes on time, brings own tools, sends an invoice. Always does the work." },
    { id: "cousin", name: "The cousin with a phone", need: 4e5, fee: 60, min: 2e4, wage: .02, power: .15, names: ["Fábio", "Cátia", "Rúben"], text: "Films everything. Of little use, except at the market: there four times as good." }
  ];
  /* The village: every house has beds for your people and something of its own. */
  var village = [
    { id: "shed", name: "The tool shed", cost: 1.5e3, beds: 1, text: "A bed between the ladders." },
    { id: "widow", name: "The blue-edged house", cost: 3e4, beds: 2, kids: 1, text: "Room for a second child." },
    { id: "school", name: "The old school", cost: 1.5e6, beds: 2, text: "Children grow up and WWOOFers learn twice as fast." },
    { id: "tavern", name: "The tavern", cost: 5e7, beds: 1, text: "The drunkard drinks at your place now, so stolen money comes back. Oil sells for 10% more.", fx: { price: 1.1 } },
    { id: "bakery", name: "The bakery", cost: 2e9, beds: 1, text: "Warm bread at seven. All your people work 25% better." },
    { id: "priest", name: "The priest's house", cost: 1e11, beds: 3, kids: 1, text: "Room for a third child, and a very good wine cellar." },
    { id: "guest", name: "The guesthouse", cost: 1e13, beds: 4, text: "WWOOFers like it so much that they stay twice as long." },
    { id: "manor", name: "The manor", cost: 5e15, beds: 4, text: "You are the big house now. All wages are halved." }
  ];
  var kidNames = [["João", "son"], ["Maria", "daughter"], ["Tomás", "son"], ["Inês", "daughter"], ["Duarte", "son"], ["Leonor", "daughter"], ["Afonso", "son"], ["Matilde", "daughter"]];
  function has(k) { return function (g) { return g.s.crew.some(function (w) { return w.k === k; }); }; }
  news.push(
    ["Drunkard found asleep in olive net. Weighed with the harvest.", has("drunk")], ["Tavern reports record evening. Your purse reports the opposite.", has("drunk")],
    ["German volunteer discovers siesta, extends stay.", has("wwoof")], ["Volunteer asks whether the olives are vegan.", has("wwoof")], ["Volunteer proposes a rota for the rota.", has("wwoof")],
    ["Aunt has opinions about the net. Net is moved.", has("aunt")], ["Professional finishes at five. Exactly at five.", has("pro")], ["Video of donkey gets two million views. Donkey unavailable for comment.", has("cousin")],
    ["Child of the house asks why the olives cannot pick themselves.", function (g) { return g.s.kids.length > 0; }], ["Teenager says the quinta is cringe, asks for tractor keys.", function (g) { return g.s.kids.some(function (k) { return g.kidStage(k) === "teen"; }); }],
    ["Half the village street now smells of olive oil.", function (g) { return Object.keys(g.s.village).length > 3; }]
  );
  news.push(
    ["Five stars: 'Arrived safely, smells of grandmother.'", function (g) { return g.s.mix.online > 0; }], ["One star: 'Ordered olive oil, received olive oil.'", function (g) { return g.s.mix.online > 0; }],
    ["Take one olive with water, says box that used to be a bottle.", function (g) { return g.s.mix.pills > 0; }], ["Doctor recommends oil on bread. Pill department furious.", function (g) { return g.s.mix.pills > 0; }],
    ["Mule refuses last twelve steps, opens negotiations.", function (g) { return g.s.hill === 1; }], ["Monorail carries crates, cat, and one uncle.", function (g) { return g.s.hill === 3; }], ["Knees of the valley request a winch.", function (g) { return g.s.hill === 0; }]
  );
  root.OLV = { hill: hill, CRATES: CRATES, folk: folk, village: village, kidNames: kidNames, plots: plots, cares: cares, spacings: spacings, lab: lab, kits: kits, KITCOST: KITCOST, ages: ages, channels: channels, STAGES: STAGES, buildings: buildings, byId: byId, upgrades: upgrades, cultivars: cultivars, heirlooms: heirlooms, seasons: seasons, customers: customers, achievements: A, news: news };
})(typeof window !== "undefined" ? window : globalThis);
