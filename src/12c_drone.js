// ---------------------------------------------------------------- DRONE POWER-UPS (Colin, Dec 6: "a radar drone like Call of Duty's UAV: you throw it up
// in the air and it shows the enemies on your minimap ... and a helper drone, a little disc with two guns that follows you around and shoots enemies").
// Both are POWER-UPS (05g PWD / POWERUPS: the same drop, the same rail button, the same pickup chime). Tapping the rail button does not fly a tile into her
// chest: she THROWS the ball up (her own overhand throw, 09c TH2) and it transforms in the air.
//  * RADAR (RADAR): a ball that, at the top of the throw, swings out four rotor arms, drops a radar dish and climbs to RADAR.alt m, circling RADAR.r m round
//    a point that drifts after its owner, for RADAR.dur s. While it is up, drnRadarReveal() is fed: EVERY ENEMY shows on the minimap (11b mapDraw ->
//    drnMapDraw: red diamonds + a sweep), for the owner's whole team (co-op: everyone; versus: team-mates; bots on your side count). It can be shot down
//    (RADAR.hp): the reveal ends with it, and it SHATTERS (05d hiveShatter on each of its parts + sparks + a metal crunch).
//  * HELPER (build 1030): see the HELPER block below.
// Shared plumbing (one copy for both kinds):
//  * ONE LIST of the drones this phone OWNS (DRN.list: hers + her bots'), and GHOSTS (DRN.ghost) for the drones other phones own, streamed (11_net events:
//    'drn' = the owner's states at DRN.hz, 'drnx' = gone (x = shattered), 'drnh' = a hit on a ghost, sent to its owner, who applies it). Owner-authoritative.
//  * TARGETS: bullets (09 bulletHit -> droneShot, any shooter: her, a bot through BOT.shooter), the mechs' plasma bolts (04 updateMechShots -> drnBolt;
//    mechThink also WINDS UP at a drone in reach: drnLure), blasts (03 explode -> drnBlast), bots (12 botCands -> drnBotCands, a low-priority target like a
//    golem). Hostility = the shooter vs the drone's OWNER (botHostile / netMate); enemies are hostile to every drone.
//  * BOTS: a bot walking over a drone drop throws it at once (12 botLootTake -> drnBotTake); bots want one when they have none (botLootGoal).
// Perf PLAYER & MOVES: DRONE SPAWN buttons (throw now / one in hand), RADAR TIME, RADAR HP, DRONE DROPS. Debug: JAX.drone (reveal = drnRadarReveal, which also feeds 11b radarReveal / JAX.radarReveal).
const DRN = { list: [], ghost: new Map(), uid: 1, hz: 100, netT: 0, reveal: 0, revealTeam: null, dropW: 3, kinds: ['radar'], err: '' };
const RADAR = { dur: 20, hp: 6, alt: 11, r: 7, w: .45, scale: 1.7, unfold: .7, hitR: .62, drift: .25 };
try { const o = JSON.parse(localStorage.getItem('jax.drone') || '{}'); if (o.rdur > 0) RADAR.dur = o.rdur; if (o.rhp > 0) RADAR.hp = o.rhp; if (o.dw >= 0) DRN.dropW = o.dw; } catch (e) {}
function drnSave() { try { localStorage.setItem('jax.drone', JSON.stringify({ rdur: RADAR.dur, rhp: RADAR.hp, dw: DRN.dropW })); } catch (e) {} }
const _dV = new THREE.Vector3(), _dV2 = new THREE.Vector3(), _dV3 = new THREE.Vector3(), _dUp = new THREE.Vector3(0, 1, 0);
// ---- the looks: shared geometry, a hull material per drone (so a hit flashes only that one)
const DRG = { hull: new THREE.SphereGeometry(.3, 18, 12), band: new THREE.TorusGeometry(.305, .022, 6, 28), arm: new THREE.BoxGeometry(.42, .045, .07).translate(.21, 0, 0),
  ring: new THREE.TorusGeometry(.15, .018, 5, 20), blade: new THREE.BoxGeometry(.27, .008, .035), hub: new THREE.CylinderGeometry(.03, .03, .05, 8),
  dish: new THREE.CylinderGeometry(.16, .04, .07, 14, 1, true), mast: new THREE.CylinderGeometry(.015, .015, .14, 6), lamp: new THREE.BoxGeometry(.05, .03, .05) };
