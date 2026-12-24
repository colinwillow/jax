# THE NEW HUB (`?sb=hub2`)

One place: she is chosen on a stage, and walks off that same stage into the hall. The old hub and the title are untouched.

![the walk-off, and the rooms](../images/feedback/bigpush/hub2/hub2.webp)

Code: the place is `src/inside/hub2.js` (on the inside kit, docs/INSIDE.md). Choosing, camera, garage and gate are `src/12zzzk_hub2.js`. Art: `python3 tools/inside_pack.py hub2`.

## The old hub
- **Stays, as ideas:** one gate, plates on the floor, the picture of the place in the middle, side rooms, robot arms, step on a plate and the place is locked in.
- **Goes, because everything shouts at once:** hanging hoses, screens on every wall, floor rings and spokes, floating cubes, 19 murals, neon strips on all three galleries, the sinking set, the turning ring overhead.
- **Why the old walk-off could not be real:** the title lives in a scene of its own (`stage`), the world in another (`scene`). The hub shows a copy of the set. Here she stands in the world from the first picture, and "choosing" is only a camera in front of her.

## Plan (metres; she looks along +z)
```
 z 44  +---- GATE bay, 10.8 wide, 9.6 high ----+    doorway 6 m wide, 6.1 high, at z 41
 z 37  +--+                               +--+
          |      HALL 32 x 28, 13 high       |      corners cut 6 m
 GARAGE ==|        TABLE at z 21.5           |      table 4.8 across; six plates in a ring of 6.4
 6.5 x 15 |        (door 5.5 x 4.2)          |
 z 9   +--+---- STAGE box, 13 wide, 8.6 -----+
 z 0            deck 5.8 across, 0.63 high, at z 5
```
- **Stage:** plain shutter, one deck, two arms at the sides. She is the one bright thing.
- **Hall:** the table is the one bright thing. Step on a plate: the old model sinks into the table, the new one comes up, the gate's leaves slide open on a picture of the place. Walk through: today that is a page change.
- **Gate:** old travel, new frame. THE HOME PORTAL (docs/HOME_PORTAL.md) goes in its 6 m.
- **Garage:** the room of `?sb=garage` itself, with her car on its lift. CUSTOMIZE at her lift opens `?sb=garage`, which is still a page change.

## The walk-off, measured
`node tools/hub2walk.mjs outdir` (`WIDE=1`, `HERO=1` changes her first). It presses the real SELECT and logs every frame. Software rendering, so compare the numbers with each other, not with a phone.

| | Standing on the stage | Walk-off |
|---|---|---|
| Longest frame, upright | 219 ms | 240 ms |
| Longest frame, wide | 363 ms | 416 ms |
| Shader programs, wide | 192 | 193, probably the ghost that shows her behind walls, back on |
| Textures, wide | 119 | 118 |

The camera ends on the game's own numbers, so there is no blend at the hand-over.

## Loading and memory
First picture, same slow test machine, two runs each on LOW: **new hub 30 to 34 s, title 42 to 45 s.** It was 63 to 73 s. `?sb=hub2&go=1` now skips what the hub never shows (`NOTITLE` in 10_update): warming the old title's stage, the title robot, and the fight rehearsal in the play loader. Each place behind the gate is a page of its own and still rehearses itself. Price: the first shot fired inside the hub may hitch.
- First seconds need: her, the stage, the hall's shell (one mesh, one 2048 x 1024 sheet), about 60 draws.
- Already waking while she is chosen: the garage piece by piece, her car, the arms.
- Cost seen, upright LOW: 47 to 71 draws, 67k to 145k triangles.

## Not done
- Three shaders are still built during the walk: her see-through ghost (two) and one glow. The switch HUB: OLD / NEW; title logo, modes, story, online and options on this stage; skins; the HOME PORTAL.
- Not checked: real phone, real gamepad, sound, daylight, texture memory in MB.
