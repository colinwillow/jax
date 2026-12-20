// ================================================================ WORLD 1 KIT #1: THE SLAB + STREET KIT, `W1SK` (docs/WORLD1_KIT.md; Colin, Dec 19: "we're building Legos").
// PARTS (the bottom of the hierarchy), each a pure builder: w1skPart(id, { lod }) -> { id, geos: { family: [BufferGeometry, ...] }, size: [w, h, d], sockets, anim }
// in the part's own frame (origin = its footprint centre at its top surface unless noted, +Y up, +Z along it). Families = ONE shared material each, so a
// sub-assembly / a sector cell merges every part per family = one draw per family:
//   stone   purple voxel-stone (pavers, kerbs, the slab edge blocks, the underside tiers) -- a painted canvas texture, 2 m a tile, tinted by vertex colour
//   asphalt the road (8 m a tile: dark asphalt, patches, cracks) + its PAINT band (lane dashes, the crosswalk bars map into the texture's top white band)
//   metal   dark metal (grates, manholes, struts, light housings, thruster shells) -- 1 m a tile, panel lines + rivets
//   neon    the self-lit strips (lane edge lines, the edge-block inset lines, the underside light panels): unlit, vertex coloured (cyan / pink), a moving CHASE
//   glow    the thruster plumes: crossed planes with a soft gradient, additive (no balls, no discs)
// MOTION (composed, not sprayed): the lane lines' chase runs along the street, the underside panels breathe on a slow offset beat, the thrusters' plumes
// pulse + flicker. NIGHT: the neon + plumes carry it (TIME.mode NIGHT). The Jobs rule: the slab's UNDERSIDE is a finished thing (tiers, struts, lights, thrusters).
// UVs are BOX-PROJECTED from each part's real size (the texture's metres per tile), so parts tile seamlessly when snapped on the 2 m grid.
// SANDBOX ?sb=w1street (DEV PLACES: W1 STREET KIT): every part on a SHELF in the void (World 1's space look), day / night (perf MISC rows), each part's
// draws / tris in JAX.w1sk.sheet(). Frames: node tools/w1stshot.mjs.
const W1SK = { sb: /[?&]sb=w1street\b/.test(location.search), M: null, tex: {}, built: false, sheet: [], t: 0, night: false, err: 0,
  O: [0, 0, 2600] /* the sheet's spot: out in the void, away from the hub at the origin */, ids: ['road', 'laneDash', 'laneNeon', 'crossBar', 'paver', 'kerb', 'kerbCorner', 'grate', 'manhole', 'edgeBlock', 'edgeCap', 'underTier', 'strut', 'underLight', 'thruster'] };
