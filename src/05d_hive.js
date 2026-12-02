// ---------------------------------------------------------------- THE HIVE SECTOR (build 216+, a new game loop, sandbox first: ?sb=hive)
// (his: "I loved the little new bomb guys... I'll make more in the same vein -- flyers and ground ones -- and HIVES for them: an electronic
// robotic hive they spawn from. An area is powered by these hubs. They keep regenerating guys until you kill the hub, then they stop. Picture
// four hubs, each at the centre point of a side of a square, with a grid of lines connecting them, and at the centre a big CENTRAL BEACON --
// a big mechanical thing, big wires. Kill all four power hubs (which are also shooting out these enemies) and the main thing bursts open and
// you can get the POWER CRYSTAL inside... The grid doesn't have to be on the ground or a square: one hub could be up on a building...")
// THE SYSTEM (his models drop in later -- everything visual below is a STAND-IN made of shared-material primitives):
//  * A SECTOR is data (HIVE.sectors): an id, the beacon position, and a table of HUBS -- each {p: [x, y, z] (its foot, any height: a roof,
//    the ground, a platform), kind (the enemy it spawns: a key of HIVE_KINDS -- only 'flyer' exists now), optional via: [[x, y, z]...] (the
//    conduit's route; else auto)}. The sector REMEMBERS (HIVE.mem[id]): dead hubs stay dead, an opened beacon stays open, a taken crystal is gone.
//  * HUBS: HP (HIVE.hubHp), hit sparks + metal, a SPAWN CYCLE (its iris opens with a flash, an enemy is launched out of it; at most HIVE.cap of
//    its own alive at once; it keeps refilling while it lives and she is within HIVE.wake). Death: the game's explode, debris, its parts fly off
//    (robotBits), a burst of power; the wreck (its base) stays.
//  * CONDUITS: a cable from each hub to the beacon, routed in 3D (out from the hub, down / up to the beacon's port height, in), light pulses
//    flowing to the beacon while the hub lives; a dead hub's line goes dark and spits sparks.
//  * THE BEACON: sealed while any hub lives (shots ping off), a ring of status segments (one lit per living hub). All dead = it BURSTS OPEN
//    (rumble, a growing shake, sparks out of the seams, the panels blow off as debris, light) and the POWER CRYSTAL rises out of the core;
//    she walks into it: a hold-up beat (hit-stop), a jingle, a big burst of power. The sector is CLEARED: the lines relight friendly (cyan)
//    and the pulses flow back out to the hubs.
//  * ENEMIES a hub spawns go through the game's normal kill paths (a flyer is a flyer); its home carries .hive so it never respawns on its own.
// Hooks elsewhere (one line each): bulletHit / tpsTarget / melee (09_combat), explode (03_fx), the frame (10_update), the flyer respawn (04b).
// Debug: JAX.hive = { S, info(), kill(i), hurt(i, d), tp(i | 'beacon') }.
const HIVE = { hubHp: 24, cap: 2, cd: [4.5, 7.5], first: 2.5, open: .55, wake: 42, sleep: 110, pulses: 5, pulseV: 7, portY: 2.6, beaconR: 3.2,
  power: { hub: 20, crystal: 120 }, burst: 1.8, take: 1.9,
  sectors: [{ id: 'sb', sb: 1, beacon: [30, 0, -38], hubs: [
    { p: [30, 0, -24], kind: 'flyer' },             // N: on the ground
    { p: [44, 7, -38], kind: 'flyer', out: 3.8 },   // E: up on a rooftop (the sandbox tower, 7 m)
    { p: [30, 3, -52], kind: 'flyer', out: 2.4 },   // S: on a raised platform (3 m, a step up to it)
    { p: [16, 4.5, -38], kind: 'flyer', out: 1.8 }, // W: on a ledge on a pillar (4.5 m)
  ] }],
  mem: {}, live: [] };
