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
  ring: { at: [7, -149], D: 11, tilt: .05, lean: -.04, pad: .6 }, land: [-2, -156], landYaw: .2,
  bridge: { x: 0, z0: -136, z1: -97.5, gap: [-118, -115], lv: -114, droop: -107, end: -103.5, w: 4 }, rail: [[-8.6, -137], [-18.2, -150.4]], cover: [[-13, -163, 2, 2, 1.5], [-12, -162, 1, 1, 2.5], [-2, -167, 1.5, 3, 1], [9, -162, 2, 2, 2.5], [10, -161, 1, 1, 3.5], [-15, -147, 1.5, 1.5, 1], [13, -159, 1.5, 2, 3], [-9, -142, 2, 1.5, 1.5], [-9, -157, 3, 4, 2], [-7.5, -153, 2, 2.5, 1], [-6.5, -159.5, 1.5, 1.5, 1.5], [-9.5, -150, 1.5, 2, .5], [1, -161, 2.5, 1.5, 1], [2.5, -162.5, 2, 1.5, 2], [-6.5, -145, 2, 1.5, 1], [0, -147.5, 1.5, 2.5, .5], [-.5, -151.5, 1.5, 1.5, 1], [.5, -145, 1.5, 1.5, 1.5], [-1, -144, 1, 1, .5]], haz: [[4, -157.5], [-1, -151.5], [-7, -146.5]], sigil: [-1, -155],
  built: false, placed: false, meshes: [], statics: [], keys: [], gen: null, hold: 0, err: null, n: {} };
const b1Solo = () => B1.on && !(typeof NET !== 'undefined' && NET.on);
function b1In(x, z) { const P = B1.outline; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function b1Seg(x, z, P = B1.outline, closed = true) { let d = 1e9; for (let i = closed ? 0 : 1, j = closed ? P.length - 1 : 0; i < P.length; j = i++) { const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; }
function b1H(a, b, k) { let h = (a * 374761393 + b * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function b1Solid(b, surf = 'stone') { const st = { min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), m: null, surf, b1: 1 }; STATIC.push(st); B1.statics.push(st); return st; }
function b1Add(m) { scene.add(m); B1.meshes.push(m); return m; }
// the SPUTTERING VORTEX: a few broken arcs of the portal's spiral, flickering on and off (shaped, moving light; no glow ball), mostly dark = barely working
/* THE VORTEX (2439 redo, 2440 seamless): drawn with the landing's one unlit material (b1SkyMat kind 8): three layered swirl sheets, seamless + smooth. */
function b1VortexMat() { if (!B1.vU) B1.vU = { uT: { value: 0 } }; return null; }
// (perf, Colin ~15 FPS) LOW (MEMSAFE.low, the phone default): the landing's kit pieces are PLAIN boxes (12 tris, not the kit's chamfered cbox) and its tubes
// (cables, vines, rebar) low-segment (a segment per point, 4 sides); the weeds keep 3 blades, the carved shells skip their crack + chip layer. Same pieces, same colours.
const B1LOW = !!(MEMSAFE && MEMSAFE.low);
function b1Blk(L, F, w, h, d, x, y, z, col, opt = {}) { return conBlk(L, F, w, h, d, x, y, z, col, B1LOW && !opt.glow ? Object.assign({}, opt, { glow: 1e-5 }) : opt); }
function b1Tube(L, pts, r, col, glow = 0) { if (!B1LOW) return conTube(L, pts, r, col, glow); const g0 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(4, pts.length), r, 4, false), g = g0.toNonIndexed(); g0.dispose(); g.deleteAttribute('uv');
  const n = g.attributes.position.count, C = new Float32Array(n * 3), c = new THREE.Color(col).convertSRGBToLinear(); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(n).fill(glow), 1)); g.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(glow ? 1 : .8), 1)); L.push(g); }
// a wall block's style by its height in the column (h = the column's top, T = the floor's): dark foundation at the foot, a yellow course every 4 m, the
// magenta TRIM band just under a full-height top, a yellow cap; a cyan PILLAR strip every 8 m along the wall; bays of tech panels / vertical neon frames
function b1RimFam(j, h, T, pil, bx, bz) { if (j === h - 1) return 'pj3'; if (j < 3) return 'pj5'; if (pil) return 'pj1'; if (j === T - 3 || j === 9) return 'pj2'; if (j % 8 === 6) return 'pj3';
  const r = b1H(bx, bz, 11 + (j >> 3)); return r < .14 ? 'pj8' : r < .28 ? 'pj9' : 'pj0'; }
const b1Put = (i, j, k, fam, sid) => { if (j >= 0) addCell(i, j, k, FAMCOL[fam] ?? 0x5b5162, sid, fam); };
// THE BLOCKS: recorded like a chunk (ORIG: they rebuild), a few thousand a frame, then faced (BLOCK FACES) a batch a frame
function* b1CellsG() { const C = CELL, T = Math.round(B1.top / C), S = B1.sid = { rim: nextSid++, floor: nextSid++, blk: nextSid++, br: nextSid++, pil: nextSid++, gate: nextSid++ };
  for (const s of [S.br, S.blk, S.gate, S.floor]) ANCHSID.add(s);   /* (2439 fix) + the floor: a hit takes its blocks, never the layer */   /* the bridge deck, the cover + crates, the gate: held where they are (a hit takes blocks, the rest stay) */
  const hold = { keys: B1.keys, sids: Object.values(S), statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] }; let n = 0, sv = null;
  const begin = () => { sv = [recording, CUR, CURV.mask]; recording = true; CUR = hold; CURV.mask = null; }, end = () => { recording = sv[0]; CUR = sv[1]; CURV.mask = sv[2]; };
  B1.fl = new Map(); const [rx, rz] = B1.ring.at, padR = 9.2 * B1.ring.pad, core = [], Lx = B1.land[0], Lz = B1.land[1];
  /* (2439 fix, Colin: 'the whole layer turns to rubble at once and never comes back') the solid CORE goes in FIRST: a floor block is anchored only if it sits on a
     static top when it's added -- the core used to be added after them, so the whole floor was one unanchored structure and fell as one */
  for (let k = Math.floor(-174 / C); k < Math.ceil(-135 / C); k++) { const z = (k + .5) * C; let run = null;
    for (let i = Math.floor(-20 / C); i <= Math.ceil(19 / C) + 1; i++) { const x = (i + .5) * C, inn = b1In(x, z), core1 = inn && b1Seg(x, z) >= .5;
      if (core1) { if (!run) run = [i, i]; else run[1] = i; } else if (run) { core.push([run[0] * C, 0, k * C, (run[1] + 1) * C, B1.top - C, (k + 1) * C]); run = null; } }
    if (run) core.push([run[0] * C, 0, k * C, (run[1] + 1) * C, B1.top - C, (k + 1) * C]); }
  for (const b of core) b1Solid(b, 'stone'); B1.core = core; try { const cm = fmMesh(core, 5, [.7, .66, .8]); b1Add(cm); B1.coreM = cm; } catch (e) { B1.err = 'core: ' + e.message; }
  begin();
  /* the TERRACE: every 0.5 m column inside the broken outline. The edge = a wall from the street up (broken: dropped 1-5 m, or a 1 m parapet); inside = ONE
     layer of floor blocks on the solid core (bolted grey, dark slabs, hazard stripes round the pad + at the bridge head, the odd crack) */
  for (let k = Math.floor(-174 / C); k < Math.ceil(-135 / C); k++) { const z = (k + .5) * C; let run = null;
    for (let i = Math.floor(-20 / C); i <= Math.ceil(19 / C); i++) { const x = (i + .5) * C, inn = b1In(x, z), d = inn ? b1Seg(x, z) : 0, rim = inn && d < .5;
      if (!inn) continue;
      const bx = Math.floor(x / 2), bz = Math.floor(z / 2), head = Math.abs(x) < 3 && z > -140, keep = head || Math.hypot(x - Lx, z - Lz) < 5.5 || b1Seg(x, z, B1.rail, false) < 1.2;
      if (rim) { const r = b1H(bx, bz, 5), h = keep ? T : T + (r < .38 ? -(2 + Math.floor(b1H(bx, bz, 6) * 9)) : r > .68 ? 2 : 0), pil = ((i + k) % 12 + 12) % 12 === 0 || ((i - k) % 12 + 12) % 12 === 0;
        for (let j = 0; j < h; j++) b1Put(i, j, k, b1RimFam(j, h, T, pil && h >= T - 2, bx, bz), S.rim); }
      else { const rp = Math.hypot(x - rx, z - rz); if (rp < padR + .1) { b1Put(i, T - 1, k, 'pj5', S.floor);   /* (match pass 5) the ring's PLINTH (the ref's stepped stone base): two tiers of blocks, yellow-capped edges */
          b1Put(i, T, k, rp > padR - .55 ? 'pj3' : 'pj0', S.blk); if (rp < padR - 1.6) b1Put(i, T + 1, k, rp > padR - 2.15 ? 'pj3' : 'pj0', S.blk); n++; continue; }
        if (!keep && b1H(i, k, 8) < .03) continue;   /* a crack: a block gone, the dark core shows */
        const fam = rp < padR + .85 || (head && z > -138.6) ? 'pj10' : b1H(bx, bz, 7) < .3 ? 'pj5' : 'pj0'; b1Put(i, T - 1, k, fam, S.floor); B1.fl.set(i + ',' + k, [key(i, T - 1, k), fam]);
        if (!keep && b1H(bx, bz, 9) < .09 && rp > padR + 2) b1Put(i, T, k, b1H(bx, bz, 10) < .5 ? 'pj3' : 'pj0', S.blk); }   /* a raised slab (a step) */
      if (++n % 1400 === 0) { end(); yield 1; begin(); } }
  }
  end(); yield 1; begin();
  /* the BROKEN BRIDGE: a block deck (two thick) stepping down half a metre at a time (her step-up is .55) to the yard's N lane, a 4 m gap to jump, magenta-trim
     kerbs, ragged ends at the gap; two block piers under it */
  { const Bd = B1.bridge, i0 = Math.round((Bd.x - Bd.w / 2) / C), i1 = Math.round((Bd.x + Bd.w / 2) / C), J = z => z < Bd.droop ? Math.round(B1.top / C) : Math.round(B1.top / C) - Math.round(Math.pow((z - Bd.droop) / (Bd.end - Bd.droop), 1.6) * 6);   /* (2439 fix, Colin: 'the stairs are cheesy') a BROKEN HIGHWAY: level out past the gap, then its snapped end DROOPS (3 m over its last 3.5 m) and stops in the air */
    for (let k = Math.floor(Bd.z0 / C); k < Math.ceil(Bd.end / C); k++) { const z = (k + .5) * C; if (z > Bd.gap[0] && z < Bd.gap[1]) continue; const Jz = J(z), ng = Math.min(Math.abs(z - Bd.gap[0]), Math.abs(z - Bd.gap[1]), Math.abs(z - Bd.end) * 1.3);
      for (let i = i0; i < i1; i++) { if (ng < 1.6 && b1H(i, k, 20) < (1.6 - ng) * .5) continue;   /* the snapped ends: ragged */
        const ed = i === i0 || i === i1 - 1; b1Put(i, Jz - 1, k, ed ? 'pj3' : k % 5 === 0 ? 'pj5' : 'pj0', S.br); b1Put(i, Jz - 2, k, 'pj5', S.br);
        if (ed && b1H(i, k >> 2, 21) > .25) b1Put(i, Jz, k, 'pj2', S.br); }
      if (++n % 60 === 0) { end(); yield 1; begin(); } }
    /* below the snapped end: broken CHUNKS to drop down on (block piles from the street, ragged tops, ~3 m apart: 9.5 -> 6 -> 3 m -> the street) */
    for (const [cx, cz, w, d, h] of [[1.5, -100.5, 3, 3, 9.5], [-2.2, -96.8, 3, 2.5, 6], [1.2, -93, 2.5, 2.5, 3], [-1.2, -102.5, 1.5, 1.5, 7.5]]) { const I0 = Math.round((cx - w / 2) / C), K0 = Math.round((cz - d / 2) / C);
      for (let a = 0; a < Math.round(w / C); a++) for (let b = 0; b < Math.round(d / C); b++) { const hj = Math.round(h / C) - (b1H(a, b, I0 * 3 + 7) < .3 ? 1 : 0) - (b1H(a, b, K0) < .12 ? 1 : 0);
        for (let j = 0; j < hj; j++) b1Put(I0 + a, j, K0 + b, j === hj - 1 ? 'pj3' : j < 3 ? 'pj5' : j % 8 === 6 ? 'pj3' : (a + b) % 5 ? 'pj0' : 'pj6', S.pil); } }
    for (const zc of [-126]) { const kc = Math.round(zc / C), Jp = J(zc) - 2; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) for (let j = 0; j < Jp; j++) b1Put(a, j, kc + b, (a === -2 || a === 1) && (b === -2 || b === 1) ? 'pj1' : j < 3 ? 'pj5' : j % 8 === 6 ? 'pj3' : 'pj0', S.pil); }
  }
  end(); yield 1; begin();
  /* COVER: stepped block piles (dark base, grey body, a yellow course on top), GLOW CRATES (1 m, stacked), a tech CONSOLE by the pad */
  const blk = (x0, z0, w, d, h, top = 'pj3') => { const I0 = Math.round(x0 / C), K0 = Math.round(z0 / C); for (let a = 0; a < Math.round(w / C); a++) for (let b = 0; b < Math.round(d / C); b++) for (let j = 0; j < Math.round(h / C); j++) b1Put(I0 + a, T + j, K0 + b, j === Math.round(h / C) - 1 ? top : j === 0 ? 'pj5' : 'pj0', S.blk); };
  for (const [x, z, w, d, h] of B1.cover) blk(x, z, w, d, h);
  for (const [x, z, s] of [[-16, -157, 0], [-15, -157, 1], [3, -159, 3], [4, -158.5, 0], [15, -153, 1], [15, -152, 2]]) { const I0 = Math.round(x / C), K0 = Math.round(z / C);
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 0; j < 2; j++) b1Put(I0 + a, T + j, K0 + b, 'crate' + s, S.blk); }
  for (const [x, z] of [[-15.5, -157]]) { const I0 = Math.round(x / C), K0 = Math.round(z / C); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 2; j < 4; j++) b1Put(I0 + a, T + j, K0 + b, 'crate2', S.blk); }
  for (let a = 0; a < 3; a++) for (let j = 0; j < 2; j++) b1Put(Math.round(-11.5 / C) + a, T + j, Math.round(-152 / C), 'pj8', S.blk);
  end(); B1.n.cells = B1.keys.length; B1.n.core = core.length;
  /* faced (BLOCK FACES) / culled a batch a frame */
  for (let i = 0; i < B1.keys.length; i += 1500) { const K = B1.keys.slice(i, i + 1500); cellFacesKeys(K); if (!BFACE.on) cullKeys(K); yield 1; }
  try { cellsDirty(); } catch (e) {} try { b1Slabs(); } catch (e) { B1.err = 'slabs: ' + e.message; console.warn('beat1 slabs', e); } }
