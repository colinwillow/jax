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

## The synths replaced (build 329): `xboom_*`, `launch_*`, `swing_*`, `throw_*`
Same builder (`tools/sfx_impacts.py ... xboom launch swing throw`), same levelling.
| files | replaces | layers |
|---|---|---|
| xboom_1..4 | `sfxBoom`: the noise and sine explosion under every grenade / RPG / barrel blast and the hive | crack + sub thump + rolling tail |
| launch_1..3 | `sfxLaunch`: the noise sweep on the RPG, homing volley and robot fist | a punch out of the tube + motor roar |
| swing_1..5 | `sfxVwoom`: the sawtooth sweep on a fast sword swing | heavy swish (pitched down) + air |
| throw_1..4 | `sfxThrow`: the grenade throw's noise sweep | a quick swish |

The synth fallbacks in `sfxPistol / sfxThud / sfxPickup / sfxTick / sfxClink / sfxWhoosh` are deleted. Until the files decode, those are silent.

New sources (all **CC0**, OpenGameArt):
- "Explosion": https://opengameart.org/content/explosion-0 (explosion.wav)
- "Chunky Explosion": https://opengameart.org/content/chunky-explosion (Chunky Explosion.mp3)
- "Various sound effects": https://opengameart.org/content/various-sound-effects-0 (dull_explosion.wav)
- "Rocket launch": https://opengameart.org/content/rocket-launch (l.mp3, cut 1.7–2.9 s and 2.6–3.8 s)
- "Missile sound": https://opengameart.org/content/missile-sound (missile.wav)
- "Swishes sound pack": https://opengameart.org/content/swishes-sound-pack (swish-1..9)
- "Air whoosh": https://opengameart.org/content/air-whoosh (whoosh2.wav)

## The last blips and loops (build 331): `beep_1`, `jingle_1`, `loop_jet`, `loop_hum`
| file | replaces | from |
|---|---|---|
| beep_1 | `flyBeep`: the square-wave blip (drone bomb arming, centipede steps / spawn / hits, hive beacon), played at the old pitch | beep1.wav, first 0.22 s |
| jingle_1 | `hiveJingle`: the synth arpeggio and chord when a hive crystal is taken | get_important_item.wav + a high ding.4 |
| loop_jet | the jetpack's filtered noise + saw | the steady 2.0–4.7 s of the rocket launch, tail crossfaded into head |
| loop_hum | the sword's two detuned saws | drone55.wav from 30 s, lowpassed, tail crossfaded into head |

New sources (all **CC0**, OpenGameArt):
- "Various sound effects": https://opengameart.org/content/various-sound-effects-0 (beep1.wav, get_important_item.wav)
- "Droning sound effects": https://opengameart.org/content/droning-sound-effects (drone55.wav)

Still synth: the wasp buzz (`buzzTick`, reworked in build 327), the OLD side of the perf panel's SWORD SOUND A/B (`sfxSaberHit`), and cube.html's own `tone()`.