// the enemy kinds a hub can spawn: spawn(x, y, z, home) -> the enemy (or null while its model loads), alive(e)
const HIVE_KINDS = {
  flyer: { spawn(x, y, z, home) { const F = spawnFlyer(x, z, home); if (!F) return null; F.root.position.set(x, y, z); F.vel.set(rand(-2, 2), 7, rand(-2, 2)); F.G.pos.copy(F.root.position); return F; },
    mine: (home) => flyers.filter(f => f.alive && f.home === home).length },
  // (build 553) GOLEMS (ground) from a hive in the world: walked out of its foot toward the beacon side, then they hunt her like any golem
  golem: { cap: 2, ground: 1, spawn(x, y, z, home, H) { const o = H ? H.out : null, gx = o ? o.x : x, gz = o ? o.z : z; const G = addGolem(gx, gz, 1.2); if (!G) return null; G.hiveHome = home; return G; },
    mine: (home) => golems.filter(g => g.alive && g.hiveHome === home).length },
  // (build 328) WASPS from a hive (the cube): launched out of its mouth, they keep the hive as home (they circle back to it when she is out of sight)
  wasp: { cap: 3, spawn(x, y, z, home, H) { if (!WASPGLB) { if (!HIVE.wLoad) { HIVE.wLoad = 1; gltfLoader.load(WASP.file + '?v=' + BUILD, g => { if (!WASPGLB) WASPGLB = g; }, undefined, e => console.warn('wasp', e)); } return null; }
      const W = spawnWasp(x, z, home); if (!W) return null; W.root.position.set(x, y, z); W.homeW = H ? H.b0.clone() : new THREE.Vector3(x, y, z); W.lastOk = W.root.position.clone();
      if (H) W.vel.copy(H.up).multiplyScalar(6); W.G.pos.copy(W.root.position); return W; },
    mine: (home) => wasps.filter(w => w.alive && w.home === home).length },
};
// ---- shared materials + geometry (one set for every sector)
const HVM = {
  metal: new THREE.MeshStandardMaterial({ color: 0x2a2833, roughness: .45, metalness: .7 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x5b5866, roughness: .35, metalness: .8 }),
  wreck: new THREE.MeshStandardMaterial({ color: 0x18161c, roughness: .8, metalness: .4 }),
  hot: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .45, 1.6), toneMapped: false }),   // the hive's neon (magenta: hostile)
  flash: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.5, 4.5), toneMapped: false }),   // a spawn / a hit
  dead: new THREE.MeshBasicMaterial({ color: 0x1c0c16 }),
  friend: new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 2.6, 2.2), toneMapped: false }), // cleared (cyan)
  cable: new THREE.MeshStandardMaterial({ color: 0x3a3744, roughness: .5, metalness: .6, emissive: 0x2a0820 }), // (build 220: was near-black -- read as floating black dashes against the sky)
  pulse: new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, .8, 2.4), toneMapped: false }),
  pulseF: new THREE.MeshBasicMaterial({ color: new THREE.Color(.7, 3.8, 3.2), toneMapped: false }),
  gem: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 3.4, 4), toneMapped: false }),
  gemShell: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .9, 1.4), toneMapped: false, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }),
};
const HVG = {
  hubBase: new THREE.CylinderGeometry(1.05, 1.25, .7, 8).translate(0, .35, 0),
  hubBody: new THREE.CylinderGeometry(.62, .8, 1.5, 8).translate(0, 1.45, 0),
  hubBand: new THREE.CylinderGeometry(.84, .84, .12, 8, 1, true),
  hubFin: new THREE.BoxGeometry(.14, 1.7, .55).translate(0, 1.3, 0),
  hubCollar: new THREE.TorusGeometry(.62, .1, 6, 16).rotateX(Math.PI / 2),
  petal: new THREE.BoxGeometry(.5, .1, .62).translate(0, 0, .31),
  eye: new THREE.CylinderGeometry(.34, .34, .06, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  pulse: new THREE.BoxGeometry(.42, .42, .42), // (build 220) big enough to read at 40 m
  cross: mergeGeometries([new THREE.BoxGeometry(.42, .07, 1), new THREE.BoxGeometry(.07, .42, 1)]), // a conduit's neon: four lips proud of the sheath, lit from any angle
  collar: new THREE.BoxGeometry(.46, .46, .46),
};
const HUB_H = 2.4, HUB_R = .9;
const _hv = new THREE.Vector3(), _hw = new THREE.Vector3();
function hiveMem(id) { return HIVE.mem[id] || (HIVE.mem[id] = { dead: [], open: false, taken: false }); }
// ---- a hub (stand-in): an octagonal base, a body with two neon bands, four fins, a collar, an IRIS of four petals over a glowing eye
function hubMake(S, i, D) { const g = new THREE.Group(), [x, y, z] = D.p, up = new THREE.Vector3(...(D.up || [0, 1, 0])).normalize(), k = D.k || 1; g.position.set(x, y, z); /* (build 328) any surface: its axis along D.up (a cube face), D.k its size */
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, 6.28))); g.scale.setScalar(k);
  const mk = (geo, mat, par = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; par.add(m); return m; };
  const base = mk(HVG.hubBase, HVM.metal), body = mk(HVG.hubBody, HVM.trim), bands = [];
  for (const by of [1.05, 1.75]) { const b = mk(HVG.hubBand, HVM.hot); b.position.y = by; b.scale.set(1 - (by - 1) * .18, 1, 1 - (by - 1) * .18); b.castShadow = false; bands.push(b); }
  const fins = []; for (let k = 0; k < 4; k++) { const f = mk(HVG.hubFin, HVM.metal); f.rotation.y = k * Math.PI / 2 + Math.PI / 4; f.position.set(Math.sin(f.rotation.y) * .78, 0, Math.cos(f.rotation.y) * .78); fins.push(f); }
  const collar = mk(HVG.hubCollar, HVM.trim); collar.position.y = 2.22;
  const eye = mk(HVG.eye, HVM.hot); eye.position.y = 2.16; eye.castShadow = false;
  const petals = []; for (let k = 0; k < 4; k++) { const h = new THREE.Group(); h.rotation.y = k * Math.PI / 2; h.position.y = 2.26; g.add(h);
    const hinge = new THREE.Group(); hinge.position.z = -.31; h.add(hinge); mk(HVG.petal, HVM.metal, hinge); petals.push(hinge); }
  scene.add(g);
  const H = { S, i, D, g, base, body, bands, fins, collar, eye, petals, kind: D.kind || 'flyer', hp: HIVE.hubHp, alive: true, cd: HIVE.first + i * .8, st: 'idle', st_t: 0, jolt: 0, flashT: 0,
    home: Object.assign([x, z], { hive: true }), up, k, b0: g.position.clone(), mouth: g.position.clone().addScaledVector(up, 2.5 * k), c: g.position.clone().addScaledVector(up, 1.2 * k), t: rand(0, 9) };
  H.col = { min: new THREE.Vector3(), max: new THREE.Vector3() }; hubCol(H, 2.1); STATIC.push(H.col); // she can't walk through it (or stand on it)
  return H; }
function hubCol(H, h) { const k = H.k, a = new THREE.Vector3(Math.abs(H.up.x), Math.abs(H.up.y), Math.abs(H.up.z)), half = new THREE.Vector3();
  for (const ax of ['x', 'y', 'z']) half[ax] = a[ax] > .5 ? h * k / 2 : .85 * k; const ctr = H.b0.clone().addScaledVector(H.up, h * k / 2); H.col.min.copy(ctr).sub(half); H.col.max.copy(ctr).add(half); }
function hubWreck(H) { // what is left of a dead hub: the base, dark; everything neon off
  H.alive = false; for (const m of [H.body, H.collar, ...H.fins, ...H.petals]) m.visible = false; for (const b of H.bands) b.visible = false; H.eye.visible = false; H.base.material = HVM.wreck;
  hubCol(H, .7); }
function hubRevive(H) { // (build 328) everything regenerates: the hub grows back whole (cube hives, after HIVE.regen s)
  H.alive = true; H.hp = HIVE.hubHp; H.st = 'idle'; H.cd = HIVE.first; H.deadT = 0; for (const m of [H.body, H.collar, ...H.fins, ...H.petals, ...H.bands, H.eye]) m.visible = true; H.base.material = HVM.metal; hubCol(H, 2.1);
  const M = hiveMem(H.S.D.id), j = M.dead.indexOf(H.i); if (j >= 0) M.dead.splice(j, 1); if (H.S.onHubBack) H.S.onHubBack(H);
  for (let q = 0; q < 20; q++) spark(H.c, H.up.clone().multiplyScalar(rand(2, 6)).add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))), rand(.4, .7), rand(.3, .5), 8 + Math.floor(rand(0, 4)), [2.6, .6, 1.9], { drag: 2 }); sfxSet('powerup', .3, .6, .7); }
// ---- the sandbox: the structures his hubs sit on (a tower, a platform + step, a pillar with a ledge) -- in the world these are the city's own
function hiveSandbox(S) { const cur = CUR; CUR = null; const col = 0x8f8a80;
  const E = S.hubs[1].p, So = S.hubs[2].p, W = S.hubs[3].p;
  addStatic(E[0], E[1] / 2, E[2], 6, E[1], 6, col);                        // the tower (its roof = the E hub)
  addStatic(So[0], So[1] / 2, So[2], 4.5, So[1], 4.5, col); addStatic(So[0] + 3.4, .75, So[2], 2.4, 1.5, 2.4, col); // the platform + a step up
  addStatic(W[0] - .6, (W[1] - .4) / 2, W[2], 1.4, W[1] - .4, 1.4, col); addStatic(W[0], W[1] - .2, W[2], 3.4, .4, 3.4, 0x9a9488); // the pillar + its ledge
  addStatic(W[0] - 2.6, 1, W[2] + 2.2, 2, 2, 2, col); // a crate-step toward the ledge
  CUR = cur; }
