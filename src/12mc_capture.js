// ================================================================ THE CAPTURE LOOP (?sb=nature, on top of 12m BACK TO NATURE)
// Colin (like a Poke ball): a machine GENERATOR with health. A plant bomb on a HEALTHY machine: the vines wrap it, then it BURSTS OUT (vines blown off).
// DAMAGED: a BURNER drone flies in and burns the vines off (shoot it down and the vines hold). So you WEAKEN it first; then little REPAIR robots rush in to
// weld it back up -- shoot them -- and throw the plant bomb while it's BROKEN. Now it takes: the vines tighten and hold, the core dies, the overgrowth
// rounds the tower into a mound, grass and a tree grow out of it, the sun shines through: a SELF-SUSTAINING GARDEN that never grows back into robots.
// READING IT: the core's colour + flicker (cyan steady / amber pulse / red stutter), cracks that open, sparks + smoke, a 10-segment ring of lights on top, and a
// green halo pulsing round its foot when it is weak enough to SEAL.
// Rock-paper-scissors: BLASTS + SHOTS break the machine and the bots; REPAIR undoes the damage; FIRE undoes the vines; VINES win once it's broken.
// Perf MISC: CAPTURE: GENERATOR HP / RESET / SPAWN REPAIR BOTS. JAX.nature.cap(). tools/natcap.mjs.
var CAP = { on: false, G: null, bots: [], burner: null, wraps: [], cd: 0, max: 40, log: [] };
const CAPST = { HEALTHY: 'HEALTHY', DAMAGED: 'DAMAGED', BROKEN: 'BROKEN', SEALED: 'SEALED' };
function capState(G = CAP.G) { if (!G) return null; if (G.sealed) return CAPST.SEALED; const k = G.hp / CAP.max; return k > .6 ? CAPST.HEALTHY : k > .3 ? CAPST.DAMAGED : CAPST.BROKEN; }
function capSay(a) { CAP.log.push(a); try { if (typeof hiveToast === 'function') hiveToast(a, ''); } catch (e) {} }
const _capv = new THREE.Vector3();
function capBuild() { capClear(); const P = player; let spot = null;
  for (let r = 13; r < 34 && !spot; r += 1.5) for (let a = 0; a < 6.28 && !spot; a += .35) { const x = P.pos.x - Math.sin(P.yaw || 0) * 4 + Math.cos(a) * r, z = P.pos.z - Math.cos(P.yaw || 0) * 4 + Math.sin(a) * r;
    if (natClear(x, z) && natClear(x + 2, z) && natClear(x - 2, z) && natClear(x, z + 2) && natClear(x, z - 2) && !NATO.list.some(o => Math.hypot(o.x - x, o.z - z) < 7)) spot = [x, z]; }
  if (!spot) return; const o = natObjMake('gen', spot[0], spot[1], 0); o.lock = true; o.m.material.color.setHex(0x23262e);
  const g = new THREE.Group(); g.position.set(o.x, o.y0, o.z); scene.add(g);
  const core = new THREE.Mesh(new THREE.BoxGeometry(1.95, .7, 1.95), new THREE.MeshBasicMaterial({ color: 0x4ff6ff })); core.position.y = 2.2; g.add(core);
  const cm = new THREE.MeshBasicMaterial({ color: 0xff6a2a }), cracks = [];   /* the CRACKS: thin glowing seams that open on the tower's faces */
  const CR = natRng(99); for (let i = 0; i < 14; i++) { const f = i % 4, len = .5 + CR() * .9, c = new THREE.Mesh(new THREE.BoxGeometry(.06, len, .06), cm), u = (CR() - .5) * 1.5, y = .8 + CR() * 2.6;
    c.position.set(f < 2 ? (f ? 1 : -1) * .97 : u, y, f < 2 ? u : (f === 2 ? 1 : -1) * .97); c.rotation.set(0, 0, (CR() - .5) * 1.6); if (f >= 2) c.rotation.set((CR() - .5) * 1.6, 0, 0); c.userData.k = i / 14; g.add(c); cracks.push(c); }
  const seg = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(.26, .16, .26), new THREE.MeshBasicMaterial({ color: 0x4ff6ff })); b.position.set(Math.cos(a) * .8, 4.12, Math.sin(a) * .8); g.add(b); seg.push(b); }
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6dff8a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); halo.position.y = .06; g.add(halo);
  const bay = new THREE.Vector3(o.x + 9, o.y0, o.z + 9); for (let a = 0; a < 6.28; a += .4) { const x = o.x + Math.cos(a) * 12, z = o.z + Math.sin(a) * 12; if (natClear(x, z)) { bay.set(x, natTop(x, z), z); break; } }
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .12, 8), new THREE.MeshStandardMaterial({ color: 0x30343e, metalness: .8, roughness: .4, emissive: 0x401010 })); hatch.position.copy(bay).add(new THREE.Vector3(0, .06, 0)); scene.add(hatch);
  CAP.G = { o, g, core, cracks, seg, halo, hatch, bay, x: o.x, z: o.z, y0: o.y0, hx: 1.3, hz: 1.3, h: 3.95, hp: CAP.max, sealed: false, t: 0, sp: 0, hitT: 0 }; CAP.on = true; }
