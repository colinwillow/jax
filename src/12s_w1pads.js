// ================================================================ WORLD 1, PIECE 4 (b): THE START PAD + THE EXIT PAD, `W1P` (docs/WORLD1_BEATS.md, PIECE SPECS 4)
// A BUILDER + a PLACEMENT TABLE in the sector's own frame: w1padsBuild(rows, { origin, rotY, sec, story }) -> { start, exit, launchers, next(), dispose() }.
// Rows (sector frame: +Y up, +Z north, +X east; the layout worker's table):
//   { kind: 'w1start', at: [x, y, z], rotY, bridge: [z0, z1], bridgeW: 8, gap: [z0, z1] }   a 30 m lit hex landing pad + its bridge off its +Z corner (the
//        bridge's and the gap's z in the SECTOR frame, the layout's numbers; the gap = beat 1's running jump). The drop-in (the layout's story layer) lands here.
//   { kind: 'w1exit', at, rotY, segs: [5 ids] (default fight1 / cube / sphere / core / hive), beats: { <id>: [x,y,z], ... }, steps: true, to: [x,y,z], noCable: ['core'] (default: the core's own beam C) }
//        the EXIT pad: DEAD on arrival. 5 POWER SEGMENTS round its launcher, one per beat, each with a CABLE from that beat's spot. A beat done (secBeat ->
//        the sector's 'beat' event, id = the beat) lights its segment + cable pink. All 5 lit -> padLive (emitted once), the pad comes alive and its centre
//        LAUNCHER (12s_w1launch, path 'lift': the 245 m scripted climb, spec 4) fires her up to `to` (Sector 02's start pad). steps: the three floating
//        steps 9 m apart across the 30 m gap (each a run double jump, 10.0 m, MOVE_TABLE) on its -Z side.
//   { kind: 'w1launch', id, at, up: [nx, ny, nz], to: [x, y, z], orb: bodyIndex | null, apex }   one LAUNCHER anywhere (the tower top, the cube, the sphere).
// Ids are namespaced per instance: sec + ':' + id. Beats come in through the layout worker's secOn(sec, null, fn) (12s_world1: the 'secBeat' event); padLive
// goes out through secEmit(sec, 'padLive', { id: 'exit' }) (-> window 'sec:padLive'); the pad registers secNextFn (the next unlit segment). A beat with no spot
// in the row takes the layout's secSpotGet(sec, id).
// Blockout pass 1: real shapes (hex slabs with bevelled rims + a tapered hull under, wedge segments, cables), no textures yet. Draws: start 2, exit 4 (+1 lit
// beams), each launcher 2 (spec 4's budget: <= 8 draws, <= 12k tris for both pads).
// Sandbox ?sb=w1pads: a test course 240 m up over the city (its own far fog): a slab stand-in, the START pad + bridge, launcher A (slab -> a 60 m tower top),
// launcher B on the tower top (-> a 48 m GRAVITY CUBE stand-in, its own GF.orb gravity: she lands INTO it), launcher C on the cube's top (-> back to the slab),
// the EXIT pad + its steps, five stand-in beat spots, and a Sector 02 pad stand-in 232 m over the exit. A bar at the top: DROP IN / LIGHT NEXT BEAT / RESET /
// GO: START, A, EXIT.
const W1P = { on: /[?&]sb=w1pads\b/.test(location.search), list: [], built: false, err: null, Y: 240, beats: ['fight1', 'cube', 'sphere', 'core', 'hive'], sb: null };
/* (2350, the layout worker: the propeller's segments are gen1-gen4 + boss) the exit's 5 segment ids come from the row (row.segs, exactly 5 ids, in segment order); default W1P.beats */
function w1pSegIds(row) { const s = row && row.segs; return Array.isArray(s) && s.length === W1P.beats.length && s.every(x => typeof x === 'string') ? s.slice() : W1P.beats; }
// ---- events (the layout worker's, if shipped; else the shim)
function w1pOn(sec, name, fn) { if (name === 'beat' && typeof secOn === 'function') return secOn(sec, null, fn);   /* (12s_world1: secOn(S, beatId | null, fn) on the 'secBeat' event) */ const h = e => { const d = e.detail || {}; if (d.sec === sec) fn(d); }; addEventListener('sec:' + name, h); return () => removeEventListener('sec:' + name, h); }
function w1pEmit(sec, name, id) { if (name === 'beat' && typeof secBeat === 'function') return secBeat(sec, id); if (typeof secEmit === 'function') return secEmit(sec, name, { id }); dispatchEvent(new CustomEvent('sec:' + name, { detail: { sec, id } })); }
function w1pMats() { if (W1P.M) return W1P.M;
  W1P.M = { body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .3 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    cable: new THREE.MeshStandardMaterial({ color: 0x1c1a22, roughness: .6, metalness: .6 }), beam: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.1, 2.4), toneMapped: false, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }) };
  for (const [k, m] of Object.entries(W1P.M)) m.name = 'w1 pad ' + k; return W1P.M; }
