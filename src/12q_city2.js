// ================================================================ CITY 2 (docs/TILES.md; Colin, Dec 18 2026): a DUPLICATE of the story city to build the TILE world in,
// one tile at a time -- "don't plan the grid out at all; work on ONE piece at a time". ?sb=city2 (DEV PLACES: CITY 2). The story city is NOT touched: this
// file holds a verbatim COPY of 02_mega's chunk generator (c2GenChunkG, below), and only under ?sb=city2 does it take over the genChunkG binding (a
// runtime swap -- 01_world / 02_mega stay byte-for-byte the same; every other mode runs the original). The copy then builds TILES on the chunks the
// tile list names; everywhere else it is the story city as it is.
// A TILE = one 32 m streaming chunk (its streets on its edges), its faces tagged (W / E / N / S now; top / bottom later): open / closed, the path verb,
// the height. TILE 1: the MOVING PLATFORM -- a deck travelling face to face (W -> E -> W) between two hazard-block ledges, too far apart to jump.
// Debug: JAX.CT2 (tiles, the platform's state). Perf MISC: CITY 2 row.
var C2_READY = false;
const CT2 = { on: /[?&]sb=city2\b/.test(location.search), tiles: [], placed: false, err: null, plats: [], cam: null };

// ---- the COPY of the story city chunk generator (02_mega genChunkG, verbatim but its name + the tile hook after the streets)
function* c2GenChunkG(cx, cz) {
  const R = rng(cx, cz), cs = CH.size, x0 = cx * cs - cs / 2, z0 = cz * cs - cs / 2;
  const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] };
  chunks.set(cx + ',' + cz, ch);
  CURV.mask = null;   /* (2013) a build stopped mid-way never left its mask on */
  if (CGR_READY && CGR.on) return yield* cgChunkG(ch);
  if (HXW_READY && HXW.on) return yield* hxChunkG(ch);   /* (12p HEX WORLD) the world's chunks come from its plan */   /* (12m CITY GRID sandbox) the patch's chunks come from the plan */
  if (bkChunkSkip(cx, cz) || (typeof arnChunkSkip === 'function' && arnChunkSkip(cx, cz)) || (typeof conChunkSkip === 'function' && conChunkSkip(cx, cz)) /* (05za) the Construct: its own dimension */) { ch.skip = 1; return ch; }   /* + (05y) the ball arena's ground */   /* (05m) the bike's track zone (?sb=bike) stays clear */   /* (05m) the bike's track zone (?sb=bike) stays clear */
  CUR = ch; recording = true; const gt0 = performance.now(), GT = GENT.last = { at: gt0, id: cx + ',' + cz }; let gt = gt0; const gm = k => { const t = performance.now(); GT[k] = (GT[k] || 0) + t - gt; gt = t; };
  const themeName = themePick(R, distTW(cx, cz)), T = THEMES[themeName]; // (build 200) weighted: mostly city   /* (2002) its DISTRICT's weights (01 distTW) */
  const DD = distR(cx, cz), DH = distH(cx, cz); ch.dist = distOf(cx, cz);
  groundPatch(cx * cs, cz * cs, cs * between(R, .7, .95), cs * between(R, .7, .95), PATCH[T.floor], R);
  ch.theme = themeName;
  ch.streets = streetGrid(cx, cz); CURV.mask = curvMaskFor(cx, cz);   /* (2013) the bent roads round it: no blocks there (01 addCell) */
  ugChunk(ch); /* (958) THE UNDERGROUND: its tunnel piece + manhole plugs (01b) */
  { const T = c2TileAt(cx, cz); if (T) { gm('pre'); yield* c2TileChunk(ch, T); gm('tile'); recording = false; CUR = null; yield 1;   /* (12q CITY2) a TILE takes the chunk's lot: no pieces / props / hives here */
    { const K = ch.keys; cellFacesKeys(K); } ch.appear = 0; appearing.push(ch); appearStep(ch, 0); CURV.mask = null; cellsDirty(); return ch; } }
  // (build 163) streets round the chunk: its slots pull in so nothing (barrels, lamps, golems, pieces) sits on a road or a junction
  const stOn = ch.streets || cityAt(cx, cz) || cityAt(cx + 1, cz) || cityAt(cx, cz + 1) || cityAt(cx - 1, cz) || cityAt(cx, cz - 1), S0 = stOn ? 6.5 : 4, SP = stOn ? 6.33 : 8; // (build 160) the neon avenue grid round city chunks
  // a 4x4 grid of 8 m slots; a few stay empty so there is room to run and fight
  const slots = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) slots.push([a, b]);
  for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  let n = 5 + Math.floor(R() * 4);
  if (T.mega || R() < .3) { // (build 158) a generated SUPERSTRUCTURE: in the middle for the mega themes, else a smaller satellite in a corner
    const sat = stOn ? [10.5, 21.5] : [8, 24], mx = T.mega ? cx * cs + between(R, -2, 2) : x0 + (R() < .5 ? sat[0] : sat[1]), mz = T.mega ? cz * cs + between(R, -2, 2) : z0 + (R() < .5 ? sat[0] : sat[1]);
    gm('pre'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now(); const M = T.mega ? cityBlock(mx, mz, R, DH) : megaBuild(mx, mz, R, DH ? DH.big : { box: 3, maxT: 6 }); ch.mega = M; gm(T.mega ? 'city' : 'mega'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now();
    if (R() < .35) addJetPickup(M.top.x, M.top.z); // a reward on the roof
    const reach = T.mega ? 15 : 7, free = slots.filter(([a, b]) => !(Math.abs(x0 + S0 + a * SP - mx) < reach && Math.abs(z0 + S0 + b * SP - mz) < reach));
    if (!free.length) free.push([0, 0]);
    slots.length = 0; for (let q = 0; q < 16; q++) slots.push(free[q % free.length]); // (the later picks index 0..15: the free slots, cycled)
    n = Math.min(n, T.mega ? 3 : 4, free.length); }
  if (DD.empty) n = Math.max(1, Math.round(n * (1 - DD.empty)));   /* (2002) a district's EMPTY slots: room to ride */
  for (let s = 0; s < n; s++) {
    const [a, b] = slots[s], x = x0 + S0 + a * SP + between(R, -1, 1), z = z0 + S0 + b * SP + between(R, -1, 1);
    const big = s < 2 && T.big.length; PIECES[big ? pickOf(R, T.big) : pickOf(R, T.small)](x, z, R);
  }
  gm('pieces'); recording = false; CUR = null; yield 1; CUR = ch; recording = true; gt = performance.now();
  for (let b = 0; b < T.barrels; b++) { const [a, c] = slots[n + (b % (16 - n))] || slots[15]; addBarrel(x0 + S0 + a * SP + between(R, -3, 3), z0 + S0 + c * SP + between(R, -3, 3)); }
  if (R() < .15) { const [a, c] = slots[15]; addJetPickup(x0 + S0 + a * SP, z0 + S0 + c * SP); }
  if (themeName === 'ruins' || themeName === 'forest' || R() < .25) { const [a, c] = slots[(n + 10) % 16]; addCrystals(x0 + S0 + a * SP - 2, z0 + S0 + c * SP - 2); }
  for (let l = 0; l < (themeName === 'town' || themeName === 'outpost' ? 3 : 1); l++) { const [a, c] = slots[(n + 7 + l) % 16]; addLamp(x0 + S0 + a * SP + 3, z0 + S0 + c * SP + 3); }
  const ng = Math.round((2 + Math.floor(R() * 3)) * DD.ground); for (let g2 = 0; g2 < ng; g2++) { const [a, c] = slots[(n + 3 + g2) % 16]; if (quietAt(x0 + S0 + a * SP, z0 + S0 + c * SP)) continue; const gx = x0 + S0 + a * SP + between(R, -2, 2), gz = z0 + S0 + c * SP + between(R, -2, 2), cid = cx + ',' + cz + ':' + g2; if (HIVE.gone.has(cid)) continue; addGolem(gx, gz, 1.2 + g2 * .4).cid = cid; } /* (build 553) a killed chunk golem is remembered: never back */
  if (T.mega ? R() < .8 : R() < .35) { const [a, c] = slots[(n + 5) % 16]; skyRoute(x0 + S0 + a * SP, z0 + S0 + c * SP, R); } // (build 165) a SKY ROUTE of jet platforms
  gm('props'); recording = false; CUR = null; yield 1; gt = performance.now(); { const K = ch.keys, B = CHSTG.faceB; if (CHSTG.live && K.length > B) { for (let i = 0; i < K.length; i += B) { cellFacesKeys(K.slice(i, i + B)); gm('faces'); yield 1; gt = performance.now(); } } else { cellFacesKeys(K); gm('faces'); } } /* (01 BLOCK FACES) the chunk's cells faced in one pass, now its neighbours exist */
  yield 1; gt = performance.now(); hiveChunk(ch); gm('hive'); yield 1; gt = performance.now(); /* (build 553) a HIVE SECTOR, its own seeded roll (05d) */
  try { gunBeaconChunk(ch); } catch (e) { (window.__gbq = window.__gbq || []).push(ch); }
  try { grEmit(ch); } catch (e) { if (e instanceof ReferenceError) (window.__grq = window.__grq || []).push(ch); else console.warn('grind rails', e); } /* (968) THE RAIL GENERATOR: rails grown from this chunk's blocks (07c; off unless ?sb=grind or GRIND RAILS IN CITY) */ /* GUN BEACONS: its own seeded roll (05k); a chunk made before 05k has run is queued */
  try { qpChunk(ch); } catch (e) { if (e instanceof ReferenceError) (window.__qpq = window.__qpq || []).push(ch); else console.warn('vert walls', e); } /* (2020) VERT WALLS at building bases (05z) */
  try { jkChunk(ch); } catch (e) { if (e instanceof ReferenceError) (window.__jkq = window.__jkq || []).push(ch); else console.warn('jump kit', e); } /* (1999) THE JUMP KIT: kickers + launches on its roads (05m) */
  gm('beacons+rails'); yield 1; gt = performance.now(); ch.appear = 0; appearing.push(ch); appearStep(ch, 0); gm('appear0'); GT.cells = ch.keys.length; GT.ms = Object.keys(GT).reduce((a, k) => a + (k !== 'at' && typeof GT[k] === 'number' ? GT[k] : 0), 0); GT.wall = performance.now() - gt0; GENT.log.push(GT); if (GENT.log.length > 40) GENT.log.shift(); // it builds itself in: blocks drop from the sky, props after
  CURV.mask = null; cellsDirty(); return ch;
}

// ---- THE TILE LIST (one row a placed tile; the generator that lays paths comes later -- for now we place them by hand, one at a time)
const CT2T = { MOVPLAT: { id: 'MOVPLAT', faces: { W: { open: true, path: 'jump', h: 2 }, E: { open: true, path: 'jump', h: 2 }, N: { open: false }, S: { open: false } }, build: c2MovPlat } };
CT2.tiles.push({ cx: 6, cz: 6, T: CT2T.MOVPLAT });
function c2TileAt(cx, cz) { for (const t of CT2.tiles) if (t.cx === cx && t.cz === cz) return t; return null; }
function* c2TileChunk(ch, t) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2; t.x0 = x0; t.z0 = z0; yield* t.T.build(ch, t, x0, z0, cs); }
// a hazard-stripe texture (the pink / black tape of his screenshots), shared
function c2Haz() { if (CT2.haz) return CT2.haz; const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#16101c'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#ff3fb4';
  for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
  return (CT2.haz = new THREE.MeshBasicMaterial({ map: T, color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false })); }
