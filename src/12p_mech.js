// ================================================================ THE XMECH XMECH (Colin: "a XMECH SUIT / EXOSKELETON XMECH she can climb into ... go up to and hold to get into
// ... really loud and big and crushing through walls"; a proper model comes later -- this is the BLOCKOUT: bevelled parts, the house palette, neon strips, ~4.1 m).
// BUILD 1 (this): get in / walk / get out + the arm guns + HP / wreck.
//   GET IN   walk up to it (XMECH.reach m) and HOLD interact (the pickup hold: still right thumb, G, gamepad X; the gold ring): her guns holster (12n),
//            she climbs up into the open cockpit (an arc into the seat), the hatch swings shut, the camera eases back and up (the TPS / classic rig pulled out)
//   DRIVE    the controls she has on foot: the left stick walks it (HEAVY: the stick low-passed, a walk's top speed, the legs turn slowly while the torso
//            follows her aim), the right pad aims + fires -- the two arm guns at the crosshair's point (09 fireBullet, GUNS.mg), alternating, barrels spinning.
//            The legs are two-bone IK onto PLANTED feet (a gait planner: a foot lifts when the hip has left it XMECH.trig m behind, swings ahead on an arc,
//            lands): every footfall a THUD (a low slam + a haptic tick) and a puff of dust -- no screen shake (03 SUBTLE: steps never shake)
//   GET OUT  HOLD G / gamepad X again (or the shared EXIT button, 05l): the hatch opens, she drops out in front, her gun comes back
//   HP       it takes the hits meant for her (12e enAbsorbMe); at 0 it WRECKS: she is thrown clear, explosions, a scorched hulk, a new one after XMECH.respawn s
// Placed: ?sb=workshop (05zk's pad), the city (near her start), and a perf DEBUG spawn row (XMECH: SPAWN IN FRONT). Debug: JAX.mech = { XMECH, spawn(), board(), out(), stat() }.
// BUILD 2 (next): shoulder heat-seeking missiles + the stomp / charge that smashes block walls and fractured buildings.
const XMECH = { on: true, list: [], cur: null, reach: 3.2, hold: 0, holdT: .45, armT: 0, exitHold: 0, exitT: .5, speed: .36, stickK: 2.6, turn: 1.5, torsoK: 7, stride: 1.25, trig: .62, stepT: .46, lift: .38,
  hpMax: 600, respawn: 12, fireCd: .075, camK: 0, camD: 2.1, camH: 2.9, boardT: 1.05, outT: .8, err: 0, steps: 0, shots: 0, city: true, sbW: /[?&]sb=workshop\b/.test(location.search), placed: false };
try { const s = JSON.parse(localStorage.getItem('jax.mech') || '{}'); for (const k of ['speed', 'stepT', 'camD', 'camH', 'city']) if (s[k] != null) XMECH[k] = s[k]; } catch (e) {}
function mcSave() { try { localStorage.setItem('jax.mech', JSON.stringify({ speed: XMECH.speed, stepT: XMECH.stepT, camD: XMECH.camD, camH: XMECH.camH, city: XMECH.city })); } catch (e) {} }
const mcSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _mcA = new THREE.Vector3(), _mcB = new THREE.Vector3(), _mcC = new THREE.Vector3(), _mcD = new THREE.Vector3(), _mcQ = new THREE.Quaternion();
// ---- the blockout parts: bevelled boxes (an extruded rounded rect), the palette
function mcBox(w, h, d, r = .05) { r = Math.min(r, w / 2 - .005, h / 2 - .005, d / 2 - .005); const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g; }
const XMCM = (() => { const tex = () => (typeof GTEX !== 'undefined' && GTEX.plate) ? GTEX.plate : null;
  return { hull: new THREE.MeshStandardMaterial({ color: 0x8a84a0, roughness: .5, metalness: .55 }), dark: new THREE.MeshStandardMaterial({ color: 0x2e2a38, roughness: .45, metalness: .75 }), joint: new THREE.MeshStandardMaterial({ color: 0x4a4656, roughness: .35, metalness: .85 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xd8486a, roughness: .45, metalness: .4 }), glass: new THREE.MeshStandardMaterial({ color: 0x2a5a70, roughness: .08, metalness: .2, transparent: true, opacity: .32, depthWrite: false }),
    cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.2, 2.6), toneMapped: false }), pink: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .35, 1.4), toneMapped: false }), wreck: new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: .9, metalness: .2 }), tex }; })();