const SEGOFF = [.09, .08, .11], SEGON = [2.8, .6, 1.9], TRIMON = [2.4, .55, 1.7], TRIMDEAD = [.13, .12, .16], HULLC = [.29, .275, .34], DECKC = [.42, .4, .46];
// every geometry carries a colour (one material per kind: the pads draw as few meshes as possible)
function w1pCol(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
// ---- the frame: a row's sector-frame point -> world
function w1pXf(o) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.rotY || 0); return { q, o: o.origin.clone(), p: a => new THREE.Vector3(a[0], a[1], a[2]).applyQuaternion(q).add(o.origin), d: a => new THREE.Vector3(a[0], a[1], a[2]).applyQuaternion(q) }; }
// a 30 m HEX SLAB: the deck (top at 0), a bevelled rim, a tapered hull under it (6 sides, a keel); colliders = axis strips under the deck (STATIC is boxes)
function w1pHex(G, R, th) { const hx = (r, h, y, r2) => new THREE.CylinderGeometry(r2 ?? r, r, h, 6, 1).translate(0, y, 0);
  G.deck.push(hx(R - .6, .3, -.15)); G.hull.push(hx(R, .7, -.65, R - .35), hx(R - .2, th - 1, -1 - (th - 1) / 2, R), hx(R * .45, th * .9, -th - th * .45, R - .4), new THREE.ConeGeometry(R * .45, th * .8, 6).rotateX(Math.PI).translate(0, -th * 1.9 - th * .4, 0)); }
function w1pHexCols(c, q, R, th, out) { const fl = R * Math.sqrt(3) / 2, n = 9; for (let i = 0; i < n; i++) { const x0 = -fl + 2 * fl * i / n, x1 = -fl + 2 * fl * (i + 1) / n, xm = Math.min(Math.abs(x0), Math.abs(x1)), hz = R - xm / Math.sqrt(3);
    /* (the hex's corners on +-Z, flats on +-X) */ const a = new THREE.Vector3(x0, -th, -hz).applyQuaternion(q), b = new THREE.Vector3(x1, 0, hz).applyQuaternion(q);
    const st = { min: new THREE.Vector3(Math.min(a.x, b.x), -th, Math.min(a.z, b.z)).add(c), max: new THREE.Vector3(Math.max(a.x, b.x), 0, Math.max(a.z, b.z)).add(c), m: null, surf: 'metal' }; st.min.y = c.y - th; st.max.y = c.y; STATIC.push(st); out.push(st); } }
function w1pMesh(list, mat, parent, name, col) { if (!list.length) return null; for (const g of list) { if (g.index === null) g.setIndex([...Array(g.attributes.position.count).keys()]); if (!g.attributes.color) w1pCol(g, col || [1, 1, 1]); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); }
  const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.castShadow = m.receiveShadow = mat.isMeshStandardMaterial; parent.add(m); list.forEach(g => g.dispose()); return m; }
// the deck MARKINGS (lit trim): the hex outline inset, a landing hex (lines, not a disc), corner ticks
function w1pMarks(list, R, y) { for (let k = 0; k < 6; k++) { const a0 = k * Math.PI / 3, a1 = a0 + Math.PI / 3; for (const [r, w] of [[R - 1.1, .22], [R * .38, .16]]) { const p0 = [Math.sin(a0) * r, Math.cos(a0) * r], p1 = [Math.sin(a1) * r, Math.cos(a1) * r], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const g = new THREE.BoxGeometry(w, .06, L); g.rotateY(Math.atan2(p1[0] - p0[0], p1[1] - p0[1])); g.translate((p0[0] + p1[0]) / 2, y + .03, (p0[1] + p1[1]) / 2); list.push(g); }
    const t = new THREE.BoxGeometry(.3, .06, 1.6); t.translate(0, y + .03, R * .38 + 1.6); t.rotateY(a0); list.push(t); } }
