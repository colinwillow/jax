// ================================================================ WORLD 1, PIECE 3 -- THE SPHERE'S PARTS (docs/WORLD1_KIT.md: PART -> SUB-ASSEMBLY -> STRUCTURE). Colin, Dec 19:
// "we're building Legos" -- every part beautiful AND dynamic, voxel-ish but NOT box modelling, hand-painted, finished all round, night through its own glows.
// Target: images/reference/world1/sector01_module_colin.jpg (the sphere: a stepped voxel ball, cyan seams / circuit lines, small buildings + greenery,
// docking ports with lit lenses, little turrets / drones underneath).
// THE SHARED LOOK (0 new programs: two material KINDS for everything): MeshStandardMaterial(map + vertexColors) for the painted families -- STONE (purple
// voxel stone), METAL (dark plated metal), LEAF (painted foliage) -- and MeshBasicMaterial(map + vertexColors, not tone-mapped) for the self-lit families --
// GLOW (window panes, lens rims, crystal) and SEAM (the circuit lines: a pulse texture whose offset travels, so every seam pulses with no shader of its own).
// Moving bits (iris petals, node claws, turret heads, drones) are ONE InstancedMesh per kind (one draw for all of them, the instanced variant of the same
// material). Textures are painted at load on canvases (seeded: the same every load), UVs in metres (world-scale) so the families tile at one density.
// A PART = w1spPart(kind, opt) -> { bins: { stone, metal, leaf, glow, seam: [geometries] }, anim: [{ kind, geo, mat, mats: [Matrix4...], tick }] } in the
// part's own frame (y up, base at y = 0). w1spMesh(part) -> a Group (one merged mesh per family + the instanced movers). The sheet (?sb=w1sphere&sheet=1)
// stands every part on a shelf. Debug: JAX.w1sp.
const W1SP = { tex: null, mats: null, sheet: null, t: 0, rng: null };
function w1spRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// ---- THE PAINTED TEXTURES (canvas, seeded). STONE tiles 4 m, METAL 2 m, LEAF 2 m, GLOW 1 m, the SEAM pulse 8 m along a seam.
function w1spPaint() { if (W1SP.tex) return W1SP.tex; const mk = (N, fn, rep = true) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; fn(cv.getContext('2d'), N);
    const t = new THREE.CanvasTexture(cv); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const C = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  // STONE: carved voxel blocks (a 4 x 4 running bond per 4 m), each block mottled with brush dabs, a lit top-left lip, a shadowed bottom-right, chips + cracks
  const stone = mk(512, (g, N) => { const R = w1spRng(31), S = N / 4; g.fillStyle = '#231d31'; g.fillRect(0, 0, N, N);
    for (let r = 0; r < 4; r++) for (let q = -1; q < 4; q++) { const x = q * S + (r % 2) * S / 2 + 4, y = r * S + 4, w = S - 8, h = S - 8, tone = R();
      for (const dx of [-N, 0, N]) { g.save(); g.translate(dx, 0); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = C('#5d5276', '#7a6c98', tone * .6); g.fillRect(x, y, w, h);
        const R2 = w1spRng(r * 17 + q * 5 + 3);
        for (let k = 0; k < 90; k++) { const px = x + R2() * w, py = y + R2() * h, lt = (1 - (px - x) / w) * .5 + (1 - (py - y) / h) * .5; g.globalAlpha = .06 + R2() * .14;
          g.fillStyle = R2() < .04 ? '#9f7fc8' : R2() < .55 ? C('#5d5276', '#8f80b4', .1 + lt * .55) : C('#5d5276', '#2a2239', (1 - lt) * .7);
          g.beginPath(); g.ellipse(px, py, 8 + R2() * 26, 3 + R2() * 7, (R2() - .5) * .8, 0, 6.283); g.fill(); }
        g.globalAlpha = .55; g.fillStyle = '#b7a8d8'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.globalAlpha = .7; g.fillStyle = '#1e1829'; g.fillRect(x, y + h - 4, w, 4); g.fillRect(x + w - 4, y, 4, h);
        g.globalAlpha = .6; g.strokeStyle = '#2a2238'; g.lineWidth = 1.5; if (R2() < .45) { g.beginPath(); let cx = x + R2() * w, cy = y + 4; g.moveTo(cx, cy); for (let s = 0; s < 5; s++) { cx += (R2() - .5) * 18; cy += 6 + R2() * 12; g.lineTo(cx, cy); } g.stroke(); }
        for (let k = 0; k < 3; k++) if (R2() < .5) { g.fillStyle = '#2a2238'; const cx = x + (R2() < .5 ? 0 : w - 8), cy = y + R2() * h; g.fillRect(cx, cy, 8, 5 + R2() * 6); }
        g.restore(); } } g.globalAlpha = 1; });
  // METAL: dark plates with panel lines, rivets, scuffs and a cool rim of light on the plate edges
  const metal = mk(512, (g, N) => { const R = w1spRng(47); g.fillStyle = '#1c1a26'; g.fillRect(0, 0, N, N); const S = N / 4;
    for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { const x = q * S + 3, y = r * S + 3, w = S - 6, h = (r % 2 ? S : S / 2) - 6; for (const hh of r % 2 ? [h] : [h, h]) {}
      g.fillStyle = C('#34303f', '#4a4558', R() * .5); g.fillRect(x, y, w, S - 6);
      for (let k = 0; k < 60; k++) { g.globalAlpha = .08 + R() * .12; g.fillStyle = R() < .5 ? '#5e5872' : '#15131c'; g.fillRect(x + R() * w, y + R() * (S - 6), 6 + R() * 30, 1 + R() * 2); }
      g.globalAlpha = .5; g.fillStyle = '#6f6a86'; g.fillRect(x, y, w, 2); g.fillStyle = '#0d0c12'; g.fillRect(x, y + S - 8, w, 2); g.globalAlpha = .9;
      for (const [rx, ry] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + S - 13], [x + w - 7, y + S - 13]]) { g.fillStyle = '#0f0e15'; g.beginPath(); g.arc(rx, ry, 3, 0, 6.283); g.fill(); g.fillStyle = '#7c7792'; g.beginPath(); g.arc(rx - .8, ry - .8, 1.3, 0, 6.283); g.fill(); }
      if (R() < .4) { g.globalAlpha = .55; g.fillStyle = '#0d0c12'; for (let s = 0; s < 5; s++) g.fillRect(x + w * .25, y + 20 + s * 10, w * .5, 4); } }
    g.globalAlpha = 1; });
  // LEAF: painted foliage clumps (dark under-leaf, mid greens, sunlit tips, a few pink blossoms -- the synthwave garden)
  const leaf = mk(256, (g, N) => { const R = w1spRng(59); g.fillStyle = '#123321'; g.fillRect(0, 0, N, N);
    for (let k = 0; k < 900; k++) { const x = R() * N, y = R() * N, s = 3 + R() * 9, z = R(); g.globalAlpha = .35 + R() * .5;
      g.fillStyle = z < .3 ? '#1d4a2c' : z < .65 ? '#2f6e3a' : z < .93 ? '#5ea54a' : '#ff7ad1';
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * .6, R() * 3, 0, 6.283); g.fill(); } } g.globalAlpha = 1; });
  // GLOW: a bright pane with soft scanlines + a hot centre (tinted per vertex: cyan / pink / white); used by windows, lens rims, the crystal
  const glow = mk(128, (g, N) => { const gr = g.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, '#d8d8d8'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#bdbdbd'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    g.globalAlpha = .18; g.fillStyle = '#000'; for (let y = 0; y < N; y += 4) g.fillRect(0, y, N, 1); g.globalAlpha = 1; });
  // SEAM: the pulse -- a dim line with one bright travelling pulse per repeat (u along the seam)
  const seam = mk(256, (g, N) => { for (let x = 0; x < N; x++) { const d = Math.min(Math.abs(x - N * .5), N - Math.abs(x - N * .5)) / N, k = .32 + .68 * Math.exp(-Math.pow(d * 9, 2)); const v = Math.round(255 * k); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, N); }
    g.globalAlpha = .25; g.fillStyle = '#000'; g.fillRect(0, 0, N, N * .12); g.fillRect(0, N * .88, N, N * .12); g.globalAlpha = 1; });
  stone.repeat.set(.125, .125); /* 2 m voxel blocks */ metal.repeat.set(.5, .5); leaf.repeat.set(.5, .5); seam.repeat.set(.125, 1);
  return W1SP.tex = { stone, metal, leaf, glow, seam }; }