// ---- the painted textures (canvas, seeded: the same every load)
function w1skRng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function w1skCanvas(N, paint) { const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); paint(x, N); const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function w1skTex() { if (W1SK.tex.stone) return W1SK.tex;
  const speck = (x, N, r, n, cols, a) => { for (let i = 0; i < n; i++) { x.globalAlpha = a * (.4 + .6 * r()); x.fillStyle = cols[(r() * cols.length) | 0]; const s = 1 + r() * 3; x.fillRect(r() * N, r() * N, s, s); } x.globalAlpha = 1; };
  /* STONE: 2 x 2 pavers of 1 m (each one tone off the next), bevelled grout, chips, a lighter worn top edge -- painted, not noise */
  W1SK.tex.stone = w1skCanvas(512, (x, N) => { const r = w1skRng(7), h = N / 2;
    x.fillStyle = '#2a2433'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = .88 + r() * .2, c = [Math.round(150 * v), Math.round(132 * v), Math.round(178 * v)];   /* the reference's lighter lilac stone */
      const g = x.createLinearGradient(i * h, j * h, i * h + h, j * h + h); g.addColorStop(0, `rgb(${c[0] + 14},${c[1] + 12},${c[2] + 16})`); g.addColorStop(1, `rgb(${c[0] - 12},${c[1] - 12},${c[2] - 10})`);
      x.fillStyle = g; x.fillRect(i * h + 6, j * h + 6, h - 12, h - 12);
      x.strokeStyle = 'rgba(255,240,255,.16)'; x.lineWidth = 3; x.beginPath(); x.moveTo(i * h + 8, j * h + h - 8); x.lineTo(i * h + 8, j * h + 8); x.lineTo(i * h + h - 8, j * h + 8); x.stroke();   /* the lit top-left bevel */
      x.strokeStyle = 'rgba(10,6,16,.45)'; x.beginPath(); x.moveTo(i * h + h - 8, j * h + 8); x.lineTo(i * h + h - 8, j * h + h - 8); x.lineTo(i * h + 8, j * h + h - 8); x.stroke();
      for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(20,12,30,.35)'; x.beginPath(); const cx = i * h + 20 + r() * (h - 40), cy = j * h + 20 + r() * (h - 40); x.arc(cx, cy, 2 + r() * 5, 0, 6.3); x.fill(); } }   /* chips */
    speck(x, N, r, 2600, ['#8a7aa6', '#4a3d5c', '#a99cc4'], .25);
    x.strokeStyle = 'rgba(15,8,22,.5)'; x.lineWidth = 1.5; for (let k = 0; k < 5; k++) { x.beginPath(); let px = r() * N, py = r() * N; x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (r() - .5) * 40; py += (r() - .5) * 40; x.lineTo(px, py); } x.stroke(); } });   /* hairline cracks */
  /* ASPHALT: dark blue-violet, aggregate speckle, two patched squares, a crack, oil -- and the PAINT BAND (the top 1/16: worn white) */
  W1SK.tex.asphalt = w1skCanvas(512, (x, N) => { const r = w1skRng(11);
    x.fillStyle = '#2c2838'; x.fillRect(0, 0, N, N); speck(x, N, r, 9000, ['#3c374a', '#1a1722', '#4a4458', '#332e3f'], .7);   /* (lifted off the display shelf's value) */
    for (let k = 0; k < 2; k++) { x.fillStyle = 'rgba(40,36,52,.55)'; const w = 60 + r() * 90; x.fillRect(r() * (N - w), 60 + r() * (N - w - 60), w, w * (.6 + r() * .5)); }
    x.fillStyle = 'rgba(6,4,10,.35)'; x.beginPath(); x.ellipse(N * .7, N * .6, 50, 24, .4, 0, 6.3); x.fill();
    x.strokeStyle = 'rgba(4,3,8,.8)'; x.lineWidth = 2; x.beginPath(); let px = 0, py = N * .45; x.moveTo(px, py); while (px < N) { px += 20 + r() * 30; py += (r() - .5) * 26; x.lineTo(px, py); } x.stroke();
    const b = N / 16; x.fillStyle = '#f6f4ff'; x.fillRect(0, 0, N, b); x.globalAlpha = .5; speck(x, N, r, 0, [], 0); for (let i = 0; i < 900; i++) { x.fillStyle = r() < .5 ? '#9a96a8' : '#f4f0ff'; x.fillRect(r() * N, r() * b, 2, 2); } x.globalAlpha = 1; });
  /* METAL: gunmetal panels with seams, rivets and a few scuffs */
  W1SK.tex.metal = w1skCanvas(256, (x, N) => { const r = w1skRng(5);
    x.fillStyle = '#2b2a33'; x.fillRect(0, 0, N, N); const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.strokeStyle = 'rgba(8,8,12,.9)'; x.lineWidth = 2; x.strokeRect(1, 1, N - 2, N - 2); x.beginPath(); x.moveTo(N / 2, 0); x.lineTo(N / 2, N); x.stroke();
    x.fillStyle = '#5d5b6a'; for (const [a, b] of [[8, 8], [N - 8, 8], [8, N - 8], [N - 8, N - 8], [N / 2 - 8, N / 2], [N / 2 + 8, N / 2]]) { x.beginPath(); x.arc(a, b, 2.4, 0, 6.3); x.fill(); }
    for (let k = 0; k < 30; k++) { x.strokeStyle = 'rgba(200,200,220,.06)'; x.beginPath(); const a = r() * N, b = r() * N; x.moveTo(a, b); x.lineTo(a + (r() - .5) * 30, b + (r() - .5) * 6); x.stroke(); } });
  /* NEON chase: a soft bright run on a dimmer base (scrolled along u) */
  W1SK.tex.chase = w1skCanvas(128, (x, N) => { const g = x.createLinearGradient(0, 0, N, 0); g.addColorStop(0, '#5a5a5a'); g.addColorStop(.42, '#6a6a6a'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.6, '#8a8a8a'); g.addColorStop(1, '#5a5a5a'); x.fillStyle = g; x.fillRect(0, 0, N, N); });
  /* GLOW: a plume gradient (bright at the nozzle v 0 -> nothing at v 1, soft at the sides) */
  W1SK.tex.glow = w1skCanvas(128, (x, N) => { const g = x.createLinearGradient(0, 0, 0, N); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, N, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, N, N); });
  W1SK.tex.glow.wrapS = W1SK.tex.glow.wrapT = THREE.ClampToEdgeWrapping; return W1SK.tex; }
