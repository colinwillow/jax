# TERRITORY WORLD: a city that never resets (Colin, Dec 14 2026)

Status: PLAN only, no game code yet. Colin: *"blends third person shooter mobile and kind of Clash of Clans. I think it would be super cool. Let's do it."*

## 1. The loop (read aloud)

The city is one big board that never resets, cut into blocks. You jack in from the Construct, pick a block on the map and drop in. Every block
belongs to someone: a machine faction, or another player. To take it, you clear its hives, and the moment the last one dies the block turns
YOUR colour and flies your flag. Then you make it yours: worker bots repair it and build your own hives, and those hives spawn enemies in
your colour that defend it while you're gone. When you log off your block stays, and anyone can come and fight your defences to take it,
just like raiding a base. You score for kills, for hives you take, for building your base, and for every hour you hold it. There are no
rounds and no end: the map just keeps changing colour. Later, the players vote on the rules.

## 2. How it works (the agreed architecture)

- **Saved state, not a live simulation.** The world is rows in Supabase. A block only "runs" while someone is in it: the phone loads its row,
  builds the block from the normal city generator, plays it exactly like today, then sends the result back.
- **Nobody home = fight the AI.** Raiding an offline owner means fighting their hives and enemies, run on your phone, recoloured to their colour.
- **Two players in the same block** share the fight through today's online rooms (the relay + co-op zones). One room per block.
- **Workers and hive building catch up from elapsed time** when someone next loads the block. No server tick, no scheduler.
- **The phone never writes a table directly.** Every change is a server function that checks it first (the pattern `cos_run_end` and
  `cos_buy` already use in `supabase/schema.sql`). Only the public publishable key the client already ships is used.

## 3. What it reuses (files checked)

