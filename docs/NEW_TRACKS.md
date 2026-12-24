# NEW TRACKS: five layouts to choose from

Colin picks by the shape. Nothing is modelled yet. All five on one sheet: `images/feedback/tracks/all_five.jpg`.
Colour = height (yellow high, violet low, blue under water). Orange = jump, green = shortcut. Times are the slower car's.

- **THE PEAK**: a wall of hairpins up the face, once round the tip, then a launch over the whole climb.
- **THE GLASS LAKE**: the shore, a glass tunnel along the bottom, up behind the waterfall and out through it.
- **THE BALL**: a road wound three layers deep round a world of 150 m radius; down is always the middle.
- **TRINITY**: Colin's drawing, traced from his own centreline, not redrawn. Ours are the heights, the beats and the scale (0.72 m to one unit of the drawing; the one in the city is 0.48, too tight for 22 m of road).
- **THE JOUST**: the unexpected one. One road used both ways. After each end bowl the race comes back at itself, five times a lap.

## What the check covers, and what it does not

`node tools/tracks/run.mjs` drives each line with the car speeds and turning measured in the game (build 2964, flat ground, stick hard over: hero car 34 m/s and a 26 m circle, truck 31 m/s and 28 m), with a late thumb. It fails a track for: roads touching or a bridge under 8 m clear (9 on the ball), a car running off, a bend tighter than its own road is wide, wheels leaving the road where no jump is drawn, steeper than 26 %, less than 1.5 s of sight (1.4 on the ball), a corner that shows less than a second before she must brake, a landing in a bend or out of sight, a gap a slow car cannot clear.
`node tools/tracks/negative.mjs` breaks three tracks on purpose; all three are caught.

**Not covered:**
- Only THE PEAK has been driven in the game (below); the other four are a script on a line, without walls, rivals or a camera.
- Width for racing: it drives one car alone, a 10 m road passes too. 22 to 26 m is chosen by eye against the fun track.
- The buggy did not move in my test and the bike and the Rambler were not measured.
- The two long flights (255 m and 147 m) need launch pads. No car makes them on speed alone.
- The ball's sight distance assumes a camera that rises to 9 m. With the usual one its horizon is too near.
- The beats come every 8 s on average, up to 13, not every 5.

## THE PEAK, the grey drive: `?sb=peak`

Dev menu VEHICLES > THE PEAK (GREY); the same as `?sb=roads&fun=1&peak=1`. Alone, no city. `src/12zzz_peak.js` (the page), `src/12zzz_peakline.js` (the line, written by `node tools/tracks/togame.mjs peak > src/12zzz_peakline.js`: never by hand).
It is the fun track's page with another line under it, so the road kit, the rails, the rescue, the self-destruct, the launch pad, the cars that break, the lap timer (its own best times) and the race are the same code. New are the hills between the roads (`RD.nat`, `RD.margin` in the road kit: any page can bring its own).
Found on the way: a launch pad only worked on a page that also had a ring flight; now it works on any (`flyUse`).

Pictures from the driver's seat: `images/feedback/tracks/peak_drive.jpg`, upright: `peak_drive_upright.jpg`.

Measured in the game with an autopilot in her car (34 m/s), headless:
- A lap is 2:52 (the script had said 2:46 to 3:02), no rescue. With THE RIDGE 2:47, with both shortcuts 2:42, both clean.
- The summit pad fires every time (12 goes, 12 to 34 m/s, middle and both sides); 7 s in the air, and at three speeds she came down on the road. The river jump: 1.4 s, landed at 16, 26 and 34 m/s.
- THE RIDGE 6 of 6 and THE CHUTE 6 of 6 from three lines at two speeds. Driving changed both: the ridge's end jumped 24 m up to the bridge above it, the chute left the road at 45 degrees and threw her off; its line in `layouts.mjs` is new.
- One race: all six cars finish, her 172.2 s, the others 176 to 180.
- Bullets and grenades stop on road, bridge, ramp and both shortcuts (840 spots, none missed); no hill pokes through a road.
- Upright LOW, 24 spots: worst 115 draws, 147k triangles (limit 160 / 220k). That leaves about 45 draws and 70k for the dressing.
- The fun track's lines, heights, walls and ground are the same to the centimetre before and after.

