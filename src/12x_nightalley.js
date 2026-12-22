// ================================================================ NIGHT ALLEY (Colin, Dec 21: "walking around dark at night with street lights, misty, dreary,
// kind of dreamy but drizzly, dark alleys, street lights you can shoot out... beautiful but slightly eerie, dreary and dystopian, but beautiful illustrated
// dystopian"). A LOOK TEST, build 1, its own sandbox ?sb=nightalley (DEV PLACES: NIGHT ALLEY). In OUR style: illustrated toon / ink, not photoreal.
//   THE ALLEY   one L-shaped alley at a dead-end corner, block-built (walls, ledges, pipes, a fire escape, dumpsters, crates, doors, overhead wires), all ONE
//               merged mesh in one toon shader: lit ONLY by the local lights (8 lamps + 4 neon spills in uniform arrays, constant-index loops), a 3-band toon
//               ramp, INK panel lines + face borders, the ambient near black (Caravaggio: about half the frame truly dark).
//   WET GROUND  the floor hands the lamps back as long broken VERTICAL STREAKS (per light, analytic: no mirror render), much sharper + brighter in PUDDLES (a
//               procedural mask), rain RINGS in the puddles.
//   LAMPS       street lamps you can SHOOT OUT (a ray vs the lamp head): it flickers, pops (sparks, glass), dies -- its light, its mist cone and the rain in
//               its cone all go with it. Her own light: the game's one fx point light (no new light = no recompile) parked under the nearest live lamp.
//   MIST CONES  one merged open-cone mesh (additive, soft at the edges, drifting mist), plus a closed-form lamp HALO in the air.
//   RAIN        drawn only where the lamps reach it: streaks inside each lamp cone + a drizzle volume round the camera whose drops are lit only by the
//               lamps they are near (forward-scattering, so a drop glows when its lamp is behind it). One instanced draw.
//   NEON        sign boards from one canvas ATLAS (one draw), flickering; their colour spills on the walls + the wet floor.
//               SHAREABLE: JAX.alley.screens / naScreenDraw(slot, fn) -- any part (the gawker crowds) can repaint a slot.
// THIRD-PARTY: techniques adapted from "Typhoon Container Port" (github.com/s045pd/typhoon-container-terminal), MIT License,
//   Copyright (c) 2026 SkillBay (https://skillbay.dev). Adapted (re-written for this look, not copied wholesale):
//   - the Henyey-Greenstein forward-scatter phase that lights the rain + mist only near lamps (its lights.js tt_hg, rain.js lighting),
//   - the closed-form lamp halo integral along the view ray (its post.js atan() halo),
//   - the streak break-up by stretched + scrolling noise on the wet-ground reflection (its ground.js),
//   - the jittered-cell rain rings in the puddles (its glsl.js tt_ripples).
//   Not used: its planar mirror render, its 3D light bake + fog march, its photoreal materials.
var NA_READY = false;
const NA = { q: (() => { try { const v = localStorage.getItem('jax.naq'); return v === 'HIGH' || v === 'LOW' ? v : 'AUTO'; } catch (e) { return 'AUTO'; } })(),   /* NIGHT ALLEY: QUALITY (AUTO = LOW when the memory-safe mode is low) */
  sb: /[?&]sb=nightalley\b/.test(location.search), built: false, y: 600, err: null, t: 0, meshes: [], lamps: [], neons: [], screens: [], log: [], on: true };
const NAL = 8, NAN = 10;   /* lamps, neon spills (uniform array sizes) */
const NAU = { uT: { value: 0 }, uLp: { value: Array.from({ length: NAL }, () => new THREE.Vector4(0, -999, 0, 0)) }, uLc: { value: Array.from({ length: NAL }, () => new THREE.Vector3()) },
  uNp: { value: Array.from({ length: NAN }, () => new THREE.Vector4(0, -999, 0, 0)) }, uNc: { value: Array.from({ length: NAN }, () => new THREE.Vector3()) }, uNr: { value: new Array(NAN).fill(7) },
  uNcap: { value: NAN }, uFogC: { value: new THREE.Color(.025, .035, .05) }, uFogD: { value: .045 }, uCR: { value: new THREE.Vector3(1, 0, 0) }, uGY: { value: 600 }, uAtlas: { value: null }, uDetF: { value: null }, uDetW: { value: null }, uWash: { value: null }, uHer: { value: new THREE.Vector4(0, -999, 0, 0) }, uHerC: { value: new THREE.Color(1, .1, .5) } };
const NAGL = `uniform sampler2D uWash;
  uniform float uT, uFogD, uGY; uniform vec4 uLp[${NAL}], uNp[${NAN}]; uniform vec3 uLc[${NAL}], uNc[${NAN}], uFogC, uCR; uniform float uNr[${NAN}], uNcap;
  float naHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float naNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(naHash(i), naHash(i + vec2(1, 0)), f.x), mix(naHash(i + vec2(0, 1)), naHash(i + vec2(1, 1)), f.x), f.y); }
  float naHG(float c, float g) { float g2 = g * g; return (1. - g2) / (12.566 * pow(max(1. + g2 - 2. * g * c, 1e-4), 1.5)); }   /* (Typhoon tt_hg, MIT) forward scatter */
  vec3 naLamp(int i, vec3 p, out vec3 toL) { vec4 L = uLp[i]; vec3 d = L.xyz - p; float dd = length(d); toL = d / max(dd, 1e-3);
    float cone = smoothstep(.4, .78, dot(-toL, vec3(0., -1., 0.))) * .85 + .15 * smoothstep(-.2, .4, dot(-toL, vec3(0., -1., 0.)));   /* the lamp shines DOWN: a soft cone */
    float fall = L.w * clamp(1. - dd / 14., 0., 1.); return uLc[i] * cone * fall * fall / (1. + dd * dd * .06); }
  /* (M19) THE WALLS' WASH (naWashBake): every sign, lantern, banner + lit window's colour on the vertical face at p, baked: one read, no loop. n = the face's flat normal. */
  vec3 naWash(vec3 p, vec3 n) { bool ax = abs(n.x) > abs(n.z); float k = ax ? (n.x > 0. ? 0. : 1.) : (n.z > 0. ? 2. : 3.); return textureLod(uWash, vec2(((ax ? p.z : p.x) + 44.) / 88., (k + clamp((p.y - uGY) / 18., .01, .99)) / 4.), 0.).rgb; }
  /* (M18, the ref: shapes in the dark carry thin PINK / CYAN edges from the signs) THE RIM, one look for walls, ledges + the modeler's fronts. rimc = the signs' light reaching the point (each colour x its reach), nv = 1 - N.V (the silhouette), arris 0..1 = a lit edge / corner, gl = gloss.
     The colour is kept saturated: pink OR cyan, never their lavender mix. Only edges: no face gets brighter. */
  vec3 naRim(vec3 rimc, float nv, float arris, float gl) { float mx = max(rimc.r, max(rimc.g, rimc.b)), mn = min(rimc.r, min(rimc.g, rimc.b)); vec3 s = (rimc - mn * .8) / max(mx - mn * .8, 1e-3);
    return s * (smoothstep(.56, .72, nv) * (.05 + .07 * gl) * min(mx, 1.1) + smoothstep(.1, .9, arris) * (.34 + .3 * gl) * mx / (mx + .09));   /* an arris: the signs' colour, hardly their distance, so an edge far from them still reads */ }`;
/* (M13, the orchestrator: the CROWD gets the alley's light) THE ALLEY'S LIGHT FOR OTHER PARTS' SHADERS: NAGLC = NAGL + naCrowdLight(world pos, world normal) -> the light
   on a surface (the lamps' cones + every neon spill, the billboard's own included: it lights faces turned up to it cyan). ONE WRITER: this part (naTick) writes
   every NAU value each frame; a reader puts the SAME uniform objects in its material (Object.assign(mat.uniforms, NAU)) and never writes them. */
const NAGLC = NAGL + `
  vec3 naCrowdLight(vec3 p, vec3 n) { vec3 toL, l = vec3(.012, .016, .026);
    for (int i = 0; i < ${NAL}; i++) { vec3 e = naLamp(i, p, toL); l += e * (max(dot(n, toL), 0.) * .8 + .2); }
    for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNp[j]; vec3 d = S.xyz - p; float dd = length(d), f = S.w * clamp(1. - dd / uNr[j], 0., 1.); float nd = dot(n, d / max(dd, .001)); l += uNc[j] * f * f * (max(nd, 0.) * .9 + .05 + .25 * pow(1. - abs(nd), 3.)); }   /* (M13b) little wrap: the side turned to the light lit, the back dark, a thin rim at the edge */
    float ll = dot(l, vec3(.3, .59, .11)); l = mix(l, vec3(ll), .35);   /* (M13c) a little whiter: tan skin under the cyan board reads skin, not green */
    return l / (1. + ll * .9); }   /* the highlights compressed: the white tank tops lit cyan, never clipped */`;
