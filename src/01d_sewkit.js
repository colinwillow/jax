// ================================================================ THE SEWER KIT (docs/SEWERS.md, Colin Dec 21: "start with the KIT PIECES ... build on the
// sewer sandbox, don't start a third one"). The pieces the whole under-city is put together from, built from the sewer section's own parts (01c: the
// beveled stone panels on the arch profile, the voussoir ribs + their neon line, the walkway tiles + curbs, the flowing water, the caged bulkhead lamps,
// the plug + drop + aimed pad, the lamp shader, the camera) and snapped to the CITY GRID: a TILE is 16 m, its centre at (16 i, 16 j) -- so every street
// line (x or z = 32 k - 16) and every chunk centre is a tile centre, and a street NODE is a tile with both i and j odd. Sides: N = -z, S = +z, E = +x, W = -x.
//   STRAIGHT  16 m of the 10 m arch (the 01c tunnel), along x or z: walkways both sides, the channel, two ribs, pipes, lamps of any kind
//   BEND / T / CROSS   a 12 x 12 m junction room (flat ceiling 10.5 m up, beams) with an ARCH MOUTH on each open side (2 m reveal to the tile edge);
//             the channel comes in from every mouth to a basin in the middle
//   SHAFT     a junction room with the manhole drop in its ceiling: the plug (one course of the block kit), the 13 m column, the aimed exit pad + chevrons
//   CHAMBER   2 x 2 tiles, 28 x 28 m inside, up to 8 mouths (two a side), 4 pillars, a basin, the mouths' channels running in to it
//   LEDGE     the arch with the water wall to wall and deep (to her chest), a ledge on brackets along one wall: the walkway over the water
//   GRATE     the arch with a barred grate in its crown up to the street: a cold shaft of street light down, a floor grate bridging the channel
//   WALLRUN   a junction room, in line, with a GALLERY 6 m up along one side: its flat faces (head-on from the walkway, and along) are the ladder-free way
//             up, marked with hazard stripes + up-chevrons (07b wall run: a run-up climbs ~9.7 m, a walk-in ~3.7 m)
//   LAMPS     warm = the people's (bulkhead, string lights, candle niche, work lamp, fungus); cyan = the machine's / the construct's (bulkhead, neon strip)
// An open side with nothing joined to it ends in a capped stub, so a piece also stands ON ITS OWN (the GALLERY, a row of single pieces).
// Every piece is logic-tagged for the blockout view (12y LOGIC.provide('sewer')): its kind + centre, the links between joined pieces, the wall-run faces;
// its holes + air boxes go in UG.holes / UG.air (drawn by the view's own 'underground' provider), its pads in SL.pads.
// COST: no draws of its own -- every piece goes into the sewer's 6 shared draws (01c's 3 instanced + 2 merged + 1 water; the same materials + programs),
// plus a kit pad on each live shaft. Lamps: the 12 nearest feed the sewer lamp shader (uniforms). ?sb=sewer only for now.
// Perf WORLD 1 / SEWERS: SEWER KIT: RUN, SEWER KIT: GALLERY (reload), SEWER KIT: GO TO (jumps her into each piece). Debug: JAX.sewkit.
var SEWK_READY = false;
const SEWK = { T: 16, run: true, gal: /[?&]kit=gallery\b/.test(location.search), light: true, tiles: new Map(), pieces: [], links: [], faces: [], water: [], holes: [], n: 0, goI: -1,
  W: 5, FL: -13, CHF: -13.8, WS: -13.32, SP: -7.5, R: 5, RC: -2.5, DEEP: -14.8, DWS: -13.5 };
for (const [k, d] of [['run', 'jax.sewkrun'], ['gal', 'jax.sewkgal'], ['light', 'jax.sewklight']]) try { const v = localStorage.getItem(d); if (v === '0') SEWK[k] = false; if (v === '1') SEWK[k] = true; } catch (e) {}
// the two layouts (tile i, j; open sides as letters). THE RUN starts under THE PLUS's east arm (open street above its shafts + grate) and comes back up
// under the south-going arm; the GALLERY is the same pieces each on its own, in a row far to the south (no street holes: lids, no plugs)
const SEWK_RUN = [
  ['shaft', 2, 0, 'E', { lamp: 'warm', name: 'run: drop in' }], ['straight', 3, 0, 'EW', { lamps: ['warm', 'warm'], name: 'run: first tunnel' }], ['grate', 4, 0, 'EW', { name: 'run: grate' }],
  ['room', 5, 0, 'EWS', { lamp: 'warm', name: 'run: T' }], ['ledge', 6, 0, 'EW', { lamps: ['warm', 'cyan'], name: 'run: ledge over the water' }], ['room', 7, 0, 'WS', { lamp: 'cyan', name: 'run: bend' }],
  ['straight', 7, 1, 'NS', { lamps: ['cyan', 'cyan'], extra: ['strip'], name: 'run: machine stretch' }], ['chamber', 7, 2, ['N0', 'W0', 'S1'], { lamp: 'cyan', name: 'run: chamber' }],
  ['wallrun', 5, 1, 'NS', { lamp: 'warm', name: 'run: wall-run' }], ['room', 5, 2, 'NSEW', { lamp: 'warm', name: 'run: cross' }],
  ['straight', 6, 2, 'EW', { lamps: ['warm', 'warm'], extra: ['string', 'candle', 'fungus'], name: 'run: the homey stretch' }], ['straight', 5, 3, 'NS', { lamps: ['cyan', 'warm'], extra: ['work'], name: 'run: dead end' }],
  ['straight', 4, 2, 'EW', { lamps: ['warm', 'cyan'] }], ['straight', 3, 2, 'EW', { lamps: ['cyan', 'warm'] }], ['straight', 2, 2, 'EW', { lamps: ['warm', 'cyan'] }], ['straight', 1, 2, 'EW', { lamps: ['cyan', 'cyan'] }],
  ['shaft', 0, 2, 'E', { lamp: 'warm', name: 'run: way up' }]];
const SEWK_GAL = [['straight', -10, 10, 'NS', { lamps: ['warm', 'cyan'], name: 'kit: straight' }], ['room', -8, 10, 'NE', { lamp: 'warm', name: 'kit: bend' }],
  ['room', -6, 10, 'NEW', { lamp: 'warm', name: 'kit: T' }], ['room', -4, 10, 'NESW', { lamp: 'warm', name: 'kit: cross' }], ['shaft', -2, 10, 'N', { lamp: 'warm', lone: 1, name: 'kit: drop shaft' }],
  ['chamber', 0, 10, ['N0', 'N1', 'E0', 'S1', 'W0'], { lamp: 'cyan', name: 'kit: chamber' }], ['ledge', 3, 10, 'NS', { lamps: ['warm', 'cyan'], name: 'kit: ledge over the water' }],
  ['grate', 5, 10, 'NS', { lone: 1, name: 'kit: grate' }], ['wallrun', 7, 10, 'NS', { lamp: 'warm', name: 'kit: wall-run face' }],
  ['straight', 9, 10, 'NS', { lamps: ['warm', 'cyan'], extra: ['string', 'candle', 'fungus', 'strip', 'work'], name: 'kit: lamps (warm + cyan)' }]];