function mcMesh(g, m, x = 0, y = 0, z = 0, p) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (p) p.add(o); return o; }
function mcBuild(pos, yaw) { const M = { root: new THREE.Group(), pos: pos.clone(), yaw, legYaw: yaw, torsoYaw: yaw, hp: XMECH.hpMax, st: 'park', t: 0, legs: [], guns: [], vel: new THREE.Vector3(), bob: 0, spin: 0, gunT: 0, side: 1, home: pos.clone(), homeYaw: yaw };
  const R = M.root; R.name = 'mech'; scene.add(R);
  const pelvis = new THREE.Group(); pelvis.position.y = 2.15; R.add(pelvis); M.pelvis = pelvis;
  mcMesh(mcBox(1.25, .42, .9, .08), XMCM.joint, 0, 0, 0, pelvis); mcMesh(mcBox(.5, .3, .7, .06), XMCM.dark, 0, -.25, 0, pelvis);
  /* the legs: hip joint -> thigh -> knee -> shin -> ankle -> foot (a .5 x .2 x .85 tread with a toe plate) */
  for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * .62, -.08, 0); pelvis.add(hip); mcMesh(new THREE.SphereGeometry(.2, 14, 10), XMCM.joint, 0, 0, 0, hip);
    const thigh = mcMesh(mcBox(.36, 1.0, .46, .07), XMCM.hull, 0, -.5, 0, hip); mcMesh(mcBox(.38, .12, .48, .04), XMCM.trim, 0, -.35, 0, hip); mcMesh(mcBox(.04, .55, .02, .01), XMCM.cyan, s * .19, -.5, .2, hip);
    const knee = new THREE.Group(); knee.position.y = -1.0; hip.add(knee); mcMesh(mcBox(.42, .26, .42, .1), XMCM.joint, 0, 0, .03, knee);
    mcMesh(mcBox(.32, 1.0, .4, .07), XMCM.hull, 0, -.5, -.02, knee); mcMesh(mcBox(.36, .45, .12, .05), XMCM.dark, 0, -.4, .2, knee); mcMesh(mcBox(.03, .4, .02, .01), XMCM.pink, s * .17, -.55, .18, knee);
    const ank = new THREE.Group(); ank.position.y = -1.0; knee.add(ank); mcMesh(new THREE.SphereGeometry(.13, 12, 8), XMCM.joint, 0, 0, 0, ank);
    const foot = new THREE.Group(); foot.position.y = -.12; ank.add(foot); mcMesh(mcBox(.52, .2, .9, .06), XMCM.dark, 0, -.02, .12, foot); mcMesh(mcBox(.5, .1, .28, .04), XMCM.hull, 0, .1, .42, foot); mcMesh(mcBox(.44, .03, .04, .01), XMCM.cyan, 0, .02, .58, foot);
    M.legs.push({ s, hip, knee, ank, foot, a: 1.0, b: 1.0, plant: null, step: null, down: true }); }
  /* the torso (turns on the pelvis with her aim): the hull, the open COCKPIT at the front (a seat, two control sticks, a glass canopy, the hatch), shoulder pods */
  const torso = new THREE.Group(); torso.position.y = .3; pelvis.add(torso); M.torso = torso;
  /* the hull is a SHELL round an open cockpit: the back block (the reactor), two side cheeks, the floor + the roof -- the front is the glass hatch */
  mcMesh(mcBox(1.75, 1.3, .6, .12), XMCM.hull, 0, .72, -.55, torso); for (const s of [-1, 1]) mcMesh(mcBox(.16, 1.3, .9, .06), XMCM.hull, s * .8, .72, .05, torso);
  mcMesh(mcBox(1.5, .16, .95, .05), XMCM.dark, 0, .1, .05, torso); mcMesh(mcBox(1.75, .14, 1.0, .06), XMCM.hull, 0, 1.33, 0, torso); mcMesh(mcBox(1.5, .22, 1.1, .06), XMCM.dark, 0, -.02, -.15, torso);
  { mcMesh(mcBox(.58, .12, .5, .05), XMCM.dark, 0, .46, -.02, torso); mcMesh(mcBox(.58, .7, .12, .05), XMCM.dark, 0, .82, -.22, torso); mcMesh(mcBox(.6, .04, .02, .01), XMCM.cyan, 0, .53, .24, torso); M.seat = new THREE.Object3D(); M.seat.position.set(0, .56, -.02); torso.add(M.seat); }
  M.sticks = []; for (const s of [-1, 1]) { mcMesh(mcBox(.08, .34, .08, .02), XMCM.joint, s * .32, .38, .36, torso); const tip = new THREE.Object3D(); tip.position.set(s * .32, .6, .36); torso.add(tip); M.sticks.push(tip); mcMesh(mcBox(.09, .1, .09, .03), XMCM.trim, s * .32, .58, .36, torso); }
  for (const s of [-1, 1]) { mcMesh(mcBox(.12, 1.25, .2, .04), XMCM.joint, s * .82, .72, .5, torso); mcMesh(mcBox(.03, 1.0, .02, .01), XMCM.cyan, s * .88, .72, .61, torso); }   /* the cockpit frame pillars + their strips */
  const hatch = new THREE.Group(); hatch.position.set(0, 1.35, .45); torso.add(hatch); M.hatch = hatch;   /* hinged at the top front: swings UP to open */
  mcMesh(mcBox(1.5, .08, .9, .03), XMCM.hull, 0, 0, -.1, hatch); { const g = mcMesh(new THREE.BoxGeometry(1.45, 1.05, .04), XMCM.glass, 0, -.55, .35, hatch); g.castShadow = false; mcMesh(mcBox(1.5, .05, .06, .02), XMCM.pink, 0, -1.06, .36, hatch); }
  mcMesh(mcBox(.55, .28, .5, .08), XMCM.joint, 0, 1.5, -.25, torso); mcMesh(mcBox(.4, .06, .05, .02), XMCM.cyan, 0, 1.52, 0, torso);   /* the sensor head */
  /* the arms: shoulder -> upper arm -> the gun forearm (a three-barrel rotary + a pink band); the missile pods ride the shoulders (build 2 fires them) */
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 1.08, 1.0, -.15); torso.add(sh); mcMesh(mcBox(.48, .48, .6, .12), XMCM.joint, 0, 0, 0, sh);
    const up = mcMesh(mcBox(.32, .75, .36, .07), XMCM.hull, s * .06, -.42, 0, sh); const fore = new THREE.Group(); fore.position.set(s * .06, -.8, 0); sh.add(fore); mcMesh(mcBox(.36, .36, .95, .08), XMCM.dark, 0, 0, .3, fore); mcMesh(mcBox(.38, .08, .3, .03), XMCM.trim, 0, .2, .15, fore);
    const spin = new THREE.Group(); spin.position.set(0, 0, .8); fore.add(spin); for (let k = 0; k < 3; k++) { const a = k * 2.094, b = mcMesh(new THREE.CylinderGeometry(.045, .045, .7, 10), XMCM.joint, Math.cos(a) * .08, Math.sin(a) * .08, .3, spin); b.rotation.x = Math.PI / 2; }
    mcMesh(new THREE.CylinderGeometry(.13, .13, .08, 16), XMCM.trim, 0, 0, .05, spin).rotation.x = Math.PI / 2; const mz = new THREE.Object3D(); mz.position.set(0, 0, .7); spin.add(mz);
    const pod = new THREE.Group(); pod.position.set(s * .2, .42, -.05); sh.add(pod); mcMesh(mcBox(.55, .4, .7, .08), XMCM.hull, 0, 0, 0, pod); for (let i = 0; i < 4; i++) mcMesh(new THREE.CylinderGeometry(.06, .06, .02, 10), XMCM.dark, -.13 + (i % 2) * .26, -.07 + Math.floor(i / 2) * .14, .36, pod).rotation.x = Math.PI / 2;
    M.guns.push({ s, sh, fore, spin, mz, pod }); }
  M.wreck = null; mcOrient(M); for (const L of M.legs) mcPlantHome(M, L); XMECH.list.push(M); return M; }
