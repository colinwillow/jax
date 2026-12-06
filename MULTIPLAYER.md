# MULTIPLAYER -- quick matches with friends and bots (plan, Dec 1 2026)

His words (condensed): *"The most attainable thing is a little multiplayer: 4-person free-for-all, 1v1 / 2v2 / 3v3 with friends, or a ZOMBIE
mode where waves get harder, with power-ups, outposts to take over and boxes to open. When nobody's playing, AI BOTS -- it's always going on,
like Rocket League / ROBITS. No typing a room code: QUICK MATCH puts you in a game, shows the leaderboard and how many bots. You can also invite
friends to a match or join a specific one. A really strong AI, EASY / MEDIUM / HARD / REALLY HARD, that feels like a person playing."*
The big co-op adventure (2-4 players) stays the long goal; this is the contained thing first.

## What is already live (builds 349-351, `src/11_net.js`)
- **Rooms** on his ROBITS relay (`wss://robits-server.onrender.com`) under `CY-` codes; HOST ROOM / JOIN / `?room=CODE` on the perf panel.
- **Bodies:** each phone streams its finished pose (every bone, int16) + its gear as drawn + its rockets / grenades, 15 Hz; the others draw a
  puppet ~130 ms behind with a name tag. Shots, blasts (they carve blocks on both phones) and grid-warp kicks are replayed.
- **Versus:** the shooter decides hits on the puppet it sees; the victim's phone applies them through the normal hurt path; KO, 3 s down,
  respawn at a far spawn point; KOs / downs in the chip.
- **Co-op (host-authoritative):** the host runs every enemy, hive and crate; 10 Hz enemy snapshots + death / hub / crate events + a sync on
  join; the guest draws copies and sends its hits as intents; host gone = freeze + WAITING FOR HOST.
- The room mode (CO-OP / VERSUS / FREE) is room-wide and the host's word wins.
So the netcode the match modes need is there. What is missing is the MATCH layer on top: modes, teams, slots, bots, rounds, quick match.