// ---- START
function w1pStart(row, X, I) { if (typeof W1PK !== 'undefined' && W1PK.kitOn && typeof w1pkStart === 'function') return w1pkStart(row, X, I);   /* (the finished pad: 12s_w1padkit) */
  return w1pStartBlock(row, X, I); }
function w1pStartBlock(row, X, I) { const M = w1pMats(), c = X.p(row.at), q = X.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), row.rotY || 0)), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q); I.root.add(g);
  const R = 15, th = 2.2, G = { deck: [], hull: [], trim: [] }; w1pHex(G, R, th); w1pMarks(G.trim, R, 0);
  const fl = R * Math.sqrt(3) / 2, zc = row.at[2], br = row.bridge || [zc + R, zc + R + 20], bw = row.bridgeW || 8, cols = [];   /* the bridge leaves the +Z corner */
  const gp = row.gap ? [row.gap[0] - zc, row.gap[1] - zc] : null, b0 = Math.min(R - 1.2, br[0] - zc), b1 = br[1] - zc, spans = gp ? [[b0, gp[0]], [gp[1], b1]] : [[b0, b1]];
  for (const [s0, s1] of spans) { const bl = s1 - s0, zm = (s0 + s1) / 2; if (bl <= .05) continue;
    G.deck.push(new THREE.BoxGeometry(bw, .45, bl).translate(0, -.225, zm)); G.hull.push(new THREE.BoxGeometry(bw * .7, 1, bl).translate(0, -.95, zm));
    for (const sd of [-1, 1]) { G.hull.push(new THREE.BoxGeometry(.25, .9, bl).translate(sd * (bw / 2 - .15), .45, zm)); G.trim.push(new THREE.BoxGeometry(.12, .07, bl).translate(sd * (bw / 2 - .15), .93, zm)); }
    for (let k = Math.max(s0, R) + 1.5; k < s1 - .5; k += 3) G.trim.push(new THREE.BoxGeometry(bw * .5, .05, .2).translate(0, .03, k));
    if (gp) for (const ze of [s0, s1]) if (Math.abs(ze - gp[0]) < .01 || Math.abs(ze - gp[1]) < .01) G.trim.push(new THREE.BoxGeometry(bw - .4, .07, .16).translate(0, .04, ze + (ze === s0 ? .2 : -.2)));   /* the gap's lips, lit */
    const a = new THREE.Vector3(-bw / 2, 0, s0).applyQuaternion(q).add(c), b = new THREE.Vector3(bw / 2, 0, s1).applyQuaternion(q).add(c);
    const st = { min: new THREE.Vector3(Math.min(a.x, b.x), c.y - .45, Math.min(a.z, b.z)), max: new THREE.Vector3(Math.max(a.x, b.x), c.y, Math.max(a.z, b.z)), m: null, surf: 'metal' }; STATIC.push(st); cols.push(st); }
  G.hull.forEach(q => w1pCol(q, HULLC)); G.deck.forEach(q => w1pCol(q, DECKC)); const m = [w1pMesh(G.hull.concat(G.deck), M.body, g, 'w1 start body'), w1pMesh(G.trim, M.glow, g, 'w1 start trim', TRIMON)];
  w1pHexCols(c, q, R, th, cols);
  const S = { id: I.sec + ':start', c, g, cols, meshes: m.filter(Boolean),
    dropIn: (alt = 60) => typeof conSkyDive === 'function' ? conSkyDive({ x: c.x, z: c.z, alt }) : (player.pos.set(c.x, c.y + .2, c.z), player.vel.set(0, 0, 0), false) };
  return S; }
// ---- EXIT
function w1pExit(row, X, I) { if (typeof W1PK !== 'undefined' && W1PK.exitOn && typeof w1pkExit === 'function') return w1pkExit(row, X, I);   /* (the finished saucer: 12s_w1padkit) */
  return w1pExitBlock(row, X, I); }
