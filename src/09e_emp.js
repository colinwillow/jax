// ================================================================ THE EMP PULSE + ENEMY HOMING ROCKETS (sandbox ?sb=emp, "EMP vs MISSILES").
// His: "There's a really satisfying noise when you launch the heat-seeking rockets, the beep-beep, like in movies when a missile is targeting a plane and
// the missile-warning system tells them to release countermeasures. I like the idea of CERTAIN ENEMIES shooting rockets at you that are MODERATELY
// heat-seeking, and when one is getting close it makes a SIMILAR noise ... so you know right when to set off an EMP PULSE that explodes the missiles if
// you do it at the right time. Or an outward burst attack, so it works for multiple things." Sandbox first (his rule: new pieces in isolation, then the game).
//  * THE TURRET (MTUR): a squat launcher that turns to face her and lofts a missile every MTUR.every s (staggered), within MTUR.range. Not shootable yet.
//  * THE MISSILE (MSL): pops up out of the tube, speeds to MSL.v, steers at her chest at most MSL.turn rad/s (a sidestep / sprint close in shakes it:
//    at 12 m/s and 1.2 rad/s it can't follow a 6.8 m/s strafe inside ~5.7 m); once she is more than MSL.lose rad off its nose it LOSES the lock and
//    flies straight. A smoke trail. Within MSL.prox of her chest it goes off (2 hp + a shove); walls stop it; after MSL.life it burns out.
//  * THE WARNING (MWARN): a synth lock tone, NOT the seekers' sample: a two-pitch square warble (hi-lo, like a jet's RWR) whose gap shrinks with the
//    nearest missile's distance (beep ... beep . beep-beep) and turns into one steady high tone (beeeep) inside the PERFECT window = "now".
//    The HUD: a glass chevron at the screen edge pointing at each incoming missile (amber far, red close, white-cyan in the window), its metres under it;
//    on screen, a bracket on the missile itself.
//  * THE EMP (EMP): an outward burst from her: a shock ring (03c ringFx) + crackle lines riding it (line segments, no glow balls). Every missile inside
//    EMP.R goes off harmlessly; one inside EMP.perfect = a PERFECT: a bigger burst, a slow-mo beat (EMP.beat -- a scripted beat, so the hit-stop governor
//    lets it through), POWER, and the cooldown refunds to EMP.perfCd. Too early (outside EMP.R) it misses. Cooldown EMP.cd. It also staggers / shoves
//    the small enemies inside EMP.R (golems, mechs, wasps, flyers -- never the big robot).
//  * THE TRIGGER (temporary, perf EMP: EMP BUTTON): GREN DOUBLE-TAP (default; a single ground tap's quick throw waits EMP.dbl s for a second tap) /
//    LEFT TAP (a tap on the left pad = the EMP instead of a jump) / PAD X (X = the EMP instead of melee). Keyboard X always.
// Perf EMP: the button, missile speed, turn rate, perfect window, EMP radius, cooldown, turret fire rate. Debug: JAX.emp = { EMP, MSL, MTUR, missiles, fire, launch }.
const EMP = { sb: /[?&]sb=emp\b/.test(location.search), R: 5.5, perfect: 3.5, cd: 4, perfCd: 1, beat: .25, t: 0, dbl: .3, trig: 'GREN 2TAP', trigs: ['GREN 2TAP', 'LEFT TAP', 'PAD X'], pend: null, lastTap: 0, padPrev: false, fx: [] };
const MSL = { v: 12, v0: 6, acc: 9, turn: 1.2, lose: 1.75, prox: 1.1, life: 8, dmg: 2, push: 8 };
const MTUR = { every: 5, range: 45, n: 3, d: [20, 30], built: false, list: [] };
const missiles = [];
try { const s = JSON.parse(localStorage.getItem('jax.emp') || '{}'); for (const k of ['R', 'perfect', 'cd']) if (s[k] > 0) EMP[k] = s[k]; if (EMP.trigs.includes(s.trig)) EMP.trig = s.trig;
  for (const k of ['v', 'turn']) if (s['m' + k] > 0) MSL[k] = s['m' + k]; if (s.every > 0) MTUR.every = s.every; } catch (e) {}
