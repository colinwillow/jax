// ================================================================ WORLD 1 PARTS 5 + 9: THE PADS KIT, `W1PK` (docs/WORLD1_KIT.md: "we're building Legos" -- parts ->
// sub-assemblies -> structures). Reference: images/reference/world1/sector01_module_colin.jpg (the START / ENTRY pad, bottom left; the EXIT saucer, top right).
// Step 1 (this file's first build): the PARTS -- every piece of the start pad, the exit saucer and the launcher as its own builder, each returning geometry
// per SHARED material (W1PK.M: body / glow / add -- three materials for the whole kit, so a finished pad is ~3 draws + its moving parts), and the
// PARTS SHEET sandbox (?sb=w1parts) that shows every part on a shelf, alive, with its draws / tris.
//  * One PAINTED ATLAS (W1PK.tex, 1024, 4 x 4 cells, painted on a canvas at load: brushy layered strokes, chipped bevels, grime, panel seams, rivets;
//    the deck cell is his hand-painted plating, the stone cells start from his concrete -- textures/ground/*.webp): every surface samples a cell (w1pkUV).
//  * Real shapes, no box modelling: lathe profiles (hulls, nacelles, tiers, rings), bevelled extrusions (rim blocks, fins, panels, wedges), chamfered
//    blocks -- every edge broken. Big / medium / small detail: the blocks, their seams + light slots, rivets / vents in the paint.
//  * Glow reads at night by itself (MeshBasic, HDR vertex colours); additive parts (holo screens, plumes, the ring beam) share one additive material and
//    flicker / pulse by VERTEX COLOUR, never by a new material: 0 new programs in play (the three materials are drawn once under the loader: W1PK.warm).
// Part ids (the sheet's order): START pad -- deck, rimBlock, rimCorner, innerRing, edgeStrip, holoPost, holoPanel, keel, thruster, plume, bridge;
// EXIT saucer -- tier, tierBlock, collar, well, ringBeam, beamRing, fin, segment, walkway, pod; LAUNCHER -- lchBase, lchBarrel, lchCheek.
const W1PK = { on: /[?&]sb=w1parts\b/.test(location.search), N: 1024, C: 4, parts: {}, built: false, err: null, shelf: [], t: 0 };
// ---- THE ATLAS: 16 cells (index = row * 4 + col; v up from the bottom like three's uvs)
const W1PKCELL = { stone: 0, stoneDark: 1, deck: 2, metal: 3, light: 4, holoA: 5, holoB: 6, holoC: 7, plume: 8, ringDash: 9, windows: 10, chevron: 11, under: 12, nozzle: 13, cable: 14, trimTile: 15 };
function w1pkPaint(imgs = {}) { const N = W1PK.N, S = N / W1PK.C, cv = W1PK.cv || (W1PK.cv = document.createElement('canvas')); cv.width = cv.height = N; const g = cv.getContext('2d');
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rn() * (b - a);
  const cell = (i, fn) => { const x = (i % 4) * S, y = N - (Math.floor(i / 4) + 1) * S; g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.translate(x, y); fn(g, S); g.restore(); };
  const strokes = (n, cols, w0, w1, a0 = .05, a1 = .18) => { for (let k = 0; k < n; k++) { g.strokeStyle = cols[k % cols.length]; g.globalAlpha = R(a0, a1); g.lineWidth = R(w0, w1); g.lineCap = 'round';
    const x = R(-10, S + 10), y = R(-10, S + 10), a = R(-.5, .5) + (rn() < .5 ? 0 : Math.PI / 2), l = R(8, 60); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + R(-6, 6), y + Math.sin(a) * l * .5 + R(-6, 6), x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1; };
  const base = (img, tint, fallback) => { if (img) { g.drawImage(img, 0, 0, S, S); g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; } else { g.fillStyle = fallback; g.fillRect(0, 0, S, S); } };
  const seams = (n, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = .7; for (let k = 1; k < n; k++) { const p = k * S / n + R(-2, 2); g.beginPath(); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); } g.globalAlpha = 1; };
  const chips = (n, hi, lo) => { for (let k = 0; k < n; k++) { const x = R(0, S), y = R(0, S), r = R(2, 7); g.fillStyle = lo; g.globalAlpha = .55; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 5; q++) g.lineTo(x + Math.cos(q * 1.3) * r * R(.5, 1.2), y + Math.sin(q * 1.3) * r * R(.5, 1.2)); g.fill(); g.fillStyle = hi; g.globalAlpha = .45; g.fillRect(x - r * .6, y - r - 1, r * 1.2, 1.5); } g.globalAlpha = 1; };
  const rivets = (n, step) => { for (let y = step / 2; y < S; y += step) for (let x = step / 2; x < S; x += S / n) { g.fillStyle = '#1b1722'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); g.fillStyle = 'rgba(220,210,240,.5)'; g.beginPath(); g.arc(x - .7, y - .7, 1.1, 0, 7); g.fill(); } };
  const bevel = (lt, dk, w = 5) => { g.fillStyle = lt; g.globalAlpha = .55; g.fillRect(0, 0, S, w); g.fillRect(0, 0, w, S); g.fillStyle = dk; g.fillRect(0, S - w, S, w); g.fillRect(S - w, 0, w, S); g.globalAlpha = 1; };
  // stone: his concrete, tinted to the sector's purple stone, painted over: brushy strokes, chipped edges, block seams, an edge highlight
  cell(W1PKCELL.stone, () => { base(imgs.concrete, '#c2b6e6', '#9a8fc2'); strokes(260, ['#a597c9', '#4d4468', '#7b6fa3', '#c3b6e6'], 3, 9); seams(4, '#2c2540', 2.5); chips(40, '#d9cff2', '#2f2843'); bevel('#d8ccf6', '#1e1a2b'); });
  cell(W1PKCELL.stoneDark, () => { base(imgs.concrete, '#8a7fb0', '#6c6290'); strokes(220, ['#6d6290', '#302a44', '#53497a'], 3, 10); seams(3, '#1c1829', 3); chips(30, '#a99cd0', '#1a1624'); bevel('#9f93c6', '#120f1a'); });
  // deck: his hand-painted plating (rivets + seams), darkened, a little purple
  cell(W1PKCELL.deck, () => { base(imgs.plating, '#9e97ba', '#5a5670'); strokes(120, ['#5d5872', '#2a2735', '#8b85a3'], 2, 6, .04, .12); });
  cell(W1PKCELL.metal, () => { g.fillStyle = '#4a4558'; g.fillRect(0, 0, S, S); strokes(300, ['#4a4558', '#24212d', '#5f5a70', '#2f2b3a'], 2, 7); seams(2, '#15131b', 3); rivets(6, S / 2); chips(25, '#8d86a4', '#121017'); bevel('#77718b', '#0f0d14', 4); });
  // light: a lit tube (white core, a painted falloff) -- the glow parts sample it, their vertex colour gives the hue
  cell(W1PKCELL.light, () => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(.35, '#fff'); gr.addColorStop(.5, '#fff'); gr.addColorStop(.65, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,.25)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); strokes(40, ['#ffffff', '#d8d8ff'], 2, 5, .1, .3); });
  // holo screens (painted UI line art, white on black: the additive material + vertex colour make them cyan)
  const holo = k => () => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = .55; g.strokeRect(8, 8, S - 16, S - 16); g.globalAlpha = .9;
    const br = (x, y, sx, sy) => { g.beginPath(); g.moveTo(x + sx * 18, y); g.lineTo(x, y); g.lineTo(x, y + sy * 18); g.stroke(); }; br(14, 14, 1, 1); br(S - 14, 14, -1, 1); br(14, S - 14, 1, -1); br(S - 14, S - 14, -1, -1);
    g.globalAlpha = .7; if (k === 0) { g.beginPath(); for (let x = 30; x < S - 30; x += 6) g.lineTo(x, S * .55 + Math.sin(x * .07) * 22 + R(-6, 6)); g.stroke(); for (let y = 40; y < 90; y += 12) g.fillRect(30, y, R(40, 120), 5); }
    else if (k === 1) { g.beginPath(); g.arc(S / 2, S / 2, S * .28, 0, 7); g.stroke(); g.beginPath(); g.moveTo(S / 2, S * .2); g.lineTo(S * .7, S * .66); g.lineTo(S * .3, S * .66); g.closePath(); g.stroke(); for (let k2 = 0; k2 < 12; k2++) { const a = k2 / 12 * 6.28; g.fillRect(S / 2 + Math.cos(a) * S * .36 - 2, S / 2 + Math.sin(a) * S * .36 - 2, 4, 4); } }
    else { for (let y = 30; y < S - 30; y += 10) { g.globalAlpha = R(.2, .8); g.fillRect(30, y, R(30, S - 60), 4); } g.globalAlpha = .9; g.strokeRect(S * .62, S * .25, S * .22, S * .3); }
    g.globalAlpha = .12; for (let y = 0; y < S; y += 4) g.fillRect(0, y, S, 1.5); g.globalAlpha = 1; };   /* + scan lines */
  cell(W1PKCELL.holoA, holo(0)); cell(W1PKCELL.holoB, holo(1)); cell(W1PKCELL.holoC, holo(2));
  // plume: a soft vertical falloff with painted streaks (thruster light shining down; the ring beam's shell)
  cell(W1PKCELL.plume, () => { const gr = g.createLinearGradient(0, S, 0, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 40; k++) { const x = R(0, S), w = R(1, 4); const sg = g.createLinearGradient(0, S, 0, R(0, S * .6)); sg.addColorStop(0, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(x, 0, w, S); } g.globalCompositeOperation = 'source-over'; });
  cell(W1PKCELL.ringDash, () => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 32) { g.fillStyle = '#fff'; g.globalAlpha = .95; g.fillRect(x + 3, S * .3, 22, S * .4); g.globalAlpha = .4; g.fillRect(x + 26, S * .42, 4, S * .16); } g.globalAlpha = 1; });
  // windows: dark panel, lit window slits (glow cell: the vertex colour lights them)
  cell(W1PKCELL.windows, () => { g.fillStyle = '#05040a'; g.fillRect(0, 0, S, S); for (let y = 24; y < S - 20; y += 58) for (let x = 14; x < S - 20; x += 40) { g.fillStyle = rn() < .8 ? '#fff' : '#555'; g.fillRect(x, y, 26, 34); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + 24, 26, 10); } });
  cell(W1PKCELL.chevron, () => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.lineWidth = 16; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(40, 60 + k * 60); g.lineTo(S / 2, 30 + k * 60); g.lineTo(S - 40, 60 + k * 60); g.stroke(); } });
  // underside: dark grimy metal, struts + vents painted in, soot
  cell(W1PKCELL.under, () => { g.fillStyle = '#353042'; g.fillRect(0, 0, S, S); strokes(260, ['#332e3f', '#15121b', '#3d3849'], 3, 11); for (let x = 20; x < S; x += 56) { g.fillStyle = '#0d0b12'; for (let y = 30; y < S - 30; y += 9) g.fillRect(x, y, 24, 4); } rivets(5, S / 3); g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 20; k++) { g.beginPath(); g.arc(R(0, S), R(0, S), R(6, 24), 0, 7); g.fill(); } });
  cell(W1PKCELL.nozzle, () => { const gr = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(.45, '#bbb'); gr.addColorStop(.8, '#333'); gr.addColorStop(1, '#111'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.cos(a) * S / 2, S / 2 + Math.sin(a) * S / 2); g.stroke(); } });
  cell(W1PKCELL.cable, () => { g.fillStyle = '#1d1a24'; g.fillRect(0, 0, S, S); g.strokeStyle = '#3a3546'; g.lineWidth = 6; for (let y = -S; y < S * 2; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + S * .5); g.stroke(); } strokes(60, ['#4b4559', '#0e0c12'], 2, 5); });
  cell(W1PKCELL.trimTile, () => { base(imgs.concrete, '#ada1d2', '#8a7fb0'); strokes(160, ['#9b8fc2', '#3e3657'], 2, 7); for (let x = 0; x < S; x += S / 4) { g.fillStyle = '#231e33'; g.fillRect(x, 0, 4, S); g.fillStyle = 'rgba(230,220,255,.35)'; g.fillRect(x + 4, 0, 2, S); } g.fillStyle = '#16121f'; g.fillRect(S * .2, S * .62, S * .6, S * .12); bevel('#e0d6fb', '#1a1624'); });
  if (!W1PK.tex) { W1PK.tex = new THREE.CanvasTexture(cv); W1PK.tex.colorSpace = THREE.SRGBColorSpace; W1PK.tex.anisotropy = 4; W1PK.tex.name = 'w1 pads atlas'; } else W1PK.tex.needsUpdate = true; }
