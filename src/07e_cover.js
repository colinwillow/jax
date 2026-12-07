// ================================================================ SMART AUTO-COVER, NOT STICKY (his: "if you get up close to a half wall your guy just
// naturally ducks down near it, and it's NOT sticky ... he turns his back to the wall and crouches; if you shoot he stands up and shoots over it. Same at a
// corner: back to it, press up on the right stick and he leans around the corner and shoots; let go, back into cover. You can literally just walk away").
// PRESENTATION ONLY: movement is never touched (no snap, no lock, no along-the-wall mode). Each ~.1 s, when he is slow on the ground, short probes against
// the SAME solids the bullets use (cells + STATIC boxes, like wSolid) find a wall face within COVER.near; its height at him decides:
//   LOW    -- the top between COVER.lowMin and COVER.lowMax (a half wall): back to the wall, crouched below the lip (feet kept where the clip put them, knees
//             IK'd); FIRE (P.aimNow / input.firing / a shot just now) = he rises and turns to the aim (the muzzle lifted over the lip: coverMuzzle); released =
//             he ducks back after COVER.hold s. Crouched, his hit volume (covIn) is cut to under the lip: shots over the wall miss him; popped up = full.
//   CORNER -- a full wall with its vertical edge within COVER.edge of him: back to the wall; FIRE = he leans + steps out past the edge (the muzzle pushed past
//             the edge plane), his hit volume with him (exposed); released = back in.
// Hysteresis: a cover needs COVER.enterN probes in a row to start and COVER.exitN without to end. FLOW FIRST: off the ground (jump / jetpack), a slide,
// roll, dodge, flip, melee, wall-run, grind, the bike, a knockdown, running (> COVER.fast x RUN) or moving away from the wall = the pose eases out at once.
// No clip needed: the crouch, the turn and the lean are procedural on the shared rig (wrBones + wrLimb, 07b) -- every hero. Clips that would help: a
// 'cover_low_idle' (back to the wall, crouched, gun across the chest), 'cover_low_pop' (rise + shoulder the gun) and 'cover_lean_L/R' (the peek).
// CAMERA (COVER.cam): a small eased nudge -- over the open shoulder, a little lower in low cover -- added after the chase camera has looked (no rotation:
// it never fights his camera control). Perf PLAYER & MOVES: AUTO COVER ON / OFF, COVER CAMERA ON / OFF. Debug: JAX.cover.
const COVER = { on: (() => { try { return localStorage.getItem('jax.acover') !== '0'; } catch (e) { return true; } })(), cam: (() => { try { return localStorage.getItem('jax.ccam') !== '0'; } catch (e) { return true; } })(),
  near: .7, stay: .25, lowMin: .7, lowMax: 1.5, full: 2.0, edge: .6, fast: .5, away: 1.2, every: .1, enterN: 2, exitN: 2, hold: .35,
  kIn: 10, kOut: 14, kCut: 30, popIn: 18, popOut: 8, leanOut: .3, leanMax: .95, leanRoll: .16, camSide: .32, camDown: .22, camK: 4, camLean: .15,
  kind: null, cand: null, nIn: 0, nOut: 0, t: 0, k: 0, pk: 0, holdT: 0, ck: 0, n: new THREE.Vector3(), tg: new THREE.Vector3(), lip: 0, es: 0, d: 0, drop: 0,
  hx: 0, hz: 0, tall: 1.8, near3: [], stat: '' };
const _cvA = new THREE.Vector3(), _cvB = new THREE.Vector3(), _cvF = [new THREE.Vector3(), new THREE.Vector3()], _cvP = new THREE.Vector3(), _cvR = new THREE.Vector3();
// the bullets' solids near him (cells + STATIC boxes), without the street plane (the probes stay above his feet)
function cvSolid(x, y, z) { if (cellAt(x, y, z)) return true; for (const b of COVER.near3) if (x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z) return true; return false; }
function cvFlowCut(P) { return !P.grounded || P.slideT > 0 || P.rollT > 0 || P.frollT > 0 || P.evadeT > 0 || P.kd || P.aflip || P.mel || P.mwp || P.wr || P.grind || P.down ||
  (typeof BIKE !== 'undefined' && BIKE.ride) || (typeof selecting !== 'undefined' && selecting); }
