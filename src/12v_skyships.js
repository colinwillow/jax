// ---------------------------------------------------------------- SKY SHIPS IN 3-D (Colin, Dec 20: he pushed models/vehicles/spaceship_01..05.glb -- "so we don't have to use
// the images any more. They can actually fly around ... and be 3-D"). His five low-poly ships (tools/ship_prep.mjs: Draco + a 1024 base colour, the .k2.glb KTX2 copies)
// fly real LANES through the sky over the city / the hub: straight lines at a few headings + heights, each ship gliding along its lane at its own speed, banking a
// little, a slow bob; a lane's along-track position is the world's (true speed over the ground), wrapped in a window round the camera so the sky never empties;
// its sideways offset follows the camera at SKY3.par (a hair of parallax, like the sprite ring). ONE InstancedMesh per model (5 draws) + ONE Points draw for the
// RUNNING LIGHTS (red port / green starboard / a white strobe; night only). The old 2-D traffic sprites (00c SKT) stay as the FAR layer: pushed out to SKY3.farK x
// their distance (a smaller angular size), they read as the traffic beyond. Built off screen + warmed at load (no compile in play). Perf LOOK: SKY SHIPS 3-D ON / OFF.
var SKY3 = { noSprites: true, on: (() => { try { return localStorage.getItem('jax.skyships') !== 'OFF'; } catch (e) { return true; } })(), par: .97, win: 700, farK: 2.3, farS: 1.35,
  /* per model: file, length m, yaw offset (rad: its nose onto +z), lift y (its belly at 0) */
  M: [{ f: 'spaceship_01', L: 16, yaw: 0, spin: .25 }, { f: 'spaceship_02', L: 28, yaw: Math.PI / 2 }, { f: 'spaceship_03', L: 34, yaw: Math.PI / 2 }, { f: 'spaceship_04', L: 14, yaw: null }, { f: 'spaceship_05', L: 18, yaw: Math.PI / 2 }],
  /* lanes: [heading rad, sideways offset m (from the camera), height m, speed m/s, model per ship..., spacing m] */
  LN: [[.35, -140, 120, 22, [1, 3, 4], 260], [.35 + Math.PI, 120, 150, 16, [2, 0, 1], 320], [1.95, 60, 95, 30, [3, 4, 3], 230], [1.95 + Math.PI, -220, 175, 12, [2, 1], 380],
       [-.9, 260, 210, 9, [0, 2], 420], [2.8, -60, 70, 26, [4, 3], 300],
       /* (2387) the FAR lanes (they replace the old 2-D sprite traffic): 380-620 m out, higher, slower */ [1.2, 420, 240, 14, [2, 1], 520], [1.2 + Math.PI, -480, 200, 11, [3, 2], 560], [-.4, -600, 260, 8, [1, 0], 640], [2.4, 560, 180, 16, [4, 2], 540]],
  meshes: [], ships: [], lights: null, ready: false, n: 0, dbg: {} };
function sk3Load() { if (SKY3.loading || typeof gltfLoader === 'undefined' || (typeof MEMSAFE !== 'undefined' && MEMSAFE.low)) return; SKY3.loading = true;
  Promise.all(SKY3.M.map(D => gltfLoader.loadAsync('./models/vehicles/' + D.f + '.glb?v=' + BUILD).then(g => { let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; }); return src; }).catch(e => { console.warn('sky ship', D.f, e); return null; })))
    .then(list => { list.forEach((src, i) => { if (src) sk3Build(i, src); }); sk3Lanes(); sk3Lights(); SKY3.ready = true; sk3Far(); try { padsPrep(); } catch (e) { console.warn('sky ship pads', e); } try { for (const m of SKY3.meshes) if (m) { if (typeof pickWarm === 'function') pickWarm(m); else renderer.compile(m, camera, scene); } if (SKY3.lights) renderer.compile(SKY3.lights, camera, scene); } catch (e) {} }); }