function w1skMats() { if (W1SK.M) return W1SK.M; const T = w1skTex();
  W1SK.M = { stone: new THREE.MeshStandardMaterial({ map: T.stone, vertexColors: true, roughness: .88, metalness: .04 }),
    asphalt: new THREE.MeshStandardMaterial({ map: T.asphalt, vertexColors: true, roughness: .93, metalness: .02 }),
    metal: new THREE.MeshStandardMaterial({ map: T.metal, vertexColors: true, roughness: .5, metalness: .55 }),
    neon: new THREE.MeshBasicMaterial({ map: T.chase, vertexColors: true, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ map: T.glow, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }) };
  W1SK.M.neon.map = T.chase.clone(); W1SK.M.neon.map.needsUpdate = true; return W1SK.M; }
// ---- geometry helpers: a CHAMFERED box (real bevels, not a box), box-projected UVs, a vertex tint
const W1SKM = { stone: 2, asphalt: 8, metal: 1 };   /* metres per texture tile */
function w1skBev(w, h, d, b = .04) { b = Math.min(b, w / 3, h / 3, d / 3); const s = new THREE.Shape(), x = w / 2 - b, z = d / 2 - b;
  s.moveTo(-x, -z - 0); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.lineTo(-x, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, steps: 1, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, b, 0); const n = g.toNonIndexed(); g.dispose(); n.computeVertexNormals(); return n; }   /* base at y 0, top at y h */
function w1skUV(g, m, off = [0, 0]) { const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / m + off[0]; uv[i * 2 + 1] = v / m + off[1]; if (m === W1SKM.asphalt) uv[i * 2 + 1] = (uv[i * 2 + 1] - Math.floor(uv[i * 2 + 1] + 1e-4)) * .92 + .005; }   /* asphalt: keep off the paint band (the top 1/16) */
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function w1skTint(g, c) { const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function w1skPlain(g) { if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; } for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; }
/* one finished piece of geometry: shape -> UVs -> tint -> placed */
function w1skG(g, fam, tint, at = [0, 0, 0], rotY = 0, uvOff) { g = w1skPlain(g); if (fam === 'stone' || fam === 'asphalt' || fam === 'metal') w1skUV(g, W1SKM[fam], uvOff); else if (!g.attributes.uv) w1skUV(g, 1);
  w1skTint(g, tint); if (rotY) g.rotateY(rotY); g.translate(at[0], at[1], at[2]); return g; }