const DRM = { metal: new THREE.MeshStandardMaterial({ color: 0x5a6274, roughness: .38, metalness: .55 }), dark: new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: .6, metalness: .4 }),
  blade: new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: .7, metalness: .2, transparent: true, opacity: .75 }), dish: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: .3, metalness: .8, side: THREE.DoubleSide }),
  red: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .25, .2), toneMapped: false }) };
const DRCOL = { radar: 0x3aff9a, helper: 0xffbe3c };
function drnAccent(kind) { const c = new THREE.Color(DRCOL[kind] || 0xffffff); return new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(.5), emissive: c.clone().multiplyScalar(.55), roughness: .4, metalness: .3 }); }
// the RADAR's body: hull + band; 4 arms (each a pivot that swings from folded-down to level) with a rotor ring + 2 spinning blades; the dish under it; a lamp
function drnRadarMesh() { const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hullM = DRM.metal.clone(), acc = drnAccent('radar'), hull = new THREE.Mesh(DRG.hull, hullM), band = new THREE.Mesh(DRG.band, acc); band.rotation.x = Math.PI / 2; hull.castShadow = true; body.add(hull, band);
  const arms = [], rotors = []; for (let a = 0; a < 4; a++) { const piv = new THREE.Group(); piv.rotation.y = Math.PI / 4 + a * Math.PI / 2; const tilt = new THREE.Group(); piv.add(tilt);
    const arm = new THREE.Mesh(DRG.arm, DRM.dark); arm.position.x = .12; tilt.add(arm); const end = new THREE.Group(); end.position.x = .54; tilt.add(end);
    const ring = new THREE.Mesh(DRG.ring, acc); ring.rotation.x = Math.PI / 2; const hub = new THREE.Mesh(DRG.hub, DRM.dark), rot = new THREE.Group(); rot.position.y = .03;
    for (let b = 0; b < 2; b++) { const bl = new THREE.Mesh(DRG.blade, DRM.blade); bl.rotation.y = b * Math.PI / 2; rot.add(bl); } end.add(ring, hub, rot); body.add(piv); arms.push(tilt); rotors.push(rot); }
  const dishP = new THREE.Group(), mast = new THREE.Mesh(DRG.mast, DRM.dark), dish = new THREE.Mesh(DRG.dish, DRM.dish); mast.position.y = -.07; dish.position.y = -.15; dish.rotation.x = .5; dishP.add(mast, dish); dishP.position.y = -.2; body.add(dishP);
  const lamp = new THREE.Mesh(DRG.lamp, DRM.red); lamp.position.y = .29; body.add(lamp);
  root.userData = { body, hullM, acc, arms, rotors, dishP, lamp }; return root; }
// fold state u: 0 = a closed BALL (arms folded flat down the hull, rotors still, dish in), 1 = flying (arms level, the hull squashed to a disc, dish out)
function drnRadarPose(m, u, dt, spin) { const U = m.userData, e = u * u * (3 - 2 * u);
  for (const t of U.arms) t.rotation.z = -(1 - e) * 1.75; for (const r of U.rotors) r.rotation.y += dt * spin;
  U.body.scale.set(1, 1 - .42 * e, 1); U.dishP.position.y = -.12 - .14 * e; U.dishP.scale.setScalar(.2 + .8 * e); U.dishP.rotation.y += dt * 2.2 * e; }
function drnMesh(kind) { return kind === 'helper' && typeof drnHelperMesh === 'function' ? drnHelperMesh() : drnRadarMesh(); }
// ---- owners + hostility (shooter refs: BOT.you, a bot, 'enemy'; a ghost's owner = its phone's key)
function drnOwner(D) { return D.bot || BOT.you; }
function drnFoe(sh, D) { if (sh === 'enemy') return true;
  if (D.ghost) { if (!NET.vs) return false; if (sh === BOT.you) return !netMate(D.okey); return botHostile(sh, netHumanRec(D.okey)); }
  const o = drnOwner(D); if (o === sh) return false; return botHostile(sh, o); }
