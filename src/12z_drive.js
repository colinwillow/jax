// ---------------------------------------------------------------- FUN DRIVING, step 1 (Colin, Dec 21: "make the vehicles fun, a little bit of drift action where they hug
// the corners... puddles and kind of skid dynamic, almost like a racing game"; his reference: images/reference/roads/racetrack_01). The road kit + a test track come later
// (steps 2-3); this is the FEEL, for the TRUCK and the MOTORBIKE, in a plain test lot.
//   THE LOT, ?sb=drive (DEV PLACES: DRIVE LOT): a 240 m pad high over the city, walled (a neon top rail), with a cone SLALOM down the start straight, a HAIRPIN round a
//   pillar, two kerbed ISLANDS (low slabs: drive round them or hop the kerb), a DIRT patch (mud puddles, tyre walls), puddles on the tarmac, and a cone DRIFT CIRCLE round a
//   centre post. The truck + the bike parked at the start. Cones get knocked flying.
//   THE GRIP (truck, DRIVE: FUN ON): the tyres give at most DRV.latG g sideways; a turn that asks more SLIDES (the velocity lags the nose), and as the slide angle
//   drops the grip catches it. The nose self-aligns toward the velocity (DRV.align); throttle in a slide holds the tail out (DRV.powerYaw); a slide scrubs speed.
//   THE HANDBRAKE: held = the rear lets go (DRV.hbGrip x the grip) + a yaw kick into the steer (DRV.hbYaw) -> a drift on demand; countersteer + let go to catch it.
//   Keys SHIFT, pad LB (while riding), touch: the DRIFT hex (shown while riding). The bike: the handbrake starts its own drift (05m B.drift), held = it stays in.
//   SURFACES (drvSurf: DRV.patches, the lot's for now; the road kit adds strips): WET (puddles) x DRV.wetG grip + spray + a splash on entry; DIRT x DRV.dirtG + a dirt
//   roost; tarmac slides leave SKID MARKS (one InstancedMesh ring buffer, dark on tarmac, brown ruts on dirt) + a little tyre smoke.
//   Perf VEHICLES: DRIVE: FUN ON / OFF, DRIFT HANDBRAKE ON / OFF, + every tuning value (remembered: jax.drive). Debug: JAX.drive.
var DRV = { sb: /[?&]sb=drive\b/.test(location.search), built: false, lot: null, hb: false, hbTouch: false, hbBtn: null, patches: [], cones: [], skid: null, skN: 0, skHead: 0, err: 0,
  on: (() => { try { return localStorage.getItem('jax.drvfun') !== 'OFF'; } catch (e) { return true; } })(),
  hbOn: (() => { try { return localStorage.getItem('jax.drvhb') !== 'OFF'; } catch (e) { return true; } })(),
  /* tuning */ latG: 1.05, hbGrip: .45, hbYaw: .75, align: 3, powerYaw: .65, scrub: .7, wetG: .5, dirtG: .66, bikeWet: .5, bikeDirt: .7, skidV: 2.2, smoke: 1, spray: 1, slideRoll: .5,
  stats: { slides: 0, maxSlip: 0, skids: 0, splashes: 0, conesHit: 0 }, last: {} };
const DRVK = ['latG', 'hbGrip', 'hbYaw', 'align', 'powerYaw', 'scrub', 'wetG', 'dirtG', 'bikeWet', 'bikeDirt', 'skidV', 'smoke', 'spray', 'slideRoll'];
try { const s = JSON.parse(localStorage.getItem('jax.drive') || '{}'); for (const k of DRVK) if (typeof s[k] === 'number') DRV[k] = s[k]; } catch (e) {}
function drvSave() { try { const o = {}; for (const k of DRVK) o[k] = DRV[k]; localStorage.setItem('jax.drive', JSON.stringify(o)); } catch (e) {} }
/* the vehicles live in the lot too (05mt TRK.on / 05m BIKE.city are set from the URL at their own load: drive is added there) */

// ---- SURFACES: patches {t: 'wet' | 'dirt', x, z, rx, rz (an ellipse) | w, d (a box), y}; the last one listed wins (a mud puddle inside the dirt is wet)
function drvSurf(x, z) { let s = null; for (const P of DRV.patches) { const dx = x - P.x, dz = z - P.z; if (P.rx ? (dx * dx) / (P.rx * P.rx) + (dz * dz) / (P.rz * P.rz) < 1 : Math.abs(dx) < P.w / 2 && Math.abs(dz) < P.d / 2) s = P.t; } return s; }
function drvGripK(s, bike) { return s === 'wet' ? (bike ? DRV.bikeWet : DRV.wetG) : s === 'dirt' ? (bike ? DRV.bikeDirt : DRV.dirtG) : 1; }

