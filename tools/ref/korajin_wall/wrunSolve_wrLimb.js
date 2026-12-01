function wrLimb(up, mid, end, T, pole, aim) { if (!up || !mid || !end) return;
  up.getWorldPosition(_wsA); mid.getWorldPosition(_wsB); end.getWorldPosition(_wsC);
  const a = _wsA.distanceTo(_wsB), b = _wsB.distanceTo(_wsC), d = _wsT.copy(T).sub(_wsA), dl = Math.max(1e-4, Math.min(d.length(), (a + b) * .995)), n = d.normalize();
  const x = (a * a - b * b + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, a * a - x * x)), bend = pole.clone().addScaledVector(n, -pole.dot(n)); if (bend.lengthSq() < 1e-8) return; bend.normalize();
  _wsK.copy(_wsA).addScaledVector(n, x).addScaledVector(bend, h); const F = _wsA.clone().addScaledVector(n, dl);
  const setW = (bone, from, to) => { bone.getWorldQuaternion(_wsQ); _wsQ2.setFromUnitVectors(from.normalize(), to.normalize()).multiply(_wsQ); bone.parent.getWorldQuaternion(_wsQ).invert(); bone.quaternion.copy(_wsQ.multiply(_wsQ2)); bone.updateMatrixWorld(true); };
  setW(up, _wsB.clone().sub(_wsA), _wsK.clone().sub(_wsA));
  mid.getWorldPosition(_wsB); end.getWorldPosition(_wsC); setW(mid, _wsC.clone().sub(_wsB), F.clone().sub(_wsB));
  if (aim) { const c = end.children.find(o => o.isBone); if (c) { end.getWorldPosition(_wsB); c.getWorldPosition(_wsC); setW(end, _wsC.clone().sub(_wsB), aim.clone()); } } }
function wrunSolve(R) { const Bn = rig.bones, H = (rig.hipY || .77) * bodyK(), up = R.kind === 'up', k = Math.min(1, (R.t - (R.t0 || 0)) / .12), nx = R.nx, nz = R.nz, rx = up ? nz : -nz, rz = up ? -nx : nx;     // the run-up faces the wall (-n): his right (nz, -nx); the PERCH faces AWAY (+n): his right (-nz, nx)
  // the hips a set distance off the face: slide the drawn body out from where the collider holds it (`p.r + gap`)
  const D = (up ? WRUN.upD : WRUN.perchD) * H, off = (D - (player.r + WRUN.gap)) * k; rig.root.position.x += nx * off; rig.root.position.z += nz * off; rig.root.updateMatrixWorld(true);
  // the torso UPRIGHT on the run-up (his: "torso straight up and down"): the run clip leans him INTO the wall; the spine is turned back `upTorso`
  // rad about his right axis (+ = the chest away from the face)
  // the PERCH: crouched lower (`perchDrop`) and leaning OUT over his knees (`perchLean`), a spring loaded away from the wall
  if (!up) { rig.root.position.y -= WRUN.perchDrop * H * k; rig.root.updateMatrixWorld(true); const sp0 = Bn.mixamorig_Spine; if (sp0) { sp0.getWorldQuaternion(_wsQ); _wsQ2.setFromAxisAngle(_wsK.set(rx, 0, rz), -WRUN.perchLean * k).multiply(_wsQ); sp0.parent.getWorldQuaternion(_wsQ).invert(); sp0.quaternion.copy(_wsQ.multiply(_wsQ2)); sp0.updateMatrixWorld(true); } }
  const sp = Bn.mixamorig_Spine; if (up && sp && WRUN.upTorso) { sp.getWorldQuaternion(_wsQ); _wsQ2.setFromAxisAngle(_wsK.set(rx, 0, rz), WRUN.upTorso * k).multiply(_wsQ); sp.parent.getWorldQuaternion(_wsQ).invert(); sp.quaternion.copy(_wsQ.multiply(_wsQ2)); sp.updateMatrixWorld(true); }
  const hip = Bn.mixamorig_Hips; if (!hip) return; hip.getWorldPosition(_wsT); const hx = _wsT.x, hy = _wsT.y, hz = _wsT.z, faceX = hx - nx * D, faceZ = hz - nz * D;     // the wall face, level with his hips
  const ph = R.t * WRUN.upRate * Math.PI * 2, toesUp = new THREE.Vector3(-nx * WRUN.upToeIn, 1, -nz * WRUN.upToeIn).normalize();
  for (const [S, sd, ph0] of [['Left', -1, 0], ['Right', 1, Math.PI]]) {     // sd: -1 = his left (+X is his left when he faces +Z: left = -right)
    let y, out, w;
    if (up) { const c = Math.sin(ph + ph0), stance = Math.cos(ph + ph0) > 0; y = hy + (WRUN.upFoot + WRUN.upAmp * c) * H; out = stance ? .02 : WRUN.upLift * H * Math.max(0, -Math.cos(ph + ph0)); w = WRUN.upW * H; }
    else if (sd < 0) { y = hy + WRUN.perchFoot * H; out = .02; w = WRUN.perchW * H; }     // the perch: the LEFT foot planted on the wall behind him
    else { y = hy + WRUN.perchKnee * H; out = D + WRUN.perchFwd * H; w = WRUN.perchW * .7 * H; }     // the RIGHT knee up, its foot under him out in front: the spring
    const T = new THREE.Vector3(faceX + nx * out + rx * sd * w, y, faceZ + nz * out + rz * sd * w);
    if (k < 1) { Bn['mixamorig_' + S + 'Foot'].getWorldPosition(_wsC); T.lerp(_wsC, 1 - k); }
    wrLimb(Bn['mixamorig_' + S + 'UpLeg'], Bn['mixamorig_' + S + 'Leg'], Bn['mixamorig_' + S + 'Foot'], T, up ? new THREE.Vector3(nx * .3, 1, nz * .3).add(new THREE.Vector3(rx * sd * .25, 0, rz * sd * .25)) : new THREE.Vector3(nx + rx * sd * .3, .4, nz + rz * sd * .3), up ? toesUp : null);     // perch: the knees FORWARD, away from the wall
    if (!up) { const HT = new THREE.Vector3(faceX + nx * .03 + rx * sd * WRUN.perchHandW * H, hy + WRUN.perchHand * H, faceZ + nz * .03 + rz * sd * WRUN.perchHandW * H);     // the hands back on the wall behind him, out to his sides
      if (k < 1) { Bn['mixamorig_' + S + 'Hand'].getWorldPosition(_wsC); HT.lerp(_wsC, 1 - k); }
      wrLimb(Bn['mixamorig_' + S + 'Arm'], Bn['mixamorig_' + S + 'ForeArm'], Bn['mixamorig_' + S + 'Hand'], HT, new THREE.Vector3(rx * sd, -.3, rz * sd)); } } }     // elbows out to the side
// SPAWN > WALL RUN: two tall walls face to face (`gap` apart, `len` long, `h` high) and an end wall across them to run up
