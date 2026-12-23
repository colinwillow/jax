// ================================================================ THE SURFACE KIT (Colin, Dec 22: the good effects are ACCENTS he can use anywhere, not only on the lap)
//   Piece 1: WATER + PUDDLES YOU INTERACT WITH. No pass, no texture beyond two small shared tables, nothing drawn until someone asks for water. The lap (12z_roads) is the first user.
//
//   rippleAt(x, z, strength)      a ripple in any water there: 0..1 (a step .3, a landing .9, a wheel .4 - 1). Safe to call anywhere: dry ground ignores it.
//                                 Her footsteps, landings + skates, and shots already call it. Vehicles: the lap does its own; elsewhere call it per wheel.
//   waterPool({ ... })            a body of water on a flat floor, any outline:
//        outline: [[x, z], ...]   (or x, z, w, d for a box)    y: the water's height    preset: 'pond' | 'channel' | 'puddle' | 'gutter'
//        over the preset: depth (m), slope, edge (how far the shape wanders, m), clear (0 - 1), shallow / mid / deep / bed (colours), rough, wave, foam, reflect, env (how strong the sky's reflection), parent
//        returns the mesh (1 draw, 2 tris; .userData.pool.dispose() takes it away). It reflects the scene's environment map; give reflect: { tMir, mirMat } for a planar mirror
//        (a render target + the world -> its uv matrix), as the lap does.
//   srfRain(0..1)                 drops ring on every water surface.
//   For a material of your own: SRF.glsl (put it after <common>, or straight into a ShaderMaterial; SRF.src({ low: true }) is the cheap version; every name starts with srf) + SRF.U (the uniforms):   float srfPud(vec2 xz)  the puddle height field, over SRF.U.srfLv = under water (JS: srfWet(x, z));
//        vec3 srfBend(vec2 xz)    xy = how far to bend the reflection lookup / the normal here, z = the crest's light: the resting drift + rain + every live ripple.
//   His rule: a ripple is only ever a BENT REFLECTION, never a ring drawn on the floor.   Perf LOOK: WATER RIPPLES (jax.srfrip).   JAX.srf
const SRF = { n: 256, a: null, NR: 12, h: 0, wet: [], pools: [], stats: { ripples: 0 }, on: (() => { try { return localStorage.getItem('jax.srfrip') !== 'OFF'; } catch (e) { return true; } })(),
  U: { srfTN: { value: null }, srfTW: { value: null }, srfLv: { value: .5 }, srfT: { value: 0 }, srfRn: { value: 0 }, srfOn: { value: 0 }, srfHT: { value: null }, srfHB: { value: new THREE.Vector4(0, 0, 1, 0) }, /* the moving field, 12zk_water: h, its slope x + z, foam; its corner, 1 / its size, on */ srfRip: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) } } };
