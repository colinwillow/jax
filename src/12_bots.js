// ---------------------------------------------------------------- BOT PLAYERS (his: "when nobody's playing, have AI -- people join a game and it's just AI, like the
// Rocket League model / ROBITS: always going on... a really strong AI where you can set the difficulty, and it feels like a person actually playing").
// A BOT IS A PLAYER WITH A BRAIN INSTEAD OF THUMBS. Each bot is a BODY (its own position, velocity, health, weapon, jetpack fuel, animation mixer) driven by
// an INPUT FRAME -- the same things a human's sticks and buttons say (BOTS.md):
//   move (x = right, y = forward, length <= 1, in the frame of camYaw), camYaw (where its "camera" looks), aimPitch, aim (holding the aim), fire, melee,
//   jump (an edge: one press = a jump, a second in the air = the double-jump flip), jet (held), swap (a weapon name, once), nade, roll.
// STEP 1 -- MULTI-BODY. The body moves with the player's own feel (RUN / GRAV / JUMPV / FLIPV / the MV accel-drag-grip table / the floor and the
// step-down) and collides through the player's own moveAxis + overlaps (now body-aware: moveAxis(ax, d, body)). Its model is a skeleton clone of a
// hero (geometry + materials SHARED with the hero, nothing new compiled), animated by its own small mixer from the hero's own split clips (lower body
// = legs_* by the run's direction, upper body = her pistol pack), with the hero's weapon-joint fixes. Its gun is a clone of the player's gun model.
// It is hit by everything that hits a player (bullets, the blade, blasts: hooks in 09 bulletHit / meleeTick and 03 explode) and its bullets hurt the
// player through the normal player-hurt path (hitN / hitDmg -> hpTick, like a VERSUS hit: they land through GOD mode), other bots, enemies and blocks.
// Perf panel: BOTS 0 / 1 / 3 (offline, free-for-all against you). In an online match the netcode sets the count: botMatch(n, opts) (BOTS.md).
const BOTX = { names: ['VEX', 'NOVA', 'RAZOR', 'JINX', 'KILO', 'ROOK', 'ECHO', 'HEX'], r: .45, tall: 1.8, eye: 1.45, downT: 3.2, grace: 1.2, spawnR: [10, 20],
  push: { bullet: 3, melee: 9, blast: 12 }, dmgMul: 1, fireMul: 1.6, tagH: .5,
  LO: ['idle', 'legs_f', 'legs_b', 'legs_l', 'legs_r', 'jump', 'fall', 'flip', 'hitback'],
  UP: ['idle', 'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr', 'run_f', 'jump', 'fall', 'flip', 'hitback'],
  ONCE: ['jump', 'flip', 'hitback'] };
try { const n = +localStorage.getItem('jax.bots'); if (n === 1 || n === 3) BOT.n = n; } catch (e) {}
const _bV = new THREE.Vector3(), _bV2 = new THREE.Vector3(), _bV3 = new THREE.Vector3(), _bQ = new THREE.Quaternion(), _bQ2 = new THREE.Quaternion(), _bQ3 = new THREE.Quaternion();
const _bUp = new THREE.Vector3(0, 1, 0), _bAx = new THREE.Vector3();
function botInput() { return { move: new THREE.Vector2(), camYaw: 0, aimPitch: 0, aim: false, fire: false, melee: false, jump: false, jet: false, swap: null, nade: false, roll: false }; }
const botHostile = (a, b) => a !== b && a.team !== b.team;   /* a, b: bot bodies, or BOT.you (the player's team record) */
BOT.you = { you: true, get team() { return BOT.youTeam; } };

// ---- THE BODY: a skeleton clone of a hero (her own carried gear lifted off while cloning, like 11_net's puppets)
function botClone(rec) { const held = [];
  for (const g of netGear()) if (g && g.parent) { let o = g.parent; while (o && o !== rec.scene) o = o.parent; if (o === rec.scene) { const par = g.parent, i = par.children.indexOf(g); par.remove(g); held.push([g, par, i]); } }
  let m; try { m = skClone(rec.scene); } finally { for (let k = held.length - 1; k >= 0; k--) { const [g, par, i] = held[k]; par.children.splice(Math.min(i, par.children.length), 0, g); g.parent = par; } }
  const L = []; m.traverse(o => { if (o.isLight) L.push(o); if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; } }); for (const l of L) l.removeFromParent();
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true; return m; }
function botPickRec(i) { const ids = CHARS.map(c => c.id).filter(id => RECS[id]); if (!ids.length) return null;
  const others = ids.filter(id => id !== charId); const pool = others.length ? others : ids; return RECS[pool[i % pool.length]]; }