// THE PAVING (Colin on 2424: "why does the ground look like that?!" -- a waffle of 0.5 m cubes): big cracked stone SLABS laid over the floor blocks, 1x1 / 2x1 /
// 2x2 m on the block grid, WET (a glossy darker top, the sky + neon in it at a grazing look, puddle patches), the odd slab tilted / raised, HAZARD stripes painted
// across a lane of them, the pink triangle SIGIL painted by her landing. One instanced draw. Still breakable: each slab stands on its blocks -- when one of
// them goes (shot, blast, slam) the slab goes (the blocks under it show), and when they rebuild it comes back (b1SlabTick).
function b1SlabTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = (k) => b1H(k, 7, 77);
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,${60 + R(i) * 120 | 0},.5)`; g.fillRect(R(i + 1) * 256, R(i + 2) * 256, 3 + R(i + 3) * 14, 3 + R(i + 4) * 14); }   /* B: grain */
  for (let i = 0; i < 14; i++) { const x = R(i + 50) * 256, y = R(i + 60) * 256, r = 16 + R(i + 70) * 34, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,255,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }   /* G: puddle blobs */
  g.strokeStyle = 'rgb(255,0,0)'; g.lineCap = 'round'; for (let i = 0; i < 18; i++) { let x = R(i + 90) * 256, y = R(i + 110) * 256, a = R(i + 130) * 6.28; g.lineWidth = 1 + R(i + 150) * 1.6; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (R(i * 9 + k + 170) - .5) * 1.4; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }   /* R: cracks */
  const T = new THREE.CanvasTexture(c); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.colorSpace = THREE.NoColorSpace; return T; }
function b1Slabs() { const top = B1.top, fl = B1.fl, U = new Map();
  for (const [ik, [K, fam]] of fl) { const [i, k] = ik.split(',').map(Number), u = Math.floor(i / 2), v = Math.floor(k / 2), q = U.get(u + ',' + v) || { u, v, keys: [], haz: 0 }; q.keys.push(K); if (fam === 'pj10') q.haz = 1; U.set(u + ',' + v, q); }
  const ok = (u, v) => { const q = U.get(u + ',' + v); return q && q.keys.length === 4 && !q.haz && !q.used; }, list = [], H = B1.haz, sg = B1.sigil;
  const lay = (u, v, w, d, kind) => { const keys = []; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const q = U.get((u + a) + ',' + (v + b)); q.used = 1; keys.push(...q.keys); } list.push({ x: u, z: v, w, d, kind, keys, on: true, seed: b1H(u, v, 51) }); };
  if (ok(sg[0], sg[1]) && ok(sg[0] + 1, sg[1]) && ok(sg[0], sg[1] + 1) && ok(sg[0] + 1, sg[1] + 1)) lay(sg[0], sg[1], 2, 2, 3);
  const us = [...U.values()].sort((a, b) => a.v - b.v || a.u - b.u);
  for (const q of us) { if (!ok(q.u, q.v)) continue; const r = b1H(q.u, q.v, 50), sz = r < .38 ? [[2, 2], [2, 1], [1, 2], [1, 1]] : r < .55 ? [[2, 1], [1, 1]] : r < .72 ? [[1, 2], [1, 1]] : [[1, 1]];
    for (const [w, d] of sz) { let all = true; for (let a = 0; a < w && all; a++) for (let b = 0; b < d; b++) if (!ok(q.u + a, q.v + b)) { all = false; break; } if (!all) continue;
      const cx = q.u + w / 2, cz = q.v + d / 2, hz = b1Seg(cx, cz, H, false) < .9, kind = hz ? 1 : b1H(q.u, q.v, 52) < .13 ? 2 : 0; lay(q.u, q.v, w, d, kind); break; } }
  const N = list.length, g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, .5), A = new Float32Array(N * 4);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .05, envMapIntensity: .8 }), TX = b1SlabTex();
  mat.onBeforeCompile = sh => { sh.uniforms.uTex = { value: TX }; sh.uniforms.uNight = MTNU.uNight; sh.uniforms.uT = B1.vU ? B1.vU.uT : { value: 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS; attribute float aDm; varying vec4 vS; varying vec2 vP; varying vec3 vWq; varying float vDm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vS = aS; vDm = aDm; vP = uv * aS.xy; vWq = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uTex; uniform float uNight, uT; varying vec4 vS; varying vec2 vP; varying vec3 vWq; varying float vDm; float sPud = 0., sHaz = 0., sEdge = 1., sCr = 0., sSig = 0.;
float b1Tri(vec2 p) { const float k = 1.7320508; p.x = abs(p.x) - 1.; p.y = p.y + 1. / k; if (p.x + k * p.y > 0.) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.; p.x -= clamp(p.x, -2., 0.); return -length(p) * sign(p.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 P = vP; float w = vS.x, d = vS.y, kd = vS.z, sd = vS.w, e = min(min(P.x, w - P.x), min(P.y, d - P.y));
    vec4 tx = texture2D(uTex, (P + sd * vec2(7.3, 3.1)) * .42), t2 = texture2D(uTex, vWq.xz * .11 + .37);
    vec3 base = mix(vec3(.42, .37, .54), vec3(.29, .25, .38), t2.b * 1.4) * (.82 + .3 * fract(sd * 13.7));
    sCr = smoothstep(.5 - vDm * .4, .9 - vDm * .3, tx.r); { vec2 cq = P - vec2(w, d) * (.35 + .3 * fract(sd * 7.)); float ca = atan(cq.y, cq.x), sh = abs(fract(ca * 1.1 + sd * 3.) - .5); sCr = max(sCr, vDm * (1. - smoothstep(.0, .05, sh)) * smoothstep(1.4, .1, length(cq))); }   /* DAMAGE: more cracks + a shatter star from the hit */ base *= 1. - sCr * .72;
    if (kd > .5 && kd < 1.5) { float st = step(.5, fract((P.x + P.y) * 1.7)), band = step(abs(P.y - d * .5), .3) * step(.12, e); sHaz = band; base = mix(base, mix(vec3(.07, .06, .08), vec3(.9, .62, .12), st) * (1. - sCr * .5) * (.8 + .4 * t2.b), band * .9); }
    sPud = kd > 1.5 && kd < 2.5 ? smoothstep(.3, .6, tx.g) : smoothstep(.75, .9, t2.g) * .7; base = mix(base, base * .42, sPud);
    if (kd > 2.5) { vec2 q = (P - vec2(w, d) * .5) / (min(w, d) * .3); q.y = -q.y; float t = b1Tri(q); sSig = (1. - smoothstep(.03, .09, abs(t + .12))) + .6 * (1. - smoothstep(.02, .06, abs(t + .42))); }
    sEdge = smoothstep(.015, .06, e); base *= mix(.3, 1., sEdge); base += vec3(.05, .045, .07) * smoothstep(.04, .06, e) * (1. - smoothstep(.06, .09, e));   /* the joint + a worn bevel */
    diffuseColor.rgb = base; }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.05, .045, .08), vec3(.13, .05, .13), uNight) * sEdge;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(mix(.34, .62, sCr), .05, sPud) + (1. - sEdge) * .3;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 V = normalize(cameraPosition - vWq); float fr = pow(1. - clamp(V.y, 0., 1.), 2.6);   /* WET: the sky's glow in it at a grazing look, strong in the puddles */
    vec3 sky = mix(vec3(.5, .42, .66), vec3(.8, .14, .62), uNight); float rip = .85 + .15 * sin(vWq.x * 9. + uT * 2.) * sin(vWq.z * 7. - uT * 1.6);
    totalEmissiveRadiance += sky * fr * (.2 + 1.1 * sPud * rip) * sEdge * (1. - sHaz * .5) + vec3(2.6, .3, 2.) * sSig * (.85 + .15 * sin(uT * 2.3)); }`); };
  mat.customProgramCacheKey = () => 'b1slab1';
  const m = new THREE.InstancedMesh(g, mat, N), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  list.forEach((sl, n) => { const tilt = sl.kind === 0 && sl.seed < .07, lift = tilt ? .05 + sl.seed : .012; E.set(tilt ? (b1H(n, 1, 53) - .5) * .12 : 0, 0, tilt ? (b1H(n, 2, 53) - .5) * .12 : 0); Q.setFromEuler(E);
    sl.M = new THREE.Matrix4().compose(V.set(sl.x, top + lift, sl.z), Q, S.set(sl.w, 1, sl.d)); m.setMatrixAt(n, sl.M); A.set([sl.w, sl.d, sl.kind, sl.seed], n * 4); });
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(A, 4)); const DM = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); DM.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aDm', DM); B1.slabDm = DM; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.receiveShadow = true; m.userData.noLook = true;
  b1Add(m); B1.slabM = m; B1.slabs = list; B1.n.slabs = N; try { if (typeof warmObj === 'function') warmObj(m); } catch (e) {} }
