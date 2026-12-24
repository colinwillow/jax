// ---------------------------------------------------------------- THE SHARED VEHICLE BASE + THE BUGGY (Colin, Dec 21: "the current truck is too big... a NEW small car closer to
// the buggy reference (images/reference/vehicles/buggy_suspension_01 / _02_air): compact, open-top, a seat right in the middle, big chunky tyres at the corners on exposed
// springs and arms, a short wheelbase so it's tossable"; "he'll have a HANDFUL of vehicles: one suspension + drive model, per-vehicle tuning in a table").
//   ONE MODEL (vehPhys): a rigid body (pos, vel, yaw + its rate, pitch + roll with their rates) on FOUR independent raycast spring / dampers -- each wheel casts down from
//   its mount (floorBelow: every surface the city / lot / road kit answers), the spring pushes by its compression, the damper by its speed (compression c, rebound cR), a bump
//   stop; the forces lift the body and TORQUE it (pitch / roll); the wheels droop in the air and you SEE them travel. The tyres are 12z_drive's (drvTk: the grip curve that
//   lets go + catches, the handbrake, the held drift, wet / dirt), the steering 12z's (drvSteer: eased, drvWheelSteer: Ackermann + the drift countersteer).
//   PER-VEHICLE TABLE (VEHD): size (half wheelbase base, half track, wheel radius, tyre width), the springs (rest, travel, k, c, cR, kick), mass + inertia, the drive (top,
//   acc, brake, turn, grip), the boost (top x, acc x, drain, fill), the camera, the driver's anchors, its model builder. The truck + the bike can move onto it later.
//   Remembered per vehicle: jax.veh.<id>. Perf VEHICLES: <NAME> + its tuning steps.
//   THE BUGGY (VEHD.buggy, vehBuggyModel): a low charcoal tub, white / pink panels, ONE seat in the middle, a pink roll hoop, the engine + twin pipes behind her, cyan
//   strip lights; big knobby tyres on pink rims at the corners, each on two pink A-arms and a glowing cyan COILOVER (live parts, stretched every frame: a Tripo body can
//   replace the kit body later and keep them). Everything in the bike's shared materials (BKM.body / BKM.glow): no new programs (the boost flames: one additive basic).
//   RIDING: walk up + HOLD (the right thumb still, G, pad X) = in; the same hold, the EXIT button, Y held or a double-tap jump = out. Left stick = throttle / steer;
//   jump TAP = a hop, HELD = boost (a kick: the nose up, a shove, a FOV punch, flames); SHIFT / pad LB / the DRIFT hex = handbrake. In the air it self-levels and the
//   stick pitches it. Where: the drive lot (?sb=drive, parked by the truck); VEH.spawn(id, pos, yaw) for anyone else (the road kit). Debug: JAX.veh.
const VEHD = {
  /* (pass 2, his refs: soft + long travel, the wheels hang well below the body in the air, a big bounce that settles in a few wobbles) */
  buggy: { name: 'BUGGY', base: 1.15, track: .98, wR: .5, tyreW: .46, mountY: .15, rest: .62, travel: 1.05, k: 30, c: 2.6, cR: 4.2, kick: 5.5, mass: 1.25, Ip: 1.7, Ir: 1.9, angD: 1.5, g: 24,
    top: 33, rev: 9, acc: 19, accLow: .3,   /* (2530) top 25 -> 33 on the accel curve (12z drvAccK): it keeps pulling */ brake: 26, coast: 2.6, turn: 1.9, grip: 10, airGrip: .2, rollTurn: .016, pitchAcc: .03, boostTop: 1.4, boostAcc: 2.3, boostDrain: .45, boostFill: .25, hopV: 10, tapT: .22,   /* (2530) a real hop: ~0.75 m -> ~2 m, after a spring preload */
    /* its own tyre / drift / boost / air values (12z drvQ: else the shared DRV ones) */ latG: 2.4, arcR: 4.2, arcA: 44, driftAng: .7,   /* (2530, 'springy but HUGGING') 1.1 -> 1.55 */ driftK: 7, driftGrip: .82, hbGrip: .4, hbYaw: .9, steerRate: 18, steerMax: .58,
    boostKick: 2.2, boostPunch: 3, boostFov: 8, boostCam: 1.6, airLevel: 1.6, airPitch: 3, airRoll: 2.4, squash: .16, shakeK: 0,
    camD: 6.5, camH: 3, camLook: 3.5, camSpd: .07, seat: [0, -.02, -.2], ped: [[.14, -.2, .72], [-.14, -.2, .72]], sw: [0, .42, .44], swR: .17, probes: [[.62, 1.55], [-.62, 1.55], [.62, -1.4], [-.62, -1.4], [0, 1.7], [0, -1.5], [.66, 0], [-.66, 0]],
    model: () => vehBuggyModel(),
    tune: [['SPRING (k)', 'k', 2, 10, 120], ['DAMPING (compression)', 'c', .25, .5, 20], ['REBOUND', 'cR', .5, .5, 30], ['SPRING TRAVEL (m)', 'travel', .05, .2, 1.4], ['RIDE HEIGHT (rest, m)', 'rest', .02, .2, .9],
      ['MASS', 'mass', .05, .4, 4], ['PITCH INERTIA', 'Ip', .1, .5, 6], ['ROLL INERTIA', 'Ir', .1, .5, 6], ['TOP SPEED (m/s)', 'top', 1, 8, 60], ['ACCEL KEPT AT TOP', 'accLow', .05, 0, 1], ['ACCEL', 'acc', 1, 4, 40], ['TURN RATE', 'turn', .05, .5, 4],
      ['TYRE GRIP (low speed)', 'grip', .25, 1, 20], ['ROLL IN TURNS', 'rollTurn', .0005, 0, .02], ['PITCH ON THROTTLE', 'pitchAcc', .002, 0, .08], ['BOOST (top x)', 'boostTop', .05, 1, 2.5], ['BOOST DRAIN / s', 'boostDrain', .05, .05, 2], ['HOP', 'hopV', .25, 0, 14],
      ['CAM DISTANCE', 'camD', .25, 4, 20], ['CAM HEIGHT', 'camH', .2, 1, 12],
      ['TURN: TIGHTEST CIRCLE (m)', 'arcR', .25, 2, 15], ['TURN: SIDE PULL AT SPEED (m/s2)', 'arcA', 1, 8, 80], ['DRIFT TYRE GRIP (g, handbrake)', 'latG', .05, .3, 5], ['DRIFT ANGLE', 'driftAng', .05, .1, 1.3], ['DRIFT ANGLE HOLD', 'driftK', .25, 0, 14], ['DRIFT GRIP x', 'driftGrip', .02, .3, 1.5], ['HANDBRAKE GRIP x', 'hbGrip', .02, .05, 1], ['HANDBRAKE YAW', 'hbYaw', .1, 0, 5],
      ['STEER SPEED', 'steerRate', .5, 1, 30], ['STEER LOCK', 'steerMax', .02, .2, .9], ['BOOST KICK', 'boostKick', .1, 0, 6], ['BOOST SHOVE', 'boostPunch', .25, 0, 10], ['BOOST FOV PUNCH', 'boostFov', .5, 0, 25], ['BOOST CAM PUSH (m)', 'boostCam', .1, 0, 6],
      ['AIR SELF-LEVEL', 'airLevel', .1, 0, 8], ['AIR PITCH (stick)', 'airPitch', .25, 0, 8], ['AIR ROLL (stick)', 'airRoll', .25, 0, 8], ['TYRE SQUASH', 'squash', .02, 0, .4], ['SCREEN SHAKE x (0 = none)', 'shakeK', .1, 0, 2]] } };
