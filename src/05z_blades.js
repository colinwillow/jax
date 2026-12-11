// ================================================================ ROLLERBLADES (Colin, Dec 11: "rollerblading would solve a lot of this verticality, transferring from ground
// to walls ... you'd be rolling around instead of running, that's where the speed comes from, and we could add boost to the blades"). Ported from his ROLLER GIRL
// (github.com/colinwillow/rollergirl). Self-contained here so the blades can become a pickup elsewhere later: BLADES.on(where) decides; the arena turns them on.
//
// THE SKATE CLIPS: his roller_girl.glb clips (his Mixamo rig) packed by tools/skate_clips.py into models/characters/skate_clips.json (the dance-clip format:
// the rig's rest + int16 bone turns + the hips path) and retargeted onto every hero at load through 07's retargetClips, exactly as the dance is (rec.act.sk_*).
const SKC = { url: './models/characters/skate_clips.json?v=' + BUILD, p: null };   /* (r159's hero, alien_rollerskate_blue.glb: all 48 of its clips) */
function skcSrc() { return SKC.p || (SKC.p = fetch(SKC.url).then(r => r.json()).then(J => {
  const g = new THREE.Group(), bs = J.rig.map(r => { const b = new THREE.Bone(); b.name = r[0]; b.position.set(r[2], r[3], r[4]); b.quaternion.set(r[5], r[6], r[7], r[8]); b.scale.set(r[9], r[10], r[11]); return b; });
  J.rig.forEach((r, i) => (r[1] >= 0 ? bs[r[1]] : g).add(bs[i])); g.updateMatrixWorld(true);
  const un = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const hips = J.rig.find(r => /Hips$/.test(r[0])), clips = [];
  for (const [name, C] of Object.entries(J.clips)) { const times = new Float32Array(C.n); for (let i = 0; i < C.n; i++) times[i] = i / C.fps; const tracks = [];
    for (const [bn, s] of Object.entries(C.q)) { const a = new Int16Array(un(s)), v = new Float32Array(a.length); for (let i = 0; i < a.length; i++) v[i] = a[i] / 32767; tracks.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', times, v)); }
    for (const [bn, q] of Object.entries(C.qc || {})) { const v = q.map(x => x / 32767); tracks.push(new THREE.QuaternionKeyframeTrack(bn + '.quaternion', [0, C.dur], [...v, ...v])); }   /* a still bone: one key */
    if (hips && C.hp) tracks.push(new THREE.VectorKeyframeTrack(hips[0] + '.position', times, new Float32Array(un(C.hp))));
    clips.push(new THREE.AnimationClip('sk_' + name, C.dur, tracks)); }
  return { rig: g, clips }; }).catch(e => { console.warn('skate clips', e); return null; })); }
// onto a hero: retargeted from her REST (as danceAttach), each clip as a lower / upper pair of actions held at weight 0 (animate() plays them as an 'over' clip)
function skcAttach(rec) { return skcSrc().then(D => { if (!D || !rec.restLocal || rec.act.sk_coasting) return;
  const keep = rec.restLocal.map(([b]) => [b.quaternion.clone(), b.position.clone()]); for (const [b, q, p] of rec.restLocal) { b.quaternion.copy(q); b.position.copy(p); }
  let cs; try { cs = retargetClips(D.rig, D.clips, rec.scene, { lean: rec.def.leanFix || 0 }); } finally { rec.restLocal.forEach(([b], i) => { b.quaternion.copy(keep[i][0]); b.position.copy(keep[i][1]); }); rec.scene.updateMatrixWorld(true); }
  for (const c of cs) { c.tracks = c.tracks.filter(t => !!rec.scene.getObjectByName(t.name.slice(0, t.name.lastIndexOf('.'))));
    try { if (typeof danceGround === 'function') danceGround(rec, c); } catch (e) {}   /* (feet on the floor: the same hips-height correction as the dance) */
    const half = (keepLo, tag) => { const h = c.clone(); h.name = c.name + tag; h.tracks = h.tracks.filter(t => keepLo(LOWER.test(t.name))); return h; };
    const pair = { lo: rec.mixer.clipAction(half(lo => lo, '|lo')), up: rec.mixer.clipAction(half(lo => !lo, '|up')) };
    for (const a of [pair.lo, pair.up]) { a.play(); a.setEffectiveWeight(0); a.timeScale = 0; }
    rec.act[c.name] = pair; rec.W[c.name] = { lo: 0, up: 0 };
    if (charId === rec.def.id && model === rec.scene) { act[c.name] = pair; W[c.name] = rec.W[c.name]; } }
  rec.skc = cs.map(c => c.name + ':' + c.duration.toFixed(2)); }); }

// ---------------------------------------------------------------- THE SKATE MODEL (rollergirl's stepGround / stepAir, its numbers; the surface is the ARENA's SDF here:
// the quarter pipe, the sheer walls, the goal mouths and the cube craters are one continuous surface). Our walls are a true 90 deg (his heightfield stops at 88),
// so her heading is a TANGENT VECTOR carried over the surface (not a yaw): up the curve it tilts with her onto the wall.
//   push: stroke model (kV / kP by thumb drive + speed, shove 7.4 x (1 - .86 v/27) per period .52-1.05 s), top ~25 m/s; steer lerp(10, 3.3, v/14) rad/s;
//   CARVE: the velocity is decomposed in the OLD frame and rebuilt in the NEW one, its rotation limited by gripA / v (his 'the wheels redirect her speed,
//   they do not delete it'); lateral slip decays at 7; losses roll .04 / coast .12 (no push, after 1.2 s on the flat) / turn-brake .09 |steer|;
//   PUMP down a transition (1 - n.y > .22): + 9 x mag m/s2; gravity 20 along the surface; a LIP (v.n > .6 as the surface turns away) launches her;
//   leaving a steep face (n.y < .42) = VERT: the outward drift killed + .6 inward, so she goes straight up and back down into the bowl;
//   on a wall below 3 m/s she peels off; JUMP = his popDir x 12.5 (flat: up; on a wall: along it). Air: g 20, his air thrust (11 m/s2, 8 m/s a flight).
var BLADES = { want: (() => { try { return localStorage.getItem('jax.arenablades') !== '0'; } catch (e) { return true; } })(),
  g: 20, turn: 10, turnV: 3.3, turnRef: 14, gripA: 40, grip: 7, roll: .04, coast: .12, turnBrake: .09, brake: 20, pushV: 7.4, softK: .8, hardK: 1.45, softP: 1.1, hardP: .62,
  taper: .86, pushMax: 27, pushFast: .52, pushDur: 1.05, pump: 9, leave: .6, vertAt: .423, vertIn: .6, wallMin: 3, jump: 12.5, airAcc: 11, airMax: 8, max: 42, n: 0 };
const BOOST2 = { fuel: 33, use: 33, acc: 20, cap: 34, small: 12, big: 100, smallT: 4, bigT: 10, pads: [], mesh: null, held: false, on: false };
function bladesOn() { return BLADES.want && typeof ARN !== 'undefined' && ARN && ARN.on && ARN.built && typeof player !== 'undefined' && !(typeof bkOn === 'function' && bkOn()); }
const _zbN = new THREE.Vector3(), _zbF = new THREE.Vector3(), _zbR = new THREE.Vector3(), _zbS = new THREE.Vector3(), _zbG = new THREE.Vector3(), _zbQ = new THREE.Quaternion(), _zbY = new THREE.Vector3(0, 1, 0), _zbT = new THREE.Vector3();
const zbSm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function bladeN(p, out) { return out.copy(arnGrad(p.x, p.y, p.z)).negate(); }   /* the surface normal at her feet (into the bowl) */
// the stick on the surface: sideways stays sideways, INTO a wall = up it (the flat: the stick as it is)
function bladeStick(wish, n, out) { out.copy(wish).addScaledVector(n, -wish.dot(n)); const nh = Math.hypot(n.x, n.z);
  if (nh > .05) { const into = -(wish.x * n.x + wish.z * n.z) / nh; if (into > 0) { _zbT.copy(_zbY).addScaledVector(n, -n.y); if (_zbT.lengthSq() > 1e-6) out.addScaledVector(_zbT.normalize(), into * (1 - n.y)); } }
  return out; }
function bladeStep(P, dt, wish) { if (!bladesOn() || P !== player) { if (P.sk) bladeOff(P); return false; }
  if (P.kd || P.slam || JET.on || P.grind || P.mel && P.mel.sm) { if (P.sk) bladeOff(P); return false; }
  const S = P.sk || (P.sk = { on: true, H: new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), v: P.vel.clone(), gnd: false, flatT: 0, pushT: 0, drive: 0, air: 0, drift: 0, steer: 0, st: 0, lead: 1 });
  const p = P.pos, v = S.v; S.st += dt;
  // a JUMP from 10 this frame (it set her vel.y): his popDir along the surface
  if (S.gnd && P.jumps > 0) { bladeN(p, _zbN); _zbS.copy(v).addScaledVector(_zbN, -v.dot(_zbN)); const k = _zbS.lengthSq() > 1e-4 ? Math.min(1, Math.max(0, _zbS.normalize().y)) : 0;
    _zbG.copy(_zbS).multiplyScalar(k).addScaledVector(_zbY, 1 - k).normalize(); v.addScaledVector(_zbG, BLADES.jump); S.gnd = false; S.air = 0; S.drift = 0; p.addScaledVector(_zbN, .05); }
  // the boost (held, with fuel): along her heading, capped
  const boosting = BOOST2.held && BOOST2.fuel > 0; BOOST2.on = boosting;
  if (boosting) { BOOST2.fuel = Math.max(0, BOOST2.fuel - BOOST2.use * dt); const sp = v.length(); if (sp < BOOST2.cap) v.addScaledVector(S.gnd ? S.H : (sp > .5 ? _zbT.copy(v).normalize() : S.H), BOOST2.acc * dt); }
  const mag = Math.min(1, wish.length()), sp0 = v.length(), n = Math.min(6, Math.max(1, Math.ceil(sp0 * dt / .18))), h = dt / n;
  for (let k = 0; k < n; k++) { if (S.gnd) bladeGround(P, S, h, wish, mag); else bladeAir(P, S, h, wish, mag); }
  // the body: up = the surface (eased by rideTilt), facing = the heading in that frame; the run clip speed from her speed
  bladeN(p, _zbN); const upN = S.gnd ? _zbN : null; _zbQ.setFromUnitVectors(_zbY, S.gnd ? _zbN : _zbY); const f = _zbT.copy(S.H).applyQuaternion(_zbQ.invert()); if (f.x * f.x + f.z * f.z > .01) P.yaw = Math.atan2(f.x, f.z);
  if (typeof rideTilt === 'function') rideTilt(upN, dt);
  P.vel.copy(v); P.grounded = S.gnd; P.air = S.gnd ? 0 : S.air; if (S.gnd) { P.jumps = 0; P.landT = (P.landT || 0) + dt; } else { P.jumpT = (P.jumpT || 0) + dt; }
  P.skPush = S.pushT; P.skDrive = S.drive; P.skGnd = S.gnd;
  return true; }