function hiveBuild(D) { const M = hiveMem(D.id), S = { D, M, hubs: [], c: new THREE.Vector3(...D.beacon), awake: true, t: 0 };
  if (D.sb) hiveSandbox(D);
  D.hubs.forEach((h, i) => { const H = hubMake(S, i, h); S.hubs.push(H); if (M.dead.includes(i)) hubWreck(H);
    const dx = S.c.x - H.b0.x, dz = S.c.z - H.b0.z, l = Math.hypot(dx, dz) || 1; H.out = new THREE.Vector3(H.b0.x + dx / l * 1.9 * H.k, H.b0.y, H.b0.z + dz / l * 1.9 * H.k); }); /* (build 553) where a ground kind walks out */
  if (!D.noBeacon && typeof hiveBeaconMake === 'function') hiveBeaconMake(S);
  HIVE.live.push(S); try { warmObj(S.hubs[0].g); } catch (e) {} // compile the hive's materials now, not on first sight
  return S; }
// ---- hits: a world point inside a live hub (its cylinder); the beacon adds its own
function hiveAt(p, pad = 0) { for (const S of HIVE.live) { if (!S.awake) continue;
    for (const H of S.hubs) { if (!H.alive) continue; _hv.subVectors(p, H.b0); const h = _hv.dot(H.up); if (h < -pad || h > HUB_H * H.k + pad) continue; /* along its own axis (any face) */
      if (_hv.addScaledVector(H.up, -h).length() < HUB_R * H.k + pad) return H; }
    if (S.beaconAt) { const B = S.beaconAt(p, pad); if (B) return B; } } return null; }
function hiveHurt(H, dmg, p) { if (H.beacon) { H.hurt(dmg, p); return; } if (!H.alive) return; if (NET.coop && netCoopHive(H, dmg, p)) return; /* ONLINE CO-OP (11_net) */ H.hp -= dmg; H.jolt = .14; H.flashT = .06;
  for (let q = 0; q < 6; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.2, .4), rand(.25, .45), q < 3 ? q : 12 + (q % 4), q % 2 ? [2.2, .5, 1.6] : [2, 1.3, .5], { drag: 3 });
  sfxSet('imp_metal', .5, .8, 1); if (Math.random() < .35) sfxSet('clang', .25, 1.1, 1.3);
  if (H.hp <= 0) hubDie(H); }
function hiveBlast(p, R) { for (const S of HIVE.live) { if (!S.awake) continue;
    for (const H of S.hubs) if (H.alive && H.c.distanceTo(p) < R + 1.4) hiveHurt(H, 8, H.c.clone().lerp(p, .3));
    if (S.beaconBlast) S.beaconBlast(p, R); } }
function hubDie(H) { netCoopHubDie(H); /* ONLINE CO-OP: the host tells the guests (11_net) */ const S = H.S, c = H.c.clone(); H.hp = 0; hiveMem(S.D.id).dead.includes(H.i) || hiveMem(S.D.id).dead.push(H.i);
  // its parts fly off (body, fins, collar, petals) as the game's robot bits, then the wreck stays
  const fling = m => { const o = m.clone(); m.getWorldPosition(o.position); m.getWorldQuaternion(o.quaternion); scene.add(o); const d = o.position.clone().sub(c); d.y = Math.max(d.y, 0) + .4; d.normalize();
    robotBits.push({ o, v: d.multiplyScalar(rand(4, 8)).add(new THREE.Vector3(0, rand(3, 6), 0)), w: new THREE.Vector3(rand(-9, 9), rand(-7, 7), rand(-9, 9)), t: 0, small: 1 }); };
  for (const m of [H.body, H.collar, ...H.fins]) fling(m); for (const h of H.petals) fling(h.children[0]);
  while (robotBits.length > 70) { const b = robotBits.shift(); scene.remove(b.o); }
  hubWreck(H);
  explode(c, 3, 1.2, 1, false); // (its own blast can't hit it again: it is already dead)
  for (let q = 0; q < 14; q++) spawnDebris(c.x, c.y + rand(-.5, 1), c.z, rand(-5, 5), rand(2, 7), rand(-5, 5), q % 3 ? 0x2a2833 : 0x5b5866, rand(.15, .4), rand(2.5, 5), 10);
  for (let q = 0; q < 18; q++) spark(c, new THREE.Vector3(rand(-6, 6), rand(1, 8), rand(-6, 6)), rand(.4, .7), rand(.3, .55), 8 + Math.floor(rand(0, 4)), [2.6, .5, 1.8], { drag: 2, rise: -6 });
  powerBurst(c, HIVE.power.hub); sfxSet('imp_metal', .7, .6, .75); shake = Math.max(shake, .35); haptic(40);
  if (S.onHubDead) S.onHubDead(H); }
// ---- the frame
function hubTick(H, dt, near) { H.t += dt; const P = player;
  if (H.jolt > 0) { H.jolt = Math.max(0, H.jolt - dt); H.g.position.copy(H.b0).addScaledVector(H.up, Math.sin(H.jolt * 95) * H.jolt * .35); }
  if (H.flashT > 0) H.flashT -= dt;
  // the spawn cycle: idle (count down) -> open (the iris opens, the eye flashes) -> launch -> close
  const K = HIVE_KINDS[H.kind]; let open = 0;
  if (H.st === 'idle') { if (near && K) { H.cd -= dt; if (H.cd <= 0) { if (K.mine(H.home) < (K.cap || HIVE.cap)) { H.st = 'open'; H.st_t = 0; sfxSet('whoosh', .25, .7, .8); flyBeep(H.mouth, 600, .1); } else H.cd = 1; } } }
  else if (H.st === 'open') { H.st_t += dt; open = Math.min(1, H.st_t / HIVE.open);
    if (H.st_t >= HIVE.open) { const e = netGuest() ? null : K.spawn(H.mouth.x, H.mouth.y, H.mouth.z, H.home, H); /* ONLINE CO-OP: only the host's hives spawn (11_net) */ H.st = 'close'; H.st_t = 0; H.cd = rand(...HIVE.cd); H.flashT = .18;
      for (let q = 0; q < 14; q++) spark(H.mouth, new THREE.Vector3(rand(-2.5, 2.5), rand(2, 7), rand(-2.5, 2.5)), rand(.3, .6), rand(.25, .5), 8 + Math.floor(rand(0, 4)), [2.6, .6, 1.9], { drag: 2.5 });
      puff(H.mouth, H.up.clone().multiplyScalar(3), .5, .3, 1.2, 0xffd0f0, 0xff3ab0, true, .8, 2); sfxSet('pop', .35, 1.1, 1.3); if (!e) H.cd = 1.5; } }
  else if (H.st === 'close') { H.st_t += dt; open = 1 - Math.min(1, H.st_t / .5); if (H.st_t > .5) H.st = 'idle'; }
  for (const h of H.petals) h.rotation.x = -open * 1.15;
  // the neon breathes; a hit / a spawn flashes it
  const fl = H.flashT > 0 || (H.st === 'open' && (H.st_t * 10) % 1 < .5); H.eye.material = fl ? HVM.flash : HVM.hot; for (const b of H.bands) b.material = H.flashT > 0 ? HVM.flash : HVM.hot;
  H.collar.rotation.z = Math.sin(H.t * 1.7) * .04; }