function w1pExitBlock(row, X, I) { const M = w1pMats(), c = X.p(row.at), q = X.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), row.rotY || 0)), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q); I.root.add(g);
  const R = 15, th = 2.4, G = { deck: [], hull: [], trim: [], lit: [] }; w1pHex(G, R, th); w1pMarks(G.trim, R, 0);
  // THE 5 POWER SEGMENTS: wedge blocks in a ring (r 5.2 .. 8.6) round the launcher, each with a lit face strip (vertex colours: dark -> pink when lit)
  const ids = w1pSegIds(row), n = ids.length, segG = [], segRange = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, da = Math.PI * 2 / n * .78, pos = [], col = [], idx = [], ri = 5.4, ro = 8.4, K = 6;
    const v = (r, ang, y) => { pos.push(Math.sin(ang) * r, y, Math.cos(ang) * r); col.push(...SEGOFF); return pos.length / 3 - 1; };
    for (let k = 0; k <= K; k++) { const ang = a - da / 2 + da * k / K; v(ri, ang, .05); v(ro, ang, .05); v(ri + .35, ang, .7); v(ro - .35, ang, .7); }
    for (let k = 0; k < K; k++) { const b = k * 4, e = b + 4; idx.push(b + 2, e + 2, e + 3, b + 2, e + 3, b + 3, /* top */ b, e, e + 2, b, e + 2, b + 2, /* inner */ b + 1, b + 3, e + 3, b + 1, e + 3, e + 1 /* outer */); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); sg.setIndex(idx); sg.computeVertexNormals();
    segRange.push(pos.length / 3); segG.push(sg);
    // the segment's dark socket under it (hull material)
    G.hull.push(new THREE.CylinderGeometry(ro + .1, ro + .3, .12, K * 5, 1, true, a - da / 2 - .02, da + .04).translate(0, .06, 0)); }
  { let o = 0; I.segOff = segRange.map(nv => { const s = o; o += nv; return [s, nv]; }); }
  // the floating STEPS (-Z side): three 3.2 m slabs 9 m apart, the last 8 m short of the pad's edge
  const steps = [], cols = []; if (row.steps !== false) for (let k = 0; k < 3; k++) { const z = -(R * Math.sqrt(3) / 2) - 8 - k * 9 + 1.5, sg2 = new THREE.CylinderGeometry(1.9, 1.6, .6, 6).translate(0, -.3, z);
    G.hull.push(sg2, new THREE.ConeGeometry(1.4, 1.8, 6).rotateX(Math.PI).translate(0, -1.5, z)); G.lit.push(w1pCol(new THREE.TorusGeometry(1.75, .07, 4, 6).rotateX(Math.PI / 2).translate(0, .03, z), TRIMON));
    const p = new THREE.Vector3(0, 0, z).applyQuaternion(q).add(c), st = { min: new THREE.Vector3(p.x - 1.6, c.y - .6, p.z - 1.6), max: new THREE.Vector3(p.x + 1.6, c.y, p.z + 1.6), m: null, surf: 'metal' }; STATIC.push(st); cols.push(st); steps.push(p); }
  G.hull.forEach(q2 => w1pCol(q2, HULLC)); G.deck.forEach(q2 => w1pCol(q2, DECKC)); G.trim.forEach(q2 => w1pCol(q2, TRIMDEAD));
  const nTrim = G.trim.reduce((a, q2) => a + q2.attributes.position.count, 0); I.segOff = I.segOff.map(([s0, nv]) => [s0 + nTrim, nv]); I.trimN = nTrim;
  const segMesh = w1pMesh(G.trim.concat(segG, G.lit), M.glow, g, 'w1 exit trim + segments'), meshes = [w1pMesh(G.hull.concat(G.deck), M.body, g, 'w1 exit body'), segMesh].filter(Boolean);
  w1pHexCols(c, q, R, th, cols);
  // the CABLES: each beat's spot -> its segment's outer face; dark (cable material) until lit, then a pink-white beam (one rebuilt mesh)
  const segPt = i => { const a = i / n * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * 8.7, .4, Math.cos(a) * 8.7).applyQuaternion(q).add(c); };
  const spots = ids.map(id => row.beats && row.beats[id] ? X.p(row.beats[id]) : null);
  const prism = (a, b, r) => { const d = _w1A.subVectors(b, a), L = d.length(), gq = new THREE.CylinderGeometry(r, r, L, 4, 1, true); gq.translate(0, L / 2, 0); gq.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); gq.translate(a.x - c.x, a.y - c.y, a.z - c.z); gq.applyQuaternion(new THREE.Quaternion().copy(q).invert()); return gq; };
  const E = { id: I.sec + ':exit', c, q, g, cols, steps, meshes, segMesh, lit: ids.map(() => false), live: false, spots, segPt, ids, cableM: null, beamM: null, prism, R };
  const noCable = row.noCable || ['core'];   /* (the core tower's beam C already arcs to the 'core' segment: no cable of ours there) */
  E.spotsFill = () => ids.forEach((id, i) => { if (!spots[i] && typeof secSpotGet === 'function') { const p = secSpotGet(I.sec, id); if (p) spots[i] = new THREE.Vector3(p[0], p[1], p[2]); } });   /* a beat with no spot in the row: the layout's registered one (secSpotSet) */
  E.rebuild = () => { E.spotsFill(); for (const k of ['cableM', 'beamM']) if (E[k]) { g.remove(E[k]); E[k].geometry.dispose(); E[k] = null; }
    const off = [], on = []; ids.forEach((id, i) => { if (!spots[i] || noCable.includes(id)) return; (E.lit[i] ? on : off).push(prism(spots[i], segPt(i), E.lit[i] ? .22 : .09)); });
    if (E.live) on.push(new THREE.CylinderGeometry(.9, 1.6, 60, 8, 1, true).translate(0, 30, 0));   /* LIVE: the pad's beam straight up (the launch rides it) */
    E.cableM = w1pMesh(off, M.cable, g, 'w1 exit cables'); E.beamM = w1pMesh(on, M.beam, g, 'w1 exit beams'); if (E.cableM) E.cableM.castShadow = false; };
  E.rebuild();
  E.light = id => { const i = ids.indexOf(id); if (i < 0 || E.lit[i]) return false; E.lit[i] = true; const ca = segMesh.geometry.attributes.color, [s0, nv] = I.segOff[i]; for (let k = s0; k < s0 + nv; k++) ca.setXYZ(k, ...SEGON); ca.needsUpdate = true;
    E.rebuild(); E.pop = { i, t: 0 }; const p = segPt(i); for (let k = 0; k < 18; k++) try { spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 5), rand(-3, 3)), rand(.3, .5), rand(.25, .4), 8 + (k % 4), SEGON, { drag: 2 }); } catch (e) {}
    try { sfxSet('imp_metal', .45, 1.3, 1.5); sfxSet('clang', .3, 1.5, 1.7); } catch (e) {}
    if (E.lit.every(Boolean) && !E.live) { E.live = true; for (let k = 0; k < I.trimN; k++) ca.setXYZ(k, ...TRIMON); ca.needsUpdate = true; E.rebuild(); if (E.L) lchLive(E.L, I.story !== false); w1pEmit(I.sec, 'padLive', 'exit'); try { if (!sfxSet('powerup', .6, .7, .75)) sfxPickup(); shk('misc', .15); } catch (e) {} }
    return true; };
  E.reset = () => { E.lit = ids.map(() => false); E.live = false; const ca = segMesh.geometry.attributes.color; for (let k = 0; k < ca.count; k++) ca.setXYZ(k, ...(k < I.trimN ? TRIMDEAD : SEGOFF)); ca.needsUpdate = true; E.rebuild(); if (E.L) lchLive(E.L, false); };
  E.next = () => { const i = E.lit.indexOf(false); return i < 0 ? null : (spots[i] || segPt(i)).toArray(); };
  // its LAUNCHER (dead until padLive; the story layer's 245 m lift)
  const to = row.to ? X.p(row.to) : X.p([row.at[0] - 115, row.at[1] + 232, row.at[2]]);
  E.L = lchMake({ id: I.sec + ':exitLaunch', p: c.clone(), up: new THREE.Vector3(0, 1, 0), to: { p: to }, path: 'lift', H: 245, T: 7.5, steerR: 2, live: false, parent: I.root, r: 2.2 });
  E.unsub = w1pOn(I.sec, 'beat', d => E.light(d.id)); if (typeof secNextFn === 'function') secNextFn(I.sec, () => E.next());   /* the HUD's go-here = the next unlit segment's spot */
  return E; }
