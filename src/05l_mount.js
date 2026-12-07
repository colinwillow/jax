// ---------------------------------------------------------------- RIDE EASE (shared by the vehicles: the bike 05m, the jet 05q). His note: every camera pop on
// mount / dismount must EASE, never snap; and getting on is a short flip-jump into the seat, not a teleport.
//   camEaseStart(cam, who): on mount AND dismount (who = 'bike' / 'jet': only that vehicle's camEaseApply moves it, so two callers never double it), before that frame's vehicle / normal cam runs. Snapshots where the camera was.
//   camEaseApply(cam, dt, who): AFTER the vehicle cam (or the normal cam, after a dismount) has placed the camera this frame. Blends from the snapshot to it
//     (smoothstep over RIDE_EASE.camT), then does nothing. One shared state: a swap from one ride to another just restarts it.
//   flipMountStart(P, seat): seat = her seat's world point now. flipMountTick(P, dt, seat, seatQuat) -> true while she flips (it owns root + model),
//     false once she lands (the caller then seats her as usual). The arc rises flipH over the higher of start / seat; one front flip (2 pi) on model.rotation.x.
// Perf (BIKE section): MOUNT FLIP + CAM EASE on / off, CAM EASE s, FLIP s, FLIP HEIGHT. Remembered: jax.rideease.
const RIDE_EASE = { on: 1, camT: .5, flipT: .55, flipH: 1.6, back: 0, jumpOn: 1, landT: .16 };   /* (1281) jumpOn: landing on / over a seat mounts her (no flip; a landT settle) */   /* back: 0 = a FRONT flip (+ about X tips her head forward on these +Z-forward rigs; 1195 had it backwards) */
try { const s = JSON.parse(localStorage.getItem('jax.rideease') || 'null'); if (s) for (const k in RIDE_EASE) if (typeof s[k] === 'number') RIDE_EASE[k] = s[k]; } catch (e) {}
function rideEaseSave() { try { localStorage.setItem('jax.rideease', JSON.stringify(RIDE_EASE)); } catch (e) {} }
const _reP = new THREE.Vector3(), _reR = new THREE.Vector3();
const RE_CAM = { t: -1, who: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 0 }, RE_FLIP = { t: -1, a: new THREE.Vector3(), q: new THREE.Quaternion(), n: 0 }, _reV = new THREE.Vector3(), _reQ = new THREE.Quaternion();
function camEaseStart(cam, who) { if (!RIDE_EASE.on || !cam) { RE_CAM.t = -1; return; } RE_CAM.who = who || ''; RE_CAM.p.copy(cam.position); RE_CAM.q.copy(cam.quaternion); RE_CAM.fov = cam.fov; RE_CAM.t = 0; }
function camEaseApply(cam, dt, who) { if (RE_CAM.t < 0 || !cam || (who || '') !== RE_CAM.who) return; RE_CAM.t += dt; const u = RIDE_EASE.camT > .01 ? Math.min(1, RE_CAM.t / RIDE_EASE.camT) : 1;
  if (u >= 1) { RE_CAM.t = -1; return; } const s = u * u * (3 - 2 * u);
  cam.position.lerpVectors(RE_CAM.p, _reV.copy(cam.position), s); cam.quaternion.slerpQuaternions(RE_CAM.q, _reQ.copy(cam.quaternion), s); }