function sk3Build(i, src) { const D = SKY3.M[i], g = src.geometry.clone(); g.computeBoundingBox();
  /* its nose onto +z: a set yaw, or (04, yawed in its file) the long axis of its plan, the end farther from its +x engines first */
  let yaw = D.yaw; if (yaw === null) { const p = g.attributes.position; let sxx = 0, szz = 0, sxz = 0, n = p.count; for (let k = 0; k < n; k++) { const x = p.getX(k), z = p.getZ(k); sxx += x * x; szz += z * z; sxz += x * z; } const a = .5 * Math.atan2(2 * sxz, sxx - szz); yaw = Math.PI / 2 - a; let s = 0; for (let k = 0; k < n; k++) s += Math.pow(p.getX(k) * Math.cos(a) + p.getZ(k) * Math.sin(a), 3); if (s < 0) yaw += Math.PI; }
  g.rotateY(yaw); g.computeBoundingBox(); const bb = g.boundingBox, len = Math.max(bb.max.z - bb.min.z, bb.max.x - bb.min.x, 1e-3), k = D.L / len; g.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2); g.scale(k, k, k); g.computeBoundingSphere(); g.computeBoundingBox(); D.bot = g.boundingBox.min.y; D.hw = (g.boundingBox.max.x - g.boundingBox.min.x) / 2; D.geo = g;
  const mat = src.material.clone(); mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0, 0, 0); mat.fog = true; D.mat = mat; D.yawK = +yaw.toFixed(2);
  const cnt = SKY3.LN.reduce((s, L) => s + L[4].filter(x => x === i).length, 0) || 1, m = new THREE.InstancedMesh(g, mat, cnt); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.noLook = true; m.name = 'sky ship ' + D.f; m.renderOrder = -3.8;
  scene.add(m); SKY3.meshes[i] = m; }
function sk3Lanes() { SKY3.ships = []; SKY3.LN.forEach(([hd, off, y, v, models, gap], li) => models.forEach((mi, j) => { if (!SKY3.meshes[mi]) return; SKY3.ships.push({ li, mi, s0: j * gap + li * 97, hd, off: off + (j % 2 ? 18 : -12), y: y + (j % 3) * 14, v: v * (1 + .06 * j), ph: li * 1.7 + j * 2.3, L: SKY3.M[mi].L, idx: 0 }); })); SKY3.n = SKY3.ships.length; }
function sk3Lights() { const n = SKY3.ships.length * 3, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tx = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const m = SKY3.lights = new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: true, map: tx, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  m.frustumCulled = false; m.userData.noLook = true; m.renderOrder = -3.7; scene.add(m); }
const _sk3M = new THREE.Matrix4(), _sk3Q = new THREE.Quaternion(), _sk3E = new THREE.Euler(0, 0, 0, 'YXZ'), _sk3P = new THREE.Vector3(), _sk3S = new THREE.Vector3(1, 1, 1), _sk3V = new THREE.Vector3();
function sk3Tick() { sk3Arena(); const on = SKY3.on && SKY3.ready && BACKDROP === 'SKYLINE' && !selecting; if (SKY3.noSprites && SKY3.on && SKY3.ready && typeof SKT !== 'undefined' && SKT.mesh) SKT.mesh.visible = false;   /* (2387, Colin: 'why are there images when we have 3-D ships?') the 2-D sprite traffic goes when the 3-D ships are up */ for (const m of SKY3.meshes) if (m) m.visible = on; if (SKY3.lights) SKY3.lights.visible = on && MTNU.uNight.value > .05; if (!on) return;
  const t = performance.now() / 1000, cx = camera.position.x, cz = camera.position.z, night = MTNU.uNight.value, cnt = SKY3.meshes.map(() => 0), W = SKY3.win;
  const lp = SKY3.lights.geometry.attributes.position, lc = SKY3.lights.geometry.attributes.color; let li = 0;
  for (const S of SKY3.ships) { const fx = Math.sin(S.hd), fz = Math.cos(S.hd), rx = fz, rz = -fx, ca = cx * fx + cz * fz, cl = cx * rx + cz * rz;   /* the camera along / across the lane */
    let a = S.s0 + S.v * t; a = ((a - ca + W) % (2 * W) + 2 * W) % (2 * W) - W + ca;   /* along: the world's, wrapped round her */
    const l = S.off + cl * SKY3.par, bob = Math.sin(t * .5 + S.ph) * 1.6, sway = Math.sin(t * .23 + S.ph) * 6;
    _sk3P.set(fx * a + rx * (l + sway), S.y + bob, fz * a + rz * (l + sway));
    const M = SKY3.M[S.mi]; _sk3E.set(Math.sin(t * .4 + S.ph) * .03, M.spin ? t * M.spin + S.ph : S.hd, M.spin ? 0 : -Math.cos(t * .23 + S.ph) * .1); _sk3Q.setFromEuler(_sk3E);   /* a bank into its sway; the saucer turns slowly */
    _sk3M.compose(_sk3P, _sk3Q, _sk3S); const m = SKY3.meshes[S.mi]; m.setMatrixAt(cnt[S.mi]++, _sk3M);
    /* running lights: port red / starboard green at the beam's ends, a white strobe at the tail */
    const hw = S.L * .36, tl = S.L * .5; for (const [ox, oz, r, gg, b, blink] of [[-hw, 0, 1, .12, .1, 0], [hw, 0, .1, 1, .3, 0], [0, -tl, 1, 1, 1, 1]]) { _sk3V.set(ox, .1 * S.L * .1, oz).applyQuaternion(_sk3Q).add(_sk3P); lp.setXYZ(li, _sk3V.x, _sk3V.y, _sk3V.z);
      const k = night * (blink ? ((t * 1.3 + S.ph) % 1 < .12 ? 1.6 : 0) : .9); lc.setXYZ(li, r * k, gg * k, b * k); li++; } }
  SKY3.meshes.forEach((m, i) => { if (!m) return; m.count = cnt[i]; m.instanceMatrix.needsUpdate = true; const D = SKY3.M[i]; if (D.mat) D.mat.emissive.setScalar(.35 * night); });
  lp.needsUpdate = true; lc.needsUpdate = true; }