function drnMineTeam(D) { return D.ghost ? !NET.vs || netMate(D.okey) : !D.bot || !botHostile(BOT.you, D.bot); } /* would this drone's radar show on MY map */
function drnAll(fn) { for (const D of DRN.list) if (!D.dead) fn(D); for (const G of DRN.ghost.values()) if (!G.dead) fn(G); }
// ---- THE THROW: her overhand throw (or a bot's hand), the ball leaves at the release frame and flies up
function droneThrow(kind, bot = null) { if (GF.kind !== 'flat' || selecting || (!bot && !model)) return false; const own = bot ? bot.pos : player.pos;
  const go = () => { const yaw = bot ? bot.yaw : (typeof camYaw !== 'undefined' ? camYaw : player.yaw); let from = null;
      if (!bot) { try { const hb = handBone(); if (hb) { model.updateMatrixWorld(true); from = hb.getWorldPosition(new THREE.Vector3()); } } catch (e) {} }
      if (!from) from = new THREE.Vector3(own.x, own.y + 1.6, own.z);
      return drnSpawn(kind, from, new THREE.Vector3(Math.sin(yaw) * 2.2, 12.5, Math.cos(yaw) * 2.2), bot); };
  if (!bot) { const P = player; P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = null; try { sfxWhoosh(); } catch (e) {} setTimeout(() => { try { go(); } catch (e) { DRN.err = 'throw ' + e.message; } }, Math.max(60, (THROW.relT || .2) * 1000)); return true; }
  go(); return true; }
function drnSpawn(kind, at, vel, bot = null, uid = null) { const m = drnMesh(kind); m.position.copy(at); m.scale.setScalar(.75); scene.add(m);
  const D = { uid: uid || DRN.uid++, kind, m, pos: m.position, vel: vel.clone(), t: 0, ph: 'ball', u: 0, hp: kind === 'radar' ? RADAR.hp : (typeof HELPER !== 'undefined' ? HELPER.hp : 4), bot, yaw: 0, bank: 0, pitch: 0,
    c: at.clone(), ang: Math.random() * 6.283, flash: 0, dead: false, spin: 0, seed: Math.random() * 100 };
  D.dur = kind === 'radar' ? RADAR.dur : (typeof HELPER !== 'undefined' ? HELPER.dur : 30); DRN.list.push(D); if (kind === 'helper' && typeof drnHelperInit === 'function') drnHelperInit(D);
  return D; }
// ---- every frame
function droneTick(dt) { if (!DRN.list.length && !DRN.ghost.size) return; const now = performance.now();
  for (let i = DRN.list.length - 1; i >= 0; i--) { const D = DRN.list[i]; if (D.dead) { DRN.list.splice(i, 1); continue; }
    try { if (D.bot && (!BOT.list.includes(D.bot))) { drnGone(D, false); continue; } D.t += dt; if (D.kind === 'radar') drnRadarStep(D, dt); else if (typeof drnHelperStep === 'function') drnHelperStep(D, dt); drnLook(D, dt); }
    catch (e) { DRN.err = 'step ' + e.message; drnGone(D, false); } }
  for (const [k, G] of DRN.ghost) { if (now - G.lastT > 1500 || G.dead) { if (!G.dead) scene.remove(G.m); DRN.ghost.delete(k); continue; }
    G.pos.x = damp(G.pos.x, G.tp[0], 12, dt); G.pos.y = damp(G.pos.y, G.tp[1], 12, dt); G.pos.z = damp(G.pos.z, G.tp[2], 12, dt);
    G.yaw = damp(G.yaw + wrapA(G.tyaw - G.yaw), G.tyaw, 10, dt); G.bank = damp(G.bank, G.tbank, 10, dt); G.u = damp(G.u, G.tu, 8, dt); drnLook(G, dt);
    if (G.kind === 'radar' && G.u > .5 && drnMineTeam(G)) drnRadarReveal(1); }
  if (NET.on && NET.myId != null && now - DRN.netT > DRN.hz) { DRN.netT = now; const L = []; for (const D of DRN.list) if (!D.dead) L.push([D.uid, D.kind, r4(D.pos.x), r4(D.pos.y), r4(D.pos.z), r4(D.yaw), r4(D.bank), Math.round(D.u * 100) / 100, D.hp, D.bot ? D.bot.i : -1]);
    if (L.length) netEv('drn', { L }); } }
