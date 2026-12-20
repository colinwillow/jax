// ================================================================ WORLD 1, SECTOR 01 PARTS #3 BREAKABLES + #4 STREET PROPS, `W1BP` (docs/WORLD1_KIT.md; Colin, Dec 19 2026:
// "we're building Legos ... only what should break is breakable blocks; everything else gets real shapes"). STEP 1 = THE PARTS SHEET (?sb=w1props): every part on
// a shelf in the void, day / night, each part's draws + tris on its label. Sub-assemblies (a barrier wall, a blasted corner, a lamp + cable run) and the sector
// placements come next, agreed with the layout worker.
// #3 BREAKABLES (the game's OWN block system, not a fork): an orange BRICK is a .5 m cell of family 'w1brk' (01 addCell / removeCell / collapse / the blast carve /
//   the painted debris). Its own chipped-bevel brick shape + a hand-painted brick face (textures/w1/brick_orange.webp), on the SAME program as the kit's orange
//   cells (glowPatch + cellRot: one cache key). Placed at run time (not recorded), so a barrier that opens a route STAYS open (no self-rebuild).
//   The BREAK: the game's debris (brick-painted chips that tumble, pile and settle), + here: brick DUST, the survivors next to a blast SCORCHED (cellTint),
//   and a blown barrel leaves a FIRE that burns down (05 fireEmit), a SCORCH mark on the ground (pooled decal) and a ring of SPARKS (03c ringFx). All pooled.
//   The explosive BARREL is the game's own (01 addBarrel / 05i): its fuse, chain, blast and pieces unchanged.
// #4 STREET PROPS, each a pure builder -> one merged geometry per part, drawn INSTANCED (every lamp in the sector = 2 draws): LAMP (bent neon head, flicker),
//   CRATE, BOLLARD, VENT (spinning fan, steam), RUBBLE pile, HOLO sign (2 faces), CABLE (catenary + running data beads), PUDDLE (12p's fake neon reflection, its
//   own instances), SCORCH. Colliders = STATIC boxes on the real shape; AFFORDANCE tags (cover / perch / pickup / pole). Hits: a shot or a blast makes the part
//   react (sparks, a flicker, a jolt, a glitch). Materials: body (the props atlas, vertex tint), glow (unlit HDR, per-instance colour), holo (additive), all
//   instanced and in the warm-up group below: 0 new programs in play.
// Perf MISC: W1 PROPS rows. Debug: JAX.w1bp (W1BP, place, wall, cost, go(time)).
var W1BP = { on: /[?&]sb=w1props\b/.test(location.search), site: [-4000, 4000], built: false, err: null, recs: [], K: {}, t: 0, lbl: [], burns: [], blasts: 0,
  flick: (() => { try { return localStorage.getItem('jax.w1bpFlick') !== 'OFF'; } catch (e) { return true; } })(),
  react: (() => { try { return localStorage.getItem('jax.w1bpReact') !== 'OFF'; } catch (e) { return true; } })(),
  scorch: (() => { try { return localStorage.getItem('jax.w1bpScorch') !== 'OFF'; } catch (e) { return true; } })(),
  lodOn: (() => { try { return localStorage.getItem('jax.w1bpLod') !== 'OFF'; } catch (e) { return true; } })(),
  graf: (() => { try { return localStorage.getItem('jax.w1bpGraf') !== 'OFF'; } catch (e) { return true; } })(),
  nightW: (() => { try { return localStorage.getItem('jax.w1bpWarm') !== 'OFF'; } catch (e) { return true; } })() };   /* (Colin) the block ACCENT splats on the bricks: ON by default */
W1BP.act = W1BP.on || (typeof W1 !== 'undefined' && W1.on);   /* only World 1 + the sandbox load any of this (textures, materials, the brick family): the city is untouched */
// ---- the shared ATLAS (textures/w1/props_atlas.webp, 4 x 4 tiles, tools/w1props_prompt.json): tile k = column k % 4, row k / 4 from the top
const W1BPT = { metal: 0, orange: 1, hazard: 2, crate: 3, grille: 4, rubber: 5, stone: 6, rust: 7, steel: 8, rubble: 9, panel: 10, concrete: 11, tile: 12, plastic: 13, soot: 14, wet: 15 };
const _w1bpV = new THREE.Vector3(), _w1bpM = new THREE.Matrix4(), _w1bpQ = new THREE.Quaternion(), _w1bpS = new THREE.Vector3(1, 1, 1), _w1bpC = new THREE.Color(), _w1bpE = new THREE.Euler();
function w1bpMats() { if (W1BP.M) return W1BP.M; const tl = (f, srgb = true) => { const t = texL.load('./textures/w1/' + f + '?v=' + BUILD); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const atlas = tl('props_atlas.webp'), holo = tl('holo_atlas.webp'), sc = w1bpScorchTex();
  W1BP.M = { atlas, holoT: holo,
    body: new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .7, metalness: .3 }),
    wet: new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: .03, metalness: 1 }),   /* (the body program: roughness / metalness are uniforms) */
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    holo: new THREE.MeshBasicMaterial({ map: holo, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    scorch: new THREE.MeshBasicMaterial({ map: sc, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
  for (const [k, m] of Object.entries(W1BP.M)) if (m && m.isMaterial) m.name = 'w1bp ' + k; return W1BP.M; }
/* the scorch mark: painted on a canvas (a charred splat, ragged rays, ember flecks), alpha in the texture */
function w1bpScorchTex() { const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const grd = g.createRadialGradient(N / 2, N / 2, 6, N / 2, N / 2, N / 2); grd.addColorStop(0, 'rgba(8,6,8,.96)'); grd.addColorStop(.45, 'rgba(18,13,14,.82)'); grd.addColorStop(.75, 'rgba(30,22,20,.35)'); grd.addColorStop(1, 'rgba(30,22,20,0)');
  g.fillStyle = grd; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, rr = N * (.33 + r() * .17); g.lineTo(N / 2 + Math.cos(a) * rr, N / 2 + Math.sin(a) * rr); } g.fill();
  g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = r() * 6.283, l0 = N * .15, l1 = N * (.32 + r() * .18); g.strokeStyle = 'rgba(12,9,10,' + (.35 + r() * .4) + ')'; g.lineWidth = 3 + r() * 9;
    g.beginPath(); g.moveTo(N / 2 + Math.cos(a) * l0, N / 2 + Math.sin(a) * l0); g.lineTo(N / 2 + Math.cos(a) * l1, N / 2 + Math.sin(a) * l1); g.stroke(); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = r() * N * .3; g.fillStyle = r() < .5 ? 'rgba(255,120,30,.75)' : 'rgba(255,190,80,.55)'; g.beginPath(); g.arc(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, .8 + r() * 1.8, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
// ---- GEOMETRY: every piece is non-indexed with position / normal / uv (into its atlas tile) / color, then merged per part (one geometry = one instanced draw)
function w1bpUV(g, tile, keep) { const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, a = new Float32Array(n * 2), c = tile % 4, r = Math.floor(tile / 4);
  const u0 = c / 4 + .006, u1 = (c + 1) / 4 - .006, v0 = 1 - (r + 1) / 4 + .006, v1 = 1 - r / 4 - .006; g.computeBoundingBox(); const b = g.boundingBox, sx = Math.max(1e-4, b.max.x - b.min.x), sy = Math.max(1e-4, b.max.y - b.min.y), sz = Math.max(1e-4, b.max.z - b.min.z);
  for (let i = 0; i < n; i++) { let s, t; if (keep && U) { s = U.getX(i); t = U.getY(i); s -= Math.floor(s); t = Math.min(1, Math.max(0, t)); }
    else { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i)), x = (P.getX(i) - b.min.x) / sx, y = (P.getY(i) - b.min.y) / sy, z = (P.getZ(i) - b.min.z) / sz;
      if (nx >= ny && nx >= nz) { s = z; t = y; } else if (ny >= nz) { s = x; t = z; } else { s = x; t = y; } }
    a[i * 2] = u0 + (u1 - u0) * s; a[i * 2 + 1] = v0 + (v1 - v0) * t; }
  g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
function w1bpPrep(g0, tile, col, M, keep) { let g = g0.index ? g0.toNonIndexed() : g0.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals(); if (tile >= 0) w1bpUV(g, tile, keep); else if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count, ca = new Float32Array(n * 3), cc = Array.isArray(col) ? col : [1, 1, 1]; for (let i = 0; i < n; i++) ca.set(cc, i * 3); g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  if (M) g.applyMatrix4(M); g.clearGroups(); return g; }
const w1bpM = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
/* a part's geometry lists: body (atlas), glow (unlit, colour in the vertices), holo (additive atlas); helpers push into them */
function w1bpKit() { const K = { body: [], glow: [], holo: [] };
  K.box = (w, h, d, tile, x, y, z, o = {}) => { const g = cbox(w, h, d, o.c ?? Math.min(.04, w * .2, h * .2, d * .2)); K.body.push(w1bpPrep(g, tile, o.col || [1, 1, 1], w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0))); };
  K.cyl = (r0, r1, h, tile, x, y, z, o = {}) => { K.body.push(w1bpPrep(new THREE.CylinderGeometry(r0, r1, h, o.n || 14, o.hs || 1, !!o.open), tile, o.col || [1, 1, 1], w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), true)); };
  K.tube = (curve, r, tile, o = {}) => { K.body.push(w1bpPrep(new THREE.TubeGeometry(curve, o.seg || 16, r, o.rs || 8, false), tile, o.col || [1, 1, 1], null, true)); };
  K.gbox = (w, h, d, col, x, y, z, o = {}) => { K.glow.push(w1bpPrep(new THREE.BoxGeometry(w, h, d), -1, col, w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0))); };
  K.gcyl = (r0, r1, h, col, x, y, z, o = {}) => { K.glow.push(w1bpPrep(new THREE.CylinderGeometry(r0, r1, h, o.n || 10, 1, !!o.open), -1, col, w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0))); };
  K.gtor = (R, r, col, x, y, z, o = {}) => { K.glow.push(w1bpPrep(new THREE.TorusGeometry(R, r, 6, o.n || 20, o.arc || 6.2832), -1, col, w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0))); };
  K.gtube = (curve, r, col, o = {}) => { K.glow.push(w1bpPrep(new THREE.TubeGeometry(curve, o.seg || 16, r, o.rs || 6, false), -1, col, null)); };
  K.chunk = (w, h, d, tile, x, y, z, o = {}, seed = 1) => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), P = g.attributes.position; let s = seed * 9301 + 49297; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;   /* a broken lump: corners bitten */
    const bite = new Map(); for (let i = 0; i < P.count; i++) { const x0 = P.getX(i), y0 = P.getY(i), z0 = P.getZ(i), k = x0.toFixed(2) + y0.toFixed(2) + z0.toFixed(2); if (!bite.has(k)) bite.set(k, .72 + r() * .3);
      const n = (Math.abs(x0) > .49) + (Math.abs(y0) > .49) + (Math.abs(z0) > .49); if (n >= 2) { const f = n === 3 ? bite.get(k) : (.86 + (bite.get(k) - .72) * .45); P.setXYZ(i, x0 * f, y0 * f, z0 * f); } }
    g.computeVertexNormals(); K.body.push(w1bpPrep(g.toNonIndexed(), tile, o.col || [1, 1, 1], w1bpM(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, w, h, d))); g.dispose(); };
  K.done = () => { const out = {}; for (const k of ['body', 'glow', 'holo']) if (K[k].length) { out[k] = mergeGeometries(K[k]); K[k].forEach(q => q.dispose()); out[k].computeBoundingSphere(); } return out; };
  return K; }