/* a strip whose u runs ALONG it (for the neon chase): w long (x), t thick (y), d deep (z) */
function w1skStrip(w, t, d, at, rotY, col, uPerM = .125) { const g = new THREE.BoxGeometry(w, t, d); const n = w1skPlain(g), p = n.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + w / 2) * uPerM; uv[i * 2 + 1] = .5; } n.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); w1skTint(n, col); if (rotY) n.rotateY(rotY); n.translate(...at); return n; }
const W1SKC = { stone: 0xffffff, stoneDk: 0xc2b8dc, stoneLt: 0xffffff, kerb: 0xf0eaff, asphalt: 0xffffff, paint: 0xffffff, metal: 0xb4b2c4, metalDk: 0x7c7a8c, cyan: new THREE.Color(.5, 2.3, 2.9), pink: new THREE.Color(2.6, .55, 1.9),   /* (brighter neon) */ hot: new THREE.Color(2.2, 2.0, 2.4), plumeC: new THREE.Color(.5, 1.4, 2.2) };
// ---- THE PARTS (sizes on the 2 m / 0.5 m grid; from the move table where it matters: a kerb is a step (STEP .55), a sidewalk is 3 m, a lane 3.5 m)
function w1skPart(id, o = {}) { const G = { stone: [], asphalt: [], metal: [], neon: [], glow: [] }, C = W1SKC, lod = o.lod || 0, P = { id, geos: G, size: [2, .2, 2], sockets: {}, anim: [] };
  const add = (fam, g, tint, at, rotY, uvOff) => { G[fam].push(w1skG(g, fam, tint, at, rotY, uvOff)); };
  if (id === 'road') {   /* 8 x 8 m of asphalt, 0.12 m thick, a slight crown */
    add('asphalt', w1skBev(8, .12, 8, .02), C.asphalt, [0, -.12, 0]); P.size = [8, .12, 8]; P.sockets = { n: [0, 0, 4], s: [0, 0, -4], e: [4, 0, 0], w: [-4, 0, 0] }; }
  else if (id === 'laneDash') {   /* a worn white dash, 3 m x .15, a hair proud of the road; uv into the paint band */
    const g = new THREE.BoxGeometry(.15, .01, 3); add('asphalt', g, C.paint, [0, .005, 0], 0); const uv = G.asphalt[0].attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 7) / 7 * .9 + .05, .975); P.size = [.15, .01, 3]; }
  else if (id === 'laneNeon') {   /* the NEON lane edge: a recessed metal channel + the lit strip (8 m, the chase runs along it) */
    add('metal', w1skBev(.34, .05, 8, .015), C.metalDk, [0, -.03, 0]); G.neon.push(w1skStrip(8, .06, .22, [0, .01, 0], Math.PI / 2, C.cyan));   /* (thicker: the reference's lines read from far) */ P.size = [.34, .05, 8]; P.anim.push('chase'); }
  else if (id === 'crossBar') {   /* one crosswalk bar: 3 m x .6 m of paint (a crossing = bars every 1.2 m) */
    const g = new THREE.BoxGeometry(.6, .012, 3); add('asphalt', g, C.paint, [0, .006, 0]); const uv = G.asphalt[0].attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 5) / 5 * .8 + .1, .972); P.size = [.6, .012, 3]; }
  else if (id === 'paver') {   /* a 2 x 2 m sidewalk slab of four 1 m pavers, 0.2 m (the kerb step), bevelled; one paver of four a shade off */
    add('stone', w1skBev(2, .2, 2, .03), C.stone, [0, -.2, 0]); P.size = [2, .2, 2]; P.sockets = { top: [0, 0, 0] }; }
  else if (id === 'kerb') {   /* a 2 m kerb stone: .35 wide, its top .2 over the road + .1 into it, a chamfered road edge, a thin pink reflector stud */
    add('stone', w1skBev(.35, .32, 2, .05), C.kerb, [0, -.32 + .2 - .0, 0]); G.neon.push(w1skStrip(.12, .03, .05, [-.18, .12, .6], 0, C.pink, 1)); G.neon.push(w1skStrip(.12, .03, .05, [-.18, .12, -.6], 0, C.pink, 1));
    P.size = [.35, .32, 2]; }
  else if (id === 'kerbCorner') {   /* a kerb turning 90 deg round a 3 m radius: 6 bevelled stones on the arc */
    const R = 3, n = lod ? 3 : 6; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI / 2, L = 2 * R * Math.sin(Math.PI / 4 / n) + .02; add('stone', w1skBev(.35, .32, L, .05), C.kerb, [Math.sin(a) * R - R, -.12, Math.cos(a) * R - R], a + Math.PI / 2); }   /* each stone along the arc's tangent */
    P.size = [3.4, .32, 3.4]; }
  else if (id === 'grate') {   /* a kerbside drain: a metal frame + 7 slots (the dark between them is the drain mouth) */
    add('metal', w1skBev(1.0, .06, .5, .015), C.metalDk, [0, -.06, 0]); for (let i = 0; i < 7; i++) add('metal', w1skBev(.07, .05, .4, .01), C.metal, [-.39 + i * .13, -.02, 0]); P.size = [1, .06, .5]; }
  else if (id === 'manhole') {   /* a 1.1 m manhole: a ring + a ribbed lid (round: a lid is round), a cyan service light in its rim */
    add('metal', new THREE.CylinderGeometry(.55, .55, .05, lod ? 10 : 20), C.metalDk, [0, -.02, 0]);
    for (let i = 0; i < (lod ? 2 : 4); i++) add('metal', w1skBev(.9 - i * .18, .02, .06, .008), C.metal, [0, .01, -.27 + i * .18]);
    G.neon.push(w1skStrip(.25, .02, .04, [0, .012, .5], 0, C.cyan, 1)); P.size = [1.1, .05, 1.1]; }
  else if (id === 'edgeBlock') {   /* the SLAB EDGE: a 4 m x 3 m face of stone (two courses of blocks, a recessed panel band) with a CYAN neon inset line -- the slab's rim in the reference */
    add('stone', w1skBev(4, 1.4, 1.2, .06), C.stone, [0, -1.4, 0]); add('stone', w1skBev(4, 1.5, 1.0, .06), C.stoneDk, [0, -2.95, -.1], 0, [.5, .25]);
    add('stone', w1skBev(1.6, .9, .1, .03), C.stoneDk, [-1, -2.65, .44]); add('stone', w1skBev(1.6, .9, .1, .03), C.stoneDk, [1, -2.65, .44]);   /* the recessed panels */
    add('metal', w1skBev(4, .16, .14, .02), C.metalDk, [0, -1.58, .55]); G.neon.push(w1skStrip(4, .07, .05, [0, -1.5, .62], 0, C.cyan)); P.size = [4, 3, 1.2]; P.anim.push('chase'); P.sockets = { rim: [0, 0, .6] }; }
  else if (id === 'edgeCap') {   /* the coping on top of the edge: a 4 m bevelled lip standing .25 proud (a rim she sees from the street) */
    add('stone', w1skBev(4, .25, .7, .06), C.stoneLt, [0, 0, .25]); P.size = [4, .25, .7]; }
  else if (id === 'underTier') {   /* the UNDERSIDE: an 8 x 8 m inverted stepped block, three tiers down (the slab is not a slab of nothing) */
    add('stone', w1skBev(8, 2, 8, .08), C.stoneDk, [0, -2, 0]); add('stone', w1skBev(6.4, 2, 6.4, .08), C.stoneDk, [0, -4, 0], 0, [.3, .3]); add('stone', w1skBev(4.4, 1.8, 4.4, .08), C.stoneDk, [0, -5.8, 0], 0, [.6, .1]);
    add('metal', w1skBev(1.6, .4, 1.6, .03), C.metalDk, [0, -6.2, 0]); P.size = [8, 6.2, 8]; P.sockets = { light: [0, -6.2, 0] }; }
  else if (id === 'strut') {   /* a diagonal TRUSS from the slab's belly out to a tier: two box chords + 4 cross braces, 6 m */
    const L = 6, a = .6; for (const s of [-.4, .4]) add('metal', w1skBev(.36, .36, L, .04), C.metal, [s, 0, 0]);   /* (thicker chords: it read as a ladder) */
    for (let i = 0; i < 4; i++) add('metal', w1skBev(.85, .2, .2, .03), C.metalDk, [0, .06, -L / 2 + .8 + i * 1.45]);
    for (const g of G.metal) { g.rotateX(a); g.translate(0, -L / 2 * Math.sin(a) - .3, 0); } P.size = [.9, L * Math.sin(a), L * Math.cos(a)]; }
  else if (id === 'underLight') {   /* a belly LIGHT: a metal housing + a lit panel facing down (pink), two cyan side ticks */
    add('metal', w1skBev(1.4, .3, .8, .04), C.metalDk, [0, -.3, 0]); const g = new THREE.BoxGeometry(1.1, .04, .5); G.neon.push(w1skG(g, 'neon', C.pink, [0, -.32, 0]));
    G.neon.push(w1skStrip(.08, .2, .05, [-.72, -.15, 0], 0, C.cyan, 1)); G.neon.push(w1skStrip(.08, .2, .05, [.72, -.15, 0], 0, C.cyan, 1)); P.size = [1.4, .34, .8]; P.anim.push('breathe'); }
  else if (id === 'thruster') {   /* a THRUSTER under the slab: a lathed nozzle (bell + collar), 4 vanes, a lit inner ring, a PLUME of crossed planes (pulsing) */
    const prof = [[0, 0], [.55, 0], [.62, -.2], [.5, -.35], [.62, -.6], [.9, -1.5], [.82, -1.55], [.45, -.75], [0, -.7]].map(([r, y]) => new THREE.Vector2(r, y));
    add('metal', new THREE.LatheGeometry(prof, lod ? 10 : 18), C.metal, [0, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; add('metal', w1skBev(.08, .6, .5, .02), C.metalDk, [Math.sin(a) * .55, -.6, Math.cos(a) * .55], a); }   /* the 4 vanes round the collar */
    const ring = new THREE.TorusGeometry(.62, .05, 4, lod ? 10 : 20); ring.rotateX(Math.PI / 2); G.neon.push(w1skG(ring, 'neon', C.cyan, [0, -1.4, 0]));
    for (let i = 0; i < 2; i++) { const pl = new THREE.PlaneGeometry(2.7, 3.6, 1, 1); pl.translate(0, -1.6, 0); const n = w1skPlain(pl), p = n.attributes.position, uv = new Float32Array(p.count * 2); for (let k = 0; k < p.count; k++) { uv[k * 2] = p.getX(k) / 2.7 + .5; uv[k * 2 + 1] = -p.getY(k) / 3.6; } n.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); w1skTint(n, C.plumeC); n.rotateY(i * Math.PI / 2); n.translate(0, -1.5, 0); G.glow.push(n); }
    P.size = [1.8, 6, 1.8]; P.anim.push('plume'); }
  return P; }
