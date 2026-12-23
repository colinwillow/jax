// ================================================================ ARTICULATE INTERACTIONS 2: HOLSTER / DRAW (Colin: "a proper put-away and draw for her pistol on each
// hip ... hand to grip, the gun follows the hand to the holster, the holster takes it. The reverse for the draw. Quick, readable, no snapping").
// Until now the pistol JUMPED between her hand and the thigh mount (07 rec.holster, measured per rig on the thigh skin): HOL.on (the d-pad holster, the bike /
// jet / saber / reach put-away) re-parented it in one frame, and a swap's draw (09 pistolDraw) was a sine dip of the hand with the gun swapped half way.
// HDRAW: whenever the pistol's place changes (in hand <-> in the holster), the change PLAYS:
//   PUT AWAY  (HDRAW.putT s) the right hand carries the gun along a short outward arc down to the holster and turns it so the gun lands EXACTLY on the mount's
//             pose (the wanted hand = the mount x the gun's own offset in the hand, inverted) -- the holster takes it there (no jump), the hand lets go and
//             eases back to whatever the body is doing
//   DRAW      (HDRAW.drawT s) the hand goes down to the grip (the same exact pose), takes the gun, and the gun-hold pose eases in while the hand carries it up
// The arm is two-bone IK (07b wrLimb, the elbow out and back), the hand's turn slerped; a click as it seats, a whoosh + click on the draw. Every hero (the mount
// is measured on her own thigh). Dual pistols (both hips, one hand each, staggered) come in a later pass. The old swap dip stands down while this is on.
// Sandbox ?sb=holster (DEV PLACES: HOLSTER LAB): the clean pad, a HOLSTER / DRAW button (touch), d-pad DOWN on a pad. Perf PLAYER & MOVES: HOLSTER ANIM ON / OFF,
// HOLSTER: DRAW s / PUT AWAY s / ARC. Debug: JAX.hdraw = { HDRAW, toggle(), stat() }.
const HDRAW = { thrHold: .6, thrAfter: (() => { try { return localStorage.getItem('jax.thrpis') === 'SNAP' ? 'SNAP' : 'SPIN'; } catch (e) { return 'SPIN'; } })(), thrSpins: 0, on: true, drawT: .58, putT: .62, gPut: .6, aPut: .28, gDraw: .36, bDraw: .74, readyF: .3, readyU: .2, readyDn: .42, arc: .06, cur: null, gl: {}, n: 0, err: [], sb: /[?&]sb=holster\b/.test(location.search), built: false };
try { const s = JSON.parse(localStorage.getItem('jax.hdraw') || '{}'); for (const k of ['on', 'drawT', 'putT', 'arc']) if (s[k] != null) HDRAW[k] = s[k]; } catch (e) {}
function hdSave() { try { localStorage.setItem('jax.hdraw', JSON.stringify({ on: HDRAW.on, drawT: HDRAW.drawT, putT: HDRAW.putT, arc: HDRAW.arc })); } catch (e) {} }
const hdSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _hdM = new THREE.Matrix4(), _hdM2 = new THREE.Matrix4(), _hdM3 = new THREE.Matrix4(), _hdP = new THREE.Vector3(), _hdQ = new THREE.Quaternion(), _hdS = new THREE.Vector3(), _hdA = new THREE.Vector3(), _hdQ2 = new THREE.Quaternion();
/* (09 pistolDraw asks, every frame) where the pistol lives this frame: null = as before (no anim). Starts a put-away / draw when its place should change */
function hdrawHome(inHand, wr, rec) { const H = HDRAW; if (!H.on || !rec || !rec.holster || !wr || selecting || !model) { H.cur = null; return null; }
  const inNow = pisHome === wr, A = H.cur;
  /* (his: 'every grenade throw fires the put-away -- she spins the pistol and holsters it in the hand holding the bomb') a THROW never plays the put-away / draw:
     the gun just snaps to the hip for it and back after (the spin stays for real swaps). Held off while a throw is on + HDRAW.thrHold s after */
  let thr = false; try { thr = nadeQuick() || (typeof gb !== 'undefined' && !!gb && !!(gb.stick || gb.air)) || (weapon() === 'grenade' && nadeShown) || !!player.nadePend || uspGun() /* (12zzt) the suit-up pose */; } catch (e) {}
  /* (his: 'she could take the pistol out and spin it AFTER she throws') THROW PISTOL: SPIN AFTER (default) -- snapped away only while the bomb is in her hand; the moment
     it has left, the DRAW plays with the spin flourish (below). SNAP BACK -- held off HDRAW.thrHold s more: the gun just snaps back */
  if (thr) H.thrAt = clock; const hold = H.thrAfter === 'SPIN' ? thr : clock - (H.thrAt == null ? -9 : H.thrAt) < H.thrHold; if (hold) { if (A) { H.cur = null; H.thrSnaps = (H.thrSnaps || 0) + 1; } return null; }
  if (inNow && !A && pistol.visible) { wr.updateWorldMatrix(true, false); pistol.updateWorldMatrix(true, false); (H.gl[charId] || (H.gl[charId] = new THREE.Matrix4())).copy(wr.matrixWorld).invert().multiply(pistol.matrixWorld); }   /* the gun's own offset in her hand, kept fresh */
  if (!A) { if (pisHome && (pisHome === wr || pisHome === rec.holster) && inNow !== inHand && H.gl[charId] && !player.kd) { H.cur = { dir: inHand ? 'draw' : 'put', t: 0, T: inHand ? H.drawT : H.putT, sw: false, rec, wr, err: null }; H.n++;
      if (inHand && H.thrAfter === 'SPIN' && clock - (H.thrAt == null ? -9 : H.thrAt) < 1.2) { H.thrSpins++; try { gunTwirl(pistol, 3, H.drawT * .7, H.drawT * .45, 'z'); sfxSet('whoosh', .28, 1.35, 1.55); } catch (e) {} }   /* the draw back from a throw: with the spin */
      try { sfxSet(inHand ? 'whoosh' : 'ui', inHand ? .22 : .12, 1.4, 1.6); } catch (e) {} } else return null; }
  const C = H.cur; if (C.rec !== rec || C.wr !== wr) { H.cur = null; return null; }
  return C.dir === 'put' ? (C.sw ? rec.holster : wr) : (C.sw ? wr : rec.holster); }
