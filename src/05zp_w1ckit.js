// ---------------------------------------------------------------- WORLD 1 PIECE 2, THE CUBE KIT (docs/WORLD1_KIT.md: PART -> SUB-ASSEMBLY -> STRUCTURE). The PARTS of the gravity
// cube, each a pure builder (dims in, merged geometry per material family out), from the reference images/reference/world1/sector01_module_colin.jpg: raised
// carved panel MASSES with chipped corners, the channel KERB with its pink neon tube + cyan floor line, the NEON TUBE (hex profile, metal clips), the stepped
// centre FRAME, the NODE DEVICE (a housing whose two shutters slide open as a crystal rises: t 0..1), GOLD TRIM plates + a VENT, the HALO (double ring, clamps),
// the top SOCKET (stepped, a lit square), RUBBLE chips, the EDGE TRIM (the cube's rounded edge, carved bands), the shifting INSET panel.
// MATERIALS (0 new programs is the goal): ONE master MeshStandardMaterial on one hand-painted 1024 atlas (map + self-lit emissive map, 16 regions of 256), its
// clone for the node core (the same program), and two MeshBasic neons (pink, cyan; the rings too). The game's look patch (kSweep, every 0.5 s) paints them.
// SHEET: ?sb=w1cube&w1c=parts (or perf MISC: W1 CUBE: PARTS SHEET) -- every part on a shelf on the stand-in slab, draws / tris each (W1CK.stats).
const W1CK = { tex: null, mats: null, sheet: null, stats: [], anim: [], inset: 2 / 256,
  // atlas regions (4 x 4, row-major from the top-left)
  reg: { top: 0, side: 1, floor: 2, metal: 3, gold: 4, vent: 5, screen: 6, sock: 7, crys: 8, rubble: 9, edge: 10, lens: 11, insetP: 12, dark: 13, trim: 14, glow: 15 } };