// ---- the transform of one piece: a quarter-turn rotation r about Y + its centre (ox, oz); local frames: an arch runs along local z, a room's canonical side is N
const _swkQ = new THREE.Quaternion(), _swkQ2 = new THREE.Quaternion(), _swkE = new THREE.Euler(), _swkY = new THREE.Vector3(0, 1, 0), _swkM = new THREE.Matrix4();
function skCtx(L, ox, oz, r) { return { L, ox, oz, r: ((r % 4) + 4) % 4, th: (((r % 4) + 4) % 4) * Math.PI / 2 }; }
const skTurn = (c, dr) => skCtx(c.L, c.ox, c.oz, c.r + dr);
function skP(c, x, z) { const s = Math.sin(c.th), k = Math.cos(c.th); return [c.ox + x * k + z * s, c.oz - x * s + z * k]; }   /* local (x, z) -> world (three's Ry) */
function skInst(c, list, [x, y, z, rx, ry, rz, sx, sy, sz, col]) { const [wx, wz] = skP(c, x, z); _swkE.set(rx, ry, rz); _swkQ.setFromEuler(_swkE); _swkQ2.setFromAxisAngle(_swkY, c.th).multiply(_swkQ);
  _swkE.setFromQuaternion(_swkQ2, 'XYZ'); list.push([wx, y, wz, _swkE.x, _swkE.y, _swkE.z, sx, sy, sz, col]); }
function skGeo(c, list, geo, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, mul = 1) { const q = sewGeo(geo, col, x, y, z, rx, ry, rz, sx, sy, sz, mul);
  q.applyMatrix4(_swkM.makeRotationY(c.th).setPosition(c.ox, 0, c.oz)); list.push(q); }
function skBox(c, x0, x1, y0, y1, z0, z1, surf = 'concrete') { const [ax, az] = skP(c, x0, z0), [bx, bz] = skP(c, x1, z1);
  const st = { min: new THREE.Vector3(Math.min(ax, bx), y0, Math.min(az, bz)), max: new THREE.Vector3(Math.max(ax, bx), y1, Math.max(az, bz)), m: null, ug: 1, sew: 1, surf }; STATIC.push(st); c.L.st.push(st); }