// ---- THE PARTS (each a pure builder: origin = the centre of its footprint on the floor, +Z its front). Sizes from docs/MOVE_TABLE.md: low cover .7-1.5 m (07e COVER),
// a standing jump 2.2 m (perch), her 1.7 m.
const W1BPC = { cyan: [.35, 2.6, 3.0], pink: [3.0, .45, 1.9], amber: [3.0, 1.5, .35], violet: [1.4, .6, 3.0], white: [2.4, 2.4, 2.6] };
const W1BPK = {
  /* LAMP: a 5.6 m post, the head BENT over the street on a swan neck, a neon tube under the hood + its edge strips, a junction box, a bolted base. tags: pole */
  lamp: { tags: ['pole'], box: [.36, 5.0, .36], build(K, o = {}) { const C = W1BPC[o.col || 'cyan'];
    K.cyl(.3, .34, .32, W1BPT.metal, 0, .16, 0, { n: 8 }); K.cyl(.24, .3, .1, W1BPT.orange, 0, .37, 0, { n: 8 });   /* the base: an octagon plinth + its orange collar */
    for (let a = 0; a < 4; a++) K.cyl(.035, .035, .06, W1BPT.steel, Math.cos(a * 1.571 + .785) * .25, .35, Math.sin(a * 1.571 + .785) * .25, { n: 6 });   /* bolts */
    K.cyl(.075, .1, 4.6, W1BPT.steel, 0, .42 + 2.3, 0, { n: 12 });                                                     /* the post, tapered */
    for (const y of [1.0, 3.4]) K.cyl(.115, .115, .09, W1BPT.orange, 0, y, 0, { n: 12 });                             /* collars */
    K.box(.18, .3, .13, W1BPT.panel, 0, 1.45, -.13); K.gbox(.05, .05, .02, W1BPC.amber, .04, 1.53, -.2); K.gbox(.05, .02, .02, C, -.04, 1.4, -.2);   /* the junction box, its status lights */
    K.gbox(.025, 1.6, .025, C, 0, 2.6, .095); K.gbox(.025, 1.6, .025, C, 0, 2.6, -.095);                             /* two thin neon lines up the post (night read) */
    const neck = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 4.95, 0), new THREE.Vector3(0, 5.7, 0), new THREE.Vector3(0, 5.75, .7), new THREE.Vector3(0, 5.42, 1.32));
    K.tube(neck, .062, W1BPT.steel, { seg: 18 }); K.cyl(.09, .075, .14, W1BPT.metal, 0, 4.97, 0, { n: 10 });          /* the swan neck */
    const hx = 0, hy = 5.3, hz = 1.6, tilt = .28; K.box(.36, .14, .86, W1BPT.metal, hx, hy, hz, { rx: tilt });          /* the HOOD, tipped toward the street */
    K.box(.3, .05, .7, W1BPT.orange, hx, hy + .085, hz - .02, { rx: tilt });                                         /* its painted top plate */
    K.box(.06, .06, .3, W1BPT.panel, 0, 5.43, 1.2, { rx: tilt });                                                    /* the neck clamp */
    const down = new THREE.Vector3(0, -Math.cos(tilt), Math.sin(tilt)), along = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)), tc = new THREE.Vector3(hx, hy, hz).addScaledVector(down, .09);
    K.gbox(.09, .05, .72, C, tc.x, tc.y, tc.z, { rx: tilt });                                                       /* the NEON TUBE under the hood */
    for (const sx of [-1, 1]) K.gbox(.025, .03, .82, C, sx * .185, tc.y + .02, tc.z, { rx: tilt });                  /* the hood's lit edges */
    const tip = new THREE.Vector3(hx, hy, hz).addScaledVector(along, .44); K.gbox(.3, .035, .03, W1BPC.pink, tip.x, tip.y, tip.z, { rx: tilt }); } },
  /* CRATE: 1.2 x 1.1 x 1.2 (low cover, a perch), a gunmetal frame, orange corner caps, stencil panels, a lit status strip, skids under it (the underside). */
  crate: { tags: ['cover', 'perch'], box: [1.2, 1.1, 1.2], build(K, o = {}) { const W = 1.2, H = 1.1, D = 1.2, t = .09, C = W1BPC[o.col || 'cyan'];
    if (o.loot) { K.box(W - .1, .3, D - .1, W1BPT.crate, 0, .17, 0, { c: .03 }); for (const sz of [-1, 1]) K.box(W - .1, H - .34, .06, W1BPT.crate, 0, .32 + (H - .34) / 2, sz * (D / 2 - .08), { c: .02 });
      for (const sx of [-1, 1]) K.box(.06, H - .34, D - .2, W1BPT.crate, sx * (W / 2 - .08), .32 + (H - .34) / 2, 0, { c: .02 }); K.box(W - .3, .04, D - .3, W1BPT.metal, 0, .33, 0, { c: .01 });   /* LOOT: a hollow crate, its inside finished */
      K.box(.36, .36, .36, W1BPT.panel, 0, .53, 0, { c: .05 }); K.gbox(.38, .06, .38, W1BPC.cyan, 0, .6, 0); K.gbox(.06, .3, .06, W1BPC.cyan, .19, .53, .19); K.gbox(.06, .3, .06, W1BPC.cyan, -.19, .53, -.19); }   /* ...a lit power cell sits in it */
    else K.box(W - .1, H - .12, D - .1, W1BPT.crate, 0, H / 2 + .02, 0, { c: .03 });                                       /* the body (its panels painted) */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(t, H, t, W1BPT.metal, sx * (W - t) / 2, H / 2, sz * (D - t) / 2, { c: .02 });
    for (const y of [t / 2 + .02, H - t / 2]) { for (const sz of [-1, 1]) K.box(W - t, t * .9, t * .9, W1BPT.metal, 0, y, sz * (D - t) / 2, { c: .02 }); for (const sx of [-1, 1]) K.box(t * .9, t * .9, D - t, W1BPT.metal, sx * (W - t) / 2, y, 0, { c: .02 }); }
    for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) K.box(.17, .17, .17, W1BPT.orange, sx * (W / 2 - .07), sy ? H - .07 : .09, sz * (D / 2 - .07), { c: .03 });   /* the corner caps */
    if (!o.loot) K.box(W * .72, .05, .1, W1BPT.hazard, 0, H + .005, 0, { c: .015 });                                   /* the lid's hazard seal */
    for (const sz of [-1, 1]) K.gbox(.5, .035, .02, C, 0, H * .78, sz * (D / 2 + .004)); K.gbox(.02, .035, .5, W1BPC.pink, W / 2 + .004, H * .78, 0);   /* status strips */
    for (const sx of [-1, 1]) K.box(.12, .07, D - .2, W1BPT.rust, sx * .35, .035, 0, { c: .015 }); } },          /* the skids under it */
  /* BOLLARD: .95 m (low cover, a perch), a tapered steel post, a hazard band, a domed cap with a lit ring, a bolted flange. */
  bollard: { tags: ['cover', 'perch'], box: [.36, .95, .36], build(K, o = {}) { const C = W1BPC[o.col || 'cyan'];
    K.cyl(.2, .22, .06, W1BPT.metal, 0, .03, 0, { n: 10 }); for (let a = 0; a < 3; a++) K.cyl(.025, .025, .05, W1BPT.steel, Math.cos(a * 2.094) * .16, .07, Math.sin(a * 2.094) * .16, { n: 6 });
    K.cyl(.13, .155, .78, W1BPT.steel, 0, .45, 0, { n: 14 }); K.cyl(.158, .162, .2, W1BPT.hazard, 0, .32, 0, { n: 14 });
    K.cyl(.14, .14, .05, W1BPT.metal, 0, .86, 0, { n: 14 }); K.body.push(w1bpPrep(new THREE.SphereGeometry(.135, 14, 6, 0, 6.2832, 0, 1.4), W1BPT.metal, [1, 1, 1], w1bpM(0, .87, 0), true));
    K.gtor(.142, .014, C, 0, .82, 0, { rx: Math.PI / 2 }); K.gcyl(.04, .04, .02, C, 0, 1.0, 0); } },
  /* VENT: a street vent box 1.4 x .55 x 1.4 (a perch), a grille ring over a SPINNING FAN (its own part: 'fan'), louvered sides, a pink rim light, a pipe into the slab. */
  vent: { tags: ['perch'], box: [1.4, .55, 1.4], build(K, o = {}) { const C = W1BPC[o.col || 'pink'];
    for (const sz of [-1, 1]) K.box(1.4, .46, .13, W1BPT.panel, 0, .23, sz * .635, { c: .04 }); for (const sx of [-1, 1]) K.box(.13, .46, 1.14, W1BPT.panel, sx * .635, .23, 0, { c: .04 });   /* the housing: four walls, OPEN on top */
    K.box(1.16, .06, 1.16, W1BPT.metal, 0, .05, 0, { c: .01 }); K.gbox(.86, .01, .86, [.75, .12, .5], 0, .085, 0);                       /* the shaft floor + the light down inside it (the night read) */
    for (const sz of [-1, 1]) K.box(1.34, .05, .12, W1BPT.metal, 0, .48, sz * .61, { c: .015 }); for (const sx of [-1, 1]) K.box(.12, .05, 1.1, W1BPT.metal, sx * .61, .48, 0, { c: .015 });   /* the rim frame */
    for (let i = -2; i <= 2; i++) K.box(1.12, .04, .05, W1BPT.steel, 0, .49, i * .2, { c: .008 });                                        /* the grille bars, gaps between: the fan shows through */
    K.box(.05, .04, 1.12, W1BPT.steel, 0, .5, 0, { c: .008 });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.box(.04, .05, .9, W1BPT.grille, s * .715, .1 + i * .085, 0, { c: .01, rz: s * .5 });   /* side louvers */
    for (const s of [-1, 1]) K.gbox(1.3, .03, .03, C, 0, .43, s * .705); for (const s of [-1, 1]) K.gbox(.03, .03, 1.3, C, s * .705, .43, 0);
    K.cyl(.12, .12, .5, W1BPT.rust, .5, .1, -.85, { n: 10, rx: Math.PI / 2 }); K.box(.22, .22, .12, W1BPT.metal, .5, .12, -.72); } },
  fan: { part: true, build(K) { K.cyl(.08, .08, .08, W1BPT.metal, 0, 0, 0, { n: 10 }); for (let a = 0; a < 5; a++) K.box(.42, .02, .13, W1BPT.steel, Math.cos(a * 1.2566) * .25, 0, Math.sin(a * 1.2566) * .25, { c: .008, ry: -a * 1.2566, rx: .35 }); } },
  /* RUBBLE: a heap of broken orange brick lumps, purple stone slabs, bent rebar, a broken pipe (2.4 x .9 x 1.9; a low perch). */
  rubble: { tags: ['perch', 'cover'], box: [1.9, .7, 1.5], build(K, o = {}) { let s = (o.seed || 3) * 7 + 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1.05, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d * .9, h = Math.max(.12, (1 - d) * .72), sz = .2 + r() * .26;
      K.chunk(sz * (1 + r() * .6), sz * (.6 + r() * .5), sz * (1 + r() * .5), r() < .62 ? W1BPT.rubble : W1BPT.orange, x, h * .7, z, { rx: r() * 1.2, ry: r() * 6.3, rz: r() * 1.2 }, i + s % 97); }
    for (let i = 0; i < 4; i++) { const a = r() * 6.283; K.chunk(.7 + r() * .4, .12, .45 + r() * .3, W1BPT.stone, Math.cos(a) * .7, .18, Math.sin(a) * .55, { rx: (r() - .5) * .6, ry: a, rz: (r() - .5) * .7 }, 50 + i); }
    for (let i = 0; i < 3; i++) { const x = (r() - .5) * 1.2, z = (r() - .5) * .9, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .2, z), new THREE.Vector3(x + (r() - .5) * .5, .9 + r() * .3, z + (r() - .5) * .4), new THREE.Vector3(x + (r() - .5) * .9, .6 + r() * .4, z + (r() - .5) * .7));
      K.tube(c, .022, W1BPT.rust, { seg: 8, rs: 5 }); }
    K.cyl(.13, .13, .9, W1BPT.rust, .55, .35, .35, { n: 10, open: true, rz: 1.1, ry: .5 }); } },
  /* HOLO SIGN: a projector base, two posts, a holographic screen (additive: one of four faces of the holo atlas), lit frame bars; it flickers + scrolls. */
  holo: { tags: ['cover'], box: [1.7, .55, .5], build(K, o = {}) { const q = o.face ?? 0, C = W1BPC[o.col || (q === 1 || q === 3 ? 'pink' : 'cyan')], W = 1.5, H = 1.0, y0 = 1.25;
    K.box(1.7, .5, .5, W1BPT.metal, 0, .25, 0, { c: .05 }); K.box(1.5, .12, .36, W1BPT.panel, 0, .55, 0, { c: .03 }); K.box(1.72, .06, .52, W1BPT.orange, 0, .03, 0, { c: .02 });
    for (const s of [-1, 1]) { K.box(.09, H + .9, .09, W1BPT.steel, s * (W / 2 + .06), .5 + (H + .9) / 2, 0, { c: .02 }); K.gbox(.02, H, .02, C, s * (W / 2 + .06), y0 + H / 2, .05); }
    for (const y of [y0 - .03, y0 + H + .03]) K.gbox(W, .025, .02, C, 0, y, 0);
    K.gbox(1.2, .03, .03, C, 0, .62, .19); for (let i = 0; i < 5; i++) K.gbox(.05, .05, .02, i % 2 ? W1BPC.pink : C, -.5 + i * .25, .3, .255);   /* the projector's lens bar + its little lights */
    const g = new THREE.PlaneGeometry(W, H), U = g.attributes.uv, c = q % 2, r = q >> 1; for (let i = 0; i < U.count; i++) U.setXY(i, (c + U.getX(i)) / 2, 1 - (r + 1 - U.getY(i)) / 2);
    K.holo.push(w1bpPrep(g, -1, [1, 1, 1], w1bpM(0, y0 + H / 2, 0))); } },
};
/* PUDDLE: a flat irregular wet patch on the painted wet-asphalt tile (its neon streaks), glossy (the sky / env in it): the body program, its own roughness */
W1BPK.puddle = { tags: [], bodyMat: 'wet', build(K, o = {}) { const [L, Wd] = [[3.4, 2.2], [2.6, 1.5], [4.2, 1.4], [1.8, 1.2]][(o.seed || 0) % 4]; let s = (o.seed || 0) * 31 + 7;   /* four shapes (o.seed) */ const r = () => (s = (s * 16807) % 2147483647) / 2147483647, sh = new THREE.Shape();
  for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, k = .78 + .22 * Math.sin(a * 3 + r() * 2) * (.6 + .4 * r()), x = Math.cos(a) * L / 2 * k, y = Math.sin(a) * Wd / 2 * k; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2); g.translate(0, .014, 0); K.body.push(w1bpPrep(g, W1BPT.wet, [.95, 1, 1.3])); g.dispose();   /* the water: brighter + bluer than the road it sits on */
  const rim = g.clone(); rim.scale(1.12, 1, 1.16); rim.translate(0, -.005, 0); K.body.push(w1bpPrep(rim, W1BPT.concrete, [.55, .52, .66])); } };   /* its darker soaked edge */
