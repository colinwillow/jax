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
const W1PK = { on: /[?&]sb=w1parts\b/.test(location.search), N: 1024, C: 4, parts: {}, built: false, err: null, shelf: [], asm: [], t: 0 };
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
  /* (2408, Colin's phone: the screen read as a solid BLACK slab with a dashed outline -- white-on-black for the ADDITIVE material, tinted 0 until she lands) now a
     PAINTED SCREEN drawn opaque + self-lit (the glow material): a deep navy panel, a soft light from its centre, painted grain, the line art bright on it */
  const holo = k => () => { { const gr = g.createRadialGradient(S / 2, S * .45, S * .05, S / 2, S / 2, S * .75); gr.addColorStop(0, '#2c4f86'); gr.addColorStop(.55, '#16295a'); gr.addColorStop(1, '#0b1434'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    strokes(90, ['#21407a', '#0f1d45', '#2d5594'], 2, 6, .05, .18); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = .55; g.strokeRect(8, 8, S - 16, S - 16); g.globalAlpha = .9;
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
  const M = W1PK.M = { body: new THREE.MeshStandardMaterial({ map: W1PK.tex, vertexColors: true, roughness: .72, metalness: .14, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: W1PK.tex, emissiveIntensity: .3 }),   /* (the paint's own self-light: the stone's painted detail still reads at night -- 2306's .16 went black) */
    glow: new THREE.MeshBasicMaterial({ map: W1PK.tex, vertexColors: true, toneMapped: false, side: THREE.DoubleSide }),
    add: w1pkFxMat() };
  M.body.name = 'w1 kit body'; M.glow.name = 'w1 kit glow'; M.add.name = 'w1 kit add'; M.body.userData.noAccent = 1; return M; }
// ---- THE SHARED ADDITIVE / THRUSTER FX MATERIAL (2330, Colin on the start pad's plumes: "those need to be way more interesting ... it just looks very cheap").
// ONE ShaderMaterial for every additive part of the kit (holo screens, beams, rings, cables -- mode 0: the atlas x vertex colour, as before) AND the thruster plumes
// (modes 1-4): nested shells + crossed planes with procedural noise SCROLLING DOWN the column (it shimmers, flows), SHOCK DIAMONDS pulsing down the core, a hot white
// throat, a per-plume phase (aPh) so no two flicker together. Brightness = the vertex colour (the CPU tints it: idle / boosted on her landing). uT is the one clock.
// No uniform arrays, no loops (the iPhone shader rule). Warmed under the loader with the rest of the kit (W1PK.warm): 0 new programs in play.
W1PK.fxU = { uT: { value: 0 } };
function w1pkFxMat() { const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null } }]), vertexColors: true, fog: true,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute float aMode; attribute float aPh; varying vec2 vUv; varying vec3 vCol; varying float vMode; varying float vPh;
#include <common>
#include <fog_pars_vertex>
void main() { vUv = uv; vCol = color; vMode = aMode; vPh = aPh; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; uniform float uT; varying vec2 vUv; varying vec3 vCol; varying float vMode; varying float vPh;
#include <common>
#include <fog_pars_fragment>
float w1h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float w1n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(w1h(i), w1h(i + vec2(1.0, 0.0)), f.x), mix(w1h(i + vec2(0.0, 1.0)), w1h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { vec3 c;
  if (vMode < 0.5) { c = texture2D(map, vUv).rgb * vCol; }
  else { float v = clamp(vUv.y, 0.0, 1.0), core = step(vMode, 1.5), plane = step(3.5, vMode);
    float fall = pow(1.0 - v, mix(mix(1.15, 1.7, step(vMode, 2.5)), 2.6, core));
    float n1 = w1n(vec2(vUv.x * mix(9.0, 3.0, plane) + vPh * 3.0, v * 5.0 - uT * (2.4 + vMode * 0.45)));
    float n2 = w1n(vec2(vUv.x * 17.0 - vPh * 5.0, v * 12.0 - uT * 4.6));
    float shock = core * pow(0.5 + 0.5 * sin(v * 30.0 - uT * 15.0 + vPh * 6.0), 6.0) * (1.0 - v) * 1.1;
    float edge = mix(1.0, sin(3.14159 * clamp(vUv.x, 0.0, 1.0)), plane);
    float fl = 0.8 + 0.2 * sin(uT * 27.0 + vPh * 11.0) * sin(uT * 7.3 + vPh * 3.0);
    float k = fall * (0.4 + 0.6 * n1 * (0.55 + 0.45 * n2)) * edge * fl + shock;
    c = vCol * k * mix(1.0, 1.7, core) + vec3(0.9, 1.0, 1.0) * pow(max(0.0, 1.0 - v * 3.0), 3.0) * core * dot(vCol, vec3(0.33)) * 0.9; }
#ifdef USE_FOG
#ifdef FOG_EXP2
  float ff = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
#else
  float ff = smoothstep(fogNear, fogFar, vFogDepth);
#endif
  c *= 1.0 - ff;
#endif
  gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` });
  m.uniforms.map.value = W1PK.tex; m.uniforms.uT = W1PK.fxU.uT; m.name = 'w1 kit add'; return m; }
// ---- GEOMETRY HELPERS: every geometry gets position / normal / uv (into its atlas cell) / color, non-indexed-safe, so a part merges with any other
function w1pkUV(g, cell, rep = 1) { const uv = g.attributes.uv; if (!uv) return g; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const S = 1 / W1PK.C, cx = (cell % 4) * S, cy = Math.floor(cell / 4) * S, pad = S * .02, du = u1 - u0 || 1, dv = v1 - v0 || 1;
  for (let i = 0; i < uv.count; i++) { let u = (uv.getX(i) - u0) / du, v = (uv.getY(i) - v0) / dv; if (rep > 1) { u = (u * rep) % 1; v = (v * rep) % 1; } uv.setXY(i, cx + pad + u * (S - 2 * pad), cy + pad + v * (S - 2 * pad)); } return g; }
function w1pkCol(g, c, k = 1) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c[0] * k; a[i * 3 + 1] = c[1] * k; a[i * 3 + 2] = c[2] * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function w1pkFix(g) { if (g.index === null) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'aMode', 'aPh'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.color) w1pkCol(g, [1, 1, 1]); return g; }
// a part = { body: [], glow: [], add: [] } of finished geometries; P.put(kind, geo, cell, colour, rep)
function w1pkFxAttr(g, mode = 0, ph = 0) { const n = g.attributes.position.count; if (!g.attributes.aMode) g.setAttribute('aMode', new THREE.BufferAttribute(new Float32Array(n).fill(mode), 1)); if (!g.attributes.aPh) g.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(n).fill(ph), 1)); return g; }
function w1pkPart() { const P = { body: [], glow: [], add: [] }; P.put = (k, g, cell, c = [1, 1, 1], rep = 1) => { if (cell >= 0) w1pkUV(g, cell, rep); w1pkCol(g, c); w1pkFix(g); if (k === 'add') w1pkFxAttr(g); P[k].push(g); return g; };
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
    P.put('body', new THREE.BoxGeometry(w * .7, .38, .2).translate(0, -h * .55 + .19, d / 2 - .02), W1PKCELL.metal, [.7, .7, .8]);   /* the slot's housing */
    P.put('glow', new THREE.BoxGeometry(w * .62, .16, .08).translate(0, -h * .55 + .19, d / 2 + .08), W1PKCELL.light, W1PKC.cyan);   /* the light slot */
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
  holoPost: (o = {}) => { const P = w1pkPart(), h = o.h || 2.6; P.put('body', w1pkLathe([[.22, 0], [.09, .2], [.08, h], [.16, h + .08], [.16, h + .2], [.06, h + .3]], 6), W1PKCELL.metal);
    P.put('glow', w1pkLathe([[.17, h + .1], [.17, h + .18]], 6), W1PKCELL.light, W1PKC.cyan); return P; },
  // a holo panel: a thin frame + the painted UI screen (additive, flickers by vertex colour)
  holoPanel: (o = {}) => { const P = w1pkPart(), w = o.w || 2.4, h = o.h || 1.5, cell = o.cell ?? W1PKCELL.holoA;
    const scr = new THREE.PlaneGeometry(w, h); P.put('glow', scr, cell, [.78, 1.12, 1.3]);   /* (2408) opaque + self-lit: reads on a phone, day or night */
    for (const [x, y, ww, hh] of [[0, h / 2, w + .1, .05], [0, -h / 2, w + .1, .05], [-w / 2, 0, .05, h], [w / 2, 0, .05, h]]) P.put('glow', new THREE.BoxGeometry(ww, hh, .03).translate(x, y, 0), W1PKCELL.light, W1PKC.cyan.map(x => x * .7));
    return P; },
  // the keel: the finished underside -- a stepped octagonal hull tapering down, ribs, a vent band
  keel: (o = {}) => { const P = w1pkPart(), R = o.R || 13.4; P.put('body', w1pkLathe([[R + .6, -.6], [R + .3, -1.8], [R - 1.2, -2.4], [R - 1.6, -3.4], [R * .55, -4.2], [R * .5, -5.2], [R * .25, -6.4], [R * .2, -7.4], [0, -7.6]], 8, Math.PI / 8), W1PKCELL.under, [1, 1, 1], 2);
    for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4, g = w1pkFin([[0, 0], [R * .55, 0], [R * .5, -1.6], [R * .12, -4.4], [0, -4.6]], .5, .06); g.rotateY(-a + Math.PI / 2); g.translate(0, -2.6, 0); P.put('body', g, W1PKCELL.metal, [.8, .78, .9]); }
    P.put('glow', w1pkLathe([[R * .52, -4.6], [R * .52, -4.4]], 8, Math.PI / 8), W1PKCELL.light, W1PKC.cyanDim.map(x => x * 2)); return P; },
  // a thruster: a nacelle (lathe) with a lit nozzle facing down
  thruster: (o = {}) => { const P = w1pkPart(), n = o.n || 12; P.put('body', w1pkLathe([[0, .4], [.7, .3], [.95, 0], [1.0, -.9], [.85, -1.5], [.7, -1.65]], n), W1PKCELL.metal);
    P.put('body', w1pkLathe([[.72, -1.5], [.8, -1.9], [.62, -1.95]], n), W1PKCELL.under); P.put('glow', new THREE.CircleGeometry(.6, n).rotateX(Math.PI / 2).translate(0, -1.9, 0), W1PKCELL.nozzle, W1PKC.cyan); return P; },
  // its plume: a soft open cone of light shining down (the pad's underside light in the reference; no disc, no ball)
  plume: (o = {}) => { const P = w1pkPart(), L = o.L || 9, n = Math.min(8, o.n || 8), ph = o.ph ?? Math.random() * 6.28, y0 = -1.95;   /* the THRUSTER FX: shells (core / mid / outer) + 2 crossed planes */
    const shell = (r0, r1, len, mode, k) => { const g = new THREE.CylinderGeometry(r0, r1, len, n, 1, true)   /* (1 height segment: the flow is in the fragment shader) */.translate(0, y0 - len / 2, 0), pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setY(i, (y0 - pa.getY(i)) / len);
      w1pkCol(g, W1PKC.cyan.map(x => x * k)); w1pkFix(g); w1pkFxAttr(g, mode, ph); P.add.push(g); };
    shell(.34, .7, L * .42, 1, .9); shell(.52, 1.45, L * .72, 2, .42); shell(.62, 2.3, L, 3, .26);
    for (const a of [0, Math.PI / 2]) { const g = new THREE.PlaneGeometry(1, L, 1, 1), pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pa.count; i++) { const v = .5 - pa.getY(i) / L; pa.setX(i, pa.getX(i) * (1.1 + 3.2 * v)); pa.setY(i, y0 - v * L); uv.setY(i, v); }
      g.rotateY(a); w1pkCol(g, W1PKC.cyan.map(x => x * .34)); w1pkFix(g); w1pkFxAttr(g, 4, ph + a); P.add.push(g); }
    return P; },
  // the bridge: one 4 m span -- a deck of plating tiles, chamfered side kerbs with a light strip, an under-truss
  bridge: (o = {}) => { const P = w1pkPart(), L = o.L || 4, w = o.w || 8; P.put('body', w1pkBlock(w, .45, L, .08).translate(0, -.45, 0), W1PKCELL.deck, W1PKC.stone);
    for (const s of [-1, 1]) { P.put('body', w1pkBlock(.45, .85, L, .1).translate(s * (w / 2 - .22), -.1, 0), W1PKCELL.trimTile, W1PKC.stoneB); P.put('glow', new THREE.BoxGeometry(.06, .1, L * .92).translate(s * (w / 2 - .48), .52, 0), W1PKCELL.light, W1PKC.cyan); }
    P.put('body', w1pkFin([[-w / 2 + .6, 0], [w / 2 - .6, 0], [w / 4, -1.2], [-w / 4, -1.2]], L * .9, .08).rotateY(Math.PI / 2).translate(0, -.45, 0), W1PKCELL.under); return P; },
  // ---- EXIT SAUCER
  // a tier: one stepped round deck of the saucer (lathe), its seam lines in the paint
  tier: (o = {}) => { const P = w1pkPart(), R = o.R || 14, h = o.h || 1.6, n = o.n || 32; P.put('body', w1pkLathe([[R - 2, h], [R - .2, h], [R, h - .2], [R, .2], [R - .3, 0], [R - 1.2, -.4]], n), W1PKCELL.stone, W1PKC.stoneB, 4);
    if (o.top !== false) P.put('body', w1pkFlat(0, R - 2, n, 0, Math.PI * 2, h - .01), W1PKCELL.deck, W1PKC.stone); return P; },
  // a tier block: the chunky voxel-ish block that rings a tier (lit window slab or a plain one)
  tierBlock: (o = {}) => { const P = w1pkPart(), w = o.w || 3, h = o.h || 1.4, d = o.d || 1.6; P.put('body', w1pkBlock(w, h, d, .14), W1PKCELL.trimTile, W1PKC.stone);
    if (o.win !== false) P.put('glow', new THREE.PlaneGeometry(w * .6, h * .45).translate(0, h * .5, d / 2 + .01), W1PKCELL.windows, W1PKC.cyan.map(x => x * .8));
    P.put('glow', new THREE.BoxGeometry(w * .92, .08, .06).translate(0, h * .12, d / 2 + .03), W1PKCELL.light, W1PKC.pink); return P; },
  // the collar: the raised segmented ring round the launch well
  collar: (o = {}) => { const P = w1pkPart(), R = o.R || 5.2; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, g = w1pkBlock(1.9, 1.1 + (k % 2) * .25, 1.2, .12); g.applyMatrix4(w1pkTRS(Math.sin(a) * R, 0, Math.cos(a) * R, a)); P.put('body', g, W1PKCELL.stoneDark, W1PKC.stone); }
    P.put('glow', w1pkLathe([[R - .62, 1.0], [R - .62, 1.12]], 32), W1PKCELL.light, W1PKC.pink); return P; },
  // the well: the launch throat -- a bowl stepping down, its inner wall lit (cyan) from below
  well: (o = {}) => { const P = w1pkPart(), R = o.R || 4.4, n = o.n || 32; P.put('body', w1pkLathe([[R, .02], [R - .4, -.3], [R - .5, -1.2], [R - .9, -1.4]], n), W1PKCELL.metal);
    P.put('glow', w1pkLathe([[R - .95, -1.38], [R - 1.0, -.4], [R - .6, -.32]], n), W1PKCELL.plume, W1PKC.cyan, 1); return P; },
  // the ring beam: the column of light up from the well (additive, widening upward)
  ringBeam: (o = {}) => { const P = w1pkPart(), H = o.H || 26, R0 = o.R0 || 3.2; const g = new THREE.CylinderGeometry(R0 * 2.1, R0, H, 24, 1, true).translate(0, H / 2, 0); P.put('add', g, W1PKCELL.plume, W1PKC.cyan.map(x => x * .45)); return P; },
  // a beam ring: one of the rings floating up the beam (dashed, pink): it spins up as the segments light
  beamRing: (o = {}) => { const P = w1pkPart(), R = o.R || 5, sg = o.seg || 48; P.put('add', new THREE.TorusGeometry(R, .14, o.seg ? 3 : 4, sg).rotateX(Math.PI / 2), W1PKCELL.ringDash, W1PKC.pink, 1); P.put('glow', new THREE.TorusGeometry(R, .05, 3, sg).rotateX(Math.PI / 2), W1PKCELL.light, W1PKC.pink.map(x => x * .8)); return P; },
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
function w1pkWarm() { if (W1PK.warmG) return; const M = w1pkMats(), g = new THREE.Group(); g.name = 'w1 kit warm'; g.position.set(0, -4000, 0); for (const k of ['body', 'glow', 'add']) { const t = w1pkFix(new THREE.PlaneGeometry(.01, .01)); const m = new THREE.Mesh(t, M[k]); m.frustumCulled = false; m.castShadow = m.receiveShadow = k === 'body'; /* (the exact variant play draws: the body casts AND receives -- 2306's warm missed the receive variant, A/B on 2308) */ g.add(m); }
  scene.add(g); W1PK.warmG = g; try { giSweep(g); kSweep(g); } catch (e) {}   /* (the game's own material patches -- GI + the look -- on now, so the loader compiles the variant play draws; 2308's A/B: without them the body recompiled in play) */ setTimeout(function drop() { if (typeof WARMUP !== 'undefined' && (WARMUP.hold || selecting)) { setTimeout(drop, 2000); return; } setTimeout(() => { scene.remove(g); }, 4000); }, 6000); }   /* (removed a few s into play) */
W1PK.warmOn = !/[?&]w1pkwarm=0\b/.test(location.search);   /* (A/B: ?w1pkwarm=0 skips the loader warm -- the kit's compiles then show in play, JAX.CPROG.log) */
try { if (W1PK.warmOn) w1pkWarm(); } catch (e) { W1PK.err = String(e && e.message || e); }

// ================================================================ STEP 2: SUB-ASSEMBLIES -- parts snapped together. An assembly = { stat: part (merged, transformed), movers: { key: { part, pivot } },
// ranges } ; w1pkAsmMesh(A, parent) -> its static meshes (<= 3) + a group per mover. Snap rule: the 0.5 m grid; quarter / eighth turns round its own origin.
function w1pkAsm() { const A = { stat: w1pkPart(), movers: {}, ranges: {} }; A.add = (id, o, m) => { A.stat.merge(W1PKP[id](o || {}), m); return A; };
  A.mover = (key, pivot) => (A.movers[key] = A.movers[key] || { part: w1pkPart(), pivot: pivot || [0, 0, 0] }).part;
  A.mark = (key, kind) => { const n = A.stat[kind].reduce((a, g) => a + g.attributes.position.count, 0); (A.ranges[key] = A.ranges[key] || []).push(n); return n; };   /* (a vertex range of the merged static mesh: [start, end] once closed) */
  return A; }
const W1PKA = {
  // START: one side of the octagon -- chunky rim blocks of varied width / height (the voxel-ish silhouette), each with its light slot
  rimSide: (o = {}) => { const A = w1pkAsm(), L = o.L || 11.4, W = [3.4, 2.3, 3.1, 2.6, 3.0]; let x = -L / 2, k = 0;
    while (x < L / 2 - .4) { const w = Math.min(W[k % W.length], L / 2 - x), h = [1.6, 1.95, 1.5, 1.8][k % 4]; A.add('rimBlock', { w: w - .08, h, d: 1.5 + (k % 2) * .25 }, w1pkTRS(x + w / 2, (h - 1.6) * .5, 0)); x += w; k++; } return A; },
  // START: a corner pier + its holo mount (the post on the pier, the panel tilted out over the deck edge)
  cornerHolo: (o = {}) => { const A = w1pkAsm(); A.add('rimCorner', {}); A.add('holoPost', { h: o.h || 2.4 }, w1pkTRS(0, .95, 0));
    A.add('holoPanel', { w: o.w || 2.6, h: o.ph || 1.6, cell: o.cell ?? W1PKCELL.holoA }, w1pkTRS(0, .95 + (o.h || 2.4) + .95, -.5, 0, -.18)); return A; },
  // START: a thruster unit (nacelle + its light down)
  thrusterUnit: (o = {}) => { const A = w1pkAsm(); A.add('thruster', { n: o.n }); A.add('plume', { L: o.L || 9, n: o.n }); return A; },
  // START: the bridge run -- 4 m spans to the gap (lit lips), on again past it
  bridgeRun: (o = {}) => { const A = w1pkAsm(), L = o.L || 20, g0 = o.g0 ?? 7.5, g1 = o.g1 ?? 12.5, w = o.w || 8;
    for (const [a, b] of [[0, g0], [g1, L]]) for (let z = a; z < b - .05; z += 4) { const l = Math.min(4, b - z); A.add('bridge', { L: l - .06, w }, w1pkTRS(0, 0, z + l / 2)); }
    for (const z of [g0 - .2, g1 + .2]) A.stat.put('glow', new THREE.BoxGeometry(w - .5, .08, .16).translate(0, .04, z), W1PKCELL.light, W1PKC.cyan); return A; },
  // SAUCER: a tier ring -- the stepped deck + its ring of chunky blocks (lit window slabs every other)
  tierRing: (o = {}) => { const A = w1pkAsm(), R = o.R || 14, n = o.n || 18; A.add('tier', { R, h: o.h || 1.6 });
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; A.add('tierBlock', { w: 2 * Math.PI * R / n - .25, h: 1.3 + (k % 3) * .2, d: 1.4, win: k % 2 === 0 }, w1pkTRS(Math.sin(a) * (R - .5), -.2, Math.cos(a) * (R - .5), a)); } return A; },
  // SAUCER: the launch core -- the collar, the well, the beam, and its RINGS (a mover: they spin up as the segments light)
  launchCore: (o = {}) => { const A = w1pkAsm(), H = o.H || 26; A.add('collar', { R: 5.2 }); A.add('well', { R: 4.4 }); A.add('ringBeam', { H, R0: 3.2 });
    const rg = A.mover('rings', [0, 0, 0]); [[.3, 4.4], [.5, 5.2], [.7, 6.0], [.9, 6.8]].forEach(([u, r]) => rg.merge(W1PKP.beamRing({ R: r }), w1pkTRS(0, H * u, 0))); return A; },
  // SAUCER: a fin mount -- the pedestal, the hinge, and the FIN (a mover: the docking arm swings in / out about the hinge)
  finMount: (o = {}) => { const A = w1pkAsm(); A.stat.put('body', w1pkLathe([[1.9, 0], [1.9, .9], [1.6, 1.2], [0, 1.2]], 8, Math.PI / 8), W1PKCELL.stoneDark); A.stat.put('body', new THREE.CylinderGeometry(.35, .35, 2.4, 10).rotateZ(Math.PI / 2).translate(0, 1.4, 0), W1PKCELL.metal);
    A.mover('arm', [0, 1.4, 0]).merge(W1PKP.fin({ H: o.H || 9 }), w1pkTRS(0, -.2, 0)); return A; },
  // SAUCER: the segment ring -- 5 power segments round the well; each one's lit face is a range (dead -> pink one by one)
  segmentRing: (o = {}) => { const A = w1pkAsm(), n = 5; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, s0 = A.mark('seg' + k, 'glow'); A.add('segment', { da: Math.PI * 2 / n * .8 }, w1pkTRS(0, 0, 0, a)); A.ranges['seg' + k] = [s0, A.mark('_', 'glow')]; } return A; },
  // SAUCER: the walkway + its three floating steps (9 m apart: a run double jump each, MOVE_TABLE)
  walkSteps: (o = {}) => { const A = w1pkAsm(); A.add('walkway', { L: 7 }); for (let k = 0; k < 3; k++) { const z = -3.5 - 6 - k * 9;
      A.stat.put('body', w1pkLathe([[1.9, 0], [1.9, -.3], [1.5, -.6], [.6, -1.8], [0, -2]], 8, Math.PI / 8).translate(0, 0, z), W1PKCELL.stoneDark); A.stat.put('body', w1pkFlat(0, 1.9, 8, Math.PI / 8, Math.PI * 2, 0).translate(0, 0, z), W1PKCELL.deck);
      A.stat.put('glow', w1pkLathe([[1.92, -.12], [1.92, -.22]], 8, Math.PI / 8).translate(0, 0, z), W1PKCELL.light, W1PKC.pink); } return A; },
  // SAUCER: the under cluster -- block pods + a thruster pair with their light
  underCluster: (o = {}) => { const A = w1pkAsm(); for (const [x, z] of [[-3, 0], [3, 0], [0, 3]]) A.add('pod', {}, w1pkTRS(x, 0, z)); for (const x of [-1.4, 1.4]) { A.add('thruster', {}, w1pkTRS(x, -1.2, -2)); A.add('plume', { L: 8 }, w1pkTRS(x, -1.2, -2)); } return A; },
  // LAUNCHER: the assembled cannon -- base + cheek plates (static), the BARREL a mover (it tilts to its aim and recoils on the shot)
  launcher: (o = {}) => { const A = w1pkAsm(); A.add('lchBase', {}); for (const sd of [-1, 1]) A.add('lchCheek', {}, w1pkTRS(sd * 1.95, .6, 0));
    A.mover('barrel', [0, 1.2, 0]).merge(W1PKP.lchBarrel(), w1pkTRS(0, -.6, 0)); return A; },
};
function w1pkAsmMesh(A, parent) { const out = { meshes: w1pkMeshes(A.stat, parent), movers: {} }; for (const [k, Mv] of Object.entries(A.movers)) { const g = new THREE.Group(); g.position.set(...Mv.pivot); parent.add(g); out.movers[k] = { g, meshes: w1pkMeshes(Mv.part, g) }; } out.all = out.meshes.concat(...Object.values(out.movers).map(m => m.meshes)); return out; }
// a mesh's colour multiplied by k over [a, b) (b = all): flicker / fade / lighting by vertex colour, never a new material
function w1pkTint(m, k, a = 0, b = Infinity, to) { const ca = m.geometry.attributes.color; if (!m.userData.c0) m.userData.c0 = ca.array.slice(); const c0 = m.userData.c0, e = Math.min(ca.count, b);
  for (let i = a; i < e; i++) { if (to) ca.setXYZ(i, to[0] * k, to[1] * k, to[2] * k); else ca.setXYZ(i, c0[i * 3] * k, c0[i * 3 + 1] * k, c0[i * 3 + 2] * k); } ca.needsUpdate = true; }
const W1PKASHEET = [['start', ['rimSide', 'cornerHolo', 'thrusterUnit', 'bridgeRun']], ['saucer', ['tierRing', 'launchCore', 'finMount', 'segmentRing', 'walkSteps', 'underCluster', 'launcher']]];
// the assemblies' motion on the shelf (each its own beat, a 6 s cycle): the holo FLICKERS ON (as when she lands), the rings SPIN UP, the arm SWINGS in,
// the segments LIGHT one by one, the barrel TILTS + RECOILS, the plumes breathe
function w1pkAsmTick(S, t) { const u = (t % 6) / 6, M = W1PK.M, add = S.o.meshes.find(m => m.material === M.add), glow = S.o.meshes.find(m => m.material === M.glow);
  if (S.id === 'cornerHolo' && glow) { const k = u < .12 ? (Math.random() < u / .12 ? 1 : .4) : u < .9 ? .85 + .15 * Math.sin(t * 11) : 1 - .6 * (u - .9) / .1; w1pkTint(glow, k); }
  if ((S.id === 'thrusterUnit' || S.id === 'underCluster') && add) w1pkTint(add, .75 + .25 * Math.sin(t * 7) + .08 * Math.sin(t * 23));
  if (S.id === 'launchCore') { const rg = S.o.movers.rings, sp = u < .5 ? u * 2 : 1; rg.g.rotation.y += S.dt * (.3 + 3.2 * sp * sp); for (const m of rg.meshes) w1pkTint(m, .25 + .75 * sp); if (add) w1pkTint(add, .3 + .7 * sp); }
  if (S.id === 'finMount') { const a = u < .4 ? u / .4 : u < .6 ? 1 : u < .9 ? 1 - (u - .6) / .3 : 0, e = a * a * (3 - 2 * a); S.o.movers.arm.g.rotation.x = -.55 + .55 * e; }
  if (S.id === 'segmentRing' && glow) for (let k = 0; k < 5; k++) { const [a, b] = S.A.ranges['seg' + k]; w1pkTint(glow, 1, a, b, u * 6 > k + .5 ? W1PKC.pink : W1PKC.dead); }
  if (S.id === 'launcher') { const b = S.o.movers.barrel.g, k = u < .5 ? u / .5 : 1, e = k * k * (3 - 2 * k); b.rotation.x = .62 * e; const r = u > .55 && u < .62 ? (u - .55) / .07 : u >= .62 && u < .8 ? 1 - (u - .62) / .18 : 0; b.position.y = 1.2 - .45 * r; } }
// ================================================================ THE PARTS SHEET (?sb=w1parts): every part on its own plinth, in rows (start pad / saucer / launcher), alive
const W1PKSHEET = [
  ['start', [['deck', {}], ['rimBlock', {}], ['rimCorner', {}], ['innerRing', { R: 3.2 }], ['edgeStrip', {}], ['holoPost', {}], ['holoPanel', {}], ['keel', { R: 4.2 }], ['thruster', {}], ['plume', { L: 6 }], ['bridge', {}]]],
  ['saucer', [['tier', { R: 5 }], ['tierBlock', {}], ['collar', { R: 3 }], ['well', { R: 3 }], ['ringBeam', { H: 10, R0: 1.6 }], ['beamRing', { R: 2.6 }], ['fin', { H: 6 }], ['segment', {}], ['walkway', {}], ['pod', {}]]],
  ['launcher', [['lchBase', {}], ['lchBarrel', {}], ['lchCheek', {}]]],
];
function w1pkSheet() { W1PK.built = true; W1PK.prog0 = renderer.info.programs ? renderer.info.programs.length : 0;   /* (the programs linked before the sheet: any growth after = compiled in play) */ const P = player, Y = 300, O = new THREE.Vector3(0, Y, 900), M = w1pkMats(); W1PK.O = O;
  const floor = new THREE.Mesh(w1pkFix(w1pkUV(new THREE.BoxGeometry(170, 1, 190), W1PKCELL.metal)), M.body); floor.position.set(O.x + 60, Y - .5, O.z + 68); floor.name = 'w1 kit sandbox floor'; floor.receiveShadow = floor.castShadow = true; scene.add(floor);
  STATIC.push({ min: new THREE.Vector3(O.x - 25, Y - 1, O.z - 27), max: new THREE.Vector3(O.x + 145, Y, O.z + 163), m: null, surf: 'metal' });
  // (step 2) the ASSEMBLIES: two more shelves behind the parts
  W1PKASHEET.forEach(([row, list], ri) => { let x = 0; list.forEach(id => { const span = { rimSide: 14, cornerHolo: 8, thrusterUnit: 8, bridgeRun: 12, tierRing: 32, launchCore: 16, finMount: 9, segmentRing: 20, walkSteps: 12, underCluster: 12, launcher: 9 }[id] || 10; x += span / 2;
    const g = new THREE.Group(), up = ['thrusterUnit', 'underCluster'].includes(id) ? 11 : ['rimSide', 'cornerHolo'].includes(id) ? 1.7 : id === 'walkSteps' ? 2.5 : 0; g.position.set(O.x + x, Y + up, O.z + 75 + ri * 45); if (id === 'bridgeRun') g.rotation.y = Math.PI / 2; if (id === 'walkSteps') g.rotation.y = -Math.PI / 2; scene.add(g);
    const A = W1PKA[id](), o = w1pkAsmMesh(A, g); W1PK.asm.push({ row, id, g, A, o, cost: w1pkCost(o.all), x: g.position.x, z: g.position.z, up, dt: 0 }); x += span / 2; }); });
  W1PKSHEET.forEach(([row, list], ri) => { let x = 0; list.forEach(([id, o]) => { const span = id === 'deck' ? 28 : ['keel', 'tier', 'walkway', 'segment', 'bridge'].includes(id) ? 12 : 7; x += span / 2;
    const g = new THREE.Group(); g.position.set(O.x + x, Y + (['keel', 'thruster', 'plume', 'pod', 'well'].includes(id) ? 8 : id === 'rimBlock' || id === 'rimCorner' || id === 'innerRing' ? 1.7 : 0), O.z + ri * 22); scene.add(g);
    const part = W1PKP[id](o), meshes = w1pkMeshes(part, g); const c = w1pkCost(meshes); W1PK.shelf.push({ row, id, g, meshes, cost: c, x: g.position.x, z: g.position.z }); x += span / 2; }); });
  P.pos.set(O.x - 10, Y + .2, O.z + 8); P.vel.set(0, 0, 0); camYaw = P.yaw = Math.PI / 2; P.safe = P.pos.clone(); try { ENEMY.on = false; enemyHide(); } catch (e) {} }
// (A/B) ?w1pklate=1: the sheet is built only 2 s after the play loader has faded -- in PLAY, where JAX.CPROG counts compiles (with ?w1pkwarm=0 they show; warmed, none)
W1PK.late = /[?&]w1pklate=1\b/.test(location.search);
function w1pkLateOk(dt) { if (!W1PK.late) return true; if (typeof PLOAD === 'undefined' || !PLOAD.fade) return false; W1PK.lateT = (W1PK.lateT || 0) + dt; return W1PK.lateT > 2; }
// alive on the shelf: the holo screens flicker on, the plumes breathe, the beam ring spins, the barrel recoils, the segment lights and dies
function w1pkTick(dt) { W1PK.t += dt; const t = W1PK.t; for (const S of W1PK.asm) { S.dt = dt; w1pkAsmTick(S, t); }
  for (const S of W1PK.shelf) { if (S.id === 'beamRing') S.g.rotation.y += dt * (1.2 + Math.sin(t * .5) * .8);
    if (S.id === 'lchBarrel') { const u = (t % 3) / 3, k = u < .08 ? u / .08 : u < .3 ? 1 - (u - .08) / .22 : 0; S.g.position.y = W1PK.O.y - .5 * k; }
    for (const m of S.meshes) { if (m.material !== W1PK.M.add && !((S.id === 'segment' || S.id === 'holoPanel') && m.material === W1PK.M.glow)) continue; const ca = m.geometry.attributes.color; if (!m.userData.c0) m.userData.c0 = ca.array.slice();
      const c0 = m.userData.c0; let k = 1; if (S.id === 'holoPanel') { const ph = (t % 4); k = ph < .6 ? (Math.random() < ph / .6 ? 1 : .15) : .85 + .15 * Math.sin(t * 9); } else if (S.id === 'plume' || S.id === 'ringBeam') k = .8 + .2 * Math.sin(t * 6 + S.x); else if (S.id === 'segment') k = (t % 4) < 2 ? 1 : 0;
      if (S.id === 'segment') { for (let i = 0; i < ca.count; i++) ca.setXYZ(i, ...(k ? W1PKC.pink : W1PKC.dead)); } else for (let i = 0; i < ca.array.length; i++) ca.array[i] = c0[i] * k; ca.needsUpdate = true; } } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { W1PK.fxU.uT.value = (W1PK.fxU.uT.value + Math.min(.1, dt || 0)) % 1000; } catch (e) {} try { if (W1PK.on && !W1PK.built && model && !selecting && w1pkLateOk(dt)) w1pkSheet(); if (W1PK.built && !selecting) { w1pkTick(dt); if (scene.fog) { scene.fog.near = Math.max(scene.fog.near, 120); scene.fog.far = Math.max(scene.fog.far, 600); } } }
  catch (e) { if (!W1PK.err) { W1PK.err = String(e && e.stack || e).slice(0, 300); console.warn('w1 pad kit', e); } } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.w1pk = { W1PK, P: W1PKP, part: (id, o) => W1PKP[id](o || {}), sheet: () => W1PK.shelf.map(S => ({ row: S.row, id: S.id, ...S.cost, at: [S.x, S.z] })), asm: () => W1PK.asm.map(S => ({ row: S.row, id: S.id, ...S.cost, at: [S.x, S.z], up: S.up, movers: Object.keys(S.A.movers) })), warmOn: () => W1PK.warmOn, err: () => W1PK.err, time: m => { try { setTime(m); } catch (e) {} return TIME.mode; } };
  if (typeof perfRow !== 'function' || !W1PK.on) return; const d = document.createElement('div'), l = () => { const s = W1PK.shelf, tot = w1pkCost(s.flatMap(S => S.meshes)); d.textContent = 'W1 PADS PARTS SHEET: ' + s.length + ' parts, ' + tot.draws + ' draws / ' + tot.tris + ' tris on the shelf (3 shared materials)' + (W1PK.err ? ' | ERR ' + W1PK.err : ''); }; l(); setInterval(l, 2000); perfRow('MISC', d); }, 0);
// ================================================================ STEP 3: THE FINISHED START PAD (structure #5). w1pkStart(row, X, I) -> the 12s_w1pads start-pad object (it
// replaces the blockout's w1pStart when W1PK.kitOn, perf LOOK: W1 START PAD). An OCTAGON 30 m across its flats (a flat faces +Z, where the bridge leaves):
// 7 rim sides of chunky blocks (the bridge side open), 8 corner piers, 6 holo mounts on the corners (each panel faces the deck), the inner ring + its neon,
// the deck with the landing circle, the finished underside (the stepped keel, its ribs) with 4 thruster units angled out, the bridge run with its gap.
// Alive: the holos FLICKER ON one by one when she lands on it (and fade when she has gone), the rim's light slots breathe, the thrusters' light pulses,
// the landing circle flares on her landing. All by vertex colour on 3 shared meshes (body / glow / add) = 3 draws; a FAR LOD (2 draws) past W1PK.lodD m.
W1PK.kitOn = (() => { try { return localStorage.getItem('jax.w1pkStart') !== 'BLOCKOUT'; } catch (e) { return true; } })(); W1PK.lodD = 170;
const W1PKSP = { ap: 15.3, deckR: 12.2, rimAp: 14.55, cornerR: 15.6, holo: [1, 2, 3, 5, 6, 7], thr: [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4] };
function w1pkStartAsm(row) { const A = w1pkAsm(), T = W1PKSP, oct = k => k * Math.PI / 4;   /* side k faces angle k * 45 deg (0 = +Z, the bridge) */
  A.add('deck', { R: T.deckR }); A.add('innerRing', { R: T.deckR });
  A.units = []; for (let k = 1; k < 8; k++) { const a = oct(k), L = 2 * T.rimAp * Math.tan(Math.PI / 8) - 2.3, W = [3.4, 2.3, 3.1, 2.6, 3.0], cx = Math.sin(a) * T.rimAp, cz = Math.cos(a) * T.rimAp; let x = -L / 2, j = 0;   /* (its light slots face OUT) */
    while (x < L / 2 - .4) { const w = Math.min(W[j % W.length], L / 2 - x), h = [1.6, 1.95, 1.5, 1.8][j % 4], d = 1.5 + (j % 2) * .25, ox = x + w / 2, dy = (h - 1.6) * .5, px = cx + Math.cos(a) * ox, pz = cz - Math.sin(a) * ox;
      const r0 = { body: A.mark('_', 'body'), glow: A.mark('_', 'glow') }; A.add('rimBlock', { w: w - .08, h, d }, w1pkTRS(px, dy, pz, a));
      A.units.push({ ranges: { body: [r0.body, A.mark('_', 'body')], glow: [r0.glow, A.mark('_', 'glow')] }, c: [px, dy + (-h + .55 + .87) / 2, pz], h: [(w - .08) / 2, (h + .32) / 2, d * 1.08 / 2], yaw: a, top: dy + .87 }); x += w; j++; } }
  const holoR = {}; for (let k = 0; k < 8; k++) { const a = oct(k) + Math.PI / 8, x = Math.sin(a) * T.cornerR, z = Math.cos(a) * T.cornerR;
    if (T.holo.includes(k)) { const n0 = A.mark('_', 'glow'); A.stat.merge(W1PKA.cornerHolo({ h: 2.6 + (k % 3) * .7, w: 3.8 + (k % 2) * 1.0, ph: 2.3 + (k % 2) * .6, cell: [W1PKCELL.holoA, W1PKCELL.holoB, W1PKCELL.holoC][k % 3] }).stat, w1pkTRS(x, 0, z, a + Math.PI)); holoR[k] = [n0, A.mark('_', 'glow')]; }
    else A.add('rimCorner', {}, w1pkTRS(x, 0, z, a)); }
  A.add('keel', { R: T.ap - 1.4 });
  const thrA = A.mark('_', 'add'); A.nozzles = []; for (const a of T.thr) { const r = T.ap * .62, m = w1pkTRS(Math.sin(a) * r, -3.0, Math.cos(a) * r, a, -.32); A.stat.merge(W1PKA.thrusterUnit({ L: 11, n: 10 }).stat, m); A.nozzles.push([new THREE.Vector3(0, -1.95, 0).applyMatrix4(m), new THREE.Vector3(0, -1, 0).transformDirection(m)]); } const thrR = [thrA, A.mark('_', 'add')];   /* (angled out, the reference's beams) */
  const zc = row.at[2], br = row.bridge || [zc + T.ap, zc + T.ap + 20], gp = row.gap || null, b0 = T.ap - .6 - (br[0] - zc - T.ap), L = br[1] - zc - (T.ap - .6);
  if (L > .5) A.stat.merge(W1PKA.bridgeRun({ L, w: row.bridgeW || 8, g0: gp ? gp[0] - zc - (T.ap - .6) : L + 1, g1: gp ? gp[1] - zc - (T.ap - .6) : L + 2 }).stat, w1pkTRS(0, 0, T.ap - .6)); void b0;
  A.ranges.holo = holoR; A.ranges.thr = thrR; return A; }
// the far LOD: the octagon slab + its neon ring (2 draws)
function w1pkStartLod() { const P = w1pkPart(), T = W1PKSP; P.put('body', w1pkLathe([[T.cornerR, .9], [T.cornerR, -1.6], [T.ap * .55, -4.4], [T.ap * .2, -7.4], [0, -7.6]], 8, Math.PI / 8), W1PKCELL.stoneDark); P.put('body', w1pkFlat(0, T.cornerR, 8, Math.PI / 8, Math.PI * 2, .9), W1PKCELL.deck);
  P.put('glow', w1pkLathe([[T.cornerR + .05, -.3], [T.cornerR + .05, -.05]], 8, Math.PI / 8), W1PKCELL.light, W1PKC.cyan); return P; }
// colliders: the deck (octagon strips), the rim walls (strips along each side; the bridge side open), the bridge spans
function w1pkStartCols(c, q, row) { const T = W1PKSP, out = [], box = (x0, y0, z0, x1, y1, z1) => { const a = new THREE.Vector3(x0, 0, z0).applyQuaternion(q), b = new THREE.Vector3(x1, 0, z1).applyQuaternion(q);
    const st = { min: new THREE.Vector3(Math.min(a.x, b.x) + c.x, c.y + y0, Math.min(a.z, b.z) + c.z), max: new THREE.Vector3(Math.max(a.x, b.x) + c.x, c.y + y1, Math.max(a.z, b.z) + c.z), m: null, surf: 'metal' }; STATIC.push(st); out.push(st); };
  const ap = T.rimAp + .8, n = 12; for (let i = 0; i < n; i++) { const x0 = -ap + 2 * ap * i / n, x1 = x0 + 2 * ap / n, xm = Math.min(Math.abs(x0), Math.abs(x1)), hz = Math.min(ap, ap * Math.SQRT2 - xm); box(x0, -2.2, -hz, x1, 0, hz); }
  const zc = row.at[2], br = row.bridge || [zc + T.ap, zc + T.ap + 20], gp = row.gap, z0 = T.ap - .8, z1 = br[1] - zc, w = (row.bridgeW || 8) / 2, sp = gp ? [[z0, gp[0] - zc], [gp[1] - zc, z1]] : [[z0, z1]];
  for (const [a, b] of sp) if (b - a > .05) box(-w, -.45, a, w, 0, b); return out; }
function w1pkStart(row, X, I) { const c = X.p(row.at), q = X.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), row.rotY || 0)), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q); I.root.add(g); g.name = 'w1 start pad (kit)';
  const A = w1pkStartAsm(row), near = new THREE.Group(), far = new THREE.Group(); g.add(near, far); const meshes = w1pkMeshes(A.stat, near), lod = w1pkMeshes(w1pkStartLod(), far); far.visible = false;
  const cols = w1pkStartCols(c, q, row), M = W1PK.M, add = meshes.find(m => m.material === M.add), glow = meshes.find(m => m.material === M.glow); w1pkUnitsReg(g, meshes, A.units, cols);
  const S = { id: I.sec + ':start', c, g, cols, meshes: meshes.concat(lod), near, far, A, kit: true, on: 0, landT: -9, t: 0, holoK: A.ranges.holo, wasAir: false, tickN: 0,
    dropIn: (alt = 60) => typeof conSkyDive === 'function' ? conSkyDive({ x: c.x, z: c.z, alt }) : (player.pos.set(c.x, c.y + .2, c.z), player.vel.set(0, 0, 0), false),
    cost: () => ({ near: w1pkCost(meshes), far: w1pkCost(lod) }) };
  if (glow) Object.values(A.ranges.holo).forEach(([a, b]) => w1pkTint(glow, .4, a, b));   /* (2408) the holos start IDLE (dim, readable), never black */
  S.tick = dt => { S.t += dt; const P = player, W = typeof lchWorldPos === 'function' ? lchWorldPos(P, _w1pkV) : P.pos, dx = W.x - c.x, dz = W.z - c.z, d = Math.hypot(dx, dz), on = d < W1PKSP.ap + .5 && Math.abs(W.y - c.y) < 2;
    if (on && P.grounded && S.wasAir) { S.landT = S.t; } S.wasAir = !P.grounded; S.on = on ? Math.min(1, S.on + dt / 4) : d > 60 ? Math.max(0, S.on - dt / 3) : S.on;
    const cd = camera.position.distanceTo(c), farOn = cd > W1PK.lodD; near.visible = !farOn; far.visible = farOn; if (farOn || (++S.tickN % 2)) return;   /* (the vertex tints at half rate) */
    const lt = S.t - S.landT; if (lt < 6 && S.on < .05) S.on = .05; const want = lt < 6 ? 1 : S.on;   /* a landing wakes them at once */
    if (add) { const [ta, tb] = A.ranges.thr, boost = lt < 3.5 ? 1.5 * (1 - lt / 3.5) : 0; S.thr = .62 + boost; w1pkTint(add, S.thr * (.92 + .08 * Math.sin(S.t * 5.5)), ta, tb); }
    if (glow) { w1pkTint(glow, .85 + .15 * Math.sin(S.t * 1.6) + (lt < 1.2 ? .8 * (1 - lt / 1.2) : 0));
      Object.entries(S.holoK).forEach(([k, [a, b]], i) => { const st = i * .22, u = lt - st, k2 = lt < 6 ? (u < 0 ? .4 : u < .5 ? (Math.random() < u / .5 ? 1 : .4) : .85 + .15 * Math.sin(S.t * 9 + i)) : Math.max(.4, want * (.85 + .15 * Math.sin(S.t * 7 + i))); w1pkTint(glow, k2, a, b); }); }   /* (2408: the holo flicker-on, on the glow ranges, idle .4) */ w1pkEmbers(S, g, A.nozzles, dt * 2, (S.thr || .62) - .5); };   /* the neon breathes; it flares on her landing */
  try { warmObj(g); } catch (e) {} return S; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'W1 START PAD: ' + (W1PK.kitOn ? 'KIT (the finished pad)' : 'BLOCKOUT (2285)') + ' -- next build of the sector'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1PK.kitOn = !W1PK.kitOn; try { localStorage.setItem('jax.w1pkStart', W1PK.kitOn ? 'KIT' : 'BLOCKOUT'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);
// ================================================================ STEP 3b: THE FINISHED EXIT SAUCER (structure #9). w1pkExit(row, X, I) -> the 12s_w1pads exit object (same API: light /
// reset / next / live / L / steps / cols), used when W1PK.exitOn (perf LOOK: W1 EXIT SAUCER). A floating saucer of three stepped tiers ringed with chunky lit
// blocks (pink neon bands, window slabs), the LAUNCH CORE at its centre (a segmented collar with an entry gap, the well + its grate, the ring beam and its 4
// rings), the 5 POWER SEGMENTS round the collar (one per beat: dead -> pink), 2 tall DOCKING FINS at its back, the gangway + the 3 floating steps 9 m apart on
// its -Z side, the finished underside (thruster units + block pods, their light down). The beat CABLES run to each segment.
// DEAD on arrival: the neon a dim ember, the rings slow, the fins leaning out. Each lit segment powers it up a step (glow, plumes, ring spin); all 5 = padLive:
// everything lights pink + cyan, the BEAM rises, the rings spin up, the FINS swing in and lock -- and the launch itself is a mechanical moment (a flash, the
// rings whip, a shake). The moving parts are vertex RANGES of the 3 shared meshes, turned on the CPU (half rate): 3 draws + the cables (2, same materials).
W1PK.exitOn = (() => { try { return localStorage.getItem('jax.w1pkExit') !== 'BLOCKOUT'; } catch (e) { return true; } })();
const W1PKEX = { R: 14, segRi: 6.4, segRo: 9.2, finR: 11.6, finA: 1.22,   /* (2326: wider apart -- at +-.72 one stood in line with the beam seen from behind) */ ringH: [9, 14, 19, 24], ringR: [4.6, 5.4, 6.2, 7.0], beamH: 30 };
function w1pkExitAsm(row) { const A = w1pkAsm(), T = W1PKEX, S = A.stat, put = (kind, g, cell, col, rep) => S.put(kind, g, cell, col, rep), range = (key, kinds, fn) => { const r0 = {}; for (const k of kinds) r0[k] = A.mark('_', k); fn(); A.ranges[key] = Object.fromEntries(kinds.map(k => [k, [r0[k], A.mark('_', k)]])); };
  range('hull', ['body', 'glow'], () => {
    // the tiers (top deck at y 0) + their block rings: the top one a low wall (open toward the gangway), the lower one a band of lit windows
    A.add('tier', { R: T.R, h: 1.6, n: 24 }, w1pkTRS(0, -1.6, 0)); A.add('tier', { R: T.R - 2.8, h: 1.6, n: 20, top: false }, w1pkTRS(0, -3.2, 0)); A.add('tier', { R: T.R - 6, h: 1.6, n: 16, top: false }, w1pkTRS(0, -4.8, 0));   /* (2326 tri cut: the lower tiers' tops are under the one above) */
    A.units = []; const tb = (o, r, a, y, col) => { const r0 = { body: A.mark('_', 'body'), glow: A.mark('_', 'glow') }, x = Math.sin(a) * r, z = Math.cos(a) * r; A.add('tierBlock', o, w1pkTRS(x, y, z, a));
      A.units.push({ ranges: { body: [r0.body, A.mark('_', 'body')], glow: [r0.glow, A.mark('_', 'glow')] }, c: [x, y + o.h / 2, z], h: [o.w / 2, o.h / 2, o.d / 2], yaw: a, top: y + o.h, col }); };   /* (each block a BREAKABLE unit) */
    for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < .3) continue; tb({ w: 2 * Math.PI * (T.R - .5) / 20 - .25, h: 1.25 + (k % 3) * .25, d: 1.3, win: k % 3 === 0 }, T.R - .5, a, -.25, true); }
    for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * Math.PI * 2; tb({ w: 2 * Math.PI * (T.R - 3.2) / 16 - .3, h: 1.3, d: 1.2, win: k % 2 === 0 }, T.R - 3.2, a, -3.0, false); }
    // the launch core: the collar (an entry gap toward the gangway), the well + its grate
    for (let k = 0; k < 16; k++) { if (k === 7 || k === 8) continue; const a = (k + .5) / 16 * Math.PI * 2; put('body', w1pkBlock(1.75, 1.0 + (k % 2) * .3, 1.1, .12).applyMatrix4(w1pkTRS(Math.sin(a) * 5.3, 0, Math.cos(a) * 5.3, a)), W1PKCELL.stoneDark); }
    put('glow', w1pkLathe([[4.7, 1.0], [4.7, 1.1]], 24), W1PKCELL.light, W1PKC.pink); A.add('well', { R: 4.6, n: 20 }); put('body', w1pkFlat(0, 3.5, 12, 0, Math.PI * 2, -.04), W1PKCELL.deck, [.7, .7, .8]);
    // the gangway (a docking lip) toward the steps, and the 3 floating steps
    A.add('walkway', { L: 3.2, w: 4.6 }, w1pkTRS(0, 0, -(T.R + 1.4)));
    for (let k = 0; k < 3; k++) { const z = -19.49 - 9 * k; put('body', w1pkLathe([[1.9, 0], [1.9, -.3], [1.5, -.6], [.6, -1.8], [0, -2]], 8, Math.PI / 8).translate(0, 0, z), W1PKCELL.stoneDark); put('body', w1pkFlat(0, 1.9, 8, Math.PI / 8, Math.PI * 2, 0).translate(0, 0, z), W1PKCELL.deck); put('glow', w1pkLathe([[1.93, -.1], [1.93, -.22]], 8, Math.PI / 8).translate(0, 0, z), W1PKCELL.light, W1PKC.pink); }
    // the fin pedestals (the fins themselves are movers, below)
    for (const sd of [-1, 1]) { const a = sd * T.finA, x = Math.sin(a) * T.finR, z = Math.cos(a) * T.finR; put('body', w1pkLathe([[1.9, 0], [1.9, .9], [1.6, 1.2], [0, 1.2]], 8, Math.PI / 8).translate(x, 0, z), W1PKCELL.stoneDark); put('body', new THREE.CylinderGeometry(.35, .35, 2.4, 10).rotateZ(Math.PI / 2).rotateY(a).translate(x, 1.4, z), W1PKCELL.metal); } });
  // the 5 power segments (each its own glow range)
  for (let i = 0; i < 5; i++) range('seg' + i, ['body', 'glow'], () => A.add('segment', { ri: T.segRi, ro: T.segRo, da: Math.PI * 2 / 5 * .78 }, w1pkTRS(0, 0, 0, i / 5 * Math.PI * 2)));
  // the fins (movers: they swing about their hinge)
  for (const sd of [-1, 1]) range('fin' + (sd < 0 ? 'L' : 'R'), ['body', 'glow'], () => { const a = sd * T.finA; S.merge(W1PKP.fin({ H: 10 }), w1pkTRS(Math.sin(a) * T.finR, 1.2, Math.cos(a) * T.finR, a + Math.PI)); });
  // the underside: 6 thruster units + 3 pods under the bottom tier (their light = the 'plume' add range)
  range('under', ['body', 'glow', 'add'], () => { for (let k = 0; k < 4; k++) { const a = (k + .5) / 4 * Math.PI * 2; const m = w1pkTRS(Math.sin(a) * 7.4, -4.4, Math.cos(a) * 7.4, a, -.18); S.merge(W1PKA.thrusterUnit({ L: 12, n: 10 }).stat, m); (A.nozzles = A.nozzles || []).push([new THREE.Vector3(0, -1.95, 0).applyMatrix4(m), new THREE.Vector3(0, -1, 0).transformDirection(m)]); }
    for (const [x, z] of [[-2.6, 1.5], [2.6, 1.5], [0, -2.8]]) A.add('pod', {}, w1pkTRS(x, -6.2, z)); });
  // the beam + its rings (the rings a mover: they spin)
  range('beam', ['add'], () => A.add('ringBeam', { H: T.beamH, R0: 3.4 }));
  range('rings', ['glow', 'add'], () => T.ringH.forEach((h, i) => S.merge(W1PKP.beamRing({ R: T.ringR[i], seg: 24 }), w1pkTRS(0, h, 0))));
  return A; }
function w1pkExitLod() { const P = w1pkPart(), T = W1PKEX; P.put('body', w1pkLathe([[T.R, 1.2], [T.R, -1.6], [T.R - 2.8, -1.8], [T.R - 2.8, -3.2], [T.R - 6, -3.4], [T.R - 6, -4.8], [2, -6.6], [0, -6.8]], 12), W1PKCELL.stoneDark); P.put('body', w1pkFlat(0, T.R, 12, 0, Math.PI * 2, 1.2), W1PKCELL.deck);
  P.put('glow', w1pkLathe([[T.R + .05, -.6], [T.R + .05, -.4]], 12), W1PKCELL.light, W1PKC.pink); return P; }
// a CPU-turned vertex range: base positions (+ normals) kept; rot(angle) turns them about axis through pivot
function w1pkRot(mesh, r, pivot, axis) { if (!mesh || !r) return null; const pa = mesh.geometry.attributes.position, na = mesh.geometry.attributes.normal, [a, b] = r, P0 = pa.array.slice(a * 3, b * 3), N0 = na ? na.array.slice(a * 3, b * 3) : null, q = new THREE.Quaternion(), v = new THREE.Vector3();
  return ang => { q.setFromAxisAngle(axis, ang); for (let i = 0; i < b - a; i++) { v.set(P0[i * 3] - pivot.x, P0[i * 3 + 1] - pivot.y, P0[i * 3 + 2] - pivot.z).applyQuaternion(q).add(pivot); pa.setXYZ(a + i, v.x, v.y, v.z);
    if (N0) { v.set(N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]).applyQuaternion(q); na.setXYZ(a + i, v.x, v.y, v.z); } } pa.needsUpdate = true; if (N0) na.needsUpdate = true; }; }
function w1pkExit(row, X, I) { const T = W1PKEX, c = X.p(row.at), q = X.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), row.rotY || 0)), g = new THREE.Group(); g.position.copy(c); g.quaternion.copy(q); I.root.add(g); g.name = 'w1 exit saucer (kit)';
  const A = w1pkExitAsm(row), near = new THREE.Group(), far = new THREE.Group(); g.add(near, far); const meshes = w1pkMeshes(A.stat, near), lod = w1pkMeshes(w1pkExitLod(), far); far.visible = false;
  for (const m of meshes) { m.frustumCulled = true; m.geometry.computeBoundingSphere(); }
  const M = W1PK.M, mk = k => meshes.find(m => m.material === M[k]), body = mk('body'), glow = mk('glow'), add = mk('add'), R = A.ranges, ids = w1pSegIds(row), n = ids.length;
  // the movers
  const rings = [w1pkRot(glow, R.rings.glow, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), w1pkRot(add, R.rings.add, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))];
  const fins = ['finL', 'finR'].map((k, j) => { const a = (j ? 1 : -1) * T.finA, piv = new THREE.Vector3(Math.sin(a) * T.finR, 1.4, Math.cos(a) * T.finR), ax = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); return [w1pkRot(body, R[k].body, piv, ax), w1pkRot(glow, R[k].glow, piv, ax)]; });
  // colliders: the deck (octagon strips), the rim blocks + the collar (the gaps open), the gangway, the steps
  const cols = [], box = (x0, y0, z0, x1, y1, z1) => { const a = new THREE.Vector3(x0, 0, z0).applyQuaternion(q), b = new THREE.Vector3(x1, 0, z1).applyQuaternion(q); const st = { min: new THREE.Vector3(Math.min(a.x, b.x) + c.x, c.y + y0, Math.min(a.z, b.z) + c.z), max: new THREE.Vector3(Math.max(a.x, b.x) + c.x, c.y + y1, Math.max(a.z, b.z) + c.z), m: null, surf: 'metal' }; STATIC.push(st); cols.push(st); };
  { const ap = T.R * Math.cos(Math.PI / 8), nS = 12; for (let i = 0; i < nS; i++) { const x0 = -ap + 2 * ap * i / nS, x1 = x0 + 2 * ap / nS, xm = Math.min(Math.abs(x0), Math.abs(x1)), hz = Math.min(ap, ap * Math.SQRT2 - xm); box(x0, -1.6, -hz, x1, 0, hz); } }
  for (let k = 0; k < 16; k++) { if (k === 7 || k === 8) continue; const a = (k + .5) / 16 * Math.PI * 2, x = Math.sin(a) * 5.3, z = Math.cos(a) * 5.3; box(x - .75, 0, z - .75, x + .75, 1.0, z + .75); }
  w1pkUnitsReg(g, meshes, A.units, cols); box(-2.3, -.5, -(T.R + 3), 2.3, 0, -(T.R - .5)); const steps = []; if (row.steps !== false) for (let k = 0; k < 3; k++) { const z = -19.49 - 9 * k; box(-1.6, -.6, z - 1.6, 1.6, 0, z + 1.6); steps.push(new THREE.Vector3(0, 0, z).applyQuaternion(q).add(c)); }
  // the cables (kit materials: a dark cable body until lit, then a pink beam in the additive mesh)
  const segPt = i => { const a = i / n * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * (T.segRo + .3), .35, Math.cos(a) * (T.segRo + .3)).applyQuaternion(q).add(c); };
  const spots = ids.map(id => row.beats && row.beats[id] ? X.p(row.beats[id]) : null), noCable = row.noCable || ['core'];
  const prism = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(), gq = new THREE.CylinderGeometry(r, r, L, 5, 1, true); gq.translate(0, L / 2, 0); gq.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); gq.translate(a.x - c.x, a.y - c.y, a.z - c.z); gq.applyQuaternion(q.clone().invert()); return gq; };
  const E = { id: I.sec + ':exit', kit: true, c, q, g, cols, steps, meshes: meshes.concat(lod), near, far, A, lit: ids.map(() => false), live: false, spots, segPt, ids, cab: [], t: 0, f: 0, spin: 0, finK: 0, fireT: -9, tickN: 0,
    cost: () => ({ near: w1pkCost(meshes.concat(E.cab)), far: w1pkCost(lod) }) };
  E.spotsFill = () => ids.forEach((id, i) => { if (!spots[i] && typeof secSpotGet === 'function') { const p = secSpotGet(I.sec, id); if (p) spots[i] = new THREE.Vector3(p[0], p[1], p[2]); } });
  E.rebuild = () => { E.spotsFill(); for (const m of E.cab) { near.remove(m); m.geometry.dispose(); } const P = w1pkPart();
    ids.forEach((id, i) => { if (!spots[i] || noCable.includes(id)) return; if (E.lit[i]) P.put('add', prism(spots[i], segPt(i), .24), W1PKCELL.plume, W1PKC.pink.map(x => x * .7)); else P.put('body', prism(spots[i], segPt(i), .1), W1PKCELL.cable); });
    E.cab = w1pkMeshes(P, near); for (const m of E.cab) m.castShadow = false; };
  E.rebuild();
  E.light = id => { const i = ids.indexOf(id); if (i < 0 || E.lit[i]) return false; E.lit[i] = true; E.rebuild(); E.pop = { i, t: 0 }; const p = segPt(i);
    for (let k = 0; k < 18; k++) try { spark(p.clone(), new THREE.Vector3(rand(-3, 3), rand(1, 5), rand(-3, 3)), rand(.3, .5), rand(.25, .4), 8 + (k % 4), W1PKC.pink, { drag: 2 }); } catch (e) {} try { sfxSet('imp_metal', .45, 1.3, 1.5); sfxSet('clang', .3, 1.5, 1.7); } catch (e) {}
    if (E.lit.every(Boolean) && !E.live) { E.live = true; E.liveT = E.t; if (E.L) lchLive(E.L, I.story !== false); w1pEmit(I.sec, 'padLive', 'exit'); try { if (!sfxSet('powerup', .6, .7, .75)) sfxPickup(); shk('misc', .15); } catch (e) {} }
    E.paint(); return true; };
  E.reset = () => { E.lit = ids.map(() => false); E.live = false; E.rebuild(); if (E.L) lchLive(E.L, false); E.paint(); };
  E.next = () => { const i = E.lit.indexOf(false); return i < 0 ? null : (spots[i] || segPt(i)).toArray(); };
  // the paint of its power state: segments pink when lit; the rest's neon / windows / plumes by the lit fraction (full when live); the beam only live
  E.paint = () => { const f = E.lit.filter(Boolean).length / n, live = E.live, t = E.t, fl = Math.max(0, 1 - (t - E.fireT) / 1.2);
    const kG = (live ? .92 + .08 * Math.sin(t * 2.2) : .1 + .55 * f) + fl * 1.2, kP = (live ? .85 + .15 * Math.sin(t * 6) : .03 + .55 * f) + fl;   /* (dead: the thrusters barely idle -- additive over the dark sky + bloom reads strong) */
    if (glow) { w1pkTint(glow, kG, R.hull.glow[0], R.hull.glow[1]); for (const k of ['finL', 'finR']) w1pkTint(glow, kG, ...R[k].glow); w1pkTint(glow, kG, ...R.under.glow); w1pkTint(glow, live ? 1 + fl : .25 + .6 * f, ...R.rings.glow);
      for (let i = 0; i < n; i++) w1pkTint(glow, 1, ...R['seg' + i].glow, E.lit[i] ? W1PKC.pink : W1PKC.dead); }
    if (add) { w1pkTint(add, kP, ...R.under.add); w1pkTint(add, live ? (.8 + .2 * Math.sin(t * 5)) * (1 + fl) : 0, ...R.beam.add); w1pkTint(add, live ? 1 + fl : .2 + .6 * f, ...R.rings.add); } };
  E.tick = dt => { E.t += dt; const cd = camera.position.distanceTo(c), farOn = cd > W1PK.lodD; near.visible = !farOn; far.visible = farOn; if (farOn) return;
    if (typeof LCH !== 'undefined' && LCH.F && LCH.F.L === E.L && LCH.F.t < dt * 1.5 && E.fireT < E.t - 2) { E.fireT = E.t; try { shk('misc', .35); sfxSet('clang', .5, .6, .7); } catch (e) {} }   /* THE LAUNCH: a flash, the rings whip, a shake */
    const f = E.lit.filter(Boolean).length / n, fl = Math.max(0, 1 - (E.t - E.fireT) / 1.2); E.spin += dt * (.15 + 2.2 * f + (E.live ? 2.5 : 0) + fl * 9); E.finK += ((E.live ? 1 : 0) - E.finK) * (1 - Math.exp(-1.6 * dt));
    if (++E.tickN % 2) return; w1pkEmbers(E, g, A.nozzles, dt * 2, E.live ? .6 + fl * 2 : .02 + f * .4); for (const r of rings) if (r) r(E.spin); const fa = -.55 * (1 - E.finK * E.finK * (3 - 2 * E.finK)); fins.forEach(([b, gl], j) => { const s2 = j ? -1 : 1; if (b) b(fa * s2 * 0 + fa); if (gl) gl(fa); });
    E.paint(); };
  // its LAUNCHER: the well is its look (no geometry of its own); dead until padLive; the story layer's 245 m lift
  const to = row.to ? X.p(row.to) : X.p([row.at[0] - 115, row.at[1] + 232, row.at[2]]);
  E.L = lchMake({ id: I.sec + ':exitLaunch', p: c.clone(), up: new THREE.Vector3(0, 1, 0), to: { p: to }, path: 'lift', H: 245, T: 7.5, steerR: 2, live: false, parent: I.root, r: 2.4, look: false });
  E.unsub = w1pOn(I.sec, 'beat', d => E.light(d.id)); if (typeof secNextFn === 'function') secNextFn(I.sec, () => E.next());
  E.paint(); try { warmObj(g); } catch (e) {} return E; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'W1 EXIT SAUCER: ' + (W1PK.exitOn ? 'KIT (the finished saucer)' : 'BLOCKOUT (2285)') + ' -- next build of the sector'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1PK.exitOn = !W1PK.exitOn; try { localStorage.setItem('jax.w1pkExit', W1PK.exitOn ? 'KIT' : 'BLOCKOUT'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);

// ================================================================ BREAKABLE (Colin, Dec 20: "this whole game needs to be more or less made of breakable stuff"; the pads stay solid machines -- their
// OUTER blocks break: the start pad's rim blocks, the saucer's tier blocks). The piece 2 cube's pattern on the game's OWN block system: a unit is drawn by the merged kit
// meshes (0 cells, 0 extra draws) until a shot / blast / melee reaches it; then it is CELLIFIED -- its vertex ranges blanked, its collider gone, its rotated volume laid as
// .5 m cells of the 'stone' family (the game's debris / carve / their program: nothing new), tinted the kit's lavender, ANCHORED (a floating machine: a hit takes blocks,
// the rest stay). The shot then carves the cell it hit.
W1PK.insts = []; W1PK.cellCol = new THREE.Color(.72, .5, 1.55); W1PK.breakOn = (() => { try { return localStorage.getItem('jax.w1pkBreak') !== '0'; } catch (e) { return true; } })();
function w1pkUnitsReg(g, meshes, units, cols) { if (!units || !units.length) return; g.updateMatrixWorld(true); const M = W1PK.M, I = { g, mesh: { body: meshes.find(m => m.material === M.body), glow: meshes.find(m => m.material === M.glow) }, units: [] };
  for (const U0 of units) { const U = Object.assign({}, U0), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), U.yaw), box = new THREE.Box3();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) box.expandByPoint(new THREE.Vector3(sx * U.h[0], sy * U.h[1], sz * U.h[2]).applyQuaternion(q).add(new THREE.Vector3(...U.c)).applyMatrix4(g.matrixWorld));
    U.box = box; U.q = q; if (U.col !== false) { const lo = box.min.clone(), hi = box.max.clone(); hi.y = new THREE.Vector3(0, U.top, 0).applyMatrix4(g.matrixWorld).y; U.st = { min: lo, max: hi, m: null, surf: 'stone', w1pk: 1 }; STATIC.push(U.st); cols.push(U.st); }
    I.units.push(U); }
  W1PK.insts.push(I); return I; }
function w1pkBreak(I, U) { if (U.broken || !W1PK.breakOn) return 0; U.broken = true; const t0 = performance.now();
  for (const k of ['body', 'glow']) { const m = I.mesh[k], r = U.ranges[k]; if (!m || !r) continue; const P = m.geometry.attributes.position; P.array.fill(0, r[0] * 3, r[1] * 3); P.needsUpdate = true; }
  if (U.st) { const k = STATIC.indexOf(U.st); if (k >= 0) STATIC.splice(k, 1); }
  const fam = 'stone';   /* (2330: the warmed 'stone' family, tinted hard to the kit's lavender -- the cube piece's 'w1cube' family compiled 4 programs in play here: its shards are only warmed where the cube is built) */
  const sid = U.sid = nextSid++; ANCHSID.add(sid); let n = 0; const inv = new THREE.Matrix4().copy(I.g.matrixWorld).invert(), qi = U.q.clone().invert(), v = new THREE.Vector3(), C = new THREE.Vector3(...U.c), b = U.box;
  for (let i = Math.floor(b.min.x / CELL); i <= Math.floor(b.max.x / CELL); i++) for (let j = Math.floor(b.min.y / CELL); j <= Math.floor(b.max.y / CELL); j++) for (let k = Math.floor(b.min.z / CELL); k <= Math.floor(b.max.z / CELL); k++) {
    v.set((i + .5) * CELL, (j + .5) * CELL, (k + .5) * CELL).applyMatrix4(inv).sub(C).applyQuaternion(qi); if (Math.abs(v.x) > U.h[0] || Math.abs(v.y) > U.h[1] || Math.abs(v.z) > U.h[2]) continue;   /* (the cell's centre inside the ROTATED block) */
    const K = key(i, j, k); if (cells.has(K)) continue; addCell(i, j, k, 0x8a72b8, sid, fam); const cl = cells.get(K); if (cl) { if (fam === 'stone') cellTint(cl, W1PK.cellCol); n++; } }
  try { cellsDirty(); } catch (e) {} W1PK.lastBreak = { cells: n, ms: +(performance.now() - t0).toFixed(1) }; W1PK.broken = (W1PK.broken || 0) + 1; return n; }
function w1pkBreakAt(p, R) { let n = 0; if (!p) return 0; for (const I of W1PK.insts) for (const U of I.units) if (!U.broken && U.box.distanceToPoint(p) <= R) n += w1pkBreak(I, U); return n; }
melSweep = (f => function (m) { try { if (W1PK.insts.length) w1pkBreakAt(player.pos, 2.4); } catch (e) {} return f.apply(this, arguments); })(melSweep);
bulletHit = (f => function (p, dir) { try { if (W1PK.insts.length && p && w1pkBreakAt(p, .25) && dir) arguments[0] = p.clone().addScaledVector(dir, .06); } catch (e) {} return f.apply(this, arguments); })(bulletHit);   /* a shot into a whole block: it turns to cells, then the shot carves one */
explode = (f => function (p, R = 2.3) { try { if (W1PK.insts.length && p) w1pkBreakAt(p, R + .5); } catch (e) {} return f.apply(this, arguments); })(explode);
setTimeout(() => { if (window.JAX) Object.assign(window.JAX.w1pk || (window.JAX.w1pk = {}), { breakAt: (x, y, z, R = 2) => w1pkBreakAt(new THREE.Vector3(x, y, z), R), units: () => W1PK.insts.map(I => ({ n: I.units.length, broken: I.units.filter(U => U.broken).length })), lastBreak: () => W1PK.lastBreak });
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'W1 PADS BREAKABLE RIM: ' + (W1PK.breakOn ? 'ON (rim / tier blocks turn to cells when hit)' : 'OFF (solid)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); W1PK.breakOn = !W1PK.breakOn; try { localStorage.setItem('jax.w1pkBreak', W1PK.breakOn ? '1' : '0'); } catch (er) {} l(); }); perfRow('LOOK', b); }, 0);

// the plumes' EMBERS: the game's pooled sparks (03 spark: no new program, no new draw), drifting down out of each nozzle; rate = the thrust (idle ~1/s a pad, ~12/s
// boosted). Only within 120 m of the camera.
const _w1pkEP = new THREE.Vector3(), _w1pkEV = new THREE.Vector3();
function w1pkEmbers(S, g, noz, dt, k) { if (!noz || !noz.length || typeof spark !== 'function' || k <= 0) return; if (camera.position.distanceTo(g.position) > 120) return; S.emb = (S.emb || 0) + dt * k * 10;
  while (S.emb >= 1) { S.emb -= 1; const [p, d] = noz[Math.floor(Math.random() * noz.length)]; _w1pkEP.copy(p).addScaledVector(d, rand(.3, 1.6)); g.localToWorld(_w1pkEP); _w1pkEV.copy(d).transformDirection(g.matrixWorld).multiplyScalar(rand(4, 9)).add(new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)));
    try { spark(_w1pkEP.clone(), _w1pkEV.clone(), rand(.5, 1.1), rand(.12, .22), 8 + (Math.random() * 4 | 0), [.5, 2.4, 2.8], { drag: 1.5 }); } catch (e) {} } }
// ---- THE SHARED THRUSTER FX for any piece (the layout worker's underside bays, the saucer, the start pad): w1pkThrusterFX(parent, spots, o) -> { meshes, nozzles, set(k),
// tick(dt) }. spots: [{ p: [x, y, z] (local to parent, the nacelle's top), yaw, tilt (rad, outward lean), L (plume m) }]. All the units merge into the kit's 3 shared
// materials (<= 3 draws for any number of thrusters, 0 new programs); set(k) = the thrust (0 off .. 1 idle .. 2+ boosted: brightness by vertex colour); tick(dt) = its embers.
function w1pkThrusterFX(parent, spots, o = {}) { w1pkMats(); const P = w1pkPart(), noz = [];
  for (const s of spots) { const m = w1pkTRS(s.p[0], s.p[1], s.p[2], s.yaw || 0, -(s.tilt || 0)); P.merge(W1PKA.thrusterUnit({ L: s.L || 10, n: 8 }).stat, m); noz.push([new THREE.Vector3(0, -1.95, 0).applyMatrix4(m), new THREE.Vector3(0, -1, 0).transformDirection(m)]); }
  const meshes = w1pkMeshes(P, parent), add = meshes.find(m => m.material === W1PK.M.add), glow = meshes.find(m => m.material === W1PK.M.glow), T = { meshes, nozzles: noz, k: 1, t: 0 };
  T.set = k => { T.k = k; if (add) w1pkTint(add, k * .8); if (glow) w1pkTint(glow, .4 + .6 * Math.min(1.5, k)); };
  T.tick = dt => { T.t += dt; w1pkEmbers(T, parent, noz, dt, (T.k - .4) * (o.embers ?? 1)); }; T.set(o.k ?? 1); return T; }
