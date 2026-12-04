// ---------------------------------------------------------------- GUN BEACONS (his: "I don't ever really see guns throughout the map ... I pretty much just
// use my pistol ... We need INTENTIONAL drop points: a gun on top of a building, little BEACONS that hold guns, guns in a building ... I want to FIND guns when
// I'm running around destroying the bases ... certain items near the parts of the level they make easier ... put it on a switch").
// A BEACON = a small pedestal (a real collider, so the gun RESTS on it) + a holo cradle ring + a shaped LIGHT COLUMN up into the sky (reads at night), and
// on it a WORLD GUN (05g worldGun: the hold / slide pickup, the gold rim, the floating-gun rules -- all as before). Taken -> it respawns GB.respawn s later,
// re-rolled. Placed per generated chunk (gunBeaconChunk, right after the hive roll, seeded on the chunk): ROOF (the superstructure's top deck: rewards the
// climb), STREET (a corner of a street chunk), INSIDE (the superstructure's ground floor, when its middle is open), HIVE (1-2 in a base's approach, the
// launchers weighted up), + a JETPACK at the foot of a tall superstructure. Weighted gun per beacon (GB.w), deterministic per seed, re-rolled on respawn.
// Enemies that die drop a gun now and then (GUN DROPS). Cheap: the pedestals / cradles / beams are 3 InstancedMeshes; beacons past GB.sleep m don't update.
// Perf: GUN BEACONS ON / OFF, BEACON DENSITY, GUN DROPS, BEACON RESPAWN s. Minimap: a small gold mark per live beacon. Debug: JAX.gb.
const GB = { on: true, density: 1, dropP: .12, respawn: 45, sleep: 60, N: 96, list: [], byChunk: new Map(),
  w: { mg: 3, rifle_auto: 3, rifle: 3, shotgun: 3, uzi: 3, pistol: 2, rpg: 2, homing: 1 }, /* (dual by pickup) no separate 'dual': a pistol, which becomes the second gun */ wHive: { rpg: 4, homing: 3, mg: 2, rifle_auto: 1 }, seen: new WeakSet(), stats: {} };