const _b1Z = new THREE.Matrix4().makeScale(0, 0, 0);
// (match pass 10) CARVED STONE: a chipped, bevelled stone SHELL over each big cover block + round the ring's plinth (the ref's carved blocks, not a grid of cubes):
// a bevelled body, a split cap of uneven, slightly turned slabs (a chipped corner = one cap piece short), dark cracks down the faces, rubble chips at the foot.
// Still breakable: each shell stands on its blocks -- one of them shot / blasted / slammed out and the shell drops (the blocks under it show), back when they rebuild.
// One draw: kitMat's look + a per-shell visibility uniform (aSh).
function b1ShellMat() { return b1KitMat(); }   /* (2440 crash fix) the shells share the landing's ONE lit material (b1KitMat: aSh = which shell, its visibility) */
function b1Shells() { const top = B1.top, C = CELL, T = Math.round(top / C), L = [], sh = [], ST = [0xb4acc6, 0xa69eb8, 0xc0b8d0, 0x9a92ae], DK = 0x3a3346;
  const tag = (n0, id) => { for (let i = n0; i < L.length; i++) { const g = L[i], n = g.attributes.position.count; g.setAttribute('aSh', new THREE.BufferAttribute(new Float32Array(n).fill(id), 1)); } };
  const keysBox = (x0, z0, w, d, j0, nj) => { const K = [], I0 = Math.round(x0 / C), K0 = Math.round(z0 / C); for (let a = 0; a < Math.round(w / C); a++) for (let b = 0; b < Math.round(d / C); b++) for (let j = 0; j < nj; j++) K.push(key(I0 + a, T + j0 + j, K0 + b)); return K; };
  for (const [x0, z0, w, d, h] of B1.cover) { if (h < .5) continue; const id = sh.length, n0 = L.length, r = q => b1H(x0 * 7 | 0, z0 * 7 | 0, q), F = { x: x0 + w / 2, y: top, z: z0 + d / 2, ry: 0 }, col = ST[(r(1) * 4) | 0];
    b1Blk(L, F, w + .06, h - .1, d + .06, 0, (h - .1) / 2, 0, col, { ch: .12 });
    const sx = w > d, half = (sx ? w : d) / 2; for (const sd of [-1, 1]) { const hh = .14 + r(sd + 3) * .1 - (r(sd + 5) < .3 ? .12 : 0), cw = sx ? half - .02 : w + .02, cd = sx ? d + .02 : half - .02;
      b1Blk(L, F, cw, hh, cd, sx ? sd * half / 2 : 0, h - .1 + hh / 2, sx ? 0 : sd * half / 2, ST[((r(sd + 7) * 4) | 0)], { ch: .07, ry: (r(sd + 9) - .5) * .06 }); }
    if (!B1LOW) for (let q = 0; q < 3; q++) { const fx = r(q + 11) < .5, t = (r(q + 13) - .5) * .8; b1Blk(L, F, fx ? .025 : .03, h * (.4 + r(q + 15) * .4), fx ? .03 : .025, fx ? t * w : (r(q + 17) < .5 ? -1 : 1) * (w / 2 + .035), h * .45, fx ? (r(q + 17) < .5 ? -1 : 1) * (d / 2 + .035) : t * d, DK, { ch: .005 }); }
    if (!B1LOW) for (let q = 0; q < 3; q++) { const a = r(q + 21) * 6.28, s2 = .12 + r(q + 23) * .16; b1Blk(L, { x: F.x + Math.cos(a) * (w / 2 + .25), y: top, z: F.z + Math.sin(a) * (d / 2 + .25), ry: a }, s2, s2 * .7, s2 * 1.2, 0, s2 * .35, 0, col, { ch: .03 }); }
    tag(n0, id); sh.push({ keys: keysBox(x0, z0, w, d, 0, Math.round(h / C)), on: true }); }
  /* the plinth: a ring of carved segment stones per tier, each shell on the blocks under it */
  const [rx, rz] = B1.ring.at, padR = 9.2 * B1.ring.pad;
  for (const [r0, r1, j, hh, n] of [[padR - 1.6, padR, 0, .5, 18], [0, padR - 1.6, 1, .5, 12]]) for (let q = 0; q < n; q++) { const a = (q + .5) / n * 6.283, rm = r0 > 0 ? (r0 + r1) / 2 : r1 * .62, dep = r0 > 0 ? r1 - r0 : r1 * .76, ch2 = 2 * (r0 > 0 ? r1 : r1 * .95) * Math.sin(Math.PI / n) * 1.04;
    const id = sh.length, n0 = L.length, F = { x: rx + Math.sin(a) * rm, y: top + j * .5, z: rz + Math.cos(a) * rm, ry: a }, hv = hh + .04 + b1H(q, j, 81) * .07 - (b1H(q, j, 82) < .2 ? .08 : 0);
    b1Blk(L, F, ch2, hv, dep, 0, hv / 2, 0, ST[(b1H(q, j, 83) * 4) | 0], { ch: .08 }); if (b1H(q, j, 84) < .5) b1Blk(L, F, .03, hv * .6, .025, (b1H(q, j, 85) - .5) * ch2 * .6, hv * .45, dep / 2 + .02, DK, { ch: .005 });
    tag(n0, id); const K = []; for (const [i, k] of [[0, 0], [.5, 0], [-.5, 0]]) { const px = F.x + Math.cos(a) * i * ch2 * .5, pz = F.z - Math.sin(a) * i * ch2 * .5; K.push(key(Math.floor(px / C), T + j, Math.floor(pz / C))); } sh.push({ keys: K, on: true }); }
  if (sh.length > 94) sh.length = 94; for (const q of L) { const n = q.attributes.position.count; q.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 2).fill(1e4), 2)); } const g = mergeGeometries(L); for (const q of L) q.dispose(); g.computeBoundingSphere();
  B1.shellG = g; b1ShellMat(); B1.shells = sh;   /* (lean pass) the shells merge into the kit's one draw (b1Kit) */ B1.n.shells = sh.length; B1.n.shellTris = g.attributes.position.count / 3 | 0; }
function b1ShellTick() { if (!B1.shells || !B1.shVis) return; const V = B1.shVis.value; for (let i = 0; i < B1.shells.length; i++) { const S = B1.shells[i]; let on = true; for (const K of S.keys) if (!cells.has(K)) { on = false; break; } V[i] = on ? 1 : 0; } }
/* (2439 fix, Colin) BEAT 1 SLABS: DAMAGE (default) -- a slab reacts on its own and never fully goes: blocks lost under it CRACK it (a shatter star + more cracks),
   more of them TIP it crooked toward the hole and SINK it; only a big blast (60 %+ of its blocks gone) breaks it to rubble (hidden: the broken blocks show).
   It always comes back with its blocks. BREAK = the 2425 behaviour (any block lost: the slab goes). Perf MISC row. */