// ---- THE TRUCK'S TYRES (called from 05mt tkPhys, the wheels on the ground): the sideways grip capped at latG, the yaw terms. Sets T._vl, T._vf, T._yrA; false = OFF (the old grip)
function drvTk(T, vf, vl, g, h, I) { if (!DRV.on) { T._yrA = 0; return false; }
  const S = drvSurf(T.pos.x, T.pos.z), sg = drvGripK(S, false), hb = DRV.hbOn && DRV.hb && T.ride && Math.abs(vf) > 3;
  const want = vl * (1 - Math.exp(-T.grip * g * h)), cap = DRV.latG * 9.8 * sg * g * (hb ? DRV.hbGrip : 1) * h, dv = clamp(want, -cap, cap);
  vl -= dv; const beta = Math.atan2(vl, Math.abs(vf) + .5), ab = Math.abs(beta), sliding = Math.abs(want) > cap * .98 && Math.abs(vl) > .8;
  /* the yaw: self-align toward the velocity (vl < 0 = moving to her right of the nose -> the nose turns right), throttle holds a slide, the handbrake kicks it */
  const fwd = clamp(vf / 5, -1, 1); let yA = DRV.align * beta * fwd * (sliding ? .55 : 1);
  if (sliding && I.thr > .1 && I.steer * beta < 0) yA += I.steer * DRV.powerYaw * I.thr * clamp(ab / .25, 0, 1);   /* steering INTO the slide with the throttle on: the tail stays out */
  if (hb) yA += I.steer * DRV.hbYaw * clamp(Math.abs(vf) / 8, 0, 1);
  vf *= Math.exp(-DRV.scrub * ab * h * (hb ? 1.6 : 1)); if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3 * h);
  if (sliding) T.rv += -Math.sign(vl) * DRV.slideRoll * Math.min(1, ab * 3) * h * 6;   /* the body leans on its outside springs */
  T._vl = vl; T._vf = vf; T._yrA = yA; T.slipV = Math.abs(vl); T.slipA = ab; T.sliding = sliding; T.hbOn = hb; T.surf = S;
  if (sliding && !T._wasSl) DRV.stats.slides++; T._wasSl = sliding; DRV.stats.maxSlip = Math.max(DRV.stats.maxSlip, ab); return true; }
// ---- THE BIKE (called from 05m bkDrive, its pure block: these are guarded there): the grip on wet / dirt, the handbrake drift
function drvBikeGrip(B) { if (!DRV.on) return 1; const s = drvSurf(B.pos.x, B.pos.z); B.surf = s; return drvGripK(s, true); }
function drvHB(B) { return DRV.on && DRV.hbOn && DRV.hb && !!B.ride; }

// ---- THE HANDBRAKE INPUT: Shift, the pad's LB while riding, the DRIFT hex on touch
function drvRiding() { return (typeof TRK !== 'undefined' && TRK.ride) || (typeof BIKE !== 'undefined' && BIKE.ride); }
function drvInput() { let pad = false; if (drvRiding()) { try { const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(g => g && g.connected); pad = !!(gp && gp.buttons[4] && gp.buttons[4].pressed); } catch (e) {} }
  DRV.hb = !!(keys.ShiftLeft || keys.ShiftRight || pad || DRV.hbTouch); DRV.padHB = pad; }
function drvBtn() { if (DRV.hbBtn) return DRV.hbBtn; const b = document.createElement('div'); b.id = 'drvDrift';
  b.innerHTML = '<svg viewBox="0 0 64 72" width="64" height="72" style="position:absolute;left:0;top:0;overflow:visible"><polygon points="32,2 61,18 61,54 32,70 3,54 3,18" fill="rgba(12,10,28,.58)" stroke="rgba(54,244,255,.9)" stroke-width="1.8"/>'
    + '<polyline points="3,27 3,18 11.5,13.3" fill="none" stroke="#ff2fc4" stroke-width="2.4" stroke-linecap="round"/><polyline points="61,45 61,54 52.5,58.7" fill="none" stroke="#ff2fc4" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M17 38c6-11 24-15 31-6" fill="none" stroke="#c8fbff" stroke-width="2.4" stroke-linecap="round"/><path d="M44 27l5 5-6.5 2" fill="none" stroke="#c8fbff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<text x="32" y="55" text-anchor="middle" font-size="9.5" font-weight="800" letter-spacing="1.5" fill="#c8fbff" font-family="ui-monospace,Menlo,monospace">DRIFT</text></svg>';
  b.style.cssText = 'position:fixed;right:22px;bottom:46%;width:64px;height:72px;z-index:7;display:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:transform .08s';
  const dn = e => { e.preventDefault(); e.stopPropagation(); DRV.hbTouch = true; b.style.transform = 'scale(.9)'; }, up = e => { e.preventDefault(); e.stopPropagation(); DRV.hbTouch = false; b.style.transform = ''; };
  b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  document.body.appendChild(b); return DRV.hbBtn = b; }
