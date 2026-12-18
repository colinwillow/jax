// ================================================================ HEX WORLD (docs/HEX_WORLD.md; Colin, Dec 18: "every jack-in I want to explore a NEW place -- I make
// something new, put it in the array of things, and it's randomly populated so I go find it"). ONE explorable procedural world tiled with HEX PLOTS; every
// sandbox becomes a PIECE. SLICE 1: ?sb=hexworld&seed=N (DEV PLACES: HEX WORLD), or the main game with perf PERFORMANCE: WORLD: HEX (jax.world) -- a seeded
// world of 7-19 hexes (40 m, pointy-top), pieces picked from the REGISTRY (HEXP, one row a piece) by tags + adjacency + rarity, ROADS along the hex
// borders (the plots' seams become streets), ONE blended GROUND (cover + height mixed across borders, flattened under the roads, the neon grid on top),
// streamed by chunk (02 genChunkG -> hxChunkG) + pieces built on approach, each piece's POINT reporting to the objective layer (PLOTS n / m).
// Debug: JAX.HXW, JAX.hxSeed(n), JAX.hxMap(). Perf MISC: HEX WORLD row.
var HXW_READY = false;
const HXW = { on: /[?&]sb=hexworld\b/.test(location.search) || (!/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('jax.world') === 'HEX'; } catch (e) { return false; } })()),
  seed: (() => { const s = +(new URLSearchParams(location.search).get('seed')); return s > 0 ? s | 0 : 1 + ((Date.now() / 1000) | 0) % 99991; })(), R: 40, C: [-900, 0], plan: null, placed: false, btn: null, err: null, cam: null,
  build: 110, done: 0, toastT: 0, n: 0, stat: { chunks: 0, cells: 0 } };
const HXC = { city: [.36, .34, .44], grass: [.2, .42, .22], meadow: [.32, .46, .2], sand: [.62, .56, .42], plate: [.42, .38, .5], moss: [.16, .34, .2], ochre: [.7, .45, .24], blossom: [.34, .4, .26], hq: [.4, .36, .5], rock: [.3, .22, .26] };
// ---- THE PIECE REGISTRY: one row = one piece. hexes: its footprint (axial offsets); tags; near: tag -> weight bonus per neighbouring hex with it;
//      avoid: tags it won't sit next to; rarity (higher = more often); min / max per world; cover: ground colour + height (amp m, bowl m); build(I) on
//      approach -> {}; lots(I) -> block-building lots (cells, built with the chunks); point: { text, done(I, P) }
/* cat: the tile TYPE (the concept sheet's colour code: HQ / HUB, COMBAT / HIVE, PUZZLE / PLATFORMING, EXPLORATION / BIOME, EVENT / SPECIAL, LARGE AREA);
   point.mission: the MISSION TYPE its goal is (COLLECT, ELIMINATE, ACTIVATE, EXPLORE, RETRIEVE) */
const HXCAT = { HQ: '#9b6bff', COMBAT: '#ff2fa8', PUZZLE: '#d36bff', EXPLORE: '#38e0ff', EVENT: '#ff6fb0', LARGE: '#ffb84a' };
const HEXP = [
  { id: 'hq', cat: 'HQ', hexes: [[0, 0]], tags: ['hq', 'city'], near: {}, avoid: [], rarity: 0, max: 1, cover: { c: 'hq', amp: 0 }, centre: 1,
    lots: I => [{ x: I.c[0] + 6, z: I.c[1] - 6, box: 5, minT: 12, maxT: 18, lvl: [6, 10, 1], seed: I.seed }], build: I => hxHQ(I),
    point: { mission: 'EXPLORE', text: 'REPORT IN AT HQ', done: (I, P) => I.pad && Math.hypot(P.pos.x - I.pad[0], P.pos.z - I.pad[1]) < 2.4 } },
  { id: 'cityblock', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['city'], near: { city: 2, hq: 2 }, avoid: ['water'], rarity: 3, min: 1, max: 3, cover: { c: 'city', amp: 0 },
    lots: I => hxCityLots(I), point: { mission: 'EXPLORE', text: 'CLIMB THE TALLEST TOWER', done: (I, P) => I.top && P.pos.y > I.top.y - 1.2 && Math.hypot(P.pos.x - I.top.x, P.pos.z - I.top.z) < 9 } },
  { id: 'district', cat: 'LARGE', hexes: [[0, 0], [1, 0], [0, 1]], tags: ['city', 'landmark'], near: { city: 2 }, avoid: ['water'], rarity: 1, max: 1, cover: { c: 'city', amp: 0 },
    lots: I => hxCityLots(I, 1), point: { mission: 'EXPLORE', text: 'CLIMB THE DISTRICT TOWER', done: (I, P) => I.top && P.pos.y > I.top.y - 1.2 && Math.hypot(P.pos.x - I.top.x, P.pos.z - I.top.z) < 9 } },
  { id: 'garden', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['nature'], near: { water: 3, nature: 1 }, avoid: [], rarity: 2, min: 1, max: 2, cover: { c: 'grass', amp: 1.6 },
    build: I => hxGarden(I), point: { mission: 'EXPLORE', text: 'FIND THE SPRING IN THE GARDEN', done: (I, P) => I.spring && Math.hypot(P.pos.x - I.spring[0], P.pos.z - I.spring[1]) < 2.6 } },
  { id: 'pond', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['water', 'nature'], near: { nature: 3, rim: 2 }, avoid: ['hive'], rarity: 2, min: 1, max: 2, cover: { c: 'sand', amp: .4, bowl: 2.4 }, low: 1,
    build: I => hxPond(I), point: { mission: 'ACTIVATE', text: 'HOP THE STONES TO THE ISLAND', done: (I, P) => I.isle && Math.hypot(P.pos.x - I.isle[0], P.pos.z - I.isle[1]) < 2.2 && P.pos.y > I.isle[2] - .3 } },
  { id: 'clamclimb', cat: 'PUZZLE', hexes: [[0, 0]], tags: ['hive', 'landmark'], near: { city: 1 }, avoid: ['water', 'hq'], rarity: 1, min: 1, max: 1, cover: { c: 'plate', amp: 0 },
    build: I => hxClamClimb(I), point: { mission: 'ACTIVATE', text: 'SHUT THE CLAMS, CLIMB TO THE LEDGE', done: (I, P) => I.ledge && P.pos.y > I.ledge.max.y - .4 && P.pos.x > I.ledge.min.x - .3 && P.pos.x < I.ledge.max.x + .3 && P.pos.z > I.ledge.min.z - .3 && P.pos.z < I.ledge.max.z + .3 } },
  { id: 'mesa', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['desert', 'filler'], near: { desert: 2 }, avoid: ['water'], rarity: 2, cover: { c: 'ochre', amp: 1 }, filler: 1, build: I => hxMesa(I) },
  { id: 'blossom', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['nature', 'filler'], near: { nature: 2, water: 1 }, avoid: [], rarity: 2, cover: { c: 'blossom', amp: 1.4 }, filler: 1, build: I => hxBlossom(I) },
  { id: 'meadow', cat: 'EXPLORE', hexes: [[0, 0]], tags: ['nature', 'filler'], near: { nature: 1 }, avoid: [], rarity: 1, cover: { c: 'meadow', amp: 2.2 }, filler: 1 } ];
// ---- hex math (pointy-top axial q, r; size R = centre to corner)
const hxCtr = (q, r) => [HXW.C[0] + HXW.R * Math.sqrt(3) * (q + r / 2), HXW.C[1] + HXW.R * 1.5 * r];
const HXN = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
function hxAt(x, z) { const px = (x - HXW.C[0]) / HXW.R, pz = (z - HXW.C[1]) / HXW.R, q = (Math.sqrt(3) / 3 * px - pz / 3), r = 2 / 3 * pz; let rx = Math.round(q), ry = Math.round(-q - r), rz = Math.round(r);
  const dx = Math.abs(rx - q), dy = Math.abs(ry - (-q - r)), dz = Math.abs(rz - r); if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry; return [rx, rz]; }