function drnLook(D, dt) { const m = D.m; m.rotation.set(0, 0, 0); m.rotateY(D.yaw); m.rotateZ(D.bank); m.rotateX(D.pitch || 0);
  if (D.kind === 'radar') { drnRadarPose(m, D.u, dt, 40 * D.u); if (D.ph === 'ball' && !D.ghost) { m.rotateX(D.t * 9); } m.scale.setScalar(.75 + (RADAR.scale - .75) * D.u * (D.leaveK ?? 1)); }
  else if (typeof drnHelperPose === 'function') drnHelperPose(D, dt);
  const U = m.userData; if (U.lamp) U.lamp.visible = Math.sin((clock + (D.seed || 0)) * 7) > .3;
  if (U.hullM) { D.flash = Math.max(0, (D.flash || 0) - dt * 6); U.hullM.emissive.setRGB(D.flash * 1.6, D.flash * 1.6, D.flash * 1.8); } }
// ---- the RADAR's flight: ballistic up -> unfold at the top (a clack + rotor spin-up) -> climb to its altitude and circle -> leave when its time is up
function drnRadarStep(D, dt) { const own = D.bot ? D.bot.pos : player.pos;
  if (D.ph === 'ball') { D.vel.y -= 20 * dt; D.pos.addScaledVector(D.vel, dt); if (D.vel.y <= 1.5 || D.t > .9) { D.ph = 'open'; D.pt = 0; drnSfx(D, 'open'); } return; }
  // the centre it circles drifts after its owner; the altitude is over the owner (never inside a block)
  D.c.x = damp(D.c.x, own.x, RADAR.drift, dt); D.c.z = damp(D.c.z, own.z, RADAR.drift, dt); D.c.y = Math.max(D.c.y, own.y);
  if (D.ph === 'open') { D.pt += dt; D.u = Math.min(1, D.pt / RADAR.unfold); D.vel.multiplyScalar(Math.exp(-4 * dt)); D.pos.addScaledVector(D.vel, dt); D.yaw += dt * 3 * (1 - D.u);
    if (D.u >= 1) { D.ph = 'fly'; D.ang = Math.atan2(D.pos.x - D.c.x, D.pos.z - D.c.z); } drnRadarReveal(1, drnTeamOf(D)); return; }
  const left = D.dur - D.t; if (left <= 0 && D.ph !== 'leave') { D.ph = 'leave'; D.lt = 0; }
  if (D.ph === 'leave') { D.lt += dt; D.pos.y += dt * (4 + D.lt * 8); D.leaveK = Math.max(0, 1 - D.lt / 1.6); if (D.lt > 1.6) drnGone(D, false); return; }
  D.ang += RADAR.w * dt; const R = RADAR.r, ty = D.c.y + RADAR.alt + Math.sin(D.t * 1.3) * .35;
  const tx = D.c.x + Math.sin(D.ang) * R, tz = D.c.z + Math.cos(D.ang) * R;
  const ax = (tx - D.pos.x) * 6 - D.vel.x * 3.2, ay = (ty - D.pos.y) * 4 - D.vel.y * 3, az = (tz - D.pos.z) * 6 - D.vel.z * 3.2;
  D.vel.x += ax * dt; D.vel.y += ay * dt; D.vel.z += az * dt; D.pos.addScaledVector(D.vel, dt);
  if (wSolid(D.pos)) { D.pos.y += 3 * dt; D.vel.y = Math.max(D.vel.y, 2); D.c.y += 2 * dt; }
  const hs = Math.hypot(D.vel.x, D.vel.z); if (hs > .3) D.yaw = damp(D.yaw + wrapA(Math.atan2(D.vel.x, D.vel.z) - D.yaw), Math.atan2(D.vel.x, D.vel.z), 3, dt);
  D.bank = damp(D.bank, -clamp(hs * RADAR.w * .12, 0, .35), 3, dt);
  drnRadarReveal(1, drnTeamOf(D)); }