function drvBtnTick() { const want = DRV.on && DRV.hbOn && drvRiding() && !selecting && (('ontouchstart' in window) || DRV.sb), b = drvBtn(); const d = want ? 'block' : 'none'; if (b.style.display !== d) b.style.display = d; if (!want) DRV.hbTouch = false; }

// ---- SKID MARKS: one InstancedMesh of flat unit quads, a ring buffer (the oldest is overwritten)
const DRVSK = { n: 1600, last: new Map() };
function drvSkidMesh() { if (DRV.skid) return DRV.skid; const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), DRVSK.n);
  m.count = 0; m.frustumCulled = false; m.userData.noLook = true; m.name = 'drive skid marks'; m.renderOrder = 1; const c = new THREE.Color(0, 0, 0); for (let i = 0; i < DRVSK.n; i++) m.setColorAt(i, c);
  scene.add(m); return DRV.skid = m; }
const _dvM = new THREE.Matrix4(), _dvQ = new THREE.Quaternion(), _dvS = new THREE.Vector3(), _dvP = new THREE.Vector3(), _dvU = new THREE.Vector3(0, 1, 0), _dvC = new THREE.Color();
function drvMark(key, x, y, z, w, on, surf) { const L = DRVSK.last.get(key); if (!on) { DRVSK.last.delete(key); return; } if (!L) { DRVSK.last.set(key, { x, y, z }); return; }
  const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz); if (d < .3) return; if (d > 3) { DRVSK.last.set(key, { x, y, z }); return; }
  const m = drvSkidMesh(), i = DRV.skHead; DRV.skHead = (i + 1) % DRVSK.n; DRV.skN = Math.min(DRVSK.n, DRV.skN + 1); m.count = DRV.skN;
  _dvP.set((x + L.x) / 2, Math.max(y, L.y) + .025, (z + L.z) / 2); _dvQ.setFromAxisAngle(_dvU, Math.atan2(dx, dz)); _dvS.set(w, 1, d + .06); m.setMatrixAt(i, _dvM.compose(_dvP, _dvQ, _dvS));
  m.setColorAt(i, _dvC.setHex(surf === 'dirt' ? 0x3d2a1e : 0x0d0a12)); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  DRVSK.last.set(key, { x, y, z }); DRV.stats.skids++; }