/* (09 pistolDraw, after the gun is placed) the arm: IK onto the exact pose that puts the gun on the mount, along an arc, then the let-go */
function hdrawPose(right, fwd) { const H = HDRAW, C = H.cur; if (!C) return; const P = player, dt = P.dtLast || 1 / 60, rec = C.rec, wr = C.wr, hand = B.RightHand;
  if (!hand || !B.RightArm || !B.RightForeArm || !H.gl[charId]) { H.cur = null; return; }
  C.t = H.freeze != null ? H.freeze * C.T : C.t + dt; const u = Math.min(1, C.t / C.T), put = C.dir === 'put', g = put ? H.gPut : H.gDraw;
  /* the wanted hand: the gun's pose on the mount, times the gun's offset in the hand, inverted (and the hand -> grip-joint offset, if the joint is not the hand) */
  rec.holster.updateWorldMatrix(true, false); _hdM.compose(_hdA.set(0, 0, 0), PISTOL.glb ? _hdQ.copy(PISTOL.grip).invert() : _hdQ.identity(), _hdS.set(1, 1, 1)); const gunW = _hdM2.multiplyMatrices(rec.holster.matrixWorld, _hdM);
  hand.updateWorldMatrix(true, false); wr.updateWorldMatrix(true, false); const offI = (wr === hand ? new THREE.Matrix4() : hand.matrixWorld.clone().invert().multiply(wr.matrixWorld)).invert(), glI = _hdM3.copy(H.gl[charId]).invert();
  const Hp = new THREE.Vector3(), Hq = new THREE.Quaternion(); gunW.clone().multiply(glI).multiply(offI).decompose(Hp, Hq, _hdS);
  /* LOW READY: the gun out in front of her hip, barrel forward and HDRAW.readyDn down -- the beat that makes the move read (the relaxed pistol hangs by the thigh) */
  const up = new THREE.Vector3(0, 1, 0), hp0 = rec.holster.getWorldPosition(new THREE.Vector3()), bd = fwd.clone().multiplyScalar(Math.cos(H.readyDn)).addScaledVector(up, -Math.sin(H.readyDn)).normalize();
  const X = bd.clone().negate(), Y = up.clone().addScaledVector(X, -up.dot(X)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y), rq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const rp = hp0.clone().addScaledVector(fwd, H.readyF).addScaledVector(up, H.readyU).addScaledVector(right, -.03); const Rp = new THREE.Vector3(), Rq = new THREE.Quaternion(); new THREE.Matrix4().compose(rp, rq, new THREE.Vector3(1, 1, 1)).multiply(glI).multiply(offI).decompose(Rp, Rq, _hdS);   /* (the GUN's pose: barrel = its -X, as authored on the joint; then through its offset in the hand) */
  const Np = hand.getWorldPosition(new THREE.Vector3()), Nq = hand.getWorldQuaternion(new THREE.Quaternion());
  /* the segments: PUT  relaxed -> ready -> HOLSTER (the seat at g) -> relaxed;  DRAW  relaxed -> HOLSTER (the take at g) -> ready -> relaxed */
  const segs = put ? [[0, H.aPut, Np, Nq, Rp, Rq, 0], [H.aPut, g, Rp, Rq, Hp, Hq, 1], [g, 1, Hp, Hq, Np, Nq, -1]] : [[0, g, Np, Nq, Hp, Hq, 1], [g, H.bDraw, Hp, Hq, Rp, Rq, -1], [H.bDraw, 1, Rp, Rq, Np, Nq, 0]];
  let S = segs[segs.length - 1]; for (const q of segs) if (u <= q[1]) { S = q; break; } const sl = hdSm((u - S[0]) / Math.max(1e-3, S[1] - S[0]));
  const tgt = S[2].clone().lerp(S[4], sl), tq = S[3].clone().slerp(S[5], sl); let e = S[6] === 1 ? sl : S[6] === -1 ? 1 - sl : 0;   /* e: how close the hand is to the holster pose */
  if (S[6]) tgt.addScaledVector(right, H.arc * Math.sin(Math.PI * sl)).addScaledVector(fwd, H.arc * .4 * Math.sin(Math.PI * sl));   /* the thigh legs of the move arc out, never through her leg */
  const pole = right.clone().multiplyScalar(.8).addScaledVector(fwd, -.6).add(new THREE.Vector3(0, .15, 0)).normalize(); wrLimb(B.RightArm, B.RightForeArm, hand, tgt, pole, 1);
  { const pq = hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); hand.quaternion.copy(pq.multiply(tq)); hand.updateMatrixWorld(true); } _hdP.copy(Hp);
  if (!C.sw && u >= g) { C.sw = true; pistol.updateWorldMatrix(true, false); C.gw = pistol.matrixWorld.clone();   /* the draw: the gun's pose in the holster at the take -- it leaves from exactly here */ C.err = +(hand.getWorldPosition(new THREE.Vector3()).distanceTo(_hdP) * 100).toFixed(1); H.err.push({ dir: C.dir, cm: C.err }); if (H.err.length > 20) H.err.shift();
    try { sfxSet('clang', C.dir === 'put' ? .2 : .16, 1.7, 1.9); haptic(C.dir === 'put' ? 14 : 8); } catch (e2) {} }   /* the seat / the take */
  /* the gun in the HAND blends its offset onto the cached one through the hand-off (the live grip is built off her fingers, which are open / closing here): exact at the seat / the take */
  if (pistol.parent === wr) { let gl = H.gl[charId]; if (C.dir === 'draw' && C.sw && C.gw) { if (!C.l0) { wr.updateWorldMatrix(true, false); C.l0 = wr.matrixWorld.clone().invert().multiply(C.gw); } gl = C.l0; } gl.decompose(_hdA, _hdQ, _hdS); const k = e; pistol.position.lerp(_hdA, k); pistol.quaternion.slerp(_hdQ, k); pistol.scale.lerp(_hdS, k); pistol.updateMatrixWorld(true); }
  { pistol.updateWorldMatrix(true, true); const gp = pistol.getWorldPosition(new THREE.Vector3()); (C.tr || (C.tr = [])).push([+gp.x.toFixed(3), +gp.y.toFixed(3), +gp.z.toFixed(3), C.sw ? 1 : 0, pistol.parent === wr ? 'H' : 'S']); H.lastTr = C.tr; }
  if (u >= 1) H.cur = null; }
