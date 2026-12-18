// ================================================================ THE MEGA CANNON (Colin, Dec 15 + Dec 18: "a SUPER WEAPON ... a GIANT BLASTER: it CHARGES UP for a while
// (a building whine, the gun unfolding / glowing, a SUBTLE shake), then FIRES CONTINUOUSLY: a giant pulsing, swirling, massive stream that WIPES OUT building bases ...
// rare and dominant, Smash-hammer feel: a pickup / drop with limited beam time; aiming the SAME as every other weapon").
// RARE PICKUP: a cannon pod lies on the street (MGC.every s of play, one at a time, 10-18 m ahead of her; never off the flat world) -- walk over it: the cannon folds onto
// her back with MGC.cap s of BEAM TIME (the meter by the left column: MGC + the seconds left). While she carries it the FIRE input (touch fire / pad RT / mouse) is
// the cannon's: her guns hold their fire.
// HOLD FIRE: CHARGE (MGC.chT s) -- the pod unfolds over her right shoulder, its three coils glow up hotter and faster, a rising whine (09 sfxGun rail charge), a
// small sputter out of the muzzle at the end, a subtle shake. Let go during the charge = it powers down (no beam time spent).
// THEN THE BEAM, for as long as fire is held (or the beam time runs out): the camera's centre ray (the same aim as the guns), pitch clamped, radius MGC.R m, up to
// MGC.range m -- three open tubes on one swirling, pulsing additive shader (a hot core, a sheath, a helix of bands round it; no light, no disc, no ball):
//   CARVE   every block cell in the tube goes (lootCell + removeCell, pooled debris capped), per frame capped (MGC.capCells); what loses support FALLS (02
//           collapse every MGC.colT s: the same crash the slam / blasts use), net-synced (netTunnel)
//   HOUSES  the fractured houses (12n frxImpact) along the beam every MGC.tick s: their pieces break and fly with the beam
//   KILL    every enemy the tube touches dies (04 hurtGolem 999 + its hit FX)
//   BLAST   where the beam ends (a wall, the ground) a real blast every MGC.boomT s (03 explode: vehicles, players, props, the systems that listen to blasts)
//   REACH   bots, drones, hives, cube-paint bots, hub NPCs, the arena ball, props, towers, PAINT along the ground track
// A wide box (not blocks) stops the beam there. Let go: the pod folds back (the beam time left stays). Out of time: it folds and is gone.
// Phone budget: three beam meshes, one shader, no light; debris capped; one collapse per .25 s; the per-frame cost measured (MGC.ms / msMax, the build note).
// Perf PLAYER & MOVES: MEGA CANNON ON / OFF, MEGA BEAM TIME, MEGA: DROP ONE HERE, MEGA: FILL (debug). Debug: JAX.mega.give() / .fire(s) / .drop().
const MGC = { on: (() => { try { return localStorage.getItem('jax.mega') !== 'OFF'; } catch (e) { return true; } })(),
  cap: (() => { try { const v = +localStorage.getItem('jax.mcnCap'); return v >= 5 && v <= 30 ? v : 12; } catch (e) { return 12; } })(),
  every: 240, R: 1.5 /* (Colin: a ~5 ft radius death beam) */, range: 46, unT: .55, chT: 1.6, foldT: .5, capCells: 60, colT: .25, tick: .2, boomT: .3, pitchUp: 25, pitchDn: 35,
  ammo: 0, st: 'idle', t: 0, g: null, beam: null, core: null, swirl: null, btn: null, sids: new Set(), colAt: 0, tickAt: 0, boomAt: 0, len: 0, forceT: 0, whineT: 0, playT: 0, drop: null,
  n: { cells: 0, kills: 0, deb: 0, fires: 0, picks: 0, drops: 0, booms: 0, frx: 0 },
  dir: new THREE.Vector3(0, 0, 1), mz: new THREE.Vector3(), sh: new THREE.Vector3(), U: { uT: { value: 0 }, uA: { value: 0 }, uP: { value: 0 } } };