// ---- PARTICLES (03 puff): the puddle splash + spray, the dirt roost, tyre smoke
const _dvA = new THREE.Vector3(), _dvB = new THREE.Vector3();
function drvFx(key, x, y, z, vx, vz, sp, slip, surf, dt) { const L = DRV.last[key] || (DRV.last[key] = { surf: null, t: 0 }); L.t += dt;
  if (surf === 'wet' && L.surf !== 'wet' && sp > 5) { DRV.stats.splashes++; for (let i = 0; i < 14 * DRV.spray; i++) { const a = rand(0, 6.283), r = rand(.4, 1);   /* the splash on entry: a ring thrown up + out */
      puff(_dvA.set(x, y + .1, z), _dvB.set(Math.sin(a) * r * 3 + vx * .25, rand(3, 6) * Math.min(1.6, sp / 12), Math.cos(a) * r * 3 + vz * .25), rand(.45, .8), .25, rand(.7, 1.3), 0xdff4ff, 0x7f8fc8, false, .8, 1.8, -7); }
    try { sfxSet('splash', Math.min(.7, .2 + sp * .025), .9, 1.1); } catch (e) {} }
  L.surf = surf; const every = surf === 'wet' ? .03 : surf === 'dirt' ? .035 : .05; if (L.t < every) return; L.t = 0;
  if (surf === 'wet' && sp > 3) { const k = Math.min(1, sp / 15); for (let i = 0; i < 2 * DRV.spray; i++) puff(_dvA.set(x + rand(-.3, .3), y + .1, z + rand(-.3, .3)), _dvB.set(-vx * .12 + rand(-1.5, 1.5), rand(1.5, 3.5) * k, -vz * .12 + rand(-1.5, 1.5)), rand(.3, .55), .15, rand(.5, .9), 0xe8f6ff, 0x8a9ad0, false, .55 * k, 2.2, -6); }
  else if (surf === 'dirt' && (sp > 6 || slip > 1.5)) { const k = Math.min(1, Math.max(sp / 18, slip / 4)); for (let i = 0; i < 2 * DRV.spray; i++) puff(_dvA.set(x + rand(-.3, .3), y + .15, z + rand(-.3, .3)), _dvB.set(-vx * .2 + rand(-1.2, 1.2), rand(1, 3) * k, -vz * .2 + rand(-1.2, 1.2)), rand(.5, .9), .3, rand(1.2, 2), 0x9a7454, 0x5e4a3c, false, .7 * k, 1.6, -3); }
  else if (!surf && slip > DRV.skidV + 1 && DRV.smoke > 0) puff(_dvA.set(x + rand(-.2, .2), y + .2, z + rand(-.2, .2)), _dvB.set(rand(-.6, .6), rand(.4, 1.2), rand(-.6, .6)), rand(.8, 1.4), .4, rand(1.6, 2.6) * DRV.smoke, 0xe6def0, 0xb8b0cc, false, .35 * Math.min(1, slip / 6), .8, .6); }

// ---- per frame: who is sliding where (the truck's rear wheels, the bike's rear tyre)
function drvVehTick(dt) {
  if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible && TRK.wheels.length) { const T = TRK, sp = Math.hypot(T.vel.x, T.vel.z), brake = T.ride && tkInput().thr < -.5 && T.speed > 6;
    for (const W of T.wheels) { if (W.front && !T.hbOn) { if (!(T.sliding && T.slipA > .5)) { drvMark('t' + W.lx + W.lz, 0, 0, 0, 0, false); continue; } }
      tkLocal(W.lx, T.mountY, W.lz, _dvA); const y = W.h, on = W.hit && (T.slipV > DRV.skidV || (T.hbOn && !W.front) || (brake && !W.front)) && T.surf !== 'wet';
      drvMark('t' + W.lx + W.lz, _dvA.x, y, _dvA.z, .42, on && W.hit, T.surf); if (!W.front && W.hit) drvFx('t' + W.lx, _dvA.x, y, _dvA.z, T.vel.x, T.vel.z, sp, T.slipV || 0, drvSurf(_dvA.x, _dvA.z), dt); } }
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.root.visible) { const B = BIKE, sp = Math.hypot(B.v.x, B.v.z), fx = Math.sin(B.yaw), fz = Math.cos(B.yaw), x = B.pos.x - fx * BKG.WB, z = B.pos.z - fz * BKG.WB;
    const lat = sp * Math.sin(B.slip || 0), s = drvSurf(x, z), on = !B.air && ((B.drift && sp > 4) || lat > DRV.skidV) && s !== 'wet';
    drvMark('b', x, B.pos.y, z, .2, on, s); if (!B.air) drvFx('b', x, B.pos.y, z, B.v.x, B.v.z, sp, lat, s, dt); } }

// ---- CONES: knocked flying by whatever drives into them, then they settle where they land (reset with the lot)
function drvConeTick(dt) { const C = DRV.cones; if (!C.length || !DRV.coneMesh) return; let dirty = false;
  const hitters = []; if (typeof TRK !== 'undefined' && TRK.root && TRK.root.visible) hitters.push([TRK.pos, TRK.vel, 2.3]); if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.root.visible) hitters.push([BIKE.pos, BIKE.v, 1]);
  if (typeof player !== 'undefined') hitters.push([player.pos, player.vel, .5]);
  for (const c of C) { for (const [p, v, r] of hitters) { const dx = c.p.x - p.x, dz = c.p.z - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(v.x, v.z); if (d > r + .35 || Math.abs(p.y - c.p.y) > 3 || sp < 1.5) continue;
      const k = Math.max(sp, 3); c.v.set(v.x * 1.05 + dx / (d || 1) * 2, 2 + k * .35, v.z * 1.05 + dz / (d || 1) * 2); c.w.set(rand(-8, 8), rand(-4, 4), rand(-8, 8)); if (!c.fly) DRV.stats.conesHit++; c.fly = true; c.p.y += .05;
      try { sfxSet('imp_plastic', Math.min(.6, .15 + sp * .02), 1.1, 1.3); } catch (e) {} }
    if (!c.fly) continue; dirty = true; c.v.y -= 24 * dt; c.p.addScaledVector(c.v, dt); c.e.x += c.w.x * dt; c.e.y += c.w.y * dt; c.e.z += c.w.z * dt;
    if (c.p.y <= c.y0) { c.p.y = c.y0; if (Math.abs(c.v.y) > 2.5) { c.v.y *= -.3; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.5); } else { c.fly = false; c.v.set(0, 0, 0); const down = Math.abs(Math.cos(c.e.x) * Math.cos(c.e.z)) < .7; c.e.x = down ? Math.PI / 2 : 0; c.e.z = 0; c.p.y = c.y0 + (down ? .2 : 0); } } }
  if (dirty) drvConeDraw(); }