function botMake(i) { const rec = botPickRec(i); if (!rec) return null;
  const m = botClone(rec), root = new THREE.Group(); root.add(m); scene.add(root);
  const bones = {}; m.traverse(o => { if (!o.isBone) return; for (const k of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Head', 'RightHand']) if (o.name.endsWith(k)) bones[k] = bones[k] || o; });
  if (rec.wR) m.traverse(o => { if (o.isBone && o.name === rec.wR.name) bones.wR = o; });
  const mixer = new THREE.AnimationMixer(m), A = {};
  const mk = (n, half) => { const src = rec.act[n] && rec.act[n][half]; if (!src) return null; const a = mixer.clipAction(src.getClip()); a.play(); a.setEffectiveWeight(0);
    if (BOTX.ONCE.includes(n)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } return a; };
  for (const n of BOTX.LO) { const a = mk(n, 'lo'); if (a) (A[n] = A[n] || {}).lo = a; }
  for (const n of BOTX.UP) { const a = mk(n, 'up'); if (a) (A[n] = A[n] || {}).up = a; }
  const B = { i, id: 'b' + i + '_' + Math.floor(Math.random() * 1e6), name: BOTX.names[i % BOTX.names.length], rec, root, m, mixer, A, Wt: {}, bones,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: Math.random() * 6.28, grounded: false, air: 0, jumps: 0, pushT: 0, fuel: JET.max, jetOn: false,
    hp: HP.max, down: 0, grace: 0, team: i + 1, k: 0, d: 0, w: 'pistol', fireCd: 0, I: botInput(), once: null, onceT: 0, clipPose: null, tagDirty: 1, flashT: 0,
    lastBy: null, lastByT: 0, brain: {}, gun: null, gunKind: null, aimYawS: 0, aimPitchS: 0, hitWall: false };
  if (bones.wR && rec.wRoll) B.wRoll = { q: rec.wRoll.q, pre: bones.wR.quaternion.clone() };
  B.clipPose = []; for (const b of [bones.Spine, bones.Spine1, bones.Spine2]) if (b) B.clipPose.push([b, b.quaternion.clone()]);
  botSpawn(B); return B; }
function botFree(B) { scene.remove(B.root); if (B.tag) { scene.remove(B.tag); B.tag.material.map.dispose(); B.tag.material.dispose(); } B.mixer.stopAllAction(); B.mixer.uncacheRoot(B.m); }
// a spawn point round the slice's spawn, on the ground, clear of blocks, as far as it can be from everyone hostile
function botSpawn(B) { const S = SLICE.spawn; let best = null, bd = -1;
  for (let t = 0; t < 10; t++) { const a = Math.random() * 6.283, r = rand(BOTX.spawnR[0], BOTX.spawnR[1]), x = S[0] + Math.sin(a) * r, z = S[2] + Math.cos(a) * r;
    const y = Math.max(0, groundUnder(x, z, S[1] + 3)); overlaps(x - HALF, y + .02, z - HALF, x + HALF, y + HEIGHT, z + HALF, OV); if (OV.length) continue;
    let d = 1e9; if (botHostile(B, BOT.you)) d = Math.hypot(player.pos.x - x, player.pos.z - z); for (const Q of BOT.list) if (Q !== B && botHostile(B, Q)) d = Math.min(d, Math.hypot(Q.pos.x - x, Q.pos.z - z));
    if (d > bd) { bd = d; best = [x, y, z]; } }
  if (!best) best = [S[0] + rand(-3, 3), S[1], S[2] + rand(-3, 3)];
  B.pos.set(best[0], best[1] + .05, best[2]); B.vel.set(0, 0, 0); B.hp = HP.max; B.down = 0; B.grace = BOTX.grace; B.fuel = JET.max; B.jumps = 0; B.once = null; B.tagDirty = 1;
  B.m.rotation.set(0, 0, 0); B.m.position.set(0, 0, 0); B.root.visible = true; B.brain = {}; }

// ---- THE CONTROLLER: the input frame -> the body (the player's feel, numbers from 07 / 10)
function botStep(B, dt) { const I = B.I, V = B.vel;
  if (B.down) { I.move.set(0, 0); I.fire = I.jump = I.jet = I.aim = I.melee = false; }
  const fx = Math.sin(I.camYaw), fz = Math.cos(I.camYaw);
  let wx = -fz * I.move.x + fx * I.move.y, wz = fx * I.move.x + fz * I.move.y; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  // facing: the aim while aiming / shooting (the legs strafe), else where it runs
  if (!B.down) { let face = B.yaw; const aiming = I.aim || I.fire; if (aiming) face = I.camYaw; else if (wl > .05) face = Math.atan2(wx, wz);
    let dy = face - B.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); B.yaw += dy * (1 - Math.exp(-(aiming ? MV.face : MV.faceRun) * dt)); }
  // ground / air: accelerated to the stick (with the GATHER from a standstill), DRAG to a stop, GRIP on the ground; weaker push in the air
  const tx = wx * RUN, tz = wz * RUN, asking = wl > .1; B.pushT = asking ? B.pushT + dt : 0;
  const air = !B.grounded, gather = MV.push0 + (1 - MV.push0) * clamp(B.pushT / MV.pushT, 0, 1);
  const acc = air ? (B.jetOn ? MV.airAcc * 1.4 : MV.airAcc) : (asking ? MV.acc * gather : MV.drag);
  if (air && !asking) { const f = Math.exp(-MV.airDrag * dt); V.x *= f; V.z *= f; }
  else { const dx = tx - V.x, dz = tz - V.z, dl = Math.hypot(dx, dz), st = acc * dt; if (dl <= st) { V.x = tx; V.z = tz; } else { V.x += dx / dl * st; V.z += dz / dl * st; } }
  if (!air && asking) { const tl = Math.hypot(tx, tz), ux = tx / tl, uz = tz / tl, al = V.x * ux + V.z * uz, sx = V.x - ux * al, sz = V.z - uz * al, f = Math.exp(-MV.grip * dt); V.x = ux * al + sx * f; V.z = uz * al + sz * f; }
  // jump: the first press a jump (with coyote time), a second in the air the double-jump flip
  if (I.jump) { I.jump = false;
    if (B.grounded || (B.air < MV.coyote && B.jumps === 0)) { V.y = JUMPV; B.grounded = false; B.jumps = 1; B.air = .1; botOnce(B, 'jump', .45); }
    else if (B.jumps < 2) { V.y = FLIPV; B.jumps = 2; botOnce(B, 'flip', .7); } }
  // the jetpack: thrust while held, in the air, with fuel; refills on the ground
  B.jetOn = !!I.jet && !B.grounded && B.fuel > 0 && !B.down;
  if (B.jetOn) { V.y = Math.min(JET.cap, V.y + JET.thrust * dt); B.fuel = Math.max(0, B.fuel - dt); B.air = Math.max(B.air, .2); }
  else if (B.grounded) B.fuel = Math.min(JET.max, B.fuel + dt * 1.2);
  V.y -= GRAV * dt * (V.y < 0 && !B.jetOn ? MV.fallK : 1); if (V.y < -45) V.y = -45;
  // move, one axis at a time, through the player's own collision
  const wasG = B.grounded; B.grounded = false; B.hitWall = false;
  if (moveAxis('x', V.x * dt, B)) { B.hitWall = true; V.x = 0; }
  if (moveAxis('z', V.z * dt, B)) { B.hitWall = true; V.z = 0; }
  if (B.pos.y + V.y * dt <= 0) { B.pos.y = 0; if (V.y < 0) { V.y = 0; B.grounded = true; } }
  else if (moveAxis('y', V.y * dt, B)) { if (V.y < 0) B.grounded = true; V.y = 0; }
  if (!B.grounded && wasG && V.y <= 0) { overlaps(B.pos.x - HALF, B.pos.y - .12, B.pos.z - HALF, B.pos.x + HALF, B.pos.y, B.pos.z + HALF, OV); if (OV.length || B.pos.y < .12) B.grounded = true; }
  if (B.grounded) { if (!wasG && B.air > .35 && !B.down) B.dip = Math.min(.12, B.air * .1); B.air = 0; B.jumps = 0; } else B.air += dt;
  if (B.pos.y < -30) botSpawn(B); }

// ---- THE LOOK: two layers like hers (legs by the run's direction, the upper body her pistol pack), a one-shot over both (jump, flip, hit), the chest turned to the aim
function botOnce(B, n, t) { const a = B.A[n]; if (!a) return; for (const k of ['lo', 'up']) if (a[k]) { a[k].reset(); a[k].play(); } B.once = n; B.onceT = t; }
function botAnim(B, dt) { const A = B.A, Wt = B.Wt, T = {}, V = B.vel;
  const fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), f = (V.x * fx + V.z * fz) / RUN, r = (V.x * -fz + V.z * fx) / RUN, s = Math.min(1, Math.hypot(f, r) * 1.4);
  const put = (n, k, w) => { if (A[n] && A[n][k]) T[n + k] = (T[n + k] || 0) + w; };
  B.onceT -= dt; const once = B.once && B.onceT > 0 ? B.once : null; if (!once) B.once = null;
  if (B.down) { put('hitback', 'lo', 1); put('hitback', 'up', 1); }
  else if (once) { put(once, 'lo', 1); if (once === 'flip' || !B.gun) put(once, 'up', 1); }
  else if (!B.grounded) { put(A.fall ? 'fall' : 'idle', 'lo', 1); if (!B.gun) put(A.fall ? 'fall' : 'idle', 'up', 1); }
  else { const a = Math.max(0, f), b = Math.max(0, -f), l = Math.max(0, -r), rr = Math.max(0, r), sum = a + b + l + rr || 1;
    if (A.legs_f) { put('legs_f', 'lo', s * a / sum); put('legs_b', 'lo', s * b / sum); put('legs_l', 'lo', s * l / sum); put('legs_r', 'lo', s * rr / sum); put('idle', 'lo', 1 - s); }
    else put('idle', 'lo', 1);
    if (!B.gun) { if (A.run_f && A.run_f.up) { put('run_f', 'up', s); put('idle', 'up', 1 - s); } else put('idle', 'up', 1); } }
  if (B.gun && !(once === 'flip') && !B.down) { const a = Math.max(0, f), b = Math.max(0, -f), l = Math.max(0, -r), rr = Math.max(0, r), mx = Math.max(a, b, l, rr);
    const sec = !B.grounded || s < .15 ? 'p_idle' : mx === a ? 'p_run' : mx === b ? 'p_runb' : mx === l ? 'p_strl' : 'p_strr';
    put(A[sec] && A[sec].up ? sec : A.p_idle && A.p_idle.up ? 'p_idle' : 'idle', 'up', 1); }
  // weights eased toward their targets, each layer normalized to 1 (no bind-pose bleed)
  for (const k of ['lo', 'up']) { let sum = 0; for (const n in A) if (A[n][k]) { const key = n + k; Wt[key] = damp(Wt[key] || 0, T[key] || 0, B.down ? 14 : 11, dt); sum += Wt[key]; }
    for (const n in A) if (A[n][k]) { const a = A[n][k], w = sum > 1e-4 ? Wt[n + k] / sum : 0; a.setEffectiveWeight(w);
      if (n.startsWith('legs_') || n.startsWith('p_r') || n.startsWith('p_s') || n === 'run_f') a.timeScale = clamp(Math.hypot(V.x, V.z) / RUN * 1.05, .55, 1.35); } }
  // the spine back to last frame's CLIP pose before the mixer (a procedural turn can never pile up -- the mixer skips a bone that did not change)
  for (const [b, q] of B.clipPose) b.quaternion.copy(q);
  if (B.wRoll) B.bones.wR.quaternion.copy(B.wRoll.pre);
  B.mixer.update(dt);
  if (B.wRoll) { B.wRoll.pre.copy(B.bones.wR.quaternion); B.bones.wR.quaternion.multiply(B.wRoll.q); }
  for (const e of B.clipPose) e[1].copy(e[0].quaternion);
  if (B.rec.wFix && B.bones.wR) { B.bones.wR.quaternion.copy(B.rec.wFix.q); B.bones.wR.position.copy(B.rec.wFix.p); }
  // the body: placed, turned, a little lean into its speed, a dip on landings, tipped back and sinking when down
  B.root.position.copy(B.pos); B.root.rotation.y = B.yaw; B.dip = damp(B.dip || 0, 0, 9, dt);
  if (B.down) { B.m.rotation.x = damp(B.m.rotation.x, -1.35, 5, dt); B.m.position.y = damp(B.m.position.y, -.15, 3, dt); }
  else { B.lean = damp(B.lean || 0, B.grounded ? clamp(f * .08, -.08, .1) : 0, 8, dt); B.m.rotation.set(B.lean, 0, 0); B.m.position.set(0, -B.dip, 0); }
  // the chest turned onto the aim: the rest of the yaw the legs have not caught up + the pitch, over Spine1 / Spine2
  if (!B.down && (B.I.aim || B.I.fire) && B.bones.Spine2) { B.root.updateMatrixWorld(true);
    let dy = B.I.camYaw - B.yaw; dy = clamp(Math.atan2(Math.sin(dy), Math.cos(dy)), -1, 1); const p = clamp(B.I.aimPitch, -1, 1);
    _bAx.set(-Math.cos(B.yaw), 0, Math.sin(B.yaw)); /* her right */
    for (const b of [B.bones.Spine1, B.bones.Spine2]) if (b) { botTurn(b, _bUp, dy * .5); botTurn(b, _bAx, p * .5); } } }
function botTurn(b, axis, ang) { if (!b.parent) return; _bQ.setFromAxisAngle(axis, ang); b.getWorldQuaternion(_bQ2); _bQ.multiply(_bQ2); b.parent.getWorldQuaternion(_bQ3).invert(); b.quaternion.copy(_bQ3.multiply(_bQ)); b.updateMatrixWorld(true); }

// ---- THE GUN: a clone of the player's gun model on the bot's weapon joint (as authored on weapon_root_right: zeroed on the joint)
function botGunSet(B, w) { const wr = B.bones.wR; if (!wr) { B.w = w; return; }
  const want = w === 'pistol' ? (PISTOL.glb ? 'pistol' : null) : LONG[w] ? w : null; if (B.gunKind === want && (B.gun || !want)) { B.w = w; return; }
  if (B.gun) { B.gun.removeFromParent(); B.gun = null; } B.gunKind = want; B.w = w; if (!want) return;
  const g = new THREE.Group(); if (want === 'pistol') { for (const c of pistol.children) if (c !== muzzleFlash && !c.isLight) g.add(c.clone(true)); B.muz = PISTOL.muzzle; }
  else { const o = LONG[want].obj.clone(true); o.visible = true; o.traverse(x => { x.visible = true; }); g.add(o); B.muz = LONG[want].muzzle; }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); wr.add(g); B.gun = g; }
