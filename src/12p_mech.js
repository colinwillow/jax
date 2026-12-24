// ================================================================ THE XMECH XMECH (Colin: "a XMECH SUIT / EXOSKELETON XMECH she can climb into ... go up to and hold to get into
// ... really loud and big and crushing through walls"; a proper model comes later -- this is the BLOCKOUT: bevelled parts, the house palette, neon strips, ~4.1 m).
// BUILD 1 (this): get in / walk / get out + the arm guns + HP / wreck.
//   GET IN   walk up to it (XMECH.reach m) and HOLD interact (the pickup hold: still right thumb, G, gamepad X; the gold ring): her guns holster (12n),
//            the parked XO KNEELS with its chest doors open; she JUMPS up in an arc and drops straight down into the cockpit tub, the doors swing shut round her,
//            the fists close and it STANDS (Colin's concept 02); the camera eases back and up. Her head and shoulders out over the rim, hands on two grips inside
//   DRIVE    the controls she has on foot: the left stick walks it (HEAVY: the stick low-passed, a walk's top speed, the legs turn slowly while the torso
//            follows her aim), the right pad aims + fires -- the two arm guns at the crosshair's point (09 fireBullet, GUNS.mg), alternating, barrels spinning.
//            The legs are two-bone IK onto PLANTED feet (a gait planner: a foot lifts when the hip has left it XMECH.trig m behind, swings ahead on an arc,
//            lands): every footfall a heavy STOMP (thud + clank + a hydraulic hiss, varied; a haptic tick) and a puff of dust -- no screen shake (03 SUBTLE: steps never shake)
//   GET OUT  HOLD G / gamepad X again (or the shared EXIT button, 05l): it kneels, the doors open, she jumps out forward, her gun comes back
//   HP       it takes the hits meant for her (12e enAbsorbMe); at 0 it WRECKS: she is thrown clear, explosions, a scorched hulk, a new one after XMECH.respawn s
// Placed: ?sb=workshop (05zk's pad), the city (near her start), and a perf DEBUG spawn row (XMECH: SPAWN IN FRONT). Debug: JAX.mech = { XMECH, spawn(), board(), out(), stat() }.
// BUILD 2 (next): shoulder heat-seeking missiles + the stomp / charge that smashes block walls and fractured buildings.
const XMECH = { merge: (() => { try { return localStorage.getItem('jax.xomerge') !== '0'; } catch (e) { return true; } })(), on: true, list: [], cur: null, reach: 3.2, hold: 0, holdT: .45, armT: 0, exitHold: 0, exitT: .5, speed: .36, stickK: 2.6, turn: 1.5, torsoK: 7, stride: 1.25, trig: .62, stepT: .46, lift: .38,
  hang: 1.15, hpMax: 600, respawn: 12, fireCd: .075, mgCd: .045, spinUp: 16, camK: 0, cDist: 2.6, cHgt: 1.25, cSide: .4, cLook: 4, suitH: 4.2, boardJ: .72, outA: .38, outJ: .7, jumpH: 2.6, hipUp: .95, kneel: .55, guns: 'MINIGUN ARMS', fist: 1.25, splay: .14, err: 0, steps: 0, shots: 0, city: true, sbW: /[?&]sb=workshop\b/.test(location.search), placed: false };
try { const s = JSON.parse(localStorage.getItem('jax.mech') || '{}'); for (const k of ['speed', 'stepT', 'cDist', 'cHgt', 'city', 'guns2']) if (s[k] != null) XMECH[k === 'guns2' ? 'guns' : k] = s[k]; } catch (e) {}
function mcSave() { try { localStorage.setItem('jax.mech', JSON.stringify({ speed: XMECH.speed, stepT: XMECH.stepT, cDist: XMECH.cDist, cHgt: XMECH.cHgt, guns2: XMECH.guns, city: XMECH.city })); } catch (e) {} }
const mcSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _mcA = new THREE.Vector3(), _mcB = new THREE.Vector3(), _mcC = new THREE.Vector3(), _mcD = new THREE.Vector3(), _mcQ = new THREE.Quaternion();
// ---- the blockout parts: bevelled boxes (an extruded rounded rect), the palette
function mcBox(w, h, d, r = .05) { r = Math.min(r, w / 2 - .005, h / 2 - .005, d / 2 - .005); const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g; }
/* a bevelled prism from a 2D outline (x, y points), extruded along z and centred on it */
function mcPrism(pts, d, r = .04) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -Math.max(.01, d - 2 * r) / 2); g.computeVertexNormals(); return g; }
const mcTrapPts = (wt, wb, h) => [[-wb / 2, -h / 2], [wb / 2, -h / 2], [wt / 2, h / 2], [-wt / 2, h / 2]];
const mcOctPts = (w, h, c) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];
/* (Colin's XO concept 02, images/reference/exosuit/xo_mech_concept_02_colin.png) dark PLUM hull, tan / peach edge plates, hot PINK neon strips (pink = the good side),
   small cyan lights, white stencils ('08', the skull, '0827') */
const XMCM = (() => { const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const dec = t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const n08 = cv(128, 128, (g, w, h) => { g.fillStyle = '#f4eef6'; g.font = '900 78px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('08', w / 2, h / 2 + 4); g.fillStyle = '#ff3aa0'; g.fillRect(14, 104, 100, 9); });
  const skull = cv(128, 128, (g, w, h) => { g.strokeStyle = '#f4eef6'; g.lineWidth = 7; g.strokeRect(10, 10, 108, 108); g.fillStyle = '#f4eef6'; g.save(); g.translate(64, 60);
    for (const a of [.75, -.75]) { g.save(); g.rotate(a); g.fillRect(-40, -5, 80, 10); g.beginPath(); g.arc(-42, -6, 6, 0, 7); g.arc(-42, 6, 6, 0, 7); g.arc(42, -6, 6, 0, 7); g.arc(42, 6, 6, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.arc(0, -6, 24, 0, Math.PI * 2); g.fill(); g.fillRect(-14, 10, 28, 16); g.fillStyle = '#2a1830'; g.beginPath(); g.arc(-9, -7, 7, 0, 7); g.arc(9, -7, 7, 0, 7); g.fill(); g.beginPath(); g.moveTo(0, 2); g.lineTo(-4, 9); g.lineTo(4, 9); g.fill();
    for (const x of [-7, 0, 7]) g.fillRect(x - 1.5, 17, 3, 9); g.restore(); g.fillStyle = '#f4eef6'; for (const x of [30, 98]) { g.beginPath(); g.moveTo(x, 98); g.lineTo(x + 5, 110); g.lineTo(x - 6, 103); g.lineTo(x + 6, 103); g.lineTo(x - 5, 110); g.closePath(); g.fill(); } });
  const sten = cv(128, 64, (g, w, h) => { g.fillStyle = '#f4eef6'; g.font = '800 30px Impact, Arial Black, sans-serif'; g.textBaseline = 'top'; g.fillText('0827', 8, 4); g.fillRect(8, 40, 52, 5); g.fillRect(8, 50, 34, 5); g.fillStyle = '#ff3aa0'; g.fillRect(84, 8, 34, 8); });
  const hz = cv(64, 64, (g) => { g.fillStyle = '#24182c'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ff3a9a'; for (let k = -64; k < 128; k += 24) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 12, 0); g.lineTo(k + 12 - 64, 64); g.lineTo(k - 64, 64); g.closePath(); g.fill(); } }); hz.wrapS = hz.wrapT = THREE.RepeatWrapping; hz.repeat.set(3, 1);
  const M = { hull: new THREE.MeshStandardMaterial({ color: 0x573468, roughness: .55, metalness: .4 }), deep: new THREE.MeshStandardMaterial({ color: 0x2a1a32, roughness: .5, metalness: .55 }),
    tan: new THREE.MeshStandardMaterial({ color: 0xdca27c, roughness: .62, metalness: .2 }), dark: new THREE.MeshStandardMaterial({ color: 0x221c28, roughness: .42, metalness: .8 }), joint: new THREE.MeshStandardMaterial({ color: 0x4a3c56, roughness: .35, metalness: .85 }),
    hazard: new THREE.MeshStandardMaterial({ color: 0xffffff, map: hz, roughness: .6, metalness: .3 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .28, 1.35), toneMapped: false }), cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2.3, 2.7), toneMapped: false }),
    d08: dec(n08), dskull: dec(skull), dsten: dec(sten), wreck: new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: .9, metalness: .2 }) };
  const fx = (star) => cv(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 1, 64, 64, 62); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(.1, 'rgba(255,210,140,.95)'); gr.addColorStop(.4, 'rgba(255,110,170,.6)'); gr.addColorStop(1, 'rgba(255,60,150,0)');
    g.fillStyle = gr; if (star) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .2, r = i % 2 ? 7 : (i % 4 ? 44 : 62); g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); } else { g.beginPath(); g.moveTo(64, 0); g.quadraticCurveTo(100, 64, 64, 128); g.quadraticCurveTo(28, 64, 64, 0); g.fill(); } });
  M.flash = new THREE.MeshBasicMaterial({ map: fx(false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }); M.flashF = new THREE.MeshBasicMaterial({ map: fx(true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  M.lit = [M.neon, M.cyan, M.flash, M.flashF]; M.decals = [M.d08, M.dskull, M.dsten]; return M; })();
function mcMesh(g, m, x = 0, y = 0, z = 0, p) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !XMCM.lit.includes(m) && !XMCM.decals.includes(m); if (p) p.add(o); return o; }
function mcDecal(m, w, h, x, y, z, ry, p) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; o.renderOrder = 2; p.add(o); return o; }
/* a ribbed hose along a curve (a tube + rings) */
function mcHose(pts, r, m, rings, p) { const c = new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(...v))); mcMesh(new THREE.TubeGeometry(c, 24, r, 8, false), m, 0, 0, 0, p);
  for (let i = 1; i <= rings; i++) { const u = i / (rings + 1), q = c.getPointAt(u), t = c.getTangentAt(u), o = mcMesh(new THREE.TorusGeometry(r * 1.15, r * .35, 6, 12), XMCM.dark, q.x, q.y, q.z, p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t); } }
