// ================================================================ WORLD 1, SECTOR 01 (docs/WORLD1_BEATS.md; Colin, Dec 19 2026: "the game is one steady beat ... a
// contained, hand-built level of varied beats"). ?sb=world1. BLOCKOUT, BEATS 0-2 ONLY: the drop-in onto the START pad (a skydive), the calm first
// street (a 5 m gap in the bridge = a running jump; a 9 m wall across the street = a wall run), the first spider fight at the crossroads (ENC, 6 spiders
// out of a drain, a crate; its clear = the sector's first BEAT for the exit pad's power).
// A REUSABLE SECTOR (his rule): the layout is DATA -- W1T, one placement table in the sector's own frame (origin = the slab's top centre, +Z north
// toward the exit corner, +X east; the slab 480 x 480 x 12 m) -- built by ONE builder, secBuild(table, { origin, rot, story }), so the same sector can be
// dropped anywhere, several times, turned in QUARTER turns (the colliders are axis-aligned boxes) and still work (its floors, boxes, ENC rows, ids --
// namespaced per instance). The STORY layer (the drop-in) is separate: story false = world filler. Every size is from docs/MOVE_TABLE.md (the measured moves).
// It floats in the void: the city's chunks are skipped while it is on (02 / 12q genChunkG -> w1ChunkSkip), the floor is only the sector's own (01b ugFloor
// -> w1Floor: off its floors = the void), ambient spawns are off (04 quietAt -> W1.on). A fall into the void = back on the start pad. The SPACE LOOK:
// the ground plane hidden, a dark nebula background, the fog pushed out (W1.fogFar) so the slab reads; blocks beyond W1.cull m from the camera hidden.
// Boxes are a BLOCKOUT only. Perf MISC: WORLD 1 rows. Debug: JAX.w1 (W1, inst, table, beat log).
var W1 = { on: neon01 || /[?&]sb=(world1|w1street)\b/.test(location.search), kit: /[?&]sb=w1street\b/.test(location.search) /* a KIT sheet sandbox (12s_w1street): the void + the space look, no sector */, O: [0, 0, 1600], rot: 0, inst: null, placed: false, err: null, fall: -15,   /* (above the game's own fall rescue at y -20, 10: that one sends her to the city spawn) */
  story: neon01 || (() => { try { return localStorage.getItem('jax.w1story') !== 'OFF'; } catch (e) { return true; } })(),
  look: neon01 || (() => { try { return localStorage.getItem('jax.w1look') !== 'OFF'; } catch (e) { return true; } })(),
  layout: (() => { const ok = v => ['SLAB', 'ARCH', 'VOXNET', 'PROPELLER'].includes(v) ? v : null, m = /[?&]w1layout=(\w+)/.exec(location.search); const al = { PROP: 'PROPELLER' }; if (m && ok(al[m[1].toUpperCase()] || m[1].toUpperCase())) return al[m[1].toUpperCase()] || m[1].toUpperCase(); try { if (localStorage.getItem('jax.w1layoutV') !== '2') { localStorage.setItem('jax.w1layoutV', '2'); localStorage.removeItem('jax.w1layout'); } return ok(localStorage.getItem('jax.w1layout')) || 'PROPELLER'; } catch (e) { return 'PROPELLER'; } })(),   /* (Colin, live: 'still a blockout?!' -- he was on the old SLAB default: the PROPELLER is the default now; a saved choice from before is reset once) */   /* SLAB / ARCH (on hold) / VOXNET (the voxel-beam network); ?w1layout=VOXNET overrides */
  flipTurn: (() => { try { return localStorage.getItem('jax.w1flip') === 'ROLL' ? 'ROLL' : 'PITCH'; } catch (e) { return 'PITCH'; } })(),   /* the flip door's 180 deg turn: PITCH = head-over (about her right), ROLL = sideways (about her facing) */
  bld: (() => { try { return localStorage.getItem('jax.w1bld') !== 'OFF'; } catch (e) { return true; } })(),   /* the propeller's flat platforms dressed with the building kit (12s_w1bld w1bBlock) */
  skin: (() => { try { return localStorage.getItem('jax.w1skin') !== 'OFF'; } catch (e) { return true; } })(),   /* the propeller's LOOK: the blades in the street kit's stone / metal / neon (OFF: the blockout colours) */
  voxGrav: (() => { try { return localStorage.getItem('jax.w1voxg') !== 'OFF'; } catch (e) { return true; } })(),   /* VOXNET: every beam its own gravity (OFF: plain solid boxes, the flat world's gravity) */ ckpt: null, ckptLog: [], riding: null, die: null, fallLog: [], fallMode: (() => { try { return localStorage.getItem('jax.w1fall') === 'WRAP' ? 'WRAP' : 'DEATH'; } catch (e) { return 'DEATH'; } })(), dieY: -70, cullOn: (() => { try { return localStorage.getItem('jax.w1cull') !== 'OFF'; } catch (e) { return true; } })(), dress: (() => { try { return localStorage.getItem('jax.w1dress') === 'ON'; } catch (e) { return false; } })() /* (parked, default OFF: the sector is being re-laid as floating platforms -- Colin, b2327) */, cull: 340, fogNear: 140, fogFar: 560, beats: [], n: 0 };
/* (12t CITY: METRO, Dec 20) SKY MODE: under ?sb=metro this sector floats OVER THE CITY (docs/CITY_METRO.md) -- the city stays on (no chunk skip, no void
   floor, no space look, no skydive, no fall-death: a fall lands her in the city), the layout is the PROPELLER, nothing culled (she sees it from the
   streets). Its origin is read from the propeller's own data (its START pad lands at world (32, 130, 228), above the launch tower's route). Every other
   mode is exactly as before (W1.sky false). */
W1.sky = /[?&]sb=metro\b/.test(location.search);
if (W1.sky) { W1.on = true; W1.story = false; W1.look = false; W1.layout = 'PROPELLER'; W1.cullOn = false;
  W1.O = (() => { const st = typeof W1PROP !== 'undefined' && W1PROP.pieces && W1PROP.pieces.start ? W1PROP.pieces.start.at : [18, 63, -110]; return [32 - st[0], 130 - st[1], 228 - st[2]]; })();
  W1.skyHome = [0 - W1.O[0], .1 - W1.O[1], 14 - W1.O[2]]; }   /* (12t) the EXIT lift's target in sky mode: the city centre's hub plaza (world 0, 0, 14), in the sector frame */
// ---- THE PLACEMENT TABLE (sector frame). Street centrelines every 114 m (a 96 m block + an 18 m street); the BOULEVARD (24 m) is x -114 from the south
// edge to the crossroads at z -114. floors: [x0, z0, x1, z1, top] rects (+ hex pads); boxes: [x0, z0, x1, z1, y0, y1, mat] (solid); plates: visual only.
const W1Base = (() => { const H = 240, L = [-228, -114, 0, 114, 228], SW = 18, BW = 24, plates = [], boxes = [], floors = [];
  floors.push([-H, -H, H, H, 0]);                                          /* the slab's top */
  /* the streets (dark) + the block plinths (a 0.2 m kerb step, solid) */
  for (const c of L) { const w = c === -114 ? BW : SW; plates.push([c - w / 2, -H, c + w / 2, H, 'road']); plates.push([-H, c - SW / 2, H, c + SW / 2, 'road']); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const xa = L[i] + (L[i] === -114 ? BW : SW) / 2, xb = L[i + 1] - (L[i + 1] === -114 ? BW : SW) / 2, za = L[j] + SW / 2, zb = L[j + 1] - SW / 2;
    boxes.push([xa, za, xb, zb, 0, .2, 'kerb']); }
  /* the BOULEVARD's frontage (beat 1): low 8-9 m (one wall run from a run), mid 12 m (sprint + the lip tap), tall 22 m with a 10 m setback ledge (a chain);
     alleys between them 5 m (a running jump) and 9 m (a double jump) -- the sizes table */
  const W = -126 - 3, E = -102 + 3;                                         /* the building faces: the boulevard's edge + a 3 m walk */
  boxes.push([W - 20, -216, W, -196, .2, 8, 'bldL'], [W - 20, -191, W, -166, .2, 12, 'bldM'], [W - 20, -157, W, -129, .2, 10, 'bldT'], [W - 20, -157, W - 6, -129, 10, 22, 'bldT']);
  boxes.push([E, -216, E + 20, -186, .2, 10, 'bldT'], [E + 6, -216, E + 20, -186, 10, 20, 'bldT'], [E, -181, E + 20, -161, .2, 9, 'bldL'], [E, -152, E + 20, -129, .2, 12, 'bldM']);
  boxes.push([-126, -181.5, -102, -178.5, 0, 9, 'wall']);                   /* the 9 m WALL across the street: run at it, run up it (9.6 m from a run) */
  /* the crossroads' corner buildings (the fight's frame) */
  boxes.push([W - 24, -105, W, -81, .2, 14, 'bldM'], [E, -105, E + 24, -81, .2, 9, 'bldL']);
  plates.push([-116, -116, -112, -112, 'drain']);                           /* the DRAIN the spiders come out of */
  /* the START pad (hex r 15) off the south edge on the boulevard's line, the BRIDGE (20 m, 8 m wide) with a 5 m GAP (a running jump: 5.7 m; standing 4.1 fails) */
  const pad = { c: [-114, -275], r: 15 };
  /* (the start pad + its bridge + the 5 m gap are PIECE 4's now: the 'w1start' row below) */
  /* the FUTURE pieces' footprints, marked flat (built by the piece workers): the core tower (30 x 30 at the centre), the exit pad's site */
  plates.push([-15, -15, 15, 15, 'site']);
  boxes.push([85, 270, 115, 300, 229, 232, 'pad', 'story']);   /* Sector 02's stand-in landing deck (above) */
  /* SECTOR 02's landing deck (STORY layer, a stand-in until Sector 02 exists): where the exit's lift sets her down -- the pads' default 'to' = exit + (-115, 232, 0) */
  const s02 = [100, 232, 285];
  /* THE PIECES (the four piece workers' builders, placed here in the sector frame -- docs/WORLD1_BEATS.md PIECE SPECS) */
  const pieces = { core: { at: [0, 0, 0], beamC: true }, cube: { tbl: 'W1CUBE' }, sphere: { c: [40, 160, 90] },
    pads: [{ kind: 'w1start', at: [-114, 0, -275], rotY: 0, bridge: [-260, -240], bridgeW: 8, gap: [-252.5, -247.5] },
      { kind: 'w1exit', at: [215, 0, 285], rotY: 0, steps: true, to: s02 }],
    /* PLACEHOLDER for beat 3's climb (the tower's ledges are the designed route, a chain of wall runs): a launcher on the street west of the tower, onto its roof */
    baseLaunch: { at: [-30, 0, 0], apex: 12 } };
  return { size: 480, thick: 12, H, plates, boxes, floors, pads: [], pieces, s02, exitSite: { c: [215, 285], r: 15 },
    enc: [{ id: 'fight1', c: [-114, -114], r: 20, trig: 15, reward: { crate: [0, -9], item: 'grenade' },
      waves: [{ spawn: [{ kind: 'spider', n: 6, at: [[2.6, 0, 0], [-2.6, 0, 0], [0, 2.6, 0], [0, -2.6, 0], [1.9, 1.9, 0], [-1.9, -1.9, 0]] }] }], beat: 'fight1', drainAt: [-114, -114] },
      /* beat 5, PLACEHOLDER: the HIVE fight in the core tower's base room (26 x 26 x 8.5 m), armed by coreOpen (trig 0); its centre = the core's hiveAt */
      { id: 'hive', c: [0, 0], r: 11, trig: 0, armOn: 'coreOpen', reward: { crate: [0, -6], item: 'grenade' }, beat: 'hive',
        waves: [{ spawn: [{ kind: 'spider', n: 5 }], next: 1, after: 25 }, { spawn: [{ kind: 'flyer', n: 2 }, { kind: 'spider', n: 3 }] }] }],
    story: { drop: { at: pad.c, alt: 90 } } }; })();
/* ================================================================ THE ARCHIPELAGO (Colin, b2327 -> his OK on docs/WORLD1_ARCHIPELAGO.md): no slab -- floating platforms at varied
   heights, movers, a long drop. The table is tools/kit/w1_archi.py's (its checker classifies every route link against the move table). [id, kind, x, z, w, d, top]
   in the sector frame; START / the bridge / the steps / EXIT are piece 4's, P3 is the tower's plaza. Movers carry her; checkpoints catch her falls. */