function hxCorner(q, r, i) { const [x, z] = hxCtr(q, r), a = Math.PI / 180 * (60 * i - 30); return [x + HXW.R * Math.cos(a), z + HXW.R * Math.sin(a)]; }
function hxRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// ---- THE GENERATOR: the hex set, the pieces (tags + adjacency + rarity), the border roads, the lots
function hxPlan(seed) { const R = hxRng(seed * 2654435761 + 11), t0 = performance.now(), N = 7 + Math.floor(R() * 13), hex = new Map(), K = (q, r) => q + ',' + r;
  hex.set(K(0, 0), { q: 0, r: 0 }); while (hex.size < N) { const all = [...hex.values()], h = all[Math.floor(R() * all.length)], [dq, dr] = HXN[Math.floor(R() * 6)], q = h.q + dq, r = h.r + dr; if (Math.abs(q) > 3 || Math.abs(r) > 3 || Math.abs(q + r) > 3) continue; if (!hex.has(K(q, r))) hex.set(K(q, r), { q, r }); }
  const H = [...hex.values()]; for (const h of H) { h.c = hxCtr(h.q, h.r); h.piece = null; }
  /* pieces: the required ones first (min), then by weight; adjacency from the neighbours already placed */
  const inst = [], count = {}, tagsAt = (q, r) => { const h = hex.get(K(q, r)); return h && h.piece ? h.piece.P.tags : []; };
  const fits = (P, q, r) => P.hexes.every(([a, b]) => { const h = hex.get(K(q + a, r + b)); return h && !h.piece; });
  const score = (P, q, r) => { let w = P.rarity; for (const [a, b] of P.hexes) for (const [dq, dr] of HXN) { const tg = tagsAt(q + a + dq, r + b + dr); for (const t of tg) { if (P.avoid.includes(t)) return 0; w += (P.near[t] || 0); } } return w; };
  const place = (P, q, r) => { const I = { P, q, r, hexes: P.hexes.map(([a, b]) => hex.get(K(q + a, r + b))), id: inst.length, seed: Math.floor(R() * 1e9), built: false, done: false };
    for (const h of I.hexes) h.piece = I; I.c = [I.hexes.reduce((s, h) => s + h.c[0], 0) / I.hexes.length, I.hexes.reduce((s, h) => s + h.c[1], 0) / I.hexes.length]; inst.push(I); count[P.id] = (count[P.id] || 0) + 1; return I; };
  const order = H.slice().sort(() => R() - .5); place(HEXP.find(p => p.centre), 0, 0);   /* HQ / HUB at the centre, always */
  for (const P of HEXP.filter(p => p.min).sort(() => R() - .5)) for (let k = 0; k < P.min; k++) { let best = null, bw = 0; for (const h of order) { if (!fits(P, h.q, h.r)) continue; const w = score(P, h.q, h.r) + R() * .5; if (w > bw) { bw = w; best = h; } } if (best) place(P, best.q, best.r); }
  for (const h of order) { if (h.piece) continue; const opts = HEXP.filter(P => fits(P, h.q, h.r) && (P.max == null || (count[P.id] || 0) < P.max)).map(P => [P, score(P, h.q, h.r)]).filter(o => o[1] > 0);
    let t = opts.reduce((s, o) => s + o[1], 0), x = R() * t, pick = null; for (const o of opts) { if ((x -= o[1]) <= 0) { pick = o[0]; break; } } place(pick || HEXP.find(p => p.id === 'meadow'), h.q, h.r); }
  /* PLATEAUS: every hex an island top at its own height, stepped out from the HQ (a neighbour within 3 m; ponds sit low); the world's rim drops to the clouds */
  { const seen = new Set(['0,0']), Q = [hex.get('0,0')]; hex.get('0,0').ph = 2; for (let qi = 0; qi < Q.length; qi++) { const a = Q[qi]; for (const [dq, dr] of HXN) { const b = hex.get(K(a.q + dq, a.r + dr)); if (!b || seen.has(K(b.q, b.r))) continue; seen.add(K(b.q, b.r));
      let ph = a.ph + [-4, -2, 0, 2, 4, 6][Math.floor(R() * 6)] + (b.piece.P.id === 'mesa' ? 3 : 0);   /* more relief: mesas stand tall */ if (b.piece.P.low) ph = Math.min(ph, a.ph - 1.5); b.ph = Math.max(0, Math.min(14, ph)); Q.push(b); } }
    for (const I of inst) if (I.hexes.length > 1) { const m = Math.max(...I.hexes.map(h => h.ph)); for (const h of I.hexes) h.ph = m; } }   /* a multi-hex piece is one level */
  for (const h of H) h.rim = HXN.some(([dq, dr]) => !hex.has(K(h.q + dq, h.r + dr)));
  /* ROADS along the hex borders: a tree over the corner graph that touches every plot (+ one extra loop), chained into polylines */
  const V = new Map(), vk = ([x, z]) => Math.round(x * 10) + ',' + Math.round(z * 10), E = new Map();
  for (const h of H) for (let i = 0; i < 6; i++) { const a = hxCorner(h.q, h.r, i), b = hxCorner(h.q, h.r, (i + 1) % 6), ka = vk(a), kb = vk(b); V.set(ka, a); V.set(kb, b); const ek = ka < kb ? ka + '|' + kb : kb + '|' + ka; if (!E.has(ek)) E.set(ek, { a: ka, b: kb, hx: [] }); E.get(ek).hx.push(h); }
  const adj = new Map(); for (const [ek, e] of E) { (adj.get(e.a) || adj.set(e.a, []).get(e.a)).push([e.b, ek]); (adj.get(e.b) || adj.set(e.b, []).get(e.b)).push([e.a, ek]); }
  const inner = ek => E.get(ek).hx.length === 2, on = new Set(), tree = new Set(); const hv = h => { const o = []; for (let i = 0; i < 6; i++) o.push(vk(hxCorner(h.q, h.r, i))); return o; };
  { const sv = hv(H[0]).filter(v => adj.get(v).some(([, ek]) => inner(ek))), start = (sv.length ? sv : hv(H[0]))[Math.floor(R() * (sv.length || 6))]; tree.add(start);   /* a corner on an inner side */
    const need = H.slice(1).sort(() => R() - .5); for (const h of need) { const goal = new Set(hv(h)); if ([...goal].some(v => tree.has(v))) continue;
      let prev = null, hit = null; for (const any of [false, true]) { prev = new Map(); const Q = [...tree]; for (const v of Q) prev.set(v, null); hit = null;   /* inner sides first (streets between plots); the world's rim only when that fails */
        for (let qi = 0; qi < Q.length && !hit; qi++) { const v = Q[qi]; for (const [w, ek] of adj.get(v)) { if (prev.has(w)) continue; if (!any && !inner(ek)) continue; prev.set(w, [v, ek]); if (goal.has(w)) { hit = w; break; } Q.push(w); } } if (hit) break; }
      for (let v = hit; v && prev.get(v); v = prev.get(v)[0]) { on.add(prev.get(v)[1]); tree.add(v); } } }
  for (let x = 0; x < 2; x++) { const cands = [...E.keys()].filter(ek => inner(ek) && !on.has(ek) && tree.has(E.get(ek).a) && tree.has(E.get(ek).b)); if (cands.length) on.add(cands[Math.floor(R() * cands.length)]); }   /* a loop or two */
  const deg = new Map(); for (const ek of on) { const e = E.get(ek); deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1); }
  const used = new Set(), chains = []; for (const ek of on) { if (used.has(ek)) continue; used.add(ek); const e = E.get(ek); let pts = [e.a, e.b];
    for (const end of [1, 0]) { for (;;) { const v = end ? pts[pts.length - 1] : pts[0]; if (deg.get(v) !== 2) break; const nx = adj.get(v).find(([w, k2]) => on.has(k2) && !used.has(k2)); if (!nx) break; used.add(nx[1]); if (end) pts.push(nx[0]); else pts.unshift(nx[0]); } }
    chains.push({ pts: pts.map(k => V.get(k)), ends: [pts[0], pts[pts.length - 1]].map(k => deg.get(k) >= 3 ? 1 : 0), keys: pts }); }
  const junc = [...deg].filter(([, d]) => d >= 3).map(([k]) => V.get(k));
  const roads = chains.map(ch => hxRoad(ch)); const P = { seed, hex, H, inst, roads, junc, lots: [], N, ms: 0 }; HXW.plan = P;
  /* the SEAMS: every hex side not under a road glows (the calling card), the rim's sides too */
  P.edges = []; for (const [ek, e] of E) { if (on.has(ek)) continue; P.edges.push({ a: V.get(e.a), b: V.get(e.b), rim: e.hx.length === 1, h: e.hx }); }
  /* the COLLECT mission: 3 SHARDS on filler plateaus (built on approach) */
  { const F = inst.filter(I => I.P.filler).sort(() => R() - .5); P.shards = F.slice(0, 3).map(I => { const a = R() * 6.28, d = 6 + R() * 12; return { x: I.c[0] + Math.cos(a) * d, z: I.c[1] + Math.sin(a) * d, got: false, m: null }; }); }
  /* WATERFALLS: off the rim beside each pond / garden / blossom on the edge of the world */
  P.falls = []; for (const I of inst) { if (!['pond', 'garden', 'blossom'].includes(I.P.id)) continue; const h = I.hexes[0]; if (!h.rim) continue; for (let i = 0; i < 6; i++) { const [dq, dr] = HXN[i]; if (hex.has(K(h.q + dq, h.r + dr))) continue;
      const [nx, nz] = hxCtr(h.q + dq, h.r + dr), mx = (h.c[0] + nx) / 2, mz = (h.c[1] + nz) / 2; P.falls.push({ x: mx, z: mz, ux: (nx - h.c[0]) / (HXW.R * Math.sqrt(3)), uz: (nz - h.c[1]) / (HXW.R * Math.sqrt(3)), top: h.ph }); if (P.falls.filter(f => f.top === h.ph).length >= 1) break; } if (P.falls.length >= 3) break; }
  for (const I of inst) if (I.P.lots) for (const L of I.P.lots(I) || []) { L.I = I; P.lots.push(L); }
  P.pieces = hxPieces(P); P.ms = +(performance.now() - t0).toFixed(1); return P; }
