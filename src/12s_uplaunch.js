// ---------------------------------------------------------------- THE STEERABLE CHARGED UP-LAUNCH (Colin: "like a Smash Bros up-special you can steer")
// The charge is the game's own (05g RKT: the right stick held DOWN / V / R3 held, then let go); this takes the flight AFTER the launch (05g rktLaunch: its blast,
// FX, uppercut capsule, full-charge click all untouched):
//   MODE A (default): let go with the left stick NEUTRAL = straight up (off the surface's normal). In the flight the LEFT stick CURVES the path live -- the stick
//     along her heading PITCHES it (forward = over the top and down, back = back over), across it TURNS it (yaw), at up to ULS.turn rad/s; she flies HEAD FIRST,
//     her body turned along the path. ULS.time s at full charge (x .55 + .45 charge), then the flight lets go at its speed (gravity takes it from there).
//     Curved down into the ground (or let go diving and hits it) = a SLAM: the game's own height slam (09 slamImpact: the plasma ground ripple, the crater,
//     rock chunks, enemies hurt + popped), scaled by the dive's speed. A wall / ceiling ends it.
//   MODE B (A+B): let go WHILE holding a direction = she launches THAT way (ULS.bAng deg up off the ground), steered the same after. In A alone a held release
//     is the old directional arc (05g DL), unsteered.
//   OFF: today's straight launch.
// ONE WRITER: in flight this writes her position + velocity (10 lchPost's spot: after the moves, before the step glide / the anim) and her body's turn (at
// render, about her hips); her own move / jump / roll / slide are eaten, shooting + the melee flick pass through as in the launcher (12s_w1launch).
// Perf PLAYER & MOVES: UP LAUNCH STEER A / A+B / OFF, UP LAUNCH TURN RATE, UP LAUNCH TIME (jax.uls.*).
const ULS = { mode: 'A', modes: ['A', 'A+B', 'OFF'], turn: 3, time: 1.3, bAng: 18, vMin: 14, F: null, k: 0, n: 0, slams: 0, last: null, err: null, dbgW: null, pend: null };
try { const g = k => localStorage.getItem('jax.uls.' + k); const m = g('mode'); if (ULS.modes.includes(m)) ULS.mode = m; const t = +g('turn'); if (t > 0) ULS.turn = t; const T = +g('time'); if (T > 0) ULS.time = T; } catch (e) {}
const _ulY = new THREE.Vector3(0, 1, 0), _ulA = new THREE.Vector3(), _ulB = new THREE.Vector3(), _ulC = new THREE.Vector3(), _ulW = new THREE.Vector3(), _ulQ = new THREE.Quaternion(), _ulQ2 = new THREE.Quaternion(), _ulQI = new THREE.Quaternion();
// the launch: the game's own, then (if steering is on) the flight takes her
rktLaunch = (f => function (P, k, dir) { try { if (typeof lchHook === 'function') lchHook(); } catch (e) {} const m = ULS.mode, held = !!(dir && Math.hypot(dir.x, dir.z) > (typeof DL !== 'undefined' ? DL.dead : .3));
  if (m === 'OFF' || P.sk || (held && m === 'A')) { ULS.F = null; return f.apply(this, arguments); }   /* (skates: the skate controller owns her) */
  const r = f.call(this, P, k, null); try { ulsStart(P, k, held ? dir : null); } catch (e) { ULS.err = String(e && e.stack || e).slice(0, 300); ULS.F = null; } return r; })(rktLaunch);
function ulsStart(P, k, dir) { const N = RKT.lastN ? _ulA.fromArray(RKT.lastN) : _ulA.set(0, 1, 0), d = new THREE.Vector3();
  if (dir) { const h = Math.hypot(dir.x, dir.z), A = ULS.bAng * Math.PI / 180; d.set(dir.x / h * Math.cos(A), Math.sin(A), dir.z / h * Math.cos(A)); } else d.copy(N);
  d.normalize(); const sp = Math.max(ULS.vMin, RKT.last ? RKT.last.v : 20);
  ULS.F = { t: 0, T: ULS.time * (.55 + .45 * k), k, sp, d, p: P.pos.clone(), p0: P.pos.clone(), mode: dir ? 'B' : 'A', turned: 0, topY: P.pos.y, hd: new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), loc: GF.local, own: GF.orb ? GF.orb.own : null };
  ULS.n++; ULS.pend = null; P.dlaunch = false; P.vel.copy(d).multiplyScalar(sp); if (dir) P.yaw = Math.atan2(dir.x, dir.z); if (typeof lchHook === 'function') lchHook(); }
