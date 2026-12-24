// ---------------------------------------------------------------- SAME LIGHTS, SAME NUMBER
// three.js gives its light set-up a new version number whenever the number of lights / shadows it draws with changes, and every lit material that sees a new number works out its whole
// shader key again (a list of ~90 settings, a string of some hundred letters) to land on the shader it already had. She is drawn in a pass of her own (10 HIRES) with other
// lights than the world: the set-up went A > B > A twice a frame, each A a "new" one, and 14 to 20 materials a frame did all that for nothing. The number now follows the content: A keeps A's.
// Two hooks in vendor/three.module.min.js (globalThis.LVER): a new three.js needs them again.
// A patch put on any material (00_core FIXED PATCH ORDER) starts all numbers over (gen): some materials read another one's patch list live (the title's gun, 08_select tsw), and it was only this waste that kept them right.
// jax.lver = 0: as before; = test: the key is worked out anyway and compared, JAX.lver.bad counts materials that would have changed shader (JAX.lver.who names them). Perf PERFORMANCE: SAME LIGHTS SAME NUMBER, live.
const LVER = { on: true, test: false, n: 0, same: 0, chks: 0, bad: 0, who: new Map(), diff: [], next: 1e6,
  gen: 0,
  v(a, k) { if (a.$g !== LVER.gen) { a.$g = LVER.gen; a.$v = null; } const M = a.$v || (a.$v = new Map()); let v = M.get(k); if (v === undefined) { v = LVER.next++; M.set(k, v); LVER.n++; } else LVER.same++; return v; },
  chk(g, m, o, key) { LVER.chks++; const p = g.programs && g.programs.get(key); if (p === g.currentProgram) return; LVER.bad++; const w = (m.name || m.type) + ' | ' + (o.name || o.userData._by || (o.parent && (o.parent.name || o.parent.userData._by)) || o.type) + (p ? ' (other)' : ' (new)'); LVER.who.set(w, (LVER.who.get(w) || 0) + 1);
    if (LVER.diff.length < 12) { const A = String(g.currentProgram && g.currentProgram.cacheKey).split(','), B = String(key).split(','); LVER.diff.push([w, Math.round(performance.now()), A.length, B.length, B.map((t, i) => t === A[i] ? '' : i + ':' + String(A[i]).slice(0, 60) + '>' + t.slice(0, 60)).filter(Boolean).slice(0, 8).join(' ')]); } } };
try { const v = localStorage.getItem('jax.lver'); LVER.on = v !== '0'; LVER.test = v === 'test'; } catch (e) {} if (LVER.on) globalThis.LVER = LVER;
setTimeout(() => { if (window.JAX) window.JAX.lver = LVER; if (typeof perfRow !== 'function') return; const b = document.createElement('button'); const l = () => b.textContent = 'SAME LIGHTS SAME NUMBER: ' + (LVER.on ? 'ON' : 'OFF (every lit material works out its shader key again each frame)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LVER.on = !LVER.on; globalThis.LVER = LVER.on ? LVER : null; try { localStorage.setItem('jax.lver', LVER.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