const _dvE = new THREE.Euler();
function drvConeDraw() { const m = DRV.coneMesh; DRV.cones.forEach((c, i) => { _dvE.set(c.e.x, c.e.y, c.e.z); _dvQ.setFromEuler(_dvE); _dvS.set(1, 1, 1); m.setMatrixAt(i, _dvM.compose(c.p, _dvQ, _dvS)); }); m.instanceMatrix.needsUpdate = true; }

// ---- THE LOT (?sb=drive): built once she is in, over the city; every piece in the bike's shared materials (BKM.body vertex colours + BKM.glow): no new programs
const DRVC = { DK: 0x221c30, SLAB: 0x2e2840, KC: 0x22f0ff, KP: 0xff3aa0, OR: 0xff6a2a, TY: 0x1a1620, DIRT: 0x6a4e3a };
function drvBuild() { DRV.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = 'DAY';
  const P = player, S = 240, T = 1.5, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 120, C = new THREE.Vector3(P.pos.x, Y, P.pos.z), G = new THREE.Group(); G.name = 'drive lot'; G.userData.noLook = true;
  const body = [], glow = [], st = (x, z, w, h, d, y0 = Y, surf = 'metal') => STATIC.push({ min: new THREE.Vector3(C.x + x - w / 2, y0, C.z + z - d / 2), max: new THREE.Vector3(C.x + x + w / 2, y0 + h, C.z + z + d / 2), surf });
  /* the floor: the city ground's plating (the workshop pad's), one box */
  const tex = typeof GTEX !== 'undefined' && GTEX.plate ? GTEX.plate.clone() : null; if (tex) { tex.needsUpdate = true; tex.repeat.set(S / 6, S / 6); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const fl = new THREE.Mesh(new THREE.BoxGeometry(S, T, S), new THREE.MeshStandardMaterial({ color: 0xc4bed6, map: tex, roughness: .85, metalness: .1 })); fl.position.set(C.x, Y - T / 2, C.z); fl.receiveShadow = true; G.add(fl);
  STATIC.push({ min: new THREE.Vector3(C.x - S / 2, Y - T, C.z - S / 2), max: new THREE.Vector3(C.x + S / 2, Y, C.z + S / 2), surf: 'metal' });
  const B = (w, h, d, x, y, z, hex, L = body, ry = 0) => L.push(bkBox(w, h, d, C.x + x, Y + y, C.z + z, hex, 0, ry, 0));
  /* the walls: 1.4 m, a neon rail on top, painted lane dashes round the edge */
  for (const [x, z, w, d] of [[0, S / 2, S, 1.2], [0, -S / 2, S, 1.2], [S / 2, 0, 1.2, S], [-S / 2, 0, 1.2, S]]) { B(w, 1.4, d, x, .7, z, DRVC.DK); B(w + .01, .12, d + .01, x, 1.42, z, DRVC.KC, glow); st(x, z, w, 1.4, d); }
  for (let i = -110; i <= 110; i += 8) { B(4, .02, .3, i, .012, -S / 2 + 4, 0x8a84a0); B(4, .02, .3, i, .012, S / 2 - 4, 0x8a84a0); }
  /* painted lines: a centre dash down the start straight, the slalom lane edges, a box round the islands' side */
  for (let z = -100; z < 60; z += 6) B(.25, .02, 3, 0, .012, z, 0xe8e4f2); for (const x of [-9, 9]) B(.2, .02, 170, x, .012, -15, 0x9a94b0);
  for (const [x, z, w, d] of [[45, 0, 40, 50], [85, 70, 40, 50]]) { B(w, .02, .25, x, .012, z - d / 2, 0xffd04a); B(w, .02, .25, x, .012, z + d / 2, 0xffd04a); B(.25, .02, d, x - w / 2, .012, z, 0xffd04a); B(.25, .02, d, x + w / 2, .012, z, 0xffd04a); }
  /* the start line + grid boxes */ for (let i = 0; i < 12; i++) B(1.2, .02, 1.2, -6.6 + i * 1.2, .013, -88, i % 2 ? 0xe8e4f2 : 0x1a1622);
  /* PILLARS: the hairpin post (north) + the drift circle's centre post (south-east), a neon band each */
  for (const [x, z, w, h] of [[0, 72, 4, 8], [70, -70, 1.6, 5]]) { B(w, h, w, x, h / 2, z, DRVC.DK); B(w + .05, .3, w + .05, x, h * .55, z, DRVC.KP, glow); B(w + .05, .12, w + .05, x, h - .1, z, DRVC.KC, glow); st(x, z, w, h, w); }
  /* ISLANDS: low kerbed slabs (.22 m: the wheels ride over, the bike steps up): cyan / magenta kerb blocks round the rim */
  for (const [x, z, w, d] of [[45, 0, 30, 40], [85, 70, 30, 40]]) { B(w, .22, d, x, .11, z, DRVC.SLAB); st(x, z, w, .22, d);
    for (const side of [-1, 1]) { for (let u = -w / 2 + 1; u < w / 2; u += 2) B(1.96, .26, .6, x + u, .13, z + side * (d / 2 - .3), (Math.round(u) / 2) % 2 ? DRVC.KC : DRVC.KP, glow); for (let u = -d / 2 + 1; u < d / 2; u += 2) B(.6, .26, 1.96, x + side * (w / 2 - .3), .13, z + u, (Math.round(u) / 2) % 2 ? DRVC.KC : DRVC.KP, glow); } }
  /* THE DIRT patch (north-west): a vertex-coloured mottled sheet, mud puddles, tyre walls on its open side */
  { const dx0 = -75, dz0 = 40, dw = 50, dd = 80, gD = new THREE.PlaneGeometry(dw, dd, 50, 80); gD.rotateX(-Math.PI / 2); const pa = gD.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, .03 + (Math.sin(pa.getX(i) * 1.3) * Math.cos(pa.getZ(i) * 1.1) + 1) * .012); gD.translate(C.x + dx0, Y, C.z + dz0); gD.computeVertexNormals(); bkCol(gD, DRVC.DIRT);
    const ca = gD.attributes.color; for (let i = 0; i < ca.count; i++) { const n = (Math.sin(i * 12.9898) * 43758.5453) % 1, k = .78 + Math.abs(n) * .4; ca.setXYZ(i, ca.getX(i) * k, ca.getY(i) * k, ca.getZ(i) * k); } body.push(gD);
    DRV.patches.push({ t: 'dirt', x: C.x + dx0, z: C.z + dz0, w: dw, d: dd });
    for (let z = dz0 - dd / 2 + 3; z < dz0 + dd / 2 - 3; z += 1.3) { if (Math.abs(z - 20) < 6 || Math.abs(z - 62) < 6) continue; const tg = new THREE.CylinderGeometry(.62, .62, .8, 10); tg.translate(C.x + dx0 + dw / 2 + .7, Y + .4, C.z + z); body.push(bkCol(tg, DRVC.TY)); const tb = new THREE.CylinderGeometry(.64, .64, .1, 10); tb.translate(C.x + dx0 + dw / 2 + .7, Y + .55, C.z + z); glow.push(bkCol(tb, DRVC.KP)); st(dx0 + dw / 2 + .7, z, 1.24, .8, 1.24); }
    for (const [x, z, rx, rz] of [[-82, 30, 6, 4], [-66, 58, 5, 3.5], [-88, 66, 4, 3], [-70, 12, 4.5, 3]]) drvPuddle(G, C, x, z, rx, rz, .045, true); }
  /* TARMAC puddles */ for (const [x, z, rx, rz] of [[-28, -40, 7, 4], [-34, -12, 5, 5], [40, 42, 6, 3], [10, 20, 4, 6]]) drvPuddle(G, C, x, z, rx, rz, .02, false);
  /* CONES: the slalom (the start straight), gates by the islands, the drift circle's ring */
  const cones = []; for (let i = 0; i < 8; i++) cones.push([i % 2 ? 4 : -4, -70 + i * 12]); for (const [x, z] of [[25, -24], [25, 24], [65, 24], [65, -24], [62, 46], [62, 94], [108, 94], [108, 46]]) cones.push([x, z]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; cones.push([70 + Math.sin(a) * 14, -70 + Math.cos(a) * 14]); } for (const [x, z] of [[-6, 64], [6, 64], [-6, 80], [6, 80]]) cones.push([x, z]);
  { const cg = mergeGeometries([bkCol(new THREE.CylinderGeometry(.05, .27, .7, 10).translate(0, .38, 0), DRVC.OR), bkCol(new THREE.CylinderGeometry(.19, .23, .12, 10).translate(0, .3, 0), 0xf2eefa), bkBox(.62, .05, .62, 0, .025, 0, DRVC.DK)]);
    const m = DRV.coneMesh = new THREE.InstancedMesh(cg, BKM.body, cones.length); m.frustumCulled = false; m.castShadow = true; m.userData.noLook = true; m.name = 'drive cones'; G.add(m);
    DRV.cones = cones.map(([x, z]) => ({ p: new THREE.Vector3(C.x + x, Y, C.z + z), y0: Y, v: new THREE.Vector3(), w: new THREE.Vector3(), e: new THREE.Vector3(), fly: false, home: [C.x + x, C.z + z] })); drvConeDraw(); }
  const mb = new THREE.Mesh(mergeGeometries(body), BKM.body); mb.receiveShadow = true; mb.castShadow = true; G.add(mb); const mg = new THREE.Mesh(mergeGeometries(glow), BKM.glow); G.add(mg); body.forEach(q => q.dispose()); glow.forEach(q => q.dispose());
  scene.add(G); DRV.lot = { G, C, Y, S, home: new THREE.Vector3(C.x, Y + .2, C.z - 95) };
  P.pos.copy(DRV.lot.home); P.vel.set(0, 0, 0); P.yaw = 0; try { camYaw = 0; } catch (e) {} P.safe = P.pos.clone(); P.grounded = true;
  drvParkAll(); try { lootToast('DRIVE LOT: TRUCK ON THE LEFT, BIKE ON THE RIGHT -- SHIFT / LB / DRIFT = HANDBRAKE', 0x7fe8ff); } catch (e) {}
  DRV.draws = 3 + G.children.length; DRV.tris = 0; G.traverse(o => { if (o.geometry) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; DRV.tris += o.isInstancedMesh ? n * o.count : n; } }); DRV.tris = Math.round(DRV.tris);
  try { for (const o of G.children) if (typeof pickWarm === 'function') pickWarm(o); } catch (e) {} }
