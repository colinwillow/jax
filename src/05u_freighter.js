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
  sfCargoBuild(G);
  sfJetsBuild(G);
  // running lights
  { const lb = (c, x, y, z, s = .4) => { const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, y, z); G.add(m); return m; };
    SF.lights = [lb(0xff2a2a, 4.62, 2.6, 0), lb(0xff2a2a, 4.62, 2.6, -8), lb(0x2aff6a, -4.62, 2.6, 0), lb(0x2aff6a, -4.62, 2.6, -8), lb(0xffffff, 0, 10.15, -11, .3)]; SF.blink = lb(0xffb02a, 0, 3.15, 12.4, .35);
    SF.pad = lb(0xffd23a, 0, 3.02, 10.3, 1); SF.pad.scale.set(2.2, .04, 2.2); }   /* the bow pad the crane sets its crate on */
  // the colliders (ship-local): the hull + its bow steps, the bridge; the cargo's own (per pallet, rebuilt when a block goes / comes back) follow
  SF.hullBoxes = [[-4.5, 0, -13, 4.5, 3, 8], [-3.7, 0, 8, 3.7, 3, 10], [-2.1, 0, 10, 2.1, 3, 12], [-.9, 0, 12, .9, 3, 13], [-3, 3, -13, 3, 7, -9]].map(l => ({ l, min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'metal', sf: 1 }));
  for (const P of SF.pal) sfPalBoxes(P); sfBoxList();
  sfPlace(); scene.add(G); sfCraneBuild(); sfCount(); }
// ---- THE CARGO (pass 2, his on 1318: "PALLETS stacked with our in-game style breakable blocks ... mixed styles ... not the Rubik's-cube boxes ... EVERYTHING
// BUILDS ON EVERYTHING"): 9 x 4 pallets (1.5 m, a slatted wood deck) on the hold, each a stack of the world's own 0.5 m painted blocks (01 pjMat styles, by
// role: a body style + a cap course; heights heaped mid-deck so the top of the cargo stays the ship's high point). They break like the world's: a bullet takes
// ONE block (debris in its colour + its surface's impact, 09 bulletHit), a blast takes everything in its radius (03 explode), the blocks above drop into the
// gap; left alone SF.reb s, the missing ones rebuild lowest first (a cyan flash as each lands). Colliders: per pallet, its columns merged into boxes,
// rebuilt on every change. (Not the world's cell grid: the ship moves -- its blocks live in the ship's frame, drawn one instanced mesh per style.)
const SFC = { cell: .5, pal: 1.5, deck: 3, slab: .15, xs: [-2.7, -.9, .9, 2.7], zs: [-7.2, -5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4, 7.2], reb: 7, rate: 18, flashT: .35, broken: 0, rebuilt: 0, blast: 0 };
const SFC_BODY = [0, 1, 5, 6, 7, 8, 2, 10, 0, 5], SFC_CAP = [3, 9, 2, 3, 8, 3];
function sfCargoBuild(G) { const R = sfRand(9071); SF.pal = []; let n = 0;
  for (const z of SFC.zs) for (const x of SFC.xs) { const mound = 1 - Math.abs(x) / 3.6 * .45 - Math.abs(z) / 8 * .55, r = R(), r2 = R();
    if (r < .1 && Math.abs(z) > 2) { SF.pal.push(sfPalMake(x, z, null, 0, 0, R)); continue; }   /* an empty pallet: a step / a gap to walk */
    const h = Math.max(1, Math.min(9, Math.round(1 + mound * 8 * (.55 + r2 * .6)))), body = SFC_BODY[Math.floor(R() * SFC_BODY.length)], cap = R() < .7 ? SFC_CAP[Math.floor(R() * SFC_CAP.length)] : body;
    SF.pal.push(sfPalMake(x, z, body, cap, h, R)); n++; }
  // the pallet decks: wood slats + runners (one merged mesh)
  { const geos = []; for (const P of SF.pal) { for (let k = 0; k < 5; k++) { const g = new THREE.BoxGeometry(SFC.pal, .05, .22); g.translate(P.x, SFC.deck + SFC.slab - .025, P.z - .64 + k * .32); geos.push(g); }
      for (const xx of [-.62, 0, .62]) { const g = new THREE.BoxGeometry(.16, .1, SFC.pal); g.translate(P.x + xx, SFC.deck + .05, P.z); geos.push(g); } }
    const m = new THREE.Mesh(sfMerge(geos), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: .85, metalness: .05 })); m.castShadow = m.receiveShadow = true; G.add(m); }
  // one instanced mesh per block style (capacity: every block it could ever hold)
  const cap = new Map(); for (const P of SF.pal) for (const c of P.orig) for (const st of c) cap.set(st, (cap.get(st) || 0) + 1);
  SF.cm = new Map(); for (const [st, k] of cap) { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(SFC.cell, SFC.cell, SFC.cell), pjMat(st), k); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    m.setColorAt(0, new THREE.Color(1, 1, 1)); G.add(m); SF.cm.set(st, m); }
  sfCargoDraw(); }
