# THE BATTLEGROUND ONLINE: four players, each with a ride, robots and a mother hive

Battles: section 3. Races: "BUILDS" at the end. Sections 1 and 2 describe the line itself (Dec 24, build 3181).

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

## 3. BATTLES WITH FRIENDS: WHERE IT STANDS (handover)

| Mode | Code | People | Owner | Compared to the end, bad line |
|---|---|---|---|---|
| MOTHER MATCH | M, C = THE SHIFTYARD (`&chg=1`) | 2 | 16n | yes, both maps |
| BATTLEGROUND, four homes | B | 2 to 4, bots fill up | 16n + 16q | 2 and 3 people |
| LONGWAVE | W | 2 to 4, bots fill up | 16n + 16q | 2, 3 and 4 people |
| THE PIT | T | 2 | 16u | yes |

F P Q L are the race's letters. Compared = Mothers, chips, robots by kind, winner, places, end card. All of it LOCAL: headless browsers, our real relay code, 75 ms each way, jitter 15, 3 % lost.

**Bytes** (kB/s, sends / receives): two people about 10 / 6 for the owner, the reverse for the guest. Four on LONGWAVE: a guest 2.6 / 12 to 13.5, the owner 7 / 8 (24 robots). With three or more, whoever has nobody within 70 m sends every second pose (`NPZ.far`, 16m).

LONGWAVE with four homes, Dec 24, local, no bad line; kB/s and messages a second (limit 60 sent). These pages reached 11 to 12 poses a second; at the full 15 the poses cost about a third more.

| Who is there | a guest sends | a guest gets | the owner sends | the owner gets |
|---|---|---|---|---|
| 4 people apart, 16 robots | 2.6 / 7 | 11.2 / 26 | 5.6 / 12 | 8.2 / 21 |
| 4 people within 8 m, 20 robots | 4.8 / 13 | 19.5 / 43 | 9.2 / 16 | 15.0 / 40 |
| 3 people + 1 rival, apart, 32 robots | 3.5 / 9 | 13.9 / 27 | 9.9 / 18 | 7.3 / 19 |
| the same within 9 m | 4.8 / 13 | 17.9 / 32 | 12.5 / 19 | 10.1 / 26 |
| 2 people + 2 rivals within 9 m | 4.7 / 12 | 15.1 / 23 | 14.7 / 23 | 4.9 / 12 |

Nothing dropped, biggest message 1.9 kB. The worst case for a phone is four friends in one place, not the rivals.