// ---- the sandbox: the clean pad (no shelf), the pistol out, a HOLSTER / DRAW button
function hdBuild() { HDRAW.built = true; const P = player; const Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 60, S = 22, T = 1;
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 4, S / 4); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: tex, roughness: .7, metalness: .35 })); pad.position.set(P.pos.x, Y - T / 2, P.pos.z); pad.receiveShadow = true; scene.add(pad);
  STATIC.push({ min: new THREE.Vector3(P.pos.x - S / 2, Y - T, P.pos.z - S / 2), max: new THREE.Vector3(P.pos.x + S / 2, Y, P.pos.z + S / 2), m: pad, surf: 'metal' });
  P.pos.y = Y + .2; P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; HDRAW.pad = { Y, home: P.pos.clone(), yaw: P.yaw, hold: 3 };
  try { const i = WEAPONS.indexOf('pistol'); if (i >= 0) setWeapon(i); HOL.on = false; } catch (e) {}
  const b = document.createElement('button'); b.id = 'hdbtn'; b.textContent = 'HOLSTER'; b.style.cssText = 'position:fixed;right:18px;top:40%;z-index:40;padding:14px 18px;font:800 14px system-ui;letter-spacing:.1em;color:#0b0b12;background:#ffc23a;border:0;border-radius:12px;box-shadow:0 3px 0 #a87a10';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hdToggle(); }); document.body.appendChild(b); HDRAW.btn = b;
  try { lootToast('HOLSTER LAB: HOLSTER / DRAW (button, or d-pad down)', 0x9af0ff); } catch (e) {} }