// a road from a chain of border corners: densely sampled (Catmull through the corners: the hex angles round off into curves), ends trimmed at junctions
function hxRoad(ch) { const v = ch.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)); const cu = new THREE.CatmullRomCurve3(v, false, 'centripetal', .5), L = cu.getLength(), n = Math.max(2, Math.round(L)); const sp = cu.getSpacedPoints(n);
  const t0 = ch.ends[0] ? 7 : 0, t1 = ch.ends[1] ? 7 : 0, i0 = Math.round(t0 / (L / n)), i1 = n - Math.round(t1 / (L / n)), xs = [], zs = []; for (let i = i0; i <= i1; i++) { xs.push(sp[i].x); zs.push(sp[i].z); }
  return { xs, zs, n: xs.length - 1, L: L * (i1 - i0) / n, w: 7, side: 2.5 }; }
function hxPieces(P) { const out = []; for (const r of P.roads) { const k = Math.max(1, Math.ceil(r.n / 22)); for (let q = 0; q < k; q++) { const i0 = Math.floor(r.n * q / k), i1 = Math.floor(r.n * (q + 1) / k), im = (i0 + i1) >> 1; out.push({ r, i0, i1, x: r.xs[im], z: r.zs[im] }); } } return out; }
// the roads' distance (for the ground's flattening + the lots' setback)
function hxRoadD(x, z) { let d = 1e9; const P = HXW.plan; if (!P) return d; for (const r of P.roads) for (let i = 0; i <= r.n; i += 2) { const dd = (r.xs[i] - x) ** 2 + (r.zs[i] - z) ** 2; if (dd < d) d = dd; } for (const [jx, jz] of P.junc) { const dd = (jx - x) ** 2 + (jz - z) ** 2; if (dd < d) d = dd; } return Math.sqrt(d); }
// ---- THE GROUND: each hex's cover (colour) + height, blended across the borders (smooth weights from every hex near), flattened under the roads
function hxGround(x, z, wantCol) { const P = HXW.plan, Rr = HXW.R; let ws = 0, h = 0, det = 0, c0 = 0, c1 = 0, c2 = 0, dIn = 9; const [q0, r0] = hxAt(x, z);
  for (let dq = -1; dq <= 1; dq++) for (let dr = -1; dr <= 1; dr++) { if (Math.abs(dq + dr) > 1) continue; const q = q0 + dq, r = r0 + dr, hh = P.hex.get(q + ',' + r); if (!hh) continue; const [cx, cz] = hxCtr(q, r), d = Math.hypot(x - cx, z - cz) / Rr; dIn = Math.min(dIn, d);
    let w = Math.max(0, 1.08 - d); w = w * w * w * w * w; if (w <= 0) continue; const cv = hh.piece.P.cover, col = HXC[cv.c] || HXC.meadow, s = hh.piece.seed % 997;   /* sharper weights: plateau tops with BANKS between them */
    let dv = 0; if (cv.amp) dv += cv.amp * (.6 * Math.sin(x * .07 + s) * Math.cos(z * .06 - s * .3) + .4 * Math.sin(x * .17 - z * .13 + s * .7)); if (cv.bowl) { const bd = Math.hypot(x - hh.piece.c[0], z - hh.piece.c[1]) / (Rr * .62); dv -= cv.bowl * Math.max(0, 1 - bd * bd); }
    ws += w; h += w * hh.ph; det += w * dv; c0 += w * col[0]; c1 += w * col[1]; c2 += w * col[2]; }
  const inW = P.hex.has(q0 + ',' + r0), jag = 1.3 * Math.sin(x * .41 + z * .23) + .8 * Math.sin(x * .13 - z * .37);   /* the rim: past the world's last hex side, a CLIFF to the clouds (a ragged edge) */
  let cliff = 0; if (!inW) { const out = (dIn - .866) * Rr + jag; cliff = Math.min(1, Math.max(0, (out + 1.2) / 3.2)); }
  if (ws <= 0) { const hh2 = -46; return wantCol ? [hh2, HXC.rock, 0, 1] : hh2; } h /= ws; det /= ws; const rd = hxRoadD(x, z), f = Math.min(1, Math.max(0, (rd - 7) / 9)), fs = f * f * (3 - 2 * f);   /* flat (no detail) under the roads */
  let y = h + det * fs; y = y * (1 - cliff) + -46 * cliff; if (!wantCol) return y; return [y, [c0 / ws, c1 / ws, c2 / ws], fs, cliff]; }
