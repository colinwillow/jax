// ================================================================ CUBE BASE-BUILD (Colin, Dec 17: "fast shooting + real-time strategy -- like Fortnite building, but bases:
// you spawn small hives that make units, and the units fight for you"). SLICE 1, ?sb=cubebase (+ a Construct pad + the SANDBOXES row).
//   THE MATCH: the cube (05e, bare faces), YOU (MAGENTA, home: the TOP) vs ONE AI opponent (GOLD, a cube surface bot, home: the BOTTOM). It rides 12i's mode
//   (CP.base): the surface bots, the K.O. + respawn, the cards, the tile grid (here a BUILD GRID) -- no paint. WIN (placeholder): every enemy hive down.
//   GOD MODE (on): any hive, any time, no cost. The cost hook: CBX.cost[kind] against CBX.pts (cbAfford), for points / unlocks later.
//   HIVES: FLYER (a tower, launches flyers) and CRAWLER (a low mound, lets out crawlers) -- small (one 4 m tile), on any tile of any face but the rim row.
//   PLACE: a HOLOGRAM on the tile ~5 m ahead of her (green = ok, red = not), confirm, and it BUILDS ITSELF UP out of its blocks over CBX.buildT seconds
//   (each block drops in along the face's up and lands with a spark). Built, it spawns a unit every CBX.every s while it has fewer than CBX.hiveCap of its own
//   out and its team fewer than CBX.teamCap. Shot down: every block breaks into chunks (09b chunkSpawn) + debris + a boom.
//   UNITS (team-tinted, the existing looks, INSTANCED: one draw per part for every unit of a kind): FLYERS (the flyer GLB's own parts, merged; they hover
//   ~3 m off the face and shoot bolts) + CRAWLERS (the centipede's bricks + band + eyes, a 2-segment crawler that bites). They walk / fly on the cube's surface
//   (12i's fold over an edge), pick the nearest foe in sight (units, hives, her / the AI bot), else march on the nearest enemy hive.
//   THE AI: places its own hives by the same rules (its home face first, then the faces round it) every CBX.aiEvery s up to CBX.aiMax, and its bot attacks.
//   CONTROLS: touch: the BUILD button (right side): TAP = the hologram of the last hive / PLACE it; HOLD = the build ring (slide onto a hive, let go), x =
//   cancel. Pad: D-LEFT = the build ring (again: the next chip), D-RIGHT = pick it / PLACE, D-LEFT in the hologram = back to the ring.
//   Perf (ENEMIES & BOTS): BASE BUILD TIME / SPAWN EVERY / HIVE CAP / TEAM CAP / HIVE HP / AI EVERY / AI MAX HIVES / GOD MODE. Debug: JAX.cb.
var CBX = { on: /[?&]sb=cubebase\b/.test(location.search), god: true, buildT: 4, every: 6, hiveCap: 4, teamCap: 12, MAXU: 24, hiveHp: 30, aiEvery: 11, aiMax: 4, aiFirst: 3,
  cost: { flyer: 0, crawler: 0 }, pts: 0, hives: [], units: [], mode: 'idle', kind: 'flyer', ring: 0, sel: 0, had: [0, 0], aiT: 0, aiN: 0, built: false, kills: [0, 0], lost: [0, 0], stat: null };
try { const o = JSON.parse(localStorage.getItem('jax.cb') || 'null'); if (o) for (const k of ['buildT', 'every', 'hiveCap', 'teamCap', 'hiveHp', 'aiEvery', 'aiMax']) if (typeof o[k] === 'number') CBX[k] = o[k]; if (o && o.god === false) CBX.god = false; } catch (e) {}
function cbSave() { try { localStorage.setItem('jax.cb', JSON.stringify({ buildT: CBX.buildT, every: CBX.every, hiveCap: CBX.hiveCap, teamCap: CBX.teamCap, hiveHp: CBX.hiveHp, aiEvery: CBX.aiEvery, aiMax: CBX.aiMax, god: CBX.god })); } catch (e) {} }
function cbAfford(kind, t = 0) { return CBX.god || t !== 0 || CBX.pts >= (CBX.cost[kind] || 0); }   /* (the hook: points buy hives later; the AI builds free) */
// the hives' blocks, in the tile's frame (x along the face's tx, y up its normal, z along tz): [x, y, z, sx, sy, sz, glow]
/* (Dec 18, his: "the hives look horrendous") REAL MACHINE SHAPES out of the same blocks (bevelled now, each its own TURN about the face's up: [x, y, z, sx, sy, sz, glow, yaw]):
   FLYER = an octagonal BASE RING of plates, four corner PYLONS with neon strips, a stacked CORE (3 drums, glowing bands, vents with lit slits), a SPAWN-MOUTH CROWN (a dark mouth in a
   lit ring, 4 bars, fins) + a beacon. CRAWLER = the octagon ring, a stepped ARMOURED DOME with glow bands, a front SPAWN MOUTH (posts, a jaw, a dark maw, lit lips), side vents,
   two exhaust stacks + a sensor. The builder robot lays them bottom-up; the neon pulses when it is live. */
