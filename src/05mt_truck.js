// ---------------------------------------------------------------- THE TRUCK (Colin: "a big OFF-ROAD 4x4 she can drive ... all suspended and fun to drive over stuff and
// kind of bouncy ... almost like a Jeep monster truck Hummer ... cyberpunk style"). BLOCKOUT (detail passes later): a bevelled armoured body, a roll cage, big
// knobby tyres, a roof LIGHT BAR + neon underglow / accent strips.
//   SUSPENSION: a rigid body (pos, vel, yaw + its rate, pitch + roll with their rates) on FOUR independent raycast spring / dampers -- each wheel casts straight
//   down from its mount (floorBelow: the street, kerbs, blocks, ramps, the overpass), the spring pushes by its compression, the damper by its speed; the forces
//   lift the body and TORQUE it (front / back = pitch, left / right = roll), so it bounces, ARTICULATES over rubble, rolls into turns, pitches under the
//   throttle / brake, flies off jumps and squashes on landing. Long travel (TRK.travel), soft springs, light damping: bouncy on purpose.
//   DRIVE: the left stick (y = throttle / brake / reverse, x = steer, the turn rate by speed); grip only on the wheels touching; the body rolls OUT of a turn.
//   HEAVY: at speed it SHOVES robots (a push + damage), carves through BLOCK walls / block houses in its path (09 blockCarve, the melee smash's) and bounces off
//   static walls. Guns: the right pad / RT aims and fires as on foot -- from the cab's roof gun, down the camera (her normal fire input).
//   IN / OUT: the interact HOLD near it (G / pad X / the right thumb held still), the shared EXIT button + Y hold (05l / 06), a double-tap jump.
//   Where: the city and ?sb=citygrid (parked by her start); debug JAX.truck.spawn() (in front of her). Perf VEHICLES: TRUCK + its tuning.
const TRK = { on: !/[?&]sb=/.test(location.search) || /[?&]sb=(citygrid|drive)\b/.test(location.search), root: null, ride: false, built: false, err: 0,
  pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, yr: 0, pitch: 0, pv: 0, roll: 0, rv: 0, hold: 0, near: false, offT: 0, speed: 0, camP: new THREE.Vector3(), camYaw: 0, camSnap: true,
  wheels: [], air: 0, landT: 0, smashes: 0, shoves: 0, shots: 0, gunT: 0, flipT: 0,
  /* tuning */ top: 31, rev: 9, acc: 17.5,   /* (2530, Colin: 'speed builds with momentum') top 24 -> 30 on 12z's accel curve (drvAccK) */ brake: 24, coast: 2.2, turn: 1.25, grip: 10, airGrip: .2, k: 36, c: 3.2, cR: 4.8, kick: 5, tyreK: .85, travel: 1.15,   /* (2530, Colin: 'the bigger car is still TOO STIFF') 50 / 5.5 / 9 -> 38 / 3.8 / 6 */   /* (2513) softer + longer + less damped (was 62 / 8 / 14, travel .9): a bounce that settles in a few wobbles */ rest: .95, wR: .86, track: 1.75, base: 2.35, mountY: .05,
  Ip: 2.4, Ir: 3.0, angD: 1.4, rollTurn: .02, pitchAcc: .03,   /* (2530) more body roll + pitch */ g: 24, smashV: 5, mass: 2 };
const _tkA = new THREE.Vector3(), _tkB = new THREE.Vector3(), _tkC = new THREE.Vector3(), _tkQ = new THREE.Quaternion(), _tkE = new THREE.Euler(0, 0, 0, 'YXZ'), _tkF = new THREE.Vector3(), _tkR = new THREE.Vector3(), _tkU = new THREE.Vector3();
const TKC = { PLUM: 0x6e3c78, PLUM2: 0x48294f, DK: 0x22182a, OCH: 0xe09a35, ORG: 0xe8742c, PINK: 0xff3aa0, TYRE: 0x4a3a50, CY: 0x22f0ff, STEEL: 0x6a6478 };
/* (2124, his CONCEPT SHEET images/reference/offroad/offroad_4x4_concept.png) an open BUGGY on a pink tube ROLL CAGE, a cyan LED light bar on top; chunky bevelled plum
   panels with worn ochre / orange paint blocks + a pink inverted-triangle emblem; pink headlight strips; a front PUSH BAR with orange tow shackles + a winch; a spare
   + fuel cans + an antenna at the back; huge knobby dark tyres on pink rims on long A-ARMS with exposed GLOWING COILOVERS (pink over cyan) that compress / extend
   with each wheel's spring (tkLinks); two open pink / black bucket seats, a dash with a glowing screen, a steering wheel; she drives, seated (tkPose). */
function tkBox(L, w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) { L.push(bkBox(w, h, d, x, y, z, hex, rx, ry, rz)); }
function tkTube(L, a, b, r, hex) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); bkCol(g, hex); L.push(g); }
/* a side-view outline (pts: [z, y]) extruded across x0..x1, its edges CHAMFERED by bev (the sheet's bevelled panels) */
function tkExt(L, pts, x0, x1, hex, bev) { const sh = new THREE.Shape(); pts.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y)); const b = bev || 0;
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(.005, x1 - x0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
  g.rotateY(-Math.PI / 2); g.translate(x1 - b, 0, 0); g.clearGroups(); bkCol(g, hex); L.push(g); }
const TKLINK = new THREE.CylinderGeometry(1, 1, 1, 8);   /* a unit tube along Y (the arms, stretched each frame) */
function tkCoilGeo(turns, r, tube) { const pts = []; for (let i = 0; i <= turns * 16; i++) { const a = i / 16 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, i / (turns * 16), Math.sin(a) * r)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 16, tube, 5, false); }
/* (2543, Colin: 'the tyre edges are sharp cylinders') A TYRE, lathed: the tread flat across the middle, the SHOULDERS rounded off, the sidewalls BULGED out a little, tucking in
   to the rim radius; along x (the axle), like the old cylinder. Shared with 12zv (the buggy). */
