// ---------------------------------------------------------------- LAST CALL: the shaders of what stands round her, made behind the cover
// The loader compiles the world early; what came after that (a hive's batches, a jump kit, a material that took its last patch late) compiled on the first look
// around: 8 shaders in the first seconds of play, 15 to 45 ms each on the test server, one frame each. At the very end of the play loader (10 playLoad, after every
// patch, before the cover lifts) every mesh within LASTC.r m of her is asked for once more on the path play draws with. A shader that exists costs a look-up, one that does not
// would have been made seconds later anyway: nothing extra is held (the phone's budget: far things and things that may never come stay out).
// Perf PERFORMANCE: LAST CALL (jax.lastcall), next load. JAX.lastc = { n: shaders made, ms, asked }
const LASTC = { on: (() => { try { return localStorage.getItem('jax.lastcall') !== '0'; } catch (e) { return true; } })(), r: 70, n: 0, ms: 0, asked: 0, err: '' };
async function lastCall() { if (!LASTC.on || selecting) return; const t0 = performance.now(), p0 = renderer.info.programs.length, P = player.pos;
  try { const deb = []; if (typeof rphMesh === 'function' && FAM.pj0) for (const f of [() => famDeb('pj0'), () => rphMesh('pj0')]) try { const m = f(); if (m) deb.push(m); } catch (e) {} /* the first block she breaks: all block styles share one shader */
    try { nfSweep(); } catch (e) {} /* (10) the see-through patch: it came 2.5 s into play and made those shaders twice */ newObjPatch(scene); for (const f of [() => warpSweep(), () => kSweep(scene), () => ehitSweep(), () => accentSweep(true), () => giSweep(scene), () => rigTick()]) try { f(); } catch (e) {}
    scene.updateMatrixWorld(true); const seen = new Set(), L = [], B = new THREE.Sphere(), later = NOTITLE ? new Set(h2Ex()) : null;
    const walk = (o, top) => { if (!o.visible || later && later.has(o)) return; if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && o.layers.mask && !(o.isInstancedMesh && !o.count)) {
        const k = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' + !!o.instanceColor : '') + (o.isSkinnedMesh ? 's' : '') + (o.morphTargetInfluences ? 'm' : '') + (o.receiveShadow ? 'r' : '') + o.type;
        if (!seen.has(k)) { let near = true; const g = o.geometry; if (o.frustumCulled && g) { if (o.boundingSphere) B.copy(o.boundingSphere); else { if (!g.boundingSphere) g.computeBoundingSphere(); B.copy(g.boundingSphere); } B.applyMatrix4(o.matrixWorld); near = !(B.distanceToPoint(P) > LASTC.r); } if (near) { seen.add(k); L.push(o); } } }
      for (const c of o.children) walk(c); };
    for (const o of scene.children) walk(o); L.push(...deb); LASTC.asked = L.length;
    for (let i = 0; i < L.length; i += 6) { const part = L.slice(i, i + 6), n0 = renderer.info.programs.length, t = performance.now();
      wuPathCompile({ traverse: f => part.forEach(f), traverseVisible: () => {} }, scene);
      if (renderer.info.programs.length > n0 || performance.now() - t > 8 || i % 60 === 54) await wuFrame(); }
  } catch (e) { LASTC.err = String(e).slice(0, 120); console.warn('[last call]', e); }
  LASTC.n = renderer.info.programs.length - p0; LASTC.ms = Math.round(performance.now() - t0); console.log('[last call] +' + LASTC.n + ' shaders of ' + LASTC.asked + ' asked, ' + LASTC.ms + ' ms'); }
setTimeout(() => { if (window.JAX) window.JAX.lastc = LASTC; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'LAST CALL (the shaders round her made under the loader): ' + (LASTC.on ? 'ON' + (LASTC.ms ? ' (+' + LASTC.n + ', ' + LASTC.ms + ' ms)' : '') : 'OFF (on the first look at them)') + ' -- next load'; l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 3000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LASTC.on = !LASTC.on; try { localStorage.setItem('jax.lastcall', LASTC.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