/* LID: the loot crate's lid, its origin on the HINGE (the back top edge): it flips open */
W1BPK.lid = { part: true, build(K) { K.box(1.12, .1, 1.12, W1BPT.crate, 0, .05, .56, { c: .025 }); K.box(.8, .05, .1, W1BPT.hazard, 0, .11, .56, { c: .015 });
  for (const sx of [-1, 1]) for (const sz of [0, 1]) K.box(.17, .14, .17, W1BPT.orange, sx * .49, .06, sz ? 1.05 : .07, { c: .03 }); K.gbox(.5, .03, .02, W1BPC.cyan, 0, .06, 1.125); for (let i = -1; i <= 1; i++) K.cyl(.035, .035, .16, W1BPT.steel, i * .35, .02, 0, { n: 8, rz: Math.PI / 2 }); } };
/* POST: a barrier's end post (.6 x 3.4 x .6): a concrete body, hazard bands, a bolted base, an amber BEACON on top that blinks; cover */
/* the FAR parts (past 45 m): the same silhouette + the same glows, a fraction of the triangles */
W1BPK.lampF = { part: true, build(K, o = {}) { const C = W1BPC[o.col || 'cyan']; K.cyl(.3, .34, .32, W1BPT.metal, 0, .16, 0, { n: 6 }); K.cyl(.08, .1, 4.6, W1BPT.steel, 0, 2.72, 0, { n: 5 });
  K.tube(new THREE.CubicBezierCurve3(new THREE.Vector3(0, 4.95, 0), new THREE.Vector3(0, 5.7, 0), new THREE.Vector3(0, 5.75, .7), new THREE.Vector3(0, 5.42, 1.32)), .07, W1BPT.steel, { seg: 5, rs: 4 });
  K.box(.36, .14, .86, W1BPT.metal, 0, 5.3, 1.6, { rx: .28, c: .001 }); const d = new THREE.Vector3(0, -Math.cos(.28), Math.sin(.28)), tc = new THREE.Vector3(0, 5.3, 1.6).addScaledVector(d, .09);
  K.gbox(.12, .06, .74, C, tc.x, tc.y, tc.z, { rx: .28 }); K.gbox(.04, 1.6, .04, C, 0, 2.6, .1); } };
W1BPK.holoF = { part: true, build(K, o = {}) { const q = o.face ?? 0, C = W1BPC[o.col || (q === 1 || q === 3 ? 'pink' : 'cyan')], W = 1.5, H = 1.0, y0 = 1.25;
  K.box(1.7, .55, .5, W1BPT.metal, 0, .275, 0, { c: .001 }); for (const s of [-1, 1]) K.box(.09, H + .9, .09, W1BPT.steel, s * (W / 2 + .06), .5 + (H + .9) / 2, 0, { c: .001 }); for (const y of [y0 - .03, y0 + H + .03]) K.gbox(W, .03, .02, C, 0, y, 0);
  const g = new THREE.PlaneGeometry(W, H), U = g.attributes.uv, c = q % 2, r = q >> 1; for (let i = 0; i < U.count; i++) U.setXY(i, (c + U.getX(i)) / 2, 1 - (r + 1 - U.getY(i)) / 2); K.holo.push(w1bpPrep(g, -1, [1, 1, 1], w1bpM(0, y0 + H / 2, 0))); } };
W1BPK.lamp.far = 'lampF'; W1BPK.holo.far = 'holoF';
W1BPK.post = { tags: ['cover'], box: [.6, 3.4, .6], build(K, o = {}) { const C = W1BPC[o.col || 'amber'];
  K.box(.74, .26, .74, W1BPT.metal, 0, .13, 0, { c: .04 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.cyl(.03, .03, .05, W1BPT.steel, sx * .3, .27, sz * .3, { n: 6 });
  K.box(.56, 2.9, .56, W1BPT.concrete, 0, .26 + 1.45, 0, { c: .05 }); for (const y of [.75, 2.55]) K.box(.6, .32, .6, W1BPT.hazard, 0, y, 0, { c: .03 });
  K.box(.64, .12, .64, W1BPT.metal, 0, 3.2, 0, { c: .03 }); K.cyl(.15, .17, .1, W1BPT.metal, 0, 3.31, 0, { n: 10 });
  K.gcyl(.11, .11, .18, C, 0, 3.45, 0, { n: 10 }); K.cyl(.13, .13, .03, W1BPT.steel, 0, 3.555, 0, { n: 10 });
  for (const s of [-1, 1]) { K.gbox(.03, 1.2, .02, C, s * .16, 1.65, .285); K.gbox(.03, 1.2, .02, C, s * .16, 1.65, -.285); } } };
/* REBAR: bent, rusted bars bursting out of a break, broken concrete at their roots (no collider) */
W1BPK.rebar = { tags: [], build(K, o = {}) { let s = (o.seed || 1) * 977 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6; i++) { const a = (r() - .5) * 1.6, x0 = (r() - .5) * .5, y0 = (r() - .5) * .5, A = new THREE.Vector3(x0, y0, -.2), B = new THREE.Vector3(x0 + Math.sin(a) * .4, y0 + (r() - .3) * .5, .35 + r() * .3), C = new THREE.Vector3(x0 + Math.sin(a) * (.7 + r() * .4), y0 - .2 - r() * .6, .5 + r() * .5);
    K.tube(new THREE.QuadraticBezierCurve3(A, B, C), .018, W1BPT.rust, { seg: 8, rs: 5 }); }
  for (let i = 0; i < 4; i++) K.chunk(.16 + r() * .12, .12 + r() * .1, .14, i % 2 ? W1BPT.stone : W1BPT.rubble, (r() - .5) * .5, (r() - .5) * .5, .02, { rx: r() * 2, ry: r() * 2 }, 200 + i); } };
const W1BPN = Object.keys(W1BPK).filter(k => !W1BPK[k].part);
// ---- the INSTANCED pools (one per part + layer); the warm-up group holds one of each so the loader compiles every program they draw with
function w1bpKind(id, o = {}) { const key = id + (o.loot ? ':loot' : '') + (o.col ? ':' + o.col : '') + (o.face != null ? ':f' + o.face : '') + (o.seed != null ? ':s' + o.seed : ''); if (W1BP.K[key]) return W1BP.K[key];
  const M = w1bpMats(), K = w1bpKit(); W1BPK[id].build(K, o); const G = K.done(), cap = o.cap || 48, Kd = W1BP.K[key] = { id, key, o, meshes: {}, n: 0, cap, tris: 0 };
  for (const [layer, g] of Object.entries(G)) { const m = new THREE.InstancedMesh(g, layer === 'body' && W1BPK[id].bodyMat ? M[W1BPK[id].bodyMat] : M[layer], cap); m.count = 0; m.name = 'w1bp ' + key + ' ' + layer; m.castShadow = layer === 'body' && !W1BPK[id].bodyMat; m.receiveShadow = layer === 'body';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (layer !== 'body') { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
    m.frustumCulled = false; m.visible = false; m.userData.w1bp = 1; scene.add(m); Kd.meshes[layer] = m; Kd.tris += g.attributes.position.count / 3; }
  Kd.box = new THREE.Box3(); return Kd; }
function w1bpCull(Kd) { /* the pool's bounds = its instances (+ margin): frustum culling works on the whole pool */ const b = Kd.box; b.makeEmpty(); for (const R of W1BP.recs) for (const Q of [R, R.lod, R.fan, R.lid]) if (Q && Q.Kd === Kd) b.expandByPoint(Q.p);   /* (+ the sub-parts: far LOD, fan, lid) */ if (b.isEmpty()) return; b.expandByScalar(7);
  for (const m of Object.values(Kd.meshes)) { if (!m.boundingSphere) m.boundingSphere = new THREE.Sphere(); b.getBoundingSphere(m.boundingSphere); m.frustumCulled = true; } }
// ---- PLACE one part (world frame). Returns its record: { id, Kd, i, p, ry, st (its STATIC box), tags, hit, jolt }
function w1bpPlace(id, x, y, z, ry = 0, o = {}) { const D = W1BPK[id]; if (!D) throw new Error('w1bp: no part ' + id); const Kd = w1bpKind(id, o); if (Kd.n >= Kd.cap) return null;
  const R = { id, Kd, i: Kd.n++, p: new THREE.Vector3(x, y, z), ry, o, tags: (o.tags || D.tags || []).slice(), hit: 0, jolt: 0, ph: Math.random() * 100, broke: o.broke || 0, sc: o.scale ? new THREE.Vector3(o.scale, o.scale, o.scale) : null };
  W1BP.recs.push(R); (Kd.slot || (Kd.slot = []))[R.i] = R; Kd.vis = Kd.vis || 0; w1bpVis(R, true); w1bpPose(R); for (const m of Object.values(Kd.meshes)) m.visible = true;
  if (D.box && o.solid !== false) { const k = o.scale || 1, [w, h, d] = D.box.map(v => v * k), q = Math.abs(Math.sin(ry)) > .7, hw = (q ? d : w) / 2, hd = (q ? w : d) / 2;   /* quarter turns: the box swaps its sides (colliders are axis-aligned) */
    R.st = { min: new THREE.Vector3(x - hw, y, z - hd), max: new THREE.Vector3(x + hw, y + h, z + hd), m: null, surf: 'metal', w1bp: R }; STATIC.push(R.st); }
  if (id === 'vent') { R.fan = w1bpPlace('fan', x, y + .3, z, 0, { solid: false }); W1BP.recs.splice(W1BP.recs.indexOf(R.fan), 1); R.fan.vent = R; }
  if (D.far && !o.noLod) { R.lod = w1bpPlace(D.far, x, y, z, ry, Object.assign({}, o, { solid: false, noLod: true })); W1BP.recs.splice(W1BP.recs.indexOf(R.lod), 1); w1bpVis(R.lod, false); }
  if (id === 'crate' && o.loot) { R.hp = o.hp || 3; R.open = 0; R.tags.push('pickup'); R.lid = w1bpPlace('lid', x, y + 1.1, z, ry, { solid: false }); W1BP.recs.splice(W1BP.recs.indexOf(R.lid), 1); w1bpLid(R, 0); }
  w1bpCull(Kd); for (const Q of [R.lod, R.fan, R.lid]) if (Q) w1bpCull(Q.Kd); return R; }
/* the pose; a part with a FAR LOD (R.lod: its far record) shows exactly one of the two (the other's instance scaled to nothing) */
function w1bpPose(R, extra) { const Kd = R.Kd; _w1bpE.set(0, R.ry, 0); _w1bpQ.setFromEuler(_w1bpE); if (extra) _w1bpQ.multiply(extra); _w1bpM.compose(R.p, _w1bpQ, R.sc || _w1bpS);
  for (const m of Object.values(Kd.meshes)) { m.setMatrixAt(R.i, _w1bpM); m.instanceMatrix.needsUpdate = true; }
  if (R.lod) for (const m of Object.values(R.lod.Kd.meshes)) { m.setMatrixAt(R.lod.i, _w1bpM); m.instanceMatrix.needsUpdate = true; } }
/* SHOW / HIDE one instance: the pool keeps its shown instances first (slots 0..vis-1) and draws only those (mesh.count = vis): a hidden one costs nothing */
function w1bpVis(R, on) { const Kd = R.Kd, shown = R.i < Kd.vis; if (shown === on) return; const j = on ? Kd.vis : Kd.vis - 1, Q = Kd.slot[j];
  if (Q !== R) { for (const m of Object.values(Kd.meshes)) { const c = m.instanceColor; if (!c) continue; const a = [c.getX(j), c.getY(j), c.getZ(j)]; c.setXYZ(j, c.getX(R.i), c.getY(R.i), c.getZ(R.i)); c.setXYZ(R.i, ...a); c.needsUpdate = true; }
    Kd.slot[j] = R; Kd.slot[R.i] = Q; Q.i = R.i; R.i = j; for (const P of W1BP.recs) if (P.lod === Q || P === Q) { w1bpPose(P); break; } if (Q.fan || Q.lid || !W1BP.recs.includes(Q)) w1bpPoseOne(Q); }
  Kd.vis += on ? 1 : -1; for (const m of Object.values(Kd.meshes)) m.count = Kd.vis; w1bpPoseOne(R); }
function w1bpPoseOne(R) { _w1bpE.set(0, R.ry, 0); _w1bpQ.setFromEuler(_w1bpE); _w1bpM.compose(R.p, _w1bpQ, R.sc || _w1bpS); for (const m of Object.values(R.Kd.meshes)) { m.setMatrixAt(R.i, _w1bpM); m.instanceMatrix.needsUpdate = true; } }
function w1bpTint(R, layer, col, k) { for (const Q of R.lod ? [R, R.lod] : [R]) { const m = Q.Kd.meshes[layer]; if (!m || !m.instanceColor) continue; m.instanceColor.setXYZ(Q.i, col[0] * k, col[1] * k, col[2] * k); m.instanceColor.needsUpdate = true; } }
/* FAR LOD: past W1BPS.lodD m from the camera (hysteresis 4 m) a lamp / holo sign swaps to its far part (checked 4x a second) */
function w1bpLod() { if (!W1BP.lodOn && !W1BP.lodWas) return; W1BP.lodWas = W1BP.lodOn; const c = camera.position, D = W1BPS.lodD; let n = 0;
  for (const R of W1BP.recs) { if (!R.lod) continue; const d = c.distanceTo(R.p), far = W1BP.lodOn && (R.isFar ? d > D - 4 : d > D + 4); if (far !== !!R.isFar) { R.isFar = far; w1bpVis(R, !far); w1bpVis(R.lod, far); } if (R.isFar) n++; } W1BP.nFar = n; }
// ---- CABLES: catenary-ish sags between anchor points, all of a set merged into one instanced draw (count 1) + DATA BEADS that run along them (one draw)
function w1bpCables(spans) { const K = w1bpKit(), M = w1bpMats(), set = { curves: [] };
  for (const [a, b, sag = 1.2, col = 'pink'] of spans) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().lerp(B, .5); mid.y -= sag * 2; const c = new THREE.QuadraticBezierCurve3(A, mid, B), L = A.distanceTo(B);
    K.tube(c, .035, W1BPT.rubber, { seg: Math.max(10, Math.round(L * 2)), rs: 6 });
    for (const u of [.04, .96]) { const p = c.getPoint(u), t = c.getTangent(u); const g = new THREE.CylinderGeometry(.06, .06, .14, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t)); g.translate(p.x, p.y, p.z); K.body.push(w1bpPrep(g, W1BPT.orange, [1, 1, 1])); g.dispose(); }
    for (const u of [.3, .5, .7]) { const p = c.getPoint(u), t = c.getTangent(u); const g = new THREE.TorusGeometry(.05, .012, 4, 12); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)); g.translate(p.x, p.y, p.z); K.glow.push(w1bpPrep(g, -1, W1BPC[col])); g.dispose(); }
    set.curves.push({ c, L, col }); }
  const G = K.done(); set.meshes = {}; for (const [layer, g] of Object.entries(G)) { const m = new THREE.InstancedMesh(g, M[layer], 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = layer === 'body'; if (layer !== 'body') m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.name = 'w1bp cables ' + layer; m.userData.w1bp = 1; scene.add(m); set.meshes[layer] = m; set.tris = (set.tris || 0) + g.attributes.position.count / 3; }
  const nb = set.curves.length * 2, bg = w1bpPrep(new THREE.CapsuleGeometry(.04, .14, 2, 6), -1, [1, 1, 1], w1bpM(0, 0, 0, Math.PI / 2)); set.beads = new THREE.InstancedMesh(bg, M.glow, nb); set.beads.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3).fill(1), 3);
  set.beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); set.beads.frustumCulled = false; set.beads.name = 'w1bp cable beads'; set.beads.userData.w1bp = 1; scene.add(set.beads);
  set.curves.forEach((C, i) => { for (let k = 0; k < 2; k++) { const c = W1BPC[C.col]; set.beads.setColorAt(i * 2 + k, _w1bpC.setRGB(c[0] * 1.3, c[1] * 1.3, c[2] * 1.3)); } });
  (W1BP.cables || (W1BP.cables = [])).push(set); return set; }
