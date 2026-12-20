// ---------------------------------------------------------------- WORLD 1, SECTOR 01 PART 2: THE BUILDING KIT (docs/WORLD1_KIT.md; ref images/reference/world1/sector01_module_colin.jpg)
// The purple voxel-stone city buildings, built like Lego: PARTS (a window bay, a quoin column, a coping run, a neon strip, a ledge, a balcony, a fire escape,
// rooftop units, awnings, signs, doors, a roll shutter, a broken corner ...) -> SUB-ASSEMBLIES -> 4-6 BUILDING TYPES (low 8-9 m, mid 12 m, tall 20-22 m with a
// 10 m ledge: the layout worker's height classes, docs/MOVE_TABLE.md).
// HOW IT DRAWS: every part writes into shared MATERIAL BUCKETS (stone / metal / glow / flick / neon / blink); a batch merges each bucket into ONE mesh, and the
// parts that move (roof fans, dishes, shutters) are ONE InstancedMesh per part type. A whole block = a handful of draws. All buckets share 3 programs
// (standard+map+vertex colours: stone + metal; basic+map+vertex colours: the glow family is clones of one material, so 1 program; + the instanced variant of metal).
// TEXTURES: three painted canvases made once (the stone in coursed voxel blocks, the dark metal panels, the glow atlas: window interiors, tubes, signs, screens).
// Glow tints come from vertex colours (cyan / pink / warm / dark), so one atlas serves every colour. Motion: flicker windows + signs (flick), neon breathing
// (neon), antenna beacons (blink), roof fans spin, dishes sweep, shutters roll.
// THIS BUILD = STEP 1, THE PARTS SHEET: ?sb=w1bld -- every part on a shelf on a sky deck, its draws / tris on its label and in JAX.w1bld.parts.
// Next: sub-assemblies (facade bays -> a storey -> a face), then the building types + w1bBlock(rows, opts) for the layout worker.
// Perf DEBUG: W1 BLD rows. Debug: JAX.w1bld.
const W1B = { lodFar: 110, lod: true, sb: /[?&]sb=w1bld\b/.test(location.search), built: false, err: null, padY: 200, fog: true, mats: null, tex: null, geo: {}, batches: [], parts: [], t: 0 };
const W1BKEYS = ['stone', 'metal', 'glow', 'flick', 'neon', 'blink', 'spill'];
// ---- THE PALETTE (vertex-colour multipliers over the painted textures; glow tints > 1 feed the bloom)
const W1BC = { st: [1.3, 1.26, 1.36], stD: [.8, .75, .95], stL: [1.5, 1.42, 1.6], stW: [1.15, 1.1, 1.3], gold: [1.5, 1.08, .55], met: [.85, .88, 1], metD: [.48, .5, .6], metL: [1.15, 1.15, 1.25],
  rust: [1.05, .62, .45], pinkM: [1.35, .42, .85], cyanM: [.45, 1.05, 1.25], leaf: [.35, .9, .45], pot: [.75, .45, .4],
  cyan: [.45, 2.1, 2.6], pink: [2.7, .55, 1.75], warm: [2.3, 1.45, .7], white: [2, 1.95, 2.2], red: [2.8, .35, .4], dark: [.34, .3, .46], dim: [.7, .62, .95] };
// ---- seeded random (each building / part has its own seed, so the same table builds the same city)
function w1bRng(s) { let x = (s | 0) * 9301 + 49297 | 0 || 1; return () => (x = (x * 16807) % 2147483647, (x & 0x7fffffff) / 2147483647); }
// ---------------------------------------------------------------- THE PAINTED TEXTURES (made once, shared by every batch)
function w1bTex() { if (W1B.tex) return W1B.tex; const T = W1B.tex = {}, cv = (n, m) => { const c = document.createElement('canvas'); c.width = n; c.height = m || n; return c; };
  const fin = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  { /* STONE: 4 m a repeat, 0.5 m cells (64 px): voxel blocks 1x1 / 2x1 / 1x2, a light bevel top-left, dark grout, chips, cracks, grime streaks, moss-dark seams */
    const N = 512, c = cv(N), x = c.getContext('2d'), r = w1bRng(7), C = 64; x.fillStyle = '#2a2236'; x.fillRect(0, 0, N, N);
    const used = new Set(), k = (i, j) => ((i + 8) % 8) + ',' + ((j + 8) % 8);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { if (used.has(k(i, j))) continue; let w = 1, h = 1; const q = r();
      if (q < .34 && !used.has(k(i + 1, j))) w = 2; else if (q < .5 && !used.has(k(i, j + 1))) h = 2; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) used.add(k(i + a, j + b));
      const v = r() * 26 - 13, hue = r() < .12 ? 10 : 0, X0 = i * C, Y0 = j * C, W = w * C, H = h * C;
      const paint = (ox, oy) => { const bx = X0 + ox + 2, by = Y0 + oy + 2, bw = W - 4, bh = H - 4;
        x.fillStyle = `rgb(${104 + v + hue | 0},${92 + v | 0},${128 + v | 0})`; x.fillRect(bx, by, bw, bh);
        const g = x.createLinearGradient(bx, by, bx + bw * .4, by + bh); g.addColorStop(0, 'rgba(255,235,255,.10)'); g.addColorStop(1, 'rgba(15,5,35,.22)'); x.fillStyle = g; x.fillRect(bx, by, bw, bh);
        x.fillStyle = 'rgba(255,240,255,.22)'; x.fillRect(bx, by, bw, 3); x.fillRect(bx, by, 3, bh);            /* the bevel catching the light */
        x.fillStyle = 'rgba(10,0,25,.35)'; x.fillRect(bx, by + bh - 3, bw, 3); x.fillRect(bx + bw - 3, by, 3, bh);
        for (let s = 0; s < 3; s++) if (r() < .35) { x.fillStyle = 'rgba(20,10,35,.5)'; const cx = r() < .5 ? bx : bx + bw - 8, cy = r() < .5 ? by : by + bh - 7; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 4 + r() * 8, cy); x.lineTo(cx, cy + 4 + r() * 7); x.fill(); } };
      for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) if (X0 + ox < N && X0 + ox + W > 0 && Y0 + oy < N && Y0 + oy + H > 0) paint(ox, oy); }
    for (let i = 0; i < 9000; i++) { const v = 60 + r() * 110 | 0; x.fillStyle = `rgba(${v},${v - 12},${v + 25},${.06 + r() * .14})`; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 22; i++) { const sx = r() * N, sy = (r() * 8 | 0) * C, g = x.createLinearGradient(0, sy, 0, sy + C * 2); g.addColorStop(0, 'rgba(25,12,40,.28)'); g.addColorStop(1, 'rgba(25,12,40,0)'); x.fillStyle = g; x.fillRect(sx, sy, 3 + r() * 10, C * 2); }
    for (let cN = 0; cN < 7; cN++) { let px = r() * N, py = r() * N, an = r() * 6.3; x.strokeStyle = 'rgba(22,12,36,.75)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 6; s++) { an += (r() - .5) * 1.5; px += Math.cos(an) * 10; py += Math.sin(an) * 10; x.lineTo(px, py); } x.stroke(); }
    T.stone = fin(c, true); }
  { /* METAL: 2 m a repeat: dark gunmetal panels, seams, rivets, scratches, oil grime */
    const N = 256, c = cv(N), x = c.getContext('2d'), r = w1bRng(3); x.fillStyle = '#3c3e4c'; x.fillRect(0, 0, N, N);
    for (const [px, py, pw, ph] of [[0, 0, 128, 128], [128, 0, 128, 64], [128, 64, 128, 64], [0, 128, 64, 128], [64, 128, 192, 128]]) { const v = r() * 18 - 9;
      x.fillStyle = `rgb(${70 + v | 0},${72 + v | 0},${88 + v | 0})`; x.fillRect(px + 2, py + 2, pw - 4, ph - 4); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(px + 2, py + 2, pw - 4, 2);
      x.fillStyle = 'rgba(0,0,10,.3)'; x.fillRect(px + 2, py + ph - 4, pw - 4, 2); for (const [rx, ry] of [[6, 6], [pw - 9, 6], [6, ph - 9], [pw - 9, ph - 9]]) { x.fillStyle = '#9a9cb0'; x.fillRect(px + rx, py + ry, 3, 3); x.fillStyle = '#20202a'; x.fillRect(px + rx + 1, py + ry + 2, 2, 1); } }
    for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(200,205,225,${.05 + r() * .12})`; x.lineWidth = 1; const sx = r() * N, sy = r() * N, a = r() * 6.3, l = 4 + r() * 18; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); x.stroke(); }
    for (let i = 0; i < 3000; i++) { const v = 40 + r() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v + 15},${.05 + r() * .1})`; x.fillRect(r() * N, r() * N, 1, 1); }
    for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(10,8,15,.35)'); g.addColorStop(1, 'rgba(10,8,15,0)'); x.fillStyle = g; x.save(); x.translate(r() * N, r() * N); x.fillRect(0, 0, 4 + r() * 6, 60); x.restore(); }
    T.metal = fin(c, true); }
  { /* THE GLOW ATLAS: 8 x 8 tiles of 128 px, painted in GREYS (the vertex colour tints them): row 0 window interiors, row 1 tubes / grilles / keypads /
       screens, row 2 signs, row 3 shop + door interiors */
    const N = 1024, S = 128, c = cv(N), x = c.getContext('2d'), r = w1bRng(5); x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
    const tile = (i, j, fn) => { x.save(); x.translate(i * S, j * S); x.beginPath(); x.rect(0, 0, S, S); x.clip(); fn(); x.restore(); };
    const room = (lum) => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, `rgb(${lum},${lum},${lum})`); g.addColorStop(.62, `rgb(${lum * .7 | 0},${lum * .7 | 0},${lum * .7 | 0})`); g.addColorStop(1, `rgb(${lum * .35 | 0},${lum * .35 | 0},${lum * .35 | 0})`); x.fillStyle = g; x.fillRect(0, 0, S, S);
      const l = x.createRadialGradient(S * .5, 6, 2, S * .5, 6, S * .7); l.addColorStop(0, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, S, S); };
    const frame = () => { x.fillStyle = '#141414'; x.fillRect(0, 0, S, 5); x.fillRect(0, S - 5, S, 5); x.fillRect(0, 0, 5, S); x.fillRect(S - 5, 0, 5, S); x.fillRect(S / 2 - 2, 0, 4, S); x.fillRect(0, S * .34, S, 3); };
    const sil = (c2) => { x.fillStyle = c2 || 'rgba(20,20,20,.75)'; };
    tile(0, 0, () => { room(235); sil(); x.fillRect(14, 70, 44, 58); x.fillRect(18, 58, 10, 12); x.fillRect(40, 52, 14, 18); x.fillRect(80, 92, 40, 36); frame(); });                       /* shelves + a desk */
    tile(1, 0, () => { room(220); sil(); x.beginPath(); x.arc(84, 70, 11, 0, 7); x.fill(); x.fillRect(73, 80, 22, 48); x.fillRect(10, 100, 50, 28); frame(); });                               /* a person + a sofa */
    tile(2, 0, () => { room(240); sil('rgba(15,15,15,.6)'); for (let i = 0; i < 9; i++) x.fillRect(0, 10 + i * 9, S, 4); frame(); });                                                             /* blinds */
    tile(3, 0, () => { room(225); sil(); x.beginPath(); x.ellipse(30, 96, 16, 26, 0, 0, 7); x.fill(); x.fillRect(26, 112, 8, 16); x.beginPath(); x.ellipse(98, 86, 10, 30, .2, 0, 7); x.fill(); frame(); });   /* plants */
    tile(4, 0, () => { room(210); x.fillStyle = 'rgba(15,15,15,.7)'; x.fillRect(0, 0, 40, S); x.fillRect(S - 34, 0, 34, S); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(58, 60, 16, 16); frame(); }); /* curtains */
    tile(5, 0, () => { room(250); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(40, 30, 50, 34); sil(); x.fillRect(46, 64, 38, 6); x.fillRect(20, 96, 90, 32); frame(); });                /* a screen glowing */
    tile(6, 0, () => { x.fillStyle = '#3a3a3a'; x.fillRect(0, 0, S, S); x.fillStyle = 'rgba(255,255,255,.18)'; x.save(); x.rotate(-.5); for (let i = 0; i < 4; i++) x.fillRect(-40 + i * 46, 0, 8 + i * 3, S * 2); x.restore(); frame(); });   /* DARK glass: streaks */
    tile(7, 0, () => { room(200); sil('rgba(10,10,10,.85)'); x.fillRect(0, 0, S, 70); for (let i = 0; i < 4; i++) x.fillRect(0, 72 + i * 14, S, 6); frame(); });                                /* blinds half down */
    /* row 1 */
    tile(0, 1, () => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#000'); g.addColorStop(.3, '#777'); g.addColorStop(.46, '#fff'); g.addColorStop(.54, '#fff'); g.addColorStop(.7, '#777'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, S, S); });  /* the neon TUBE */
    tile(1, 1, () => { x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c8c8c8' : '#2a2a2a'; x.fillRect(6, 8 + i * 14, S - 12, 9); } });       /* a lit GRILLE (vents) */
    tile(2, 1, () => { x.fillStyle = '#202020'; x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { x.fillStyle = (i + j) % 4 ? '#bbb' : '#fff'; x.fillRect(18 + i * 32, 14 + j * 28, 24, 20); } });   /* KEYPAD */
    tile(3, 1, () => { const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#fff'); g.addColorStop(1, '#666'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = '#111'; x.font = 'bold 44px monospace'; x.fillText('NEO', 18, 62); x.fillRect(16, 78, 96, 6); x.fillRect(16, 92, 64, 6); });   /* an AD screen */
    tile(4, 1, () => { x.fillStyle = '#555'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; for (let i = 0; i < 10; i++) x.fillRect(10, 10 + i * 11, 20 + r() * 90, 5); });                         /* a TEXT screen */
    tile(5, 1, () => { const g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#bbb'); g.addColorStop(1, '#111'); x.fillStyle = g; x.fillRect(0, 0, S, S); });  /* a lamp panel (soft square) */
    tile(6, 1, () => { x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, S, S); x.strokeStyle = '#ddd'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.stroke(); x.lineWidth = 10; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); x.stroke(); } });   /* a fan GRILLE (lit from inside) */
    tile(7, 1, () => { x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); });                                                                                                                       /* flat white (beacons, edge lights) */
    /* row 2: SIGNS (white on black: the tint colours them) */
    const sign = (i, txt, vert, sz) => tile(i, 2, () => { x.fillStyle = '#080808'; x.fillRect(0, 0, S, S); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(5, 5, S - 10, S - 10); x.fillStyle = '#fff'; x.font = `bold ${sz || 34}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (vert) { const L = txt.split(''); L.forEach((ch, k) => x.fillText(ch, 64, 16 + (k + .5) * ((S - 32) / L.length))); } else x.fillText(txt, 64, 66); });
    sign(0, 'RAMEN'); sign(1, 'HOTEL'); sign(2, '24H', false, 52); sign(3, 'BAR', false, 52); sign(4, 'NEO', false, 50); sign(5, 'ラメン', true, 30); sign(6, 'ネオン', true, 30);
    tile(7, 2, () => { x.fillStyle = '#080808'; x.fillRect(0, 0, S, S); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(20, 50); x.lineTo(80, 50); x.lineTo(80, 28); x.lineTo(112, 64); x.lineTo(80, 100); x.lineTo(80, 78); x.lineTo(20, 78); x.fill(); });   /* arrow */
    /* row 3: interiors -- a SHOP (shelves of goods, counter), a lit DOOR glass, a dark corridor (the broken corner's inside), a stairwell */
    tile(0, 3, () => { room(230); for (let j = 0; j < 3; j++) { x.fillStyle = 'rgba(25,25,25,.8)'; x.fillRect(0, 20 + j * 26, S, 4); for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${150 + r() * 100 | 0},${150 + r() * 100 | 0},${150 + r() * 100 | 0},.9)`; x.fillRect(4 + i * 14, 8 + j * 26, 10, 12); } } x.fillStyle = 'rgba(20,20,20,.85)'; x.fillRect(0, 98, S, 30); });
    tile(1, 3, () => { room(245); x.fillStyle = 'rgba(20,20,20,.8)'; x.fillRect(0, 0, S, 6); x.fillRect(0, 0, 6, S); x.fillRect(S - 6, 0, 6, S); x.fillRect(10, 60, 4, 16); });
    tile(2, 3, () => { const g = x.createLinearGradient(0, 0, S, 0); g.addColorStop(0, '#222'); g.addColorStop(.5, '#555'); g.addColorStop(1, '#222'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(50, 10, 28, 8); x.fillStyle = '#111'; x.fillRect(0, 100, S, 28); });
    tile(3, 3, () => { room(190); x.fillStyle = 'rgba(15,15,15,.8)'; for (let i = 0; i < 8; i++) x.fillRect(i * 16, 128 - i * 16, 16, i * 16); });
    tile(4, 3, () => { const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(160,160,160,1)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      const h = x.createLinearGradient(0, 0, S, 0); h.addColorStop(0, '#000'); h.addColorStop(.18, 'rgba(0,0,0,0)'); h.addColorStop(.82, 'rgba(0,0,0,0)'); h.addColorStop(1, '#000'); x.fillStyle = h; x.fillRect(0, 0, S, S); });   /* the SPILL: light washing down a wall (additive) */
    T.glow = fin(c, false); T.glow.minFilter = THREE.LinearMipmapLinearFilter; }
  return T; }
// tile -> uv rect (a 3 px inset so mips do not bleed)
function w1bUV(t) { const e = 3 / 1024, u0 = t[0] / 8 + e, u1 = (t[0] + 1) / 8 - e, v1 = 1 - t[1] / 8 - e, v0 = 1 - (t[1] + 1) / 8 + e; return [u0, v0, u1, v1]; }
const W1BT = { win: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [7, 0]], dark: [6, 0], tube: [0, 1], grille: [1, 1], keypad: [2, 1], ad: [3, 1], text: [4, 1], lamp: [5, 1], fan: [6, 1], flat: [7, 1],
  sign: [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], vsign: [[5, 2], [6, 2]], arrow: [7, 2], shop: [0, 3], doorG: [1, 3], hall: [2, 3], stair: [3, 3], spill: [4, 3] };
