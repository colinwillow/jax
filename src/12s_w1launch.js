// ================================================================ WORLD 1, PIECE 4 (a): THE LAUNCHER, `LCH` (docs/WORLD1_BEATS.md: LAUNCH PADS FEEL LIKE
// MARIO'S CANNON -- "hit a launcher and it fires her through the air on a big arc, arms out like a squirrel suit, a dynamic camera; she can steer a little and
// spin herself in the air; her velocity carries her to the next piece and she lands INTO its gravity (cube / sphere / Sector 02). A flight, not a teleport.")
// ONE reusable piece, used at the tower top, the cube, the sphere and the exit pad: lchMake(o) builds one (its look + its trigger) in WORLD coords (the pads
// builder 12s_w1pads turns a placement row in the sector's frame into those). Nothing here is World-1 specific.
//  * THE PATH: a cubic Bezier P0..P3 (world). 'arc' (the cannon): a ballistic arc -- the quadratic through an apex at `apex` m over the higher end, run at
//    LINEAR time, so it IS a parabola under one constant gravity LCH.g (a real throw, solved, no rails feel). 'lift' (the exit's 245 m launch, spec 4): straight
//    up the pad's beam, over the top, down onto the target pad, eased (~7-8 s, scripted).
//  * STEER: the stick (camera-relative; the flight camera sits behind her) slides an OFFSET across the path (eased in over the first 30 %, capped at
//    o.steerR m), so she can steer a little and still lands where it was aimed. SPIN: a jump tap = a barrel roll about her long axis (the stick's side picks
//    the way). Stick sideways also banks her.
//  * THE HAND-OVER: an 'orb' target (a GF.orb body index) ends the flight the frame that body CAPTURES her (00b gravOrbit's own rule: ~8 m off its skin) --
//    her velocity is handed to the normal physics and the orbit code turns her frame onto it (parallel transport): she lands INTO its gravity. A point target
//    ends at the point (her own landing takes over). Anything solid in her way also ends it (the normal collisions then).
//  * HER POSE (at render, after every other pose writer, like 05za's skydive): her own air clip, pitched about her HIPS so her body lies along the flight
//    (head first up the launch, belly down over the top), rolled by the spin + the bank, ARMS + LEGS spread (the squirrel suit: each bone turned toward a
//    direction in her body frame, blended by the flight weight). The camera (at render): behind + above her along the flight, looking ahead and, late, at the
//    landing; a FOV rush with speed. SPEED LINES: one merged mesh of thin streaks round her (a vertex shader moves them; no cards, no discs). WIND: a
//    filtered-noise loop by speed + the launch's thump + whoosh, a whoosh at the hand-over.
// Runs from 10 update: lchPre (after gravTick: the trigger, the stick read + eaten) and lchPost (after her move: the flight writes her position + velocity,
// in her LOCAL frame when a gravity body owns her). Perf panel (MOVES): LAUNCH CAM / LINES / ARMS / STEER switches + the last flight's numbers.
const LCH = { list: [], F: null, g: 18, frame: 0, poseF: -1, err: null, last: null, cw: 0, dt: 1 / 60,
  sw: { cam: true, lines: true, arms: true, steer: true, mel: true }, cp: new THREE.Vector3(), cl: new THREE.Vector3(), hasC: false };
for (const k of Object.keys(LCH.sw)) try { const v = localStorage.getItem('jax.lch.' + k); if (v === '0') LCH.sw[k] = false; } catch (e) {}
const _lnchA = new THREE.Vector3(), _lnchB = new THREE.Vector3(), _lnchC = new THREE.Vector3(), _lnchD = new THREE.Vector3(), _lnchE = new THREE.Vector3(), _lnchQ = new THREE.Quaternion(), _lnchQ2 = new THREE.Quaternion(), _lnchM = new THREE.Matrix4();
const _lnchF = new THREE.Vector3(), _lnchQI = new THREE.Quaternion(), _lnchQ3 = new THREE.Quaternion(), _lnchQ4 = new THREE.Quaternion();
const _lnchY = new THREE.Vector3(0, 1, 0), _lnchZ = new THREE.Vector3(0, 0, 1), _lnchX = new THREE.Vector3(1, 0, 0);
function lchMats() { if (LCH.M) return LCH.M;
  LCH.M = { body: new THREE.MeshStandardMaterial({ color: 0x3a3546, roughness: .55, metalness: .6 }), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .5, 1.75), toneMapped: false }),
    dead: new THREE.MeshStandardMaterial({ color: 0x24212c, roughness: .7, metalness: .5 }) };
  LCH.M.body.name = 'launcher body'; LCH.M.lit.name = 'launcher lit'; return LCH.M; }