function botMuzzle(B, out) { if (B.gun) { B.gun.updateMatrixWorld(true); return out.copy(B.muz).applyMatrix4(B.gun.matrixWorld); } return out.set(B.pos.x, B.pos.y + 1.35, B.pos.z); }
// one shot down its aim: from the muzzle at the point its eye's ray (camYaw / aimPitch) reaches at the range it means (brain.aimDist)
function botFire(B, dt) { B.fireCd -= dt; const I = B.I; if (!I.fire || B.fireCd > 0 || B.down) return; const GN = GUNS[B.w] || GUNS.pistol;
  B.fireCd = GN.cd * BOTX.fireMul; const from = botMuzzle(B, new THREE.Vector3()), cp = Math.cos(I.aimPitch), d = B.brain.aimDist || 25;
  const tgt = _bV.set(B.pos.x + Math.sin(I.camYaw) * cp * d, B.pos.y + BOTX.eye + Math.sin(I.aimPitch) * d, B.pos.z + Math.cos(I.camYaw) * cp * d);
  const dir = tgt.sub(from).normalize(); if (GN.spread) dir.add(_bV2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(GN.spread)).normalize();
  const m = new THREE.Mesh(bulGeo, bulMat); m.position.copy(from); m.lookAt(from.clone().add(dir)); scene.add(m);
  BOT.bul.push({ m, o: from.clone(), v: dir.clone().multiplyScalar(GN.speed), age: 0, dmg: GN.dmg * BOTX.dmgMul, by: B });
  puff(from, dir.clone().multiplyScalar(2), .08, .22, .05, 0xfff0c0, 0xffa040, true); puff(from, dir.clone().multiplyScalar(2.5).add(_bV2.set(0, .4, 0)), .35, .05, .22, 0xd8d4cc, 0x9a958c, false, .35, 2.5);
  const dist = from.distanceTo(player.pos), v = clamp(1 - dist / 45, 0, 1); if (v > .05) { if (GN === GUNS.pistol && dist < 16) sfxPistol(); else sfxSet(GN.snd, GN.vol * v, .96, 1.05); } }
