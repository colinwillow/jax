// ---------------------------------------------------------------- THE SKY FREIGHTER, first slice (his, Dec 8: "more verticality ... jet-powered container ships
// stacked with block crates that drift or hover over the city, dock crane arms loading them ... climb buildings, up the crates, onto a freighter"; the spark: a
// T-shirt, images/reference/sky_freighter/shirt_crane_ship_tetris.webp). ONE freighter + ONE dock crane, on its own, before anything is populated.
//   THE SHIP (local: +Z = bow, +X = port side): a container hull in the city's own block paint (01 pjMat, by ROLE: a dark keel row, portholes, a magenta trim
//   band, a hazard-striped bow, the deck) out of 1 m cells -- one instanced draw per style; a bridge tower at the stern (glass + tech panels, neon corners, a
//   mast); four thrusters under the hull, their flames pointing down (the jet's shader flame, 05q); running lights (port red, starboard green, a white masthead,
//   an amber bow blink). THE CARGO: tetromino pieces dropped onto the deck Tetris-style (deterministic) -- uneven, climbable 1 m steps, coloured by piece.
//   It hovers SF.alt over the roofs by her spawn, drifts round a slow circle and bobs. It CARRIES her: standing on any of its boxes (P.grounded on a top) she
//   moves with it; a box that rises into her lifts her; one that slides into her shoves her out (the 05c crane's rules). Its colliders (hull, bow steps, bridge,
//   the cargo columns merged into runs) are live STATIC boxes while she is within SF.near m (so bullets / the grapple / the jet hit them), off further out.
//   THE DOCK CRANE: on the tallest roof near it, a mast + a slewing jib + a trolley + a hook. Its loop: hook down onto the dock pad's crate, hoist, slew
//   (tracking the drifting ship), trolley + lower onto the bow pad, let go -- the crate rides the ship a while (a collider too) -- hoist, slew back; a new crate
//   waits on the dock. Perf PERFORMANCE: SKY FREIGHTER ON / OFF + its draws / tris. NOT YET: lanes / traffic, more ships, shooting crates loose.
const SF = { on: (() => { try { return localStorage.getItem('jax.skyf') !== '0'; } catch (e) { return true; } })(), built: false, g: null, crane: null, pos: new THREE.Vector3(), home: new THREE.Vector3(), t: 0,
  alt: 3.5, drift: 3, driftT: 48, bob: .32, bobT: 6.5, near: 90, boxes: [], live: false, rideB: null, carried: 0, draws: 0, tris: 0, cyc: 0, err: 0 };