function hiveTick(dt) { if (selecting) return;
  if (!HIVE.built) { HIVE.built = 1; for (const D of HIVE.sectors) if (!D.sb || /[?&]sb=hive\b/.test(location.search)) { const S = hiveBuild(D);
      if (D.sb) { const P = player; P.pos.set(S.c.x + 10, 0, S.c.z + 17); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.atan2(S.c.x - P.pos.x, S.c.z - P.pos.z); } } } // (build 221, his: "how do I find that area?") ?sb=hive drops her right at the sector, facing the beacon
  if (!HIVE.cubeDone && typeof CZ !== 'undefined' && CZ.on && CZ.built) { HIVE.cubeDone = 1; if (!CZ.bare) hiveCube(); }
  if (window.JAX && !window.JAX.hive) window.JAX.hive = { S: HIVE.live, HIVE, K: HIVE_KINDS, near: () => hiveNear(), gone: HIVE.gone, info: () => HIVE.live.map(S => ({ id: S.D.id, d: Math.round(S.c.distanceTo(player.pos)), kinds: S.hubs.map(H => H.kind[0]).join(''), awake: S.awake, hubs: S.hubs.map(H => H.alive ? H.hp + ':' + H.st : 'x').join(' '), beacon: S.bst, flyers: flyers.filter(f => f.alive && f.home.hive).length })),
    kill: i => { const H = hiveNear()?.hubs[i]; if (H && H.alive) hiveHurt(H, 999, H.c.clone()); }, hurt: (i, d = 5) => { const H = hiveNear()?.hubs[i]; if (H) hiveHurt(H, d, H.c.clone()); },
    tp: w => { const S = hiveNear(); if (!S) return; const P = player, p = Array.isArray(w) ? new THREE.Vector3(...w) : w === 'beacon' ? S.c.clone().add(new THREE.Vector3(0, 0, 7)) : w === 'drum' ? S.c.clone().add(new THREE.Vector3(0, 1.65, .6)) : S.hubs[w].g.position.clone().add(new THREE.Vector3(2.2, .1, 0)); P.pos.copy(p); P.vel.set(0, 0, 0); }, look: (x, z) => { const P = player; camYaw = P.yaw = Math.atan2(x - P.pos.x, z - P.pos.z); } };
  const P = player;
  for (const S of HIVE.live) { const d = Math.hypot(P.pos.x - S.c.x, P.pos.z - S.c.z); S.awake = d < HIVE.sleep; if (S.root) S.root.visible = S.awake; for (const H of S.hubs) H.g.visible = S.awake;
    if (!S.awake) continue; S.t += dt;
    for (const H of S.hubs) if (H.alive) hubTick(H, dt, P.pos.distanceTo(H.b0) < HIVE.wake && !P.down);
      else if (S.D.regen && (H.deadT = (H.deadT || 0) + dt) > S.D.regen && P.pos.distanceTo(H.b0) > 14) hubRevive(H); /* (build 328) never in front of her */
    if (S.tick) S.tick(dt); } }
// ---- CONDUITS: a cable from each hub to the beacon, routed in 3D (out from the hub at its height, down / up to the beacon's port height,
// across on a grid -- x then z -- and in), pylons under the runs that hang in the air, a neon core strip, pulses flowing toward the beacon
function hiveRoute(S, H) { const D = H.D, [x, y, z] = D.p, c = S.c, V = (a, b, d) => new THREE.Vector3(a, b, d);
  const dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, out = D.out ?? 1.4, py = c.y + HIVE.portY;
  const p0 = V(x + ux * .9, y + .45, z + uz * .9), port = V(c.x - ux * HIVE.beaconR, py, c.z - uz * HIVE.beaconR);
  const pts = D.via ? [p0, ...D.via.map(v => V(...v)), port] : [p0, V(x + ux * (.9 + out), p0.y, z + uz * (.9 + out))];
  if (!D.via) { const q = pts[1]; pts.push(V(q.x, py, q.z), V(port.x, py, q.z), port); }
  return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > .05); }
function conduitMake(S, H) { const pts = hiveRoute(S, H), segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    const sh = new THREE.Mesh(HVG.box, HVM.cable); sh.position.copy(mid); sh.quaternion.copy(q); sh.scale.set(.26, .26, len + .26); sh.castShadow = true; S.root.add(sh);
    const core = new THREE.Mesh(HVG.cross, HVM.hot); core.position.copy(mid); core.quaternion.copy(q); core.scale.set(1, 1, len + .02); S.root.add(core); // neon lips on all four sides of the sheath
    const cl = new THREE.Mesh(HVG.collar, HVM.trim); cl.position.copy(b); cl.castShadow = true; S.root.add(cl); // a collar at every bend: corners read as built
    segs.push({ a, b, len, s0: L, core }); L += len;
    // (build 220) PYLONS under every run that hangs in the air: one at each end + every ~5 m between, down to whatever is under it (no floating segment)
    if (Math.abs(a.y - b.y) < .05 && a.y > .8) for (let k = 0, n = Math.max(1, Math.ceil(len / 5)); k <= n; k++) { const p = a.clone().lerp(b, k / n), gy = groundUnder(p.x, p.z, p.y - .3);
      if (p.y - gy < .8 || (i === pts.length - 1 && k === n)) continue; const po = new THREE.Mesh(HVG.box, HVM.trim); po.position.set(p.x, (gy + p.y) / 2, p.z); po.scale.set(.18, p.y - gy, .18); po.castShadow = true; S.root.add(po); } }
  const pulses = []; for (let k = 0; k < HIVE.pulses; k++) { const m = new THREE.Mesh(HVG.pulse, HVM.pulse); S.root.add(m); pulses.push(m); }
  H.cond = { segs, L, pulses }; }