/* the old sprite traffic becomes the FAR layer while the 3-D ships fly (00c SKT: its lanes x SKY3.farK out, its sprites x SKY3.farS) */
function sk3Far() { if (typeof SKT === 'undefined' || !SKT.mesh) return; if (SKY3.noSprites) return;   /* (2387) the sprites are OFF while the 3-D ships fly (sk3Tick): no push-out */ const g = SKT.mesh.geometry, aL = g.attributes.aL, aM = g.attributes.aM, on = SKY3.on && SKY3.ready;
  if (!SKY3.base) SKY3.base = { L: aL.array.slice(), M: aM.array.slice() };
  for (let i = 0; i < aL.count; i++) { const k = on ? SKY3.farK : 1, s = on ? SKY3.farS : 1; aL.array[i * 4 + 1] = SKY3.base.L[i * 4 + 1] * k; aL.array[i * 4 + 2] = SKY3.base.L[i * 4 + 2] * (on ? 1.6 : 1); aL.array[i * 4 + 3] = SKY3.base.L[i * 4 + 3] / k; aM.array[i * 4] = SKY3.base.M[i * 4] * s; aM.array[i * 4 + 1] = SKY3.base.M[i * 4 + 1] * s; }
  aL.needsUpdate = true; aM.needsUpdate = true; }
/* (2390) the ARENA's sky traffic: 05y's 14 box hulls (ARNSTAD.sky, orbits in a vertex shader) become his ship models, on the SAME orbits (the shader's formula on the CPU:
   angle a = aO.x + uT * aO.w round the arena centre at radius aO.y, height aO.z + a slow bob), nose along the orbit, a bank into the turn. One InstancedMesh per model
   in the arena's group, sharing SKY3's geometry + material (no new programs). OFF = no ships at all (the hulls stay hidden). */