// ---------------------------------------------------------------- THE ALLEY: a list of boxes (lo, hi, colour, kind) -> one merged mesh
function naBoxes() { const B = [], Y = NA.y, add = (lo, hi, c, k = 0) => B.push({ lo: [lo[0], lo[1] + Y, lo[2]], hi: [hi[0], hi[1] + Y, hi[2]], c, k });
  const brick = [.27, .17, .2], teal = [.14, .17, .26], conc = [.21, .19, .27], dark = [.1, .09, .14], rust = [.36, .2, .14], ground = [.13, .11, .17];   /* (Colin's refs) purple-navy, warmer */
  add([-18, -1, -44], [26, 0, 44], ground, 1);                          // the wet floor (kind 1 = wet)
  add([-12, 0, -40], [-5, 18, 20], brick); add([5, 0, -40], [12, 22, -4], teal); add([5, 0, 6], [12, 16, 20], conc);   // the two long walls (a gap: the side branch)
  add([12, 0, -4], [24, 14, -1], dark); add([12, 0, 3], [24, 19, 6], brick);   // the branch's walls
  add([24, 0, -4], [26, 14, 6], teal);                                   // the branch's dead end
  add([-12, 0, -43], [12, 9, -40], conc);   // the near wall
  // (Colin's NEURO BLISS refs) the alley OPENS into a small PLAZA: wider walls, the huge holo billboard on the far wall, a SKYLINE of lit towers beyond
  add([-14, 0, 20], [-5, 12, 22], brick); add([5, 0, 20], [14, 12, 22], conc); add([-18, 0, 20], [-14, 13, 44], teal); add([14, 0, 20], [18, 15, 44], brick); add([-14, 0, 40], [14, 15, 43], dark);
  { const R = (a, b) => { const v = Math.sin(a * 91.7 + b * 37.1) * 43758.5; return v - Math.floor(v); }; for (let i = 0; i < 14; i++) { const x = -42 + i * 6.2 + R(i, 1) * 2, z = 48 + R(i, 2) * 26, w = 5 + R(i, 3) * 3, h = 26 + R(i, 4) * 50; add([x, 0, z], [x + w, h, z + w], [.12, .1, .17], 2); }
    for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, x = sd * (22 + R(i, 5) * 14), z = -30 + i * 7 + R(i, 6) * 3, w = 5 + R(i, 7) * 3, h = 34 + R(i, 8) * 40; add([x, 0, z], [x + w, h, z + w], [.11, .1, .16], 2); } }   // kind 2 = SKYLINE (lit windows)   // the far end + the near wall (low: the city's glow over it)
  // the KIT on the walls: ledges, pipes, a fire escape, AC units, doors, steps
  for (let z = -34; z < 16; z += 9) { add([-5, 3.2 + (z % 2) * .4, z], [-4.6, 3.5, z + 4], dark); add([-5, 6.5, z + 2], [-4.7, 7.6, z + 3.2], [.18, .19, .2]); }   // left: ledges + AC boxes
  add([-5, 0, -39], [-4.8, 17, -38.8], rust); add([13.8, 0, 38.6], [14, 15, 38.8], rust); add([-5, 9, -39], [-4.8, 9.2, 20], rust);   // pipes   (M11: none past the wall's end at z 20: Colin's FLOATING BAR in the plaza)
  for (let y = 4; y < 14; y += 3.2) { add([4.2, y, -20], [5, y + .12, -12], [.15, .15, .17]); add([4.2, y, -20], [4.3, y + 1, -12], [.12, .12, .14]); }   // the FIRE ESCAPE (landings + rails)
  add([4.3, 1.5, -19.5], [4.4, 4, -19.3], dark); add([4.3, 1.5, -12.7], [4.4, 4, -12.5], dark);
  add([-5, 0, 10], [-4.7, 2.6, 11.6], [.3, .12, .1]); add([4.7, 0, 8.4], [5, 2.6, 9.8], [.1, .22, .25]); add([-5, 0, -26], [-4.7, 2.6, -24.6], [.24, .22, .1]);   // doors
  add([-4.6, 0, 9.8], [-3.6, .3, 11.8], conc); add([3.8, 0, 8.2], [4.7, .3, 10], conc);   // door steps
  add([-4.5, 0, -12], [-2.4, 1.5, -9], [.12, .25, .18]); add([11.6, 0, 25], [13.9, 1.5, 27.6], [.2, .14, .26]); add([14, 0, 3.6], [16.5, 1.5, 5.8], [.12, .25, .18]);   // DUMPSTERS
  add([-4.6, 0, -2], [-3.6, 1, -1], rust); add([-4.6, 0, -.9], [-3.8, .7, 0], rust); add([-3.9, 1, -1.8], [-3.2, 1.6, -1.2], rust);   // crates
  for (let z = -30; z < 32; z += 12) { const w = z > 20 ? 14 : 5; add([-w, 12.5 + Math.sin(z) * .5, z], [w, 12.56 + Math.sin(z) * .5, z + .06], [.05, .05, .06]); }   // overhead WIRES
  // (build 2, Colin's mood ref) brackets for the CUBE LIGHTS on the right wall, AC STACKS, a PIPE BUNDLE, a second fire escape up the left wall
  for (const z of [-9, 13, 17.5]) add([4.4, 4, z - .35], [5, 4.12, z + .35], dark);
  // (M3) the PLAZA dressed: lantern brackets on both walls, a fire escape up the right wall, AC stacks, a pipe run, a balcony over the billboard
  for (const [x0, x1, z, y] of [[-14, -13.4, 25, 4.2], [-14, -13.4, 33, 5.4], [13.4, 14, 27, 4.6], [13.4, 14, 35, 4.2], [-14, -13.4, 37.5, 6.8]]) add([x0, y, z - .35], [x1, y + .12, z + .35], dark);
  for (let y = 3.6; y < 13; y += 3.1) { add([12.9, y, 23.5], [14, y + .12, 31], [.15, .14, .18]); add([12.9, y, 23.5], [13, y + 1, 31], [.12, .11, .15]); } add([12.9, 0, 30.6], [13, 13, 31], [.12, .11, .15]);
  for (const [x0, x1, z, y] of [[-14, -13.2, 22.8, 7.5], [-14, -13.2, 22.8, 8.6], [13.2, 14, 37, 7.2], [-14, -13.3, 28.5, 2.2]]) { add([x0, y, z], [x1, y + 1, z + 1.4], [.18, .17, .21]); }
  add([-14, 10.4, 22], [-13.7, 10.6, 40], rust); add([13.7, 9.6, 22], [14, 9.8, 40], rust);
  add([-7, 13.3, 39.2], [7, 13.44, 40], [.15, .14, .18]); for (let x = -7; x <= 7; x += 1.5) add([x, 13.44, 39.2], [x + .06, 14.4, 39.26], [.12, .11, .15]);
  for (const [z, y] of [[10.6, 5], [10.6, 6.2], [12.2, 7.4], [-31, 6], [-31, 7.2]]) { add([4.25, y, z], [5, y + 1.05, z + 1.5], [.17, .18, .2]); add([4.2, y + .15, z + .15], [4.26, y + .9, z + 1.35], [.07, .07, .08]); }
  for (const [x, z] of [[-4.9, 5], [-4.75, 5.35], [-4.9, 5.7], [-4.75, 6.05]]) add([x - .09, 0, z - .09], [x + .09, 17.5, z + .09], x < -4.8 ? rust : [.16, .16, .18]);
  for (let y = 8; y < 16; y += 3) { add([-5, y, 12], [-4.2, y + .12, 20], [.15, .15, .17]); add([-4.3, y, 12], [-4.2, y + 1, 20], [.12, .12, .14]); }
  for (const [x, z, s2] of [[-4.2, -18, 1], [-3.7, -17.2, .8], [3.9, 6.8, 1.1], [-13.2, 24, 1.2], [-12.5, 25.1, .9], [12.8, 33, 1], [13.2, 31.8, .8]]) add([x - .45 * s2, 0, z - .4 * s2], [x + .45 * s2, .75 * s2, z + .4 * s2], [.05, .05, .07]);   // TRASH BAGS
  for (const [x, z, c] of [[-3.2, -16.8, [.85, .8, .7]], [3.4, 7.4, [.8, .25, .3]], [-11.8, 26, [.85, .8, .7]], [12, 32.4, [.75, .7, .2]], [-2.9, -2.5, [.3, .6, .8]], [11.4, 30.5, [.85, .8, .7]]]) add([x - .05, 0, z - .05], [x + .05, .14, z + .05], c);   // cups + cans
  for (const [x, z] of [[1.6, -14], [-1.2, 12], [3, 30]]) { add([x - .7, 0, z - .45], [x + .7, .012, z + .45], [.03, .03, .035], 3); }   // kind 3 = a DRAIN GRATE (slots in the shader)
  for (const [x, z] of [[4.88, 13.2], [4.72, 13.55], [4.88, 13.9]]) { add([x - .08, 0, z - .08], [x + .08, 6.2, z + .08], x > 4.8 ? rust : [.17, .16, .2]); add([x - .3, 6.1, z - .08], [x + .08, 6.26, z + .08], rust); }   // (M8) the warm-lamp corner on the RIGHT wall (screen-left in the hero view, as in Colin's ref)   // (M5) by her spot: a PIPE bundle with elbows
  add([4.6, 0, 19], [4.95, .9, 20], [.2, .18, .24]); add([4.65, .9, 19.2], [4.9, 1.3, 19.8], [.17, .16, .2]);   // a lantern bracket, a utility box
  // (M11, Colin's 2509 notes) GROUND DETAIL, AMBIENT CLUTTER, a bit of NATURE: all boxes in the one merged mesh (no new draws, no new shaders)
  { const H = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const bag = [.05, .05, .07], card = [.32, .22, .13], card2 = [.25, .17, .1], paper = [.62, .6, .54], weed = [.16, .32, .1], moss = [.09, .19, .08], vine = [.11, .25, .08], cab = [.04, .04, .05];
    for (const [x, z, sd] of [[-4.5, -35, 1], [-4.5, -21, 1], [4.4, -8, -1], [-4.5, 1.5, 1], [4.5, 16, -1], [-13.4, 30, 1], [13.4, 37.5, -1], [-13.4, 38.6, 1], [4.4, -36, -1]])
      for (let k = 0; k < 3; k++) { const q = .7 + H(x + k, z) * .5, ox = sd * H(k, z) * .4, oz = (k - 1) * .78; add([x + ox - .42 * q, 0, z + oz - .38 * q], [x + ox + .42 * q, .7 * q, z + oz + .38 * q], bag); }   // TRASH BAGS piled at the wall foot
    for (const [x, z, w, d] of [[-3.5, -33, 1, .7], [3.4, -24.5, .8, .9], [-3.8, 3.2, .9, .6], [-12.3, 31.6, 1.1, .8], [12.1, 36, .9, .9], [1.2, 27, .8, .6]]) add([x - w / 2, 0, z - d / 2], [x + w / 2, .02, z + d / 2], card2);   // flattened CARDBOARD
    for (const [x, z, q] of [[-4.25, -32.3, .6], [4.15, -6.6, .5], [-13.1, 28.9, .7], [12.9, 39.1, .55], [4.2, 15, .45], [-13.2, 36.9, .5]]) { add([x - q / 2, 0, z - q / 2], [x + q / 2, q * .8, z + q / 2], card); add([x - q / 2 - .01, q * .8 - .02, z - q / 2], [x + q / 2 + .01, q * .8 + .01, z - q / 2 + .07], card2); }   // cardboard BOXES (a flap up)
    for (let i = 0; i < 72; i++) { const pl = i > 46, z = pl ? 22.5 + H(i, 1) * 17 : -38 + H(i, 1) * 57, sd = H(i, 2) < .5 ? -1 : 1, x = pl ? H(i, 3) * 26 - 13 : sd * (4.7 - Math.pow(H(i, 3), 2) * 4), w = .08 + H(i, 4) * .2, d = .06 + H(i, 5) * .14;
      const c = H(i, 6) < .45 ? paper : H(i, 6) < .75 ? card : [.42, .1, .16], f = .55 + .45 * H(i, 7); add([x - w / 2, 0, z - d / 2], [x + w / 2, .015, z + d / 2], c.map(v => v * f)); }   // LITTER: paper, cardboard scraps, wrappers
    for (const [x, z] of [[-1.8, -20], [2.6, 4.5], [-6.5, 33], [8.4, 28.5], [-.8, 36.5]]) add([x - .14, 0, z - .05], [x + .14, .1, z + .05], [.82, .78, .7]);   // PAPER CUPS on their side
    for (let i = 0; i < 28; i++) { const pl = i > 18, z = pl ? 22.6 + H(i, 11) * 17 : -38 + H(i, 11) * 57, sd = H(i, 12) < .5 ? -1 : 1, x = pl ? sd * 13.85 : sd * 4.85, h = .16 + H(i, 13) * .32;
      for (let b = 0; b < 3; b++) { const ox = (b - 1) * .07, oz = (H(i, b + 20) - .5) * .2; add([x + ox - .016, 0, z + oz - .016], [x + ox + .016, h * (1 - Math.abs(b - 1) * .3), z + oz + .016], weed); } }   // WEEDS out of the wall-foot cracks
    for (let i = 0; i < 16; i++) { const pl = i > 10, z = pl ? 23 + H(i, 31) * 16 : -37 + H(i, 31) * 54, sd = H(i, 32) < .5 ? -1 : 1, wx = pl ? 14 : 5, w = .6 + H(i, 33), h = .25 + H(i, 34) * .6;
      if (!pl && sd > 0 && z > -5 && z < 7) continue; const x0 = sd < 0 ? -wx : wx - .03, x1 = sd < 0 ? -wx + .03 : wx; add([x0, 0, z - w / 2], [x1, h, z + w / 2], moss); add([x0, h, z - w * .3], [x1, h + .2, z + w * .15], moss); }   // MOSS at the damp wall feet
    for (const [wx, sd, z0, y0, y1] of [[-14, -1, 26.5, 12, 2.4], [5, 1, 7.6, 15.6, 4], [-5, -1, -14.5, 17.6, 6.2], [14, 1, 33.8, 14.6, 5.5]]) { let z = z0;
      const x0 = sd < 0 ? wx : wx - .05, x1 = sd < 0 ? wx + .05 : wx, xl0 = sd < 0 ? wx : wx - .08, xl1 = sd < 0 ? wx + .08 : wx;
      for (let y = y0; y > y1; y -= .5) { const dz = (H(y, z0) - .5) * .3; add([x0, y - .55, z - .025], [x1, y, z + .025], vine); const lz = z + (H(y, 7) < .5 ? -.16 : .06); add([xl0, y - .3, lz], [xl1, y - .14, lz + .14], vine); z += dz; } }   // a VINE down the wall (stem + leaves)
    const ladder = (x, z0, z1, y0, y1) => { add([x, y0, z0], [x + .05, y1, z0 + .05], dark); add([x, y0, z1 - .05], [x + .05, y1, z1], dark); for (let y = y0 + .2; y < y1; y += .3) add([x, y, z0], [x + .05, y + .04, z1], dark); };
    ladder(12.95, 24, 24.55, .9, 3.6); ladder(12.95, 30, 30.55, 3.72, 6.7); ladder(12.95, 24, 24.55, 6.82, 9.8); ladder(4.25, -13.3, -12.75, 4.12, 7.2); ladder(4.25, -19.4, -18.85, 7.32, 10.4);   // FIRE-ESCAPE LADDERS (the drop + between landings)
    const ropes = [[-14, 14, 25.5, 10.2, 1.6], [-14, 14, 34, 11.6, 2.1], [-14, 14, 28.7, 8.4, 1.1], [-5, 5, -24, 10.5, 1], [-5, 5, -10, 11.2, .9], [-5, 5, 9, 9.8, 1.2], [-5, 5, -34, 8.6, .8]];
    ropes.forEach(([xa, xb, z, y, sg], r) => { const n = xb - xa > 12 ? 16 : 8, yy = t => y - sg * 4 * t * (1 - t);
      for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, ym = yy((t0 + t1) / 2); add([xa + (xb - xa) * t0, ym - .025, z - .025], [xa + (xb - xa) * t1 + .02, ym + .025, z + .025], cab); }   // ROPES + WIRES strung overhead (a sagging catenary)
      for (const t of [.28 + H(r, 51) * .1, .62 + H(r, 52) * .1]) { const x = xa + (xb - xa) * t, yt = yy(t), L = .8 + H(r, t * 9) * 1.8; add([x - .02, yt - L, z - .02], [x + .02, yt, z + .02], cab); add([x - .05, yt - L - .12, z - .05], [x + .05, yt - L, z + .05], [.12, .1, .08]); } });   // HANGING CABLES (a plug / a dead bulb at the end)
    add([-13.86, 0, 31.2], [-13.6, 11, 31.46], rust); add([-13.86, 10.75, 31.2], [-13.6, 11.01, 36], rust); add([-13.9, 3, 31.1], [-13.55, 3.2, 31.56], dark); add([-13.9, 7, 31.1], [-13.55, 7.2, 31.56], dark);   // a PIPE up the plaza wall, an elbow, its clamps
    add([4.72, 0, -30.3], [4.98, 20, -30.04], rust); for (const y of [2.5, 7, 12, 17]) add([4.66, y, -30.38], [5, y + .2, -29.96], dark);   // a DOWNPIPE on the right alley wall
    for (const [x0, x1, z, y] of [[13.05, 14, 32.3, 2.2], [-14, -13.05, 24.1, 1.6], [4.1, 5, -33.5, 5.2]]) { add([x0, y, z], [x1, y + .9, z + 1.3], [.18, .17, .21]); add(x0 > 0 ? [x0 - .02, y + .12, z + .12] : [x1, y + .12, z + .12], x0 > 0 ? [x0, y + .78, z + 1.18] : [x1 + .02, y + .78, z + 1.18], [.06, .06, .07]); }   // AC UNITS (+ a dark grille)
  }
  return B; }