const VEH = { list: [], byId: {}, err: 0, on: RDJOIN || /[?&]sb=(drive|roads|street|moving)\b/.test(location.search), pr: null, prf: null, prt: null };
const _vhA = new THREE.Vector3(), _vhB = new THREE.Vector3(), _vhC = new THREE.Vector3(), _vhD = new THREE.Vector3(), _vhE = new THREE.Euler(0, 0, 0, 'YXZ'), _vhU = new THREE.Vector3(0, 1, 0), _vhQ = new THREE.Quaternion();
function vehTuneLoad(id) { const D = VEHD[id], o = {}; for (const k in D) if (typeof D[k] === 'number') o[k] = D[k]; try { const s = JSON.parse(localStorage.getItem('jax.veh3.' + id) || '{}'); for (const k in s) if (typeof o[k] === 'number' && typeof s[k] === 'number') o[k] = s[k]; } catch (e) {} return o; }
function vehTuneSave(V) { try { const D = VEHD[V.id], o = {}; for (const [, k] of D.tune) o[k] = V[k]; localStorage.setItem('jax.veh3.' + V.id, JSON.stringify(o)); } catch (e) {} }

// ---- THE BUGGY MODEL (+z forward, +x her left, y up; the origin = the body's reference, the wheel mounts at mountY)
const VBC = { DK: 0x221c2c, CH: 0x2e2838, PL: 0x3a3248, WH: 0xe6e0ee, PK: 0xff3aa0, PKD: 0xc02c78, CY: 0x22f0ff, TY: 0x2a2430, RIM: 0x4a2a4e, OR: 0xffb04a };
const VEHLINK = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 8); return bkCol(g, VBC.PK); })();   /* a unit tube along Y, pink: the A-arms (stretched each frame) */
function vehBuggyModel() { const R = new THREE.Group(); R.name = 'buggy'; const B = [], G = [], C = VBC, box = (w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0, L = B) => L.push(bkBox(w, h, d, x, y, z, hex, rx, ry, rz));
  const tube = (a, b, r, hex, L = B) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(_vhU, d.clone().normalize())); g.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2); L.push(bkCol(g, hex)); };
  /* the TUB: a floor pan, low sides, a sloped nose, a rear deck */
  box(1.24, .16, 2.7, 0, -.28, -.05, C.DK); box(.16, .42, 2.1, .6, -.06, -.05, C.CH); box(.16, .42, 2.1, -.6, -.06, -.05, C.CH);
  box(1.08, .34, .7, 0, -.12, 1.18, C.CH, -.18); box(1.0, .06, .62, 0, .07, 1.2, C.WH, -.32); box(.7, .05, .3, 0, .1, 1.0, C.PK, -.32);   /* the nose: charcoal block, a white hood panel, a pink stripe */
  box(1.12, .2, .16, 0, -.18, 1.56, C.PL); for (const sx of [-1, 1]) box(.26, .07, .05, sx * .34, -.1, 1.65, C.CY, 0, 0, 0, G);   /* the front face + two cyan strip lights */
  box(1.16, .3, .8, 0, -.1, -1.0, C.CH); box(1.1, .05, .7, 0, .07, -1.02, C.WH);   /* the rear deck (white top) */
  /* side panels: white upper, pink lower, a cyan neon line along the bottom */
  for (const sx of [-1, 1]) { box(.05, .16, 1.5, sx * .69, .06, .05, C.WH); box(.05, .14, 1.5, sx * .69, -.1, .05, C.PKD); box(.03, .03, 1.7, sx * .7, -.22, 0, C.CY, 0, 0, 0, G);
    box(.3, .18, .5, sx * .52, -.02, .55, C.PL); }   /* (the footwell humps) */
  /* THE SEAT, in the middle: a pink bucket + bolsters, a charcoal harness bar */
  box(.5, .1, .5, 0, -.12, -.2, C.PK); box(.52, .62, .12, 0, .18, -.5, C.PK, .2); box(.08, .4, .5, .26, -.0, -.25, C.PKD); box(.08, .4, .5, -.26, -.0, -.25, C.PKD); box(.46, .05, .06, 0, .44, -.56, C.DK, .2);
  /* the ROLL HOOP behind her (pink tube), braced back to the deck */
  for (const sx of [-1, 1]) { tube([sx * .5, -.15, -.62], [sx * .44, 1.05, -.68], .045, C.PK); tube([sx * .44, 1.05, -.68], [sx * .48, .05, -1.32], .035, C.PK); }
  tube([-.44, 1.05, -.68], [.44, 1.05, -.68], .045, C.PK); box(.9, .04, .05, 0, .78, -.66, C.CY, 0, 0, 0, G);
  /* the dash + the steering column */ box(.7, .14, .16, 0, .12, .62, C.DK, -.4); box(.22, .06, .02, 0, .2, .56, C.CY, -.4, 0, 0, G); /* (the column goes with the wheel: 12zze hgFace) */
  /* THE ENGINE behind the seat: a block, cyan cooling fins, twin pipes out the back (the flames come out of them) */
  box(.62, .34, .46, 0, .14, -1.08, C.PL); for (let i = 0; i < 4; i++) box(.64, .025, .04, 0, .22 + i * .045, -.86, C.CY, 0, 0, 0, G);
  for (const sx of [-1, 1]) tube([sx * .22, .12, -1.25], [sx * .26, .22, -1.62], .055, 0x6a6478);
  /* bumpers */ tube([-.5, -.22, 1.72], [.5, -.22, 1.72], .04, C.PK); tube([-.5, -.12, -1.48], [.5, -.12, -1.48], .04, C.PK);
  const body = new THREE.Mesh(mergeGeometries(B), BKM.body), glow = new THREE.Mesh(mergeGeometries(G), BKM.glow); B.forEach(g => g.dispose()); G.forEach(g => g.dispose()); body.castShadow = true; body.receiveShadow = true; R.add(body, glow);
  return R; }
