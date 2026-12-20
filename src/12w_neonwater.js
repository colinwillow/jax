// ================================================================ NEON WATER (Colin, Dec 20: the future OCEAN for the planet city; a LOOK TEST in its own
// sandbox ?sb=neonwater, DEV PLACES: NEON WATER).
//   ONE MESH, ONE DRAW: a 128 x 128 grid, the inner ~200 m even, the outer rings stretched out to the horizon (1.4 km) so the sea meets the fog with no edge.
//   WAVES in the vertex shader: 4 summed directional waves + a slow swell (no particle sim), fading out far away. The SAME sum in JS (nwH) is her floor.
//   THE STYLES (one shader, a uniform: WATER STYLE in the debug panel MISC, no recompile):
//     NEON GRID  the grid LINES glowing cyan (troughs) -> pink / white (crests) on deep black-blue, a soft horizon fade, no glow balls / discs.
//     REAL       glossy stylised water: a sky fresnel, the sun's glint, FOAM on the crests.
//     MIX        the real water with the grid showing through.
//   IT REACTS: ripple RINGS where she lands, skates (a wake) or shoots it; explosions push a big ring; a hit flickers the grid (a brief GLITCH: the lines
//   jump sideways in bands, cyan / pink split). The rings live in a fixed 8-slot ring buffer (NWR), read in constant-index loops (iPhone shader safety).
//   PLAYABLE: she STANDS and SKATES on the surface, riding the swell (ugFloor -> nwFloor). Wading / swimming is not in this slice.
//   It floats as a stand-in sea 300 m over the city (W1 does the same), so the city's chunks never break the horizon; the fog hides the city below.
var NW_READY = false;
const NW = { sb: /[?&]sb=neonwater\b/.test(location.search), built: false, y: 300, half: 100, far: 1400, n: 128, style: (() => { try { const v = localStorage.getItem('jax.nwstyle'); return v === 'NEON' ? 0 : v === 'MIX' ? 2 : 1; } catch (e) { return 1; } })(),   /* REAL is the default (Colin, on 2381) */
  grid: (() => { try { const v = +localStorage.getItem('jax.nwgrid'); return v === 1 || v === 2 ? v : 0; } catch (e) { return 0; } })(),
  t: 0, err: null, mesh: null, wasG: false, wakeT: 0, log: [] };
const NWAVES = [[.9, .42, .55, 34, .55], [-.35, .94, .32, 21, .8], [.62, -.79, .2, 12.5, 1.15], [-.86, -.5, .12, 7.2, 1.6]];   /* [dirx, dirz, amp m, wavelength m, speed k] */
const NWU = { uT: { value: 0 }, uStyle: { value: NW.style }, uCell: { value: [2.5, 1.25, .6][NW.grid] }, uNight: { value: 0 }, uFogC: { value: new THREE.Color() }, uFogN: { value: 60 }, uFogF: { value: 260 }, uSunD: { value: new THREE.Vector3(.4, .7, .3).normalize() },
  uRp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uGl: { value: 0 }, uGlP: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() } };
const NWR = { i: 0 };
// the WAVE SUM, JS side (her floor) -- the same as the shader's nwWave (the ripples are left out: they are a few cm)
function nwH(x, z, t = NW.t) { const fx = x - NWU.uC.value.x, fz = z - NWU.uC.value.y, dk = Math.max(0, 1 - Math.hypot(fx, fz) / 600); let h = Math.sin(t * .18 + x * .012) * .35;   /* the slow swell */
  for (const [dx, dz, a, L, s] of NWAVES) { const k = 6.2832 / L, ph = (dx * x + dz * z) * k - t * Math.sqrt(9.8 * k) * s * .55; h += a * Math.sin(ph + Math.sin(ph) * .35); }   /* a little sharpened crest */
  return h * dk; }