// ---- THE PIECE: o = { id, p: Vector3 (the pad centre, world), up: Vector3 (the surface normal it sits on), to: { p: Vector3, orb?: body index }, apex (m),
//   path: 'arc' | 'lift', H (lift: its top over the pad), T (lift: s), steerR (m), r (trigger radius), live (false = dead until lchLive), parent (Object3D) }
function lchMake(o) { const M = lchMats(), L = Object.assign({ apex: 16, path: 'arc', steerR: 6, steerV: 5.5, landR: 4, r: 1.9, live: true, cd: 0, n: 0, vGlide: 30, vLand: 22, vCap: 48 }, o);
  L.up = (o.up || _lnchY).clone().normalize(); L.p = o.p.clone(); L.to = { p: o.to.p.clone(), orb: o.to.orb ?? null };
  const g = new THREE.Group(); g.position.copy(L.p); g.quaternion.setFromUnitVectors(_lnchY, L.up); (o.parent || scene).add(g); L.g = g;
  // the aim, in the pad's own frame (y = up): the throw's first heading across the surface
  const aim = _lnchA.copy(L.to.p).sub(L.p).applyQuaternion(_lnchQ.copy(g.quaternion).invert()); aim.y = 0; if (aim.lengthSq() < 1e-4) aim.set(0, 0, 1); aim.normalize(); L.yaw = Math.atan2(aim.x, aim.z);
  // BLOCKOUT look (pass 1): a six-sided base with a bevelled rim, a CANNON COLLAR -- a short open barrel tipped along the throw on two cheek plates -- and the
  // lit parts: the muzzle ring, the throat ring, chevrons on the deck pointing the way (one merged mesh per material = 2 draws)
  const B = [], Lt = [], put = (geo, list, m4) => { geo.applyMatrix4(m4); list.push(geo); };
  const R = new THREE.Matrix4().makeRotationY(L.yaw), m = new THREE.Matrix4();
  put(new THREE.CylinderGeometry(2.7, 3.1, .5, 6).translate(0, .25, 0), B, R); put(new THREE.CylinderGeometry(2.35, 2.7, .14, 6).translate(0, .57, 0), B, R);
  const tilt = L.path === 'lift' ? 0 : .62, bar = new THREE.Matrix4().makeRotationX(tilt).premultiply(R);   /* the barrel leans along the throw (the lift: straight up) */
  put(new THREE.CylinderGeometry(1.55, 1.75, 1.3, 12, 1, true).translate(0, 1.55, 0), B, m.copy(bar));
  put(new THREE.TorusGeometry(1.62, .13, 6, 18).rotateX(Math.PI / 2).translate(0, 2.2, 0), Lt, m.copy(bar));
  put(new THREE.TorusGeometry(1.7, .09, 6, 18).rotateX(Math.PI / 2).translate(0, .95, 0), Lt, m.copy(bar));
  for (const s of [-1, 1]) { put(new THREE.BoxGeometry(.3, 1.7, 1.5).translate(s * 1.95, 1.2, 0), B, m.copy(R)); put(new THREE.BoxGeometry(.32, .08, 1.2).translate(s * 1.95, 2.08, 0), Lt, m.copy(R)); }
  for (const k of [0, 1, 2]) for (const s of [-1, 1]) { const c = new THREE.BoxGeometry(.85, .05, .18); c.translate(s * .32, 0, 0); c.rotateY(-s * .62); c.translate(0, .66, 2.6 + k * .55); put(c, Lt, m.copy(R)); }
  if (o.look === false) { B.forEach(q => q.dispose()); Lt.forEach(q => q.dispose()); L.tris = 0; L.mBody = L.mLit = null; LCH.list.push(L); return L; }   /* (a host draws the launcher itself: the exit saucer's well) */
  L.mBody = new THREE.Mesh(mergeGeometries(B), M.body); L.mLit = new THREE.Mesh(mergeGeometries(Lt), L.live ? M.lit : M.dead); L.mBody.castShadow = true; g.add(L.mBody, L.mLit);
  L.mBody.name = 'launcher ' + (L.id || ''); L.mLit.name = 'launcher lit ' + (L.id || '');
  L.tris = (B.concat(Lt)).reduce((s, q) => s + (q.index ? q.index.count : q.attributes.position.count) / 3, 0);
  try { warmObj(g); } catch (e) {} LCH.list.push(L); return L; }
function lchLive(L, on) { L.live = !!on; if (L.mLit) L.mLit.material = on ? lchMats().lit : lchMats().dead; }
function lchDispose(L) { const i = LCH.list.indexOf(L); if (i >= 0) LCH.list.splice(i, 1); if (L.g.parent) L.g.parent.remove(L.g); if (L.mBody) { L.mBody.geometry.dispose(); L.mLit.geometry.dispose(); } }
// ---- THE PATH
function lchBez(F, s, out) { if (F.at) return F.at(s, out); const u = 1 - s; return out.set(0, 0, 0).addScaledVector(F.P0, u * u * u).addScaledVector(F.P1, 3 * u * u * s).addScaledVector(F.P2, 3 * u * s * s).addScaledVector(F.P3, s * s * s); }
function lchBezD(F, s, out) { if (F.at) { const a = Math.max(0, Math.min(.99, s - .005)); F.at(a + .01, out); return out.sub(F.at(a, _lnchD)).multiplyScalar(100); } const u = 1 - s; return out.set(0, 0, 0).addScaledVector(_lnchD.subVectors(F.P1, F.P0), 3 * u * u).addScaledVector(_lnchD.subVectors(F.P2, F.P1), 6 * u * s).addScaledVector(_lnchD.subVectors(F.P3, F.P2), 3 * s * s); }
// her time -> the curve's parameter s and ds/dt
function lchS(F, t) { const u = Math.min(1, t / F.T); if (F.kind === 'arc') return [u, 1 / F.T]; if (F.at) return [F.when(u), 1 / F.T];   /* (12zzzzzz_herjumps: the road pads' own arc) */
  const e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, de = u < .5 ? 12 * u * u : 3 * Math.pow(-2 * u + 2, 2);   /* the lift: an ease-in-out (cubic) */
  const k = .35, s = (1 - k) * e + k * u; return [s, ((1 - k) * de + k) / F.T]; }   /* + a linear share: it never starts from a dead stop */
