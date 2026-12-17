# TERRITORY: take ground, build on it, defend it (Colin, Dec 14 2026)

Status: Colin said GO on the DOMINATION test (Dec 14). Revision 3: his answers folded in (section 0). Building: step (a).
Colin: *"blends third person shooter mobile and kind of Clash of Clans. I think it would be super cool. Let's do it."*

Order: **first a DOMINATION test mode** (4 teams, one medium map, one live match) to prove the dynamics: taking ground, deploying
workers, watching them work. **Then the persistent world** (the same rules on a board that never resets).

## 0. Colin's answers (round 3) + the BUILD ORDER

- **Build ANYWHERE.** No adjacency rule: building takes time, so you can run deep into enemy ground and drop a builder (it will probably get killed).
  The Go-style "next to your own tiles only" rule stays as a test switch, **ADJACENT ONLY: OFF** by default.
- **Bots in the empty seats: yes.** Solo with bots must be fully playable and fun.
- **Ending: a timer**, selectable **5 / 10 / 15 min**, most tiles wins. Hooks left for later modes: points for HOLDING zones over time
  (domination-style hold zones), elimination / last one standing, lives. The main mode is still, later, the never-ending persistent world.
- **Hives: walkers and flyers first, plus CRAWLERS**: they exist (the spider walker, `src/05j_spider.js`: six legs, crawls, short belly-jet
  hops) with their own SPIDER BASE (`SPB`, `src/05d_hive.js`), so a crawler hive is in step (c).
- **PERF IS CRITICAL** (his phone dips to ~15 fps): the tile board is ONE mesh + one shader reading a small data texture (never a mesh per tile);
  the wall is one mesh; no material is ever created per spawn; units come from the shared enemy / pickup POOLS (the perf worker's) once they land;
  every new material is compiled at build time. Each build reports fps and draws.

**Build order** (one build each, each playable on its own):
a) the plus map + the 8 m tile grid on the ground, 4 team colours, a TERRITORY pad in the Construct + `?sb=territory`, solo vs bots, the timer;
b) the DEPLOY menu on the helper-robot button: the builder bot, build time, tiles flip, destroyed buildings flip tiles back;
c) the bot factory + hives (walker / flyer / crawler) + the unit queue + defenders;
d) PARTS;
e) online with 2+ phones (relay room, the host runs the board, late-join sync, the leave switch).

## 1. The loop (read aloud)

You pick a colour team and drop onto a map laid out like a giant board of square tiles. At the start your team owns a few tiles at the
end of its arm, and all you have is one little builder robot. Hold the robot button and tell it what to build: a bot factory, which makes more
builders, or a hive, which breeds enemies of one kind. Every tile your team builds on turns your colour. Once a hive is up you can queue units
from it, and when someone attacks, they pour out and defend it, just like the hives in the story. To take ground, you go out with your
gun, destroy what the other teams have built, and build on the rubble. Your colour spreads square by square, in patches that you can join up
later. Building costs parts, which you get from wrecking things and from the ground you hold. Nothing is safe except what defends it.

## 2. The board: a grid of 8 m tiles

- **Tile = 8 m.** That is the city's own SLOT grid: every 32 m chunk is already a 4 × 4 grid of 8 m slots that pieces stand in
  (`src/02_mega.js genChunk`, "a 4x4 grid of 8 m slots"). So a tile edge always falls on a chunk edge or a slot edge, a building never
  straddles two tiles, and the streets (on chunk edges, `GRID` in `src/01_world.js`) line up with tile rows. 8 m is about 4.5× her height:
  a building and a fight fit on one tile, while 16 m (a 2 × 2 of slots) would make a team spread too slowly. A landmark cell (160 m) is 20 × 20 tiles.
- **A tile's state** = `team` (or neutral) + what stands on it (`kind`: none / factory / hive:<type> / later walls, turrets) + its `hp`.
  A tile is claimed when one of your buildings stands on it. It goes neutral when that building is destroyed, and becomes theirs when
  an enemy builds there. Territory is any shape of squares, in separate patches if you like.