// its bullets: the player's body (if it is hostile to her), then everything a bullet of hers can hit (other bots, enemies, blocks) -- never its own body
function botBullets(dt) { const P = player;
  for (let i = BOT.bul.length - 1; i >= 0; i--) { const U = BOT.bul[i]; U.age += dt; const n = Math.ceil(U.v.length() * dt / .2); _bV3.copy(U.v).multiplyScalar(dt / n); const dir = _bV2.copy(U.v).normalize();
    let hit = false; BOT.shooter = U.by;
    try { for (let s = 0; s < n && !hit; s++) { const p = U.m.position.add(_bV3);
      if (!selecting && !P.down && botHostile(U.by, BOT.you) && p.y > P.pos.y - .05 && p.y < P.pos.y + BOTX.tall && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < BOTX.r) { botHurtPlayer(U.by, U.dmg, dir, 'bullet'); hit = 'robot'; }
      else hit = bulletHit(p, dir, U.dmg); } } finally { BOT.shooter = null; }
    if (hit) { U.m.position.sub(_bV3); impactFx(U.m.position, dir, hit); if (U.age < .06) streak(U.o, U.m.position); }
    if (hit || U.age > PISTOL.life) { scene.remove(U.m); BOT.bul.splice(i, 1); } } }

// ---- HITS: on a bot (from her, or another bot) and on her (from a bot)
function botAt(p, pad = 0) { for (const B of BOT.list) { if (B.down || !B.root.visible || B === BOT.shooter) continue; if (BOT.shooter && !botHostile(BOT.shooter, B)) continue; if (!BOT.shooter && !botHostile(BOT.you, B)) continue;
  if (p.y > B.pos.y - .1 && p.y < B.pos.y + BOTX.tall && Math.hypot(p.x - B.pos.x, p.z - B.pos.z) < BOTX.r + pad) return B; } return null; }