const W1ARCH = { P: [
  ['P1', 'hub', -114, -210, 36, 60, 0], ['S1', 'step', -114, -171.5, 8, 8, 0], ['S2', 'step', -114, -159, 8, 8, 1.5], ['S3', 'step', -114, -141, 10, 10, 1.5],
  ['P2', 'hub', -114, -101, 70, 70, 9], ['M1', 'mover', -62.5, -101, 10, 10, 9], ['I1', 'island', -30, -101, 24, 24, 3], ['R1', 'mover', -30, -77, 4, 24, 3],
  ['S4', 'step', -30, -55, 10, 10, 3], ['P3', 'anchor', 0, 0, 80, 80, 0], ['P4', 'island', 95, 0, 50, 50, 6], ['L2', 'mover', 95, 30, 10, 10, 6],
  ['P5', 'island', 95, 58, 30, 30, 26], ['P6', 'hub', 95, 150, 60, 80, 20], ['M3', 'mover', 160, 200, 10, 10, 15], ['P7', 'island', 215, 225, 40, 30, 0],
  ['SEC1', 'secret', -66, -140, 16, 16, -30], ['SEC2', 'secret', 60, 60, 14, 14, -45]],
  movers: { M1: { kind: 'slide', axis: 'x', a: -73, b: -52, T: 7 }, R1: { kind: 'rot', T: 12 }, L2: { kind: 'lift', a: 6, b: 26, T: 9 }, M3: { kind: 'slide', axis: 'x', a: 130, b: 190, T: 12 } },
  ckpt: ['P2', 'P3', 'P5', 'P7'], fuel: [34, 0, 0],
  /* blockout buildings on the hubs (rooftops are the route too; P2's south face stays plain for the 9 m wall run) */
  bld: [[-131, -236, -121, -220, 0, 8, 'bldL'], [-107, -200, -97, -186, 0, 12, 'bldM'], [-149, -136, -137, -124, 9, 17, 'bldL'], [-91, -136, -79, -124, 9, 21, 'bldM'], [-149, -78, -137, -66, 9, 31, 'bldT'], [-91, -78, -79, -66, 9, 18, 'bldL'],
    [110, -25, 120, -10, 6, 14, 'bldL'], [65, 170, 77, 190, 20, 32, 'bldM'], [113, 110, 125, 124, 20, 28, 'bldL']],
  launch: [{ kind: 'w1launch', id: 'p5', at: [95, 26, 58], up: [0, 1, 0], to: [95, 20.3, 140], apex: 14 }, { kind: 'w1launch', id: 'sec1', at: [-66, -30, -140], up: [0, 1, 0], to: [-114, 9.3, -110], apex: 10 },
    { kind: 'w1launch', id: 'sec2', at: [60, -45, 60], up: [0, 1, 0], to: [20, .3, 20], apex: 10 }] };
function w1ArchTable(B) { const A = W1ARCH, T = Object.assign({}, B), boxes = [], plates = [];
  for (const [id, k, x, z, w, d, y] of A.P) { if (k === 'mover') continue; const th = k === 'step' ? 2.5 : k === 'secret' ? 3 : 6, mat = k === 'hub' ? 'kerb' : k === 'anchor' ? 'site' : k === 'secret' ? 'drain' : 'pad';
    boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, y - th, y, mat]); if (k !== 'step') boxes.push([x - w * .35, z - d * .35, x + w * .35, z + d * .35, y - th - 5, y - th, 'slab']); }   /* the top + an underside tier */
  for (const b of A.bld) boxes.push(b);
  plates.push([-116, -103, -112, -99, 'drain']);   /* fight1's drain at P2's centre */
  plates.push([A.fuel[0] - 3, A.fuel[2] - 3, A.fuel[0] + 3, A.fuel[2] + 3, 'trim']);   /* the JETPACK refuel pad (her side's pink) */
  boxes.push(...B.boxes.filter(b => b[7] === 'story'));   /* Sector 02's stand-in deck */
  T.boxes = boxes; T.plates = plates; T.floors = [];
  T.enc = B.enc.map(R => R.id === 'fight1' ? Object.assign({}, R, { c: [-114, -101], drainAt: [-114, -101] }) : R);
  T.pieces = Object.assign({}, B.pieces, { pads: B.pieces.pads.concat(A.launch) }); T.arch = A; return T; }
/* ================================================================ THE VOXEL-BEAM NETWORK (Colin, Dec 20: docs/WORLD1_VOXNET.md). The data is GENERATED: tools/kit/w1_voxnet.py
   -> src/12s_w1voxdata.js (W1VOX: every solid box, the gravity bodies, the pieces' placements, the checkpoints) -- the same source as the sketches + the gap checker.
   No slab. 8 m BEAMS (each straight run = one gravity BODY: a rounded box with per-axis half sizes, 00b orbDist / gravRC0 -- she walks their tops, sides and
   undersides and round their edges), the disc's deck (a body too); the plazas, 4 m clusters, 2 m satellites and the cube's nubs are plain solid boxes. */
function w1VoxTable(Bs, V = W1VOX) { const T = Object.assign({}, Bs), P = V.pieces;
  T.boxes = V.boxes.map(b => [b[0], b[2], b[3], b[5], b[1], b[4], b[6]]);   /* the body boxes FIRST (S.statics[i] = V.boxes[i]; never the story layer) */
  T.boxes.push(...Bs.boxes.filter(b => b[7] === 'story'));                   /* Sector 02's stand-in deck */
  T.plates = [[V.fight1[0] - 2, V.fight1[1] - 2, V.fight1[0] + 2, V.fight1[1] + 2, 'drain']]; T.floors = []; T.noSlab = true; T.vox = V; T.home = P.start.at;
  T.enc = Bs.enc.map(R => R.id === 'fight1' ? Object.assign({}, R, { c: V.fight1, drainAt: V.fight1 }) : R.id === 'hive' && V.segs ? Object.assign({}, R, { beat: 'boss' }) : R).concat(V.enc || []);   /* (propeller) the hive in the core's base = the BOSS */
  const sb = P.start.bridge || [P.start.at[2] + 14, P.start.at[2] + 16];
  T.pieces = { core: { at: P.core.at, beamC: true }, cube: Object.assign({ c: P.cube.c }, V.gens ? { facesDark: ['+x', '-x', '+z', '-z'] } : {}), sphere: { c: P.sphere.c },
    pads: [{ kind: 'w1start', at: P.start.at, rotY: 0, bridge: sb, bridgeW: 8 }, Object.assign({ kind: 'w1exit', at: P.exit.at, rotY: P.exit.rotY || 0, steps: true, to: W1.sky && W1.skyHome ? W1.skyHome : Bs.s02 }, V.segs ? { segs: V.segs } : {})] };   /* (propeller) the exit's 5 power segments = gen1-4 + the boss (piece 4's row.segs, 2351) */
  if (V.gens) T.pieces.launch = w1PropLaunch; if (V.gens) T.prop = V;
  T.story = { drop: { at: [P.start.at[0], P.start.at[2]], alt: 90, y: P.start.at[1] } }; return T; }
const W1T = neon01 ? neonLayout(W1Base) : W1.layout === 'ARCH' ? w1ArchTable(W1Base) : W1.layout === 'VOXNET' && typeof W1VOX !== 'undefined' ? w1VoxTable(W1Base) : W1.layout === 'PROPELLER' && typeof W1PROP !== 'undefined' ? w1VoxTable(W1Base, W1PROP) : W1Base;   /* (perf WORLD 1 LAYOUT) */
W1.ownFall = !neon01 && !!(W1T.arch || W1T.vox);   /* the archipelago / the network: no slab -- their own FALL (10_update's city fall rescue stays off) */
if (W1T.vox) W1.dieY = W1T.vox.dieY;
/* the bodies: one per beam run + the disc's deck, registered on the shared orbit (05zo w1OrbAdd: the cube + the sphere are bodies there too); their boxes are
   marked cz (solid to her only while the flat world owns her -- 07 overlaps; owned by a body, its rounded shape is her floor) */
function w1VoxBuild(S) { const V = S.T.vox; S.vox = { bodies: [], log: [], byArm: {} }; if (!W1.voxGrav || typeof w1OrbAdd !== 'function') return;
  const home = new THREE.Vector3(...S.T.home).add(new THREE.Vector3(0, S.O[1], 0));
  const byI = V.bodies.map(D => { const [a, z0, c, z1] = secRect(S, D.min[0], D.min[2], D.max[0], D.max[2]), lo = new THREE.Vector3(a, S.O[1] + D.min[1], z0), hi = new THREE.Vector3(c, S.O[1] + D.max[1], z1);
    const hv = hi.clone().sub(lo).multiplyScalar(.5), body = { c: lo.clone().add(hv), h: Math.max(hv.x, hv.y, hv.z), r: V.r, R: D.R || V.R, B: D.B || V.Bl, vox: S.vox.bodies.length, arm: D.arm };
    const k = w1OrbAdd(body, S.O[1], home); body.hv = hv;   /* (hv after w1OrbAdd: its first body sets GF.cube.h, which clears hv) */
    const v = { body, st: null, sts: [], k }; S.vox.bodies.push(v); S.vox.byArm[D.arm] = v; return v; });
  V.boxes.forEach((b, i) => { if (!(b[7] >= 0)) return; const v = byI[b[7]], st = S.statics[i]; st.cz = true; st.czI = v.k; v.sts.push(st); if (!v.st) v.st = st; }); }
function w1VoxOwn() { const O = GF.orb; if (!O || typeof O.own !== 'number') return null; const B = O.bodies[O.own]; return B && B.vox !== undefined ? B : null; }
/* the GROUNDED hand-overs (00b's own rules only hand over in the air): a GF.pre hook, top of gravTick, her position in the world.
   (1) the flat world owns her, she stands on a beam's box -> the beam takes her (its top face: the same up, nothing turns);
   (2) a beam owns her and her feet are INSIDE another body (a wall she walked into, the next beam past a corner) -> that one takes her (the frame turns 90 deg);
   (3) a beam owns her, she is on its top face, off its box and over a plain deck (a plaza, a pad) -> the flat world takes her back. */
const _w1vp = new THREE.Vector3(), _w1vn = new THREE.Vector3();
function w1VoxPre(dt, P) { const S = W1.inst; if (!S || !S.vox || !S.vox.bodies.length || !GF.orb || !P.grounded) return; const O = GF.orb, L = S.vox.bodies, p = P.pos, take = (k, why) => { orbTake(k, P); S.vox.log.push([+clock.toFixed(1), why, k]); if (S.vox.log.length > 16) S.vox.log.shift(); };
  if (O.own === 'world') { const onPlain = () => { for (const b of STATIC) if (!b.cz && p.x > b.min.x - .5 && p.x < b.max.x + .5 && p.z > b.min.z - .5 && p.z < b.max.z + .5 && p.y > b.max.y - .4 && p.y < b.max.y + .4) return true; return false; };
    for (const v of L) for (const b of v.sts) { if (p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && p.y > b.max.y - .3 && p.y < b.max.y + .3) { if (onPlain()) return; take(v.k, 'onto ' + v.body.arm); return; } } return; }   /* (not while a plain deck -- a pad, a bridge -- is also under her: taken there, her frame's collision pushed her out of the pad's box: a 30 m shove) */
  if (typeof O.own !== 'number') return; const ownB = O.bodies[O.own];
  /* INTO: only a body she is moving INTO (her velocity against its outward normal) -- the channels run 2 m into the hub, so on a channel's side she is inside the cube
     too: without this the two took her in turn every few frames (the green front side would not step on: the route run, 2398). A 0.3 s hold after any take. */
  if (clock - (S.vox.intoT || -9) > .3) for (let k = 0; k < O.bodies.length; k++) { const B = O.bodies[k]; if (B === ownB) continue; const d = orbDist(B, p, _w1vn); if (d < -.15 && P.vel.dot(_w1vn) < -.5) { S.vox.intoT = clock; take(k, 'into ' + (B.arm || 'body' + k)); return; } }
  const own = w1VoxOwn(); if (!own) return;
  if (_w1vp.set(0, 1, 0).applyQuaternion(GF.Qd).y > .95) { const H = own.hv, c = own.c; if (Math.abs(p.x - c.x) > H.x + .3 || Math.abs(p.z - c.z) > H.z + .3) {
      for (const b of STATIC) if (!b.cz && p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && p.y > b.max.y - .4 && p.y < b.max.y + .4) { take('world', 'off ' + own.arm); return; } } } }
GF.pre.push(w1VoxPre);
function w1VoxTick(S, P, dt) { if (P.grounded) { (W1.lastG = W1.lastG || new THREE.Vector3()).copy(P.pos); for (const [id, x, y, z, r] of S.T.vox.ckpt) { const [X, Z] = secTf(S, x, z);
      if (Math.hypot(P.pos.x - X, P.pos.z - Z) < r && Math.abs(P.pos.y - S.O[1] - y) < 1.5) { if (W1.ckpt !== id) W1.ckptLog.push([id, +clock.toFixed(1)]); W1.ckpt = id; } } } }
/* ================================================================ THE PROPELLER (Colin, Dec 20: docs/WORLD1_PROPELLER.md; data GENERATED by tools/kit/w1_prop.py
   -> src/12s_w1propdata.js W1PROP, read through the VOXNET machinery above: its blades + channels are the bodies). Here: the GENERATORS (one per blade: its
   needs met -> she touches it -> its coloured beam into the hub), purple's SEAL (a grenade opens it: explode is wrapped), green's CELL + FLIP DOOR (slam through
   it: GF.holeOn, the body's face no floor while she passes; repaired behind her), yellow's three PLATES, the hub's launcher held OFF until 4 / 4. */
