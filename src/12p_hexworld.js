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
const HXC = { city: [.36, .34, .44], grass: [.2, .42, .22], meadow: [.32, .46, .2], sand: [.62, .56, .42], plate: [.42, .38, .5], moss: [.16, .34, .2] };
// ---- THE PIECE REGISTRY: one row = one piece. hexes: its footprint (axial offsets); tags; near: tag -> weight bonus per neighbouring hex with it;
//      avoid: tags it won't sit next to; rarity (higher = more often); min / max per world; cover: ground colour + height (amp m, bowl m); build(I) on
//      approach -> {}; lots(I) -> block-building lots (cells, built with the chunks); point: { text, done(I, P) }
const HEXP = [
  { id: 'cityblock', hexes: [[0, 0]], tags: ['city'], near: { city: 2, road: 1 }, avoid: ['water'], rarity: 3, min: 1, max: 3, cover: { c: 'city', amp: 0 },
    lots: I => hxCityLots(I), point: { text: 'CLIMB THE TALLEST TOWER', done: (I, P) => I.top && P.pos.y > I.top.y - 1.2 && Math.hypot(P.pos.x - I.top.x, P.pos.z - I.top.z) < 9 } },
  { id: 'district', hexes: [[0, 0], [1, 0], [0, 1]], tags: ['city', 'landmark'], near: { city: 2 }, avoid: ['water'], rarity: 1, max: 1, cover: { c: 'city', amp: 0 },
    lots: I => hxCityLots(I, 1), point: { text: 'CLIMB THE DISTRICT TOWER', done: (I, P) => I.top && P.pos.y > I.top.y - 1.2 && Math.hypot(P.pos.x - I.top.x, P.pos.z - I.top.z) < 9 } },
  { id: 'garden', hexes: [[0, 0]], tags: ['nature'], near: { water: 3, nature: 1 }, avoid: [], rarity: 2, min: 1, max: 2, cover: { c: 'grass', amp: 1.6 },
    build: I => hxGarden(I), point: { text: 'FIND THE SPRING IN THE GARDEN', done: (I, P) => I.spring && Math.hypot(P.pos.x - I.spring[0], P.pos.z - I.spring[1]) < 2.6 } },
  { id: 'pond', hexes: [[0, 0]], tags: ['water', 'nature'], near: { nature: 3 }, avoid: ['hive'], rarity: 2, min: 1, max: 2, cover: { c: 'sand', amp: .4, bowl: 2.4 },
    build: I => hxPond(I), point: { text: 'HOP THE STONES TO THE ISLAND', done: (I, P) => I.isle && Math.hypot(P.pos.x - I.isle[0], P.pos.z - I.isle[1]) < 2.2 && P.pos.y > I.isle[2] - .3 } },
  { id: 'clamclimb', hexes: [[0, 0]], tags: ['hive', 'landmark'], near: { city: 1 }, avoid: ['water'], rarity: 1, min: 1, max: 1, cover: { c: 'plate', amp: 0 },
    build: I => hxClamClimb(I), point: { text: 'SHUT THE CLAMS, CLIMB TO THE LEDGE', done: (I, P) => I.ledge && P.pos.y > I.ledge.max.y - .4 && P.pos.x > I.ledge.min.x - .3 && P.pos.x < I.ledge.max.x + .3 && P.pos.z > I.ledge.min.z - .3 && P.pos.z < I.ledge.max.z + .3 } },
  { id: 'meadow', hexes: [[0, 0]], tags: ['nature', 'filler'], near: { nature: 1 }, avoid: [], rarity: 2, cover: { c: 'meadow', amp: 2.2 }, filler: 1 } ];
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
  const order = H.slice().sort(() => R() - .5);
  for (const P of HEXP.filter(p => p.min).sort(() => R() - .5)) for (let k = 0; k < P.min; k++) { let best = null, bw = 0; for (const h of order) { if (!fits(P, h.q, h.r)) continue; const w = score(P, h.q, h.r) + R() * .5; if (w > bw) { bw = w; best = h; } } if (best) place(P, best.q, best.r); }
  for (const h of order) { if (h.piece) continue; const opts = HEXP.filter(P => fits(P, h.q, h.r) && (P.max == null || (count[P.id] || 0) < P.max)).map(P => [P, score(P, h.q, h.r)]).filter(o => o[1] > 0);
    let t = opts.reduce((s, o) => s + o[1], 0), x = R() * t, pick = null; for (const o of opts) { if ((x -= o[1]) <= 0) { pick = o[0]; break; } } place(pick || HEXP.find(p => p.id === 'meadow'), h.q, h.r); }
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
function hxGround(x, z, wantCol) { const P = HXW.plan, Rr = HXW.R; let ws = 0, h = 0, c0 = 0, c1 = 0, c2 = 0; const [q0, r0] = hxAt(x, z);
  for (let dq = -1; dq <= 1; dq++) for (let dr = -1; dr <= 1; dr++) { if (Math.abs(dq + dr) > 1) continue; const q = q0 + dq, r = r0 + dr, hh = P.hex.get(q + ',' + r), [cx, cz] = hxCtr(q, r), d = Math.hypot(x - cx, z - cz) / Rr;
    let w = Math.max(0, 1.15 - d); w = w * w * w; if (w <= 0) continue; const cv = hh ? hh.piece.P.cover : { c: 'meadow', amp: 0 }, col = HXC[cv.c] || HXC.meadow;
    let hv = 0; if (hh) { const s = hh.piece.seed % 997; if (cv.amp) hv += cv.amp * (.6 * Math.sin(x * .07 + s) * Math.cos(z * .06 - s * .3) + .4 * Math.sin(x * .17 - z * .13 + s * .7)); if (cv.bowl) { const bd = Math.hypot(x - hh.piece.c[0], z - hh.piece.c[1]) / (Rr * .62); hv -= cv.bowl * Math.max(0, 1 - bd * bd); } }
    else hv = -.6;   /* outside the world: it sinks away a little */
    ws += w; h += w * hv; c0 += w * col[0]; c1 += w * col[1]; c2 += w * col[2]; }
  if (ws <= 0) return wantCol ? [0, HXC.meadow] : 0; h /= ws; const rd = hxRoadD(x, z), f = Math.min(1, Math.max(0, (rd - 7) / 9)), fs = f * f * (3 - 2 * f); h *= fs;   /* flat under the road + its sidewalks, easing out over 9 m */
  if (!wantCol) return h; return [h, [c0 / ws, c1 / ws, c2 / ws], fs]; }