function botShot(p, dir, dmg) { const B = botAt(p); if (!B) return false; botHurt(B, dmg, dir, BOT.shooter || BOT.you, 'bullet', p); return true; }
function botMelee(a, b, m, push) { for (const B of BOT.list) { if (B.down || !B.root.visible || !botHostile(BOT.you, B)) continue; _bV.set(B.pos.x, B.pos.y + .9, B.pos.z);
    if (segDist(_bV, a, b) > BOTX.r + .3) continue; const lt = m.hitT.get(B); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(B, m.t);
    botHurt(B, 2 * (m.fin ? 1.5 : 1), push, BOT.you, 'melee', _bV.clone()); return _bV.clone(); } return null; }
function botBlast(p, R, power = 1) { for (const B of BOT.list) { if (B.down || !B.root.visible) continue; const d = Math.hypot(B.pos.x - p.x, B.pos.y + .9 - p.y, B.pos.z - p.z); if (d > R + .9) continue;
  botHurt(B, Math.round((d < R * .5 ? 5 : 3) * Math.max(.5, power)), _bV2.set(B.pos.x - p.x, 0, B.pos.z - p.z), BOT.shooter || BOT.you, 'blast', null); } }
function botHurt(B, dmg, dir, by, kind, at) { if (B.down || B.grace > 0) return false; B.hp -= dmg; B.flashT = .15; B.tagDirty = 1; B.lastBy = by; B.lastByT = performance.now();
  const l = Math.hypot(dir.x, dir.z) || 1, k = BOTX.push[kind] || 3; B.vel.x += dir.x / l * k; B.vel.z += dir.z / l * k; if (kind !== 'bullet') { B.vel.y = Math.max(B.vel.y, kind === 'blast' ? 7 : 4); B.grounded = false; }
  if (kind !== 'bullet') botOnce(B, 'hitback', .35); B.brain.hurtBy = by; B.brain.hurtT = 0;
  if (at) for (let q = 0; q < 4; q++) spark(at.clone(), new THREE.Vector3(rand(-2, 2), rand(0, 3), rand(-2, 2)), rand(.15, .3), rand(.15, .25), 8 + Math.floor(rand(0, 4)), [1.4, .5, .9], { drag: 3 });
  if (B.hp <= 0) botDie(B, by); return true; }