/* THE XO, brawler cut (concept 02): she JUMPS up and drops into the open cockpit in its chest -- a trapezoid tub with ribbed front doors that swing shut round her, her
   head and shoulders out over the rim, the domed sensor behind her. Big rounded-octagon shoulder pads ('08' / the skull), long segmented arms ending in heavy FISTS with
   twin barrels on each forearm, a twin-barrel GATLING on the right hip fed by a ribbed hose over the shoulder, chunky legs (round knee drums, armoured shins with pink strips,
   wide treaded feet). Parked it KNEELS with its doors open and its hands open; she lands in, it clamps, closes its fists and stands. Perf: XO GUNS (BOTH / GUN ARMS / GATLING). */
function mcBuild(pos, yaw) { const M = { root: new THREE.Group(), pos: pos.clone(), yaw, legYaw: yaw, torsoYaw: yaw, hp: XMECH.hpMax, st: 'park', t: 0, legs: [], guns: [], vel: new THREE.Vector3(), bob: 0, spin: 0, gunT: 0, side: 0, home: pos.clone(), homeYaw: yaw, clamp: 0, stand: 0, doors: [], fingers: [], barrels: [] };
  const R = M.root; R.name = 'mech'; scene.add(R); M.hipH = 1.9;
  const pelvis = new THREE.Group(); pelvis.position.y = M.hipH; R.add(pelvis); M.pelvis = pelvis;
  /* the hip block, the front skirt with its '0827' stencil, the side hubs */
  mcMesh(mcBox(1.05, .36, .72, .08), XMCM.deep, 0, 0, -.02, pelvis); { const sk = mcMesh(mcPrism(mcTrapPts(.66, .46, .4), .09, .03), XMCM.tan, 0, -.14, .4, pelvis); sk.rotation.x = .14; mcDecal(XMCM.dsten, .4, .2, 0, -.12, .456, 0, pelvis).rotation.x = .14; }
  for (const s of [-1, 1]) { mcMesh(new THREE.CylinderGeometry(.21, .21, .2, 20), XMCM.joint, s * .58, -.04, 0, pelvis).rotation.z = Math.PI / 2; const rg = mcMesh(new THREE.TorusGeometry(.17, .022, 6, 20), XMCM.neon, s * .69, -.04, 0, pelvis); rg.rotation.y = Math.PI / 2; }
  /* the legs: hip drum -> armoured thigh -> the round KNEE drum (tan cap, pink ring) -> the shin (front plate, two pink strips) -> the wide treaded foot */
  for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * .6, -.05, 0); pelvis.add(hip);
    mcMesh(mcBox(.42, .78, .5, .08), XMCM.hull, 0, -.46, 0, hip); mcMesh(mcBox(.07, .56, .4, .025), XMCM.tan, s * .23, -.46, 0, hip); mcMesh(mcBox(.3, .1, .06, .02), XMCM.tan, 0, -.22, .26, hip);
    const knee = new THREE.Group(); knee.position.y = -.95; hip.add(knee);
    mcMesh(new THREE.CylinderGeometry(.25, .25, .44, 22), XMCM.dark, 0, 0, 0, knee).rotation.z = Math.PI / 2; mcMesh(new THREE.CylinderGeometry(.18, .18, .05, 22), XMCM.tan, s * .23, 0, 0, knee).rotation.z = Math.PI / 2;
    { const rg = mcMesh(new THREE.TorusGeometry(.215, .022, 6, 22), XMCM.neon, s * .225, 0, 0, knee); rg.rotation.y = Math.PI / 2; } mcMesh(new THREE.CylinderGeometry(.07, .07, .06, 12), XMCM.joint, s * .26, 0, 0, knee).rotation.z = Math.PI / 2;
    mcMesh(mcBox(.5, .82, .54, .08), XMCM.hull, 0, -.5, 0, knee); { const pl = mcMesh(mcPrism(mcTrapPts(.46, .36, .66), .08, .03), XMCM.tan, 0, -.42, .29, knee); pl.rotation.x = -.05; }
    for (const x of [-.09, .09]) mcMesh(mcBox(.05, .44, .03, .012), XMCM.neon, x, -.44, .34, knee); mcMesh(mcBox(.06, .5, .42, .025), XMCM.deep, s * .27, -.5, 0, knee); mcMesh(mcBox(.08, .16, .5, .03), XMCM.joint, s * .2, -.86, 0, knee);
    const ank = new THREE.Group(); ank.position.y = -.95; knee.add(ank); mcMesh(new THREE.CylinderGeometry(.13, .13, .36, 16), XMCM.joint, 0, 0, 0, ank).rotation.z = Math.PI / 2;
    const foot = new THREE.Group(); foot.position.set(0, -.14, 0); ank.add(foot); mcMesh(mcBox(.66, .2, 1.0, .07), XMCM.deep, 0, 0, .08, foot);
    for (let k = 0; k < 7; k++) mcMesh(mcBox(.68, .05, .08, .015), XMCM.dark, 0, -.125, -.36 + k * .145, foot);   /* the treads */
    mcMesh(mcBox(.6, .15, .24, .05), XMCM.tan, 0, .04, .5, foot); mcMesh(mcBox(.46, .16, .5, .05), XMCM.hull, 0, .16, -.02, foot); mcMesh(mcBox(.4, .035, .02, .01), XMCM.neon, 0, .05, .625, foot); mcMesh(mcBox(.62, .06, .14, .02), XMCM.hazard, 0, .04, -.4, foot);
    M.legs.push({ s, hip, knee, ank, foot, a: .95, b: .95, plant: null, step: null, down: true }); }
  /* the upper frame (turns with her aim): the cockpit TUB -- floor, back wall (the domed sensor on top), flared side walls, the two ribbed front DOORS on side hinges */
  const torso = new THREE.Group(); torso.position.y = .17; pelvis.add(torso); M.torso = torso;
  M.floor = new THREE.Object3D(); M.floor.position.set(0, .02, .02); torso.add(M.floor); M.hipC = new THREE.Object3D(); M.hipC.position.set(0, XMECH.hipUp, .02); torso.add(M.hipC);
  mcMesh(mcBox(1.05, .16, .78, .05), XMCM.deep, 0, -.06, .02, torso);
  mcMesh(mcPrism(mcTrapPts(1.6, 1.08, 1.3), .3, .06), XMCM.hull, 0, .6, -.37, torso); for (let k = 0; k < 4; k++) mcMesh(mcBox(1.0 + k * .1, .05, .04, .015), XMCM.dark, 0, .28 + k * .22, -.2, torso);
  for (const s of [-1, 1]) { const w = mcMesh(mcBox(.26, .9, .74, .06), XMCM.hull, s * .62, .44, .02, torso); w.rotation.z = -s * .2; const t = mcMesh(mcBox(.3, .07, .76, .025), XMCM.tan, s * .72, .9, .02, torso); t.rotation.z = -s * .2;
    mcMesh(mcBox(.03, .36, .03, .01), XMCM.cyan, s * .76, .44, .4, torso).rotation.z = -s * .2; }
  mcMesh(mcBox(1.12, .38, .12, .04), XMCM.hull, 0, .12, .42, torso); mcMesh(mcBox(1.0, .05, .03, .01), XMCM.neon, 0, .3, .485, torso);   /* the fixed lower front panel (the gatling's mount) */
  for (const s of [-1, 1]) { const dg = new THREE.Group(); dg.position.set(s * .72, 0, .42); torso.add(dg); const half = [[-s * .14, .32], [-s * .72, .32], [-s * .72, .9], [0, .96], [0, .46]];
    mcMesh(mcPrism(half, .13, .035), XMCM.hull, 0, 0, 0, dg); for (let k = 0; k < 3; k++) mcMesh(mcBox(.56, .045, .05, .015), XMCM.deep, -s * .4, .46 + k * .16, .085, dg);
    mcMesh(mcBox(.08, .62, .1, .03), XMCM.tan, -s * .03, .8, .04, dg); mcMesh(mcBox(.035, .3, .02, .01), XMCM.neon, -s * .64, .78, .08, dg); M.doors.push({ s, g: dg }); }
  /* the domed sensor head on the back wall, its cyan eye; the spine pack behind (cyan cells, pink vents, the hazard band) */
  { const hd = new THREE.Group(); hd.position.set(0, 1.3, -.4); torso.add(hd); mcMesh(new THREE.CylinderGeometry(.2, .24, .12, 18), XMCM.dark, 0, 0, 0, hd); mcMesh(new THREE.SphereGeometry(.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), XMCM.deep, 0, .06, 0, hd);
    mcMesh(new THREE.CylinderGeometry(.05, .05, .03, 14), XMCM.cyan, 0, .12, .15, hd).rotation.x = Math.PI / 2 - .3; M.head = hd; }
  mcMesh(mcBox(.95, .78, .32, .08), XMCM.deep, 0, .7, -.66, torso); mcMesh(mcBox(.97, .1, .34, .03), XMCM.hazard, 0, .3, -.66, torso); for (const s of [-1, 1]) { mcMesh(mcBox(.08, .36, .03, .01), XMCM.cyan, s * .2, .78, -.83, torso); mcMesh(mcBox(.2, .05, .03, .01), XMCM.neon, s * .36, .95, -.83, torso); }
  mcMesh(mcBox(2.05, .26, .42, .07), XMCM.dark, 0, 1.2, -.42, torso);   /* the shoulder yoke behind her */
  /* the arms: the octagon shoulder PAD ('08' on its right, the skull on its left), a segmented upper arm, the elbow drum, the armoured forearm with its twin BARRELS on top, the FIST */
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 1.12, 1.18, -.18); torso.add(sh);
    const pad = new THREE.Group(); pad.position.set(s * .1, .16, .02); sh.add(pad); pad.rotation.y = s * .32; mcMesh(mcPrism(mcOctPts(.92, .8, .22), .64, .07), XMCM.hull, 0, 0, 0, pad); mcMesh(mcPrism(mcOctPts(.98, .86, .24), .3, .05), XMCM.tan, 0, 0, -.12, pad);
    mcDecal(s < 0 ? XMCM.d08 : XMCM.dskull, .46, .46, 0, .04, .325, 0, pad); mcMesh(mcBox(.5, .045, .02, .01), XMCM.neon, 0, -.27, .33, pad); mcMesh(mcBox(.045, .36, .02, .01), XMCM.neon, -s * .4, .02, .33, pad);
    mcMesh(mcBox(.34, .34, .36, .07), XMCM.dark, s * .06, -.32, 0, sh); mcMesh(mcBox(.3, .3, .32, .06), XMCM.hull, s * .06, -.6, 0, sh); mcMesh(mcBox(.06, .26, .3, .02), XMCM.tan, s * .23, -.6, 0, sh);
    mcMesh(new THREE.CylinderGeometry(.17, .17, .36, 18), XMCM.joint, s * .06, -.84, 0, sh).rotation.z = Math.PI / 2;
    const fore = new THREE.Group(); fore.position.set(s * .06, -.86, 0); sh.add(fore); mcMesh(mcBox(.52, .5, .88, .1), XMCM.hull, 0, -.02, .4, fore); mcMesh(mcBox(.44, .08, .62, .03), XMCM.tan, 0, .24, .36, fore);
    for (const x of [-1, 1]) mcMesh(mcBox(.02, .06, .62, .01), XMCM.neon, x * .27, -.04, .42, fore); mcMesh(mcBox(.12, .3, .5, .04), XMCM.tan, s * .25, -.06, .4, fore);
    const gun = new THREE.Group(); gun.position.set(0, .4, .42); fore.add(gun); mcMesh(mcBox(.36, .22, .56, .06), XMCM.dark, 0, 0, 0, gun); mcMesh(mcBox(.04, .03, .4, .01), XMCM.neon, 0, .115, -.02, gun); const mz = [];
    for (const x of [-.085, .085]) { mcMesh(new THREE.CylinderGeometry(.065, .065, .72, 14), XMCM.joint, x, 0, .55, gun).rotation.x = Math.PI / 2; mcMesh(new THREE.CylinderGeometry(.085, .085, .14, 14), XMCM.dark, x, 0, .9, gun).rotation.x = Math.PI / 2; const o = new THREE.Object3D(); o.position.set(x, 0, .98); gun.add(o); mz.push(o); }
    const hand = new THREE.Group(); hand.position.set(0, -.06, .86); fore.add(hand); mcMesh(mcBox(.44, .36, .32, .08), XMCM.dark, 0, 0, .12, hand); mcMesh(mcBox(.46, .12, .14, .04), XMCM.tan, 0, .13, .25, hand);
    for (let f = 0; f < 4; f++) { const fg = new THREE.Group(); fg.position.set(-.16 + f * .107, -.02, .27); hand.add(fg); mcMesh(mcBox(.095, .11, .17, .03), XMCM.joint, 0, 0, .08, fg);
      const f2 = new THREE.Group(); f2.position.set(0, 0, .16); fg.add(f2); mcMesh(mcBox(.09, .1, .15, .03), XMCM.deep, 0, 0, .07, f2); M.fingers.push({ a: fg, b: f2, th: false, s }); }
    { const tg = new THREE.Group(); tg.position.set(-s * .23, -.04, .14); hand.add(tg); mcMesh(mcBox(.11, .11, .22, .03), XMCM.joint, 0, 0, .1, tg); M.fingers.push({ a: tg, b: null, th: true, s }); }
    /* (Colin, 2244: 'the ARMS AS MINIGUNS') MINIGUN ARMS: in place of the fist, a big six-barrel cluster on a motor drum (spins up when firing), its muzzle FLASH */
    const mg = new THREE.Group(); mg.position.set(0, -.04, .84); fore.add(mg); mcMesh(new THREE.CylinderGeometry(.22, .24, .34, 20), XMCM.dark, 0, 0, .1, mg).rotation.x = Math.PI / 2; mcMesh(new THREE.CylinderGeometry(.245, .245, .07, 20), XMCM.tan, 0, 0, -.02, mg).rotation.x = Math.PI / 2;
    { const rg = mcMesh(new THREE.TorusGeometry(.225, .02, 6, 22), XMCM.neon, 0, 0, .2, mg); } mcMesh(mcBox(.16, .22, .3, .04), XMCM.hull, s * .26, -.02, .06, mg); mcMesh(mcBox(.03, .12, .02, .01), XMCM.cyan, s * .345, 0, .1, mg);
    const mgs = new THREE.Group(); mgs.position.z = .28; mg.add(mgs); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, b = mcMesh(new THREE.CylinderGeometry(.038, .038, 1.0, 10), XMCM.joint, Math.cos(a) * .115, Math.sin(a) * .115, .5, mgs); b.rotation.x = Math.PI / 2; }
    mcMesh(new THREE.CylinderGeometry(.05, .05, 1.02, 10), XMCM.dark, 0, 0, .5, mgs).rotation.x = Math.PI / 2; for (const z of [.12, .55, .96]) mcMesh(new THREE.CylinderGeometry(.17, .17, .05, 18), z > .9 ? XMCM.tan : XMCM.dark, 0, 0, z, mgs).rotation.x = Math.PI / 2;
    const mgz = new THREE.Object3D(); mgz.position.set(0, 0, 1.36); mg.add(mgz); const fl = new THREE.Group(); fl.position.copy(mgz.position); mg.add(fl); for (const r of [0, Math.PI / 2]) { const g2 = new THREE.Group(); g2.rotation.z = r; const pl = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.1), XMCM.flash); pl.position.z = .45; pl.rotation.x = Math.PI / 2; g2.add(pl); fl.add(g2); } { const f2 = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62), XMCM.flashF); fl.add(f2); }   /* (a spiked star, never a glowing ball) */ fl.visible = false;
    fore.rotation.x = XMECH.hang; fore.scale.setScalar(XMECH.fist); M.guns.push({ s, sh, fore, hand, gun, mz, mg, mgs, mgz, fl, flT: 0 }); }   /* (his 'TWO BIG GUNNER HANDS': the whole gun forearm + fist built up) */
  /* the twin-barrel GATLING on the belly panel (under the doors): housing, the ammo drum, two rotating barrel clusters, the ribbed feed hose up and over the right shoulder to the pack */
  { const gt = new THREE.Group(); gt.position.set(-.26, .1, .7); torso.add(gt); M.gat = gt; mcMesh(mcBox(.34, .3, .5, .07), XMCM.dark, 0, 0, 0, gt); mcMesh(mcBox(.36, .06, .4, .02), XMCM.tan, 0, .17, 0, gt); mcMesh(new THREE.CylinderGeometry(.15, .15, .18, 18), XMCM.deep, .27, -.02, -.06, gt).rotation.z = Math.PI / 2;
    mcMesh(mcBox(.02, .18, .02, .01), XMCM.cyan, -.18, 0, .08, gt); M.gatSpin = []; M.gatMz = [];
    for (const y of [.072, -.072]) { const sp = new THREE.Group(); sp.position.set(0, y, .26); gt.add(sp); for (let k = 0; k < 3; k++) { const a = k * 2.094, b = mcMesh(new THREE.CylinderGeometry(.027, .027, .7, 8), XMCM.joint, Math.cos(a) * .048, Math.sin(a) * .048, .35, sp); b.rotation.x = Math.PI / 2; }
      mcMesh(new THREE.CylinderGeometry(.082, .082, .05, 14), XMCM.dark, 0, 0, .08, sp).rotation.x = Math.PI / 2; mcMesh(new THREE.CylinderGeometry(.078, .078, .05, 14), XMCM.dark, 0, 0, .64, sp).rotation.x = Math.PI / 2; const o = new THREE.Object3D(); o.position.set(0, 0, .72); sp.add(o); M.gatSpin.push(sp); M.gatMz.push(o); }
    M.hose = new THREE.Group(); torso.add(M.hose); mcHose([[-.36, .16, .5], [-.7, .34, .58], [-.9, .9, .32], [-.94, 1.46, -.12], [-.6, 1.52, -.58], [-.3, 1.08, -.8]], .05, XMCM.deep, 8, M.hose); }
  /* the two GRIPS inside the tub at her waist (they turn with the frame) */
  M.sticks = []; for (const s of [-1, 1]) { mcMesh(mcBox(.07, .07, .26, .02), XMCM.dark, s * .3, .78, .14, torso); mcMesh(mcBox(.07, .18, .07, .02), XMCM.joint, s * .3, .86, .27, torso); const tip = new THREE.Object3D(); tip.position.set(s * .3, .9, .27); torso.add(tip); M.sticks.push(tip); }
  M.wreck = null; mcGunMode(M); mcOrient(M); for (const L of M.legs) mcPlantHome(M, L); if (XMECH.merge) try { mcMerge(M); } catch (e) { console.warn('xo merge', e); } XMECH.list.push(M); return M; }