const NWGLSL = `uniform float uT, uStyle, uCell, uNight, uFogN, uFogF, uGl; uniform vec3 uFogC, uSunD; uniform vec4 uRp[8]; uniform vec2 uGlP, uC;
  float nwWave(vec2 p) { float dk = max(0., 1. - length(p - uC) / 600.), h = sin(uT * .18 + p.x * .012) * .35; vec2 D; float k, ph;
    ${NWAVES.map(([dx, dz, a, L, s]) => `D = vec2(${dx.toFixed(3)}, ${dz.toFixed(3)}); k = ${(6.2832 / L).toFixed(5)}; ph = dot(D, p) * k - uT * ${(Math.sqrt(9.8 * 6.2832 / L) * s * .55).toFixed(5)}; h += ${a.toFixed(3)} * sin(ph + sin(ph) * .35);`).join('\n    ')}
    return h * dk; }
  float nwRing(vec2 p) { float r = 0.; for (int i = 0; i < 8; i++) { vec4 R = uRp[i]; float age = uT - R.z; if (age < 0. || age > 4.) continue; float d = length(p - R.xy), f = d - age * (5. + R.w * 2.5);
      r += R.w * exp(-f * f * .35) * exp(-age * 1.1) * sin(f * 2.2) * .5; } return r; }   /* constant-index loop: iPhone-safe */
  float nwRingG(vec2 p) { float r = 0.; for (int i = 0; i < 8; i++) { vec4 R = uRp[i]; float age = uT - R.z; if (age < 0. || age > 4.) continue; float d = length(p - R.xy), f = d - age * (5. + R.w * 2.5);
      r += min(R.w, 2.5) * exp(-f * f * .5) * exp(-age * .9); } return r; }`;
