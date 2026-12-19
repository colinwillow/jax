# Cyanide · Neon District

Launch `/index.html?sb=neon01&go=1` for the prototype. Use `?sb=world1` for the original route.
The district floor is 480 × 480 m. The bridge, exit, gravity bodies and elevated arrival deck extend outside it.

## Playtest

1. From the drop pad, run across the broken bridge. Jump the 5 m gap. Step on the pink pressure plate inside the arch. The sign changes, the turbines accelerate and the shutter slides up. Destroy the orange cover. Follow the cyan chevrons up either side of the 9 m wall or blast through its orange center. Falling into the void resets you at the start.
2. Clear the spiders at the crossing. Their drain powers the two launchers at the base and top of the tower.
3. Follow the boulevard north and turn east to the base launcher. Alternatively, climb the eastern corner roof and jump east, east, north, north across alternating 5 m and 9 m alleys. Ride to the roof and step into the next launcher.
4. Find the cube node on the far face. Touch or shoot it. Find the newly powered launcher on top.
5. Traverse the sphere to its node. Power it to open the tower and enable the return flight.
6. Return to street level and clear the tower hive. Cross the stepping stones at the northeast corner. The five lit segments power the lift to a placeholder deck.

Record the first spot where steering, camera orientation or the next objective feels unclear. Can you see the next launcher when its power changes? How many attempts do the bridge and stepping stones take?

## Coordination

Codex owns the proposed level changes in `src/12s_neon01.js`, this document and `tools/neon01_smoke.mjs`. Shared integration touches `src/12s_world1.js` and the matching module lists in `index.html` and `src/PARTS.txt`. Coordinate edits to those files before merging. Keep controller, combat, gravity and character changes independent. No changes to the existing World 1 placement data are needed.

From the repository root run `bash tools/check.sh`. Serve with `python3 -m http.server 8000 --bind 127.0.0.1`. In another shell run `node tools/neon01_smoke.mjs` with Playwright Chromium available. The smoke test uses fixed camera views and explodes a charge in the wall, simulates pressure plate contact and injects beat signals to check launcher sequencing. The orange barricades and two entrance workshops use the city voxel system. Main roof routes and the large buildings are fixed structures. It places Cyan on the first lift, then uses forward and jump inputs for the crossing.

## Relay 01 · build 2303

[Gate model in isolation](neon01/model.jpg) · [Closed in game](neon01/closed.png) · [Open in game](neon01/open.png)

The model view uses a separate Three.js scene. The two gameplay frames use a fixed test camera with the HUD hidden. The test triggers an explosion at the brick infill before raising the shutter. The tram is scenery. The district is an experimental route separate from the production kit in WORLD1_KIT.md.


## Pulse Line · build 2308

Immediately past the breach, take the center lane. Stand on the first disc to ride up. The middle lift pauses for two seconds at each end of a seven-second cycle.

- **Cyan** means board. Run and jump across the 4.5 m gap.
- **Amber** means the lift is moving. Use the ride to line up with the last deck.
- **Pink** means jump again. Run to the lip, jump, then tap again near the apex to clear 8.5 m. The cannon drops you into the spider encounter.

The side lanes stay open. A missed jump leaves Cyan on the street, and the boarding lift returns when she steps away. For a touch test, check whether the color change is visible behind Cyan, how much time you have to start running, and whether you can spot the cannon before the second jump.

Run `node tools/neon01_layout.mjs` to check carry, release, return and collider synchronization at four simulation rates. The browser smoke test also checks the group's geometry cost. The moving decks share one instance transform buffer for the body and luminous trim. The launcher uses its own two meshes.

[Pulse Line in game, fixed test camera](neon01/pulse.png) · 4 meshes, 8,988 triangles including the cannon in the main pass. Device frame time remains unmeasured.