// his painted sources, then a repaint (the atlas is usable at once with the painted fallbacks)
function w1pkLoad() { w1pkPaint(); const imgs = {}, want = { concrete: 'textures/ground/concrete.webp', plating: 'textures/ground/plating.webp' }; let n = 0;
  for (const [k, u] of Object.entries(want)) { const im = new Image(); im.onload = () => { imgs[k] = im; if (++n === 2) w1pkPaint(imgs); }; im.onerror = () => { if (++n === 2) w1pkPaint(imgs); }; im.src = u; } }
// ---- THE THREE SHARED MATERIALS (made at load, drawn under the loader: W1PK.warm)
function w1pkMats() { if (W1PK.M) return W1PK.M; if (!W1PK.tex) w1pkLoad();
  const M = W1PK.M = { body: new THREE.MeshStandardMaterial({ map: W1PK.tex, vertexColors: true, roughness: .72, metalness: .14, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: W1PK.tex, emissiveIntensity: .16 }),   /* (a faint self-light from the paint: the stone's painted detail still reads at night) */
    glow: new THREE.MeshBasicMaterial({ map: W1PK.tex, vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
    add: new THREE.MeshBasicMaterial({ map: W1PK.tex, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }) };
  M.body.name = 'w1 kit body'; M.glow.name = 'w1 kit glow'; M.add.name = 'w1 kit add'; M.body.userData.noAccent = 1; return M; }
// ---- GEOMETRY HELPERS: every geometry gets position / normal / uv (into its atlas cell) / color, non-indexed-safe, so a part merges with any other
function w1pkUV(g, cell, rep = 1) { const uv = g.attributes.uv; if (!uv) return g; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const S = 1 / W1PK.C, cx = (cell % 4) * S, cy = Math.floor(cell / 4) * S, pad = S * .02, du = u1 - u0 || 1, dv = v1 - v0 || 1;
  for (let i = 0; i < uv.count; i++) { let u = (uv.getX(i) - u0) / du, v = (uv.getY(i) - v0) / dv; if (rep > 1) { u = (u * rep) % 1; v = (v * rep) % 1; } uv.setXY(i, cx + pad + u * (S - 2 * pad), cy + pad + v * (S - 2 * pad)); } return g; }
function w1pkCol(g, c, k = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c[0] * k; a[i * 3 + 1] = c[1] * k; a[i * 3 + 2] = c[2] * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function w1pkFix(g) { if (g.index === null) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.color) w1pkCol(g, [1, 1, 1]); return g; }
// a part = { body: [], glow: [], add: [] } of finished geometries; P.put(kind, geo, cell, colour, rep)
function w1pkPart() { const P = { body: [], glow: [], add: [] }; P.put = (k, g, cell, c = [1, 1, 1], rep = 1) => { w1pkUV(g, cell, rep); w1pkCol(g, c); P[k].push(w1pkFix(g)); return g; };
  P.merge = (Q, m) => { for (const k of ['body', 'glow', 'add']) for (const g of Q[k]) P[k].push(m ? g.clone().applyMatrix4(m) : g.clone()); return P; }; return P; }
// a chamfered block (a bevelled extrusion: no clean box edge), w x h x d, chamfer c, centred on x / z, sitting on y = 0
function w1pkBlock(w, h, d, c = .12) { const s = new THREE.Shape(), x = w / 2 - c, z = d / 2 - c; s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, h - 2 * c), bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, c, 0); return g; }
// a lathe ring / hull from a profile [[r, y], ...], n sides (8 = the pad's octagon; 24+ = round)
function w1pkLathe(prof, n, a0 = 0, al = Math.PI * 2) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), n, a0, al); return g; }
// a flat ring sector facing UP at height y (angles like the lathe's: x = r sin a, z = r cos a)
function w1pkFlat(r0, r1, n, a0, al, y) { const g = new THREE.RingGeometry(Math.max(r0, .001), r1, n, 1, Math.PI / 2 - a0 - al, al); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
// an extruded outline (x, y points) d deep, bevelled
function w1pkFin(pts, d, c = .1) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * c), bevelEnabled: true, bevelThickness: c, bevelSize: c, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -d / 2 + c); return g; }
const W1PKC = { stone: [1, 1, 1], stoneB: [.86, .84, .95], metal: [1, 1, 1], cyan: [.35, 2.3, 2.6], cyanDim: [.08, .45, .55], pink: [2.6, .45, 1.7], pinkDim: [.45, .08, .3], white: [2.2, 2.2, 2.4], orange: [2.6, 1.1, .3], dead: [.12, .11, .15] };
const _w1pkM = new THREE.Matrix4(), _w1pkQ = new THREE.Quaternion(), _w1pkV = new THREE.Vector3(), _w1pkS = new THREE.Vector3(1, 1, 1), _w1pkE = new THREE.Euler();
const w1pkTRS = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => _w1pkM.compose(_w1pkV.set(x, y, z), _w1pkQ.setFromEuler(_w1pkE.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? _w1pkS.set(s, s, s) : s).clone();
// ================================================================ THE PARTS (each a pure builder: opts -> part; sizes in metres, measured to her: the deck at y 0)
const W1PKP = {
  // ---- START PAD
  // the deck: an octagon of painted plating tiles (8 wedge tiles, a seam between each), the landing ring inset at its centre
  deck: (o = {}) => { const P = w1pkPart(), R = o.R || 12.2, n = 8; for (let k = 0; k < n; k++) P.put('body', w1pkFlat(R * .3, R, 1, Math.PI / 8 + k * Math.PI * 2 / n + .012, Math.PI * 2 / n - .024, 0), W1PKCELL.deck, W1PKC.stone);
    P.put('body', w1pkFlat(0, R * .3 - .05, 8, Math.PI / 8, Math.PI * 2, -.02), W1PKCELL.deck, [.8, .78, .9]);
    for (let k = 0; k < 24; k++) { if (k % 3 === 2) continue; const a = k / 24 * Math.PI * 2, g = w1pkFlat(R * .52, R * .56, 3, a, Math.PI * 2 / 24 * .7, .03); P.put('glow', g, W1PKCELL.light, W1PKC.cyan); }   /* the dashed landing circle */
    for (let k = 0; k < 4; k++) { const g = w1pkBlock(.5, .05, 1.4, .02); g.applyMatrix4(w1pkTRS(Math.sin(k * Math.PI / 2 + .4) * R * .78, .01, Math.cos(k * Math.PI / 2 + .4) * R * .78, k * Math.PI / 2 + .4)); P.put('glow', g, W1PKCELL.light, W1PKC.orange); }   /* small orange marks */
    return P; },
  // a rim block: one chunky bevelled block of the outer wall, a recessed light slot on its face, a cap stone on top (the rim is 8 sides x n of these)
  rimBlock: (o = {}) => { const P = w1pkPart(), w = o.w || 3.6, h = o.h || 1.6, d = o.d || 1.5;
    P.put('body', w1pkBlock(w, h, d, .14).translate(0, -h + .55, 0), W1PKCELL.trimTile, W1PKC.stone);
    P.put('body', w1pkBlock(w * .96, .32, d * 1.08, .08).translate(0, .55, 0), W1PKCELL.stone, W1PKC.stoneB);   /* the cap */
    P.put('body', w1pkBlock(w * .7, .38, .2, .05).translate(0, -h * .55, d / 2 - .02), W1PKCELL.metal, [.7, .7, .8]);   /* the slot's housing */
    P.put('glow', w1pkBlock(w * .62, .16, .08, .03).translate(0, -h * .55 + .11, d / 2 + .08), W1PKCELL.light, W1PKC.cyan);   /* the light slot */
    return P; },
  // a rim corner: a taller chamfered pier where two sides meet (it carries a holo post)
  rimCorner: (o = {}) => { const P = w1pkPart(), h = o.h || 2.1; P.put('body', w1pkLathe([[1.25, -1.6], [1.25, .2], [1.1, .4], [1.1, .75], [.85, .95], [0, .95]], 8, Math.PI / 8), W1PKCELL.stoneDark, W1PKC.stone);
    P.put('glow', w1pkLathe([[1.27, -.7], [1.27, -.55]], 8, Math.PI / 8), W1PKCELL.light, W1PKC.cyan); void h; return P; },
  // the inner ring: the raised step inside the rim, its neon strip along the deck edge
  innerRing: (o = {}) => { const P = w1pkPart(), R = o.R || 12.2; P.put('body', w1pkLathe([[R, 0], [R, .25], [R + .3, .35], [R + 1.4, .35], [R + 1.4, -.6]], 8, Math.PI / 8), W1PKCELL.stone, W1PKC.stoneB, 1);
    P.put('glow', w1pkLathe([[R - .02, .06], [R - .02, .2]], 8, Math.PI / 8), W1PKCELL.light, W1PKC.cyan); return P; },
  // an edge strip: a neon tube in brackets along the outer face
  edgeStrip: (o = {}) => { const P = w1pkPart(), L = o.L || 3.4; const t = new THREE.CylinderGeometry(.07, .07, L, 6, 1).rotateZ(Math.PI / 2); P.put('glow', t, W1PKCELL.light, o.c || W1PKC.cyan);
    for (const x of [-L / 2 + .2, 0, L / 2 - .2]) P.put('body', w1pkBlock(.12, .26, .2, .03).translate(x, -.13, -.06), W1PKCELL.metal); return P; },
  // a holo post: a slim mast + an emitter head (the panel floats from it)
  holoPost: (o = {}) => { const P = w1pkPart(), h = o.h || 2.6; P.put('body', w1pkLathe([[.22, 0], [.18, .1], [.09, .2], [.08, h], [.16, h + .08], [.16, h + .2], [.06, h + .3]], 8), W1PKCELL.metal);
    P.put('glow', w1pkLathe([[.17, h + .1], [.17, h + .18]], 8), W1PKCELL.light, W1PKC.cyan); return P; },
  // a holo panel: a thin frame + the painted UI screen (additive, flickers by vertex colour)
  holoPanel: (o = {}) => { const P = w1pkPart(), w = o.w || 2.4, h = o.h || 1.5, cell = o.cell ?? W1PKCELL.holoA;
    const scr = new THREE.PlaneGeometry(w, h); P.put('add', scr, cell, W1PKC.cyan.map(x => x * .55));
    for (const [x, y, ww, hh] of [[0, h / 2, w + .1, .05], [0, -h / 2, w + .1, .05], [-w / 2, 0, .05, h], [w / 2, 0, .05, h]]) P.put('glow', new THREE.BoxGeometry(ww, hh, .03).translate(x, y, 0), W1PKCELL.light, W1PKC.cyan.map(x => x * .7));
    return P; },
  // the keel: the finished underside -- a stepped octagonal hull tapering down, ribs, a vent band
  keel: (o = {}) => { const P = w1pkPart(), R = o.R || 13.4; P.put('body', w1pkLathe([[R + .6, -.6], [R + .3, -1.8], [R - 1.2, -2.4], [R - 1.6, -3.4], [R * .55, -4.2], [R * .5, -5.2], [R * .25, -6.4], [R * .2, -7.4], [0, -7.6]], 8, Math.PI / 8), W1PKCELL.under, [1, 1, 1], 2);
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, g = w1pkFin([[0, 0], [R * .55, 0], [R * .5, -1.6], [R * .12, -4.4], [0, -4.6]], .5, .06); g.rotateY(-a + Math.PI / 2); g.translate(0, -2.6, 0); P.put('body', g, W1PKCELL.metal, [.8, .78, .9]); }
    P.put('glow', w1pkLathe([[R * .52, -4.6], [R * .52, -4.4]], 8, Math.PI / 8), W1PKCELL.light, W1PKC.cyanDim.map(x => x * 2)); return P; },
  // a thruster: a nacelle (lathe) with a lit nozzle facing down
  thruster: (o = {}) => { const P = w1pkPart(); P.put('body', w1pkLathe([[0, .4], [.7, .3], [.95, 0], [1.0, -.9], [.85, -1.5], [.7, -1.65]], 12), W1PKCELL.metal);
    P.put('body', w1pkLathe([[.72, -1.5], [.8, -1.9], [.62, -1.95]], 12), W1PKCELL.under); P.put('glow', new THREE.CircleGeometry(.6, 12).rotateX(Math.PI / 2).translate(0, -1.9, 0), W1PKCELL.nozzle, W1PKC.cyan); return P; },
  // its plume: a soft open cone of light shining down (the pad's underside light in the reference; no disc, no ball)
  plume: (o = {}) => { const P = w1pkPart(), L = o.L || 9; const g = new THREE.CylinderGeometry(.6, 2.4, L, 12, 1, true).translate(0, -L / 2 - 1.9, 0); P.put('add', g, W1PKCELL.plume, W1PKC.cyan.map(x => x * .5)); return P; },
  // the bridge: one 4 m span -- a deck of plating tiles, chamfered side kerbs with a light strip, an under-truss
  bridge: (o = {}) => { const P = w1pkPart(), L = o.L || 4, w = o.w || 8; P.put('body', w1pkBlock(w, .45, L, .08).translate(0, -.45, 0), W1PKCELL.deck, W1PKC.stone);
    for (const s of [-1, 1]) { P.put('body', w1pkBlock(.45, .85, L, .1).translate(s * (w / 2 - .22), -.1, 0), W1PKCELL.trimTile, W1PKC.stoneB); P.put('glow', new THREE.BoxGeometry(.06, .1, L * .92).translate(s * (w / 2 - .48), .52, 0), W1PKCELL.light, W1PKC.cyan); }
    P.put('body', w1pkFin([[-w / 2 + .6, 0], [w / 2 - .6, 0], [w / 4, -1.2], [-w / 4, -1.2]], L * .9, .08).rotateY(Math.PI / 2).translate(0, -.45, 0), W1PKCELL.under); return P; },
  // ---- EXIT SAUCER
  // a tier: one stepped round deck of the saucer (lathe), its seam lines in the paint
  tier: (o = {}) => { const P = w1pkPart(), R = o.R || 14, h = o.h || 1.6; P.put('body', w1pkLathe([[R - 2, h], [R - .2, h], [R, h - .2], [R, .2], [R - .3, 0], [R - 1.2, -.4]], 32), W1PKCELL.stone, W1PKC.stoneB, 4);
    P.put('body', w1pkFlat(0, R - 2, 32, 0, Math.PI * 2, h - .01), W1PKCELL.deck, W1PKC.stone); return P; },
  // a tier block: the chunky voxel-ish block that rings a tier (lit window slab or a plain one)
  tierBlock: (o = {}) => { const P = w1pkPart(), w = o.w || 3, h = o.h || 1.4, d = o.d || 1.6; P.put('body', w1pkBlock(w, h, d, .14), W1PKCELL.trimTile, W1PKC.stone);
    if (o.win !== false) P.put('glow', new THREE.PlaneGeometry(w * .6, h * .45).translate(0, h * .5, d / 2 + .01), W1PKCELL.windows, W1PKC.cyan.map(x => x * .8));
    P.put('glow', new THREE.BoxGeometry(w * .92, .08, .06).translate(0, h * .12, d / 2 + .03), W1PKCELL.light, W1PKC.pink); return P; },
  // the collar: the raised segmented ring round the launch well
  collar: (o = {}) => { const P = w1pkPart(), R = o.R || 5.2; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, g = w1pkBlock(1.9, 1.1 + (k % 2) * .25, 1.2, .12); g.applyMatrix4(w1pkTRS(Math.sin(a) * R, 0, Math.cos(a) * R, a)); P.put('body', g, W1PKCELL.stoneDark, W1PKC.stone); }
    P.put('glow', w1pkLathe([[R - .62, 1.0], [R - .62, 1.12]], 32), W1PKCELL.light, W1PKC.pink); return P; },
  // the well: the launch throat -- a bowl stepping down, its inner wall lit (cyan) from below
  well: (o = {}) => { const P = w1pkPart(), R = o.R || 4.4; P.put('body', w1pkLathe([[R, .02], [R - .4, -.3], [R - .5, -1.2], [R - .9, -1.4]], 32), W1PKCELL.metal);
    P.put('glow', w1pkLathe([[R - .95, -1.38], [R - 1.0, -.4], [R - .6, -.32]], 32), W1PKCELL.plume, W1PKC.cyan, 1); return P; },
  // the ring beam: the column of light up from the well (additive, widening upward)
  ringBeam: (o = {}) => { const P = w1pkPart(), H = o.H || 26, R0 = o.R0 || 3.2; const g = new THREE.CylinderGeometry(R0 * 2.1, R0, H, 24, 1, true).translate(0, H / 2, 0); P.put('add', g, W1PKCELL.plume, W1PKC.cyan.map(x => x * .45)); return P; },
  // a beam ring: one of the rings floating up the beam (dashed, pink): it spins up as the segments light
  beamRing: (o = {}) => { const P = w1pkPart(), R = o.R || 5; P.put('add', new THREE.TorusGeometry(R, .14, 4, 48).rotateX(Math.PI / 2), W1PKCELL.ringDash, W1PKC.pink, 1); P.put('glow', new THREE.TorusGeometry(R, .05, 3, 48).rotateX(Math.PI / 2), W1PKCELL.light, W1PKC.pink.map(x => x * .8)); return P; },
  // a fin: the tall docking arm / pylon (an extruded curved outline), its pink strip + a lit panel
  fin: (o = {}) => { const P = w1pkPart(), H = o.H || 9; P.put('body', w1pkFin([[-1.3, 0], [1.4, 0], [1.6, H * .55], [1.0, H * .9], [.2, H], [-.9, H * .95], [-1.2, H * .6]], 1.4, .14), W1PKCELL.stoneDark, W1PKC.stone);
    P.put('glow', new THREE.BoxGeometry(.18, H * .55, .08).translate(-.55, H * .4, .72), W1PKCELL.light, W1PKC.pink); P.put('glow', new THREE.PlaneGeometry(1.0, 1.4).translate(.45, H * .62, .72), W1PKCELL.windows, W1PKC.cyan); return P; },
  // a power segment: a wedge housing with its lit face (dead -> pink when its beat is done)
  segment: (o = {}) => { const P = w1pkPart(), ri = o.ri || 5.4, ro = o.ro || 8.4, da = o.da || .95; P.put('body', w1pkLathe([[ri, 0], [ri, .45], [ri + .2, .6], [ro - .2, .6], [ro, .45], [ro, 0]], 6, -da / 2, da), W1PKCELL.metal);
    P.put('glow', w1pkFlat(ri + .35, ro - .35, 6, -da / 2 + .05, da - .1, .62), W1PKCELL.chevron, o.lit ? W1PKC.pink : W1PKC.dead); return P; },
  // the walkway: the gangway out to the floating steps (a deck span + pink kerb lights + its under-brace)
  walkway: (o = {}) => { const P = w1pkPart(), L = o.L || 7, w = o.w || 4.5; P.put('body', w1pkBlock(w, .5, L, .1).translate(0, -.5, 0), W1PKCELL.deck);
    for (const s of [-1, 1]) { P.put('body', w1pkBlock(.4, .6, L, .08).translate(s * (w / 2 - .2), -.15, 0), W1PKCELL.trimTile); P.put('glow', new THREE.BoxGeometry(.06, .08, L * .9).translate(s * (w / 2 - .45), .47, 0), W1PKCELL.light, W1PKC.pink); }
    P.put('body', w1pkFin([[0, 0], [L * .45, 0], [0, -1.6]], .6, .06).rotateY(-Math.PI / 2).translate(0, -.5, -L / 2), W1PKCELL.under); return P; },
  // a pod: the small block pods hanging under the saucer (a thruster cluster)
  pod: (o = {}) => { const P = w1pkPart(); P.put('body', w1pkBlock(2.2, 1.6, 2.2, .2).translate(0, -1.6, 0), W1PKCELL.under); P.put('body', w1pkLathe([[.55, -1.6], [.6, -2.2], [.45, -2.3]], 8), W1PKCELL.metal);
    P.put('glow', new THREE.CircleGeometry(.42, 8).rotateX(Math.PI / 2).translate(0, -2.3, 0), W1PKCELL.nozzle, W1PKC.cyan); return P; },
  // ---- LAUNCHER (the mechanical cannon)
  lchBase: (o = {}) => { const P = w1pkPart(); P.put('body', w1pkLathe([[3.1, 0], [3.0, .35], [2.7, .5], [2.4, .5], [2.35, .62], [0, .62]], 8, Math.PI / 8), W1PKCELL.metal);
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, g = new THREE.BoxGeometry(.7, .05, .14); g.translate(0, .64, 2.0); g.rotateY(a); P.put('glow', g, W1PKCELL.light, W1PKC.pink); } return P; },
  lchBarrel: (o = {}) => { const P = w1pkPart(); P.put('body', w1pkLathe([[1.75, 0], [1.85, .15], [1.7, .3], [1.6, 1.2], [1.72, 1.35], [1.72, 1.55], [1.45, 1.6]], 16), W1PKCELL.metal, [.95, .9, 1]);
    P.put('glow', new THREE.TorusGeometry(1.62, .1, 4, 24).rotateX(Math.PI / 2).translate(0, 1.5, 0), W1PKCELL.light, W1PKC.pink); P.put('glow', new THREE.TorusGeometry(1.5, .07, 4, 24).rotateX(Math.PI / 2).translate(0, .35, 0), W1PKCELL.light, W1PKC.pink.map(x => x * .6)); return P; },
  lchCheek: (o = {}) => { const P = w1pkPart(); P.put('body', w1pkFin([[-.8, 0], [.8, 0], [.7, 1.6], [.2, 2.1], [-.6, 1.8]], .35, .06).rotateY(Math.PI / 2), W1PKCELL.stoneDark);
    P.put('body', new THREE.CylinderGeometry(.11, .11, 1.3, 8).rotateZ(.5).translate(0, .8, .3), W1PKCELL.metal, [.6, .6, .7]); P.put('glow', new THREE.BoxGeometry(.05, .9, .14).translate(.2, 1.0, .5), W1PKCELL.light, W1PKC.pink); return P; },
};
// a part -> its meshes (one per material it uses), and its cost
function w1pkMeshes(P, parent) { const M = w1pkMats(), out = []; for (const k of ['body', 'glow', 'add']) { if (!P[k].length) continue; const m = new THREE.Mesh(mergeGeometries(P[k]), M[k]); m.name = 'w1 kit ' + k; if (k === 'body') m.castShadow = m.receiveShadow = true; if (k === 'add') m.renderOrder = 4; parent.add(m); out.push(m); } return out; }
function w1pkCost(list) { let d = 0, t = 0; for (const m of list) { d++; const g = m.geometry; t += (g.index ? g.index.count : g.attributes.position.count) / 3; } return { draws: d, tris: Math.round(t) }; }
// ---- WARM: the three materials drawn once under the loader (a tiny triangle each, far under the world): their programs exist before play
function w1pkWarm() { if (W1PK.warmG) return; const M = w1pkMats(), g = new THREE.Group(); g.name = 'w1 kit warm'; g.position.set(0, -4000, 0); for (const k of ['body', 'glow', 'add']) { const t = w1pkFix(new THREE.PlaneGeometry(.01, .01)); const m = new THREE.Mesh(t, M[k]); m.frustumCulled = false; m.castShadow = k === 'body'; g.add(m); }
  scene.add(g); W1PK.warmG = g; setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } setTimeout(() => { scene.remove(g); }, 4000); }, 6000); }   /* (removed a few s into play) */
