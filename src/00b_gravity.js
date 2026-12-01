// ---------------------------------------------------------------- THE GRAVITY FIELD, GF (his, build 224: "this entire game is gonna jump between flat
// worlds, cube worlds, maybe spherical worlds, maybe worlds where the gravity inverts from one plane to another -- it needs to be on a switch and be
// geometrically versatile"). ONE place says which way is UP anywhere in the current world: gravUp(pos) -> a unit vector (+ GF.g, its strength).
// The kinds, on a switch (gravSet, or ?grav=flat|cube|sphere|planes|invert):
//   FLAT   +Y everywhere -- today's game, and the default. In FLAT nothing below runs: gravTick returns at once, so the game is exactly as before.
//   CUBE   a cube planet (centre c, half size h): up = the normal of the face she is over = the axis where (pos - c) sticks out most. Running off an
//          edge the dominant axis flips and up turns 90 deg onto the next face -- "Mario Galaxy, but cubic" (the cube.html prototype's rule).
//   SPHERE up = away from the centre.
//   PLANES two parallel floors (axis, at a and b): up = away from the NEARER one -- walk to the middle and fall to the other side.
//   INVERT one axis, flipped by a switch (GF.inv) -- a trigger or a zone volume flips it.
// UP IS SMOOTHED: GF.up turns toward the field's up at GF.rate, and everything tangent that should keep going -- her velocity, her heading,
// the camera's forward (registered with gravCarry) -- is CARRIED by the same rotation each frame (parallel transport), so a run continues round
// an edge and the camera rolls with her instead of snapping. GF.q = that frame's rotation, GF.frame = a basis with Y = the smoothed up.
// (Step 1 of the plan: the module + the FLAT no-op. Next the player / camera work in this local up frame, then the CUBE ZONE.)
const GF = { kind: 'flat', g: 1, rate: 9, inv: false,
  cube: { c: new THREE.Vector3(0, 0, 0), h: 20 }, sphere: { c: new THREE.Vector3(0, 0, 0) }, planes: { axis: 1, a: 0, b: 40 },
  up: new THREE.Vector3(0, 1, 0), want: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(), frame: new THREE.Quaternion(), carry: [] };