function tkTyreGeo(R, W, rimR, seg) { const h = W / 2, sh = Math.min(.09, W * .16), b = Math.min(.035, W * .06), P = [];
  const side = s => [[rimR, s * (h - .01)], [rimR + (R - rimR) * .45, s * (h + b)], [R - sh * 1.05, s * (h + b * .4)], [R - sh * .45, s * (h - sh * .25)], [R - sh * .12, s * (h - sh * .7)], [R, s * (h - sh * 1.15)]];
  const L = side(-1), Rt = side(1).reverse(); for (const [r, y] of L.concat(Rt)) P.push(new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(P, seg); g.rotateZ(Math.PI / 2); return g; }
function tkModel() { const R = new THREE.Group(); R.name = 'truck'; const B = [], C = TKC, T = TRK;
  /* (2126, his ORTHO views images/reference/offroad/offroad_side.png + offroad_front.png, measured off the tyre: 1 m = 128 px side / 227 px front) wheelbase 4.2 m, track 3.0,
     tyre 1.72 m; the hub is local y -.61 so the GROUND is local -1.47 -- the deep tub (belly 1.0 m off the ground, beltline 2.35), the cage top 3.0, the light bar 3.15 */
  /* the CHASSIS (dark, inside the wheel wells) + the lower TUB step + the pink SILL band between the wheels */
  tkBox(B, 1.5, .85, 5.8, 0, -.08, 0, C.DK); tkBox(B, 2.2, .4, 2.3, 0, -.3, 0, C.PLUM2); tkBox(B, 2.32, .2, 2.5, 0, -.02, 0, C.PINK);
  /* (2171) the SIDES are his side view's OUTLINE, extruded (tkExt): the nose up the sloped hood to the windshield, the cabin dip, the raised rear deck, the
     chamfered tail; under it the two TRAPEZOID wheel arches + the deep sill between them (points traced off offroad_side.png, local z / y) */
  const E = [], SIDE = [[2.91, .73], [2.6, .85], [1.19, .97], [.96, .68], [-1.07, .68], [-1.31, .97], [-2.87, 1.01], [-3.18, .89], [-3.22, .34], [-3.03, .23], [-2.64, .51], [-1.46, .51], [-1.15, .03], [-1.07, -.44], [.96, -.44], [1.11, .03], [1.43, .51], [2.68, .51], [2.95, .34]];
  for (const s of [-1, 1]) { const x0 = s > 0 ? 1.0 : -1.2, x1 = x0 + .2, o0 = s > 0 ? 1.245 : -1.26, o1 = o0 + .015;
    tkExt(E, SIDE, x0, x1, C.PLUM, .04);
    /* the fender FLARES: a band round each arch, standing proud of the side */
    tkExt(E, [[1.11, .03], [1.43, .51], [2.68, .51], [2.95, .34], [3.0, .5], [2.72, .68], [1.38, .68], [.97, .07]], s > 0 ? 1.18 : -1.42, s > 0 ? 1.42 : -1.18, C.PLUM2, .03);
    tkExt(E, [[-1.15, .03], [-1.46, .51], [-2.64, .51], [-3.03, .23], [-3.08, .42], [-2.68, .68], [-1.42, .68], [-1.01, .07]], s > 0 ? 1.18 : -1.42, s > 0 ? 1.42 : -1.18, C.PLUM2, .03);
    /* worn OCHRE paint: along the hood edge, the slanted door patch, the rear fender; an orange chip */
    tkExt(E, [[2.75, .8], [1.25, .93], [1.12, .78], [2.55, .72]], o0, o1, C.OCH, 0); tkExt(E, [[.9, .62], [.35, .62], [.12, .2], [.6, .05], [.9, .1]], o0, o1, C.OCH, 0);
    tkExt(E, [[-1.36, .93], [-2.6, .97], [-2.85, .8], [-1.55, .74]], o0, o1, C.OCH, 0); tkExt(E, [[-2.3, .62], [-2.9, .64], [-2.95, .5], [-2.4, .5]], o0, o1, C.ORG, 0);
    tkExt(E, [[.9, .02], [-.95, .02], [-.95, -.16], [.9, -.16]], s > 0 ? 1.24 : -1.3, s > 0 ? 1.3 : -1.24, C.PINK, 0);   /* the pink SILL band */
    tkBox(B, .2, .2, .2, s * 1.25, 1.0, 1.0, C.PLUM2); tkBox(B, .3, .7, .3, s * .95, .55, -3.1, C.PLUM2); }   /* the mirrors, the tail pods */
  /* the HOOD + the REAR DECK between the sides (the same lines), the hood's raised centre panel, the NOSE block */
  tkExt(E, [[2.91, .73], [2.6, .85], [1.19, .97], [.95, .9], [.95, 0], [2.95, 0], [2.95, .34]], -1.0, 1.0, C.PLUM, .02);
  tkExt(E, [[-1.1, .8], [-1.31, .97], [-2.87, 1.01], [-3.18, .89], [-3.22, .34], [-3.03, 0], [-1.1, 0]], -1.0, 1.0, C.PLUM, .02);
  tkExt(E, [[2.55, .91], [1.3, 1.03], [1.3, .9], [2.55, .78]], -.5, .5, C.PLUM2, .03); tkExt(E, [[2.0, .99], [1.5, 1.04], [1.5, .98], [2.0, .93]], .3, .65, C.OCH, 0);
  tkBox(B, 2.1, .55, .4, 0, .4, 2.98, C.PLUM2);
  /* the front BUMPER + the PUSH BAR, the WINCH, the lower SKID plate */
  tkBox(B, 1.9, .22, .3, 0, .28, 3.25, C.PLUM2); tkBox(B, 1.3, .12, .12, 0, .46, 3.28, C.DK); for (const s of [-1, 1]) tkBox(B, .14, .52, .14, s * .62, .2, 3.3, C.DK, 0, 0, s * .2);
  tkBox(B, .7, .22, .26, 0, .04, 3.2, C.DK); tkBox(B, .5, .14, .28, 0, .04, 3.22, C.OCH); tkBox(B, .9, .32, .5, 0, -.42, 2.95, C.PLUM2, -.4);
  /* the SEATS (pink / black buckets), the DASH, the floor */
  for (const x of [.48, -.48]) { tkBox(B, .55, .16, .62, x, .52, -.5, C.DK); tkBox(B, .56, .78, .16, x, .92, -.86, C.DK, .16); tkBox(B, .12, .7, .1, x - .2, .92, -.78, C.PINK, .16); tkBox(B, .12, .7, .1, x + .2, .92, -.78, C.PINK, .16); tkBox(B, .3, .12, .12, x, 1.25, -.92, C.PINK, .16); }
  tkBox(B, 2.0, .32, .4, 0, .82, .62, C.DK, -.35); tkBox(B, 2.0, .1, 2.2, 0, .2, 0, C.PLUM2);
  /* the BACK: the strapped cargo BOX (the spare box), two fuel cans, the antenna base */
  tkBox(B, 1.5, .42, 1.05, 0, 1.24, -2.36, C.PLUM2); tkBox(B, 1.52, .08, 1.07, 0, 1.46, -2.36, C.PLUM); for (const z of [-2.0, -2.72]) tkBox(B, 1.56, .44, .1, 0, 1.24, z, C.OCH);
  tkBox(B, .4, .42, .26, -.6, .48, -3.0, C.ORG); tkBox(B, .4, .42, .26, -.15, .48, -3.0, C.OCH); tkBox(B, .16, .3, .16, .9, .98, -3.05, C.DK); tkBox(B, .05, 1.2, .05, .9, 1.7, -3.05, C.DK);
  /* the ROLL CAGE: pink tubes -- the front + rear hoops, the A-pillars down to the hood, the roof rails, the back braces down to the deck, side + cross braces */
  const cg = [], P = C.PINK, r = .06, TOP = 1.62; for (const z of [.5, -1.25]) { for (const s of [-1, 1]) tkTube(cg, [s * 1.07, .78, z], [s * .97, TOP, z], r, P); tkTube(cg, [-.97, TOP, z], [.97, TOP, z], r, P); }
  for (const s of [-1, 1]) { tkTube(cg, [s * .97, TOP, .5], [s * .97, TOP, -1.25], r, P); tkTube(cg, [s * .97, TOP, .5], [s * 1.07, .9, 1.15], r, P); tkTube(cg, [s * .97, TOP, -1.25], [s * 1.0, .92, -2.75], r, P); tkTube(cg, [s * 1.07, 1.0, .5], [s * 1.07, 1.0, -1.25], r * .8, P); }
  tkTube(cg, [-.97, TOP, .5], [.97, TOP, -1.25], r * .8, P); tkTube(cg, [-.97, 1.0, -1.25], [.97, 1.0, -1.25], r * .8, P); for (const s of [-1, 1]) tkTube(cg, [s * .5, .28, 3.42], [s * .5, .28, 3.12], .07, C.ORG);
  /* (2264) DETAIL PASS: side STEP bars under the doors, pink GRAB handles on the A-pillars, hood VENTS, fender BOLTS, a rear tow hitch, the cage's gusset plates */
  for (const sd of [-1, 1]) { tkTube(cg, [sd * 1.32, -.36, .8], [sd * 1.32, -.36, -.85], .05, C.DK); for (const z of [.7, -.75]) tkTube(cg, [sd * 1.32, -.36, z], [sd * 1.12, -.3, z], .04, C.DK);
    tkTube(cg, [sd * 1.0, 1.05, .75], [sd * .98, 1.35, .62], .035, C.PINK); for (const z of [1.5, 1.9, 2.3, 2.65, -1.55, -1.95, -2.35, -2.7]) tkBox(B, .05, .05, .05, sd * 1.425, .66, z, C.STEEL);
    for (const z of [.5, -1.25]) tkBox(B, .1, .18, .18, sd * 1.05, .84, z, C.DK); }
  for (let i = 0; i < 4; i++) tkBox(B, .62, .03, .07, 0, .99 + i * .012, 2.3 - i * .14, C.DK, .06);
  tkBox(B, .26, .14, .4, 0, -.1, -3.3, C.DK); tkTube(cg, [0, -.12, -3.5], [0, -.12, -3.62], .06, C.ORG);
  const body = bkMesh(B, BKM.body, true), cage = bkMesh(cg, BKM.body, true), shell = bkMesh(E, BKM.body, true); R.add(body, cage, shell);
  /* glow: the cyan LED BAR (5 cells) on the cage front with its two top pods, the cyan corner pods, pink headlights + tail lights, the pink triangle emblems, the dash screen, the shackles, the antenna tip */
  const nc = T.ledM = new THREE.MeshBasicMaterial({ color: C.CY, toneMapped: false }), np = new THREE.MeshBasicMaterial({ color: C.PINK, toneMapped: false, side: THREE.DoubleSide }), no = new THREE.MeshStandardMaterial({ color: C.PINK, roughness: .4, metalness: .3 });
  const lbar = new THREE.Mesh(new THREE.BoxGeometry(1.6, .2, .22), new THREE.MeshStandardMaterial({ color: C.DK })); lbar.position.set(0, TOP + .16, .55); R.add(lbar);
  for (const [x, w] of [[-.55, .36], [-.25, .14], [0, .3], [.25, .14], [.55, .36]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .05), nc); m.position.set(x, TOP + .16, .67); R.add(m); }
  const pods = []; for (const s of [-1, 1]) { pods.push(bkBox(.4, .14, .26, s * .58, TOP + .33, .55, C.PLUM2), bkBox(.2, .06, .27, s * .5, TOP + .41, .55, C.OCH)); } R.add(bkMesh(pods, BKM.body, true));
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.52, .2, .06), np); h.position.set(s * .6, .6, 3.2); R.add(h); const h2 = new THREE.Mesh(new THREE.BoxGeometry(.09, .2, .06), np); h2.position.set(s * .97, .6, 3.2); R.add(h2);
    const c = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .1), nc); c.position.set(s * .96, .3, 3.35); R.add(c); const tl = new THREE.Mesh(new THREE.BoxGeometry(.06, .2, .26), np); tl.position.set(s * 1.11, .7, -3.1); R.add(tl);
    for (const [z, rad] of [[.1, .26], [-.62, .18]]) { const tri = new THREE.Mesh(new THREE.CircleGeometry(rad, 3), np); tri.rotation.set(0, s * Math.PI / 2, Math.PI / 2 * s + Math.PI / 2); tri.position.set(s * 1.2, .42, z); R.add(tri); }
    const sh = new THREE.Mesh(new THREE.TorusGeometry(.09, .035, 6, 12), no); sh.position.set(s * .52, -.08, 3.24); sh.rotation.y = Math.PI / 2; R.add(sh); }
  const emb = new THREE.Mesh(new THREE.CircleGeometry(.16, 3), np); emb.rotation.set(-Math.PI / 2 + .06, 0, -Math.PI / 2); emb.position.set(0, .97, 2.55); R.add(emb);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.5, .2), nc); scr.position.set(-.05, .98, .5); scr.rotation.x = -.6; R.add(scr); const tip = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 4), np); tip.position.set(.9, 2.32, -3.05); R.add(tip);
  const sw = new THREE.Mesh(new THREE.TorusGeometry(.19, .028, 6, 16), new THREE.MeshStandardMaterial({ color: C.DK })); sw.position.set(.48, .98, .36); sw.rotation.x = -1.0; R.add(sw); T.wheelPt = sw;
  const ug = new THREE.Mesh(new THREE.BoxGeometry(1.4, .03, 4.6), nc); ug.position.set(0, -.52, 0); R.add(ug); T.glow = ug;
  /* the roof GUN (on the cage, rear) */ const gun = new THREE.Group(); gun.position.set(0, TOP + .15, -1.1); gun.add(bkMesh([bkBox(.32, .2, .32, 0, 0, 0, C.DK), bkBox(.09, .09, .85, 0, .02, .48, C.STEEL)], BKM.body, true)); R.add(gun); T.gun = gun;
  /* (2262) the BOOST flames: two orange cones out of the tail pods (shown while boosting) */ T.flames = []; for (const sx of [-.95, .95]) { const f = carFlame(1.3, 2); f.rotation.x = -Math.PI / 2; f.position.set(sx, .35, -3.3); f.visible = false; R.add(f); T.flames.push(f); }
  /* the driver's anchors: the seat, the pedals, the wheel's grips (local) */ T.seatL = new THREE.Vector3(.48, .6, -.5); T.pedL = [new THREE.Vector3(.62, .3, 1.0), new THREE.Vector3(.34, .3, 1.0)]; T.gripL = [new THREE.Vector3(.66, 1.02, .4), new THREE.Vector3(.3, 1.02, .4)];
  /* the WHEELS: huge knobby tyres on PINK rims; the A-ARMS + the COILOVERS (stretched each frame between the body and the hub) */
  /* (2171) the TYRES: fat (.8), big square TREAD BLOCKS in two staggered rows + SHOULDER LUGS down each sidewall; the RIMS: a dark dish, 6 spokes, 8 bolts, a pink hub cap */
  const wr = T.wR, tyre = tkTyreGeo(wr - .04, .8, .5, 22);   /* (2543) a ROUNDED tyre: bevelled shoulders + a bulged sidewall (was a sharp cylinder) */ const tm = new THREE.MeshStandardMaterial({ color: C.TYRE, roughness: .92 }), rm = new THREE.MeshBasicMaterial({ color: C.PINK, toneMapped: false }), hub = new THREE.CylinderGeometry(.13, .13, .9, 8); hub.rotateZ(Math.PI / 2);
  const kn = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; for (const x of [-.21, .21]) { const g = new THREE.BoxGeometry(.36, .2, .34); g.translate(0, wr + .02, 0); g.rotateX(a + (x > 0 ? Math.PI / 16 : 0)); g.translate(x, 0, 0); kn.push(g); }
    for (const x of [-.41, .41]) { const g = new THREE.BoxGeometry(.06, .2, .22); g.translate(0, wr - .14, 0); g.rotateX(a + Math.PI / 32); g.translate(x, 0, 0); kn.push(g); } } const knob = mergeGeometries(kn); kn.forEach(g => g.dispose());
  const rp = []; for (const o of [-1, 1]) { for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(.06, .32, .08); g.translate(0, .3, 0); g.rotateX(i / 6 * Math.PI * 2); g.translate(o * .39, 0, 0); rp.push(g); }
    for (let i = 0; i < 8; i++) { const g = new THREE.BoxGeometry(.05, .05, .05); g.translate(0, .19, 0); g.rotateX(i / 8 * Math.PI * 2 + .2); g.translate(o * .43, 0, 0); rp.push(g); } } const rimP = mergeGeometries(rp); rp.forEach(g => g.dispose());
  const rimM = new THREE.MeshStandardMaterial({ color: C.DK, roughness: .5, metalness: .5 });
  const ringG = new THREE.TorusGeometry(.46, .05, 6, 22), coilP = tkCoilGeo(5, .14, .028), coilC = tkCoilGeo(5, .14, .028), am = new THREE.MeshStandardMaterial({ color: C.PINK, roughness: .4, metalness: .4 }), cpM = new THREE.MeshBasicMaterial({ color: C.PINK, toneMapped: false }), ccM = new THREE.MeshBasicMaterial({ color: C.CY, toneMapped: false }), sm = new THREE.MeshStandardMaterial({ color: C.STEEL, metalness: .6, roughness: .4 });
  T.wheels = []; for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const w = new THREE.Group(), sp = new THREE.Group(); const ty = new THREE.Mesh(tyre, tm), kb = new THREE.Mesh(knob, tm), hb = new THREE.Mesh(hub, rm); ty.castShadow = kb.castShadow = true; const rimD = new THREE.Mesh(T.rimG || (T.rimG = (() => { const g = new THREE.CylinderGeometry(.5, .5, .78, 14); g.rotateZ(Math.PI / 2); return g; })()), new THREE.MeshStandardMaterial({ color: C.PLUM2, roughness: .6, metalness: .3 })); const rpm = new THREE.Mesh(rimP, rimM); sp.add(ty, kb, rimD, hb, rpm); sp.scale.x = T.tyreK;
    for (const o of [-1, 1]) { const ring = new THREE.Mesh(ringG, rm); ring.rotation.y = Math.PI / 2; ring.position.x = o * .4; sp.add(ring); } w.add(sp); w.position.set(sx * T.track, T.mountY - T.rest, sz * T.base); R.add(w);
    const armU = new THREE.Mesh(TKLINK, am), armL = new THREE.Mesh(TKLINK, am), coil = new THREE.Group(), cP = new THREE.Mesh(coilP, cpM), cC = new THREE.Mesh(coilC, ccM), rod = new THREE.Mesh(TKLINK, sm); cP.scale.y = .5; cC.scale.y = .5; cP.position.y = .5; coil.add(cC, cP, rod); rod.scale.set(.05, 1, .05); rod.position.y = .5; R.add(armU, armL, coil);
    T.wheels.push({ g: w, sp, lx: sx * T.track, lz: sz * T.base, sx, sz, front: sz > 0, s: T.rest, sPrev: T.rest, hit: false, h: 0, spin: 0, armU, armL, coil }); }
  { const d = T.base - 2.1; if (Math.abs(d) > 1e-3) R.traverse(o => { if (o === R || !o.isMesh || T.wheels.some(W => W.g === o || W.armU === o || W.armL === o || W.coil === o) || o.parent !== R) return;
      if (o.userData.bk) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (Math.abs(z) > 1.05) a.setZ(i, z + Math.sign(z) * d); } a.needsUpdate = true; o.geometry.computeBoundingSphere(); }
      else if (Math.abs(o.position.z) > 1.05) o.position.z += Math.sign(o.position.z) * d; }); }   /* (2263) a LONGER wheelbase: the nose + tail sections slide out with the axles (the cab stays) */
  tkMerge(T, R); R.traverse(o => { o.userData.noLook = true; }); scene.add(R); T.root = R; tkLinks(); return R; }
