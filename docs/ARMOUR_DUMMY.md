# ARMOUR DUMMY (?sb=dummy)

**How it feels to hit her, and how she fights back: [COMBAT_FEEL.md](COMBAT_FEEL.md)** (hit reactions, plate by plate damage, levels, switches).
An EXPERIMENT (Colin: "a test dummy, a version of herself wearing armor, and you can shoot off the armor ... exploring what gore might look like ... it could be something you turn on"). Dev list, folder CHARACTERS. Nothing of it runs outside this sandbox.

- **Three armoured fighters**: one stands, one walks, one fights back lightly (a nudge, 1 point; none in GOD mode). Under the armour: T-shirt, trousers, shoes, always whole. Chest + hip plates only shift.
- **Buttons**: RESET, ARMOUR OFF, GORE (OFF by default, saved in `jax.dummy.gore`), GOO: RED / HOT PINK (only with gore on). The same in the perf panel under ENEMIES + HER HEALTH; the armour's numbers and SUIT HEALS are under HERO (docs/BREAKAWAY.md).
- **The armour** is `12zzv_breaksuit`, run for three targets in turn (`dumDo` puts one of them in `BSU.T`). A plate still over the spot: the hit feeds the armour. Bare: it is hers (`dumHit`), and still strips the armour that is left; she only loses health once all of it is off. Under fire she stands and takes it; she walks or punches again half a second later. A dummy that has lost a part does not heal.
- **GORE OFF**: she is thrown on her back and shatters like every beaten hero.
- **GORE ON** (`12zzx_dumgore.js`): made the first time it is switched on (about .45 s in the test browser). Over a bare part, about 2 points take off a head, an arm, a lower leg. No head: she drops. No leg: she crawls; one more hit, or 6.5 s, ends it. Rocket or grenade as the last hit: she bursts into 8 pieces.

## How it is built
- **The wreck system** (docs/WRECKS.md) does the work: `wkBake` closes the cuts and puts all pieces in one mesh, `wkLoose` / `wkBodies` fly them, `wkLeak` / `wkDrop` are the goo. Hooks added there, all without effect on robots: `wkBake(..., more, slots, slim)`, `C.rim`, `C.lid` (own way to close a cut), `K.stump` (a stump on a living bone), `W.skin`, `K.flesh` + `K.land` (no metal sounds or sparks), `WRKD.deep` / `hl` (goo shades).
- **Her living body** stays her own skinned mesh. Its triangles are split once along the cut planes (`dumSplit`), so a part goes by leaving its triangles out. Torso and hips are never cut.
- **Goo colours**: `DUMGOO`. **Sound**: `dumSlap`, generated (smack, short drop in pitch, squelch).
- **Caps**: the wrecks' own, but this sandbox lets 14 loose pieces lie about on a phone instead of 6. `WRK.lim` still caps the goo at 40 drops.

## Check
`node tools/dummy.mjs <out> armour,end,limbs,crawl,burst,goo,touch,hits,cost [DAY|NIGHT]`

Cost, LOW, upright, all three (budget 160 draws / 220k triangles): whole, gore off 94 / 147k; armour off 99 / 149k; whole, gore on 101 / 160k; all three burst 89 / 119k.