/* the wheel: a fat tyre (tread blocks + shoulder lugs), a pink dished rim + spokes, a hub cap -- one merged mesh that spins (vertex colours: BKM.body) */
function vehWheelGeo(wR, tw) { const L = [], ty = tkTyreGeo(wR - .05, tw, wR * .6, 22); L.push(bkCol(ty, VBC.TY));   /* (2543) the rounded tyre (05mt) */
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; for (const x of [-tw * .26, tw * .26]) { const g = new THREE.BoxGeometry(tw * .44, .13, .2); g.translate(0, wR - .02, 0); g.rotateX(a + (x > 0 ? Math.PI / 14 : 0)); g.translate(x, 0, 0); L.push(bkCol(g, VBC.TY)); } }
  for (const o of [-1, 1]) { const rim = new THREE.CylinderGeometry(wR * .62, wR * .62, .04, 16); rim.rotateZ(Math.PI / 2); rim.translate(o * (tw / 2 + .005), 0, 0); L.push(bkCol(rim, VBC.RIM));
    for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(.03, wR * .55, .06); g.translate(0, wR * .28, 0); g.rotateX(i / 5 * Math.PI * 2); g.translate(o * (tw / 2 + .03), 0, 0); L.push(bkCol(g, VBC.PK)); }
    const cap = new THREE.CylinderGeometry(.08, .08, .05, 8); cap.rotateZ(Math.PI / 2); cap.translate(o * (tw / 2 + .04), 0, 0); L.push(bkCol(cap, VBC.PK)); }
  const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; }

// ---- A VEHICLE: its state + its live parts (wheels, arms, coilovers, flames)
function vehMake(id) { const D = VEHD[id], V = Object.assign({ id, D, name: D.name, root: null, ride: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, yr: 0, pitch: 0, pv: 0, roll: 0, rv: 0, speed: 0,
    wheels: [], air: 0, hold: 0, near: false, offT: 0, camP: new THREE.Vector3(), camYaw: 0, camSnap: true, q: new THREE.Quaternion(), bst: 1, boosting: false, jT: 0, jArm: false, hopT: 0, flames: [], keyLock: false, armT: 0,
    stats: { boosts: 0, hops: 0, maxAir: 0, landings: 0 } }, vehTuneLoad(id));
  const R = V.root = D.model(); R.userData.noLook = true; V.wheelGeo = D.wheel ? null : vehWheelGeo(V.wR, V.tyreW); const lk = VEHLINK, coilG = VEHD._coil || (VEHD._coil = bkCol(tkCoilGeo(6, .09, .02), VBC.CY));   /* (D.wheel, D.rig: a vehicle's own wheels + suspension, 12zy) */
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const w = new THREE.Group(), sp = D.wheel ? D.wheel(sx, sz) : new THREE.Mesh(V.wheelGeo, BKM.body); sp.castShadow = true; w.add(sp); w.position.set(sx * V.track, V.mountY - V.rest, sz * V.base); R.add(w); w.name = 'wheel_' + (sz > 0 ? 'F' : 'R') + (sx > 0 ? 'L' : 'R'); if (D.rig) { V.wheels.push({ g: w, sp, lx: sx * V.track, lz: sz * V.base, sx, sz, front: sz > 0, s: V.rest, hit: false, h: 0, spin: 0 }); continue; }   /* (12zy) its own instanced suspension */
    const armU = new THREE.Mesh(lk, BKM.body), armL = new THREE.Mesh(lk, BKM.body), coil = new THREE.Group(), cc = new THREE.Mesh(coilG, BKM.glow), rod = new THREE.Mesh(lk, BKM.body);
    rod.scale.set(.03, 1, .03); rod.position.y = .5; coil.add(cc, rod); R.add(armU, armL, coil);
    V.wheels.push({ g: w, sp, lx: sx * V.track, lz: sz * V.base, sx, sz, front: sz > 0, s: V.rest, hit: false, h: 0, spin: 0, armU, armL, coil }); }
  /* the steering wheel (its own mesh: it turns) + a spoke + a cyan top mark */
  if (!D.closed) { const sw = new THREE.Mesh(bkCol(new THREE.TorusGeometry(V.D.swR, .022, 6, 16), VBC.DK), BKM.body); sw.position.set(...V.D.sw); sw.rotation.x = -1.0; sw.add(new THREE.Mesh(bkBox(V.D.swR * 2, .025, .02, 0, 0, 0, VBC.DK), BKM.body)); sw.add(new THREE.Mesh(bkBox(.04, .04, .035, 0, V.D.swR, 0, VBC.CY), BKM.glow)); R.add(sw); V.wheelPt = sw; }
  /* the boost flames out of the pipes */
  for (const sx of [-1, 1]) { const f = carFlame(.8, 1.3), pp = D.pipe || [.26, .22, -1.92]; f.rotation.x = -Math.PI / 2; f.position.set(sx * pp[0], pp[1], pp[2] + .3); f.visible = false; R.add(f); V.flames.push(f); }
  V.seatL = new THREE.Vector3(...D.seat); V.pedL = D.ped.map(p => new THREE.Vector3(...p)); V.swC = new THREE.Vector3(...D.sw); V.gripB = [new THREE.Vector3(D.sw[0] + D.swR * .85, D.sw[1] + .02, D.sw[2] - .01), new THREE.Vector3(D.sw[0] - D.swR * .85, D.sw[1] + .02, D.sw[2] - .01)]; V.gripL = V.gripB.map(v => v.clone());
  scene.add(R); VEH.list.push(V); VEH.byId[id] = V; try { if (typeof pickWarm === 'function') pickWarm(R); } catch (e) {} return V; }
function vehFrame(V) { _vhE.set(-V.pitch, V.yaw, -V.roll); V.q.setFromEuler(_vhE); }
function vehLocal(V, lx, ly, lz, out) { return out.set(lx, ly, lz).applyQuaternion(V.q).add(V.pos); }
function vehPlace(V, p, yaw) { if (V.ride) vehOff(V, player); V.pos.copy(p); V.pos.y += V.rest * .7 + V.wR - V.mountY + .1; V.vel.set(0, 0, 0); V.yaw = V.camYaw = yaw; V.yr = V.pitch = V.pv = V.roll = V.rv = 0; V.root.visible = true; V.camSnap = true; for (const W of V.wheels) { W.s = V.rest; W.lenPrev = undefined; } vehOrient(V); }
function vehSpawn(id, p, yaw = 0) { const V = VEH.byId[id] || vehMake(id); vehPlace(V, p, yaw); return V; }
/* one wheel's arms + coilover, from the body to its hub (the menu's stage poses a parked one with it too, 15g) */
function vehLeg(V, W) { const hubY = V.mountY - W.s, hx = W.sx * (V.track - V.tyreW / 2 - .04), z = W.lz;
    tkLink(W.armU, _vhA.set(W.sx * .5, V.mountY - .02, z), _vhB.set(hx, hubY + .1, z), .03); tkLink(W.armL, _vhA.set(W.sx * .5, V.mountY - .32, z), _vhB.set(hx, hubY - .1, z), .03);
    const top = _vhA.set(W.sx * .56, V.mountY + .32, z - W.sz * .2), bot = _vhB.set(W.sx * (V.track - V.tyreW / 2 - .14), hubY - .06, z - W.sz * .06), d = _vhC.copy(top).sub(bot), L = d.length();
    W.coil.position.copy(bot); W.coil.quaternion.setFromUnitVectors(_vhU, d.divideScalar(L)); W.coil.scale.set(1, L, 1); }
