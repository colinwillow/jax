# Jet model spec (for Colin's jet model, Dec 6 2026)

Status: SPEC ONLY. No jet flight code exists yet. When the model lands, a worker builds flight in a sandbox first (`?sb=jet`), then the main game (air vehicles, docs/GRINDS.md "VEHICLES"). Same conventions as docs/BIKE_MODEL_SPEC.md, so the swap is quick.

## Budget
- **About 5,000 quads (~10k triangles)**; hard ceiling about **7,500 quads (~15k triangles)**.
- Spend the polygons on the SILHOUETTE: nose, canopy, wings, intakes, engines. Panel lines, rivets and small detail go in the texture.
- **Far version (optional but wanted):** a second, simple mesh of about 1,000 quads, named `*_far` (e.g. `Body_far`), for distance and other players' jets. If there isn't one, we'll decimate a copy (static, so that's allowed once the mesh is welded).
- Textures 1-2K, never 4K. One or two materials if possible (each material is a draw call). Draco is fine. Keep the GLB under ~10 MB.

## Scale / axes
- GLB, 1 unit = 1 m, **Y up, nose facing +Z**. **+X is the jet's LEFT.**
- Origin at the centre of mass (roughly mid-fuselage, at wing height). Real size is fine (a small fighter is ~12-15 m long; a stylised one can be smaller); scale gets tuned in code.
- Weld the mesh (no split vertices / triangle soup), especially if it came from Tripo.

## Separate nodes (named exactly, any case; leave out what the design doesn't have)
- **Body**: everything that doesn't move. ONE mesh if possible (2-3 at most).
- **Canopy**: pivot on its hinge (rear for an up-tilting canopy); opens about its local X.
- **NozzleL / NozzleR** (or one **Nozzle**): engine exhausts, pivot at the base; they can vector (tilt) for VTOL / hover.
- **ThrusterL / ThrusterR** (optional): swivelling lift fans or pods, pivot on the swivel axis.
- **AileronL / AileronR**, **ElevatorL / ElevatorR**, **Rudder** (optional): control surfaces, pivot along their hinge line, local X along the hinge. Flapping these is what makes it feel alive.
- **GearFront / GearL / GearR** (optional): landing gear, pivot at the top where it folds; it retracts by rotating.

## Empties (positions only)
- **Seat**: where her hips sit in the cockpit (she rides visible under the canopy).
- **Eye**: cockpit camera position (first person / close chase).
- **ExhaustL / ExhaustR** (or **Exhaust**): the centre of each nozzle outlet, pointing backwards (-Z); the afterburner flame and trail come off these.
- **WingTipL / WingTipR**: wingtip vapour trails / contrails.
- **GunL / GunR**: muzzle points for its guns (shots + muzzle flash).
- **Lights** (optional): **NavL** (red, left tip), **NavR** (green, right tip), **Beacon** (top).
- Optional **Hardpoint1..N**: under-wing missile / bomb spots.

## Materials
- Glowing strips, engine rings and cockpit screens on a separate material named "glow" (or containing "glow"): kept unlit + bright, bloom. Glow colours stay in the house palette (cyan energy, magenta shell).
- Canopy glass on its own material named "glass" (transparent, tinted).
- Everything else normal PBR. Rigid: no skinning / bones.

## If it can't be split
- It works as a single mesh, but nothing moves (no canopy, flaps, gear or vectoring); the flight still works.

## Checklist before sending
1. Nose on +Z, Y up, metres, origin at the centre of mass.
2. Welded; quad count about 5,000 (under ~7,500).
3. Moving parts as separate named nodes with pivots on their hinges.
4. The empties above (at least Seat, Exhaust, WingTips).
5. A "glow" material and a "glass" material.
6. Optional: the ~1,000-quad far version.
