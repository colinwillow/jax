// ---------------------------------------------------------------- STEP GLIDE (Colin, Dec 18: "running up or down ramps, curbs and stairs, she stutters, and the camera
// stutters with her (step, step, step)"). The collider stays exact; her DRAWN height and the camera's target height follow a damped ground height.
// Debug: STEP TEST COURSE (perf PLAYER & MOVES, JAX.stepCourse()): a 10-tread stair + landing, a curb, a stepped ramp, laid out in front of her.
var STPG = { on: (() => { try { return localStorage.getItem('jax.stepglide') !== 'OFF'; } catch (e) { return true; } })(), st: .12, stAir: .05, max: .6, down: .45, course: null, snaps: 0, dbg: {} };
/* Unity-style SmoothDamp: critically damped, stable at any dt */
function stpDamp(cur, tgt, S, k, st, dt) { const om = 2 / st, x = om * dt, ex = 1 / (1 + x + .48 * x * x + .235 * x * x * x), ch = cur - tgt, tmp = (S[k] + om * ch) * dt; S[k] = (S[k] - om * tmp) * ex; return tgt + (ch + tmp) * ex; }
/* (10, after the moves) STEP DOWN: walking off a stair tread / a curb (a drop under STPG.down) she stays ON the ground -- the old .12 m stick let every 20 cm tread
   be a little fall (air frames: the fall pose flickering, the camera's drop follow); then the GLIDE: her drawn height (P.stepDy, the root at 10) + the camera's
   height target follow a damped copy of her collider's height (STPG.st s on the ground, STPG.stAir in the air), so a step reads as a slope */
/* (2232, Colin: 'on foot on ramps / vert: her body tilts to match the surface as she walks or runs up, with the same eased transition over the lip') RAMP TILT ON
   FOOT: on the ground her body leans RTILT.k of the way onto the surface's normal (the skates' surface read: a step is flat, a ramp / a vert curve its slope; capped
   RTILT.max deg), about her feet, eased like the LIP EASE (05z LIPE.t); in the air / off it eases back upright. The tilt is undone before the next frame's yaw. */
var RTILT = { on: (() => { try { return localStorage.getItem('jax.rtilt') !== 'OFF'; } catch (e) { return true; } })(), k: .7, max: 40, q: new THREE.Quaternion(), q0: new THREE.Quaternion(), applied: false, n: new THREE.Vector3(), u: new THREE.Vector3(0, 1, 0), tq: new THREE.Quaternion(), dbg: {} };
function rampTiltUndo() { if (RTILT.applied && typeof root !== 'undefined') { root.quaternion.copy(RTILT.q0); RTILT.applied = false; } }
function rampTilt(dt) { const P = player, R = RTILT; rampTiltUndo(); if (!model || selecting) { R.q.identity(); return; }
  const veh = (typeof skVeh === 'function' && skVeh()) || P.ride || (typeof TRK !== 'undefined' && TRK.ride);
  const live = R.on && !veh && !P.sk && P.grounded && !P.wr && !P.kd && !P.aflip && !P.mantle && !P.slam && GF.kind === 'flat' && typeof skGrad === 'function';
  R.tq.identity(); if (live) { const g = skGrad(P.pos.x, P.pos.y, P.pos.z); R.n.set(-g.x, -g.y, -g.z); if (R.n.y > .2) { R.n.lerp(R.u, 1 - R.k).normalize(); const a = Math.acos(Math.min(1, R.n.y)), mx = R.max * Math.PI / 180; R.tq.setFromUnitVectors(R.u, R.n); if (a > mx) R.tq.slerp(_rtI, 1 - mx / a); } }
  const T = typeof LIPE !== 'undefined' ? LIPE.t : .2; R.q.slerp(R.tq, 1 - Math.exp(-dt * 3 / Math.max(.03, T)));
  if (1 - Math.abs(R.q.w) < 1e-6) { R.q.identity(); return; }
  R.q0.copy(root.quaternion); root.quaternion.premultiply(R.q); root.updateMatrixWorld(true); R.applied = true; R.dbg = { deg: +(2 * Math.acos(Math.min(1, Math.abs(R.q.w))) * 57.3).toFixed(1) }; }