// ---- THE REVEAL (JAX.radarReveal(seconds, team)): the minimap shows every enemy while it runs. `team` = whose maps (omitted = mine).
function drnTeamKey() { return NET.on && NET.match && NET.match.teams ? netTeam(NET.myId) : BOT.youTeam; }
function drnTeamOf(D) { return D.bot ? (botHostile(BOT.you, D.bot) ? 'foe' : drnTeamKey()) : drnTeamKey(); }
function drnRadarReveal(sec, team) { if (team != null && team !== 'mine' && team !== drnTeamKey()) return false; const until = performance.now() + Math.max(0, +sec || 0) * 1000;
  if (until > DRN.reveal) DRN.reveal = until; try { radarReveal(Math.max(0, +sec || 0), 'all'); } catch (e) {} /* the co-op worker's MAP ENEMIES hook (11b): heroes hidden in REAL mode show too (the team was checked above) */ return true; }
function drnRadarOn() { return performance.now() < DRN.reveal; }
// 11b mapDraw: the enemies as red diamonds (out to the rim), a slow sweep, a small UAV tag
function drnMapDraw(g, sx, sy, Cx, Cy, Rp, now) { if (!drnRadarOn()) return; const P = player.pos, R2 = MAP.R * 2.2, sw = (now / 2200) % 1 * 6.2832;
  g.save(); g.globalAlpha = .16; g.strokeStyle = '#ff5a5a'; g.lineWidth = 1; g.beginPath(); g.arc(Cx, Cy, Rp * .5, 0, 6.2832); g.stroke();
  for (let k = 0; k < 10; k++) { g.globalAlpha = .22 * (1 - k / 10); g.beginPath(); g.moveTo(Cx, Cy); g.arc(Cx, Cy, Rp - 2, sw - (k + 1) * .07, sw - k * .07); g.closePath(); g.fillStyle = '#ff4a4a'; g.fill(); }
  const mark = (x, z, big) => { let X = sx(x, z) - Cx, Y = sy(x, z) - Cy; const L = Math.hypot(X, Y), M = Rp - 5; let out = 0; if (L > M) { X *= M / L; Y *= M / L; out = 1; }
    const a = Math.atan2(Y, X), lag = ((sw - a) % 6.2832 + 6.2832) % 6.2832, lit = 1 - Math.min(1, lag / 4); const r = (big ? 3.6 : 2.6) * (out ? .8 : 1);
    g.globalAlpha = (out ? .55 : .75) + .25 * lit; g.beginPath(); g.moveTo(X + Cx, Y + Cy - r); g.lineTo(X + Cx + r, Y + Cy); g.lineTo(X + Cx, Y + Cy + r); g.lineTo(X + Cx - r, Y + Cy); g.closePath();
    g.fillStyle = big ? '#ff2a5a' : '#ff3b3b'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.8)'; g.stroke(); };
  for (const G of golems) { if (!G.alive || !G.pos || G.drop > 0) continue; if (Math.abs(G.pos.x - P.x) > R2 || Math.abs(G.pos.z - P.z) > R2) continue; mark(G.pos.x, G.pos.z, !!(G.robot || G.mech)); }
  try { for (const B of BOT.list) if (!B.down && B.pos && botHostile(BOT.you, B)) mark(B.pos.x, B.pos.z, true); } catch (e) {}
  if (NET.on && NET.vs) for (const id of netHumanIds()) { const Q = NET.peers[id]; if (Q && Q.model && Q.model.visible && !netMate(id)) mark(Q.model.position.x, Q.model.position.z, true); }
  g.globalAlpha = .9; g.fillStyle = '#ff6a6a'; g.font = '900 8px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('UAV', Cx, Cy + Math.min(Rp * .62, 30)); g.restore(); }
// ---- HITS
function drnHitR(D) { return D.kind === 'radar' ? RADAR.hitR * (.6 + .4 * D.u) : (typeof HELPER !== 'undefined' ? HELPER.hitR : .4); }
function droneShot(p, dir, dmg) { if (!DRN.list.length && !DRN.ghost.size) return false; const sh = BOT.shooter || BOT.you; let hit = null;
  drnAll(D => { if (hit || D.ph === 'leave') return; const r = drnHitR(D); if (Math.abs(p.x - D.pos.x) > r || Math.abs(p.y - D.pos.y) > r || Math.abs(p.z - D.pos.z) > r) return; if (p.distanceTo(D.pos) > r || !drnFoe(sh, D)) return; hit = D; });
  if (!hit) return false; droneHurt(hit, dmg, dir, sh, p.clone()); return true; }
function drnBlast(p, R) { const sh = BOT.shooter || BOT.you; drnAll(D => { const d = D.pos.distanceTo(p); if (d < R + drnHitR(D) && drnFoe(sh, D)) droneHurt(D, d < R * .5 ? 4 : 2.5, D.pos.clone().sub(p), sh, null); }); }
function drnBolt(B) { if (!DRN.list.length && !DRN.ghost.size) return false; let hit = null; drnAll(D => { if (!hit && D.pos.distanceTo(B.p) < drnHitR(D) + .35) hit = D; }); if (!hit) return false; droneHurt(hit, 1.5, B.v.clone().normalize(), 'enemy', B.p.clone()); return true; }
function droneHurt(D, dmg, dir, by, at) { if (D.dead) return; D.flash = 1; const p = at || D.pos.clone();
  for (let q = 0; q < 6; q++) spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(.15, .3), rand(.12, .2), 8 + (q % 4), [1.8, 1.5, .9], { drag: 3 });
  try { sfxSet('imp_metal', .3 * clamp(1 - D.pos.distanceTo(player.pos) / 45, .15, 1), 1.2, 1.4); } catch (e) {}
  const mine = by === BOT.you, kill = !D.ghost && D.hp - dmg <= 0;
  if (mine) try { onHit({ type: 'enemy', ref: D }, dmg, dir || _dV.set(0, 0, 1), 'bullet', p, { mine: true, killed: kill }); } catch (e) {}
  if (D.ghost) { const now = performance.now(); D.acc = (D.acc || 0) + dmg; if (now - (D.hOut || 0) > 90) { D.hOut = now; netEv('drnh', { to: D.okey.split(':')[0], u: D.uid, dmg: Math.round(D.acc * 100) / 100 }); D.acc = 0; } return; }
  D.hp -= dmg; if (D.bot && by && by !== 'enemy' && D.bot.brain) { D.bot.brain.hurtBy = by; D.bot.brain.hurtAt = BOT.t; }
  if (D.hp <= 0) { if (mine && D.bot) { try { lootToast('DRONE DOWN', 0xff6a5a); } catch (e) {} } drnGone(D, true); } }