function capClear() { const G = CAP.G; if (G) { scene.remove(G.g); scene.remove(G.hatch); const i = NATO.list.indexOf(G.o); if (i >= 0) { for (const q of [G.o.m, G.o.sh, G.o.tf]) scene.remove(q); NATO.list.splice(i, 1); } const si = STATIC.indexOf(G.o.st); if (si >= 0) STATIC.splice(si, 1); }
  for (const b of CAP.bots) scene.remove(b.m); CAP.bots.length = 0; if (CAP.burner) scene.remove(CAP.burner.m); CAP.burner = null; for (const W of CAP.wraps) scene.remove(W.V.g); CAP.wraps.length = 0; CAP.G = null; }
// ---------------------------------------------------------------- the bots: REPAIR (small, welding, they rush in when it's hurt) + the BURNER (flies in, burns vines)
function capBotMesh(burner) { const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: burner ? 0x3a2a24 : 0x2c3038, metalness: .7, roughness: .4, flatShading: true });
  const body = new THREE.Mesh(new THREE.BoxGeometry(burner ? .9 : .55, burner ? .5 : .45, burner ? 1.1 : .55), dark); g.add(body);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(burner ? .5 : .32, .1, .05), new THREE.MeshBasicMaterial({ color: burner ? 0xff7a1a : 0xff2a4a })); eye.position.set(0, .06, burner ? .56 : .29); g.add(eye);
  if (burner) { const nz = new THREE.Mesh(new THREE.CylinderGeometry(.08, .14, .6, 6).rotateX(Math.PI / 2), dark); nz.position.set(0, -.3, .5); g.add(nz); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .06, 10), dark); r.position.set(s * .7, .2, 0); g.add(r); } }
  else { const arm = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .45), dark); arm.position.set(.2, -.1, .35); g.add(arm); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .35, .08), dark); l.position.set(s * .2, -.36, 0); g.add(l); } }
  const bc = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, .16), new THREE.MeshBasicMaterial({ color: 0xff2a3a })); bc.position.y = burner ? .38 : .32; bc.name = 'beacon'; g.add(bc); if (!burner) g.scale.setScalar(1.35);   /* a blinking beacon: you can find them */
  g.traverse(q => { q.castShadow = true; }); scene.add(g); return g; }
function capSpawnBots(n = 3) { const G = CAP.G; if (!G || G.sealed) return; for (let i = 0; i < n; i++) { const m = capBotMesh(false); m.position.copy(G.bay).add(new THREE.Vector3((Math.random() - .5) * 1.2, .5, (Math.random() - .5) * 1.2));
    CAP.bots.push({ m, hp: 2, st: 'run', t: 0, a: i / n * 6.283 + Math.random(), sp: 0 }); }
  for (let k = 0; k < 10; k++) spawnDebris(G.bay.x, G.bay.y + .2, G.bay.z, (Math.random() - .5) * 3, 2 + Math.random() * 2, (Math.random() - .5) * 3, 0xff3050, .06, .5, 8); try { natTone(220, AC.currentTime, .3, .05, 'square'); natTone(330, AC.currentTime + .12, .3, .05, 'square'); } catch (e) {} capSay('REPAIR BOTS!'); }