function tkRebuild() { const T = TRK; if (!T.root) return; const vis = T.root.visible; scene.remove(T.root); T.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); T.root = null; tkModel(); T.root.visible = vis; for (const W of T.wheels) W.s = W.sPrev = T.rest; tkOrient(); }
/* a unit-Y mesh stretched from a to b (local), r thick */
function tkLink(m, a, b, r) { const d = _tkC.copy(b).sub(a), L = d.length() || 1e-3; m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(_tkU.set(0, 1, 0), d.divideScalar(L)); m.scale.set(r, L, r); }
const _tkL1 = new THREE.Vector3(), _tkL2 = new THREE.Vector3(), _tkL3 = new THREE.Vector3(), _tkL4 = new THREE.Vector3();
function tkLinks() { const T = TRK; for (const W of T.wheels) { const hubY = T.mountY - W.s, hx = W.sx * (T.track - .32), z = W.lz;
    tkLink(W.armU, _tkL1.set(W.sx * .7, T.mountY - .15, z), _tkL2.set(hx, hubY + .14, z), .06); tkLink(W.armL, _tkL1.set(W.sx * .65, T.mountY - .52, z), _tkL2.set(hx, hubY - .14, z), .055);
    /* the coilover: from its tower on the body (fixed) down to the lower arm near the hub -- its length IS the spring's */
    const top = _tkL3.set(W.sx * .98, T.mountY + .45, z - W.sz * .38), bot = _tkL4.set(W.sx * (T.track - .45), hubY - .05, z - W.sz * .2), d = _tkC.copy(top).sub(bot), L = d.length(); W.coil.position.copy(bot); W.coil.quaternion.setFromUnitVectors(_tkU.set(0, 1, 0), d.divideScalar(L)); W.coil.scale.set(1, L, 1); W.coilL = L; }
  if (T.inst) { T.wheels.forEach((W, i) => { for (const o of [W.armU, W.armL, W.coil]) o.updateMatrix(); T.inst.arms.setMatrixAt(i * 2, W.armU.matrix); T.inst.arms.setMatrixAt(i * 2 + 1, W.armL.matrix); T.inst.coils.setMatrixAt(i, W.coil.matrix); }); T.inst.arms.instanceMatrix.needsUpdate = T.inst.coils.instanceMatrix.needsUpdate = true; } }