function w1bMats() { if (W1B.mats) return W1B.mats; const T = w1bTex(), M = W1B.mats = {};
  M.stone = new THREE.MeshStandardMaterial({ map: T.stone, vertexColors: true, roughness: .9, metalness: .02 }); M.stone.name = 'w1b stone';
  M.metal = new THREE.MeshStandardMaterial({ map: T.metal, vertexColors: true, roughness: .55, metalness: .5 }); M.metal.name = 'w1b metal';
  M.glow = new THREE.MeshBasicMaterial({ map: T.glow, vertexColors: true, toneMapped: false }); M.glow.name = 'w1b glow';
  Object.assign(M.glow, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor });   /* = opaque, but no OPAQUE define: the additive SPILL clone then shares this one program */
  for (const k of ['flick', 'neon', 'blink', 'spill']) { M[k] = M.glow.clone(); M[k].name = 'w1b ' + k; }   /* clones: the same program, their own colour (the motion) */
  Object.assign(M.spill, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); M.spill.polygonOffset = true; M.spill.polygonOffsetFactor = -2;   /* blending is GL state, not a program define: still the one glow program */
  for (const k of ['stone', 'metal']) { M[k].emissive = new THREE.Color(k === 'stone' ? 0x5a3896 : 0x283050); M[k].emissiveMap = k === 'stone' ? T.stone : T.metal; M[k].emissiveIntensity = .2; }   /* the night read: the masonry's own faint glow (raised at night in w1bTick) */
  return M; }
// ---------------------------------------------------------------- THE GEOMETRY BUILDER: a context X (a transform stack + the buckets), primitives in local metres
function w1bX(seed) { const X = { M: new THREE.Matrix4(), stack: [], B: {}, anim: { fan: [], dish: [], shutter: [] }, sockets: [], y0: 0, uo: [0, 0], rng: w1bRng(seed || 1) }; for (const k of W1BKEYS) X.B[k] = { p: [], n: [], u: [], c: [] }; return X; }
function w1bM(x, y, z, rx, ry, rz) { return new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1)); }
function w1bT(X, m, fn) { X.stack.push(X.M.clone()); X.M.multiply(m); try { fn(); } finally { X.M.copy(X.stack.pop()); } }
const W1B_A = new THREE.Vector3(), W1B_B = new THREE.Vector3(), W1B_C = new THREE.Vector3();
/* one convex polygon (local points). ctr (local) = orient it to face away from ctr; uvs = given (the glow atlas) else projected from the world position (metres) */
function w1bPoly(X, key, L, col, ctr, uvs) { const B = X.B[key], W = L.map(v => v.clone().applyMatrix4(X.M)); if (W.length < 3) return;
  const n = new THREE.Vector3(); for (let i = 2; i < W.length && n.lengthSq() < 1e-14; i++) n.subVectors(W[1], W[0]).cross(W_B_sub(W[i], W[0]));
  if (n.lengthSq() < 1e-14) return; n.normalize();
  if (ctr) { const cw = ctr.clone().applyMatrix4(X.M), fc = new THREE.Vector3(); for (const w of W) fc.add(w); fc.multiplyScalar(1 / W.length).sub(cw); if (n.dot(fc) < 0) { W.reverse(); if (uvs) uvs = uvs.slice().reverse(); n.negate(); } }
  const glow = key !== 'stone' && key !== 'metal', sc = key === 'stone' ? .25 : .5, ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  const ao = glow ? 1 : (y => .68 + .32 * Math.min(1, Math.max(0, (y - X.y0) / 3)));   /* a soft AO at the foot of every building */
  for (let i = 1; i < W.length - 1; i++) for (const k of [0, i, i + 1]) { const w = W[k]; B.p.push(w.x, w.y, w.z); B.n.push(n.x, n.y, n.z);
    if (uvs) B.u.push(uvs[k][0], uvs[k][1]); else if (ay >= ax && ay >= az) B.u.push((w.x + X.uo[0]) * sc, (w.z + X.uo[1]) * sc); else if (ax >= az) B.u.push((w.z * Math.sign(n.x) + X.uo[1]) * -sc, w.y * sc); else B.u.push((w.x * Math.sign(n.z) + X.uo[0]) * sc, w.y * sc);
    const a = glow ? 1 : ao(w.y); B.c.push(col[0] * a, col[1] * a, col[2] * a); } }
function W_B_sub(a, b) { return W1B_A.subVectors(a, b); }
/* a BOX, bevelled (b > 0: every edge chamfered by b) or plain; skip = a bitmask of faces to leave out (1 -x, 2 +x, 4 -y, 8 +y, 16 -z, 32 +z) -- only for faces flush
   against another part (the Jobs rule: nothing that can be seen is left open) */
function w1bBox(X, key, cx, cy, cz, w, h, d, col, b, skip) { const hs = [w / 2, h / 2, d / 2], C = new THREE.Vector3(cx, cy, cz); b = Math.min(b || 0, hs[0] * .45, hs[1] * .45, hs[2] * .45); skip = skip || 0;
  const V = (s, a) => new THREE.Vector3(cx + s[0] * (a === 0 ? hs[0] : hs[0] - b), cy + s[1] * (a === 1 ? hs[1] : hs[1] - b), cz + s[2] * (a === 2 ? hs[2] : hs[2] - b));
  const sv = (a, s, u, su, v, svv) => { const r = [0, 0, 0]; r[a] = s; r[u] = su; r[v] = svv; return r; };
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const s of [-1, 1]) { if (skip & (1 << (a * 2 + (s > 0 ? 1 : 0)))) continue;
    w1bPoly(X, key, [V(sv(a, s, u, -1, v, -1), a), V(sv(a, s, u, 1, v, -1), a), V(sv(a, s, u, 1, v, 1), a), V(sv(a, s, u, -1, v, 1), a)], col, C); } }
  if (!(b > 0)) return;
  for (let a = 0; a < 3; a++) { const c = (a + 1) % 3, e = (a + 2) % 3; for (const sa of [-1, 1]) for (const sc of [-1, 1]) {
    const p = (se, t) => { const s = [0, 0, 0]; s[a] = sa; s[c] = sc; s[e] = se; return V(s, t); }; w1bPoly(X, key, [p(-1, a), p(1, a), p(1, c), p(-1, c)], col, C); } }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const s = [sx, sy, sz]; w1bPoly(X, key, [V(s, 0), V(s, 1), V(s, 2)], col, C); } }
/* a CYLINDER (a cone when r0 != r1) round local Y, base at cy; caps: 1 bottom, 2 top; seg facets (faceted on purpose: the voxel-ish read) */
function w1bCyl(X, key, cx, cy, cz, r0, r1, h, seg, col, caps) { caps = caps === undefined ? 3 : caps; const C = new THREE.Vector3(cx, cy + h / 2, cz), P = (r, y, i) => new THREE.Vector3(cx + Math.cos(i / seg * 6.2832) * r, cy + y, cz + Math.sin(i / seg * 6.2832) * r);
  for (let i = 0; i < seg; i++) w1bPoly(X, key, [P(r0, 0, i), P(r0, 0, i + 1), P(r1, h, i + 1), P(r1, h, i)], col, C);
  if (caps & 1 && r0 > 0) w1bPoly(X, key, Array.from({ length: seg }, (_, i) => P(r0, 0, i)), col, C);
  if (caps & 2 && r1 > 0) w1bPoly(X, key, Array.from({ length: seg }, (_, i) => P(r1, h, i)), col, C); }
/* a GLOW quad facing local +Z (ry turns it), from one atlas tile; uv = a sub-rect [u0, v0, u1, v1] of the tile in 0..1 (signs cut from a strip) */
function w1bGlow(X, key, cx, cy, cz, w, h, tile, col, ry, sub) { let [u0, v0, u1, v1] = w1bUV(tile); if (sub) { const du = u1 - u0, dv = v1 - v0; [u0, v0, u1, v1] = [u0 + du * sub[0], v0 + dv * sub[1], u0 + du * sub[2], v0 + dv * sub[3]]; }
  w1bT(X, w1bM(cx, cy, cz, 0, ry || 0, 0), () => w1bPoly(X, key, [new THREE.Vector3(-w / 2, -h / 2, 0), new THREE.Vector3(w / 2, -h / 2, 0), new THREE.Vector3(w / 2, h / 2, 0), new THREE.Vector3(-w / 2, h / 2, 0)], col, null, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])); }
/* a SPILL: light washing DOWN a surface from a source line (w wide, h down), facing +Z (ry turns it); k = strength */
function w1bSpill(X, cx, cy, cz, w, h, col, ry, k) { const c = col.map(v => v * (k || .35)); w1bGlow(X, 'spill', cx, cy - h / 2, cz, w, h, W1BT.spill, c, ry); }
/* a slanted bar from a to b (local points), square section s: stair stringers, braces, guy wires, rebar */
function w1bBar(X, key, a, b, s, col) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length(); if (L < 1e-4) return; const m = new THREE.Matrix4().lookAt(A, Bv, Math.abs(d.y) / L > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)); m.setPosition(A.clone().add(Bv).multiplyScalar(.5));
  w1bT(X, m, () => w1bBox(X, key, 0, 0, 0, s, s, L, col)); }
function w1bTris(X) { const o = {}; for (const k of W1BKEYS) o[k] = X.B[k].p.length / 9; return o; }
function w1bGeom(B) { if (!B.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.computeBoundingSphere(); return g; }
// ---------------------------------------------------------------- THE PARTS (each in its own frame: the facade parts face +Z with the wall's front at z = 0,
// base at y = 0, centred on x). Every part takes o (its options) and the context X; the shelf lists them in W1BPART order.
const W1BPART = {};
/* WINDOW BAY (3 x 3 m wall tile, 0.5 m thick): an opening with deep reveals, a protruding sill + lintel, a mullion cross, the room glowing behind (a real
   interior tile: shelves, people, plants, blinds), lit cyan / pink / warm / dark / FLICKER; o.ac = an AC unit hung under the sill (drip streak, its fan grille lit) */
W1BPART.bay = { w: 3, h: 3, d: .5, build(X, o = {}) { const w = o.w || 3, h = o.h || 3, t = .5, ww = o.ww || 1.7, wh = o.wh || 1.75, sy = o.sy || .75, top = sy + wh, pw = (w - ww) / 2, st = o.col || W1BC.st;
    w1bBox(X, 'stone', 0, sy / 2, -t / 2, w, sy, t, st, 0, 16 | 4); w1bBox(X, 'stone', 0, (top + h) / 2, -t / 2, w, h - top, t, st, 0, 16 | 8);
    w1bBox(X, 'stone', -w / 2 + pw / 2, (sy + top) / 2, -t / 2, pw, wh, t, st, 0, 16 | 1); w1bBox(X, 'stone', w / 2 - pw / 2, (sy + top) / 2, -t / 2, pw, wh, t, st, 0, 16 | 2);
    w1bBox(X, 'stone', 0, sy - .06, .1, ww + .34, .14, .36, W1BC.stL, .035);                     /* the sill */
    w1bBox(X, 'stone', 0, top + .12, .04, ww + .3, .24, .14, W1BC.stD, .03);                     /* the lintel */
    w1bBox(X, 'metal', 0, (sy + top) / 2, -.3, .06, wh, .06, W1BC.metD); w1bBox(X, 'metal', 0, sy + wh * .66, -.3, ww, .05, .06, W1BC.metD);
    const lit = o.lit || 'cyan', key = lit === 'flick' ? 'flick' : 'glow', tile = lit === 'dark' ? W1BT.dark : W1BT.win[o.tile !== undefined ? o.tile % W1BT.win.length : X.rng() * W1BT.win.length | 0];
    const gc = lit === 'dark' ? W1BC.dark : lit === 'flick' ? W1BC.cyan : W1BC[lit] || W1BC.cyan; w1bGlow(X, key, 0, (sy + top) / 2, -.34, ww, wh, tile, gc);
    if (lit !== 'dark') { w1bSpill(X, 0, sy + .01, .29, ww + .3, .9, gc, 0, .28); w1bT(X, w1bM(0, sy + .02, -.15, -Math.PI / 2, 0, 0), () => w1bSpill(X, 0, .22, 0, ww - .1, .44, gc, 0, .5)); }   /* the room's light on the wall under the sill + across the reveal floor */
    w1bBox(X, 'stone', 0, (sy + top) / 2, -.37, ww, wh, .04, W1BC.stD, 0, 31);                    /* the room's back (never see-through) */
    if (o.ac) { const ay = sy - .62; w1bBox(X, 'metal', .25, ay, .26, .95, .52, .5, W1BC.metL, .04); w1bGlow(X, 'glow', .25, ay, .512, .42, .42, W1BT.fan, W1BC.dim);
      for (let i = 0; i < 4; i++) w1bBox(X, 'metal', -.05 + i * .2 - .3 + .55, ay - .29, .2, .02, .06, .4, W1BC.metD); w1bBar(X, 'metal', [-.15, ay - .2, .1], [-.32, ay - .45, .02], .025, W1BC.metD); w1bBar(X, 'metal', [.65, ay - .2, .1], [.82, ay - .45, .02], .025, W1BC.metD); } } };
/* QUOIN COLUMN (the building's corner): stacked bevelled blocks 1 m tall, alternating long / short in both directions -- the silhouette breaks */
W1BPART.quoin = { w: 1, h: 6, d: 1, build(X, o = {}) { const h = o.h || 6, n = Math.round(h); for (let i = 0; i < n; i++) { const L = i % 2 ? 1.1 : .78, S = i % 2 ? .78 : 1.1, j = (X.rng() - .5) * .04;
    w1bBox(X, 'stone', 0, i + .5, 0, L + j, .96, S - j, i % 3 === 2 ? W1BC.stD : W1BC.stL, .06); } } };
/* COPING RUN (the parapet's cap, L long): coping blocks 1-2 m, a step in height now and then, one chipped; a DENTIL band under it; gold or stone */
W1BPART.coping = { w: 6, h: .9, d: .8, build(X, o = {}) { const L = o.L || 6, col = o.gold ? W1BC.gold : W1BC.stL; let x = -L / 2;
    w1bBox(X, 'stone', 0, .3, -.15, L, .6, .5, W1BC.st, .03, 16);                                 /* the parapet wall it sits on */
    while (x < L / 2 - .01) { const l = Math.min(L / 2 - x, 1 + (X.rng() * 3 | 0) * .5), hh = X.rng() < .18 ? .26 : .34, chip = X.rng() < .1; w1bBox(X, 'stone', x + l / 2, .6 + hh / 2 - (chip ? .06 : 0), -.12, l - .03, hh, .68, col, .05); x += l; }
    for (let k = -L / 2 + .25; k < L / 2 - .1; k += .5) w1bBox(X, 'stone', k, .06, .16, .22, .12, .12, W1BC.stD, 0, 16); } };
/* NEON STRIP (L, horizontal; o.v = vertical): a dark metal U channel, the tube inside (the 'neon' bucket breathes), brackets every 2 m */
W1BPART.neon = { w: 6, h: .3, d: .2, build(X, o = {}) { const L = o.L || 6, col = W1BC[o.col || 'pink'], v = !!o.v;
    if (v) { w1bBox(X, 'metal', 0, L / 2, .07, .16, L, .14, W1BC.metD, .02); w1bGlow(X, o.key || 'neon', 0, L / 2, .142, .075, L - .08, W1BT.tube, col, 0, [.1, 0, .9, 1]); for (let y = 1; y < L; y += 2) w1bBox(X, 'metal', 0, y, .08, .24, .06, .16, W1BC.met); }
    else { if (o.lean) w1bBox(X, 'metal', 0, .1, .07, L, .16, .14, W1BC.metD, 0, 16 | 1 | 2); else w1bBox(X, 'metal', 0, .1, .07, L, .16, .14, W1BC.metD, .02); w1bGlow(X, o.key || 'neon', 0, .1, .142, L - .08, .075, W1BT.tube, col); if (!o.noSpill) w1bSpill(X, 0, .02, .012, L, 1.3, col, 0, .4); if (!o.lean) for (let x = -L / 2 + 1; x < L / 2; x += 2) w1bBox(X, 'metal', x, .1, .08, .06, .24, .16, W1BC.met); } } };
/* SETBACK LEDGE (the tall building's 10 m step, L x d): a thick bevelled slab, stepped corbels under it, a PINK edge light on the lip (the affordance: land here) */
W1BPART.ledge = { w: 6, h: .7, d: 2.4, build(X, o = {}) { const L = o.L || 6, d = o.d || 2.4; w1bBox(X, 'stone', 0, -.2, d / 2, L, .4, d, W1BC.stL, .06);
    w1bBox(X, 'stone', 0, -.48, d / 2 - .1, L - .3, .16, d - .2, W1BC.stD, .03); for (let x = -L / 2 + 1; x < L / 2; x += 2) { w1bBox(X, 'stone', x, -.75, .35, .4, .4, .7, W1BC.st, .04); w1bBox(X, 'stone', x, -1.05, .18, .3, .3, .36, W1BC.stD, .03); }
    w1bBox(X, 'metal', 0, .02, d - .06, L - .1, .06, .1, W1BC.metD); w1bGlow(X, 'neon', 0, -.12, d + .002, L - .2, .07, W1BT.tube, W1BC.pink); w1bSpill(X, 0, -.16, d + .004, L - .2, .24, W1BC.pink, 0, .5); w1bGlow(X, 'glow', 0, .056, d - .06, L - .2, .05, W1BT.flat, W1BC.pink, 0); } };
/* BALCONY (3 m wide, out 1.3 m): a bevelled slab on two stepped corbels, railing (posts, top + mid rails, a kick plate), a lit French door behind in its
   own wall tile, a plant pot, a pink neon line under the slab front */
W1BPART.balcony = { w: 3, h: 3, d: 1.6, build(X, o = {}) { const w = 3, t = .5, dw = 1.3, dh = 2.3;
    w1bBox(X, 'stone', -w / 2 + (w - dw) / 4, 1.5, -t / 2, (w - dw) / 2, 3, t, W1BC.st, 0, 0); w1bBox(X, 'stone', w / 2 - (w - dw) / 4, 1.5, -t / 2, (w - dw) / 2, 3, t, W1BC.st, 0, 0); w1bBox(X, 'stone', 0, (dh + 3) / 2, -t / 2, dw, 3 - dh, t, W1BC.st, 0, 8);
    w1bGlow(X, 'glow', 0, dh / 2, -.32, dw, dh, W1BT.doorG, o.lit === 'pink' ? W1BC.pink : W1BC.warm); w1bBox(X, 'stone', 0, dh / 2, -.35, dw, dh, .04, W1BC.stD, 0, 31);
    w1bBox(X, 'metal', 0, dh / 2, -.28, .05, dh, .05, W1BC.metD); w1bBox(X, 'stone', 0, dh + .12, .04, dw + .3, .24, .14, W1BC.stD, .03);
    const D = 1.3; w1bBox(X, 'stone', 0, -.1, D / 2, w, .2, D, W1BC.stL, .05); for (const sx of [-1, 1]) { w1bBox(X, 'stone', sx * 1.05, -.38, .35, .32, .36, .7, W1BC.st, .04); w1bBox(X, 'stone', sx * 1.05, -.66, .18, .24, .22, .36, W1BC.stD, .03); }
    w1bGlow(X, 'neon', 0, -.12, D + .003, w - .2, .06, W1BT.tube, W1BC.pink);
    for (let x = -w / 2 + .08; x <= w / 2 - .07; x += .36) w1bBox(X, 'metal', x, .5, D - .08, .045, 1, .045, W1BC.met);
    for (const z of [.15, .55, .95]) for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (w / 2 - .08), .5, z, .045, 1, .045, W1BC.met);
    w1bBox(X, 'metal', 0, 1.02, D - .08, w, .07, .08, W1BC.metL, .015); w1bBox(X, 'metal', 0, .55, D - .08, w, .035, .035, W1BC.met); w1bBox(X, 'metal', 0, .1, D - .08, w, .16, .03, W1BC.metD);
    for (const sx of [-1, 1]) { w1bBox(X, 'metal', sx * (w / 2 - .08), 1.02, D / 2 - .04, .07, .07, D - .08, W1BC.metL, .015); w1bBox(X, 'metal', sx * (w / 2 - .08), .55, D / 2, .035, .035, D, W1BC.met); }
    w1bCyl(X, 'stone', 1, 0, .4, .2, .26, .34, 8, W1BC.pot); for (let i = 0; i < 5; i++) w1bBox(X, 'metal', 1 + (X.rng() - .5) * .3, .42 + X.rng() * .3, .4 + (X.rng() - .5) * .3, .16, .16 + X.rng() * .2, .16, W1BC.leaf, .03); } };
