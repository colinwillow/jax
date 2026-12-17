// ================================================================ ARTICULATE INTERACTIONS 1: REACH AND GRAB (Colin: "hands that really touch the world ... the beauty is in
// how nice they look"). Built ALONE first, enemy-free: ?sb=reach (DEV PLACES: REACH SHELF) -- a shelf unit on a pad in the open sky, items at FLOOR / WAIST / CHEST /
// OVERHEAD, each SHALLOW (front edge) or DEEP (back of the shelf). Walk up, HOLD the interact (the pickup hold: the right thumb held still, G, or gamepad X -- the
// same signals and the same gold ring as the gun pickup, 05g) on the item she is facing:
//   LOOK   her head turns to it first (the eyes lead the body)
//   WALK   she steps to a stand point in front of it (the stick is driven for her: the real walk cycle plays), turns square to the shelf
//   REACH  a BASE CLIP per height band (Mixamo motions off the shared library on Y Bot, retargeted onto her rig at load like every clip, mirrored for the
//          other hand): FLOOR = Unarmed Grab Torch From Floor (a crouch), WAIST = Taking Item, CHEST = Picking Up Object, OVERHEAD = Unarmed Grab Torch From
//          Wall (the stretch) -- only its reach window plays (RCH.band[b].from -> grab), time-scaled to RCH.reachT. ON TOP, eased in through the reach: hand IK
//          to the item (07b wrLimb, the elbow out and down), the hand turned to grip it (floor: from above, palm down; else from its outer side, palm in), the
//          spine LEANS in when the item is deeper than her arm, she rises on her TOES when it is higher. Her arm never cuts her body: the target is held
//          outside a torso capsule (RCH.clear m) and the clearance is MEASURED every reach (JAX.reach.stat().clear: forearm + hand vs her spine axis).
//   GRAB   the fingers close round it (05s ngrip's wrap, either hand) and it parents to her WEAPON BONE (weapon_root_<side>: the rig rule for anything held)
//   PULL   the clip's own pull-back (grab -> to, RCH.pullT), the hand IK carrying it to a hold point before her chest and easing off
//   STOW   it flies to her back (05g pickFly: the back socket), the fingers open, she settles; the item is back on its shelf after RCH.respawn s
// Perf PLAYER & MOVES (REACH ...): ON / OFF, REACH s, PULL s, IK BLEND, LEAN, TIPTOE, FINGERS, HOLD s, HEAD LOOK. Debug: JAX.reach = { RCH, go(i), stat(), items }.
const RCH = { sb: /[?&]sb=reach\b/.test(location.search), on: true, built: false, items: [], cur: null, hold: 0, holdT: .4, armT: 0, reachT: .8, pullT: .7, lookT: .28, stowT: .55,
  ik: 1, lean: 1, tip: 1, crouch: 1, crouchMax: .36, fing: 1, look: 1, clear: .13, walkV: .6, stand: { floor: .34, waist: .27, chest: .24, over: .14 },   /* m from the shelf face to her centre, per band (a deep item: 5 cm closer) */ respawn: 4, loaded: {}, loading: {}, stats: [], err: 0,
  dir: './models/anims/reach/', upOnly: { waist: 1, chest: 1 },   /* the bands whose base clip drives the upper body only (legs stand: no clip step) */
  /* per band: the base clip, the hand it reaches with as authored, and its reach window in CLIP seconds (measured on Y Bot: tools hand height / reach per frame) */
  band: { floor: { file: 'Unarmed_Grab_Torch_From_Floor', hand: 'Left', from: .45, grab: 1.62, to: 2.75 },
    waist: { file: 'Taking_Item', hand: 'Right', from: .8, grab: 1.38, to: 2.1 },
    chest: { file: 'Picking_Up_Object', hand: 'Right', from: .25, grab: 1.45, to: 2.15 },
    over: { file: 'Unarmed_Grab_Torch_From_Wall', hand: 'Left', from: .8, grab: 2.45, to: 3.5 } } };
try { const s = JSON.parse(localStorage.getItem('jax.reach') || '{}'); for (const k of ['on', 'reachT', 'pullT', 'ik', 'lean', 'tip', 'crouch', 'fing', 'holdT', 'look']) if (s[k] != null) RCH[k] = s[k]; } catch (e) {}
function rchSave() { try { const o = {}; for (const k of ['on', 'reachT', 'pullT', 'ik', 'lean', 'tip', 'crouch', 'fing', 'holdT', 'look']) o[k] = RCH[k]; localStorage.setItem('jax.reach', JSON.stringify(o)); } catch (e) {} }
const rchSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _rczA = new THREE.Vector3(), _rczB = new THREE.Vector3(), _rczC = new THREE.Vector3(), _rczD = new THREE.Vector3(), _rczE = new THREE.Vector3(), _rczF = new THREE.Vector3(), _rczG = new THREE.Vector3();
const _rczQ = new THREE.Quaternion(), _rczQ2 = new THREE.Quaternion(), _rczM = new THREE.Matrix4(), _rczM2 = new THREE.Matrix4();
function rchBandOf(y, hipH) { const k = y / Math.max(.5, hipH); return k < .55 ? 'floor' : k < 1.25 ? 'waist' : k < 1.72 ? 'chest' : 'over'; }