// one probe pass: the nearest face in 8 directions at waist height, its height at him, and (a full wall) the nearest vertical edge
function cvProbe(P) { const x = P.pos.x, y = P.pos.y, z = P.pos.z, A = COVER; A.near3.length = 0;
  for (const b of STATIC) if (b.max.x > x - 3 && b.min.x < x + 3 && b.max.z > z - 3 && b.min.z < z + 3 && b.max.y > y && b.min.y < y + 2.6) A.near3.push(b);
  let bd = 9, bx = 0, bz = 0; const wy = y + .55, R = A.near + (A.kind ? A.stay : 0);   /* hysteresis: once in, it holds a little further out */
  for (let a = 0; a < 8; a++) { const dx = Math.sin(a * Math.PI / 4), dz = Math.cos(a * Math.PI / 4);
    for (let t = .1; t <= R + .05 && t < bd; t += .05) if (cvSolid(x + dx * t, wy, z + dz * t)) { bd = t; bx = dx; bz = dz; break; } }
  if (bd > R + .05) return null;
  const qx = x + bx * (bd + .08), qz = z + bz * (bd + .08); let h = .4; while (h < A.full + .05 && cvSolid(qx, y + h, qz)) h += .05;
  const c = { kind: null, nx: -bx, nz: -bz, d: bd, lip: h, es: 0, tx: 0, tz: 0 };
  if (h >= A.lowMin && h <= A.lowMax) { c.kind = 'LOW'; return c; }
  if (h < A.full) return null;
  let best = 9; for (const sd of [1, -1]) { const tx = -bz * sd, tz = bx * sd;   /* along the face */
    for (let s = .1; s <= A.edge + .1; s += .05) { if (cvSolid(qx + tx * s, y + 1.2, qz + tz * s)) continue;
      if (s < best && !cvSolid(x + tx * (s + .3), y + 1.2, z + tz * (s + .3)) && !cvSolid(x + bx * (bd + .2) + tx * (s + .35), y + 1.2, z + bz * (bd + .2) + tz * (s + .35))) { best = s; c.tx = tx; c.tz = tz; } break; } }
  if (best > A.edge + .1) return null; c.kind = 'CORNER'; c.es = best; return c; }
// (10 update, after the clips + grIK) detection on its clock, the hysteresis, the pose
function coverTick(P, dt) { const A = COVER; if (!model) return;
  const hv = Math.hypot(P.vel.x, P.vel.z), shoot = !!(P.aimNow || input.firing || P.fireCd > -.25);
  let cut = !A.on || cvFlowCut(P) || hv > A.fast * RUN * (A.kind ? 1.4 : 1);
  if (!cut && A.kind && A.pk < .5 && (P.vel.x * A.n.x + P.vel.z * A.n.z) > A.away) cut = true;   /* walking AWAY from the wall: out at once (not a shot's push while popped out) */
  if (cut) { A.kind = null; A.cand = null; A.nIn = A.nOut = 0; A.t = 0; }
  else if ((A.t -= dt) <= 0) { A.t = A.every; const c = cvProbe(P);
    if (c && (!A.kind || c.kind === A.kind)) { A.nOut = 0; if (!A.kind) { A.nIn = A.cand && A.cand.kind === c.kind ? A.nIn + 1 : 1; A.cand = c; if (A.nIn >= A.enterN) { A.kind = c.kind; A.pk = shoot ? 1 : 0; } } }
    else { A.nIn = 0; A.cand = null; if (A.kind && ++A.nOut >= A.exitN) A.kind = null; }
    if (c && c.kind === A.kind) { A.n.set(c.nx, 0, c.nz); A.tg.set(c.tx, 0, c.tz); A.lip = c.lip; A.es = c.es; A.d = c.d; } }
  A.k = damp(A.k, A.kind ? 1 : 0, A.kind ? A.kIn : cut ? A.kCut : A.kOut, dt); if (A.k < .002) { A.k = 0; A.kind = A.kind || null; }
  A.holdT = shoot ? A.hold : Math.max(0, A.holdT - dt); const pop = shoot || A.holdT > 0 ? 1 : 0; A.pk = damp(A.pk, pop, pop ? A.popIn : A.popOut, dt);
  // the hit volume (covIn): crouched under the lip / leaned out with him
  const kk = A.k * A.k * (3 - 2 * A.k), low = A.lipKind === 'LOW' || A.kind === 'LOW';
  A.tall = A.k > .5 && low ? Math.min(BOTX.tall, A.lip - .06 + (BOTX.tall - A.lip + .06) * A.pk) : BOTX.tall;
  const lean = A.kind === 'CORNER' || A.lipKind === 'CORNER' ? Math.min(A.leanMax, A.es + A.leanOut) * A.pk * kk : 0; A.hx = P.pos.x + A.tg.x * lean; A.hz = P.pos.z + A.tg.z * lean;
  if (A.kind) A.lipKind = A.kind; if (A.k <= 0) A.lipKind = null;
  A.stat = (A.kind || '-') + ' k' + A.k.toFixed(2) + ' pop' + A.pk.toFixed(2) + (A.kind ? ' lip' + A.lip.toFixed(2) + ' d' + A.d.toFixed(2) + (A.kind === 'CORNER' ? ' edge' + A.es.toFixed(2) : '') : '');
  if (kk < .003) return; coverPose(P, kk, lean); }
