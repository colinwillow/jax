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
  { const T = c2Pick(cx, cz); if (T) { gm('pre'); yield* c2TileChunk(ch, T); gm('tile'); recording = false; CUR = null; yield 1;   /* (12q CITY2) a TILE takes the chunk's lot: no pieces / props / hives here */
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

// ---- THE TILE REGISTRY: ONE ROW A TILE. Adding a tile = one row here + its build function (docs/TILES.md "Adding a tile").
//   id, name, what (plain words), faces (W / E / N / S of the tile as built: open, path verb, h = height in m), weight (how often TILE FILL picks it,
//   1 = normal), build (a generator function* (ch, t, P, cs): P(u, v) turns tile-local metres into world x / z, so the same build serves both ways round),
//   status. N is -z, W is -x. A tile is built along its own u axis (W -> E); the fill may lay it FLIPPED (u along z), which swaps W <-> N and E <-> S.
const CT2T = {
  MOVPLAT: { id: 'MOVPLAT', name: 'MOVING PLATFORM', what: 'two 2 m ledges 17 m apart, too far to jump; a plated deck glides between them and carries her across',
    faces: { W: { open: true, path: 'jump', h: 2 }, E: { open: true, path: 'jump', h: 2 }, N: { open: false }, S: { open: false } }, weight: 1, build: c2MovPlat, status: 'built (tile 1); Colin: "looks fine"' },
};
CT2.tiles.push({ cx: 6, cz: 6, T: CT2T.MOVPLAT, rot: 0, hand: 1 });   /* the hand-placed one (her start is on its W street) */
// ---- TILE FILL (Colin, Dec 18: "the world just choose one of those for every block"). Perf MISC: TILE FILL OFF / SOME (1 in 3 lots) / ALL (default here).
// Every city lot (one chunk) picks a tile from the registry at random, SEEDED by its chunk (so a lot streamed out + back in is the same tile), turned the
// way its faces best meet its neighbours' first choice: an open face against an open face (the same verb, heights within 0.5 m) scores +1, an open face
// into a neighbour tile's closed side (a dead end) -1, a street lot next door 0. Both ways round negative -> a plain city lot. The hub stays the story city.
const CT2F = { mode: (() => { try { return localStorage.getItem('jax.c2fill') || 'ALL'; } catch (e) { return 'ALL'; } })(), seed: 9137, hubR: 3.5, n: { tile: 0, plain: 0, dead: 0, flip: 0 }, picked: new Map() };
const C2OPP = { W: 'E', E: 'W', N: 'S', S: 'N' }, C2DIR = { W: [-1, 0], E: [1, 0], N: [0, -1], S: [0, 1] }, C2FLIP = { W: 'N', N: 'W', E: 'S', S: 'E' };
function c2Hash(cx, cz, k) { let h = (cx * 374761393 + cz * 668265263 + k * 2147483647 + CT2F.seed * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function c2Face(T, rot, side) { return T.faces[rot ? C2FLIP[side] : side] || { open: false }; }
function c2Raw(cx, cz) { for (const t of CT2.tiles) if (t.cx === cx && t.cz === cz) return t; if (CT2F.mode === 'OFF' || Math.hypot(cx, cz) < CT2F.hubR) return null;
  if (CT2F.mode === 'SOME' && c2Hash(cx, cz, 1) > 1 / 3) return null; const rows = Object.values(CT2T).filter(T => T.weight > 0); if (!rows.length) return null;
  let W = 0; for (const T of rows) W += T.weight; let u = c2Hash(cx, cz, 2) * W, T = rows[rows.length - 1]; for (const r of rows) { if ((u -= r.weight) < 0) { T = r; break; } }
  return { cx, cz, T, rot: c2Hash(cx, cz, 3) < .5 ? 0 : 1 }; }
function c2Score(T, rot, cx, cz) { let sc = 0; for (const side of ['W', 'E', 'N', 'S']) { const f = c2Face(T, rot, side), [dx, dz] = C2DIR[side], nb = c2Raw(cx + dx, cz + dz); if (!nb || !f.open) continue;
    const g = c2Face(nb.T, nb.rot, C2OPP[side]); if (!g.open) sc -= 1; else if ((g.path === f.path || g.path === 'walk' || f.path === 'walk') && Math.abs((g.h || 0) - (f.h || 0)) <= .5) sc += 1; } return sc; }
function c2Pick(cx, cz) { const raw = c2Raw(cx, cz); if (!raw) return null; if (raw.hand) return raw; const k = cx + ',' + cz;
  const a = c2Score(raw.T, raw.rot, cx, cz), b = c2Score(raw.T, 1 - raw.rot, cx, cz), rot = b > a ? 1 - raw.rot : raw.rot, best = Math.max(a, b);
  if (best < 0) { if (!CT2F.picked.has(k)) { CT2F.n.dead++; CT2F.n.plain++; } CT2F.picked.set(k, 'plain'); return null; }
  if (!CT2F.picked.has(k)) { CT2F.n.tile++; if (rot !== raw.rot) CT2F.n.flip++; } CT2F.picked.set(k, raw.T.id + (rot ? '/flip' : '')); return { cx, cz, T: raw.T, rot }; }
function* c2TileChunk(ch, t) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2; t.x0 = x0; t.z0 = z0; ch.tile = t;
  const P = t.rot ? (u, v) => [x0 + v, z0 + u] : (u, v) => [x0 + u, z0 + v]; yield* t.T.build(ch, t, P, cs); }
// a hazard-stripe texture (the pink / black tape of his screenshots), shared
function c2Haz() { if (CT2.haz) return CT2.haz; const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#16101c'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#ff3fb4';
  for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4;
  return (CT2.haz = new THREE.MeshBasicMaterial({ map: T, color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false })); }
function c2Band(G, x0, y, z0, x1, z1, h = .32) { const w = Math.abs(x1 - x0) || .06, d = Math.abs(z1 - z0) || .06, g = new THREE.BoxGeometry(w, h, d); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.max(w, d) / 1.2); G.push(g); }
// ---- TILE 1: THE MOVING PLATFORM. Measured from the move table: her run is 6.8 m/s, a single jump 2.4 m up (~0.83 s air: ~5.6 m across), the double
// ~5.6 m up (~9 m across at a run). The two LEDGES are 2 m up (a single jump onto them from the street), 17 m apart -- out of reach of any jump, so the
// only way across is the DECK: 5 x 5 m, 2 m up (flush with the ledges), 0.8 s rest at each face, an eased 6 s glide between them. She rides it (its motion
// carries her, on foot or skates) and steps off onto the far ledge -- in on the W face, out on the E face. (Built in tile-local u (along) / v (across).)
function c2DeckKit() { if (CT2.kit) return CT2.kit; const D = 5, T = .5, pt = GTEX.plate.clone(); pt.needsUpdate = true; pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(D / 4, D / 4);
  const EG = []; c2Band(EG, -D / 2, -T / 2, -D / 2, D / 2, -D / 2, T + .02); c2Band(EG, -D / 2, -T / 2, D / 2, D / 2, D / 2, T + .02); c2Band(EG, -D / 2, -T / 2, -D / 2, -D / 2, D / 2, T + .02); c2Band(EG, D / 2, -T / 2, -D / 2, D / 2, D / 2, T + .02);
  const PG = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new THREE.CylinderGeometry(.22, .3, .34, 10); g.translate(sx * (D / 2 - .6), -T - .17, sz * (D / 2 - .6)); PG.push(g); }
  return (CT2.kit = { D, T, top: new THREE.BoxGeometry(D, T, D).translate(0, -T / 2, 0), topM: new THREE.MeshStandardMaterial({ color: 0xb8aec8, map: pt, roughness: .65, metalness: .4 }), band: mergeGeometries(EG),
    glow: new THREE.BoxGeometry(D - 1.2, .06, D - 1.2).translate(0, -T - .04, 0), glowM: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2, 2.6), toneMapped: false }),
    pods: mergeGeometries(PG), podM: new THREE.MeshStandardMaterial({ color: 0x2c2a38, metalness: .7, roughness: .4, emissive: 0xff2fa0, emissiveIntensity: .5 }) }); }
