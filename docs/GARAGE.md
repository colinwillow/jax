# The garage (design note)

**Built since:** the room (`docs/GARAGE_ROOM.md`) and the first five slots (antenna, front, rear, wheels, roof) for Cyan's and Kuro's car, `src/12zzzd_carparts.js`. Not built: parts as loot, rarity, guns on cars, the other cars.

How the cars drive today, and what is untested: `docs/DRIVING.md`.

Colin's idea: fully customisable cars like Rocket League. Paint jobs, banners, antennas, front and back parts, wheels, guns and arms drop as loot; a garage fits them. Later a two-person car: one drives, one shoots.

**One part, one row of data.** Slot, model or build function, which cars it fits, rarity, colour options, and a folded and an open pose, as the hero car's parts already have (`docs/HERO_CARS.md`). A saved car is a list of part ids plus a paint id. A part never changes the collider or the handling, so a race stays fair.

**The mounts.** Every car needs the same named points in its own frame. Today they are spread over the code:

| Slot | What uses it now | Where |
|---|---|---|
| back | race banner; Mammoth's shield | `BNR.at` (12zzq), hero car parts |
| rear deck | the 4x4's minigun arm | `MGA.base` (12zzr) |
| wheels | each car's wheel; the hover jets sit in the hubs | `V.wheels`, 12zzb |
| exhaust | boost flames | `D.pipe` (12zv) |
| front | Mammoth's tusks, Kuro's radiator | hero car parts |
| roof, antenna, sides | built into the bodies, no mount yet | |

First step: one table `VEHD.<car>.mounts` with a position, a direction and a largest size for each slot, and have the banner and the arm read it. One item per slot: a banner and a shield can't share the back.

**Keeping it cheap.** Fitted parts are merged into one mesh on one shared picture when the car is put together, so a full car stays within a few draws of today's. Only parts that move (guns, wheels) stay separate.

**Two in a car.** The minigun arm already takes its aim and trigger from outside the driving, so a second player's crosshair could feed it. It needs a second seat, a gunner camera, and the gunner's aim sent over the network.

**To decide:** does a part belong to a car or fit any car; is loot only looks, or do guns differ; what happens to a hero's own parts when someone else drives.
