# CAR BALANCE: every ride worth picking

Colin: "the big cars turn badly AND are not faster, so why would you ever pick them? They need to balance out, otherwise everybody picks the same thing."

- The table: `CBLT` in `src/12zzzzzz_carbalance.js`. Four values per ride, 0 to 10: SPEED, PICK-UP, TURNING, TOUGHNESS. Everything it is driven with follows from them.
- The measure: `node tools/cars_balance.mjs [ids] [bench,lap]`. The page takes about two minutes to load; with `--keep` it stays open and all 21 rides then take a minute. `--old` = the old numbers, `--peak` = the Peak, `--set 'code'` tries a number without a reload, `--stop` closes the pages.
- The switch: debug panel, VEHICLES, CAR BALANCE NEW / OLD (`jax.carbalance`). In the console: `JAX.balance`.

## Why the big ones felt bad (measured, not guessed)

- **It was not their weight or their length.** Neither is in the turning at all. How tight a car turns is two numbers of its own (`arcR`, `arcA`), and most cars had nearly the same two.
- **The 4x4**: its circle was 14 % wider than the rambler's. It is also 4.3 m wide and 6.6 m long, so its outer corner sweeps about a fifth more road again. On top of that it had the lowest top speed, a slow pick-up and the longest stop: nothing paid for its size.
- **FUSE'S van** turned as well as the rambler, but was the slowest of all: it never reached 30 m/s without boost. One lap cost 24 s more than the rambler.
- **The worst turners were not big**: SEVEN'S needle (70 % wider at 20 m/s), the battering gun (21 %).
- **Cyan, Kuro, Mammoth, Rodeo, the plain one and the gun buggy were one and the same car.** None of them had numbers of its own.

Bugs that turned up on the way, fixed with it (both settings of the switch):
- A rival, a fleet car or an online copy took the numbers of whichever hero car was out. With the needle out, the gun buggy drove like the needle.
- The gun buggy has no fold; the launch pad's code threw, and it fell into the gap every time. The rambler too, if its body was not loaded yet.
- The hovercraft and the egg run their own physics and skipped everything the track does: loops, stompers, ring flights, launch pads, the rescue. The hovercraft fell off the mountain at the first gap and drove on along the bottom of the sea. On a track they are part of it now.

## The rule

- **The floor**: a turning circle is a plain multiple of the rambler's, from .96 (TURNING 10) to 1.15 (TURNING 0). It cannot come out wider. Brakes and boost are the same for all. The rambler's row gives back exactly its old numbers.
- **SPEED**: .6 m/s of top speed a step. **PICK-UP**: 1.6 m/s² a step. **TOUGHNESS**: how much it takes before it blows up (x .6 at 1, x 1.8 at 10), and how hard it shoves another car in a bump.
- **The sum**: 3 x SPEED + PICK-UP + TURNING is about the lap time over the fun track and the Peak together (fitted to the measured laps). It should be 26 to 32 (the rambler: 28). `tools/check.sh` warns when a ride is outside, or has no row.
- The steps are small on purpose: with bigger ones the quick cars win the Peak (long straights) by 10 % and the nimble ones the fun track.
- TOUGHNESS is paid with PICK-UP: the tough ones start slowly, the quick starters are light.
- Hovercraft and egg are outside the sum: they float. The hovercraft goes over water, the egg flies.

**A new ride**: one row in `CBLT`, then `node tools/cars_balance.mjs <id>,rambler`. Its lap should be within 2 % of the others'. New to the picker: `CYRN` in `src/15g_ridepick.js`.

## The bars

The four bars on CHOOSE YOUR RIDE and in the race garage are drawn from the same row (`cblRows(id)`), with the UI kit's `uiBars`. Big Lug and ON FOOT have none.

![the bars](../images/feedback/car_balance_bars.webp)

## The laps

One driver for all: he knows how tight each car turns and brakes, uses 80 % of it, boosts on the straights, and is knocked to a stop five times on the way. The middle of three laps.

Slowest to fastest, the 19 rides on tyres:

| | before | after |
|---|---|---|
| fun track | 19 % apart | 2.3 % |
| the Peak | 27 % apart | 4.3 % |
| both together | 22 % apart | 2.2 % |