const _sfA = new THREE.Vector3(), _sfB = new THREE.Vector3(), _sfM = new THREE.Matrix4(), _sfQ = new THREE.Quaternion(), _sfS = new THREE.Vector3(1, 1, 1);
const SF_PIECES = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]];
const SF_COLS = [0x36f4ff, 0xffd23a, 0xff3ad2, 0xff7a2a, 0x5aff7a, 0x9a6aff, 0xff3a4a];
function sfRand(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// ---- the look
function sfCrateTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#b4b4b4'; for (let x = 6; x < 60; x += 7) g.fillRect(x, 6, 3, 52); g.strokeStyle = '#5a5a5a'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58); g.fillStyle = '#ffffff'; g.fillRect(8, 8, 6, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function sfBuild() { if (SF.built) return; SF.built = true; const G = SF.g = new THREE.Group(); G.name = 'sky freighter'; const cells = new Map();   /* style -> matrices */
  const put = (st, x, y, z, sx = 1, sy = 1, sz = 1) => { (cells.get(st) || cells.set(st, []).get(st)).push(new THREE.Matrix4().compose(_sfA.set(x, y, z), _sfQ.identity(), _sfB.set(sx, sy, sz))); };
  const halfW = z => z > 8 ? Math.max(.9, 4.5 - (z - 8) * .8) : 4.5, inHull = (x, y, z) => y > 0 && y < 3 && Math.abs(z) < 13 && Math.abs(x) < halfW(z), inBr = (x, y, z) => y > 3 && y < 7 && x > -3 && x < 3 && z > -13 && z < -9;
  for (let z = -12.5; z <= 12.5; z++) for (let y = .5; y < 3; y++) for (let x = -4; x <= 4; x++) { if (!inHull(x, y, z)) continue;
    const shell = !inHull(x - 1, y, z) || !inHull(x + 1, y, z) || !inHull(x, y - 1, z) || !inHull(x, y + 1, z) || !inHull(x, y, z - 1) || !inHull(x, y, z + 1); if (!shell) continue;
    const side = !inHull(x - 1, y, z) || !inHull(x + 1, y, z); let st = 0;
    if (y < 1) st = 5; else if (z > 10.5) st = 10; else if (y > 2 && side) st = 2; else if (y > 1 && y < 2 && side && ((z + 12.5) % 3 === 1)) st = 4; else if (side && z < -10) st = 7; else if (y > 2) st = 0;
    put(st, x, y, z); }
  for (let z = -12.5; z <= -9.5; z++) for (let y = 3.5; y < 7; y++) for (let x = -2.5; x <= 2.5; x++) { const sh = !inBr(x - 1, y, z) || !inBr(x + 1, y, z) || !inBr(x, y + 1, z) || !inBr(x, y, z - 1) || !inBr(x, y, z + 1); if (!sh) continue;
    const corner = (Math.abs(x) > 2 && (z < -12 || z > -10)); put(corner ? 9 : y > 4.5 && y < 6.5 && (z > -10 || Math.abs(x) > 2) ? 4 : y > 6 ? 3 : 8, x, y, z); }
  for (let y = 7.5; y < 10; y++) put(1, 0, y, -11, .5, 1, .5);   /* the mast */
  SF.meshes = []; for (const [st, L] of cells) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), pjMat(st), L.length); L.forEach((M, i) => m.setMatrixAt(i, M)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); SF.meshes.push(m); }
  // the cargo: tetromino pieces dropped onto the deck (x -3.5 .. 3.5, z -7.5 .. 8.5), at most 6 high, so the top of the stack (9 m over the keel) is the ship's high point, over the bridge (7)
  const H = []; for (let i = 0; i < 8; i++) H.push(new Array(17).fill(0)); const R = sfRand(4321), crates = [];
  for (let n = 0; n < 64; n++) { const P = SF_PIECES[Math.floor(R() * SF_PIECES.length)], rot = Math.floor(R() * 4), col = SF_COLS[Math.floor(R() * SF_COLS.length)];
    const cs = P.map(([a, b]) => rot === 0 ? [a, b] : rot === 1 ? [b, -a] : rot === 2 ? [-a, -b] : [-b, a]); const mx = Math.min(...cs.map(c => c[0])), mz = Math.min(...cs.map(c => c[1]));
    const ox = Math.floor((R() + R()) * 4), oz = Math.floor((R() + R() + R()) / 3 * 17)   /* (a mound: heaped mid-deck, stepping down to the rails) */, C = cs.map(([a, b]) => [a - mx + ox, b - mz + oz]); if (C.some(([a, b]) => a > 7 || b > 16)) continue;
    const top = Math.max(...C.map(([a, b]) => H[a][b])); if (top >= 6) continue; for (const [a, b] of C) { for (let y = H[a][b]; y <= top; y++) crates.push([a - 3.5, 3.5 + y, b - 7.5, col]); H[a][b] = top + 1; } }   /* (the gap under an overhang is filled in the piece's colour: what you see is the column you collide with) */
  { const tex = sfCrateTex(), m = new THREE.InstancedMesh(new THREE.BoxGeometry(.98, .98, .98), new THREE.MeshStandardMaterial({ map: tex, roughness: .55, metalness: .25 }), crates.length + 1);
    crates.forEach(([x, y, z, c], i) => { m.setMatrixAt(i, _sfM.makeTranslation(x, y, z)); m.setColorAt(i, new THREE.Color(c)); }); m.setMatrixAt(crates.length, _sfM.makeTranslation(0, -1e4, 0)); m.setColorAt(crates.length, new THREE.Color(0xffffff));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); SF.crateMesh = m; SF.crateMat = m.material; SF.nCrates = crates.length; }
  SF.H = H;
  // thrusters under the hull: housing, a glowing ring, a flame pointing DOWN
  { const hous = new THREE.CylinderGeometry(.75, .9, 1.1, 12), ring = new THREE.TorusGeometry(.72, .09, 6, 18), fl = new THREE.ConeGeometry(.62, 1, 12, 1, true); fl.translate(0, -.5, 0);
    const mH = new THREE.MeshStandardMaterial({ color: 0x2a2e44, roughness: .5, metalness: .5 }), mR = new THREE.MeshBasicMaterial({ color: 0x36f4ff, toneMapped: false });
    SF.flames = []; for (const [x, z] of [[2.6, 7], [-2.6, 7], [2.6, -7], [-2.6, -7]]) { const h = new THREE.Mesh(hous, mH); h.position.set(x, -.45, z); G.add(h); const r = new THREE.Mesh(ring, mR); r.rotation.x = Math.PI / 2; r.position.set(x, -1, z); G.add(r);
      const f = new THREE.Mesh(fl, typeof jvFlameMat === 'function' ? jvFlameMat('#f2ffff', '#36f4ff') : new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }));
      f.position.set(x, -1.05, z); f.scale.set(1, 2.6, 1); G.add(f); SF.flames.push(f); } }
  // running lights
  { const lb = (c, x, y, z, s = .4) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); G.add(m); return m; };
    SF.lights = [lb(0xff2a2a, 4.62, 2.6, 0), lb(0xff2a2a, 4.62, 2.6, -8), lb(0x2aff6a, -4.62, 2.6, 0), lb(0x2aff6a, -4.62, 2.6, -8), lb(0xffffff, 0, 10.15, -11, .3)]; SF.blink = lb(0xffb02a, 0, 3.15, 12.4, .35);
    SF.pad = lb(0xffd23a, 0, 3.02, 10.3, 1); SF.pad.scale.set(2.2, .04, 2.2); }   /* the bow pad the crane sets its crate on */
  // the colliders (ship-local): the hull + its bow steps, the bridge, the cargo columns merged into runs along z
  const L = [[-4.5, 0, -13, 4.5, 3, 8], [-3.7, 0, 8, 3.7, 3, 10], [-2.1, 0, 10, 2.1, 3, 12], [-.9, 0, 12, .9, 3, 13], [-3, 3, -13, 3, 7, -9]];
  for (let a = 0; a < 8; a++) { let b = 0; while (b < 17) { const h = H[a][b]; if (!h) { b++; continue; } let e = b; while (e + 1 < 17 && H[a][e + 1] === h) e++; L.push([a - 4, 3, b - 8, a - 3, 3 + h, e + 1 - 8]); b = e + 1; } }
  SF.boxes = L.map(l => ({ l, min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'metal', sf: 1 }));
  sfPlace(); scene.add(G); sfCraneBuild(); sfCount(); }