try { w1pkWarm(); } catch (e) { W1PK.err = String(e && e.message || e); }
// ================================================================ THE PARTS SHEET (?sb=w1parts): every part on its own plinth, in rows (start pad / saucer / launcher), alive
const W1PKSHEET = [
  ['start', [['deck', {}], ['rimBlock', {}], ['rimCorner', {}], ['innerRing', { R: 3.2 }], ['edgeStrip', {}], ['holoPost', {}], ['holoPanel', {}], ['keel', { R: 4.2 }], ['thruster', {}], ['plume', { L: 6 }], ['bridge', {}]]],
  ['saucer', [['tier', { R: 5 }], ['tierBlock', {}], ['collar', { R: 3 }], ['well', { R: 3 }], ['ringBeam', { H: 10, R0: 1.6 }], ['beamRing', { R: 2.6 }], ['fin', { H: 6 }], ['segment', {}], ['walkway', {}], ['pod', {}]]],
  ['launcher', [['lchBase', {}], ['lchBarrel', {}], ['lchCheek', {}]]],
];
function w1pkSheet() { W1PK.built = true; W1PK.prog0 = renderer.info.programs ? renderer.info.programs.length : 0;   /* (the programs linked before the sheet: any growth after = compiled in play) */ const P = player, Y = 300, O = new THREE.Vector3(0, Y, 900), M = w1pkMats(); W1PK.O = O;
  const floor = new THREE.Mesh(w1pkFix(w1pkUV(new THREE.BoxGeometry(150, 1, 70), W1PKCELL.metal)), M.body); floor.position.set(O.x + 50, Y - .5, O.z + 8); floor.receiveShadow = true; scene.add(floor);
  STATIC.push({ min: new THREE.Vector3(O.x - 25, Y - 1, O.z - 27), max: new THREE.Vector3(O.x + 125, Y, O.z + 43), m: null, surf: 'metal' });
  W1PKSHEET.forEach(([row, list], ri) => { let x = 0; list.forEach(([id, o]) => { const span = id === 'deck' ? 28 : ['keel', 'tier', 'walkway', 'segment', 'bridge'].includes(id) ? 12 : 7; x += span / 2;
    const g = new THREE.Group(); g.position.set(O.x + x, Y + (['keel', 'thruster', 'plume', 'pod', 'well'].includes(id) ? 8 : id === 'rimBlock' || id === 'rimCorner' || id === 'innerRing' ? 1.7 : 0), O.z + ri * 22); scene.add(g);
    const part = W1PKP[id](o), meshes = w1pkMeshes(part, g); const c = w1pkCost(meshes); W1PK.shelf.push({ row, id, g, meshes, cost: c, x: g.position.x, z: g.position.z }); x += span / 2; }); });
  P.pos.set(O.x - 10, Y + .2, O.z + 8); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI / 2; P.safe = P.pos.clone(); try { ENEMY.on = false; enemyHide(); } catch (e) {} }
