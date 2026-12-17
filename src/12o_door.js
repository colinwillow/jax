// ================================================================ ARTICULATE INTERACTIONS 3: HAND ON THE DOOR (Colin: "the payoff beat"). ?sb=door (DEV PLACES: HAND-ON-DOOR).
// A sealed door in a wall on the clean pad, a palm panel beside it. HOLD interact (the pickup hold: still right thumb, G, gamepad X) facing the panel:
//   HOLSTER  her pistol goes away first (12n HDRAW: the real put-away)
//   STEP     she walks in to the panel (the stick driven: the real walk) and squares up
//   PALM     her right hand rises and lays FLAT on the panel: hand IK onto its surface, the palm turned into it, the fingers straightened into its plane
//            and SPREAD (each finger aimed off the middle one, the thumb out), the head on the panel -- she holds it there DOOR.palmT s
//   BUZZ     a haptic buzz + a tone: the panel takes her
//   SHAKE    the panel vibrates
//   TRACE    LED circuit lines race out from under her hand: along the wall to the door frame, then up / down it and across both leaves
//   STEAM    the seals vent: steam from the door's top and bottom edges, a hiss
//   OPEN     the leaves slide apart (the lines ride them); she lets go, the gun comes back out (the draw)
// Sound on every beat. The door re-seals DOOR.resetT s after it opened (when she is clear of it). Perf PLAYER & MOVES (DOOR ...): PALM HOLD s, TRACE s,
// OPEN s, FINGER SPREAD. Debug: JAX.door = { DOOR, go(), stat(), reset(), freeze(ph, t) }.
const DOOR = { sb: /[?&]sb=door\b/.test(location.search), built: false, palmT: 1.0, shakeT: .35, traceT: 1.0, steamT: .55, openT: .9, resetT: 7, spread: 1, hold: 0, holdT: .4, armT: 0, err: 0, stats: [], freeze: null };
try { const s = JSON.parse(localStorage.getItem('jax.door') || '{}'); for (const k of ['palmT', 'traceT', 'openT', 'spread']) if (s[k] != null) DOOR[k] = s[k]; } catch (e) {}
function drSave() { try { localStorage.setItem('jax.door', JSON.stringify({ palmT: DOOR.palmT, traceT: DOOR.traceT, openT: DOOR.openT, spread: DOOR.spread })); } catch (e) {} }
const LEDC = new THREE.Color(.35, 2.6, 3.0);
// ---- the set: pad, wall + doorway + two leaves, the panel, the circuit
function drBuild() { DOOR.built = true; const P = player; const Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 60, S = 22, T = 1, f = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);   /* r = her right */
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: tex, roughness: .7, metalness: .35 })); pad.position.set(P.pos.x, Y - T / 2, P.pos.z); pad.receiveShadow = true; scene.add(pad);
  STATIC.push({ min: new THREE.Vector3(P.pos.x - S / 2, Y - T, P.pos.z - S / 2), max: new THREE.Vector3(P.pos.x + S / 2, Y, P.pos.z + S / 2), m: pad, surf: 'metal' });
  /* the wall: 7 m wide, 3.4 m high, a 1.7 m x 2.5 m doorway; its face toward her, 3.6 m ahead */
  const G = new THREE.Group(), wc = P.pos.clone().addScaledVector(f, 3.6).setY(Y); G.position.copy(wc); G.rotation.y = Math.atan2(-f.x, -f.z); scene.add(G);   /* local +z = toward her, local +x = HER LEFT (she faces -z) */
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8a84a0, roughness: .65, metalness: .25, map: tex }), trimM = new THREE.MeshStandardMaterial({ color: 0x3e3a4c, roughness: .4, metalness: .6 });
  const W = 7, H = 3.4, DW = 1.7, DH = 2.5, TH = .3;
  for (const [x0, x1] of [[-W / 2, -DW / 2], [DW / 2, W / 2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, TH), wallM); m.position.set((x0 + x1) / 2, H / 2, -TH / 2); m.castShadow = m.receiveShadow = true; G.add(m); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(DW, H - DH, TH), wallM); m.position.set(0, DH + (H - DH) / 2, -TH / 2); G.add(m); }
  for (const x of [-DW / 2 - .06, DW / 2 + .06]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, DH + .12, .06), trimM); m.position.set(x, (DH + .12) / 2, .03); G.add(m); }
  { const m = new THREE.Mesh(new THREE.BoxGeometry(DW + .24, .12, .06), trimM); m.position.set(0, DH + .06, .03); G.add(m); }
  /* the two leaves (each half the doorway), plates + a seam */
  const leafM = new THREE.MeshStandardMaterial({ color: 0x9a94b2, roughness: .45, metalness: .45, map: tex }), leaves = [];
  for (const s of [-1, 1]) { const L = new THREE.Group(); L.position.set(s * DW / 4, 0, -.1); G.add(L); const m = new THREE.Mesh(new THREE.BoxGeometry(DW / 2 - .01, DH, .08), leafM); m.position.y = DH / 2; m.castShadow = m.receiveShadow = true; L.add(m);
    for (const y of [.5, 1.25, 2.0]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(DW / 2 - .12, .05, .03), trimM); rib.position.set(0, y, .05); L.add(rib); } leaves.push({ g: L, s, x0: s * DW / 4 }); }
  /* the panel: on the wall to her RIGHT of the doorway (local -x), at chest height */
  const panel = new THREE.Group(); panel.position.set(-(DW / 2 + .55), 1.28, .015); G.add(panel);
  const pBody = new THREE.Mesh(new THREE.BoxGeometry(.26, .34, .04), new THREE.MeshStandardMaterial({ color: 0x1a1822, roughness: .3, metalness: .6 })); pBody.position.z = .02; panel.add(pBody);
  const pGlassM = new THREE.MeshStandardMaterial({ color: 0x0c1418, roughness: .1, metalness: .2, emissive: 0x0a3a44, emissiveIntensity: .6 }), pGlass = new THREE.Mesh(new THREE.BoxGeometry(.2, .27, .01), pGlassM); pGlass.position.z = .045; panel.add(pGlass);
  { const ringM = new THREE.MeshBasicMaterial({ color: LEDC.clone().multiplyScalar(.35), toneMapped: false }); for (const [w2, h2, x, y] of [[.2, .006, 0, .135], [.2, .006, 0, -.135], [.006, .27, .1, 0], [.006, .27, -.1, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, .004), ringM); e.position.set(x, y, .051); panel.add(e); } DOOR.ringM = ringM; }
  /* the circuit: from the panel along the wall to the frame, then branches up / down it and across both leaves -- each segment a thin bar, revealed in order */
  const lineM = new THREE.MeshBasicMaterial({ color: LEDC, toneMapped: false, transparent: true, opacity: .95 }), segs = []; let t = 0;
  const seg = (parent, ax, ay, bx, by, z, t0) => { const len = Math.hypot(bx - ax, by - ay), m = new THREE.Mesh(new THREE.BoxGeometry(1, .012, .006), lineM); m.position.set(ax, ay, z); m.rotation.z = Math.atan2(by - ay, bx - ax); m.geometry.translate(.5, 0, 0); m.scale.set(1e-4, 1, 1); m.visible = false; parent.add(m); segs.push({ m, len, t0, t1: t0 + len }); return t0 + len; };
  const px = panel.position.x, py = panel.position.y, fx = -DW / 2 - .12;
  t = seg(G, px + .1, py, fx, py, .02, 0);   /* the trunk: panel -> frame */
  const rows = [.45, .85, 1.28, 1.7, 2.15]; let tf = t;
  for (const y of rows) { const tv = seg(G, fx, py, fx, y, .065, tf);   /* up / down the frame */
    for (const L of leaves) { const a = -DW / 4 + .02, b = DW / 4 - .06, t0 = tv + (L.s < 0 ? 0 : DW / 2);   /* each leaf: from its edge nearer the panel's frame across toward the far side (in its own frame), then a stub */
      const tt = seg(L.g, a, y, b, y, .045, t0); seg(L.g, b, y, b, y + (y < 1.28 ? -.14 : .14), .045, tt); } }
  const tMax = Math.max(...segs.map(q => q.t1)); for (const q of segs) { q.t0 /= tMax; q.t1 /= tMax; }
  /* solid: the wall (a box each side of the doorway) + the closed leaves (one box, removed while open) */
  G.updateMatrixWorld(true); const wb = (cx, cz, hw, hd) => { const c = new THREE.Vector3(cx, 0, cz).applyMatrix4(G.matrixWorld), ax = Math.abs(f.x) > Math.abs(f.z); const ex = ax ? hd : hw, ez = ax ? hw : hd; return { min: new THREE.Vector3(c.x - ex, Y, c.z - ez), max: new THREE.Vector3(c.x + ex, Y + H, c.z + ez), m: G, surf: 'metal' }; };
  for (const [a, b] of [[-W / 2, -DW / 2], [DW / 2, W / 2]]) STATIC.push(wb((a + b) / 2, -TH / 2, (b - a) / 2, TH / 2));
  DOOR.gate = wb(0, -.1, DW / 2, .08); STATIC.push(DOOR.gate);
  DOOR.set = { G, f, r, Y, leaves, panel, pGlassM, segs, lineM, DW };
  P.pos.copy(wc).addScaledVector(f, -3.2).addScaledVector(r, .6); P.pos.y = Y + .2; P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; DOOR.pad = { Y, home: P.pos.clone(), yaw: P.yaw, hold: 3 };
  try { const i = WEAPONS.indexOf('pistol'); if (i >= 0) setWeapon(i); HOL.on = false; } catch (e) {}
  try { lootToast('HAND-ON-DOOR: WALK TO THE PANEL, HOLD INTERACT', 0x9af0ff); } catch (e) {} }
