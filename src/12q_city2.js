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
  if (bkChunkSkip(cx, cz) || (typeof arnChunkSkip === 'function' && arnChunkSkip(cx, cz)) || (typeof conChunkSkip === 'function' && conChunkSkip(cx, cz)) || (typeof w1ChunkSkip === 'function' && w1ChunkSkip(cx, cz)) /* (12s) WORLD 1: the sector floats in the void */ /* (05za) the Construct: its own dimension */) { ch.skip = 1; return ch; }   /* + (05y) the ball arena's ground */   /* (05m) the bike's track zone (?sb=bike) stays clear */   /* (05m) the bike's track zone (?sb=bike) stays clear */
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
    faces: { W: { open: true, path: 'jump', h: 2 }, E: { open: true, path: 'jump', h: 2 }, N: { open: false }, S: { open: false } }, weight: 1, build: c2MovPlat, status: 'built (tile 1); Colin: "looks fine"', sheet: 'A / [01]' },
  STAIRS: { id: 'STAIRS', name: 'SCAFFOLD STAIRS', what: 'a steel stair up 6 m on scaffold to a deck, then two breakaway slabs stepping down toward the E street', sheet: 'B / [02]',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'jump', h: 4 }, N: { open: false }, S: { open: false } }, weight: 1, build: c2Stairs, status: 'built (batch 1)' },
  ROADWAY: { id: 'ROADWAY', name: 'RAISED ROADWAY', what: 'a 6 m road deck 3 m up with ramps to both streets: ride it over, or walk under it', sheet: 'D / [04]',
    faces: { W: { open: true, path: 'ride', h: 0 }, E: { open: true, path: 'ride', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Road, status: 'built (batch 1)' },
  POND: { id: 'POND', name: 'POND + HILL', what: 'a terraced mossy hill to climb (4 m lookout) and a pond with a stone rim and lily pads', sheet: 'E / [05]',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Pond, status: 'built (batch 1)' },
  BREAK: { id: 'BREAK', name: 'BREAKAWAY PLATFORMS', what: 'two 3 m ledges and four slabs between them that shake and drop a beat after she lands (back 4.5 s later)', sheet: 'G / [07]',
    faces: { W: { open: true, path: 'jump', h: 3 }, E: { open: true, path: 'jump', h: 3 }, N: { open: false }, S: { open: false } }, weight: 1, build: c2Break, status: 'built (batch 1)' },
  ROPE: { id: 'ROPE', name: 'ROPE BRIDGE', what: 'two 7 m towers (a stair up each) and a sagging plank-and-rope bridge between them', sheet: 'sky [03]',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: false }, S: { open: false } }, weight: 1, build: c2Rope, status: 'built (batch 2)' },
  TOWER: { id: 'TOWER', name: 'MOORING TOWER', what: 'a slim 13 m mast with a spiral stair round it to a lit lookout deck: the climb + a landmark', sheet: 'sky [02]',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: .7, build: c2Tower, status: 'built (batch 2)' },
  OUTPOST: { id: 'OUTPOST', name: 'SOLAR OUTPOST', what: 'a two-storey outpost with lit windows, an outside stair to a roof deck with solar panels, a lower wing to drop onto', sheet: 'sky [07] / city H',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: false } }, weight: 1, build: c2Outpost, status: 'built (batch 2)' },
  WIND: { id: 'WIND', name: 'WIND TURBINES', what: 'a railed deck with three slender turbines, blades turning, tips blinking: a landmark plaza', sheet: 'sky [08]',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: false }, S: { open: false } }, weight: .7, build: c2Wind, status: 'built (batch 2)' },
  CONVEYOR: { id: 'CONVEYOR', name: 'CONVEYOR + SMELTER', what: 'two belts running opposite ways that CARRY her, a glowing smelter with a stair onto its roof, robot-arm posts', sheet: 'factory [02] / F3',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Conv, status: 'built (batch 3)' },
  SKATE: { id: 'SKATE', name: 'SKATE PLAZA', what: 'a painted pad with a funbox, two kickers (real launches), a coped ledge, manual pads and two GRIND RAILS', sheet: '(his skate verb)',
    faces: { W: { open: true, path: 'skate', h: 0 }, E: { open: true, path: 'skate', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Skate, status: 'built (batch 3)' },
  COLLAPSE: { id: 'COLLAPSE', name: 'COLLAPSED WALKWAY', what: 'a 2.5 m walkway on posts whose middle has come apart: two breakaway slabs, a 1.6 m gap over a rope net', sheet: 'F7 (collapsed hazard breakaway)',
    faces: { W: { open: true, path: 'walk', h: 0 }, E: { open: true, path: 'walk', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Collapse, status: 'built (batch 3)' },
  BOWL: { id: 'BOWL', name: 'SKATE BOWL', what: 'four 2.4 m quarter pipes round a flat bottom, a coped deck, ramps up from the W / E streets, two grind rails on the rim', sheet: '(his skate verb)',
    faces: { W: { open: true, path: 'skate', h: 0 }, E: { open: true, path: 'skate', h: 0 }, N: { open: true, path: 'walk', h: 0 }, S: { open: true, path: 'walk', h: 0 } }, weight: 1, build: c2Bowl, status: 'built (batch 3b)' },
};
CT2.tiles.push({ cx: 6, cz: 6, T: CT2T.MOVPLAT, rot: 0, hand: 1 });   /* the hand-placed one (her start is on its W street) */
// ---- TILE FILL (Colin, Dec 18: "the world just choose one of those for every block"). Perf MISC: TILE FILL OFF / SOME (1 in 3 lots) / ALL (default here).
// Every city lot (one chunk) picks a tile from the registry at random, SEEDED by its chunk (so a lot streamed out + back in is the same tile), turned the
// way its faces best meet its neighbours' first choice: an open face against an open face (the same verb, heights within 0.5 m) scores +1, an open face
// into a neighbour tile's closed side (a dead end) -1, a street lot next door 0. Both ways round at -2 or worse -> a plain city lot (one dead
// end is just a closed side; Dec 18: half the lots went plain at < 0). The hub stays the story city.
const CT2F = { mode: (() => { try { return localStorage.getItem('jax.c2fill') || 'ALL'; } catch (e) { return 'ALL'; } })(), seed: 9137, hubR: 3.5, n: { tile: 0, plain: 0, dead: 0, flip: 0 }, picked: new Map(), only: (() => { try { return localStorage.getItem('jax.c2only') || ''; } catch (e) { return ''; } })() };   /* only: debug / preview -- jax.c2only = a tile id fills every lot with that tile */
const C2OPP = { W: 'E', E: 'W', N: 'S', S: 'N' }, C2DIR = { W: [-1, 0], E: [1, 0], N: [0, -1], S: [0, 1] }, C2FLIP = { W: 'N', N: 'W', E: 'S', S: 'E' };
function c2Hash(cx, cz, k) { let h = (cx * 374761393 + cz * 668265263 + k * 2147483647 + CT2F.seed * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function c2Face(T, rot, side) { return T.faces[rot ? C2FLIP[side] : side] || { open: false }; }
function c2Raw(cx, cz) { for (const t of CT2.tiles) if (t.cx === cx && t.cz === cz) return t; if (CT2F.mode === 'OFF' || Math.hypot(cx, cz) < CT2F.hubR) return null;
  if (CT2F.mode === 'SOME' && c2Hash(cx, cz, 1) > 1 / 3) return null; const only = CT2F.only && CT2T[CT2F.only], rows = only ? [only] : Object.values(CT2T).filter(T => T.weight > 0); if (!rows.length) return null;
  let W = 0; for (const T of rows) W += T.weight; let u = c2Hash(cx, cz, 2) * W, T = rows[rows.length - 1]; for (const r of rows) { if ((u -= r.weight) < 0) { T = r; break; } }
  return { cx, cz, T, rot: c2Hash(cx, cz, 3) < .5 ? 0 : 1 }; }
function c2Score(T, rot, cx, cz) { let sc = 0; for (const side of ['W', 'E', 'N', 'S']) { const f = c2Face(T, rot, side), [dx, dz] = C2DIR[side], nb = c2Raw(cx + dx, cz + dz); if (!nb || !f.open) continue;
    const g = c2Face(nb.T, nb.rot, C2OPP[side]); if (!g.open) sc -= 1; else if ((g.path === f.path || g.path === 'walk' || f.path === 'walk') && Math.abs((g.h || 0) - (f.h || 0)) <= .5) sc += 1; } return sc; }
function c2Pick(cx, cz) { const raw = c2Raw(cx, cz); if (!raw) return null; if (raw.hand) return raw; const k = cx + ',' + cz;
  const a = c2Score(raw.T, raw.rot, cx, cz), b = c2Score(raw.T, 1 - raw.rot, cx, cz), rot = b > a ? 1 - raw.rot : raw.rot, best = Math.max(a, b);
  if (best <= -2) { if (!CT2F.picked.has(k)) { CT2F.n.dead++; CT2F.n.plain++; } CT2F.picked.set(k, 'plain'); return null; }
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
    if (on) { P.pos[L.ax] += L.dx; if (!L.on) L.rides++; } L.on = on; if (on && u > .98) L.crossed = true; } c2CrumbTick(dt); c2SpinTick(dt); c2BeltTick(dt); }
// ---- BATCH 1 from his sheets (Dec 18: "eight sheets, 12 tiles each -- when are we gonna start building those?"): B STAIRS, D ROADWAY, E POND + HILL,
// G BREAKAWAY. All built in tile-local metres (u along W -> E, v across, the streets on the edges: the interior is u / v 4.3 .. 27.7), from our painted
// blocks (01 fmMesh: one draw a style a tile, no cell budget), box colliders (ch.hw), linear ramps on the jump kit's surface (JK.ramps: she walks them
// on 20 cm steps, the skates + bike ride them), shared materials. Each tile's sketch is on images/reference/tiles/voxel_grid_layout_AtoG.jpg.
function c2Kit() { if (CT2.M) return CT2.M; const road = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#4d4858'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 1400; i++) { const k = 60 + Math.random() * 60; g.fillStyle = `rgba(${k},${k - 6},${k + 14},.35)`; g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2); } g.fillStyle = '#e8e4ee'; g.fillRect(8, 0, 2, 256); g.fillRect(54, 0, 2, 256);   /* (Dec 18: "don't read dark") painted asphalt, white edge lines */
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${150 + Math.random() * 60},${140 + Math.random() * 50},${170 + Math.random() * 50},${Math.random() * .08})`; g.fillRect(Math.random() * 64, Math.random() * 256, 2, 2); }
    g.fillStyle = '#ff4fc0'; g.fillRect(30, 20, 4, 90); g.fillStyle = '#5ae8ff'; g.fillRect(2, 0, 3, 256); g.fillRect(59, 0, 3, 256); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = T.wrapT = THREE.RepeatWrapping; return T; })();
  return (CT2.M = { road: new THREE.MeshStandardMaterial({ map: road, roughness: .75, metalness: .05, color: 0xd8d2e4 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2, 2.6), toneMapped: false }),
    water: new THREE.MeshStandardMaterial({ color: 0x1c5e78, roughness: .08, metalness: .35, transparent: true, opacity: .86, emissive: 0x0a2a3a, emissiveIntensity: .6 }), bed: new THREE.MeshBasicMaterial({ color: 0x0c1a24 }),
    pad: new THREE.MeshStandardMaterial({ color: 0x4f8a3c, roughness: .7 }), slab: new THREE.BoxGeometry(1, 1, 1) }); }
function c2W(P, u0, y0, v0, u1, y1, v1) { const [ax, az] = P(u0, v0), [bx, bz] = P(u1, v1); return [Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz)]; }   /* a tile-local box -> a world AABB */
function c2Solid(ch, b, surf = 'concrete') { const st = { min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), m: null, surf, c2: 1 }; STATIC.push(st); (ch.hw = ch.hw || []).push(st); return st; }
function c2Fm(ch, boxes, style, tint) { if (!boxes.length) return null; const m = fmMesh(boxes, style, tint); scene.add(m); ch.decor.push(m); return m; }
function c2Dir(t, du, dv) { return t.rot ? [dv, du] : [du, dv]; }   /* a tile-local direction -> world (dx, dz) */
// a straight ramp (u0, v): its foot; du +1 / -1 along u, or dv: along v. The jump kit's analytic surface + her walking steps; returns its slab geometry
function c2Ramp(ch, t, P, u0, v0, y0, du, dv, len, H, wid, G, thick = .3) { const [sx, sz] = P(u0, v0), [dx, dz] = c2Dir(t, du, dv);
  const R = { x0: sx, z0: sz, dx, dz, len, wid, H, prof: 0, jump: 0, y0, c2: 1 }, ex = [sx, sx + dx * len], ez = [sz, sz + dz * len];
  R.bx0 = Math.min(...ex) - (dz ? wid / 2 : 0); R.bx1 = Math.max(...ex) + (dz ? wid / 2 : 0); R.bz0 = Math.min(...ez) - (dx ? wid / 2 : 0); R.bz1 = Math.max(...ez) + (dx ? wid / 2 : 0); JK.ramps.push(R); (ch.jk = ch.jk || []).push(R);
  const n = Math.ceil(H / .2); for (let i = 0; i < n; i++) { const a = len * i / n, p0 = [sx + dx * a, sz + dz * a], p1 = [sx + dx * len, sz + dz * len], top = y0 + H * (i + .5) / n;
    const st = { min: new THREE.Vector3(Math.min(p0[0], p1[0]) - (dz ? wid / 2 : 0), y0, Math.min(p0[1], p1[1]) - (dx ? wid / 2 : 0)), max: new THREE.Vector3(Math.max(p0[0], p1[0]) + (dz ? wid / 2 : 0), top, Math.max(p0[1], p1[1]) + (dx ? wid / 2 : 0)), m: null, bk: 1, jk: 1, surf: 'concrete', c2: 1 };
    STATIC.push(st); (ch.hw = ch.hw || []).push(st); }
  const Ls = Math.hypot(len, H), g = new THREE.BoxGeometry(wid, thick, Ls); g.rotateX(-Math.atan2(H, len)); g.translate(0, H / 2 - thick / 2, len / 2);
  { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * Ls / 8); } g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(sx, y0 + GRID.y, sz)); if (G) G.push(g); return g; }
// a BREAKAWAY slab: it holds a beat after she lands (shakes), drops, and is back 4.5 s later. Its box is out of STATIC while it's gone.
function c2Crumb(ch, P, uc, vc, y, w) { const K = c2Kit(), [x, z] = P(uc, vc), g = new THREE.Group(), top = new THREE.Mesh(K.slab, new THREE.MeshStandardMaterial({ color: 0x6a6478, roughness: .7, metalness: .3 }));
  top.scale.set(w, .35, w); top.position.y = -.175; top.castShadow = top.receiveShadow = true; g.add(top); const band = new THREE.Mesh(K.slab, c2Haz()); band.scale.set(w + .04, .16, w + .04); band.position.y = -.2; g.add(band);
  g.position.set(x, y + GRID.y, z); scene.add(g); ch.decor.push(g); const st = c2Solid(ch, [x - w / 2, y + GRID.y - .35, z - w / 2, x + w / 2, y + GRID.y, z + w / 2], 'metal');
  const C = { g, st, ch, x, z, y: y + GRID.y, w, state: 0, t: 0, vy: 0, mat: top.material, falls: 0 }; (CT2.crumbs = CT2.crumbs || []).push(C); return C; }
function c2CrumbTick(dt) { const P = player, L = CT2.crumbs || []; for (let i = L.length - 1; i >= 0; i--) { const C = L[i]; if (chunks.get(C.ch.cx + ',' + C.ch.cz) !== C.ch) { L.splice(i, 1); continue; }
    const on = C.state === 0 && P && Math.abs(P.pos.x - C.x) < C.w / 2 + .1 && Math.abs(P.pos.z - C.z) < C.w / 2 + .1 && Math.abs(P.pos.y - C.y) < .3 && P.grounded;
    if (C.state === 0 && on) { C.state = 1; C.t = 0; }
    else if (C.state === 1) { C.t += dt; const k = C.t / .55; C.g.position.set(C.x + Math.sin(C.t * 60) * .05 * k, C.y + Math.sin(C.t * 47) * .03 * k, C.z + Math.cos(C.t * 53) * .05 * k); C.mat.emissive.setRGB(.6 * k, .05 * k, .3 * k);
      if (C.t > .55) { C.state = 2; C.t = 0; C.vy = 0; C.falls++; const j = STATIC.indexOf(C.st); if (j >= 0) STATIC.splice(j, 1); try { sfxSet('clang', .3, .7, .8); } catch (e) {} } }
    else if (C.state === 2) { C.t += dt; C.vy -= 22 * dt; C.g.position.y += C.vy * dt; C.g.rotation.x += dt * 1.3; C.g.rotation.z += dt * .9; if (C.t > 1.3) { C.g.visible = false; C.state = 3; C.t = 0; } }
    else if (C.state === 3) { C.t += dt; if (C.t > 4.5 && !(P && Math.abs(P.pos.x - C.x) < C.w && Math.abs(P.pos.z - C.z) < C.w && Math.abs(P.pos.y - C.y) < 1.5)) { C.state = 0; C.g.visible = true; C.g.position.set(C.x, C.y, C.z); C.g.rotation.set(0, 0, 0); C.mat.emissive.setRGB(0, 0, 0); if (STATIC.indexOf(C.st) < 0) STATIC.push(C.st); } } } }
// TILE B: SCAFFOLD STAIRS + BREAKAWAY GANTRY. A steel stair (10 m run, up 6 m, yellow handrails) on scaffold posts to a 6 x 6 m deck; off its E end two
// breakaway slabs step down toward the E street (she drops the last metre or so). In W at the street, out E from ~4 m.
function* c2Stairs(ch, t, P, cs) { const vc = cs / 2, b5 = [], b6 = [], b3 = [], b0 = [], G = [];
  c2Ramp(ch, t, P, 5.5, vc, 0, 1, 0, 10, 6, 3, null, .2);   /* the stair's surface (its look is the treads below) */
  for (let i = 0; i < 20; i++) { const u = 5.5 + i * .5, y = (i + 1) * .3; b5.push(c2W(P, u, y - .14, vc - 1.5, u + .52, y, vc + 1.5)); }   /* treads */
  for (const sv of [-1.5, 1.5]) { for (let i = 0; i < 20; i++) { const u = 5.5 + i * .5, y = (i + 1) * .3; b3.push(c2W(P, u, y + .9, vc + sv - .05, u + .5, y + 1, vc + sv + .05)); } for (let i = 0; i < 20; i += 4) { const u = 5.6 + i * .5; b3.push(c2W(P, u, (i + 1) * .3, vc + sv - .05, u + .08, (i + 1) * .3 + 1, vc + sv + .05)); } }   /* handrails */
  b0.push(c2W(P, 15.5, 5.6, vc - 3, 21.5, 6, vc + 3)); c2Solid(ch, c2W(P, 15.5, GRID.y + 5.6, vc - 3, 21.5, GRID.y + 6, vc + 3), 'metal');   /* the deck */
  for (const u of [15.7, 18.5, 21.3]) for (const v of [vc - 2.8, vc + 2.8]) { b6.push(c2W(P, u - .15, 0, v - .15, u + .15, 5.6, v + .15)); c2Solid(ch, c2W(P, u - .15, 0, v - .15, u + .15, 5.6, v + .15), 'metal'); }   /* scaffold posts */
  for (const u of [8.5, 11.5, 14.5]) for (const v of [vc - 1.5, vc + 1.5]) b6.push(c2W(P, u - .1, 0, v - .1, u + .1, (u - 5.5) * .6, v + .1));   /* posts under the stair */
  for (const y of [2, 4]) { b6.push(c2W(P, 15.5, y, vc - 2.9, 21.5, y + .12, vc - 2.7)); b6.push(c2W(P, 15.5, y, vc + 2.7, 21.5, y + .12, vc + 2.9)); }   /* cross beams */
  for (const v of [vc - 3, vc + 3]) { b3.push(c2W(P, 15.5, 6.9, v - .05, 21.5, 7, v + .05)); for (const u of [15.6, 18.5, 21.4]) b3.push(c2W(P, u - .04, 6, v - .04, u + .04, 7, v + .04)); }   /* deck rails */
  c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b6, 6, [.9, .88, .98]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Fm(ch, b0, 0, [1, 1, 1]); yield 1;
  { const T = []; const [ax, az] = P(21.5, vc - 3), [bx, bz] = P(21.5, vc + 3); c2Band(T, ax, GRID.y + 5.84, az, bx, bz); const m = new THREE.Mesh(mergeGeometries(T), c2Haz()); T.forEach(g => g.dispose()); scene.add(m); ch.decor.push(m); }
  c2Crumb(ch, P, 24.1, vc, 5.3, 2.2); c2Crumb(ch, P, 27.1, vc, 4.4, 2); t.h = 6; }
// TILE D: RAISED ROADWAY. A 6 m road deck 3 m up, an 8 m ramp up from the W street and one down to the E street, side walls with a cyan lit top,
// four pillars -- ride it (bike / skates / truck) over the top, or walk N-S under it at street level.
function* c2Road(ch, t, P, cs) { const K = c2Kit(), vc = cs / 2, W = 6, H = 3, G = [], b2 = [], b6 = [], GL = [];
  c2Ramp(ch, t, P, 4.3, vc, 0, 1, 0, 8, H, W, G); c2Ramp(ch, t, P, 27.7, vc, 0, -1, 0, 8, H, W, G);
  { const g = new THREE.BoxGeometry(...(t.rot ? [W, .4, 15.4] : [15.4, .4, W])); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 15.4 / 8); if (!t.rot) g.rotateY(0); const [x, z] = P(16, vc); g.translate(x, H - .2 + GRID.y, z); G.push(g); }
  c2Solid(ch, c2W(P, 12.3, GRID.y + H - .4, vc - W / 2, 19.7, GRID.y + H, vc + W / 2), 'asphalt');
  for (const sv of [-1, 1]) { const v0 = vc + sv * (W / 2) + (sv < 0 ? -.3 : 0), v1 = v0 + .3; b2.push(c2W(P, 12.3, H - .4, v0, 19.7, H + .75, v1)); c2Solid(ch, c2W(P, 12.3, GRID.y + H, v0, 19.7, GRID.y + H + .75, v1));
    const [ax, az] = P(12.3, (v0 + v1) / 2), [bx, bz] = P(19.7, (v0 + v1) / 2), gl = new THREE.BoxGeometry(Math.abs(bx - ax) || .32, .06, Math.abs(bz - az) || .32); gl.translate((ax + bx) / 2, H + .78 + GRID.y, (az + bz) / 2); GL.push(gl); }
  for (const u of [13.2, 18.8]) for (const v of [vc - 2, vc + 2]) { b6.push(c2W(P, u - .4, 0, v - .4, u + .4, H - .4, v + .4)); c2Solid(ch, c2W(P, u - .4, 0, v - .4, u + .4, H - .4, v + .4)); }
  const rd = new THREE.Mesh(mergeGeometries(G.map(g => g.index ? g.toNonIndexed() : g)), K.road); G.forEach(g => g.dispose()); rd.castShadow = rd.receiveShadow = true; scene.add(rd); ch.decor.push(rd);
  const gm = new THREE.Mesh(mergeGeometries(GL), K.glow); GL.forEach(g => g.dispose()); scene.add(gm); ch.decor.push(gm); c2Fm(ch, b2, 2, [1, 1, 1]); c2Fm(ch, b6, 6, [.9, .88, .98]); yield 1; t.h = H; }
// TILE E: POND + HILL (natural). A terraced hill (four 1 m steps, mossy tops, stone sides: a CLIMB to a lookout) and a pond off its foot (three
// overlapping pools, a stone rim, lily pads). Open on all four sides at street level.
function* c2Pond(ch, t, P, cs) { const K = c2Kit(), body = [], caps = [], rim = [], hu = 20, hv = 11.5;
  for (const [r, h] of [[6.5, 1], [5, 2], [3.6, 3], [2.2, 4.2]]) for (let dv = -r + .5; dv < r; dv += 1) { const hw = Math.sqrt(Math.max(0, r * r - dv * dv)); if (hw < .6) continue;
      body.push(c2W(P, hu - hw, 0, hv + dv - .5, hu + hw, h - .12, hv + dv + .5)); caps.push(c2W(P, hu - hw, h - .12, hv + dv - .5, hu + hw, h, hv + dv + .5)); c2Solid(ch, c2W(P, hu - hw, 0, hv + dv - .5, hu + hw, h + GRID.y, hv + dv + .5), 'stone'); }
  c2Fm(ch, body, 0, [.82, .8, .9]); c2Fm(ch, caps, 0, [.55, 1.15, .45]); yield 1;
  const pools = [[10.5, 20, 4.2], [14, 22.5, 3], [8, 23.5, 2.6]], WG = [], BG = [];
  for (const [u, v, r] of pools) { const [x, z] = P(u, v), w = new THREE.CircleGeometry(r, 28); w.rotateX(-Math.PI / 2); w.translate(x, GRID.y + .07, z); WG.push(w); const b = new THREE.CircleGeometry(r + .25, 28); b.rotateX(-Math.PI / 2); b.translate(x, GRID.y + .03, z); BG.push(b);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, ru = u + Math.cos(a) * (r + .35), rv = v + Math.sin(a) * (r + .35), inside = pools.some(([u2, v2, r2]) => (u2 !== u || v2 !== v) && Math.hypot(ru - u2, rv - v2) < r2 + .1); if (inside) continue;
      const s = .35 + ((k * 7) % 5) * .06; rim.push(c2W(P, ru - s, 0, rv - s, ru + s, .22 + ((k * 3) % 4) * .06, rv + s)); } }
  const wm = new THREE.Mesh(mergeGeometries(WG), K.water), bm = new THREE.Mesh(mergeGeometries(BG), K.bed); WG.forEach(g => g.dispose()); BG.forEach(g => g.dispose()); wm.renderOrder = 1; scene.add(bm); scene.add(wm); ch.decor.push(bm, wm);
  { const LG = []; for (const [u, v] of [[9.5, 19], [12, 21.2], [8.6, 23.8], [14.6, 23.3]]) { const [x, z] = P(u, v), l = new THREE.CircleGeometry(.45, 10, .3, 5.6); l.rotateX(-Math.PI / 2); l.translate(x, GRID.y + .09, z); LG.push(l); } const lm = new THREE.Mesh(mergeGeometries(LG), K.pad); LG.forEach(g => g.dispose()); scene.add(lm); ch.decor.push(lm); }
  c2Fm(ch, rim, 0, [.75, .72, .82]); t.h = 4.2; }
// TILE G: BREAKAWAY HAZARD PLATFORMS. A 3 m ledge each side (a ramp up its outer flank), and between them four breakaway slabs over a painted
// hazard floor: cross before they drop. In W, out E, both at 3 m.
function* c2Break(ch, t, P, cs) { const vc = cs / 2, b5 = [], b0 = [], G = [], h = 3;
  for (const [u0, u1] of [[4.3, 8.3], [23.7, 27.7]]) { b5.push(c2W(P, u0, 0, vc - 4, u1, h - .3, vc + 4)); b0.push(c2W(P, u0, h - .3, vc - 4, u1, h, vc + 4)); c2Solid(ch, c2W(P, u0, 0, vc - 4, u1, h + GRID.y, vc + 4)); }
  c2Ramp(ch, t, P, 6.3, 4.5, 0, 0, 1, 7.5, h, 3, G); c2Ramp(ch, t, P, 25.7, 27.5, 0, 0, -1, 7.5, h, 3, G);
  { const m = fmGeoMesh(mergeGeometries(G.map(g => fmUV(g, 3, 8))), 5, [1, 1, 1]); G.forEach(g => g.dispose()); scene.add(m); ch.decor.push(m); }
  c2Fm(ch, b5, 10, [1, 1, 1]); c2Fm(ch, b0, 0, [1, 1, 1]); yield 1;
  { const [x, z] = P(16, vc), g = new THREE.PlaneGeometry(t.rot ? 6 : 15.4, t.rot ? 15.4 : 6); g.rotateX(-Math.PI / 2); g.translate(x, GRID.y + .03, z); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 6); const m = new THREE.Mesh(g, c2Haz()); m.renderOrder = 1; scene.add(m); ch.decor.push(m); }   /* the hazard floor */
  for (const [u, y] of [[10.2, 3.1], [13.7, 3.5], [17.2, 3.1], [20.7, 3.4]]) c2Crumb(ch, P, u, vc, y, 2.2); t.h = h; }
// ---- BATCH 2 (the sky-station sheet, voxel_sky_station.jpg [02] [03] [07] [08]): ROPE BRIDGE, MOORING TOWER, SOLAR OUTPOST, WIND TURBINES
function c2Kit2() { if (CT2.M2) return CT2.M2; return (CT2.M2 = { wood: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: .85 }), rope: new THREE.MeshStandardMaterial({ color: 0x2a2430, roughness: .8 }),
    solar: new THREE.MeshStandardMaterial({ color: 0x1c2a5a, roughness: .25, metalness: .6, emissive: 0x0a1640, emissiveIntensity: .5 }), win: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .6), toneMapped: false }),
    blade: new THREE.MeshStandardMaterial({ color: 0xd8d4e0, roughness: .5, metalness: .2 }), tip: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .3, .4), toneMapped: false }) }); }
function c2Mesh(ch, G, mat) { if (!G.length) return null; const m = new THREE.Mesh(mergeGeometries(G.map(g => g.index ? g.toNonIndexed() : g)), mat); G.forEach(g => g.dispose()); m.castShadow = m.receiveShadow = true; scene.add(m); ch.decor.push(m); return m; }
function c2BoxG(b) { const g = new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]); g.translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); return g; }   /* a world AABB -> box geometry */
// a stair along u or v: treads (fmMesh boxes) + the jump-kit surface under them. dir: [du, dv]. Rises H over len.
function c2Stair(ch, t, P, u0, v0, du, dv, len, H, wid, b5, b3) { c2Ramp(ch, t, P, u0, v0, 0, du, dv, len, H, wid, null, .2); const n = Math.round(H / .3), su = len / n;
  for (let i = 0; i < n; i++) { const a = i * su, y = (i + 1) * H / n, uc = u0 + du * (a + su / 2), vc = v0 + dv * (a + su / 2), hu = du ? su / 2 + .02 : wid / 2, hv = dv ? su / 2 + .02 : wid / 2; b5.push(c2W(P, uc - hu, y - .14, vc - hv, uc + hu, y, vc + hv)); }
  for (const sg of [-1, 1]) for (let i = 0; i <= n; i += 3) { const a = Math.min(len, i * su), y = i * H / n, uc = u0 + du * a + (dv ? sg * wid / 2 : 0), vc = v0 + dv * a + (du ? sg * wid / 2 : 0); b3.push(c2W(P, uc - .04, y, vc - .04, uc + .04, y + 1, vc + .04)); } }
// TILE S3: ROPE BRIDGE. Two 7 m block towers (a stair up each one's outer side) and a plank-and-rope bridge slung between them, sagging 1.2 m at
// mid-span: cross it high over the lot. In W / out E at the street.
function* c2Rope(ch, t, P, cs) { const K = c2Kit2(), vc = cs / 2, H = 7, b0 = [], b2 = [], b5 = [], b3 = [], PL = [], RP = [];
  for (const [u0, u1] of [[6, 10], [22, 26]]) { b0.push(c2W(P, u0, 0, vc - 3, u1, H - .5, vc + 3)); b2.push(c2W(P, u0 - .05, H - .5, vc - 3.05, u1 + .05, H, vc + 3.05)); c2Solid(ch, c2W(P, u0, 0, vc - 3, u1, H + GRID.y, vc + 3)); }
  c2Stair(ch, t, P, 8, 4.5, 0, 1, 8.5, H, 2.4, b5, b3); c2Stair(ch, t, P, 24, 27.5, 0, -1, 8.5, H, 2.4, b5, b3);
  const yAt = u => H - 1.2 * Math.sin(Math.PI * (u - 10) / 12);
  for (let u = 10; u < 22; u += .5) { const y = yAt(u + .25); PL.push(c2BoxG(c2W(P, u + .04, GRID.y + y - .1, vc - 1, u + .46, GRID.y + y, vc + 1))); c2Solid(ch, c2W(P, u, GRID.y + y - .12, vc - 1, u + .5, GRID.y + y, vc + 1), 'wood');
    for (const sv of [-1.05, 1.05]) { RP.push(c2BoxG(c2W(P, u, GRID.y + y + .95, vc + sv - .03, u + .5, GRID.y + y + 1, vc + sv + .03))); if (Math.round(u * 2) % 3 === 0) RP.push(c2BoxG(c2W(P, u + .2, GRID.y + y, vc + sv - .02, u + .24, GRID.y + y + .95, vc + sv + .02))); } }
  for (const u of [10, 22]) for (const sv of [-1.1, 1.1]) b3.push(c2W(P, u - .1, H, vc + sv - .1, u + .1, H + 1.6, vc + sv + .1));   /* the bridge's anchor posts */
  c2Mesh(ch, PL, K.wood); c2Mesh(ch, RP, K.rope); c2Fm(ch, b0, 0, [.95, .92, 1]); c2Fm(ch, b2, 2, [1, 1, 1]); c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); yield 1; t.h = H; }
// TILE S2: MOORING TOWER. A slim 13 m mast with a spiral stair wound round it (44 treads, 0.3 m each) to a round lookout deck with a lit rail and an
// antenna: the climb, and a landmark you can see from the streets. Open on all four sides at street level.
function* c2Tower(ch, t, P, cs) { const K = c2Kit2(), c = cs / 2, R = 2.1, Ht = 13.2, b3 = [], b6 = [], b0 = [], GL = [];
  { const [x, z] = P(c, c), g = fmUV(new THREE.CylinderGeometry(1.2, 1.5, Ht, 14), 7.5, Ht); g.translate(x, Ht / 2 + GRID.y, z); const m = fmGeoMesh(g, 6, [.9, .88, 1]); scene.add(m); ch.decor.push(m); c2Solid(ch, c2W(P, c - 1.2, 0, c - 1.2, c + 1.2, Ht + GRID.y, c + 1.2)); }
  b0.push(c2W(P, c - 3, 0, c - 3, c + 3, .3, c + 3)); c2Solid(ch, c2W(P, c - 3, 0, c - 3, c + 3, .3 + GRID.y, c + 3));   /* the plinth */
  for (let i = 0; i < 44; i++) { const a = i * .27, uc = c + Math.cos(a) * R, vc = c + Math.sin(a) * R, y = .3 + (i + 1) * .295; b3.push(c2W(P, uc - .45, y - .12, vc - .45, uc + .45, y, vc + .45)); c2Solid(ch, c2W(P, uc - .45, y - .3 + GRID.y, vc - .45, uc + .45, y + GRID.y, vc + .45), 'metal');
    if (i % 3 === 0) { const ox = c + Math.cos(a) * (R + .5), oz = c + Math.sin(a) * (R + .5); b6.push(c2W(P, ox - .04, y, oz - .04, ox + .04, y + 1, oz + .04)); } }
  for (let dv = -3.2; dv < 3.3; dv += .8) { const hw = Math.sqrt(Math.max(0, 3.4 * 3.4 - dv * dv)); if (hw < .5) continue; b0.push(c2W(P, c - hw, Ht - .3, c + dv - .4, c + hw, Ht, c + dv + .4)); c2Solid(ch, c2W(P, c - hw, Ht - .3 + GRID.y, c + dv - .4, c + hw, Ht + GRID.y, c + dv + .4), 'metal'); }   /* the lookout deck */
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, uc = c + Math.cos(a) * 3.3, vc = c + Math.sin(a) * 3.3; b6.push(c2W(P, uc - .05, Ht, vc - .05, uc + .05, Ht + 1, vc + .05)); const [x, z] = P(uc, vc), g = new THREE.BoxGeometry(.9, .06, .9); g.translate(x, Ht + 1.02 + GRID.y, z); GL.push(g); }
  b6.push(c2W(P, c - .08, Ht, c - .08, c + .08, Ht + 6, c + .08)); { const [x, z] = P(c, c), g = new THREE.SphereGeometry(.22, 8, 6); g.translate(x, Ht + 6.2 + GRID.y, z); GL.push(g); }
  c2Fm(ch, b3, 3, [1.2, 1.1, .75]); c2Fm(ch, b6, 6, [.9, .88, 1]); c2Fm(ch, b0, 0, [1, 1, 1]); c2Mesh(ch, GL, c2Kit().glow); yield 1; t.h = Ht; }
// TILE S7 / H: SOLAR OUTPOST. A two-storey outpost (a 6 m block + a 3.5 m wing), lit windows, an outside stair to the roof deck, a tilted solar
// array and an antenna on the roof: up onto the roof and off the wing. In W / E / N at the street.
function* c2Outpost(ch, t, P, cs) { const K = c2Kit2(), b0 = [], b2 = [], b5 = [], b3 = [], b8 = [], WG = [], SG = [];
  b0.push(c2W(P, 12, 0, 9, 22, 5.6, 19)); b2.push(c2W(P, 11.95, 5.6, 8.95, 22.05, 6, 19.05)); c2Solid(ch, c2W(P, 12, 0, 9, 22, 6 + GRID.y, 19));   /* the main block */
  b8.push(c2W(P, 22, 0, 13, 27, 3.2, 19)); b2.push(c2W(P, 21.95, 3.2, 12.95, 27.05, 3.5, 19.05)); c2Solid(ch, c2W(P, 22, 0, 13, 27, 3.5 + GRID.y, 19));   /* the wing */
  for (const y of [1.4, 4.1]) for (let u = 13; u < 21.5; u += 2) { WG.push(c2BoxG(c2W(P, u, y + GRID.y, 8.92, u + 1.1, y + .9 + GRID.y, 8.98))); WG.push(c2BoxG(c2W(P, u, y + GRID.y, 19.02, u + 1.1, y + .9 + GRID.y, 19.08))); }
  for (let u = 23; u < 26.5; u += 1.6) WG.push(c2BoxG(c2W(P, u, 1.3 + GRID.y, 12.92, u + 1, 2.2 + GRID.y, 12.98)));
  WG.push(c2BoxG(c2W(P, 11.92, GRID.y, 13, 11.98, 2.4 + GRID.y, 15)));   /* the door's light */
  c2Stair(ch, t, P, 12, 20.15, 1, 0, 9.6, 6, 2, b5, b3);   /* along the N wall, landing on the roof's edge */
  for (let k = 0; k < 3; k++) { const [x, z] = P(14 + k * 2.6, 11.5), g = new THREE.BoxGeometry(2.2, .08, 3.2); g.rotateX(t.rot ? 0 : -.5); if (t.rot) g.rotateZ(.5); g.translate(x, 6.9 + GRID.y, z); SG.push(g); b3.push(c2W(P, 14 + k * 2.6 - .05, 6, 11.4, 14 + k * 2.6 + .05, 6.9, 11.6)); }
  b3.push(c2W(P, 20, 6, 17, 20.1, 10, 17.1)); for (const v of [9, 19]) b3.push(c2W(P, 12, 6.9, v - .04, 22, 7, v + .04));
  c2Fm(ch, b0, 0, [.9, .9, 1]); c2Fm(ch, b8, 8, [1, 1, 1]); c2Fm(ch, b2, 2, [1, 1, 1]); c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Mesh(ch, WG, K.win); c2Mesh(ch, SG, K.solar); yield 1; t.h = 6; }
// TILE S8: WIND TURBINES. A railed deck with three slender turbines, their blades turning (each its own speed), blinking tips: a landmark plaza.
// In W / E at the street.
function* c2Wind(ch, t, P, cs) { const K = c2Kit2(), vc = cs / 2, b0 = [], b3 = [], b6 = [];
  b0.push(c2W(P, 6, 0, 8, 26, .5, 24)); c2Solid(ch, c2W(P, 6, 0, 8, 26, .5 + GRID.y, 24));
  for (const v of [8, 24]) { b3.push(c2W(P, 6, 1.5, v - .05, 26, 1.6, v + .05)); for (let u = 6; u <= 26; u += 2.5) b3.push(c2W(P, u - .04, .5, v - .04, u + .04, 1.6, v + .04)); }
  if (!CT2.bladeG) { const B = []; for (let k = 0; k < 3; k++) { const g = new THREE.BoxGeometry(.35, 6, .08); g.translate(0, 3.1, 0); g.rotateZ(k * Math.PI * 2 / 3); B.push(g); } CT2.bladeG = mergeGeometries(B); B.forEach(g => g.dispose()); CT2.hubG = new THREE.SphereGeometry(.4, 10, 8); CT2.tipG = new THREE.SphereGeometry(.18, 6, 4); }
  for (const [u, v, hgt] of [[11, 12, 13], [16, 20, 15], [21, 12, 12]]) { const [x, z] = P(u, v); b6.push(c2W(P, u - .3, .5, v - .3, u + .3, hgt, v + .3)); c2Solid(ch, c2W(P, u - .3, 0, v - .3, u + .3, hgt + GRID.y, v + .3), 'metal');
    const g = new THREE.Group(); g.position.set(x, hgt + GRID.y + .2, z); g.rotation.y = t.rot ? Math.PI / 2 : 0; const rotor = new THREE.Group(); rotor.position.z = .45; rotor.add(new THREE.Mesh(CT2.bladeG, K.blade)); rotor.add(new THREE.Mesh(CT2.hubG, K.blade)); g.add(rotor);
    const tip = new THREE.Mesh(CT2.tipG, K.tip); tip.position.set(0, .5, -.2); g.add(tip); scene.add(g); ch.decor.push(g); (CT2.spin = CT2.spin || []).push({ rotor, tip, ch, w: .6 + c2Hash(ch.cx * 3 + u, ch.cz, 7) * .7, ph: c2Hash(ch.cx, ch.cz + v, 8) * 6 }); }
  c2Fm(ch, b0, 0, [.9, .9, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Fm(ch, b6, 6, [.95, .95, 1.05]); yield 1; t.h = .5; }
function c2SpinTick(dt) { const L = CT2.spin || [], now = performance.now() / 1000; for (let i = L.length - 1; i >= 0; i--) { const S = L[i]; if (chunks.get(S.ch.cx + ',' + S.ch.cz) !== S.ch) { L.splice(i, 1); continue; } S.rotor.rotation.z += S.w * dt; S.tip.visible = ((now + S.ph) % 1.6) < .5; } }
// ---- BATCH 3 (megafactory + city sheets, Dec 18 asks: the collapsed floor, a skate plaza, a conveyor; every side walk@0 so the fill connects)
function c2Kit3() { if (CT2.M3) return CT2.M3; const belt = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#24202c'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#f0b020'; for (let x = 0; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 14, 16); g.lineTo(x, 28); g.lineTo(x + 8, 28); g.lineTo(x + 22, 16); g.lineTo(x + 8, 4); g.fill(); } const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = T.wrapT = THREE.RepeatWrapping; return T; })();
  const pad = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8a8496'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { const k = 110 + Math.random() * 60; g.fillStyle = `rgba(${k},${k - 4},${k + 12},.4)`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    g.strokeStyle = 'rgba(40,36,52,.6)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126); const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = T.wrapT = THREE.RepeatWrapping; return T; })();
  const bf = belt, bb = belt.clone(); bb.needsUpdate = true;
  return (CT2.M3 = { beltF: new THREE.MeshStandardMaterial({ map: bf, roughness: .6, metalness: .3 }), beltB: new THREE.MeshStandardMaterial({ map: bb, roughness: .6, metalness: .3 }), tf: bf, tb: bb,
    pad: new THREE.MeshStandardMaterial({ map: pad, roughness: .85 }), padT: pad, fire: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.1, .2), toneMapped: false }), copeG: new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 2, 2.6), toneMapped: false }) }); }
// TILE F3: CONVEYOR + SMELTER. Two raised belts (0.4 m, a step up) running opposite ways through the lot -- stand on one and it CARRIES her (4 m/s),
// a glowing smelter block at the E end with a gantry stair over it, robot-arm posts, hazard edges. Walk in from any side.
function* c2Conv(ch, t, P, cs) { const K = c2Kit3(), b0 = [], b5 = [], b3 = [], b6 = [], b10 = [];
  for (const [v, dir] of [[12.5, 1], [19.5, -1]]) { const L = 17, u0 = 5, g = new THREE.BoxGeometry(L, .12, 2.4); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 2.4);
    if (t.rot) g.rotateY(Math.PI / 2); const [x, z] = P(u0 + L / 2, v); g.translate(x, .46 + GRID.y, z); const m = new THREE.Mesh(g, dir > 0 ? K.beltF : K.beltB); m.receiveShadow = true; scene.add(m); ch.decor.push(m);
    b5.push(c2W(P, u0, 0, v - 1.3, u0 + L, .4, v + 1.3)); b10.push(c2W(P, u0, .4, v - 1.45, u0 + L, .5, v - 1.25), c2W(P, u0, .4, v + 1.25, u0 + L, .5, v + 1.45)); const bx = c2W(P, u0, 0, v - 1.2, u0 + L, .52 + GRID.y, v + 1.2); c2Solid(ch, bx, 'metal');
    for (let u = u0 + 1; u < u0 + L; u += 3) b6.push(c2W(P, u - .15, 0, v - 1.6, u + .15, .5, v + 1.6));
    (CT2.belts = CT2.belts || []).push({ ch, ax: t.rot ? 'z' : 'x', cr: t.rot ? 'x' : 'z', d: (dir), sp: 4, bx, top: .52 + GRID.y }); }
  /* the SMELTER: a block furnace with a glowing mouth, a chimney, a gantry stair over the belts' end */
  b0.push(c2W(P, 22.5, 0, 9.5, 27.5, 5, 22.5)); c2Solid(ch, c2W(P, 22.5, 0, 9.5, 27.5, 5 + GRID.y, 22.5)); b6.push(c2W(P, 24, 5, 14.5, 26, 9, 17.5));
  { const FG = [c2BoxG(c2W(P, 22.44, .6 + GRID.y, 11, 22.5, 3 + GRID.y, 14)), c2BoxG(c2W(P, 22.44, .6 + GRID.y, 18, 22.5, 3 + GRID.y, 21)), c2BoxG(c2W(P, 24.5, 9 + GRID.y, 15, 25.5, 9.15 + GRID.y, 17))]; c2Mesh(ch, FG, K.fire); }
  c2Stair(ch, t, P, 22.5, 16, -1, 0, 6, 5, 2.4, b5, b3);   /* up onto the smelter's roof from the belts' end */
  for (const [u, v] of [[9, 16], [16, 16]]) { b6.push(c2W(P, u - .3, 0, v - .3, u + .3, 3.2, v + .3)); b3.push(c2W(P, u - .15, 3, v - 2.6, u + .15, 3.3, v + .3)); b10.push(c2W(P, u - .25, 2.4, v - 2.8, u + .25, 3, v - 2.3)); c2Solid(ch, c2W(P, u - .3, 0, v - .3, u + .3, 3.2 + GRID.y, v + .3), 'metal'); }   /* robot-arm posts over the belts */
  c2Fm(ch, b0, 8, [.85, .8, .9]); c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Fm(ch, b6, 6, [.9, .88, 1]); c2Fm(ch, b10, 10, [1, 1, 1]); yield 1; t.h = 5; }
function c2BeltTick(dt) { const P = player, L = CT2.belts || [], K = CT2.M3; if (K) { K.tf.offset.x -= 4 * dt / 2.4; K.tb.offset.x += 4 * dt / 2.4; }
  for (let i = L.length - 1; i >= 0; i--) { const B = L[i]; if (chunks.get(B.ch.cx + ',' + B.ch.cz) !== B.ch) { L.splice(i, 1); continue; } if (!P || !P.grounded) continue; const b = B.bx;
    if (P.pos.x > b[0] && P.pos.x < b[3] && P.pos.z > b[2] && P.pos.z < b[5] && Math.abs(P.pos.y - B.top) < .3) P.pos[B.ax] += B.d * B.sp * dt; } }
// TILE SKATE PLAZA. A painted concrete pad with a FUNBOX (1.2 m, ramps up both ends along the lot), two KICKERS facing each other across it (the
// jump kit's own curved lip: a skate / bike launch), a long cyan-coped LEDGE, two manual pads. Skate it from any street.
function* c2Skate(ch, t, P, cs) { const K = c2Kit3(), vc = cs / 2, b0 = [], b2 = [], G = [], CG = [];
  { const [x, z] = P(16, 16), g = new THREE.PlaneGeometry(23.4, 23.4); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); g.translate(x, GRID.y + .02, z); const m = new THREE.Mesh(g, K.pad); m.receiveShadow = true; scene.add(m); ch.decor.push(m); }
  b0.push(c2W(P, 12.5, 0, vc - 2.5, 19.5, 1.2, vc + 2.5)); c2Solid(ch, c2W(P, 12.5, 0, vc - 2.5, 19.5, 1.2 + GRID.y, vc + 2.5));   /* the funbox */
  c2Ramp(ch, t, P, 8.5, vc, 0, 1, 0, 4, 1.2, 5, G); c2Ramp(ch, t, P, 23.5, vc, 0, -1, 0, 4, 1.2, 5, G);
  { const m = fmGeoMesh(mergeGeometries(G.map(g => fmUV(g, 5, 4))), 0, [1.05, 1.02, 1.1]); G.forEach(g => g.dispose()); scene.add(m); ch.decor.push(m); }
  for (const [u, du] of [[5.5, 1], [26.5, -1]]) { const R = c2Ramp(ch, t, P, u, 24.5, 0, du, 0, 2.6, .9, 2.6, null); const last = ch.jk[ch.jk.length - 1]; last.prof = 1; last.jump = 1; last.kind = 'KICK'; last.dir = [last.dx, last.dz]; last.lip = [last.x0 + last.dx * last.len, .9, last.z0 + last.dz * last.len];
    const KG = [jkWedge(last)]; const [sx, sz] = P(u, 24.5), [dx, dz] = c2Dir(t, du, 0); KG[0].applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(sx, GRID.y, sz)); const m = fmGeoMesh(mergeGeometries(KG.map(g => fmUV(g, 2.6, 2.6))), 3, [1.25, 1.1, .7]); KG.forEach(g => g.dispose()); scene.add(m); ch.decor.push(m); }   /* KICKERS */
  b2.push(c2W(P, 7, 0, 7, 25, .55, 7.8)); c2Solid(ch, c2W(P, 7, 0, 7, 25, .55 + GRID.y, 7.8)); CG.push(c2BoxG(c2W(P, 7, .55 + GRID.y, 7.72, 25, .6 + GRID.y, 7.82)));   /* the LEDGE, coped */
  for (const [u0, u1] of [[6, 10], [22, 26]]) { b0.push(c2W(P, u0, 0, 19.5, u1, .35, 21.5)); c2Solid(ch, c2W(P, u0, 0, 19.5, u1, .35 + GRID.y, 21.5)); CG.push(c2BoxG(c2W(P, u0, .35 + GRID.y, 19.48, u1, .4 + GRID.y, 19.56))); }   /* manual pads */
  CG.push(c2BoxG(c2W(P, 12.5, 1.2 + GRID.y, vc - 2.55, 19.5, 1.25 + GRID.y, vc - 2.45)), c2BoxG(c2W(P, 12.5, 1.2 + GRID.y, vc + 2.45, 19.5, 1.25 + GRID.y, vc + 2.55)));
  c2Fm(ch, b0, 0, [1.05, 1.02, 1.1]); c2Fm(ch, b2, 2, [1, 1, 1]); c2Mesh(ch, CG, K.copeG); yield 1;
  c2Rails(ch, [{ pts: c2RailPts(P, 8, 10.6, 24, 10.6, .55), base: 0 }, { pts: c2RailPts(P, 12.9, vc - 1.6, 19.1, vc - 1.6, 1.2 + .45), base: 1.2 }]); t.h = 1.2; }   /* a long flat RAIL across the plaza + one along the funbox top */
// TILE F7: COLLAPSED WALKWAY. A 2.5 m steel walkway across the lot on posts (a stair up at each end) whose middle has come apart: two sections are
// BREAKAWAY slabs, one is already gone (a 1.6 m gap to jump, a rope net sagging under it), broken stubs at the edges. Walk under it from N / S.
function* c2Collapse(ch, t, P, cs) { const K2 = c2Kit2(), vc = cs / 2, h = 2.5, W = 3, b0 = [], b5 = [], b3 = [], b6 = [], NG = [];
  c2Stair(ch, t, P, 4.3, vc, 1, 0, 5, h, W, b5, b3); c2Stair(ch, t, P, 27.7, vc, -1, 0, 5, h, W, b5, b3);
  for (const [u0, u1] of [[9.3, 13], [17.4, 19.5]]) { b0.push(c2W(P, u0, h - .3, vc - W / 2, u1, h, vc + W / 2)); c2Solid(ch, c2W(P, u0, GRID.y + h - .3, vc - W / 2, u1, GRID.y + h, vc + W / 2), 'metal'); for (const u of [u0 + .3, u1 - .3]) for (const sv of [-1, 1]) b6.push(c2W(P, u - .12, 0, vc + sv * (W / 2 - .2) - .12, u + .12, h - .3, vc + sv * (W / 2 - .2) + .12)); }
  b0.push(c2W(P, 22.3, h - .3, vc - W / 2, 22.7, h, vc + W / 2)); c2Solid(ch, c2W(P, 22.3, GRID.y + h - .3, vc - W / 2, 22.7, GRID.y + h, vc + W / 2), 'metal');
  for (const [u, sv] of [[15.9, -1], [16.2, 1], [17.2, -1]]) b0.push(c2W(P, u, h - .3, vc + sv * W / 2 - (sv > 0 ? .5 : 0), u + .25, h - .05, vc + sv * W / 2 + (sv > 0 ? 0 : .5)));   /* broken stubs at the gap */
  for (const sv of [-1, 1]) { b3.push(c2W(P, 9.3, h + .95, vc + sv * W / 2 - .04, 13, h + 1.02, vc + sv * W / 2 + .04), c2W(P, 17.4, h + .95, vc + sv * W / 2 - .04, 19.5, h + 1.02, vc + sv * W / 2 + .04)); for (const u of [9.4, 12.9, 17.5, 19.4]) b3.push(c2W(P, u - .04, h, vc + sv * W / 2 - .04, u + .04, h + 1, vc + sv * W / 2 + .04)); }
  for (let k = 0; k <= 6; k++) { const v = vc - W / 2 + k * W / 6; for (let u = 15.8; u < 17.4; u += .2) { const s = Math.sin(Math.PI * (u - 15.8) / 1.6), y = h - .4 - .8 * s; NG.push(c2BoxG(c2W(P, u, GRID.y + y, v - .02, u + .2, GRID.y + y + .03, v + .02))); } }
  for (let u = 15.8; u <= 17.4; u += .27) for (let v = vc - W / 2; v < vc + W / 2; v += .2) { const s = Math.sin(Math.PI * (u - 15.8) / 1.6), y = h - .4 - .8 * s; NG.push(c2BoxG(c2W(P, u - .02, GRID.y + y, v, u + .02, GRID.y + y + .03, v + .2))); }
  c2Crumb(ch, P, 14.4, vc, h, 2.8); c2Crumb(ch, P, 20.9, vc, h, 2.8);
  c2Fm(ch, b0, 0, [.95, .92, 1]); c2Fm(ch, b5, 5, [1, 1, 1]); c2Fm(ch, b3, 3, [1.3, 1.15, .7]); c2Fm(ch, b6, 6, [.9, .88, 1]); c2Mesh(ch, NG, K2.rope); yield 1; t.h = h; }
// ---- SKATE, more of it (Dec 18: "skating is his favourite part" -- ramps, RAILS, a BOWL)
// real GRIND RAILS (07c's rails: caught with the game's swipe down, the skate park's look + posts), registered on the chunk (07c grUnload clears them)
function c2Rails(ch, list) { if (typeof grRail !== 'function') return; const k = ch.cx + ',' + ch.cz; if (GRIND.byChunk.get(k)) return; const G = { rail: [], pod: [], flame: [], post: [] }, rails = [];
  for (const { pts, base } of list) { const r = grRail(pts, false); r.kind = 'skp'; grLook(r, G); const m = Math.max(2, Math.round(r.len / 2.5));
    for (let q = 0; q <= m; q++) { const p = r.curve.getPointAt(Math.min(1, q / m)), h = p.y - GRIND.rr * 2 - base; if (h < .2) continue; const po = new THREE.CylinderGeometry(.04, .05, h, 8); po.translate(p.x, base + h / 2, p.z); G.post.push(po); }
    delete r.curve; r.ch = ch; r.c2 = 1; rails.push(r); }
  const GM = grMats(), grp = new THREE.Group(); grp.userData.grind = 1; for (const [q, mat] of [['rail', GM.rail], ['post', GM.post]]) { if (!G[q].length) continue; const m = new THREE.Mesh(mergeGeometries(G[q].map(g => g.index ? g.toNonIndexed() : g)), mat); G[q].forEach(g => g.dispose()); m.castShadow = true; m.userData.grind = 1; grp.add(m); }
  scene.add(grp); GRIND.byChunk.set(k, { ch, rails, mesh: grp }); }
function c2RailPts(P, u0, v0, u1, v1, y) { const n = 4, o = []; for (let i = 0; i <= n; i++) { const [x, z] = P(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n); o.push([x, y + GRID.y, z]); } return o; }
// TILE SKATE BOWL. Four 2.4 m quarter pipes facing in (05z's vert surface: the skates ride up, carve, air out; on foot she climbs its steps) round a
// flat bottom, a coped deck all round the rim, a ramp up onto the deck from the W and E streets, two grind rails on the N and S decks. Open all round.
function* c2Bowl(ch, t, P, cs) { skpMats(); const M = SKPK.mat, c = cs / 2, a = 6, Hv = 2.4, dep = 2.4, B = { G: { conc: [], glow: [], haz: [], floor: [], pad: [], pod: [], flame: [] }, statics: [], qps: [], boxes: [], ramps: [], rails: [] }, G = [];
  for (const [u, v, nu, nv] of [[c, c - a, 0, 1], [c, c + a, 0, -1], [c - a, c, 1, 0], [c + a, c, -1, 0]]) { const [fx, fz] = P(u, v), [nx, nz] = c2Dir(t, nu, nv); skpQP(B, fx, fz, nx, nz, 2 * a, Hv, dep); }
  for (const Q of B.qps) (ch.qp = ch.qp || []).push(Q); for (const st of B.statics) (ch.hw = ch.hw || []).push(st);
  for (const [k, mat] of [['conc', M.conc], ['glow', M.glow]]) { const L = B.G[k]; if (!L.length) continue; const g = mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)); L.forEach(q => q.dispose()); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = k === 'conc'; scene.add(m); ch.decor.push(m); }
  yield 1;
  c2Ramp(ch, t, P, 4.3, c, 0, 1, 0, c - a - dep - 4.3 + .05, Hv, 4, G); c2Ramp(ch, t, P, cs - 4.3, c, 0, -1, 0, c - a - dep - 4.3 + .05, Hv, 4, G);
  { const m = fmGeoMesh(mergeGeometries(G.map(g => fmUV(g, 4, 4))), 0, [1.05, 1.02, 1.1]); G.forEach(g => g.dispose()); scene.add(m); ch.decor.push(m); }
  c2Rails(ch, [{ pts: c2RailPts(P, c - a + 1, c - a - 1.3, c + a - 1, c - a - 1.3, Hv + .45), base: Hv }, { pts: c2RailPts(P, c - a + 1, c + a + 1.3, c + a - 1, c + a + 1.3, Hv + .45), base: Hv }]); t.h = Hv; }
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
