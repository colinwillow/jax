# CO-OP -- the city together, 2-4 players (Colin, Dec 5 2026)

His words: *"Do we have a co-op mode online? I'd like to do zombies or waves, or just free roam. Right now all we really have is the story.
Working with somebody on taking over regions and zones, collecting stuff, getting upgrades and power-ups would be fun, with 1, 2 or 3 other people."*

Status: Colin said GO (Dec 5) and picked the recommended answers (see "Colin's answers" below). Build step 1 BUILT (the CO-OP entry in the PLAY menu).
Standing rule: everything builds on everything. Co-op is the SAME city, the SAME hives, beacons, loot, bots and netcode. No second copy of any system.
Every switch below goes in the perf panel (section ONLINE unless it says otherwise).

---

## 0. What exists today (the plain survey)

### Short answer: yes, there is a co-op mode, but you can only reach it from the debug panel, and it only really works if you stay close to the host.

### How you reach it today
- **Not from the PLAY menu.** PLAY > ONLINE lists QUICK PLAY 1v1 / 2v2 / 3v3 / FREE-FOR-ALL and PRIVATE MATCH (which also only offers those
  four modes). The CO-OP STORY tile and both SURVIVAL tiles are greyed out ("SOON") (`08_select.js` MMS / MMODES).
- **From the perf panel > ONLINE:** the ONLINE MODE button cycles `NETMODES` = CO-OP / FFA4 / 1v1 / 2v2 / 3v3 / VERSUS / FREE (`11_net.js:224`).
  The saved default is CO-OP. Then HOST ROOM (makes a 4-letter code) or JOIN (type the code). The host's mode wins for the whole room.
- **From a link:** `?room=ABCD&mode=coop`.
- QUICK MATCH can't find co-op rooms: the relay's match list only accepts `ffa4 / 1v1 / 2v2 / 3v3 / zombies` (`server/worker.js` MODES).

### The pieces that are already there
| piece | where | what it does |
|---|---|---|
| Relay | `server/worker.js` (Cloudflare, `NET.srv 'cf'`, the default) | One Durable Object per room. It passes JSON along and knows nothing about the game. Max 12 per room, 24 KB a message, 60 messages / s per phone. Also a match list + QUICK MATCH slot claims. ROBITS (Render) is the fallback. |
| Rooms | `11_net.js` netJoin / netHostId | `CY-XXXX` codes. The HOST is the room's creator, otherwise whoever joined first. Every phone works this out the same way. |
| Bodies | netSendPose / netDraw | Each phone sends its finished pose (every bone), its gear, rockets, grenades, cosmetics, 15 times a second. The others draw a puppet ~130 ms behind, with a name tag. Shots, blasts (they carve blocks on both phones), grid-warp kicks and slide-tunnel breaks are replayed. |
| Co-op enemies | "STAGE 3" in `11_net.js` | The HOST runs every enemy (mechs, robots, kasas, wasps, flyers), every hive hub and core, and every crate. It sends enemy snapshots 10 times a second, plus death / hub-down / crate-smashed events, plus a SYNC when someone joins. A GUEST deletes its own enemies and draws copies of the host's. Its hits go to the host as requests, and the host applies them through the normal damage code. Enemy attacks on the guest are worked out on the guest's phone. |
| Host gone | netStep2 | Everything freezes. The chip says WAITING FOR HOST. There is no host migration. |
| Bots | `12_bots.js` | A bot is a player body driven by a brain. Online they only fill MATCH slots. Offline, BOT MODE has a CO-OP setting (bots on your side vs the enemies, `BOT.pve`), marked as "the ZOMBIES hook". |
| Accounts | `03f_account.js` | A Supabase guest account: profile, inventory, loadout. Cosmetics already go online with the pose. |

### What works and what breaks in co-op today
| system | synced? | what happens |
|---|---|---|
| Enemies near the host | YES | Host runs them, guest sees copies. |
| **Enemies near a guest who walked off** | **BROKEN** | The host only runs enemies in the chunks around ITSELF (about 52 m). A guest 100 m away deletes its own enemies and gets none from the host, so it sees an empty city. This is the biggest free-roam bug. |
| Hive hubs / cores / thrusters | YES (hits + deaths + join sync) | Only for hives the host has loaded. `HIVE.mem` (dead hubs, taken crystal) is per phone and kept in memory only. |
| Crystal take (`crystalTake`) | NO | Each phone takes its own crystal. |
| Sector beacons (`05o_secbeacon.js`: arm, pulse, dome, safe zone, supply drop) | NO | Built through step 7, with no net code at all. If one player arms a beacon, the other player's beacon stays dormant. The dome blocks the host's enemies only on phones that armed it. Each phone gets its own supply ship and crate. |
| Crates (PROPS) | YES (smash) | The crate is found by its INDEX in PROPS. That index depends on the order chunks loaded, so if the players arrived at a chunk in a different order, the wrong crate breaks. |
| Loot drops | per phone (by accident) | The host rolls loot on a kill. The guest replays the death through its own death code and rolls its own loot too. So both players get loot. That is fine, but nobody decided it. |
| Gun beacons (`05k`) | NO | Each phone has its own gun on the pedestal and its own respawn timer. |
| Regrowing blocks | half | The carving is replayed on both phones, but the regrow timers run on each phone separately. They regrow at about the same time, but not exactly. |
| Slide tunnels | YES (`tn` event) | |
| Underground TUNNELS (`docs/TUNNELS.md`) | n/a | Design only. |
| Grind rails | n/a (fine) | Rails come from the chunk seed, so every phone has the same ones. A rider shows through the pose. |
| Centipede | NO | Host only. The guest's centipede is switched off. |
| Being KO'd | per phone | Story rules apply: 2.2 s down, then you respawn at your own last safe spot. There's no revive and no team wipe. `netKO` only runs in versus. |
| Power-ups / VOLTS / ammo | per phone | Nothing is shared or shown to the others, except the shield bubble (`netShieldOut`). |
| Minimap | partly | Other players' shots ping the map in their colour. There are no teammate arrows and no off-screen markers. |