function skAir(c, x0, x1, y0, y1, z0, z1) { const [ax, az] = skP(c, x0, z0), [bx, bz] = skP(c, x1, z1); UG.air.push({ b: [Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz)], ch: null, keep: 1 }); }
function skLamp(c, x, y, z, hex, rad, I, fl = 0) { const [wx, wz] = skP(c, x, z), col = new THREE.Color(hex); SEW.lamps.push({ p: new THREE.Vector3(wx, y, wz), c: [col.r * I, col.g * I, col.b * I], r: rad, fl, ph: Math.random() * 9, hex, kit: 1 }); }
const skB = () => new THREE.BoxGeometry(1, 1, 1);
let _swkA = 7741; const skR = () => { _swkA = (_swkA + 0x6D2B79F5) | 0; let t = Math.imul(_swkA ^ (_swkA >>> 15), 1 | _swkA); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const skStone = () => { const r = skR(); return r < .06 ? 0x3d4a44 : r < .1 ? 0x5a3f52 : [0x534c5e, 0x4b4556, 0x5b5363, 0x463f4f][Math.floor(skR() * 4)]; };
const skTileC = () => [0x3a3541, 0x403a47, 0x36313d, 0x433c48][Math.floor(skR() * 4)];
// ---- LAMPS (local: x on the wall side, y, z along). warm = the people; cyan = the machine
const SKLMP = { warm: { body: 0xffb35a, light: 0xffa050 }, cyan: { body: 0x40e8ff, light: 0x30c8ff } };
function skBulk(c, side, y, z, kind) { const K = SKLMP[kind] || SKLMP.warm, lx = side * (SEWK.W - .35);   /* the caged bulkhead (01c), warm or cyan */
  skGeo(c, c.L.props, cbox(.28, .5, .34, .06), 0x2a2830, lx, y, z); skGeo(c, c.L.glow, skB(), K.body, lx - side * .15, y, z, 0, 0, 0, .04, .34, .22, 3);
  for (const dy of [-.18, 0, .18]) skGeo(c, c.L.props, skB(), 0x14131a, lx - side * .19, y + dy, z, 0, 0, 0, .03, .03, .3);
  skLamp(c, lx - side * 1.2, y, z, K.light, 12, kind === 'cyan' ? 2.2 : 2.4); }
function skExtra(c, kind, side, z, y0 = SEWK.FL) { const x = side * (SEWK.W - .45), FL = y0;
  if (kind === 'candle') { skGeo(c, c.L.props, cbox(.7, .9, 1.4, .06), 0x2b2a31, x, FL + .5, z); for (let i = 0; i < 4; i++) { const cz = z - .45 + i * .3, h = .12 + skR() * .14;
      skGeo(c, c.L.props, skB(), 0xe9dcc0, x - side * .05, FL + .95 + h / 2, cz, 0, 0, 0, .07, h, .07); skGeo(c, c.L.glow, new THREE.OctahedronGeometry(.045, 0), 0xffb050, x - side * .05, FL + 1.02 + h, cz, 0, 0, 0, 1, 1.6, 1, 3); }
    skLamp(c, x - side * .8, FL + 1.3, z, 0xff9a40, 5, 1.2, 1); }
  else if (kind === 'fungus') { for (let i = 0; i < 9; i++) skGeo(c, c.L.glow, new THREE.SphereGeometry(.07 + skR() * .08, 6, 4), skR() < .5 ? 0xff4ad0 : 0x7a5aff, x + side * .25, FL + .3 + skR() * 2.2, z - 1 + skR() * 2, 0, 0, 0, 1, .6, 1, 2);
    skLamp(c, x - side * .9, FL + 1.4, z, 0xc040ff, 5.5, 1.1); }
  else if (kind === 'string') { const n = 12; for (let i = 0; i < n; i++) { const cz = z - 3 + i * .5, y = SEWK.SP - .2 - Math.sin(i / (n - 1) * Math.PI) * .7;
      skGeo(c, c.L.glow, new THREE.OctahedronGeometry(.06, 0), [0xffb060, 0xff6a9a, 0xffe080][i % 3], x, y, cz, 0, 0, 0, 1, 1.4, 1, 3); }
    skGeo(c, c.L.props, new THREE.CylinderGeometry(.008, .008, 6, 3, 1, true), 0x151418, x, SEWK.SP - .45, z, Math.PI / 2, 0, 0); skLamp(c, x - side * .9, SEWK.SP - 1, z, 0xffa060, 7, 1.1); }
  else if (kind === 'strip') { const xs = side * (SEWK.W - .06);   /* the machine's neon tube along the wall + its sensor eyes */
    skGeo(c, c.L.glow, skB(), 0x35e6ff, xs, FL + 1.25, z, 0, 0, 0, .04, .07, 6, 2.4); skGeo(c, c.L.props, skB(), 0x1c1b22, xs + side * .02, FL + 1.25, z, 0, 0, 0, .05, .18, 6.2);
    for (const dz of [-2.4, 0, 2.4]) { skGeo(c, c.L.props, cbox(.12, .26, .26, .04), 0x1c1b22, xs, FL + 2.2, z + dz); skGeo(c, c.L.glow, skB(), 0x50f0ff, xs - side * .07, FL + 2.2, z + dz, 0, 0, 0, .02, .09, .09, 3); }
    for (const dz of [-2, 2]) skLamp(c, xs - side * .8, FL + 1.3, z + dz, 0x30c8ff, 6, .9); }
  else if (kind === 'work') { const wx = side * (SEWK.W - 1.4);   /* a tripod work lamp on the walkway, aimed at the wall */
    for (let i = 0; i < 3; i++) { const a = i * 2.1; skGeo(c, c.L.props, new THREE.CylinderGeometry(.02, .02, 1.7, 4), 0x2a2830, wx + Math.cos(a) * .3, FL + .8, z + Math.sin(a) * .3, Math.sin(a) * .2, 0, -Math.cos(a) * .2); }
    skGeo(c, c.L.props, cbox(.36, .3, .26, .05), 0x3a3744, wx, FL + 1.7, z); skGeo(c, c.L.glow, skB(), 0xffd080, wx + side * .14, FL + 1.7, z, 0, 0, 0, .02, .22, .18, 3);
    skLamp(c, wx + side * .9, FL + 1.6, z, 0xffc070, 7, 1.4); } }
// ---- THE ARCH (local: along z, z0..z1): shell panels in a running bond, ribs, walkways + curbs + channel (or the deep water + ledge), pipes, collision + air
const skProf = s => { const { W, FL, SP, R } = SEWK, wallH = SP - FL, arcL = Math.PI * R; if (s < wallH) return [-W, FL + s, Math.PI];
  if (s < wallH + arcL) { const f = Math.PI - (s - wallH) / R; return [Math.cos(f) * R, SP + Math.sin(f) * R, f]; } return [W, SP - (s - wallH - arcL), 0]; };
const SKLTOT = () => (SEWK.SP - SEWK.FL) * 2 + Math.PI * SEWK.R;
function skArchShell(c, z0, z1, hole) { const PP = 1.9, Lt = SKLTOT(); let zs = z0, ring = 0;   /* rings of 4 m (a short last one); a hole [hz0, hz1] gets its own ring, its crown left open */
  const cuts = [z0]; for (let z = z0 + 4; z < z1 - .5; z += 4) cuts.push(z); cuts.push(z1);
  let cs = cuts; if (hole) { cs = [...new Set([...cuts.filter(z => z <= hole[0] - .5 || z >= hole[1] + .5), hole[0], hole[1]])].sort((a, b) => a - b); }
  for (let k = 0; k < cs.length - 1; k++) { const a0 = cs[k], a1 = cs[k + 1], L = a1 - a0; if (L < .05) continue; const off = ring++ % 2 ? PP / 2 : 0, inHole = hole && a0 >= hole[0] - 1e-3 && a1 <= hole[1] + 1e-3;
    for (let s0 = -off; s0 < Lt - 1e-6; s0 += PP) { const a = Math.max(0, s0), b = Math.min(Lt, s0 + PP); if (b - a < .2) continue; const [x, y, f] = skProf((a + b) / 2), rr = .14;
      if (inHole && Math.abs(x) < 1.6 && y > SEWK.SP) continue;
      skInst(c, c.L.panels, [x + Math.cos(f) * rr, y + Math.sin(f) * rr, (a0 + a1) / 2, 0, 0, f, 1, (b - a) / 1.86 * .985, L / 4, skStone()]); } } }
function skRib(c, z, neon) { const Lt = SKLTOT(); for (let s = .7; s < Lt; s += 1.4) { const [x, y, f] = skProf(s), cx = Math.cos(f), cy = Math.sin(f);
    skInst(c, c.L.trim, [x - cx * .12, y - cy * .12, z, 0, 0, f, .55, 1.32, .9, 0x2c2933]);
    if (s > 1.2 && s < Lt - 1.2) skGeo(c, c.L.glow, skB(), neon, x - cx * .41, y - cy * .41, z, 0, 0, f, .03, 1, .09, 2.2); } }
function skArchFloor(c, z0, z1, deep) { const { FL, W } = SEWK;
  if (deep) { const g = new THREE.PlaneGeometry(2 * W, z1 - z0); g.rotateX(-Math.PI / 2); g.translate(0, SEWK.DWS, (z0 + z1) / 2); g.applyMatrix4(_swkM.makeRotationY(c.th).setPosition(c.ox, 0, c.oz)); SEWK.water.push(g);
    for (let z = z0; z < z1 - 1e-6; z += 2) { skInst(c, c.L.blocks, [4, FL - .2, z + 1, 0, 0, 0, 2, .4, 1.96, skTileC()]); skGeo(c, c.L.props, skB(), 0x2c2933, 3.1, FL - .25, z + 1, 0, 0, 0, .2, .5, 2); }   /* the ledge slab + its lip */
    for (let z = z0 + 1; z < z1; z += 2.5) { skGeo(c, c.L.props, skB(), 0x2a2830, 3.6, FL - .9, z, 0, 0, .7, .14, 1.4, .14); }   /* the brackets under it */
    skGeo(c, c.L.props, new THREE.CylinderGeometry(.35, .35, z1 - z0, 12, 1, true), 0x3b3744, -W + .5, SEWK.DWS + .25, (z0 + z1) / 2, Math.PI / 2, 0, 0);   /* the fat pipe along the far wall, just above the water */
    skBox(c, -W, W, -15.8, SEWK.DEEP, z0, z1, 'water'); skBox(c, 3, W, FL - .4, FL, z0, z1); return; }
  for (let z = z0; z < z1 - 1e-6; z += 4) { const L = Math.min(4, z1 - z); for (const x of [-4.25, -2.85, 2.85, 4.25]) skInst(c, c.L.blocks, [x, FL - .1, z + L / 2, 0, 0, 0, (Math.abs(x) > 3.5 ? 1.5 : 1.3) * .97, .2, L * .97, skTileC()]);
    for (const s of [-1, 1]) skInst(c, c.L.blocks, [s * 2.14, FL + .06, z + L / 2, 0, 0, 0, .3, .42, L * .99, 0x5d5566]); }
  const g = new THREE.PlaneGeometry(4, z1 - z0); g.rotateX(-Math.PI / 2); g.translate(0, SEWK.WS, (z0 + z1) / 2); g.applyMatrix4(_swkM.makeRotationY(c.th).setPosition(c.ox, 0, c.oz)); SEWK.water.push(g);
  skBox(c, -W, -2, -14, FL, z0, z1); skBox(c, 2, W, -14, FL, z0, z1); skBox(c, -2, 2, -14.6, SEWK.CHF, z0, z1, 'water'); }
function skArchCollide(c, z0, z1, hole) { const { W, SP, R } = SEWK; skBox(c, -W - 1, -W, -16, 0, z0, z1); skBox(c, W, W + 1, -16, 0, z0, z1);
  const seg = (fn) => { if (!hole) return fn(z0, z1, null); fn(z0, hole[0], null); fn(hole[1], z1, null); fn(hole[0], hole[1], 1); };
  seg((a, b, h) => { for (let i = 0; i < 5; i++) { const y0 = SP + i, hw = Math.sqrt(Math.max(0, R * R - (i + 1) * (i + 1)));
      if (h && hw < 1.5) { skBox(c, -W, -1.5, y0, y0 + 1, a, b); skBox(c, 1.5, W, y0, y0 + 1, a, b); } else { skBox(c, -W, -hw, y0, y0 + 1, a, b); skBox(c, hw, W, y0, y0 + 1, a, b); } }
    if (h) { skBox(c, -W, -1.5, SP + R, 0, a, b); skBox(c, 1.5, W, SP + R, 0, a, b); } else skBox(c, -W, W, SP + R, 0, a, b); });
  skAir(c, -W, W, -15.3, SP + R, z0, z1); }
function skPipes(c, z0, z1) { const { W, SP } = SEWK; for (const s of [-1, 1]) for (const [y, r, col] of [[SP - .6, .18, 0x3b3744], [SP - 1.05, .1, 0x5a3a2a]]) skGeo(c, c.L.props, new THREE.CylinderGeometry(r, r, z1 - z0, 10, 1, true), col, s * (W - .3 - r), y, (z0 + z1) / 2, Math.PI / 2, 0, 0); }
// a cap: the end wall of a stub nobody joins (local, at z = zc, facing -z into the tunnel when dir = 1)
function skCap(c, zc, dir) { const { W, FL, RC } = SEWK; for (let x = -W + 1; x < W; x += 2) for (let y = FL; y < RC; y += 1.9) skInst(c, c.L.panels, [x, y + .95, zc + dir * .14, 0, -dir * Math.PI / 2, 0, 1, 1.86 / 1.86 * .985, 2 / 3.9 * .985, skStone()]);
  skBox(c, -W - 1, W + 1, -16, 0, dir > 0 ? zc : zc - 1, dir > 0 ? zc + 1 : zc); }
// ---- THE ROOM (h = the inner half-size: 6 a junction, 14 the chamber): mouths, a floor raster (2 m cells: floor / water / solid), walls, ceiling, lamps
// mouths: [{ s: 0 N | 1 W | 2 S | 3 E (the turn from the canonical north side), v: the offset along that wall, joined }]
function skRoom(c, h, mouths, o = {}) { const { W, FL, RC, CHF } = SEWK, d = 2, n = h, cells = [];
  const toCan = (x, z, s) => { const th = -s * Math.PI / 2, sn = Math.sin(th), k = Math.cos(th); return [x * k + z * sn, -x * sn + z * k]; };
  const B = o.basin ?? (h > 8 ? 4 : 2), chLen = h > 8 ? 6 : h;
  for (let iz = 0; iz < h; iz++) for (let ix = 0; ix < h; ix++) { const x = -h + 1 + ix * 2, z = -h + 1 + iz * 2; let t = 0;   /* 0 floor, 1 water, 2 solid (the gallery) */
    if (o.water !== false) { if (Math.abs(x) < B && Math.abs(z) < B) t = 1; for (const M of mouths) { const [cx, cz] = toCan(x, z, M.s); if (Math.abs(cx - M.v) < 2 && cz < -h + chLen) t = 1; } }
    if (o.gallery && x > 2) t = 2; cells.push(t); }
  const at = (ix, iz) => ix < 0 || iz < 0 || ix >= h || iz >= h ? -1 : cells[iz * h + ix];
  for (let iz = 0; iz < h; iz++) { let ix = 0; while (ix < h) { const t = at(ix, iz); let e = ix; while (e + 1 < h && at(e + 1, iz) === t) e++; const x0 = -h + ix * 2, x1 = -h + (e + 1) * 2, z0 = -h + iz * 2, z1 = z0 + 2;
      if (t === 0) skBox(c, x0, x1, -14, FL, z0, z1); else if (t === 1) { skBox(c, x0, x1, -14.6, CHF, z0, z1, 'water'); const g = new THREE.PlaneGeometry(x1 - x0, 2); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, SEWK.WS, (z0 + z1) / 2); g.applyMatrix4(_swkM.makeRotationY(c.th).setPosition(c.ox, 0, c.oz)); SEWK.water.push(g); }
      ix = e + 1; } }
  for (let iz = 0; iz < h; iz++) for (let ix = 0; ix < h; ix++) { const t = at(ix, iz), x = -h + 1 + ix * 2, z = -h + 1 + iz * 2;
    if (t === 0) skInst(c, c.L.blocks, [x, FL - .1, z, 0, 0, 0, 1.94, .2, 1.94, skTileC()]);
    if (t === 1) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(ix + dx, iz + dz) === 0) skInst(c, c.L.blocks, [x + dx * .86, FL + .06, z + dz * .86, 0, 0, 0, dx ? .3 : 2, .42, dz ? .3 : 2, 0x5d5566]); }
  // the walls: per side, panels on the spans between mouths, the lintel over each mouth, its 2 m reveal of arch (+ a cap when nothing joins it), collision
  for (let s = 0; s < 4; s++) { const sc = skTurn(c, s), ms = mouths.filter(M => M.s === s).sort((a, b) => a.v - b.v), spans = []; let x = -h;
    for (const M of ms) { if (M.v - W > x + .01) spans.push([x, M.v - W]); x = M.v + W; } if (h > x + .01) spans.push([x, h]);
    for (const [a, b] of spans) { const L = b - a, nn = Math.max(1, Math.round(L / 3.6)), m = Math.max(1, Math.round((RC - FL) / 1.9));
      for (let i = 0; i < nn; i++) for (let j = 0; j < m; j++) skInst(sc, sc.L.panels, [a + (i + .5) * L / nn, FL + (j + .5) * (RC - FL) / m, -h - .14, 0, Math.PI / 2, 0, 1, (RC - FL) / m / 1.86 * .985, L / nn / 3.9 * .985, skStone()]);
      skBox(sc, a, b, -16, 0, -h - d, -h); }
    skBox(sc, -h - 1, -h, -16, 0, -h - d, -h); skBox(sc, h, h + 1, -16, 0, -h - d, -h);   /* the corners */
    for (const M of ms) { const k = skCtx(sc.L, ...skP(sc, M.v, 0), sc.r);
      for (let xx = -W + .5; xx < W; xx += 1) { const top = SEWK.SP + Math.sqrt(Math.max(0, SEWK.R * SEWK.R - xx * xx)); if (RC > top + .2) skInst(k, k.L.blocks, [xx, (top + RC) / 2, -h - .15, 0, 0, 0, .98, RC - top, .3, 0x4b4556]); }
      skArchShell(k, -h - d, -h); skArchFloor(k, -h - d, -h); skArchCollide(k, -h - d, -h); skRib(k, -h - d + .5, (s + (M.v > 0 ? 1 : 0)) % 2 ? 0xff3ab0 : 0x35e6ff);
      if (!M.joined) skCap(k, -h - d, -1); } }
  // the ceiling: panels facing down (a hole cut), beams; the mass to the street
  const hole = o.hole ? 1.5 : 0, ceilR = (x0, x1, z0, z1) => { const nx = Math.max(1, Math.round((x1 - x0) / 3.5)), nz = Math.max(1, Math.round((z1 - z0) / 3.5)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) skInst(c, c.L.panels, [x0 + (i + .5) * sx, RC + .14, z0 + (j + .5) * sz, 0, 0, Math.PI / 2, 1, sx / 1.86 * .985, sz / 3.9 * .985, skStone()]); };
  if (hole) { ceilR(-h, -hole, -h, h); ceilR(hole, h, -h, h); ceilR(-hole, hole, -h, -hole); ceilR(-hole, hole, hole, h); } else ceilR(-h, h, -h, h);
  for (let z = -h + 3; z < h; z += 5) skInst(c, c.L.trim, [0, RC - .25, z, 0, 0, 0, 2 * h, .5, .6, 0x2c2933]);
  if (hole) { skBox(c, -h - 1, h + 1, RC, 0, -h - 1, -hole); skBox(c, -h - 1, h + 1, RC, 0, hole, h + 1); skBox(c, -h - 1, -hole, RC, 0, -hole, hole); skBox(c, hole, h + 1, RC, 0, -hole, hole); }
  else skBox(c, -h - 1, h + 1, RC, 0, -h - 1, h + 1);
  skAir(c, -h, h, -15.3, RC, -h, h);
  // lamps: a bulkhead on each wall near a corner, the room's kind
  const kind = o.lamp || 'warm'; for (let s = 0; s < 4; s++) { const sc = skTurn(c, s); skBulk(skCtx(sc.L, ...skP(sc, h - 2.2, -h + SEWK.W), sc.r + 1), 1, FL + 4.6, 0, kind); }
  // pillars (the chamber)
  if (h > 8) for (const [px, pz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) { for (let y = FL; y < RC - .1; y += 1.75) skInst(c, c.L.trim, [px, y + .85, pz, 0, 0, 0, 1.6, 1.68, 1.6, y < FL + 1 ? 0x3d3946 : 0x4a4453]);
    for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) skGeo(c, c.L.glow, skB(), kind === 'cyan' ? 0x35e6ff : 0xff3ab0, px + ox * .81, FL + 3, pz + oz * .81, 0, 0, 0, ox ? .02 : 1.5, .06, oz ? .02 : 1.5, 2.2);   /* a thin neon line round the pillar's faces (not a plate) */ skBox(c, px - .8, px + .8, FL, RC, pz - .8, pz + .8); skLamp(c, px * .55, FL + 4, pz * .55, kind === 'cyan' ? 0x30c8ff : 0xff5ab8, 10, .6); } }   /* (well off the pillar: a lamp close to a face paints a hard disc on it) */