function sfPalMake(x, z, body, cap, h, R) { const P = { x, z, cols: [], orig: [], boxes: [], hitT: -99, flash: [] };
  const shape = body === null ? 0 : Math.floor(R() * 4);   /* 0 block, 1 stepped, 2 pyramid, 3 a tower in the middle */
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { let hh = h; if (body === null) hh = 0; else if (shape === 1) hh = Math.max(1, h - a); else if (shape === 2) hh = Math.max(1, h - (a !== 1) - (b !== 1)); else if (shape === 3 && a === 1 && b === 1) hh = Math.min(10, h + 2);
    const col = []; for (let y = 0; y < hh; y++) col.push(y === hh - 1 && hh > 1 ? cap : body); P.cols.push(col); P.orig.push(col.slice()); }
  return P; }
function sfMerge(geos) { let n = 0; for (const g of geos) n += g.index.count; const pos = [], nor = [], idx = []; let base = 0;
  for (const g of geos) { const p = g.attributes.position.array, q = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); } for (const i of g.index.array) idx.push(i + base); base += p.length / 3; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out; }
const _sfC = new THREE.Color(), _sfCW = new THREE.Color(1, 1, 1), _sfCF = new THREE.Color(.55, 2.2, 2.6);
function sfCargoDraw() { for (const m of SF.cm.values()) m.count = 0; const now = SF.t;
  for (const P of SF.pal) for (let c = 0; c < 9; c++) { const a = Math.floor(c / 3), b = c % 3, col = P.cols[c];
    for (let y = 0; y < col.length; y++) { const m = SF.cm.get(col[y]), i = m.count++; m.setMatrixAt(i, _sfM.makeTranslation(P.x - SFC.pal / 2 + (a + .5) * SFC.cell, SFC.deck + SFC.slab + (y + .5) * SFC.cell, P.z - SFC.pal / 2 + (b + .5) * SFC.cell));
      const fl = P.flash[c * 16 + y]; m.setColorAt(i, fl && now - fl < SFC.flashT ? _sfC.copy(_sfCF).lerp(_sfCW, (now - fl) / SFC.flashT) : _sfCW); } }
  for (const m of SF.cm.values()) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } SF.cargoDirty = false; }
// a pallet's colliders: rows of equal-height columns merged, then equal rows merged; + the slatted deck
function sfPalBoxes(P) { const out = [[P.x - SFC.pal / 2, SFC.deck, P.z - SFC.pal / 2, P.x + SFC.pal / 2, SFC.deck + SFC.slab, P.z + SFC.pal / 2]], runs = [];
  for (let a = 0; a < 3; a++) { let b = 0; while (b < 3) { const h = P.cols[a * 3 + b].length; if (!h) { b++; continue; } let e = b; while (e + 1 < 3 && P.cols[a * 3 + e + 1].length === h) e++; runs.push([a, a, b, e, h]); b = e + 1; } }
  for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) { const A = runs[i], B = runs[j]; if (A && B && B[0] === A[1] + 1 && B[2] === A[2] && B[3] === A[3] && B[4] === A[4]) { A[1] = B[0]; runs[j] = null; } }
  for (const r of runs) if (r) out.push([P.x - SFC.pal / 2 + r[0] * SFC.cell, SFC.deck + SFC.slab, P.z - SFC.pal / 2 + r[2] * SFC.cell, P.x - SFC.pal / 2 + (r[1] + 1) * SFC.cell, SFC.deck + SFC.slab + r[4] * SFC.cell, P.z - SFC.pal / 2 + (r[3] + 1) * SFC.cell]);
  const live = SF.live; if (live) for (const b of P.boxes) { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); }
  P.boxes = out.map(l => ({ l, min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'rock', sf: 1, pal: P })); if (SF.pos) sfBoxPlace(P.boxes); if (live) for (const b of P.boxes) STATIC.push(b); }
