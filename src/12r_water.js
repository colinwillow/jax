// ================================================================ THE WATER JET (Colin, Dec 18: the FLAMETHROWER's pair -- "a held, pressurised ARCING stream ... pushes
// enemies back, knocks small ones over, puts out fires, waters seeds + growth, leaves wet patches, a hiss loop + a tank bar"). Weapon 'water' (06 WEAPONS, the
// pistol's hold, 09 GUNS.water, a rack slot, the loot + gun-beacon tables). HOLD fire = a pressurised arc (~12 m) out of the muzzle.
//   THE ARC: one ballistic curve a shot (v0 along the aim, tipped up a little, gravity), marched once (09 wSolid) to its first touch = the HIT POINT. Its
//   droplets (one pooled Points draw, 600) are born ALONG that curve with its own velocity, so the stream reads as one rope at any frame rate; they die where
//   it lands. At the hit point: splash flecks (03 debris) + a soft MIST puff now and then. No lights, no glow balls.
//   WHAT IT DOES (25 x a second, to what the curve passes / lands on): ENEMIES (golems / bots of the other team) are SHOVED along the stream, and a small
//   one soaked long enough is KNOCKED OVER (popped off its feet); no damage. FIRES go out: burning enemies (12r_flame burnT), lit barrels (the fuse), the
//   barrels' own flame (doused for a while), flames in the air near the hit (05 FLAME sprites), burning plant spots, the scorch's embers (12r_flame).
//   GROWTH is watered: 12m's seeds (NATW.sow) take water exactly like the sprayer's (w -> 1 sprouts flowers / a meadow, keep on it -> a tree) and unsettled
//   spots grow faster. WET PATCHES: dark, glossy ground with a fake neon reflection + ripples where it lands (one instanced draw, a ring of 40; they dry
//   over ~40 s). TANK: a bar under the crosshair (~10 s of water; refills when she stops; full from a pickup). HISS: a noise loop (a hiss + a water rush).
//   Debug: JAX.water (WTR, fire(on, x, z), sow(), stat()).
const WTR = { tank: 1, drain: .1, regen: .07, regenWait: 1, range: 12, sp: 16, up: .13, g: 11, push: .9, knockAt: .25, last: -9, shots: 0, hits: 0, out: 0, knocked: 0, watered: 0, seeds: 0, wet: [], wi: 0, snd: null, hud: null, N: 700, i: 0, P: null };
const _wtA = new THREE.Vector3(), _wtB = new THREE.Vector3(), _wtV = new THREE.Vector3(), _wtD = new THREE.Vector3(), _wtH = new THREE.Vector3(), _wtQ = new THREE.Vector3(), _wtS = [];
for (let k = 0; k < 24; k++) _wtS.push(new THREE.Vector3());
const _wtM = new THREE.Vector2(), _wtPl = new THREE.Plane(), _wtUp = new THREE.Vector3(0, 1, 0);
// THE POOL: one Points draw, its sprites cut from the painted sheet (textures/fx/water_jet_sheet.webp, tools/water_jet_sheet_prompt.json, 4 x 4):
//   cells 0-3 ROPE segments (turned along their own screen-space motion), 4-7 DROPLET clusters, 8-11 a SPLASH burst (its 4 frames over its life), 12-13 MIST, 14-15 STEAM.
//   kinds: 0 rope, 1 drops, 2 splash, 3 mist, 4 steam (size s0 -> s1 + alpha over life, own gravity)
function wtrPool() { if (WTR.P) return WTR.P; const n = WTR.N, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-999), v = new Float32Array(n * 3), c = new Float32Array(n), sz = new Float32Array(n), a = new Float32Array(n);
  for (const [k, arr, w] of [['position', p, 3], ['aV', v, 3], ['aC', c, 1], ['aS', sz, 1], ['aA', a, 1]]) { g.setAttribute(k, new THREE.BufferAttribute(arr, w)); g.attributes[k].setUsage(THREE.DynamicDrawUsage); }
  const tex = texL.load('./textures/fx/water_jet_sheet.webp?v=' + BUILD); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: tex }, uScale: { value: 400 }, uAsp: { value: 1 } },
    vertexShader: 'attribute vec3 aV; attribute float aC, aS, aA; uniform float uScale, uAsp; varying float vC, vA, vR; void main() { vC = aC; vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.); vec4 p0 = projectionMatrix * mv, p1 = projectionMatrix * (modelViewMatrix * vec4(position + aV * .04, 1.));'
      + ' vec2 d = (p1.xy / max(p1.w, .01) - p0.xy / max(p0.w, .01)) * vec2(uAsp, 1.); vR = atan(d.y, d.x); gl_PointSize = aS * uScale / max(-mv.z, .3); gl_Position = p0; }',
    fragmentShader: 'uniform sampler2D uMap; varying float vC, vA, vR; void main() { if (vA <= .003) discard; vec2 q = gl_PointCoord - .5; q.y = -q.y; if (vC < 3.5) { float c = cos(vR), s = sin(vR); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y); } q += .5;'
      + ' if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) discard; float f = floor(vC + .5); vec2 cell = vec2(mod(f, 4.), 3. - floor(f / 4.)); vec4 c = texture2D(uMap, (cell + q) / 4.); if (c.a < .03) discard; gl_FragColor = vec4(c.rgb, c.a * vA); }' }));
  m.frustumCulled = false; m.renderOrder = 5; m.name = 'water_jet'; m.visible = false; scene.add(m);
  return WTR.P = { m, p, v, c, sz, a, life: new Float32Array(n), l0: new Float32Array(n).fill(1), k: new Uint8Array(n), s0: new Float32Array(n), s1: new Float32Array(n), gk: new Float32Array(n), cb: new Float32Array(n), live: 0 }; }
