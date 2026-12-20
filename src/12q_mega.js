// ================================================================ THE MEGA CANNON (Colin, Dec 15 / 18: "a SUPER WEAPON ... a GIANT BLASTER: it CHARGES UP ... then FIRES CONTINUOUSLY:
// a giant pulsing, swirling, massive stream that wipes out building bases ... rare and dominant"; on 2218: "a GIANT HELD GUN, not a backpack ... a normal weapon in the
// slot ... fire like any other gun: hold, it spins up with a charging whine, then it blasts as long as you hold ... the beam looks cheesy: a swirling, pulsing torrent").
// WEAPON 'mega' (06 WEAPONS, isTube: the RPG's two-hand shoulder pose + the launcher's bone): the cannon model rides the LAUNCHER frame in her hands (the RPG's own
// meshes hidden while it is out). It comes from its RARE PICKUP (a pod on the street, MGC.every s of play, one at a time; MEGA: DROP ONE HERE) -- the pod equips it
// into her slots (05g loadEquip, as any world gun) with MGC.cap s of BEAM TIME. Swapped out for another gun it drops back as a pod (its beam time kept).
// FIRE = the same input as every gun (touch: the right stick up / the fire button; pad: RT; mouse): HOLD -> CHARGE (MGC.chT s: the coils spin up + glow, the gun
// SHAKES harder, a rising whine, haptic ticks, a subtle camera shake; let go early = cancelled, nothing spent) -> the BEAM, continuous while held, until the beam
// time runs out (then the slot empties and she goes back to her other gun). The aim is the RPG's (the pad crosshair, else her facing + the touch assist's pitch).
// THE BEAM -- a torrent, all on ONE vertex+fragment shader over 6 open tubes (no light, no disc, no ball, colours under ~3 HDR): a hot CORE, a churning SHEATH
// (its radius + travelling turbulent blobs from a sum of drifting waves -- the fake curl flow), THREE HELIX STRANDS wound round it at their own speeds + radii, a
// shimmering HEAT-HAZE cone out of the muzzle; the whole beam snakes a little. Where it ends: a churning SPLASH (pooled hot puffs + smoke, sparks, debris, scorch).
//   CARVE   every block cell in its tube (lootCell + removeCell, debris capped), MGC.capCells a frame; what loses support FALLS (02 collapse) -- a big mass TOPPLES
//           as one rigid chunk (MTOP, below); net-synced (netTunnel)
//   HOUSES  fractured houses along it (12n frxImpact);  KILL  enemies in the tube (04 hurtGolem 999);  BLAST  a real blast where it ends every MGC.boomT s
//   REACH   bots, drones, hives, cube-paint bots, hub NPCs, the arena ball, props, towers, PAINT along the ground track
// Perf PLAYER & MOVES: MEGA CANNON ON / OFF, MEGA BEAM TIME, MEGA: DROP ONE HERE, MEGA: FILL (debug). Debug: JAX.mega.give() / .fire(s) / .drop(). Cost: MGC.ms / msMax.
const MGC = { on: (() => { try { return localStorage.getItem('jax.mega') !== 'OFF'; } catch (e) { return true; } })(),
  cap: (() => { try { const v = +localStorage.getItem('jax.mcnCap'); return v >= 5 && v <= 30 ? v : 12; } catch (e) { return 12; } })(),
  every: 240, R: 1.5 /* (Colin: a ~5 ft radius death beam) */, range: 46, chT: 1.6, capCells: 60, colT: .25, tick: .2, boomT: .3, pitchUp: 30, pitchDn: 45,
  ammo: 0, st: 'idle', t: 0, held: null, meshes: [], btn: null, sids: new Set(), colAt: 0, tickAt: 0, boomAt: 0, splAt: 0, scorchAt: 0, len: 0, forceT: 0, whineT: 0, hapT: 0, playT: 0, drop: null, hid: new Set(),
  n: { cells: 0, kills: 0, deb: 0, fires: 0, picks: 0, drops: 0, booms: 0, frx: 0 },
  dir: new THREE.Vector3(0, 0, 1), mz: new THREE.Vector3(), U: { uT: { value: 0 }, uA: { value: 0 }, uP: { value: 0 }, uLen: { value: 46 } } };
