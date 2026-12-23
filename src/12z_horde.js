// ---------------------------------------------------------------- HORDES (2479, his: "how the hell do people get hundreds of enemies at once... 50-100 smaller simple
// enemies"). The gawker recipe (12z_gawkers) for enemies that FIGHT. Two types: a CRAWLER (the robug: a low beetle on six legs, a cyan back stripe) and a
// small FLYER (a round drone on two flapping wings). STEP 1: the sandbox ?sb=horde (a clean pad in the sky, so the numbers are the horde's own).
// RENDER: ONE InstancedMesh per type (2 draws for the whole horde), no shadows; the rig + clips in the vertex shader (legs scuttle, wings flap, the rear-up
// wind-up, the lunge, the hit flash) from one per-instance vec4; the cyan accent is a baked vertex glow. ~400 / ~300 tris.
// SIMULATION: a struct-of-arrays POOL (typed arrays: position, velocity, yaw, hp, state, timers -- no Object3D, no per-frame allocation), a SPATIAL HASH
// (2 m cells, rebuilt each frame) for separation, hits and queries. Steering = seek her + separation + a simple block avoidance (a probe ahead into the
// block grid; side-step). THINKING IS TIME-SLICED: HD.slice of the pool decides each frame (round robin); far ones think 4x slower; past HD.sleep m
// they sleep. COLLISION: spheres vs her, vs rounds and vs the block grid -- no mesh colliders.
// COMBAT, FLOW FIRST: 1 hit kills a crawler, 2 a flyer; only HD.atkCap attack at once (they take turns): a crawler rears up (HD.wind s) and lunges
// (a bite: 1 dmg), a flyer swoops; each holds an attack slot until it lands or misses. Rounds / blasts / melee / the SLAM reach them through the hash, with
// a knock-back impulse and a touch of hit-stop. DEATH: POOLED -- a capped burst (HD.fxCap full bursts a frame, the rest 2 sparks) through the shared
// debris / spark pools, one shared voice (rate-limited). TARGETS: one aim-assist source (09 aimRegister) feeding the nearest HD.aimN live ones, not 200
// entries. Debug: the chip "HORDE n · ms"; Perf DEBUG: HORDE: SPAWN 25 / 50 / 100 / 200, HORDE: CLEAR; JAX.horde.
const HD = { sb: /[?&]sb=horde\b/.test(location.search), cap: 256, n: 0, slice: .25, sleep: 70, far: 35, atkCap: 3, atk: 0, wind: .38, fxCap: 4, aimN: 6, hsT: 0, voiceT: 0, built: false, pad: null,
  speed: [3.4, 4.2], hp: [1, 2], r: [.42, .38], ms: 0, msFx: 0, think: 0, kills: 0, mesh: [], uT: { value: 0 }, log: [] };
{ const N = HD.cap; Object.assign(HD, { x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), vx: new Float32Array(N), vy: new Float32Array(N), vz: new Float32Array(N), yaw: new Float32Array(N),
    hp: new Float32Array(N), ty: new Uint8Array(N), st: new Uint8Array(N), t: new Float32Array(N), cd: new Float32Array(N), fl: new Float32Array(N), gy: new Float32Array(N), ph: new Float32Array(N), slot: new Uint8Array(N),
    alive: new Uint8Array(N), free: [], hHead: new Int32Array(4096), hNext: new Int32Array(N) }); for (let i = N - 1; i >= 0; i--) HD.free.push(i); }
