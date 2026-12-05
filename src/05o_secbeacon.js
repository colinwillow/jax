// ---------------------------------------------------------------- THE SECTOR BEACON, `SEC` (docs/BEACONS.md, Colin Dec 5: "clear an area -- kill all of its
// bases -- then go to the area's BEACON and ARM it... a pink / magenta EMP... a BEAM up and a piece of an IRON DOME... the radio says 'area secured'").
// Not the 05k GUN BEACONS (loot spawns). Built down the doc's BUILD ORDER, one step per build, each in the sandbox first (?sb=beacon, the SANDBOXES row):
//  STEP 1 (this): DORMANT -> READY. The beacon is its own piece (secMake: host, bases) that can sit anywhere. HOST = the sector's CENTRAL MACHINE (the 05d
//    centrifuge: it BECOMES the beacon once its crystal is taken -- the default) or a SEPARATE PYLON (perf BEACON: CENTRAL MACHINE / SEPARATE PYLON).
//    * A ring of SEGMENTS (one per base in its area) round the host, dark. A CONDUIT runs on the ground from it to each base (the HIVES line language,
//      routed x then z). A base killed -> its segment LIGHTS pink (a pop + sparks + a latch click) and its conduit goes pink, a bright dash running home.
//    * READY when every segment is lit (+ on a machine host, its crystal taken): it HUMS (a quiet loop by distance), a soft pink RIM pulse breathes at its
//      foot, a BEACON READY call + a pink edge arrow while it's off-screen.
//  Next steps (not yet): 2 arming (3 locks), 3 the pulse, 4 beam + dome, 5 radio, 6 safe zone.
// Sandbox: the central machine (a pipe base with no generators: its core is open from the start -- blow it, take the crystal) + two stand-in BASES.
const SEC = { on: /[?&]sb=beacon\b/.test(location.search), at: [40, -76], mode: 'MACHINE', baseHp: 14, built: false, list: [], arrowR: 120 };
try { if (localStorage.getItem('jax.secmode') === 'PYLON') SEC.mode = 'PYLON'; } catch (e) {}
const SECM = { dark: new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: .6, metalness: .5 }), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, .55, 1.9), toneMapped: false }),
  dash: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.6, 3.0), toneMapped: false }), off: new THREE.MeshBasicMaterial({ color: 0x2a2632 }), rim: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .5, 1.8), toneMapped: false, transparent: true, opacity: .8, depthWrite: false }),
  metal: new THREE.MeshStandardMaterial({ color: 0x2c2934, roughness: .45, metalness: .8 }), trim: new THREE.MeshStandardMaterial({ color: 0x5b5866, roughness: .35, metalness: .8 }) };