function tkSpot(c) { for (let r = 7; r < 40; r += 3) for (let a = 0; a < 6.283; a += .5) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = floorBelow(x, z, c.y + 4); if (Math.abs(y - c.y) < 1.2) { let ok = true; for (const [dx, dz] of [[2.6, 0], [-2.6, 0], [0, 3.6], [0, -3.6]]) if (solidAt(_tkA.set(x + dx, y + 1.2, z + dz))) ok = false; if (ok) return new THREE.Vector3(x, y, z); } } return null; }
function tkPlace(p, yaw) { const T = TRK; if (!T.root) tkModel(); if (T.ride) tkOff(player, false); T.pos.copy(p); T.pos.y += T.rest + T.wR - T.mountY + .1; T.vel.set(0, 0, 0); T.yaw = yaw || 0; T.yr = T.pitch = T.pv = T.roll = T.rv = 0; T.root.visible = true; for (const W of T.wheels) { W.s = W.sPrev = T.rest; } tkOrient(); }
function truckSpawn(front = true) { const P = player, f = _tkA.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); const p = front ? new THREE.Vector3(P.pos.x + f.x * 7, floorBelow(P.pos.x + f.x * 7, P.pos.z + f.z * 7, P.pos.y + 4), P.pos.z + f.z * 7) : tkSpot(P.pos); if (!p) return false; tkPlace(p, P.yaw); return true; }
function tkOrient() { const T = TRK, o = T.root; if (!o) return; o.position.copy(T.pos); o.rotation.order = 'YXZ'; o.rotation.set(-T.pitch, T.yaw, -T.roll); ctrOrient(T, o); /* (12zx) the trick's turn on top */ o.updateMatrixWorld(true); }
/* the body frame: forward / right / up of the body as drawn */
function tkFrame() { const T = TRK; _tkE.set(-T.pitch, T.yaw, -T.roll); _tkQ.setFromEuler(_tkE); _tkF.set(0, 0, 1).applyQuaternion(_tkQ); _tkR.set(-1, 0, 0).applyQuaternion(_tkQ); _tkU.set(0, 1, 0).applyQuaternion(_tkQ); }
/* (2171) the TRUCK TEST COURSE (perf: TRUCK: TEST COURSE): laid out in front of the truck -- a RUBBLE pile, three LOGS, a kicker RAMP up to a 2.4 m
   table + its drop. The truck's own ground (tkFloor = floorBelow + the course's analytic heights), so it costs nothing when it's gone. */
const TKCRS = { on: false, o: new THREE.Vector3(), f: new THREE.Vector3(), r: new THREE.Vector3(), rub: [], logs: [22, 25.5, 29], grp: null };
function tkCourseH(u, v) { const C = TKCRS; let h = -1e9;
  for (const b of C.rub) if (Math.abs(u - b.u) < b.hl && Math.abs(v - b.v) < b.hw) h = Math.max(h, b.h);
  if (Math.abs(v) < 3.5) { for (const lu of C.logs) { const d = Math.abs(u - lu); if (d < .45) h = Math.max(h, Math.sqrt(.45 * .45 - d * d) * .9); }
    if (u > 36 && u < 44) h = Math.max(h, (u - 36) / 8 * 2.4); else if (u >= 44 && u < 47) h = Math.max(h, 2.4); }
  return h; }
function tkFloor(x, z, y) { const f = floorBelow(x, z, y); if (!TKCRS.on) return f; const C = TKCRS, dx = x - C.o.x, dz = z - C.o.z, h = tkCourseH(dx * C.f.x + dz * C.f.z, dx * C.r.x + dz * C.r.z);
  return h > -1e8 && C.o.y + h <= y + .3 ? Math.max(f, C.o.y + h) : f; }