function vehOrient(V) { const o = V.root; o.position.copy(V.pos); o.rotation.order = 'YXZ'; o.rotation.set(-V.pitch, V.yaw, -V.roll); ctrOrient(V, o); }

// ---- THE PHYSICS (substeps of <= 1/120 s)
function vehInput(V) { const m = VEH.dbg ? { x: VEH.dbg[0], y: VEH.dbg[1] } : input.move; if (V.ride && typeof drvCamSteer === 'function') { const c = drvCamSteer(V, m); if (c) return { thr: c.thr, steer: drvSteer(V, c.steer) }; } if (V.ride && typeof drvDirect === 'function' && DRV.on) { const c = drvDirect(m); return { thr: c.thr, steer: drvSteer(V, c.steer) }; }
  return { thr: V.ride ? clamp(m.y, -1, 1) : 0, steer: V.ride ? (typeof drvSteer === 'function' ? drvSteer(V, clamp(-m.x, -1, 1)) : clamp(-m.x, -1, 1)) : 0 }; }
/* a point of the car that was ALREADY inside something solid must not hold it there (every move was taken back: stuck for good); the points still outside keep it from going deeper */
function carInside(p, ax, d) { p[ax] -= d; const r = solidAt(p); p[ax] += d; return r; }
function vehPhys(V, dt, I) { if (V._own) return V._own(V, dt, I); /* (12zzzzz_fleet: one with physics of its own, on a track) */ const n = Math.min(6, Math.max(1, Math.ceil(dt * 120))), h = dt / n; V._thr = I.thr; V._st = I.steer;
  if (!rfRun(V, dt, I)) /* (12zzk) REAL FLIPS: loose in the air, on its side, on its roof */ for (let s = 0; s < n; s++) { vehFrame(V); let fy = 0, tp = 0, tr = 0, hits = 0;
    for (const W of V.wheels) { const m = vehLocal(V, W.lx, V.mountY, W.lz, _vhA), gh = floorBelow(m.x, m.z, m.y + .3), len = m.y - (gh + V.wR), droop = V.rest + V.travel * .5;
      W.hit = len < droop; W.h = gh; W.load = 0;   /* (pass 2) TOUCHING = the tyre within its droop; it only GRIPS / drives by its spring's load (a hanging wheel no longer grips) */
      if (W.hit) { const comp = clamp(V.rest - len, -V.travel * .5, V.travel), vs = (len - (W.lenPrev ?? len)) / h; let F = V.k * comp - (vs < 0 ? V.c : V.cR) * vs; if (len < .02) F += Math.min(.3, .02 - len) * 700; F = clamp(F, 0, 300);
        fy += F; tp += F * W.lz; tr += F * W.lx; W.load = F; if (F > .5) hits++; W.s = clamp(len, .04, droop); }
      else W.s = Math.min(droop, W.s + 3.5 * h);   /* in the air the wheel droops on its spring, right down */
      W.lenPrev = len; }
    V.vel.y += (fy / V.mass - V.g) * h; if (V.vel.y > 16) V.vel.y = 16; { const kc = carKick(V); if (hits && !(V.hopT > 0) && V.vel.y > kc) V.vel.y = kc; } if (V.hopT > 0) V.hopT -= h;
    if (V.hopLoad > 0) { V.hopLoad -= h; V.vel.y = Math.min(V.vel.y, -(typeof DRV !== 'undefined' ? DRV.hopSink : 3)); if (V.hopLoad <= 0) { V.vel.y = Math.max(V.vel.y, ctrHopV(V, V.hopV)); V.hopT = .4; V.pv -= .3; try { sfxSet('land', .35, 1.25, 1.45); } catch (e) {} } }   /* (2530) THE HOP: the springs load, then fire */
    V.pv += (tp / (V.Ip * V.mass) - V.pv * V.angD) * h; V.rv += (-tr / (V.Ir * V.mass) - V.rv * V.angD) * h;
    const f = _vhB.set(Math.sin(V.yaw), 0, Math.cos(V.yaw)), r = _vhC.set(Math.cos(V.yaw), 0, -Math.sin(V.yaw)); let vf = V.vel.x * f.x + V.vel.z * f.z, vl = V.vel.x * r.x + V.vel.z * r.z; const g = hits / 4;
    if (hits) { const thr = I.thr, bo = V.boosting; if (thr > .05 || bo) vf += (vf < -.5 ? V.brake : V.acc * (bo ? V.boostAcc : 1) * (typeof drvAccK === 'function' ? drvAccK(V, vf) : 1)) * Math.max(thr, bo ? 1 : 0) * h * g; else if (thr < -.05) vf += (vf > .5 ? -V.brake : -V.acc * .7) * -thr * h * g; else vf -= Math.sign(vf) * Math.min(Math.abs(vf), V.coast * h * g);
      vf = clamp(vf, Math.min(-V.rev, (V.vfPrev || 0) * (1 - 1.5 * h)), V.top * (bo ? V.boostTop : 1)); if (typeof drvTk === 'function' && drvTk(V, vf, vl, g, h, I)) { vl = V._vl; vf = V._vf; } else vl *= Math.exp(-V.grip * g * h);
      let yrT = I.steer * V.turn * clamp(vf / 6, -1, 1) * (1 - .35 * clamp(Math.abs(vf) / V.top, 0, 1)) + (V._yrA || 0); const arc = V._arcYr !== null && V._arcYr !== undefined; if (arc) yrT = V._arcYr; else if (V._yrCap) yrT = clamp(yrT, -V._yrCap, V._yrCap); V.yr += (yrT - V.yr) * Math.min(1, (arc ? drvBite(V) * Math.max(g, .75) : 7 * g) * h);
      V.rv += -(typeof drvRollA === 'function' ? drvRollA(V.yr * vf) : V.yr * vf) * V.rollTurn * g * 60 * h; V.pv += (vf - (V.vfPrev ?? vf)) / Math.max(h, 1e-4) * V.pitchAcc * g * 60 * h * .05; }
    else { vl *= Math.exp(-V.airGrip * h); V.yr *= Math.exp(-.6 * h); }
    vf = hlRun(V, vf, I.thr, h, hits, f); V.vfPrev = vf; V.vel.x = f.x * vf + r.x * vl; V.vel.z = f.z * vf + r.z * vl; V.yaw += V.yr * h;
    V.pv = clamp(V.pv, -5, 5); V.rv = clamp(V.rv, -5, 5); V.pitch = ajTilt(V, V.pitch + V.pv * h, 1.35, true); V.roll = ajTilt(V, V.roll + V.rv * h, 1.1);
    const sp = Math.hypot(V.vel.x, V.vel.z); V.speed = vf;
    for (const ax of ['x', 'z']) { const d = V.vel[ax] * h; if (!d) continue; V.pos[ax] += d; let hitW = false; for (const [lx, lz] of V.D.probes) { vehLocal(V, lx, .1, lz, _vhA); if (solidAt(_vhA) && !carInside(_vhA, ax, d)) { hitW = true; V.wallN = (V.wallN || 0) + 1; break; } }
      if (hitW && typeof ctcSmash === 'function' && ctcSmash(V, ax, h)) hitW = false;   /* (12zzt) blocks give way in the city */
      if (hitW) { V.pos[ax] -= d; if (Math.abs(V.vel[ax]) > 5) { try { sfxSet('imp_metal', Math.min(.6, Math.abs(V.vel[ax]) * .04), .8, 1); shake = Math.max(shake, Math.min(.2, Math.abs(V.vel[ax]) * .01) * (V.shakeK || 0)); } catch (e) {} } V.vel[ax] *= -.3; } }
    V.pos.y += V.vel.y * h;
    { let top = -1e9; for (const W of V.wheels) top = Math.max(top, W.h); const belly = V.pos.y - .3; if (belly < top + .08) { V.pos.y = top + .38; if (V.vel.y < 0) V.vel.y *= -.15; } }
    if (hits && V.air > .35) { V.stats.landings++; V.stats.maxAir = Math.max(V.stats.maxAir, +V.air.toFixed(2)); try { sfxSet('land', Math.min(.7, .25 + V.air * .22), .7, .85); shake = Math.max(shake, Math.min(.22, V.air * .1) * (V.shakeK || 0)); } catch (e) {} } V.air = hits ? 0 : V.air + h; ctrStep(V, h, hits); }   /* ctrStep: 12zx the air tricks */
  /* the live parts: each wheel on its spring + its spin + the front steer; the arms + coilovers between the body and the hub */
  const st = vehInput(V).steer;
  const L0 = V.mass * V.g / 4;
  for (const W of V.wheels) { W.sq = (W.sq || 0) + (clamp((W.load / L0 - 1.25) * .07, 0, V.squash || 0) - (W.sq || 0)) * Math.min(1, 22 * dt);   /* TYRE SQUASH: a hard landing flattens the tyre (about its hub; the hub drops by as much) */
    W.g.scale.set(1, 1 - W.sq, 1 + W.sq * .6); W.g.position.y = V.mountY - W.s - V.wR * W.sq; W.spin += W.front || !(V.hbOn && V.ride && typeof DRV !== 'undefined' && DRV.ebWhip) ? V.speed * dt / V.wR : 0; /* the e-brake locks the REAR wheels */ W.sp.rotation.x = W.spin; W.g.rotation.y = W.front ? (typeof drvWheelSteer === 'function' ? drvWheelSteer(V, W, st) : st * .45) : 0;
    if (!V.D.rig) vehLeg(V, W); }
  if (V.D.rig) V.D.rig(V, dt); }

