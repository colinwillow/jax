// ================================================================ THE MGC CANNON (Colin, Dec 15: "a SUPER WEAPON ... it charges up, and when it fires it goes off for
// 5-10 seconds: a massive blast / beam ... that FLATTENS buildings, kills enemies, paints a big swath"; and "every hero gets a MGC WEAPON that UNFOLDS off the back").
// ONE cannon, shared by every hero (per-hero variants later). It CHARGES from the VOLTS she collects (the vehicle cube's fuel, 05s VCB -- its own meter: firing it never
// empties the vehicle cube), MGC.need volts to full. Full: the folded pod shows on her back + the MGC button lights (the left ultimate column, PEZ; key U).
// FIRE: the pod UNFOLDS over her right shoulder (MGC.unT s), then the BEAM runs MGC.dur s along her aim (the camera's centre ray, pitch clamped): radius MGC.R m,
// up to MGC.range m, through everything made of blocks --
//   CARVE   every block cell inside the beam's tube goes (lootCell + removeCell, a few debris), per frame capped (MGC.capCells); what loses its support FALLS: one
//           batched collapse every MGC.colT s (02 collapse: the same crash / fall the slam + explosions use), net-synced (netTunnel)
//   KILL    every enemy the tube touches dies through the normal path (04 hurtGolem 999: shatter / blow-apart / its own death), the hit FX with it
//   REACH   every MGC.tick s at points along it: bots, drones, hives, cube-paint bots, the hub NPCs (a flinch), the arena ball (a shove), props, towers, and PAINT along
//           the ground track (12j paintExplode: WHAT PAINTS respected)
// A wide box (not blocks) stops the beam there. Then the pod folds back. Phone budget: two beam meshes (one additive shader, no light, no disc / ball), the debris pool,
// one collapse per .25 s. Perf PLAYER & MOVES: MGC CANNON ON / OFF, MGC CHARGE (volts), MGC DURATION. Debug: JAX.mega.fill() / .fire().
const MGC = { on: (() => { try { return localStorage.getItem('jax.mega') !== 'OFF'; } catch (e) { return true; } })(),
  need: (() => { try { const v = +localStorage.getItem('jax.mcnNeed'); return [20, 40, 80].includes(v) ? v : 40; } catch (e) { return 40; } })(),
  dur: (() => { try { const v = +localStorage.getItem('jax.mcnDur'); return v >= 5 && v <= 10 ? v : 7; } catch (e) { return 7; } })(),
  R: 1.5 /* (Colin: a ~5 ft radius death beam) */, range: 46, unT: .55, foldT: .5, capCells: 110, colT: .25, tick: .2, pitchUp: 25, pitchDn: 35,
  charge: 0, v0: null, st: 'idle', t: 0, g: null, beam: null, core: null, btn: null, sids: new Set(), colAt: 0, tickAt: 0, len: 0, n: { cells: 0, kills: 0, deb: 0, fires: 0 },
  dir: new THREE.Vector3(0, 0, 1), mz: new THREE.Vector3(), sh: new THREE.Vector3(), U: { uT: { value: 0 }, uA: { value: 0 } } };