/* FIRE ESCAPE (o.n storeys of 3 m, 4.2 m wide, off the wall 1.3 m): grated landings with railings, zigzag stair flights between them (stringers + treads),
   wall brackets, a drop ladder from the first landing (it works later: the bottom rungs slide down when she is near) */
W1BPART.fire = { w: 4.4, h: 9, d: 1.5, build(X, o = {}) { const n = o.n || 3, sh = 3, w = 4.2, D = 1.2, z0 = .1;
    for (let k = 1; k <= n; k++) { const y = k * sh - .1; w1bBox(X, 'metal', 0, y, z0 + D / 2, w, .08, D, W1BC.metD); for (let x = -w / 2 + .3; x < w / 2; x += .3) w1bBox(X, 'metal', x, y + .045, z0 + D / 2, .03, .01, D - .05, W1BC.met);   /* the grate slats */
      w1bBar(X, 'metal', [-w / 2 + .2, y - .05, z0 + D - .1], [-w / 2 + .2, y - .9, z0 + .02], .06, W1BC.metD); w1bBar(X, 'metal', [w / 2 - .2, y - .05, z0 + D - .1], [w / 2 - .2, y - .9, z0 + .02], .06, W1BC.metD);
      for (let x = -w / 2 + .04; x <= w / 2; x += .6) w1bBox(X, 'metal', x, y + .5, z0 + D - .04, .04, 1, .04, W1BC.met); w1bBox(X, 'metal', 0, y + 1, z0 + D - .04, w, .05, .05, W1BC.metL); w1bBox(X, 'metal', 0, y + .5, z0 + D - .04, w, .03, .03, W1BC.met);
      for (const sx of [-1, 1]) { w1bBox(X, 'metal', sx * (w / 2 - .02), y + 1, z0 + D / 2, .05, .05, D, W1BC.metL); w1bBox(X, 'metal', sx * (w / 2 - .02), y + .5, z0 + D - .04 - D / 2 + .02, .04, 1, .04, W1BC.met); }
      if (k < n) { const dir = k % 2 ? 1 : -1, xa = -dir * (w / 2 - .4), xb = dir * (w / 2 - .4), ya = y, yb = y + sh, zs = z0 + .55, steps = 9;   /* the flight: on the inner half of the landing */
        for (const dz of [-.36, .36]) w1bBar(X, 'metal', [xa, ya + .05, zs + dz], [xb, yb + .05, zs + dz], .07, W1BC.metD);
        for (let s = 1; s < steps; s++) { const f = s / steps; w1bBox(X, 'metal', xa + (xb - xa) * f, ya + (yb - ya) * f + .04, zs, .26, .04, .72, W1BC.met); }
        w1bBar(X, 'metal', [xa, ya + 1, zs - .38], [xb, yb + 1, zs - .38], .04, W1BC.metL); } }
    for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * .55, sh - 1.3, z0 + D - .2, .05, 2.4, .05, W1BC.metL); for (let y = sh - 2.4; y < sh - .2; y += .3) w1bBox(X, 'metal', 0, y, z0 + D - .2, 1.1, .035, .035, W1BC.met); } };
/* ROOF AC UNIT (1.6 x 0.9 x 1.1): a bevelled box, side louvres, a lit grille, its FAN under a ring guard (the blades = one instance of the fan batch: they spin) */
W1BPART.ac = { w: 1.7, h: 1.2, d: 1.2, build(X, o = {}) { w1bBox(X, 'metal', 0, .45, 0, 1.6, .9, 1.1, W1BC.metL, .06); w1bBox(X, 'metal', 0, .04, 0, 1.7, .08, 1.2, W1BC.metD, .02);
    for (let i = 0; i < 6; i++) w1bBox(X, 'metal', -.55 + i * .22, .5, .56, .14, .62, .03, W1BC.metD); w1bGlow(X, 'glow', .6, .45, .556, .22, .5, W1BT.grille, W1BC.cyan);
    w1bCyl(X, 'metal', 0, .9, 0, .42, .42, .14, 12, W1BC.metD, 0); for (let a = 0; a < 4; a++) w1bBar(X, 'metal', [Math.cos(a * 1.571) * .42, 1.04, Math.sin(a * 1.571) * .42], [-Math.cos(a * 1.571) * .42, 1.04, -Math.sin(a * 1.571) * .42], .02, W1BC.met);
    w1bT(X, w1bM(0, .905, 0, -Math.PI / 2, 0, 0), () => w1bGlow(X, 'glow', 0, 0, 0, .8, .8, W1BT.fan, W1BC.dim));
    X.anim.fan.push(new THREE.Matrix4().copy(X.M).multiply(w1bM(0, 1, 0)));
    w1bBar(X, 'metal', [-.6, .3, -.55], [-.6, .05, -1.1], .08, W1BC.metD); w1bBox(X, 'metal', -.6, .04, -1.1, .14, .08, .14, W1BC.metD); } };
/* WATER TANK on legs: a faceted drum with 3 bands, a cone roof + hatch, 4 legs + cross braces, a side ladder, a cyan neon band (a strip, not a disc) */
W1BPART.tank = { w: 2.6, h: 4.4, d: 2.6, build(X, o = {}) { const r = o.r || 1.1, y0 = o.leg || 1.6, H = o.H || 2.2, n0 = X.B.neon.u.length; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { w1bBox(X, 'metal', sx * .75, y0 / 2, sz * .75, .14, y0, .14, W1BC.metD); }
    for (const [a, b] of [[[-.75, .2, -.75], [.75, y0 - .1, -.75]], [[.75, .2, -.75], [-.75, y0 - .1, -.75]], [[-.75, .2, .75], [.75, y0 - .1, .75]], [[-.75, .2, -.75], [-.75, y0 - .1, .75]], [[.75, .2, .75], [.75, y0 - .1, -.75]]]) w1bBar(X, 'metal', a, b, .05, W1BC.met);
    w1bBox(X, 'metal', 0, y0 - .05, 0, 1.9, .1, 1.9, W1BC.metD, .02); w1bCyl(X, 'metal', 0, y0, 0, r, r, H, 12, W1BC.rust, 1);
    for (const f of [.15, .5, .85]) w1bCyl(X, 'metal', 0, y0 + H * f - .05, 0, r + .04, r + .04, .1, 12, W1BC.metD, 0);
    w1bCyl(X, 'neon', 0, y0 + H * .68, 0, r + .05, r + .05, .07, 12, W1BC.cyan, 0);   /* (its uv goes onto the tube tile: w1bTubeUV) */
    w1bCyl(X, 'metal', 0, y0 + H, 0, r + .06, .12, .55, 12, W1BC.metD, 1); w1bBox(X, 'metal', .35, y0 + H + .22, 0, .3, .08, .3, W1BC.met, .02);
    for (const sx of [-.2, .2]) w1bBox(X, 'metal', sx, y0 + H / 2, r + .12, .04, H + .4, .04, W1BC.met); for (let y = y0 + .1; y < y0 + H + .2; y += .3) w1bBox(X, 'metal', 0, y, r + .12, .4, .03, .03, W1BC.met); w1bTubeUV(X.B.neon, n0); } };
/* a WATER TOWER: the tank, bigger, high on its legs (o.leg 3.4 m), a ladder up the legs */
W1BPART.wtower = { w: 3.4, h: 7, d: 3.4, build(X, o = {}) { W1BPART.tank.build(X, { r: 1.45, leg: 3.4, H: 2.8 }); for (const sx of [-.2, .2]) w1bBox(X, 'metal', sx, 1.7, 1.6, .04, 3.4, .04, W1BC.met); for (let y = .3; y < 3.4; y += .3) w1bBox(X, 'metal', 0, y, 1.6, .4, .03, .03, W1BC.met); } };
/* ANTENNA MAST (5 m): a 3-rail lattice with rungs + diagonals, cross arms with dipoles, guy wires to the roof, a RED BEACON at the tip (the 'blink' bucket) */
W1BPART.antenna = { w: 1.6, h: 5.6, d: 1.6, build(X, o = {}) { const H = o.h || 5, R = .16, rail = i => [Math.cos(i * 2.094) * R, Math.sin(i * 2.094) * R];
    w1bBox(X, 'metal', 0, .05, 0, .6, .1, .6, W1BC.metD, .02); for (let i = 0; i < 3; i++) { const [x, z] = rail(i); w1bBox(X, 'metal', x, H / 2, z, .04, H, .04, W1BC.met); }
    for (let y = .4; y < H; y += .5) for (let i = 0; i < 3; i++) { const [x0, z0] = rail(i), [x1, z1] = rail(i + 1); w1bBar(X, 'metal', [x0, y, z0], [x1, y + .45, z1], .02, W1BC.metD); }
    for (const [y, L] of [[H - .4, 1.3], [H - 1.1, .9]]) { w1bBox(X, 'metal', 0, y, 0, L, .04, .04, W1BC.metL); for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * L / 2, y + .2, 0, .03, .45, .03, W1BC.met); }
    w1bBox(X, 'metal', 0, H + .25, 0, .03, .5, .03, W1BC.metL); w1bBox(X, 'metal', 0, H + .52, 0, .1, .08, .1, W1BC.metD); w1bBox(X, 'blink', 0, H + .62, 0, .09, .12, .09, W1BC.red);
    for (const [gx, gz] of [[1.6, 0], [-.8, 1.4], [-.8, -1.4]]) w1bBar(X, 'metal', [gx * .15, H * .7, gz * .15], [gx, .03, gz], .012, W1BC.metL); } };
/* SATELLITE DISH: a pedestal + yoke (static), the dish head (an instance of the dish batch: it sweeps slowly) */
W1BPART.dish = { w: 1.8, h: 2, d: 1.8, build(X, o = {}) { w1bCyl(X, 'metal', 0, 0, 0, .3, .22, .2, 8, W1BC.metD); w1bCyl(X, 'metal', 0, .2, 0, .09, .09, .8, 8, W1BC.met); w1bBox(X, 'metal', 0, 1.02, 0, .34, .1, .2, W1BC.metD, .02);
    X.anim.dish.push(new THREE.Matrix4().copy(X.M).multiply(w1bM(0, 1.1, 0))); } };
/* VENT STACK: three pipes (one bent over), mushroom caps, flanges, a lit grille box at the foot */
W1BPART.vents = { w: 1.6, h: 1.8, d: 1, build(X, o = {}) { w1bBox(X, 'metal', 0, .2, 0, 1.4, .4, .8, W1BC.metD, .04); w1bGlow(X, 'glow', 0, .2, .402, .9, .22, W1BT.grille, W1BC.pink);
    for (const [x, h] of [[-.45, 1.3], [0, 1.7]]) { w1bCyl(X, 'metal', x, .4, 0, .14, .14, h - .4, 8, W1BC.met); w1bCyl(X, 'metal', x, .4, 0, .2, .2, .06, 8, W1BC.metD); w1bCyl(X, 'metal', x, h, 0, .3, .16, .16, 8, W1BC.metD); }
    w1bCyl(X, 'metal', .45, .4, 0, .12, .12, .7, 8, W1BC.rust); w1bT(X, w1bM(.45, 1.16, 0, 0, 0, Math.PI / 2), () => w1bCyl(X, 'metal', -.06, -.06, 0, .12, .12, .5, 8, W1BC.rust)); w1bCyl(X, 'metal', .45, 1.04, 0, .14, .14, .12, 8, W1BC.metD); } };
/* ROOF ACCESS HUT (2.6 x 2.4 x 2.6): bevelled stone, an overhanging slab, a steel door with a keypad and a light bar, a vent grille, a lamp */
W1BPART.hut = { w: 2.8, h: 2.8, d: 2.8, build(X, o = {}) { w1bBox(X, 'stone', 0, 1.2, 0, 2.6, 2.4, 2.6, W1BC.st, .08); w1bBox(X, 'stone', 0, 2.5, .05, 2.9, .2, 2.9, W1BC.stL, .05);
    w1bBox(X, 'metal', 0, 1.05, 1.31, 1, 2.05, .06, W1BC.metL, .02); for (const y of [.5, 1.05, 1.6]) w1bBox(X, 'metal', 0, y, 1.345, .8, .03, .02, W1BC.metD); w1bBox(X, 'metal', .38, 1.05, 1.36, .06, .2, .05, W1BC.metD);
    w1bGlow(X, 'glow', .75, 1.2, 1.302, .2, .28, W1BT.keypad, W1BC.cyan); w1bGlow(X, 'neon', 0, 2.2, 1.302, 1.1, .06, W1BT.tube, W1BC.cyan); w1bSpill(X, 0, 2.17, 1.304, 1.3, 1, W1BC.cyan, 0, .3); w1bGlow(X, 'glow', -1.302, 1.6, .3, .8, .5, W1BT.grille, W1BC.dim, -Math.PI / 2);
    w1bBox(X, 'metal', 0, 2.3, 1.42, .5, .08, .26, W1BC.metD, .02); w1bGlow(X, 'glow', 0, 2.255, 1.45, .4, .2, W1BT.lamp, W1BC.white, 0); } };
/* AWNING (3.2 m wide, out 1.4 m): ribbed sheet on a slant (pink-painted metal), a tube frame, two arms to the wall, a cyan neon line along its lip */
W1BPART.awning = { w: 3.2, h: 1, d: 1.5, build(X, o = {}) { const w = o.w || 3.2, D = 1.4, sl = .36, col = o.col ? W1BC[o.col] : W1BC.pinkM;
    w1bT(X, w1bM(0, 0, 0, sl, 0, 0), () => { w1bBox(X, 'metal', 0, 0, D / 2, w, .05, D, col, .01); for (let x = -w / 2 + .2; x < w / 2; x += .4) w1bBox(X, 'metal', x, .04, D / 2, .08, .05, D, col); });
    const ly = -Math.sin(sl) * D, lz = Math.cos(sl) * D; w1bPoly(X, 'metal', [new THREE.Vector3(-w / 2, 0, 0), new THREE.Vector3(-w / 2, ly, lz), new THREE.Vector3(-w / 2, ly - .25, lz)], col);
    w1bPoly(X, 'metal', [new THREE.Vector3(w / 2, ly - .25, lz), new THREE.Vector3(w / 2, ly, lz), new THREE.Vector3(w / 2, 0, 0)], col);
    w1bBox(X, 'metal', 0, ly - .12, lz, w + .06, .26, .05, col, .01); w1bGlow(X, 'neon', 0, ly - .12, lz + .03, w - .1, .06, W1BT.tube, W1BC.cyan); w1bSpill(X, 0, -.85, .01, w, 1.4, W1BC.pink, 0, .3);
    for (const sx of [-1, 1]) w1bBar(X, 'metal', [sx * (w / 2 - .1), -.8, .02], [sx * (w / 2 - .1), ly - .05, lz - .1], .05, W1BC.metD); w1bBox(X, 'metal', 0, .06, .04, w, .12, .08, W1BC.metD); } };
/* BLADE SIGN (vertical, off the wall): a metal frame on two brackets, glyph faces on both sides (the 'flick' bucket: it stutters), caps top + bottom */
W1BPART.blade = { w: 1.2, h: 3.4, d: .4, build(X, o = {}) { const H = o.h || 3, W = .7, T = .22, off = .55, tile = W1BT.vsign[o.t || 0], col = W1BC[o.col || 'pink'];
    for (const y of [.3, H - .3]) w1bBox(X, 'metal', off / 2, y, 0, off + .1, .08, .08, W1BC.metD); w1bBox(X, 'metal', off + W / 2, H / 2, 0, W + .08, H + .08, T, W1BC.metD, .03);
    for (const s of [-1, 1]) w1bGlow(X, o.key || 'flick', off + W / 2, H / 2, s * (T / 2 + .004), W - .1, H - .12, tile, col, s > 0 ? 0 : Math.PI);
    w1bBox(X, 'metal', off + W / 2, H + .08, 0, W + .2, .08, T + .1, W1BC.met, .02); w1bBox(X, 'metal', off + W / 2, -.04, 0, W + .2, .08, T + .1, W1BC.met, .02); } };
/* BOX SIGN (3 x 0.8 over a door): a bevelled housing, its lettered face, four little lamp hoods along the top */
W1BPART.boxsign = { w: 3.2, h: 1, d: .5, build(X, o = {}) { const W = o.w || 3, tile = W1BT.sign[o.t || 0]; w1bBox(X, 'metal', 0, .4, .18, W, .8, .36, W1BC.metD, .04);
    w1bGlow(X, o.key || 'glow', 0, .4, .362, W - .16, .64, tile, W1BC[o.col || 'cyan'], 0, [.04, .25, .96, .75]);
    for (let i = 0; i < 4; i++) { const x = -W / 2 + .35 + i * (W - .7) / 3; w1bBar(X, 'metal', [x, .8, .2], [x, .95, .5], .03, W1BC.met); w1bBox(X, 'metal', x, .95, .5, .16, .06, .12, W1BC.metD); } } };
