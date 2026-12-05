# Motorcycle model spec (for Colin's new bike model, Dec 5 2026)

From the motorcycle worker. Built to this, the swap is quick and everything keeps working: wheel spin, fork steer, lean, wheelies, flips, the loop, her IK hands + feet.

## Scale / axes
- GLB, 1 unit = 1 m, Y up, bike facing +Z. Origin on the ground, midway between the two tyre contact points.
- Real size ~2.1 m long, axles ~1.44 m apart (any size works; wheelbase + wheel radius are read off the model). Draco is fine.

## Separate nodes (named exactly, any case)
- **Body**: everything that doesn't move. Ideally ONE mesh (2-3 at most) for draw calls.
- **WheelRear**: pivot at the axle centre, spins about its own X.
- **Fork**: steering assembly (fork legs, triple clamp, handlebar, headlight housing, front fender). Pivot on the steering head, local Y along the steering axis (raked, top tilted back). An upright pivot is OK; rake is added in code.
- **WheelFront**: CHILD of Fork, pivot at the front axle, spins about local X.

## Empties (positions only; +X is the bike's LEFT when it faces +Z)
- **Seat**: where her hips sit, on the seat surface.
- **PegL / PegR**: foot pegs.
- **GripL / GripR**: grip centres, children of Fork.
- **TailL / TailR**: the two ends of the tail light (speed streaks come off these).
- **HeadLamp**: headlight lens centre, child of Fork, facing +Z.
- Optional **Kickstand**: for the parked lean side.

## Materials
- Glowing strips on a separate material named "glow" (or containing "glow"): kept unlit + bright, bloom.
- Everything else normal PBR. Textures 1-2K max. No skinning / bones: rigid vehicle.

## If it can't be split
- Works as a single mesh, but wheels won't spin and bars won't steer (the procedural wheels + fork stay instead).

## Main game
- Today the bike spawns only in ?sb=bike. Putting it in the main game is its own pass (spawn spot or summon, respawn, city chunk collisions already work). The model swap and the main-game pass are independent.
