// ---------------------------------------------------------------- FACE THE SHOT (Colin, Dec 23, gamepad: "running toward the camera while shooting, she fights between
// facing the shot and facing the run. She should face the shot and RUN BACKWARDS").
// Two things were wrong. (1) A bullet gun let go of her facing the frame the trigger came up, so every TAP snapped her onto the aim and the run turned her back: 170 deg, twice
// a shot (measured). Now every gun keeps her on the shot for a short beat (SHOTF.hold; the launchers SHOTF.holdTube), then she turns back into the run with a soft start.
// (2) The diagonal backpedals mixed the backpedal clip with a strafe clip; that one RUNS sideways with its hips turned 77 deg, so half forward + half backward = feet that go
// nowhere (6.5 m/s of slip at 6.3 m/s). Now the legs have two families: AHEAD (run + strafes, travel up to ~105 deg off the shot) and BACK (the backpedal alone, its hips turned
// onto the travel, the spine turned back by the same amount). The change between them has a dead band (LEGW.inA / outA), so a stick on the border does not flicker.
// Her heading still has ONE writer: 10 update's facing block (faceYaw -> P.yaw). This file only gives it the hold, the shot's direction and the turn-back rate.
var SHOTF = { on: (() => { try { return localStorage.getItem('jax.shotface') !== '0'; } catch (e) { return true; } })(), hold: (() => { try { const v = parseFloat(localStorage.getItem('jax.shothold')); return v >= .1 && v <= 1.5 ? v : .5; } catch (e) { return .5; } })(),
  holdTube: .9, wait: .6, inRate: 22, maxW: 26 /* rad/s: the turn onto the shot, half a circle in ~.15 s */, outT: .22, outMin: .12 };
var LEGW = { back: false, h: 0, hb: 0, w: 0, inA: 115 * Math.PI / 180, outA: 94 * Math.PI / 180, nat: 1.9 /* m a cycle the backpedal's feet cover (measured) */, cad: 2.6 /* most cycles a second */, maxS: 1.4, lift: 1.25, pick: .13, rate: 14, k: 0, ang: 0 };
function faceHold() { return !SHOTF.on ? (weapon() in GUNS ? 0 : COMBAT.hold) : weapon() in GUNS ? SHOTF.hold : isGun() ? SHOTF.holdTube : COMBAT.hold; }
// where a shot leaves: along the aim, also while her body is still turning onto it
function shotDir(P) { const a = TPS.on ? tpsYaw(P) : SHOTF.on && P.aimNow ? Math.atan2(aimW.x, aimW.z) : SHOTF.on && P.combatT > 0 ? P.combatYaw : P.yaw; return new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); }
// the pad's / mouse's first shot with the aim behind her: it waits (P.faceW, .2 s at most, she turns meanwhile) until she faces it, or the flash went off at her hip the wrong way; a quick tap is kept
function faceShot(P, dt) { const f = input.firing && !P.sk; P.fireOK = !!input.firing; if (!SHOTF.on || !TPS.on) { P.faceW = 0; return; } const off = Math.abs(Math.atan2(Math.sin(P.combatYaw - P.yaw), Math.cos(P.combatYaw - P.yaw))) > SHOTF.wait;
  if (P.faceW > 0) { P.faceW -= dt; P.fireOK = !off || P.faceW <= 0; if (P.fireOK) P.faceW = 0; } else if (f && off && P.fireCd <= 0 && P.grounded) { P.faceW = .2; P.fireOK = false; } }
// the turn back into the run: 0..1 on its rate, up from outMin over outT s; P.turnOut holds while she is still coming round (08 animate keeps the legs on her travel)
function faceOut(P, dy, dt) { if (!SHOTF.on) { P.turnOut = false; return 1; } if (P.aimNow || P.combatT > 0) { P.outT = 0; P.outA = true; P.turnOut = false; return 1; } if (!P.outA) { P.turnOut = false; return 1; }
  P.outT += dt; P.turnOut = Math.abs(dy) > .14; if (!P.turnOut && P.outT > SHOTF.outT) { P.outA = false; return 1; } const u = Math.min(1, P.outT / SHOTF.outT); return SHOTF.outMin + (1 - SHOTF.outMin) * u * u * (3 - 2 * u); }
// the legs for a travel `ang` off her facing (+ = her left): weights into lo, always moveW in all
function legDir(lo, ang, moveW, speed01, dt) { const L = LEGW, a = Math.abs(ang); if (speed01 > .06) { L.back = a > (L.back ? L.outA : L.inA); L.ang = ang; } else ang = L.ang;
  if (L.back) { lo.legs_b = (lo.legs_b || 0) + moveW; return; }
  const s = Math.min(1, Math.abs(ang) / (Math.PI / 2)), n = ang >= 0 ? 'legs_l' : 'legs_r'; lo.legs_f = (lo.legs_f || 0) + (1 - s) * moveW; if (s > 0) lo[n] = (lo[n] || 0) + s * moveW; }