function sfBoxList() { SF.boxes = SF.hullBoxes.slice(); for (const P of SF.pal) for (const b of P.boxes) SF.boxes.push(b); }
function sfBoxPlace(L) { for (const b of L) { const l = b.l; b.min.set(SF.pos.x + l[0], SF.pos.y + l[1], SF.pos.z + l[2]); b.max.set(SF.pos.x + l[3], SF.pos.y + l[4], SF.pos.z + l[5]); } }
// which block a world point is in: [pallet, column, level] or null
function sfCellAt(p) { if (!SF.built || !SF.on || !SF.pal) return null; const lx = p.x - SF.pos.x, ly = p.y - SF.pos.y - SFC.deck - SFC.slab, lz = p.z - SF.pos.z; if (ly < 0 || ly > 6 || Math.abs(lx) > 3.6 || Math.abs(lz) > 8) return null;
  for (const P of SF.pal) { const u = lx - (P.x - SFC.pal / 2), v = lz - (P.z - SFC.pal / 2); if (u < 0 || v < 0 || u >= SFC.pal || v >= SFC.pal) continue; const c = Math.floor(u / SFC.cell) * 3 + Math.floor(v / SFC.cell), y = Math.floor(ly / SFC.cell);
    return y < P.cols[c].length ? [P, c, y] : null; } return null; }
function sfBreak(P, c, y, burst) { const st = P.cols[c][y], a = Math.floor(c / 3), b = c % 3; P.cols[c].splice(y, 1); P.hitT = SF.t; SFC.broken++;
  const wx = SF.pos.x + P.x - SFC.pal / 2 + (a + .5) * SFC.cell, wy = SF.pos.y + SFC.deck + SFC.slab + (y + .5) * SFC.cell, wz = SF.pos.z + P.z - SFC.pal / 2 + (b + .5) * SFC.cell, col = (typeof FAMCOL !== 'undefined' && FAMCOL['pj' + st]) || 0x6a6470;
  try { for (let i = 0; i < (burst ? 5 : 3); i++) spawnDebris(wx + rand(-.15, .15), wy + rand(-.1, .15), wz + rand(-.15, .15), rand(-2.5, 2.5) * (burst ? 2 : 1), rand(1.5, 4.5), rand(-2.5, 2.5) * (burst ? 2 : 1), col, rand(.09, .16), 2.5, 8, 'pj' + st); } catch (e) {}
  for (let k = y; k < 16; k++) P.flash[c * 16 + k] = undefined;   /* (the blocks above drop one course: no stale flash) */
  return st; }
// 09 bulletHit: a shot inside a cargo block takes it
function sfCargoShot(p) { const h = sfCellAt(p); if (!h) return null; const st = sfBreak(h[0], h[1], h[2], false); sfPalBoxes(h[0]); sfBoxList(); SF.cargoDirty = true; return 'block_' + ((typeof PJSURF !== 'undefined' && PJSURF[st]) || 'rock'); }
// 03 explode: a blast takes every block in its radius
function sfCargoBlast(p, R) { if (!SF.built || !SF.on || !SF.pal || p.distanceTo(SF.pos) > R + 12) return; let n = 0;
  for (const P of SF.pal) { let hit = false; for (let c = 0; c < 9; c++) { const a = Math.floor(c / 3), b = c % 3, x = SF.pos.x + P.x - SFC.pal / 2 + (a + .5) * SFC.cell, z = SF.pos.z + P.z - SFC.pal / 2 + (b + .5) * SFC.cell;
      for (let y = P.cols[c].length - 1; y >= 0; y--) { const wy = SF.pos.y + SFC.deck + SFC.slab + (y + .5) * SFC.cell; if (Math.hypot(x - p.x, wy - p.y, z - p.z) < R) { sfBreak(P, c, y, true); hit = true; n++; } } }
    if (hit) sfPalBoxes(P); }
  if (n) { sfBoxList(); SF.cargoDirty = true; SFC.blast += n; } }