### Round 2, the shape (Dec 24, still grey)
Picture: `images/feedback/tracks/peak_round2.jpg` (the pad, two moments of the flight, a row of the climb); the map is redrawn.
- **The rows show.** The climb is now four long rows with real turns, the mountain between them cut in terraces. Counted at 57 spots of the climb: 163 m of the other rows in view on average with the phone upright, 239 m wide; 11 spots upright and 3 wide still show none. (The old climb was not counted.)
- **Bends that need the brake.** Two hairpins of 17 m radius, road narrowed to 19 m, and one tight bend in the descent, 20 m wide. The test driver holds 34 m/s elsewhere and is down to 16, 16 and 21 there.
- **The flight has something to look at.** Two dark horns, 250 m tall, stand past the landing, in line with it; both edges of the whole lap are lit lines, so the road below her can be read. The sea mist still hides the lowest rows.
- **Rivals stay.** They take bends as fast as she does and no longer let go in the last 700 m. One race: she was third for most of it, all six cars home within 2.3 s (169.2 to 171.5, she 169.7, third).
- Lap by the test driver 2:38 to 2:57 (it scatters from run to run), no rescue. THE RIDGE wins 2.9 s, THE CHUTE 6.9 s, timed on their own stretch, one run each. Cost upright 116 draws, 132k triangles.
- Not checked: a person's thumbs, a phone, other cars than hers, two laps.

What was weak before round 2:
- The hairpin wall does not show itself: from the road she sees one row at a time and a bare slope, not the rows above. It needs cut-outs or a lower inside wall.
- From the pad to the landing the hills under her are plain; that view has to carry the track.
- No bend asks for the brake: the autopilot holds 34 m/s all the way up. With 26 m of road the hairpins are drifts, not corners.
- The race is only close behind her, never in front, after the first minute.

Not checked: a phone, a person's thumbs, the truck, buggy and bike, blowing cars up here, the self-destruct here, night, two laps or more.

## Five things I would refine on THE FUN TRACK

From autopilot laps with her car (3:22 to 3:32, no rescue on the plain lap) and pictures from the driver's seat. None is built.

1. **The climb is a quarter of the lap and nothing happens on it**: 51 of 202 s, 40 m up, and it looks flat, because the hills beside it hide how high she is. Open one side so she sees the road below, and put one event in it.
2. **Shortcut 1 (the gully) is not worth its risk**: with it that stretch takes 43.6 s, without it 44.0. It ends in two hops of about a second in the air that eat the gain. Smooth its last 40 m; aim for 3 s won.
3. **The way in to the mountain launch is a trap**: twice in two tries my driver ended on the end of the wall there (sample 245, the gap opens at 251). Open the wall 30 m earlier.
4. **The dirt part has no edge**: brown road on brown ground, no kerb, no line, so the next bend cannot be read at 30 m/s. A pale berm or posts on the outside.
5. **The lap ends quietly**: after the loop come 19 s of one long curl to the line. Put a jump or the loop itself last.

## The beats
<!-- tables -->

### THE PEAK

a mountain climb and a mad descent. 5.50 km, lap 2:44 to 3:00, 0 to 177 m high, road 26 m wide. Check: passes. Picture: `images/feedback/tracks/peak.jpg`

Shortcuts: THE RIDGE 303 m, wins 3.2 s; THE CHUTE 281 m, wins 6.3 s.