const GRAVKINDS = ['flat', 'cube', 'sphere', 'planes', 'invert'];
const _gv = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gm = new THREE.Matrix4(), _gx = new THREE.Vector3(), _gz = new THREE.Vector3();
// the field's own up at pos (unsmoothed)
function gravUp(pos, out = new THREE.Vector3()) {
  switch (GF.kind) {
    case 'cube': { const d = _gv.subVectors(pos, GF.cube.c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
      if (ax >= ay && ax >= az) return out.set(Math.sign(d.x) || 1, 0, 0); if (ay >= az) return out.set(0, Math.sign(d.y) || 1, 0); return out.set(0, 0, Math.sign(d.z) || 1); }
    case 'sphere': { out.subVectors(pos, GF.sphere.c); return out.lengthSq() > 1e-8 ? out.normalize() : out.set(0, 1, 0); }
    case 'planes': { const P = GF.planes, v = pos.getComponent(P.axis), s = v - P.a < P.b - v ? 1 : -1; return out.set(0, 0, 0).setComponent(P.axis, s); }
    case 'invert': return out.set(0, GF.inv ? -1 : 1, 0);
    default: return out.set(0, 1, 0);
  }
}
// which CUBE face pos is over: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z (the BoxGeometry material order)
function gravFace(pos) { const u = gravUp(pos, _gv); return u.x > .5 ? 0 : u.x < -.5 ? 1 : u.y > .5 ? 2 : u.y < -.5 ? 3 : u.z > .5 ? 4 : 5; }
// a frame (quaternion) whose Y is `up`: for an axis up it is an exact signed permutation of the world axes, so a cell grid stays a cell grid in it
function gravFrame(up, out = new THREE.Quaternion()) {
  _gx.set(1, 0, 0); if (Math.abs(up.x) > .9) _gx.set(0, 0, 1); // a reference axis not along up
  _gz.crossVectors(_gx, up).normalize(); _gx.crossVectors(up, _gz).normalize();
  return out.setFromRotationMatrix(_gm.makeBasis(_gx, up, _gz)); }
// tangent vectors to carry round with the up (her velocity / heading, the camera's forward): gravCarry(v, keepTangent)
function gravCarry(v, tangent = false) { GF.carry.push({ v, tangent }); return v; }
// the switch: gravSet('cube', { c, h }) etc. Snaps the smoothed up to the field at `at` (her position) so a level starts upright.
function gravSet(kind, o = {}, at = null) {
  GF.kind = GRAVKINDS.includes(kind) ? kind : 'flat';
  if (o.c) (GF.kind === 'sphere' ? GF.sphere : GF.cube).c.copy(o.c); if (o.h) GF.cube.h = o.h; if (o.planes) Object.assign(GF.planes, o.planes);
  if (o.inv !== undefined) GF.inv = !!o.inv; if (o.g) GF.g = o.g;
  if (at) gravUp(at, GF.up); else GF.up.set(0, 1, 0);
  GF.want.copy(GF.up); GF.q.identity(); gravFrame(GF.up, GF.frame);
  if (GF.kind !== 'flat') { snapQ(GF.Qd.copy(GF.frame)); GF.Qv.copy(GF.Qd); GF.Qc.copy(GF.Qd); GF.camT = 9; } else { GF.Qd.identity(); GF.Qv.identity(); GFROOT.matrix.identity(); GFROOT.matrixWorldNeedsUpdate = true; }
  if (at) gfL(at, GF.L); GF.lastW.set(0, 0, 0); // (build 262) a deliberate placement is not a teleport
  gfL(camera.position, GF.camP); GF.camQ.copy(GF.Qd).invert().multiply(camera.quaternion); }
// ---- STEP 2 (build 226): HER CONTROLLER IN THE LOCAL UP. The game's own player code (07_player / 10_update: run, jump, flips, dodge, melee,
// weapons, the camera) is written for +Y up. In any other field it runs UNCHANGED in the LOCAL FRAME of where she stands:
//   * GF.Qd -- the DISCRETE frame (for an axis field a signed permutation, exact): local = Qd^-1 (world - c) - (0, h, 0), so the face she is on is
//     the plane y = 0 (the game's own floor) and +Y is its up. Crossing to a new face Qd turns by the same 90 deg as the up (Qd = T Qd): her local
//     velocity, yaw and camera yaw stay exactly as they were -- the parallel transport -- and only her local POSITION is re-expressed.
//   * gravTick (top of update): world -> local for her, the camera back to its local pose; GF.local = true -- the world queries she makes
//     (overlaps, cellAt, groundUnder / floorBelow) map local <-> world while it is on. gravOut (after the camera): back to world, GF.local = false.
//   * THE VIEW: her model (root, under GFROOT) and the camera are drawn through F = T(her world pos) * Qv * T(-her local pos): pivoted on her, with
//     Qv a SMOOTHED copy of Qd -- going over an edge the camera and her body roll round in ~.2 s while the physics turned at once.
// FLAT: Qd = Qv = identity, gravTick / gravOut return at once, GFROOT stays the identity -- the game exactly as before.
Object.assign(GF, { Qd: new THREE.Quaternion(), Qv: new THREE.Quaternion(), local: false, L: new THREE.Vector3(), camP: new THREE.Vector3(), camQ: new THREE.Quaternion(), viewRate: 8 });
const GFROOT = new THREE.Group(); GFROOT.matrixAutoUpdate = false; scene.add(GFROOT); // her body hangs here (identity in FLAT)
const _gw = new THREE.Vector3(), _gw2 = new THREE.Vector3(), _gqi = new THREE.Quaternion(), _gF = new THREE.Matrix4(), _gT = new THREE.Matrix4(), _gs = new THREE.Vector3(1, 1, 1);
const gfH = () => GF.kind === 'cube' ? GF.cube.h : 0, gfC = () => GF.kind === 'cube' ? GF.cube.c : GF.kind === 'sphere' ? GF.sphere.c : _gzero;
const _gzero = new THREE.Vector3();
function gfW(L, out = new THREE.Vector3()) { return out.copy(L).setY(L.y + gfH()).applyQuaternion(GF.Qd).add(gfC()); }        // local point -> world
function gfL(W, out = new THREE.Vector3()) { out.copy(W).sub(gfC()).applyQuaternion(_gqi.copy(GF.Qd).invert()); out.y -= gfH(); return out; } // world -> local
function gravPt(v) { return GF.local ? gfW(v, new THREE.Vector3()) : v; }         // a point she computed, as the world needs it
function gravDir(d) { if (GF.kind !== 'flat') d.applyQuaternion(GF.Qd); return d; } // a direction she computed (local), into the world
function gravDirV(v) { return GF.kind === 'flat' ? v : _gw2.copy(v).applyQuaternion(GF.Qv); } // a world offset that should follow her up (the sun)
function snapQ(q) { _gm.makeRotationFromQuaternion(q); const e = _gm.elements; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] = Math.round(e[i]); return q.setFromRotationMatrix(_gm); }
// the world queries, local while GF.local: a box / point / column goes out to the world and the answer comes back
function gravOverlaps(a, b, c, d, e, f, out, fn) { GF.local = false; GF.noBody = GF.kind === 'cube'; // (build 265) her own planet's body is not a box to her: its face is her floor (y = 0)
  gfW(_gw.set(a, b, c), _gw); gfW(_gw2.set(d, e, f), _gw2);
  fn(Math.min(_gw.x, _gw2.x), Math.min(_gw.y, _gw2.y), Math.min(_gw.z, _gw2.z), Math.max(_gw.x, _gw2.x), Math.max(_gw.y, _gw2.y), Math.max(_gw.z, _gw2.z), out);
  const rd = v => Math.round(v * 1e6) / 1e6; // (build 265) exact: a turned frame left ~1e-14 slivers -- a box 'overlapping' her by nothing
  for (let o = 0; o < out.length; o += 6) { gfL(_gw.set(out[o], out[o + 1], out[o + 2]), _gw); gfL(_gw2.set(out[o + 3], out[o + 4], out[o + 5]), _gw2);
    out[o] = rd(Math.min(_gw.x, _gw2.x)); out[o + 1] = rd(Math.min(_gw.y, _gw2.y)); out[o + 2] = rd(Math.min(_gw.z, _gw2.z)); out[o + 3] = rd(Math.max(_gw.x, _gw2.x)); out[o + 4] = rd(Math.max(_gw.y, _gw2.y)); out[o + 5] = rd(Math.max(_gw.z, _gw2.z)); }
  GF.local = true; GF.noBody = false; return out; }