// the manhole over a room's centre: the plug (or a lid in the gallery), the column lining, the hazard frame, the exit pad + chevrons
function skShaft(c, o) { const { FL, RC } = SEWK, [hx, hz] = skP(c, 0, 0);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let y = RC; y < -.1; y += 1.2) skInst(c, c.L.panels, [nx * 1.64, y + .6, nz * 1.64, 0, Math.atan2(nx, nz) - Math.PI / 2, 0, 1, .63, .75, 0x46404f]);
    skInst(c, c.L.trim, [nx * 1.62, RC - .15, nz * 1.62, 0, 0, 0, nx ? .3 : 3.5, .3, nz ? .3 : 3.5, 0xd9a01e]); }
  skAir(c, -1.5, 1.5, RC - .01, .01, -1.5, 1.5);
  if (o.lone) { skInst(c, c.L.trim, [0, -.35, 0, 0, 0, 0, 3.2, .1, 3.2, 0x1a1820]); return; }
  const H = { x0: hx - 1.5, z0: hz - 1.5, x1: hx + 1.5, z1: hz + 1.5, x: hx, z: hz, ch: null, keep: 1, kit: 1 }; UG.holes.push(H); SEWK.holes.push(H);
  { const sid = nextSid++; ANCHSID.add(sid); const I0 = Math.round(H.x0 / CELL), I1 = Math.round(H.x1 / CELL), K0 = Math.round(H.z0 / CELL), K1 = Math.round(H.z1 / CELL);
    for (let i = I0; i < I1; i++) for (let k = K0; k < K1; k++) { const rim = i === I0 || k === K0 || i === I1 - 1 || k === K1 - 1, fam = rim ? 'pj3' : 'pj7'; addCell(i, 0, k, FAMCOL[fam] ?? 0x56525e, sid, fam); } cellsDirty(); }
  // the pad: .9 m off the column's centre toward the room's back (local +z), aimed up and out over the far rim onto the street
  const [px, pz] = skP(c, 0, .9), [tx, tz] = skP(c, 0, -3.6); hubPad(px, FL, pz, [tx, .2, tz]); const pd = SL.pads[SL.pads.length - 1]; SEW.pads.push(pd);
  const pg = SL.hubPads && SL.hubPads[SL.hubPads.length - 1]; if (pg) pg.name = 'sewer pad';
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = 1.6; for (const dd of [-1, 1]) skGeo(c, c.L.glow, new THREE.BoxGeometry(.5, .02, .07), 0xffc21a, Math.sin(a) * r + Math.sin(a + dd * 2.3) * .18, FL + .02, .9 + Math.cos(a) * r + Math.cos(a + dd * 2.3) * .18, 0, a + dd * .8, 0, 1, 1, 1, 2.4); }
  const k = skTurn(c, 2); for (let q = 0; q < 6; q++) for (const dd of [-1, 1]) skGeo(k, k.L.glow, new THREE.BoxGeometry(.55, .08, .03), 0xffc21a, dd * .2, FL + 2 + q * 1.6, -5.97, 0, 0, dd * -.7, 1, 1, 1, 2.4);   /* UP chevrons on the back wall */
  return H; }