const _mcnQ = new THREE.Quaternion(), _mcnV = new THREE.Vector3(), _mcnW = new THREE.Vector3(), _mcnUp = new THREE.Vector3(0, 1, 0), _mcnS = new THREE.Vector3();
const mcnOut = () => MGC.on && weapon() === 'mega' && !selecting && !!model;
const mcnFiring = () => MGC.forceT > 0 || (typeof input !== 'undefined' && !!input.firing);
// ---- the HELD cannon: in the launcher's frame (tube +Z, the grip at the origin): a long fat barrel, a rear drum, three coils, side rails -- ~1.6 m, gunmetal + glow
function mcnBuild() { if (MGC.held) return; const g = new THREE.Group(); g.name = 'mcnHeld'; g.visible = false;
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3546, roughness: .36, metalness: .8 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c1926, roughness: .5, metalness: .6 });
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.4, 2.8), toneMapped: false }), pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .35, 1.9), toneMapped: false });
  const cyl = (r0, r1, len, z, m, seg = 16) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg).rotateX(Math.PI / 2).translate(0, 0, z + len / 2), m); g.add(o); return o; };
  cyl(.19, .19, .5, -.42, dark); cyl(.21, .21, .08, -.44, metal); cyl(.15, .17, .3, .06, metal); cyl(.12, .13, 1.05, .34, metal); cyl(.16, .14, .14, 1.32, dark);   /* drum, ring, neck, barrel, muzzle */
  const coils = []; for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 6, 22), i === 1 ? pink : cyan); c.position.z = .55 + i * .28; g.add(c); coils.push(c); }
  for (const sx of [-.17, .17]) { const r = new THREE.Mesh(new THREE.BoxGeometry(.035, .05, 1.1), cyan); r.position.set(sx, .06, .55); g.add(r); }
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 6, 22), cyan); lip.position.z = 1.46; g.add(lip);
  g.position.set(0, .06, -.05); launcher.add(g); MGC.held = g; MGC.coils = coils; MGC.coilM = [cyan, pink]; MGC.muzL = new THREE.Vector3(0, .06, 1.5);
  mcnBeamBuild(); }