const _gOV = [];
function gravFloor(x, z, y) { overlaps(x - .02, y - 40, z - .02, x + .02, y + .3, z + .02, _gOV); let top = voxDeep() ? y - 40 : 0; /* (build 252) the voxel planet has no floor at the face (02b) */ for (let o = 0; o < _gOV.length; o += 6) if (_gOV[o + 4] <= y + .3) top = Math.max(top, _gOV[o + 4]); return top; }
function gravCellAt(x, y, z) { gfW(_gw.set(x, y, z), _gw); return cells.get(key(Math.floor(_gw.x / CELL), Math.floor(_gw.y / CELL), Math.floor(_gw.z / CELL))) || voxAt(_gw.x, _gw.y, _gw.z); }
// (build 237, his: "I run over the edge to a new face, stand there... and find myself on the previous side") HYSTERESIS: a CUBE face only hands over
// once the new face's axis leads the current one by GF.hyst m -- right on an edge (standing, landing, a jump) the choice can never flicker back
GF.hyst = .35;
function gravSwitchOk(pos, want, cur) { if (GF.kind !== 'cube') return true; const d = _gw.subVectors(pos, GF.cube.c); return Math.abs(d.dot(want)) > Math.abs(d.dot(cur)) + GF.hyst; }
// top of update(): her (world) state into the local frame of the face she is over
function gravTick(dt, P) {
  if (GF.kind === 'flat') return;
  gravRescue(P, dt);                       // (build 290) the safety net: NaN / far off the planet / lost in the air -> back on her last safe spot
  gravTpCheck(P.pos, 'between frames');   // (build 262) something outside her own movement moved her
  GF.startW.copy(P.pos);
  const wrapped = GF.kind === 'cube' && GF.attach.on && P.grounded ? gravWrap(P) : false; // (build 265) ATTACHED: on the ground the face only changes by an EDGE WRAP
  gravUp(P.pos, GF.want); _gv.set(0, 1, 0).applyQuaternion(GF.Qd);
  if (!wrapped && !(GF.kind === 'cube' && GF.attach.on && P.grounded) && GF.want.dot(_gv) < .5 && gravSwitchOk(P.pos, GF.want, _gv)) { // the field's pick: only in the AIR _gq.setFromUnitVectors(_gv, GF.want); GF.Qd.premultiply(_gq); snapQ(GF.Qd); // over an edge: the frame turns with the up
    // (build 244) THE EDGE LAUNCH: her WORLD velocity is kept through the turn, so the speed she ran OUT over the edge is now speed UP off the new face;
    // it is boosted, and gravity holds off for a beat (graceT) -- she sails up and arcs over onto it
    GF.camFrom.copy(GF.Qc); GF.camT = 0; // (build 245) the camera starts its slow, eased roll from wherever it is
    gravFrameChanged(P);
    const out = P.vel.dot(GF.want); if (GF.launch.on && out > GF.launch.min) { P.vel.addScaledVector(GF.want, out * (GF.launch.boost - 1)); GF.graceT = GF.launch.grace; P.grounded = false; } }
  GF.graceT = Math.max(0, (GF.graceT || 0) - dt);
  const L0 = _gw.copy(GF.L);
  gfL(P.pos, P.pos); P.vel.applyQuaternion(_gqi.copy(GF.Qd).invert());
  if (GF.kind === 'cube' && P.vel.length() > GF.vmax) P.vel.setLength(GF.vmax); // (build 294) a small world caps her speed (stacked boosts / blasts never throw her out of reach)
  const shift = _gw.subVectors(P.pos, L0);                     // (non-zero only when her local position was re-expressed, or the world moved her)
  { camLook.add(shift); camPos.add(shift); if (TPS.look) TPS.look.add(shift); wrCamShift(shift); /* (build 280) the wall-run camera's springs (07b) */ }
  camera.position.copy(GF.camP).add(shift); camera.quaternion.copy(GF.camQ); camera.up.set(0, 1, 0); camera.updateMatrixWorld();
  GF.Qv.slerp(GF.Qd, 1 - Math.exp(-GF.viewRate * dt)); GF.up.set(0, 1, 0).applyQuaternion(GF.Qv);
  gravCamTick(dt, P);
  GF.local = true; GF.dbgL0 = P.pos.toArray().map(v => +v.toFixed(2)); GF.dbgV0 = P.vel.toArray().map(v => +v.toFixed(2)); GF.dbgG0 = P.grounded;
}
// after the camera is placed: her state back to the world; the view (her body + the camera) drawn through F
function gravOut(P) {
  if (GF.kind === 'flat') return;
  GF.L.copy(P.pos); const W = gfW(P.pos, _gw2);
  _gF.makeTranslation(W.x, W.y, W.z).multiply(_gT.makeRotationFromQuaternion(GF.Qv)).multiply(_gT.makeTranslation(-P.pos.x, -P.pos.y, -P.pos.z));
  GFROOT.matrix.copy(_gF); GFROOT.matrixWorldNeedsUpdate = true; GF.pose = false; GFROOT.updateMatrixWorld(true); // (build 240) the pose window closes: the world matrices under it are real again
  GF.camP.copy(camera.position); GF.camQ.copy(camera.quaternion);
  _gF.makeTranslation(W.x, W.y, W.z).multiply(_gT.makeRotationFromQuaternion(GF.Qc)).multiply(_gT.makeTranslation(-P.pos.x, -P.pos.y, -P.pos.z)); // (build 245) the CAMERA's own frame (slower than her body)
  camera.position.applyMatrix4(_gF); camera.quaternion.premultiply(GF.Qc); camera.up.set(0, 1, 0).applyQuaternion(GF.Qc);
  if (GF.lookOk) { const lw = _gw.copy(GF.lookL).sub(P.pos).applyQuaternion(GF.Qd).add(W); camera.lookAt(lw); } // (build 264) it swings + rolls with the slow frame, but AIMS at the true point (the landing)
  GF.lookOk = false; gravPlanetCam(P, W); camera.updateMatrixWorld(); // (build 294) ROBITS' planet camera (below) takes over off the flat world
  P.pos.copy(W); P.vel.applyQuaternion(GF.Qd); GF.local = false;
  { const d = W.distanceTo(GF.startW), v = P.vel.length() * (P.dtLast || .05); if (d > 1 + v * 1.5) { gravTpNote(d, 'in her update (move / collide / hand-over)'); console.warn('TPDBG', JSON.stringify({ L0: GF.dbgL0, V0: GF.dbgV0, g0: GF.dbgG0, L1: GF.L.toArray().map(v => +v.toFixed(2)), g1: P.grounded })); } } // (build 262)
  GF.lastW.copy(W); GF.tpTag = '';
}
// (build 235) HER GEAR + HER EFFECTS off the flat world: the launcher hangs under GFROOT beside her (gravToRoot: a world pose -> GFROOT's space);
// effects she makes from her LOCAL position (landing dust, ground hits) go out through puff while GF.fx is on (gravFx); world-down effects that
// should be HER down (the boot jets, the back jet) turn by the view frame (gravVis).
const _grq = new THREE.Quaternion();
function gravToRoot(p, q) { if (GF.kind === 'flat' || GF.pose) return; if (p) GFROOT.worldToLocal(p); if (q) q.premultiply(_grq.copy(GF.Qv).invert()); }
function gravVis(v) { return GF.kind === 'flat' || GF.pose ? v : v.applyQuaternion(GF.Qv); }
function gravFx(fn) { if (!GF.local) return fn(); GF.fx = true; try { fn(); } finally { GF.fx = false; } }
// (build 238) run fn with HER in her local frame from outside update's local window (input handlers: the RB grenade's aim)
function gravLocalDo(fn) { if (GF.kind === 'flat' || GF.local) return fn(); const P = player, s = _gwS.copy(P.pos); P.pos.copy(GF.L); GF.local = true; try { return fn(); } finally { GF.local = false; P.pos.copy(s); } }
const _gwS = new THREE.Vector3();
// (build 240, his: "the procedural pointing -- gun / torso -- gets messed up from the sides; the lights on my head aim the wrong way") THE POSE WINDOW:
// while her model is posed (update's 'drive the model' .. gravOut) GFROOT is the IDENTITY, so every bone's "world" pose is in her local frame -- the
// same frame as her yaw, her aim point, the camera. The chest twist, the spine pitch, the dual-pistol mirror, the RPG hold, the head lamps (they hang
// under GFROOT) all work as on flat ground; gravOut puts the field's frame back and refreshes every world matrix under it.
function gravPoseIn() { if (GF.kind === 'flat') return; GF.pose = true; GFROOT.matrix.identity(); GFROOT.updateMatrixWorld(true); }
// (build 243, his: "they would fly through the cube -- they didn't think it was a barrier") a HARD PUSH-OUT for anything that flies near the planet:
// a point inside the cube's body (+ m) goes out along its shallowest axis to the surface + m. Returns true when it moved the point.
function gravPushOut(p, m = .5) { if (GF.kind !== 'cube') return false; const c = GF.cube.c, h = GF.cube.h + m, d = _gw.subVectors(p, c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
  if (ax >= h || ay >= h || az >= h) return false;
  if (ax >= ay && ax >= az) p.x = c.x + Math.sign(d.x || 1) * h; else if (ay >= az) p.y = c.y + Math.sign(d.y || 1) * h; else p.z = c.z + Math.sign(d.z || 1) * h; return true; }
// (build 244, his ROBITS: "a low-gravity thing where you'd run and jump off the side of the cube, and because you had a bit of a trajectory outward which
// became upward, it would go really high up in the air -- it was really fun to run off the edge of a cube") GRAVITY PER WORLD + THE EDGE LAUNCH:
// GF.g scales her gravity off the flat world (the CUBE ZONE sets .6), GF.fallK her extra weight falling (the flat world's MV.fallK 1.35 is snappy;
// a planet floats), GF.launch the boost of her outward speed at an edge + the beat before gravity grabs her (graceT). gravMul(k): the multiplier
// the game's own gravity line uses (FLAT: exactly k -- unchanged).
GF.fallK = 1.05; GF.launch = { on: true, boost: 1.15, grace: .12, min: 1 }; // (build 263, his: "way too exaggerated": 1.6 / .3 -> 1.15 / .12)
function gravMul(k) { if (GF.kind === 'flat') return k; if (GF.graceT > 0) return 0; return GF.g * (k > 1 ? GF.fallK : 1); }
// (build 245, his: "a very smooth, slow transition on the camera") THE CAMERA'S FRAME, GF.Qc: its own, slower than her body's (GF.Qv). At a face hand-over
// it rolls from wherever it is to the new face over GF.cam.time s, eased in and out (smootherstep) -- no snap, no lurch; and near an edge it LEADS
// her: within GF.cam.leadR m of the edge she is heading for, it already leans up to GF.cam.lead of the way toward the next face.
Object.assign(GF, { Qc: new THREE.Quaternion(), camFrom: new THREE.Quaternion(), camT: 9, cam: { time: 1.4, lead: .22, leadR: 4 } });
const _gcT = new THREE.Quaternion(), _gcL = new THREE.Quaternion(), _gcU = new THREE.Vector3(), _gcV = new THREE.Vector3();
function gravCamTick(dt, P) {
  _gcT.copy(GF.Qd);
  if (GF.kind === 'cube' && GF.cam.lead > 0) { const d = _gw2.subVectors(gfW(P.pos, _gcV), GF.cube.c); _gcU.set(0, 1, 0).applyQuaternion(GF.Qd);
    let best = null, bv = -1; for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const v = Math.abs(d.x * a[0] + d.y * a[1] + d.z * a[2]); if (Math.abs(_gcU.x * a[0] + _gcU.y * a[1] + _gcU.z * a[2]) > .5) continue; if (v > bv) { bv = v; best = a; } }
    const m = Math.abs(d.dot(_gcU)) - bv, k = Math.max(0, 1 - Math.max(0, m) / GF.cam.leadR); GF.edgeK = k; // (build 264) how near an edge (gravCam reads it)
    if (best && k > 0) { const s = Math.sign(d.x * best[0] + d.y * best[1] + d.z * best[2]) || 1; _gcV.set(best[0] * s, best[1] * s, best[2] * s);
      _gcL.setFromUnitVectors(_gcU, _gcV); _gcL.slerp(_gq.identity(), 1 - GF.cam.lead * k * k * (3 - 2 * k)); _gcT.premultiply(_gcL); } }
  if (GF.camT < GF.cam.time) { GF.camT += dt; const u = Math.min(1, GF.camT / GF.cam.time), e = u * u * u * (u * (u * 6 - 15) + 10); GF.Qc.slerpQuaternions(GF.camFrom, _gcT, e); }
  else GF.Qc.slerp(_gcT, 1 - Math.exp(-5 * dt)); }   // settled: it follows the lead (and her face) softly