function botDie(B, by) { B.hp = 0; B.down = BOTX.downT; B.d++; B.tagDirty = 1; B.I.fire = false; botOnce(B, 'hitback', BOTX.downT);
  if (by === BOT.you) { BOT.youK++; sfxSet('clang', .7, .6, .7); haptic(30); } else if (by && by !== B && by.k != null) by.k++;
  B.vel.y = Math.max(B.vel.y, 5); B.grounded = false; sfxSet('slam', .5 * clamp(1 - B.pos.distanceTo(player.pos) / 40, 0, 1), .8, .9);
  for (let q = 0; q < 14; q++) spark(_bV.set(B.pos.x, B.pos.y + 1, B.pos.z).clone(), new THREE.Vector3(rand(-3, 3), rand(0, 4), rand(-3, 3)), rand(.3, .6), rand(.25, .4), 8 + Math.floor(rand(0, 4)), [1.6, .4, .8], { drag: 2 }); }
function botHurtPlayer(B, dmg, dir, kind) { const P = player; if (P.down || selecting) return; const l = Math.hypot(dir.x, dir.z) || 1, k = BOTX.push[kind] || 3;
  P.vel.x += dir.x / l * k; P.vel.z += dir.z / l * k; if (kind !== 'bullet') { P.vel.y = Math.max(P.vel.y, kind === 'blast' ? 7 : 4); P.grounded = false; P.blastT = .3; }
  P.hitT = .55; P.hitN = (P.hitN || 0) + 1; P.hitDmg = Math.max(P.hitDmg || 0, Math.max(1, Math.round(dmg))); P.netHit = 1; /* lands through GOD mode, like a VERSUS hit (04 hpTick) */
  BOT.lastBy = B; BOT.lastByT = performance.now(); }