const SECG = { box: new THREE.BoxGeometry(1, 1, 1) };
// a free spot on open ground near (x, z): a ring search at radius r
function secSpot(x, z, r, a0) { for (let k = 0; k < 24; k++) { const a = a0 + k * .26 * (k % 2 ? 1 : -1), px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (hiveTop(px, pz) < .3 && hiveClear(px, 0, pz, 1.6, 3)) return [px, pz]; } return [x + Math.sin(a0) * r, z + Math.cos(a0) * r]; }
// THE BEACON: host { kind: 'machine', S } | { kind: 'pylon', at }, bases [{ p: Vector3, alive() }]
function secMake(host, bases) { const B = { host, bases, lit: [], ready: false, t: 0, g: new THREE.Group(), segs: [], conds: [], dashes: [] }; scene.add(B.g);
  let c, segY, segR; if (host.kind === 'machine') { c = host.S.c.clone(); segY = 1.72; segR = 3.45; }
  else { c = new THREE.Vector3(host.at[0], hiveTop(host.at[0], host.at[1]), host.at[1]); segY = 1.25; segR = 1.25;
    const pl = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(c.x, c.y + y, c.z); m.castShadow = true; B.g.add(m); return m; };
    pl(new THREE.CylinderGeometry(1.5, 1.8, .5, 8).translate(0, .25, 0), SECM.metal, 0); pl(new THREE.CylinderGeometry(.32, .42, 5, 10).translate(0, 2.5, 0), SECM.trim, 0);
    pl(new THREE.ConeGeometry(.45, .9, 8).translate(0, .45, 0), SECM.metal, 5); B.rings = [0, 1, 2].map(k => pl(new THREE.TorusGeometry(.7 - k * .1, .06, 6, 28).rotateX(Math.PI / 2), SECM.dark, 2.4 + k * .7)); /* (step 2's arming rings, dormant) */
    B.col = { min: new THREE.Vector3(c.x - .45, c.y, c.z - .45), max: new THREE.Vector3(c.x + .45, c.y + 5.9, c.z + .45) }; STATIC.push(B.col); B.colB = { min: new THREE.Vector3(c.x - 1.4, c.y, c.z - 1.4), max: new THREE.Vector3(c.x + 1.4, c.y + .5, c.z + 1.4) }; STATIC.push(B.colB); }
  B.c = c; const n = Math.max(1, bases.length), arc = Math.PI * 2 / n;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(segR, .11, 6, 20, arc * .82).rotateX(Math.PI / 2), SECM.off); m.rotation.y = -i * arc - arc * .09; m.position.set(c.x, c.y + segY, c.z); B.g.add(m); B.segs.push(m); B.lit.push(false); }
  // the CONDUITS: x then z along the ground, from the base to the host's foot
  bases.forEach((b, i) => { const pts = [b.p.clone().setY(.03), new THREE.Vector3(c.x, .03, b.p.z), new THREE.Vector3(c.x, .03, c.z)], segs = [];
    for (let k = 0; k < 2; k++) { const a = pts[k], e = pts[k + 1], L = a.distanceTo(e); if (L < .05) continue; const m = new THREE.Mesh(SECG.box, SECM.off); m.scale.set(Math.abs(e.x - a.x) + .14, .05, Math.abs(e.z - a.z) + .14); m.position.copy(a).add(e).multiplyScalar(.5); B.g.add(m); segs.push({ m, a, e, L }); }
    const dash = new THREE.Mesh(SECG.box, SECM.dash); dash.scale.set(.2, .07, .2); dash.visible = false; B.g.add(dash); B.conds.push({ segs, L: segs.reduce((s, q) => s + q.L, 0), dash, t: -1 }); });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(host.kind === 'machine' ? 3.7 : 1.9, .07, 6, 40).rotateX(Math.PI / 2), SECM.rim); rim.position.set(c.x, c.y + (host.kind === 'machine' ? .08 : .06), c.z); rim.visible = false; B.g.add(rim); B.rim = rim;
  try { warmObj(B.g); } catch (e) {} SEC.list.push(B); return B; }
function secLight(B, i) { if (B.lit[i]) return; B.lit[i] = true; const m = B.segs[i]; m.material = SECM.lit; B.pop = (B.pop || []).concat([{ m, t: 0 }]);
  const C = B.conds[i]; if (C) { for (const s of C.segs) s.m.material = SECM.lit; C.t = 0; C.dash.visible = true; }
  const p = m.position.clone(); for (let q = 0; q < 14; q++) spark(p.clone().add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)).setLength(m.geometry.parameters.radius)), new THREE.Vector3(rand(-2, 2), rand(1, 4), rand(-2, 2)), rand(.3, .5), rand(.25, .4), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2 });
  sfxSet('imp_metal', .45, 1.3, 1.5); sfxSet('clang', .3, 1.5, 1.7); if (typeof sfxBeep === 'function') sfxBeep(1200 + 200 * B.lit.filter(Boolean).length, .05); }
