# BOT PLAYERS (src/12_bots.js)

A bot is a player with a brain instead of thumbs: a BODY driven by an INPUT FRAME.

## The input frame (what a brain writes each frame, `B.I`)
| field | meaning |
|---|---|
| `move` (Vector2) | the stick: x = right, y = forward, length <= 1, in the frame of `camYaw` |
| `camYaw` | where its camera looks (radians, 0 = +Z, the game's convention) |
| `aimPitch` | up/down aim (radians, + = up) |
| `aim` | holding the aim (faces the aim, legs strafe, chest turns onto it) |
| `fire` | trigger held (the gun's own rate) |
| `jump` | one press: a jump; a second in the air: the double-jump flip (cleared when used) |
| `jet` | jetpack held (thrust while airborne with fuel) |
| `melee`, `swap`, `nade`, `roll` | reserved (step 2+) |

## The shared frame (online handshake)
`{ move: [x, y], aim: [x, y, z], fire, melee, jump, roll, swap, nade, jet }` -- move = stick in the frame of aim's heading; aim = world direction; `jet` = jetpack held (added: the body needs it). Wall runs need no flag: the body runs up a tall wall it hits at speed after a jump-in (the brain triggers it).
- `bodyStep(B, frame, dt)`: runs one BOT body from a frame (physics, collision, kick, look, gun, tag). The local human stays on 10 update().
- `botFrame(B)`: the frame its brain produced this tick, in that shape.
- `botRemote(B, true)`: turn its brain off when frames come from elsewhere (botsTick then leaves it alone: you call bodyStep every frame).

## The body (`B`)
`pos` (feet), `vel`, `yaw`, `grounded`, `hp` (0..HP.max), `down` (s until respawn), `team`, `k` / `d` (KOs / downs), `w` (weapon), `name`, `rec` (hero), `root` (the drawn group).
It moves with the player's numbers (RUN, GRAV, JUMPV, FLIPV, MV) and collides through the player's own `moveAxis(ax, d, body)`.

## Teams + zombies (step 4)
- Offline: perf panel BOT MODE = FREE-FOR-ALL / TEAMS (you + the first bot(s) vs the rest: 1 bot = 1v1, 3 bots = 2v2) / CO-OP (every bot on your side vs the enemies).
- Allies never hurt each other (bullets, blade, blasts), share sightings (TEAM INTEL: the others remember a callout for 2 s), and with nothing to fight ESCORT you (4-9 m off).
- `BOT.pve` (CO-OP / zombies): the enemies are the targets (seen from 48 m, up to 6 considered); with none in sight the bots go after any within ~26 m of you (a leash).
- For the enemy / zombie code: `botBodies()` = every live bot body (`pos`, `vel`, `team`); hurt one with `botHurt(B, dmg, dir, null, 'melee' | 'bullet' | 'blast')`. Enemies do not chase bots yet (they target her only) -- that hook is the enemy code's to call.

## For the match code (11_net)
- `botMatch(n, { teams, youTeam, diff, pve, spawn })`: run `n` bots on THIS phone (the host). `teams[i]` = bot i's team; the local player's team is `youTeam`. Same team = allies (no damage). `pve: true` = zombies (bots fight the waves with you). `spawn(B)` -> `[x, y, z]` = your team-side spawn point for that bot. `botMatch(null)` gives everything back to the perf panel (offline only).
- To stream a bot like a player, send its drawn pose from `B.root` / `B.m` (the same skeleton as a hero; `netBones(B.m)`), exactly like `netSendPose` does for `model`.
- Hits: `botHurt(B, dmg, dir, by, kind)` (kind `bullet` / `melee` / `blast`); a guest's hit on a host bot arrives as an intent -> call this on the host.
- Score: `BOT.youK / BOT.youD`, each `B.k / B.d`.
- Skill: `botMatch(n, { diff })` or `botDiff(d)`, d = 'easy' | 'medium' | 'hard' | 'insane' (REALLY HARD); the host sets it in a match. Offline: the perf panel's BOT SKILL.

## Online hooks inside 12_bots (keep them when editing)
- `botCands` ends with `netBotCands(B, out)` (remote humans as targets); `botFire` calls `netShot(from, dir, GN)` (other phones see bot shots).
- 11_net relies on these staying stable: `botMatch(n, { teams, youTeam })`, `botHurt`, `BOT.lastBy`, `B.i`, `B.d`, `B.k`, `B.gunKind`.