/* DOOR (in its 3 x 3.2 wall tile): a deep stepped frame, a steel door (panel lines, a kick plate, a handle), a lit keypad, a cyan light bar over it, a step */
W1BPART.door = { w: 3, h: 3.2, d: .8, build(X, o = {}) { const w = 3, h = 3.2, t = .5, dw = 1.3, dh = 2.3;
    w1bBox(X, 'stone', -w / 2 + (w - dw) / 4, h / 2, -t / 2, (w - dw) / 2, h, t, W1BC.st, 0, 0); w1bBox(X, 'stone', w / 2 - (w - dw) / 4, h / 2, -t / 2, (w - dw) / 2, h, t, W1BC.st, 0, 0); w1bBox(X, 'stone', 0, (dh + h) / 2, -t / 2, dw, h - dh, t, W1BC.st, 0, 8);
    for (const sx of [-1, 1]) w1bBox(X, 'stone', sx * (dw / 2 + .12), dh / 2 + .1, .06, .24, dh + .2, .12, W1BC.stL, .03); w1bBox(X, 'stone', 0, dh + .28, .07, dw + .6, .3, .14, W1BC.stL, .04);
    w1bBox(X, 'metal', 0, dh / 2, -.3, dw, dh, .08, W1BC.met, .02); for (const y of [.35, 1.15, 1.95]) w1bBox(X, 'metal', 0, y, -.255, dw - .25, .5, .02, W1BC.metD, .005); w1bBox(X, 'metal', dw / 2 - .18, 1.05, -.24, .05, .26, .06, W1BC.metL);
    w1bGlow(X, 'glow', dw / 2 + .45, 1.25, .002, .2, .28, W1BT.keypad, W1BC.cyan); w1bGlow(X, 'neon', 0, dh + .5, .002, dw + .4, .07, W1BT.tube, W1BC.cyan); w1bSpill(X, 0, dh + .46, .004, dw + .5, 1.2, W1BC.cyan, 0, .35);
    w1bBox(X, 'stone', 0, .08, .25, dw + .5, .16, .5, W1BC.stL, .04); w1bGlow(X, 'glow', -dw / 2 - .45, 2, .002, .28, .2, W1BT.text, W1BC.white); } };
/* ROLL SHUTTER SHOP FRONT (3.4 x 3.2): a big opening onto a lit SHOP (the interior is built: floor, back wall + shelves tile, side walls, a counter), the shutter
   housing on top, the ribbed shutter (one instance of the shutter batch: it rolls up when she comes close -- here it cycles) */
W1BPART.shop = { w: 3.4, h: 3.2, d: 2.6, build(X, o = {}) { const w = 3.4, h = 3.2, t = .5, ow = 2.8, oh = 2.5, D = 2.2;
    for (const sx of [-1, 1]) w1bBox(X, 'stone', sx * (w / 2 - (w - ow) / 4), h / 2, -t / 2, (w - ow) / 2, h, t, W1BC.st, 0, 0); w1bBox(X, 'stone', 0, (oh + h) / 2, -t / 2, ow, h - oh, t, W1BC.st, 0, 8);
    w1bBox(X, 'stone', 0, .02, -D / 2, ow, .04, D, W1BC.stD, 0, 4); w1bGlow(X, 'glow', 0, oh / 2, -D + .02, ow, oh, W1BT.shop, W1BC.warm); w1bT(X, w1bM(0, .012, 0, -Math.PI / 2, 0, 0), () => w1bSpill(X, 0, 0, 0, ow, 2.4, W1BC.warm, Math.PI, .42));   /* the shop's light on the pavement */ w1bBox(X, 'stone', 0, oh / 2, -D, ow, oh, .04, W1BC.stD, 0, 63 ^ 32);
    for (const sx of [-1, 1]) w1bBox(X, 'stone', sx * (ow / 2 - .02), oh / 2, -D / 2, .04, oh, D, W1BC.stD, 0, sx > 0 ? 2 : 1); w1bBox(X, 'stone', 0, oh - .02, -D / 2, ow, .04, D, W1BC.stD, 0, 8);
    w1bT(X, w1bM(0, oh - .045, -D / 2, Math.PI / 2, 0, 0), () => w1bGlow(X, 'glow', 0, 0, 0, 1.6, .3, W1BT.lamp, W1BC.white));
    w1bBox(X, 'metal', .3, .5, -1, 1.6, 1, .5, W1BC.metD, .03); w1bGlow(X, 'glow', .3, .75, -.745, 1.4, .3, W1BT.text, W1BC.cyan);
    w1bBox(X, 'metal', 0, oh + .2, .14, ow + .2, .4, .32, W1BC.metD, .04); w1bGlow(X, 'neon', 0, oh + .2, .302, ow, .06, W1BT.tube, W1BC.pink); w1bSpill(X, 0, oh + .17, .304, ow, .35, W1BC.pink, 0, .4); for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (ow / 2 + .03), oh / 2, .06, .08, oh, .1, W1BC.met);
    X.anim.shutter.push({ m: new THREE.Matrix4().copy(X.M).multiply(w1bM(0, oh, .06)), h: oh, w: ow, k: 0 }); } };
/* (the BROKEN CORNER part is gone: a broken corner is now a real blast on the cell walls -- STEP 2 below) */
/* DRAINPIPE (o.h tall): a faceted pipe, brackets every 1.5 m, an elbow + a hopper head at the top, a shoe at the foot */
W1BPART.pipe = { w: .5, h: 6, d: .5, build(X, o = {}) { const H = o.h || 6; w1bCyl(X, 'metal', 0, .15, .16, .07, .07, H - .5, 6, W1BC.metD); w1bCyl(X, 'metal', 0, H - .45, .16, .07, .12, .2, 6, W1BC.met); w1bBox(X, 'metal', 0, H - .15, .14, .34, .3, .3, W1BC.met, .03);
    for (let y = 1; y < H - .5; y += 1.5) w1bBox(X, 'metal', 0, y, .08, .22, .06, .18, W1BC.met); w1bT(X, w1bM(0, .15, .16, Math.PI / 2, 0, 0), () => w1bCyl(X, 'metal', 0, 0, 0, .08, .08, .25, 6, W1BC.metD)); } };
// the moving parts' own geometry (built once in a scratch context: one InstancedMesh per type)
function w1bAnimGeo() { if (W1B.geo.fan) return W1B.geo; const mk = fn => { const X = w1bX(9); fn(X); return w1bGeom(X.B.metal); };
  W1B.geo.fan = mk(X => { w1bCyl(X, 'metal', 0, -.08, 0, .09, .09, .12, 8, W1BC.metD); for (let a = 0; a < 5; a++) w1bT(X, w1bM(0, -.04, 0, 0, a * 1.2566, 0), () => w1bT(X, w1bM(.2, 0, 0, .35, 0, 0), () => w1bBox(X, 'metal', 0, 0, 0, .34, .02, .12, W1BC.metL))); });
  W1B.geo.dish = mk(X => { w1bT(X, w1bM(0, .25, 0, -.9, 0, 0), () => { w1bCyl(X, 'metal', 0, 0, 0, .1, .85, .22, 12, W1BC.metL, 1); w1bCyl(X, 'metal', 0, -.06, 0, .12, .12, .08, 8, W1BC.metD);
      for (let a = 0; a < 3; a++) w1bBar(X, 'metal', [Math.cos(a * 2.094) * .78, .22, Math.sin(a * 2.094) * .78], [0, .78, 0], .025, W1BC.met); w1bBox(X, 'metal', 0, .8, 0, .1, .14, .1, W1BC.metD); }); w1bBox(X, 'metal', 0, 0, 0, .1, .5, .1, W1BC.met); });
  W1B.geo.shutter = mk(X => { for (let i = 0; i < 10; i++) w1bBox(X, 'metal', 0, -(i + .5) / 10, 0, 1, .085, .05, i % 2 ? W1BC.met : W1BC.metL, .01); w1bBox(X, 'metal', 0, -.99, .01, 1, .03, .07, W1BC.metD); });
  return W1B.geo; }
// fix the tank's neon band uv onto the tube tile (a cylinder's projected uv would read the stone/metal way): remap the last n glow-family verts to the tube rect
function w1bTubeUV(B, n0) { const [u0, v0, u1, v1] = w1bUV(W1BT.tube); for (let i = n0; i < B.u.length; i += 2) { const k = (i - n0) / 2 % 6; B.u[i] = u0 + (u1 - u0) * ((k === 1 || k === 2 || k === 4) ? 1 : 0); B.u[i + 1] = (k === 2 || k === 4 || k === 5) ? v1 : v0; } }
// ---------------------------------------------------------------- A BATCH: buckets -> meshes (one per material) + the instanced moving parts
function w1bBatch(X, name) { const M = w1bMats(), G = w1bAnimGeo(), root = new THREE.Group(); root.name = 'w1b ' + (name || 'batch'); const meshes = [];
  for (const k of W1BKEYS) { const g = w1bGeom(X.B[k]); if (!g) continue; const m = new THREE.Mesh(g, M[k]); m.name = 'w1b ' + k; m.castShadow = k === 'stone' || k === 'metal'; m.receiveShadow = k === 'stone' || k === 'metal'; root.add(m); meshes.push(m); }
  const inst = {}; for (const [k, list] of Object.entries(X.anim)) { if (!list.length) continue; const im = new THREE.InstancedMesh(G[k], M.metal, list.length); im.name = 'w1b ' + k; im.castShadow = true;
    list.forEach((e, i) => im.setMatrixAt(i, e.m || e)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.computeBoundingSphere(); im.frustumCulled = false; root.add(im); meshes.push(im); inst[k] = { im, list, ph: list.map((_, i) => i * 1.7) }; }
  const Bt = { root, meshes, inst, X, name, sockets: X.sockets }; W1B.batches.push(Bt); return Bt; }
function w1bStat(Bt) { let draws = 0, tris = 0; for (const m of Bt.meshes) { draws++; const g = m.geometry, t = (g.index ? g.index.count : g.getAttribute('position').count) / 3; tris += m.isInstancedMesh ? t * m.count : t; } return { draws, tris: Math.round(tris) }; }
// ---- the motion: flick / neon / blink colours (shared by every batch), fans, dishes, shutters (per batch)
const W1B_Q = new THREE.Matrix4(), W1B_R = new THREE.Matrix4(), W1B_S = new THREE.Matrix4();
function w1bTick(dt) { if (!W1B.mats || W1B.still) return; const t = W1B.t += dt, M = W1B.mats;
  const fl = (Math.sin(t * 23) > .2 && Math.sin(t * 3.1) > -.6) || (t % 7) > 1.1 ? 1 : .18; M.flick.color.setScalar((t % 11) < 2.2 ? fl : 1);          /* mostly steady, a stutter every few s */
  M.neon.color.setScalar(.82 + .18 * Math.sin(t * 1.6) + ((t % 9) < .12 ? -.5 : 0));                                                                 /* a slow breath, one dip now and then */
  M.blink.color.setScalar((t % 1.6) < .22 ? 1.6 : .12);                                                                                            /* the aviation beacon */
  const md = typeof TIME !== 'undefined' ? TIME.mode : 'DAY', nk = md === 'NIGHT' ? 1 : md === 'DAY' ? 0 : .6; W1B.nk = (W1B.nk === undefined ? nk : W1B.nk + (nk - W1B.nk) * Math.min(1, dt * 2));
  M.stone.emissiveIntensity = .1 + .62 * W1B.nk; M.metal.emissiveIntensity = .08 + .5 * W1B.nk; M.spill.color.setScalar(.35 + .65 * W1B.nk);
  const P = typeof player !== 'undefined' && player ? player.pos : null;
  const cam = typeof camera !== 'undefined' ? camera.position : null;
  for (const Bt of W1B.batches) { const I = Bt.inst;
    /* the FAR LOD (a block's dressing): past W1B.lodFar m (from its edge) only the glows stay -- windows, neon, signs read the building; the stone / metal detail,
       the spill, the beacons and the moving parts go (perf DEBUG: W1 BLD FAR LOD). The cells are the game's shards (their own culling). */
    if (Bt.ctr && cam) { const far = W1B.lod !== false && cam.distanceTo(Bt.ctr) - Bt.rad > W1B.lodFar; if (far !== Bt.far) { Bt.far = far; for (const m of Bt.meshes) { const k = m.name.slice(4); m.visible = !far || k === 'glow' || k === 'flick' || k === 'neon'; } } if (far) continue; }
    if (I.fan) { I.fan.list.forEach((m0, i) => { W1B_R.makeRotationY(t * (9 + (i % 3) * 2.5) + I.fan.ph[i]); I.fan.im.setMatrixAt(i, W1B_Q.copy(m0).multiply(W1B_R)); }); I.fan.im.instanceMatrix.needsUpdate = true; }
    if (I.dish) { I.dish.list.forEach((m0, i) => { W1B_R.makeRotationY(Math.sin(t * .23 + I.dish.ph[i]) * .9 + I.dish.ph[i]); I.dish.im.setMatrixAt(i, W1B_Q.copy(m0).multiply(W1B_R)); }); I.dish.im.instanceMatrix.needsUpdate = true; }
    if (I.shutter) { I.shutter.list.forEach((s, i) => { const at = new THREE.Vector3().setFromMatrixPosition(s.m); const near = P ? P.distanceTo(at) < 7 : false, cyc = W1B.sb && !Bt.city ? (Math.sin(t * .5 + i) > 0) : near;
        s.k += ((cyc ? 1 : 0) - s.k) * Math.min(1, dt * 1.8); const hh = Math.max(.06, 1 - s.k); W1B_S.makeScale(s.w, s.h * hh, 1); I.shutter.im.setMatrixAt(i, W1B_Q.copy(s.m).multiply(W1B_S)); }); I.shutter.im.instanceMatrix.needsUpdate = true; } } }
// ---------------------------------------------------------------- THE PARTS SHEET (?sb=w1bld): every part on a shelf, 4 rows, its draws / tris on its label
const W1BSHELF = [
  ['WINDOWS', [['bay', { lit: 'cyan', tile: 0 }, 'BAY cyan'], ['bay', { lit: 'pink', tile: 1 }, 'BAY pink'], ['bay', { lit: 'warm', tile: 3 }, 'BAY warm'], ['bay', { lit: 'flick', tile: 2 }, 'BAY flicker'], ['bay', { lit: 'dark' }, 'BAY dark'], ['bay', { lit: 'cyan', ac: true, tile: 5 }, 'BAY + AC']]],
  ['ENTRANCES', [['door', {}, 'DOOR'], ['shop', {}, 'SHOP + SHUTTER'], ['balcony', {}, 'BALCONY'], ['awning', {}, 'AWNING pink'], ['awning', { col: 'cyanM' }, 'AWNING cyan']]],
  ['TRIM', [['quoin', { h: 6 }, 'QUOIN COLUMN'], ['coping', { L: 6 }, 'COPING stone'], ['coping', { L: 6, gold: true }, 'COPING gold'], ['ledge', { L: 6 }, 'LEDGE (10 m)'], ['pipe', { h: 6 }, 'DRAINPIPE']]],
  ['NEON + SIGNS', [['neon', { L: 5, col: 'pink' }, 'NEON pink'], ['neon', { L: 5, col: 'cyan' }, 'NEON cyan'], ['neon', { L: 4, col: 'pink', v: true }, 'NEON vertical'], ['blade', { t: 0, col: 'pink' }, 'BLADE SIGN'], ['blade', { t: 1, col: 'cyan', key: 'glow' }, 'BLADE SIGN 2'], ['boxsign', { t: 0, col: 'cyan' }, 'BOX SIGN'], ['boxsign', { t: 1, col: 'pink', key: 'flick' }, 'BOX SIGN 2']]],
  ['BIG', [['fire', { n: 3 }, 'FIRE ESCAPE']]],
  ['ROOF', [['ac', {}, 'AC UNIT (fan)'], ['tank', {}, 'WATER TANK'], ['antenna', {}, 'ANTENNA'], ['dish', {}, 'DISH (sweeps)'], ['vents', {}, 'VENT STACK'], ['hut', {}, 'ROOF HUT']]] ];
const W1B_ROWZ = 16;   /* shelf rows every 16 m (each its own batch: the shots isolate a row) */
function w1bSheet(c, Y) { const parts = W1B.parts = [], labels = [], rows = W1B.rows = [];
  W1BSHELF.forEach(([row, list], ri) => { const X = w1bX(41 + ri), z = c.z + 8 + ri * W1B_ROWZ, gap = 2.4, tot = list.reduce((s, [k]) => s + Math.max(3, W1BPART[k].w) + gap, -gap); let x = c.x - tot / 2;
    for (const [k, o, lab] of list) { const P = W1BPART[k], w = Math.max(3, P.w), px = x + w / 2, sd = Math.max(2.6, P.d + 1.6); X.uo = [ri * 1.3, k.length * .7]; X.y0 = Y;
      w1bT(X, w1bM(px, Y, z), () => { w1bBox(X, 'metal', 0, .08, .2, w + 1.2, .16, sd, W1BC.metD, .04); w1bT(X, w1bM(0, .081, .2 - sd / 2 - .001, 0, Math.PI, 0), () => w1bGlow(X, 'glow', 0, 0, 0, w + 1, .05, W1BT.flat, W1BC.cyan)); });
      const before = w1bTris(X), nb = { fan: X.anim.fan.length, dish: X.anim.dish.length, shutter: X.anim.shutter.length }; X.y0 = Y + .16; const gl0 = X.B.neon.u.length;
      w1bT(X, w1bM(px, Y + .16 + (k === 'ledge' ? 1.2 : k === 'balcony' ? 1 : 0), z, 0, Math.PI, 0), () => P.build(X, Object.assign({}, o)));   /* turned to face her (-Z): the parts' fronts are +Z */
      if (k === 'tank') w1bTubeUV(X.B.neon, gl0);
      const after = w1bTris(X), d = {}; let tris = 0, draws = 0; for (const b of W1BKEYS) { const n = after[b] - before[b]; if (n > 0) { d[b] = n; tris += n; draws++; } }
      for (const a of ['fan', 'dish', 'shutter']) { const n = X.anim[a].length - nb[a]; if (n > 0) { draws++; d[a] = n + ' inst'; } }
      parts.push({ part: k, label: lab, row, draws, tris, buckets: d, at: [px, Y, z] }); labels.push({ lab, draws, tris, x: px, z: z + .2 - sd / 2 - .35, ri });
      x += w + gap; }
    const Bt = w1bBatch(X, 'shelf ' + row); scene.add(Bt.root); rows.push({ name: row, root: Bt.root, z, w: tot, Bt }); });
  /* the labels (sandbox only): one canvas, one mesh, small plates tilted up at the shelf front */
  const N = 64, cv = document.createElement('canvas'); cv.width = 512; cv.height = N * labels.length; const g = cv.getContext('2d'); g.fillStyle = '#0a0812'; g.fillRect(0, 0, cv.width, cv.height);
  labels.forEach((L, i) => { g.fillStyle = '#e8f4ff'; g.font = 'bold 28px sans-serif'; g.fillText(L.lab, 10, i * N + 28); g.fillStyle = '#ff7fd0'; g.font = '20px monospace'; g.fillText(L.draws + ' draw' + (L.draws > 1 ? 's' : '') + ' alone · ' + L.tris + ' tris', 10, i * N + 54); });
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const P = [], U = [];
  labels.forEach((L, i) => { const w = 2.2, h = w / 512 * N, x0 = L.x + w / 2, x1 = L.x - w / 2, y0 = Y + .17, y1 = y0 + h * .6, z0 = L.z - .3, z1 = L.z, v0 = 1 - (i + 1) / labels.length, v1 = 1 - i / labels.length;   /* x0 > x1: read from -Z */
    P.push(x0, y0, z0, x1, y0, z0, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z1); U.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); lg.computeVertexNormals();
  const lm = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); lm.name = 'w1b labels'; scene.add(lm); W1B.labels = lm;
  W1B.labelRows = labels.map(L => L.ri);   /* (the shots hide the other rows' labels by draw range: showRow) */
  return rows; }
W1B.showRow = i => { for (const [k, R] of (W1B.rows || []).entries()) R.root.visible = i === undefined || i < 0 || k === i;
  if (W1B.labels) { const g = W1B.labels.geometry, all = i === undefined || i < 0, r = W1B.labelRows || [], a = all ? 0 : r.indexOf(i), b = all ? r.length : r.lastIndexOf(i) + 1; g.setDrawRange(a * 6, Math.max(0, b - a) * 6); } };
function w1bSbBuild() { W1B.built = true; const P = player, Y = Math.round((groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + W1B.padY) / CELL) * CELL,   /* on the cell grid: the block's base cells anchor on the deck top */ c = new THREE.Vector3(P.pos.x, Y, P.pos.z), S = 110, Th = 2;
  const T = w1bTex();
  const dm = new THREE.MeshStandardMaterial({ color: 0x4a4a5e, map: T.metal, roughness: 1, metalness: 0 }); dm.userData.noAccent = 1; const deck = new THREE.Mesh(new THREE.BoxGeometry(S, Th, S), dm); deck.position.set(c.x, Y - Th / 2, c.z + 40); deck.receiveShadow = true; scene.add(deck);
  STATIC.push({ min: new THREE.Vector3(c.x - S / 2, Y - Th, c.z + 40 - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + 40 + S / 2), m: deck, surf: 'metal' });
  W1B.sheet = w1bSheet(c, Y); W1B.deck = { c, Y, S };
  /* the BLOCK deck (east of the shelves): 90 x 80 m, the breakable block on it */
  { const bc = new THREE.Vector3(c.x + 100, Y, c.z + 30), BW = 90, BD = 80, d2 = new THREE.Mesh(new THREE.BoxGeometry(BW, Th, BD), dm); d2.position.set(bc.x, Y - Th / 2, bc.z); d2.receiveShadow = true; scene.add(d2);
    STATIC.push({ min: new THREE.Vector3(bc.x - BW / 2, Y - Th, bc.z - BD / 2), max: new THREE.Vector3(bc.x + BW / 2, Y, bc.z + BD / 2), m: d2, surf: 'metal' });
    const rd = new THREE.Mesh(new THREE.BoxGeometry(BW, .04, 10), new THREE.MeshStandardMaterial({ color: 0x17141d, roughness: .9 })); rd.position.set(bc.x, Y + .02, bc.z); scene.add(rd);   /* the street */
    try { W1B.blk = w1bBlockBuild(bc); } catch (e) { W1B.err = 'block ' + e.message; console.warn('w1b block', e); } W1B.bc = bc; }
  P.pos.set(c.x, Y + .2, c.z - 6); P.vel.set(0, 0, 0); P.yaw = camYaw = 0; P.safe = P.pos.clone(); P.grounded = true; W1B.home = { p: P.pos.clone(), Y, hold: 3 };
  if (typeof sbReveal === 'function') sbReveal(new THREE.Vector3(c.x, Y + 4, c.z + 20)); }
function w1bSbTick(dt) { const P = player, D = W1B.home; if (!D) return; D.hold -= dt;
  if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 30) { P.pos.copy(D.p); P.vel.set(0, 0, 0); P.yaw = 0; P.safe = D.p.clone(); P.grounded = true; if (typeof GF !== 'undefined') GF.tpTag = 'w1bld deck'; } }