// (04 hpTick) her HP hit 0: the bot that hit her last (within 6 s) scores
function botKO() { if (!BOT.list.length) return; BOT.youD++; const by = BOT.lastBy; if (by && BOT.list.includes(by) && performance.now() - BOT.lastByT < 6000) by.k++; BOT.lastBy = null; }

// ---- THE BRAIN (STEP 1 stand-in, the real one is step 2): pick the nearest hostile it can see, keep ~9 m, strafe, aim with lag + error, shoot in bursts
function botThink(B, dt) { const I = B.I, br = B.brain; I.move.set(0, 0); I.fire = I.aim = false; if (B.down) return;
  br.seeT = (br.seeT || 0) - dt; if (br.seeT <= 0) { br.seeT = .25; br.tgt = null; let bd = 1e9; const eye = _bV.set(B.pos.x, B.pos.y + BOTX.eye, B.pos.z);
    const cand = []; if (!selecting && !player.down && botHostile(B, BOT.you)) cand.push({ ref: BOT.you, p: player.pos }); for (const Q of BOT.list) if (Q !== B && !Q.down && botHostile(B, Q)) cand.push({ ref: Q, p: Q.pos });
    for (const c of cand) { const d = c.p.distanceTo(B.pos); if (d > 45 || d >= bd) continue; if (!losClear(eye.clone(), _bV2.set(c.p.x, c.p.y + 1.2, c.p.z))) continue; bd = d; br.tgt = c; } }
  const T = br.tgt; br.t = (br.t || 0) + dt;
  if (!T) { /* wander: toward the action (her), slowly */ const p = player.pos, dx = p.x - B.pos.x, dz = p.z - B.pos.z, d = Math.hypot(dx, dz);
    I.camYaw = Math.atan2(dx, dz); if (d > 6) I.move.set(Math.sin(br.t * .7) * .3, .8); if (B.hitWall && B.grounded) I.jump = true; return; }
  const tp = T.p, dx = tp.x - B.pos.x, dz = tp.z - B.pos.z, d = Math.hypot(dx, dz) || 1;
  const want = Math.atan2(dx, dz); let e = want - I.camYaw; e = Math.atan2(Math.sin(e), Math.cos(e)); I.camYaw += e * (1 - Math.exp(-5 * dt)); /* tracking lag */
  I.aimPitch = Math.atan2(tp.y + 1.1 - (B.pos.y + BOTX.eye), d); br.aimDist = d;
  br.str = br.str || (Math.random() < .5 ? -1 : 1); if (Math.random() < dt * .4) br.str = -br.str;
  I.move.set(br.str * .8, d > 11 ? .7 : d < 7 ? -.5 : 0); if (B.hitWall && B.grounded) { if (Math.random() < .5) I.jump = true; else br.str = -br.str; }
  I.aim = true; br.burst = (br.burst || 0) - dt; if (br.burst < -1.1) br.burst = rand(.6, 1.2); I.fire = br.burst > 0 && Math.abs(e) < .25;
  if (I.fire) I.camYaw += rand(-.06, .06); }

// ---- THE LOOP (10_update, after netStep): count, brains, bodies, looks, guns, bullets, tags
function botWant() { if (BOT.match != null) return BOT.match; return NET.on ? 0 : BOT.n; }
function botsTick(dt) { const live = !selecting && GF.kind === 'flat' && !!model;
  if (!live) { for (const B of BOT.list) { B.root.visible = false; if (B.tag) B.tag.visible = false; } return; }
  const want = botWant();
  while (BOT.list.length > want) botFree(BOT.list.pop());
  if (BOT.list.length < want) { const B = botMake(BOT.list.length); if (B) BOT.list.push(B); }
  for (const B of BOT.list) {
    if (B.down) { B.down -= dt; if (B.down < .6) B.root.visible = false; if (B.down <= 0) botSpawn(B); }
    B.grace = Math.max(0, B.grace - dt); B.flashT = Math.max(0, B.flashT - dt);
    if (B.gunKind !== (B.w === 'pistol' ? (PISTOL.glb ? 'pistol' : null) : LONG[B.w] ? B.w : null)) botGunSet(B, B.w);
    (B.think || botThink)(B, dt); botStep(B, dt); botAnim(B, dt); botFire(B, dt);
    if (B.jetOn && B.bones.Spine2) { B.bones.Spine2.getWorldPosition(_bV); _bV2.set(-Math.sin(B.yaw), 0, -Math.cos(B.yaw)); _bV.addScaledVector(_bV2, .25).y -= .25;
      puff(_bV.clone(), new THREE.Vector3(rand(-.4, .4), -rand(4, 7), rand(-.4, .4)), rand(.15, .3), .12, .02, 0xbff4ff, 0x3a8cff, true, 1, 2); }
    botTag(B); }
  botBullets(dt); }