function c2Band(G, x0, y, z0, x1, z1, h = .32) { const w = Math.abs(x1 - x0) || .06, d = Math.abs(z1 - z0) || .06, g = new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(w, d) / 1.2); G.push(g); }
// ---- TILE 1: THE MOVING PLATFORM. Measured from the move table: her run is 6.8 m/s, a single jump 2.4 m up (~0.83 s air: ~5.6 m across), the double
// ~5.6 m up (~9 m across at a run). The two LEDGES are 2 m up (a single jump onto them from the street), 17 m apart -- out of reach of any jump, so the
// only way across is the DECK: 5 x 5 m, 2 m up (flush with the ledges), 0.8 s rest at each face, an eased 6 s glide between them. She rides it (its motion
// carries her, on foot or skates) and steps off onto the far ledge -- in on the W face, out on the E face.
function* c2MovPlat(ch, t, x0, z0, cs) { const H = GRID.road / 2 + GRID.side, ix0 = x0 + H + .2, ix1 = x0 + cs - H - .2, zc = z0 + cs / 2, LD = 4, LW = 8, h = 2;   /* inside the sidewalks */
  const sid = newSid(), cell = (x, y, z, fam) => addCell(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL), FAMCOL[fam] || 0x56525e, sid, fam);
  for (const [lx0, lx1] of [[ix0, ix0 + LD], [ix1 - LD, ix1]]) { for (let x = lx0 + CELL / 2; x < lx1; x += CELL) for (let z = zc - LW / 2 + CELL / 2; z < zc + LW / 2; z += CELL) for (let y = CELL / 2; y < h; y += CELL) {
        const top = y + CELL > h - 1e-3, edge = x < lx0 + CELL || x > lx1 - CELL || z < zc - LW / 2 + CELL || z > zc + LW / 2 - CELL; if (!top && !edge) continue;   /* hollow: shell + deck */
        cell(x, y, z, top ? (edge ? 'pj2' : 'pj0') : y < CELL ? 'pj5' : 'pj10'); } yield 1; }   /* the LEDGES: our blocks (breakable), hazard sides, a magenta rim */
  const G = []; for (const lx of [ix0 + LD, ix1 - LD]) c2Band(G, lx, h - .16, zc - LW / 2, lx, zc + LW / 2);   /* tape on the ledges' gap faces */
  const tape = new THREE.Mesh(mergeGeometries(G), c2Haz()); G.forEach(g => g.dispose()); tape.position.x += 0; scene.add(tape); ch.decor.push(tape);
  /* the DECK: plating on top, tape round its edge, a thruster glow under it */
  const D = 5, T = .5, deck = new THREE.Group(); const pt = GTEX.plate.clone(); pt.needsUpdate = true; pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(D / 4, D / 4);
  const top = new THREE.Mesh(new THREE.BoxGeometry(D, T, D), new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: pt, roughness: .65, metalness: .4 })); top.position.y = -T / 2; top.castShadow = top.receiveShadow = true; deck.add(top);
  const EG = []; c2Band(EG, -D / 2, -T / 2, -D / 2, D / 2, -D / 2, T + .02); c2Band(EG, -D / 2, -T / 2, D / 2, D / 2, D / 2, T + .02); c2Band(EG, -D / 2, -T / 2, -D / 2, -D / 2, D / 2, T + .02); c2Band(EG, D / 2, -T / 2, -D / 2, D / 2, D / 2, T + .02);
  deck.add(new THREE.Mesh(mergeGeometries(EG), c2Haz())); EG.forEach(g => g.dispose());
  const glow = new THREE.Mesh(new THREE.BoxGeometry(D - 1.2, .06, D - 1.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2, 2.6), toneMapped: false })); glow.position.y = -T - .04; deck.add(glow);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const pod = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .34, 10), new THREE.MeshStandardMaterial({ color: 0x2c2a38, metalness: .7, roughness: .4, emissive: 0xff2fa0, emissiveIntensity: .5 })); pod.position.set(sx * (D / 2 - .6), -T - .17, sz * (D / 2 - .6)); deck.add(pod); }
  const xa = ix0 + LD + D / 2 + .05, xb = ix1 - LD - D / 2 - .05; deck.position.set(xa, GRID.y + h, zc); scene.add(deck); ch.decor.push(deck);
  const st = { min: new THREE.Vector3(xa - D / 2, GRID.y + h - T, zc - D / 2), max: new THREE.Vector3(xa + D / 2, GRID.y + h, zc + D / 2), m: null, surf: 'metal', c2: 1 }; STATIC.push(st); (ch.hw = ch.hw || []).push(st);
  const Pl = { deck, st, xa, xb, y: GRID.y + h, D, zc, t: 0, rest: .8, glide: 6, x: xa, dx: 0, ch, rides: 0, crossed: false }; CT2.plats.push(Pl); t.plat = Pl; t.ledgeW = [ix0, ix0 + LD]; t.ledgeE = [ix1 - LD, ix1]; t.h = h; t.zc = zc; }