// ---- THE BEAM: one shader, 6 tubes (0 sheath, 1 core, 2 strands x3, 3 haze); geometry = a unit open tube y 0..1, scaled (1, len, 1): the radius is a uniform
function mcnBeamBuild() { const geo = new THREE.CylinderGeometry(1, 1, 1, 30, 56, true).translate(0, .5, 0), haze = new THREE.CylinderGeometry(1, 1, 1, 30, 8, true).translate(0, .5, 0);
  const mk = (K, R, S, H = 0) => new THREE.ShaderMaterial({ uniforms: { uT: MGC.U.uT, uA: MGC.U.uA, uP: MGC.U.uP, uLen: MGC.U.uLen, uK: { value: K }, uR: { value: R }, uS: { value: S }, uH: { value: H } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `uniform float uT, uLen, uK, uR, uS, uH; varying vec2 vU; varying float vF, vN;
      float n3(float L, float a, float t) { return sin(L * .62 - t * 7. + a * 2. + uS) * .5 + sin(L * 1.7 - t * 13. + a * 3. + uS * 2.) * .3 + sin(L * 3.9 + t * 5. + a * 5.) * .2; }
      void main() { vU = uv; vec3 p = position; float y = p.y, L = y * uLen, a = atan(p.z, p.x), n = n3(L, a, uT); vN = n; float r = uR;
        if (uK == 0.) r *= 1. + .24 * n; else if (uK == 1.) r *= 1. + .12 * n; else if (uK == 3.) r = mix(uR * .22, uR * 1.15, smoothstep(0., 1., y)) * (1. + .18 * n);
        vec2 off = vec2(0.); if (uK == 2.) { float ph = L * (.75 + .22 * uS) - uT * (9. + 3.5 * uS) + uS * 2.1; off = vec2(cos(ph), sin(ph)) * uH * (1. + .25 * sin(L * .3 + uT * 2. + uS)); }
        float tw = smoothstep(0., .1, y); off += vec2(sin(L * .21 - uT * 3.1 + uS), cos(L * .17 - uT * 2.7 + uS * 1.3)) * .16 * tw;   /* the whole torrent snakes */
        p.x = p.x * r + off.x; p.z = p.z * r + off.y; vec4 w = modelMatrix * vec4(p, 1.); vec3 nn = normalize(mat3(modelMatrix) * vec3(normal.x, 0., normal.z));
        vF = abs(dot(nn, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uLen, uK, uA, uS, uP; varying vec2 vU; varying float vF, vN;
      void main() { float y = vU.y, L = y * uLen, a = vU.x * 6.2832; float tip = (1. - smoothstep(.95, 1., y)) * (uK == 3. ? smoothstep(0., .25, y) : smoothstep(0., 1.5 / max(uLen, 1.5), y)), e = pow(clamp(vF, 0., 1.), 1.5);   /* fades in over its first 1.5 m: no hard tube rim at the muzzle */
        vec3 c; float al;
        if (uK == 1.) { float fl = .8 + .2 * sin(L * 2.3 - uT * 40.); c = vec3(2.2, 2.8, 3.) * fl; al = mix(.75, 1., e); }
        else if (uK == 0.) { float b = sin(L * .5 - uT * 16. + sin(a * 2. + L * .3) * 1.5) * .5 + .5, b2 = sin(L * 1.3 - uT * 24. + a * 3. + uS) * .5 + .5, blob = smoothstep(.5, 1., b * b2 * 1.7 + vN * .3);
          c = mix(vec3(1.6, .35, 1.9), vec3(.35, 2., 2.6), .5 + .5 * sin(L * .15 - uT * 4. + a)) + vec3(1.1, 1.3, 1.4) * blob; al = (.16 + .62 * blob) * mix(.3, 1., e); }   /* turbulent blobs riding down it */
        else if (uK == 2.) { float s = sin(a + L * .9 - uT * 18.) * .5 + .5; c = mix(vec3(2.6, .6, 2.2), vec3(.7, 2.6, 3.), fract(uS * .37)); al = (.35 + .45 * s) * mix(.45, 1., e); }
        else { float sh = sin(L * 9. - uT * 30. + a * 7.) * sin(a * 13. + uT * 11.); c = vec3(1.4, 1.7, 2.) * .6; al = (.03 + .07 * sh * sh) * (1. - y) * e * e; }   /* the heat haze */
        al *= tip * uA * (1. + .25 * uP); gl_FragColor = vec4(c * al, al); }` });
  const add = (g, M) => { const m = new THREE.Mesh(g, M); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); MGC.meshes.push(m); return m; };
  MGC.sheath = add(geo, mk(0, 1, .3)); MGC.core = add(geo, mk(1, .4, 1.7)); MGC.strands = [add(geo, mk(2, .11, 0, 1.15)), add(geo, mk(2, .08, 1.9, .8)), add(geo, mk(2, .09, 3.7, 1.45))]; MGC.haze = add(haze, mk(3, 1, .9)); }
function mcnMuzzle(out) { MGC.held.updateWorldMatrix(true, false); return out.copy(MGC.muzL).applyMatrix4(launcher.matrixWorld); }
// the aim: the RPG's -- the pad / mouse crosshair, else her facing + the touch assist's pitch (10 aimY); pitch clamped; her body bends onto it (09 tpsPitch)
function mcnAim() { const P = player; if (MGC.aimFix) { MGC.dir.fromArray(MGC.aimFix).normalize(); return; } const a = MGC.mz;
  const d = MGC.dir.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); if (TPS.on && TPS.tgt) d.subVectors(TPS.tgt, a); else { try { aimY(a, d); } catch (e) {} } d.normalize();
  let p = Math.asin(clamp(d.y, -1, 1)); p = clamp(p, -MGC.pitchDn * Math.PI / 180, MGC.pitchUp * Math.PI / 180); const h = Math.hypot(d.x, d.z) || 1; d.set(d.x / h * Math.cos(p), Math.sin(p), d.z / h * Math.cos(p));
  if (!TPS.on) { P.shotPitch = p; P.shotT = clock; } }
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
function mcnShowHeld(on) { if (!MGC.held && on) mcnBuild(); if (!MGC.held) return; MGC.held.visible = on;
  for (const c of launcher.children) { if (c === MGC.held || c.isLight) continue; if (on) { if (c.visible) { MGC.hid.add(c); c.visible = false; } } else if (MGC.hid.has(c)) { c.visible = true; MGC.hid.delete(c); } } }
