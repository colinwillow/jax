# SPEED AND MEMORY: the loop

Measure a fixed route > pick the ONE biggest waste > fix it > prove it with the same route > write it here > next.
Rules: a cut you can see is reverted; nothing changes how it plays; anything risky has a switch (perf panel, PERFORMANCE).
Budgets are in `docs/BUDGET.md`. This page is the log.

## Handover, Dec 25 2026

**Where it stands** (LOW, held sideways, this server; counts are real, ms are not a phone's). The line is 160 draws / 220k triangles / 250 shaders.
| | still | moving, mean (heaviest) | shaders held |
|---|---|---|---|
| Mother Match | 110 to 115 draws, 192 to 209k | 202, 223k (266, 294k) | 228 |
| street | 105 draws, 126 to 128k | 119k (235, 236k) | |
| city (item 62, one run) | 165 draws, 220k | 190k (247k) | 265 |

Mother Match and street: items 59 and before, two runs each. **Nothing in items 1 to 62 was measured on a phone.** What only a phone can tell: the graphics chip's time, Safari's memory and heat.

The loop was ended on Dec 25 on Colin's word. Nothing is half done in the code; the list below waits for an order.

**Open, in the order I would take it**
0. **Found, not fixed: a likely look fault on phones.** `spotDetect` (`src/12h_territory.js`) looks for key green in a hero's picture to give the spots the hero's colour. It draws the picture into a canvas, which throws for compressed ones and is caught: 11 times in one city or street run. So a hero with key-green spots may show them green, or plain, on LOW. Which heroes have them was not looked up. Cure: find it out offline and keep a list, or read the plain file. The same trap may sit in `07_player.js` (the cloth mask) and `08_select.js` `tswTexPix`; neither threw in the city or the street, title and menus were not looked at.
1. Mother Match's heaviest moving frames (up to 294k): her body 12.3k and her gun 3.8k at 4 m, the big ones (`biglug` 6.7k each and a shadow; a thinner one lost its stripes), near robots 4 to 6.4k each (far ones 1.9k), the arena 6.6k, near wasps 1.8k each (far 480), the hero car's body 6k. Other heroes, guns and car bodies in a far shape: tried, about 1k a frame with one bot (see "Tried and left out"). THE PIT's crowd shape (about 1k faces) is the untried idea for far robots.
1b. The city's building pieces (`shardOf`): about half of the triangles sent lie outside the picture, because a piece is drawn whole when a corner of it shows (sampled, not a full count).
2. The street's heaviest moving frame, 236k.
3. The guest's phone in an online match: 129 draws / 210k upright, 159 / 270k sideways (middle of three figures each, measured before the mirror fix of item 49). `tools/netplay.mjs` + `tools/onlinecost.js`; `docs/ONLINE_BATTLE.md`.
4. Four-car races: the cube 259 to 305k, the city's waiting card 249 to 283k, THE PEAK sideways at night 235k. Agree with the RACING worker.
5. Battleground's gate sideways, 161 draws / 226k on 3358 (`tools/battle/fight.js`); LONGWAVE sideways under siege, 182 / 290k. Agree with their workers.
6. The open world: 313 to 381k triangles in some views, about 2.5 MB of garbage a frame (street 1, match 1.5), 256 shaders.
7. Not done: the comparison with build 2898 again, the fun track's two 768 x 1024 light pictures, guns in half floats, the street's download.

**What bites**
- One run a time for ms; two at once are fine for counts. Compare by turning a switch inside ONE run (off, on, on, off): fights differ by 10 to 20 % from run to run.
- A test camera set by `camHook` is not the game's camera: rules that ask `camera.position` in `update` (`tsBehind`, near / far shapes) still answer for hers.
- A mesh with `isMesh = false` is not seen by `renderer.compile` either: its shader is then built in play.
- **A compressed picture can't be drawn into a canvas.** Code that reads a map's pixels throws on LOW, often inside a quiet `catch`. Check `map.isCompressedTexture`, and look for this whenever a picture joins `tools/lowsheets.mjs`.
- Installing the packages in `tools/` makes `bump.sh` shrink other people's textures. Remove `tools/node_modules` before shipping.
- "Thinner than half a dot" only works for slivers beside big faces. On a dense shape (a gun, a hero) every triangle is that thin at 40 m, and all of it would go: those need a far shape.
- Checks: `bash tools/check.sh --boot` after every merge, `--street` for the street, `node tools/links.mjs mother,battle,longwave,pit,race` for shaders built in play.

## The route: `tools/route.mjs`

    node tools/route.mjs <label> [title city street alley mart track fun fight swarm] [--cmp=<label>] [--root=<checkout>] [--who]
                         [--why=fn,fn] [--eval=<js>] [--shots=<dir>] [--live] [--rapier=<dir>] [--out=<dir>]

An upright phone page on LOW with a seeded random and a virtual clock (33 ms a frame), so two runs see the same things. It stands at fixed
stations, then moves, and writes one JSON per label; `--cmp` prints now <- before. `--who` names what costs script time, garbage and draws.
`--root` measures another checkout: keep one of the old build beside this one (`git worktree add ../base2898 d9a2fa87`).
`--live` serves the game the way the deploy ships it (code without comments, assets asked for by content).

What it can NOT show: graphics card time (GL is stubbed or drawn in software), Safari's own memory, heat. Its ms compare two runs on the SAME
quiet machine, nothing else; its counts, MB, garbage and download are real.

## Build 2898, the line we compare with (before the big push)

| place | draws still / moving (max) | k tris still / moving | script ms | p95 | garbage KB a frame | textures MB | JS heap + arrays MB | programs | download MB |
|---|---|---|---|---|---|---|---|---|---|
| title | 161 / 130 (168) | 124 / 117 | 29.2 | 46.7 | 2209 | 44 | 90 + 116 | 205 | 35.1 |
| city | 160 / 178 (255) | 293 / 180 | 39.8 | 100.9 | 3109 | 131 | 128 + 160 | 308 | 37.6 |
| street | 98 / 89 (137) | 192 / 136 | 18.4 | 26.8 | 1085 | 144 | 144 + 182 | 295 | 39.8 |
| alley | 88 / 82 (98) | 108 / 97 | 14.2 | 21.8 | 513 | 141 | 98 + 181 | 286 | 38.7 |
| mart | 67 / 64 (84) | 65 / 66 | 10.8 | 17.4 | 395 | 127 | 81 + 134 | 250 | 38.0 |
| race track | 67 / 49 (79) | 186 / 152 | 15.3 | 25.2 | 906 | 126 | 92 + 162 | 247 | 39.4 |
| fun track | 100 / 121 (141) | 172 / 164 | 21.7 | 33.9 | 1586 | 128 | 100 + 172 | 270 | 38.1 |
| hive fight | 162 / **353 (387)** | 310 / 276 | 30.0 | 48.5 | 1331 | 131 | 121 + 151 | 304 | 37.6 |
| battleground | 76 / 74 (90) | 154 / 123 | 14.4 | 24.7 | 722 | 118 | 82 + 127 | 242 | 36.2 |

## Done

1. **A new build no longer downloads the whole game again.** Every asset was asked for as `?v=<build>`, so each deploy made the phone fetch
   all of it. The deploy now writes `assets.json` (file > stamp of its content) and `index.html` asks for each file by that stamp: a file that did
   not change keeps its address, and stays in the phone's cache. Off: localStorage `jax.stamps` = 0; on the deploy side `CF_STAMPS=0`.
   In the repo `STAMPS` is empty, so a local server behaves as before.
2. **The shipped code has no comments.** `tools/leancode.mjs`, run by the deploy: 14.2 > 11.2 MB of text, 5.05 > 3.69 MB zipped, same line numbers.
   It re-reads what it wrote and compares every token with the original; a part that differs in any way ships as it was. It also writes letters
   past Latin-1 as escapes: one such letter makes a browser hold the whole string at two bytes a letter. Off: `CF_LEAN=0`.
3. **Building the city writes less.** A block's faces go straight into the arrays (no identity first), the pose matrices are pooled, and only the
   filled part is sent to the card. `JAX.shardCheck()` compares every face with the plain formula.
4. **The title's floor test looks at the floor near her.** It cast a ray through 604 stage pieces for her shadow and boots; it now keeps the
   triangles within 2 m of her. `JAX.selFloor` has both ways (`down`, `ray`).
5. **Walkers, hives and nests: one draw a material, not one a part** (`src/04r_rigid.js`). A walker was 19 draws, a beacon about 60, a nest about 30.
   Their parts are now the bones of one mesh; they move, hide, get repainted and break off as before. Hive fight, moving: **350 > 192 draws** (same code,
   switch off / on). City, moving: 178 > 135. `JAX.rigid.check()`: every part within .015 mm of its old place. Perf PERFORMANCE: RIGID BATCH (`jax.rigid`), live.
   For your own many-part thing: `rigidBatch(group)` once it is built (opaque plain meshes; parts may move freely after).
   The first try moved the hive's painted marks: passes that read a vertex before its bone need the part's place (the weights carry a mark, see the file).
6. **One program for one shader** (`src/00m_pshare.js`). three.js finds a compiled program by a long key, and two keys can end in the same text (a patch
   that changes nothing, a setting the shader never reads). The finished text is now compared before it is compiled. Same code, switch off / on:
   city **317 > 276 programs**, title 204 > 174, and 52 compiles fewer on the way into the city. The shaders are the same, so the picture can't differ.
   Three small hooks in `vendor/three.module.min.js` (`globalThis.PSHARE`): **a new three.js needs them again**. Perf PERFORMANCE: ONE PROGRAM A SHADER
   (`jax.pshare`), next load. Not measured: how many MB and seconds that is on an iPhone. `src/07_player.js` also lets go of a model file's bytes once it is loaded (about 5 MB).
7. **The same corner once** (`src/00n_weld.js`). Our kits write each triangle's corners out in full; `geoWeld(g)` keeps identical ones once + an index.
   Exact to the bit (`jax.weld` = `test` checks every corner: 0 of about 190,000 differ). Guns, boombox, beat 1's stone kit + vines, sky rings.
   Hive fight, switch off / on: geometry on the card **47.3 > 36.5 MB**, arrays in JS 158 > 148 MB. It costs about 0.15 s behind the loader (this server).
   Perf PERFORMANCE: SAME CORNER ONCE (`jax.weld`), next load. For your own kit: `geoWeld(g)` on the finished geometry before it is first drawn; after it,
   corners are not three in a row any more (`geoIx(g)` walks the triangles). Not for the cars: they are cut apart by triangle.

8. **Nothing unseen on the card** (`src/00q_offcard.js`). `route.mjs --tex` (new) lists every texture on the card, its file or maker, and whether a draw
   used it. Two finds: the boot's stand-in sky light (6 MB, never drawn once the painted sky's light is in) is let go once and never made again; the words of
   all 19 title menus (8 MB) go to the card when their menu is first drawn, not at boot. Title **45.8 > 31.4 MB** of textures, hive fight **120 > 106 MB**.
   The files still load at boot. A menu opened for the first time sends its words then: about 2 ms a word on this server, not measured on a phone.
   Perf PERFORMANCE: UNSEEN PICTURES (`jax.offcard`), next load. A render target's `texture.dispose()` frees nothing in three: call `renderTarget.dispose()`.