// ---- THE END: gone quietly (time up), or SHATTERED (shot down): each part breaks off like a hive piece, sparks, a crunch, its bits fall
function drnShatter(m, at) { m.updateMatrixWorld(true); const parts = []; m.traverse(o => { if (o.isMesh && o.visible) parts.push(o); });
  const c = m.getWorldPosition(new THREE.Vector3()), _g = new THREE.Vector3(); let left = 34; /* each part breaks into small pieces of its own colour, flung out from the centre (a hive piece's chunks were far too big at this size) */
  for (const o of parts) { const mat = [].concat(o.material)[0], col = mat && mat.color ? mat.color.getHex() : 0x2a2d36, n = o.geometry.attributes.position.count; o.visible = false;
    for (let q = 0; q < 4 && left > 0; q++, left--) { o.getVertexPosition(Math.floor(Math.random() * n), _g); _g.applyMatrix4(o.matrixWorld); const out = _g.clone().sub(c); out.y = Math.max(out.y, 0) + .3; out.normalize();
      spawnDebris(_g.x, _g.y, _g.z, out.x * rand(3, 7), out.y * rand(2, 6), out.z * rand(3, 7), jitter(col, .08), rand(.04, .11), rand(2, 3.5), 12); } }
  for (let q = 0; q < 16; q++) spark(c.clone(), new THREE.Vector3(rand(-6, 6), rand(-1, 6), rand(-6, 6)), rand(.3, .6), rand(.18, .3), 8 + (q % 4), q % 3 ? [1.8, 1.2, .5] : [2.2, 2, 1.6], { drag: 2, rise: -8 });
  for (let q = 0; q < 10; q++) spawnDebris(c.x + rand(-.3, .3), c.y + rand(-.2, .2), c.z + rand(-.3, .3), rand(-5, 5), rand(1, 6), rand(-5, 5), q % 3 ? 0x2a2d36 : 0x15171d, rand(.05, .14), rand(2, 3.5), 12);
  const v = clamp(1 - c.distanceTo(player.pos) / 50, .15, 1); try { sfxSet('clang', .5 * v, .9, 1.1); sfxSet('imp_glass', .4 * v, 1, 1.2); sfxSet('crash', .35 * v, 1.1, 1.3); } catch (e) {}
  if (c.distanceTo(player.pos) < 14) shake = Math.max(shake, .08); }