// ---- the sounds the set has no file for: a steam HISS (noise, bandpassed, falling) and the LED trace's rising ticks
function drHiss(dur = .7, vol = .32) { try { if (typeof IMPMUTE !== 'undefined' && IMPMUTE) return; if (!AC) return; const t0 = AC.currentTime, n = Math.floor(AC.sampleRate * dur), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let j = 0; j < n; j++) d[j] = (Math.random() * 2 - 1) * Math.min(1, j / (AC.sampleRate * .03)) * Math.pow(1 - j / n, 1.4); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = b; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(5200, t0); f.frequency.exponentialRampToValueAtTime(2400, t0 + dur); g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start(t0); } catch (e) {} }
function drTick(k) { try { if (typeof IMPMUTE !== 'undefined' && IMPMUTE) return; if (!AC) return; const t0 = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = 900 + k * 260; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.09, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + .09); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + .1); } catch (e) {} }
// ---- the panel she faces, near enough
function drNear() { const D = DOOR.set, P = player; if (!D || D.open || P.dr) return false; D.panel.getWorldPosition(_rczA); const dx = _rczA.x - P.pos.x, dz = _rczA.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 2.6) return false; return (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / Math.max(1e-3, d) > .5; }
function drGo() { const D = DOOR.set, P = player, rec = RECS[charId]; if (!D || P.dr || P.rch || D.open || !rec || !rchBones(rec)) return false; D.panel.getWorldPosition(_rczA);
  const n = D.f.clone().negate(), stand = _rczA.clone().addScaledVector(n, .44).addScaledVector(D.r, -.17); stand.y = P.pos.y;   /* her right shoulder in line with the panel */
  P.dr = { ph: 'holster', t: 0, stand, yaw: Math.atan2(D.f.x, D.f.z), w: 0, lk: 0, fk: 0, hol0: HOL.on, clear: 9 }; HOL.on = true; try { sfxSet('ui', .3, 1.2, 1.3); } catch (e) {} return true; }