function camEaseActive() { return RE_CAM.t >= 0; }
function flipMountStop() { if (RE_FLIP.t >= 0 && model) model.rotation.x = 0; RE_FLIP.t = -1; }
function flipMountStart(P, seat, flip = true) { rideTapReset(); RE_FLIP.flip = !!flip; if (!RIDE_EASE.on && flip) { RE_FLIP.t = -1; return; } RE_FLIP.a.copy(P.pos); RE_FLIP.q.copy(root.quaternion); RE_FLIP.t = 0; RE_FLIP.pv = null; RE_FLIP.n++; if (flip) try { sfxSet('whoosh', .35, 1.1, .9); } catch (e) {} }
function flipMountTick(P, dt, seat, seatQuat) { if (RE_FLIP.t < 0) return false; RE_FLIP.t += dt; const u = Math.min(1, RE_FLIP.t / Math.max(RE_FLIP.flip ? .1 : .02, RE_FLIP.flip ? RIDE_EASE.flipT : RIDE_EASE.landT));
  if (u >= 1) { RE_FLIP.t = -1; if (model) model.rotation.x = 0; return false; }
  if (!RE_FLIP.flip) { const e = u * u * (3 - 2 * u); root.position.lerpVectors(RE_FLIP.a, seat, e); if (seatQuat) root.quaternion.slerpQuaternions(RE_FLIP.q, seatQuat, e);   /* JUMP ON: a short settle, no flip */
    if (model) { model.position.set(0, -.75 * e, 0); model.rotation.set(0, 0, 0); } P.pos.copy(root.position); P.vel.set(0, 0, 0); return true; }
  const e = u * u * (3 - 2 * u), top = Math.max(RE_FLIP.a.y, seat.y) + RIDE_EASE.flipH;   /* a quadratic Bezier: start -> (mid, top) -> seat */
  _reV.lerpVectors(RE_FLIP.a, seat, .5).setY(2 * top - .5 * (RE_FLIP.a.y + seat.y));
  const w = 1 - e; root.position.set(w * w * RE_FLIP.a.x + 2 * w * e * _reV.x + e * e * seat.x, w * w * RE_FLIP.a.y + 2 * w * e * _reV.y + e * e * seat.y, w * w * RE_FLIP.a.z + 2 * w * e * _reV.z + e * e * seat.z);
  if (seatQuat) root.quaternion.slerpQuaternions(RE_FLIP.q, seatQuat, e);
  if (model) { const pv = reHipPivot(); model.rotation.set((RIDE_EASE.back ? -1 : 1) * Math.PI * 2 * (1 - (1 - u) * (1 - u)), 0, 0); model.updateMatrix();   /* one front flip, fast off the ground, settling into the seat */
    _reR.copy(pv).applyEuler(model.rotation); model.position.copy(pv).sub(_reR); model.position.y -= .75 * e; }   /* (Colin, 1295: 'she rotates around her root instead of her hips') pivot = her HIPS: position = pivot - R * pivot (as the on-foot flips, 10) */
  P.pos.copy(root.position); P.vel.set(0, 0, 0); return true; }
// her hips in the model's own (unrotated) frame, scaled into root's; smoothed so the pose's sway does not jitter the arc (the on-foot flip's method, 10_update)
function reHipPivot() { let h = null; try { const bn = typeof bkBones === 'function' ? bkBones() : null; h = bn && bn.hips; } catch (e) {}
  if (h) { model.updateMatrixWorld(true); h.getWorldPosition(_reP); model.worldToLocal(_reP); _reP.multiply(model.scale); } else _reP.set(0, .95, 0);
  if (!RE_FLIP.pv) RE_FLIP.pv = _reP.clone(); else RE_FLIP.pv.lerp(_reP, .35); return RE_FLIP.pv; }
// (Colin, 1299) DISMOUNT = DOUBLE-TAP JUMP, every ride (bike 05m, jet 05q, any future mount): "you double tap jump ... she jumps off the thing". While
// riding, rideJumpTap() reads this frame's jump tap (input.jump: the right-pad tap, LTAP, Space, pad A): the FIRST tap keeps its ride meaning at once (no
// wait: the bike's boost, the jet's own), a SECOND within RIDE_DT.win s = true -> the caller throws her off (a real jump, the ride's momentum, airborne).
// The mount clears it (a tap before getting on never counts). Perf BIKE: DISMOUNT: DOUBLE TAP / BUTTON ONLY, EXIT BUTTON: SHOW / HIDE, DOUBLE TAP WINDOW.
const RIDE_DT = { on: 1, win: .3, btn: 0, last: -1e9, n: 0 };
try { const s = JSON.parse(localStorage.getItem('jax.ridedt') || 'null'); if (s) for (const k of ['on', 'win', 'btn']) if (typeof s[k] === 'number') RIDE_DT[k] = s[k]; } catch (e) {}
function rideDtSave() { try { localStorage.setItem('jax.ridedt', JSON.stringify({ on: RIDE_DT.on, win: RIDE_DT.win, btn: RIDE_DT.btn })); } catch (e) {} }
function rideTapReset() { RIDE_DT.last = -1e9; }
function rideJumpTap() { if (!input.jump || !RIDE_DT.on) return false; const now = performance.now(); if (now - RIDE_DT.last < RIDE_DT.win * 1000) { RIDE_DT.last = -1e9; RIDE_DT.n++; return true; } RIDE_DT.last = now; return false; }
function rideExitBtnOn() { return !RIDE_DT.on || !!RIDE_DT.btn; }   /* BUTTON ONLY always shows it */
// (Colin, 1301: "once I get off the object my orientation is all screwy ... she's running sideways ... her torso bending, spinning, twisting") ONE clean
// on-foot state on EVERY dismount (bike: hold / double tap / knocked off / death; jet: button / double tap / eject / crash): the mount flip stopped; the
// model's local offset + rotation zeroed (the flip's hips pivot, its x spin); her root = only her heading yaw (no vehicle pitch / lean / roll), facing her
// travel when she leaves moving; the strafe / aim / throw facing locks cleared (combat facing, the air-stick strafe, a flip); the bones are left to her clip
// (the vehicle IK / twist only ever writes bones her clips key, so the next mixer update replaces it; NOT Skeleton.pose: it restores bind-time WORLD matrices -- her at the origin -- and she vanished).
function resetOnFoot(P, yaw) { flipMountStop(); RE_FLIP.pv = null;
  if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); model.quaternion.identity(); }
  const hs = Math.hypot(P.vel.x, P.vel.z); P.yaw = hs > 1.5 ? Math.atan2(P.vel.x, P.vel.z) : yaw; root.rotation.set(0, P.yaw, 0); root.updateMatrixWorld(true);   /* (the BUG, 1301) never root.quaternion.setFromEuler here: its change callback re-derives the Euler from the quaternion -- for |yaw| > 90 deg that is (180, 180 - yaw, 180), and the on-foot code then sets only .y: she faced 180 - 2 yaw off (sideways / backwards). rotation.set already updates the quaternion. */
  P.combatT = 0; P.combatYaw = P.yaw; P.aimNow = false; P.throwYaw = null; P.airStickA = null; P.airStickT = 0; P.aflip = null; P.rideOffs = (P.rideOffs || 0) + 1; }