**The match list is live** (Colin's go, Dec 24): the server knows 'mother', 'battle' and 'pit', and `QBT.live` is true.

**Open:**
- Never seen on a real phone or over the real relay. First thing to do.
- A dropped line: see THE LINE BREAKS. Open there: a real phone; four people; a real stranger (the test faked the hello); what somebody does while alone is thrown away; a page that takes over 20 s to load may find its place given to a stranger.
- A big machine's lost plates, arms and leg follow the owner's health number in the guest's tick; somebody who comes in late finds them gone (`NBT.worn`, no bang). A hive's storeys come with the 'b' message.
- The rivals of the empty homes (`src/16w_netrivals.js`): the owner sends each like a player, 8 poses a second within 40 m of a friend, 4 within 90 m, about 1.4 beyond; in a car they are hidden (the car draws its driver). Names in the home's colour. A guest with a rival beside gets 11 (BATTLEGROUND) to 12 kB/s (LONGWAVE). MOTHER MATCH by two has no rivals.
- A friend's hero arriving in play: its textures are made smaller one a frame (`src/16v_friendload.js`). What is left is the cloth's measuring (07 `bodyCaps`, about 45 ms once on this machine).
- Checked with a friend, 75 ms each way, 3 % loss: FUN TRACK, one lap by two and four rivals (same order and times on both, to the hundredth) and a SHOOTOUT (hits, knockouts, places to come back).
- Checked with a friend: a car shot at, blown up and repaired (every piece the same on both phones); machines on raised ground (`NBT.high` keeps their height the owner's).
- In the pit upright you hardly see your friend on the far stand.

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

## MOTHER MATCH ONLINE (`src/16n_netbattle.js`): what is sent, how often, how big

One phone OWNS the match (the room's first phone; `NBT.own`): the clock, the chips, both Mothers, every robot's brain, every hit on a robot, pod or Mother. The other phones run the same models and the same
animation, but no brains: they put things where the owner says. Each phone still owns its own hero: her moves, her health, her K.O. A robot's bolt hurts a hero only on that hero's own phone, where she could see it and dodge it.

SEATS: a player has a fixed seat (0..3) for the whole match; that is what travels. On a screen its own seat is always side 0 (pink, "ours"): local side = (seat - my seat + N) % N. A guest's places are turned to match (`NBT.flip`).
EVERY THING THE OWNER HAS (ball, hive, tower, robot, upgrade, big one) has a number `n` (u16) for the match.

| message | who | when | what | size |
|---|---|---|---|---|
| `bw` world | owner to all | 7 a second | clock; per seat chips, Mother health, her state, press; then only what CHANGED: robots that moved (number, place, yaw, health, target), flyers that moved | 150 + 12 a robot or flyer (3 more when its target changed) bytes, x 1.33 (base64) |
| `bx` things | owner to all | with the next `bw`, only when something happened | list of: thrown (kind, seat, place, speed), settled (place, yaw), gone (why, from where), upgrade, Mother at work / her child, chips dropped (number, place, speed), chip taken (by whom), hop, K.O., the power taken, the end (winner, all numbers of the end card) | 40 to 90 bytes each |
| `bs` start / whole state | owner to one phone, or all | at the start, when somebody comes (back), after an owner change | everything that stands, every chip, all purses, seats | 3 to 8 kB, once |
| `bq` wishes | guest to owner | when it happens | throw (kind, hand, speed), buy (thing, what), order (robots, order, place), hit (thing, how much, from where; those of one frame added up), chip touched, K.O. (by whom) | 40 to 120 bytes |
| `state` pose, packed (`src/16m_netpose.js`, all modes) | everyone | 15 a second | the hero: a bone in 4 bytes, only bones that turned, only fields that changed; all of it once a second | 370 to 400 bytes on average (was 970 to 1,800) |

WHAT IS NOT SENT: single bolts. The owner sends who a robot shoots at; each phone lets it shoot at its real pace. What a bolt does to a robot or a Mother comes from the owner as health, what it does to a hero is that hero's phone's.
WHAT A GUEST DOES AT ONCE, before the answer: its throw leaves the hand, its chip flies to it, its hits spark. If the owner says no, the ball is put away and the chip lies there again.
COMING AND GOING: a phone without a match says `hi` to all (match number + seat of the tab's last match, `jax.nbt`). An owner answers with `bs` when the seat fits, else the first phone starts a new match 3.5 s after somebody came. Somebody leaves: a machine hero takes that seat (`NBT.bots`).
The owner leaves: the first person in the row of seats goes on with everything it has on its screen (`NBT.heir`); `ep` counts the owners, so one that slept and wakes up gives way to the later one.
FRIENDS: the menu does it (17a_onemenu, docs/MENU_FLOW.md): the row has `on: 'f', key: 'M'`, a code that starts with M opens Mother Match. `src/16o_battlefriends.js` opens the room and shows the waiting card. The room runs as `vs`.
TEST: `node tools/netplay.mjs <dir> 2 'sb=roads&two=1&mom=1'` (MODE=vs), then `tools/netbattle_match.js` as `x.js`: two test players throw, buy, fight; both sides' numbers are written next to each other every 18 s and at the end.
HEALING: every value is sent whole, never as a difference, so a phone that missed something is right again with the next message; a full `bs` follows a reconnect.

WHAT A NEW ROBOT HAS TO KEEP so that it works here: its place in `B.site`, its heading in `B.yaw`, its health in `B.hp`, its target in `B.swm.G`; its decisions in `swmWalk` / `swmPlan` / `K.post` (these do not run on a guest), its looks in `K.gait` / `K.live`
(these run everywhere and may only read). Something it does once (jumps on another, is thrown, opens) = `nbtAct(B, 'name', {numbers})`, played on every phone by `NBT.act.name(B, o)`. Who carries it: `B.on` = the carrier (a B), nothing else.

## ROBOT TEAM-UPS (`src/16p_netteams.js`)
The owner decides. In `bw`: `ts` [id, row, seat, what the row's find() gave], `tp` [id, phase], `te` [id, broken], `tb` [place] = a bomb went off in somebody's hands. A guest runs the same row's tick for the looks (as `NBT.sim`: nothing there is a hit), its flyers held to the owner's places; behind on a phase, it hurries. A guest who shoots a bomb asks (`bq` `bm`).
A NEW ROW works by itself when its find() gives robots, hives, targets or plain numbers, and it changes phase with `rtPh`.

## THE BATTLEGROUND (`src/16q_netground.js`)
The match (robots, Mothers, purses, places in the end) is the same code as Mother Match with four seats; an empty seat is played by a machine on the owner's phone. A friend's home is its seat's (`BGM.rot`, `bgmH`): CITY, QUARRY, WOODS, SWAMP are the same corners for everybody, only "ours" is each phone's own.
Here is what the MAP does. The owner decides and says it once, in `bw`:

| event | what |
|---|---|
| `pd` [pad, whose, who takes it, how far, which way] | a pad changes hands or somebody starts or stops taking it |
| `sw` [bridge or fuse] | a lever went over; every phone runs its own clock from there. A guest at a lever asks: `bq` `sw` |
| `ww` [wall, speed x, z, seat], `wu` [wall] | a weak wall is driven through (the phone that drives the car sees it first and says so: `bq` `ww`); it comes up again |
| `co` [state, seat, cradle, seconds, place, speed] | the core: in its cradle, on a car, lying, lit, gone (= the blast). It hangs on the car as each phone sees that car |
| `py` [number, seat, place, yaw, size], `pr` [number], `sh` [number, health, down] | a shield pylon stands, is gone; the wall between two of them. A guest's shots on one are added up: `bq` `sh`; its own pylon: `bq` `py` |
| `rm` [seat, way x, z, hearts] | a rival's car ran into a friend: thrown on that friend's phone |
| `bv` (its own message, 9 a second, only cars that move) | the rivals' cars, on the rails of 15j_netcars. The guests have the same cars standing in the yards: nothing is built |

THE RIDES: with friends every phone has only its own truck, in its own yard; the others see it there (15j). What a guest buys that is planted or worn (pylon, armour, ship) is paid with `bq` `pay`.
Somebody who comes in the middle gets all of it in `bs`.`g` (`NBT.snap`, `NBT.putSnap`). ANOTHER MAP: `NBT.x.push([name, ...])` on the owner, `NBT.ev[name]` on the others, `NBT.wishes[name]` for what a guest asks, a row in snap and putSnap.

## WHOEVER IS THERE (`src/16s_quickbattle.js`), ON since Dec 24
Mother Match, battleground, LONGWAVE and THE PIT with strangers, through the match list. Two switches: `server/worker.js` must be deployed (its `MODES` now has `mother`, `battle` and `pit`), then `QBT.live = true` shows the ONLINE button. `?qb=1` = on for one phone.
Menu: ONLINE asks the list. **The picked map comes first** (`qbtFind`): a waiting room with its letter at once; only rooms of another map = it looks for 5 s (`QBT.same`), then takes that one, and its page says which map it is (`&oth=`); no room at all = a room of one's own at once. The server is as it was: `claim` (which holds the place) is used when the fullest room is ours, else ours is entered by its code without a hold; full by then = after 14 s a room of one's own on the picked map. Test: `tools/quickmap_key.mjs` (the list is played). Not tried with two phones. The room: nobody in 15 s (`QBT.door`) = bots play, the list keeps hearing how many places are free, a late one takes a bot's place (Mother Match: a new match starts). Full or silent for 14 s = a room of one's own.

## THE LINE BREAKS (`src/16z_battleline.js`, `BTLN`), battles only
Races have their own (`src/15u_raceline.js`); this one uses its NO LINE sign and the same idea: whoever comes back keeps the old id. No change on the server. Off: ONLINE in the debug panel, or `localStorage jax.battleline = OFF`. Debug: `JAX.battleline` (counters `n`: cut, back, solo, away, seat, ...).

| Seconds | On the phone that dropped | On the others |
|---|---|---|
| 0 | dials again every 0.7 s; the match runs on | nothing: she stands there |
| 1 | sign NO LINE | |
| 3 | | "away": a robot plays her side, `keep` starts; if she was the owner the next one takes the match over (`heir`, `ep` + 1, same `mid`) |
| 3.5 | plays on alone with robots (`solo`) | |
| 20 | | from now on a stranger may have the place |
| 60 | | from now on the robot may spend her chips |
| 300 | gives up | |

- **Back**: her `hi` carries `was` (the id she had); all know her by it again. A guest takes the owner's match (`NBT.re`: no start signal, stays where she stands) and sits down on her own side. What she missed comes as `bs` (all of it) or as the list of `bw` events she did not get (`q`, their number).
- **The owner back**: asks first (`bl` who) and is silent until someone answers `own`. Somebody has it: she comes as a guest. Nobody (both had dropped, or it was shorter than 3 s): she goes on. Both owners: the higher `ep` keeps it.
- **It ended meanwhile**: she gets the same end card (winner, places, chips, names), `bs` `w`.
- **A silent line** (tunnel, no close from the browser): nothing heard for 2.5 s = one `join` as a question, which the relay answers with `room_state`; no answer in 2.2 s = cut and dial.
- **The page slept** (a call, another app): a gap of over 3 s between two frames; the owner asks who has the match before it says a word.
- **Reloaded page**: same side, same bank, about 1.5 s after it has loaded, and she stands where she stood (`jax.blpos` in the session store, once a second; not the pit).
- On purpose (`netLeave`): `bl` bye with `out` = 1, nobody waits.

Measured on this machine, local relay, phones that draw nothing (seconds until she is in the match again; seats, chips, robots, Mothers and end card compared on all phones):

| Away | MOTHER MATCH | BATTLEGROUND (3) | THE PIT | LONGWAVE (3) |
|---|---|---|---|---|
| guest 2 to 3 s | 2.5 | 3.5 | in time | 3.0 |
| guest 10 s | 10.6 | with 30 s: same seat | 11.8 (bad line) | |
| host 2 s | 2.3, stays owner | | 3.7 (bad line), stays owner | |
| host 10 s | 10.5, then a guest | 12.4 | 15.1 | 12.8 |
| both 6 s | 8.1 | | 7.6 | |
| page stands still 8 s | 8.6 | | | |

Over the REAL relay (two browsers, one private room, Dec 24), MOTHER MATCH: guest away 3 s = 3.9, host away 10 s = 11.8, same match and seats. A host that says nothing with its line open (`quiet` 3.2 s): taken over after 4.1 s on a bad line (was up to 8); 35 s on the bad line without a cut: nobody taken for gone.

BATTLEGROUND, three phones, dropping one after the other: the host for 10 s and the one who took over from second 6 to 14 (all back at 17.4 s, one owner, same match); two guests overlapping (13.1 s); all three at once (12.1 s). Seats, chips and robots the same on all three afterwards. MOTHER MATCH, the host reloads its page (106 s of loading here): the match ran on, same seat 1.2 s after loading.

With 75 ms, jitter 15, 3 % loss: guest 2 s = 3.0, host 10 s without a word = 14, both 6 s = 9.

## THE BIG GUN (`src/16z_nettower.js`, `GUNN`)
The owner's phone picks its target. It says so when the target changes, when the barrel draws back, when it fires, and every 2.5 s (act `gun`: `g` target in `NBT.code`'s numbers, `a` `p` yaw and pitch, `t` its clock, `w` draws back, `f` fires at). The others turn it with the same code and never pick or fire by themselves. Off: `localStorage jax.netgun = OFF`.
Measured, two phones, 75 ms and 3 % loss: the barrels differ by about 1 degree typically (was 5 to 14), 2 to 15 at the worst tenth (was 18 to 34; it turns 72 degrees a second), every shot on both phones (8 of 8, 12 of 12; before, some or none).

**Two packets of one millisecond** (somebody comes in: `bw` and `bs` together) made `NBT.at` divide 0 by 0: a guest's flyers got no place, then the robots and the gun that aimed at them, then debris there froze the page for minutes. Fixed in `NBT.at`; `updateDebris` (03_fx) drops a piece that is nowhere.

## THINGS OF A MAP (`src/16r_netthings.js`), every battle map
Works by itself for a new map: parts that give way (`C.breaks`, 12zzzzz_twoside: `kb` [part, from where] fell, `km` [part] stands again, decided by the owner), moving parts (`mvAdd`, docs/MOVING_MAPS.md: `mv` [event], a guest's shots on one `bq` `md`).
LONGWAVE (code letter W) needs nothing else than the battleground's part and this: its bridges are the battleground's lever. Its chips over the jumps: `la` [which, seat]. A car counts on the phone that drives it, so any phone may say `kb` first.

## THE PIT (`src/16u_netpit.js`)
Codes with T (`?sb=pit&match=TXXX`, the creator adds `&host=1`), two people. Not over 16n: the pit's whole match is one object without a picture (`BPT.S`), so one phone owns it and the other shows it.
- **pw**, 8 times a second from the owner: both sides' row, the robots that moved (7 bytes each, 9 in the air), the ones whose state changed (`r`), shots (3 bytes), what happened (`v`), team moves with a cable. `f` = all of it, for whoever comes in.
- **pq** from the guest: where she is, and wishes (throw, bomb, buy, reserve, shot, blast, again), checked by the owner's own `bptAct`. A throw shows a ghost cube at once; the owner's cube takes its place (`tid`). A throw that finds its side full waits up to 1.5 s at the owner's (`NPT.held`), and the ghost stays up until then.
- The guest shows everything `NPT.lag` late (0.15 s, more on a bad line) and glides between two messages; `bptStep` does nothing there. States start at their true moment (`tl`), not at the message.
- Sides are the same on both phones. The guest stands at side 1; `NPT.dress` swaps paint and turns the floor, so ours is pink on both.
- Gone: a robot plays on; whoever comes in takes its place. The owner gone (3 s) or silent (3.2 s): `NPT.heir`.
- New in the pit's sim? A new array in `S` that is drawn has to be sent (`NPT.flush`, `NPT.row`); a new event travels by itself unless it is in `quiet`.

## THE CHANGING ONE WITH A FRIEND
Nothing of its own: the parts follow the match clock (`MOV.clock`), and the guest's clock follows the owner's. Checked with `&chg=1` on both pages. It has no code letter yet, so the menu can not open it for friends: it needs a second row in `maps` of `mother` in 17a, with a letter (C is free).

## COLOURS
Ours is pink on our own phone, always. A rival wears its HOME's colour on every phone (robots, bars, pads, drivers, end card): `NBG.dress` (16q) swaps the picture of the three rival paints when the seats turn; CITY as a rival is cyan, because pink is ours.
The big machines have a sheet of their own, made when they are built: `bigTex` (16q) asks for the home's colours, not the side's. A new kind with its own sheet needs the same. Look at both phones, a comparison of numbers does not see it.

## THE SHIP (`src/16t_netship.js`)
Somebody else's ship (05q), any room: `nsh` in the pose. Flown it hangs on her, so she never leaves its seat; standing it is said once and every 40th pose. A copy of three draws, its arms in one set pose; its guns are the shots everybody's guns send. Her seated pose goes out at the end of the frame, as in a car.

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

**Build "Power-ups between people" (Dec 24).** `src/15u_raceitems.js`, docs/RACING.md "POWER-UPS IN A RACE". In a race everybody's car is projected forward by the measured delay (`NRP`). LOCAL, two people, 75 ms each way, 3 %: whole races on CITY LAP and THE PEAK. A trap: a field called `to` in a message sends it to that player alone. A trap for tests: without drawing (`lookRender` off) the phones run at 25 to 30 frames; with it at 4, and places look 30 m apart. Then FUN TRACK with three people on the same line, a whole lap: everybody on average 1 to 2 m from their true place (12 m for a moment), one table. Two people of one name get their seat's number. CUBE RACE with three: other people's cars never said they were there (`o.up`, only the breakable build set it), so nobody could be aimed at or hit; fixed in 15j_netcars. Then: people 1 to 2 m from their true place, rivals 1 to 4 m, a wasp from person to person lands, one table. Then CUBE RACE with four people, a whole race: everybody 1 to 2 m from their true place (5 m at most), one table, no errors. NOT checked: real phones.

## THE RACE GARAGE IN FRONT OF IT
FUN TRACK with FRIENDS or ONLINE starts in the race garage (`&rg=1`): the garage worker's `src/15o_rgonline.js`, described in docs/RACE_GARAGE.md "Online in the ring". THE PEAK, CUBE RACE and CITY LAP wait on the grid as before.

**CUBE RACE + CITY LAP with more people (Dec 24), LOCAL, 150 ms + 3 % loss:** four people on the cube from the waiting card to the podium: the same table on all four, no jump of a rival, 0 errors. Three people in the city: the same, from the card to the podium. (The test cars drove by autopilot and were given their last lap; no whole lap was driven.)
- Six cars, never seven (a surplus rival stood on the grid); on these tracks only the nearest person's car is drawn fine (`NCR.fine`), rivals are light copies while waiting and from 9 m with three or more people (`RCC.low`).
- Triangles: city race with two 163k, with three 188k to 230k (after the 9 m rule); city waiting 249k to 283k; cube race with two 212k, with four 259k to 305k (measured before the 9 m rule, not again since). So waiting, and the cube with four, are still OVER 220k. What is left on the cube is its houses and trees (about 100k in one view), not the cars.

**Handover (Dec 24):** online racing now belongs to the RACING worker; open points, the 3 to 4 person rig and the "nearest only" rules are in `docs/RACING.md`, "ONLINE RACING: handover".