function mcnTick0(dt) { const P = player; if (MGC.forceT > 0) MGC.forceT -= dt; mcnUI(); if (MTOP.list.length) mtopTick(dt); if (!MGC.on) { mcnShowHeld(false); mcnBeamOff(); return; } mcnDropTick(dt);
  const out = mcnOut(); mcnShowHeld(out && launcher.visible); if (!out) { if (MGC.st !== 'idle') { MGC.st = 'idle'; mcnBeamOff(); } return; }
  P.fireCd = Math.max(P.fireCd || 0, .12);   /* the cannon owns the fire input */
  if (MGC.ammo <= 0 && MGC.st === 'idle') { mcnSpent(); return; }
  const fire = mcnFiring() && P.swapT >= SWAP.half * 2 && P.rollT <= 0 && !P.kd; mcnMuzzle(MGC.mz); MGC.held.position.set(0, .06, -.05);
  if (MGC.st === 'idle') { MGC.coilM[0].color.setRGB(.5, 2.4, 2.8); MGC.coilM[1].color.setRGB(2.6, .35, 1.9);
    if (fire) { MGC.st = 'charge'; MGC.t = 0; MGC.whineT = 0; MGC.hapT = 0; MGC.n.fires++; MGC.kill = new Set(); try { sfxSet('imp_metal', .45, .55, .65); if (typeof sfxGun === 'function') sfxGun('rail', 'charge', { dur: MGC.chT }); } catch (e) {} }
    return; }
  MGC.t += dt;
  if (MGC.st === 'charge') { mcnAim(); const u = Math.min(1, MGC.t / MGC.chT);
    for (let i = 0; i < 3; i++) MGC.coils[i].rotation.z += dt * (4 + 40 * u * u) * (i % 2 ? -1 : 1);   /* the coils spin up */
    const fl = .55 + .45 * Math.sin(MGC.t * (10 + 50 * u * u)); MGC.coilM[0].color.setRGB(.5 + 1.4 * u * fl, 2.4 + .5 * u * fl, 2.8 + .2 * u); MGC.coilM[1].color.setRGB(2.6 + .4 * u * fl, .35 + .7 * u, 1.9 + .7 * u * fl);
    const sh = .004 + .018 * u * u; MGC.held.position.set((Math.random() - .5) * sh, .06 + (Math.random() - .5) * sh, -.05 + (Math.random() - .5) * sh);   /* the gun VIBRATES harder as it charges */
    if ((MGC.whineT -= dt) <= 0) { MGC.whineT = .15 - .1 * u; try { sfxSet('ui', .1 + .18 * u, .55 + 1.4 * u, .6 + 1.45 * u); } catch (e) {} }   /* the rising whine (over the rail charge) */
    if ((MGC.hapT -= dt) <= 0) { MGC.hapT = .2 - .14 * u; try { haptic(6 + 14 * u); } catch (e) {} }
    try { shk('misc', .01 + .025 * u * u, .1); } catch (e) {}
    if (u > .85) { const k = (u - .85) / .15; mcnBeamSet(MGC.mz, MGC.dir, 1 + 3 * k, .25 + .2 * Math.random(), .12); }   /* the sputter out of the muzzle */
    if (!fire) { MGC.st = 'idle'; MGC.t = 0; mcnBeamOff(); try { sfxSet('imp_metal', .3, .8, .9); } catch (e) {} return; }   /* let go early: cancelled, nothing spent */
    if (u >= 1) { MGC.st = 'fire'; MGC.t = 0; MGC.colAt = MGC.tickAt = MGC.boomAt = 0; try { sfxSet('boom', 1, .4, .5); sfxSet('xboom', .7, .5, .6); haptic(70); shk('misc', .08, .25); } catch (e) {} }
    return; }
  if (MGC.st === 'fire') { MGC.lastFireAt = performance.now(); mcnAim(); MGC.ammo = Math.max(0, MGC.ammo - dt);
    const a = MGC.mz, d = MGC.dir, len = mcnLen(a, d); MGC.len = len; const rr = MGC.R * (.9 + .12 * Math.sin(MGC.t * 9) + .05 * Math.sin(MGC.t * 37)) * (.6 + .4 * Math.min(1, MGC.t / .2));
    MGC.U.uP.value = .5 + .5 * Math.sin(MGC.t * 9); mcnBeamSet(a, d, len, Math.min(1, MGC.t / .12), rr);
    for (let i = 0; i < 3; i++) MGC.coils[i].rotation.z += dt * 44 * (i % 2 ? -1 : 1); MGC.held.position.set((Math.random() - .5) * .012, .06 + (Math.random() - .5) * .012, -.05 - .02 * Math.random());   /* it bucks while it pours */
    mcnCarve(a, d, len, dt); mcnHurt(a, d, len);
    if ((MGC.tickAt -= dt) <= 0) { MGC.tickAt = MGC.tick; mcnReach(a, d, len); mcnHouses(a, d, len); try { sfxSet('rumble', .45, .5, .6); } catch (e) {} }
    if (len < MGC.range - .5) mcnSplash(a.clone().addScaledVector(d, len - .2), d, dt);
    if ((MGC.boomAt -= dt) <= 0 && len < MGC.range - .5) { MGC.boomAt = MGC.boomT; const e = a.clone().addScaledVector(d, len - .3); try { explode(e, 2.6, 1.4, .8, false, MGC.n.booms % 2 ? 'boom' : 'xboom'); MGC.n.booms++; } catch (er) {} }
    if ((MGC.colAt -= dt) <= 0 && MGC.sids.size) { MGC.colAt = MGC.colT; const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) { console.warn('[mega] collapse', e); } }
    try { shk('misc', .035 + .015 * Math.sin(MGC.t * 17), .1); } catch (e) {} P.vel.x -= d.x * 2.2 * dt; P.vel.z -= d.z * 2.2 * dt;   /* a steady recoil push */
    if (!fire || MGC.ammo <= 0) { MGC.st = 'idle'; MGC.t = 0; mcnBeamOff(); if (MGC.sids.size) { const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) {} } try { sfxSet('imp_metal', .4, .7, .8); } catch (e) {}
      if (MGC.ammo <= 0) mcnSpent(); } return; } }