function naGeo(B) { const P = [], N = [], C = [], K = [], U = [], S2 = [], idx = []; let v = 0;
  for (const b of B) { const [x0, y0, z0] = b.lo, [x1, y1, z1] = b.hi, F = [[[1, 0, 0], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]], [[-1, 0, 0], [[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]]],
      [[0, 1, 0], [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]]], [[0, -1, 0], [[x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1]]], [[0, 0, 1], [[x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]]], [[0, 0, -1], [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]]]];
    for (const [n, q] of F) { const w = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]), h = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]);
      q.forEach((p, i) => { P.push(...p); N.push(...n); C.push(...b.c); K.push(b.k); U.push(i === 2 || i === 3 ? w : 0, i === 1 || i === 2 ? h : 0); S2.push(w, h); }); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S2, 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; }
/* ---- (M16, Colin on 2555: "just a plain dark colour, there's no texture, nothing for the light bounces to see") THE SURFACE DETAIL: two 1024 tiling maps drawn ONCE at build
   on the GPU (one throw-away program), read with one tap a pixel: rg = the relief's slope, b = the surface's own value, a = where water gathers.
   FLOOR 9.6 m = 16 x 16 worn tiles: grout, each tile tilted + toned its own way, cracks, broken-out tiles, tar patches. WALL 9.6 m = 4 x 6 stone blocks (the ink joints' bond): chips, pits, cracks, stains, water runs. */
