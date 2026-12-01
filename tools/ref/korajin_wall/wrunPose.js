function wrunPose() {
  const p = player, R = p.wrun; if (!R || p.bar || p.ledge) return;
  // m1604 (his: *"the vertical wall run: his feet more forward, out in front, as if his hips are at 90 degrees -- torso straight up and down, feet
  // parallel to the wall"*): both thighs swung `upLeg` rad forward about his own right axis (the run clip keeps stepping on top of it), and the
  // drawn body held a leg's length off the face so the soles land ON it; ramps in over `upLegIn` s
  // m1665 (his: "when he runs up the wall his legs are 180 degrees the wrong way -- Superman flying at the wall"; "jump against the wall and he PERCHES
  // like a gargoyle, ready to jump off, and slides down"): the RUN-UP and the PERCH are SOLVED, not rotated. The old run-up swung the thighs a fixed
  // angle on top of the run clip, so where the feet went depended on the clip's own swing -- measured headless (`wallcheck`): feet .54-.95 m off the
  // face with the hips at .5, the legs trailing AWAY from the wall. Now each leg is a two-bone IK onto a point ON the face (`wrLimb`, its knee bent
  // toward a pole), the foot turned so its toes point up the wall, and the hips held a set distance off it -- so the soles are on the wall by
  // construction, whatever the clip under it does. The perch adds both hands on the face above his head.
  // m1836 (his: "use the run animation and bend his hips about 20 degrees, slanted up the wall, and compensate with the torso so it's still straight
  // up and down"): on the VEL run's vertical share (cos^2 of R.a), the whole drawn body pitches `upHip` rad back about his right axis (pivot at the
  // feet: head off the wall, feet onto it), slid in so the soles meet the face, and the spine turns the same angle forward so the chest is upright.
  if (R.kind === 'side' && R.arc === 'side' && WRUN.sidePose === 'IK' && rig.bones) { wrunSideIK(R); return; }     // m1864
  if (R.kind === 'side' && R.arc === 'side' && WRUN.sidePose === 'CLIP' && rig.wsHis) { const k = Math.min(1, (R.t - (R.t0 || 0)) / .12) * WRUN.hisOut; rig.root.position.x += R.nx * k; rig.root.position.z += R.nz * k; return; }     // m1866: HIS wall run is played as he made it; m1876: just stood `hisOut` m out from the face (his: 'his feet kinda go into the wall -- the origin could come out a little')
  if (WRUN.upLook === 'RUN' && R.velMode && R.kind !== 'slide' && R.a != null) { const c = Math.cos(R.a), wu = (c > 0 ? c * c : 0) * Math.min(1, R.t / WRUN.upIn);
    { const now = performance.now(), dtp = Math.min(.1, R.poseT ? (now - R.poseT) / 1000 : 0); R.poseT = now;     // m2364: the hip tilt eases to the slide's, and he leans back (uncompensated: the chest goes too) as his climb dies
      const hipW = R.down ? WRUN.upSlideHip : WRUN.upHip, leanW = R.arc === 'up' ? WRUN.upSlowLean * (1 - wrunUpS()) : 0;
      R.hipS = R.hipS == null ? hipW : damp(R.hipS, hipW, .12, dtp); R.leanS = R.leanS == null ? leanW : damp(R.leanS, leanW, .12, dtp); }
    if (wu > .01) { const fx = Math.sin(p.faceH), fz = Math.cos(p.faceH); _wrA.set(-fz, 0, fx); _wrQ.setFromAxisAngle(_wrA, (R.hipS + R.leanS) * wu); rig.root.quaternion.premultiply(_wrQ);     // his right is (-fz, fx)
      const inn = (p.r + WRUN.gap - WRUN.upFootIn) * wu; rig.root.position.x -= R.nx * inn; rig.root.position.z -= R.nz * inn;
      const sp = rig.bones && (rig.bones.mixamorig_Spine || rig.bones.mixamorig_Spine1);
      if (sp) { rig.root.updateMatrixWorld(true); sp.getWorldQuaternion(_wrQ2); _wrQ.setFromAxisAngle(_wrA, -R.hipS * WRUN.upHipTorso * wu).multiply(_wrQ2); sp.parent.getWorldQuaternion(_wrQ3).invert(); sp.quaternion.copy(_wrQ3.multiply(_wrQ)); sp.updateMatrixWorld(true); } }
    if (wu > .99 || R.kind === 'up') return; }
  if (R.kind === 'up' && WRUN.upClip && rig.actions && rig.actions.wall_up) { const k = Math.min(1, (R.t - (R.t0 || 0)) / .12), off = (WRUN.upClipD * (rig.hipY || .77) * bodyK() - (player.r + WRUN.gap)) * k;     // m1828: the clip's body, held its own distance off the face
    rig.root.position.x += R.nx * off; rig.root.position.z += R.nz * off; return; }
  if (R.kind === 'up' || R.kind === 'slide') { if (!rig.bones) return; wrunSolve(R); return; }
  if (R.kind !== 'side') return;
  // rolled about his forward axis so his head leans OFF the wall and his feet stay on it; ramps in and out over .12 s
  const fx = R.dx, fz = R.dz, right = R.nx * -fz + R.nz * fx, k = Math.min(1, (R.t - (R.t0 || 0)) / .15), sg = Math.sign(right);     // his right is (-fz, fx)
  _wrA.set(fx, 0, fz); _wrQ.setFromAxisAngle(_wrA, sg * (WRUN.sideClip && rig.actions && rig.actions.wall_side ? WRUN.sideLean : WRUN.lean) * k * (R.velMode && R.a != null ? Math.sin(R.a) ** 2 : 1));     /* m1831: the lean grows as the run bends across */ rig.root.quaternion.premultiply(_wrQ);     /* m1829: the clip's own lean is smaller */
  // m1072: *"his feet could make better contact with the wall, and his whole body is straight -- just at an angle. From the torso up he should rotate
  // back so he's pointed more straight up; the legs do the slant. And a mirror."* The roll pivots at his feet, which the run holds `p.r + gap`
  // off the face -- so the drawn body is slid that far IN (`footIn` short of it), and the spine is turned back `torso` rad about the same axis:
  // legs slanted, chest near upright. The side sign (`sg`) mirrors both.
  { const sin = (p.r + WRUN.gap - WRUN.footIn) * k * WRUN.sideInK; rig.root.position.x -= R.nx * sin; rig.root.position.z -= R.nz * sin; }     /* m1853: his 'feet go through the wall' on the horizontal run -- slid in less (`sideInK`) */
  const sp = rig.bones && (rig.bones.mixamorig_Spine || rig.bones.mixamorig_Spine1);
  const tq = WRUN.sideClip && rig.actions && rig.actions.wall_side ? WRUN.sideTorso : WRUN.torso;     /* m1829: less upright-ing over the clip */
  if (sp && tq) { rig.root.updateMatrixWorld(true); sp.getWorldQuaternion(_wrQ2); _wrQ.setFromAxisAngle(_wrA, -sg * tq * k).multiply(_wrQ2);
    sp.parent.getWorldQuaternion(_wrQ3).invert(); sp.quaternion.copy(_wrQ3.multiply(_wrQ)); sp.updateMatrixWorld(true); }
}
const _wrQ2 = new THREE.Quaternion(), _wrQ3 = new THREE.Quaternion();
// m1864 (his: "take a regular running animation and just adjust the feet -- a tilted stance, the torso up and down; the wall on your left, the left
// leg is the top one, slanted, and the bottom leg the most landed"): the PLAIN RUN plays, the body stays upright and stands `sk.d` x hip height off
// the face, and each foot is IK'd ONTO the wall: from its own hip joint, down a line tilted `sk.tilt` rad from vertical toward the wall -- so the
// near hip (closer to the wall) plants HIGHER on a bent leg and the far one LOWER and longer. The clip still drives the stride (the foot's travel
// along the run) and the step (how far the clip has the foot up off the floor becomes a pull back up that tilted leg line, off the wall). Knees bend
// forward along the run; toes point along it. TOOLS > WALL SIDE: IK RUN / CLIP.
const _wskA = new THREE.Vector3(), _wskC = new THREE.Vector3(), _wskT = new THREE.Vector3(), _wskP = new THREE.Vector3(), _wskF = new THREE.Vector3();
function wrunSideIK(R) { const p = player, Bn = rig.bones, S = WRUN.sk, H = (rig.hipY || .77) * bodyK(), k = Math.min(1, (R.t - (R.t0 || 0)) / S.inT);
  const nx = R.nx, nz = R.nz, fx = R.dx, fz = R.dz, ct = Math.cos(S.tilt), st = Math.sin(S.tilt);
  if (S.lean) { _wrA.set(fx, 0, fz); _wrQ.setFromAxisAngle(_wrA, Math.sign(nx * -fz + nz * fx) * -S.lean * k); rig.root.quaternion.premultiply(_wrQ); }     // a touch of lean (+ = head off the wall)
  rig.root.updateMatrixWorld(true);
  const hip = Bn.mixamorig_Hips; if (!hip) return; const fcX = p.pos.x - nx * (p.r + WRUN.gap), fcZ = p.pos.z - nz * (p.r + WRUN.gap);     // a point on the face
  // stand out from the face so the FAR leg, planted, is `ext` of its length: the hips' distance comes from his own leg, not a typed number
  { let far = 0, L = 0; for (const sd of ['Left', 'Right']) { const u = Bn['mixamorig_' + sd + 'UpLeg'], m = Bn['mixamorig_' + sd + 'Leg'], f = Bn['mixamorig_' + sd + 'Foot']; if (!u || !m || !f) continue;
      u.getWorldPosition(_wskA); m.getWorldPosition(_wskC); f.getWorldPosition(_wskT); L = Math.max(L, _wskA.distanceTo(_wskC) + _wskC.distanceTo(_wskT)); far = Math.max(far, (_wskA.x - fcX) * nx + (_wskA.z - fcZ) * nz); }
    if (L > 0) { const off = (S.ext * L * st - far) * k; rig.root.position.x += nx * off; rig.root.position.z += nz * off; rig.root.updateMatrixWorld(true); } }
  hip.getWorldPosition(_wskP);
  _wskF.set(fx, 0, fz);
  for (const sd of ['Left', 'Right']) { const up = Bn['mixamorig_' + sd + 'UpLeg'], mid = Bn['mixamorig_' + sd + 'Leg'], ft = Bn['mixamorig_' + sd + 'Foot']; if (!up || !mid || !ft) continue;
    up.getWorldPosition(_wskA); ft.getWorldPosition(_wskC);
    const fwd = (_wskC.x - _wskP.x) * fx + (_wskC.z - _wskP.z) * fz, dn = _wskP.y - _wskC.y, mk = 'dnM' + sd[0]; R[mk] = R[mk] === undefined ? dn : Math.max(dn, R[mk] - S.plantDecay * (1 / 60)); const lift = clamp(R[mk] - dn - S.plantSlack * H, 0, S.liftMax * H);     // the clip's stride, and its step measured from the foot's OWN lowest point (the run clip never reaches a typed plant depth)
    const hd = Math.max(.05, (_wskA.x - fcX) * nx + (_wskA.z - fcZ) * nz), reach = hd / st;     // this hip joint off the wall; the leg line's length to it
    // planted: on the face, `hd / tan(tilt)` below the hip joint, the clip's stride along the run; lifted: back up the leg line by `lift`
    _wskT.set(_wskA.x - nx * hd + fx * fwd * S.stride, _wskA.y - reach * ct, _wskA.z - nz * hd + fz * fwd * S.stride);
    const lk = lift * S.liftK; _wskT.x += nx * st * lk; _wskT.y += ct * lk; _wskT.z += nz * st * lk;
    _wskT.x += nx * S.sole * H; _wskT.z += nz * S.sole * H;     // the sole, not the ankle, on the face
    if (k < 1) _wskT.lerp(_wskC, 1 - k);
    wrLimb(up, mid, ft, _wskT, new THREE.Vector3(fx + nx * .35, .15, fz + nz * .35), new THREE.Vector3(fx * .8 - nx * .1, .55, fz * .8 - nz * .1).normalize()); } }