// the left stick, camera-relative (world, horizontal); the debug override JAX.uls.U.dbgW = [x, z]
function ulsWish(out) { if (ULS.dbgW) return out.set(ULS.dbgW[0], 0, ULS.dbgW[1]); return typeof rktWish === 'function' ? rktWish(out) : out.set(0, 0, 0); }
// ---- before her moves (10 lchPre's spot): read the stick, eat her own moves
function ulsPre(P, dt) { const F = ULS.F; if (!F) return; ulsWish(F.w || (F.w = new THREE.Vector3()));
  input.move.set(0, 0); input.jump = input.roll = input.slide = input.slam = false; input.rollQ = 0; P.jumpBuf = 0; P.slam = null; P.slamAfter = 0; P.rollT = 0; P.slideT = 0; P.wr = null; P.wrKick = null; P.wrPrime = null; P.wrLip = null; P.aflip = null; P.flipT = 9; }
// ---- after her moves (10 lchPost's spot): steer, move, hit
function ulsPost(P, dt) { const F = ULS.F;
  if (!F) { const S = ULS.pend; if (S) { S.t += dt; if (P.grounded) { ULS.pend = null; ulsSlam(P, S.v); } else if (S.t > 2.5 || P.vel.y > 2) ULS.pend = null; } return; }   /* let go DIVING: the slam waits for the ground */
  if (P.kd || selecting) { ULS.F = null; return; }
  if (ULS.posed) { model.quaternion.identity(); model.position.set(0, 0, 0); }   /* (her update-time IK -- the uppercut arm -- reads her upright; the render turns her) */
  if (F.loc !== GF.local || F.own !== (GF.orb ? GF.orb.own : null)) { ulsEnd(P, F, 'frame'); P.vel.copy(F.d).multiplyScalar(F.sp); return; }   /* (a gravity body took her: its frame, its physics) */
  F.t += dt; const d = F.d, w = F.w || _ulW.set(0, 0, 0), wm = Math.min(1, w.length()), rate = ULS.turn * dt;
  // STEER: across her heading = a turn (about up); along it = a pitch (about her right: forward over the top, back back over)
  if (wm > .2) { const hl = Math.hypot(d.x, d.z); let hd = _ulB;
    if (hl > .25) hd.set(d.x / hl, 0, d.z / hl); else hd.set(w.x, 0, w.z).normalize();   /* near vertical: the stick IS the heading it tips toward */
    F.hd.copy(hd); const rx = -hd.z, rz = hd.x, ws = (w.x * rx + w.z * rz), wf = (w.x * hd.x + w.z * hd.z), yaw = hl > .25 ? -ws * rate : 0, pit = (hl > .25 ? wf : wm) * rate * (d.y < -.97 ? -1 : 1);
    if (yaw) d.applyAxisAngle(_ulY, yaw); if (pit) { _ulA.set(hd.z, 0, -hd.x); d.applyAxisAngle(_ulA, pit); } d.normalize(); F.turned += Math.abs(yaw) + Math.abs(pit); }
  else { const hl = Math.hypot(d.x, d.z); if (hl > .25) F.hd.set(d.x / hl, 0, d.z / hl); }
  // MOVE: the path at its speed; the next step checked first (feet + chest)
  const step = _ulC.copy(d).multiplyScalar(F.sp * dt), nx = _ulA.copy(F.p).add(step);
  let hit = false; if (F.t > .08 && typeof solidAt === 'function') { const gs = typeof golems !== 'undefined' ? golems.splice(0) : null;   /* (enemies never stop it: she flies through them) */
    try { hit = solidAt(_ulB.copy(nx).addScaledVector(d, .35)) || solidAt(_ulB.copy(nx).addScaledVector(d, .35).add(_ulW.set(0, .9, 0))); } catch (e) {} finally { if (gs) golems.push(...gs); } }
  if (hit) { const v = F.sp * Math.max(0, -d.y); ulsEnd(P, F, d.y < -.25 ? 'slam' : 'blocked'); if (d.y < -.25) { ULS.pend = { t: 0, v }; P.vel.copy(d).multiplyScalar(F.sp); } else P.vel.copy(d).multiplyScalar(F.sp * .25); return; }
  F.p.copy(nx); F.topY = Math.max(F.topY, F.p.y);
  P.pos.copy(F.p); P.vel.copy(d).multiplyScalar(F.sp); P.grounded = false; P.air = Math.max(P.air || 0, .3); P.jumpT = 9; P.dropPeak = 0; P.stepY = P.pos.y; P.stepV = 0; P.stepDy = 0;   /* (one writer: her height too, no step glide -- 2395) */
  if (!(LCH.F && LCH.F.aimK > .3) && !P.mel && !(input.aiming || input.firing || input.tpsAim)) { const hd = F.hd; P.yaw = Math.atan2(hd.x, hd.z); }
  if (F.t >= F.T) { ulsEnd(P, F, 'time'); P.vel.copy(d).multiplyScalar(F.sp); if (d.y < -.3) ULS.pend = { t: 0, v: F.sp * -d.y }; } }