/* the shader source. SRF.glsl = the full one. SRF.src({ low: true }) = the CHEAP one, same names + uniforms: one drift layer (not two), one layer of rain rings, 6 ripples: set SRF.lowUsed = true while a low material is on screen, so all new ripples land in those 6 slots */
SRF.src = ({ low = false } = {}) => `
  uniform sampler2D srfTN, srfTW, srfHT; uniform vec4 srfHB; uniform float srfLv, srfT, srfRn, srfOn; uniform vec4 srfRip[12];
  vec4 srfField(vec2 p) { if (srfHB.w < .5) return vec4(0.); vec2 u = (p - srfHB.xy) * srfHB.z, e = min(u, 1. - u); return min(e.x, e.y) <= 0. ? vec4(0.) : textureLod(srfHT, u, 0.); }
  float srfPud(vec2 p) { return texture2D(srfTN, p / 132.).r * .93 + texture2D(srfTN, p.yx / 43. + .37).r * .07; }
  vec3 srfBend(vec2 p) { vec2 d = (texture2D(srfTW, p / 5. + srfT * vec2(.031, .024)).rg${low ? ' - .5) * .07' : ' + texture2D(srfTW, p.yx / 1.9 - srfT * vec2(.05, .037)).rg * .6 - .8) * .055'}; float cr = 0.;   /* at rest: two drifting layers */
    if (srfRn > 0.) for (int k = 0; k < ${low ? 1 : 2}; k++) { vec2 g = p * (k == 0 ? 1.6 : 2.7) + float(k) * 7.3, c = floor(g); vec4 h = texelFetch(srfTN, ivec2(mod(c, 256.)), 0); float t = fract(srfT * .9 + h.a), l0 = floor(srfT * .9 + h.a); vec4 h2 = texelFetch(srfTN, ivec2(mod(c + l0 * vec2(13., 29.), 256.)), 0);
        if (h2.a < srfRn) { vec2 v = g - c - .25 - .5 * h2.ag; float l = length(v), f = t * .5, w = sin((l - f) * 46.) * exp(-pow((l - f) / .07, 2.)) * (1. - t); d += v / max(l, .02) * w * .09; cr += w * .4; } }
    if (srfOn > .5) for (int i = 0; i < ${low ? 6 : 12}; i++) { vec4 q = srfRip[i]; float ag = srfT - q.z; if (ag < 0. || ag > 3.2) continue; vec2 v = p - q.xy; float l = length(v), f = ag * 2.3; if (l > f + 1.6) continue;   /* a ripple: a packet of waves running outward, fading */
      float w = sin((l - f) * 9.5) * q.w * exp(-ag * 1.25) * exp(-pow((l - f) / (.38 + ag * .45), 2.)); d += v / max(l, .08) * w * .11; cr += w; }
    vec4 fl = srfField(p); d += clamp(fl.yz, -1.2, 1.2) * .34; cr += clamp(fl.x * 3.5, -.5, .7) + fl.w * .9;
    return vec3(d, cr); }
`;
SRF.glsl = SRF.src();
/* THE TABLES (once, on first use): srfTN 256 half-float, tiling:  R the puddle height field   G aggregate   B distance to the nearest crack (cells)   A white noise.   srfTW 128: the slope of a sum of sines + soft noise */
function srfTables() { if (SRF.a) return; const n = SRF.n, F = new Float32Array(n * n * 4); let sd = 4242; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const oct = (c, amp, ch) => { const L = new Float32Array(c * c).map(rn), st = c / n; for (let y = 0; y < n; y++) { const fy = y * st, j = Math.floor(fy), v = fy - j, sv = v * v * v * (v * (v * 6 - 15) + 10), j1 = (j + 1) % c;
    for (let x = 0; x < n; x++) { const fx = x * st, i = Math.floor(fx), u = fx - i, su = u * u * u * (u * (u * 6 - 15) + 10), i1 = (i + 1) % c, a = L[j * c + i], b = L[j * c + i1], d = L[j1 * c + i], e = L[j1 * c + i1]; F[(y * n + x) * 4 + ch] += amp * (a + (b - a) * su + (d - a) * sv + (a - b - d + e) * su * sv); } } };
  oct(6, .6, 0); oct(11, .32, 0); oct(23, .08, 0);   /* (few + soft octaves: his puddles have smooth, organic outlines) */ oct(128, .5, 1); oct(64, .25, 1);
  const c = 7, S = Array.from({ length: c * c }, () => [rn(), rn()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = (y * n + x) * 4, wx = (F[q] - .5) * .9, wz = (F[(((y + 90) % n) * n + x) * 4] - .5) * .9, px = x / n * c + wx, pz = y / n * c + wz, ci = Math.floor(px), cj = Math.floor(pz); let a = 9, b = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const o = S[((cj + dj + c * 2) % c) * c + (ci + di + c * 2) % c], d = Math.hypot(ci + di + o[0] - px, cj + dj + o[1] - pz); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    F[q + 1] += .25 * rn(); F[q + 2] = b - a; F[q + 3] = rn(); }
  SRF.a = F; const H = new Uint16Array(F.length); for (let q = 0; q < F.length; q++) H[q] = THREE.DataUtils.toHalfFloat(F[q]);
  const mk = (d, m, ty) => { const t = new THREE.DataTexture(d, m, m, THREE.RGBAFormat, ty); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  SRF.U.srfTN.value = mk(H, n, THREE.HalfFloatType);
  const m = 128, W = new Uint8Array(m * m * 4), K = []; for (let q = 0; q < 14; q++) { const a = rn() * 6.283, f = 2 + Math.floor(rn() * 9); K.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), rn() * 6.283, 1 / (2 + f)]); }
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { let gx = 0, gz = 0; for (const [a, b, ph, am] of K) { const v = Math.cos((x * a + y * b) / m * 6.28319 + ph) * am; gx += v * a; gz += v * b; } const q = (y * m + x) * 4; W[q] = Math.max(0, Math.min(255, 128 + gx * 26)); W[q + 1] = Math.max(0, Math.min(255, 128 + gz * 26)); W[q + 2] = F[((y * 2) * n + x * 2) * 4] * 255; W[q + 3] = 255; }
  SRF.U.srfTW.value = mk(W, m, THREE.UnsignedByteType);
  const Q = []; for (let q = 0; q < 6000; q++) Q.push(srfPud(rn() * 900, rn() * 900)); Q.sort((a, b) => a - b); SRF.U.srfLv.value = Q[Math.floor(Q.length * .72)]; }   /* the LEVEL: 28 % of the ground under it */