/* states: 1 chase, 2 wind-up, 3 lunge, 4 recover */
/* ---- the bodies (primitives merged; aP = part, aG = the baked cyan glow) */
function hzBody(type) { const parts = [], put = (geo, part, col, glow = 0) => { geo = geo.toNonIndexed(); const n = geo.attributes.position.count, c = new Float32Array(n * 3), ap = new Float32Array(n).fill(part), ag = new Float32Array(n).fill(glow);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('aP', new THREE.BufferAttribute(ap, 1)); geo.setAttribute('aG', new THREE.BufferAttribute(ag, 1)); parts.push(geo); };
  const shell = new THREE.Color(0x56607a), under = new THREE.Color(0x262a36), cy = new THREE.Color(.18, .75, 1.0), T = (g, x, y, z, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);
  if (type === 0) { /* the CRAWLER: a domed shell, a head with two eyes, six legs (parts 1..6, by side + row) */
    put(T(new THREE.SphereGeometry(.42, 10, 6, 0, Math.PI * 2, 0, Math.PI * .55), 0, .22, 0, 1, .7, 1.25), 0, shell);
    { const g = new THREE.CylinderGeometry(.4, .42, .08, 10), q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0 && Math.hypot(q.getX(i), q.getZ(i)) < .01) q.setY(i, -.15); /* a belly, not a flat lid */ put(T(g, 0, .2, 0, 1, 1, 1.25), 0, under); }
    put(T(new THREE.BoxGeometry(.14, .04, .95), 0, .5, 0), 0, cy, 1.6); put(T(new THREE.BoxGeometry(.9, .03, .06), 0, .42, -.2), 0, cy, 1.3);                                                     /* the cyan back stripe */
    put(T(new THREE.SphereGeometry(.2, 8, 5), 0, .26, .52, 1.1, .8, 1), 0, shell);
    for (const sx of [-1, 1]) put(T(new THREE.SphereGeometry(.05, 5, 4), sx * .09, .32, .68), 0, cy, 2.2);               /* eyes */
    let k = 1; for (const sx of [-1, 1]) for (const rz of [-.32, 0, .32]) { put(T(new THREE.CylinderGeometry(.035, .025, .5, 4).rotateZ(Math.PI / 2 * .75 * sx), sx * .48, .12, rz), k++, under); } }
  else { /* the FLYER: a round drone, a cyan eye ring, two wings (parts 1 / 2) */
    put(T(new THREE.SphereGeometry(.3, 10, 7), 0, 0, 0, 1, .85, 1.05), 0, shell);
    put(T(new THREE.TorusGeometry(.13, .03, 4, 12), 0, .02, .29), 0, cy, 2.2);
    put(T(new THREE.ConeGeometry(.07, .22, 5).rotateX(Math.PI), 0, -.3, 0), 0, under);
    for (const [sx, part] of [[-1, 1], [1, 2]]) put(T(new THREE.BoxGeometry(.6, .02, .26), sx * .5, .08, -.04), part, new THREE.Color(.18, .55, .75), .8); }
  const g = mergeGeometries(parts, false); g.computeVertexNormals(); return g; }
function hzMat(type) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .4 });
  m.onBeforeCompile = sh => { sh.uniforms.uHT = HD.uT;
    sh.vertexShader = `attribute float aP; attribute float aG; attribute vec4 aH; uniform float uHT; varying float vHG; varying float vHF; varying vec4 vHB;
      vec3 hRX(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + o; }
      vec3 hRZ(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + o; }
      vec3 hPose(vec3 p, bool isN) { float t = uHT * 1. + aH.x * 31., mv = aH.y, rear = aH.z; vec3 o = vec3(0.);
        ${type === 0 ? `if (aP > .5 && abs(aP - floor(aH.x)) < .5) return vec3(0., .15, 0.);   /* a leg shot off (12zzw_wreckspider: aH.x = its number + the phase) */
          if (aP > .5) { float k = aP - 1.; float side = k < 2.5 ? -1. : 1., row = mod(k, 3.), ph = t * 14. * (.4 + mv) + row * 2.1 + (side > 0. ? 3.14 : 0.);
          p = hRX(p, isN ? o : vec3(side * .3, .14, (row - 1.) * .32), sin(ph) * .5 * (.25 + mv)); p.y += isN ? 0. : max(0., sin(ph)) * .06 * mv; }
          p = hRX(p, isN ? o : vec3(0., 0., -.3), -rear * .7);   /* the REAR-UP (the wind-up) */
          if (!isN) p.y += abs(sin(t * 14.)) * .015 * mv;` : `if (aP > .5) { float sd = aP < 1.5 ? -1. : 1.; p = hRZ(p, isN ? o : vec3(sd * .2, .08, 0.), sd * sin(t * 38.) * .7); }
          p = hRX(p, o, rear * .6 + sin(t * 2.3) * .08);   /* nose down on the swoop */
          if (!isN) p.y += sin(t * 3.1) * .06;`}
        return p; }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = hPose(objectNormal, true);').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = hPose(transformed, false); vHG = aG; vHF = aH.w; vHB = vec4(position.xz, aP < .5 && normal.y < -.3 && position.y < .17 ? 1. : 0., aH.x >= 1. ? .55 + .45 * sin(uHT * 31. + aH.x * 9.) * sin(uHT * 7.) : 1.);');
    sh.fragmentShader = 'varying float vHG; varying float vHF; varying vec4 vHB;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${type ? '' : `if (vHB.z > .5) { /* the belly (seen when one lies on its back): plates, leg sockets, a glowing slot down the middle */ vec2 b = vHB.xy; float rib = step(.12, abs(fract(b.y * 5.5) - .5)), rim = step(.8, length(b * vec2(1., .8)) / .42), row = fract(b.y / .32 + .5) - .5, sock = step(length(vec2(abs(b.x) - .27, row * .32)), .055) * step(abs(b.y), .44), slot = step(abs(b.x), .035 + .02 * rib) * step(abs(b.y), .36);
   diffuseColor.rgb = mix(vec3(.012, .014, .025), mix(vec3(.1, .115, .16), vec3(.045, .05, .08), rim), rib); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008), sock); totalEmissiveRadiance += diffuseColor.rgb * .5 + (slot * vec3(.12, 1.1, 1.5) + sock * vec3(.9, .28, .03)) * vHB.w; }`}
 totalEmissiveRadiance += vColor.rgb * (vHG * 1.25 + .12) + vec3(2.2, 2.4, 2.6) * vHF;   /* the cyan accent + a faint self-light: they read at night */`); };
  m.customProgramCacheKey = () => 'hd2' + type; return m; }