function empSave() { try { localStorage.setItem('jax.emp', JSON.stringify({ R: EMP.R, perfect: EMP.perfect, cd: EMP.cd, trig: EMP.trig, mv: MSL.v, mturn: MSL.turn, every: MTUR.every })); } catch (e) {} }
const _ev = new THREE.Vector3(), _ew = new THREE.Vector3(), _ec = new THREE.Vector3();
function empChest(o = _ec) { const P = player; return o.set(P.pos.x, P.pos.y + 1, P.pos.z); }

// ---- the meshes
const mslGeo = new THREE.CylinderGeometry(.08, .1, .7, 8); mslGeo.rotateX(Math.PI / 2);
const mslNose = new THREE.ConeGeometry(.08, .25, 8); mslNose.rotateX(Math.PI / 2); mslNose.translate(0, 0, .47);
const mslFin = new THREE.BoxGeometry(.42, .02, .14); mslFin.translate(0, 0, -.28);
const mslMat = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: .5, metalness: .3 }), mslRed = new THREE.MeshStandardMaterial({ color: 0xd8321c, roughness: .5, emissive: 0x401006 });
const mslTail = new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false });
function mslMesh() { const g = new THREE.Group(); g.add(new THREE.Mesh(mslGeo, mslMat), new THREE.Mesh(mslNose, mslRed));
  const f1 = new THREE.Mesh(mslFin, mslRed), f2 = f1.clone(); f2.rotation.z = Math.PI / 2; g.add(f1, f2);
  const t = new THREE.Mesh(new THREE.CircleGeometry(.08, 8), mslTail); t.position.z = -.36; t.rotation.y = Math.PI; g.add(t); return g; }
function turretMesh() { const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: .7, metalness: .4 }), lit = new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, .6, 10), dark); base.position.y = .3; g.add(base);
  const head = new THREE.Group(); head.position.y = .9; g.add(head);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(1, .55, .9), dark); head.add(hb);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x5a5f66, roughness: .5, metalness: .6 })); tube.rotation.x = Math.PI / 2 - .5; tube.position.set(0, .3, .15); head.add(tube);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.02, .08, .92), lit); strip.position.y = .1; head.add(strip);
  g.userData = { head, tube, lit }; return g; }

// ---- the sandbox: turrets round her (open street spots she can see), a few golems to shove
function empSpotOK(x, z, c) { const gy = groundUnder(x, z, 60); if (gy > 1) return false;
  for (let y = 1; y < 4; y += 1.5) if (solidAt(_ev.set(x, y, z))) return false;
  const n = 16; for (let i = 1; i < n; i++) { const u = i / n; if (solidAt(_ev.set(c.x + (x - c.x) * u, 1.6, c.z + (z - c.z) * u))) return false; } return true; }
function empBuild() { MTUR.built = true; const P = player, c = P.pos.clone();
  for (let k = 0, tries = 0; k < MTUR.n && tries < 240; tries++) { const a = P.yaw + Math.PI + (k - 1) * 1.3 + (Math.random() - .5) * (tries > 40 ? 6.2 : 1), d = MTUR.d[0] + Math.random() * (MTUR.d[1] - MTUR.d[0]);
    const x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; if (!empSpotOK(x, z, c)) continue;
    if (MTUR.list.some(T => Math.hypot(T.x - x, T.z - z) < 8)) continue;
    const m = turretMesh(); m.position.set(x, groundUnder(x, z, 60), z); scene.add(m); MTUR.list.push({ m, x, z, t: 1.5 + k * MTUR.every / MTUR.n, flash: 0 }); k++; }
  empGolems(); try { lootToast('EMP vs MISSILES: DOUBLE-TAP THE GRENADE BUTTON', 0x8ff4ff); } catch (e) {} }
function empGolems() { const P = player; for (let i = 0, tries = 0; i < 4 && tries < 60; tries++) { const a = Math.random() * 6.283, d = 4 + Math.random() * 4, x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d;
    if (groundUnder(x, z, 60) > 1 || solidAt(_ev.set(x, 1, z))) continue; try { addGolem(x, z); i++; } catch (e) { return; } } }