function naDetailBake() { const mk = () => { const t = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return t; };
  const m = new THREE.ShaderMaterial({ uniforms: { uW: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, fog: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uW;
    float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float pn(vec2 p, vec2 r) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = mod(i, r), b = mod(i + 1., r); return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
    vec4 floorS(vec2 u) { vec2 p = u * 16., f = fract(p), id = mod(floor(p), 16.); float a = h2(id + 3.), b = h2(id + 41.), d = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) + (pn(p * 5., vec2(80.)) - .5) * .07;
      float tar = smoothstep(.6, .64, pn(p * .25, vec2(4.)) * .7 + pn(p * 1.5, vec2(24.)) * .3), gone = step(.93, a) * (1. - tar), g1 = pn(p * 22., vec2(352.)), g2 = pn(p * 9., vec2(144.)), tile = smoothstep(.015, .075, d);
      float cr = (1. - smoothstep(0., .022, abs(pn(p * 1.25 + 9., vec2(20.)) * .8 + pn(p * 5. + 3., vec2(80.)) * .2 - .5))) * step(.4, b) * tile;
      float h = tile * .5 + dot(f - .5, vec2(a, b) - .5) * .5 + g1 * .05 + g2 * .06 - cr * .3, v = (.34 + .42 * b) * (.62 + .5 * pn(p * .75, vec2(12.))) * (.8 + .35 * g2); v = mix(.13, v, tile) * (1. - cr * .75);
      h = mix(h, g2 * .3 + g1 * .15, gone); v = mix(v, .16 + .2 * g1, gone); h = mix(h, .5 + g1 * .14 + g2 * .05, tar); v = mix(v, .2 + .16 * g1, tar);
      return vec4(h, v, clamp(.45 + (.45 - h) * .9 + (pn(p * .5 + 5., vec2(8.)) - .5) * .7, 0., 1.), 0.); }
    vec4 wallS(vec2 u) { float row = floor(u.y * 6.); vec2 q = vec2(u.x * 4. + (mod(row, 2.) < .5 ? .5 : 0.), u.y * 6.), f = fract(q), id = vec2(mod(floor(q.x), 4.), mod(row, 6.)), p = u * 16.; float a = h2(id + 7.), b = h2(id + 57.);
      float d = min(min(f.x, 1. - f.x) * 2.4, min(f.y, 1. - f.y) * 1.6) + (pn(p * 4., vec2(64.)) - .5) * .12, g1 = pn(p * 20., vec2(320.)), g2 = pn(p * 6., vec2(96.)), blk = smoothstep(.01, .08, d), chip = smoothstep(.68, .76, pn(p * 1.5 + 2., vec2(24.)) * .7 + g2 * .3);
      float cr = (1. - smoothstep(0., .018, abs(pn(p * .75 + 4., vec2(12.)) * .75 + pn(p * 4. + 1., vec2(64.)) * .25 - .52))) * step(.55, a), run = smoothstep(.5, .8, pn(vec2(u.x * 48., u.y * 3.), vec2(48., 3.)) * .75 + pn(vec2(u.x * 120., u.y * 6.), vec2(120., 6.)) * .25);
      float h = blk * .5 + g2 * .1 + g1 * .06 - cr * .25 - chip * .16, v = (.5 + .34 * b) * (.66 + .45 * pn(p * .5, vec2(8.))) * (.82 + .3 * g2); v = mix(.24, v, blk) * (1. - cr * .6) * (1. + chip * .3) * (1. - run * .35);
      return vec4(h, v, run, 0.); }
    vec4 S(vec2 u) { return uW > .5 ? wallS(u) : floorS(u); }
    void main() { float e = 1. / 1024.; vec4 c = S(vUv); vec2 g = vec2(S(vUv + vec2(e, 0.)).x - S(vUv - vec2(e, 0.)).x, S(vUv + vec2(0., e)).x - S(vUv - vec2(0., e)).x) * 4.; gl_FragColor = vec4(-g / (1. + length(g)) * .5 + .5, c.y, c.z); }` });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), pt = renderer.getRenderTarget(); q.frustumCulled = false; sc.add(q);
  for (const [k, w] of [['uDetF', 0], ['uDetW', 1]]) { const t = mk(); m.uniforms.uW.value = w; renderer.setRenderTarget(t); renderer.render(sc, cam); NAU[k].value = t.texture; } renderer.setRenderTarget(pt); m.dispose(); q.geometry.dispose(); }
/* ---- (M19, the ref: "dark but COLOURED": a pink wash falls down the brick beside every sign + window, gone in a few metres) THE WALLS' LIGHT MAP: 352 x 288 half floats, .25 m a texel, four strips
   (faces +x, -x, +z, -z; along the wall x height), so a wall pixel reads ONE texel instead of looping over the 10 nearest signs, and every sign counts, near or far.
   Each source adds its old spill (the same formula) + a local WASH on the wall it hangs on: longer DOWN the wall than up, gone by R. A sign shot out takes just its own share back out. */
const NAW = { W: 352, H: 72, a: null, half: null, tex: null, src: [], ms: 0 };
const naWPlane = [s => s < 20 ? -5 : -14, s => s > -4 && s < 6 ? 24 : s < 20 ? 5 : 14, s => s > 12 ? -1 : Math.abs(s) > 5 ? 22 : -40, s => s > 14 ? 3 : 40];
function naWashAdd(S, sg) { const { W, H, a } = NAW, r = S.r, c = S.rgb, wx = [1, -1, 0, 0], wz = [0, 0, 1, -1];
  for (let k = 0; k < 4; k++) { const along = k < 2 ? S.z : S.x, i0 = Math.max(0, Math.floor((along - r + 44) * 4)), i1 = Math.min(W - 1, Math.ceil((along + r + 44) * 4));
    for (let i = i0; i <= i1; i++) { const u = (i + .5) / 4 - 44, pl = naWPlane[k](u), dx = S.x - (k < 2 ? pl : u), dz = S.z - (k < 2 ? u : pl), dn = dx * wx[k] + dz * wz[k]; if (dn < -.05 || dn > r) continue; const da = along - u;
      for (let j = 0; j < H; j++) { const y = (j + .5) / 4, dy = S.y - NA.y - y, dd = Math.sqrt(dx * dx + dy * dy + dz * dz); let e = 0; if (S.k && dd < r) { const f = S.k * (1 - dd / r); e = f * f * (Math.max(dn / Math.max(dd, .001), 0) * .7 + .3) * 1.3 * (S.bill ? .3 : .3); }
        if (S.w && dn < 1.3) { const q = Math.hypot(Math.max(Math.abs(da) - S.hw, 0), dy < 0 ? dy * 1.5 : Math.max(dy - S.hh, 0) * .62) / S.R; if (q < 1) e += S.w * (1 - q) * (1 - q); }
        if (e > 0) { const o = ((k * H + j) * W + i) * 3; a[o] += c[0] * e * sg; a[o + 1] += c[1] * e * sg; a[o + 2] += c[2] * e * sg; } } } } }
function naWashUp() { const a = NAW.a, h = NAW.half, f = THREE.DataUtils.toHalfFloat; for (let i = 0, o = 0; i < a.length; i += 3, o += 4) { h[o] = f(Math.max(0, a[i])); h[o + 1] = f(Math.max(0, a[i + 1])); h[o + 2] = f(Math.max(0, a[i + 2])); } NAW.tex.needsUpdate = true; }
function naWashBake() { const t0 = performance.now(), n = NAW.W * NAW.H * 4; NAW.a = new Float32Array(n * 3); NAW.half = new Uint16Array(n * 4); NAW.tex = new THREE.DataTexture(NAW.half, NAW.W, NAW.H * 4, THREE.RGBAFormat, THREE.HalfFloatType); NAW.tex.magFilter = NAW.tex.minFilter = THREE.LinearFilter; NAW.src = [];
  for (const S of NA.neons) { const big = S.slot === 4; NAW.src.push({ x: S.x, y: S.y, z: S.z, rgb: S.rgb, k: S.k || 1, r: S.r || 7, bill: big && (S.r || 7) > 25, w: big ? 0 : S.cko ? .34 : .5, hw: S.cko ? .2 : .9, hh: S.cko ? .2 : .8, R: S.cko ? 3.4 : 4.4, L: S, on: true }); }
  const still = (x, y, z, rgb, w, hw, hh, R) => NAW.src.push({ x, y: y + NA.y, z, rgb, k: 0, r: R + 1.5, w, hw, hh, R, on: true });
  for (const [x, y, z] of NABAN) still(x - Math.sign(x) * .3, y - 1.1, z, [1, .16, .55], .3, .4, 1, 3.2);   /* the banners' pink sigils */
  try { const its = Object.values(NAA.packs).flatMap(P => P.items).filter(it => it.name === 'window');   /* the modeler's lit WINDOWS: its own layout loop (12xa naaFronts), its hash for warm / pink */
    for (const [wx, nx, z0, z1, top] of [[-5, 1, -37, 19, 16], [5, -1, -38, -6, 16], [5, -1, 8, 19, 13], [-14, 1, 24, 39, 11], [14, -1, 24, 39, 12]]) for (let y = 5.4; y < top; y += 2.9) for (let z = z0 + 1; z < z1; z += 2.55) { const k = naaH(z, y * 7 + wx); if (k >= .54 || !its.some(it => it.x === wx && Math.abs(it.z - z) < .02 && Math.abs(it.y - NA.y - y) < .02)) continue; still(wx + nx * .3, y, z, k < .26 ? [1, .55, .18] : [1, .2, .62], .3, .5, .7, 3.6); NAW.win = (NAW.win || 0) + 1; } } catch (e) { NA.log.push(['wash windows', e.message]); }
  for (const S of NAW.src) naWashAdd(S, 1); naWashUp(); NAU.uWash.value = NAW.tex; NAW.ms = performance.now() - t0; }
function naWashTick() { if (!NAW.a) return; let ch = false; for (const S of NAW.src) { if (!S.L) continue; const on = S.L.on > .5; if (on !== S.on) { S.on = on; naWashAdd(S, on ? 1 : -1); ch = true; } } if (ch) naWashUp(); }
const NABAN = [[-5, 10, -20], [-5, 9.4, 3], [-14, 9.5, 30], [14, 9, 33], [-5, 7.5, 15], [5, 8, 8], [5, 7.2, 16.2], [5, 8.6, -14]];
/* (M20) THE WATER is the shared SURFACE KIT's (12zs_surface.js): its height field says where my puddles are (the same answer in the shader + in the game's code, so her steps, landings, skates + shots know they hit water),
   its srfBend bends the reflections: drift, rain, live ripples. The cheap path. A ripple is only ever a bent reflection, never a ring drawn on the floor (Colin). */
const NAP = { k: 3, x: 76.89, z: 84.81 };
function naWater() { if (NAU.srfTN) return; srfTables(); Object.assign(NAU, SRF.U); SRF.lowUsed = true; srfRain(.55); SRF.wet.push((x, z, y) => NA_READY && naIn(x, z) && (!y || Math.abs(y - NA.y) < 1.2) &&  srfPud(x * NAP.k + NAP.x, z * NAP.k + NAP.z) > SRF.U.srfLv.value + .004); }
function naAlleyMat() { if (!NAU.uDetF.value) naDetailBake(); naWater(); return new THREE.ShaderMaterial({ uniforms: NAU, fog: false,
  vertexShader: `attribute vec3 color; attribute float aK; attribute vec2 aU, aS; varying vec3 vC, vN, vW; varying float vK; varying vec2 vU, vS;
    void main() { vC = color; vN = normal; vK = aK; vU = aU; vS = aS; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: NAGL + SRF.src({ low: true }) + `
    uniform sampler2D uAtlas, uDetF, uDetW; uniform vec4 uHer; uniform vec3 uHerC;
    varying vec3 vC, vN, vW; varying float vK; varying vec2 vU, vS;
    void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW), light = vec3(.012, .016, .024);   /* near-black ambient: Caravaggio */
      bool wet = vK > .5 && (vK < 1.5 || vK > 2.5), sky = vK > 1.5 && vK < 2.5; float pud = 0.;
      /* (M16) the baked DETAIL: relief into the normal, the surface's own value, and FOUR WETNESSES side by side: dry rough -> damp sheen -> thin film -> standing puddle */
      vec3 wb = vec3(0.); float damp = 0., dv = .5, big = 1., arr = 0.; vec3 dir = vec3(0.), rimc = vec3(0.);
      if (wet) { vec4 D = texture2D(uDetF, vW.xz / 9.6); float nb = srfPud(vW.xz * ${NAP.k.toFixed(1)} + vec2(${NAP.x}, ${NAP.z})) - srfLv + (D.a - .5) * .028; pud = smoothstep(-.004, .014, nb); damp = smoothstep(-.17, -.02, nb); if (pud > .01) wb = srfBend(vW.xz) * pud; dv = D.b; vec2 g = D.rg * 2. - 1.; N = normalize(vec3(g.x * mix(.9, .04, pud), 1., g.y * mix(.9, .04, pud))); }
      else if (!sky && vK < .5 && abs(N.y) < .5) { big = smoothstep(1.2, 2.5, min(vS.x, vS.y)); float hw = abs(N.x) > .5 ? vW.z : vW.x; vec4 D = texture2D(uDetW, vec2(hw, vW.y - uGY) / 9.6); vec2 g = (D.rg * 2. - 1.) * big; damp = D.a * big; dv = mix(.5, D.b, big); arr = smoothstep(.09, .24, length(g)) * smoothstep(.7, .36, D.b); N = normalize(N + (abs(N.x) > .5 ? vec3(0., g.y, g.x) : vec3(g.x, g.y, 0.)) * .8); }
      for (int i = 0; i < ${NAL}; i++) { vec3 toL = uLp[i].xyz - vW; if (dot(toL, toL) > 196.) continue;   /* (M18) past its 14 m reach a lamp gives exactly 0: skip it */ vec3 e = naLamp(i, vW, toL); light += e * (max(dot(N, toL), 0.) * .85 + .15); dir += toL * dot(e, vec3(.34)); }
      vec3 fN = normalize(vN), wash = vec3(0.); float lw = 0.; bool wall = !wet && !sky && abs(fN.y) < .5;
      if (wall) { wash = naWash(vW, fN); lw = dot(wash, vec3(.3, .59, .11)); dir += (fN + vec3(0., .5, 0.)) * lw; rimc = wash; }
      else if (!sky) for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNp[j]; vec3 d = S.xyz - vW; float dd = length(d); if (dd > uNr[j]) continue; float f = S.w * clamp(1. - dd / uNr[j], 0., 1.); vec3 e = uNc[j] * f * f * (j == 4 ? .3 : 1.); d /= max(dd, .001); float nl = dot(N, d); light += e * (max(nl, 0.) * .7 + .3); dir += d * dot(e, vec3(.34)); }   /* (M11) the BILLBOARD's spill held down: it washed the whole plaza pale */
      float lum = dot(light, vec3(.3, .59, .11)), band = lum < .05 ? lum * .6 : lum < .32 ? .16 + (lum - .05) * .2 : .3 + .42 * (1. - exp(-(lum - .32) * 2.2));   /* (M11) the top band saturates: pools of light, never a pale sheet */   /* the TOON ramp: 3 bands, the darks stay dark */
      vec3 tint = light / max(lum, 1e-3), base = vC * (wet ? mix(mix(.46, .27, damp), .1, pud) * mix(dv * 2.1, dv * 1.6 + .2, pud) : mix(1., dv * 1.45, big));   /* (M11) the wet floor dark: its light is the reflections */
      vec3 c = base * tint * band * 3.2; c /= 1. + max(0., dot(c, vec3(.3, .59, .11)) - .62) * 1.4;   /* (M10) TOON: a soft shoulder on the highlights (no pale blow-out by the warm lamp) */
      if (wall) { float t = clamp(lw * 2.4, 0., 1.); t *= t * .55 + .45; t = mix(t, floor(t * 4. + .5) / 4., .45); c += base * (wash / max(lw, 1e-3)) * t * (1.05 + .5 * smoothstep(.5, .56, dv) + .5 * (dot(N, fN) - .9)); }   /* (M19) the wash's own fall-off, in soft painted steps (the 3-band ramp lifted its faint edge to a mid tone and the pools ran together); the paler stones take it flat and crisp */
      if (!sky) { /* (M16) one SPEC from where the light mostly comes, sharper as it gets wetter; a faint cool SKY sheen on the relief, so the dark is never empty; HER light falls on the ground's relief (no more petal decal) */
        float dl = length(dir); if (dl > 1e-3) { float sp = pow(max(dot(N, normalize(dir / dl + V)), 0.), mix(14., 70., damp)) * mix(.12, .8, damp) * (1. - pud * .7); c += tint * min(lum, 1.) * sp * (wet ? .5 : .3) * big; }
        float fr = 1. - max(dot(N, V), 0.); fr *= fr * fr; c += (wet ? vec3(.022, .032, .056) : vec3(.009, .012, .022) * big) * (dv * 1.7 * (1. - pud * .6) * (.75 + 1.1 * dot(N, vec3(.55, 0., .6))) + fr * mix(.35, 1.3, damp));
        if (pud > .01) { float rl = naNoise(vW.xz * vec2(2.6, 6.) + vec2(uT * .3, uT * .8)) - .5; vec3 rr = reflect(-V, normalize(vec3(wb.x * .6, 1., wb.y * .6))); vec2 q = vec2(atan(rr.x + rl * .05, abs(rr.z) + .15) * 9., rr.y * 9. + rl * .5), w = q * vec2(3., 1.1), wi = floor(w), wf = fract(w); float th = naHash(vec2(floor(q.x), 5.)), tw = smoothstep(.05, .45, fract(q.x)) * smoothstep(1., .85, fract(q.x));
          float on = step(.74, naHash(wi + 11.)) * smoothstep(.0, .35, wf.x) * smoothstep(1., .65, wf.x) * smoothstep(0., .5, wf.y) * smoothstep(1., .5, wf.y); vec3 wc = mix(vec3(1., .2, .62), vec3(1., .56, .24), step(.6, naHash(wi + 2.3)));
          c += pud * (.4 + .6 * fr) * (mix(vec3(.040, .048, .12), vec3(.085, .10, .23), th * tw) + wc * on * .36) * (.55 + .95 * dv) * (1. + clamp(wb.z, -.5, 1.) * .5); }   /* (M17) a STANDING PUDDLE hands back the CITY: hazy tower columns + their pink / amber windows smeared by the ripple, the tiles showing through: never a flat dark shape */
        if (wet && uHer.w > .001) { vec3 hd = uHer.xyz - vW; float hl = length(hd), hf = clamp(1. - hl / 3.2, 0., 1.); hd /= max(hl, .01); c += uHerC * uHer.w * hf * hf * (max(dot(N, hd), 0.) * dv * 2. + pow(max(dot(N, normalize(hd + V)), 0.), mix(12., 50., damp)) * mix(.25, 1.1, damp)); } }
      // INK: face borders + panel lines (the illustrated read), only where there is light to see them by
      vec2 fw = fwidth(vU) + 1e-4, eb = smoothstep(fw * 1.2, fw * 2.4, min(vU, vS - vU));   /* both edges of every face */ float ink = 1. - min(eb.x, eb.y);
      if (!wet && abs(N.y) < .5) { float py = abs(fract(vW.y / 1.6) - .5), fy = fwidth(vW.y / 1.6); ink = max(ink, (1. - smoothstep(fy * .6, fy * 1.6, .5 - py)) * .55);
        float hz = (abs(N.x) > .5 ? vW.z : vW.x) / 2.4 + floor(vW.y / 1.6) * .5, px = abs(fract(hz) - .5), fx = fwidth(hz); ink = max(ink, (1. - smoothstep(fx * .6, fx * 1.6, .5 - px)) * .45); }   /* STONE BLOCKS: a running bond of ink joints */
      if (vK > 2.5) { float sl = step(.5, fract(vW.x * 6.)); c *= .2 + .3 * sl; }   /* the DRAIN grate: slots */
      c *= 1. - ink * .75;
      if (!wet && !sky && vK < .5) { c *= mix(.5, 1., smoothstep(0., 1.5, vW.y - uGY)); }   /* (M11) a dark damp wall foot (the drip streaks are in the baked detail) */
      if (sky) { vec2 wq = vec2((abs(N.x) > .5 ? vW.z : vW.x) / 1.7, (vW.y - uGY) / 2.4), wc = floor(wq), wf = fract(wq); float tid = naHash(floor(vec2(vS.y, vS.y * 1.7) * 9.)), lit = step(.7 + .2 * tid, naHash(wc + floor(tid * 40.))), win = step(.25, wf.x) * step(wf.x, .75) * step(.3, wf.y) * step(wf.y, .78);
        vec3 wcol = mix(vec3(1., .32, .72), vec3(1., .62, .3), step(.8, naHash(wc + 3.1))); float hy = vW.y - uGY, sd = length(cameraPosition - vW), hz = 1. - exp(-max(sd - 34., 0.) * mix(.018, .04, tid));   /* (M17, the ref) the city's AIR: blue-violet haze, thick low down + with distance, a breath of the board's cyan over the plaza; the windows shine through. (The alley's own near-black fog ate the towers whole.) */
        vec3 air = mix(vec3(.098, .118, .30), vec3(.036, .042, .125), smoothstep(8., 60., hy)) + vec3(.0, .07, .085) * exp(-abs(vW.x) * .045 - max(hy - 12., 0.) * .07); air *= .86 + .28 * naNoise(vec2(vW.x * .05 + uT * .02, hy * .07));
        c = mix(vC * .16, air, hz * .94) * (abs(N.x) > .5 ? .62 : 1.) * (1. - (1. - eb.x) * .35) + wcol * lit * win * 1.5 * (.75 + .25 * sin(uT * .3 + wc.x)) * (1. - hz * .55); }   /* the SKYLINE: lit pink / warm windows */
      if (wet) {   /* WET GROUND: each light handed back as a long broken streak toward the viewer (analytic, per light; Typhoon's break-up noise idea) */
        vec3 R = reflect(-V, normalize(vec3(N.x * .07 + wb.x * .55, 1., N.z * .07 + wb.y * .55))),   /* (M16) each tile hands the light back at its own slight tilt */ up = normalize(cross(uCR, R)); vec3 refl = vec3(0.);
        float kh = mix(900., 4000., pud), kv = mix(9., 60., pud), brkL = mix(.35 + 1.3 * smoothstep(.3, .75, naNoise(vW.xz * vec2(1.6, 7.) + vec2(0., uT * 1.7))), 1., pud * .5), brkN = .4 + .8 * naNoise(vW.xz * vec2(2., 6.) - uT * .9);   /* (M16) the break-up noise once a pixel, not once a light (18x): the same picture */
        for (int i = 0; i < ${NAL}; i++) { vec4 L = uLp[i]; if (L.w < .01) continue; vec3 Lm = vec3(L.x, 2. * uGY - L.y, L.z), d = normalize(Lm - vW), df = R - d; float rd0 = dot(R, d); if (rd0 < .55) continue; float eh = dot(df, uCR), ev = dot(df, up);
          float s = exp(-eh * eh * kh) * exp(-ev * ev * kv) * smoothstep(.55, .9, rd0);
          refl += uLc[i] * L.w * s * brkL; }
        for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNp[j]; if (S.w < .01) continue; vec3 Lm = vec3(S.x, 2. * uGY - S.y, S.z), d = normalize(Lm - vW), df = R - d; float rd0 = dot(R, d); if (rd0 < .55) continue; float eh = dot(df, uCR), ev = dot(df, up);
          refl += uNc[j] * S.w * exp(-eh * eh * kh * .5) * exp(-ev * ev * kv * .6) * smoothstep(.55, .9, rd0) * brkN; }
        float wk = mix(mix(.16, .5, damp), .95, pud); c += refl * wk;
        { vec3 rr = R; rr.x += (naNoise(vW.xz * vec2(1.5, 8.) + vec2(0., uT * .8)) - .5) * mix(.012, .05, smoothstep(4., 14., length(cameraPosition - vW))) + wb.x * .5;   /* (M15) the BILLBOARD in the wet floor as the ref draws it: narrow vertical STREAKS. The view ray off the ground meets the board's plane; its art is smeared far down the column (5 taps), split in columns by where it hits the board, some of them PINK (the slogan, the lanterns), broken in rows + tile by tile, soft at every edge */
          float tz = (39.9 - vW.z) / max(rr.z, 1e-3); vec3 hp = vW + rr * tz; vec2 bu = vec2(.5 - hp.x / 23., (hp.y - uGY - 7.9) / 12.94 + .5); float xm = vW.x + rr.x * (21. - vW.z) / max(rr.z, 1e-3);
          if (rr.z > .02 && bu.x > 0. && bu.x < 1. && bu.y > -.1 && bu.y < 1.3 && (vW.z > 21. || abs(xm) < 5.)) { float sp = mix(.17, .08, pud); vec3 bc = vec3(0.); for (int k = -2; k <= 2; k++) bc += texture2D(uAtlas, vec2(bu.x, .2353 + clamp(bu.y + float(k) * sp, .04, .96) * .5294)).rgb * .2;
            float edge = smoothstep(0., .06, bu.x) * smoothstep(1., .94, bu.x) * smoothstep(1.3, .55, bu.y) * smoothstep(-.1, .02, bu.y), col = smoothstep(.38, .72, naNoise(vec2(hp.x * 1.35, 3.))), pk = smoothstep(.52, .64, naNoise(vec2(hp.x * .8 + 17., 8.)));
            float brk = smoothstep(.25, .7, naNoise(vW.xz * vec2(1.2, 6.) + vec2(0., uT * 1.1))), tj = naHash(floor(vW.xz / .6));
            bc = mix(bc, vec3(1., .13, .55) * (dot(bc, vec3(.3, .59, .11)) * 1.5 + .06), pk * .9); c += bc * edge * (.1 + 1.25 * col) * wk * mix(.35 + .9 * brk, 1., pud) * mix(.65, 1.2, tj) * smoothstep(60., 25., tz); } } }
      float fd = length(cameraPosition - vW); if (!sky) c = mix(c, uFogC, 1. - exp(-fd * uFogD));
      if (!wet && !sky) { vec2 mp = min(vU, vS - vU) / fw; float me = min(mp.x, mp.y);   /* pixels in from the nearest border */ float gate = smoothstep(.025, .11, lw);   /* (M19) only INSIDE a wash; none in the dark */
        if (arr * gate > .01) { vec3 tg = abs(fN.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.), lu = vec3(.3, .59, .11), rt = tg * (dot(naWash(vW + tg * .5, fN), lu) - lw) + vec3(0., dot(naWash(vW + vec3(0., .5, 0.), fN), lu) - lw + .002, 0.); arr *= gate * smoothstep(-.02, .1, dot(N, normalize(rt))) * smoothstep(.22, .45, naNoise(vec2(vW.x + vW.z, vW.y) * .8)); } else arr = 0.;   /* the bevel turned TO the sign (up the wash's slope), in long broken stretches */
        arr = max(arr, smoothstep(1.6, 2.4, me) * (1. - smoothstep(4.5, 6.5, me)) * .8 * gate); if (arr > .01) c += naRim(rimc, 0., arr, .3 + damp * .7) * exp(-fd * uFogD * .5) * smoothstep(90., 40., fd); }   /* (M18) the signs' RIM on every arris: just inside the ink line, + the stones' own bevels */
      vec3 rd = -V; for (int i = 0; i < ${NAL}; i++) { vec4 L = uLp[i]; if (L.w < .01) continue; vec3 Lo = L.xyz - cameraPosition; float t0 = dot(Lo, rd), h2 = max(dot(Lo, Lo) - t0 * t0, .09); if (h2 > 200.) continue; float h = sqrt(h2);
        float ha = (fd - t0) / h, hb = -t0 / h; c += uLc[i] * L.w * (atan(ha - hb, 1. + ha * hb) / h) * .007 * (1. - h2 * .005); }   /* the lamp HALO in the mist: closed form along the view ray (Typhoon post.js, MIT) */
      gl_FragColor = vec4(c, 1.); }` }); }
// ---------------------------------------------------------------- LAMPS: poles + heads (one merged mesh, the heads glow while lit), mist cones (one merged mesh)
function naLampsBuild() { const Y = NA.y, spots = [[-4.2, -30], [4.2, -18], [-4.2, -6], [4.2, 9], [4.95, 18.6, 1], [18, 1], [12.6, 30], [4.95, -26, 1]], cols = [[1, .78, .45], [1, .72, .4], [.75, .9, 1], [1, .78, .45], [1, .46, .12], [.7, .95, .85], [1, .62, .28], [1, .55, .22]];   /* the last: a WARM WALL LAMP on her side (Colin's ref) */
  const pp = [], pc = [], pl = [], ci = [], cp = [], cl = [], cv = []; let pv = 0, cvn = 0;
  spots.forEach(([x, z, wall], i) => { const side = x < 0 ? 1 : x > 10 ? 0 : -1, hx = wall ? x + (x < 0 ? .55 : -.55) : x + side * 1.4, hy = Y + (wall ? 3.7 : 5.6), L = { i, x: hx, y: hy, z, on: 1, k: 1, col: cols[i], die: 0, gain: i === 4 ? 1.9 : 1 };   /* (M9) the corner SODIUM lamp by her hero spot: the warm key light */ NA.lamps.push(L);
    const box = (x0, y0, z0, x1, y1, z1, lit) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const a = g.attributes.position;
      for (let k = 0; k < a.count; k++) { pp.push(a.getX(k), a.getY(k), a.getZ(k)); pc.push(lit ? 1 : 0); pl.push(i); } const I = g.index.array; for (const q of I) pv >= 0 && pi.push(q + pvb.v); pvb.v += a.count; };
    const pi = NA._pi || (NA._pi = []), pvb = NA._pvb || (NA._pvb = { v: 0 });
    if (wall) { const sx = x < 0 ? 1 : -1; box(Math.min(x, x + sx * .12), hy + .1, z - .2, Math.max(x, x + sx * .12), hy + .6, z + .2, 0); box(Math.min(hx, x + sx * .1), hy + .3, z - .05, Math.max(hx, x + sx * .1), hy + .38, z + .05, 0); }   /* a sconce on either wall */   /* the sconce: a plate on the wall + an arm */
    else { box(x - .1, Y, z - .1, x + .1, Y + 6, z + .1, 0); box(Math.min(x, hx) - .06, Y + 5.9, z - .06, Math.max(x, hx) + .06, Y + 6.02, z + .06, 0); } box(hx - .32, hy, z - .22, hx + .32, hy + .3, z + .22, 0); box(hx - .24, hy - .08, z - .16, hx + .24, hy + .02, z + .16, 1);
    // the mist CONE: an open cone from the head down to the ground
    const seg = 18, R0 = .25, R1 = 3.4, H = hy - Y - .05; for (let s = 0; s <= seg; s++) { const a = s / seg * 6.2832; for (const [r, y, f] of [[R0, hy - .05, 0], [R1, Y + .02, 1]]) { cp.push(hx + Math.cos(a) * r, y, z + Math.sin(a) * r); cv.push(f, s / seg); cl.push(i); } }
    for (let s = 0; s < seg; s++) { const a = cvn + s * 2; ci.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } cvn += (seg + 1) * 2; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(pc, 1)); g.setAttribute('aL', new THREE.Float32BufferAttribute(pl, 1)); g.setIndex(NA._pi); g.computeVertexNormals(); g.computeBoundingSphere();
  const poles = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: NAU, fog: false, toneMapped: false,
    vertexShader: `attribute float aLit, aL; varying float vLit, vOn; varying vec3 vW, vN; uniform vec4 uLp[${NAL}]; void main() { vLit = aLit; float on = 0.; for (int i = 0; i < ${NAL}; i++) if (abs(float(i) - aL) < .5) on = uLp[i].w; vOn = on; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NAGL + `varying float vLit, vOn; varying vec3 vW, vN; void main() { vec3 toL, light = vec3(.01); for (int i = 0; i < ${NAL}; i++) { vec3 e = naLamp(i, vW + normalize(vN) * .3, toL); light += e * .4; }
      vec3 c = vLit > .5 ? mix(vec3(.08, .07, .06), vec3(3.2, 2.6, 1.7), vOn) : vec3(.07, .07, .08) * (1. + light * 6.); float fd = length(cameraPosition - vW); c = mix(c, uFogC, (1. - exp(-fd * uFogD)) * (vLit > .5 ? .4 : 1.)); gl_FragColor = vec4(c, 1.); }` }));
  poles.name = 'alley lamps'; poles.frustumCulled = false; scene.add(poles); NA.meshes.push(poles);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('aV', new THREE.Float32BufferAttribute(cv, 2)); cg.setAttribute('aL', new THREE.Float32BufferAttribute(cl, 1)); cg.setIndex(ci); cg.computeVertexNormals();
  const cones = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: NAU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: `attribute vec2 aV; attribute float aL; uniform vec4 uLp[${NAL}]; uniform vec3 uLc[${NAL}]; varying vec2 vV; varying vec3 vW, vN, vCol; varying float vOn; void main() { vV = aV; float on = 0.; vec3 col = vec3(0.); for (int i = 0; i < ${NAL}; i++) if (abs(float(i) - aL) < .5) { on = uLp[i].w; col = uLc[i]; } vOn = on; vCol = col; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NAGL + `varying vec2 vV; varying vec3 vW, vN, vCol; varying float vOn; void main() { if (vOn < .01) discard; vec3 V = normalize(cameraPosition - vW); float face = pow(abs(dot(normalize(vN), V)), 1.4), y = vV.x;
      float mist = .5 + .7 * naNoise(vec2(vV.y * 14. + uT * .2, vW.y * 1.3 - uT * .35)) * naNoise(vW.xz * .7 + uT * .1);
      float k = face * (1. - y * .72) * (1. - y * .5) * smoothstep(0., .06, y) * mist * vOn * .42 * smoothstep(2., 7., length(cameraPosition - vW));   /* never a sheet over the lens */ gl_FragColor = vec4(vCol * k, 1.); }` }));
  cones.name = 'alley mist cones'; cones.frustumCulled = false; cones.renderOrder = 4; scene.add(cones); NA.meshes.push(cones); }