| need | what exists | where |
|---|---|---|
| A **block** | The LANDMARK CELL: 5×5 chunks = 160 m, one guaranteed hive set piece near its centre, built early. A block = one cell, id `rx,rz` = `lmCell(cx, cz)`. Districts (SKATE / FLYER / SKYLINE / WORKS) are already planned per cell, so each block has a feel. | `src/01_world.js` LMG / `lmCell`; `docs/CITY_DISTRICTS.md` §1-2 |
| The **city itself** | Chunks are built from their coordinates (seeded `rng`), so every phone builds the same block. Nothing about the buildings needs saving, only what changed. | `src/02_mega.js genChunk` |
| **Hives** to clear | Walker / flyer / pipe bases, roster caps, generators; a sector's memory (`HIVE.mem['c<cx>,<cz>']`: dead hubs, open beacon, crystal taken). That memory is exactly what a block's row stores. | `src/05d_hive.js`, `docs/HIVES.md` |
| **Colour factions** | One live hue turn on every enemy and hive (`enemyTint`, ENT presets YELLOW / GREEN / CYAN), the minimap colours follow (`entHive`). A block's defenders = today's enemies tinted to the owner's hue. | `src/03d_faction.js` |
| **Sector beacons** | Arm / dome / safe zone: the natural "base set up" action and the offline shield's look. | `src/05o_secbeacon.js` |
| **Jack-in point** | The Construct's gate + pads, each pad with a tiny hologram of its destination. A TERRITORY pad shows the board as a hologram; walk on it, pick a block. | `src/05za_construct.js` (pads, ~line 1918), `docs/CONSTRUCT.md` |
| **Map** | Minimap + big map (`bigOpen`), chunk tiles, player colours (`mapPeerCol`). Blocks get an owner-colour fill and border. | `src/11b_map.js` |
| **P2P online** | Cloudflare relay, one Durable Object per room, 12 per room; co-op ZONES (each phone runs its own zone's enemies), host authority for hives. | `server/worker.js` (MODES), `src/11_net.js`, `docs/COOP.md` |
| **Accounts** | Supabase anonymous guest at launch, later linked to Google / Apple / email; player TAG (`CYN-4K7Q`). Owner = the auth user id. | `src/03f_account.js`, `docs/SUPABASE.md` |
| **Server-checked results** | `cos_run_start` stamps a start time on the server; `cos_run_end` bounds what the phone claims by elapsed minutes and daily caps. Territory uses the same trick. | `supabase/schema.sql` (~lines 596-710) |

## 4. Data model

All tables: row-level security ON, players can READ (the board is public) and can NEVER insert / update / delete. Every write is a
`security definer` function, one transaction each, as the signed-in player.

| table | fields |
|---|---|
| `ter_world` (shards) | `id`, `name`, `size_x`, `size_z` (in blocks), `origin_rx`, `origin_rz`, `open` |
| `ter_region` (one per block) | `world`, `rx`, `rz` (pk together), `owner` (auth user id, null = AI), `faction` (AI faction id when no owner), `hue` (0-360), `flag` (flag id), `hives` jsonb (each hive: `id`, `kind`, `hp`, `max`, `built_at`), `buildings` jsonb (damage per landmark piece, later), `workers` int, `shield_until`, `captured_at`, `updated_at`, `ver` int (bumped on every write, for "who got there first") |
| `ter_entry` | `id`, `user`, `world`, `rx`, `rz`, `started_at` (server time), `ended_at`, `ver_seen`, `result` jsonb: one per drop-in, like `runs` |
| `ter_player` | `user`, `hue`, `flag`, `points`, `blocks_held`, `hives_taken`, `kills`, `last_seen` |
| `ter_log` | `id`, `world`, `rx`, `rz`, `user`, `kind` (take / build / raid / defend), `at`, `data`: the audit trail and the "your block was taken" feed |
| `ter_faction` | `id`, `name`, `hue`: the seeded AI factions |
| later `ter_vote`, `ter_rule` | rule changes, ballots (slice 7) |

**Server functions and what each checks:**
- `ter_load(world, rx, rz)`: applies the CATCH-UP (below) and returns the row. Read-only for the player, but it writes the caught-up state, so
  everyone sees the same numbers.
- `ter_enter(world, rx, rz)`: stamps a server start time, returns an entry id + the row's `ver`. Limit: a few entries a minute per player.
- `ter_take(entry, hives_killed, kills)`: the claim. It checks: the entry is the caller's and still open; **enough real time passed**
  (at least `take_min_s` since `ter_enter`, plus a per-hive minimum); the hive ids exist in that block's row and their count is what the
  rule needs; the block isn't shielded; `ver` still matches (else "someone got there first"); kills ≤ a rate per minute; a cap on takes per
  hour per player. Then it sets the owner, hue, flag, `captured_at`, a short new-owner shield, logs it and adds points.
- later `ter_build` (spend for workers / a hive, checks the owner and the cost), `ter_raid_end` (damage to an offline owner's hives,
  bounded by time), `ter_defend` (live defence result).
- Tuning lives in one row (`ter_rules`, like `earn_rules`): `take_need`, `take_min_s`, shield hours, worker rates, caps. No code to retune.

**Catch-up (no server tick):** on load, with `dt` = now - `updated_at`: each damaged hive gains `workers × repair_rate × dt` hp up to its max;
a new hive appears every `build_s / workers` seconds up to the block's cap; then `updated_at` = now. One SQL function does it, so every phone
gets the same answer. The game never has to be running for a block to grow.

**What it can't fully stop:** the phone plays the fight, so a hacked phone could lie about killing hives. The server makes lying slow and
capped (time, rate and count limits, one block at a time, the log to spot and roll back cheaters), not impossible. That's the same deal the
XP system already makes.

## 5. FIRST SLICE: 20 blocks, owned online (one build, small)

Scope: the board exists, blocks have owners, you can take one, and its colour shows. No workers, no defending hives yet, no raids of players.

- **The board**: a 5 × 4 grid of landmark cells next to the city spawn (the spawn's own cell stays neutral HOME and is never owned).
  One `ter_world` row + 20 `ter_region` rows, seeded by the schema file: every block starts owned by one of 3 AI factions
  (e.g. YELLOW / GREEN / the default pink-purple), each with the hue its enemies already wear via `enemyTint`.
- **Drop in**: TERRITORY is a switch for now (perf panel + `?ter=1`); later the Construct pad. Walking into a block calls `ter_enter`;
  the block's hives and enemies take its owner's tint.
- **Take it**: the block's landmark hive + `take_need` (start: 2) other hive sectors in that cell destroyed → `ter_take`. Success: a
  colour BURST from the landmark, a toast "BLOCK 3,-1 IS YOURS", and the block turns your hue.
- **Your colour on the block**: the cell's street neon edges + glow accents, and a light column / flag pylon at the landmark, shift to the
  owner's hue. (A hue uniform per cell, the same patch idea as `03d_faction.js`; no new materials per block.)
- **Simple map**: the big map fills each block with its owner's colour + a border; the Construct gets a flat hologram of the 20 blocks
  (owner colours, your blocks outlined) on its pad.
- **Server**: the 5 tables above (no vote tables), `ter_load` / `ter_enter` / `ter_take`, RLS on. Colin runs the schema once (steps in `docs/SUPABASE.md`).
- Offline / no account: the switch shows "TERRITORY NEEDS ONLINE" and the city plays as today.

**DONE WHEN**
- [ ] Schema run once in Supabase, success row reads `territory ready: 20 blocks, 3 factions`; Table Editor shows RLS on for every `ter_` table.
- [ ] From the browser console, a direct insert / update to `ter_region` is REFUSED (only the functions can write).
- [ ] Clearing a block's hives on the phone turns it your colour; reloading the game (or another phone) shows it still yours.
- [ ] A second phone (another guest) sees your colour on the big map and the Construct hologram within one load.
- [ ] `ter_take` refuses: a claim 10 s after entering; a claim on a shielded block; a claim whose `ver` is stale (two players at once: only the first wins).
- [ ] The block's hives and enemies wear the owner's tint; your own blocks' street neon is your hue.
- [ ] Switch OFF = today's city, unchanged. `bash tools/check.sh --boot` passes; Chunks ms and draws within today's budget (frames + numbers posted).

## 6. Later slices (in order, one build each)

1. **Workers**: buy worker bots for a block you own (`ter_build`); they're visible walking about (the helper bot / robugs bodies,
   `05w_helperbot.js`, `05p_robugs.js`) and repair damaged blocks + hives. Effect is the CATCH-UP on load.
2. **Your own hives defend**: workers build hives (existing base styles) in your colour up to a cap; their enemies wear your tint and
   fight whoever comes in. Arming a sector beacon = "base set up" (a points bonus, and the shield's dome look).
3. **Offline raids**: drop into a player's block while they're away and fight their AI defences, Clash of Clans style. Damage is sent with
   `ter_raid_end`, bounded by time. They get a log line: "CYN-4K7Q TOOK BLOCK 2,0". Offline protection: a shield after any loss, and an
   owner's first block can't be taken while they've been offline under N hours.
4. **Live shared fights**: two or more players in one block join the same relay room (`TER-<world>-<rx>-<rz>`, a new `ter` mode in
   `server/worker.js`), co-op zones split the enemies, the host phone sends the result. Defender online = they can jack in and fight back.
5. **Points + leaderboard**: kills, hives taken, base set up, time held (server counts hours from `captured_at`), shown on a Construct board.
6. **Flags + block textures**: pick / earn a flag (cosmetics pipeline, `03e_cosmetic.js`); power-ups that reskin your block's facades
   (block styles / accent atlas), saved as a style id on the row.
7. **Voting ("democracy")**: players propose a rule change from a list of `ter_rules` knobs (shield hours, take_need, worker speed...),
   everyone votes for a week, the winner is applied by a server function.

Throughout: **an empty world at launch** is solved by AI factions owning everything (and slowly retaking unvisited blocks).
**Griefing / losing your town overnight**: shields after a loss, a newbie zone near HOME, decay only of workers (never ownership) after
long absence. **Scale**: `ter_world` is a shard; when one fills, open another and put new players there.

## 7. Open questions for Colin

1. **Block size**: one block = one landmark cell (160 m, about a 1-2 minute fight), or smaller (a 2×2-chunk block)?
2. **Taking it**: the landmark hive + 2 other hives, or every hive in the block?
3. **Guests**: can an anonymous guest own blocks, or must you SAVE your account (Google / Apple / email) first?
4. **Your colour**: you pick any hue (except Cyan, which is hers), or teams / clans pick it?
5. **Losing it overnight**: how long is the shield after you lose or take a block (we suggest 8 hours)?
6. **Where it lives**: a new TERRITORY pad in the Construct, or is this what the city's free roam becomes?
