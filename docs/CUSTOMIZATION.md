# CUSTOMISATION: skins, mix-and-match, attachments, base mesh

Colin's idea, from BUNNY (Dec 2026): "a skin would be the full paint job, but then you could mix and match: one shin from one skin, the other thigh
from a different one, midriff exposed ... any forearm could be robotic ... the bunny headset made separate so anybody could wear it ... more stuff for drops."

What exists today, what each idea needs, the cost on a phone, and the order to build it in.

## 0. What ships now (build with BUNNY)

- **Skins = alternate albedo maps on the same mesh and UVs.** A skin swaps one texture; there's no new geometry.
- **Drop-in folder:** `images/skins/<hero id>/1.webp, 2.webp, …`. These are found at load by HEAD requests, so nothing downloads until a skin is picked (07 `skinFind`).
  - Optional `skins.json` in the same folder: `[{ "file": "1.webp", "name": "NEON", "rarity": "rare" }]`.
- **The picker:** ◀ SKIN ▶ above the hero's name on CHOOSE YOUR FIGHTER. It only cycles skins she owns; a 🔒n shows how many are locked.
- **Ownership:** each skin is a COSMETICS item `skin_<hero>_<n>` (slot `skin`). It's wearable when owned through 03f `cosOwned`: STOCK, her server inventory, or DEV UNLOCK ALL. DEFAULT is always free.
- **Memory:** only the chosen skin's texture is ever loaded. On a phone it's shrunk to 1024 (the same as the heroes' own maps, 1275).

## a. Per-REGION skin mixing (one mesh, every skin on the same UVs)

**The region mask is automatic.** Each vertex gets the region of its dominant skin bone (Head/Neck → head, Spine1/2 + Shoulders → torso,
Spine/Hips → midriff, Arm → upper arm, ForeArm → forearm, Hand + fingers → hand, UpLeg → thigh, Leg → shin, Foot/Toe → foot; L and R separate).
That's 15 regions, with no painting. The proof is `images/feedback/bunny_region_mask.png`, made on BUNNY's mesh:
- head 1663 verts, torso 1012, midriff 370, upper arms 180 each, forearms ~165, hands ~380, thighs ~380, shins ~395, feet ~400.
- To do: the 8 ARP `*_base` finger bones need adding to the hand rule.
- Borders follow the bone-weight transition, which is already a few cm wide at every joint, so a blend is free (below).

**How the game would draw a mix, cheapest first:**
1. **BAKE AT EQUIP (recommended).** When she equips a combination, draw one texture on the CPU or GPU:
   - For each texel, take the region's chosen skin. The region per texel comes from a one-off REGION ATLAS: rasterise the mesh in UV space, each triangle coloured by its vertices' region.
   - Feather the borders by a few texels.
   - Then use the result as her ordinary map: one draw, one texture, zero shader cost in play, and every existing system (glow, paint, hue, x-ray) keeps working.
   - Cost: a ~50-100 ms one-time bake at 1024 when gear changes (in the locker, never mid-fight), plus the source skins' memory only during the bake (load, bake, free).
2. **Shader select.** Per-vertex region (an attribute) plus a 15-entry uniform of skin indices, sampling a texture array (WebGL2) or an atlas.
   - Live switching, but every owned skin stays resident (4 × 4-5 MB at 1024), an extra sample per pixel, and every hero material patch has to learn it.
   - Only worth it if parts change mid-game.
3. **Seams:** where two regions meet, blend by the bone weights. For a vertex, w = its weight on the region's bone vs the neighbour's, so a 50/50 vertex is a 50/50 mix. With the bake this is a feather in UV space instead.

**Robotic vs organic forearms across skins:** if one skin paints a forearm robotic and another human, the mesh is the same either way: paint only, no shape change.
A real shape change (a chunky robot arm on a slim arm) needs geometry (see b/c).

## b. ATTACHMENTS (headset, helmets, capes ...): separate meshes on bones, wearable by any hero

- **Already built:** 07d accessory sockets plus COS `accSlots` (head / back / feet / weapon), with the TOP HAT and the NEON CAPE as examples.
- **The bunny headset as the first real one:**
  1. Split the headset off her mesh in Blender (select it as loose parts or by material, P → separate).
  2. Rigidly weight it to the Head (or keep its own small chain for the ears), export it alone.
  3. Add it as a `head` item `acc: 'bunny_headset'`.
  4. Her mesh keeps the hair it covered, or the hair under it gets hidden: see the body-hiding rule in c.
- **Fit across heroes:** a head item is placed on the Head bone, scaled by the hero's head size (from headY / the HeadTop_End distance), with an optional per-hero offset table for oddly shaped heads (ROBOTHEAD's TV).
- **Phone budget:** +1 draw per worn attachment, ideally < 2k tris and 512² texture each.