// where: the roofs near her spawn -- the ship over the tallest stretch it can clear, the crane on the tallest roof beside it
function sfPlace() { const P = player, c = P.pos.clone(); let best = null;
  for (let r = 16; r <= 46; r += 6) for (let a = 0; a < 6.283; a += .5) { const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; let top = 0; for (let dx = -8; dx <= 8; dx += 2) for (let dz = -16; dz <= 16; dz += 2) top = Math.max(top, floorBelow(x + dx, z + dz, 80));
    const s = -Math.abs(top - 14) - r * .05; if (!best || s > best.s) best = { s, x, z, top }; }
  SF.home.set(best.x, best.top + SF.alt + 1.2, best.z); SF.pos.copy(SF.home); SF.g.position.copy(SF.pos); SF.roofTop = best.top; }
// ---- the dock crane
function sfCraneBuild() { const C = SF.crane = { g: new THREE.Group(), t: 0, st: 'down', crateOn: 'dock' }; const hp = SF.home;
  let best = null; for (let gx = -36; gx <= 36; gx += 1.5) for (let gz = -36; gz <= 36; gz += 1.5) { const r = Math.hypot(gx, gz); if (r < 11 || r > 36) continue;   /* (the roofs here are towers: a fine grid, not rings) */
    const x = hp.x + gx, z = hp.z + gz, y = floorBelow(x, z, 80); if (y < 4) continue; let flat = true; for (const [dx, dz] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) if (Math.abs(floorBelow(x + dx, z + dz, 80) - y) > .4) flat = false;
    if (!flat) continue; const s = -Math.abs(y - SF.roofTop) - r * .25; if (!best || s > best.s) best = { s, x, y, z }; }   /* (a ROOF near her ship's own roofline, not the street) */
  if (!best) best = { x: hp.x + 18, y: 0, z: hp.z }; C.base = new THREE.Vector3(best.x, best.y, best.z); C.g.position.copy(C.base); const mastH = Math.max(8, SF.home.y + 8 - best.y); C.mastH = mastH;
  const box = (st, w, h, d, x, y, z, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pjMat(st)); m.position.set(x, y, z); m.castShadow = true; (par || C.g).add(m); return m; };
  box(5, 3, .6, 3, 0, .3, 0); box(1, 1, mastH, 1, 0, mastH / 2 + .6, 0);   /* the base + the mast */
  const slew = C.slew = new THREE.Group(); slew.position.y = mastH + .6; C.g.add(slew); box(8, 1.6, 1.4, 1.8, 0, .7, -.6, slew);   /* the cab */
  const reach = Math.hypot(hp.x - best.x, hp.z - best.z) + 6; C.reach = reach; box(10, .6, .6, reach + 2, 0, 1.6, reach / 2 - 1, slew); box(5, 1.2, 1, 3, 0, 1.4, -4, slew);   /* the jib (hazard) + the counterweight */
  const tro = C.tro = new THREE.Group(); tro.position.set(0, 1.25, 6); slew.add(tro); box(0, .8, .35, .9, 0, 0, 0, tro);
  C.cable = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 5).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ color: 0x15161f })); tro.add(C.cable);
  C.hook = new THREE.Group(); tro.add(C.hook); box(10, .6, .25, .6, 0, 0, 0, C.hook);
  C.crate = new THREE.Mesh(new THREE.BoxGeometry(1.96, .98, .98), new THREE.MeshStandardMaterial({ map: SF.crateMat.map, color: 0xff7a2a, roughness: .55, metalness: .25 })); C.crate.castShadow = true; scene.add(C.crate);
  C.dock = new THREE.Vector3(best.x + 3.2, best.y, best.z); for (const [dx, dz] of [[3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2], [2.2, 2.2], [-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2]]) if (Math.abs(floorBelow(best.x + dx, best.z + dz, 80) - best.y) < .3) { C.dock.set(best.x + dx, best.y, best.z + dz); break; }   /* (the dock pad: on the same roof) */ { const pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, .1, 2.6), new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false })); pad.position.copy(C.dock).setY(best.y + .05); scene.add(pad); C.padM = pad; }
  C.lamp = new THREE.Mesh(new THREE.BoxGeometry(.35, .35, .35), new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false })); C.lamp.position.set(0, 2.2, reach + .8); slew.add(C.lamp);
  C.cbox = { min: new THREE.Vector3(best.x - .5, best.y, best.z - .5), max: new THREE.Vector3(best.x + .5, best.y + mastH + .6, best.z + .5), surf: 'metal', sf: 1 };
  scene.add(C.g); C.legT = 0; C.leg = 0; }