const CBK = {
  flyer: { n: 'FLYER HIVE', h: 3.4, hp: 1, blocks: [[0.0, 0.11, 1.05, 0.95, 0.22, 0.5, 0, 0.0], [0.742, 0.11, 0.742, 0.95, 0.22, 0.5, 0, 0.7854], [1.05, 0.11, 0.0, 0.95, 0.22, 0.5, 0, 1.5708], [0.742, 0.11, -0.742, 0.95, 0.22, 0.5, 0, 2.3562], [0.0, 0.11, -1.05, 0.95, 0.22, 0.5, 0, 3.1416], [-0.742, 0.11, -0.742, 0.95, 0.22, 0.5, 0, 3.927], [-1.05, 0.11, -0.0, 0.95, 0.22, 0.5, 0, 4.7124], [-0.742, 0.11, 0.742, 0.95, 0.22, 0.5, 0, 5.4978], [0, 0.2, 0, 1.5, 0.18, 1.5], [1.1, 1.3, 1.1, 0.28, 2.4, 0.28, 0, 0.7854], [0.98, 1.25, 0.98, 0.06, 1.8, 0.06, 1, 0.7854], [-1.1, 1.3, 1.1, 0.28, 2.4, 0.28, 0, 0.7854], [-0.98, 1.25, 0.98, 0.06, 1.8, 0.06, 1, 0.7854], [1.1, 1.3, -1.1, 0.28, 2.4, 0.28, 0, 0.7854], [0.98, 1.25, -0.98, 0.06, 1.8, 0.06, 1, 0.7854], [-1.1, 1.3, -1.1, 0.28, 2.4, 0.28, 0, 0.7854], [-0.98, 1.25, -0.98, 0.06, 1.8, 0.06, 1, 0.7854], [0, 0.75, 0, 1.3, 0.7, 1.3], [0, 1.13, 0, 1.36, 0.08, 1.36, 1], [0, 1.55, 0, 1.05, 0.7, 1.05], [0, 1.93, 0, 1.1, 0.07, 1.1, 1], [0, 2.3, 0, 0.85, 0.6, 0.85], [0.68, 0.75, 0, 0.1, 0.35, 0.4], [0.73, 0.75, 0, 0.04, 0.25, 0.3, 1], [0, 0.75, 0.68, 0.4, 0.35, 0.1], [0, 0.75, 0.73, 0.3, 0.25, 0.04, 1], [-0.68, 0.75, 0, 0.1, 0.35, 0.4], [-0.73, 0.75, 0, 0.04, 0.25, 0.3, 1], [0, 0.75, -0.68, 0.4, 0.35, 0.1], [0, 0.75, -0.73, 0.3, 0.25, 0.04, 1], [0, 2.62, 0, 0.7, 0.1, 0.7], [0, 2.68, 0, 0.8, 0.06, 0.8, 1], [0, 2.75, 0.55, 1.3, 0.18, 0.22], [0, 2.75, -0.55, 1.3, 0.18, 0.22], [0.55, 2.75, 0, 0.22, 0.18, 1.3], [-0.55, 2.75, 0, 0.22, 0.18, 1.3], [0.6, 3.1, 0.6, 0.08, 0.5, 0.08, 0, 0.7854], [-0.6, 3.1, 0.6, 0.08, 0.5, 0.08, 0, 0.7854], [0.6, 3.1, -0.6, 0.08, 0.5, 0.08, 0, 0.7854], [-0.6, 3.1, -0.6, 0.08, 0.5, 0.08, 0, 0.7854], [0, 3.25, 0, 0.25, 0.1, 0.25, 1]] },
  crawler: { n: 'CRAWLER HIVE', h: 1.95, hp: 1.2, blocks: [[0.0, 0.1, 1.2, 1.0, 0.2, 0.55, 0, 0.0], [0.849, 0.1, 0.849, 1.0, 0.2, 0.55, 0, 0.7854], [1.2, 0.1, 0.0, 1.0, 0.2, 0.55, 0, 1.5708], [0.849, 0.1, -0.849, 1.0, 0.2, 0.55, 0, 2.3562], [0.0, 0.1, -1.2, 1.0, 0.2, 0.55, 0, 3.1416], [-0.849, 0.1, -0.849, 1.0, 0.2, 0.55, 0, 3.927], [-1.2, 0.1, -0.0, 1.0, 0.2, 0.55, 0, 4.7124], [-0.849, 0.1, 0.849, 1.0, 0.2, 0.55, 0, 5.4978], [0, 0.18, 0, 1.8, 0.16, 1.8], [0, 0.55, 0, 2.0, 0.55, 1.7], [0, 0.84, 0, 2.04, 0.06, 1.74, 1], [0, 1.0, -0.1, 1.6, 0.4, 1.3], [0, 1.21, -0.1, 1.64, 0.05, 1.34, 1], [0, 1.35, -0.2, 1.1, 0.3, 0.9], [0, 0.95, 0.95, 1.2, 0.2, 0.35], [0.55, 0.55, 0.95, 0.2, 0.6, 0.35], [-0.55, 0.55, 0.95, 0.2, 0.6, 0.35], [0, 0.5, 0.92, 0.9, 0.5, 0.3], [0, 0.78, 1.1, 0.9, 0.05, 0.05, 1], [0, 0.25, 1.1, 0.9, 0.05, 0.05, 1], [1.02, 0.6, -0.2, 0.1, 0.3, 0.8], [1.06, 0.6, -0.2, 0.04, 0.2, 0.6, 1], [0.45, 1.35, -0.9, 0.25, 0.8, 0.25], [0.45, 1.78, -0.9, 0.2, 0.06, 0.2, 1], [-1.02, 0.6, -0.2, 0.1, 0.3, 0.8], [-1.06, 0.6, -0.2, 0.04, 0.2, 0.6, 1], [-0.45, 1.35, -0.9, 0.25, 0.8, 0.25], [-0.45, 1.78, -0.9, 0.2, 0.06, 0.2, 1], [0, 1.6, -0.25, 0.35, 0.2, 0.35], [0, 1.72, -0.25, 0.2, 0.04, 0.2, 1]] } };
