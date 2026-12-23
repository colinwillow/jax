# Build plans for the top ten of docs/IDEAS.md

Nothing is built, and nothing starts without Colin's go. One sketch and one plan each, for the worker who gets it. Code names come from reading the source, not from trying it, so check each one before relying on it. Distances and times are starting values.

Same for all: a new file and a sandbox of its own, floating alone (`SBISO.list`). Grey first, and stop for Colin once the first test can be played. LOW upright stays under 160 draws / 220k triangles. Redraw the sketches with `node tools/ideas_sketch.mjs`.

**Shared pieces, build once:** a screen that can move (1), and a line that pulls (2). Online sends neither cars, crowd nor tram today, so every mode starts against bots.

## 1. FOLLOWERS
![sketch](../images/feedback/ideas/01_followers.webp)

Start from the chip fight's yard, bots and round (`CFA`, `CF`) and the slackjaw crowd (`GWK`, 12z_gawkers), 40 to 60 of them. The new part is a screen that moves: an entry like those in `GWK.screens`, whose place is read from its wearer every frame, and a FOLLOW state in the crowd. A follower aims for its own place in a loose fan behind the wearer. It trots at 4 to 5 m/s (their walk is about 1 m/s, so it needs a clip), and it thinks only a few times a second. Whose screen wins: lit, and the best of size divided by distance, with a small bonus for the one it already follows, so nobody flickers between two. The screen grows in steps at 5, 10 and 20 followers. A knock-down turns it off for 4 s and sets its crowd free. Bots want, in order: free slackjaws near them, the biggest crowd they can reach, a fight. **First test:** one yard, her alone, thirty slackjaws, no rivals: is walking about with a crowd fun? **Done when** a bot can take her crowd and she can take it back, with 60 slackjaws inside the budget.

## 2. HITCH A RIDE
![sketch](../images/feedback/ideas/02_hitch.webp)

Skates only (`P.sk`, 05z_blades). When something in `carAll()` is within 7 m and faster than 6 m/s, one press or a held right thumb throws a line to its rear. The line is a distance limit, not a rope simulation: past its length (6 m, stretching to 8), take away the part of her speed that points outward and add a soft pull. So she keeps her sideways speed, and that is what makes the swing. Draw it as one sagging strip. Letting go keeps her velocity and adds a small kick; jump lets go too. A short feeler to each side leans her off walls, and a hard hit drops the line rather than knocking her down. **First test:** a grey street with a car going round a block at 20 m/s. Then the tram (`TRM.p`, `TRM.S.v`), then flyers. **Done when** a wide swing beats the car's own speed by a third, and ten tries end with fewer than two wall hits. Then BALL AND CHAIN and LEASHED can use the same line with a car on the other end.

## 3. THE UNPAID QUARTER
![sketch](../images/feedback/ideas/03_unpaid_quarter.webp)

One zone (a box) with one number, `k`: 1 is normal, about .12 unpaid. Hers goes through a wrap of `gravMul` (00b_gravity). Everything else has its own number today and needs its own hook, only inside the box: cars (`TRK.g` and the others' in 12zv), slackjaws (`GWK.g`), loose props (the clutter kit), robots. Unpaid, loose things don't fall. They drift around a rest height of 3 to 8 m with a slow turn, and a hit pushes them. Her jump leaves the ground as hard as always, and a pull down on the stick or a slam brings her straight down. The meter takes one chip, goes silent for .4 s, then sets `k` to 1.6 for ten seconds: everything drops, robots break on landing, slackjaws only flop. A clock you can see from the whole street counts down, and she sees the bins start to lift again. **First test:** one 60 m street, her, one meter, six props, four robots. No cars. **Done when** paying is the best way to clear the street, and walking out of the box puts everything back exactly.

## 4. PACHINKO GUY
![sketch](../images/feedback/ideas/04_pachinko_guy.webp)

A wall 14 m high and 9 m wide with about 30 pegs, in a small yard with three slackjaws. The hopper takes one thrown at it with some help (`gkcThrow`, 12z_gawkcarry, thrown from a ledge at its height). Then he is ours: a state of his own that moves him in the flat plane of the wall. He is a circle of 45 cm, gravity at a third, each peg a bounce of about .5, and his body tumbles with it. Pegs take one bullet, and `aimRegister` lists the four below him, so a thumb shot finds them. Shot pegs grow back once he lands. Predict his path a second ahead and make sure at least one peg in reach changes his slot; if none does, slow him a little. DOOR opens the shutter for good; BIN tips him out at her feet. Camera: she stands back and sees the whole wall upright. **First test:** the grey wall and one slackjaw dropped by a button. **Done when** somebody new gets DOOR within three throws and says it was their shot that did it.

## 5. THE CABLE GUY
![sketch](../images/feedback/ideas/05_cable_guy.webp)

A yard of 40 x 30 m with four square pillars of 3 m, far enough apart to skate between. The cable is a list of corner points from the plug to his back. Each frame: if the last straight piece crosses a pillar, add that corner; if he comes back past it the other way, take it off. Length used = the sum of the pieces, against 45 m. Draw it as one tube along the points, and let it glow more with every corner. He walks and charges straight at her, with a turning speed low enough that she gets round first; a big walking robot of ours, scaled up, does for the test. Shots on him ring dully and leave no mark. At full length he is yanked back, leans for a second, and the plug pops: lights out, he falls flat (his own fall, not an explosion), and the plug lies there sparking. If he stands still, he turns back to unwind it, so she has to stay close. **First test:** boxes and a cylinder that chases. **Done when** it takes 30 to 60 seconds, and a new player stops shooting within ten.

## 6. TAKE THEIR DOORS
![sketch](../images/feedback/ideas/06_take_their_doors.webp)

Uses the hero cars that break (`carsBreakHere`, 12zzv_carbreak; `brkOff` / `brkBodyStep`, 12zzu_breakaway; read docs/BREAKAWAY.md). A plate knocked off by a ram gets a new owner. Instead of tumbling away it hangs in the air for .5 s, then flies to the next free place on the rammer's car (`brkHome` already flies pieces home, so that is the model for it). Each car needs a list of 12 places for stolen plates: roof, bonnet, sides, tail, with an angle each, so a full car looks like a scrapheap. Each plate adds 3 % weight and takes 2 % top speed; each plate lost gives it back. Three rivals drive as the fun track's do, with one new wish: ram whoever wears the most, from the side. No blowing up: a car with no plates is just light and fast. 90 seconds, most plates wins. **First test:** her car, one parked car, a flat lot: ram it, wear its door. Stop there for Colin. **Done when** you can tell who leads with the screen's numbers hidden.

## 7. DRAW THE WIRE
![sketch](../images/feedback/ideas/07_draw_the_wire.webp)

Build it on the skate park's pieces (12l_skatepark: quarter pipes, ramps, rails). Rolling over the generator's plate sets her live. From then on, store a point every 40 cm of her wheel line (the ring buffer of the skate streaks, 05zs_skstreak, shows how), up to 250 points, and draw one flat strip that follows ground and walls. In the air the line hangs as an arc. Each point lives 9 s, then goes dark, so the line dies from the generator's end. Touching the sign asks one thing: is the first point still lit? Yes: the light runs along her real path to the sign (the cable light of the alley's puzzle, `alpRun`, is the feel to copy) and the gate bangs open. No: the sign coughs. She can always roll back and start again; nothing resets and nothing waits. She sees the time left as the brightness of the piece nearest her. **First test:** a generator, a fence, one quarter pipe, a sign. **Done when** the safe line takes about 6 of the 9 seconds, and there is a shorter, harder line for a bonus.