// one sprite into the pool
function wtrPut(kind, x, y, z, vx, vy, vz, life, s0, s1, gk, cell) { const P = wtrPool(), i = WTR.i = (WTR.i + 1) % WTR.N; P.p[i * 3] = x; P.p[i * 3 + 1] = y; P.p[i * 3 + 2] = z; P.v[i * 3] = vx; P.v[i * 3 + 1] = vy; P.v[i * 3 + 2] = vz;
  P.life[i] = P.l0[i] = life; P.k[i] = kind; P.s0[i] = s0; P.s1[i] = s1; P.gk[i] = gk; P.cb[i] = cell; P.c[i] = cell; P.sz[i] = s0; P.a[i] = 0; P.live = 1; P.m.visible = true; return i; }
// the arc from the muzzle: samples (every .05 s) to the first solid touch; returns the count (the last one = the hit point, in _wtH) + the flight time
function wtrArc(from, v0) { let n = 0, t = 0, hit = false; const dt = .05; _wtS[n++].copy(from);
  while (n < _wtS.length && t < 1.15) { t += dt; const q = _wtS[n].set(from.x + v0.x * t, from.y + v0.y * t - .5 * WTR.g * t * t, from.z + v0.z * t);
    let s = false; try { s = wSolid(q) || (q.y < from.y - .9 && q.y <= groundUnder(q.x, q.z, q.y + 1.2) + .02); } catch (e) { s = q.y <= 0; } n++;   /* (the ground too: over a tunnel the street isn't wSolid) */ if (s) { const a = _wtS[n - 2]; _wtQ.copy(a).lerp(q, .5); let s2 = false; try { s2 = wSolid(_wtQ); } catch (e) {} if (!s2) { q.copy(_wtQ); t -= dt * .5; } hit = true; break; } }
  _wtH.copy(_wtS[n - 1]); WTR.tHit = t; WTR.hitOk = hit; return n; }