/* (2552) THE ROAD KIT'S WALLS stop the buggy too (12z_roads rdWalls knows only the truck + the bike: it drove through the barriers): its 4 corners, the deepest one pushes; true = a touch */
function vehRoadWall(V) { if (typeof rdWallPen !== 'function' || typeof RD === 'undefined' || !RD.on) return false; vehFrame(V); const feet = V.pos.y - (V.rest + V.wR - V.mountY); let best = null; const ex = V.track + V.tyreW / 2, ez = V.base + V.wR, bar = RDCB.on; if (bar && rdCarBar(V, ex, ez, feet)) return true;   /* (12z_roads) the barriers: bounce / launch / pop; what is left = the hills' faces */
  for (const [lx, lz] of [[ex, ez], [-ex, ez], [ex, -ez], [-ex, -ez], ...(bar ? [[0, ez], [0, -ez]] : [])]) { vehLocal(V, lx, 0, lz, _vhA); const w = bar ? rdRelPen(_vhA.x, _vhA.z, feet, .05, true) : rdWallPen(_vhA.x, _vhA.z, feet, .05); if (w && (!best || w.pen > best.pen)) best = w; } if (!best) return false; if (bar) return hlFace(V, best);
  V.pos.x -= best.nx * best.pen; V.pos.z -= best.nz * best.pen; const vn = V.vel.x * best.nx + V.vel.z * best.nz; if (vn > 0) { V.vel.x -= best.nx * vn * 1.2; V.vel.z -= best.nz * vn * 1.2; V.vel.x *= .94; V.vel.z *= .94; if (vn > 4) { try { sfxSet('imp_metal', Math.min(.7, vn * .05), .75, .9); } catch (e) {} } } return true; }
// ---- THE JUMP BUTTON: a tap = a HOP, held = BOOST (its meter drains / refills) + THE KICK; AIR CONTROL; STUCK = a righting push
function vehJumpBtn(V, dt, edge) { const tb = typeof DRVCAM !== 'undefined' && DRVCAM.boost, held = !!keys.Space || tb || (typeof padA !== 'undefined' && !!padA.held);
  if (tb && !V.jArm) { V.jArm = true; V.jT = V.tapT; } if (edge && drvHopWait(V, held)) edge = false; if (drvHopDue(V)) edge = true;
  if (edge) { V.jT = 0; V.jArm = true; }
  if (V.jArm && held) { V.jT += dt; if (V.jT >= V.tapT && !V.boosting && V.bst > .2) { V.boosting = true; vehKick(V); } }
  if (V.jArm && !held) { V.jArm = false; if (V.jT < V.tapT && V.wheels.filter(w => w.hit).length >= 3) { V.stats.hops++; const pre = typeof DRV !== 'undefined' ? DRV.hopPre : 0; if (pre > 0) V.hopLoad = pre; else { V.vel.y = Math.max(V.vel.y, ctrHopV(V, V.hopV)); V.hopT = .35; V.pv -= .3; try { sfxSet('land', .3, 1.3, 1.5); } catch (e) {} } } }
  if (V.boosting && (!held || V.bst <= 0)) V.boosting = false;
  V.bst = clamp(V.bst + (V.boosting ? -V.boostDrain : V.boostFill) * dt, 0, 1);
  for (const f of V.flames) { f.visible = V.boosting; if (V.boosting) f.scale.set(1, .7 + .6 * Math.random(), 1); }
  if (V.boosting && typeof DRV !== 'undefined' && DRV.boostFx > 0) carExhaust(V, .8 * DRV.boostFx); }