// plan a flight from a to b (world). arc: the apex over the higher end along U (world up); the quadratic's control solved for that peak; T from LCH.g
function lchPlan(L, a, b) { const F = { L, kind: L.path, P0: a.clone(), P3: b.clone(), P1: new THREE.Vector3(), P2: new THREE.Vector3(), U: _lnchY.clone() };
  if (F.kind === 'arc') { const ya = a.y, yb = b.y, H = Math.max(ya, yb) + Math.max(2, L.apex), c = H + Math.sqrt(Math.max(0, (H - ya) * (H - yb)));
    const C = _lnchA.set((a.x + b.x) / 2, c, (a.z + b.z) / 2); F.P1.copy(a).lerp(C, 2 / 3); F.P2.copy(b).lerp(C, 2 / 3); F.T = Math.sqrt(2 * (2 * c - ya - yb) / LCH.g); F.H = H;
    /* (2291 fix, the sphere's return socket) a launcher on a TILTED surface leaves along its own up first: the first control point is pushed out along the
       surface normal, so the arc never cuts back through the body it stands on */
    if (L.up.y < .9) { const k = Math.max(10, F.P1.distanceTo(a)); F.P1.copy(a).addScaledVector(L.up, k); } }
  else { const H = L.H || 245, top = a.y + H; F.P1.set(a.x, a.y + H * 1.05, a.z); F.P2.set(b.x + (a.x - b.x) * .18, top + 26, b.z + (a.z - b.z) * .18); F.T = L.T || 7.5; F.H = top; }
  return F; }
// ---- FIRE
function lchWorldPos(P, out) { return GF.local && typeof gfW === 'function' ? gfW(P.pos, out) : out.copy(P.pos); }
function lchFire(L, P) { const F = lchPlan(L, _lnchB.copy(L.p).addScaledVector(L.up, .9), L.to.p); LCH.F = F; Object.assign(F, { t: 0, ph: 'fly', s: new THREE.Vector3(), sv: new THREE.Vector3(), mx: 0, my: 0,
    tap: false, sp: 0, spin: 0, spinT: -1, spinDir: 1, bank: 0, wk: 0, pW: new THREE.Vector3().copy(F.P0), vW: new THREE.Vector3(), out: 0, why: '', vMax: 0, hMax: -1e9, t0: performance.now() });
  L.n++; L.cd = performance.now() + 1200; LCH.cw = LCH.cw || 0; LCH.hasC = false; lchHook();
  try { sfxSet('launch', .8, .85, .95); sfxSet('whoosh', .7, .6, .7); } catch (e) {} try { shk('misc', .22); } catch (e) {}
  for (let q = 0; q < 16; q++) try { const d = _lnchC.set(rand(-1, 1), 0, rand(-1, 1)).applyQuaternion(L.g.quaternion); puff(L.p.clone().addScaledVector(L.up, .7).addScaledVector(d, 1.2), d.multiplyScalar(rand(2, 5)).addScaledVector(L.up, rand(2, 6)), rand(.3, .55), .12, .5, 0xffe6f6, 0xff58c0, true, 1, 1.5); } catch (e) {}
  return F; }
// ---- per frame, before her move: the trigger; in flight: the stick read, then eaten (nothing else moves her)
function lchPre(P, dt) { LCH.frame++; LCH.dt = dt; const F = LCH.F; if (typeof ulsPre === 'function') ulsPre(P, dt);   /* (12s_uplaunch: the steerable up-launch, the same slot) */
  if (LCH.snap) { const L = LCH.snap; LCH.snap = null; if (GF.local) gfL(_lnchA.copy(L.p).addScaledVector(L.up, .05), P.pos); else P.pos.copy(L.p).addScaledVector(L.up, .05); P.vel.set(0, 0, 0); return; }   /* (debug: JAX.w1p.snap) */
  if (!F) { if (!LCH.list.length || !P.grounded || P.kd || selecting) return; const W = lchWorldPos(P, _lnchE), now = performance.now();
    let on = null; for (const L of LCH.list) { if (!L.live || now < L.cd) continue; _lnchA.subVectors(W, L.p); const h = _lnchA.dot(L.up); if (h < -.4 || h > 1.6) continue; _lnchA.addScaledVector(L.up, -h); if (_lnchA.length() < L.r) { on = L; break; } }
    /* (2291) a flight that LANDS on a launcher never fires it again by itself (the sphere's return aimed at the tower roof re-fired the tower's pad): it waits
       until she has stepped off its deck once */
    if (LCH.lock && on !== LCH.lock) LCH.lock = null; if (on && on !== LCH.lock) lchFire(on, P);
    if (!LCH.F) return; }
  const G = LCH.F; if (G.ph !== 'fly') return;
  G.mx = input.move.x || 0; G.my = input.move.y || 0; G.tap = G.tap || !!input.jump;
  /* (2345, Colin: 'aim and shoot mid-launch; let go and straight back to the flight pose, the trajectory never stops or slows') AIM + FIRE pass through to the game's
     own gun code (the flight still writes her position + velocity after it, so no hang / recoil / blast touches the arc); the rest is eaten */
  if (LCH.dbgFire) input.firing = true;   /* (debug: JAX.lch.LCH.dbgFire) */
  if (input.firing && P.fireCd <= 0) G.shots = (G.shots || 0) + 1;
  const aim = !!(input.aiming || input.firing || input.tpsAim || input.downShot); G.aimT = aim ? .12 : Math.max(0, (G.aimT || 0) - dt);   /* (let go: back to the flight pose in ~.3 s) */
  /* (2346, Colin: 'flick melee mid-launch plays a move that fits flying (flip kick, spin kick) and does NOT kill the trajectory') the FLICK passes through to the
     game's own AIR melee (09 meleeGo: a side flick = the hurricane SPIN kick, up / down = the FLYING kick), its hit sweep (melSweep) rides her limbs along the arc;
     its lunge / dive / hang velocity is thrown away (lchPost writes her position + velocity after it), so the flight never stops. No flip spin on top (aflip) */
  { const H = LCH.dbgHold; if (H) { H.G.pos.copy(H.p); H.G.vel.set(0, 0, 0); if (H.kickD && lchWorldPos(P, _lnchE).distanceTo(H.p) < H.kickD) { LCH.dbgMel = H.side; H.kickD = 0; } } }
  if (LCH.dbgMel) { input.swing = true; input.swingQ = .25; input.swingDir.set(LCH.dbgMel === 'side' ? 1 : 0, LCH.dbgMel === 'side' ? 0 : 1); LCH.dbgMel = null; }   /* (debug: JAX.lch.LCH.dbgMel = 'side' | 'up') */
  const mel = LCH.sw.mel && !!input.swing; if (mel) G.kicks = (G.kicks || 0) + 1;
  input.move.set(0, 0); input.jump = input.roll = input.slide = input.slam = input.fist = false; input.rollQ = 0; P.jumpBuf = 0; if (!mel) { input.swing = false; input.swingQ = 0; }
  P.aflip = null; P.flipT = 9; P.slam = null; P.slamAfter = 0; P.rollT = 0; P.slideT = 0; P.wr = null; P.wrKick = null; P.wrPrime = null; P.wrLip = null; if (P.mel && !LCH.sw.mel) P.mel = null; }