// the crane's loop: legs of [what, seconds]; every leg eases (smoothstep); the slew + trolley follow the drifting ship live
const SF_LEGS = [['lower', 2.6], ['grab', .7], ['hoist', 2.4], ['slew', 4.2], ['lower', 2.8], ['let', .8], ['hoist', 2.2], ['slew', 4]];
function sfCraneTick(dt) { const C = SF.crane; if (!C) return; C.legT += dt; const L = SF_LEGS[C.leg]; if (C.legT >= L[1]) { C.legT = 0; C.leg = (C.leg + 1) % SF_LEGS.length; sfCraneLeg(C.leg); } const u = Math.min(1, C.legT / L[1]), e = u * u * (3 - 2 * u);
  const toShip = C.leg >= 3 && C.leg <= 6, shipPad = _sfA.set(0, 3, 10.3).add(SF.pos), dock = C.dock, tgt = toShip ? shipPad : dock;
  const angOf = p => Math.atan2(p.x - C.base.x, p.z - C.base.z), radOf = p => Math.hypot(p.x - C.base.x, p.z - C.base.z);
  const aD = angOf(dock), aS = angOf(shipPad), rD = radOf(dock), rS = radOf(shipPad); let ang, rad;
  if (C.leg === 3) { ang = aD + sfWrap(aS - aD) * e; rad = rD + (rS - rD) * e; } else if (C.leg === 7) { ang = aS + sfWrap(aD - aS) * e; rad = rS + (rD - rS) * e; } else { ang = toShip ? aS : aD; rad = toShip ? rS : rD; }
  C.slew.rotation.y = ang; C.tro.position.z = Math.min(rad, C.reach);
  const topY = C.slew.position.y + C.base.y + 1.25, lowY = (toShip ? shipPad.y : dock.y) + 1.6, highY = topY - 2.2; let hy;
  if (L[0] === 'lower') hy = highY + (lowY - highY) * e; else if (L[0] === 'hoist') hy = lowY + (highY - lowY) * e; else if (L[0] === 'slew') hy = highY; else hy = lowY;
  const len = Math.max(.5, topY - hy); C.cable.scale.y = len; C.hook.position.y = -len;
  C.hook.updateMatrixWorld(true); const hw = C.hook.getWorldPosition(_sfB);
  if (C.carry) C.crate.position.set(hw.x, hw.y - .62, hw.z); else if (C.crateOn === 'ship') C.crate.position.copy(SF.pos).add(_sfA.set(0, 3.5, 10.3)); else C.crate.position.set(dock.x, dock.y + .5, dock.z);
  C.crate.rotation.y = C.slew.rotation.y; C.lamp.visible = Math.sin(SF.t * 4) > 0; }