function tkCourse() { const T = TRK, C = TKCRS; if (!T.root) return false; if (C.grp) { scene.remove(C.grp); C.grp.traverse(o => o.geometry && o.geometry.dispose()); }
  C.on = true; C.f.set(Math.sin(T.yaw), 0, Math.cos(T.yaw)); C.r.set(Math.cos(T.yaw), 0, -Math.sin(T.yaw)); C.o.set(T.pos.x, floorBelow(T.pos.x, T.pos.z, T.pos.y), T.pos.z);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; C.rub = []; for (let i = 0; i < 22; i++) C.rub.push({ u: 9 + rnd() * 7, v: (rnd() - .5) * 5, hl: .25 + rnd() * .35, hw: .25 + rnd() * .4, h: .2 + rnd() * .45 });
  const G = new THREE.Group(), L = [], col = [0x6a6478, 0x55505f, 0x7d6a5a, 0x4a4352]; let k = 0;
  for (const b of C.rub) L.push(bkBox(b.hw * 2, b.h, b.hl * 2, b.v, b.h / 2, b.u, col[k++ % 4]));
  for (const lu of C.logs) { const g = new THREE.CylinderGeometry(.45, .45, 7, 10); g.rotateZ(Math.PI / 2); g.scale(1, .9, 1); g.translate(0, 0, lu); L.push(bkCol(g.toNonIndexed ? g : g, 0x6b4a32)); }
  const rs = new THREE.Shape(); rs.moveTo(36, 0); rs.lineTo(44, 2.4); rs.lineTo(47, 2.4); rs.lineTo(47, 0); const rg = new THREE.ExtrudeGeometry(rs, { depth: 7, bevelEnabled: false }); rg.rotateY(-Math.PI / 2); rg.translate(3.5, 0, 0); rg.clearGroups(); bkCol(rg, 0x8a5a9a);
  const m1 = new THREE.Mesh(mergeGeometries(L), BKM.body), m2 = new THREE.Mesh(rg, BKM.body); m1.castShadow = m1.receiveShadow = m2.castShadow = m2.receiveShadow = true; G.add(m1, m2);
  for (const z of [36.05, 44, 46.95]) { const s = new THREE.Mesh(new THREE.BoxGeometry(7.1, .08, .12), new THREE.MeshBasicMaterial({ color: 0x22f0ff, toneMapped: false })); s.position.set(0, (z - 36) / 8 * 2.4 > 2.4 ? 2.42 : Math.min(2.42, (z - 36) / 8 * 2.4 + .04), z); G.add(s); }
  G.position.copy(C.o); G.rotation.y = T.yaw; scene.add(G); C.grp = G; return true; }
function tkCourseOff() { const C = TKCRS; C.on = false; if (C.grp) { scene.remove(C.grp); C.grp = null; } }
function tkLocal(lx, ly, lz, out) { return out.set(lx, ly, lz).applyQuaternion(_tkQ).add(TRK.pos); }
function tkInput() { const T = TRK, m = T.dbg ? { x: T.dbg[0], y: T.dbg[1] } : input.move;   /* (2513) T.dbg: a probe's stick */ if (T.ride && typeof drvCamSteer === 'function') { const c = drvCamSteer(T, m); if (c) return { thr: c.thr, steer: drvSteer(T, c.steer) }; }   /* (2540) CAR STEER: CAMERA (12z) */
  if (T.ride && typeof drvDirect === 'function' && DRV.on) { const c = drvDirect(m); return { thr: c.thr, steer: drvSteer(T, c.steer) }; }   /* (2552) the direct stick (12z) */
  return { thr: T.ride ? clamp(m.y, -1, 1) : 0, steer: T.ride ? (typeof drvSteer === 'function' ? drvSteer(T, clamp(-m.x, -1, 1)) : clamp(-m.x, -1, 1)) : 0 }; }   /* (2262, Colin: 'steering is INVERTED') her yaw grows to the LEFT (+x is her left): the stick's right is -yaw */