// ---- per frame, after her move: the flight writes her
function lchPost(P, dt) { if (typeof ulsPost === 'function') ulsPost(P, dt); const F = LCH.F; if (!F) return;
  if (F.ph === 'out') { F.out += dt; F.wk = Math.max(0, F.wk - dt / .4); if (F.wk <= 0 && F.out > .4) { LCH.F = null; lchWind(0); if (model) { model.rotation.set(0, 0, 0); model.position.set(0, 0, 0); } } return; }
  F.t += dt; F.wk = Math.min(1, F.wk + dt / .22); F.aimK = (F.aimK || 0) + (((F.aimT || 0) > 0 ? 1 : 0) - (F.aimK || 0)) * (1 - Math.exp(-(F.aimT > 0 ? 14 : 11) * dt)); if (P.mel && P.mel.hitT) { if (F.mRef !== P.mel) { F.mRef = P.mel; F.mN = 0; } const n = P.mel.hitT.size; if (n > F.mN) { F.hits = (F.hits || 0) + n - F.mN; F.mN = n; } } F.melK = (F.melK || 0) + ((P.mel ? 1 : 0) - (F.melK || 0)) * (1 - Math.exp(-(P.mel ? 16 : 9) * dt)); const L = F.L;   /* (melK: 1 while a kick plays) */   /* (aimK: 1 while she shoots, eased back to the flight pose) */
  // the path parameter: the arc runs at linear time (a real throw) and the lift on its eased schedule -- each capped by a GLIDE: going DOWN her speed is held
  // to L.vGlide (the suit), easing to L.vLand over the last 15 % (a landing she can take); the lift's whole climb is held to L.vCap (spec 4: ~45 m/s)
  let rate = F.kind === 'arc' ? 1 / F.T : Math.max(0, (lchS(F, F.t)[0] - F.sp) / dt); lchBezD(F, F.sp, _lnchB); const bl = _lnchB.length() || 1;
  let cap = F.kind === 'arc' ? (_lnchB.y < 0 ? L.vGlide : 1e9) : L.vCap; if (F.sp > .85) cap = Math.min(cap, L.vLand + (cap === 1e9 ? 80 : cap - L.vLand) * (1 - (F.sp - .85) / .15));
  /* (2343, Colin: 'steers the trajectory a LITTLE, like a wing suit') stick FORWARD = a dive (a touch faster along the same arc), BACK = a flare (floatier): +-12 %, eased */
  F.myS = (F.myS || 0) + ((LCH.sw.steer ? F.my : 0) - (F.myS || 0)) * (1 - Math.exp(-3 * dt)); if (F.kind === 'arc' && F.sp > .12) rate *= 1 + .12 * F.myS;
  rate = Math.max(Math.min(rate, cap / bl), 1.5 / bl); F.sp = Math.min(1, F.sp + rate * dt); const s = F.sp, ds = rate, u = s;
  lchBez(F, s, _lnchA); lchBezD(F, s, _lnchB).multiplyScalar(ds);   /* the path's point + velocity (world) */
  // STEER: across the path (+ a little along it), eased in, capped
  const hx = _lnchB.x, hz = _lnchB.z, hl = Math.hypot(hx, hz) || 1, fx = hx / hl, fz = hz / hl, rx = -fz, rz = fx;
  const on = LCH.sw.steer && L.steerR > 0, sx = on ? (rx * F.mx + fx * F.my * .2) * (L.steerV || 5.5) : 0, sz = on ? (rz * F.mx + fz * F.my * .2) * (L.steerV || 5.5) : 0;   /* (mostly sideways: the forward nudge is the dive / flare above) */
  F.sv.x += (sx - F.sv.x) * (1 - Math.exp(-4 * dt)); F.sv.z += (sz - F.sv.z) * (1 - Math.exp(-4 * dt)); F.s.addScaledVector(F.sv, dt); if (F.s.length() > L.steerR) F.s.setLength(L.steerR);
  const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), keep = L.to.orb != null ? 1 : Math.min(1, (L.landR || 4) / Math.max(.01, F.s.length())), w = ss(u / .3) * (1 - (1 - keep) * ss((u - .7) / .3));   /* (2343) a pad keeps up to landR m of her steer: she lands where she steered, always ON it */   /* eased in; a POINT target pulls it back in over the last 30 % (she still lands on it), a gravity body keeps it */ _lnchA.addScaledVector(F.s, w); _lnchB.addScaledVector(F.sv, w);
  // SPIN: a jump tap = a barrel roll (.6 s); the stick's side picks the way. BANK: the stick sideways
  if (F.tap) { F.tap = false; if (F.spinT < 0 || F.spinT > .45) { F.spinT = 0; F.spins = (F.spins || 0) + 1; F.spinDir = F.mx < -.2 ? -1 : 1; F.spin0 = F.spin; try { sfxSet('whoosh', .5, 1.15, 1.35); } catch (e) {} } }
  if (F.spinT >= 0) { F.spinT += dt; const k = Math.min(1, F.spinT / .6), e = k * k * (3 - 2 * k); F.spin = F.spin0 + F.spinDir * Math.PI * 2 * e; if (k >= 1) { F.spinT = -1; F.spin = 0; } }
  F.bank += (-F.mx * .62 - F.bank) * (1 - Math.exp(-4 * dt));   /* the wing-suit BANK into the turn */
  // the end: the target body captured her / the end of the path / something solid ahead
  /* (2291 fix, the cube -> sphere hop: captured at the edge of the sphere's 24 m reach at 29 m/s, she flew back out of it) a gravity-body target keeps the
     FLIGHT going through the capture (written in the body's frame while it turns her) and lets go only within L.skin m of its skin, or at the path's end */
  const B = L.to.orb != null && GF.orb ? GF.orb.bodies[L.to.orb] : null, own = !!B && GF.orb.own === L.to.orb; if (own && F.captT == null) F.captT = F.t;
  const capt = own && typeof orbDist === 'function' && orbDist(B, _lnchA) < (L.skin || 3), end = u >= 1, late = u > .86;
  let hit = false; if (!F.at /* (a road pad's arc keeps clear of the land itself; the rings it goes through count as solid) */ && !capt && !end && !own && GF.kind !== 'cube' /* (2301) in a gravity body's frame solidAt also counts that body's whole bounding BOX as solid (the sphere: an 80 m cube): skipped until she is back in the world's */ && F.t > .6 && _lnchA.distanceTo(F.P0) > 10 && typeof solidAt === 'function')   /* (not off its own deck, not inside the target's frame) */ { _lnchC.copy(_lnchA).addScaledVector(_lnchB, dt * 2); _lnchD.copy(_lnchC).addScaledVector(F.U, 1);
    /* (2301, the sphere worker's find) solidAt reads a point in HER frame while a gravity body owns her (05 solidAt: gfW, + local y <= 0 = solid): the world
       points go in through gfL then, or a launch off the cube / sphere read as 'blocked' */
    if (GF.local && typeof gfL === 'function') { gfL(_lnchC, _lnchC); gfL(_lnchD, _lnchD); }
    /* (2346) ENEMIES in the flight path never stop it (solidAt counts a golem as solid, for rockets): she flies through them, kicking -- asked with them set aside */
    const gs = typeof golems !== 'undefined' ? golems.splice(0) : null; try { hit = solidAt(_lnchC) || solidAt(_lnchD); } catch (e) {} finally { if (gs) golems.push(...gs); } }
  F.pW.copy(_lnchA); F.vW.copy(_lnchB); F.vMax = Math.max(F.vMax, _lnchB.length()); F.hMax = Math.max(F.hMax, _lnchA.y);
  if (capt || end || hit) { lchRelease(P, F, capt ? 'captured' : hit && !late ? 'blocked' : 'end'); return; }
  lchPut(P, _lnchA, _lnchB); lchWind(.35 + .65 * Math.min(1, _lnchB.length() / 40)); }