function conduitAt(C, s, out) { for (const g of C.segs) if (s <= g.s0 + g.len) return out.copy(g.a).lerp(g.b, (s - g.s0) / g.len); return out.copy(C.segs[C.segs.length - 1].b); }
function conduitTick(S, H, dt) { const C = H.cond; if (!C) return; const clear = S.bst === 'clear' || S.bst === 'open';
  if (!H.alive && !clear) { for (const m of C.pulses) m.visible = false; // dead: dark, spitting sparks
    if (Math.random() < dt * 2.2) { conduitAt(C, rand(0, C.L), _hv); for (let q = 0; q < 4; q++) spark(_hv, new THREE.Vector3(rand(-2, 2), rand(1, 3), rand(-2, 2)), rand(.15, .3), rand(.15, .3), q, [2.4, 1.6, .7], { drag: 3, rise: -8 }); } return; }
  for (let k = 0; k < C.pulses.length; k++) { const m = C.pulses[k]; m.visible = true; let s = (S.t * HIVE.pulseV + k * C.L / C.pulses.length) % C.L; if (clear) s = C.L - s; // live: in to the beacon; cleared: back out
    conduitAt(C, s, m.position); m.scale.setScalar(1 + .35 * Math.sin(S.t * 9 + k)); } }
function conduitLight(H, mat) { if (H.cond) for (const g of H.cond.segs) g.core.material = mat; if (H.cond) for (const m of H.cond.pulses) m.material = mat === HVM.friend ? HVM.pulseF : HVM.pulse; }
// ---- THE BEACON (stand-in): a drum base, a housing sealed by six armour PANELS, a crown ringed with one STATUS SEGMENT per hub (lit = that hub
// lives), a spire, big cable bundles arching down to the ground; inside, a glowing core column and the POWER CRYSTAL
const HVB = { base: new THREE.CylinderGeometry(3.1, 3.5, 1.6, 12).translate(0, .8, 0), house: new THREE.CylinderGeometry(1.9, 2.1, 5.6, 12).translate(0, 4.4, 0),
  core: new THREE.CylinderGeometry(.9, .9, 5.2, 10, 1, true).translate(0, 4.4, 0), panel: new THREE.BoxGeometry(1.95, 4.8, .3), seam: new THREE.BoxGeometry(.08, 4.6, .08),
  crown: new THREE.CylinderGeometry(2.7, 2.3, .7, 12).translate(0, 7.55, 0), spire: new THREE.ConeGeometry(.55, 3.2, 8).translate(0, 9.5, 0), seg: new THREE.BoxGeometry(.9, .3, .16),
  gem: (() => { const g = coreGemGeo(); g.scale(2.2, 2.6, 2.2); return g; })(), port: new THREE.BoxGeometry(.7, .7, .5) };
function hiveBeaconMake(S) { const R = S.root = new THREE.Group(), B = new THREE.Group(), n = S.hubs.length, c = S.c; scene.add(R); B.position.copy(c); R.add(B); S.bg = B;
  const mk = (geo, mat, par = B) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; par.add(m); return m; };
  mk(HVB.base, HVM.metal); S.house = mk(HVB.house, HVM.trim); S.inner = mk(HVB.core, HVM.hot); S.inner.visible = false; S.inner.castShadow = false;
  S.panels = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, p = mk(HVB.panel, HVM.metal); p.position.set(Math.sin(a) * 2.15, 4.3, Math.cos(a) * 2.15); p.rotation.y = a; S.panels.push(p);
    const sm = mk(HVB.seam, HVM.hot); const b2 = a + Math.PI / 6; sm.position.set(Math.sin(b2) * 2.22, 4.3, Math.cos(b2) * 2.22); sm.castShadow = false; S.panels.push(sm); }
  mk(HVB.crown, HVM.trim); mk(HVB.spire, HVM.metal);
  S.segs = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, m = mk(HVB.seg, HVM.hot); m.position.set(Math.sin(a) * 2.55, 7.55, Math.cos(a) * 2.55); m.rotation.y = a; m.castShadow = false; S.segs.push(m); }
  // the hub ports on the drum, where each conduit plugs in
  for (const H of S.hubs) { const dx = H.D.p[0] - c.x, dz = H.D.p[2] - c.z, a = Math.atan2(dx, dz), p = mk(HVB.port, HVM.metal); p.position.set(Math.sin(a) * (HIVE.beaconR - .1), HIVE.portY, Math.cos(a) * (HIVE.beaconR - .1)); p.rotation.y = a; }
  // the big wires: four heavy cable bundles arching off the crown down into the ground
  for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI * 2, s = Math.sin(a), co = Math.cos(a);
    const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 2.3, 7.3, co * 2.3), new THREE.Vector3(s * 4.6, 6.4, co * 4.6), new THREE.Vector3(s * 6.2, 2.4, co * 6.2), new THREE.Vector3(s * 6.6, -.2, co * 6.6)]);
    const tg = new THREE.TubeGeometry(cv, 20, .3, 7), tl = new THREE.TubeGeometry(cv, 20, .1, 5); tg.userData.own = tl.userData.own = 1; /* the sector's own: freed when its chunk unloads */ mk(tg, HVM.cable); const ln = mk(tl, HVM.hot); ln.castShadow = false; ln.scale.set(1.04, 1.04, 1.04); S.wires = (S.wires || []).concat(ln); }
  S.gem = mk(HVB.gem, HVM.gem); S.gem.position.y = 4.4; S.gem.visible = false; S.gem.castShadow = false;
  S.gemShell = mk(HVB.gem, HVM.gemShell, S.gem); S.gemShell.scale.setScalar(1.35); S.gemShell.castShadow = false;
  S.col = { min: new THREE.Vector3(c.x - 2.4, c.y, c.z - 2.4), max: new THREE.Vector3(c.x + 2.4, c.y + 7.9, c.z + 2.4) }; STATIC.push(S.col);
  S.colBase = { min: new THREE.Vector3(c.x - 3.1, c.y, c.z - 3.1), max: new THREE.Vector3(c.x + 3.1, c.y + 1.6, c.z + 3.1) }; STATIC.push(S.colBase);
  for (const H of S.hubs) conduitMake(S, H);
  S.bst = S.M.open ? 'open' : 'sealed';
  S.B = { beacon: true, S, hurt: (dmg, p) => beaconHurt(S, dmg, p) };
  S.beaconAt = (p, pad) => { const dx = p.x - c.x, dz = p.z - c.z; return p.y > c.y - pad && p.y < c.y + 11 + pad && Math.hypot(dx, dz) < (p.y - c.y < 1.6 ? 3.5 : 2.7) + pad ? S.B : null; };
  S.onHubDead = H => { conduitLight(H, HVM.dead); hiveSegs(S); };
  S.tick = dt => beaconTick(S, dt);
  for (const H of S.hubs) if (!H.alive) conduitLight(H, HVM.dead); hiveSegs(S);
  if (S.M.open) beaconOpened(S, true);
  // compile everything the sector will show, once, now (the crystal + the friendly neon included)
  try { S.gem.visible = S.inner.visible = true; const m0 = S.segs[0].material; S.segs[0].material = HVM.friend; warmObj(R); S.segs[0].material = m0; S.gem.visible = S.inner.visible = !!S.M.open && !S.M.taken; } catch (e) {} }
