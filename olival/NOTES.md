# Olival: notes for whoever works on it next

Several AIs work on this game, one at a time. Before editing: `git pull`, then `git log -10 --stat -- olival oliveiro/sound.js` and read what changed. Commit small, say in the message what changed for the player, push to `main` (that publishes).

## Files
- `map.js` land, terraces, road, places. `sim.js` all rules, no drawing, runs in Node.
- `models.js` things, materials (`textured()` = surfaces). `people.js` bodies and poses: one function per movement, each returns a pose array. `bigtree.js` the detailed tree.
- `world.js` scene, drawing of people, trees, giestas. `rooms.js` interiors. `chart.js` maps.
- `walk.js` the player: moving, driving, actions, sleeping, hoeing. `npc.js` shop talk. `games.js` tree, press and market games. `main.js` panels and missions.
- `../oliveiro/sound.js` all sounds, made in code, shared with the clicker Oliveiro.
- `three.min.js` is a reduced build: many three.js classes are missing. Check before using a new one.

## Rules
- After every edit raise `?v=N` in `olival.html` AND in the imports of every `olival/*.js`, the same number everywhere. Different numbers load a module twice and break the game. `sound.js` has its own number in `olival.html`.
- Saves live in localStorage `olival:save`. Only add fields, never rename or remove them.
- Footsteps follow `userData.step` (two per cycle), so sound and feet stay together. Change speeds in `GAIT` (people.js) and `PACE`/`RUN` (walk.js) together.
- Mission colours: green = goal, orange = delivery, pink = the player's own mark, the same on card, map and in the valley.
- Direction since 2026-12-22: no new features for now. Refine animations, textures and sounds.
- Carriers tip olives into a vehicle at the loading place (a driver waiting, or parked by the player within 16 m, `bay()` in sim.js), otherwise into the crates. `unclaim()` frees trees, buckets and vehicles whose worker has gone.
- A press worker (at the mill, or at the own press once there is one) unloads vehicles the player parks at the door: `haul()`, `brought()`, `pressAt` in sim.js.
- Drivers: `need()` scores vehicles, `kept()` says which ones wait for the player, `dusk` is when driving ends, `idleWhy()` is what a waiting driver says. Method names in the Sim class must be unique: a second `free()` once silently replaced the first and nobody let go of vehicles any more.
- Automation refinements (v32): idle pickers with no ripe trees help carry waiting buckets; buying your own press redirects active press workers up to the quinta immediately; multiple press workers stack speed at your own press; late-afternoon oil sweep delivers remaining small batches when presses finish.
- Global cel-lighting & render options (v33): true 24h moving sun & moon in `skyDome()` and `light()` (global shadows hand off cleanly from sun to moon at night); cel-shaded stepped clouds & enriched Douro palette; full live Render Settings tab persisted in `localStorage` (`olival:gfx`).
- Diegetic bottles & footprints (v34): every vehicle (`pickup`, `tractor`, `ape`, `donkey`, `van`) and market stall shows exact individual cel-shaded olive oil bottles (`bottleRack` in `models.js`) matching `r.ob` / `s.market.stock`; walking, jumping, donkey hooves, and dirt-road driving leave fading footprints & tracks (`W.stepPrint()`).
- Expanded hilltop village & Portuguese architecture (v35): widened `TOP` plateau to 35 village buildings with 3D shutters, stone sills, flower boxes, wrought-iron balconies, awnings, granite quoins, glowing streetlamps, stone benches, festive bunting, and painted shop signs (`TABERNA`, `OFICINA`, `LAGAR`, `COOPERATIVA`, `SUPERMERCADO`).
- Lush valley foliage & wildflowers (v36): expanded wind-rippling cel-shaded grass meadows & riverbank reeds (`grassMesh`), instanced poppies/daisies/lavender/chamomile wildflowers (`flowerMesh`, both scaled by `gfx.foliage`), granite Douro boulders, and multi-tiered cypresses & umbrella stone pines.
- Character models & living wildlife (v37): smoothed character shoulder sockets (`people.js`), added shirt collars, brass belt buckles, warm cheek shading, slimmer boots; added soaring valley swallows (`W.birds`) and fluttering meadow butterflies (`W.flies`).
- Banco do Douro & farm loans (v38): walk-in neoclassical bank (`PLACE.bank`, `ROOMS.bank`) on the village square with Dr. Henrique (`npc.js`), three loan tiers (`LOANS` in `sim.js`), scaling credit limit (`creditLimit()`), midnight interest, penalty-free early repayment, and Money tab summary (`s.loan`, additive save field).
- Touch (iPhone/iPad) & WASD controls (v39): multi-touch `pointerId` tracking on `#stick` (dual-thumb play), sprint glow ring, touch driving `#pedals` (Gas/Brake), fixed iPad joystick/minimap overlap (`@media (pointer: coarse)`), safe-area insets for landscape iPhone, and Spacebar handbrake while driving.
- Diegetic farm details & Douro landmarks (v40): growing gold pile on farmhouse chest (`money`), wall-mounted `BIO · AZEITE` organic certificate (`s.label`), visible crushed olives & rising oil vat inside presses, rustic stone water well, wooden crossroads signposts, kilometer stones, and pulsing river boat wakes.
- Calçada cobblestones, roof tile shading & painterly mountains (v41): procedural Portuguese calçada limestone cobbles on village & city plazas (`models.js` `KIND[1]`), richer terracotta tile variation, and two-tone cel-shaded sunlit/misty distant Douro mountain ranges (`world.js` `far()`).
- Seasonal valley palettes & strolling village locals (v42): Autumn/Winter/Spring/Summer transform hillside earth, grass tint, and wildflowers automatically in `world.js` (`paint()` / `heaps()`); five friendly local villagers (`W.locals`) stroll around the cobbled hilltop square and fountain by day.
- Road surfaces (v44): `roads()` in `world.js` lays ribbons with a `lane` attribute (metres across, metres along, paving 0 dirt / 1 setts with gravel shoulder / 2 setts in a village); `D.lane` (surface kind 6 in `models.js`) draws wheel tracks, grassy crown, granite setts, kerbs and ragged edges from it. The farm track beside the terraces uses the same ribbon. `VERGE` is the grass colour of the season. The ground mesh is lowered a little under roads so it never shows through.
- Stamina: numbers in `STAMINA` (`sim.js`). `S.lastNight` (bed / out / start / none) sets the full bar `S.fresh`; `S.tire()` spends, `S.recover()` gives back, `S.winded` means no running until 18 is back. Only for the player, not for workers. Saved as `s.stam` with `s.slept`. The bar `#stam` places itself next to `#map` in `main.js`, wherever the map stands.
- Mountain road & land (v46): change the road by its way points `WAY` in `map.js`; `ROAD` is the smooth curve through them (many short pieces, so never compare `q.k` with fixed numbers, use `along()` and `STOP`). `wide(s)` is the extra half width, `ground(x, z)` is what you stand on. `shelf()` lays the road on the slope: a gentle bank uphill, open towards the river. `folds()` shapes the hills. `W.contours()` says where old groves are: their tracks are drawn along the heights (`CONTOUR` metres apart, surface kind 1) and their trees (`W.groves`) stand on them.
- Third and first person only, no view from above. Every step of the line can be done by the player or by a hired person, who may have two jobs.

## Testing
`python3 -m http.server 8000`, open `/olival.html`. On localhost `window.OLT` gives access to the game; `/olival.html#still` stops the loop so that a test can call `OLT.step(dt)`. Check a phone size too.