/* (Colin's b2220 overlay: "draws max 691: mech 107") XO MERGE: every mesh rigid to the same moving part (the anchors the code holds: pelvis, torso, legs, arms, fists,
   doors, guns ... found by 05zm dpRefs) and sharing its material is merged into ONE mesh under that part (05zm dpMerge, the 2215 deploy merge's rigid pass); then the
   SKIN pass (05zm dpSkin): what is left -- each piece rigid to a different moving part -- one skinned mesh per material, the parts as its bones. The parts the GUN MODE
   hides (arm guns, miniguns, hands, gatling, hose) stay out of the skin pass (noMerge): hiding them still hides their pieces. Perf MISC: XO MERGE (next mech). */
function mcMerge(M) { M.d0 = dpDraws(M.root); const R = Object.assign({}, M, { tracks: [] }); delete R.root; dpMerge(R, M.root);
  for (const T of [...M.guns.flatMap(G => [G.gun, G.mg, G.hand]), M.gat, M.hose]) if (T && T.traverse) T.traverse(o => { if (o.isMesh) o.userData.noMerge = 1; }); dpSkin(R, M.root);
  M.d1 = dpDraws(M.root); return M.d0 + ' -> ' + M.d1; }
function mcGunMode(M) { const g = XMECH.guns, mini = g === 'MINIGUN ARMS'; for (const G of M.guns) { G.gun.visible = g === 'BOTH' || g === 'GUN ARMS'; G.mg.visible = mini; G.hand.visible = !mini; } if (M.gat) M.gat.visible = M.hose.visible = g === 'BOTH' || g === 'GATLING';
  M.muz = []; if (mini) { for (const G of M.guns) M.muz.push({ o: G.mgz, G, mini: true }); return; } if (G_ARMS(g)) for (const G of M.guns) for (const o of G.mz) M.muz.push({ o, G }); if (M.gat.visible) for (const o of M.gatMz) M.muz.push({ o, gat: true }); }
