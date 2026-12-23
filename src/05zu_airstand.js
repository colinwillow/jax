// ---------------------------------------------------------------- SKATES IN THE AIR: STRAIGHTEN OUT FOR THE JETPACK AND FOR A SHOT
/* (Colin: "flipping, then jetpack or shooting: she keeps flipping. She should straighten out for both") While the jetpack lifts her (BOOST2.up) or she shoots / aims in the air
   (and for the beat after a shot, 08a), any flip she is in ends and her body turns UPRIGHT the short way round: feet down, for a shot facing it. One spring on her body's
   turn (S.sdW, rad/s, world), started at the spin she already has, so the flip flows into it: no pop, no stop. Nearly half way round with the spin still on, the turn goes ON
   rather than back. Near a landing "up" is the surface's own normal. The FORWARD boost (BOOST2.on: her nose steers it) is left alone. While it holds, the stick does not
   flip her; a NEW flip (a flick, a double jump) plays its one turn and she comes upright again; after it a stick still held has to be let go or moved first (S.rotOK). */
var AIRSTAND = { on: (() => { try { return localStorage.getItem('jax.airstand') !== '0'; } catch (e) { return true; } })(), k: 9 /* 1/s, how fast the angle closes */, w: 15 /* rad/s at most */, a: 30 /* 1/s, how fast the turn picks up */, through: 150 * Math.PI / 180, jetT: .05 /* s the jets are held before she straightens */, djT: .28 /* ... when that press was the double jump: a tap keeps its flip */, n: 0 };
const _asE = new THREE.Vector3(), _asU = new THREE.Vector3(), _asN = new THREE.Vector3(), _asF = new THREE.Vector3(), _asR = new THREE.Vector3(), _asQ = new THREE.Quaternion(), _asQ2 = new THREE.Quaternion(), _asM = new THREE.Matrix4();
function sdVec(q, out) { const s = q.w < 0 ? -1 : 1, n = Math.hypot(q.x, q.y, q.z); return n < 1e-7 ? out.set(0, 0, 0) : out.set(q.x, q.y, q.z).multiplyScalar(s * 2 * Math.atan2(n, Math.abs(q.w)) / n); }   /* a turn as axis x angle, the short way */
function sdSpin(S) { const w = S.sdW || (S.sdW = new THREE.Vector3()); w.set(0, 0, 0); if (S.lrCur && S.lrPrev && S.lrDt > 1e-5 && S.air > S.lrDt * 2) sdVec(_asQ.copy(S.lrCur).multiply(_asQ2.copy(S.lrPrev).invert()), w).divideScalar(S.lrDt); if (w.length() > 24) w.setLength(24); }
function airStand(P, S, dt) { const off = push => { if (S.sdOn) { S.sdOn = false; S.sdFree = false; if (!push) { S.rotOK = false; (S.stk0 = S.stk0 || new THREE.Vector3()).copy(_zbStk); } } return false; };
  if (!AIRSTAND.on || S.lipQ || BOOST2.on) return off();
  if (BOOST2.up) S.jetH = (S.jetH || 0) + dt; else S.jetH = 0; if (!S.dj) S.djAt = null; else if (S.djAt == null) S.djAt = S.air;
  const shoot = !!(P.aimNow || input.firing || input.aiming), jet = BOOST2.up && S.jetH > (S.djAt != null && Math.abs(S.air - S.jetH - S.djAt) < .12 ? AIRSTAND.djT : AIRSTAND.jetT), aft = !shoot && !jet && S.sdOn, beat = aft && P.combatT > 0 && isGun(), fin = aft && S.sdA > .04;   /* (fin: what was begun is finished) */
  if (aft && S.rotOK && _zbStk.length() > .25) return off(true);   /* (a new push of the stick after the last shot flips her at once) */
  if (!shoot && !jet && !beat && !fin) return off();
  if (shoot || jet) { S.rotOK = false; (S.stk0 = S.stk0 || new THREE.Vector3()).copy(_zbStk); if (jet && !shoot && _zbStk.length() < .15) S.sdFree = true; if (S.sdFree && !shoot) S.rotOK = true; }   /* (jets: the stick turns her left / right once it was let go) */
  if (!S.sdOn) { S.sdOn = true; S.sdFree = false; S.sdYaw = S.airYw != null ? S.airYw : P.yaw; /* (10 has written P.yaw toward the stick by now) */ S.djLoop = false; S.djPh = null; S.djT = 0; S.djRate = 0; S.tk = null; S.spinW = null; S.afRem = null; sdSpin(S); AIRSTAND.n++; }
  if (S.djLoop) { S.djLoop = false; S.djPh = null; } S.tk = null; S.spinW = null; S.afRem = null; if (S.djT > 0) { S.sdNew = true; return true; } if (S.sdNew) { S.sdNew = false; sdSpin(S); }
  const N = S.landK && S.landN ? _asN.copy(S.landN).normalize() : _asN.set(0, 1, 0), U = _asU.set(0, 1, 0).applyQuaternion(S.bq);
  /* facing: the shot; else the heading she had, which the stick turns under the jets */
  if (shoot || beat) S.sdYaw = Math.atan2(_asF.copy(shotDir(P)).x, _asF.z); else if (jet && S.sdFree && Math.abs(input.move.x) > .12) { _asF.set(0, 0, 1).applyQuaternion(S.bq); if (U.y > .5) S.sdYaw = Math.atan2(_asF.x, _asF.z); }
  _asF.set(Math.sin(S.sdYaw), 0, Math.cos(S.sdYaw)); _asF.addScaledVector(N, -_asF.dot(N)); if (_asF.lengthSq() < 1e-4) _asF.set(0, 0, 1).applyQuaternion(S.bq).addScaledVector(N, -_asF.dot(N)); if (_asF.lengthSq() < 1e-4) return true; _asF.normalize(); _asR.crossVectors(N, _asF); _asQ.setFromRotationMatrix(_asM.makeBasis(_asR, N, _asF)).multiply(_asQ2.copy(S.bq).invert());
  sdVec(_asQ, _asE); let a = _asE.length(); S.sdA = a; const W = S.sdW;
  if (a > AIRSTAND.through && W.length() > 3) { const h = W.dot(_asE) / a; if (h < 0) _asE.multiplyScalar((a - 2 * Math.PI) / a), a = 2 * Math.PI - a; }
  if (a > 1e-5) _asE.multiplyScalar(Math.min(AIRSTAND.w, AIRSTAND.k * a) / a); W.lerp(_asE, 1 - Math.exp(-AIRSTAND.a * dt));
  const s = W.length() * dt; if (s > 1e-6) S.bq.premultiply(_asQ.setFromAxisAngle(_asE.copy(W).normalize(), s)); return true; }
/* her heading while she is held upright = where her nose points (a roll can leave the drawn body and P.yaw half a turn apart; upright the two must agree) */
function airStandYaw(S, f) { if (!S.sdOn || f.x * f.x + f.z * f.z < .3 || _asU.set(0, 1, 0).applyQuaternion(S.bq).y < .5) return null; return Math.atan2(f.x, f.z); }
setTimeout(() => { if (window.JAX) window.JAX.AIRSTAND = AIRSTAND; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKATES IN THE AIR: ' + (AIRSTAND.on ? 'STRAIGHTENS OUT for the jetpack and shots' : 'KEEPS FLIPPING (old)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AIRSTAND.on = !AIRSTAND.on; try { localStorage.setItem('jax.airstand', AIRSTAND.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