function bladeOff(P) { if (P.sk) { P.vel.copy(P.sk.v); P.sk = null; } if (typeof rideTilt === 'function') rideTilt(null, 1); BOOST2.on = false; }
function bladeGround(P, S, dt, wish, mag) { const B = BLADES, p = P.pos, v = S.v; bladeN(p, _zbN); const nrm = _zbN;
  // the surface frame: her heading carried onto this tangent plane
  S.H.addScaledVector(nrm, -S.H.dot(nrm)); if (S.H.lengthSq() < 1e-6) S.H.copy(v).addScaledVector(nrm, -v.dot(nrm)); if (S.H.lengthSq() < 1e-6) S.H.set(0, 1, 0).addScaledVector(nrm, -nrm.y); S.H.normalize();
  _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); let along = v.dot(_zbF), lat = v.dot(_zbR); const spd = Math.hypot(along, lat);
  // the thumb vs her heading (on the surface)
  bladeStick(wish, nrm, _zbS); const sl = _zbS.length(), ang = sl > 1e-4 ? Math.atan2(_zbT.crossVectors(_zbF, _zbS).dot(nrm), _zbF.dot(_zbS)) : 0, fwdR = Math.cos(ang) * mag;
  const braking = fwdR < -.35 && Math.abs(along) > .55, go = fwdR > .2;
  S.drive += ((go ? zbSm(.45, .85, mag) : 0) - S.drive) * (1 - Math.pow(.5, dt / .12));
  // STEER: the heading turns toward the thumb, at a rate that falls with speed; the velocity follows, limited by grip (the carve)
  let turned = 0; if (!braking && mag > .1 && Math.abs(ang) > 1e-3 && Math.abs(ang) < 2.6) { const rate = B.turn + (B.turnV - B.turn) * Math.min(1, spd / B.turnRef); turned = Math.max(-rate * dt, Math.min(rate * dt, ang)); }
  S.steer = turned / dt; if (turned) { _zbQ.setFromAxisAngle(nrm, turned); S.H.applyQuaternion(_zbQ); }
  { const vv = Math.hypot(along, lat), maxRot = vv > .05 ? (B.gripA / vv) * dt : Math.abs(turned), rot = Math.max(-maxRot, Math.min(maxRot, turned)), e = rot - turned;
    if (e) { const a2 = along * Math.cos(e) + lat * Math.sin(e); lat = -along * Math.sin(e) + lat * Math.cos(e); along = a2; } }
  if (braking) along -= Math.sign(along) * Math.min(Math.abs(along), B.brake * dt);
  // PUSH: his stroke, averaged (shove / period), plus the phase the clip strides to
  { const hf = Math.max(0, Math.min(1, 1 - spd / 20)), kP = B.softP + ((1 + (B.hardP - 1) * hf) - B.softP) * S.drive, kV = B.softK + ((1 + (B.hardK - 1) * hf) - B.softK) * S.drive;
    const period = (B.pushFast + (B.pushDur - B.pushFast) * Math.min(1, spd / 15)) * kP; S.period = period;
    if (go && along < B.pushMax) { S.pushT = (S.pushT + dt / period) % 1; along += B.pushV * kV * Math.max(0, 1 - B.taper * Math.max(0, along) / B.pushMax) * dt / period * .8; } else S.pushT = 0; }
  // PUMP down / up a transition
  const steep = 1 - nrm.y; if (go && steep > .22) along += B.pump * zbSm(.22, .62, steep) * mag * dt;
  // the LOSSES (rolling, coasting with no push after 1.2 s on the flat, the carve's own brake), the slip's bite
  along *= Math.exp(-Math.abs(S.steer) * B.turnBrake * dt); along *= Math.exp(-B.roll * dt); S.flatT = nrm.y > .97 ? S.flatT + dt : 0; if (!go && S.flatT > 1.2) along *= Math.exp(-B.coast * dt);
  lat *= Math.exp(-B.grip * dt);
  // REBUILD in the turned frame + surface gravity
  _zbF.copy(S.H); _zbR.crossVectors(_zbF, nrm).normalize(); v.copy(_zbF).multiplyScalar(along).addScaledVector(_zbR, lat);
  const pull = B.g * nrm.y * Math.sqrt(Math.max(0, 1 - nrm.y * nrm.y)); if (!(mag < .1 && pull < 1.4 && v.length() < .45)) { v.x += B.g * nrm.y * nrm.x * dt; v.y += B.g * (nrm.y * nrm.y - 1) * dt; v.z += B.g * nrm.y * nrm.z * dt; } else v.set(0, 0, 0);
  { const hs = Math.hypot(v.x, v.z); if (hs > B.max) { v.x *= B.max / hs; v.z *= B.max / hs; } }
  // MOVE, then back onto the surface (or off it)
  p.addScaledVector(v, dt);
  if (p.y > ARN.H - ARN.rc - .5) return bladeLeave(P, S, nrm);   /* the top of the drawn wall: off, straight up (the dome is not a surface) */
  const s = arnSDF(p.x, p.y, p.z); bladeN(p, _zbG);
  if (s < -.04 - .3 * dt * Math.max(0, -v.dot(_zbG)) && s < -(.035 + (v.length() * dt) ** 2 / 4)) return bladeLeave(P, S, nrm);   /* the surface fell away under her (a drop) */
  if (v.dot(_zbG) > B.leave) return bladeLeave(P, S, nrm);   /* a LIP: moving off the surface as it turns away */
  p.addScaledVector(_zbG, s);   /* snap (the SDF grows outward: s > 0 = inside the wall) */
  const sp = v.length(), bend = Math.acos(Math.max(-1, Math.min(1, _zbG.dot(nrm)))); v.addScaledVector(_zbG, -v.dot(_zbG)); if (bend < .62 && v.lengthSq() > 1e-8) v.setLength(sp);   /* a smooth bend costs nothing */
  if (_zbG.y < .3 && v.length() < B.wallMin) return bladeLeave(P, S, _zbG);   /* too slow on a wall: she peels off */
}
function bladeLeave(P, S, nrm) { S.gnd = false; S.air = 0; S.drift = 0; const v = S.v;
  if (nrm.y < BLADES.vertAt) { const nh = Math.hypot(nrm.x, nrm.z) || 1, ix = nrm.x / nh, iz = nrm.z / nh, out = -(v.x * ix + v.z * iz); v.x += ix * (Math.max(0, out) + BLADES.vertIn); v.z += iz * (Math.max(0, out) + BLADES.vertIn); S.vert = 1; }
  else S.vert = 0; }