const B1SL = { mode: (() => { try { return localStorage.getItem('jax.b1slabs') === 'BREAK' ? 'BREAK' : 'DAMAGE'; } catch (e) { return 'DAMAGE'; } })() };
const _b1M = new THREE.Matrix4(), _b1Q = new THREE.Quaternion(), _b1E = new THREE.Euler(), _b1T = new THREE.Matrix4();
function b1SlabTick() { const m = B1.slabM; if (!m) return; let ch = 0, dc = 0; const DM = B1.slabDm, C = CELL;
  for (let n = 0; n < B1.slabs.length; n++) { const sl = B1.slabs[n]; let miss = 0, mx = 0, mz = 0; for (const K of sl.keys) if (!cells.has(K)) { miss++; const c = ORIG.get(K); if (c) { mx += (c.i + .5) * C - (sl.x + sl.w / 2); mz += (c.k + .5) * C - (sl.z + sl.d / 2); } }
    const st = B1SL.mode === 'BREAK' ? (miss ? -1 : 0) : (miss === 0 ? 0 : miss / sl.keys.length >= .6 ? -1 : miss); if (st === sl.st) continue; sl.st = st; ch = 1;
    if (st === 0) { m.setMatrixAt(n, sl.M); DM.setX(n, 0); } else if (st < 0) { m.setMatrixAt(n, _b1Z); DM.setX(n, 0); }
    else { const f = Math.min(1, miss / (sl.keys.length * .6)), L = Math.hypot(mx, mz) || 1, k = .05 + .2 * f;   /* tipped toward the hole + sunk, about its own middle */
      _b1E.set(mz / L * k, 0, -mx / L * k); _b1Q.setFromEuler(_b1E); _b1T.makeTranslation(-sl.w / 2, 0, -sl.d / 2); _b1M.makeRotationFromQuaternion(_b1Q).multiply(_b1T);
      _b1M.premultiply(new THREE.Matrix4().makeTranslation(sl.x + sl.w / 2, B1.top + .012 - .04 - .22 * f, sl.z + sl.d / 2)); _b1M.multiply(new THREE.Matrix4().makeScale(sl.w, 1, sl.d)); m.setMatrixAt(n, _b1M); DM.setX(n, .4 + .6 * f); }
    dc = 1; }
  if (ch) m.instanceMatrix.needsUpdate = true; if (dc) DM.needsUpdate = true; }