function mcOrient(M) { M.root.position.copy(M.pos); M.root.rotation.set(0, M.legYaw, 0); M.pelvis.position.y = 2.15 + M.bob; M.torso.rotation.y = Math.atan2(Math.sin(M.torsoYaw - M.legYaw), Math.cos(M.torsoYaw - M.legYaw)); M.root.updateMatrixWorld(true); }
function mcNeutral(M, L, out) { const s = Math.sin(M.legYaw), c = Math.cos(M.legYaw), x = L.s * .62; out.set(M.pos.x + c * x, 0, M.pos.z - s * x); out.y = floorBelow(out.x, out.z, M.pos.y + 1.5); return out; }
function mcPlantHome(M, L) { L.plant = mcNeutral(M, L, new THREE.Vector3()); L.step = null; }
// ---- the legs: the gait planner + two-bone IK (in the pelvis's own frame; the knee forward, the foot kept level)
function mcLegs(M, dt) { const sp = Math.hypot(M.vel.x, M.vel.z), moving = sp > .2;
  for (const L of M.legs) { const other = M.legs[L === M.legs[0] ? 1 : 0], want = mcNeutral(M, L, _mcA).addScaledVector(M.vel, XMECH.stepT * .9);
    if (!L.step) { const d = Math.hypot(want.x - L.plant.x, want.z - L.plant.z); M.idle = moving ? 0 : (M.idle || 0) + dt;
      if (!other.step && (d > XMECH.trig || (!moving && d > .1 && M.idle > .25))) { L.step = { from: L.plant.clone(), to: want.clone(), t: 0 }; L.step.to.y = floorBelow(want.x, want.z, M.pos.y + 1.5); } }
    if (L.step) { const S = L.step; S.t += dt / XMECH.stepT; const u = mcSm(S.t); L.cur = S.from.clone().lerp(S.to, u); L.cur.y += XMECH.lift * Math.sin(Math.PI * Math.min(1, S.t));
      if (S.t >= 1) { L.plant = S.to.clone(); L.step = null; L.cur = null; mcThud(M, L); } } }
  /* the pelvis: down while both feet are planted, up through a step (the weight carried over the stance leg) */
  const stepping = M.legs.some(L => L.step); M.bob = damp(M.bob, stepping ? .06 : -.05, 9, dt); mcOrient(M);
  for (const L of M.legs) { const tgt = (L.cur || L.plant).clone(); tgt.y += .32; M.pelvis.updateWorldMatrix(true, false); const hipW = L.hip.getWorldPosition(_mcB); const t = M.pelvis.worldToLocal(tgt.clone()).sub(M.pelvis.worldToLocal(hipW.clone()));
    const a = L.a, b = L.b, d = Math.min(a + b - .01, Math.max(.3, Math.hypot(t.y, t.z))), cK = Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))), bend = Math.PI - Math.acos(cK);
    const phi = Math.atan2(t.z, -t.y), beta = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), th = phi + beta;
    L.hip.rotation.set(-th, 0, Math.atan2(t.x, Math.max(.3, -t.y)) * .6); L.knee.rotation.x = bend; L.ank.rotation.x = th - bend; } }