function bladeAir(P, S, dt, wish, mag) { const B = BLADES, p = P.pos, v = S.v; S.air += dt;
  v.y = Math.max(-34, v.y - B.g * dt);
  // his air thrust along the stick, 8 m/s a flight (none outward in a vert)
  if (mag > .1 && S.drift < B.airMax) { const a = B.airAcc * dt; _zbT.copy(wish).setY(0); if (_zbT.lengthSq() > 1e-6) { _zbT.normalize(); v.addScaledVector(_zbT, a * mag); S.drift += a * mag; } }
  { const hs = Math.hypot(v.x, v.z); if (hs > B.max) { v.x *= B.max / hs; v.z *= B.max / hs; } }
  // the heading turns to her horizontal travel in the air (she lands rolling her way)
  { _zbT.set(v.x, 0, v.z); if (_zbT.lengthSq() > 1) { _zbT.normalize(); S.H.lerp(_zbT, Math.min(1, 6 * dt)).normalize(); } else if (S.H.y * S.H.y > .01) S.H.setY(0).normalize(); }
  p.addScaledVector(v, dt);
  // LANDING: anywhere the surface is met ("below the surface is below the surface, whichever way she is going")
  const top = ARN.H - ARN.rc - .8;   /* above the drawn wall there is no surface (the SDF's ceiling curve is the dome): the walls only keep her in, she never lands up there */
  if (p.y > top) { const s2 = arnSDF(p.x, p.y, p.z); if (s2 > -.3) { const g = arnGrad(p.x, p.y, p.z); _zbT.set(g.x, 0, g.z); if (_zbT.lengthSq() > 1e-6) { _zbT.normalize(); p.addScaledVector(_zbT, -(s2 + .3)); const o = v.x * _zbT.x + v.z * _zbT.z; if (o > 0) { v.x -= _zbT.x * o; v.z -= _zbT.z * o; } } }
    if (p.y > ARN.H - .6) { p.y = ARN.H - .6; v.y = Math.min(v.y, 0); } return; }
  const s = arnSDF(p.x, p.y, p.z); if (s >= 0 && S.air > .05) { bladeN(p, _zbN); p.addScaledVector(arnGrad(p.x, p.y, p.z), -s - .001);
    const v0 = v.length(), into = Math.max(0, -v.dot(_zbN)); v.addScaledVector(_zbN, into); const v1 = v.length(), graze = Math.max(0, Math.min(1, 1 - into / Math.max(v0, 1e-3)));
    if (v1 > 1e-3) v.multiplyScalar(1 + (v0 / v1 - 1) * .85 * graze * graze);
    S.H.copy(v).addScaledVector(_zbN, -v.dot(_zbN)); if (S.H.lengthSq() < .01) S.H.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)).addScaledVector(_zbN, -_zbN.y); S.H.normalize(); S.gnd = true; S.vert = 0; P.landT = 0;
    if (into > 6) { try { sfxSet('land', Math.min(.6, into * .04), .9, 1.1); } catch (e) {} } } }

