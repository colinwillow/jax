// ---------------------------------------------------------------- THE ARMOURED FLYER (2401, his GRENADE PLAY: "an enemy built around the pull-back throw"). A plated
// drone: a chunky octagonal hull in dark gun-metal plates with CYAN neon seams (the enemy colour), a slit eye, four rotor pods. ARMOUR: rounds, melee,
// rockets and blasts only SPARK and go TINK -- no damage (04f trhBoss: G.armour). Its ONE weak spot is the VENT on its BACK: a round hole in the top plate,
// facing UP (a level shot only meets the rim), lit from inside by a pulsing cyan core so it reads with no words. LOB A GRENADE IN: a grenade that drops
// into the vent's mouth is SWALLOWED (its fuse goes now, inside), and a blast at the vent BLOWS IT FROM INSIDE -- a big pop, its plates flung (the shared
// robot-bits tumble), the power burst. A rocket that flies into the mouth does it too. It HOVERS AF.alt m up and drifts SLOWLY (AF.speed) at AF.near-AF.far
// from her (a fair throw), turns to face her, and ATTACKS: the eye charges (AF.charge s) then fires the mech's plasma bolt (04 mshots) every AF.fire s.
// In `golems` as a proxy (G.aflyer, G.armour): the target list, the aim assist, the encounter system (kind 'aflyer') see it. Sandbox: ?sb=aflyer (DEV
// PLACES, ENEMIES). (G.kasa = A too: every per-golem loop skips the floater proxies -- the golem walk / pose would grab it; only 11_net reads G.kasa.root.) Perf DEBUG: ARMOURED FLYER: SPAWN, AF VENT SIZE. Debug: JAX.af.
const AF = { sb: /[?&]sb=aflyer\b/.test(location.search), list: [], alt: 4.2, speed: 1.6, near: 9, far: 15, fire: 3.2, charge: .7, vent: .62, see: 34, built: false, mats: null };
function afMats() { if (AF.mats) return AF.mats; const M = { hull: new THREE.MeshStandardMaterial({ color: 0x2c3240, roughness: .42, metalness: .78, side: THREE.DoubleSide }), plate: new THREE.MeshStandardMaterial({ color: 0x485062, roughness: .5, metalness: .7 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.9, 2.8), toneMapped: false }), dark: new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: .8, metalness: .2, side: THREE.DoubleSide }),
    rotor: new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.4, 2.1), toneMapped: false, transparent: true, opacity: .55, depthWrite: false }) };
  for (const k in M) try { if (typeof facPatch === 'function') facPatch(M[k], 'enemy', 0, -1); } catch (e) {}   /* the enemy patch, its own cyan kept */
  return AF.mats = M; }
function afBuild() { const M = afMats(), root = new THREE.Group(), body = new THREE.Group(); root.add(body); const parts = [];
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; body.add(m); parts.push(m); return m; };
  add(new THREE.CylinderGeometry(.78, .62, .5, 8, 1, true).rotateY(Math.PI / 8), M.hull, 0, 0, 0);                          /* the hull (open-topped: the vent looks down onto its core) */
  add(new THREE.CylinderGeometry(.62, .46, .22, 8).rotateY(Math.PI / 8), M.hull, 0, -.34, 0);                               /* the belly */
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; add(new THREE.BoxGeometry(.52, .34, .07), M.plate, Math.sin(a) * .74, .02, Math.cos(a) * .74, -.12, a, 0);   /* side PLATES */
    add(new THREE.BoxGeometry(.5, .025, .025), M.neon, Math.sin(a) * .785, .2, Math.cos(a) * .785, 0, a, 0); }                /* the cyan seams */
  /* the TOP plate with the VENT hole (a ring of plate round an open mouth) + the shaft down into the glowing core */
  const top = new THREE.Shape(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; (i ? top.lineTo : top.moveTo).call(top, Math.sin(a) * .8, Math.cos(a) * .8); }
  const hole = new THREE.Path(); hole.absarc(0, -.1, AF.vent * .55, 0, Math.PI * 2, true); top.holes.push(hole);
  add(new THREE.ExtrudeGeometry(top, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 }).rotateX(-Math.PI / 2), M.plate, 0, .25, 0);
  const lip = add(new THREE.TorusGeometry(AF.vent * .55, .045, 6, 24).rotateX(Math.PI / 2), M.neon, 0, .36, .1);             /* the vent's glowing LIP */
  add(new THREE.CylinderGeometry(AF.vent * .53, AF.vent * .45, .5, 16, 1, true), M.dark, 0, .08, .1);                        /* the shaft */
  const coreM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.4, 3.2), toneMapped: false }); try { facPatch(coreM, 'enemy', 0, -1); } catch (e) {}
  const core = add(new THREE.CylinderGeometry(AF.vent * .4, AF.vent * .4, .08, 16), coreM, 0, -.14, .1);                     /* the hot CORE deep inside */
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.9, 2.8), toneMapped: false }); try { facPatch(eyeM, 'enemy', 0, -1); } catch (e) {}
  const eye = add(new THREE.BoxGeometry(.46, .07, .05), eyeM, 0, .02, .79);                                                     /* the slit EYE (front, +Z) */
  const rotors = []; for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = sx * .86, z = sz * .72; add(new THREE.BoxGeometry(.5, .08, .1), M.hull, x * .55, .05, z * .55, 0, Math.atan2(x, z), 0);
    add(new THREE.CylinderGeometry(.2, .2, .16, 10), M.hull, x, .05, z); const r = add(new THREE.CylinderGeometry(.36, .36, .015, 20), M.rotor, x, .16, z); rotors.push(r); }
  return { root, body, parts, core, coreM, eye, eyeM, lip, rotors }; }