const _w1A = new THREE.Vector3();
// ---- THE BUILDER
function w1padsBuild(rows, o = {}) { const I = { sec: o.sec || 'sec01', story: o.story, root: new THREE.Group(), launchers: [], start: null, exit: null }; I.root.name = 'w1 pads ' + I.sec; scene.add(I.root);
  const X = w1pXf({ origin: o.origin || new THREE.Vector3(), rotY: o.rotY || 0 });
  for (const r of rows) { if (r.kind === 'w1start') I.start = w1pStart(r, X, I); else if (r.kind === 'w1exit') I.exit = w1pExit(r, X, I);
    else if (r.kind === 'w1launch') I.launchers.push(lchMake({ id: I.sec + ':' + r.id, p: X.p(r.at), up: X.d(r.up || [0, 1, 0]).normalize(), to: { p: X.p(r.to), orb: r.orb ?? null }, apex: r.apex ?? 16, steerR: r.steerR ?? 6, vLand: r.vLand ?? (r.orb != null ? 16 : 22), skin: r.skin ?? 3, parent: I.root })); }   /* (a gravity body: a softer arrival, let go 3 m off its skin) */
  I.next = () => I.exit ? I.exit.next() : null;
  I.tick = dt => { if (I.start && I.start.tick) I.start.tick(dt); const E = I.exit; if (!E) return; if (E.tick) E.tick(dt); if (E.pop) { E.pop.t += dt; if (E.pop.t > .6) E.pop = null; }
    if (E.live && E.beamM && !E.kit) { const k = .6 + .4 * Math.sin(performance.now() / 260); E.beamM.material.opacity = .55 + .3 * k; } };
  I.dispose = () => { for (const P of [I.start, I.exit]) if (P) { for (const st of P.cols) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); } } if (I.exit && I.exit.unsub) I.exit.unsub();
    for (const L of I.launchers.concat(I.exit && I.exit.L ? [I.exit.L] : [])) lchDispose(L); scene.remove(I.root); I.root.traverse(m => { if (m.geometry) m.geometry.dispose(); }); W1P.list.splice(W1P.list.indexOf(I), 1); };
  try { warmObj(I.root); } catch (e) {} W1P.list.push(I); return I; }