// THE FAR SKYLINE LANDMARKS from her terrace (his ref: the PINK MOON over the city + the HALO TOWER): the backdrop's own pieces (00c cybTower / cybMat / cybLights:
// the skyline tower kit) + a cyan HALO ring round it + the moon disc; in a group that follows the camera like the backdrop layers, shown only near the terrace.
// (2440 crash fix, Colin's iPhone: OVER BUDGET, progs 366 / 250) ONE material for every unlit piece of the landing -- the far towers, the moon, the halo, the
// horizon glow, the cloud cards, the signs, the void mist, the haze veil and the portal vortex: ONE shader program (was ~12). Each geometry carries aK (its
// kind) + aS (a per-kind parameter: a tower's glow role, a vortex layer); premultiplied blending does both the glowing (alpha 0 = additive) and the soft
// (alpha) pieces. The cloud cards read the backdrop's OWN cloud texture (00c cldU.uMap: no second copy); the signs one 256 x 128 canvas.
const B1SKY = { M: null };
function b1SkyMat() { if (B1SKY.M) return B1SKY.M; if (!B1.vU) B1.vU = { uT: { value: 0 } };
  const C = document.createElement('canvas'); C.width = 256; C.height = 128; const g = C.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 46px monospace'; g.fillStyle = '#7ff4ff'; g.shadowColor = '#3fe8ff'; g.shadowBlur = 9; g.fillText('H-07', 64, 35); g.fillText('K-12', 192, 35);
  g.lineWidth = 6; g.strokeStyle = '#7ff4ff'; g.beginPath(); g.moveTo(35, 75); g.lineTo(93, 75); g.lineTo(64, 122); g.closePath(); g.stroke(); g.strokeStyle = '#ff6ae0'; g.shadowColor = '#ff3ad2'; g.beginPath(); g.moveTo(163, 75); g.lineTo(221, 75); g.lineTo(192, 122); g.closePath(); g.stroke();
  const T = new THREE.CanvasTexture(C); T.generateMipmaps = false; T.minFilter = THREE.LinearFilter;
  const cld = (typeof cldU !== 'undefined' && cldU.uMap) ? cldU.uMap : { value: null };
  return (B1SKY.M = new THREE.ShaderMaterial({ uniforms: { uT: B1.vU.uT, uNight: MTNU.uNight, uCld: cld, uSgn: { value: T } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute float aK, aS; varying float vK, vS; varying vec2 vU; varying vec3 vW; void main() { vK = aK; vS = aS; vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uNight; uniform sampler2D uCld, uSgn; varying float vK, vS; varying vec2 vU; varying vec3 vW;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p) { return n(p) * .55 + n(p * 2.03 + 3.1) * .3 + n(p * 4.1 - 1.7) * .15; }
      void main() { vec3 c = vec3(0.); float a = 1.; bool add = false;
        if (vK < .5) {   /* 0 TOWER: dark violet, hazed toward its foot, its seams / collars lit */
          float hz = clamp((vW.y + 14.) / 150., 0., 1.); c = mix(mix(vec3(.3, .22, .38), vec3(.07, .05, .13), uNight), mix(vec3(.62, .5, .7), vec3(.36, .13, .38), uNight), .3 + (1. - hz) * .5);
          if (vS > .5) c += (vS > 1.5 ? vec3(1.6, .4, 1.4) : vec3(.3, 1.5, 1.8)) * (.35 + .9 * uNight);
        } else if (vK < 1.5) {   /* 1 MOON: pink, soft craters */
          vec2 q = vU * 2. - 1.; float r = length(q); if (r > 1.) discard; float cr = 0.; for (int i = 0; i < 7; i++) { vec2 cc = vec2(h(vec2(float(i), 1.)), h(vec2(float(i), 2.))) * 1.4 - .7; cr += smoothstep(.22, .0, length(q - cc) - h(vec2(float(i), 3.)) * .12) * .25; }
          c = mix(vec3(1.25, .45, .85), vec3(.85, .25, .6), cr + r * r * .35) * (1. - .25 * pow(r, 6.)); a = 1. - smoothstep(.97, 1., r);
        } else if (vK < 2.5) { c = vec3(.25, 1.6, 2.) * (.6 + .4 * pow(.5 + .5 * sin(vU.x * 6.2832 * 5. - uT * .9), 4.)); add = true;   /* 2 HALO */
        } else if (vK < 3.5) { float g = pow(1. - smoothstep(.05, .85, vU.y), 1.6) * smoothstep(0., .08, vU.y); c = mix(vec3(.35, .2, .4), vec3(.62, .12, .5), uNight) * g; add = true;   /* 3 HORIZON GLOW */
        } else if (vK < 4.5) { vec4 t = texture2D(uCld, vU); gl_FragColor = vec4(t.rgb * mix(vec3(1.1, .9, 1.1), vec3(1.25, .6, 1.05), uNight) * .92, t.a * .92); return;   /* 4 CLOUD (premultiplied atlas) */
        } else if (vK < 5.5) { c = texture2D(uSgn, vU).rgb * 1.6 * (.92 + .08 * sin(uT * 9. + vU.x * 5.)); add = true;   /* 5 SIGN */
        } else if (vK < 6.5) {   /* 6 MIST over the void */
          vec2 p = vW.xz * .035 + vec2(uT * .02, uT * .013); float f = fb(p); float r = length(vW.xz - vec2(0., -152.));
          a = smoothstep(.3, .85, f) * smoothstep(14., 40., r) * (1. - smoothstep(150., 205., r)) * .55; c = mix(vec3(.75, .6, .85), vec3(.62, .18, .62), uNight);
        } else if (vK < 7.5) {   /* 7 HAZE VEIL (round the terrace; angle-periodic noise: no seam) */
          vec2 d = normalize(vW.xz - vec2(0., -152.)); float nz = n(d * 9. + vec2(uT * .03, vW.y * .06)) * .6 + n(d * 23. + vec2(-uT * .05, vW.y * .15)) * .4;
          a = pow(1. - smoothstep(-2., 48., vW.y + nz * 8.), 1.4) * .82; c = mix(vec3(.78, .62, .9), vec3(.5, .16, .54), uNight) * (.9 + .2 * nz);
        } else {   /* 8 VORTEX layer vS: seamless -- every noise coordinate is periodic in the angle (cos / sin), time only ever grows, the sputter is smooth */
          vec2 q0 = vU * 2. - 1.; float r = length(q0); if (r > 1.) discard; float an = atan(q0.y, q0.x), L = vS, dir = mod(L, 2.) > .5 ? -1. : 1., sp = uT * (.55 + L * .3) * dir;
          float aw = an + (1. - r) * (3.2 + L) * dir - sp; vec2 q = vec2(cos(aw), sin(aw)) * (r * 2.6 + .4) + L * 5.3;
          float f = fb(q + vec2(uT * .15, -uT * .1)), arms = smoothstep(.42, .78, f) * (.6 + .4 * fb(q * 2.2 - uT * .3));
          vec2 ring = vec2(cos(an), sin(an)); float eye = smoothstep(.08, .45, r), feather = 1. - smoothstep(.7, 1., r);
          float rim = smoothstep(.78, .93, r) * (1. - smoothstep(.93, 1., r)) * (.5 + .5 * fb(ring * 3. + vec2(uT * .4, L)));
          float sput = (.62 + .38 * smoothstep(.25, .75, n(vec2(uT * 2.2, L * 7.)))) * (.55 + .45 * smoothstep(.3, .7, n(ring * 1.6 + vec2(uT * .7, L * 3.))));
          vec3 col = mix(vec3(.2, 1.7, 2.2), vec3(2.2, .3, 1.7), smoothstep(.15, .85, r + (f - .5) * .5));
          c = col * (arms * eye * feather * .85 + rim * .5) * sput * (.75 - L * .15); add = true; }
        gl_FragColor = add ? vec4(c, 0.) : vec4(c * a, a); }` })); }
function b1SkyGeo(g, k, sv = 0) { if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1));
  if (!g.attributes.aS) g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(sv), 1)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; }
function b1Sky() { const G = new THREE.Group(), L = []; let sd = 9; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, bear = .1, dist = 265, H = 150, M = b1SkyMat(), BK = [], put = (g, k, ro, par = G, sv = 0) => { if (par !== G) { const m = new THREE.Mesh(b1SkyGeo(g, k, sv), M); m.frustumCulled = false; m.renderOrder = ro; par.add(m); return m; } const o = new THREE.Object3D(); BK.push([ro, g, k, sv, o]); return o; };   /* (lean pass) the camera-group pieces are BAKED + merged into one draw, in their old draw order (no depth write: the order is the look) */
  cybTower(L, R, bear, dist, H, 20, []); cybTower(L, R, bear + .1, dist + 25, H * .62, 16, []); cybTower(L, R, bear - .13, dist + 10, H * .5, 18, []);   /* the backdrop's tower kit, drawn with the one material (no aircraft-light points) */
  put(mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)), 0, -3);
  const x = Math.sin(bear) * dist, z = Math.cos(bear) * dist, halo = put(new THREE.TorusGeometry(34, 1.1, 6, 96), 2, -2.9); halo.position.set(x, H * .62, z); halo.rotation.x = Math.PI / 2 - .12;
  const mb = bear + .2, md = 285, moon = put(new THREE.CircleGeometry(34, 48), 1, -4); moon.position.set(Math.sin(mb) * md, 84, Math.cos(mb) * md); moon.lookAt(0, 20, 0);
  const glow = put(new THREE.CylinderGeometry(345, 345, 190, 48, 1, true), 3, -4.5); glow.position.y = 70;
  for (const [rect, bear2, dist2, y, w] of [['B1', .45, 300, 75, 150], ['B2', -.15, 310, 60, 170], ['B3', .9, 290, 90, 130], ['M2', .2, 280, 125, 70], ['M1', -.45, 290, 110, 60], ['B1', 1.4, 300, 70, 140], ['B2', -.8, 300, 65, 150]]) {
    const Rr = CLD.R[rect], Wd = CLD.W, Hh = CLD.H, g = new THREE.PlaneGeometry(w, w * (Rr[3] - Rr[1]) / (Rr[2] - Rr[0])), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Rr[0] + uv.getX(i) * (Rr[2] - Rr[0])) / Wd, 1 - (Rr[1] + (1 - uv.getY(i)) * (Rr[3] - Rr[1])) / Hh);
    const m = put(g, 4, -3.5); m.position.set(Math.sin(bear2) * dist2, y, Math.cos(bear2) * dist2); m.lookAt(0, y, 0); }
  for (const [u0, v0, b2, d2, y, w] of [[0, .5, .02, 250, 62, 26], [.5, .5, .22, 262, 48, 22], [0, 0, -.05, 245, 34, 16], [.5, 0, .3, 270, 70, 14]]) { const q = new THREE.PlaneGeometry(w, w * .5), uv = q.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * .5, v0 + uv.getY(i) * .5); const m = put(q, 5, -2.8); m.position.set(Math.sin(b2) * d2, y, Math.cos(b2) * d2); m.lookAt(0, y, 0); }
  BK.sort((a, b) => a[0] - b[0]); const parts = BK.map(([ro, g, k, sv, o]) => { o.updateMatrix(); const q = b1SkyGeo(g, k, sv); q.applyMatrix4(o.matrix); for (const key of Object.keys(q.attributes)) if (!['position', 'uv', 'aK', 'aS'].includes(key)) q.deleteAttribute(key); return q; });
  { const one = new THREE.Mesh(mergeGeometries(parts), M); parts.forEach(q => q.dispose()); one.frustumCulled = false; one.renderOrder = -4; G.add(one); B1.n.skyDraws = 1; }
  scene.add(G); B1.sky = G;
  const mist = put(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), 6, 3, scene); mist.position.set(0, 7, -152); B1.mist = mist;
  const veil = put(new THREE.CylinderGeometry(55, 55, 70, 64, 1, true), 7, 2, scene); veil.position.set(0, 21, -152); B1.veil = veil; }
// NOTHING FLOATS (2439 fix): a 96 x 96 drop map over the terrace floor (0.5 m texels, x -24..24, z -176..-128): 0 = its floor block is there, 1 = gone. The kit's
// pieces read it at their foot (aB) and sink .5 m onto the core when their block goes (a quick fall + settle), back up when it rebuilds. The cases' colliders follow.
const B1DR = { N: 96, x0: -24, z0: -176 };
function b1DropTex() { if (B1DR.tex) return B1DR.tex; B1DR.data = new Uint8Array(B1DR.N * B1DR.N * 4); B1DR.cur = new Float32Array(B1DR.N * B1DR.N); const t = new THREE.DataTexture(B1DR.data, B1DR.N, B1DR.N, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return (B1DR.tex = t); }
/* (2440 crash fix) the landing's ONE lit material: the kit pieces, the carved stone shells, the ring's vines -- one program (was three). Vertex colour + aG glow +
   aAO shade; aB = the floor spot it stands on (NOTHING FLOATS: the drop map lowers it); aSh = which carved shell it belongs to (0..93: shown while that
   shell's blocks stand; 95 = always) + the stone's soft self-lift for the shells. */
function b1KitMat() { if (B1.kitM) return B1.kitM; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: 0, envMapIntensity: .55 }), T = b1DropTex(), V = B1.shVis = { value: new Array(96).fill(1) };
  m.onBeforeCompile = s => { s.uniforms.uGK = { value: 2.2 }; s.uniforms.uDrop = { value: T }; s.uniforms.uVis = V;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; attribute float aAO; attribute vec2 aB; attribute float aSh; uniform sampler2D uDrop; uniform float uVis[96]; varying float vG; varying float vAO; varying float vSh;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vG = aG; vAO = aAO; vSh = aSh; { vec2 dq = (aB - vec2(-24., -176.)) / 48.; if (aB.x < 9000. && dq.x > 0. && dq.x < 1. && dq.y > 0. && dq.y < 1.) transformed.y -= texture2D(uDrop, dq).r * .5; } if (uVis[int(aSh + .5)] < .5) transformed = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGK; varying float vG; varying float vAO; varying float vSh;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vAO * (1. - vG * .75);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  totalEmissiveRadiance += vColor.rgb * vG * uGK + (vSh < 94.5 ? diffuseColor.rgb * vec3(.2, .13, .24) : vec3(0.));'); };
  m.customProgramCacheKey = () => 'b1kit2'; return (B1.kitM = m); }
function b1DropTick(dt) { if (!B1.fl || !B1DR.tex) return; const N = B1DR.N, D = B1DR.data, Cu = B1DR.cur; let ch = false;
  if (!B1DR.idx) { B1DR.idx = []; for (const [ik, [K]] of B1.fl) { const [i, k] = ik.split(',').map(Number), ix = i + 48, iz = k + 352; if (ix >= 0 && ix < N && iz >= 0 && iz < N) B1DR.idx.push([iz * N + ix, K]); } }
  for (const [p, K] of B1DR.idx) { const tg = cells.has(K) ? 0 : 1, c = Cu[p]; if (c === tg) continue; const nv = tg > c ? Math.min(1, c + dt * 7) : Math.max(0, c - dt * 3); Cu[p] = nv; const b = Math.round(nv * 255); if (D[p * 4] !== b) { D[p * 4] = b; ch = true; } }
  if (ch) B1DR.tex.needsUpdate = true;
  for (const d of B1.drops || []) { const ix = Math.floor(d.x / CELL) + 48, iz = Math.floor(d.z / CELL) + 352, v = ix >= 0 && ix < N && iz >= 0 && iz < N ? Cu[iz * N + ix] * .5 : 0; d.st.min.y = d.y0 - v; d.st.max.y = d.y0 + .9 - v; } }
// THE KIT PIECES (hub kit, one draw): the PAD under the ring + its CABLES (kitPad / kitCables, through conMerge = the hub's dark palette), the sigil BANNERS,
// CUBE LAMPS (pink / cyan) round the edge, the RAILING along the NW edge, a cyan lane line from her landing to the pad. Lights: the night-light pool.
function b1Kit() { const top = B1.top, [rx, rz] = B1.ring.at, s = B1.ring.pad, padR = 9.2 * s, L = [];
  /* (2439 fix: NOTHING FLOATS) each piece is tagged with the floor spot it stands on (aB); b1DropTick lowers it onto the core when the blocks there go, and back up
     when they rebuild. aB (1e4) = held (on a block / the rim / the bridge). Untagged pieces (the cables, lane lines) follow the floor under each vertex. */
  const anch = (n0, x, z) => { for (let i = n0; i < L.length; i++) { const g = L[i], n = g.attributes.position.count, A = new Float32Array(n * 2); for (let v = 0; v < n; v++) { A[v * 2] = x; A[v * 2 + 1] = z; } g.setAttribute('aB', new THREE.BufferAttribute(A, 2)); } };
  const PKc = 0xff3ad2, CYc = 0x3fe8ff, DK = 0x2a2633, DK2 = 0x3a3044;
  /* BANNERS: a dark pole + crossbar, a torn magenta banner (strips of uneven length), the triangle SIGIL in neon on it */
  for (const [x, z, fy] of [[-16.5, -160], [-9, -169], [11, -166.5], [15.5, -156], [-9.6, -146.2, 1]]) { const F = { x, y: top, z, ry: fy ? Math.atan2(B1.land[0] - x, B1.land[1] - z) : Math.atan2(rx - 3 - x, rz - z) }, n0 = L.length;
    b1Blk(L, F, .18, 6.4, .18, -1.2, 3.2, -.1, DK); b1Blk(L, F, 2.8, .14, .14, -.1, 6.25, -.06, DK2); b1Blk(L, F, .3, .3, .3, -1.2, 6.5, -.1, 0xd9a01e);
    for (let q = 0; q < 7; q++) { const ln = 3.2 + b1H(x * 7, q, 31) * 1.2 - (q === 1 || q === 4 ? .9 : q === 6 ? 1.4 : 0); b1Blk(L, F, .32, ln, .03, -1.04 + q * .32, 6.18 - ln / 2, 0, q % 2 ? 0xb0306e : 0xc23a7c, { ch: .005 }); }
    conSigil(L, F, -.08, 4.75, .03, 1.25, 0xfff0fa, 1.6); conGlow(L, F, 2.3, .05, .05, -.08, 6.12, .03, PKc, 1.8); anch(n0, x - Math.cos(F.ry) * 1.2, z + Math.sin(F.ry) * 1.2); }
  /* CUBE LAMPS: a short dark post, a glowing cube; alternating pink / cyan, every few metres round the edge (1 m in) */
  const lamps = []; { const P = B1.outline; for (let e = 0; e < P.length; e++) { const [ax, az] = P[e], [bx, bz] = P[(e + 1) % P.length], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, m = Math.max(1, Math.floor(len / 7));
      for (let q = 0; q < m; q++) { const t = (q + .5) / m; let x = ax + (bx - ax) * t, z = az + (bz - az) * t; const inx = b1In(x + nx * 1.1, z + nz * 1.1) ? 1.1 : -1.1; x += nx * inx; z += nz * inx;
        if (Math.abs(x) < 3.5 && z > -140) continue; lamps.push([x, z, lamps.length % 2 ? CYc : PKc]); } } }
  lamps.push([-5.6, -150.5, PKc], [-4.6, -141.5, PKc], [1.6, -142.5, CYc]);
  for (const [x, z, c] of lamps) { const F = { x, y: top, z, ry: 0 }, n0 = L.length; b1Blk(L, F, .16, .8, .16, 0, .4, 0, DK); b1Blk(L, F, .7, .08, .7, 0, .82, 0, DK2); conGlow(L, F, .58, .58, .58, 0, 1.15, 0, c, 2.6); b1Blk(L, F, .7, .07, .7, 0, 1.48, 0, DK2); anch(n0, x, z);
    LAMPS.push({ g: null, pos: new THREE.Vector3(x, top + 1.2, z), col: c === PKc ? 0xff4fd8 : 0x40e8ff, k: NL.lampI * .8, ph: b1H(x, z, 3) * 9, b1: 1 }); }
  B1.n.lamps = lamps.length;
  /* the RAILING along the NW edge (posts every 1.5 m, two rails, a cyan strip on the top rail) + a low collider per post */
  { const [[ax, az], [bx, bz]] = B1.rail, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), F = { x: (ax + bx) / 2, y: top, z: (az + bz) / 2, ry };
    for (const y of [.55, 1.05]) b1Blk(L, F, .07, .07, len, 0, y, 0, 0x4a4256); conGlow(L, F, .03, .03, len, 0, 1.1, 0, CYc, 1.4);
    for (let q = 0; q <= Math.floor(len / 1.5); q++) { const t = q * 1.5 / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t; for (let h = 0; h < 6; h++) b1Blk(L, { x, y: top, z, ry }, .13, .19, .13, 0, .095 + h * .19, 0, h % 2 ? 0x1a1820 : 0xe0a81e, { ch: .01 }); b1Solid([x - .2, top, z - .2, x + .2, top + 1.1, z + .2], 'metal'); } }
  /* a torn pink CLOTH draped over the crates on her left (top + hanging sides, a white sigil on its front) */
  { const n0c = L.length; const F = { x: 4, y: top, z: -158.5, ry: Math.atan2(B1.land[0] - 4, B1.land[1] + 158.5) }; b1Blk(L, F, 2.3, .04, 1.4, 0, 1.03, 0, 0xb0306e, { ch: .01 });
    for (let q = 0; q < 6; q++) { const ln = .55 + b1H(q, 1, 71) * .4; b1Blk(L, F, .38, ln, .03, -.95 + q * .38, 1.03 - ln / 2, .72, q % 2 ? 0xa82c68 : 0xc23a7c, { ch: .005, rx: -.08 }); }
    conSigil(L, F, 0, .78, .76, .42, 0xfff0fa, 1.4); anch(n0c, 1e4, 1e4); }
  /* the BRIDGE's span: a railing each side (hazard posts, two rails, a cyan strip) + cube lamps on the kerbs, out to the gap; lamps down the stair */
  { const Bd = B1.bridge; for (const sx of [-1, 1]) { const x = Bd.x + sx * (Bd.w / 2 - .25); for (const [za, zb] of [[Bd.z0 + .3, Bd.gap[0] - 1.6], [Bd.gap[1] + 1.6, Bd.droop - .3]]) { const len = zb - za, F = { x, y: top + .5, z: (za + zb) / 2, ry: 0 };
        for (const y of [.5, .95]) b1Blk(L, F, .07, .07, len, 0, y, 0, 0x4a4256); conGlow(L, F, .03, .03, len, 0, 1.0, 0, CYc, 1.4);
        for (let q = 0; q <= Math.floor(len / 2); q++) for (let h = 0; h < 5; h++) b1Blk(L, { x, y: top + .5, z: za + q * 2, ry: 0 }, .12, .2, .12, 0, .1 + h * .2, 0, h % 2 ? 0x1a1820 : 0xe0a81e, { ch: .01 }); }
      for (let z = Bd.z0 + 3; z < Bd.gap[0] - 1; z += 6) { const c = ((z | 0) & 2) ? CYc : PKc, F = { x: Bd.x + sx * (Bd.w / 2 - .25), y: top + .5, z, ry: 0 }; conGlow(L, F, .4, .4, .4, 0, .2, 0, c, 2.4); LAMPS.push({ g: null, pos: new THREE.Vector3(F.x, top + 1, z), col: c === PKc ? 0xff4fd8 : 0x40e8ff, k: NL.lampI * .6, ph: z, b1: 1 }); } } }
  /* the BROKEN HIGHWAY's end: REBAR bent out + down off the snapped deck, a SLAB hanging from it at a steep angle; yellow lane dashes along the road (held) */
  { const Bd = B1.bridge, n0h = L.length, ze = Bd.end, ye = top - 3; for (let q = 0; q < 9; q++) { const x = -1.7 + q * .42, ln = .8 + b1H(q, 3, 95) * 1.6, P = [];
      for (let t = 0; t <= 6; t++) { const u = t / 6; P.push(new THREE.Vector3(x + (b1H(q, 4, 95) - .5) * .4 * u, ye - .3 - ln * u * u * 1.1, ze + .05 + ln * u * (1 - u * .6))); } b1Tube(L, P, .025, 0x4a3a30); }
    b1Blk(L, { x: .3, y: ye - 2.2, z: ze + .9, ry: .15 }, 2.6, .4, 1.8, 0, 0, 0, 0x5e566c, { ch: .06, rx: 1.05, rz: .12 });
    for (let z = Bd.z0 + 1; z < Bd.droop; z += 3) if (z < Bd.gap[0] - .5 || z > Bd.gap[1] + .5) b1Blk(L, { x: Bd.x, y: top, z: z + .75, ry: 0 }, .14, .02, 1.5, 0, .012, 0, 0xd9a01e, { ch: .005 });
    anch(n0h, 1e4, 1e4); }
  /* TECH CASES: dark cases, yellow lid edges, a CYAN glow panel + status lights on the front (a collider each) */
  for (const [x, z, ry, yo = 0] of [[-16.6, -153.6, 1.4], [12.3, -142.6, 2.6], [-4, -169.2, .1], [15.1, -160, -1.6], [-13.8, -166.5, .5], [5.9, -160.6, -2.6], [5.7, -160.5, -2.75, .94], [7.4, -159.4, -2.2]]) { const F = { x, y: top + yo, z, ry }, n0 = L.length;   /* (match pass 7) + a stack in her left foreground, like the ref's */
    b1Blk(L, F, 1.2, .78, .8, 0, .39, 0, 0x2c3646, { ch: .05 }); b1Blk(L, F, 1.24, .07, .84, 0, .8, 0, 0xd9a01e, { ch: .02 }); b1Blk(L, F, .9, .1, .6, 0, .87, 0, 0x3a4658, { ch: .03 });
    conGlow(L, F, .62, .3, .03, 0, .42, .41, CYc, 2.2); conGlow(L, F, .07, .07, .03, .48, .62, .41, PKc, 2.4); conGlow(L, F, .07, .07, .03, -.48, .62, .41, CYc, 2.4);
    anch(n0, x, z); (B1.drops || (B1.drops = [])).push({ st: b1Solid([x - .6, top + yo, z - .6, x + .6, top + yo + .9, z + .6], 'metal'), x, z, y0: top + yo }); }
  /* CABLES (2439 fix, Colin: 'too straight, then float'): DRAPED -- each one lies ON the floor (its radius up), meandering (two waves + a slow drift), with a loose
     LOOP or two, climbs the plinth's face and lies over its edge at the end; a thin pink-lit one rides beside it; clamps sit on the floor. No straight run in the air. */
  const drape = (x0, z0, x1, z1, sd, endUp) => { const D = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / D, uz = (z1 - z0) / D, N = Math.ceil(D / .3), P = [], P2 = [], r = .11, h = q => b1H(sd, q, 91);
    const loops = [h(1) < .8 ? .3 + h(2) * .2 : -1, h(3) < .4 ? .6 + h(4) * .2 : -1];
    for (let q = 0; q <= N; q++) { const t = q / N, env = Math.sin(t * Math.PI), w = (Math.sin(t * 7.3 + h(5) * 6) * .45 + Math.sin(t * 2.1 + h(6) * 6) * .7) * env, x = x0 + ux * D * t - uz * w, z = z0 + uz * D * t + ux * w;
      P.push(new THREE.Vector3(x, top + r, z)); P2.push(new THREE.Vector3(x - uz * .24, top + .04, z + ux * .24));
      for (const lt of loops) if (lt > 0 && Math.abs(t - lt) < .5 / N) { const lr = .32 + h(7) * .15, sg = h(8) < .5 ? 1 : -1; for (let k = 1; k <= 12; k++) { const a = k / 12 * 6.283; P.push(new THREE.Vector3(x + (ux * Math.sin(a) - uz * (1 - Math.cos(a)) * sg) * lr, top + r + (k > 4 && k < 9 ? .1 : 0), z + (uz * Math.sin(a) + ux * (1 - Math.cos(a)) * sg) * lr)); } } }
    if (endUp) { const e = P[P.length - 1]; P.push(new THREE.Vector3(e.x + ux * .12, top + .25, e.z + uz * .12), new THREE.Vector3(e.x + ux * .2, top + .5 + r, e.z + uz * .2), new THREE.Vector3(e.x + ux * .6, top + .5 + r, e.z + uz * .6)); }
    b1Tube(L, P, r, 0x221c2a); b1Tube(L, P2, .035, PKc, .55);
    for (const t of [.22, .55, .82]) { const q = Math.round(t * (P.length - 1)), p = P[q]; if (p.y > top + .2) continue; b1Blk(L, { x: p.x, y: top, z: p.z, ry: Math.atan2(ux, uz) }, .4, .24, .3, 0, .12, 0, 0xd9a01e, { ch: .04 }); } };
  for (const [x, z, sd] of [[3.6, -157.6, 1], [14.5, -152.5, 2], [12, -143.4, 3], [-3.6, -168.4, 4]]) { const dx = rx - x, dz = rz - z, D = Math.hypot(dx, dz); drape(x, z, rx - dx / D * (padR + .1), rz - dz / D * (padR + .1), sd, true); }
  /* (match pass 9) LIT EDGES: the big stone blocks' top edges picked out by a thin neon line (pink on her side, cyan beyond), like the ref's rim-lit stone */
  { const n0e = L.length; for (const [x0, z0, w, d, h] of B1.cover.filter(b => b[4] >= 1)) { const c = (x0 + z0) % 2 ? PKc : CYc, y = h + .1, F = { x: 0, y: top, z: 0, ry: 0 };
    conGlow(L, F, w, .035, .035, x0 + w / 2, y, z0, c, 1.5); conGlow(L, F, w, .035, .035, x0 + w / 2, y, z0 + d, c, 1.5); conGlow(L, F, .035, .035, d, x0, y, z0 + d / 2, c, 1.5); conGlow(L, F, .035, .035, d, x0 + w, y, z0 + d / 2, c, 1.5); } anch(n0e, 1e4, 1e4); }
  /* a fat CABLE draped over the big block on her right, down its face and across the floor to a lamp */
  { const r = .13, fx = -6 + .03 + r, P = [[-8.4, 2.03 + r, -154.4], [-7.4, 2.03 + r, -154.1], [-6.5, 2.03 + r, -154.3], [-6.12, 2.0, -154.3], [fx, 1.75, -154.3], [fx, 1.0, -154.25], [fx, .4, -154.2], [fx + .1, r + .02, -154.0], [-5.2, r, -153.3], [-4.6, r, -152.8], [-4.4, r, -152.0], [-4.95, r, -151.4], [-5.35, r, -150.9]].map(([x, y, z]) => new THREE.Vector3(x, top + y, z));   /* hugs the block's top, rolls over its edge, down the face, out across the floor to the lamp */
    b1Tube(L, P, r, 0x221c2a); b1Tube(L, P.map(v => v.clone().add(new THREE.Vector3(v.y > top + .5 ? 0 : .05, .03, -.2))), .045, PKc, .6); }
  /* MOSS + WEEDS at the wall bases (inside the rim) and round the cover piles: a low moss patch + a tuft of blades */
  const tuft = (x, z, sd, y = 0) => { const F = { x, y: top + y, z, ry: b1H(sd, 1, 41) * 6.28 }, n0 = L.length; b1Blk(L, F, .7 + b1H(sd, 2, 41) * .7, .05, .5 + b1H(sd, 3, 41) * .5, 0, .025, 0, 0x2a4422, { ch: .02 });
    for (let q = 0; q < (B1LOW ? 3 : 7); q++) { const h = .2 + b1H(sd, q, 43) * .45; b1Blk(L, F, .03, h, .03, (b1H(sd, q, 44) - .5) * .6, h / 2, (b1H(sd, q, 45) - .5) * .4, [0x4e7a2a, 0x5e8a32, 0x7a8a36][q % 3], { rz: (b1H(sd, q, 46) - .5) * .7, rx: (b1H(sd, q, 47) - .5) * .5, ch: .005 }); } anch(n0, y ? 1e4 : x, y ? 1e4 : z); };
  { const P = B1.outline; let n = 0; for (let e = 0; e < P.length; e++) { const [ax, az] = P[e], [bx, bz] = P[(e + 1) % P.length], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, inx = b1In((ax + bx) / 2 + nx, (az + bz) / 2 + nz) ? .8 : -.8;
      for (let t = 1.2; t < len - 1; t += 2.3) { const x = ax + (bx - ax) * t / len + nx * inx, z = az + (bz - az) * t / len + nz * inx; if (b1H(x * 3 | 0, z * 3 | 0, 48) < .35 || Math.hypot(x - B1.land[0], z - B1.land[1]) < 4 || (Math.abs(x) < 3.5 && z > -140)) continue; tuft(x, z, ++n); } }
    for (const [x, z] of [[-11.8, -163.3], [-2.4, -164.2], [8.6, -162.3], [-14.6, -145.7], [12.6, -157.2], [-9.4, -140.8], [-15.8, -158.4], [3.2, -160], [1.4, -146], [1.2, -152.5], [2.2, -155.5], [-.8, -143.6], [-6.2, -153.8], [-5.8, -158.6]]) tuft(x, z, ++n);
    for (let q = 0; q < 9; q++) { const a = q * .7 + 1.9, r = q % 2 ? 4.7 : 3.2; tuft(rx + Math.sin(a) * r, rz + Math.cos(a) * r, ++n, q % 2 ? .5 : 1); }   /* moss + weeds on the plinth's steps */ B1.n.tufts = n; }
  /* a cyan LANE line on the floor, her landing -> the pad (two thin strips) */
  { const [lx, lz] = B1.land, dx = rx - lx, dz = rz - lz, len = Math.hypot(dx, dz) - 9.2 * s - 1.5, ry = Math.atan2(dx, dz), F = { x: lx + dx / Math.hypot(dx, dz) * (len / 2 + 1), y: top, z: lz + dz / Math.hypot(dx, dz) * (len / 2 + 1), ry };
    for (const o of [-.45, .45]) conGlow(L, F, .07, .02, len, o, .015, 0, CYc, 1.2); }
  for (const q of L) if (!q.attributes.aB) { const P = q.attributes.position, A = new Float32Array(P.count * 2); for (let v = 0; v < P.count; v++) { A[v * 2] = P.getX(v); A[v * 2 + 1] = P.getZ(v); } q.setAttribute('aB', new THREE.BufferAttribute(A, 2)); }
  for (const q of L) q.setAttribute('aSh', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(95), 1));
  if (B1.shellG) { for (const k of Object.keys(B1.shellG.attributes)) if (!L[0].attributes[k]) B1.shellG.deleteAttribute(k); L.unshift(B1.shellG); B1.shellG = null; }
  const g = mergeGeometries(L); for (const q of L) q.dispose(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, b1KitMat()); m.receiveShadow = true; m.userData.noLook = true; b1Add(m); B1.n.kitTris = g.attributes.position.count / 3 | 0; geoWeld(g); /* 00n */
  /* the pad's floor (her walk onto it): its deck .36 up (under her .55 step) -- a cross + a square inside the round */
  if (0) for (const [hx, hz] of []) b1Solid([rx - hx, top - CELL, rz - hz, rx + hx, top + .6 * s - .02, rz + hz], 'metal');
  /* RED BARRELS (the city's, burning at night: fire light + flames; she can blow them) */
  for (const [x, z] of [[-14, -165], [14.5, -162], [-11.5, -156.5]]) addBarrel(x, z, top); }
// his ring's rim as a collider (40 boxes round the measured middle radius; the ones under the floor skipped): the opening stays walkable
function b1RingCollide(m, e, rIn, rOut) { const k = m.scale.x, rMid = (rIn + rOut) / 2, th = (rOut - rIn) * .8, dep = Math.min(e.size.z * k * .8, 2), v = new THREE.Vector3(); m.updateMatrixWorld(true); let n = 0;
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; v.set(Math.cos(a) * rMid / k, Math.sin(a) * rMid / k, 0).applyMatrix4(m.matrixWorld); if (v.y < B1.top + 1.2) continue; const hs = Math.max(th, dep) / 2;
    b1Solid([v.x - hs, v.y - th / 2, v.z - hs, v.x + hs, v.y + th / 2, v.z + hs], 'stone'); n++; }
  B1.n.ringBoxes = n; }
// HIS RING SELF-LIT (Colin: "why isn't the texture for the ring self-illuminated?"): its own texture as the emissive, the backdrop copy's mask (00c cybTexMat):
// the CYAN panels glow (stronger at night, a slow breathe), the rest a faint self-light (t * t: pale stone a little, dark stone stays dark); lit + shaded as before.
function b1RingMat(map) { const m = new THREE.MeshStandardMaterial({ map: map || null, color: 0xf0ecf6, roughness: .8, metalness: .12 }); if (!map) return m;
  m.onBeforeCompile = s => { s.uniforms.uNight = MTNU.uNight; s.uniforms.uT = B1.vU ? B1.vU.uT : { value: 0 };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight, uT;').replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 t0 = diffuseColor.rgb; float cy0 = smoothstep(.08, .3, t0.b - t0.r) * smoothstep(.25, .55, t0.g), lm = dot(t0, vec3(.3, .55, .15));   /* (match pass 4) the ref's PALE STONE: the dark stone re-toned to a lavender grey (its shading kept), the cyan panels kept */
    diffuseColor.rgb = mix(vec3(.5, .47, .58) * (.45 + lm * 2.2), t0, cy0); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 t = texture2D(map, vMapUv).rgb; float cy = smoothstep(.08, .3, t.b - t.r) * smoothstep(.25, .55, t.g);
    totalEmissiveRadiance += diffuseColor.rgb * (.16 + .22 * uNight) * (1. - cy) + t * cy * (1.8 + 3.6 * uNight) * (.85 + .15 * sin(uT * 1.1 + vMapUv.y * 20.)); }`); };
  m.customProgramCacheKey = () => 'b1ring1'; return m; }
// MOSS + VINES on his ring (the ref's overgrowth): moss clumps along its top, vines hanging from its top arc (in the opening + off its outer face), leaves on them
function b1Vines(m, rIn, rOut, dep) { m.updateMatrixWorld(true); const L = [], k = m.scale.x, W = m.matrixWorld, V = (a, r, z) => new THREE.Vector3(Math.cos(a) * r / k, Math.sin(a) * r / k, z / k).applyMatrix4(W);
  for (let i = 0; i < 26; i++) { const a = .3 + i / 25 * 2.55, p = V(a, rOut - .05, (b1H(i, 1, 61) - .5) * dep * .7), F = { x: p.x, y: p.y, z: p.z, ry: m.rotation.y };
    b1Blk(L, F, .7 + b1H(i, 2, 61) * .7, .3, dep * (.7 + b1H(i, 3, 61) * .4), 0, 0, 0, i % 3 ? 0x5a9a5e : 0x6aa866, { rz: a - Math.PI / 2, ch: .06 }); }
  for (let i = 0; i < 13; i++) { const inner = i < 7, a = inner ? .8 + i / 6 * 1.55 : .4 + (i - 7) / 5 * 2.35, r = inner ? rIn + .1 : rOut - .2, zo = (b1H(i, 4, 62) - .5) * dep * .8, p0 = V(a, r, zo), len = (inner ? 1.2 : .8) + b1H(i, 5, 62) * (inner ? 2.6 : 3.4), pts = [];
    if (!inner && Math.sin(a) < .3) continue; const tip = [];
    for (let q = 0; q <= 8; q++) { const t = q / 8; pts.push(new THREE.Vector3(p0.x + Math.sin(t * 5 + i) * .12 * t, p0.y - len * t, p0.z + Math.cos(t * 4 + i) * .12 * t)); }
    b1Tube(L, pts.slice(0, 8), .032 + b1H(i, 6, 62) * .02, 0x5ab88a, .6); b1Tube(L, pts.slice(6), .022, 0x7affd8, .9);   /* (2440 fix: 'black sticks') painted green-teal stem, thinner; a glowing tip */
    for (let q = 1; q < 7; q += 2) { const P = pts[q]; b1Blk(L, { x: P.x, y: P.y, z: P.z, ry: b1H(i, q, 63) * 6.28 }, .22, .02, .13, .07, 0, 0, q % 4 === 1 ? 0x6cc08a : 0x58aa80, { rz: .5, ch: .004, glow: .3 }); } }
  for (const q of L) { const n = q.attributes.position.count; q.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 2).fill(1e4), 2)); q.setAttribute('aSh', new THREE.BufferAttribute(new Float32Array(n).fill(95), 1)); }
  const g = mergeGeometries(L); for (const q of L) q.dispose(); const vm = new THREE.Mesh(g, b1KitMat()); vm.userData.noLook = true; b1Add(vm); B1.n.vineTris = g.attributes.position.count / 3 | 0; geoWeld(g); }