const CBU = { flyer: { hp: 2, speed: 5.4, see: 26, range: 13, cd: 1.15, dmg: 1, alt: 3.1, r: .75 }, crawler: { hp: 3, speed: 4.6, see: 20, range: 1.5, cd: .8, dmg: 1, alt: 0, r: .7 } };
const _bxV = new THREE.Vector3(), _bxW = new THREE.Vector3(), _bxD = new THREE.Vector3(), _bxX = new THREE.Vector3(), _bxM = new THREE.Matrix4(), _bxQ = new THREE.Quaternion(), _bxS = new THREE.Vector3(), _bxC = new THREE.Color();
const _bxQy = new THREE.Quaternion(), _bxQ3 = new THREE.Quaternion(), _bxUp0 = new THREE.Vector3(0, 1, 0);
const cbTeamCol = t => new THREE.Color(TER.teams[t].col), CBGREY = new THREE.Color(.55, .55, .62);
// ---- the meshes: ONE instanced box for every hive block (shell), one for the glow blocks, one for the hologram; the units' instanced parts
let cbShell = null, cbGlow = null, cbHolo = null, cbFly = null, cbCrS = null, cbCrB = null, cbCrE = null;
const CBMAXB = 48 * 14;
function cbMeshes() { if (cbShell) return; const box = new THREE.BoxGeometry(1, 1, 1), bev = typeof dpBox === 'function' ? dpBox(1, 1, 1, .07) : box;   /* (the hive blocks: bevelled) */
  const mk = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _bxC.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); if (sh) m.castShadow = m.receiveShadow = true; m.userData.noLook = 1; scene.add(m); return m; };
  cbShell = mk(bev, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: .45, emissive: 0x15101f }), CBMAXB, true); cbShell.name = 'cb_shell';
  cbGlow = mk(box, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), CBMAXB); cbGlow.name = 'cb_glow';
  const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uCol: { value: new THREE.Color(0x40ff90) }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vP; varying float vY; void main() { vP = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vY = w.y + w.x * .3 + w.z * .2; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCol; uniform float uTime; varying vec3 vP; varying float vY; void main() { vec3 a = abs(vP) * 2.; float e1 = max(min(a.x, a.y), max(min(a.y, a.z), min(a.x, a.z)));
      float edge = smoothstep(.86, .97, e1), scan = .5 + .5 * sin(vY * 9. - uTime * 6.); float al = .08 + .16 * scan + .75 * edge; gl_FragColor = vec4(uCol * (.6 + 1.4 * edge), al); }` });
  cbHolo = mk(box, hm, 48); cbHolo.renderOrder = 5; cbHolo.name = 'cb_holo';
  cbCrS = mk(cenGeo, cenShellMat, CBX.MAXU * 2 * 2, true); cbCrB = mk(cenBandGeo, cenBandMat, CBX.MAXU * 2 * 2); cbCrE = mk(cenEyeGeo, cenEyeMat, CBX.MAXU * 2); cbCrS.name = 'cb_crawler';
  cbFlyMesh(); }
function cbFlyMesh() { if (cbFly) return; if (!FLYGLB) { if (CBX.flyLoad) return; CBX.flyLoad = 1; try { gltfLoader.load(FLYER.file + '?v=' + BUILD, g => { if (!FLYGLB) { FLYGLB = g; flyPrep(g); } cbFlyMesh(); }, undefined, e => console.warn('cubebase flyer', e)); } catch (e) {} return; }
  const R = FLYGLB.rig, P = R.P, G = R.G, L = [G.body.clone().translate(P.T.x, P.T.y, P.T.z)];
  for (const s of ['L', 'R']) for (const [k, pv] of [['up', 'sh'], ['lo', 'el'], ['hd', 'wr']]) { const v = P[pv + s]; L.push(G[k + s].clone().translate(v.x, v.y, v.z)); }
  const parts = L.map(g => { const x = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(x.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) x.deleteAttribute(a); return x; });
  const names = Object.keys(parts[0].attributes); for (const g of parts) for (const a of Object.keys(g.attributes)) if (!names.includes(a)) g.deleteAttribute(a);
  const geo = mergeGeometries(parts); if (!geo) { console.warn('cubebase: flyer merge failed'); return; } geo.scale(FLYER.S, FLYER.S, FLYER.S); geo.translate(0, -.5 * FLYER.S, 0);
  const m = cbFly = new THREE.InstancedMesh(geo, R.mat, CBX.MAXU * 2); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _bxC.setRGB(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.name = 'cb_flyer'; scene.add(m); }
// ---- the surface: a walked point (on the inner box, folded over edges) -> the drawn point on the rounded body + its normal (12i cpPlace's maths)
function cbSurf(w, n, pd, nd) { const c = CZ.c, r = CZ.r || 0, hi = CZ.h - r; _bxD.set(Math.max(-hi, Math.min(hi, w.x - c.x)), Math.max(-hi, Math.min(hi, w.y - c.y)), Math.max(-hi, Math.min(hi, w.z - c.z)));
  nd.set(w.x - c.x, w.y - c.y, w.z - c.z).sub(_bxD); if (nd.lengthSq() < 1e-6) nd.copy(n); nd.normalize(); pd.copy(c).add(_bxD).addScaledVector(nd, r); }
// a tile's frame: its face (CZFACES order), i / j, the centre on the face
function cbTile(q) { const f = Math.floor(q / 100), r = q % 100, i = r % 10, j = (r - i) / 10; return { f, i, j, F: CZFR[f], p: cpTileCentre(q, new THREE.Vector3()) }; }
function cbWorld(H, x, y, z, out) { const F = H.F; return out.copy(H.p).addScaledVector(F.tx, x).addScaledVector(F.n, y).addScaledVector(F.tz, z); }
function cbTileOk(q, t) { if (q == null || q < 0) return false; const r = q % 100, i = r % 10, j = (r - i) / 10; if (i < 1 || i > 8 || j < 1 || j > 8) return false;   /* not the rim row (the rounded edge) */
  for (const H of CBX.hives) if (H.q === q) return false; return true; }
// ---- HIVES
function cbHiveAdd(q, kind, t) { if (!cbTileOk(q, t)) return null; const T = cbTile(q), K = CBK[kind];
  const H = Object.assign(T, { q, kind, team: t, st: 'build', bt: 0, hp: CBX.hiveHp * K.hp, max: CBX.hiveHp * K.hp, spawnT: 1.5, n: 0, flash: 0, K, landed: 0 });
  // its collider: the tile's box up its normal (the faces are axis-aligned, so a world AABB is exact)
  const a = new THREE.Vector3(); const mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = new THREE.Vector3(-1e9, -1e9, -1e9);
  for (const x of [-1.45, 1.45]) for (const y of [0, K.h]) for (const z of [-1.45, 1.45]) { cbWorld(H, x, y, z, a); mn.min(a); mx.max(a); } H.st0 = { min: mn, max: mx, m: null, surf: 'metal', cb: 1 }; STATIC.push(H.st0);
  H.c = cbWorld(H, 0, K.h * .5, 0, new THREE.Vector3()); H.top = cbWorld(H, 0, K.h + .3, 0, new THREE.Vector3());
  /* (Dec 17) THE BUILDER (05zl): the hive's blocks are a kit of REAL pieces -- her hives are built by the helper robot (grab, arc, place, snap-lock), the AI's arc in on their own; a seam sweep when done */
  if (typeof bldJob === 'function' && CBX.robo !== false) { const q0 = cbBasis(H.F).clone(); H.job = bldJob({ pieces: K.blocks.map(b => ({ p: cbWorld(H, b[0], b[1], b[2], new THREE.Vector3()), q: q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b[7] || 0)), s: new THREE.Vector3(b[3], b[4], b[5]) })), up: H.F.n.clone(), site: H.p.clone(), side: H.F.tx.clone(),
    robot: t === 0, draw: false, h: K.h, col: (c => [c.r * 3, c.g * 3, c.b * 3])(cbTeamCol(t)), onDone: () => { if (H.st !== 'build') return; H.st = 'live'; try { sfxSet('clang', .5, 1.1, 1.2); } catch (e) {} if (H.team === 0) try { cpToast(H.K.n + ' ONLINE', 0); } catch (e) {} } }); }
  CBX.hives.push(H); CBX.had[t] = 1; try { sfxSet('ui', .5, .7, .75); } catch (e) {} return H; }
function cbHiveHurt(H, dmg, by) { if (!H || H.st === 'dead' || by === H.team) return false; H.hp -= dmg; H.flash = 1; if (H.hp <= 0) cbHiveDie(H, by); return true; }
function cbHiveDie(H, by) { if (H.chip) { scene.remove(H.chip); H.chip = null; } if (H.job && !H.job.done) try { bldCancel(H.job); } catch (e) {} H.st = 'dead'; const i = STATIC.indexOf(H.st0); if (i >= 0) STATIC.splice(i, 1); CBX.lost[H.team]++; if (by != null && by >= 0) CBX.kills[by]++;
  const col = cbTeamCol(H.team), dark = col.clone().multiplyScalar(.45), mn = new THREE.Vector3(), mx = new THREE.Vector3(), a = new THREE.Vector3();
  for (const b of H.K.blocks) { const [x, y, z, sx, sy, sz, gl] = b; mn.set(1e9, 1e9, 1e9); mx.set(-1e9, -1e9, -1e9); for (const dx of [-.5, .5]) for (const dy of [-.5, .5]) for (const dz of [-.5, .5]) { cbWorld(H, x + dx * sx, y + dy * sy, z + dz * sz, a); mn.min(a); mx.max(a); }
    try { chunkSpawn(mn.clone(), mx.clone(), gl ? col.getHex() : dark.getHex(), a.copy(mn).add(mx).multiplyScalar(.5).sub(H.c).addScaledVector(H.F.n, 2).normalize().multiplyScalar(6).clone(), 3, .8); } catch (e) {} }
  for (let k = 0; k < 12; k++) try { spawnDebris(H.c.x, H.c.y, H.c.z, rand(-6, 6) + H.F.n.x * 6, rand(-6, 6) + H.F.n.y * 6, rand(-6, 6) + H.F.n.z * 6, k % 3 ? dark.getHex() : col.getHex(), rand(.18, .4), rand(1, 1.8)); } catch (e) {}
  try { explodeSmall(H.c); } catch (e) {} try { sfxBoom(1.2, H.c.distanceTo(player.pos), H.c); } catch (e) {}
  for (const U of CBX.units) if (U.hive === H) U.hive = null;
  try { cpToast((H.team === 0 ? 'YOUR ' : 'GOLD ') + H.K.n + ' IS DOWN', H.team === 0 ? 1 : 0); } catch (e) {} }
function cbHiveTick(H, dt) { if (H.st === 'dead') return; H.flash = Math.max(0, H.flash - dt * 5);
  if (H.st === 'build' && H.job) { H.bt += dt; return; }   /* (the builder runs it) */
  if (H.st === 'build') { H.bt += dt; const n = H.K.blocks.length, k = Math.min(n, Math.floor(H.bt / (CBX.buildT * .85) * n + .001)); while (H.landed < k) { const b = H.K.blocks[H.landed++]; cbWorld(H, b[0], b[1], b[2], _bxV);   /* a block lands: a spark + a tick */
        const c = cbTeamCol(H.team); for (let s = 0; s < 4; s++) try { spark(_bxV.clone(), new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)).addScaledVector(H.F.n, 3), .35, .12, s, [c.r * 3, c.g * 3, c.b * 3], { drag: 3 }); } catch (e) {}
        try { if (H.p.distanceTo(player.pos) < 30) sfxSet('ui', .22, 1.5 + H.landed * .04, 1.6 + H.landed * .04); } catch (e) {} }
    if (H.bt >= CBX.buildT) { H.st = 'live'; try { sfxSet('clang', .5, 1.1, 1.2); } catch (e) {} if (H.team === 0) try { cpToast(H.K.n + ' ONLINE', 0); } catch (e) {} } return; }
  H.spawnT -= dt; if (H.spawnT > 0) return; H.spawnT = CBX.every;
  const mine = CBX.units.filter(U => U.hive === H).length, team = CBX.units.filter(U => U.team === H.team).length;
  if (mine >= CBX.hiveCap || team >= Math.min(CBX.teamCap, CBX.MAXU)) return; cbUnitAdd(H); }
// ---- UNITS
function cbUnitAdd(H) { const kind = H.kind, S = CBU[kind], U = { kind, team: H.team, hive: H, hp: S.hp, S, wp: new THREE.Vector3(), n: H.F.n.clone(), hd: new THREE.Vector3(), pd: new THREE.Vector3(), nd: new THREE.Vector3(),
    alt: kind === 'flyer' ? 1.2 : 0, cd: rand(.4, 1), tT: 0, foe: null, goal: null, flash: 0, bob: Math.random() * 6.28, trail: [] };
  const a = Math.random() * 6.283; U.hd.copy(H.F.tx).multiplyScalar(Math.cos(a)).addScaledVector(H.F.tz, Math.sin(a)).normalize(); U.wp.copy(H.p).addScaledVector(U.hd, 2.2); cbSurf(U.wp, U.n, U.pd, U.nd);
  CBX.units.push(U); return U; }
function cbUnitPos(U, out) { return out.copy(U.pd).addScaledVector(U.nd, U.kind === 'flyer' ? U.alt + Math.sin(U.bob) * .18 : .4); }
function cbUnitHurt(U, dmg, by) { if (!U || U.hp <= 0 || by === U.team) return false; U.hp -= dmg; U.flash = 1; if (U.hp <= 0) cbUnitDie(U, by); return true; }
function cbUnitDie(U, by) { U.hp = 0; U.dead = 1; if (U.m) { scene.remove(U.m); U.m = null; } if (by != null && by >= 0) CBX.kills[by]++; const p = cbUnitPos(U, new THREE.Vector3()), c = cbTeamCol(U.team);
  for (let k = 0; k < 7; k++) try { spawnDebris(p.x, p.y, p.z, rand(-5, 5), rand(-5, 5), rand(-5, 5), k % 2 ? c.getHex() : 0x2a2632, rand(.12, .26), rand(.7, 1.2)); } catch (e) {}
  try { explodeSmall(p); } catch (e) {} try { sfxSet('clang', .35, 1.4, 1.6, p); } catch (e) {} }
// the foes a unit / the AI bot can pick: enemy units, enemy hives, the other side's bodies (her / the AI bot)
const _bxF = []; function cbFoes() { const L = _bxF; L.length = 0; for (const b of cpBodies()) L.push(b);
  for (const U of CBX.units) if (!U.dead) { const fp = U.fpp || (U.fpp = new THREE.Vector3()); cbUnitPos(U, fp).addScaledVector(U.nd, -1.1); L.push({ p: fp, t: U.team, up: U.nd, U }); }   /* (p = its 'feet': the shooter aims 1.1 m up its normal) */
  for (const H of CBX.hives) if (H.st !== 'dead') L.push({ p: H.p, t: H.team, up: H.F.n, H }); return L; }
function cbUnitThink(U, dt) { const S = U.S; U.tT -= dt; U.flash = Math.max(0, U.flash - dt * 6); U.bob += dt * 3; if (U.kind === 'flyer') U.alt += (S.alt - U.alt) * Math.min(1, dt * 1.5);
  const me = cbUnitPos(U, _bxW);
  if (U.tT <= 0) { U.tT = rand(.35, .55); let best = null, bd = S.see; for (const b of cbFoes()) { if (b.t === U.team || b.U === U) continue; const d = b.p.distanceTo(me); if (d >= bd) continue; _bxV.copy(b.p).addScaledVector(b.up, 1.1); if (!cpLos(me, _bxV)) continue; bd = d; best = b; }
    U.foe = best; if (!best) { let gh = null, gd = 1e9; for (const H of CBX.hives) if (H.st !== 'dead' && H.team !== U.team) { const d = H.p.distanceTo(U.wp); if (d < gd) { gd = d; gh = H; } }   /* nobody in sight: the nearest enemy hive */
      U.goal = gh ? gh.p : (U.team === 1 ? (player.down ? null : player.pos) : (CP.bots[0] && !CP.bots[0].cpDown ? CP.bots[0].wp : null)); } else U.goal = best.p; }
  let v = 0; const tgt = U.foe ? U.foe.p : U.goal;
  if (tgt) { _bxD.copy(tgt).sub(U.wp); _bxD.addScaledVector(U.n, -_bxD.dot(U.n)); const L = _bxD.length(), stop = U.foe ? (U.kind === 'flyer' ? S.range * .7 : S.range * .8) : 2.4;
    v = L > stop ? S.speed : (U.kind === 'flyer' ? S.speed * .35 : 0); if (L <= stop && U.kind === 'flyer') _bxD.cross(U.n);   /* a flyer circles its target */
    if (_bxD.lengthSq() > 1e-4) { _bxD.normalize(); U.hd.lerp(_bxD, Math.min(1, dt * 4)).addScaledVector(U.n, -U.hd.dot(U.n)).normalize(); } }
  if (v > 0) { const nOld = _bxX.copy(U.n); U.wp.addScaledVector(U.hd, v * dt); if (cpFold(U.wp, U.n)) { const d = U.hd.dot(U.n); U.hd.addScaledVector(U.n, -d).addScaledVector(nOld, -d); if (U.hd.lengthSq() < 1e-4) U.hd.copy(CZFR[cpFaceOf(U.wp)].tx); U.hd.normalize(); } }
  // keep off hives (a soft push out of any hive's tile)
  for (const H of CBX.hives) { if (H.st === 'dead') continue; _bxD.copy(U.wp).sub(H.p); _bxD.addScaledVector(U.n, -_bxD.dot(U.n)); const d = _bxD.length(); if (d < 1.9 && d > 1e-3 && U.kind === 'crawler') U.wp.addScaledVector(_bxD, (1.9 - d) / d); }
  cbSurf(U.wp, U.n, U.pd, U.nd);
  // attack
  U.cd -= dt; const F = U.foe; if (!F || U.cd > 0) return; const fp = _bxV.copy(F.p).addScaledVector(F.up, 1.1), d = fp.distanceTo(me);
  if (d > S.range + (U.kind === 'crawler' ? 1.2 : 0)) return; U.cd = S.cd * rand(.85, 1.15);
  const hit = U.kind === 'crawler' || Math.random() < Math.max(.25, Math.min(.85, 1.05 - d / 22)), c = cbTeamCol(U.team);
  if (U.kind === 'flyer') { const to = fp.clone(); if (!hit) to.add(new THREE.Vector3(rand(-1.4, 1.4), rand(-1.4, 1.4), rand(-1.4, 1.4))); const dir = to.clone().sub(me).normalize(), P = new THREE.Vector3();
    for (let k = 0; k < 5; k++) { P.lerpVectors(me, to, (k + Math.random()) / 5); try { spark(P, dir.clone().multiplyScalar(16), .14, .14, k, [c.r * 3, c.g * 3, c.b * 3], { drag: 0 }); } catch (e) {} } try { if (d < 30 || me.distanceTo(player.pos) < 30) sfxSet('ui', .12, 2.2, 2.5, me); } catch (e) {} }
  else { try { spark(fp.clone(), new THREE.Vector3(0, 0, 0).addScaledVector(F.up, 3), .2, .2, 0, [c.r * 3, c.g * 3, c.b * 3], { drag: 3 }); } catch (e) {} }
  if (!hit) return; cbDamage(F, S.dmg, U.team, me); }
function cbDamage(F, dmg, team, from) { if (F.me) { const Pl = player; if (Pl.down || Pl.grace > 0) return; Pl.hitT = .55; Pl.hitN = (Pl.hitN || 0) + 1; Pl.hitDmg = Math.max(Pl.hitDmg || 0, dmg); Pl.netHit = 1; Pl.hitKind = 'bullet'; Pl.hitFrom = from.clone(); Pl.hitFromT = performance.now(); CP.lastBy = null; }
  else if (F.B) cpBotHurt(F.B, dmg, null); else if (F.U) cbUnitHurt(F.U, dmg, team); else if (F.H) cbHiveHurt(F.H, dmg, team); }
// ---- HER SHOTS + BLASTS (12i cpShot / cpBlast, wrapped): GOLD's units + hives
function cbHitAt(p, pad = 0) { for (const U of CBX.units) { if (U.dead || U.team === 0) continue; const c = cbUnitPos(U, _bxX); if (c.distanceToSquared(p) < (U.S.r + pad) ** 2) return U; }
  for (const H of CBX.hives) { if (H.st === 'dead' || H.team === 0) continue; const b = H.st0; if (p.x > b.min.x - pad && p.x < b.max.x + pad && p.y > b.min.y - pad && p.y < b.max.y + pad && p.z > b.min.z - pad && p.z < b.max.z + pad) return H; } return null; }
cpShot = (f => function (p, dir, dmg) { if (CP.base && CP.st === 'play') { const o = cbHitAt(p, .12); if (o) { if (o.K) cbHiveHurt(o, dmg * (VSA.dmg || 1), 0); else cbUnitHurt(o, dmg * (VSA.dmg || 1), 0); return true; } } return f.apply(this, arguments); })(cpShot);
cpBlast = (f => function (p, R) { if (CP.base && CP.st === 'play') { for (const U of CBX.units) if (!U.dead && U.team !== 0) { const d = cbUnitPos(U, _bxX).distanceTo(p); if (d < R + .6) cbUnitHurt(U, Math.max(1, 5 * (1 - d / (R + .6))), 0); }
    for (const H of CBX.hives) if (H.st !== 'dead' && H.team !== 0) { const d = H.c.distanceTo(p); if (d < R + 2) cbHiveHurt(H, Math.max(2, 10 * (1 - d / (R + 2))), 0); } } return f.apply(this, arguments); })(cpBlast);
// the AI bot's way when nobody is in sight (12i cpBotThink asks): her nearest hive, else her
function cbBotGoal(B) { let gh = null, gd = 1e9; for (const H of CBX.hives) if (H.st !== 'dead' && H.team !== B.team) { const d = H.p.distanceTo(B.wp); if (d < gd) { gd = d; gh = H; } } return gh ? gh.p : player.down ? null : player.pos; }
// ---- THE AI's builder: its home face first, then the faces round it (never her home), the kinds in turn
function cbAiTick(dt) { CBX.aiT -= dt; if (CBX.aiT > 0) return; CBX.aiT = CBX.aiEvery * rand(.8, 1.2); const live = CBX.hives.filter(H => H.team === 1 && H.st !== 'dead').length; if (live >= CBX.aiMax) return;
  const home = CP.home[1], faces = [home, home, home, 0, 1, 4, 5]; for (let t = 0; t < 30; t++) { const f = live < 2 ? home : faces[Math.floor(Math.random() * faces.length)], i = 1 + Math.floor(Math.random() * 8), j = 1 + Math.floor(Math.random() * 8), q = f * 100 + j * 10 + i;
    if (!cbTileOk(q, 1)) continue; let near = false; for (const H of CBX.hives) if (H.st !== 'dead' && Math.floor(H.q / 100) === f && Math.abs(H.i - i) + Math.abs(H.j - j) < 2) near = true; if (near) continue;
    const kind = CBX.aiN++ % 2 ? 'crawler' : 'flyer'; if (cbHiveAdd(q, kind, 1)) { if (cpFaceOf(player.pos) === f) try { cpToast('GOLD IS BUILDING A ' + CBK[kind].n, 1); } catch (e) {} } return; } }
// ---- HER BUILD: the ring -> the hologram -> place
function cbAim() { const P = player, up = GF.up || _bxV.set(0, 1, 0); camera.getWorldDirection(_bxD); _bxD.addScaledVector(up, -_bxD.dot(up)); if (_bxD.lengthSq() < 1e-4) _bxD.copy(CZFR[cpFaceOf(P.pos)].tx); _bxD.normalize();
  const p = _bxW.copy(P.pos).addScaledVector(_bxD, 5); const n = CZFR[cpFaceOf(P.pos)].n.clone(); cpFold(p, n); return cpTileQ(p); }
function cbHoloTick(dt) { if (!cbHolo) return; const on = CBX.mode === 'holo' && CP.st === 'play' && !selecting && !player.down; if (!on) { cbHolo.count = 0; return; }
  const q = cbAim(), ok = cbTileOk(q, 0) && cbAfford(CBX.kind), T = cbTile(Math.max(0, q)), K = CBK[CBX.kind]; CBX.holoQ = ok ? q : -1; cbHolo.material.uniforms.uTime.value += dt; cbHolo.material.uniforms.uCol.value.set(ok ? 0x40ff90 : 0xff3a4a);
  let n = 0; for (const b of K.blocks) { cbWorld(T, b[0], b[1] + .02, b[2], _bxV); _bxS.set(b[3], b[4], b[5]); cbBasis(T.F); if (b[7]) _bxQ.multiply(_bxQ3.setFromAxisAngle(_bxUp0, b[7])); _bxM.compose(_bxV, _bxQ, _bxS); cbHolo.setMatrixAt(n++, _bxM); } cbHolo.count = n; cbHolo.instanceMatrix.needsUpdate = true; }
function cbBasis(F) { _bxM.makeBasis(F.tx, F.n, F.tz); _bxQ.setFromRotationMatrix(_bxM); return _bxQ; }
function cbPlace() { if (CBX.mode !== 'holo') return; const q = CBX.holoQ; if (q == null || q < 0) { try { sfxSet('ui', .4, .6, .62); } catch (e) {} cpToast('CAN\'T BUILD THERE', 1); return; }
  if (!cbAfford(CBX.kind)) { cpToast('NOT ENOUGH POINTS', 1); return; } if (!CBX.god) CBX.pts -= CBX.cost[CBX.kind] || 0; const H = cbHiveAdd(q, CBX.kind, 0); if (H) { cpToast('BUILDING ' + H.K.n, 0); CBX.mode = 'idle'; cbBtnLbl(); } }
// ---- draw: the hives' blocks (a block drops in along the face's up while it builds) + the units
function cbDraw(dt) { let ns = 0, ng = 0; for (const H of CBX.hives) { if (H.st === 'dead') continue; const col = cbTeamCol(H.team), n = H.K.blocks.length, q = cbBasis(H.F), fl = H.flash;
    const J = H.job && H.st === 'build' ? H.job : null, sw = H.job && H.job.st === 'sweep' ? H.job : null;
    for (let k = 0; k < n; k++) { const b = H.K.blocks[k];
      if (J) { const pc = J.pieces[k]; if (!pc.vis) continue; _bxS.set(b[3], b[4], b[5]); _bxM.compose(pc.cur.p, pc.cur.q, _bxS); const f = b[1] / H.K.h, sk = bldSweepK(J, f);   /* (a real-size piece wherever the builder has it) */
        if (b[6]) { _bxC.copy(col).multiplyScalar(pc.st === 'set' ? .9 + sk * 2 : .35); cbGlow.setMatrixAt(ng, _bxM); cbGlow.setColorAt(ng++, _bxC); }
        else { _bxC.copy(col).lerp(CBGREY, .5).multiplyScalar(.85).lerp(new THREE.Color(1, 1, 1), sk * .7); cbShell.setMatrixAt(ns, _bxM); cbShell.setColorAt(ns++, _bxC); } continue; }
      let drop = 0, s = 1; if (H.st === 'build') { const t0 = k / n * CBX.buildT * .85, u = (H.bt - t0) / .35; if (u < 0) continue; const e = Math.min(1, u); drop = (1 - e) * (1 - e) * 3; s = .4 + .6 * e; }
      cbWorld(H, b[0], b[1] + drop, b[2], _bxV); _bxS.set(b[3] * s, b[4] * s, b[5] * s); _bxM.compose(_bxV, b[7] ? _bxQy.copy(q).multiply(_bxQ3.setFromAxisAngle(_bxUp0, b[7])) : q, _bxS);
      if (b[6]) { _bxC.copy(col).multiplyScalar(H.st === 'build' ? .9 : 1.5 + .55 * Math.sin(clock * 3 + k * .7 + H.q) + fl * 1.5); cbGlow.setMatrixAt(ng, _bxM); cbGlow.setColorAt(ng++, _bxC); }   /* (live: the neon pulses) */
      else { _bxC.copy(col).lerp(CBGREY, .5).multiplyScalar(.85).lerp(new THREE.Color(1, 1, 1), fl * .6); cbShell.setMatrixAt(ns, _bxM); cbShell.setColorAt(ns++, _bxC); } } }
  cbShell.count = ns; cbGlow.count = ng; for (const m of [cbShell, cbGlow]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  let nf = 0, nc = 0, ne = 0; for (const U of CBX.units) { if (U.dead) continue; const p = cbUnitPos(U, _bxV), col = cbTeamCol(U.team); _bxX.crossVectors(U.nd, U.hd).normalize(); _bxM.makeBasis(_bxX, U.nd, U.hd); _bxQ.setFromRotationMatrix(_bxM);
    if (U.kind === 'flyer') { if (!cbFly) continue; _bxS.setScalar(.85); _bxM.compose(p, _bxQ, _bxS); cbFly.setMatrixAt(nf, _bxM); cbFly.setColorAt(nf++, _bxC.copy(col).multiplyScalar(1.25).lerp(new THREE.Color(1, 1, 1), U.flash));   /* (Dec 18, his "I couldn't tell who was an enemy": the FULL team colour, not a pink-on-pink tint) */ continue; }
    if (cbCrawler(U, p, _bxQ, dt)) continue;   /* (Dec 18, his: "use our existing crawler model") the REAL spider walker, team-tinted, walking */
    for (let s = 0; s < 2; s++) { const sp = _bxW.copy(p).addScaledVector(U.hd, -s * .62).addScaledVector(U.nd, -s * .05); _bxS.setScalar(s ? .62 : .72); _bxM.compose(sp, _bxQ, _bxS);
      cbCrS.setMatrixAt(nc, _bxM); cbCrS.setColorAt(nc, _bxC.copy(col).multiplyScalar(.75).lerp(new THREE.Color(1, 1, 1), U.flash)); cbCrB.setMatrixAt(nc, _bxM); cbCrB.setColorAt(nc++, _bxC.copy(col).multiplyScalar(1.8));
      if (!s) { cbCrE.setMatrixAt(ne, _bxM); cbCrE.setColorAt(ne++, _bxC.setRGB(1, 1, 1)); } } }
  if (cbFly) { cbFly.count = nf; cbFly.instanceMatrix.needsUpdate = true; if (cbFly.instanceColor) cbFly.instanceColor.needsUpdate = true; }
  cbCrS.count = cbCrB.count = nc; cbCrE.count = ne; for (const m of [cbCrS, cbCrB, cbCrE]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
// ---- (Dec 18) TEAM CLARITY: a marker over EVERY unit / hive / bot, seen through the terrain -- ENEMY = a big red-gold DIAMOND (a pulse), YOURS = a small chip in your colour;
//      every hive carries a name chip (YOURS / ENEMY + its kind); the AI bot glows its team colour (its hero model could be HER look). Own-team units never pick her (or each other).
let cbMark = null; const CBMK = { enemy: new THREE.Color(2.6, .55, .3), n: 0 };
function cbMarkMesh() { if (cbMark) return cbMark; const s = new THREE.Shape(); s.moveTo(0, .5); s.lineTo(.32, 0); s.lineTo(0, -.5); s.lineTo(-.32, 0); s.lineTo(0, .5); const h = new THREE.Path(); h.moveTo(0, .28); h.lineTo(.17, 0); h.lineTo(0, -.28); h.lineTo(-.17, 0); h.lineTo(0, .28); s.holes.push(h);
  cbMark = new THREE.InstancedMesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: .9, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), 96);
  cbMark.count = 0; cbMark.frustumCulled = false; cbMark.renderOrder = 30; cbMark.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cbMark.setColorAt(0, _bxC.setRGB(1, 1, 1)); cbMark.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(cbMark); return cbMark; }
function cbChip(txt, col) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgba(8,10,16,.78)'; g.beginPath(); g.roundRect(4, 6, 248, 52, 14); g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
  g.fillStyle = col; g.font = '800 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 33); const t = new THREE.CanvasTexture(c); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false })); sp.scale.set(2.4, .6, 1); sp.renderOrder = 31; scene.add(sp); return sp; }
function cbMarks() { const M = cbMarkMesh(); let n = 0; camera.getWorldQuaternion(_bxQ); const pulse = .85 + .15 * Math.sin(clock * 6);
  const put = (p, up, lift, enemy, team) => { if (n >= 96) return; _bxV.copy(p).addScaledVector(up, lift); const sz = enemy ? .75 * pulse : .38; _bxS.set(sz, sz, sz); _bxM.compose(_bxV, _bxQ, _bxS); M.setMatrixAt(n, _bxM); M.setColorAt(n++, enemy ? CBMK.enemy : _bxC.copy(cbTeamCol(team)).multiplyScalar(1.6)); };
  for (const U of CBX.units) if (!U.dead) put(cbUnitPos(U, _bxW), U.nd, U.kind === 'flyer' ? 1.1 : 1.3, U.team !== 0, U.team);
  for (const H of CBX.hives) if (H.st !== 'dead') { put(H.top, H.F.n, .9, H.team !== 0, H.team); if (!H.chip) H.chip = cbChip((H.team === 0 ? 'YOURS ' : 'ENEMY ') + (H.kind === 'flyer' ? 'FLYER' : 'CRAWLER'), H.team === 0 ? '#' + cbTeamCol(0).getHexString() : '#ff7a4a'); H.chip.position.copy(H.top).addScaledVector(H.F.n, 1.9); }
  if (typeof CP !== 'undefined' && CP.bots) for (const B of CP.bots) { if (B.cpDown || !B.root || !B.root.visible) continue; put(B.pd || B.wp, B.nd || B.n, 2.5, B.team !== 0, B.team);
    if (!B.cbTint) { B.cbTint = 1; const c = cbTeamCol(B.team); B.root.traverse(o => { if (!o.isMesh || !o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(m => { if (!m.emissive) return m; const k = m.clone(); k.emissive = c.clone().multiplyScalar(.55); k.emissiveIntensity = 1; return k; }); o.material = Array.isArray(o.material) ? nm : nm[0]; }); } }
  M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; }
// ---- THE CRAWLER = the game's own SPIDER WALKER (05j: models/enemies/spider_walker.glb), one clone a unit (<= CBX.MAXU), its 6 legs on their sockets, the team's colour
//      on its materials (one tinted set per team), oriented to the cube's surface; the legs walk an alternating tripod (hip swing + knee lift, by the distance it covers)
const CBCR = { s: .62, mats: [new Map(), new Map()] };
function cbCrTint(m, t) { const M = CBCR.mats[t] || (CBCR.mats[t] = new Map()); if (M.has(m)) return M.get(m); const k = m.clone(), c = cbTeamCol(t); if (k.color) k.color.lerp(c, .55); if (k.emissive) { k.emissive = c.clone().multiplyScalar(.3); k.emissiveIntensity = 1; } M.set(m, k); return k; }
function cbCrawler(U, p, q, dt) { if (typeof SPIDER === 'undefined' || !SPIDER.glb) return false;
  if (!U.m) { const R = SPIDER.glb.clone(true), by = n => R.getObjectByName(n); R.scale.setScalar(CBCR.s); R.traverse(o => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(m => cbCrTint(m, U.team)) : cbCrTint(o.material, U.team); });
    const legs = []; for (let i = 0; i < 6; i++) { const sk = by('socket6_' + i), hip = by('leg' + i + '_hip'), kn = by('leg' + i + '_knee'); if (sk && hip) sk.add(hip); if (hip) legs.push({ hip, kn, h0: hip.quaternion.clone(), k0: kn ? kn.quaternion.clone() : null, g: i % 2 }); }
    U.m = new THREE.Group(); U.m.add(R); scene.add(U.m); U.cr = { legs, ph: Math.random() * 6, last: p.clone() }; }
  const C = U.cr, moved = C.last.distanceTo(p); C.last.copy(p); C.ph += moved * 7.5 + dt * .6; U.m.position.copy(p).addScaledVector(U.nd, -.38); U.m.quaternion.copy(q);
  for (const L of C.legs) { const w = Math.sin(C.ph + L.g * Math.PI), up = Math.max(0, w); L.hip.quaternion.copy(L.h0).multiply(_bxQ2.setFromAxisAngle(_bxY, w * .32)); if (L.kn && L.k0) L.kn.quaternion.copy(L.k0).multiply(_bxQ2.setFromAxisAngle(_bxZx, -up * .45)); }
  const fl = U.flash; if (fl > 0 && !U.flashOn) { U.flashOn = 1; } return true; }
const _bxQ2 = new THREE.Quaternion(), _bxY = new THREE.Vector3(0, 1, 0), _bxZx = new THREE.Vector3(0, 0, 1);
// ---- THE FRAME (12i cpTick, in a match)
function cbTick(dt) { if (!CBX.on) return; const t0 = performance.now(); cbMeshes(); cbUi(); cbPad();
  for (const H of CBX.hives) cbHiveTick(H, dt); for (const U of CBX.units) if (!U.dead) cbUnitThink(U, dt); CBX.units = CBX.units.filter(U => !U.dead); CBX.hives = CBX.hives.filter(H => H.st !== 'dead');
  cbAiTick(dt); cbHoloTick(dt); cbDraw(dt); try { cbMarks(); } catch (e) { if (!CBX.mkErr) { CBX.mkErr = 1; console.warn('cb marks', e); } }
  CBX.ms = (CBX.ms || 0) * .9 + (performance.now() - t0) * .1;   /* the mode's own CPU per frame (EMA) */
  for (const t of [0, 1]) if (CBX.had[t] && !CBX.hives.some(H => H.team === t)) { cbEnd(1 - t); break; } }
function cbReset() { for (const H of CBX.hives) { const i = STATIC.indexOf(H.st0); if (i >= 0) STATIC.splice(i, 1); } CBX.hives = []; CBX.units = []; CBX.had = [0, 0]; CBX.kills = [0, 0]; CBX.lost = [0, 0]; CBX.aiT = CBX.aiFirst; CBX.aiN = 0; CBX.mode = 'idle';
  for (const U of CBX.units) if (U.m) { scene.remove(U.m); U.m = null; }
  if (cbShell) for (const m of [cbShell, cbGlow, cbHolo, cbCrS, cbCrB, cbCrE, cbFly]) if (m) m.count = 0; cbBtnLbl(); }
function cbEnd(w) { if (CP.st !== 'play') return; CP.st = 'end'; CBX.mode = 'idle'; if (cbHolo) cbHolo.count = 0; cpCardEnd(w, (w === 0 ? 'GOLD' : 'MAGENTA') + ' LOST EVERY HIVE'); }
cpStart = (f => function () { if (CP.base) cbReset(); return f.apply(this, arguments); })(cpStart);
cpCardStart = (f => function () { if (!CP.base) return f.apply(this, arguments); const T = TER.hud, C = T.inner; C.innerHTML = '<h2>CUBE BASE</h2><h3>1 v 1 · BUILD HIVES · FIGHT</h3>';
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = `<div style="border:1px solid ${cpHex(0)}"><b style="color:${cpHex(0)}">MAGENTA</b><br>YOU<br>HOME: TOP</div><div style="border:1px solid ${cpHex(1)}"><b style="color:${cpHex(1)}">GOLD</b><br>THE AI<br>HOME: BOTTOM</div>`; C.appendChild(t);
  const n = document.createElement('div'); n.style.cssText = 'margin-top:8px;font-size:10px;opacity:.8;line-height:1.45'; n.innerHTML = 'BUILD (right): tap = hologram / place, hold = pick a hive.<br>Pad: D-LEFT ring, D-RIGHT pick / place.<br>Hives make units that fight for you. Destroy every GOLD hive.' + (CBX.god ? '<br><b>GOD MODE: free, no limits</b>' : ''); C.appendChild(n);
  C.appendChild(terBtn('START', false, cpStart, 'go')); T.c.style.display = 'flex'; })(cpCardStart);
cpCardEnd = (f => function (w, why) { if (!CP.base) return f.apply(this, arguments); const T = TER.hud, C = T.inner; C.innerHTML = w < 0 ? '<h2>DRAW</h2>' : `<h2 style="color:${cpHex(w)}">${TER.teams[w].name} WINS</h2>`; C.insertAdjacentHTML('beforeend', `<h3>${why || ''}</h3>`);
  const t = document.createElement('div'); t.className = 'tm'; t.innerHTML = [0, 1].map(k => `<div style="border:1px solid ${cpHex(k)}"><b style="color:${cpHex(k)}">${TER.teams[k].name}</b><br>${CBX.kills[k]} KILLS<br>${CBX.lost[k]} HIVES LOST</div>`).join(''); C.appendChild(t);
  C.appendChild(terBtn('PLAY AGAIN', false, () => { T.c.style.display = 'none'; cpCardStart(); }, 'go'));
  const hub = typeof hubBackUrl === 'function' ? hubBackUrl() : null; if (hub) { const b = terBtn('BACK TO HUB', false, () => navGo(hub)); b.style.cssText += ';display:block;margin:8px auto 0'; C.appendChild(b); } T.c.style.display = 'flex'; })(cpCardEnd);
// ---- THE BUILD BUTTON (touch) + the ring
const CBUI = { el: null, chips: [], holdT: 0, down: false, hovered: -1, ringT: 0 };
const CBICO = { flyer: '<path d="M12 3l5 3v4l-5 3-5-3V6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 18h14M8 15v6M16 15v6" stroke="currentColor" stroke-width="2"/>', crawler: '<path d="M4 16h16v3H4zM7 12h10v4H7zM10 9h4v3h-4z" fill="none" stroke="currentColor" stroke-width="2"/>', x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5"/>' };
function cbBtnLbl() { const E = CBUI.el; if (!E) return; E.lbl.textContent = CBX.mode === 'holo' ? 'PLACE' : 'BUILD'; E.ico.innerHTML = CBICO[CBX.kind]; E.b.style.borderColor = CBX.mode === 'holo' ? '#40ff90' : 'rgba(255,255,255,.55)'; E.x.style.display = CBX.mode === 'holo' ? 'flex' : 'none'; }
function cbUi() { if (CBUI.el) { const show = CP.st === 'play' && !selecting; CBUI.el.wrap.style.display = show ? '' : 'none'; if (!show) cbRing(false); if (CBUI.ring) { CBUI.ringT -= 1 / 60; if (CBUI.ringT <= 0 && !CBUI.down) cbRing(false); } return; }
  const wrap = document.createElement('div'); wrap.id = 'cbbuild'; wrap.style.cssText = 'position:fixed;right:calc(env(safe-area-inset-right) + 12px);top:calc(env(safe-area-inset-top) + 150px);z-index:30;display:none;font:700 9px/1 system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none';
  const b = document.createElement('div'); b.style.cssText = 'width:56px;height:56px;border-radius:50%;background:rgba(20,14,40,.62);border:2px solid rgba(255,255,255,.55);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-shadow:0 0 12px rgba(0,0,0,.4)';
  b.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"></svg><span></span>'; const svg = b.firstChild, lbl = b.lastChild; wrap.appendChild(b);
  const god = document.createElement('div'); god.textContent = 'GOD MODE'; god.style.cssText = 'margin-top:4px;text-align:center;font-size:8px;letter-spacing:.06em;color:#40ff90;text-shadow:0 0 6px #000'; wrap.appendChild(god); CBUI.god = god;
  const x = document.createElement('div'); x.style.cssText = 'position:absolute;left:-38px;top:12px;width:30px;height:30px;border-radius:50%;background:rgba(60,10,20,.7);border:1px solid rgba(255,120,140,.8);display:none;align-items:center;justify-content:center'; x.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24">' + CBICO.x + '</svg>'; wrap.appendChild(x);
  x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CBX.mode = 'idle'; cbBtnLbl(); });
  const ring = document.createElement('div'); ring.style.cssText = 'position:absolute;right:64px;top:-6px;display:none;flex-direction:column;gap:8px'; wrap.appendChild(ring);
  for (const k of ['flyer', 'crawler']) { const c = document.createElement('div'); c.dataset.k = k; c.style.cssText = 'display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:22px;background:rgba(20,14,40,.78);border:1px solid rgba(255,255,255,.5);white-space:nowrap;transition:transform .08s'; c.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" style="color:#ffb6e6">' + CBICO[k] + '</svg>' + CBK[k].n;
    c.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); cbPick(k); }); ring.appendChild(c); CBUI.chips.push(c); }
  CBUI.el = { wrap, b, ico: svg, lbl, x, ring }; document.body.appendChild(wrap); cbBtnLbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CBUI.down = true; CBUI.t0 = performance.now(); try { b.setPointerCapture(e.pointerId); } catch (er) {} clearTimeout(CBUI.ht); CBUI.ht = setTimeout(() => { if (CBUI.down) cbRing(true); }, 350); });
  b.addEventListener('pointermove', e => { if (!CBUI.ring) return; let best = -1, bd = 46; CBUI.chips.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (d < bd || (e.clientX < r.right && e.clientX > r.left && e.clientY > r.top && e.clientY < r.bottom)) { bd = d; best = i; } }); cbHover(best); });
  b.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); const held = performance.now() - CBUI.t0; CBUI.down = false; clearTimeout(CBUI.ht);
    if (CBUI.ring && CBUI.hovered >= 0) { cbPick(CBUI.chips[CBUI.hovered].dataset.k); return; } if (CBUI.ring && held > 350) { CBUI.ringT = 4; return; }   /* let go off a chip: the ring stays (tap a chip) */
    if (held <= 350) { if (CBX.mode === 'holo') cbPlace(); else { CBX.mode = 'holo'; cbRing(false); cbBtnLbl(); } } });
  b.addEventListener('pointercancel', () => { CBUI.down = false; clearTimeout(CBUI.ht); }); }
function cbRing(on) { const E = CBUI.el; if (!E) return; CBUI.ring = on; E.ring.style.display = on ? 'flex' : 'none'; if (on) { CBUI.ringT = 4; cbHover(CBX.kind === 'crawler' ? 1 : 0); try { sfxSet('ui', .3, 1.2, 1.25); } catch (e) {} } }
function cbHover(i) { CBUI.hovered = i; CBUI.chips.forEach((c, k) => { c.style.transform = k === i ? 'scale(1.12)' : ''; c.style.borderColor = k === i ? '#40ff90' : 'rgba(255,255,255,.5)'; }); }
function cbPick(k) { CBX.kind = k; CBX.mode = 'holo'; cbRing(false); cbBtnLbl(); try { sfxSet('ui', .35, 1.5, 1.55); } catch (e) {} }
// the PAD: D-LEFT (14) = the ring / its next chip (in the hologram: back to the ring); D-RIGHT (15) = pick / PLACE
function cbPad() { let gp = null; try { gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected); } catch (e) {} if (!gp) return; const L = !!(gp.buttons[14] && gp.buttons[14].pressed), R = !!(gp.buttons[15] && gp.buttons[15].pressed);
  if (L && !CBUI.pl) { if (CBUI.ring) cbHover((CBUI.hovered + 1) % CBUI.chips.length); else { CBX.mode = 'idle'; cbBtnLbl(); cbRing(true); } CBUI.ringT = 5; }
  if (R && !CBUI.pr) { if (CBUI.ring) cbPick(CBUI.chips[Math.max(0, CBUI.hovered)].dataset.k); else if (CBX.mode === 'holo') cbPlace(); else { CBX.mode = 'holo'; cbBtnLbl(); } }
  CBUI.pl = L; CBUI.pr = R; }
// ---- perf switches (ENEMIES & BOTS) + debug
function cbStat() { return { ms: +(CBX.ms || 0).toFixed(2), st: CP.st, hives: CBX.hives.map(H => [H.team, H.kind, H.st, Math.round(H.hp), H.q]), units: [0, 1].map(t => CBX.units.filter(U => U.team === t).map(U => U.kind[0]).join('')), kills: CBX.kills, lost: CBX.lost, mode: CBX.mode, kind: CBX.kind, fly: !!cbFly }; }
setTimeout(() => { if (window.JAX) window.JAX.cb = { CBX, CBK, CBU, stat: cbStat, add: (q, kind, t) => cbHiveAdd(q, kind, t), holo: k => { if (k) CBX.kind = k; CBX.mode = 'holo'; cbBtnLbl(); }, place: cbPlace, ring: on => cbRing(on !== false), aim: cbAim, pick: cbPick, reset: cbReset, hurt: (i, d) => cbHiveHurt(CBX.hives[i], d, 0), tile: q => { const T = cbTile(q); return { p: T.p.toArray(), n: T.F.n.toArray(), tx: T.F.tx.toArray() }; } };
  if (typeof perfStep !== 'function') return; const S = 'ENEMIES & BOTS';
  for (const [lbl, k, st, lo, hi] of [['BASE: BUILD TIME (s)', 'buildT', 1, 1, 15], ['BASE: SPAWN EVERY (s)', 'every', 1, 1, 30], ['BASE: UNITS PER HIVE', 'hiveCap', 1, 1, 8], ['BASE: UNITS PER TEAM', 'teamCap', 2, 2, 24], ['BASE: HIVE HP', 'hiveHp', 5, 5, 120], ['BASE: AI BUILDS EVERY (s)', 'aiEvery', 1, 3, 60], ['BASE: AI MAX HIVES', 'aiMax', 1, 0, 8]])
    try { perfStep(lbl, () => CBX[k], v => { CBX[k] = v; cbSave(); }, st, lo, hi, v => String(v), S); } catch (e) {}
  if (typeof perfRow === 'function') { const b = document.createElement('button'), l = () => b.textContent = 'BASE: GOD MODE (free builds): ' + (CBX.god ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CBX.god = !CBX.god; cbSave(); l(); if (CBUI.god) CBUI.god.style.display = CBX.god ? '' : 'none'; }); perfRow(S, b);
    const n = document.createElement('button'); n.textContent = 'CUBE BASE (?sb=cubebase)'; n.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); navGo('./index.html?sb=cubebase&go=1'); }); perfRow('MISC', n); } }, 0);
if (CBX.on) { try { CEN.count = 0; } catch (e) {} }   /* (no wild centipedes on the base cube: its crawlers are the hives') */
