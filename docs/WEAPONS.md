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
  - **AUTO** (default): hold = fire at its rate (2.4 / s), like the other guns. The touch hold-to-aim / release-to-fire no longer applies to the launcher.
  - **PRESS-RELEASE**: as before (hold aims, the lift fires once at the reticle's lock).
  - **LOCK**:
    - Hold on a target inside a small cone (0.18 rad, out to 60 m); a ring closes over 0.5 s with rising beeps, then a high lock tone.
    - Let go with a full lock: ONE homing rocket. It aims at a point jittered up to ~0.55 m round the target and bends at most **HOMING TURN** (default 2.2 rad/s). It goes off within 1.1 m and lives 3 s.
    - A sharp strafe or a dodge can shake it: it is not a guaranteed hit.
    - Let go without a full lock: a straight dumb-fire.
    - Targets: robots / golems / hubs (the seekers' list) + bots + hostile versus heroes.
- **ROCKET SPEED** (perf, `jax.rktv`, 20-90): 45 m/s by default with a small motor (+25 % / s). 15 m now takes ~0.32 s (was 26 m/s with +90 % / s: ~0.47 s).
- Blast radius 2.3 m and damage are unchanged. The vertical assist vs robots and the full assist vs heroes are unchanged.

## 4. Next builds

1. Tuning + assist multipliers (build 1019).
2. Slingshot bomb mode (test toggle, perf **BOMB: SLINGSHOT / CLASSIC**).
3. The arc gun (build 1029): one-handed, 0.7 dmg, 5 shots / s, slow glowing rounds (42 m/s, ~46 m) that BEND toward the nearest target in a 0.55 rad cone at up to 6.5 rad/s. The bend is its aim help (assist multiplier 0). Rare tier on the beacons, in the drops, its own rack slot.