// ---- the missiles
function mslLaunch(from, dir) { const m = mslMesh(); m.position.copy(from); m.lookAt(_ev.copy(from).add(dir)); scene.add(m);
  const M = { m, v: dir.clone().normalize().multiplyScalar(MSL.v0), age: 0, lost: false, d: 99 }; missiles.push(M);
  for (let i = 0; i < 6; i++) puff(from.clone(), dir.clone().multiplyScalar(-rand(1, 3)).add(new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1))), rand(.5, .9), .25, .9, facH(0xbdb6aa), facH(0x6f6a64), false, .6, 2.5, .8);
  try { sfxSet('whoosh', .35, .8, .9); } catch (e) {} return M; }
function mslBoom(M, i, why) { const p = M.m.position.clone(); scene.remove(M.m); missiles.splice(i, 1);
  if (why === 'out') { for (let k = 0; k < 5; k++) puff(p.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1), rand(-1, 1)), rand(.4, .7), .2, .6, facH(0x9a958e), facH(0x5a5650), false, .6, 2); return p; }
  if (why === 'emp' || why === 'perfect') { const big = why === 'perfect', R = big ? 2.2 : 1.5; /* an EMP kill = an AIR BURST: the fire + sparks + sound, but no blast push (explode() would shove her from 3 m) */
    for (let k = 0; k < 14; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(-.3, 1.2), rand(-1, 1)).multiplyScalar(rand(2, 5)), rand(.3, .55), .4 * R, R * 1.2, facH(0xffe9a0), facH(0xff4a10), true, 1, 3.5);
    for (let k = 0; k < 8; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(0, 1.2), rand(-1, 1)).multiplyScalar(rand(1, 3)), rand(1, 1.8), R * .4, R * 1.4, facH(0x5a5048), facH(0x2c2a28), false, .7, 1.6, 1);
    for (let k = 0; k < 14; k++) puff(p, new THREE.Vector3(rand(-1, 1), rand(.2, 1.5), rand(-1, 1)).multiplyScalar(rand(8, 14)), rand(.25, .45), .16, .05, facH(big ? 0xd8ffff : 0xffffd0), facH(big ? 0x40c8ff : 0xff8020), true, 1, 1.5, -12);
    ringFx(p.clone(), { kind: 'impact', r: R }); try { if (!gsyn('gs_boom', big ? .7 : .55, .95, 1.08)) sfxSet('boom', big ? .7 : .55, .95, 1.1); } catch (e) {} return p; }
  explode(p, 1.6, .7, 1, false); return p; }
function mslTick(dt) { const P = player, c = empChest(_ew);
  for (let i = missiles.length - 1; i >= 0; i--) { const M = missiles[i], p = M.m.position; M.age += dt;
    const sp = Math.min(MSL.v, M.v.length() + MSL.acc * dt), dir = _ev.copy(M.v).normalize();
    if (!M.lost && M.age > .25 && !P.down) { const want = c.clone().sub(p).normalize(), ang = Math.acos(clamp(dir.dot(want), -1, 1));
      if (ang > MSL.lose && M.age > .8) M.lost = true; /* she got past its nose: it flies on straight */
      else if (ang > 1e-4) { const ax = new THREE.Vector3().crossVectors(dir, want); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); dir.applyAxisAngle(ax.normalize(), Math.min(ang, MSL.turn * dt)); } }
    M.v.copy(dir).multiplyScalar(sp); M.m.lookAt(_ec.copy(p).add(dir));
    const dist = sp * dt, n = Math.max(1, Math.ceil(dist / .2)); let hit = false;
    for (let s = 0; s < n && !hit; s++) { p.addScaledVector(M.v, dt / n); if (solidAt(p)) { p.addScaledVector(M.v, -dt / n); hit = 'wall'; } else if (p.distanceTo(c) < MSL.prox && !P.down) hit = 'her'; }
    M.d = p.distanceTo(c);
    if (Math.random() < .9) puff(p.clone().addScaledVector(dir, -.4), new THREE.Vector3(rand(-.3, .3), rand(0, .4), rand(-.3, .3)), rand(.6, 1.1), .12, .55, facH(0xd8d2c8), facH(0x7a756e), false, .55, 1.5, .6);
    puff(p.clone().addScaledVector(dir, -.38), new THREE.Vector3(), .05, .18, .08, facH(0xfff0a0), facH(0xff6010), true);
    if (hit === 'her') { mslBoom(M, i, 'her'); if (!P.kd) { const k = M.v.clone().setY(0).normalize(); P.vel.x += k.x * MSL.push; P.vel.z += k.z * MSL.push; P.vel.y = Math.max(P.vel.y, 5); P.grounded = false; P.blastT = .35; P.hitT = .55; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, MSL.dmg); shake = Math.max(shake, .35); } }
    else if (hit) mslBoom(M, i, 'wall'); else if (M.age > MSL.life) mslBoom(M, i, 'out'); } }