function mcThud(M, L) { XMECH.steps++; const ride = XMECH.cur === M, near = player.pos.distanceTo(M.pos);
  try { if (near < 40) { const v = Math.max(.15, .6 * (1 - near / 40)); sfxSet('slam', v * (ride ? .9 : .7), .5, .62); sfxSet('imp_metal', v * .4, .45, .55); } if (ride) haptic(16); } catch (e) {}
  try { for (let i = 0; i < 8; i++) puff(L.plant.clone().add(new THREE.Vector3(rand(-.35, .35), .05, rand(-.35, .35))), new THREE.Vector3(rand(-1.6, 1.6), rand(.2, .9), rand(-1.6, 1.6)), rand(.45, .8), .2, .8, 0xcfc0d0, 0x6a5a70, false, .5, 2.2); } catch (e) {}
  try { shk('land', .12); } catch (e) {} }   /* (03 SUBTLE: a step is not a shake kind -- nothing; FULL keeps a tick) */
// ---- the arm guns: aimed at the crosshair's point, fired in turn
function mcAimPt(out) { const P = player; if (typeof TPS !== 'undefined' && TPS.on && TPS.tgt) return out.copy(TPS.tgt); return out.set(P.pos.x + Math.sin(P.yaw) * 40, P.pos.y + 2.6, P.pos.z + Math.cos(P.yaw) * 40); }
function mcGuns(M, dt, fire) { M.spin = Math.max(0, Math.min(34, M.spin + (fire ? 60 : -40) * dt)); const aim = mcAimPt(_mcC);
  for (const G of M.guns) { G.spin.rotation.z += M.spin * dt * G.s; G.sh.updateWorldMatrix(true, false); const lp = G.sh.worldToLocal(aim.clone()), pitch = Math.atan2(lp.y + .8, Math.max(1, lp.z)), yaw = Math.max(-.35, Math.min(.35, Math.atan2(lp.x, Math.max(1, lp.z))));
    G.sh.rotation.x = damp(G.sh.rotation.x, -Math.max(-.6, Math.min(.9, pitch)), 10, dt); G.sh.rotation.y = damp(G.sh.rotation.y, yaw, 10, dt); }   /* (the upper arm hangs, the gun forearm points forward: the whole arm pitches onto the aim) */
  M.gunT -= dt; if (!fire || M.gunT > 0) return; M.gunT = XMECH.fireCd; M.side = -M.side; const G = M.guns[M.side > 0 ? 1 : 0]; G.mz.updateWorldMatrix(true, false); const from = G.mz.getWorldPosition(new THREE.Vector3()), dir = aim.clone().sub(from).normalize();
  try { fireBullet(from, dir, GUNS.mg); XMECH.shots++; } catch (e) {}
  try { puff(from.clone().addScaledVector(dir, .15), dir.clone().multiplyScalar(5), .05, .16, .34, 0xffffff, 0xffb040, true, 1, 5); spawnDebris(from.x, from.y, from.z, rand(-1.5, 1.5), 2, rand(-1.5, 1.5), 0xd8a040, .05, .9, 6); } catch (e) {}
  try { if (typeof jvSnd === 'function') jvSnd('nose', M.side); else sfxSet('shot', .35, .7, .8); } catch (e) { try { sfxSet('shot', .35, .7, .8); } catch (e2) {} } }