// the piece's own cost: draws + triangles of what is visible under its roots (one mesh = one draw: every mesh here has one material)
function w1pCost(I) { let d = 0, t = 0; I.root.traverse(m => { if (!m.isMesh || !m.visible) return; let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return; d++; const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return { draws: d, tris: Math.round(t) }; }
// ================================================================ THE SANDBOX (?sb=w1pads)
function w1pSandbox() { W1P.built = true; const Y = W1P.Y, O = new THREE.Vector3(0, Y, 400), P = player, M = w1pMats();
  // the stand-ins (NOT the piece: the layout worker's slab, tower and the cube worker's cube are theirs). Plain blockout boxes.
  const sb = W1P.sb = { O, statics: [], meshes: [] }, stand = new THREE.MeshStandardMaterial({ color: 0x55606e, roughness: .9 }), box = (x0, y0, z0, x1, y1, z1, mat = stand) => {
    const g = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); g.position.set(O.x + (x0 + x1) / 2, O.y + (y0 + y1) / 2, O.z + (z0 + z1) / 2); g.receiveShadow = g.castShadow = true; scene.add(g); sb.meshes.push(g);
    const st = { min: new THREE.Vector3(O.x + x0, O.y + y0, O.z + z0), max: new THREE.Vector3(O.x + x1, O.y + y1, O.z + z1), m: null, surf: 'metal' }; STATIC.push(st); sb.statics.push(st); return g; };
  box(-80, -6, -40, 80, 0, 120);                   /* the slab stand-in (its corner: x 80, z 120) */
  box(33, 0, 53, 47, 60, 67);                      /* the 60 m tower stand-in (14 m top), its centre (40, 60, 60) */
  // the GRAVITY CUBE stand-in: 48 m, r 2.5, centre (-40, 119, 100) (the spec's (-80, 119, 40) from a tower at (0, 0, 0)), its own GF.orb gravity
  const cc = new THREE.Vector3(-40, 119, 100).add(O), ch = 24, cr = 2.5;
  { const geo = typeof czRoundBox === 'function' ? czRoundBox(ch, cr) : new THREE.BoxGeometry(ch * 2, ch * 2, ch * 2), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x3fb6c8, roughness: .8, emissive: 0x0a3a44, emissiveIntensity: .4 }));
    m.position.copy(cc); m.castShadow = m.receiveShadow = true; scene.add(m); sb.meshes.push(m); sb.cube = { c: cc, h: ch, r: cr, mesh: m };
    const st = { min: cc.clone().subScalar(ch), max: cc.clone().addScalar(ch), m: null, cz: 1, czI: 0 }; STATIC.push(st); sb.statics.push(st);
    GF.cube.c.copy(cc); GF.cube.h = ch; GF.cube.r = cr; GF.hs = ch; GF.g = 1; if (GF.rc) GF.rc.lift = 0;
    GF.orb = { bodies: [sb.cube], ws: [], own: 'world', y0: O.y, ceil: 1e4, band: 12, R: 10, B: 5, gC: 2, hyst: 1.25, touch: 1.2, drift: .12, turn: 5, turnAcc: 18, wOwn: 1, ww: 1, wc: 0, log: [], home: new THREE.Vector3(-50, 0, -75).add(O) }; }
  // the GRAVITY SPHERE stand-in: radius 40 (a rounded box with no inner box), its own reach R 24 / B 8 like piece 3's, centre (80, 160, 150) (the spec's (40, 160, 90)
  // from a tower at (0, 0, 0)); its RETURN socket on its lower side, its up = the ball's normal there (42 % of the way from the landing side to the tower)
  { const sc = new THREE.Vector3(80, 160, 150).add(O), sR = 40, m = new THREE.Mesh(new THREE.SphereGeometry(sR, 32, 20), new THREE.MeshStandardMaterial({ color: 0x3f8fc8, roughness: .85, emissive: 0x0a2a44, emissiveIntensity: .4 }));
    m.position.copy(sc); m.receiveShadow = true; scene.add(m); sb.meshes.push(m); sb.sph = { c: sc, h: sR, r: sR, R: 24, B: 8 }; GF.orb.bodies.push(sb.sph);
    const land = new THREE.Vector3(-40, 119, 100).add(O).sub(sc).normalize(), tw = new THREE.Vector3(40, 60, 60).add(O).sub(sc).normalize();
    sb.sphLand = sc.clone().addScaledVector(land, sR).sub(O); sb.sphN = land.clone().lerp(tw, .62).normalize(); sb.sphSock = sc.clone().addScaledVector(sb.sphN, sR).sub(O); }
  // Sector 02's start pad stand-in, 232 m over the exit pad, 115 m west
  box(8 - 20, 232 - 12, 60 - 20, 8 + 20, 232, 60 + 20);
  // stand-in beat spots (small posts): fight1 (a crossroads), cube (its node face), sphere (in the sky), core (the tower base), hive (by the tower)
  const beats = { fight1: [-30, 0, 60], cube: [-40, 119, 76], sphere: [70, 160, 150], core: [40, 0, 52], hive: [20, 0, 90] };
  for (const [k, b] of Object.entries(beats)) if (b[1] < 1) box(b[0] - .6, 0, b[2] - .6, b[0] + .6, 2.4, b[2] + .6);
  // THE PIECE, from its placement table (sector frame = the sandbox's O)
  const rows = [
    { kind: 'w1start', at: [-50, 0, -75], bridge: [-60, -40], bridgeW: 8, gap: [-52.5, -47.5] },   /* (the layout's row shape: bridge + gap z in the sector frame) */
    { kind: 'w1exit', at: [123, 0, 60], rotY: Math.PI / 2, beats, steps: true, to: [8, 232, 60] },   /* (off the slab's EAST side, a quarter turn: its steps face the slab; clear of the sphere stand-in) */
    { kind: 'w1launch', id: 'A', at: [-20, 0, 20], to: [36, 60, 56], apex: 14 },
    { kind: 'w1launch', id: 'B', at: [40, 60, 60], to: [-16, 128, 100], orb: 0, apex: 12 },
    { kind: 'w1launch', id: 'C', at: [-40, 143, 100], up: [0, 1, 0], to: [10, 0, 30], apex: 10 },
    { kind: 'w1launch', id: 'D', at: [-30, 143, 108], up: [0, 1, 0], to: sb.sphLand.clone().add(new THREE.Vector3(-40, 119, 100).add(O).sub(sb.sph.c).normalize().multiplyScalar(2)).toArray(), orb: 1, apex: 18 },   /* cube top -> INTO the sphere */
    { kind: 'w1launch', id: 'E', at: sb.sphSock.toArray(), up: sb.sphN.toArray(), to: [40, 60.4, 60], apex: 10 },   /* the sphere's tilted return socket -> the tower roof */
  ];
  sb.I = w1padsBuild(rows, { origin: O, rotY: 0, sec: 'sb01', story: true }); sb.rows = rows; sb.beats = beats;
  const s = sb.I.start.c; P.pos.set(s.x, s.y + .1, s.z + 4); P.vel.set(0, 0, 0); camYaw = P.yaw = 0; P.safe = P.pos.clone();
  try { ENEMY.on = false; enemyHide(); } catch (e) {} w1pUI(); }