function hzMesh(type) { if (HD.mesh[type]) return HD.mesh[type]; const g = hzBody(type), a = new THREE.InstancedBufferAttribute(new Float32Array(HD.cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aH', a);
  const m = new THREE.InstancedMesh(g, hzMat(type), HD.cap); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'horde ' + (type ? 'flyers' : 'crawlers'); scene.add(m); return HD.mesh[type] = m; }
/* ---- the pool */
function hzSpawn(x, z, type = 0) { if (!HD.free.length) return -1; const i = HD.free.pop(); HD.alive[i] = 1; HD.n++; HD.ty[i] = type; HD.x[i] = x; HD.z[i] = z; const gy = groundUnder(x, z, player.pos.y + 12); HD.gy[i] = gy; HD.y[i] = gy + (type ? 2.4 + Math.random() : 0);
  HD.vx[i] = HD.vy[i] = HD.vz[i] = 0; HD.hp[i] = HD.hp[type]; HD.st[i] = 1; HD.t[i] = 0; HD.cd[i] = rand(.5, 2.5); HD.fl[i] = 0; HD.ph[i] = Math.random(); HD.slot[i] = 0; HD.yaw[i] = rand(0, 6.28); hzMesh(type); return i; }
function hzFree(i) { if (!HD.alive[i]) return; if (HD.slot[i]) { HD.slot[i] = 0; HD.atk--; } HD.alive[i] = 0; HD.n--; HD.free.push(i); }
function hzRing(n) { const P = player; for (let q = 0; q < n; q++) { const a = rand(0, 6.28), d = rand(14, 28); hzSpawn(P.pos.x + Math.sin(a) * d, P.pos.z + Math.cos(a) * d, Math.random() < .3 ? 1 : 0); } }
/* ---- the spatial hash (2 m) */
const hzKey = (x, z) => ((Math.floor(x / 2) * 73856093) ^ (Math.floor(z / 2) * 19349663)) & 4095;
function hzHash() { HD.hHead.fill(-1); for (let i = 0; i < HD.cap; i++) if (HD.alive[i]) { const k = hzKey(HD.x[i], HD.z[i]); HD.hNext[i] = HD.hHead[k]; HD.hHead[k] = i; } }
function hzQuery(x, z, r, fn) { const c0 = Math.floor((x - r) / 2), c1 = Math.floor((x + r) / 2), d0 = Math.floor((z - r) / 2), d1 = Math.floor((z + r) / 2);
  for (let a = c0; a <= c1; a++) for (let b = d0; b <= d1; b++) { const k = ((a * 73856093) ^ (b * 19349663)) & 4095; for (let i = HD.hHead[k]; i >= 0; i = HD.hNext[i]) if (HD.alive[i] && Math.floor(HD.x[i] / 2) === a && Math.floor(HD.z[i] / 2) === b) fn(i); } }
/* ---- a hit: knock + flash; at 0 it dies (a pooled burst) */
function hzHurt(i, dmg, kx, kz, ky = 2) { if (!HD.alive[i]) return; HD.hp[i] -= dmg; HD.fl[i] = .12; HD.vx[i] += kx; HD.vz[i] += kz; HD.vy[i] += ky; if (HD.st[i] >= 2) { HD.st[i] = 4; HD.t[i] = .4; if (HD.slot[i]) { HD.slot[i] = 0; HD.atk--; } }
  if (HD.hp[i] <= 0) hzDie(i, kx, kz); else if (clock - HD.voiceT > .05) { HD.voiceT = clock; sfxSet('imp_metal', .25, 1.4, 1.7); } }
function hzDie(i, kx, kz) { const t0 = performance.now(), x = HD.x[i], y = HD.y[i] + (HD.ty[i] ? 0 : .25), z = HD.z[i], full = HD.fxN < HD.fxCap; HD.fxN++; HD.kills++;
  if (full) { for (let q = 0; q < 5; q++) spawnDebris(x, y, z, kx * .6 + rand(-3, 3), rand(2, 5), kz * .6 + rand(-3, 3), q % 2 ? 0x272c38 : 0x14161c, rand(.06, .12), rand(.6, 1.1), 10);
    for (let q = 0; q < 8; q++) spark(new THREE.Vector3(x, y, z), new THREE.Vector3(rand(-4, 4), rand(0, 4), rand(-4, 4)), rand(.25, .45), rand(.2, .35), q % 8, [.35, 1.9, 2.8], { drag: 2.5 }); }
  else for (let q = 0; q < 2; q++) spark(new THREE.Vector3(x, y, z), new THREE.Vector3(rand(-3, 3), rand(1, 3), rand(-3, 3)), .3, .25, q, [.35, 1.9, 2.8], { drag: 3 });
  if (clock - HD.voiceT > .045) { HD.voiceT = clock; sfxSet('pop', .35, .8, 1.1); }
  HD.hsT = Math.max(HD.hsT, .03); hzFree(i); HD.msFx += performance.now() - t0; }
/* ---- the tick */
const _hzM = new THREE.Matrix4(), _hzQ = new THREE.Quaternion(), _hzP = new THREE.Vector3(), _hzS = new THREE.Vector3(1, 1, 1), _hzY = new THREE.Vector3(0, 1, 0), _hzA = [];
function hzTick(dt) { const t0 = performance.now(), P = player, px = P.pos.x, pz = P.pos.z, py = P.pos.y, cp = camera.position; HD.uT.value += dt; HD.fxN = 0; HD.msFx = 0;
  if (HD.hsT > 0) { try { HST.t = Math.max(HST.t, HD.hsT); } catch (e) {} HD.hsT = 0; }   /* the kill hit-stop (shared clock) */
  hzHash(); const N = HD.cap, nThink = Math.ceil(HD.n * HD.slice); let thought = 0;
  for (let k = 0; k < N && HD.n; k++) { const i = (HD.think + k) % N; if (!HD.alive[i]) continue; const far = Math.hypot(HD.x[i] - cp.x, HD.z[i] - cp.z); if (far > HD.sleep) continue;
    if (thought < nThink && (far < HD.far || (i & 3) === (HD.frame & 3))) { thought++; hzThink(i, px, py, pz); } }
  HD.think = (HD.think + Math.max(1, Math.ceil(HD.cap * HD.slice))) % N; HD.frame = (HD.frame || 0) + 1;
  /* integrate every awake one (cheap); the block grid + her body */
  for (let i = 0; i < N; i++) { if (!HD.alive[i]) continue; const ty = HD.ty[i]; let x = HD.x[i], z = HD.z[i]; if (Math.hypot(x - cp.x, z - cp.z) > HD.sleep) continue;
    const st = HD.st[i]; HD.t[i] -= dt; HD.fl[i] = Math.max(0, HD.fl[i] - dt);
    if (st === 2 && HD.t[i] <= 0) { HD.st[i] = 3; HD.t[i] = ty ? .55 : .28; const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz) || 1, sp = ty ? 10 : 9; HD.vx[i] = dx / d * sp; HD.vz[i] = dz / d * sp; if (ty) HD.vy[i] = ((py + 1.1) - HD.y[i]) / .55; else HD.vy[i] = 3; }
    if (st === 3) { const dy = (py + .9) - HD.y[i]; if (Math.hypot(px - x, pz - z) < .85 && Math.abs(dy) < 1.4 && !P.kd) { P.hitT = .5; P.hitN++; P.hitDmg = Math.max(P.hitDmg || 0, 1); try { shk('hurt', .18); } catch (e) {} HD.st[i] = 4; HD.t[i] = .6; HD.vx[i] *= -.4; HD.vz[i] *= -.4; if (HD.slot[i]) { HD.slot[i] = 0; HD.atk--; } HD.cd[i] = rand(1.6, 2.8); }
      else if (HD.t[i] <= 0) { HD.st[i] = 4; HD.t[i] = .5; if (HD.slot[i]) { HD.slot[i] = 0; HD.atk--; } HD.cd[i] = rand(1.2, 2.4); } }
    if (st === 4 && HD.t[i] <= 0) HD.st[i] = 1;
    const nx = x + HD.vx[i] * dt, nz = z + HD.vz[i] * dt;
    if (!ty && cellAt(nx, HD.gy[i] + .3, nz)) { HD.vx[i] *= -.3; HD.vz[i] *= -.3; } else { x = nx; z = nz; }   /* the block grid: no walking into walls */
    if (ty) { HD.y[i] += HD.vy[i] * dt; if (st !== 3) HD.vy[i] += ((HD.gy[i] + 2.6 + Math.sin(HD.uT.value * 1.3 + HD.ph[i] * 6) * .4) - HD.y[i]) * 2.5 * dt - HD.vy[i] * 2 * dt; }
    else { HD.vy[i] -= 24 * dt; HD.y[i] += HD.vy[i] * dt; if (HD.y[i] < HD.gy[i]) { HD.y[i] = HD.gy[i]; HD.vy[i] = 0; } }
    const fr = st === 3 ? .4 : 4; HD.vx[i] *= Math.exp(-fr * dt * (st === 1 ? 0 : 1)); HD.vz[i] *= Math.exp(-fr * dt * (st === 1 ? 0 : 1));
    const ex = x - px, ez = z - pz, ed = Math.hypot(ex, ez), rr = HD.r[ty] + .4; if (ed < rr && Math.abs(HD.y[i] - py) < 1.5) { x = px + ex / (ed || 1) * rr; z = pz + ez / (ed || 1) * rr; }   /* spheres vs her: they don't stand inside her */
    HD.x[i] = x; HD.z[i] = z; if (ed < 30 && Math.hypot(HD.vx[i], HD.vz[i]) > .05) { const ty2 = Math.atan2(HD.vx[i], HD.vz[i]); let d = ty2 - HD.yaw[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); HD.yaw[i] += d * Math.min(1, 8 * dt); } }
  /* write the instances (live ones, packed) */
  const cnt = [0, 0]; for (let i = 0; i < N; i++) { if (!HD.alive[i]) continue; const ty = HD.ty[i], M = HD.mesh[ty]; if (!M) continue; const k = cnt[ty]++;
    _hzQ.setFromAxisAngle(_hzY, HD.yaw[i]); _hzM.compose(_hzP.set(HD.x[i], HD.y[i], HD.z[i]), _hzQ, _hzS); M.setMatrixAt(k, _hzM);
    const mv = Math.min(1, Math.hypot(HD.vx[i], HD.vz[i]) / 4), rear = HD.st[i] === 2 ? 1 - Math.max(0, HD.t[i]) / HD.wind : HD.st[i] === 3 ? .4 : 0; M.geometry.attributes.aH.setXYZW(k, HD.ph[i], mv, rear, HD.fl[i] > 0 ? 1 : 0); }
  for (let ty = 0; ty < 2; ty++) { const M = HD.mesh[ty]; if (!M) continue; M.count = cnt[ty]; M.instanceMatrix.needsUpdate = true; M.geometry.attributes.aH.needsUpdate = true; }
  /* the aim assist: the nearest few */
  _hzA.length = 0; if (HD.n) { hzQuery(px, pz, 22, i => { const d = (HD.x[i] - px) ** 2 + (HD.z[i] - pz) ** 2; if (_hzA.length < HD.aimN) _hzA.push([d, i]); else { let w = 0; for (let q = 1; q < _hzA.length; q++) if (_hzA[q][0] > _hzA[w][0]) w = q; if (d < _hzA[w][0]) _hzA[w] = [d, i]; } }); }
  HD.ms = HD.ms * .9 + (performance.now() - t0) * .1; HD.msFxA = (HD.msFxA || 0) * .9 + HD.msFx * .1; }
function hzThink(i, px, py, pz) { const ty = HD.ty[i], x = HD.x[i], z = HD.z[i], dx = px - x, dz = pz - z, d = Math.hypot(dx, dz) || 1, st = HD.st[i];
  HD.gy[i] = groundUnder(x, z, Math.max(HD.y[i], py) + 2);
  if (st !== 1) return; HD.cd[i] -= .1;
  let sx = 0, sz = 0; hzQuery(x, z, 1.2, j => { if (j === i) return; const ox = x - HD.x[j], oz = z - HD.z[j], o = Math.hypot(ox, oz); if (o < 1.1 && o > 1e-3) { sx += ox / o * (1.1 - o); sz += oz / o * (1.1 - o); } });   /* SEPARATION */
  const want = ty ? (d > 7 ? 1 : d < 4.5 ? -.6 : 0) : (d > 1.6 ? 1 : 0), orbit = ty ? .7 : (d < 5 ? .35 : 0), sp = HD.speed[ty] * (HD.slot[i] ? 1 : d < 5 ? .55 : 1);   /* the ones waiting their turn circle */
  let vx = (dx / d * want - dz / d * orbit * (i & 1 ? 1 : -1)) * sp + sx * 3, vz = (dz / d * want + dx / d * orbit * (i & 1 ? 1 : -1)) * sp + sz * 3;
  if (!ty && cellAt(x + vx * .35, HD.gy[i] + .3, z + vz * .35)) { const t = vx; vx = -vz; vz = t; }   /* AVOIDANCE: a wall ahead -- side-step */
  HD.vx[i] += (vx - HD.vx[i]) * .5; HD.vz[i] += (vz - HD.vz[i]) * .5;
  if (HD.cd[i] <= 0 && d < (ty ? 8 : 2.4) && HD.atk < HD.atkCap) { HD.atk++; HD.slot[i] = 1; HD.st[i] = 2; HD.t[i] = HD.wind; HD.vx[i] *= .2; HD.vz[i] *= .2; } }   /* TAKE A TURN */
/* ---- her hits through the hash */
bulletHit = (bh => function (p, dir, dmg) { try { if (HD.n) { let hit = -1; hzQuery(p.x, p.z, .6, i => { if (hit < 0 && Math.hypot(p.x - HD.x[i], p.z - HD.z[i]) < HD.r[HD.ty[i]] && Math.abs(p.y - (HD.y[i] + (HD.ty[i] ? 0 : .25))) < .45) hit = i; });
      if (hit >= 0) { if (dmg !== 0) { const k = dir ? 3 : 0; hzHurt(hit, Math.max(1, dmg ?? 1), (dir ? dir.x : 0) * k, (dir ? dir.z : 0) * k, 1.5); } return 'robot'; } } } catch (e) {} return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3, power = 1) { try { if (HD.n && p && power > 0) hzQuery(p.x, p.z, R + .6, i => { const dx = HD.x[i] - p.x, dz = HD.z[i] - p.z, d = Math.hypot(dx, dz); if (d < R + .6 && Math.abs(HD.y[i] - p.y) < R + 1) hzHurt(i, 9, dx / (d || 1) * 8, dz / (d || 1) * 8, 6); }); } catch (e) {} return ex.apply(this, arguments); })(explode);
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { if (HD.n) hzQuery(b.x, b.z, 1.1, i => { if (Math.hypot(b.x - HD.x[i], b.z - HD.z[i]) < .95 && Math.abs(b.y - HD.y[i] - .3) < 1.1) { const px = push ? push.x : 0, pz = push ? push.z : 0; hzHurt(i, 9, px * 9, pz * 9, 4); at = b.clone(); } }); } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
slamImpact = (si => function (p, h = 1) { try { if (HD.n && p) { const RR = 3 + Math.min(4, h * .3); hzQuery(p.x, p.z, RR, i => { const dx = HD.x[i] - p.x, dz = HD.z[i] - p.z, d = Math.hypot(dx, dz); if (d < RR && Math.abs(HD.y[i] - p.y) < 2.5) hzHurt(i, 9, dx / (d || 1) * 10, dz / (d || 1) * 10, 9); }); } } catch (e) {} return si.apply(this, arguments); })(slamImpact);
/* ---- the sandbox: a clean pad in the sky (the numbers are the horde's own) */
function hzBuild() { HD.built = true; const P = player, Y = groundUnder(P.pos.x, P.pos.z, P.pos.y + 1) + 120, S = 90, c = new THREE.Vector3(P.pos.x, Y, P.pos.z);
  const m = new THREE.Mesh(new THREE.BoxGeometry(S, 1, S), new THREE.MeshStandardMaterial({ color: 0x3a3848, roughness: .8, metalness: .2 })); m.position.set(c.x, Y - .5, c.z); m.receiveShadow = true; scene.add(m);
  const st = { min: new THREE.Vector3(c.x - S / 2, Y - 1, c.z - S / 2), max: new THREE.Vector3(c.x + S / 2, Y, c.z + S / 2), m, surf: 'metal' }; STATIC.push(st); HD.pad = { c, Y, S, home: new THREE.Vector3(c.x, Y + .2, c.z), hold: 3 };
  P.pos.copy(HD.pad.home); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.grounded = true; hzRing(50); try { lootToast('HORDE', 0x40e0ff); } catch (e) {} }
function hzPadKeep(dt) { const D = HD.pad, P = player; if (!D) return; D.hold -= dt; if ((D.hold > 0 && P.pos.y < D.Y - 1.5) || P.pos.y < D.Y - 25) { P.pos.copy(D.home); P.vel.set(0, 0, 0); P.safe = D.home.clone(); P.grounded = true; } }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (HD.sb && !HD.built && model && !selecting) hzBuild(); if (HD.pad && !selecting) hzPadKeep(dt); if (HD.n && !selecting) hzTick(dt); else if (HD.mesh.length && !HD.n) for (const M of HD.mesh) if (M) M.count = 0; } catch (e) { if (!HD.err) { HD.err = 1; console.warn('horde', e); } } return r; })(update);
/* (2483, the perf worker: "warm it at load, or the first wave compiles in play") in the sandbox both types are made NOW, one hidden instance each far below,
   so the loader's warm draws them; the first play frame drops them back to 0 (the update hook) */