// her world position + velocity -> her state (her LOCAL frame when a gravity body owns her)
function lchPut(P, pw, vw) { if (GF.local && typeof gfL === 'function') { gfL(pw, P.pos); P.vel.copy(vw).applyQuaternion(_lnchQ.copy(GF.Qd).invert()); } else { P.pos.copy(pw); P.vel.copy(vw); }
  P.grounded = false; P.air = Math.max(P.air || 0, .6); P.jumps = 2; P.dropPeak = 0; P.jumpT = 9;
  /* (2389, Colin on 2386: 'it STUTTERS, the character is moving back and forth') ONE WRITER for her drawn height: STEP GLIDE (07f, after this in update) damps
     her drawn + the camera's height toward her collider's (.05 s in the air, clamped .6 m, reset past 1.5 m) -- at a launch's vertical speed its lag sat on that
     reset, so every other frame it snapped 0 / .6 m (traced: the root 0 / .6 m off her body on alternate frames). In flight the path is her height: no glide */
  P.stepY = P.pos.y; P.stepV = 0; P.stepDy = 0;
  const h = Math.hypot(P.vel.x, P.vel.z); if (h > .5 && !(LCH.F && LCH.F.aimK > .3) && !P.mel) P.yaw = Math.atan2(P.vel.x, P.vel.z); }   /* (aiming: her facing is the gun code's) */
function lchRelease(P, F, why) { F.ph = 'out'; LCH.lock = LCH.list.find(L => L !== F.L && L.p.distanceTo(F.pW) < L.r + 3) || null; F.why = why; F.out = 0; const v = why === 'blocked' ? _lnchC.copy(F.vW).multiplyScalar(.4) : _lnchC.copy(F.vW);
  lchPut(P, F.pW, v);
  P.dropPeak = 0; try { sfxSet('whoosh', .45, 1.2, 1.4); } catch (e) {}
  LCH.last = { id: F.L.id, why, T: +F.T.toFixed(2), t: +F.t.toFixed(2), vMax: +F.vMax.toFixed(1), vEnd: +F.vW.length().toFixed(1), top: +F.hMax.toFixed(1), steer: +F.s.length().toFixed(1), spins: F.spins || 0, shots: F.shots || 0, kicks: F.kicks || 0, hits: F.hits || 0, captT: F.captT != null ? +F.captT.toFixed(2) : null, skin: F.L.to.orb != null && GF.orb && typeof orbDist === 'function' ? +orbDist(GF.orb.bodies[F.L.to.orb], F.pW).toFixed(1) : null, at: F.pW.toArray().map(x => +x.toFixed(1)) }; }