// ---------------------------------------------------------------- BOOST (Rocket League): a meter 0-100 (starts 33), HOLD the right stick DOWN on blades (06; V / R3 / Shift)
// burns 33 a second for +20 m/s2 along her heading (to 34 m/s). BOOST PADS on the pitch: 12 small (+12, back in 4 s) + 6 big (corners + the sides of halfway:
// full, back in 10 s) -- flat discs + a ring on the floor (no glowing balls), one instanced draw, a spent pad dims to a dark disc until it comes back.
const BPADS = [[-26, -12, 1], [-26, 12, 1], [26, -12, 1], [26, 12, 1], [0, -14, 1], [0, 14, 1],
  [-17, 0, 0], [17, 0, 0], [-9, -6, 0], [-9, 6, 0], [9, -6, 0], [9, 6, 0], [-20, -7, 0], [-20, 7, 0], [20, -7, 0], [20, 7, 0], [0, -6.5, 0], [0, 6.5, 0]];
function bpadBuild() { if (BOOST2.mesh || !ARN.g) return; const g = new THREE.CylinderGeometry(1, 1, .06, 28, 1, false), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), BPADS.length * 2);
  BOOST2.pads = BPADS.map(([x, z, big], i) => ({ x: ARN.c.x + x, z: ARN.c.z + z, big: !!big, r: big ? 1.35 : .75, t: 0, i }));
  m.frustumCulled = false; m.userData.noLook = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BPADS.length * 2 * 3), 3); BOOST2.mesh = m; ARN.g.add(m); ARN.draws++; ARN.tris += g.index.count / 3 * BPADS.length * 2;
  for (const p of BOOST2.pads) bpadShow(p); try { renderer.compile(m, camera, scene); } catch (e) {} }
