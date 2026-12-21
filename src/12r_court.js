// ================================================================ THE STAGING COURTYARD (Colin, Dec 18: "rebuild the STARTING SPOT as an organized courtyard -- he
// lands in the CENTRE on a clear spot, everything laid round the PERIMETER, organized, in every direction"). The one exception to "don't touch the story
// city": ONLY the spawn area changes, and only through this file -- the city's own systems still build their things; this moves each one into its bay
// once it exists. The yard sits on the open ground just NORTH of the story GATE (slice_arch: the arch + its 2-high walls at z -40 local), so the GATE is
// its south side and the arch its lane out to the plaza + the streets:
//   the CENTRE   a clear landing ring 12.5 m north of where she used to land (9.5 m north of SLICE.spawn) (she is set there at the jack-in; the story drop's PLAZA pick lands there too)
//   the EDGE     a low kerb (the city's painted blocks, style 2 magenta trim, a cyan-lit top) round a 29 x 26 m yard; a 6 m LANE in the N / E / W sides,
//                the GATE's arch is the S lane
//   WEST         the VEHICLE BAY: the jet + the XO walker suit (north end), the truck at the W lane mouth, nose out (drive straight out), three motorcycles (south end), each on a lit magenta pad, facing the gate
//   EAST         the WEAPON RACKS: the six start guns on cyan pads in two racks of three, either side of the E lane
//   NORTH        POWER-UPS + CRATES: four power-ups on amber pads either side of the N lane, a stack of glow crates in each north corner
//   SOUTH-EAST   the MEGA CANNON pod on a pink pad by the gate (perf MISC: START MEGA ON / OFF), the FLAMETHROWER + the WATER JET on their pads beside it, signed
// Perf MISC: COURTYARD START: ON (default) / OFF (jax.court). Single player, the story city only (no ?sb=). Debug: JAX.court (CRT, spots).
const CRT = { on: !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('jax.court') !== '0'; } catch (e) { return true; } })(),
  mega: (() => { try { return localStorage.getItem('jax.courtMega') !== 'OFF'; } catch (e) { return true; } })(),
  back: 9.5, hx: 14, zb: 13.5, zf: 12.4, lane: 6, built: false, her: false, t: 0, moved: {}, meshes: [], statics: [], err: null, drops: [] };
const crtC = () => [SLICE.spawn[0], SLICE.spawn[2] - CRT.back];
const crtSolo = () => CRT.on && !(typeof NET !== 'undefined' && NET.on);
// the bay spots (world x, z); every vehicle faces +z (yaw 0, toward the gate). The W / E / N lanes (z -3.5..+2.5 / x -3..+3 of the centre) stay clear.
function crtSpots() { const [cx, cz] = crtC(); return {
  jet: [cx - 10.5, cz - 9.5], mech: [cx - 6.2, cz - 9.5], truck: [cx - 8.4, cz - .5], truckYaw: -Math.PI / 2, flame: [cx + 6.3, cz + 5], water: [cx + 8.4, cz + 5], bikes: [[cx - 7.6, cz + 7.5], [cx - 6, cz + 7.5], [cx - 4.4, cz + 7.5]],
  guns: [-11.5, -9, -6.5, 4.5, 7, 9.5].map(z => [cx + 10.5, cz + z]),
  pow: [[cx - 8, cz - 11], [cx - 5, cz - 11], [cx + 5, cz - 11], [cx + 8, cz - 11]], crates: [[cx - 12, cz - 12], [cx + 12, cz - 12]], mega: [cx + 6.6, cz + 8.5] }; }
// start guns onto the racks (05g places LOAD.start once she is in play; the loot-crate start is the loadTick wrap below)
if (CRT.on && typeof LOAD !== 'undefined' && LOAD.start) { const S = crtSpots(); LOAD.start = LOAD.start.map((g, i) => [g[0], S.guns[i % 6][0], S.guns[i % 6][1]]); }
// the city's parked motorcycles are hidden unless WORLD VEHICLES (05s vcbWorld); the courtyard shows its bay
if (CRT.on && typeof VCB !== 'undefined') VCB.world = true;
// the story drop's pick held to the courtyard centre in single player
if (CRT.on && typeof conDropPick === 'function') conDropPick = (orig => function () { if (crtSolo()) { const [x, z] = crtC(); CONDROP.pick = { i: 0, name: 'COURTYARD', x, z }; CONDROP.land = null; return CONDROP.pick; } return orig.apply(this, arguments); })(conDropPick);
// ---- the courtyard's own pieces
/* (2449, the city frame cut: the courtyard's pads were 19 planes + 19 outlines = 38 draws a frame) PAD BATCH: every pad's plane and outline go into ONE plane
   mesh and ONE line mesh, each pad's (HDR) colour as a vertex colour on a white material = the same colours, 2 draws. Perf PERFORMANCE: COURT PAD BATCH (jax.crtbatch). */