// (build 262, his: "when I run over the face sometimes it teleports me back to the initial edge between the two faces") THE TELEPORT LOG: any jump of
// her position > 1 m in one frame (beyond what her speed explains) is counted with its cause -- 'between frames' (a system outside her movement:
// tagged ones set GF.tpTag = 'respawn' / 'hazard' / ...) or 'in her update'. Shown in the perf panel (TELEPORTS n · last cause) and GF.tpLog.
Object.assign(GF, { startW: new THREE.Vector3(), lastW: new THREE.Vector3(), tpN: 0, tpLast: '', tpTag: '', tpLog: [] });
function gravTpNote(d, why) { GF.tpN++; GF.tpLast = why + (GF.tpTag ? ' [' + GF.tpTag + ']' : '') + ' ' + d.toFixed(1) + ' m'; GF.tpLog.push(GF.tpLast); if (GF.tpLog.length > 20) GF.tpLog.shift(); console.warn('TELEPORT', GF.tpLast); }
function gravTpCheck(p, why) { if (GF.lastW.lengthSq() === 0) return; const d = p.distanceTo(GF.lastW); if (d > 1 + player.vel.length() * (player.dtLast || .05) * 1.5) gravTpNote(d, why); }
function gravSnapCheck(P, y0, v0, dt) { const dy = P.pos.y - y0, can = Math.max(Math.abs(v0), Math.abs(P.vel.y)) * dt + .15;
  if (dy < -(can + .3)) { const tag = P.wr ? 'wall run ' + P.wr.kind : P.wrKick ? 'wall kick' : P.slam ? 'slam' : P.kd ? 'knocked' : P.grounded ? 'landed' : 'air';
    gravTpNote(-dy, 'SNAP down (' + tag + ')'); } }