## Modes
| mode | players | teams | win | notes |
|---|---|---|---|---|
| FFA4 | 4 | none | first to 15 KOs or most at 5:00 | |
| 1v1 | 2 | 2 x 1 | first to 7 KOs | |
| 2v2 | 4 | 2 x 2 | team first to 15 | friendly fire off |
| 3v3 | 6 | 2 x 3 | team first to 20 | friendly fire off |
| ZOMBIES | 1-4 | all vs waves | survive waves | host-run waves from the existing enemies + hives; power-ups, outposts to hold, boxes to open; waves harder each round |
Every slot not filled by a human is a BOT. A joining human REPLACES a bot (the bot's score carries to the slot). Rounds: a timer + a score
limit, then a 10 s scoreboard, then a reset (positions, HP, ammo; same room, same slots).

## The flow (no lobby: you drop straight in)
1. Title / perf panel: **QUICK MATCH** -> pick FFA4 / 1v1 / 2v2 / 3v3 / ZOMBIES.
2. The phone finds an OPEN match of that mode with a free (bot-held) slot and joins it -- or, if none, makes one and is its host, with bots
   in every other slot. You are playing within seconds either way.
3. **PRIVATE:** make a match with a code / an invite link (`?match=CODE`); friends join that exact match (they take bot slots).
4. In play: a small scoreboard (hold a button): name, KOs, downs, team score, a BOT tag, "3 bots". Nothing else floats on screen.

## The netcode shape
- **The match HOST** (the room's creator; it already is the authority for co-op) owns: the match state (mode, slots, teams, scores, the round
  clock), every BOT, and (ZOMBIES) the waves. It broadcasts the match state ~2 Hz and on every change (`match` event); a joiner gets it at once.
- **A bot is a body like any player:** the host runs one extra player body per bot and streams each exactly like its own pose (a puppet on
  every other phone). Hits on a bot are decided by the shooter as now, sent to the host, applied to that bot's body.
- **The bot brain (the other worker, "bot players (AI)")** produces the SAME INPUT FRAME a human does: `{ move: [x, y], aim: [x, y, z],
  fire, melee, jump, roll, swap, nade }`. The player step takes a body + an input frame; the net code streams any body (human or bot).
  So this worker's side needs `netBody(i)` slots: slot 0 = this phone's human, the rest = the host's bots. The difficulty (EASY..REALLY HARD)
  lives in the brain (reaction time, aim error, decision quality), not in the netcode.
- **Hits / KOs / scoring:** as versus now (shooter decides, victim applies), plus team checks (no friendly fire) and the KO credited by the
  host into the match state.

## The server (Dec 1: LIVE -- option B)
Our own relay runs at `wss://cyanide-relay.colinwillowtree.workers.dev` (server/worker.js, deployed by `node tools/relaydeploy.mjs`): a Room Durable Object per room
(hibernating), a Matches Durable Object with the live match list + QUICK MATCH slot claims, SQLite-backed (Workers free plan). It is the game's default
(perf panel ONLINE SERVER: CLOUDFLARE / ROBITS; ROBITS = his Render relay, the fallback).

### The original question
His relay relays JSON inside a room and knows nothing about games. I could not read `colinwillow/robits-server` from here (access refused),
so I don't know if it can LIST rooms.
- **Option A, works on the relay as it is ($0):** a well-known LOBBY room per mode (`CY-QM-2V2`, `CY-QM-FFA4`, ...). Each match host sits
  in its match room AND keeps a light connection in the lobby, announcing `{ match code, mode, humans, bots, open slots }` every 3 s. Quick
  match = join the lobby, listen ~1.5 s, pick the fullest match with a free slot (or make one), leave the lobby, join that match. No server
  change. Weak points: the free tier sleeps (the first player after 15 min waits ~1 min), and two hosts can race to make a match at the same
  moment (harmless: both play, with bots).
- **Option B, the proper one (~$5 / month):** a Cloudflare Worker + Durable Object relay (COOP.md option B): no sleep, near-edge latency,
  one vendor with our deploy, and a real match list (`GET /matches?mode=2v2`) + server-side slot claims. Not built unasked: **Colin, say yes
  and I build it.**
- Recommendation: ship QUICK MATCH on option A now; move to B when it is played with friends regularly.

## Build order
1. (done) See each other; versus; co-op.
2. MATCH state + slots + teams + rounds, private match by code -- humans only.
3. BOTS in empty slots (the host runs them; the bot brain from the AI worker plugs in through the input frame).
4. QUICK MATCH via the lobby rooms (option A); the scoreboard.
5. ZOMBIES: host-run waves (existing enemies + hives), power-ups, outposts, boxes.
6. Option B relay when he approves.

## DONE WHEN
- [ ] QUICK MATCH 2v2 on two phones drops both into the same match within ~10 s (relay awake), bots in the other slots.
- [ ] A human joining replaces a bot; the scoreboard agrees on both phones; a round ends and resets.
- [ ] ZOMBIES: two players survive three waves together.
- [ ] **His sign-off, on two phones.**

## Versus feel (Colin, Dec 6 2026: after an online match against a bot)
1. **Every hero death shatters, on every phone** (build below): a BOT now bursts like a hero (`botDie` -> `netBodyBurst`, hidden until it respawns;
   perf ENEMIES: BOT DEATH SHATTER / FALL + SHRINK), and the other phones see it too (the bot's `hid` state carries `ko` for 1.5 s after a death: its
   puppet bursts). Heroes already burst on every phone (`ko` event).
2. **Guns break apart with the body:** the burst now also takes every gun / gear mesh that shows (each part bursts into chunks of its own colour, sized
   to the part), and on her own phone those meshes hide with the body until the respawn. Before, only the skinned body burst and her guns stayed
   floating where she died, which read as a pickup.
Frames: images/feedback/death_shatter_bot.png (a bot shot down, 4 frames).
3. **HERO ARMOR** (12b, `ARM`): every hero body (hers, every puppet, every bot) wears 8 plates: chest, back, both shoulders, both thighs, both
   shins. They're bevelled gunmetal slabs with a thin neon trim, fitted to each hero's own SKIN (the posed vertices are sampled and each plate sits on
   the surface) and fixed to the bones. How many show follows health: ceil(hp / max x 8). Health is already streamed (the pose / the bot states), so
   every phone pops the same plates with no new message. A plate that goes BREAKS OFF: the plate itself tumbles to the ground as a chunk, with
   shards, sparks, a heavy metal THUD (louder near you) and a small camera kick. Any health drop thuds and sparks on the body. A respawn puts them
   back. They burst with the body on a death. The existing hit marker / damage numbers / flinch / victim push still play. Perf PLAYER & MOVES:
   HERO ARMOR ON / OFF, ARMOR PLATES (2-8). Frames: images/feedback/armor_on.png (her plates from behind), armor_bot_hit.png (a bot at 4 hp,
   down to 4 / 8 plates, chunks on the ground).
4. **AIM HELP vs heroes** (12 `AIMH`). THE AIM RULE HOLDS: the assist is up / down only, never a horizontal lock. All three are ON by default, each
   on a switch (perf PLAYER & MOVES):
   - **HERO HIT SIZE x1.3** (slider 1-2): a hero's hit volume (puppets `NETVS.r`, bots `BOTX.r`, base .45 m) is a little wider.
   - **AIR LEAD**: a hero in the air is aimed where it will be when the shot arrives (vertical speed x the shot's flight time, minus gravity), on the
     PITCH only. Versus PLAYERS now join the vertical assist's tier 1 the way bots do. Before, they were never in it, so the assist only ever helped
     against bots.
   - **CALM BOTS**: a bot hops about half as often and flips its strafe direction about 1.7x less often (it still dodges, just less erratically).
5. **Body moves vs heroes** (Colin: "do the melee, the slam, the rising rocket and the slide tackle hurt the bot players?"). AUDIT:
   - BROKEN, never touched heroes: the **AIR SLAM** (09 slamImpact), the **SLIDE TACKLE** (09 slideTackle) and the **RISING ROCKET** (05g rktRise)
     only walked `golems`.
   - Half-broken: the **MELEE / flick chain** did deal damage to heroes (botMelee / netPupMelee), but its LOCK-ON / lunge (melTargets) only looked
     at enemies, so against a hero the swing never steered onto them and mostly whiffed.
   - FIX: `heroBodies()` (every hostile bot + every hostile versus player) and `heroHurt()` (a bot: botHurt, with its damage, knockback, KO + kill
     credit and hit feedback; a player: netHit, the hit event to their phone, with their damage, knockback, KO, the kill credit back to you, and the
     hit marker here). The slam (3-6 dmg, a launch), the slide tackle (3, a pop) and the rising rocket (2-4, juggled up with her) now walk heroes
     too, and heroes join the melee lock-on.
   - The wall-run kick is a jump, not an attack: nothing to fix.
   - Checked headless: three debug slams next to a bot took it 10 -> 7 -> 4 -> 1 (frame: images/feedback/slam_hits_bot.png).
6. **Armor, take 2** (Colin: "armour that's PART of each character's skin"): the plates are OFF by default (perf HERO ARMOR PLATES: ON is for testing).
   The hit feel stays for every hero: each health drop thuds, sparks and throws CHUNKS OFF THE BODY, tinted from that hero's own skin textures
   (sampled once), so they read as bits of their armour. Perf HIT CHUNKS on / off.
7. **KILL CALLOUTS** (Colin: "it's not evident when I kill somebody... it says 'dropped'". That was the COMBO tally; there was no kill notice).
   A hero kill by her (a versus player, a bot):
   - **THE SLAM:** the word punches in from 2.7x and blurred onto a dark slanted slash with pink / cyan edges, with a chromatic text edge, a shake and
     a beat of hit-stop. The victim's name sits under it.
   - **THE SET**, one per kill, the first that applies: FIRST BLOOD > REVENGE (the one who last downed her) > MULTI / TRIPLE / DOUBLE KILL (inside
     4.5 s) > KILLING SPREE (5 and 10 without going down) > SHATTERED.
   - **SOUND:** a KILL STING (a synth sub drop, a crack and the metal clang), the ANNOUNCER saying the word, then her HERO LINE about 1 s later (one
     set per voice profile: CYAN "Yeah!" / "Too slow." / "Lights out."; brute, cute, male, peaches and yellow have their own; ROBOTHEAD's synth voice
     does a big chirp).
   - **VOICES:** OpenAI TTS was not usable (the connected account has no credits left), so the lines are made with Piper TTS from voices whose data
     allows commercial use (public domain / CC0 / CC BY), processed with ffmpeg. The non-commercial Piper voices were rejected. audio/ann_*.mp3,
     audio/kv_*.mp3, credits in audio/CREDITS.txt.
   - Each kill also sends a `cy:score` `kill_<callout>` event.
   - Perf AUDIO: KILL CALLOUTS, ANNOUNCER, HERO KILL LINES, CALLOUT VOLUME.
   - Frames: images/feedback/kill_slam.png (FIRST BLOOD landing + held, DOUBLE KILL, SHATTERED in portrait).
8. **VERSUS AIM ASSIST + TIME TO KILL** (Colin: "against a bot running and jumping nonstop, at ~3 m face to face, I can barely hit it"). AN EXPLICIT
   EXCEPTION to the vertical-only aim rule, for HERO targets only (versus players + bots). PvE robots keep vertical-only.
   - **The cone:** a hero within VSA.near (22 deg) of the shot at 3 m, narrowing to VSA.cone (12 deg) by 12 m (never under 60% of it), is picked
     (the most centred).
   - **The bend:** the shot bends toward where the hero will be (velocity x flight time) by VSA.str (.85).
   - **The steer:** the bullet also STEERS toward the hero in flight at up to VSA.home (260 deg/s) while the hero is ahead. A lead guess alone missed
     bots that flip their strafe.
   - **The counterplay is moves:** a hero that flips, rolls, slides or starts a wall run is out of the assist for VSA.dodge (.4 s). Bots aim at her
     with the same rules (botFire), and her dodges break their lock.
   - **Time to kill:** hero health 10; bullet damage on heroes x VSA.dmg (2), with bots' bullets on her scaled the same. Body hits to kill, before ->
     after: pistol 10 -> 5, rifle 5 -> 3, auto rifle 20 -> 10 (~12 shots/s), uzi 27 -> 14 (~13/s), MG 19 -> 10 (~18/s), shotgun 2 blasts -> 1 at point
     blank. Versus players: each hit is at least 1, so the auto weapons go 10 -> 10 against players and only change against bots.
   - **Measured** (headless, 30 shots each; a human-like aim: where the bot was 200 ms ago + 2.5 deg jitter; a HARD bot strafing and hopping):
     - at 3 m: assist OFF 7-27% -> ON 77-83%.
     - at 15 m: OFF 0-10% -> ON 20-37%.
     - Caveat: the far numbers are noisy. The test ran at 0.5 fps under swiftshader, in a narrow walled alley where a 15 m bot often strafes behind
       cover. The 3 m result is solid. Push ASSIST STRENGTH / BULLET STEER / CONE if 15 m still feels thin.
   - Not built: sticky aim (slowing the camera turn over a hero).
   - Perf PLAYER & MOVES: VS AIM ASSIST, ASSIST CONE (3 m), ASSIST CONE (12 m+), ASSIST STRENGTH, DODGE BREAK, BULLET STEER, VS DAMAGE x.
9. **Kill callout, take 2 + the kill hitch** (Colin on 1017: "the black slash blocks my view"; "something froze it for a minute"):
   - **The callout:** no slab now. It's the word alone, with a heavy dark outline and a pink / cyan bevel edge, in the UPPER THIRD (13vh: off the
     centre of action, never over the target). It's shorter (1.1 s, 1.4 s for the big ones) and has no blur filter.
   - **The freeze**, what could stall around a kill and what changed:
     - (1) **HIT-STOP:** the callout's .06-.09 s beat AND the shatter's .09 s beat stacked on every kill near you. Both are now OFF by default; perf
       PLAYER & MOVES: KILL HITSTOP (0-60 ms) drives both.
     - (2) **The callout's ANIMATED BLUR** over 56-68 px text: a costly repaint on phone GPUs, every frame for 2 s. Removed.
     - (3) **The first hit on each hero** sampled its skin textures for the chunk colours: a GPU readback on the hit frame. It now runs 400 ms later,
       with neutral greys until then.
     - (4) **Voice decode:** the voices were decoded on first play. They're now decoded ahead, once audio is up.
     - (5) **The death burst's gear chunks** are capped at 24.
     Most likely (1) + (2) together; (3) on the first hit.
   - Frames: images/feedback/kill_slam_v2.png.
   - **Earning hooks:** `coop_revive` now also fires on the REVIVER's phone (`detail.by: 'me'`) when the teammate they were getting up stands
     (the revived phone still fires its own). `match_win` fires on the winner's phone (or the winning team's) when a versus round ends. There's
     no flag mode yet, so no `flag_cap`.