// ---- SCORCH decals (pooled, the oldest re-used) + BURNS (a blown barrel's fire, burning down over BURN s)
const W1BPS = { cap: 24, i: 0, burnT: 7, rub: 18, lodD: 45 };
function w1bpScorch(x, y, z, s = 2.6) { if (!W1BP.scorch) return; const M = w1bpMats(); if (!W1BP.sc) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = W1BP.sc = new THREE.InstancedMesh(g, M.scorch, W1BPS.cap);
    m.count = 0; m.frustumCulled = false; m.renderOrder = 3; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'w1bp scorch'; m.userData.w1bp = 1; scene.add(m); }
  const m = W1BP.sc, i = W1BPS.i; W1BPS.i = (i + 1) % W1BPS.cap; m.count = Math.max(m.count, i + 1); _w1bpE.set(0, Math.random() * 6.283, 0); _w1bpQ.setFromEuler(_w1bpE); _w1bpM.compose(_w1bpV.set(x, y + .02 + i * .0004, z), _w1bpQ, new THREE.Vector3(s, 1, s)); m.setMatrixAt(i, _w1bpM); m.instanceMatrix.needsUpdate = true; }
function w1bpBlown(p) { /* a barrel went: fire that burns down, a scorch on the floor under it, a ring of sparks, a little extra brick dust */
  W1BP.blasts++; let gy = p.y - .55; try { gy = groundUnder(p.x, p.z, p.y + .5); } catch (e) {}
  w1bpScorch(p.x, gy, p.z, 3.2 + Math.random() * .8); W1BP.burns.push({ x: p.x, y: gy, z: p.z, t: 0, T: W1BPS.burnT, acc: 0, sm: 0, pts: [0, 1, 2].map(() => [rand(-.7, .7), rand(-.7, .7)]) });
  try { ringFx(_w1bpV.set(p.x, gy + .3, p.z).clone(), { kind: 'impact', r: 4.2, T: .5, normal: new THREE.Vector3(0, 1, 0), tint: [2.2, 1.2, .5], sparks: 26 }); } catch (e) {}
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; puff(_w1bpV.set(p.x, gy + .4, p.z), new THREE.Vector3(Math.cos(a) * rand(9, 15), rand(2, 6), Math.sin(a) * rand(9, 15)), rand(.35, .6), .09, .03, facH(0xfff0b0), facH(0xff7a20), true, 1, 1.2, -14); } }
function w1bpBurnTick(dt) { for (let i = W1BP.burns.length - 1; i >= 0; i--) { const B = W1BP.burns[i]; B.t += dt; const u = B.t / B.T; if (u >= 1) { W1BP.burns.splice(i, 1); continue; }
    const k = (1 - u) * (1 - u); B.acc += dt * 26 * k; while (B.acc >= 1) { B.acc--; const q = B.pts[Math.floor(Math.random() * 3)]; fireEmit(B.x + q[0], B.y + .1, B.z + q[1], .6 + k * .9); }
    B.sm += dt * 3 * (.4 + k); while (B.sm >= 1) { B.sm--; puff(_w1bpV.set(B.x + rand(-.5, .5), B.y + .9, B.z + rand(-.5, .5)), new THREE.Vector3(rand(-.2, .2), rand(.8, 1.6), rand(-.2, .2)), rand(1.6, 2.6), .5, 1.8, facH(0x3a3236), facH(0x151216), false, .5, .4, .5); } } }
// ---- BRICKS: the breakable cells (family 'w1brk', the game's own block system)
const W1BRK = { fam: 'w1brk', col: 0xffeadb, n: 0 };
function w1bpBrickGeo() { /* a .5 m brick = the kit's cell box (24 vertices, 6 faces): BLOCK FACES draws only its EXPOSED faces (2 tris each); the look shader rounds its
  edges (bevTag) and the painted face carries the chips + mortar. (The chipped 108-tri shape drew every face of every brick: ~180k tris for the sheet's walls.) */
  return bevTag(new THREE.BoxGeometry(CELL * .985, CELL * .985, CELL * .985)); }
function w1bpBrickFam() { if (FAM[W1BRK.fam]) return FAM[W1BRK.fam]; const t = texL.load('./textures/w1/brick_orange.webp?v=' + BUILD); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(1.05, .8, .62), roughness: .82, metalness: .04 });   /* (Dec 20, the layout worker: warm ORANGE that pops, not dark red) */ mat.name = 'w1bp brick'; glowPatch(mat, { cells: 1 }); cellRot(mat);   /* = the kit's orange cells' patch chain: one program */
  const m = new THREE.InstancedMesh(w1bpBrickGeo(), mat, 1); m.count = 0; m.userData.by = []; FAM[W1BRK.fam] = m; try { FAMCOL[W1BRK.fam] = 0xd8783a; } catch (e) {} return m; }
/* a brick WALL / block in world metres (snapped to the .5 m cells): x0..x1, z0..z1, y0..y1; o.gaps(i, j, k) -> true leaves a hole (a ragged top, a broken corner) */
function w1bpWall(x0, z0, x1, z1, y0, y1, o = {}) { w1bpBrickFam(); const sid = nextSid++, I0 = Math.round(x0 / CELL), I1 = Math.round(x1 / CELL), J0 = Math.round(y0 / CELL), J1 = Math.round(y1 / CELL), K0 = Math.round(z0 / CELL), K1 = Math.round(z1 / CELL); let n = 0;
  for (let i = I0; i < I1; i++) for (let j = J0; j < J1; j++) for (let k = K0; k < K1; k++) { if (o.gaps && o.gaps(i - I0, j - J0, k - K0, I1 - I0, J1 - J0, K1 - K0)) continue; const f = (o.fam && o.fam(i - I0, j - J0, k - K0, I1 - I0, J1 - J0, K1 - K0)) || W1BRK.fam; addCell(i, j, k, f === W1BRK.fam ? W1BRK.col : (FAMCOL[f] ?? 0x5b5162), sid, f); n++; }
  if (o.anchorBase) { const S = structs.get(sid); if (S) for (const K of S) { const c = cells.get(K); if (c) c.anchored = c.j === J0; } }   /* a FLOATING deck (a gravity body, no STATIC under it): only the bottom course holds */
  W1BRK.n += n; try { cellsDirty(); } catch (e) {} return { sid, n }; }
// ================================================================ SUB-ASSEMBLIES (parts snapped together; world metres, quarter turns, every one a pure builder)
const w1bpH = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
/* BARRIER RUN: a brick barrier from (x, z) along +x or +z, len m, 1 m thick, o.h m tall (3), a RAGGED top (bricks knocked off the top courses), an end POST at each
   end (o.posts: 'both' | 'start' | 'end' | 'none'). Breakable: it opens a path / a shortcut and stays open. -> { wall, posts } */
function w1bpBarrier(x, z, len, ax = 'x', o = {}) { const t = o.t || 1, h = o.h || 3, seed = o.seed || 1, gx = ax === 'x';
  const [x0, z0, x1, z1] = gx ? [x, z - t / 2, x + len, z + t / 2] : [x - t / 2, z, x + t / 2, z + len];
  const wall = w1bpWall(x0, z0, x1, z1, 0, h, { gaps: (i, j, k, I, J, K) => { const a = gx ? i : k, hh = w1bpH(a + seed * 31, k + i, seed); return (j === J - 1 && hh < .34) || (j === J - 2 && hh < .07 && w1bpH(a, 9, seed) < .5) || (o.gaps && o.gaps(i, j, k, I, J, K)); } });
  const P = o.posts || 'both', posts = [], at = s => gx ? [x + (s ? len + .3 : -.3), z] : [x, z + (s ? len + .3 : -.3)];
  for (const e of [0, 1]) if (P === 'both' || P === (e ? 'end' : 'start')) { const [px, pz] = at(e); posts.push(w1bpPlace('post', px, 0, pz, 0, { col: o.col })); }
  return { wall, posts }; }
/* CORNER (an L: a run along +x, then one along +z from its end; one shared post at the corner) and a T (a run along +x, a stem along +z from its middle) */
function w1bpBarrierL(x, z, la, lb, o = {}) { const A = w1bpBarrier(x, z, la, 'x', Object.assign({}, o, { posts: 'start' })), c = w1bpPlace('post', x + la + .3, 0, z, 0, { col: o.col }), B = w1bpBarrier(x + la + .3, z + .3, lb, 'z', Object.assign({}, o, { posts: 'end', seed: (o.seed || 1) + 7 }));
  return { A, B, posts: [...A.posts, c, ...B.posts] }; }
function w1bpBarrierT(x, z, la, lb, o = {}) { const A = w1bpBarrier(x, z, la, 'x', o), B = w1bpBarrier(x + Math.round(la / 2), z + .5, lb, 'z', Object.assign({}, o, { posts: 'end', seed: (o.seed || 1) + 3 })); return { A, B }; }
/* THE BLASTED BUILDING CORNER: two 1 m walls meeting at (x, z) (the building to -x / -z), purple stone outside, orange brick inside, a stone footing; the corner
   BLOWN OUT in a wedge that widens upward (jagged), REBAR bursting from the break, RUBBLE + a scorch at its foot. -> { wall, rebar } */