function turTick(dt) { const P = player;
  for (const T of MTUR.list) { const H = T.m.userData.head, dx = P.pos.x - T.x, dz = P.pos.z - T.z, d = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz); let dy = want - H.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); H.rotation.y += dy * (1 - Math.exp(-4 * dt));
    T.flash = Math.max(0, T.flash - dt); T.m.userData.lit.color.setRGB(1, .19 + 2 * T.flash, .12 + 2 * T.flash);
    if (d > MTUR.range || P.down || selecting) continue; T.t -= dt;
    if (T.t < .6 && T.t + dt >= .6) { T.flash = .6; try { sfxBeep(520, .25); } catch (e) {} } /* the tell */
    if (T.t <= 0) { T.t = MTUR.every; const f = Math.sin(H.rotation.y), g = Math.cos(H.rotation.y), from = new THREE.Vector3(T.x + f * .5, T.m.position.y + 1.6, T.z + g * .5);
      mslLaunch(from, new THREE.Vector3(f, 1.1, g)); } } }

// ---- the warning: the synth tone + the HUD
const MWARN = { next: 0, solid: null, f: [1180, 940], hi: 1560, vol: .16, alt: 0, near: [3, 38], gap: [.07, .7] };
function mwBlip(f, dur, vol) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
  o.type = 'square'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.01; lp.type = 'lowpass'; lp.frequency.value = 3200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.setValueAtTime(vol, t + dur - .012); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(OUT()); o.start(t); o2.start(t); o.stop(t + dur + .02); o2.stop(t + dur + .02); }
function mwSolid(on) { if (!AC) return; const S = MWARN.solid, t = AC.currentTime;
  if (on && !S) { const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'square'; o2.type = 'triangle'; o.frequency.value = MWARN.hi; o2.frequency.value = MWARN.hi * 2.01;
    lp.type = 'lowpass'; lp.frequency.value = 3600; g.gain.value = 0; g.gain.linearRampToValueAtTime(MWARN.vol * 1.1, t + .02); o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(OUT()); o.start(); o2.start(); MWARN.solid = { o, o2, g }; }
  else if (!on && S) { S.g.gain.cancelScheduledValues(t); S.g.gain.setValueAtTime(S.g.gain.value, t); S.g.gain.linearRampToValueAtTime(0, t + .03); S.o.stop(t + .05); S.o2.stop(t + .05); MWARN.solid = null; } }
const mwHud = document.createElement('div'); mwHud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;display:none'; document.body.appendChild(mwHud);
const mwArrows = Array.from({ length: 4 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;display:none;will-change:transform';
  d.innerHTML = '<div style="position:absolute;inset:0;border-radius:50%;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.5)"></div><svg viewBox="0 0 44 44" width="44" height="44" style="position:absolute;inset:0"><path d="M14 13 L32 22 L14 31 L19 22 Z" fill="#ffb02e" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg><b style="position:absolute;left:50%;top:46px;transform:translateX(-50%);font:800 11px/1 system-ui;color:#fff;white-space:nowrap"></b>';
  mwHud.appendChild(d); return d; });
