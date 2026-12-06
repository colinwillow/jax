# Melee weapon model spec (for Colin's one-handed melee weapons, Dec 6 2026)

Status: the CODE is ready, the MODELS are not. The saber is the only weapon in the game today. Every row in the weapon table (`WMEL.table` in `src/09g_wmel.js`) already has its reach, swing speed, damage, swing style and sprite. When a model lands, a worker adds it to `MWPNS` (`src/09f_mwpn.js`: model, grip, size) and it swings through the same code as the saber. Conventions match docs/JET_MODEL_SPEC.md and docs/BIKE_MODEL_SPEC.md.

## The weapons (one-handed)
| Weapon | Reach | Swing | Damage | Style | Sprite |
|---|---|---|---|---|---|
| saber (row 1, in game) | 2.3 m | 0.32 s | x1.0 | slash | crescent smear |
| sword | 2.2 m | 0.34 s | x1.1 | slash | crescent smear |
| axe | 2.0 m | 0.42 s | x1.4 | slash | crescent smear (warm) |
| hammer | 1.9 m | 0.50 s | x1.8 | smash | ground impact ring + dust |
| mace | 1.9 m | 0.46 s | x1.6 | smash | ground impact ring + dust |
| spear / glaive | 3.0 m | 0.36 s | x1.2 | thrust | fast line along the strike |
| whip | 3.4 m | 0.40 s | x0.8 | lash | whip-crack streak + tip snap |

Damage is a multiplier on the versus melee hit (VS MELEE DMG, 4 per hit; a hero has 10 HP). Each one strings, hitstuns, launches on the 3rd hit and wall-bounces like the unarmed melee. These numbers are a first pass, to tune once each weapon can be held.

## Budget
- **About 1,000-3,000 triangles.** It's held in one hand at arm's length; spend the polygons on the silhouette (the head / blade edge, the guard), not the grip.
- One material if possible (two at most). Textures 512-1K. A GLB under ~1 MB.
- No far version needed.

## Scale / axes
- GLB, **1 unit = 1 m**, real size. A sword is ~0.9-1.1 m, a hammer ~0.6-0.8 m, a spear ~1.6-2.0 m.
- **The origin is the GRIP POINT**: the centre of her fist, where the hand closes around the handle.
- **The blade / head points along +Y** (up out of the top of her fist). The handle runs down -Y from the origin (a pommel can sit a little below).
- **+Z is the cutting edge / striking face**: the direction the weapon hits with on a forehand swing (for an axe, the bit; for a hammer, the face; a sword's leading edge).
- Weld the mesh (no split vertices / triangle soup), especially if it came from Tripo.

## Empties (positions only)
- **Tip**: the far end of the blade / head (the sword's point, the hammer's face centre, the spear's point, the whip's last segment). The hit sweep and the trail run from the grip to this point.
- **Mid** (optional): halfway along the striking part. If it's missing it's computed from the grip and the Tip.
- **Guard** (optional): the crossguard / the top of the handle (sparks on a parry).

## Separate nodes (optional)
- **Head**: for a flail / mace on a chain, the swinging part, pivoting at its attachment.
- **Segments** (whip): a chain of child nodes `Seg1 … SegN` from the handle out, each pivoting at its base (the whip bends through them).

## How it mounts
- It parents to her right hand's weapon bone, **`weapon_root_right`** (same as the saber). When she dual-swings, the left hand gets a mirrored copy on `weapon_root_left`.
- No rig on the weapon itself, apart from the optional Head / Segments above.

## What happens in code when it lands
1. Add it to `MWPNS` in `src/09f_mwpn.js` (its file, grip offset, size). `WMEL.table` already has its swing.
2. It's picked with the weapon switch like the saber. Swipe left / right on the right stick swings it.
3. Tuning lives in the perf panel (PLAYER & MOVES): WEAPON SWING SPEED, WEAPON LOCK-HIT, SWING SPRITES, plus the shared MELEE MAGNET / HITSTUN / VS MELEE DMG.