function b1Build() { B1.built = true; b1VortexMat(); B1.gen = b1CellsG();
  try { b1Sky(); } catch (e) { B1.err = 'sky: ' + e.message; }
  try { b1Shells(); } catch (e) { B1.err = 'shells: ' + e.message; console.warn('beat1 shells', e); }
  try { b1Kit(); } catch (e) { B1.err = 'kit: ' + e.message; console.warn('beat1 kit', e); }
  /* HIS RING: cyber_ring.glb (the backdrop's loader: one shared geometry), 11 m, standing on the pad facing her landing, its opening's foot at the pad's deck */
  try { libLoad('cyber_ring', e => { const Rg = B1.ring, k = Rg.D / Math.max(e.size.x, e.size.y), pos = e.geo.attributes.position, rs = [];
      for (let i = 0; i < pos.count; i += 3) rs.push(Math.hypot(pos.getX(i), pos.getY(i))); rs.sort((a, b) => a - b); const rIn = rs[Math.floor(rs.length * .06)] * k, rOut = rs[Math.floor(rs.length * .97)] * k;
      const m = new THREE.Mesh(e.geo, b1RingMat(e.map));
      m.scale.setScalar(k); m.position.set(Rg.at[0], B1.top + 1 + rIn - .1, Rg.at[1]); m.rotation.set(Rg.lean, Math.atan2(B1.land[0] - Rg.at[0], B1.land[1] - Rg.at[1]), Rg.tilt, 'YXZ'); m.castShadow = false; m.receiveShadow = true; b1Add(m); B1.ringM = m;
      { const VL = []; for (let Ly = 0; Ly < 3; Ly++) { const q = b1SkyGeo(new THREE.CircleGeometry(rIn * (.9 - Ly * .05), 64), 8, Ly); q.translate(0, 0, (Ly - 1) * .16); for (const key of Object.keys(q.attributes)) if (!['position', 'uv', 'aK', 'aS'].includes(key)) q.deleteAttribute(key); VL.push(q); }   /* (lean pass) the 3 layers one draw, back to front */
        const disc = new THREE.Mesh(mergeGeometries(VL), b1SkyMat()); VL.forEach(q => q.dispose()); disc.position.copy(m.position); disc.rotation.copy(m.rotation); disc.renderOrder = 6; b1Add(disc); B1.disc = disc; }   /* (2440 fix) inside the ring's opening (90 % of it), .16 m apart: clear of the ring + each other */
      for (const [o, c] of [[1.2, 0x40e8ff], [-1.2, 0xff4fd8]]) { const v = new THREE.Vector3(0, 0, o).applyEuler(m.rotation).add(m.position); LAMPS.push({ g: null, pos: v, col: c, k: NL.lampI * 1.1, ph: o * 3, b1: 1 }); }
      try { b1Vines(m, rIn, rOut, e.size.z * k); } catch (er) { B1.err = 'vines: ' + er.message; }
      B1.n.ringTris = e.tris | 0; B1.n.ringR = [+rIn.toFixed(1), +rOut.toFixed(1)]; try { b1RingCollide(m, e, rIn, rOut); } catch (er) { B1.err = 'ring collide: ' + er.message; } }); } catch (e) { B1.err = 'ring: ' + e.message; }
  try { if (typeof warmObj === 'function') for (const m of B1.meshes) warmObj(m); } catch (e) {} }