// ---- get in / get out
function mcNear() { const P = player; if (XMECH.cur || P.dr || P.rch || P.kd || !P.grounded) return null; let best = null, bd = XMECH.reach; for (const M of XMECH.list) { if (M.st !== 'park') continue; const d = Math.hypot(M.pos.x - P.pos.x, M.pos.z - P.pos.z); if (d < bd && Math.abs(M.pos.y - P.pos.y) < 2) { bd = d; best = M; } } return best; }
function mcBoard(M) { const P = player; if (!M || M.st !== 'park' || XMECH.cur) return false; XMECH.cur = M; M.st = 'board'; M.t = 0; M.from = P.pos.clone(); XMECH.hol0 = HOL.on; HOL.on = true; M.torsoYaw = M.legYaw; M.stick = new THREE.Vector2();
  XMECH.cam0 = { td: TPS.dist, th: TPS.hgt, ts: TPS.side, cd: CAM.dist, ch: CAM.hgt }; try { sfxSet('clang', .35, .7, .8); sfxSet('rumble', .3, .7, .8); } catch (e) {} return true; }
function mcOut(crash) { const M = XMECH.cur, P = player; if (!M || M.st === 'out') return; M.st = 'out'; M.t = 0; M.crash = !!crash; try { sfxSet('clang', .3, .75, .85); } catch (e) {} }
function mcLeft() { const M = XMECH.cur, P = player; XMECH.cur = null; if (M) { M.st = M.hp > 0 ? 'park' : 'dead'; } if (XMECH.hol0 != null) { HOL.on = XMECH.hol0; XMECH.hol0 = null; } if (model) { model.position.set(0, 0, 0); } P.vel.set(0, 0, 0); P.grounded = true; XMECH.camK = 0; try { if (XMECH.cam0) { TPS.dist = XMECH.cam0.td; TPS.hgt = XMECH.cam0.th; TPS.side = XMECH.cam0.ts; CAM.dist = XMECH.cam0.cd; CAM.hgt = XMECH.cam0.ch; } } catch (e) {} }
// the sticks (rchPre's slot, after readInput): in the cockpit the left stick drives it heavy, the other verbs are off, her guns stay holstered
rchPre = (pre => function (P, dt) { pre.apply(this, arguments); const M = XMECH.cur; if (!M) return; input.jump = input.roll = input.swing = input.slide = input.slam = input.fist = false; P.jumpBuf = 0; HOL.on = true;
  if (M.st !== 'ride') { input.move.set(0, 0); input.aiming = input.firing = false; return; } M.fire = !!(input.firing) || !!XMECH.dbgFire; const k = 1 - Math.exp(-XMECH.stickK * dt), ix = XMECH.dbgStick ? XMECH.dbgStick[0] : input.move.x, iy = XMECH.dbgStick ? XMECH.dbgStick[1] : input.move.y; M.stick.x += (ix - M.stick.x) * k; M.stick.y += (iy - M.stick.y) * k;
  input.move.set(M.stick.x * XMECH.speed, M.stick.y * XMECH.speed); })(rchPre);