const W1PC = { purple: 0xb070ff, green: 0x60ff80, orange: 0xff9a40, yellow: 0xffe050 };
function w1PropLaunch(S, c) { const V = S.T.prop, out = [], cu = c.cu, sp = c.sp, L = c.L, ob = S.vox && S.vox.byArm.orange;
  if (cu && cu.socket) out.push({ kind: 'w1launch', id: 'hub', at: L(cu.socket.pos), up: cu.socket.up.toArray(), to: V.hubLand, apex: 30 });
  if (sp) out.push({ kind: 'w1launch', id: 'orange', at: V.orangeLaunch.at, up: V.orangeLaunch.up, to: L(sp.landP.clone().addScaledVector(sp.land, 2)), orb: sp.orbI, apex: 14 });
  if (sp && sp.sockets && sp.sockets.ret) out.push({ kind: 'w1launch', id: 'sphere', at: L(sp.sockets.ret.pos), up: sp.sockets.ret.up.toArray(), to: V.sphereBack, orb: ob ? ob.k : undefined, apex: 10 });
  return out; }
function w1PropBuild(S) { const V = S.T.prop, O = new THREE.Vector3(...S.O), Wp = a => new THREE.Vector3(...a).add(O), g = new THREE.Group(), Y = new THREE.Vector3(0, 1, 0);
  const st = S.prop = { gens: {}, lit: 0, plates: V.plates.map(() => false), cell: false, seal: true, door: 'shut', flips: 0, log: [], g }; g.name = 'world1 propeller'; scene.add(g);
  const dim = c => new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .2, emissive: c, emissiveIntensity: .12 }), lit = c => new THREE.MeshBasicMaterial({ color: c });
  st.mats = {}; for (const k in W1PC) st.mats[k] = { dim: dim(W1PC[k]), lit: lit(W1PC[k]) };
  const hub = Wp(V.hub);
  for (const G of V.gens) { const n = new THREE.Vector3(...G.n), at = Wp(G.at), M = st.mats[G.id];
    const m = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 4), M.dim); m.quaternion.setFromUnitVectors(Y, n); m.position.copy(at).addScaledVector(n, 3); g.add(m);
    const top = at.clone().addScaledVector(n, 6.5), len = top.distanceTo(hub), beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, len, 8, 1, true), M.lit);
    beam.position.copy(top).add(hub).multiplyScalar(.5); beam.quaternion.setFromUnitVectors(Y, hub.clone().sub(top).normalize()); beam.visible = false; g.add(beam);
    st.gens[G.id] = { G, m, beam, sw: at.clone().addScaledVector(n, 1), on: false, ready: false }; try { secSpotSet(S, (V.genSeg || {})[G.id] || 'gen_' + G.id, top.toArray()); } catch (e) {} }   /* the exit pad's cable spots */
  st.plateP = []; st.plateM = V.plates.map(q => { const n = new THREE.Vector3(q[3], q[4], q[5]), m = new THREE.Mesh(new THREE.BoxGeometry(5, .3, 5), st.mats.yellow.dim); m.quaternion.setFromUnitVectors(Y, n); m.position.copy(Wp(q)).addScaledVector(n, .15); g.add(m); st.plateP.push(Wp(q).addScaledVector(n, 1)); return m; });
  { const q = V.cell, n = new THREE.Vector3(q[3], q[4], q[5]); st.cellM = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), st.mats.green.dim); st.cellM.position.copy(Wp(q)).addScaledVector(n, 1.2); g.add(st.cellM); st.cellP = Wp(q).addScaledVector(n, 1); }
  { const F = V.flip, c = st.doorC = Wp(F.c), h = F.half; st.doorM = new THREE.Group(); for (const dx of [-h / 2, h / 2]) for (const dy of [-h / 2, h / 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(h - .15, h - .15, F.th * 2 + .3), st.mats.green.dim); m.position.set(c.x + dx, c.y + dy, c.z); st.doorM.add(m); } g.add(st.doorM); }
  { const si = V.boxes.length - 1; st.sealSt = S.statics[si]; st.sealC = Wp([(V.seal[0] + V.seal[3]) / 2, (V.seal[1] + V.seal[4]) / 2, (V.seal[2] + V.seal[5]) / 2]); }
  try { w1PropSkin(S); } catch (e) { console.warn('w1 skin', e); st.skinErr = String(e && e.message); }
  try { w1PropBld(S); } catch (e) { console.warn('w1 bld', e); st.bldErr = String(e && e.message); }
  try { w1PropStreet(S); } catch (e) { console.warn('w1 street', e); st.streetErr = String(e && e.message); }
  try { w1PropBricks(S); } catch (e) { console.warn('w1 bricks', e); st.brickErr = String(e && e.message); }
  try { w1PropClutter(S); } catch (e) { console.warn('w1 clutter', e); st.clutErr = String(e && e.message); }
  try { w1PropRobots(S); } catch (e) { console.warn('w1 robots', e); st.robErr = String(e && e.message); }
  try { warmObj(g); } catch (e) {}
  st.hubL = (typeof LCH !== 'undefined' && LCH.list.find(L => L.id === 'hub' || L.id === S.id + ':hub')) || null;
  try { secListen(S, 'w1bpSeal', d => { if (d && d.open && st.seal) w1PropBoom(st.sealC.clone(), 99); }); } catch (e) {}   /* the props worker's brick SHELL round the seal (12s_w1props): a hole blown low in it opens the generator too */ if (st.hubL) lchLive(st.hubL, false); }
/* a BLADE'S FRAME for the piece workers (props, buildings): w1Blade('purple', '+y') -> { origin (the face's centre, world), n (its out-normal), u, v (the face's
   axes: u along the blade's world X or Z, v the other), half: [hu, hv] } -- place a row at origin + u * a + v * b, standing along n. JAX.w1.blade(id, face). */
function w1Blade(id, face) { const S = W1.inst; if (!S || !S.T.prop) return null; const V = S.T.prop, D = V.bodies.find(b => b.arm === id); if (!D) return null;
  const c = [0, 1, 2].map(q => (D.min[q] + D.max[q]) / 2), h = [0, 1, 2].map(q => (D.max[q] - D.min[q]) / 2), ax = { x: 0, y: 1, z: 2 }[face[1]], sg = face[0] === '-' ? -1 : 1;
  const o = c.slice(); o[ax] += sg * h[ax]; const n = [0, 0, 0]; n[ax] = sg; const rest = [0, 1, 2].filter(q => q !== ax), u = [0, 0, 0], v = [0, 0, 0]; u[rest[0]] = 1; v[rest[1]] = 1;
  return { origin: [o[0] + S.O[0], o[1] + S.O[1], o[2] + S.O[2]], sector: o, n, u, v, half: [h[rest[0]], h[rest[1]]], up: ax === 1 && sg === 1 }; }
/* ================================================================ THE LOOK (Colin, live: "still a blockout?!"): each blade's two big faces tiled in 8 m BEVELLED
   PANELS (the street kit's chamfered stone, 12s_w1street w1skBev / w1skG), grooves between them, three shades of the blade's own colour + a lit accent panel now and
   then; a darker CORE under them (the blade's own boxes: green's door hole stays open); METAL edge caps round every rim + a NEON CHASE line along both faces'
   edges (the kit's animated strip, in the blade's colour); the channels the same; a GLOW PORT (metal ring + additive disc) round each generator; the final deck
   paved. Visual only: the colliders and gravity bodies are untouched. One merged mesh per kit material (5 draws for all of it). Perf MISC: WORLD 1 PROPELLER SKIN. */
const W1SKIN = { purple: [0x9a6ae0, 0x7f52c4, 0xb88cf0], green: [0x4fb46c, 0x3c9658, 0x74d48c], orange: [0xe08a40, 0xc06c2c, 0xf4a860], yellow: [0xe0bc48, 0xc49c34, 0xf4d670], chan: [0xb8b0d8, 0x9890bc, 0xd4cef0], final: [0x6c6488, 0x585074, 0x8a82a8] };
function w1PropSkin(S) { if (typeof w1skMats !== 'function') return; const V = S.T.prop, O = S.O, st = S.prop, G = { stone: [], asphalt: [], metal: [], neon: [], glow: [] };
  const rng = w1skRng(1301), F = V.flip, hole = (a0, a1, b0, b1, ax) => ax === 2 && a1 > F.c[0] - F.half && a0 < F.c[0] + F.half && b1 > F.c[1] - F.half && b0 < F.c[1] + F.half;
  const neonC = k => { const c = new THREE.Color(W1SKIN[k][2]); return new THREE.Color(c.r * 2.4, c.g * 2.4, c.b * 2.4); };
  const box = (fam, x0, y0, z0, x1, y1, z1, tint, b = .12) => { const g = w1skBev(x1 - x0, y1 - y0, z1 - z0, b); G[fam].push(w1skG(g, fam, tint, [(x0 + x1) / 2 + O[0], y0 + O[1], (z0 + z1) / 2 + O[2]])); };
  const skinBox = (k, mn, mx, n, faces, panels, core = true) => { const P = W1SKIN[k], ax = { x: 0, y: 1, z: 2 }[n], A = [0, 1, 2].filter(q => q !== ax), d = .35;
    /* the core: inset under the panels on the two big faces */
    const cmn = mn.slice(), cmx = mx.slice(); cmn[ax] += d; cmx[ax] -= d; if (core) box('stone', cmn[0], cmn[1], cmn[2], cmx[0], cmx[1], cmx[2], new THREE.Color(P[1]).multiplyScalar(.55), .05);
    for (const sg of faces) { const fv = sg > 0 ? mx[ax] : mn[ax];
      if (panels) { const a0 = mn[A[0]], a1 = mx[A[0]], b0 = mn[A[1]], b1 = mx[A[1]], N = 8;
        for (let a = a0; a < a1 - .01; a += N) for (let b = b0; b < b1 - .01; b += N) { const pa0 = a + .12, pa1 = Math.min(a + N, a1) - .12, pb0 = b + .12, pb1 = Math.min(b + N, b1) - .12; if (hole(pa0, pa1, pb0, pb1, ax)) continue;
          const r = rng(), sh = r < .12 ? 2 : r < .55 ? 0 : 1, lo = [0, 0, 0], hi = [0, 0, 0]; lo[A[0]] = pa0; hi[A[0]] = pa1; lo[A[1]] = pb0; hi[A[1]] = pb1; lo[ax] = sg > 0 ? fv - d - .02 : fv; hi[ax] = sg > 0 ? fv : fv + d + .02;
          const tint = new THREE.Color(P[sh]).multiplyScalar(sg > 0 || ax !== 1 ? 1 : .72); box('stone', lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], tint, .1);
          if (rng() < .07) { const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2]; c[ax] = fv + sg * .03; const L = [2.4, 2.4, 2.4]; L[ax] = .06; const g = new THREE.BoxGeometry(L[0], L[1], L[2]); G.glow.push(w1skG(g, 'glow', neonC(k).multiplyScalar(.5), [c[0] + O[0], c[1] + O[1], c[2] + O[2]])); } } }   /* a lit accent panel now and then */
      /* the neon chase along this face's 4 edges + the metal cap on the rim */
      const e = .3; for (const q of [0, 1]) { const along = A[q], other = A[1 - q], len = mx[along] - mn[along];
        for (const side of [mn[other], mx[other]]) { const c = [0, 0, 0]; c[along] = (mn[along] + mx[along]) / 2; c[other] = side - Math.sign(side - (mn[other] + mx[other]) / 2) * .4; c[ax] = fv + sg * .06;
          const L = [0, 0, 0]; L[along] = len - .8; L[other] = .22; L[ax] = .14; const gN = new THREE.BoxGeometry(L[0], L[1], L[2]), nn = w1skPlain(gN), pp = nn.attributes.position, uv = new Float32Array(pp.count * 2);
          for (let i = 0; i < pp.count; i++) { uv[i * 2] = (pp.getComponent(i, along) + len / 2) * .125; uv[i * 2 + 1] = .5; } nn.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); w1skTint(nn, neonC(k)); nn.translate(c[0] + O[0], c[1] + O[1], c[2] + O[2]); G.neon.push(nn); } } }
    /* the metal caps round the rim (the 4 thin sides) */
    for (const q of [0, 1]) { const along = A[q], other = A[1 - q]; for (const side of [mn[other], mx[other]]) { const lo = mn.slice(), hi = mx.slice(); lo[other] = side - .3; hi[other] = side + .3; lo[ax] -= .05; hi[ax] += .05; box('metal', lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], new THREE.Color(0x9c98b4), .12); } } };
  for (const D of V.bodies) { const k = D.arm.startsWith('ch_') ? 'chan' : D.arm, n = k === 'chan' ? (D.arm === 'ch_green' ? 'z' : D.arm === 'ch_orange' ? 'x' : 'y') : ({ purple: 'y', yellow: 'y', green: 'z', orange: 'x' })[k];
    if (D.arm === 'green') { for (const b of V.boxes) if (b[6] === 'green') skinBox('green', b.slice(0, 3), b.slice(3, 6), 'z', [], false); skinBox('green', D.min, D.max, 'z', [1, -1], true, false); /* (cores round the hole, panels skip it; the rim caps of the whole slab) */ }
    else skinBox(k, D.min, D.max, n, [1, -1], true); }
  { const b = V.boxes.find(b => b[6] === 'final'); if (b) skinBox('final', b.slice(0, 3), b.slice(3, 6), 'y', [1], true); }
  /* the GENERATOR PORTS: a metal ring + a glowing disc round each switch, in its blade's colour */
  for (const Gn of V.gens) { const n = new THREE.Vector3(...Gn.n), at = new THREE.Vector3(...Gn.at).add(new THREE.Vector3(...O)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const ring = new THREE.TorusGeometry(4.2, .35, 6, 20); ring.rotateX(Math.PI / 2); ring.applyQuaternion(q); ring.translate(at.x + n.x * .2, at.y + n.y * .2, at.z + n.z * .2); G.metal.push(w1skG(ring, 'metal', new THREE.Color(0xc8c4dc)));
    const disc = new THREE.CircleGeometry(3.8, 20); disc.rotateX(-Math.PI / 2); disc.applyQuaternion(q); disc.translate(at.x + n.x * .08, at.y + n.y * .08, at.z + n.z * .08); G.glow.push(w1skG(disc, 'glow', neonC(Gn.id).multiplyScalar(.7))); }
  const M = w1skMesh(G, 'world1 propeller skin'); st.skin = M; scene.add(M.group); st.skinStat = { draws: M.draws, tris: M.tris };
  st.skinMats = new Set(['purple', 'green', 'orange', 'yellow', 'chan', 'final'].map(k => W1.mats && W1.mats[k]).filter(Boolean)); st.blockM = S.cells.filter(m => st.skinMats.has(m.material));
  w1PropSkinShow(S, W1.skin); }