function w1spMats() { if (W1SP.mats) return W1SP.mats; const T = w1spPaint();
  const std = (map, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map, vertexColors: true, roughness: .86, metalness: .06 }, o)), bas = map => new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false });
  const seam2 = bas(T.seam); seam2.color.setRGB(.45, 2.1, 2.6); /* the NODE's own seams: white vertex colour x this colour (cyan dark, pink once lit) -- the same program */
  return W1SP.mats = { stone: std(T.stone), metal: std(T.metal, { roughness: .5, metalness: .55 }), leaf: std(T.leaf, { roughness: .92, metalness: 0 }), glow: bas(T.glow), seam: bas(T.seam), seam2 }; }
// ---- GEOMETRY HELPERS (every piece: non-indexed, position + normal + uv (metres) + color)
const W1SPC = { stone: [1, 1, 1], stoneD: [.78, .74, .86], bark: [.62, .46, .38], metal: [1, 1, 1], metalD: [.62, .62, .7], leaf: [1, 1, 1], leaf2: [.8, 1.05, .78],
  cyan: [.45, 2.1, 2.6], cyanD: [.25, 1.1, 1.4], pink: [2.5, .55, 1.7], pinkD: [1.3, .3, .9], white: [2.2, 2.1, 2.3], warm: [2.4, 1.5, .9], dark: [.08, .08, .12] };