## Bullet impacts by material (build 334): `bh_*`
One SURFACE TAG per surface (`09 cellSurf` / `bulletHit`) is read by both the bullets (`06 sfxBullet` + the chip particles) and the sword:
- rock (painted PJ stone styles, kit stone / moss / tile, the cube's body, the voxel crust)
- metal (PJ vent / tech / hazard, glow crates, orange kit, barrels, crane, pads, hive, robots)
- wood (loot crates / props)
- glass (PJ glass, the voxel core)
- ground (the floor)

| files | sound |
|---|---|
| bh_stone_1..5 | a sharp chip + crack + debris patter |
| bh_metal_1..5 | a plate ping / tink |
| bh_rico_1..3 | a ricochet: a tink + a high ring sliding off (the clash rings pitched up), about 1 metal hit in 5 |
| bh_wood_1..4 | a thock + splinter |
| bh_dirt_1..3 | a dull thud + grit |

Distance falloff is squared and silent past 45 m. At most 4 impacts sound at once, and one per material per 45 ms, so auto fire never stacks into a wall of chips.
Sources: the same CC0 packs listed above (75 breaking / falling / hit, 100 CC0 SFX, sword clashes, metal impact sounds, various sound effects).

## Satisfying pickups (the "video poker" pass): `eq_*`, `am_*`, `vt_*`, `crate_open_*`
| files | when | layers |
|---|---|---|
| eq_pistol_1..3 | equip / pick up the pistol or the duals (the duals play a little higher) | slide rack + click home + a bright glint |
| eq_rifle_1..3 | the rifle / auto rifle | mag seated + charging handle + glint |
| eq_heavy_1..3 | the RPG / heat-seeker: "a giant propane tank" | heavy hollow clunk (pitched down) + gas hiss + latch |
| am_1..3 | ammo | clip-in click + a cartridge / chip tick + short shimmer |
| vt_1..3 | volts, power motes | one tonal coin + a casino chip click + a tiny bell ding; the code climbs a major-pentatonic LADDER while they keep coming (resets 1.5 s after the last) |
| crate_open_1..2 | a loot crate breaks open | latch + hiss + gem sparkle + soft bell |
These play with a slight random stereo pan. The swap ping is replaced by the gun's own equip sound. A pickup that also swaps in racks only once.

New sources (all **CC0**, OpenGameArt):
- "Handgun reload sound effect": https://opengameart.org/content/handgun-reload-sound-effect (reload.wav)
- "Gun reload sounds": https://opengameart.org/content/gun-reload-sounds (gunreload1, assaultriflereload1, shotguncock)
- "Gun reload sound effects": https://opengameart.org/content/gun-reload-sound-effects (clipload1/2, singlebullet1)
- "Gun reload lock or click sound": https://opengameart.org/content/gun-reload-lock-or-click-sound
- "Plingy coin": https://opengameart.org/content/plingy-coin (coin.wav)
- "Gem collect SFX": https://opengameart.org/content/gem-collect-sfx (gem-gather-orig.wav)
- "Bell dings / chimes": https://opengameart.org/content/bell-dingschimes (bell_ding1..3)
- Kenney "Casino audio" (chips): https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips
- "80 CC0 RPG SFX": https://opengameart.org/content/80-cc0-rpg-sfx (lock_01/02, chain_01)
- plus "100 CC0 SFX" (metal_08/09, pot_02, tools_03, noise_01/02), listed above

## Reloads (ready to hook up): `rl_*`
The guns have **no magazines and no reload** today: each has one ammo count, refilled by pickups. So nothing calls `sfxReload(gun)` yet. It returns the sound's length, so a reload (auto or a button, Colin's call) can time itself to it. The perf panel's RELOAD SOUND button plays the held gun's reload for auditioning.
| files | gun | source |
|---|---|---|
| rl_pistol_1..2 | pistol / duals | reload.wav (handgun reload); gun_reload.1 (StarNinjas "2 gun reloads") + a glint |
| rl_rifle_1..2 | rifle | assaultriflereload1; gun_reload.2 |
| rl_auto_1..2 | auto rifle | gunreload1; assaultriflereload1 a little faster |
| rl_heavy_1..2 | RPG / heat-seeker | designed: latch pops, a heavy tank clunk on a chain rattle, a gas hiss, the breech latches shut + a low thunk |
| rl_mg_1..2 | heavy MG (its 2.2 s active reload) | built: rl_auto_1 / _2 (cut at 1.38 / 1.30 s) + 0.1 s + the tail of rl_heavy_1 / _2 (the breech latching shut + the low thunk), ~2.2 s |
Sources: "2 gun reloads" by StarNinjas, https://opengameart.org/content/2-gun-reloads (CC0), plus the reload, lock and metal packs listed above.

## The slide: plasma grind (build 388): `loop_slide`, `slide_start_*`, `slide_end_*`
| file | what | layers |
|---|---|---|
| loop_slide | the grind while she slides (seamless 2.4 s loop; pitch + brightness rise with her speed, random spark spits on top) | an electric blade hum (an original saber-style drone, lowpassed) + a spark crackle loop + a hiss / sizzle + a block scraping cinder block (two scrapes end to end) |
| slide_start_1..2 | the ignite + bite into the ground | an electric ground hit + a spark spit + a sub thump + the first scrape |
| slide_end_1..2 | the tail (after an 80 ms fade of the loop) | the blade powering down + the last scrape + a sizzle |
A block the slide breaks, or an enemy it hits, layers the sword's MATERIAL impact on top (stone / metal / wood / robot). The perf panel's SLIDE SOUND NEW / OLD switch brings back the whoosh + metal crackle.
Sources (all **CC0**, OpenGameArt):
- "Light sabre sounds": https://opengameart.org/content/light-sabre-sounds (light_sabre1.mp3 at 59.1 s; an original drone, not taken from any film)
- "Electricity game sound pack": https://opengameart.org/content/electricity-game-sound-pack (snaploop, turbo, groundhit, powerdown)
- "Electricity sound effects" (a small Tesla generator): https://opengameart.org/content/electricity-sound-effects-0 (spark, continuousspark)
- "Scrapes" (an object dragged across cinder block): https://opengameart.org/content/scrapes (scrape-1/2)
- plus explosion_dull / crush from the packs above