function w1bpBlastCorner(x, z, o = {}) { const W = o.w || 7, D = o.d || 6, H = o.h || 7, seed = o.seed || 2, c = .5;
  const brk = (wx, wy, wz) => { const r = (x - wx) + (z - wz), j = w1bpH(Math.floor(wx * 2), Math.floor(wy * 2), Math.floor(wz * 2) + seed); return r < .6 + wy * .55 + j * .9 && wy > .9 || (r < 1.4 + j * .6 && wy > 2.2 && wy < 3.4); };
  const fam = (wx, wy, wz, outer) => wy < 1 ? 'stone' : outer ? 'stone' : W1BRK.fam;
  const run = (x0, z0, x1, z1, outerAxis) => w1bpWall(x0, z0, x1, z1, 0, H, { gaps: (i, j, k) => brk(x0 + (i + .5) * c, (j + .5) * c, z0 + (k + .5) * c),
    fam: (i, j, k, I, J, K) => fam(0, (j + .5) * c, 0, outerAxis === 'z' ? k === K - 1 : i === I - 1) });
  const a = run(x - W, z - 1, x, z, 'z'), b = run(x - 1, z - D, x, z - 1, 'x'), rebar = [];
  for (let i = 0; i < 4; i++) { const yy = 1.4 + i * 1.3, rr = .9 + yy * .55; rebar.push(w1bpPlace('rebar', x - .3 - (i % 2 ? rr : .2), yy, z - .3 - (i % 2 ? .2 : rr), i % 2 ? 0 : -Math.PI / 2, { seed: i + 1, solid: false })); }
  const ru = w1bpPlace('rubble', x + .9, 0, z + .9, .6, { seed: 3 }); w1bpScorch(x + .4, 0, z + .4, 3.4); return { a, b, rebar, rubble: ru }; }
/* LAMP RUN: lamps every `every` m from (x0, z0) to (x1, z1), heads toward the side o.ry faces, CABLES strung lamp head to lamp head (sagging, data beads) */
function w1bpLampRun(x0, z0, x1, z1, every = 16, o = {}) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / every)), ry = o.ry || 0, lamps = [], heads = [];
  for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, col = o.cols ? o.cols[i % o.cols.length] : (o.col || 'cyan');
    lamps.push(w1bpPlace('lamp', x, 0, z, ry, { col })); heads.push([x + Math.sin(ry) * .2, 5.05, z + Math.cos(ry) * .2]); }
  const spans = []; for (let i = 0; i < n; i++) spans.push([heads[i], heads[i + 1], 1 + L / n * .04, i % 2 ? 'cyan' : 'pink']); const cab = spans.length ? w1bpCables(spans) : null; return { lamps, cab }; }
/* CRATE STACK: a perch climb, 3 + 2 + 1 crates (1.1 m steps: each a standing jump, 2.2 m), the LOOT crate on top (3 hits / a blast: its lid flips, loot pops) */
function w1bpCrateStack(x, z, ry = 0, o = {}) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), P = (lx, ly) => { const v = new THREE.Vector3(lx, 0, 0).applyQuaternion(q); return [x + v.x, ly, z + v.z]; }, out = [];
  for (const lx of [-1.25, 0, 1.25]) { const [a, y, b] = P(lx, 0); out.push(w1bpPlace('crate', a, y, b, ry, { col: lx ? 'cyan' : 'pink' })); }
  for (const lx of [-.62, .62]) { const [a, y, b] = P(lx, 1.1); out.push(w1bpPlace('crate', a, y, b, ry, { col: 'pink' })); }
  { const [a, y, b] = P(0, 2.2); out.push(w1bpPlace('crate', a, y, b, ry, { loot: true })); } return out; }
/* HOLO KIOSK: a holo sign, a vent behind it, two bollards in front, a crate at its side, a puddle at its feet */
function w1bpKiosk(x, z, ry = 0, o = {}) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), at = (lx, lz) => { const v = new THREE.Vector3(lx, 0, lz).applyQuaternion(q); return [x + v.x, z + v.z]; }, pl = (id, lx, lz, oo, r = ry) => { const [a, b] = at(lx, lz); return w1bpPlace(id, a, o.y || 0, b, r, oo); };
  return [pl('holo', 0, 0, { face: o.face ?? 1 }), pl('vent', 0, -1.7, {}), pl('bollard', -1.15, 1.05, {}), pl('bollard', 1.15, 1.05, { col: 'pink' }), pl('crate', 2.3, -.3, { col: 'cyan' }), pl('puddle', .7, 2.2, { seed: 1 })]; }
/* SCORCH on the survivors: bricks within R + 1.2 of a blast darken toward soot (their tint, the same instance colour the game already keeps per cell) */
function w1bpScorchCells(p, R) { if (!W1BP.scorch) return; const r = R + 1.2, i0 = Math.floor((p.x - r) / CELL), i1 = Math.floor((p.x + r) / CELL), j0 = Math.max(0, Math.floor((p.y - r) / CELL)), j1 = Math.floor((p.y + r) / CELL), k0 = Math.floor((p.z - r) / CELL), k1 = Math.floor((p.z + r) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const c = cells.get(key(i, j, k)); if (!c || c.fam !== W1BRK.fam) continue;
    const d = Math.hypot((i + .5) * CELL - p.x, (j + .5) * CELL - p.y, (k + .5) * CELL - p.z); if (d > r) continue; const f = Math.min(1, Math.max(0, 1 - (d - R * .6) / (r - R * .6))) * .72, prev = c.cc ? c.cc.r : 1, v = Math.min(prev, 1 - f);
    cellTint(c, _w1bpC.setRGB(v, v * .9, v * .86)); } try { cellsDirty(); } catch (e) {} }
// ---- HITS + BLASTS reach the props (a shot: sparks + the part's own reaction; a blast: all in reach react, survivors scorch, a barrel's own blast burns)
function w1bpAt(p, pad = .18) { for (const R of W1BP.recs) { const s = R.st; if (s && p.x > s.min.x - pad && p.x < s.max.x + pad && p.y > s.min.y - pad && p.y < s.max.y + pad && p.z > s.min.z - pad && p.z < s.max.z + pad) return R; } return null; }
function w1bpReact(R, k = 1, from = null) { if (!W1BP.react || !R) return; R.hit = Math.max(R.hit, .5 * k + .2); R.jolt = Math.max(R.jolt, k); R.from = from ? from.clone() : null;
  if (R.id === 'holo') R.glitch = .6 * k; if (R.id === 'lamp' && k > .8 && Math.random() < .35) R.broke = Math.max(R.broke, 1); }
/* the LID's pose: its hinge on the crate's back top edge, flipped open by u (0..1, an overshoot that settles at ~110 deg) */
function w1bpLid(R, u) { const L = R.lid, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R.ry, 0)), e = 1 - Math.pow(1 - u, 3), a = -(e * 1.95 + Math.sin(u * Math.PI) * .25);
  L.p.copy(R.p).add(new THREE.Vector3(0, 1.1, -.6).applyQuaternion(q)); _w1bpE.set(a, 0, 0); L.ry = R.ry; w1bpPose(L, _w1bpQ.clone().setFromEuler(_w1bpE)); }
/* ONE HIT on a part (a shot, her melee, a blast): its reaction, its sparks; a LOOT crate counts it down and pops open (the game's loot roll) */
function w1bpHit(R, k, p, src) { w1bpReact(R, k, p); if (src !== 'blast') w1bpSparks(p, null, R.id === 'rubble' ? 3 : src === 'melee' ? 10 : 7, R.id === 'holo' ? 0x60f0ff : 0xffc060);
  if (src === 'melee') { try { sfxSet(R.id === 'rubble' ? 'stone' : 'imp_metal', .6, .9, 1.1); } catch (e) {} R.jolt = Math.max(R.jolt, 1.3); }
  if (R.lid && R.open === 0 && (R.hp -= src === 'blast' ? 3 : 1) <= 0) { R.open = .001; R.tags = R.tags.filter(t => t !== 'pickup');
    const c = R.p.clone().add(new THREE.Vector3(0, 1.2, 0)); try { lootRoll(c, 'crate'); } catch (e) {} w1bpSparks(c, null, 18, 0x60f0ff); try { ringFx(c.clone(), { kind: 'pulse', r: 1.6, T: .6, tint: [.5, 1.6, 2] }); } catch (e) {} try { sfxSet('imp_metal', .8, .7, .9); } catch (e) {} } }
/* her MELEE: the sweep's points this frame against the parts' boxes (09 melSweep keeps them in m.last); once per part per attack */
function w1bpMelee(m) { if (!m || !m.last || !W1BP.recs.length) return 0; let n = 0; for (const b of m.last) { const R = w1bpAt(b, .15); if (R && !m.hitT.has(R)) { m.hitT.set(R, m.t); w1bpHit(R, 1, b, 'melee'); n++; } } return n; }
/* a broken barrier leaves RUBBLE at its foot (small heaps, visual only: she can stand in them), at most W1BPS.rub */
function w1bpRubble(p, gone) { const n = Math.min(3, Math.floor(gone / 10) + 1); for (let i = 0; i < n && (W1BP.rubN || 0) < W1BPS.rub; i++) { let gy = 0; const x = p.x + rand(-1.6, 1.6), z = p.z + rand(-1.6, 1.6); try { gy = groundUnder(x, z, p.y + .5); } catch (e) {}
    const R = w1bpPlace('rubble', x, gy, z, rand(0, 6.28), { seed: 3, solid: false, scale: rand(.45, .75), tags: [] }); if (R) W1BP.rubN = (W1BP.rubN || 0) + 1; } }
function w1bpSparks(p, dir, n = 8, col = 0xffd890) { for (let i = 0; i < n; i++) { const v = new THREE.Vector3(rand(-1, 1), rand(-.2, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(3, 7)); if (dir) v.addScaledVector(dir, -rand(2, 4));
    puff(p, v, rand(.18, .35), .06, .02, facH(0xffffff), facH(col), true, 1, 1.5, -10); } }
if (W1BP.act) {
  bulletHit = (f => function (p, dir, dmg) { try { if (W1BP.recs.length) { const R = w1bpAt(p) || (GF.local && typeof gfW === 'function' ? w1bpAt(gfW(p, new THREE.Vector3())) : null); if (R) { w1bpHit(R, .6, p, 'shot'); if (R.id === 'rubble') puff(p, new THREE.Vector3(0, .6, 0), .9, .2, .9, facH(0xb89a80), facH(0x6a5a50), false, .6, 2);
        return R.id === 'rubble' ? 'stone' : 'block_metal'; } } } catch (e) { if (!W1BP.err) W1BP.err = 'hit ' + e.message; } return f.apply(this, arguments); })(bulletHit);
  explode = (f => function (p0, R = 2.3, power = 1) { let nb = 0; const p = p0 && GF.local && typeof gfW === 'function' && p0.y < 30 ? gfW(p0, new THREE.Vector3()) : p0;   /* (a point in her local frame while a body owns her: the decks are 60 m up) */ try { if (W1BRK.n) { const r = R + CELL, i0 = Math.floor((p.x - r) / CELL), i1 = Math.floor((p.x + r) / CELL), j0 = Math.max(0, Math.floor((p.y - r) / CELL)), j1 = Math.floor((p.y + r) / CELL), k0 = Math.floor((p.z - r) / CELL), k1 = Math.floor((p.z + r) / CELL);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const c = cells.get(key(i, j, k)); if (c && c.fam === W1BRK.fam) nb++; } } } catch (e) {}
    const out = f.apply(this, arguments);
    try { for (const Q of W1BP.recs.slice()) { const d = Q.p.distanceTo(p); if (d < R + 2.5) w1bpHit(Q, Math.min(1.4, 1.6 - d / (R + 2.5)), p, 'blast'); }
      if (nb) { let left = 0; const r = R + CELL; for (let i = Math.floor((p.x - r) / CELL); i <= Math.floor((p.x + r) / CELL); i++) for (let j = Math.max(0, Math.floor((p.y - r) / CELL)); j <= Math.floor((p.y + r) / CELL); j++) for (let k = Math.floor((p.z - r) / CELL); k <= Math.floor((p.z + r) / CELL); k++) { const c = cells.get(key(i, j, k)); if (c && c.fam === W1BRK.fam) left++; }
        const gone = nb - left; W1BRK.n = Math.max(0, W1BRK.n - gone); if (gone > 0) for (let i = 0; i < Math.min(26, 6 + gone); i++) puff(_w1bpV.set(p.x + rand(-R, R) * .6, Math.max(.3, p.y + rand(-.5, 1.2)), p.z + rand(-R, R) * .6), new THREE.Vector3(rand(-2, 2), rand(.4, 2), rand(-2, 2)), rand(1.4, 2.4), .5, R * .9, facH(0xc89a78), facH(0x6a5248), false, .6, 1.3, .25);   /* BRICK DUST */
        w1bpScorchCells(p, R); if (gone >= 6) w1bpRubble(p, gone); } w1bpShellCheck(); } catch (e) { if (!W1BP.err) W1BP.err = 'blast ' + e.message; } return out; })(explode);
  melSweep = (f => function (m) { const r = f.apply(this, arguments); try { w1bpMelee(m); } catch (e) { if (!W1BP.err) W1BP.err = 'melee ' + e.message; } return r; })(melSweep);
  barrelBreak = (f => function (b) { try { if (b && b.alive === false && (W1BP.recs.length || W1.on)) w1bpBlown(b.pos); }   /* (a real barrel: the warm-up's rehearsal hands a bare { pos, ry }) */ catch (e) {} return f.apply(this, arguments); })(barrelBreak);
  /* the WARM-UP group: one instance of every part's every layer + a brick + the scorch pool, in the scene from load, so the loader compiles them (0 in play) */
  setTimeout(() => { try { w1bpBrickFam(); const wg = new THREE.Group(); wg.name = 'w1bp warm'; wg.position.set(0, -60, 0); wg.visible = false;
      const M = w1bpMats(), tg = w1bpPrep(new THREE.BoxGeometry(.1, .1, .1), -1, [1, 1, 1]);   /* a program = material + instancing (+ instance colour): one tiny instance per variant the pools draw with */
      for (const [mat, ic, sh] of [[M.body, 0, 1], [M.wet, 0, 0], [M.glow, 1, 0], [M.holo, 1, 0]]) { const w = new THREE.InstancedMesh(tg, mat, 1); w.setMatrixAt(0, new THREE.Matrix4()); if (ic) w.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); w.castShadow = !!sh; w.receiveShadow = !!sh; wg.add(w); }
      const b = new THREE.InstancedMesh(FAM[W1BRK.fam].geometry, FAM[W1BRK.fam].material, 1); b.setMatrixAt(0, new THREE.Matrix4()); b.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); b.castShadow = true; wg.add(b);
      { const S = famMesh('stone'), w = new THREE.InstancedMesh(S.geometry, S.material, 1); w.setMatrixAt(0, new THREE.Matrix4()); w.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); w.castShadow = true; wg.add(w); }   /* the blasted corner's stone face (the kit's stone cells) */
      wg.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.scorch, 1)); scene.add(wg); W1BP.warm = wg; } catch (e) { W1BP.err = 'warm ' + e.message; console.warn('w1bp warm', e); } }, 0);
}
// ---- THE TICK: lamp flicker, fans, holo flicker + scroll, cable beads, jolts, burns
/* W1 BRICK GRAFFITI: the accent layer's density for the BRICK material only (its own uAc0.x, a uniform: no program change); re-applied once a second (it compiles late) */
/* W1 BRICK NIGHT WARMTH: the brick material's own emissive (a uniform: no program change) rises with the evening / night, so the orange still pops under World 1's
   dark night light (the layout worker, Dec 20: 'it reads dark red / brown'); its colour is the brick's own warm orange */