function tkPhys(dt, I) { const T = TRK, n = Math.min(6, Math.max(1, Math.ceil(dt * 120))), h = dt / n;   /* (2474) substeps of <= 1/120 s: a stiff bump stop at a low frame rate no longer throws the body to its pitch / roll clamps */
  if (!rfRun(T, dt, I)) /* (12zzk) REAL FLIPS */ for (let s = 0; s < n; s++) { tkFrame(); let fy = 0, tp = 0, tr = 0, hits = 0;
    for (const W of T.wheels) { const m = tkLocal(W.lx, T.mountY, W.lz, _tkA), gh = tkFloor(m.x, m.z, m.y + .3), len = m.y - (gh + T.wR);   /* the spring's length to the ground under it */
      W.sPrev = W.s; W.hit = len < T.rest + T.travel * .5; W.h = gh; W.load = 0;   /* (2513, the buggy's pass 2) touching = within its droop; it GRIPS / drives only by its spring's load */
      if (W.hit) { const comp = clamp(T.rest - len, -T.travel * .5, T.travel), vs = (len - (W.lenPrev ?? len)) / h; let F = T.k * comp - (vs < 0 ? T.c : T.cR) * vs;   /* (2263) the damper: compression c, REBOUND cR (an extending spring is held back: no throw upward) */ if (len < .02) F += Math.min(.3, .02 - len) * 900; F = clamp(F, 0, 420);   /* (the bump stop is capped: a wheel shoved INTO a block must not launch it to the sky) */   /* the spring + the damper; a bump stop */
        fy += F; tp += F * W.lz; tr += F * W.lx; W.load = F; if (F > .5) hits++; W.s = clamp(len, .05, T.rest + T.travel * .5); }
      else W.s = Math.min(T.rest + T.travel * .5, W.s + 3 * h);   /* the wheel droops out */
      W.lenPrev = len; }
    /* the body: gravity + the springs (along world up: a small-angle body) */
    T.vel.y += (fy / T.mass - T.g) * h; if (T.vel.y > 16) T.vel.y = 16; { const kc = carKick(T); if (hits && !(T.hopT > 0) && T.vel.y > kc) T.vel.y = kc; } if (T.hopT > 0) T.hopT -= h;
    if (T.hopLoad > 0) { T.hopLoad -= h; T.vel.y = Math.min(T.vel.y, -(typeof DRV !== 'undefined' ? DRV.hopSink : 3)); if (T.hopLoad <= 0) { T.vel.y = Math.max(T.vel.y, ctrHopV(T, TKB.hopV)); T.hopT = .4; T.pv -= .25; try { sfxSet('land', .35, 1.2, 1.4); } catch (e) {} } }   /* (2530) THE HOP: the springs load (the body pushed down), then fire */
    /* (2263, Colin: 'it pops into the air over every bump') the springs' upward kick capped at T.kick m/s (a HOP is let through) */
    T.pv += (tp / (T.Ip * T.mass) - T.pv * T.angD) * h; T.rv += (-tr / (T.Ir * T.mass) - T.rv * T.angD) * h;   /* front harder = nose UP; left (lx < 0) harder = roll right */
    /* drive (wheels on the ground only) */
    const f = _tkB.set(Math.sin(T.yaw), 0, Math.cos(T.yaw)), r = _tkC.set(Math.cos(T.yaw), 0, -Math.sin(T.yaw)); let vf = T.vel.x * f.x + T.vel.z * f.z, vl = T.vel.x * r.x + T.vel.z * r.z; const g = hits / 4;
    if (hits) { const thr = I.thr; if (thr > .05 || T.boosting) vf += (vf < -.5 ? T.brake : T.acc * (T.boosting ? TKB.acc : 1) * (typeof drvAccK === 'function' ? drvAccK(T, vf) : 1)) * Math.max(thr, T.boosting ? 1 : 0) * h * g; else if (thr < -.05) vf += (vf > .5 ? -T.brake : -T.acc * .7) * -thr * h * g; else vf -= Math.sign(vf) * Math.min(Math.abs(vf), T.coast * h * g);
      vf = clamp(vf, Math.min(-T.rev, (T.vfPrev || 0) * (1 - 1.5 * h)), T.top * (T.boosting ? TKB.top : 1)); if (typeof drvTk === 'function' && drvTk(T, vf, vl, g, h, I)) { vl = T._vl; vf = T._vf; } else vl *= Math.exp(-T.grip * g * h);   /* (2471) 12z FUN DRIVE: the grip capped (slides + catches), wet / dirt, the handbrake */
      let yrT = I.steer * T.turn * clamp(vf / 7, -1, 1) * (1 - .35 * clamp(Math.abs(vf) / T.top, 0, 1)) + (T._yrA || 0); const arc = T._arcYr !== null && T._arcYr !== undefined; if (arc) yrT = T._arcYr; else if (T._yrCap) yrT = clamp(yrT, -T._yrCap, T._yrCap);   /* (2543) PLANTED: no faster than the tyres hold (12z) */ T.yr += (yrT - T.yr) * Math.min(1, (arc ? drvBite(T) * Math.max(g, .75) : 6 * g) * h);
      T.rv += -(typeof drvRollA === 'function' ? drvRollA(T.yr * vf) : T.yr * vf) * T.rollTurn * g * 60 * h; T.pv += (vf - (T.vfPrev ?? vf)) / Math.max(h, 1e-4) * T.pitchAcc * g * 60 * h * .05; }   /* the body rolls OUT of the turn; squats under throttle, dives on the brake */
    else { vl *= Math.exp(-T.airGrip * h); T.yr *= Math.exp(-.6 * h); }
    if (typeof hlRun === 'function') vf = hlRun(T, vf, I.thr, h, hits, f); T.vfPrev = vf; T.vel.x = f.x * vf + r.x * vl; T.vel.z = f.z * vf + r.z * vl; T.yaw += T.yr * h;
    T.pv = clamp(T.pv, -4, 4); T.rv = clamp(T.rv, -4, 4); T.pitch = ajTilt(T, T.pitch + T.pv * h, 1.35, true); T.roll = ajTilt(T, T.roll + T.rv * h, 1);
    if (!hits && !(T._aj && T._aj.up > .25)) { T.pitch *= Math.exp(-.25 * h); T.roll *= Math.exp(-.4 * h); }   /* in the air it levels a little (the stick is not an air control: a blockout) */
    /* move, with the walls: a step at a time; at speed BLOCK walls break (the melee smash's carve), static walls stop it */
    const sp = Math.hypot(T.vel.x, T.vel.z); T.speed = vf;
    for (const ax of ['x', 'z']) { const d = T.vel[ax] * h; if (!d) continue; T.pos[ax] += d;
      let hitW = false; for (const [lx, lz] of [[1.3, 3.0], [-1.3, 3.0], [1.3, -3.0], [-1.3, -3.0], [0, 3.3], [0, -3.2], [1.3, 0], [-1.3, 0]]) { tkLocal(lx, .3, lz, _tkA); if (solidAt(_tkA) && !(typeof carInside === 'function' && carInside(_tkA, ax, d))) { hitW = true; T.wallN = (T.wallN || 0) + 1; break; } }
      if (hitW) { let broke = 0; if (sp > T.smashV && typeof blockCarve === 'function') { tkFrame(); const dir = _tkF.clone().multiplyScalar(Math.sign(vf) || 1); dir.y = 0; dir.normalize(); const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(dir, up).normalize(), pw = T.pos.clone().addScaledVector(dir, 1.9); pw.y = T.pos.y - .6;
          try { broke = blockCarve(pw, dir, up, right, 0, 1.6 + sp * h * 2, [-1.2, -.8, -.4, 0, .4, .8, 1.2], 2.4, h, MSB.st, 1.3); } catch (e) {} if (broke) { T.smashes += broke; if (typeof CTC !== 'undefined' && CTC.live && !T.boosting) { T.vel.x *= .88; T.vel.z *= .88; } else T.vel[ax] *= .9; try { shake = Math.max(shake, (.12) * (typeof DRV !== 'undefined' ? DRV.shakeK : 1)); } catch (e) {} } }
        if (!broke) { T.pos[ax] -= d; if (Math.abs(T.vel[ax]) > 6) { try { sfxSet('imp_metal', Math.min(.7, Math.abs(T.vel[ax]) * .04), .6, .75); } catch (e) {} } T.vel[ax] *= -.25; } } }
    T.pos.y += T.vel.y * h;
    /* never through the ground: the body's belly above the highest floor under it */
    { let top = -1e9; for (const W of T.wheels) top = Math.max(top, W.h); const belly = T.pos.y - .1; if (belly < top + .25) { T.pos.y = top + .35; if (T.vel.y < 0) T.vel.y *= -.15; } }
    if (hits && T.air > .35) { T.landT = .3; try { sfxSet('land', Math.min(.8, .3 + T.air * .25), .55, .65); shake = Math.max(shake, (Math.min(.25, T.air * .12)) * (typeof DRV !== 'undefined' ? DRV.shakeK : 1)); } catch (e) {} } T.air = hits ? 0 : T.air + h; ctrStep(T, h, hits); }   /* ctrStep: 12zx the air tricks */
  /* the wheels as drawn: their spring length + spin + the front steer */
  const L0 = T.mass * T.g / 4, sqK = typeof DRV !== 'undefined' ? DRV.squash : 0;
  for (const W of T.wheels) { W.sq = (W.sq || 0) + (clamp(((W.load || 0) / L0 - 1.25) * .07, 0, sqK) - (W.sq || 0)) * Math.min(1, 22 * dt);   /* (2513) TYRE SQUASH on a hard landing (about the hub) */
    W.g.scale.set(1, 1 - W.sq, 1 + W.sq * .6); W.g.position.y = T.mountY - W.s - T.wR * W.sq; W.spin += W.front || !(T.hbOn && T.ride && typeof DRV !== 'undefined' && DRV.ebWhip) ? T.speed * dt / T.wR : 0; /* the e-brake locks the REAR wheels */ W.sp.rotation.x = W.spin; W.g.rotation.y = W.front ? (typeof drvWheelSteer === 'function' ? drvWheelSteer(T, W, tkInput().steer) : clamp(tkInput().steer, -1, 1) * .45) : 0; }   /* (2474) 12z: Ackermann + the lock by speed + the drift countersteer */
  tkLinks(); if (T.glow) T.glow.material.color.setHex(T.ride ? TKC.CY : 0x0e5a66); }
/* HEAVY: robots in its way are shoved + hurt */
function tkShove(dt) { const T = TRK, sp = Math.hypot(T.vel.x, T.vel.z); if (sp < 3 || typeof golems === 'undefined') return;
  for (const G of golems) { if (!G.alive || !G.pos) continue; const dx = G.pos.x - T.pos.x, dz = G.pos.z - T.pos.z, d = Math.hypot(dx, dz); if (d > 2.9 || Math.abs(G.pos.y - T.pos.y) > 2.5) continue; const cd = G._tkCd || 0; if (performance.now() - cd < 400) continue; G._tkCd = performance.now();
    const nx = dx / (d || 1), nz = dz / (d || 1), push = new THREE.Vector3(nx * sp * .8 + T.vel.x * .5, Math.min(9, sp * .4), nz * sp * .8 + T.vel.z * .5); if (G.vel) { G.vel.x += push.x; G.vel.y = Math.max(G.vel.y || 0, push.y); G.vel.z += push.z; G.grounded = false; }
    try { hurtGolem(G, sp * .25, push.clone().normalize(), G.pos.clone()); } catch (e) {} T.shoves++; try { sfxSet('imp_metal', .6, .7, .85); shake = Math.max(shake, (.1) * (typeof DRV !== 'undefined' ? DRV.shakeK : 1)); } catch (e) {} } }
/* guns: her fire input, from the roof gun, down the camera */
function tkGuns(dt) { const T = TRK; T.gunT -= dt; if (!T.ride || !input.firing || (typeof DRV !== 'undefined' && DRV.hbStick > .05)) return;   /* (2530) the right stick pulled down is the handbrake, not the gun */ if (T.gunT > 0) return; T.gunT = .11; const from = T.gun.getWorldPosition(new THREE.Vector3()); from.y += .1; const d = camera.getWorldDirection(new THREE.Vector3());
  try { fireBullet(from.addScaledVector(d, 1.1), d, GUNS.rifle || GUNS.pistol); T.shots++; } catch (e) {} }
/* getting in / out */
function tkHold(P, dt) { const T = TRK, R = pads.R, keyH = !!(keys.KeyG || LOAD.padHold); if (T.keyLock && !keyH) T.keyLock = false;
  const thumb = !T.ride && rideBtnHeld() /* (12zzd) */, held = thumb || (keyH && !T.keyLock);
  T.near = !T.ride && !carBusy(T) && !P.kd && !GF.local && P.grounded && Math.hypot(T.pos.x - P.pos.x, T.pos.z - P.pos.z) < 4.2 && Math.abs(T.pos.y - P.pos.y) < 3;
  T.offT = Math.max(0, T.offT - dt);
  if ((T.near || T.ride) && held && !(T.offT > 0)) { T.hold += thumb ? 9 : dt; if (T.hold >= .4) { T.hold = 0; T.armT = R.id !== null ? R.t0 : performance.now(); T.keyLock = keyH; if (T.ride) tkOff(P, false); else tkOn(P); } } else T.hold = Math.max(0, T.hold - dt * 4); }
