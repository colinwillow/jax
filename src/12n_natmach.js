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
  on: false, built: false, t: 0, tex: null, last: null, sideOf: [1, 2, 0, 0], layers: [], held: new Map(), sk: 0, skT: 0, share: .5, day: 0, regions: [], err: '' };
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
// ---- build (pass 2, Colin on 2133: "the tiles look kind of cheap" -- the nature sandbox's growth "a lot better"): the tile grid is DATA only. ONE weight texture
// (r = nature, g = machine, b = fresh; each tile eases to its side over ~1.6 s, linear-filtered) is read through a noise-WARPED, blurred sample, so ownership is a soft
// blob field: patches spread, merge and fight along a ragged front, no squares, no grid lines.
//   THE GROUND (one draw: the plus + every deck): NATURE = 12m's moss (its palette, the bright creeping RIM on the front), ROOTS glowing just ahead of the front,
//   little SPRINGS deep inside; MACHINE = gunmetal plates laid along its front (a scan line on the edge, SEAMS on the field's contours, circuit pulses inside).
//   GRASS (one draw, ~14k tufts scattered over the plus) rises behind the moss front and sways; FLOWERS (one draw, ~5k) pop open deeper in, in waves.
//   TREES: a big area held (a 32 m block >= 85 % nature for 6 s) grows one of 12m's own hero trees (its seed event: the pulse, roots, moss waves, the tree,
//   its shafts + butterflies); at most NVM.treeMax (2); machine retaking the block takes it down.
NVM.held = new Map();
NVM.treeMax = (() => { try { const v = +localStorage.getItem('jax.nvmtrees'); return v >= 0 && v <= 4 && localStorage.getItem('jax.nvmtrees') !== null ? v : 2; } catch (e) { return 2; } })(); NVM.trees = []; NVM.act = new Set();
const NVMASK = `uniform sampler2D uW; uniform vec2 uDim;
  vec3 nvW(vec2 t, vec2 w) { t += (vec2(nn(w * .085), nn(w * .085 + 17.3)) - .5) * 1.5 + (vec2(nn(w * .33 + 3.1), nn(w * .33 + 9.7)) - .5) * .55;   /* warped: blobby, ragged */
    return (texture2D(uW, t / uDim).rgb * 2. + texture2D(uW, (t + vec2(.75, .75)) / uDim).rgb + texture2D(uW, (t + vec2(-.75, .75)) / uDim).rgb + texture2D(uW, (t + vec2(.75, -.75)) / uDim).rgb + texture2D(uW, (t + vec2(-.75, -.75)) / uDim).rgb) / 6.; }`;