// ---- the clips: loaded for a hero the first time she needs them (the sandbox loads them on arrival), retargeted, mirrored for the other hand, split lo / up
async function rchClips(rec) { const id = rec.def.id; if (RCH.loaded[id]) return true; if (RCH.loading[id]) return RCH.loading[id];
  RCH.loading[id] = (async () => { const cache = rec.rchRt || (rec.rchRt = {});
    for (const [b, B] of Object.entries(RCH.band)) { const g = await gltfLoader.loadAsync(RCH.dir + B.file + '.glb?v=' + BUILD);
      g.scene.traverse(o => { if (/^mixamorig_/.test(o.name)) o.isBone = true; });   /* the library ships the skeleton as plain nodes (no skin): the retarget reads bones */
      const src = g.animations[0]; if (!src) continue; src.name = 'rch_' + b; const c = retargetClips(g.scene, [src], rec.scene, cache)[0]; stripRootXZ(c);
      const other = B.hand === 'Right' ? 'Left' : 'Right', m = stripRootXZ(await mirrorClip(rec.scene, c)); c.name = 'rch_' + b + '_' + B.hand; m.name = 'rch_' + b + '_' + other;
      for (const full of [c, m]) { const half = (keep, tag) => { const h = full.clone(); h.name = full.name + tag; h.tracks = h.tracks.filter(t => keep(LOWER.test(t.name))); return h; };
        const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
        for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
        rec.act[full.name] = pair; rec.W[full.name] = { lo: 0, up: 0 }; (rec.full || (rec.full = {}))[full.name] = full;
        if (RECS[charId] === rec) { act[full.name] = pair; W[full.name] = rec.W[full.name]; } } }
    RCH.loaded[id] = true; return true; })().catch(e => { console.warn('reach clips', e); RCH.loading[id] = null; return false; });
  return RCH.loading[id]; }

// ---- her bones (per hero, cached)
function rchBones(rec) { if (rec.rchB !== undefined) return rec.rchB; const f = re => { let r = null; rec.scene.traverse(o => { if (!r && o.isBone && re.test(o.name)) r = o; }); return r; };
  const B = { hips: f(/Hips$/), sp: f(/Spine$/), sp1: f(/Spine1$/), sp2: f(/Spine2$/), neck: f(/Neck$/), head: f(/Head$/) };
  for (const s of ['Left', 'Right']) { const F = {}; rec.scene.traverse(o => { if (!o.isBone) return; const m = o.name.match(new RegExp(s + 'Hand(Thumb|Index|Middle|Ring|Pinky)?(\\d)?$')); if (m && !F[(m[1] || 'Hand') + (m[2] || '')]) F[(m[1] || 'Hand') + (m[2] || '')] = o; });
    const ch = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map(n => [1, 2, 3, 4].map(i => F[n + i]).filter(Boolean)).filter(c => c.length >= 2);
    B[s] = { arm: f(new RegExp(s + 'Arm$')), fore: f(new RegExp(s + 'ForeArm$')), hand: F.Hand, i1: F.Index1, m1: F.Middle1, p1: F.Pinky1 || F.Ring1, ch, wroot: f(new RegExp('weapon_root_' + s.toLowerCase() + '$')), foot: f(new RegExp(s + 'Foot$')) }; }
  rec.rchB = B.hips && B.sp2 && B.head && B.Right.arm && B.Right.hand && B.Right.m1 && B.Left.arm && B.Left.hand && B.Left.m1 ? B : null; return rec.rchB; }

