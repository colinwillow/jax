# Water that answers

Colin, on the rambler in the track's flooded dip: "when the car goes in these deeper puddles there's no reaction, it doesn't warp up or wave or do anything. We need some sort of water interaction / collider."

Code: `src/12zk_water.js`. Switch: VEHICLES/ROADS > WATER REACTION. Debug: `JAX.water`.

## The calls

- `waterHeightAt(x, z)`: the surface's height there now, waves included, or `null` on dry ground.
- `waterDepthAt(x, z)`: metres, 0 = dry.
- `waterDeepAt(x, z)`: metres, but 0 for puddles too: only the lake and the flooded dip.
- `waterPush(x, z, radius, force)`: push it down (force in m/s; minus = up). Safe on dry ground.
- `waterSplash(x, z, power)`: a push plus thrown sheets and the sound, power 0 to 1.5.

They read the road at her height (a bridge crosses over the dip), so ask near her or her car. A push more than 60 m away is ignored.

## How it works

- One small height field (60 x 60 cells of 34 cm on a phone, 88 x 88 elsewhere) lies round whoever is in water. Wave speed comes from the real depth; dry cells bounce waves back. It sleeps when the water is flat.
- Every puddle, kerb film and pool reads it through the surface kit's `srfBend` (`12zs_surface.js`). The lake's plane also moves: a fine patch of the same material follows the field.
- The lake now measures its depth to the road where the road dips under it. That gives the shallow, broken edge.
- Spray is one instanced draw with its own shader, the only new program.
- Cars lose speed and bob by depth. The tyres' own grip is not changed.