const _zbM = new THREE.Matrix4(), _zbC = new THREE.Color();
function bpadShow(p) { const m = BOOST2.mesh, live = p.t <= 0, y = (typeof abkTop === 'function' && ABK && ABK.on ? Math.max(-1, abkTop(p.x, p.z)) : 0) + .035;
  m.setMatrixAt(p.i * 2, _zbM.makeScale(p.r * 1.25, 1, p.r * 1.25).setPosition(p.x, y, p.z)); m.setColorAt(p.i * 2, live ? _zbC.setRGB(1.6, .75, .12) : _zbC.setRGB(.12, .1, .14));   /* the ring (under) */
  m.setMatrixAt(p.i * 2 + 1, _zbM.makeScale(p.r, 1.3, p.r).setPosition(p.x, y + .012, p.z)); m.setColorAt(p.i * 2 + 1, live ? _zbC.setRGB(2.2, 1.5, .4) : _zbC.setRGB(.18, .15, .2));   /* the disc */
  m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
// the HUD meter: bottom right, a ring of fuel + the number (arena + blades only)
function bmeterEl() { if (BOOST2.el) return BOOST2.el; const d = document.createElement('div'); d.id = 'boostm';
  const st = document.createElement('style'); st.textContent = `#boostm{position:fixed;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);width:74px;height:74px;z-index:29;pointer-events:none;display:none}
    #boostm svg{width:100%;height:100%;transform:rotate(-90deg)} #boostm b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 22px/1 system-ui,sans-serif;color:#ffd27a;text-shadow:0 1px 0 #000}
    #boostm i{position:absolute;left:0;right:0;bottom:-13px;text-align:center;font:800 9px/1 system-ui,sans-serif;letter-spacing:.2em;color:#ffb347;font-style:normal}`; document.head.appendChild(st);
  d.innerHTML = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="rgba(14,10,26,.72)" stroke="rgba(255,179,71,.25)" stroke-width="4"/><circle id="boostarc" cx="20" cy="20" r="16" fill="none" stroke="#ffb347" stroke-width="4" stroke-dasharray="100.5" stroke-dashoffset="100.5" stroke-linecap="round"/></svg><b>0</b><i>BOOST</i>';
  document.body.appendChild(d); BOOST2.el = d; return d; }
function bladesTick(dt) { const on = bladesOn(); const el = bmeterEl(); el.style.display = on && !selecting ? 'block' : 'none'; if (!on) return; bpadBuild();
  const P = player; for (const p of BOOST2.pads) { if (p.t > 0) { p.t -= dt; if (p.t <= 0) bpadShow(p); continue; }
    if (P.pos.y < 2 && (P.pos.x - p.x) ** 2 + (P.pos.z - p.z) ** 2 < (p.r + .3) ** 2 && BOOST2.fuel < 100) { BOOST2.fuel = Math.min(100, BOOST2.fuel + (p.big ? BOOST2.big : BOOST2.small)); p.t = p.big ? BOOST2.bigT : BOOST2.smallT; bpadShow(p);
      try { sfxSet(p.big ? 'powerup' : 'pu_chime', p.big ? .45 : .3, p.big ? 1.1 : 1.4, p.big ? 1.2 : 1.6); } catch (e) {} } }
  const f = BOOST2.fuel; el.querySelector('b').textContent = Math.round(f); el.querySelector('#boostarc').setAttribute('stroke-dashoffset', (100.5 * (1 - f / 100)).toFixed(1)); el.style.filter = '';
  // boosting: a flame trail off her heels (the existing puff fx), a hum
  if (BOOST2.on && (BOOST2.fx = (BOOST2.fx || 0) - dt) <= 0) { BOOST2.fx = .03; try { const b = P.pos.clone().setY(P.pos.y + .25); puff(b, P.vel.clone().multiplyScalar(-.25).add(new THREE.Vector3(rand(-.4, .4), rand(.2, .6), rand(-.4, .4))), rand(.2, .32), .1, .32, 0xfff0c0, Math.random() < .5 ? 0xffa030 : 0xff3ab0, true, .7, 2); } catch (e) {} } }
setTimeout(() => { if (typeof ARN === 'undefined' || !ARN.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'ARENA BLADES: ' + (BLADES.want ? 'ON (rollergirl skating + boost; right stick held down = BOOST)' : 'OFF (running)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLADES.want = !BLADES.want; if (!BLADES.want && player.sk) bladeOff(player); try { localStorage.setItem('jax.arenablades', BLADES.want ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PLAYER & MOVES', b);
  if (window.JAX) window.JAX.blades = { BLADES, BOOST2, P: () => player.sk, fuel: f => { BOOST2.fuel = f; }, clips: () => Object.keys(act).filter(k => k.startsWith('sk_')) }; }, 0);

// ---------------------------------------------------------------- THE SKATES ON HER FEET (every hero, no per-rig work): an inline skate -- a charcoal frame under the sole,
// a cyan rail line, four pink wheels in a row -- placed each frame from her own FOOT + TOE bones (after the clips, beside the head lamps): along the foot, under
// the sole, square to her body's up (the tilt on a wall). One instanced mesh (2 instances), built + compiled once; shown only while she is on blades.
const SKF = { mesh: null, bones: null, model: null, U: new THREE.Vector3(), A: new THREE.Vector3(), T: new THREE.Vector3(), F: new THREE.Vector3(), R: new THREE.Vector3(), C: new THREE.Vector3(), M: new THREE.Matrix4() };
function skfBuild() { const parts = [], col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  parts.push(col(new THREE.BoxGeometry(.07, .03, .27).translate(0, -.012, 0), 0x24202c));          /* the boot plate */
  parts.push(col(new THREE.BoxGeometry(.03, .05, .25).translate(0, -.05, 0), 0x1a1820));            /* the frame */
  parts.push(col(new THREE.BoxGeometry(.034, .008, .22).translate(0, -.03, 0), 0x40e8ff));          /* the cyan rail line */
  for (let i = 0; i < 4; i++) parts.push(col(new THREE.CylinderGeometry(.036, .036, .024, 12).rotateZ(Math.PI / 2).translate(0, -.082, -.09 + i * .06), 0xc8f6ff));   /* the wheels (pale cyan: they read against pink boots) */
  const g = mergeGeometries(parts); parts.forEach(p => p.dispose());
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3, emissive: 0x000000 }), 2);
  m.frustumCulled = false; m.castShadow = true; m.userData.noLook = true; m.visible = false; scene.add(m); SKF.mesh = m; try { renderer.compile(m, camera, scene); } catch (e) {} }
