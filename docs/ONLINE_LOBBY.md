# ONLINE LOBBY + LOADING (Colin, Dec 6 2026)

Status: sections 1-2 are IDEAS, not built; section 3 (MATCH BY INPUT) is BUILT; section 4 (RANK / LEVEL) is a PLAN for Colin. Colin: "We don't necessarily need to build all this right now." Design and build when he says go.

## 1. The waiting room (the menu side)
- A fun, good-looking waiting room for online matches. Today it is a plain "finding" panel.
- ROTATING LOADING SCREENS for online: one painted screen per hero (Colin will make them), plus some action shots. They rotate, so it isn't always the same hero.

## 2. The physical waiting room (in the world)
- Like Rocket League: while a match isn't ready, you're already IN the arena, running around, doing flips, trying moves. Nobody has team colours yet.
- Where: a small sandbox room, or the actual city / level of the match, held behind an imposed barrier: the beacon DOME force field.
- When the match starts:
  - colour BURSTS on (team / player colours fade in on everyone);
  - the force field DISINTEGRATES;
  - everyone runs out.

## Notes for when it's built
- It goes through the same city / level data path as the match (EVERYTHING BUILDS ON EVERYTHING), not a standalone scene.
- It fits the co-op room flow (docs/COOP.md): room / finding screens, then the physical waiting area, then the start burst.
- Every switch goes in the perf panel.

## Naming (same message)
The heroine is called **CYAN**. The game stays **CYANIDE**.

## 3. MATCH BY INPUT (Colin, Dec 19; BUILT, src/11_net.js NETIN + server/worker.js)
A perf-panel switch, **ONLINE > MATCH BY INPUT, default OFF**. Colin tests a phone against his own browser on keyboard / gamepad, so mixing must stay possible.
- **Input type** = what she is ACTUALLY played with: the last real input wins.
  - A touch is TOUCH.
  - A gamepad button or a stick past 0.55 is GAMEPAD.
  - A key or the mouse is KEYBOARD+MOUSE.
  - The first guess, before any input, comes from the screen (coarse pointer only = TOUCH).
  - It is told to the room in `hi` and again in an `inp` event whenever it changes.
- **A room's input** = the STRICTEST of its humans: KEYBOARD+MOUSE > GAMEPAD > TOUCH.
  - Friends who join by code or invite are a party and play together whatever they hold.
  - If that room is public, it counts as its most precise input.
- **The ticket:** QUICK MATCH carries `inp` (mine) and `mi` (my switch).
  - When the finder OR the room's host has the switch ON, only the SAME input matches. When both are OFF, anything matches, as before.
  - Robits relay: in the lobby room's `ad` events (the host announces its room's input).
  - Cloudflare relay: in `/mm/announce` and `/mm/claim` (the worker filters; its answer carries `inpOk: 1`).
  - **The Cloudflare relay needs a redeploy for this: `node tools/relaydeploy.mjs`.** Until then a finder with the switch ON gets no claimed match and hosts its own (the chip says why).