9. **The boxes near a point** (`src/12zzzz_boxgrid.js`). The floor under a thing, the walls around it, a raindrop's landing: about 700 times a frame each walked
   all ~480 unbreakable boxes. `for (const b of stNear(x, z, r))` walks the few near it: the same boxes in the same order, and the test itself still reads the live
   box. A box that has ever moved is in every list. `jax.boxgrid` = `test` compares each answer with the plain walk: **0 of about 1.5 million differ** over all nine places.
   Script a frame, switch off / on, side by side: fight **25.8 > 24.6 ms**, city **31.7 > 30.7** (this server; the functions changed account for about 1.2 to 1.4 of it).
   Perf PERFORMANCE: NEAR BOXES ONLY, live. For your own walk over STATIC inside `update`: `stNear(x, z, r)`, r up to 1.5 m. A box that never moved and jumps more
   than 1 m into the way is seen one frame late.

10. **A start doesn't ask again for code it already has** (CODE STAMPS: `index.html` CODE, `codePage` in `tools/leancode.mjs`, written by the deploy). The code is 468 files
   (322 before the push), and every start asked the server about each one. The page now carries the first 10 letters of each file's sha-256; a copy the browser holds
   under that name is used without asking, after its content is checked. `node tools/codeload.mjs <rtt> <Mbit>`, code all in, same build again:
   150 ms / 5 Mbit **1.28 > 0.32 s, 468 > 0 requests**; 60 ms / 20 Mbit 0.38 s both ways. A new build with 12 changed files: 1.43 > 0.39 s, 12 requests. A first visit costs
   the same. The test server answers at once; the live one looks each file up, so it should gain more (not measured). A wrong copy under a right name is noticed and
   fetched fresh (tested). Off: perf PERFORMANCE: CODE STAMPS (`jax.codestamps`), next load, `CF_CODEST=0` at the deploy. Works from the first deploy that has it.

11. **Copies travel light; guns are cut once, not number by number** (`src/00_core.js` UDL, `src/12qc_unfold.js`). three copies a thing's `userData` through JSON, and a mesh, material
   or texture kept there was written out whole, pictures as PNGs in letters. A copy of the hero you are playing: **about 0.65 s and 53 MB of text > 1 ms and 6 KB**, every other value
   the same (340 compared). On the way into play that was **1.74 > 0.02 s** (her mirrored clips); it also hit whenever a bot or player wearing her hero appeared. The copy now gets
   `{ lite: 1 }` in place of such a thing. In a real match (`?sb=territory`, one bot, switch off / on): the bot appearing **572 > 1 ms**, memory held after it **135 > 106 MB**. Perf PERFORMANCE: LIGHT CLONES (`jax.udlite`), live. **Never read a mesh or texture from a copy's userData**: it never was one.
   The guns' unfolding cuts: 1.52 > 0.28 s at every start, 0 of 8.05 million numbers differ. `node tools/bootwho.mjs "go=1"` (new) says what a start spends its script on.

12. **The slow frames** (`route.mjs --spikes`, new: what the slowest tenth of the frames does that the middle half does not). Five finds:
   - *Shaders made in play* were the worst ones (15 to 45 ms each here). `src/12zzzz_lastcall.js` asks once more, at the loader's very end and after every late patch, for the shaders of what
     stands within 70 m of her. Made after the start (fixed route, switch off / on): city **14 > 4 to 7**, fight **12 > 6 to 7** (it varies by run); held in all: the same (283 / 284, 278 / 278). It takes 1.3 to 1.9 s behind the
     cover on this server. Perf PERFORMANCE: LAST CALL (`jax.lastcall`), next load. About half of them were my own rigid batches (item 5): warmed plain, drawn skinned.
   - *The HUD's places* were searched again 3 times a second: **3.9 > 0.1 ms** in that frame. The answer is kept while nothing moved; `jax.hlaymemo` = `test` works out both: 0 of 230 differ.
     HUD PLACES REMEMBERED, live.
   - *A block of city leaving* drew new faces on cubes that left next: **0.54 > 0.34 ms** a frame on a run. Same 152,206 faces after it. CHUNKS GO IN BATCHES (`jax.rcbatch`), live.
   - *The "who added this" label* (for the crash and slowdown reports) wrote a call stack for every new thing, about 0.3 ms each in play. Now kept per geometry; street tiles say their own name.
   - *three.js asked for three error logs a shader*; now only when a shader failed to link (one more hook in `vendor/three.module.min.js`, marked CYANIDE: **a new three.js needs it again**).

   The route's clock used to stop 32 ms into a frame, so the game's own "at most 4 ms on this" limits never came in a slow frame: worst-frame numbers from before this item are too high.

13. **Same lights, same number** (`src/00s_lightver.js`). She is drawn in a pass of her own with other lights than the world, so three.js saw the lights change twice a frame and gave each change a new
   number; 14 (city) to 20 (fight) lit materials a frame then worked out their whole shader key again, to land on the shader they had. The number now follows the content.
   Drawing, by profile: city **4.5 > 3.9 ms**, fight **5.7 > 4.9 ms** a frame; by switching it live in one run (all of `render`, 112 frames each): 19.2 > 18.1 and 18.4 > 16.7.
   `jax.lver` = `test` works the key out anyway: about 35,000 checks, 1 late by a pass, which the old way was too. First try had 8 to 11 wrong frames on the title's gun: its key reads another
   material's patch list, and only the waste kept it right. So **a patch on any material (00_core FIXED PATCH ORDER) starts the numbers over**. Two more hooks in
   `vendor/three.module.min.js` (`globalThis.LVER`): **a new three.js needs them again**. Perf PERFORMANCE: SAME LIGHTS SAME NUMBER, live.