function drnGone(D, shattered) { if (D.dead) return; D.dead = true; if (shattered) drnShatter(D.m, D.pos.clone().add(_dV.set(rand(-1, 1), 1, rand(-1, 1)))); scene.remove(D.m);
  if (!D.ghost && NET.on && NET.myId != null) netEv('drnx', { u: D.uid, x: shattered ? 1 : 0 });
  if (!D.ghost && !D.bot && shattered) { try { lootToast(D.kind === 'radar' ? 'RADAR DRONE DOWN' : 'DRONE DOWN', 0xff6a5a); } catch (e) {} } }
function drnSfx(D, k) { const v = clamp(1 - D.pos.distanceTo(player.pos) / 40, 0, 1); if (v < .05) return; try { if (k === 'open') { sfxSet('clang', .3 * v, 1.6, 1.8); sfxSet('ui', .35 * v, .7, .8); sfxSet('whoosh', .3 * v, 1.3, 1.5); } } catch (e) {} }
// ---- ONLINE (11_net netEvent -> drnNetEv): the owner's states / gone / hits
function drnNetEv(P, m) { const id = String(m.id);
  if (m.e === 'drn') { const now = performance.now(), seen = new Set();
    for (const s of m.L || []) { const key = id + ':' + s[0]; seen.add(key); let G = DRN.ghost.get(key);
      if (!G) { const mm = drnMesh(s[1]); mm.position.set(s[2], s[3], s[4]); scene.add(mm); G = { ghost: true, uid: s[0], kind: s[1], m: mm, pos: mm.position, yaw: s[5], bank: s[6], u: s[7], tp: [0, 0, 0], tyaw: 0, tbank: 0, tu: 0, hp: s[8], seed: Math.random() * 100, flash: 0, ph: 'fly', vel: new THREE.Vector3() };
        DRN.ghost.set(key, G); }
      G.okey = s[9] >= 0 ? id + ':b' + s[9] : id; G.tp[0] = s[2]; G.tp[1] = s[3]; G.tp[2] = s[4]; G.tyaw = s[5]; G.tbank = s[6]; G.tu = s[7]; G.hp = s[8]; G.lastT = now; }
    for (const [k, G] of DRN.ghost) if (k.startsWith(id + ':') && !seen.has(k) && now - G.lastT > 400) { scene.remove(G.m); DRN.ghost.delete(k); } return true; }
  if (m.e === 'drnx') { const key = id + ':' + m.u, G = DRN.ghost.get(key); if (G) { G.dead = true; if (m.x) drnShatter(G.m, G.pos.clone().add(_dV.set(0, 1, 0))); scene.remove(G.m); DRN.ghost.delete(key); } return true; }
  if (m.e === 'drnh') { const D = DRN.list.find(d => d.uid === m.u && !d.dead); if (D) droneHurt(D, +m.dmg || 1, _dV.set(0, 0, 1), 'remote', null); return true; }
  return false; }
