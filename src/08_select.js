// ---------------------------------------------------------------- CHARACTER SELECT (the first screen)
let selecting = true;
const SEL = { yaw: -.5 }; // (build 83: the OTHER way -- the launcher off to her far side, her face toward the camera) // (build 79: 50 deg -- his RPG pose aimed it 24 deg off the camera, "pointed at the camera, can't really see her") // radians: turned toward his left, so his right shoulder (the launcher) comes round to the camera and the tube runs across the frame
const selEl = document.getElementById('select'), selName = document.getElementById('selname');
let selIdx = 0;
try { const saved = localStorage.getItem('jax.char'); const i = CHARS.findIndex(c => c.id === saved); if (i >= 0) selIdx = i; } catch (e) {}
function selShow(i) {
  selIdx = (i + CHARS.length) % CHARS.length; const def = CHARS[selIdx];
  if (RECS[def.id]) useChar(def.id);
  else { selName.textContent = def.name + '…'; loadChar(def).then(() => { if (CHARS[selIdx] === def) useChar(def.id); }); }
}
for (const [id, d] of [['selprev', -1], ['selnext', 1]]) document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); selShow(selIdx + d); });
document.getElementById('selplay').addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation(); audio();
  if (!model) return;
  selecting = false; setWeapon(0); document.body.classList.remove('selecting'); // into the world with the PISTOL drawn player.yaw = 0;
  root.add(model); GFROOT.add(launcher); // off the stage, into the world
  portalArrive(); // (build 206) she steps out of the start portal
  cubeZoneEnter(); voxEnter(); /* (build 248) ?sb=voxel (02b) */ // (build 229) ?zone=cube: onto the cube planet instead, the gravity field turned CUBE (05e)
});
document.body.classList.add('selecting');
loadChar(CHARS[selIdx]).then(() => {
  selShow(selIdx); warmAll(); { const L = document.getElementById('load'); window.LOADDONE = true; setTimeout(() => { L.classList.add('out'); setTimeout(() => L.remove(), 500); }, 350); }
  for (const c of CHARS) if (!RECS[c.id]) loadChar(c); // the rest load behind the screen
}, err => { document.getElementById('lmsg').textContent = 'could not load ' + CHARS[selIdx].name + ': ' + (err.message || err); });