function afSpawn(x, z, y) { const B = afBuild(), gy = groundUnder(x, z, (y ?? 20) + 20), A = Object.assign(B, { alive: true, t: rand(0, 9), vel: new THREE.Vector3(), yaw: 0, cd: rand(1.5, AF.fire), chg: 0, flash: 0, ventW: new THREE.Vector3(), home: [x, z] });
  A.root.position.set(x, (y ?? gy) + AF.alt, z); scene.add(A.root);
  A.G = { aflyer: A, kasa: A, armour: true, pos: new THREE.Vector3(x, A.root.position.y - .5, z), alive: true, drop: 0, hp: 1, r: .85, h: 1.1, cy: .5, vel: new THREE.Vector3(), yaw: 0, m: A.root };
  AF.list.push(A); golems.push(A.G); return A; }
/* the vent's world mouth (the hole's top centre) */
function afVent(A, out = A.ventW) { return A.lip.getWorldPosition(out); }
function afTink(A, at) { const p = at || A.root.position; A.flash = .08; A.tinks = (A.tinks || 0) + 1; sfxSet('ping', .32, 1.6 + Math.random() * .3, 2.1); if (Math.random() < .5) sfxSet('imp_metal', .2, 1.3, 1.5);
  for (let q = 0; q < 6; q++) spark(p, new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.12, .25), rand(.18, .3), q % 4, [2.6, 2.3, 1.7], { drag: 3 }); }
function afDie(A, why) { if (!A.alive) return; A.alive = false; A.G.alive = false; const i = golems.indexOf(A.G); if (i >= 0) golems.splice(i, 1); const c = A.root.position.clone(); AF.last = why;
  A.root.updateMatrixWorld(true); try { powerBurst(c.clone(), POWER.per.kasa); } catch (e) {}
  for (const m of A.parts) { const p = m.getWorldPosition(new THREE.Vector3()), q = m.getWorldQuaternion(new THREE.Quaternion()), o = new THREE.Mesh(m.geometry, m.material); o.position.copy(p); o.quaternion.copy(q); o.castShadow = true; scene.add(o);
    const d = p.clone().sub(c); d.y = Math.max(d.y, 0) + .4; d.normalize(); robotBits.push({ o, v: d.multiplyScalar(rand(6, 12)).add(new THREE.Vector3(0, rand(3, 7), 0)), w: new THREE.Vector3(rand(-10, 10), rand(-8, 8), rand(-10, 10)), t: 0, small: 1 }); }
  scene.remove(A.root); for (let q = 0; q < 40; q++) spark(c, new THREE.Vector3(rand(-9, 9), rand(-3, 10), rand(-9, 9)), rand(.4, .8), rand(.3, .55), q % 12, q % 3 ? [.4, 2.2, 3] : [3, 2.6, 2], { drag: 1.6 });
  try { flash.color.setHex(0x60e8ff); flash.position.copy(c); flash.intensity = 70; } catch (e) {} shk('misc', .5); sfxSet('boom', .8, .75, .9); sfxSet('crash', .55, .8, 1); try { dropCore(c.clone()); } catch (e) {} }