const W1BRKW = { col: new THREE.Color(.19, .075, .022), eve: .45 };   /* (a first .3 / .12 / .035 flattened the paint into one glowing orange) */
function w1bpWarm() { const F = FAM[W1BRK.fam]; if (!F) return; let k = 0; try { k = W1BP.nightW ? Math.max(TIME.f, TIME.e * W1BRKW.eve) : 0; } catch (e) {} F.material.emissive.copy(W1BRKW.col).multiplyScalar(k); }
function w1bpGraf() { const F = FAM[W1BRK.fam]; if (!F) return; try { const u = renderer.properties.get(F.material).uniforms; if (!u || !u.uAc0) return; const v = u.uAc0.value; if (F.userData.acD == null) F.userData.acD = v.x; v.x = W1BP.graf ? F.userData.acD : 0; } catch (e) {} }
function w1bpTick(dt) { W1BP.t += dt; const t = W1BP.t, M = W1BP.M; if (!M) return; if ((W1BP.lT = (W1BP.lT || 0) - dt) <= 0) { W1BP.lT = .25; w1bpLod(); } if ((W1BP.gT = (W1BP.gT || 0) - dt) <= 0) { W1BP.gT = 1; w1bpGraf(); w1bpShellCheck(); } w1bpWarm();
  for (const R of W1BP.recs) { const id = R.id;
    if (R.jolt > .01) { R.jolt = Math.max(0, R.jolt - dt * 3.2); const a = Math.sin(t * 38 + R.ph) * R.jolt * (id === 'crate' ? .05 : id === 'lamp' ? .025 : .035); _w1bpE.set(a, 0, a * .7); w1bpPose(R, _w1bpQ.clone().setFromEuler(_w1bpE)); }
    else if (R.jolt !== 0) { R.jolt = 0; w1bpPose(R); }
    R.hit = Math.max(0, R.hit - dt);
    if (id === 'lamp') { const C = W1BPC[R.o.col || 'cyan']; let k = 1; if (W1BP.flick) { const s = Math.sin(t * 1.3 + R.ph), n = Math.sin(t * 23 + R.ph * 3) * Math.sin(t * 7.1 + R.ph);
        if (R.broke) k = n > .2 ? .15 : (Math.sin(t * 60 + R.ph) > 0 ? 1 : .55); else if (s > .985) k = n > 0 ? .25 : 1; else k = .92 + .08 * Math.sin(t * 9 + R.ph); }
      if (R.hit > 0) k *= Math.sin(t * 70) > 0 ? 1.4 : .1; w1bpTint(R, 'glow', [1, 1, 1], k); }
    else if (id === 'holo') { let k = .85 + .15 * Math.sin(t * 5 + R.ph); if (W1BP.flick && Math.sin(t * .7 + R.ph) > .97) k *= Math.sin(t * 90) > 0 ? .3 : 1; if (R.glitch > 0) { R.glitch -= dt; k *= Math.random() < .5 ? .15 : 1.3; }
      w1bpTint(R, 'holo', [1, 1, 1], k); w1bpTint(R, 'glow', [1, 1, 1], .8 + .2 * k); }
    else if (id === 'post') { const ph = (t * .9 + R.ph) % 1, k = R.hit > 0 ? (Math.sin(t * 50) > 0 ? 2 : .3) : ph < .12 ? 1.6 : ph < .5 ? .35 + .65 * Math.max(0, 1 - (ph - .12) * 4) : .3; w1bpTint(R, 'glow', [1, 1, 1], k); }
    else if ((id === 'bollard' || id === 'crate' || id === 'vent') && (R.hit > 0 || R.lit !== 1)) { const k = R.hit > 0 ? (Math.sin(t * 50) > 0 ? 1.8 : .3) : 1; R.lit = R.hit > 0 ? 0 : 1; w1bpTint(R, 'glow', [1, 1, 1], k); }
    if (R.lid && R.open > 0 && R.open < 1) { R.open = Math.min(1, R.open + dt * 2.6); w1bpLid(R, R.open); }
    if (R.fan) { R.fan.spin = (R.fan.spin || 0) + dt * (R.hit > 0 ? 1.5 : 9); _w1bpE.set(0, R.fan.spin, 0); _w1bpQ.setFromEuler(_w1bpE); _w1bpM.compose(R.fan.p, _w1bpQ, _w1bpS); const m = R.fan.Kd.meshes.body; m.setMatrixAt(R.fan.i, _w1bpM); m.instanceMatrix.needsUpdate = true;
      R.steam = (R.steam || Math.random() * 2) - dt; if (R.steam <= 0) { R.steam = rand(.25, .6); puff(_w1bpV.set(R.p.x + rand(-.3, .3), R.p.y + .6, R.p.z + rand(-.3, .3)), new THREE.Vector3(rand(-.15, .15), rand(1.2, 2), rand(-.15, .15)), rand(1.6, 2.4), .3, 1.4, facH(0xb8b0c8), facH(0x4a4458), false, .35, .6, .6); } } }
  if (W1BP.cables) for (const S of W1BP.cables) { S.curves.forEach((C, i) => { for (let k = 0; k < 2; k++) { const u = ((t * 6 / C.L + k * .5 + i * .37) % 1), p = C.c.getPoint(u), tg = C.c.getTangent(u); _w1bpQ.setFromUnitVectors(_w1bpV.set(0, 0, 1), tg); _w1bpM.compose(p, _w1bpQ, _w1bpS); S.beads.setMatrixAt(i * 2 + k, _w1bpM); } });
    S.beads.instanceMatrix.needsUpdate = true; }
  w1bpBurnTick(dt); }
// ---- cost: per part = its draws (one per layer pool, all its instances) + its triangles per instance
function w1bpCost() { const out = {}; for (const Kd of Object.values(W1BP.K)) { if (!Kd.n) continue; out[Kd.key] = { n: Kd.n, draws: Object.keys(Kd.meshes).length, tris: Math.round(Kd.tris) }; }
  if (W1BP.cables) W1BP.cables.forEach((S, i) => out['cables' + i] = { n: S.curves.length, draws: Object.keys(S.meshes).length + 1, tris: Math.round(S.tris) });   if (FAM[W1BRK.fam]) { const g = FAM[W1BRK.fam].geometry; out.brick = { n: W1BRK.n, draws: '1 per 32 m square (exposed faces, 2 tris each)', tris: Math.round((g.index ? g.index.count : g.attributes.position.count) / 3) }; } return out; }
// ================================================================ SECTOR 01 PLACEMENTS (?sb=world1 only, not neon01: agreed with the layout worker, Dec 20). The sector's own
// frame (12s_world1 W1Base: +Z north, the BOULEVARD x -114 +- 12, the crossroads at (-114, -114), the cross street z -114 +- 9); placed through secTf / S.O / S.rot from a
// chain on the table's T.decorate (never replacing it). Kept clear: the start bridge (z < -234), the 9 m teaching wall (z -184..-176), 6 m round the fight1 drain.
// Perf MISC: W1 STREET PROPS ON / OFF (reload).
const W1BPT_S01 = { hold: true,   /* (Dec 20, the layout worker) ON HOLD: Sector 01 becomes an archipelago of floating platforms (docs/WORLD1_ARCHIPELAGO.md); the streets go, so nothing is placed until the new table */
  lamps: { xs: [[-127, Math.PI / 2], [-101, -Math.PI / 2]], zs: [-232, -216, -200, -168, -152, -136], cols: ['cyan', 'pink'], gap: [-184, -176] },   /* (a) both frontages, heads over the street */
  fight1: { bollards: [[-125.5, -122], [-102.5, -122], [-125.5, -106], [-102.5, -106], [-124, -122], [-104, -106]], crates: [[-106, -120.5, 0], [-122, -107.5, Math.PI / 2]] },   /* (b) the crossroads corners + 2 covers, the drain clear */
  barrier: { x: -155, z0: -123, z1: -105, barrel: [-153.6, -110] },   /* (c) the OPTIONAL shortcut, full width across the street west of the crossroads */
  kiosk: [-100, -126, 0],   /* (d) the SE corner, off her line north */
  puddles: [[-110, -210, 0, .4], [-118.5, -160, 2, -.3], [-108, -141, 1, 1.2], [-116, -101, 3, .2]] };   /* (e) sparse */
W1BP.s01 = (() => { try { return localStorage.getItem('jax.w1bpS01') !== 'OFF'; } catch (e) { return true; } })();
function w1bpS01(S) { const T = W1BPT_S01, Y = S.O[1], rot = -S.rot * Math.PI / 2, out = { lamps: [], props: [] };
  const at = (x, z) => secTf(S, x, z), seat = (wx, wz) => { let y = Y; try { y = Math.max(Y, groundUnder(wx, wz, Y + 3)); } catch (e) {} return y; };
  const put = (id, x, z, ry, o) => { const [wx, wz] = at(x, z), R = w1bpPlace(id, wx, seat(wx, wz), wz, ry + rot, o); if (R) out.props.push(R); return R; };
  for (const [x, ry] of T.lamps.xs) { let prev = null; T.lamps.zs.forEach((z, i) => { const R = put('lamp', x, z, ry, { col: T.lamps.cols[i % 2] }); out.lamps.push(R);
      const h = R && [R.p.x + Math.sin(ry + rot) * .2, R.p.y + 5.05, R.p.z + Math.cos(ry + rot) * .2]; if (prev && h && !(prev.z < T.lamps.gap[0] && z > T.lamps.gap[1])) (out.spans || (out.spans = [])).push([prev.h, h, 1.4, i % 2 ? 'cyan' : 'pink']); prev = { z, h }; }); }
  if (out.spans) out.cab = w1bpCables(out.spans);
  for (const [x, z] of T.fight1.bollards) put('bollard', x, z, 0, { col: (x + z) % 2 ? 'pink' : undefined });
  for (const [x, z, ry] of T.fight1.crates) put('crate', x, z, ry, { col: 'cyan' });
  { const B = T.barrier, a = at(B.x, B.z0), b = at(B.x, B.z1), gx = Math.abs(a[1] - b[1]) < .01; out.barrier = gx ? w1bpBarrier(Math.min(a[0], b[0]), a[1], Math.abs(a[0] - b[0]), 'x', { seed: 5 }) : w1bpBarrier(a[0], Math.min(a[1], b[1]), Math.abs(a[1] - b[1]), 'z', { seed: 5 });
    const [bx, bz] = at(...B.barrel); addBarrel(bx, bz, seat(bx, bz)); }
  { const [x, z, ry] = T.kiosk, [wx, wz] = at(x, z); out.kiosk = w1bpKiosk(wx, wz, ry + rot, { face: 1, y: seat(wx, wz) }); }
  for (const [x, z, seed, ry] of T.puddles) put('puddle', x, z, ry, { seed });
  W1BP.S01 = out; return out; }