function sfCraneLeg(i) { const C = SF.crane; if (i === 1) { C.carry = true; C.crateOn = 'hook'; try { sfxSet('clang', .25, .8, .9); } catch (e) {} }
  if (i === 5) { C.carry = false; C.crateOn = 'ship'; SF.cyc++; try { sfxSet('clang', .3, .6, .7); } catch (e) {} }
  if (i === 0 && C.crateOn === 'ship') { C.crateOn = 'dock'; } }   /* the next cycle: the delivered crate is stowed, a fresh one waits on the dock */
const sfWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// ---- every frame (10 update, after the crane)
function sfTick(dt) { if (!SF.on) { if (SF.built) { SF.g.visible = false; if (SF.crane) { SF.crane.g.visible = SF.crane.crate.visible = SF.crane.padM.visible = false; } sfLive(false); } return; }
  if (selecting) return; if (!SF.built) { if (!model || !player) return; sfBuild(); } SF.g.visible = true; SF.crane.g.visible = SF.crane.crate.visible = SF.crane.padM.visible = true; SF.t += dt; const P = player;
  // she rides? (before it moves): grounded on the top of one of its boxes
  SF.rideB = null; if (SF.live && P.grounded) for (const b of SF.boxes) if (Math.abs(P.pos.y - b.max.y) < .15 && P.pos.x > b.min.x - .1 && P.pos.x < b.max.x + .1 && P.pos.z > b.min.z - .1 && P.pos.z < b.max.z + .1) { SF.rideB = b; break; }
  const old = _sfB.copy(SF.pos), w = SF.t / SF.driftT * 6.283; SF.pos.set(SF.home.x + Math.sin(w) * SF.drift, SF.home.y + Math.sin(SF.t / SF.bobT * 6.283) * SF.bob, SF.home.z + Math.cos(w) * SF.drift * .6);
  const dx = SF.pos.x - old.x, dy = SF.pos.y - old.y, dz = SF.pos.z - old.z; SF.g.position.copy(SF.pos); SF.g.rotation.z = Math.sin(SF.t * .7) * .012; SF.g.rotation.x = Math.sin(SF.t * .53) * .008;   /* (a hair of roll for life; the colliders stay level) */
  for (const b of SF.boxes) { const l = b.l; b.min.set(SF.pos.x + l[0], SF.pos.y + l[1], SF.pos.z + l[2]); b.max.set(SF.pos.x + l[3], SF.pos.y + l[4], SF.pos.z + l[5]); }
  if (SF.crane.crateOn === 'ship') { if (!SF.dbox) SF.dbox = { min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'metal', sf: 1 }; SF.dbox.min.set(SF.pos.x - 1, SF.pos.y + 3, SF.pos.z + 9.8); SF.dbox.max.set(SF.pos.x + 1, SF.pos.y + 4, SF.pos.z + 10.8); }
  const near = Math.hypot(P.pos.x - SF.pos.x, P.pos.z - SF.pos.z) < SF.near; sfLive(near);
  if (SF.rideB) { P.pos.x += dx; P.pos.y = SF.rideB.max.y; P.pos.z += dz; if (P.vel.y < 0) P.vel.y = 0; SF.carried += Math.hypot(dx, dz); }   /* carried: its move is hers */
  if (near) for (const b of SF.boxes) { if (b === SF.rideB) continue; if (P.pos.x + HALF <= b.min.x || P.pos.x - HALF >= b.max.x || P.pos.z + HALF <= b.min.z || P.pos.z - HALF >= b.max.z || P.pos.y >= b.max.y || P.pos.y + HEIGHT <= b.min.y) continue;
    if (b.max.y - P.pos.y < .6) { P.pos.y = b.max.y; if (P.vel.y < 0) P.vel.y = 0; continue; }   /* a top that rose into her feet lifts her */
    const px = Math.min(P.pos.x + HALF - b.min.x, b.max.x - (P.pos.x - HALF)), pz = Math.min(P.pos.z + HALF - b.min.z, b.max.z - (P.pos.z - HALF)); if (px < pz) P.pos.x += P.pos.x < (b.min.x + b.max.x) / 2 ? -px : px; else P.pos.z += P.pos.z < (b.min.z + b.max.z) / 2 ? -pz : pz; }
  for (let i = 0; i < SF.flames.length; i++) { const f = SF.flames[i]; f.scale.y = 2.4 + Math.sin(SF.t * 23 + i) * .18; if (f.material.uniforms) { f.material.uniforms.uK.value = .85; f.material.uniforms.uT.value = SF.t; } }
  SF.blink.visible = Math.sin(SF.t * 3.2) > .2; sfCraneTick(dt); }