// the six chunks under the terrace stay EMPTY (a placed piece: their lots would stand in it); only while the switch is on
function b1ChunkSkip(cx, cz) { return b1Solo() && cx >= B1.skip.cx[0] && cx <= B1.skip.cx[1] && cz >= B1.skip.cz[0] && cz <= B1.skip.cz[1]; }
if (B1.on) {
  genChunkG = (g0 => function* (cx, cz) { if (b1ChunkSkip(cx, cz)) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [], skip: 1, b1: 1 }; chunks.set(cx + ',' + cz, ch); return ch; } return yield* g0(cx, cz); })(genChunkG);
  /* the jack-in: the story drop (the hub's gate -> a skydive) lands on the terrace, W of the ring */
  if (typeof conDropPt === 'function') conDropPt = (f => function () { if (b1Solo()) { CONDROP.land = { name: 'BEAT1', x: B1.land[0], z: B1.land[1], top: B1.top }; return [B1.land[0], 0, B1.land[1]]; } return f.apply(this, arguments); })(conDropPt);
  update = (up => function (dt) { const r = up.apply(this, arguments); try { if (b1Solo() && !selecting && model && player) { if (!B1.built) b1Build(); const away = Math.hypot(player.pos.x, player.pos.z + 150) > 150; if (B1.disc) B1.disc.visible = !away;   /* (lean pass) ASLEEP when she's away: no slab / shell / drop checks, the vortex hidden */
        if (B1.vU) B1.vU.uT.value += dt; if (!away) { try { b1DropTick(Math.min(.1, dt || 0)); } catch (e) {} if ((B1.st = (B1.st || 0) + dt) > .25) { B1.st = 0; b1SlabTick(); b1ShellTick(); } }
        if (B1.sky) { const c = camera.position, d = Math.hypot(c.x, c.z + 150); B1.sky.position.set(c.x, 0, c.z); B1.sky.visible = d < 160; if (B1.mist) B1.mist.visible = d < 220 && c.y > 7.5; if (B1.veil) B1.veil.visible = Math.hypot(c.x, c.z + 152) < 47;
          /* the terrace's own AIR (the ref's pink-violet night): near it the fog sinks toward pink-violet (the sky layers follow) */
          const w = Math.max(0, Math.min(1, (130 - d) / 60)); if (w > 0 && scene.fog) { const n = MTNU.uNight.value; (B1._fc || (B1._fc = new THREE.Color())).setRGB(.72 - .44 * n, .55 - .45 * n, .8 - .46 * n); scene.fog.color.lerp(B1._fc, .6 * w); MTNU.uFog.value.copy(scene.fog.color); } }
        if (B1.gen) { const t0 = performance.now(); try { do { if (B1.gen.next().done) { B1.gen = null; break; } } while (performance.now() - t0 < 6); } catch (e) { B1.gen = null; if (recording && CUR && CUR.keys === B1.keys) { recording = false; CUR = null; } throw e; } }
        const P = player; if (!B1.placed) { B1.placed = true; const near = (x, z, d) => Math.hypot(P.pos.x - x, P.pos.z - z) < d;
          if (near(SLICE.spawn[0], SLICE.spawn[2], 12) || near(0, -82, 12)) { B1.hold = 1; P.yaw = B1.landYaw; try { camYaw = B1.landYaw; } catch (e) {} } }   /* a direct jack-in (no skydive): onto the terrace */
        if (B1.hold) { P.pos.set(B1.land[0], B1.top + .05, B1.land[1]); P.vel.set(0, 0, 0); if (!B1.gen) B1.hold = 0; } } }   /* held on her spot while the blocks go in (a few frames) */
    catch (e) { if (!B1.err) { B1.err = String(e && e.message || e); console.warn('beat1', e); } } return r; })(update); }