- **Ground you may build on:** ANY tile (his call, round 3). The Go-style "next to your own tiles only" rule is a test switch, OFF by default.
- The grid is no harder than fixed blocks: it is a flat 2D array keyed by tile, and every tile has the same rules. Fixed blocks are not needed for the test.
- **The look:** seen from above, a faint tile grid on the ground, each owned tile tinted its team's colour with a lit border round each
  patch. The big map (`src/11b_map.js`) draws the same board.

## 3. Building: the robot menu becomes DEPLOY

- **The button exists:** the helper robot's HUD button (`src/05w_helperbot.js`: TAP = away / back, HOLD = an icon fan; today BACKPACK,
  SIT TIGHT, with ATTACK / PICK UP / DRIVE greyed out). In TERRITORY the fan is the **DEPLOY** menu. The builder bodies are the helper robot
  model, tinted to the team.
- **At start: 1 BUILDER.** Pick what it builds, then tap a tile in front of her (a ghost of the building on the grid): it flies there and builds it.
  - **BOT FACTORY**: makes more builders, one at a time, on a timer.
  - **HIVE** of one enemy type: WALKER base, FLYER base, plus the crawler kinds (`05j_spider.js`, `05p_robugs.js`), all base styles from
    `docs/HIVES.md` / `src/05d_hive.js`, tinted to the team with `enemyTint` (`src/03d_faction.js`).
- **Each hive adds its own entry to the fan.** Tap it to queue that unit; it takes time to produce and waits at its hive (the roster cap,
  `HIVE.roster`). When an enemy player comes within range, the defenders pour out, just as hives work in the story. Builders also REPAIR
  damaged buildings near them.
- **Resource: PARTS** (simplest that fits). You get them from: a destroyed enemy building (it drops a pile you run over, through the loot
  pickups in `src/05g_loot.js`), enemy units you kill (a few each), and a slow trickle for every tile your team holds. Parts are shared by
  the team. (It's called PARTS so it isn't confused with SCRAP, the store currency.) Start costs, to tune: builder 20, factory 60, hive 80,
  a unit 10, plus a build time for each.

## 4. FIRST SLICE: the DOMINATION test (one build, then tuning)

**The map: a medium plus sign.** A 7 × 7-chunk box (224 m, 28 × 28 tiles), using only the PLUS: a centre 3 chunks wide plus four arms
3 chunks wide, 33 chunks in all. Each team starts at the end of one arm (2 × 2 tiles owned, 1 builder); the centre is neutral ground, a real
city district (WORKS / SKYLINE, `docs/CITY_DISTRICTS.md`) full of things to fight over. Outside the plus there is a wall of force-field dome
(the `05o_secbeacon.js` dome look). It is built with the real city generator, using the chunk-skip hook the arena and the Construct already use for
everything outside the plus, so the hero, weapons, enemies and blocks are all the real ones.

**Teams: 4 colours.** For the test, a single relay room (`server/worker.js`, MAX 12 players): up to 3 humans per team, and the empty
seats are taken by bots (`src/12_bots.js`: player bodies with a brain; a bot builder AI simply "builds next to our patch, aims at the middle").
You join the team with room. The HOST phone runs the board: tiles, buildings, queues, parts, units (host authority, as co-op hives do in
`src/11_net.js`). Guests send requests ("build factory at tile 12,7"), the host applies them and sends tile changes out.

**Leaving the match:** a switch, **LEFT TILES: KEEP TEAM / GO GREY**. GREY = neutral but still standing, so it still has to be destroyed.
No shields, no timers.

**Win (for the test):** the team holding the most tiles when the timer ends (5 / 10 / 15 min, picked before the start; ties broken by kills).
Hooks for later: hold zones, elimination, lives. The persistent world has no end.

**Where:** a new **TERRITORY** pad in the Construct (`src/05za_construct.js` pads, `docs/CONSTRUCT.md`), plus `?sb=territory` and a perf row for development.