const CRTB = { on: (() => { try { return localStorage.getItem('jax.crtbatch') !== '0'; } catch (e) { return true; } })(), pg: [], eg: [] };
function crtPadB(x, z, w, d, col, y) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y, z); const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, .01, d)); e.translate(x, y + .01, z);
  for (const q of [g, e]) { const n = q.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  CRTB.pg.push(g); CRTB.eg.push(e); }
function crtPadFlush() { if (!CRTB.pg.length) return; try { const strip = G => G.map(q => { for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'color') q.deleteAttribute(k); q.clearGroups(); return q.index ? q.toNonIndexed() : q; });
    const pm = new THREE.Mesh(mergeGeometries(strip(CRTB.pg)), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false, transparent: true, opacity: .5, depthWrite: false })); pm.renderOrder = 2; pm.name = 'court pads'; scene.add(pm); CRT.meshes.push(pm);
    const em = new THREE.LineSegments(mergeGeometries(strip(CRTB.eg)), new THREE.LineBasicMaterial({ color: 0xffffff, vertexColors: true, toneMapped: false })); em.name = 'court pad edges'; scene.add(em); CRT.meshes.push(em); } catch (e) { CRT.err = 'pads: ' + e.message; }
  CRTB.pg.length = CRTB.eg.length = 0; }
function crtPad(x, z, w, d, col, y = .03) { if (CRTB.on) return crtPadB(x, z, w, d, col, y);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true, opacity: .5, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); CRT.meshes.push(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, .01, d)), new THREE.LineBasicMaterial({ color: col, toneMapped: false })); e.position.set(x, y + .01, z); scene.add(e); CRT.meshes.push(e); }
function crtSign(txt, x, z, col) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#120a1c'; g.fillRect(0, 0, 256, 64); g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(3, 3, 250, 58);
  g.fillStyle = col; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, .5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide })); m.position.set(x, GRID.y + 1.45, z); m.rotation.y = Math.PI; scene.add(m); CRT.meshes.push(m);
  const post = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.25, .06), new THREE.MeshBasicMaterial({ color: 0x2a2236 })); post.position.set(x, GRID.y + .62, z + .02); scene.add(post); CRT.meshes.push(post); }