// the rebuild: a pallet left alone SFC.reb s gets its blocks back, lowest course first, SFC.rate a second
function sfCargoTick(dt) { SF.rebAcc = (SF.rebAcc || 0) + dt * SFC.rate; let budget = Math.floor(SF.rebAcc); SF.rebAcc -= budget; let changed = false;
  for (const P of SF.pal) { if (SF.t - P.hitT < SFC.reb) continue; let any = false;
    while (budget > 0) { let best = -1, by = 99; for (let c = 0; c < 9; c++) { const L = P.cols[c].length; if (L < P.orig[c].length && L < by) { by = L; best = c; } } if (best < 0) break;
      P.cols[best].push(P.orig[best][by]); P.flash[best * 16 + by] = SF.t; budget--; any = true; SFC.rebuilt++; }
    if (any) { sfPalBoxes(P); changed = true; } if (budget <= 0) break; }
  if (changed) { sfBoxList(); SF.cargoDirty = true; try { sfxSet('clang', .08, 1.6, 1.8); } catch (e) {} }
  if (SF.cargoDirty || SF.pal.some(P => P.flash.some(t => t !== undefined && SF.t - t < SFC.flashT + .05))) sfCargoDraw(); }
// ---- THE JETS (pass 2, his: "they read as unclear and look UPSIDE DOWN ... nozzles point down, with housings, glow inside the bell, a heat shimmer / exhaust, no
// glow balls"): four nacelles on pylons under the hull. Each: a ribbed housing (collar + band + intake grille), a BELL nozzle (a lathe that flares DOWN, dark
// outside, a hot gradient inside), a glowing throat disc up in the bell, a flame that is WIDE at the throat and tapers DOWN (the jet's flame shader, 05q), and
// a heat-shimmer plume under it (two crossed planes, a scrolling noise, additive and faint). Gimballed a few degrees with the drift.
const SFJ_FS = `uniform float uT; uniform vec3 uC; varying vec2 vU;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ float y = vU.y, x = abs(vU.x - .5) * 2.; float w = n(vec2(vU.x * 5. + sin(y * 9. + uT * 3.) * .4, y * 4. + uT * 3.2)) * n(vec2(vU.x * 11., y * 7. + uT * 5.));
    float a = w * smoothstep(1., .35, x) * smoothstep(0., .25, y) * smoothstep(1., .55, y) * .55; gl_FragColor = vec4(uC * a, a); }`;