function srfTabR(u, v) { const n = SRF.n, F = SRF.a, x = (u - Math.floor(u)) * n - .5, y = (v - Math.floor(v)) * n - .5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, I = (i + n) % n, J = (j + n) % n, I1 = (I + 1) % n, J1 = (J + 1) % n;   /* the GPU's own bilinear fetch */
  return (F[(J * n + I) * 4] * (1 - a) + F[(J * n + I1) * 4] * a) * (1 - b) + (F[(J1 * n + I) * 4] * (1 - a) + F[(J1 * n + I1) * 4] * a) * b; }
function srfPud(x, z) { return srfTabR(x / 132, z / 132) * .93 + srfTabR(z / 43 + .37, x / 43 + .37) * .07; }   /* = the shader's srfPud */
function srfWet(x, z) { srfTables(); return Math.max(0, Math.min(1, (srfPud(x, z) - SRF.U.srfLv.value) / .008 + .5)); }

// ---- RIPPLES: a ring buffer of 12 (x, z, born, strength). A zone with water adds a test to SRF.wet ((x, z, y) => true over water), so steps on dry ground never use up the pool (y may be missing or 0 = 'any height': a zone off height 0 must accept that)
const srfNow = () => (performance.now() / 1000) % 4096;
function srfOnWater(x, z, y = 0) { for (const f of SRF.wet) try { if (f(x, z, y)) return true; } catch (e) {} return false; }
function rippleAt(x, z, strength = .5, sure = false) { if (!SRF.on || (!sure && !srfOnWater(x, z))) return false; SRF.U.srfRip.value[SRF.h = (SRF.h + 1) % (SRF.lowUsed ? 6 : SRF.NR)].set(x, z, srfNow(), Math.max(0, Math.min(1.2, strength))); SRF.stats.ripples++; SRF.live = performance.now(); SRF.U.srfOn.value = 1; return true; }
function srfRain(k) { SRF.U.srfRn.value = Math.max(0, Math.min(1, k)); }

// ---- WATER POOLS
const SRFP = { pond: { depth: 2.2, slope: .55, edge: .5, clear: .35, shallow: 0x3f8f84, mid: 0x1f6e70, deep: 0x0c3a46, bed: 0x6d5c42, rough: .06, wave: 1, foam: .8 }, channel: { depth: 1.6, slope: 2.5, edge: .08, clear: .3, shallow: 0x3a7f7c, mid: 0x1c5a62, deep: 0x0b303c, bed: 0x5a5650, rough: .06, wave: .8, foam: .35 },
  puddle: { depth: .09, slope: .06, edge: .45, clear: .92, shallow: 0x2a2c30, mid: 0x1c1e22, deep: 0x14161a, bed: 0x202226, rough: .03, wave: .1, foam: 0 }, gutter: { depth: .12, slope: .4, edge: .06, clear: .75, shallow: 0x2c302c, mid: 0x20241f, deep: 0x161a17, bed: 0x24241f, rough: .08, wave: .35, foam: 0 } };
