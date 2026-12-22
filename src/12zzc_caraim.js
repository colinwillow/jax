// ---------------------------------------------------------------- 12zzc HER ARMS IN THE CARS (Colin, on 2599): "her right arm aims the gun at the crosshair", "it looks like the bullet is coming out of two
// things at once", "right now no arc shows, and on release nothing is thrown".
//   THE GUN (caArm, called by 12zz carShoot): in the open cars (truck, buggy) a shot brings her pistol out; the torso turns toward the crosshair's point, the right arm goes out along it, the hand turns the barrel onto
//     it and the shot leaves THAT muzzle. The left hand is put back on the wheel after the turn. The aim is kept inside what a seated body can do (CAIM limits); CAIM.keep s after the last shot the arm eases back.
//   ONE BULLET: every car shot is fired as a vehicle's own gun (JETV.shooting), so her holstered pistol no longer flashes at her hip; the one flash is the gun's.
//   GRENADES (cth*): the grenade button, held / pulled / let go as on foot, in every car + on the bike: the landing arc from her hand with the ride's speed in it, the arm off the wheel / bar to throw, then back on.
const CAIM = { arm: 1, k: 0, y: 0, p: 0, out: 13, back: 7, keep: .9, holster: 2.2, last: -1e9, wpn0: null, w: null, shotGun: 0, dbg: {} };
try { if (localStorage.getItem('jax.cararm') === 'OFF') CAIM.arm = 0; } catch (e) {}
const CTH = { k: 0, th: null, tgt: new THREE.Vector3(), hand: new THREE.Vector3(), rel: .16, end: .5, n: 0, vel: null, zero: new THREE.Vector3(), loft: 1, err: 0, v: new THREE.Vector3(), a: 0, shown: false };
const _caA = new THREE.Vector3(), _caB = new THREE.Vector3(), _caQ = new THREE.Quaternion(), _caI = new THREE.Quaternion();
const caSm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const caOpen = T => !!CAIM.arm && (T === TRK || !(T.D && T.D.closed));
function caGunIn() { const r = RECS[charId], w = handBone(); return !!(weapon() === 'pistol' && pistol.visible && w && pistol.parent && pistol.parent !== (r && r.holster)); }
function caFrame(T) { const q = T.root.getWorldQuaternion(new THREE.Quaternion()); return { q, U: new THREE.Vector3(0, 1, 0).applyQuaternion(q), F: new THREE.Vector3(0, 0, 1).applyQuaternion(q), L: new THREE.Vector3(1, 0, 0).applyQuaternion(q) }; }
function caLeftBack(T, bn, X) { if (!T.gripL) return; const g = T.root.localToWorld(T.gripL[0].clone()); bkIK(bn.al, bn.fal, bn.hl, g, X.U.clone().negate().addScaledVector(X.L, .5)); }
/* the gun arm over the seated pose. fire: a shot is wanted this frame; pt = the crosshair's world point. -> the muzzle (world) or null */
function caArm(T, dt, fire, pt) { const now = performance.now(); if (fire) CAIM.last = now; const since = (now - CAIM.last) / 1000, want = since < CAIM.keep && !(CTH.th || CTH.held) ? 1 : 0;
  if (fire && weapon() !== 'pistol') { if (CAIM.wpn0 === null) CAIM.wpn0 = wpn; HOL.on = false; const i = WEAPONS.indexOf('pistol'); if (i >= 0 && wpn !== i) { setWeapon(i); player.swapTo = i; } }
  if (CAIM.wpn0 !== null && since > CAIM.holster && !HOL.on) HOL.on = true;
  CAIM.k += (want - CAIM.k) * (1 - Math.exp(-(want ? CAIM.out : CAIM.back) * dt)); if (CAIM.k < .004) { CAIM.k = 0; CAIM.fresh = true; return null; }
  const bn = bkBones(); if (!bn || !model) return null; const X = caFrame(T), sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean), list = [...sp, bn.neck, bn.ar, bn.far, bn.hr].filter(Boolean), q0 = list.map(b => b.quaternion.clone());
  bn.ar.getWorldPosition(_caA); const l = _caB.subVectors(pt, _caA).applyQuaternion(_caI.copy(X.q).invert()); let y = Math.atan2(l.x, l.z), p = Math.atan2(l.y, Math.hypot(l.x, l.z)); if (y > 2.1) y -= 6.2832;   /* far behind her left: she goes round by the right, the gun hand's own side */
  const e = CAIM.fresh ? 1 : 1 - Math.exp(-20 * dt); CAIM.fresh = false; CAIM.y += (y - CAIM.y) * e; CAIM.p += (p - CAIM.p) * e;
  const tw = clamp(CAIM.y * .5, -1, .8), ay = clamp(CAIM.y - tw, -1.75, .75) + tw, ap = clamp(CAIM.p, -.75, 1.15), free = Math.abs(ay - y) < .35 && Math.abs(ap - p) < .35;   /* her limits: the torso +-57 deg, the arm 100 deg out / 43 deg across */
  for (const s of sp) bkRotW(s, _caQ.setFromAxisAngle(X.U, tw / sp.length)); if (bn.neck) bkRotW(bn.neck, _caQ.setFromAxisAngle(X.U, clamp(ay - tw, -.6, .6) * .7));
  const dir = new THREE.Vector3(Math.sin(ay) * Math.cos(ap), Math.sin(ap), Math.cos(ay) * Math.cos(ap)).applyQuaternion(X.q), sh = bn.ar.getWorldPosition(new THREE.Vector3()), len = sh.distanceTo(bn.far.getWorldPosition(_caA)) + _caA.distanceTo(bn.hr.getWorldPosition(_caB));
  bkIK(bn.ar, bn.far, bn.hr, sh.clone().addScaledVector(dir, len * .95).addScaledVector(X.U, len * .04), X.U.clone().negate().addScaledVector(X.L, -.45));
  const gun = caGunIn(); if (gun) for (let i = 0; i < 2; i++) { const f = bkBarrelW(new THREE.Vector3()), w = free ? pt.clone().sub(bkMuzzleW(_caB)).normalize() : dir; bkRotW(bn.hr, _caQ.setFromUnitVectors(f, w)); }
  if (CAIM.k < .995) { list.forEach((b, i) => { const a = b.quaternion.clone(); b.quaternion.copy(q0[i]).slerp(a, CAIM.k); }); root.updateMatrixWorld(true); }
  caLeftBack(T, bn, X); const m = gun ? bkMuzzleW(new THREE.Vector3()) : bn.hr.getWorldPosition(new THREE.Vector3()).addScaledVector(dir, .15);
  CAIM.dbg = { y: +y.toFixed(2), ay: +ay.toFixed(2), tw: +tw.toFixed(2), p: +p.toFixed(2), free, gun, k: +CAIM.k.toFixed(2), off: gun ? +(Math.acos(clamp(bkBarrelW(_caA).dot(_caB.subVectors(pt, m).normalize()), -1, 1)) * 57.3).toFixed(1) : null }; return m; }