// the walk (rchPre's slot: 10 calls it after readInput) -- the stick driven, the verbs held off
rchPre = (pre => function (P, dt) { pre.apply(this, arguments); const R = P.dr; if (!R) return; input.jump = input.roll = input.swing = input.slide = input.slam = input.aiming = input.firing = input.fist = false;
  if (R.ph === 'walk') { const dx = R.stand.x - P.pos.x, dz = R.stand.z - P.pos.z, d = Math.hypot(dx, dz); if (d < .06) { input.move.set(0, 0); return; } const k = .6 * Math.min(1, d / .35 + .25), ux = dx / d, uz = dz / d; input.move.set((ux * camR.x + uz * camR.z) * k, (ux * camF.x + uz * camF.z) * k); }
  else input.move.set(0, 0); })(rchPre);
// ---- the beats
function drStep(dt) { const P = player, R = P.dr, D = DOOR.set; if (!R || !D) return; if (DOOR.freeze && DOOR.freeze.ph === R.ph) R.t = DOOR.freeze.t; else R.t += dt; HOL.on = true;
  const go = (ph) => { R.ph = ph; R.t = 0; };
  if (R.ph === 'holster') { R.lk = rchSm(R.t / .3); if (R.t > .3 && !(HDRAW.cur) || R.t > 1.2) go('walk'); }
  else if (R.ph === 'walk') { const d = Math.hypot(R.stand.x - P.pos.x, R.stand.z - P.pos.z); if (d < .07 || R.t > 6) { R.miss = +d.toFixed(2); R.yaw0 = P.yaw; go('turn'); } }
  else if (R.ph === 'turn') { const u = rchSm(R.t / .22); let a = R.yaw - R.yaw0; a = Math.atan2(Math.sin(a), Math.cos(a)); P.yaw = R.yaw0 + a * u; if (R.t >= .22) { P.yaw = R.yaw; go('raise'); } }
  else if (R.ph === 'raise') { P.yaw = R.yaw; R.w = rchSm(R.t / .45); R.fk = rchSm((R.t - .15) / .3); if (R.t >= .45) { go('palm'); try { sfxSet('imp_knock', .18, 1.6, 1.8); } catch (e) {} } }   /* contact: a soft tap */
  else if (R.ph === 'palm') { P.yaw = R.yaw; R.w = 1; R.fk = 1; if (R.t >= DOOR.palmT) { go('shake'); try { haptic(60); sfxSet('powerup', .3, 1.2, 1.3); } catch (e) {} D.pGlassM.emissive.setHex(0x1a9aa8); D.pGlassM.emissiveIntensity = 1.4; DOOR.ringM.color.copy(LEDC); } }
  else if (R.ph === 'shake') { P.yaw = R.yaw; const k = 1 - R.t / DOOR.shakeT; D.panel.position.x = D.panel.userData.x0 + Math.sin(R.t * 190) * .004 * k; D.panel.position.y = D.panel.userData.y0 + Math.sin(R.t * 233) * .003 * k; if (Math.floor(R.t * 30) !== Math.floor((R.t - dt) * 30)) try { haptic(8); } catch (e) {}
    if (R.t >= DOOR.shakeT) { D.panel.position.x = D.panel.userData.x0; D.panel.position.y = D.panel.userData.y0; go('trace'); try { sfxSet('rumble', .2, 1.4, 1.6); } catch (e) {} R.tick = 0; } }
  else if (R.ph === 'trace') { const u = Math.min(1, R.t / DOOR.traceT); R.w = 1 - rchSm((u - .35) / .45); R.fk = R.w; R.lk = 1 - u * .5;
    for (const q of D.segs) { const s = Math.max(0, Math.min(1, (u - q.t0) / Math.max(1e-3, q.t1 - q.t0))); q.m.visible = s > 0; q.m.scale.x = Math.max(1e-4, q.len * s); }
    const tk = Math.floor(u * 7); if (tk > R.tick) { R.tick = tk; drTick(tk); } if (u >= 1) { go('steam'); drHiss(DOOR.steamT + .35); } }
  else if (R.ph === 'steam') { R.w = 0; R.fk = 0; if (Math.floor(R.t * 40) !== Math.floor((R.t - dt) * 40)) drSteam(D); D.lineM.opacity = .95 + .05 * Math.sin(R.t * 40); if (R.t >= DOOR.steamT) { go('open'); try { sfxSet('rumble', .3, .8, .9); } catch (e) {} if (DOOR.gate) { const i = STATIC.indexOf(DOOR.gate); if (i >= 0) STATIC.splice(i, 1); } } }
  else if (R.ph === 'open') { const u = rchSm(R.t / DOOR.openT); for (const L of D.leaves) L.g.position.x = L.x0 + L.s * u * (D.DW / 2 - .04); if (R.t >= DOOR.openT) { try { sfxSet('clang', .28, .8, .9); } catch (e) {} D.open = { t: 0 };
      DOOR.stats.push({ standMiss: R.miss, clear: +(R.clear * 100).toFixed(1), palmErr: R.err != null ? +(R.err * 100).toFixed(1) : null, flat: R.flat != null ? +R.flat.toFixed(1) : null }); HOL.on = R.hol0; P.dr = null; } } }