function hxIn(x, z) { const P = HXW.plan; if (!P) return false; const [q, r] = hxAt(x, z); if (P.hex.has(q + ',' + r)) return true; for (const [dq, dr] of HXN) if (P.hex.has((q + dq) + ',' + (r + dr))) return true; return false; }
function hxFloor(x, z, y) { if (!HXW.on || !HXW.plan || !hxIn(x, z)) return null; return hxGround(x, z); }
// the ground tile of one chunk: 2 m grid, vertex colours from the blend, the NEON GRID drawn on top in the shader (the calling card)
function hxGroundMat() { if (HXW.gmat) return HXW.gmat; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: .02, map: typeof GTEX !== 'undefined' && GTEX.turf ? GTEX.turf : null });
  m.onBeforeCompile = sh => { sh.uniforms.uGT = typeof GLOWU !== 'undefined' ? GLOWU.uGT : { value: 0 };
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vHW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vHW; uniform float uGT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 g = abs(fract(vHW.xz / 4. + .5) - .5) * 4.; vec2 fw = max(fwidth(vHW.xz), vec2(1e-3)); float l = max(1. - smoothstep(0., fw.x * 1.2, g.x), 1. - smoothstep(0., fw.y * 1.2, g.y));
        float fade = 1. - smoothstep(30., 70., length(vHW.xz - cameraPosition.xz)); totalEmissiveRadiance += vec3(.15, .85, 1.1) * l * .32 * fade * (.85 + .15 * sin(uGT * 1.5));
        totalEmissiveRadiance += vColor.rgb * .5; }   /* the islands' own glow: the blended cover reads at dusk, near and far */`); };
  m.customProgramCacheKey = () => 'hexground2'; m.name = 'hex world ground'; return (HXW.gmat = m); }
function hxGroundTile(x0, z0, cs) { const n = 16, g = new THREE.PlaneGeometry(cs, cs, n, n); g.rotateX(-Math.PI / 2); g.translate(x0 + cs / 2, 0, z0 + cs / 2); const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3); let any = false;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (hxIn(x, z)) any = true; const [h, c, , cl] = hxGround(x, z, true); p.setY(i, h - .03); uv.setXY(i, x / 6, z / 6 + h / 6); const k = Math.min(1, cl * 1.4), R0 = HXC.rock, dk = 1 - .5 * Math.min(1, Math.max(0, -h / 40)); col[i * 3] = (c[0] * (1 - k) + R0[0] * k) * dk; col[i * 3 + 1] = (c[1] * (1 - k) + R0[1] * k) * dk; col[i * 3 + 2] = (c[2] * (1 - k) + R0[2] * k) * dk; }
  { const N1 = n + 1; for (let a = 0; a < N1; a++) for (let b = 0; b < N1; b++) { const i = a * N1 + b, y = p.getY(i), gx = Math.abs(p.getY(a * N1 + Math.min(n, b + 1)) - p.getY(a * N1 + Math.max(0, b - 1))), gz = Math.abs(p.getY(Math.min(n, a + 1) * N1 + b) - p.getY(Math.max(0, a - 1) * N1 + b)), st = Math.min(1, Math.max(0, (Math.max(gx, gz) / (2 * cs / n) - .55) / .6)); if (st > 0) { const R0 = HXC.rock; for (let c3 = 0; c3 < 3; c3++) col[i * 3 + c3] = col[i * 3 + c3] * (1 - st) + R0[c3] * .9 * st; } void y; } }   /* banks + cliffs read as ROCK */
  if (!any) { g.dispose(); return null; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, hxGroundMat()); m.receiveShadow = true; m.name = 'hex ground'; return m; }
// ---- CITY lots inside a piece's hexes (the block buildings: 02 megaPlan / megaEmit, hollow), clear of the border roads
function hxCityLots(I, big) { const R = hxRng(I.seed), out = [], taken = [], inH = (x, z, h) => { const [q, r] = hxAt(x, z); return h.q === q && h.r === r; };
  for (let t = 0; t < (big ? 140 : 60) && out.length < (big ? 14 : 6); t++) { const h = I.hexes[Math.floor(R() * I.hexes.length)], a = R() * 6.28, d = R() * HXW.R * .5, x = h.c[0] + Math.cos(a) * d, z = h.c[1] + Math.sin(a) * d, box = 3 + Math.floor(R() * 2), half = box * 1.5;
    if (![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([sx, sz]) => inH(x + sx * (half + 1), z + sz * (half + 1), h)) || hxRoadD(x, z) < half * 1.42 + 9) continue;   /* wholly inside ONE hex, clear of the border roads */ if (taken.some(o => Math.abs(o[0] - x) < o[2] + half + 2.5 && Math.abs(o[1] - z) < o[2] + half + 2.5)) continue;
    taken.push([x, z, half]); out.push({ x, z, box, minT: Math.min(box * box, 3 + Math.floor(R() * 3)), maxT: Math.min(box * box, 5 + Math.floor(R() * 5)), lvl: out.length === 0 ? [5, big ? 9 : 7, .9] : [2, 5, .4], seed: Math.floor(R() * 1e9) }); }
  return out; }
// ---- the ENTITY pieces (built on approach)
function hxGarden(I) { const R = hxRng(I.seed), [cx, cz] = I.c, g = new THREE.Group(), out = { g }; scene.add(g);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  for (let k = 0; k < 3; k++) { const a = R() * 6.28, d = 6 + R() * 14, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (hxRoadD(x, z) < 12) continue;
    try { const TG = natTreeGeo(Math.floor(R() * 1e9), ['OAK', 'BIRCH', 'BLOSSOM', 'PINE'][Math.floor(R() * 4)]); const t = new THREE.Group(); t.position.set(x, hxGround(x, z) - .05, z); for (const geo of [TG.br, TG.lf, TG.bl]) if (geo) t.add(new THREE.Mesh(geo, mat)); t.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(t); } catch (e) { HXW.err = 'tree: ' + e.message; } }
  /* the SPRING: a ring of mossy stones round a glowing pool */
  const a = R() * 6.28, sx = cx + Math.cos(a) * 8, sz = cz + Math.sin(a) * 8, sy = hxGround(sx, sz); out.spring = [sx, sz]; I.spring = out.spring;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.3, 1.9), toneMapped: false, transparent: true, opacity: .85 })); pool.rotation.x = -Math.PI / 2; pool.position.set(sx, sy + .06, sz); g.add(pool);
  const st = new THREE.MeshStandardMaterial({ color: 0x5a6a5e, roughness: .9 }); for (let k = 0; k < 10; k++) { const b = k / 10 * 6.28, s = new THREE.Mesh(new THREE.DodecahedronGeometry(.35 + R() * .25, 0), st); s.position.set(sx + Math.cos(b) * 2.1, sy + .15, sz + Math.sin(b) * 2.1); s.rotation.set(R() * 3, R() * 3, 0); g.add(s); }
  /* flowers: a few hundred little glowing heads (one instanced draw) */
  const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 360), M4 = new THREE.Matrix4(), cc = new THREE.Color(); let n = 0;
  for (let k = 0; k < 360; k++) { const b = R() * 6.28, d = Math.sqrt(R()) * HXW.R * .7, x = cx + Math.cos(b) * d, z = cz + Math.sin(b) * d; if (hxRoadD(x, z) < 9) continue; M4.makeTranslation(x, hxGround(x, z) + .22, z); fl.setMatrixAt(n, M4); cc.setRGB(...(R() < .6 ? [.35, .8, 1.6] : R() < .5 ? [1.6, .5, 1.2] : [1.6, 1.4, .6])); fl.setColorAt(n, cc); n++; }
  fl.count = n; g.add(fl); return out; }
function hxPond(I) { const R = hxRng(I.seed), [cx, cz] = I.c, g = new THREE.Group(); scene.add(g); const wy = hxGround(cx, cz) + 1.5;
  const wat = new THREE.Mesh(new THREE.CircleGeometry(HXW.R * .5, 48), new THREE.MeshStandardMaterial({ color: 0x1b5f9a, roughness: .08, metalness: .3, transparent: true, opacity: .82, emissive: 0x0a2a55, emissiveIntensity: .6 })); wat.rotation.x = -Math.PI / 2; wat.position.set(cx, wy, cz); g.add(wat);
  /* the island + its stepping stones (STATIC tops: a hop each, ~2.2 m apart) */
  const ia = R() * 6.28, ix = cx + Math.cos(ia) * 3, iz = cz + Math.sin(ia) * 3, ir = 2.6, iy = wy + .6; const isl = new THREE.Mesh(new THREE.CylinderGeometry(ir, ir + .6, iy - (wy - 2.6), 18), new THREE.MeshStandardMaterial({ color: 0x6f7a5a, roughness: .95 }));
  isl.position.set(ix, (iy + wy - 2.6) / 2, iz); g.add(isl); const statics = [{ min: new THREE.Vector3(ix - ir * .8, wy - 3, iz - ir * .8), max: new THREE.Vector3(ix + ir * .8, iy, iz + ir * .8), m: null, surf: 'grass' }];
  const sm = new THREE.MeshStandardMaterial({ color: 0x8d8a99, roughness: .85 }); const ea = ia + Math.PI + (R() - .5) * .6, steps = 6;
  for (let k = 1; k <= steps; k++) { const f = k / (steps + 1), x = ix + Math.cos(ea) * (ir + f * (HXW.R * .5 - ir + 1)), z = iz + Math.sin(ea) * (ir + f * (HXW.R * .5 - ir + 1)), y = wy + .25 + Math.sin(k * 1.7) * .15;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.75, .9, 1.2, 10), sm); s.position.set(x, y - .6, z); g.add(s); statics.push({ min: new THREE.Vector3(x - .6, y - 1.5, z - .6), max: new THREE.Vector3(x + .6, y, z + .6), m: null, surf: 'metal' }); }
  for (const s of statics) STATIC.push(s); I.isle = [ix, iz, iy]; return { g, statics, water: { x: cx, z: cz, r: HXW.R * .5, y: wy } }; }
function hxClamClimb(I) { const [cx, cz] = I.c, R = hxRng(I.seed), a = R() * 6.28, f = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), r = new THREE.Vector3(f.z, 0, -f.x), g0 = hxGround(cx, cz), h = CLAM.S / 2, st = CLAM.step || 3.2, n = 4;
  const b0 = new THREE.Vector3(cx, g0, cz).addScaledVector(f, -11), clams = [];
  for (let k = 0; k < n; k++) { const top = g0 + 3.4 + k * st, c = b0.clone().addScaledVector(f, 6 + k * 2.8).addScaledVector(r, k % 2 ? 1.3 : -1.3); try { clams.push(clamMake(c.x, top - h, c.z)); } catch (e) { HXW.err = 'clam: ' + e.message; } }
  const lt = g0 + 3.4 + n * st, lc = b0.clone().addScaledVector(f, 6 + n * 2.8 + 2.2), w = 6, d = 3.4, yaw = Math.atan2(f.x, f.z);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, lt - g0, d), new THREE.MeshStandardMaterial({ color: 0x3a3442, roughness: .7, metalness: .3 })); box.position.set(lc.x, g0 + (lt - g0) / 2, lc.z); box.rotation.y = yaw; box.castShadow = box.receiveShadow = true; scene.add(box);
  const ex = Math.abs(f.x) * d / 2 + Math.abs(r.x) * w / 2, ez = Math.abs(f.z) * d / 2 + Math.abs(r.z) * w / 2; I.ledge = { min: new THREE.Vector3(lc.x - ex, g0, lc.z - ez), max: new THREE.Vector3(lc.x + ex, lt, lc.z + ez), m: box, surf: 'metal' }; STATIC.push(I.ledge);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.6), toneMapped: false })); lip.position.set(lc.x, lt + .06, lc.z).addScaledVector(f, -d / 2); lip.rotation.y = yaw; scene.add(lip);
  return { g: box, extra: [lip], statics: [I.ledge], clams }; }
// ---- HQ / HUB: the tower (a lot) + the landing PAD with the CYANIDE triangle, a beam of light over it
function hxHQ(I) { const [cx, cz] = I.c, px = cx - 9, pz = cz + 8, y = hxGround(px, pz), g = new THREE.Group(); scene.add(g); I.pad = [px, pz];
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, .3, 6), new THREE.MeshStandardMaterial({ color: 0x3b3550, roughness: .5, metalness: .6 })); base.position.set(px, y + .15, pz); g.add(base);
  const tri = new THREE.Shape(); tri.moveTo(0, 2); tri.lineTo(1.73, -1); tri.lineTo(-1.73, -1); tri.lineTo(0, 2); const hole = new THREE.Path(); hole.moveTo(0, 1.1); hole.lineTo(.95, -.55); hole.lineTo(-.95, -.55); hole.lineTo(0, 1.1); tri.holes.push(hole);
  const em = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .5, 1.7), toneMapped: false, side: THREE.DoubleSide })); em.rotation.x = -Math.PI / 2; em.position.set(px, y + .32, pz); g.add(em);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(.9, .3, 1.2), transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.set(px, y + 30, pz); g.add(beam);
  return { g }; }
// ---- MESA (desert filler): ochre rock pillars + slabs, flat-topped, some climbable (STATIC tops)
function hxMesa(I) { const R = hxRng(I.seed), [cx, cz] = I.c, g = new THREE.Group(), statics = []; scene.add(g); const mat = new THREE.MeshStandardMaterial({ color: 0xa0643a, roughness: .95 }), cap = new THREE.MeshStandardMaterial({ color: 0xc08a4e, roughness: .9 });
  for (let k = 0; k < 8; k++) { const a = R() * 6.28, d = 5 + R() * 20, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (hxRoadD(x, z) < 11) continue; const spire = k < 2, w = spire ? 2.2 + R() * 1.5 : 2.5 + R() * 4, dd = spire ? 2.2 + R() * 1.5 : 2.5 + R() * 4, hh = spire ? 16 + R() * 10 : 4 + R() * 10, y = hxGround(x, z) - .5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, dd), mat); m.position.set(x, y + hh / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); const c = new THREE.Mesh(new THREE.BoxGeometry(w + .5, .5, dd + .5), cap); c.position.set(x, y + hh + .25, z); g.add(c);
    statics.push({ min: new THREE.Vector3(x - w / 2, y, z - dd / 2), max: new THREE.Vector3(x + w / 2, y + hh + .5, z + dd / 2), m: null, surf: 'concrete' }); }
  for (const q of statics) STATIC.push(q); return { g, statics }; }
// ---- BLOSSOM (forest filler): the nature sandbox's pink BLOSSOM trees (natTreeGeo), fully grown
function hxBlossom(I) { const R = hxRng(I.seed), [cx, cz] = I.c, g = new THREE.Group(); scene.add(g); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  for (let k = 0; k < 7; k++) { const a = R() * 6.28, d = 4 + R() * 22, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (hxRoadD(x, z) < 11) continue;
    try { const TG = natTreeGeo(Math.floor(R() * 1e9), R() < .75 ? 'BLOSSOM' : 'BIRCH'); const t = new THREE.Group(); t.position.set(x, hxGround(x, z) - .05, z); t.scale.setScalar(1.2 + R() * .6); for (const geo of [TG.br, TG.lf, TG.bl]) if (geo) t.add(new THREE.Mesh(geo, mat)); g.add(t); } catch (e) { HXW.err = 'blossom: ' + e.message; } }
  return { g }; }
// ---- a WATERFALL off the rim: a falling sheet (scrolling streaks) from the plateau's lip down into the clouds
function hxFall(F) { const top = F.top + .2, bot = -40, H = top - bot, g = new THREE.PlaneGeometry(7, H, 1, 1); if (!HXW.fmat) HXW.fmat = new THREE.ShaderMaterial({ uniforms: { uT: typeof GLOWU !== 'undefined' ? GLOWU.uGT : { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uT; varying vec2 vU; float h(float n) { return fract(sin(n) * 43758.5); } void main() { float x = vU.x * 18., col = floor(x), s = h(col) * .6 + .7; float v = fract(vU.y * 6. + uT * 1.6 * s + h(col + 3.)); float st = smoothstep(.0, .35, v) * (1. - smoothstep(.5, 1., v)); float edge = smoothstep(0., .12, vU.x) * smoothstep(1., .88, vU.x); float a = (.35 + .5 * st) * edge * (.55 + .45 * vU.y); gl_FragColor = vec4(mix(vec3(.55, .85, 1.), vec3(1.), st) * 1.3, a); }' });
  const m = new THREE.Mesh(g, HXW.fmat); m.position.set(F.x + F.ux * .6, bot + H / 2, F.z + F.uz * .6); m.rotation.y = Math.atan2(F.ux, F.uz); m.name = 'hex waterfall'; return m; }
// ---- THE SKY of the sheet: a huge PINK MOON with a ring, the GIANT RING structure + far SPIRES on the horizon (one group riding with the camera, inside its 700 m)
function hxSky() { if (!HXW.sky) { const g = new THREE.Group(), B = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: c, fog: false, toneMapped: false, depthWrite: false }, o));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.ShaderMaterial({ fog: false, depthWrite: false, vertexShader: 'varying vec3 vN, vP; void main() { vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 vN, vP; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main() { float l = clamp(dot(vN, normalize(vec3(-.4, .5, .8))), 0., 1.); float cr = smoothstep(.55, .6, h(floor(vP.xy / 18.))) * .12; vec3 c = mix(vec3(.55, .2, .45), vec3(1., .66, .86), l) - cr; gl_FragColor = vec4(c + vec3(.25, .08, .2) * pow(1. - abs(vN.z), 3.), 1.); }' }));
    moon.position.set(-260, 330, -520); g.add(moon);
    const mr = new THREE.Mesh(new THREE.RingGeometry(150, 205, 96, 1), B(new THREE.Color(.95, .62, .85), { transparent: true, opacity: .45, side: THREE.DoubleSide })); mr.position.copy(moon.position); mr.rotation.set(1.25, .35, .2); g.add(mr);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(110, 9, 10, 64), B(new THREE.Color(.16, .1, .22))); ring.position.set(420, 115, -470); ring.rotation.set(.15, -.7, 0); g.add(ring);
    const rl = new THREE.Mesh(new THREE.TorusGeometry(110, 1.6, 6, 64), B(new THREE.Color(.3, 2, 2.6))); rl.position.copy(ring.position); rl.rotation.copy(ring.rotation); rl.scale.setScalar(1.0); g.add(rl);
    const R = hxRng(91); for (let k = 0; k < 14; k++) { const a = -2.6 + k * .4 + R() * .2, d = 560 + R() * 90, h = 90 + R() * 160, w = 6 + R() * 10, x = Math.sin(a) * d, z = -Math.cos(a) * d;
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(w * .25, w, h, 6), B(new THREE.Color(.12 + R() * .05, .07, .16))); sp.position.set(x, h / 2 - 30, z); g.add(sp);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(w * .8, 2.5, w * .8), B(new THREE.Color(2.2, .4, 1.5))); tip.position.set(x, h - 30, z); g.add(tip); }
    g.renderOrder = -1; g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.renderOrder = -1; } }); g.name = 'hex sky'; scene.add(g); HXW.sky = g; }
  HXW.sky.position.set(camera.position.x, 0, camera.position.z); HXW.sky.visible = true; }
// ---- THE CLOUD SEA under the islands (one draw, fbm, pink + violet, drifting)
function hxSea() { if (HXW.sea) return; const g = new THREE.PlaneGeometry(2400, 2400, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: typeof GLOWU !== 'undefined' ? GLOWU.uGT : { value: 0 } }, depthWrite: true,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec3 vW; float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n2(p); p *= 2.03; a *= .5; } return s; }
      void main() { vec2 p = vW.xz / 60. + vec2(uT * .012, uT * .007); float c = fb(p) * .75 + fb(p * 2.7 - uT * .02) * .35; float d = length(vW.xz - cameraPosition.xz);
        vec3 lo = vec3(.32, .14, .42), hi = vec3(1., .62, .9), col = mix(lo, hi, smoothstep(.35, .95, c)); col += vec3(.35, .1, .3) * smoothstep(.7, 1.1, c); col = mix(col, vec3(.86, .56, .86), smoothstep(250., 1000., d)); gl_FragColor = vec4(col, 1.); }` }));
  m.position.set(HXW.C[0], -24, HXW.C[1]); m.name = 'hex cloud sea'; m.frustumCulled = false; scene.add(m); HXW.sea = m; }
