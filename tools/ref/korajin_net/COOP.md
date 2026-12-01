# COOP -- two players, one adventure (design doc, Nov 13 2026; no build yet)

His words (relayed): *co-op like the games he loved as a kid, on the phone too. Linking happens IN THE WORLD: you go to a villager in the
village (the female character, or one of about 5 village people with different body styles he'll model). Your friend joins on their own
phone and runs over, you link up there, and they pick who they play. Or it's selectable from the start screen. Grumbo stays the main
character (the host); the partner is a villager character. Then you run through the whole game together.*

This builds ON what exists (NETPLAY.md, m1843-m1908), not beside it. Read that first.

## What we already have (read off the code, Nov 13)
- **Transport:** a WebSocket room relay -- his Robits server (`colinwillow/robits-server`, ~250 lines of Node + `ws` on Render's free tier,
  `wss://robits-server.onrender.com`). It relays JSON to the others in a room and knows nothing about the game. KORAJIN rooms are `KJ-` codes.
  `NET` / `netJoin` / `netStep` / `netMsg` in index.html; TOOLS > ONLINE: JOIN A ROOM, or `?room=CODE`.
- **Bodies:** each phone streams its FINISHED POSE (root + 137 bone quaternions, int16, ~1 KB / packet at 15 Hz); the other phone draws a
  puppet (`skeletonClone` of the hero) interpolated between the two snapshots bracketing 130 ms ago. Every move, IK and spring arrives as drawn.
- **Hits between players:** my strike tests their puppet and sends a `hit` event; THEIR phone applies it via `playerHurt` (stage 3). The Duel
  Pit (`?w=forge&zone=duel`) adds damage / KO / respawn (versus).
- **Missing for co-op:** nobody owns the ENEMIES, the puzzles or the world -- each phone runs its own. That is the core of this doc.

## 1. Architecture -- HOST-AUTHORITATIVE
- **Grumbo's phone is the HOST.** It simulates everything that is not a player body: enemies (`DUMMIES`, every `mechTargets` system, the
  horde, flyers, scorpions, bosses), puzzles and triggers, doors, breakables, pickups, the story/quest flags, cut-scenes, the clock.
- **The guest simulates only its OWN BODY** (input -> its own `stepPlayer`, collisions, animation) -- exactly as now. It streams its pose (as now)
  and sends INTENTS for anything that touches the world: `hit` (target id, dir, power, src), `interact` (id), `pickup` (id).
- **The host is the judge:** it applies a guest's hit to the real enemy through the same `dummyBlow` / system `*Blow` path (so tactics,
  guards, the fodder hit counts all hold), then broadcasts the result. The guest shows an immediate local flash/sound (no wait), and the real
  outcome arrives ~one round-trip later.
- **What syncs host -> guest:**
  - ENEMY SNAPSHOTS at 10 Hz: per live enemy `{id, kind, x, y, z, h, st, clip, t, hp-ish}` -- NOT bones. The guest draws its own copy of each
    enemy (the same kind model, the same `skinPlay` clip at the sent time), interpolated like the puppets. Fodder crowds: a slim packet
    (id, x, z, h, st) and the guest's tier/LOD rules. Every enemy already has a stable place in the shared target list; give each a NET id at
    spawn (`d.nid`) so both phones name the same body.
  - EVENTS (reliable, ordered): `spawn`, `die` (-> the guest plays the same `deathFx`), `burst/limb` (zone + dir, so the dismember matches),
    `door/puzzle` state changes, `pickup taken`, `cutscene start/end`, `quest flag`. This is SCENE_COMPANION's events model -- story moments
    are already events; we forward them.
  - World state on JOIN: a one-time `sync` packet (zone, quest flags, which doors/chests/breakables are spent, enemy list).
- **Guest -> host:** its pose stream (as now) + intents. The host never moves the guest's body except via a hit event it applies on its own
  phone (as now).
- **If the host drops:** the guest freezes enemies, shows "waiting for Grumbo", rejoins on reconnect (the relay keeps the room ~60 s). No
  host migration in v1 (Grumbo is the save owner).

