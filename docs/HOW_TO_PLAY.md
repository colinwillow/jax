# HOW TO PLAY

`?sb=howto`, PLAY menu > NEW HERE? > HOW TO PLAY. The lesson system is `src/18a_lessons.js`, the place is `src/12zzzz_ophowto.js` (THE MOVEMENT CENTER). It does not start by itself for new players: Colin decides that later.

## Colin's words
> One thing I really think we need to start building for this game is a how to play... interactive things that teach you how to play progressively... I think we should design a new environment just so that we can get all the mechanics down... you don't have a gun yet, you move, maybe some basic melee, jump, double jump, dodge... break it up too, so the first stuff shows the joystick, shows the thumb: left side press to move, then right side press left or right to rotate the camera... swipe up to melee, swipe down to slide tackle... then the next thing highlights, it's a crate, an arrow points to you walk over to it, when you get within range it kinda glows, outline, and the thing pops up that says press and hold here to interact, or maybe it already says it on the button, then you do it, she kicks the crate open. A gun comes out and it says press and hold to equip. Then a target, an arrow over it, it highlights, you walk over and it says press up on the right stick and hold to shoot, you shoot the target, then maybe three more pop up somewhere else, shoot the targets. Then go over somewhere else, a new crate, open it, there's grenades, go through the same process: tap a quick throw, press and hold, pull back like Angry Birds... interacting with doors... In the actual story progression you probably won't get guns or grenades right away. We'll do a little bit of a puzzle without them where you're grabbing stuff, putting things places, finding a key, picking up a sack or a slackjaw and putting it on [something]... We should definitely spend a lot of time making this feel very, very, very good and can teach even a FOUR-YEAR-OLD how to play this game, at least at a rudimentary level. As the game progresses, the first time you see a vehicle, the first time you see rollerblades, the first time you see a hover board, there will be a quick little interactive part of the story progression that shows you how to do it. It's not all at the beginning.

## The rules
- **Show, don't tell.** A painted ghost thumb does the real gesture where the player's own thumb goes; she does the move with it. One or two big words. A pad sees its stick or button, a keyboard its key: whatever was used last.
- The ghost goes the moment the player does it right, and comes back after 3.2 idle seconds.
- **One thing at a time.** The next lesson starts when this one is done. The answer comes from the world: a tile sinks and rings, a gate flies up, a TV drops.
- No failing, no timer, no text box, no popup. SKIP is always there (pad: hold SELECT; keys: Backspace) and gives the reward too.
- One arrow means "go here". Off the screen it stands small at the edge. The thing in reach gets a breathing outline of its own shape.
- Racing ahead counts: a lesson whose `past` is true is done silently. Outside the walls she is put back on the last floor she stood on.