function hiveSegs(S) { const clear = S.bst === 'open' || S.bst === 'clear'; S.hubs.forEach((H, k) => { S.segs[k].material = clear ? HVM.friend : H.alive ? HVM.hot : HVM.dead; }); }
function beaconHurt(S, dmg, p) { // sealed: shots ping off (a white glint, a ping); any other time it just rings
  for (let q = 0; q < 4; q++) spark(p, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.15, .3), rand(.2, .35), q, S.bst === 'sealed' ? [2.4, 2.4, 2.6] : [2, 1.3, .5], { drag: 3 });
  if (S.bst === 'sealed') { if (!sfxSet('ping', .35, 1.2, 1.5)) sfxSet('imp_metal', .3, 1.3, 1.5); S.pingT = .25; } else sfxSet('imp_metal', .35, .7, .9); }
function beaconTick(S, dt) { for (const H of S.hubs) conduitTick(S, H, dt);
  // the seams + live segments breathe; a ping flashes the seams white
  if (S.pingT > 0) S.pingT -= dt;
  const live = S.hubs.filter(H => H.alive).length, seamMat = S.bst === 'burst' && !S.blown ? (Math.random() < .5 ? HVM.flash : HVM.hot) : S.bst === 'sealed' ? (S.pingT > 0 ? HVM.flash : live ? HVM.hot : HVM.flash) : HVM.friend;
  for (let k = 1; k < S.panels.length; k += 2) S.panels[k].material = seamMat;
  if (S.bst === 'sealed' && live === 0 && typeof beaconBurst === 'function') beaconBurst(S);
  if (S.burstTick) S.burstTick(dt); else if (S.bst === 'open' && S.gem.visible) crystalTick(S, dt); }
function beaconOpened(S, quiet) { S.bst = S.M.taken ? 'clear' : 'open'; for (let k = 0; k < S.panels.length; k += 2) S.panels[k].visible = false; S.inner.visible = true; S.inner.material = HVM.friend;
  S.house.visible = false; for (const w of S.wires || []) w.material = HVM.friend; for (const H of S.hubs) conduitLight(H, HVM.friend); hiveSegs(S); S.col.max.y = S.c.y + 1.6; }
// ---- THE BURST: all hubs dead -> a beat (rumble, a growing shake, the panels rattle, sparks leak out of the seams), then the panels BLOW OFF
// (flung as robot bits, debris, smoke, a cyan flash), the core lights friendly and the POWER CRYSTAL rises out of it
function beaconBurst(S) { S.bst = 'burst'; S.bt = 0; S.blown = false; sfxSet('rumble', .8, .8, .9); flyBeep(S.c, 300, .15);
  S.burstTick = dt => { S.bt += dt; const u = Math.min(1, S.bt / HIVE.burst), c = S.c;
    if (!S.blown) { shake = Math.max(shake, .08 + .35 * u); if (S.bt > HIVE.burst * .5 && !S.rumble2) { S.rumble2 = 1; sfxSet('rumble', .9, .65, .75); }
      for (let k = 0; k < S.panels.length; k += 2) { const p = S.panels[k], a = k / 2 / 6 * Math.PI * 2, r = 2.15 + rand(0, .06) * u; p.position.set(Math.sin(a) * r, 4.3 + rand(-.03, .03) * u, Math.cos(a) * r); }
      if (Math.random() < dt * (6 + 30 * u)) { const k = 1 + 2 * Math.floor(rand(0, 6)), sm = S.panels[k]; sm.getWorldPosition(_hv); _hv.y += rand(-2, 2); _hw.set(_hv.x - c.x, 0, _hv.z - c.z).normalize();
        for (let q = 0; q < 5; q++) spark(_hv, new THREE.Vector3(_hw.x * rand(3, 7) + rand(-1, 1), rand(-1, 3), _hw.z * rand(3, 7) + rand(-1, 1)), rand(.25, .45), rand(.25, .45), 8 + Math.floor(rand(0, 4)), [.8, 2.6, 2.4], { drag: 2 }); }
      if (S.bt >= HIVE.burst) beaconBlow(S); }
    else if (S.gem.visible) crystalTick(S, dt); }; }
function beaconBlow(S) { S.blown = true; const c = S.c, mid = c.clone().setY(c.y + 4.3); S.M.open = true;
  for (let k = 0; k < S.panels.length; k += 2) { const p = S.panels[k], o = p.clone(); p.getWorldPosition(o.position); p.getWorldQuaternion(o.quaternion); scene.add(o);
    const d = o.position.clone().sub(mid).setY(0).normalize(); robotBits.push({ o, v: d.multiplyScalar(rand(7, 11)).add(new THREE.Vector3(0, rand(5, 9), 0)), w: new THREE.Vector3(rand(-6, 6), rand(-4, 4), rand(-6, 6)), t: 0 }); }
  while (robotBits.length > 70) { const b = robotBits.shift(); scene.remove(b.o); }
  beaconOpened(S);
  for (let q = 0; q < 26; q++) { const a = rand(0, 6.28), y = c.y + rand(2, 7); spawnDebris(c.x + Math.sin(a) * 2, y, c.z + Math.cos(a) * 2, Math.sin(a) * rand(4, 9), rand(2, 8), Math.cos(a) * rand(4, 9), q % 3 ? 0x2a2833 : 0x5b5866, rand(.2, .5), rand(3, 6), 10); }
  for (const y of [2.5, 4.5, 6.5]) explodeSmall(c.clone().setY(c.y + y));
  for (let q = 0; q < 40; q++) spark(mid, new THREE.Vector3(rand(-9, 9), rand(0, 10), rand(-9, 9)), rand(.5, .9), rand(.4, .8), 8 + Math.floor(rand(0, 4)), q % 2 ? [.7, 2.6, 2.4] : [2.6, 2.4, 2], { drag: 1.5, rise: -5 });
  for (let q = 0; q < 10; q++) puff(mid, new THREE.Vector3(rand(-4, 4), rand(0, 5), rand(-4, 4)), rand(1.2, 2), 1, 3, 0x5a5048, 0x2c2a28, false, .7, 1.4, .8);
  flash.color.setHex(0x80fff0); flash.position.copy(mid); flash.intensity = 90; shake = Math.max(shake, .9); haptic(60);
  if (!sfxSet('boom', 1, .7, .8)) sfxBoom(1.5, player.pos.distanceTo(mid)); sfxSet('imp_metal', .8, .55, .65); sfxSet('crash', .6, .8, .9);
  S.gem.visible = true; S.gem.position.y = 1.4; S.gemT = 0; }