function w1pSbTick(dt) { const sb = W1P.sb, P = player; if (!sb) return; for (const I of W1P.list) I.tick(dt);
  if (GF.kind === 'flat' && P.pos.y < sb.O.y - 70) { const s = sb.I.start.c; P.pos.set(s.x, s.y + .3, s.z + 4); P.vel.set(0, 0, 0); P.grounded = true; GF.tpTag = 'w1pads rescue'; }
  if (P.grounded) JET.fuel = Math.min(JET.max, JET.fuel + dt * 2.5); }
function w1pFog() { if (!W1P.sb || !scene.fog || selecting) return; scene.fog.near = Math.max(scene.fog.near, 160); scene.fog.far = Math.max(scene.fog.far, 900); }
function w1pGo(k) { const sb = W1P.sb, P = player; if (!sb) return; if (GF.orb && GF.orb.own !== 'world') try { orbFlat(true); } catch (e) {} let p;
  if (k === 'start') p = sb.I.start.c.clone().add(new THREE.Vector3(0, .2, 4)); else if (k === 'exit') p = sb.I.exit.c.clone().add(new THREE.Vector3(0, .2, -11)); else { const L = LCH.list.find(q => q.id === 'sb01:' + k); if (!L) return; p = k === 'D' || k === 'E' ? L.p.clone().addScaledVector(L.up, 2.5) /* ON its deck, on a gravity body: she falls onto it, the body takes her, it fires = a real standing start */ : L.p.clone().add(new THREE.Vector3(-3, .2, -3)); }
  P.pos.copy(p); P.vel.set(0, 0, 0); P.grounded = true; LCH.F = null; }