const mwMarks = Array.from({ length: 4 }, () => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;display:none;border:2px solid #ffb02e;border-radius:4px;transform:rotate(45deg)'; mwHud.appendChild(d); return d; });
const empPill = document.createElement('div'); empPill.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 14px);transform:translateX(-50%);width:92px;height:22px;border-radius:11px;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.5);overflow:hidden;pointer-events:none;z-index:6;display:none';
empPill.innerHTML = '<i style="position:absolute;inset:0;background:rgba(120,240,255,.55);transform-origin:0 50%"></i><b style="position:absolute;inset:0;text-align:center;font:900 12px/20px system-ui;color:#fff;letter-spacing:2px">EMP</b>'; document.body.appendChild(empPill);
const _mwp = new THREE.Vector3();
function mwTick(dt) { const show = EMP.sb && !selecting; if ((mwHud.style.display !== 'none') !== show) mwHud.style.display = empPill.style.display = show ? '' : 'none'; if (!show) { mwSolid(false); return; }
  const fill = empPill.firstChild, k = EMP.t > 0 ? 1 - EMP.t / EMP.cd : 1; fill.style.transform = 'scaleX(' + clamp(k, 0, 1).toFixed(3) + ')'; fill.style.background = k >= 1 ? 'rgba(120,240,255,.7)' : 'rgba(255,255,255,.25)';
  const live = missiles.filter(M => !M.lost).sort((a, b) => a.d - b.d), W = innerWidth, H = innerHeight;
  for (let i = 0; i < 4; i++) { const A = mwArrows[i], Mk = mwMarks[i], M = live[i]; if (!M) { A.style.display = Mk.style.display = 'none'; continue; }
    const col = M.d <= EMP.perfect + .4 ? '#c8fbff' : M.d < 12 ? '#ff3a2a' : '#ffb02e';
    _mwp.copy(M.m.position).project(camera); let sx = _mwp.x, sy = -_mwp.y; const behind = _mwp.z > 1; if (behind) { sx = -sx; sy = -sy; }
    if (!behind && Math.abs(sx) < .92 && Math.abs(sy) < .92) { A.style.display = 'none'; Mk.style.display = ''; Mk.style.borderColor = col; Mk.style.left = ((sx + 1) / 2 * W).toFixed(1) + 'px'; Mk.style.top = ((sy + 1) / 2 * H).toFixed(1) + 'px'; continue; }
    Mk.style.display = 'none'; A.style.display = ''; const a = Math.atan2(sy * H, sx * W), hw = W / 2 - 34, hh = H / 2 - 44, cx = Math.cos(a), cy = Math.sin(a), s = Math.min(hw / Math.max(1e-3, Math.abs(cx)), hh / Math.max(1e-3, Math.abs(cy)));
    A.style.transform = `translate(${(W / 2 + cx * s).toFixed(1)}px,${(H / 2 + cy * s).toFixed(1)}px)`; A.children[1].style.transform = `rotate(${a.toFixed(3)}rad)`; A.querySelector('path').setAttribute('fill', col);
    const t = Math.round(M.d) + 'm'; if (A.lastChild.textContent !== t) A.lastChild.textContent = t; }
  const M = live[0], P = player; if (!M || P.down) { mwSolid(false); MWARN.next = 0; return; }
  if (M.d <= EMP.perfect + .4) { mwSolid(true); return; } mwSolid(false);
  MWARN.next -= dt; if (MWARN.next <= 0) { const u = clamp((M.d - MWARN.near[0]) / (MWARN.near[1] - MWARN.near[0]), 0, 1); MWARN.next = MWARN.gap[0] + (MWARN.gap[1] - MWARN.gap[0]) * u * u;
    MWARN.alt ^= 1; mwBlip(MWARN.f[MWARN.alt], Math.min(.09, MWARN.next * .6), MWARN.vol); } }

