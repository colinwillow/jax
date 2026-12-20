// ================================================================ CITY BEAT 1: THE LANDING (Colin's yes on images/beats/beat1_landing_v2.jpg, Dec 20 2026). His
// CYBER RING on a high, broken TERRACE at night above the city; she lands by it, looks over the city, and leaves down a BROKEN BRIDGE.
// REBUILD (his on 2422: "it looks like one block ... why are we not just building with our Lego set?"): the whole landing is OUR kit now --
//  * the terrace + the bridge + the cover + the crates are the city's BREAKABLE BLOCKS (addCell, the PJ block styles: dark foundation, bolted grey, yellow
//    courses, magenta trim bands, cyan pillar strips, tech panels, vertical neon frames, hazard stripes, glow crates). She can shoot / blast / slam every one and
//    they rebuild (ORIG is recorded, like a chunk). SOLID (not breakable): only the terrace's thin inner CORE, under the floor's one layer of blocks (a box per
//    0.5 m row, painted dark foundation): so the floor holds when its blocks go, the walls stay one block thick (the cell budget), and a hole never drops her 15 m.
//  * the hub's kit (05za, split out as reusable pieces: kitPad, kitCables, kitMat): the lit round PAD under the ring at 0.6 scale, its CABLES snaking across the
//    floor to sockets, the sigil BANNERS, cube LAMPS, the railing -- one merged draw.
//  * his ring, 11 m (a gate she walks up to), standing on the pad with its sputtering vortex; lit by the night-light pool (cyan + magenta) + red barrels burning.
// ONE switch: perf MISC CITY BEAT 1: LANDING (jax.beat1), ON by default for his testing; OFF = the city + the jack-in exactly as today (nothing here runs).
// The story city only (no ?sb=), single player. A PLACED piece: the six chunks under the terrace stay empty (their lots), everything else is the city as is.
// Debug: JAX.beat1 (B1, the drop point, the heights, cost()).
const B1 = { on: !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('jax.beat1') !== '0'; } catch (e) { return true; } })(),
  top: 15, outline: [[-18, -170], [2, -173], [17, -165], [18, -147], [9, -136], [-8, -136], [-19, -151]], skip: { cx: [-1, 1], cz: [-5, -4] },
  ring: { at: [7, -149], D: 11, tilt: .05, lean: -.04, pad: .6 }, land: [-6, -152], landYaw: 1.1,
  bridge: { x: 0, z0: -136, z1: -97.5, gap: [-116, -112], w: 4 }, rail: [[-8.6, -137], [-18.2, -150.4]],
  built: false, placed: false, meshes: [], statics: [], keys: [], gen: null, hold: 0, err: null, n: {} };