const G_ARMS = g => g === 'BOTH' || g === 'GUN ARMS';
function mcOrient(M) { M.root.position.copy(M.pos); M.root.rotation.set(0, M.legYaw, 0); mcClampPose(M); M.torso.rotation.y = Math.atan2(Math.sin(M.torsoYaw - M.legYaw), Math.cos(M.torsoYaw - M.legYaw)); M.root.updateMatrixWorld(true); }
/* the CLAMP (doors / hands) + the STAND (kneel -> up): parked it kneels low, doors swung open, arms out, hands open; shut round her the doors close, the fists close, it stands */
function mcClampPose(M) { const o = 1 - M.clamp, k = 1 - M.stand; M.pelvis.position.y = M.hipH + M.bob - XMECH.kneel * k; M.torso.rotation.x = .12 * k;
  for (const D of M.doors) D.g.rotation.y = D.s * 1.45 * o; for (const G of M.guns) { G.sh.rotation.z = G.s * (XMECH.splay + .3 * o); }
  const c = .12 + .88 * M.clamp; for (const F of M.fingers) { if (F.th) { F.a.rotation.set(0, F.s * (.2 + .9 * c), 0); continue; } F.a.rotation.x = 1.25 * c; F.b.rotation.x = 1.45 * c; } }
function mcNeutral(M, L, out) { const s = Math.sin(M.legYaw), c = Math.cos(M.legYaw), x = L.s * .6; out.set(M.pos.x + c * x, 0, M.pos.z - s * x); out.y = floorBelow(out.x, out.z, M.pos.y + 1.5); return out; }
function mcPlantHome(M, L) { L.plant = mcNeutral(M, L, new THREE.Vector3()); L.step = null; }
// ---- the legs: the gait planner + two-bone IK (in the pelvis's own frame; the knee forward, the foot kept level)
function mcLegs(M, dt) { const sp = Math.hypot(M.vel.x, M.vel.z), moving = sp > .2;
  for (const L of M.legs) { const other = M.legs[L === M.legs[0] ? 1 : 0], want = mcNeutral(M, L, _mcA).addScaledVector(M.vel, XMECH.stepT * .9);
    if (!L.step) { const d = Math.hypot(want.x - L.plant.x, want.z - L.plant.z); M.idle = moving ? 0 : (M.idle || 0) + dt;
      if (!other.step && (d > XMECH.trig || (!moving && d > .1 && M.idle > .25))) { L.step = { from: L.plant.clone(), to: want.clone(), t: 0 }; L.step.to.y = floorBelow(want.x, want.z, M.pos.y + 1.5); } }
    if (L.step) { const S = L.step; S.t += dt / XMECH.stepT; const u = mcSm(S.t); L.cur = S.from.clone().lerp(S.to, u); L.cur.y += XMECH.lift * Math.sin(Math.PI * Math.min(1, S.t));
      if (S.t >= 1) { L.plant = S.to.clone(); L.step = null; L.cur = null; mcThud(M, L); } } }
  /* the pelvis: down while both feet are planted, up through a step (the weight carried over the stance leg) */
  const stepping = M.legs.some(L => L.step); M.bob = damp(M.bob, stepping ? .06 : -.05, 9, dt); mcOrient(M);
  for (const L of M.legs) { const tgt = (L.cur || L.plant).clone(); tgt.y += .32; M.pelvis.updateWorldMatrix(true, false); const hipW = L.hip.getWorldPosition(_mcB); const t = M.pelvis.worldToLocal(tgt.clone()).sub(M.pelvis.worldToLocal(hipW.clone()));
    const a = L.a, b = L.b, d = Math.min(a + b - .01, Math.max(.3, Math.hypot(t.y, t.z))), cK = Math.max(-1, Math.min(1, (a * a + b * b - d * d) / (2 * a * b))), bend = Math.PI - Math.acos(cK);
    const phi = Math.atan2(t.z, -t.y), beta = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), th = phi + beta;
    L.hip.rotation.set(-th, 0, Math.atan2(t.x, Math.max(.3, -t.y)) * .6); L.knee.rotation.x = bend; L.ank.rotation.x = th - bend; } }