function ulsEnd(P, F, why) { ULS.F = null; ULS.out = F; ULS.last = { mode: F.mode, why, t: +F.t.toFixed(2), T: +F.T.toFixed(2), k: +F.k.toFixed(2), sp: +F.sp.toFixed(1), turned: +(F.turned * 57.3).toFixed(0), dirEnd: F.d.toArray().map(x => +x.toFixed(2)), rise: +(F.topY - F.p0.y).toFixed(1), at: F.p.toArray().map(x => +x.toFixed(1)), dist: +Math.hypot(F.p.x - F.p0.x, F.p.z - F.p0.z).toFixed(1) }; }
// THE SLAM: the game's own height slam at her feet, its height from the dive's speed (v^2 / 2g: a 24 m/s dive = a ~16 m slam = the full one)
function ulsSlam(P, v) { const h = Math.max(4, v * v / (2 * (typeof GRAV !== 'undefined' ? GRAV : 30))); ULS.slams++; if (ULS.last) ULS.last.slam = +h.toFixed(1);
  try { const g0 = typeof golems !== 'undefined' ? golems.filter(G => G.alive).length : 0; slamImpact(P.pos.clone(), h); if (ULS.last) ULS.last.kills = g0 - (typeof golems !== 'undefined' ? golems.filter(G => G.alive).length : 0); } catch (e) { ULS.err = String(e && e.stack || e).slice(0, 300); }
  try { heroLand(P, 1); } catch (e) {} }
// ---- HER BODY at render (12s_w1launch's render hook): head first along the path, turned about her hips; eased in / out
/* (Colin: 'hold a direction WHILE charging, then release: she launches that way but in the old pose ... make it look like the release-then-steer one') CHARGE LAUNCH POSE:
   the held-release launch (05g DL, P.dlaunch: its own arc) wears THIS pose too -- head first along her VELOCITY from the first frame (eased out of the crouch at the
   same 14/s), easing back upright once the arc turns down (CLP.down m/s); while she still CHARGES with a direction held she leans CLP.lean toward it, so the read is
   there before she goes and the launch blends on from it. FLYING KICK = the body laid back off the travel (CLP.kick), feet leading -- every launch flight.
   Perf PLAYER & MOVES: CHARGE LAUNCH POSE */
var CLP = { mode: (() => { try { return localStorage.getItem('jax.clpose') === 'KICK' ? 'KICK' : 'HEAD'; } catch (e) { return 'HEAD'; } })(), lean: .32, down: -3, kick: .85, on: true };
const _clpD = new THREE.Vector3();
function clpDir(P) { if (!CLP.on) return null; if (P.dlaunch && P.vel.y > CLP.down && P.vel.lengthSq() > 1) return _clpD.copy(P.vel).normalize();
  if (typeof RKT !== 'undefined' && RKT.c > 0 && RKT.aimS && RKT.aimS.lengthSq() > .04) return _clpD.copy(RKT.aimS).setY(0).multiplyScalar(CLP.lean).add(_ulY).normalize(); return null; }