// ---- the sandbox: a pad in the sky (enemy-free, out of the city), the shelf unit facing her start, eight items
function rchBuild() { RCH.built = true; const P = player;
  const Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 60, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(-f.z, 0, f.x), c = P.pos.clone().addScaledVector(f, 4).setY(Y), S = 22, T = 1;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: tex, roughness: .7, metalness: .35 })); pad.position.set(c.x, Y - T / 2, c.z); pad.rotation.y = P.yaw; pad.receiveShadow = true; scene.add(pad);
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - T, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m: pad, surf: 'metal' });
  /* the shelf: W wide, D deep, its face toward her; planks at the four bands (+ the floor tray), steel uprights, a back panel */
  const W = 2.6, D = .62, sc = c.clone().addScaledVector(f, 3.2), face = f.clone().negate(), G = new THREE.Group(); G.position.copy(sc); G.rotation.y = Math.atan2(face.x, face.z); scene.add(G);
  const steel = new THREE.MeshStandardMaterial({ color: 0x4a4656, roughness: .45, metalness: .7 }), plank = new THREE.MeshStandardMaterial({ color: 0x8a7f96, map: tex, roughness: .6, metalness: .4 }), back = new THREE.MeshStandardMaterial({ color: 0x2e2a36, roughness: .8, metalness: .2 });
  const levels = [.06, .92, 1.36, 1.7]; for (const y of [...levels, 2.42]) { const p = new THREE.Mesh(new THREE.BoxGeometry(W, .05, D), plank); p.position.set(0, y - .025, -D / 2); p.castShadow = p.receiveShadow = true; G.add(p); }
  for (const x of [-W / 2, W / 2]) for (const z of [-.02, -D + .02]) { const u = new THREE.Mesh(new THREE.BoxGeometry(.05, 2.46, .05), steel); u.position.set(x, 1.23, z); u.castShadow = true; G.add(u); }
  { const b = new THREE.Mesh(new THREE.BoxGeometry(W, 2.44, .03), back); b.position.set(0, 1.22, -D + .01); b.receiveShadow = true; G.add(b); }
  /* the shelf body is solid (she can't walk into it): one STATIC box round it */
  /* the solid part starts RCH.inset m behind the face: her collider (a body radius) lets her stand right at the planks, as a person does */
  G.updateMatrixWorld(true); { const bb = new THREE.Box3().setFromObject(G), ins = .32; if (Math.abs(face.x) > Math.abs(face.z)) { if (face.x > 0) bb.max.x -= ins; else bb.min.x += ins; } else { if (face.z > 0) bb.max.z -= ins; else bb.min.z += ins; } STATIC.push({ min: bb.min.clone(), max: bb.max.clone(), m: G, surf: 'metal' }); }
  /* the items: [level, x along the shelf (her right +), depth (0 = the front edge .. 1 = the back), kind] */
  const ITEMS = [[0, -.8, .15, 'can'], [0, .55, .52, 'box'], [1, -.55, .12, 'bottle'], [1, .7, .5, 'cube'], [2, -.25, .15, 'can'], [2, .95, .52, 'bottle'], [3, -.9, .05, 'cube'], [3, .4, .3, 'can']];
  for (const [lv, x, dep, kind] of ITEMS) { const m = rchItemMesh(kind), y = levels[lv]; m.position.set(-x, y + m.userData.h / 2, -.06 - dep * (D - .16)); G.add(m); /* (the group faces her: its +x is her LEFT) */
    m.updateMatrixWorld(true); const it = { m, kind, lv, home: m.position.clone(), G, R: m.userData.r, h: m.userData.h, gone: 0, deep: dep > .5 }; RCH.items.push(it); }
  RCH.shelf = { G, face, f, r, W, D, sc };
  P.pos.copy(c).addScaledVector(f, -2.2); P.pos.y = Y + .2; P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; RCH.pad = { Y, home: P.pos.clone(), yaw: P.yaw, hold: 3 };
  const rec = RECS[charId]; if (rec) rchClips(rec);
  try { lootToast('REACH SHELF: WALK UP TO AN ITEM, HOLD INTERACT', 0x9af0ff); } catch (e) {} }
function rchItemMesh(kind) { const g = new THREE.Group(); let h = .14, r = .045;
  if (kind === 'can') { const body = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .14, 20), new THREE.MeshStandardMaterial({ color: 0xd8486a, roughness: .35, metalness: .6 })); g.add(body);
    for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.CylinderGeometry(.043, .043, .012, 20), new THREE.MeshStandardMaterial({ color: 0xc8ccd8, roughness: .25, metalness: .9 })); rim.position.y = s * .066; g.add(rim); } }
  else if (kind === 'bottle') { h = .24; r = .04; const body = new THREE.Mesh(new THREE.CylinderGeometry(.04, .042, .17, 18), new THREE.MeshStandardMaterial({ color: 0x3ab89a, roughness: .15, metalness: .1, transparent: true, opacity: .85 })); body.position.y = -.035; g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.016, .036, .07, 16), body.material); neck.position.y = .085; g.add(neck); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .02, 12), new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: .4, metalness: .5 })); cap.position.y = .125; g.add(cap); }
  else if (kind === 'cube') { h = .11; r = .055; const body = new THREE.Mesh(new THREE.BoxGeometry(.11, .11, .11), new THREE.MeshStandardMaterial({ color: 0x5a6cff, roughness: .3, metalness: .55 })); g.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(.114, .02, .114), new THREE.MeshStandardMaterial({ color: 0x9af0ff, roughness: .3, metalness: .2, emissive: 0x2a8090, emissiveIntensity: .6 })); g.add(band); }
  else { h = .12; r = .06; const body = new THREE.Mesh(new THREE.BoxGeometry(.17, .12, .11), new THREE.MeshStandardMaterial({ color: 0xc89a4a, roughness: .7, metalness: .05 })); g.add(body);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(.172, .02, .112), new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: .8 })); tape.position.y = .03; g.add(tape); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData.h = h; g.userData.r = r; return g; }

// ---- which item: the one she faces, within reach of a few steps
function rchPick() { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let best = null, bs = 1e9;
  for (const it of RCH.items) { if (it.gone > 0 || !it.m.parent) continue; it.m.getWorldPosition(_rczA); const dx = _rczA.x - P.pos.x, dz = _rczA.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 3.2) continue;
    const cs = (dx * fx + dz * fz) / Math.max(1e-3, d); if (cs < .55) continue; const s = d * (1.6 - cs) + Math.abs(_rczA.y - (P.pos.y + 1.1)) * .15; if (s < bs) { bs = s; best = it; } }
  return best; }
