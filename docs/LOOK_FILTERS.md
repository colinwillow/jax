# LOOK FILTERS: CRT / PIXEL / TOON / TOON+CRT (porting notes)

How CYANIDE's look filters are built and where they hook into the frame. They are perf LOOK > FILTER: OFF / CRT / PIXEL / TOON / TOON+CRT, plus the HUD filter button. OFF costs nothing: no target is allocated and no pass runs.

## The frame

`lookRender(sc, dt)` (src/10_update.js) runs each frame. It calls `hiresTick()` and the GI work, then `postDraw(renderer, sc, camera)` from **look.js** whenever `KL.on` is true. The select screen (src/08_select.js) calls the same `lookRender(stage, dt)`, so the filters apply there too.

`postDraw(R, S, cam)` (look.js) is the only place the filters live on the 3-D side. The order is:

1. **Settings.**
   - `KL.flt` (an object, set by src/05zh_filter.js) holds `mode` and the sub-settings.
   - `F` = the active filter, or null.
   - `PX` = PIXEL. `TN` = TOON or TOON+CRT. `tz` = TOON ink on.
2. **Targets.**
   - The scene target `q.rt` is given a `DepthTexture` when PIXEL OUTLINES or TOON ink is on (`wz`). In that case MSAA is off and FXAA stands in.
   - `q.ft[0..1]` are two 8-bit `WebGLRenderTarget`s holding the composited frame. They ping-pong; last frame's copy is CRT GHOST.
3. **PIXEL.**
   - The whole pipeline runs at `W = ceil(Wd / px)`: scene, bloom and composite.
   - The hero hi-res split (`hiPass`) is skipped. Her layer is enabled on the camera instead (`cam.layers.enable(KL.heroLayer)`).
   - **STABLE** snaps `cam.position` to the low-res grid in the camera plane, then restores it after the render (matrixWorld and matrixWorldInverse too). The remainder goes into `F.off` and shifts the upscale.
4. **Scene render.** `hiPass(...)` (her hi-res layer merged into `q.rt`), or a plain `R.render(S, cam)` into `q.rt`.
5. **Bloom.** Unchanged.
6. **Composite** (`postQuad` material `q.m`).
   - With a filter on, it gets the define `FT`. It renders into `q.ft[q.fi]`, not the screen.
   - Three.js only tone-maps when drawing to the screen, so the ACES / Neutral tone map + sRGB encode are **inlined** (`ftTM` / `ftOE`, uniforms `uTM` = `R.toneMapping`, `uTE` = exposure).
   - PIXEL adds the define `FPX`: palette quantise + Bayer dither + depth outlines (`fpx()`), done once per big pixel.
7. **The filter pass** (`fltPass` → material `fltMat()`, ONE full-screen quad to the screen).
   - The defines are `CRT`, `PIXEL`, `TOON`, or `TOON`+`CRT`.
   - **CRT**:
     - The barrel curve and edge mask, behind `uCurve` (**CRT CURVE**).
     - A chroma split, a horizontal bleed on brights, and GHOST via `max()` with the previous `q.ft`.
     - Scanlines and an aperture-grille mask, in whole device px from `R.getPixelRatio()`.
     - A vignette.
     - Scanlines, mask and vignette are skipped when `uNoSM` = 1, which happens while the DOM overlay draws them (`KL.flt.ovl`).
   - **TOON**: `ink(uv, c)`, the laplacian of inverse depth from `tZ`, tinted dark. The depth comes from `q.hr.depthTexture` on the hi-res path or `q.rt.depthTexture` otherwise. Width is `uInk` (OUTLINE WIDTH x pixel ratio).
   - **TOON+CRT**: the ink is applied to the CRT's curved sample, then the CRT steps follow.
   - **PIXEL**: a nearest fetch at `floor(fragCoord / px + off)`.
   - The HUD is DOM, so it is never touched by this pass.

Debug bench: `KL.fltBench = { n }` re-runs the whole `postDraw` n times, synced by `readPixels`. The result lands in `.ms`.

## TOON's light (material side, no recompile)

`kPatch(m)` (look.js) is the shared `onBeforeCompile` on every lit `MeshStandardMaterial`, cache key `|klook3`, applied by `kSweep`. Two pieces of it make TOON:

- **N·L bands** in `lights_physical_pars_fragment`, driven by `LSU.uLsBand`, `uLsBandN` (band count) and `uLsBandE` (edge half-width).
- **`LOOKFS`**: output-luminance bands. It uses `LOOKU.uLkBands`, `uLkBandK`, `uLkEdge` and `uLkBandLo` (a floor so the darks don't crush to black), plus the rim `uLkRimK` / `uLkRimP`. All of it is gated by `uLkLook`, and `uLkTintK` sets the shade recolour.

`vflToon()` (src/05zh_filter.js, every frame) saves these uniforms when TOON / TOON+CRT turns on, sets the toon values, and puts the originals back when it turns off. It changes uniform values only, so switching never compiles. Emissive is added outside the N·L term, so neon still glows.

## The DOM overlay (menus / loader / optional HUD)

`window.CRTOV` is an inline `<script>` in **index.html**, just after `#load`, so it is up from the loader's first paint.

- It is one fixed `<canvas>` (pointer-events none, top z) plus a rolling-band `<div>` moved by a CSS transform.
- `draw(k, scan)` renders once per size or setting (`sig`), at device-pixel size: scanlines, mask, vignette, the rounded tube corners when `CRTOV.curve` (CRT CURVE) is on, and clear `holes`.
- `CRTOV.set(on, k, scan, roll)` shows or hides it.
- Before the game parts load, its own rAF tick reads `localStorage` (`jax.flt`, `jax.fltloader`, `jax.fltk`, `jax.fltscan`, `jax.fltcurve`).
- Once a game part sets `CRTOV.want = true`, the game drives it from `vflOverlay()` (src/05zh_filter.js):
  - loader → FILTER LOADER
  - title / select → FILTER MENUS
  - play → FILTER HUD (off by default)
  - It sets `KL.flt.ovl` so the 3-D pass drops its own lines.
- Wrappers on `vflOverlay`:
  - src/05za_construct.js (the hub swap screen).
  - src/08_select.js `SELCRT`, which sets `CRTOV.holes` over the name card and buttons when SELECT CARD CRT is OFF.

## Switches and storage

src/05zh_filter.js builds the perf LOOK rows (`vflRow`). The switches and their `localStorage` keys:

| Switch | Key |
|---|---|
| FILTER | `jax.flt` |
| CRT STRENGTH | `jax.fltk` |
| SCANLINE SIZE | `jax.fltscan` |
| CRT CURVE | `jax.fltcurve` |
| GHOST | `jax.fltghost` |
| PIXEL SIZE | `jax.fltpx` |
| PALETTE | `jax.fltpal` |
| DITHER | `jax.fltdith` |
| OUTLINES | `jax.fltoutl` |
| STABLE | `jax.fltstable` |
| TOON BANDS | `jax.flttbands` |
| TOON OUTLINE | `jax.flttout` |
| OUTLINE WIDTH | `jax.flttw` |
| TOON RIM | `jax.flttrim` |
| FILTER MENUS | `jax.fltmenus` |
| FILTER LOADER | `jax.fltloader` |
| FILTER HUD | `jax.flthud` |
| FILTER BLEND | `jax.fltblend` (0 / .25 / .5 / .75 / 1: `uBlend` mixes `C(vUv)` back in at the end of `fltMat`; `vflToon` lerps each toon uniform from the look's own by it; the DOM overlay strength x it) |

The HUD FILTER button is `FLB` in src/05s_boombox.js. It toggles between OFF and the last mode (`jax.fltlast`), and its label reads e.g. `CRT FLAT` when CRT CURVE is off.

## Porting checklist

1. Copy look.js's `fltMat`, `fltPal` / `FLT_*`, `fltPass`, the `FT` / `FPX` blocks in `postQuad`'s shader, and the `postDraw` changes.
2. Copy `kPatch`'s `uLsBandN` / `uLsBandE` / `uLkBandLo` uniforms.
3. Copy src/05zh_filter.js (settings, rows, `vflToon`, `vflOverlay`) and the index.html `CRTOV` script.
4. The only external hooks are `perfRow`, `update` (the per-frame wrapper), `camera`, `player` (STABLE focus), `selecting`, and `#load`.
5. Tools:
   - `node tools/fltshot.mjs <out> DAY|NIGHT` shoots frames and benches (`MODES=` picks the modes).
   - `node tools/fltmenushot.mjs <out> ON|OFF [MODE]` shoots the loader and select screen.

## The outline and the warp (Dec 24)
- The composite bends the picture (hit rings, blasts, the combo ripple); the inks are drawn from the depth picture afterwards. `inkUv()` in look.js bends that lookup the same way, so the line stays on the car. Whoever adds another bend to the composite adds it there too. `KL.inkWarp = false` = as before.
- `WSCR.car` (`jax.carwarp`, .3): how much of a ring is left while she drives, the red / blue split stays clear of her car. `WSCR.cap` (`jax.warpcap`, .016 of the screen): no ring bends further; the slide's rings are free of it, and on foot so are real explosions (`explode`: grenades, barrels), whose ripple Colin loves.
