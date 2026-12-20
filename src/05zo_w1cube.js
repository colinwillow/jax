// ---------------------------------------------------------------- WORLD 1, PIECE 2: THE GRAVITY CUBE world + its power node (docs/WORLD1_BEATS.md, PIECE SPECS 2).
// A 48 m rounded cube (r 2.5) floating in a sector, with its OWN GRAVITY: one GF.orb body (00b gravOrbit, the orbit sandbox's rules -- capture when it pulls
// 1.25x the world, ~7 m off its skin; her frame turns onto it at 5 rad/s, momentum / heading / camera carried; TOUCH within 1.2 m always captures). She walks
// all 6 faces. The POWER NODE sits on the face hidden from the tower (-x in the sector frame): touch it or shoot it -> nodeLit 'cube' (secBeat). A SOCKET on
// the top face for piece 4's launcher (inst.socket). Dressed as a little world: voxel buildings (stepped tiers, painted facades, self-lit windows), pink neon
// trim + panel lines, two pink orbit rings.
// REUSABLE: w1CubeBuild(table, { origin, rotY, sec }) -- everything is relative to the sector origin + rotation; ids namespaced by sec. GF.orb bodies are
// axis-aligned rounded boxes, so the cube's CENTRE follows the full rotY but its faces / props snap to the nearest quarter turn (keep sector rotY at 90 deg steps).
// SANDBOX ?sb=w1cube: a stand-in slab (480 m sector frame, only the part under the cube) + a stand-in 60 m tower with a stand-in pad (pieces 1 / 4 own the real
// ones) that flies her to the near face. Perf panel MISC: the W1 CUBE rows. Budget (spec): <= 15 draws, <= 30k tris.
const W1C = { sb: /[?&]sb=w1cube\b/.test(location.search), built: false, err: 0, insts: [], rot: 0, origin: [0, 520, -300], night: false, dress: true, rings: true,
  stand: [], fl: null, log: [], fallT: null };
// THE PLACEMENT TABLE (the sector's frame: origin = slab top centre, +Y up, +X east, +Z north). Faces: '+x' faces the tower (near), '-x' is hidden from it.
// bld rows: [face, u, v, w, d, tiers: [[h, inset], ...]] -- u / v on the face's tangent axes (FACEB), w / d its footprint, each tier h tall, inset from the last.
const W1CUBE = { id: 'cube', c: [-80, 119, 40], h: 24, r: 2.5,
  R: 16, B: 6,   /* its own reach (00b orbW: Bd.R / Bd.B): full pull within 10 m of the skin, none past 16 -- a double jump off its tallest block (5.4 + 5.1 m) stays on it */
  node: { face: '-x' }, socket: { face: '+y' },
  // each face: its centre device + its quadrant variants (A-D, one per quadrant, turned so no two faces read the same)
  faces: { '+x': { dev: 'panel', quads: 'ABCD' }, '-x': { dev: 'node', quads: 'CDAB' }, '+y': { dev: 'socket', quads: 'BCDA' }, '-y': { dev: 'panel', quads: 'DABC' }, '+z': { dev: 'panel', quads: 'ACBD' }, '-z': { dev: 'panel', quads: 'BDAC' } },
  // the HALO SETS: per axis [ring r, ring r, height off the centre] -- two halos per axis (both faces), one mesh per axis turning about it
  halos: { y: [6.5, 8.6, 36], x: [6, 7.8, 35], z: [6, 7.8, 35] },
  lod: 170 };   /* past this (m, from the camera) the far LOD draws instead */
