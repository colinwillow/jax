// ================================================================ THE SKATEBOARD ON THE GROUND (Colin, Dec 23: "being able to really CARVE and skateboard, would be really awesome"). docs/BOARDS.md
// The skates' ground step (05z bladeGround) still moves her; on a board this part decides the steering, just before it:
//   THE EDGE  CRV.e, -1 .. 1 (+ = her left): the stick asks for it, she ROLLS onto it (a spring, ~.2 s from edge to edge). The board turns as the edge is deep: a tight arc slow, a wide one fast, her line turns with it, so nothing is scrubbed off.
//   THE LINK  off one edge onto the other = a push out of her legs (CRV.link, bigger with each one of the chain, up to about 21 m/s, more than pushing gives). The foot stays on the board while she is on an edge.
//   THE SLIDE thumb pulled back past CRV.slA = the board across her travel: it bleeds speed, her line bends to the thumb's side; thumb forward or sideways again = she comes out THAT way with what is left.
//   THE PUMP  a hollow (the foot of a pipe, a bank) pressed through with the stick held = speed.
// Before this the brake began 110 degrees off her nose: a left-right-left with the thumb hit it at every change and she stood still (measured: 12 > .7 m/s at the first change).
var CRV = { on: (() => { try { return localStorage.getItem('jax.boardcarve') !== 'OLD'; } catch (e) { return true; } })(), e: 0, ev: 0, w: 0, pk: 0, t: 0, n: 0, pool: 0, idle: 0, out: 0, sl: 0, backT: 0, N: null, pumped: 0, dem: 0,
  k: 120, c: 19, lean: .92, r0: .8, r2: .022, ask: 32 * Math.PI / 180, slA: 136 * Math.PI / 180, slB: 112 * Math.PI / 180, slHold: .1, slBrake: 11, slBend: 1.7, outW: 9.5, link: [1.1, 1.7, 2.3], linkMax: 27, hold: .8, holdMax: 19, pumpK: 2.7, pushTop: 18 };