/* one shot of a car: one bullet, one flash. open: at her pistol's muzzle */
function caFire(from, d, open) { const J = typeof JETV !== 'undefined' ? JETV : null, s0 = J && J.shooting; if (J) J.shooting = true; try { fireBullet(from, d, GUNS.rifle || GUNS.pistol); } finally { if (J) J.shooting = s0; } if (open && caGunIn()) flashT = FLASH.t; }
/* off the ride: her own gun back */
function caDone() { CAIM.k = 0; CAIM.fresh = true; if (CAIM.wpn0 !== null) { const w = CAIM.wpn0; CAIM.wpn0 = null; try { if (wpn !== w) { setWeapon(w); player.swapTo = w; } } catch (e) {} } }

// ---- GRENADES
function cthRide() { const T = ctrRide(); if (T && !T.board) return T; return typeof BIKE !== 'undefined' && BIKE.ride && !BIKE.board && !(RE_FLIP.t >= 0) ? BIKE : null; }
function cthOn() { return !selecting && GF.kind === 'flat' && !!model && !!cthRide(); }
const cthVelOf = T => T === BIKE ? T.v : T.vel;
function cthFrom(T, out) { if (T.D && T.D.closed) { out.set(.98, .78, .12); return T.root.localToWorld(out); } return handBone().getWorldPosition(out); }   /* the rambler: out of her own side window */
/* where + how it flies: the on-foot lob to the aimed point, plus the ride's own velocity */
function cthLob(from, to, out, loft) { const dx = to.x - from.x, dz = to.z - from.z, T = (.45 + Math.hypot(dx, dz) * .055) * loft; CTH.T = T; return out.set(dx / T, (to.y - from.y + .5 * NADE_G * T * T) / T, dz / T); }   /* the on-foot lob (05 throwVel); its in-the-air angle rule (05s airAng) is for her own jumps, never the seat */
function cthSolve(from, tgt, T) { return cthLob(from, tgt, new THREE.Vector3(), CTH.loft).add(cthVelOf(T)); }
function cthAim(G) { const P = player; if (G && G.stick) { G.sling = true; G.air = false; return CTH.tgt.copy(gbTarget(G, 0)); }
  const T = cthRide(), pt = carAim(T), dx = pt.x - P.pos.x, dz = pt.z - P.pos.z, d = Math.hypot(dx, dz), m = 18; CTH.tgt.copy(pt); if (d > m) { CTH.tgt.x = P.pos.x + dx / d * m; CTH.tgt.z = P.pos.z + dz / d * m; CTH.tgt.y = groundUnder(CTH.tgt.x, CTH.tgt.z, P.pos.y + 6); } return CTH.tgt; }
