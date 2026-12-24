// NOTHING UNSEEN ON THE CARD (docs/SPEED.md 8): pictures sent to the graphics card that no draw ever used, found with `node tools/route.mjs x fight --counts --tex`.
//  1. The boot's stand-in sky light (00_core: 768 x 1024 half floats, 6 MB) lights the few frames before the painted sky's own light is in, then nothing. It is let go once,
//     when that one lands (envStandIn, called by skyLoad); it is never made again. Whoever still held it as "the light to go back to" gets the sky's.
//  2. The words of EVERY title menu went to the card at boot (19 pictures, 8 MB), most in menus never opened. The files still load at boot (no word shows late); each
//     goes to the card with the first frame that draws it (cardNow: false = wait for that).
// Perf PERFORMANCE: UNSEEN PICTURES (jax.offcard), next load. JAX.offcard.
const OFFCARD = { on: (() => { try { return localStorage.getItem('jax.offcard') !== '0'; } catch (e) { return true; } })(), env: 0, wait: 0 };
function envStandIn(old, now) { if (!OFFCARD.on || OFFCARD.env || !old || old === now) return;
  if (scene.environment === old) scene.environment = now; if (stage.environment === old) stage.environment = now;
  if (DSKY.neb === old) DSKY.neb = now; if (CON.env0 === old) CON.env0 = now; if (TQ.studio && TQ.studio.gameEnv === old) TQ.studio.gameEnv = now;
  if (old.renderTarget) { old.renderTarget.dispose(); OFFCARD.env = 1; } }   /* (its texture.dispose() alone would free nothing: three frees it with its target) */
function cardNow() { if (OFFCARD.on) OFFCARD.wait++; return !OFFCARD.on; }
setTimeout(() => { if (window.JAX) window.JAX.offcard = OFFCARD; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'UNSEEN PICTURES: ' + (OFFCARD.on ? 'OFF THE CARD' : 'ON THE CARD (14 MB, as before)') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); OFFCARD.on = !OFFCARD.on; try { localStorage.setItem('jax.offcard', OFFCARD.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
/* CODE STAMPS (index.html, docs/SPEED.md 10): code the browser already holds is not asked for again. Written by the deploy: "not in this copy" when the page carries none */
setTimeout(() => { if (typeof perfRow !== 'function') return; const C = window.CODEST || {}, get = () => { try { return localStorage.getItem('jax.codestamps') !== '0'; } catch (e) { return true; } }, b = document.createElement('button'), l = () => b.textContent = 'CODE STAMPS: ' + (get() ? 'ON' : 'OFF') + ' (now ' + (C.on ? 'in use, ' + C.bad + ' wrong copies fetched again' : 'not in use') + ') -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('jax.codestamps', get() ? '0' : '1'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