function legBackW() { const w = W.legs_b ? W.legs_b.lo : 0; let s = 0; for (const n of ['legs_f', 'legs_b', 'legs_l', 'legs_r', 'walk', 'jog']) if (W[n]) s += W[n].lo; return s > .02 ? w / s : 0; }
// one cycle's ground: the backpedal steps shorter, never faster than LEGW.cad cycles a second (legWarp makes up the rest with a longer step)
function legLen(len, speed01) { LEGW.w = SHOTF.on ? legBackW() : 0; return LEGW.w < .01 ? len : len + (Math.max(LEGW.nat, speed01 * RUN / LEGW.cad) - len) * LEGW.w; }
const _lwA = new THREE.Vector3(), _lwB = new THREE.Vector3(), _lwQ = new THREE.Quaternion(), _lwP = new THREE.Quaternion(), _lwR = new THREE.Quaternion(), _lwY = new THREE.Vector3(0, 1, 0);
function legTurn(b, a) { _lwQ.setFromAxisAngle(_lwY, a); b.getWorldQuaternion(_lwP); b.parent.getWorldQuaternion(_lwR); b.quaternion.copy(_lwR.invert().multiply(_lwQ.multiply(_lwP))); b.updateMatrixWorld(true); }
function legWarp(rc, dt, speed01) { const P = player, L = LEGW, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!SHOTF.on || !rc || !W.legs_b) { L.h = 0; return; }
  const all = act.legs_b.lo.getEffectiveWeight() * 1, wb = Math.min(1, all); let ex = 0;   /* (a move over the legs takes the weight, and the turn goes with it) */
  if (L.back) { const want = wrap(L.ang - Math.PI); if (wb < .08) L.hb = want; else L.hb = clamp(L.hb + wrap(want - L.hb) * (1 - Math.exp(-L.rate * dt)), -1.5, 1.5); }
  else { const sw = (act.legs_l ? act.legs_l.lo.getEffectiveWeight() : 0) + (act.legs_r ? act.legs_r.lo.getEffectiveWeight() : 0), o = Math.abs(L.ang) - Math.PI / 2; if (o > 0 && sw > .01) ex = Math.sign(L.ang) * Math.min(o, .4) * sw; }
  L.ex = damp(L.ex || 0, ex, L.rate, dt); L.h = L.hb * wb + L.ex; L.k = wb; if (Math.abs(L.h) < .004 && wb < .02) { L.h = 0; return; }
  const B = wrBones(); if (!B || !rc.spine) { L.h = 0; return; } model.updateMatrixWorld(true);
  if (Math.abs(L.h) > .004) { legTurn(B.Hips, L.h); legTurn(rc.spine, -L.h); }
  const s = 1 + (clamp(speed01 * RUN / L.cad / L.nat, 1, L.maxS) - 1) * wb; if (s < 1.02 || P.grounded === false) return;
  /* the longer step: each foot's way out from under her hips, x s along the travel, its lift x LEGW.lift; two-bone, the foot's own angle kept */
  B.Hips.getWorldPosition(_lwB); const a = P.yaw + L.h + Math.PI, ux = Math.sin(a), uz = Math.cos(a), y0 = root.position.y + .1; for (const sd of ['Left', 'Right']) { B[sd + 'Foot'].getWorldPosition(_lwA); const al = (_lwA.x - _lwB.x) * ux + (_lwA.z - _lwB.z) * uz;
    const c = L[sd] || (L[sd] = { al, up: 0 }), vl = clamp((al - c.al) / Math.max(dt, 1e-3) / 5, 0, 1); c.al = al; c.up = damp(c.up, vl, 30, dt); /* (the foot coming through is picked up: the clip drags it 5 cm off the floor) */
    _lwA.x += ux * al * (s - 1); _lwA.z += uz * al * (s - 1); _lwA.y += (Math.max(0, _lwA.y - y0) * (L.lift - 1) + L.pick * c.up * Math.min(1, speed01 * 1.3)) * wb; legTo(B[sd + 'UpLeg'], B[sd + 'Leg'], B[sd + 'Foot'], _lwA, _lwP.identity()); }
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { SHOTF, LEGW }); if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'FACE THE SHOT: ' + (SHOTF.on ? 'ON (runs backwards / sideways while she shoots)' : 'OFF (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHOTF.on = !SHOTF.on; try { localStorage.setItem('jax.shotface', SHOTF.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('FACE THE SHOT: STAYS ON IT AFTER A SHOT', () => SHOTF.hold, x => { SHOTF.hold = x; try { localStorage.setItem('jax.shothold', x); } catch (e) {} }, .1, .1, 1.5, x => x.toFixed(1) + ' s'); }, 0);