function vehKick(V) { V.stats.boosts++; const K = typeof DRV !== 'undefined' ? DRV : { boostKick: 3, boostPunch: 3, boostFx: 1 }, q = k => typeof V[k] === 'number' ? V[k] : K[k]; V.pv += q('boostKick'); const f = _vhA.set(Math.sin(V.yaw), 0, Math.cos(V.yaw)); V.vel.addScaledVector(f, q('boostPunch')); V.fovK = 1;
  try { shake = Math.max(shake, .16 * (V.shakeK || 0)); sfxSet('launch', .5, .9, 1.05); sfxSet('whoosh', .45, .8, .95); } catch (e) {}
  carExhaust(V, 6 * K.boostFx); }
function vehAir(V, dt) { const air = V.wheels.every(w => !w.hit), K = typeof DRV !== 'undefined' ? DRV : null; if (!K || !K.on) return; const q = k => typeof V[k] === 'number' ? V[k] : (K[k] || 0);
  if (air && V.ride && !AIRF.on) { const th = V._thr || 0, st = V._st || 0; V.pv += (-V.pitch * q('airLevel') - V.pv * .9) * dt * 2 - th * q('airPitch') * dt; V.rv += (-V.roll * q('airLevel') - V.rv * .9) * dt * 2 + st * q('airRoll') * dt; }   /* the stick: forward = the nose down, sideways = roll that way */
  if (!air && Math.hypot(V.vel.x, V.vel.z) < 4 && (Math.abs(V.pitch) > .45 || Math.abs(V.roll) > .5)) { V._stuck = (V._stuck || 0) + dt; if (V._stuck > .6) { V.pv += -Math.sign(V.pitch) * Math.min(1, Math.abs(V.pitch)) * K.selfRight * dt; V.rv += -Math.sign(V.roll) * Math.min(1, Math.abs(V.roll)) * K.selfRight * dt; if (V.vel.y < 1.5) V.vel.y += 6 * dt; } } else V._stuck = 0; }
/* the tyres' marks + spray (12z's shared skid buffer + puffs) */
function vehFx(V, dt) { if (typeof drvMark !== 'function') return; const sp = Math.hypot(V.vel.x, V.vel.z), brake = V.ride && (V._thr || 0) < -.5 && V.speed > 6;
  for (const W of V.wheels) { const key = V.id + W.lx + W.lz; if (W.front && !V.hbOn && !(V.sliding && V.slipA > .5)) { drvMark(key, 0, 0, 0, 0, false); continue; }
    vehLocal(V, W.lx, V.mountY, W.lz, _vhA); const surf = drvSurf(_vhA.x, _vhA.z), on = W.hit && (V.slipV > DRV.skidV || (V.hbOn && !W.front) || (brake && !W.front)) && surf !== 'wet';
    drvMark(key, _vhA.x, W.h, _vhA.z, V.tyreW * .8, on, surf); if (!W.front && W.hit) drvFx(key, _vhA.x, W.h, _vhA.z, V.vel.x, V.vel.z, sp, V.slipV || 0, surf, dt, 1.3); } }

// ---- GETTING IN / OUT (the truck's way: the hold; the shared EXIT button + Y hold + double-tap via 05l)
function vehHold(V, P, dt) { const R = pads.R, keyH = !!(keys.KeyG || LOAD.padHold); if (V.keyLock && !keyH) V.keyLock = false;
  const thumb = !V.ride && rideBtnHeld() /* (12zzd) */, held = thumb || (keyH && !V.keyLock), other = (typeof TRK !== 'undefined' && TRK.ride) || (typeof BIKE !== 'undefined' && BIKE.ride) || VEH.list.some(o => o !== V && o.ride);
  V.near = !V.ride && !other && !P.kd && !GF.local && P.grounded && Math.hypot(V.pos.x - P.pos.x, V.pos.z - P.pos.z) < 3.2 && Math.abs(V.pos.y - P.pos.y) < 2.5;
  V.offT = Math.max(0, V.offT - dt);
  if ((V.near || V.ride) && held && !(V.offT > 0)) { V.hold += thumb ? 9 : dt; if (V.hold >= .4) { V.hold = 0; V.armT = R.id !== null ? R.t0 : performance.now(); V.keyLock = keyH; if (V.ride) vehOff(V, P); else vehOn(V, P); } } else V.hold = Math.max(0, V.hold - dt * 4); }
function vehOn(V, P) { if (V.ride || carBusy(V)) return; try { if (typeof camEaseStart === 'function') camEaseStart(camera, 'veh'); } catch (e) {} V.ride = true;   /* (2530) the camera EASES in + out (05l) */ V.near = false; V.camSnap = true; V.camYaw = V.yaw; V.board = { t: 0, from: P.pos.clone() }; V.hol0 = HOL.on; HOL.on = true; try { sfxSet('clang', .3, .8, .9); } catch (e) {} if (typeof rideTapReset === 'function') rideTapReset(); }
function vehOff(V, P) { if (!V.ride) return; try { if (typeof camEaseStart === 'function') camEaseStart(camera, 'veh'); } catch (e) {} V.ride = false; V.offT = .8; V.boosting = false; for (const f of V.flames) f.visible = false; HOL.on = V.hol0; vehFrame(V); const side = V.D.closed ? vehLocal(V, 1, .2, .1, new THREE.Vector3()) : vehLocal(V, V.seatL.x, V.seatL.y + .4, V.seatL.z, new THREE.Vector3()); carLeft(V);   /* she jumps out over her side, from the seat / the door */
  P.pos.set(side.x, Math.max(side.y, floorBelow(side.x, side.z, side.y + 1)) + .05, side.z); P.vel.copy(V.vel).multiplyScalar(.4); P.vel.y = Math.max(P.vel.y, 6); V.board = null; P.vel.x += Math.cos(V.yaw) * 4.2; P.vel.z -= Math.sin(V.yaw) * 4.2; if (V.D.closed) root.visible = true; P.grounded = false; P.air = .01; P.yaw = V.yaw; camYaw = V.yaw;
  try { if (typeof resetOnFoot === 'function') resetOnFoot(P, V.yaw); } catch (e) {} if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); } if (V.fovK) V.fovK = 0; try { sfxSet('whoosh', .35, .9, 1); } catch (e) {} }
function vehPrompt() { if (typeof bkP === 'undefined') return; if (!VEH.pr) { VEH.pr = bkP.cloneNode(true); VEH.pr.id = 'vehprompt'; VEH.pr.style.display = 'none'; document.body.appendChild(VEH.pr); VEH.prf = VEH.pr.querySelector('.hf'); VEH.prt = VEH.pr.querySelector('.t'); }
  const V = VEH.list.find(o => o.near), pr = VEH.pr, R = pads.R; if (!V || selecting) { if (pr.style.display !== 'none') pr.style.display = 'none'; return; }
  if (pr.style.display !== 'flex') pr.style.display = 'flex'; { const sp = typeof ispotXY === 'function' && ISPOT.on ? ispotXY() : [innerWidth * .8, innerHeight * .72]; pr.style.left = sp[0] + 'px'; pr.style.top = sp[1] + 'px'; }   /* (12zzd) a real button at the one fixed spot, never under the thumb */
  if (VEH.prf) VEH.prf.setAttribute('stroke-dashoffset', (402.1 * (1 - clamp(V.hold / .4, 0, 1))).toFixed(1)); if (VEH.prt && VEH.prt.textContent !== 'DRIVE') VEH.prt.textContent = 'DRIVE'; }