// ---------------------------------------------------------------- RAIN: streaks in each lamp cone + a drizzle volume round the camera, one instanced draw
function naRainBuild() { const nC = 140, nD = 900, n = NAL * nC + nD, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()), th = Math.random() * 6.2832; a.set(i < NAL * nC ? [Math.floor(i / nC), r * Math.cos(th), r * Math.sin(th), Math.random()] : [-1, Math.random(), Math.random(), Math.random()], i * 4); }
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; NA.rainN = [n, NAL * nC + Math.round(nD * .4)];   /* [HIGH, LOW] */
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: NAU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    vertexShader: NAGL + `attribute vec4 aR; varying float vA; varying vec2 vUv; varying vec3 vCol;
      void main() { vec3 p; float len, wid; vUv = uv; vec3 col = vec3(0.); float a = 0.;
        if (aR.x >= -.5) { vec4 L = vec4(0.); vec3 lc = vec3(0.); for (int i = 0; i < ${NAL}; i++) if (abs(float(i) - aR.x) < .5) { L = uLp[i]; lc = uLc[i]; }
          float H = L.y - uGY, f = fract(aR.w + uT * (7.5 / max(H, 1.))), y = L.y - f * H, rr = mix(.25, 3.2, f); p = vec3(L.x + aR.y * rr, y, L.z + aR.z * rr); len = .85; wid = .018;
          a = L.w * (1. - f * .7) * (1. - length(aR.yz) * .6); col = lc; }   /* inside its lamp's cone, dying with it */
        else { vec3 box = vec3(16., 12., 16.); vec3 s = vec3(aR.y, aR.z, aR.w) * box; s.y -= uT * 6.5; p = mod(s - cameraPosition + box * .5, box) - box * .5 + cameraPosition; p.y = max(p.y, uGY); len = .35; wid = .008;
          vec3 view = normalize(p - cameraPosition); for (int i = 0; i < ${NAL}; i++) { vec3 toL; vec3 e = naLamp(i, p, toL); float c = dot(view, toL); col += e * (naHG(c, .85) * 1.6 + .04); }   /* the DRIZZLE: lit only where a lamp reaches (forward scatter) */
          a = 1.; }
        vec3 V = normalize(cameraPosition - p), side = normalize(cross(vec3(0., 1., 0.), V)); float dist = length(cameraPosition - p);
        vec3 w = p + side * (position.x * max(wid, dist * .0016)) + vec3(.03, -1., 0.) * position.y * len * -1.; vA = a * clamp(wid / max(wid, dist * .0016), .15, 1.) * exp(-dist * .045) * smoothstep(1.2, 3.8, dist);   /* no giant streaks across the lens */ vCol = col;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying float vA; varying vec2 vUv; varying vec3 vCol; void main() { float e = (1. - pow(abs(vUv.x - .5) * 2., 2.)) * smoothstep(0., .3, vUv.y) * smoothstep(1., .7, vUv.y); gl_FragColor = vec4(vCol * vA * e * 1.05, 1.); }` }));
  m.name = 'alley rain'; NA.rain = g; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); NA.meshes.push(m); }