// the platform's motion (every frame): rest, glide (eased), rest, glide back; it CARRIES her when she stands on it
function c2Tick(dt) { const P = player; for (let i = CT2.plats.length - 1; i >= 0; i--) { const L = CT2.plats[i]; if (chunks.get(L.ch.cx + ',' + L.ch.cz) !== L.ch) { CT2.plats.splice(i, 1); continue; }
    const cyc = 2 * (L.rest + L.glide); L.t = (L.t + dt) % cyc; let u; const a = L.t; if (a < L.rest) u = 0; else if (a < L.rest + L.glide) { const f = (a - L.rest) / L.glide; u = f * f * (3 - 2 * f); } else if (a < 2 * L.rest + L.glide) u = 1; else { const f = (a - 2 * L.rest - L.glide) / L.glide; u = 1 - f * f * (3 - 2 * f); }
    const nx = L.xa + (L.xb - L.xa) * u; L.dx = nx - L.x; L.x = nx; L.deck.position.x = nx; L.st.min.x = nx - L.D / 2; L.st.max.x = nx + L.D / 2;
    const on = P && Math.abs(P.pos.x - nx) < L.D / 2 + .1 && Math.abs(P.pos.z - L.zc) < L.D / 2 + .1 && Math.abs(P.pos.y - L.y) < .3 && (P.grounded || (P.sk && P.sk.gnd));
    if (on) { P.pos.x += L.dx; if (!L.on) L.rides++; } L.on = on; if (on && u > .98) L.crossed = true; } }