function hxIn(x, z) { const P = HXW.plan; if (!P) return false; const [q, r] = hxAt(x, z); if (P.hex.has(q + ',' + r)) return true; for (const [dq, dr] of HXN) if (P.hex.has((q + dq) + ',' + (r + dr))) return true; return false; }
function hxFloor(x, z, y) { if (!HXW.on || !HXW.plan || !hxIn(x, z)) return null; return hxGround(x, z); }
// the ground tile of one chunk: 2 m grid, vertex colours from the blend, the NEON GRID drawn on top in the shader (the calling card)
function hxGroundMat() { if (HXW.gmat) return HXW.gmat; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: .02, map: typeof GTEX !== 'undefined' && GTEX.turf ? GTEX.turf : null });
  m.onBeforeCompile = sh => { sh.uniforms.uGT = typeof GLOWU !== 'undefined' ? GLOWU.uGT : { value: 0 };
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vHW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vHW; uniform float uGT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 g = abs(fract(vHW.xz / 4. + .5) - .5) * 4.; vec2 fw = max(fwidth(vHW.xz), vec2(1e-3)); float l = max(1. - smoothstep(0., fw.x * 1.2, g.x), 1. - smoothstep(0., fw.y * 1.2, g.y));
        float fade = 1. - smoothstep(30., 70., length(vHW.xz - cameraPosition.xz)); totalEmissiveRadiance += vec3(.15, .85, 1.1) * l * .32 * fade * (.85 + .15 * sin(uGT * 1.5)); }`); };
  m.customProgramCacheKey = () => 'hexground1'; m.name = 'hex world ground'; return (HXW.gmat = m); }
function hxGroundTile(x0, z0, cs) { const n = 16, g = new THREE.PlaneGeometry(cs, cs, n, n); g.rotateX(-Math.PI / 2); g.translate(x0 + cs / 2, 0, z0 + cs / 2); const p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3); let any = false;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (hxIn(x, z)) any = true; const [h, c] = hxGround(x, z, true); p.setY(i, h - .03); uv.setXY(i, x / 6, z / 6); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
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
  for (const s of statics) STATIC.push(s); I.isle = [ix, iz, iy]; return { g, statics }; }
function hxClamClimb(I) { const [cx, cz] = I.c, R = hxRng(I.seed), a = R() * 6.28, f = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), r = new THREE.Vector3(f.z, 0, -f.x), g0 = hxGround(cx, cz), h = CLAM.S / 2, st = CLAM.step || 3.2, n = 4;
  const b0 = new THREE.Vector3(cx, g0, cz).addScaledVector(f, -11), clams = [];
  for (let k = 0; k < n; k++) { const top = g0 + 3.4 + k * st, c = b0.clone().addScaledVector(f, 6 + k * 2.8).addScaledVector(r, k % 2 ? 1.3 : -1.3); try { clams.push(clamMake(c.x, top - h, c.z)); } catch (e) { HXW.err = 'clam: ' + e.message; } }
  const lt = g0 + 3.4 + n * st, lc = b0.clone().addScaledVector(f, 6 + n * 2.8 + 2.2), w = 6, d = 3.4, yaw = Math.atan2(f.x, f.z);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, lt - g0, d), new THREE.MeshStandardMaterial({ color: 0x3a3442, roughness: .7, metalness: .3 })); box.position.set(lc.x, g0 + (lt - g0) / 2, lc.z); box.rotation.y = yaw; box.castShadow = box.receiveShadow = true; scene.add(box);
  const ex = Math.abs(f.x) * d / 2 + Math.abs(r.x) * w / 2, ez = Math.abs(f.z) * d / 2 + Math.abs(r.z) * w / 2; I.ledge = { min: new THREE.Vector3(lc.x - ex, g0, lc.z - ez), max: new THREE.Vector3(lc.x + ex, lt, lc.z + ez), m: box, surf: 'metal' }; STATIC.push(I.ledge);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(w, .12, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .6, 1.6), toneMapped: false })); lip.position.set(lc.x, lt + .06, lc.z).addScaledVector(f, -d / 2); lip.rotation.y = yaw; scene.add(lip);
  return { g: box, extra: [lip], statics: [I.ledge], clams }; }
// ---- THE CHUNK BUILD (02 genChunkG hands a world chunk here): its ground tile, road pieces, junction pads, lots -> cells
function* hxChunkG(ch) { const cs = CH.size, x0 = ch.cx * cs - cs / 2, z0 = ch.cz * cs - cs / 2, P = HXW.plan, own = (x, z) => x >= x0 && x < x0 + cs && z >= z0 && z < z0 + cs;
  if (!P) { ch.skip = 1; return ch; } const gt = hxGroundTile(x0, z0, cs); if (!gt) { ch.skip = 1; return ch; } scene.add(gt); ch.decor.push(gt);
  CUR = ch; recording = true;
  const acc = {}; for (const pc of P.pieces) { if (!own(pc.x, pc.z)) continue; const r = pc.r, pts = []; for (let i = pc.i0; i <= pc.i1; i++) pts.push([r.xs[i], r.zs[i]]); if (pts.length < 3) continue; streetGeo({ pts, road: r.w, side: r.side, lampEvery: 22, y: GRID.y }, acc); }
  if (Object.keys(acc).some(k => Array.isArray(acc[k]) && acc[k].length)) for (const m of streetMeshes(acc, 7, ch.cx * cs, ch.cz * cs)) { m.userData.street = 1; scene.add(m); ch.decor.push(m); }
  for (const [jx, jz] of P.junc) { if (!own(jx, jz)) continue; const M = streetMats(7), gj = new THREE.CircleGeometry(9.5, 6); gj.rotateX(-Math.PI / 2); gj.rotateY(Math.PI / 6); gj.translate(jx, GRID.y - .003, jz); const uv = gj.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .2, uv.getY(i)); const m = new THREE.Mesh(gj, M.road); m.receiveShadow = true; scene.add(m); ch.decor.push(m); }   /* a junction pad (plain asphalt: no lane lines) */
  recording = false; CUR = null; yield 1; CUR = ch; recording = true; let nb = 0;
  for (const L of P.lots) { if (!own(L.x, L.z)) continue; const Rb = rng(L.seed & 65535, (L.seed >> 16) & 65535), Pl = megaPlan(L.x, L.z, Rb, { box: L.box, minT: L.minT, maxT: L.maxT, towerP: L.lvl[2], towerUp: [1, L.lvl[1]] });
    for (const [t, hv] of Pl.H) Pl.H.set(t, Math.max(1, Math.min(L.lvl[1], hv + L.lvl[0] - 1))); MEGA.cgHollow = true; let o = null; try { o = megaEmit(Pl); } finally { MEGA.cgHollow = false; }
    if (o && o.top && (!L.I.top || o.top.y > L.I.top.y)) L.I.top = o.top; nb++; if (nb % 2 === 0) { recording = false; CUR = null; yield 1; CUR = ch; recording = true; } }
  recording = false; CUR = null; yield 1;
  { const K = ch.keys, B = CHSTG.faceB; if (CHSTG.live && K.length > B) { for (let i = 0; i < K.length; i += B) { cellFacesKeys(K.slice(i, i + B)); yield 1; } } else cellFacesKeys(K); }
  ch.hx = 1; ch.appear = 0; appearing.push(ch); appearStep(ch, 0); HXW.stat.chunks++; HXW.stat.cells += ch.keys.length; cellsDirty(); return ch; }
// ---- build / NEW SEED / her start / the objective layer
function hxClearPieces() { const P = HXW.plan; if (!P) return; for (const I of P.inst) { const B = I.B; if (!B) continue; for (const o of [B.g, ...(B.extra || [])]) if (o) { scene.remove(o); o.traverse && o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); }
    for (const s of B.statics || []) { const i = STATIC.indexOf(s); if (i >= 0) STATIC.splice(i, 1); } for (const C of B.clams || []) { try { if (C && typeof clamKill === 'function') clamKill(C); else if (C && C.root) { scene.remove(C.root); const i = CLAM.list.indexOf(C); if (i >= 0) CLAM.list.splice(i, 1); } } catch (e) {} } } }
function hxReload() { for (const [k, ch] of [...chunks]) { if (!ch.hx && !(HXW.plan && hxIn(ch.cx * CH.size, ch.cz * CH.size))) continue; try { unloadChunk(ch); } catch (e) { console.warn('hex world unload', e); } chunks.delete(k); } }
function hxBuild(seed) { hxClearPieces(); HXW.plan = null; const P = hxPlan(seed); HXW.seed = seed; HXW.n++; HXW.err = null; HXW.done = 0;
  const pick = P.roads.slice().sort((a, b) => b.n - a.n)[0], i = Math.min(pick.n, 6); let tx = pick.xs[i + 1] - pick.xs[i], tz = pick.zs[i + 1] - pick.zs[i]; const l = Math.hypot(tx, tz) || 1; P.start = { x: pick.xs[i] + tz / l * 2, z: pick.zs[i] - tx / l * 2, yaw: Math.atan2(tx / l, tz / l) }; return P; }
function hxSeed(n) { hxClearPieces(); hxReload(); hxBuild(n > 0 ? n | 0 : 1 + Math.floor(Math.random() * 99991)); hxPlace(player); if (HXW.btn) HXW.btn.lbl(); try { const u = new URL(location.href); u.searchParams.set('seed', HXW.seed); history.replaceState(null, '', u); } catch (e) {} return hxInfo(); }
function hxPlace(P) { const S = HXW.plan && HXW.plan.start; if (!S || !P) return; P.pos.set(S.x, hxGround(S.x, S.z) + .1, S.z); P.vel.set(0, 0, 0); P.yaw = S.yaw; try { camYaw = S.yaw; } catch (e) {} HXW.placed = true; }
function hxInfo() { const P = HXW.plan; if (!P) return null; const by = {}; for (const I of P.inst) by[I.P.id] = (by[I.P.id] || 0) + 1;
  return { seed: P.seed, hexes: P.N, pieces: by, roads: P.roads.length, km: +(P.roads.reduce((a, r) => a + r.L, 0) / 1000).toFixed(2), junctions: P.junc.length, lots: P.lots.length, ms: P.ms, done: P.inst.filter(I => I.done).length, goals: P.inst.filter(I => I.P.point).length, stat: HXW.stat }; }
function hxTick(P, dt) { if (!HXW.on || !P) return; if (!HXW.plan) { try { hxBuild(HXW.seed); hxReload(); hxPlace(P); hxUI(); } catch (e) { HXW.err = String(e && e.message || e); console.warn('hex world', e); } return; }
  if (!HXW.placed || !hxIn(P.pos.x, P.pos.z) && Math.hypot(P.pos.x - HXW.C[0], P.pos.z - HXW.C[1]) > 400) hxPlace(P);   /* (the game's own spawn runs after the first frame) */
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
  g.strokeStyle = 'rgba(120,240,255,.16)'; g.lineWidth = 1; for (const h of P.H) { g.beginPath(); for (let i = 0; i <= 6; i++) { const [x, z] = hxCorner(h.q, h.r, i % 6); if (!i) g.moveTo(X(x), Z(z)); else g.lineTo(X(x), Z(z)); } g.stroke(); }
  for (const r of P.roads) { for (const [w, col] of [[(r.w + 2 * r.side) * k, '#a9a4bc'], [r.w * k, '#2e2d3a']]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= r.n; i++) { if (!i) g.moveTo(X(r.xs[i]), Z(r.zs[i])); else g.lineTo(X(r.xs[i]), Z(r.zs[i])); } g.stroke(); } }
  for (const [jx, jz] of P.junc) { g.fillStyle = '#2e2d3a'; g.beginPath(); g.arc(X(jx), Z(jz), 9 * k, 0, 6.29); g.fill(); }
  for (const L of P.lots) { const hh = L.box * 1.5 * k; g.fillStyle = L.lvl[1] >= 7 ? '#9d8acb' : '#6f6596'; g.fillRect(X(L.x) - hh, Z(L.z) - hh, hh * 2, hh * 2); }
  const COL = { cityblock: '#c9c2ff', district: '#ffd36a', garden: '#7dff9a', pond: '#6fd0ff', clamclimb: '#ff7ad0', meadow: '#b8d89a' };
  g.textAlign = 'center'; for (const I of P.inst) { g.fillStyle = COL[I.P.id] || '#fff'; g.font = '700 15px system-ui'; g.fillText(I.P.id.toUpperCase(), X(I.c[0]), Z(I.c[1])); if (I.P.point) { g.font = '11px system-ui'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(I.P.point.text, X(I.c[0]), Z(I.c[1]) + 15); } }
  if (P.start) { g.fillStyle = '#5ff'; g.beginPath(); g.arc(X(P.start.x), Z(P.start.z), 6, 0, 6.29); g.fill(); }
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 20px system-ui'; g.fillText('HEX WORLD seed ' + P.seed + ' -- ' + P.N + ' hexes (' + HXW.R + ' m), ' + P.inst.length + ' pieces, ' + P.roads.length + ' roads', 14, 28);
  return c.toDataURL('image/jpeg', .9); }
HXW_READY = true;
setTimeout(() => { if (window.JAX) { window.JAX.HXW = HXW; window.JAX.hxSeed = hxSeed; window.JAX.hxMap = hxMap; window.JAX.hxInfo = hxInfo; window.JAX.hxFloorAt = (x, z) => { const h = hxFloor(x, z, 99); return h === null ? 0 : h; }; }
  if (typeof perfRow !== 'function') return;
  { const b = document.createElement('button'), l = () => { let v = 'OFF'; try { v = localStorage.getItem('jax.world') === 'HEX' ? 'HEX' : 'CITY'; } catch (e) {} b.textContent = 'WORLD: ' + v + (v === 'HEX' ? ' (the hex-plot world on the next jack-in)' : ' (the city; HEX = the hex-plot world, next jack-in)'); }; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { const cur = localStorage.getItem('jax.world') === 'HEX'; localStorage.setItem('jax.world', cur ? 'CITY' : 'HEX'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }
  if (!HXW.on) return; const d = document.createElement('div'), l2 = () => { const I = hxInfo(); d.textContent = 'HEX WORLD: ' + (HXW.err ? HXW.err + ' -- ' : '') + (I ? 'seed ' + I.seed + ', ' + I.hexes + ' hexes, ' + Object.entries(I.pieces).map(([k, v]) => k + ' ' + v).join(', ') + ', ' + I.roads + ' roads (' + I.km + ' km), plots ' + I.done + '/' + I.goals + ', plan ' + I.ms + ' ms, ' + I.stat.chunks + ' chunks' : '...'); }; l2(); setInterval(l2, 2000); perfRow('MISC', d); }, 0);
