# One-shot Mixamo set

Every new character gets the game's exact animation set, fitted to its own body by Mixamo, with one upload and one paste.

## Steps for Colin

1. **Upload the new hero to Mixamo.** Mixamo takes FBX / OBJ / ZIP, not GLB.
   - For `models/characters/cybergirl_outfit_03.glb`: from Cinema 4D, export her as **FBX (binary): the mesh + the skin + the `mixamorig` skeleton, WITHOUT `weapon_root_left/right` and their tips.** Mixamo then recognizes its own skeleton and skips the auto-rig.
   - The weapon joints don't need to survive the trip. The pack step puts them back from her GLB, with the orientation fix below.
   - If Mixamo still complains about the skeleton, upload the mesh alone (unbound) and let it auto-rig. The weapon fix is measured anatomically, so it re-computes on a new skeleton too.
   - Go to mixamo.com, then UPLOAD CHARACTER. Check she's the character in the viewer (the "primary" character).
2. **Open the console.** In Chrome or Edge, on mixamo.com: F12, then Console. If Chrome says so, type `allow pasting` first.
3. **Paste the whole of `tools/mixamo/mixamo_set.js`** and press Enter. A panel opens at the top right and shows the character's name. Check it is the new one.
4. **Press CHOOSE FOLDER & START.** Pick an empty folder (e.g. `Downloads/hero_mixamo`) and allow Chrome to edit files there. Leave the tab open. It takes about 3 s a motion, so roughly 4 minutes for about 65 files.
   - If it stops (tab closed, network, Mixamo hiccup), paste again and pick the **same folder**. It reads `_manifest.json` and carries on. Failed motions are retried.
   - Without folder access (Firefox / Safari), the files go to Downloads. Allow "multiple downloads" when asked.
5. **Send the folder**, or zip it and drop it in the chat. Then step 4 below packs it into the game.

### What you get
- `_character.fbx` is the one skinned file: the character as Mixamo fitted it.
- `<gameName>.fbx` is one file per game clip (`idle.fbx`, `run_f.fbx`, `p_idle.fbx`, `katana_spin.fbx`, …). Each is FBX binary at 30 fps with no skin. It is in place where the game's copy was, and trimmed where the game's copy was trimmed (e.g. `up_back` is 11–80 % of Getting Up, which keeps the `kd` get-up timings right).
- `<gameName>~<mixamo id>.fbx` are **look-alikes**. They are fetched only where Mixamo has several motions with the same name ("Idle" ×18, "Walking" ×20, "Floating"…) and the ID isn't certain. The pack step keeps whichever one matches the game's clip by pose, so you don't choose.
- `_manifest.json` records what was fetched: the ID, Mixamo's name, the length, in-place and trim for every file.

## How the motions were identified (steps 1–2)
- `cyanide_motions.json` lists every clip CYANIDE plays with its exact Mixamo motion ID: gameName, mixamoName, inPlace, fps, trim, confidence, the match evidence and notes. It is rebuilt by `python3 tools/mixamo/build_motions.py`, which also regenerates `mixamo_set.js` from `mixamo_set.template.js`.
- **Names never decided anything.** `identify.mjs` and `identify.html` turn each clip into a rig-independent signature: model-space directions of 15 body segments plus normalized hip height, at 30 fps. Each clip is compared with all 2,392 library motions (`retarget-anims/library`, Mixamo on Y Bot, keyed by ID). Each comparison is done two ways: over the whole length (time-scaled), and as a window slid along longer motions, which is how the Mixamo trims were found. Mirroring was also tried for the clips that didn't match.
- **Validation:** Jax's 26 clips are library motions with known stems, and all 26 came out first. The best scores were 2–8 against runner-ups of 12+.
- `evidence/` holds the raw results for the game GLBs (Jax, the suit) and the hero's source FBX (her own downloads plus the Lite Rifle and Pistol packs).
- **Confidence (hero set):** 39 sure, 14 likely, 6 none. The six are not downloaded:
  - `tuck` and `flip_open` are Korajin's held poses, not Mixamo.
  - `slam`, `melee_01`, `melee_03` and `hurricane_kick` have no match. The hurricane kick's NAME matches, but its pose is 49 off (also mirrored), so it was edited.
  These, plus his C4D stance poses (`pose_pistol` / `pose_rpg` / `pose_rifle`), are carried over from the current bake.
- **Same-name IDs:** the library linked a file to its ID by name plus duration. Where the name is shared, the script checks the ID's name and length on Mixamo before exporting. If they don't match, it searches Mixamo by name and fetches the look-alikes.

Run it again yourself:
```
# needs ../retarget-anims beside this checkout; FBX input needs three's FBXLoader: npm pack three@0.180.0 && tar xzf three-0.180.0.tgz
THREE_EXAMPLES=$PWD/package/examples/jsm node tools/mixamo/identify.mjs out.json models/characters/cybergirl2.glb "animations/Idle (4).fbx@calm" "models/characters/cybergirl2.glb:melee_01!m"
python3 tools/mixamo/build_motions.py
```