// ---------------------------------------------------------------- NEON SIGNS: one canvas atlas (4 slots), one draw. SHAREABLE: naScreenDraw(slot, fn(ctx, w, h))
function naAtlas() { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1088; NA.atlas = cv; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; NAU.uAtlas.value = t; return t; }
const NASLOT = [[0, 0, 256, 256], [256, 0, 256, 256], [512, 0, 256, 256], [768, 0, 256, 256], [0, 256, 1024, 576], [0, 832, 512, 256], [512, 832, 256, 256]];   /* (M7) 1024 x 1088: 0-3 signs, 4 the BILLBOARD (1024 x 576 = 16:9, Colin's art), 5 a spare wide screen, 6 the poster */   /* (M5) 1024 x 1024: 0-3 signs, 4 the BILLBOARD (1024 x 512), 5 a spare wide screen, 6 the poster */   /* [x, y, w, h] on the atlas: 0-3 signs, 4 the BILLBOARD, 5 a spare wide screen */
function naSlotUV(slot) { const [x, y, w, h] = NASLOT[slot]; return [x / 1024, 1 - (y + h) / 1088, (x + w) / 1024, 1 - y / 1088]; }
function naScreenDraw(slot, fn, keep = true) { if (keep) (NA.slotFn || (NA.slotFn = {}))[slot] = fn; const cv = NA.atlas, x = cv.getContext('2d'), [sx, sy, w, h] = NASLOT[slot]; x.save(); x.translate(sx, sy); x.clearRect(0, 0, w, h); x.beginPath(); x.rect(0, 0, w, h); x.clip(); try { fn(x, w, h); } catch (e) {} x.restore(); NAU.uAtlas.value.needsUpdate = true; }
function naNeonText(txt, col, sub) { return (x, w, h) => { x.fillStyle = '#05060a'; x.fillRect(0, 0, w, h); x.strokeStyle = col; x.lineWidth = 6; x.shadowColor = col; x.shadowBlur = 18; x.strokeRect(14, 14, w - 28, h - 28);
  x.font = 'bold ' + (txt.length > 4 ? 56 : 84) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(txt, w / 2, h * (sub ? .42 : .5)); if (sub) { x.font = 'bold 30px sans-serif'; x.fillText(sub, w / 2, h * .72); } }; }
function naBillboard(x, w, h) {   /* NEURO BLISS v3 (our invented brand, after Colin's ref), drawn at 1024 x 512: a holo panel, a smiling woman in ink + cel shading, the pink pill, the bottle */
  const k = w / 512; x.save(); x.scale(k, k); const W = 512, H = h / k;
  const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#03313a'); bg.addColorStop(.55, '#0b5b66'); bg.addColorStop(1, '#022630'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(140,255,250,.1)'; x.lineWidth = .6; for (let q = 0; q < W; q += 12) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, H); x.stroke(); } for (let q = 0; q < H; q += 12) { x.beginPath(); x.moveTo(0, q); x.lineTo(W, q); x.stroke(); }
  const glo = x.createRadialGradient(W * .32, H * .46, 6, W * .32, H * .46, W * .34); glo.addColorStop(0, 'rgba(130,255,240,.5)'); glo.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = glo; x.fillRect(0, 0, W, H);
  const cx = W * .31, cy = H * .44, ink = '#01262b', sk = '#56d6cf', skD = '#2f9f9b', skL = '#a5fff6', hr = '#1f9c9e', hrL = '#5fe6e0';
  x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = ink;
  // the HAIR: a big wavy mass with strands
  x.lineWidth = 2.6; x.fillStyle = hr; x.beginPath(); x.moveTo(cx - 78, cy + 120); x.bezierCurveTo(cx - 120, cy + 10, cx - 92, cy - 96, cx - 6, cy - 100); x.bezierCurveTo(cx + 78, cy - 104, cx + 104, cy - 26, cx + 78, cy + 38); x.bezierCurveTo(cx + 64, cy + 78, cx + 84, cy + 100, cx + 70, cy + 124); x.lineTo(cx - 78, cy + 124); x.fill(); x.stroke();
  x.strokeStyle = hrL; x.lineWidth = 1.3; for (let q = 0; q < 16; q++) { const a = q / 16; x.beginPath(); x.moveTo(cx - 70 + a * 150, cy - 86 + Math.sin(a * 6) * 8); x.bezierCurveTo(cx - 100 + a * 170, cy - 20, cx - 92 + a * 170, cy + 50, cx - 76 + a * 150, cy + 118); x.stroke(); } x.strokeStyle = ink;
  // the FACE, cel-shaded (a shadow side), the neck + shoulders
  x.lineWidth = 2.6; x.fillStyle = sk; x.beginPath(); x.moveTo(cx - 22, cy + 52); x.lineTo(cx - 26, cy + 96); x.quadraticCurveTo(cx - 80, cy + 104, cx - 96, cy + 140); x.lineTo(cx + 96, cy + 140); x.quadraticCurveTo(cx + 74, cy + 102, cx + 26, cy + 96); x.lineTo(cx + 24, cy + 50); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(cx - 46, cy - 6); x.bezierCurveTo(cx - 50, cy + 40, cx - 26, cy + 68, cx + 4, cy + 70); x.bezierCurveTo(cx + 36, cy + 68, cx + 54, cy + 36, cx + 50, cy - 10); x.bezierCurveTo(cx + 46, cy - 54, cx - 42, cy - 56, cx - 46, cy - 6); x.fill(); x.stroke();
  x.fillStyle = skD; x.beginPath(); x.moveTo(cx + 50, cy - 10); x.bezierCurveTo(cx + 54, cy + 36, cx + 36, cy + 68, cx + 4, cy + 70); x.bezierCurveTo(cx + 30, cy + 54, cx + 40, cy + 26, cx + 38, cy - 8); x.closePath(); x.fill();   /* the shadow side */
  x.fillStyle = skL; x.beginPath(); x.ellipse(cx - 24, cy + 18, 10, 6, -.3, 0, 6.283); x.fill(); x.beginPath(); x.ellipse(cx + 24, cy + 14, 9, 5, .3, 0, 6.283); x.fill();   /* cheek light */
  // the FRINGE over the brow
  x.fillStyle = hr; x.beginPath(); x.moveTo(cx - 52, cy - 2); x.bezierCurveTo(cx - 40, cy - 70, cx + 42, cy - 74, cx + 56, cy - 14); x.bezierCurveTo(cx + 34, cy - 34, cx + 14, cy - 22, cx + 6, cy - 40); x.bezierCurveTo(cx - 8, cy - 22, cx - 30, cy - 30, cx - 52, cy - 2); x.fill(); x.stroke();
  // closed blissful EYES with lashes, brows
  x.lineWidth = 3; for (const [ex, ey, sd] of [[cx - 20, cy + 4, -1], [cx + 22, cy, 1]]) { x.beginPath(); x.arc(ex, ey, 11, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); for (let q = 0; q < 3; q++) { const a = Math.PI * (1.15 + q * .3); x.beginPath(); x.moveTo(ex + Math.cos(a) * 11, ey + Math.sin(a) * 11); x.lineTo(ex + Math.cos(a) * 16 + sd * 2, ey + Math.sin(a) * 16 - 2); x.stroke(); }
    x.lineWidth = 2; x.beginPath(); x.moveTo(ex - 12, ey - 14); x.quadraticCurveTo(ex, ey - 20, ex + 12, ey - 15); x.stroke(); x.lineWidth = 3; }
  x.fillStyle = '#ff5fbd'; x.beginPath(); x.moveTo(cx - 14, cy + 34); x.quadraticCurveTo(cx + 4, cy + 58, cx + 26, cy + 30); x.quadraticCurveTo(cx + 6, cy + 40, cx - 14, cy + 34); x.fill(); x.lineWidth = 2.2; x.stroke();   /* the open SMILE */
  x.fillStyle = '#ffe8f6'; x.beginPath(); x.moveTo(cx - 9, cy + 37); x.quadraticCurveTo(cx + 5, cy + 42, cx + 21, cy + 33); x.lineTo(cx + 19, cy + 37); x.quadraticCurveTo(cx + 5, cy + 45, cx - 8, cy + 40); x.fill();   /* teeth */
  x.fillStyle = '#ff5fbd'; x.beginPath(); x.moveTo(cx - 34, cy + 22); x.lineTo(cx - 26, cy + 34); x.lineTo(cx - 18, cy + 22); x.closePath(); x.fill();   /* our TRIANGLE on her cheek */
  x.fillStyle = ink; x.fillRect(cx - 26, cy + 88, 52, 6); x.fillStyle = '#ff5fbd'; x.beginPath(); x.moveTo(cx - 6, cy + 94); x.lineTo(cx + 6, cy + 110); x.lineTo(cx + 18, cy + 94); x.closePath(); x.fill();   /* the choker + sigil */
  // her raised HAND + the PILL
  x.fillStyle = sk; x.lineWidth = 2.6; x.beginPath(); x.moveTo(cx + 88, H); x.bezierCurveTo(cx + 92, cy + 60, cx + 100, cy + 26, cx + 116, cy + 2); x.bezierCurveTo(cx + 120, cy - 8, cx + 134, cy - 6, cx + 132, cy + 6); x.lineTo(cx + 140, cy - 2); x.bezierCurveTo(cx + 146, cy + 2, cx + 144, cy + 14, cx + 136, cy + 18); x.bezierCurveTo(cx + 124, cy + 44, cx + 120, cy + 80, cx + 124, H); x.fill(); x.stroke();
  x.save(); x.translate(cx + 134, cy - 18); x.rotate(-.6); x.shadowColor = '#ff6fd0'; x.shadowBlur = 18; x.fillStyle = '#ff4fb8'; x.beginPath(); x.arc(-8, 0, 8, Math.PI / 2, Math.PI * 1.5); x.lineTo(0, -8); x.lineTo(0, 8); x.fill(); x.fillStyle = '#fff0f8'; x.beginPath(); x.arc(8, 0, 8, -Math.PI / 2, Math.PI / 2); x.lineTo(0, 8); x.lineTo(0, -8); x.fill(); x.restore();
  // the TYPE
  x.shadowColor = '#5ff'; x.shadowBlur = 14; x.fillStyle = '#e0fffb'; x.font = 'bold italic 58px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('NEURO', W * .57, H * .28); x.fillText('BLISS', W * .57, H * .49); x.font = 'bold 20px sans-serif'; x.fillText('™', W * .57 + 172, H * .36);
  x.shadowColor = '#f6c'; x.fillStyle = '#ff8fd6'; x.font = 'bold italic 26px sans-serif'; x.fillText('EAT.', 20, H * .66); x.fillText('DRIFT.', 20, H * .77); x.fillText('OBEY. ♡', 20, H * .88);
  x.shadowColor = '#5ff'; x.fillStyle = '#d8fffb'; x.font = 'bold 17px sans-serif'; ['HAPPIER', 'SLOWER', 'SIMPLER', 'ENOUGH™'].forEach((t, q) => x.fillText('✓ ' + t, W * .6, H * .62 + q * 21));
  // the BOTTLE
  x.shadowBlur = 10; x.fillStyle = 'rgba(200,255,250,.85)'; x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.rect(W * .86, H * .6, 52, 70); x.fill(); x.stroke(); x.fillStyle = '#ff5fbd'; x.fillRect(W * .86 + 4, H * .6 - 10, 44, 12); x.fillStyle = ink; x.font = 'bold 11px sans-serif'; x.fillText('NEURO', W * .86 + 6, H * .6 + 28); x.fillText('BLISS™', W * .86 + 6, H * .6 + 42);
  // holo FRAME + glitch bars + scanlines
  x.shadowBlur = 0; x.strokeStyle = '#9ffcf8'; x.lineWidth = 3; x.strokeRect(5, 5, W - 10, H - 10); x.strokeRect(12, 12, 40, 3); x.strokeRect(W - 52, H - 15, 40, 3);
  x.fillStyle = 'rgba(160,255,250,.16)'; for (const [y0, hh] of [[H * .2, 3], [H * .58, 2], [H * .83, 4]]) x.fillRect(0, y0, W, hh); x.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1); x.restore(); }
function naPoster(x, w, h) { x.fillStyle = '#e8d6c8'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4a6c8'; x.fillRect(16, 16, w - 32, h * .62); x.strokeStyle = '#3a2030'; x.lineWidth = 4;   /* a peeling poster: the same girl, laughing */
  x.beginPath(); x.ellipse(w * .5, h * .34, 44, 54, .1, 0, 6.283); x.stroke(); x.beginPath(); x.arc(w * .5, h * .4, 22, .2, Math.PI - .2); x.stroke(); x.fillStyle = '#3a2030'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.fillText('NEURO BLISS', w * .5, h * .82);
  x.fillStyle = '#05060a'; x.beginPath(); x.moveTo(w, 0); x.lineTo(w * .55, 0); x.lineTo(w * .8, h * .12); x.lineTo(w * .7, h * .24); x.lineTo(w, h * .3); x.fill(); x.beginPath(); x.moveTo(0, h); x.lineTo(w * .3, h); x.lineTo(w * .12, h * .86); x.lineTo(0, h * .9); x.fill(); }   /* torn corners */
/* SCREEN BREAK / FIX (for the gawker crowds: shoot the billboard): a screen goes BLACK with cracks + a dying flicker, its neon spill off, sparks + glass;
   fix repaints what was there (the last naScreenDraw of that slot) and lights it again. Call: naScreenBreak(slot, hitPoint?) / naScreenFix(slot). */