setTimeout(() => { if (window.JAX) window.JAX.beat1 = { B1, dropPt: () => typeof conDropPt === 'function' ? conDropPt() : null, fb: (x, z, y = 40) => +floorBelow(x, z, y).toFixed(2),
    smash: (x, z, r = .6) => { let n = 0; for (const [ik, [K]] of B1.fl || []) { const c = cells.get(K); if (!c) continue; const cx = (c.i + .5) * CELL, cz = (c.k + .5) * CELL; if (Math.hypot(cx - x, cz - z) < r) { removeCell(c); n++; } } return n; },   /* (test) knock floor blocks out */
    floorLeft: () => { let n = 0, t = 0; for (const [ik, [K]] of B1.fl || []) { t++; if (cells.has(K)) n++; } return [n, t]; },
    cost: () => { const sh = []; scene.traverse(o => { if (o.isInstancedMesh && o.userData.box && o.visible) { const c = o.userData.box.getCenter(new THREE.Vector3()); if (c.x > -48 && c.x < 48 && c.z > -176 && c.z < -112) sh.push(o); } }); return { cells: B1.keys.length, shards: sh.length, meshes: B1.meshes.length, n: B1.n }; } };
  if (typeof perfRow !== 'function') return;
  { const b2 = document.createElement('button'), l2 = () => b2.textContent = 'BEAT 1 SLABS: ' + B1SL.mode + (B1SL.mode === 'DAMAGE' ? ' (a hit cracks / tips / sinks a slab; a big blast breaks one; always rebuilds)' : ' (any block lost: the slab goes, as 2425)'); l2();
    b2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); B1SL.mode = B1SL.mode === 'DAMAGE' ? 'BREAK' : 'DAMAGE'; try { localStorage.setItem('jax.b1slabs', B1SL.mode); } catch (er) {} for (const sl of B1.slabs || []) sl.st = null; l2(); }); perfRow('MISC', b2); }
  const b = document.createElement('button'), l = () => b.textContent = 'CITY BEAT 1: LANDING: ' + (B1.on ? 'ON (she lands on the block terrace by his ring)' : 'OFF (the city + the jack-in as before)') + ' -- reload';
  l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); B1.on = !B1.on; try { localStorage.setItem('jax.beat1', B1.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