function secTickOne(B, dt) { const P = player; B.t += dt;
  B.bases.forEach((b, i) => { if (!B.lit[i] && !b.alive()) secLight(B, i); });
  for (const o of B.pop || []) { o.t += dt; o.m.scale.setScalar(1 + .25 * Math.exp(-o.t * 6) * Math.sin(o.t * 30)); }
  B.conds.forEach(C => { if (C.t < 0) return; C.t += dt; const u = (C.t * 9 / C.L) % 1; let d = u * C.L; for (const s of C.segs) { if (d <= s.L) { C.dash.position.copy(s.a).lerp(s.e, d / s.L).setY(.06); break; } d -= s.L; } });
  const want = B.lit.every(Boolean) && (B.host.kind !== 'machine' || B.host.S.M.taken);
  if (want && !B.ready) { B.ready = true; B.rim.visible = true; hiveToast('BEACON READY', 'ARM IT'); if (!sfxSet('powerup', .55, .7, .75)) sfxPickup(); shake = Math.max(shake, .12);
    for (let q = 0; q < 24; q++) spark(B.c.clone().setY(B.c.y + .3), new THREE.Vector3(rand(-4, 4), rand(1, 5), rand(-4, 4)), rand(.4, .7), rand(.3, .5), 8 + (q % 4), [2.8, .6, 1.9], { drag: 2 }); }
  if (B.ready) { const w = .5 + .5 * Math.sin(B.t * 3); B.rim.scale.setScalar(1 + .06 * w); B.rim.material.opacity = .45 + .45 * w; for (const m of B.segs) m.scale.setScalar(1 + .03 * w);
    // the HUM: a quiet loop by distance
    const d = P.pos.distanceTo(B.c); if (!B.hum && AC && d < 30) { B.humG = AC.createGain(); B.humG.gain.value = 0; B.humG.connect(OUT()); B.hum = sndLoop('loop_hum', B.humG); } if (B.humG) B.humG.gain.value = .18 * Math.max(0, 1 - d / 30) * (.8 + .2 * w); }
  if (B.host.kind === 'machine' && B.host.S.M.taken && !B.mounted) { B.mounted = true; for (const m of B.segs) m.position.y = B.c.y + 1.72; } }
function secArrow() { let el = SEC.el, best = null, bd = SEC.arrowR; for (const B of SEC.list) if (B.ready) { const d = B.c.distanceTo(player.pos); if (d < bd) { bd = d; best = B; } }
  if (!best || selecting) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = SEC.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:20;pointer-events:none;border-left:15px solid transparent;border-right:15px solid transparent;border-bottom:28px solid #ff4fc8;margin:-14px 0 0 -15px'; document.body.appendChild(el); }
  const v = _secV.copy(best.c).setY(best.c.y + 2).project(camera), behind = v.z > 1; if (!behind && Math.abs(v.x) < .9 && Math.abs(v.y) < .88) { el.style.display = 'none'; return; }
  let x = v.x, y = v.y; if (behind) { x = -x; y = -y; } const a = Math.atan2(-y, x), m = 46, cx = innerWidth / 2, cy = innerHeight / 2, k = Math.min((cx - m) / Math.max(1e-3, Math.abs(Math.cos(a))), (cy - m) / Math.max(1e-3, Math.abs(Math.sin(a)))), pu = .55 + .45 * Math.sin(performance.now() / 180);
  el.style.display = 'block'; el.style.transform = 'translate(' + (cx + Math.cos(a) * k) + 'px,' + (cy + Math.sin(a) * k) + 'px) rotate(' + (a + Math.PI / 2) + 'rad) scale(' + (.85 + .25 * pu) + ')'; el.style.opacity = .5 + .5 * pu; }
const _secV = new THREE.Vector3();
// ---- the STAND-IN BASES (the sandbox's): a squat armoured tower, SEC.baseHp, shot / blasted / smashed down (it joins HIVE.live: every hit path reaches it)
function secStandIn(x, z) { const g = new THREE.Group(), y = hiveTop(x, z), c = new THREE.Vector3(x, y, z); g.position.copy(c); scene.add(g);
  const mk = (geo, mat, py) => { const m = new THREE.Mesh(geo, mat); m.position.y = py; m.castShadow = true; g.add(m); return m; };
  const parts = [mk(new THREE.CylinderGeometry(1.1, 1.3, 2.4, 6).translate(0, 1.2, 0), SECM.metal, 0), mk(new THREE.CylinderGeometry(.8, 1.1, .5, 6).translate(0, .25, 0), SECM.trim, 2.4), mk(new THREE.TorusGeometry(1.18, .06, 4, 6).rotateX(Math.PI / 2), HVK.flyer.neon, 1.6), mk(new THREE.TorusGeometry(1.2, .06, 4, 6).rotateX(Math.PI / 2), HVK.flyer.neon, .7)];
  const col = { min: new THREE.Vector3(x - 1.1, y, z - 1.1), max: new THREE.Vector3(x + 1.1, y + 2.9, z + 1.1) }; STATIC.push(col);
  const S = { D: { id: 'secstand', kind: 'flyer', style: 'secstand' }, M: {}, style: 'secstand', hubs: [], c, awake: true, t: 0, hp: SEC.baseHp, alive: true, g, parts, col };
  S.T = { beacon: true, S, alive: true, hurt: (d, p) => secStandHurt(S, d, p) }; S.beaconAt = (p, pad) => S.alive && Math.hypot(p.x - x, p.z - z) < 1.3 + pad && p.y > y - pad && p.y < y + 2.9 + pad ? S.T : null;
  S.beaconBlast = (p, R) => { if (S.alive && p.distanceTo(c.clone().setY(y + 1.2)) < R + 1.4) secStandHurt(S, 6, p); }; HIVE.live.push(S); return S; }