// ---- start a reach on item `it`: the stand point, the hand, the band, the clip
function rchGo(it) { const P = player, rec = RECS[charId], S = RCH.shelf; if (!it || !S || !rec || P.rch || !RCH.loaded[rec.def.id]) return false; const Bn = rchBones(rec); if (!Bn) return false;
  it.m.getWorldPosition(_rczA); const hipH = (rec.hipH0 || (rec.hipH0 = (() => { rec.scene.updateMatrixWorld(true); const v = Bn.hips.getWorldPosition(new THREE.Vector3()); const m = rec.scene.getWorldPosition(new THREE.Vector3()); return Math.max(.6, v.y - m.y); })()));
  const band = rchBandOf(_rczA.y - (RCH.pad ? RCH.pad.Y : P.pos.y), hipH), side = ((_rczA.x - S.sc.x) * S.r.x + (_rczA.z - S.sc.z) * S.r.z) >= 0 ? 'Right' : 'Left', sd = side === 'Right' ? 1 : -1;
  /* the stand point: square to the shelf, RCH.standD back from its face, her reaching shoulder lined up with the item */
  const faceD = ((_rczA.x - S.sc.x) * S.f.x + (_rczA.z - S.sc.z) * S.f.z), front = S.sc.clone().addScaledVector(S.face, RCH.stand[band] - (it.deep ? .05 : 0)), along = (_rczA.x - S.sc.x) * S.r.x + (_rczA.z - S.sc.z) * S.r.z;
  const stand = front.addScaledVector(S.r, along - sd * .17); stand.y = P.pos.y;
  P.rch = { it, band, side, B: RCH.band[band], clip: null, ph: 'look', t: 0, ct: 0, stand, yaw: Math.atan2(-S.face.x, -S.face.z), w: 0, fk: 0, lk: 0, lean: 0, tip: 0, clear: 9, grabbed: false, faceD };
  if (RCH.hol0 == null) RCH.hol0 = HOL.on; HOL.on = true;   /* the guns holster for the reach (ARTICULATE 2 makes it a real put-away) */
  try { sfxSet('ui', .3, 1.2, 1.3); } catch (e) {} return true; }
// ---- the stick, driven for her while she walks to the stand point; every other verb is held off through the move (10 calls it after readInput)
function rchPre(P, dt) { const R = P.rch; if (!R) return; input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = false;
  if (R.ph === 'walk') { const dx = R.stand.x - P.pos.x, dz = R.stand.z - P.pos.z, d = Math.hypot(dx, dz); if (d < .06) { input.move.set(0, 0); return; }
    const k = RCH.walkV * Math.min(1, d / .35 + .25), ux = dx / d, uz = dz / d; input.move.set((ux * camR.x + uz * camR.z) * k, (ux * camF.x + uz * camF.z) * k); }
  else input.move.set(0, 0); }