const ARS = { built: false, ms: [], mi: [], k: .55 }; SKY3.arena = ARS; ARS.stad = () => typeof ARNSTAD !== 'undefined' ? ARNSTAD : null;
function sk3Arena() { const A = typeof ARNSTAD !== 'undefined' ? ARNSTAD.sky : null; if (!A || !A.im.parent) return;
  if (!SKY3.ready) { A.im.visible = SKY3.on; return; }
  if (!ARS.built) { ARS.built = true; const order = [1, 2, 3, 4, 0, 2, 1, 4, 3, 1, 2, 0, 4, 3].filter(i => SKY3.M[i] && SKY3.M[i].geo); if (!order.length) return;
    const cnt = []; for (let i = 0; i < A.n; i++) { const mi = order[i % order.length]; ARS.mi[i] = mi; cnt[mi] = (cnt[mi] || 0) + 1; }
    cnt.forEach((c, mi) => { if (!c) return; const D = SKY3.M[mi], m = new THREE.InstancedMesh(D.geo, D.mat, c); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; m.name = 'arena sky ship ' + D.f; A.im.parent.add(m); ARS.ms[mi] = m;
      try { renderer.compile(m, camera, scene); } catch (e) {} }); }
  A.im.visible = false; const on = SKY3.on; for (const m of ARS.ms) if (m) m.visible = on; if (!on) return;
  const t = ARNSTAD.uT.value, cnt = [], ao = A.ao, night = typeof MTNU !== 'undefined' ? MTNU.uNight.value : 1;
  for (let i = 0; i < A.n; i++) { const mi = ARS.mi[i]; if (mi === undefined) continue; const x0 = ao[i * 4], R = ao[i * 4 + 1], h = ao[i * 4 + 2], w = ao[i * 4 + 3], a = x0 + t * w, D = SKY3.M[mi];
    _sk3P.set(A.cx + Math.cos(a) * R, h + Math.sin(t * .4 + x0 * 5) * 3, A.cz + Math.sin(a) * R);
    const sg = Math.sign(w) || 1, fx = -Math.sin(a) * sg, fz = Math.cos(a) * sg;   /* along the orbit */
    _sk3E.set(Math.sin(t * .4 + x0) * .03, D.spin ? t * D.spin + x0 : Math.atan2(fx, fz), D.spin ? 0 : -sg * .14); _sk3Q.setFromEuler(_sk3E);   /* banked into the turn */
    const k = ARS.k * (1 + (x0 * 3 % 1) * .4); _sk3S.set(k, k, k); _sk3M.compose(_sk3P, _sk3Q, _sk3S); _sk3S.set(1, 1, 1);
    cnt[mi] = (cnt[mi] || 0); ARS.ms[mi].setMatrixAt(cnt[mi]++, _sk3M); }
  ARS.ms.forEach((m, mi) => { if (!m) return; m.count = cnt[mi] || 0; m.instanceMatrix.needsUpdate = true; if (SKY3.M[mi].mat) SKY3.M[mi].mat.emissive.setScalar(.35 * night); }); }