function capBotDie(b, i) { try { explodeSmall(b.m.position.clone()); sfxImpact('metal', true, .7); } catch (e) {} scene.remove(b.m); CAP.bots.splice(i, 1); }
// ---------------------------------------------------------------- the plant bomb on the generator: BURST / BURN / SEAL by its state
function capTarget(p) { const G = CAP.G; if (!G || G.sealed) return null; return Math.hypot(p.x - G.x, p.z - G.z) < 4.5 ? { kind: 'gen', G, x: G.x, z: G.z, y0: G.y0, r: 1.55, h: G.h } : null; }
function capPop(p, Tg) { const G = Tg.G; try { natSporeBurst(p); natSndGrow(); } catch (e) {}
  const V = natVines(Tg, natRng(Math.floor(Math.random() * 1e9))); V.g.position.set(G.x, G.y0, G.z); scene.add(V.g); const st = capState(G);
  const W = { V, G, t: 0, mode: st === CAPST.HEALTHY ? 'burst' : st === CAPST.DAMAGED ? 'burn' : 'seal', done: false, sp: 0 }; CAP.wraps.push(W);
  if (W.mode === 'burn') { const m = capBotMesh(true); m.position.set(G.x + 22, G.y0 + 12, G.z - 14); CAP.burner = { m, hp: 4, W, st: 'fly', t: 0 }; } }
function capWrapTick(W, dt) { const G = W.G, U = W.V.U; W.t += dt;
  if (W.mode === 'burst') { U.uGr.value = Math.min(1, W.t / 1.1); U.uTi.value = Math.min(.6, Math.max(0, (W.t - .9) / .5));
    if (W.t > 1.45 && !W.done) { W.done = true;   /* IT BURSTS OUT: a power surge throws the vines off */
      for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, y = G.y0 + Math.random() * G.h; spawnDebris(G.x + Math.cos(a) * 1.5, y, G.z + Math.sin(a) * 1.5, Math.cos(a) * (6 + Math.random() * 6), 2 + Math.random() * 5, Math.sin(a) * (6 + Math.random() * 6), k % 3 ? 0x2f8a34 : 0x8fffe0, .07 + Math.random() * .08, .7 + Math.random() * .5, 10); }
      try { puff(new THREE.Vector3(G.x, G.y0 + 2, G.z), new THREE.Vector3(0, 1, 0), .5, 1, 5, facH(0x9ffcff), facH(0x2a6a8a), true, .8, 1); sfxImpact('metal', true, 1); natTone(70, AC.currentTime, .6, .2); natTone(1200, AC.currentTime, .25, .04, 'sawtooth'); } catch (e) {}
      G.hitT = .6; capSay('IT BURST FREE -- WEAKEN IT FIRST'); }
    if (W.done) { U.uFade.value = Math.max(0, 1 - (W.t - 1.45) * 6); return W.t > 1.8; } return false; }
  if (W.mode === 'burn') { U.uGr.value = Math.min(1, W.t / 1.6); U.uTi.value = Math.min(.4, Math.max(0, (W.t - 1.5) / 3));
    const B = CAP.burner; if (B && B.W === W) return false;   /* the burner decides it (below) */
    if (W.burned) { U.uFade.value = Math.max(0, U.uFade.value - dt * 1.5); return U.uFade.value <= 0; }
    W.mode = 'seal'; W.t = Math.max(W.t, 1.6); capSay('BURNER DOWN -- THE VINES HOLD'); return false; }
  // SEAL: the strangle timeline, but it HOLDS: the core dies, the machine becomes ground
  U.uGr.value = Math.min(1, W.t / 1.6); U.uTi.value = Math.min(1, Math.max(0, (W.t - 1.5) / 1.7));
  if (W.t > 1.6 && W.t < 3.3) { W.sp -= dt; if (W.sp <= 0) { W.sp = .1; const a = Math.random() * 6.283; spawnDebris(G.x + Math.cos(a) * 1.3, G.y0 + Math.random() * G.h, G.z + Math.sin(a) * 1.3, (Math.random() - .5) * 3, Math.random() * 2 + 1, (Math.random() - .5) * 3, 0xffd27a, .05, .4, 12); if (Math.random() < .4) natCreak(); } }
  if (W.t > 3.3 && !W.done) { W.done = true; G.sealed = true; G.o.lock = false; G.o.force = true; capSay('SEALED -- A GARDEN NOW');
    try { puff(new THREE.Vector3(G.x, G.y0 + 2.2, G.z), new THREE.Vector3(0, 1.5, 0), 1.6, .8, 3.5, facH(0xbfffd0), facH(0x3a6a3a), false, .7, 1.5); natSndChime && natSndChime(); } catch (e) {}
    for (let i = CAP.bots.length - 1; i >= 0; i--) capBotDie(CAP.bots[i], i);
    for (let a = 0; a < 6.28; a += .5) { const x = G.x + Math.cos(a) * 3.2, z = G.z + Math.sin(a) * 3.2; if (natClear(x, z)) { try { natSpot(x, z, undefined, false, false, 'MEADOW'); } catch (e) {} break; } }   /* the green round its foot */
    NAT.level = Math.min(3, NAT.level + NAT.steps); try { natUI(); } catch (e) {} }
  return false; }   /* sealed vines stay: they are part of the garden now */