// the grate in an arch's crown: bars at the street (stand on them), the column, a cold light down, a floor grate across the channel
function skGrate(c, o) { const { FL } = SEWK, [hx, hz] = skP(c, 0, 0);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let y = SEWK.SP + SEWK.R - .4; y < -.1; y += 1.2) skInst(c, c.L.panels, [nx * 1.64, y + .6, nz * 1.64, 0, Math.atan2(nx, nz) - Math.PI / 2, 0, 1, .63, .75, 0x46404f]);
  for (let i = -5; i <= 5; i++) skGeo(c, c.L.props, skB(), 0x3a3842, i * .28, -.06, 0, 0, 0, 0, .07, .12, 3.1); skGeo(c, c.L.props, skB(), 0x3a3842, 0, -.08, 0, 0, 0, 0, 3.1, .08, .1);
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) skInst(c, c.L.trim, [nx * 1.62, -.1, nz * 1.62, 0, 0, 0, nx ? .25 : 3.5, .2, nz ? .25 : 3.5, 0xd9a01e]);
  skBox(c, -1.5, 1.5, -.15, 0, -1.5, 1.5, 'metal'); skAir(c, -1.5, 1.5, SEWK.SP + SEWK.R - .6, -.15, -1.5, 1.5);
  if (!o.lone) { const H = { x0: hx - 1.5, z0: hz - 1.5, x1: hx + 1.5, z1: hz + 1.5, x: hx, z: hz, ch: null, keep: 1, kit: 1, grate: 1 }; UG.holes.push(H); SEWK.holes.push(H); }
  else skInst(c, c.L.trim, [0, .02, 0, 0, 0, 0, 3.2, .04, 3.2, 0x1a1820]);
  for (let i = -6; i <= 6; i++) skGeo(c, c.L.props, skB(), 0x3a3842, 0, FL - .04, i * .24, 0, 0, 0, 4.2, .07, .06); for (const s of [-1, 1]) skGeo(c, c.L.props, skB(), 0x2c2933, s * 2.05, FL - .05, 0, 0, 0, 0, .1, .1, 3.2);
  skBox(c, -2, 2, FL - .12, FL, -1.5, 1.5, 'metal');
  skLamp(c, 0, -4.2, 0, 0xb8c4ff, 13, 1.9); skLamp(c, 0, FL + 1.2, 0, 0x8a9cff, 6, .7); }