10. **MELEE IS STRONG IN VERSUS + the counter** (Colin: "I want people to USE melee"):
    - **Damage:** every melee / body move on a HERO is x1.5 (`MELV.dmg`). Health is 10:
      - the flick chain 2 + 2 + 3 -> 3 + 3 + 4.5 = a KILL;
      - a clean air slam 4.5-9;
      - the slide tackle 4.5;
      - the rising rocket 3-6;
      - a bot's own swing at her 3.
      Guns, by comparison: the pistol takes 5 hits.
    - **THE COUNTER:** a hero who is MID-DODGE when the blow lands (a flip, a roll, an air dodge; a bot's flip / roll move) takes NOTHING. The attacker
      STAGGERS: knocked back, no melee for .6 s, and a "COUNTERED" flash (the dodger sees "DODGED -- COUNTER"). Online, the victim's phone judges it
      (`netHurt`) and tells the attacker (`mpar`). Guns are never countered.
    - Hold-down guard: the heroes have none, and the right stick held down is the rising rocket's charge, so the counter is the well-timed dodge.
    - Perf PLAYER & MOVES: VS MELEE DMG x, MELEE BLOCK on / off.
    - Checked headless: a slam next to a bot took 4.5.
11. **SPAWN POINTS** (Colin: "you respawn right next to the enemy"). Before: offline against bots, a KO put her back at her last SAFE SPOT (where
    she just died, beside the bot); online versus picked a point on a 7 m ring round the start. Now there are 4 points spread round the arena
    (26 m out from the start on the diagonals, each nudged onto clear ground), and a respawn takes the one FARTHEST from every enemy, with a big
    penalty if an enemy can SEE it. It's used for her (bot matches, versus FFA) and for every bot. Team matches keep their own side. The story keeps
    its safe spot. Perf PLAYER & MOVES: SPAWN: SPAWN POINTS (default) / NEAR ACTION (test: the old ways). Checked headless: 4 valid points round the
    start, and the pick lands on the far side from the bot.
12. **The versus assist x each gun's own factor** (09 `gunAssistK`, from the weapons pass): the bend strength and the in-flight steer scale by it:
    pistol / dual 1, uzi .8, shotgun .7, auto rifle .6, MG .5, sniper .3 from the hip / 0 scoped, rockets / heat-seekers / grenades 0 (no bend at
    all). Bots' shots use their gun's `assistK` too.
13. **SPAWN FAIRNESS** (Colin: "every time I spawn, before I even turn around, I just get shot"):
    - **8 points over the whole arena:** 4 on the diagonals at 26 m, 4 on the axes at 44 m. A point nearer than 22 m to an enemy, or one an enemy
      can see, is heavily penalised.
    - **She spawns FACING** the nearest enemy (else the arena's middle). A bot spawns facing the action too.
    - **SPAWN PROTECTION:** 2 s of no damage that start when READY... GO lets her move. Before, the 1 s countdown ate most of the old 2.5 s grace.
      It breaks the moment she fires or swings. A subtle FLICKER on her body (1 frame in 3), seen on the other phones too (`sp` in her pose).
      Bots get the same protection on their respawn.
    - **Bots don't pick a freshly spawned hero** for 1.5 s after GO (her, another bot, a protected player).
    - Perf PLAYER & MOVES: SPAWN (POINTS / NEAR ACTION), SPAWN PROTECTION on / off + seconds.
    - Checked headless: after a KO she came back at an outer point (44 m out), turned toward the bot, with 1 s of countdown + 2 s protected.
14. **BOT SENSES: REAL** (Colin: "the AI just kind of knows where I am"). Before: bots saw all round (360 deg, line of sight only), heard shots at the
    exact spot, and when roaming they headed for "near her" every 9 s even if they had never seen her. That last part was the "it just knows" feeling.
    Now:
    - **SIGHT:** line of sight AND a 130 deg view cone round where it faces (anything within 3.5 m it senses all round). The reaction delay on
      first spotting is as before.
    - **HEARING:** a hostile shot within earshot gives an approximate spot (+-4 m).
    - **BEING SHOT** reveals roughly where the shooter is (+-4 m).
    - **MEMORY:** the last-known spot fades (its skill's memory). Lost, it goes there and searches, then PATROLS the arena's spawn points.
    - Team callouts between allied bots (2 s) stay.
    - Perf ENEMIES: BOT SENSES REAL (default) / OMNISCIENT (old).
15. **MAP ENEMIES** (perf ONLINE): ALL (every hostile hero on the minimap: the debug default) / REAL. In REAL, a hostile hero (a bot, a versus
    player) shows only for 1.6 s after it FIRES, or while a RADAR is on. Allies always show, and the PvE enemies keep their own switch.
    **Radar hook for the radar drone:** `JAX.radarReveal(seconds, teamOrAll)`: 'all' (or no team) reveals every hostile hero; a team number
    reveals for that team only.
    Known gap: on a guest's phone, a HOST's bot that fires reveals the host's own dot (the shot arrives under the host's id), not the bot's.
16. **READY / GO / K.O. card** (Colin: "a little too big"): ~60% of the old size (min(10vw, 55px), was min(17vw, 92px)), moved up to 24vh, clear
    of the centre of action.