## 2. Transport -- recommendation and cost
| option | latency | cost | notes |
|---|---|---|---|
| A. **The existing Render relay (free)** | relay hop, ~80-200 ms RTT | $0 | sleeps after 15 min idle (first join waits ~1 min); fine for the MVP slice only |
| A'. Render relay on a paid instance | same | **~$7/mo** (Starter) | never sleeps; one region |
| B. **Cloudflare Worker + Durable Object room relay** | edge-near, ~40-120 ms RTT | **~$5/mo** (Workers Paid base; a co-op session's messages are far inside the included quota) | we already deploy to Cloudflare (R2); WebSocket hibernation = no idle cost; each room is one DO; ~150 lines |
| C. WebRTC data channel (P2P) | lowest, ~20-80 ms | signalling via A/B + TURN for the ~15-20% of mobile NATs that cannot connect direct: ~$0.05/GB relayed (a session ~50-100 MB/h -> cents) | most complex; needs ICE/TURN; best feel |
- **Recommendation:** ship the MVP on **A (free, as is)**; before he plays it with friends, move to **B (Cloudflare Durable Objects, ~$5 a
  month)** -- no sleep, near-edge latency, one vendor with our deploy, and a `game: 'korajin'` namespace solves NETPLAY stage 5. Keep C as a
  later upgrade (the relay doubles as its signalling + fallback), only if the feel needs it.
- Bandwidth per player: pose ~15 KB/s up; enemy snapshots ~2-6 KB/s down (30-100 bodies); events negligible. ~60-80 MB/hour on mobile data.

## 3. Latency handling
- **Own body: zero latency** -- each phone simulates its own player (already true). No server reconciliation on bodies.
- **Others: interpolation** -- partner puppet at ~130 ms behind (now); enemies on the guest at ~100-150 ms behind the host's snapshots.
- **Hits feel instant:** the attacker plays the hit-stop / spark / sound locally on contact with the drawn enemy; the host confirms
  damage/death. A disagreement (host says it missed) just means no death -- no rollback.
- **Enemy attacks on the guest:** the host decides the swing; the GUEST's phone decides whether the blade touched the guest's real body (it
  owns that body) and applies its own `playerHurt` -- so parry/roll timing is judged where the input is (the current stage-3 rule).
- Polish later (NETPLAY stage 6): a clock offset instead of receive time, short extrapolation on a dropped packet, a slim root-only packet.

## 4. Phone-first joining
- **No accounts.** A 4-letter ROOM CODE (`KJ-ABCD`), or a **QR** shown on the host's phone (encodes `https://korajin.pages.dev/?room=ABCD&coop=1`);
  the friend scans with the camera app and the game opens straight into the room. Both paths through `navGo`.
- Start screen: **PLAY TOGETHER** -> HOST (shows code + QR) / JOIN (type or scan). In-world path: section 7.
- The guest's save is NOT touched; progress belongs to the host's save. (Later: a guest keeps cosmetics.)

## 5. Camera
- **Each phone has its own camera**, centred on its own player -- no shared screen.
- **Leash:** in the open world, if the two are more than ~60 m apart (tunable), a soft arrow at the screen edge points to the partner; past
  ~120 m or in a different zone/cell for > 8 s, the guest gets a **WARP TO PARTNER** (a Jinra portal at the host's side, the art-directed
  entrance). Rooms/temples: a door the host enters pulls the guest in with the zone change (the zone is in every packet already).
- Cut-scenes: both phones play the host's cut-scene at once (event `cutscene start`), each from its own camera rig.

## 6. Gameplay
- **No death in co-op: REVIVE.** At 0 HP a player falls DOWN (the knock-down pose, a ring timer ~15 s); the partner holds INTERACT on them
  (`INTHOLD`, the existing ring) to revive at half HP. Both down = restart at the last shrine. Solo rules unchanged.
- **Shared kills:** a kill counts for both (XP/drops go to the host's save; drops are visible to both, picked by whoever touches first --
  host decides).
- **Co-op moves** (each its own sandbox later, whole-piece rule):
  - **Boost jump:** stand on the partner's cupped hands (interact hold near them) -> launched ~1.5 x a high jump. Opens HIGH routes built for two.
  - **Tether yank:** the GRAPPLE BOW hooked onto the partner -> a right flick DOWN yanks them to you (reuses the enemy-tether verbs).
  - **Combo finisher:** both striking the same enemy within ~0.4 s -> a joint finisher (a hit-stop, a shared slash FX, a guaranteed burst).
  - **Back-to-back:** both guarding within 2 m -> a 360 guard (arrows bounce off both).
- **Puzzles: two-player-optional, always solvable solo.** Two pressure plates that can also be held by a crate/statue; a two-sided lever
  solo-able by a timed run; the boost-jump ledge also reachable by a longer wall-run route. Rule: every co-op door has a solo key.
- **Difficulty:** enemy count +40% and HP +25% while a guest is in (host-side), so it does not become trivial.

### 6b. Projectile play between players (his idea, Nov 15)
- Players SHOOT DOWN or DEFLECT each other's arrows and rockets: the same send-back rules as against enemies (`deflectThreat` / `shotBlock` /
  `turretDeflect`, the Jinra glow + ball cam), host-authoritative (the host owns every projectile; a deflect is a request the host resolves).