function sfLive(on) { if (on === SF.live) { if (on && SF.crane) sfDelivered(); return; } SF.live = on; const add = b => { if (!STATIC.includes(b)) STATIC.push(b); }, rem = b => { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); };
  for (const b of SF.boxes) on ? add(b) : rem(b); if (SF.crane) on ? add(SF.crane.cbox) : rem(SF.crane.cbox); if (!on && SF.dbox) rem(SF.dbox); if (on) sfDelivered(); }
function sfDelivered() { if (!SF.dbox) return; const want = SF.live && SF.crane.crateOn === 'ship', i = STATIC.indexOf(SF.dbox); if (want && i < 0) STATIC.push(SF.dbox); else if (!want && i >= 0) STATIC.splice(i, 1); }
function sfCount() { let d = 0, t = 0; const walk = o => { o.traverse(m => { if (!m.isMesh || !m.visible) return; d++; const g = m.geometry, tr = (g.index ? g.index.count : g.attributes.position.count) / 3; t += tr * (m.isInstancedMesh ? m.count : 1); }); };
  walk(SF.g); if (SF.crane) { walk(SF.crane.g); d += 2; t += 24; } SF.draws = d; SF.tris = Math.round(t); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY FREIGHTER: ' + (SF.on ? 'ON' : 'OFF') + (SF.built ? '  (' + SF.draws + ' draws, ' + (SF.tris / 1000).toFixed(1) + 'k tris, ' + SF.boxes.length + ' colliders)' : ''); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SF.on = !SF.on; try { localStorage.setItem('jax.skyf', SF.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.sf = { SF, top: () => { let best = null; for (const b of SF.boxes) if (!best || b.max.y > best.max.y) best = b; return best && [(best.min.x + best.max.x) / 2, best.max.y, (best.min.z + best.max.z) / 2]; },
  info: () => ({ on: SF.on, built: SF.built, pos: SF.pos.toArray().map(v => +v.toFixed(2)), live: SF.live, riding: !!SF.rideB, carried: +SF.carried.toFixed(2), draws: SF.draws, tris: SF.tris, boxes: SF.boxes.length, crates: SF.nCrates, roof: SF.roofTop, leg: SF.crane && SF_LEGS[SF.crane.leg][0], crate: SF.crane && SF.crane.crateOn, cyc: SF.cyc }) }; }, 0);
