# Deploy motion: how real things unfold

Colin's rule (Dec 17): **a scale-up is not a transform.** Nothing in a deployable, or in the helper robot, grows from small to big. Every piece is at its real size from the first frame. It reaches its place by moving: hinges, telescoping, slides on rails, rotating panels, folding arms.

These principles come from real deployable hardware and from the deploy animations that read best in games. Each one is followed by what it means for our rigs (`src/05zk_deploy.js`: one keyframed rig per device, every piece on its own pivot and timing).

## What the real hardware teaches

**Lunar lander legs (Apollo LM, Chang'e, Intuitive Machines).** Each leg is folded up against the descent stage and held by a pin. The pin is pyro-cut or released, and the leg swings out on one big hinge, driven by a spring or damper. Then the strut **locks**: a latch drops into place, and the leg is a rigid triangle.
- Principle: *one big hinge per member, then a visible lock.* The swing is quick. The lock is a hard stop with a tiny rebound.

**Satellite solar arrays (ISS, Hubble, communication sats).** The panels are stacked flat, like a closed book. A hold-down releases, and they open in a **concertina / accordion**: each hinge has its own spring, but a closed cable loop (a "synchronizing" cable) ties neighbouring hinges together so all the panels open in step. Big arrays such as the ISS wings extend on a telescoping or coilable **mast**: a lattice boom that comes out of a canister one bay at a time.
- Principle: *chains of identical hinges, each one slightly behind its parent.* The motion runs down the chain like a wave.
- *Booms telescope out in sections.* Each section stops and latches before the next one moves.

**James Webb sunshield and mirror.** Webb took about two weeks, in roughly 50 major steps, each one confirmed before the next: pallets fold down, two booms telescope out, five membranes are tensioned one after another, the secondary mirror tripod swings forward, the two side mirror wings rotate 90° and latch.
- Principle: *strict staging.* One subsystem at a time, each step finished and locked before the next.
- *Big moves first, fine moves last.* The structure opens first, then the delicate parts.

**Mars rovers (Sojourner, Spirit/Opportunity, Curiosity, Perseverance).** Spirit and Opportunity came out of a tetrahedral lander whose petals opened like a flower. Curiosity and Perseverance were lowered on the sky crane with their wheels and rocker-bogies folded under the body; the suspension swung down and **clicked** into place before touchdown. The mast then rose in two motions, a hinge up and then a pan, and the cameras woke up.
- Principle: *petals hinge outward from a central core.*
- *A rising mast is hinge, then turn, then "eyes on".*
- Lights and sensors come alive only *after* the structure is set.

## What folding patterns teach

**Origami / Miura-ori.** The Miura fold collapses a sheet into a tiny stack. The whole sheet opens with **one** motion, because every crease is coupled to the others. It was used on the Space Flyer Unit's solar array (1995). Panels never stretch; they only rotate about creases.
- Principle: *rigid panels, motion only at the creases.* A panel is never scaled. It turns about its own edge.
- *Coupled panels move together.* One driver, many followers, all on the same curve with small offsets.

**Rigid-panel deployables (umbrella, camera iris, telescopic antenna, folding stock).** An umbrella is a ring of struts on a sliding collar: the collar slides up the shaft, and the ribs rotate out. An iris is a ring of blades all turning about their own pins. A telescopic antenna is nested tubes, each one stopped by a lip.
- Principle: *one slide drives a ring of rotations* (collar plus ribs).
- *Nesting.* A packed form hides the next stage inside the previous one.

## What game and film deploys teach

**Shooter turrets and drones (TF2 sentry building, Overwatch turrets, Destiny / Halo deployables, Titanfall titans).**
- The device lands as a **closed case**.
- A beat follows: a light blinks or a latch pops.
- Then the case opens in **three to five readable stages**, each with its own sound. The silhouette changes completely by the end: low and boxy becomes tall and spiky.
- The weapon comes **last**, and it moves the most: a spin up, barrels sliding out, a sight lighting.

**Transformers (the films, and Bumblebee).** A transform is readable when it **overlaps** a few large moves (a rotate, a slide) with many tiny ones (panels flipping, small gears turning). It never shows one piece at a time on a timer, and never everything at once.
- The big moves carry the shape; the small ones carry the "machine" feel.
- Motion holds on the *key poses*, then snaps to the next one.

## The principles we build with

1. **Real size, always.** No scale channel exists in the rig. A piece that should look bigger is a nested set that telescopes out, or panels that unfold.
2. **The packed form is a case.** It is a compact, believable block whose outer panels are real parts of the deployed shape: lids become decks, side walls become feet.
3. **Stage it.** Three to six stages, roughly:
   - **release:** latches, a light
   - **open:** the case panels
   - **plant:** feet and outriggers
   - **rise:** mast and telescopes
   - **arm:** the head, pods and barrels
   - **wake:** lights in sequence, a spin, steam

   Big structural moves come early; small, fast, detailed ones come late.
4. **Hinge chains.** A child panel is hinged on its parent's edge and starts a little after it (offset about 0.06–0.15 s). The motion reads as a wave running down the chain.
5. **Telescoping.** Nested sections; each starts when the one before it is about 60 % out. Every section ends with a lock.
6. **Latch-and-lock beats.** Every member ends against a hard stop: a small overshoot (5–10 %, the "back" ease), a settle, a **click or clank**, and a spark or a puff of steam at the joint. The lock is what sells the weight.
7. **Timing offsets.** Identical parts never move in perfect unison. Each sibling is 0.03–0.08 s behind the last: the four feet go one, two, three, four.
8. **Ease by mass.**
   - Heavy members (legs, masts): slow start, quick finish, a short settle.
   - Light ones (fins, antennas, sights): fast, with more overshoot.
   - Motors (spins, rings): spin up and spin down; they never start at full speed.
9. **Light last.** The lights come on *after* the part they sit on has locked, in a sequence that travels along the device (feet, then mast, then head). A dead device first, then it wakes up.
10. **The sound of each lock.** A rising servo whirr under every move, the pitch following the speed. A metal clank for big locks, a high click for small ones, a hiss of steam for pressurised parts. The pitch climbs over the stages, so the sound alone tells you how far it has got.
11. **Folding up is the same motion, reversed and a little quicker.** The wake runs first in reverse (lights off), then the arm, the rise and the open, and the case shuts last with one solid clank.
12. **Collision on the final shape.** Solid boxes are added when the device locks and removed when it starts to fold.

## Applied: the helper robot

The robot's summon used to scale him from 0.2 up to 1.0. That broke rule 1. Redone: in his packed form his limbs are tucked and his body panels closed round him, at his real size, on her palm. He unpacks through his own joints: the shell panels swing out, the arms unfold at shoulder and elbow, the thruster drops, the head lifts and the face lights last. Folding away runs the same motion in reverse. The old grow stays on a switch for comparison.

## SPIDER MODEL SWAP (Dec 18: Colin is making our own attack spider)

The deployed spider runs on states that a rigged model can take over without touching the motion code (05zm). `spAnim(B)` names the clip to play:

| state | when | the model's clip |
|---|---|---|
| `ball` | thrown, rolling, stuck, settling (B.st fly / roll / stick / settle / wait) | curled ball (a still pose, or a slow roll) |
| `unfold` | the build (B.st build; R.t runs 0..R.T) | curl -> open, scrubbed by R.t / R.T |
| `walk` / `idle` | live on a surface (spWalk; B.U = the surface normal, B.F = forward) | walk cycle, its speed from B.vel; idle |
| `crouch` / `jet` | the jet hop (B.jet.st) | crouch, then legs tucked + the belly jet |
| `fall` | its support went (B.falling) | legs out, flailing |

The swap: a `SPMODEL` loader (one glb, one skinned mesh, his materials self-lit through glowPatch like the heroes) builds `R.root` instead of dpSpider; the walk keeps
its surface frame and its foot IK targets (`R.legs[i].w`) if the rig has leg bones, else it plays the clips. The jet hop (SPJ: gap / stuck triggers, the arc,
landing on whatever surface it meets) and the targets (spTarget / depHit) stay as they are. One model, one material = ~1-2 draws (today: 6 after the merge).