/* merge a part's (or many parts') geometries per family -> one mesh per family; returns { group, meshes, draws, tris } */
function w1skMesh(G, name) { const M = w1skMats(), grp = new THREE.Group(); grp.name = name || 'w1 street'; let draws = 0, tris = 0; const meshes = {};
  for (const f of Object.keys(G)) { if (!G[f].length) continue; const g = mergeGeometries(G[f]); if (!g) continue; g.computeBoundingSphere(); const m = new THREE.Mesh(g, M[f]);
    m.castShadow = f === 'stone' || f === 'metal'; m.receiveShadow = f !== 'neon' && f !== 'glow'; m.name = name + ' ' + f; if (f === 'glow') m.renderOrder = 3; grp.add(m); meshes[f] = m; draws++; tris += g.attributes.position.count / 3; }
  return { group: grp, meshes, draws, tris: Math.round(tris) }; }
// ================================================================ SUB-ASSEMBLIES (parts snapped together on the grid; each merges per family = <= 5 draws)
// w1skSub(id, { lod, len }) -> { id, geos, size, parts: n }. Frame: origin = its footprint centre at the street / slab top (y 0), +Z along the street.
//   street   an 18 m street cross-section, len m long (default 8): a 12 m carriageway (3 lanes of 4 m... 2 x 4 m lanes + 2 m each side), lane dashes on the
//            centre line, a NEON edge line each side, kerbs, a grate every 16 m, a 3 m paved sidewalk each side (the 0.2 m kerb step)
//   crossing an 18 x 18 m junction: the carriageway both ways, a crosswalk on each arm (bars every 1.2 m), the neon lines turning the corners, a manhole
//   corner   a block corner: the kerb turning round its 3 m radius + the pavers filling the quarter (the sidewalk's 3 m band wrapping it)
//   edgeRun  the slab's EDGE, len m (default 16): edge blocks + their coping, a strut under every 8 m back to the belly
//   bay      an UNDERSIDE bay, 16 x 16 m: four stepped tiers, the struts between them, two belly lights, two thrusters under the deepest tiers
function w1skPut(G, part, at, rotY = 0) { for (const f of Object.keys(part.geos)) for (const g of part.geos[f]) { const c = g.clone(); if (rotY) c.rotateY(rotY); c.translate(at[0], at[1], at[2]); G[f].push(c); } }
function w1skSub(id, o = {}) { const G = { stone: [], asphalt: [], metal: [], neon: [], glow: [] }, lod = o.lod || 0, S = { id, geos: G, size: [0, 0, 0], parts: 0 }, part = {}, P = k => part[k] || (part[k] = w1skPart(k, { lod }));
  const put = (k, at, r) => { w1skPut(G, P(k), at, r); S.parts++; };
  if (id === 'street') { const L = o.len || 8, n = Math.max(1, Math.round(L / 8));
    for (let i = 0; i < n; i++) { const z = -L / 2 + 4 + i * 8;
      for (const x of [-2, 2]) put('road', [x * 1.5, 0, z]);   /* 12 m of carriageway as 8 m tiles: x -6..6 (the tiles overlap 2 m, so no seam shows) */
      put('laneDash', [0, 0, z]); for (const s of [-1, 1]) put('laneNeon', [s * 5.4, 0, z]);
      for (const s of [-1, 1]) for (const dz of [-3, -1, 1, 3]) { put('kerb', [s * 6.17, 0, z + dz], s < 0 ? Math.PI : 0);   /* the reflector studs face the road */ }
      const W = o.w || 18, nP = Math.max(1, Math.round((W / 2 - 6.35) / 2)); for (const s of [-1, 1]) for (let k = 0; k < nP; k++) for (const dz of [-3, -1, 1, 3]) put('paver', [s * (7.35 + k * 2), .2, z + dz]);   /* the sidewalk: (w - 12) / 2 of pavers each side (18 m -> 3 m, the 24 m boulevard -> 6 m) */
      if (i % 2 === 0) put('grate', [(i % 4 ? 1 : -1) * 4.7, .005, z], Math.PI / 2); }
    S.size = [o.w || 18, .32, L]; }
  else if (id === 'crossing') { for (const x of [-4, 4]) for (const z of [-4, 4]) put('road', [x * 1.25, 0, z * 1.25]);   /* the 12 x 12 box of carriageway (tiles overlap) */
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); for (let b = -2; b <= 2; b++) { const along = b * 1.2; put('crossBar', [sn * 7.2 + c * along, 0, c * 7.2 - sn * along], a); }   /* a zebra on each arm (just outside the box) */
      }   /* (no neon lines inside the junction: the streets bring theirs up to its edge) */
    put('manhole', [2.5, .005, -2.5]); S.size = [18, .12, 18]; }
  else if (id === 'corner') { put('kerbCorner', [3, 0, 3]); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (Math.hypot(i * 2 + 1, j * 2 + 1) > 1.2) put('paver', [i * 2 + 1.2, .2, j * 2 + 1.2]); S.size = [6.4, .32, 6.4]; }
  else if (id === 'edgeRun') { const L = o.len || 16, n = Math.max(1, Math.round(L / 4));
    for (let i = 0; i < n; i++) { const x = -L / 2 + 2 + i * 4; put('edgeBlock', [x, 0, 0]); put('edgeCap', [x, .25, -.25]); if (i % 2 === 0) put('strut', [x, -3, -3.2], Math.PI); }
    S.size = [L, 6.4, 4.5]; }
  else if (id === 'bay') { for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) put('underTier', [x, 0, z]);
    for (const [x, z, r] of [[0, -4, 0], [0, 4, Math.PI], [-4, 0, Math.PI / 2], [4, 0, -Math.PI / 2]]) put('strut', [x, -1.2, z], r);
    put('underLight', [-4, -6.2, -4]); put('underLight', [4, -6.2, 4]); put('thruster', [4, -6.6, -4]); put('thruster', [-4, -6.6, 4]); S.size = [16, 12, 16]; }
  return S; }