function w1PropSkinShow(S, on) { const st = S.prop; if (!st || !st.skin) return; st.skin.group.visible = !!on; S.cells = S.cells.filter(m => !st.blockM.includes(m)); if (!on) S.cells.push(...st.blockM); for (const m of st.blockM) m.visible = !on; }
/* LOOK PASS 2 (Colin: "an empty plank"): the two flat platforms dressed as districts with the BUILDING KIT (12s_w1bld w1bBlock: real breakable cells, roofs you can
   stand on, ledges, wall-run faces to the street). Sector frame, at [x, z] = the footprint centre, faces toward the street / the centre. Kept clear: purple's landing
   street (x 11..25 from the pad to fight1), fight1's ring (r 12 round (18, -76)), the generator's brick shell (12..24, -58..-46), the pink tower (40, -92), the
   hub channel strip (14..22, -40..-32); yellow's plates, the ziggurat (66..94, 6..34), its fight ring and its channel (32..40, 14..22). */
const W1PROP_BLD = { purple: [{ id: 'pw1', type: 'low', at: [-7, -88], w: 10, d: 12, face: 1, awn: 'pinkM', roof: ['ac'] }, { id: 'pw2', type: 'mid', at: [-7, -72], w: 10, d: 12, face: 1, roof: ['tank', 'antenna'] },
    { id: 'pw3', type: 'tall', at: [-6, -42], w: 12, d: 14, face: 1, fire: true, roof: ['dish'] }, { id: 'pe1', type: 'mid', at: [43, -76], w: 12, d: 12, face: 3, awn: 'cyanM', roof: ['vents'] },
    { id: 'pe2', type: 'shop', at: [43, -61], w: 12, d: 12, face: 3, roof: ['ac', 'hut'] }, { id: 'pe3', type: 'tall', at: [43, -43], w: 12, d: 14, face: 3, roof: ['antenna'] }],
  yellow: [{ id: 'yn1', type: 'low', at: [48, 44], w: 12, d: 8, face: 0, gold: true, roof: ['ac'] }, { id: 'yn2', type: 'corner', at: [70, 44], w: 12, d: 8, face: 0, gold: true }, { id: 'ys1', type: 'shop', at: [68, -9], w: 10, d: 8, face: 2, gold: true, awn: 'pinkM' }] };
function w1PropBld(S) { if (!W1.bld || typeof w1bBlock !== 'function') return; const st = S.prop; st.bld = [];
  for (const id of ['purple']) { /* (yellow's rows wait for its own sixth: Colin, one sixth at a time -- and 14 draws / 29k tris saved) */ const top = S.T.prop.bodies.find(b => b.arm === id).max[1]; const B = w1bBlock(W1PROP_BLD[id], { origin: [S.O[0], S.O[1] + top, S.O[2]], rot: S.rot, sec: S.id, id: S.id + ':bld_' + id }); st.bld.push(B); }
  st.bldStat = st.bld.map(B => { try { const s = B.stat(); return { houses: B.houses.length, draws: s.draws, tris: s.tris, ms: s.apiMs, snap: s.snapErr }; } catch (e) { return { houses: B.houses.length }; } }); }
/* the START CORNER's FIRST STREET (Colin's concept: the painted road, the crosswalk, the curbs): the street kit (12s_w1street) laid on the purple platform from the
   start pad north past the first fight -- an 18 m street (12 m road: lane dashes, the neon edge lines, kerbs + reflector studs, grates; 3 m paved sidewalks)
   32 m long, then a CROSSING (the crosswalk bars, the neon turning the corners). Visual: the platform's collider stays her floor (the kerb steps are 0.2 m). */
function w1PropStreet(S) { if (typeof w1skSub !== 'function') return; const O = S.O, top = S.T.prop.bodies.find(b => b.arm === 'purple').max[1], G = { stone: [], asphalt: [], metal: [], neon: [], glow: [] };
  const lay = (sub, x, z, rotY = 0) => { for (const f of Object.keys(sub.geos)) for (const g of sub.geos[f]) { const c = g.clone(); if (rotY) c.rotateY(rotY); c.translate(O[0] + x, O[1] + top + .02, O[2] + z); G[f].push(c); } };
  lay(w1skSub('street', { len: 32 }), 18, -80); lay(w1skSub('crossing'), 18, -55);
  const M = w1skMesh(G, 'world1 start street'); scene.add(M.group); S.prop.street = M; S.prop.streetStat = { draws: M.draws, tris: M.tris }; }
/* the START CORNER's orange BRICK walls (Colin's concept: walls you blast through): the props worker's breakable brick cells (12s_w1props w1bpWall, its orange
   brick family), ragged tops (bricks knocked off the top courses), only the bottom course anchored (a floating platform: no ground under it). On the first street:
   a wall on the west sidewalk, a broken one on the east, a low one across part of the road (cover for the first fight). [x0, z0, x1, z1, h, seed], sector frame. */
const W1PROP_BRK = [[9, -87, 16, -86, 3.5, 11], [-1, -91, 9, -90, 3, 3], [27, -71, 36, -70, 3.5, 5], [10, -64, 16, -63, 1.5, 7]];   /* the first: across the road's left half, in the start view (blast it or go round) */
function w1PropBricks(S) { if (typeof w1bpWall !== 'function') return; const O = S.O, top = S.T.prop.bodies.find(b => b.arm === 'purple').max[1]; S.prop.bricks = [];
  for (const [x0, z0, x1, z1, h, seed] of W1PROP_BRK) { const gx = x1 - x0 > z1 - z0;
    S.prop.bricks.push(w1bpWall(O[0] + x0, O[2] + z0, O[0] + x1, O[2] + z1, O[1] + top, O[1] + top + h, { anchorBase: true, gaps: (i, j, k, I, J, K) => { const a = gx ? i : k, hh = w1bpH(a + seed * 31, k + i, seed); return (j === J - 1 && hh < .34) || (j === J - 2 && hh < .07 && w1bpH(a, 9, seed) < .5) || (j >= J - 3 && w1bpH(a * .21, 3, seed) < .16); } })); } }
/* the START CORNER's BARRELS / FIRE / DEBRIS (Colin's concept): the game's explosive barrels (01 addBarrel: shoot them, they blow + burn, 12s_w1props) bunched by the
   brick walls, two BURNING barrels (a fire that keeps going: the props worker's burn, never burning down) and rubble piles + crates (the props kit). Sector frame. */
const W1PROP_CLUT = { barrels: [[7.5, -84.6], [6.6, -85.8], [17.6, -88.6], [26.5, -73]], fires: [[28.5, -82], [9, -61.8]], rubble: [[12, -84.2, .4], [4, -89.3, 1.3], [31, -68.8, 2.2], [24, -89, 0]], crates: [[33.5, -66, .3, 'pink'], [-0.5, -88.6, 1.1, 'cyan']] };
function w1PropClutter(S) { const O = S.O, y = O[1] + S.T.prop.bodies.find(b => b.arm === 'purple').max[1], C = W1PROP_CLUT, out = S.prop.clutter = { barrels: 0, fires: 0, props: 0 };
  if (typeof addBarrel === 'function') for (const [x, z] of C.barrels.concat(C.fires)) { addBarrel(O[0] + x, O[2] + z, y); out.barrels++; }
  if (typeof W1BP !== 'undefined' && W1BP.burns) for (const [x, z] of C.fires) { W1BP.burns.push({ x: O[0] + x, y: y + 1.05, z: O[2] + z, t: 0, T: 1e9, acc: 0, sm: 0, pts: [[0, 0], [.15, -.1], [-.12, .1]], keep: true }); out.fires++; }
  if (typeof w1bpPlace === 'function') { for (const [x, z, ry] of C.rubble) if (w1bpPlace('rubble', O[0] + x, y, O[2] + z, ry)) out.props++; for (const [x, z, ry, col] of C.crates) if (w1bpPlace('crate', O[0] + x, y, O[2] + z, ry, { col })) out.props++; } }
/* the START CORNER's ROBOTS (Colin's concept: a couple of robots in the street): two of the game's robot enemies (04 addGolem, the mech skin when it is loaded)
   standing on the first street when she lands -- one at the crossing ahead, one by the east wall. Lifted onto the platform (addGolem looks for its ground from 40 m). */
const W1PROP_ROB = [[22, -60, Math.PI], [31, -76, -Math.PI / 2]];
function w1PropRobots(S) { if (typeof addGolem !== 'function') return; const O = S.O, y = O[1] + S.T.prop.bodies.find(b => b.arm === 'purple').max[1]; S.prop.robots = [];
  for (const [x, z, yaw] of W1PROP_ROB) { const G = addGolem(O[0] + x, O[2] + z, 0); if (!G) continue; G.pos.set(O[0] + x, y, O[2] + z); G.yaw = yaw; G.vel.set(0, 0, 0); G.w1start = true; S.prop.robots.push(G); } }
function w1PropNeed(S, k) { const st = S.prop; if (k.startsWith('beat:')) return S.done.has(k.slice(5)); if (k === 'seal') return !st.seal; if (k === 'cell') return st.cell; if (k === 'plates') return st.plates.every(Boolean); return false; }
function w1PropLog(S, what) { S.prop.log.push([+clock.toFixed(1), what]); if (S.prop.log.length > 24) S.prop.log.shift(); }
function w1PropTick(S, P, dt) { const st = S.prop; if (!st) return; const p = P.pos, near = (q, r) => p.distanceTo(q) < r;
  st.plates.forEach((on, i) => { if (!on && near(st.plateP[i], 3)) { st.plates[i] = true; st.plateM[i].material = st.mats.yellow.lit; w1PropLog(S, 'plate ' + i); } });
  if (!st.cell && near(st.cellP, 3)) { st.cell = true; st.cellM.material = st.mats.green.lit; w1PropLog(S, 'cell'); }
  for (const id in st.gens) { const R = st.gens[id]; if (R.on) continue; const ready = R.G.need.every(k => w1PropNeed(S, k)); if (ready !== R.ready) { R.ready = ready; R.m.material.emissiveIntensity = ready ? .9 : .12; }
    if (ready && near(R.sw, 4.5)) { R.on = true; R.m.material = st.mats[id].lit; R.beam.visible = true; st.lit++; w1PropLog(S, 'GEN ' + id + ' ' + st.lit + '/4'); secBeat(S, (S.T.prop.genSeg || {})[id] || 'gen_' + id);
      try { if (typeof w1CubeFace === 'function' && S.P.cube) w1CubeFace(S.P.cube, { purple: '-z', green: '-x', orange: '+z', yellow: '+x' }[id], true); } catch (e) {}   /* its beam arrives: that hub face lights (piece 2, 2372) */
      if (st.lit === 4) { if (st.hubL) lchLive(st.hubL, true); try { if (typeof w1CubeFace === 'function' && S.P.cube) w1CubeFace(S.P.cube, '+y', true); } catch (e) {} secBeat(S, 'gen4of4'); w1PropLog(S, 'HUB LAUNCHER LIVE'); } } } }