function* c2MovPlat(ch, t, P, cs) { const H = GRID.road / 2 + GRID.side, i0 = H + .2, i1 = cs - H - .2, vc = cs / 2, LD = 4, LW = 8, h = 2;   /* inside the sidewalks */
  const sid = newSid(), cell = (u, y, v, fam) => { const [x, z] = P(u, v); addCell(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL), FAMCOL[fam] || 0x56525e, sid, fam); };
  for (const [l0, l1] of [[i0, i0 + LD], [i1 - LD, i1]]) { for (let u = l0 + CELL / 2; u < l1; u += CELL) for (let v = vc - LW / 2 + CELL / 2; v < vc + LW / 2; v += CELL) for (let y = CELL / 2; y < h; y += CELL) {
        const top = y + CELL > h - 1e-3, edge = u < l0 + CELL || u > l1 - CELL || v < vc - LW / 2 + CELL || v > vc + LW / 2 - CELL; if (!top && !edge) continue;   /* hollow: shell + deck */
        cell(u, y, v, top ? (edge ? 'pj2' : 'pj0') : y < CELL ? 'pj5' : 'pj10'); } yield 1; }   /* the LEDGES: our blocks (breakable), hazard sides, a magenta rim */
  const G = []; for (const lu of [i0 + LD, i1 - LD]) { const [ax, az] = P(lu, vc - LW / 2), [bx, bz] = P(lu, vc + LW / 2); c2Band(G, ax, h - .16, az, bx, bz); }   /* tape on the ledges' gap faces */
  const tape = new THREE.Mesh(mergeGeometries(G), c2Haz()); G.forEach(g => g.dispose()); scene.add(tape); ch.decor.push(tape);
  /* the DECK (shared geometry + materials across every tile): plating on top, tape round its edge, a thruster glow + pods under it */
  const K = c2DeckKit(), D = K.D, deck = new THREE.Group(); const top = new THREE.Mesh(K.top, K.topM); top.castShadow = top.receiveShadow = true; deck.add(top);
  deck.add(new THREE.Mesh(K.band, c2Haz())); deck.add(new THREE.Mesh(K.glow, K.glowM)); deck.add(new THREE.Mesh(K.pods, K.podM)); deck.userData.shared = 1;
  const ua = i0 + LD + D / 2 + .05, ub = i1 - LD - D / 2 - .05, ax = t.rot ? 'z' : 'x', [wx, wz] = P(ua, vc), along0 = t.rot ? t.z0 : t.x0, cross = t.rot ? wx : wz;
  deck.position.set(wx, GRID.y + h, wz); scene.add(deck); ch.decor.push(deck);
  const st = { min: new THREE.Vector3(wx - D / 2, GRID.y + h - K.T, wz - D / 2), max: new THREE.Vector3(wx + D / 2, GRID.y + h, wz + D / 2), m: null, surf: 'metal', c2: 1 }; STATIC.push(st); (ch.hw = ch.hw || []).push(st);
  const Pl = { deck, st, ax, xa: along0 + ua, xb: along0 + ub, y: GRID.y + h, D, zc: cross, t: c2Hash(ch.cx, ch.cz, 5) * 13.6, rest: .8, glide: 6, x: along0 + ua, dx: 0, ch, rides: 0, crossed: false };
  CT2.plats.push(Pl); t.plat = Pl; t.ledgeW = [along0 + i0, along0 + i0 + LD]; t.ledgeE = [along0 + i1 - LD, along0 + i1]; t.h = h; t.zc = cross; }