// ---- THE CHUNK BUILD (02 genChunkG hands a world chunk here): its ground tile, road pieces, junction pads, lots -> cells
function* hxChunkG(ch) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, P = HXW.plan, own = (x, z) => x >= x0 && x < x0 + cs && z >= z0 && z < z0 + cs;
  if (!P) { ch.skip = 1; return ch; } const gt = hxGroundTile(x0, z0, cs); if (!gt) { ch.skip = 1; return ch; } scene.add(gt); ch.decor.push(gt);
  CUR = ch; recording = true;
  const acc = {}; for (const pc of P.pieces) { if (!own(pc.x, pc.z)) continue; const r = pc.r, pts = []; for (let i = pc.i0; i <= pc.i1; i++) pts.push([r.xs[i], r.zs[i]]); if (pts.length < 3) continue; const span = pc.i1 - pc.i0, hf = u => { const i = pc.i0 + u * span, a = Math.floor(i), f2 = i - a, b = Math.min(r.n, a + 1); return hxGround(r.xs[a], r.zs[a]) * (1 - f2) + hxGround(r.xs[b], r.zs[b]) * f2; }; streetGeo({ pts, road: r.w, side: r.side, lampEvery: 22, y: GRID.y, hf }, acc); }   /* the road rides the plateaus' banks */
  if (Object.keys(acc).some(k => Array.isArray(acc[k]) && acc[k].length)) for (const m of streetMeshes(acc, 7, ch.cx * cs, ch.cz * cs)) { m.userData.street = 1; scene.add(m); ch.decor.push(m); }
  { const sg = []; for (const e of P.edges) { const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2; if (!own(mx, mz)) continue; const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), n = Math.ceil(L / 2), ux = (e.b[0] - e.a[0]) / L, uz = (e.b[1] - e.a[1]) / L;
      for (let q = 0; q < n; q++) { const f0 = q / n, f1 = (q + 1) / n, ax = e.a[0] + (e.b[0] - e.a[0]) * f0, az = e.a[1] + (e.b[1] - e.a[1]) * f0, bx = e.a[0] + (e.b[0] - e.a[0]) * f1, bz = e.a[1] + (e.b[1] - e.a[1]) * f1;
        const ya = e.rim ? Math.max(...e.h.map(hh => hh.ph)) : hxGround(ax, az), yb = e.rim ? ya : hxGround(bx, bz), w = .32, ox = -uz * w, oz = ux * w;
        sg.push(ax - ox, ya + .07, az - oz, bx - ox, yb + .07, bz - oz, bx + ox, yb + .07, bz + oz, ax - ox, ya + .07, az - oz, bx + ox, yb + .07, bz + oz, ax + ox, ya + .07, az + oz); } }
    if (sg.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sg, 3)); if (!HXW.smat) { HXW.smat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 2.2, 2.8), toneMapped: false, side: THREE.DoubleSide }); HXW.smat.name = 'hex seam'; } const m = new THREE.Mesh(g, HXW.smat); m.name = 'hex seams'; scene.add(m); ch.decor.push(m); } }   /* the CYAN SEAMS */
  for (const F of P.falls || []) { if (!own(F.x, F.z)) continue; const m = hxFall(F); scene.add(m); ch.decor.push(m); }
  for (const [jx, jz] of P.junc) { if (!own(jx, jz)) continue; const M = streetMats(7), gj = new THREE.CircleGeometry(9.5, 6); gj.rotateX(-Math.PI / 2); gj.rotateY(Math.PI / 6); gj.translate(jx, GRID.y - .003 + hxGround(jx, jz), jz); const uv = gj.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .2, uv.getY(i)); const m = new THREE.Mesh(gj, M.road); m.receiveShadow = true; scene.add(m); ch.decor.push(m); }   /* a junction pad (plain asphalt: no lane lines) */
  recording = false; CUR = null; yield 1; CUR = ch; recording = true; let nb = 0;
  for (const L of P.lots) { if (!own(L.x, L.z)) continue; const Rb = rng(L.seed & 65535, (L.seed >> 16) & 65535), Pl = megaPlan(L.x, L.z, Rb, { box: L.box, minT: L.minT, maxT: L.maxT, towerP: L.lvl[2], towerUp: [1, L.lvl[1]] });
    for (const [t, hv] of Pl.H) Pl.H.set(t, Math.max(1, Math.min(L.lvl[1], hv + L.lvl[0] - 1))); { const hb = Math.ceil(Math.max(0, hxGround(L.x, L.z)) / (MEGA.lvl * CELL)); if (hb) for (const [t, hv] of Pl.H) Pl.H.set(t, hv + hb); } MEGA.cgHollow = true;   /* on a plateau: its base buried, a level per 2.5 m of rise */ let o = null; try { o = megaEmit(Pl); } finally { MEGA.cgHollow = false; }
    if (o && o.top && (!L.I.top || o.top.y > L.I.top.y)) L.I.top = o.top; if (o && o.top) (ch.hxCrown = ch.hxCrown || []).push([o.top.x, o.top.y, o.top.z, L.box]); nb++; if (nb % 2 === 0) { recording = false; CUR = null; yield 1; CUR = ch; recording = true; } }
  recording = false; CUR = null; yield 1;
  if (ch.hxCrown) { const G = []; for (const [x, y, z, box] of ch.hxCrown) { const hw = box * .75 + .2; for (const [ax, az, w, d] of [[0, -hw, hw * 2, .12], [0, hw, hw * 2, .12], [-hw, 0, .12, hw * 2], [hw, 0, .12, hw * 2]]) { const g = new THREE.BoxGeometry(w, .14, d); g.translate(x + ax, y + .1, z + az); G.push(g); }
      const st = new THREE.BoxGeometry(.14, 6, .14); st.translate(x + hw, y - 3, z + hw); G.push(st); const st2 = new THREE.BoxGeometry(.14, 4, .14); st2.translate(x - hw, y - 2, z - hw); G.push(st2); }   /* PINK-LIT TOWERS: a neon crown + corner strips on every roof */
    if (!HXW.cmat) { HXW.cmat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .45, 1.6), toneMapped: false }); HXW.cmat.name = 'hex tower crown'; } const m = new THREE.Mesh(mergeGeometries(G), HXW.cmat); G.forEach(g => g.dispose()); m.name = 'hex crowns'; scene.add(m); ch.decor.push(m); }
  { const K = ch.keys, B = CHSTG.faceB; if (CHSTG.live && K.length > B) { for (let i = 0; i < K.length; i += B) { cellFacesKeys(K.slice(i, i + B)); yield 1; } } else cellFacesKeys(K); }
  ch.hx = 1; ch.appear = 0; appearing.push(ch); appearStep(ch, 0); HXW.stat.chunks++; HXW.stat.cells += ch.keys.length; cellsDirty(); return ch; }