/* the FLIP DOOR (a GF.pre hook: top of gravTick, her position in the world): owned by the green blade, SLAMMING, over the door within 3.5 m of its face -> it
   breaks open (GF.holeOn: no floor at the face) -- she drops into the slab, its field's up flips at the mid-plane (her frame turns at the orbit rate, the camera
   with it), she comes out of the far face; the moment she is clear of it the door REPAIRS behind her (she lands on the far face). 4 s with no pass: it repairs. */
function w1PropPre(dt, P) { const S = W1.inst; if (!S || !S.prop || !S.vox) return; const st = S.prop, F = S.T.prop.flip, gb = S.vox.byArm[F.blade]; if (!gb || !GF.orb) return;
  const c = st.doorC, p = P.pos, inR = Math.abs(p.x - c.x) < F.half + .4 && Math.abs(p.y - c.y) < F.half + .4, dz = p.z - c.z;
  if (st.door === 'shut') { if (GF.orb.own === gb.k && P.slam && !P.grounded && inR && Math.abs(dz) < F.th + 3.5) { st.door = 'open'; st.doorSide = Math.sign(dz) || 1; st.doorT = 0; GF.holeOn = true; st.doorM.visible = false;
      /* the turn's axis: her facing on the face (world), or her right -- the field inside the door turns the entry normal about it by pi across the slab */
      const n = new THREE.Vector3(0, 0, st.doorSide), fw = new THREE.Vector3(Math.sin(P.yaw), 0, Math.cos(P.yaw)).applyQuaternion(GF.Qd); fw.addScaledVector(n, -fw.dot(n)); if (fw.lengthSq() < 1e-4) fw.set(1, 0, 0); fw.normalize();
      st.doorN = n; st.doorAx = W1.flipTurn === 'ROLL' ? fw : fw.clone().cross(n).normalize(); GF.fieldHook = w1DoorField; w1PropLog(S, 'DOOR OPEN (slam, ' + W1.flipTurn + ')'); try { sfxSet('whoosh', .5, .4, .5); } catch (e) {} } return; }
  st.doorT += dt; const through = Math.sign(dz) === -st.doorSide && Math.abs(dz) > F.th + .4;
  if (through) { const vn = P.vel.z * -st.doorSide; P.vel.z = -st.doorSide * Math.min(Math.max(vn, 0), 3); P.slam = false; }   /* out of the far face: her slam speed trimmed to 3 m/s along the normal, so the far face's pull catches her (and the slam cannot reopen it) */
  if (through || st.doorT > 4 || !inR) { st.door = 'shut'; GF.holeOn = false; GF.fieldHook = null; st.doorM.visible = true; if (through) st.flips++; w1PropLog(S, through ? 'THROUGH: door repaired' : 'door repaired (no pass)'); } }
GF.pre.push(w1PropPre);
/* the door's FIELD (00b gravRC's hook, only near the open door): across the slab (from 1 m outside the entry face to 1 m outside the far one) up = the entry
   normal turned by pi * smoothstep(t) about st.doorAx -- no snap, and her frame (slerped at the orbit rate) follows that axis: a head-over tip (PITCH) or a
   sideways roll (ROLL). Her height reads 2 m (in the air: the door's hole has no floor). */
const _w1dq = new THREE.Quaternion(), _w1dd = new THREE.Vector3();
function w1DoorField(pos, up) { const S = W1.inst, st = S && S.prop; if (!st || st.door !== 'open' || !st.doorAx) return undefined; const F = S.T.prop.flip, c = st.doorC;
  if (Math.abs(pos.x - c.x) > F.half + 2 || Math.abs(pos.y - c.y) > F.half + 2) return undefined; const d = _w1dd.subVectors(pos, c).dot(st.doorN); if (Math.abs(d) > F.th + 3) return undefined;
  let t = (F.th + 1 - d) / (2 * F.th + 2); t = Math.max(0, Math.min(1, t)); t = t * t * (3 - 2 * t);
  up.copy(st.doorN).applyQuaternion(_w1dq.setFromAxisAngle(st.doorAx, Math.PI * t)); GF.rcH = 2; return up.dot(_w1dd.subVectors(pos, GF.cube.c)) - 2; }
/* purple's SEAL: a blast near it opens it (explode is wrapped: its point may be in her local frame while a body owns her -- both are tried) */
function w1PropBoom(p, R) { const S = W1.inst; if (!S || !S.prop || !S.prop.seal || !p) return; const st = S.prop, w = GF.local && typeof gfW === 'function' ? gfW(p, new THREE.Vector3()) : p;
  if (Math.min(p.distanceTo(st.sealC), w.distanceTo(st.sealC)) > (R || 2.3) + 6) return;
  st.seal = false; const b = st.sealSt; b.min.set(1e6, 1e6, 1e6); b.max.set(1e6 + 1, 1e6 + 1, 1e6 + 1); S.cells = S.cells.filter(m => { if (W1.mats && m.material === W1.mats.seal) { m.visible = false; if (m.parent) m.parent.remove(m); return false; } return true; }); w1PropLog(S, 'SEAL blown'); }
if (W1.on && typeof explode === 'function') explode = (f => function (p, R) { try { w1PropBoom(p, R); } catch (e) {} return f.apply(this, arguments); })(explode);
/* the MOVERS: a slider / a lift (one STATIC box each) or the rotator (a chain of 2 m boxes along the turning bar); each frame its pose -> its colliders + mesh, and
   she rides it (her position carried by its motion while she stands on it). Ping-pong with 15 % holds at the ends. */
function w1MovU(t, T) { const u = (t % T) / T; return u < .15 ? 0 : u < .5 ? (1 - Math.cos((u - .15) / .35 * Math.PI)) / 2 : u < .65 ? 1 : (1 + Math.cos((u - .65) / .35 * Math.PI)) / 2; }
function w1ArchBuild(S) { const A = S.T.arch; if (!A) return; S.movers = []; const O = S.O;
  const mat = new THREE.MeshStandardMaterial({ color: 0x2d6f86, roughness: .6, metalness: .3 }), trim = W1.mats && W1.mats.trim || new THREE.MeshBasicMaterial({ color: 0xff4fb0 });
  for (const [id, M] of Object.entries(A.movers)) { const p = A.P.find(q => q[0] === id), [, , x, z, w, d, y] = p, [X, Z] = secTf(S, x, z), g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), mat); body.position.y = -.6; g.add(body); const rim = new THREE.Mesh(new THREE.BoxGeometry(w + .1, .12, d + .1), trim); rim.position.y = -.05; g.add(rim);
    const under = new THREE.Mesh(new THREE.BoxGeometry(w * .5, .8, d * .5), mat); under.position.y = -1.6; g.add(under);
    g.position.set(X, O[1] + y, Z); S.group.add(g);
    const cols = []; const n = M.kind === 'rot' ? Math.round(d / 2) : 1; for (let i = 0; i < n; i++) { const b = { min: new THREE.Vector3(), max: new THREE.Vector3(), m: null, w1mov: id }; STATIC.push(b); cols.push(b); }
    S.movers.push({ id, M, x: X, z: Z, y: O[1] + y, w, d, g, cols, pose: { x: X, y: O[1] + y, z: Z, a: 0 } }); }
  try { warmObj(S.group); } catch (e) {} w1ArchPose(S, 0); }
function w1ArchPose(S, t) { for (const V of S.movers) { const M = V.M, P = V.pose; let x = V.x, y = V.y, z = V.z, a = 0;
    if (M.kind === 'slide') { const u = w1MovU(t, M.T), v = M.a + (M.b - M.a) * u, [X, Z] = M.axis === 'x' ? secTf(S, v, 0) : secTf(S, 0, v); if (M.axis === 'x') x = X; else z = Z; }
    else if (M.kind === 'lift') y = S.O[1] + M.a + (M.b - M.a) * w1MovU(t, M.T);
    else if (M.kind === 'rot') a = (t / M.T) * Math.PI * 2;
    P.x = x; P.y = y; P.z = z; P.a = a; V.g.position.set(x, y, z); V.g.rotation.y = a;
    if (M.kind === 'rot') { const n = V.cols.length, sn = Math.sin(a), cs = Math.cos(a); V.cols.forEach((b, i) => { const k = -V.d / 2 + 1 + i * 2, cx = x + sn * k, cz = z + cs * k, h = Math.max(V.w, 2) / 2; b.min.set(cx - h, y - 1.2, cz - h); b.max.set(cx + h, y, cz + h); }); }
    else { const b = V.cols[0]; b.min.set(x - V.w / 2, y - 1.2, z - V.d / 2); b.max.set(x + V.w / 2, y, z + V.d / 2); } } }
function w1ArchTick(S, P, dt) { if (!S.movers) return; S.archT = (S.archT || 0) + dt; const before = S.movers.map(V => Object.assign({}, V.pose));
  w1ArchPose(S, S.archT);
  /* ride: grounded on a mover's top (its last pose) -> carried by its motion */
  if (P.grounded && GF.kind === 'flat') S.movers.forEach((V, i) => { const b = before[i]; if (Math.abs(P.pos.y - b.y) > .45) return; let on = false;
      if (V.M.kind === 'rot') { const dx = P.pos.x - b.x, dz = P.pos.z - b.z, k = dx * Math.sin(b.a) + dz * Math.cos(b.a), q = dx * Math.cos(b.a) - dz * Math.sin(b.a); on = Math.abs(k) < V.d / 2 + .3 && Math.abs(q) < Math.max(V.w, 2) / 2 + .3;
        if (on) { const da = V.pose.a - b.a, c = Math.cos(da), s2 = Math.sin(da); P.pos.x = b.x + dx * c + dz * s2; P.pos.z = b.z - dx * s2 + dz * c; P.yaw += da; } }
      else { on = Math.abs(P.pos.x - b.x) < V.w / 2 + .3 && Math.abs(P.pos.z - b.z) < V.d / 2 + .3; if (on) { P.pos.x += V.pose.x - b.x; P.pos.y += V.pose.y - b.y; P.pos.z += V.pose.z - b.z; } }
      if (on) W1.riding = V.id; });
  /* checkpoints + the jetpack refuel pad (P3's east edge: the 30 m jet gap to P4) */
  if (P.grounded && GF.kind === 'flat') { const A = S.T.arch; for (const id of A.ckpt) { const p = A.P.find(q => q[0] === id), [X, Z] = secTf(S, p[2], p[3]); if (Math.abs(P.pos.x - X) < p[4] / 2 && Math.abs(P.pos.z - Z) < p[5] / 2 && Math.abs(P.pos.y - S.O[1] - p[6]) < .6) { if (W1.ckpt !== id) W1.ckptLog.push([id, +clock.toFixed(1)]); W1.ckpt = id; } }
    const [fx, fz] = secTf(S, A.fuel[0], A.fuel[2]); if (Math.hypot(P.pos.x - fx, P.pos.z - fz) < 4 && Math.abs(P.pos.y - S.O[1] - A.fuel[1]) < 1) JET.fuel = JET.max; } }
/* BLOCKOUT COLOURS by role (a code, not a look): the road darkest, the kerbed blocks mid, buildings lighter by HEIGHT CLASS (low = one wall run, mid = sprint + lip tap,
   tall = a chain), the teaching wall lightest, the start pad + bridge steel with her PINK ring */