function nwGeo() { const N = NW.n, P = new Float32Array((N + 1) * (N + 1) * 3), idx = []; const map = u => { const a = Math.abs(u), s = Math.sign(u); return s * (a < .8 ? a / .8 * NW.half : NW.half + Math.pow((a - .8) / .2, 2.2) * (NW.far - NW.half)); };   /* even inside +-100 m, stretched to the horizon */
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / N * 2 - 1; P.set([map(u), 0, map(v)], (j * (N + 1) + i) * 3); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), NW.far * 1.5); return g; }
function nwMat() { return new THREE.ShaderMaterial({ uniforms: NWU, toneMapped: false, fog: false,
  vertexShader: NWGLSL + `
    varying vec3 vW, vN; varying float vH, vR;
    void main() { vec4 w = modelMatrix * vec4(position, 1.); vec2 p = w.xz; float h = nwWave(p) + nwRing(p), e = .6, hx = nwWave(p + vec2(e, 0.)) - nwWave(p - vec2(e, 0.)), hz = nwWave(p + vec2(0., e)) - nwWave(p - vec2(0., e));
      w.y += h; vH = h; vR = nwRingG(p); vN = normalize(vec3(-hx / (2. * e), 1., -hz / (2. * e))); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: NWGLSL + `
    varying vec3 vW, vN; varying float vH, vR;
    float gline(vec2 q, float w) { vec2 f = abs(fract(q - .5) - .5), fw = fwidth(q) + 1e-4; vec2 l = 1. - smoothstep(fw * (w - .5), fw * (w + .7), f); return max(l.x, l.y) * clamp(1.4 - max(fw.x, fw.y) * 3., 0., 1.); }   /* AA lines, thinned out where they get dense far away */
    void main() { vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float dist = length(cameraPosition - vW), fog = smoothstep(uFogN, uFogF, dist), crest = smoothstep(-.3, .75, vH);
      vec2 g = vW.xz / uCell; float dn = uCell / 2.5, lw = mix(.7, 1.1, dn);   /* GRID DENSITY: denser = thinner + dimmer lines (they fade out sooner far away: fwidth grows) */ float gl = uGl * exp(-length(vW.xz - uGlP) * .025); if (gl > .01) { float band = floor(vW.z * .7 + uT * 40.); g.x += (fract(sin(band * 12.9898) * 43758.5) - .5) * gl * .9; }   /* the GLITCH: bands jump sideways */
      float L = gline(g, lw) * mix(.7, 1., dn), L2 = gline(g / 4., lw + .3);
      vec3 deep = mix(vec3(.02, .05, .12), vec3(.006, .012, .04), uNight), cy = vec3(.15, 1.25, 1.5), pk = vec3(1.5, .3, 1.05);
      vec3 neon = deep + deep * pow(1. - max(dot(N, V), 0.), 3.) * 2.;
      vec3 lc = mix(cy, mix(pk, vec3(1.6, 1.3, 1.6), smoothstep(.7, 1., crest)), smoothstep(.35, .9, crest)); float lk = mix(.55, 1., uNight) * (.45 + .9 * crest) + vR * 1.4;
      neon += lc * (L * .9 + L2 * .5) * lk; if (gl > .01) neon += vec3(1.2, .2, .9) * gline(g + vec2(.08 * gl, 0.), 1.) * gl * .8 - cy * L * gl * .25;   /* the colour split */
      neon += mix(cy, pk, .5) * vR * .18;
      // REAL: a sky fresnel, the sun's glint, foam on the crests
      vec3 sky = mix(vec3(.45, .62, .85), vec3(.08, .1, .22), uNight), wa = mix(vec3(.03, .2, .3), vec3(.01, .04, .09), uNight); float fr = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.);
      vec3 R = reflect(-V, N); float sp = pow(max(dot(R, normalize(uSunD)), 0.), 120.) * mix(3., .8, uNight);
      vec3 real = mix(wa * (.35 + .65 * smoothstep(-.6, .9, vH)) * (.6 + .4 * max(dot(N, normalize(uSunD)), 0.)), sky, fr) + vec3(1., .95, .85) * sp; float fn = sin(vW.x * 1.7 + uT * .6) * sin(vW.z * 1.3 - uT * .4) * .5 + sin(vW.x * 4.1 - vW.z * 3.3) * .25;   /* a smooth streaky foam noise */
      float foam = smoothstep(.95, 1.25, vH + fn * .35) * smoothstep(-.2, .5, fn) + smoothstep(.4, 1., vR) * .3; real = mix(real, vec3(.92, .97, 1.) * mix(1., .45, uNight), clamp(foam, 0., 1.) * .85);
      vec2 gm = vW.xz / 1.25; float Lm = gline(gm, .75) * .8 + gline(gm / 4., 1.) * .4;   /* MIX: its own dense 1.25 m grid, faint, under the real water */
      vec3 c = uStyle < .5 ? neon : uStyle < 1.5 ? real : real * .92 + lc * Lm * lk * .32 + mix(cy, pk, .5) * vR * .12;
      c = mix(c, uFogC, fog); gl_FragColor = vec4(c, 1.); }` }); }
function nwBuild() { NW.built = true; try { ENEMY.on = false; enemyHide(); } catch (e) {} const m = NW.mesh = new THREE.Mesh(nwGeo(), nwMat()); m.position.set(0, NW.y, -300); m.frustumCulled = false; m.name = 'neon water'; scene.add(m);
  NWU.uC.value.set(0, -300); nwHome(); NW_READY = true; }
function nwHome() { const P = player; P.pos.set(0, NW.y + nwH(0, -300) + .2, -300); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); camYaw = P.yaw = Math.PI; }
function nwNear(x, z) { return NW_READY && Math.hypot(x - NWU.uC.value.x, z - NWU.uC.value.y) < 240; }   /* reactions: only on the sea she can see */
function nwIn(x, z) { return NW_READY && NW.mesh && Math.abs(x) < NW.far && Math.abs(z + 300) < NW.far; }
function nwFloor(x, z, y) { if (!nwIn(x, z) || y < NW.y - 6) return null; return NW.y + nwH(x, z); }
// a RIPPLE (x, z, strength): the next slot of the ring buffer
function nwRipple(x, z, k = 1) { const R = NWU.uRp.value[NWR.i]; NWR.i = (NWR.i + 1) % 8; R.set(x, z, NW.t, k); NW.log.push([+x.toFixed(1), +z.toFixed(1), +k.toFixed(2)]); if (NW.log.length > 20) NW.log.shift(); }
function nwGlitch(x, z, k = 1) { NWU.uGl.value = Math.min(1.5, NWU.uGl.value + k); NWU.uGlP.value.set(x, z); }
function nwTick(dt) { if (!NW.built) return; const P = player; NW.t += dt; NWU.uT.value = NW.t; NWU.uNight.value = MTNU.uNight.value; NWU.uGl.value = Math.max(0, NWU.uGl.value - dt * 2.4);
  scene.fog.near = Math.max(30, Math.min(scene.fog.near, 70)); scene.fog.far = Math.min(Math.max(scene.fog.far, 200), 260); NWU.uFogC.value.copy(scene.fog.color); NWU.uFogN.value = scene.fog.near; NWU.uFogF.value = scene.fog.far;
  try { NWU.uSunD.value.copy(sun.position).sub(sun.target.position).normalize(); } catch (e) {}
  const on = nwIn(P.pos.x, P.pos.z) && Math.abs(P.pos.y - (NW.y + nwH(P.pos.x, P.pos.z))) < .6;
  if (on && P.grounded && !NW.wasG) { const k = Math.min(2.5, .5 + Math.abs(NW.vy || 0) * .12); nwRipple(P.pos.x, P.pos.z, k); if (k > 1.2) nwGlitch(P.pos.x, P.pos.z, .35); }   /* she LANDS */
  if (on && P.grounded && Math.hypot(P.vel.x, P.vel.z) > 3 && (NW.wakeT -= dt) <= 0) { NW.wakeT = .28; nwRipple(P.pos.x, P.pos.z, .35); }   /* she SKATES: a wake */
  NW.wasG = !!P.grounded && on; NW.vy = P.vel.y;
  if (P.pos.y < NW.y - 30) nwHome(); }
// SHOTS: the bullet's line meets the sea -> a ring + a flicker there
if (typeof fireBullet === 'function') fireBullet = (fb => function (from, dir) { try { if (NW_READY && from && dir && dir.y < -.01) { const t = (NW.y - from.y) / dir.y; if (t > 0 && t < 160) { const x = from.x + dir.x * t, z = from.z + dir.z * t; if (nwNear(x, z)) { nwRipple(x, z, .6); nwGlitch(x, z, .5); } } } } catch (e) {} return fb.apply(this, arguments); })(fireBullet);
// EXPLOSIONS near the surface: a big ring + a big flicker
if (typeof explode === 'function') explode = (ex => function (p, R = 2.3) { try { if (NW_READY && p && nwNear(p.x, p.z) && Math.abs(p.y - NW.y) < R + 3) { nwRipple(p.x, p.z, 2.2 + R * .3); nwGlitch(p.x, p.z, 1.2); } } catch (e) {} return ex.apply(this, arguments); })(explode);
// her FLOOR: the sea's surface (she stands + skates on it)
if (typeof ugFloor === 'function') ugFloor = (uf => function (x, z, y) { if (NW_READY) { const f = nwFloor(x, z, y); if (f !== null) return f; } return uf.apply(this, arguments); })(ugFloor);
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (NW.sb && !NW.built && model && !selecting) nwBuild(); if (!selecting) nwTick(Math.min(dt, .1)); } catch (e) { NW.err = String(e && e.message || e); } return r; })(update);
setTimeout(() => { if (!NW.sb) return; try { perfStep('WATER STYLE (0 neon grid / 1 real / 2 mix)', () => NWU.uStyle.value, v => { NWU.uStyle.value = v; try { localStorage.setItem('jax.nwstyle', ['NEON', 'REAL', 'MIX'][v]); } catch (e) {} }, 1, 0, 2, v => ['NEON GRID', 'REAL', 'MIX'][v], 'MISC'); perfStep('WATER GRID DENSITY (0 2.5 m / 1 1.25 m / 2 0.6 m)', () => NW.grid, v => { NW.grid = v; NWU.uCell.value = [2.5, 1.25, .6][v]; try { localStorage.setItem('jax.nwgrid', v); } catch (e) {} }, 1, 0, 2, v => ['2.5 M', '1.25 M', '0.6 M'][v], 'MISC'); } catch (e) {}
  if (window.JAX) window.JAX.nw = { NW, NWU, ripple: nwRipple, glitch: nwGlitch, h: nwH, style: v => { NWU.uStyle.value = v; }, grid: v => { NW.grid = v; NWU.uCell.value = [2.5, 1.25, .6][v]; }, home: nwHome, boom: (x, z) => explode(new THREE.Vector3(x, NW.y + .5, z), 3, 1) }; }, 0);