// the platforms' motion (every frame): rest, glide (eased), rest, glide back; one CARRIES her when she stands on it. ax: the axis it slides along.
function c2Tick(dt) { const P = player; for (let i = CT2.plats.length - 1; i >= 0; i--) { const L = CT2.plats[i]; if (chunks.get(L.ch.cx + ',' + L.ch.cz) !== L.ch) { CT2.plats.splice(i, 1); continue; }
    const cyc = 2 * (L.rest + L.glide); L.t = (L.t + dt) % cyc; let u; const a = L.t; if (a < L.rest) u = 0; else if (a < L.rest + L.glide) { const f = (a - L.rest) / L.glide; u = f * f * (3 - 2 * f); } else if (a < 2 * L.rest + L.glide) u = 1; else { const f = (a - 2 * L.rest - L.glide) / L.glide; u = 1 - f * f * (3 - 2 * f); }
    const cr = L.ax === 'x' ? 'z' : 'x', nx = L.xa + (L.xb - L.xa) * u; L.dx = nx - L.x; L.x = nx; L.deck.position[L.ax] = nx; L.st.min[L.ax] = nx - L.D / 2; L.st.max[L.ax] = nx + L.D / 2;
    const on = P && Math.abs(P.pos[L.ax] - nx) < L.D / 2 + .1 && Math.abs(P.pos[cr] - L.zc) < L.D / 2 + .1 && Math.abs(P.pos.y - L.y) < .3 && (P.grounded || (P.sk && P.sk.gnd));
    if (on) { P.pos[L.ax] += L.dx; if (!L.on) L.rides++; } L.on = on; if (on && u > .98) L.crossed = true; } }