## 8. THE SNORING DOOR
![sketch](../images/feedback/ideas/08_snoring_door.webp)

One face, 5 m wide and 6 m high, fills the end of an alley piece. Parts: two eyes that follow her, two lids, brows, a jaw on a real hinge, all in our painted chunky metal (docs/BIG_PUSH.md, the look). Three lamps hang over it and go out when shot, the way the alley's lamps do (`naShoot`, 12xj_shootout), with the same help for a thumb's aim. The state is just the number of lamps lit: 3 wide awake, 2 squinting and annoyed, 1 lids nearly down with a yawn that shows the way in for a moment, 0 asleep. Then the jaw drops with a heavy settle, and warm light shows from inside. The snore moves the jaw by 20 cm, never enough to block her. Nothing comes back on, so nobody can get stuck. Second version, later: a slackjaw's phone is the last light, and he has to be carried off. **First test:** boxes for the face, real lamps, the four states. **Done when** a new player shoots the second lamp without being told, and laughs at the third.

## 9. THE PLANNER'S TABLE
![sketch](../images/feedback/ideas/09_planners_table.webp)

One office over one straight street of 80 m, built as a pair. The model is the street's own simple shape at 1:40, merged into one draw. One spot on the street, later three, glows on the model. The toy ramp on the shelf uses the reach and grab (12m_reach) and snaps onto the spot. Then the beat: a shadow crosses the room (one light value, no real shadow), everything on the table rattles, and outside the full-size ramp falls into its place with dust and a slam. The camera stays put and does not shake. The ramp is a piece that exists from the start, hidden and not solid until it lands. The spot is cleared first: a siren for 1.5 s, cars and crowd pushed aside. Taking the toy off lifts the ramp away again. A hole in the wall beside the window lets her jump straight down to it. **First test:** a grey room, a grey street, one ramp that leads onto a roof with something on it. **Done when** people go back up to try another spot. Pieces the player chooses freely are a later step.

## 10. THE STREET SWEEPER
![sketch](../images/feedback/ideas/10_street_sweeper.webp)

A new car on the shared base (`VEH.list`, `VEHD`, 12zv_vehicles), heavy and slow, with a wide mouth in front. On a car, the right stick held up shoots; here it sucks. Everything in a cone of 9 m and 35 degrees gets pulled in and counted: horde crawlers (12z_horde has its own pool, so take them from it, no drawing cost), loose clutter, chips. Slackjaws get pulled, wobble at the mouth and pop back out, still staring at their phones. The belly is one mesh with a swell from 0 to 1, and it thumps from inside. Letting go fires the count: up to 14 bodies from a fixed pool fly in a fan, and the blast's strength follows the count (`explode` at its end, breakable walls included). It kicks the truck back 2 m. Full = it won't take more, and rattles, so she wants to fire. **First test:** the buggy with a cone on its nose in the horde sandbox, 80 crawlers. **Done when** swallowing fifty and firing them at a wall works at the frame rate the horde has without it.

## The order I'd go in

THE SNORING DOOR first: smallest, and it stands on its own. Then the first test of FOLLOWERS (a screen that moves) and of HITCH A RIDE (the line), because each unlocks two more ideas. Then PACHINKO GUY. The rest depends on what Colin laughs at.