// the wall-run gallery along a room's local +x side (x 2..6, top FL + 6), through the reveals to the tile edges: faces marked, a stash + a candle on top
function skGallery(c) { const { FL, RC } = SEWK, top = FL + 6;
  skBox(c, 2, 6, -14, top, -8, 8);
  for (let z = -8; z < 8 - 1e-6; z += 2) { skInst(c, c.L.blocks, [4, top - .1, z + 1, 0, 0, 0, 3.94, .2, 1.94, skTileC()]); for (let y = FL; y < top - .1; y += 2) skInst(c, c.L.panels, [2 + .14, y + 1, z + 1, 0, 0, 0, 1, 1.98 / 1.86 * .985, 2 / 3.9 * .985, skStone()]); }
  for (const zf of [-8, 8]) for (let x = 2; x < 5; x += 1.5) for (let y = FL; y < top - .1; y += 2) skInst(c, c.L.panels, [x + .75, y + 1, zf - Math.sign(zf) * .14, 0, Math.sign(zf) * Math.PI / 2, 0, 1, 1.98 / 1.86 * .985, 1.5 / 3.9 * .985, skStone()]);
  for (let z = -8; z < 8; z += .8) skInst(c, c.L.trim, [2.06, top - .12, z + .4, 0, 0, 0, .14, .24, .78, Math.round((z + 8) / .8) % 2 ? 0x16151a : 0xd9a01e]);   /* the hazard lip */
  for (const zf of [-8, 8]) for (let x = 2; x < 5; x += .8) skInst(c, c.L.trim, [x + .4, top - .12, zf - Math.sign(zf) * .06, 0, 0, 0, .78, .24, .14, Math.round((x - 2) / .8) % 2 ? 0x16151a : 0xd9a01e]);
  for (let q = 0; q < 3; q++) for (const dd of [-1, 1]) { skGeo(c, c.L.glow, new THREE.BoxGeometry(.03, .08, .55), 0xffc21a, 1.97, FL + 1.4 + q * 1.5, dd * .2 + 0, dd * .7, 0, 0, 1, 1, 1, 2.4);
    for (const zf of [-8, 8]) skGeo(c, c.L.glow, new THREE.BoxGeometry(.55, .08, .03), 0xffc21a, 3.5 + dd * .2, FL + 1.4 + q * 1.5, zf - Math.sign(zf) * .02, 0, 0, dd * -.7, 1, 1, 1, 2.4); }
  skGeo(c, c.L.props, cbox(.9, .9, .9, .05), 0x8a6a3a, 4.5, top + .45, 2.5, 0, .3, 0); skGeo(c, c.L.props, cbox(.7, .7, .7, .05), 0x7a5a32, 4.2, top + .35, 3.6, 0, -.2, 0);
  skExtra(c, 'candle', 1, -2.5, top); for (const zf of [-8, 8]) { const [ax, az] = skP(c, 2, zf), [bx, bz] = skP(c, 6, zf); SEWK.faces.push({ k: 'wallrun', min: [Math.min(ax, bx), FL, Math.min(az, bz)], max: [Math.max(ax, bx), top, Math.max(az, bz)] }); }
  { const [ax, az] = skP(c, 2, -6), [bx, bz] = skP(c, 2, 6); SEWK.faces.push({ k: 'wallrun', min: [Math.min(ax, bx), FL, Math.min(az, bz)], max: [Math.max(ax, bx), top, Math.max(az, bz)] }); } }