function mcThud(M, L) { XMECH.steps++; const ride = XMECH.cur === M, near = player.pos.distanceTo(M.pos);
  /* (Colin: 'every step plays a LASER SHOT') the old step played 'slam' (audio/k_slam: the falling 400 -> 100 Hz sweep). Now a heavy mechanical STOMP, varied per step:
     the low body THUD (06 sfxSlamX), a metal CLANK, and on most steps the hydraulic HISS as the leg takes the weight (12o drHiss); the left foot a shade lower */
  try { if (near < 40) { const v = Math.max(.15, .6 * (1 - near / 40)) * (ride ? 1 : .75), lo = L.s < 0 ? 0 : .04, r = Math.random;
    sfxSlamX(v * (.85 + .25 * r()), .42 + lo + .06 * r(), .5 + lo + .06 * r()); sfxSet('imp_metal', v * (.2 + .18 * r()), .4 + .12 * r(), .5 + .12 * r());
    if (typeof drHiss === 'function' && (XMECH.steps % 2 === 0 || r() < .4)) setTimeout(() => { try { drHiss(.2 + .22 * r(), v * (.16 + .12 * r())); } catch (e) {} }, 50 + 70 * r()); }
    if (ride) haptic(16); } catch (e) {}
  try { for (let i = 0; i < 8; i++) puff(L.plant.clone().add(new THREE.Vector3(rand(-.4, .4), .05, rand(-.4, .4))), new THREE.Vector3(rand(-1.6, 1.6), rand(.2, .9), rand(-1.6, 1.6)), rand(.45, .8), .2, .8, 0xcfc0d0, 0x6a5a70, false, .5, 2.2); } catch (e) {}
  try { shk('land', .12); } catch (e) {} }   /* (03 SUBTLE: a step is not a shake kind -- nothing; FULL keeps a tick) */
// ---- the arm guns: aimed at the crosshair's point, fired in turn
function mcAimPt(out) { const P = player; if (typeof TPS !== 'undefined' && TPS.on && TPS.tgt) return out.copy(TPS.tgt); return out.set(P.pos.x + Math.sin(P.yaw) * 40, P.pos.y + 2.6, P.pos.z + Math.cos(P.yaw) * 40); }
function mcGuns(M, dt, fire) { M.aimK = damp(M.aimK || 0, fire || input.aiming || (typeof TPS !== 'undefined' && input.tpsAim) ? 1 : 0, 6, dt); M.spin = Math.max(0, Math.min(34, M.spin + (fire ? 60 : -40) * dt)); const aim = mcAimPt(_mcC);
  for (const G of M.guns) { G.sh.updateWorldMatrix(true, false); const lp = G.sh.worldToLocal(aim.clone()), pitch = Math.atan2(lp.y + .86, Math.max(1, lp.z)), yaw = Math.max(-.35, Math.min(.35, Math.atan2(lp.x, Math.max(1, lp.z))));
    G.sh.rotation.x = damp(G.sh.rotation.x, -Math.max(-.6, Math.min(.9, pitch)) * M.aimK, 10, dt); G.sh.rotation.y = damp(G.sh.rotation.y, yaw * M.aimK, 10, dt); G.kick = damp(G.kick || 0, 0, 14, dt); G.fore.rotation.x = XMECH.hang * (1 - M.aimK) + G.kick; }   /* (at rest the fists HANG by its knees; aiming swings the gun forearms up onto the aim) */
  if (M.gat && M.gat.visible) { M.torso.updateWorldMatrix(true, false); const lp = M.torso.worldToLocal(aim.clone()).sub(M.gat.position), yw = Math.max(-.5, Math.min(.5, Math.atan2(lp.x, Math.max(1, lp.z)))), pt = Math.max(-.5, Math.min(.6, Math.atan2(lp.y, Math.max(1, Math.hypot(lp.x, lp.z)))));
    M.gat.rotation.y = damp(M.gat.rotation.y, yw, 8, dt); M.gat.rotation.x = damp(M.gat.rotation.x, -pt, 8, dt); for (const sp of M.gatSpin) sp.rotation.z += M.spin * dt * 1.4; }
  for (const G of M.guns) { if (G.mg.visible) G.mgs.rotation.z += M.spin * dt * G.s * 1.2; G.flT -= dt; if (G.fl.visible !== G.flT > 0) G.fl.visible = G.flT > 0; if (G.flT > 0) { G.fl.rotation.z = Math.random() * 6.28; G.fl.scale.setScalar(.8 + Math.random() * .5); } }
  if (M.muz.length && M.muz[0].mini && M.spin < XMECH.spinUp) { M.gunT = 0; return; }   /* (the miniguns SPIN UP before the first round) */
  M.gunT -= dt; if (!fire || M.gunT > 0 || !M.muz.length) return; M.gunT = M.muz[0].mini ? XMECH.mgCd : XMECH.fireCd; M.side = (M.side + 1) % M.muz.length; const U = M.muz[M.side]; U.o.updateWorldMatrix(true, false); const from = U.o.getWorldPosition(new THREE.Vector3()), dir = aim.clone().sub(from).normalize();
  if (U.G) U.G.kick = U.mini ? -.045 : -.07; if (U.mini) U.G.flT = .07;
  try { fireBullet(from, dir, GUNS.mg); XMECH.shots++; if (U.mini && typeof bullets !== 'undefined') { const B = bullets[bullets.length - 1]; if (B && B.m) { B.m.scale.x *= 2.4; B.m.scale.y *= 2.4; B.m.scale.z *= 1.7; } } } catch (e) {}   /* (heavy TRACERS: the minigun rounds drawn fat) */
  try { puff(from.clone().addScaledVector(dir, .15), dir.clone().multiplyScalar(5), .05, .16, .34, 0xffffff, 0xff70c0, true, 1, 5); { const cs = U.mini ? U.G.mg.localToWorld(new THREE.Vector3(U.G.s * .34, 0, .1)) : from; spawnDebris(cs.x, cs.y, cs.z, rand(-1.5, 1.5), 2.4, rand(-1.5, 1.5), 0xd8a040, U.mini ? .07 : .05, 1.1, U.mini ? 2 : 6); }   /* the brass: out of the drum's side port */ } catch (e) {}
  try { if (typeof jvSnd === 'function') jvSnd('nose', U.gat ? 1 : U.G.s); else sfxSet('shot', .35, .7, .8); } catch (e) { try { sfxSet('shot', .35, .7, .8); } catch (e2) {} } }