// ---- THE POWER CRYSTAL: it rises out of the core and hangs over the drum (she climbs the drum and walks into it); taking it = a HOLD-UP
// BEAT (the game's hit-stop, long: the world freezes), the crystal lifts over her head, a jingle, then it bursts into her as power
function crystalTick(S, dt) { const g = S.gem, c = S.c, P = player; S.gemT += dt;
  if (!S.takeT0) { g.position.y = damp(g.position.y, 3.1 + Math.sin(S.gemT * 1.8) * .18, 2, dt); g.rotation.y += dt * 1.4; S.gemShell.rotation.y -= dt * 2.6; S.gemShell.scale.setScalar(1.35 + .1 * Math.sin(S.gemT * 5));
    if (Math.random() < .5) { const a = rand(0, 6.28); g.getWorldPosition(_hv); spark(_hv.clone().add(new THREE.Vector3(Math.cos(a) * 1.1, rand(-1.4, 1.4), Math.sin(a) * 1.1)), new THREE.Vector3(-Math.sin(a), rand(.5, 1.5), Math.cos(a)), rand(.6, 1), rand(.25, .45), Math.floor(rand(0, 4)), [.8, 2.4, 2.6], { drag: .5, tw: 20 }); }
    g.getWorldPosition(_hv); if (_hv.distanceTo(_hw.set(P.pos.x, P.pos.y + 1.1, P.pos.z)) < HIVE.take) crystalTake(S);
    return; }
  // taken: it hangs over her head for the beat (real time: the hit-stop slows the game), then bursts into her
  const rt = (performance.now() - S.takeT0) / 1000; S.bg.worldToLocal(g.position.set(P.pos.x, P.pos.y + 2.5 + Math.min(rt, .3), P.pos.z)); g.rotation.y += dt * 12 + .05; g.scale.setScalar(.55 + .1 * Math.sin(rt * 20));
  if (rt > 1.1) { g.visible = false; S.bst = 'clear'; g.getWorldPosition(_hv); powerBurst(_hv.clone(), HIVE.power.crystal);
    for (let q = 0; q < 36; q++) spark(_hv, new THREE.Vector3(rand(-6, 6), rand(-2, 7), rand(-6, 6)), rand(.5, .9), rand(.35, .7), 8 + Math.floor(rand(0, 4)), [.8, 2.6, 2.6], { drag: 2, rise: -5 });
    if (!sfxSet('powerup', .9, .95, 1)) sfxPickup(); shake = Math.max(shake, .3); hiveToast('POWER CRYSTAL', 'SECTOR CLEARED'); } }
function crystalTake(S) { S.takeT0 = performance.now(); S.M.taken = true; HST.t = Math.max(HST.t, .9); haptic(50); hiveJingle(); shake = Math.max(shake, .2);
  S.gem.getWorldPosition(_hv); for (let q = 0; q < 6; q++) spark(_hv, new THREE.Vector3(0, 0, 0), .5, 2 + q * .5, q % 4, [1, 2.4, 2.6], { spin: 0 }); }
function hiveJingle() { if (!AC) return; sfxSet('jingle', .75, .98, 1.02); sfxSet('powerup', .6, 1.25, 1.3); } /* (build 331) a recorded fanfare (was a synth arpeggio + chord) */
function hiveToast(a, b) { let el = HIVE.toastEl; if (!el) { el = HIVE.toastEl = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:28%;transform:translate(-50%,-50%) scale(.9);z-index:21;pointer-events:none;text-align:center;opacity:0;transition:opacity .25s,transform .25s;font:900 26px/1.15 system-ui,sans-serif;letter-spacing:.16em;color:#9ffcf0;text-shadow:0 0 10px #20e0c8,0 2px 3px #000';
    document.body.appendChild(el); }
  el.innerHTML = a + '<div style="font-size:13px;letter-spacing:.3em;color:#ff9ad8;text-shadow:0 0 8px #ff2aa8,0 1px 2px #000;margin-top:6px">' + b + '</div>';
  el.style.opacity = 1; el.style.transform = 'translate(-50%,-50%) scale(1)'; clearTimeout(HIVE.toastT); HIVE.toastT = setTimeout(() => { el.style.opacity = 0; el.style.transform = 'translate(-50%,-50%) scale(.9)'; }, 2600); }
// ---- (build 328) HIVES ON THE CUBE (his: "you can't stop them because you can't kill them -- you kill them and they're still there. I thought we were
// gonna have bases and you destroy the bases"): the cube's wasps come ONLY from its hives (the world's wasp swarms are not spawned in the cube zone).
// Two hives, each on its own face (the top, where she lands, and a side), on a clear patch of the face (no blocks in its footprint, away from her
// landing spot), 1.4x size so they read from across the face, neon (HDR) so they glow at night. Shoot / slash / blast a hive: it breaks the usual way
// and its wasps never come back; kill the ones left and the cube goes quiet. A dead hive grows back after HIVE.regen s (out of her sight), and all
// of them on a level restart (cubeZoneBuild -> hiveCubeRegrow).
HIVE.regen = 240;
const HIVECUBE = { faces: [2, 4], spots: [[-10, 12], [12, -12], [10, 10], [-12, -10], [0, 14], [14, 0], [-14, 0], [0, -14]], k: 1.4 };
function hiveCube() { const hubs = [], land = CZ.c.clone().add(new THREE.Vector3(-4, CZ.h, 2)), W = new THREE.Vector3(), Q = new THREE.Vector3();
  for (const f of HIVECUBE.faces) { const F = CZFR[f];
    for (const [x, z] of HIVECUBE.spots) { czWorld(F, x, 0, z, W); if (W.distanceTo(land) < 10) continue; let ok = true;
      for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2 && ok; b++) for (let h = .25; h < 4; h += .5) if (cellAt(...czWorld(F, x + a, h, z + b, Q).toArray())) { ok = false; break; }
      if (ok) { hubs.push({ p: W.toArray(), up: F.n.toArray(), kind: 'wasp', k: HIVECUBE.k }); break; } } }
  const S = hiveBuild({ id: 'cube', beacon: CZ.c.toArray(), hubs, regen: HIVE.regen, noBeacon: true }); console.log('[hive] cube hives', hubs.length);
  if (!WASPGLB && !HIVE.wLoad) { HIVE.wLoad = 1; gltfLoader.load(WASP.file + '?v=' + BUILD, g => { if (!WASPGLB) WASPGLB = g; }, undefined, e => console.warn('wasp', e)); } /* the model loads now, not at the first launch */ return S; }