// the start: her on the W face's street, facing the tile
function c2Place(P) { const t = CT2.tiles[0]; if (!t || !P) return; const cs = CH.size, x = t.cx * cs - cs / 2 + 1.5, z = t.cz * cs; P.pos.set(x, .1, z); P.vel.set(0, 0, 0); P.yaw = Math.PI / 2; try { camYaw = P.yaw; } catch (e) {} CT2.placed = true; }
if (CT2.on) { genChunkG = c2GenChunkG;   /* the swap (only here, only under ?sb=city2) */
  update = (up => function (dt) { const r = up.apply(this, arguments); if (CT2.fog) { scene.fog.near = CT2.fog[0]; scene.fog.far = CT2.fog[1]; } /* debug (aerial frames): JAX.CT2.fog = [near, far] */ try { if (!selecting && player) { if (!CT2.placed || (CT2.hold = (CT2.hold || 0) + dt) < 3) { if (Math.hypot(player.pos.x - (CT2.tiles[0].cx * CH.size - 14.5), player.pos.z - CT2.tiles[0].cz * CH.size) > 4 && (CT2.hold || 0) < 3) c2Place(player); CT2.placed = true; } c2Tick(dt); } } catch (e) { if (!CT2.err) { CT2.err = String(e && e.message || e); console.warn('city2', e); } } return r; })(update); }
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
setTimeout(() => { if (window.JAX) window.JAX.CT2 = CT2; window.JAX.CT2F = CT2F; window.JAX.CT2T = CT2T; if (typeof perfRow !== 'function' || !CT2.on) return; const d = document.createElement('div'), l = () => { const L = CT2.plats[0]; d.textContent = 'CITY 2: ' + Object.keys(CT2T).length + ' tile type(s); fill ' + CT2F.mode + ': ' + CT2F.n.tile + ' tile lots (' + CT2F.n.flip + ' flipped), ' + CT2F.n.plain + ' plain (dead ends)' + (L ? ' -- platform x ' + L.x.toFixed(1) + ', rides ' + L.rides : '') + (CT2.err ? ' -- ' + CT2.err : ''); }; l(); setInterval(l, 1000); perfRow('MISC', d);
  const b = document.createElement('button'), M = ['OFF', 'SOME', 'ALL'], bl = () => b.textContent = 'TILE FILL: ' + CT2F.mode + (CT2F.mode === 'ALL' ? ' (every lot a tile)' : CT2F.mode === 'SOME' ? ' (1 lot in 3)' : ' (story-city lots + the one hand tile)') + ' -- reload to rebuild';
  bl(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CT2F.mode = M[(M.indexOf(CT2F.mode) + 1) % 3]; try { localStorage.setItem('jax.c2fill', CT2F.mode); } catch (e) {} bl(); }); perfRow('MISC', b); }, 0);