function w1spFin(geo, tint, m) { if (geo.index) geo = geo.toNonIndexed(); if (m) geo.applyMatrix4(m); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = tint[0]; c[i * 3 + 1] = tint[1]; c[i * 3 + 2] = tint[2]; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k); geo.morphAttributes = {}; return geo; }
// a CHAMFERED box: w x h x d, base at y = 0, every edge bevelled b m (a rect extruded with a one-step bevel: ~28 tris, UVs in metres)
function w1spBox(w, h, d, b = .1) { b = Math.min(b, w / 3, h / 3, d / 3); const s = new THREE.Shape(); const x = w / 2 - b, z = d / 2 - b; s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g; }
// the same box, plain (12 tris) when lo -- small trims on the finished ball
function w1spB(w, h, d, b, lo) { return lo ? new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0) : w1spBox(w, h, d, b); }
// a chamfered ring / collar by lathe (an n-sided turned profile [r, y] list), UVs in metres round it
// face-planar UVs (each triangle projected on its dominant axis, metres x k): no stretched seams on a ball
function w1spPlanarUV(g, k = 1) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let f = 0; f < p.count; f += 3) { a.fromBufferAttribute(p, f); b.fromBufferAttribute(p, f + 1); c.fromBufferAttribute(p, f + 2); n.subVectors(c, b).cross(a.clone().sub(b)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let j = 0; j < 3; j++) { const v = [a, b, c][j]; const [u, w] = ax >= ay && ax >= az ? [v.z, v.y] : ay >= az ? [v.x, v.z] : [v.x, v.y]; uv[(f + j) * 2] = u * k; uv[(f + j) * 2 + 1] = w * k; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function w1spLathe(prof, n = 8) { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), n); const uv = g.attributes.uv, rmax = Math.max(...prof.map(p => p[0])); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6.283 * rmax, uv.getY(i) * 2); return g; }
const w1spM = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
function w1spNew() { return { bins: { stone: [], metal: [], leaf: [], glow: [], seam: [], seam2: [] }, anim: [] }; }
function w1spAdd(P, bin, geo, tint, m) { P.bins[bin].push(w1spFin(geo, tint || W1SPC[bin] || [1, 1, 1], m)); return P; }
// ---- THE PARTS
const W1SPK = {
  // SKIN TILE: one stepped voxel tile of the ball's skin (3.2 m, chamfered, a 0.12 m groove round it); variants: plain / cracked (split in two, offset) / vent (a metal grille)
  tile(P, o) { const v = o.v || 'plain', s = 3.1, h = .6;
    if (v === 'cracked') { w1spAdd(P, 'stone', w1spBox(s * .55, h, s, .1), W1SPC.stone, w1spM(-s * .22, 0, 0)); w1spAdd(P, 'stone', w1spBox(s * .42, h - .12, s, .1), W1SPC.stoneD, w1spM(s * .28, 0, 0)); }
    else w1spAdd(P, 'stone', w1spBox(s, h, s, .12), v === 'vent' ? W1SPC.stoneD : W1SPC.stone);
    if (v === 'vent') { w1spAdd(P, 'metal', w1spBox(1.6, .14, 1.2, .04), W1SPC.metalD, w1spM(0, h - .06, 0)); for (let k = 0; k < 4; k++) w1spAdd(P, 'metal', w1spBox(1.4, .1, .12, .03), W1SPC.metal, w1spM(0, h + .06, -.42 + k * .28)); w1spAdd(P, 'glow', w1spBox(1.3, .02, 1, .005), W1SPC.cyanD, w1spM(0, h + .02, 0)); } },
  // OUTCROP: a stepped voxel rock (three tiers, each chamfered, turned a quarter) -- the ball's silhouette breaks
  outcrop(P, o) { const R = w1spRng(o.seed || 3); let y = 0; for (const [w, h] of [[3.2, 1.1], [2.2, .9], [1.3, .7]]) { const ox = (R() - .5) * .5, oz = (R() - .5) * .5; w1spAdd(P, 'stone', w1spBox(w, h, w * (.8 + R() * .3), .12), R() < .5 ? W1SPC.stone : W1SPC.stoneD, w1spM(ox, y, oz, 0, (R() < .5 ? 0 : Math.PI / 2))); y += h; } },
  // SEAM: a circuit line set in a metal channel -- straight 4 m, a corner, a junction hub (an octagonal cap with a lit cross); the lit core pulses (the seam texture travels)
  seam(P, o) { const v = o.v || 'straight', L = 4;
    const run = (x0, z0, len, ax) => { const m = ax === 'x' ? w1spM(x0 + len / 2, 0, z0, 0, Math.PI / 2) : w1spM(x0, 0, z0 + len / 2); for (const s of [-1, 1]) w1spAdd(P, 'metal', w1spBox(.14, .16, len, .04), W1SPC.metal, m.clone().multiply(w1spM(s * .2, 0, 0)));
      w1spAdd(P, 'metal', w1spBox(.5, .05, len, .02), W1SPC.metalD, m); const core = w1spBox(.22, .1, len, .03); w1spAdd(P, 'seam', core, W1SPC.cyan, m); };
    if (v === 'straight') run(0, -L / 2, L, 'z'); else if (v === 'corner') { run(0, -L / 2, L / 2, 'z'); run(0, 0, L / 2, 'x'); }
    else { run(0, -L / 2, L, 'z'); run(0, 0, L / 2, 'x'); run(-L / 2, 0, L / 2, 'x');
      w1spAdd(P, 'metal', w1spLathe([[0, .02], [.62, .02], [.7, .12], [.62, .24], [0, .24]], 8), W1SPC.metal); w1spAdd(P, 'seam', w1spLathe([[0, .245], [.38, .245], [.3, .28], [0, .28]], 8), W1SPC.cyan); } },
  // DOCKING PORT: an octagonal collar (stepped, metal), a recessed faceted LENS (dark glass) under an IRIS of six petals (they open + close), a lit rim ring
  //   round the lens and lit slots between the collar steps. The lens never glows as a disc: the light is its rim + the iris gaps.
  port(P, o) { const R = o.r || 3;
    w1spAdd(P, 'stone', w1spLathe([[R + .9, 0], [R + .9, .5], [R + .55, .8], [R + .2, .8], [R + .2, 1.2], [R - .1, 1.35], [R - .45, 1.35], [R - .55, .9]], 8), W1SPC.stoneD);
    w1spAdd(P, 'metal', w1spLathe([[R - .5, .9], [R - .5, 1.05], [R - .25, 1.15], [R - .6, 1.1], [R - .9, .7], [R - .9, .4]], 8), W1SPC.metal);
    w1spAdd(P, 'glow', w1spLathe([[R - .62, 1.1], [R - .5, 1.2], [R - .74, 1.17]], 16), W1SPC.cyan);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; w1spAdd(P, 'glow', w1spBox(.1, .05, R - 1.2, .01), W1SPC.cyanD, w1spM(Math.cos(a) * (R - .8) / 2, .62, Math.sin(a) * (R - .8) / 2, 0, -a + Math.PI / 2)); }
    w1spAdd(P, 'glow', w1spLathe([[.55, .64], [.62, .68], [.5, .7]], 12), W1SPC.cyan);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + Math.PI / 8; w1spAdd(P, 'glow', w1spBox(.5, .06, .12, .02), W1SPC.cyanD, w1spM(Math.cos(a) * (R + .38), .81, Math.sin(a) * (R + .38), 0, -a)); }
    const lens = new THREE.SphereGeometry(R - .8, 8, 3, 0, 6.283, 0, Math.PI / 2); lens.scale(1, .3, 1); lens.translate(0, .35, 0); P.lens = w1spFin(lens, [.28, 1.15, 1.45]);   /* dim: the lens is never a bright disc -- its light shows through the iris star */
    const pg = w1spBox(R * .62, .08, R * .9, .03); pg.translate(0, 0, R * .45); const petal = w1spFin(pg, [1.25, 1.22, 1.35]);
    P.anim.push({ kind: 'iris', geo: petal, bin: 'metal', n: 6, y: .98, R, tick: (t, i, m, st) => { const open = st.litK * .62, a = i / 6 * 6.283; m.compose(new THREE.Vector3(Math.cos(a) * open * R * .55, .98 + i * .004, Math.sin(a) * open * R * .55), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a + Math.PI / 2 + .55, 0)), new THREE.Vector3(1, 1, 1)); } }); },
  // THE POWER NODE: an octagonal plinth (stone, metal trim, lit slots), four CLAWS that fold up round a faceted CRYSTAL when dark and fold open when lit;
  //   lit, the crystal rises and spins and a halo ring clicks out. On the sheet it cycles dark <-> lit.
  node(P, o) { w1spAdd(P, 'stone', w1spLathe([[2.2, 0], [2.2, .5], [1.9, .7], [1.9, 1.1], [1.6, 1.3], [0, 1.3]], 8), W1SPC.stone); w1spAdd(P, 'metal', w1spLathe([[1.95, .72], [2.02, .8], [2.02, 1.02], [1.95, 1.08]], 8), W1SPC.metal);
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; w1spAdd(P, 'glow', w1spBox(.12, .26, .5, .02), W1SPC.pinkD, w1spM(Math.cos(a) * 2.03, .78, Math.sin(a) * 2.03, 0, -a)); }
    const cg = new THREE.OctahedronGeometry(1, 0); cg.scale(.5, 1.5, .5); P.crystal = w1spFin(cg, [2.3, .75, 1.9]);
    const claw = new THREE.Shape(); claw.moveTo(0, 0); claw.lineTo(.45, 0); claw.lineTo(.55, 1.2); claw.lineTo(.3, 2.4); claw.lineTo(0, 2.2); claw.lineTo(.18, 1.1); claw.closePath();
    const cl = new THREE.ExtrudeGeometry(claw, { depth: .3, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 1 }); cl.translate(0, 0, -.15); const clG = w1spFin(cl, W1SPC.metal);
    P.anim.push({ kind: 'claw', geo: clG, bin: 'metal', n: 4, tick: (t, i, m, st) => { const k = st.litK, a = i / 4 * 6.283, open = -.15 + k * 1.25;
      m.compose(new THREE.Vector3(Math.cos(a) * 1.05, 1.3, Math.sin(a) * 1.05), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -open))), new THREE.Vector3(1, 1, 1)); } });
    const halo = new THREE.TorusGeometry(1.5, .07, 4, 32); halo.rotateX(Math.PI / 2); P.halo = w1spFin(halo, W1SPC.pink); },
  // SMALL BUILDINGS (voxel stone, never a bare box): a HOUSE (chamfered block, two lit window bays a face in metal frames, a door, a parapet, a roof unit
  //   with a fan grille, a pink neon strip on the top edge) and a TOWER (stacked window rows, a setback, an antenna mast with a lit tip)
  house(P, o) { const w = o.w || 5, d = o.d || 4.4, h = o.h || 4.2; w1spAdd(P, 'stone', w1spBox(w, h, d, .16), W1SPC.stone);
    const win = (x, y, z, ry) => { const m = w1spM(x, y, z, 0, ry); w1spAdd(P, 'metal', w1spB(1.05, 1.15, .14, .03, o.lo), W1SPC.metalD, m); w1spAdd(P, 'glow', w1spB(.85, .95, .06, .01, o.lo), (x + y + z) % 2 > 1 ? W1SPC.cyan : W1SPC.pink, m.clone().multiply(w1spM(0, .1, .06))); if (!o.lo) w1spAdd(P, 'metal', w1spBox(.06, .95, .08, .01), W1SPC.metal, m.clone().multiply(w1spM(0, .1, .1))); };
    for (const [sx, sz, ry, L] of [[0, 1, 0, w], [0, -1, Math.PI, w], [1, 0, Math.PI / 2, d], [-1, 0, -Math.PI / 2, d]]) { const n = Math.max(1, Math.floor((L - 1) / 2)); for (let r = 0; r < Math.max(1, Math.floor((h - .8) / 2.1)); r++) for (let i = 0; i < n; i++) { if (sz === 1 && r === 0 && i === 0) continue; const u = (i - (n - 1) / 2) * 2;
        win(sx ? sx * (w / 2 + .02) : u, 1.2 + r * 2.1, sz ? sz * (d / 2 + .02) : u, ry); } }
    { const m = w1spM(-(Math.max(1, Math.floor((w - 1) / 2)) - 1), 0, d / 2 + .03); w1spAdd(P, 'metal', w1spBox(1.1, 2.1, .16, .04), W1SPC.metalD, m); w1spAdd(P, 'glow', w1spBox(.9, .08, .05, .01), W1SPC.cyan, m.clone().multiply(w1spM(0, 2.0, .08))); }
    for (const [x, z, L, ry] of [[0, d / 2 - .15, w, 0], [0, -d / 2 + .15, w, 0], [w / 2 - .15, 0, d - .6, Math.PI / 2], [-w / 2 + .15, 0, d - .6, Math.PI / 2]]) w1spAdd(P, 'stone', w1spBox(L, .45, .3, .07), W1SPC.stoneD, w1spM(x, h, z, 0, ry));
    w1spAdd(P, 'seam', w1spBox(w + .04, .09, .06, .01), W1SPC.pink, w1spM(0, h - .25, d / 2 + .05)); w1spAdd(P, 'seam', w1spBox(w + .04, .09, .06, .01), W1SPC.pink, w1spM(0, h - .25, -d / 2 - .05));
    w1spAdd(P, 'metal', w1spBox(1.4, .8, 1.1, .08), W1SPC.metal, w1spM(w * .18, h, -d * .12)); w1spAdd(P, 'metal', w1spLathe([[.38, .8], [.42, .86], [.38, .9], [0, .9]], 8), W1SPC.metalD, w1spM(w * .18, h, -d * .12)); },
  tower(P, o) { const w = o.w || 3.6, h = o.h || 8; w1spAdd(P, 'stone', w1spBox(w, h, w, .16), W1SPC.stone); w1spAdd(P, 'stone', w1spBox(w * .7, 2.2, w * .7, .14), W1SPC.stoneD, w1spM(0, h, 0));
    for (let r = 0; r < Math.floor((h - 1) / 1.8); r++) for (const [sx, sz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) { const m = w1spM(sx * (w / 2 + .02), 1.1 + r * 1.8, sz * (w / 2 + .02), 0, ry);
      w1spAdd(P, 'metal', w1spB(w * .62, .9, .12, .03, o.lo), W1SPC.metalD, m); w1spAdd(P, 'glow', w1spB(w * .5, .7, .05, .01, o.lo), r % 3 === 1 ? W1SPC.pink : W1SPC.cyan, m.clone().multiply(w1spM(0, .1, .05))); }
    w1spAdd(P, 'seam', w1spBox(.08, h - .6, .08, .01), W1SPC.cyan, w1spM(w / 2 + .03, .3, w / 2 + .03)); w1spAdd(P, 'seam', w1spBox(.08, h - .6, .08, .01), W1SPC.cyan, w1spM(-w / 2 - .03, .3, -w / 2 - .03));
    w1spAdd(P, 'metal', new THREE.CylinderGeometry(.06, .1, 3, 6).translate(0, h + 2.2 + 1.5, 0), W1SPC.metal); w1spAdd(P, 'metal', w1spBox(.8, .1, .1, .03), W1SPC.metal, w1spM(0, h + 3.6, 0)); w1spAdd(P, 'glow', new THREE.OctahedronGeometry(.16, 0).translate(0, h + 5.25, 0), W1SPC.pink); },
  // GREENERY: a voxel TREE (a chamfered trunk, three stepped leaf blocks), a BUSH, a GRASS tuft cluster (thin leaf blades), a hanging VINE (leaf cubes down a wall)
  tree(P, o) { const R = w1spRng(o.seed || 9), s = o.s || 1; w1spAdd(P, 'stone', w1spBox(.5 * s, 2.4 * s, .5 * s, .08), W1SPC.bark); w1spAdd(P, 'stone', w1spBox(.9 * s, .3 * s, .9 * s, .1), W1SPC.bark, w1spM(0, 0, 0));
    let y = 2 * s; for (const [w, h] of [[2.6, 1.3], [1.9, 1.1], [1.1, .8]]) { const ox = (R() - .5) * .4 * s, oz = (R() - .5) * .4 * s; w1spAdd(P, 'leaf', w1spBox(w * s, h * s, w * s * (.85 + R() * .3), .2 * s), R() < .5 ? W1SPC.leaf : W1SPC.leaf2, w1spM(ox, y, oz, 0, R() * .6)); y += h * s * .85; } },
  bush(P, o) { const R = w1spRng(o.seed || 4); w1spAdd(P, 'leaf', w1spBox(1.6, .8, 1.3, .2), W1SPC.leaf); w1spAdd(P, 'leaf', w1spBox(1, .6, .9, .18), W1SPC.leaf2, w1spM(.25, .6, -.1, 0, .4)); },
  grass(P, o) { const R = w1spRng(o.seed || 6); for (let k = 0; k < 9; k++) { const a = R() * 6.283, r = R() * .7; w1spAdd(P, 'leaf', w1spBox(.08, .35 + R() * .45, .22, .02), R() < .5 ? W1SPC.leaf : W1SPC.leaf2, w1spM(Math.cos(a) * r, 0, Math.sin(a) * r, (R() - .5) * .5, a, (R() - .5) * .5)); } },
  vine(P, o) { const R = w1spRng(o.seed || 8); let y = 0, x = 0; for (let k = 0; k < 7; k++) { x += (R() - .5) * .3; const s = .35 + R() * .25; w1spAdd(P, 'leaf', w1spBox(s, s, s * .6, .06), R() < .5 ? W1SPC.leaf : W1SPC.leaf2, w1spM(x, -y - s, 0, 0, R())); y += s * .9; } },
  // UNDERSIDE: a TURRET POD (a domed metal mount, a yoke + twin barrels with lit cyan muzzles; its head sweeps -- the construct's colour) and a DRONE DOCK
  //   (a ring cradle on struts) with a small DRONE that circles it
  turret(P, o) { w1spAdd(P, 'metal', w1spLathe([[1.4, 0], [1.4, .25], [1.1, .5], [.6, .8], [0, .85]], 8), W1SPC.metalD); w1spAdd(P, 'glow', w1spLathe([[1.2, .42], [1.24, .46], [1.12, .5]], 16), W1SPC.cyanD);
    const head = []; head.push(w1spFin(w1spBox(1.2, .7, 1, .12), W1SPC.metal)); for (const s of [-1, 1]) { head.push(w1spFin(new THREE.CylinderGeometry(.1, .12, 1.4, 6), W1SPC.metalD, w1spM(s * .3, .35, .9, Math.PI / 2))); head.push(w1spFin(new THREE.CylinderGeometry(.18, .15, .2, 6), W1SPC.cyan, w1spM(s * .3, .35, 1.62, Math.PI / 2))); }
    head.push(w1spFin(w1spBox(.8, .1, .05, .01), W1SPC.cyan, w1spM(0, .45, .51)));
    P.anim.push({ kind: 'turretHead', geo: mergeGeometries(head), bin: 'metal', n: 1, tick: (t, i, m) => m.compose(new THREE.Vector3(0, .85, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(t * .5) * 1.1, 0)), new THREE.Vector3(1, 1, 1)) }); },
  dock(P, o) { for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283; w1spAdd(P, 'metal', w1spBox(.2, 1.6, .2, .05), W1SPC.metalD, w1spM(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1)); }
    w1spAdd(P, 'metal', w1spLathe([[1.35, 1.6], [1.45, 1.7], [1.35, 1.8], [1.1, 1.8], [1.0, 1.7], [1.1, 1.6]], 8), W1SPC.metal); w1spAdd(P, 'glow', w1spLathe([[1.15, 1.81], [1.3, 1.81], [1.22, 1.84]], 16), W1SPC.cyan);
    const body = [w1spFin(new THREE.OctahedronGeometry(.4, 0).scale(1, .55, 1), W1SPC.metal)]; for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + .785; body.push(w1spFin(w1spBox(.7, .06, .08, .02), W1SPC.metalD, w1spM(Math.cos(a) * .35, 0, Math.sin(a) * .35, 0, -a))); body.push(w1spFin(new THREE.CylinderGeometry(.18, .18, .03, 8), W1SPC.metalD, w1spM(Math.cos(a) * .7, .05, Math.sin(a) * .7))); }
    body.push(w1spFin(new THREE.OctahedronGeometry(.11, 0), W1SPC.cyan, w1spM(0, -.2, .25)));
    P.anim.push({ kind: 'drone', geo: mergeGeometries(body), bin: 'metal', n: 1, tick: (t, i, m) => { const a = t * .8; m.compose(new THREE.Vector3(Math.cos(a) * 2.6, 2.6 + Math.sin(t * 2.1) * .25, Math.sin(a) * 2.6), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, .25)), new THREE.Vector3(1, 1, 1)); } }); },
  // GEAR POD: a toothed COG (12 teeth, chamfered, teal-tinted metal) turning on an axle in a forked cradle; a lit hub ring (the machine is alive)
  gear(P, o) { const R0 = o.r || 1.6, T = 12, sh = new THREE.Shape(); for (let k = 0; k < T * 4; k++) { const a = k / (T * 4) * 6.283, r = (k % 4 === 1 || k % 4 === 2) ? R0 + .35 : R0; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const hole = new THREE.Path(); hole.absarc(0, 0, .45, 0, 6.283, true); sh.holes.push(hole);
    const cog = new THREE.ExtrudeGeometry(sh, { depth: .4, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 1, curveSegments: 6 }); cog.translate(0, 0, -.2);
    const hub = w1spFin(w1spLathe([[.45, -.3], [.6, -.25], [.6, .25], [.45, .3]], 8), [.45, 1.9, 1.8], w1spM(0, 0, 0, Math.PI / 2));
    P.anim.push({ kind: 'cog', geo: mergeGeometries([w1spFin(cog, [.55, 1.05, 1.05]), hub]), bin: 'metal', n: 1, tick: (t, i, m) => m.compose(new THREE.Vector3(0, R0 + .9, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, t * .7)), new THREE.Vector3(1, 1, 1)) });
    for (const s of [-1, 1]) w1spAdd(P, 'metal', w1spBox(.3, R0 + 1.1, .9, .06), W1SPC.metalD, w1spM(0, 0, s * .55));
    w1spAdd(P, 'metal', new THREE.CylinderGeometry(.22, .22, 1.5, 8).rotateX(Math.PI / 2).translate(0, R0 + .9, 0), W1SPC.metal); w1spAdd(P, 'stone', w1spBox(2.2, .4, 1.8, .1), W1SPC.stoneD);
    w1spAdd(P, 'glow', w1spBox(1.8, .05, .08, .01), W1SPC.cyanD, w1spM(0, .41, .8)); w1spAdd(P, 'glow', w1spBox(1.8, .05, .08, .01), W1SPC.cyanD, w1spM(0, .41, -.8)); },
  // THE LAUNCHER SOCKET: a low hex collar flush with the ground, a metal ring + six lit chevrons pointing out (piece 4's launcher stands in it)
  socket(P, o) { w1spAdd(P, 'stone', w1spLathe([[3.6, 0], [3.6, .25], [3.3, .4], [3.15, .4], [3.15, .3]], 6), W1SPC.stoneD); w1spAdd(P, 'metal', w1spLathe([[3.15, .3], [3.15, .42], [2.9, .45], [2.9, .3]], 6), W1SPC.metal);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + Math.PI / 6; w1spAdd(P, 'glow', w1spBox(.5, .05, .14, .02), W1SPC.pink, w1spM(Math.cos(a) * 3.35, .4, Math.sin(a) * 3.35, 0, -a)); } },
  // THE FAR LOD: the whole ball in 2 draws -- a faceted stone ball + its seam ring (what she sees from the slab / the cube)
  lod(P, o) { const R = o.R || 4; const g = w1spPlanarUV(new THREE.IcosahedronGeometry(R, 2), 2);
    w1spAdd(P, 'stone', g, W1SPC.stone, w1spM(0, R, 0)); const ring = new THREE.TorusGeometry(R * 1.01, R * .02, 3, 48); w1spAdd(P, 'seam', ring, W1SPC.cyan, w1spM(0, R, 0, .4, 0, .3)); } };