// ---- the state machine (end of the update)
function rchTick(dt) { const P = player; if (RCH.sb && !RCH.built && model && !selecting) rchBuild(); if (!RCH.built || selecting) return;
  if (RCH.pad) { const D = RCH.pad; D.hold -= dt; if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 20) { P.pos.copy(D.home); P.vel.set(0, 0, 0); P.yaw = D.yaw; P.safe = D.home.clone(); P.grounded = true; } }
  { const rec = RECS[charId]; if (rec && !RCH.loaded[rec.def.id]) rchClips(rec); }
  for (const it of RCH.items) if (it.gone > 0 && (it.gone -= dt) <= 0) { it.gone = 0; it.m.position.copy(it.home); it.m.rotation.set(0, 0, 0); it.m.scale.setScalar(1); it.G.add(it.m); }
  const R = P.rch;
  if (!R) { if (!RCH.on) return; const best = P.grounded && !P.mel && !P.kd ? rchPick() : null; RCH.near = best;
    for (const it of RCH.items) it.m.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { if (!o.userData.e0) o.userData.e0 = [o.material.emissive.getHex(), o.material.emissiveIntensity]; const on = it === best; o.material.emissive.setHex(on ? 0xffc23a : o.userData.e0[0]); o.material.emissiveIntensity = on ? .35 + .25 * Math.sin(clock * 7) : o.userData.e0[1]; } });
    const Rp = pads.R, thumb = Rp.id !== null && !Rp.pend && Rp.trav < .35 && Rp.t0 > RCH.armT, held = !!best && (thumb || keys.KeyG || LOAD.padHold);
    if (held) { RCH.hold += dt; if (RCH.hold >= RCH.holdT) { RCH.hold = 0; RCH.armT = Rp.id !== null ? Rp.t0 : RCH.armT; rchGo(best); } } else RCH.hold = Math.max(0, RCH.hold - dt * 4);
    if (best && !LOAD.near) { LOAD.hold = RCH.hold / RCH.holdT * LOAD.holdT; try { eqPromptTick({ sub: 'grab' }); } catch (e) {} } return; }
  R.t += RCH.freeze ? 0 : dt; const B = R.B;
  if (RCH.hol0 != null) HOL.on = true;   /* held through the whole move (other systems restore their own) */
  if (R.ph === 'look') { R.lk = rchSm(R.t / RCH.lookT); if (R.t >= RCH.lookT) { R.ph = 'walk'; R.t = 0; } }
  else if (R.ph === 'walk') { const d = Math.hypot(R.stand.x - P.pos.x, R.stand.z - P.pos.z); if (d < .07 || R.t > 6) { R.ph = 'turn'; R.t = 0; R.yaw0 = P.yaw; R.miss = +d.toFixed(2); } }
  else if (R.ph === 'turn') { const u = rchSm(R.t / .22); let a = R.yaw - R.yaw0; a = Math.atan2(Math.sin(a), Math.cos(a)); P.yaw = R.yaw0 + a * u; if (R.t >= .22) { P.yaw = R.yaw; R.ph = 'reach'; R.t = 0; R.clip = 'rch_' + R.band + '_' + R.side; } }
  else if (R.ph === 'reach') { P.yaw = R.yaw; const u = Math.min(1, R.t / RCH.reachT); R.ct = B.from + (B.grab - B.from) * u; R.w = rchSm((u - .2) / .8); R.fk = rchSm((u - .78) / .22); R.lk = 1;
    if (u >= 1) { R.ph = 'pull'; R.t = 0; rchGrab(R); } }
  else if (R.ph === 'pull') { P.yaw = R.yaw; const v = Math.min(1, R.t / RCH.pullT); R.ct = B.grab + (B.to - B.grab) * v; R.w = 1; R.fk = 1; R.lk = 1 - rchSm((v - .6) / .4) * .7;
    if (v >= 1) { R.ph = 'stow'; R.t = 0; rchStow(R); } }
  else if (R.ph === 'stow') { const u = Math.min(1, R.t / RCH.stowT); R.fk = 1 - rchSm(u / .5); R.w = 1 - rchSm(u / .7); R.lk = (1 - u) * .3; if (u >= .6) R.clip = null;
    if (u >= 1) { RCH.stats.push({ band: R.band, side: R.side, clearAt: R.clearAt, standMiss: R.miss, arm: R.arm, need0: R.need0, crouch: +((R.crMax || 0) * 100).toFixed(1), deep: R.it.deep, clear: +(R.clear * 100).toFixed(1), reachErr: R.err != null ? +(R.err * 100).toFixed(1) : null, lean: +(R.leanMax || 0).toFixed(1), tip: +((R.tipMax || 0) * 100).toFixed(1) });
      P.rch = null; if (RCH.hol0 != null) { HOL.on = RCH.hol0; RCH.hol0 = null; } } } }
// the grab: the item onto her weapon bone (keeps its world pose), a small click + buzz
function rchGrab(R) { const rec = RECS[charId], Bn = rec && rchBones(rec); if (!Bn) return; const H = Bn[R.side], par = H.wroot || H.hand; par.attach(R.it.m); R.grabbed = true; R.it.gone = 999;
  try { sfxSet('clang', .22, 1.6, 1.8); haptic(12); } catch (e) {} }
function rchStow(R) { const m = R.it.m; scene.attach(m); try { pickFly(m, pfSock.back, () => { R.it.gone = RCH.respawn; try { lootToast('+ ' + R.it.kind.toUpperCase(), 0x9af0ff); } catch (e) {} }, { shrink: .4, flips: 0, h: .35, T: .42, col: 0x9af0ff }); } catch (e) { R.it.gone = RCH.respawn; } }