// her in the seat (reachPose's slot: after the arm layers): hips on the seat, thighs forward, shins down, hands on the sticks
reachPose = (rp => function (dt) { rp.apply(this, arguments); const M = XMECH.cur, P = player; if (!M || !model || selecting) return; const rec = RECS[charId], Bn = rec && rchBones(rec), wb = wrBones(); if (!Bn || !wb) return;
  const ride = M.st === 'ride', u = M.st === 'board' ? mcSm((M.t - .25) / (XMECH.boardT - .25)) : M.st === 'out' ? 1 - mcSm(M.t / (XMECH.outT * .6)) : 1; if (u < .01) return;
  M.root.updateMatrixWorld(true); const fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), up = new THREE.Vector3(0, 1, 0), dn = up.clone().negate();
  for (const s of ['Left', 'Right']) { const thighDir = fw.clone().addScaledVector(dn, .12).normalize(); wrAim(wb[s + 'UpLeg'], wb[s + 'Leg'], thighDir, u); wrAim(wb[s + 'Leg'], wb[s + 'Foot'], dn.clone().multiplyScalar(.62).addScaledVector(fw, .78).normalize(), u);   /* (feet forward on the footrest, inside the cockpit) */ }
  { const seatW = M.seat.getWorldPosition(new THREE.Vector3()), hips = Bn.hips.getWorldPosition(new THREE.Vector3()); model.position.add(model.parent.worldToLocal(hips.clone().lerp(seatW, u)).sub(model.parent.worldToLocal(hips.clone()))); model.updateMatrixWorld(true); }
  for (const [s, i] of [['Left', 0], ['Right', 1]]) { const tip = M.sticks[i].getWorldPosition(new THREE.Vector3()), H = Bn[s]; wrLimb(H.arm, H.fore, H.hand, tip.addScaledVector(up, .04), new THREE.Vector3().addScaledVector(dn, .7).addScaledVector(fw, -.4).normalize(), u * .95); } })(reachPose);