// the nearest distance from p to the arc's polyline (the stream, for what it passes)
function wtrNear(p, n) { let best = 1e9; for (let k = 1; k < n; k++) { const a = _wtS[k - 1], b = _wtS[k]; _wtD.subVectors(b, a); const L = _wtD.lengthSq() || 1e-6; const u = Math.max(0, Math.min(1, _wtV.subVectors(p, a).dot(_wtD) / L)); _wtV.copy(a).addScaledVector(_wtD, u); const d = _wtV.distanceTo(p); if (d < best) best = d; } return best; }
const _wtN = new THREE.Vector3(), _wtW = new THREE.Vector3();
function wtrShot(from, dir) { const now = clock; if (typeof FLM !== 'undefined' && FLM.aimAt) { dir = dir.clone(); const h = Math.hypot(dir.x, dir.z) || 1, a = Math.atan2(FLM.aimAt[0] - from.x, FLM.aimAt[1] - from.z); dir.x = Math.sin(a) * h; dir.z = Math.cos(a) * h; }   /* (test hook: the aim held on a point, whatever her turn rate) */ if (WTR.tank <= 0) { if (now - (WTR.sput || 0) > .3) { WTR.sput = now; try { spawnDebris(from.x, from.y, from.z, dir.x * 2, .5, dir.z * 2, 0xbfe6ff, .05, .3, 4); sfxSet('ui', .2, .7, .8); } catch (e) {} } return; }
  WTR.last = now; WTR.shots++; WTR.tank = Math.max(0, WTR.tank - WTR.drain * GUNS.water.cd);
  // THE ARC LANDS WHERE SHE POINTS (desktop mouse, top-down): the cursor's ground point sets the pressure (range ~ speed^2), 3..12 m; a pad / TPS aim keeps the full arc
  let sp = WTR.sp; try { if (mouse.active && !(typeof TPS !== 'undefined' && (TPS.on || TPS.lock)) && pads.R.id === null) { raycaster.setFromCamera(_wtM.set(mouse.x / innerWidth * 2 - 1, -(mouse.y / innerHeight) * 2 + 1), camera); _wtPl.set(_wtUp, -player.pos.y);
      const h = raycaster.ray.intersectPlane(_wtPl, _wtQ); if (h) { const D = Math.max(2, Math.hypot(h.x - from.x, h.z - from.z)); _wtA.copy(dir); _wtA.y += WTR.up; _wtA.normalize(); const ch = Math.hypot(_wtA.x, _wtA.z) || 1, dy = Math.max(.2, from.y - player.pos.y + D * _wtA.y / ch);
        sp = Math.min(WTR.sp, Math.max(4, Math.sqrt(WTR.g * D * D / (2 * ch * ch * dy)))); } } } catch (e) {}   /* (the exact ballistic speed for that ground distance from the muzzle's height) */
  WTR.spU = sp; const v0 = _wtB.copy(dir); v0.y += WTR.up; v0.normalize().multiplyScalar(sp); const n = wtrArc(from, v0), T = WTR.tHit, H = _wtH;
  // the droplets: born along the curve (its position + velocity at a random time), a little spread that grows with the time; they die at the hit
  // the stream: ROPE segments + DROPLET clusters born along the curve (its position + velocity at a random time; a spread that grows with the time); they die at the hit
  { const nz = T > .08 ? nozzleAt(from, dir) : null, f0 = nz ? _wtN.copy(nz) : from, w0 = nz ? _wtW.subVectors(from, nz).divideScalar(T).add(v0) : v0; WTR.w0 = (WTR.w0 || new THREE.Vector3()).copy(w0); WTR.nzD = (WTR.nzD || new THREE.Vector3()).copy(dir); WTR.nzF = (WTR.nzF || new THREE.Vector3()).copy(from); /* (12qb, 12r nozzleAt) seen from the nozzle, landing on the same spot at the same time */
  for (let k = 0; k < 15; k++) { const t0 = k < 3 ? rand(.01, .07) : Math.random() * T * .95, j = .25 + 2.2 * t0, u = t0 / Math.max(T, .05), drop = Math.random() < .12 + .5 * u;
    wtrPut(drop ? 1 : 0, f0.x + w0.x * t0 + rand(-.04, .04) * j, f0.y + w0.y * t0 - .5 * WTR.g * t0 * t0 + rand(-.04, .04) * j, f0.z + w0.z * t0 + rand(-.04, .04) * j,
      w0.x + rand(-1, 1) * j * .5, w0.y - WTR.g * t0 + rand(-1, 1) * j * .4, w0.z + rand(-1, 1) * j * .5, Math.max(.03, T - t0 + rand(-.03, .05)),
      drop ? rand(.35, .6) : (.38 + .5 * u) * rand(.9, 1.15), drop ? rand(.5, .8) : (.45 + .55 * u), 1, drop ? 4 + (Math.random() * 4 | 0) : (Math.random() * 4 | 0)); } }
  { const P = WTR.P; P.m.material.uniforms.uScale.value = renderer.domElement.height * .5 / Math.tan(camera.fov * Math.PI / 360); P.m.material.uniforms.uAsp.value = renderer.domElement.width / Math.max(1, renderer.domElement.height); }
  // the hit: a SPLASH burst now and then (its 4 frames), splash flecks, a MIST puff drifting off
  if (WTR.hitOk) { if (WTR.shots % 2 === 0) wtrPut(2, H.x + rand(-.15, .15), H.y + .35, H.z + rand(-.15, .15), 0, 0, 0, rand(.3, .42), rand(.7, .9), rand(1.3, 1.7), 0, 8);
    try { if (WTR.shots % 2 === 1) spawnDebris(H.x + rand(-.2, .2), H.y + .08, H.z + rand(-.2, .2), rand(-1.6, 1.6) + v0.x * .08, rand(1.2, 2.8), rand(-1.6, 1.6) + v0.z * .08, 0xcfeaff, rand(.03, .06), rand(.25, .45), 4); } catch (e) {}
    if (WTR.shots % 3 === 0) wtrPut(3, H.x + rand(-.3, .3), H.y + rand(.2, .5), H.z + rand(-.3, .3), rand(-.5, .5) + v0.x * .03, rand(.25, .6), rand(-.5, .5) + v0.z * .03, rand(.7, 1), rand(.8, 1.1), rand(1.8, 2.4), -.02, 12 + (Math.random() * 2 | 0)); }
  const dh = _wtD.set(dir.x, 0, dir.z); if (dh.lengthSq() < 1e-6) dh.set(0, 0, 1); dh.normalize(); const ph = dh.clone();
  // ENEMIES on the stream: shoved along it, a soaked small one knocked over; a burning one goes out
  for (const G of golems) { if (!G.alive || G.drop > 0 || !G.pos) continue; _wtQ.copy(G.pos); _wtQ.y += (G.cy || .8); if (wtrNear(_wtQ, n) > (G.r || .6) + .45) continue;
    try { if (!losClear(from, _wtQ)) continue; } catch (e) {} WTR.hits++; G.flinch = Math.max(G.flinch || 0, .5);
    if (G.burnT > 0) { G.burnT = 0; WTR.out++; wtrSteam(_wtQ); }
    // the SHOVE: straight along the stream (their walk would eat a velocity nudge), not into a wall; a mech barely moves
    if (!G.kasa) { const k = G.mech ? .25 : G.robot ? .5 : 1, sx = ph.x * WTR.push * k * GUNS.water.cd * 2.5, sz = ph.z * WTR.push * k * GUNS.water.cd * 2.5; _wtV.set(G.pos.x + sx * 4, G.pos.y + .6, G.pos.z + sz * 4); let ok = true; try { ok = !wSolid(_wtV); } catch (e) {} if (ok) { G.pos.x += sx; G.pos.z += sz; }
      if (G.vel && !G.robot && !G.mech && !G.flyer && !G.wasp) { G.soak = (G.soak || 0) + GUNS.water.cd; G.soakT = clock; if (G.soak > WTR.knockAt) { G.soak = 0; WTR.knocked++; G.vel.y = Math.max(G.vel.y || 0, 4); G.vel.x += ph.x * 3; G.vel.z += ph.z * 3; G.grounded = false; G.flinch = 1; try { sfxThud(); } catch (e) {} } } } }
  if (typeof BOT !== 'undefined') for (const B of BOT.list || []) { if (B.down || !B.root || !B.root.visible || !botHostile(BOT.you || { team: 0 }, B)) continue; _wtQ.copy(B.pos); _wtQ.y += 1; if (wtrNear(_wtQ, n) > .9) continue;
    WTR.hits++; if (B.burnT > 0) { B.burnT = 0; WTR.out++; wtrSteam(_wtQ); } if (B.vel) { B.vel.x += ph.x * WTR.push * .8; B.vel.z += ph.z * WTR.push * .8; } }
  // FIRES out: barrels (a lit fuse, their own flame), flames in the air by the stream's end, burning plant spots, the scorch's embers
  for (const b of barrels) { if (!b.alive) continue; _wtQ.copy(b.pos); _wtQ.y += .5; if (wtrNear(_wtQ, n) > 1.1 && b.pos.distanceTo(H) > 1.6) continue;
    if (b.fuse >= 0 || !(b.doused > now)) { if (b.fuse >= 0) b.fuse = -1; if (!(b.doused > now)) { WTR.out++; wtrSteam(_wtQ); } } b.doused = now + 25; }
  if (typeof FLAME !== 'undefined') { const F = FLAME, r2 = 2.2 * 2.2; for (let i = 0; i < F.max; i++) { if (F.age[i] >= F.lf[i]) continue; const dx = F.pos[i * 3] - H.x, dy = F.pos[i * 3 + 1] - H.y, dz = F.pos[i * 3 + 2] - H.z; if (dx * dx + dy * dy + dz * dz < r2) F.age[i] = F.lf[i]; } }
  if (typeof NAT !== 'undefined' && NAT.trees) for (const T of NAT.trees) { if (!T || T.warm || T.y < -30) continue; const d = Math.hypot(T.x - H.x, T.z - H.z); if (d > (T.R || 4)) continue;
    if (T.burnT > 0) { T.burnT = Math.max(0, T.burnT - .15); if (T.burnT === 0) { WTR.out++; wtrSteam(new THREE.Vector3(T.x, (T.y || 0) + .5, T.z)); } }
    if (!T.st) { T.t += .012; if (!T.hold) T.t2 += .012; WTR.watered++; } }
  if (typeof NATW !== 'undefined') for (const S of NATW.sow) { if (S.sp >= 0 || Math.hypot(S.x - H.x, S.z - H.z) > 1.7) continue; S.w += .06; WTR.seeds++; try { S.m.material.emissive.setHex(0x3a7a20); S.m.scale.setScalar(1 + Math.min(1, S.w) * .5); } catch (e) {} }
  if (typeof FLM !== 'undefined' && FLM.scorch) for (const s of FLM.scorch) { if (Math.hypot(s.x - H.x, s.z - H.z) > s.r + .8) continue; if (now - s.t < 25) { s.t = now - 25; try { flmScorchPut(s); } catch (e) {} if (Math.random() < .5) wtrSteam(new THREE.Vector3(s.x, s.y + .1, s.z)); } }
  // a WET PATCH where it lands (on the ground, not a wall)
  if (WTR.hitOk) wtrWetAt(H); }
