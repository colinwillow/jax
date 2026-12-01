# CYANIDE audio: sources and licences

Older files are listed in `audio/CREDITS.txt`. This file lists every sound added from build 326 on: the source page, its licence, and what was done to it.
**Only CC0 sources**: nothing comes from a commercial game.

## Sword impacts by material (build 326): `sw_*.mp3`
Designed one-shots. Each variant layers a low THUMP (lowpassed and pitched down), the material's body (a crunch, clang or scrape) and a delayed
TAIL (falling debris or a metal ring). They're mixed, compressed, levelled to one loudness (mean -17 dB, limited), and saved as mono 44.1 kHz 96k mp3.
Rebuild with `python3 tools/sfx_impacts.py <downloads> audio` (the layer recipe for every file is in that script).

| files | used for |
|---|---|
| sw_stone_1..6 | the sword through stone / brick / kit blocks |
| sw_metal_1..5 | glow crates, barrels, the crane |
| sw_rubble_1..4 | the voxel sandbox (dirt), moss blocks |
| sw_robot_1..5 | robots, drones, mechs, the centipede, the hive |
| sw_flesh_1..3 | the wasp, loot crates (pitched down) |
| sw_break_stone_1..2, sw_break_metal_1..2 | the big layer on a kill, a finisher or a break-through |

Source packs (all **CC0**, OpenGameArt):
- "75 CC0 breaking / falling / hit sfx": https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx (bfh1_rock_*, breaking_*, falling_*, hit_*, metal_*)
- "100 CC0 SFX": https://opengameart.org/content/100-cc0-sfx (metal_*, slam_*, hit_*, gong_*, pot_01)
- "20 sword sound effects (attacks and clashes)" by StarNinjas: https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes (sword_clash.*)
- "4 metal dings / rings" by StarNinjas: https://opengameart.org/content/4-metal-dingsrings (ding.4)
- "Metal impact sounds": https://opengameart.org/content/metal-impact-sounds (bing1, bong1, thud3)
- "Various sound effects": https://opengameart.org/content/various-sound-effects-0 (crush, break_stone, small_rock_impact)
- "Dull explosion": https://opengameart.org/content/dull-explosion (explosion_dull.flac)