function waterPool(o) { srfTables(); const p = { ...SRFP[o.preset || 'pond'], ...o }, L = o.outline || [[o.x - o.w / 2, o.z - o.d / 2], [o.x + o.w / 2, o.z - o.d / 2], [o.x + o.w / 2, o.z + o.d / 2], [o.x - o.w / 2, o.z + o.d / 2]], m = p.edge * 2 + .3;
  const x0 = Math.min(...L.map(q => q[0])) - m, x1 = Math.max(...L.map(q => q[0])) + m, z0 = Math.min(...L.map(q => q[1])) - m, z1 = Math.max(...L.map(q => q[1])) + m, N = 64, D = new Float32Array(N * N);
  const sdf = (x, z) => { let d = 1e9, s = 1; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [ax, az] = L[i], [bx, bz] = L[j], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az, t = Math.max(0, Math.min(1, (wx * ex + wz * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(wx - ex * t, wz - ez * t)); if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) s = -s; } return s < 0 ? d : -d; };   /* + inside */
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) D[k * N + j] = sdf(x0 + (x1 - x0) * (j + .5) / N, z0 + (z1 - z0) * (k + .5) / N);
  const H = new Uint16Array(N * N); for (let q = 0; q < D.length; q++) H[q] = THREE.DataUtils.toHalfFloat(D[q]); const t = new THREE.DataTexture(H, N, N, THREE.RedFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const col = h => ({ value: new THREE.Color(h) }), U = { ...SRF.U, tSd: { value: t }, uBx: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) }, uPs: { value: new THREE.Vector4(p.slope, p.depth, p.edge, p.clear) }, uPw: { value: new THREE.Vector3(p.wave, p.foam, p.rough) }, uShal: col(p.shallow), uMid: col(p.mid), uDeep: col(p.deep), uBed: col(p.bed), tMir: p.reflect ? p.reflect.tMir : { value: null }, mirMat: p.reflect ? p.reflect.mirMat : { value: new THREE.Matrix4() } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: p.rough, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: p.env ?? 3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MIR = p.reflect ? 1 : 0; mat.name = 'surface kit water';
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvSw = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SRF.glsl + 'uniform sampler2D tSd, tMir; uniform mat4 mirMat; uniform vec4 uBx, uPs; uniform vec3 uPw, uShal, uMid, uDeep, uBed; varying vec3 vSw;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float nz = texture2D(srfTN, vSw.xz / 7.).r, sd = texture2D(tSd, (vSw.xz - uBx.xy) / uBx.zw).r + (nz - .5) * 2.6 * uPs.z, aw = fwidth(sd) + .004;   /* the outline wanders: never a ruler's edge */
        float cov = smoothstep(-aw, aw, sd), rim = smoothstep(-.1 - uPs.z * .25, 0., sd) * (1. - cov), dp = clamp(sd * uPs.x, 0., uPs.y), q = dp / uPs.y; if (cov + rim < .004) discard;
        vec3 bend = srfBend(vSw.xz), w = mix(uShal, uMid, smoothstep(.1, .5, q)); w = mix(w, uDeep, smoothstep(.45, 1., q)); w = mix(uBed, w, smoothstep(0., .22, q));
        float sw = sd - .07 - .05 * sin(srfT * .7 + nz * 14.), foam = smoothstep(.07, 0., abs(sw)) * uPw.y; diffuseColor.rgb = mix(w, vec3(.8, .84, .82), foam) * cov;
        diffuseColor.a = max(cov * mix(1., .6 + .4 * smoothstep(0., .4, q), uPs.w), rim * .4);   /* clear shallows show the floor; round them the soaked, darker rim */`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.55, mix(uPw.z, .7, foam), cov);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec2 wv = (texture2D(srfTW, vSw.xz / 9. + srfT * vec2(.021, .013)).rg + texture2D(srfTW, vSw.zx / 3.7 - srfT * vec2(.03, .017)).rg - 1.) * .22 * uPw.x + bend.xy * 1.6; normal = normalize(normal + (viewMatrix * vec4(wv.x, 0., wv.y, 0.)).xyz * cov);')
      .replace('#include <opaque_fragment>', `float ndv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), fr = .04 + .8 * pow(1. - ndv, 3.);
        ${MIR ? 'vec4 mq = mirMat * vec4(vSw, 1.); vec3 mr = texture2D(tMir, mq.xy / mq.w + bend.xy * .5).rgb; outgoingLight = mix(outgoingLight, mr, clamp(fr * 1.3, 0., 1.) * cov * (1. - foam));' : ''}
        outgoingLight *= 1. + bend.z * .35 * cov; diffuseColor.a = mix(diffuseColor.a, 1., fr * cov);
        #include <opaque_fragment>`); };
  mat.customProgramCacheKey = () => 'srfwater' + MIR;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); const me = new THREE.Mesh(g, mat); me.position.set((x0 + x1) / 2, (o.y || 0) + .012, (z0 + z1) / 2); me.receiveShadow = true; me.renderOrder = 1; me.name = 'water ' + (o.preset || 'pond'); me.userData.noLook = true; (o.parent || scene).add(me);
  const y = o.y || 0, wet = (x, z, py) => x > x0 && x < x1 && z > z0 && z < z1 && (!py || Math.abs(py - y) < 2.5) && sdf(x, z) + (srfTabR(x / 7, z / 7) - .5) * 2.6 * p.edge > 0; SRF.wet.push(wet);
  const P = { mesh: me, wet, y, sdf, dispose() { me.removeFromParent(); g.dispose(); mat.dispose(); t.dispose(); SRF.wet.splice(SRF.wet.indexOf(wet), 1); SRF.pools.splice(SRF.pools.indexOf(P), 1); } }; SRF.pools.push(P); me.userData.pool = P; return me; }

