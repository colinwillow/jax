// ================================================================ WEATHER (build 535, his: "can we put in rain and different weather effects --
// some rain, or lightning... on a switch"). Perf panel LOOK: WEATHER CLEAR / RAIN / STORM (jax.weather), default CLEAR. OFF = nothing drawn, nothing ticked.
//  * RAIN: streaks in a box that rides the camera (world-stable: each drop wraps through the box, so walking doesn't drag the rain), slanted by the
//    wind; one instanced draw, the GPU animates it. Lit like the city: pale by day, faint CYAN / MAGENTA neon at night. Plus SPLASH ticks on the floor
//    round her (one more draw). The ground + street asphalt go WET (roughness down toward a slick, a touch darker: the env + neon reflect more; no new
//    samplers, WETU.uWet in 01_world), and the fog pulls in (WX.fogK, 00_core selLights).
//  * STORM: heavier, windier rain, a darker sky (WX.dark), and LIGHTNING every 6-20 s: a flicker of sky + fog light (WX.flash, 00_core timeTick), the
//    clouds (504) flash from inside, a jagged glowing BOLT far out in the backdrop (drawn only while it lives), then a low rumble ~1-3 s later.
// Works in DAY / EVENING / NIGHT / DREAM (it reads TIME.f for the neon). Budget: 2 draws (3 during a bolt), all vertex math, small fragments.
// (Dec 18) RAIN LOOK OFF / SUBTLE / HEAVY + the drops as real falling columns along the local UP, landing where the splashes are, stopped by roofs: see WXR below.
const WXC = { mode: (() => { try { const v = localStorage.getItem('jax.weather'); return ['CLEAR', 'RAIN', 'STORM'].includes(v) ? v : 'CLEAR'; } catch (e) { return 'CLEAR'; } })(),
  box: new THREE.Vector3(34, 22, 34), drops: { RAIN: 1500, STORM: 2600 }, fall: { RAIN: 15, STORM: 21 }, wind: { RAIN: 3, STORM: 8 }, splash: 160,
  fogK: { CLEAR: 1, RAIN: .72, STORM: .58 }, fk: 1, k: 0, wet: 0, storm: 0, windA: .7, next: 4, strike: -1, t: 0 };
const WXS = { life: .6, rate: 170, r: 8, i: 0, acc: 0, ms: 0, roof: 0, ref: [], rides: 0 };
const _wxF = new THREE.Vector3(), _wxP = new THREE.Vector3(), _wxX = new THREE.Vector3(1, 0, 0), _wxZ = new THREE.Vector3(0, 0, 1);
// (build 663, his: "the rain should interact with buildings like it does the ground -- hit and drop splashes on the buildings, the blocks") WHERE A DROP
// LANDS: the TOP of its column, looked down from above the camera (the rain box's top) -- the highest static top / block top / arrival-piece top
// under it -- not the floor at her feet. A column with something solid at the rain's top (a tower, a roof over her) is SHELTERED: no splash.
// A cheap column lookup per splash (the STATIC boxes + a walk down the cell grid), never a raycast; ~170 a second.
// (build 665, his: "when rain hits a platform that's moving... the drops should stay with the platform") wxTop.hit = WHAT it landed on: the STATIC box
// (sky pads, crane tiles... every mover is a live STATIC box moved in place), 'arr' (the arrival piece), or null (ground / a block)
function wxTop(x, z, yTop) { let top = 0, hit = null; wxTop.hit = null;
  for (const b of stNear(x, z, 0)) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) { if (b.max.y <= yTop) { if (b.max.y > top) { top = b.max.y; hit = b; } } else if (b.min.y < yTop) return NaN; }
  if (typeof arrGround === 'function') { const a = arrGround(x, z, yTop); if (a > top) { top = a; hit = 'arr'; } }
  if (stxBare(x, z)) { wxTop.hit = hit; return top; }   /* no block in this column's square: nothing to walk down */
  const j0 = Math.floor(yTop / CELL); if (cellAt(x, (j0 + .5) * CELL, z)) return NaN;
  for (let j = j0 - 1; j >= 0 && (j + 1) * CELL > top; j--) if (cellAt(x, (j + .5) * CELL, z)) return (j + 1) * CELL;
  wxTop.hit = hit; return top; }   /* the splashes' ring buffer */
