// ================================================================ NATURE vs MACHINE (Colin, Dec 17): TERRITORY paint reskinned as two sides. ?sb=territory with the perf MISC
// switch TERRITORY SIDES: NATURE / MACHINE (your side; OFF = the classic 4 teams). 1 v 1: you + ONE AI bot on the other side; painting works as it does now.
//   NATURE tiles GROW: MOSS creeps out from the tile's middle (12m's moss palette: noise greens, a fresh rim), GRASS tufts rise and sway (12m's blades), small
//   FLOWERS pop open (blue-heavy, 12m's colours, a soft glow at night). MACHINE tiles go to dark metal PLATES: panel seams + circuit traces with neon pulses,
//   laid by a bright scan line. The board draws only each patch's EDGE (uNvm), so the boundary reads.
//   THE SKY follows ownership (12m's pieces): nature's share of the painted ground sets the light (NIGHT -> DREAM -> EVENING -> DAY, the cloud palette, the mist
//   + the rain thinning); over each strongly-NATURE 32 m block the voxel clouds TEAR open (12m uHole), the mist burns off (look.js uAfClr) and the rain stops
//   (10b uClr) under a SUN SHAFT; machine ground keeps the storm. One look at the sky = the score.
//   COST: per tile TYPE one instanced draw (moss, plates, grass, flowers) + the shafts + the clouds = 6 draws; no lights; the sky = uniforms. One float
//   texture (side, flip time) per tile, read by every layer. Debug: JAX.nvm (NVM, stat()).
var NVM = { side: (() => { try { const v = localStorage.getItem('jax.nvm'); return ['OFF', 'NATURE', 'MACHINE'].includes(v) ? v : 'NATURE'; } catch (e) { return 'NATURE'; } })(),
  on: false, built: false, t: 0, tex: null, last: null, sideOf: [1, 2, 0, 0], layers: [], sk: 0, skT: 0, share: .5, day: 0, regions: [], err: '' };
NVM.on = TER.on && NVM.side !== 'OFF';
if (NVM.on) { const nat = { name: 'NATURE', col: 0x5dff6e }, mac = { name: 'MACHINE', col: 0x4cc9ff }, me = NVM.side === 'NATURE' ? nat : mac, it = NVM.side === 'NATURE' ? mac : nat;
  Object.assign(TER.teams[0], me); Object.assign(TER.teams[1], it); NVM.sideOf = [NVM.side === 'NATURE' ? 1 : 2, NVM.side === 'NATURE' ? 2 : 1, 0, 0];   /* team 0 = you, team 1 = the AI */
  terTeamsOf = (f => function (S) { return [1]; })(terTeamsOf);   /* 1 v 1: one bot, the other side */
  terReset = (f => function () { const r = f.apply(this, arguments); const O = TER.own; for (let q = 0; q < TER.N * TER.NR; q++) if (O[q * 4] > 2) O[q * 4] = 0; if (TER.tex) TER.tex.needsUpdate = true; return r; })(terReset);   /* no LIME / VIOLET bases */
  terTick = (f => function (dt) { const r = f.apply(this, arguments); if (TER.built) try { nvmTick(Math.min(.1, dt || 0)); } catch (e) { if (!NVM.err) { NVM.err = e.message; console.warn('natmach', e); } } return r; })(terTick); }