## Volts: the casino payout (build 389): `cv_*`, `cv_big_*`, `cv_tally_*`
| files | when | layers |
|---|---|---|
| cv_1..4 | every volt / power mote, still climbing the pentatonic LADDER | a crisp coin clink + a bright bell CHING. It's the same bell in every variant, so the ladder stays in tune |
| cv_big_1..2 | every 5th in a chain, and a big power mote | the PAYOUT: a coin cascade spills, a drawer clunks, the bell rings twice (the jackpot ring) |
| cv_tally_1..2 | when a chain of 6+ ends | a KA-CHING: a register-style clunk + its bell over a jingle of coins |
A register's "cha-ching" is a drawer clunk plus a struck bell, and it's built that way here from real recordings, no synth. VOLT SOUND NEW / OLD on the perf panel brings back the 376 coin ping.
Sources (all **CC0**, OpenGameArt):
- "12 coin sound effects" by StarNinjas: https://opengameart.org/content/12-coin-sound-effects (coin.2/6/8/10)
- "Coin splash": https://opengameart.org/content/coin-splash
- "Purchasing sound effect" (jingling coins): https://opengameart.org/content/purchasing-sound-effect
- "Mechanical sounds": https://opengameart.org/content/mechanical-sounds (clank1, lightclunk1/2, mechanical2)
- "Bell dings / chimes": https://opengameart.org/content/bell-dingschimes (bell_ding1..4)
- "80 CC0 RPG SFX" (item_coins_04)

## Hit feedback (build 446): `hm_*`, replacing the synth in 12b_hitfx `hitSound`
| files | when | layers |
|---|---|---|
| hm_tick_1..4 | every hit you land (the hit marker) | a crisp click + a small metal tink + a touch of low weight |
| hm_body_1..3 | ...on a player / bot | a meaty thud + a slap |
| (bh_metal) | ...on a robot / enemy | the shared bullet-impact metal ping |
| hm_kill_1..2 | a kill confirm | a blade SHING + a bell glint over a low thump |
One per 45 ms (voice cap), slight pan + pitch jitter.
Sources (all **CC0**, OpenGameArt): "87 clickety clips" https://opengameart.org/content/87-clickety-clips (click1/2/4/17), plus the sword clashes, bell dings, metal / hit / thud / dull-explosion packs listed above.

## Her hurt set (build 449): `hurt_*`, `loop_heart`, `ready_go_1`. Functions in 06 for the damage / K.O. / respawn flow
| call | plays |
|---|---|
| `sfxHurt(amount)` | `hurt_light_1..3` under 3 damage, `hurt_heavy_1..3` (a sharper pained grunt + a soft thud) at 3+, one per 0.35 s |
| `sfxLowHp(on, k)` | `loop_heart`, a seamless heartbeat loop. It fades in / out; k 0..1 makes it faster + louder |
| `sfxDown()` | `hurt_down_1`: her long groan + a body-fall thud (stops the heartbeat) |
| `sfxReadyGo()` | `ready_go_1`: an electric charge rises, then the hit (a low boom + a blade shing + a bell) lands ~1.0 s in. No voice. Returns its length |
The voice is ONE performer throughout: "Female hurt grunts / groans" by AuraVoice, https://opengameart.org/content/female-hurt-grunts-groans (CC0), cut into its 7 takes (the 3 shortest light, 3 longer heavy, the longest the K.O.).
The heartbeat is "Heartbeat sounds" (slow, looping), https://opengameart.org/content/heartbeat-sounds (CC0), levelled. The sting is built from the electricity pack's charge + whoosh / dull explosion / sword clash / bell listed above.
A HURT SOUNDS (test) button on the perf panel steps through them all.