const _cvQ = new THREE.Quaternion();
function coverPose(P, k, lean) { const A = COVER, B = wrBones(), rc = RECS[charId]; if (!B) return; model.updateMatrixWorld(true);
  // the turn: back to the wall (facing away from it), blended to his aim while he fires
  const away = Math.atan2(A.n.x, A.n.z), tgt = A.pk > .001 ? away + angDelta(P.yaw, away) * A.pk : away;
  B.LeftFoot.getWorldPosition(_cvF[0]); B.RightFoot.getWorldPosition(_cvF[1]);   /* the clip's feet, kept */
  model.rotation.y += angDelta(tgt, P.yaw) * k;
  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
  if (A.lipKind === 'LOW') {   /* the crouch: his head under the lip (A.drop measured standing), out as he pops up */
    if (!A.drop || A.dropFor !== charId) { const hy = rc && rc.head ? rc.head.getWorldPosition(_cvA).y - P.pos.y : 1.5, hip = B.Hips.getWorldPosition(_cvB).y - P.pos.y;
      A.drop = clamp(hy - (A.lip - .12), .18, .48 * hip); A.dropFor = charId; }
    model.position.y -= A.drop * (1 - A.pk) * k; model.updateMatrixWorld(true);
    const fyaw = P.yaw + angDelta(tgt, P.yaw) * k; _cvP.set(Math.sin(fyaw), .15, Math.cos(fyaw));
    wrLimb(B.LeftUpLeg, B.LeftLeg, B.LeftFoot, _cvF[0], _cvP, 1); wrLimb(B.RightUpLeg, B.RightLeg, B.RightFoot, _cvF[1], _cvP, 1); }
  else if (lean > .001) {   /* the corner peek: a step out past the edge + a roll toward it */
    const wx = A.tg.x * lean, wz = A.tg.z * lean; model.position.x += wx * cy - wz * sy; model.position.z += wx * sy + wz * cy;
    const side = Math.sign(A.tg.x * Math.cos(model.rotation.y + P.yaw) - A.tg.z * Math.sin(model.rotation.y + P.yaw)) || 1;   /* + = his left */
    model.rotation.z -= side * A.leanRoll * A.pk * k; }
  model.updateMatrixWorld(true); A.dropFor = A.lipKind === 'LOW' ? A.dropFor : null; if (A.k < .01) A.drop = 0; }
const angDelta = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
// (09 safeMuzzle) the shot clears the cover: over the lip / out past the edge
function coverMuzzle(m) { const A = COVER, P = player; if (A.k < .05 || !A.lipKind) return m;
  if (A.lipKind === 'LOW') { const y = P.pos.y + A.lip + .14; if (m.y < y) m.y = y; }
  else { const ex = P.pos.x + A.tg.x * A.es, ez = P.pos.z + A.tg.z * A.es, s = (m.x - ex) * A.tg.x + (m.z - ez) * A.tg.z; if (s < .22) { m.x += A.tg.x * (.22 - s); m.z += A.tg.z * (.22 - s); } }
  return m; }
// (12 botBullets / 12c drone) is p inside his hit volume -- cut under the lip while crouched, with him when he leans out
function covIn(p) { const P = player, A = COVER, x = A.k > 0 ? A.hx : P.pos.x, z = A.k > 0 ? A.hz : P.pos.z, tall = A.k > 0 ? A.tall : BOTX.tall;
  return p.y > P.pos.y - .05 && p.y < P.pos.y + tall && Math.hypot(p.x - x, p.z - z) < BOTX.r; }
// (10 camera, after the chase cam's lookAt) the eased nudge: translation only, along the camera's own right / up
function coverCam(P, dt) { const A = COVER, want = A.cam && A.lipKind ? A.k : 0; A.ck = damp(A.ck, want, A.camK, dt); if (A.ck < .002) return;
  _cvR.setFromMatrixColumn(camera.matrixWorld, 0); let side = 1, down = A.camDown;
  if (A.lipKind === 'CORNER') { side = Math.sign(_cvR.x * A.tg.x + _cvR.z * A.tg.z) || 1; down = 0; }
  camera.position.addScaledVector(_cvR, side * (A.camSide + (A.lipKind === 'CORNER' ? A.camLean * A.pk : 0)) * A.ck); camera.position.y -= down * (1 - A.pk) * A.ck; camera.updateMatrixWorld(); }
setTimeout(() => {
  if (typeof perfRow === 'function') for (const [key, lsk, lbl] of [['on', 'jax.acover', 'AUTO COVER'], ['cam', 'jax.ccam', 'COVER CAMERA']]) { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + (COVER[key] ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); COVER[key] = !COVER[key]; try { localStorage.setItem(lsk, COVER[key] ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  if (window.JAX) window.JAX.cover = { COVER, probe: () => cvProbe(player), covIn,
    // (headless frames) a half wall + a tall wall with a corner, as STATIC boxes with meshes, beside a spot
    testWalls(x, z) { const mk = (x0, y0, z0, x1, y1, z1, col) => { STATIC.push({ min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), m: null, hw: 1, surf: 'concrete' });
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshStandardMaterial({ color: col, roughness: .85 })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m); };
      mk(x - 2, 0, z + .6, x + 2, 1.1, z + 1.0, 0x8a8494); mk(x + 4, 0, z + .6, x + 7, 3, z + 1.0, 0x6a6478); } };
}, 0);