---

## 1. FREE ROAM CO-OP (the story / open city together)

The default co-op. The world is the same seeded city on every phone (`CH.seed`), so only what CHANGES has to be sent.

### 1.1 Authority: who decides what
- **The host decides:** every enemy, every hive (hubs, core, crystal), every sector beacon (dormant / ready / armed / dome), every crate, every gun
  beacon, the supply drops and the counterattacks. Guests send REQUESTS ("I hit hub 2 for 3", "I'm arming beacon c4,-2"). The host applies them
  through the real functions (`hiveHurt`, `secArmed`, `smashProp`) and tells everyone what happened.
- **Each phone decides for itself:** its own body, its own HP, the enemy hits on itself, its own ammo / power / VOLTS.
- **Stable IDs instead of array positions:** a crate, gun beacon or hive is named by its chunk plus its slot (`c<cx>,<cz>:<n>`), the way hives
  already are (`S.D.id`). This fixes the PROPS-index problem above.

### 1.2 Enemies around EVERY player (fixes the empty-city bug)
- The host loads and runs the chunks around EVERY player, not just its own: each guest's position (already in the pose stream) counts as a "chunk
  loader" for the enemy and hive step. Only enemies, hives and props are run there. The host does not draw them (no meshes for chunks out of its
  own view), so the cost is the AI step, not rendering.
- Snapshots are filtered for each guest: only enemies within about 60 m of that guest go to that guest (one `sn` per guest with `to:`). On a phone,
  4 players spread out = about 4 x 25 enemies at most.
- A cap: if the host's frame time goes over budget, enemy density in far chunks is lowered first (perf: CO-OP FAR ENEMY DENSITY).
- Plan B if a phone host can't carry it (measured in build step 3): **leashed roam**. Players can't go more than about 80 m from the host. Past
  that, the edge of the screen glows and a "REGROUP" pill shows. It's simple, and a lot of co-op games do it.

### 1.3 Hives and BEACONS as shared progress (docs/BEACONS.md)
- `HIVE.mem` becomes ROOM state, owned by the host: dead hubs, taken crystals and armed beacons for every sector anyone has touched. It goes to a
  joiner in the SYNC, not just the hives that are loaded now.
- **Securing a sector together:** anyone's hits count toward the hubs. The CRYSTAL can be taken by anyone, and it counts for the team (one take,
  a toast on every phone: "RELIC TOOK THE CRYSTAL").
- **Arming is co-op:** the 3-ring skill input (BEACONS step 2) can be done by one player. If two or more stand in the ring, each ring locks
  faster, so it's worth doing it together, but nobody has to wait on anyone. If a guest gets interrupted, the rings spin back for everyone.
- **The pulse, beam and dome play on every phone** from the host's `armed` event (the same `secArmed` code, run through `netAuth`). The radio line plays on every phone.
- **The dome patches are the team's map.** The minimap pink fill comes from the shared `HIVE.mem`, so everybody sees the same territory.
- **Safe zone:** each phone heals and refuels its own body inside the ring (it already works per phone). The SUPPLY DROP is one ship decided by the
  host, and its crate is shared: whoever walks into it opens it, and the loot spills for everybody (see loot below).
- **Counterattacks** (BEACONS step 8, not built yet): the host picks which beacon gets attacked. The warning goes to every phone. This is where co-op gets busy.

### 1.4 Loot and pickups: per-player drops (recommended)
- **Every drop is per player:** when an enemy, crate or supply crate breaks, every phone rolls its own loot from the same table (this is already
  what happens by accident, so it becomes the rule). Nobody steals ammo from a friend, and there's no "who picked it up" message to send.
- **Rare things are shared and announced:** a rare GUN drop, or a gun-beacon gun, is decided by the host (one roll) and shown on every phone. The
  first player to take it gets it, and it disappears for the others (`gt` event). A gun beacon respawns on the host's timer.