// ---- AT RENDER (chained onto scene.onBeforeRender, re-chained if something replaced it): her pose, the camera, the speed lines
function lchHook() { if (scene.onBeforeRender === LCH.hookFn) return; const prev = scene.onBeforeRender;
  LCH.hookFn = function (...a) { try { lchRender(); } catch (e) { if (!LCH.err) { LCH.err = String(e && e.stack || e).slice(0, 300); console.warn('launcher', e); } } if (prev) return prev.apply(this, a); }; scene.onBeforeRender = LCH.hookFn; }
function lchRender() { const F = LCH.F, dt = Math.min(.1, LCH.dt || 1 / 60);
  if (LCH.trace && model) { const rc = typeof RECS !== 'undefined' ? RECS[charId] : null; LCH.trace.pre = { hl: rc && rc.hipsB ? rc.hipsB.position.toArray().map(x => +x.toFixed(3)) : null, mp: model.position.toArray().map(x => +x.toFixed(3)), mr: model.rotation.toArray().slice(0, 3).map(x => +(+x).toFixed(3)), par: model.parent ? lchWorldPos(player, new THREE.Vector3()).sub(model.parent.getWorldPosition(new THREE.Vector3())).toArray().map(x => +x.toFixed(3)) : null }; }
  if (F && F.wk > .002) lchPose(F);
  if (typeof ulsPose === 'function' && (ULS.F || ULS.k > .002 || ULS.posed || (typeof clpDir === 'function' && clpDir(player)))) ulsPose(dt); /* (12s CHARGE LAUNCH POSE: the held-release arc + the charge lean too) */
  lchLines(F); LCH.poseF = LCH.frame;
  /* (debug, the stutter trace: JAX.lch.LCH.trace = []) per RENDERED frame: what is drawn -- her hips in the world + on screen, the camera, the flight's state */
  if (LCH.trace && (F || LCH.trace.tail > 0)) { const T = LCH.trace, P = player, rc = typeof RECS !== 'undefined' ? RECS[charId] : null; if (!F) T.tail--; else T.tail = 30;
    const h = rc && rc.hipsB ? rc.hipsB.getWorldPosition(new THREE.Vector3()) : P.pos.clone(), sc = h.clone().project(camera), W = lchWorldPos(P, new THREE.Vector3());
    T.push({ f: LCH.frame, dt: +(LCH.dt || 0).toFixed(4), now: +performance.now().toFixed(1), sp: F ? +F.sp.toFixed(4) : null, ph: F ? F.ph : '-', W: W.toArray(), h: h.toArray(), cam: camera.position.toArray(), sx: +sc.x.toFixed(4), sy: +sc.y.toFixed(4), sz: +sc.z.toFixed(5), fov: +camera.fov.toFixed(2), cw: +LCH.cw.toFixed(3),
      yaw: +P.yaw.toFixed(3), loc: GF.local ? 1 : 0, own: GF.orb ? GF.orb.own : null, kind: GF.kind || null, aimK: F ? +(F.aimK || 0).toFixed(2) : 0, melK: F ? +(F.melK || 0).toFixed(2) : 0, mel: P.mel ? 1 : 0, gnd: P.grounded ? 1 : 0, aim: input.aiming ? 1 : 0, fire: input.firing ? 1 : 0, tps: input.tpsAim ? 1 : 0, aimNow: P.aimNow ? 1 : 0, wr: P.wr ? 1 : 0, air: +(P.air || 0).toFixed(2), jT: +(P.jumpT || 0).toFixed(2), pre: LCH.trace.pre, mp: model ? model.position.toArray().map(x => +x.toFixed(3)) : null, clips: typeof act !== 'undefined' ? Object.keys(act).map(k => [k, act[k] && act[k].getEffectiveWeight ? act[k].getEffectiveWeight() : 0]).filter(x => x[1] > .05).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] + ':' + x[1].toFixed(2)).join(' ') : '' }); if (T.length > 3000) T.shift(); } }
// HER POSE: pitched about her hips so her body lies along the flight, rolled by the spin + bank, arms + legs spread
const LCHPOSE = { arm: [.92, .3, -.24], fore: [.93, .36, -.06], leg: [.26, -.95, -.18], shin: [.22, -.92, -.32] };
function lchPose(F) { const P = player, w = F.wk * (1 - .88 * Math.max(F.aimK || 0, F.melK || 0)); if (!model) return;   /* (shooting: she comes up out of the flight pose to aim; let go, straight back) */ const rc = typeof RECS !== 'undefined' ? RECS[charId] : null;
  if (rc && !rc.hipsB) rc.scene.traverse(o => { if (o.isBone && /Hips$/.test(o.name)) rc.hipsB = o; });
  model.rotation.set(0, 0, 0); model.position.set(0, 0, 0); model.updateMatrixWorld(true);
  const pv = _lnchC; if (rc && rc.hipsB) { rc.hipsB.getWorldPosition(pv); model.worldToLocal(pv); pv.multiply(model.scale); } else pv.set(0, .95, 0);
  const v = P.vel, sp = v.length() || 1, gam = Math.asin(Math.max(-1, Math.min(1, v.y / sp))), th = (Math.PI / 2 - gam * .85) * w;   /* head along the flight (her LOCAL velocity) */
  const t = performance.now() / 1000, roll = (F.spin + F.bank + Math.sin(t * 4.1) * .03) * w;
  _lnchQ.setFromAxisAngle(_lnchX, th + Math.sin(t * 5.3) * .02 * w); _lnchQ2.setFromAxisAngle(_lnchY, roll); _lnchQ.multiply(_lnchQ2); model.quaternion.copy(_lnchQ);
  _lnchD.copy(pv).applyQuaternion(_lnchQ); model.position.copy(pv).sub(_lnchD); model.updateMatrixWorld(true);
  if (!LCH.sw.arms || LCH.poseF === LCH.frame) return; const bn = typeof bkBones === 'function' ? bkBones() : null; if (!bn) return;
  const Q = _lnchQ.copy(model.getWorldQuaternion(_lnchQ)), aim = (b, c, d, side) => { if (!b || !c) return; _lnchA.set(d[0] * side, d[1], d[2]).applyQuaternion(Q).normalize();
    b.getWorldPosition(_lnchB); c.getWorldPosition(_lnchD); _lnchD.sub(_lnchB); if (_lnchD.lengthSq() < 1e-8) return; _lnchD.normalize();
    _lnchQ2.setFromUnitVectors(_lnchD, _lnchA); _lnchQ2.slerp(_lnchQI, 1 - w);   /* the blend: the clip's pose -> spread by the flight weight */
    const bw = b.getWorldQuaternion(_lnchQ3), pw = b.parent.getWorldQuaternion(_lnchQ4); bw.premultiply(_lnchQ2); b.quaternion.copy(pw.invert().multiply(bw)); b.updateMatrixWorld(true); };
  const S = LCHPOSE; aim(bn.al, bn.fal, S.arm, 1); aim(bn.fal, bn.hl, S.fore, 1); aim(bn.ar, bn.far, S.arm, -1); aim(bn.far, bn.hr, S.fore, -1);
  aim(bn.ul, bn.ll, S.leg, 1); aim(bn.ll, bn.fl, S.shin, 1); aim(bn.ur, bn.lr, S.leg, -1); aim(bn.lr, bn.fr, S.shin, -1); }