const WXU = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uB: { value: WXC.box }, uVel: { value: new THREE.Vector3(0, -15, 0) }, uNight: { value: 0 }, uK: { value: 0 },
  uP: { value: new THREE.Vector3() }, uFlash: WETU.uFlash, uSz: { value: new THREE.Vector2(1, 1) },
  uClr: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uThin: { value: 1 } };   /* (12m BACK TO NATURE) uClr: up to 4 round patches (x, z, r, k) with no rain; uThin: the whole rain thinned */
// (build 555, his: "make a slider for the rain size -- smaller, THINNER"): the streaks are half as wide and a bit shorter by default; perf LOOK sliders
// RAIN WIDTH (.3-2x) + RAIN LENGTH (.5-1.5x) scale them (uSz), remembered (jax.rainW / jax.rainL)
{ const g = (k, d, lo, hi) => { try { const v = parseFloat(localStorage.getItem(k)); return v >= lo && v <= hi ? v : d; } catch (e) { return d; } }; WXU.uSz.value.set(g('jax.rainW', 1, .3, 2), g('jax.rainL', 1, .5, 1.5)); }
// ---- (Dec 18, his: "the rain reads as a flat overlay") THE RAIN LOOK: OFF / SUBTLE (default: half the drops, thinner, shorter, see-through) / HEAVY
// (the old density + size). And the drops are now REAL FALLING COLUMNS, not an endless wrap:
//   * each drop i has a seed (aS) -> its fall speed, its period Ti = box height / speed, a phase; every cycle it falls from the box top (WXR.top, along
//     UP) to its column's GROUND, at a column position hashed from (seed, cycle) (a Weyl sequence: the CPU gets the same numbers), wrapped round the
//     camera in the gravity frame (UP = GF.up: on a cube face / a sphere it falls toward the surface she is on), drifting with the wind
//   * GROUND = the RAIN MAP: a 32 x 32 top-down height map (1.06 m cells) round her, filled a few cells a frame from wxTop (the STATIC tops, blocks,
//     the arrival piece) -- so a drop stops ON a roof / an overhang and NOTHING falls under cover; a column capped above the rain = no drops at all.
//     Off the flat world: the plane through her feet. Over HER (a .32 m column): her head / shoulders.
//   * THE SPLASHES are the same drops LANDING: the CPU replays the seeds each frame and, where a drop's impact time passed this frame within WXS.r of
//     her, spawns its ring at that point (the real surface there, wxTop) -- and a small FLECK on her head / shoulders for the ones that hit her.
const WXR = { look: (() => { try { const v = localStorage.getItem('jax.rainLook'); return v === 'OFF' || v === 'HEAVY' ? v : 'SUBTLE'; } catch (e) { return 'SUBTLE'; } })(),
  LOOK: { SUBTLE: { n: .5, w: .55, l: .6, a: .45 }, HEAVY: { n: 1, w: 1, l: 1, a: 1 } }, top: 0, floor: 0, hmN: 32, hmC: 34 / 32, hmX: 0, hmZ: 0, hmI: 0, hmOn: 0, hmFull: 0,
  e1: new THREE.Vector3(1, 0, 0), e2: new THREE.Vector3(0, 0, 1), up: new THREE.Vector3(0, 1, 0), hits: 0, flecks: 0, lands: 0, ms: 0 };
WXR.hm = new Float32Array(WXR.hmN * WXR.hmN); WXR.hmT = new THREE.DataTexture(WXR.hm, WXR.hmN, WXR.hmN, THREE.RedFormat, THREE.FloatType); WXR.hmT.minFilter = WXR.hmT.magFilter = THREE.NearestFilter; WXR.hmT.needsUpdate = true;
Object.assign(WXU, { uUp: { value: WXR.up }, uE1: { value: WXR.e1 }, uE2: { value: WXR.e2 }, uFall: { value: 15 }, uWind: { value: new THREE.Vector2() }, uTop: { value: 0 }, uFloor: { value: 0 },
  uHM: { value: WXR.hmT }, uHMo: { value: new THREE.Vector4(0, 0, WXR.hmC, WXR.hmN) }, uHMon: { value: 0 }, uHer: { value: new THREE.Vector4(0, 0, 0, 0) }, uLook: { value: new THREE.Vector3(1, 1, 1) } });