## The lesson table
| Lesson | Where | Shows | Done when | The world answers |
|---|---|---|---|---|
| `move` | hall | left thumb up and down, WALK | she stands on each of 3 tiles | the tile sinks, lights, rings one note higher |
| `look` | hall | right thumb left and right, LOOK | she looks at each of 2 sleeping eyes | the lids spring open, the eye follows her; the shutter flies up |
| `jump` | yard | right tap, JUMP | 2 jumps | bells swing, the padded bar bounces |
| `djump` | yard | two right taps, JUMP JUMP | 2 double jumps | the gong; the wall sinks into the floor |
| `dodge` | gym | left flick, one side then the other, ROLL | 2 rolls | a paper day tears |
| `slide` | gym | right swipe down, SLIDE | 2 slides | the shutter jolts up, pins fly |
| `melee` | gym | right swipe up, HIT | 5 hits | the lowest TV flies out, the rest drop |
| `out` | gym | arrow, GO | she is at the round door | the door rolls apart |
| `open` | hands | the small button, OPEN | the crate is open (kicked, hit or shot) | a fat key hops out |
| `key` | hands | the button, PICK UP; then the stick, BRING IT | she is at the lock with the key | the key flies in and turns, the grille goes up |
| `lift` | hands | the button, LIFT; then hold it, PUT DOWN | the slackjaw lies on the plate | the plate sinks, the needle swings, the shutter goes up |
| `out2` | hands | arrow, GO | she is at the next door | chips and bells |
| `gun` | loud | the small button, OPEN, then PICK UP | she holds the gun | the first phone wakes and stands up |
| `shoot` | loud | right thumb up and held, SHOOT (pad RT, mouse) | the first phone falls | glass, a slam, chips |
| `shoot3` | loud | the same; TURN when it is beside her; UP / DOWN on pad and mouse only (a thumb's shot lifts itself) | three more fall: one low, one high, one rolling | each slams down on its back; the door goes up |
| `out3` | loud | arrow, GO | she is at the next door | bells |
| `toss` | far | THROW, thumb on her grenade button (pad LB, key G) | the pile of six old screens has fallen | they burst apart, the instructor is in full view |
| `sling` | far | PULL BACK: the thumb drags the button down and lets go (pad, keys: HOLD) | the instructor has fallen (a quick tap only makes him wobble; the third brings him down) | he comes apart, his pieces roll off the path, the door is behind him |
| `out4` | far | arrow, GO | she is at the door of room 5 | bells |
| `f_jump` `f_djump` `f_roll` `f_slide` `f_hit` `f_shoot` | everything | the same hands, but only after 3.2 s of standing still (`LES.need`): she is in a run | the move, near its own thing; or she walked round it | a letter of the board turns: W A L K E D |
| `f_nade` | everything | THROW | the dark phone has fallen | it goes over backwards and is the bridge out |
| `f_out` | everything | arrow, GO | she is through the last door | bells, then 1.9 s later the game (`navGo`, `JAX.ht6.stay = 1` keeps a test in the room) |

## Add a lesson
One row, anywhere after `18a_lessons` has loaded:

```js
lesDef('jump', { g: 'jump', t: 'JUMP', n: 2,       // the gesture (LESG), the word, how often
  to: () => [x, y, z], r: 5,                       // the arrow (world); in reach at r metres, before that the arrow leads
  glow: () => [mesh],                              // meshes that get the outline (kit geometry: they need the aN attribute)
  ok: s => s.ev.jump,                              // worked once. s.ev: jump djump roll slide melee
  win: k => {}, done: skipped => {},               // the world answers: each time, at the end
  past: () => false });                            // she is already beyond it
lesPlay(['jump'], { replay: true, end: () => {} });
```
- `when: () => true` instead of `lesPlay`: the lesson starts by itself the first time that is true, once per player (`jax.lessons`).
- `lesPop([x, y, z], strength, note)` = the shared happy answer.
- A new gesture = one row in `LESG`: thumb, path, press, her own demonstration, pad button, keys.
- Debug panel, PLAYER & MOVES: LESSONS forgets the seen ones. `JAX.les.st()` = what runs now.

## Later: how these rows will look
Not built. Each needs its own gesture row in `LESG` first, with the real control read from the code.

| First time she sees | `when` | `ok` | The world answers |
|---|---|---|---|
| a car | a car is in reach | she has driven 15 m | it honks |
| rollerblades | she wears them | one push, then one jump | sparks, a bell |
| the hover board | she stands on it | one turn each way | the board purrs |
| the jetpack | she has one | 1 s in the air on it | a flock flies up |

## The place
- One chain along +z, x -6..6: hall z -14..5, yard 5..18, gym 18..40. All its words stand in `HTN`.
- Gates: `A.gate[i]` with `E.w[i]` = where it should go; `htoOpen(A, i)`.
- Her hands stay empty here (`HOL.on`), and `body.howto` hides the buttons that have not been taught.
- Guns and grenades (rooms 3 and 4) must stay separable: in the story she gets them much later.

- RELOAD IN THE MIDDLE: `lesPlay(ids, { save: 'key' })` writes each finished lesson to `localStorage[key]` (here `jax.howto`). Coming back, the finished ones are skipped silently, their gates stand open and she starts at the z of the next one (`HTAT`, or `at: { id: z }` on a room). When the row is finished the note is deleted, so the next visit starts at the front. The debug button that forgets lessons clears it too.
- LIGHT: `time: 'DREAM'` in the place's definition (12zzzz_opkit; every other place still opens at NIGHT). Day and evening work through the usual time buttons.
- CAMERA: a lintel needs a THICK body (over .6 m), or the camera sits inside it. The round door, its ring and the gong step out of the picture when she is past them and the camera is not. The wall that sinks takes its body with it. With the slackjaw over her head the camera eases up and back.
- MORE ROOMS: each its own part (`12zzzz_ophowto2` hands), pushed on `HTMR`. A room borrows lights while she is in it (only 12 exist). Take the part out of PARTS and the rest still joins.
- Nothing can be lost: a key thrown over the wall and a slackjaw thrown out of the room go back to their spot. SKIP always leaves the way open.
- A row may change half-way: give it getters (`get g()`, `get t()`) and a `gid` that changes with them.

### Room 4, the far room: what this place does differently (`12zzzz_ophowto4.js`, all of it only while she is in here)
- The game's quick throw always flies its full 24 m. While THROW / PULL BACK is up, a throw roughly towards the target lands on it (`ht4Kind`) and goes off on touching it.
- opkit's floor was not in `solidAt`: grenades fell through it and went off 66 m below. Now stopped in every opkit place (`12zzzz_opkit.js`).
- Holding the button past .2 s without a pull is a CANCEL in the game; while THROW is up it is a throw. The fuse does not run in her hand.
- The grenade button hangs on the weapon rail, which is hidden here, so this place puts it where it belongs itself, also after a turn of the phone.

### The instructor (`12zzzz_ophowto5.js`)
Four small ones on tyres (`HT5.at`: x, z, how awake he starts), one geometry, about 3 draws each, hidden beyond 24 m. Only the head moves. A success = one brow, a finished lesson = awake and a nod, for 1 to 2.4 s. The big one's head lands upright in room 4 and wakes up. No words, no sound.

### Room 5, everything (`12zzzz_ophowto6.js`)
- Every thing leaves a way round at the walls. Done but still standing before it (a jump on the spot, a slide too short): after 1.1 s the bar and the block sink, the beam lifts (`HT6.way`).
- The block and the beam step out of the picture once she is past and the camera is not.
- The finale does not use the crate, the key and the carrying: it is a run.

### Found late, worth knowing
- PICK UP is only offered for what she faces or within .45 m. A child stood in the open crate with the key at her heels: no button, no hint. The key is now offered at 1.1 m, all round (this place only).
- Skipping OPEN, or a reload after it, left the KEY lesson without a key. The crate now bursts by itself.
- Upright, the grenade button must stay well above the spot where the hand shows JUMP.

## The painted sheet
`images/ui/lessons/sheet.webp`, made by `tools/lessons/sheet.py`: the fills are real paint cut from the carved icons, the outlines are laid by the script. The image service had no credit left, so no fully painted sheet could be made. Replace it with a painted one of the same 4 x 4 cells when that is possible.

## Tests
`SHOTS=1 node tools/lessons/play.mjs <outdir> touch` (also `pad`, `keys`, `idle`, `wrong`, `ahead`, `turn`): real touch events, a pretend pad, real keys. `live` = boot once, then jobs on port 9556.

## Handover (Dec 25)

**The light** (docs/PASSES.md). `times` in `opDef('howto')` = day, evening, night (the default), dream: about a quarter to a half of the kit's own light, so the hour only tints dark surfaces. One warm lamp glides to what the arrow means (room 1 spends light 11 on it, the others their 10; `HTO_W` is its colour). Floors are a third darker than before, the throwing lines too. Mean brightness upright in dream: 65 to 95, the night alley 56.

**Grenades** land on the floor in every opkit place: `solidAt` in `12zzzz_opkit.js` asks the same floor as her feet (`def.floor`). Checked by throw in noodle lane, stair alley and canal; the night alley (not an opkit place) was right already. When testing: a blast at her feet throws her 8 m up, so measure from the floor, not from her.

**What stands.** Five rooms, 27 lessons, from the first tile to the last door, which loads the normal game. `?sb=howto`, the HOW TO PLAY row in the PLAY menu, LESSONS in the debug panel forgets what was seen. It does not start by itself for new players.

**Parts.** `18a_lessons.js` = the lesson system, nothing about the place in it. `12zzzz_ophowto.js` = room 1 and what the rooms share; `..2` crate, key, carrying; `..3` gun; `..4` grenades; `..5` the instructor; `..6` the finale, the street and the tree outside.

**Rules that cost time to learn**
- The player's own press ends her demonstration before anything is judged (`lesEvents`, `LES.bz`). Without that a child who copies her at once is ignored for 1.5 s, on every move lesson.
- The stick of WALK and GO is pushed towards the arrow (`LES.dir`) and let go, on keys the matching key lights. It used to pull back as well, while the arrow pointed ahead.
- What she does by herself (`LES.ghostly`, `LES.demo`) never counts.
- A lesson of the finale counts only near its own thing: she lands from the block with a roll, and that ticked ROLL off.
- After a skip or a reload the world must be as if the lesson had been done: `done(skipped)` has to make the key, open the gate, fell the phone. Test that, not only where she stands.
- Signs: one big word. Two lines on a 3.6 m sign cannot be read on a phone.

**Testing** (`tools/lessons/play.mjs`, see its head). One browser, one job at a time: two jobs at once spoil each other. A fresh server has no pad: a probe must set `__padOn` and send `gamepadconnected`. The test browser draws 3 to 7 frames a second: hold a pad button 400 ms in a probe. SKIP works on pointerUP.

**Open**
- A real iPhone and a real pad; sound by ear; the menu card.
- The finale's length for a real player (the brief says 30 to 60 s).
- The look: rooms 4 and 5 have dressed walls now (`htoWalls` in part 1: piers, pipe, windows, machines). Room 2 is too full of things for that helper, room 3 has its targets on the walls; both still want a pass of their own. The dark towers behind the walls (`opSkyline`) are flat shapes, in every opkit place.
- The first vehicle, blades and hover board lessons are not begun. `lesDef` with `when` is made for them.
- The bright bits left: the three tiles of room 1 (they are the target), the pink on her and on the floor of room 2. Room 2's gate fills the picture upright.