const DRVPM = { mat: null, mud: null };   /* the puddles: near-mirrors of the sky (a metal takes its reflection's tint from its colour: a light tint, the mud's brown) */
function drvPuddle(G, C, x, z, rx, rz, y, mud) { if (!DRVPM.mat) { DRVPM.mat = new THREE.MeshStandardMaterial({ color: 0xa4a6d4, roughness: .04, metalness: 1, envMapIntensity: 1.25 }); DRVPM.mud = new THREE.MeshStandardMaterial({ color: 0x8c7464, roughness: .1, metalness: 1, envMapIntensity: 1 }); }
  const g = new THREE.CircleGeometry(1, 28); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mud ? DRVPM.mud : DRVPM.mat); m.scale.set(rx, 1, rz); m.position.set(C.x + x, C.y + y, C.z + z); m.receiveShadow = true; m.userData.noLook = true; G.add(m);
  DRV.patches.push({ t: 'wet', x: C.x + x, z: C.z + z, rx: rx * .92, rz: rz * .92, mud }); }
/* park the truck + the bike at the start (and back there if one falls off the lot) */
function drvParkAll() { const L = DRV.lot; if (!L) return; try { if (typeof TRK !== 'undefined' && TRK.on) { if (!TRK.root) tkModel(); TRK.root.visible = true; tkPlace(new THREE.Vector3(L.C.x - 7, L.Y, L.C.z - 98), 0); } } catch (e) { console.warn('drive truck', e); }
  try { const Bk = typeof BIKE !== 'undefined' ? BIKE : null; if (Bk && Bk.root) { for (const d of Bk.decoys) { d.root.visible = false; scene.remove(d.root); } Bk.decoys = []; if (Bk.ride) bikeOff(false); Bk.pos.set(L.C.x + 6, L.Y, L.C.z - 98); Bk.yaw = Bk.camYaw = 0; Bk.v.set(0, 0, 0); Bk.speed = 0; Bk.air = false; Bk.camSnap = true; } } catch (e) { console.warn('drive bike', e); } }
