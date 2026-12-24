# THE BATTLEGROUND ONLINE: four players, each with a ride, robots and a mother hive

Read from the code and measured on Dec 24 (build 3181). The newest state is at the end ("BUILDS").

## 1. WHAT ONLINE PLAY IS TODAY

**The line.** A WebSocket to our own relay (`server/worker.js`, Cloudflare, one Durable Object per room code). It passes each message to everybody else in the room and adds the sender's id. It knows nothing of the game.
Limits: 12 per room, **60 messages a second per player (a burst of 120; more are dropped without a word)**, 24,000 bytes a message (more = thrown out), 90 s of silence = out.
Lost packets never lose a message, they hold up everything behind them (0.2 s and more): bad internet = the others freeze, then catch up. Supabase carries accounts and saves, not the play.

**Getting together.** A code (`CY-XXXX`, `?room=`), an invite link, or a quick match through the relay's match list. That list takes ffa4, 1v1, 2v2, 3v3, zombies, coop. A new name in it needs a server deploy.

**Who decides what**

| What | Who |
|---|---|
| each player's body, health, shots | that player's phone: 15 poses a second (all bones), shots as events |
| a hit on a player | the shooter's phone sees it, the victim's phone takes the damage |
| match clock, scores, places, the round | the host, twice a second |
| the match's bots | the host, 10 poses a second per bot, as if they were players |
| co-op enemies (old robots, walkers, the like) | the phone they are nearest to, 10 a second, handed over when it moves on |
| who is host | the one who opened the room, then the longest in it: every phone works it out alike, so when the host goes the next one is host at once |

**How many.** ffa4 = 4, 3v3 = 6; bots fill the empty places and give one up when a person comes. Somebody who reloads gets back in within 3 hours.

**Drawing the others.** 0.13 s behind, between the two poses around that moment. Poses are stamped when they ARRIVE, so a shaky line shakes the motion.

**The cars.** Only a hero's own car (12zzzj): where it is, folded / out / blown up, its parts and paint.

## 2. MEASURED (two browsers, this machine, our real relay code in `tools/netrelay.mjs`)

| | messages a second out | bytes a second out |
|---|---|---|
| a player, small hero (Cyan base), 12 poses/s reached | 15 | 11,600 |
| a player, Kuro (more bones, more gear), 12 poses/s reached | 17 | 19,400 |
| the same at the full 15 poses | about 18-20 | 14,500 / 24,400 |
| **a host with three bots (ffa4)** | **43 at 30 frames/s; 50 and more at 60** | 33,400 |

- One pose is 970 bytes (Cyan base) to 1,630 (Kuro). In a full match every phone takes in three of those streams.
- **The host is nearly at the relay's limit before a single robot is sent.** Shots, robots and chips on top would be dropped silently. So: everything a phone has to say in one frame goes out as one message.
- Only local: the environment these tests run in may not reach the real relay. Cloudflare's own delay, phones and mobile internet are NOT measured.

## 3. WHAT IS MISSING FOR THE BATTLEGROUND

1. **Cars:** any ride but the hero's own; steering, hover form, boost; damage, parts off; shooting somebody else's car; a turn that is as late as the position; a parked car more than 60 m off; three others' cars on a small phone (the limit is two).
2. **Mother mode has nothing online:** chips, buying, throwing, the robots and both mothers live on one phone, and it knows two sides, not four.
3. **The match list** has no "battle". A private code works without a server change.
4. **The end:** the result is a line of text in the status chip.

## 4. THE PLAN

- One message a frame per phone; the sender's own clock in it; each phone is drawn as late as its line needs, no later.
- Each player owns their ride. Another phone shows a car that breaks (12zzv) in its place; hits on it are sent to the owner, the owner's word counts.
- The host owns robots, chips and mothers. The robots go out as ONE packed swarm message, a few times a second; buys, throws and hits are asked of the host. Host gone = the next one takes over from the last swarm it saw.

## 5. TESTING

`tools/netplay.mjs <dir> <how many> '<query>'` keeps 1 to 4 browsers in one room and runs what is dropped into `<dir>`; `tools/netrelay.mjs` is the relay with a bad line in front (`/ctl?delay=75&jit=15&loss=.03` = 150 ms from phone to phone, 3 % lost each way) and a counter per socket (`/stat`).

