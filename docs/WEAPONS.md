# WEAPONS -- the roster, the numbers, and how they're balanced

His rule: *"each gun scoped appropriately: harder to use = more powerful"*, and he likes *"guns that have a bit of an auto-aim bend to them"*.

Hero health is **10** (HP.max). A robot golem has **2** HP. The bigger machines (mechs, the boss robot) have more.
Bullets do the same damage to robots and to heroes. Blasts hit heroes for **5** close / **3** at the edge, times the blast's power.

## 1. What every gun does today (before build 1019)

| Gun | Damage per hit | Fire rate | Range | Spread | Bullet speed | Aim help | Ammo | How you get it |
|---|---|---|---|---|---|---|---|---|
| Pistol | 1 | 6.7 / s | ~42 m | none | 70 m/s | vertical assist vs robots (6 deg) | unlimited | you start with it |
| Dual pistols | 1 each | 10 / s together | ~42 m | none | 70 m/s | same as pistol | unlimited | pick up a second pistol |
| Uzi | 0.38 | 13 / s | ~42 m | 0.045 | 70 m/s | same | unlimited | beacons, drops |
| Rifle (the sniper, with the scope) | 2 | 2.9 / s | ~57 m | none | 95 m/s | hip: vertical assist; scoped: none | 20 (max 60) | beacons, drops |
| Auto rifle | 0.5 | 11.8 / s | ~51 m | 0.035 | 85 m/s | vertical assist | 80 (max 300) | beacons, drops |
| Machine gun | 0.55 | 18 / s | ~54 m | 0.03 | 90 m/s | vertical assist | heat, no ammo | beacons, drops |
| Shotgun | 8 pellets x 0.7 | 1.1 / s | short (falloff) | cone 0.085 | 70 m/s | vertical assist | unlimited | beacons, drops |
| Rocket launcher (RPG) | blast, radius 2.3 m (heroes 5 / 3) | 2.4 / s, AUTO (hold = fire) | until it hits (3 s) | none | **45 m/s** (ROCKET SPEED; was 26) | vertical assist; LOCK mode: one homing rocket | 4 (max 16) | beacons, drops |
| Heat-seeker missiles | 4 missiles, blast radius 1.55 m, power 0.7 (heroes ~4 / 2 each) | one volley per 1.1 s | locks out to 48 m | spread 0.16 | 14 -> 26 m/s | homing lock-on (cone 0.45) | 4 volleys (max 12) | beacons, drops |

Everything a strafing hero does breaks a straight-line gun. The pistol is accurate, but at 1 damage it needs 10 hits on a dodging target.

## 2. The roster (small and distinct)

| Gun | Role | Skill | Power | Aim help (assist multiplier) |
|---|---|---|---|---|
| Pistol | the easy sidearm | easy | low | full (1.0) |
| Uzi / SMG | spray up close | easy | low per hit, high up close | strong (0.8), short range |
| Machine gun | sustained fire, some spread | medium | medium | some (0.5) |
| Sniper (the rifle) | hard, huge damage, scope on aim-hold | hard | huge | little on the hip (0.3), none scoped (0) |
| Rocket launcher | fast rocket, splash; or LOCK + one homing rocket | medium (AUTO) / easy-ish (LOCK, a strafe can shake it) | big | none (0) on the shot: the splash + the LOCK mode are the forgiveness |
| Heat-seekers | assisted volley | easy | low per missile | the missiles home themselves |
| Shotgun | close burst | medium | huge up close | medium (0.7) |
| Auto rifle | the all-rounder | medium | medium | medium (0.6) |
| NEW: Arc gun (a "smart" gun) | bullets BEND toward the nearest target in a cone | easy | low | the bend is the help |

The auto rifle sits between the uzi and the machine gun. It stays for now; if the roster feels crowded it's the first to go.

## 3. The tuning (build 1019)