// alive on the shelf: the holo screens flicker on, the plumes breathe, the beam ring spins, the barrel recoils, the segment lights and dies
function w1pkTick(dt) { W1PK.t += dt; const t = W1PK.t;
  for (const S of W1PK.shelf) { if (S.id === 'beamRing') S.g.rotation.y += dt * (1.2 + Math.sin(t * .5) * .8);
    if (S.id === 'lchBarrel') { const u = (t % 3) / 3, k = u < .08 ? u / .08 : u < .3 ? 1 - (u - .08) / .22 : 0; S.g.position.y = W1PK.O.y - .5 * k; }
    for (const m of S.meshes) { if (m.material !== W1PK.M.add && !(S.id === 'segment' && m.material === W1PK.M.glow)) continue; const ca = m.geometry.attributes.color; if (!m.userData.c0) m.userData.c0 = ca.array.slice();
      const c0 = m.userData.c0; let k = 1; if (S.id === 'holoPanel') { const ph = (t % 4); k = ph < .6 ? (Math.random() < ph / .6 ? 1 : .15) : .85 + .15 * Math.sin(t * 9); } else if (S.id === 'plume' || S.id === 'ringBeam') k = .8 + .2 * Math.sin(t * 6 + S.x); else if (S.id === 'segment') k = (t % 4) < 2 ? 1 : 0;
      if (S.id === 'segment') { for (let i = 0; i < ca.count; i++) ca.setXYZ(i, ...(k ? W1PKC.pink : W1PKC.dead)); } else for (let i = 0; i < ca.array.length; i++) ca.array[i] = c0[i] * k; ca.needsUpdate = true; } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1PK.on && !W1PK.built && model && !selecting) w1pkSheet(); if (W1PK.built && !selecting) { w1pkTick(dt); if (scene.fog) { scene.fog.near = Math.max(scene.fog.near, 120); scene.fog.far = Math.max(scene.fog.far, 600); } } }
  catch (e) { if (!W1PK.err) { W1PK.err = String(e && e.stack || e).slice(0, 300); console.warn('w1 pad kit', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1pk = { W1PK, P: W1PKP, part: (id, o) => W1PKP[id](o || {}), sheet: () => W1PK.shelf.map(S => ({ row: S.row, id: S.id, ...S.cost, at: [S.x, S.z] })), err: () => W1PK.err, time: m => { try { setTime(m); } catch (e) {} return TIME.mode; } };
  if (typeof perfRow !== 'function' || !W1PK.on) return; const d = document.createElement('div'), l = () => { const s = W1PK.shelf, tot = w1pkCost(s.flatMap(S => S.meshes)); d.textContent = 'W1 PADS PARTS SHEET: ' + s.length + ' parts, ' + tot.draws + ' draws / ' + tot.tris + ' tris on the shelf (3 shared materials)' + (W1PK.err ? ' | ERR ' + W1PK.err : ''); }; l(); setInterval(l, 2000); perfRow('MISC', d); }, 0);