// the beam's meshes onto the muzzle -> end line; k = its opacity, r = the sheath's radius
function mcnBeamSet(a, d, len, k, r) { MGC.U.uT.value += 1 / 60; MGC.U.uA.value = k; MGC.U.uLen.value = len; _mcnQ.setFromUnitVectors(_mcnUp, d);
  for (const m of MGC.meshes) { m.visible = true; m.position.copy(a); m.quaternion.copy(_mcnQ); m.scale.set(1, m === MGC.haze ? Math.min(2.6, len) : len, 1); }
  MGC.sheath.material.uniforms.uR.value = r; MGC.core.material.uniforms.uR.value = r * .4; MGC.haze.material.uniforms.uR.value = r * .9;
  MGC.strands.forEach((m, i) => { m.material.uniforms.uH.value = r * (.75 + .25 * i); m.material.uniforms.uR.value = r * (.06 + .015 * i); }); }
// the impact: a churning splash -- hot additive puffs + smoke out of the hit, sparks, scorch (all pooled)
function mcnSplash(p, d, dt) { if ((MGC.splAt -= dt) > 0) return; MGC.splAt = .05; const back = d.clone().negate();
  for (let i = 0; i < 3; i++) { const v = back.clone().multiplyScalar(rand(2, 6)).add(new THREE.Vector3(rand(-4, 4), rand(1, 6), rand(-4, 4)));
    try { puff(p.clone(), v, rand(.25, .45), .5, rand(1.4, 2.4), i % 2 ? 0xff60e0 : 0x7af6ff, 0xffffff, true, .9, 3); } catch (e) {} }
  try { puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(1.5, 3), rand(-1, 1)), rand(.9, 1.4), 1, 3, 0x2a2430, 0x15121a, false, .55, 1.2, 1); } catch (e) {}
  try { for (let i = 0; i < 3; i++) spark(p.clone(), back.clone().multiplyScalar(rand(4, 10)).add(new THREE.Vector3(rand(-5, 5), rand(2, 8), rand(-5, 5))), rand(.3, .6), rand(.12, .22), 0, [2.6, 1.4, 2.4]); } catch (e) {}
  if ((MGC.scorchAt -= .05) <= 0) { MGC.scorchAt = .25; try { if (typeof flmScorchAt === 'function') flmScorchAt(p, 1.4, true); } catch (e) {} } }