function hdToggle() { HOL.on = !HOL.on; if (HDRAW.btn) HDRAW.btn.textContent = HOL.on ? 'DRAW' : 'HOLSTER'; }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (HDRAW.sb && !HDRAW.built && model && !selecting) hdBuild();
    if (HDRAW.pad && !selecting) { const D = HDRAW.pad, P = player; D.hold -= dt; if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 20) { P.pos.copy(D.home); P.vel.set(0, 0, 0); P.safe = D.home.clone(); P.grounded = true; } }
    if (HDRAW.btn) { const t = HOL.on ? 'DRAW' : 'HOLSTER'; if (HDRAW.btn.textContent !== t) HDRAW.btn.textContent = t; HDRAW.btn.style.display = selecting ? 'none' : ''; } } catch (e) { if (!HDRAW.e2++) console.warn('holster lab', e); } return r; })(update);
HDRAW.e2 = 0;
setTimeout(() => { if (window.JAX) window.JAX.hdraw = { HDRAW, toggle: hdToggle, tr: () => HDRAW.lastTr, freeze: u => { HDRAW.freeze = u; }, stat: () => ({ cur: HDRAW.cur ? { dir: HDRAW.cur.dir, t: +HDRAW.cur.t.toFixed(2), sw: HDRAW.cur.sw } : null, n: HDRAW.n, err: HDRAW.err, hol: HOL.on, inHand: pisHome === handBone() }) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HOLSTER ANIM: ' + (HDRAW.on ? 'ON (put away / draw play: the hand takes the gun to the thigh and back)' : 'OFF (old: the gun jumps)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HDRAW.on = !HDRAW.on; hdSave(); l(); }); perfRow('PLAYER & MOVES', b);
  const b2 = document.createElement('button'), l2 = () => b2.textContent = 'THROW PISTOL: ' + (HDRAW.thrAfter === 'SPIN' ? 'SPIN AFTER (snaps to the hip for the throw, drawn back with the spin)' : 'SNAP BACK (to the hip and back, no anim)'); l2();
  b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HDRAW.thrAfter = HDRAW.thrAfter === 'SPIN' ? 'SNAP' : 'SPIN'; try { localStorage.setItem('jax.thrpis', HDRAW.thrAfter); } catch (er) {} l2(); }); perfRow('PLAYER & MOVES', b2);
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => HDRAW[k], v => { HDRAW[k] = Math.round(v * 100) / 100; hdSave(); }, s, lo, hi, f);
  st('HOLSTER: DRAW TIME', 'drawT', .02, .2, 1.2, v => (+v).toFixed(2) + ' s'); st('HOLSTER: PUT AWAY TIME', 'putT', .02, .2, 1.2, v => (+v).toFixed(2) + ' s'); st('HOLSTER: ARC OUT', 'arc', .01, 0, .2, v => (+v * 100).toFixed(0) + ' cm'); }, 0);