if (typeof hznTick === 'function') hznTick = (f => function () { const r = f.apply(this, arguments); try { sk3Tick(); padsTick(); } catch (e) { if (!SKY3.err) { SKY3.err = 1; console.warn('sky ships', e); } } return r; })(hznTick);
setTimeout(() => { try { sk3Load(); } catch (e) { console.warn('sky ships load', e); } if (window.JAX) { window.JAX.sks = SKY3; SKY3.far = sk3Far; } if (typeof perfRow !== 'function') return;
  const b = document.createElement('button'), lb = () => b.textContent = 'SKY SHIPS 3-D: ' + (SKY3.on ? 'ON (' + SKY3.n + ' ships on ' + SKY3.LN.length + ' lanes, ' + SKY3.meshes.filter(Boolean).length + ' + 1 draws; arena ' + (ARNSTAD && ARNSTAD.sky ? ARNSTAD.sky.n : 0) + ' on orbits)' : 'OFF (no sky ships)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKY3.on = !SKY3.on; try { localStorage.setItem('jax.skyships', SKY3.on ? 'ON' : 'OFF'); } catch (er) {} sk3Far(); lb(); }); perfRow('LOOK', b); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 2000); }, 0);

// ---------------------------------------------------------------- FLIGHT PADS (Colin, Dec 20, step 3: "ships land on and take off from pads"): the World 1 START pads (12s_w1pads W1P.list,
// the kit pad's centre S.c) and the HUB (two plaza spots) each get ONE ship at a time on a loop: APPROACH (a 260 m glide in from its lane height, easing down to a hover
// 16 m over its spot), HOVER (bob, yaw onto the pad), SET DOWN (on its thrusters), PARKED, LIFT OFF, DEPART (climbing out along its heading), a gap, the next model.
// The thrusters are the SHARED THRUSTER FX of 2337 (12s_w1padkit: the kit's additive plume material + its embers) -- here plume-only units under the hull
// (padThr), thrust by state (approach .7 / hover 1.3 / set-down 1.8 / parked 0 / lift 2.4 / depart 1.4 -> .5). Each pad's ship + its plumes are built + warmed at
// load (hidden until used): 0 compiles in play, ~4 draws a pad. Only the pads within PADS.near m of her run. Perf LOOK: SHIP PADS ON / OFF.
var PADS = { on: (() => { try { return localStorage.getItem('jax.shippads') !== 'OFF'; } catch (e) { return true; } })(), near: 600, list: [], models: [0, 3, 4], built: false, n: 0, dbg: {} };
function padThr(parent, D) { if (typeof w1pkMats !== 'function' || typeof w1pkAsm !== 'function') return null; w1pkMats(); const P = w1pkPart(), noz = [], L = D.L, y = D.bot + .3, s = [[.3, .28], [-.3, .28], [.3, -.28], [-.3, -.28]];
  for (const [fx, fz] of s) { const m = w1pkTRS(fx * D.hw * 1.6, y, fz * L, 0, 0); const A = w1pkAsm(); A.add('plume', { L: Math.max(5, L * .42), n: 8 }); P.merge(A.stat, m); noz.push([new THREE.Vector3(0, 0, 0).applyMatrix4(m), new THREE.Vector3(0, -1, 0)]); }
  const meshes = w1pkMeshes(P, parent), add = meshes.find(m => m.material === W1PK.M.add), T = { meshes, nozzles: noz, k: 1, t: 0 };
  T.set = k => { T.k = k; if (add) { add.visible = k > .02; w1pkTint(add, k * .8); } }; T.tick = dt => { T.t += dt; if (typeof w1pkEmbers === 'function') w1pkEmbers(T, parent, noz, dt, (T.k - .6) * .8); }; T.set(1); return T; }
function padSpots() { const out = []; try { if (typeof W1P !== 'undefined') for (const I of W1P.list) if (I.start && I.start.c) out.push({ id: I.sec, c: I.start.c.clone().add(new THREE.Vector3(0, 0, -6)), y: I.start.c.y }); } catch (e) {}
  try { if (typeof HUB !== 'undefined' && GF.kind === 'flat' && !/[?&]sb=/.test(location.search)) for (const [x, z] of [[HUB.x + 34, HUB.z + 26], [HUB.x - 34, HUB.z - 26]]) { const y = floorBelow(x, z, 40); if (isFinite(y) && y > -5) out.push({ id: 'hub' + x, c: new THREE.Vector3(x, y, z), y }); } } catch (e) {}
  return out; }
function padsPrep() { PADS.built = true; padsSync(); }
function padsSync() { const spots = padSpots(); for (const sp of spots) { if (PADS.list.some(P => P.id === sp.id)) continue; const P = { id: sp.id, c: sp.c, y: sp.y, st: 'gap', t: 2 + PADS.list.length * 3.5, mi: PADS.models[PADS.list.length % PADS.models.length], g: new THREE.Group(), hd: Math.random() * 6.28 };
    P.g.visible = false; P.g.userData.noLook = true; scene.add(P.g); for (const mi of PADS.models) { const D = SKY3.M[mi]; if (!D || !D.geo) continue; const o = new THREE.Group(); const m = new THREE.Mesh(D.geo, D.mat); m.castShadow = true; o.add(m); o.visible = false; o.userData.mi = mi; P.g.add(o); o.thr = padThr(o, D); }
    try { P.g.visible = true; for (const o of P.g.children) o.visible = true; P.g.position.set(P.c.x, P.c.y - 400, P.c.z); P.g.updateMatrixWorld(true); renderer.compile(P.g, camera, scene); } catch (e) {} for (const o of P.g.children) o.visible = false; P.g.visible = false;   /* warmed off screen */
    PADS.list.push(P); } PADS.n = PADS.list.length; }
const padSm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _pdA = new THREE.Vector3(), _pdB = new THREE.Vector3();
function padsTick() { if (!PADS.built) return; const dt = Math.min(.05, (performance.now() - (PADS.lt || performance.now())) / 1000); PADS.lt = performance.now(); if ((PADS.sync = (PADS.sync || 0) + dt) > 3) { PADS.sync = 0; padsSync(); }
  for (const P of PADS.list) { const far = camera.position.distanceTo(P.c) > PADS.near; if (!PADS.on || far || selecting) { P.g.visible = false; continue; } P.t -= dt; const D = SKY3.M[P.mi], o = P.g.children.find(c => c.userData.mi === P.mi); if (!o || !D) continue;
    const hov = 16, top = P.y - D.bot + .05, fx = Math.sin(P.hd), fz = Math.cos(P.hd); let x = P.c.x, z = P.c.z, y = top, k = 0, pitch = 0, yaw = P.hd, T0;
    if (P.st === 'gap') { P.g.visible = false; if (P.t <= 0) { P.st = 'approach'; P.t = T0 = 7; P.mi = PADS.models[(PADS.models.indexOf(P.mi) + 1) % PADS.models.length]; P.hd = (P.hd + 1.9) % 6.283; } continue; }
    for (const c of P.g.children) c.visible = c === o; P.g.visible = true; const tt = { approach: 7, hover: 2.6, down: 3.2, parked: 9, lift: 2.6, depart: 6 }[P.st], u = 1 - Math.max(0, P.t) / tt;
    if (P.st === 'approach') { const e = 1 - Math.pow(1 - u, 2.2), d = 260 * (1 - e); x = P.c.x - fx * d; z = P.c.z - fz * d; y = top + hov + (110 - hov) * (1 - padSm(u * 1.15)); k = .7 + .6 * u; pitch = .12 * (1 - u); }
    else if (P.st === 'hover') { y = top + hov + Math.sin(u * 6.28) * .4; k = 1.3; yaw = P.hd + Math.sin(u * 3.14) * .12; }
    else if (P.st === 'down') { y = top + hov * (1 - padSm(u)); k = 1.8 - .8 * u; }
    else if (P.st === 'parked') { y = top; k = u < .08 ? 1 - u / .08 : (u > .88 ? (u - .88) / .12 : 0); }
    else if (P.st === 'lift') { y = top + hov * padSm(u); k = 2.4; }
    else if (P.st === 'depart') { const e = u * u, d = 300 * e; x = P.c.x + fx * d; z = P.c.z + fz * d; y = top + hov + 120 * padSm(u); k = 1.4 - .9 * u; pitch = -.18 * Math.sin(u * 3.14); }
    if (P.t <= 0) { P.st = { approach: 'hover', hover: 'down', down: 'parked', parked: 'lift', lift: 'depart', depart: 'gap' }[P.st]; P.t = P.st === 'gap' ? 5 + Math.random() * 6 : { hover: 2.6, down: 3.2, parked: 9, lift: 2.6, depart: 6 }[P.st]; if (P.st === 'parked') { try { sfxSet && camera.position.distanceTo(P.c) < 60 && sfxSet('land', .25, .7, .8); } catch (e) {} } }
    P.g.position.set(x, y, z); o.rotation.set(pitch, D.spin ? 0 : yaw, 0, 'YXZ'); if (o.thr) { o.thr.set(k); o.thr.tick(dt); } }
}
setTimeout(() => { if (window.JAX) window.JAX.flightPads = PADS;   /* (2400) not JAX.pads: that is the L / R touch-pad debug export */ if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SHIP PADS: ' + (PADS.on ? 'ON (' + PADS.n + ' pads: ships land / take off on thrusters)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PADS.on = !PADS.on; try { localStorage.setItem('jax.shippads', PADS.on ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('LOOK', b); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 3000); }, 0);