const NVMS = { uT: { value: 0 }, uS: { value: null }, uDay: NATU.uDay, uNight: NATU.uNight, uHole: NATU.uHole, uDim: { value: new THREE.Vector2(56, 56) }, uMac: { value: new THREE.Color(0x4cc9ff) } };
const NVHEAD = `uniform sampler2D uS; uniform vec2 uDim; uniform float uT; vec4 tileS(vec2 q) { return texture2D(uS, (q + .5) / uDim); }`;
// the SUN pooled under the cloud tears (12m uHole: x, z, r, k): warm light on the green there
const NVSUN = `uniform vec4 uHole[8]; float sunAt(vec2 w) { float s = 0.; for (int i = 0; i < 8; i++) { vec4 h = uHole[i]; if (h.w > 0.) s = max(s, h.w * (1. - smoothstep(h.z * .35, h.z * 1.05, distance(w, h.xy)))); } return s; }`;
// ---- build: the per-tile texture + the four layers (one InstancedBufferGeometry each: a static tile index + world point per instance)
function nvmBuild() { NVM.built = true; const N = TER.N, NR = TER.NR, M = N * NR; NVMS.uDim.value.set(N, NR); NVMS.uMac.value.set(NVM.sideOf[0] === 2 ? TER.teams[0].col : TER.teams[1].col);
  const D = new Float32Array(M * 4); for (let q = 0; q < M; q++) D[q * 4 + 1] = -100; const tex = NVM.tex = new THREE.DataTexture(D, N, NR, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  NVMS.uS.value = tex; NVM.last = new Int8Array(M).fill(0);
  const tiles = []; for (let j = 0; j < NR; j++) for (let i = 0; i < N; i++) if (terOnBoard(i, j)) tiles.push([i, j, ...terTileP(i, j)]);
  NVM.tiles = tiles.length;
  // an instanced layer: base geometry + per instance (aQ: tile i, j; aP: world point + a random)
  const layer = (base, per, mat, name, order = 0) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    const n = tiles.length * per, aQ = new Float32Array(n * 2), aP = new Float32Array(n * 4); let k = 0; for (const [i, j, x, y, z] of tiles) for (let s = 0; s < per; s++) { aQ.set([i, j], k * 2); aP.set([x, y, z, natHash(x * 1.3 + s * 7.1, z * .7 - s * 3.3)], k * 4); k++; }
    g.setAttribute('aQ', new THREE.InstancedBufferAttribute(aQ, 2)); g.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = name; m.renderOrder = order; m.userData.noLook = 1; scene.add(m); NVM.layers.push(m); return m; };
  const quad = new THREE.PlaneGeometry(TER.tile, TER.tile, 1, 1).rotateX(-Math.PI / 2);
  // MOSS: creeps out from the tile's middle (a noisy round front + a bright fresh rim), 12m's greens; brighter as the day comes
  layer(quad, 1, new THREE.ShaderMaterial({ uniforms: NVMS, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: NVHEAD + `attribute vec2 aQ; attribute vec4 aP; varying vec2 vL, vW; varying float vK;
      void main() { vec4 S = tileS(aQ); if (abs(S.r - 1.) > .5) { gl_Position = vec4(0., 0., 2., 1.); return; } vK = clamp((uT - S.g) / 1.3, 0., 1.); vL = position.xz; vec3 w = aP.xyz + position + vec3(0., .045, 0.); vW = w.xz;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: GLN + NVSUN + `uniform float uDay; varying vec2 vL, vW; varying float vK;
      void main() { float d = length(vL), a = atan(vL.y, vL.x), R = vK * 3.3, edge = R * (.82 + .3 * nn(vec2(a * 2.5, 1.7) + vW * .1)); if (d > edge) discard;
        float m1 = nn(vW * .8), m2 = nn(vW * 2.9 + 7.), m3 = nn(vW * 8.5);
        vec3 c = mix(vec3(.05, .26, .08), vec3(.16, .6, .18), m1); c = mix(c, vec3(.36, .78, .22), smoothstep(.55, .82, m2) * .6); c = mix(c, vec3(.1, .42, .5), smoothstep(.7, .95, nn(vW * .5 + 3.)) * .5); c *= .78 + .4 * m3;
        float fresh = smoothstep(edge - 1.2, edge - .1, d) * step(vK, .999); c = mix(c, vec3(.45, 1., .4), fresh * .5);
        float sn = sunAt(vW); gl_FragColor = vec4(c * (.42 + .62 * uDay + .6 * sn) + vec3(.3, .22, .06) * sn, 1.); }` }), 'nvm_moss');
  // MACHINE PLATES: dark gunmetal panels (2 x 2 per tile), glowing seams, circuit traces with travelling pulses; laid by a scan line
  layer(quad, 1, new THREE.ShaderMaterial({ uniforms: NVMS, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, toneMapped: false,
    vertexShader: NVHEAD + `attribute vec2 aQ; attribute vec4 aP; varying vec2 vL, vW; varying float vK, vR;
      void main() { vec4 S = tileS(aQ); if (abs(S.r - 2.) > .5) { gl_Position = vec4(0., 0., 2., 1.); return; } vK = clamp((uT - S.g) / 1.1, 0., 1.); vR = aP.w; vL = position.xz; vec3 w = aP.xyz + position + vec3(0., .045, 0.); vW = w.xz;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: GLN + `uniform float uT, uDay; uniform vec3 uMac; varying vec2 vL, vW; varying float vK, vR;
      void main() { vec2 dir = vR < .25 ? vec2(1., 0.) : vR < .5 ? vec2(-1., 0.) : vR < .75 ? vec2(0., 1.) : vec2(0., -1.); float u = dot(vL, dir) / 4. + .5, front = vK * 1.15; if (u > front) discard;
        vec2 pq = fract(vW / 2.), pe = min(pq, 1. - pq); float seam = 1. - smoothstep(.0, .045, min(pe.x, pe.y));
        vec2 cq = vW / .5, cf = fract(cq), ci = floor(cq); float hx = nh(ci + 3.1), hz = nh(ci + 9.7);
        float tr = max((1. - smoothstep(.04, .09, abs(cf.y - .5))) * step(.62, hx), (1. - smoothstep(.04, .09, abs(cf.x - .5))) * step(.7, hz));
        float pulse = pow(.5 + .5 * sin((vW.x + vW.y) * .9 - uT * 4. + nh(floor(vW / 2.)) * 6.), 8.);
        vec3 c = vec3(.055, .06, .075) * (.75 + .5 * nn(vW * 3.)) + vec3(.03) * step(.5, nh(floor(vW / 2.) + 1.)); float riv = 1. - smoothstep(.04, .07, length(pe - .12));
        c += vec3(.12) * riv + uMac * seam * (.35 + .25 * uNightK()) + uMac * tr * (.18 + 1.3 * pulse);
        float scan = (1. - smoothstep(0., .08, front - u)) * step(vK, .999); c += uMac * scan * 2.2 + vec3(.7) * scan * .4;
        gl_FragColor = vec4(c * (.8 + .25 * uDay), 1.); }`.replace('uNightK()', '1.') }), 'nvm_plates');
  // GRASS: 3 tufts a nature tile (3 crossed blades each), rising behind the moss and swaying (12m's blades), gone beyond ~70 m
  const blades = []; for (let b = 0; b < 3; b++) { const p = new THREE.PlaneGeometry(.12, .5, 1, 1).translate(0, .25, 0).rotateY(b * 1.05); blades.push(p.toNonIndexed()); } const tuft = mergeGeometries(blades);
  for (const k of Object.keys(tuft.attributes)) if (k !== 'position') tuft.deleteAttribute(k);
  layer(tuft, 3, new THREE.ShaderMaterial({ uniforms: NVMS, side: THREE.DoubleSide,
    vertexShader: NVHEAD + `attribute vec2 aQ; attribute vec4 aP; varying float vY, vS; varying vec2 vW;
      void main() { vec4 S = tileS(aQ); vec3 off = vec3(fract(aP.w * 13.7) - .5, 0., fract(aP.w * 7.3) - .5) * 3.4; vec3 base = aP.xyz + off; float cd = distance(base, cameraPosition);
        if (abs(S.r - 1.) > .5 || cd > 72.) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float g = smoothstep(S.g + .35, S.g + 1.7, uT) * (1. - smoothstep(55., 72., cd)), y0 = position.y / .5, hgt = (.6 + fract(aP.w * 31.) * .9) * g; vec3 p = position; p.y *= hgt; p.xz *= 1. - y0 * .6;
        float sw = sin(uT * 1.6 + base.x * .7 + base.z * .5) * .12 + sin(uT * 3.1 + base.x * 2.) * .04; p.x += sw * p.y * p.y * 2.2; p.z += sw * p.y * p.y * 1.1;
        vY = y0; vS = fract(aP.w * 51.); vW = base.xz; gl_Position = projectionMatrix * viewMatrix * vec4(base + p + vec3(0., .05, 0.), 1.); }`,
    fragmentShader: NVSUN + `uniform float uDay; varying float vY, vS; varying vec2 vW; void main() { float sn = sunAt(vW); vec3 base = vec3(.03, .17, .06), tip = mix(vec3(.25, .78, .2), vec3(.5, .95, .3), vS); tip = mix(tip, vec3(.25, .7, .85), step(.86, vS) * .7);
      gl_FragColor = vec4(mix(base, tip, vY) * (.45 + .6 * uDay + .55 * sn) + vec3(.25, .18, .05) * sn * vY, 1.); }` }), 'nvm_grass');
  // FLOWERS: one on most nature tiles, popping open with an overshoot after the grass; 5 petals (blue-heavy), a soft glow at night
  const fl = mergeGeometries([new THREE.PlaneGeometry(.5, .5).toNonIndexed(), new THREE.PlaneGeometry(.5, .5).rotateY(Math.PI / 2).toNonIndexed(), new THREE.PlaneGeometry(.5, .5).rotateX(-Math.PI / 2).toNonIndexed()]);
  for (const k of Object.keys(fl.attributes)) if (k !== 'position' && k !== 'uv') fl.deleteAttribute(k);
  layer(fl, 1, new THREE.ShaderMaterial({ uniforms: NVMS, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: NVHEAD + `attribute vec2 aQ; attribute vec4 aP; varying vec2 vU; varying float vC, vH;
      float ob(float x) { x = clamp(x, 0., 1.); float c = 1.9; float u = x - 1.; return 1. + (c + 1.) * u * u * u + c * u * u; }
      void main() { vec4 S = tileS(aQ); vec3 off = vec3(fract(aP.w * 3.9) - .5, 0., fract(aP.w * 5.1) - .5) * 2.8; vec3 base = aP.xyz + off; float cd = distance(base, cameraPosition);
        if (abs(S.r - 1.) > .5 || aP.w < .25 || cd > 80.) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float s = ob((uT - S.g - 1.1 - fract(aP.w * 17.) * .8) / .45); vU = uv; vC = fract(aP.w * 23.); vH = position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(base + position * s * (.7 + fract(aP.w * 9.) * .6) + vec3(0., .32 * s, 0.), 1.); }`,
    fragmentShader: `uniform float uDay, uNight; varying vec2 vU; varying float vC; void main() { vec2 p = vU - .5; float r = length(p) * 2., a = atan(p.y, p.x), pet = .55 + .45 * cos(a * 5.);
      if (r > pet) discard; vec3 c = vC < .45 ? vec3(.3, .55, 1.) : vC < .65 ? vec3(.65, .45, 1.) : vC < .85 ? vec3(.95, .95, 1.) : vec3(1., .5, .75); c = mix(vec3(1., .85, .3), c, smoothstep(.12, .26, r));
      gl_FragColor = vec4(c * (.55 + .5 * uDay) + c * uNight * .35, 1.); }` }), 'nvm_flowers');
  // SUN SHAFTS: soft open cylinders of warm light over the strongest nature blocks (k per instance), one draw
  const sg = new THREE.InstancedBufferGeometry(), cyl = new THREE.CylinderGeometry(1, 1.25, 1, 20, 1, true).translate(0, .5, 0); sg.index = cyl.index; sg.setAttribute('position', cyl.attributes.position); sg.setAttribute('normal', cyl.attributes.normal);
  NVM.shA = new THREE.InstancedBufferAttribute(new Float32Array(6 * 4), 4); NVM.shA.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aH', NVM.shA); sg.instanceCount = 6;
  const sh = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: NVMS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec4 aH; uniform float uT; varying float vY, vK, vF; varying vec3 vN, vV; void main() { if (aH.w < .01) { gl_Position = vec4(0., 0., 2., 1.); return; } vec3 p = position; p.xz *= aH.z; p.y *= 62.;
      p.x += p.y * .28 + sin(uT * .4 + aH.x) * p.y * .02; p.z += p.y * .12; vec3 w = vec3(aH.x, 0., aH.y) + p; vY = position.y; vK = aH.w; vN = normalize(vec3(normal.x, 0., normal.z)); vV = normalize(cameraPosition - w);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying float vY, vK; varying vec3 vN, vV; void main() { float f = abs(dot(vN, vV)); float a = vK * pow(f, 1.6) * smoothstep(0., .08, vY) * (1. - smoothstep(.35, 1., vY)) * .5;
      gl_FragColor = vec4(vec3(1., .86, .55) * a, a); }` }));
  sh.frustumCulled = false; sh.renderOrder = 6; sh.name = 'nvm_shafts'; scene.add(sh); NVM.layers.push(sh);
  // THE CLOUDS: 12m's voxel masses, centred on the plus
  try { NAT.C = [TER.C[0], TER.C[1]]; natClouds(); } catch (e) { NVM.err = 'clouds: ' + e.message; }
  try { WXC.mode = 'STORM'; } catch (e) {} TIME.mode = 'NIGHT';
  try { for (const m of NVM.layers) { if (typeof warmObj === 'function') warmObj(m); } } catch (e) {} }
// ---- each frame: flips -> the tile texture; 4 x a second: the share, the light, the strong-nature blocks (cloud tears, mist + rain clears, shafts)
function nvmTick(dt) { if (!NVM.on) return; if (!NVM.built) nvmBuild(); NVM.t += dt; NVMS.uT.value = NVM.t; NATU.uT.value += dt; NATU.uWind.value.set(NATU.uT.value * 1.1, NATU.uT.value * .45);
  const O = TER.own, L = NVM.last, D = NVM.tex.image.data, M = L.length; let dirty = false;
  for (let q = 0; q < M; q++) { const o = O[q * 4]; if (o === L[q]) continue; L[q] = o; const s = o ? NVM.sideOf[o - 1] || 0 : 0; D[q * 4] = s; D[q * 4 + 1] = TER.st === 'play' && NVM.t > 1 ? NVM.t : -100; dirty = true; }
  if (dirty) NVM.tex.needsUpdate = true;
  NVM.skT -= dt; if (NVM.skT <= 0) { NVM.skT = .25; nvmSky(); }
  NATU.uDay.value += (NVM.day - NATU.uDay.value) * Math.min(1, dt * .6); NATU.uNight.value = TIME.f;
  const want = NATU.uDay.value < .2 ? 'NIGHT' : NATU.uDay.value < .45 ? 'DREAM' : NATU.uDay.value < .75 ? 'EVENING' : 'DAY'; if (TIME.mode !== want) TIME.mode = want; if (want === 'DREAM') TIME.dream = .55;
  try { if (typeof AFOG !== 'undefined') AFOG.k = 1.7 - 1.45 * NATU.uDay.value; } catch (e) {} }
function nvmSky() { const N = TER.N, O = TER.own, natT = NVM.sideOf.indexOf(1) + 1; let n = 0, m = 0;
  for (let q = 0; q < N * TER.NR; q++) { const o = O[q * 4]; if (!o) continue; if (o === natT) n++; else m++; }
  NVM.share = n + m ? n / (n + m) : .5; NVM.day = Math.max(0, Math.min(1, (NVM.share - .3) / .55)); NVM.counts = [n, m];
  // the 32 m blocks of the ground: nature's fraction of each
  const B = 8, R = []; for (let bj = 0; bj < N / B; bj++) for (let bi = 0; bi < N / B; bi++) { let on = 0, nn = 0; for (let j = bj * B; j < bj * B + B; j++) for (let i = bi * B; i < bi * B + B; i++) { if (!terOnBoard(i, j)) continue; on++; if (O[(j * N + i) * 4] === natT) nn++; }
    if (on > 8) R.push({ x: terTileX(bi * B + B / 2 - .5) + TER.tile / 2, z: terTileZ(bj * B + B / 2 - .5) + TER.tile / 2, f: nn / on }); }
  R.sort((a, b) => b.f - a.f); const pick = []; for (const sep of [44, 0]) for (const r of R) { if (pick.length >= 8 || r.f <= .3 || pick.includes(r)) continue; if (pick.every(o => Math.hypot(o.x - r.x, o.z - r.z) >= sep)) pick.push(r); }   /* spread out: the strongest blocks, ~44 m apart first */
  NVM.regions = pick;
  const k = f => Math.max(0, Math.min(1, (f - .3) / .45));
  for (let i = 0; i < 8; i++) { const r = NVM.regions[i]; NATU.uHole.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 15 + 10 * r.f : 0, r ? k(r.f) : 0); }
  try { if (WXU.uClr) { for (let i = 0; i < 4; i++) { const r = NVM.regions[i]; WXU.uClr.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 16 : 0, r ? k(r.f) : 0); } WXU.uThin.value = 1 - .8 * NVM.day; } } catch (e) {}
  try { if (KL.afu && KL.afu.uAfClr) for (let i = 0; i < 4; i++) { const r = NVM.regions[i]; KL.afu.uAfClr.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 24 : 0, r ? k(r.f) * .9 : 0); } } catch (e) {}
  if (NVM.shA) { for (let i = 0; i < 6; i++) { const r = NVM.regions[i]; NVM.shA.setXYZW(i, r ? r.x - 8 : 0, r ? r.z - 3 : 0, r ? 9 + 4 * r.f : 0, r ? k(r.f) : 0); } NVM.shA.needsUpdate = true; } }
function nvmStat() { return { on: NVM.on, side: NVM.side, built: NVM.built, tiles: NVM.tiles, counts: NVM.counts, share: +NVM.share.toFixed(2), day: +NATU.uDay.value.toFixed(2), mode: TIME.mode, regions: NVM.regions.map(r => [Math.round(r.x), Math.round(r.z), +r.f.toFixed(2)]), err: NVM.err }; }
setTimeout(() => { if (window.JAX) window.JAX.nvm = { NVM, NVMS, stat: nvmStat, sky: nvmSky, grown: () => { if (!NVM.tex) return; const D = NVM.tex.image.data; for (let q = 0; q < D.length / 4; q++) D[q * 4 + 1] = -100; NVM.tex.needsUpdate = true; } };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TERRITORY SIDES (you): ' + NVM.side + (NVM.side === 'OFF' ? ' (4 teams)' : ' vs ' + (NVM.side === 'NATURE' ? 'MACHINE' : 'NATURE') + ' (1 v 1)') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NVM.side = { OFF: 'NATURE', NATURE: 'MACHINE', MACHINE: 'OFF' }[NVM.side]; try { localStorage.setItem('jax.nvm', NVM.side); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