// ---- THE POSE (10: after the arm layers, before the guns are placed): lean, tiptoe, head look, hand IK + its turn
function reachPose(dt) { const P = player, R = P.rch; if (!R || !model || selecting) return; const rec = RECS[charId], Bn = rec && rchBones(rec); if (!Bn) return; model.updateMatrixWorld(true);
  const it = R.it; it.m.getWorldPosition(_rczA); const C = _rczA.clone(), up = _rczB.set(0, 1, 0), fw = _rczC.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rt = _rczD.crossVectors(fw, up).normalize();   /* rt = her RIGHT */
  const H = Bn[R.side], sd = R.side === 'Right' ? 1 : -1;
  /* the head looks first: neck 40 % / head 60 % of the turn onto the item, capped (the item in hand while she pulls it in) */
  if (R.lk > .005 && RCH.look) { Bn.head.getWorldPosition(_rczE); const want = (R.grabbed ? H.hand.getWorldPosition(_rczF) : C.clone()).sub(_rczE).normalize(); const qh = Bn.head.getWorldQuaternion(new THREE.Quaternion()), rq = rec.restMQ && rec.restMQ.get(Bn.head.name);
    const mq = model.getWorldQuaternion(new THREE.Quaternion()), cur = fw.clone(); if (rq) { const D = mq.clone().invert().multiply(qh).multiply(rq.clone().invert()); cur.set(0, 0, 1).applyQuaternion(D).applyQuaternion(mq); }   /* her face's forward now: the bind forward (+Z) through the head's turn off its rest */
    const ang = Math.min(cur.angleTo(want), 1.3); if (ang > .01) { const ax = new THREE.Vector3().crossVectors(cur, want).normalize(), k = R.lk * RCH.look; rchRotW(Bn.neck || Bn.head, ax, ang * .4 * k); rchRotW(Bn.head, ax, ang * .6 * k); } }
  if (R.w < .002) { rchMeasure(R, rec, Bn); return; } const w = R.w * RCH.ik;
  /* the grip point (wrist target) and the hand's wanted frame: x = the fingers, n = out of the palm toward the item */
  const L = H.hand.getWorldPosition(_rczE).distanceTo(H.m1.getWorldPosition(_rczF)) || .08, low = R.band === 'floor';
  H.arm.getWorldPosition(_rczE); const sh = _rczE.clone(); const toI = C.clone().sub(sh); const xD = low ? fw.clone().multiplyScalar(.55).addScaledVector(up, -.8).normalize() : toI.clone().setY(toI.y * .5).normalize();
  const nD = low ? up.clone().negate() : rt.clone().multiplyScalar(-sd); nD.addScaledVector(xD, -nD.dot(xD)).normalize();
  const tgt = R.grabbed ? rchHoldPt(Bn, fw, rt, up, sd) : C.clone().addScaledVector(nD, -(it.R + .012)).addScaledVector(xD, -.52 * L);
  const reach = (H.arm.getWorldPosition(_rczF).distanceTo(H.fore.getWorldPosition(_rczG)) + H.fore.getWorldPosition(_rczF).distanceTo(H.hand.getWorldPosition(_rczG))) * .97;
  if (R.arm == null) { R.arm = +reach.toFixed(3); R.need0 = +(sh.distanceTo(tgt) - reach).toFixed(3); }
  /* CROUCH: a target well below her shoulder drops her hips (up to RCH.crouchMax m) with both feet held where they stand (two-bone leg IK, knees forward) */
  { const dv = !R.grabbed ? (sh.y - tgt.y) - reach * .72 : 0, want = dv > 0 && RCH.crouch ? Math.min(RCH.crouchMax, dv * .85) * RCH.crouch : 0; R.cr = damp(R.cr || 0, want, 28, dt); R.crMax = Math.max(R.crMax || 0, R.cr);
    if (R.cr * w > .004) { const wb = wrBones(); if (wb) { const ft = {}, fq = {}; for (const s2 of ['Left', 'Right']) { ft[s2] = wb[s2 + 'Foot'].getWorldPosition(new THREE.Vector3()); fq[s2] = wb[s2 + 'Foot'].getWorldQuaternion(new THREE.Quaternion()); }
      model.position.y -= R.cr * w; model.updateMatrixWorld(true);
      for (const s2 of ['Left', 'Right']) { const ss = s2 === 'Right' ? 1 : -1, kp = fw.clone().addScaledVector(rt, ss * .25).normalize(); wrLimb(wb[s2 + 'UpLeg'], wb[s2 + 'Leg'], wb[s2 + 'Foot'], ft[s2], kp, 1);
        const pq = wb[s2 + 'Foot'].parent.getWorldQuaternion(new THREE.Quaternion()).invert(); wb[s2 + 'Foot'].quaternion.copy(pq.multiply(fq[s2])); wb[s2 + 'Foot'].updateMatrixWorld(true); }
      H.arm.getWorldPosition(sh); } } }
  /* LEAN: what is still past her reach pulls the chest in (pitch about her right axis): up to 45 deg low / deep, 30 deg level */
  if (!R.grabbed) { const need = sh.distanceTo(tgt) - reach, cap = tgt.y < sh.y - .15 ? .8 : tgt.y < sh.y + .25 ? .52 : 0, ang = need > 0 && RCH.lean && cap > 0 ? Math.min(cap, Math.asin(Math.min(1, need / .5))) * RCH.lean : 0; R.lean = damp(R.lean, ang, 28, dt); R.leanMax = Math.max(R.leanMax || 0, R.lean * 57.3); }
  else R.lean = damp(R.lean, 0, 6, dt);
  if (R.lean > .002) { const k = w, a = R.lean * k, dirY = tgt.y < sh.y ? 1 : .35; for (const [bn, s] of [[Bn.sp, .3], [Bn.sp1, .35], [Bn.sp2, .35]]) if (bn) rchRotW(bn, rt, -a * s * dirY); }   /* (about her right axis, negative = forward) */
  /* TIPTOE: an item above her reach lifts her up to 7 cm onto her toes */
  H.arm.getWorldPosition(_rczE); { const need = !R.grabbed && RCH.tip && tgt.y > _rczE.y + .25 ? Math.min(.07, Math.max(0, _rczE.distanceTo(tgt) - reach)) : 0; R.tip = damp(R.tip, need, 10, dt); R.tipMax = Math.max(R.tipMax || 0, R.tip);
    if (R.tip > .002) { model.position.y += R.tip * w; for (const s of ['Left', 'Right']) { const ft = Bn[s].foot; if (ft) rchRotW(ft, rt, -Math.asin(Math.min(.9, R.tip * w / .14))); } model.updateMatrixWorld(true); } }
  /* the torso capsule: the target held out of it (her spine axis, RCH.clear m) */
  Bn.hips.getWorldPosition(_rczE); (Bn.neck || Bn.head).getWorldPosition(_rczF); rchOutCap(tgt, _rczE, _rczF, RCH.clear + .04);
  /* the arm: two-bone IK, the elbow out + down */
  const pole = rt.clone().multiplyScalar(sd * .65).addScaledVector(up, -.6).addScaledVector(fw, -.15).normalize(); wrLimb(H.arm, H.fore, H.hand, tgt, pole, w);
  /* the hand turned onto the wanted frame */
  H.hand.getWorldPosition(_rczE); H.m1.getWorldPosition(_rczF); H.i1.getWorldPosition(_rczG); const p1 = H.p1.getWorldPosition(new THREE.Vector3()); const x0 = _rczF.clone().sub(_rczE).normalize(), n0 = new THREE.Vector3().crossVectors(p1.sub(_rczG), x0).normalize(); if (sd < 0) n0.negate();
  n0.addScaledVector(x0, -n0.dot(x0)).normalize(); const z0 = new THREE.Vector3().crossVectors(x0, n0), z1 = new THREE.Vector3().crossVectors(xD, nD);
  _rczM.makeBasis(x0, n0, z0); _rczM2.makeBasis(xD, nD, z1); const q0 = new THREE.Quaternion().setFromRotationMatrix(_rczM), q1 = new THREE.Quaternion().setFromRotationMatrix(_rczM2), dq = q1.multiply(q0.invert());
  const dw = new THREE.Quaternion().slerp(dq, w), hw = H.hand.getWorldQuaternion(new THREE.Quaternion()).premultiply(dw), pq = H.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); H.hand.quaternion.copy(pq.multiply(hw)).normalize(); H.hand.updateMatrixWorld(true);
  /* MEASURED: the forearm + hand clearance from her torso skin, and how close the wrist came to its target */
  rchMeasure(R, rec, Bn); if (!R.grabbed && R.w > .98) R.err = H.hand.getWorldPosition(new THREE.Vector3()).distanceTo(tgt); }