// the sandbox's debug buttons -- in the perf panel's W1 PADS group (Colin on 2339: the floating bar sat in the middle of the play view); nothing in the play view
function w1pUI() { if (W1P.ui) return; W1P.ui = true; if (typeof perfRow !== 'function') return;
  const B = (lbl, fn) => { const b = document.createElement('button'); b.textContent = 'W1 PADS: ' + lbl; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { fn(); } catch (er) { console.warn(er); } }); perfRow('W1 PADS', b); return b; };
  B('DROP IN', () => W1P.sb.I.start.dropIn()); B('LIGHT NEXT BEAT', () => { const E = W1P.sb.I.exit, i = E.lit.indexOf(false); if (i >= 0) w1pEmit('sb01', 'beat', E.ids[i]); }); B('RESET BEATS', () => W1P.sb.I.exit.reset());
  for (const k of ['start', 'A', 'B', 'C', 'D', 'E', 'exit']) B('GO ' + k.toUpperCase(), () => w1pGo(k)); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1P.on && !W1P.built && model && !selecting) w1pSandbox(); if (W1P.sb && !selecting) { w1pSbTick(dt); w1pFog(); } }
  catch (e) { if (!W1P.err) { W1P.err = String(e && e.stack || e).slice(0, 300); console.warn('w1pads', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1p = { W1P, build: w1padsBuild, cost: I => w1pCost(I || W1P.list[0]), go: w1pGo, beat: (id, sec = 'sb01') => w1pEmit(sec, 'beat', id), sb: () => W1P.sb, err: () => W1P.err, time: m => { try { setTime(m); } catch (e) {} return TIME.mode; },
  snap: k => { const L = LCH.list.find(q => q.id === 'sb01:' + k); if (!L) return false; LCH.snap = L; return true; } };   /* (debug) her standing ON a launcher on the body that owns her: applied inside her update (lchPre), where her frame is local */   /* (debug) her standing ON a launcher on the body that owns her */
  if (typeof perfRow !== 'function' || !W1P.on) return; const d = document.createElement('div'), l = () => { const I = W1P.list[0]; if (!I) { d.textContent = 'W1 PADS: not built' + (W1P.err ? ' ERR ' + W1P.err : ''); return; } const c = w1pCost(I), E = I.exit;
    d.textContent = 'W1 PADS (piece 4): ' + c.draws + ' draws, ' + c.tris + ' tris visible | exit ' + (E ? E.lit.filter(Boolean).length + '/5' + (E.live ? ' LIVE' : '') : '-') + (W1P.err ? ' | ERR ' + W1P.err : ''); }; l(); setInterval(l, 1500); perfRow('W1 PADS', d); }, 0);