// ---- get in / get out
function mcNear() { const P = player; if (XMECH.cur || P.dr || P.rch || P.kd || !P.grounded) return null; let best = null, bd = XMECH.reach; for (const M of XMECH.list) { if (M.st !== 'park') continue; const d = Math.hypot(M.pos.x - P.pos.x, M.pos.z - P.pos.z); if (d < bd && Math.abs(M.pos.y - P.pos.y) < 2) { bd = d; best = M; } } return best; }
function mcBoard(M) { const P = player; if (!M || M.st !== 'park' || XMECH.cur) return false; XMECH.cur = M; M.st = 'board'; M.t = 0; M.from = P.pos.clone(); M.landed = M.rose = M.shut = false; M.to = null; XMECH.hol0 = HOL.on; HOL.on = true; M.torsoYaw = M.legYaw; M.stick = new THREE.Vector2();
  XMECH.cam0 = { td: TPS.dist, th: TPS.hgt, ts: TPS.side, cd: CAM.dist, ch: CAM.hgt }; try { sfxSet('whoosh', .4, .8, .95); } catch (e) {} return true; }
function mcOut(crash) { const M = XMECH.cur, P = player; if (!M || M.st === 'out') return; M.st = 'out'; M.t = 0; M.to = null; M.crash = !!crash; try { sfxSet('clang', .3, .75, .85); if (typeof drHiss === 'function') drHiss(.5, .26); } catch (e) {} }
function mcLeft() { const M = XMECH.cur, P = player; XMECH.cur = null; if (M) { M.st = M.hp > 0 ? 'park' : 'dead'; } if (XMECH.hol0 != null) { HOL.on = XMECH.hol0; XMECH.hol0 = null; } if (model) { model.position.set(0, 0, 0); } P.vel.set(0, 0, 0); P.grounded = true; P.jumpT = 99; P.air = 0; XMECH.camK = 0; try { if (XMECH.cam0) { TPS.dist = XMECH.cam0.td; TPS.hgt = XMECH.cam0.th; TPS.side = XMECH.cam0.ts; CAM.dist = XMECH.cam0.cd; CAM.hgt = XMECH.cam0.ch; } } catch (e) {} }
// the sticks (rchPre's slot, after readInput): in the cockpit the left stick drives it heavy, the other verbs are off, her guns stay holstered
rchPre = (pre => function (P, dt) { pre.apply(this, arguments); const M = XMECH.cur; if (!M) return; input.jump = input.roll = input.swing = input.slide = input.slam = input.fist = false; P.jumpBuf = 0; HOL.on = true;
  if (M.st !== 'ride') { input.move.set(0, 0); input.aiming = input.firing = false; return; } M.fire = mcFireIn() || !!XMECH.dbgFire; const k = 1 - Math.exp(-XMECH.stickK * dt), ix = XMECH.dbgStick ? XMECH.dbgStick[0] : input.move.x, iy = XMECH.dbgStick ? XMECH.dbgStick[1] : input.move.y; M.stick.x += (ix - M.stick.x) * k; M.stick.y += (iy - M.stick.y) * k;
  input.move.set(M.stick.x * XMECH.speed, M.stick.y * XMECH.speed); })(rchPre);
/* (Colin, 2244: 'pressing up on the right stick doesn't shoot') in the suit her own gun is holstered (HOL.on), so weapon() is 'none' and every fire path in 06
   (gated by isGun) stayed false. The suit reads the SAME triggers itself: the right pad held up past FIRE.at for FIRE.wait (KORAJIN orbit) or held out (the other
   pad modes), FIRE ANYWHERE's hold, the mouse, the gamepad RT (06 GP.rt) */
function mcFireIn() { const R = pads.R, now = performance.now(); let f = false;
  if (R.id !== null) { if (typeof CTRL !== 'undefined' && CTRL.mode === 'orbit') f = -R.y > FIRE.at && !!R.outT2 && now - R.outT2 > FIRE.wait; else f = Math.hypot(R.x, R.y) > FIRE.at && !!R.outT && now - R.outT > FIRE.wait; }
  if (typeof FA !== 'undefined' && FA.fire) f = true; if (typeof mouse !== 'undefined' && mouse.down && (mouse.active || TPS.lock)) f = true; if (GP.rtT && now - GP.rtT < 250 && GP.rt > .4) f = true;
  if (f) XMECH.fireN = (XMECH.fireN || 0) + 1; return f; }
// her in the seat (reachPose's slot: after the arm layers): hips on the seat, thighs forward, shins down, hands on the sticks
// her IN it (reachPose's slot: after the arm layers): hips at its hips, her legs riding its thighs (each foot in the cuff at its knee), hands on the grips
reachPose = (rp => function (dt) { rp.apply(this, arguments); const M = XMECH.cur, P = player; if (!M || !model || selecting) return; const rec = RECS[charId], Bn = rec && rchBones(rec), wb = wrBones(); if (!Bn || !wb) return;
  if (M.st === 'board' ? M.t < XMECH.boardJ : M.st === 'out' ? M.t >= XMECH.outA : false) return;   /* (in the air on the jump in / out she is simply herself at her own place) */
  M.root.updateMatrixWorld(true); const fw = new THREE.Vector3(Math.sin(M.torsoYaw), 0, Math.cos(M.torsoYaw)), rt = new THREE.Vector3(-fw.z, 0, fw.x), up = new THREE.Vector3(0, 1, 0), dn = up.clone().negate();
  { const hc = M.hipC.getWorldPosition(new THREE.Vector3()), hips = Bn.hips.getWorldPosition(new THREE.Vector3()); model.position.add(model.parent.worldToLocal(hc.clone()).sub(model.parent.worldToLocal(hips.clone()))); model.updateMatrixWorld(true); }
  const fl = M.floor.getWorldPosition(new THREE.Vector3());
  for (const [s, k] of [['Left', -1], ['Right', 1]]) { const ft = fl.clone().addScaledVector(rt, .13 * k).addScaledVector(up, .09); wrLimb(wb[s + 'UpLeg'], wb[s + 'Leg'], wb[s + 'Foot'], ft, fw.clone().addScaledVector(dn, .1).normalize(), 1); }   /* her feet on the tub floor */
  for (const [s, i] of [['Left', 1], ['Right', 0]]) { const tip = M.sticks[i].getWorldPosition(new THREE.Vector3()), H = Bn[s]; wrLimb(H.arm, H.fore, H.hand, tip, new THREE.Vector3().addScaledVector(dn, .7).addScaledVector(fw, -.5).normalize(), .95); } })(reachPose);
