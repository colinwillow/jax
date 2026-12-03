# SHAFTS — going vertical DOWN (design, sandbox `?sb=shaft`)

His idea: "shafts literally 15–50 feet deep... completely black down in the tube... turn on your x-ray goggles to see the perimeter of the tube... break it and drop down... at the end there's a generator you have to break... 'where's the last one?' — it's buried underground."

## The hard fact: the world has no underground

The flat world stands on one plane at y = 0. The ground mesh, `groundUnder`, bullets (`p.y <= 0` = ground), debris, enemies and the fall rescue (y < −20) all assume nothing exists below it. The voxel grid (02b) is a separate floating cube planet with its own gravity, not a subsurface.

So a shaft is built **the other way round**: the SURFACE is raised. A plateau of unbreakable painted mass (STATIC boxes, like the Sump's rim) stands 20 m tall. The shaft is cut down through it, and the chamber sits at the real ground. From the plateau top it is a 20 m drop into the dark, and nothing below y = 0 is needed. In the city a shaft would sit in a raised block: a mesa, an arcology podium, a rooftop.

## Placement

- **Plateau:** 40 × 40 m, 20 m tall (≈ 65 ft), its top a walkable surface.
- **Shaft:** 6 × 6 m, from the top (y 20) down to the chamber ceiling (y 7), 13 m of tube.
- **Plug:** a breakable cap of the city's own blocks over the shaft mouth.
  - Its cells are anchored (ANCHSID), so a shot takes one block and the rest stay.
  - Blow a hole and you drop. It regrows like any block.
- **Chamber:** 16 × 16 m, 7 m tall, at the bottom (y 0–7), holding the generator.
- **Depth range for the city later:** a 5–15 m tube, so plateaus of 10–22 m.

## Camera inside: TOP-DOWN (picked)

- Inside the shaft column or the chamber, the camera hangs **above her on the shaft's axis**, about 9 m up (capped just above the mouth), looking down the tube.
- Falling reads as dropping away from the camera.
- In the chamber the camera sits inside the plateau mass above the ceiling. Box faces only render from outside, so that mass is see-through from within, which gives a free **cutaway** of the room. No extra pass.
- A side cutaway would need a clip plane on every material (a recompile). Top-down needs none.

## Darkness

- **Goggles off:** the inside is truly BLACK. A full-screen black quad (drawn last, over everything, so even HDR neon is swallowed) comes up whenever the camera is inside the plateau's chamber or tube. Even the generator's glow is swallowed.
- **Goggles on:** that quad is off. The echo-scan pulse lights the tube and chamber walls as contour lines as it passes, the generator shows as its x-ray model, and its wire runs up to the heart.
- From the plateau top with the goggles on, you see the plug, the tube and the generator through the ground, which is how you find a buried one.

## Falling and getting out

- **Fall:** normal gravity. About a 20 m drop takes ~1.2 s and plays the high landing. The jet hover / boot jets work as anywhere, so a careful player can slow the drop.
- **Out:** an **aimed jump pad** on the chamber floor under the shaft, off its centre so a fall doesn't land on it. It throws her straight up the tube, then across onto the plateau top (the aimed-pad system from the Spire). The jetpack also works.
- Wall-running up the tube is possible on the STATIC walls but isn't relied on.

## The generator chamber

- A real hive generator (hubMake) on the chamber floor.
- Its sector's heart (beacon) stands on the plateau top, so the base above is powered from below.
- Kill the generator and its wire goes dark. This is the "where's the last one?" generator.

## Colliders

- The plateau is 8 STATIC boxes (4 around the tube from y 7–20, 4 around the chamber from y 0–7), so collision, ground lookups, wall-runs and the high landing all work unchanged.
- The plug is cells.
- The chamber floor is the real ground (y 0).

## Goggles link table

- The buried generator → heart wire comes from the hive registering through `gogLink` (10c), cyan. It's routed down from the generator, along the street grid underground, up into the beacon.
- A later puzzle can add its own coloured rows (`gogLink('gate:7', from, to, 'red', () => gen.alive)`).

## Not yet

- **No shafts in the city** until he signs off on the sandbox.
- **City placement plan:** 1–2 per hive sector, inside a raised podium. The generator goes in the chamber, and the 4th generator of a 4-generator sector is the buried one.