## Build-in (build 524): `build_in_1..4`
The background "tink-ting" was `sfxTick` (a stone chip pitched UP into a metallic tink) on 12% of the rebuild rain's brick landings and 30% of the voxel regrow's, unthrottled. Now `sfxBuildIn(x, y, z)` plays a soft, low, muffled stone thock (thud / rock hits heavily lowpassed + pitched down), one at a time across the world (0.3 s+ apart, a little irregular). It's quieter with distance (squared) and silent past 40 m. Perf panel > AUDIO > BUILD-IN SOUND: SOFT / OFF.
Sources: thud3 (metal impact sounds), small_rock_impact (various sound effects), bfh1 hit_06/07/08 + rock_falling_04 (75 CC0 breaking / falling / hit). All CC0, listed above.

## Foot jets (build 531): `loop_footjet`, `fj_pfft_1..2`
`sfxFootJet(k, up)` is called every frame from the boot jets (04 bootFx: hovering on held jump, the air hang while shooting / striking, the catch after a jump):
- ONE looped voice: a soft plasma hiss / compressor breath (the electricity pack's steady turbo hiss, band-limited) over a faint electric tone (shieldloop, lowpassed) and a whisper of crackle (snaploop)
- the 'wawawa' is a slow ~5-6 Hz LFO on its bandpass filter and on a second gain stage, moving the recorded sound only, not a synth tone
- fades in over ~0.1 s and out over ~0.2 s; it re-arms its own fade-out every frame, so it can never hang on
- pitch / brightness rise a little with thrust and upward speed
- about 40% of the jetpack's loudness
- a tiny 'pfft' (a spark + a quick air puff) as it lights
Perf panel > AUDIO > FOOT JET SOUND: ON / OFF. Sources: "Electricity game sound pack" (turbo, shieldloop, snaploop), "Electricity sound effects" (spark, continuousspark), "Air whoosh" (whoosh2), all CC0, listed above.

## Her melee voice (build 564): `mv_kiai_1..3`, `mv_light_1..3`
`sfxMeleeVoice(kind)` plays on:
- each SMASH launch (kick / punch): a kiai
- the smash FINISHER: always, a sharper, louder kiai
- sword / regular melee swings: a kiai or a light effort
- the air slam, the slide tackle start and the lip pop: a light effort / breath

Rules:
- NEVER the hurt grunts
- ~65% of moves (the finisher always)
- one per 0.25 s, so chains don't stack
- pitch +-5%, no immediate repeat
- mixed below the impacts

Perf panel > AUDIO > MELEE VOICE: ON / OFF.
Source: Cici Fyre's "RPG Voice Starter Pack" (three female voices), https://opengameart.org/content/female-rpg-voice-starter-pack (**CC0**). TYPE 2 (the medium-tone voice) is the closest register to the AuraVoice hurt grunts (~380 Hz):
- its attack1-3 shouts (pitched 0.94) are the kiai
- its jump1-3 efforts (pitched 0.97) are the light ones
Trimmed, highpassed, levelled.

## Per-hero voices (build 648): `pv_*`, `yv_*`, `xv_*` + ROBOTHEAD's live chirps
Every voice line goes through `voicePlay(slot)` (06): hurt light / heavy, K.O., melee kiai / finisher / light effort, and a light effort on ~30% of jumps. It plays the CURRENT HERO's profile.

The profile comes from, in order:
1. the perf panel VOICE override
2. the hero def's `voice` field
3. `VOICE_OF[charId]`
4. 'cyanide'

| profile | heroes | source |
|---|---|---|
| cyanide | CYANIDE (+ SUIT, 03) | hurt / K.O.: AuraVoice's female hurt grunts; kiai / efforts: Cici Fyre's RPG Voice Starter Pack, TYPE 2 (mv_*) |
| peaches | PEACHES | the same RPG pack, TYPE 1 (the cutesy voice): attack1-3 = kiai, jump1-3 = efforts, damaged1-3 = hurts (heavy: pitched down + a thud), K.O. = damaged2 lowered + a body fall (pv_*) |
| yellow | YELLOW (and GILLIE, hidden) | the same pack, TYPE 3 (the mature / tomboyish voice), the same layout (yv_*) |
| male | JAX (hidden), any future man | "Voice clip pack: male adventurer (RPG)", https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg (**CC0**): attack0-4 = kiai, attackbig0-2 = finisher shouts, jump0-1 + attack5 = efforts, hurt3/6/8/9 = light, hurt0/1/2 = heavy, death1 = K.O. (xv_*) |
| robot | ROBOTHEAD | no human voice: robotVoice builds pentatonic chirps live. Kiai = a quick 3-note arpeggio up; finisher = 4 up + a slide; effort / jump = a rising bloop; light hurt = 'bip-boop' down; heavy hurt = a tumble down into a short buzz; K.O. = a power-down sweep + three Morse dits |

Each heroine is a different performer. The RPG Voice Starter Pack is https://opengameart.org/content/female-rpg-voice-starter-pack (**CC0**).
Perf panel > AUDIO > VOICE: AUTO / CYANIDE / PEACHES / YELLOW / MALE / ROBOT / OFF. Each tap plays a sample kiai.

## Build 687 — pistol type sounds (sfxGun) — REPLACED in build 730 (see below)
(687: no new files. PLASMA / LASER / RAIL / RAY are synthesized at runtime in WebAudio (src/06_audio_input.js, sfxGun): oscillators + filtered noise, no samples.
The RAIL fire also layers two existing CC0 sets already listed above: `xboom` (pitched down ~0.72x) and `ping` (metal_ping_01).
CLASSIC = the existing `shot` set (pistol_shot_1..4) and the `bh_*` bullet impacts.)

## Build 730 — pistol type sounds, RECORDED (gn_*)
| set | used for | layers |
|---|---|---|
| gn_plasma_1..3 | PLASMA fire | the 9 mm shot lowpassed + pitched down (thump) + Kenney laserLarge pitched down (body) + a recorded spark (zap) + spark crackle (sizzle) |
| gn_plasma_hit_1..3 | PLASMA hit | Kenney slime (splash) + spark burst + crackle tail + a dull metal knock |
| gn_laser_1..3 | LASER fire | Kenney laserLarge sped up + the 9 mm's top end (crack) + Kenney laserSmall |
| gn_laser_hit_1..3 | LASER hit | spark crackle + electric ground hit + a tiny metal tick |
| gn_rail_charge_1 | RAIL charge | the last 1.15 s of a recorded electric charge-up + charge-start crackle (rate-fitted so the peak lands on the shot) |
| gn_rail_1..3 | RAIL fire | the 9 mm pitched down + Kenney explosionCrunch + Kenney low-frequency explosion + our sw_metal ring + laserLarge pitched way down (air tear) |
| gn_rail_hit_1..3 | RAIL hit | explosionCrunch + Kenney impactMetal + our bh_metal ring |
| gn_ray_1..3 | RAY fire | two real theremin takes (Zane Little), offset + detuned (warble) + bandpassed electric crackle + Kenney forceField hum |
| gn_ray_hit_1..3 | RAY hit | spark crackle + forceField sped up + a theremin chirp pitched down + a spark |
Sources + licences: audio/CREDITS.txt (build 730 block). All CC0, except the CC-BY 3.0 9 mm already credited.

- audio/music/chopped_classical_funk.mp3 -- "Chopped Classical Funk", Colin's own song (Dec 3 2026), the game's music.

## Build 731 — foot jets, take 2 (loop_footjet)
| loop_footjet | the boots' thruster while they fire (seamless 3 s loop; a lowpass opens + pitch rises with thrust, quieter in the hover hang, gentle shimmer) | Kenney Sci-Fi Sounds thrusterFire_001 (lowpassed roar bed) + spaceEngine_000 (low warmth) + rocket_l.mp3's steady burn, top end only (airy hiss; already credited above) + engineCircular_000 bandpassed (faint shimmer) |
Kenney Sci-Fi Sounds: CC0, https://opengameart.org/content/sci-fi-sounds (see audio/CREDITS.txt).

## Build 760 — machine-gun candidates (sfxMG, AUDIO > MG SOUND preview)
Each kind = mg_<k>_start (spin-up / first kick), mg_<k>_loop (seamless; the game loops [0.1 s, 0.1 s + len]), mg_<k>_tail (the last round's real echo + wind-down).
Shots are sliced from real full-auto bursts (The Free Firearm Sound Library, CC0) by onset detection, then re-sequenced at the kind's rate with per-shot pitch / gain / timing jitter. Built by tools/sfx_mg.py.
| kind | name | source shots | rate | extras |
|---|---|---|---|---|
| a | MINIGUN | PPSh, pitched 0.72x, lowpass 2.8 kHz, fast decay | 50 shots/s | sub thump; motor spin-up / wind-down (Kenney engineCircular) |
| b | LMG | AK-47, 0.8x, lowpass 4.2 kHz | 10/s | a fat sub thump per shot |
| c | PLASMA CHAINGUN | Carl Gustav M45, 0.85x, lowpass 2.6 kHz | ~12/s | a soft pitched-down laser body + a spark per shot |
| d | CHAIN-GUN | AK-47, 0.86x | ~13/s | a mechanism clack per shot; heavy motor spin-up / wind-down (Kenney spaceEngineSmall) |
| e | DEEP BRRRT | PPSh, 0.6x, lowpass 1.3 kHz | 60/s | a long echoing tail |
| f | HEAVY ROTARY | AK-47, 0.7x, lowpass 2.4 kHz | 30/s | sub thump; light whir spin-up / wind-down |

## Build 801 — robot sound sets (robotSfx, AUDIO > ROBOT SOUND + ROBOT PREVIEW)
Events per set: idle (quiet chatter, random every 4-11 s), alert (spotted her), windup (punch / jump / laser / fist / plasma bolt starts), hurt, death, step (servo, on the giant robot's stomps).
Used by: the giant ROBOT (04 robot loop: alert / chatter / windup / step / hurt / death), the MECHS (alert on chase, chatter, bolt windup, hurt, death; their 'oops' beep), ROBOTHEAD's voice (kiai -> alert, finisher -> windup, light -> idle, hurt -> hurt, K.O. -> death).
| set | units | character |
|---|---|---|
| CHIRPY (default) | m1chiboi bleeps + rubberduck synth beeps, sequenced in pentatonic phrases; Kenney highUp / phaserUp / zap accents; servo-zip steps; power-down death | crisp melodic "beep beep boo-boo" |
| GLITCH | Kenney computer-noise data warbles stuttered (2-5 repeats), bleeps stuttered, zaps; all bitcrushed (6-bit) | a corrupted, twitchy machine |
| DEEP SERVO | the bleeps an octave down + warm; blacklodge a_robo voices pitched down; slow servo whine + clunk steps | a big heavy machine |
| DROID | eugeneloza's droid speech phrases trimmed + pitched up; bleep accents | voice-like droid chatter |
| CUTE BLOOP | Kenney digital pep sounds, two / three-tone calls, phasers | round, friendly, toy-like |
| MIXED | no own files: CHIRPY + DROID idle, CHIRPY alert, GLITCH + CHIRPY windup / hurt, DEEP death + steps | variety |
| OLD | ROBOTHEAD's square-wave synth chirps; robot enemies silent | before build 801 |
Files load lazily (the chosen set ~4 s after boot; another set when picked). 102 files, ~740 KB total, 64 kbps mono mp3.

## Build 807 — surface footsteps (05_props surfAt / sfxStep; AUDIO > SURFACE STEPS, STEP VOLUME, SURFACE readout)
| surface | steps | landing |
|---|---|---|
| asphalt | st_asphalt_1..4: Fantozzi stone steps, darker + a gravel grit tick | ld_asphalt |
| concrete | step_stone (Kenney concrete, build 114) | ld_concrete |
| metal | step_metal (boots on aluminium, build 114) | ld_metal |
| wood | step_wood (Kenney wood, build 114) | ld_wood |
| grass | step_grass (build 114) | ld_grass |
| dirt | st_dirt_1..4: Fantozzi sand steps + a mud squelch | ld_dirt |
| glass | st_glass_1..4: the concrete step brightened + a tiny glass tick | ld_glass |
| water | st_water_1..4: a muffled step + a short splash | ld_water |
Landings = the k_ground thump lowpassed + that surface's step pitched down (one heavy plant), layered on the existing landing thud.

## Build 811 — slides by surface (06 SLS / slsTick; AUDIO > SLIDE SURFACE)
A surface bed LAYERED UNDER the plasma grind (the grind is unchanged): sl_asphalt (cinder-block scrapes, darker, + sand grit), sl_concrete (the scrapes), sl_metal
(metal filing: screech / ring), sl_wood (scrapes pitched down + muffled: a rub), sl_grass (cloth + leaves: a swish), sl_dirt (sand), sl_glass (filing up + thin: a squeak),
sl_water (splash grains: spray). Each a seamless 2 s granular loop (0.25-0.35 s Hann grains from the loud parts, circular overlap-add, +0.1 s wrap padding).
Surface re-read every 0.2 s (puddles included), 0.15 s crossfade on a change; level / brightness / pitch follow her speed.

## Build 812 — enemy steps by surface (05 enemyStep / enemyStride; AUDIO > ENEMY STEPS + volume)
No new files: enemies use her surface sets (+ the k_ground thump under the big ones), pitched down by body size (golem 1.0, mech 1.35, spider 0.6, robot 2.6).

## Build 828 — GUN SOUNDS: SYNTH (06 GSYN / gsynFire; AUDIO > GUN SOUNDS + SYNTH PREVIEW)
All synthesised offline (tools/sfx_synthguns.py), levelled to the classic set each replaces (+ a GSYN.g trim): gs_pistol (saw/square 'pew' + sub + echo; dual = it lighter + higher),
gs_uzi (tiny bright square blips), gs_auto (FM 'tchew' + sub), gs_rifle (the big release: FM zap + sub THOOM + noise blast + echo), gs_shotgun (5 detuned zaps + a noise blast + sub),
gs_rocket (ignition thump + rising saw + whoosh), gs_seek (whoosh + 3 rising lock beeps), gs_boom (sweeping noise blast + sub + bitcrushed crackle + echo), gs_throw (rising chirp + whoosh),
mg_s_start / _loop / _tail (a 25 shots/s synth brrrt: seamless loop, rising-whine start, falling-whine tail).

## Build 834 — THE RATTLE (measured): robot plating bouncing = unthrottled stone knocks (~30 in 4 s at level start, after a flyer bomb hits the robot) + k_powerup (18 clicks at 72 ms) on every power-up.
pu_chime_1..3 (a rising 3-4 note FM-bell arpeggio + shimmer, ~0.7 s) replaces 'powerup'; deb_tok_1..3 (a soft low sine drop + felt click) is the plating landing, max one per 0.18 s, silent past 35 m. AUDIO > RATTLE SOUNDS: NEW / OLD.

## Build 865 — AUDIO GUARD (06 AG): value guard on every AudioParam write, a 28-voice one-shot cap + 3-per-100-ms same-buffer throttle, master -> limiter -> analyser with a NaN watchdog that rebuilds the chain (and drops cached loops), resume whenever not running. AUDIO > AUDIO DEBUG readout + AUDIO STRESS (10 s audio-only barrage).

## Build 873 — VOICE SETS per hero (06 VOICES / heroVoice; AUDIO > VOICE SET)
- def.voice on the roster entry picks the set (fallback VOICE_OF): CYANIDE family = 'cyanide', YELLOW / PEACHES = their own female sets, NEW HERO = 'brute', ROBOTHEAD + ROACH (a faceless insectoid mech) = 'robot'.
- New BRUTE set bv_*: kiai 8, big 6, light 4, jump 4, djump 3, land 4, hurtl 6, hurth 3, down 2, pickup 2, taunt 3. tools/sfx_voice_brute.py (needs pyworld; `PYLIB=<dir> python3 -I tools/sfx_voice_brute.py <dir with "RPG Male Adventurer"> audio`).
  Measured: median f0 180-400 Hz in -> 90-165 Hz out; spectral centroid down 10-25% (formants, not just pitch).
- New slots: jump / djump (fall back to light, as before), land (hard landings, k >= .3, 60%), pickup (any 'powerup' sound, 50%), taunt (victory jig start). land / pickup / taunt are optional: silent for sets without them (the female sets are unchanged); ROBOT maps them to its recorded events (step / idle / alert).
- Perf AUDIO > VOICE SET: AUTO (per hero) / CYANIDE / BRUTE / ROBOT / PEACHES / YELLOW / MALE / OFF (jax.voice); a tap previews (BRUTE: the big grunt).

## Build 914 — CUTE voice set for PINK (06 VOICES.cute; AUDIO > VOICE SET + VOICE TEST)
- PINK's def.voice = 'cute' (it was 'cyanide'). The qv_* set covers every slot: kiai 6, big 4, light 4, jump 6, djump 3, land 3, hurtl 6 ("eep"), hurth 4, down 2, pickup 4 (bright "yay" + a short giggle), taunt 4 (3 built giggles + a yay). (Prefix qv_: cv_ is the volts casino set.)
- Method: there are no fitting recordings, so it's re-voiced and not synthesised. tools/sfx_voice_cute.py takes the CC0 RPG Voice Starter Pack (mostly Type 2, which only CYANIDE's kiai uses; a few Type 1 takes lifted further so it never equals PEACHES) through the WORLD vocoder: pitch to ~470-650 Hz (from 256-460), formants up only ~7-9%, eased aperiodicity, a small end-lift on efforts. The giggles are tiled vowel pulses from the "healed" takes.
- Perf AUDIO > VOICE SET now has CUTE (AUTO / CYANIDE / CUTE / BRUTE / ROBOT / ...). New AUDIO > VOICE TEST: each tap plays the next slot of the current set.

## VOICE OVER — ElevenLabs (06 VO; AUDIO > VO: ELEVENLABS / OLD + VO AUDITION)
- 252 lines in audio/vo/: 32 announcer (ann_<event>_<n>) + 10 heroes × 22 (vo_<cy|ye|pe|pk|gr|mo|re|r0|rh|ro>_<kill|death|spawn|taunt|hurt|revive|pickup|effort>_<n>). Script: docs/VOICE_LINES.md; generator: tools/vo_eleven.py (cache dir arg; raw takes cached, ≤2 takes per line); voices: tools/vo_voices.json.
- Wiring: voicePlay tries VO first (hero key = def.vo or VO_HERO[charId]), falling back to the recorded sets; kill callouts (12b) try annPlay first, falling back to the Piper ann_*. New announcer hooks: READY/GO (sfxReadyGo), ROBUGS start / wave / boss / cleared / over (05p), crate rarity reveal (08c), LEVEL UP (08d). New hero hooks: spawn (selGo + respawn, 04), revive (11). Lazy load: the announcer + the current hero only.
- QA: every spoken line transcribed back (ElevenLabs scribe) against its script; "Common." read as "Come on" and became "Common item.". Lines capped at max(1.6 s, 2.1× target): sped up ≤1.3× first, then trimmed.

## Build 1059 — FULL-CHARGE CLINK (06 FCLINK / sfxFullCharge; AUDIO > FULL-CHARGE CLINK)
- One 'ting' meaning "full, let go": the rising rocket / uppercut (05g rktTick, at k = 1, with its shock ring + haptic) and the slingshot bomb (gsKnob's 8th notch, + a stick flash + haptic). After full, the rocket's charge whine settles to a steady, quieter hold. Not on the grenade cook (its full = the fuse ends). No jet charge exists to tag.
- audio/fc_clink.mp3: tools/sfx_clink.py, .32 s, decoded ahead so the first full charge already clinks. OFF = the old UI blip.

## .jxa — pre-decoded sounds (build 1475)
Every `audio/**/*.mp3` except `audio/music/` has a `.jxa` twin made by `python3 tools/jxa_pack.py` (re-run after adding or changing an mp3; `--all` redoes every file).
A .jxa is the sound already decoded: mono, 22.05 kHz (weapons 32 kHz), silence trimmed, 4-bit IMA ADPCM (SFX) or 8-bit mu-law (voice, tonal UI).
The game (06 `jxaBuf`) builds an AudioBuffer at that rate on the sound's first play and keeps it (no decodeAudioData: Safari decodes every mp3 to 48 kHz float32).
AUDIO MODE CLASSIC fetches .jxa (falls back to the .mp3 when one is missing); LEAN keeps the mp3 path.

## Track chips: `chip_hit_1..3`, `chip_note_1`, `chip_jack_1`, `chip_super_1`, `chip_spill_1`
Built by `tools/sfx_chips.py`: metal from ElevenLabs sound effects (not CC0: made on Colin's account) mixed with a synth bell, thumps and a slot bell.
Prompts: hit2 "Single thick metal coin landing hard on a wooden and steel counter, chunky low thunk with crisp clink"; hit3 "Single chunky poker chip and metal washer snap together, heavy click clack"; jack "Slot machine jackpot hit, big mechanical bell strike and a heavy burst of metal coins pouring into a steel tray"; coins "A handful of heavy metal tokens spilling and bouncing on asphalt"; super "Massive drag car nitrous ignition, deep explosive punch then a roaring afterburner jet blast"; super2 "Huge rocket booster ignites with a heavy bass thump and a thick fiery roar".

## Balloons: `bal_pop_1..2`, `bal_squeak_1`, `bal_crate_1`, `bal_snap_1`
Same script and origin. The pop is made of noise, a thump and flapping scraps (the generated pops came out far too quiet; one lies under it). Prompts: squeak "Thick rubber balloon squeaking and creaking as it is rubbed, two short comical squeaks"; crate "Small metal cage crate dropped on asphalt, one heavy rattling clank with a bounce"; twang "A taut rope snaps, short twang then air hissing out of a balloon as it floats away"; pop2 "Loud latex balloon explosion pop with flapping rubber shreds".