if (W1BP.s01 && !W1BPT_S01.hold && /[?&]sb=world1\b/.test(location.search) && !neon01 && typeof W1T !== 'undefined') { const prev = W1T.decorate;
  W1T.decorate = function (S) { const r = prev ? prev.apply(this, arguments) : undefined; try { w1bpS01(S); } catch (e) { W1BP.err = 's01 ' + (e && e.message); console.warn('w1bp s01', e); } return r; }; }
// ================================================================ THE PROPELLER (?sb=world1&w1layout=PROP; the layout worker's spots, Dec 20, docs/WORLD1_PROPELLER.md): rows in each
// BLADE'S OWN FRAME, (a, b) metres from its face centre along u / v (12s_world1 w1Blade(id, face)), standing along its normal. Flat blades only (purple, yellow):
// the walls (green, orange) take none (the debris falls along world -Y). PURPLE: a lamp street from the start pad (b -32) north to fight1 (0, -12), bollards + crate
// covers round fight1 (6 m clear of the drain), the GENERATOR'S BRICK SHELL round the layout's seal (10 x 7 x 10 at (0, +12)): 1 m walls + a roof of breakable bricks,
// two barrels at its south face; a blast that opens a hole low in it emits secEmit(S, 'w1bpSeal', { open: true }) (the layout's own seal opens on any blast within
// R + 6 m of it, so the two agree); puddles, a kiosk. YELLOW: lamps at the deck's corners (heads to the centre), a crate stack (a perch) and a puddle, clear of the plates,
// the ziggurat and the generator. The pink tower (22, -20) and the hub channel (0, +32) kept clear.
const W1BPT_PROP = {
  purple: { face: '+y', lamps: [[-7, -29, 'cyan'], [7, -29, 'pink'], [-7, -20, 'pink'], [7, -20, 'cyan']], bollards: [[-6, -18], [6, -18], [-6, -6], [6, -6], [-8.5, -12], [8.5, -12]],
    crates: [[-10.5, -8, 0, 'cyan'], [10, -16.5, Math.PI / 2, 'pink']], shell: { a0: -6, a1: 6, b0: 6, b1: 18, h: 7.5 }, barrels: [[-2.2, 4.6], [2.8, 4.8]], puddles: [[3.5, -25, 1, .3], [-4, -16.5, 3, -.6]], kiosk: [-20, 10, Math.PI / 2] },
  yellow: { face: '+y', lamps: [[-28, -28, 'cyan'], [28, -30, 'pink'], [-28, 28, 'pink'], [30, 6, 'cyan']], stack: [-24, 14, 0], puddles: [[6, -14, 0, .8]],
    holos: [[-28, 6, Math.PI / 2, 2], [-6, -29, 0, 0]], edge: { inset: 1.2, cols: ['amber', 'cyan'] } } };   /* + accent glows: two holo signs, a lit kerb line round the deck's edge (amber / cyan, broken into dashes) */
function w1bpProp(S) { const T = W1BPT_PROP, out = { recs: [], blades: {} }, B = id => typeof w1Blade === 'function' ? w1Blade(id, T[id].face) : null;
  for (const id of ['purple', 'yellow']) { const F = B(id); if (!F) { out.blades[id] = 'no frame'; continue; } const O = new THREE.Vector3(...F.origin), U = new THREE.Vector3(...F.u), V = new THREE.Vector3(...F.v);
    const W = (a, b) => O.clone().addScaledVector(U, a).addScaledVector(V, b), ryOf = (a, b) => Math.atan2(-a * U.x - b * V.x, -a * U.z - b * V.z);   /* a head turned to the blade's centre */
    const put = (k, a, b, ry, o = {}) => { const w = W(a, b), R = w1bpPlace(k, w.x, w.y, w.z, ry, o); if (R) out.recs.push(R); return R; }, D = T[id]; out.blades[id] = { origin: F.origin, n: F.n };
    const heads = []; for (const [a, b, col] of D.lamps) { const ry = id === 'purple' ? (a < 0 ? Math.PI / 2 : -Math.PI / 2) : ryOf(a, b), R = put('lamp', a, b, ry, { col }); if (R) heads.push([R, a, b]); }
    if (id === 'purple') { const sp = []; for (const s of [-1, 1]) { const L = heads.filter(h => Math.sign(h[1]) === s).sort((p, q) => p[2] - q[2]); for (let i = 1; i < L.length; i++) { const hd = R => [R.p.x + Math.sin(R.ry) * .2, R.p.y + 5.05, R.p.z + Math.cos(R.ry) * .2]; sp.push([hd(L[i - 1][0]), hd(L[i][0]), .9, s > 0 ? 'cyan' : 'pink']); } }
      if (heads.length >= 4) { const hd = R => [R.p.x + Math.sin(R.ry) * .2, R.p.y + 5.05, R.p.z + Math.cos(R.ry) * .2]; sp.push([hd(heads[2][0]), hd(heads[3][0]), 2.2, 'pink']); } if (sp.length) out.cab = w1bpCables(sp);   /* the two runs + one across the street */
      for (const [a, b] of D.bollards) put('bollard', a, b, 0, { col: a > 0 ? 'pink' : undefined }); for (const [a, b, ry, col] of D.crates) put('crate', a, b, ry, { col });
      { const Q = D.shell, p0 = W(Q.a0, Q.b0), p1 = W(Q.a1, Q.b1), x0 = Math.min(p0.x, p1.x), x1 = Math.max(p0.x, p1.x), z0 = Math.min(p0.z, p1.z), z1 = Math.max(p0.z, p1.z), y0 = O.y, y1 = O.y + Q.h, t = 1;
        const sh = out.shell = w1bpWall(x0, z0, x1, z1, y0, y1, { anchorBase: true, gaps: (i, j, k, I, J, K) => { const edge = i < 2 || i >= I - 2 || k < 2 || k >= K - 2; if (j === J - 1) return w1bpH(i, k, 3) < .12; return !edge; } });   /* 1 m walls, a roof course, a few roof bricks knocked off */
        sh.base = Math.round(y0 / CELL); const set0 = structs.get(sh.sid) || new Set(); sh.n0 = set0.size; sh.lowN0 = 0; for (const K of set0) { const c = cells.get(K); if (c && c.j < sh.base + 5) sh.lowN0++; } sh.open = false; W1BP.shell = sh; W1BP.shellS = S;
        for (const [a, b] of D.barrels) { const w = W(a, b); addBarrel(w.x, w.z, w.y); } }
      for (const [a, b, seed, ry] of D.puddles) put('puddle', a, b, ry, { seed }); { const [a, b, ry] = D.kiosk, w = W(a, b); out.kiosk = w1bpKiosk(w.x, w.z, ry, { face: 0, y: w.y }); } }
    if (id === 'yellow') { const [a, b, ry] = D.stack, w = W(a, b); out.stack = w1bpCrateStack(w.x, w.z, ry); for (const R of out.stack) { R.p.y += w.y; if (R.st) { R.st.min.y += w.y; R.st.max.y += w.y; } w1bpPose(R); if (R.lid) w1bpLid(R, 0); }
      for (const [a, b, seed, ry] of D.puddles) put('puddle', a, b, ry, { seed });
      for (const [a, b, ry, face] of D.holos) put('holo', a, b, ry, { face });
      { const K = w1bpKit(), hu = F.half[0] - D.edge.inset, hv = F.half[1] - D.edge.inset, M = w1bpMats(); let k = 0;   /* the lit kerb: dashes 3 m long, 1 m gaps, the deck's own frame */
        for (const [len, along] of [[hu, 'u'], [hv, 'v']]) for (const s of [-1, 1]) for (let t = -len + 1.5; t < len - 1.5; t += 4) { const C = W1BPC[D.edge.cols[k++ % 2]], a = along === 'u' ? t : s * hu, b = along === 'u' ? s * hv : t, w = W(a, b);
          const g = new THREE.BoxGeometry(along === 'u' ? 3 : .12, .05, along === 'u' ? .12 : 3); g.translate(w.x - O.x, .03, w.z - O.z); K.glow.push(w1bpPrep(g, -1, C)); g.dispose(); }
        const G = K.done(); if (G.glow) { const m = new THREE.InstancedMesh(G.glow, M.glow, 1); m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(O.x, O.y, O.z)); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.name = 'w1bp yellow edge'; m.userData.w1bp = 1; scene.add(m); out.edge = m; } } } }
  W1BP.PROP = out; return out; }
/* the shell's state after a blast: a hole in its lower 2.5 m (a cell of the first 5 courses gone) = OPEN, emitted once */
function w1bpShellCheck() { const sh = W1BP.shell; if (!sh || sh.open) return; const set = structs.get(sh.sid); if (!set || set.size >= sh.n0) return; let low = 0; for (const K of set) { const c = cells.get(K); if (c && c.j < sh.base + 5) low++; }
  if (low < sh.lowN0) { sh.open = true; try { secEmit(W1BP.shellS, 'w1bpSeal', { open: true }); } catch (e) {} } }
W1BP.propOn = W1BP.s01 && /[?&]sb=world1\b/.test(location.search) && typeof W1 !== 'undefined' && W1.layout === 'PROPELLER' && !neon01;
// ================================================================ THE PARTS SHEET (?sb=w1props): a shelf of plinths in the void (the city's chunks skipped), labels with each part's cost
if (W1BP.on) { try { QUIET.r = 1e9; } catch (e) {} try { HIVE.built = 1; } catch (e) {} try { SKYLIFE.on = false; } catch (e) {} try { WXC.mode = 'CLEAR'; } catch (e) {}
  genChunkG = function* (cx, cz) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [] }; chunks.set(cx + ',' + cz, ch); ch.skip = 1; return ch; }; }