## The weapon joints (new hero, `cybergirl_outfit_03.glb`)
The guns are authored in the ORIGINAL CYANIDE's `weapon_root_right` frame (`models/characters/cybergirl.glb`: barrel along the joint's -X, grip at its origin). `weaponframe.mjs` expresses each file's joint in an **anatomical hand frame** (wrist → middle knuckle, the knuckle line), so rig axes and rest poses drop out. It then computes the joint transform that puts the new hero's gun where the reference holds it:
```
node tools/mixamo/weaponframe.mjs models/characters/cybergirl.glb models/characters/cybergirl_outfit_03.glb Right   # (and Left)
```
- **Her joints as authored:** turned **14.6°**, and 7–8 cm off the reference's hold (at reference height). In the render, the pistol is rolled about 20° and rides above the fist.
- **The fix** is a hand-local transform, the same form as the game's `rec.wFix`, in her file's units (0.01 armature, so cm):
  - right: q `[-0.00982, 0.05544, -0.6208, 0.78195]`, p `[-0.1852, 2.5715, 0.2]`
  - left (the exact mirror): q `[-0.00982, -0.05545, 0.6208, 0.78194]`, p `[0.1852, 2.5715, 0.2]`
  - That is her joint post-multiplied by `[-0.04615, ±0.03226, ±0.11395, 0.99189]`.
- **Proof:** `node tools/mixamo/grip.mjs out.png pose_pistol pistol models/characters/cybergirl.glb <new.glb> '<new.glb>|q|p'` makes `evidence/grip_pistol.jpg` and `grip_rifle.jpg`.
  - Columns: the reference, as authored, rotation-only, full fix. Rows: front, side.
  - Her C4D stance pose is carried over, and the hands are matched anatomically.
  - With the full fix, the grip sits in her fist with the barrel forward, like the reference.
- **Two more things the pack step must handle:**
  - She is 0.84 m tall, against the game's ~1.5 m.
  - Her bones sit under a 0.01-scale armature, so every gun mounted on her joint as-is comes out 100× too small.
  The pack step applies the scale, sizes her to the game, and writes the fixed joints into her GLB. Re-run `weaponframe.mjs` on the packed file; it should then report ~0°.

## Step 4: into the game (`pack.sh`)
```
bash tools/mixamo/pack.sh models/characters/cybergirl_outfit_03.glb cybergirl3 ~/Downloads/hero_mixamo   # the folder mixamo_set.js filled
```
It needs `blender-addons/pipeline/setup.sh` once per container (Blender as `bpy`, gltf-transform). It takes about a minute plus one second per download. It writes `models/characters/cybergirl3.glb` and `models/characters/cybergirl3_poses.glb`, which are what the `cyber3` CHARS entry loads.
1. **Resolve** (`resolve.mjs`): maps Mixamo's file names ("Idle (1).fbx") back to their clips by the manifest's order.
2. **Convert** (`fbx2clip.py`): turns every FBX into a clip.
3. **Pick by pose** (`pick.mjs`): for each game clip, keeps whichever of its main download, look-alikes and slider variants matches the game's current clip, plus the window. The trims are found by data too.
4. **Prep** (`hero_prep.py`): scales her head bone to CYANIDE's 1.517 m (mesh 0–1.77 m) and applies the scale, so the bones sit at scale 1. Under her 0.01 armature, every gun would otherwise be 100× too small.
5. **Bake** (`blender-addons/pipeline/bake.py`):
   - every clip: a Mixamo download on her own skeleton is copied exactly;
   - any clip without a download (the 6 non-Mixamo ones always): retargeted from the original CYANIDE (`models/characters/cybergirl.glb`);
   - his three C4D stance poses (`graft.mjs` grafts them onto a skeleton so the bake can read them).
6. **Weapon joints** (`weaponframe.mjs`). **If his model has weapon joints, they are KEPT exactly as he placed them** (`--keep`: carried across through the hand's anatomical frame and scaled with her). They are derived from the original CYANIDE's hold only when the model has none. The log says which path it took. Build 341 showed why: the derived hold overwrote his placement and put her pistols through her wrists. Either way, the joints' animation tracks are dropped, because the bake keys every bone and they would otherwise put the old orientation back every frame. Then WebP + Draco.
7. **Check** (`check.mjs`):
   - the weapon joints against his placement, or the reference when derived (they must read 0.0°);
   - every clip against the original by pose;
   - arms vs torso through the stance and locomotion clips, beside the current suit;
   - grip renders in her own baked pistol / rifle / RPG stances (`work/mixamo/<id>/check/`).

**Build 303 is a dry run, with no downloads yet.** All 59 clips are retargeted from the original CYANIDE (pose error ~3 against it), and her weapon joints read 0.0° / 0.0 cm on both hands. Her fist closes on the grip (fingertip distance: middle 0.32, ring 0.41, pinky 0.64 of rest, against CYANIDE's 0.30 / 0.30 / 0.48); the open look in the renders is her long claws. **The arms clip:** her armoured sleeves are thicker (4.8 cm radius vs the suit's 3.7). With retargeted clips, her right arm sits up to ~4 cm inside her torso through the stance and run clips; the suit sits within about 1 cm of contact. That is the job of the Mixamo set fitted to HER body. Run the script, then `pack.sh` with the folder, and the check shows the difference.

Mixamo's raw animations are never committed (licence: use in your own projects, don't redistribute). The repo holds only IDs, scripts and the game's own converted clips.