function hiveCubeRegrow() { for (const S of HIVE.live) if (S.D.id === 'cube') for (const H of S.hubs) if (!H.alive) hubRevive(H); }

// ================================================================ HIVE SECTORS IN THE WORLD (build 553)
// (his: "in the procedural world the enemies are ENDLESS -- I clear an area, more come, forever. The way I want it: enemies come from HIVES... a system has
// some number of them, around a central hub... once destroyed, the enemies it was making DON'T COME ANYMORE"). So:
//  * NO ENDLESS SPAWNS (HIVE.endless = false): nothing respawns on a timer any more -- the world's golems, the robot, the kasas, the wasp swarms, the
//    bomber flyers (04 / 04b guard their respawn with it). A chunk's own golems are remembered by id (HIVE.gone): killed = never generated again.
//  * SECTORS: a generated chunk (HIVE.chunkP of them, its own seeded roll so the rest of the chunk is unchanged) gets a sector -- the beacon on a clear
//    patch of ground, 1-4 hubs round it 8-14 m out, each on whatever is there: a roof (a mega / city block top, if it is flat and open above), a
//    platform, or the street; conduits route to the beacon. Per hub a KIND: flyer (most), wasp, golem (ground hubs only: golems walk out of its foot).
//    Its id is the chunk's ('c<cx>,<cz>'), so HIVE.mem keeps it: a dead hub stays dead, a cleared sector stays cleared, across unload / reload.
//  * ONLINE: the same seeded roll on every phone = the same sectors, hub ids line up; the host's hubs spawn (11_net routes hits / deaths).
HIVE.endless = false; HIVE.gone = new Set(); HIVE.chunkP = .38;
const HIVEW = { kinds: [['flyer', .55], ['wasp', .25], ['golem', .2]], hubs: [1, 2, 3, 3, 4, 4], r: [10, 12, 8, 14], edge: 15, clearR: 4.5, clearH: 9 };
function hiveTop(x, z) { // the highest surface at (x, z): the static tops and the block cells (a roof); y of the top
  let top = groundUnder(x, z, 80); for (let j = Math.floor(60 / CELL); j >= 0; j--) if (cellAt(x, j * CELL + CELL / 2, z)) { top = Math.max(top, (j + 1) * CELL); break; } return top; }
function hiveClear(x, y0, z, r, h) { // nothing solid in a box round (x, z) from y0 + .25 to y0 + h: blocks, statics, barrels
  for (let a = -r; a <= r; a += 1) for (let b = -r; b <= r; b += 1) for (let y = y0 + .25; y < y0 + h; y += .5) if (cellAt(x + a, y, z + b)) return false;
  for (const B of STATIC) if (B.max.x > x - r && B.min.x < x + r && B.max.z > z - r && B.min.z < z + r && B.max.y > y0 + .2 && B.min.y < y0 + h) return false;
  for (const B of barrels) if (B.alive && Math.hypot(B.pos.x - x, B.pos.z - z) < r) return false;
  return true; }
function hiveChunk(ch) { if (typeof CZ !== 'undefined' && CZ.on) return; const R = rng(ch.cx, ch.cz, 553), cs = CH.size, cx = ch.cx * cs, cz = ch.cz * cs;
  if (R() > HIVE.chunkP || quietAt(cx, cz)) return;
  // the beacon: the first clear patch of ground near the middle
  let bx = null, bz = 0; const offs = []; for (const a of [-8, -4, 0, 4, 8]) for (const b of [-8, -4, 0, 4, 8]) offs.push([a, b]); offs.sort(() => R() - .5);
  for (const [a, b] of offs) { const x = cx + a, z = cz + b; if (hiveTop(x, z) > .3) continue; if (hiveClear(x, 0, z, HIVEW.clearR, HIVEW.clearH)) { bx = x; bz = z; break; } }
  if (bx === null) return;
  const n = pickOf(R, HIVEW.hubs), a0 = R() * 6.283, hubs = [];
  for (let k = 0; k < n; k++) { const a = a0 + k * 6.283 / n + (R() - .5) * .5;
    for (const r of HIVEW.r) { const x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r; if (Math.abs(x - cx) > HIVEW.edge || Math.abs(z - cz) > HIVEW.edge) continue;
      const y = hiveTop(x, z); let flat = true; for (const [p, q] of [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]]) if (Math.abs(hiveTop(x + p, z + q) - y) > .3) { flat = false; break; }
      if (!flat || !hiveClear(x, y, z, 1.2, 3.4)) continue;
      // the conduit leaves a roof at its edge: how far out (toward the beacon) the surface stays this high
      const ux = (bx - x) / r, uz = (bz - z) / r; let out = 1.4; if (y > .3) { let d = 1; while (d < 12 && hiveTop(x + ux * d, z + uz * d) > y - .4) d += .5; out = Math.max(1.4, d - .9 + .6); }
      let kind = 'flyer'; { let u = R(); for (const [kk, w] of HIVEW.kinds) { if ((u -= w) <= 0) { kind = kk; break; } } } if (kind === 'golem' && y > .3) kind = 'flyer';
      hubs.push({ p: [x, y, z], kind, out }); break; } }
  if (!hubs.length) return;
  const S = hiveBuild({ id: 'c' + ch.cx + ',' + ch.cz, beacon: [bx, 0, bz], hubs, chunk: 1 }); ch.hive = S; }
function hiveChunkUnload(ch) { const S = ch.hive; if (!S) return; ch.hive = null; const i = HIVE.live.indexOf(S); if (i >= 0) HIVE.live.splice(i, 1);
  for (const H of S.hubs) { scene.remove(H.g); const j = STATIC.indexOf(H.col); if (j >= 0) STATIC.splice(j, 1); }
  for (const b of [S.col, S.colBase]) { const j = STATIC.indexOf(b); if (j >= 0) STATIC.splice(j, 1); }
  if (S.root) { scene.remove(S.root); S.root.traverse(o => { if (o.geometry && o.geometry.userData.own) o.geometry.dispose(); }); } }
function hiveNear() { let best = null, bd = 1e9; for (const S of HIVE.live) { const d = S.c.distanceTo(player.pos); if (d < bd) { bd = d; best = S; } } return best; }
