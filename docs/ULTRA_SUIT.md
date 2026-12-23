# CYAN'S ULTRA SUIT

Armour that transforms from her bare body: rigid plates slide out of a round unit on her back, run over her limbs in a wave, lock with a flash on their seams, and fold back in.
Colin's sheets: `images/reference/characters/cyan_ultra_suit/` (B = the base; A's shoulder caps + hip shields). Code: `src/12zzs_ultrasuit.js`. Picture: `images/feedback/ultra_suit_1_strip.jpg`.

**Find it:** hero CYAN, skin BASE. The shield button in the bottom row (gamepad: quick bar, ARMOUR), or debug menu HERO: ULTRA SUIT.

## The body under it
`cyanbase` ("BASE"). `tools/cyanbase/rig.mjs` makes `models/characters/cyan_base_game.glb` from Colin's `models/cyan_bare.glb`: his mesh, texture and coverings exactly as uploaded. No clothing is ever added to her: armour only, and her own covers stay on.

## How it is built
- One mesh, one material, one 1024 atlas (`python3 tools/ultrasuit_atlas.py`). About 150 plates + the unit (housing, turning core, claws, vertebrae) + 12 ribs a tube.
- Every plate is one bone of a small skeleton of its own. `usPose` runs when the renderer asks for that skeleton (after all of her pose layers), reads her bones and writes the plates. Nothing is parented to her model.
- **`usMeasure`** reads her bones in the bind pose and how thick she is round every limb. A plate is described by limb, `t` (0..1 along it), degrees round it (0 front, 90 outer side, 180 back) and `pad` (cm off the skin). So the armour is not tied to one mesh.
- **Another body (Colin's clothed Cyan):** same bone names + one row in `USFIT` (`pad` = more room everywhere, `arm` = how much wider she holds her arms, `sole`). Hero id must match the row.
- The left side is modelled, the right is its mirror.
- Body plates move with the mean of the bones that move the skin under them (`S.mix`), still as one stiff piece. Limb plates: one bone.

## The transform (2.6 s out, 1.6 s back)
`usParts`: `at` = [leaves, locks] in seconds, `way` = its stops: home (the unit), along the spine, over the shoulder / hip, down the limb. A `clasp` = an outer plate that travels plus two wings on its edges that swing shut round the limb as it lands. `g` = the group whose seams flash together. A `pop` = a small part (lamp, joint disc, fin, aerial) that slides out of its plate after that has locked.
Two layers: thin dark ribbed sleeves close first, the pink plates land on them. Sleeve + arm band are open on the inside, so nothing thick lies between her arm and her chest.

## Checking
- `JAX.usPoke(JAX.ultraSuit.S)`: skin outside its plate, and arm plates inside body plates, in cm, in the pose she is in.
- `JAX.ultraSuit.hold = 1.25`: one moment of the transform, held. `null` = go on.

## Cost
| | triangles | draws |
|---|---|---|
| folded (unit + tubes) | 1.6k | 1, +1 shadow |
| armour on | 14.7k | 1, +1 shadow |
| armour on, LOW | about 10k | 1, +1 shadow |

## Later: damage + tiers (Colin's rule, no job yet)
- The armour comes off in bits when she takes damage. So every plate stays its own piece with its own matrix (`S.M[i]`, written in `usPose`): shifting, tilting or throwing one off is one more matrix there, nothing else has to change. Never merge two plates into one.
- Thicker tiers on top as power-ups, each hero with their own: a plate row in `usParts` gets a `tier` (default 1); a tier = the rows up to it. A tier 2 plate seats on the same limb with more `pad`.

## Switches (debug menu, HERO)
ULTRA SUIT; ULTRA SUIT LAMPS (sheet A's round pink lamps on shoulders, hips, knees); ULTRA SUIT TUBES 1 / 2 PER SIDE.

## Next passes
Boots closer to the sheets, a far version, more sound, timing after Colin's notes.