// face bases: n (out), t1 (u), t2 (v), in the cube's own (quarter-snapped) frame
const W1CFACE = { '+x': [[1, 0, 0], [0, 0, 1], [0, 1, 0]], '-x': [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], '+y': [[0, 1, 0], [1, 0, 0], [0, 0, 1]], '-y': [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  '+z': [[0, 0, 1], [1, 0, 0], [0, 1, 0]], '-z': [[0, 0, -1], [1, 0, 0], [0, 1, 0]] };
const W1CV = (a) => new THREE.Vector3(a[0], a[1], a[2]);
// ---- THE SHARED GRAVITY: one GF.orb for every World 1 body (the cube here, the sphere piece too). The spec's numbers (O.R 10, O.B 5, hyst 1.25, turn 5);
// the WORLD pulls in full everywhere (ceil far above), so a body captures her only near its skin (~7 m) and lets go ~8.6 m out.
function w1OrbAdd(B, slabY, home) { if (!GF.orb) { GF.orb = { bodies: [], ws: [], own: 'world', y0: slabY, ceil: 4000, band: 12, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: home.clone() };
    GF.g = 1; GF.rc.lift = 0; GF.cube.c.copy(B.c); GF.cube.h = B.h; GF.cube.r = B.r; GF.hs = B.h; }
  GF.orb.bodies.push(B); return GF.orb.bodies.length - 1; }
function w1OrbDrop(B) { const O = GF.orb; if (!O) return; const i = O.bodies.indexOf(B); if (i < 0) return; if (O.own === i) orbFlat(true); else if (typeof O.own === 'number' && O.own > i) O.own--; O.bodies.splice(i, 1); }

// ---- THE BUILDER
function w1CubeBuild(T, opt) { const O = opt.origin.clone(), rotY = opt.rotY || 0, q = ((Math.round(rotY / (Math.PI / 2)) % 4) + 4) % 4, sec = opt.sec || 's01', id = sec + ':' + T.id;
  const c = W1CV(T.c).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(O), h = T.h, r = T.r;
  const I = { id, sec, T, c, h, r, q, statics: [], meshes: [], lit: false, litT: 0, open: 0, g: new THREE.Group(), draws: 0, tris: 0 };
  I.g.position.copy(c); I.g.rotation.y = q * Math.PI / 2; I.g.updateMatrixWorld(true); scene.add(I.g);
  const toW = v => v.clone().applyQuaternion(I.g.quaternion).add(c), toWDir = v => { const w = v.clone().applyQuaternion(I.g.quaternion); w.x = Math.round(w.x); w.y = Math.round(w.y); w.z = Math.round(w.z); return w; };
  const stat = (lo, hi, extra) => { const a = toW(lo), b = toW(hi), B = Object.assign({ min: a.clone().min(b), max: a.clone().max(b), m: null }, extra || {}); STATIC.push(B); I.statics.push(B); return B; };
  // THE STRUCTURE (05zp w1ckCube): 6 kit faces + the skin + the halo sets, merged
  const A = I.asm = w1ckCube(T, W1CFACE); I.g.add(A.g); I.meshes.push(...A.meshes); I.detail = A.meshes.slice();
  I.node = A.groups.find(B => B.kind === 'node'); I.halos = A.movers.filter(m => /^halo/.test(m.userData.key)); I.insets = A.movers.filter(m => /^inset/.test(m.userData.key));
  // the far LOD (skin + blocks + the neon cross), swapped by distance
  const M = w1ckMats(); I.lodG = new THREE.Group(); I.lodG.visible = false; I.g.add(I.lodG); for (const [geo, mat] of [[A.lod.master, M.master], [A.lod.pink, M.pink]]) { const m = new THREE.Mesh(geo, mat); I.lodG.add(m); I.meshes.push(m); }
  /* the distance to the camera that DRAWS it (a perspective camera: not the shadow pass's), read as it renders -- a sandbox's fixed camera counts too */
  const camD = (r, s, cam) => { if (cam && cam.isPerspectiveCamera) I.camD = cam.position.distanceTo(I.c); }; A.S.master.onBeforeRender = camD; I.lodG.children[0].onBeforeRender = camD;
  // her colliders: every part's real shape + the body's box (bullets / rockets / enemies stop on it; she skips it while it owns her: cz)
  I.colStat = A.cols.map(cl => stat(cl.lo, cl.hi, { surf: cl.kind === 'node' || cl.kind === 'socket' ? 'metal' : 'concrete' }));
  // THE BREAKABLES (his rule: the OUTER blocks break): every carved MASS (its tiers too) and every KERB is a unit; whatever sits on it (trim, rubble, an inset) goes with it
  I.units = []; for (const RI of A.info) if ((RI.kind === 'mass' || RI.kind === 'kerb') && RI.cols.length) { const U = { RI, cols: RI.cols.slice(), att: [], broken: false, box: new THREE.Box3() };
      for (const ci of U.cols) { const c = A.cols[ci]; U.box.expandByPoint(toW(c.lo)).expandByPoint(toW(c.hi)); } I.units.push(U); }
  for (const RI of A.info) if (RI.kind === 'trim' || RI.kind === 'rubble' || RI.kind === 'inset') { const w = toW(RI.at); for (const U of I.units) if (U.RI.kind === 'mass' && U.box.clone().expandByScalar(.7).containsPoint(w)) { U.att.push(RI); break; } }
  stat(new THREE.Vector3(-h, -h, -h), new THREE.Vector3(h, h, h), { cz: 1, w1: id });
  I.body = { c: c.clone(), h, r, R: T.R, B: T.B, mesh: I.g, w1: id };
  // the node + the socket in the world (the beam's end, the HUD's spot, the launcher's stand)
  { const F = A.frames[T.node.face]; I.nodeUp = toWDir(W1CV(W1CFACE[T.node.face][0])); I.nodePos = toW(new THREE.Vector3(0, 1.4, 0).applyMatrix4(F)); }
  { const F = A.frames[T.socket.face]; I.socket = { pos: toW(new THREE.Vector3(0, 1.02, 0).applyMatrix4(F)), up: toWDir(W1CV(W1CFACE[T.socket.face][0])), face: T.socket.face }; }
  I.bi = w1OrbAdd(I.body, O.y, opt.home || O);
  I.draws = A.draws; I.tris = A.tris; I.lodDraws = I.lodG.children.length; I.lodTris = I.lodG.children.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0) | 0; I.cols = A.cols.length;
  I.goal = () => I.lit ? null : I.nodePos.toArray();
  if (typeof secSpotSet === 'function') secSpotSet(sec, T.id, () => I.nodePos.toArray());   /* the node's spot: the pad's cable + the HUD's go-here */
  for (const f of opt.facesDark || []) w1CubeFace(I, f, false);
  W1C.insts.push(I); return I; }
function w1CubeDispose(I) { for (const U of I.units || []) if (U.broken) W1C.cellsN -= U.n0 || 0; W1C.cellsN = Math.max(0, W1C.cellsN); for (const U of I.units || []) if (U.sid) { for (const K of [...(structs.get(U.sid) || [])]) { const c = cells.get(K); if (c) removeCell(c); } ANCHSID.delete(U.sid); } try { cellsDirty(); } catch (e) {} scene.remove(I.g); for (const m of I.meshes) m.geometry.dispose(); for (const B of I.statics) { const k = STATIC.indexOf(B); if (k >= 0) STATIC.splice(k, 1); }
  w1OrbDrop(I.body); const k = W1C.insts.indexOf(I); if (k >= 0) W1C.insts.splice(k, 1); }