// ---- build / NEW SEED / her start / the objective layer
function hxTear(I) { const B = I.B; if (!B) return; for (const o of [B.g, ...(B.extra || [])]) if (o) { scene.remove(o); o.traverse && o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); }
  for (const s2 of B.statics || []) { const i = STATIC.indexOf(s2); if (i >= 0) STATIC.splice(i, 1); } for (const C of B.clams || []) { try { if (C && typeof clamKill === 'function') clamKill(C); else if (C && C.root) { scene.remove(C.root); const i = CLAM.list.indexOf(C); if (i >= 0) CLAM.list.splice(i, 1); } } catch (e) {} }
  if (I.ledge) { const i = STATIC.indexOf(I.ledge); if (i >= 0) STATIC.splice(i, 1); } I.B = null; }
function hxClearPieces() { const P = HXW.plan; if (!P) return; for (const sh of P.shards || []) if (sh.m) { scene.remove(sh.m); sh.m = null; } for (const I of P.inst) hxTear(I); }
function hxReload() { for (const [k, ch] of [...chunks]) { if (!ch.hx && !(HXW.plan && hxIn(ch.cx * CH.size, ch.cz * CH.size))) continue; try { unloadChunk(ch); } catch (e) { console.warn('hex world unload', e); } chunks.delete(k); } }
function hxBuild(seed) { hxClearPieces(); HXW.plan = null; const P = hxPlan(seed); HXW.seed = seed; HXW.n++; HXW.err = null; HXW.done = 0;
  const pick = P.roads.slice().sort((a, b) => b.n - a.n)[0], i = Math.min(pick.n, 6); let tx = pick.xs[i + 1] - pick.xs[i], tz = pick.zs[i + 1] - pick.zs[i]; const l = Math.hypot(tx, tz) || 1; P.start = { x: pick.xs[i] + tz / l * 2, z: pick.zs[i] - tx / l * 2, yaw: Math.atan2(tx / l, tz / l) }; return P; }