| | time | height | | what happens |
|---|---|---|---|---|
| 1 | 0:00 | 1 m | START | Flat out along the foot of the mountain; the whole climb stands over her on the right. |
| 2 | 0:02 | 3 m | FIRST SWEEP | A long right into the rock. The road starts to climb. |
| 3 | 0:11 | 23 m | THE STACK | First row across the face. Three more rows hang above her. |
| 4 | 0:21 | 36 m | HAIRPIN LEFT | Tight and narrow. Brake for the inside, or drift it. The rows above hang over her as she turns. |
| 5 | 0:30 | 53 m | SECOND ROW | She looks down on the start line. |
| 6 | 0:39 | 70 m | HAIRPIN RIGHT | The second tight one, 20 m over the first. Cars above and below. |
| 7 | 0:50 | 94 m | HAIRPIN LEFT | The biggest one. From here the flight goes over her head later. |
| 8 | 0:58 | 111 m | LONG LEFT | The top row bends away from the face into the wind. |
| 9 | 1:08 | 126 m | BEHIND THE PEAK | The valley is gone; the back of the mountain, a drop on the left. |
| 10 | 1:20 | 134 m | THE RIDGE | Shortcut: a knife edge without rails across the bowl, 3 s won. |
| 11 | 1:29 | 141 m | THE BOWL | A long right that tightens under the summit. |
| 12 | 1:38 | 148 m | THE CROWN | Once round the tip, over her own road. |
| 13 | 1:50 | 169 m | SUMMIT JUMP | A launch pad: 7 s in the air over the whole stack she just climbed, 60 m down. |
| 14 | 2:01 | 109 m | TOUCHDOWN | A straight strip to land on, then a long left bank. |
| 15 | 2:10 | 80 m | THE S | Left, right, and a last tight right that wants the brake. |
| 16 | 2:14 | 61 m | THE CHUTE | Shortcut: straight down a gully 10 m wide, 5 s won, no rails. |
| 17 | 2:24 | 26 m | THE DROP | The steepest straight: 30 m down in 200. |
| 18 | 2:32 | 4 m | VALLEY SWEEP | A wide right that throws the speed out onto the flat. |
| 19 | 2:43 | 3 m | RIVER JUMP | 28 m over the river, landing on the flat. |
| 20 | 2:52 | 0 m | HOME | Two easy bends, side by side to the line. |

### THE GLASS LAKE

the shore, the glass tunnel, the waterfall. 5.68 km, lap 2:47 to 3:02, -38 to 47 m high, road 24 m wide. Check: passes. Picture: `images/feedback/tracks/lake.jpg`

Shortcuts: THE BOATS 428 m, wins 1.7 s; THE PIPE 221 m, wins 3.5 s.

| | time | height | | what happens |
|---|---|---|---|---|
| 1 | 0:00 | 3 m | START | A straight on the lake front; the water on the right, the falls at the end of it. |
| 2 | 0:13 | 5 m | LAKE BEND | Long right, faster and faster along the shore. |
| 3 | 0:23 | 7 m | OVER THE TUNNEL | A bridge: a glass tube glows under the water right below her. |
| 4 | 0:31 | 8 m | THE PIER | Hard right, out onto the pier, water on both sides. |
| 5 | 0:39 | 10 m | LIGHTHOUSE | Three quarters round the lighthouse, climbing. |
| 6 | 0:51 | 17 m | OVER THE PIER | Over her own road and back to land. |
| 7 | 1:00 | 4 m | THE BOATS | Shortcut: hop across moored boats, 1.7 s won, a swim if she misses. |
| 8 | 1:07 | 3 m | SOUTH BAY | A deep bay, two long rights. |
| 9 | 1:19 | 12 m | THE HILL | Up a little; now she sees the hole the road goes into. |
| 10 | 1:28 | 5 m | THE PLUNGE | Down a ramp, through the surface, the light goes blue. |
| 11 | 1:35 | -30 m | GLASS TUNNEL | The bottom. Weed, wrecks, rays of light. She can drive up the walls. |
| 12 | 1:38 | -34 m | THE PIPE | Shortcut: a dark service pipe with fans, 3.5 s won. |
| 13 | 1:47 | -38 m | THE SHADOW | Something as long as the straight swims over the roof. |
| 14 | 1:57 | -37 m | THE EYE | It comes back beside the glass and looks in. The glass cracks behind her. |
| 15 | 2:05 | -31 m | UNDER THE BRIDGE | Below the road she drove at 960 m. |
| 16 | 2:14 | 9 m | THE CLIMB | Up inside the cliff, behind the falling water, 65 m in 14 s. |
| 17 | 2:23 | 46 m | THROUGH THE FALLS | A launch pad through the curtain, 4 s of air over the bay. |
| 18 | 2:32 | 33 m | THE DAM | Along the cliff top, the lake deep below on the left. |
| 19 | 2:41 | 27 m | CLIFF ESSES | Left, right, and down again. |
| 20 | 2:53 | 14 m | LAST TURN | A long left onto the lake front. |