// THE EVENT: the one call (secBeat) if the layout's power loop is loaded, else the plain window event the spec names
function w1CubeLight(I, how) { if (I.lit) return; I.lit = true; I.litT = 0; I.litHow = how;   /* the node OPENS (w1CubeTick): shutters slide, the crystal rises + lights */
  try { sfxSet('powerup', .8, .85, .95); sfxSet('powerup', .5, .55, .6); } catch (e) {}
  try { for (let k = 0; k < 26; k++) puff(I.nodePos.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 7)), rand(.25, .5), .06, .02, 0xffffff, 0xff4fc0, true, 1, 1.5); } catch (e) {}
  try { shk('big', .25); } catch (e) {}
  /* the layout's API (12s): BOTH, once each -- sec:nodeLit for the core's beam, secBeat for the exit pad's segment; without the layout part loaded, the same event by hand */
  if (typeof secEmit === 'function') secEmit(I.sec, 'nodeLit', { id: I.T.id }); else window.dispatchEvent(new CustomEvent('sec:nodeLit', { detail: { sec: I.sec, id: I.T.id } }));
  if (typeof secBeat === 'function') secBeat(I.sec, I.T.id);
  W1C.log.push('nodeLit ' + I.T.id + ' (' + how + ') sec ' + I.sec); }
// A FACE'S NEON, on / off (the layout's PROPELLER hub: a face lights as its generator's beam arrives). Its kerbs' + frame's + node / socket's pink and cyan go
// dark or come back (kit geometry only; a broken kerb's cells are untouched). opt.facesDark: [faces] start dark. The rounded edges' neon stays lit.
function w1CubeFace(I, face, on) { const A = I.asm; for (const RI of A.info) if (RI.face === face && !RI.hidden) (on ? w1ckAsmShow : w1ckAsmHide)(A, RI, ['pink', 'cyan']); (I.faceOn || (I.faceOn = {}))[face] = !!on;
  if (on) { try { const n = W1CV(W1CFACE[face][0]).applyQuaternion(I.g.quaternion), p = I.c.clone().addScaledVector(n, I.h + 1); for (let k = 0; k < 18; k++) puff(p.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(3, 8)), rand(.25, .5), .06, .02, 0xffffff, 0xff4fc0, true, 1, 1.5); sfxSet('powerup', .5, 1.1, 1.2); } catch (e) {} } }
function w1CubeUnlight(I) { I.lit = false; I.litT = 0; }   /* (sandbox) the node closes again */
function w1CubeShot(p) { for (const I of W1C.insts) if (!I.lit && p.distanceTo(I.nodePos) < 2.6) { w1CubeLight(I, 'shot'); return true; } return false; }
// HIT REACTIONS (the kit's bar: hits / blasts reach it): a shot or a blast on the cube's parts throws pink-white sparks + stone chips and flicks its neon brighter;
// a blast near the node lights it too. Nothing on the cube breaks (it shouldn't). The game's own impact (decal, sound) still runs after this.
function w1CubeHit(p, kind) { for (const I of W1C.insts) { if (I.isFar || orbDist(I.body, p) > (kind === 'blast' ? 9 : 6.5)) continue;
    if (kind === 'blast' && !I.lit && p.distanceTo(I.nodePos) < 5) w1CubeLight(I, 'blast');
    const n = kind === 'blast' ? 14 : 5; try { for (let k = 0; k < n; k++) puff(p.clone(), new THREE.Vector3().randomDirection().multiplyScalar(rand(2, kind === 'blast' ? 9 : 5)), rand(.12, .3), .05, .015, 0xffffff, k % 2 ? 0xff4fc0 : 0xb79cff, true, 1, 2.5); } catch (e) {}
    I.flash = Math.min(1, (I.flash || 0) + (kind === 'blast' ? .9 : .35)); return true; } return false; }
function w1CubeTick(I, dt) { const P = player, t = clock, nf = typeof TIME !== 'undefined' ? TIME.f || 0 : 0;
  const KM = w1ckMats(); KM.master.emissiveIntensity = .85 + 1.1 * nf;
  if (I.flash > 0) { I.flash = Math.max(0, I.flash - dt * 3); } const fk = 1 + .8 * (I.flash || 0); KM.pink.color.setRGB(2.7 * fk, .5 * fk, 1.85 * fk);   /* a hit flicks the neon */   /* the self-lit atlas (screens, vents, lamps, the stone's faint violet) brighter at night */
  // the far LOD: past T.lod m from the camera the detail sleeps and the LOD draws (camera.position is world here)
  const far = (I.camD !== undefined ? I.camD : camera.position.distanceTo(I.c)) > I.T.lod && !W1C.noLod; if (far !== I.isFar) { I.isFar = far; for (const m of I.detail) m.visible = !far && W1C.dress !== false; I.lodG.visible = far; if (I.node) I.node.g.visible = !far; }
  if (far) return;
  if (I.units && !W1C.noPrep) w1cPrep(I, dt);
  // the motions: halo sets turn about their axes; the inset sets breathe out (scaled about the centre: every face at once, A and B out of step); the node opens when lit
  for (const m of I.halos) { const k = m.userData.key, w = dt * .22 * (W1C.rings ? 1 : 0); if (k === 'haloY') m.rotation.y += w; else if (k === 'haloX') m.rotation.x += w * 1.15; else m.rotation.z -= w * .9; }
  for (const m of I.insets) { const u = Math.max(0, Math.sin(t * .7 + (m.userData.key === 'insetB' ? 2.4 : 0))); m.scale.setScalar(1 + .32 / I.h * u); }
  I.open += ((I.lit ? 1 : 0) - I.open) * Math.min(1, dt * 1.6); if (I.node) { I.node.open = I.open; w1ckAnim(I.node, dt, t); if (I.node.core) I.node.core.emissiveIntensity = .12 + I.open * (1.6 + .3 * Math.sin(t * 5)); }
  if (I.lit) I.litT += dt; else if (P.pos.distanceTo(I.nodePos) < 3.4) w1CubeLight(I, 'touch'); }   /* TOUCH: she walks up to it */