function hxSeed(n) { hxClearPieces(); hxReload(); hxBuild(n > 0 ? n | 0 : 1 + Math.floor(Math.random() * 99991)); hxPlace(player); if (HXW.btn) HXW.btn.lbl(); try { const u = new URL(location.href); u.searchParams.set('seed', HXW.seed); history.replaceState(null, '', u); } catch (e) {} return hxInfo(); }
function hxPlace(P) { const S = HXW.plan && HXW.plan.start; if (!S || !P) return; P.pos.set(S.x, hxGround(S.x, S.z) + .1, S.z); P.vel.set(0, 0, 0); P.yaw = S.yaw; try { camYaw = S.yaw; } catch (e) {} HXW.placed = true; }
function hxInfo() { const P = HXW.plan; if (!P) return null; const by = {}; for (const I of P.inst) by[I.P.id] = (by[I.P.id] || 0) + 1;
  return { seed: P.seed, hexes: P.N, pieces: by, roads: P.roads.length, km: +(P.roads.reduce((a, r) => a + r.L, 0) / 1000).toFixed(2), junctions: P.junc.length, lots: P.lots.length, ms: P.ms, done: HXW.done, goals: P.inst.filter(I => I.P.point).length + (P.shards && P.shards.length ? 1 : 0), cats: P.inst.reduce((o, I) => (o[I.P.cat] = (o[I.P.cat] || 0) + 1, o), {}), falls: (P.falls || []).length, seams: (P.edges || []).length, stat: HXW.stat }; }
function hxTick(P, dt) { if (!HXW.on || !P) return; if (!HXW.plan) { try { hxBuild(HXW.seed); hxReload(); hxPlace(P); hxUI(); } catch (e) { HXW.err = String(e && e.message || e); console.warn('hex world', e); } return; }
  if (!HXW.placed || !hxIn(P.pos.x, P.pos.z) && Math.hypot(P.pos.x - HXW.C[0], P.pos.z - HXW.C[1]) > 400) hxPlace(P);   /* (the game's own spawn runs after the first frame) */
  if (P.pos.y < -18) { hxPlace(P); try { lootToast('OFF THE EDGE -- BACK ON THE ROAD', 0xff7ad0); } catch (e) {} }   /* a fall off a plateau's rim: into the clouds, back to the start */
  hxSea(); if (scene.fog && scene.fog.far < 260) { scene.fog.near = 80; scene.fog.far = 260; }   /* the islands read far (the hex world only) */
  if (HXW.sea) HXW.sea.position.set(HXW.C[0], -24, HXW.C[1]);
  { const S = HXW.plan.shards || []; for (const sh of S) { if (sh.got) continue; const d = Math.hypot(P.pos.x - sh.x, P.pos.z - sh.z); if (!sh.m && d < HXW.build) { const y = hxGround(sh.x, sh.z); sh.m = new THREE.Mesh(new THREE.OctahedronGeometry(.55, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), toneMapped: false })); sh.m.position.set(sh.x, y + 1.3, sh.z); sh.m.scale.y = 1.8; scene.add(sh.m); }
      if (sh.m) { sh.m.rotation.y += dt * 2; sh.m.position.y += Math.sin(performance.now() / 300) * .004; if (d < 1.6 && Math.abs(P.pos.y + 1 - sh.m.position.y) < 2) { sh.got = true; scene.remove(sh.m); sh.m.geometry.dispose(); const n = S.filter(q => q.got).length; try { lootToast('SHARD ' + n + ' / ' + S.length + (n === S.length ? ' -- COLLECT MISSION DONE' : ''), 0x5fffd0); sfxSet('ping', .5, 1.6, 1.9); } catch (e) {} if (n === S.length) HXW.done++; } } } }
  hxSky();
  /* WADING: in a pond's water she moves at ~55% (this frame's horizontal step is pulled back), skates bleed speed, a splash now and then */
  for (const I of HXW.plan.inst) { const W = I.B && I.B.water; if (!W) continue; const d = Math.hypot(P.pos.x - W.x, P.pos.z - W.z); if (d > W.r || P.pos.y > W.y - .12 || P.grind) { I.wading = false; continue; }
    I.wading = true; HXW.wade = (HXW.wade || 0) + dt; const k = .45; P.pos.x -= P.vel.x * dt * k; P.pos.z -= P.vel.z * dt * k; if (P.sk && P.sk.v) { const e = Math.exp(-1.6 * dt); P.sk.v.x *= e; P.sk.v.z *= e; }
    if (Math.hypot(P.vel.x, P.vel.z) > 1.5 && Math.random() < dt * 6) try { puff(new THREE.Vector3(P.pos.x + rand(-.3, .3), W.y + .05, P.pos.z + rand(-.3, .3)), new THREE.Vector3(rand(-1, 1), rand(1.5, 3), rand(-1, 1)), rand(.15, .3), .1, .05, 0xd8f4ff, 0x7fd0ff, true, 1, 1.2); } catch (e) {} }
  /* TEARDOWN: an entity piece past HXW.build + 60 m comes down (its goal stays done); shards hide too */
  for (const I of HXW.plan.inst) if (I.built && I.B && Math.hypot(P.pos.x - I.c[0], P.pos.z - I.c[1]) > HXW.build + 60) { hxTear(I); I.built = false; HXW.torn = (HXW.torn || 0) + 1; }
  for (const sh of HXW.plan.shards || []) if (sh.m && !sh.got && Math.hypot(P.pos.x - sh.x, P.pos.z - sh.z) > HXW.build + 60) { scene.remove(sh.m); sh.m.geometry.dispose(); sh.m = null; }
  for (const I of HXW.plan.inst) { if (!I.built && I.P.build && Math.hypot(P.pos.x - I.c[0], P.pos.z - I.c[1]) < HXW.build) { I.built = true; try { I.B = I.P.build(I) || {}; } catch (e) { HXW.err = I.P.id + ': ' + e.message; console.warn('hex piece', I.P.id, e); } }
    if (!I.done && I.P.point) { let ok = false; try { ok = I.P.point.done(I, P); } catch (e) {} if (ok) { I.done = true; HXW.done++; const tot = HXW.plan.inst.filter(q => q.P.point).length; try { lootToast('PLOT CLEARED: ' + I.P.point.text + '  (' + HXW.done + ' / ' + tot + ')', 0x5fffd0); sfxSet('ping', .5, 1.4, 1.6); } catch (e) {} } } }
  HXW.toastT -= dt; if (HXW.toastT <= 0) { HXW.toastT = 1e9; try { const g = HXW.plan.inst.filter(q => q.P.point).map(q => q.P.point.text); lootToast('HEX WORLD: ' + g.length + ' PLOTS TO FIND -- ' + g.slice(0, 2).join(' / ') + (g.length > 2 ? ' ...' : ''), 0x5fffd0); } catch (e) {} } }
function hxUI() { if (HXW.btn) return; const b = document.createElement('button'); b.id = 'hxseed'; b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top) + 8px);left:50%;transform:translateX(-50%);z-index:60;padding:8px 14px;border-radius:12px;border:1px solid #5ff;background:rgba(10,14,30,.72);color:#bff;font:700 13px system-ui;letter-spacing:.06em';
  b.lbl = () => b.textContent = 'NEW SEED  (' + HXW.seed + ')  PLOTS ' + HXW.done + '/' + (HXW.plan ? HXW.plan.inst.filter(q => q.P.point).length : 0); b.lbl(); setInterval(b.lbl, 1500); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hxSeed(0); }); document.body.appendChild(b); HXW.btn = b; }