const SFJ_VS = 'varying vec2 vU; void main(){ vU = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
function sfJetsBuild(G) { SF.flames = []; SF.jets = []; SF.shim = [];
  const mH = new THREE.MeshStandardMaterial({ color: 0x2c3048, roughness: .45, metalness: .65 }), mBand = pjMat(9), mDark = new THREE.MeshStandardMaterial({ color: 0x15161e, roughness: .6, metalness: .7, side: THREE.DoubleSide });
  const mIn = new THREE.ShaderMaterial({ side: THREE.BackSide, toneMapped: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying float vY; void main(){ float k = smoothstep(-.8, 0., vY); vec3 c = mix(vec3(.05, .25, .35), vec3(1.2, 2.4, 2.6), k * k) * (.9 + .1 * sin(uT * 31.)); gl_FragColor = vec4(c, 1.); }' });
  const bellPts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; bellPts.push(new THREE.Vector2(.46 + .42 * Math.pow(u, 1.6), -u * .8)); }
  const bell = new THREE.LatheGeometry(bellPts, 22), inner = new THREE.LatheGeometry(bellPts.map(p => new THREE.Vector2(p.x - .035, p.y)), 22);
  const hous = new THREE.CylinderGeometry(.7, .62, 1.05, 16), collar = new THREE.CylinderGeometry(.76, .76, .14, 16), band = new THREE.CylinderGeometry(.74, .74, .1, 16), rib = new THREE.BoxGeometry(.08, .9, .12), pyl = new THREE.BoxGeometry(.5, .6, 1.6), throat = new THREE.CircleGeometry(.44, 20);
  const fl = new THREE.ConeGeometry(.42, 1, 18, 1, true); fl.rotateX(Math.PI); fl.translate(0, -.5, 0);   /* (pass 2: WIDE at the throat, the tip DOWN -- it was flipped) */
  const plane = new THREE.PlaneGeometry(1.5, 3.2); plane.translate(0, -1.6, 0);
  for (const [x, z] of [[2.6, 6.8], [-2.6, 6.8], [2.6, -6.6], [-2.6, -6.6]]) { const J = new THREE.Group(); J.position.set(x, -.05, z); G.add(J);
    const add = (geo, mat, y, sx = 1) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; J.add(m); return m; };
    add(pyl, mH, -.05); const nac = new THREE.Group(); nac.position.y = -.3; J.add(nac); const N = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; nac.add(m); return m; };
    { const at = (g, x, y, z, ry = 0) => g.clone().applyMatrix4(_sfM.compose(_sfA.set(x, y, z), _sfQ.setFromAxisAngle(_sfB.set(0, 1, 0), ry), _sfS.set(1, 1, 1)));   /* (one mesh per material per nacelle: 4 draws, not 14) */
      N(sfMerge([at(hous, 0, -.55, 0), at(collar, 0, -.05, 0)]), mH, 0); const dk = [at(collar, 0, -1.05, 0), at(bell, 0, -1.1, 0)];
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; dk.push(at(rib, Math.sin(a) * .68, -.55, Math.cos(a) * .68, a)); } N(sfMerge(dk), mDark, 0); }
    N(band, mBand, -.62); const bi = N(inner, mIn, -1.1); const th = N(throat, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 2.8), toneMapped: false }), -1.12); th.rotation.x = Math.PI / 2;
    const f = new THREE.Mesh(fl, typeof jvFlameMat === 'function' ? jvFlameMat('#f2ffff', '#36f4ff') : new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false }));
    f.position.y = -1.14; f.scale.set(1, 2.1, 1); f.renderOrder = 3; nac.add(f); SF.flames.push(f);
    for (let k = 0; k < 2; k++) { const sm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(.45, .8, 1) } }, vertexShader: SFJ_VS, fragmentShader: SFJ_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      const p = new THREE.Mesh(plane, sm); p.position.y = -1.9; p.rotation.y = k * Math.PI / 2 + .4; p.renderOrder = 4; nac.add(p); SF.shim.push(p); }
    SF.jets.push({ J, nac, inner: bi }); }
  SF.jetIn = mIn; }
function sfJetsTick(dt) { for (let i = 0; i < SF.flames.length; i++) { const f = SF.flames[i]; f.scale.y = 2.0 + Math.sin(SF.t * 23 + i) * .15 + Math.sin(SF.t * 41 + i * 2) * .06; f.scale.x = f.scale.z = 1 + Math.sin(SF.t * 37 + i) * .04; if (f.material.uniforms) { f.material.uniforms.uK.value = .85; f.material.uniforms.uT.value = SF.t; } }
  for (const p of SF.shim) p.material.uniforms.uT.value = SF.t; if (SF.jetIn) SF.jetIn.uniforms.uT.value = SF.t;
  const vx = (SF.vx || 0), vz = (SF.vz || 0); for (const J of SF.jets) { J.nac.rotation.x += (clamp(-vz * .35, -.12, .12) - J.nac.rotation.x) * Math.min(1, 3 * dt); J.nac.rotation.z += (clamp(vx * .35, -.12, .12) - J.nac.rotation.z) * Math.min(1, 3 * dt); } }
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
  C.crate = new THREE.Mesh(new THREE.BoxGeometry(1.96, .98, .98), new THREE.MeshStandardMaterial({ map: sfCrateTex(), color: 0xff7a2a, roughness: .55, metalness: .25 })); C.crate.castShadow = true; scene.add(C.crate);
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
  sfBoxPlace(SF.boxes); SF.vx = dx / Math.max(1e-4, dt); SF.vz = dz / Math.max(1e-4, dt);
  if (SF.crane.crateOn === 'ship') { if (!SF.dbox) SF.dbox = { min: new THREE.Vector3(), max: new THREE.Vector3(), surf: 'metal', sf: 1 }; SF.dbox.min.set(SF.pos.x - 1, SF.pos.y + 3, SF.pos.z + 9.8); SF.dbox.max.set(SF.pos.x + 1, SF.pos.y + 4, SF.pos.z + 10.8); }
  const near = Math.hypot(P.pos.x - SF.pos.x, P.pos.z - SF.pos.z) < SF.near; sfLive(near);
  if (SF.rideB) { P.pos.x += dx; P.pos.y = SF.rideB.max.y; P.pos.z += dz; if (P.vel.y < 0) P.vel.y = 0; SF.carried += Math.hypot(dx, dz); }   /* carried: its move is hers */
  if (near) for (const b of SF.boxes) { if (b === SF.rideB) continue; if (P.pos.x + HALF <= b.min.x || P.pos.x - HALF >= b.max.x || P.pos.z + HALF <= b.min.z || P.pos.z - HALF >= b.max.z || P.pos.y >= b.max.y || P.pos.y + HEIGHT <= b.min.y) continue;
    if (b.max.y - P.pos.y < .6) { P.pos.y = b.max.y; if (P.vel.y < 0) P.vel.y = 0; continue; }   /* a top that rose into her feet lifts her */
    const px = Math.min(P.pos.x + HALF - b.min.x, b.max.x - (P.pos.x - HALF)), pz = Math.min(P.pos.z + HALF - b.min.z, b.max.z - (P.pos.z - HALF)); if (px < pz) P.pos.x += P.pos.x < (b.min.x + b.max.x) / 2 ? -px : px; else P.pos.z += P.pos.z < (b.min.z + b.max.z) / 2 ? -pz : pz; }
  sfJetsTick(dt); sfCargoTick(dt);
  SF.blink.visible = Math.sin(SF.t * 3.2) > .2; sfCraneTick(dt); }
