// ---------------------------------------------------------------- THE THROW, full body (his: "the GRENADE THROW looks terrible -- tap to quick throw and she
// doesn't even fully raise her hand, it's all arm ... press and hold, she brings her arm up and then barely ... such a pitiful little throw, doesn't look like
// she's hooking it at all"). The only throw clip on the rigs is Mixamo "Throw" (a small toss: the hand never gets ~.2 m behind her), played on the upper body
// and held partway. THROW ANIM NEW (default; perf PLAYER & MOVES, jax.throwAnim) lays a procedural overhand throw over whatever her body plays, after the clips:
//   * the TORSO twists (Spine / Spine1 / Spine2 share TH2.tw) and leans (TH2.lean), the HIPS twist with it;
//   * both ARMS are two-bone IK (07b wrLimb) onto keyed targets placed off her shoulders in her frame (f forward along the throw, r right, u up), elbows
//     pulled toward keyed poles so they stay off the body.
// Keys (pose phase s): 0 REST (nothing applied) -> 1 COCKED (weight back, torso turned 35 deg away, the right arm cocked far back + high, elbow above the
// shoulder, the off arm pointing at the target) -> 1.35 RELEASE (whipped through, the hand high in front of her head) -> 1.6 FOLLOW-THROUGH (the arm across
// her body, leaning in) -> 2 REST. QUICK TAP: the whole lob in TH2.quick s (wind-up, release at TH2.qRel). HOLD: the wind-up eases to COCKED and holds while
// she aims; releasing plays the whip + follow-through, the grenade leaving at TH2.hRel. The grenade leaves the ACTUAL hand (weapon bone) at the release
// frame (05 updateThrow), on the same aimed arc. OLD = the clip, as before.
const TH2 = { on: true, quick: .45, qWind: .14, qRel: .21, qFol: .3, hRel: .07, hFol: .15, hEnd: .32, holdIn: .4, last: 9, fromCock: false,
  keys: [ /* s, right hand (f, r, u off the right shoulder), right elbow pole, left hand (off the left shoulder), left pole, torso twist, lean (+ back), hips twist (rad) */
    [0, null],
    [1, [-.5, .22, .38], [-.15, .7, .65], [.55, .06, .14], [.1, -.5, -.8], -.6, .14, -.26],
    [1.35, [.32, -.04, .5], [.15, .6, .5], [.14, .06, -.26], [-.2, -.6, -.6], .34, -.14, .17],
    [1.6, [.45, -.42, -.45], [.3, .45, -.6], [-.14, -.08, -.4], [-.1, -.45, -.65], .6, -.24, .26],
    [2, null]] };