// ---- BREAKING (the game's OWN block system: 01 addCell / removeCell, the carve of 03 explode / 09 bulletHit / melSweep, its debris). A unit is drawn by the merged
// kit meshes (cheap: 0 cells) until something reaches it; then it is CELLIFIED: its kit geometry (+ what sits on it) is blanked, its colliders go, and the same
// volume is laid as .5 m cells of its own 'w1cube' family (w1cFam: the kit's purple paint, no new program), held where they are (ANCHSID: a blown-out block never drags the
// rest down) -- then the game's own carve takes the hit. Not recorded: nothing rebuilds itself (the sandbox's RESTORE rebuilds the whole cube).
// THE CUBE'S OWN CELL FAMILY 'w1cube': the kit's carved purple stone on a .5 m block (one bevelled slab a face, painted), built on the SAME material chain as the
// kit's orange cells and the breakables' bricks (MeshStandard map + glowPatch cells + cellRot: one program, warmed at load) -- broken blocks match the intact kit.
function w1cFam() { if (FAM.w1cube) return FAM.w1cube; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), R = (() => { let s = 77; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
  const gr = g.createLinearGradient(0, 0, N, N); gr.addColorStop(0, 'hsl(268,30%,52%)'); gr.addColorStop(1, 'hsl(262,32%,36%)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
  for (let k = 0; k < 500; k++) { g.fillStyle = R() < .5 ? `rgba(255,230,255,${R() * .08})` : `rgba(0,0,0,${R() * .14})`; g.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 2); }
  /* (his note: the per-cell bevel read busy up close) a SOFT bevel: a wide low-contrast fall-off to the edges, no hard lines, no crack -- the blocks read as one carved mass */
  for (const [x0, y0, x1, y1, c] of [[0, 0, 0, 1, 'rgba(255,235,255,.10)'], [0, 0, 1, 0, 'rgba(255,235,255,.10)'], [N, 0, N - 1, 0, 'rgba(10,4,20,.16)'], [0, N, 0, N - 1, 'rgba(10,4,20,.16)']]) {
    const gg = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 22, y0 + (y1 - y0) * 22); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(0, 0, N, N); }
  g.fillStyle = 'rgba(14,6,24,.35)'; g.beginPath(); g.moveTo(N, 0); g.lineTo(N - 12, 0); g.lineTo(N, 9); g.fill();   // a small worn corner
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(1, 1, 1), roughness: .82, metalness: .04 }); mat.name = 'w1cube cell'; glowPatch(mat, { cells: 1 }); cellRot(mat);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, CELL, CELL), mat, 1);   /* NO bevTag: the look shader's per-cell round-over read busy (his note); flat faces + the soft painted edge read as one carved mass (same program: an untagged box reads zeros) */ m.count = 0; m.userData.by = []; FAM.w1cube = m; try { FAMCOL.w1cube = 0x8a72b8; } catch (e) {} return m; }
/* WARM AT LOAD (piece 4 found it: 'w1cube cell' compiled 3-4 programs IN PLAY -- its shard + its debris were first drawn after the fade). In World 1 and its
   sandboxes the family is made now, at load: the loader's debris warm (10 warmDebris) covers every FAM key, and one warm SHARD (the block-faces variant, casting
   + receiving) hangs far below until play has started, so the loader compiles what a break draws. The city never loads it. ?w1cwarm=0: skip (A/B). */
W1C.warmOn = /[?&]sb=(w1\w*|world1)\b/.test(location.search) && !/[?&]w1cwarm=0\b/.test(location.search);
let w1cShadowWarm = () => false;
function w1cWarm() { if (W1C.warmG) return; w1cFam(); const g = new THREE.Group(); g.name = 'w1cube warm'; const S = shardMake(FAM.w1cube, 4); S.count = 1; S.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -4000, 0)); S.setColorAt(0, new THREE.Color(1, 1, 1));
  S.visible = true; S.frustumCulled = false; g.add(S); scene.add(g); W1C.warmG = g;
  /* ITS SHADOW-DEPTH VARIANT, compiled now: the loader's shadow warm (10 shWarm) takes one caster per kind, and its kind key has no per-instance COLOUR --
     so an uncoloured instanced caster stood in for the block shards and their coloured depth variant (key field 49: 3 -> 7) linked in play (2348's report).
     The shard alone into the sun's shadow map once, here, at load (the real shadow map redraws next frame). */
  w1cShadowWarm = () => { try { if (!sun.castShadow) return false; const tmp = new THREE.Scene(); g.remove(S); tmp.add(S); S.position.copy(sun.target.position); S.updateMatrixWorld(true); sun.updateMatrixWorld(true); sun.target.updateMatrixWorld(true);
      renderer.shadowMap.render([sun], tmp, camera); tmp.remove(S); S.position.set(0, 0, 0); g.add(S); renderer.shadowMap.needsUpdate = true; W1C.shWarmed = (W1C.shWarmed || 0) + 1; return true; } catch (e) { W1C.shWarmErr = String(e && e.message || e); try { if (!S.parent) g.add(S); } catch (e2) {} return false; } };
  w1cShadowWarm();
  /* it rides 25 m under the camera while it warms (inside the sun's shadow box: parked far away it was never drawn into the shadow map on desktop defaults, so
     the shard's shadow-depth program still linked in play -- the core tower's 2348 report) */
  const ride = setInterval(() => { try { if (!S.visible) { clearInterval(ride); return; } g.position.set(camera.position.x, camera.position.y - 25, camera.position.z); S.setMatrixAt(0, new THREE.Matrix4()); S.instanceMatrix.needsUpdate = true; } catch (e) {} }, 100); try { accentPatch(FAM.w1cube.material, 'block'); } catch (e) {} try { giSweep(g); kSweep(g); } catch (e) {}
  setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } w1cShadowWarm(); w1cPin(); setTimeout(() => { S.visible = false; w1cPin(); }, 4000); }, 6000); }