function drvKeep() { const L = DRV.lot; if (!L) return; const P = player;
  if (P.pos.y < L.Y - 30 && !drvRiding()) { P.pos.copy(L.home); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); }
  if (typeof TRK !== 'undefined' && TRK.root && TRK.pos.y < L.Y - 30) { const r = TRK.ride; if (r) tkOff(P, false); tkPlace(new THREE.Vector3(L.C.x - 7, L.Y, L.C.z - 98), 0); P.pos.copy(L.home); }
  if (typeof BIKE !== 'undefined' && BIKE.root && BIKE.pos.y < L.Y - 30) { if (BIKE.ride) bikeOff(false); BIKE.pos.set(L.C.x + 6, L.Y, L.C.z - 98); BIKE.v.set(0, 0, 0); BIKE.speed = 0; BIKE.yaw = 0; P.pos.copy(L.home); } }
function drvReset() { for (const c of DRV.cones) { c.p.set(c.home[0], c.y0, c.home[1]); c.v.set(0, 0, 0); c.e.set(0, 0, 0); c.fly = false; } if (DRV.coneMesh) drvConeDraw(); if (DRV.skid) { DRV.skN = 0; DRV.skHead = 0; DRV.skid.count = 0; } drvParkAll(); }

update = (up => function (dt) { const r = up.apply(this, arguments);
  try { if (DRV.sb && !DRV.built && model && !selecting && !document.getElementById('load')) drvBuild(); drvInput(); drvBtnTick(); if (!selecting) { drvVehTick(Math.min(dt, .05)); drvConeTick(Math.min(dt, .05)); if (DRV.lot) drvKeep(); } }
  catch (e) { if (DRV.err++ < 3) console.warn('drive', e); } return r; })(update);