function rchMeasure(R, rec, Bn) { const H = Bn[R.side], el = H.fore.getWorldPosition(new THREE.Vector3()), hd = H.hand.getWorldPosition(new THREE.Vector3()), T = rchTorso(rec); if (!T) return;
  for (let i = 0; i <= 4; i++) { const c = rchSkinD(T, el.clone().lerp(hd, i / 4)); if (c < R.clear) { R.clear = c; R.clearAt = R.ph + ' ' + (R.t / (R.ph === 'reach' ? RCH.reachT : R.ph === 'pull' ? RCH.pullT : RCH.stowT)).toFixed(2); } } }
/* HER TORSO SKIN, sampled once per hero: the vertices skinned mostly to Hips / Spine / Spine1 / Spine2 (~450 a bone), each kept in its bone's bind frame. A point's
   clearance = its distance to the nearest of them, NEGATIVE when it is inside her (nearer the bone's axis than that skin point) -- the arm-through-body check, measured */
function rchTorso(rec) { if (rec.rchT !== undefined) return rec.rchT; let sk = null, best = 0; rec.scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.position.count > best) { best = o.geometry.attributes.position.count; sk = o; } });
  if (!sk) return (rec.rchT = null); const g = sk.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = sk.skeleton.bones, out = [];
  const want = new Map(); bones.forEach((b, i) => { if (/(Spine|Spine1|Spine2)$/.test(b.name)) want.set(i, { b, inv: sk.skeleton.boneInverses[i], pts: [] }); });
  const v = new THREE.Vector3(); for (let k = 0; k < pos.count; k++) { let bi = -1, bw = 0; for (let j = 0; j < 4; j++) { const w = sw.getComponent(k, j); if (w > bw) { bw = w; bi = si.getComponent(k, j); } } const W = want.get(bi); if (!W || bw < .55) continue;
    v.fromBufferAttribute(pos, k).applyMatrix4(sk.bindMatrix).applyMatrix4(W.inv); W.pts.push(v.x, v.y, v.z); }
  for (const W of want.values()) { const n = W.pts.length / 3; if (n < 8) continue; const st = Math.max(1, Math.floor(n / 450)), a = []; for (let k = 0; k < n; k += st) a.push(W.pts[k * 3], W.pts[k * 3 + 1], W.pts[k * 3 + 2]); out.push({ b: W.b, p: new Float32Array(a) }); }
  return (rec.rchT = out.length ? out : null); }
const _rczI = new THREE.Matrix4(), _rczL = new THREE.Vector3();
function rchSkinD(T, pw) { let best = 1e9, sgn = 1; for (const S of T) { _rczI.copy(S.b.matrixWorld).invert(); _rczL.copy(pw).applyMatrix4(_rczI); const sc = S.b.getWorldScale(_rczE).x; const a = S.p;
    for (let k = 0; k < a.length; k += 3) { const dx = _rczL.x - a[k], dy = _rczL.y - a[k + 1], dz = _rczL.z - a[k + 2], d = (dx * dx + dy * dy + dz * dz) * sc * sc; if (d < best) { best = d; const rp = _rczL.x * _rczL.x + _rczL.z * _rczL.z, rv = a[k] * a[k] + a[k + 2] * a[k + 2]; sgn = rp < rv ? -1 : 1; } } }
  return Math.sqrt(best) * sgn; }