const _mcnQ = new THREE.Quaternion(), _mcnQ2 = new THREE.Quaternion(), _mcnV = new THREE.Vector3(), _mcnW = new THREE.Vector3(), _mcnUp = new THREE.Vector3(0, 1, 0), _mcnS = new THREE.Vector3();
const mcnCan = () => MGC.on && MGC.ammo > 0 && !selecting && GF.kind === 'flat' && !!model && !player.down;
const mcnFiring = () => MGC.forceT > 0 || (typeof input !== 'undefined' && !!input.firing);
// ---- the cannon: a back pod, a two-part arm, the barrel with three cyan coils (the title set's gunmetal + cyan edge style), built once
function mcnBuild() { const g = new THREE.Group(); g.name = 'mcnCannon'; g.visible = false;
  const metal = new THREE.MeshStandardMaterial({ color: 0x34303f, roughness: .38, metalness: .78 }), dark = new THREE.MeshStandardMaterial({ color: 0x1b1824, roughness: .5, metalness: .6 });
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.4, 2.8), toneMapped: false }), pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .35, 1.9), toneMapped: false });
  const pod = new THREE.Mesh(new THREE.BoxGeometry(.34, .42, .14), metal); g.add(pod);
  for (const sx of [-.1, .1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.03, .34, .02), cyan); s.position.set(sx, 0, -.072); g.add(s); }
  const arm = new THREE.Group(); arm.position.set(.12, .2, 0); g.add(arm);   /* the shoulder joint, on the pod's top right corner */
  const seg = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, .24).translate(0, 0, .12), dark); arm.add(seg);
  const head = new THREE.Group(); head.position.set(0, 0, .24); arm.add(head);   /* the barrel's hinge, at the arm's end */
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .095, .95, 14).rotateX(Math.PI / 2).translate(0, 0, .42), metal); head.add(bar);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .22, 14).rotateX(Math.PI / 2).translate(0, 0, .12), dark); head.add(sleeve);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 6, 20).translate(0, 0, 0), i === 1 ? pink : cyan); c.position.z = .38 + i * .16; head.add(c); }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.085, .016, 6, 20), cyan); lip.position.z = .89; head.add(lip);
  scene.add(g); MGC.g = g; MGC.arm = arm; MGC.head = head; MGC.coils = [cyan, pink];
  // the beam: an open tube (no end caps: no disc), additive, a hot core + a soft sheath that thins to its edge, scrolling bands, no light
  const tube = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, .5, 0);
  const mk = (kind) => new THREE.ShaderMaterial({ uniforms: { uT: MGC.U.uT, uA: MGC.U.uA, uP: MGC.U.uP }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uA, uP; varying vec2 vU; varying float vF; void main() { float K = ${kind}.;
      float e = mix(K == 1. ? .75 : .3, 1., pow(clamp(vF, 0., 1.), K == 1. ? 1.2 : 2.2));   /* a body glow at any angle (a pure fresnel faded to nothing seen down its own line) */
      float tip = (1. - smoothstep(.93, 1., vU.y)) * smoothstep(0., .02, vU.y), L = vU.y * 46.;
      float pulse = .75 + .25 * sin(L * .55 - uT * 26.);                                       /* fat pulses running out along it */
      float sw = sin(vU.x * 6.2832 * (K == 2. ? 3. : 2.) + L * (K == 2. ? .9 : .45) - uT * (K == 2. ? 22. : 14.));   /* the SWIRL: a helix wound round the tube */
      float band = K == 2. ? smoothstep(.35, .95, sw) : .7 + .3 * sw;
      vec3 c = K == 1. ? vec3(1.7, 2.6, 2.9) * (.75 + .25 * pulse) : K == 2. ? mix(vec3(2.4, .5, 2.), vec3(.6, 2.4, 2.8), .5 + .5 * sin(L * .2 - uT * 6.)) : mix(vec3(1.5, .3, 1.7), vec3(.3, 1.9, 2.5), e) * band * pulse;
      float a = e * tip * uA * (K == 1. ? 1. : K == 2. ? .7 * band : .5) * (1. + .35 * uP); gl_FragColor = vec4(c * a, a); }` });
  const beam = new THREE.Mesh(tube, mk(0)), core = new THREE.Mesh(tube, mk(1)), swirl = new THREE.Mesh(tube, mk(2)); for (const m of [beam, core, swirl]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); }
  MGC.beam = beam; MGC.core = core; MGC.swirl = swirl; }
// her back: Spine2's world spot, set back + up a little; her facing from the model
function mcnPlace(e) { const rec = RECS[charId], sp = rec && rec.spine2; if (!sp || !MGC.g) return; model.updateMatrixWorld(); sp.getWorldPosition(_mcnV);
  const yaw = player.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw); const g = MGC.g; g.position.set(_mcnV.x - fx * .2, _mcnV.y + .02, _mcnV.z - fz * .2); g.rotation.set(0, yaw, 0);
  // folded: the arm lies down the back, the barrel along it (pointing down); open: the arm swings up over the right shoulder, the barrel onto the aim
  const k = e * e * (3 - 2 * e); MGC.arm.rotation.set(-Math.PI / 2 + k * (Math.PI / 2 + .35), 0, k * -.25); MGC.arm.position.set(-.12 - k * .06, .2 + k * .08, 0);   /* her right = -x in her frame */
  g.updateMatrixWorld(true); MGC.head.quaternion.identity(); MGC.head.updateMatrixWorld(true);
  if (k > .001) { const pq = MGC.head.parent.getWorldQuaternion(_mcnQ), fold = _mcnQ2.copy(pq);   /* folded: the barrel as the arm holds it (local identity) */
    const aim = new THREE.Quaternion().setFromUnitVectors(_mcnW.set(0, 0, 1), MGC.dir), want = fold.clone().slerp(aim, k);   /* open: its +z (the barrel) along the aim */
    MGC.head.quaternion.copy(pq.clone().invert().multiply(want)); MGC.head.updateMatrixWorld(true); }
  MGC.mz.set(0, 0, .95).applyMatrix4(MGC.head.matrixWorld); }
// the aim: the camera's centre ray, pitch clamped; her body turns onto it while it fires
function mcnAim() { if (MGC.aimFix) { MGC.dir.fromArray(MGC.aimFix).normalize(); return; } /* (debug: a fixed aim for the side-view captures) */ camera.updateMatrixWorld(); camera.getWorldDirection(_mcnV); let p = Math.asin(clamp(_mcnV.y, -1, 1)); p = clamp(p, -MGC.pitchDn * Math.PI / 180, MGC.pitchUp * Math.PI / 180);
  const h = Math.hypot(_mcnV.x, _mcnV.z) || 1; MGC.dir.set(_mcnV.x / h * Math.cos(p), Math.sin(p), _mcnV.z / h * Math.cos(p)).normalize(); }
// ---- the beam's work, every frame while it fires
function mcnCarve(a, d, len, dt) { const R = MGC.R, R2 = R * R, gone = [], hit = new Set(); let n = 0, deb = 0;
  // a basis across the beam
  const ux = Math.abs(d.y) < .95 ? _mcnUp : _mcnW.set(1, 0, 0), s1 = _mcnS.crossVectors(d, ux).normalize(), s2 = new THREE.Vector3().crossVectors(d, s1);
  outer: for (let t = .6; t <= len; t += CELL * .9) for (let u = -R; u <= R; u += CELL * .8) for (let v = -R; v <= R; v += CELL * .8) { if (u * u + v * v > R2) continue;
    const x = a.x + d.x * t + s1.x * u + s2.x * v, y = a.y + d.y * t + s1.y * u + s2.y * v, z = a.z + d.z * t + s1.z * u + s2.z * v; const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL), ck = Math.floor(z / CELL); if (cj < 0) continue;
    const cl = cells.get(key(ci, cj, ck)); if (!cl) continue; const cx = (ci + .5) * CELL, cy = (cj + .5) * CELL, cz = (ck + .5) * CELL;
    if (deb < 6 && Math.random() < .35) { spawnDebris(cx, cy, cz, d.x * rand(6, 12) + rand(-3, 3), rand(2, 7), d.z * rand(6, 12) + rand(-3, 3), cl.color, CELL * rand(.35, .6), rand(1.2, 2.4), 10, cl.fam); deb++; }
    lootCell(cl, cx, cy, cz); hit.add(cl.sid); MGC.sids.add(cl.sid); gone.push(ci, cj, ck); removeCell(cl); n++; if (n >= MGC.capCells) break outer; }
  if (n) { markHit(hit); cellsDirty(); if (typeof netTunnel === 'function') netTunnel(gone); MGC.n.cells += n; MGC.n.deb += deb; } return n; }
function mcnHurt(a, d, len) { const R = MGC.R; for (const G of golems.slice()) { if (!G.alive || G.drop > 0 || MGC.kill.has(G)) continue; const c = _mcnV.set(G.pos.x, G.pos.y + (G.cy || (G.h || 1.4) * .55), G.pos.z);
    const t = clamp(c.clone().sub(a).dot(d), 0, len), q = _mcnW.copy(a).addScaledVector(d, t), dd = q.distanceTo(c); if (dd > R + (G.r || .6)) continue;
    MGC.kill.add(G); const push = d.clone().multiplyScalar(6).add(new THREE.Vector3(0, 3, 0)); BLASTHIT.on = true; try { hurtGolem(G, 999, push, q.clone()); } finally { BLASTHIT.on = false; }
    try { enemyHitFx(G, 999, d.clone(), q.clone(), !G.alive, { blast: 1 }); } catch (e) {} MGC.n.kills++; } }
function mcnReach(a, d, len) { const R = MGC.R; for (let t = 1.5; t <= len; t += 3) { const p = a.clone().addScaledVector(d, t);
    try { if (typeof botBlast === 'function') botBlast(p, R + .4, 2); } catch (e) {} try { if (typeof drnBlast === 'function') drnBlast(p, R + .3); } catch (e) {} try { if (typeof hiveBlast === 'function') hiveBlast(p, R + .5); } catch (e) {}
    try { if (typeof cpBlast === 'function') cpBlast(p, R + .3); } catch (e) {} try { if (typeof hublBoom === 'function') hublBoom(p, R + .5, .6); } catch (e) {} try { if (typeof arnBlast === 'function') arnBlast(p, R + .4, 1.3, true); } catch (e) {}
    try { if (typeof towerBlast === 'function') towerBlast(p, R + .4); } catch (e) {} try { const P = propAt(p, R * .6); if (P && P.alive) smashProp(P, d.clone().multiplyScalar(4)); } catch (e) {}
    try { const gy = groundUnder(p.x, p.z, p.y + .1); if (p.y - gy < R + 1.6 && typeof paintExplode === 'function') paintExplode(_mcnS.set(p.x, gy + .05, p.z), R + .6); } catch (e) {} } }   /* paint: only where the beam runs near the ground */
// how far the beam runs: the range, the ground, or a wide box (not blocks: those it carves)
function mcnLen(a, d) { let len = MGC.range; for (let t = .5; t < len; t += .5) { const x = a.x + d.x * t, y = a.y + d.y * t, z = a.z + d.z * t; if (y < groundUnder(x, z, y + .05) - .05 || y < -.5) { len = t; break; }
    if ((t * 2 | 0) % 4 === 0) for (const b of STATIC) { const mn = b.min, mx = b.max; if (!mn || b.jk || (mx.x - mn.x < 1.2 && mx.z - mn.z < 1.2)) continue; if (x > mn.x && x < mx.x && y > mn.y && y < mx.y && z > mn.z && z < mx.z) { len = t; break; } } }
  return len; }
function mcnTick(dt) { const t0 = performance.now(); try { mcnTick0(dt); } finally { if (MGC.st === 'fire') { const ms = performance.now() - t0; MGC.ms = (MGC.ms || ms) * .9 + ms * .1; MGC.msMax = Math.max(MGC.msMax || 0, ms); } } }   /* the measured cost while it fires */
function mcnTick0(dt) { const P = player; if (!MGC.on) { if (MGC.g) MGC.g.visible = false; mcnBeamOff(); mcnUI(); return; }
  if (MGC.forceT > 0) MGC.forceT -= dt; mcnUI(); mcnDropTick(dt); if (MTOP.list.length) mtopTick(dt);
  if (!model || selecting) { if (MGC.g) MGC.g.visible = false; if (MGC.st !== 'idle') mcnStop(); return; }
  if (MGC.ammo > 0 || MGC.st !== 'idle') P.fireCd = Math.max(P.fireCd || 0, .12);   /* she carries it: the FIRE input is the cannon's, her guns hold */
  const fire = mcnFiring();
  if (MGC.st === 'idle') { const show = mcnCan(); if (show && !MGC.g) mcnBuild(); if (MGC.g) { MGC.g.visible = show; if (show) mcnPlace(0); }
    if (show && fire) { mcnAim(); MGC.st = 'charge'; MGC.t = 0; MGC.whineT = 0; MGC.n.fires++; MGC.kill = new Set(); try { sfxSet('imp_metal', .55, .55, .65); sfxSet('clang', .35, .45, .5); haptic(25); } catch (e) {} try { if (typeof sfxGun === 'function') sfxGun('rail', 'charge', { dur: MGC.chT }); } catch (e) {} }
    return; }
  MGC.t += dt; MGC.g.visible = true;
  if (MGC.st === 'charge') { mcnAim(); const u = Math.min(1, MGC.t / MGC.chT); mcnPlace(Math.min(1, MGC.t / MGC.unT)); P.yaw = Math.atan2(MGC.dir.x, MGC.dir.z);
    /* the coils: hotter + faster with the charge */ const fl = .55 + .45 * Math.sin(MGC.t * (10 + 50 * u * u)); MGC.coils[0].color.setRGB(.5 + 1.5 * u * fl, 2.4 + .8 * u * fl, 2.8 + .6 * u); MGC.coils[1].color.setRGB(2.6 + 1.2 * u * fl, .35 + .6 * u, 1.9 + .6 * u * fl);
    if ((MGC.whineT -= dt) <= 0) { MGC.whineT = .16 - .1 * u; try { sfxSet('ui', .12 + .18 * u, .55 + 1.4 * u, .6 + 1.45 * u); } catch (e) {} }   /* the building whine (over the rail charge) */
    try { shk('misc', .012 + .03 * u * u, .1); } catch (e) {}   /* SUBTLE */
    if (u > .8) { /* the sputter: a thin flicker out of the muzzle */ const a = MGC.mz, d = MGC.dir; _mcnQ.setFromUnitVectors(_mcnUp, d); const k = (u - .8) / .2, w = MGC.R * .08 * (1 + Math.sin(MGC.t * 90)); MGC.core.visible = true; MGC.core.position.copy(a); MGC.core.quaternion.copy(_mcnQ); MGC.core.scale.set(w, 1 + 3 * k, w); MGC.U.uA.value = .5 + .5 * Math.random(); MGC.U.uT.value += dt; }
    if (!fire) { MGC.st = 'fold'; MGC.t = 0; mcnBeamOff(); try { sfxSet('imp_metal', .3, .8, .9); } catch (e) {} return; }   /* let go mid-charge: powers down, no beam time spent */
    if (u >= 1) { MGC.st = 'fire'; MGC.t = 0; MGC.colAt = MGC.tickAt = MGC.boomAt = 0; try { sfxSet('boom', 1, .4, .5); sfxSet('xboom', .7, .5, .6); haptic(70); shk('misc', .08, .25); } catch (e) {} }
    return; }
  if (MGC.st === 'fire') { MGC.lastFireAt = performance.now(); mcnAim(); P.yaw = Math.atan2(MGC.dir.x, MGC.dir.z); mcnPlace(1);   /* she braces + turns onto the aim */
    MGC.ammo = Math.max(0, MGC.ammo - dt);
    const a = MGC.mz, d = MGC.dir, len = mcnLen(a, d); MGC.len = len; const fade = Math.min(1, MGC.t / .12);
    MGC.U.uT.value += dt; MGC.U.uA.value = fade; MGC.U.uP.value = .5 + .5 * Math.sin(MGC.t * 9); const r = MGC.R * (.9 + .12 * Math.sin(MGC.t * 9) + .05 * Math.sin(MGC.t * 37)) * (.6 + .4 * Math.min(1, MGC.t / .2));
    _mcnQ.setFromUnitVectors(_mcnUp, d); for (const [m, w] of [[MGC.beam, r], [MGC.core, r * .4], [MGC.swirl, r * 1.12]]) { m.visible = true; m.position.copy(a); m.quaternion.copy(_mcnQ); m.scale.set(w, len, w); }
    mcnCarve(a, d, len, dt); mcnHurt(a, d, len);
    if ((MGC.tickAt -= dt) <= 0) { MGC.tickAt = MGC.tick; mcnReach(a, d, len); mcnHouses(a, d, len); try { sfxSet('rumble', .45, .5, .6); } catch (e) {} }
    if ((MGC.boomAt -= dt) <= 0 && len < MGC.range - .5) { MGC.boomAt = MGC.boomT; const e = a.clone().addScaledVector(d, len - .3); try { explode(e, 2.6, 1.4, .8, false, MGC.n.booms % 2 ? 'boom' : 'xboom'); MGC.n.booms++; } catch (er) {} }   /* the impact: a real blast where it ends */
    if ((MGC.colAt -= dt) <= 0 && MGC.sids.size) { MGC.colAt = MGC.colT; const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) { console.warn('[mega] collapse', e); } }
    try { shk('misc', .035 + .015 * Math.sin(MGC.t * 17), .1); } catch (e) {} P.vel.x -= d.x * 2.2 * dt; P.vel.z -= d.z * 2.2 * dt;   /* a steady recoil push */
    if (!fire || MGC.ammo <= 0) { MGC.st = 'fold'; MGC.t = 0; mcnBeamOff(); if (MGC.sids.size) { const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) {} } try { sfxSet('imp_metal', .4, .7, .8); } catch (e) {}
      if (MGC.ammo <= 0) { try { lootToast('MEGA CANNON SPENT', 0xff5fd2); } catch (e) {} } } return; }
  if (MGC.st === 'fold') { mcnPlace(Math.max(0, 1 - MGC.t / MGC.foldT)); if (MGC.t >= MGC.foldT) { MGC.st = 'idle'; if (MGC.ammo <= 0) MGC.g.visible = false; } } }
// the fractured houses along the beam: their pieces break and fly with it
function mcnHouses(a, d, len) { if (typeof frxImpact !== 'function') return; for (let t = 1.5; t <= len; t += 2.5) { try { MGC.n.frx += frxImpact(a.clone().addScaledVector(d, t), MGC.R + .6, 2.2, d) || 0; } catch (e) {} } }
function mcnBeamOff() { for (const m of [MGC.beam, MGC.core, MGC.swirl]) if (m) m.visible = false; MGC.U.uA.value = 0; }
function mcnStop() { mcnBeamOff(); MGC.st = 'idle'; if (MGC.g) MGC.g.visible = false; }
// ---- THE PICKUP: the folded pod on the street, a slow turn + bob, a ring on the ground; rare
function mcnDrop(at) { if (MGC.drop) mcnDropGone(); if (!MGC.g) mcnBuild(); const g = new THREE.Group(); const pod = MGC.g.children[0].clone(); pod.scale.setScalar(1.6); g.add(pod);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .82, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .35, 1.9), toneMapped: false, transparent: true, opacity: .8, depthWrite: false })); ring.position.y = -.85; g.add(ring);
  const y = groundUnder(at.x, at.z, at.y + 3); g.position.set(at.x, y + .95, at.z); scene.add(g); MGC.drop = { g, pod, ring, t: 0, y }; MGC.n.drops++; return g; }
function mcnDropGone() { if (!MGC.drop) return; scene.remove(MGC.drop.g); MGC.drop.ring.geometry.dispose(); MGC.drop.ring.material.dispose(); MGC.drop = null; }
function mcnDropTick(dt) { const P = player, D = MGC.drop; if (!selecting && model && GF.kind === 'flat' && MGC.ammo <= 0 && !D) { MGC.playT += dt; if (MGC.playT >= MGC.every) { MGC.playT = 0; const a = P.yaw + (Math.random() - .5) * 1.2, r = 10 + Math.random() * 8;
      const at = new THREE.Vector3(P.pos.x + Math.sin(a) * r, P.pos.y, P.pos.z + Math.cos(a) * r); if (!solidAt(at.clone().setY(at.y + 1))) { mcnDrop(at); try { lootToast('A MEGA CANNON DROPPED NEARBY', 0xff5fd2); } catch (e) {} } } }
  if (!D) return; D.t += dt; D.pod.rotation.y += dt * 1.4; D.g.position.y = D.y + .95 + Math.sin(D.t * 2.2) * .12; D.ring.material.opacity = .5 + .3 * Math.sin(D.t * 4);
  if (GF.kind === 'flat' && model && !selecting && Math.hypot(P.pos.x - D.g.position.x, P.pos.z - D.g.position.z) < 1.7 && Math.abs(P.pos.y - D.y) < 2.5) { mcnDropGone(); mcnGive(); } }
function mcnGive() { MGC.ammo = MGC.cap; MGC.n.picks++; try { sfxSet('powerup', .6, .7, .8); sfxSet('clang', .5, .5, .6); haptic(40); lootToast('MEGA CANNON: HOLD FIRE TO CHARGE', 0xff5fd2); } catch (e) {} }
// ---- the meter (not a button: fire is the same as every gun): MGC + the beam seconds left, by the left column
function mcnUI() { if (!MGC.btn) { const b = document.createElement('div'); b.id = 'megabtn'; b.innerHTML = '<span>✸</span><small>MEGA</small>'; document.body.appendChild(b); MGC.btn = b;
    const st = document.createElement('style'); st.textContent = '#megabtn { position: fixed; left: calc(env(safe-area-inset-left) + 14px); bottom: calc(env(safe-area-inset-bottom) + 34% + 152px); z-index: 6; width: 52px; height: 40px; border-radius: 20px; display: none; flex-direction: column; align-items: center; justify-content: center; pointer-events: none;'
      + ' color: #fff; border: 1px solid rgba(255,90,220,.9); --c: 0%; background: linear-gradient(0deg, rgba(255,58,210,.42) var(--c), rgba(10,14,10,.25) var(--c)); font: 700 9px system-ui; }'
      + ' #megabtn span { font-size: 15px; line-height: 15px; } #megabtn.busy { border-color: rgba(120,240,255,.95); box-shadow: 0 0 0 1px rgba(0,0,0,.4); }';
    document.head.appendChild(st); }
  const b = MGC.btn, show = MGC.on && !selecting && (MGC.ammo > 0 || MGC.st !== 'idle'); b.style.display = show ? 'flex' : 'none'; if (!show) return;
  b.style.setProperty('--c', Math.round(MGC.ammo / MGC.cap * 100) + '%'); b.classList.toggle('busy', MGC.st !== 'idle'); const sm = b.lastChild, tx = MGC.ammo.toFixed(1) + ' s'; if (sm.textContent !== tx) sm.textContent = tx; }
// ---- THE TOPPLE (orchestrator / Colin: "when the beam cuts a block building's base, the part above falls as a big dramatic chunk: tilt and crash, not a trickle").
// 02 collapse hands a loose mass (>= MTOP.min blocks, while the cannon fires or just after) to mcnTopple: it is drawn as ONE instanced rigid chunk on a pivot at
// the cut's far edge (away from her, along the beam) and falls like a toppling rod -- the base gone, the pivot drops to the ground while the chunk tips over
// (theta'' = 1.5 g / H sin theta) -- until it lies past MTOP.crashA or a corner meets the ground: then it BREAKS -- the blocks binned (02 COLL.cap) into debris
// that leave with the chunk's own velocity at that point, a crash + a blast at the impact, a shake. MTOP.max chunks at once; each block costs one instance.
const MTOP = { on: true, min: 30, max: 3, crashA: 1.25, list: [], n: { topples: 0, crash: 0, blocks: 0 } };
const _mtA = new THREE.Vector3(), _mtB = new THREE.Vector3(), _mtQ = new THREE.Quaternion(), _mtM = new THREE.Matrix4(), _mtC = new THREE.Color(), _mtS = new THREE.Vector3(1, 1, 1), _mtI = new THREE.Quaternion();
function mcnTopple(loose) { const LG = MTOP.log || (MTOP.log = []); if (LG.length < 40) LG.push(loose.length); /* (debug: the hand-offs) */ if (!MTOP.on || loose.length < MTOP.min || MTOP.list.length >= MTOP.max) return false;
  const live = MGC.st === 'fire' || MGC.st === 'fold' || (performance.now() - (MGC.lastFireAt || -1e9)) < 2500; if (!live) return false;
  let x0 = 1e9, x1 = -1e9, j0 = 1e9, j1 = -1e9, z0 = 1e9, z1 = -1e9, cx = 0, cz = 0; for (const c of loose) { const x = (c.i + .5) * CELL, z = (c.k + .5) * CELL; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); j0 = Math.min(j0, c.j); j1 = Math.max(j1, c.j); cx += x; cz += z; }
  cx /= loose.length; cz /= loose.length; const H = (j1 - j0 + 1) * CELL; if (LG.length < 40) LG.push('H' + H.toFixed(1)); if (H < 2.5) return false;   /* a low slab: the old rain */
  const d = _mtA.set(MGC.dir.x, 0, MGC.dir.z); if (d.lengthSq() < 1e-4) d.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)); d.normalize();
  const half = Math.abs(d.x) * (x1 - x0) / 2 + Math.abs(d.z) * (z1 - z0) / 2 + CELL * .5, by = j0 * CELL;
  const piv = new THREE.Vector3(cx + d.x * half, by, cz + d.z * half), axis = new THREE.Vector3(0, 1, 0).cross(d).normalize();   /* it tips AWAY from her: about the far bottom edge */
  const g = new THREE.Group(); g.position.copy(piv); scene.add(g);
  const m = new THREE.InstancedMesh(cellGeo, cellMat, loose.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(loose.length * 3), 3); m.castShadow = true; m.frustumCulled = false;
  const L = []; loose.forEach((c, i) => { const p = new THREE.Vector3((c.i + .5) * CELL - piv.x, (c.j + .5) * CELL - piv.y, (c.k + .5) * CELL - piv.z); _mtM.makeTranslation(p.x, p.y, p.z); m.setMatrixAt(i, _mtM); _mtC.setHex(c.color); m.setColorAt(i, _mtC); L.push({ p, color: c.color, fam: c.fam }); });
  g.add(m); const ground = groundUnder(piv.x, piv.z, by + .5);
  MTOP.list.push({ g, m, L, piv, axis, d: d.clone(), H, th: .05, w: .25, vy: 0, ground, t: 0, by }); MTOP.n.topples++; MTOP.n.blocks += loose.length;
  try { sfxSet('crash', .8, .55, .65); sfxSet('imp_rock', .6, .5, .6); shk('misc', .06, .3); } catch (e) {} return true; }
function mtopTick(dt) { for (let i = MTOP.list.length - 1; i >= 0; i--) { const T = MTOP.list[i]; T.t += dt;
    T.w += 1.5 * 24 / Math.max(2, T.H) * Math.sin(T.th) * dt * .55; T.th += T.w * dt;   /* the rod: tips faster as it goes (game gravity, eased a touch so it reads) */
    if (T.g.position.y > T.ground) { T.vy -= 24 * dt; T.g.position.y = Math.max(T.ground, T.g.position.y + T.vy * dt); }   /* the cut base: the pivot drops to the street */
    T.g.quaternion.setFromAxisAngle(T.axis, T.th);
    let low = 1e9; if ((T.t * 30 | 0) % 2 === 0 || T.th > .8) { T.g.updateMatrixWorld(true); for (let k = 0; k < T.L.length; k += 7) { _mtB.copy(T.L[k].p).applyQuaternion(T.g.quaternion).add(T.g.position); low = Math.min(low, _mtB.y - groundUnder(_mtB.x, _mtB.z, _mtB.y + 1)); } }
    if (T.th >= MTOP.crashA || (T.th > .45 && low < -.2) || T.t > 6) mtopCrash(T, i); } }
function mtopCrash(T, i) { MTOP.list.splice(i, 1); MTOP.n.crash++; T.g.updateMatrixWorld(true);
  const n = T.L.length, cap = COLL.cap || 260; let bs = 1; while (bs < 5 && Math.ceil(n / (bs * bs * bs)) > cap) bs++;
  const step = bs * bs * bs, tw = T.w, R = new THREE.Vector3(); let hit = null;
  for (let k = 0; k < n; k += step) { const B = T.L[k]; R.copy(B.p).applyQuaternion(T.g.quaternion); const w = _mtB.copy(R).add(T.g.position);
    const v = new THREE.Vector3().crossVectors(T.axis.clone().multiplyScalar(tw), R); v.y = Math.min(v.y, 0) + T.vy * .3 + rand(.5, 3); v.x += rand(-1.2, 1.2); v.z += rand(-1.2, 1.2);   /* each piece leaves with the chunk's own swing */
    spawnDebris(w.x, w.y, w.z, v.x, v.y, v.z, B.color, CELL * .98 * Math.max(1, Math.cbrt(step) * .9), rand(4, 7), .6, B.fam); if (!hit || w.y < hit.y) hit = w.clone(); }
  scene.remove(T.g); T.m.dispose();
  try { const at = T.piv.clone().addScaledVector(T.d, T.H * .6); at.y = T.ground + .3; explode(at, 3.2, 1.2, .6, false, 'xboom'); sfxSet('crash', 1, .45, .55); sfxSet('rumble', .7, .45, .5); shk('misc', .12, .45); haptic(60); } catch (e) {} }
setTimeout(() => { try { COLL.topple = mcnTopple; } catch (e) {} }, 0);
(function mcnLoop() { requestAnimationFrame(mcnLoop); const now = performance.now(), dt = DBG && DBG.dt ? DBG.dt : Math.min(.05, (now - (MGC.lt || now)) / 1000); MGC.lt = now; if (typeof PAUSE !== 'undefined' && PAUSE.on) return; try { mcnTick(dt); } catch (e) { if (!MGC.err) { MGC.err = String(e && e.message); console.warn('[mega]', e); } } })();
setTimeout(() => { if (window.JAX) window.JAX.mega = { M: MGC, MTOP, give: mcnGive, fire: (s = 6) => { if (MGC.ammo <= 0) mcnGive(); MGC.forceT = s; return true; }, stop: () => { MGC.forceT = 0; }, drop: (x, z) => mcnDrop(new THREE.Vector3(x != null ? x : player.pos.x + Math.sin(player.yaw) * 4, player.pos.y, z != null ? z : player.pos.z + Math.cos(player.yaw) * 4)),
  /* (debug) the nearest block building at least h m tall within R m of (x, z): its column + the block count of its structure */
  tall: (x, z, R = 30, h = 8) => { let best = null; for (const c of cells.values()) { const cx = (c.i + .5) * CELL, cz = (c.k + .5) * CELL, d = Math.hypot(cx - x, cz - z); if (d > R || d < 6) continue; const top = (c.j + 1) * CELL; if (top >= h && (!best || d < best.d)) best = { x: cx, z: cz, d, sid: c.sid, top }; }
    if (best) best.n = (structs.get(best.sid) || { size: 0 }).size; return best; } };
  if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('MEGA CANNON', () => MGC.on ? 'ON (the rare pickup: hold fire to charge, then the beam)' : 'OFF', () => { MGC.on = !MGC.on; if (!MGC.on) { mcnStop(); mcnDropGone(); } try { localStorage.setItem('jax.mega', MGC.on ? 'ON' : 'OFF'); } catch (e) {} });
  row('MEGA BEAM TIME', () => MGC.cap + ' s a pickup', () => { MGC.cap = MGC.cap >= 30 ? 6 : MGC.cap + 6; try { localStorage.setItem('jax.mcnCap', MGC.cap); } catch (e) {} });
  row('MEGA: DROP ONE HERE', () => (MGC.drop ? 'on the street' : 'none'), () => { MGC.on = true; window.JAX.mega.drop(); });
  row('MEGA: FILL (debug)', () => MGC.ammo.toFixed(1) + ' s', () => { MGC.on = true; mcnGive(); }); }, 0);