/* PIN (the in-play re-link: the shadow-depth program the block shards share is dropped by three whenever its last user goes -- the city's chunks unloading
   release dozens of programs -- and the next shard to cast a shadow links it again, in play; measured 0 / 1 across identical runs). Once warmed, the depth
   programs + the w1cube cell programs are held (one extra use each), so three never releases them: no re-link. A few programs' memory, nothing drawn. */
function w1cPin() { try { for (const q of renderer.info.programs || []) if (!q.__w1pin && (String(q.cacheKey || '').startsWith('depth') || q.name === 'w1cube cell')) { q.__w1pin = 1; q.usedTimes++; W1C.pinned = (W1C.pinned || 0) + 1; } } catch (e) {} }   /* (kept, hidden: removing + disposing it let three drop the shadow-depth program, and the first grown shard re-linked it in play -- the core tower's 2348 report) */
try { if (W1C.warmOn) w1cWarm(); } catch (e) { W1C.warmErr = String(e && e.message || e); }
W1C.cellsN = 0; W1C.cellMs = 0; W1C.sliceMs = 3; W1C.prepR = 6; W1C.prepMax = 4;
// A BLOCK -> CELLS as a JOB (a generator: it lays its cells bottom layer first, so a few frames' slices never show a gap; the kit block stays drawn + solid until
// the last cell is down, then it swaps in one step). w1cBreak runs a job to the end now (a hit needs the cells this frame); the PREP (w1cPrep) runs jobs in
// W1C.sliceMs slices across frames for the blocks near her, so a shot at a block she is next to costs only the game's own carve.
function* w1cJob(I, U) { w1cFam(); const A = I.asm, sid = U.sid = nextSid++; ANCHSID.add(sid); let n = 0; const box = [];
  for (const ci of U.cols) { const c = A.cols[ci], a = I.g.localToWorld(c.lo.clone()), b = I.g.localToWorld(c.hi.clone()), lo = a.clone().min(b), hi = a.max(b);
    box.push([Math.round(lo.x / CELL), Math.round(hi.x / CELL), Math.round(lo.y / CELL), Math.round(hi.y / CELL), Math.round(lo.z / CELL), Math.round(hi.z / CELL)]); }
  // bottom-up = along the face's normal, out from the skin
  const nrm = U.box.getCenter(new THREE.Vector3()).sub(I.c); const ax = ['x', 'y', 'z'].reduce((m, k) => Math.abs(nrm[k]) > Math.abs(nrm[m]) ? k : m, 'x'), sg = Math.sign(nrm[ax]);
  const layers = new Map(); for (const [i0, i1, j0, j1, k0, k1] of box) for (let i = i0; i < Math.max(i1, i0 + 1); i++) for (let j = j0; j < Math.max(j1, j0 + 1); j++) for (let k = k0; k < Math.max(k1, k0 + 1); k++) { const L = sg * (ax === 'x' ? i : ax === 'y' ? j : k); (layers.get(L) || layers.set(L, []).get(L)).push(i, j, k); }
  for (const L of [...layers.keys()].sort((a, b) => a - b)) { const q = layers.get(L); for (let t = 0; t < q.length; t += 3) { const K = key(q[t], q[t + 1], q[t + 2]); if (!cells.has(K)) { addCell(q[t], q[t + 1], q[t + 2], 0x8a72b8, sid, 'w1cube'); if (cells.has(K)) n++; } if (n % 40 === 0) yield n; } }
  U.n0 = n; return n; }
function w1cJobDone(I, U) { const A = I.asm; U.job = null; U.broken = true; w1ckAsmHide(A, U.RI); for (const RI of U.att) w1ckAsmHide(A, RI);
  for (const ci of U.cols) { const B = I.colStat[ci], k = STATIC.indexOf(B); if (k >= 0) STATIC.splice(k, 1); const lb = A.lodBox.get(ci); if (lb !== undefined) { const P = I.lodG.children[0].geometry.attributes.position; P.array.fill(0, lb * 3, (lb + 36) * 3); P.needsUpdate = true; } }
  try { cellsDirty(); } catch (e) {} W1C.cellsN += U.n0 || 0; I.brokenN = (I.brokenN || 0) + 1; }
function w1cBreak(I, U, why = 'hit') { if (U.broken) { if (why === 'hit') U.prep = false; return 0; } const t0 = performance.now(); if (!U.job) U.job = w1cJob(I, U); let r; do r = U.job.next(); while (!r.done);
  w1cJobDone(I, U); U.prep = why === 'prep'; const ms = performance.now() - t0; W1C.cellMs = Math.max(W1C.cellMs, ms); W1C.lastBreak = { cells: U.n0, ms: +ms.toFixed(1), why }; return U.n0; }