## c. His BASE MESH plan (a near-nude base, clothes as extra geometry)

What it needs:
- **One rig, one rest pose:** every clothing item is skinned to the same Mixamo skeleton in the same rest pose as the base, so a shirt follows the body exactly (weights transferred from the body in Blender: Data Transfer, nearest face interpolated).
- **Body hiding under clothes (no poke-through):** each clothing item lists the body REGIONS it covers (from the mask in a, e.g. a shirt → torso + midriff + upper arms).
  - Covered body triangles are dropped from the draw (an index-buffer subset per region, swapped at equip) or discarded in the shader by region.
  - This also saves fill and tris.
- **Clothes stay a little off the skin** (2-5 mm) and are tested on the most extreme clips (melee_02, slam, hurricane_kick, the roll). herocheck's CLIPS pass can measure cloth-vs-body like it measures arms.
- **Phone budget per hero:** a total of ~25-35k tris and ≤ 4 draws (body + 2-3 clothing pieces), each ideally sharing ONE 1024 atlas, or baked into one at equip (as in a.1, extended to separate meshes with their own UVs).
- **Capes / skirts:** the existing chain sim (MOUSSA's sashes, the hair chains) with bodyCaps colliders.

## d. CROSS-HERO sharing

- **Same rig names:** Mixamo (already true for every hero), so attachments and clothing follow any hero's bones.
- **Clothing across heroes:** needs a SHARED BASE MESH: the same topology or at least the same proportions + rest pose. Otherwise each item has to be refit per hero.
  - Practical path: one base per body type (e.g. female base, male base), with heroes as skins / heads / attachments on a base.
- **Skins across heroes:** need a COMMON UV LAYOUT, which only comes from a shared base mesh. Today's heroes are each Tripo meshes with their own UVs: skins stay per hero.
- **Region items across heroes** (a 'robot forearm' for anyone): a texture region only transfers with a shared UV layout; a geometry part transfers with a shared rig + similar proportions.

## e. DROPS / ECONOMY

- **Per-part items:** `part_<region>_<skin>` (e.g. `part_forearm_L_neon`) as COS items. Slot = the region, rarity per part, series = the crate.
  - A full skin = a bundle of its 15 parts (owning the skin grants all of them).
- **Crates (the Rocket-League-style series in 03f):**
  - parts drop individually: forearm and shin pieces common, head and torso rarer, full skins as the top tier
  - attachments (headsets, helmets, capes) as their own items
- **The equip screen (the locker, 08b):**
  - pick a base skin, then override regions one by one
  - preview with the bake (a.1) on change
  - save as a loadout per hero (`jax.look.<hero>`).

## Order to build

1. ✅ Skins as whole paint jobs, drop-in, owned via COS (this build).
2. Region atlas tool + BAKE AT EQUIP, behind a DEV switch, on BUNNY with her 3 skins.
3. Per-part COS items + a locker region picker.
4. The bunny headset split off as the first cross-hero attachment.
5. Base mesh + clothing (with his base meshes), body hiding by region.