**Account:** a SAVED account is required (`src/03f_account.js`: Google / Apple / email linked). A guest sees "SAVE YOUR ACCOUNT TO PLAY TERRITORY"
with the SAVE button already in the locker. The test match writes nothing to the database except XP through the existing `cos_run_start` / `cos_run_end`
(mode `territory`).

**DONE WHEN**
- [ ] The TERRITORY pad in the Construct (and `?sb=territory`) builds the plus map with its force wall; Chunks ms and draws within today's budget, frames from above and at her height.
- [ ] The tile grid shows on the ground and on the big map; each team's start tiles are in its colour.
- [ ] Holding the robot button opens DEPLOY: FACTORY / HIVE kinds with their costs; tapping a tile builds there (anywhere; ADJACENT ONLY switch for tests).
- [ ] A finished building flips its tile to your colour; destroying it turns the tile neutral (or grey); an enemy building there makes it theirs.
- [ ] A factory makes builders; a hive adds its own entry to the menu, queued units appear after their time and come out when an enemy comes near.
- [ ] PARTS go up from wrecks, kills and held tiles; building spends them; one team pot, shown on the HUD.
- [ ] 2 phones + bots in one room see the same board (tile changes, buildings, units); a phone joining late gets a full SYNC.
- [ ] LEFT TILES switch: KEEP TEAM / GO GREY both work when a player leaves.
- [ ] Guests are stopped at the pad with the SAVE prompt. `bash tools/check.sh --boot` passes.

## 5. After the test: the persistent world

The same rules, on a world that never resets.
- **Saved board in Supabase.** `ter_tile` (world, tx, tz, team, kind, hp, queue, built_by, updated_at, ver), loaded and saved in 20 × 20
  pages (one landmark cell each). The world only runs while someone is in it; builds, repairs and unit queues **catch up from elapsed time** on the next load. There is no server tick.
- **Server-checked writes:** players can only read the tables (RLS on). Every change goes through a `security definer` function, the pattern
  `supabase/schema.sql` already uses (`cos_run_end`, `cos_buy`). `ter_build` checks a saved account, the team, that the tile is next to
  your team's ground, the PARTS cost from a server-side pot, and the build time. `ter_destroy` checks the time since you entered, damage
  rates, and the version (the first player to arrive wins). Only the publishable key the game ships is used; no secret ever goes in the client or the repo.
- **Teams of 4 (maybe 6) colour factions**, 8 per team, 32 per world: you're placed on a team with room. One relay room is 12 players,
  so a world is several rooms, one for each area people are in. Offline, a team's ground is defended only by its own hives' AI.
  When one world fills, a second one (a shard) opens.
- **Later:** a way to come back to what you built; other territory styles (urban, spread out); a free-for-all variant for 4 or 8 players, where your colour is just customisation.

## 6. Later slices (in order)

1. DOMINATION test (section 4), then tuning: costs, times, the adjacency rule, the map's size.
2. More to build: walls, turrets, a team CORE; builders that gather parts from rubble.
3. The persistent world (section 5): saved tiles, catch-up, server-checked writes.
4. Factions, team caps, more than one room per world, and the board on a Construct hologram.
5. Points and a leaderboard: kills, tiles taken, buildings, time held.
6. **Skins for buildings** bought in the store: a DESIGN, a colour scheme and your own EMBLEM on your buildings (the cosmetics pipeline in
   `src/03e_cosmetic.js`, `docs/EMBLEM_MOTION.md`), not just a colour.
7. **Store abilities ("almost like Civilization")**: for example, NUKE a block flat and build a SKATE PARK (the jump and rail kits,
   `docs/CITY_DISTRICTS.md`) or a ball-arena STADIUM (`src/05y_arena.js`) there, so players end up playing each other instead of fighting.
8. Voting on the rules (the tuning knobs in one rules row, as `earn_rules` already works).

## 7. Open questions for Colin

Answered (section 0). New ones come with each build.

