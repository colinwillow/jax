# HER HELPER ROBOT (the one she calls from her hand)

Colin, Dec 24: "so that it can actually fold out, so it's not just that stupid box opening and then the robot coming out of it".
Design sheet: `images/reference/helper_robot/` (three candidates; `b_round_puck_shoelace_PICK.webp` is the one built).

- **Body**: `src/12zzx_rb7_helper.js` (hive kit). Above `//@GAME` = the model, the fold, the pose, the face; `tools/hive/view.mjs` (kind `helper`) draws it without the game.
- **Brain**: `src/05w_helperbot.js` as before (moods, hints, hits, where he flies, the button and its fan, her hand). In NEW mode rb7 replaces only `hbBuild, hbWarmStep, hbFaceStrip, hbSeqTick, hbTick` and wraps `hbTap, hbDeploy, hbStow, hbHit`.
- **Switch**: perf PLAYER & MOVES, HELPER ROBOT: NEW / OLD (`jax.hbnew`, reloads). OLD = the old GLB and its case, untouched.

## The folded puck IS the robot
Cut like a pie: two front wedges = his boots, side wedges = shoulder plates over the folded arms, back wedge = his pack with two flaps, front of the lid = chest plate and two hip plates, the hub = his head lying on its back, face up. Nothing is scaled, nothing comes out of nothing.
`hrPose(R, T)`, T 0 .. 1.5 s: boots turn out, legs push up, head rises and tips forward, pack slides in, shoulder plates let the arms go, chest plate swings down, hip plates, hands, ears, brow, lamp. Folding = the same backwards in about 1 s (.6 s if he is turned round halfway).
The odd detail: a real shoelace on his left boot. He checks it now and then.

## What he does (rb7 `HRM`)
- CALL: puck from her belt into her free hand, a toss to her side, he unfolds in the air, boot jets catch him. SIT TIGHT, or HELPER SUMMON: OLD = thrown on the ground, gets up there.
- PUT AWAY: flies to her hand and folds on the way. A second tap while he is busy turns him round.
- She stands still about a second: he lands beside her, stands, looks, taps a foot, checks his lace, hops, sits down after 7 s, dozes after 40 s, dances while her music plays. She runs, is far away, or there is a hint: he takes off again. Walking = planted feet, one at a time.
- An enemy near: turns to it and points. Hard hit: a plate is torn off, lies there, snaps back.
- `R.H` (`hrLive`) = everything the pose reads. `hrMix` blends stand / sit / fly.

Changed on purpose: no light discs on the ground and no shimmer planes; the lamp's beam shows at night, while he inspects and while he points. Hints pulse the seam round his face instead of two ring meshes. His paint is her paint.

## Tests
`node tools/helperbot.mjs out call,away,ground,sit,hint,hit,build,night,cost` (one boot, 3 to 4 min), `?sb=robot` (its test menu has FOLD), the showroom row `helper`, `node tools/showroom.mjs out helper up,moves`.
