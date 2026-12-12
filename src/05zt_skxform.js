// ---------------------------------------------------------------- SKATES TRANSFORM (Colin, Dec 12: "when you put the rollerblades on and off I want them to fold out and
// fold in rather than just popping on and off, and the character popping to new positions. Maybe she subtly jets up for a second -- just a few feet off the ground --
// the blades roll and fold out and transform onto her feet, then she lands; vice versa for taking them off"). Watches the skates toggle (arena BLADES.want, city CSK.on);
// on a change, from the ground: a JET HOP (SKXF.hopV: ~.9 m, her jet-feet kick lit), the fold itself slowed to SKXF.foldT so the plate / trucks / wheels (05z SKFD: unlatch,
// swing down, turn into line, spin up) transform mid-air, a whirr + clicks, and a SOFT LANDING (on skates: the big-land crouch, shallow: SKXF.landDepth). Input stays hers
// (the hop only sets her rise). Its own part so the blades file stays the blades worker's. Perf PLAYER & MOVES: SKATES TRANSFORM: FOLD (default) / POP (jax.skxform).
var SKXF = { mode: (() => { try { return localStorage.getItem('jax.skxform') || 'FOLD'; } catch (e) { return 'FOLD'; } })(), hopV: 7, foldT: .55, landDepth: .45, last: null, cur: null, n: 0, dbg: {} };
function skxfWant() { if (typeof ARN !== 'undefined' && ARN && ARN.on) return typeof BLADES !== 'undefined' && !!BLADES.want; return typeof CSK !== 'undefined' && !!CSK.on; }
function skxfTick(dt) { const P = typeof player !== 'undefined' ? player : null; if (!P || typeof selecting === 'undefined' || selecting || !model) { SKXF.last = null; return; }
  const want = skxfWant(); if (SKXF.last === null) { SKXF.last = want; return; }
  if (want !== SKXF.last) { SKXF.last = want; if (SKXF.mode === 'FOLD') skxfStart(P, want); }
  const C = SKXF.cur; if (!C) return; C.t += dt;
  if (C.t > .12 && !C.clk) { C.clk = 1; try { sfxSet('ping', .22, 1.9, 2.1); } catch (e) {} }   /* the latch */
  if (C.t > .32 && !C.clk2) { C.clk2 = 1; try { sfxSet('imp_knock', .26, 1.5, 1.7); } catch (e) {} }   /* the trucks lock */
  const gnd = P.sk ? !!P.sk.gnd : !!P.grounded; if (C.t > .15 && gnd && !C.landed) { C.landed = 1; if (P.sk && typeof skBigLand === 'function' && skBigLand(P, 0) && typeof SKBL !== 'undefined' && SKBL.cur) SKBL.cur.dep = SKXF.landDepth;   /* the soft skate crouch */
    try { sfxSet('land', .18, 1.1, 1.25); } catch (e) {} }
  if (C.t > 1.6 || C.landed) { if (typeof BLADES !== 'undefined' && C.foldT0 != null) BLADES.foldT = C.foldT0; SKXF.dbg = { on: C.on, t: +C.t.toFixed(2), landed: !!C.landed, apex: +(C.apex || 0).toFixed(2) }; SKXF.cur = null; return; }
  C.apex = Math.max(C.apex || 0, P.pos.y - C.y0); }
function skxfStart(P, on) { const gnd = P.sk ? !!P.sk.gnd : !!P.grounded; if (!gnd || P.kd) return;   /* only from the ground (in the air the fold plays as before) */
  const C = SKXF.cur = { on, t: 0, y0: P.pos.y, foldT0: typeof BLADES !== 'undefined' ? BLADES.foldT : null }; SKXF.n++; if (typeof BLADES !== 'undefined') BLADES.foldT = SKXF.foldT;
  if (P.sk) { P.sk.v.y = SKXF.hopV; P.sk.gnd = false; P.sk.air = 0; P.pos.y += .03; } else { P.vel.y = SKXF.hopV; P.grounded = false; P.air = Math.max(P.air || 0, .1); P.jumps = Math.max(P.jumps || 0, 1); }
  P.bootKick = Math.max(P.bootKick || 0, .45);   /* her jet-feet flame for the lift */
  try { sfxSet('whoosh', .28, 1.5, 1.7); } catch (e) {} }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES TRANSFORM: ' + (SKXF.mode === 'FOLD' ? 'FOLD (a jet hop: the blades unfold / fold mid-air, a soft landing)' : 'POP (the old instant swap)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKXF.mode = SKXF.mode === 'FOLD' ? 'POP' : 'FOLD'; try { localStorage.setItem('jax.skxform', SKXF.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.skx = SKXF; }, 0);