## Hero spot colour: the KEY GREEN re-texture (paint rules for Colin, build 2056)

Each hero's armour / spot-colour region is painted in **key green** in that hero's BODY colour texture (the main map, same file, same UVs). The game
recolours it: in TERRITORY to the team colour of whoever wears it, everywhere else (title, select, hub, story) to that hero's own default colour.

**Paint rules**
1. Hue: pure green **#00FF00** only. Shade it by VALUE alone: from dark green (e.g. `#003000`) to full `#00FF00`. Red and blue stay at **0**.
   Shadows, highlights and wear are drawn as darker or lighter green, never as another hue.
2. **Nothing else on that hero is green.** Natural greens (a lime light, a green gem) become a different hue (yellow-green, teal) or are moved off
   the key: anything that reads as pure green gets recoloured.
3. Edges: anti-aliased edges are fine. A pixel half key green and half another colour blends softly (the test is "how far green stands above red and blue").
4. The value you paint is the value you get: full green = the full team / default colour, dark green = a dark shade of it. Keep the brightest armour
   areas near full green so team colours read at 40 m.
5. Save over the hero's existing texture (or send the file); no mask file and no code change are needed. A hero is picked up automatically: on load,
   the game looks at the texture, and if it finds key green that hero switches to the key mode. Others keep the old look (and in territory the automatic guess).

**Update (team paint textures, first five: bunny, havoc, cyber4 / Honey, kilo, rodeo).** Colin's painted files use a **lime** green (about 75-95 deg
in sRGB hue), not pure #00FF00, and that works: rule 1 is relaxed to "one green band". The game measures each texture's green band (linear-space hue
percentiles, +-6 deg) and keys that window per material (`uKeyA` / `uKeyB`, default 100-140 deg). Measured windows ran about 55-122 deg. What still matters:
keep that band saturated (above ~40%), keep everything else on the hero clear of it (no other lime or yellow-green), and shade by value. Files live in
`images/heroes/team/<id>.webp`; perf MISC "TEAM PAINT TEXTURES" ON / OFF switches between them and the old maps. Frames: `images/feedback/team_paint_first5.webp`,
headless `node tools/tptshot.mjs <outdir>`.

**Default colours** (outside territory): one table, `HERO_SPOT` in `src/12h_territory.js`, one hex per hero id (cyanb `#ff3aa8`, kilo `#ffde3a`, roach `#9cff3a` ...).
Colin picks the final ones; until then each hero has a placeholder. Live test: `JAX.spot.set('<id>', '#rrggbb')` in the console.

**One hero first:** re-texture any single hero; it works on its own (the switch is per texture). Check `JAX.spot.SPOT.ids` lists it.
Headless check: `node tools/spotshot.mjs <outdir> territory` paints a stand-in key-green band at runtime and shoots before / default colour / team colour.

## CUBE PAINT (Colin, Dec 15): the paint prototype on the cube (build 2062, src/12i_cubepaint.js, ?sb=cubepaint + a Construct pad)