Object.assign(WRUN, { stickHead: 1, nearPick: .2 });     // UP-CHEVRON CATCH (his, Nov 19): see wrunCatch / wrunFind
Object.assign(WRUN, { upG: 4.5, upApexV: .4, upHang: .22, upSitIn: .5, upSitTurn: .12, upSlideG: 5, upSlideV: 4.5, upSlowLean: .2, upSlideHip: .45, upDust: 26,     /* m2364 (his: 'it EASES ... as if gravity is fighting him'): the run up brakes at upG m/s^2 (more if the face's budget is nearer), hangs `upHang` s at the top, then the stick toward the wall = the sit, else the slide down (friction: upSlideG, at most upSlideV m/s), dust upDust/s; m2392: the legs' rate and the lean ride his speed's one straight line (`wrunUpS`); he leans back upSlowLean rad as he loses it, and the slide holds the hips at upSlideHip */ climbBase: 2.5, climbPerV: .6, climbCap: 8.5,     /* m2392: a bit more height (his: 'OK to allow a bit more height so the climb isn't over so fast'): a sprint ~7.5 m, a walk-in ~4 */ climbEase: .8,     /* m2170 (his: 'he can run up an entire temple'): metres up one face = base + perV x his speed in, capped; cap 0 = no limit */ holdRun: 1, holdMag: .3, letT: .1,     /* m1888: the run needs the left stick held; neutral = the perch */ hisOut: .14,     /* m1876: measured m1866 -- a foot .11 m into the face at the deepest */ sidePose: 'CLIP',     /* m1866: his own clip is the default; TOOLS > WALL SIDE: IK RUN is m1864's */ sk: { ext: .97, tilt: 1.05, plantDecay: .15, plantSlack: .02, liftMax: .45, liftK: 1.1, stride: .9, sole: .07, lean: .08, inT: .15, rate: 1 },     /* m1864: the side run = the plain run + feet on the wall (TOOLS > WALL SIDE) */ sideCut: [8, 23, 30],     /* m1863: Wall_Run_1 is 30 frames: onto the wall, two steps, off it. MEASURED (legs' pose distance): frames 8 and 23 match (.077), one stride -- that loops */ sideInK: .35, arcUpAng: .85, arcUpMin: 7, arcKeep: 1, arcVmin: 6, arcVmax: 10, arcUp: 5.6, arcG: 4.6,     /* m1860: the arc rose 1.6 m and read as running on the ground beside the wall; now ~3.4 m */ arcEndV: 4.2, arcMax: 2.2, arcTop: 1.1, entry: 'ARC', angK: 1, entryK: 1.15, riseK: .5, steerDead: .45, upLook: 'RUN', upHip: .7, upHipTorso: 1,     /* m2172 (his: 'just a running animation -- his hips need to rotate back maybe 45 degrees, the torso still straight up and down, the legs bent'): .35 -> .7 (40 deg); the torso's own key, `upHipTorso` -- it shared `upTorso` with the IK solve, whose later .32 in this same table won, so the chest only came back a third of the tilt */ upIn: .15, upFootIn: .12, upRunK: 1, upRunTs: [.9, 2.6], upJumpA: .6, offBlend: .07, turnHalf: .09, gripT: .35, rampT: .9, capV: 8, capHalf: .12, topV: 3.5, proxy: 0, upArms: 'RUN', upArmTs: 1.5, sideClip: 1, sideLean: .65, sideTorso: .25, sideRef: 5.5, steer: 2.6, upClip: 1, upClipD: .45, upClipRef: 3.2, upClipTs: [1.8, 3.4],     /* m1831: a RUNNING cadence (his: "the pace of the climb, really slow") */ upD: .8, upFoot: -.12, upAmp: .34, upLift: .26, upToeIn: .15, upJumpV: 9.5,     /* m1827: m1826's pose REVERTED (his: "even worse, horrendous") -- the jumps stay */     /* m1826 (his: "not a chair at 90 degrees -- down at 45 or less, knees with room to run, toes brushing the wall, not flat-footed"): hips closer (upD .8 -> .5), feet lower under him (upFoot -.12 -> -.55), toes turned INTO the wall (`upToeIn`) */ upD0: .8, upRate: 2.4, upW: .14, upTorso: .32, perchD: .42, perchFoot: -.18, perchKnee: -.55, perchFwd: .12, perchDrop: .22, perchLean: .45, perchW: .2, perchHand: .05, perchHandW: .55, ik: 1 });     /* m1683: the perch faces away -- back to the wall, a foot planted on it behind, hands back on it at the hips */