function w1spPart(kind, o = {}) { const P = w1spNew(); P.kind = kind; W1SPK[kind](P, o); return P; }
// ---- a part (or a sub-assembly: many parts already placed) -> a Group: one merged mesh per family + one InstancedMesh per mover kind. Returns { g, stat, tick }
function w1spMesh(P, o = {}) { const M = w1spMats(), g = new THREE.Group(), stat = { draws: 0, tris: 0, meshes: [] }, movers = [];
  for (const k of Object.keys(P.bins)) { const L = P.bins[k]; if (!L.length) continue; const geo = mergeGeometries(L); geo.computeBoundingSphere(); const me = new THREE.Mesh(geo, M[k]); me.castShadow = !/glow|seam/.test(k); me.receiveShadow = k === 'stone'; me.name = 'w1sp ' + (P.kind || '') + ' ' + k; g.add(me); stat.draws++; stat.tris += geo.attributes.position.count / 3; }
  for (const A of P.anim) { const im = new THREE.InstancedMesh(A.geo, M[A.bin], A.n); im.castShadow = true; im.frustumCulled = false; im.name = 'w1sp ' + A.kind; g.add(im); movers.push({ A, im, m: new THREE.Matrix4() }); stat.draws++; stat.tris += A.geo.attributes.position.count / 3 * A.n; }
  const st = { litK: 0, lit: false };
  if (P.crystal) { st.crys = new THREE.Mesh(P.crystal, M.glow); st.crysOff = new THREE.MeshStandardMaterial({ color: 0x1a1724, roughness: .3, metalness: .6, map: M.metal.map, vertexColors: true }); st.crys.material = st.crysOff; st.crys.position.y = 2.4; g.add(st.crys); stat.draws++; stat.tris += 8;
    st.halo = new THREE.Mesh(P.halo, M.glow); st.halo.visible = false; g.add(st.halo); stat.draws++; stat.tris += P.halo.attributes.position.count / 3; }
  if (P.lens) { st.lensM = new THREE.Mesh(P.lens, st.lensOff = new THREE.MeshStandardMaterial({ color: 0x14121c, roughness: .25, metalness: .7, map: M.metal.map, vertexColors: true })); g.add(st.lensM); stat.draws++; stat.tris += P.lens.attributes.position.count / 3; }
  const tick = (t, dt) => { if (W1SP.force != null) st.lit = W1SP.force; else if (o.cycle && (P.crystal || P.lens)) { const ph = (t % 8) / 8; st.lit = ph > .3 && ph < .85; }   /* W1SP.force: the frames pin dark / lit */
    if (st.lensM) st.lensM.material = st.litK > .5 ? M.glow : st.lensOff;
    st.litK += ((st.lit ? 1 : 0) - st.litK) * (1 - Math.exp(-3 * dt));
    if (st.crys) { const k = st.litK; st.crys.material = k > .5 ? M.glow : st.crysOff; st.crys.position.y = 2.4 + k * 1.1 + Math.sin(t * 2) * .08 * k; st.crys.rotation.y = t * (.3 + k * 1.8);
      st.halo.visible = k > .55; st.halo.position.y = 2.4 + k * 1.6; st.halo.rotation.y = -t * 1.2; st.halo.scale.setScalar(.6 + k * .4); }
    for (const V of movers) { for (let i = 0; i < V.A.n; i++) { V.A.tick(t, i, V.m, st); V.im.setMatrixAt(i, V.m); } V.im.instanceMatrix.needsUpdate = true; } };
  stat.tris = Math.round(stat.tris); return { g, stat, tick, st }; }