// ---------------------------------------------------------------- the machine's state + the bots each frame
function capTick(dt) { const G = CAP.G; if (!G) return; G.t += dt; const st = capState(G), k = G.hp / CAP.max;
  if (!G.sealed) { const fl = st === CAPST.BROKEN ? (Math.sin(G.t * 31) > .2 && Math.random() > .12 ? 1 : .15) : st === CAPST.DAMAGED ? .65 + .35 * Math.sin(G.t * 5) : 1;
    G.core.material.color.setHex(st === CAPST.HEALTHY ? 0x4ff6ff : st === CAPST.DAMAGED ? 0xffa23a : 0xff2a3a).multiplyScalar(fl * (1 + G.hitT * 2));
    for (const c of G.cracks) c.visible = (1 - k) > c.userData.k * .9 + .08;
    const lit = Math.ceil(k * 10); G.seg.forEach((b, i) => { b.material.color.setHex(i < lit ? (st === CAPST.HEALTHY ? 0x4ff6ff : st === CAPST.DAMAGED ? 0xffa23a : 0xff2a3a) : 0x15171c); });
    G.halo.material.opacity = st === CAPST.BROKEN ? .35 + .3 * Math.sin(G.t * 6) : 0;
    G.sp -= dt; if (st !== CAPST.HEALTHY && G.sp <= 0) { G.sp = st === CAPST.BROKEN ? .08 : .45; const a = Math.random() * 6.283, y = G.y0 + .6 + Math.random() * 3;
      for (let j = 0; j < (st === CAPST.BROKEN ? 4 : 2); j++) spawnDebris(G.x + Math.cos(a) * 1, y, G.z + Math.sin(a) * 1, Math.cos(a) * 3 + (Math.random() - .5) * 2, Math.random() * 3, Math.sin(a) * 3 + (Math.random() - .5) * 2, j ? 0xfff0a0 : 0xff8a2a, .04, .35, 10);
      if (st === CAPST.BROKEN && Math.random() < .5) try { puff(new THREE.Vector3(G.x + (Math.random() - .5), G.y0 + G.h, G.z + (Math.random() - .5)), new THREE.Vector3(0, 1.6, 0), 1.4, .3, 1.4, facH(0x3a3a3e), facH(0x1a1a1c), false, .6, .6, .8); } catch (e) {} }
    // repair bots: whenever it's hurt and none are out, after a beat they rush in
    if (k < .6 && !CAP.bots.length) { CAP.cd -= dt; if (CAP.cd <= 0) { capSpawnBots(3); CAP.cd = 7; } } else if (k >= .6) CAP.cd = 2.5; }
  else { G.core.material.color.setHex(0x101410); for (const c of G.cracks) c.visible = false; G.seg.forEach(b => b.material.color.setHex(0x1a2a1a)); G.halo.material.opacity = 0; }
  G.hitT = Math.max(0, G.hitT - dt * 3);
  for (let i = CAP.bots.length - 1; i >= 0; i--) { const b = CAP.bots[i], p = b.m.position; b.t += dt; { const bc = b.m.getObjectByName('beacon'); if (bc) bc.material.color.setHex(Math.sin(b.t * 12) > 0 ? 0xff2a3a : 0xffe0e0); }
    const tx = G.x + Math.cos(b.a) * 1.75, tz = G.z + Math.sin(b.a) * 1.75, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > .2) { const s = Math.min(d, dt * 5.5); p.x += dx / d * s; p.z += dz / d * s; b.m.rotation.y = Math.atan2(dx, dz); p.y = natTop(p.x, p.z) + .55 + Math.abs(Math.sin(b.t * 14)) * .08; }
    else { b.m.rotation.y = Math.atan2(G.x - p.x, G.z - p.z); p.y = G.y0 + .55; G.hp = Math.min(CAP.max, G.hp + dt * 1.6); b.sp -= dt;   /* WELD */
      if (b.sp <= 0) { b.sp = .07; _capv.set(p.x + (G.x - p.x) * .3, p.y - .05, p.z + (G.z - p.z) * .3); for (let j = 0; j < 2; j++) spawnDebris(_capv.x, _capv.y, _capv.z, (Math.random() - .5) * 2.5, Math.random() * 2, (Math.random() - .5) * 2.5, j ? 0xbfe8ff : 0x4fa8ff, .035, .3, 10); } }
    if (G.hp >= CAP.max) { b.a += dt; } }
  // the BURNER: flies to the vines, hovers, burns them off -- unless she brings it down first
  const B = CAP.burner; if (B) { const p = B.m.position, W = B.W; B.t += dt;
    const tx = G.x + 3, ty = G.y0 + 3.2, tz = G.z - 2; _capv.set(tx - p.x, ty - p.y, tz - p.z); const d = _capv.length();
    if (B.st === 'fly') { p.addScaledVector(_capv.normalize(), Math.min(d, dt * 11)); B.m.lookAt(G.x, G.y0 + 2, G.z); if (d < .4) { B.st = 'burn'; B.t = 0; capSay('A BURNER -- SHOOT IT DOWN'); } }
    else if (B.st === 'burn') { B.m.lookAt(G.x, G.y0 + 1.5, G.z); p.y = ty + Math.sin(B.t * 3) * .15; W.V.U.uFade.value = Math.max(0, 1 - B.t / 2.4);
      if (Math.random() < .8) { const v = new THREE.Vector3(G.x - p.x, G.y0 + 1.2 - p.y, G.z - p.z).normalize().multiplyScalar(7); try { puff(p.clone().addScaledVector(v, .08), v.add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5), (Math.random() - .5) * 2)), .45, .15, .9, facH(0xffe07a), facH(0xff4a10), true, .9, .5); } catch (e) {} }
      if (B.t > 2.4) { W.burned = true; B.st = 'leave'; capSay('BURNED OFF -- BREAK IT MORE'); } }
    else { p.y += dt * 6; p.x += dt * 8; if (p.y > G.y0 + 30) { scene.remove(B.m); CAP.burner = null; } } }
  for (let i = CAP.wraps.length - 1; i >= 0; i--) { const W = CAP.wraps[i]; if (capWrapTick(W, dt)) { scene.remove(W.V.g); CAP.wraps.splice(i, 1); } } }