function tkOn(P) { const T = TRK; if (T.ride || carBusy(T)) return; try { if (typeof camEaseStart === 'function') camEaseStart(camera, 'truck'); } catch (e) {} T.ride = true;   /* (2530) the camera EASES in (05l), out in tkOff */ T.board = TKG.on ? { t: 0, from: P.pos.clone(), yaw0: P.yaw } : null; T.near = false; T.camSnap = true; T.camYaw = T.yaw; T.hol0 = HOL.on; HOL.on = true; try { sfxSet('clang', .35, .6, .7); } catch (e) {} if (typeof rideTapReset === 'function') rideTapReset(); }
function tkOff(P, crash) { const T = TRK; if (!T.ride) return; try { if (typeof camEaseStart === 'function') camEaseStart(camera, 'truck'); } catch (e) {} T.ride = false; T.offT = .8; HOL.on = T.hol0; tkFrame(); const side = tkLocal(-2.9, .6, 0, new THREE.Vector3()); T.board = null;
  if (TKG.on && !crash) { const st = tkLocal(.45, .75, -.1, new THREE.Vector3()), out = tkLocal(1, 0, 0, new THREE.Vector3()).sub(T.pos).setY(0).normalize(); P.pos.copy(st); P.vel.copy(T.vel).multiplyScalar(.5).addScaledVector(out, TKG.outV); P.vel.y = Math.max(P.vel.y, TKG.outUp); carLeft(T); }   /* (2264) she JUMPS OUT over her side (the driver's, +x) from the seat */
  else { P.pos.set(side.x, Math.max(side.y, floorBelow(side.x, side.z, side.y + 1)) + .05, side.z); P.vel.copy(T.vel).multiplyScalar(.4); P.vel.y = Math.max(P.vel.y, 5); } P.grounded = false; P.air = .01; P.yaw = T.yaw; camYaw = T.yaw;
  try { if (typeof resetOnFoot === 'function') resetOnFoot(P, T.yaw); } catch (e) {} if (model) { model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); } try { sfxSet('whoosh', .4, .8, .9); } catch (e) {} }
if (typeof rideExitReg === 'function') rideExitReg('truck', () => TRK.ride, () => tkOff(player, false));
function tkPrompt() { const T = TRK, R = pads.R; if (typeof bkP === 'undefined') return; const other = (typeof BIKE !== 'undefined' && (BIKE.near || BIKE.ride)) || (typeof JETV !== 'undefined' && (JETV.near || JETV.ride)); const show = !selecting && !other && T.near;
  if (!show) { if (T.promptOn) { T.promptOn = false; bkP.style.display = 'none'; } return; } T.promptOn = true; if (bkP.style.display !== 'flex') bkP.style.display = 'flex'; bkP.style.left = (R.ox > 0 ? R.ox : innerWidth * .8) + 'px'; bkP.style.top = (R.oy > 0 ? R.oy : innerHeight * .72) + 'px';
  bkPf.setAttribute('stroke-dashoffset', (402.1 * (1 - clamp(T.hold / .4, 0, 1))).toFixed(1)); if (bkPt.textContent !== 'DRIVE') bkPt.textContent = 'DRIVE'; }
/* the frame hooks (10): the ride eats the sticks first; after the frame, her seat + the chase cam */
function truckPre(P, dt) { const T = TRK; if (selecting || !T.on || GF.local) return;
  if (!T.built) { if (!model || document.getElementById('load')) return; T.built = true; if (!T.root) tkModel(); const p = tkSpot(P.pos); if (p) tkPlace(p, P.yaw + Math.PI / 2); else if (!truckSpawn(true)) T.root.visible = false; return; }
  if (!T.root || !T.root.visible) return;
  if (T.ride) tkJumpBtn(dt, !!input.jump);   /* (2262) the jump button's tap (hop) / hold (boost), read before the double-tap exit takes the press */
  if (T.ride && typeof rideJumpTap === 'function' && rideJumpTap()) { tkOff(P, false); input.jump = false; }
  const I = tkInput(); if (T.ride) { input.move.set(0, 0); input.jump = input.roll = input.swing = input.slide = input.slam = false; input.rollQ = input.swingQ = 0; P.jumpBuf = 0; }
  tkHold(P, dt); tkPhys(Math.min(dt, 1 / 20), I); tkShove(dt); tkGuns(dt); if (T.ride) { input.firing = input.downShot = input.fist = false; } tkOrient();   /* (her own gun stays quiet: the roof gun fires) */
  if (T.ride) { tkLocal(.45, .55, -.1, _tkA);
    if (T.board && T.board.sd) { sdStep(T, P, dt); return; }   /* (12zzs) in + out through the side */
    if (T.board) { const B = T.board, J = TKG.t; B.t += dt; const u = Math.min(1, B.t / J), h = tkSm(Math.min(1, u * 1.2)), y0 = B.from.y, y1 = _tkA.y, yc = Math.max(y0, y1) + TKG.h;   /* (2264) THE JUMP IN: up over the side in an arc, then down into the seat (the horizontal lands first) */
      P.pos.set(B.from.x + (_tkA.x - B.from.x) * h, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * yc + u * u * y1, B.from.z + (_tkA.z - B.from.z) * h); P.vel.set(0, (2 * (1 - u) * (yc - y0) + 2 * u * (y1 - yc)) / J, 0);
      P.grounded = false; P.air = Math.max(.12, B.t); P.jumpT = B.t; P.yaw += Math.atan2(Math.sin(T.yaw - P.yaw), Math.cos(T.yaw - P.yaw)) * Math.min(1, 8 * dt);
      if (u >= 1) { T.board = null; P.pos.copy(_tkA); P.vel.set(0, 0, 0); P.grounded = true; P.air = 0; try { sfxSet('land', .3, .9, 1); sfxSet('clang', .25, .7, .8); } catch (e) {} } return; }
    P.pos.copy(_tkA); P.vel.set(0, 0, 0); P.yaw = T.yaw; P.grounded = true; P.air = 0; P.jumps = 0; P.rollT = 0; P.slideT = 0; } }
/* (2264, Colin: 'she should jump up and drop into the driver's seat over the side, and jump out over the side when leaving') TKG: the jump in (TKG.t s, TKG.h m over the
   higher end) and out (TKG.outV m/s sideways + TKG.outUp up, from the seat). Perf: TRUCK JUMP IN / OUT ON / OFF (OFF = the old pop). */