function w1bpSandbox() { W1BP.built = true; const [X, Z] = W1BP.site, P = player, L = (s, x, y, z, part) => W1BP.lbl.push({ s, p: new THREE.Vector3(X + x, y, Z + z), part });
  /* the floor (a STAND-IN: the slab + street kit are the layout worker's): 2 m pavement + road tiles from the atlas, instanced (1 draw each), a lit kerb */
  { const M = w1bpMats(), tile = (t, w, d, h) => { const K = w1bpKit(); K.box(w - .04, h, d - .04, t, 0, -h / 2, 0, { c: .015 }); return K.done().body; }, mk = (g, list) => { const m = new THREE.InstancedMesh(g, M.body, list.length);
      list.forEach(([x, z], i) => m.setMatrixAt(i, _w1bpM.makeTranslation(X + x, 0, Z + z))); m.receiveShadow = true; m.name = 'w1bp sandbox floor'; scene.add(m); }, pv = [], rd = [];
    for (let x = -30; x < 42; x += 2) { for (let z = -8; z < 4; z += 2) pv.push([x + 1, z + 1]); for (let z = 5; z < 17; z += 2) rd.push([x + 1, z + 1]); for (let z = 18; z < 42; z += 2) pv.push([x + 1, z + 1]); }
    mk(tile(W1BPT.concrete, 2, 2, .2), pv); mk(tile(W1BPT.wet, 2, 2, .16), rd);
    const K = w1bpKit(); K.box(72, .22, .45, W1BPT.metal, 6, .0, 4.5, { c: .04 }); K.gbox(72, .025, .05, W1BPC.cyan, 6, .115, 4.28); K.box(72, .22, .45, W1BPT.metal, 6, .0, 17.5, { c: .04 }); K.gbox(72, .025, .05, W1BPC.pink, 6, .115, 17.72); for (let x = -27; x <= 39; x += 4) K.gbox(2, .015, .14, [1.5, 1.45, 1.7], x, .008, 11);
    const G = K.done(); for (const [l, g] of Object.entries(G)) { const m = new THREE.InstancedMesh(g, M[l], 1); m.setMatrixAt(0, _w1bpM.makeTranslation(X, 0, Z)); if (l !== 'body') m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); m.receiveShadow = true; m.name = 'w1bp sandbox kerb ' + l; scene.add(m); } }
  /* ROW 1 (the shelf, pavement): every part */
  const S = (id, x, z, ry, o, lab) => { const R = w1bpPlace(id, X + x, 0, Z + z, ry, o); if (lab) L(lab, x, (W1BPK[id].box || [0, 1.2])[1] + .5, z, R.Kd.key); return R; };
  w1bpWall(X - 27, Z - 3, X - 24, Z - 2, 0, 2.5, { gaps: (i, j, k, I, J) => j === J - 1 && i === I - 1 }); L('BRICK WALL (breakable cells)', -25.5, 3, -2.5, 'brick');
  w1bpWall(X - 22, Z - 3, X - 21.5, Z - 2.5, 0, .5); L('BRICK (1 cell)', -21.75, 1, -2.75, 'brick');
  addBarrel(X - 18.5, Z - 2.5, 0); L('EXPLOSIVE BARREL (game\'s own)', -18.5, 1.6, -2.5, null);
  S('lamp', -14, -2.5, 0, { col: 'cyan' }, 'LAMP cyan'); S('lamp', -10, -2.5, 0, { col: 'pink' }, 'LAMP pink');
  S('crate', -5.5, -2.5, 0, { col: 'cyan' }, 'CRATE'); S('bollard', -2.5, -2.5, 0, {}, 'BOLLARD'); S('bollard', -1.5, -2.5, 0, { col: 'pink' });
  S('vent', 1.5, -2.5, 0, {}, 'VENT (fan + steam)'); S('rubble', 5.5, -2.5, 0, { seed: 3 }, 'RUBBLE PILE');
  S('holo', 10, -2.5, 0, { face: 0 }, 'HOLO SIGN (arrow)'); S('holo', 13, -2.5, 0, { face: 1 }, 'HOLO SIGN (shop)'); S('holo', 16, -2.5, 0, { face: 2 }); S('holo', 19, -2.5, 0, { face: 3 });
  w1bpCables([[[X - 14, 5.0, Z - 2.5], [X - 10, 5.0, Z - 2.5], .5, 'cyan'], [[X + 22, 4.5, Z - 3], [X + 30, 3.8, Z - 3], 1.1, 'pink'], [[X + 22, 3.6, Z - 3], [X + 30, 4.4, Z - 3], .8, 'cyan']]);
  for (const x of [22, 30]) { const K = w1bpKit(); K.cyl(.09, .11, 5, W1BPT.steel, 0, 2.5, 0, { n: 10 }); K.box(.4, .3, .3, W1BPT.panel, 0, 4.4, 0); const G = K.done(), M = w1bpMats(), m = new THREE.InstancedMesh(G.body, M.body, 1); m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(X + x, 0, Z - 3)); m.castShadow = true; scene.add(m); }
  L('CABLES (data beads)', 26, 5.4, -3, 'cables0');
  S('puddle', 34, 6.5, .3, { seed: 0 }, 'PUDDLE (4 shapes)'); S('puddle', 2, 10, -.4, { seed: 1 }); S('puddle', -8, 7, 0, { seed: 2 }); S('puddle', 32, -1.5, 1.1, { seed: 3 });
  w1bpScorch(X + 37, 0, Z - 2.5, 3); L('SCORCH', 37, .8, -2.5, null);
  /* ROW 2 (the street): the BREAK TEST -- a 6 m barrier wall (3 m, 1 m thick) + a barrel at its foot + a lamp, crate, bollard in reach */
  w1bpWall(X + 4, Z + 13, X + 14, Z + 14, 0, 3, { gaps: (i, j, k, I, J) => j === J - 1 && (i * 7 + k * 3) % 5 === 0 }); L('BREAK TEST: a 10 m barrier, a barrel at its foot', 9, 3.8, 13.5, null);
  addBarrel(X + 6, Z + 12.1, 0); S('crate', 2, 12, 0, { col: 'pink' }); S('bollard', 16, 12, 0); S('lamp', 15.5, 15.5, Math.PI, { col: 'pink' });
  W1BP.test = { barrel: barrels[barrels.length - 1], wallAt: new THREE.Vector3(X + 12, 1.5, Z + 13) };
  /* ROW 3 (the far pavement): the SUB-ASSEMBLIES */
  w1bpBarrier(X - 27, Z + 23, 8, 'x', { seed: 1 }); L('BARRIER RUN (posts, ragged top)', -23, 4.2, 23, null);
  w1bpBarrierL(X - 15, Z + 23, 6, 5, { seed: 4 }); L('BARRIER CORNER', -12, 4.2, 23, null);
  w1bpBarrierT(X - 4, Z + 23, 8, 4, { seed: 6 }); L('BARRIER T', 0, 4.2, 23, null);
  W1BP.test.corner = w1bpBlastCorner(X + 16, Z + 31, { seed: 2 }); L('BLASTED BUILDING CORNER', 12.5, 7.8, 28, null);
  W1BP.test.stack = w1bpCrateStack(X + 24, Z + 26, 0); L('CRATE STACK (loot crate on top)', 24, 3.9, 26, null);
  w1bpKiosk(X + 33, Z + 27, 0, { face: 1 }); L('HOLO KIOSK', 33, 2.8, 27, null);
  W1BP.test.run = w1bpLampRun(X - 26, Z + 39, X + 30, Z + 39, 14, { ry: Math.PI, cols: ['cyan', 'pink'] }); L('LAMP RUN + CABLES', 2, 6.2, 39, null);
  P.pos.set(X, .1, Z + 6); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI; P.safe = P.pos.clone(); P.grounded = true; W1BP.home = P.pos.clone();
  try { ENEMY.on = false; enemyHide(); } catch (e) {} w1bpLook(); w1bpUI();
  { const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, sc, cam) { const o = prev ? prev.apply(this, arguments) : undefined; try { if (cam === camera && !selecting) w1bpLabels(cam); } catch (e) {} return o; }; } }   /* (the labels: at render, with the camera that draws) */
function w1bpLook() { try { ground.visible = false; } catch (e) {} try { TBD.g.visible = false; } catch (e) {} try { for (const S of WSH.list) S.group.visible = false; } catch (e) {} try { for (const g of mtnL) g.visible = false; } catch (e) {} try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}
  if (!W1BP.bg) W1BP.bg = new THREE.Color(0x0c0818); scene.background = W1BP.bg; if (scene.fog) { scene.fog.color.setHex(0x120c22); scene.fog.near = 60; scene.fog.far = 260; } }
function w1bpUI() { if (W1BP.ui) return; const bar = document.createElement('div'); bar.id = 'w1bpui'; bar.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%);z-index:42;display:flex;gap:5px;flex-wrap:wrap;justify-content:center;max-width:96vw;font:800 10px system-ui,sans-serif';
  const B = (lbl, fn) => { const b = document.createElement('button'); b.textContent = lbl; b.style.cssText = 'padding:6px 8px;border-radius:9px;border:1px solid rgba(255,160,80,.55);background:rgba(18,10,8,.8);color:#ffd8b0;letter-spacing:.04em;touch-action:none';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { fn(); } catch (er) { console.warn(er); } }); bar.appendChild(b); return b; };
  B('BLOW THE BARREL', () => { const b = W1BP.test && W1BP.test.barrel; if (b && b.alive) b.fuse = .05; }); B('BLAST THE WALL', () => explode(W1BP.test.wallAt.clone(), 2.3, 1)); B('BLAST THE CORNER', () => explode(new THREE.Vector3(W1BP.site[0] + 15.2, 1.2, W1BP.site[1] + 30.2), 2.3, 1)); B('HIT THE LOOT CRATE', () => { const R = W1BP.test.stack.at(-1); w1bpHit(R, 1, R.p.clone().add(new THREE.Vector3(0, .6, .6)), 'melee'); });
  B('RESET', () => location.reload()); B('DAY', () => setTime('DAY')); B('NIGHT', () => setTime('NIGHT'));
  document.body.appendChild(bar); W1BP.ui = bar;
  const lab = document.createElement('div'); lab.id = 'w1bplbl'; lab.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:41;font:800 9px system-ui,sans-serif;color:#ffe0c8;text-shadow:0 1px 2px #000,0 0 6px #000'; document.body.appendChild(lab); W1BP.labEl = lab; }
function w1bpLabels(camera) { const el = W1BP.labEl; if (!el) return; if (el.children.length !== W1BP.lbl.length) { el.innerHTML = ''; for (const Lb of W1BP.lbl) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;transform:translate(-50%,-100%);text-align:center;white-space:nowrap'; el.appendChild(d); Lb.el = d; } }
  const C = w1bpCost(), W = innerWidth, H = innerHeight; for (const Lb of W1BP.lbl) { _w1bpV.copy(Lb.p).project(camera); const on = _w1bpV.z < 1 && Math.abs(_w1bpV.x) < 1.1 && Math.abs(_w1bpV.y) < 1.1 && camera.position.distanceTo(Lb.p) < 24; Lb.el.style.display = on ? '' : 'none'; if (!on) continue;
    Lb.el.style.left = ((_w1bpV.x + 1) / 2 * W).toFixed(0) + 'px'; Lb.el.style.top = ((1 - _w1bpV.y) / 2 * H).toFixed(0) + 'px'; const c = Lb.part && C[Lb.part]; const txt = Lb.s + (c ? '\n' + c.draws + ' draw' + (c.draws === 1 ? '' : 's') + ' all · ' + (c.tris / 1000).toFixed(1) + 'k tris each' : '');
    if (Lb.el.textContent !== txt) { Lb.el.textContent = txt; Lb.el.style.whiteSpace = 'pre'; } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (W1BP.on && !W1BP.built && model && !selecting) w1bpSandbox(); if (W1BP.act && !selecting) w1bpTick(dt); if (W1BP.propOn && !W1BP.PROP && typeof W1 !== 'undefined' && W1.inst && W1.inst.T.prop) { try { w1bpProp(W1.inst); } catch (e) { W1BP.err = 'prop ' + (e && e.message); W1BP.PROP = { err: W1BP.err }; } }
    if (W1BP.on && W1BP.built && !selecting) { w1bpLook(); if (player.pos.y < -20 || player.pos.distanceTo(W1BP.home) > 300) { player.pos.copy(W1BP.home); player.vel.set(0, 0, 0); } }
    if (W1BP.ui) { W1BP.ui.style.display = selecting ? 'none' : 'flex'; W1BP.labEl.style.display = selecting ? 'none' : ''; } }
  catch (e) { if (!W1BP.err) { W1BP.err = String(e && e.stack || e).slice(0, 300); console.warn('w1props', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1bp = { W1BP, place: w1bpPlace, wall: w1bpWall, barrier: w1bpBarrier, barrierL: w1bpBarrierL, barrierT: w1bpBarrierT, corner: w1bpBlastCorner, lampRun: w1bpLampRun, crateStack: w1bpCrateStack, kiosk: w1bpKiosk, hit: w1bpHit, melee: w1bpMelee, cables: w1bpCables, scorch: w1bpScorch, cost: w1bpCost, err: () => W1BP.err, time: m => { try { setTime(m); } catch (e) {} return TIME.mode; }, s01: () => W1BP.S01, prop: () => W1BP.PROP, shell: () => W1BP.shell };
  if (!W1BP.act || typeof perfRow !== 'function') return;
  const row = (label, k, key, on, off) => { const b = document.createElement('button'), l = () => b.textContent = label + ': ' + (W1BP[k] ? on : off); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1BP[k] = !W1BP[k]; try { localStorage.setItem(key, W1BP[k] ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('MISC', b); };
  row('W1 STREET PROPS', 's01', 'jax.w1bpS01', W1BPT_S01.hold ? 'ON (PROPELLER: purple + yellow blades; the old street table on hold; reload)' : 'ON (Sector 01: lamps, fight1 covers, the west barrier shortcut, kiosk, puddles; reload)', 'OFF (no props placed in Sector 01; reload)');
  row('W1 PROPS FLICKER', 'flick', 'jax.w1bpFlick', 'ON (lamps stutter now and then, holo signs glitch)', 'OFF (steady glows)');
  row('W1 PROPS HIT REACTIONS', 'react', 'jax.w1bpReact', 'ON (shots / blasts: sparks, flicker, jolt, glitch)', 'OFF (sparks only)');
  row('W1 PROPS FAR LOD', 'lodOn', 'jax.w1bpLod', 'ON (lamps + holo signs past ' + W1BPS.lodD + ' m: the light far part)', 'OFF (always the full part)');
  row('W1 BRICK NIGHT WARMTH', 'nightW', 'jax.w1bpWarm', 'ON (the bricks glow warm orange at evening / night)', 'OFF (lit by the scene only)');
  row('W1 BRICK GRAFFITI', 'graf', 'jax.w1bpGraf', 'ON (the block paint splats on the bricks)', 'OFF (plain painted bricks)');
  row('W1 BLAST SCORCH', 'scorch', 'jax.w1bpScorch', 'ON (scorch marks + scorched bricks near a blast)', 'OFF');
  const d = document.createElement('div'), l = () => { const C = w1bpCost(); d.textContent = 'W1 PROPS (#3 + #4): ' + Object.entries(C).map(([k, c]) => k + ' x' + c.n + ' ' + c.draws + 'd ' + c.tris + 't').join(' | ') + (W1BP.err ? ' | ERR ' + W1BP.err : ''); }; l(); setInterval(l, 2000); perfRow('MISC', d); }, 0);
