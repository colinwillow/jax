# THE ASSEMBLY CHAMBER (start-screen set, locker, drops room)

Colin's reference: `images/reference/assembly_chamber/sheet_01.webp`. His words: "set and setting: the robotic arms, the hanging tubes that connect to
them, the beam down from the top, the big ring thing at the top and the platform at the bottom, hazard tape everywhere, the little computers, hologram
screens, and a background that's mechanical, warehousey, eroded, with tubes and lights." One set, three uses: the TITLE, the LOCKER (the arms dress the
hero), the DROPS room (crates come up through the floor iris).

Code: `src/08e_chamber.js` (`CHB`). Sandbox: `?sb=chamber` (the title with the chamber on, + VIEW TITLE / WIDE / KIT). Perf panel LOOK:
`TITLE CHAMBER ON/OFF` (default OFF until Colin says), `CHAMBER Q HI/LO`, `CHAMBER VIEW`, and one switch per layer (`CHB RING / PLATFORM / BEAM /
CABLES / HOLO / ENV / BACK`) for the A/B. Debug: `JAX.chb` (`stat()`, `kit`, `holo(id)`, `mount`).

Split of work: this lane = the set (everything below). The second worker = the RIGGED ROBOTIC ARMS, the floor IRIS aperture and the DROP CRATES.
They plug into the set through `CHB.mount` (named anchor points: `arm.L`, `arm.R`, `arm.BL`, `arm.BR` on the ceiling ring, `iris` at the deck centre,
`crate` under it) and `CHB.cable(a, b, opts)` / `CHB.liveCable(getA, getB, opts)` (a hose that follows a moving arm). The deck has a removable
centre disc (`platform.deck`) for the iris.

## The kit (read off the sheet), each a builder with a stable id

| id | what (from the sheet) | how |
|---|---|---|
| `ring.ceiling` | the big CEILING RING: chunky worn gunmetal blocks round a drum, pink windows on the blocks, a hot PINK LIGHT BAND under the lip, an inner pink ring round the emitter | 16 lathed segments (bevelled profile) + 12 boxed blocks; pink emissive strip tiles |
| `ring.emitter` | the CYAN BEAM EMITTER at the ring's centre: a drum with a cyan lit disc underneath, a cyan square lamp on the front | lathe + emissive disc (a flat disc, never a sphere) |
| `platform` | the stepped PLATFORM: three tiers, hazard-striped edges, pink light strips on the risers, blocky side modules, two front steps | lathe bands per face (hard normals), 8 side blocks, steps |
| `platform.deck` | the deck's centre disc (floor plate) | its own piece so the iris can replace it |
| `beam` | the glass BEAM tube from the deck to the emitter: cyan, brighter at both ends, streaks rising | 2 additive shader cylinders (glass shell + inner core), open ended |
| `rails` | the yellow GUARD RAILS (U frames) on the platform's second tier, front left / right + back | tube along a U path, worn hazard-yellow tile |
| `mod.ringseg` | ring segment (the arc piece with the pink strip) | lathe arc |
| `mod.capsule` | capsule tubes: glass with caps, one with CYAN FLUID + bubbles, one pink | cylinder caps + glass + emissive fluid |
| `mod.panel` / `mod.grate` / `mod.hazard` | wall panel, floor grate, hazard block (yellow-black) | boxes, tile per face |
| `mod.cab03` | the "03 bunny" cabinet: tall gunmetal cabinet, pink strip, bunny + 03 in pink | box, its own tile |
| `cable.*` | CABLES & TUBES: dark hoses with steel COLLARS, sagging, and GLOWING cyan / magenta conduits; hanging loops from the ring | catenary tubes + collar rings; sway in the vertex shader |
| `env.console` | the little computers: a pedestal terminal with a slanted screen | boxes, screen tile (emissive) |
| `env.desk` | terminal desk (screen on a stand, keyboard deck) | boxes |
| `env.server` | server cabinets with pink vertical strips + vents | boxes |
| `env.floorplate` / `env.vent` / `env.fanbox` | floor plates (tread), vents, fan boxes | boxes, tiles |
| `holo.body` | hologram: BODY SCAN (figure, grid, readouts) | shader card |
| `holo.brain` | hologram: BRAIN SCAN (head profile + bars) | shader card |
| `holo.wave` / `holo.bars` / `holo.reticle` | waveform, bar chart, reticle | shader cards |
| `holo.title` | the SIMULATION / ASSEMBLY CHAMBER bar with 03 + bunny + slashes, and the progress bar | shader card |
| `back.wall` | the background: eroded warehouse wall, columns, crossbeams, pipes, little lights, grime | painted planes (back + two sides) + modelled pipes |