The fun track is all bends and suits the ones that turn; the Peak has long straights and suits the fast ones. That is wanted: which ride is best depends on the track. The egg is within the same band. The hovercraft is on the fun track, not on the Peak (see the end).

### Before

| ride | circle at 10 / 20 / 30 m/s (m) | left to right (s) | 0-20 / 0-30 (s) | top / boost (m/s) | stop from 30 (m) | fun-track lap (s) | the Peak (s) |
|---|---|---|---|---|---|---|---|
| RAMBLER | 3.9 / 11.1 / 22.9 | 0.52 | 1.1 / 1.93 | 34 / 47.6 | 16 | 172.8 | 153.4 |
| BUGGY | 4.1 / 11.7 / 24.5 | 0.47 | 1.23 / 2.22 | 33 / 46.2 | 17.2 | 178.5 | 159.1 |
| 4X4 | 4.6 / 12.6 / 25.7 | 0.52 | 1.35 / 2.53 | 31 / 44.9 | 18.6 | 188.1 | 169.2 |
| THE PLAIN ONE | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 172.5 | 153.7 |
| CYAN'S | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 172.2 | 153.4 |
| KURO'S | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 172.4 | 153.5 |
| MAMMOTH'S | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 172.4 | 153.7 |
| RODEO'S truck | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 172.1 | 153.4 |
| STRETCH'S limo | 5.1 / 12.5 / 24.8 | 0.47 | 1.35 / 2.3 | 36 / 50.4 | 16.6 | 172.8 | 149.3 |
| FUSE'S van | 4 / 11.3 / 21.9 | 0.5 | 1.62 / never | 29 / 40.6 | 15.4 | 196.9 | 178.4 |
| ROACH'S flat one | 4 / 11.3 / 23.4 | 0.48 | 1.02 / 1.75 | 35 / 49 | 16.6 | 169.2 | 148.9 |
| SEVEN'S needle | 8.5 / 18.8 / 35.8 | 0.45 | 0.83 / 1.35 | 43 / 60.2 | 16.4 | 180.6 | 143.4 |
| PEACHES' scooter | 3.3 / 10.2 / 21.4 | 0.48 | 0.97 / 1.7 | 34 / 47.6 | 16.6 | 168.8 | 151.5 |
| CHOPPER | 4.1 / 11.8 / 24.5 | 0.52 | 0.93 / 1.6 | 35 / 49 | 16.6 | 171.3 | 148.7 |
| FAT WHEELS | 4.5 / 11.3 / 22.7 | 0.53 | 0.85 / 1.43 | 37 / 51.8 | 16.6 | 165.1 | 141.4 |
| RING | 4.5 / 12.1 / 24.6 | 0.53 | 0.92 / 1.53 | 38 / 53.2 | 16.6 | 167.7 | 140.2 |
| BATTERING GUN | 5.2 / 13.4 / 27.2 | 0.57 | 1.12 / 1.98 | 33 / 46.2 | 16.6 | 182.8 | 158.1 |
| RAT | 4 / 12.1 / 25.5 | 0.52 | 0.95 / 1.7 | 32 / 44.8 | 16.6 | 181.9 | 160.5 |
| GUN BUGGY | 4 / 11.3 / 23.4 | 0.5 | 1.17 / 2.03 | 34 / 47.6 | 16.6 | 173 | 153.5 |
| HOVERCRAFT | 4.1 / 6.3 / 7.7 | 1.53 | 1.58 / 4.25 | 31 / 44.2 | 34.5 | did not finish | 368.7 |
| EGG | 4.5 / 4.2 / 4 | 1.28 | 1.83 / never | 25 / 36.9 | 26.3 | did not finish | 402.4 |

### After