function flipMountActive() { return RE_FLIP.t >= 0; }
// (1281) JUMP ON, shared by the bike + the jet: she is in the air, coming down, her feet within r of the seat across and from just under the saddle to ~1 m above it
function seatLandCheck(P, seatW, r = .8) { if (!RIDE_EASE.jumpOn || P.grounded || P.vel.y > .5) return false;
  return Math.hypot(P.pos.x - seatW.x, P.pos.z - seatW.z) < r && P.pos.y > seatW.y - .5 && P.pos.y < seatW.y + 1.1; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'MOUNT FLIP + CAM EASE (off = the old snap): ' + (RIDE_EASE.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.on = RIDE_EASE.on ? 0 : 1; lb(); rideEaseSave(); }); perfRow('BIKE', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'JUMP-ON MOUNT (land on the seat = riding, no flip; bike + jet): ' + (RIDE_EASE.jumpOn ? 'ON' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.jumpOn = RIDE_EASE.jumpOn ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'MOUNT FLIP: ' + (RIDE_EASE.back ? 'BACK' : 'FRONT'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_EASE.back = RIDE_EASE.back ? 0 : 1; lc(); rideEaseSave(); }); perfRow('BIKE', c); }
  for (const [k, lb] of [['on', v => 'DISMOUNT: ' + (v ? 'DOUBLE TAP JUMP' : 'BUTTON ONLY')], ['btn', v => 'EXIT BUTTON (jet): ' + (v ? 'SHOW' : 'HIDE (shows anyway with BUTTON ONLY)')]]) { const c = document.createElement('button'), l = () => c.textContent = lb(RIDE_DT[k]); l();
    c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RIDE_DT[k] = RIDE_DT[k] ? 0 : 1; l(); rideDtSave(); try { if (typeof JETV !== 'undefined' && JETV.ride && JETV.exitEl) JETV.exitEl.style.display = rideExitBtnOn() ? 'flex' : 'none'; } catch (er) {} }); perfRow('BIKE', c); }
  if (typeof perfStep === 'function') perfStep('DOUBLE TAP WINDOW (s)', () => RIDE_DT.win, v => { RIDE_DT.win = v; rideDtSave(); }, .02, .15, .6, v => (+v).toFixed(2), 'BIKE');
  if (typeof perfStep === 'function') for (const [l, k, st, lo, hi] of [['MOUNT CAM EASE (s)', 'camT', .05, 0, 1.5], ['MOUNT FLIP (s)', 'flipT', .05, .2, 1.5], ['MOUNT FLIP HEIGHT', 'flipH', .1, 0, 4], ['JUMP-ON SETTLE (s)', 'landT', .02, .02, .6]])
    perfStep(l, () => RIDE_EASE[k], v => { RIDE_EASE[k] = v; rideEaseSave(); }, st, lo, hi, v => (+v).toFixed(2), 'BIKE'); }, 0);