const _mcnQ = new THREE.Quaternion(), _mcnQ2 = new THREE.Quaternion(), _mcnV = new THREE.Vector3(), _mcnW = new THREE.Vector3(), _mcnUp = new THREE.Vector3(0, 1, 0), _mcnS = new THREE.Vector3();
const mcnReady = () => MGC.on && MGC.charge >= 1 && MGC.st === 'idle' && !selecting && GF.kind === 'flat' && !!model && !player.down;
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
  const mk = (core) => new THREE.ShaderMaterial({ uniforms: { uT: MGC.U.uT, uA: MGC.U.uA }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vU; varying float vF; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uA; varying vec2 vU; varying float vF; void main() { float e = mix(${core ? '.75' : '.32'}, 1., pow(clamp(vF, 0., 1.), ${core ? '1.2' : '2.2'}));   /* a body glow at any angle (seen down its own line from behind her, a pure fresnel faded to nothing) */ float band = .75 + .25 * sin(vU.y * 60. - uT * 40.); float tip = (1. - smoothstep(.9, 1., vU.y)) * smoothstep(0., .03, vU.y);
      vec3 c = ${core ? 'vec3(1.6, 2.6, 2.9) * (.7 + .3 * band)' : 'mix(vec3(1.4, .3, 1.6), vec3(.3, 1.9, 2.4), e) * band'}; float a = e * tip * uA * ${core ? '1.' : '.55'}; gl_FragColor = vec4(c * a, a); }` });
  const beam = new THREE.Mesh(tube, mk(false)), core = new THREE.Mesh(tube, mk(true)); for (const m of [beam, core]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); }
  MGC.beam = beam; MGC.core = core; }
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
function mcnPress() { if (!mcnReady() && !(MGC.on && MGC.st === 'idle' && typeof vcbGod === 'function' && vcbGod() && !selecting && GF.kind === 'flat')) return false;
  if (!MGC.g) mcnBuild(); mcnAim(); MGC.st = 'unfold'; MGC.t = 0; MGC.charge = 0; MGC.n.fires++; MGC.kill = new Set();
  try { sfxSet('imp_metal', .55, .55, .65); sfxSet('clang', .35, .45, .5); haptic(30); } catch (e) {} mcnUI(); return true; }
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
function mcnTick0(dt) { if (!MGC.on) { if (MGC.g) MGC.g.visible = false; return; }
  if (MGC.v0 == null && typeof LOOT !== 'undefined') MGC.v0 = LOOT.volts; if (typeof LOOT !== 'undefined' && LOOT.volts > MGC.v0) { if (MGC.st === 'idle') MGC.charge = Math.min(1, MGC.charge + (LOOT.volts - MGC.v0) / MGC.need); MGC.v0 = LOOT.volts; }
  if (typeof LOOT !== 'undefined' && LOOT.volts < MGC.v0) MGC.v0 = LOOT.volts;   /* spent elsewhere (the vehicle cube): no negative charge */
  mcnUI(); const P = player; if (!model || selecting) { if (MGC.g) MGC.g.visible = false; if (MGC.st !== 'idle') mcnStop(); return; }
  if (MGC.st === 'idle') { const show = MGC.charge >= 1 && GF.kind === 'flat'; if (show && !MGC.g) mcnBuild(); if (MGC.g) { MGC.g.visible = show; if (show) mcnPlace(0); } return; }
  MGC.t += dt; MGC.g.visible = true;
  if (MGC.st === 'unfold') { mcnAim(); mcnPlace(Math.min(1, MGC.t / MGC.unT)); if (MGC.t >= MGC.unT) { MGC.st = 'fire'; MGC.t = 0; MGC.colAt = 0; MGC.tickAt = 0; try { sfxSet('boom', .9, .45, .55); haptic(60); } catch (e) {} } return; }
  if (MGC.st === 'fire') { mcnAim(); P.yaw = Math.atan2(MGC.dir.x, MGC.dir.z); mcnPlace(1);   /* she braces + turns onto the aim */
    const a = MGC.mz, d = MGC.dir, len = mcnLen(a, d); MGC.len = len; const u = MGC.t / MGC.dur, fade = Math.min(1, MGC.t / .15) * Math.min(1, (MGC.dur - MGC.t) / .35);
    MGC.U.uT.value += dt; MGC.U.uA.value = fade; const r = MGC.R * (.85 + .15 * Math.sin(MGC.t * 31)) * (.6 + .4 * Math.min(1, MGC.t / .25));
    _mcnQ.setFromUnitVectors(_mcnUp, d); for (const [m, w] of [[MGC.beam, r], [MGC.core, r * .38]]) { m.visible = true; m.position.copy(a); m.quaternion.copy(_mcnQ); m.scale.set(w, len, w); }
    mcnCarve(a, d, len, dt); mcnHurt(a, d, len); if ((MGC.tickAt -= dt) <= 0) { MGC.tickAt = MGC.tick; mcnReach(a, d, len); try { sfxSet('rumble', .35, .55, .65); } catch (e) {} }
    if ((MGC.colAt -= dt) <= 0 && MGC.sids.size) { MGC.colAt = MGC.colT; const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) { console.warn('[mega] collapse', e); } }
    shake = Math.max(shake, .05 + .03 * Math.sin(MGC.t * 17)); P.vel.x -= d.x * 2.2 * dt; P.vel.z -= d.z * 2.2 * dt;   /* a steady recoil push */
    if (MGC.t >= MGC.dur) { MGC.st = 'fold'; MGC.t = 0; mcnBeamOff(); if (MGC.sids.size) { const S = new Set(MGC.sids); MGC.sids.clear(); try { collapse(S); markHit(S); cellsDirty(); } catch (e) {} } try { sfxSet('imp_metal', .4, .7, .8); } catch (e) {} } return; }
  if (MGC.st === 'fold') { mcnPlace(Math.max(0, 1 - MGC.t / MGC.foldT)); if (MGC.t >= MGC.foldT) { MGC.st = 'idle'; MGC.g.visible = false; } } }
function mcnBeamOff() { if (MGC.beam) MGC.beam.visible = MGC.core.visible = false; MGC.U.uA.value = 0; }
function mcnStop() { mcnBeamOff(); MGC.st = 'idle'; if (MGC.g) MGC.g.visible = false; }
// ---- the button (the left ultimate column) + key U
function mcnUI() { if (!MGC.btn) { const b = document.createElement('button'); b.id = 'megabtn'; b.innerHTML = '<span>✸</span><small>MGC</small>';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mcnPress(); }); document.body.appendChild(b); MGC.btn = b;
    const st = document.createElement('style'); st.textContent = '#megabtn { position: fixed; left: calc(env(safe-area-inset-left) + 14px); bottom: calc(env(safe-area-inset-bottom) + 34% + 152px); z-index: 6; width: 48px; height: 40px; border-radius: 20px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;'
      + ' color: rgba(255,255,255,.55); border: 1px solid rgba(255,255,255,.22); touch-action: none; opacity: var(--hudop, .85); --c: 0%; background: linear-gradient(0deg, rgba(255,58,210,.34) var(--c), rgba(10,14,10,.22) var(--c)); font: 700 9px system-ui; }'
      + ' #megabtn span { font-size: 15px; line-height: 15px; } #megabtn.ready { color: #fff; border-color: rgba(255,90,220,.9); box-shadow: 0 0 0 1px rgba(0,0,0,.4); } #megabtn.busy { color: #fff; border-color: rgba(120,240,255,.9); }';
    document.head.appendChild(st); addEventListener('keydown', e => { if (e.code === 'KeyU' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) mcnPress(); });
    try { if (typeof PEZ !== 'undefined' && PEZ.add) PEZ.add('megabtn', () => MGC.on && (typeof selecting === 'undefined' || !selecting)); } catch (e) {} }
  const b = MGC.btn, show = MGC.on && !selecting; if (!PEZ || !PEZ.on) b.style.display = show ? 'flex' : 'none'; b.style.setProperty('--c', Math.round(MGC.charge * 100) + '%'); b.classList.toggle('ready', MGC.charge >= 1 && MGC.st === 'idle'); b.classList.toggle('busy', MGC.st !== 'idle'); }
(function mcnLoop() { requestAnimationFrame(mcnLoop); const now = performance.now(), dt = DBG && DBG.dt ? DBG.dt : Math.min(.05, (now - (MGC.lt || now)) / 1000); MGC.lt = now; if (typeof PAUSE !== 'undefined' && PAUSE.on) return; try { mcnTick(dt); } catch (e) { if (!MGC.err) { MGC.err = String(e && e.message); console.warn('[mega]', e); } mcnStop(); } })();
setTimeout(() => { if (window.JAX) window.JAX.mega = { M: MGC, fill: () => { MGC.charge = 1; }, fire: () => { MGC.charge = 1; return mcnPress(); }, stop: mcnStop,
  /* (debug) the nearest block building at least h m tall within R m of (x, z): its column + the block count of its structure */
  tall: (x, z, R = 30, h = 8) => { let best = null; const col = new Map(); for (const c of cells.values()) { const cx = (c.i + .5) * CELL, cz = (c.k + .5) * CELL, d = Math.hypot(cx - x, cz - z); if (d > R || d < 6) continue; const k2 = c.i + ',' + c.k, top = (c.j + 1) * CELL; if (top > (col.get(k2) || 0)) col.set(k2, top); if (top >= h && (!best || d < best.d)) best = { x: cx, z: cz, d, sid: c.sid }; }
    if (best) best.n = (structs.get(best.sid) || { size: 0 }).size; return best; } };
  if (typeof perfRow !== 'function') return; const row = (lbl, fn, tap) => { const b = document.createElement('button'), l = () => b.textContent = lbl + ': ' + fn(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tap(); l(); }); perfRow('PLAYER & MOVES', b); };
  row('MGC CANNON', () => MGC.on ? 'ON (the super weapon: charge from volts, U / the MGC button)' : 'OFF', () => { MGC.on = !MGC.on; if (!MGC.on) mcnStop(); try { localStorage.setItem('jax.mega', MGC.on ? 'ON' : 'OFF'); } catch (e) {} });
  row('MGC CHARGE', () => MGC.need + ' volts', () => { MGC.need = MGC.need === 20 ? 40 : MGC.need === 40 ? 80 : 20; try { localStorage.setItem('jax.mcnNeed', MGC.need); } catch (e) {} });
  row('MGC DURATION', () => MGC.dur + ' s', () => { MGC.dur = MGC.dur >= 10 ? 5 : MGC.dur + 1; try { localStorage.setItem('jax.mcnDur', MGC.dur); } catch (e) {} });
  row('MGC: FILL NOW (debug)', () => Math.round(MGC.charge * 100) + '%', () => { MGC.charge = 1; }); }, 0);