function gravTpPerf() { if (GF.kind === 'flat' && !GF.tpN) return ''; return GF.kind === 'flat' && false ? '' : `<br>TELEPORTS ${GF.tpN}${GF.tpN ? ' · ' + GF.tpLast : ''}`; }
// (build 264, his: "like the automatic camera that goes up in the air when you jump -- it should do that and always look DOWN so you can see the ground,
// the new face and the transition below you; when you go off the edge you can't see where you're going") THE CUBE CAMERA (gravCam, called by the game's
// camera just before it aims, in her local frame): in the AIR it rises (cc.up) and backs off (cc.back) and turns its look toward WHERE SHE WILL LAND --
// her flight stepped through the field (gravLand) onto the cube / a block, often on the next face, below the edge; near an EDGE on foot the same, part
// way (cc.edge), looking down past it. On a face it sits a little higher and looks a little further down than the flat world (cc.base, cc.down).
// All eased (cc.rate); numbers on GF.cc. FLAT: returns at once.
GF.cc = { on: true, base: 1.2, down: .6, up: 3.2, back: 2.5, look: .75, edge: .55, airAfter: .12, rate: 3, landT: 2.5 };
Object.assign(GF, { ccK: 0, ccLand: new THREE.Vector3(), ccHas: false, lookL: new THREE.Vector3(), lookOk: false });
const _glp = new THREE.Vector3(), _glv = new THREE.Vector3(), _glu = new THREE.Vector3(), _glo = new THREE.Vector3();
function gravLand(P, out) { // her ballistic flight (world), stepped .05 s through the field, until it meets the cube's body or a block; out = local point
  gfW(P.pos, _glp); _glv.copy(P.vel).applyQuaternion(GF.Qd); const c = GF.cube.c, h = GF.cube.h;
  for (let t = 0; t < GF.cc.landT; t += .05) { gravUp(_glp, _glu); _glv.addScaledVector(_glu, -GRAV * GF.g * .05); _glp.addScaledVector(_glv, .05);
    _glo.subVectors(_glp, c); const inBody = Math.abs(_glo.x) < h && Math.abs(_glo.y) < h && Math.abs(_glo.z) < h;
    if (inBody || cells.has(key(Math.floor(_glp.x / CELL), Math.floor(_glp.y / CELL), Math.floor(_glp.z / CELL)))) { gfL(_glp, out); return true; } }
  return false; }