## THE SAME ON EVERY SCREEN: cars and drivers on the fun track (`?sb=roads&fun=1`)
Checked with two browsers, the same car, the same camera, the same moment (`tools/netplay.mjs`). [x] = compared in a pair of pictures or by numbers. [ ] = not compared yet.
- [x] which car, its place, height on its springs, steering, wheels turning
- [x] paint: colours + patterns per zone, on the body and the wheels
- [x] bought parts: antenna + flag, bull bar, lamps, speaker, star wheels
- [x] ink lines, mirrors, antenna (others' cars switch to the coarse shape from 16 m, 8 m in a race; hers never does)
- [x] steering wheel, scarf / skull / flag in the wind (the wind is not frame for frame the same)
- [x] hover form, its jets, how far it is unfolded
- [x] boost flames
- [x] the power-up on its mast (kind, unfolding, turning, kick), its rockets, its mines
- [x] pieces bent and off, blow-up, comeback (the loose pieces fly their own way on each phone)
- [x] the driver: seat, outfit
- [ ] armour change in mid game, tricks in the air (seen by position only), tyre marks + smoke + spray (built, not compared), engine sound of others (not built)

## THE RACE (`src/15l_netrace.js`)
- **The host runs the rivals and decides.** Everybody drives their own car and says how far they are; the host sends the order four times a second and the table. All times count on the host's clock (ping), so the countdown and GO fall together.
- **Boxes:** person 1 to 4 get the two back rows; rivals fill to six cars. Two people = 4 rivals, four people = 2.
- **Start:** everybody stopped in their own pink box, or 12 s after the first one. Who misses it drives along, not in the race, and gets in next time.
- **Finish:** own time when over the line; the table fills as the others come in. It closes 60 s after the first.
- **Rematch:** RACE AGAIN puts you in your box; same rule as the start.
- **Leaving:** a racer's row goes. The host leaves: the next one takes over with the rivals where they were.
- **Shared:** pick-ups taken, health of the hives on the road, stompers in step, mines go off under other people's cars.
- **For a lobby or garage:** `NRC.S` (seat, racers, st), `NRC.my` my box, `NRB` the four boxes, `frcAgain()` = me into my box. When every phone has called it, the count starts by itself.

## RACE ONLINE (`src/15o_raceonline.js`, Dec 24)
PLAY > RACE > WITH: **RIVALS** (alone), **ONLINE** (whoever is there), **FRIENDS** (a room to share).
- **Online**: START asks the match list (mode `race`) for an open race and loads that race's track; none open = a new public one. The page: `...&race=1&online=1`, or `&match=CODE&pub=1` when the list named one.
- **The track is the room code's first letter**: F = FUN TRACK, P = THE PEAK (`RCO.key`). Q = CUBE RACE, L = CITY LAP. No other room starts with these. No server field needed.
- **CUBE RACE and CITY LAP** (`src/15t_racetwo.js`): the same lobby, list, clock and table. The rivals are numbers on the lap (`l`, `u`), run by whoever runs the race and sent 8 times a second (`rv`); other phones let them run in between and are corrected. `JAX.racetwo`: `fix` = the biggest correction in metres, `snap` = jumps over 20 m.
- **The door**: 18 s, at least 8 more when somebody comes in, up to 28 while the list says somebody is on the way (`held`), 3 when four are ready, 50 at most. START starts at once. Then rivals fill the grid to six.
- **A running race takes nobody in** (it tells the list 0 free). Who arrives too late gets a race of their own. In a friends' room they stand at the side and are in the next one.
- Two who open a race at the same moment find each other: whoever is alone looks at the list every 3 s and moves to the other.
- **The end**: who is in stands at the side of the road and sees the table fill; the podium comes for everybody at once, each phone puts its own car and hero on it. AGAIN counts 30 s down, then everybody is taken along to the next one.
- **Friends** (`src/15s_racefriends.js`): FRIENDS is one of three big buttons on top of the RACE page. It shows the room's code big (the same for the whole visit, so it can be sent before START), SHARE and JOIN. The race garage has the same choice in its WITH tab. Whoever is first in the room, host or friend, has START; who comes in is called out.
- Four letters or a link; the host presses START. The code typed in the menu's JOIN opens the right track.
- **No server** within 12 s: the same race alone.
- Who runs the race keeps it until they leave (`nrcHostId`), even if a player with an older place comes back.
- The same five rivals on every phone; one in the same kind of car as a player gives up its place first.
- For the race garage: `nrcPlate(on)`, `NRC.S.plate`, `NCR.hide`. Debug: `JAX.raceonline.stat()`.
- Tests: `ROOM=- node tools/netplay.mjs <dir> 2 'sb=roads&fun=1&race=1&online=1'`.

## THE TWO RECORDS (what travels about a player)
- **The ride** (`hl`): the text of `rideRec` (docs/RIDE_RECORD.md), any ride with parts + paint. `cntRide` reads it. Breaking cars are built from it (15j); the rambler, and rides without a showroom model where cars don't break, are the record's own copy. BIG LUG does not travel. A race's rivals are stock cars on every phone: they used to wear this phone's own paint and parts.
- **The hero** (`ho` + `ua`, `src/15m_herolook.js`): `heroRec()` = `["1", hero, {slot: piece}, [torso, arms, legs, feet], armour paint]`, up to 1500 characters, on a change + every 45th pose. `heroRead` checks every word. Only CYAN / BASE has clothes + armour to pick; other heroes are their id. Her copy wears the real clothes and grows the real armour with its steps; an empty look = the default dress. One more dressed player: about +1 draw (+ shadow) and up to 14k triangles with the armour on.
- Weak: under an armour mix this phone does not wear, cloth may show through a plate (a shoe in the light boots). Armour pieces shot off her are not shared. The 4x4's tyres on other phones are the plain ones that can come off.

## BUILDS

**Build "Cars and the race online" (Dec 24).** 15i one message a frame + the sender's clock; 15j everybody's own ride; 15k its fine things; 15l the race.
- All tests LOCAL: headless browsers against our real relay code on one machine (this machine may not reach the real service). Slow frames (4 to 8 a second when drawing).
- Two people, 75 ms each way, 3 % of packets sent again 250 ms later: two laps, order, times and table the same on both; rematch; host leaves in mid race = the other goes on. Host 18 messages and 16 kB a second, guest 19 and 9 kB; the relay's limit is 60. Nothing dropped.
- Four people + 2 rivals start one race. LOW, upright, on the grid: 114 to 142 draws, 158 to 223k triangles (measured before others' cars in a race were told to go coarse earlier; two people + 4 rivals after that: up to 120 draws, 184k).
- Not checked: real phones, the real service, a third or fourth person's finish, bikes in the race, co-op rooms, `?sb=mother` with the new parts, cities without breaking cars.
- A trap: `netSend` wrappers under 15i are skipped by packets. Fields of a pose go in through `cntOut`.

**Build "The two records" (Dec 24).** Rides travel as the ride record, CYAN / BASE as the hero record; rivals are stock cars everywhere; no more pale see-through shape of other players behind walls.
- Compared in paired pictures (LOCAL): buggy, 4x4, rambler, gun buggy painted; an outfit, armour full / step 2 / off, a mix of three sets with paint; her in the driver's seat; watcher with the same and with another hero. Two dressed players + 4 rivals: up to 139 draws, 207k triangles.
- Traps for tests: `BCULL.on = false; HIRES.on = false` before a camera of your own (a body out of the real picture is on no layer); never let a `renderer.render` hook throw (the loop stops for good); wait until she SITS before `frcAgain()`.

**Build "RACE ONLINE" (Dec 24).** LOCAL, against our real server code: two strangers opening a race at once end up in one; race, table, podium, rematch; the host leaves in the race; friends by code; the old host comes back late; the menu's three ways; no server = alone. NOT checked: the real server, real phones, three or four people, THE PEAK online, a whole lap driven by hand (the finish was set by the test).

**Build "RACE ONLINE: lighter" (Dec 24).** Only the nearest other car is drawn fine in an online race (`FRY.one`, 15l), none while they wait on the grid (`FRY.low`, 15o): one car close by is 25k triangles. The clock at the door starts when the loading screen is gone. The page's own parked buggy leaves the grid. No rival with a player's name. The waiting camera stands beside the start lamps. LOCAL: three people with 150 ms delay and 3 % loss, four people on THE PEAK: one table, one podium, 0 errors. Triangles, the highest seen: fun track 219k waiting (alone), 226k racing (three people); THE PEAK 168k.

**Build "FRIENDS big" (Dec 24).** LOCAL: the friend opens the link before the host is there, both see each other in under a second, START, both race. The page upright and sideways, the garage's tab. NOT checked: JOIN typed on a real phone, SHARE's own window on a real phone.

**Build "CUBE RACE + CITY LAP online" (Dec 24).** LOCAL, two people on each: waiting, count, GO, the same order and times, podium together; on the cube also a rematch and RACE ALONE while the other goes on. NOT checked: a whole lap driven (the finish was set by the test), two cars over an edge of the cube, a fall with somebody watching, three or four people there, a bad line there. Triangles: city 195k to 256k in the race (up to 313k in the waiting view), cube 212k to 274k: over the budget, and near it alone too.

## THE RING ONLINE (`src/15u_ringonline.js`): real people in the race garage
- FUN TRACK with FRIENDS or ONLINE starts in the race garage (`&rg=1`). Everybody picks in their own bay, a plate says who is there; NEXT drives out onto the one plate where the others stand with their hero, clothes, ride, parts and paint.
- **A place in the room = a place in the ring = a box on the grid**, on every phone (`RGO.map`). Empty places stay open; when the door shuts (START, or ONLINE 25 s after the first one is out) the rivals drive out, and whoever still picks goes with what they have.
- **The way up** runs on the host's clock (`NRC.S.plate`), the lamps wait for its end (`NRC.arr`). Who comes later goes straight to the grid and is in the next race. RACE AGAIN needs no garage.
- **No server for 12 s**, or ALONE: the same garage goes on with rivals.
- In the garage's own code it is `RG.net` (null = solo): `go`, `T`, `box`, `car`, `front`. Said as event `rg`: `pick`, `h`, `out`. Debug: `JAX.ringonline.stat()`.
- **Checked, LOCAL only (Dec 24):** two and three people from the bay to GO, START while others still pick, who comes during the race, ALONE from the plate, no answer from the server, the garage without a room. NOT checked: four people, a bad line, sideways, leaving while the ring rises, the host leaving in the garage, somebody's bought parts and clothes on the copies, real phones. Triangles upright: 57k to 113k waiting below, 195k to 211k on the way up.