// ---- ONE PIECE from a layout row
const SKSIDE = { N: 0, W: 1, S: 2, E: 3 }, SKDIR = [[0, -1], [-1, 0], [0, 1], [1, 0]];   /* side -> the neighbour tile's (di, dj) */
function skPiece(L, kind, i, j, open, o, occ) { const T = SEWK.T, { FL } = SEWK, lone = !!o.lone;
  const joined = (s, ti = i, tj = j) => { const [di, dj] = SKDIR[s]; return occ.has((ti + di) + ',' + (tj + dj)); };
  const P = { kind, i, j, name: o.name || (kind + ' ' + i + ',' + j), cx: i * T, cz: j * T, tiles: [], conn: [] }; SEWK.pieces.push(P);
  if (kind === 'straight' || kind === 'ledge' || kind === 'grate') { const ax = /[NS]/.test(open) ? 'z' : 'x', c = skCtx(L, i * T, j * T, ax === 'z' ? 0 : 1);
    const hole = kind === 'grate' ? [-1.5, 1.5] : null; skArchShell(c, -8, 8, hole); skArchFloor(c, -8, 8, kind === 'ledge'); skArchCollide(c, -8, 8, hole); skPipes(c, -8, 8);
    const lamps = o.lamps || ['warm', 'warm']; skRib(c, -4, 0x35e6ff); skRib(c, 4, 0xff3ab0); skBulk(c, 1, SEWK.SP - 1.4, -4.55, lamps[0]); skBulk(c, -1, SEWK.SP - 1.4, 3.45, lamps[1] || lamps[0]);
    (o.extra || []).forEach((e, q) => skExtra(c, e, q % 2 ? 1 : -1, -5 + q * 2.6));
    if (kind === 'grate') skGrate(c, o);
    // the ends: a side nobody joins is capped (r 0: local -z = N; r 1: local -z = W)
    const sA = ax === 'z' ? 0 : 1, sB = ax === 'z' ? 2 : 3; if (!joined(sA)) skCap(c, -8, -1); if (!joined(sB)) skCap(c, 8, 1);
    for (const s of [sA, sB]) P.conn.push([i, j, s]);
    P.tiles.push({ i, j, t: 'arch', c, deep: kind === 'ledge', hole, capA: !joined(sA), capB: !joined(sB) }); }
  else if (kind === 'room' || kind === 'shaft' || kind === 'wallrun') { const c = skCtx(L, i * T, j * T, 0), sides = [...open].map(ch => SKSIDE[ch]);
    const ms = sides.map(s => ({ s, v: 0, joined: !lone && joined(s) })), gal = kind === 'wallrun';
    skRoom(c, 6, ms, { lamp: o.lamp, water: kind === 'shaft' ? false : undefined, hole: kind === 'shaft', gallery: gal, basin: gal ? 0 : undefined });
    if (kind === 'shaft') { const back = [2, 3, 0, 1].find(s => !sides.includes(s)) ?? 2; skShaft(skTurn(c, back), o); }
    if (gal) skGallery(c);
    for (const s of sides) P.conn.push([i, j, s]);
    P.tiles.push({ i, j, t: 'room', c, h: 6, ms, hole: kind === 'shaft', gal }); }
  else if (kind === 'chamber') { const c = skCtx(L, (i + .5) * T, (j + .5) * T, 0), ms = open.map(m => { const s = SKSIDE[m[0]], q = +m[1], v = q ? 8 : -8;
      // which tile the mouth leaves from, and its neighbour
      const [ti, tj] = s === 0 ? [i + q, j] : s === 2 ? [i + q, j + 1] : s === 1 ? [i, j + q] : [i + 1, j + q];
      const vv = s === 0 ? (q ? 8 : -8) : s === 2 ? (q ? -8 : 8) : s === 1 ? (q ? -8 : 8) : (q ? 8 : -8);   /* along the wall, in that side's canonical frame */
      P.conn.push([ti, tj, s]); return { s, v: vv, joined: !lone && joined(s, ti, tj) }; });
    skRoom(c, 14, ms, { lamp: o.lamp }); P.cx = (i + .5) * T; P.cz = (j + .5) * T;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P.tiles.push({ i: i + a, j: j + b, t: 'room', c, h: 14, ms, shared: 1 }); }
  for (const t of P.tiles) SEWK.tiles.set(t.i + ',' + t.j, Object.assign(t, { P }));
  P.y = FL + 1; return P; }
function skLayout(L, rows) { const occ = new Set(); for (const [kind, i, j] of rows) { occ.add(i + ',' + j); if (kind === 'chamber') for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) occ.add((i + a) + ',' + (j + b)); }
  const made = rows.map(([kind, i, j, open, o]) => skPiece(L, kind, i, j, open, o || {}, rows === SEWK_GAL ? new Set() : occ));
  if (rows !== SEWK_GAL) { const byT = new Map(), seen = new Set(); for (const P of made) for (const t of P.tiles) byT.set(t.i + ',' + t.j, P);   /* links: every joined opening, centre to centre */
    for (const P of made) for (const [ti, tj, s] of P.conn) { const Q = byT.get((ti + SKDIR[s][0]) + ',' + (tj + SKDIR[s][1])), K = Q && [P.name, Q.name].sort().join('|'); if (!Q || Q === P || seen.has(K)) continue; seen.add(K);
      SEWK.links.push({ k: 'link', a: [P.cx, P.y, P.cz], b: [Q.cx, Q.y, Q.cz] }); } }
  return made; }