// ---- HER, seated in the middle: the hips on the seat, the feet on the pedals, the hands on the wheel (05m's IK); THE CHASE CAM (+ the boost FOV punch)
function vehPose(V) { if (!model || !V.seatL) return; V.root.updateMatrixWorld(true); const q = V.root.quaternion, seat = V.root.localToWorld(_vhA.copy(V.seatL));
  root.position.copy(seat); root.quaternion.copy(q); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const bn = typeof bkBones === 'function' ? bkBones() : null; if (!bn || !bn.hips) { model.position.set(0, -.8, 0); return; }
  bn.hips.getWorldPosition(_vhB); root.position.add(_vhC.copy(seat).sub(_vhB)); root.updateMatrixWorld(true);
  const U = new THREE.Vector3(0, 1, 0).applyQuaternion(q), F = new THREE.Vector3(0, 0, 1).applyQuaternion(q), L = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  const sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean); for (const s of sp) bkRotW(s, new THREE.Quaternion().setFromAxisAngle(L, (.1 + (V.D.prone || 0) /* 12zzzzz_motorbikes */) / sp.length));
  for (const s of [1, -1]) { const Lf = s > 0, ped = V.root.localToWorld(V.pedL[Lf ? 0 : 1].clone()), grip = V.root.localToWorld(V.gripL[Lf ? 0 : 1].clone());
    try { bkIK(Lf ? bn.ul : bn.ur, Lf ? bn.ll : bn.lr, Lf ? bn.fl : bn.fr, ped, F.clone().addScaledVector(U, .6)); bkIK(Lf ? bn.al : bn.ar, Lf ? bn.fal : bn.far, Lf ? bn.hl : bn.hr, grip, U.clone().negate().addScaledVector(L, .5 * s)); } catch (e) {} } }
const VEHSW = { ax: new THREE.Vector3(0, Math.sin(1), Math.cos(1)), q: new THREE.Quaternion() };
function vehWheelTurn(V, dt) { const sw = V.wheelPt; if (!sw) return; const k = typeof DRV !== 'undefined' ? DRV.swTurn : 2.4, a = V.ride ? (V._wd !== undefined && V.drift ? V._wd / Math.max(.1, DRV.steerMax) : typeof DRV !== 'undefined' && DRV.on ? V._stV || 0 : vehInput(V).steer) * k : 0;   /* the steer the frame DROVE with: asked again here, after the ride had eaten the stick, it came back as 0 and the wheel + her hands fluttered */
  sw.rotation.z += (a - sw.rotation.z) * Math.min(1, 14 * dt); VEHSW.q.setFromAxisAngle(VEHSW.ax, clamp(sw.rotation.z, -1.3, 1.3)); for (let i = 0; i < 2; i++) V.gripL[i].copy(V.gripB[i]).sub(V.swC).applyQuaternion(VEHSW.q).add(V.swC); }
function vehCam(V, cam, dt) { V.camYaw += typeof drvCamYaw === 'function' ? drvCamYaw(V, dt, 3.2) : Math.atan2(Math.sin(V.yaw - V.camYaw), Math.cos(V.yaw - V.camYaw)) * (1 - Math.exp(-3.2 * dt)); camYaw = V.camYaw;
  const kP = carPortrait(V), d = (V.camD + Math.abs(V.speed) * V.camSpd) * kP + (V.boostCam || 0) * (V.fovK || 0),   /* (pass 2) THE CAMERA PUSH: it falls back on a boost (no shake) */ fx = Math.sin(V.camYaw), fz = Math.cos(V.camYaw), want = _vhB.set(V.pos.x - fx * d, V.pos.y + V.camH * kP, V.pos.z - fz * d);
  { const fl = floorBelow(want.x, want.z, want.y + 1); if (want.y < fl + 1) want.y = fl + 1; }
  if (V.camSnap) { V.camP.copy(want); V.camSnap = false; } else V.camP.lerp(want, 1 - Math.exp(-5.5 * dt)); cam.position.copy(V.camP); cam.lookAt(V.pos.x + fx * V.camLook, carLookY(V, dt) + .9, V.pos.z + fz * V.camLook); carPorLook(V, cam, kP);
  const K = typeof DRV !== 'undefined' ? DRV : null; V.fovK = Math.max(0, (V.fovK || 0) - dt * (V.boosting ? .6 : 2.2)); if (V.boosting) V.fovK = Math.max(V.fovK, .45);
  if (K && V.fovK > .001) { if (!V.fov0) V.fov0 = cam.fov; cam.fov = V.fov0 + (typeof V.boostFov === 'number' ? V.boostFov : K.boostFov) * V.fovK; cam.updateProjectionMatrix(); } else if (V.fov0) { cam.fov = V.fov0; V.fov0 = 0; cam.updateProjectionMatrix(); } }

// ---- THE FRAME HOOKS: before her movement (chained onto 05mt truckPre: the ride eats the sticks), after the frame (onto truckPost: her seat + the cam)
/* (2530, Colin: 'a SLIDE TACKLE into a car should auto-enter it') her slide into the truck / a VEH vehicle (its footprint + a margin, slow, AHEAD of her slide: 05l rideSlideAhead) gets her in */
function vehSlideIn(P) { if (typeof DRV === 'undefined' || !DRV.slideIn || !(P.slideT > 0) || P.kd || GF.local) return; if ((typeof TRK !== 'undefined' && TRK.ride) || (typeof BIKE !== 'undefined' && BIKE.ride) || VEH.list.some(V => V.ride)) return;
  const C = []; if (typeof TRK !== 'undefined' && TRK.on && TRK.root && TRK.root.visible && !TRK.board && !(TRK.offT > 0)) C.push({ T: TRK, base: TRK.base + 1.2, half: TRK.track + .6, on: () => tkOn(P) }); for (const V of VEH.list) if (V.root && V.root.visible && !(V.offT > 0)) C.push({ T: V, base: V.base + .9, half: V.track + .5, on: () => vehOn(V, P) });
  for (const c of C) { const T = c.T, sp = Math.hypot(T.vel.x, T.vel.z); if (sp > 4 || Math.abs(T.pos.y - P.pos.y) > 2.2) continue; const fx = Math.sin(T.yaw), fz = Math.cos(T.yaw), rx = P.pos.x - T.pos.x, rz = P.pos.z - T.pos.z, u = rx * fx + rz * fz, v = rx * fz - rz * fx;
    if (Math.abs(u) > c.base + .6 || Math.abs(v) > c.half + .6) continue; if (typeof rideSlideAhead === 'function' && !rideSlideAhead(P, T.pos.x, T.pos.z)) continue; VEH.slideIns = (VEH.slideIns || 0) + 1; c.on(); return; } }