- **VOLTS:** each player collects their own. A pickup also flashes small on the teammate's tag, so you feel the group getting paid.
- Perf switch: CO-OP LOOT: PER PLAYER / SHARED (first touch).

### 1.5 Downed, revive, respawn
- **DOWNED instead of KO** in co-op: at 0 HP she drops to her knees (her existing knock-down pose, held). She can crawl slowly and fire her pistol.
  A 20 s bleed-out ring shows on her tag.
- **REVIVE:** a teammate stands next to her for 2.5 s (a ring fills, the same ring style as the beacon). She gets up with 40% HP. Getting hit
  pauses the revive (it doesn't reset). The downed state goes out in the pose packet (`dn` is already there).
- **Bleed out, or alone:** you respawn after the normal story delay at the NEAREST ARMED BEACON of the team, or at the nearest teammate if no
  beacon is armed, or at your own safe spot. No team-wipe screen in free roam: it's a hangout, not a run.
- Solo (no teammates) keeps today's rules exactly.
- Perf: CO-OP REVIVE ON / OFF, BLEED-OUT TIME, REVIVE TIME.

### 1.6 What is NOT synced, on purpose
Debris, chunks, sparks, the sky life, weather particles, regrowing-block timers (close enough), ragdoll details. Each phone draws its own. Only
things that change the game for the others are sent.

---

## 2. ROBUGS (the waves mode; Colin, Dec 6: "as Call of Duty calls its waves mode Zombies, ours is called ROBUGS")

Made out of what exists: the hive bases already pump out enemies (roster caps, `ENG.rep*`), the robugs / spiders are fodder by design ("spawning
like crazy"), bots have a CO-OP / PVE brain, beacons have a safe ring and a supply drop. A wave mode is a DIRECTOR on top of those, run by the host.

### 2.1 The setup
- **The map:** a sector of the normal city. The host's phone picks a pipe-base sector near the start. Its beacon starts ARMED: the safe zone is the thing you hold.
- **The goal:** survive the waves. The beacon has a CHARGE bar (the dome panel's HP). Enemies that reach the ring drain it. At 0 the dome falls
  and the run is over. Your own HP still matters (downed / revive as in 1.5; everyone down at once = wipe).
- **1-4 players.** Empty slots can be filled by bots on your side (`BOT.pve`; perf CO-OP BOTS: OFF / FILL TO 2 / FILL TO 4). Solo with 3 bots is the offline version.

### 2.2 The waves
- **The director** (host only): every wave picks a budget of points. Spider / robug = 1, walker = 2, wasp = 3, flyer = 3, robot = 6, centipede = 15 (a boss
  wave every 5th). The budget goes up each wave (base 12, +40% a wave, x1.3 per extra player). Enemies come OUT of the hive bases around the beacon
  (you see each one come out, the HIVES rule), not out of thin air.
- **Bases as wave sources:** each wave lights up 1-3 of the area's bases (their conduits glow). Killing a lit base during a wave cuts that
  wave's flow. That's the risk you choose: leave the ring to kill the base, or stay and defend.
- **The breather:** 20 s between waves (perf WAVE BREAK). The supply ship drops a crate (the existing `secDropStart`) and the UPGRADE pick opens.

### 2.3 Upgrades between waves (per run)
- **The pick:** 3 cards, choose 1 (each player picks their own). They're built from things that already exist: + max HP chunk, faster
  jetpack refill, + grenade charges, a POWER ORB type (`PWD`: shield, etc.), bullet type, gun drop, faster revive, + magnet range.
- **Team cards** (one per pick, every player gets it): the beacon heals 25%, an automatic turret on the beacon (the EMP sandbox's MTUR, on our side), the dome pulses (an EMP blast once per wave).
- **Paid with VOLTS** earned in the run: the card is free, a re-roll costs VOLTS. Upgrades last for the RUN only (see 3).

### 2.4 End of a run
- A score card on every phone: waves survived, kills, revives, crystals, VOLTS. Then: PLAY AGAIN (same room, same players) or LEAVE.
- What you earned goes to the account (section 3).

---

## 3. PROGRESSION: what carries over

The rule from COSMETICS.md stays: **cosmetics never change balance.** So co-op feeds the economy that's already planned. It doesn't start a second one.

| thing | lasts | where it's kept |
|---|---|---|
| Wave upgrades, picked-up guns, ammo, power orbs | the RUN / session only | the phone's memory |
| Secured sectors (dome patches), dead hubs, crystals | the ROOM (while the host keeps it), later the host's SAVE | host's `HIVE.mem`, sent in SYNC; saved to the host's local save (and Supabase later) |
| VOLTS (soft currency) | permanent | already in the HUD. Goes to `profiles` as the currency |
| EARNED CRATES | permanent | `crates_owned` (COSMETICS section 3): "first co-op win of the day", "wave 10 reached", "secure 3 sectors with a friend" |
| Cosmetics / loadout | permanent | already synced and shown online (`cosNetOut`) |

- **Rewards are worked out on each phone and checked by the server later:** the phone sends "wave 10 reached" to a Supabase edge function. The function
  checks how plausible it is (the run's length, the room code) before it grants a crate. Clients never write inventory (COSMETICS row-level security).
  Until accounts are fully live, earned crates wait in local storage like the loadout does.
- **Guests keep their own progress.** Securing a sector in a FRIEND's room adds to your "sectors secured" count and your VOLTS, but the dome
  itself lives in the host's world. Open question for Colin: should a sector you secured as a guest also be secured in your own story save?
  (Recommended: no to start. It's the host's world, and it's simpler.)

---

## 4. UI

### 4.1 PLAY menu
- PLAY > ONLINE: the greyed-out **CO-OP STORY** tile becomes **CO-OP** (live). It opens:
  - **QUICK CO-OP**: joins an open co-op room with a free slot (relay match list, mode `coop`), or makes one. Free roam.
  - **HOST CO-OP**: pick **FREE ROAM** or **WAVES**, then the room code + SHARE INVITE LINK (the same `room` screen as PRIVATE MATCH, `mmHost`).
  - **JOIN**: type the code (the existing `join` screen).
- PLAY > **SURVIVAL**: SOLO = WAVES offline (bots optional). ONLINE 2-4 = HOST CO-OP with WAVES picked. Both tiles go live once WAVES exists.
- Invite link: `?match=CODE&mode=coop` / `&mode=waves`.

### 4.2 HUD (the rules: nothing moves on its own; it survives portrait + landscape both ways)
- **Teammate tags** (exist): name + HP bar over the puppet. Green = team. The downed / bleed-out ring is on the tag.
- **Off-screen teammate arrows:** a small chevron in the teammate's colour, PINNED to the edge of the safe area at the side they're on. It slides
  along the edge as they move. A downed teammate's chevron flashes red. It sits inside the safe-area insets, so a notch or home bar in either
  landscape direction never covers it.
- **Minimap** (exists): a teammate dot + facing in their colour (`mapPeerCol` already gives the colour).
- **Wave pill** (WAVES only): "WAVE 4 · 12 LEFT" and the beacon charge bar, top centre, in the slot the SAFE ZONE pill already uses
  (`secSafePill`). One pill at a time, fixed position. It doesn't slide around and doesn't follow anything.
- **Upgrade cards:** a modal between waves, centre. Portrait = 3 cards stacked. Landscape = 3 in a row. Pad / keys walk them (`mmNav`).
- **The co-op status** (room code, players, ping) stays in the existing status chip. No new floating text.
- Checked with `tools/hudcheck.cjs` in portrait, landscape-left and landscape-right before each HUD build.

---

## 5. Netcode risks on phones

### 5.1 Bandwidth (rough numbers)
- One pose packet is about 1.5-2 KB (bones as base64 + gear + rockets) x 15 Hz = **~25-30 KB/s up per player**. With 4 players each phone
  downloads about **90 KB/s** of poses. On mobile data that's fine, but it's the biggest cost.
- Enemy snapshots: ~60 bytes per enemy x 25 nearby x 10 Hz = **~15 KB/s per guest** (with the per-guest filter in 1.2). Without the filter, and
  with 4 spread-out players, it would be 4 times that.
- Fixes, in order: (1) the per-guest enemy filter, (2) the pose drops to 10 Hz for puppets more than 40 m away (the receiver asks with a `far`
  event), (3) only bones that changed get sent (a bitmask), (4) binary frames instead of JSON + base64. Perf: POSE RATE, FAR POSE RATE, SNAP RATE.
- Relay limits: 60 messages / s per phone and 24 KB per message. The host sends 1 pose + 1 snapshot per guest + events. With 3 guests that's about
  15 + 30 + ~5 = 50 a second, so it's close to the limit. **The per-guest snapshots should be ONE message with a section per guest**, or the relay's RATE should go up for the host.

### 5.2 Host leaving: host migration (recommended, build step 7)
- Today the host leaving = everyone freezes forever. A phone host WILL leave (a call comes in, the app goes to the background, it locks).
- **Soft migration:** the room state that matters is small: `HIVE.mem`, the beacons, the wave number and budget, the run upgrades. The host sends
  a STATE CHECKPOINT every 5 s (`ck`, a few KB) and every guest keeps the latest one. When the host is gone (no packets for 2.5 s), the next host by
  the existing rule (`netHostId`, earliest join) takes over: it loads the checkpoint, keeps its own enemies, which become the real ones, and
  carries on. The others hear "NEW HOST" and keep going. Enemies may pop a little. Nobody loses progress.
- The `NET.wasGuest` latch that stops a guest from ever taking over today goes away.
- **Backgrounded phone:** iOS Safari stops a backgrounded tab's sockets in seconds. A guest that comes back within 3 minutes rejoins its slot
  (already: `jax.netroom` keeps the join time). A host that comes back joins as a guest of the new host.

### 5.3 Desync
- Things found by an array position (PROPS) are the main desync risk. Fix: stable chunk IDs (1.1).
- Different chunk-load order on each phone means things can spawn in a different order. The host decides spawns and their IDs, so that's fine.
  Guests never spawn anything themselves (already).
- Lost events: the relay is a WebSocket (it doesn't drop or reorder messages) but a reconnect can lose some. The host re-sends a SYNC whenever a
  guest reconnects (`hi`), and it carries the whole `HIVE.mem` + beacons, not just what's loaded.
- Phone clocks don't match: the code only ever uses each phone's own receive time (already).

### 5.4 What the Cloudflare relay can and can't do
- **Can:** pass messages along fast and close to the players, hold 12 per room, never sleep, keep a match list and claim slots for QUICK MATCH
  (adding `coop` / `waves` to its MODES is a one-line change and a redeploy). It could also keep the room's CHECKPOINT (5.2) in the Durable
  Object's storage, so a room can be picked up again even if every phone drops at once. That would be a small server change.
- **Can't (without becoming a game server):** simulate enemies, check hits, or prevent cheating. It has no Three.js, no world and no physics. The
  game's authority stays on the host's phone. For a game played with friends that's normal. For public quick co-op, cheating is possible, but it
  only affects that room. Rewards (crates) are checked separately by Supabase (section 3).
- **Cost:** Workers + Durable Objects free tier. Hibernation means idle rooms cost nothing. 4 players x ~50 messages / s is about 200 requests / s
  per active room, and Durable Object WebSocket messages are billed at 20:1. A handful of rooms playing in the evening is still about free.
  Many rooms at once could need the $5 / month plan. That's worth watching on the Cloudflare dashboard once QUICK CO-OP is live.

---

## 6. Build order (one build each, push straight to main, shipped unverified until Colin plays it)

1. **CO-OP in the PLAY menu.** ONLINE > CO-OP (the CO-OP STORY tile goes live): HOST CO-OP (free roam) / JOIN. It reuses `mmHost('coop')` and the
   `room` / `join` screens, and the invite link `&mode=coop`. No netcode changes. *Done when:* two phones get into the same city from the menu without the perf panel.
2. **Stable IDs** for crates, gun beacons and hives (chunk + slot). Crate smash / sync use them. *Fixes the wrong-crate desync.*
3. **Enemies around every player** (1.2): guests count as chunk loaders on the host, plus the per-guest snapshot filter. Perf: CO-OP FAR ENEMIES ON / OFF,
   FAR ENEMY DENSITY. Measure the host's frame time. If it's too heavy, switch to the leash (perf CO-OP LEASH m).
4. **Shared sector progress:** `HIVE.mem` owned by the host, sent in SYNC, crystal take shared, beacon ARM / pulse / dome / radio / supply drop on
   every phone. Minimap pink is shared.
5. **Loot rules:** per-player rolls on purpose. Host-rolled rare guns + gun beacons, first touch wins. Perf CO-OP LOOT.
6. **Teammate HUD:** off-screen chevrons + minimap dots. hudcheck in portrait, landscape-left and landscape-right.
7. **Downed + revive + respawn at beacon / teammate.** Perf REVIVE ON / OFF, times.
8. **Host migration** (checkpoint `ck` every 5 s, takeover, the latch removed). Rejoin after going to the background.
9. **QUICK CO-OP:** `coop` in the relay's match list (worker one-liner, relaydeploy), the QUICK CO-OP tile.
10. **WAVES director** (host): budgets, enemies from the area's bases, the beacon charge, the 20 s break with the supply drop. Offline SOLO first (SURVIVAL > SOLO).
11. **Upgrade cards** between waves (per run). Team cards.
12. **WAVES online** (SURVIVAL > ONLINE / HOST CO-OP > WAVES), with bots filling slots on your side (`BOT.pve`).
13. **Bandwidth pass:** far-pose rate, changed bones only, one bundled snapshot message.
14. **Progression hooks:** run results to the account, earned crates for co-op (needs the COSMETICS crate edge function).
15. **Counterattacks** in free roam (BEACONS step 8), decided by the host and shared.

## Colin's answers (Dec 5 2026)
1. Free roam: go ANYWHERE. The leash (about 80 m to the host) is only a fallback switch on the perf panel.
2. Loot: PER PLAYER.
3. Downed + revive: YES, in free roam.
4. A sector secured as a guest does NOT count in your own story, to start.
5. WAVES map: the pipe-base sector next to the start. A rotation comes later.

## Built
- **Step 1** (CO-OP in the PLAY menu): PLAY > ONLINE > **CO-OP** (it replaces the greyed-out CO-OP STORY tile) opens HOST CO-OP / JOIN / QUICK CO-OP (SOON) / WAVES (SOON).
  HOST CO-OP = `mmHost('coop')`: the room screen reads CO-OP · FREE ROAM, the invite link is `?match=CODE&mode=coop`, START goes in, and friends can join any time.
  JOIN = the private-match code screen (the joiner switches to the host's mode from its state packets). No netcode change.
- **Step 2** (stable IDs): every slice prop (crates, the arch's set pieces) gets a net id `p<n>`, fixed at boot (`R.nsid`, 01_world). The co-op crate
  events (`pr` hit, `pk` smashed, `sy` join sync) send that id, never a PROPS index (`netPropBy`). Correction to section 0: PROPS only holds the
  hand-built slice props, so the index only drifted after the debug LOOT TEST ring spliced it. Its test crates get no id and stay local. Every
  GUN BEACON gets `B.sid = g<cx>,<cz>:<n>`: chunk + the n-th placement try, counted before the GB.N cap, so it matches on every phone (it gets used in step 5).
  Hives already had stable ids (`S.D.id` + hub index). Chunk BARRELS aren't sent at all. A replayed blast (`netBoomFx` -> `explode`) lights the
  barrels near it on the other phone, so they already go off on both phones through the blast chain.
- **Step 3** (enemies around every player): built as ZONES instead of "the host loads every guest's chunks". A phone can't run chunks it doesn't
  load, and loading the whole chunk (its cells and meshes) for a far guest would cost the host too much. Instead, every enemy has an OWNER: the first
  player in the host order (`netRank`) within `NETCO.ownR` m (60) of it. That's the host whenever the host is near; otherwise whoever is near. Each
  phone RUNS the bodies it owns (its own chunks and hives spawn them) and streams them (`sn`). The others MIRROR them (key `owner|n`), only within
  ownR + 40 m of themselves. Hits on a mirror go to its owner (`hu`), and deaths come back from the owner (`die`). **Handover:** when a body's owner
  stops sending it and the zone is mine now, my copy becomes my body where it stands, so it doesn't pop. Hives: the zone's owner spawns, takes the hits
  (`hh` to the owner) and tells the room when a hub dies (`hd` from anyone). Crates stay the host's. Spiders now mirror as spiders (kind `s`).
  Mirrors don't fire strays or spider shots. The owner rule checks the ownR ring first, then the mirror ring (ownR + 40), so the band both phones
  draw has exactly one owner. The host-silent FREEZE now counts ANY packet from the host. A far host streams no enemies, and before this fix a far
  guest froze.
  Tested headless with two browsers on a local relay that speaks the same protocol. The guest teleported 260 m away and ran its own 13-23 enemies
  without freezing. When the host walked over, it owned 47, the guest mirrored 30 of them, and the guest kept only the 7 out past both rings.
  Not tested: hits across phones, and real phones.
- **Step 4** (shared sector progress): HIVE.mem is the ROOM's. Every change is sent to everyone: `hd` a hub or core (from any phone now), `ct` the
  crystal (`crystalTake`), `sa` the beacon armed (`secArmed`). It lands through the real code under `netAuth` when the sector is loaded: the hub
  shatters, the core blows, and the beacon's pulse, beam, dome and radio play on every phone. When the sector isn't loaded, it goes into HIVE.mem,
  and the sector comes back that way when its chunk loads. A crystal taken on another phone just disappears here, with the toast "POWER CRYSTAL --
  <NAME> TOOK IT" (the power burst was theirs). The SYNC on join is now sent by EVERY phone (`sy.mem`, a union of everyone's memory). Only the host's
  crates count. The supply drop stays per phone, which fits per-player loot (Colin's answer 2). Not built yet: arming faster with two players in the
  ring, and the rings spinning back for everyone. HIVE.mem only lives for the session (there's no story save yet), so answer 4 holds on its own.
  Tested headless with 2 browsers, using the debug helpers (JAX.sec wkill / wcore / wtake / warm) on the host. On the guest, the segments lit, the
  core opened, the crystal was taken and the beacon was armed + remembered. The late-joiner memory merge is NOT tested yet.
- **Step 5** (loot): PER PLAYER, as Colin picked. A check showed it already holds everywhere: crates (`smashProp`), barrels (the blast chain), hub
  bursts (`hubDie` under netAuth) and supply drops all roll on each phone through their own code, and enemies drop power, not loot. Rare guns from
  those rolls are per player too. GUN BEACONS are world objects, so first touch wins: the taker sends `gt` (the beacon's stable id, step 2) and the
  gun leaves every other pedestal at once. Each phone's respawn timer starts then, and the re-roll is each phone's own. The CO-OP LOOT switch
  (shared, first touch) wasn't built because Colin picked per player.
- **Step 6** (teammate HUD): most of it was already there (11b: a sky BEAM over each teammate, an off-screen EDGE ARROW with the distance, minimap
  dots). The arrows now sit INSIDE the SAFE AREA. The insets are read from an `env(safe-area-inset-*)` probe on every resize or turn, so a notch or
  home bar in either landscape direction never covers one, and the arrow ring is centred on the safe area. A DOWNED teammate (`cd`, step 7) keeps
  their arrow, beam and minimap dot in flashing RED instead of disappearing. tools/hudcheck.cjs was not run: the arrows only show online.
- **Step 7** (downed + revive): in co-op with a teammate in the room, 0 HP = DOWNED. She lies where she fell (the knock-down's landing, held) for
  CO-OP BLEED-OUT s (20). A teammate within 2.4 m for CO-OP REVIVE TIME s (2.5) gets her up with 40% HP, where she lies. Stepping off pauses the revive,
  it doesn't reset it. Her phone does the counting from the teammates' pose positions, so no new message is needed. The pose carries `cd` (downed)
  and `rv` (revive %). Pills (fixed, top centre under the safe-zone slot): hers says "DOWN 14 s -- A TEAMMATE CAN REVIVE YOU" or "BEING REVIVED 60%".
  The reviver's says "REVIVING <NAME> 60%". If she bleeds out, she comes back at the team's nearest ARMED BEACON, else beside the nearest teammate,
  else her own safe spot. Solo, versus or switched off: the story KO as before. Perf ONLINE: CO-OP REVIVE ON / OFF, CO-OP BLEED-OUT, CO-OP REVIVE TIME.
  Not built: crawling and firing the pistol while downed, and getting hit pausing a revive. NOT tested at runtime: the game's functions can't be
  reached from a test page, so this is checked by review only. It needs two phones.
- **Step 8** (host migration): the `NET.wasGuest` latch is gone, so the host is always `netHostId()`. When it leaves (`player_left`, or dropped
  after 8 s of silence), the next in the host order simply IS the host. No checkpoint (`ck`) is needed, because nothing lives on the host alone:
  every phone runs its own zone's enemies (step 3) and holds the room's sector memory (step 4). The old host's bodies are adopted where they stand
  by whoever's zone they're in. A toast says "YOU ARE THE HOST" or "NEW HOST <NAME>". The FREEZE only applies in HOST ONLY zones now; with SHARED
  zones a silent host's mirrors just hold. Smashed crates count from anyone's SYNC, so a returning host catches up. A rejoin after the app was in
  the background keeps its place (`jax.netroom`, as before). The checkpoint idea comes back for WAVES (the wave number and budget).
  Tested headless: the host's page closed, and within 5 s the guest was host, not frozen, and had adopted all 27 of the old host's enemies (owned 9 -> 38).
- **Step 9** (QUICK CO-OP): CO-OP > QUICK CO-OP = `netQuick('coop')`. It finds an open co-op room with room for one more (4 slots, `netModeN`),
  or makes a new PUBLIC one and announces it, the same way a quick match does (the CLOUDFLARE match list or the ROBITS lobby rooms).
  **The relay needs a redeploy:** `server/worker.js` MODES now has `coop` (`node tools/relaydeploy.mjs`). Until then the Cloudflare match list refuses
  co-op, so every QUICK CO-OP opens its own new room (it still works, just alone).
  Tested headless on a local relay using the lobby path: phone A found nothing and opened a public co-op room, and phone B quick-joined that same room as a guest.
- **Step 10** (ROBUGS, solo): `src/05p_robugs.js` (RBG). PLAY > **ROBUGS** (it was SURVIVAL) > SOLO, or perf ENEMIES: ROBUGS START.
  - **The sector:** the pipe-base sector nearest the start. Candidate chunks are built with the real generator (`genChunk`), nearest first, and the
    hit is remembered (`jax.rb.sec`; with today's seed it's `c0,-1`). She's put next to its machine. Its sector beacon is ARMED QUIETLY for the run
    (`B.rb`): no dome, no pulse, and nothing written to the sector memory.
  - **The charge:** 100. Every robug inside the ring (SECS.r + 3 m) drains 1.6 a second.
  - **The director:** a points budget (10 x 1.4 per wave, x1.3 per extra player, x the perf BUDGET). Robugs cost: spider 1, wasp 3, flyer 3, golem 2,
    robot 6. Wave 1 is spiders, then wasps, flyers and golems join, and every 5th wave adds a ROBOT. They come out of the sector's own LIVE generators
    and its pipe, one every ~1.1 s, at most 18 alive, with the beacon as their home. The pipe's own roster spawning is quiet for the run (`rbgQuiet`).
    Dead generators grow back between waves (`hubRevive`).
  - **Break:** 20 s (perf ROBUGS BREAK). The supply ship drops a crate (`secDropStart`).
  - **End:** the charge hits 0, or (solo) she's knocked out. The SCORE CARD shows waves survived, robugs killed and time, with PLAY AGAIN / LEAVE.
  - **HUD:** one fixed pill, top centre in the safe-zone pill's slot (that pill hides during a run): "WAVE 3 · 12 LEFT · BEACON UNDER ATTACK" with
    the charge bar under it (it turns red under 30%).
  - Perf ENEMIES: ROBUGS START / STOP, ROBUGS BREAK, ROBUGS BUDGET, ROBUGS DRAIN.
  - The title ring image ids changed: `robugs` (main ring, was `survival`), `robugs` (CO-OP ring, was `waves`). images/ui/menu/README.md is updated.
  - Tested headless (3 fps under swiftshader): it found `c0,-1`, armed the beacon, wave 1 spawned 10 spiders, the debug kill counted 9 kills, and the
    drain ended the run on the score card (frames: images/feedback/robugs_wave.png, robugs_over.png). Fixed on the way: a spider spawned with a
    drop-in timer never counts it down, so it couldn't be hurt; spiders now walk out with no drop. One robug of the 10 outlived every debug kill. Not
    explained yet; watch for a robug that can't be killed.

- **Step 12** (ROBUGS online), built before step 11 because Colin wants co-op first:
  - **How to start:** PLAY > ROBUGS > ONLINE, or CO-OP > ROBUGS. Either one makes a co-op room (code + invite link `&mode=coop`), and its START
    begins the run.
  - **Host and guests:** the HOST runs the director and sends the run's state (`rb`: phase, wave, charge, break timer, robugs left, kills, the
    sector) once a second and on every phase change. Anyone in the room, or joining mid-run, becomes a GUEST: they're put at the beacon, arm their own
    copy of it quietly, and draw the host's pill and charge.
  - **Who owns the robugs:** the run's sector (70 m) is FORCED to the host's ownership (`rbgZone` -> `netOwner`). Every robug is the host's, guests
    mirror them, and guests' hits go to the host, who counts the kills.
  - **End of a run:** everyone down at once ends the run ("THE WHOLE TEAM WENT DOWN"). The host's PLAY AGAIN / LEAVE restarts or ends it for
    everyone; a guest's LEAVE ends it only for that guest. If the host leaves mid-run, the new host takes the director over (the wave in progress
    becomes a 5 s break).
  - **Revive event:** a revive sends `coop_revive`.
  - **Fixed on the way:** the sector finder had picked `c0,-1`, a chunk in the hand-built HUB strip that the world never generates. It now skips
    the hub strip (`hubStrip`), and the remembered sector key is `jax.rb.sec2`. With today's seed the sector is `c-3,3`, about 130 m from the start.
  - Tested headless with 2 browsers: the guest was pulled into the host's run, put at the same sector, and its beacon armed. Wave, charge and
    the left count matched. The guest mirrored the host's robugs and got the host's score card when the charge ran out
    (frame: images/feedback/robugs_guest.png). Not tested: guests killing robugs (hits across phones), and the takeover mid-run.

- **Step 11** (upgrade cards): after every cleared wave, in the break, each player gets 3 cards and picks ONE: two for herself, one for the TEAM.
  They last for the RUN, and everything is put back when the run ends (`rbgPerksOff`).
  - **Personal:** TOUGH (+2 max health, healed), JET TANK (+2 fuel), MAGNET (loot pulls from 1.6x further), POWER (a random bullet power at the start of
    every wave, `pwOn`), GRENADES (a full slot of an orb kind now and every wave, `setCharges`), QUICK REVIVE (co-op only: teammates get you up 40% faster).
  - **Team** (the host applies it; a guest's pick goes to the host as `rbc`): BEACON REPAIR (+30 charge), RING PULSE (every robug in the ring shorts out).
  - **Layout:** a centred modal. Portrait stacks the cards, landscape puts them in a row. If you don't pick, the break just runs out.
  - Each pick sends a `robugs_card` score event `{ card, wave }`.
  - Tested headless (solo): wave 1 cleared, the 3 cards showed (frame: images/feedback/robugs_cards.png), a tap picked one and closed them, and STOP
    restored the base stats.

### SCORE EVENTS (for the points / XP system)
`window.dispatchEvent(new CustomEvent('cy:score', { detail: { id, mode: 'robugs', t, ... } }))`:
| id | detail | when |
|---|---|---|
| `robugs_start` | | a run starts (the beacon is armed) |
| `robugs_round_reached` | `wave` | a wave begins |
| `robugs_kill` | `kind` (spider / wasp / flyer / golem / robot) | a robug of the run dies |
| `robugs_wave_cleared` | `wave` | every robug of the wave is dead |
| `robugs_run_over` | `wave`, `kills`, `secs` | the charge ran out or the team went down |
| `coop_revive` | `who` | a teammate got you up (co-op) |
| `robugs_card` | `card`, `wave` | an upgrade card was picked |
  Perf ONLINE: **CO-OP ZONES: SHARED / HOST ONLY + LEASH** (the fallback Colin asked for: only the host runs enemies, and a guest past
  **CO-OP LEASH m** (80) from the host is held at that ring with a REGROUP pill), **CO-OP ZONE RADIUS m** (60).

## DONE WHEN
- [ ] Two phones start CO-OP from the PLAY menu, walk 150 m apart, and both have enemies to fight.
- [ ] They clear a sector together. The beacon arms and the dome goes up on both phones. It's still there after a rejoin.
- [ ] One goes down, the other revives them.
- [ ] The host closes the app, and the guest keeps playing as the new host.
- [ ] Three players survive five waves together.
- [ ] **His sign-off, on two phones.**