function clpKick(d) { if (CLP.mode !== 'KICK') return d; return _clpD.copy(d).multiplyScalar(-CLP.kick).add(_ulY).normalize(); }
function ulsPose(dt) { const F = ULS.F || null, cd = F ? null : clpDir(player), want = F || cd ? 1 : 0; if (ULS.kf !== LCH.frame) { ULS.kf = LCH.frame; ULS.k += (want - ULS.k) * (1 - Math.exp(-(want ? 14 : 8) * dt)); }   /* (once a frame: the render hook runs once per pass) */ if (!model) return; if (ULS.k < .002) { if (ULS.posed) { model.quaternion.identity(); model.position.set(0, 0, 0); ULS.posed = false; } return; }
  const P = player, d0 = F ? F.d : cd ? cd : (ULS.out ? ULS.out.d : _ulY), d = d0 === _ulY ? d0 : clpKick(d0), rc = typeof RECS !== 'undefined' ? RECS[charId] : null; if (rc && !rc.hipsB) rc.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rc.hipsB = o; });
  model.quaternion.identity(); model.position.set(0, 0, 0); model.updateMatrixWorld(true);
  const pv = _ulB; if (rc && rc.hipsB) { rc.hipsB.getWorldPosition(pv); model.worldToLocal(pv); pv.multiply(model.scale); } else pv.set(0, .95, 0);
  const dl = _ulA.copy(d).applyAxisAngle(_ulY, -P.yaw); _ulQ.setFromUnitVectors(_ulY, dl.normalize()); _ulQ.slerp(_ulQI, 1 - ULS.k); model.quaternion.copy(_ulQ);
  _ulC.copy(pv).applyQuaternion(_ulQ); model.position.copy(pv).sub(_ulC); model.updateMatrixWorld(true); ULS.posed = true; }
setInterval(() => { try { if (CLP.on && typeof lchHook === 'function' && typeof RKT !== 'undefined' && RKT.c > 0) lchHook(); } catch (e) {} }, 250); /* the charge lean needs the render hook */
setTimeout(() => { if (window.JAX) window.JAX.clp = CLP; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CHARGE LAUNCH POSE: ' + (CLP.mode === 'HEAD' ? 'HEAD FIRST (along the travel, Superman)' : 'FLYING KICK (laid back, feet first)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CLP.mode = CLP.mode === 'HEAD' ? 'KICK' : 'HEAD'; try { localStorage.setItem('jax.clpose', CLP.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'UP LAUNCH STEER: ' + ULS.mode + (ULS.mode === 'A' ? ' (let go neutral = up, the left stick curves it; a held release = the old directional arc)' : ULS.mode === 'A+B' ? ' (+ let go holding a direction = launch that way, steered)' : ' (the old straight launch)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ULS.mode = ULS.modes[(ULS.modes.indexOf(ULS.mode) + 1) % ULS.modes.length]; try { localStorage.setItem('jax.uls.mode', ULS.mode); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') { perfStep('UP LAUNCH TURN RATE', () => ULS.turn, v => { ULS.turn = Math.round(v * 10) / 10; try { localStorage.setItem('jax.uls.turn', String(ULS.turn)); } catch (e) {} }, .2, .6, 8, v => (+v).toFixed(1) + ' rad/s');
    perfStep('UP LAUNCH TIME', () => ULS.time, v => { ULS.time = Math.round(v * 20) / 20; try { localStorage.setItem('jax.uls.time', String(ULS.time)); } catch (e) {} }, .05, .4, 3, v => (+v).toFixed(2) + ' s'); } }, 0);
setTimeout(() => { if (window.JAX) window.JAX.uls = { U: ULS, go: (k = 1, dir = null) => { launchCharged(dir ? new THREE.Vector3(dir[0], 0, dir[1]) : null, k); return !!ULS.F; }, last: () => ULS.last, golem: (x, z, y) => { addGolem(x, z); const G = golems[golems.length - 1]; if (y != null) { G.pos.y = y; G.vel.set(0, 0, 0); }   /* (addGolem finds the ground from 40 m down: a deck higher up needs its y) */ (ULS.tg || (ULS.tg = [])).push(G); return golems.length; }, tg: () => (ULS.tg || []).map(G => ({ alive: G.alive, hp: +(+G.hp).toFixed(1), d: +Math.hypot(G.pos.x - player.pos.x, G.pos.z - player.pos.z).toFixed(1), y: +G.pos.y.toFixed(1) })), alive: () => golems.filter(G => G.alive).length, F: () => ULS.F && { t: ULS.F.t, d: ULS.F.d.toArray(), p: ULS.F.p.toArray() } }; }, 0);