function nvmBuild() { NVM.built = true; const N = TER.N, NR = TER.NR, M = N * NR, s = TER.tile; NVMS.uDim.value.set(N, NR); NVMS.uMac.value.set(NVM.sideOf[0] === 2 ? TER.teams[0].col : TER.teams[1].col);
  const D = new Uint8Array(M * 4); const tex = NVM.tex = new THREE.DataTexture(D, N, NR, THREE.RGBAFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  NVMS.uW = { value: tex }; NVMS.uO = { value: new THREE.Vector2(terCX() - TER.half, terCZ() - TER.half) }; NVMS.uH = { value: TER.half }; NVMS.uA = { value: TER.armH }; NVMS.uTile = { value: s };
  NVM.last = new Int8Array(M).fill(0); NVM.wN = new Float32Array(M); NVM.wM = new Float32Array(M); NVM.fr = new Float32Array(M); NVM.tiles = 0; for (let q = 0; q < M; q++) if (TER.onB[q]) NVM.tiles++;
  // THE GROUND: one plane over the plus box + a quad per deck (aT = continuous tile coords into the texture; aG = 1 on the street: clipped to the plus)
  const pos = [], at = [], ag = [], quad = (x0, z0, x1, z1, y, t0, r0, t1, r1, g) => { const c = [[x0, z0, t0, r0], [x1, z0, t1, r0], [x1, z1, t1, r1], [x0, z1, t0, r1]]; for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(c[k][0], y, c[k][1]); at.push(c[k][2], c[k][3]); ag.push(g); } };
  const ox = terCX() - TER.half, oz = terCZ() - TER.half; quad(ox, oz, ox + N * s, oz + N * s, SW.h + .045, 0, 0, N, N, 1);
  for (const Dk of TER.decks) quad(Dk.x0, Dk.z0, Dk.x1, Dk.z1, Dk.y + .05, 0, Dk.row, Dk.nx, Dk.row + Dk.nz, 0);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('aT', new THREE.Float32BufferAttribute(at, 2)); gg.setAttribute('aG', new THREE.Float32BufferAttribute(ag, 1));
  const gm = new THREE.Mesh(gg, new THREE.ShaderMaterial({ uniforms: NVMS, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false,
    vertexShader: `attribute vec2 aT; attribute float aG; varying vec2 vT, vW; varying float vG, vD; void main() { vT = aT; vG = aG; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: GLN + NVSUN + NVMASK + `uniform float uT, uDay, uNight, uH, uA; uniform vec2 uO; uniform vec3 uMac; varying vec2 vT, vW; varying float vG, vD;
      void main() { if (vG > .5) { vec2 X = vW - uO, c = abs(X - uH); if (!((c.x <= uA && c.y <= uH) || (c.x <= uH && c.y <= uA))) discard; }
        vec3 w = nvW(vT, vW); float n = w.r, m = w.g, fr = w.b, aa = max(fwidth(n), fwidth(m)) + .01;
        float nm = smoothstep(.47 - aa, .5 + aa, n), mm = smoothstep(.47 - aa, .5 + aa, m) * (1. - nm);
        vec3 col = vec3(0.); float A = 0.;
        /* NATURE: 12m's moss + the bright creeping rim on its front, springs deep inside */
        if (nm > .002) { float m1 = nn(vW * .8), m2 = nn(vW * 2.9 + 7.), m3 = nn(vW * 8.5);
          vec3 c = mix(vec3(.05, .26, .08), vec3(.16, .6, .18), m1); c = mix(c, vec3(.36, .78, .22), smoothstep(.55, .82, m2) * .6); c = mix(c, vec3(.1, .42, .5), smoothstep(.7, .95, nn(vW * .5 + 3.)) * .5); c *= .78 + .4 * m3;
          float rim = 1. - smoothstep(.0, .09 + .06 * fr, n - .5); c = mix(c, vec3(.45, 1., .4), rim * (.35 + .5 * fr));
          float sp = smoothstep(.9, .97, n) * smoothstep(.74, .8, nn(vW * .045 + 5.)); if (sp > .01) { float rp = .5 + .5 * sin(length(fract(vW * .25) - .5) * 40. - uT * 3.); vec3 wc = mix(vec3(.06, .2, .32), vec3(.35, .75, 1.), rp * .5 + .2); c = mix(c, wc, sp); }   /* a little SPRING */
          float sn = sunAt(vW); c = c * (.42 + .62 * uDay + .6 * sn) + vec3(.3, .22, .06) * sn; col = c; A = nm * .98; }
        /* ROOTS: glowing veins racing ahead of the nature front (outside it, in the band where the field is rising) */
        { float band = smoothstep(.16, .36, n) * (1. - smoothstep(.44, .5, n)) * (1. - mm); if (band > .002) { float v1 = abs(nn(vW * .55) - .5), v2 = abs(nn(vW * 1.3 + 4.) - .5);
            float vein = max(smoothstep(.05, .0, v1), smoothstep(.035, .0, v2) * .7), tip = smoothstep(.16, .34, n) * (1. - smoothstep(.34, .46, n)); vec3 rc = mix(vec3(.15, .4, .12), vec3(.45, 1., .8), tip) * (1. + uNight * 1.4 * tip);
            col = mix(col, rc, vein * band); A = max(A, vein * band * .9); } }
        /* MACHINE: plates laid along its front -- a scan on the edge, seams on the field's contours, panels + circuit pulses inside */
        if (mm > .002) { vec2 pq = fract(vW / 2.), pe = min(pq, 1. - pq); float seam = 1. - smoothstep(.0, .045, min(pe.x, pe.y)), riv = 1. - smoothstep(.04, .07, length(pe - .12));
          vec2 cq = vW / .5, cf = fract(cq), ci = floor(cq); float tr = max((1. - smoothstep(.04, .09, abs(cf.y - .5))) * step(.62, nh(ci + 3.1)), (1. - smoothstep(.04, .09, abs(cf.x - .5))) * step(.7, nh(ci + 9.7)));
          float pulse = pow(.5 + .5 * sin((vW.x + vW.y) * .9 - uT * 4. + nh(floor(vW / 2.)) * 6.), 8.), cont = 1. - smoothstep(.0, .05 + aa, abs(fract(m * 5. + .1) - .5) * 2. - .92);
          vec3 c = vec3(.055, .06, .075) * (.75 + .5 * nn(vW * 3.)) + vec3(.03) * step(.5, nh(floor(vW / 2.) + 1.)) + vec3(.12) * riv;
          float front = 1. - smoothstep(.0, .07 + .05 * fr, m - .5); c += uMac * seam * .3 * smoothstep(.55, .7, m) + uMac * tr * (.18 + 1.3 * pulse) * smoothstep(.6, .75, m) + uMac * cont * .35;
          c += uMac * front * (1.6 + 1.4 * fr) + vec3(.6) * front * fr * .5; col = mix(col, c * (.8 + .25 * uDay), mm); A = max(A, mm); }
        float fade = 1. - smoothstep(110., 200., vD); if (A * fade < .01) discard; gl_FragColor = vec4(col, A * fade); }` }));
  gm.frustumCulled = false; gm.renderOrder = 2; gm.name = 'nvm_ground'; gm.userData.noLook = 1; scene.add(gm); NVM.layers.push(gm);
  // scattered points over the plus (street level) for the grass + flowers
  const scat = (n, seed) => { const R = natRng(seed), a = new Float32Array(n * 4); let k = 0; while (k < n) { const x = terCX() + (R() * 2 - 1) * TER.half, z = terCZ() + (R() * 2 - 1) * TER.half; if (!terIn(x, z, .5)) continue; const t = terTileAt(x, z); if (!t || !terOnBoard(t[0], t[1])) continue; a.set([x, SW.h, z, R()], k * 4); k++; } return a; };
  const inst = (base, pts, mat, name) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setAttribute('aP', new THREE.InstancedBufferAttribute(pts, 4)); g.instanceCount = pts.length / 4;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = name; m.userData.noLook = 1; scene.add(m); NVM.layers.push(m); return m; };
  const VS = NVMASK + `uniform vec2 uO; uniform float uTile; vec3 nvAt(vec2 w) { return nvW((w - uO) / uTile, w); }`;
  // GRASS: 3-blade tufts; height from the nature field (rising behind the rim), swaying (12m's blades)
  const blades = []; for (let b = 0; b < 3; b++) blades.push(new THREE.PlaneGeometry(.12, .5, 1, 1).translate(0, .25, 0).rotateY(b * 1.05).toNonIndexed()); const tuft = mergeGeometries(blades); for (const k of Object.keys(tuft.attributes)) if (k !== 'position') tuft.deleteAttribute(k);
  inst(tuft, scat(14000, 11), new THREE.ShaderMaterial({ uniforms: NVMS, side: THREE.DoubleSide,
    vertexShader: GLN + VS + `uniform float uT; attribute vec4 aP; varying float vY, vS; varying vec2 vW;
      void main() { vec3 base = aP.xyz; float cd = distance(base, cameraPosition); if (cd > 70.) { gl_Position = vec4(0., 0., 2., 1.); return; } float n = nvAt(base.xz).r; if (n < .52) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float g = smoothstep(.52, .66, n) * (1. - smoothstep(55., 70., cd)), y0 = position.y / .5, hgt = (.6 + fract(aP.w * 31.) * .9) * g; vec3 p = position; p.y *= hgt; p.xz *= (1. - y0 * .6) * (.8 + fract(aP.w * 7.) * .5);
        float yaw = aP.w * 6.283; p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;
        float sw = sin(uT * 1.6 + base.x * .7 + base.z * .5) * .12 + sin(uT * 3.1 + base.x * 2.) * .04; p.x += sw * p.y * p.y * 2.2; p.z += sw * p.y * p.y * 1.1;
        vY = y0; vS = fract(aP.w * 51.); vW = base.xz; gl_Position = projectionMatrix * viewMatrix * vec4(base + p + vec3(0., .05, 0.), 1.); }`,
    fragmentShader: NVSUN + `uniform float uDay; varying float vY, vS; varying vec2 vW; void main() { float sn = sunAt(vW); vec3 base = vec3(.03, .17, .06), tip = mix(vec3(.25, .78, .2), vec3(.5, .95, .3), vS); tip = mix(tip, vec3(.25, .7, .85), step(.86, vS) * .7);
      gl_FragColor = vec4(mix(base, tip, vY) * (.45 + .6 * uDay + .55 * sn) + vec3(.25, .18, .05) * sn * vY, 1.); }` }), 'nvm_grass');
  // FLOWERS: deeper in than the grass, popping open (overshoot) as the field passes them -- a wave behind the front
  const fl = mergeGeometries([new THREE.PlaneGeometry(.5, .5).toNonIndexed(), new THREE.PlaneGeometry(.5, .5).rotateY(Math.PI / 2).toNonIndexed(), new THREE.PlaneGeometry(.5, .5).rotateX(-Math.PI / 2).toNonIndexed()]);
  for (const k of Object.keys(fl.attributes)) if (k !== 'position' && k !== 'uv') fl.deleteAttribute(k);
  inst(fl, scat(5200, 23), new THREE.ShaderMaterial({ uniforms: NVMS, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: GLN + VS + `attribute vec4 aP; varying vec2 vU; varying float vC; float ob(float x) { x = clamp(x, 0., 1.); float c = 1.9; float u = x - 1.; return 1. + (c + 1.) * u * u * u + c * u * u; }
      void main() { vec3 base = aP.xyz; float cd = distance(base, cameraPosition); if (cd > 80.) { gl_Position = vec4(0., 0., 2., 1.); return; } float n = nvAt(base.xz).r, th = .64 + fract(aP.w * 17.) * .14; if (n < th) { gl_Position = vec4(0., 0., 2., 1.); return; }
        float s = ob((n - th) / .12); vU = uv; vC = fract(aP.w * 23.); gl_Position = projectionMatrix * viewMatrix * vec4(base + position * s * (.7 + fract(aP.w * 9.) * .6) + vec3(0., .32 * s, 0.), 1.); }`,
    fragmentShader: `uniform float uDay, uNight; varying vec2 vU; varying float vC; void main() { vec2 p = vU - .5; float r = length(p) * 2., a = atan(p.y, p.x), pet = .55 + .45 * cos(a * 5.);
      if (r > pet) discard; vec3 c = vC < .45 ? vec3(.3, .55, 1.) : vC < .65 ? vec3(.65, .45, 1.) : vC < .85 ? vec3(.95, .95, 1.) : vec3(1., .5, .75); c = mix(vec3(1., .85, .3), c, smoothstep(.12, .26, r));
      gl_FragColor = vec4(c * (.55 + .5 * uDay) + c * uNight * .35, 1.); }` }), 'nvm_flowers');
  nvmShafts();
  try { NAT.C = [TER.C[0], TER.C[1]]; natClouds(); } catch (e) { NVM.err = 'clouds: ' + e.message; }
  try { WXC.mode = 'STORM'; } catch (e) {} TIME.mode = 'NIGHT';
  try { const W = natSpot(terCX(), terCZ() + 200, 7, true); W.U.uR.value = 3; W.U.uG.value = 1; W.U.uRoot.value = 3; W.U.uPulse.value = .2; W.U.uWat.value = 1; W.shafts.visible = W.motes.visible = W.drips.visible = true; W.shafts.material.uniforms.uK.value = .01; NVM.warmSpot = W; NVM.warmN = 3; } catch (e) { NVM.err = 'warm: ' + e.message; }   /* the tree's programs: compiled now, not at the first tree */
  try { for (const m of NVM.layers) { if (typeof warmObj === 'function') warmObj(m); } } catch (e) {} }
function nvmShafts() { const sg = new THREE.InstancedBufferGeometry(), cyl = new THREE.CylinderGeometry(1, 1.25, 1, 20, 1, true).translate(0, .5, 0); sg.index = cyl.index; sg.setAttribute('position', cyl.attributes.position); sg.setAttribute('normal', cyl.attributes.normal);
  NVM.shA = new THREE.InstancedBufferAttribute(new Float32Array(6 * 4), 4); NVM.shA.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aH', NVM.shA); sg.instanceCount = 6;
  const sh = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: NVMS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec4 aH; uniform float uT; varying float vY, vK; varying vec3 vN, vV; void main() { if (aH.w < .01) { gl_Position = vec4(0., 0., 2., 1.); return; } vec3 p = position; p.xz *= aH.z; p.y *= 62.;
      p.x += p.y * .28 + sin(uT * .4 + aH.x) * p.y * .02; p.z += p.y * .12; vec3 w = vec3(aH.x, 0., aH.y) + p; vY = position.y; vK = aH.w; vN = normalize(vec3(normal.x, 0., normal.z)); vV = normalize(cameraPosition - w);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `varying float vY, vK; varying vec3 vN, vV; void main() { float f = abs(dot(vN, vV)); float a = vK * pow(f, 1.6) * smoothstep(0., .08, vY) * (1. - smoothstep(.35, 1., vY)) * .5; gl_FragColor = vec4(vec3(1., .86, .55) * a, a); }` }));
  sh.frustumCulled = false; sh.renderOrder = 6; sh.name = 'nvm_shafts'; scene.add(sh); NVM.layers.push(sh); }
// ---- each frame: flips -> the weights ease to their side (the front creeps), a fresh glow; 4 x a second: the sky; the trees' events
function nvmTick(dt) { if (!NVM.on) return; if (!NVM.built) nvmBuild(); NVM.t += dt; NVMS.uT.value = NVM.t; NATU.uT.value += dt; NATU.uWind.value.set(NATU.uT.value * 1.1, NATU.uT.value * .45);
  if (NVM.warmN > 0 && --NVM.warmN === 0 && NVM.warmSpot) { natDrop(NVM.warmSpot); NVM.warmSpot = null; }
  const O = TER.own, L = NVM.last, M = L.length, A = NVM.act; for (let q = 0; q < M; q++) { const o = O[q * 4]; if (o === L[q]) continue; L[q] = o; NVM.fr[q] = 1; A.add(q); }
  if (A.size) { const D = NVM.tex.image.data, k = dt / 1.6; for (const q of A) { const s = L[q] ? NVM.sideOf[L[q] - 1] || 0 : 0, tn = s === 1 ? 1 : 0, tm = s === 2 ? 1 : 0;
      NVM.wN[q] += Math.max(-k, Math.min(k, tn - NVM.wN[q])); NVM.wM[q] += Math.max(-k, Math.min(k, tm - NVM.wM[q])); NVM.fr[q] = Math.max(0, NVM.fr[q] - dt / 3);
      D[q * 4] = NVM.wN[q] * 255; D[q * 4 + 1] = NVM.wM[q] * 255; D[q * 4 + 2] = NVM.fr[q] * 255; if (NVM.wN[q] === tn && NVM.wM[q] === tm && NVM.fr[q] === 0) A.delete(q); } NVM.tex.needsUpdate = true; }
  NVM.skT -= dt; if (NVM.skT <= 0) { NVM.skT = .25; nvmSky(); nvmTrees(.25); }
  for (const T of NVM.trees) nvmTreeStep(T, dt);
  NATU.uDay.value += (NVM.day - NATU.uDay.value) * Math.min(1, dt * .6); NATU.uNight.value = TIME.f;
  const want = NATU.uDay.value < .2 ? 'NIGHT' : NATU.uDay.value < .45 ? 'DREAM' : NATU.uDay.value < .75 ? 'EVENING' : 'DAY'; if (TIME.mode !== want) TIME.mode = want; if (want === 'DREAM') TIME.dream = .55;
  try { NATU.uSunD.value.copy(_nvSd.copy(sun.position).sub(sun.target.position).normalize()); NATU.uSunC.value.copy(sun.color).multiplyScalar(Math.min(.95, sun.intensity * .26) + .12); NATU.uAmb.value.copy(hemi.color).multiplyScalar(hemi.intensity * .35 + .12); } catch (e) {}
  try { if (typeof AFOG !== 'undefined') AFOG.k = 1.7 - 1.45 * NATU.uDay.value; } catch (e) {} }
const _nvSd = new THREE.Vector3();
// TREES: 12m's hero tree where a big area is held (its own seed event + shafts), staged here the way 12m natTick stages its spots
function nvmTrees(dt) { for (const r of NVM.regions) { r.held = (NVM.held.get(r.key) || 0); }
  for (const R of NVM.blocks || []) { const h = R.f >= .85 ? (NVM.held.get(R.key) || 0) + dt : 0; NVM.held.set(R.key, h);
    if (h >= 6 && NVM.trees.length < NVM.treeMax && !NVM.trees.some(T => Math.hypot(T.x - R.x, T.z - R.z) < 40)) { try { const T = natSpot(R.x + rand(-4, 4), R.z + rand(-4, 4)); const i = NAT.trees.indexOf(T); if (i >= 0) NAT.trees.splice(i, 1); T.key = R.key; NVM.trees.push(T); natSndGrow(); } catch (e) { NVM.err = 'tree: ' + e.message; } } }
  for (let i = NVM.trees.length - 1; i >= 0; i--) { const T = NVM.trees[i], R = (NVM.blocks || []).find(b => b.key === T.key); if (R && R.f < .4) { natDrop(T); NVM.trees.splice(i, 1); } } }
function nvmTreeStep(T, dt) { T.t += dt; const k = T.t / NAT.grow, U = T.U, e3 = v => { v = Math.min(1, Math.max(0, v)); return 1 - Math.pow(1 - v, 3); };
  U.uPulse.value = T.t < 3 ? T.t : -1; U.uRoot.value = (T.R * 1.7 + 2) * e3(k * 1.6); U.uR.value = T.R * e3((k - .08) * 1.25); U.uG.value = Math.max(0, (k - .1) * 1.35); U.uWat.value = e3((k - .3) * 2.2); U.uF.value = (T.R + 2) * e3((k - .28) * 1.4);
  const rk = e3((k - .62) / .35); U.uRay.value = rk; T.shafts.visible = T.motes.visible = rk > .01; T.shafts.material.uniforms.uK.value = rk; T.drips.visible = rk > .3; T.drips.material.uniforms.uK.value = e3((k - .8) * 2.5);
  if (rk > .3 && !T.chimed) { T.chimed = true; try { natSndChime(); } catch (e) {} } }
function nvmSky() { const N = TER.N, O = TER.own, natT = NVM.sideOf.indexOf(1) + 1; let n = 0, m = 0;
  for (let q = 0; q < N * TER.NR; q++) { const o = O[q * 4]; if (!o) continue; if (o === natT) n++; else m++; }
  NVM.share = n + m ? n / (n + m) : .5; NVM.day = Math.max(0, Math.min(1, (NVM.share - .3) / .55)); NVM.counts = [n, m];
  // the 32 m blocks of the ground: nature's fraction of each
  const B = 8, R = []; for (let bj = 0; bj < N / B; bj++) for (let bi = 0; bi < N / B; bi++) { let on = 0, nn = 0; for (let j = bj * B; j < bj * B + B; j++) for (let i = bi * B; i < bi * B + B; i++) { if (!terOnBoard(i, j)) continue; on++; if (O[(j * N + i) * 4] === natT) nn++; }
    if (on > 8) R.push({ x: terTileX(bi * B + B / 2 - .5) + TER.tile / 2, z: terTileZ(bj * B + B / 2 - .5) + TER.tile / 2, f: nn / on }); }
  for (const r of R) r.key = Math.round(r.x) + ',' + Math.round(r.z); NVM.blocks = R.slice(); R.sort((a, b) => b.f - a.f); const pick = []; for (const sep of [44, 0]) for (const r of R) { if (pick.length >= 8 || r.f <= .3 || pick.includes(r)) continue; if (pick.every(o => Math.hypot(o.x - r.x, o.z - r.z) >= sep)) pick.push(r); }   /* spread out: the strongest blocks, ~44 m apart first */
  NVM.regions = pick;
  const k = f => Math.max(0, Math.min(1, (f - .3) / .45));
  for (let i = 0; i < 8; i++) { const r = NVM.regions[i]; NATU.uHole.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 15 + 10 * r.f : 0, r ? k(r.f) : 0); }
  try { if (WXU.uClr) { for (let i = 0; i < 4; i++) { const r = NVM.regions[i]; WXU.uClr.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 16 : 0, r ? k(r.f) : 0); } WXU.uThin.value = 1 - .8 * NVM.day; } } catch (e) {}
  try { if (KL.afu && KL.afu.uAfClr) for (let i = 0; i < 4; i++) { const r = NVM.regions[i]; KL.afu.uAfClr.value[i].set(r ? r.x : 0, r ? r.z : 0, r ? 24 : 0, r ? k(r.f) * .9 : 0); } } catch (e) {}
  if (NVM.shA) { for (let i = 0; i < 6; i++) { const r = NVM.regions[i]; NVM.shA.setXYZW(i, r ? r.x - 8 : 0, r ? r.z - 3 : 0, r ? 9 + 4 * r.f : 0, r ? k(r.f) : 0); } NVM.shA.needsUpdate = true; } }
function nvmStat() { return { on: NVM.on, side: NVM.side, built: NVM.built, tiles: NVM.tiles, counts: NVM.counts, share: +NVM.share.toFixed(2), day: +NATU.uDay.value.toFixed(2), mode: TIME.mode, trees: NVM.trees.length, regions: NVM.regions.map(r => [Math.round(r.x), Math.round(r.z), +r.f.toFixed(2)]), err: NVM.err }; }
setTimeout(() => { if (window.JAX) window.JAX.nvm = { NVM, NVMS, stat: nvmStat, sky: nvmSky, tree: () => { for (const R of NVM.regions.slice(0, NVM.treeMax)) NVM.held.set(R.key, 99); }, grown: () => { if (!NVM.tex) return; const D = NVM.tex.image.data, L = NVM.last; for (let q = 0; q < L.length; q++) { const o = TER.own[q * 4], sd = o ? NVM.sideOf[o - 1] || 0 : 0; L[q] = o; NVM.wN[q] = sd === 1 ? 1 : 0; NVM.wM[q] = sd === 2 ? 1 : 0; NVM.fr[q] = 0; D[q * 4] = NVM.wN[q] * 255; D[q * 4 + 1] = NVM.wM[q] * 255; D[q * 4 + 2] = 0; } NVM.act.clear(); NVM.tex.needsUpdate = true; } };
  if (NVM.on && typeof perfStep === 'function') try { perfStep('NATURE vs MACHINE: TREES (max)', () => NVM.treeMax, v => { NVM.treeMax = v; try { localStorage.setItem('jax.nvmtrees', v); } catch (e) {} }, 1, 0, 4, v => String(v), 'MISC'); } catch (e) {}
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'TERRITORY SIDES (you): ' + NVM.side + (NVM.side === 'OFF' ? ' (4 teams)' : ' vs ' + (NVM.side === 'NATURE' ? 'MACHINE' : 'NATURE') + ' (1 v 1)') + ' -- next load'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NVM.side = { OFF: 'NATURE', NATURE: 'MACHINE', MACHINE: 'OFF' }[NVM.side]; try { localStorage.setItem('jax.nvm', NVM.side); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