// the plan as a top-down MAP: the blended ground (sampled), the hex borders faint, the roads, the pieces' names + their goal, her start
function hxMap(px = 900) { const P = HXW.plan; if (!P) return null; const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9; for (const h of P.H) { bx0 = Math.min(bx0, h.c[0]); bx1 = Math.max(bx1, h.c[0]); bz0 = Math.min(bz0, h.c[1]); bz1 = Math.max(bz1, h.c[1]); }
  const mcx = (bx0 + bx1) / 2, mcz = (bz0 + bz1) / 2, span = Math.max(bx1 - bx0, bz1 - bz0) + HXW.R * 2.6, k = px / span, X = x => (x - mcx + span / 2) * k, Z = z => (z - mcz + span / 2) * k;
  g.fillStyle = '#12111a'; g.fillRect(0, 0, px, px); const step = 6;
  for (let a = 0; a < px; a += step) for (let b = 0; b < px; b += step) { const x = mcx - span / 2 + (a + step / 2) / k, z = mcz - span / 2 + (b + step / 2) / k; if (!hxIn(x, z)) continue; const [h, col] = hxGround(x, z, true), l = .8 + h * .06; g.fillStyle = `rgb(${col[0] * 255 * l | 0},${col[1] * 255 * l | 0},${col[2] * 255 * l | 0})`; g.fillRect(a, b, step, step); }
  for (const h of P.H) { g.fillStyle = (HXCAT[h.piece.P.cat] || '#888') + '40'; g.beginPath(); for (let i = 0; i <= 6; i++) { const [x, z] = hxCorner(h.q, h.r, i % 6); if (!i) g.moveTo(X(x), Z(z)); else g.lineTo(X(x), Z(z)); } g.fill(); }   /* the tile TYPE tint (the sheet's code) */
  g.strokeStyle = 'rgba(90,240,255,.85)'; g.lineWidth = 1.6; for (const h of P.H) { g.beginPath(); for (let i = 0; i <= 6; i++) { const [x, z] = hxCorner(h.q, h.r, i % 6); if (!i) g.moveTo(X(x), Z(z)); else g.lineTo(X(x), Z(z)); } g.stroke(); }
  for (const r of P.roads) { for (const [w, col] of [[(r.w + 2 * r.side) * k, '#a9a4bc'], [r.w * k, '#2e2d3a']]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= r.n; i++) { if (!i) g.moveTo(X(r.xs[i]), Z(r.zs[i])); else g.lineTo(X(r.xs[i]), Z(r.zs[i])); } g.stroke(); } }
  for (const [jx, jz] of P.junc) { g.fillStyle = '#2e2d3a'; g.beginPath(); g.arc(X(jx), Z(jz), 9 * k, 0, 6.29); g.fill(); }
  for (const L of P.lots) { const hh = L.box * 1.5 * k; g.fillStyle = L.lvl[1] >= 7 ? '#9d8acb' : '#6f6596'; g.fillRect(X(L.x) - hh, Z(L.z) - hh, hh * 2, hh * 2); }
  const COL = { hq: '#e2c8ff', cityblock: '#c9c2ff', district: '#ffd36a', garden: '#7dff9a', pond: '#6fd0ff', clamclimb: '#ff7ad0', meadow: '#b8d89a', mesa: '#ffc58a', blossom: '#ffa8e0' };
  g.textAlign = 'center'; for (const I of P.inst) { g.fillStyle = COL[I.P.id] || '#fff'; g.font = '700 15px system-ui'; g.fillText(I.P.id.toUpperCase(), X(I.c[0]), Z(I.c[1])); if (I.P.point) { g.font = '11px system-ui'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText(I.P.point.mission + ': ' + I.P.point.text, X(I.c[0]), Z(I.c[1]) + 15); } }
  if (P.start) { g.fillStyle = '#5ff'; g.beginPath(); g.arc(X(P.start.x), Z(P.start.z), 6, 0, 6.29); g.fill(); }
  for (const sh of P.shards || []) { g.fillStyle = '#5ff'; g.save(); g.translate(X(sh.x), Z(sh.z)); g.rotate(.785); g.fillRect(-4, -4, 8, 8); g.restore(); }
  for (const F of P.falls || []) { g.fillStyle = '#e8f8ff'; g.fillRect(X(F.x) - 4, Z(F.z) - 4, 8, 8); }
  { let y = px - 16 - 18 * 6; g.font = '700 13px system-ui'; g.textAlign = 'left'; for (const [k, v] of Object.entries(HXCAT)) { g.fillStyle = v; g.fillRect(14, y - 10, 12, 12); g.fillStyle = '#fff'; g.fillText({ HQ: 'HQ / HUB', COMBAT: 'COMBAT / HIVE', PUZZLE: 'PUZZLE / PLATFORMING', EXPLORE: 'EXPLORATION / BIOME', EVENT: 'EVENT / SPECIAL', LARGE: 'LARGE AREA (multi-hex)' }[k], 32, y); y += 18; } g.fillStyle = '#5ff'; g.fillText('\u25c6 shards (COLLECT)   \u25a0 waterfalls', 14, y); }
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 20px system-ui'; g.fillText('HEX WORLD seed ' + P.seed + ' -- ' + P.N + ' hexes (' + HXW.R + ' m), ' + P.inst.length + ' pieces, ' + P.roads.length + ' roads', 14, 28);
  return c.toDataURL('image/jpeg', .9); }
HXW_READY = true;
setTimeout(() => { if (window.JAX) { window.JAX.HXW = HXW; window.JAX.hxSeed = hxSeed; window.JAX.hxMap = hxMap; window.JAX.hxInfo = hxInfo; window.JAX.hxHideBack = on => { let n = 0; scene.traverse(o => { if (!o.material || o === HXW.sea || o.material === HXW.fmat) return; const U = o.material.uniforms; if (U && (U.uFog || U.uHor)) { o.visible = !on; n++; } }); return n; }; window.JAX.hxPick = (nx, ny) => { const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), camera); const h = rc.intersectObjects(scene.children, true).filter(q => q.object.visible).slice(0, 4); return h.map(q => { let o = q.object, path = []; for (let k = 0; o && k < 4; k++, o = o.parent) path.push((o.name || o.type) + (o.material && o.material.name ? ":" + o.material.name : "")); return [+q.distance.toFixed(0), path.join(" < ")]; }); }; window.JAX.hxFog = (n, f) => { if (scene.fog) { scene.fog.near = n; scene.fog.far = f; } }; window.JAX.hxBuildAll = () => { for (const I of HXW.plan.inst) if (!I.built && I.P.build) { I.built = true; try { I.B = I.P.build(I) || {}; } catch (e) { HXW.err = I.P.id + ': ' + e.message; } } const L = [], seen = new Set(); for (const h of HXW.plan.H) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const cx = Math.round(h.c[0] / CH.size) + a, cz = Math.round(h.c[1] / CH.size) + b, k = cx + ',' + cz; if (seen.has(k) || !hxIn(cx * CH.size, cz * CH.size)) continue; seen.add(k); L.push([cx, cz]); } return L; }; window.JAX.hxFloorAt = (x, z) => { const h = hxFloor(x, z, 99); return h === null ? 0 : h; }; }
  if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), l = () => { let v = 'OFF'; try { v = localStorage.getItem('jax.world') === 'HEX' ? 'HEX' : 'CITY'; } catch (e) {} b.textContent = 'WORLD: ' + v + (v === 'HEX' ? ' (the hex-plot world on the next jack-in)' : ' (the city; HEX = the hex-plot world, next jack-in)'); }; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { const cur = localStorage.getItem('jax.world') === 'HEX'; localStorage.setItem('jax.world', cur ? 'CITY' : 'HEX'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }
  if (!HXW.on) return; const d = document.createElement('div'), l2 = () => { const I = hxInfo(); d.textContent = 'HEX WORLD: ' + (HXW.err ? HXW.err + ' -- ' : '') + (I ? 'seed ' + I.seed + ', ' + I.hexes + ' hexes, ' + Object.entries(I.pieces).map(([k, v]) => k + ' ' + v).join(', ') + ', ' + I.roads + ' roads (' + I.km + ' km), plots ' + I.done + '/' + I.goals + ', plan ' + I.ms + ' ms, ' + I.stat.chunks + ' chunks' : '...'); }; l2(); setInterval(l2, 2000); perfRow('MISC', d); }, 0);