// back to the kit: an UNDAMAGED prepped block she walked away from (its cells counted = laid) -- the kit block + its colliders return at once, the cells go in slices
function w1cRevertStart(I, U) { const A = I.asm; w1ckAsmShow(A, U.RI); for (const RI of U.att) w1ckAsmShow(A, RI); if (I.faceOn && I.faceOn[U.RI.face] === false) w1ckAsmHide(A, U.RI, ['pink', 'cyan']);   /* a dark face stays dark */
  for (const ci of U.cols) { const B = I.colStat[ci]; if (!STATIC.includes(B)) STATIC.push(B); const lb = A.lodBox.get(ci); if (lb !== undefined) { const c = A.cols[ci], G = w1ckG(); w1ckBox(G, c.lo, c.hi, W1CK.reg.top); const P = I.lodG.children[0].geometry.attributes.position; P.array.set(G.p, lb * 3); P.needsUpdate = true; } }
  U.broken = false; U.prep = false; W1C.cellsN -= U.n0 || 0; I.brokenN--; const sid = U.sid; U.sid = null; ANCHSID.delete(sid); const keys = [...(structs.get(sid) || [])];
  U.rev = (function* () { let n = 0; for (const K of keys) { const c = cells.get(K); if (c) removeCell(c); if (++n % 60 === 0) yield n; } try { cellsDirty(); } catch (e) {} })(); }
const w1cUndamaged = U => U.broken && U.prep && U.sid && (structs.get(U.sid) || { size: -1 }).size === U.n0;
function w1cPrep(I, dt) { const t0 = performance.now(); try { w1cPrep0(I, dt, t0); } finally { const ms = performance.now() - t0; W1C.prepMsMax = Math.max(W1C.prepMsMax || 0, ms); } }
function w1cPrep0(I, dt, t0) { const P = player, budget = W1C.sliceMs; I.prepT = (I.prepT || 0) - dt;
  // run the running jobs (prep + revert) inside the slice budget
  for (const U of I.units) { if (U.rev) { while (performance.now() - t0 < budget) { if (U.rev.next().done) { U.rev = null; break; } } }
    if (U.job && U.prepping) { while (performance.now() - t0 < budget) { const r = U.job.next(); if (r.done) { w1cJobDone(I, U); U.prep = true; U.prepping = false; break; } } } if (performance.now() - t0 >= budget) return; }
  if (!GF.orb || GF.orb.bodies[GF.orb.own] !== I.body) return;   /* only while THIS cube holds her */
  if (I.prepT > 0) return; I.prepT = .25;
  if (I.units.some(U => U.prepping)) return;
  let best = null, bd = W1C.prepR; for (const U of I.units) { if (U.broken || U.job || U.rev) continue; const d = U.box.distanceToPoint(P.pos); if (d < bd) { bd = d; best = U; } }
  if (best) { best.job = w1cJob(I, best); best.prepping = true; return; }
  // too many undamaged prepped blocks: the farthest one (well out of reach) goes back to the kit
  const prepped = I.units.filter(w1cUndamaged); if (prepped.length > W1C.prepMax) { let far = null, fd = W1C.prepR + 5; for (const U of prepped) { const d = U.box.distanceToPoint(P.pos); if (d > fd) { fd = d; far = U; } } if (far) w1cRevertStart(I, far); } }
function w1cBreakAt(p, R) { let n = 0; for (const I of W1C.insts) { if (!I.units || orbDist(I.body, p) > R + 8) continue; for (const U of I.units) if (U.box.distanceToPoint(p) <= R) { if (!U.broken) { U.prepping = false; n += w1cBreak(I, U, 'hit'); } else U.prep = false; } } return n; }
melSweep = (f => function (m) { try { if (W1C.insts.length) { const P = player, w = GF.local ? gfW(P.pos, new THREE.Vector3()) : P.pos; w1cBreakAt(w, 2.6); } } catch (e) {} return f.apply(this, arguments); })(melSweep);   /* (inside her update on the cube P.pos is in her LOCAL frame: gfW puts it back in the world) */
bulletHit = (f => function (p, dir) { if (W1C.insts.length) { if (w1CubeShot(p)) return 'block_metal'; w1CubeHit(p, 'shot');
    if (w1cBreakAt(p, .2) && dir) { const q = p.clone().addScaledVector(dir, .06); arguments[0] = q; } } return f.apply(this, arguments); })(bulletHit);   /* a shot into a whole block: it turns to cells, then the shot carves one */
explode = (f => function (p, R = 2.3) { try { if (W1C.insts.length && p) { w1CubeHit(p, 'blast'); const t0 = performance.now(), n = w1cBreakAt(p, R + .5); if (n) W1C.lastBlast = { cells: n, cellifyMs: +(performance.now() - t0).toFixed(1) }; } } catch (e) {}
  const t1 = performance.now(), r = f.apply(this, arguments); if (W1C.lastBlast && !W1C.lastBlast.carveMs) W1C.lastBlast.carveMs = +(performance.now() - t1).toFixed(1); return r; })(explode);
setTimeout(() => aimRegister(2, 'w1cubenode', add => { for (const I of W1C.insts) if (!I.lit) add(() => I.nodePos.clone(), 1, null); }), 0);