function crtBuild() { CRT.built = true; const [cx, cz] = crtC(), H = CRT.hx, L = CRT.lane / 2, y0 = GRID.y, h = .7, T = .6, boxes = [], tops = [];
  const seg = (x0, z0, x1, z1) => { if (x1 - x0 < .2 || z1 - z0 < .2) return; boxes.push([x0, y0, z0, x1, y0 + h, z1]); tops.push([x0, z0, x1, z1]); const st = { min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y0 + h, z1), m: null, surf: 'concrete', crt: 1 }; STATIC.push(st); CRT.statics.push(st); };
  const zb = cz - CRT.zb, zf = cz + CRT.zf, zl = cz - .5;   /* zl: the E / W lanes' middle */
  seg(cx - H - T, zb - T, cx - L, zb); seg(cx + L, zb - T, cx + H + T, zb);   /* N, its lane in the middle */
  seg(cx - H - T, zf, cx - 8.6, zf + T); seg(cx + 8.6, zf, cx + H + T, zf + T);   /* S: either side of the GATE (its walls + pillars span x -8.3..8.3) */
  for (const [xa, xx] of [[cx - H - T, cx - H], [cx + H, cx + H + T]]) { seg(xa, zb, xx, zl - L); seg(xa, zl + L, xx, zf + T); }   /* W + E, a lane in each */
  try { const m = fmMesh(boxes, 2, [1, 1, 1]); scene.add(m); CRT.meshes.push(m); } catch (e) { CRT.err = 'wall: ' + e.message; }
  { const G = []; for (const [x0, z0, x1, z1] of tops) { const g = new THREE.BoxGeometry(x1 - x0 - .1, .05, z1 - z0 - .1); g.translate((x0 + x1) / 2, y0 + h + .03, (z0 + z1) / 2); G.push(g); }
    const m = new THREE.Mesh(mergeGeometries(G), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2, 2.6), toneMapped: false })); G.forEach(g => g.dispose()); scene.add(m); CRT.meshes.push(m); }   /* the cyan-lit kerb tops */
  { const r = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.9, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), toneMapped: false, transparent: true, opacity: .8, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.set(cx, y0 + .03, cz); r.renderOrder = 2; scene.add(r); CRT.meshes.push(r); }   /* the CENTRE: the landing ring */
  const S = crtSpots(), MG = new THREE.Color(2.2, .35, 1.6), CY = new THREE.Color(.3, 1.9, 2.4), AM = new THREE.Color(2.4, 1.3, .25), PK = new THREE.Color(2.6, .4, 1.9);
  crtPad(S.jet[0], S.jet[1], 3.8, 5.2, MG); crtPad(S.mech[0], S.mech[1], 3, 4, MG); crtPad(S.truck[0], S.truck[1], 5.4, 3.4, MG); for (const [x, z] of S.bikes) crtPad(x, z, 1.3, 2.6, MG);   /* the VEHICLE BAY */
  for (const [x, z] of S.guns) crtPad(x, z, 1.8, 1.8, CY);   /* the WEAPON pads */
  { const fr = [], x0 = cx + 12.4, x1 = x0 + .3; for (const [za, zz] of [[cz - 12.8, cz - 5.2], [cz + 3.2, cz + 10.8]]) { fr.push([x0, y0, za, x1, y0 + 2.1, za + .25], [x0, y0, zz - .25, x1, y0 + 2.1, zz], [x0, y0 + 1.9, za, x1, y0 + 2.1, zz], [x0, y0 + 1, za, x1, y0 + 1.12, zz]); }
    try { const m = fmMesh(fr, 6, [1, 1, 1]); scene.add(m); CRT.meshes.push(m); } catch (e) {} }   /* the two RACK frames behind the guns */
  for (const [x, z] of S.pow) crtPad(x, z, 1.9, 1.9, AM);
  if (CRT.mega) crtPad(S.mega[0], S.mega[1], 2.6, 2.6, PK);
  /* the FLAMETHROWER + the WATER JET (12r_flame / 12r_water), loose on their own pads beside the mega pod (a pickup fills the tank), each with a lit sign */
  const FL = new THREE.Color(2.6, .9, .2), WA = new THREE.Color(.3, 1.3, 2.8); crtPad(S.flame[0], S.flame[1], 1.7, 1.7, FL); crtPad(S.water[0], S.water[1], 1.7, 1.7, WA);
  crtPadFlush();   /* (2449) every pad above, as 2 draws */
  crtSign('FLAME', S.flame[0], S.flame[1] + 1.25, '#ff8a2a'); crtSign('WATER', S.water[0], S.water[1] + 1.25, '#4ab8ff'); if (CRT.mega) crtSign('MEGA', S.mega[0], S.mega[1] + 1.6, '#ff5fd2');
  for (const g of ['flame', 'water']) if (typeof WEAPONS !== 'undefined' && WEAPONS.indexOf(g) >= 0) try { const D = lootDrop('weapon', new THREE.Vector3(S[g][0], y0 + .3, S[g][1]), g); D.v.set(0, 1, 0); CRT.drops.push(D); } catch (e) { CRT.err = g + ': ' + e.message; }
  /* POWER-UPS (loose pickups when the loot crates are off; in the crate mode they come in crates, placed by the loadTick wrap below), GLOW CRATE stacks in the north corners (the city's breakable crate blocks) */
  if (!(typeof LCR !== 'undefined' && LCR.on)) try { const ks = Object.keys(PWD).filter(q => !PWD[q].drone); S.pow.forEach(([x, z], i) => { const D = lootDrop('power', new THREE.Vector3(x, y0 + .2, z), ks[(i * 3) % ks.length]); D.v.set(0, 1, 0); CRT.drops.push(D); }); } catch (e) { CRT.err = 'power: ' + e.message; }
  try { for (const [x, z] of S.crates) { const sid = nextSid++, i0 = Math.floor(x / CELL) - 2, k0 = Math.floor(z / CELL) - 2; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const n = (a < 2 && b < 2) ? 5 : (a < 2 || b < 2) ? 3 : 2; for (let j = 0; j < n; j++) addCell(i0 + a, j, k0 + b, FAMCOL.crate0, sid, 'crate' + ((a + b + j) % 4)); } } } catch (e) { CRT.err = 'crates: ' + e.message; }
  if (CRT.mega && typeof mcnDrop === 'function' && typeof MGC !== 'undefined' && MGC.on && !(MGC.ammo > 0)) try { mcnDrop(new THREE.Vector3(S.mega[0], y0, S.mega[1])); } catch (e) { CRT.err = 'mega: ' + e.message; } }