function skateFeet(dt) { const on = !!(player && player.sk && model && !selecting); if (!on) { if (SKF.mesh) SKF.mesh.visible = false; return; } if (!SKF.mesh) skfBuild();
  if (SKF.model !== model) { SKF.model = model; const f = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
    SKF.bones = [[f(/LeftFoot$/), f(/LeftToeBase$/)], [f(/RightFoot$/), f(/RightToeBase$/)]]; }
  if (!SKF.bones.every(([a, t]) => a && t)) { SKF.mesh.visible = false; return; }
  if (typeof RIDE !== 'undefined' && RIDE.tilted) root.updateMatrixWorld(true); else model.updateMatrixWorld(true);
  SKF.U.set(0, 1, 0); if (typeof RIDE !== 'undefined' && RIDE.tq) SKF.U.applyQuaternion(RIDE.tq);   /* her body's up (the wall tilt) */
  SKF.bones.forEach(([a, t], i) => { a.getWorldPosition(SKF.A); t.getWorldPosition(SKF.T);
    SKF.F.subVectors(SKF.T, SKF.A); const L = SKF.F.length(); SKF.F.addScaledVector(SKF.U, -SKF.F.dot(SKF.U)); if (SKF.F.lengthSq() < 1e-6) SKF.F.set(Math.sin(player.yaw), 0, Math.cos(player.yaw)); SKF.F.normalize();
    SKF.R.crossVectors(SKF.U, SKF.F).normalize(); const sole = SKF.T.dot(SKF.U) - .045;   /* the toe bone sits ~4.5 cm over the sole */
    SKF.C.copy(SKF.A).addScaledVector(SKF.F, L * .32); SKF.C.addScaledVector(SKF.U, sole - SKF.C.dot(SKF.U));
    SKF.M.makeBasis(SKF.R, SKF.U, SKF.F).setPosition(SKF.C); SKF.mesh.setMatrixAt(i, SKF.M); });
  SKF.mesh.instanceMatrix.needsUpdate = true; SKF.mesh.visible = true; }