// the SEAMS pulse: one texture offset for every seam in the game (no shader of its own)
function w1spTick(dt) { W1SP.t += dt; if (typeof w1ssTick === 'function') w1ssTick(dt); if (W1SP.tex) W1SP.tex.seam.offset.x = -W1SP.t * .25; if (W1SP.sheet) for (const S of W1SP.sheet.items) S.tick(W1SP.t, dt); }
// ---- THE PARTS SHEET: ?sb=w1sphere&sheet=1 -- every part on a shelf (a clean deck 400 m up), the iris / node / turret / drone animating, the seams pulsing
const W1SP_SHELF = [['tile', { v: 'plain' }], ['tile', { v: 'cracked' }], ['tile', { v: 'vent' }], ['outcrop', {}], ['seam', { v: 'straight' }], ['seam', { v: 'corner' }], ['seam', { v: 'junction' }],
  ['port', {}], ['node', {}], ['house', {}], ['tower', {}], ['tree', {}], ['bush', {}], ['grass', {}], ['vine', {}], ['turret', {}], ['dock', {}], ['gear', {}], ['socket', {}], ['lod', {}]];
function w1spSheet(at) { const M = w1spMats(), items = [], c0 = typeof CPROG !== 'undefined' ? CPROG.n : 0, p0 = renderer.info.programs ? renderer.info.programs.length : 0, root = new THREE.Group(); root.position.copy(at); scene.add(root);
  const dg = w1spBox(9, .6, W1SP_SHELF.length * 9 + 8, .2); const D = w1spNew(); w1spAdd(D, 'metal', dg, W1SPC.metalD, w1spM(0, -.6, 0)); const dm = w1spMesh(D); root.add(dm.g);
  STATIC.push({ min: at.clone().add(new THREE.Vector3(-4.5, -.6, -(W1SP_SHELF.length * 9 + 8) / 2)), max: at.clone().add(new THREE.Vector3(4.5, 0, (W1SP_SHELF.length * 9 + 8) / 2)), m: null });
  W1SP_SHELF.forEach(([k, o], i) => { const P = w1spPart(k, o), S = w1spMesh(P, { cycle: true }); S.g.position.set(0, k === 'vine' ? 3.2 : 0, -(W1SP_SHELF.length * 9) / 2 + i * 9); if (k === 'node') S.st.lit = false; root.add(S.g); S.kind = k + (o.v ? ':' + o.v : ''); S.z = S.g.position.z; items.push(S); });
  try { warmObj(root); } catch (e) {}
  W1SP.sheet = { root, items, at: at.clone(), progIn: (typeof CPROG !== 'undefined' ? CPROG.n : 0) - c0, progLive: (renderer.info.programs ? renderer.info.programs.length : 0) - p0 };
  return W1SP.sheet; }
function w1spSheetStat() { const S = W1SP.sheet; if (!S) return null; return { items: S.items.map(I => ({ part: I.kind, draws: I.stat.draws, tris: I.stat.tris })), progIn: S.progIn, progLive: S.progLive,
  total: S.items.reduce((a, I) => ({ draws: a.draws + I.stat.draws, tris: a.tris + I.stat.tris }), { draws: 0, tris: 0 }) }; }
setTimeout(() => { if (window.JAX) window.JAX.w1sp = { W1SP, part: w1spPart, mesh: w1spMesh, sheet: w1spSheet, stat: w1spSheetStat, paint: w1spPaint }; }, 0);
