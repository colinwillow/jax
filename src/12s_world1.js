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
  cullOn: (() => { try { return localStorage.getItem('jax.w1cull') !== 'OFF'; } catch (e) { return true; } })(), dress: (() => { try { return localStorage.getItem('jax.w1dress') === 'ON'; } catch (e) { return false; } })() /* (parked, default OFF: the sector is being re-laid as floating platforms -- Colin, b2327) */, cull: 340, fogNear: 140, fogFar: 560, beats: [], n: 0 };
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
const W1T = neon01 ? neonLayout(W1Base) : W1Base;
/* BLOCKOUT COLOURS by role (a code, not a look): the road darkest, the kerbed blocks mid, buildings lighter by HEIGHT CLASS (low = one wall run, mid = sprint + lip tap,
   tall = a chain), the teaching wall lightest, the start pad + bridge steel with her PINK ring */
const W1MAT = { slab: 0x2a2636, road: 0x17141d, kerb: 0x3d3750, bldL: 0x6f6a8e, bldM: 0x8f89b2, bldT: 0xb3adcf, wall: 0xd6d0ea, drain: 0x08070a, site: 0x2f2a40, pad: 0x5d5b70, trim: 0xff4fb0 };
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
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x0 = -T.H + i * 120, z0 = -T.H + j * 120; add(i + ',' + j, 'slab', boxG(x0, z0, x0 + 120, z0 + 120, -T.thick, 0)); }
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
  const W = a => new THREE.Vector3(...a).applyQuaternion(q).add(O), L = v => v.clone().sub(O).applyQuaternion(q.clone().invert()).toArray().map(x => +x.toFixed(2)), home = W([-114, 0, -275]);
  const tryB = (k, fn) => { try { P[k] = fn(); P.log.push(k + ' ok'); } catch (e) { P.log.push(k + ' FAILED ' + (e && e.message)); console.warn('world1 piece ' + k, e); } };
  if (typeof w1CubeBuild === 'function') tryB('cube', () => { const I = w1CubeBuild(W1CUBE, { origin: O.clone(), rotY, sec: S.id, home }); I.orbI = GF.orb ? GF.orb.bodies.indexOf(I.body) : -1; return I; });
  if (typeof w1sBuild === 'function') tryB('sphere', () => { const I = w1sBuild(W1S_T, { origin: W(T.sphere.c), rotY, sec: S.id }); w1sOrbJoin(I, S.O[1], home); if (!(I.orbI >= 0) && GF.orb) I.orbI = GF.orb.bodies.indexOf(I.body); return I; });
  /* the exit pad's 'core' segment (beam C's end): the pads' own segPt rule (5 round the launcher, r 8.7, .4 up; the order fight1 cube sphere core hive) -- checked against the built pad below */
  const ex = T.pads.find(r => r.kind === 'w1exit'), segCore = W([ex.at[0] + Math.sin(3 / 5 * Math.PI * 2) * 8.7, ex.at[1] + .4, ex.at[2] + Math.cos(3 / 5 * Math.PI * 2) * 8.7]);
  if (typeof w1kBuild === 'function') tryB('core', () => w1kBuild(S.id, { origin: W(T.core.at).toArray(), rot: S.rot, beamC: T.core.beamC,
    nodes: { cube: P.cube ? P.cube.nodePos.toArray() : W([-104, 119, 40]).toArray(), sphere: P.sphere ? P.sphere.spot().toArray() : W([0, 160, 90]).toArray() }, exitSeg: segCore.toArray() }));
  if (typeof w1padsBuild === 'function') tryB('pads', () => { const rows = T.pads.slice(), C = P.core, cu = P.cube, sp = P.sphere;
    const sock = C && C.launchSocket ? C.launchSocket.getWorldPosition(new THREE.Vector3()) : W([0, 60, 0]), top = C && C.I && C.I.topAt ? C.I.topAt.clone() : W([0, 60, 0]);
    /* beat 3 placeholder: the street -> the roof, landing 5 m off the tower-top launcher (never straight onto it) */
    const off = top.clone().sub(sock).setY(0); if (off.lengthSq() < 1) off.set(0, 0, -1); off.normalize(); const land = sock.clone().addScaledVector(off, 5).setY(top.y + .2);
    rows.push({ kind: 'w1launch', id: 'base', at: T.baseLaunch.at, up: [0, 1, 0], to: L(land), apex: T.baseLaunch.apex });
    if (cu) rows.push({ kind: 'w1launch', id: 'tower', at: L(sock), up: [0, 1, 0], to: L(cu.c.clone().add(W([cu.h + 1, 0, 0]).sub(O))), orb: cu.orbI, apex: 16 });
    if (cu && sp && cu.socket) rows.push({ kind: 'w1launch', id: 'cube', at: L(cu.socket.pos), up: cu.socket.up.toArray(), to: L(sp.landP.clone().addScaledVector(sp.land, 2)), orb: sp.orbI, apex: 18 });
    if (sp && sp.sockets && sp.sockets.ret) rows.push({ kind: 'w1launch', id: 'sphere', at: L(sp.sockets.ret.pos), up: sp.sockets.ret.up.toArray(), to: L(land), apex: 10 });   /* the tower roof, 5 m off its own launcher (never onto the cannon) */
    const I = w1padsBuild(rows, { origin: O.clone(), rotY, sec: S.id, story: S.story });
    try { const E = I.exit, k = E.ids.indexOf('core'), real = E.segPt(k); P.segErr = +real.distanceTo(segCore).toFixed(2); if (P.segErr > .5) P.log.push('beam C end off the core segment by ' + P.segErr + ' m'); } catch (e) {}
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
function w1Floor(x, z, y) { if (typeof W1 === 'undefined' || !W1 || !W1.on || !W1.inst) return null; if (typeof GF !== 'undefined' && GF.local) return null;   /* on a gravity body (the cube / the sphere) her floor is that body's own (her local frame): never the slab's (the sphere worker's find, 2299: -500 here = no floor on the ball) */   /* (a hoisted var: earlier parts can ask before it is set) */ let best = -500; for (const F of W1.inst.floors) { let top, inside;
    if (Array.isArray(F)) { inside = x >= F[0] && x <= F[2] && z >= F[1] && z <= F[3]; top = F[4]; } else { inside = Math.hypot(x - F.c[0], z - F.c[1]) <= F.r; top = F.top; }
    if (inside && (y === undefined || y > top - 3) && top > best) best = top; } return best; }
function w1ChunkSkip() { return typeof W1 !== 'undefined' && !!W1 && !!W1.on; }
function w1Place(P, dive) { const S = W1.inst, d = S.T.story.drop, [x, z] = secTf(S, d.at[0], d.at[1]); P.vel.set(0, 0, 0); P.yaw = camYaw = 0;
  if (dive && S.story) { try { if (conSkyDive({ x, z, alt: d.alt })) return; } catch (e) { console.warn('w1 dive', e); } }
  try { if (GF.orb && GF.kind !== 'flat') { if (GF.orb.own !== 'world') orbTake('world', P); orbFlat(true); } } catch (e) {}
  let y = S.O[1]; try { const f = floorBelow(x, z, S.O[1] + 30); if (f > S.O[1] - 5) y = f; } catch (e) {} P.pos.set(x, y + .05, z); P.grounded = true; }
function w1Look() { if (!W1.look) return; try { ground.visible = false; } catch (e) {} try { for (const S of WSH.list) S.group.visible = false; } catch (e) {}
  if (!w1Look.hook) { w1Look.hook = true; const prev = scene.onBeforeRender; scene.onBeforeRender = function (...a) { const r = prev ? prev.apply(this, a) : undefined;   /* AT RENDER, after the look / weather set theirs */
      if (W1.on && W1.look && scene.fog) { scene.fog.color.setHex(0x120c22); scene.fog.near = W1.fogNear; scene.fog.far = W1.fogFar; }
      if (W1.on && W1.look) try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}   /* the city's horizon cards (skyline, bluffs, terrain): a floating slab has none */
      return r; }; }
  if (!W1.bg) W1.bg = new THREE.Color(0x0c0818); scene.background = W1.bg;   /* (in the tick, not at render: the hero's own pass keeps its clear background) */
  try { for (const g of mtnL) g.visible = false; } catch (e) {} }   /* the city's skyline / mountain rings: a floating slab has no horizon */
function w1SecTick(P, dt) { if (!W1.on || !P) return; try {
    if (W1.kit) { w1Look(); return; }
    if (!W1.inst) { W1.inst = secBuild(W1T, { id: 's01', origin: W1.O, rot: W1.rot, story: W1.story }); w1Pieces(W1.inst); if (neon01) neonConnect(W1.inst); }
    try { const Pd = W1.inst.P && W1.inst.P.pads; if (Pd && Pd.tick) Pd.tick(dt); } catch (e) {}
    if (!W1.placed && !selecting && model) { W1.placed = true; w1Place(P, true); }
    if (P.pos.y < W1.O[1] + W1.fall) { w1Place(P, false); }   /* the void: back on the start pad */
    if (W1.inst.neon) W1.inst.neon.tick(P,dt);
    w1Look();
    if (W1.cullOn) { const c = camera.position; for (const m of W1.inst.cells) { const s = m.geometry.boundingSphere; m.visible = !s || c.distanceTo(s.center) - s.radius < W1.cull; } } else for (const m of W1.inst.cells) m.visible = true;
  } catch (e) { if (!W1.err) { W1.err = String(e && e.message || e); console.warn('world1', e); } } }
if (W1.on) update = (up => function (dt) { const r = up.apply(this, arguments); w1SecTick(player, dt); return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1 = { W1, T: W1T, get inst() { return W1.inst; }, place: dive => w1Place(player, dive), beat: id => W1.inst && secBeat(W1.inst, id) };
  if (!W1.on || typeof perfRow !== 'function') return;
  const row = (label, k, key, on, off) => { const b = document.createElement('button'), l = () => b.textContent = label + ': ' + (W1[k] ? on : off); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1[k] = !W1[k]; try { localStorage.setItem(key, W1[k] ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('MISC', b); };
  row('WORLD 1 DROP-IN', 'story', 'jax.w1story', 'ON (the story layer: she skydives onto the start pad; reload)', 'OFF (world filler: she starts on the pad)');
  row('WORLD 1 SPACE LOOK', 'look', 'jax.w1look', 'ON (void + nebula dark, the fog out to ' + W1.fogFar + ' m)', 'OFF (the game\'s own sky + fog)');
  row('WORLD 1 STREET KIT', 'dress', 'jax.w1dress', 'ON (the slab + street kit dresses the sector; reload)', 'OFF (the blockout plates)');
  row('WORLD 1 FAR CULL', 'cullOn', 'jax.w1cull', 'ON (block cells past ' + W1.cull + ' m hidden)', 'OFF (all drawn)');
  const b = document.createElement('button'); b.textContent = 'WORLD 1: BACK TO THE START PAD'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (W1.inst) w1Place(player, false); }); perfRow('MISC', b); }, 0);