// ---- the frame: prompt + hold, the states, the camera rig, the HUD bar
function mcTick(dt) { const P = player; if (selecting || !XMECH.on) return;
  mcPlace();
  const M = XMECH.cur;
  if (!M) { const near = mcNear(), Rp = pads.R, thumb = Rp.id !== null && !Rp.pend && Rp.trav < .35 && Rp.t0 > XMECH.armT, held = !!near && (thumb || keys.KeyG || LOAD.padHold);
    if (held) { XMECH.hold += dt; if (XMECH.hold >= XMECH.holdT) { XMECH.hold = 0; XMECH.armT = Rp.id !== null ? Rp.t0 : XMECH.armT; mcBoard(near); } } else XMECH.hold = Math.max(0, XMECH.hold - dt * 4);
    if (near && !LOAD.near) { LOAD.hold = XMECH.hold / XMECH.holdT * LOAD.holdT; try { eqPromptTick({ sub: 'mech' }); } catch (e) {} } }
  for (const Q of XMECH.list) { if (Q.st === 'dead') { Q.t += dt; if (Q.t > XMECH.respawn) mcRespawn(Q); continue; } if (Q !== XMECH.cur) { Q.vel.set(0, 0, 0); mcLegs(Q, dt); Q.hatch.rotation.x = damp(Q.hatch.rotation.x, -1.25, 6, dt); } }
  if (!M) { mcHud(null); return; }
  M.t += dt;
  if (M.st === 'board') { const u = mcSm(M.t / XMECH.boardT), seat = M.seat.getWorldPosition(new THREE.Vector3()); /* her root rides an arc from the ground to under the seat (the pose puts her hips on it) */
    P.pos.lerpVectors(M.from, M.pos, mcSm(M.t / (XMECH.boardT * .5))); P.vel.set(0, 0, 0); P.yaw += Math.atan2(Math.sin(M.legYaw - P.yaw), Math.cos(M.legYaw - P.yaw)) * Math.min(1, 8 * dt);
    M.hatch.rotation.x = M.t > XMECH.boardT * .7 ? damp(M.hatch.rotation.x, 0, 10, dt) : -1.25; XMECH.camK = u;
    if (M.t >= XMECH.boardT) { M.st = 'ride'; M.t = 0; M.hatch.rotation.x = 0; P.pos.copy(M.pos); try { sfxSet('clang', .45, .55, .65); haptic(30); } catch (e) {} } }
  else if (M.st === 'ride') { if (XMECH.exitHold > XMECH.exitT) { XMECH.exitHold = 0; mcOut(false); } XMECH.exitHold = keys.KeyG || LOAD.padHold ? XMECH.exitHold + dt : 0;
    M.vel.set((P.pos.x - M.pos.x) / Math.max(dt, 1e-3), 0, (P.pos.z - M.pos.z) / Math.max(dt, 1e-3)); M.pos.copy(P.pos);
    const sp = Math.hypot(M.vel.x, M.vel.z); if (sp > .3) { const want = Math.atan2(M.vel.x, M.vel.z); let a = want - M.legYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 2.2) a = a - Math.sign(a) * Math.PI; M.legYaw += Math.sign(a) * Math.min(Math.abs(a), XMECH.turn * dt); }   /* (past ~125 deg the legs walk it backward instead of turning round) */
    { let a = P.yaw - M.torsoYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); M.torsoYaw += a * Math.min(1, XMECH.torsoK * dt); } let tw = M.torsoYaw - M.legYaw; tw = Math.atan2(Math.sin(tw), Math.cos(tw)); if (Math.abs(tw) > 1.4) M.legYaw += (tw - Math.sign(tw) * 1.4);
    mcGuns(M, dt, M.fire); XMECH.camK = 1; }
  else if (M.st === 'out') { const u = mcSm(M.t / XMECH.outT), fw = new THREE.Vector3(Math.sin(M.torsoYaw), 0, Math.cos(M.torsoYaw)), to = M.pos.clone().addScaledVector(fw, 1.9); to.y = floorBelow(to.x, to.z, M.pos.y + 1.5);
    M.hatch.rotation.x = damp(M.hatch.rotation.x, -1.25, 9, dt); P.pos.lerpVectors(M.pos, to, u); P.vel.set(0, 0, 0); XMECH.camK = 1 - u; if (M.t >= XMECH.outT) mcLeft(); }
  if (M.st !== 'ride') { M.vel.set(0, 0, 0); } mcLegs(M, dt);
  /* the camera: her follow rig eased out -- back and up over the cockpit */
  try { const C0 = XMECH.cam0, k = mcSm(XMECH.camK); if (C0) { TPS.dist = C0.td + (C0.td * XMECH.camD - C0.td) * k; TPS.hgt = C0.th + XMECH.camH * k; TPS.side = C0.ts * (1 + 1.2 * k); CAM.dist = C0.cd * (1 + .35 * k); CAM.hgt = C0.ch * (1 + .3 * k); } } catch (e) {}
  mcHud(M); }
function mcHud(M) { let el = XMECH.hud; if (!M || M.st !== 'ride') { if (el) el.style.display = 'none'; return; } if (!el) { el = XMECH.hud = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 34px);transform:translateX(-50%);z-index:7;pointer-events:none;width:160px;height:8px;border-radius:4px;background:rgba(10,8,16,.6);border:1px solid rgba(120,240,255,.55);overflow:hidden';
    el.innerHTML = '<div style="height:100%;width:100%;background:linear-gradient(90deg,#ff3a90,#40e8ff)"></div>'; document.body.appendChild(el); } el.style.display = ''; el.firstChild.style.width = (100 * Math.max(0, M.hp) / XMECH.hpMax).toFixed(1) + '%'; }
// ---- the damage: the mech takes what was meant for her (12e's absorber), wrecks at 0
if (typeof enAbsorbMe === 'function') enAbsorbMe = (ab => function (dmg, kind) { const M = XMECH.cur; if (M && (M.st === 'ride' || M.st === 'board')) { mcHurt(M, dmg * 22); return 0; } return ab.apply(this, arguments); })(enAbsorbMe);
function mcHurt(M, n) { if (M.st === 'dead') return; M.hp -= n; try { sfxSet('imp_metal', .3, .6, .75); } catch (e) {} if (M.hp <= 0) mcWreck(M); }
function mcWreck(M) { const P = player, rode = XMECH.cur === M; if (rode) { mcLeft(); P.vel.set(rand(-4, 4), 8, rand(-4, 4)); P.grounded = false; } M.st = 'dead'; M.t = 0; M.hp = 0;
  const c = M.pos.clone().add(new THREE.Vector3(0, 2.6, 0)); try { explode(c, 4.5, 2.2); setTimeout(() => { try { explode(c.clone().add(new THREE.Vector3(rand(-1, 1), -1, rand(-1, 1))), 3, 1.4); } catch (e) {} }, 220); } catch (e) {}
  M.root.traverse(o => { if (o.isMesh && o.material !== XMCM.cyan && o.material !== XMCM.pink && o.material !== XMCM.glass) { o.userData.m0 = o.userData.m0 || o.material; o.material = XMCM.wreck; } if (o.isMesh && (o.material === XMCM.cyan || o.material === XMCM.pink)) o.visible = false; });
  M.torso.rotation.x = .35; M.bob = -.9; mcOrient(M); }