function naScreenBreak(slot, at) { if (!NA.atlas) return false; NA.broken = NA.broken || {}; if (NA.broken[slot]) return false; NA.broken[slot] = true;
  naScreenDraw(slot, (x, w, h) => { x.fillStyle = '#020305'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(160,240,255,.55)'; x.lineWidth = 1.5; const cx = w * (.35 + Math.random() * .3), cy = h * (.35 + Math.random() * .3);
    for (let k = 0; k < 14; k++) { let px = cx, py = cy, a = Math.random() * 6.283; x.beginPath(); x.moveTo(px, py); for (let q = 0; q < 6; q++) { a += (Math.random() - .5) * .8; px += Math.cos(a) * w * .07; py += Math.sin(a) * h * .1; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(60,200,230,.08)'; for (let y = 0; y < h; y += 5) if (Math.random() < .2) x.fillRect(0, y, w, 2); }, false);
  for (const S of NA.neons) if (S.slot === slot) S.on = 0; const sc = NA.screens.find(q => q.slot === slot);
  if (sc) { const p = at ? new THREE.Vector3(...(at.toArray ? at.toArray() : at)) : new THREE.Vector3(...sc.pos); try { for (let q = 0; q < 30; q++) spark(p, new THREE.Vector3((Math.random() - .5) * 9, Math.random() * 4 - 1, (Math.random() - .5) * 9 - (sc.facing[2] || 0) * 3), .4 + Math.random() * .5, .3 + Math.random() * .3, 8, [1.4, 3, 3.2], { drag: 1.2, rise: -9 }); for (let q = 0; q < 16; q++) spawnDebris(p.x, p.y, p.z, (Math.random() - .5) * 4, Math.random() * 2, (Math.random() - .5) * 4, 0xbff4ff, .05 + Math.random() * .07, 1.6, 8); } catch (e) {}
    try { sfxSet('imp_glass', .8, .8, 1); sfxSet('pop', .4, .7, .9); } catch (e) {} } NA.log.push(['screen out', slot]); return true; }
function naScreenFix(slot) { if (!NA.broken || !NA.broken[slot]) return false; NA.broken[slot] = false; const fn = NA.slotFn && NA.slotFn[slot]; if (fn) naScreenDraw(slot, fn); for (const S of NA.neons) if (S.slot === slot) S.on = 1; return true; }
function naArt(slot, url) { const im = new Image(); im.onload = () => { try { naScreenDraw(slot, (x, w, h) => { x.drawImage(im, 0, 0, w, h); }); NA.log.push(['art', slot]); } catch (e) { NA.err = 'art: ' + e.message; } }; im.onerror = () => { NA.err = 'art load ' + url; }; im.src = url + '?v=' + BUILD; }   /* Colin's NEURO BLISS art (images/places/nightalley) */
function naSignsBuild() { naAtlas(); const Y = NA.y, S = [{ slot: 0, txt: 'NOODLE', sub: '24H', col: '#ff3fa8', rgb: [1, .25, .65], p: [-4.75, 4.8, -14], n: 1, w: 2.4, h: 2.4 }, { slot: 1, txt: 'BAR', col: '#3fe8ff', rgb: [.25, .9, 1], p: [4.75, 3.6, 16], n: -1, w: 2, h: 2 },
  { slot: 2, txt: 'ホテル', col: '#ffd23f', rgb: [1, .8, .25], p: [-4.75, 10, 17], n: 1, w: 2, h: 2 }, { slot: 3, txt: 'EYE', sub: 'SEE YOU', col: '#a06bff', rgb: [.6, .4, 1], p: [11.75, 5, -1.2], n: 0, w: 2.6, h: 2.6, two: 1 },
    { slot: 4, bill: 1, col: '#3fe8ff', rgb: [.3, .95, 1.1], p: [0, 7.9, 39.9], n: 0, w: 23, h: 12.94, r: 30, k: 3.6 }, { slot: 6, poster: 1, p: [-4.95, 2.4, 6.5], n: 1, w: 1.3, h: 1.8 }, { slot: 6, poster: 1, p: [4.95, 2.2, 14.6], n: -1, w: 1.2, h: 1.65 }];   /* the CYAN BILLBOARD: the big light at the end (Colin's ref) */
  const P = [], U = [], F = [], idx = []; S.forEach((s, i) => { if (!(s.poster && NA.posterDrawn)) naScreenDraw(s.slot, s.bill ? naBillboard : s.poster ? naPoster : naNeonText(s.txt, s.col, s.sub)); if (s.poster) NA.posterDrawn = true; const [x, y, z] = s.p, hw = s.w / 2, hh = s.h / 2, yy = Y + y, v = P.length / 3;
    const C = s.n === 0 ? [[x - hw, yy - hh, z], [x + hw, yy - hh, z], [x + hw, yy + hh, z], [x - hw, yy + hh, z]] : [[x, yy - hh, z - hw * s.n], [x, yy - hh, z + hw * s.n], [x, yy + hh, z + hw * s.n], [x, yy + hh, z - hw * s.n]];
    const uv = naSlotUV(s.slot); C.forEach((c, k) => { P.push(...c); U.push(k === 1 || k === 2 ? uv[0] : uv[2], k >= 2 ? uv[3] : uv[1]);   /* corners 1 + 2 are on the viewer's LEFT for every facing (left wall, right wall, -z): u runs from there, or it reads mirrored */ F.push(s.poster ? 99 : i); }); idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    if (s.two) { C.forEach((c, k) => { P.push(c[0], c[1], c[2] + .08); U.push(k === 1 || k === 2 ? uv[2] : uv[0], k >= 2 ? uv[3] : uv[1]); F.push(i); }); idx.push(v + 4, v + 5, v + 6, v + 4, v + 6, v + 7); }   /* hangs free: a second face for the other side, the right way round */
    if (s.poster) return; NA.neons.push({ i, slot: s.slot, x: x + (s.n || 0) * .8, y: yy - (s.bill ? 1.5 : 0), z: z + (s.n === 0 ? (s.bill ? -2.5 : -1) : 0), rgb: s.rgb, on: 1, r: s.r || 7, k: s.k || 1 }); NA.screens.push({ slot: s.slot, pos: [x, yy, z], w: s.w, h: s.h, facing: s.n === 0 ? [0, 0, -1] : [s.n, 0, 0] }); });
  NA.neons.push({ i: NA.neons.length, slot: 4, x: -8.5, y: NA.y + 3.6, z: 37.2, rgb: [1, .32, .85], on: 1, r: 20, k: 1.7 });   /* the billboard's PINK corner (Colin's art: the pink slogan) spills pink on the floor */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: NAU, fog: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute float aF; varying vec2 vUv; varying float vF; varying vec3 vW; void main() { vUv = uv; vF = aF; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uAtlas; uniform vec4 uNp[${NAN}]; uniform vec3 uFogC; uniform float uFogD, uT; varying vec2 vUv; varying float vF; varying vec3 vW; void main() { float on = 0.; for (int j = 0; j < ${NAN}; j++) if (abs(float(j) - vF) < .5) on = uNp[j].w;
      vec2 uv = vUv; float gb = 0.; if (abs(vF - 4.) < .5) { float y = fract(vUv.y * 1.7 + uT * .07), band = step(.985, y) + step(.996, fract(vUv.y * 9. - uT * .4)) * .6; gb = band * step(.7, fract(sin(floor(uT * 6.) * 12.9) * 43758.5)); uv.x += gb * .006; }   /* the BILLBOARD: glitch bars + a scanline flicker */
      vec3 c = texture2D(uAtlas, uv).rgb * (vF > 50. ? .55 : abs(vF - 4.) < .5 ? .12 + min(on, 3.6) * .3 : .25 + on * 2.2);   /* (M14) the BILLBOARD's picture apart from its spill: k 3.6 drew the art at 8x (white); now ~1.2x, her face + the type read */ if (abs(vF - 4.) < .5) c *= (.93 + .07 * sin(gl_FragCoord.y * 2.1 + uT * 3.)) * (1. + gb * .5);   /* the POSTER: paper, lit by nothing of its own */ float fd = length(cameraPosition - vW); c = mix(c, uFogC, (1. - exp(-fd * uFogD)) * .6); gl_FragColor = vec4(c, 1.); }` }));
  m.name = 'alley signs'; m.frustumCulled = false; scene.add(m); NA.meshes.push(m); }
// ---------------------------------------------------------------- BUILD + TICK
// ---- the KIT from the city kit (12x_ckit, CKO): half-size CUBE LIGHTS (pink / cyan / purple; each spills its colour on the walls + the wet floor, dies when shot),
//      torn WALL BANNERS, sagging CABLE LOOPS overhead. Shared pools (2 draws a kind), their programs warmed at load by CKO.
function naKit() { if (typeof ckoPlace !== 'function') { NA.log.push('no CKO'); return; } const Y = NA.y, cols = ['pink', 'cyan', 'purple'], rgb = { pink: [1, .25, .8], cyan: [.25, .92, 1], purple: [.62, .38, 1] }; let n = 0;
  const cube = (x, y, z, side) => { const col = cols[n % 3]; try { const R = ckoPlace('cubeLight', x, y, z, 0, { col }); if (R) NA.neons.push({ i: NA.neons.length, x: x + side * .7, y: y + .3, z, rgb: rgb[col], on: 1, r: 4.8, k: .95, cko: R }); } catch (e) { NA.err = 'cko cube: ' + e.message; } n++; };
  cube(-4.8, Y + 3.5, -29, 1); cube(-4.8, Y + 3.9, -11, 1); cube(4.7, Y + 4.12, -9, -1); cube(4.7, Y + 4.12, 13, -1); cube(4.7, Y + 4.12, 17.5, -1);
  for (const [x, y, z, sd] of [[-13.7, 4.32, 25, 1], [-13.7, 5.52, 33, 1], [13.7, 4.72, 27, -1], [13.7, 4.32, 35, -1], [-13.7, 6.92, 37.5, 1]]) cube(x, Y + y, z, sd);   /* the plaza's lanterns */
  for (const [x, y, z, ry] of [[-5, 10, -20, Math.PI / 2], [-5, 9.4, 3, Math.PI / 2], [-14, 9.5, 30, Math.PI / 2], [14, 9, 33, -Math.PI / 2], [-5, 7.5, 15, Math.PI / 2], [5, 8, 8, -Math.PI / 2], [5, 7.2, 16.2, -Math.PI / 2], [5, 8.6, -14, -Math.PI / 2]]) try { ckoPlace('wallBanner', x, Y + y, z, ry, { col: 'pink' });   /* no per-piece seed: a seed makes a new CKO kind (= its own draws) */ } catch (e) { NA.err = 'cko banner: ' + e.message; }
  for (const [z, sp] of [[-25, 10], [-3, 10], [12, 10], [31, 28]]) try { ckoPlace('cableLoop', 0, Y + 11 + (z % 3) * .3, z, 0, { span: sp }); } catch (e) { NA.err = 'cko cable: ' + e.message; } }
// ---- GROUND MIST: two low drifting layers, lit only by the lamps + neon they sit in (one draw)
function naMistBuild() { const Y = NA.y, P = [], idx = []; for (const y of [.18, .62]) for (const [x0, z0, x1, z1] of [[-5, -40, 5, 21], [-14, 21, 14, 40], [5, -1, 24, 3]]) { const v = P.length / 3, nx = Math.ceil((x1 - x0) / 1.5), nz = Math.ceil((z1 - z0) / 1.5); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { P.push(x0 + (x1 - x0) * i / nx, Y + y, z0 + (z1 - z0) * j / nz); if (i < nx && j < nz) { const a = v + j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b + 1, a + 1, a, b, b + 1); } } }   /* (M18) a 1.5 m grid: the light is worked out at its corners, not 18 lights a pixel */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: NAU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: NAGL + `varying vec3 vW, vL; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; { vec3 toL, light = vec3(.004, .006, .01); for (int i = 0; i < ${NAL}; i++) light += naLamp(i, vW, toL);
      for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNp[j]; float dd = length(S.xyz - vW), f = S.w * clamp(1. - dd / uNr[j], 0., 1.); light += uNc[j] * f * f; } vL = light; } }`,
    fragmentShader: NAGL + `varying vec3 vW, vL; void main() { vec3 light = vL;
      float n = naNoise(vW.xz * .22 + vec2(uT * .05, -uT * .03)) * naNoise(vW.xz * .6 - vec2(uT * .07, uT * .02) + vW.y * 3.), fd = length(cameraPosition - vW);
      float k = smoothstep(.25, .75, n) * smoothstep(1.5, 5., fd) * exp(-fd * .03) * .4; gl_FragColor = vec4(light * k, 1.); }` }));
  m.name = 'alley ground mist'; NA.mist = m; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); NA.meshes.push(m); }
// ---- DRAIN STEAM (Colin's ref): crossed quads over each grate, a rising curl of noise, lit only by the lamps + neon round it (one draw)
function naSteamBuild() { const Y = NA.y, P = [], U = [], idx = [];
  const H = (a, b) => { const v = Math.sin(a * 77.3 + b * 19.1) * 43758.5; return v - Math.floor(v); }, cols = [[1.6, -14, 0, .9, 2.6], [-1.2, 12, 0, .9, 2.6], [3, 30, 0, .9, 2.6]];   /* [x, z, y0, half width, height]: the DRAINS */
  for (let i = 0; i < 7; i++) cols.push([-5.5 + i * 1.8 + H(i, 1) * .8, 29.5 + H(i, 2) * 6, 1.3, 1.1 + H(i, 3) * .5, 3.6 + H(i, 4) * 1.6]);   /* (M12) STEAM off the CROWD: their breath + body heat in the cold rain, rising past the board's light */
  for (const [x, z, w, h] of [[-11, 26, 2.6, 7], [10.5, 31, 2.4, 6.5], [-9, 36.5, 2.2, 6], [8, 37.5, 2.6, 7.5], [0, 23.5, 3, 5.5]]) cols.push([x, z, .2, w, h]);   /* (M12) the plaza's FOG: tall slow columns at its edges */
  for (const [x, z, y0, w, h] of cols) for (let k = 0; k < 3; k++) { const a = k * 1.047 + H(x, z), c = Math.cos(a) * w, sn = Math.sin(a) * w, v = P.length / 3;
    for (let r = 0; r <= 4; r++) { const t = r / 4; P.push(x - c, Y + y0 + h * t, z - sn, x + c, Y + y0 + h * t, z + sn); U.push(0, t, 1, t); if (r < 4) { const a2 = v + r * 2; idx.push(a2, a2 + 1, a2 + 3, a2, a2 + 3, a2 + 2); } } }   /* (M18) 4 rows a quad: the light is worked out at the corners */
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: NAU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: NAGL + `varying vec3 vW, vL; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; { vec3 toL, light = vec3(.01, .012, .02); for (int i = 0; i < ${NAL}; i++) light += naLamp(i, vW, toL);
      for (int j = 0; j < ${NAN}; j++) { if (float(j) >= uNcap) break; vec4 S = uNp[j]; float dd = length(S.xyz - vW), f = S.w * clamp(1. - dd / uNr[j], 0., 1.); light += uNc[j] * f * f; } vL = light; } }`,
    fragmentShader: NAGL + `varying vec3 vW, vL; varying vec2 vUv; void main() { vec3 light = vL;
      float y = vUv.y, n = naNoise(vec2(vUv.x * 3. + sin(y * 4. + uT) * .4, y * 2.5 - uT * .8)) * naNoise(vec2(vUv.x * 7. - uT * .2, y * 5. - uT * 1.3));
      float k = smoothstep(.2, .7, n) * (1. - abs(vUv.x - .5) * 2.) * smoothstep(0., .15, y) * (1. - y) * smoothstep(1., 4., length(cameraPosition - vW)) * .5; vec3 lc = light / (1. + dot(light, vec3(.3, .59, .11)) * 2.2);   /* (M12) the light on the steam compressed: the board's spill lights it soft, never white */ gl_FragColor = vec4((lc * .7 + vec3(.03, .03, .04)) * k, 1.); }` }));
  m.name = 'alley drain steam'; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); NA.meshes.push(m); }
function naBuild() { NA.built = true; try { ENEMY.on = false; enemyHide(); } catch (e) {} try { TIME.mode = 'NIGHT'; } catch (e) {} NAU.uGY.value = NA.y;
  const B = naBoxes(), m = new THREE.Mesh(naGeo(B), naAlleyMat()); m.name = 'night alley'; m.frustumCulled = false; scene.add(m); NA.meshes.push(m);
  for (const b of B) if (b.hi[1] - b.lo[1] > .25 || b.k === 1) { const S = { min: new THREE.Vector3(...b.lo), max: new THREE.Vector3(...b.hi) }; STATIC.push(S); }   /* she collides with the walls + the kit */
  naLampsBuild(); naRainBuild(); naSignsBuild(); if (!NA.broken || !NA.broken[4]) naArt(4, './images/places/nightalley/neuro_bliss_billboard.webp'); naArt(6, './images/places/nightalley/neuro_bliss_poster.webp'); naMistBuild(); naSteamBuild(); naKit(); try { naWashBake(); } catch (e) { NA.err = 'wash: ' + e.message; } naHome(); NA_READY = true;
  try { const q = new THREE.Vector3(0, NA.y - 30, 0); spark(q, new THREE.Vector3(0, 1, 0), .2, .2, 8, [3, 2.4, 1.4], { drag: 1.2, rise: -9 }); spawnDebris(q.x, q.y, q.z, 0, 0, 0, 0xcfe6ff, .05, .3, 8); } catch (e) {} }   /* PRE-WARM the shoot-out FX programs (under the floor): no compile in play */
function naHome() { const P = player; P.pos.set(0, NA.y + .05, -33); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = 0; }
function naIn(x, z) { return NA_READY && x > -18 && x < 26 && z > -44 && z < 44; }
function naTick(dt) { if (!NA.built) return; const P = player; NA.t += dt; NAU.uT.value = NA.t; try { WXC.mode = 'CLEAR'; SKYLIFE.on = false; } catch (e) {}   /* the alley's own rain only: the city weather off */
  try { camera.updateMatrixWorld(); NAU.uCR.value.setFromMatrixColumn(camera.matrixWorld, 0).normalize(); } catch (e) {}
  scene.fog.color.copy(NAU.uFogC.value); scene.fog.near = 4; scene.fog.far = 48;   /* the game's own fog (her, the fx) in the alley's colour */
  try { hemi.intensity = .05; sun.intensity = .03; fill.intensity = .02; } catch (e) {}   /* CARAVAGGIO: the world's lights near off -- only the local ones count */
  let best = null, bd = 1e9;
  for (const L of NA.lamps) { if (L.die > 0) { L.die -= dt; L.k = L.die > 0 ? (Math.sin(L.die * 90) > .2 ? 1 : .05) : 0; if (L.die <= 0) L.on = 0; }   /* the death FLICKER */
    else L.k = L.on ? .92 + .08 * Math.sin(NA.t * 13 + L.i * 2.1) * Math.sin(NA.t * 3.7 + L.i) : 0;   /* a faint hum */
    const U = NAU.uLp.value[L.i]; U.set(L.x, L.y, L.z, L.k); const gn = 1.6 * (L.gain || 1); NAU.uLc.value[L.i].set(L.col[0] * gn, L.col[1] * gn, L.col[2] * gn);
    if (L.k > .3) { const d = Math.hypot(P.pos.x - L.x, P.pos.z - L.z); if (d < bd) { bd = d; best = L; } } }
  const low = NA.q === 'LOW' || (NA.q === 'AUTO' && typeof MEMSAFE !== 'undefined' && !!MEMSAFE.low); NA.low = low;   /* LOW: no ground mist, 6 light spills (the signs + the billboard fixed, then the nearest cube light), a thinner drizzle */
  NAU.uNcap.value = low ? 6 : NAN; if (NA.mist) NA.mist.visible = !low; if (NA.rain && NA.rainN) NA.rain.instanceCount = NA.rainN[low ? 1 : 0];
  { const cp = camera.position, cubes = NA.neons.filter(S => S.cko).sort((a, b) => Math.hypot(a.x - cp.x, a.z - cp.z) - Math.hypot(b.x - cp.x, b.z - cp.z)); const base = NA.neons.length - cubes.length; cubes.forEach((S, k) => { S.i = base + k < NAN ? base + k : -1; }); for (let k = base + cubes.length; k < NAN; k++) NAU.uNp.value[k].w = 0; }   /* more lanterns than spill slots: the nearest get them */   /* cube spills by distance: the cap keeps the nearest */
  for (const S of NA.neons) { if (S.i < 0) continue; let fl = S.i === 2 ? (Math.sin(NA.t * 23) > -.3 || Math.sin(NA.t * 1.3) > .2 ? 1 : .15) : S.i === 3 ? .8 + .2 * Math.sin(NA.t * 2) : 1; if (S.cko) { S.on = S.cko.dead ? 0 : 1; fl = .85 + .15 * Math.sin(NA.t * 5 + S.i); } NAU.uNp.value[S.i].set(S.x, S.y, S.z, S.on * fl * (S.k || 1)); NAU.uNc.value[S.i].set(S.rgb[0] * 1.3, S.rgb[1] * 1.3, S.rgb[2] * 1.3); NAU.uNr.value[S.i] = S.r || 7; }
  naWashTick();
  try { const U = HLGROUND.material.uniforms; U.uK.value *= best && bd < 5 ? .15 + .85 * (bd / 5) : 1; const h = NAU.uHer.value; if (NA.sb && (typeof NAR === 'undefined' || NAR.look === 'TOON')) { h.set(player.pos.x, NA.y + .45, player.pos.z, HLGROUND.visible ? U.uK.value * .9 : 0); NAU.uHerC.value.copy(U.uC.value); U.uK.value = 0; } else h.w = 0; } catch (e) {}   /* under a lamp her ground glow dims: the lamp's light + her SHADOW read */
  try { if (best && bd < 6.5) { flash.color.setRGB(best.col[0], best.col[1], best.col[2]); flash.position.set(best.x, best.y - .6, best.z); flash.distance = 10; flash.intensity = Math.max(flash.intensity, 26 * best.k * (1 - bd / 6.5)); } } catch (e) {}   /* HER light: the nearest live lamp, no new light */
  if (P.pos.y < NA.y - 20) naHome(); }
// SHOOT OUT a lamp: the bullet's ray vs each lit lamp head
function naShoot(from, dir) { if (!NA_READY) return false; const d = dir.clone().normalize(); let hit = null, bt = 80;
  for (const L of NA.lamps) { if (!L.on || L.die > 0) continue; const oc = new THREE.Vector3(L.x - from.x, L.y + .1 - from.y, L.z - from.z), t = oc.dot(d); if (t > 0 && t < bt && oc.lengthSq() - t * t < .45 * .45) { bt = t; hit = L; } }
  if (!hit) return false; hit.die = .45; const p = new THREE.Vector3(hit.x, hit.y, hit.z); NA.log.push(['out', hit.i]);
  try { for (let q = 0; q < 26; q++) spark(p, new THREE.Vector3((Math.random() - .5) * 8, Math.random() * 3 - 1, (Math.random() - .5) * 8), .4 + Math.random() * .4, .3 + Math.random() * .3, 8, [3, 2.4, 1.4], { drag: 1.2, rise: -9 }); } catch (e) {}
  try { for (let q = 0; q < 14; q++) spawnDebris(p.x, p.y, p.z, (Math.random() - .5) * 3, Math.random() * 2, (Math.random() - .5) * 3, 0xcfe6ff, .05 + Math.random() * .06, 1.5, 8); } catch (e) {}
  try { sfxSet('imp_glass', .7, .9, 1.1); sfxSet('pop', .35, 1.3, 1.5); } catch (e) {} return true; }
function naRelight() { for (const L of NA.lamps) { L.on = 1; L.die = 0; } for (const k in (NA.broken || {})) naScreenFix(+k); }
if (typeof fireBullet === 'function') fireBullet = (fb => function (from, dir) { try { if (NA_READY && from && dir) naShoot(from, dir); } catch (e) {} return fb.apply(this, arguments); })(fireBullet);
if (typeof ugFloor === 'function') ugFloor = (uf => function (x, z, y) { if (NA_READY && naIn(x, z) && y > NA.y - 4) return NA.y; return uf.apply(this, arguments); })(ugFloor);
if (typeof warmAll === 'function') warmAll = (wa => function () { try { if (NA.sb && !NA.built && model) { naBuild(); NA.warmBuilt = true; } } catch (e) { NA.err = 'warm build: ' + e.message; } return wa.apply(this, arguments); })(warmAll);   /* (2499, 40 compiles in play) the alley is built under the loading cover, so the warm-up compiles + draws it */
// (the orchestrator, 2516) NO CITY STREAMING UNDER THE ALLEY: ?sb=nightalley holds updateChunks (the city's street chunks at y 0 built + laid in under the plaza, compiling their lay variants in play). Perf MISC: NIGHT ALLEY: HOLD CITY STREAMING (jax.nahold)
NA.holdCity = (() => { try { return localStorage.getItem('jax.nahold') !== '0'; } catch (e) { return true; } })();
if (typeof updateChunks === 'function') updateChunks = (uc => function () { if (NA.sb && NA.holdCity) return; return uc.apply(this, arguments); })(updateChunks);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (NA.sb && !NA.built && model && !selecting) naBuild(); if (!selecting) naTick(Math.min(dt, .1)); } catch (e) { NA.err = String(e && e.message || e); } return r; })(update);
setTimeout(() => { if (!NA.sb || typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'NIGHT ALLEY: HOLD CITY STREAMING (no city chunks under the alley): ' + (NA.holdCity ? 'ON' : 'OFF'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NA.holdCity = !NA.holdCity; try { localStorage.setItem('jax.nahold', NA.holdCity ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 60);
setTimeout(() => { if (!NA.sb) return; try { const b = document.createElement('button'); b.textContent = 'NIGHT ALLEY: RELIGHT LAMPS'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); naRelight(); }); perfRow('MISC', b);
    const q = document.createElement('button'), ql = () => q.textContent = 'NIGHT ALLEY: QUALITY ' + NA.q + (NA.q === 'AUTO' ? (NA.low ? ' (LOW)' : ' (HIGH)') : ''); ql(); q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NA.q = { AUTO: 'HIGH', HIGH: 'LOW', LOW: 'AUTO' }[NA.q]; try { localStorage.setItem('jax.naq', NA.q); } catch (er) {} setTimeout(ql, 50); }); perfRow('MISC', q); } catch (e) {}
  if (window.JAX) window.JAX.alley = { NA, NAU, NAGLC, NAW, screens: NA.screens, screenDraw: naScreenDraw, shoot: (f, d) => naShoot(new THREE.Vector3(...f), new THREE.Vector3(...d)), relight: naRelight, quality: v => { NA.q = v; }, screenBreak: (slot, at) => naScreenBreak(slot, at), screenFix: slot => naScreenFix(slot), lamps: () => NA.lamps.map(L => ({ i: L.i, x: L.x, y: L.y, z: L.z, on: L.on, k: +L.k.toFixed(2) })), home: naHome }; }, 0);