function sfLive(on) { if (on === SF.live) { if (on && SF.crane) sfDelivered(); return; } SF.live = on; const add = b => { if (!STATIC.includes(b)) STATIC.push(b); }, rem = b => { const i = STATIC.indexOf(b); if (i >= 0) STATIC.splice(i, 1); };
  for (const b of SF.boxes) on ? add(b) : rem(b); if (SF.crane) on ? add(SF.crane.cbox) : rem(SF.crane.cbox); if (!on && SF.dbox) rem(SF.dbox); if (on) sfDelivered(); }
function sfDelivered() { if (!SF.dbox) return; const want = SF.live && SF.crane.crateOn === 'ship', i = STATIC.indexOf(SF.dbox); if (want && i < 0) STATIC.push(SF.dbox); else if (!want && i >= 0) STATIC.splice(i, 1); }
function sfCount() { let d = 0, t = 0; const walk = o => { o.traverse(m => { if (!m.isMesh || !m.visible) return; d++; const g = m.geometry, tr = (g.index ? g.index.count : g.attributes.position.count) / 3; t += tr * (m.isInstancedMesh ? m.count : 1); }); };
  walk(SF.g); if (SF.crane) { walk(SF.crane.g); d += 2; t += 24; } SF.draws = d; SF.tris = Math.round(t); }
// ---- perf + debug
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY FREIGHTER: ' + (SF.on ? 'ON' : 'OFF') + (SF.built ? '  (' + SF.draws + ' draws, ' + (SF.tris / 1000).toFixed(1) + 'k tris, ' + SF.boxes.length + ' colliders)' : ''); lb(); setInterval(lb, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SF.on = !SF.on; try { localStorage.setItem('jax.skyf', SF.on ? '1' : '0'); } catch (er) {} lb(); }); perfRow('PERFORMANCE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.sf = { SF, top: () => { let best = null; for (const b of SF.boxes) if (b.pal && (!best || b.max.y > best.max.y)) best = b; return best && [(best.min.x + best.max.x) / 2, best.max.y, (best.min.z + best.max.z) / 2]; },
  info: () => ({ on: SF.on, built: SF.built, pos: SF.pos.toArray().map(v => +v.toFixed(2)), live: SF.live, riding: !!SF.rideB, carried: +SF.carried.toFixed(2), draws: SF.draws, tris: SF.tris, boxes: SF.boxes.length, blocks: SF.pal ? SF.pal.reduce((n, P) => n + P.cols.reduce((m, c) => m + c.length, 0), 0) : 0, broken: SFC.broken, rebuilt: SFC.rebuilt, roof: SF.roofTop, leg: SF.crane && SF_LEGS[SF.crane.leg][0], crate: SF.crane && SF.crane.crateOn, cyc: SF.cyc }) }; }, 0);