// out of beam time: the slot empties, she goes back to her other gun
function mcnSpent() { MGC.ammo = 0; MGC.st = 'idle'; mcnBeamOff(); try { lootToast('MEGA CANNON SPENT', 0xff5fd2); } catch (e) {} try { if (typeof loadDry === 'function') loadDry('mega'); } catch (e) {}
  try { const S = (typeof LOAD !== 'undefined' && LOAD.slots) || []; const g = S.find(w => w && w !== 'mega') || 'pistol'; swapTo(WEAPONS.indexOf(g)); } catch (e) {} }
// the fractured houses along the beam: their pieces break and fly with it
function mcnHouses(a, d, len) { if (typeof frxImpact !== 'function') return; for (let t = 1.5; t <= len; t += 2.5) { try { MGC.n.frx += frxImpact(a.clone().addScaledVector(d, t), MGC.R + .6, 2.2, d) || 0; } catch (e) {} } }
function mcnBeamOff() { for (const m of MGC.meshes) m.visible = false; MGC.U.uA.value = 0; }
function mcnStop() { mcnBeamOff(); MGC.st = 'idle'; }
// ---- THE PICKUP: the folded pod on the street, a slow turn + bob, a ring on the ground; rare
function mcnDrop(at, ammo) { if (MGC.drop) mcnDropGone(); mcnBuild(); const g = new THREE.Group(); const pod = MGC.held.clone(); pod.visible = true; pod.position.set(0, 0, -.5); pod.rotation.set(0, 0, 0); const pw = new THREE.Group(); pw.add(pod); g.add(pw);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .82, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .35, 1.9), toneMapped: false, transparent: true, opacity: .8, depthWrite: false })); ring.position.y = -.85; g.add(ring); if (typeof SHKFX !== 'undefined' && SHKFX.mode === 'NEW') ring.visible = false;   /* (03c: no flat rings) */
  const y = groundUnder(at.x, at.z, at.y + 3); g.position.set(at.x, y + .95, at.z); scene.add(g); MGC.drop = { g, pod: pw, ring, t: 0, y, ammo: ammo > 0 ? ammo : MGC.cap }; MGC.n.drops++; return g; }
function mcnDropGone() { if (!MGC.drop) return; scene.remove(MGC.drop.g); MGC.drop.ring.geometry.dispose(); MGC.drop.ring.material.dispose(); MGC.drop = null; }
function mcnDropTick(dt) { const P = player, D = MGC.drop; if (MGC.on && !selecting && model && GF.kind === 'flat' && MGC.ammo <= 0 && !D) { MGC.playT += dt; if (MGC.playT >= MGC.every) { MGC.playT = 0; const a = P.yaw + (Math.random() - .5) * 1.2, r = 10 + Math.random() * 8;
      const at = new THREE.Vector3(P.pos.x + Math.sin(a) * r, P.pos.y, P.pos.z + Math.cos(a) * r); if (!solidAt(at.clone().setY(at.y + 1))) { mcnDrop(at); try { lootToast('A MEGA CANNON DROPPED NEARBY', 0xff5fd2); } catch (e) {} } } }
  if (!D) return; D.t += dt; D.pod.rotation.y += dt * 1.4; D.g.position.y = D.y + .95 + Math.sin(D.t * 2.2) * .12; D.ring.material.opacity = .5 + .3 * Math.sin(D.t * 4);
  if (GF.kind === 'flat' && model && !selecting && Math.hypot(P.pos.x - D.g.position.x, P.pos.z - D.g.position.z) < 1.7 && Math.abs(P.pos.y - D.y) < 2.5) { const am = D.ammo; mcnDropGone(); mcnGive(am); } }