const WXRV = `attribute vec4 aS; uniform float uT, uThin, uFall, uTop, uFloor, uHMon; uniform vec3 uCam, uB, uUp, uE1, uE2, uLook; uniform vec2 uSz, uWind; uniform vec4 uClr[4], uHMo, uHer; uniform sampler2D uHM;
  varying vec2 vU; varying float vA, vS;
  float wxGround(vec3 p, vec2 q) { float g = uFloor; if (uHMon > .5) { vec2 c = (p.xz - uHMo.xy) / (uHMo.z * uHMo.w); if (c.x >= 0. && c.y >= 0. && c.x < 1. && c.y < 1.) g = texture(uHM, c).r; }
    if (uHer.w > 0. && distance(q, uHer.xy) < uHer.w) g = max(g, uHer.z); return g; }
  void main() { float spd = uFall * (.85 + .3 * aS.w), Ti = uB.y / spd, c = uT / Ti + aS.z, cyc = floor(c), ph = c - cyc;
    vec2 h = fract(aS.xy + cyc * vec2(.6180339, .4142136)), camH = vec2(dot(uCam, uE1), dot(uCam, uE2));
    vec2 q = camH + mod(h * uB.x - camH + uB.x * .5, uB.x) - uB.x * .5 + uWind * (ph * Ti);
    float sH = uTop - ph * uB.y; vec3 p = uE1 * q.x + uE2 * q.y + uUp * sH;
    float g = wxGround(p, q);
    vec3 dir = normalize(uWind.x * uE1 + uWind.y * uE2 - uUp * spd), e = p - cameraPosition; float d = length(e);
    vec3 side = normalize(cross(dir, e / max(d, 1e-3)));
    float len = (.5 + .5 * aS.w) * uSz.y * uLook.y, w = (.01 + d * .0012) * uSz.x * uLook.x;
    vec3 wp = p + dir * position.y * len + side * position.x * w;
    vec2 rel = q - camH; vU = position.xy + .5; vS = aS.w;
    vA = smoothstep(uB.x * .5, uB.x * .3, length(rel)) * smoothstep(1.5, 5., d) * step(aS.w, uThin) * step(g + len * .5, sH) * smoothstep(0., .08, ph) * uLook.z;   /* gone once it reaches its ground (a roof, her, the floor) */
    for (int i = 0; i < 4; i++) { vec4 cc = uClr[i]; if (cc.w > 0.) vA *= 1. - cc.w * (1. - smoothstep(cc.z * .6, cc.z, distance(p.xz, cc.xy))); }   /* (12m) the patches under a god ray: no rain */
    gl_Position = vA > 0. ? projectionMatrix * viewMatrix * vec4(wp, 1.) : vec4(0., 0., 2., 1.); }`;