// ================================================================ STEP 2: THE BREAKABLE BUILDING (Colin, Dec 20: "this whole game needs to be more or less made
// of BREAKABLE stuff, so if it's made of actual voxels it can be breakable"). A building's SHELL is real game cells (0.5 m, 01 addCell, the kit's 'stone' family:
// the same block system as the w1brk bricks -- shots / melee / blasts carve it, collapse drops what lost its support, the game's debris), 1 cell thick + a roof
// slab + a parapet course; its openings (windows, doors, shop fronts, balcony doors) are left out of the cells. The voxel ARCHITECTURE is in the cell tints:
// a dark plinth, quoins alternating at the corners, a light storey course, lighter sills / lintels round every opening, a gold or stone coping.
// Everything else is DRESSING hung on the cells (glass + room, sills, mullions, doors, shutters, balconies, signs, neon, fire escape, roof units, interior
// floors): each piece knows the cells it hangs on (its SUPPORTS); when enough of them are carved (removeCell, wrapped below) the piece DETACHES -- its
// triangles are blanked in the block's merged buffers, a copy falls and tumbles off (pooled count, the shared materials: no new program), glass shatters into
// chips, neon sparks, its colliders go. Runtime cells (not recorded): a blasted building stays blasted.
const W1BD = { pieces: [], byK: new Map(), fall: [], maxFall: 40, blk: null, ms: {}, det: 0 };
/* the cell TINTS: multipliers over the painted face (01 cellColor ignores a non-base family's colour: a cell's own c.cc override carries it -- one Color per cell, so a
   scorch tint on one never bleeds into the others) */
const W1BCOL = { wall: [[.96, .94, 1], [.88, .86, .94], [1.05, 1.01, 1.09], [.92, .89, .98]], plinth: [.6, .56, .7], course: [1.22, 1.16, 1.3], quoin: [1.2, 1.15, 1.26], quoinB: [.74, .7, .86], frame: [1.13, 1.08, 1.2], gold: [1.8, 1.22, .55], cope: [1.26, 1.2, 1.36] };
const W1BV = new THREE.Vector3();
/* the 'w1stone' CELL FAMILY (the breakables worker's recipe: the kit cell box, 24 vertices, bevTag; MeshStandard map + glowPatch + cellRot = the kit cells' one
   program): a painted voxel-stone FACE per cell (soft blotches, speckle, a few chips + a hairline crack, a faint grout edge: the look shader rounds the
   edges), tinted per cell by the shell's colours. The accent sweep's 'block' splats are OFF on the walls by default (perf DEBUG: W1 BLD WALL SPLATS). */