const _rtI = new THREE.Quaternion();
function stepGlide(P, dt, wasG, onRail) { rampTiltUndo(); if (!STPG.on || selecting) { P.stepDy = 0; P.stepY = null; return; }
  if (!P.grounded && wasG && !onRail && !P.sk && P.vel.y <= 0 && !P.kd && !P.slam && !P.wr && typeof floorBelow === 'function') { const g = floorBelow(P.pos.x, P.pos.z, P.pos.y + .05), d = P.pos.y - g;
    if (d > .005 && d < STPG.down) { P.pos.y = g; P.vel.y = 0; P.grounded = true; STPG.snaps++; } }
  const gnd = P.grounded || !!(P.sk && P.sk.gnd); if (P.stepY == null || Math.abs(P.stepY - P.pos.y) > 1.5 || P.kd) { P.stepY = P.pos.y; P.stepV = 0; }
  P.stepY = stpDamp(P.stepY, P.pos.y, P, 'stepV', gnd ? STPG.st : STPG.stAir, dt); P.stepY = Math.max(P.pos.y - STPG.max, Math.min(P.pos.y + STPG.max, P.stepY)); P.stepDy = P.stepY - P.pos.y; }
function stepCourse() { const P = player; if (STPG.course) return STPG.course; const f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(f.z, 0, -f.x), o = P.pos.clone(), g = floorBelow(o.x, o.z, o.y + .5);
  const at = (u, v) => o.clone().addScaledVector(f, u).addScaledVector(r, v), box = (u, v, y0, y1, du, dv) => { const c = at(u, v), ax = Math.abs(f.x) > Math.abs(f.z); addStatic(c.x, g + (y0 + y1) / 2, c.z, ax ? du : dv, y1 - y0, ax ? dv : du, 0x9a8ab0); };
  /* (axis-aligned: her yaw is snapped to the nearest axis first) */
  for (let i = 0; i < 10; i++) box(8.1 + .21 * i, 0, 0, .2 * (i + 1), (10 - i) * .42, 3);   /* the STAIR: 10 treads of 20 cm x 42 cm */
  box(6 + 4.2 + 2, 0, 0, 2, 4, 3);   /* the landing at 2 m */
  box(9, 5, 0, .18, 6, 3);   /* the CURB: 18 cm, 5 m to her right */
  for (let i = 0; i < 16; i++) box(10 + .25 * i, -5, 0, .1 * (i + 1), (16 - i) * .5, 3);   /* a fine-stepped RAMP (10 cm risers): 1.6 m over 8 m */
  STPG.course = { o, f, r, g }; return STPG.course; }
setTimeout(() => { if (window.JAX) window.JAX.rtilt = RTILT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'RAMP TILT ON FOOT: ' + (RTILT.on ? 'ON (her body leans onto ramps / vert, eased over the lip)' : 'OFF (upright)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RTILT.on = !RTILT.on; try { localStorage.setItem('jax.rtilt', RTILT.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'STEP GLIDE: ' + (STPG.on ? 'ON (stairs / curbs / ramps: her body + the camera glide, she stays on the steps going down)' : 'OFF (the old step snap)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); STPG.on = !STPG.on; try { localStorage.setItem('jax.stepglide', STPG.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('STEP GLIDE TIME', () => STPG.st, v => { STPG.st = Math.round(v * 100) / 100; }, .02, .04, .3, v => (+v).toFixed(2) + ' s');
  const c = document.createElement('button'); c.textContent = 'STEP TEST COURSE (stairs, curb, stepped ramp in front of her)'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const P = player; P.yaw = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2); stepCourse(); }); perfRow('PLAYER & MOVES', c); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.stepCourse = () => { const P = player; P.yaw = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2); return stepCourse(); }; window.JAX.STPG = STPG; } }, 0);