function w1ckRng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// ---- THE ATLAS (hand-painted on a canvas, seeded): colour + emissive
function w1ckAtlas() { const N = 1024, S = 256, A = document.createElement('canvas'), E = document.createElement('canvas'); A.width = A.height = E.width = E.height = N;
  const g = A.getContext('2d'), e = E.getContext('2d'), R = w1ckRng(1931); e.fillStyle = '#000'; e.fillRect(0, 0, N, N);
  const at = i => [(i % 4) * S, (i / 4 | 0) * S], clip = (c, i, fn) => { const [x, y] = at(i); c.save(); c.beginPath(); c.rect(x, y, S, S); c.clip(); c.translate(x, y); fn(); c.restore(); };
  const grain = (n, lo, hi, a) => { for (let k = 0; k < n; k++) { g.fillStyle = R() < .5 ? `rgba(255,225,255,${R() * a})` : `rgba(0,0,0,${R() * a * 1.8})`; g.fillRect(R() * S, R() * S, lo + R() * hi, lo + R() * (hi * .7)); } };
  const crack = (x, y, n, w = 1.3) => { g.strokeStyle = 'rgba(12,6,20,.75)'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { x += (R() - .5) * 18; y += 4 + R() * 10; g.lineTo(x, y); } g.stroke(); };
  const slab = (x, y, w, h, hue, l, sat = 26) => { l += 14; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, `hsl(${hue},${sat}%,${l + 8}%)`); gr.addColorStop(1, `hsl(${hue - 6},${sat + 4}%,${l - 6}%)`);
    g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = `hsla(${hue},30%,${l + 24}%,.6)`; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = 'rgba(8,4,14,.65)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h);
    if (R() < .55) { const cx = R() < .5 ? x : x + w, cy = R() < .5 ? y : y + h, q = 8 + R() * 16; g.fillStyle = 'rgba(14,8,22,.9)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx > x ? -q : q), cy); g.lineTo(cx, cy + (cy > y ? -q : q) * (.6 + R() * .6)); g.fill(); } };
  // 0 TOP: carved stone slabs, 2 x 2 with a cut groove between, cracks, a faint engraved circuit mark
  clip(g, 0, () => { g.fillStyle = '#140d20'; g.fillRect(0, 0, S, S); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) slab(c * 128 + 4, r * 128 + 4, 120, 120, 266 + R() * 16, 30 + R() * 8);
    crack(30 + R() * 60, 10, 7); crack(150 + R() * 60, 140, 6); grain(500, 1, 3, .07);
    g.strokeStyle = 'rgba(20,10,30,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(150, 40); g.lineTo(200, 40); g.lineTo(200, 90); g.lineTo(232, 90); g.stroke(); });
  // 1 SIDE: BIG carved panels (2 x 2 a tile: a deep cut groove round each, an engraved line across, a lip highlight), grime at the foot, a few drips
  clip(g, 1, () => { g.fillStyle = '#0c0714'; g.fillRect(0, 0, S, S); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = c * 128 + 7, y = r * 128 + 7; slab(x, y, 114, 114, 264 + R() * 14, 26 + R() * 8);
      g.fillStyle = 'rgba(10,5,18,.55)'; g.fillRect(x + 14, y + 40 + R() * 30, 86, 4); g.fillStyle = 'rgba(255,230,255,.12)'; g.fillRect(x + 14, y + 44 + R() * 30, 86, 1);
      if (R() < .5) { g.strokeStyle = 'rgba(10,5,18,.6)'; g.lineWidth = 3; g.strokeRect(x + 18, y + 18, 78, 78); } }
    const gr = g.createLinearGradient(0, S * .6, 0, S); gr.addColorStop(0, 'rgba(8,4,14,0)'); gr.addColorStop(1, 'rgba(8,4,14,.45)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(10,5,18,.3)'; g.fillRect(R() * S, R() * 60, 2 + R() * 3, 40 + R() * 90); } crack(60 + R() * 100, 20, 8); grain(400, 1, 3, .06); });
  // 2 FLOOR: the channel's flagstones (lighter, worn, scuffed along the middle)
  clip(g, 2, () => { g.fillStyle = '#1e1828'; g.fillRect(0, 0, S, S); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) slab(c * 85 + 3, r * 85 + 3, 80, 80, 258 + R() * 14, 36 + R() * 7, 16);
    g.fillStyle = 'rgba(240,220,255,.06)'; g.fillRect(S * .3, 0, S * .4, S); grain(700, 1, 4, .08); crack(60, 100, 6, 1); });
  // 3 METAL: dark plates, rivets, scratches, worn edges
  clip(g, 3, () => { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#3a3650'); gr.addColorStop(1, '#221f30'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (const [x, y, w, h] of [[6, 6, 118, 244], [132, 6, 118, 118], [132, 132, 118, 118]]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h); g.fillStyle = 'rgba(200,190,255,.18)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
      for (let k = 0; k < 4; k++) { const rx = x + (k % 2 ? w - 10 : 10), ry = y + (k < 2 ? 10 : h - 10); g.fillStyle = '#15121e'; g.beginPath(); g.arc(rx, ry, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(220,210,255,.35)'; g.beginPath(); g.arc(rx - 1, ry - 1, 1.6, 0, 7); g.fill(); } }
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(220,210,255,${R() * .12})`; g.lineWidth = 1; g.beginPath(); const x = R() * S, y = R() * S; g.moveTo(x, y); g.lineTo(x + (R() - .5) * 40, y + (R() - .5) * 10); g.stroke(); } grain(300, 1, 2, .05); });
  // 4 GOLD: ochre plate paint, chipped to dark metal, bolts, a stencil stripe
  clip(g, 4, () => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#d9a548'); gr.addColorStop(1, '#9a6a26'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 26; k++) { g.fillStyle = 'rgba(40,30,40,.85)'; const x = R() * S, y = R() * S, w = 3 + R() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + R() * 6); g.lineTo(x + w * .6, y + 4 + R() * 8); g.fill(); }
    g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(0, 0, S, 4); g.fillStyle = 'rgba(60,35,10,.5)'; g.fillRect(0, S - 5, S, 5);
    for (const [x, y] of [[18, 18], [S - 18, 18], [18, S - 18], [S - 18, S - 18]]) { g.fillStyle = '#5a3c16'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#f2cf86'; g.beginPath(); g.arc(x - 2, y - 2, 2.5, 0, 7); g.fill(); } grain(500, 1, 3, .08); });
  // 5 VENT: a grille of slots; the slots glow faint pink from inside (emissive)
  clip(g, 5, () => { g.fillStyle = '#2a2638'; g.fillRect(0, 0, S, S); for (let k = 0; k < 7; k++) { const y = 22 + k * 32; g.fillStyle = '#0a0810'; g.fillRect(20, y, S - 40, 16); g.fillStyle = 'rgba(210,200,255,.25)'; g.fillRect(20, y + 16, S - 40, 2); } grain(200, 1, 2, .05); });
  clip(e, 5, () => { for (let k = 0; k < 7; k++) { const y = 22 + k * 32; const gr = e.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#7a1a5a'); e.fillStyle = gr; e.fillRect(22, y + 2, S - 44, 13); } });
  // 6 SCREEN: dark glass in a frame; self-lit: abstract pink pixel bars (no words)
  clip(g, 6, () => { g.fillStyle = '#16121f'; g.fillRect(0, 0, S, S); g.fillStyle = '#0b0a14'; g.fillRect(16, 16, S - 32, S - 32); g.fillStyle = 'rgba(200,180,255,.12)'; g.fillRect(16, 16, S - 32, 20); });
  clip(e, 6, () => { for (let r = 0; r < 9; r++) { let x = 28; while (x < S - 40) { const w = 6 + (R() * 30 | 0); if (R() < .6) { e.fillStyle = R() < .7 ? '#ff3aa8' : '#c8a8ff'; e.fillRect(x, 32 + r * 21, w, 10); } x += w + 6; } } });
  // 7 SOCKET: a dark plate with a lit pink square + inner squares (the launcher's mark)
  clip(g, 7, () => { g.fillStyle = '#1d1828'; g.fillRect(0, 0, S, S); g.fillStyle = '#0e0b16'; g.fillRect(30, 30, S - 60, S - 60); grain(200, 1, 2, .05); });
  clip(e, 7, () => { for (const [m, c, w] of [[40, '#ff4ab8', 10], [74, '#ff7ad0', 6], [104, '#ffd0f0', 8]]) { e.strokeStyle = c; e.lineWidth = w; e.strokeRect(m, m, S - 2 * m, S - 2 * m); } });
  // 8 CRYSTAL: pink facets with white edges (also self-lit; its strength is the node's lit state)
  clip(g, 8, () => { for (let k = 0; k < 14; k++) { g.fillStyle = `hsl(${318 + R() * 22},${70 + R() * 20}%,${40 + R() * 30}%)`; g.beginPath(); g.moveTo(R() * S, R() * S); g.lineTo(R() * S, R() * S); g.lineTo(R() * S, R() * S); g.fill(); } });
  clip(e, 8, () => { const gr = e.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#ffb8ec'); gr.addColorStop(1, '#e0207a'); e.fillStyle = gr; e.fillRect(0, 0, S, S); for (let k = 0; k < 10; k++) { e.strokeStyle = 'rgba(255,255,255,.8)'; e.lineWidth = 2; e.beginPath(); e.moveTo(R() * S, R() * S); e.lineTo(R() * S, R() * S); e.stroke(); } });
  // 9 RUBBLE: rough broken stone
  clip(g, 9, () => { g.fillStyle = '#2a2034'; g.fillRect(0, 0, S, S); for (let k = 0; k < 60; k++) { g.fillStyle = `hsl(${262 + R() * 20},${18 + R() * 10}%,${18 + R() * 22}%)`; g.beginPath(); const x = R() * S, y = R() * S; g.moveTo(x, y); for (let j = 0; j < 5; j++) g.lineTo(x + (R() - .5) * 60, y + (R() - .5) * 60); g.fill(); } grain(600, 1, 3, .1); });
  // 10 EDGE: stone with carved bands across it (the rounded edge: bands every 64 px), worn highlights on the band lips
  clip(g, 10, () => { g.fillStyle = '#1a1226'; g.fillRect(0, 0, S, S); for (let r = 0; r < 4; r++) { slab(4, r * 64 + 6, S - 8, 52, 266 + R() * 12, 28 + R() * 8); g.fillStyle = '#0c0814'; g.fillRect(0, r * 64, S, 6); } grain(400, 1, 3, .07); });
  // 11 LENS: a square lamp lens (cyan), self-lit
  clip(g, 11, () => { g.fillStyle = '#1a2a34'; g.fillRect(0, 0, S, S); g.fillStyle = '#0a1418'; g.fillRect(24, 24, S - 48, S - 48); });
  clip(e, 11, () => { const gr = e.createLinearGradient(0, 24, 0, S - 24); gr.addColorStop(0, '#d8ffff'); gr.addColorStop(1, '#2ad8ee'); e.fillStyle = gr; e.fillRect(30, 30, S - 60, S - 60); e.fillStyle = '#000'; for (let k = 1; k < 4; k++) e.fillRect(30, 30 + k * (S - 60) / 4, S - 60, 4); });
  // 12 INSET: a carved recessed panel with engraved circuit lines (faintly self-lit pink)
  clip(g, 12, () => { g.fillStyle = '#100a1a'; g.fillRect(0, 0, S, S); slab(14, 14, S - 28, S - 28, 270, 22, 22); g.fillStyle = 'rgba(6,3,10,.6)'; g.fillRect(40, 40, S - 80, S - 80); grain(300, 1, 2, .06); });
  clip(e, 12, () => { e.strokeStyle = '#8a1e66'; e.lineWidth = 3; e.beginPath(); e.moveTo(50, 128); e.lineTo(110, 128); e.lineTo(130, 90); e.lineTo(206, 90); e.moveTo(128, 206); e.lineTo(128, 160); e.lineTo(170, 160); e.stroke(); for (const [x, y] of [[110, 128], [206, 90], [170, 160]]) { e.fillStyle = '#ff5ac0'; e.fillRect(x - 5, y - 5, 10, 10); } });
  // 13 DARK: the underside / joints (dark stone, still painted)
  clip(g, 13, () => { g.fillStyle = '#0e0916'; g.fillRect(0, 0, S, S); for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) slab(c * 128 + 6, r * 128 + 6, 116, 116, 268, 13 + R() * 5, 20); grain(300, 1, 3, .05); });
  // 14 TRIM: a lighter worn stone band (lips, kerbs, frames)
  clip(g, 14, () => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#6e5a8e'); gr.addColorStop(1, '#3c2e54'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(255,240,255,.25)'; g.fillRect(0, 0, S, 6); for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(10,5,18,.5)'; g.fillRect(k * 32 + R() * 8, 0, 2, S); } grain(500, 1, 3, .08); });
  // 15 GLOW: a plain bright region (the node's lit core strip / lamp backs)
  clip(g, 15, () => { g.fillStyle = '#ff9ad8'; g.fillRect(0, 0, S, S); }); clip(e, 15, () => { e.fillStyle = '#ff5ac0'; e.fillRect(0, 0, S, S); });
  // the STONE's faint self-light (a low violet in the emissive map): the carved shapes still read at night, under the neon
  for (const i of [0, 1, 2, 9, 10, 13, 14]) clip(e, i, () => { e.fillStyle = 'rgba(34,18,58,1)'; e.fillRect(0, 0, S, S); });
  clip(e, 12, () => { e.globalCompositeOperation = 'lighten'; e.fillStyle = 'rgb(30,16,50)'; e.fillRect(0, 0, S, S); e.globalCompositeOperation = 'source-over'; });
  const mk = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t; };
  return { map: mk(A), em: mk(E) }; }
function w1ckMats() { if (W1CK.mats) return W1CK.mats; const T = W1CK.tex || (W1CK.tex = w1ckAtlas());
  const master = new THREE.MeshStandardMaterial({ map: T.map, emissiveMap: T.em, emissive: 0xffffff, emissiveIntensity: 1, roughness: .78, metalness: .12 });
  const core = master.clone(); core.emissiveIntensity = .12;   /* the node's core + lamps: the same program, its own strength (dark -> lit) */
  return (W1CK.mats = { master, core, pink: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.7, .5, 1.85), toneMapped: false }), cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(.45, 2.3, 2.7), toneMapped: false }) }); }

// ---- GEOMETRY: a non-indexed builder (position / normal / uv); every quad maps one atlas region (cell-tiled: a big face is cut into cells <= 'cell' m)
function w1ckG() { return { p: [], n: [], u: [] }; }
function w1ckUV(reg, s, t) { const i = W1CK.inset, c = reg % 4, r = reg / 4 | 0; return [(c + i + s * (1 - 2 * i)) / 4, 1 - (r + 1) / 4 + (i + t * (1 - 2 * i)) / 4]; }
function w1ckTri(G, a, b, c, n, ua, ub, uc) { for (const [P, U] of [[a, ua], [b, ub], [c, uc]]) { G.p.push(P.x, P.y, P.z); G.n.push(n.x, n.y, n.z); G.u.push(U[0], U[1]); } }
function w1ckQuad(G, a, b, c, d, n, reg, cu = 1, cv = 1) {   // a b c d CCW seen from n; cut into cu x cv cells, each the whole region
  if (new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).dot(n) < 0) { [b, d] = [d, b]; }
  const P = (s, t) => a.clone().lerp(b, s).lerp(d.clone().lerp(c, s), t);
  for (let i = 0; i < cu; i++) for (let j = 0; j < cv; j++) { const p00 = P(i / cu, j / cv), p10 = P((i + 1) / cu, j / cv), p11 = P((i + 1) / cu, (j + 1) / cv), p01 = P(i / cu, (j + 1) / cv);
    const u00 = w1ckUV(reg, 0, 0), u10 = w1ckUV(reg, 1, 0), u11 = w1ckUV(reg, 1, 1), u01 = w1ckUV(reg, 0, 1); w1ckTri(G, p00, p10, p11, n, u00, u10, u11); w1ckTri(G, p00, p11, p01, n, u00, u11, u01); } }
function w1ckGeo(G) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); return g; }
const W1CKAX = ['x', 'y', 'z'];
// a CHAMFERED box (lo, hi), chamfer b: 6 faces + 12 chamfer strips + 8 corner tris. regOf(k, s) -> the atlas region of face (axis k, sign s); cell = metres per tile
function w1ckBev(G, lo, hi, b, regOf, cell = 4) { const v = (k, a) => k === 'lo' ? lo[a] : hi[a];
  const pt = (o) => new THREE.Vector3(o.x, o.y, o.z), sz = new THREE.Vector3().subVectors(hi, lo); b = Math.min(b, sz.x / 2.2, sz.y / 2.2, sz.z / 2.2);
  const nOf = (k, s) => { const n = new THREE.Vector3(); n[W1CKAX[k]] = s; return n; }, inner = (a, side) => side > 0 ? hi[a] - b : lo[a] + b;
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const ax = W1CKAX[k], o = [0, 1, 2].filter(i => i !== k).map(i => W1CKAX[i]), f = s > 0 ? hi[ax] : lo[ax];
    const C = (sa, sb) => { const q = {}; q[ax] = f; q[o[0]] = inner(o[0], sa); q[o[1]] = inner(o[1], sb); return pt(q); };
    const L0 = sz[o[0]] - 2 * b, L1 = sz[o[1]] - 2 * b; w1ckQuad(G, C(-1, -1), C(1, -1), C(1, 1), C(-1, 1), nOf(k, s), regOf(k, s), Math.max(1, Math.round(L0 / cell)), Math.max(1, Math.round(L1 / cell))); }
  for (let k = 0; k < 3; k++) for (let j = k + 1; j < 3; j++) { const m = 3 - k - j, A = W1CKAX[k], B = W1CKAX[j], M = W1CKAX[m];
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const p = (mm, onK) => { const q = {}; q[M] = inner(M, mm); if (onK) { q[A] = s > 0 ? hi[A] : lo[A]; q[B] = inner(B, t); } else { q[B] = t > 0 ? hi[B] : lo[B]; q[A] = inner(A, s); } return pt(q); };
      const n = nOf(k, s).add(nOf(j, t)).normalize(); w1ckQuad(G, p(-1, true), p(1, true), p(1, false), p(-1, false), n, regOf(k, s) === regOf(j, t) ? regOf(k, s) : W1CK.reg.trim, Math.max(1, Math.round((sz[M] - 2 * b) / cell)), 1); } }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz2 of [-1, 1]) { const S = [sx, sy, sz2], P = k => { const q = {}; for (let i = 0; i < 3; i++) q[W1CKAX[i]] = i === k ? (S[i] > 0 ? hi[W1CKAX[i]] : lo[W1CKAX[i]]) : inner(W1CKAX[i], S[i]); return pt(q); };
    let a = P(0), bb = P(1), c = P(2); const n = new THREE.Vector3(sx, sy, sz2).normalize(); if (new THREE.Vector3().subVectors(bb, a).cross(new THREE.Vector3().subVectors(c, a)).dot(n) < 0) [bb, c] = [c, bb];
    const u = w1ckUV(W1CK.reg.trim, .5, .5); w1ckTri(G, a, bb, c, n, u, u, u); } }
// a FLAT strip on y (top only, 2 tris) + a PLAIN box (6 faces, 12 tris): the small details that need no chamfer
function w1ckStrip(G, x0, z0, x1, z1, y, reg) { w1ckQuad(G, W1CV3(x0, y, z0), W1CV3(x1, y, z0), W1CV3(x1, y, z1), W1CV3(x0, y, z1), W1CV3(0, 1, 0), reg); }
function w1ckBox(G, lo, hi, reg) { for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const ax = W1CKAX[k], o = [0, 1, 2].filter(i => i !== k).map(i => W1CKAX[i]), f = s > 0 ? hi[ax] : lo[ax], n = W1CV3(0, 0, 0); n[ax] = s;
    const C = (a, b) => { const q = W1CV3(0, 0, 0); q[ax] = f; q[o[0]] = a ? hi[o[0]] : lo[o[0]]; q[o[1]] = b ? hi[o[1]] : lo[o[1]]; return q; }; w1ckQuad(G, C(0, 0), C(1, 0), C(1, 1), C(0, 1), n, reg); } }
// a region picker: the up axis (k 1, sign +1 by default) gets 'top', the down face 'dark', the rest 'side'
const w1ckRegs = (top, side, bot, upK = 1, upS = 1) => (k, s) => k === upK ? (s === upS ? top : bot) : side;
// a hex-profile TUBE from a to b (the neon), radius r
function w1ckTube(G, a, b, r, sides = 6, caps = true) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); if (L < 1e-4) return; d.divideScalar(L);
  const t1 = Math.abs(d.y) < .9 ? new THREE.Vector3(0, 1, 0).cross(d).normalize() : new THREE.Vector3(1, 0, 0).cross(d).normalize(), t2 = d.clone().cross(t1);
  const ring = (o, k) => o.clone().addScaledVector(t1, Math.cos(k / sides * Math.PI * 2) * r).addScaledVector(t2, Math.sin(k / sides * Math.PI * 2) * r);
  for (let k = 0; k < sides; k++) { const n = t1.clone().multiplyScalar(Math.cos((k + .5) / sides * Math.PI * 2)).addScaledVector(t2, Math.sin((k + .5) / sides * Math.PI * 2)); w1ckQuad(G, ring(a, k), ring(a, k + 1), ring(b, k + 1), ring(b, k), n, W1CK.reg.glow); }
  if (caps) for (const [o, s] of [[a, -1], [b, 1]]) for (let k = 0; k < sides; k++) w1ckTri(G, o, ring(o, k), ring(o, k + 1), d.clone().multiplyScalar(s), [0, 0], [0, 0], [0, 0]); }
// a THREE geometry with its uvs squeezed into one region, non-indexed, transformed
function w1ckThree(geo, reg, M) { let g = geo.index ? geo.toNonIndexed() : geo; if (M) g.applyMatrix4(M); const uv = g.attributes.uv; if (uv && reg !== undefined) for (let i = 0; i < uv.count; i++) { const q = w1ckUV(reg, Math.min(1, Math.max(0, uv.getX(i))), Math.min(1, Math.max(0, uv.getY(i)))); uv.setXY(i, q[0], q[1]); } return g; }
function w1ckMerge(list) { list = list.filter(Boolean).map(x => x.isBufferGeometry ? x : w1ckGeo(x)).filter(g => g.attributes.position.count); if (!list.length) return null;
  for (const g of list) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); }
  return mergeGeometries(list); }
const W1CV3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- THE PARTS. Each returns { master, pink, cyan, core, moving: [{ geo, mat, name }] } in its own frame (+Y up = away from the cube's skin, footprint on y = 0)
const W1CKP = {
  // MASS: a raised carved panel block (w x d x h): a chamfered body with one corner CHIPPED off (an L of two boxes + rubble in the notch), a carved inset panel on top
  mass(o) { const { w = 10, d = 8, h = 2, chip = 1.6, tier = 0 } = o, R = W1CK.reg, G = w1ckG(), regs = w1ckRegs(R.top, R.side, R.dark), x = w / 2, z = d / 2;
    w1ckBev(G, W1CV3(-x, 0, -z), W1CV3(x - chip, h, z), .22, regs, 6); w1ckBev(G, W1CV3(x - chip - .01, 0, -z), W1CV3(x, h, z - chip), .22, regs, 6);   // the L: the +x +z corner chipped
    { const lo = W1CV3(-x + 1, h - .02, -z + 1), hi = W1CV3(-x + 1 + Math.min(4, w * .4), h + .16, -z + 1 + Math.min(4, d * .45)); w1ckBox(G, lo, hi, R.trim); w1ckStrip(G, lo.x + .1, lo.z + .1, hi.x - .1, hi.z - .1, hi.y + .005, R.insetP); }   // a carved inset plate
    if (tier) w1ckBev(G, W1CV3(-x + 1.2, h, z - 1.2 - Math.min(5, d * .5)), W1CV3(-x + 1.2 + Math.min(5, w * .5), h + tier, z - 1.2), .2, regs);   // a second tier on one corner
    const rub = w1ckRubble(2, 1931 + w * 7, W1CV3(x - chip * .5, 0, z - chip * .5), .55);
    const C = w1ckG(), e = .55, y = h + .015, L = (x0, z0, x1, z1) => w1ckStrip(C, x0, z0, x1, z1, y, R.glow);   // the cyan INLAY round the top (it stops at the chip)
    L(-x + e, -z + e, x - e, -z + e + .1); L(-x + e, -z + e, -x + e + .1, z - e); L(-x + e, z - e - .1, x - chip - e, z - e); L(x - e - .1, -z + e, x - e, z - chip - e);
    return { master: w1ckMerge([G, ...rub]), cyan: w1ckMerge([C]) }; },
  // INSET: the shifting panel (2 x 2 m carved plate; it slides out / back, the 'panels shift' motion)
  inset(o) { const { s = 2.4 } = o, R = W1CK.reg, G = w1ckG(); w1ckBev(G, W1CV3(-s / 2, 0, -s / 2), W1CV3(s / 2, .3, s / 2), .06, w1ckRegs(R.insetP, R.trim, R.dark), 9);
    const Gm = w1ckG(); if (!o.bare) w1ckBox(Gm, W1CV3(-s / 2 - .25, -.02, -s / 2 - .25), W1CV3(s / 2 + .25, .12, s / 2 + .25), R.metal);   // its frame (fixed)
    return { master: w1ckMerge([Gm]), moving: [{ geo: w1ckGeo(G), mat: 'master', name: 'plate', anim: 'slide' }] }; },
  // KERB: the channel's edge -- a bevelled kerb with the pink neon tube on its lip + a cyan line on the floor, metal clips every 2 m
  kerb(o) { const { L = 8 } = o, R = W1CK.reg, G = w1ckG(), P = w1ckG(), C = w1ckG(); w1ckBev(G, W1CV3(-L / 2, 0, -.35), W1CV3(L / 2, .45, .35), .12, w1ckRegs(R.trim, R.side, R.dark), 7);
    w1ckTube(P, W1CV3(-L / 2, .5, -.22), W1CV3(L / 2, .5, -.22), .09, 6, false); w1ckStrip(C, -L / 2, -.9, L / 2, -.78, .03, R.glow);
    for (let x = -L / 2 + 3.5; x < L / 2; x += 7) w1ckBox(G, W1CV3(x - .08, .42, -.34), W1CV3(x + .08, .58, -.1), R.metal);
    return { master: w1ckMerge([G]), pink: w1ckMerge([P]), cyan: w1ckMerge([C]) }; },
  // NEON TUBE: the bare part, pink + cyan, with its clips (shown 4 m)
  tube(o) { const { L = 4 } = o, R = W1CK.reg, P = w1ckG(), C = w1ckG(), G = w1ckG(); w1ckTube(P, W1CV3(-L / 2, .3, 0), W1CV3(L / 2, .3, 0), .09); w1ckTube(C, W1CV3(-L / 2, .3, .6), W1CV3(L / 2, .3, .6), .06);
    for (let x = -L / 2 + .5; x < L / 2; x += 1) for (const z of [0, .6]) w1ckBev(G, W1CV3(x - .07, 0, z - .14), W1CV3(x + .07, .34, z + .14), .02, () => R.metal, 9);
    return { master: w1ckMerge([G]), pink: w1ckMerge([P]), cyan: w1ckMerge([C]) }; },
  // FRAME: the stepped square round each face's centre (two lipped steps; s = the outer size)
  frame(o) { const { s = 12, w = 1.4 } = o, R = W1CK.reg, G = w1ckG(), P = w1ckG(), regs = w1ckRegs(R.trim, R.side, R.dark);
    for (const [k, hh, ww] of [[0, .5, w], [1, .95, w * .55]]) { const a = s / 2 - k * w * .6, i0 = a - ww; for (const [x0, z0, x1, z1] of [[-a, -a, a, -i0], [-a, i0, a, a], [-a, -i0, -i0, i0], [i0, -i0, a, i0]]) w1ckBev(G, W1CV3(x0, 0, z0), W1CV3(x1, hh, z1), .1, regs, 7); }
    const r = s / 2 - w - .15; for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) w1ckTube(P, W1CV3(a[0], .55, a[1]), W1CV3(b[0], .55, b[1]), .08, 6, false);
    return { master: w1ckMerge([G]), pink: w1ckMerge([P]) }; },
  // NODE DEVICE: a housing (metal + gold trim + a screen + 4 cyan corner lamps), two SHUTTERS over a well, a CRYSTAL in it; open t: shutters slide out, crystal rises + spins
  node(o) { const R = W1CK.reg, G = w1ckG(), K = w1ckG(), P = w1ckG();
    w1ckBev(G, W1CV3(-2.6, 0, -2.6), W1CV3(2.6, .9, 2.6), .2, w1ckRegs(R.metal, R.metal, R.dark), 3);          // the housing
    for (const [x0, z0, x1, z1] of [[-2.6, -2.6, 2.6, -1.6], [-2.6, 1.6, 2.6, 2.6]]) w1ckBev(G, W1CV3(x0, .9, z0), W1CV3(x1, 1.25, z1), .08, w1ckRegs(R.gold, R.gold, R.dark), 9);   // gold rails (shutters ride on them)
    w1ckBev(G, W1CV3(-1.8, .9, -1.55), W1CV3(1.8, .95, 1.55), .02, () => R.dark, 9);                          // the well's floor
    for (const [x, z] of [[-2.25, -2.25], [2.25, -2.25], [-2.25, 2.25], [2.25, 2.25]]) w1ckBev(K, W1CV3(x - .28, 1.25, z - .28), W1CV3(x + .28, 1.6, z + .28), .04, w1ckRegs(R.lens, R.metal, R.dark), 9);   // lamps (core mat: dark -> lit)
    w1ckBev(G, W1CV3(-1.2, .05, 2.6), W1CV3(1.2, .8, 2.72), .02, (k, s) => k === 2 && s > 0 ? R.screen : R.metal, 9);   // its screen on the front
    w1ckBev(G, W1CV3(2.6, .1, -1), W1CV3(2.72, .7, 1), .02, (k, s) => k === 0 && s > 0 ? R.vent : R.metal, 9);         // a vent on the side
    { const r = 2.95; for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) w1ckTube(P, W1CV3(a[0], .12, a[1]), W1CV3(b[0], .12, b[1]), .08); }
    const sh = sgn => { const S = w1ckG(); w1ckBev(S, W1CV3(sgn < 0 ? -1.9 : 0, 1.02, -1.6), W1CV3(sgn < 0 ? 0 : 1.9, 1.3, 1.6), .06, w1ckRegs(R.metal, R.gold, R.dark), 2); return w1ckGeo(S); };
    const cg = w1ckThree(new THREE.OctahedronGeometry(.62, 0), R.crys, new THREE.Matrix4().makeScale(1, 1.8, 1)); const cr = w1ckMerge([cg, w1ckGeo(K)]);
    return { master: w1ckMerge([G]), pink: w1ckMerge([P]), moving: [{ geo: sh(-1), mat: 'master', name: 'shutterL', anim: 'shutL' }, { geo: sh(1), mat: 'master', name: 'shutterR', anim: 'shutR' }, { geo: cr, mat: 'core', name: 'crystal', anim: 'crys' }] }; },
  // GOLD TRIM: an L bracket plate with bolts, a flat bolt plate, a vent plate (the small detail on the masses)
  trim() { const R = W1CK.reg, G = w1ckG();
    w1ckBox(G, W1CV3(-2, 0, -.3), W1CV3(1, .12, .3), R.gold); w1ckBox(G, W1CV3(.4, 0, -.3), W1CV3(1, .12, 2), R.gold);
    w1ckBox(G, W1CV3(-2, 0, 1), W1CV3(-.6, .1, 2), R.gold); w1ckBev(G, W1CV3(-2.2, 0, -1.8), W1CV3(.4, .14, -.9), .03, w1ckRegs(R.vent, R.metal, R.dark), 9);
    return { master: w1ckMerge([G]) }; },
  // HALO: a double ring with 4 clamps (it spins; set over a face centre)
  halo(o) { const { r = 4.5 } = o, R = W1CK.reg, P = []; for (const [rr, t] of [[r, .12], [r * .78, .08]]) P.push(w1ckThree(new THREE.TorusGeometry(rr, t, 3, 32), undefined, new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    const G = w1ckG(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = W1CV3(Math.cos(a) * r * .89, 0, Math.sin(a) * r * .89); w1ckBev(G, c.clone().add(W1CV3(-.25, -.15, -.25)), c.clone().add(W1CV3(.25, .15, .25)), .05, () => R.metal, 9); }
    return { moving: [{ geo: w1ckMerge(P), mat: 'pink', name: 'rings', anim: 'spin' }, { geo: w1ckGeo(G), mat: 'master', name: 'clamps', anim: 'spin' }] }; },
  // SOCKET: the launcher's stepped plinth on the top face, a lit square on its top, a pink neon edge
  socket() { const R = W1CK.reg, G = w1ckG(), P = w1ckG(); w1ckBev(G, W1CV3(-3.5, 0, -3.5), W1CV3(3.5, .5, 3.5), .15, w1ckRegs(R.trim, R.side, R.dark), 3.5);
    w1ckBev(G, W1CV3(-2.6, .5, -2.6), W1CV3(2.6, .9, 2.6), .12, w1ckRegs(R.metal, R.gold, R.dark), 5.2); w1ckBev(G, W1CV3(-1.8, .9, -1.8), W1CV3(1.8, 1.02, 1.8), .04, w1ckRegs(R.sock, R.metal, R.dark), 9);
    const r = 3.2; for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) w1ckTube(P, W1CV3(a[0], .55, a[1]), W1CV3(b[0], .55, b[1]), .07);
    return { master: w1ckMerge([G]), pink: w1ckMerge([P]) }; },
  // RUBBLE: broken chips (irregular, painted rough stone)
  rubble() { return { master: w1ckMerge(w1ckRubble(6, 77, W1CV3(0, 0, 0), 1.6)) }; },
  // EDGE TRIM: a length of the cube's rounded edge (radius r, the skin's own shape) with carved bands every 4 m (metal band lips)
  edge(o) { const { L = 8, r = 2.5 } = o, R = W1CK.reg, G = w1ckG(), K = 6; const arc = (t, rr) => W1CV3(0, Math.sin(t * Math.PI / 2) * rr, Math.cos(t * Math.PI / 2) * rr);
    for (let i = 0; i < K; i++) { const a0 = arc(i / K, r), a1 = arc((i + 1) / K, r), n = arc((i + .5) / K, 1).normalize(); w1ckQuad(G, a0.clone().setX(-L / 2), a1.clone().setX(-L / 2), a1.clone().setX(L / 2), a0.clone().setX(L / 2), n, R.edge, Math.max(1, Math.round(L / 6)), 1); }
    for (let x = -L / 2 + L / 6; x < L / 2; x += L / 3) for (let i = 0; i < K; i++) { const a0 = arc(i / K, r + .14), a1 = arc((i + 1) / K, r + .14), n = arc((i + .5) / K, 1).normalize(); w1ckQuad(G, a0.clone().setX(x - .2), a1.clone().setX(x - .2), a1.clone().setX(x + .2), a0.clone().setX(x + .2), n, R.metal);
      for (const s of [-1, 1]) w1ckQuad(G, arc(i / K, r).setX(x + s * .2), arc((i + 1) / K, r).setX(x + s * .2), a1.clone().setX(x + s * .2), a0.clone().setX(x + s * .2), W1CV3(s, 0, 0), R.metal); }
    return { master: w1ckMerge([G]) }; },
};
function w1ckRubble(n, seed, at, s) { const R = w1ckRng(seed), out = []; for (let k = 0; k < n; k++) { const g = new THREE.OctahedronGeometry(s * (.35 + R() * .5), 0), p = g.attributes.position;
    const j = new Map(); for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); if (!j.has(key)) j.set(key, [.75 + R() * .5, .55 + R() * .4, .75 + R() * .5]); const m = j.get(key); p.setXYZ(i, p.getX(i) * m[0], p.getY(i) * m[1], p.getZ(i) * m[2]); }
    g.computeVertexNormals(); g.translate(at.x + (R() - .5) * s * 1.6, s * .2, at.z + (R() - .5) * s * 1.6); out.push(w1ckThree(g, W1CK.reg.rubble)); } return out; }
// build a part into a group: { g, meshes, moving: { name: mesh }, draws, tris }
function w1ckBuild(kind, o = {}) { const M = w1ckMats(), D = W1CKP[kind](o), g = new THREE.Group(), meshes = [], mv = {}, B0 = {};
  const add = (geo, mat) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = mat !== M.pink && mat !== M.cyan; m.receiveShadow = true; g.add(m); meshes.push(m); return m; };
  add(D.master, M.master); add(D.pink, M.pink); add(D.cyan, M.cyan);
  for (const q of D.moving || []) { const mat = q.mat === 'core' ? (B0.core = M.core.clone()) : M[q.mat], m = add(q.geo, mat); m.userData.anim = q.anim; mv[q.name] = m; }
  const tris = meshes.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0) | 0; return Object.assign(B0, { kind, g, meshes, moving: mv, draws: meshes.length, tris, t: 0, open: 0 }); }
// the motions (placed, not sprayed): a halo turns; an inset slides out + back; the node's shutters + crystal follow its open value
function w1ckAnim(B, dt, clk) { for (const k in B.moving) { const m = B.moving[k], a = m.userData.anim;
    if (a === 'spin') m.rotation.y += dt * .35;
    else if (a === 'slide') m.position.y = .32 * Math.max(0, Math.sin(clk * .7 + B.ph || 0));
    else if (a === 'shutL') m.position.x = -1.75 * B.open; else if (a === 'shutR') m.position.x = 1.75 * B.open;
    else if (a === 'crys') { m.position.y = .4 + 1.5 * B.open + Math.sin(clk * 1.7) * .06 * B.open; m.rotation.y += dt * (.2 + 2.2 * B.open); } } }

// ---- THE PARTS SHEET (the sandbox's shelf): every part on a plinth, in a row on the stand-in slab
const W1CKSHELF = [['mass', { w: 6, d: 6, h: 2 }, 'MASS S'], ['mass', { w: 10, d: 8, h: 3, tier: 1.5 }, 'MASS M + tier'], ['inset', {}, 'INSET (slides)'], ['kerb', {}, 'KERB + neon'], ['tube', {}, 'NEON TUBES'],
  ['frame', { s: 10 }, 'CENTRE FRAME'], ['node', {}, 'NODE (closed)'], ['node', { open: 1 }, 'NODE (opening)'], ['trim', {}, 'GOLD TRIM + VENT'], ['halo', {}, 'HALO (spins)'], ['socket', {}, 'SOCKET'], ['rubble', {}, 'RUBBLE'], ['edge', {}, 'EDGE TRIM']];
function w1ckSheet(origin, rotY) { if (W1CK.sheet) w1ckSheetDrop(); const root = new THREE.Group(); root.position.copy(origin); root.rotation.y = rotY || 0; scene.add(root); const S = { root, parts: [] }; let x = 0;
  const M = w1ckMats(), plinthG = (() => { const G = w1ckG(); w1ckBev(G, W1CV3(-1, -.35, -1), W1CV3(1, 0, 1), .08, w1ckRegs(W1CK.reg.floor, W1CK.reg.metal, W1CK.reg.dark), 1); return w1ckGeo(G); })();
  for (const [kind, o, label] of W1CKSHELF) { const B = w1ckBuild(kind, o), wid = kind === 'mass' ? (o.w || 10) + 3 : kind === 'halo' ? 11 : kind === 'frame' ? 12 : kind === 'edge' ? 10 : 8; x += wid / 2;
    B.g.position.set(x, kind === 'halo' ? 2.5 : 0, 0); if (kind === 'edge') B.g.rotation.y = Math.PI; root.add(B.g);
    const pl = new THREE.Mesh(plinthG, M.master); pl.scale.set(wid / 2 - .4, 1, 5); pl.position.set(x, 0, 0); pl.receiveShadow = true; root.add(pl);
    B.open = o.open ? 0 : 0; B.cycle = !!o.open; B.ph = x * .3; B.label = label; B.x = x; S.parts.push(B); x += wid / 2; }
  S.len = x; W1CK.sheet = S; W1CK.stats = S.parts.map(B => ({ part: B.label, draws: B.draws, tris: B.tris })); return S; }
function w1ckSheetDrop() { const S = W1CK.sheet; if (!S) return; scene.remove(S.root); S.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); W1CK.sheet = null; }
function w1ckSheetTick(dt) { const S = W1CK.sheet; if (!S) return; const clk = clock, nf = typeof TIME !== 'undefined' ? TIME.f || 0 : 0, M = w1ckMats();
  M.master.emissiveIntensity = .85 + 1.1 * nf;
  for (const B of S.parts) { if (B.cycle) B.open = Math.max(0, Math.min(1, 1.6 * Math.sin(clk * .5) + .3)); w1ckAnim(B, dt, clk); if (B.core) B.core.emissiveIntensity = .12 + B.open * (1.5 + .3 * Math.sin(clk * 5)); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1CK.sheet && !selecting) w1ckSheetTick(dt); } catch (e) { if (!W1CK.err) { W1CK.err = 1; console.warn('w1ckit', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1ck = { W1CK, sheet: (o, r) => w1ckSheet(o, r), drop: () => w1ckSheetDrop(), build: (k, o) => w1ckBuild(k, o) }; }, 0);

// ---- COLLIDERS per part (her real shape; boxes in the part's frame): only what she can stand on / run into
function w1ckCols(kind, o = {}) { const B = (a, b) => [a, b];
  if (kind === 'mass') { const { w = 10, d = 8, h = 2, chip = 1.6, tier = 0 } = o, x = w / 2, z = d / 2, out = [B([-x, 0, -z], [x - chip, h, z]), B([x - chip, 0, -z], [x, h, z - chip])];
    if (tier) out.push(B([-x + 1.2, h, z - 1.2 - Math.min(5, d * .5)], [-x + 1.2 + Math.min(5, w * .5), h + tier, z - 1.2])); return out; }
  if (kind === 'kerb') { const { L = 8 } = o; return [B([-L / 2, 0, -.35], [L / 2, .45, .35])]; }
  if (kind === 'frame') { const { s = 12, w = 1.4 } = o, out = []; for (const [k, hh, ww] of [[0, .5, w], [1, .95, w * .55]]) { const a = s / 2 - k * w * .6, i0 = a - ww; for (const [x0, z0, x1, z1] of [[-a, -a, a, -i0], [-a, i0, a, a], [-a, -i0, -i0, i0], [i0, -i0, a, i0]]) out.push(B([x0, 0, z0], [x1, hh, z1])); } return out; }
  if (kind === 'node') return [B([-2.6, 0, -2.6], [2.6, .9, 2.6]), B([-2.6, .9, -2.6], [2.6, 1.25, -1.6]), B([-2.6, .9, 1.6], [2.6, 1.25, 2.6])];
  if (kind === 'socket') return [B([-3.5, 0, -3.5], [3.5, .5, 3.5]), B([-2.6, .5, -2.6], [2.6, .9, 2.6]), B([-1.8, .9, -1.8], [1.8, 1.02, 1.8])];
  return []; }

// ---- THE ASSEMBLY BUILDER (sub-assemblies + the structure): rows [kind, opts, [x, y, z], rotY quarter-turns, extra]. Static geometry of every row is MERGED per
// material (one master + one pink + one cyan mesh for the whole assembly); MOVING parts merge per extra.key (e.g. all insets of a face: one mesh) or, for the node,
// keep their own group. extra.rx / rz tilt a row (visual only: no colliders). Colliders: axis-aligned boxes in the assembly frame (rows turn by quarter turns about Y).
function w1ckRowM(pos, q, ex) { const m = new THREE.Matrix4().makeRotationY((q || 0) * Math.PI / 2); if (ex && (ex.rx || ex.rz)) m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ex.rx || 0, 0, ex.rz || 0)));
  return new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]).multiply(m); }
function w1ckAsm(rows, opt = {}) { const M = w1ckMats(), lists = { master: [...(opt.extra && opt.extra.master || [])], pink: [...(opt.extra && opt.extra.pink || [])], cyan: [...(opt.extra && opt.extra.cyan || [])] }, keyed = {}, g = new THREE.Group(), meshes = [], groups = [], cols = [];
  /* ROW INFO (the breakables, w1cube): each row's vertex ranges in the merged meshes (so one row can be blanked) + its colliders + where it sits */
  const vc = g => g.attributes.position.count, off = { master: lists.master.reduce((t, g) => t + vc(g), 0), pink: lists.pink.reduce((t, g) => t + vc(g), 0), cyan: lists.cyan.reduce((t, g) => t + vc(g), 0) }, info = [];
  for (const [kind, o = {}, pos = [0, 0, 0], q = 0, ex = {}] of rows) { const D = W1CKP[kind](o), Mx = ex.base ? ex.base.clone().multiply(w1ckRowM(pos, q, ex)) : w1ckRowM(pos, q, ex);
    const RI = { kind, ranges: [], cols: [], at: new THREE.Vector3().setFromMatrixPosition(Mx), face: ex.face }; info.push(RI);
    for (const k of ['master', 'pink', 'cyan']) if (D[k]) { const gg = D[k].clone().applyMatrix4(Mx); lists[k].push(gg); RI.ranges.push({ list: k, start: off[k], count: vc(gg) }); off[k] += vc(gg); }
    if (D.moving && ex.key) for (const mv of D.moving) { if (ex.noClamps && mv.name === 'clamps') continue; const K = ex.key + ':' + mv.mat; const KK = (keyed[K] = keyed[K] || { mat: mv.mat, anim: mv.anim, key: ex.key, geos: [], n: 0 }), gg = mv.geo.clone().applyMatrix4(Mx);
      KK.geos.push(gg); RI.ranges.push({ list: K, start: KK.n, count: vc(gg) }); KK.n += vc(gg); }
    else if (D.moving) { const G2 = new THREE.Group(); G2.matrixAutoUpdate = false; G2.matrix.copy(Mx); g.add(G2); const B = { kind, moving: {}, open: 0, ph: pos[0] * .3 + pos[2] * .2, g: G2, o, M: Mx };
      for (const mv of D.moving) { const mat = mv.mat === 'core' ? (B.core = M.core.clone()) : M[mv.mat], m = new THREE.Mesh(mv.geo, mat); m.castShadow = mv.mat === 'master'; m.receiveShadow = true; m.userData.anim = mv.anim; G2.add(m); meshes.push(m); B.moving[mv.name] = m; }
      groups.push(B); }
    if (!(ex.rx || ex.rz)) for (const [a, b] of w1ckCols(kind, o)) { const A = new THREE.Vector3(...a).applyMatrix4(Mx), Bv = new THREE.Vector3(...b).applyMatrix4(Mx); RI.cols.push(cols.length); cols.push({ lo: A.clone().min(Bv), hi: A.max(Bv), kind }); } }
  // (the face's edge neon halves into the next face: N steps to the edge's middle)
  const add = (geo, mat) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = mat === M.master; m.receiveShadow = true; g.add(m); meshes.push(m); return m; };
  const S = { master: add(w1ckMerge(lists.master), M.master), pink: add(w1ckMerge(lists.pink), M.pink), cyan: add(w1ckMerge(lists.cyan), M.cyan) };
  const byList = { master: S.master, pink: S.pink, cyan: S.cyan };
  const movers = Object.entries(keyed).map(([KN, K]) => { const m = add(w1ckMerge(K.geos), M[K.mat]); m.userData.anim = K.anim; m.userData.key = K.key; byList[KN] = m; return m; });
  const tris = meshes.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0) | 0;
  return { g, meshes, S, movers, groups, cols, draws: meshes.length, tris, info, byList }; }
// blank one row's geometry in the merged meshes (its vertices collapse to a point: nothing drawn, nothing re-merged)
function w1ckAsmHide(A, RI, only) { if (RI.hidden && !only) return; for (const r of RI.ranges) { if (only && !only.includes(r.list)) continue; const m = A.byList[r.list]; if (!m) continue; const P = m.geometry.attributes.position; if (!r.bak) r.bak = P.array.slice(r.start * 3, (r.start + r.count) * 3); P.array.fill(0, r.start * 3, (r.start + r.count) * 3); P.needsUpdate = true; } if (!only) RI.hidden = true; }
function w1ckAsmShow(A, RI, only) { if (!RI.hidden && !only) return; for (const r of RI.ranges) { if (only && !only.includes(r.list)) continue; const m = A.byList[r.list]; if (!m || !r.bak) continue; const P = m.geometry.attributes.position; P.array.set(r.bak, r.start * 3); P.needsUpdate = true; } if (!only) RI.hidden = false; }
// the assembly's motions: keyed movers (an inset set breathes out along the assembly's +Y; a halo set turns), the node groups (open value)
function w1ckAsmAnim(A, dt, clk) { for (const m of A.movers) { const a = m.userData.anim;
    if (a === 'slide') m.position.y = .32 * Math.max(0, Math.sin(clk * .7 + (m.userData.key === 'insetB' ? 2.4 : 0)));
    else if (a === 'spin') m.rotation.y += dt * .35 * (m.userData.key === 'haloB' ? -1 : 1); }
  for (const B of A.groups) { w1ckAnim(B, dt, clk); if (B.core) B.core.emissiveIntensity = .12 + B.open * (1.5 + .3 * Math.sin(clk * 5)); } }

// ---- SUB-ASSEMBLIES (placement tables in a FACE frame: origin = the face centre on the skin, +Y = the face's out, u = x, v = z; the flat face is |u|, |v| <= 21.5)
// QUADRANT variants (in a quadrant frame: its inner corner at (0, 0), it runs to (16, 16)); turned by quarter turns into the face's 4 quadrants
const W1CKQUAD = {
  A: [['mass', { w: 12, d: 12, h: 2.4, tier: 1.6, chip: 2 }, [9, 0, 9]], ['inset', {}, [6, 2.1, 6], 0, { key: 'insetA' }], ['inset', {}, [11.5, 2.1, 5.5], 0, { key: 'insetB' }], ['trim', {}, [10, 2.42, 12], 1], ['rubble', {}, [14.6, 0, 14.6]]],
  B: [['mass', { w: 8, d: 10, h: 3.6, chip: 1.4 }, [5, 0, 11]], ['mass', { w: 7, d: 6, h: 1.8, tier: 1.2 }, [12.5, 0, 4.5]], ['inset', {}, [5, 3.3, 9], 0, { key: 'insetB' }], ['trim', {}, [12, 1.82, 3.5], 0], ['rubble', {}, [9.2, 0, 8.6]]],
  C: [['mass', { w: 14, d: 14, h: 1.6, tier: 2.6, chip: 2.4 }, [9, 0, 9]], ['inset', {}, [11, 1.3, 7], 0, { key: 'insetA' }], ['inset', {}, [7, 1.3, 12.5], 0, { key: 'insetB' }], ['inset', {}, [12.5, 1.3, 12], 0, { key: 'insetA' }], ['trim', {}, [13, 1.62, 5], 3]],
  D: [['mass', { w: 6, d: 6, h: 2, chip: 1.2 }, [4, 0, 4]], ['mass', { w: 6, d: 6, h: 4, tier: 1.4, chip: 1.4 }, [12, 0, 5]], ['mass', { w: 13, d: 5, h: 2.6, chip: 1.6 }, [8.5, 0, 12.8]], ['inset', {}, [8, 2.3, 12.6], 0, { key: 'insetA' }], ['trim', {}, [3.5, 2.02, 3.2], 2], ['rubble', {}, [8.4, 0, 8.2]]],
};
// a quadrant's rows, placed into face quadrant k (0..3: +u+v, -u+v, -u-v, +u-v) at its inner corner (4.6, 4.6)
function w1ckQuadRows(variant, k) { const out = [], c = Math.cos(k * Math.PI / 2), sn = Math.sin(k * Math.PI / 2), o = 4.6;
  for (const [kind, op, p, q = 0, ex = {}] of W1CKQUAD[variant]) { const x = p[0] + o, z = p[2] + o, X = Math.round(c) * x - Math.round(sn) * z, Z = Math.round(sn) * x + Math.round(c) * z; out.push([kind, op, [X, p[1], Z], (q - k + 8) % 4, ex]); } return out; }
// a channel ARM: two kerbs + neon from the centre frame out to the flat edge (u 7 .. 21.5), along direction k (0: +u, 1: +v, 2: -u, 3: -v)
function w1ckArmRows(k) { const L = 14.5, c = 7 + L / 2, out = []; for (const side of [-1, 1]) { const off = 4.35 * side, x = c, z = off, rot = side > 0 ? 0 : 2, cs = Math.round(Math.cos(k * Math.PI / 2)), sn = Math.round(Math.sin(k * Math.PI / 2));
    out.push(['kerb', { L }, [cs * x - sn * z, 0, sn * x + cs * z], (rot - k + 8) % 4]); } return out; }
// the CENTRE: the stepped frame + its device (node | socket | panel)
function w1ckCentreRows(dev) { const r = [['frame', { s: 13 }, [0, 0, 0]]]; if (dev === 'node') r.push(['node', {}, [0, 0, 0]]); else if (dev === 'socket') r.push(['socket', {}, [0, 0, 0]]); else r.push(['inset', { s: 3.2 }, [0, .05, 0], 0, { key: 'insetA' }], ['trim', {}, [2.6, .02, -2.4], 1]); return r; }
// a whole FACE: 4 quadrants + 4 arms + the centre (variants turn so no two faces read the same)
function w1ckFaceRows(spec = {}) { const vs = spec.quads || ['A', 'B', 'C', 'D']; let rows = []; for (let k = 0; k < 4; k++) rows = rows.concat(w1ckQuadRows(vs[k % vs.length], k));
  for (let k = 0; k < 4; k++) rows = rows.concat(w1ckArmRows(k)); return rows.concat(w1ckCentreRows(spec.dev)); }
// the EDGE NEON: where an arm's channel crosses the rounded edge, its two neon lines bend round the radius (pink) + the cyan floor line, in the face frame
function w1ckEdgeNeon(Gp, Gc, k, r = 2.5, hi = 21.5, span = 1) { const cs = Math.round(Math.cos(k * Math.PI / 2)), sn = Math.round(Math.sin(k * Math.PI / 2)), N = Math.max(2, Math.round(6 * span));
  const at = (th, off, lift) => { const a = hi + (r + lift) * Math.sin(th), y = (r + lift) * Math.cos(th) - r; return W1CV3(cs * a - sn * off, y, sn * a + cs * off); };
  for (let i = 0; i < N; i++) { const t0 = i / N * Math.PI / 2 * span, t1 = (i + 1) / N * Math.PI / 2 * span; for (const s of [-1, 1]) w1ckTube(Gp, at(t0, 4.13 * s, .5), at(t1, 4.13 * s, .5), .09, 4, false); w1ckTube(Gc, at(t0, 0, .02), at(t1, 0, .02), .05, 3, false); } }
// the FACE MOCK for the sheet: the face laid flat on the slab -- a stone skin plate (|u|,|v| < 21.5) + the rounded EDGE TRIM round it + corner caps, collider under it
function w1ckFaceMock(rows) { const R = W1CK.reg, G = w1ckG(), hi = 21.5, r = 2.5; for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) { const a = -hi + (i + 4) * hi / 4, b = -hi + (j + 4) * hi / 4; w1ckQuad(G, W1CV3(a, 0, b), W1CV3(a + hi / 4, 0, b), W1CV3(a + hi / 4, 0, b + hi / 4), W1CV3(a, 0, b + hi / 4), W1CV3(0, 1, 0), R.floor, 1, 1); }
  for (let k = 0; k < 4; k++) rows.push(['edge', { L: 2 * hi, r }, [Math.round(Math.cos(k * Math.PI / 2)) * hi, -r, Math.round(Math.sin(k * Math.PI / 2)) * hi], (1 - k + 8) % 4]);
  const caps = []; for (let k = 0; k < 4; k++) { const sx = [1, -1, -1, 1][k], sz = [1, 1, -1, -1][k], sg = new THREE.SphereGeometry(r, 6, 4, 0, Math.PI / 2, 0, Math.PI / 2);
    sg.computeBoundingBox(); const c0 = sg.boundingBox.getCenter(new THREE.Vector3()); let t = 0; for (; t < 4; t++) { const v = c0.clone().applyAxisAngle(W1CV3(0, 1, 0), t * Math.PI / 2); if (Math.sign(v.x) === sx && Math.sign(v.z) === sz) break; }   /* turn the octant onto this corner */
    sg.rotateY(t * Math.PI / 2); sg.translate(sx * hi, -r, sz * hi); caps.push(w1ckThree(sg, R.edge)); }
  return { geo: w1ckMerge([G, ...caps]), col: { lo: [-hi - r, -8, -hi - r], hi: [hi + r, 0, hi + r] } }; }
// the SUB-ASSEMBLY SHEET: one whole face laid flat on the stand-in slab (walkable), its halo over the centre, and the four quadrant variants alone beside it
const W1CKSUB = { sheet: null };
function w1ckSubSheet(origin, rotY) { w1ckSubDrop(); const root = new THREE.Group(); root.position.copy(origin); root.rotation.y = rotY || 0; root.updateMatrixWorld(true); scene.add(root); const S = { root, asm: [], statics: [], mock: null };
  const rows = w1ckFaceRows({ dev: 'node' }), mock = w1ckFaceMock(rows), M = w1ckMats();
  const face = w1ckAsm(rows); const Gp = w1ckG(), Gc = w1ckG(); for (let k = 0; k < 4; k++) w1ckEdgeNeon(Gp, Gc, k);
  face.g.add(new THREE.Mesh(w1ckGeo(Gp), M.pink), new THREE.Mesh(w1ckGeo(Gc), M.cyan)); const mk = new THREE.Mesh(mock.geo, M.master); mk.receiveShadow = true; face.g.add(mk); face.draws += 3; face.tris += (Gp.p.length + Gc.p.length) / 9 + mock.geo.attributes.position.count / 3 | 0;
  face.label = 'FACE (4 quadrants + 4 arms + centre + edges)'; root.add(face.g); S.asm.push(face); S.face = face;
  const halo = w1ckAsm([['halo', { r: 5.5 }, [0, 0, 0], 0, { key: 'haloA' }], ['halo', { r: 7.5 }, [0, -1, 0], 0, { key: 'haloB' }]]); halo.g.position.set(0, 9, 0); halo.label = 'HALO SET'; root.add(halo.g); S.asm.push(halo);
  let x = 36; for (const v of ['A', 'B', 'C', 'D']) { const A = w1ckAsm(W1CKQUAD[v]); A.g.position.set(x - 8, 0, -8); A.label = 'QUADRANT ' + v; root.add(A.g); S.asm.push(A); x += 20; }
  // colliders (world): the face's parts + its skin plate (she can walk the face)
  const toW = v => new THREE.Vector3(...(v.toArray ? v.toArray() : v)).applyMatrix4(root.matrixWorld);
  const push = (lo, hi) => { const a = toW(lo), b = toW(hi), B = { min: a.clone().min(b), max: a.max(b), m: null, surf: 'concrete' }; STATIC.push(B); S.statics.push(B); };
  push(mock.col.lo, mock.col.hi); for (const c of face.cols) push(c.lo, c.hi);
  for (const A of S.asm.slice(2)) for (const c of A.cols) push(new THREE.Vector3().copy(c.lo).add(A.g.position), new THREE.Vector3().copy(c.hi).add(A.g.position));
  W1CKSUB.sheet = S; W1CKSUB.stats = S.asm.map(A => ({ sub: A.label, draws: A.draws, tris: A.tris, colliders: A.cols.length })); return S; }
function w1ckSubDrop() { const S = W1CKSUB.sheet; if (!S) return; scene.remove(S.root); S.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const B of S.statics) { const k = STATIC.indexOf(B); if (k >= 0) STATIC.splice(k, 1); } W1CKSUB.sheet = null; }
function w1ckSubTick(dt) { const S = W1CKSUB.sheet; if (!S) return; const clk = clock, nf = typeof TIME !== 'undefined' ? TIME.f || 0 : 0; w1ckMats().master.emissiveIntensity = .85 + 1.1 * nf;
  for (const A of S.asm) { for (const B of A.groups) B.open = Math.max(0, Math.min(1, 1.6 * Math.sin(clk * .45) + .2)); w1ckAsmAnim(A, dt, clk); } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1CKSUB.sheet && !selecting) w1ckSubTick(dt); } catch (e) { if (!W1CK.err2) { W1CK.err2 = 1; console.warn('w1ckit sub', e); } } return r; })(update);

// a geometry through ANY matrix (a mirror too: the winding is put back), non-indexed
function w1ckApplyM(geo, M) { const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(M); if (M.determinant() < 0) for (const k of Object.keys(g.attributes)) { const A = g.attributes[k], n = A.itemSize;
    for (let t = 0; t < A.count; t += 3) for (let c = 0; c < n; c++) { const a = A.array[(t + 1) * n + c]; A.array[(t + 1) * n + c] = A.array[(t + 2) * n + c]; A.array[(t + 2) * n + c] = a; } A.needsUpdate = true; } return g; }
// ---- THE STRUCTURE'S SKIN: the cube's own rounded shape (the gravity body's: flat |u|,|v| <= h - r, edges of radius r) as kit pieces -- 6 flagstone plates,
// 12 carved EDGE TRIMS, 8 corner caps -> master geometry in the cube frame. lod: a coarser plate.
function w1ckSkin(h, r, lod) { const R = W1CK.reg, hi = h - r, out = [], ax = [W1CV3(1, 0, 0), W1CV3(0, 1, 0), W1CV3(0, 0, 1)];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const n = ax[i].clone().multiplyScalar(s), t1 = ax[(i + 1) % 3], t2 = ax[(i + 2) % 3], G = w1ckG(), N = lod ? 2 : 6, st = 2 * hi / N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const P = (u, v) => n.clone().multiplyScalar(h).addScaledVector(t1, -hi + u * st).addScaledVector(t2, -hi + v * st); w1ckQuad(G, P(a, b), P(a + 1, b), P(a + 1, b + 1), P(a, b + 1), n, R.top, lod ? 4 : 1, lod ? 4 : 1); }   /* the skin: the carved purple slabs (the light flagstones read white by day) */
    out.push(w1ckGeo(G)); }
  const E = W1CKP.edge({ L: 2 * hi, r }).master;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const si of [-1, 1]) for (const sj of [-1, 1]) { const a = ax[3 - i - j], n1 = ax[i].clone().multiplyScalar(si), n2 = ax[j].clone().multiplyScalar(sj);
    const M = new THREE.Matrix4().makeBasis(a, n1, n2).setPosition(n1.clone().add(n2).multiplyScalar(hi)); out.push(w1ckApplyM(E, M)); }
  const cap = w1ckThree(new THREE.SphereGeometry(r, lod ? 3 : 5, lod ? 2 : 4, Math.PI / 2, Math.PI / 2, 0, Math.PI / 2), R.edge);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) out.push(w1ckApplyM(cap, new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(sx * hi, sy * hi, sz * hi)));
  return out; }
// a FACE FRAME in the cube frame: +Y = the face's out, x / z its tangents (a proper turn), origin on the skin at the face centre
function w1ckFaceM(F, h) { const n = W1CV3(...F[0]), t1 = W1CV3(...F[1]); let t2 = W1CV3(...F[2]); const M = new THREE.Matrix4().makeBasis(t1, n, t2); if (M.determinant() < 0) { t2.negate(); M.makeBasis(t1, n, t2); } return M.setPosition(n.clone().multiplyScalar(h)); }
// ---- THE STRUCTURE: the finished cube from its 6 faces (each a face sub-assembly in its frame), the skin, the edge neon, the halo sets on 3 axes. One w1ckAsm:
// 1 master + 1 pink + 1 cyan mesh, 2 inset sets, 3 halo meshes, the node's group. Returns the asm + the face frames + the LOD (skin + neon + mass blocks).
function w1ckCube(T, faceB) { const h = T.h, r = T.r, rows = [], extra = { master: w1ckSkin(h, r), pink: [], cyan: [] }, frames = {};
  for (const [fk, F] of Object.entries(faceB)) { const spec = T.faces[fk] || {}, M = w1ckFaceM(F, h); frames[fk] = M;
    for (const row of w1ckFaceRows({ dev: spec.dev, quads: (spec.quads || 'ABCD').split('') })) { const ex = Object.assign({}, row[4] || {}, { base: M, face: fk }); rows.push([row[0], row[1], row[2], row[3], ex]); }
    const Gp = w1ckG(), Gc = w1ckG(); for (let k = 0; k < 4; k++) w1ckEdgeNeon(Gp, Gc, k, r, h - r, .5); extra.pink.push(w1ckApplyM(w1ckGeo(Gp), M)); extra.cyan.push(w1ckApplyM(w1ckGeo(Gc), M)); }
  for (const [axis, H] of Object.entries(T.halos || {})) { const base = axis === 'x' ? new THREE.Matrix4().makeRotationZ(-Math.PI / 2) : axis === 'z' ? new THREE.Matrix4().makeRotationX(Math.PI / 2) : new THREE.Matrix4();
    for (const s of [-1, 1]) rows.push(['halo', { r: H[1] }, [0, s * H[2], 0], 0, { key: 'halo' + axis.toUpperCase(), base, noClamps: true }]); }   /* the halo part is two rings itself (r, .78 r) */
  const A = w1ckAsm(rows, { extra }); A.frames = frames;
  // the far LOD: the skin (coarse) + every mass as a plain block + the neon cross as flat strips
  const G = w1ckG(), lodSkin = w1ckSkin(h, r, true), s0 = lodSkin.reduce((t, g) => t + g.attributes.position.count, 0); A.lodBox = new Map();
  A.cols.forEach((c, ci) => { if (c.kind !== 'mass') return; A.lodBox.set(ci, s0 + G.p.length / 3); w1ckBox(G, c.lo, c.hi, W1CK.reg.top); });   /* each block's LOD box: its range (a broken block's goes) */
  const P = w1ckG(); for (const [fk, F] of Object.entries(faceB)) { const M = frames[fk], Q = w1ckG(); for (const s of [-1, 1]) { w1ckStrip(Q, -21.5, s * 4.13 - .12, 21.5, s * 4.13 + .12, .5, W1CK.reg.glow); w1ckStrip(Q, s * 4.13 - .12, -21.5, s * 4.13 + .12, 21.5, .5, W1CK.reg.glow); } P.p.push(...w1ckApplyM(w1ckGeo(Q), M).attributes.position.array); }
  const Pg = new THREE.BufferGeometry(); Pg.setAttribute('position', new THREE.Float32BufferAttribute(P.p, 3));
  A.lod = { master: w1ckMerge([...lodSkin, w1ckGeo(G)]), pink: Pg };
  return A; }