function vehPre(P, dt) { if (selecting || GF.local) return; try { vehSlideIn(P); } catch (e) {}
  for (const V of VEH.list) { if (!V.root || !V.root.visible) continue;
    if (V.ride) vehJumpBtn(V, dt, !!input.jump);
    if (V.ride && typeof rideJumpTap === 'function' && rideJumpTap()) { vehOff(V, P); input.jump = false; }
    const I = V.board ? { thr: 0, steer: 0 } : vehInput(V); if (V.ride) { input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = false; input.rollQ = input.swingQ = 0; P.jumpBuf = 0; input.firing = input.downShot = input.fist = false; }
    vehHold(V, P, dt); vehPhys(V, Math.min(dt, 1 / 20), I); vehRoadWall(V); vehAir(V, Math.min(dt, .05)); vehFx(V, Math.min(dt, .05)); vehOrient(V);
    if (V.board && vehBoard(V, P, dt)) continue;
    if (V.ride) { vehLocal(V, V.seatL.x, V.seatL.y + .4, V.seatL.z, _vhA); P.pos.copy(_vhA); P.vel.set(0, 0, 0); P.yaw = V.yaw; P.grounded = true; P.air = 0; P.jumps = 0; P.rollT = 0; P.slideT = 0; } } }
function vehPost(cam, P, dt) { if (selecting) return; vehPrompt(); for (const V of VEH.list) { if (!V.root || !V.root.visible) continue; vehWheelTurn(V, dt); if (!V.ride) continue; if (V.board) { /* mid-hop: her own jump */ } else if (!V.D.closed) vehPose(V); else vehHide(V); if (typeof DBG !== 'undefined' && DBG.camHook) continue; vehCam(V, cam, dt); } }
if (typeof truckPre === 'function') truckPre = (f => function (P, dt) { const r = f.apply(this, arguments); try { vehPre(P, dt); } catch (e) { if (VEH.err++ < 3) console.warn('vehicles', e); } return r; })(truckPre);
if (typeof truckPost === 'function') truckPost = (f => function (cam, P, dt) { const r = f.apply(this, arguments); try { vehPost(cam, P, dt); if (typeof camEaseApply === 'function' && !(typeof DBG !== 'undefined' && DBG.camHook)) { camEaseApply(cam, dt, 'truck'); camEaseApply(cam, dt, 'veh'); } } catch (e) { if (VEH.err++ < 6) console.warn('vehicles post', e); } return r; })(truckPost);
if (typeof rideExitReg === 'function') rideExitReg('vehicles', () => VEH.list.some(V => V.ride), () => { for (const V of VEH.list) if (V.ride) vehOff(V, player); });
/* the drive lot parks it next to the truck (12z drvParkAll calls this) */
/* (12zy) A CLOSED CAR (D.closed): a quick hop through the driver's door (D.door, her left), then she is inside: hidden, no pose, no gun, no head lamps */
function vehBoard(V, P, dt) { const B = V.board, J = .52; B.t += dt; const u = Math.min(1, B.t / J), h = tkSm(Math.min(1, u * 1.15)), d = V.D.closed ? vehLocal(V, ...V.D.door, _vhA) : vehLocal(V, V.seatL.x, V.seatL.y + .4, V.seatL.z, _vhA), yc = Math.max(B.from.y, d.y) + .75;
  P.pos.set(B.from.x + (d.x - B.from.x) * h, (1 - u) * (1 - u) * B.from.y + 2 * u * (1 - u) * yc + u * u * d.y, B.from.z + (d.z - B.from.z) * h); P.vel.set(0, (2 * (1 - u) * (yc - B.from.y) + 2 * u * (d.y - yc)) / J, 0); P.grounded = false; P.air = Math.max(.12, B.t); P.jumpT = B.t;
  const fy = V.yaw - (V.D.closed ? Math.PI / 2 : 0); P.yaw += Math.atan2(Math.sin(fy - P.yaw), Math.cos(fy - P.yaw)) * Math.min(1, 9 * dt); if (u >= 1) { V.board = null; try { sfxSet('clang', .3, .55, .65); sfxSet('land', .3, .6, .7); } catch (e) {} } return true; }
function vehHide(V) { V.root.updateMatrixWorld(true); root.position.copy(V.root.localToWorld(_vhA.copy(V.seatL))); root.quaternion.copy(V.root.quaternion); root.visible = false; for (const g of HLAMPS) g.visible = false; }
function vehParkLot(L) { if (!VEH.on) return; try { const r = typeof DRVPARK !== 'undefined' && DRVPARK.rambler; if (r && VEHD.rambler) vehSpawn('rambler', new THREE.Vector3(L.C.x + r[0], L.Y, L.C.z + r[1]), DRVPARK.yaw || 0); } catch (e) { console.warn('rambler park', e); } try { const q = typeof DRVPARK !== 'undefined' ? DRVPARK.buggy : [-4, -86]; vehSpawn('buggy', new THREE.Vector3(L.C.x + q[0], L.Y, L.C.z + q[1]), (typeof DRVPARK !== 'undefined' && DRVPARK.yaw) || 0);   /* (12z_roads 2532: facing the track gap when it is on) */ } catch (e) { console.warn('buggy park', e); } }

setTimeout(() => { if (window.JAX) window.JAX.veh = { VEH, VEHD, spawn: (id = 'buggy', p, yaw = 0) => vehSpawn(id, p || player.pos.clone().add(new THREE.Vector3(Math.sin(player.yaw) * 5, 0, Math.cos(player.yaw) * 5)), yaw), on: (id = 'buggy') => { const V = VEH.byId[id]; if (V) vehOn(V, player); return !!V; }, off: () => { for (const V of VEH.list) vehOff(V, player); } };
  if (typeof perfRow !== 'function') return;
  for (const id in VEHD) { if (id.startsWith('_')) continue; const D = VEHD[id];
    { const b = document.createElement('button'); b.textContent = D.name + ': SPAWN IN FRONT OF HER'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const P = player; vehSpawn(id, P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 5, 0, Math.cos(P.yaw) * 5)), P.yaw); }); perfRow('VEHICLES', b); }
    const cur = () => VEH.byId[id] || vehTuneLoad(id);
    for (const [lbl, k, st, lo, hi] of D.tune) perfStep(D.name + ' ' + lbl, () => cur()[k], v => { const V = VEH.byId[id]; if (V) { V[k] = v; vehTuneSave(V); } else { try { const s = JSON.parse(localStorage.getItem('jax.veh3.' + id) || '{}'); s[k] = v; localStorage.setItem('jax.veh3.' + id, JSON.stringify(s)); } catch (e) {} } }, st, lo, hi, v => (+v).toFixed(st < .01 ? 4 : st < .1 ? 2 : 1), 'VEHICLES'); } }, 0);