14. **Small sheets** (`src/00t_smallsheets.js`, LOW only). A 512 picture is 1.33 MB on the chip however small its file is; compressed (KTX2) it stays a quarter of that. `?sb=street` **158.9 > 96.7 MB**,
   city **123.3 > 65.3**, race track 72.8 (all right after the start, turning on the spot; after a run the street was 151.3 > 87.7).
   - *Loose pictures* (47: effects, guns, ground, cars, mart): `images/low/*.ktx2`. *Models* (36, never a hero): `<name>.low.glb`, the same file with only its pictures swapped. Both are drawn offline by
     `node tools/lowsheets.mjs` (`cd tools && npm i` first), at the 512 a phone already drew them at. **Changed a picture or model in that list? Run it again**, or phones keep the old one. A new picture: a row in its SHEETS.
     It measures the error against the plain 512 picture (34 to 56 dB) and takes the finer coder where the small one shows.
   - A start straight into a place no longer makes the title's light picture (6 MB; made when the title is first shown). The mart / alley floor and wall sheets are 512 on LOW (10.7 > 2.7 MB). The sky's cube
     is as fine as the sky picture itself, not 1.6 x finer (7.8 > 3.1 MB; one hook in `vendor/three.module.min.js`, `$cube`: **a new three.js needs it again**).
   - Cost: about 0.5 MB more to download in a phone's first visit (39.9 > 40.4 city, 45.2 > 45.8 street). Loaded once, never freed and rebuilt; any failure = the plain file (`JAX.smallsheets.who`).
   - Side effect in the street: LOAD GUARD (over 120 MB at load) used to trip there and skip the rehearsal and PROGRAM KEEP. It no longer does.
   - `JAX.mem()` counted light pictures and shadow maps a third too big (smaller steps they don't have): fixed, about 7 MB less in the street. The numbers above are all with the new count.
   Perf PERFORMANCE: SMALL SHEETS (LOW) (`jax.smallsheets`), next load.

15. **The street gate** (`bash tools/check.sh --street`, about 3 min; `tools/streetgate.mjs`, the line in `tools/streetgate.json`). `?sb=street` on LOW from 10 fixed cameras: fails at **+3 MB** of textures
   (at the start, or after all ten places) or **+10 draws** in a view. The same build three times: textures equal, draws within 2.2. An agreed rise: `node tools/streetgate.mjs --save "why"`; the whys are kept.
   What a switch costs: `--ls='{"jax.x":"0"}'`. The line (3149): 88.7 / 92.8 MB; start 177 draws and downtown looking west 150 are the heaviest views (**the start is over the 160 budget**).
   It does not see: enemies, rooms you walk into (arcade, laundromat, mart), milliseconds, triangles (they are in the file, not judged).

16. **Boxed numbers** (one word in `12zzzz_sidestreet.js`). `new THREE.Vector3('YXZ', 'YXZ', 'YXZ')`: a rotation order had slipped into the place of a size. Once ONE vector holds something that is no number, Chrome
   stores the numbers of ALL vectors as little objects from then on, and every write to any of them makes 12 bytes of garbage. The street: **3,100 > 1,480 KB a frame**. No clear change in ms on this server.
   This is Chrome's way of storing numbers; Safari does it differently, so **an iPhone most likely gains nothing here**. Desktop does.
   - The route now looks for it in every place: `ERR BOXED NUMBERS: somebody gave a Vector3 something that is no number`; the street gate fails on it. Who: `--js-flags=--trace-generalization` names the line.

17. **One far DOWNTOWN** (`src/12zzzz_farweld.js`). DOWNTOWN's 22 houses share one material and one origin, and from 17 m on each draws its fixed far shape. From 40 m on those same shapes are now ONE mesh.
   Start of the street **177 > 157 draws** (average of 48 frames, limit 160). The picture is the same: 0 of 50,000 pixels differ, also with all 87 breakable things broken (copied over in place).
   Cost: 1.65 MB of geometry, 18 ms once at the first far look. It goes up to about 14k triangles over when only a corner of DOWNTOWN is in view. Next to do the same way: street furniture (52 meshes), plants, tram track: same material.
   Perf PERFORMANCE: ONE FAR DOWNTOWN (`jax.farweld`). Pair: `images/feedback/bigpush/speed/r13_farweld.jpg`.

18. **The squids in held views** (`00d_skylife`): whenever a tool held the camera (`JAX.camHook`: the route's stations, the street gate, placelive) all six sky squids were drawn, in view or not: every still view read up to 28k triangles
   (+ 14k in the puddle mirror) too high. In play they were always tested properly. They are now tested against the held view. Still-view triangles from before build 3180 are too high by that much.

19. **The loading helpers end** (`src/00u_letgo.js`, all machines). Eight workers (4 for models, 4 for pictures, those with 17 MB of memory each) lived for the whole session; no counter of ours sees them. 25 s after
   the last work they end; the next load starts new ones by itself. Perf PERFORMANCE: LOADING HELPERS (`jax.helpers`), next load.
20. **No second copy of compressed pictures** (same file, LOW). Three keeps a picture's unpacked data for good, only for a lost context. The small file is kept instead; 20 s after the picture went to the chip its data goes, and after a lost
   context it is unpacked again before anything is sent (`ktlAll`, first line of `ctxReload`). The chip's copy is never freed or rebuilt. Tested: context lost on purpose in the street and the city, 65 of 65 and 57 of 57 back, same picture.
   - A picture sent again after its data went would be black for a moment: `JAX.letgo.KTL.miss` counts it, `.who` names it. 0 in street, city, fight, track, mart, alley.
   - On the way: `t.clone()` made three send the same picture again for every new concrete wall. Copies of compressed pictures no longer do.
   Perf PERFORMANCE: PICTURE COPIES (LOW) (`jax.ktxcopy`), next load.
   **19 + 20 together, the game's whole process as Linux counts it (one run each): street 1,024 > 913 MB, city 935 > 888 MB.** The kept files (17 MB in the street) sit in the browser's own process.
   A phone's numbers will differ; Safari shows them only with a Mac attached.

21. **The borrowed clips without the body** (07 `clipSrc`, `tools/clipsonly.mjs`, all machines). 26 heroes move with CYANIDE CLASSIC's clips, so her whole model came down for every player though she is off the roster: the largest file
   of the game. Now her skeleton + 59 clips only: 2,693 > 1,015 KB at the title and everywhere. Compared clip by clip on five heroes: 17,464 tracks, same keys, at most .025 degrees apart.
   - Two traps. Her own loader finishes her clips IN PLACE after "keeping" them, so borrowers get the finished ones (on the title only the title's, the others at the first hero loaded in play): `clipSrc` does the same through the shared
     `clipSeam`. And 16-bit turns must be normalised after loading, or three's slerp snaps at the loop seams (.4 degrees).
   - After changing `cybergirl.glb`: `node tools/clipsonly.mjs models/characters/cybergirl.glb`; `check.sh` fails when it was forgotten.
   Perf PERFORMANCE: BORROWED CLIPS (`jax.clipsonly`), next load.

22. **The hero name cards** (08 `ncardAhead`, all machines). All 23 (2.7 MB) were fetched as the script started, in front of what the title waits for. Now the hero's own + two to each side; the first step to another hero fetches the rest.
   Title 36.1 > 34.2 MB. Perf PERFORMANCE: NAME CARDS (`jax.cardsall`), next load. With it: GRIM's card on the 3-D plinth asked for a file that does not exist (hero_new.webp; his is grim.webp).
   - Files listed twice by the route are cache hits (same address) except two: `kit.js` (v=65 from 00_core, v=63 from slice_arch) and `BufferGeometryUtils.js` run as two modules each. ~20 KB zipped; joining them would make the two
     sides share materials they keep apart today, so left.

23. **Hidden pictures the page kept** (all machines). Counted for the first time by catching every canvas / unpacked picture as it is made (117 canvases, 61 MB in the street; 50 loose pictures, 74 MB unpacked). An iPhone has a hard limit
   for canvases, past which they draw nothing.
   - The TV-look overlay (index.html CRTOV) is a canvas at the phone's full resolution: 11.3 MB, drawn for the loader, then only hidden, all through play. 4 s after hiding it is let go; it draws itself again when shown.
   - The title's moon art (08 `tqMoon`): 4.9 MB of canvas and the same on the chip, held in play. Goes 5 s into play, painted again at the title.
24. **The graffiti sheet, compressed at its full 2048** (a row in tools/lowsheets.mjs, LOW): a 16 MB unpacked picture gone, 5.6 > 2.7 MB on the chip, 251 > 225 KB to download, 36.5 dB, no difference to see on the truck. Under SMALL SHEETS.
   - Still there, left alone: the hero's own 2048 picture beside its 1024 copy (16 MB unpacked). Whoever takes it: read the black-hero notes in 00_core first.

25. **"She is black: reload every texture" went off by mistake** (07, HEROMAP; all phones on LOW since round 11, build 3141). The check looks at every picture on her and counted "not here yet" as black: when a gun's small sheet was
   still loading 12 s into the game, every texture was fetched and unpacked again, and a second light picture (6 MB) stayed. Found by the street gate. Now a picture still on its way or a compressed one is not judged. Proven with the
   sheets held back 15 s: build 3179 reloads, this one does not. The hero's own map is judged as before.
   - `ctxReload` keeps the sky's first light picture (6 MB) beside the new one after a REAL lost context; others may still point at it, so left.
   - The gate's texture line was saved again: the graffiti sheet was one channel, which the counter never counted (0), and is counted now. This server unpacks ETC1S to a byte a pixel, twice what a phone should use.

26. **The tracks in seven draws** (NEW `src/12zzzzzz_roadweld.js`, `RWE`; LOW; switch PERFORMANCE > TRACK DRAWS, `jax.rweld`; `JAX.RWE.set(0 / 1)` live). Road, far road, ground, rock, walls, roadside and lights were ~130 meshes of seven
   materials, 30 - 45 of them drawn at once, some again in the puddles. Now one mesh a material: three draws the first stretch in view and `onAfterRender` sends the rest of the list with `WEBGL_multi_draw` (the program and the corners are still bound,
   so no new shader). The pieces stay in `RD.G` with their own `.visible` and `.layers` (near / far road, mirror, flight), only `isMesh` is false: **code that looks for them must take `m.isMesh || m.userData.rweld`**. Cells of 48 m instead of 130 - 260 leave out
   more that is out of view, and equal corners are stored once.
   - Ten views round the fun track, sideways, average: 129 > 68 draws, 192k > 122k triangles; the worst 182 > 69 and 300k > 176k. The track's shapes 18.9 > 10.2 MB. The peak's worst view 138 > 72 draws, the plain track 148 > 76, the arena 120 > 111.
     The garage's way out of the iris (upright, four players): 149 > 109 draws, 238k > 189k. Same moment drawn both ways: no more difference than two pictures of the old way. `r18_funtrack.jpg`
   - The build takes ~0.7 s here, behind the loader. A phone's driver still walks the list piece by piece: the saving in ms there is not known from here.

27. **Nothing is drawn behind the houses, and the streets' blocks + road in two draws** (NEW `src/12zzzzzz_behind.js`, `BHD`; `RWE` of item 26 now at the end of `stMake`, in slices; LOW; switches PERFORMANCE > BEHIND THE HOUSES, live, and TRACK DRAWS, reload).
   Every frame the 618 house solids give a skyline round the camera (1024 directions, only those in view); a cell of the blocks or the road, or a standing mesh, that lies below it and further off is skipped. `BHD.rx` = which places outside `RD.G` count,
   `BHD.no` = what is never hidden (sky, lamps, marks). The camera inside a house = everything is drawn. The side street's own hider (12zzzz_sidestreet) stays.
   - HONEY's corner towards the road (sideways): 191 > 123 draws, 312k > 182k triangles. The street gate: the start 160 > 123 draws, downtown looking west 157 > 125, the rest 2 - 18 fewer. The route's street, moving: 119 > 99 draws, 182k > 159k. Streets' shapes 16.7 > 9.3 MB.
   - 48 spots round the streets drawn with and without at the same moment: only blinking signs, swaying trees + spinning pickups differ, and those differ without it too. `r19_behind.jpg`. Costs 0.13 ms a frame here.
   - On the open road little is hidden (average of 36 spots 168k > 151k; the worst spot 293k > 280k): long straight views need far versions instead.

28. **The blocks' far sides are not sent** (NEW `src/12zzzzzz_backs.js`, `BKF`; every mode; switch PERFORMANCE > BLOCKS' FAR SIDES, `jax.backs`, live). The city's blocks are single faces in one list a 32 m square. A square that lies wholly to one
   side of the camera shows none of the faces that look away: they now stand at the end of its list and the draw stops before them. Sorted again when the camera passes a square's edge (two squares a frame) or when the list is sent anyway.
   - A small win: sixteen views in the city + the fight, 3 - 13 % fewer triangles (399k > 349k at best; two of the fight views moved the other way because the crowd did). Pictures equal: `r20_backs.jpg`.
   - What is left there: of 58,000 faces sent only 25,000 lay in the view (48,000 are sent now). Smaller squares would cost draws.

29. **The street's upkeep** (the watch against build 2898: script in the street 16.3 > 23.6 ms, garbage 1.2 > 2.5 MB a frame, both measured side by side).
   - `src/street/core.js`: the table with the poses of all street things' parts (96 x 512 texels, 786 KB) went to the graphics chip whole, every frame, because some fan always turns. A thing that moved now marks itself and only its row goes, while it
     is drawn: 3.7 rows a frame (6 KB). Read back from the chip: 725 rows of drawn things, some being smashed, all equal. The lamps' list no longer makes new arrays.
   - The rain looked ~60 cells down 64 columns a frame: `stxBare` (12zzzz_boxgrid) counts blocks per square and skips empty ones. The camera's rays (`smcCast`) sort out far boxes by a list of plain numbers: 0.56 > 0.07 ms. `pad` (12zzzz_cityplaces) leaves
     early. New against old, 60,000 random rays, points and columns in the street and the fight: no difference. `NEAR BOXES ONLY` off = all of it the old way.
   - Garbage 2,480 > 1,796 KB a frame in the street, none saved in the fight. Script time all in all: no change to be measured (26.2 / 26.1 ms with two browsers at once). `r21_streetwork.jpg`.
   - Beware: with `--shots` the route shows ~8 MB more textures (the pictures' own targets) and leaves out the moving part.

30. **`Math.hypot` in the hot loops** makes garbage at every call: 14,268 calls a frame in a city fight, 3,997 in the street. The hot ones (warp sheets, golems, the scarf on her car, road search, poles) now ask `hyp2(a, b)` / `hyp3(a, b, c)` (00_core):
   491 / 643 calls. Garbage 1,360 > 1,330 KB (fight), 1,700 > 1,594 KB (street); script time the same. Small; use `hyp2` in new code that runs many times a frame.

31. **The city's streets, one draw a material** (NEW `src/12zzzzzz_cityweld.js`, `CWE`; LOW; switch PERFORMANCE > CITY STREET DRAWS, `jax.cityweld`, live). Every 32 m square lays its street as ~9 meshes of nine shared materials; a fight drew 24 of them. A piece
   that lies still is copied into one long mesh a material (written into in place, it only grows) and stops being a mesh (`isMesh` false, `userData.rweld`). Another material, a move, its square taken away: back on its own at once. A shot lamp's `aDead`
   is copied over.
   - Moving, two browsers side by side: fight 188 > 178 draws (worst 218 > 211; an earlier pair 186 > 171), city 135 > 127 (179 > 166). Triangles the same. +1.4 MB of geometry (measured twice).
   - Fourteen jumps of 60 m through the city: no piece lost, doubled or in the wrong place. `r23_cityweld.jpg` (off / on, three views).
   - Code that looks for street meshes tests `m.isMesh || m.userData.rweld`.

32. **All cars' soft shadows in one draw** (NEW `src/12zzzzzz_carshadows.js`, `CSO`; LOW; switch PERFORMANCE > CAR SHADOWS, `jax.carsh1`, live). Each car had its own patch with its own picture, drawn even behind the camera, and again for the puddles' mirror. The ~20
   places that hide, fade or remove a car's `_sh` work as before; it is no mesh any more, and the visible ones are copied into one mesh with one sheet (512 x 512) each frame.
   - Fight 175 > 168 draws (4 cars), fun track 105 > 95 (8 cars). Same moment, seven views: no pixel differs (threshold 5 of 255), while without any shadow 7,000 - 22,000 do. `r24_carshadows.jpg`.

33. **The hive's batches together** (NEW `src/12zzzzzz_rigweld.js`, `RGW`; LOW; switch PERFORMANCE > HIVE DRAWS, `jax.rigweld`, live). 04r makes a skinned mesh a material out of ONE object's parts; hub pads, beacon, walker, flyers and six spiders side by side wear
   the same few materials. Batches of one material now share one long mesh and one table of poses; 04r still decides which part is in. A batch that is repainted, leaves or is switched off draws itself again in the same frame.
   - City fight, moving, side by side, three pairs with the final version or the one before the fix below: 170 > 155 - 157, 173 > 154, 170 > 159 draws. The first time its average is inside 160; the worst frames (185 - 200) are not. About +1 MB of geometry.
   - 634 shapes and 3,856 poses equal, the chip's table read back equal. Pictures with a control (nothing switched): `r25_hive.jpg`. The control caught a real fault: the spiders' orange marks took their size from the object's matrix; 03c_accent now takes it
     from the pose.
   - **Sending single rows of a texture (item 29 too) made three.js ask the driver three questions a frame that wait for the graphics side: 3.5 ms a frame here.** The end of `00u_letgo.js` remembers the three values; the question is gone from the profile.

34. **Outside the picture** (NEW `src/12zzzzzz_outside.js`, `OOV`; all modes; switch PERFORMANCE > OUTSIDE THE PICTURE, `jax.outside`, live). Of 260k triangles a frame in the city fight about 115k lay wholly outside the view. three.js tests the BALL round a 32 m
   block square; half the squares it drew had no block in view: their own box is tested as well now. The arrival ring (1,848 blocks at the city's start, 22k triangles) was marked "never cull" and drawn from everywhere; it, the red barrels, and the car's arms and springs
   get a box from where their pieces are now.
   - Moving, side by side, two pairs: fight 296k > 243k and 281k > 232k triangles, 156 > 150 and 157 > 152 draws; city 183k > 134k and 182k > 136k, 123 > 117. Script the same. City is inside both budgets on average, the fight 5 - 10 % over in triangles.
   - Strict check (`oox.js` in the round): 48 million pieces of things left out, eye and shadow pass, during blasts and at the breaking ring: none in view. Pictures with a control: `r26_outside.jpg`; what differs is flicker and a wasp's hit flash.
   - Still sent outside the view: parts of squares that are half in view, pebbles and tufts (7k), the horizon's strips (7k by their own box; their shader moves them, so not judged).

35. **The shipped code has no spare spaces** (`tools/leancode.mjs` TIGHT; off: `CF_TIGHT=0` at the deploy; the mark in `cfdeploy.mjs` is `:lean2`, so the first deploy sends all code once and every phone fetches it once, 5.4 MB). 16.6 > 14.1 MB of text, 5.68 > 5.41 MB zipped; memory
   outside the script heap about 2 - 3 MB less (street 195 > 192, city 164 > 162). Names stay, lines stay, every token proven equal.
   - **Equal tokens were not enough**: `index.html` points the imports at their files, and reads the build number for its stale-page check, by searching the code AS TEXT. Without the space in `from './...'` the game did not start at all; without those in `const BUILD = n` the stale-page
     check would have gone silent. Only `route.mjs --live` showed it. Both stay as written (`ASIS` in leancode.mjs, part of the proof). **Always run `node tools/route.mjs x city --live` after touching the packer.**
   - **The street's extra download against build 2898 (39.8 > 43.3 MB), traced file by file**: no single place. 2.5 of the 3.5 MB is code (322 > 648 parts; as shipped 3.87 > 5.96 MB zipped, now 5.7): every part of every place comes at the start. The rest is the `.low` pictures and models:
     less memory on the phone, somewhat more to fetch.

36. **Shaders made twice in play.** A material that is drawn first and patched afterwards costs two shaders, the second in the middle of play (on a phone a stall you can feel). The debris of a block kind (`03_fx` famDeb, `02c_rapier` rphMesh) now gets the look and light patches
   when it is made; the see-through patch (the sweep every 2.5 s) reaches a hive's materials before they are compiled (`nfEarly` in 10_update, called by `warmObj` and `hiveBuild`). Same final materials, no switch. 700 frames side by side: city 8 > 5 compiles, 7 > 3 of them inside a draw, 288 > 282 shaders held;
   fight 4 > 3. What is left there: crystals, the interact mark, the drop core, a walker's flung pieces: first of their kind, needed. **For your own thing: patch (`kSweep`, `giSweep`) right after `scene.add`, or `warmObj` it.**
37. **A crowd of robots** (NEW `src/12zzzzzz_crowdfar.js`, `RCWD`; LOW; switch PERFORMANCE > ROBOT CROWD, `jax.crowdfar`, live). In the fullest Mother Match the hive kit's machines were the biggest single owner of triangles. Now:
   (a) their shadows come from the plain far shape; (b) past 20 m a thinner far shape (a third to a half fewer triangles), and a leaner near one for every robot behind the three nearest, also for robots that are falling apart;
   (c) wasps beside and behind her are not sent (one wasp set is one draw, it can't leave any out by itself). The thinner lists use the corners the machine has and lie in room kept behind its own list: no new shader. One bigger triangle list a kind replaces the old one, once. They are made bone by bone,
   2 ms a frame (the biggest bone took 23 ms once on this server), after `vendor/meshopt_simplifier.js` has loaded (68 KB, only where such machines are).
   - One fight, the switch turned every 20 frames, 480 frames each (off > on; median / 90th / worst): **upright 217 / 253 / 343k > 194 / 234 / 292k, sideways 281 / 344 / 431k > 249 / 307 / 382k**. Draws the same (113 upright, 146 sideways). Sideways is still over the budget.
   - Tried and dropped: the simplifier with little weight on the paint saved 10k more, but the green ran into the pink. Keeping every paint seam saved only 10 %. The BIG ones thinner: the BIG GUN lost its stripe at 34 m, so they stay as they were.
   - Script time: the same inside this server's noise (off > on, one run each: street 21.0 > 22.3 ms, Mother Match 34.8 > 36.1, race track 14.6 > 14.9; the street and the track have none of these robots, so 1 ms is the noise).
   - Pictures: `images/feedback/bigpush/speed/crowdfar_*.jpg` (left before, right after; the far ones 6 x enlarged).
   - New in the route: place `mother` (only when named; `tools/motherfight.js` fills THE YARD to the fullest fight: a BIG GUN, HIVE and LUG a side, 4 pods and 8 walkers a side, a team-up every 2 s, her car) and `--wide` (held sideways). Fights differ from run to run by 20 %: compare inside one run.
     It has one machine hero and one car; two heroes with cars is the online measurement, still to do.
38. **`tools/shipcheck.mjs`**: does what we are about to deploy start? It packs what `cfdeploy.mjs` would upload of origin/main and boots it headless in the city and in `?sb=mother`, then paints 6 s of both. Exit 1 when one doesn't start, logs an error, or asks for code that is not in the deploy (it reads cfdeploy's own SKIP line). 109 s here; a build with one broken line failed in 23 s. Give it the same `CF_...` settings as the deploy. The packed game boots as fast as the source (50.4 / 48.1 s here).
39. A plan, not built: `docs/PLAN_MODE_CODE.md`, a mode's code only when it opens: at best a quarter of the code download, nothing for the frame.
40. **Held sideways** (`RCWD.px` in `12zzzzzz_crowdfar.js`; same switch as 37). The picture is 390 px high sideways and 844 upright, so a thing at the same distance is half as big, but the distances where the plainer shapes begin were set for upright. They now follow the size on the glass (zoom counted too): robots, pods, the BIG ones.
   One sideways fight, off > on every 20 frames: **261 / 321 / 410k > 238 / 291 / 387k** (median / 90th / worst). Draws the same. Pictures `sideways_*.jpg`. Worth copying for trees, cars and heroes.
41. **The BIG LUG was not drawn when another pod was nearer** (`hvLod`, 12zzx_hivekit): the crowd rule asked it for a middle shape it hasn't got, so its triangle count was undefined. An older bug, found because the route's triangle count came out as "NaN". Rule: NaN in the route = something is asked to draw nothing.
42. **The water mirror looks only at what it shows** (`rdMirDraw`, 12z_roads; everywhere with road water: the match, every track; switch PERFORMANCE > MIRROR, `jax.mirfew`). Every second frame the reflection was a second render of the whole scene: 374 roots, 3,076 things walked, every matrix worked out again, for 9 draws. It now gets the 6 roots that have something on its layers (list made anew every 20 pictures).
   Two phones in one match, sideways, the switch turned every 3 s, about 265 frames each way: **36.3 > 33.4 ms and 36.9 > 35.0 ms of game code a frame** (this server, two browsers side by side). The same picture: `mirror_river.jpg`.
43. **An online Mother Match, measured** (`tools/onlinecost.js` in `tools/netplay.mjs`, new there: `RAPIER=` physics, `NODRAW=1`). Two people, both with a car on the court, the fullest fight, LOW (median / 90th / worst), before 42:

| | draws | triangles | game code, ms | shaders built in 40 s |
|---|---|---|---|---|
| guest upright | 115 / 129 / 144 | 177 / 210 / 246k | 46.6 / 60.7 / 90.5 (profiler on) | 0 |
| host upright | 116 / 129 / 143 | 181 / 207 / 231k | 49.3 / 64.4 / 204 | 0 |
| guest sideways | 141 / 159 / 180 | 229 / 270 / 311k | 38.1 / 48.3 / 86.9 | 1 |
| host sideways | 141 / 157 / 173 | 233 / 279 / 310k | 40.8 / 51.0 / 74.2 | 1 |

   The ms are this server's with two browsers at once: good for comparing, not a phone's. The guest costs no more than the host. The game code is spread thin: robots 7 ms, matrices 9, drawing 17, nothing else over 2.
44. LIVE SHELL's blast stopped at the first robot that was already being pushed (`B.kb` is a plain {x, z}, 12zzzzzz_teamideas): an error in the console and only part of the crowd thrown. Fixed.

## Tried and left out
- **The city's arrival animation out of view** (blocks dropping in behind or beside her need no pose until seen). Built and measured: only 28 % of the steps were out of view, because she runs towards where the city is being built; the frame gained nothing. Taken out.
- **Her body worked out 14 times a frame** (feet, aim, guns, cloth, lamps each ask for all 216 nodes). By the clock all of it together is about 1.2 ms of a 27 ms frame here; to save it, 14 places that decide how she moves would each need their own shorter list. Not worth the risk.

- **The ~157 MB outside the JS heap** in a city fight (`node tools/route.mjs x fight --snap=f.heapsnapshot`, then `node --max-old-space-size=8000 tools/heapwho.mjs f.heapsnapshot 9`): 138 MB in 36,000 buffers, no hoard. The biggest: the block faces' places 10 MB,
  picture copies that were just read 6 (they go after 20 s), animation tracks, the unpackers' memory 3.5, physics 2.7; the rest are shapes under 2 MB each. The guns' shapes take 152 bytes a corner (~1 MB each, eight held ready): 3 - 4 MB to be had with half floats.

- **Leaving objects alone that stand still** (a fight calls `updateMatrix` 11,700 times a frame, 95 % for things that did not move; the heroine's 195 bones are worked out ~14 times over). A version of `Object3D.updateMatrixWorld` that remembers
  its inputs and skips gave the same matrices to the last bit (240 frames, four places), but the pass took as long as before (0.9 - 1.3 ms against 0.9 - 1.0 for 4,272 objects): walking the tree costs, not the sums. Only fewer objects help.
- UASTC sheets with the coder's zip-friendly mode (RDO 1): 325 > 287 KB for 2 dB less. Not worth a second look at 48 sheets.

- **Skipping the matrices of things that stand still.** Exact (0 of 4200 matrices differed) and 4200 > 1362 were worked out, but a walk over the scene only went
  from 2.4 to 2.2 ms: visiting 4200 things is the cost, not the arithmetic. Not worth the risk. What would help is fewer things in the scene.

- **Far shapes for other heroes, guns and car bodies** (Dec 25; the code is kept in `docs/drafts/12zzzzzz_farshapes.js`, not part of the game). The simplifier made them well in small steps (a hero 12.3 > 7.4 > 5.5k, guns 3 to 4.3k > 1.5 to 1.8k > .7 to 1.2k), used only where their error is under .35 dot. Counted exactly, a Mother Match with one bot saved about 1k a frame, up to 14k in the directions where the bot stood, for one step of 38 ms here. Not worth it for one bot; look again for online matches with four heroes. Pictures were not good enough to judge: something stood in front in nearly every view.
- **Wasps in their far shape sooner on a phone held sideways** (about 3k a frame, one word in `lwPaint`): seen from 4 to 7 m they were visibly thinner and pinker. Taken back.

## A picture pair of the SAME moment

`--shots=<dir> --ab="<js>"` stops the world and takes every view with a switch off, then on. Always LOOK at the pictures: two black ones also differ by 0.

## Open, biggest first

- The code itself: 468 parts, 13.7 MB of text without comments (4.6 MB zipped), all parsed and run at every start, also the parts of places you are not in. +146 parts since build 2898, script at the title 17.4 > 19.2 s on this server.
- Textures no draw of a 5 s fight used: about 41 MB. 6 MB is the title's studio light (needed again on the way back to the title), the rest mostly effects that wait for their moment (dodges, jets, other guns): sent early on purpose, so look at each before moving it.
- The SKY switch in the panel leaves the old sky's light (6 MB) on the card.
- 116 to 180 MB of arrays held by JS (`tools/heapwho.mjs` names the holders).
- Geometry: about 4 MB more of identical corners (static merges, rambler, truck, hub sump, horizon). A gun's 27 per-part numbers a corner could be one part number + a table.
- Shader programs: still over the LOW budget of 250. About 31 in a fight are a second version of a material that currently draws with another: half of them the same material under another light count (find which view asks for it before touching them), the rest from before a late patch.
- Title: a canvas or video sent to the card every frame. About 1200 files are asked for on the title.
- `03b_warp` `_col` / `_rebuild`, `10b_weather` `wxTop`, `solidAt`, `updateGolems`, `clothTick`, `getParameters`: garbage every frame.
- `hlaySolve` solves the HUD places again every time, `groundUnder` for far cars, `streetGrid` about 28 draws.
45. **Hero shadows and the x-ray twin** (`12zzzzzz_outline.js`; PERFORMANCE > HERO SHADOW + X-RAY SHAPE, `jax.outline`; LOW only). A hero's shadow was drawn with all of the hero, 6 to 12k triangles each. It now uses a shorter list over the same corners (2.2k of 12.3k for her body), made once in play (two steps of 1 to 11 ms on this desktop, one body at a time, 3 s after the start). The hero itself is untouched.
   - One fight, the switch turned every 20 frames (off > on; median / 90th / worst): sideways 235 / 291 / 340k > 228 / 280 / 311k, upright 189 / 231 / 278k > 180 / 218 / 267k, street 119 / 158 / 207k > 105 / 148 / 194k. Draws the same.
   - Shadows before / after: `images/feedback/bigpush/speed/heroshadow.jpg` (left / right of each pair).
   - The x-ray twin (she seen through walls, 12k) is on only indoors, while she smashes through, and where the smart camera is off (LONGWAVE). The short list shows corners there, so it is only the feeler: the graphics chip is asked a few times a second if any of its pixels passed (occlusion query), and if so the full shape is drawn until .8 s after the last one. Tested on the street with a board: light in plain view, full .1 s after the board came, light again .8 s after it went. It also knows robots and props, which rays do not.
   - Not known here: what reading such a query costs on an iPhone (it is never waited for, about 8 a second per body mesh, only while the twin is on).
   - Script time, switch off / on, one run each: street 25.6 / 23.2 ms, match 35.4 / 34.2, track 15.6 / 13.4. That is noise, not a win.
   - The crowd (37 + 40) once more on 3393, after the `12zzzzz_bgtoys` fix of 3385, sideways, one fight, off > on: 274 / 325 / 372k > 236 / 285 / 315k. It holds.
46. **The arena in four draws** (`12zzzzzz_arenaweld.js`; PERFORMANCE > ARENA DRAWS, `jax.aweld`, live; LOW only). A sideways Mother Match frame of 164 draws, taken apart: robots 25, the arena 33 (body, lights, moving parts and their lights of every piece, 13 of them under 300 triangles), truck 13, hero car 6, trees and grass 15, 12 shadows, the rest one or two each. All of the arena is two materials, so it is now four meshes: still and moving, painted and lit. Each piece still decides by itself if it is seen, how much of it, and if it casts a shadow (its own hooks are asked). The court and the bases get a material of their own when they flicker, and are then meshes again.
   - One fight, switch turned every 20 frames, 480 frames each, off > on: **draws 140 / 160 / 187 > 124 / 145 / 160**, frames over 160: 46 > 0. Triangles the same.
   - 4.3 MB of buffers, in place of the pieces' own on the graphics chip (those are never sent now), but on top of them in the page's memory. Built once, 77 to 99 ms here, when the arena stands (behind the loading screen).
   - Pictures: `arenaweld.jpg`.
47. **Far robots of one kind in one draw** (`12zzzzzz_robotweld.js`; PERFORMANCE > ROBOT DRAWS, `jax.robweld`, live; LOW only). The two far shapes of a walker lie 12 times in one buffer, each copy on bones of its own. The robots of a frame put their bones in one picture. Near ones, flashing ones, pods and the big ones are meshes of their own as before.
   - One fight, off > on: **draws 127 / 146 / 163 > 122 / 135 / 158**. 2.3 MB, laid one copy a frame, the longest step 4 ms here.
   - The first version took the pods and the lean near shape too: 11.7 MB and one step of 67 ms for a few draws more. Not worth it on a phone.
   - The pictures caught a fault: a sweep elsewhere turns `castShadow` off on meshes it does not know, so the robots lost their shadows. A welded mesh must set it in every frame. Pictures: `robotweld.jpg` (top before, bottom after).
   - Script time a frame, sideways, one run each (fights differ 10 to 20 % from run to run): match 39.9 ms with both off, 33.1 with 46, 28.2 with 46 + 47 (worst frame 228 / 142 / 59 ms); street 22.8 / 17.7, track 11.9 / 12.8 (both off / both on: neither is used there, so that is noise).
   - Next to look at, found on the way: the STREET held sideways has frames of 171 to 178 draws and 356 to 364k triangles (upright: 117 / 212k).
48. **The sky squids** were the largest single thing in a sideways street frame: 12.4k triangles, because the ink mask (look.js `inkMask`: no ink lines over see-through things) draws every see-through thing a second time in every second frame. The phone's own file (`enemy_squid_01.low.glb`) now holds two shorter lists over the same corners, made offline by `tools/lowthin.mjs`: 4,759 > 2,932 triangles to look at, 1,442 for the mask, which is half size and needs only the outline. Nothing at boot, 2 KB less to download. Pictures: `squids.jpg`.
   - Her x-ray twin was also lit for one frame every half second by a sweep in `10_update.js`, although the smart camera had just switched it off (12k triangles, and a ghost behind things that blinked). Now the sweep leaves it alone while the smart camera runs.
   - The switch HERO SHADOW + X-RAY SHAPE now says what its question to the graphics chip costs on this phone: how often it is asked, after how many frames the answer is there, how long reading takes (last 5 s in which it was asked; only while the twin is on: indoors, LONGWAVE).
49. **Shaders built in the middle of a fight: 11 to 22 a match > 0 to 3.** Each one is a long frame. `node tools/links.mjs mother,battle,longwave,pit,race` plays a match in which she throws every grenade, flies, fires every gun and gets in and out of the car, and names every shader built meanwhile, with what tells it from its nearest relative (`--idle`: which held shaders are never drawn; `--busy`: the longest script stretches).
   - **Made by the loader and thrown away again**: the blasts of the plasma and vortex grenades, landing mark, laser dot, lightning, arm cables and sparks, squad marks, river splash, skid marks, jetpack, the drone, the truck's arms. `12zzzzzz_firstuse.js` (`JAX.FUSE`, FIRST USE, `jax.firstuse`) makes one of each as the last thing under the cover and holds the shader.
   - **The mirror saw no lights** (three leaves lights out that aren't on the camera's layers), so kerbs, ground, rock and trees each built a second shader when the first reflection came. The lights are on its layers now: the same shaders as the picture itself (MIRROR LIGHTS, `jax.mirlit`). Pictures: `mirrorlights.jpg`; only reeds, leaves and waves moved.
   - **The jetpack** was drawn half a second before its patches came: two shaders, now one. **Each hero who joins** was also built for a drawing path LOW never uses.
   - **The vortex blast's 26 shards** were 26 objects drawn back and front = 52 draws; now one draw.

   | built during play | Mother Match | Battleground | LONGWAVE | THE PIT | four-car race |
   |---|---|---|---|---|---|
   | before | 11 to 22 | 22 | 20 | 9 | 7 |
   | after | 0 to 3 | 3 | 2 | 1 | 2 |

   Left over: a hero who joins during the match (their own look), a dropped gun's rim light, block debris' shadow. Shaders held at the end on LOW: 246 to 255 (before 248 to 254; the line is 250). 152 of them are never drawn in a Mother Match: the next cut.
   Script time sideways, both switches off / on, one run each: street 22.9 / 21.6, track 13.2 / 14.8, Mother Match 29.2 / 34.8 ms. The match looked slower, so MIRROR LIGHTS was flipped 16 times inside one fight: 27.9 off, 27.7 on (mean of 328 frames each). No difference; the fights differ.
   The one ~600 ms frame a match on the test machine is not the game's: `links.mjs --trace` names it now. It is the test browser reading the canvas back for its own page picture (`LayerTreeHost::DoUpdateLayers` > `ReadPixels`, 494 of 519 ms, waiting for the software graphics chip); the game's own script in that frame took 20 ms and sent 11 small texture updates and no shader. A phone puts the canvas on the glass without that step. Not checked on a phone.
50. **The street's far road, a third of the triangles** (`src/12zzzzzz_roadweld.js`, `RWE.farOn`; LOW, city; switch PERFORMANCE > FAR ROADS, `jax.rwefar`, live). Held sideways and looking down the street, 27k of ~312k triangles were road more than 200 m away, in full detail for a few dots. Beyond 170 m each stretch now uses a second list over the same corners, in which corners of one colour and one side within 1.5 m of each other are one: 44,160 > 14,625 for the whole road, no new corners, ~175 KB more index numbers. Flipped inside one run (the switch off / on, middle of 6 frames):

   | looking | 1.4 | 1.8 | 2.1 | 2.5 | 2.8 |
   |---|---|---|---|---|---|
   | full | 303k | 315k | 304k | 291k | 226k |
   | rougher far away | 276k | 285k | 299k | 259 to 274k | 206k |

   Pictures: `images/feedback/bigpush/speed/farroads.jpg` (street, 9 m up, 30 m up). Tried for the kerbs and blocks beside it too (another 27k): they are plain boxes already, 47k > 45k, left out. The street sideways is still over the line of 220k.
51. **Shaders a phone holds and never draws: 250 > 223 at the end of a match** (`src/12f_prof.js` `spdRun`, `src/12zzzzzz_firstuse.js` `notHere`, `05k_shaft`, `15s_xray`). `node tools/links.mjs <place> --idle` now says of every shader that is held and never drawn who made it, when, for which set of lights, and what tells it apart from its nearest sister in use. Of 158 in a Mother Match:
    - 31 were made for the TITLE's lights (6, a match has 5). STALE PROGRAM DROP lets such versions go 8 s into play, but it only looked at materials that take light; plain, sprite, point, line and own shaders carry the light counts in their keys too. They go now as well (~16), when the material has its play version or stands nowhere in the scene. What the title stage itself wears (~14) stays: going back there must not build it again.
    - 10 were the gun beacons and their light cones, which stand on the city's own chunks: not made in a place without chunks. 2 more were a sandbox's shaft and the alley's x-ray puzzles, made at every start.
    - Tried and left out: versions from before a material's last patch (4 to 5). A thing made in play is born without patches and asks for just that version: the wasps' shader was built again in the same frame.
    - The rest is real: her other guns, the jetpack, arms' sparks and cables, wrecks, the car's flames, the summon puck, the night sky, the cube's bike. They can come in a match, so they must be there.

    | shaders at the end, LOW | Mother Match | Battleground | LONGWAVE | THE PIT | race | city |
    |---|---|---|---|---|---|---|
    | before | 250 | 252 | 246 to 255 | | | |
    | after | 223 | 223 | 221 | 190 | 188 | 257 |
    | built during play | 1 | 2 | 3 | 1 | 0 | 2 |

    The city is still over the line of 250. No pictures: nothing that is drawn changes, only shaders nothing asks for.
    **What FIRST USE (item 49) costs**, `node tools/links.mjs mother --mem`, three runs each, off / on in turn, same machine: loader 34.7, 37.2, 40.2 s off; 37.1, 37.2, 41.3 s on = 3 % longer (its own part 0.8 to 1.0 s). Graphics process 507, 507, 513 MB off; 515, 521, 519 MB on = +9 MB, for 5 more shaders held (18 made, 11 of another place left out). That is a software chip: a phone's megabytes differ and were not measured.
52. **Four textures more with every trip through the title** (`src/08e_chamber.js` `chbFree`). Found with a new test, `node tools/links.mjs city,mother --rounds=5`: play > title > play, five times, after each step the shaders and textures held, what was built, the longest frame; `--leak` names each new texture's and shader's owner, `--shots=dir --scale=1` photographs the title after each return. The title's chamber let go of its geometry, materials and pictures but not of its four arms' skeletons, and each keeps a bone texture.

    | textures held | title 1 | 2 | 3 | 4 | play 1 | 2 | 3 | 4 |
    |---|---|---|---|---|---|---|---|---|
    | before | 180 | 192 | 196 | 200 | 169 | 173 | 177 | 181 |
    | after | 176 | 184 | 184 | 184 | 161 | 161 | 161 | 161 |

    They are 8x8 dots each, about 1 KB per trip: tidy, not what ends a session on a phone. Pictures of the title after three returns: `images/feedback/bigpush/speed/title_rounds.jpg` (the arms stand and move).
    The same rounds answer whether letting go of title-light shaders (item 51) makes the way back dearer. City, 5 rounds, one run each: held in play 275 to 289 with it, 287 to 301 without, no growth; built at the title from round 3 on 23 with, 22 without; longest frame at the title 334 to 602 ms with, 318 to 489 ms without (the ranges overlap; a software chip, no phone measured). A match is a page of its own and ends with it: 220 to 224 shaders in each of 5 matches. The graphics process' memory swings too much from match to match (489 to 843 MB) to say anything about it.
    Open: those 22 shaders are built again on EVERY return from the city to the title, and were before.
53. **The first stretch's own houses hide what stands behind them** (`src/12zzzzzz_behind.js` `bhdFronts`; LOW, city; the switch BEHIND THE HOUSES holds both, `jax.bhfront` = '0' leaves only this part out from the next load). BEHIND THE HOUSES knew the plain blocks only. Where the finished fronts stand the plain blocks step aside, so the 17 houses she plays between counted as open sky: at the route's corner half of all directions looked open to it, and rays sent there met a front's wall 4 to 108 m away. Each front now counts as a slab 1.5 m thick, half a metre behind its wall, smaller than the house on every side.
    Flipped inside one run (off / on / on / off, mean of 24 frames each, phone held sideways, 14 directions round her):

    | looking (rad) | .9 | 1.35 | 1.8 | 2.25 | 2.7 | 3.15 | 3.6 | the other 7 |
    |---|---|---|---|---|---|---|---|---|
    | k triangles before | 240 | 275 | 289 | 301 | 250 | 193 | 151 | 128 to 161 |
    | after | 230 | 245 | 254 | 268 | 233 | 179 | 137 | 128 to 156 |
    | draws | 147 > 141 | 151 > 142 | 154 > 145 | 151 > 143 | 126 > 123 | 114 > 112 | 100 > 97 | same |

    Two whole runs each, off / on: the 8 standing views' heaviest 245k > 218k, moving heaviest 332 to 335k > 303 to 305k. Script on the street 24.9 and 22.2 ms off, 19.7 and 22.8 on (no dearer; the spread is too wide to say faster); a Mother Match 35.6, 36.7 / 36.7, 36.2 and the race 13.2, 13.5 / 14.1, 13.2 (it does not run there). Pictures `behind_fronts.jpg`, 19 views looked at: only the turning pickups differ. Straight down the street stays over 220k.
    Counting lesson: the ink and the mirror are drawn every 2nd or 3rd frame, so the middle of 6 frames can say a cut made things DEARER (it did: 91 > 111 draws). Take the mean of 24.
54. **Four shaders in one frame when a new square lays its streets (open world, LOW): my own item 31 had broken the pre-compile** (`src/12zzzzzz_cityweld.js`, the wrapper round `layStreets`; `jax.cwelay` = '0' from the next load, no button of its own). `node tools/links.mjs city`: frame of 268 ms, 4 shaders of `streetGrid`. `layPump` (02_mega) is there to make those shaders while the new streets are hidden, but a piece that lies in the long street mesh (item 31) has `isMesh = false`, and three's `compile` walks past anything that is no mesh, without a word. So for most pieces it did nothing. Now a piece that is about to lay is a mesh again at once.
    Second half: the first squares, laid under the loader, copied their materials before the ground's patches were on them, so the shaders made there were versions nobody asks for again. Patches first now, and the right ones are ready before she plays.

    | open world, LOW | before | after |
    |---|---|---|
    | pieces that left the pre-compile without a shader | 6 to 12 of 12 a square | 0 |
    | street shaders built at their first draw | 4 (2 of 3 watched runs) | 0 (2 of 2) |
    | shaders built while she runs, `route.mjs city`, two runs each | 8, 8 | 4, 3 |
    | script, ms | 37.8, 40.0 | 41.8, 39.0 (no change that can be told from the spread) |

    Pictures `streetlay.jpg` (8 views, the same). Shaders held do not change (260 to 265 after 1,500 frames, line 250).
    How it was found: `--spy=file` in `tools/links.mjs` runs a file in the game's own module before she plays and prints what it noted; each late shader now also says where she stood. **Trap for every weld: whatever has `isMesh = false` is invisible to `renderer.compile` too, not only to the draw.**
    Still built in play: the shadow shaders of a grenade and of dropped loot, the octopus (58 to 140 ms each here).
55. **The far downtown: only what is in the picture and thick enough to see, 24.5k > 9.4 to 11.2k triangles** (`src/12zzzz_farweld.js` `fwdPick`; LOW, city; the switch ONE FAR DOWNTOWN takes it all out, `jax.fwdpick` = '0' only this part, `JAX.farweld.pick` live). The one mesh went out whole at the slightest corner of it. Now each of its houses is cut in 10 m height bands, a band outside the picture or behind the houses is left out, and inside a band the triangles are sorted thick to thin, so the tail that would be thinner than .45 of a dot at that distance, on this screen, is not sent. Half of them were slivers under 20 cm, 3 % of the surface, 220 m away. Neon, signs, screens and lanterns always stay: they glow.
    One run, off / on / on / off, mean of 24 frames each, sideways:

    | looking (rad) | .9 | 1.35 | 1.8 | 2.25 | 2.7 | the other 9 |
    |---|---|---|---|---|---|---|
    | k triangles before | 230 | 245 | 254 | 268 | 232 | |
    | after | 215 | 230 | 241 | 256 | 209 | the same |

    Leaving bands out alone did little (one direction, 24k): along the street it really is in sight. The slivers are the win. Same draws. Two runs each: script 24.0, 23.1 > 23.0, 23.0 ms; its building (under the loader) 107, 140 > 154, 176 ms. Pictures `fardowntown.jpg`; 13 views from 45 to 340 m, one through a long lens: no difference found.
    `triThin()` + `FWDT` can do the same for any far mesh: next the city's blocks (25k on that street), the far stairalley, the far tellies.
56. **Nothing is drawn under the city's road, 5 to 9 draws and about 7k triangles less in EVERY frame** (`src/12zzzzzz_behind.js` `BHD.under`, `src/12z_pitjaws.js`; LOW, city; switch BEHIND THE HOUSES, `jax.bhunder` = '0' only this part, `JAX.BHD.under` live). The old ground world's mountain rings, haze and lights (00_core `farG`, 00c `cybL`) stand round the camera at the ground's height. The city's road is 200 m and more above them, so they went out in every frame and in the puddles' mirror, and nobody can see them there. They are hidden while the city's picture is drawn, and are there again right after it. Second find: the food pit's Slackjaws kept the one stand-in that the loader makes their shaders with, 400 m down, until she first came to the pit: 1.5k triangles a frame.
    One run, off / on / on / off, mean of 24 frames each, the rings alone, k triangles / draws:

    | looking (rad) | 0 | .9 | 1.8 | 2.7 | 3.6 | 4.5 | 5.4 |
    |---|---|---|---|---|---|---|---|
    | sideways before | 128/101 | 220/143 | 242/144 | 209/123 | 137/97 | 152/100 | 147/105 |
    | after | 121/95 | 214/138 | 236/139 | 202/116 | 130/92 | 146/94 | 140/99 |
    | upright before | 106/92 | 138/100 | 183/121 | 146/102 | 115/89 | 120/86 | 113/84 |
    | after | 98/85 | 132/95 | 177/115 | 139/96 | 108/83 | 114/80 | 106/78 |

    Heaviest moving frame, two runs each: 295, 289 > 282, 282k. Script 22.3, 21.4 > 22.2, 21.7 ms (the same). Pictures `underroad.jpg`; 13 views, from her corner, 60 and 150 m up and off all four corners of the city: the same. Pit walked to after the change: its five Slackjaws are there.
57. **The street's standing things in cells: every direction of the sideways street is under 220k now** (`src/12zzzz_farthin.js`; LOW, city; switch STREET IN CELLS, `jax.farthin` = '0', live). The tram's line and stations, the boards over the road, the planting, and the places' far shapes and marks (62 meshes) went out whole at the slightest corner of them. Each index is now sorted once into cells (24 m, or the place's own pieces); a cell outside the picture or behind the houses is left out, and inside a cell the tail thinner than .45 of a dot is not sent (item 55's rule; what glows stays; an ink line counts as the 22 mm it is pushed out by).
    One run, off / on / on / off, mean of 24 frames each, k triangles / draws, sideways:

    | looking (rad) | 0 | .9 | 1.8 | 2.7 | 3.6 | 4.5 | 5.4 |
    |---|---|---|---|---|---|---|---|
    | before | 120/93 | 206/133 | 232/136 | 200/114 | 129/90 | 145/93 | 139/97 |
    | after | 114/92 | 185/128 | 202/130 | 174/105 | 117/85 | 138/90 | 130/94 |

    Heaviest moving frame, two runs each: 289, 289 > 241, 250k (still over the goal). Its own work: .1 ms a frame, measured directly. Script as a whole 16.5, 18.5 > 16.8, 20.1 ms: too wide a spread to say more. The sorting: one mesh a frame in the first second, 9 ms for the largest here. Pictures `streetcells.jpg`; 20 views (street, roofs, 60 to 220 m from the things themselves): no difference found but what moves by itself.
    A place's far shape gives its pieces up to this list (`A.P.items` is emptied): `naaLod` filled its index anew at every turn of the head; that is gone too.
58. **The title and the world share what takes no light: 9 to 12 shaders fewer to build on the way in** (`src/07_player.js` `STAGEFOG`, `src/00m_pshare.js` `bare`; next load: `jax.stagefog` = '0', `jax.psshadow` = '0'). Glows, points, sprites and lines came out as two shaders for two reasons that mean nothing: the title draws without fog, and it draws no shadows, which three.js writes at the top of every shader, also of those that never ask. The title now has a fog that starts 1000 km away, and the shadow lines don't count where nothing reads them. All else in the text must still be the same, letter for letter.

    | LOW, held / built since the start | before | after |
    |---|---|---|
    | city, first play | 258, 257 / 384, 387 | 256, 256 / 375, 375 |
    | city, as the title is left | 323 held | 306 held |
    | title | 170, 171 held | 166, 168 held |
    | Mother Match | 234, 234 held | 228 held (one run read) |

    **A small win, not the one hoped for: the city still holds 256, over the line of 250.** Item 51's drop already threw most of the doubles out 8 s into play; what is saved is building them. After two trips to the title it held 278 without and 288 with this in one pair of runs, 279 and 274 in another: no change that can be told from the spread. Boot time: the same within the spread. Of the 116 held and not drawn in the city nearly all are real things that can come (loot, wrecks, the car's flames, her other guns, the summon puck); going lower means letting go and building again, which made crashes worse before. Picture `titlefog.jpg` (the arms and sparks move by themselves).
59. **The horizon by the slice, and the repeated things behind her: about 14k triangles less in the match, 5 to 13k in the street** (new part `src/12zzzzzz_ringcut.js`, LOW; switch HORIZON BY THE SLICE, `jax.ringcut` = '0', live `JAX.ringcut.on`). The skylines, the sky's dome, the night rings and the sea floor stand all the way round her and went out whole, in every place. Each is now laid out once in 32 slices of the compass, twice over, so what the picture holds is always one stretch in one call (12zzzzz_tslean already did this for the far mountains). And the trees by the road, the car's springs and arms, the wasps, chips and debris each go out as one list: it now ends at the last one in the picture, and is not sent when all are behind her. Shadows and the mirror ask for themselves.

    Same run, off / on / on / off, 24 frames each, sideways, in thousands of triangles / draws:

    | direction | Mother Match off | on | street off | on |
    |---|---|---|---|---|
    | 0 | 239/124, 238/123 | 236/118, 235/118 | 113/91, 113/92 | 105/90, 105/91 |
    | .9 | 234/111, 218/106 | 215/105, 208/103 | 190/130, 189/129 | 184/130, 183/130 |
    | 1.8 | 196/97, 182/100 | 170/90, 169/92 | 213/130, 213/131 | 206/132, 206/132 |
    | 2.7 | 206/117, 202/115 | 185/110, 186/109 | 191/110, 192/111 | 179/108, 179/108 |
    | 3.6 | 171/104, 183/104 | 157/98, 167/100 | 132/89, 132/89 | 119/87, 119/87 |
    | 4.5 | 157/94, 160/92 | 147/86, 149/86 | 139/92, 139/90 | 131/90, 130/88 |
    | 5.4 | 173/108, 165/104 | 156/104, 156/103 | 134/96, 135/96 | 128/96, 128/97 |

    The moving route, two runs each: match 230, 236k > 202, 223k (heaviest 277, 328k > 266, 294k); street 129, 129k > 119, 119k (heaviest 248, 244k > 235, 236k). Script time not dearer: match 30.7, 27.6 > 29.6, 27.1 ms, street 20.7, 19.5 > 17.6, 17.0 ms (software drawing; only good side by side). The fun track was measured too, but the race moved too much between the four parts to give a number. **The match's and the street's heaviest moving frames are still over 220k.** Pictures `ringcut.jpg`: 19 views in the match and 19 in the street; what differs is what moves by itself (leaves, flags, reeds). In two high test views a base's walls went missing: also with the switch never touched and, in the other order, with it off. That is `tsBehind`, which goes by the game's own camera; the test's camera floated 45 m above it.
60. **The street gate's 5 MB: where they came from** (`tools/check.sh --street`; line of build 3259, 92.3 MB at the start / 96.1 after every place). Build 3259 and today's were run side by side with `route.mjs --tex`. New since then, in MB: her anime mouth's sheet 1.3, the grenades' sheet 1.3 (never drawn on that walk), her jetpack's paint 1.3, the hive robots' own paint .8 (never drawn there either), a robot lamp picture .1, and the neon signs (theirs, agreed).

    | LOW | at the start | after every place |
    |---|---|---|
    | the old line, 3259 | 92.3 | 96.1 |
    | before | 99.2 | 103.8 |
    | after | 97.2 | 101.8 |

    The mouth's sheet and the grenades' now have a compressed phone copy (`tools/lowsheets.mjs`, 1.3 > .3 MB each, the finer coder). Another player's turned grenade colours are painted from the plain file, so those stay plain. **Kept:** the jetpack's and the robots' paint are drawn in code in her own colours, so they can't come compressed; both are on something that can turn up at any moment, and making them then would be a hitch. The new line is saved with that reason. Picture `twosheets.jpg`: plain left, compressed right, her face from 1.2 and 3 m, the grenade sheet flat and on a grenade. The switch is the old one, SMALL SHEETS (`jax.smallsheets` = '0', next load).
61. **The moving water around her** (`water patch`, 2,888 triangles, `src/12zk_water.js`): it was sent in every picture, also when all of it was behind her. Now it is skipped when the round of its square (4 m over, for the waves) is out of the picture: one draw and 2,888 triangles in each such picture. Over seven directions in a match the mean went from 177.5 to 175.5k, which is no more than the fight's own ups and downs. No switch.
62. **The red barrels' light shape was missing on phones, and squids above the picture were drawn.** Every barrel in the city was drawn with all 4,047 triangles. "ALL LOW" (552, Colin's own far model, his choice of Dec 7) is the default, but the step that makes it first reads the barrel's picture into a canvas. Since the phone's pictures come compressed (the small sheets of Dec 24, this page's own change) that read threw, a warning in the console was all, and the light barrel never came. Now a compressed picture is not read (`src/05i_barrel.js`). The sky squids' visibility ball sat at their lowest tentacle; it now lies round the squid and its sway (`src/00d_skylife.js`).

    | city, LOW, sideways, same route, both fixes together | draws still / moving (max) | k triangles still (max) / moving (max) |
    |---|---|---|
    | before | 171 / 169 (210) | 389 (518) / 267 (359) |
    | after | 165 / 168 (215) | 220 (333) / 190 (247) |

    One run each; script time shows no difference beyond noise (33.3 / 34.4 ms a frame). Picture `farbarrel.jpg`: full left, light right, from 3, 8 and 20 m. Not pictured: the squids (their new ball holds the whole shape and its largest sway by calculation). Upright not measured. No new switch; BARREL LOD in the panel is the old one.