function drSteam(D) { for (const L of D.leaves) for (const y of [.03, 2.47]) { const p = new THREE.Vector3(L.s * .15 + (Math.random() - .5) * .7, y, .08).applyMatrix4(D.G.matrixWorld), v = D.f.clone().negate().multiplyScalar(rand(.6, 1.5)).add(new THREE.Vector3(rand(-.4, .4), y < 1 ? rand(.1, .5) : rand(-.3, .2), 0));
  puff(p, v, rand(.6, 1.1), .12, .55, 0xeaf6ff, 0x8a96a8, false, .55, 2.2, y < 1 ? .6 : .3); } }
function drReset(D) { for (const L of D.leaves) L.g.position.x = L.x0; for (const q of D.segs) { q.m.visible = false; q.m.scale.x = 1e-4; } D.pGlassM.emissive.setHex(0x0a3a44); D.pGlassM.emissiveIntensity = .6; DOOR.ringM.color.copy(LEDC).multiplyScalar(.35); D.open = null; if (DOOR.gate && !STATIC.includes(DOOR.gate)) STATIC.push(DOOR.gate); try { sfxSet('rumble', .2, .9, 1); } catch (e) {} }
// ---- THE PALM (reachPose's slot: after the arm layers): head on the panel, the right hand flat on it
reachPose = (rp => function (dt) { rp.apply(this, arguments); const P = player, R = P.dr, D = DOOR.set; if (!R || !D || !model || selecting) return; const rec = RECS[charId], Bn = rec && rchBones(rec); if (!Bn) return; model.updateMatrixWorld(true);
  D.panel.updateWorldMatrix(true, false); const C = D.panel.getWorldPosition(new THREE.Vector3()), n = D.f.clone().negate(), up = new THREE.Vector3(0, 1, 0), fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), rt = new THREE.Vector3().crossVectors(fw, up).normalize();
  const surf = C.clone().addScaledVector(n, .05);   /* the glass face */
  if (R.lk > .005) { Bn.head.getWorldPosition(_rczE); const want = (R.ph === 'trace' || R.ph === 'steam' ? D.G.localToWorld(new THREE.Vector3(0, 1.4, 0)) : surf.clone()).sub(_rczE).normalize(); const qh = Bn.head.getWorldQuaternion(new THREE.Quaternion()), rq = rec.restMQ && rec.restMQ.get(Bn.head.name), mq = model.getWorldQuaternion(new THREE.Quaternion());
    const cur = fw.clone(); if (rq) { const Dq = mq.clone().invert().multiply(qh).multiply(rq.clone().invert()); cur.set(0, 0, 1).applyQuaternion(Dq).applyQuaternion(mq); } const ang = Math.min(cur.angleTo(want), 1.1); if (ang > .01) { const ax = new THREE.Vector3().crossVectors(cur, want).normalize(); rchRotW(Bn.neck || Bn.head, ax, ang * .4 * R.lk); rchRotW(Bn.head, ax, ang * .6 * R.lk); } }
  if (R.w < .002) return; const H = Bn.Right, w = R.w;
  /* the palm's frame: n out of the palm INTO the panel (-panel normal), x (the fingers) up, a little in toward the door */
  const nD = D.f.clone(), xD = up.clone().addScaledVector(rt, -.25).addScaledVector(nD, -nD.dot(up)).normalize(); const L = H.hand.getWorldPosition(_rczE).distanceTo(H.m1.getWorldPosition(_rczF)) || .08;
  const tgt = surf.clone().addScaledVector(xD, -.5 * L).addScaledVector(nD, -.022);   /* the wrist: half a hand below the palm's centre, the palm's thickness off the glass */
  const pole = rt.clone().multiplyScalar(.7).addScaledVector(up, -.7).normalize(); wrLimb(H.arm, H.fore, H.hand, tgt, pole, w);
  H.hand.getWorldPosition(_rczE); H.m1.getWorldPosition(_rczF); H.i1.getWorldPosition(_rczG); const p1 = H.p1.getWorldPosition(new THREE.Vector3()), x0 = _rczF.clone().sub(_rczE).normalize(), n0 = new THREE.Vector3().crossVectors(p1.sub(_rczG), x0).normalize(); n0.addScaledVector(x0, -n0.dot(x0)).normalize();
  const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x0, n0, new THREE.Vector3().crossVectors(x0, n0))), z1 = new THREE.Vector3().crossVectors(xD, nD), q1 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xD, nD, z1));
  const dw = new THREE.Quaternion().slerp(q1.multiply(q0.invert()), w), hw = H.hand.getWorldQuaternion(new THREE.Quaternion()).premultiply(dw), pq = H.hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); H.hand.quaternion.copy(pq.multiply(hw)).normalize(); H.hand.updateMatrixWorld(true);
  if (R.ph === 'palm') { R.err = H.hand.getWorldPosition(new THREE.Vector3()).distanceTo(tgt); H.hand.getWorldPosition(_rczE); H.m1.getWorldPosition(_rczF); R.flat = Math.abs(90 - _rczF.clone().sub(_rczE).normalize().angleTo(nD) * 57.3); }   /* flat = the fingers' angle off the panel plane */
  { const T = rchTorso(rec); if (T) { const el = H.fore.getWorldPosition(new THREE.Vector3()), hd = H.hand.getWorldPosition(new THREE.Vector3()); for (let i = 0; i <= 4; i++) R.clear = Math.min(R.clear, rchSkinD(T, el.clone().lerp(hd, i / 4))); } } })(reachPose);
