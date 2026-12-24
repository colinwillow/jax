// ================================================================ SIDEWAYS VIEW (Colin, Dec 24): "when you're playing in horizontal you should see just as high as when you're playing vertical ... when I'm
// driving the car I often can't see far enough down the road". Measured, on foot, the same spot: upright the picture ends 21 degrees above the horizon, sideways it ended at 9, her feet at 87 % of the height.
// NEW = part wider lens, part further back, part horizon lower in the picture (the lens alone would bend the sides). Upright is not touched. Perf CAMERA: SIDEWAYS VIEW: NEW / OLD + HOW MUCH.
//   on foot, blades, board: 10_update asks swFov / swBack / swTgt where the follow camera is made, so lock framing, aim, cover and the smart cam work on top as before.
//   rides (every car, bike, hover, and the tracks' own race cameras): swRide, one last step after whichever camera has placed itself; the guns' ray (carAim, bkCamShoot) is asked through the same picture.
// SWV.k is the slider (1 = as tuned).
const SWV = { on: (() => { try { return localStorage.getItem('jax.sideview') !== 'OLD'; } catch (e) { return true; } })(), k: (() => { try { const v = parseFloat(localStorage.getItem('jax.sideviewk')); return v >= 0 && v <= 1.5 ? v : 1; } catch (e) { return 1; } })(),
  fov: 9, back: .55, tgt: .68, rFov: 3, rUp: .4, rBack: 1.7, rHor: .37, rTilt: 0, w: 0, hk: 1, held: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), f: 0 };
const swK = () => SWV.on && innerWidth > innerHeight ? SWV.k : 0;
/* a held camera (the garages, films) was framed for the lens it always got: it keeps it, and the wider one eases back in after it */
function swFov() { const S = SWV; S.held = false; /* the game's camera is made anew from here */ S.hk = typeof DBG !== 'undefined' && DBG.camHook ? 0 : S.hk + (1 - S.hk) * (1 - Math.exp(-5 * (player.dtLast || 1 / 60))); return CAM.landFov + swExtra(); }
const swExtra = () => SWV.fov * swK() * SWV.hk;
/* the taller half of the job on a long phone (2.2 : 1), less on a 16 : 9 screen, where she was not that big to begin with */
function swBack() { const k = swK(); return k ? 1 + SWV.back * k * clamp((innerWidth / innerHeight - 1.2) / .95, .2, 1.1) : 1; }
function swTgt() { return PFRAME.ltgt + (SWV.tgt - PFRAME.ltgt) * swK(); }
const swRiding = () => { if (selecting || (typeof DBG !== 'undefined' && DBG.camHook) || (typeof JETV !== 'undefined' && JETV.ride)) return false; return !!(typeof BIKE !== 'undefined' && BIKE.ride) || !!ctrRide(); };
/* a car wash, a parking deck: their own cameras are fitted to the room */
const swRoom = () => { try { for (const a of OPK.live) if (a.ck > .05) return true; } catch (e) {} return false; };
/* how far each ride's own camera looks down at rest (its place and what it looks at): the horizon of a level road then stands at rHor of the height, whatever the ride; hills and jumps move it as they did */
const swRest = () => { const T = BIKE.ride ? BIKE : ctrRide(); if (!T) return SWV.rTilt; const a = T === BIKE ? Math.atan2(BK.camH - 1.1, BK.camD + 2.5) : T === TRK ? Math.atan2(3.4, 15) : Math.atan2((T.camH || 3.2) - .9, (T.camD || 9) + (T.camLook || 4)); return SWV.rTilt = clamp(a - Math.atan((1 - 2 * SWV.rHor) * Math.tan((CAM.landFov + SWV.fov * swK() + SWV.rFov) * Math.PI / 360)), 0, .2); };
function swRide(c, w) { const S = SWV; if (w < .002) return; const T = BIKE.ride ? BIKE : ctrRide(), big = clamp((T === BIKE ? BK.camD : T === TRK ? 11 : T && T.camD || 9) / 9, .6, 1.3); S.p.copy(c.position); S.q.copy(c.quaternion); S.f = c.fov;
  c.translateY(S.rUp * big * w); c.translateZ(S.rBack * big * w); c.rotateX(swRest() * w); c.fov = Math.min(Math.max(c.fov, 74), c.fov + S.rFov * w); c.updateProjectionMatrix(); c.updateMatrixWorld(); S.held = true; }
function swUndo(c) { const S = SWV; if (!S.held) return; S.held = false; c.position.copy(S.p); c.quaternion.copy(S.q); c.fov = S.f; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
const swEase = w => w * w * (3 - 2 * w), swW = () => swEase(SWV.w) * swK();
/* the last step, before the scope and the held cameras */
scopeCam = (f => function (c) { try { SWV.held = false; if (!PAUSE.on) { const on = swRiding() && !swRoom(); SWV.w = clamp(SWV.w + (on ? 1 : -1) * (player.dtLast || 1 / 60) / .6, 0, 1); if (selecting || DBG.camHook) SWV.w = 0; swRide(c, swW()); } } catch (e) { if (!SWV.err) { SWV.err = String(e); console.warn('sideways view', e); } } return f.apply(this, arguments); })(scopeCam);
{ const thru = f => function () { const w = swW(); if (w < .002 || SWV.held || !swRiding()) return f.apply(this, arguments); swRide(camera, w); try { return f.apply(this, arguments); } finally { swUndo(camera); } }; carAim = thru(carAim); bkCamShoot = thru(bkCamShoot); }
/* getting in / out: the picture it eases from is kept without this step (it eases by itself) */
camEaseStart = (f => function (cam) { if (cam === camera) swUndo(cam); return f.apply(this, arguments); })(camEaseStart);
setTimeout(() => { if (window.JAX) window.JAX.sideview = SWV; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SIDEWAYS VIEW: ' + (SWV.on ? 'NEW (sees as high as upright, the road further)' : 'OLD'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SWV.on = !SWV.on; try { localStorage.setItem('jax.sideview', SWV.on ? 'NEW' : 'OLD'); } catch (er) {} l(); }); perfRow('CAMERA', b);
  if (typeof perfStep === 'function') perfStep('SIDEWAYS VIEW: HOW MUCH', () => SWV.k, x => { SWV.k = x; try { localStorage.setItem('jax.sideviewk', x); } catch (e) {} }, .1, 0, 1.5, x => Math.round(x * 100) + ' %', 'CAMERA'); }, 0);
