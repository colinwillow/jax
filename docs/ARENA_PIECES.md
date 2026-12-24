# THE TWO-SIDED ARENA, in pieces

Colin, Dec 23: "a two-sided level... you start on your side and there's a river in the middle, maybe a few different jumps or ways across, a central bridge, maybe a central court; then there's the roads, but some of it is just terrain, some of it more wood, maybe there's a building."

See it: `?sb=twoside` (DEV PLACES > VEHICLES > TWO SIDES). Only some pieces: `?sb=twoside&piece=river,bridge`. One piece alone on the lift: `?sb=showroom&piece=arena-river` (`arena-bridge`, `arena-jump`, `arena-pipe`, `arena-court`, `arena-woods`, `arena-house`, `arena-base`), kind LEVEL PIECES.
Design sheets: `images/reference/bigpush/arena/`. Contact sheets: `images/feedback/bigpush/arena/`.

## How it is built
It stands on the ROAD KIT (12z_roads): its ground, lake water, trees, grass, cars, road lights. `sb=twoside` is `sb=roads&two=1`. Files: `12zzzzz_twoside` (land, paint, colliders, showroom rows), `_tsriver`, `_tsbridge`, `_tsways`, `_tscourt`, `_tsland` (woods, house, base).
- Metres, y 0 = the ground, the river runs along x at z 0, the two sides are +z and -z and are mirrors of each other. Water top y -1.6. `TSL` holds the places: court x -15, bridge x 14, ford x 41, broken road x -44, ring straights z +-44.
- A PIECE = `TS.P.<id> = { name, at, win, moves, build(C), tick, blast, stage }`. `C.k` a kit in the arena's paint, `C.g` its lights, `C.node(name, pos, parent)` a moving part, `C.solid(x0,x1,y0,y1,z0,z1)` a wall, `C.floor({...})` a deck or ramp you can also go UNDER.
- ONE material (`textures/arena/kit.webp`, 1024 x 1280: 4 x 5 painted tiles + 8 swatches). A piece = 1 draw + 1 for its lights + 1 for ALL its moving parts (`tsRig`: each part is rigid on one bone).
- `at: [x, z, turn]`: turn 0 to 3 = quarter turns, 4 = MIRRORED over the river (the other side's copy). `C.breaks(node, wall, hp, 'glass' | 'pump' | 'plate' | 'tank')` = a part that can be shot or blown off. `TS.flat` keeps the ground level under a piece, `dry: true` keeps it out of the river's mirror.
- Lean (`12zzzzz_tslean.js`, arena only): each piece's triangles lie in order (over .22 m2, over .045 m2, the rest): whole within 9 m of its edge, two groups to 34 m, the biggest only beyond, and the biggest only in the river's mirror + the shadow. No shadow past 9 m, no mirror pass from the bases, low pieces not drawn from inside a base with its gate shut.
  The hills outside the ring are laid in 10 m tiles (the height map too, so feet and picture agree). The grass, kerbs + empty pools use the fun track's savings (`FTN.arena`). The far mountains draw only the stretch in view. Parked cars: plainer wheels past 12 m, no coils / arms / cabins past 30 m. Two cars a side (truck + hero car, buggy + rambler).
- What breaks comes back: `TS.mend` (45 s; the tank 72 s), only when nobody looks, stands or parks there. A piece may answer with `onBack(C, B)`.
- Beyond the ring (`12zzzzz_tsfar.js`, piece `beyond`, 1 draw + 1 for its lamps, 2,930 triangles): the broken ring over the river's west end, the dead walker in the east, a mast behind each base (pink lamp, cyan lamp). The tree line = `TSWD.line`, the maples' own far cards.
- Keep 16 textures a shader: the paint uses 7 at most.

## The pieces
| piece | size | what it does | draws / tris |
|---|---|---|---|
| THE RIVER | 18 to 47 m wide, 2 depths | runs; wakes round everything in it; you wade the ford (x 41) + the court's two arms (~.5 m deep), float in the drop (3.4 m), cars go to hover. Drifting junk, reeds, two boat ramps, a robot fishing (it looks at her, now and then hooks a tyre) | 4 / 9k + reeds |
| THE DEAD FREIGHTER BRIDGE | 45 x 8.4 m, deck y 2.4 | carries cars + robots; cover on deck; its middle span takes 90 damage (three blasts), cracks, falls on its hinge, hangs 16 s, its rams haul it up again; the head's eye wakes and looks at who is near | 5 / 15k |
| THE BROKEN ROAD | gap 18.4 m, lips +2.5 | the car jump: 25 m/s clears it, less lands in the water and hovers out; on foot by the pier in the middle | 2 / 4k |
| THE PIPE + THE STEPS | 31 m | through it (burst open in the middle), over it (crates as stairs), or beside it over slabs + a drowned car | 4 / 5k |
| THE COURT + THE HAND | 24 m | cover at .6 / 1.25 / 2.6 m, a hiding place under each platform; a 12.5 m hand holding a vending machine, lit both ways; a blast makes it clench + spit a can | 4 / 17k |
| THE WOODS | 46 x 17 m, each side | 11 trees, 38 ferns taller than she is (they bend away from her + cars, rustle; `TS.hide(x, z)` says 0..1 how hidden a spot is), a hollow trunk to run through or on top of, a dead tree whose eyes follow her and shut when she comes close | 2 + the track's trees / 2k |
| THE PUMP HOUSE | 12 x 9 m, 2 floors + roof, each side | drive straight through; stairs inside and outside, up to the roof; 9 windows, the shutter, 2 pumps (they explode) and the roof tank (rolls off the back) break | 4 / 8k |
| THE BASE PLOT | 30 x 24 m, each side | walls 2.7 m, a firing step, a gate that slides open for her, cars and walkers (`C.S.lock = true` keeps it shut), a pad for a Mother, 3 for pods, a car crate, one drain as the back way in; a blast near it sets its lamps flashing | 4 / 8k |

Whole arena, LOW upright, eight spots (roof, house, base at night, woods, court, bridge in the evening, ford, pipe): 78 to 103 draws, 111k to 136k triangles (woods, while the night sky still fades out: 143k). Before: up to 134 draws, 212k. Her see-through outline (12.3k) is in the 136k; it comes and goes with what stands in front of her. Leave the rest for the fight.

## For the rules (the MOTHER mode)
`TS.bases()` gives both sides in world metres: `{ side, C, mother, pods[3], crate, gate, back, spawn[4], yaw, out[3] }`. Side 0 = +z. `out` = goals in steps from the gate to the bridge. The crate is only a model: opening it is for the rules.

- **`TS.nav()`** (`12zzzzz_tsmatch.js`): lays the robots' walking grid (`navArena`) over the whole arena, about a second of work (headless), so call it behind the match's start screen. Both gates count as open. Deep water is no ground; the shallows (court arms, ford) cost double, so the bridge wins where it is near. `navOff()` ends it. Ways found in 0.2 to 15 ms.
- **`TS.ways`**, `TS.way(i, side)`: the three crossings (bridge, pipe, ford) as points from that side's end to the other, to send squads different ways. Without them everybody takes the shortest: the bridge from the bases, the pipe from the right.
- Walked by real walkers: base to base over the bridge both ways, 50 s each (113 m at 2.6 m/s); through the pipe; into the ford; off the court.
- Memory, LOW: 121 MB of textures at the start, 124 MB after all eight spots (limit 135). The arena's own shapes: 4.6 MB.

### What the match must call here (the MOTHER worker makes this change; the arena's half is done)
1. Wait for `TS.ready`. Behind the start screen: `TS.nav()` in place of the battleground's `navArena(...)` (about 1 s, headless). `navOff()` when the match ends.
2. `TS.bases()` for the Mothers, pods, hero spawns and gates, in place of `swgAt(...)` / `SWG.home`. Index 0 is OUR side at +z; the battleground has us at -z.
3. `TS.way(i, side)` (0 bridge, 1 ford, 2 pipe) to send squads different ways.
4. The way from base to base is about 113 m (battleground: 64 m between the Mothers), about 50 s for a walker: making times, match length and the rival's distances need their own numbers here.
5. Room left on LOW: the arena's worst view takes about 142k triangles / 103 draws of 220k / 160.
Then a joint test: both workers, a whole match in `?sb=twoside`. Not done yet.

## Checked (headless, the game's own update stepped by hand)
- On foot: over the bridge, through + over the pipe, over the court + up its ramps + under its platforms, both wades, the drop. By car: bridge at 20 m/s, jump at 28 and 31 m/s, ford, across the drop.
- Pieces 5 to 7, both sides: through the trunk, through the house, up both stairs to the roof, gate, firing step, pads, drain both ways. By car: through the house and in at the gate without stopping. Walkers: woods, house, gate, drain. A window by a bullet, a pump by a blast, the tank by bullets.
- Small walkers (`SWM` order DEFEND on the far side): over the bridge and through the court. They have no route finder: they go straight, so give them goals in steps.
- Grenades rest on every deck. The span: break, hang, haul, walk again. Pieces read at day, evening, night, dream.
- NOT checked: a real phone; two players; stepping stones by thumb; blasts from every weapon.

## Test it
`node tools/twoside.mjs <dir>` keeps one browser open; drop `<dir>/x.js` bodies in, answers land in `x.txt` (`WIDE=1` landscape, `SB=sb=showroom` the lift). Only one at a time on a folder.

## What is left (handover)
1. Colin's yes or no on the layout (`images/feedback/bigpush/arena/layout.jpg`).
2. The MOTHER match here: the paths and places are ready (`TS.nav`, `TS.ways`, `TS.bases`); the match itself still counts in the battleground's own metres (`swgAt`).
3. The car crate should open.
4. Try on a phone, with a gamepad, with two players, with every weapon; the stepping stones on foot; memory.
5. The arena's paint asks `HVKit.uv` where its cells land and lays its picture there (`tsMats`), so the hives' sheet may grow.