try { const g = k => localStorage.getItem('jax.gb.' + k); if (g('on') === '0') GB.on = false; for (const k of ['density', 'dropP', 'respawn']) { const v = g(k); if (v !== null && +v >= 0) GB[k] = +v; } } catch (e) {}
{ const ped = new THREE.CylinderGeometry(.5, .56, .05, 16).translate(0, .025, 0) /* (844, his: "guns on little PLINTHS ... hard to walk over and quickly get"): no plinth -- a flat floor disc, walk-through */, cra = new THREE.TorusGeometry(.38, .03, 6, 28).rotateX(Math.PI / 2), beam = new THREE.CylinderGeometry(.16, .26, 16, 12, 1, true).translate(0, 8, 0);
  const pedM = new THREE.MeshStandardMaterial({ color: 0x2c2e3a, roughness: .5, metalness: .55, emissive: 0x1a1020 }), craM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, .45), toneMapped: false });
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying float vY; varying vec3 vN, vV; void main() { vY = position.y / 16.; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT; varying float vY; varying vec3 vN, vV; void main() { float edge = pow(abs(dot(normalize(vN), vV)), 1.5); /* bright in the middle of the column, soft at its sides */
      float fade = pow(1. - vY, 1.6) * smoothstep(0., .04, vY); float band = .75 + .25 * sin(vY * 40. - uT * 4.);
      vec3 c = mix(vec3(1.9, 1.35, .45), vec3(1.2, .5, 1.6), vY); gl_FragColor = vec4(c * edge * fade * band * .55, 1.);
      #include <colorspace_fragment>
    }` });
  GB.mesh = {}; for (const [k, g, m] of [['ped', ped, pedM], ['cra', cra, craM], ['beam', beam, beamM]]) { const I = new THREE.InstancedMesh(g, m, GB.N); I.count = 0; I.frustumCulled = false; I.castShadow = k === 'ped'; scene.add(I); GB.mesh[k] = I; }
  GB.beamM = beamM; }
const _gbM = new THREE.Matrix4(), _gbQ = new THREE.Quaternion(), _gbS = new THREE.Vector3(), _gbP = new THREE.Vector3();
function gbPick(R, w) { let s = 0; for (const k in w) s += w[k]; let r = R() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return Object.keys(w)[0]; }
function gbAdd(ch, x, y, z, kind, R, w = GB.w) { if (!GB.on || GB.list.length >= GB.N) return null;
  const B = { ch, kind, p: new THREE.Vector3(x, y, z), gun: gbPick(R, w), D: null, t: 0, spin: R() * 6.28 };
  B.col = null; /* (844) no collider: the gun lies on the floor, run over it to take it */
  GB.list.push(B); (GB.byChunk.get(ch) || GB.byChunk.set(ch, []).get(ch)).push(B); GB.stats[kind] = (GB.stats[kind] || 0) + 1; gbSpawn(B); return B; }
function gbSpawn(B) { try { B.D = worldGun(B.gun, new THREE.Vector3(B.p.x, B.p.y + .45, B.p.z)); B.D.v.set(0, 0, 0); B.D.beacon = B; } catch (e) { console.warn('beacon gun', e); B.D = null; } }
/* the chunk's roll (02 genChunk, after hiveChunk): seeded on the chunk, scaled by BEACON DENSITY */
function gunBeaconChunk(ch) { if (!GB.on || (typeof CZ !== 'undefined' && CZ.on)) return; const R = rng(ch.cx, ch.cz, 911), cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, k = GB.density;
  const clearAt = (x, y, z) => { const i = Math.floor(x / CELL), kk = Math.floor(z / CELL); for (let j = Math.floor((y + .3) / CELL); j <= Math.floor((y + 2.2) / CELL); j++) if (cells.has(key(i, j, kk))) return false;
    for (const b of STATIC) if (x > b.min.x - .5 && x < b.max.x + .5 && z > b.min.z - .5 && z < b.max.z + .5 && y + 1.5 > b.min.y && y < b.max.y) return false; return true; };
  const floorAt = (x, z, from = 80) => lootFloor(x, from, z);
  const M = ch.mega;
  if (M && M.top && R() < .55 * k) { const y = floorAt(M.top.x, M.top.z); if (y > 3 && clearAt(M.top.x, y, M.top.z)) gbAdd(ch, M.top.x + .6, y, M.top.z + .6, 'roof', R);
    if (y > 12 && R() < .5 * k) { const was = CUR; CUR = ch; try { addJetPickup(M.top.x + 4, M.top.z - 4); GB.stats.jet = (GB.stats.jet || 0) + 1; } catch (e) {} CUR = was; } } /* a TALL one: a jetpack at its foot */
  if (M && R() < .35 * k) { const mx = M.x ?? M.top?.x, mz = M.z ?? M.top?.z; if (mx != null) { const y = floorAt(mx, mz, 2.2); if (y < 1.2 && clearAt(mx, y, mz)) gbAdd(ch, mx, y, mz, 'inside', R); } }
  if (ch.streets && R() < .5 * k) { const c = [[x0 + 2.6, z0 + 2.6], [x0 + cs - 2.6, z0 + 2.6], [x0 + 2.6, z0 + cs - 2.6], [x0 + cs - 2.6, z0 + cs - 2.6]][Math.floor(R() * 4)], y = floorAt(c[0], c[1], 3);
    if (clearAt(c[0], y, c[1])) gbAdd(ch, c[0], y, c[1], 'street', R); }
  else if (!ch.streets && R() < .3 * k) { for (let t = 0; t < 6; t++) { const x = x0 + 4 + R() * (cs - 8), z = z0 + 4 + R() * (cs - 8), y = floorAt(x, z, 3); if (y < 1 && clearAt(x, y, z)) { gbAdd(ch, x, y, z, 'plaza', R); break; } } }
  const S = ch.hive; if (S && S.c) { const n = 1 + (R() < .5 * k ? 1 : 0); for (let q = 0; q < n; q++) { /* its approach: toward the chunk's middle */
      const cx = ch.cx * cs, cz = ch.cz * cs, a = Math.atan2(cz - S.c.z, cx - S.c.x) + (q ? .9 : -.5), r = 9 + R() * 4, x = S.c.x + Math.cos(a) * r, z = S.c.z + Math.sin(a) * r, y = floorAt(x, z, 3);
      if (clearAt(x, y, z)) gbAdd(ch, x, y, z, 'hive', R, GB.wHive); } } }
function gbUnload(ch) { const L = GB.byChunk.get(ch); if (!L) return; GB.byChunk.delete(ch);
  for (const B of L) { const i = GB.list.indexOf(B); if (i >= 0) GB.list.splice(i, 1); const j = STATIC.indexOf(B.col); if (j >= 0) STATIC.splice(j, 1);
    if (B.D) { const d = drops.indexOf(B.D); if (d >= 0) { drops.splice(d, 1); scene.remove(B.D.m); } } } }
let gbClock = 0;
function gbTick(dt) { GB.beamM.uniforms.uT.value = clock; const P = player.pos, I = GB.mesh; let n = 0; gbClock -= dt; const upd = gbClock <= 0; if (upd) gbClock = .25;
  for (const B of GB.list) { const far = Math.hypot(B.p.x - P.x, B.p.z - P.z) > GB.sleep;
    if (B.D && !drops.includes(B.D)) { B.D = null; B.t = GB.respawn; } /* taken: the timer runs */
    if (!B.D && B.t > 0) { B.t -= dt; if (B.t <= 0) { B.gun = gbPick(Math.random, B.kind === 'hive' ? GB.wHive : GB.w); gbSpawn(B); if (!far) { sfxSet('powerup', .2, 1.4, 1.5); ringFx(_gbP.copy(B.p).setY(B.p.y + 1.2), { kind: 'shock', r: .9, normal: new THREE.Vector3(0, 1, 0), sparks: 6 }); } } }
    if (n >= GB.N) continue; B.spin += dt * (far ? 0 : .8);
    _gbM.compose(B.p, _gbQ.identity(), _gbS.set(1, 1, 1)); I.ped.setMatrixAt(n, _gbM);
    _gbM.compose(_gbP.set(B.p.x, B.p.y + .12 + Math.sin(clock * 2 + B.spin) * .03, B.p.z), _gbQ.setFromAxisAngle(_gbS.set(0, 1, 0), B.spin), _gbS.setScalar(B.D ? 1 : .6)); I.cra.setMatrixAt(n, _gbM);
    _gbM.compose(_gbP.set(B.p.x, B.p.y + .05, B.p.z), _gbQ.identity(), _gbS.setScalar(far || !B.D ? (far ? 1 : .35) : 1)); I.beam.setMatrixAt(n, _gbM); n++; }
  for (const k in I) { I[k].count = n; if (upd || n < 8) I[k].instanceMatrix.needsUpdate = true; } }
/* (GUN DROPS) an enemy that dies drops a gun now and then */
function gbKills() { if (!GB.on || GB.dropP <= 0) return; for (const G of golems) { if (G.alive || GB.seen.has(G)) continue; GB.seen.add(G); if (Math.random() < GB.dropP && G.pos) { try { const D = worldGun(gbPick(Math.random, GB.w), G.pos.clone().setY(G.pos.y + 1)); D.v.set(Math.random() - .5, 4, Math.random() - .5); } catch (e) {} } }
  for (const G of golems) if (G.alive && GB.seen.has(G)) GB.seen.delete(G); }
/* the minimap (11b mapMarks): a small gold diamond per live beacon in view */
function gbMapMarks(g, X, Y, Cx, Cy, Rp, sc) { for (const B of GB.list) { if (!B.D) continue; const x = X(B.p.x, B.p.z), y = Y(B.p.x, B.p.z); if (Rp && Math.hypot(x - Cx, y - Cy) > Rp - 3) continue; const r = 2.6 * sc;
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#ffd36a'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.75)'; g.stroke(); } }
setTimeout(() => { const q = window.__gbq || []; window.__gbq = null; for (const ch of q) try { if (chunks.get(ch.cx + ',' + ch.cz) === ch) gunBeaconChunk(ch); } catch (e) { console.warn('gun beacons', e); } }, 0); /* the chunks made at load */
setTimeout(() => {
  const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); const lb = () => b.textContent = 'GUN BEACONS: ' + (GB.on ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GB.on = !GB.on; try { localStorage.setItem('jax.gb.on', GB.on ? '1' : '0'); } catch (er) {} lb(); if (!GB.on) for (const ch of [...GB.byChunk.keys()]) gbUnload(ch); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild); }
  for (const [lab, k, lo, hi, st] of [['BEACON DENSITY', 'density', 0, 3, .25], ['GUN DROPS', 'dropP', 0, 1, .05], ['BEACON RESPAWN s', 'respawn', 5, 180, 5]]) if (row) {
    const L = document.createElement('label'); L.style.cssText = 'display:inline-flex;align-items:center;gap:6px;font:700 11px system-ui;color:#fff;padding:4px 6px';
    const t = document.createElement('span'), r = document.createElement('input'); r.type = 'range'; r.min = lo; r.max = hi; r.step = st; r.value = GB[k]; r.style.width = '90px'; const lt = () => t.textContent = lab + ' ' + GB[k]; lt();
    for (const ev of ['pointerdown', 'touchstart']) r.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    r.addEventListener('input', () => { GB[k] = +r.value; lt(); try { localStorage.setItem('jax.gb.' + k, r.value); } catch (e) {} }); L.append(t, r); row.insertBefore(L, row.firstChild); }
  if (window.JAX) window.JAX.gb = { GB, stats: () => ({ ...GB.stats, live: GB.list.length, chunks: GB.byChunk.size }), list: () => GB.list.map(B => ({ kind: B.kind, gun: B.gun, p: B.p.toArray().map(v => +v.toFixed(1)), has: !!B.D })) };
}, 0);
