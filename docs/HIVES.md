# HIVES -- enemy bases (Colin, Dec 2 2026)

Every enemy kind gets its OWN style of base, with its own way to kill it.

## Shared rules (all bases)
- **Roster cap:** a base keeps N of its enemies alive (flyers ~3-4; each kind its own number). Kill one and the base spits out a
  replacement. Fighting the guys alone is endless -- you have to kill the base.
- **You see every spawn** come out of the base.
- **Coloured lines** show the system: conduits run from a base to its generators in the base's colour. They are not always next
  to it -- they run off, turn, turn again, elbow DOWN into the ground. You follow the lines to find what powers it.
- Destroyed base = that kind never comes from it again (sector memory, online host authority).

## Base styles (spitballed -- one built and refined at a time)
1. **WALKER base (ground)** -- an armoured shell with a DOOR. The door opens, a walker steps out, the door shuts.
   The shell can't be hurt. While the door is open you can see a PLASMA CORE / target at the back: throw a grenade in, or
   put enough shots / rockets inside, and it blows. Timing the door is the skill. No generators needed.
2. **FLYER base (air)** -- floats in the air (hovering, maybe on thrusters). Its own kill method, TBD.
3. **ROOFTOP base** -- sits on a building; shoot out the building's blocks and the base falls and smashes on the ground.
4. **BURIED generator** -- follow a base's conduit line to an elbow going into the ground: a FALSE FLOOR of blocks. Jump above
   it, shoot the blocks out, and the generator is underneath; destroy it.
5. **Generator-shielded base** (built, 574): a spawn pipe with a ring shield, one ring per generator.

## Built
- **HER OWN hive** (the ball she throws, unfolds by itself, 3 flyers for her side): docs/HIVE_BALL.md (also the WASP TOWER and the LITTLE WALKER).
- **Roster cap** (build 575): `HIVE.roster = { flyer: 3, wasp: 4, golem: 3 }` -- a base keeps that many of its own alive, replacing each kill after
  a short build (2-3.5 s, the visible pop-out); endless while it stands, never again once it dies.
- **WALKER base** (build 575): `?sb=hive` east of her start; in the world every walker-kind sector gets one (no generators). Door cycle: shut 4-6 s ->
  the tell (amber lamps blink + a hiss, 1.1 s) -> open 1.9 s (a walker steps out if the roster has room) -> shut. The shell ricochets everything; a hit
  INSIDE the chamber (through the open door) or a blast inside (grenade / rocket, even after the door shuts on it) hurts the plasma core: a grenade
  inside kills it (14), a blast at the open doorway takes half. Then a big fire explosion, the door + roof flung, no more walkers.

- **Routed lines + BURIED generators** (build 577): a buried generator sits inside a MOUND of breakable blocks (walls + a dark false-floor lid; the
  ground can't be dug, so the pit is built up) -- shots break blocks before they can reach it: open it up (shoot / slam / blast), then destroy it.
  Its line leaves the base, runs out on pylons, takes 1-3 grid turns, climbs over the mound and elbows down into the lid; every line is in its base's
  colour, pulsing to the base. Sandbox: the NW generator (2 turns); world: half the ground-level generators of a pipe base are buried.

- **FLYER base** (build 580): a pod hovering 12 m up (jetpack / high wall-run), bobbing, drifting, turning, on 4 THRUSTERS (flickering plumes, flame
  licks, a hum); flyers drop out of its belly iris (roster 3). The hull ricochets; each thruster has 8 hp (a shrinking HP ring, a white flash when hit;
  blasts / stuck grenades hurt it) -- shot out, it bursts and the base lists toward it and sinks 1.6 m. All four out = it tumbles down and crashes
  (big fire explosion + after-blasts, debris, flames; hurts her if she is under it), the crystal pops out of the wreck. A THRUSTERS n / 4 bar while near.
  Sandbox: over the plaza south-west of the pipe base; world: every flyer-kind sector (instead of the pipe).
- **SPIDERS = FODDER** (build 748, Colin: "you can have these guys spawning like crazy... it's the WASPS that are annoying"): spider (walker) bases
  are ~35% of sectors plus a spider-only roll on chunks without a sector (SPB.extra .3); the core has SPB.hp 30 (~3 grenades inside). The door only
  starts its cycle when the base has room (SPB.cap 6 alive) and an open door ALWAYS releases one (no refill delay; wasps keep theirs); shut 1.6-2.8 s.
  Spiders on patrol seek the nearest building face within 10 m and climb it to the roof; the jump-hover now fires (exitT bug) and idles more often.
  Perf ENEMIES: SPIDER BASES x (new chunks), SPIDER SPAWN x. Debug: JAX.hive.climb(n).

## Build order
1. Roster cap for all bases (replace on death).
2. WALKER base (door + core).
3. Conduit routing with turns / elbows + a buried generator under breakable false-floor blocks.
4. ROOFTOP base that falls when its building is shot out.
5. FLYER floating base.

## Enemy ideas (Colin, Dec 2 evening) -- queued, one at a time
- **Spider walker** (his model, build 582): 6 legs (4 if simpler; he may make a lower-poly model).
  1. Ground gait (in progress).
  2. **Walks up walls / buildings** (feet plant on any surface normal, body follows).
  3. **Shot off a wall:** it falls, **curls into a ball**, rolls (at her), **unfolds** and shoots -- droideka-style.
     May become its own enemy rather than this one.
  4. **Jumping spider:** hops, then a brief **jet burst** from ONE jet on its underside pointing straight down
     (a few seconds of hovering hop, steering a little), then lands. Not flying -- a jetpack hop.

- **SPIDER BASE FALSE BOTTOM** (builds 848 / 8xx): the hut stands on an unbreakable 3 m brick mound (a stair down from the door); a 3.5 m x 3 m pit under a
  flush lid holds the treasure; the base blows -> the lid shatters in, the crate glows at the bottom, a jump pad in the back corner throws her out through the
  doorway. FUTURE (Colin): the pit is the ENTRANCE to an UNDERGROUND TUNNEL SYSTEM found with the goggles' x-ray / heat view -- keep the pit walls free for a doorway.

The wasps themselves, theirs and the tower's: docs/WASPS.md
