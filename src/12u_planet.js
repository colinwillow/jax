// ================================================================ PLANET CITY, STEP 1 -- OUR CITY ON A BALL (?sb=planet; docs/PLANET_CITY.md, Colin's go Dec 20 2026:
// "OUR CITY wrapped onto the ball, not new test towers"). One face = the real CITY GRID patch (12m: the seeded 400 m plan, its avenues / streets / lots, the
// game's block buildings + breakables, the street kit, the city look) -- built and PLAYED flat, exactly as ?sb=citygrid (her moves, colliders, cells, shots,
// enemies: untouched). Only the DRAWING bends: in this sandbox the engine's projection chunk (three ShaderChunk.project_vertex) maps every drawn vertex onto a
// ball of radius PLN.R round the camera -- flat distance s from the camera's x / z becomes an angle s / R, height becomes radius -- so streets curve over the
// horizon and buildings stand radially. One chunk for every material (no new programs). Shadow maps (depth materials) stay flat, the receivers' shadow lookups
// are flat too, so the shadows still line up. THE OTHER FACES (step 1): a plain stand-in -- a flat painted disc round the patch that the same bend wraps into the
// rest of the ball. FLY OUT (perf MISC) lifts her ~1 km to see the whole ball; up there the city's sky + fog give way to space. Debug: JAX.planet.
// Not yet: a seam to a second city face, the patch's own edge (past it she walks on, over the stand-in), enemies tuned for it.
/* PLANET CITY (Colin, Dec 20: "we've built the game, now the game needs to be wrapped around a ball"): perf MISC > PLANET CITY: ON / OFF (jax.planetcity, reload)
   puts the REAL story city (no ?sb=) on the ball -- the same bend, the space look, the stand-in past what is loaded. The sandbox (?sb=planet) keeps its city-grid face + wrap. */
const PLN = { on: /[?&]sb=planet\b/.test(location.search), city: !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('jax.planetcity') === '1'; } catch (e) { return false; } })(), R: (() => { try { const v = +localStorage.getItem('jax.planetR'); return [150, 255, 400].includes(v) ? v : 255; } catch (e) { return 255; } })(),
  Y: 0, fly: null, /* THE WRAP: the flat world repeats every 2 pi R in x and in z -- straight on in any direction she comes back round to the start */ space: false, built: false, err: 0, stat: {}, skyOff: new Set(), flatOff: new Set(), L: 27, camMask: null, camR: null };
// ---- THE BEND (before anything compiles: this part runs at load, the first program links later)
PLN.bend = PLN.on || PLN.city;
if (PLN.city) { PLN.Nc = Math.max(20, Math.round(2 * Math.PI * PLN.R / 32)); PLN.R = PLN.Nc * 32 / (2 * Math.PI); }   /* (the story city: the period is a whole number of 32 m chunks -- 50 at 255 m -> R 254.6) */
if (PLN.bend) THREE.ShaderChunk.project_vertex = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
#ifndef DEPTH_PACKING
{ vec4 pbW = modelMatrix * mvPosition; vec2 pbD = pbW.xz - cameraPosition.xz; float pbS = length(pbD);
  if (pbS > 1e-3) { float pbT = min(pbS / ${PLN.R.toFixed(1)}, 3.14159), pbR = ${PLN.R.toFixed(1)} + pbW.y - ${PLN.Y.toFixed(2)}; pbW.xz = cameraPosition.xz + pbD * (pbR * sin(pbT) / pbS); pbW.y = ${PLN.Y.toFixed(2)} - ${PLN.R.toFixed(1)} + pbR * cos(pbT); }
  mvPosition = viewMatrix * pbW; }
#else
mvPosition = modelViewMatrix * mvPosition;
#endif
gl_Position = projectionMatrix * mvPosition;`;
// THE BEND FOR THE CUSTOM SHADERS (the streets' road shader, the street grid, puddles, launcher lines, pads, jets, sky blocks...: ShaderMaterials on their own
// vertex code, never through project_vertex), found by the planet's scene scan and rewritten once (one recompile each): every
// `gl_Position = X;` becomes `gl_Position = pbClip(X);`: X back to view space (inverse projection), the same bend done in view space (the world up is
// viewMatrix's 2nd column, heights from cameraPosition), out again. Only shaders that use the camera matrices (fullscreen passes keep their quad) and not
// back-face domes (the sky). Raw shaders are left alone (no built-ins). It changes a shader's source, not the number of programs.
const PB_GLSL = `vec4 pbClip(vec4 c) { vec4 v = inverse(projectionMatrix) * c; v /= v.w; vec3 up = viewMatrix[1].xyz; float yv = dot(v.xyz, up); vec3 hz = v.xyz - up * yv; float s = length(hz);
  if (s > 1e-3) { float t = min(s / ${PLN.R.toFixed(3)}, 3.14159), r = ${PLN.R.toFixed(3)} + yv + cameraPosition.y - ${PLN.Y.toFixed(2)}; v.xyz = hz * (r * sin(t) / s) + up * (${PLN.Y.toFixed(2)} - ${PLN.R.toFixed(3)} + r * cos(t) - cameraPosition.y); }
  return projectionMatrix * v; }