- The cube zone with bare faces (no flyers / wasps / hives); each 40 m face is a 10 x 10 grid of 4 m tiles (600). One overlay mesh + one shader + a 10 x 60 ownership texture.
- WALK = PAINT: the tile under a body flips to its team at once. ENCLOSURE: the tiles that are not a team's split into regions over the whole cube (edges wrap);
  every region but the biggest (and at most 64 tiles: one ring can't take a whole face) flips to that team.
- LOCK: a face all one team locks to it for good. A team's own HOME face never locks for itself. HOME FACES: MAGENTA = the top, GOLD = the bottom.
  Your home face locked by the enemy = your team is OUT (the match ends). Else the clock (3 / 5 / 10 min): most tiles.
- 2v2: her + a bot DEFENDER vs a DEFENDER + an ATTACKER. The cube bots are surface walkers on the real bot bodies (12 botsTick is flat-world only).
- SEE-THROUGH (perf MISC + the start card): the cube's body turns glassy; the far faces' tiles show through, dimmer.
- Later (not built): paint bombs (a cross-shaped flip), bullet trails that flip tiles, the general "fill a plot = it locks" rule on other boards.

## The long view: two scales (Colin, Dec 15; PLAN only, nothing built)

**Two scales.**
- The SMALL game: a domination board. Paint, enclose, build a little, fight; a match with an end (territory, cube paint), in team colours.
- The BIG one: an ongoing world, almost Minecraft / Civilization, where you DON'T have to fight. **No colour factions there**: everyone runs round in their
  own custom skins. You take a plot just by STANDING on it. Nothing is protected: destroy what's there and put up your own. Something interesting someone
  built may simply be left standing by the others.
- **Neutral** = Fortnite-like BUILD PIECES that are simply parts of the world: a block, a roof, a platform, a skate ramp, a jump, a stadium. (Not neutral turrets.)

**Units** come from what the game already has -- crawlers (spider walkers), flyers, mechs, bombers, wasps, the centipede -- each with tiers and
variations (bigger, armoured, faster, other weapons). More varied than a foot soldier / archer / cavalry ladder; the old strategy game was only a loose reference.
**Vehicles** (the motorcycle and the jet car now; cars, tanks, skateboards, planes later) are the TOP-TIER unlock you buy when you are doing really well.

**Built on what exists (each later step reuses the last):**
1. Paint + enclosures (territory 2066, cube paint 2062) + the paint kit (C: paint bombs, the ink jet, vehicles that paint, defending turret towers).
2. Owned enclosed regions = PLOTS you can build on: walls / armoured blockades, turret towers, step (b)'s builders / factories / hives.
3. ONE CURRENCY: points from kills, captures and collectibles (the lightning-bolt pickups) into one pot; every build has a price; vehicles at the top.
4. Unit tiers / variations from the existing enemies, unlocked by buildings.
5. The game board comes first. Non-combat build pieces (skate ramps, jumps, a stadium) come when we get to the big world.
6. MAPS beyond the flat city: the CUBE (built), a VERTICAL map, the INSIDE OF A SPHERE (up = toward the centre), BIOMES with their own robot styles.
7. ONLINE + PERSISTENT last: the board saved (sections 4-5 above), rooms per area.

**Open questions for Colin (later):** is the currency per team or per player; which map after the cube.

## Vertical territory: the MAP first (Colin, Dec 15; D = plots / currency is ON HOLD)

Colin: "the level is like 50% of the game... right now it's all just the same area, not a lot of ups and downs, you can't take over anything that's in
the air." **The plan.** Territory keeps its plus of city chunks and its rules. The map gains LEVELS: raised and floating DECKS, each its own paint
region of 4 m tiles, standing at several heights over the street. Every deck is reached by one of the existing verbs, with gaps sized from the move
table:
- a single jump (about 2.4 m)
- a double jump (about 4.8 m)
- a full-speed wall-run (about 9.7 m)
- an aimed jump pad
- stairs of 0.5 m risers, which she and the bots both walk
- the jetpack (about 35 m of climb from a full tank)

The level design:
- **The centre is the focal point.** A stepped SPIRE: the plaza at 2 m (stairs on four sides), the spire at 8 m (a stair up its west face, or a
  wall-run), and over it the floating CROWN at 16 m. The crown is a ring with a hole; the spire's pad throws you up through the hole and onto it.
- **Each arm has its own character, with the bases at the tips.**
  - SOUTH / magenta: ROOFTOPS, two 7 m roofs joined by a BRIDGE over the street, with a sky deck at 14 m above it.
  - NORTH / gold: an OVERPASS at 5 m with stairs at both ends, a 10 m TOWER, and a sky deck at 15 m.
  - WEST / lime: TERRACES at 2, 4 and 6 m, each one jump up, with a sky deck at 12 m.
  - EAST / violet: ISLANDS floating at 4, 8 and 12 m, each with a pad from the street.
- **Jetpack pickups**, one in each arm and one on the plaza, make every deck a jetpack route too.

How it works:
- **Rules on each deck.** A deck is painted like the ground (stand on it), and enclosure works per level: a deck's rim is its edge, so a ring on the
  plaza takes the plaza's pocket and never the street under it. Tiles under a block or a stair are off the board.
- **Bots** route by level: stairs, ledge hops, a jet climb from a launch point (medium skill and up), or walking off the edge to go down. Easy bots
  only take decks they can walk to.
- **The minimap** draws the decks over the ground tiles: a shadow, then a white rim that gets brighter the higher the deck. The deck she stands on
  gets a cyan rim.
- **Code and switches.** It lives in src/12k_tervert.js (the layout is one table, TVL). The switch is perf MISC "VERTICAL MAP" ON / OFF (next
  load). The headless check is `node tools/tvshot.mjs <outdir>`.

Next passes:
1. Grind rails as routes (the city rails are off by default and keyed by chunk).
2. Wall-run faces marked on the blocks.
3. A look pass on the blocks and slabs: trim, neon underside, the team colour on held decks.
4. Bots using the pads.
5. A second sky deck per arm.
6. Tuning the heights and gaps from play.

## CUBE BASE-BUILD: slice 1 (Colin, Dec 17; src/12l_cubebase.js, ?sb=cubebase, plus a Construct pad)

Colin: fast shooting plus real-time strategy, "like Fortnite building but with bases: you spawn small hives that make units, and the units fight for
you."

What the slice has:
- **The match.** You (magenta, home on the TOP face) against one AI opponent (gold, a cube surface bot, home on the BOTTOM face).
  - It runs on the cube paint mode's machinery: the cube, the surface bots, the knock-out and respawn, and the cards. The tile grid becomes the build grid.
  - The win is a placeholder: destroy every enemy hive.
- **Two small hives**, each one 4 m tile, on any tile of any face except the rim row:
  - the FLYER hive, a tower that launches flyers;
  - the CRAWLER hive, a low mound that lets out crawlers.
- **Placing a hive.** A hologram shows on the tile about 5 m ahead of her: green if the tile is free, red if not. Confirm, and the hive builds itself
  up out of its blocks over a few seconds. Each block drops in along the face's up and lands with a spark.
- **Spawning.** A built hive spawns a unit on a timer, up to a cap per hive and a cap per team. When a hive is shot down, its blocks break into chunks
  and debris.
- **Units** are team-tinted and drawn instanced (one draw per part for all units of a kind):
  - Flyers use the flyer model's own parts. They hover about 3 m up and shoot bolts.
  - Crawlers are two centipede segments. They bite.
  - Units walk and fly over the cube's edges. Each picks the nearest foe in sight (units, hives, her or the AI bot); with no foe in sight it marches on
    the nearest enemy hive.
- **The AI** builds by the same rules, starting on its home face and then the faces around it, and its bot attacks.
- **GOD MODE** is on: any hive, free. The cost hook is `CBX.cost[kind]` against `CBX.pts` (`cbAfford`), ready for points and unlocks later.
- **Controls.**
  - Touch: the BUILD button on the right. Tap shows the hologram of the last hive, and tapping again places it. Hold opens the build ring (slide onto
    a hive). x cancels.
  - Pad: D-LEFT opens the ring (press again for the next hive), D-RIGHT picks or places, and D-LEFT in the hologram goes back to the ring.
- **Tuning** lives in perf ENEMIES & BOTS, under BASE: build time, spawn every, units per hive, units per team, hive HP, AI builds every, AI max hives,
  and GOD MODE.

**Three loop options for Colin to pick from** (the win condition is still open):
1. **TERRITORY PAINT.** A hive claims the ground around it: its tiles take the team colour in a radius that grows while it stands, and units paint as
   they walk. The most ground at the clock wins, and a hive only builds on your own colour. It reuses cube paint's board and enclosure, and the
   strategy is about where you plant.
2. **CAPTURE / DISARM.** A few neutral nodes sit on the cube: generators or beacons. Hold one, standing or with your units, to capture it, and it feeds
   your hives (faster spawns, or bigger hives unlocked). Disarming the enemy's core takes a channel of a few seconds that their units interrupt.
   Points come from held nodes, which is the natural home for the coin cost hook.
3. **FACE LOCK + TRANSFORM.** Take a whole face (every hive on it yours, and no enemy unit standing on it) and it LOCKS. A locked face transforms:
   the cube, or later a sphere, opens like a ball whose shells split apart at the press of a button, so the face becomes a fortress or a cannon or
   opens a path to the core. Lock the enemy's home face, or most of the cube, to win.

## NATURE vs MACHINE: the territory paint test (Colin, Dec 17; src/12n_natmach.js)

Territory paint, reskinned as two sides and played 1v1: you against one AI bot on the other side. The perf MISC switch is TERRITORY SIDES:
NATURE, MACHINE or OFF (OFF is the classic 4 teams). It takes effect on the next load. Painting works as before.

- **Nature tiles grow.** Moss creeps out from the middle of the tile, then grass tufts rise and sway, then flowers pop open. The look is 12m's: the
  moss palette, the grass blades and the blue-heavy flowers.
- **Machine tiles** turn into dark gunmetal plates with glowing seams and circuit traces carrying neon pulses, laid down by a bright scan line.
- **The board** draws only each patch's edge, so the boundary reads.
- **The sky follows ownership.** Nature's share of the painted ground sets the light, stepping from NIGHT to DREAM to EVENING to DAY, along with the
  cloud palette, the mist and the rain.
  - Over the strongest nature blocks (32 m each, spread out), 12m's voxel clouds tear open, the mist burns off, the rain stops, and a sun shaft
    stands with warm light pooled on the green.
  - Machine ground keeps the storm.
- **Cost:**
  - Draws: one per tile type (moss, plates, grass, flowers), plus the shafts and the clouds, so 6 draws.
  - Lights: no new ones, and the sky is all uniforms.
  - Tile state: one float texture (side and flip time) that every layer reads.
- **Headless check:** `node tools/nvmshot.mjs <outdir> [off]`.
- **Later:** themed weapons per side. Flamethrowers and bombs that burn plants back, against plant bombs, vines and water that grow life.

**Pass 2: organic spread** (Colin on 2133: the tiles "look kind of cheap"; the sandbox growth looks "a lot better").
- **The tile grid is now data only.**
  - Each tile eases toward its side over about 1.6 s in one weight texture.
  - Ownership is drawn through a blurred, noise-warped sample of that texture, so patches spread, merge and fight along a ragged front.
  - There are no squares and no grid lines; the board draws nothing in this mode, and the decks keep only their rims.
- **The ground is one draw** covering the plus and every deck.
  - Nature: 12m's moss with the bright creeping rim on the front, glowing ROOTS racing just ahead of it, little SPRINGS deep inside, and the far grass
    painted in (brush strokes, colour variation, a slow wind band).
  - Machine: plates laid along its own front, with a scan line on the edge, seams following the field's contours, and panels and circuit pulses inside.
- **Grass is NGRASS** (src/12n_ngrass.js), Colin's recipe, shared so 12m can use it too.
  - Real blades only in a ring of about 20 m round the camera, one tapered triangle per blade, one instanced draw.
  - GRASS DENSITY LOW / MED / HIGH gives 6k / 10k / 14k blades.
  - Blades grow in clumps and thick along the fresh rim. All wind motion is in the vertex shader, with a root-to-tip colour ramp, toon, and no cards.
- **Flowers** pop open in waves behind the front, within 45 m of the camera.
- **TREES:** where a 32 m block stays at least 85 % nature for 6 s, one of 12m's own hero trees grows there, with its whole seed event (the pulse, roots,
  moss waves, the tree, its shafts and butterflies). There are at most 2 (perf MISC, 0 to 4), and machine retaking the block takes the tree down.