// ---- WHO MAKES RIPPLES: her steps + landings (05 sfxStep sees every one), her skates, shots
if (typeof sfxStep === 'function') sfxStep = (f => function (x, y, z, v, land) { try { if (SRF.wet.length && srfOnWater(x, z, y)) { rippleAt(x, z, land ? .95 : .34, true);
    for (let i = 0; i < (land ? 9 : 3); i++) { const a = rand(0, 6.283), r = land ? rand(1, 2.4) : rand(.4, 1); puff(new THREE.Vector3(x, y + .06, z), new THREE.Vector3(Math.sin(a) * r, rand(1.2, land ? 3.4 : 2), Math.cos(a) * r), rand(.25, .5), .06, rand(.1, .22), 0xe8f6ff, 0x9fb4d8, false, .6, 1.4, -8); } } } catch (e) {} return f.apply(this, arguments); })(sfxStep);
if (typeof impactFx === 'function') impactFx = (f => function (p) { try { if (SRF.wet.length && p && srfOnWater(p.x, p.z, p.y)) rippleAt(p.x, p.z, .55, true); } catch (e) {} return f.apply(this, arguments); })(impactFx);
update = (up => function (dt) { const r = up.apply(this, arguments); SRF.U.srfT.value = srfNow(); if (SRF.U.srfOn.value && performance.now() - SRF.live > 3300) SRF.U.srfOn.value = 0;   /* (no live ripple: the shader skips the loop) */
  try { const P = player; if (SRF.wet.length && P && P.sk && P.vel && !selecting) { SRF.skT = (SRF.skT || 0) + dt; const v = Math.hypot(P.vel.x, P.vel.z); if (v > 1.5 && SRF.skT > .14) { SRF.skT = 0; if (srfOnWater(P.pos.x, P.pos.z, P.pos.y)) rippleAt(P.pos.x, P.pos.z, Math.min(.8, .25 + v * .05), true); } } } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.srf = { SRF, SRFP, rippleAt, waterPool, rain: srfRain, onWater: srfOnWater, wet: srfWet }; if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), lb = () => b.textContent = 'WATER RIPPLES: ' + (SRF.on ? 'ON (steps, skates, wheels + shots bend the reflection)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SRF.on = !SRF.on; try { localStorage.setItem('jax.srfrip', SRF.on ? 'ON' : 'OFF'); } catch (er) {} if (!SRF.on) for (const q of SRF.U.srfRip.value) q.z = -99; lb(); }); perfRow('LOOK', b); }, 0);