/* let go (06 gbEnd, the pad's release, a quick tap): the arm goes, the grenade leaves her hand at CTH.rel */
function cthRelease(G) { const T = cthRide(); if (!T || nadeCd > 0 || CTH.th) return true; const t = cthAim(G); CTH.loft = slLoft(); CTH.th = { t: 0, ride: T, off: new THREE.Vector3().subVectors(t, T.pos), out: false }; QN.held = false; nadeCd = .55; try { sfxWhoosh(); haptic(18); } catch (e) {} return true; }
function cthLaunch(H) { const T = H.ride; if (!T.ride) return; const from = cthFrom(T, new THREE.Vector3()), t = _caB.copy(T.pos).add(H.off).clone(), V = cthVelOf(T).clone(); H.out = true; CTH.n++; if (H.off.y > -4) { const g = groundUnder(t.x, t.z, t.y + 1.5); if (g > t.y - 4) t.y = g; }
  CTH.live = V; CTH.liveL = CTH.loft; let done = false; const k = THR.cur;
  try { if (k !== 'nade' && THR.sel !== 'OFF') { const d = Math.hypot(t.x - from.x, t.z - from.z), Tf = (.45 + d * .055) * CTH.loft, cube = k === 'box' || k === 'bike' || k === 'jet'; if (cube) { CTH.live = CTH.zero; t.x += V.x * Tf; t.z += V.z * Tf; t.y = groundUnder(t.x, t.z, t.y + 6); } done = !!thrCubeRelease(from.clone(), t); }   /* a cube unfolds where it lands: its spot is moved on by the ride's travel */
    if (!done) { CTH.live = V; const v = throwVel(from, t, new THREE.Vector3()); throwGrenade(from.clone(), v, CHARGES.shift() || null); cookApply(grenades.at(-1), true); CTH.vel = v.clone(); } } finally { CTH.live = null; } nadeHud(); }
/* the arm: cocked behind her ear while held, whipped through on the release, back to the wheel / bar */
const CTHK = { cock: [-.32, .5, .5], rel: [.82, .12, .5], fol: [.72, -.3, -.3] };   /* forward, right, up from the shoulder, x the arm's length */
function cthPose(T, dt) { const bn = bkBones(); if (!bn) return; const X = caFrame(T), H = CTH.th, d = _caA.subVectors(CTH.tgt, T.pos); if (H) d.copy(H.off); const l = d.clone().applyQuaternion(_caI.copy(X.q).invert()); let y = Math.atan2(l.x, l.z); if (y > 2.4) y -= 6.2832; if (!CTH.k0) CTH.a = clamp(y, -1.9, 1.3); CTH.a += (clamp(y, -1.9, 1.3) - CTH.a) * (1 - Math.exp(-14 * dt));
  const t = H ? H.t : -1, u1 = H ? caSm(t / CTH.rel) : 0, u2 = H ? caSm((t - CTH.rel) / .16) : 0, K = CTHK, at = i => { const a = K.cock[i] + (K.rel[i] - K.cock[i]) * u1; return a + (K.fol[i] - a) * u2; };
  const sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean), list = [...sp, bn.ar, bn.far, bn.hr], q0 = list.map(b => b.quaternion.clone()), tw = clamp(CTH.a * .5 - .55 * (1 - u1) + .35 * u1, -1.05, .9), F = new THREE.Vector3(Math.sin(CTH.a), 0, Math.cos(CTH.a)).applyQuaternion(X.q), R = new THREE.Vector3().crossVectors(F, X.U);
  for (const s of sp) bkRotW(s, _caQ.setFromAxisAngle(X.U, tw / sp.length)); const sh = bn.ar.getWorldPosition(new THREE.Vector3()), len = sh.distanceTo(bn.far.getWorldPosition(_caA)) + _caA.distanceTo(bn.hr.getWorldPosition(_caB));
  bkIK(bn.ar, bn.far, bn.hr, sh.clone().addScaledVector(F, at(0) * len).addScaledVector(R, at(1) * len).addScaledVector(X.U, at(2) * len), R.clone().multiplyScalar(.9).addScaledVector(X.U, -.35).addScaledVector(F, -.25));
  if (CTH.k < .995) { list.forEach((b, i) => { const a = b.quaternion.clone(); b.quaternion.copy(q0[i]).slerp(a, CTH.k); }); root.updateMatrixWorld(true); }
  if (T === BIKE) { const g = T.gripL.getWorldPosition(new THREE.Vector3()); bkIK(bn.al, bn.fal, bn.hl, g, X.L.clone().addScaledVector(X.U, -.5).addScaledVector(X.F, -.4)); } else caLeftBack(T, bn, X); }