- **Bots still fill the empty slots** (unchanged).
- **Shown:**
  - The chip in a room: `INPUT KBM (room KBM: KBM TCH)` (mine, the room's, everyone's) and `MATCH BY INPUT` when the switch is ON.
  - While QUICK MATCH looks: `[TOUCH only]` and the open matches seen with their input (`-- not your input` on the ones it can't join).
  - A perf button, **ONLINE: MATCH LIST** (Cloudflare): the live public matches with mode, players and input.
- **Test:** `node tools/matchintest.mjs`. It runs a local robits-protocol relay (`tools/matchin_relay.py`, needs the python `websockets` module) and 4 pages:
  - A = KBM / ON hosts;
  - B = TOUCH / ON must not join A, and hosts;
  - C = KBM / ON joins A;
  - D = TOUCH / OFF is refused by A (input-matched) and joins B.
  - Result: PASS, with bots filling the empty slots.
- **Not yet:** a party *searching* QUICK MATCH together (today QUICK MATCH leaves the room first). When that is built, the party's ticket = its strictest input.

## 4. RANK / LEVEL: the plan (Dec 19; DESIGN ONLY, Colin decides before it's built)
Two jobs: (a) skill-based matchmaking (new players meet bots and other new players; the better you do, the harder your matches) and (b) unlocks.
**These are two different numbers on purpose.** A number that can go DOWN is wrong for unlocks (you'd lose things), and a number that only goes UP is wrong for matchmaking (it says how long you've played, not how good you are).

### 4.1 The two numbers
| | **LEVEL** (visible) | **SKILL** (hidden) |
|---|---|---|
| What | how much you've played + done | how good you are, right now |
| Goes | only up | up and down |
| Earned by | XP from runs (it already exists: `player_xp`, `cos_run_end`, the `earn_rules` curve), + a win bonus, + first win of the day | match RESULTS vs who you played |
| Used for | UNLOCKS + bragging (the badge on your name) | MATCHMAKING only |
| Shown | always (number + XP bar on the score screen) | never as a number; optionally later as a coarse **RANK TIER** (BRONZE, SILVER, GOLD, CYAN, CYANIDE) after 10 placement matches |

- **LEVEL = the current XP level**. It's already built and server-checked. Nothing new to earn it; it just gets more uses (4.4).
- **SKILL** = a small Glicko-style rating per player, per family: **VERSUS** (ffa4 / 1v1 / 2v2 / 3v3) and **CO-OP** (co-op / zombies).
  - Each player has `mu` (the estimate, starts at 1000) and `sigma` (how unsure, starts at 350; it shrinks as you play).
  - **Earned and lost:** after a match, each human's `mu` moves by how they placed vs what was EXPECTED from everyone's `mu`.
    - Versus: a team win/loss and the KO / down share.
    - Co-op: rounds survived and the wave reached, vs the wave expected for that skill.
  - Beating stronger players moves it more; losing to much weaker ones costs more. Big `sigma` = big moves, so new players find their level in ~10 matches.
  - Bots count as opponents with the `mu` of their difficulty (easy 700, medium 950, hard 1200, insane 1450), so bot matches move skill too, a little (half weight).
  - Leaving a match early counts as a loss. A match under 60 s, or with only bots and no humans on the other side in versus, moves `sigma` only.
  - `sigma` creeps back up slowly after 2+ weeks away (you may have got rusty), so the next matches re-place you.

### 4.2 Where it's stored (Supabase, docs/SUPABASE.md)
- New table `player_skill (user_id, family, mu real, sigma real, games int, wins int, updated_at)`. Primary key (user_id, family); row-level security; players can READ their own row only.
- **Written only by the server**, never by the phone. A function `mm_result(match_code, family, results jsonb)` is called by the match HOST at the end. `results` = each player's id, team, place, KOs, downs, minutes.
  - The server checks it: every id was in a run started for that match (`cos_run_start` already stamps runs); one result per match; plausible numbers.
  - It updates `mu` / `sigma` for everyone in one transaction.
  - A host can lie about a guest. So for versus, every human phone also sends its own view (`mm_result_vote`), and the server applies the result only when the host's version matches the majority. If not, it's thrown away (sigma only).
- `earn_rules` gets the tuning: `sk_start`, `sk_sigma0`, `sk_k`, `sk_bot_mu` per difficulty, `sk_bot_weight`.
- A guest (not signed in) gets a session-only skill (kept on the phone) and is treated as NEW (`mu` 1000, `sigma` 350).

### 4.3 How matchmaking uses it (a small player base)
- The ticket gets `sk` (`mu`, rounded to 25) and `new` (fewer than 10 games). The host's room announces its room skill = the average `mu` of its humans, and its spread.
- **The range widens with the wait:**
  - 0 to 5 s: rooms within ±150 of my `mu`;
  - 5 to 15 s: ±300;
  - 15 to 25 s: ±500;
  - after 25 s: anything in my mode and input (MATCH BY INPUT still applies).
  - With very few players online, the wait mostly ends in "host my own + bots", which is fine: a bot match is a real match.
- **New players** (`new`) only get rooms that are new-ish (room skill ≤ 1100) until their 10th game. Otherwise they host with bots.
- **Bots are tuned to the room's skill** (12_bots already has easy / medium / hard / insane):
  - room skill < 850 → easy;
  - < 1050 → medium;
  - < 1300 → hard;
  - else insane.
  - Between tiers it blends the numbers (react, err, track) instead of jumping. A strong player hosting alone gets hard bots; a new player gets easy ones.
- **Where it runs:**
  - Cloudflare: in the worker's `/mm/claim`, which already picks the best room. It adds the `sk` window from the wait time the client sends (`waited` s), then scores rooms by "fullest first, then closest skill".
  - Robits: the same rule in the client's pick from the lobby ads.
- **Parties:** a party's `sk` = its highest member's `mu` (like input: the strictest), so a strong friend can't carry new friends into new-player rooms.

### 4.4 What LEVEL unlocks (a first list for Colin to cut or change)
- **Modes:** co-op from the start; 1v1 / 2v2 / ffa4 from level 2 (after one tutorial-ish co-op run); 3v3 + zombies from level 5; ranked tier display from level 10 + 10 placement matches.
- **Heroes:** CYAN from the start; one more hero every few levels (or for scrap in the shop, as now).
- **Guns / gear in the drop tables:** the loot pickups in a run can include a gun only from its unlock level (pistol / uzi / rifle at 1; shotgun / arc at 3; flamethrower / water jet at 5; rpg / seeker at 8; minigun at 12). In a versus match everyone uses the same table, so there's no pay-to-win.
- **Cosmetics:** level-up crates (already built), title tags at 10 / 25 / 50, a name colour at 20 / 40.
- **Skill unlocks nothing.** It only picks opponents, so there's no reason to tank it.

### 4.5 With MATCH BY INPUT
- Input is a HARD filter (only the same input when it is ON); skill is a SOFT one (widens with the wait). So the order is: mode, then input, then skill window, then fullest.
- Skill is kept per family, not per input. Later, if the data shows touch players' results differ a lot from keyboard players', it can be split per input (`player_skill` gets an `inp` column) without changing the rest.
- If MATCH BY INPUT is ON and the pool for my input is tiny, the skill window opens faster (×2 speed), because a fair-input match with bots beats a long wait.

### 4.6 Build order (when Colin says go)
1. `player_skill` + `mm_result` (+ votes) in schema.sql; the host sends results at match end.
2. Bot difficulty from room skill (useful even before skill matchmaking: a strong player gets harder bots).
3. `sk` + `waited` in the ticket; the widening window in the worker + the robits pick.
4. LEVEL gates for modes and guns.
5. The rank tier badge (optional).