// ---- the EMP burst
const EMPFX = { N: 36, seg: 5 };
function empCrackle(c, R, big) { const N = EMPFX.N + (big ? 12 : 0), S = EMPFX.seg, pos = new Float32Array(N * S * 2 * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: big ? 0xe8fdff : 0x9ff2ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const L = new THREE.LineSegments(g, mat); L.frustumCulled = false; L.position.copy(c); scene.add(L);
  const bolts = Array.from({ length: N }, (_, i) => ({ a: i / N * 6.283 + Math.random() * .2, len: .2 + Math.random() * .25, rad: i % 4 === 0, y: (Math.random() - .5) * .8 }));
  EMP.fx.push({ L, bolts, R, T: big ? .5 : .38, t: 0, j: 0 }); }
function empFxTick(dt) { for (let i = EMP.fx.length - 1; i >= 0; i--) { const F = EMP.fx[i]; F.t += dt; const u = F.t / F.T; if (u >= 1) { scene.remove(F.L); F.L.geometry.dispose(); F.L.material.dispose(); EMP.fx.splice(i, 1); continue; }
    F.L.material.opacity = 1 - u * u; F.j -= dt; if (F.j > 0) continue; F.j = .03; /* re-jitter ~30 / s: the crackle */
    const r = F.R * (1 - Math.pow(1 - u, 3)), pos = F.L.geometry.attributes.position.array, S = EMPFX.seg; let o = 0;
    for (const B of F.bolts) { let px, py, pz;
      for (let s = 0; s <= S; s++) { const f = s / S; let x, y, z;
        if (B.rad) { const rr = r * (.35 + .65 * f), a = B.a + (Math.random() - .5) * .12; x = Math.sin(a) * rr; z = Math.cos(a) * rr; y = B.y * f + (Math.random() - .5) * .25; }
        else { const a = B.a + (f - .5) * B.len, rr = r + (Math.random() - .5) * .45; x = Math.sin(a) * rr; z = Math.cos(a) * rr; y = B.y * .4 + (Math.random() - .5) * .35; }
        if (s > 0) { pos[o++] = px; pos[o++] = py; pos[o++] = pz; pos[o++] = x; pos[o++] = y; pos[o++] = z; } px = x; py = y; pz = z; } }
    F.L.geometry.attributes.position.needsUpdate = true; } }
function empThoom(big) { if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(big ? 260 : 200, t); o.frequency.exponentialRampToValueAtTime(38, t + .35);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(big ? .45 : .32, t); g.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(lp); lp.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .45); }
function empFire() { const P = player; if (selecting || !model || P.down) return false;
  if (EMP.t > 0) { try { sfxSet('ui', .3, .55, .6); } catch (e) {} return false; }
  const c = empChest().clone(); let perfect = 0, got = 0;
  for (let i = missiles.length - 1; i >= 0; i--) { const d = missiles[i].m.position.distanceTo(c); if (d > EMP.R) continue; got++; const pf = d <= EMP.perfect; if (pf) perfect++; mslBoom(missiles[i], i, pf ? 'perfect' : 'emp'); }
  const big = perfect > 0, R = EMP.R * (big ? 1.35 : 1); EMP.t = big ? EMP.perfCd : EMP.cd;
  ringFx(c.clone().setY(P.pos.y + .25), { kind: 'shock', r: R, T: big ? .5 : .38, normal: new THREE.Vector3(0, 1, 0), tint: big ? [1.3, 1.9, 2.2] : [.8, 1.6, 2], sparks: big ? 20 : 10 });
  empCrackle(c, R, big); empThoom(big); try { sfxVolt(1, true); } catch (e) {} shake = Math.max(shake, big ? .3 : .15);
  const s0 = CMBX.src; CMBX.src = 'blast';
  try { for (const G of [...golems]) { if (!G.alive || G.robot || G.drop > 0) continue; const gp = G.pos || (G.m && G.m.position); if (!gp) continue; const dx = gp.x - c.x, dz = gp.z - c.z, d = Math.hypot(dx, dz);
      if (d > R || Math.abs(gp.y - P.pos.y) > 3) continue; hurtGolem(G, big ? 1 : .5, new THREE.Vector3(dx, 0, dz), gp.clone()); } } finally { CMBX.src = s0; }
  if (big) { HST.t = Math.max(HST.t, EMP.beat); try { lootToast(perfect > 1 ? 'PERFECT EMP x' + perfect : 'PERFECT EMP', 0x9ff8ff); } catch (e) {} try { powerBurst(c, 6 * perfect); } catch (e) {} }
  else if (got) { try { lootToast(got > 1 ? 'EMP x' + got : 'EMP', 0x8fe0ff); } catch (e) {} }
  if (window.EMPLOG) window.EMPLOG.push({ clock: +clock.toFixed(2), got, perfect, d: missiles.map(M => +M.d.toFixed(1)) });
  return { got, perfect }; }

// ---- the triggers
addEventListener('keydown', e => { if (e.code === 'KeyX' && !e.repeat && EMP.sb) empFire(); });
/* GREN DOUBLE-TAP: a quick ground tap's throw waits EMP.dbl s; a second press inside it = the EMP (that press never reaches the button) */
addEventListener('pointerdown', e => { if (!EMP.sb || EMP.trig !== 'GREN 2TAP' || !e.target.closest || !e.target.closest('#bombbtn')) return;
  if (performance.now() - EMP.lastTap < EMP.dbl * 1000) { e.stopPropagation(); e.preventDefault(); EMP.lastTap = 0; if (EMP.pend) { clearTimeout(EMP.pend.to); EMP.pend = null; } empFire(); } }, true);