// ---- the frame: prompt + hold, the states, the camera rig, the HUD bar
function mcTick(dt) { const P = player; if (selecting || !XMECH.on) return;
  mcPlace();
  const M = XMECH.cur;
  if (!M) { const near = mcNear(), Rp = pads.R, thumb = Rp.id !== null && !Rp.pend && Rp.trav < .35 && Rp.t0 > XMECH.armT, held = !!near && (XMECH.byThumb && thumb || keys.KeyG || LOAD.padHold);   /* a resting thumb no longer gets her in (Colin: "I just touched it and she got in"): the side button does, 12zzp */
    if (held) { XMECH.hold += dt; if (XMECH.hold >= XMECH.holdT) { XMECH.hold = 0; XMECH.armT = Rp.id !== null ? Rp.t0 : XMECH.armT; mcBoard(near); } } else XMECH.hold = Math.max(0, XMECH.hold - dt * 4);
    if (near && !LOAD.near && XMECH.byThumb) { LOAD.hold = XMECH.hold / XMECH.holdT * LOAD.holdT; try { eqPromptTick({ sub: 'mech' }); } catch (e) {} } }
  for (const Q of XMECH.list) { if (Q.st === 'dead') { Q.t += dt; if (Q.t > XMECH.respawn) mcRespawn(Q); continue; } if (Q !== XMECH.cur) { Q.vel.set(0, 0, 0); Q.clamp = damp(Q.clamp, 0, 5, dt); Q.stand = damp(Q.stand, 0, 2.5, dt); mcLegs(Q, dt); } }
  if (!M) { mcXray(false); mcHud(null); return; }
  M.t += dt;
  if (M.st === 'board') { const J = XMECH.boardJ; M.root.updateMatrixWorld(true); const C = M.floor.getWorldPosition(_mcD);
    if (M.t < J) { /* THE JUMP IN: up off the ground in an arc over the open tub, turning to face its way, then straight DOWN into it (the horizontal lands first, at 80 %) */
      const u = M.t / J, h = mcSm(Math.min(1, u * 1.25)), y0 = M.from.y, y1 = C.y, yc = Math.max(y0, y1) + XMECH.jumpH;
      P.pos.set(M.from.x + (C.x - M.from.x) * h, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y1, M.from.z + (C.z - M.from.z) * h);
      P.vel.set(0, (2 * (1 - u) * (yc - y0) + 2 * u * (y1 - yc)) / J, 0); P.grounded = false; P.jumpT = M.t; P.air = M.t;
      P.yaw += Math.atan2(Math.sin(M.legYaw - P.yaw), Math.cos(M.legYaw - P.yaw)) * Math.min(1, 7 * dt); }
    else { const t2 = M.t - J; if (!M.landed) { M.landed = true; try { sfxSlamX(.55, .46, .54); sfxSet('imp_metal', .3, .5, .6); haptic(30); for (let i = 0; i < 6; i++) puff(C.clone().add(new THREE.Vector3(rand(-.3, .3), .3, rand(-.3, .3))), new THREE.Vector3(rand(-1, 1), rand(.5, 1.4), rand(-1, 1)), .4, .15, .6, 0xcfc0d0, 0x6a5a70, false, .5, 2); } catch (e) {} }
      P.pos.copy(M.pos); P.vel.set(0, 0, 0); P.grounded = true; P.jumpT = 99; P.air = 0; P.yaw = M.legYaw;
      M.clamp = mcSm(t2 / .38); if (!M.shut && M.clamp > .02) { M.shut = true; try { sfxSet('clang', .45, .6, .7); } catch (e) {} }   /* the CLAMP: the doors swing shut, the fists close */
      M.stand = mcSm((t2 - .32) / .6); if (!M.rose && M.stand > .02) { M.rose = true; try { sfxSet('rumble', .3, .7, .8); if (typeof drHiss === 'function') drHiss(.6, .3); } catch (e) {} }   /* and it STANDS */
      if (t2 >= .95) { M.st = 'ride'; M.t = 0; M.clamp = M.stand = 1; try { sfxSet('clang', .4, .55, .65); haptic(20); } catch (e) {} } }
    XMECH.camK = mcSm(M.t / (J + .95)); }
  else if (M.st === 'ride') { if (XMECH.exitHold > XMECH.exitT) { XMECH.exitHold = 0; mcOut(false); } XMECH.exitHold = keys.KeyG || LOAD.padHold ? XMECH.exitHold + dt : 0;
    M.vel.set((P.pos.x - M.pos.x) / Math.max(dt, 1e-3), 0, (P.pos.z - M.pos.z) / Math.max(dt, 1e-3)); M.pos.copy(P.pos);
    const sp = Math.hypot(M.vel.x, M.vel.z); if (sp > .3) { const want = Math.atan2(M.vel.x, M.vel.z); let a = want - M.legYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 2.2) a = a - Math.sign(a) * Math.PI; M.legYaw += Math.sign(a) * Math.min(Math.abs(a), XMECH.turn * dt); }   /* (past ~125 deg the legs walk it backward instead of turning round) */
    { let a = P.yaw - M.torsoYaw; a = Math.atan2(Math.sin(a), Math.cos(a)); M.torsoYaw += a * Math.min(1, XMECH.torsoK * dt); } let tw = M.torsoYaw - M.legYaw; tw = Math.atan2(Math.sin(tw), Math.cos(tw)); if (Math.abs(tw) > 1.4) M.legYaw += (tw - Math.sign(tw) * 1.4);
    mcGuns(M, dt, M.fire); XMECH.camK = 1; }
  else if (M.st === 'out') { const A = XMECH.outA, J = XMECH.outJ; M.clamp = damp(M.clamp, 0, 9, dt); M.stand = damp(M.stand, 0, 5, dt);   /* the doors swing open, it kneels... */
    if (M.t < A) { P.pos.copy(M.pos); P.vel.set(0, 0, 0); XMECH.camK = 1; }
    else { if (!M.to) { M.root.updateMatrixWorld(true); M.from = M.floor.getWorldPosition(new THREE.Vector3()); const fw = new THREE.Vector3(Math.sin(M.torsoYaw), 0, Math.cos(M.torsoYaw)); M.to = M.pos.clone().addScaledVector(fw, 2.6); M.to.y = floorBelow(M.to.x, M.to.z, M.pos.y + 1.5); try { sfxSet('whoosh', .35, .85, 1); } catch (e) {} }
      const u = Math.min(1, (M.t - A) / J), h = mcSm(Math.min(1, u * 1.1)), y0 = M.from.y, y1 = M.to.y, yc = Math.max(y0, y1) + 1.5;   /* ...and she JUMPS OUT forward over the doors */
      P.pos.set(M.from.x + (M.to.x - M.from.x) * h, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y1, M.from.z + (M.to.z - M.from.z) * h); P.vel.set(0, (2 * (1 - u) * (yc - y0) + 2 * u * (y1 - yc)) / J, 0); P.grounded = false; P.jumpT = M.t - A; P.air = M.t - A;
      XMECH.camK = 1 - mcSm(u); if (u >= 1) { P.pos.copy(M.to); M.to = null; mcLeft(); return; } } }
  mcXray(M.st === 'ride' || (M.st === 'board' && M.t >= XMECH.boardJ) || (M.st === 'out' && M.t < XMECH.outA));
  if (M.st !== 'ride') { M.vel.set(0, 0, 0); } mcLegs(M, dt);
  /* the camera: her follow rig eased out -- back and up over the cockpit */
  try { const C0 = XMECH.cam0, k = mcSm(XMECH.camK); if (C0) { const H = XMECH.suitH; TPS.dist = C0.td + (XMECH.cDist * H - C0.td) * k; TPS.hgt = C0.th + (XMECH.cHgt * H - C0.th) * k; TPS.side = C0.ts + (XMECH.cSide * H - C0.ts) * k; CAM.dist = C0.cd * (1 + .45 * k); CAM.hgt = C0.ch * (1 + .45 * k); } } catch (e) {}   /* (Colin, 2244: 'the suit fills the screen') OVER ITS SHOULDER: back XO CAM DIST x its height, up XO CAM HEIGHT x its height, off to the side -- the suit low + off-centre, the street ahead in view (the classic rig pulled out too) */
  mcCam(M, dt); mcHud(M); }
/* (Colin, 2244: 'I can't see anything, the suit fills the screen') THE XO CAMERA, after every rig has placed it (05m / 05q do the same for their rides): back along
   her view (camYaw) XO CAM DIST x the suit height, up XO CAM HEIGHT x it, off to its right -- the suit low and off-centre, looking down the street ahead.
   Eased in / out on XMECH.camK (the jump in / out). The phone's follow rig sat 8.8 m back and 2.5 m up behind a 4.2 m suit */
function mcCam(M, dt) { if (DBG.camHook || selecting) return; const k = mcSm(XMECH.camK); if (k < .002) return; const H = XMECH.suitH, f = _mcA.set(Math.sin(camYaw), 0, Math.cos(camYaw)), r = _mcB.set(-f.z, 0, f.x);
  const want = _mcC.copy(M.pos).addScaledVector(f, -XMECH.cDist * H).addScaledVector(r, -XMECH.cSide * H); want.y += XMECH.cHgt * H;
  { const fl = floorBelow(want.x, want.z, want.y + 2); if (want.y < fl + 1.5) want.y = fl + 1.5; }
  const look = _mcD.copy(M.pos).addScaledVector(f, XMECH.cLook * H); look.y += H * .5;
  camera.updateMatrixWorld(); const cur = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(20).add(camera.position);
  camera.position.lerp(want, k); camera.lookAt(cur.lerp(look, k)); camera.updateMatrixWorld(); }
/* her X-RAY twins off while she is in the tub (the hull is hers, not cover: she showed as a cyan ghost through it). Hidden once; R.xrayOn held true so 10's look
   sweep leaves them; on the way out xrayOn = false and the sweep shows them again within .5 s */
function mcXray(inside) { const R = RECS[charId]; if (inside && R && R.scene && XMECH.xrHid !== R) { if (XMECH.xrHid) XMECH.xrHid.xrayOn = false; XMECH.xrHid = R; R.scene.traverse(o => { if (o.userData.xray) o.visible = false; }); R.xrayOn = true; }
  else if (!inside && XMECH.xrHid) { XMECH.xrHid.xrayOn = false; XMECH.xrHid = null; } }
function mcHud(M) { let el = XMECH.hud; if (!M || M.st !== 'ride') { if (el) el.style.display = 'none'; return; } if (!el) { el = XMECH.hud = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 34px);transform:translateX(-50%);z-index:7;pointer-events:none;width:160px;height:8px;border-radius:4px;background:rgba(10,8,16,.6);border:1px solid rgba(120,240,255,.55);overflow:hidden';
    el.innerHTML = '<div style="height:100%;width:100%;background:linear-gradient(90deg,#ff3a90,#40e8ff)"></div>'; document.body.appendChild(el); } el.style.display = ''; el.firstChild.style.width = (100 * Math.max(0, M.hp) / XMECH.hpMax).toFixed(1) + '%'; }
