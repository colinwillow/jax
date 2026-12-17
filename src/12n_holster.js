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
const HDRAW = { on: true, drawT: .58, putT: .62, gPut: .6, aPut: .28, gDraw: .36, bDraw: .74, readyF: .3, readyU: .2, readyDn: .42, arc: .06, cur: null, gl: {}, n: 0, err: [], sb: /[?&]sb=holster\b/.test(location.search), built: false };
try { const s = JSON.parse(localStorage.getItem('jax.hdraw') || '{}'); for (const k of ['on', 'drawT', 'putT', 'arc']) if (s[k] != null) HDRAW[k] = s[k]; } catch (e) {}
function hdSave() { try { localStorage.setItem('jax.hdraw', JSON.stringify({ on: HDRAW.on, drawT: HDRAW.drawT, putT: HDRAW.putT, arc: HDRAW.arc })); } catch (e) {} }
const hdSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _hdM = new THREE.Matrix4(), _hdM2 = new THREE.Matrix4(), _hdM3 = new THREE.Matrix4(), _hdP = new THREE.Vector3(), _hdQ = new THREE.Quaternion(), _hdS = new THREE.Vector3(), _hdA = new THREE.Vector3(), _hdQ2 = new THREE.Quaternion();
/* (09 pistolDraw asks, every frame) where the pistol lives this frame: null = as before (no anim). Starts a put-away / draw when its place should change */
function hdrawHome(inHand, wr, rec) { const H = HDRAW; if (!H.on || !rec || !rec.holster || !wr || selecting || !model) { H.cur = null; return null; }
  const inNow = pisHome === wr, A = H.cur;
  if (inNow && !A && pistol.visible) { wr.updateWorldMatrix(true, false); pistol.updateWorldMatrix(true, false); (H.gl[charId] || (H.gl[charId] = new THREE.Matrix4())).copy(wr.matrixWorld).invert().multiply(pistol.matrixWorld); }   /* the gun's own offset in her hand, kept fresh */
  if (!A) { if (pisHome && (pisHome === wr || pisHome === rec.holster) && inNow !== inHand && H.gl[charId] && !player.kd) { H.cur = { dir: inHand ? 'draw' : 'put', t: 0, T: inHand ? H.drawT : H.putT, sw: false, rec, wr, err: null }; H.n++;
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
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => HDRAW[k], v => { HDRAW[k] = Math.round(v * 100) / 100; hdSave(); }, s, lo, hi, f);
  st('HOLSTER: DRAW TIME', 'drawT', .02, .2, 1.2, v => (+v).toFixed(2) + ' s'); st('HOLSTER: PUT AWAY TIME', 'putT', .02, .2, 1.2, v => (+v).toFixed(2) + ' s'); st('HOLSTER: ARC OUT', 'arc', .01, 0, .2, v => (+v * 100).toFixed(0) + ' cm'); }, 0);
