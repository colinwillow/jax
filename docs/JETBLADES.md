# JET BLADES (the skates she wears)

`src/05zx_jetblades.js`. The skating itself is `05z_blades.js`, not touched: speed, seat, ride height and the up-jet's swing all come from there. The boards are `docs/BOARDS.md`.

- **One skinned mesh for both feet, one draw** (the old skates: six), in the boards' paint (`05zv_boardkit`: `brdGeo`, `brdPaintQ`, `brdMatMk`; no new shader program). Made the first time a hero needs it, fitted to that hero's foot (`jbFit`: ankle, heel, toe, heel width, measured once in the rest pose).
- **The wheels' lowest point is `JBG` = -.1225 under the sole, where the old wheels had it.** Keep it there: the ride height (`BLADES.lift`, `skLift`) is learned from the old wheels, whose maths still runs.
- **The fold** (`jbPose`, k 0 folded .. 1 open): cuffs part (0 - .14), the arms swing the block from behind the heel under the sole about the ANKLE (.08 - .46), the front half folds out to the toe (.3 - .68), the wheels turn down one after another (.52 - .9), fins and nozzle open. Off = the same backwards. Nothing is scaled.
- **The hop** (`05zt_skxform`) is hers as it was. On top: knees up and heels together (`jbTuck`, put back every frame by `brdUndo`), dust instead of the boot flames, a short spurt from the nozzle at k .8. Sounds: `jbSound`; the old ping and knock are held back.
- **The flame** leaves the drawn nozzle: `skJetEmit` is held back inside `skateFeet` and called after the new pose.
- **Paint:** her own paint-shop look or `brdLookOf`; one carved picture (`mark`, an id of `images/decals/decals.json`) on the heel and on the front half.
- **A pair per hero:** `JBD` = the pairs (wheels, chassis kind, nozzle, colours, rim light, mark), `JBH` = who wears which. Made: `blade` (Cyan and everyone without a pair of their own, in their colours), `katana` (Kuro), `truck` (Mammoth), `bug` (Roach). A new one: a row in `JBD`, its outlines in `jbGeo` (side plate, cuff, fins), its hero in `JBH`; wheels further out than 3 cm do not turn flat when folded, they are drawn up beside the block. About 4 - 6k triangles a pair on LOW.
- **Switches** (perf panel, PLAYER & MOVES): `SKATES: JET BLADES / OLD` (jax.jetblades), `JET BLADES FOLDED: ON HER HEELS / HIDDEN` (jax.jetcuff). If anything fails, the old skates are drawn.
- **To look at them:** `node tools/jetblades.mjs out.png [pairs=blade,katana,truck,bug] [ks=0,.5,1] [yaw=90,180] [low=1]` (seconds, no game). In the game: `node tools/boards.mjs --kind=skate --only=jet [--char=all] [--day=DAY] --shots --out=dir`. Showroom: BOARDS.