function capHurt(dmg) { const G = CAP.G; if (!G || G.sealed) return; G.hp = Math.max(0, G.hp - dmg); G.hitT = Math.min(1, G.hitT + .3); }
// ---------------------------------------------------------------- hooks: shots, blasts, the plant bomb, the sandbox tick + placement
bulletHit = (bh => function (p, dir, dmg = 1) { if (CAP.on && !BOT.shooter) { const G = CAP.G;
    if (CAP.burner && CAP.burner.st !== 'leave' && p.distanceTo(CAP.burner.m.position) < .8) { if (--CAP.burner.hp <= 0) { const B = CAP.burner; try { explode(B.m.position.clone(), 1.4, .4, .2); } catch (e) {} scene.remove(B.m); CAP.burner = null; } return 'robot'; }
    for (let i = CAP.bots.length - 1; i >= 0; i--) { const b = CAP.bots[i]; if (p.distanceTo(b.m.position) < .5) { b.hp -= dmg; if (b.hp <= 0) capBotDie(b, i); return 'robot'; } }
    if (G && !G.sealed && Math.abs(p.x - G.x) < G.hx && Math.abs(p.z - G.z) < G.hz && p.y > G.y0 && p.y < G.y0 + G.h) { capHurt(dmg); return 'block_metal'; } }
  return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3, power = 1) { try { if (CAP.on) { const G = CAP.G;
      for (let i = CAP.bots.length - 1; i >= 0; i--) if (CAP.bots[i].m.position.distanceTo(p) < R + .5) capBotDie(CAP.bots[i], i);
      if (CAP.burner && CAP.burner.m.position.distanceTo(p) < R + .8) { scene.remove(CAP.burner.m); CAP.burner = null; }
      if (G && !G.sealed) { const d = Math.max(0, Math.hypot(p.x - G.x, p.z - G.z) - 1.3); if (d < R + 1.5) capHurt(14 * power * (1 - d / (R + 1.5))); } } } catch (e) {}
  return ex.apply(this, arguments); })(explode);