const b1Solo = () => B1.on && !(typeof NET !== 'undefined' && NET.on);
function b1In(x, z) { const P = B1.outline; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function b1Seg(x, z, P = B1.outline, closed = true) { let d = 1e9; for (let i = closed ? 0 : 1, j = closed ? P.length - 1 : 0; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; }
function b1H(a, b, k) { let h = (a * 374761393 + b * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function b1Solid(b, surf = 'stone') { const st = { min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), m: null, surf, b1: 1 }; STATIC.push(st); B1.statics.push(st); return st; }
function b1Add(m) { scene.add(m); B1.meshes.push(m); return m; }
// the SPUTTERING VORTEX: a few broken arcs of the portal's spiral, flickering on and off (shaped, moving light; no glow ball), mostly dark = barely working
function b1VortexMat() { if (B1.vmat) return B1.vmat; const U = { uT: { value: 0 } }; B1.vU = U;
  return (B1.vmat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; varying vec2 vU; float h(float n) { return fract(sin(n * 91.37) * 43758.5); }
      void main() { float r = length(vU), a = atan(vU.y, vU.x); if (r > 1.) discard;
        float sp = pow(sin(a * 2. + r * 8. - uT * 2.6) * .5 + .5, 6.);
        float seg = floor((a + 3.1416) / 6.2832 * 7.), on = step(.45, h(seg + floor(uT * 3.1 + seg * 1.7)));   /* 7 sectors, each flickering on / off on its own beat */
        float stut = step(.35, h(floor(uT * 13.))) * .7 + .3;   /* the whole thing stutters */
        float band = smoothstep(.15, .4, r) * smoothstep(1., .82, r);
        vec3 c = mix(vec3(.2, 2.2, 2.6), vec3(2.4, .35, 1.9), smoothstep(.3, .9, r));
        float al = sp * on * band * stut; gl_FragColor = vec4(c * al, al); }` })); }
// a wall block's style by its height in the column (h = the column's top, T = the floor's): dark foundation at the foot, a yellow course every 4 m, the
// magenta TRIM band just under a full-height top, a yellow cap; a cyan PILLAR strip every 8 m along the wall; bays of tech panels / vertical neon frames
function b1RimFam(j, h, T, pil, bx, bz) { if (j === h - 1) return 'pj3'; if (j < 3) return 'pj5'; if (pil) return 'pj1'; if (j === T - 3 || j === 9) return 'pj2'; if (j % 8 === 6) return 'pj3';
  const r = b1H(bx, bz, 11 + (j >> 3)); return r < .14 ? 'pj8' : r < .28 ? 'pj9' : 'pj0'; }
const b1Put = (i, j, k, fam, sid) => { if (j >= 0) addCell(i, j, k, FAMCOL[fam] ?? 0x5b5162, sid, fam); };
// THE BLOCKS: recorded like a chunk (ORIG: they rebuild), a few thousand a frame, then faced (BLOCK FACES) a batch a frame
function* b1CellsG() { const C = CELL, T = Math.round(B1.top / C), S = B1.sid = { rim: nextSid++, floor: nextSid++, blk: nextSid++, br: nextSid++, pil: nextSid++, gate: nextSid++ };
  for (const s of [S.br, S.blk, S.gate]) ANCHSID.add(s);   /* the bridge deck, the cover + crates, the gate: held where they are (a hit takes blocks, the rest stay) */
  const hold = { keys: B1.keys, sids: Object.values(S), statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] }; let n = 0, sv = null;
  const begin = () => { sv = [recording, CUR, CURV.mask]; recording = true; CUR = hold; CURV.mask = null; }, end = () => { recording = sv[0]; CUR = sv[1]; CURV.mask = sv[2]; };
  const [rx, rz] = B1.ring.at, padR = 9.2 * B1.ring.pad, core = [], Lx = B1.land[0], Lz = B1.land[1];
  begin();
  /* the TERRACE: every 0.5 m column inside the broken outline. The edge = a wall from the street up (broken: dropped 1-5 m, or a 1 m parapet); inside = ONE
     layer of floor blocks on the solid core (bolted grey, dark slabs, hazard stripes round the pad + at the bridge head, the odd crack) */
  for (let k = Math.floor(-174 / C); k < Math.ceil(-135 / C); k++) { const z = (k + .5) * C; let run = null;
    for (let i = Math.floor(-20 / C); i <= Math.ceil(19 / C); i++) { const x = (i + .5) * C, inn = b1In(x, z), d = inn ? b1Seg(x, z) : 0, rim = inn && d < .5;
      if (inn && !rim) { if (!run) run = [i, i]; else run[1] = i; } else if (run) { core.push([run[0] * C, 0, k * C, (run[1] + 1) * C, B1.top - C, (k + 1) * C]); run = null; }
      if (!inn) continue;
      const bx = Math.floor(x / 2), bz = Math.floor(z / 2), head = Math.abs(x) < 3 && z > -140, keep = head || Math.hypot(x - Lx, z - Lz) < 5.5 || b1Seg(x, z, B1.rail, false) < 1.2;
      if (rim) { const r = b1H(bx, bz, 5), h = keep ? T : T + (r < .38 ? -(2 + Math.floor(b1H(bx, bz, 6) * 9)) : r > .68 ? 2 : 0), pil = ((i + k) % 12 + 12) % 12 === 0 || ((i - k) % 12 + 12) % 12 === 0;
        for (let j = 0; j < h; j++) b1Put(i, j, k, b1RimFam(j, h, T, pil && h >= T - 2, bx, bz), S.rim); }
      else { const rp = Math.hypot(x - rx, z - rz); if (rp < padR + .1) { n++; continue; }
        if (!keep && b1H(i, k, 8) < .03) continue;   /* a crack: a block gone, the dark core shows */
        const fam = rp < padR + .85 || (head && z > -138.6) ? 'pj10' : b1H(bx, bz, 7) < .3 ? 'pj5' : 'pj0'; b1Put(i, T - 1, k, fam, S.floor);
        if (!keep && b1H(bx, bz, 9) < .09 && rp > padR + 2) b1Put(i, T, k, b1H(bx, bz, 10) < .5 ? 'pj3' : 'pj0', S.blk); }   /* a raised slab (a step) */
      if (++n % 1400 === 0) { end(); yield 1; begin(); } }
    if (run) core.push([run[0] * C, 0, k * C, (run[1] + 1) * C, B1.top - C, (k + 1) * C]); }
  for (const b of core) b1Solid(b, 'stone'); B1.core = core; try { const cm = fmMesh(core, 5, [.7, .66, .8]); b1Add(cm); B1.coreM = cm; } catch (e) { B1.err = 'core: ' + e.message; }
  end(); yield 1; begin();
  /* the BROKEN BRIDGE: a block deck (two thick) stepping down half a metre at a time (her step-up is .55) to the yard's N lane, a 4 m gap to jump, magenta-trim
     kerbs, ragged ends at the gap; two block piers under it */
  { const Bd = B1.bridge, i0 = Math.round((Bd.x - Bd.w / 2) / C), i1 = Math.round((Bd.x + Bd.w / 2) / C), J = z => Math.max(1, Math.round(B1.top * (Bd.z1 - z) / (Bd.z1 - Bd.z0) / C));
    for (let k = Math.floor(Bd.z0 / C); k < Math.ceil(Bd.z1 / C); k++) { const z = (k + .5) * C; if (z > Bd.gap[0] && z < Bd.gap[1]) continue; const Jz = J(z), ng = Math.min(Math.abs(z - Bd.gap[0]), Math.abs(z - Bd.gap[1]));
      for (let i = i0; i < i1; i++) { if (ng < 1.6 && b1H(i, k, 20) < (1.6 - ng) * .5) continue;   /* the snapped ends: ragged */
        const ed = i === i0 || i === i1 - 1; b1Put(i, Jz - 1, k, ed ? 'pj3' : k % 5 === 0 ? 'pj5' : 'pj0', S.br); b1Put(i, Jz - 2, k, 'pj5', S.br);
        if (ed && b1H(i, k >> 2, 21) > .25) b1Put(i, Jz, k, 'pj2', S.br); }
      if (++n % 60 === 0) { end(); yield 1; begin(); } }
    for (const zc of [-126, -103]) { const kc = Math.round(zc / C), Jp = J(zc) - 2; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) for (let j = 0; j < Jp; j++) b1Put(a, j, kc + b, (a === -2 || a === 1) && (b === -2 || b === 1) ? 'pj1' : j < 3 ? 'pj5' : j % 8 === 6 ? 'pj3' : 'pj0', S.pil); }
    /* the GATE at the bridge head: two cyan-strip posts + a HAZARD beam across (4 m up) */
    for (const sx of [-1, 1]) { const ia = sx < 0 ? -7 : 5; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 0; j < 9; j++) b1Put(ia + a, T + j, -276 + b, j === 8 ? 'pj3' : 'pj1', S.gate); }
    for (let i = -7; i < 7; i++) for (let b = 0; b < 2; b++) for (const j of [9, 10]) b1Put(i, T + j, -276 + b, 'pj10', S.gate); }
  end(); yield 1; begin();
  /* COVER: stepped block piles (dark base, grey body, a yellow course on top), GLOW CRATES (1 m, stacked), a tech CONSOLE by the pad */
  const blk = (x0, z0, w, d, h, top = 'pj3') => { const I0 = Math.round(x0 / C), K0 = Math.round(z0 / C); for (let a = 0; a < Math.round(w / C); a++) for (let b = 0; b < Math.round(d / C); b++) for (let j = 0; j < Math.round(h / C); j++) b1Put(I0 + a, T + j, K0 + b, j === Math.round(h / C) - 1 ? top : j === 0 ? 'pj5' : 'pj0', S.blk); };
  for (const [x, z, w, d, h] of [[-13, -163, 2, 2, 1.5], [-12, -162, 1, 1, 2.5], [-2, -167, 1.5, 3, 1], [9, -162, 2, 2, 2.5], [10, -161, 1, 1, 3.5], [-15, -147, 1.5, 1.5, 1], [13, -159, 1.5, 2, 3], [-9, -142, 2, 1.5, 1.5]]) blk(x, z, w, d, h);
  for (const [x, z, s] of [[-16, -157, 0], [-15, -157, 1], [3, -159, 3], [4, -158.5, 0], [15, -153, 1], [15, -152, 2]]) { const I0 = Math.round(x / C), K0 = Math.round(z / C);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 0; j < 2; j++) b1Put(I0 + a, T + j, K0 + b, 'crate' + s, S.blk); }
  for (const [x, z] of [[-15.5, -157]]) { const I0 = Math.round(x / C), K0 = Math.round(z / C); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 2; j < 4; j++) b1Put(I0 + a, T + j, K0 + b, 'crate2', S.blk); }
  for (let a = 0; a < 3; a++) for (let j = 0; j < 2; j++) b1Put(Math.round(-.5 / C) + a, T + j, Math.round(-154 / C), 'pj8', S.blk);
  end(); B1.n.cells = B1.keys.length; B1.n.core = core.length;
  /* faced (BLOCK FACES) / culled a batch a frame */
  for (let i = 0; i < B1.keys.length; i += 1500) { const K = B1.keys.slice(i, i + 1500); cellFacesKeys(K); if (!BFACE.on) cullKeys(K); yield 1; }
  try { cellsDirty(); } catch (e) {} }
// THE KIT PIECES (hub kit, one draw): the PAD under the ring + its CABLES (kitPad / kitCables, through conMerge = the hub's dark palette), the sigil BANNERS,
// CUBE LAMPS (pink / cyan) round the edge, the RAILING along the NW edge, a cyan lane line from her landing to the pad. Lights: the night-light pool.
function b1Kit() { const top = B1.top, [rx, rz] = B1.ring.at, s = B1.ring.pad, Lp = [], L = [];
  kitPad(Lp, { x: 0, z: 0 }); kitCables(Lp, { x: 0, z: 0 }, 9.1, 15, [.35, 1.1, 1.9, 2.6, -2.85]);
  const pad = conMerge(Lp); pad.applyMatrix4(new THREE.Matrix4().makeScale(s, s, s).setPosition(rx, top, rz));
  const PKc = 0xff3ad2, CYc = 0x3fe8ff, DK = 0x2a2633, DK2 = 0x3a3044;
  /* BANNERS: a dark pole + crossbar, a torn magenta banner (strips of uneven length), the triangle SIGIL in neon on it */
  for (const [x, z] of [[-16.5, -160], [-9, -169], [11, -166.5], [15.5, -156]]) { const F = { x, y: top, z, ry: Math.atan2(rx - 3 - x, rz - z) };
    conBlk(L, F, .14, 5.2, .14, 0, 2.6, -.1, DK); conBlk(L, F, 1.7, .1, .1, 0, 5.1, -.06, DK2);
    for (let q = 0; q < 5; q++) { const ln = 2.2 + b1H(x * 7, q, 31) * 1.1 - (q === 1 || q === 3 ? .5 : 0); conBlk(L, F, .3, ln, .03, -.6 + q * .3, 5.05 - ln / 2, 0, q % 2 ? 0x6a1e52 : 0x7a2460, { ch: .005 }); }
    conSigil(L, F, 0, 4.0, .03, .7, PKc, 1.5); conGlow(L, F, 1.5, .04, .04, 0, 4.98, .02, CYc, 1.3); }
  /* CUBE LAMPS: a short dark post, a glowing cube; alternating pink / cyan, every few metres round the edge (1 m in) */
  const lamps = []; { const P = B1.outline; for (let e = 0; e < P.length; e++) { const [ax, az] = P[e], [bx, bz] = P[(e + 1) % P.length], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, m = Math.max(1, Math.floor(len / 7));
      for (let q = 0; q < m; q++) { const t = (q + .5) / m; let x = ax + (bx - ax) * t, z = az + (bz - az) * t; const inx = b1In(x + nx * 1.1, z + nz * 1.1) ? 1.1 : -1.1; x += nx * inx; z += nz * inx;
        if (Math.abs(x) < 3.5 && z > -140) continue; lamps.push([x, z, lamps.length % 2 ? CYc : PKc]); } } }
  for (const [x, z, c] of lamps) { const F = { x, y: top, z, ry: 0 }; conBlk(L, F, .12, .9, .12, 0, .45, 0, DK); conBlk(L, F, .44, .06, .44, 0, .93, 0, DK2); conGlow(L, F, .34, .34, .34, 0, 1.13, 0, c, 1.7);
    LAMPS.push({ g: null, pos: new THREE.Vector3(x, top + 1.2, z), col: c === PKc ? 0xff4fd8 : 0x40e8ff, k: NL.lampI * .55, ph: b1H(x, z, 3) * 9, b1: 1 }); }
  B1.n.lamps = lamps.length;
  /* the RAILING along the NW edge (posts every 1.5 m, two rails, a cyan strip on the top rail) + a low collider per post */
  { const [[ax, az], [bx, bz]] = B1.rail, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), F = { x: (ax + bx) / 2, y: top, z: (az + bz) / 2, ry };
    for (const y of [.55, 1.05]) conBlk(L, F, .07, .07, len, 0, y, 0, 0x4a4256); conGlow(L, F, .03, .03, len, 0, 1.1, 0, CYc, 1.4);
    for (let q = 0; q <= Math.floor(len / 1.5); q++) { const t = q * 1.5 / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t; conBlk(L, { x, y: top, z, ry }, .09, 1.1, .09, 0, .55, 0, DK); b1Solid([x - .2, top, z - .2, x + .2, top + 1.1, z + .2], 'metal'); } }
  /* a cyan LANE line on the floor, her landing -> the pad (two thin strips) */
  { const [lx, lz] = B1.land, dx = rx - lx, dz = rz - lz, len = Math.hypot(dx, dz) - 9.2 * s - 1.5, ry = Math.atan2(dx, dz), F = { x: lx + dx / Math.hypot(dx, dz) * (len / 2 + 1), y: top, z: lz + dz / Math.hypot(dx, dz) * (len / 2 + 1), ry };
    for (const o of [-.45, .45]) conGlow(L, F, .07, .02, len, o, .015, 0, CYc, 1.2); }
  const g = mergeGeometries([pad, mergeGeometries(L)]); pad.dispose(); for (const q of L) q.dispose(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, kitMat()); m.receiveShadow = true; m.userData.noLook = true; b1Add(m); B1.n.kitTris = g.attributes.position.count / 3 | 0;
  /* the pad's floor (her walk onto it): its deck .36 up (under her .55 step) -- a cross + a square inside the round */
  const pr = 9.2 * s; for (const [hx, hz] of [[pr * .96, pr * .34], [pr * .34, pr * .96], [pr * .7, pr * .7]]) b1Solid([rx - hx, top - CELL, rz - hz, rx + hx, top + .6 * s - .02, rz + hz], 'metal');
  /* RED BARRELS (the city's, burning at night: fire light + flames; she can blow them) */
  for (const [x, z] of [[-14, -165], [14.5, -162], [-16, -153.5]]) addBarrel(x, z, top); }
// his ring's rim as a collider (40 boxes round the measured middle radius; the ones under the floor skipped): the opening stays walkable
function b1RingCollide(m, e, rIn, rOut) { const k = m.scale.x, rMid = (rIn + rOut) / 2, th = (rOut - rIn) * .8, dep = Math.min(e.size.z * k * .8, 2), v = new THREE.Vector3(); m.updateMatrixWorld(true); let n = 0;
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; v.set(Math.cos(a) * rMid / k, Math.sin(a) * rMid / k, 0).applyMatrix4(m.matrixWorld); if (v.y < B1.top + .2) continue; const hs = Math.max(th, dep) / 2;
    b1Solid([v.x - hs, v.y - th / 2, v.z - hs, v.x + hs, v.y + th / 2, v.z + hs], 'stone'); n++; }
  B1.n.ringBoxes = n; }
function b1Build() { B1.built = true; B1.gen = b1CellsG();
  try { b1Kit(); } catch (e) { B1.err = 'kit: ' + e.message; console.warn('beat1 kit', e); }
  /* HIS RING: cyber_ring.glb (the backdrop's loader: one shared geometry), 11 m, standing on the pad facing her landing, its opening's foot at the pad's deck */
  try { libLoad('cyber_ring', e => { const Rg = B1.ring, k = Rg.D / Math.max(e.size.x, e.size.y), pos = e.geo.attributes.position, rs = [];
      for (let i = 0; i < pos.count; i += 3) rs.push(Math.hypot(pos.getX(i), pos.getY(i))); rs.sort((a, b) => a - b); const rIn = rs[Math.floor(rs.length * .06)] * k, rOut = rs[Math.floor(rs.length * .97)] * k;
      const m = new THREE.Mesh(e.geo, new THREE.MeshStandardMaterial({ map: e.map || null, color: 0x9a94aa, roughness: .7, metalness: .4, emissive: 0x6a5a8a, emissiveMap: e.map || null, emissiveIntensity: .45 }));
      m.scale.setScalar(k); m.position.set(Rg.at[0], B1.top + .6 * Rg.pad + rIn - .1, Rg.at[1]); m.rotation.set(Rg.lean, Math.atan2(B1.land[0] - Rg.at[0], B1.land[1] - Rg.at[1]), Rg.tilt, 'YXZ'); m.castShadow = m.receiveShadow = true; b1Add(m); B1.ringM = m;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(rIn * 1.02, 48), b1VortexMat()); disc.position.copy(m.position); disc.rotation.copy(m.rotation); disc.renderOrder = 2; b1Add(disc); B1.disc = disc;
      for (const [o, c] of [[1.2, 0x40e8ff], [-1.2, 0xff4fd8]]) { const v = new THREE.Vector3(0, 0, o).applyEuler(m.rotation).add(m.position); LAMPS.push({ g: null, pos: v, col: c, k: NL.lampI * 1.1, ph: o * 3, b1: 1 }); }
      B1.n.ringTris = e.tris | 0; B1.n.ringR = [+rIn.toFixed(1), +rOut.toFixed(1)]; try { b1RingCollide(m, e, rIn, rOut); } catch (er) { B1.err = 'ring collide: ' + er.message; } }); } catch (e) { B1.err = 'ring: ' + e.message; }
  try { if (typeof warmObj === 'function') for (const m of B1.meshes) warmObj(m); } catch (e) {} }
// the six chunks under the terrace stay EMPTY (a placed piece: their lots would stand in it); only while the switch is on
function b1ChunkSkip(cx, cz) { return b1Solo() && cx >= B1.skip.cx[0] && cx <= B1.skip.cx[1] && cz >= B1.skip.cz[0] && cz <= B1.skip.cz[1]; }
if (B1.on) {
  genChunkG = (g0 => function* (cx, cz) { if (b1ChunkSkip(cx, cz)) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [], skip: 1, b1: 1 }; chunks.set(cx + ',' + cz, ch); return ch; } return yield* g0(cx, cz); })(genChunkG);
  /* the jack-in: the story drop (the hub's gate -> a skydive) lands on the terrace, W of the ring */
  if (typeof conDropPt === 'function') conDropPt = (f => function () { if (b1Solo()) { CONDROP.land = { name: 'BEAT1', x: B1.land[0], z: B1.land[1], top: B1.top }; return [B1.land[0], 0, B1.land[1]]; } return f.apply(this, arguments); })(conDropPt);
  update = (up => function (dt) { const r = up.apply(this, arguments); try { if (b1Solo() && !selecting && model && player) { if (!B1.built) b1Build(); if (B1.vU) B1.vU.uT.value += dt;
        if (B1.gen) { const t0 = performance.now(); try { do { if (B1.gen.next().done) { B1.gen = null; break; } } while (performance.now() - t0 < 6); } catch (e) { B1.gen = null; if (recording && CUR && CUR.keys === B1.keys) { recording = false; CUR = null; } throw e; } }
        const P = player; if (!B1.placed) { B1.placed = true; const near = (x, z, d) => Math.hypot(P.pos.x - x, P.pos.z - z) < d;
          if (near(SLICE.spawn[0], SLICE.spawn[2], 12) || near(0, -82, 12)) { B1.hold = 1; P.yaw = B1.landYaw; try { camYaw = B1.landYaw; } catch (e) {} } }   /* a direct jack-in (no skydive): onto the terrace */
        if (B1.hold) { P.pos.set(B1.land[0], B1.top + .05, B1.land[1]); P.vel.set(0, 0, 0); if (!B1.gen) B1.hold = 0; } } }   /* held on her spot while the blocks go in (a few frames) */
    catch (e) { if (!B1.err) { B1.err = String(e && e.message || e); console.warn('beat1', e); } } return r; })(update); }
setTimeout(() => { if (window.JAX) window.JAX.beat1 = { B1, dropPt: () => typeof conDropPt === 'function' ? conDropPt() : null, fb: (x, z, y = 40) => +floorBelow(x, z, y).toFixed(2),
    cost: () => { const sh = []; scene.traverse(o => { if (o.isInstancedMesh && o.userData.box && o.visible) { const c = o.userData.box.getCenter(new THREE.Vector3()); if (c.x > -48 && c.x < 48 && c.z > -176 && c.z < -112) sh.push(o); } }); return { cells: B1.keys.length, shards: sh.length, meshes: B1.meshes.length, n: B1.n }; } };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CITY BEAT 1: LANDING: ' + (B1.on ? 'ON (she lands on the block terrace by his ring)' : 'OFF (the city + the jack-in as before)') + ' -- reload';
  l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); B1.on = !B1.on; try { localStorage.setItem('jax.beat1', B1.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