// ---- THE FINGERS (rchFingers' slot: after the gun grip): straight into the panel's plane and SPREAD, the thumb out
rchFingers = (rf => function () { rf.apply(this, arguments); const P = player, R = P.dr, D = DOOR.set; if (!R || !D || R.fk < .01 || !model) return; const rec = RECS[charId], Bn = rec && rchBones(rec); if (!Bn) return; const H = Bn.Right;
  const nD = D.f.clone(); H.hand.getWorldPosition(_rczA); H.m1.getWorldPosition(_rczB); H.i1.getWorldPosition(_rczC); H.p1.getWorldPosition(_rczD); const xD = _rczB.clone().sub(_rczA); xD.addScaledVector(nD, -xD.dot(nD)).normalize();
  const th = _rczC.clone().sub(_rczD); th.addScaledVector(nD, -th.dot(nD)).addScaledVector(xD, -th.dot(xD)).normalize();   /* toward her thumb, in the panel's plane */
  const SP = { Index: .17, Middle: .04, Ring: -.08, Pinky: -.2 }, k = R.fk, sp = DOOR.spread;
  for (const chain of H.ch) { const name = chain[0].name.match(/Hand(Thumb|Index|Middle|Ring|Pinky)\d/), nm = name ? name[1] : null; if (!nm) continue;
    const a = nm === 'Thumb' ? 1.05 : SP[nm] * sp, dir = xD.clone().multiplyScalar(Math.cos(a)).addScaledVector(th, Math.sin(a)); if (nm === 'Thumb') dir.addScaledVector(nD, -.25).normalize();
    for (let j = 0; j < chain.length - 1; j++) wrAim(chain[j], chain[j + 1], dir, k); } })(rchFingers);