- Players can PLACE small AUTO-TURRETS (the `TURRET` kinds, shrunk) whose rockets the other player can deflect -- a co-op drill and a versus toy.

## 7. The VILLAGE LINK -- a designed scene
- **Where:** the village square (the host's world). A ring of ~5 VILLAGER characters (the female character + four others with different body
  styles he'll model), each standing at a small Jinra-lit stone (a LINK STONE -- one shape = one meaning: MARKERS.md gets a row).
- **Host side:** Grumbo walks up to any villager and holds INTERACT: the villager nods, the link stone lights and a ROOM CODE + QR appear IN
  the world (carved light over the stone -- words live in the world, styled). The villagers turn to watch the road.
- **Guest side:** the friend opens the link on their phone (QR / code / start screen JOIN) -> they arrive at the village's art-directed
  entrance (the sky portal, flip, superhero slam) and see Grumbo waiting. They walk to the ring; each villager they approach does a small
  idle "pick me" beat; holding INTERACT on one = **CHARACTER SELECT** (the camera frames that villager, their name in-world, a hand-clasp
  with Grumbo and a jingle -- no menu screen). The guest now IS that villager.
- **From the start screen:** HOST/JOIN skips the walk -- the guest picks from the same 5 on a turntable and spawns at the host.
- **Bodies:** each villager is a humanoid rigged with ARP (the rig rule) on the hero's skeleton so the existing pose stream and every move
  work unchanged; until his models land, the guest uses Grumbo's body with a villager tint (stand-in).

## 8. Risks
1. **Enemy-state divergence** -- the guest's copy of an enemy drifts from the host's (clips, knock-downs, juggles). Mitigation: the host is the only
   simulator; the guest is a puppet of snapshots; one-shot events for anything dramatic.
2. **Phone CPU** -- the host simulates everything AND renders; a 100-fodder horde already walls a phone (HORDE.md). Co-op caps the horde lower (e.g. 40).
3. **Relay sleep / mobile networks** -- the free relay sleeps; mobile NATs; spotty data. Mitigation: option B; reconnect with resync; freeze not crash.
4. **Every system needs a NET id + events** -- ~25 enemy systems, puzzles, pickups. Do it incrementally behind the shared target list; a system
   with no NET support simply stays host-only-visible until wired (listed in a `coopgate` like `tgtgate`).
5. **Animation sets on villagers** -- a guest body that lacks a clip the move needs (wall run, katana). Mitigation: the hero skeleton for all
   villagers (retarget once), so the same clip library applies.
6. **Save / progress ownership** -- the guest's own save must never be overwritten by a co-op session.
7. **Cheating** -- not a concern for friends-only rooms; the host-authority model limits it anyway.

## 9. The MVP slice (the first build, once he approves)
**Two phones in the Combat Lab, both moving and fighting the SAME dummies.**
- Host = first in the room; guest = second (the relay already picks a host).
- Host streams 10 Hz enemy snapshots for the lab's `DUMMIES` (arena kinds + fodder) with `d.nid`; the guest hides its own simulation of them
  and draws puppets of the host's.
- Guest strikes -> `hit` intent with `nid` -> the host applies via `dummyBlow` -> `die` / `burst` events -> both phones play the same death.
- Enemies attack whoever is nearest (host or guest); the guest judges hits on its own body (stage-3 rule).
- Spawns from the lab panel are host-only (the guest's SPAWN is disabled with a short in-world hint).
- **DONE WHEN:** on two real phones, both see the same 10 fodder and 2 swordsmen, both can kill them, a kill on one phone is a kill on the
  other within ~250 ms, and 5 minutes of fighting shows no ghost enemies. Then: revive, then the village link scene, then the transport move (B).

## Build order after the MVP
1. Revive (no death in co-op). 2. Transport B (Cloudflare DO) + QR join. 3. The village link scene + character select (stand-in bodies).
4. Leash + warp-to-partner. 5. Puzzles/doors/pickups over events, zone by zone (a `coopgate`). 6. Co-op moves (boost jump first). 7. His
villager models (ARP) replacing the stand-ins.