### THE BALL

a road round a world, over and under itself. 4.73 km, lap 2:19 to 2:33, 3 to 38 m high, road 22 m wide. Check: passes. Picture: `images/feedback/tracks/ball.jpg`

| | time | height | | what happens |
|---|---|---|---|---|
| 1 | 0:00 | 19 m | START | The middle layer, climbing to the top one. |
| 2 | 0:08 | 33 m | TOP LAYER | The horizon rolls towards her; roads cross underneath. |
| 3 | 0:12 | 37 m | OVER THE TOP | A gap: she flies over the road a layer down. |
| 4 | 0:20 | 33 m | HIGH BRIDGE | Straight on over two more roads. |
| 5 | 0:27 | 33 m | DROP IN | A right that falls off the top layer. |
| 6 | 0:37 | 18 m | UNDER THE TOP | The first straight is a roof now. |
| 7 | 0:49 | 18 m | MIDDLE LAYER | A long bend with a road above and one below. |
| 8 | 1:00 | 18 m | WEAVE | Over one, under the next. |
| 9 | 1:06 | 9 m | DOWN TO THE SKIN | 22% down onto the ball itself. |
| 10 | 1:16 | 3 m | THE FLOOR | Every road is above her now, bridge after bridge. |
| 11 | 1:24 | 3 m | HAIRPIN LOOP | A big drift bend round a hole in the ball. |
| 12 | 1:33 | 3 m | SECOND FLOOR | Under the last climb, light through the gaps. |
| 13 | 1:39 | 18 m | UP | The climb starts right behind a pillar. |
| 14 | 1:45 | 33 m | THE HOOP | Out on the top layer again, the ball falling away on both sides. |
| 15 | 1:52 | 18 m | DIP | Down one layer and up again: the stomach goes. |
| 16 | 2:00 | 33 m | SECOND TOP | The longest view: half the lap lies below. |
| 17 | 2:08 | 18 m | LONG FALL | Two layers down, under the gap she jumped. |
| 18 | 2:18 | 3 m | LAST FLOOR | Past the feet of the lowest bridges. |
| 19 | 2:27 | 18 m | LAST CLIMB | Up through the middle layer. |
| 20 | 2:31 | 18 m | HOME | The line comes over the horizon. |

### TRINITY

your drawing, with hills. 4.20 km, lap 2:06 to 2:22, -14 to 32 m high, road 22 m wide. Check: passes. Picture: `images/feedback/tracks/trinity.jpg`

Shortcuts: THE HUMP 124 m, wins 2.2 s.