function gravCam(camPos, look, dt, P) {
  if (GF.kind === 'flat') return; if (GF.kind !== 'cube' || !GF.cc.on) { GF.lookL.copy(look); GF.lookOk = true; return; } const C = GF.cc;
  // (build 279, his: "AUTO behaviour should only happen in auto mode: the pull-back should NOT happen when you're just jumping on a face, but it CAN
  // happen when you jump over an EDGE") in the air it lifts only when she is going OVER AN EDGE: her predicted landing is off this face (or the face
  // just changed under her); an ordinary jump on a face leaves every camera mode exactly as it is. The higher on-face framing is AUTO's only.
  const air = !P.grounded && P.air > C.airAfter, H = GF.cube.h, land = air && gravLand(P, _glo);
  const overEdge = air && ((land && gravUp(_glp, _glu).dot(_glv.set(0, 1, 0).applyQuaternion(GF.Qd)) < .5) || GF.camT < GF.cam.time); // landing on ANOTHER face
  const want = Math.max(overEdge ? 1 : 0, (GF.edgeK || 0) * C.edge);
  GF.ccK += (want - GF.ccK) * (1 - Math.exp(-C.rate * dt)); const k = GF.ccK * GF.ccK * (3 - 2 * GF.ccK);
  if (overEdge && land) { if (!GF.ccHas) GF.ccLand.copy(_glo); GF.ccLand.lerp(_glo, 1 - Math.exp(-6 * dt)); GF.ccHas = true; } else if (!air) GF.ccHas = false;
  const auto = typeof camMode === 'undefined' || camMode === 'auto';
  _glv.subVectors(camPos, look).setY(0); if (_glv.lengthSq() > 1e-4) _glv.normalize();
  camPos.y += (auto ? C.base : 0) + C.up * k; camPos.addScaledVector(_glv, C.back * k);
  look.y -= (auto ? C.down : 0) + C.down * k;                         // AUTO: a little further down always; every mode: more when lifted over an edge
  if (GF.ccHas) look.lerp(GF.ccLand, C.look * k);                    // and toward where she will come down
  else if (GF.edgeK > 0) look.addScaledVector(_glv, -2 * k).y -= 2 * k; // on foot near an edge: past it, below
  GF.lookL.copy(look); GF.lookOk = true; }
// (build 265, his: "I still get CAUGHT on the edges, TELEPORTED back to the edges... I fought exactly this in ROBITS for days") THE ROBITS EDGE MODEL,
// ported (his robits commits, as the orchestrator described them -- d4ca525 edge wrap, 9477028 attached is a state, d8ca2e5 direction lock,
// 6fa0ef2 ledge-ahead, 39c7b65 no rubber band to the old face, e3bc50e iterated re-snap + velocity carried round):
//   * ATTACHED IS A STATE: while she is on the ground her face is never re-picked from her position (the old dominant-axis + hysteresis test made a
//     dead zone past every edge where she stood on nothing; and running off an edge turned her outward speed into UP -- she launched and came
//     straight back down on the edge line: "teleported back to the edge"). Only a jump (or a fall) releases her to the field's pick.
//   * THE EDGE WRAP: the instant her centre crosses the face's edge line (the face 'runs out' -- our faces are exact planes, so the ledge-ahead
//     test is exact) the frame turns 90 deg over THAT edge, she is put on the new face AT the edge (height snapped, no dead zone) and her velocity
//     is carried round it (parallel transport: she keeps running DOWN the new face, not up off it). Iterated up to 4 times: a CORNER is two wraps.
//   * THE DIRECTION LOCK: the stick held through a wrap keeps meaning the same way (the camera rolls slowly after a wrap) until it is released
//     or moved (gravLock in update, after the wish).
//   * Nothing pulls her back: no recovery aims at the old face; the safe spot only records on the ground; a wrap is never counted as a teleport.
GF.attach = { on: true, maxH: .35, lockDead: .3, lockMove: .35 };
const _gwl = new THREE.Vector3(), _gwe = new THREE.Vector3(), _gwv = new THREE.Vector3();
function gravWrap(P) { const H = GF.cube.h; let n = 0, did = false;
  _gwv.copy(P.vel).applyQuaternion(_gqi.copy(GF.Qd).invert());       // her velocity in the attached frame, before any turn
  while (n++ < 4) { gfL(P.pos, _gwl); if (_gwl.y > GF.attach.maxH) break;
    const ex = Math.abs(_gwl.x) - H, ez = Math.abs(_gwl.z) - H; if (ex <= 1e-4 && ez <= 1e-4) break;
    const ax = ex >= ez ? 'x' : 'z', s = Math.sign(_gwl[ax]) || 1;
    _gwl.y = 0; gfW(_gwl, P.pos);                                      // on the plane, past the edge line by the overshoot
    _gwe.set(0, 0, 0); _gwe[ax] = s; _gwe.applyQuaternion(GF.Qd);      // the next face's normal (world)
    _gv.set(0, 1, 0).applyQuaternion(GF.Qd); _gq.setFromUnitVectors(_gv, _gwe); GF.Qd.premultiply(_gq); snapQ(GF.Qd);
    gfL(P.pos, _gwl); _gwl.y = 0; gfW(_gwl, P.pos); did = true; }    // onto the new face, at the edge
  if (n > 4) { gfL(P.pos, _gwl); if (Math.abs(_gwl.x) - H > 1e-3 || Math.abs(_gwl.z) - H > 1e-3) gravTpNote(0, 'LOOP CAP (edge wrap)'); } // (build 290)
  if (did) { P.vel.copy(_gwv).applyQuaternion(GF.Qd); GF.camFrom.copy(GF.Qc); GF.camT = 0; GF.lockArm = true; GF.graceT = 0; gravFrameChanged(P, 0); GF.startW.copy(P.pos); GF.lastW.set(0, 0, 0); }
  return did; }