const wxRain = (() => { const N = WXC.drops.STORM, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); g.index = P.index; g.setAttribute('position', P.attributes.position);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = WXC.drops.RAIN; WXR.aS = a;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,   /* the billboard's winding flips with the view: never cull it */
    vertexShader: WXRV,
    fragmentShader: `uniform float uNight, uK, uFlash; varying vec2 vU; varying float vA, vS;
      void main() { float across = 1. - abs(vU.x * 2. - 1.), along = smoothstep(.0, .75, vU.y);   /* head at the leading (lower) end, the tail fades */
        vec3 neon = mix(vec3(.25, .9, 1.), vec3(1., .3, .85), step(.62, vS));
        vec3 c = mix(vec3(.62, .66, .78) * .55, neon * 1. + vec3(.1), uNight) + vec3(.7, .65, 1.) * uFlash * 1.2;   /* pale by day; at night it catches the neon */
        gl_FragColor = vec4(c * across * across * along * vA * uK, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();
// ---- the SPLASHES: rings + a tick where drops land (above), on the surface's own plane (UP); a FLECK (aW.w + 1e5) is a small fast burst on her
const wxSplash = (() => { const N = WXC.splash, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); P.rotateX(-Math.PI / 2);
  g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
  const w = new Float32Array(N * 4).fill(-1e4); const aW = new THREE.InstancedBufferAttribute(w, 4); aW.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aW', aW);   /* world x, y, z + spawn time (+1e5 = a fleck) */
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: WXU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec4 aS, aW; uniform float uT, uK; uniform vec3 uUp, uE1, uE2, uLook; varying vec2 vU; varying float vF, vS, vK;
      void main() { float fl = step(5e4, aW.w), t0 = aW.w - fl * 1e5; vF = (uT - t0) / mix(${WXS.life.toFixed(2)}, .28, fl); vS = aS.w; vU = uv; vK = fl;
        if (vF < 0. || vF > 1.) { gl_Position = vec4(0., 0., 2., 1.); return; }   /* dead / not yet spawned: off the clip volume */
        float s = mix(.1 + vF * .38, .05 + vF * .2, fl) * mix(.75 + .25 * uLook.x, 1., fl);
        vec3 wp = aW.xyz + uE1 * position.x * s + uE2 * position.z * s + uUp * (.04 + fl * vF * .06);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.); }`,
    fragmentShader: `uniform float uNight, uK; uniform vec3 uLook; varying vec2 vU; varying float vF, vS, vK;
      void main() { float r = length(vU - .5) * 2.; if (r > 1.) discard;
        float ring = smoothstep(.14, .0, abs(r - .78)) * (1. - vF) * (1. - vK), tick = (1. - smoothstep(.0, .35, r)) * (1. - smoothstep(.0, mix(.22, .7, vK), vF));
        vec3 neon = mix(vec3(.3, .9, 1.), vec3(1., .35, .85), step(.6, vS));
        vec3 c = mix(vec3(.6, .65, .8) * .5, neon * .7, uNight);
        gl_FragColor = vec4(c * (ring * .55 + tick * mix(.9, .6, vK)) * uK * mix(.6 + .4 * uLook.z, 1., vK), 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();
// the RAIN MAP: a few cells a frame (a full pass ~ every 16 frames); re-centred on her when she walks off its middle
function wxMapTick(feet) { const R = WXR, n = R.hmN, c = R.hmC, flat = GF.kind === 'flat' && !GF.local; R.hmOn = flat ? 1 : 0; if (!flat) return;
  const cx = Math.floor(feet.x / c) * c - n * c / 2, cz = Math.floor(feet.z / c) * c - n * c / 2;
  if (Math.abs(cx - R.hmX) > n * c * .2 || Math.abs(cz - R.hmZ) > n * c * .2 || !R.hmFull) { if (R.hmFull) { R.hm.fill(R.floor); } R.hmX = cx; R.hmZ = cz; R.hmI = 0; R.hmFull = 1; }
  const yTop = R.top + .5, t0 = performance.now(); for (let k = 0; k < 64; k++) { const i = R.hmI; R.hmI = (R.hmI + 1) % (n * n); const gx = i % n, gz = (i / n) | 0;
    let y = NaN; try { y = wxTop(R.hmX + (gx + .5) * c, R.hmZ + (gz + .5) * c, yTop); } catch (e) {} R.hm[gz * n + gx] = Number.isFinite(y) ? y : 1e4; }
  R.ms = performance.now() - t0; R.hmT.needsUpdate = true; WXU.uHMo.value.set(R.hmX, R.hmZ, c, n); }
function wxMapAt(x, z) { const R = WXR, n = R.hmN; if (!R.hmOn) return R.floor; const gx = Math.floor((x - R.hmX) / R.hmC), gz = Math.floor((z - R.hmZ) / R.hmC); return gx < 0 || gz < 0 || gx >= n || gz >= n ? R.floor : R.hm[gz * n + gx]; }
// ---- the BOLT: a jagged trunk + two branches, camera-facing ribbons (a hot core inside a wide violet glow), built on the CPU at each strike
const WXB = { seg: 48 }, wxBolt = (() => { const n = WXB.seg * 2 * 4, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const idx = []; for (let q = 0; q < WXB.seg * 2; q++) { const o = q * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } g.setIndex(idx); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aU; varying vec2 vU; void main() { vU = aU; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uK; varying vec2 vU; void main() { float x = vU.x, core = vU.y; float a = core > .5 ? exp(-x * x * 6.) : exp(-x * x * 2.5) * .22; vec3 c = core > .5 ? vec3(1.6, 1.5, 2.2) : vec3(.55, .4, 1.2); gl_FragColor = vec4(c * a * uK * 3., 1.); }' }));
  m.frustumCulled = false; m.renderOrder = -1; m.visible = false; scene.add(m); return m; })();
function wxBuildBolt() { const g = wxBolt.geometry, P = g.attributes.position.array, U = g.attributes.aU.array, c = camera.position, R = Math.random;
  const fw = camera.getWorldDirection(new THREE.Vector3()), b = Math.atan2(-fw.x, -fw.z) + (R() - .5) * 1.4, dist = 230 + R() * 60, top = 175 + R() * 30, bot = -14;   /* somewhere out in front of her view */
  const pts = [[], [], []]; let x = c.x - Math.sin(b) * dist, z = c.z - Math.cos(b) * dist, y = top;
  const nT = 24; for (let i = 0; i <= nT; i++) { pts[0].push(new THREE.Vector3(x, y, z)); y -= (top - bot) / nT; x += (R() - .5) * 16; z += (R() - .5) * 16; }
  for (const k of [1, 2]) { const s = pts[0][4 + Math.floor(R() * 12)].clone(), dx = (R() - .5) * 2, dz = (R() - .5) * 2; pts[k].push(s);
    for (let i = 0; i < 6; i++) { const q = pts[k][i].clone(); q.x += dx * 12 + (R() - .5) * 9; q.z += dz * 12 + (R() - .5) * 9; q.y -= 9 + R() * 8; pts[k].push(q); } }
  let qn = 0; const e = new THREE.Vector3(), sd = new THREE.Vector3(), sg = new THREE.Vector3();
  const quad = (a, b2, w, core) => { if (qn >= WXB.seg * 2) return; sg.subVectors(b2, a); e.subVectors(a, c).normalize(); sd.crossVectors(sg, e).normalize().multiplyScalar(w); const o = qn * 4;
    for (const [j, p, s] of [[0, a, -1], [1, a, 1], [2, b2, -1], [3, b2, 1]]) { P[(o + j) * 3] = p.x + sd.x * s; P[(o + j) * 3 + 1] = p.y + sd.y * s; P[(o + j) * 3 + 2] = p.z + sd.z * s; U[(o + j) * 2] = s; U[(o + j) * 2 + 1] = core; } qn++; };
  pts.forEach((L, k) => { const w = k ? .55 : 1; for (let i = 0; i < L.length - 1; i++) { quad(L[i], L[i + 1], 1.3 * w, 1); quad(L[i], L[i + 1], 9 * w, 0); } });
  g.attributes.position.needsUpdate = g.attributes.aU.needsUpdate = true; g.setDrawRange(0, qn * 6); return dist; }
// ---- the tick (called from the backdrop tick every frame; returns at once when CLEAR and everything has dried / faded)
WX.tick = dt => { const M = WXC.mode, on = M !== 'CLEAR', st = M === 'STORM'; if (typeof wetTick === 'function') try { wetTick(dt); } catch (e) {} /* (12p) her wet sheen + the puddles */
  if (!on && WXC.k < .001 && WXC.wet < .002 && WXC.storm < .001 && WXC.strike < 0) { if (wxRain.visible) { wxRain.visible = wxSplash.visible = wxBolt.visible = false; WETU.uWet.value = WETU.uStorm.value = WX.dark = WX.flash = WETU.uFlash.value = 0; WX.fogK = 1; } return; }   /* CLEAR: zero cost */
  WXC.k = damp(WXC.k, on ? 1 : 0, 1.2, dt); WXC.storm = damp(WXC.storm, st ? 1 : 0, .8, dt); WXC.wet = damp(WXC.wet, on ? 1 : 0, on ? .25 : .06, dt);   /* wet in ~8 s, dries over ~40 */
  WETU.uWet.value = WXC.wet < .002 ? 0 : WXC.wet; WETU.uStorm.value = WXC.storm; WX.dark = WXC.storm; WXC.fk = damp(WXC.fk, WXC.fogK[M], 1, dt); WX.fogK = WXC.fk;
  const vis = WXC.k > .01 && !selecting && !(typeof SEW !== 'undefined' && SEW.on && SEW.k > .4); /* (01c) no rain below the street */ wxRain.visible = wxSplash.visible = vis;
  if (vis) { WXC.t += dt; WXU.uT.value = WXC.t; WXU.uCam.value.copy(camera.position); WXU.uNight.value = TIME.f; WXU.uK.value = WXC.k;
    const fall = WXC.fall.RAIN + (WXC.fall.STORM - WXC.fall.RAIN) * WXC.storm, wind = WXC.wind.RAIN + (WXC.wind.STORM - WXC.wind.RAIN) * WXC.storm;
    WXU.uVel.value.set(Math.sin(WXC.windA) * wind, -fall, Math.cos(WXC.windA) * wind);
    wxRain.geometry.instanceCount = Math.round(WXC.drops.RAIN + (WXC.drops.STORM - WXC.drops.RAIN) * WXC.storm);
    // the gravity frame + the box top (along UP: above her floor, or above the camera when she flies)
    const R = WXR, P = player, up = R.up.copy(GF.up).normalize(), feet = GF.local && typeof gfW === 'function' ? gfW(P.pos, _wxF) : _wxF.copy(P.pos);
    R.e1.crossVectors(up, Math.abs(up.z) < .9 ? _wxZ : _wxX).normalize(); R.e2.crossVectors(R.e1, up).normalize();
    R.floor = feet.dot(up); const tt = Math.max(R.floor + WXC.box.y * .85, camera.position.dot(up) + WXC.box.y * .35); R.top = Math.abs(tt - R.top) > 8 ? tt : damp(R.top, tt, 3, dt);
    WXU.uFall.value = fall; WXU.uWind.value.set(Math.sin(WXC.windA) * wind * R.e1.x + Math.cos(WXC.windA) * wind * R.e1.z, Math.sin(WXC.windA) * wind * R.e2.x + Math.cos(WXC.windA) * wind * R.e2.z);
    WXU.uTop.value = R.top; WXU.uFloor.value = R.floor; const L = R.LOOK[R.look] || R.LOOK.SUBTLE; WXU.uLook.value.set(L.w, L.l, L.a);
    wxRain.geometry.instanceCount = Math.round((WXC.drops.RAIN + (WXC.drops.STORM - WXC.drops.RAIN) * WXC.storm) * L.n);
    const her = !P.kd && !selecting && !(typeof SCOPE !== 'undefined' && SCOPE.k > .5); WXU.uHer.value.set(feet.dot(R.e1), feet.dot(R.e2), R.floor + 1.72, her ? .32 : 0);
    wxMapTick(feet); WXU.uHMon.value = R.hmOn;
    if (R.look === 'OFF') wxRain.visible = wxSplash.visible = false;
    if (wxSplash.visible) { const A = wxSplash.geometry.attributes.aW, w = A.array, N = WXC.splash, aS = R.aS, T = WXC.t, B = WXC.box, cam = camera.position, cH1 = cam.dot(R.e1), cH2 = cam.dot(R.e2), hx = WXU.uHer.value.x, hz = WXU.uHer.value.y;
      const nD = wxRain.geometry.instanceCount, thin = WXU.uThin.value, lenK = WXU.uSz.value.y * L.l, r2 = WXS.r * WXS.r, wnd = WXU.uWind.value, t0 = performance.now(); let spawned = 0;
      for (let i = 0; i < nD && spawned < 24; i++) { const s4 = i * 4, sw = aS[s4 + 3]; if (sw > thin) continue;
        const spd = fall * (.85 + .3 * sw), Ti = B.y / spd, c = T / Ti + aS[s4 + 2], cyc = Math.floor(c), ph = c - cyc, php = ph - dt / Ti; if (php < 0) continue;   /* the same numbers as the vertex shader */
        const h1 = (aS[s4] + cyc * .6180339) % 1, h2 = (aS[s4 + 1] + cyc * .4142136) % 1, m1 = ((h1 * B.x - cH1 + B.x * .5) % B.x + B.x) % B.x - B.x * .5, m2 = ((h2 * B.x - cH2 + B.x * .5) % B.x + B.x) % B.x - B.x * .5;
        const q1 = cH1 + m1 + wnd.x * ph * Ti, q2 = cH2 + m2 + wnd.y * ph * Ti, dh = (q1 - hx) * (q1 - hx) + (q2 - hz) * (q2 - hz); if (dh > r2) continue;
        const len = (.5 + .5 * sw) * lenK; _wxP.copy(R.e1).multiplyScalar(q1).addScaledVector(R.e2, q2); const gm = R.hmOn ? wxMapAt(_wxP.x, _wxP.z) : R.floor, onHer = her && dh < .32 * .32 && gm < R.floor + 1.72;   /* under cover: nothing reaches her */
        const g = onHer ? R.floor + 1.72 : gm, imp = (R.top - g - len * .5) / B.y; if (!(ph >= imp && php < imp)) continue;
        let y = g, hit = null; if (!onHer && R.hmOn) { try { y = wxTop(_wxP.x, _wxP.z, R.top + .5); hit = wxTop.hit; } catch (e) {} if (!Number.isFinite(y) || Math.abs(y - g) > 1.2) continue; }
        _wxP.addScaledVector(up, onHer ? g + (Math.random() - .5) * .25 : (R.hmOn ? 0 : g)); if (R.hmOn && !onHer) _wxP.y = y;
        const k = WXS.i * 4; WXS.i = (WXS.i + 1) % N; spawned++; R.lands++; if (onHer) R.flecks++;
        if (onHer) { _wxP.addScaledVector(R.e1, (Math.random() - .5) * .3).addScaledVector(R.e2, (Math.random() - .5) * .3); }
        w[k] = _wxP.x; w[k + 1] = _wxP.y; w[k + 2] = _wxP.z; w[k + 3] = T + (onHer ? 1e5 : 0); if (!onHer && typeof wetLand === 'function') wetLand(_wxP.x, _wxP.y, _wxP.z, T);   /* (12p) a ring in the puddle it hit */
        WXS.ref[k >> 2] = onHer ? null : hit === 'arr' ? { arr: 1 } : hit ? { b: hit, ox: _wxP.x - hit.min.x, oz: _wxP.z - hit.min.z, x0: hit.min.x, y0: hit.max.y, z0: hit.min.z } : null; }
      WXS.ms = performance.now() - t0;
      // RIDERS: a splash on a box that has moved since it landed follows it (its offset from the box's corner, on its top); one on the arrival piece
      // keeps to its surface's height; a box that's gone (unloaded / smashed) takes its splashes with it
      WXS.rides = 0; for (let s = 0; s < N; s++) { const R = WXS.ref[s]; if (!R) continue; const i = s * 4; if (WXC.t - w[i + 3] > WXS.life) { WXS.ref[s] = null; continue; }
        if (R.arr) { const a = arrTopAt(w[i], w[i + 2]); if (a > -1e8) w[i + 1] = a; continue; }
        const b = R.b; if (b.min.x !== R.x0 || b.max.y !== R.y0 || b.min.z !== R.z0) { if (STATIC.indexOf(b) < 0) { w[i + 3] = -1e4; WXS.ref[s] = null; continue; }
          w[i] = b.min.x + R.ox; w[i + 1] = b.max.y; w[i + 2] = b.min.z + R.oz; R.x0 = b.min.x; R.y0 = b.max.y; R.z0 = b.min.z; WXS.rides++; } }
      A.needsUpdate = true; } }
  // lightning
  let fl = 0;
  if (WXC.strike >= 0) { const t = WXC.t - WXC.strike, pu = (c, w) => Math.exp(-Math.pow((t - c) / w, 2));
    fl = Math.min(1, pu(0, .06) + .75 * pu(.15, .05) + .55 * pu(.34, .09));
    wxBolt.material.uniforms.uK.value = Math.max(0, 1 - t / .75) * (.45 + .55 * fl); wxBolt.visible = t < .75;
    if (t > .9) WXC.strike = -1; }
  else if (st && vis && WXC.storm > .6 && !(typeof PLOAD !== 'undefined' && PLOAD.on) && (WXC.next -= dt) <= 0 && (typeof thunderOk !== 'function' || thunderOk() || ((WXC.next = 1), false))) { /* (2015) THUNDER ON ARRIVAL OFF: none in the first 8 s of the page / of its audio */ /* (1692, his phantom EXPLOSION on the loading screen: this THUNDER -- the boom, pitched down -- from a strike behind the loader's cover) no strike while the play loader is up */ WXC.next = 6 + Math.random() * 14; WXC.strike = WXC.t; const d = wxBuildBolt();
    const delay = 700 + d * 4 + Math.random() * 900; setTimeout(() => { if (WXC.mode === 'STORM' && !selecting && !(typeof PLOAD !== 'undefined' && PLOAD.on) && (typeof thunderOk !== 'function' || thunderOk())) { sfxSet('boom', .55, .36, .46); setTimeout(() => sfxSet('boom', .3, .3, .38), 260 + Math.random() * 300); } }, delay); }
  if (!st && WXC.strike < 0) wxBolt.visible = false;
  WX.flash = fl * WXC.storm; WETU.uFlash.value = WX.flash; };
// ---- the switch (perf panel, LOOK)
setTimeout(() => { const b = document.createElement('button'), lbl = () => { b.textContent = 'WEATHER: ' + WXC.mode + ' (tap = next)'; }; lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const M = ['CLEAR', 'RAIN', 'STORM']; WXC.mode = M[(M.indexOf(WXC.mode) + 1) % M.length];
    try { localStorage.setItem('jax.weather', WXC.mode); } catch (e) {} if (WXC.mode === 'STORM') WXC.next = 2.5; lbl(); });
  perfRow('LOOK', b);
  { const r = document.createElement('button'), lr = () => r.textContent = 'RAIN LOOK: ' + WXR.look + (WXR.look === 'SUBTLE' ? ' (half the drops, thin, see-through)' : WXR.look === 'HEAVY' ? ' (the old density + size)' : ' (no drops / splashes; the wet ground stays)'); lr();
    r.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WXR.look = WXR.look === 'SUBTLE' ? 'HEAVY' : WXR.look === 'HEAVY' ? 'OFF' : 'SUBTLE'; try { localStorage.setItem('jax.rainLook', WXR.look); } catch (er) {} lr(); }); perfRow('LOOK', r); }
  for (const [n, key, c, lo, hi] of [['RAIN WIDTH', 'jax.rainW', 'x', .3, 2], ['RAIN LENGTH', 'jax.rainL', 'y', .5, 1.5]]) {
    const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = lo; i.max = hi; i.step = .05; i.value = WXU.uSz.value[c]; i.style.flex = '1';
    const lb = () => t.textContent = n + ' ' + (+WXU.uSz.value[c]).toFixed(2) + 'x'; lb();
    for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
    i.addEventListener('input', () => { WXU.uSz.value[c] = +i.value; lb(); try { localStorage.setItem(key, i.value); } catch (e) {} });
    r.append(t, i); perfRow('LOOK', r); } }, 0);
window.JAX && (window.JAX.wx = WXC, window.JAX.wxM = { R: WXR, rain: wxRain, splash: wxSplash, bolt: wxBolt, U: WXU, S: WXS, top: wxTop });