// (the camera is applied at the END of update, not at render: the hero is drawn in a pass that reads the camera as update left it)
update = (up => function (dt) { const r = up.apply(this, arguments); try { const F = LCH.F; if (F || LCH.cw > .002) { const d = Math.min(.1, dt), want = F && F.ph === 'fly' && LCH.sw.cam ? 1 : 0;
  LCH.cw += (want - LCH.cw) * (1 - Math.exp(-(want ? 5 : 3) * d)); if (F) LCH.Fc = F; const Fc = F || LCH.Fc; if (LCH.cw > .002 && Fc && !selecting) lchCam(Fc, d); else LCH.Fc = null; }   /* (2389) the hand-back blends out on the last flight's camera (it was dropped at cw ~.22 the frame the flight ended: a 2.7 m camera pop on landing) */
  if (F || (LCH.logT = (LCH.logT || 0) - dt) > 0) { if (F) LCH.logT = 3; const P = player, L = LCH.camLog || (LCH.camLog = []); L.push([+(performance.now() / 1000).toFixed(2), +camera.position.distanceTo(_lnchF.copy(P.pos).addScaledVector(camera.up, 1.1)).toFixed(2), +LCH.cw.toFixed(2), F ? F.ph : '-', GF.orb ? GF.orb.own : null]); if (L.length > 400) L.shift(); } }   /* (debug) the camera's distance to her chest, per frame, through a flight + 3 s after */ catch (e) { if (!LCH.err) LCH.err = String(e && e.stack || e).slice(0, 300); } return r; })(update);
// THE CAMERA: behind + above along the flight, looking ahead; late in the flight it turns to the landing; a FOV rush with speed
function lchCam(F, dt) { const P = player, W = P.pos /* (world at render) */, v = F.ph === 'fly' ? F.vW : F.vW, cw = LCH.cw, sp = v.length();
  const d = _lnchA.copy(v); d.y *= .45; if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize(); const u = F.sp, up = camera.up;
  const back = F.back ?? (F.kind === 'lift' ? 10 : 8.5 + Math.min(4, sp * .08)), lift = F.up ?? (F.kind === 'lift' ? -2.5 : 2.6);
  const cp = _lnchB.copy(W).addScaledVector(d, -back).addScaledVector(up, lift + 1.2), late = F.kind === 'lift' ? Math.min(1, u * 1.6) : Math.max(0, (u - .45) / .55);
  const cl = _lnchC.copy(W).addScaledVector(d, 7).addScaledVector(up, 1); cl.lerp(_lnchD.copy(F.P3).add(F.s), late * .7);
  cp.sub(W); cl.sub(W); if (!LCH.hasC) { LCH.cp.subVectors(camera.position, W); camera.getWorldDirection(_lnchE); LCH.cl.copy(LCH.cp).addScaledVector(_lnchE, 12); LCH.hasC = true; }   /* (offsets from her, smoothed) */
  LCH.cp.lerp(cp, 1 - Math.exp(-4 * dt)); LCH.cl.lerp(cl, 1 - Math.exp(-5 * dt));
  camera.getWorldDirection(_lnchE); const gl = _lnchE.multiplyScalar(12).add(camera.position); camera.position.lerp(_lnchD.addVectors(W, LCH.cp), cw); gl.lerp(_lnchF.addVectors(W, LCH.cl), cw); camera.lookAt(gl); if (F.ph === 'fly') camera.rotateZ(F.bank * .3 * cw);   /* (2343) the camera leans into her bank */
  const fv = camera.fov + cw * Math.min(14, sp * .3);   /* (the game sets its lens again every frame) */ if (Math.abs(camera.fov - fv) > .01) { camera.fov = fv; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); }