function w1bStoneFam() { if (FAM.w1stone) return FAM.w1stone; const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), r = w1bRng(23);
  x.fillStyle = '#7a6b9e'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(r() * N, r() * N, 2, r() * N, r() * N, 18 + r() * 40), v = r() < .5 ? '255,250,255' : '70,60,95'; g.addColorStop(0, `rgba(${v},${.08 + r() * .1})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  for (let i = 0; i < 1400; i++) { const v = 90 + r() * 140 | 0; x.fillStyle = `rgba(${v},${v - 8},${v + 18},${.1 + r() * .2})`; x.fillRect(r() * N, r() * N, 1 + (r() * 2 | 0), 1 + (r() * 2 | 0)); }
  for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(40,30,60,.45)'; const cx = r() < .5 ? r() * 14 : N - r() * 14, cy = r() < .5 ? r() * 14 : N - r() * 14; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (r() - .5) * 22, cy + 5); x.lineTo(cx + 4, cy + (r() - .5) * 22); x.fill(); }
  { let px = r() * N, py = r() * N, an = r() * 6.3; x.strokeStyle = 'rgba(45,35,65,.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { an += (r() - .5) * 1.4; px += Math.cos(an) * 9; py += Math.sin(an) * 9; x.lineTo(px, py); } x.stroke(); }
  /* a SOFT edge (the cube worker's fix, his note that the per-cell bevel read busy): a wide low-contrast fall-off, no hard line -- the cells read as one carved mass */
  for (const [x0, y0, x1, y1, c] of [[0, 0, 0, 1, 'rgba(255,240,255,.10)'], [0, 0, 1, 0, 'rgba(255,240,255,.10)'], [N, 0, N - 1, 0, 'rgba(12,6,24,.15)'], [0, N, 0, N - 1, 'rgba(12,6,24,.15)']]) {
    const gg = x.createLinearGradient(x0, y0, x0 + (x1 - x0) * 22, y0 + (y1 - y0) * 22); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(0, 0, N, N); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: .86, metalness: .03 }); mat.name = 'w1b stone cell'; glowPatch(mat, { cells: 1 }); cellRot(mat);
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, CELL, CELL), mat, 1);   /* NO bevTag (the cube's 2336 fix): flat faces + the soft painted edge; same program (an untagged box reads zeros) */ m.count = 0; m.userData.by = []; FAM.w1stone = m; try { FAMCOL.w1stone = 0x8a7cb0; } catch (e) {} return m; }
W1B.splat = (() => { try { return localStorage.getItem('jax.w1bsplat') === '1'; } catch (e) { return false; } })();
function w1bSplat() { const F = FAM.w1stone; if (!F) return; try { const u = renderer.properties.get(F.material).uniforms; if (!u || !u.uAc0) return; const v = u.uAc0.value; if (F.userData.acD == null) F.userData.acD = v.x; v.x = W1B.splat ? F.userData.acD : 0; } catch (e) {} }
/* DRESSING-ONLY variants of the facade parts (the cells are the wall): local frame = the opening's bottom centre on the wall's OUTER plane, +Z out, the wall
   0.5 m deep into -Z */
W1BPART.win = { build(X, o = {}) { const w = o.w || 2, h = o.h || 1.5, lit = o.lit || 'cyan', key = lit === 'flick' ? 'flick' : 'glow', pt = o.part || 'all';
    if (pt !== 'glass') { w1bBox(X, 'stone', 0, -.07, .1, w + .34, .14, .34, W1BC.stL, 0, 16 | 4);   /* the sill (8 tris); the lintel is the cells' frame tint */
      w1bT(X, w1bM(0, 0, -.4, 0, 0, 0), () => { w1bPoly(X, 'metal', [new THREE.Vector3(-.03, 0, 0), new THREE.Vector3(.03, 0, 0), new THREE.Vector3(.03, h, 0), new THREE.Vector3(-.03, h, 0)], W1BC.metD); w1bPoly(X, 'metal', [new THREE.Vector3(-w / 2, h * .66 - .025, 0), new THREE.Vector3(w / 2, h * .66 - .025, 0), new THREE.Vector3(w / 2, h * .66 + .025, 0), new THREE.Vector3(-w / 2, h * .66 + .025, 0)], W1BC.metD); }); }
    if (pt === 'frame') { if (o.ac) { const ay = -.62; w1bBox(X, 'metal', .3, ay, .26, .95, .52, .5, W1BC.metL, .04); w1bGlow(X, 'glow', .3, ay, .512, .42, .42, W1BT.fan, W1BC.dim); } return; }
    const gc = lit === 'dark' ? W1BC.dark : lit === 'flick' ? W1BC.cyan : W1BC[lit] || W1BC.cyan, tile = lit === 'dark' ? W1BT.dark : W1BT.win[(o.tile !== undefined ? o.tile : X.rng() * 99 | 0) % W1BT.win.length];
    w1bGlow(X, key, 0, h / 2, -.45, w, h, tile, gc); w1bBox(X, 'stone', 0, h / 2, -.49, w, h, .04, W1BC.stD, 0, 31);
    if (lit !== 'dark') w1bSpill(X, 0, -.01, .012, w + .3, .9, gc, 0, .26);
    if (o.ac && pt === 'all') { const ay = -.62; w1bBox(X, 'metal', .3, ay, .26, .95, .52, .5, W1BC.metL, .04); w1bGlow(X, 'glow', .3, ay, .512, .42, .42, W1BT.fan, W1BC.dim); w1bBar(X, 'metal', [-.1, ay - .2, .1], [-.25, ay - .45, .02], .025, W1BC.metD); w1bBar(X, 'metal', [.7, ay - .2, .1], [.85, ay - .45, .02], .025, W1BC.metD); } } };
W1BPART.doorD = { build(X, o = {}) { const w = o.w || 2, h = o.h || 2.5, dw = w - .3;
    w1bBox(X, 'metal', 0, h / 2, -.25, dw, h - .05, .08, W1BC.met, .02); for (const y of [.4, 1.25, 2.05]) w1bBox(X, 'metal', 0, y, -.205, dw - .3, .55, .02, W1BC.metD, .005); w1bBox(X, 'metal', dw / 2 - .2, 1.1, -.19, .05, .26, .06, W1BC.metL);
    for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (w / 2 - .06), h / 2, -.2, .12, h, .3, W1BC.metD);
    w1bGlow(X, 'glow', w / 2 + .35, 1.25, .002, .2, .28, W1BT.keypad, W1BC.cyan); w1bGlow(X, 'neon', 0, h + .35, .002, w + .3, .07, W1BT.tube, W1BC.cyan); w1bSpill(X, 0, h + .31, .004, w + .5, 1.3, W1BC.cyan, 0, .35);
    w1bBox(X, 'stone', 0, .08, .25, w + .5, .16, .5, W1BC.stL, .04); } };
W1BPART.shopD = { build(X, o = {}) { const ow = o.w || 2.5, oh = o.h || 2.5, D = 2.2;
    if (o.part === 'front') { W1BPART.shopD.front(X, ow, oh); return; }
    w1bBox(X, 'stone', 0, .02, -.5 - D / 2, ow, .04, D, W1BC.stD, 0, 4); w1bGlow(X, 'glow', 0, oh / 2, -.5 - D + .02, ow, oh, W1BT.shop, W1BC[o.col || 'warm']); w1bBox(X, 'stone', 0, oh / 2, -.5 - D, ow, oh, .04, W1BC.stD, 0, 31);
    for (const sx of [-1, 1]) w1bBox(X, 'stone', sx * (ow / 2 - .02), oh / 2, -.5 - D / 2, .04, oh, D, W1BC.stD, 0, sx > 0 ? 2 : 1); w1bBox(X, 'stone', 0, oh - .02, -.5 - D / 2, ow, .04, D, W1BC.stD, 0, 8);
    w1bT(X, w1bM(0, oh - .045, -.5 - D / 2, Math.PI / 2, 0, 0), () => w1bGlow(X, 'glow', 0, 0, 0, 1.4, .3, W1BT.lamp, W1BC.white)); w1bBox(X, 'metal', .3, .5, -.5 - 1, 1.5, 1, .5, W1BC.metD, .03); w1bGlow(X, 'glow', .3, .75, -.5 - .745, 1.3, .3, W1BT.text, W1BC.cyan);
    w1bT(X, w1bM(0, .012, .01, -Math.PI / 2, 0, 0), () => w1bSpill(X, 0, 0, 0, ow, 2.4, W1BC.warm, Math.PI, .4)); if (o.part === 'inside') return; W1BPART.shopD.front(X, ow, oh); },
  front(X, ow, oh) { w1bBox(X, 'metal', 0, oh + .2, .14, ow + .2, .4, .3, W1BC.metD, .04); w1bGlow(X, 'neon', 0, oh + .2, .292, ow, .06, W1BT.tube, W1BC.pink); w1bSpill(X, 0, oh + .17, .3, ow, .35, W1BC.pink, 0, .4);
    for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (ow / 2 + .03), oh / 2, .06, .08, oh, .1, W1BC.met);
    X.anim.shutter.push({ m: new THREE.Matrix4().copy(X.M).multiply(w1bM(0, oh, .06)), h: oh, w: ow, k: 0 }); } };
W1BPART.balD = { build(X, o = {}) { const w = o.w || 2, h = o.h || 2.5, D = 1.3, bw = w + 1;
    w1bGlow(X, 'glow', 0, h / 2, -.45, w, h, W1BT.doorG, o.lit === 'pink' ? W1BC.pink : W1BC.warm); w1bBox(X, 'stone', 0, h / 2, -.49, w, h, .04, W1BC.stD, 0, 31); w1bBox(X, 'metal', 0, h / 2, -.42, .05, h, .05, W1BC.metD);
    w1bBox(X, 'stone', 0, -.1, D / 2, bw, .2, D, W1BC.stL, .05); for (const sx of [-1, 1]) { w1bBox(X, 'stone', sx * (bw / 2 - .35), -.38, .35, .32, .36, .7, W1BC.st, .04); w1bBox(X, 'stone', sx * (bw / 2 - .35), -.66, .18, .24, .22, .36, W1BC.stD, .03); }
    w1bGlow(X, 'neon', 0, -.12, D + .003, bw - .2, .06, W1BT.tube, W1BC.pink); w1bSpill(X, 0, -.2, .02, bw - .4, .8, W1BC.pink, 0, .3);
    for (let x = -bw / 2 + .08; x <= bw / 2 - .07; x += .36) w1bBox(X, 'metal', x, .5, D - .08, .045, 1, .045, W1BC.met);
    for (const z of [.2, .6, 1]) for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (bw / 2 - .08), .5, z, .045, 1, .045, W1BC.met);
    w1bBox(X, 'metal', 0, 1.02, D - .08, bw, .07, .08, W1BC.metL, .015); w1bBox(X, 'metal', 0, .55, D - .08, bw, .035, .035, W1BC.met);
    for (const sx of [-1, 1]) w1bBox(X, 'metal', sx * (bw / 2 - .08), 1.02, D / 2 - .04, .07, .07, D - .08, W1BC.metL, .015);
    w1bCyl(X, 'stone', bw / 2 - .45, 0, .45, .2, .26, .34, 8, W1BC.pot); for (let i = 0; i < 5; i++) w1bBox(X, 'metal', bw / 2 - .45 + (X.rng() - .5) * .3, .42 + X.rng() * .3, .45 + (X.rng() - .5) * .3, .16, .16 + X.rng() * .2, .16, W1BC.leaf, .03); } };
/* a PIECE: everything fn() writes into the context (its vertex ranges per bucket, its instances) + the cells it hangs on; it detaches when `need` of them are gone */
function w1bPiece(X, kind, sup, need, fn, o = {}) { const r0 = {}, a0 = {}; for (const k of W1BKEYS) r0[k] = X.B[k].p.length / 3; for (const a in X.anim) a0[a] = X.anim[a].length;
  fn(); const p = { id: W1BD.pieces.length, kind, sup: sup.filter(K => cells.has(K)), need: 1, gone: 0, dead: false, r: {}, inst: [], st: o.st || [], nofall: !!o.nofall, c: new THREE.Vector3(), n: o.n || new THREE.Vector3(0, 0, 1), X };
  const c = new THREE.Vector3(); let nv = 0;
  for (const k of W1BKEYS) { const v1 = X.B[k].p.length / 3; if (v1 > r0[k]) { p.r[k] = [r0[k], v1]; for (let v = r0[k]; v < v1; v += 3) { c.x += X.B[k].p[v * 3]; c.y += X.B[k].p[v * 3 + 1]; c.z += X.B[k].p[v * 3 + 2]; nv++; } } }
  for (const a in X.anim) for (let i = a0[a]; i < X.anim[a].length; i++) p.inst.push([a, i]);
  if (nv) p.c.copy(c.multiplyScalar(1 / nv)); p.need = Math.max(1, Math.min(p.sup.length, Math.ceil(p.sup.length * need)));
  if (!p.sup.length) return p; W1BD.pieces.push(p); for (const K of p.sup) { let L = W1BD.byK.get(K); if (!L) W1BD.byK.set(K, L = []); L.push(p.id); } return p; }
/* the BUILDING: b = { x, z (block metres, the footprint's -x -z corner), w, d, h (metres; h = the roof top, the parapet adds 0.5), type, street (face 0 -z,
   1 +x, 2 +z, 3 -x), gold, pod (tall: the podium roof height), set (tall: the tower's setback from the street face), seed, carve (a pre-carved blast wedge) } */
function w1bHouse(B, b, X) { const sid = nextSid++, r = w1bRng(b.seed || 1), I = B.I0 + Math.round(b.x / CELL), K = B.K0 + Math.round(b.z / CELL), J = B.J0, W = Math.round(b.w / CELL), D = Math.round(b.d / CELL), H = Math.round(b.h / CELL);
  const out = { sid, n: 0, b, keys: [] }, open = new Set(), frame = new Set(), ok = (i, j, k) => i + ',' + j + ',' + k, hsh = (a, c, d) => { const v = Math.sin(a * 127.1 + c * 311.7 + d * 74.7 + (b.seed || 1) * 19.3) * 43758.5453; return v - Math.floor(v); };
  const st = b.street === undefined ? 0 : b.street, glowC = b.neon || (r() < .5 ? 'pink' : 'cyan'), back = b.back !== undefined ? b.back : (st + 2) % 4, run = b.run || [0, 1, 2, 3].filter(f => f !== back), deepOK = (f, y) => !run.includes(f) || y >= 8, climb = b.climb || [run.includes(st) ? st : run[0]], stripes = [];   /* the RUN STRIPE: on each climb face one bay (3 m) with no openings, a notch in the parapet at its top, up-chevrons */   /* the layout's rule: on a runnable face nothing sticks out > 0.5 m below 8 m */
  const shells = b.pod ? [[0, 0, W, D, 0, Math.round(b.pod / CELL), { roof: true, parapet: false, ledge: true }], (() => { const s = Math.round((b.set || 2.5) / CELL), q = [0, 0, W, D];
      if (st === 0) { q[1] = s; q[3] = D - s; } else if (st === 2) q[3] = D - s; else if (st === 1) q[2] = W - s; else { q[0] = s; q[2] = W - s; } return [q[0], q[1], q[2], q[3], Math.round(b.pod / CELL), H, { roof: true, parapet: true }]; })()]
    : [[0, 0, W, D, 0, H, { roof: true, parapet: true }]];
  /* a face's ring cell: (li, lk) for along-face u */
  const fc = (S, f, u) => { const [i0, k0, w, d] = S; return f === 0 ? [i0 + u, k0] : f === 2 ? [i0 + w - 1 - u, k0 + d - 1] : f === 1 ? [i0 + w - 1, k0 + u] : [i0, k0 + d - 1 - u]; };
  /* a face's outer plane: the world point at along-face u (cells, may be fractional), height y (m); ry turns the dressing frame (+Z out) onto it */
  const fp = (S, f, u, y) => { const [i0, k0, w, d] = S, wx = n => (I + n) * CELL, wz = n => (K + n) * CELL; const Y = (J * CELL) + y;
    return f === 0 ? [wx(i0 + u), Y, wz(k0), Math.PI] : f === 2 ? [wx(i0 + w - u), Y, wz(k0 + d), 0] : f === 1 ? [wx(i0 + w), Y, wz(k0 + u), Math.PI / 2] : [wx(i0), Y, wz(k0 + d - u), -Math.PI / 2]; };
  const NRM = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]], ops = [];
  /* 1. the OPENINGS (bays of 3 m: a 2 m opening + 1 m of pier), per shell, per face, per storey (3 m) */
  for (const S of shells) { const [i0, k0, w, d, j0, j1, so] = S;
    for (let f = 0; f < 4; f++) { const n = f % 2 ? d : w, nb = Math.floor((n - 2) / 6), s0 = Math.floor((n - nb * 6) / 2), street = f === st;
      if (so.ledge && b.pod && f === st) { if (climb.includes(f)) { const nb2 = Math.floor((n - 2) / 6), s02 = Math.floor((n - nb2 * 6) / 2); stripes.push({ S, f, u0: s02, u1: s02 + 6 }); } continue; }   /* (the podium's street face is all ledge wall: windows from the tower above it) */
      for (let s = 0; j0 + s * 6 + 5 <= j1 - 1; s++) { const js = j0 + s * 6;
        const qS = climb.includes(f) ? (Math.floor(nb / 2) === 0 && nb > 1 ? nb - 1 : 0) : -1; if (s === 0 && qS >= 0 && !stripes.some(x => x.S === S && x.f === f)) stripes.push({ S, f, u0: s0 + qS * 6, u1: s0 + qS * 6 + 6 });
        for (let q = 0; q < nb; q++) { if (q === qS) continue; const u0 = s0 + q * 6 + 1; let kind = 'win', jo0 = js + 2, jo1 = js + 5, uw = 4;
          if (js === 0 && street) { if (b.type === 'shop') { kind = 'shop'; jo0 = 0; jo1 = 5; uw = 5; } else if (q === Math.floor(nb / 2)) { kind = 'door'; jo0 = 0; jo1 = 5; } }
          else if (b.type === 'mid' && f === back && (s === 1 || s === 2) && q === 1 && nb > 2 && deepOK(f, js * CELL)) { kind = 'bal'; jo0 = js; jo1 = js + 5; }
          if (js === 0 && !street && b.type === 'shop' && q % 2) continue;
          ops.push({ S, f, u0, u1: u0 + uw, j0: jo0, j1: jo1, kind, s, q });
          for (let u = u0; u < u0 + uw; u++) for (let j = jo0; j < jo1; j++) { const [li, lk] = fc(S, f, u); open.add(ok(li, j, lk)); }
          for (let u = u0 - (kind === 'win' ? 0 : 0); u < u0 + uw; u++) { const [li, lk] = fc(S, f, u); frame.add(ok(li, jo1, lk)); if (jo0 > 0) frame.add(ok(li, jo0 - 1, lk)); } } } } }
  /* a pre-carved BLAST wedge (b.carve: the corner at face f, widening upward) */
  const carved = (li, lj, lk) => { if (!b.carve) return false; const C = b.carve, ci = C.cx ? W - 1 - li : li, ck = C.cz ? D - 1 - lk : lk, top = H - lj, wd = Math.max(0, (C.w || 6) - top * .45 + (hsh(li, lj, lk) - .5) * 2.2); return lj > (C.y0 || 6) && ci < wd && ck < wd; };
  /* 2. the CELLS (tinted: plinth, quoins, storey course, opening frames, wall variants, coping) */
  const add = (i, j, k, col) => { const K2 = key(I + i, J + j, K + k); addCell(I + i, J + j, K + k, 0x8a7cb0, sid, 'w1stone'); const c = cells.get(K2); if (c) { c.cc = new THREE.Color().setRGB(col[0], col[1], col[2]); cellTint(c, c.cc); } out.n++; out.keys.push(K2); };
  for (const S of shells) { const [i0, k0, w, d, j0, j1, so] = S;
    for (let li = i0; li < i0 + w; li++) for (let lk = k0; lk < k0 + d; lk++) { const ring = li === i0 || li === i0 + w - 1 || lk === k0 || lk === k0 + d - 1;
      const cornr = (li === i0 || li === i0 + w - 1) && (lk === k0 || lk === k0 + d - 1), nearC = ring && (Math.min(li - i0, i0 + w - 1 - li) < 2 && Math.min(lk - k0, k0 + d - 1 - lk) < 2);
      for (let lj = j0; lj < j1; lj++) { if (!ring && lj !== j1 - 1) continue; if (open.has(ok(li, lj, lk)) || carved(li, lj, lk)) continue;
        let col = W1BCOL.wall[(hsh(li, lj, lk) * 4) | 0];
        if (!ring) col = W1BCOL.plinth; else if (lj < 2) col = W1BCOL.plinth; else if (nearC && (cornr || ((lj >> 1) % 2 === 0))) col = (lj >> 1) % 2 ? W1BCOL.quoin : W1BCOL.quoinB;
        else if (lj % 6 === 0 || lj === j1 - 1) col = W1BCOL.course; else if (frame.has(ok(li, lj, lk))) col = W1BCOL.frame;
        add(li, lj, lk, col); } }
    const notch = new Set(); for (const X2 of stripes) if (X2.S === S) for (let u = X2.u0; u < X2.u1; u++) { const [li, lk] = fc(S, X2.f, u); notch.add(li + ',' + lk); }
    if (so.parapet) for (let li = i0; li < i0 + w; li++) for (let lk = k0; lk < k0 + d; lk++) { const ring = li === i0 || li === i0 + w - 1 || lk === k0 || lk === k0 + d - 1; if (ring && !carved(li, j1, lk) && !notch.has(li + ',' + lk)) add(li, j1, lk, b.gold ? W1BCOL.gold : W1BCOL.cope); } }
  /* 2a. the BASE + CAP COURSES (his note: "right now they're just squares"): rings of cells stepped OUT from the shell like a column's base and capital -- a
     stepped plinth (0.5 m out x 1.5 m, + a 1 m-out footing course where the run rule allows), a cornice under the parapet (0.5 m out x 1 m, + a 1 m-out top
     course where allowed), a belt course mid-height on the mids / the tower. Never in front of a run stripe (it stays flush) or a ground opening. */
  { const skip = (S, f, u, j, o) => { for (const X2 of stripes) if (X2.S === S && X2.f === f && u >= X2.u0 - 1 && u <= X2.u1) return true; for (const O of ops) if (O.S === S && O.f === f && O.j0 === 0 && j < O.j1 + 1 && u >= O.u0 - 1 && u <= O.u1) return true; return o > 1 && !deepOK(f, j * CELL); };
    const ring = (S, o, j, col) => { const [i0, k0, w, d] = S; for (let li = i0 - o; li < i0 + w + o; li++) for (let lk = k0 - o; lk < k0 + d + o; lk++) { const onX = li === i0 - o || li === i0 + w - 1 + o, onZ = lk === k0 - o || lk === k0 + d - 1 + o; if (!onX && !onZ) continue;
        const F = []; if (lk === k0 - o) F.push([0, li - i0]); if (lk === k0 + d - 1 + o) F.push([2, i0 + w - 1 - li]); if (li === i0 + w - 1 + o) F.push([1, lk - k0]); if (li === i0 - o) F.push([3, k0 + d - 1 - lk]);
        if (F.some(([f, u]) => skip(S, f, u, j, o)) || carved(li, j, lk)) continue; add(li, j, lk, col); } };
    for (const S of shells) { const [, , , , j0, j1, so] = S; if (j0 === 0) { for (let j = 0; j < 3; j++) ring(S, 1, j, W1BCOL.plinth); ring(S, 2, 0, W1BCOL.plinth); }
      if (so.parapet || so.ledge) { ring(S, 1, j1 - 2, W1BCOL.course); ring(S, 1, j1 - 1, b.gold ? W1BCOL.gold : W1BCOL.cope); if (so.parapet) ring(S, 2, j1 - 1, b.gold ? W1BCOL.gold : W1BCOL.cope); }
      if (b.type === 'mid' && j0 === 0 || (b.pod && j0 > 0)) ring(S, 1, j0 + 12, W1BCOL.course); } }
  /* 2b. SEAL the shell (01 bfSeal, the perf worker's SKIP SEALED INSIDES: a sealed struct draws no faces into its inside until its first carve -- ~half
     the shell's tris). Its openings would let the seal's flood fill in: they go in as the seal's PLUG (b2338 bfSeal { plug }: solid for the fill only) */
  out.sealed = 0; if (typeof bfSeal === 'function' && !b.carve) { const plug = new Set(); for (const q of open) { const [li, lj, lk] = q.split(',').map(Number); plug.add(key(I + li, J + lj, K + lk)); }
    try { out.sealed = bfSeal(sid, { ground: true, plug }) || 0; } catch (e) { W1B.err = 'seal ' + e.message; } }   /* (every opening here is closed by an opaque panel: glass + its room back, a steel door, a closed shop box, a French door) */
  /* 3. the DRESSING, piece by piece (each hung on the cells round it) */
  const kc = (S, f, u, j) => { const [li, lk] = fc(S, f, u); return key(I + li, J + j, K + lk); };
  for (const O of ops) { const { S, f, u0, u1, j0, j1, kind } = O, [x, y, z, ry] = fp(S, f, (u0 + u1) / 2, j0 * CELL), sup = [], nrm = new THREE.Vector3(...NRM[f]);
    for (let u = u0 - 1; u <= u1; u++) { sup.push(kc(S, f, u, j1)); if (j0 > 0) sup.push(kc(S, f, u, j0 - 1)); } for (let j = j0; j < j1; j++) { sup.push(kc(S, f, u0 - 1, j)); sup.push(kc(S, f, u1, j)); }
    const wl = (u1 - u0) * CELL, hl = (j1 - j0) * CELL, lit = r() < .18 ? 'dark' : r() < .1 ? 'flick' : ['cyan', 'cyan', 'pink', 'warm'][r() * 4 | 0];
    if (kind === 'win') { const ac = r() < .15 && O.s > 0; w1bPiece(X, 'win', sup, .2, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.win.build(X, { w: wl, h: hl, lit, ac, part: 'frame' })), { n: nrm });
      w1bPiece(X, 'glass', sup, .2, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.win.build(X, { w: wl, h: hl, lit, part: 'glass' })), { n: nrm, nofall: true }); }
    else if (kind === 'door') w1bPiece(X, 'door', sup, .25, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => { W1BPART.doorD.build(X, { w: wl, h: hl }); if (b.awn && deepOK(f, hl)) w1bT(X, w1bM(0, hl + .75, 0), () => W1BPART.awning.build(X, { w: wl + 1.2, col: b.awn })); }), { n: nrm });
    else if (kind === 'shop') { w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.shopD.build(X, { w: wl, h: hl, col: r() < .5 ? 'warm' : 'cyan', part: 'inside' }));   /* the shop's inside stays (it stands on the street) */
      w1bPiece(X, 'shop', sup, .25, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.shopD.build(X, { w: wl, h: hl, part: 'front' })), { n: nrm }); }
    else if (kind === 'bal') { const p = w1bPiece(X, 'bal', sup, .25, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.balD.build(X, { w: wl, h: hl, lit: r() < .5 ? 'pink' : 'warm' })), { n: nrm });
      const bw = wl + 1, o2 = [x + nrm.x * .65, z + nrm.z * .65], hx = (f % 2 ? 1.3 : bw) / 2, hz = (f % 2 ? bw : 1.3) / 2, sb = { min: new THREE.Vector3(o2[0] - hx, y - .2, o2[1] - hz), max: new THREE.Vector3(o2[0] + hx, y, o2[1] + hz), m: null, surf: 'stone', w1b: 1 }; STATIC.push(sb); p.st.push(sb); } }
  /* neon under the parapet (a strip per bay: each its own piece), the tall's LEDGE lip, a drainpipe, a blade sign, a fire escape on the mid's alley side */
  const top = shells[shells.length - 1];
  for (let f = 0; f < 4; f++) { const S = top, n = f % 2 ? S[3] : S[2], jr = S[5] - 2; if (f !== st && f !== (st + 2) % 4 && r() < .4) continue;
    for (let u = 1; u + 6 <= n - 1; u += 6) { const [x, y, z, ry] = fp(S, f, u + 3, jr * CELL + .05), sup = []; for (let q = u; q < u + 6; q++) sup.push(kc(S, f, q, jr), kc(S, f, q, jr + 1));
      w1bPiece(X, 'neon', sup, .3, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.neon.build(X, { L: 2.9, col: glowC, lean: true })), { n: new THREE.Vector3(...NRM[f]) }); } }
  if (b.pod) { const S = shells[0], n = st % 2 ? S[3] : S[2], jr = S[5] - 1; for (let u = 0; u + 6 <= n; u += 6) { const [x, y, z, ry] = fp(S, st, u + 3, (jr + 1) * CELL), sup = []; for (let q = u; q < u + 6; q++) sup.push(kc(S, st, q, jr), kc(S, st, q, jr - 1));
      w1bPiece(X, 'ledge', sup, .3, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => { w1bBox(X, 'metal', 0, .03, -.06, 2.9, .06, .1, W1BC.metD); w1bGlow(X, 'glow', 0, .062, -.06, 2.8, .05, W1BT.flat, W1BC.pink, 0); w1bT(X, w1bM(0, .063, -.06, -Math.PI / 2, 0, 0), () => w1bGlow(X, 'glow', 0, 0, 0, 2.8, .05, W1BT.flat, W1BC.pink));
        w1bGlow(X, 'neon', 0, -.25, .004, 2.8, .07, W1BT.tube, W1BC.pink); w1bSpill(X, 0, -.29, .006, 2.8, .9, W1BC.pink, 0, .45); for (const sx of [-1, 1]) { w1bBox(X, 'stone', sx * .9, -.55, .2, .4, .4, .4, W1BC.stL, .04); w1bBox(X, 'stone', sx * .9, -.85, .1, .3, .3, .2, W1BC.stD, .03); } }), { n: new THREE.Vector3(...NRM[st]) }); } }
  { const S = shells[0], f = (st + 1) % 4, [x, y, z, ry] = fp(S, f, 1.2, 0), sup = []; for (let j = 0; j < S[5]; j += 3) sup.push(kc(S, f, 1, j)); w1bPiece(X, 'pipe', sup, .3, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.pipe.build(X, { h: S[5] * CELL - .2 }))); }
  if ((b.type === 'shop' || b.blade) && deepOK(st, 3.3)) { const S = shells[0], [x, y, z, ry] = fp(S, st, .6, 3.3), sup = [kc(S, st, 0, 7), kc(S, st, 1, 7), kc(S, st, 0, 12), kc(S, st, 1, 12)]; w1bPiece(X, 'sign', sup, .5, () => w1bT(X, w1bM(x, y, z, 0, ry - Math.PI / 2, 0), () => W1BPART.blade.build(X, { h: 3.2, t: r() * 2 | 0, col: glowC === 'pink' ? 'cyan' : 'pink' }))); }
  if (b.fire && deepOK(b.fire === true ? back : b.fire, 0)) { const S = shells[0], f = b.fire === true ? back : b.fire, n = f % 2 ? S[3] : S[2], u = Math.floor(n / 2), [x, y, z, ry] = fp(S, f, u, 0), sup = []; for (let j = 6; j < S[5]; j += 6) for (const du of [-4, 4]) sup.push(kc(S, f, u + du, j - 1));
    w1bPiece(X, 'fire', sup, .5, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => W1BPART.fire.build(X, { n: Math.max(2, Math.floor(S[5] / 6) - (S[5] % 6 < 3 ? 1 : 0)) }))); }
  /* ACCENTS on the BACK (never a run face): a big PIPE up it (brackets, an elbow into the wall at the top, a run across one storey), a box sign up high */
  if (!run.includes(back)) { const S = shells[0], f = back, n = f % 2 ? S[3] : S[2], top = S[5] * CELL, ux = n - 3, [x, y, z, ry] = fp(S, f, ux, 0), sup = []; for (let j = 4; j < S[5]; j += 6) sup.push(kc(S, f, ux - 1, j), kc(S, f, ux, j));
    w1bPiece(X, 'pipe', sup, .4, () => w1bT(X, w1bM(x, y, z, 0, ry, 0), () => { w1bCyl(X, 'metal', 0, .1, .32, .22, .22, top - .9, 8, W1BC.rust, 0); w1bT(X, w1bM(0, top - .8, .32, Math.PI / 2, 0, 0), () => w1bCyl(X, 'metal', 0, -.32, 0, .22, .22, .32, 8, W1BC.rust, 0));
      w1bBox(X, 'metal', 0, top - .8, .32, .56, .56, .56, W1BC.metD, .05); w1bBox(X, 'metal', 0, .15, .32, .6, .3, .6, W1BC.metD, .04);
      for (let yy = 1.5; yy < top - 1; yy += 2) w1bBox(X, 'metal', 0, yy, .2, .62, .12, .44, W1BC.met, 0, 16);
      const ys = 3 * Math.min(2, Math.max(1, Math.floor(top / 3) - 1)) + .2, L = Math.min(n * CELL - 4, 7); w1bT(X, w1bM(-L / 2, ys, .3, 0, 0, Math.PI / 2), () => w1bCyl(X, 'metal', 0, -L / 2, 0, .16, .16, L, 8, W1BC.metD, 3)); w1bBox(X, 'metal', 0, ys, .3, .4, .4, .4, W1BC.metD, .04);
      for (let xx = -1.5; xx > -L; xx -= 2) w1bBox(X, 'metal', xx, ys, .17, .1, .46, .3, W1BC.met, 0, 16); }), { n: new THREE.Vector3(...NRM[f]) });
    if (top > 9 && r() < .7) { const [x2, y2, z2, r2] = fp(S, f, n / 2 - 1, top - 2.6), sup2 = []; for (let u = Math.floor(n / 2) - 4; u < n / 2 + 2; u++) sup2.push(kc(S, f, u, S[5] - 5)); w1bPiece(X, 'sign', sup2, .4, () => w1bT(X, w1bM(x2, y2, z2, 0, r2, 0), () => W1BPART.boxsign.build(X, { w: 2.6, t: r() * 5 | 0, col: glowC === 'pink' ? 'cyan' : 'pink', key: r() < .3 ? 'flick' : 'glow' }))); } }
  /* the ROOF UNITS (on the top shell's slab, each hung on the slab cells under it) */
  { const S = top, [i0, k0, w, d, , j1] = S, ry0 = (J + j1) * CELL, kinds = (b.roof || ['ac', 'vents', 'antenna', 'tank', 'dish', 'hut'].filter(() => r() < .55)).slice(); if (b.h > 10 && !kinds.includes('wtower') && !kinds.includes('tank')) kinds.unshift('wtower'); if (!kinds.includes('vents') && kinds.length < 5) kinds.push('vents'); if (!kinds.includes('ac') && kinds.length < 5) kinds.push('ac'); const slots = [[.27, .3], [.72, .3], [.3, .72], [.72, .7], [.5, .5]];
    kinds.slice(0, 5).forEach((kd, n) => { const [fx, fz] = slots[n], li = i0 + Math.round(fx * (w - 1)), lk = k0 + Math.round(fz * (d - 1)), x = (I + li + .5) * CELL, z = (K + lk + .5) * CELL, sup = [];
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) sup.push(key(I + li + a, J + j1 - 1, K + lk + c));
      w1bPiece(X, 'roof', sup, .4, () => w1bT(X, w1bM(x, ry0, z, 0, (r() * 4 | 0) * Math.PI / 2, 0), () => W1BPART[kd].build(X, {})), { n: new THREE.Vector3(0, 1, 0) }); }); }
  /* the INTERIOR FLOORS (dressing slabs + their colliders, hung on the wall ring at their level) */
  for (const S of shells) { const [i0, k0, w, d, j0, j1] = S; for (let js = j0 + 6; js < j1 - 2; js += 6) { const sup = []; for (let li = i0; li < i0 + w; li++) sup.push(key(I + li, J + js - 1, K + k0), key(I + li, J + js - 1, K + k0 + d - 1)); for (let lk = k0; lk < k0 + d; lk++) sup.push(key(I + i0, J + js - 1, K + lk), key(I + i0 + w - 1, J + js - 1, K + lk));
      const x0 = (I + i0 + 1) * CELL, x1 = (I + i0 + w - 1) * CELL, z0 = (K + k0 + 1) * CELL, z1 = (K + k0 + d - 1) * CELL, y = (J + js) * CELL, sb = { min: new THREE.Vector3(x0, y - .3, z0), max: new THREE.Vector3(x1, y, z1), m: null, surf: 'stone', w1b: 1 }; STATIC.push(sb);
      w1bPiece(X, 'floor', sup, .35, () => { w1bBox(X, 'stone', (x0 + x1) / 2, y - .15, (z0 + z1) / 2, x1 - x0, .3, z1 - z0, W1BC.stD, .02); w1bT(X, w1bM((x0 + x1) / 2, y - .31, (z0 + z1) / 2, Math.PI / 2, 0, 0), () => w1bGlow(X, 'glow', 0, 0, 0, Math.min(3, x1 - x0 - 1), .5, W1BT.lamp, W1BC.dim)); }, { st: [sb], n: new THREE.Vector3(0, -1, 0) }); } }
  /* the UP-CHEVRONS on each run stripe (a pair of glowing bars every 2 m, cyan, each its own piece on the stripe cells) */
  out.stripes = []; for (const X2 of stripes) { const { S, f, u0, u1 } = X2, uc = (u0 + u1) / 2, [px, , pz] = fp(S, f, uc, 0), nrm = NRM[f]; out.stripes.push({ f, x: px, z: pz, n: nrm, y0: (J + S[4]) * CELL, top: (J + S[5]) * CELL, w: (u1 - u0) * CELL });
    for (let y = S[4] * CELL + 1.2; y < S[5] * CELL - .8; y += 2) { const [x, yy, z, ry] = fp(S, f, uc, y), jj = Math.round(y / CELL), sup = [kc(S, f, Math.floor(uc) - 1, jj), kc(S, f, Math.floor(uc), jj), kc(S, f, Math.floor(uc), jj + 1)];
      w1bPiece(X, 'chev', sup, .5, () => w1bT(X, w1bM(x, yy, z + 0, 0, ry, 0), () => { for (const sg of [-1, 1]) w1bT(X, w1bM(sg * .32, 0, .012, 0, 0, -sg * .62), () => w1bGlow(X, 'neon', 0, 0, 0, .78, .1, W1BT.flat, W1BC.cyan)); w1bSpill(X, 0, -.05, .014, 1.3, .8, W1BC.cyan, 0, .3); }), { n: new THREE.Vector3(...nrm) }); } }
  /* the layout's info: the roofs (cell tops = floors) and the tall's setback LEDGE (the podium strip in front of the tower) */
  out.roofs = shells.map(S => ({ x0: (I + S[0]) * CELL, z0: (K + S[1]) * CELL, x1: (I + S[0] + S[2]) * CELL, z1: (K + S[1] + S[3]) * CELL, top: (J + S[5]) * CELL }));
  out.ledges = []; if (b.pod) { const A = shells[0], T = shells[1], x0 = (I + A[0]) * CELL, z0 = (K + A[1]) * CELL, x1 = (I + A[0] + A[2]) * CELL, z1 = (K + A[1] + A[3]) * CELL, tx0 = (I + T[0]) * CELL, tz0 = (K + T[1]) * CELL, tx1 = (I + T[0] + T[2]) * CELL, tz1 = (K + T[1] + T[3]) * CELL, top = (J + A[5]) * CELL;
    const L = st === 0 ? [x0, z0, x1, tz0] : st === 2 ? [x0, tz1, x1, z1] : st === 1 ? [tx1, z0, x1, z1] : [x0, z0, tx0, z1]; out.ledges.push({ min: new THREE.Vector3(L[0], top - CELL, L[1]), max: new THREE.Vector3(L[2], top, L[3]), top, depth: +Math.min(L[2] - L[0], L[3] - L[1]).toFixed(2) }); }
  return out; }
/* the moving parts of a piece hide by a zero matrix (the batch tick multiplies it: stays zero) */
const W1B_Z = new THREE.Matrix4().makeScale(0, 0, 0);
function w1bDetach(p) { if (p.dead) return; p.dead = true; W1BD.det++; const Bt = p.X.bt; if (!Bt) return; const t0 = performance.now();
  for (const st of p.st) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); }
  for (const [a, i] of p.inst) { const I = Bt.inst[a]; if (!I) continue; const e = I.list[i]; if (e.m) e.m = W1B_Z.clone(); else I.list[i] = W1B_Z.clone(); }
  /* the falling copy: its own small meshes (the shared materials) from the piece's vertex ranges, re-centred */
  const fallOK = !p.nofall && (W1BD.fall.length < W1BD.maxFall && p.kind !== 'floor' || (p.kind === 'floor' && W1BD.fall.length < W1BD.maxFall - 10)), G = fallOK ? new THREE.Group() : null, c = p.c;
  for (const [k, [v0, v1]] of Object.entries(p.r)) { const m = Bt.byKey[k]; if (!m) continue; const P = m.geometry.getAttribute('position'), A = P.array;
    if (G) { const g = new THREE.BufferGeometry(), n = v1 - v0, pa = new Float32Array(n * 3); for (let v = 0; v < n; v++) { pa[v * 3] = A[(v0 + v) * 3] - c.x; pa[v * 3 + 1] = A[(v0 + v) * 3 + 1] - c.y; pa[v * 3 + 2] = A[(v0 + v) * 3 + 2] - c.z; }
      g.setAttribute('position', new THREE.BufferAttribute(pa, 3)); for (const nm of ['normal', 'uv', 'color']) { const S = m.geometry.getAttribute(nm); g.setAttribute(nm, new THREE.BufferAttribute(S.array.slice(v0 * S.itemSize, v1 * S.itemSize), S.itemSize)); }
      g.computeBoundingSphere(); const fm = new THREE.Mesh(g, m.material); fm.castShadow = m.castShadow; G.add(fm); }
    for (let v = v0; v < v1; v++) { A[v * 3] = A[v0 * 3]; A[v * 3 + 1] = A[v0 * 3 + 1]; A[v * 3 + 2] = A[v0 * 3 + 2]; } P.addUpdateRange(v0 * 3, (v1 - v0) * 3); P.needsUpdate = true; }
  /* the break FX: glass chips, neon sparks, stone dust */
  try { const n = p.n, glassy = p.kind === 'glass' || p.kind === 'shop' || p.kind === 'bal'; if (p.kind === 'glass') for (let q = 0; q < 14; q++) spawnDebris(c.x + rand(-.9, .9), c.y + rand(-.6, .6), c.z + rand(-.9, .9), n.x * rand(2, 6) + rand(-1.5, 1.5), rand(.5, 3.5), n.z * rand(2, 6) + rand(-1.5, 1.5), q % 3 ? 0xbff4ff : 0xff9ad8, rand(.05, .12), rand(.7, 1.4), 10);
    if (glassy) for (let q = 0; q < 10; q++) spawnDebris(c.x + rand(-.8, .8), c.y + rand(0, 1.4), c.z + rand(-.8, .8), n.x * rand(2, 5) + rand(-1.5, 1.5), rand(1, 4), n.z * rand(2, 5) + rand(-1.5, 1.5), q % 2 ? 0x7fe8ff : 0xffb0e0, rand(.06, .14), rand(.8, 1.6), 9);
    if (p.r.neon || p.kind === 'neon' || p.kind === 'sign' || p.kind === 'ledge') for (let q = 0; q < 8; q++) spawnDebris(c.x, c.y, c.z, n.x * rand(1, 3) + rand(-2, 2), rand(1, 5), n.z * rand(1, 3) + rand(-2, 2), 0xff8ad8, rand(.04, .08), rand(.3, .7), 12);
    for (let q = 0; q < 4; q++) puff(c.clone().add(W1BV.set(rand(-1, 1), rand(-.5, .5), rand(-1, 1))), W1BV.set(n.x * rand(.5, 1.5), rand(.2, 1), n.z * rand(.5, 1.5)).clone(), rand(.9, 1.6), .3, rand(1, 1.8), 0xd8d0e8, 0x7a7090, false, .45, 1.8, .8); } catch (e) {}
  if (G) { G.position.copy(c); scene.add(G); const n = p.n, big = p.kind === 'floor' || p.kind === 'fire'; W1BD.fall.push({ G, v: new THREE.Vector3(n.x * rand(1.5, 3.5) + rand(-.8, .8), big ? rand(-1, .5) : rand(1, 3.5), n.z * rand(1.5, 3.5) + rand(-.8, .8)), w: new THREE.Vector3(rand(-3, 3), rand(-2, 2), rand(-3, 3)).multiplyScalar(big ? .25 : 1), t: 0, rest: 0 }); }
  W1BD.ms.detLast = +(performance.now() - t0).toFixed(2); }
/* the POLL (the hubDeps pattern; the breakables worker's note: 02 collapse drops loose cells without removeCell): a slice of the pieces a frame re-counts
   its missing cells -- every piece is checked a few times a second, whatever carved it */
function w1bPoll() { const P = W1BD.pieces, n = P.length; if (!n) return; const per = Math.min(n, 120); for (let q = 0; q < per; q++) { const p = P[W1BD.pi = ((W1BD.pi || 0) + 1) % n]; if (!p || p.dead) continue;
    let g = 0; for (const K of p.sup) if (!cells.has(K)) g++; if (g > p.gone) p.gone = g; if (p.gone >= p.need) w1bDetach(p); } }
function w1bFallTick(dt) { for (let i = W1BD.fall.length - 1; i >= 0; i--) { const F = W1BD.fall[i], G = F.G; F.t += dt;
    if (!F.rest) { F.v.y -= 18 * dt; G.position.addScaledVector(F.v, dt); G.rotation.x += F.w.x * dt; G.rotation.y += F.w.y * dt; G.rotation.z += F.w.z * dt;
      const gy = groundUnder(G.position.x, G.position.z, G.position.y + .5); if (G.position.y < gy + .25) { G.position.y = gy + .25; if (Math.abs(F.v.y) > 3) { F.v.y *= -.3; F.v.x *= .5; F.v.z *= .5; F.w.multiplyScalar(.4); } else F.rest = F.t; } }
    if (F.rest && F.t - F.rest > 4) { G.position.y -= dt * .5; if (F.t - F.rest > 6.5) { scene.remove(G); for (const m of G.children) m.geometry.dispose(); W1BD.fall.splice(i, 1); } }
    if (F.t > 14) { scene.remove(G); for (const m of G.children) m.geometry.dispose(); W1BD.fall.splice(i, 1); } } }
/* the carve hook: every cell that goes (shot, melee, blast, collapse) tells the pieces hung on it */
removeCell = (rc => function (c) { const r = rc.apply(this, arguments); try { if (c && W1BD.byK.size) { const L = W1BD.byK.get(c.K); if (L) { W1BD.byK.delete(c.K); for (const id of L) { const p = W1BD.pieces[id]; if (p && !p.dead && ++p.gone >= p.need) w1bDetach(p); } } } } catch (e) { if (!W1B.err) W1B.err = 'detach ' + e.message; } return r; })(removeCell);
/* THE BLOCK: 6 buildings round a 10 m street, alleys 5 m (a running jump) and 9 m (a double jump) -- block metres, the street along x at z 0 */
const W1BBLOCK = [
  { type: 'low', x: -30, z: -17, w: 12, d: 12, h: 8, street: 2, gold: true, seed: 3, awn: 'pinkM', run: [1, 3], climb: [3], roof: ['ac', 'vents', 'antenna'] },
  { type: 'mid', x: -13, z: -19, w: 14, d: 14, h: 11.5, street: 2, seed: 5, fire: true, roof: ['tank', 'ac', 'dish'] },
  { type: 'tall', x: 10, z: -21, w: 16, d: 16, h: 19.5, pod: 10, set: 2.5, street: 2, seed: 7, blade: true, roof: ['antenna', 'dish', 'ac', 'hut'] },
  { type: 'shop', x: -28, z: 5, w: 12, d: 10, h: 8, street: 0, gold: true, seed: 11, run: [1, 3], roof: ['vents', 'ac'] },
  { type: 'mid', x: -7, z: 5, w: 14, d: 12, h: 11.5, street: 0, seed: 13, carve: { cx: 1, cz: 0, w: 7, y0: 7 }, roof: ['tank', 'antenna'] },
  { type: 'low', x: 12, z: 5, w: 10, d: 14, h: 8, street: 0, seed: 17, awn: 'cyanM', run: [1, 3], climb: [1], roof: ['hut', 'ac'] } ];
function w1bBlockBuild(O, list, o = {}) { try { if (window.gc) window.gc(); } catch (e) {} const t0 = performance.now(), heap0 = performance.memory ? performance.memory.usedJSHeapSize : 0, B = { I0: Math.round(O.x / CELL), J0: Math.round(O.y / CELL), K0: Math.round(O.z / CELL) };
  const X = w1bX(77); X.y0 = B.J0 * CELL; const houses = [], wasRec = recording; recording = false;
  for (const b of list || W1BBLOCK) houses.push(w1bHouse(B, b, X)); const sealed = houses.filter(h => BSEAL && BSEAL.m.has(h.sid)).length;
  /* CABLES between neighbouring roofs (an odd accent: a sagging line with glowing beads, hung on a parapet cell at each end; either end carved = it drops) */
  { const L = list || W1BBLOCK, rr = w1bRng(99); for (let a = 0; a < houses.length; a++) for (let c = a + 1; c < houses.length; c++) { const A = houses[a].roofs[houses[a].roofs.length - 1], C = houses[c].roofs[houses[c].roofs.length - 1];
      const ax = Math.max(A.x0, Math.min(C.x0, A.x1)), az = Math.max(A.z0, Math.min(C.z0, A.z1)); const cx = Math.max(C.x0, Math.min(ax, C.x1)), cz = Math.max(C.z0, Math.min(az, C.z1)); const D = Math.hypot(cx - ax, cz - az); if (D < 3 || D > 16 || rr() < .35) continue;
      const pa = new THREE.Vector3(ax, A.top + .6, az), pc = new THREE.Vector3(cx, C.top + .6, cz), K1 = key(Math.floor(ax / CELL - (ax > A.x0 + .1 ? 1 : 0)), Math.round(A.top / CELL), Math.floor(az / CELL - (az > A.z0 + .1 ? 1 : 0))), K2 = key(Math.floor(cx / CELL - (cx > C.x0 + .1 ? 1 : 0)), Math.round(C.top / CELL), Math.floor(cz / CELL - (cz > C.z0 + .1 ? 1 : 0)));
      const sag = .8 + D * .08, N = 8, P = []; for (let q = 0; q <= N; q++) { const t = q / N; P.push(pa.clone().lerp(pc, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0))); }
      const col = rr() < .5 ? W1BC.pink : W1BC.cyan; w1bPiece(X, 'cable', [K1, K2, K1 - 1, K2 - 1].filter(k => cells.has(k)), .2, () => { for (let q = 0; q < N; q++) w1bBar(X, 'metal', P[q].toArray(), P[q + 1].toArray(), .035, W1BC.metD); for (const t of [3, 5]) w1bBox(X, 'glow', P[t].x, P[t].y - .06, P[t].z, .1, .1, .1, col); }, { n: new THREE.Vector3(0, -1, 0) }); } }
  const tc = performance.now(); try { cellsDirty(); } catch (e) {}
  const Bt = w1bBatch(X, 'block'); Bt.city = true; { const R = houses.flatMap(h => h.roofs || []), x0 = Math.min(...R.map(q => q.x0)), x1 = Math.max(...R.map(q => q.x1)), z0 = Math.min(...R.map(q => q.z0)), z1 = Math.max(...R.map(q => q.z1)); Bt.ctr = new THREE.Vector3((x0 + x1) / 2, O.y + 8, (z0 + z1) / 2); Bt.rad = Math.hypot(x1 - x0, z1 - z0) / 2; } Bt.byKey = {}; for (const m of Bt.meshes) if (!m.isInstancedMesh) Bt.byKey[m.name.slice(4)] = m; X.bt = Bt; scene.add(Bt.root); recording = wasRec; for (const k of W1BKEYS) X.B[k] = null; X.anim = null;   /* the build arrays go (the meshes hold the data; the pieces keep ranges only) */
  const t1 = performance.now(); try { if (window.gc) window.gc(); } catch (e) {} const heap1 = performance.memory ? performance.memory.usedJSHeapSize : 0;   /* (heap: precise only with the tool's --expose-gc + precise-memory flags) */
  const blk = { id: o.id || 'blk' + ((W1BD.nB = (W1BD.nB || 0) + 1)), O: O.clone(), B, houses, Bt, X, cells: houses.reduce((s, h) => s + h.n, 0), pieces: W1BD.pieces.filter(p => p.X === X).length, pieceKinds: W1BD.pieces.reduce((a, p) => (a[p.kind] = (a[p.kind] || 0) + 1, a), {}), buildMs: +(t1 - t0).toFixed(1), cellsMs: +(tc - t0).toFixed(1), sealed, heapMB: +((heap1 - heap0) / 1048576).toFixed(1) };
  (W1BD.blocks = W1BD.blocks || []).push(blk); if (!o.api) W1BD.blk = blk; return blk; }
/* the block's cost now: its cells' drawn faces (the stone shards over its footprint) + its dressing meshes */
function w1bBlockCost(k) { k = k || W1BD.blk; if (!k) return null; let faces = 0, shards = 0, cellsLive = 0; const R = k.houses.flatMap(h => h.roofs || []), x0 = Math.min(...R.map(q => q.x0)) - 2, x1 = Math.max(...R.map(q => q.x1)) + 2, z0 = Math.min(...R.map(q => q.z0)) - 2, z1 = Math.max(...R.map(q => q.z1)) + 2;
  for (const M of SHARDS.values()) { if (!M.visible || !M.count || !M.userData.box) continue; const bx = M.userData.box; if (bx.max.x < x0 || bx.min.x > x1 || bx.max.z < z0 || bx.min.z > z1 || bx.max.y < k.O.y - 5) continue; shards++; faces += M.count; }
  for (const h of k.houses) for (const K of h.keys) if (cells.has(K)) cellsLive++;
  const d = w1bStat(k.Bt); return { cells: cellsLive, shards, cellTris: faces * 2, dressDraws: d.draws, dressTris: d.tris, draws: shards + d.draws, tris: faces * 2 + d.tris, falling: W1BD.fall.length, detached: W1BD.det }; }
/* ---- THE LAYOUT'S API (agreed with the layout worker): w1bBlock(rows, { origin, rot | rotY, sec, lod, id }) -> { root, colliders, ledges, roofs, stat(), dispose() }
   rows, in the SECTOR frame: { id, type: 'low' (8.5 m) | 'mid' (12) | 'tall' (21, a 10 m ledge 2.5 m deep) | 'shop' (8.5, shop fronts) | 'corner' (12, a blasted corner),
   at: [x, z] the footprint centre, w, d (m, whole metres), face: the street side (0 -Z, 1 +X, 2 +Z, 3 -X), seed, h (the class height incl. the parapet),
   run: [faces she wall-runs] (default: all but the back), back (default: opposite the street), gold, roof: ['ac', 'tank', ...], fire: true (a fire escape on the
   back), awn: 'pinkM' | 'cyanM' (an awning over the door), blade: true, climb: [faces with a RUN STRIPE] (default: the street if runnable) }. houses[].stripes = the
   stripes' world spots (x, z on the face plane, n the face normal, y0..top). origin = the platform top (world; y snapped to the 0.5 m cells so the base anchors),
   rot = the layout's quarter turns (secTf's sense). Cells are added at run time (a blasted building stays blasted). lod: reserved. Nothing builds by itself. */
const W1BTYPE = { low: { h: 8 }, mid: { h: 11.5 }, tall: { h: 19.5, pod: 10, set: 2.5 }, shop: { h: 8, type: 'shop' }, corner: { h: 11.5, type: 'mid', carve: { sx: 1, sz: -1, w: 7, y0: 7 } } };
function w1bBlock(rows, o = {}) { const t0 = performance.now(), O0 = o.origin || [0, 0, 0], r = o.rot !== undefined ? ((o.rot % 4) + 4) % 4 : ((Math.round(-(o.rotY || 0) / (Math.PI / 2)) % 4) + 4) % 4, c = [[1, 0], [0, 1], [-1, 0], [0, -1]][r];
  const O = new THREE.Vector3(Math.round(O0[0] / CELL) * CELL, Math.round(O0[1] / CELL) * CELL, Math.round(O0[2] / CELL) * CELL), snapErr = +Math.abs(O.y - O0[1]).toFixed(3);
  const tf = (x, z) => [x * c[0] - z * c[1], x * c[1] + z * c[0]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]], fT = f => { const [a, b] = tf(N[f][0], N[f][1]); return N.findIndex(q => Math.round(q[0]) === Math.round(a) && Math.round(q[1]) === Math.round(b)); };
  const specs = rows.map((R, i) => { const T = W1BTYPE[R.type] || W1BTYPE.mid, [cx, cz] = tf(R.at[0], R.at[1]), w = r % 2 ? R.d : R.w, d = r % 2 ? R.w : R.d, x0 = Math.round((cx + O0[0] - O.x - w / 2) / CELL) * CELL, z0 = Math.round((cz + O0[2] - O.z - d / 2) / CELL) * CELL;
    const st = fT(R.face || 0), sp = Object.assign({}, T, { type: T.type || R.type, x: x0, z: z0, w, d, h: R.h ? R.h - .5 : T.h, street: st, seed: R.seed || (i + 1) * 7, gold: R.gold, roof: R.roof, fire: R.fire, awn: R.awn, blade: R.blade, id: R.id }); if (R.climb) sp.climb = R.climb.map(fT);
    if (R.back !== undefined) sp.back = fT(R.back); if (R.run) sp.run = R.run.map(fT);
    if (T.carve) { const [a, b] = tf(T.carve.sx, T.carve.sz); sp.carve = Object.assign({}, T.carve, { cx: a > 0 ? 1 : 0, cz: b > 0 ? 1 : 0 }); } return sp; });
  const blk = w1bBlockBuild(O, specs, { id: o.id || (o.sec ? o.sec + ':w1b' + ((W1BD.nB || 0) + 1) : undefined), api: true }); blk.sec = o.sec; blk.snapErr = snapErr;
  const pieces = W1BD.pieces.filter(p => p.X === blk.X), colliders = pieces.flatMap(p => p.st);
  return { id: blk.id, root: blk.Bt.root, colliders, ledges: blk.houses.flatMap(h => h.ledges), roofs: blk.houses.flatMap(h => h.roofs), houses: blk.houses.map(h => ({ id: h.b.id, sid: h.sid, type: h.b.type, cells: h.n, stripes: h.stripes, sealed: !!(typeof BSEAL !== 'undefined' && BSEAL.m.has(h.sid)) })),
    stat: () => Object.assign(w1bBlockCost(blk), { buildMs: blk.buildMs, apiMs: +(performance.now() - t0).toFixed(1), snapErr }), dispose: () => w1bBlockDispose(blk, pieces), blk }; }
/* gone quietly: its cells (removeCell's own steps minus the carve bookkeeping), its seals, its pieces + colliders, its meshes */
function w1bBlockDispose(blk, pieces) { for (const h of blk.houses) { for (const K of h.keys) { const c = cells.get(K); if (!c) continue; hideCell(c); cells.delete(K); structs.get(c.sid)?.delete(K); }
    try { if (typeof BSEAL !== 'undefined') BSEAL.m.delete(h.sid); } catch (e) {} structs.delete(h.sid); }
  for (const p of pieces) { p.dead = true; for (const st of p.st) { const i = STATIC.indexOf(st); if (i >= 0) STATIC.splice(i, 1); } for (const K of p.sup) W1BD.byK.delete(K); }
  W1BD.pieces = W1BD.pieces.filter(p => !pieces.includes(p)); W1BD.pieces.forEach((p, i) => p.id = i); W1BD.byK.clear(); for (const p of W1BD.pieces) for (const K of p.sup) { let L = W1BD.byK.get(K); if (!L) W1BD.byK.set(K, L = []); L.push(p.id); }
  scene.remove(blk.Bt.root); for (const m of blk.Bt.meshes) m.geometry.dispose(); const i = W1B.batches.indexOf(blk.Bt); if (i >= 0) W1B.batches.splice(i, 1); const j = (W1BD.blocks || []).indexOf(blk); if (j >= 0) W1BD.blocks.splice(j, 1); try { cellsDirty(); } catch (e) {} }
/* a measured BLAST (the game's own explode: carve + collapse + debris) */
function w1bBlast(x, y, z, R) { const n0 = W1BD.det, c0 = cells.size, t0 = performance.now(); explode(new THREE.Vector3(x, y, z), R || 3, 1.4); const ms = performance.now() - t0; const r = { ms: +ms.toFixed(1), cellsGone: c0 - cells.size, detached: W1BD.det - n0, at: [x, y, z].map(v => +v.toFixed(1)) }; (W1BD.ms.blasts = W1BD.ms.blasts || []).push(r); return r; }
/* the loader WARM-UP group: one draw of every variant the kit uses (stone / metal mesh + their shadow depth, metal instanced, the glow family incl. the additive
   spill, the stone cell family instanced + its instance colour), hidden under the world from load -- 0 programs compiled in play */
setTimeout(() => { if (!/[?&]sb=(world1|w1[a-z0-9]*|neon01)\b/.test(location.search)) return; /* (2443) only where World 1 can draw: in the story city this warm group added its programs for nothing */ try { w1bStoneFam(); const M = w1bMats(), X = w1bX(1); w1bBox(X, 'stone', 0, 0, 0, .1, .1, .1, W1BC.st); w1bBox(X, 'metal', 0, 0, 0, .1, .1, .1, W1BC.met); for (const k of ['glow', 'spill']) w1bGlow(X, k, 0, 0, 0, .1, .1, W1BT.flat, W1BC.white);
    const wg = new THREE.Group(); wg.name = 'w1b warm'; wg.position.set(0, -60, 0); wg.visible = false;
    for (const k of ['stone', 'metal', 'glow', 'spill']) { const m = new THREE.Mesh(w1bGeom(X.B[k]), M[k]); m.castShadow = m.receiveShadow = k === 'stone' || k === 'metal'; wg.add(m); }
    const G = w1bAnimGeo(), im = new THREE.InstancedMesh(G.fan, M.metal, 1); im.setMatrixAt(0, new THREE.Matrix4()); im.castShadow = true; wg.add(im);
    const S = w1bStoneFam(), w = new THREE.InstancedMesh(S.geometry, S.material, 1); w.setMatrixAt(0, new THREE.Matrix4()); w.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); w.castShadow = true; wg.add(w);
    scene.add(wg); W1B.warm = wg;
    /* + one warm SHARD (the block-faces variant a building's cells draw with, casting + receiving; the pads worker's find: shardGrow / the first shard compiled IN
       PLAY otherwise), the cube worker's pattern: World 1 + its sandboxes only, dropped once play has started */
    if (/[?&]sb=(w1\w*|world1|neon01)\b/.test(location.search) && !/[?&]w1bwarm=0\b/.test(location.search)) { const g = new THREE.Group(); g.name = 'w1b warm shard'; const Sh = shardMake(FAM.w1stone, 4); Sh.count = 1; Sh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -4000, 0)); Sh.setColorAt(0, new THREE.Color(1, 1, 1));
      Sh.visible = true; Sh.frustumCulled = false; Sh.castShadow = Sh.receiveShadow = true; g.add(Sh); scene.add(g); try { accentPatch(FAM.w1stone.material, 'block'); } catch (e) {} try { giSweep(g); kSweep(g); } catch (e) {}
      setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } setTimeout(() => { scene.remove(g); Sh.dispose(); }, 4000); }, 6000); }
  } catch (e) { W1B.err = 'warm ' + e.message; console.warn('w1b warm', e); } }, 0);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1B.sb && !W1B.built && model && !selecting) w1bSbBuild();
    if (W1B.sb && W1B.fog && scene.fog && !selecting) { scene.fog.near = Math.max(scene.fog.near, 120); scene.fog.far = Math.max(scene.fog.far, 600); }
    if (W1B.home && !selecting) w1bSbTick(dt); if (W1B.batches.length) w1bTick(dt); if (W1BD.fall.length) w1bFallTick(dt); if (W1BD.pieces.length) w1bPoll(); if ((W1B.spT = (W1B.spT || 0) - dt) <= 0) { W1B.spT = 1; w1bSplat(); } } catch (e) { if (!W1B.err) { W1B.err = String(e && e.message || e); console.warn('w1bld', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1bld = { W1B, W1BPART, W1BC, parts: () => W1B.parts, stat: () => W1B.rows ? W1B.rows.reduce((a, R) => { const q = w1bStat(R.Bt); a.draws += q.draws; a.tris += q.tris; return a; }, { draws: 0, tris: 0 }) : null, rows: () => W1B.rows && W1B.rows.map(R => ({ name: R.name, z: R.z, w: R.w, ...w1bStat(R.Bt) })), showRow: i => W1B.showRow(i), W1BD, block: () => W1BD.blk && Object.assign({}, W1BD.blk, { X: undefined, Bt: undefined, houses: W1BD.blk.houses.map(h => ({ type: h.b.type, cells: h.n })) }), cost: w1bBlockCost, blast: w1bBlast, lod: (on, far) => { if (on !== undefined) W1B.lod = on; if (far) W1B.lodFar = far; return W1B.batches.filter(b => b.far).length; }, w1bBlock, ledges: () => W1BD.blk && W1BD.blk.houses.flatMap(h => h.ledges), batch: w1bBatch, x: w1bX };
  if (!W1B.sb || typeof perfRow !== 'function') return;
  const btn = (lab, fn) => { const b = document.createElement('button'), l = () => b.textContent = typeof lab === 'function' ? lab() : lab; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('DEBUG', b); return l; };
  btn(() => 'W1 BLD LABELS: ' + (W1B.labels && W1B.labels.visible === false ? 'OFF' : 'ON'), () => { if (W1B.labels) W1B.labels.visible = !W1B.labels.visible; });
  btn(() => 'W1 BLD FOG: ' + (W1B.fog ? 'SPACE (pushed out to 600 m)' : 'GAME (the live fog)'), () => { W1B.fog = !W1B.fog; });
  btn(() => 'W1 BLD MOTION: ' + (W1B.still ? 'FROZEN' : 'ON'), () => { W1B.still = !W1B.still; });
  btn(() => 'W1 BLD WALL SPLATS (the accent sweep on the cell walls): ' + (W1B.splat ? 'ON' : 'OFF'), () => { W1B.splat = !W1B.splat; try { localStorage.setItem('jax.w1bsplat', W1B.splat ? '1' : '0'); } catch (e) {} w1bSplat(); });
  btn(() => 'W1 BLD FAR LOD (dressing past ' + W1B.lodFar + ' m: glows only): ' + (W1B.lod ? 'ON' : 'OFF'), () => { W1B.lod = !W1B.lod; });
  btn('W1 BLD: GO TO THE BREAKABLE BLOCK', () => { if (!W1B.bc) return; player.pos.set(W1B.bc.x, W1B.bc.y + .2, W1B.bc.z); player.vel.set(0, 0, 0); W1B.home.p.copy(player.pos); });
  btn('W1 BLD: BLAST the block (the mid on the street, its corner)', () => { const B = W1B.bc; if (B) w1bBlast(B.x + .5, B.y + 4, B.z - 5.4, 3.2); });
  const bl = btn(() => { const q = w1bBlockCost(), k = W1BD.blk; return q ? 'W1 BLD BLOCK: ' + q.cells + ' cells · ' + q.draws + ' draws (' + q.shards + ' cell shards + ' + q.dressDraws + ' dressing) · ' + (q.tris / 1000).toFixed(1) + 'k tris (cells ' + (q.cellTris / 1000).toFixed(1) + 'k) · build ' + k.buildMs + ' ms · +' + k.heapMB + ' MB · ' + q.detached + ' pieces off' : 'W1 BLD BLOCK: -'; }, () => {}); setInterval(bl, 1000);
  const st = btn(() => { const s = window.JAX.w1bld.stat(); return 'W1 BLD (parts sheet): ' + (s ? W1B.parts.length + ' parts · ' + s.draws + ' draws · ' + (s.tris / 1000).toFixed(1) + 'k tris' : 'not built') + (W1B.err ? ' · ERR ' + W1B.err : ''); }, () => {}); setInterval(st, 1000); }, 0);