// ---- LIGHT GEOMETRY (SEWER LIGHT GEOMETRY, default on): the shared instanced bases at a fraction of the chamfered box's ~60 tris, the same silhouette
// from inside: a stone PANEL is only ever seen from the tunnel (its local -x face): that face + its 4 chamfers + short sides, no back (18 tris);
// a floor BLOCK keeps its chamfered top + sides, no bottom (18); TRIM is a plain box (12). Every panel in the sewer faces the same way (outward = local +x).
function skQuadGeo(quads) { const P = []; for (const [a, b, c2, d, n] of quads) { const e1 = new THREE.Vector3().subVectors(b, a), e2 = new THREE.Vector3().subVectors(c2, a), nn = new THREE.Vector3().crossVectors(e1, e2);
    const Q = nn.dot(n) >= 0 ? [a, b, c2, a, c2, d] : [a, c2, b, a, d, c2]; for (const v of Q) P.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
function skBevelGeo(w, h, d, c, axis) { const V = (x, y, z) => new THREE.Vector3(x, y, z), hx = w / 2, hy = h / 2, hz = d / 2;
  // the open face is local -x (a panel) or local +y (a block's top): built for -x, then turned
  const f = -hx, fi = -hx + c, qs = [], n = V(-1, 0, 0);
  const A = V(f, -hy + c, -hz + c), B = V(f, hy - c, -hz + c), C = V(f, hy - c, hz - c), D = V(f, -hy + c, hz - c);
  const A2 = V(fi, -hy, -hz), B2 = V(fi, hy, -hz), C2 = V(fi, hy, hz), D2 = V(fi, -hy, hz), back = hx;
  qs.push([A, B, C, D, n], [A, A2, B2, B, V(-1, 0, -1)], [B, B2, C2, C, V(-1, 1, 0)], [C, C2, D2, D, V(-1, 0, 1)], [D, D2, A2, A, V(-1, -1, 0)]);
  qs.push([A2, V(back, -hy, -hz), V(back, hy, -hz), B2, V(0, 0, -1)], [B2, V(back, hy, -hz), V(back, hy, hz), C2, V(0, 1, 0)], [C2, V(back, hy, hz), V(back, -hy, hz), D2, V(0, 0, 1)], [D2, V(back, -hy, hz), V(back, -hy, -hz), A2, V(0, -1, 0)]);
  const g = skQuadGeo(qs); if (axis === 'y') g.rotateZ(-Math.PI / 2); return g; }
let _skPG = null, _skBG = null;
function sewPanelGeo() { return SEWK.light ? (_skPG = _skPG || skBevelGeo(.3, 1.86, 3.9, .08)) : cbox(.3, 1.86, 3.9, .08); }
function sewBlockGeo() { return SEWK.light ? (_skBG = _skBG || skBevelGeo(1, 1, 1, .06, 'y')) : cbox(1, 1, 1, .06); }
function sewTrimGeo() { return SEWK.light ? new THREE.BoxGeometry(1, 1, 1) : cbox(1, 1, 1, .07); }
// ---- the build (from 01c sewBuild, before it assembles its shared meshes: L = its lists)
function sewKitBuild(L) { if (!SEW.on) return; L.st = L.st || []; const t0 = performance.now(), n0 = { p: L.panels.length, b: L.blocks.length, t: L.trim.length, pr: L.props.length, g: L.glow.length, l: SEW.lamps.length };
  if (SEWK.run) skLayout(L, SEWK_RUN); if (SEWK.gal) skLayout(L, SEWK_GAL);
  SEWK.stat = { pieces: SEWK.pieces.length, panels: L.panels.length - n0.p, blocks: L.blocks.length - n0.b, trim: L.trim.length - n0.t, props: L.props.length - n0.pr, glow: L.glow.length - n0.g,
    lamps: SEW.lamps.length - n0.l, statics: L.st.length, holes: SEWK.holes.length, ms: +(performance.now() - t0).toFixed(1) }; SEWK_READY = true; }
// ---- inside a piece (the sewer camera's question, from 01c sewIn): local coords, the arch profile / the room box + its mouths' reveals + the shaft column
function sewKitIn(x, y, z, m = 0) { const T = SEWK.T, t = SEWK.tiles.get(Math.round(x / T) + ',' + Math.round(z / T)); if (!t) return false; const { W, SP, R, FL, RC } = SEWK, c = t.c;
  const dx = x - c.ox, dz = z - c.oz, s = Math.sin(-c.th), k = Math.cos(-c.th), lx = dx * k + dz * s, lz = -dx * s + dz * k;
  const arch = (ax, az, z0, z1, deep) => { if (az < z0 + m || az > z1 - m || y < (deep ? -14.6 : SEWK.CHF) + m * .3) return false; if (Math.abs(ax) > W - m) return false; return y <= SP || Math.hypot(ax, y - SP) < R - m; };
  if (t.t === 'arch') { if (t.hole && Math.abs(lx) < 1.5 - m && Math.abs(lz) < 1.5 - m && y < -.2 && y > SP) return true; return arch(lx, lz, t.capA ? -8 : -8.5, t.capB ? 8 : 8.5, t.deep); }
  const h = t.h; if (t.hole && Math.abs(lx) < 1.5 - m && Math.abs(lz) < 1.5 - m && y < 1.5 && y > RC - 1) return true;
  if (Math.abs(lx) < h - m && Math.abs(lz) < h - m && y < RC - m && y > SEWK.CHF + m * .3) { if (t.gal && lx > 2 - m && y < FL + 6 + m) return false; return true; }
  for (const M of t.ms) { const th = -M.s * Math.PI / 2, sn = Math.sin(th), kk = Math.cos(th), cx = lx * kk + lz * sn, cz = -lx * sn + lz * kk;
    if (cz < -h + .5 && arch(cx - M.v, cz, M.joined ? -h - 2.5 : -h - 2, -h + .5)) { if (t.gal && cx > 2 - m && y < FL + 6 + m) return false; return true; } }
  return false; }
// ---- the blockout view's tags (12y): the pieces, their links, the wall-run faces (holes, air, pads come from the view's own providers)
setTimeout(() => { if (typeof LOGIC !== 'undefined') LOGIC.provide('sewer', () => { if (!SEWK_READY) return []; const T = [];
    for (const P of SEWK.pieces) T.push({ k: P.kind === 'room' ? 'junction' : P.kind === 'straight' ? 'tunnel' : P.kind, p: [P.cx, P.y, P.cz], name: P.name });
    for (const H of SEWK.holes) if (H.grate) T.push({ k: 'grate', p: [H.x, 0, H.z] });
    return T.concat(SEWK.links, SEWK.faces); }); }, 0);
// ---- GO TO: her, into the next piece (perf row + JAX.sewkit.go(name | index)); the camera follows on its own
function sewKitGo(q) { const L = SEWK.pieces; if (!L.length) return null; let i = typeof q === 'number' ? q : typeof q === 'string' ? L.findIndex(P => P.name.includes(q)) : (SEWK.goI + 1) % L.length; if (i < 0) i = 0;
  SEWK.goI = i; const P = L[i], t = P.tiles[0], P0 = player; let k, lx, lz;
  let dz = 1;
  if (t.t === 'arch') { k = t.c; lx = -3.5; lz = t.capA ? -2.5 : -7; }   /* an arch: on the walkway, looking along it (a lone one: from its middle, the camera has the room) */
  else { const M = t.ms[0], h = t.h; k = skTurn(t.c, M ? M.s : 0); lx = (M ? M.v : 0) - 3.5; lz = -h - 1; if (P.kind === 'wallrun') { lx = -3.5; lz = -h - 1.2; }   /* a room: in the reveal of its first mouth, looking in */
    if (M && !M.joined) { lx = (M.v || 0) - 2.5; lz = h > 8 ? 6 : 2.5; dz = -1; } }   /* ... a lone one: across the room, looking back at that mouth */
  const [px, pz] = skP(k, lx, lz), [fx, fz] = skP(k, lx, lz + dz); P0.pos.set(px, SEWK.FL + .3, pz); P0.vel.set(0, 0, 0); camYaw = P0.yaw = Math.atan2(fx - px, fz - pz); SEW.cp = null; return P.name; }
setTimeout(() => { if (window.JAX) window.JAX.sewkit = { SEWK, THREE, go: sewKitGo, inside: sewKitIn, stat: () => SEWK.stat };
  if (!SEW.on || typeof perfRow !== 'function') return;
  for (const [k, d, name] of [['run', 'jax.sewkrun', 'SEWER KIT: RUN'], ['gal', 'jax.sewkgal', 'SEWER KIT: GALLERY'], ['light', 'jax.sewklight', 'SEWER LIGHT GEOMETRY']]) { const b = document.createElement('button'), lb = () => b.textContent = name + ' ' + (SEWK[k] ? 'ON' : 'OFF') + ' (reload)'; lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SEWK[k] = !SEWK[k]; try { localStorage.setItem(d, SEWK[k] ? '1' : '0'); } catch (er) {} lb(); }); perfRow('WORLD 1/SEWERS', b); }
  const g = document.createElement('button'); g.textContent = 'SEWER KIT: GO TO NEXT PIECE'; g.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const n = sewKitGo(); g.textContent = 'SEWER KIT: GO TO ' + (n ? n.toUpperCase() : '-'); }); perfRow('WORLD 1/SEWERS', g); }, 0);