function mcRespawn(M) { M.root.traverse(o => { if (o.isMesh && o.userData.m0) o.material = o.userData.m0; if (o.isMesh) o.visible = true; }); M.root.children[0] && (M.torso.rotation.x = 0); M.hp = XMECH.hpMax; M.st = 'park'; M.t = 0; M.pos.copy(M.home); M.legYaw = M.torsoYaw = M.homeYaw; M.bob = 0; mcOrient(M); for (const L of M.legs) mcPlantHome(M, L); }
// ---- where they stand: the workshop pad, the city start, the debug row
function mcSpawn(pos, yaw) { const M = mcBuild(pos, yaw); return M; }
function mcFront(d = 7) { const P = player, p = P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * d, 0, Math.cos(P.yaw) * d)); p.y = floorBelow(p.x, p.z, P.pos.y + 3); return mcSpawn(p, P.yaw + Math.PI); }
function mcPlace() { if (XMECH.placed || !model) return; const P = player;
  if (XMECH.sbW) { if (typeof DEP !== 'undefined' && DEP.pad && (DEP.pad.hold == null || DEP.pad.hold < 2.5)) { XMECH.placed = true; mcFront(8); } return; }
  if (typeof SBNOW !== 'undefined' && SBNOW) { XMECH.placed = true; return; }   /* (other sandboxes: the debug row only) */
  if (XMECH.city && P.grounded && (XMECH.wait = (XMECH.wait || 0) + (P.dtLast || .016)) > 2) { XMECH.placed = true; const s = typeof jvSpot === 'function' ? jvSpot(P.pos, 10, 50) : null; const p = s || P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 10, 0, Math.cos(P.yaw) * 10)); p.y = floorBelow(p.x, p.z, P.pos.y + 6); mcSpawn(p, P.yaw + Math.PI); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { mcTick(dt); } catch (e) { if (!XMECH.err++) console.warn('mech', e); } return r; })(update);
setTimeout(() => { try { if (typeof rideExitReg === 'function') rideExitReg('mech', () => !!(XMECH.cur && XMECH.cur.st === 'ride'), () => mcOut(false)); } catch (e) {}
  if (window.JAX) window.JAX.mech = { XMECH, spawn: d => mcFront(d), board: () => mcBoard(XMECH.list.find(q => q.st === 'park')), out: () => mcOut(false), hurt: n => XMECH.cur && mcHurt(XMECH.cur, n), stat: () => ({ n: XMECH.list.length, cur: XMECH.cur ? { st: XMECH.cur.st, hp: Math.round(XMECH.cur.hp), legYaw: +XMECH.cur.legYaw.toFixed(2), torsoYaw: +XMECH.cur.torsoYaw.toFixed(2) } : null, steps: XMECH.steps, shots: XMECH.shots }) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'XMECH: SPAWN IN FRONT (walk up, HOLD interact to get in)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mcFront(7); }); perfRow('DEBUG', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'XMECH IN THE CITY: ' + (XMECH.city ? 'ON (one parked near her start)' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XMECH.city = !XMECH.city; mcSave(); lc(); }); perfRow('DEBUG', c); }
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => XMECH[k], v => { XMECH[k] = Math.round(v * 100) / 100; mcSave(); }, s, lo, hi, f);
  st('XMECH: WALK SPEED (x her stick)', 'speed', .05, .2, 1, v => 'x' + (+v).toFixed(2)); st('XMECH: STEP TIME', 'stepT', .05, .25, 1, v => (+v).toFixed(2) + ' s'); st('XMECH: CAM BACK', 'camD', .1, 1, 4, v => 'x' + (+v).toFixed(1)); st('XMECH: CAM UP', 'camH', .1, 0, 5, v => (+v).toFixed(1) + ' m'); }, 0);