function gravLock(wish, mv) { if (GF.kind === 'flat') return;
  if (GF.lockArm) { GF.lockArm = false; GF.lock = mv.lengthSq() > GF.attach.lockDead * GF.attach.lockDead ? { mv: mv.clone(), w: wish.clone() } : null; }
  const L = GF.lock; if (!L) return;
  if (mv.lengthSq() < GF.attach.lockDead * GF.attach.lockDead || mv.distanceTo(L.mv) > GF.attach.lockMove) { GF.lock = null; return; }
  wish.copy(L.w).multiplyScalar(Math.min(1, mv.length() / Math.max(.01, L.mv.length()))); }
// (build 290, his: "it GLITCHED OUT, then I jumped again and FLEW OFF THE MAP and got stuck in an INFINITE LOOP") THE SAFETY NET, every frame off the
// flat world, before anything else: a NaN in her position / velocity / frame, or her farther than GF.net.far x the planet's half size from its centre,
// or in the air for GF.net.airT s while beyond GF.net.lost x -- she is put back on her LAST SAFE SPOT on the planet (or its top face if that is bad)
// with zero velocity and a fresh frame: logged 'RESCUE <cause>' in the TELEPORTS line.
GF.net = { far: 2, airT: 4, lost: 1.6 };
const _gnS = new THREE.Vector3();
function gravRescue(P, dt) { if (GF.kind !== 'cube') return; const c = GF.cube.c, h = GF.cube.h;
  const bad = v => !isFinite(v.x) || !isFinite(v.y) || !isFinite(v.z), d = bad(P.pos) ? Infinity : Math.max(Math.abs(P.pos.x - c.x), Math.abs(P.pos.y - c.y), Math.abs(P.pos.z - c.z));
  GF.airT = P.grounded ? 0 : (GF.airT || 0) + dt;
  const why = bad(P.pos) || bad(P.vel) || !isFinite(GF.Qd.w) ? 'NaN' : d > GF.net.far * h ? 'off the planet' : GF.airT > GF.net.airT && d > GF.net.lost * h ? 'lost in the air' : null;
  if (!why) return;
  const s = P.safe && !bad(P.safe) && Math.max(Math.abs(P.safe.x - c.x), Math.abs(P.safe.y - c.y), Math.abs(P.safe.z - c.z)) < h + 13 ? P.safe : _gnS.copy(c).add(_gw.set(0, h, 0));
  P.pos.copy(s); P.vel.set(0, 0, 0); P.wr = null; P.wrKick = null; P.wrVault = null; P.wrPrime = null; P.kd = null; P.slam = false; GF.airT = 0;
  gravSet('cube', { c, h, g: GF.g }, P.pos); GF.tpTag = 'RESCUE ' + why; gravTpNote(d === Infinity ? 0 : d, 'RESCUE ' + why); }