- **Pistol**: unchanged (1 dmg, 6.7 / s, full assist). Ten hits on a hero: easy, slow.
- **Uzi**: 0.38 -> **0.45** dmg, range cut to **~25 m** (it sprays up close, it doesn't snipe).
- **Machine gun**: unchanged damage, assist **0.5**.
- **Sniper (rifle)**: 2 -> **4** dmg per shot, bullet speed 95 -> **140 m/s**, range **~140 m**. Three hits kill a hero, two if you add any other damage. The scope already exists (hold the aim); scoped shots get **no** assist.
- **Auto rifle**: 0.5 -> **0.6** dmg.
- **Shotgun / rocket / heat-seekers**: unchanged numbers; assist multipliers as in the table.
- Every gun now carries an **assist multiplier** (`GUNS[gun].assistK`, and `gunAssistK(gun)` for any weapon including the rocket and missiles). The versus aim-assist (the co-op worker's) reads it, so one strength number can differ per gun. Against ROBOTS the rule stays vertical-only.

## 3b. The rocket launcher rework (Colin: "almost unusable, it's too slow ... or a lock system that's not 100% accurate")

- **ROCKET FIRE** (perf PLAYER & MOVES, `jax.rktmode`):
  - **AUTO + CURVE** (default; Colin on 1093: "shouldn't be heatseeking, but a very subtle curve ... they curve a little bit into hitting them"): hold = fire at its rate (2.4 / s), like the other guns. The touch hold-to-aim / release-to-fire no longer applies to the launcher.
    - Each rocket bends gently toward the nearest valid target inside a small cone ahead of it (CURVE CONE, default 10 deg), at most CURVE TURN (default 0.8 rad/s), and goes off within 1.5 m of that target (its blast is 2.3 m) (a rocket otherwise passes through a bot's body: only blocks stop it).
    - A rocket passing ~1 m from someone bends in; one aimed 5 m off never turns.
    - No lock, no ring, no beeps: a projectile behaviour, not aim assist (the AIM rule stays vertical-only vs robots).
    - Perf: ROCKET CURVE ON / OFF, CURVE CONE, CURVE TURN.
  - **PRESS-RELEASE**: as before (hold aims, the lift fires once at the reticle's lock).
  - **LOCK**:
    - Hold on a target inside a small cone (0.18 rad, out to 60 m); a ring closes over 0.5 s with rising beeps, then a high lock tone.
    - Let go with a full lock: ONE homing rocket. It aims at a point jittered up to ~0.55 m round the target and bends at most **HOMING TURN** (default 2.2 rad/s). It goes off within 1.1 m and lives 3 s.
    - A sharp strafe or a dodge can shake it: it is not a guaranteed hit.
    - Let go without a full lock: a straight dumb-fire.
    - Targets: robots / golems / hubs (the seekers' list) + bots + hostile versus heroes.
- **ROCKET SPEED** (perf, `jax.rktv`, 20-90): 45 m/s by default with a small motor (+25 % / s). 15 m now takes ~0.32 s (was 26 m/s with +90 % / s: ~0.47 s).
- Blast radius 2.3 m and damage are unchanged. The vertical assist vs robots and the full assist vs heroes are unchanged.

## 3c. Accuracy by range (Colin: "Everything basically has infinite range ... a probability per gun at different ranges")

Every bullet gun has three range rules (`GACC.g` in src/09_combat.js):

- **Spread cone**: a base half-angle, plus a bloom per shot while the trigger is held (capped), recovering when you stop.
- **Effective range**: full damage out to it, then falling linearly to a floor.
- **Aim-assist range**: the assist (vertical vs robots; the versus bend + in-flight steer vs heroes) is at full strength to a0, fading to nothing at a1.

| Gun | Base cone (rad) | Bloom / shot (max) | Full damage to | Floor (at) | Assist full to -> gone at |
|---|---|---|---|---|---|
| Pistol | 0.006 | 0.006 (0.025) | 25 m | x0.5 (50 m) | 20 -> 40 m |
| Dual pistols | 0.008 | 0.006 (0.03) | 22 m | x0.5 (45 m) | 18 -> 36 m |
| Uzi | 0.03 | 0.006 (0.07) | 14 m | x0.35 (30 m) | 10 -> 22 m |
| Machine gun | 0.022 | 0.004 (0.06) | 18 m | x0.4 (40 m) | 12 -> 28 m |
| Auto rifle | 0.012 | 0.003 (0.04) | 30 m | x0.5 (60 m) | 18 -> 40 m |
| Sniper (rifle) | 0.0015 | 0.004 (0.01) | 80 m | x0.7 (140 m) | 40 -> 90 m |
| Shotgun | (its own pellet cone) | - | 10 m | x0.25 (25 m) | 8 -> 16 m |
| Arc gun | (it bends on its own) | - | 25 m | x0.5 (40 m) | its bend is its assist |

- **In-flight steer**: the versus in-flight steer (260 deg/s at full) fades with the cube of the assist fade. At full strength it pulled a spray straight back onto the target at any range.
- **Order**: the assist picks the direction first, then the cone is applied. So the assist steers the cone and a spray still misses at range: the hit chance falls as the cone outgrows the target. That is the "probability per range".
- **Online**: the shooter decides the final direction and the stream carries it (netShot), so every phone sees the same shot.
- **Perf PLAYER & MOVES**: SPREAD ON / OFF, FALLOFF ON / OFF (damage + assist fade), SPREAD x (a global multiplier, 0.25-2).
- **Heroes only (fix after 1107; Colin: "on the ground using the minigun ... it's not hitting them as well")**:
  - The VERTICAL auto-aim vs robots never fades with range: it is the control scheme. 1107 had faded it, which sent mid-range minigun fire over the targets.
  - RANGE RULES HEROES ONLY (default ON): a shot with no hero in its assist cone (robots, enemies, props) gets 0.35x the cone, and no damage falloff unless it hits a hero. The full rules apply only vs heroes, so spray guns can't snipe heroes across the map.
  - Minigun vs a strafing golem (hit fraction; 3 runs pooled at 20 / 30 m):

    | | pre-1107 | 1107 | now |
    |---|---|---|---|
    | 10 m | 0.49-0.62 | 0.78 | 0.94-0.96 |
    | 20 m | 0.58 | 0.44 | 0.55 |
    | 30 m | 0.26 | 0.38 | 0.30 |

Measured headless (5 s of fire at a bot strafing 6 m/s, hit fraction of shots; OFF = the old behaviour):

| Gun | 8 m OFF -> ON | 20 m OFF -> ON | 40 m OFF -> ON |
|---|---|---|---|
| Uzi | 0.97 -> 0.94 | 0.96 -> 0.30 | 0 -> 0 (past its ~25 m bullet life) |
| Machine gun | 0.47 -> 0.68 | 0.90 -> 0.66 | 0.94 -> 0.12 |
| Pistol | 0.59 -> 0.62 | 0.85 -> 0.97 | 0.94 -> 0.18 |
| Rifle | 0.93 -> 0.86 | 0.93 -> 1.0 | 0.93 -> 1.0 |

## 3d. The FLAMETHROWER (Colin, Dec 18; src/12r_flame.js)

A held gun in the normal flow: a rack slot, a loot pickup (orange), the 'flame' entry in GUNS (09). Hold fire: a cone of the 05 flipbook flames, ~8 m, cut short at a wall (rayHitD).
- **Stream:** 7 flames per shot (cd .04 s), born ALONG the aim (not only at the nozzle), small + fast at the nozzle, fat + slow at the tip, so it reads as one tongue at any frame rate. A smoke wisp at the tip now and then.
- **Enemies:** golems and hostile bots in the cone (and in sight) take a little hit damage and are SET ON FIRE (3 s, damage every .35 s, flames on the body).
- **Barrels:** in the cone, the fuse is lit (they roar, then blow).
- **Plants:** nature spots (12m) in the cone heat up; past ~1.1 s they BURN AWAY: a burst of fire, ash puffs, the growth dropped, the green mask lowered, a scorch decal.
- **Scorch:** an instanced ring of 48 decals (one draw): char plus embers, fading out over 60 to 90 s.
- **Fuel:** a bar under the crosshair. It drains in ~7 s of fire and refills after 1.2 s off the trigger; a flame pickup fills it. When empty it sputters.
- **Sound:** a WebAudio noise roar loop (a lowpass body, a bandpass crackle, a whoomp on the press).
- **Cost:** no lights, no new particle pool. The stream uses the barrels' 700-sprite Points (already one draw); live sprites are about 50 while held. The scorch ring adds 1 draw.
- **Test:** `node tools/flamegif.mjs <outdir> [frames]` (?sb=tunnel: 3 golems, a barrel, 2 grown plant spots; the aim is held on them through JAX.flame.fire(on, x, z)). Result: images/feedback/flamethrower_tunnels.gif.

## 3e. The WATER JET (Colin, Dec 18; src/12r_water.js): the flamethrower's pair

A held gun in the normal flow: a rack slot, a loot pickup (blue), the 'water' entry in GUNS (09, no recoil). Hold fire: a pressurised ARC, up to ~12 m.
- **The arc:** one ballistic curve per shot, marched once (wSolid + the ground, so it lands on the street over a tunnel) to where it first touches. On desktop (the mouse, top-down) the speed is solved so the arc LANDS ON THE CURSOR (3 to 12 m). A pad or TPS aim keeps the full arc.
- **Droplets:** 14 per shot from a pooled 600-sprite Points (1 draw), born ALONG the curve with its velocity, so it reads as a rope at any frame rate; they die where it lands.
- **At the hit:** splash flecks (03 debris) and a soft mist puff now and then.
- **Enemies:** golems and hostile bots on the stream are SHOVED along it (position, not into walls; robots half, mechs a quarter). A small one soaked for ~0.25 s is KNOCKED OVER (popped off its feet). No damage.
- **Fires go out**, with steam:
  - burning enemies (12r_flame burnT);
  - a lit barrel fuse, and a barrel's own flame (doused 25 s; 05 updateFire skips it);
  - flame sprites near the hit;
  - burning plant spots;
  - the scorch's embers.
- **Growth:** 12m's sown seeds take water like the sprayer's (w to 1 sprouts flowers or a meadow; keep on it for a tree). 12m's sprout step is run here when the nature sandbox isn't. Unsettled spots grow faster.
- **Wet patches:** an instanced ring of 40 decals (1 draw). Dark glossy ground with a fake neon-sky reflection and ripples while fresh; they dry over ~40 s.
- **Tank:** a bar under the crosshair. About 10 s of water; it refills after 1 s off the trigger. A pickup fills it.
- **Sound:** a WebAudio hiss loop (a highpass jet plus a band of water rush).
- **Cost:** no lights. Droplets live about 100 while held (1 draw), plus wet patches (1 draw).
- **Test:** `node tools/watergif.mjs <outdir>` (?sb=tunnel: flame the golems first, then the water puts them out, douses the barrel, waters 7 sown seeds). Result: images/feedback/waterjet_tunnels.gif.

- **Hold (Dec 18, after Colin's "she holds a pistol and points it off to the left"):** both guns now use the rifle's two-hand hold (06 isLong: pose_rifle, the long-gun seat, its measured barrel). The RIFLE MODEL is a tinted stand-in (orange / blue) until custom models exist. Measured with `node tools/holdshot.mjs <outdir>` (barrel vs aim): yaw 0 deg on Cyanide and on MINIMAL; pitch -3.7 deg (Cyanide) and -9.7 deg (MINIMAL), the same as the rifle itself on each skin. Frames: images/feedback/hold_flame_water_2skins.jpg (rows: Cyanide flame, Cyanide water, MINIMAL flame, MINIMAL water; columns: close day, close night, mid day, mid night).

- **Painted sprites (Dec 18):** both guns' FX are dedicated gpt-image-2 sheets now (1024, 4 x 4, made on black with alpha taken from brightness). The prompts are in tools/flame_stream_sheet_prompt.json and tools/water_jet_sheet_prompt.json; the generator is `python3 tools/gen_fx_sheet.py <prompt.json>` (then saved as .webp). Preview: images/feedback/fx_sheets_flame_water.png.
  - **Flame** (textures/fx/flame_stream_sheet.webp): 3 tongue variants x 4 life frames (ignition, roar, curl, burn-out), 2 smoke wisps, 2 ember clusters. They play in the SAME pooled FLAME draw as the barrels: frames 16..31 sample the second sheet (05 fireEmit takes `st`, `nf`). Barrels keep the old sheet. Past the nozzle a tongue skips its ignition frame.
  - **Water** (textures/fx/water_jet_sheet.webp): 4 rope segments (each turned along its own screen-space motion), 4 droplet clusters, a 4-frame splash crown, 2 mist puffs, 2 steam clouds. All of it is in the water jet's one Points draw. Mist and steam left the puff system.
  - **Draws:** unchanged (flame +0, water 1 + wet patches 1).
  - **Frames:** images/feedback/fx_flame_water_closemid_daynight.jpg (close / mid x day / night; `FXCAM=1 node tools/holdshot.mjs <out> cyanb flame,water`).
  - **GIFs:** images/feedback/flamethrower_sprites.gif, images/feedback/waterjet_sprites.gif.

## 3f. The SUPER CANNON (weapon 'mega'; src/12q_mega.js)

A normal gun since Dec 22 (Colin: "it's just like a weapon"). It waits on the street as a world gun (same prompt, hold or slide; walking over it does nothing), has its own rack slot, and is swapped, holstered and dropped like the rest.
- **Charge:** 12 s of beam (MGC.cap), shown as a % in its slot. It stays with the gun, in her slot or on the one lying on the ground (D.ammo). Empty = the slot empties, as a dry rocket launcher's.
- **She does not start with it** (Dec 24, Colin: "she probably shouldn't start out with" it). Every mode opens with her normal weapons. To try it: GIVE HER THE SUPER CANNON (debug panel, COMBAT > WEAPONS) or SUPER CANNON in the test menu of a room; it is hers for that visit only (`MGC.own`, never saved; `mcnTry(on)`). While it is hers it refills itself in 12 s and fires again from 25 %. Chosen in the garage it goes to `sessionStorage jax.carry1`, used by the next page only. The saved `jax.mcnown` / `jax.carry = mega` of before were cleared once (`jax.mcnclr`). The street find (`MGC.every`) is for the city modes only.
- **Fire:** hold to charge (1.6 s; let go early = nothing spent), then the beam while held.
- **Beam:** SUPER BEAM: WHIP (default, below) / OLD (`jax.beam`; the straight torrent). No camera shake.

**THE WHIP (src/12qh_whip.js; Colin, Dec 24: "a delay on the end of the blast ... like a spray of water, where it kind of wormed and wiggled").**
- **One curve, once a frame:** `whStep` = 24 links, 2 m apart. Each link follows the aim later than the one before (far end `WHC.lag` .33 s) on a soft spring (`WHC.z` .5), so it swings past and comes back. `whGround` lays it over the terrain (car roofs are not ground), `whCurve` adds the wriggle (none at the muzzle, `WHC.wrig` m at the far end). The result is `MGC.W.q`, 47 points 1 m apart.
- **Ask `mcnAt / mcnDirAt / mcnNear`, never a dot product with her aim:** the hits, carving, blasts, car damage and the end all read that curve. `whHurt` also sweeps between two frames, so a whipping end does not skip anybody. Hit radius .8 m (OLD 1.5), an end blast every .75 s, 2 m (OLD .3 s, 2.6 m).
- **Look:** one geometry, 2 draws (ink edge, beam): a thin hot core, two strands that part and meet, a lick at things close by. No uniform arrays: the points are written into the geometry.
- **Online:** only the aim is sent (`mb: [yaw, pitch]` in the state message); `whPeer` builds the bend on the other phone.
- **Weight (src/12qi_beamfeel.js):** she leans in while it winds up (9 deg), the start throws her back (.4 m, one step) and rocks her upright, then she stands leaning against it (10 deg). `MGC.lean` turns the body (10_update), 09 `tpsPitch` turns her chest back up, so the gun stays on the line.
- **Heat:** the 12 s of charge are its heat. The last 2.6 s it stutters and climbs, then it cuts out with a hiss (TOO HOT) and works again from 25 % (3 s).
- **Sound:** made in code (`bfMake`, `bfSet`), no samples: hum (most of it 150 to 600 Hz, a phone plays nothing lower), a crackle that follows `W.bend` and `W.rate`, a burn at the end, a dull thud for start and shut-off. The clinks and the whine are only left in OLD. The nearest other player's beam sounds too. 06's audio guard drops a non-looping `start()` now and then: keep `stop()` in a try. To see a change without ears: render `bfMake` in an OfflineAudioContext and look at the bands (hum .10 rms, bent .15).
- **Knobs:** COMBAT > WEAPONS (whip delay, wriggle, strands, push-back, hum); `JAX.whip`. Test: `node tools/superbeam.mjs <out>` (hold, hits along the curve, cost).
- **Why it used to rise:** push-up aiming (`puRead`, 06) took "level" from where the thumb was when the shot began. A thumb that creeps up 40 px in a 10 s hold tilted it 8 deg: the far end went from 1.5 to 7.8 m. `puCreep` lets level move along with a slow thumb (this weapon only); a quick push still tilts. The OLD beam also climbs .5 m over a passing car.
- **Never checked:** a real phone, two phones online.

**The beam follows the ground** (Colin: "curve along the terrain a little bit"): one path function, `mcnAt(a, d, t)` = her straight aim + a soft height curve (`mcnBend`, `MBN`); drawing, length, carving, hits and blasts all ask it, so never sample `a + d * t` yourself. Flat ground, the sky, a wall or a roof edge = straight; straight as far as an enemy she points at. Perf SUPER CANNON: BEAM FOLLOWS THE GROUND (`jax.mcnbend`, .75; 0 = straight). On the cube track the page's own bend takes it over the edge. Test: `node tools/megabend.mjs street|cubetrack <out>`. The curve: ground sampled every 2 m from her feet (a jump over 1.5 m is not ground), less what her pitch already follows, blurred, slope capped at .34, eased in ~.1 s. Open: carving and houses along a bent stretch never tested, nor a wall / roof edge, nor a phone.

**The gun (12qa, build 2 of the remake).** `src/12qa_cannon.js`: a two-rail heavy rifle, ~1.25 m, modelled in code (`SCK` = the kit: `prof` a chamfered plate from a side profile, `lathe` turned parts, `tube` hoses; `scGeo` = the parts), ONE mesh, ~3.1k tris, one material, one 1K painted atlas (`textures/super_cannon.webp`, prompt in `tools/cannon_atlas_prompt.json`). Gun space: +z muzzle, +y up, +x her left, the trigger fist at the origin, her left palm at z .22. It is a LONG gun (`LONG.mega`, 06 `isLong`), so the hold, drop, rack and warm-up are the rifle's. Moving parts carry hinge / slide / spin per vertex (`aPiv aAx aSl aK`), driven by `uMv` (open, spin, plate, vent) and `uGl` (charge, heat, time, fire); `aGl` = energy (1 plasma, .5 slit, 2 arc, minus = heat) + its phase from the back (0) to the muzzle (1). `scTick` = its life (springs `scSpr`). `scSteam` = the heat ribbons (a 2nd draw, only while hot). Perf SUPER CANNON: THE GUN: NEW / OLD (`jax.mcnew`): OLD = the first body in the launcher's hold; the blast is the new one for both.
The blast (12q `mcnBeamBuild`): core + torn wisps + arcs + heat, 3-D noise, no term ties the angle to the length (nothing can wind). `mcnMolten` = beads and streaks where it cuts blocks, `mcnSplash` where it stops.

## 4. Next builds

1. Tuning + assist multipliers (build 1019).
2. Slingshot bomb mode (test toggle, perf **BOMB: SLINGSHOT / CLASSIC**).
3. The arc gun (build 1029): one-handed, 0.7 dmg, 5 shots / s, slow glowing rounds (42 m/s, ~46 m) that BEND toward the nearest target in a 0.55 rad cone at up to 6.5 rad/s. The bend is its aim help (assist multiplier 0). Rare tier on the beacons, in the drops, its own rack slot.

## 3g. THE ARSENAL (src/12qb_arsenal.js): the new guns, one family

Colin on the super cannon: "design ALL the weapons". Every gun is built in the page by the super cannon's kit (`SCK`, 12qa) from one atlas (`textures/super_cannon.webp`) and one shader program: `ARZ.D[name](q)` is a gun's recipe, `arzG(name)` its cached geometry. Gun space: +z muzzle, +y up, +x her left, metres. Switches: PLAYER & MOVES > GUNS NEW / OLD (`jax.guns`), PISTOL C / A / B (`jax.pispick`).

- In play so far: the PISTOL and the DUAL pair, from his drawing `images/reference/weapons/pistol_ref_C_slab`. The other recipes in the file are first designs (the line-up, `images/feedback/arsenal_lineup/`), not in play.
- Moves: channel 0 the shot (slide), 1 spin (B's drum), 2 folded (drawn = 1), 3 the vents when hot. The gun in each hand has its own values (`ARZ.R`, `ARZ.L`); all copies (bots, online, drops, title) share a still set through `arzRest`.
- LONG GUNS (sniper, auto rifle, machine gun): `arzLong` changes each `LONG[n]` record in place (his own kept in `L.old`), timings in `ARZ.L3`. `arzLeft` carries her left palm onto the fore-end (`ARZ.lh`) whatever the clip, and lets go for a reload. The reload (09h) drives the parts: the magazine leaves, slaps home, the bolt racks (`arzMagOut`, `arzRack`).
- ONE-HAND guns (pistol, uzi): one mesh per hand, its geometry follows the weapon; muzzle and flash in `ARZ.P1`. Shotgun = a long gun whose pump takes her left hand with it.
- LAUNCHERS (`arzTube`, one mesh in the launcher's group): a low rail past her cheek so her eyes show; `ARZ.dgl` lowers her left hand onto the foregrip; the rocket leaves with the shot and the next slides up (channel 3).
- FLAME, WATER, ARC, INK: arc and ink are one-hand guns (`ARZ.P1`), flame and water long guns with `cont` (the action runs while the jet runs). LIQUID = glow code 3 in the kit's shader: y is its level in gun space, `uMv.y` the slope of its surface (`arzSlosh`: level in the world, plus a slop).
- Menu icons: `ARZ.icon`, outlines traced from the models.
- The hold: `ARZ.at` / `ARZ.atL` put the grip inside each closed fist; `geometry.fgx` is the grip column alone, which the finger solver (09 `fgTris`) closes on.
- **Check pass** (after the fourteen): the water and the fire are SEEN to leave the nozzle (`nozzleAt`, 12r_flame): the shot itself still starts at `safeMuzzle` (her shoulder), only the picture starts
  at the gun and meets the shot's line at its end; a few sprites are laid on the nozzle every frame (the root), so there is no gap between two shots. Reach and hits unchanged, OLD guns get it too. The ink gun uses the one-hand
  hold (`ONEHAND`). The flamethrower's tanks sit outboard of her neck (`arzGeo`). A reload cut short by a swap no longer leaves a magazine hanging in the air (`rlaMagOff`, 09h: an old bug).
  Long guns are not carried on her back in this game: put away, only the thigh pistol shows.
- **Pistol back** (Colin: "I don't like this fat thing on the back"): the vented block and its pale panel are gone. The slide ends just behind the grip on a slant (raked grooves that still heat up, a small hammer). 2,449 tris (was 2,649); muzzle and grip unchanged; HUD outline retraced.

## 3h. EVERY WEAPON UNFOLDS (src/12qc_unfold.js)

Drawing a weapon folds it open out of a block, putting it away folds it shut. No delay is added: a swap already kept the trigger shut for .62 s (`P.swapT`); the old gun folds in the first half (`SWAP.half` .31 s), the new one opens in `UNC.t` .3 s of the second. Measured: at .6 s the pistol is .83 open, at .85 s it is whole; a shot snaps it open.

- **How**: when a gun's geometry is made, `UNF(g, name)` cuts it at planes, caps the cuts, and gives every part one slide and one hinge (slide first, then hinge) in three vertex attributes (`aF1` pivot + angle, `aF2` axis + window, `aF3` slide + window). One uniform `uFd` (0 = block, 1 = gun) moves all of it. Still one mesh and one draw.
- **A gun's spec**: `UNS[name] = { f: front hinge, t: telescope, b: back hinge, x: [[test(part box), op or fn], ...] }`; the first `x` row that fits a part wins.
- **Only materials with `U.uFd`** fold (program key `scGun3`). Copies drawn as instances (flight kit, hives, pads, powerups) keep `scGun2`: instancing + the three attributes would pass the phone's 16 attributes.
- **Switch**: perf PLAYER & MOVES, GUNS UNFOLD (`jax.unfold`, default ON). Debug `JAX.unfold = { UNC, UNS }`; `UNC.force = 0..1` holds a pose.
- **Rebuilt first** (the three weakest beside the super cannon; same numbers, new art; src/12qd_newguns.js): THE HORNET (uzi), THE MANTIS (auto rifle; the brass rounds march in the opening), THE KETTLE (flamethrower; pressure kettle, toothed jaws).
- **Showroom**: `?sb=showroom`, WEAPONS: 14 rows `gun-<name>`, UNFOLD / FOLD / FIRE (src/12qe_gunshow.js). `?sb=showroom&piece=gun-hammer` opens one.
- **Tools**: `node tools/guns/view.mjs shots.json out.jpg cols W H` = the models alone in ~2 s (shot: gun, label, yaw, pitch, span, u, mv, gl). `DAEMON=9699 SB=holster CHAR=cyanbase node tools/guns/play.mjs - outdir &` = the game kept open, steps posted as JSON (`curl --data-binary @steps.json localhost:9699`, `/reload`, `/quit`). Headless runs at ~4 frames a second: read results on the game's clock, not after a fixed wait.

## 3i. THE BRICK, a rocket hammer (src/12qf_hammer.js)

A brick in her fist that opens into a hammer with each swing (right stick swipe) and shuts after it. Off by default: perf PLAYER & MOVES, MELEE WEAPON (`jax.mwpcur`), or `?melee=hammer`.

| | Saber | THE BRICK |
|---|---|---|
| Damage (robot golem = 2 HP) | 2.2 | 3: one swing |
| Reach | the blade's | 2.7 m |
| Push | 1 | x 2.4, and up: robots are BATTED |
| JUMP during the swing | a jump | the head hits the floor and throws her up: 6.3 m measured (`HMR.up` 19.5, forward 7), second jump kept; robots within 3.2 m pop up for 1.5 |

- The swing uses the saber's full-body clips (09g `P.mel.kat`), so the aim magnet and every hit path are the same. `m.hj` marks a hammer jump: 10_update's strike hang leaves her rise alone.
- Paint + stickers: slot `hammer` in GUN SKINS (12zzr). Debug: `JAX.hammer = { HMR, MWPN, pick }`, `HMR.force` holds a fold.
- **Tried and dropped**: folding the pistol and uzi upward (the front floated off its hinge; they fold sideways).
- **Open**: rocket launcher and heat-seekers still fold into big blocks; the hammer borrows the saber's timing, so its weight comes from sound, push and lighting, not a slower clip; bots and other players do not show it; the hammer in versus was not tried; no real phone yet.
- **Next**: the list in 3j.

## 3j. HANDOVER: the guns still to make, and how to add one (nothing below is built)

The order, after `docs/HERO_KITS.md` (a hero's main weapon is an ordinary pickup, anybody can use it). One at a time, a design sheet first.

1. **TWO UZIS** (a wall of small bullets, no good far away; Colin named it himself): a second hand for THE HORNET. The dual pistols already show the way: `ARZ.L`, `pistolL`, weapon `dual`.
2. **Rivet gun**: fast, short, loud; rivets stay in what they hit, after eight the plate falls off.
3. **Lever rifle**: one heavy shot, then the lever; on the beat the next one hits harder.
4. **Drum launcher**: six round weights, an arc, one or two bounces, then the blast.
5. **Harpoon gun**: a spear on a cable that sticks and pulls. It does the job of the **grapple claw** from the first list: build one, not both.
6. **Throwing discs**: out, off a wall, back to the hand. The same for the **saw disc**.
7. **Crossbow**: draws itself with a winch; a long pull goes through three robots.
8. From the first list, not in the hero list: THE KICKER (`slug`: a slow fat slug, the kick throws HER back and lifts her in the air; own file `src/12qg_kicker.js`, which tools/guns/view.mjs already loads if it exists), the glue gun, the net launcher.
9. Grenades: sticky, bouncing, one that unfolds into a small wall.

Watch: Grim's super in HERO_KITS is also a hammer with an engine in its head. THE BRICK (3i) is close to it: decide whether his grows out of this model or looks clearly different. The supers belong to another worker.

- **Art**: a recipe `ARZ.D[name] = q => {...}` in the kit's gun space (+z muzzle, +y up, +x her left, the fist at the origin, the left palm at z .205 to .22), its `UNS[name]`, and its row in `GSH.rows` (12qe).
- **Shot**: wrap `lootShot(w, U, GN)` (05g), the way `sgShot` does.
- **Where a gun is registered**: `WEAPONS` + `isLong`, `EQSND` / `RLSND` (06_audio_input); `GUNS`, `GACC.g` (09_combat); `ARZ.L3`, `ARZ.lh`, `ARZ.icon` (12qb; `tools/guns/icon.py` traces the icon); the accuracy table's cap / length (09h); `LOOT.col` + its band (05g); `GB.gunName` (05k); the `#wswap` slot in index.html; the budget table (12t); `GNP.N` (12zzr) for paint.
- **Parts**: a new file goes in BOTH `src/PARTS.txt` and the `PARTS` line of index.html, after `12qd_newguns` and before `12qe_gunshow`. That line conflicts at nearly every merge: `python3 tools/assets/mergeparts.py`.
- **Not checked for the rebuilt guns**: reloading with the new magazines, bots and drops holding them, the title-screen copies, desktop and pad, a real phone.