addEventListener('pointerup', e => { if (!EMP.sb || EMP.trig !== 'GREN 2TAP' || !gb || e.pointerId !== gb.id || gb.stick || gb.air) return; if (performance.now() - gb.t0 > GBTN.tap * 1000) return;
  EMP.lastTap = performance.now(); if (!player.grounded) return; /* in the air the drop goes at once (the bomb jump); a second tap is still the EMP */
  e.stopPropagation(); const G = gb, ev = e; gb = null; QN.held = false;
  EMP.pend = { to: setTimeout(() => { EMP.pend = null; if (gb) return; gb = G; gbEnd(ev); }, EMP.dbl * 1000) }; }, true);
readInput = (ri => function () { const r = ri.apply(this, arguments); if (!EMP.sb) return r;
  if (EMP.trig === 'LEFT TAP' && input.jump && input.jumpSide === 'L') { input.jump = false; empFire(); }
  let x = false; try { const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null; x = !!(g && g.buttons[2] && (g.buttons[2].pressed || g.buttons[2].value > .5)); } catch (e) {}
  if (x && !EMP.padPrev && EMP.trig === 'PAD X') { input.swing = false; input.swingQ = 0; input.slam = false; empFire(); } EMP.padPrev = x;
  if (EMP.trig === 'PAD X' && x) { input.swing = false; input.slam = false; } return r; })(readInput);

// ---- the tick (after the game's update: the same scaled dt, so the hit-stop / slow-mo slows it too)
update = (up => function (dt) { const r = up.apply(this, arguments); if (!EMP.sb) return r;
  if (!MTUR.built && model && !selecting) empBuild();
  EMP.t = Math.max(0, EMP.t - dt); turTick(dt); mslTick(dt); empFxTick(dt); mwTick(dt);
  if (MTUR.built && !golems.some(G => G.alive && !G.robot)) { EMP.gT = (EMP.gT || 0) + dt; if (EMP.gT > 4) { EMP.gT = 0; empGolems(); } }
  return r; })(update);

// ---- perf section EMP
setTimeout(() => { const sec = 'EMP';
  { const b = document.createElement('button'), draw = () => { b.textContent = 'EMP BUTTON: ' + (EMP.trig === 'GREN 2TAP' ? 'GRENADE DOUBLE-TAP' : EMP.trig) + ' (+ key X)'; }; draw();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); EMP.trig = EMP.trigs[(EMP.trigs.indexOf(EMP.trig) + 1) % EMP.trigs.length]; empSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); }); perfRow(sec, b); }
  const num = (lbl, get, set, lo, hi, step, fmt) => { const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
    row.innerHTML = `<span style="flex:1;font-size:10px">${lbl}</span><button data-d="-1" style="padding:3px 9px">&minus;</button><b style="min-width:52px;text-align:center;font-size:11px;color:#2ff"></b><button data-d="1" style="padding:3px 9px">+</button>`;
    const val = row.querySelector('b'), draw = () => { val.textContent = fmt(get()); }; draw();
    row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); set(+clamp(Math.round((get() + +b.dataset.d * step) / step) * step, lo, hi).toFixed(2)); empSave(); draw(); sfxSet('ui', .4, 1.1, 1.2); });
    perfRow(sec, row); };
  num('MISSILE SPEED', () => MSL.v, v => MSL.v = v, 4, 30, 1, v => v + ' m/s');
  num('MISSILE TURN RATE', () => MSL.turn, v => MSL.turn = v, .2, 4, .1, v => v.toFixed(1) + ' rad/s');
  num('PERFECT WINDOW', () => EMP.perfect, v => { EMP.perfect = v; if (EMP.R < v + .5) EMP.R = v + .5; }, 1, 8, .25, v => '<= ' + v.toFixed(2) + ' m');
  num('EMP RADIUS', () => EMP.R, v => EMP.R = Math.max(v, EMP.perfect + .5), 2, 12, .5, v => v.toFixed(1) + ' m');
  num('EMP COOLDOWN', () => EMP.cd, v => EMP.cd = v, .5, 12, .5, v => v.toFixed(1) + ' s');
  num('TURRET FIRES EVERY', () => MTUR.every, v => MTUR.every = v, 1, 15, .5, v => v.toFixed(1) + ' s'); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.emp = { golemsOff: () => { EMP.gT = -1e9; }, EMP, MSL, MTUR, missiles, fire: empFire, launch: mslLaunch, build: empBuild }; }, 0);