const W1MAT = { purple: 0x7a3fb0, green: 0x2f9a4a, orange: 0xc0652a, yellow: 0xc9a630, chan: 0xc9c3e0, final: 0x4a4560, room: 0x3d6e48, seal: 0x8a5a3a, lm_purple: 0x9a6ad0, lm_yellow: 0xf0d060, lm_orange: 0xe08040, lm_green: 0x70f090, beam: 0x8f89b2, disc: 0x6f6a8e, plaza: 0x4a4560, blk4: 0xb3adcf, blk2: 0xd6d0ea, farblk: 0x3a3650, nub: 0xc9c3e0, slab: 0x2a2636, road: 0x17141d, kerb: 0x3d3750, bldL: 0x6f6a8e, bldM: 0x8f89b2, bldT: 0xb3adcf, wall: 0xd6d0ea, drain: 0x08070a, site: 0x2f2a40, pad: 0x5d5b70, trim: 0xff4fb0 };
// ---- the sector frame -> the world (quarter turns)
function secTf(S, x, z) { const r = ((S.rot % 4) + 4) % 4, c = [[1, 0], [0, 1], [-1, 0], [0, -1]][r]; return [S.O[0] + x * c[0] - z * c[1], S.O[2] + x * c[1] + z * c[0]]; }
function secRect(S, x0, z0, x1, z1) { const a = secTf(S, x0, z0), b = secTf(S, x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
// ---- the sector's BEATS (the exit pad's power, later): secBeat emits, secOn listens; namespaced per instance
const W1SECS = new Map();   /* the placed sectors by id: secBeat / secOn take the instance OR its id (a piece's own part may only know the id) */
function secOf(S) { return typeof S === 'string' ? (W1SECS.get(S) || (W1SECS.set(S, { id: S, done: new Set() }), W1SECS.get(S))) : S; }
function secBeat(S, id) { S = secOf(S); if (S.done.has(id)) return; S.done.add(id); W1.beats.push([S.id, id, +clock.toFixed(1)]); try { window.dispatchEvent(new CustomEvent('secBeat', { detail: { sec: S.id, id } })); } catch (e) {} }
function secOn(S, id, fn) { const sid = typeof S === 'string' ? S : S.id; window.addEventListener('secBeat', e => { if (e.detail && e.detail.sec === sid && (!id || e.detail.id === id)) fn(e.detail); }); }
/* THE SECTOR EVENT API (the layout owns it; the piece workers call it -- docs/WORLD1_BEATS.md "PIECE SPECS"):
   secBeat(sec, id)            a BEAT done (fight1 / cube / sphere / core / hive): counted ONCE per sector, -> window 'secBeat' { sec, id }. The piece that owns the
                               beat calls it itself (cube -> 'cube', sphere -> 'sphere', core -> 'core' at 2/2); the layout fires fight1 + hive (its ENC fights).
   secOn(sec, id|null, fn)     hear a sector's beats (null = all of them)
   secEmit(sec, name, detail)  any other signal (nodeLit { id }, coreOpen, padLive): -> window 'sec:' + name, detail { sec, ...detail }
   secListen(sec, name, fn)    hear one of those for this sector
   secSpotSet(sec, id, p)         register a beat's SPOT (world [x, y, z], or a function returning one) -- the exit pad's cable starts + the HUD's go-here
   secSpotGet(sec, id)         -> world [x, y, z] | null
   secNext(sec)                -> the next unlit beat's world spot (the exit pad registers its own order with secNextFn(sec, fn); else the first spot not done)
   sec = the sector instance id ('s01') or the instance. All on window too (window.secBeat ...). */
function secEmit(S, name, d = {}) { const sid = typeof S === 'string' ? S : S.id; try { window.dispatchEvent(new CustomEvent('sec:' + name, { detail: Object.assign({}, d, { sec: sid }) })); } catch (e) {} }
function secListen(S, name, fn) { const sid = typeof S === 'string' ? S : S.id; window.addEventListener('sec:' + name, e => { if (e.detail && e.detail.sec === sid) fn(e.detail); }); }
function secSpotSet(S, id, p) { const X = secOf(S); (X.spots || (X.spots = new Map())).set(id, p); }
function secSpotGet(S, id) { const X = secOf(S), p = X.spots && X.spots.get(id); try { return typeof p === 'function' ? p() : p || null; } catch (e) { return null; } }
function secNextFn(S, fn) { secOf(S).nextFn = fn; }
function secNext(S) { const X = secOf(S); if (X.nextFn) try { return X.nextFn(); } catch (e) {} for (const id of ['fight1', 'cube', 'sphere', 'core', 'hive']) if (!X.done.has(id)) { const p = secSpotGet(X, id); if (p) return p; } return null; }
Object.assign(window, { secBeat, secOn, secEmit, secListen, secSpotSet, secSpotGet, secNext, secNextFn });
// ---- THE BUILDER: one table -> one placed sector (meshes merged per material per BLOCK CELL so the far side culls; colliders = STATIC boxes; ENC rows)
function secBuild(T, o = {}) { const S = { id: o.id || 'sec' + (++W1.n), O: o.origin || [0, 0, 0], rot: o.rot || 0, story: o.story !== false, T, floors: [], statics: [], cells: [], done: new Set(), enc: [] }, Y0 = S.O[1]; { const pre = W1SECS.get(S.id); if (pre) pre.done.forEach(d => S.done.add(d)); W1SECS.set(S.id, S); }
  const geo = new Map(), cellOf = (x, z) => Math.floor((x + T.H) / 120) + ',' + Math.floor((z + T.H) / 120);   /* 4 x 4 cells of 120 m */
  const add = (key, mat, g) => { const k = key + '|' + mat; if (!geo.has(k)) geo.set(k, { key, mat, list: [] }); geo.get(k).list.push(g); };
  const boxG = (x0, z0, x1, z1, y0, y1) => { const [a, b, c, d] = secRect(S, x0, z0, x1, z1), g = new THREE.BoxGeometry(c - a, y1 - y0, d - b); g.translate((a + c) / 2, Y0 + (y0 + y1) / 2, (b + d) / 2); return g; };
  /* the slab itself: 16 tiles (one per cell) so it culls with its cell */
  if (!T.noSlab) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = -T.H + i * 120, z0 = -T.H + j * 120; add(i + ',' + j, 'slab', boxG(x0, z0, x0 + 120, z0 + 120, -T.thick, 0)); }
  for (const [x0, z0, x1, z1, mat] of T.plates) { /* long plates (streets) are cut at the cell lines */
    const cuts = (a, b) => { const out = []; let s = a; for (let k = -T.H + 120; k < T.H; k += 120) if (k > a && k < b) { out.push([s, k]); s = k; } out.push([s, b]); return out; };
    for (const [xa, xb] of cuts(x0, x1)) for (const [za, zb] of cuts(z0, z1)) add(cellOf((xa + xb) / 2, (za + zb) / 2), mat, boxG(xa, za, xb, zb, 0, mat === 'road' ? .02 : .04)); }
  for (const [x0, z0, x1, z1, y0, y1, mat, layer] of T.boxes) { if (layer === 'story' && !S.story) continue; add(cellOf((x0 + x1) / 2, (z0 + z1) / 2), mat, boxG(x0, z0, x1, z1, y0, y1)); const [a, b, c, d] = secRect(S, x0, z0, x1, z1);
    const st = { min: new THREE.Vector3(a, Y0 + y0, b), max: new THREE.Vector3(c, Y0 + y1, d), m: null, w1: S.id }; STATIC.push(st); S.statics.push(st); }
  for (const [x0, z0, x1, z1, top] of T.floors) { const [a, b, c, d] = secRect(S, x0, z0, x1, z1); S.floors.push([a, b, c, d, Y0 + top]);
    if (Math.abs(x1 - x0) < 100) add('pads', 'pad', boxG(x0, z0, x1, z1, -1.5, 0)); }   /* the bridge pieces (the slab draws itself) */
  for (const P of T.pads) { const [x, z] = secTf(S, P.c[0], P.c[1]); S.floors.push({ c: [x, z], r: P.r * .93, top: Y0 }); const g = new THREE.CylinderGeometry(P.r, P.r * .8, 3, 6); g.translate(x, Y0 - 1.5, z); add('pads', 'pad', g);
    const tg = new THREE.TorusGeometry(P.r * .72, .18, 4, 6); tg.rotateX(Math.PI / 2); tg.rotateY(Math.PI / 6); tg.translate(x, Y0 + .06, z); add('pads', 'trim', tg); }   /* the pad's pink ring (her side) */
  S.group = new THREE.Group(); S.group.name = 'world1 ' + S.id;
  const dress = W1.dress && !neon01 && typeof w1skSub === 'function';
  for (const G of geo.values()) { if (dress && (G.mat === 'road' || G.mat === 'kerb')) { G.list.forEach(q => q.dispose()); continue; }   /* the street kit dresses them (w1Dress) */
    const g = mergeGeometries(G.list); G.list.forEach(q => q.dispose()); const col = W1MAT[G.mat] ?? 0x888888;
    const mat = W1.mats && W1.mats[G.mat] || ((W1.mats = W1.mats || {})[G.mat] = G.mat === 'trim' ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshStandardMaterial({ color: col, roughness: .9, metalness: .02 }));
    const m = new THREE.Mesh(g, mat); m.castShadow = G.mat.startsWith('bld') || G.mat === 'wall'; m.receiveShadow = true; m.userData.cell = G.key; g.computeBoundingSphere(); S.group.add(m); S.cells.push(m); }
  if (dress) try { w1Dress(S); } catch (e) { console.warn('world1 dress', e); S.dressErr = String(e && e.message); }
  if (T.decorate) T.decorate(S);
  scene.add(S.group);
  /* the ENC rows, in the world frame; each clear = a BEAT */
  for (const R of T.enc) { const c = secTf(S, R.c[0], R.c[1]), id = S.id + ':' + R.id; const E = encAdd(Object.assign({}, R, { id, c })); E.sec = S; S.enc.push(E); secSpotSet(S, R.beat || R.id, [c[0], S.O[1], c[1]]); if (R.armOn) secListen(S, R.armOn, () => { E.trig = R.armTrig || 13; encArm(E); });   /* armed by its event; from then on a trigger too, so a fight that gave up (she was away) resumes when she walks in */
    window.addEventListener('encCleared', e => { if (e.detail && e.detail.id === id) secBeat(S, R.beat || R.id); }); }
  return S; }
// ---- THE PIECES slotted in (Colin's go, Dec 19: "slot all four pieces ... one rough playable level"). Each piece is its own part + builder; the sector hands
// them its origin / turn / id and wires them: CUBE (05zo w1CubeBuild: its own GF.orb body via w1OrbAdd), SPHERE (12s_w1sphere w1sBuild + w1sOrbJoin), the CORE
// TOWER (12s_w1core w1kBuild: beams A / B to the nodes, beam C to the exit pad's 'core' segment), the PADS (12s_w1pads w1padsBuild: start pad + bridge gap,
// the exit pad's 5 segments + its lift, and the LAUNCHERS: the tower top -> INTO the cube, the cube top -> INTO the sphere, the sphere -> the tower roof, plus
// beat 3's PLACEHOLDER: the street west of the tower -> its roof). Turns: sector quarter turns rot -> rotY = -rot * PI / 2 (secTf's sense). A piece missing
// (its part not loaded) is skipped and logged. S.P = { cube, sphere, core, pads, log }.
function w1Pieces(S) { const T = S.T.pieces, P = S.P = { log: [] }, O = new THREE.Vector3(...S.O), rotY = -S.rot * Math.PI / 2, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const W = a => new THREE.Vector3(...a).applyQuaternion(q).add(O), L = v => v.clone().sub(O).applyQuaternion(q.clone().invert()).toArray().map(x => +x.toFixed(2)), home = W(S.T.home || [-114, 0, -275]);
  const tryB = (k, fn) => { try { P[k] = fn(); P.log.push(k + ' ok'); } catch (e) { P.log.push(k + ' FAILED ' + (e && e.message)); console.warn('world1 piece ' + k, e); } };
  if (typeof w1CubeBuild === 'function') tryB('cube', () => { const I = w1CubeBuild(T.cube && T.cube.c ? Object.assign({}, W1CUBE, { c: T.cube.c }) : W1CUBE, Object.assign({ origin: O.clone(), rotY, sec: S.id, home }, T.cube && T.cube.facesDark ? { facesDark: T.cube.facesDark } : {})); I.orbI = GF.orb ? GF.orb.bodies.indexOf(I.body) : -1; return I; });
  if (typeof w1sBuild === 'function') tryB('sphere', () => { const I = w1sBuild(W1S_T, { origin: W(T.sphere.c), rotY, sec: S.id }); w1sOrbJoin(I, S.O[1], home); if (!(I.orbI >= 0) && GF.orb) I.orbI = GF.orb.bodies.indexOf(I.body); return I; });
  /* the exit pad's 'core' segment (beam C's end): the pads' own segPt rule (5 round the launcher, r 8.7, .4 up; the order fight1 cube sphere core hive) -- checked against the built pad below */
  const ex = T.pads.find(r => r.kind === 'w1exit'), segCore = W([ex.at[0] + Math.sin(3 / 5 * Math.PI * 2) * 8.7, ex.at[1] + .4, ex.at[2] + Math.cos(3 / 5 * Math.PI * 2) * 8.7]);
  if (typeof w1kBuild === 'function') tryB('core', () => w1kBuild(S.id, { origin: W(T.core.at).toArray(), rot: S.rot, beamC: T.core.beamC,
    nodes: { cube: P.cube ? P.cube.nodePos.toArray() : W([-104, 119, 40]).toArray(), sphere: P.sphere ? P.sphere.spot().toArray() : W([0, 160, 90]).toArray() }, exitSeg: segCore.toArray() }));
  if (typeof w1padsBuild === 'function') tryB('pads', () => { const rows = T.pads.slice(), C = P.core, cu = P.cube, sp = P.sphere;
    const sock = C && C.launchSocket ? C.launchSocket.getWorldPosition(new THREE.Vector3()) : W([0, 60, 0]), top = C && C.I && C.I.topAt ? C.I.topAt.clone() : W([0, 60, 0]);
    /* beat 3 placeholder: the street -> the roof, landing 5 m off the tower-top launcher (never straight onto it) */
    const off = top.clone().sub(sock).setY(0); if (off.lengthSq() < 1) off.set(0, 0, -1); off.normalize(); const land = sock.clone().addScaledVector(off, 5).setY(top.y + .2);
    if (T.baseLaunch) rows.push({ kind: 'w1launch', id: 'base', at: T.baseLaunch.at, up: [0, 1, 0], to: L(land), apex: T.baseLaunch.apex });
    if (T.launch) rows.push(...T.launch(S, { cu, sp, C, L, W })); else {
    if (cu) rows.push({ kind: 'w1launch', id: 'tower', at: L(sock), up: [0, 1, 0], to: L(cu.c.clone().add(W([cu.h + 1, 0, 0]).sub(O))), orb: cu.orbI, apex: 16 });
    if (cu && sp && cu.socket) rows.push({ kind: 'w1launch', id: 'cube', at: L(cu.socket.pos), up: cu.socket.up.toArray(), to: L(sp.landP.clone().addScaledVector(sp.land, 2)), orb: sp.orbI, apex: 18 });
    if (sp && sp.sockets && sp.sockets.ret) rows.push({ kind: 'w1launch', id: 'sphere', at: L(sp.sockets.ret.pos), up: sp.sockets.ret.up.toArray(), to: L(land), apex: 10 });   /* the tower roof, 5 m off its own launcher (never onto the cannon) */ }
    const I = w1padsBuild(rows, { origin: O.clone(), rotY, sec: S.id, story: S.story });
    try { const E = I.exit, k = E.ids.indexOf('core'); if (k < 0) throw 0; const real = E.segPt(k); P.segErr = +real.distanceTo(segCore).toFixed(2); if (P.segErr > .5) P.log.push('beam C end off the core segment by ' + P.segErr + ' m'); } catch (e) {}
    return I; });
  try { if (P.core && P.core.hiveAt) { const E = S.enc.find(E => E.id === S.id + ':hive'); if (E) { E.c = [P.core.hiveAt.x, P.core.hiveAt.z]; secSpotSet(S, 'hive', P.core.hiveAt.toArray()); if (E.ring) E.ring.position.set(E.c[0], E.ring.position.y, E.c[1]); } } } catch (e) {}
  return P; }
// ---- THE STREET KIT DRESSING (KIT #1 composed into the sector; src/12s_w1street.js parts / materials). ?sb=world1 only (never Colin's neon01, which has its
// own layout). The blockout road / kerb plates give way to: every street as LONG runs (one road box, two sidewalks, two kerbs, two neon edge lines per segment,
// dashes every 6 m, a grate every 16 m -- the box-projected textures tile, so a 96 m run costs what one 8 m tile would x a few), the crossings (zebras on every
// arm, a manhole), the block tops in painted stone, the slab's RIM as a long edge run (two block courses, a cyan inset line, the coping, recessed panels every
// 8 m, struts every 24 m), and the BELLY: 4 x 4 underside bays (tiers, struts, belly lights, thrusters) scaled to 120 m each. Merged per material per 240 m
// QUADRANT (+ the rim), so the whole kit is a few dozen draws and its quadrants cull with the camera. Perf MISC: WORLD 1 STREET KIT ON / OFF (reload).
function w1Dress(S) { if (typeof w1skSub !== 'function' || neon01) return null; const T = S.T, H = T.H, L = [-228, -114, 0, 114, 228], BW = 24, SW = 18, wOf = c => c === -114 ? BW : SW;
  const C = W1SKC, Q = new Map(), key = (x, z) => Math.min(2, Math.max(0, Math.floor((x + H) / 240))) + ',' + Math.min(2, Math.max(0, Math.floor((z + H) / 240))), O = S.O, rotS = -S.rot * Math.PI / 2;
  const add = (fam, g) => { g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, k = key(cx, cz); if (!Q.has(k)) Q.set(k, { stone: [], asphalt: [], metal: [], neon: [], glow: [] }); Q.get(k)[fam].push(g); };
  const box = (fam, w, h, d, at, tint, rotY = 0, bev = .04, uvOff) => add(fam, w1skG(w1skBev(w, h, d, bev), fam, tint, at, rotY, uvOff));
  const strip = (w, t, d, at, rotY, col) => add('neon', w1skStrip(w, t, d, at, rotY, col));
  /* one street RUN: centre (cx, cz), length len along its axis (ns: along z), width w */
  const run = (cx, cz, len, w, ns) => { const r = ns ? 0 : Math.PI / 2, P = (a, y, b) => ns ? [cx + a, y, cz + b] : [cx + b, y, cz - a], sw = (w - 12) / 2;
    box('asphalt', ns ? 12 : len, .12, ns ? len : 12, P(0, -.12, 0), C.asphalt, 0, .02);
    for (const sd of [-1, 1]) { box('stone', ns ? sw : len, .2, ns ? len : sw, P(sd * (6 + sw / 2 + .17), 0, 0), C.stone, 0, .03); box('stone', ns ? .35 : len, .32, ns ? len : .35, P(sd * 6.17, -.12, 0), C.kerb, 0, .05);
      add('metal', w1skG(w1skBev(ns ? .34 : len, .05, ns ? len : .34, .015), 'metal', C.metalDk, P(sd * 5.4, -.03, 0))); strip(len, .06, .22, P(sd * 5.4, .01, 0), ns ? Math.PI / 2 : 0, C.cyan); }
    for (let t = -len / 2 + 3; t < len / 2 - 1; t += 6) { const g = new THREE.BoxGeometry(.15, .01, 3); const m = w1skG(g, 'asphalt', C.paint, P(0, .005, t), r); const uv = m.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 7) / 7 * .9 + .05, .975); add('asphalt', m); }
    for (let t = -len / 2 + 8; t < len / 2 - 4; t += 16) { const gp = w1skPart('grate'); for (const g of gp.geos.metal) { const c = g.clone(); c.rotateY(r + Math.PI / 2); const p = P(4.7 * (Math.round(t / 16) % 2 ? 1 : -1), .005, t); c.translate(p[0], p[1], p[2]); add('metal', c); } } };
  /* the runs between crossings, both directions */
  for (const x of L) { const w = wOf(x); let a = -H; for (const z of L) { const b = z - SW / 2; if (b - a > 6) run(x, (a + b) / 2, b - a, w, true); a = z + SW / 2; } if (H - a > 6) run(x, (a + H) / 2, H - a, w, true); }
  for (const z of L) { let a = -H; for (const x of L) { const b = x - wOf(x) / 2; if (b - a > 6) run((a + b) / 2, z, b - a, SW, false); a = x + wOf(x) / 2; } if (H - a > 6) run((a + H) / 2, z, H - a, SW, false); }
  /* the crossings: the carriageway box + a zebra on each arm + a manhole */
  for (const x of L) for (const z of L) { const wx = wOf(x); box('asphalt', wx, .12, SW, [x, -.12, z], C.asphalt, 0, .02);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a), off = (k % 2 ? wx : SW) / 2 - 1.6; for (let bb = -2; bb <= 2; bb++) { const al = bb * 1.2, g = new THREE.BoxGeometry(.6, .012, 3), m = w1skG(g, 'asphalt', C.paint, [x + sn * off + cs * al, .006, z + cs * off - sn * al], a); const uv = m.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 5) / 5 * .8 + .1, .972); add('asphalt', m); } }
    const mh = w1skPart('manhole'); for (const f of ['metal', 'neon']) for (const g of mh.geos[f]) { const c = g.clone(); c.translate(x + 3, .005, z - 3); add(f, c); } }
  /* the block tops (the kerbed plinths) in painted stone */
  for (const [x0, z0, x1, z1, y0, y1, mat] of T.boxes) if (mat === 'kerb') box('stone', x1 - x0, y1 - y0, z1 - z0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], C.stone, 0, .06);
  /* the RIM: per side, long courses + coping + the cyan line, panels every 8 m, struts every 24 m (face outward) */
  for (const [ox, oz, r] of [[0, -H, Math.PI], [H, 0, Math.PI / 2], [0, H, 0], [-H, 0, -Math.PI / 2]]) { const P = (a, y, b) => { const c = Math.cos(r), sn = Math.sin(r); return [ox + a * c + b * sn, y, oz - a * sn + b * c]; }, len = 2 * H;
    add('stone', w1skG(w1skBev(len, 1.4, 1.2, .06), 'stone', C.stone, P(0, -1.4, -.6), r)); add('stone', w1skG(w1skBev(len, 1.5, 1.0, .06), 'stone', C.stoneDk, P(0, -2.95, -.7), r, [.5, .25]));
    add('stone', w1skG(w1skBev(len, .25, .7, .06), 'stone', C.stoneLt, P(0, 0, -.35), r)); add('metal', w1skG(w1skBev(len, .16, .14, .02), 'metal', C.metalDk, P(0, -1.58, -.05), r));
    strip(len, .07, .06, P(0, -1.5, .03), r, C.cyan);
    for (let t = -H + 4; t < H; t += 8) add('stone', w1skG(w1skBev(1.6, .9, .1, .03), 'stone', C.stoneDk, P(t, -2.65, -.15), r));
    for (let t = -H + 12; t < H; t += 24) { const sp = w1skPart('strut'); for (const g of sp.geos.metal) { const c = g.clone(); c.scale(1.6, 1.6, 1.6); c.rotateY(r + Math.PI); const p = P(t, -3.4, -4); c.translate(p[0], p[1], p[2]); add('metal', c); } } }
  /* the BELLY: 4 x 4 underside bays, each 16 m scaled to 120 m, hung under the slab (12 m thick) */
  const bay = w1skSub('bay'), sc = 7.5; for (const bx of [-180, -60, 60, 180]) for (const bz of [-180, -60, 60, 180]) for (const f of Object.keys(bay.geos)) for (const g of bay.geos[f]) { const c = g.clone(); c.scale(sc, sc, sc); c.translate(bx, -T.thick, bz); add(f, c); }
  /* merged per quadrant, into the world */
  const out = []; for (const [k, G] of Q) { for (const f of Object.keys(G)) for (const g of G[f]) { if (rotS) g.rotateY(rotS); g.translate(O[0], O[1], O[2]); }
    const mk = w1skMesh(G, 'w1 dress ' + k); S.group.add(mk.group); for (const m of Object.values(mk.meshes)) { S.cells.push(m); out.push(m); } }
  S.dressStat = { quads: Q.size, meshes: out.length, tris: out.reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0) | 0 }; try { warmObj(S.group); } catch (e) {} return S.dressStat; }