function afTick(A, dt) { const P = player, r = A.root.position; A.t += dt; const dx = P.pos.x - r.x, dz = P.pos.z - r.z, d = Math.hypot(dx, dz), see = d < AF.see && !selecting && !P.down;
  const want = new THREE.Vector3(); if (see) { const ux = dx / (d || 1), uz = dz / (d || 1), rad = d > AF.far ? 1 : d < AF.near ? -1 : 0; want.set(ux * rad - uz * .5, 0, uz * rad + ux * .5).multiplyScalar(AF.speed); }
  A.vel.x = damp(A.vel.x, want.x, 1.2, dt); A.vel.z = damp(A.vel.z, want.z, 1.2, dt); A.vel.add(A.G.vel.multiplyScalar(.3)); A.G.vel.set(0, 0, 0); r.x += A.vel.x * dt; r.z += A.vel.z * dt;
  const gy = groundUnder(r.x, r.z, r.y + 1); r.y = damp(r.y, gy + AF.alt + Math.sin(A.t * 1.1) * .2, 1.6, dt);
  if (see) { let dy = Math.atan2(dx, dz) - A.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.yaw += clamp(dy, -1.2 * dt, 1.2 * dt); }
  A.root.rotation.set(Math.sin(A.t * .9) * .04, A.yaw, Math.cos(A.t * 1.3) * .04); for (const R of A.rotors) R.rotation.y += dt * 30;
  const pulse = .7 + .3 * Math.sin(A.t * 5); A.coreM.color.setRGB(.4 * pulse, 2.4 * pulse, 3.2 * pulse);   /* the VENT glow */
  A.flash = Math.max(0, A.flash - dt); const ch = A.chg > 0 ? 1 - A.chg / AF.charge : 0; A.eyeM.color.setRGB(.3 + ch * 2.6 + A.flash * 8, 1.9 + ch * .8 + A.flash * 6, 2.8 + A.flash * 4);
  if (see) { if (A.chg > 0) { A.chg -= dt; if (A.chg <= 0) afFire(A); } else if ((A.cd -= dt) <= 0) { A.chg = AF.charge; sfxSet('powerup', .25, 1.4, 1.6); } }
  A.G.pos.set(r.x, r.y - .5, r.z);
  /* a GRENADE dropping into the mouth is swallowed: it goes off inside */
  afVent(A); for (const N of grenades) { if (N.fuse <= 0 || !N.m) continue; const p = N.m.position, hz = Math.hypot(p.x - A.ventW.x, p.z - A.ventW.z), dyv = p.y - A.ventW.y;
    if (hz < AF.vent + .15 && dyv > -.4 && dyv < .8 && (!N.v || N.v.y < 1.5)) { N.m.position.copy(A.ventW).y -= .25; if (N.v) N.v.set(0, 0, 0); N.fuse = 0; N.stuck = null; A.swallow = (A.swallow || 0) + 1; sfxSet('clang', .5, .6, .7); } }
  if (typeof rockets !== 'undefined') for (const R of rockets) if (!R.boom && R.m.position.distanceTo(A.ventW) < AF.vent * .9) R.boom = true; }
function afFire(A) { const P = player, from = A.eye.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z).sub(from).normalize(); A.cd = AF.fire * rand(.85, 1.2);
  if (typeof mshots !== 'undefined') { mshots.push({ p: from.addScaledVector(dir, .3), v: dir.multiplyScalar(MECH2.shot.v * .8), t: 0, by: null }); sfxSet('en_plasmaHit', .45, 1.2, 1.4); } }
/* ARMOUR: every hit path tinks (rounds, melee, a blast's own hit); only the vent kills */
hurtGolem = (hg => function (G, dmg, push, at) { if (G && G.aflyer) { if (G.aflyer.alive) afTink(G.aflyer, at); return; } return hg.apply(this, arguments); })(hurtGolem);
explode = (ex => function (p, R = 2.3, power = 1) { try { for (const A of AF.list) if (A.alive && p && afVent(A, _afV).distanceTo(p) < AF.vent + .35) afDie(A, 'vent'); } catch (e) {} return ex.apply(this, arguments); })(explode);
const _afV = new THREE.Vector3();
update = (up => function (dt) { const r = up.apply(this, arguments); try {
    if (AF.sb && !AF.built && model && !selecting) { AF.built = true; const P = player; afSpawn(P.pos.x + Math.sin(P.yaw) * 12, P.pos.z + Math.cos(P.yaw) * 12, P.pos.y); try { lootToast('ARMOURED FLYER: LOB A GRENADE INTO ITS VENT', 0x40e0ff); } catch (e) {} }
    if (!selecting) { for (let i = AF.list.length - 1; i >= 0; i--) { const A = AF.list[i]; if (!A.alive) { AF.list.splice(i, 1); continue; } afTick(A, dt); }
      if (AF.list.length && typeof ENEMY !== 'undefined' && !ENEMY.on && typeof mshots !== 'undefined' && mshots.length && typeof updateMechShots === 'function' && !(typeof CLAM !== 'undefined' && CLAM.list.length)) updateMechShots(dt); } } catch (e) { if (!AF.err) { AF.err = 1; console.warn('aflyer', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.af = { AF, spawn: (x, z) => { const P = player; return afSpawn(x ?? P.pos.x + Math.sin(P.yaw) * 12, z ?? P.pos.z + Math.cos(P.yaw) * 12, P.pos.y); }, vent: A => afVent(A, new THREE.Vector3()), die: A => afDie(A, 'debug') };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'ARMOURED FLYER: SPAWN (12 m ahead)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const P = player; afSpawn(P.pos.x + Math.sin(P.yaw) * 12, P.pos.z + Math.cos(P.yaw) * 12, P.pos.y); }); perfRow('DEBUG', b);
  if (typeof perfStep === 'function') perfStep('AF HOVER HEIGHT', () => AF.alt, v => { AF.alt = +v.toFixed(1); }, .5, 2, 8, v => v.toFixed(1) + ' m', 'DEBUG'); }, 0);