// SPEED LINES: one mesh, 44 thin streaks on a cylinder round her flight axis, moved by the vertex shader (uT); faded by speed + the flight weight
function lchLinesMake() { const N = 44, pos = [], sd = [], cr = [], idx = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = 1.6 + Math.random() * 3.4, ph = Math.random(), ln = 2.5 + Math.random() * 4;
    for (const [e, sdw] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { pos.push(0, 0, 0); sd.push(a, r, ph, ln); cr.push(sdw, e); } const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSd', new THREE.Float32BufferAttribute(sd, 4)); g.setAttribute('aCr', new THREE.Float32BufferAttribute(cr, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 }, uSp: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec4 aSd; attribute vec2 aCr; uniform float uT; uniform float uSp; varying float vA; void main() { float ph = fract(aSd.z + uT * uSp); float z = 14.0 - ph * 30.0 - aCr.y * aSd.w;\n' +
      ' vec2 rd = vec2(cos(aSd.x), sin(aSd.x)); vec2 tg = vec2(-rd.y, rd.x); vec3 p = vec3(rd * aSd.y + tg * aCr.x * 0.018 * aSd.y, z);\n vA = sin(3.14159 * ph) * (1.0 - aCr.y * 0.85); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float uK; varying float vA; void main() { gl_FragColor = vec4(vec3(1.0, 0.86, 0.95) * vA * uK * 0.55, 1.0); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'launcher speed lines'; mesh.renderOrder = 5; scene.add(mesh); return mesh; }
// (2326) the speed lines' ShaderMaterial is WARMED under the loader: the mesh is made at load, drawn (blank: uK 0) while the loader is up, hidden a few s into play --
// before, its program linked on the first flight (a compile in play)
setTimeout(function lchWarm() { if (/[?&]lchwarm=0\b/.test(location.search)) return; /* (A/B: ?lchwarm=0 skips it) */ try { if (!LCH.lines) LCH.lines = lchLinesMake(); const m = LCH.lines; m.visible = true; m.position.set(0, -4000, 0); m.material.uniforms.uK.value = 0; LCH.warmT = 1;
  (function drop() { if ((typeof WARMUP !== 'undefined' && WARMUP.hold) || selecting) { setTimeout(drop, 2000); return; } setTimeout(() => { if (!LCH.F) m.visible = false; LCH.warmT = 0; }, 4000); })(); } catch (e) { LCH.err = 'warm: ' + e; } }, 0);
function lchLines(F) { const on = !!(F && LCH.sw.lines && F.wk > .01); if (!on && (!LCH.lines || LCH.warmT)) return; if (!LCH.lines) LCH.lines = lchLinesMake(); const m = LCH.lines; m.visible = on; if (!on) return;
  const v = F.vW, sp = v.length(); if (sp < .5) { m.visible = false; return; } m.position.copy(player.pos); m.quaternion.setFromUnitVectors(_lnchZ, _lnchA.copy(v).normalize());
  const U = m.material.uniforms; if (LCH.poseF !== LCH.frame) U.uT.value += LCH.dt; U.uSp.value = sp / 30; U.uK.value = F.wk * Math.min(1, Math.max(0, (sp - 8) / 22)); }
// WIND: a filtered-noise loop, louder + brighter with speed (05za's skydive wind, its own instance)
function lchWind(k) { try { if (!AC) return; let W = LCH.wind; if (!W && k > 0) { const n = AC.sampleRate * 2 | 0, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = b; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = .8; g.gain.value = 0; src.connect(bp); bp.connect(g); g.connect(OUT()); src.start(); W = LCH.wind = { src, bp, g }; }
    if (!W) return; const t = AC.currentTime; W.g.gain.setTargetAtTime(k * .26, t, .12); W.bp.frequency.setTargetAtTime(340 + k * 900, t, .2); if (k <= 0) { LCH.wind = null; setTimeout(() => { try { W.src.stop(); W.g.disconnect(); } catch (e) {} }, 900); } } catch (e) {} }
// ---- the perf panel (PLAYER & MOVES): the switches + the last flight
setTimeout(() => { if (window.JAX) window.JAX.lch = { LCH, fire: id => { const L = LCH.list.find(q => q.id === id); return L ? !!lchFire(L, player) : false; }, last: () => LCH.last, F: () => LCH.F, plan: (id) => { const L = LCH.list.find(q => q.id === id); if (!L) return null; const F = lchPlan(L, L.p, L.to.p); return { T: F.T, H: F.H }; },
  /* (debug, the melee-in-flight test) a golem HELD on the live flight's path at parameter s (it doesn't fall / walk); kickD: the flick fires when she is that close */
  dummy: (s, kickD = 6, side = 'side') => { const F = LCH.F; if (!F || typeof addGolem !== 'function') return null; const p = lchBez(F, s, new THREE.Vector3()); addGolem(p.x, p.z); const G = golems[golems.length - 1]; G.pos.copy(p); LCH.dbgHold = { G, p, kickD, side }; return p.toArray(); },
  hold: () => { const H = LCH.dbgHold; return H ? { alive: H.G.alive, hp: H.G.hp } : null; } };
  if (typeof perfRow !== 'function') return; const names = { cam: 'LAUNCH CAM: DYNAMIC (behind the flight, FOV rush) / GAME', lines: 'LAUNCH SPEED LINES', arms: 'LAUNCH ARMS OUT (squirrel suit)', steer: 'LAUNCH STEER (stick across the arc)', mel: 'LAUNCH MELEE (flick = flip kick / spin kick mid-flight)' };
  for (const k of Object.keys(LCH.sw)) { const b = document.createElement('button'), l = () => b.textContent = names[k].split(':')[0] + ': ' + (LCH.sw[k] ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); LCH.sw[k] = !LCH.sw[k]; try { localStorage.setItem('jax.lch.' + k, LCH.sw[k] ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }
  const d = document.createElement('div'), l = () => { const q = LCH.last; d.textContent = 'LAUNCHER: ' + LCH.list.length + ' placed' + (q ? ' | last ' + q.id + ': ' + q.why + ' after ' + q.t + ' s (plan ' + q.T + ' s), top ' + q.top + ' m, v max ' + q.vMax + ' / end ' + q.vEnd + ' m/s, steered ' + q.steer + ' m' : '') + (LCH.err ? ' | ERR ' + LCH.err : ''); }; l(); setInterval(l, 1500); perfRow('PLAYER & MOVES', d); }, 0);