// (build 291) A FRAME CHANGE ENDS EVERY FRAME-BOUND MOVE: the wall run keeps heights + face normals in her LOCAL frame (the floor she left, the run's
// target height, the face it runs on, the kick's start); turned 90 deg under it they drove her velocity at the wrong axes -- the fling off the map.
// Over an edge (a wrap) or a face hand-over in the air, any wall run / kick / vault / lip is ended and 'the floor she left' re-based.
function gravFrameChanged(P, gndY) { if (P.wr) P.wr = null; P.wrKick = null; P.wrVault = null; P.wrLip = null; P.wrPrime = false; P.wrGnd = null; P.wrUsed = null; P.wrNear = null; /* (build 294) the side-brush intent timer (07b) */ P.gndY = gndY; }
// (build 294, his: "you still just TELEPORT to the new plane" + "base it on the ROBITS planet": tools/ref/robits_cube_ref.js _glFaceCam, the camera he called
// the chef's kiss) THE PLANET CAMERA. The rolling follow camera turned 90 deg with every edge (the frame strip showed it: two frames looking along the
// old face, then the new one) -- that swing is what read as a teleport; her world position never jumps (0.34 m a frame = her speed). ROBITS' camera
// NEVER ROLLS: world up, parked OUTSIDE the planet, its anchor eased round to her angle about the vertical axis; on the side faces it sits at mid
// height out past the edge, on the top it rises to a high look-down (the blend follows her live up, so it glides over the lip), on the bottom it
// mirrors below; it looks at the planet's centre nudged toward her. Eased in over GF.pc.blend s. The stick is read in ITS screen axes (right = the
// camera's right on her face, forward = up x right), so 'up' always walks toward the top of the screen on every face (gravPlanetWish).
// The over-the-shoulder aim camera (TPS) keeps its own view. All numbers on GF.pc.
GF.vmax = 26; GF.pc = { on: true, D: 26, follow: 2.7, look: 3.6, pos: 4.2, blend: .9 };
Object.assign(GF, { pcK: 0, pcEdge: new THREE.Vector3(1, 0, 0), pcLook: new THREE.Vector3(), pcEye: new THREE.Vector3(), pcFrom: new THREE.Vector3(), pcLookFrom: new THREE.Vector3(), pcBlend: 1, pcLive: false, pcR: new THREE.Vector3(1, 0, 0) });
const _gpE = new THREE.Vector3(), _gpL = new THREE.Vector3(), _gpT = new THREE.Vector3(), _gpU = new THREE.Vector3();
const gravPlanetOn = () => GF.kind === 'cube' && GF.pc.on && !(typeof TPS !== 'undefined' && TPS.on) && !(typeof selecting !== 'undefined' && selecting);
function gravPlanetCam(P, W) {
  if (!gravPlanetOn()) { GF.pcLive = false; return; } const C = GF.cube.c, H = GF.cube.h, D = GF.pc.D, dt = P.dtLast || 1 / 60, k = a => 1 - Math.exp(-a * dt);
  if (!GF.pcLive) { GF.pcLive = true; GF.pcBlend = 0; GF.pcFrom.copy(camera.position); camera.getWorldDirection(_gpT); GF.pcLookFrom.copy(camera.position).addScaledVector(_gpT, 20);
    const px = W.x - C.x, pz = W.z - C.z; if (px * px + pz * pz > 1) GF.pcEdge.set(px, 0, pz).normalize(); GF.pcLook.copy(C); }
  { const px = W.x - C.x, pz = W.z - C.z; if (px * px + pz * pz > 4) { _gpT.set(px, 0, pz).normalize(); GF.pcEdge.lerp(_gpT, k(GF.pc.follow)); if (GF.pcEdge.lengthSq() < 1e-4) GF.pcEdge.copy(_gpT); GF.pcEdge.normalize(); } }
  _gpU.set(0, 1, 0).applyQuaternion(GF.Qv); const top = Math.max(0, Math.min(1, (Math.abs(_gpU.y) - .35) / .5)), s = _gpU.y < 0 ? -1 : 1;
  const xz = (H + D * .86) + (D * .45 - (H + D * .86)) * top;
  _gpE.copy(C).addScaledVector(GF.pcEdge, xz); _gpE.y = C.y + (D * .54) + ((s * (H + D * 1.05)) - D * .54) * top;
  const nudge = .35 + .4 * top; _gpL.copy(C).lerp(W, nudge); GF.pcLook.lerp(_gpL, k(GF.pc.look));
  if (GF.pcBlend < 1) { GF.pcBlend = Math.min(1, GF.pcBlend + dt / GF.pc.blend); const e = GF.pcBlend < .5 ? 2 * GF.pcBlend * GF.pcBlend : 1 - Math.pow(-2 * GF.pcBlend + 2, 2) / 2;
    GF.pcEye.lerpVectors(GF.pcFrom, _gpE, e); camera.position.copy(GF.pcEye); camera.up.set(0, 1, 0); camera.lookAt(_gpT.lerpVectors(GF.pcLookFrom, GF.pcLook, e)); }
  else { GF.pcEye.lerp(_gpE, k(GF.pc.pos)); camera.position.copy(GF.pcEye); camera.up.set(0, 1, 0); camera.lookAt(GF.pcLook); }
  camera.updateMatrixWorld(); GF.pcR.setFromMatrixColumn(camera.matrixWorld, 0); }
// the stick in the planet camera's screen axes, onto her face (her local frame): up = toward the top of the screen on every face
function gravPlanetWish(wish, mv) { if (!GF.pcLive || !gravPlanetOn()) return; const L = Math.min(1, Math.hypot(mv.x, mv.y)); if (L < .02) return;
  const N = _gpU.set(0, 1, 0).applyQuaternion(GF.Qd), r = _gpT.copy(GF.pcR).addScaledVector(N, -GF.pcR.dot(N)); if (r.lengthSq() < 1e-5) return; r.normalize();
  const f = _gpE.crossVectors(N, r).normalize(); _gpL.copy(f).multiplyScalar(mv.y).addScaledVector(r, mv.x);
  if (_gpL.lengthSq() < 1e-6) return; _gpL.normalize().multiplyScalar(Math.max(L, wish.length())).applyQuaternion(_gqi.copy(GF.Qd).invert()); _gpL.y = 0; wish.copy(_gpL); }
window.GF = GF; window.gravSet = gravSet; // (debug) the field from the console: gravSet('cube', { c: new THREE.Vector3(...), h }, player.pos)
window.gravDbg = { addCell: (...a) => addCell(...a), cellsDirty: () => cellsDirty(), get CZFR() { return CZFR; } }; // (build 291, debug) blocks from the console / the headless tests