| | time | height | | what happens |
|---|---|---|---|---|
| 1 | 0:00 | 9 m | START | The bridge over the way back; the lake on the left. |
| 2 | 0:07 | 12 m | UP THE TOWER | Long left; the needle stands on legs above her. |
| 3 | 0:14 | 22 m | THE NEEDLE | In and straight back out: a right hairpin, two roads side by side. |
| 4 | 0:19 | 26 m | NEEDLE OUT | Hard left, 26 m up, the edge right there. |
| 5 | 0:26 | 30 m | TOP CORNER | Wide left at the highest point. |
| 6 | 0:32 | 28 m | HIGH STRAIGHT | Flat out over the roofs. |
| 7 | 0:38 | 20 m | UNDER THE JUMP | Left and down, under the gap cars fly across. |
| 8 | 0:46 | 14 m | LONG DIAGONAL | 300 m between the lake and the hook. |
| 9 | 0:52 | 12 m | OVER | Across the last straight. |
| 10 | 0:59 | 1 m | INTO THE DEEP | Left and down into the empty basin, below the water line. |
| 11 | 1:02 | -5 m | THE HUMP | Shortcut: straight over the hump, 8 m wide, 2 s won. |
| 12 | 1:05 | -10 m | SPILLWAY | A big right round the hump, then left. |
| 13 | 1:13 | -14 m | THE BOWL | The long left along the bottom. |
| 14 | 1:20 | -6 m | CLIMB OUT | Up the ramp towards the bridge. |
| 15 | 1:26 | 1 m | UNDER THE START | Below the line she started from. |
| 16 | 1:33 | 21 m | THE RAMP | 400 m uphill, straight at the sky. |
| 17 | 1:36 | 24 m | JUMP | 27 m of nothing over the high road. |
| 18 | 1:43 | 24 m | THE HOOK | Left round the top corner, looking down on it all. |
| 19 | 1:51 | 21 m | SWITCHBACK | Right, and right again: the drift part. |
| 20 | 1:59 | 11 m | LOW HOOK | Down, then a left hairpin. |
| 21 | 2:09 | 2 m | LAST DIAGONAL | Down to the ground, under the bridge, home. |

### THE JOUST

one road, both ways: the race drives at you. 4.69 km, lap 2:18 to 2:31, 2 to 40 m high, road 18 m each way, 36 m where they join. Check: passes. Picture: `images/feedback/tracks/joust.jpg`

| | time | height | | what happens |
|---|---|---|---|---|
| 1 | 0:00 | 4 m | START | All cars go right. In a minute the leader comes back at her. |
| 2 | 0:07 | 5 m | APART | The road splits; hers climbs. |
| 3 | 0:12 | 15 m | OVER THEM | Over the way back. |
| 4 | 0:19 | 17 m | UNDER THEM | Under the way back: cars jump over her. |
| 5 | 0:26 | 26 m | JOUST 1 | Both roads are one, 36 m wide, no wall. The first cars come at her. |
| 6 | 0:34 | 27 m | BOWL | Right, then the big left bowl, banked. |
| 7 | 0:41 | 40 m | TOP OF THE BOWL | The highest point, 40 m; the whole grin below. |
| 8 | 0:48 | 30 m | TURNED | Now she is the one who comes at them. |
| 9 | 0:53 | 26 m | JOUST 2 | Against the ones behind her. The good crates lie on their side. |
| 10 | 1:00 | 30 m | THE LIP | Left, and the road tips down. |
| 11 | 1:04 | 32 m | THE LEAP | 27 m over the way out. |
| 12 | 1:10 | 2 m | DIVE | Down under their bridge. |
| 13 | 1:20 | 4 m | JOUST 3 | The start straight, the other way. |
| 14 | 1:28 | 9 m | HIGH ROAD | Up along the inside of the ring. |
| 15 | 1:35 | 26 m | THE LEDGE | Left, then hard right; the way out lies lower, across the ring. |
| 16 | 1:43 | 24 m | JOUST 4 | Uphill, head-on. |
| 17 | 1:52 | 29 m | SECOND BOWL | Round the left end. |
| 18 | 1:59 | 33 m | BOWL TOP | The other cheek of the grin. |
| 19 | 2:10 | 24 m | JOUST 5 | Downhill, the fastest one. |
| 20 | 2:20 | 15 m | LOW ROAD | Along the outside of the ring. |
| 21 | 2:29 | 7 m | TOGETHER | The roads meet; the last car wide open to the line. |

<!-- /tables -->

## The tools

`tools/tracks/`: `layouts.mjs` the five tracks as numbers, `lib.mjs` geometry + check, `run.mjs [ids]`, `beats.mjs [ids]` (each sentence beside what the road really does there), `negative.mjs`, `draw.mjs <dir> [ids]` + `sheet.py <dir>` the pictures, `doc.mjs` the tables above, `ball.mjs` / `ballsearch.mjs` / `balltry.mjs` how the ball's line was found.