try { if (localStorage.getItem('jax.throwAnim') === 'OLD') TH2.on = false; } catch (e) {}
const THROW0 = { relT: THROW.relT, end: THROW.end };
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'THROW ANIM: ' + (TH2.on ? 'NEW' : 'OLD'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TH2.on = !TH2.on; try { localStorage.setItem('jax.throwAnim', TH2.on ? 'NEW' : 'OLD'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
const _thF = new THREE.Vector3(), _thR = new THREE.Vector3(), _thU = new THREE.Vector3(), _thS = new THREE.Vector3(), _thT = new THREE.Vector3(), _thP = new THREE.Vector3(),
  _thQ = new THREE.Quaternion(), _thW = new THREE.Quaternion(), _thPQ = new THREE.Quaternion();
function thRotW(b, axis, a) { if (!b || !a) return; _thQ.setFromAxisAngle(axis, a); b.getWorldQuaternion(_thW); b.parent.getWorldQuaternion(_thPQ).invert(); b.quaternion.copy(_thPQ.multiply(_thQ.multiply(_thW))); b.updateMatrixWorld(true); }
const thEase = x => x * x * (3 - 2 * x);
// the pose phase s from the throw state (P.cockT: the held wind-up, 08; P.throwT: time since the throw went, 05)
function thPhase() { const P = player;
  if (P.throwT < THROW.end) { const t = P.throwT;
    if (TH2.fromCock) return t < TH2.hRel ? 1 + .35 * (t / TH2.hRel) : t < TH2.hFol ? 1.35 + .25 * (t - TH2.hRel) / (TH2.hFol - TH2.hRel) : Math.min(2, 1.6 + .4 * (t - TH2.hFol) / (TH2.hEnd - TH2.hFol));
    return t < TH2.qWind ? 1 - (1 - t / TH2.qWind) * (1 - t / TH2.qWind) : t < TH2.qRel ? 1 + .35 * (t - TH2.qWind) / (TH2.qRel - TH2.qWind) : t < TH2.qFol ? 1.35 + .25 * (t - TH2.qRel) / (TH2.qFol - TH2.qRel) : Math.min(2, 1.6 + .4 * (t - TH2.qFol) / (TH2.quick - TH2.qFol)); }
  if ((P.cockT || 0) > 0) return thEase(clamp(P.cockT / (TH2.holdIn * THROW.windup), 0, 1));
  return 0; }
// every frame after the clips (10, with the other post-pose passes): keep THROW's release / end times in step with the mode, then lay the pose on
function throwPose(dt) { const P = player;
  if (P.throwT < TH2.last) TH2.fromCock = (P.cockT || 0) > .45; /* a new throw: from a held wind-up, or a quick tap */ TH2.last = P.throwT;
  if (TH2.on) { if (TH2.fromCock) { THROW.relT = TH2.hRel; THROW.end = TH2.hEnd; } else { THROW.relT = TH2.qRel; THROW.end = TH2.quick; } } else { THROW.relT = THROW0.relT; THROW.end = THROW0.end; }
  if (!TH2.on || !model || P.kd || selecting || P.rollT > 0 || P.aflip) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  const s = thPhase(); if (s <= 0 || s >= 2) return;
  const K = TH2.keys; let i = 1; while (i < K.length - 1 && K[i][0] < s) i++; const a = K[i - 1], b = K[i], u = thEase(clamp((s - a[0]) / (b[0] - a[0]), 0, 1));
  const k = !a[1] ? u : !b[1] ? 1 - u : 1; /* weight: in from REST, out to REST */ const A = a[1] ? a : b, Bk = b[1] ? b : a; const uu = !a[1] || !b[1] ? 1 : u;
  const L = (j, n) => A[j][n] + (Bk[j][n] - A[j][n]) * uu, S = j => A[j] + (Bk[j] - A[j]) * uu;
  const yaw = P.throwYaw != null && P.throwT < THROW.end + .2 ? P.throwYaw : P.yaw;
  gravDir(_thF.set(Math.sin(yaw), 0, Math.cos(yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU); /* right = f x up (camR / handPos convention) */ TH2.F = _thF; TH2.R = _thR;
  model.updateMatrixWorld(true);
  thRotW(B.Hips, _thU, S(7) * k);
  const sp = [rc.spine, rc.spine1, spine2]; for (const bn of sp) { thRotW(bn, _thU, S(5) * k / 3); thRotW(bn, _thR, S(6) * k / 3); }
  const put = (out, sh, j) => out.copy(sh).addScaledVector(_thF, L(j, 0)).addScaledVector(_thR, L(j, 1)).addScaledVector(_thU, L(j, 2));
  const pole = j => _thP.set(0, 0, 0).addScaledVector(_thF, L(j, 0)).addScaledVector(_thR, L(j, 1)).addScaledVector(_thU, L(j, 2)).normalize();
  B.RightArm.getWorldPosition(_thS); wrLimb(B.RightArm, B.RightForeArm, B.RightHand, put(_thT, _thS, 1), pole(2), k);
  B.LeftArm.getWorldPosition(_thS); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, put(_thT, _thS, 3), pole(4), k);
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { TH2, throwTest: { far() { const P = player; TPS.tgt = (TPS.tgt || new THREE.Vector3()).set(P.pos.x + Math.sin(P.yaw) * 20, P.pos.y, P.pos.z + Math.cos(P.yaw) * 20); }, quick() { nadeCd = 0; this.far(); quickNade(); }, hold(on) { if (on) QN.held = true; else { QN.held = false; nadeCd = 0; this.far(); quickNade(); } } } }); }, 0); /* debug handles */
// ---------------------------------------------------------------- AIR DROP POSE (his: "holding a bomb in the air to drop it, she needs to EASE into a holding-bomb
// pose, maybe bending over a little like she's going to drop it. Right now if you're doing a flip she just keeps flipping; if you're just in the air and hold the
// bomb button she just floats"). While the air drop aim is held (09 AIRNADE.on): any flip settles upright fast (the aim-hold settle, F.fast, ~.12 s), then
// over ~.25 s (AD.rateIn) she eases into DROP-READY over her hover: bent forward from the hips + spine (AD.bend), head down at the landing ring, the throwing
// hand low in front of / under her chest over the drop, the off arm out for balance, knees tucked a little (the jet feet keep firing), a small hover sway.
// RELEASE: a short downward FLICK of the hand (AD.flick s), the grenade leaving the ACTUAL hand at that frame on the aimed arc, then she eases back out
// (AD.rateOut). QUICK TAP in the air (06 gbDrop): the same flick fast -- in, flick at AD.qRel s (the grenade goes then), out. Perf PLAYER & MOVES:
// AIR DROP POSE ON / OFF (jax.airDropPose).
const AD = { on: true, k: 0, ft: -1, quick: false, pend: null, was: false, rateIn: 12, rateOut: 7, qIn: 28, qRel: .08, flick: .14, bend: .52, hip: .18, head: .35, thigh: .5, shin: -.85 };
try { if (localStorage.getItem('jax.airDropPose') === '0') AD.on = false; } catch (e) {}
setTimeout(() => { const b = document.createElement('button'), draw = () => { b.textContent = 'AIR DROP POSE: ' + (AD.on ? 'ON' : 'OFF'); }; draw();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AD.on = !AD.on; try { localStorage.setItem('jax.airDropPose', AD.on ? '1' : '0'); } catch (er) {} draw(); sfxSet('ui', .4, 1.1, 1.2); });
  perfRow('PLAYER & MOVES', b); }, 0);