// ---- ENEMIES: a mech in reach winds its plasma bolt at a drone (04 mechThink); the bolt hits drones on the way (04 updateMechShots -> drnBolt)
function drnLure(G) { if (!DRN.list.length && !DRN.ghost.size) return null; let best = null, bd = 24; const e = _dV2.set(G.pos.x, G.pos.y + 1.2, G.pos.z);
  drnAll(D => { if (D.ph === 'ball' || D.ph === 'leave') return; const d = D.pos.distanceTo(e); if (d < bd && losClear(e.clone(), D.pos.clone())) { bd = d; best = D; } });
  return best; }
function drnMechAim(G, f) { const D = G.drnT && !G.drnT.dead ? G.drnT : null; G.drnT = null; if (D) return D.pos.clone().add(_dV3.set(D.vel ? D.vel.x * .3 : 0, 0, D.vel ? D.vel.z * .3 : 0)); return player.pos.clone().add(new THREE.Vector3(0, .9, 0)); }
function drnMechWant(G) { const D = drnLure(G); if (!D) return false; const dp = Math.hypot(player.pos.x - G.pos.x, player.pos.z - G.pos.z), dd = D.pos.distanceTo(G.pos);
  if (dd < dp || Math.random() < .35) { G.drnT = D; return true; } return false; }
// ---- BOTS: a drone drop = thrown at once; a hostile drone = a (low-priority) target
function drnBotTake(B, D) { if (!PWD[D.sub] || !PWD[D.sub].drone) return false; if (DRN.list.some(d => d.bot === B && d.kind === D.sub && !d.dead)) return false; return droneThrow(D.sub, B); }
function drnBotWants(B, D) { return D.type === 'power' && PWD[D.sub] && PWD[D.sub].drone && !DRN.list.some(d => d.bot === B && !d.dead); }
function drnBotCands(B, out) { drnAll(D => { if (D.ph === 'ball' || D.ph === 'leave' || !drnFoe(B, D)) return; if (D.pos.distanceTo(B.pos) > BOTB.see) return; out.push({ ref: D, p: D.pos, v: D.vel || _bZero, hp: 1, h: 0, golem: true }); }); }
// ---- loot: a drop of a drone power-up (05g lootRoll 'drone'), which kind
function droneRollKind() { return pickOf(Math.random, DRN.kinds); }
// ---- perf (PLAYER & MOVES) + debug
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const btn = (lab, f) => { const b = document.createElement('button'); b.textContent = lab; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(b); sfxSet('ui', .4, 1.1, 1.2); }); perfRow('PLAYER & MOVES', b); return b; };
  btn('DRONE SPAWN: RADAR (throw now)', () => droneThrow('radar'));
  btn('DRONE IN HAND: RADAR (rail)', () => { invAdd('radar', null); });
  const sl = (lab, get, set, lo, hi, st, u) => { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = get(); inp.style.flex = '1';
    const l = () => t.textContent = lab + ' ' + get() + u; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { set(+inp.value); l(); drnSave(); }); r.append(t, inp); perfRow('PLAYER & MOVES', r); };
  sl('RADAR TIME', () => RADAR.dur, v => RADAR.dur = v, 5, 60, 1, ' s'); sl('RADAR HP', () => RADAR.hp, v => RADAR.hp = v, 1, 20, 1, '');
  sl('DRONE DROPS', () => DRN.dropW, v => DRN.dropW = v, 0, 12, 1, ' (loot weight)');
  if (window.JAX) { window.JAX.drone = { DRN, RADAR, throw: droneThrow, spawn: (k = 'radar') => droneThrow(k), give: (k = 'radar') => invAdd(k, null), list: DRN.list, ghost: DRN.ghost, reveal: drnRadarReveal, on: drnRadarOn, shot: (p, dir, dmg = 1) => droneShot(p, dir, dmg), net: drnNetEv, hurt: (D, n = 1) => droneHurt(D, n, new THREE.Vector3(0, 0, 1), 'enemy', null) }; } }, 0);