var TKG = { on: (() => { try { return localStorage.getItem('jax.tkjump') !== 'OFF'; } catch (e) { return true; } })(), t: .6, h: 1.3, outV: 4.2, outUp: 6.5 };
const tkSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TRUCK JUMP IN / OUT: ' + (TKG.on ? 'ON (over the side, into the seat)' : 'OFF (the old pop)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TKG.on = !TKG.on; try { localStorage.setItem('jax.tkjump', TKG.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
/* (2262, Colin) TRUCK BOOST + HOP on the jump button: a TAP (released under TKB.tapT s) = a HOP (the springs load, then up ~1 m: kerbs, rubble, fun); HELD = BOOST
   (x TKB.top top speed, x TKB.acc drive) while its meter lasts (TKB.drain / s, refills TKB.fill / s, re-arms at .2), the LED bar + underglow flare, the tail flames, a
   whoosh; the double tap still gets her out (05l). Perf: TRUCK HOP ON / OFF, TRUCK BOOST power. */
var TKB = { top: 1.45, acc: 2.2, drain: .4, fill: .22, tapT: .22, hop: (() => { try { return localStorage.getItem('jax.tkhop') !== 'OFF'; } catch (e) { return true; } })(), hopV: 10.5,   /* (2530, Colin: 'it barely leaves the ground') 6.5 -> 10.5: ~0.9 m -> ~2.3 m */ hops: 0, boosts: 0 };
function tkJumpBtn(dt, edge) { const T = TRK, tb = typeof DRVCAM !== 'undefined' && DRVCAM.boost, held = !!keys.Space || tb || (typeof padA !== 'undefined' && !!padA.held); T.bst = T.bst ?? 1;   /* (2552) tb: the right thumb's boost (12z drvInput) */
  if (tb && !T.jArm) { T.jArm = true; T.jT = TKB.tapT; } if (edge && drvHopWait(T, held)) edge = false; if (drvHopDue(T)) edge = true;
  if (edge) { T.jT = 0; T.jArm = true; }
  if (T.jArm && held) { T.jT += dt; if (T.jT >= TKB.tapT && !T.boosting && T.bst > .2) { T.boosting = true; TKB.boosts++; try { sfxSet('whoosh', .55, .7, .85); } catch (e) {} } }
  if (T.jArm && !held) { T.jArm = false; if (T.jT < TKB.tapT && TKB.hop) tkHop(); }
  if (T.boosting && (!held || T.bst <= 0)) T.boosting = false;
  T.bst = clamp(T.bst + (T.boosting ? -TKB.drain : TKB.fill) * dt, 0, 1);
  const k = T.boosting ? 1 + .6 * Math.sin(performance.now() * .03) : 0; if (T.ledM) T.ledM.color.setRGB(.13 * (1 + k * 2.5), .94 * (1 + k * 1.6), 1 * (1 + k * 1.6)); for (const f of T.flames || []) { f.visible = !!T.boosting; if (T.boosting) f.scale.set(1, .8 + .5 * Math.random(), 1); } }
function tkHop() { const T = TRK; const on = T.wheels.filter(w => w.hit).length; if (on < 3) return; TKB.hops++; const pre = typeof DRV !== 'undefined' ? DRV.hopPre : 0; if (pre > 0) { T.hopLoad = pre; return; }   /* (2530) a preload first (the springs squash, then fire: tkPhys) */
  T.vel.y = Math.max(T.vel.y, ctrHopV(T, TKB.hopV)); T.hopT = .35; T.pv -= .25; try { sfxSet('land', .3, 1.3, 1.5); } catch (e) {} }
setTimeout(() => { if (window.JAX) window.JAX.TKB = TKB; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TRUCK HOP: ' + (TKB.hop ? 'ON (tap jump = hop, hold = boost)' : 'OFF (hold jump = boost)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TKB.hop = !TKB.hop; try { localStorage.setItem('jax.tkhop', TKB.hop ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b);
  if (typeof perfStep === 'function') perfStep('TRUCK BOOST (top speed x)', () => TKB.top, v => { TKB.top = Math.round(v * 100) / 100; }, .05, 1, 2.2, v => (+v).toFixed(2) + 'x'); }, 0);
/* she DRIVES, seated: her hips on the driver's seat, the feet on the pedals, the hands on the wheel (05m's IK) */
function tkPose(P) { const T = TRK; if (!model || !T.seatL) return; T.root.updateMatrixWorld(true); const q = T.root.quaternion, seat = T.root.localToWorld(_tkA.copy(T.seatL));
  root.position.copy(seat); root.quaternion.copy(q); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const bn = typeof bkBones === 'function' ? bkBones() : null; if (!bn || !bn.hips) { model.position.set(0, -.8, 0); return; }
  bn.hips.getWorldPosition(_tkB); root.position.add(_tkC.copy(seat).sub(_tkB)); root.updateMatrixWorld(true);
  const U = _tkU.set(0, 1, 0).applyQuaternion(q).clone(), F = new THREE.Vector3(0, 0, 1).applyQuaternion(q), L = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
  const sp = [bn.sp, bn.sp1, bn.sp2].filter(Boolean); for (const s of sp) bkRotW(s, new THREE.Quaternion().setFromAxisAngle(L, .12 / sp.length));
  for (const s of [1, -1]) { const Lf = s > 0, ped = T.root.localToWorld(T.pedL[Lf ? 0 : 1].clone()), grip = T.root.localToWorld(T.gripL[Lf ? 0 : 1].clone());
    try { bkIK(Lf ? bn.ul : bn.ur, Lf ? bn.ll : bn.lr, Lf ? bn.fl : bn.fr, ped, F.clone().addScaledVector(U, .6)); bkIK(Lf ? bn.al : bn.ar, Lf ? bn.fal : bn.far, Lf ? bn.hl : bn.hr, grip, U.clone().negate().addScaledVector(L, .5 * s)); } catch (e) {} } }
function truckPost(cam, P, dt) { const T = TRK; if (!T.root || selecting || !T.on || !T.root.visible) return; tkPrompt(); if (T.ride && !T.board) tkPose(P); if (!T.ride || (typeof DBG !== 'undefined' && DBG.camHook)) return;
  T.camYaw += typeof drvCamYaw === 'function' ? drvCamYaw(T, dt, 3) : Math.atan2(Math.sin(T.yaw - T.camYaw), Math.cos(T.yaw - T.camYaw)) * (1 - Math.exp(-3 * dt)); camYaw = T.camYaw;   /* (2540) the right-stick ORBIT + the delayed auto-follow (12z) */
  const kP = carPortrait(T), d = (11 + Math.abs(T.speed) * .12) * kP + (typeof DRVW !== 'undefined' && typeof DRV !== 'undefined' ? DRVW.fovK * DRV.boostCam : 0),   /* (2513) the boost CAMERA PUSH */ fx = Math.sin(T.camYaw), fz = Math.cos(T.camYaw), want = _tkB.set(T.pos.x - fx * d, T.pos.y + 4.6 * kP, T.pos.z - fz * d);
  { const fl = floorBelow(want.x, want.z, want.y + 1); if (want.y < fl + 1) want.y = fl + 1; }
  if (T.camSnap) { T.camP.copy(want); T.camSnap = false; } else T.camP.lerp(want, 1 - Math.exp(-5 * dt)); cam.position.copy(T.camP); cam.lookAt(T.pos.x + fx * 4, (typeof carLookY === 'function' ? carLookY(T, dt) : T.pos.y) + 1.2, T.pos.z + fz * 4); carPorLook(T, cam, kP); }
setTimeout(() => { if (window.JAX) window.JAX.truck = { TRK, spawn: (f = true) => truckSpawn(f), on: () => tkOn(player), off: () => tkOff(player, false), course: () => tkCourse(), courseOff: () => tkCourseOff(), TKCRS };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TRUCK: SPAWN IN FRONT OF HER'; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); truckSpawn(true); }); perfRow('PLAYER & MOVES', b);
  { const c = document.createElement('button'), lc = () => c.textContent = 'TRUCK: TEST COURSE ' + (TKCRS.on ? 'ON (tap: off)' : 'OFF (tap: lay it in front)'); lc(); c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (TKCRS.on) tkCourseOff(); else { if (!TRK.root || !TRK.root.visible) truckSpawn(true); tkCourse(); } lc(); }); perfRow('PLAYER & MOVES', c); }
  if (typeof perfStep === 'function') { perfStep('TRUCK SPRING (k)', () => TRK.k, v => { TRK.k = v; }, 4, 14, 160, v => (+v).toFixed(0)); perfStep('TRUCK DAMPING (c, compression)', () => TRK.c, v => { TRK.c = Math.round(v * 10) / 10; }, .5, .5, 30, v => (+v).toFixed(1)); perfStep('TRUCK REBOUND (cR)', () => TRK.cR, v => { TRK.cR = Math.round(v * 10) / 10; }, .5, .5, 40, v => (+v).toFixed(1)); perfStep('TRUCK MASS', () => TRK.mass, v => { TRK.mass = Math.round(v * 10) / 10; }, .1, .5, 4, v => (+v).toFixed(1)); perfStep('TRUCK UP-KICK CAP', () => TRK.kick, v => { TRK.kick = Math.round(v * 10) / 10; }, .5, 1, 16, v => v + ' m/s'); perfStep('TRUCK TRACK (half width)', () => TRK.track, v => { TRK.track = Math.round(v * 100) / 100; for (const W of TRK.wheels) W.lx = W.sx * TRK.track; tkRebuild(); }, .05, 1.3, 2.2, v => (+v).toFixed(2) + ' m'); perfStep('TRUCK WHEELBASE (half)', () => TRK.base, v => { TRK.base = Math.round(v * 100) / 100; tkRebuild(); }, .05, 1.8, 2.8, v => (+v).toFixed(2) + ' m'); perfStep('TRUCK TOP SPEED', () => TRK.top, v => { TRK.top = v; }, 1, 10, 40, v => v + ' m/s'); } }, 0);