if (HD.sb) setTimeout(() => { try { for (const ty of [0, 1]) { const M = hzMesh(ty); M.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -400, 0)); M.count = 1; M.instanceMatrix.needsUpdate = true; } } catch (e) { console.warn('horde warm', e); } }, 0);
setTimeout(() => { try { if (typeof aimRegister === 'function') aimRegister(1, 'horde', add => { for (const [, i] of _hzA) if (HD.alive[i]) { const ty = HD.ty[i], j = i; add(() => new THREE.Vector3(HD.x[j], HD.y[j] + (ty ? 0 : .25), HD.z[j]), HD.r[ty], { hd: j }); } }); } catch (e) {}
  if (window.JAX) window.JAX.horde = { HD, ring: hzRing, spawn: hzSpawn, clear: () => { for (let i = 0; i < HD.cap; i++) hzFree(i); }, hurt: hzHurt, near: () => _hzA.map(a => a[1]), slam: (h = 3) => slamImpact(player.pos.clone(), h) };
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { let t = ''; try { if (HD.n) t = 'HORDE ' + HD.n + ' · ' + HD.ms.toFixed(2) + ' ms'; } catch (e) {} return fc.call(this, fps, worst, t ? (more ? more + ' · ' + t : t) : more); })(fpsChip);
  if (typeof perfRow !== 'function') return; for (const n of [25, 50, 100, 200]) { const b = document.createElement('button'); b.textContent = 'HORDE: SPAWN ' + n; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); hzRing(n); }); perfRow('DEBUG', b); }
  const c = document.createElement('button'); c.textContent = 'HORDE: CLEAR'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); for (let i = 0; i < HD.cap; i++) hzFree(i); }); perfRow('DEBUG', c); }, 0);