// ---- the kit's MOTION (one tick for every placed kit mesh): the chase scrolls, the panels breathe, the plumes pulse
function w1skTick(dt) { const M = W1SK.M; if (!M) return; W1SK.t += dt; const t = W1SK.t;
  M.neon.map.offset.x = -(t * .55) % 1;   /* the lane chase runs along every strip (u runs along each) */
  M.glow.opacity = .7 + .18 * Math.sin(t * 9.3) + .08 * Math.sin(t * 23.7);   /* the plumes' flicker */
  for (const p of W1SK.plumes || []) { const k = 1 + .12 * Math.sin(t * 6 + p.ph) + .05 * Math.sin(t * 17 + p.ph * 2); p.m.scale.set(1, k, 1); } }
// ================================================================ THE PARTS SHEET (?sb=w1street): every part on a shelf, day + night
function w1skSheet() { W1SK.built = true; const P = player, root = new THREE.Group(); root.name = 'w1 street sheet'; root.position.set(...W1SK.O); scene.add(root); W1SK.root = root; W1SK.plumes = [];
  /* the shelf: a long dark display plinth (stone), each part on its own pad, spaced 12 m (the underside parts hang under a raised shelf at the end) */
  const shelf = w1skMesh({ stone: [w1skG(w1skBev(190, .6, 14, .1), 'stone', 0x3a3450, [80, -.6, 0])] }, 'w1 street shelf'); root.add(shelf.group);
  { const O = W1SK.O; STATIC.push({ min: new THREE.Vector3(O[0] - 15, O[1] - .6, O[2] - 7), max: new THREE.Vector3(O[0] + 175, O[1], O[2] + 7), m: null, w1st: 1 }); }
  const hang = ['underTier', 'strut', 'underLight', 'thruster']; let x = 0;
  for (const id of W1SK.ids) { const part = w1skPart(id), mk = w1skMesh(part.geos, 'w1st ' + id), g = mk.group; const under = hang.includes(id);
    g.position.set(x, under ? 9 : (id === 'edgeBlock' ? 3 : id === 'edgeCap' ? 3.25 : part.size[1] + .03), 0); root.add(g);   /* each part rests on the shelf by its own depth (they are built top-at-0) */
    if (under) { const beam = w1skMesh({ stone: [w1skG(w1skBev(10, 1, 10, .08), 'stone', 0x5a5274, [0, 0, 0])] }, 'w1st hanger'); beam.group.position.set(x, 9, 0); root.add(beam.group); }
    if (id === 'edgeBlock' || id === 'edgeCap') { const st = w1skMesh({ stone: [w1skG(w1skBev(4.4, 3, 1.6, .06), 'stone', 0x4a4262, [0, 0, -1.4])] }, 'w1st stand'); st.group.position.set(x, 0, 0); root.add(st.group); }
    if (mk.meshes.glow) W1SK.plumes.push({ m: mk.meshes.glow, ph: x * .3 });
    W1SK.sheet.push({ id, x, draws: mk.draws, tris: mk.tris, size: part.size, anim: part.anim }); x += id === 'road' || id === 'underTier' ? 14 : 10; }
  /* the SUB-ASSEMBLIES shelf (z +34): street, crossing, corner on the deck; the edge run on the deck's +Z rim; the underside bay hung under a raised slab */
  { const deck = w1skMesh({ stone: [w1skG(w1skBev(150, .6, 26, .1), 'stone', 0x3a3450, [60, -.6, 34])] }, 'w1 street sub shelf'); root.add(deck.group);
    const O = W1SK.O; STATIC.push({ min: new THREE.Vector3(O[0] - 15, O[1] - .6, O[2] + 21), max: new THREE.Vector3(O[0] + 135, O[1], O[2] + 47), m: null, w1st: 1 }); W1SK.subs = [];
    for (const [id, x, y, z, o] of [['street', 0, .12, 34, { len: 16 }], ['crossing', 26, .12, 34, {}], ['corner', 48, .32, 34, {}], ['edgeRun', 72, 3, 34, { len: 16 }], ['bay', 160, 14, 34, {}]]) {
      const sub = w1skSub(id, o), mk = w1skMesh(sub.geos, 'w1sk sub ' + id); mk.group.position.set(x, y, z); root.add(mk.group);
      if (id === 'bay') { const lid = w1skMesh({ stone: [w1skG(w1skBev(18, 1.2, 18, .1), 'stone', 0x5a5274, [0, 0, 0])] }, 'w1sk bay lid'); lid.group.position.set(x, y, z); root.add(lid.group); }
      if (id === 'edgeRun') { const st = w1skMesh({ stone: [w1skG(w1skBev(17, 3, 3, .06), 'stone', 0x4a4262, [0, 0, -2.2])] }, 'w1sk run stand'); st.group.position.set(x, 0, z); root.add(st.group); }
      W1SK.subs.push({ id, x, y, z, draws: mk.draws, tris: mk.tris, parts: sub.parts, size: sub.size }); } }
  try { warmObj(root); } catch (e) {}
  P.pos.set(W1SK.O[0] - 8, W1SK.O[1] + .05, W1SK.O[2] - 10); P.vel.set(0, 0, 0); P.yaw = camYaw = Math.PI / 2; P.grounded = true; }
function w1skNight(on) { W1SK.night = on; try { TIME.mode = on ? 'NIGHT' : 'DAY'; } catch (e) {} }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1SK.sb && !W1SK.built && model && !selecting) w1skSheet(); if (W1SK.M && !selecting) w1skTick(dt); } catch (e) { if (!W1SK.err++) console.warn('w1street', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1sk = { W1SK, part: w1skPart, mesh: w1skMesh, sheet: () => W1SK.sheet, subs: () => W1SK.subs, sub: w1skSub, night: w1skNight };
  if (!W1SK.sb || typeof perfRow !== 'function') return;
  const b = document.createElement('button'), l = () => b.textContent = 'W1 STREET KIT: ' + (W1SK.night ? 'NIGHT' : 'DAY') + ' (tap to flip)'; l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); w1skNight(!W1SK.night); l(); }); perfRow('MISC', b); }, 0);