// ---------------------------------------------------------------- THE SANDBOX ?sb=w1cube
function w1cSbStand() { const O = W1CV(W1C.origin), rotY = W1C.rot, R = v => v.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(O);
  for (const o of W1C.stand) { scene.remove(o.m); const k = STATIC.indexOf(o.b); if (k >= 0) STATIC.splice(k, 1); } W1C.stand = [];
  const mat = W1C.standM || (W1C.standM = new THREE.MeshStandardMaterial({ color: 0x3a3446, roughness: .9 })), padM = W1C.padM || (W1C.padM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, 2.2, 2.6), toneMapped: false }));
  const box = (lo, hi, m = mat) => { const a = R(W1CV(lo)), b = R(W1CV(hi)), mn = a.clone().min(b), mx = a.clone().max(b), s = mx.clone().sub(mn), g = new THREE.Mesh(new THREE.BoxGeometry(s.x, s.y, s.z), m); g.position.copy(mn).add(mx).multiplyScalar(.5); g.receiveShadow = true; scene.add(g);
    const B = { min: mn, max: mx, m: null }; STATIC.push(B); W1C.stand.push({ m: g, b: B }); return g; };
  box([-170, -12, -60], [40, 0, 140]);   // STAND-IN slab (only the part of the 480 m slab under the cube + the tower)
  box([-7, 0, -7], [7, 60, 7]);          // STAND-IN core tower top (piece 1): 14 x 14, 60 m
  const pad = new THREE.Mesh(new THREE.TorusGeometry(1.3, .1, 6, 6), padM); pad.rotation.x = Math.PI / 2; pad.position.copy(R(new THREE.Vector3(-4, 60.08, 0))); scene.add(pad); W1C.stand.push({ m: pad, b: null }); W1C.padP = R(new THREE.Vector3(-4, 60, 0)); }
function w1cSbBuild() { W1C.built = true; ENEMY.on = false; try { enemyHide(); } catch (e) {} TIME.mode = W1C.night ? 'NIGHT' : 'DAY';
  const O = W1CV(W1C.origin); w1cSbStand(); W1C.home = W1CV([4, 60.05, 0]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(O);
  W1C.inst = w1CubeBuild(W1CUBE, { origin: O, rotY: W1C.rot, sec: 'sb', home: W1C.home }); w1cSbHome();
  if (/[?&]w1c=parts\b/.test(location.search)) w1cSbParts(true); if (/[?&]w1c=sub\b/.test(location.search)) w1cSbSub(true); }
// the SUB-ASSEMBLY SHEET (05zp): a whole face laid flat on the stand-in slab (walkable), its halo set, the 4 quadrant variants; sector frame (-130, 0, 100)
function w1cSbSub(on) { if (!on) { w1ckSubDrop(); return; } const at = W1CV([-130, 0, 100]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(W1CV(W1C.origin)); w1ckSubSheet(at, W1C.rot); }
// the PARTS SHEET (05zp): the cube kit's parts on a shelf on the stand-in slab, sector frame (-165, 0, 115)
function w1cSbParts(on) { if (!on) { w1ckSheetDrop(); return; } const O = W1CV(W1C.origin), at = W1CV([-165, 0, 115]).applyAxisAngle(new THREE.Vector3(0, 1, 0), W1C.rot).add(O); w1ckSheet(at, W1C.rot); }
function w1cSbHome() { const P = player, H = W1C.home; if (GF.kind !== 'flat') orbFlat(true); P.pos.copy(H); P.vel.set(0, 0, 0); P.safe = H.clone(); P.grounded = true; W1C.fl = null;
  const c = W1C.inst.c; camYaw = P.yaw = Math.atan2(c.x - H.x, c.z - H.z); camLook.copy(P.pos); camPos.copy(P.pos).add(new THREE.Vector3(-Math.sin(P.yaw) * 6, 3, -Math.cos(P.yaw) * 6)); }
function w1cSbRebuild() { if (W1C.inst) w1CubeDispose(W1C.inst); W1C.inst = null; GF.orb = null; GF.kind = 'flat'; w1cSbBuild(); }
// the STAND-IN launcher (piece 4 owns the real one): a scripted arc from the pad to 5 m off the cube's NEAR face; it lets go the moment the cube takes her
function w1cSbFly(dt) { const P = player, I = W1C.inst; if (!I) return;
  if (!W1C.fl && GF.kind === 'flat' && P.grounded && W1C.padP && P.pos.distanceTo(W1C.padP) < 1.6) { const n = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), I.q * Math.PI / 2).round();
    const E = I.c.clone().addScaledVector(n, I.h + 5).add(new THREE.Vector3(0, 3, 0)), S = P.pos.clone().add(new THREE.Vector3(0, 1, 0)), K = S.clone().lerp(E, .5).add(new THREE.Vector3(0, 30, 0));
    W1C.fl = { S, K, E, t: 0, T: 3.4 }; P.grounded = false; P.jumps = 1; P.air = .1; try { sfxLaunch(); } catch (e) {} W1C.log.push('launch'); }
  const F = W1C.fl; if (!F) return; if (GF.orb.own !== 'world') { W1C.log.push('captured at t ' + F.t.toFixed(2) + ' skin ' + orbDist(I.body, P.pos).toFixed(1) + ' m'); W1C.fl = null; return; }
  F.t += dt; const u = Math.min(1, F.t / F.T), B = s => { const a = 1 - s; return F.S.clone().multiplyScalar(a * a).addScaledVector(F.K, 2 * a * s).addScaledVector(F.E, s * s); };
  if (u < 1) { const nx = B(Math.min(1, (F.t + dt) / F.T)); P.vel.copy(nx.sub(P.pos)).divideScalar(Math.max(dt, 1e-3)); }
  else { const tg = F.E.clone().sub(F.K).multiplyScalar(2 / F.T); P.vel.copy(tg); W1C.fl = null; } }