// ---- the floor: only the sector's own (off it = the void). Under the slab (more than 3 m below a top) is the void too, so a fall never snaps back up
function w1Floor(x, z, y) { if (typeof W1 === 'undefined' || !W1 || !W1.on || !W1.inst) return null; if (typeof GF !== 'undefined' && GF.local) return GF.holeOn ? -1e4 : null;   /* (propeller) a FLIP DOOR open under her: no floor at the body's face (10_update's street-plane floor) */   /* on a gravity body (the cube / the sphere) her floor is that body's own (her local frame): never the slab's (the sphere worker's find, 2299: -500 here = no floor on the ball) */   /* (a hoisted var: earlier parts can ask before it is set) */ let best = -500; for (const F of W1.inst.floors) { let top, inside;
    if (Array.isArray(F)) { inside = x >= F[0] && x <= F[2] && z >= F[1] && z <= F[3]; top = F[4]; } else { inside = Math.hypot(x - F.c[0], z - F.c[1]) <= F.r; top = F.top; }
    if (inside && (y === undefined || y > top - 3) && top > best) best = top; } return W1.sky && best <= -500 ? null : best; }   /* (12t) sky mode: off its floors = the city below, not the void */
function w1ChunkSkip() { return typeof W1 !== 'undefined' && !!W1 && !!W1.on && !W1.sky; }   /* (12t) sky mode: the city's chunks stay */
/* FALL (perf WORLD 1: FALL). DEATH: off any edge she falls for real; once she is W1.dieY below the sector the camera STAYS where she left (the last ground she
   stood on, a little above and behind) and watches her drop away for 2.5 s, then she is back on the LAST CHECKPOINT (START until she reaches P2 / P3 / P5 / P7).
   (WRAP: the next build; for now it falls back to DEATH.) A secret platform below an edge catches her before that. */
function w1Fall(P, dt) { const S = W1.inst; if (P.grounded && GF.kind === 'flat') { W1.lastG = W1.lastG || new THREE.Vector3(); W1.lastG.copy(P.pos); }
  if (!W1.die && P.pos.y < S.O[1] + W1.dieY && GF.kind === 'flat') { const at = (W1.lastG || P.pos).clone(); W1.die = { t: 0, cam: at.clone().add(new THREE.Vector3(0, 5, 0)), prevHook: DBG.camHook };
    try { sfxSet('whoosh', .6, .5, .6); } catch (e) {} DBG.camHook = cam => { cam.position.copy(W1.die.cam); cam.lookAt(P.pos); }; W1.fallLog.push([+clock.toFixed(1), W1.ckpt || 'START']); }
  if (W1.die) { W1.die.t += dt; if (W1.die.t > 2.5) { DBG.camHook = W1.die.prevHook || null; W1.die = null; w1Respawn(P); } } }