function mcnGive(am) { MGC.ammo = am > 0 ? am : MGC.cap; MGC.n.picks++; try { sfxSet('powerup', .6, .7, .8); sfxSet('clang', .5, .5, .6); haptic(40); lootToast('MEGA CANNON: HOLD FIRE TO CHARGE', 0xff5fd2); } catch (e) {}
  try { if (typeof LOAD !== 'undefined' && LOAD.mode === 'two' && typeof loadEquip === 'function') loadEquip('mega', null, true); else { HOL.on = false; setWeapon(WEAPONS.indexOf('mega')); } } catch (e) { try { setWeapon(WEAPONS.indexOf('mega')); } catch (e2) {} } }
/* swapped out for a world gun (05g loadDrop): the cannon drops back as its POD, the beam time it had kept (a world-gun copy of it does not exist) */
setTimeout(() => { try { if (typeof loadDrop === 'function') loadDrop = (ld => function (g) { if (g === 'mega') { const P = player; mcnDrop(new THREE.Vector3(P.pos.x - Math.sin(P.yaw) * 1.4, P.pos.y, P.pos.z - Math.cos(P.yaw) * 1.4), MGC.ammo); MGC.ammo = 0; return; } return ld.apply(this, arguments); })(loadDrop); } catch (e) {} }, 0);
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
setTimeout(() => { if (window.JAX) window.JAX.mega = { M: MGC, MTOP, give: mcnGive, fire: (s = 6) => { if (MGC.ammo <= 0) mcnGive(); else if (weapon() !== 'mega') setWeapon(WEAPONS.indexOf('mega')); MGC.forceT = s; return true; }, stop: () => { MGC.forceT = 0; }, drop: (x, z) => mcnDrop(new THREE.Vector3(x != null ? x : player.pos.x + Math.sin(player.yaw) * 4, player.pos.y, z != null ? z : player.pos.z + Math.cos(player.yaw) * 4)),
  /* (debug) the nearest block building at least h m tall within R m of (x, z): its column + the block count of its structure */
  tall: (x, z, R = 30, h = 8) => { let best = null; for (const c of cells.values()) { const cx = (c.i + .5) * CELL, cz = (c.k + .5) * CELL, d = Math.hypot(cx - x, cz - z); if (d > R || d < 6) continue; const top = (c.j + 1) * CELL; if (top >= h && (!best || d < best.d)) best = { x: cx, z: cz, d, sid: c.sid, top }; }
    if (best) best.n = (structs.get(best.sid) || { size: 0 }).size; return best; } };
  if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('MEGA CANNON', () => MGC.on ? 'ON (the rare pickup: hold fire to charge, then the beam)' : 'OFF', () => { MGC.on = !MGC.on; if (!MGC.on) { mcnStop(); mcnDropGone(); } try { localStorage.setItem('jax.mega', MGC.on ? 'ON' : 'OFF'); } catch (e) {} });
  row('MEGA BEAM TIME', () => MGC.cap + ' s a pickup', () => { MGC.cap = MGC.cap >= 30 ? 6 : MGC.cap + 6; try { localStorage.setItem('jax.mcnCap', MGC.cap); } catch (e) {} });
  row('MEGA: DROP ONE HERE', () => (MGC.drop ? 'on the street' : 'none'), () => { MGC.on = true; window.JAX.mega.drop(); });
  row('MEGA: FILL (debug)', () => MGC.ammo.toFixed(1) + ' s', () => { MGC.on = true; mcnGive(); }); }, 0);