// ---- the damage: the mech takes what was meant for her (12e's absorber), wrecks at 0
if (typeof enAbsorbMe === 'function') enAbsorbMe = (ab => function (dmg, kind) { const M = XMECH.cur; if (M && (M.st === 'ride' || M.st === 'board')) { mcHurt(M, dmg * 22); return 0; } return ab.apply(this, arguments); })(enAbsorbMe);
function mcHurt(M, n) { if (M.st === 'dead') return; M.hp -= n; try { sfxSet('imp_metal', .3, .6, .75); } catch (e) {} if (M.hp <= 0) mcWreck(M); }
function mcWreck(M) { const P = player, rode = XMECH.cur === M; if (rode) { mcLeft(); P.vel.set(rand(-4, 4), 8, rand(-4, 4)); P.grounded = false; } M.st = 'dead'; M.t = 0; M.hp = 0;
  const c = M.pos.clone().add(new THREE.Vector3(0, 2.6, 0)); try { explode(c, 4.5, 2.2); setTimeout(() => { try { explode(c.clone().add(new THREE.Vector3(rand(-1, 1), -1, rand(-1, 1))), 3, 1.4); } catch (e) {} }, 220); } catch (e) {}
  M.root.traverse(o => { const lit = o.isMesh && (XMCM.lit.includes(o.userData.m0 || o.material) || XMCM.decals.includes(o.userData.m0 || o.material)); if (o.isMesh && !lit) { o.userData.m0 = o.userData.m0 || o.material; o.material = XMCM.wreck; } if (lit) o.visible = false; });
  M.torso.rotation.x = .35; M.bob = -.9; mcOrient(M); }
function mcRespawn(M) { M.root.traverse(o => { if (o.isMesh && o.userData.m0) o.material = o.userData.m0; if (o.isMesh) o.visible = true; }); M.root.children[0] && (M.torso.rotation.x = 0); M.hp = XMECH.hpMax; M.st = 'park'; M.clamp = M.stand = 0; mcGunMode(M); M.t = 0; M.pos.copy(M.home); M.legYaw = M.torsoYaw = M.homeYaw; M.bob = 0; mcOrient(M); for (const L of M.legs) mcPlantHome(M, L); }
// ---- where they stand: the workshop pad, the city start, the debug row
function mcSpawn(pos, yaw) { const M = mcBuild(pos, yaw); return M; }
function mcFront(d = 7) { const P = player, p = P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * d, 0, Math.cos(P.yaw) * d)); p.y = floorBelow(p.x, p.z, P.pos.y + 3); return mcSpawn(p, P.yaw + Math.PI); }
function mcPlace() { if (XMECH.placed || !model) return; const P = player;
  if (XMECH.sbW) { if (typeof DEP !== 'undefined' && DEP.pad && (DEP.pad.hold == null || DEP.pad.hold < 2.5)) { XMECH.placed = true; mcFront(8); } return; }
  if (typeof SBNOW !== 'undefined' && SBNOW) { XMECH.placed = true; return; }   /* (other sandboxes: the debug row only) */
  if (XMECH.city && P.grounded && (XMECH.wait = (XMECH.wait || 0) + (P.dtLast || .016)) > 2) { XMECH.placed = true; const s = typeof jvSpot === 'function' ? jvSpot(P.pos, 10, 50) : null; const p = s || P.pos.clone().add(new THREE.Vector3(Math.sin(P.yaw) * 10, 0, Math.cos(P.yaw) * 10)); p.y = floorBelow(p.x, p.z, P.pos.y + 6); mcSpawn(p, P.yaw + Math.PI); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { mcTick(dt); } catch (e) { if (!XMECH.err++) console.warn('mech', e); } return r; })(update);
setTimeout(() => { try { if (typeof rideExitReg === 'function') rideExitReg('mech', () => !!(XMECH.cur && XMECH.cur.st === 'ride'), () => mcOut(false)); } catch (e) {}
  if (window.JAX) window.JAX.mech = { anal: () => { const M = XMECH.list[0], R = Object.assign({}, M, { tracks: [] }); delete R.root; const refs = dpRefs(R); let isRef = 0, vis = 0, kids = 0; const byA = new Map(); M.root.traverse(o => { if (!o.isMesh) return; let v = true; for (let p = o; p; p = p.parent) v = v && p.visible; if (!v) return; vis++; if (refs.has(o)) isRef++; if (o.children.length) kids++; let a = o.parent; while (a && a !== M.root && !refs.has(a)) a = a.parent; const k = (a && a.name) || (a === M.root ? 'root' : (a ? a.type + a.id : '?')); byA.set(k, (byA.get(k) || 0) + 1); }); return { vis, isRef, withKids: kids, anchors: byA.size, top: [...byA].sort((x, y) => y[1] - x[1]).slice(0, 12) }; }, draws: () => XMECH.list.map(M => [M.d0, M.d1, dpDraws(M.root)]), XMECH, spawn: d => mcFront(d), board: () => mcBoard(XMECH.list.find(q => q.st === 'park')), out: () => mcOut(false), hurt: n => XMECH.cur && mcHurt(XMECH.cur, n), stat: () => ({ n: XMECH.list.length, cur: XMECH.cur ? { st: XMECH.cur.st, hp: Math.round(XMECH.cur.hp), legYaw: +XMECH.cur.legYaw.toFixed(2), torsoYaw: +XMECH.cur.torsoYaw.toFixed(2) } : null, steps: XMECH.steps, shots: XMECH.shots }) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'XMECH: SPAWN IN FRONT (walk up, HOLD interact to get in)'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); mcFront(7); }); perfRow('DEBUG', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'XO MERGE: ' + (XMECH.merge ? 'ON (pieces merged per part + material, the rest one skinned mesh per material: ' + (XMECH.list.map(M => M.d0 != null ? M.d0 + ' -> ' + M.d1 : '').filter(Boolean).join(', ') || 'none built yet') + ' draws)' : 'OFF (every piece its own draw)') + ' -- next mech'; lc(); setInterval(lc, 3000); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XMECH.merge = !XMECH.merge; try { localStorage.setItem('jax.xomerge', XMECH.merge ? '1' : '0'); } catch (er) {} lc(); }); perfRow('MISC', c); }
  { const c = document.createElement('button'), lc = () => c.textContent = 'XMECH IN THE CITY: ' + (XMECH.city ? 'ON (one parked near her start)' : 'OFF'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XMECH.city = !XMECH.city; mcSave(); lc(); }); perfRow('DEBUG', c); }
  { const c = document.createElement('button'), O = ['MINIGUN ARMS', 'BOTH', 'GUN ARMS', 'GATLING'], lc = () => c.textContent = 'XO GUNS: ' + XMECH.guns + ({ 'MINIGUN ARMS': ' (each arm a minigun)', BOTH: ' (fists + barrels + the belly gatling)', 'GUN ARMS': ' (fists + barrels)', GATLING: ' (fists + the belly gatling)' }[XMECH.guns] || ''); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); XMECH.guns = O[(O.indexOf(XMECH.guns) + 1) % O.length]; mcSave(); lc(); for (const M of XMECH.list) mcGunMode(M); }); perfRow('PLAYER & MOVES', c); }
  if (typeof perfStep !== 'function') return; const st = (lab, k, s, lo, hi, f) => perfStep(lab, () => XMECH[k], v => { XMECH[k] = Math.round(v * 100) / 100; mcSave(); }, s, lo, hi, f);
  st('XMECH: WALK SPEED (x her stick)', 'speed', .05, .2, 1, v => 'x' + (+v).toFixed(2)); st('XMECH: STEP TIME', 'stepT', .05, .25, 1, v => (+v).toFixed(2) + ' s'); st('XO CAM DIST (x the suit height)', 'cDist', .1, 1, 6, v => 'x' + (+v).toFixed(1) + ' = ' + (v * XMECH.suitH).toFixed(1) + ' m'); st('XO CAM HEIGHT (x the suit height)', 'cHgt', .05, .3, 2.5, v => 'x' + (+v).toFixed(2) + ' = ' + (v * XMECH.suitH).toFixed(1) + ' m'); }, 0);