function w1Respawn(P) { const S = W1.inst, id = W1.ckpt; if (!id) { w1Place(P, false); return; }
  if (S.T.vox) { const c = S.T.vox.ckpt.find(q => q[0] === id), [X, Z] = secTf(S, c[1], c[3]); try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {} P.pos.set(X, S.O[1] + c[2] + .05, Z); P.vel.set(0, 0, 0); P.grounded = true; return; }
  const p = S.T.arch.P.find(q => q[0] === id), [X, Z] = secTf(S, p[2], p[3]);
  P.pos.set(X, S.O[1] + p[6] + .05, Z); P.vel.set(0, 0, 0); P.grounded = true; }
function w1Place(P, dive) { const S = W1.inst, d = S.T.story.drop, [x, z] = secTf(S, d.at[0], d.at[1]); P.vel.set(0, 0, 0); P.yaw = camYaw = 0;
  if (dive && S.story) { try { if (conSkyDive({ x, z, alt: d.alt })) return; } catch (e) { console.warn('w1 dive', e); } }
  try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {}
  let y = S.O[1] + (d.y || 0); try { const f = floorBelow(x, z, y + 30); if (f > y - 5) y = f; } catch (e) {} P.pos.set(x, y + .05, z); P.grounded = true; }
/* THE SKY (Colin: "a big empty starfield"): a composed DOME (deep violet zenith -> a magenta horizon glow -> dark under), FAR SHAPES on a ring 430-600 m out
   (floating towers + islands, dark masses, a few with neon rims) and MIST under the blades (3 soft layers) so the drop reads deep. All fog-free, follow-the-
   camera for the dome only (the shapes + mist stay put: they parallax). Built once; perf MISC: WORLD 1 SKY. ~4 draws. */
function w1SkyTex(N, paint) { const cv = document.createElement('canvas'); cv.width = 16; cv.height = N; const x = cv.getContext('2d'); paint(x, N); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function w1SkyBuild() { if (W1.dome || neon01) return; const g = new THREE.Group(); g.name = 'world1 sky'; const O = W1.O;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(620, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, map: w1SkyTex(256, (x, N) => { const G = x.createLinearGradient(0, 0, 0, N);
    G.addColorStop(0, '#05030c'); G.addColorStop(.28, '#120828'); G.addColorStop(.43, '#2a0f48'); G.addColorStop(.49, '#6a2470'); G.addColorStop(.515, '#b04a8c'); G.addColorStop(.54, '#3c1440'); G.addColorStop(.7, '#120818'); G.addColorStop(1, '#050208'); x.fillStyle = G; x.fillRect(0, 0, 16, N); }) }));
  dome.renderOrder = -10; dome.frustumCulled = false; g.add(dome); W1.skyDome = dome;
  /* the far shapes: towers (stacked boxes, tapering) and floating islands (a slab + a hanging cone of blocks), merged; neon rims on every third */
  const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9091), dark = [], rim = [];
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + rng() * .2, R = 430 + rng() * 170, cx = O[0] + Math.sin(a) * R, cz = O[2] + Math.cos(a) * R, y0 = O[1] - 160 + rng() * 260;
    if (i % 2) { let w = 24 + rng() * 26, y = y0; for (let k = 0; k < 4; k++) { const h = 22 + rng() * 40; const b = new THREE.BoxGeometry(w, h, w * (.7 + rng() * .5)); b.translate(cx, y + h / 2, cz); dark.push(b); if (i % 3 === 0) { const r = new THREE.BoxGeometry(w + .8, 1.4, w * .7 + .8); r.translate(cx, y + h, cz); rim.push(r); } y += h; w *= .72; } }
    else { const w = 50 + rng() * 60, d = 40 + rng() * 50; const top = new THREE.BoxGeometry(w, 10, d); top.translate(cx, y0, cz); dark.push(top); for (let k = 1; k < 4; k++) { const b = new THREE.BoxGeometry(w * (1 - k * .24), 12, d * (1 - k * .24)); b.translate(cx, y0 - k * 12, cz); dark.push(b); }
      if (i % 3 === 0) { const r = new THREE.BoxGeometry(w + .8, 1.2, d + .8); r.translate(cx, y0 + 5, cz); rim.push(r); } } }
  const mg = a => { const m = mergeGeometries(a.map(q => q.index ? q.toNonIndexed() : q)); a.forEach(q => q.dispose()); return m; };
  g.add(new THREE.Mesh(mg(dark), new THREE.MeshBasicMaterial({ color: 0x1a0e2e, fog: false }))); if (rim.length) g.add(new THREE.Mesh(mg(rim), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .6, 1.8), fog: false, toneMapped: false })));
  /* the mist under the blades: 3 soft discs (a radial gradient), the lowest densest */
  const mt = w1SkyTex(64, () => {}); { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), G = x.createRadialGradient(64, 64, 4, 64, 64, 64); G.addColorStop(0, 'rgba(150,70,170,.85)'); G.addColorStop(.55, 'rgba(90,40,130,.45)'); G.addColorStop(1, 'rgba(40,16,70,0)'); x.fillStyle = G; x.fillRect(0, 0, 128, 128); mt.image = cv; mt.needsUpdate = true; }
  for (const [dy, r, op] of [[-30, 520, .28], [-75, 640, .38], [-130, 760, .55]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: mt, transparent: true, opacity: op, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(O[0], O[1] + dy, O[2]); m.renderOrder = 2; g.add(m); }
  scene.add(g); W1.dome = g; /* (Dec 23: NOT W1.sky -- that one means METRO's sky mode; the dome in it kept her in the street, never on the sector) */ try { warmObj(g); } catch (e) {} }
function w1Look() { if (!W1.look) return; if (W1.skyOn !== false) { try { w1SkyBuild(); if (W1.dome) { W1.dome.visible = true; W1.skyDome.position.copy(camera.position); } } catch (e) { if (!W1.skyErr) { W1.skyErr = String(e && e.message); console.warn('w1 sky', e); } } } else if (W1.dome) W1.dome.visible = false; try { ground.visible = false; } catch (e) {} try { for (const S of WSH.list) S.group.visible = false; } catch (e) {}
  if (!w1Look.hook) { w1Look.hook = true; const prev = scene.onBeforeRender; scene.onBeforeRender = function (...a) { const r = prev ? prev.apply(this, a) : undefined;   /* AT RENDER, after the look / weather set theirs */
      if (W1.on && W1.look && scene.fog) { scene.fog.color.setHex(0x120c22); scene.fog.near = W1.fogNear; scene.fog.far = W1.fogFar; }
      if (W1.on && W1.look) try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}   /* the city's horizon cards (skyline, bluffs, terrain): a floating slab has none */
      return r; }; }
  if (!W1.bg) W1.bg = new THREE.Color(0x0c0818); scene.background = W1.bg;   /* (in the tick, not at render: the hero's own pass keeps its clear background) */
  try { for (const g of mtnL) g.visible = false; } catch (e) {} }   /* the city's skyline / mountain rings: a floating slab has no horizon */
function w1SecTick(P, dt) { if (!W1.on || !P) return; try {
    if (W1.kit) { w1Look(); return; }
    if (!W1.inst) { W1.inst = secBuild(W1T, { id: 's01', origin: W1.O, rot: W1.rot, story: W1.story }); if (W1T.vox) w1VoxBuild(W1.inst); w1Pieces(W1.inst); if (neon01) neonConnect(W1.inst); else if (W1T.arch) w1ArchBuild(W1.inst); if (W1T.prop) w1PropBuild(W1.inst); }
    if (W1T.arch) w1ArchTick(W1.inst, P, dt); else if (W1T.vox) { w1VoxTick(W1.inst, P, dt); if (W1T.prop) w1PropTick(W1.inst, P, dt); }
    try { const Pd = W1.inst.P && W1.inst.P.pads; if (Pd && Pd.tick) Pd.tick(dt); } catch (e) {}
    if (!W1.placed && !selecting && model) { W1.placed = true; if (!W1.sky) w1Place(P, true); }   /* (12t) sky mode: she jacks into the city */
    if (W1.sky) { /* (12t) sky mode: a fall lands her in the city -- no void rule, no death */ }
    else if (!W1.ownFall) { if (P.pos.y < W1.O[1] + W1.fall) w1Place(P, false); }   /* (the slab + Colin's neon01: the old void rule) */
    else w1Fall(P, dt);
    if (W1.inst.neon) W1.inst.neon.tick(P,dt);
    if (!W1.sky) w1Look();
    if (W1.cullOn) { const c = camera.position; for (const m of W1.inst.cells) { const s = m.geometry.boundingSphere; m.visible = !s || c.distanceTo(s.center) - s.radius < W1.cull; } } else for (const m of W1.inst.cells) m.visible = true;
  } catch (e) { if (!W1.err) { W1.err = String(e && e.message || e); console.warn('world1', e); } } }
if (W1.on) update = (up => function (dt) { const r = up.apply(this, arguments); w1SecTick(player, dt); return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1 = { W1, T: W1T, get inst() { return W1.inst; }, place: dive => w1Place(player, dive), get vox() { return W1.inst && W1.inst.vox; }, get prop() { return W1.inst && W1.inst.prop; }, blade: (id, face) => w1Blade(id, face), beat: id => W1.inst && secBeat(W1.inst, id) };
  if (!W1.on || typeof perfRow !== 'function') return;
  const row = (label, k, key, on, off) => { const b = document.createElement('button'), l = () => b.textContent = label + ': ' + (W1[k] ? on : off); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1[k] = !W1[k]; try { localStorage.setItem(key, W1[k] ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('MISC', b); };
  row('WORLD 1 DROP-IN', 'story', 'jax.w1story', 'ON (the story layer: she skydives onto the start pad; reload)', 'OFF (world filler: she starts on the pad)');
  row('WORLD 1 SPACE LOOK', 'look', 'jax.w1look', 'ON (void + nebula dark, the fog out to ' + W1.fogFar + ' m)', 'OFF (the game\'s own sky + fog)');
  row('WORLD 1 STREET KIT', 'dress', 'jax.w1dress', 'ON (the slab + street kit dresses the sector; reload)', 'OFF (the blockout plates)');
  { const b = document.createElement('button'), l = () => b.textContent = 'WORLD 1: FALL ' + W1.fallMode + (W1.fallMode === 'DEATH' ? ' (a long watched fall, then the last checkpoint)' : ' (wrap: next build -- DEATH for now)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1.fallMode = W1.fallMode === 'DEATH' ? 'WRAP' : 'DEATH'; try { localStorage.setItem('jax.w1fall', W1.fallMode); } catch (er) {} l(); }); perfRow('MISC', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'WORLD 1 LAYOUT: ' + W1.layout + ({ ARCH: ' (the archipelago blockout, on hold; reload)', VOXNET: ' (the voxel-beam network: every beam its own gravity; reload)', PROPELLER: ' (the propeller: 4 blades round the gravity-cube hub; reload)' }[W1.layout] || ' (the slab; reload)'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1.layout = { SLAB: 'PROPELLER', PROPELLER: 'VOXNET', VOXNET: 'ARCH', ARCH: 'SLAB' }[W1.layout] || 'SLAB'; try { localStorage.setItem('jax.w1layout', W1.layout); } catch (er) {} l(); }); perfRow('MISC', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'WORLD 1: FLIP DOOR TURN ' + W1.flipTurn + (W1.flipTurn === 'PITCH' ? ' (head-over: about her right)' : ' (sideways: about her facing)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1.flipTurn = W1.flipTurn === 'PITCH' ? 'ROLL' : 'PITCH'; try { localStorage.setItem('jax.w1flip', W1.flipTurn); } catch (er) {} l(); }); perfRow('MISC', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'WORLD 1 PROPELLER SKIN: ' + (W1.skin ? 'ON (stone panels, metal rims, neon, glow ports)' : 'OFF (the blockout colours)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1.skin = !W1.skin; try { localStorage.setItem('jax.w1skin', W1.skin ? 'ON' : 'OFF'); } catch (er) {} if (W1.inst) w1PropSkinShow(W1.inst, W1.skin); l(); }); perfRow('MISC', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'WORLD 1 SKY: ' + (W1.skyOn !== false ? 'ON (the composed dome, far shapes, mist under the blades)' : 'OFF (the plain dark)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1.skyOn = W1.skyOn === false; l(); }); perfRow('MISC', b); }
  row('WORLD 1 PLATFORM BUILDINGS', 'bld', 'jax.w1bld', 'ON (the flat platforms dressed with the building kit; reload)', 'OFF (bare platforms; reload)');
  row('WORLD 1 BEAM GRAVITY', 'voxGrav', 'jax.w1voxg', 'ON (VOXNET: every beam its own gravity -- tops, sides, undersides; reload)', 'OFF (VOXNET: the beams are plain solid boxes; reload)');
  row('WORLD 1 FAR CULL', 'cullOn', 'jax.w1cull', 'ON (block cells past ' + W1.cull + ' m hidden)', 'OFF (all drawn)');
  const b = document.createElement('button'); b.textContent = 'WORLD 1: BACK TO THE START PAD'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (W1.inst) w1Place(player, false); }); perfRow('MISC', b); }, 0);