/* every frame after the seated pose + the camera (truckPost, below) */
function cthTick(dt) { const T = cthRide(), G = typeof gb !== 'undefined' ? gb : null; CTH.held = !!(T && G && G.stick); const H = CTH.th;
  if (!T || !cthOn()) { CTH.th = null; CTH.held = false; CTH.k = 0; CTH.k0 = false; if (CTH.shown) { CTH.shown = false; thgHide(); handNade.visible = false; } return; }
  QN.held = false; if (H) H.t += dt; const back = H && H.t > CTH.rel + .16, want = CTH.held || (H && !back) ? 1 : 0; CTH.k += (want - CTH.k) * (1 - Math.exp(-(want ? 18 : 11) * dt)); if (H && !back && H.t >= CTH.rel * .5) CTH.k = Math.max(CTH.k, .9); if (CTH.held) { cthAim(G); CTH.loft = slLoft(); }
  const closed = !!(T.D && T.D.closed); if (CTH.k > .01 && !closed) { cthPose(T, dt); CTH.k0 = true; } else CTH.k0 = false;
  if (H && !H.out && H.t >= CTH.rel) cthLaunch(H); if (H && H.t > CTH.end) CTH.th = null;
  const show = CTH.held || (H && !H.out); if (show && !closed) { handBone().getWorldPosition(handNade.position); handNade.visible = true; if (weapon() === 'pistol' && caGunIn()) pistol.visible = false; } else if (CTH.shown) handNade.visible = false;
  if (CTH.held) { const from = cthFrom(T, CTH.hand), v = cthSolve(from, CTH.tgt, T); CTH.vel = v.clone(); thgDraw(from, v, NADE_G, false, CTH.T); } else if (CTH.shown) thgHide();
  CTH.shown = CTH.held || show; }
truckPost = (f => function (cam, P, dt) { const r = f.apply(this, arguments); try { if (!ctrRide() && (CAIM.k > 0 || CAIM.wpn0 !== null)) caDone(); cthTick(Math.min(dt, .05)); } catch (e) { if (CTH.err++ < 3) console.warn('car throw', e); } return r; })(truckPost);
setTimeout(() => { /* after 05s has put its own versions in */
  throwVel = (f => function (from, to, out) { if (!CTH.live) return f.apply(this, arguments); cthLob(from, to, out, CTH.liveL); throwVel.T = CTH.T; return out.add(CTH.live); })(throwVel);
  slLoft = (f => function () { return CTH.live ? CTH.liveL : f.apply(this, arguments); })(slLoft);
  quickNade = (f => function () { return cthOn() ? cthRelease(null) : f.apply(this, arguments); })(quickNade);
  slingRelease = (f => function (G) { return cthOn() ? cthRelease(G) : f.apply(this, arguments); })(slingRelease);
  THS.poseHook = (f => function () { if (cthOn()) return; return f && f.apply(this, arguments); })(THS.poseHook);   /* the on-foot wind-up stays out of the seat */
  if (window.JAX) window.JAX.carAim = { CAIM, CTH, CTHK };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CAR SHOOTING: ' + (CAIM.arm ? 'HER ARM (pistol at the crosshair)' : 'OLD (no arm)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CAIM.arm = CAIM.arm ? 0 : 1; try { localStorage.setItem('jax.cararm', CAIM.arm ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('VEHICLES', b);
}, 0);