const _crvF = new THREE.Vector3(), _crvS = new THREE.Vector3(), _crvT = new THREE.Vector3(), _crvN = new THREE.Vector3(), _crvQ = new THREE.Quaternion();
const crvOn = () => CRV.on && brdOn(), crvR = v => CRV.r0 + CRV.r2 * v * v, crvRate = v => v / crvR(v) + 4.5 * Math.max(0, 1 - v / 3);
bladeGround = (up => function (P, S, dt, wish, mag, boosting) { if (P !== player || !crvOn()) return up(P, S, dt, wish, mag, boosting); const C = CRV, B = BLADES, K = BOARD.par[BOARD.kind], sk = BOARD.kind === 'skate', v = S.v, n = bladeN(P.pos, _crvN), sp = v.length();
  C.w = 0; if (C.t < 9) C.t += dt; let rel = 0, back = false; const st = !!(P.aimNow || input.firing || input.aiming || input.tpsAim || (SHOTF.on && P.combatT > 0 && isGun()));
  if (mag > .1 && S.stance > 0) { bladeStick(wish, n, _crvS); _crvF.copy(S.H).addScaledVector(n, -S.H.dot(n)).normalize(); rel = Math.atan2(_crvT.crossVectors(_crvF, _crvS).dot(n), _crvF.dot(_crvS)); back = Math.abs(rel) > (S.braked ? C.slB : C.slA) && mag > .45; }
  /* the brake only when the thumb MEANS it: past slA and staying there; sweeping across to the other side is the next carve */
  C.backT = back ? C.backT + dt : 0; const slide = !st && back && (S.braked || sp > 1.2 && (C.backT > C.slHold || sp < 2.5)); B.back = st ? -.35 : slide ? 9 : -9;
  if (sk) { if (st) { C.e *= Math.exp(-10 * dt); C.ev = 0; C.n = 0; C.pool = 0; C.sl = 0; B.turn = K.turn; B.turnV = K.turnV; B.carve = 1.05; B.pushV = K.pushV; }
    else { B.turn = B.turnV = 1e-6; B.carve = 0; B.brake = C.slBrake; let w = 0;
      if (slide) { C.sl += dt; C.out = 0; C.e *= Math.exp(-12 * dt); C.ev = 0; C.pk = 0; if (sp > 2) w = Math.sign(rel) * C.slBend * brdC((2.93 - Math.abs(rel)) / .4, 0, 1); }
      else { if (C.sl > .1 && mag > .2 && sp > 1.5 && Math.abs(rel) > .15) { C.out = .3; C.outN = (C.outN || 0) + 1; } C.sl = 0;
        /* the edge */ const r = rel - C.e * crvRate(sp) * .07; C.dem = mag > .1 ? brdC(r / C.ask, -1, 1) * zbSm(.15, .6, mag) : 0; C.ev += ((C.dem - C.e) * C.k - C.ev * C.c) * dt; C.e = brdC(C.e + C.ev * dt, -1.08, 1.08); w = C.e * crvRate(sp);
        if (C.out > 0) { C.out -= dt; const q = brdC(rel * 14, -C.outW, C.outW); if (Math.abs(rel) < .06 || mag < .1) C.out = 0; else { w = q; C.e = brdC(C.e, -.7, .7); } }
        /* the link: through the middle, off a deep edge */ if (Math.abs(C.e) > Math.abs(C.pk) && (!C.pk || C.e * C.pk > 0)) C.pk = C.e;
        if (C.pk && C.e * C.pk < 0) { if (Math.abs(C.pk) > .55 && C.t > .28 && C.t < 2.6) { const i = Math.min(C.n, C.link.length - 1); C.pool += C.link[i] * Math.max(0, 1 - sp / C.linkMax) * 1.6; C.n++; BOARD.cv = (BOARD.cv || 0) - .9; try { sfxSet('whoosh', .12 + .03 * Math.min(4, C.n), .7, .85); } catch (e) {} } else C.n = 0; C.pk = C.e; C.t = 0; }
        if (Math.abs(C.e) < .3) { C.idle += dt; if (C.idle > .9) C.n = 0; } else C.idle = 0; }
      if (C.pool > 0 && sp > .5) { const a = Math.min(C.pool, 7 * dt); C.pool -= a; v.multiplyScalar(1 + a / sp); }
      if (Math.abs(C.e) > .6 && sp > 3 && sp < C.holdMax) v.multiplyScalar(1 + C.hold * (1 - sp / C.holdMax) * dt / sp * 2);
      if (w) { _crvQ.setFromAxisAngle(n, w * dt); S.H.applyQuaternion(_crvQ); v.applyQuaternion(_crvQ); } C.w = w; if (C.out > 0) v.multiplyScalar(Math.exp(-.35 * dt));
      B.coast = Math.abs(C.e) > .2 ? 0 : C.P0 ? C.P0.b.coast : .12; B.pushV = Math.abs(C.e) > .3 || C.out > 0 ? 0 : K.pushV * brdC((C.pushTop + 3 - sp) / 5, 0, 1); }
    /* the pump: how fast the ground bends up under her */ if (C.N && mag > .3 && !slide && sp > 2 && dt > 1e-5) { _crvT.subVectors(n, C.N); const b = -_crvT.dot(v) / sp; if (b > .001 && b < .25) { const a = C.pumpK * b * Math.max(0, 1 - sp / 26) * 1.5; v.multiplyScalar(1 + a / sp); C.pumped = Math.min(1, C.pumped + b * 2.2); } } }
  C.N = (C.N || new THREE.Vector3()).copy(n); C.pumped *= Math.exp(-5 * dt);
  const r = up(P, S, dt, wish, mag, boosting); if (sk && !st) S.steer = C.w; if (!S.gnd) { C.N = null; C.pool = 0; C.sl = 0; } return r; })(bladeGround);
/* the numbers it writes go back with the ride */
rideSet = (up => function (kind) { const C = CRV; if (C.P0) { Object.assign(BLADES, C.P0.b); SKSM.pull = C.P0.pull; SKSM.carve = C.P0.carve; C.P0 = null; } up(kind); C.e = C.ev = C.n = C.pool = C.sl = C.out = 0; if (!crvOn()) return; C.P0 = { pull: SKSM.pull, carve: SKSM.carve, b: { back: BLADES.back, turn: BLADES.turn, turnV: BLADES.turnV, carve: BLADES.carve, brake: BLADES.brake, pushV: BLADES.pushV, pump: BLADES.pump, coast: BLADES.coast } };
  if (BOARD.kind === 'skate') { SKSM.pull = 9; SKSM.carve = false; BLADES.pump = 0; } })(rideSet);
setTimeout(() => { if (window.JAX) window.JAX.carve = CRV; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATEBOARD CARVE: ' + (CRV.on ? 'ON (edges, links build speed, powerslide out)' : 'OLD (steers like the skates)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const k = BOARD.kind; rideSet('skates'); CRV.on = !CRV.on; rideSet(k); try { localStorage.setItem('jax.boardcarve', CRV.on ? 'ON' : 'OLD'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('CARVE: WIDER AT SPEED', () => CRV.r2 * 1000, v => { CRV.r2 = v / 1000; }, 2, 8, 60, v => (+v).toFixed(0)); perfStep('CARVE: ROLLS ONTO ITS EDGE (spring)', () => CRV.k, v => { CRV.k = v; CRV.c = 1.75 * Math.sqrt(v); }, 10, 40, 260, v => (+v).toFixed(0)); perfStep('CARVE: A LINK GIVES x', () => CRV.link[1] / 1.7, v => { CRV.link = [1.1 * v, 1.7 * v, 2.3 * v]; }, .1, 0, 3, v => (+v).toFixed(1)); } }, 0);