function rchHoldPt(Bn, fw, rt, up, sd) { Bn.sp2.getWorldPosition(_rczG); return _rczG.clone().addScaledVector(fw, .34).addScaledVector(rt, sd * .14).addScaledVector(up, -.12); }
function rchRotW(b, axis, a) { if (!b || !a) return; _rczQ.setFromAxisAngle(axis, a); b.getWorldQuaternion(_rczQ2); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(_rczQ.multiply(_rczQ2))); b.updateMatrixWorld(true); }
function rchSegD(p, a, b) { const ab = _rczG.subVectors(b, a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); return p.distanceTo(a.clone().addScaledVector(ab, t)); }
function rchOutCap(p, a, b, r) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))), q = a.clone().addScaledVector(ab, t), d = p.distanceTo(q); if (d < r && d > 1e-4) p.copy(q).addScaledVector(p.clone().sub(q).normalize(), r); }
// ---- THE FINGERS (10: after the gun grip): wrap the item (a sphere of its size at the palm), RCH.fing x the close
function rchFingers() { const P = player, R = P.rch; if (!R || R.fk < .01 || !RCH.fing || !model) return; const rec = RECS[charId], Bn = rec && rchBones(rec); if (!Bn) return; const H = Bn[R.side], sd = R.side === 'Right' ? 1 : -1;
  H.hand.getWorldPosition(_rczA); H.m1.getWorldPosition(_rczB); H.i1.getWorldPosition(_rczC); H.p1.getWorldPosition(_rczD); const fwd = _rczB.clone().sub(_rczA), n = new THREE.Vector3().crossVectors(_rczD.clone().sub(_rczC), fwd).normalize(); if (sd < 0) n.negate();
  const r = Math.max(.03, R.it.R), Cc = _rczA.clone().addScaledVector(fwd, .6).addScaledVector(n, r * .8), k = R.fk * RCH.fing;
  for (const chain of H.ch) for (let j = 0; j < chain.length - 1; j++) { const b = chain[j], c = chain[j + 1]; b.getWorldPosition(_rczE); c.getWorldPosition(_rczF);
    const v = _rczF.clone().sub(_rczE), toC = Cc.clone().sub(_rczE), ax = new THREE.Vector3().crossVectors(v, toC); if (ax.lengthSq() < 1e-10) continue; ax.normalize();
    let best = 0, bc = 1e9; for (let th = -.3; th <= 1.5; th += .06) { const p = v.clone().applyAxisAngle(ax, th).add(_rczE), d = p.distanceTo(Cc), cost = Math.abs(d - r * 1.04) + (d < r ? (r - d) * 4 : 0) + Math.abs(th) * .002; if (cost < bc) { bc = cost; best = th; } }
    if (Math.abs(best * k) < .01) continue; rchRotW(b, ax, best * k); } }

update = (up => function (dt) { const r = up.apply(this, arguments); try { rchTick(dt); } catch (e) { if (!RCH.err++) console.warn('reach', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.reach = { RCH, items: RCH.items, go: i => rchGo(RCH.items[i]), freeze: (on, t) => { RCH.freeze = !!on; if (t != null && player.rch) player.rch.t = t; }, idleClear: () => { const rec = RECS[charId], Bn = rchBones(rec), T = rchTorso(rec), o = {}; for (const s2 of ['Left', 'Right']) { const H = Bn[s2], el = H.fore.getWorldPosition(new THREE.Vector3()), hd = H.hand.getWorldPosition(new THREE.Vector3()); let m = 9; for (let i = 0; i <= 4; i++) m = Math.min(m, rchSkinD(T, el.clone().lerp(hd, i / 4))); o[s2] = +(m * 100).toFixed(1); } return o; }, stat: () => ({ cur: player.rch ? { ph: player.rch.ph, band: player.rch.band, side: player.rch.side, w: +player.rch.w.toFixed(2), clear: +(player.rch.clear * 100).toFixed(1) } : null, stats: RCH.stats, loaded: RCH.loaded }) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'REACH + GRAB: ' + (RCH.on ? 'ON (hold interact on a shelf item: look, step, reach, grab)' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RCH.on = !RCH.on; rchSave(); l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => RCH[k], v => { RCH[k] = Math.round(v * 100) / 100; rchSave(); }, s, lo, hi, f);
  const sec = v => (+v).toFixed(2) + ' s', x = v => 'x' + (+v).toFixed(2);
  st('REACH: REACH TIME', 'reachT', .05, .3, 2, sec); st('REACH: PULL TIME', 'pullT', .05, .3, 2, sec); st('REACH: HOLD TIME', 'holdT', .05, .1, 1.5, sec);
  st('REACH: HAND IK BLEND', 'ik', .1, 0, 1, x); st('REACH: SPINE LEAN', 'lean', .1, 0, 1.5, x); st('REACH: TIPTOE', 'tip', .1, 0, 1.5, x); st('REACH: CROUCH', 'crouch', .1, 0, 1.5, x); st('REACH: FINGERS CLOSE', 'fing', .1, 0, 1, x); st('REACH: HEAD LOOK', 'look', .1, 0, 1, x); }, 0);