setTimeout(() => { if (window.JAX) window.JAX.drive = { DRV, surf: drvSurf, reset: drvReset, park: drvParkAll, hb: v => { DRV.hbTouch = !!v; } };
  if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIVE: ' + (DRV.on ? 'FUN ON (tyres let go past ' + DRV.latG.toFixed(2) + ' g: slides + catches, wet / dirt grip, skids, splashes)' : 'FUN OFF (the old grip)'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.on = !DRV.on; try { localStorage.setItem('jax.drvfun', DRV.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'), lb = () => b.textContent = 'DRIFT HANDBRAKE: ' + (DRV.hbOn ? 'ON (SHIFT / pad LB / the DRIFT hex while riding)' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DRV.hbOn = !DRV.hbOn; try { localStorage.setItem('jax.drvhb', DRV.hbOn ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('VEHICLES', b); }
  { const b = document.createElement('button'); b.textContent = 'DRIVE LOT: RESET (cones up, skids cleared, vehicles to the start)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drvReset(); }); perfRow('VEHICLES', b); }
  const f2 = v => v.toFixed(2);
  for (const [lbl, k, st, lo, hi] of [['DRIVE TYRE GRIP (g)', 'latG', .05, .3, 3], ['DRIVE HANDBRAKE GRIP x', 'hbGrip', .02, .05, 1], ['DRIVE HANDBRAKE YAW', 'hbYaw', .1, 0, 5], ['DRIVE SELF-ALIGN', 'align', .1, 0, 8],
    ['DRIVE POWER-SLIDE YAW', 'powerYaw', .1, 0, 4], ['DRIVE SLIDE SCRUB', 'scrub', .05, 0, 3], ['DRIVE SLIDE BODY ROLL', 'slideRoll', .05, 0, 2], ['DRIVE WET GRIP x (truck)', 'wetG', .02, .1, 1], ['DRIVE DIRT GRIP x (truck)', 'dirtG', .02, .1, 1],
    ['DRIVE WET GRIP x (bike)', 'bikeWet', .02, .1, 1], ['DRIVE DIRT GRIP x (bike)', 'bikeDirt', .02, .1, 1], ['DRIVE SKID FROM (m/s sideways)', 'skidV', .1, .3, 8], ['DRIVE TYRE SMOKE x', 'smoke', .1, 0, 3], ['DRIVE SPRAY x', 'spray', .1, 0, 3]])
    perfStep(lbl, () => DRV[k], v => { DRV[k] = v; drvSave(); }, st, lo, hi, f2, 'VEHICLES'); }, 0);