`;
PLN.cPatched = 0;
function plnBendMat(m) { if (!m || m.userData.pbB || !m.isShaderMaterial || m.isRawShaderMaterial || m.side === THREE.BackSide || m.userData.pbFlat) return; m.userData.pbB = 1; const v = m.vertexShader || '';
  if (/project_vertex|pbClip/.test(v) || !/(modelViewMatrix|viewMatrix)/.test(v) || !/gl_Position\s*=/.test(v)) return;
  m.vertexShader = PB_GLSL + v.replace(/gl_Position\s*=\s*([^;]+);/g, 'gl_Position = pbClip($1);'); m.needsUpdate = true; PLN.cPatched++; }
/* BEFORE THE FIRST COMPILE: three calls an object's onBeforeRender just before it sets (and so links) the program -- the base Object3D's (a no-op, kept by
   every object that sets none) rewrites a fresh custom material right there, so it links bent once, at the warm-up like everything else. The scene scan
   (plnLook, every 60 frames) stays as the backstop for objects with their own onBeforeRender */
if (PLN.bend) { const obr = THREE.Object3D.prototype.onBeforeRender;
  THREE.Object3D.prototype.onBeforeRender = function (r, sc, cam, geo, mat) { if (mat && mat.isShaderMaterial && !mat.userData.pbB && this.renderOrder > -2) plnBendMat(mat); if (obr) obr.apply(this, arguments); }; }
// a flat point -> where the bend draws it (the same maths, on the CPU: frames + checks)
if (PLN.on) CGR.free = true;   /* (12m: she may leave the patch -- the rest of the ball is the stand-in, and the wrap brings her round) */
/* a chunk coordinate -> its copy inside the period (02 genChunkG / 01 themeOf seed from it): the story city repeats round the ball. Off the ball: unchanged */
function plnCW(c) { try { if (!PLN.city) return c; const N = PLN.Nc; return (((c + N / 2) % N) + N) % N - N / 2; } catch (e) { return c; } }
PLN.P = 2 * Math.PI * PLN.R; PLN.tile = PLN.P / 64;   /* the period + the stand-in's tile (a whole number of tiles a period: the wrap is seamless) */
const _plsv = new THREE.Vector3();
function plnBent(p, cam = camera.position, out = new THREE.Vector3()) { const dx = p.x - cam.x, dz = p.z - cam.z, s = Math.hypot(dx, dz), R = PLN.R; if (s < 1e-3) return out.copy(p);
  const t = Math.min(s / R, Math.PI), r = R + p.y - PLN.Y; return out.set(cam.x + dx * r * Math.sin(t) / s, PLN.Y - R + r * Math.cos(t), cam.z + dz * r * Math.sin(t) / s); }
// ---- THE STAND-IN (the other faces): dark painted tiles + faint neon lines, one tile = 1/64 of the wrap period, everywhere off the city face
function plnStandIn() { const S = 2 * (Math.PI * PLN.R + 80), T = PLN.tile, NQ = 220;   /* a square that FOLLOWS her (snapped to whole tiles: its pattern never moves), as wide as the ball's whole cap round the camera */
  const g = new THREE.PlaneGeometry(S, S, NQ, NQ); g.rotateX(-Math.PI / 2); const ps = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / T, -ps.getZ(i) / T);
  const mk = paint => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const q = cv.getContext('2d'); paint(q); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  /* hand-painted: a dark roof-and-street tile (lots of block tops, a street on two edges) + the lines lit at night */
  const base = mk(q => { q.fillStyle = '#231a33'; q.fillRect(0, 0, 256, 256); let s = 7; const Rn = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      for (let k = 0; k < 26; k++) { const x = 40 + Rn() * 190, y = 40 + Rn() * 190, w = 14 + Rn() * 40, h = 14 + Rn() * 40; q.fillStyle = `hsl(${262 + Rn() * 16},${20 + Rn() * 14}%,${18 + Rn() * 16}%)`; q.fillRect(x - w / 2, y - h / 2, w, h); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(x - w / 2, y + h / 2 - 3, w, 3); }
      q.fillStyle = '#120d1c'; q.fillRect(0, 0, 256, 34); q.fillRect(0, 0, 34, 256); for (let k = 0; k < 400; k++) { q.fillStyle = Rn() < .5 ? 'rgba(255,225,255,.05)' : 'rgba(0,0,0,.12)'; q.fillRect(Rn() * 256, Rn() * 256, 1 + Rn() * 3, 1 + Rn() * 2); } }),
    glow = mk(q => { q.fillStyle = '#000'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#ff4fc8'; q.fillRect(0, 15, 256, 4); q.fillStyle = '#3ff2ff'; q.fillRect(15, 0, 4, 256); q.fillStyle = 'rgba(255,190,120,.9)'; for (let k = 0; k < 9; k++) q.fillRect(60 + (k * 53) % 170, 50 + (k * 97) % 170, 3, 3); });
  const m = new THREE.Mesh(g, PLN.sMat = new THREE.MeshStandardMaterial({ map: base, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: .6, roughness: .9, metalness: 0 }));
  m.name = 'planet stand-in'; PLN.sMat.name = 'planet stand-in'; m.frustumCulled = false; m.position.y = PLN.Y - .6; m.receiveShadow = false; return m; }
// ---- THE FACE FROM SPACE: the city grid's own plan painted top-down (its roads, lots by height, plazas, the lit lines) on one 400 m square, 1 draw --
// from up high the chunks near her are all that is loaded, so this is the face's far version (shown in space, under the city; the ground plane hides it below)
function plnFaceTex() { const P = CGR.plan, px = 1024, k = px / (2 * CGR.half), X = x => (x - CGR.C[0] + CGR.half) * k, Z = z => (z - CGR.C[1] + CGR.half) * k;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = px; return [c, c.getContext('2d')]; }, [cb, g] = mk(), [ce, e] = mk(); let sd = 11; const Rn = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = '#2a2238'; g.fillRect(0, 0, px, px); e.fillStyle = '#000'; e.fillRect(0, 0, px, px);
  for (const pl of P.plazas) { g.fillStyle = '#4a4060'; g.beginPath(); g.arc(X(pl.x), Z(pl.z), pl.r * k, 0, 6.29); g.fill(); }
  for (const L of P.lots) { const hh = L.box * 1.5 * k; if (L.empty) continue; const v = L.lvl[1], x0 = X(L.x) - hh, z0 = Z(L.z) - hh;
    g.fillStyle = v >= 6 ? '#9a88c4' : v >= 4 ? '#7a6ea4' : '#5e567e'; g.fillRect(x0, z0, hh * 2, hh * 2); g.fillStyle = 'rgba(20,12,34,.45)'; g.fillRect(x0, z0 + hh * 1.7, hh * 2, hh * .3); g.fillRect(x0 + hh * 1.7, z0, hh * .3, hh * 2);
    for (let q = 0; q < 2 + v; q++) { const wx = x0 + Rn() * hh * 1.7, wz = z0 + Rn() * hh * 1.7; e.fillStyle = Rn() < .6 ? '#ff7ad0' : '#ffd08a'; e.fillRect(wx, wz, 2, 2); g.fillStyle = '#3a2c50'; g.fillRect(wx, wz, 2, 2); } }
  const line = (G, r, w, col) => { G.strokeStyle = col; G.lineWidth = Math.max(1, w * k); G.lineCap = 'round'; G.beginPath(); for (let i = 0; i <= r.n; i += 2) { const x = X(r.xs[i]), z = Z(r.zs[i]); if (!i) G.moveTo(x, z); else G.lineTo(x, z); } G.lineTo(X(r.xs[r.n]), Z(r.zs[r.n])); G.stroke(); };
  const order = ['SIDE', 'ST', 'AVE']; for (const cl of order) for (const r of P.roads.filter(q => q.cls === cl)) line(g, r, cgHW(r) * 2, '#8e88a6');
  for (const cl of order) for (const r of P.roads.filter(q => q.cls === cl)) line(g, r, r.cls === 'AVE' ? 2 * CGR.cls.AVE.w + r.med : CGR.cls[r.cls].w, '#1c1828');
  for (const r of P.roads) { line(e, r, r.cls === 'AVE' ? 1.4 : .9, '#ff4fc8'); line(g, r, r.cls === 'AVE' ? 1.4 : .9, '#ff4fc8'); }
  for (const r of P.roads) { const hw = cgHW(r); for (const sg of [-1, 1]) { e.strokeStyle = g.strokeStyle = '#3ff2ff'; e.lineWidth = g.lineWidth = 1; for (const G of [e, g]) { G.beginPath(); for (let i = 0; i <= r.n; i += 2) { const a = Math.max(0, i - 1), b = Math.min(r.n, i + 1), tx = r.xs[b] - r.xs[a], tz = r.zs[b] - r.zs[a], l = Math.hypot(tx, tz) || 1, x = X(r.xs[i] - tz / l * hw * sg), z = Z(r.zs[i] + tx / l * hw * sg); if (!i) G.moveTo(x, z); else G.lineTo(x, z); } G.stroke(); } } }
  const T = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }; return [T(cb), T(ce)]; }
function plnFace() { const C = CGR.C, h = CGR.half, N = 64, gq = new THREE.PlaneGeometry(2 * h, 2 * h, N, N); gq.rotateX(-Math.PI / 2); gq.translate(C[0], PLN.Y - .2, C[1]);
  const uv = gq.attributes.uv, ps = gq.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) - C[0] + h) / (2 * h), 1 - (ps.getZ(i) - C[1] + h) / (2 * h));
  const [map, em] = plnFaceTex(); map.flipY = em.flipY = false; const m = new THREE.Mesh(gq, PLN.fMat = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1, roughness: .9, metalness: 0 }));
  m.name = 'planet face'; PLN.fMat.name = 'planet face'; m.frustumCulled = false; return m; }
// ---- THE LOOK: on the ground the city's own (its sky, fog, light); up high, space (no sky sheets, no fog, a dark background)
function plnLook() { try { for (const gg of mtnL) gg.visible = false; } catch (e) {}   /* (the far mountain sheets: a flat-world backdrop, it would wrap the ball. The GRID WARP sheets (03b WSH) stay: line meshes, bent like everything else) */
  if (plnLook.hook) return; plnLook.hook = true; PLN.bg = new THREE.Color(0x07050f); const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) { const r = prev ? prev.apply(this, a) : undefined; if (!PLN.bend) return r;
    if (a[2] && a[2].isPerspectiveCamera && a[2] === camera) { const h = a[2].position.y - PLN.Y; PLN.high = h > 90; PLN.space = h > 300; if (PLN.high) try { KL.afu.uAfMode.value = 0; } catch (e) {} }
    try { for (const id in HZN.g) HZN.g[id].visible = false; } catch (e) {}   /* (the horizon silhouettes: drawn unbent, a flat world's horizon) */
    /* the FLAT BACKDROPS: back-layer meshes (renderOrder <= -3) on their own vertex shader (not bent) that WRITE depth -- a flat world's skyline ring: on the
       ball it stood as a dark band across the horizon, hiding the curve's far ground (the near cover looked afloat in front of it); hidden on the planet */
    if (!PLN.flatT || --PLN.flatT <= 0) { PLN.flatT = 60; scene.traverse(o => { const m = o.material; if ((o.isMesh || o.isPoints || o.isLine) && o.renderOrder > -2) for (const q of [].concat(m || [])) if (q && q.isShaderMaterial && !PLN.flatOff.has(o)) plnBendMat(q);   /* (the sky layers -- stars, dome, sheets, renderOrder <= -2 -- stay unbent) */ if (o.isMesh && m && m.isShaderMaterial && !/project_vertex/.test(m.vertexShader || '') && (o.renderOrder <= -3 && m.depthWrite || o.renderOrder <= -1 && !(o.geometry && o.geometry.type === 'SphereGeometry'))) PLN.flatOff.add(o);   /* (+ the flat horizon haze rings / cylinders round her: back layers on their own shader; the sky dome (a sphere) stays) */ }); }
    for (const o of PLN.flatOff) o.visible = false;
    if (PLN.high && !PLN.space && scene.fog) { const h = (a[2] && a[2].position ? a[2].position.y : 150) - PLN.Y; scene.fog.near = Math.max(scene.fog.near, h * 2); scene.fog.far = Math.max(scene.fog.far, h * 6); }   /* (halfway: the city's fog pushed out with her height, so the ball's city reads) */
    if (PLN.space) { if (scene.background) scene.background = PLN.bg; /* (null = the look's player hi-res pass: left null) */ if (scene.fog) { scene.fog.near = 1e5; scene.fog.far = 2e5; }
      if (!PLN.skyT || --PLN.skyT <= 0) { PLN.skyT = 30; const her = typeof GFROOT !== 'undefined' ? GFROOT : null; scene.traverse(o => { if (o === scene || !o.visible || o === PLN.g || o === her || o === ground) return; let sky = o.renderOrder <= -2 || /^(hzn\.|tripo|skylife|sky)/i.test(o.name || '');
          if (!sky && (o.isMesh || o.isPoints) && o.parent === scene || (!sky && (o.isMesh || o.isPoints) && !o.isInstancedMesh)) { const g = o.geometry; if (g) { if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere && _plsv.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).y > 80) { let q = o.parent; while (q && q !== her) q = q.parent; sky = !q; } } }
          if (sky) PLN.skyOff.add(o); }); }
      for (const o of PLN.skyOff) o.visible = false; }   /* (the sky dome, the backdrop sheets, the sky creatures + anything else floating over 80 m: its own systems show it each frame, so hidden EVERY frame up here; nested too -- a backdrop sheet at renderOrder -3 WRITES depth) */
    else if (PLN.skyOff.size) { for (const o of PLN.skyOff) o.visible = true; PLN.skyOff.clear(); PLN.skyT = 0; }
    /* SPACE DRAWS ONLY THE BALL: the city's chunks near her are under the face's painted plan up there -- above 300 m the camera sees one layer (PLN.L: the stand-in, the
       face, her, the lights) for this render, put back after it (onAfterRender). No material changes: nothing compiles */
    if (PLN.space && !PLN.noCull && a[2] && a[2].position && a[2].position.y - PLN.Y > 300) {   /* (above 300 m: halfway up the city still draws) */ if (!PLN.lit) { PLN.lit = 1; scene.traverse(o => { if (o.isLight) o.layers.enable(PLN.L); }); try { GFROOT.traverse(o => o.layers.enable(PLN.L)); } catch (e) {} for (const m of [PLN.stand, PLN.face]) if (m) m.layers.enable(PLN.L); }
      const cam = a[2]; if (cam && cam.layers && PLN.camMask === null) { PLN.camMask = cam.layers.mask; PLN.camR = cam; cam.layers.set(PLN.L); } }
    return r; };
  const prevA = scene.onAfterRender; scene.onAfterRender = function (...a) { if (PLN.camMask !== null && PLN.camR) { PLN.camR.layers.mask = PLN.camMask; PLN.camMask = null; } return prevA ? prevA.apply(this, a) : undefined; }; }
// ---- BUILD (once the city grid has its plan): the ground plane gets enough vertices to bend, the stand-in goes under it
function plnBuild() { PLN.built = true; const g = PLN.g = new THREE.Group(); g.name = 'planet'; scene.add(g); g.add(PLN.stand = plnStandIn()); if (PLN.city) { PLN.paintMat = PLN.stand.material; PLN.stand.position.y = PLN.Y - .25; PLN.paintWarm = 3; }   /* (the story city: the stand-in IS the city ground -- its own material + world-placed pattern, continued past the ground plane; no new program) */ if (PLN.on) g.add(PLN.face = plnFace());
  try { ground.geometry.dispose(); ground.geometry = new THREE.PlaneGeometry(WORLD * 4, WORLD * 4, 160, 160); } catch (e) { PLN.err++; console.warn('planet ground', e); }   /* (the ground follows her; 3.5 m steps so it curves) */ }
function plnHome() { const F = PLN.fly; PLN.fly = null; DBG.camHook = null; camera.up.set(0, 1, 0); if (PLN.on) { try { cgPlace(player); } catch (e) {} } else if (F) player.pos.copy(F.from); player.vel.set(0, 0, 0); }   /* (the story city: back where she flew from) */
// ---- FLY OUT: up ~560 m over 5 s (her own flat world: she just rises), the camera above her looking down at the whole ball; COME BACK = her start
function plnFlyOut() { const P = player; if (PLN.fly) return; PLN.fly = { t: 0, from: P.pos.clone(), to: P.pos.clone().add(new THREE.Vector3(0, 560, 0)) }; }
function plnFlyTick(dt) { const F = PLN.fly; if (!F) return; const P = player; F.t += dt; const k = Math.min(1, F.t / 5), e = k * k * (3 - 2 * k), want = F.from.clone().lerp(F.to, e);
  P.vel.copy(want).sub(P.pos).divideScalar(Math.max(dt, 1e-3)); P.grounded = false; try { JET.fuel = JET.max; } catch (er) {}
  /* (the debug camera hook runs after her update, in the world: straight above her, looking down at the ball's top -- the bend centres on the camera, so the ball sits right under it) */
  DBG.camHook = c => { c.position.set(P.pos.x, P.pos.y + 40 + 160 * e, P.pos.z); c.up.set(0, 0, -1); c.lookAt(P.pos.x, PLN.Y - PLN.R * .35, P.pos.z + .01); }; }
// ---- THE WRAP: past half a period from the city face's centre she (and the camera + its springs) moves one period back -- the stand-in under her is the
// same tile there, the city face is far over the horizon, so nothing she can see changes; the bend then reads it as walking all the way round the ball
function plnWrap(P) { const C = PLN.city ? [-16, -16] : CGR.C, Pd = PLN.P, sh = new THREE.Vector3(); for (const [a, c] of [['x', C[0]], ['z', C[1]]]) { const d = P.pos[a] - c; if (Math.abs(d) > Pd / 2 && Math.abs(d) < Pd / 2 + 60) sh[a] = -Math.sign(d) * Pd; }   /* (only a walk / flight across the line: a teleport far out -- the Construct hall at z -1500 -- is left where it put her) */
  if (!sh.x && !sh.z) return; P.pos.add(sh); if (P.safe && P.safe.isVector3) P.safe.add(sh); camPos.add(sh); camLook.add(sh); camera.position.add(sh); camera.updateMatrixWorld();
  try { if (TPS.look) TPS.look.add(sh); } catch (e) {} try { wrCamShift(sh); } catch (e) {} try { if (WALLB.base) WALLB.base.add(sh); } catch (e) {} try { if (PLN.fly) { PLN.fly.from.add(sh); PLN.fly.to.add(sh); } } catch (e) {}
  PLN.stat.wraps = (PLN.stat.wraps || 0) + 1; }
// ---- TICK
function plnTick(dt) { const P = player; if (!PLN.built) { if (PLN.city ? typeof model !== 'undefined' && model : CGR.plan) plnBuild(); else return; }
  if (camera.far < 4000) { camera.far = 4000; camera.updateProjectionMatrix(); }   /* (this sandbox: the whole ball from ~1.3 km) */
  plnWrap(P);
  if (PLN.stand) { const T = PLN.tile; PLN.stand.position.x = Math.round(camera.position.x / T) * T; PLN.stand.position.z = Math.round(camera.position.z / T) * T; }
  plnFlyTick(dt);   /* (PLN.high / PLN.space: set at render from the camera that draws -- 90..300 m HALFWAY: the city's own look, its fog pushed out; above 300 m SPACE) */
  /* PLANET CITY: near her the stand-in IS the city ground (its material, its pattern); up high it wears the painted far skin (roof tiles, lit lines + windows), so
     the ball reads from orbit by day and night. The paint is drawn for its first frames after the build (it compiles at load, not at FLY OUT) */
  if (PLN.city && PLN.stand && PLN.paintMat) { const far = PLN.space || (PLN.paintWarm > 0 && PLN.paintWarm--); PLN.stand.material = far ? PLN.paintMat : ground.material; }
  if (PLN.high) try { KL.afu.uAfMode.value = 0; } catch (e) {}
  try { FOGC.k = PLN.high ? 60 : 1.1; } catch (e) {}   /* (10 FOG CULL drops block shards past the CITY fog: halfway up the fog is pushed out, so the cull goes with it) */   /* (space: the look's atmos fog -- up to 80 % violet by depth -- would swallow the ball from 1 km; set after 05zj's tick, a uniform: no compile) */
  { const n = TIME.f || 0; if (PLN.sMat) PLN.sMat.emissiveIntensity = (PLN.space ? 1.2 : .35) + 1.2 * n; if (PLN.fMat) PLN.fMat.emissiveIntensity = (PLN.space ? 1.1 : .2) + 1.3 * n; }
  { const C = CGR.C, near = PLN.city || Math.max(Math.abs(P.pos.x - C[0]), Math.abs(P.pos.z - C[1])) < CGR.half + 120; PLN.nearCity = near; try { ground.visible = !PLN.space && near; } catch (e) {} }   /* (the city's ground plane only round the city face: out on the stand-in its own world-placed pattern would jump at the wrap) */   /* (up high the face's painted plan reads instead of the ground plane) */
  PLN.stat.alt = +(P.pos.y - PLN.Y).toFixed(1); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (PLN.bend && !selecting) { plnLook(); plnTick(dt); } } catch (e) { if (!PLN.err++) console.warn('planet', e); } return r; })(update);
// GROUND COVER off the city grid's ROADS: the scatter (01 gscatBuild) keeps off the old street list only, so on the grid it grew tufts + pebbles down the
// carriageways; after each build the pieces on a grid road / sidewalk (its own occupancy grid, cgOcc: 1 = road) are dropped (swap with the last, count - 1)
if (PLN.on && typeof gscatBuild === 'function') gscatBuild = (f => function (px, pz) { const r = f.apply(this, arguments); try { const P = CGR.plan; if (!P) return r;
    const O = PLN.occ && PLN.occ.seed === P.seed ? PLN.occ : (PLN.occ = Object.assign(cgOcc(P), { seed: P.seed })), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), c1 = new THREE.Color(), c2 = new THREE.Color(); let gone = 0;
    for (const k of ['peb', 'scrap', 'tuft', 'crys']) { const m = GSCAT[k]; if (!m) continue; const ap = m.geometry.attributes.aGsP; let n = m.count;
      for (let i = 0; i < n; i++) { m.getMatrixAt(i, M); const x = M.elements[12], z = M.elements[14]; if (!cgIn(x, z) || O.get(x, z) !== 1) continue;
        n--; if (i < n) { m.getMatrixAt(n, M2); m.setMatrixAt(i, M2); if (m.instanceColor) { m.getColorAt(n, c2); m.setColorAt(i, c2); } ap.array[i] = ap.array[n]; } i--; gone++; }
      m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; ap.needsUpdate = true; }
    PLN.stat.coverOff = gone; } catch (e) { if (!PLN.err++) console.warn('planet cover', e); } return r; })(gscatBuild);
// ---- perf MISC: PLANET
setTimeout(() => { if (typeof perfRow !== 'function') return; if (!/[?&]sb=/.test(location.search)) { const b = document.createElement('button'), l = () => b.textContent = 'PLANET CITY: ' + (PLN.city ? 'ON (the story city on a ball)' : 'OFF (flat)') + ' -- tap, then reload'; l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PLN.city = !PLN.city; try { localStorage.setItem('jax.planetcity', PLN.city ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }
  if (!PLN.bend) return; const B = (lbl, fn) => { const b = document.createElement('button'), l = () => b.textContent = 'PLANET: ' + lbl(); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); l(); }); perfRow('MISC', b); };
  B(() => 'RADIUS ' + PLN.R + ' m (tap: next, reload)', () => { const v = PLN.R === 150 ? 255 : PLN.R === 255 ? 400 : 150; try { localStorage.setItem('jax.planetR', v); } catch (e) {} PLN.R = v; });
  B(() => PLN.fly ? 'COME BACK DOWN' : 'FLY OUT (see the whole ball)', () => PLN.fly ? plnHome() : plnFlyOut());
  B(() => 'TIME ' + (PLN.night ? 'NIGHT' : 'DAY'), () => { PLN.night = !PLN.night; TIME.mode = PLN.night ? 'NIGHT' : 'DAY'; });
  if (PLN.on) B(() => 'BACK TO THE START', () => plnHome());
  const st = document.createElement('div'); st.style.cssText = 'font:11px monospace;color:#cfe;padding:4px;white-space:pre-wrap'; perfRow('MISC', st);
  setInterval(() => { if (!PLN.built) return; const r = renderer.info.render; st.textContent = `PLANET R ${PLN.R} m (${PLN.on ? 'one face = the 400 m city grid, seed ' + CGR.seed : 'the story city'}) | alt ${PLN.stat.alt} m | ${PLN.space ? 'SPACE' : 'ground'}\nframe ${r.calls} draws ${Math.round(r.triangles / 1000)}k tris`; }, 500); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.planet = { PLN, bent: plnBent, home: () => plnHome(), flyOut: () => plnFlyOut() }; }, 0);