| ride | circle at 10 / 20 / 30 m/s (m) | left to right (s) | 0-20 / 0-30 (s) | top / boost (m/s) | stop from 30 (m) | fun-track lap (s) | the Peak (s) |
|---|---|---|---|---|---|---|---|
| RAMBLER | 3.9 / 11.1 / 22.9 | 0.52 | 1.1 / 1.93 | 34 / 47.6 | 16 | 172.9 | 153.4 |
| BUGGY | 3.9 / 11.1 / 22.9 | 0.48 | 1.03 / 1.8 | 34 / 47.6 | 16 | 170.9 | 153.5 |
| 4X4 | 4.2 / 11.9 / 24.6 | 0.52 | 1.28 / 2.2 | 35.8 / 50.1 | 16 | 174.2 | 150.3 |
| THE PLAIN ONE | 4 / 11.3 / 23.3 | 0.5 | 0.97 / 1.68 | 34 / 47.6 | 16 | 170.8 | 152.3 |
| CYAN'S | 4.1 / 11.5 / 23.8 | 0.5 | 1.03 / 1.78 | 34.6 / 48.4 | 16 | 170.3 | 150.5 |
| KURO'S | 4.1 / 11.7 / 24.2 | 0.5 | 1.18 / 2.05 | 35.2 / 49.3 | 16 | 171.2 | 149.9 |
| MAMMOTH'S | 4 / 11.3 / 23.3 | 0.5 | 1.18 / 2.07 | 34.6 / 48.4 | 16 | 171.4 | 151.8 |
| RODEO'S truck | 4.1 / 11.5 / 23.7 | 0.5 | 1.28 / 2.23 | 35.2 / 49.3 | 16 | 171.2 | 150.4 |
| STRETCH'S limo | 4.2 / 11.9 / 24.6 | 0.47 | 1.18 / 2.05 | 35.2 / 49.3 | 16 | 172.3 | 150.3 |
| FUSE'S van | 4 / 11.3 / 23.3 | 0.5 | 1.3 / 2.25 | 34.6 / 48.4 | 16 | 173.1 | 153 |
| ROACH'S flat one | 3.9 / 11.1 / 22.9 | 0.48 | 0.92 / 1.62 | 33.4 / 46.8 | 16 | 173.4 | 154.3 |
| SEVEN'S needle | 4.4 / 12.5 / 25.8 | 0.47 | 1.28 / 2.18 | 36.4 / 51 | 15.9 | 173 | 147.9 |
| PEACHES' scooter | 3.8 / 10.7 / 22.1 | 0.48 | 0.97 / 1.7 | 33.4 / 46.8 | 16 | 172.5 | 154.2 |
| CHOPPER | 4.1 / 11.5 / 23.8 | 0.52 | 0.85 / 1.48 | 34 / 47.6 | 16 | 170.8 | 151.6 |
| FAT WHEELS | 4.2 / 11.9 / 24.6 | 0.53 | 0.97 / 1.67 | 34.6 / 48.4 | 16 | 172.4 | 150.2 |
| RING | 4.3 / 12.1 / 25 | 0.53 | 1.02 / 1.77 | 35.2 / 49.3 | 16 | 172.3 | 148.8 |
| BATTERING GUN | 4.1 / 11.7 / 24.2 | 0.57 | 1.18 / 2.05 | 35.2 / 49.3 | 16 | 173.2 | 149.4 |
| RAT | 3.9 / 11.1 / 22.9 | 0.52 | 0.85 / 1.48 | 34 / 47.6 | 16 | 170.8 | 151.3 |
| GUN BUGGY | 3.9 / 11.1 / 22.9 | 0.5 | 1.2 / 2.1 | 34 / 47.6 | 16 | 173.3 | 153.6 |
| HOVERCRAFT | 4.8 / 11.7 / 24.2 | 0.63 | 1.07 / 2.15 | 34.6 / 48.2 | 17.2 | 173 | 139.6 |
| EGG | 5 / 11.9 / 24.6 | 0.72 | 1.33 / 3.23 | 31.6 / 40.8 | 17.2 | 174.5 | 146.7 |

## What the measure does not know

- The circle is the car's middle. A wide car still needs more road.
- The driver never makes a mistake by himself. A person hits things, and there PICK-UP and TOUGHNESS count for more than here.
- The hovercraft still misses the third launch pad of the fun track now and then: that lap costs it about 5 s.
- **Open: the hovercraft on the Peak.** About 9 % quicker than the rambler, because it sails over the bends there; its laps differ by 15 s and more. A step less SPEED changed nothing (140.3 instead of 139.6).
- A number changed by hand in the debug panel's own rows holds until the page reloads.