function wtrSteam(p) { WTR.steamN = (WTR.steamN || 0) + 1; for (let k = 0; k < 3; k++) wtrPut(4, p.x + rand(-.3, .3), p.y + rand(0, .4), p.z + rand(-.3, .3), rand(-.35, .35), rand(1, 1.8), rand(-.35, .35), rand(1, 1.5), rand(.7, 1), rand(2, 2.8), -.03, 14 + (Math.random() * 2 | 0));
  if (clock - (WTR.hssT || 0) > .25) { WTR.hssT = clock; try { sfxSet('ui', .18, .35, .45, p); } catch (e) {} } }
// WET PATCHES: dark glossy ground + a fake neon sky reflection + ripples while fresh; one instanced draw, a ring of 40; dry over ~40 s
let wtrWetM = null; const WTWN = 40;
function wtrWetMesh() { if (wtrWetM) return wtrWetM; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), A = new THREE.InstancedBufferAttribute(new Float32Array(WTWN * 2).fill(-999), 2); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', A);
  const m = wtrWetM = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5, toneMapped: false,
    vertexShader: `attribute vec2 aA; varying vec2 vL; varying vec3 vW; varying float vAge, vSeed; uniform float uT; void main() { vL = position.xz * 2.; vAge = uT - aA.x; vSeed = aA.y; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: GLN + `uniform float uT; varying vec2 vL; varying vec3 vW; varying float vAge, vSeed; void main() { if (vAge < 0. || vAge > 40.) discard; float r = length(vL), e = .72 + .28 * nn(vW.xz * .9 + vSeed * 7.); if (r > e) discard;
      float dry = smoothstep(18., 40., vAge), k = (1. - smoothstep(e - .3, e, r)) * (1. - dry);
      vec3 V = normalize(vW - cameraPosition); vec2 rp = (vW.xz - vec2(0.)) * 9.; float rip = sin(r * 26. - uT * 7. + vSeed * 9.) * exp(-vAge * .5) * .12; vec3 N = normalize(vec3(rip * vL.x, 1., rip * vL.y));
      vec3 R = reflect(V, N); float az = atan(R.x, R.z), el = clamp(R.y, 0., 1.), fres = .3 + .7 * pow(1. - abs(V.y), 3.);
      vec3 sky = mix(vec3(.12, .11, .2), vec3(.03, .03, .07), el) + vec3(1., .25, .8) * smoothstep(.6, .95, nn(vec2(az * 6., 1.3))) * smoothstep(.6, .05, el) * 1.4 + vec3(.2, .9, 1.) * smoothstep(.65, .95, nn(vec2(az * 9. + 4., 2.7))) * smoothstep(.5, .02, el) * 1.2;
      vec3 c = vec3(.015, .02, .03) + sky * fres; gl_FragColor = vec4(c, k * (.5 + .4 * fres)); }` }), WTWN);
  m.count = WTWN; m.frustumCulled = false; m.renderOrder = 3; m.name = 'water_wet'; const M = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < WTWN; i++) m.setMatrixAt(i, M); scene.add(m); return m; }
function wtrWetAt(p) { const now = clock; let y = 0; try { y = Math.max(-50, groundUnder(p.x, p.z, p.y + .6)); } catch (e) { return; } if (Math.abs(p.y - y) > .8) return;   /* (a wall hit: no patch) */
  const L = WTR.wet; for (const s of L) if (Math.hypot(s.x - p.x, s.z - p.z) < s.r * .7 && Math.abs(s.y - y) < .3) { if (s.r < 2.2) s.r = Math.min(2.2, s.r + .025); if (now - s.t > 1) { s.t = now; } wtrWetPut(s); return; }
  if (now - (WTR.wtT || 0) < .12) return; WTR.wtT = now; const s = { x: p.x, y: y + .025, z: p.z, r: rand(.7, 1), t: now, i: WTR.wi, seed: Math.random() }; WTR.wi = (WTR.wi + 1) % WTWN; const old = L.findIndex(o => o.i === s.i); if (old >= 0) L.splice(old, 1); L.push(s); wtrWetPut(s); }
function wtrWetPut(s) { const m = wtrWetMesh(), M = new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y, s.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.seed * 6.28), new THREE.Vector3(s.r * 2, 1, s.r * 2));
  m.setMatrixAt(s.i, M); m.instanceMatrix.needsUpdate = true; const A = m.geometry.attributes.aA; A.setXY(s.i, s.t, s.seed); A.needsUpdate = true; }
// ---- each frame: the droplets, the tank, the seeds (12m's sprout step, when the nature sandbox isn't running it), the hiss, the bar
function wtrTick(dt) { const now = clock, firing = now - WTR.last < .12 && weapon() === 'water';
  if (wtrWetM) wtrWetM.material.uniforms.uT.value = now;
  if (!firing && now - WTR.last > WTR.regenWait) WTR.tank = Math.min(1, WTR.tank + WTR.regen * dt);
  /* THE ROOT of the stream: five pieces laid on the nozzle every frame (the shots come every 40 ms and fly on: between two of them the jet hung in the air a metre off the gun) */
  const root = () => { if (!firing || now - WTR.last > .09 || !WTR.w0) return; const n = nozzleAt(WTR.nzF, WTR.nzD); if (!n) return; for (let k = 0; k < 5; k++) { const t = .008 + k * .017, i = wtrPut(0, n.x + WTR.w0.x * t, n.y + WTR.w0.y * t, n.z + WTR.w0.z * t, WTR.w0.x, WTR.w0.y, WTR.w0.z, dt * .5, .2 + k * .05, .3, 1, (Math.random() * 4 | 0)), P = WTR.P; P.a[i] = .9; } };
  const P = WTR.P; if (P && P.live) { let live = 0; for (let i = 0; i < WTR.N; i++) { if (P.life[i] <= 0) continue; P.life[i] -= dt; if (P.life[i] <= 0) { P.p[i * 3 + 1] = -999; P.a[i] = 0; continue; } live++;
      const k = P.k[i], u = 1 - P.life[i] / P.l0[i]; P.v[i * 3 + 1] -= WTR.g * P.gk[i] * dt; if (k >= 3) { const dr = Math.exp(-dt * 1.2); P.v[i * 3] *= dr; P.v[i * 3 + 2] *= dr; }
      P.p[i * 3] += P.v[i * 3] * dt; P.p[i * 3 + 1] += P.v[i * 3 + 1] * dt; P.p[i * 3 + 2] += P.v[i * 3 + 2] * dt; P.sz[i] = P.s0[i] + (P.s1[i] - P.s0[i]) * (k >= 2 ? Math.sqrt(u) : u);
      P.a[i] = k <= 1 ? Math.min(1, u * 10 + .3) * .9 : k === 2 ? Math.pow(1 - u, 1.3) : k === 3 ? Math.min(1, u * 4) * (1 - u) * .55 : Math.min(1, u * 5) * (1 - u) * .8;
      if (k === 2) P.c[i] = P.cb[i] + Math.min(3, Math.floor(u * 4)); }
    root(); const G = P.m.geometry.attributes; G.position.needsUpdate = G.aV.needsUpdate = G.aC.needsUpdate = G.aS.needsUpdate = G.aA.needsUpdate = true; WTR.liveN = live; if (!live) { P.live = 0; P.m.visible = false; } }
  for (const G of golems) if (G.soak > 0 && now - (G.soakT || 0) > 1.5) G.soak = 0;   /* (it dries off: a soak needs a held stream) */
  if (typeof NAT !== 'undefined' && !NAT.on && typeof NATW !== 'undefined' && NATW.sow.length) try { natWaterTick(dt); } catch (e) {}
  wtrSnd(firing); wtrHud(weapon() === 'water' && !selecting); }
// THE HISS: a high noise bed (the jet) + a band of rush (the water), ramped with the trigger
function wtrSnd(on) { if (!AC) return; let S = WTR.snd; if (!S) { if (!on) return; try { const n = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = () => { const s = AC.createBufferSource(); s.buffer = n; s.loop = true; s.loopStart = Math.random(); return s; }, hp = AC.createBiquadFilter(), bp = AC.createBiquadFilter(), gA = AC.createGain(), gB = AC.createGain(), gM = AC.createGain(), a = src(), b = src();
      hp.type = 'highpass'; hp.frequency.value = 3000; hp.Q.value = .7; bp.type = 'bandpass'; bp.frequency.value = 750; bp.Q.value = .9; gA.gain.value = .55; gB.gain.value = .6; gM.gain.value = 0;
      a.connect(hp); hp.connect(gA); gA.connect(gM); b.connect(bp); bp.connect(gB); gB.connect(gM); gM.connect(typeof OUT === 'function' ? OUT() : AC.destination); a.start(); b.start(); S = WTR.snd = { gM, bp, on: false }; } catch (e) { WTR.snd = { dead: 1 }; return; } }
  if (S.dead) return; const t = AC.currentTime; S.on = on; S.gM.gain.setTargetAtTime(on ? .42 : 0, t, on ? .03 : .1); if (on) S.bp.frequency.setTargetAtTime(650 + Math.random() * 250, t, .05); }
function wtrHud(show) { if (!WTR.hud) { const d = document.createElement('div'); d.id = 'watertank'; d.style.cssText = 'position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);width:96px;height:7px;border-radius:4px;background:rgba(10,8,18,.75);border:1px solid rgba(255,255,255,.25);z-index:19;pointer-events:none;display:none;overflow:hidden';
    d.innerHTML = '<div style="height:100%;width:100%;background:linear-gradient(90deg,#1a6aff,#3ab8ff,#9ef0ff)"></div>'; document.body.appendChild(d); WTR.hud = d; WTR.hudIn = d.firstChild; }
  if ((WTR.hud.style.display !== 'none') !== show) WTR.hud.style.display = show ? '' : 'none'; if (!show) return;
  WTR.hudIn.style.width = (WTR.tank * 100).toFixed(0) + '%'; WTR.hud.style.borderColor = WTR.tank < .15 ? (clock % .3 < .15 ? '#3ab8ff' : 'rgba(255,255,255,.25)') : 'rgba(255,255,255,.25)'; }
// hooks: the shot (no bullet), the frame, a pickup fills the tank
fireBullet = (fb => function (from, dir, GN) { if (GN && GN.water) { wtrShot(from, dir); return; } return fb.apply(this, arguments); })(fireBullet);
update = (up => function (dt) { const r = up.apply(this, arguments); try { wtrTick(Math.min(.1, dt || 0)); } catch (e) { if (!WTR.err) { WTR.err = e.message; console.warn('water', e); } } return r; })(update);
lootTake = (f => function (D) { if (D && D.type === 'weapon' && D.sub === 'water') WTR.tank = 1; return f.apply(this, arguments); })(lootTake);
setTimeout(() => { if (!window.JAX) return; window.JAX.water = { WTR, stat: () => ({ tank: +WTR.tank.toFixed(2), shots: WTR.shots, hits: WTR.hits, out: WTR.out, knocked: WTR.knocked, watered: WTR.watered, seeds: WTR.seeds, sow: typeof NATW !== 'undefined' ? NATW.sow.length : -1, spots: typeof NAT !== 'undefined' ? NAT.trees.length : -1, wet: WTR.wet.length, drops: WTR.liveN || 0, hit: [+_wtH.x.toFixed(1), +_wtH.z.toFixed(1)], sp: +(WTR.spU || 0).toFixed(1), tps: typeof TPS !== 'undefined' ? [!!TPS.on, !!TPS.lock] : 0, err: WTR.err || '' }),
  fire: (on, x, z) => { try { setWeapon(WEAPONS.indexOf('water')); } catch (e) {} if (typeof FLM !== 'undefined') FLM.aimAt = on && x !== undefined ? [x, z, 0] : null; mouse.active = true; mouse.down = !!on; input.firing = !!on; },
  sow: () => { try { natWake(); } catch (e) {} try { natSow(player); } catch (e) { return e.message; } return NATW.sow.map(S => [+S.x.toFixed(1), +S.z.toFixed(1)]); } }; }, 0);
/* (2240) debug: drop the FLAMETHROWER + WATER JET pickups in front of her (perf PLAYER & MOVES), until the start courtyard racks them */
setTimeout(() => { try { if (typeof perfRow !== 'function') return; const b = document.createElement('button'); b.textContent = 'GUNS: DROP FLAMETHROWER + WATER JET HERE';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { const P = player, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -fz, rz = fx;
    lootDrop('weapon', new THREE.Vector3(P.pos.x + fx * 3 + rx * 1.2, P.pos.y + .5, P.pos.z + fz * 3 + rz * 1.2), 'flame');
    lootDrop('weapon', new THREE.Vector3(P.pos.x + fx * 3 - rx * 1.2, P.pos.y + .5, P.pos.z + fz * 3 - rz * 1.2), 'water'); } catch (err) { console.warn('gun drop', err); } });
  perfRow('PLAYER & MOVES', b); } catch (e) {} }, 0);
