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

## The body (`B`)
`pos` (feet), `vel`, `yaw`, `grounded`, `hp` (0..HP.max), `down` (s until respawn), `team`, `k` / `d` (KOs / downs), `w` (weapon), `name`, `rec` (hero), `root` (the drawn group).
It moves with the player's numbers (RUN, GRAV, JUMPV, FLIPV, MV) and collides through the player's own `moveAxis(ax, d, body)`.

## For the match code (11_net)
- `botMatch(n, { teams, youTeam })`: run `n` bots on THIS phone (the host). `teams[i]` = bot i's team; the local player's team is `youTeam`. Same team = allies (no damage). `botMatch(null)` gives the count back to the perf panel (offline only).
- To stream a bot like a player, send its drawn pose from `B.root` / `B.m` (the same skeleton as a hero; `netBones(B.m)`), exactly like `netSendPose` does for `model`.
- Hits: `botHurt(B, dmg, dir, by, kind)` (kind `bullet` / `melee` / `blast`); a guest's hit on a host bot arrives as an intent -> call this on the host.
- Score: `BOT.youK / BOT.youD`, each `B.k / B.d`.
- Skill: `botMatch(n, { diff })` or `botDiff(d)`, d = 'easy' | 'medium' | 'hard' | 'insane' (REALLY HARD); the host sets it in a match. Offline: the perf panel's BOT SKILL.