const _adV = new THREE.Vector3();
function adHand(out) { const hb = handBone(); if (!AD.on || !hb || !model) return null; model.updateMatrixWorld(true); return hb.getWorldPosition(out); }
function adSettleFlip() { const F = player.aflip; if (F && !F.finish && !F.fast) { F.fast = 1; F.settle = 1; F.tgt = Math.round(F.th / 6.283) * 6.283; } }
// a drop was let go: held (aimed -- the caller throws now, from the hand) or quick (fire(start) runs at the flick frame)
function adRelease(quick, fire) { if (!AD.on || !model || player.grounded) return fire(null);
  AD.ft = 0; AD.quick = quick; if (quick) { adSettleFlip(); AD.pend = fire; } else fire(adHand(_adV)); }
function airDropPose(dt) { const P = player, aim = typeof AIRNADE !== 'undefined' && AIRNADE.on;
  if (aim && !AD.was) adSettleFlip(); AD.was = aim;
  if (AD.ft >= 0) { AD.ft += dt; if (AD.pend && AD.ft >= AD.qRel) { const f = AD.pend; AD.pend = null; f(adHand(_adV)); } if (AD.ft > (AD.quick ? .3 : AD.flick + .1)) AD.ft = -1; }
  const want = AD.on && !P.grounded && !P.kd && !selecting && (aim || (AD.ft >= 0 && (!AD.quick || AD.ft < .16)));
  AD.k = damp(AD.k, want ? 1 : 0, want ? (AD.quick ? AD.qIn : AD.rateIn) : AD.rateOut, dt); if (P.grounded) AD.k = 0;
  if (AD.k < .005 || !model || P.aflip || P.mel) return; const B = wrBones(), rc = RECS[charId]; if (!B || !rc) return;
  const k = thEase(clamp(AD.k, 0, 1)), sw = Math.sin(clock * 8.2) * .03 * (aim ? 1 : 0); /* the hover sway */
  gravDir(_thF.set(Math.sin(P.yaw), 0, Math.cos(P.yaw))); gravDir(_thU.set(0, 1, 0)); _thR.crossVectors(_thF, _thU);
  model.updateMatrixWorld(true);
  /* the flick: 0 -> .35 of AD.flick a little lift, then the hand snaps down + forward */ const fl = AD.ft < 0 ? 0 : AD.ft < AD.flick * .35 ? -.4 * AD.ft / (AD.flick * .35) : AD.ft < AD.flick ? -.4 + 1.4 * (AD.ft - AD.flick * .35) / (AD.flick * .65) : 1;
  for (const [n, s] of [['LeftUpLeg', 1], ['RightUpLeg', 1]]) thRotW(B[n], _thR, AD.thigh * k * (n[0] === 'L' ? 1 : .8)); /* knees up a little */
  for (const n of ['LeftLeg', 'RightLeg']) thRotW(B[n], _thR, AD.shin * k);
  thRotW(B.Hips, _thR, -AD.hip * k);
  for (const bn of [rc.spine, rc.spine1, spine2]) thRotW(bn, _thR, -(AD.bend + sw) * k / 3); /* bent over */
  if (rc.head) thRotW(rc.head, _thR, -AD.head * k);
  const put = (sh, f, r, u) => _thT.copy(sh).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u);
  const pole = (f, r, u) => _thP.set(0, 0, 0).addScaledVector(_thF, f).addScaledVector(_thR, r).addScaledVector(_thU, u).normalize();
  B.RightArm.getWorldPosition(_thS); wrLimb(B.RightArm, B.RightForeArm, B.RightHand, put(_thS, .3 + .18 * Math.max(0, fl), -.06, -.5 - .2 * fl + sw), pole(-.35, .65, .2), k);
  B.LeftArm.getWorldPosition(_thS); wrLimb(B.LeftArm, B.LeftForeArm, B.LeftHand, put(_thS, .08, -.55, -.18 - sw), pole(-.4, -.2, -.85), k);
}
setTimeout(() => { if (window.JAX) Object.assign(window.JAX, { AD, adTest: { down() { airNadeDown('key'); AIRNADE.t0 -= 1000; }, up() { airNadeUp(); }, tap() { nadeCd = 0; gbDrop(); } } }); }, 0); /* debug handles */