// THE AIR FLIP starts IN THE AIR: Mixamo's "Running Forward Flip" spends .33 s on the ground winding up; measured (tools/flipscan.py)
// the feet leave at .36 s and he is upright again by .90 s. Played from takeoff at 1.4x the whole spin is ~.39 s. Its hips are also
// flattened (stripRoot(clip, true)): the clip lifts them .85 m, which on top of the real jump read as floating.
const FLIP = { from: .36, to: .9, speed: 1.4 }; FLIP.dur = (FLIP.to - FLIP.from) / FLIP.speed;
// IN THE AIR (his, build 29: "he's just doing a pose"): a jump is under a second of air, and .45 s of it was the take-off clip, so
// the 3.6 s Floating loop never got going. Now the take-off clip is a flash and the loop plays fast enough to read as motion.
const AIR = { jumpFor: .12, floatSpeed: 1.0 }; // her Floating clips at their own pace (it was 1.8 -- once they ran at all)
// lean: radians per (m/s^2) of acceleration along his facing, a constant forward lean at full run, bank per (rad/s x speed) of turning
const LEAN = { acc: .006, run: .06, bank: .07, max: .2, rate: 8, dip: .012, dipMax: .16 };
// THE THROW (Mixamo "Throw", measured with tools/throwscan.py): the hand winds back and up to .70 s, is fastest (the release) at
// ~.86 s, and is through by 1.15 s. Cocked = played up to `cock` and held; the throw plays from there at `speed`; the grenade leaves
// the hand at `rel`.
const THROW = { cock: .70, rel: .86, done: 1.15, speed: 1.35, windup: 1.6 };
THROW.end = (THROW.done - THROW.cock) / THROW.speed; THROW.relT = (THROW.rel - THROW.cock) / THROW.speed;
const LOCO = { on0: .015, on1: .06, minMove: .2 }; // moveW ramps fully on between on0..on1 of top speed; the slowest move is minMove x RUN (~1.4 m/s, a walk)
const BLEND = { base: 9, move: 13, land: 11, froll: 16, getup: 13, tuck: 16, seamIdle: .6, seamLoop: .1 };
const COMBAT = { hold: 1.4 };
// (build 59: no idle layer under his poses -- the rifle-pack aiming idle has a quick ~11 cm shift in it, the title-screen "hitch"; standing in
// his pose she BREATHES instead: a slow chest rise, POSE.breath rad at POSE.breathT s, fading out as she speeds up)
const POSTURE = { back: .14, head: .5 }; const _ID = new THREE.Quaternion();
const POSE = { add: .55, breath: .012, breathT: 3.6, addPistol: ['p_run', 'p_runb', 'p_strl', 'p_strr'], addRpg: ['run_f', 'run_fl', 'run_l', 'run_bl', 'run_b', 'run_br', 'run_r', 'run_fr'] }; // seconds he keeps his aim facing after letting go of the aim
// the air DOWN SHOT: stick held down for `wait` ms; its own small kick up, then the blast below does the rest
const SLING = { at: .35, keep: .2, wait: 130, min: 3, max: 18, mode: 'sling' }; // mode (MENU > BOMB AIM, build 109): 'sling' = opposite the pull, 'direct' = where the thumb points
try { const v = localStorage.getItem('jax.sling'); if (v === 'direct') SLING.mode = v; } catch (e) {}
const DOWN = { wait: 110, cd: .5, kick: 1.2, pose: .35, launch: 1.1 }; // toned down (his, build 47: 'way too high')
// KNOCKDOWN: Mixamo "Getting Up From Back" lies still until 2.9 s and stands by 6.0 s; "Getting Up From Stomach" lies until 1.9 s and
// stands by 6.0 s (tools/lyscan.py); the back clip's head points behind him, the stomach clip's ahead (tools/headdir.py) -- which is
// exactly how a head-first flight lands. Played from the lying frame at `speed`.
const KD = { flatT: .3, tiltMax: 1.9, lift: 7, hip: .95, backFrom: 2.9, bellyFrom: 1.9, to: 6.0, speed: 1.7 };
KD.backDur = (KD.to - KD.backFrom) / KD.speed; KD.bellyDur = (KD.to - KD.bellyFrom) / KD.speed;
function kdW() { const d = RECS[charId] && RECS[charId].def.kd; return d || { backFrom: KD.backFrom, backTo: KD.to, bellyFrom: KD.bellyFrom, bellyTo: KD.to, speed: KD.speed }; }
// SPEED TIERS (her Mixamo set: walk -> jog -> run): the forward leg weight is shared out by speed; stride lengths are metres per cycle
const TIER = { walkTo: [.22, .42], runFrom: [.62, .85], len: { walk: 1.45, jog: 2.5, run: 3.4 } };
const SLIDE = { from: .3, speed: 1.15, dur: 1.05, v: 9, minSpeed: .55 }; // Running Slide: the run-in trimmed, the slide + recovery kept
const FROLL = { from: 0, speed: 1.3, dur: 1.04, at: -13, hurry: .7 }; // (his, build 58: it cut in mid-roll -- the clip's roll begins AT touchdown: hips pitched 65 deg by .3 s, 130 by .45 s, where it used to start)            // Falling To Roll: from touchdown; a landing faster than `at` m/s
const IDLE2 = { after: 10 };                                            // standing still this long -> her second idle
let runPhase = 0;
const STRIDE = { len: 3.1 }; // metres per full run cycle (two steps) at his size
function animate(dt, moveLocal, speed01) {
  if (!mixer) return;
  const lo = {}, up = {};
  const P = player;
  let over = null, overT = -1; // -1 = the state runs on its own clock (build 70: it was 0, which FROZE the air float + the knockdown flights on frame 0)
  const kw = kdW();
  if (P.kd) { if (P.kd.ph === 'fly') over = act.float_back ? (P.kd.back ? 'float_back' : 'float_belly') : 'float'; else { over = P.kd.back ? 'up_back' : 'up_belly'; overT = (P.kd.back ? kw.backFrom : kw.bellyFrom) + P.kd.t * kw.speed; } }
  else if (P.slideT > 0) { over = act.slide ? 'slide' : 'roll'; overT = act.slide ? SLIDE.from + (SLIDE.dur - P.slideT) * SLIDE.speed : (SLIDE.dur - P.slideT) * 1.6; }
  else if (P.slam && !P.grounded && act.slam) { over = 'slam'; overT = SLAM.imp * Math.min(1, P.slam.t / P.slam.T); } // wind-up + drive, the blow at touchdown
  else if (P.slamAfter > 0 && act.slam) { over = 'slam'; overT = SLAM.imp + (SLAM.after - P.slamAfter) * SLAM.afterRate; } // the follow-through
  else if (P.slam && !P.grounded && act.chop) { over = 'chop'; overT = SWING.from; } // (no slam clip: the pickaxe raised overhead)
  else if (P.mel && act[P.mel.clip]) { over = P.mel.clip; overT = (P.mel.span0 || 0) * P.mel.len + P.mel.u * P.mel.len * (P.mel.span || 1); }
  else if (P.aflip && act.tuck && !P.aflip.fast) { over = P.aflip.settle && act.flip_open ? 'flip_open' : 'tuck'; overT = 0; }
  else if (P.frollT > 0 && P.grounded && act.fallroll) { over = 'fallroll'; overT = FROLL.from + (FROLL.dur - P.frollT) * FROLL.speed; }
  else if (P.hitT > 0 && act.hithead1 && P.grounded) { over = P.hitN % 2 ? 'hithead2' : 'hithead1'; overT = .1 + (.55 - P.hitT) * 1.3; }
  else if (P.swingT < SWING.dur) { over = P.swingN % 2 ? 'sweep' : 'chop'; overT = SWING.from + P.swingT * SWING.speed; }
  else if (P.rollT > 0) { over = 'roll'; overT = (ROLLT - P.rollT) * 2.4; }
  else if (!P.grounded && P.flipT < FLIP.dur) { over = 'flip'; overT = FLIP.from + P.flipT * FLIP.speed; }
  else if (!P.grounded && P.jumpT < AIR.jumpFor) { over = 'jump'; overT = P.jumpT + .05; }
  else if (!P.grounded && P.air > .12 && !P.wr) over = 'float'; /* (build 256) on a wall she RUNS (07b_wallrun) */
  else if (P.landT < .22 && speed01 < .3) { over = 'land'; overT = P.landT + .25; }
  // the RPG / grenade hold owns the upper body unless a whole-body move (swing, roll, flip) is playing; in the air it only does while
  // he is aiming or has just shot
  const shooting = P.aimNow || input.firing || P.fireCd > -.4;
  const nade = weapon() === 'grenade' || nadeQuick(); /* (RB quick grenade from any weapon: the throw clip too) */
  const swapping = P.swapT < SWAP.half * 2 && !P.kd;
  const pis = n => weapon() === 'pistol' && act.p_idle && PISMAP[n] || n; // the pistol's own upper body where she has it (DUAL: the plain clips -- arms down, code raises them)
  const idle2 = !over && act.idle2 && P.stillT > IDLE2.after && weapon() === 'grenade'; // (his: with a gun out the second idle swung the RPG / pistol about -- it waits for empty hands)
  // the PISTOL is only raised while shooting (his: "if you're not shooting she should just be running with my run animations"), then for
  // COMBAT.hold after the last shot; the RPG rides the shoulder all the time
  const pisDown = isPis() && !(P.aimNow || input.firing || P.downT > 0); // (his, build 58: the moment the thumb leaves the right stick she runs free)
  const holdUp = !P.kd && !swapping && !nade && !idle2 && !pisDown && !(MELCLIPS.includes(over) || over === 'slam' || over === 'tuck' || over === 'flip_open' || over === 'chop' || over === 'sweep' || over === 'roll' || over === 'flip' || over === 'slide' || over === 'fallroll' || over === 'hithead1' || over === 'hithead2') && (P.grounded || shooting || over === 'jump' || over === 'land');
  if (over) lo[over] = 1;
  else {
    // 8-way around the facing: the plain leg runs carry the legs
    // (his, build 59: "the walk is crooked at low speed... the feet aren't really moving and the body just floats") -- the legs used to be
    // weighted by speed (an idle + walk half-blend = a shuffle); now they are FULLY on the moment she moves (moveW) and the stride is
    // paced by distance. Not aiming she faces where she goes, so the legs are pure forward (the turn lag used to blend in a strafe).
    const strafing = P.aimNow || input.firing || P.combatT > 0;
    const ang = strafing ? Math.atan2(moveLocal.x, moveLocal.y) : 0; // 0 = forward, +90 = his left
    const moveW = THREE.MathUtils.smoothstep(speed01, LOCO.on0, LOCO.on1);
    let f = ((ang / (Math.PI / 4)) % 8 + 8) % 8; const a0 = Math.floor(f) % 8, a1 = (a0 + 1) % 8; f -= Math.floor(f);
    for (const [sec, w] of [[RUNS[a0], (1 - f) * moveW], [RUNS[a1], f * moveW]]) for (const [k, m] of Object.entries(LEGMIX[sec])) lo[k] = (lo[k] || 0) + w * m;
    lo[nade || pisDown || (RECS[charId] && RECS[charId].def.ownIdle) ? 'calm' : 'idle'] = 1 - moveW; // GRENADE out (or her own idle): a plain stand, not the rifle stance
    if (act.walk && act.jog && lo.legs_f) { // forward legs: walk -> jog -> run by speed
      const wf = lo.legs_f, a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
      lo.walk = wf * (1 - a); lo.jog = wf * a * (1 - b); lo.legs_f = wf * b; }
    if (idle2) { for (const k in lo) lo[k] = 0; lo.idle2 = 1; }
    if (holdUp) { up[pis(RUNS[a0])] = (1 - f) * moveW; up[pis(RUNS[a1])] = (up[pis(RUNS[a1])] || 0) + f * moveW; up[pis('idle')] = (up[pis('idle')] || 0) + 1 - moveW; }
  }
  if (over && holdUp) { // the legs do the move, the arms keep the launcher
    if (over === 'jump' || over === 'land') up[pis(over)] = 1; else up[pis('idle')] = 1;
  }
  if (!holdUp) Object.assign(up, lo); // whole body together
  // GRENADE: holding the stick up = the arm comes up and back and HOLDS (Throw's wind-up); letting go = the throw plays through
  const throwing = P.throwT < THROW.end, cocked = nade && (nadeShown || throwing) && over !== 'roll' && over !== 'flip';
  P.cockT = cocked ? Math.min(THROW.cock, (P.cockT || 0) + dt * THROW.windup) : 0;
  if (cocked) { for (const k in up) up[k] = 0; up.throw = 1; }
  if (swapping && !P.swapPis && over !== 'roll' && over !== 'flip') { for (const k in up) up[k] = 0; up.swap = 1; }
  // HIS POSE owns the gun hold: standing, the whole stance (legs too); moving, the upper body only, the clip's motion laid on as ADDITIVE
  const rc = RECS[charId], pk = holdUp && rc && rc.poses && (weapon() === 'dual' ? null : isPis() ? rc.poses.pistol && 'pose_pistol' : isTube() ? rc.poses.rpg && 'pose_rpg' : isLong() ? rc.poses.rifle && 'pose_rifle' : null);
  const addT = {};
  if (pk && !cocked && !(swapping && !P.swapPis)) {
    for (const k in up) if (up[k] > 0) { if (rc.add[k]) addT[k] = (addT[k] || 0) + up[k] * POSE.add; up[k] = 0; }
    up[pk] = 1;
    if (!over) { const st = (lo.calm || 0) + (lo.idle || 0); lo.calm = lo.idle = 0; lo[pk] = (lo[pk] || 0) + st; }
  }
  P.posed = !!pk; P.posedRpg = pk === 'pose_rpg';
  P.holdUp = holdUp;
  // smooth each layer's weights, then normalise each to one (a zero sum would show the bind pose)
  // BLENDS (his, build 54: "none of the animations are blending... every animation should blend the end of its sequence into the next"):
  // the rates were 24-45 (a ~.05-.1 s near-cut); now every change is a crossfade of ~.2-.3 s (damp rate k: ~95% at 3/k s). Entering a
  // fast move (roll, swing, flip, hit) is a touch quicker so it still answers the thumb; the get-ups stay quick (the body is already lying)
  const rate = over === 'tuck' || over === 'flip_open' ? BLEND.tuck : over === 'up_back' || over === 'up_belly' ? BLEND.getup : over === 'roll' || over === 'chop' || over === 'sweep' || over === 'flip' || over === 'slide' || MELCLIPS.includes(over) ? BLEND.move
    : over === 'fallroll' ? BLEND.froll : over === 'land' || over && over.startsWith('hithead') ? BLEND.land : BLEND.base;
  let sl = 0, su = 0; if (P.melOut) { P.melOut.t -= dt; if (P.melOut.t <= 0 || P.mel) P.melOut = null; }
  const rateX = P.melOut && !over ? Math.max(rate, P.melOut.k) : rate; /* EARLY EXIT: a quick crossfade out of a cut strike */
  for (const n in act) { W[n].lo = damp(W[n].lo, lo[n] || 0, rateX, dt); W[n].up = damp(W[n].up, up[n] || 0, rateX, dt); sl += W[n].lo; su += W[n].up; }
  // ONE STRIDE CYCLE PER STRIDE.LEN METRES travelled (build 25: it was ~4 cycles/s whatever the speed, so Standard Run's .73 s cycle
  // played at ~3x: tiny frantic steps -- "walking is stubby"). At a standstill the phase still drifts slowly so a start is not frozen.
  { const a = THREE.MathUtils.smoothstep(speed01, TIER.walkTo[0], TIER.walkTo[1]), b = THREE.MathUtils.smoothstep(speed01, TIER.runFrom[0], TIER.runFrom[1]);
    const len = act.walk ? TIER.len.walk * (1 - a) + (TIER.len.jog * (1 - b) + TIER.len.run * b) * a : STRIDE.len;
    runPhase = (runPhase + dt * (speed01 > LOCO.on0 ? speed01 * RUN / len : .6)) % 1; }
  for (const n in act) {
    const A = act[n], d = A.lo.getClip().duration;
    A.lo.setEffectiveWeight(sl > 1e-4 ? W[n].lo / sl : (n === 'idle' ? 1 : 0));
    A.up.setEffectiveWeight(su > 1e-4 ? W[n].up / su : (n === 'idle' ? 1 : 0));
    let t = A.lo.time;
    if (RUNS.includes(n) || PRUNS.includes(n) || n.startsWith('legs_') || n === 'walk' || n === 'jog') t = runPhase * d;
    else if (n === over && overT >= 0) t = Math.min(d - 1e-3, overT);
    // the gun idles (the breathing layer under his poses, and the title screen) PING-PONG with eased turns -- no wrap, so no wrap hitch
    // (his, build 58: "still a hitch on the title screen"; measured 11 mm/frame jumps on each wrap even after the loop crossfade)
    else if (n === 'idle' || n === 'p_idle') t = d * (.5 - .5 * Math.cos(Math.PI * clock / d));
    else if (n === 'calm' || n === 'idle2') t = (t + dt) % d;
    else if (n === 'swap') t = P.swapT < SWAP.half ? SWAP.from + P.swapT * SWAP.speed : Math.max(SWAP.from, SWAP.peak - (P.swapT - SWAP.half) * SWAP.speed);
    else if (n === 'throw') t = P.throwT < THROW.end ? THROW.cock + P.throwT * THROW.speed : Math.min(P.cockT || 0, THROW.cock);
    else if (n === 'float' || n === 'float_back' || n === 'float_belly') t = (t + dt * AIR.floatSpeed) % d;
    A.lo.time = A.up.time = t;
  }
  if (rc && rc.spineRest) for (const [b, q, p] of rc.spineRest) { b.quaternion.copy(q); b.position.copy(p); } // last frame's CLIP pose (see loadChar)
  if (rc && rc.add) for (const n in rc.add) { rc.addW[n] = damp(rc.addW[n], addT[n] || 0, rate, dt); const a = rc.add[n]; a.setEffectiveWeight(rc.addW[n]); if (act[n]) a.time = act[n].up.time; }
  if (rc && rc.wRoll) rc.wR.quaternion.copy(rc.wRoll.pre); // the clip value, un-rolled (a bone with no track would otherwise spin)
  mixer.update(0);
  if (rc && rc.wRoll) { rc.wRoll.pre.copy(rc.wR.quaternion); rc.wR.quaternion.multiply(rc.wRoll.q); }
  if (rc && rc.spineRest) for (const e of rc.spineRest) { e[1].copy(e[0].quaternion); e[2].copy(e[0].position); } // remember the clip pose, before any procedural edit
  if (rc && rc.wFix) { rc.wR.quaternion.copy(rc.wFix.q); rc.wR.position.copy(rc.wFix.p); }
  if (P.posed && rc && rc.spine && spine2) { const br = Math.sin(clock * 2 * Math.PI / POSE.breathT) * POSE.breath * (1 - speed01);
    rc.spine.rotateX(br * .4); spine2.rotateX(br * .6); rc.spine.updateMatrixWorld(true); }
  // POSTURE (build 93, his: "when she runs she bends over a little... the torso and head just bob instead of staying up"): with a gun pose
  // over the run, the run's additive layer tips her chest forward. Lean the spine BACK by POSTURE.back x speed (split over Spine / Spine1,
  // about her right axis), then take POSTURE.head of the head's remaining tilt off vertical out (pitch + roll only, so it still nods a little).
  if (rc && rc.spine && rc.spine1 && P.posed) {
    P.postK = damp(P.postK || 0, speed01, 6, dt); const ax = _a.set(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
    if (P.postK > .01) for (const b of [rc.spine, rc.spine1]) { _dq.setFromAxisAngle(ax, POSTURE.back * P.postK / 2); b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); b.updateMatrixWorld(true); }
    if (rc.head && P.postK > .01) { rc.head.getWorldQuaternion(_wq); const up = _b.set(0, 1, 0).applyQuaternion(_wq);
      _dq.setFromUnitVectors(up, _up); _dq.slerp(_ID, 1 - POSTURE.head * P.postK); rc.head.parent.getWorldQuaternion(_pq);
      rc.head.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq))); rc.head.updateMatrixWorld(true); }
  }
  // CHEST TO THE AIM (build 33): Mixamo's "running strafe" clips turn the HIPS ~77 deg into the run, and the rifle torso only takes part
  // of that back -- so strafing left his chest faced left. Measure the hips' turn off his facing (smoothed, so the run's own sway
  // stays) and twist the spine back by it while the launcher is held up.
  const rec = RECS[charId];
  if (rec && rec.spine && rec.upL && rec.upR) {
    model.updateMatrixWorld(true);
    rec.upL.getWorldPosition(_a); rec.upR.getWorldPosition(_b); _a.sub(_b);
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); // his left is (fz, -fx)
    const th = Math.atan2(-(_a.x * fx + _a.z * fz), _a.x * fz - _a.z * fx);
    P.hipYaw = damp(P.hipYaw || 0, holdUp ? clamp(th, -1.4, 1.4) : 0, 10, dt); if (!isFinite(P.hipYaw)) P.hipYaw = 0;
    if (Math.abs(P.hipYaw) > .01) {
      _dq.setFromAxisAngle(_up, -P.hipYaw);
      rec.spine.getWorldQuaternion(_wq); rec.spine.parent.getWorldQuaternion(_pq);
      rec.spine.quaternion.copy(_pq.invert().multiply(_dq.multiply(_wq)));
      rec.spine.updateMatrixWorld(true);
    }
  }
  if (rec && rec.rib) ribbonSim(rec, dt);
}
const _up = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------- MENU NAVIGATION: GAMEPAD + KEYS (build 208, his: "on desktop I can't press
// START or change menus at all with the gamepad"). One focus highlight walks the title and the settings card:
//   TITLE: up / down = character picker -> START -> menu row; left / right = change character (on the picker) or walk the menu row;
//          A / Enter = press; START = play from anywhere on the title; LB / RB (or Q / E) = previous / next character
//   SETTINGS CARD (title SETTINGS, or START / Esc in the game): up / down = rows, left / right = the row's options (the volume slider slides),
//          A / Enter = pick, B / Esc / START = close
// Polled on its own frame loop with its own button memory, so the game's pad reading (readPad) is untouched; while the card is open
// the game ignores the pad (menuOpen()).
const MNAV = { prev: [], focus: null, rep: 0, dir: '', card: document.getElementById('settings') };
function menuOpen() { return MNAV.card.classList.contains('on'); }
function mnavPress(el) { if (el) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }
function mnavSet(el) { if (MNAV.focus === el) return; if (MNAV.focus) MNAV.focus.classList.remove('gpf'); MNAV.focus = el; if (el) el.classList.add('gpf'); }
function mnavTitle() { return [[document.querySelector('#select .row')], [document.getElementById('selplay')], [...document.querySelectorAll('#selmenu button')]]; }
function mnavCard() { const c = MNAV.card; return [[c.querySelector('#setclose')], ...[...c.querySelectorAll('.r')].map(r => [...r.querySelectorAll('button, input')])]; }
function mnavFind(rows, el) { for (let r = 0; r < rows.length; r++) { const c = rows[r].indexOf(el); if (c >= 0) return [r, c]; } return null; }
function mnavCardOpen() { const rows = mnavCard(); const r = rows[1] || rows[0]; mnavSet(r.find(b => b.classList.contains('on')) || r[0]); }
function mnavStart() { if (!selecting) return; GP.prev[0] = GP.prev[9] = true; mnavSet(null); mnavPress(document.getElementById('selplay')); } // (the game's own pad memory sees A as already down: no jump on arrival)
function mnavAct(a) { // a: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start' | 'lb' | 'rb'
  document.body.classList.add('gpnav');
  if (menuOpen()) {
    const rows = mnavCard(); let at = mnavFind(rows, MNAV.focus); if (!at) { mnavCardOpen(); at = mnavFind(rows, MNAV.focus); if (a !== 'ok') return; }
    const [r, c] = at, el = rows[r][c];
    if (a === 'back' || a === 'start') { MNAV.card.classList.remove('on'); sfxSet('ui', .5, .9, 1); mnavSet(selecting ? document.getElementById('selmenu').querySelector('[data-m=settings]') : null); return; }
    if (a === 'ok') { if (el.tagName !== 'INPUT') mnavPress(el); return; }
    if (a === 'up' || a === 'down') { const nr = (r + (a === 'down' ? 1 : -1) + rows.length) % rows.length, row = rows[nr]; mnavSet(row.find(b => b.classList.contains('on')) || row[Math.min(c, row.length - 1)]); sfxSet('ui', .25, 1.3, 1.4); return; }
    if (el.tagName === 'INPUT') { el.value = clamp(+el.value + (a === 'right' ? 1 : -1) * +el.step, +el.min, +el.max); el.dispatchEvent(new Event('input')); return; }
    if (a === 'left' || a === 'right') { const row = rows[r]; mnavSet(row[(c + (a === 'right' ? 1 : -1) + row.length) % row.length]); sfxSet('ui', .25, 1.3, 1.4); }
    return;
  }
  if (!selecting) { if (a === 'start') { mnavPress(document.getElementById('menu')); mnavCardOpen(); } return; } // in the game: START opens the menu card
  if (a === 'start') { mnavStart(); return; }
  if (a === 'lb' || a === 'rb') { audio(); selShow(selIdx + (a === 'rb' ? 1 : -1)); sfxSet('ui', .3, 1.2, 1.3); return; }
  const rows = mnavTitle(); let at = mnavFind(rows, MNAV.focus);
  if (!at) { mnavSet(rows[1][0]); return; } // the first touch only shows the highlight, on START
  const [r, c] = at;
  if (a === 'ok') { if (r === 1) mnavStart(); else if (r === 2) { mnavPress(rows[2][c]); if (menuOpen()) mnavCardOpen(); } else { audio(); selShow(selIdx + 1); } return; }
  if (a === 'up' || a === 'down') { const nr = clamp(r + (a === 'down' ? 1 : -1), 0, 2); if (nr !== r) { mnavSet(rows[nr][0]); sfxSet('ui', .25, 1.3, 1.4); } return; }
  if (r === 0) { audio(); selShow(selIdx + (a === 'right' ? 1 : -1)); sfxSet('ui', .3, 1.2, 1.3); return; }
  if (r === 2) { const n = rows[2].length; mnavSet(rows[2][(c + (a === 'right' ? 1 : -1) + n) % n]); sfxSet('ui', .25, 1.3, 1.4); }
}
(function mnavPoll() {
  requestAnimationFrame(mnavPoll);
  const pads0 = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const p of pads0) if (p && p.connected) { g = p; break; }
  if (!g) return;
  const was = MNAV.prev, now = []; for (let i = 0; i < g.buttons.length; i++) now[i] = !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)); MNAV.prev = now;
  if (!selecting && !menuOpen()) { if (now[9] && !was[9]) mnavAct('start'); return; } // playing: only START is ours
  const hit = i => now[i] && !was[i];
  if (hit(0)) mnavAct('ok'); if (hit(1)) mnavAct('back'); if (hit(9)) mnavAct('start'); if (hit(4)) mnavAct('lb'); if (hit(5)) mnavAct('rb');
  // direction: the d-pad (12-15) or the left stick, with a held-key repeat
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
  const dir = now[12] || ay < -.55 ? 'up' : now[13] || ay > .55 ? 'down' : now[14] || ax < -.55 ? 'left' : now[15] || ax > .55 ? 'right' : '';
  const t = performance.now();
  if (dir !== MNAV.dir) { MNAV.dir = dir; if (dir) { mnavAct(dir); MNAV.rep = t + 380; } }
  else if (dir && t > MNAV.rep) { mnavAct(dir); MNAV.rep = t + 150; }
})();
addEventListener('keydown', e => {
  if (!selecting && !menuOpen()) { if (e.code === 'Escape' && !document.pointerLockElement) mnavAct('start'); return; } // playing: Esc (once the mouse is free) opens the menu card
  const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'lb', KeyE: 'rb' }[e.code];
  if (!k) return; e.preventDefault(); mnavAct(k);
});
addEventListener('pointerdown', e => { if (e.pointerType && e.isTrusted) document.body.classList.remove('gpnav'); }, true); // a touch / click puts the highlight away
// (build 291) iOS: a focused form control (the settings VOLUME slider) can scroll the locked page and leave the fixed HUD's touch areas off
// from where they are drawn -- let go of the focus after every touch and keep the page at 0,0
addEventListener('pointerup', () => { const a = document.activeElement; if (a && a !== document.body && (a.tagName === 'INPUT' || a.tagName === 'BUTTON')) a.blur(); if (scrollX || scrollY) scrollTo(0, 0); }, true);
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (scrollX || scrollY) scrollTo(0, 0); });