function secStandHurt(S, d, p) { if (!S.alive) return; S.hp -= d; const q = S.c.clone().setY(S.c.y + rand(.6, 2.2)); for (let k = 0; k < 4; k++) spark(q, new THREE.Vector3(rand(-3, 3), rand(1, 4), rand(-3, 3)), rand(.2, .35), rand(.2, .35), k, [2.6, 1.6, .5], { drag: 3 }); sfxSet('imp_metal', .45, .8, 1);
  if (S.hp > 0) return; S.alive = false; S.T.alive = false; const c = S.c.clone().setY(S.c.y + 1.2); for (const m of S.parts) hiveShatter(m, c, 1.2); explode(c, 3.5, 1.4, .6, false, 'boom', 'robot'); const i = STATIC.indexOf(S.col); if (i >= 0) STATIC.splice(i, 1); shake = Math.max(shake, .3); }
// ---- the SANDBOX (?sb=beacon)
function secBuildSb() { SEC.built = true; const [x, z] = SEC.at, P = player;
  const M = hiveBuild({ id: 'secsb', kind: 'wasp', beacon: [x, 0, z], hubs: [] });   /* the CENTRAL MACHINE: no generators -- its core is open from the start */
  const bases = [secSpot(x, z, 14, 1.2), secSpot(x, z, 14, -1.9)].map(([bx, bz]) => secStandIn(bx, bz));
  const host = SEC.mode === 'PYLON' ? { kind: 'pylon', at: secSpot(x, z, 7.5, 2.6) } : { kind: 'machine', S: M };
  SEC.sb = { M, bases, B: secMake(host, bases.map(S => ({ p: S.c, alive: () => S.alive }))) };
  P.pos.set(x, 0, z + 12); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; }
function secTick(dt) { if (SEC.on && !SEC.built) { SEC.w = (SEC.w || 0) + dt; if (SEC.w > 1) try { secBuildSb(); } catch (e) { SEC.err = String(e && e.stack || e).slice(0, 300); SEC.on = false; console.warn('secbeacon', e); } }
  for (const B of SEC.list) secTickOne(B, dt); secArrow(); }
setTimeout(() => aimRegister(2, 'secstand', add => { if (!SEC.sb) return; for (const S of SEC.sb.bases) if (S.alive) add(() => S.c.clone().setY(S.c.y + 1.4), 1.3, S.T); }), 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BEACON: ' + (SEC.mode === 'PYLON' ? 'SEPARATE PYLON' : 'CENTRAL MACHINE') + ' (reload)'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SEC.mode = SEC.mode === 'PYLON' ? 'MACHINE' : 'PYLON'; lb(); try { localStorage.setItem('jax.secmode', SEC.mode); } catch (er) {} }); perfRow('ENEMIES', b);
  if (window.JAX) window.JAX.sec = { SEC, info: () => SEC.list.map(B => ({ host: B.host.kind, lit: B.lit, ready: B.ready, taken: B.host.kind === 'machine' ? !!B.host.S.M.taken : null, bases: B.bases.map(b => b.alive()), c: B.c.toArray() })),
    kill: i => { const S = SEC.sb && SEC.sb.bases[i]; if (S) secStandHurt(S, 999, S.c); return !!S; }, core: () => { const M = SEC.sb && SEC.sb.M; if (M && M.B.alive) hubDie(M.B); return M && M.bst; },
    take: () => { const M = SEC.sb && SEC.sb.M; if (M && M.bst === 'open' && !M.M.taken) { crystalTake(M); return true; } return false; }, err: () => SEC.err }; }, 0);
BANNER.msg['BEACON READY'] = ['BEACON', 'READY'];