// ---- the frame tick: build, prompt + hold, the beats, the re-seal
update = (up => function (dt) { const r = up.apply(this, arguments); try { const P = player; if (DOOR.sb && !DOOR.built && model && !selecting) drBuild(); if (!DOOR.built || selecting) return r; const D = DOOR.set;
    if (D.panel.userData.x0 == null) { D.panel.userData.x0 = D.panel.position.x; D.panel.userData.y0 = D.panel.position.y; }
    if (DOOR.pad) { const Q = DOOR.pad; Q.hold -= dt; if ((Q.hold > 0 && P.pos.y < Q.Y - 1.5) || P.pos.y < Q.Y - 20) { P.pos.copy(Q.home); P.vel.set(0, 0, 0); P.safe = Q.home.clone(); P.grounded = true; } }
    if (P.dr) drStep(dt);
    else { const near = drNear(), Rp = pads.R, thumb = Rp.id !== null && !Rp.pend && Rp.trav < .35 && Rp.t0 > DOOR.armT, held = near && (thumb || keys.KeyG || LOAD.padHold);
      if (held) { DOOR.hold += dt; if (DOOR.hold >= DOOR.holdT) { DOOR.hold = 0; DOOR.armT = Rp.id !== null ? Rp.t0 : DOOR.armT; drGo(); } } else DOOR.hold = Math.max(0, DOOR.hold - dt * 4);
      if (near && !LOAD.near) { LOAD.hold = DOOR.hold / DOOR.holdT * LOAD.holdT; try { eqPromptTick({ sub: 'door' }); } catch (e) {} }
      D.pGlassM.emissiveIntensity = D.open ? D.pGlassM.emissiveIntensity : near ? .6 + .35 * Math.sin(clock * 5) : .6; }
    if (D.open && !P.dr) { D.open.t += dt; const c = D.G.position, inWay = Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 1.6; if (D.open.t > DOOR.resetT && !inWay) drReset(D); } } catch (e) { if (!DOOR.err++) console.warn('door', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.door = { DOOR, go: drGo, reset: () => DOOR.set && drReset(DOOR.set), freeze: (ph, t) => { DOOR.freeze = ph ? { ph, t } : null; }, stat: () => ({ cur: player.dr ? { ph: player.dr.ph, t: +player.dr.t.toFixed(2) } : null, stats: DOOR.stats }) };
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => DOOR[k], v => { DOOR[k] = Math.round(v * 100) / 100; drSave(); }, s, lo, hi, f), sec = v => (+v).toFixed(2) + ' s';
  st('DOOR: PALM HOLD', 'palmT', .1, .3, 3, sec); st('DOOR: LED TRACE', 'traceT', .1, .3, 3, sec); st('DOOR: OPEN', 'openT', .1, .3, 3, sec); st('DOOR: FINGER SPREAD', 'spread', .1, 0, 2, v => 'x' + (+v).toFixed(1)); }, 0);