## Materials (four families, two textures)

- ONE painted ATLAS (`CHB.atlas`, 1024 colour + 512 emissive, 4 x 4 tiles of 256), painted on a canvas at load: wear, panel lines, rivets, CHIPPED
  light edges and rust streaks are IN THE TEXTURE, not geometry. Every box face / lathe segment shows one whole tile, so the painted chipped border reads
  as a bevel on every face.
  - worn GUNMETAL (2 tiles: plain + rust), light ARMOUR plate (the ring's pale blocks), FLOOR tread, GRATE, FAN
  - RUST / chipped edges: in the gunmetal tiles
  - HAZARD yellow-black (stripes, worn), hazard-YELLOW paint (rails)
  - PINK + CYAN emissive STRIPS (strip tiles carry a lit bar in the emissive layer), SCREEN, the 03 cabinet face, a full-glow tile for conduits
- ONE material (`MeshStandardMaterial` + a small shader patch) draws ALL the hard surface: a per-vertex glow tint (`aGlow`, emissive colour per piece),
  a per-vertex pulse phase (`aPulse`, lights breathe), 4 fake NEON LIGHTS (pink ring band, cyan beam, pink / cyan screens) added in the shader -- no real
  lights are added to the stage (a new light recompiles every material on it). The cables use the same material + a sway patch (`aSway`).
- The glass beam, the holograms and the back wall: their own small shaders / material.

## Budgets (phone first)

| | draws | tris | notes |
|---|---|---|---|
| hard surface (ring, platform, rails, modules, env) | 1 | <= 45 k | merged by material, static |
| cables + collars | 1 | <= 12 k | sway in the vertex shader |
| beam | 2 | < 1 k | additive, open cylinders |
| holograms | 1 | < 100 | ONE atlas canvas, every card merged |
| back wall + floor | 2 | < 2 k | painted |
| total | <= 8 | <= 60 k | CPU per frame: a few uniforms + 4 light positions to view space. Textures ~6 MB. `CHAMBER Q LO`: half the segments, no core, no fake lights |

## Composition (the title)

The chamber is anchored on the hero (`selRoot`), faced to the camera, the deck top under her feet. Three depths:
1. HERO + CHAMBER: the platform under her, the beam round her, the ceiling ring above (its pink band + the beam's top fill the top of a portrait
   screen under the logo), the arms (worker 2) left and right reaching in, hoses hanging from the ring.
2. CONSOLES + HOLOGRAMS: a terminal + server cabinet left, a desk terminal right, hazard blocks + capsule tubes on the floor; the BODY SCAN card upper
   left, the BRAIN SCAN card right, small wave / bars / reticle cards, the SIMULATION ASSEMBLY CHAMBER bar low. The menu can live on the cards later:
   `CHB.holo(id)` gives the card's canvas region + a redraw.
3. ERODED WAREHOUSE: a painted back wall ~9 m back + two side walls angled in, pipes and lamps in front of it, fog to the stage's dark.

Portrait frames the hero tall with the ring cropped at the top; landscape shows the whole chamber with the consoles + holograms either side.

## Build order

1. Kit pieces (this doc, the atlas, every builder) + `?sb=chamber` VIEW KIT (the pieces in rows, as the sheet). Frame vs sheet.
2. The composition (TITLE / WIDE), the fog, the fake lights, the perf switches; frame vs sheet, draws / tris.
3. Worker 2's arms + iris + crates plugged into `CHB.mount`; live hoses to the arms.
4. Colin's bigger piece images: refine each piece to them.
5. The menu on the hologram cards; the LOCKER and the DROPS uses.