// the start: her on the W face's street, facing the tile
function c2Place(P) { const t = CT2.tiles[0]; if (!t || !P) return; const cs = CH.size, x = t.cx * cs - cs / 2 + 1.5, z = t.cz * cs; P.pos.set(x, .1, z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; try { camYaw = P.yaw; } catch (e) {} CT2.placed = true; }
if (CT2.on) { genChunkG = c2GenChunkG;   /* the swap (only here, only under ?sb=city2) */
  update = (up => function (dt) { const r = up.apply(this, arguments); try { if (!selecting && player) { if (!CT2.placed || (CT2.hold = (CT2.hold || 0) + dt) < 3) { if (Math.hypot(player.pos.x - (CT2.tiles[0].cx * CH.size - 14.5), player.pos.z - CT2.tiles[0].cz * CH.size) > 4 && (CT2.hold || 0) < 3) c2Place(player); CT2.placed = true; } c2Tick(dt); } } catch (e) { if (!CT2.err) { CT2.err = String(e && e.message || e); console.warn('city2', e); } } return r; })(update); }
// ---- ZONE STYLES (Colin, Dec 18): whole zones of the city in another block palette. ORANGE first (hot near-neon orange, burnt / amber / rust, grime),
// from a hand-painted atlas made the same way as the purple wraps (textures/block_atlas_orange.webp, gpt-image-2, prompt in tools/block_atlas_orange_prompt.json:
// 9 roles -- wall / trim / glass / pillar / roof / hazard / vent / tech / foundation). NO new materials or draws: the city's own block materials are patched
// HERE, only under ?sb=city2 (01_world untouched): inside a zone's rectangle a cell samples the orange tile for its role and its neon turns orange;
// outside it is the purple look as it is. Perf MISC: ZONE STYLE: PURPLE / ORANGE (jax.c2zone).
const CT2Z = { style: (() => { try { return localStorage.getItem('jax.c2zone') === 'PURPLE' ? 'PURPLE' : 'ORANGE'; } catch (e) { return 'ORANGE'; } })(),
  U: { uZoneR: { value: new THREE.Vector4(144, 144, 240, 240) }, uZoneOn: { value: 0 }, uZoneTex: { value: null } }, n: 0 };
const CT2ZROLE = 'float zRole(float st, float top) { if (top > .5 && !(st > 9.5)) return 4.; if (st < .5) return 0.; if (st < 1.5) return 3.; if (st < 3.5) return 1.; if (st < 4.5) return 2.; if (st < 5.5) return 8.; if (st < 6.5) return 3.; if (st < 7.5) return 6.; if (st < 8.5) return 7.; if (st < 9.5) return 1.; return 5.; }\n' +
  'vec3 zTex(float role, vec2 u) { float col = mod(role, 3.), row = floor(role / 3.); vec2 q = vec2((col + .02 + fract(u.x) * .96) / 3., (2. - row + .02 + fract(u.y) * .96) / 3.); return texture2D(uZoneTex, q).rgb; }\n' +
  'float zIn(vec3 W) { return uZoneOn * step(uZoneR.x, W.x) * step(W.x, uZoneR.z) * step(uZoneR.y, W.z) * step(W.z, uZoneR.w); }\n';
function ct2ZonePatch(mat) { if (!mat || mat.userData.c2z) return; mat.userData.c2z = 1; const prev = mat.onBeforeCompile, pk = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, CT2Z.U);
    const head = 'uniform vec4 uZoneR; uniform float uZoneOn; uniform sampler2D uZoneTex;\n' + CT2ZROLE;
    if (sh.fragmentShader.includes('diffuseColor.rgb *= pc; }')) {   /* the PJ block families (pjMat / pjMatI) */
      const st = sh.fragmentShader.includes('vPSt >= 0. ? vPSt : uStyle') ? '(vPSt >= 0. ? vPSt : uStyle)' : 'uStyle';
      sh.fragmentShader = head + sh.fragmentShader.replace('diffuseColor.rgb *= pc; }', `if (zIn(vPW) > .5) { float zr = zRole(${st}, vPT); vec3 zt = zTex(zr, vPU);
          diffuseColor.rgb = zt * .92; float hot = smoothstep(.72, .95, zt.r) * step(zt.b, .35) * (zr == 1. || zr == 7. || zr == 2. ? 1. : .15);
          pjG = vec3(1., .42, .07) * dot(pjG, vec3(.45)) * 1.3 + vec3(1., .5, .12) * hot * .55; } else diffuseColor.rgb *= pc; }`); CT2Z.n++; }
    else if (sh.fragmentShader.includes('diffuseColor.rgb *= mix(vec3(1.), t / .31, .9); }')) {   /* the painted 'base' cells (block_atlas): orange-tinted in the zone */
      sh.fragmentShader = head + 'varying vec3 vZW;\n' + sh.fragmentShader.replace('diffuseColor.rgb *= mix(vec3(1.), t / .31, .9); }', 'if (zIn(vZW) > .5) diffuseColor.rgb = (t / .31) * vec3(.95, .42, .14) * .8; else diffuseColor.rgb *= mix(vec3(1.), t / .31, .9); }');
      sh.vertexShader = 'varying vec3 vZW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 zw = vec4(transformed, 1.);\n #ifdef USE_INSTANCING\n zw = instanceMatrix * zw;\n #endif\n vZW = (modelMatrix * zw).xyz; }'); CT2Z.n++; }
    else if (sh.fragmentShader.includes('#include <color_fragment>')) {   /* any other block family (the kit stone / moss / tile, crates): its own paint, warmed into the orange family */
      sh.fragmentShader = head + 'varying vec3 vZW;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (zIn(vZW) > .5) { float zl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(.95, .4, .1), vec3(1., .62, .25), smoothstep(.2, .7, zl)) * (.35 + zl * 1.3); }');
      sh.vertexShader = 'varying vec3 vZW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 zw = vec4(transformed, 1.);\n #ifdef USE_INSTANCING\n zw = instanceMatrix * zw;\n #endif\n vZW = (modelMatrix * zw).xyz; }'); CT2Z.n++; } };
  mat.customProgramCacheKey = () => (pk ? pk.call(mat) : '') + '|c2zone1'; mat.needsUpdate = true; }