natPop = (np => function (p) { const Tg = CAP.on ? capTarget(p) : null; if (Tg) return capPop(p, Tg); return np(p); })(natPop);
natObjsPlace = (op => function (P) { const r = op(P); try { capBuild(); } catch (e) { NAT.err = 'cap: ' + e.message; } return r; })(natObjsPlace);
natTick = (nt => function (dt) { nt(dt); if (NAT.on && CAP.on) try { capTick(dt); } catch (e) { NAT.err = 'cap tick: ' + e.message; } })(natTick);
setTimeout(() => { if (!NAT.on) return;
  if (typeof perfStep === 'function') perfStep('CAPTURE: GENERATOR HP', () => CAP.G ? Math.round(CAP.G.hp) : 0, v => { if (CAP.G && !CAP.G.sealed) CAP.G.hp = v; }, 4, 0, CAP.max, v => v + ' / ' + CAP.max + ' ' + (capState() || ''), 'MISC');
  if (typeof perfRow === 'function') for (const [t, f] of [['CAPTURE: RESET THE GENERATOR', () => capBuild()], ['CAPTURE: SPAWN REPAIR BOTS', () => capSpawnBots(3)]]) { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); perfRow('MISC', b); }
  if (window.JAX && window.JAX.nature) window.JAX.nature.cap = () => { const G = CAP.G; return G ? { x: +G.x.toFixed(1), z: +G.z.toFixed(1), y0: G.y0, hp: +G.hp.toFixed(1), st: capState(), bots: CAP.bots.length, burner: CAP.burner && CAP.burner.st, wraps: CAP.wraps.map(W => W.mode + (W.done ? ':done' : '')), k: +G.o.k.toFixed(2), tree: !!G.o.tree, log: CAP.log.slice(-6) } : null; };
  if (window.JAX && window.JAX.nature) { window.JAX.nature.capHurt = d => capHurt(d); window.JAX.nature.capBots = () => CAP.bots.map(b => b.m.position.toArray()); } }, 0);
