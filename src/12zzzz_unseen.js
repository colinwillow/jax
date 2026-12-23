// ================================================================ WORK NOBODY SEES (docs/BUDGET.md, "What nobody can see"): the same for every page. tools/hidden.mjs finds them.
//   EMPTY POOLS: sparks, trails, debris, pickups: pools that wait in the scene with nothing in them. three still binds their program, buffers + uniforms and sends a draw of 0 triangles, in every pass (10 to 15 a frame).
//   Here such a draw is not sent. Each still goes through once every EMT.every ms: its program stays built for the light set of the moment, so the first spark of a fight never waits for a compile.
//   Until the play loader has faded everything goes through (its warm-up draws the pools on purpose).
//   Perf PERFORMANCE: EMPTY POOLS (jax.emptypools). Debug: JAX.unseen
const EMT = { on: (() => { try { return localStorage.getItem('jax.emptypools') !== '0'; } catch (e) { return true; } })(), arm: (() => { try { return localStorage.getItem('jax.idlearm') !== '0'; } catch (e) { return true; } })(), every: 2000, n: 0, last: 0, at: new WeakMap() };
{ const R = renderer, rbd = R.renderBufferDirect, inf = R.info, rs = inf.reset;
  R.renderBufferDirect = function (cam, sc, geo, mat, obj) { if (EMT.on && (obj.isInstancedMesh ? obj.count === 0 || geo.drawRange.count === 0 : geo.drawRange.count === 0) && !selecting && !WARMUP.hold && !PLOAD.on) {
      const now = performance.now(), t = EMT.at.get(mat); if (t !== undefined && now < t) { EMT.n++; return; } EMT.at.set(mat, now + EMT.every * (.8 + Math.random() * .4)); }
    return rbd.apply(this, arguments); };
  inf.reset = function () { EMT.last = EMT.n; EMT.n = 0; return rs.apply(this, arguments); }; }
setTimeout(() => { if (window.JAX) window.JAX.unseen = EMT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'EMPTY POOLS: ' + (EMT.on ? 'SKIPPED (' + EMT.last + ' draws of nothing left out last frame)' : 'DRAWN (as before)'); l(); setInterval(() => { if (b.offsetParent) l(); }, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EMT.on = !EMT.on; try { localStorage.setItem('jax.emptypools', EMT.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b);
  const c = document.createElement('button'), m = () => c.textContent = 'ARRIVAL RESTS: ' + (ARR.rest === false ? 'OFF (its mesh moves every frame, seen or not)' : 'ON (far + out of the picture: no skinning; now ' + (ARR.resting ? 'resting' : 'moving') + ')'); m(); setInterval(() => { if (c.offsetParent) m(); }, 1000);
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ARR.rest = ARR.rest === false; try { localStorage.setItem('jax.arrrest', ARR.rest ? '1' : '0'); } catch (er) {} m(); }); perfRow('PERFORMANCE', c);
  const d = document.createElement('button'), k = () => d.textContent = 'IDLE ARM CABLES: ' + (EMT.arm ? 'HIDDEN (no arm in the world: 7,392 triangles left out)' : 'DRAWN (as before)'); k();
  d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EMT.arm = !EMT.arm; if (!EMT.arm && ACAB.mesh && !SBISO.on) ACAB.mesh.visible = true; try { localStorage.setItem('jax.idlearm', EMT.arm ? '1' : '0'); } catch (er) {} k(); }); perfRow('PERFORMANCE', d); }, 0);