function w1cSbTick(dt) { const P = player, I = W1C.inst; if (!I) return;
  scene.fog.near = Math.max(scene.fog.near, 260); scene.fog.far = Math.max(scene.fog.far, 640);   /* the cube reads from the slab (World 1's own fog is the layout's) */
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5);
  w1cSbFly(dt);
  // the fall test: once the world owns her again, record the fall from the cube to the slab (vy at touchdown, hp before / after)
  if (GF.orb.own !== 'world') W1C.owned = true; else if (W1C.owned && !P.grounded && !W1C.fallT) { W1C.owned = false; W1C.fallT = { y0: P.pos.y, hp: P.hp, vmin: 0 }; }   /* an ESCAPE: the world took her back mid-air */
  else if (P.grounded) W1C.owned = false;
  if (W1C.fallT) { W1C.fallT.vmin = Math.min(W1C.fallT.vmin, P.vel.y); if (P.grounded) { const f = W1C.fallT; W1C.lastFall = { drop: +(f.y0 - P.pos.y).toFixed(1), vLand: +f.vmin.toFixed(1), hp0: f.hp, hp1: P.hp }; W1C.log.push('fall ' + JSON.stringify(W1C.lastFall)); W1C.fallT = null; } }
  if (P.pos.y < W1C.origin[1] - 40) w1cSbHome(); }
function w1cTick(dt) { for (const I of W1C.insts) w1CubeTick(I, dt); if (W1C.sb) w1cSbTick(dt); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1C.sb && !W1C.built && model && !selecting) w1cSbBuild(); if (!selecting && W1C.insts.length) w1cTick(dt); } catch (e) { if (!W1C.err++) console.warn('w1cube', e); } return r; })(update);
// the PERF panel rows (MISC): W1 CUBE
setTimeout(() => { if (!W1C.sb || typeof perfRow !== 'function') return; const B = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = 'W1 CUBE: ' + lbl(); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('MISC', b); return b; };
  B(() => 'TIME ' + (W1C.night ? 'NIGHT' : 'DAY'), () => { W1C.night = !W1C.night; TIME.mode = W1C.night ? 'NIGHT' : 'DAY'; });
  B(() => 'BACK TO THE PAD', () => w1cSbHome());
  B(() => 'GO TO THE NODE FACE', () => { const I = W1C.inst, P = player; if (GF.kind !== 'flat') orbFlat(true); P.pos.copy(I.nodePos).addScaledVector(I.nodeUp, 4); P.vel.set(0, 0, 0); P.grounded = false; });
  B(() => 'NODE ' + (W1C.inst && W1C.inst.lit ? 'LIT (tap: close)' : 'DARK'), () => { const I = W1C.inst; if (I) w1CubeUnlight(I); });
  B(() => 'FAR LOD ' + (W1C.noLod ? 'OFF (always detail)' : 'ON (past ' + W1CUBE.lod + ' m)'), () => { W1C.noLod = !W1C.noLod; if (W1C.inst) W1C.inst.isFar = null; });
  B(() => 'HALOS TURN ' + (W1C.rings ? 'ON' : 'OFF'), () => { W1C.rings = !W1C.rings; });
  B(() => 'PARTS SHEET ' + (W1CK.sheet ? 'ON' : 'OFF'), () => { w1cSbParts(!W1CK.sheet); });
  B(() => 'SUB-ASSEMBLIES ' + (W1CKSUB.sheet ? 'ON' : 'OFF'), () => { w1cSbSub(!W1CKSUB.sheet); });
  B(() => 'WALK THE FACE', () => { if (!W1CKSUB.sheet) w1cSbSub(true); const P = player, O = W1CKSUB.sheet.root.position; if (GF.kind !== 'flat') orbFlat(true); P.pos.set(O.x, O.y + 3, O.z - 12); P.vel.set(0, 0, 0); P.grounded = false; });
  B(() => 'RESTORE THE CUBE (rebuild its blocks)', () => w1cSbRebuild());
  B(() => 'BLOCK PREP ' + (W1C.noPrep ? 'OFF (a block turns to cells on its first hit)' : 'ON (blocks near her turn to cells in ' + W1C.sliceMs + ' ms slices)'), () => { W1C.noPrep = !W1C.noPrep; });
  B(() => 'SECTOR TURN ' + Math.round(W1C.rot * 180 / Math.PI) + ' deg', () => { W1C.rot = (W1C.rot + Math.PI / 2) % (Math.PI * 2); w1cSbRebuild(); });
  const st = document.createElement('div'); st.style.cssText = 'font:11px monospace;color:#cfe;padding:4px;white-space:pre-wrap'; perfRow('MISC', st);
  setInterval(() => { const I = W1C.inst; if (!I || !GF.orb) return; st.textContent = `W1 CUBE: owner ${GF.orb.own} | skin ${orbDist(I.body, player.pos).toFixed(1)} m | node ${I.lit ? 'LIT' : 'dark'} | piece ${I.draws} draws ${I.tris} tris | broken ${I.brokenN || 0}/${I.units.length} blocks, ${W1C.cellsN} cells\n` + W1C.log.slice(-4).join('\n'); }, 500); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.w1c = { W1C, W1CUBE, build: w1CubeBuild, dispose: w1CubeDispose, light: w1CubeLight, home: () => w1cSbHome(), rebuild: () => w1cSbRebuild() }; }, 0);