// ---------------------------------------------------------------- DUAL PISTOLS: BOTH HIPS (the left gun -- 09's reflected copy, pistolL -- on its own LEFT thigh mount, 07 rec.holsterLM:
// the right mount's mirror image). Holstered with the dual in her kit, the left gun sits seated there (it used to vanish); a put-away / draw of the dual plays on the LEFT hand
// too, the same beats as the right (relaxed -> low ready -> the mount, exact; the reverse for the draw), HDL.stag s BEHIND the right hand -- one hand each, staggered.
const HDL = { st: null, cur: null, gl: {}, stag: .12, err: [] };
const _hlM = new THREE.Matrix4(), _hlA = new THREE.Vector3(), _hlQ = new THREE.Quaternion(), _hlS = new THREE.Vector3();
function hdlMountM() { return _hlM.compose(_hlA.set(0, 0, 0), PISTOL.glb ? _hlQ.copy(PISTOL.grip).invert() : _hlQ.identity(), _hlS.set(1, 1, 1)); }
function hdlPlace(M) { pistolL.matrix.copy(M); pistolL.matrixWorld.copy(M); pistolL.visible = true; for (const c of pistolL.children) c.updateMatrixWorld(true); }
function hdLeft(right, fwd) { const H = HDRAW, L = HDL, rec = RECS[charId], LH = B.LeftHand; if (!H.on || selecting || !model || !rec || !rec.upL || !rec.holsterLM || !LH || !B.LeftArm || !B.LeftForeArm || !pistolL.children.length) { L.cur = null; L.st = null; return; }
  const want = weapon() === 'dual', owned = (typeof WEAPONS !== 'undefined' && WEAPONS[wpn] === 'dual') || (typeof LOAD !== 'undefined' && LOAD.slots && LOAD.slots.includes('dual'));
  rec.upL.updateWorldMatrix(true, false); const GLh = rec.upL.matrixWorld.clone().multiply(rec.holsterLM).multiply(hdlMountM()); LH.updateWorldMatrix(true, false);
  if (!L.cur) { if (L.st === null) L.st = want ? 'hand' : 'hol';
    if (want && L.st === 'hand') { if (pistolL.visible) (L.gl[charId] || (L.gl[charId] = new THREE.Matrix4())).copy(LH.matrixWorld).invert().multiply(pistolL.matrix); return; }   /* drawn: 09 places it; its offset in her hand kept fresh */
    if (!want && L.st === 'hol') { if (owned) hdlPlace(GLh); return; }   /* holstered: seated on the left mount */
    if (!L.gl[charId]) { L.st = want ? 'hand' : 'hol'; return; }   /* never seen in her hand: no offset to aim with -- as before */
    L.cur = { dir: want ? 'draw' : 'put', t: -L.stag, T: want ? H.drawT : H.putT, sw: false }; }
  const C = L.cur, P = player, dt = P.dtLast || 1 / 60; C.t = H.freeze != null ? H.freeze * C.T - L.stag * .5 : C.t + dt; const gl = L.gl[charId], glI = gl.clone().invert(), put = C.dir === 'put';
  if (C.t < 0) { hdlPlace(put ? LH.matrixWorld.clone().multiply(gl) : GLh); return; }   /* the beat behind the right hand: still where it was */
  const u = Math.min(1, C.t / C.T), g = put ? H.gPut : H.gDraw;
  const Hp = new THREE.Vector3(), Hq = new THREE.Quaternion(); GLh.clone().multiply(glI).decompose(Hp, Hq, _hlS);
  /* the LOW READY: the right hand's ready pose, mirrored across her centre plane */
  const up = new THREE.Vector3(0, 1, 0), hpR = rec.holster.getWorldPosition(new THREE.Vector3()), bd = fwd.clone().multiplyScalar(Math.cos(H.readyDn)).addScaledVector(up, -Math.sin(H.readyDn)).normalize();
  const X = bd.clone().negate(), Y = up.clone().addScaledVector(X, -up.dot(X)).normalize(), Z = new THREE.Vector3().crossVectors(X, Y), rq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const GRr = new THREE.Matrix4().compose(hpR.addScaledVector(fwd, H.readyF).addScaledVector(up, H.readyU).addScaledVector(right, -.03), rq, new THREE.Vector3(1, 1, 1));
  const mw = model.matrixWorld, Mir = mw.clone().multiply(new THREE.Matrix4().makeScale(-1, 1, 1)).multiply(mw.clone().invert()), Rp = new THREE.Vector3(), Rq = new THREE.Quaternion(); Mir.multiply(GRr).multiply(glI).decompose(Rp, Rq, _hlS);
  const Np = LH.getWorldPosition(new THREE.Vector3()), Nq = LH.getWorldQuaternion(new THREE.Quaternion());
  const segs = put ? [[0, H.aPut, Np, Nq, Rp, Rq, 0], [H.aPut, g, Rp, Rq, Hp, Hq, 1], [g, 1, Hp, Hq, Np, Nq, -1]] : [[0, g, Np, Nq, Hp, Hq, 1], [g, H.bDraw, Hp, Hq, Rp, Rq, -1], [H.bDraw, 1, Rp, Rq, Np, Nq, 0]];
  let S = segs[segs.length - 1]; for (const q of segs) if (u <= q[1]) { S = q; break; } const sl = hdSm((u - S[0]) / Math.max(1e-3, S[1] - S[0]));
  const tgt = S[2].clone().lerp(S[4], sl), tq = S[3].clone().slerp(S[5], sl), e = S[6] === 1 ? sl : S[6] === -1 ? 1 - sl : 0;
  if (S[6]) tgt.addScaledVector(right, -H.arc * Math.sin(Math.PI * sl)).addScaledVector(fwd, H.arc * .4 * Math.sin(Math.PI * sl));   /* out to HER LEFT round the thigh */
  const pole = right.clone().multiplyScalar(-.8).addScaledVector(fwd, -.6).add(new THREE.Vector3(0, .15, 0)).normalize(); wrLimb(B.LeftArm, B.LeftForeArm, LH, tgt, pole, 1);
  { const pq = LH.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); LH.quaternion.copy(pq.multiply(tq)); LH.updateMatrixWorld(true); }
  if (!C.sw && u >= g) { C.sw = true; C.take = LH.matrixWorld.clone().invert().multiply(GLh); L.err.push({ dir: C.dir, cm: +(LH.getWorldPosition(new THREE.Vector3()).distanceTo(Hp) * 100).toFixed(1), gunVsMount: +(new THREE.Vector3().setFromMatrixPosition(LH.matrixWorld.clone().multiply(gl)).distanceTo(new THREE.Vector3().setFromMatrixPosition(GLh)) * 100).toFixed(1), prevGun: C.tr && C.tr.length ? +(new THREE.Vector3(...C.tr[C.tr.length - 1].slice(0, 3)).distanceTo(new THREE.Vector3().setFromMatrixPosition(GLh)) * 100).toFixed(1) : null }); if (L.err.length > 20) L.err.shift();
    try { sfxSet('clang', put ? .18 : .14, 1.75, 1.95); haptic(put ? 12 : 7); } catch (e2) {} }
  const inHand = put ? !C.sw : C.sw;
  const lerpM = (A, Bm, k) => { const a = new THREE.Vector3(), aq = new THREE.Quaternion(), as = new THREE.Vector3(), b = new THREE.Vector3(), bq = new THREE.Quaternion(), bs = new THREE.Vector3(); A.decompose(a, aq, as); Bm.decompose(b, bq, bs); return new THREE.Matrix4().compose(a.lerp(b, k), aq.slerp(bq, k), as.lerp(bs, k)); };
  if (inHand && put) { hdlPlace(LH.matrixWorld.clone().multiply(lerpM(gl, LH.matrixWorld.clone().invert().multiply(GLh), e))); }   /* the put: its offset in the hand closes onto the mount's exact pose as the hand arrives */
  else if (inHand) { let off = gl; if (!put && C.take) { const a = new THREE.Vector3(), aq = new THREE.Quaternion(), as = new THREE.Vector3(), b = new THREE.Vector3(), bq = new THREE.Quaternion(), bs = new THREE.Vector3(); C.take.decompose(a, aq, as); gl.decompose(b, bq, bs); const k = 1 - e; off = new THREE.Matrix4().compose(a.lerp(b, k), aq.slerp(bq, k), as.lerp(bs, k)); }   /* the draw: from exactly its holster pose to its grip */
    hdlPlace(LH.matrixWorld.clone().multiply(off)); } else hdlPlace(GLh);
  { const gp = new THREE.Vector3().setFromMatrixPosition(pistolL.matrix); (C.tr || (C.tr = [])).push([+gp.x.toFixed(3), +gp.y.toFixed(3), +gp.z.toFixed(3), C.sw ? 1 : 0, inHand ? 'H' : 'S']); L.lastTr = C.tr; }
  if (u >= 1) { L.st = put ? 'hol' : 'hand'; L.cur = null; } }
setTimeout(() => { if (window.JAX && window.JAX.hdraw) Object.assign(window.JAX.hdraw, { weap: n => { const i = WEAPONS.indexOf(n); if (i >= 0) setWeapon(i); return i; }, HDL, trL: () => HDL.lastTr, statL: () => ({ st: HDL.st, cur: HDL.cur ? { dir: HDL.cur.dir, t: +HDL.cur.t.toFixed(2) } : null, err: HDL.err }) }); }, 0);