function ct2ZoneSet(style) { CT2Z.style = style === 'PURPLE' ? 'PURPLE' : 'ORANGE'; CT2Z.U.uZoneOn.value = CT2Z.style === 'ORANGE' ? 1 : 0; try { localStorage.setItem('jax.c2zone', CT2Z.style); } catch (e) {} return CT2Z.style; }
if (C2_READY_ON()) { const T = painted('block_atlas_orange'); T.wrapS = T.wrapT = THREE.ClampToEdgeWrapping; T.anisotropy = 4; CT2Z.U.uZoneTex.value = T; ct2ZoneSet(CT2Z.style);
  for (const k in FAM) if (FAM[k] && FAM[k].material) ct2ZonePatch(FAM[k].material);
  for (const k in FMTEX.M) ct2ZonePatch(FMTEX.M[k]); fmTexMat = (fx => function (fam) { const m = fx.apply(this, arguments); ct2ZonePatch(m); return m; })(fmTexMat);   /* the street kit's textured pieces (pillars, posts, kerbs in plate / concrete / metal) */
  famMesh = (fm => function (name) { const m = fm.apply(this, arguments); if (m && m.material) ct2ZonePatch(m.material); return m; })(famMesh);
  setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'ZONE STYLE: ' + CT2Z.style + ' (the blocks round the tile)'; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ct2ZoneSet(CT2Z.style === 'ORANGE' ? 'PURPLE' : 'ORANGE'); l(); }); perfRow('MISC', b); if (window.JAX) { window.JAX.ct2Zone = ct2ZoneSet; window.JAX.CT2Z = CT2Z; } }, 0); }
function C2_READY_ON() { return CT2.on; }
C2_READY = true;
setTimeout(() => { if (window.JAX) window.JAX.CT2 = CT2; if (typeof perfRow !== 'function' || !CT2.on) return; const d = document.createElement('div'), l = () => { const L = CT2.plats[0]; d.textContent = 'CITY 2: ' + CT2.tiles.length + ' tile(s) -- ' + CT2.tiles.map(t => t.T.id + ' @' + t.cx + ',' + t.cz).join(', ') + (L ? ' -- platform x ' + L.x.toFixed(1) + ', rides ' + L.rides : '') + (CT2.err ? ' -- ' + CT2.err : ''); }; l(); setInterval(l, 1000); perfRow('MISC', d); }, 0);