// ---- the city's own vehicles, moved into the bay once each exists (the jet, the walker, the truck, the motorcycles)
function crtMove(dt) { const S = crtSpots(), F = (x, z) => floorBelow(x, z, 4), M = CRT.moved, V = (p) => new THREE.Vector3(p[0], F(p[0], p[1]), p[1]);
  if (!M.jet && typeof JETV !== 'undefined' && JETV.root && !JETV.ride && JETV.state === 'park') { JETV.home = V(S.jet); JETV.homeYaw = 0; jvPark(false); M.jet = 1; }
  if (!M.truck && typeof TRK !== 'undefined' && TRK.built && TRK.root && !TRK.ride) { tkPlace(V(S.truck), S.truckYaw); M.truck = 1; }
  if (!M.mech && typeof XMECH !== 'undefined') { if (!XMECH.placed) { XMECH.placed = true; if (XMECH.city && typeof mcSpawn === 'function') mcSpawn(V(S.mech), 0); } M.mech = 1; }
  if (!M.bike && typeof BIKE !== 'undefined' && BIKE.built && BIKE.root && !BIKE.ride) { const B = BIKE, b0 = S.bikes[0]; B.pos.set(b0[0], F(b0[0], b0[1]), b0[1]); B.yaw = B.camYaw = 0; B.v.set(0, 0, 0); B.speed = 0; B.camSnap = true; B.root.visible = true;
    B.decoys.forEach((d, i) => { const s = S.bikes[1 + i]; if (!s) { d.root.visible = false; return; } d.x = s[0]; d.z = s[1]; d.y = F(s[0], s[1]); d.yaw = 0; d.root.visible = true; bkTwinPose(d); }); M.bike = 1; } }
function crtTick(dt) { if (!CRT.on || selecting || !model) return; const P = player;
  if (!CRT.her) { CRT.her = true; if (crtSolo() && Math.hypot(P.pos.x - SLICE.spawn[0], P.pos.z - SLICE.spawn[2]) < 6) { const [x, z] = crtC(); P.pos.x = x; P.pos.z = z; P.vel.set(0, 0, 0); } }   /* the direct jack-in: onto the landing ring (the story drop already lands there) */
  if (!CRT.built) { try { crtBuild(); } catch (e) { CRT.err = String(e && e.message || e); console.warn('court', e); } }
  CRT.t += dt; if (CRT.t < 40) try { crtMove(dt); } catch (e) { if (!CRT.err) { CRT.err = 'move: ' + e.message; console.warn('court move', e); } } }
if (CRT.on) update = (up => function (dt) { const r = up.apply(this, arguments); try { crtTick(dt); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.court = { CRT, spots: crtSpots };
  /* the loot-crate start (05s, CRATES ON): the six guns in crates on the rack pads + the power-up crates on the north pads, instead of its 1.7x spread round the old start */
  if (CRT.on && typeof loadTick === 'function' && typeof LCR !== 'undefined') loadTick = (lt => function () { try { if (CRT.on && LCR.on && LCR.tpl && !LOAD.placed && !selecting && model) { LOAD.placed = true; const S = crtSpots();
      LOAD.start.forEach(([g, x, z]) => { const C = lcrAt(x, z, { weapon: g }); if (C && C.g) C.g.rotation.y = -Math.PI / 2; });
      const pw = Object.keys(PWD).filter(q => !PWD[q].drone); S.pow.forEach(([x, z], i) => { const C = lcrAt(x, z, { power: pw[(i * 3) % pw.length] }); if (C && C.g) C.g.rotation.y = 0; }); } } catch (e) { CRT.err = 'crates: ' + e.message; } return lt.apply(this, arguments); })(loadTick);
  if (typeof perfRow !== 'function') return; const tog = (lab, get, set) => { const b = document.createElement('button'), l = () => b.textContent = lab() + ': ' + get(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); set(); l(); }); perfRow('MISC', b); };
  tog(() => 'COURTYARD START', () => CRT.on ? 'ON (the staging courtyard round her landing; next jack-in)' : 'OFF (the old scattered start)', () => { CRT.on = !CRT.on; try { localStorage.setItem('jax.court', CRT.on ? '1' : '0'); } catch (e) {} });
  tog(() => 'START MEGA', () => CRT.mega ? 'ON (a mega cannon pod in the courtyard)' : 'OFF', () => { CRT.mega = !CRT.mega; try { localStorage.setItem('jax.courtMega', CRT.mega ? 'ON' : 'OFF'); } catch (e) {} }); }, 0);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'COURT PAD BATCH (the courtyard pads: 2 draws, not 38): ' + (CRTB.on ? 'ON' : 'OFF') + ' -- next load'; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CRTB.on = !CRTB.on; l(); try { localStorage.setItem('jax.crtbatch', CRTB.on ? '1' : '0'); } catch (er) {} }); perfRow('PERFORMANCE', b); }, 0);   /* (2449) */