// the name tag: its name + an HP bar, red = hostile to her, cyan = her side; hidden by walls (depth-tested: no wallhack)
function botTag(B) { if (!B.tag) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; B.cv = cv;
    B.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, toneMapped: false, depthWrite: false })); B.tag.scale.set(1.2, .3, 1); B.tag.renderOrder = 70; scene.add(B.tag); }
  if (B.tagDirty) { const c = B.cv.getContext('2d'), foe = botHostile(BOT.you, B); c.clearRect(0, 0, 256, 64); c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6;
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.fillStyle = foe ? '#ff6a7a' : '#5affe0'; const nm = B.name + ' [BOT]'; c.strokeText(nm, 128, 30); c.fillText(nm, 128, 30);
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(48, 40, 160, 14); c.fillStyle = B.hp > HP.max * .3 ? '#5dff9a' : '#ff4a5a'; c.fillRect(50, 42, 156 * Math.max(0, B.hp) / HP.max, 10);
    B.tag.material.map.needsUpdate = true; B.tagDirty = 0; }
  B.tag.visible = B.root.visible && !B.down; if (!B.tag.visible) return;
  if (B.bones.Head) { B.bones.Head.getWorldPosition(B.tag.position); B.tag.position.y += BOTX.tagH; } else B.tag.position.copy(B.pos).y += 2.1; }

// ---- THE MATCH HOOK (for 11_net / the match code, BOTS.md): n bots on this phone (the host), their teams, and who is whose ally
// botMatch(n, { teams: [t0, t1, ...] (one per bot; the player's own team is youTeam), youTeam }) -- botMatch(null) = back to the perf panel's count
function botMatch(n, o = {}) { BOT.match = n == null ? null : Math.max(0, n | 0); if (o.youTeam != null) BOT.youTeam = o.youTeam; BOT.teams = o.teams || null;
  for (const B of BOT.list) { B.team = BOT.teams && BOT.teams[B.i] != null ? BOT.teams[B.i] : B.i + 1; B.tagDirty = 1; } }
function botStatus() { if (!BOT.list.length) return ''; return 'BOTS ' + BOT.list.length + ' (' + BOT.diff.toUpperCase() + ') · YOU ' + BOT.youK + ':' + BOT.youD + ' · ' + BOT.list.map(B => B.name + ' ' + B.k + ':' + B.d).join(' · ') + (BOT.err ? ' · ERR ' + BOT.err : ''); }

// ---- THE PERF PANEL (last: everything it reads is declared above): BOTS 0 / 1 / 3 (offline, free-for-all against you) + the score chip
{ const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'), chip = BOT.chip = document.createElement('div');
    chip.style.cssText = 'font:700 10px/1.35 monospace;color:#ff9ab0;background:rgba(40,0,20,.55);border:1px solid rgba(255,120,160,.4);border-radius:7px;padding:5px 8px;display:none;white-space:normal';
    const lbl = () => b.textContent = 'BOTS: ' + BOT.n + (BOT.n ? ' (free-for-all vs you, offline)' : ' (tap = 1 / 3)'); lbl(); row.appendChild(b); row.appendChild(chip);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BOT.n = BOT.n === 0 ? 1 : BOT.n === 1 ? 3 : 0; if (!BOT.n) { BOT.youK = BOT.youD = 0; }
      try { localStorage.setItem('jax.bots', String(BOT.n)); } catch (er) {} lbl(); });
    setInterval(() => { const t = botStatus(); chip.style.display = t ? 'block' : 'none'; if (chip.textContent !== t) chip.textContent = t; }, 500); } }
if (window.JAX) Object.assign(window.JAX, { BOT, botMatch, botsTick }); /* debug handles */
