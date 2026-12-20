// ---------------------------------------------------------------- SKY SHIPS IN 3-D (Colin, Dec 20: he pushed models/vehicles/spaceship_01..05.glb -- "so we don't have to use
// the images any more. They can actually fly around ... and be 3-D"). His five low-poly ships (tools/ship_prep.mjs: Draco + a 1024 base colour, the .k2.glb KTX2 copies)
// fly real LANES through the sky over the city / the hub: straight lines at a few headings + heights, each ship gliding along its lane at its own speed, banking a
// little, a slow bob; a lane's along-track position is the world's (true speed over the ground), wrapped in a window round the camera so the sky never empties;
// its sideways offset follows the camera at SKY3.par (a hair of parallax, like the sprite ring). ONE InstancedMesh per model (5 draws) + ONE Points draw for the
// RUNNING LIGHTS (red port / green starboard / a white strobe; night only). The old 2-D traffic sprites (00c SKT) stay as the FAR layer: pushed out to SKY3.farK x
// their distance (a smaller angular size), they read as the traffic beyond. Built off screen + warmed at load (no compile in play). Perf LOOK: SKY SHIPS 3-D ON / OFF.
var SKY3 = { on: (() => { try { return localStorage.getItem('jax.skyships') !== 'OFF'; } catch (e) { return true; } })(), par: .97, win: 700, farK: 2.3, farS: 1.35,
  /* per model: file, length m, yaw offset (rad: its nose onto +z), lift y (its belly at 0) */
  M: [{ f: 'spaceship_01', L: 16, yaw: 0, spin: .25 }, { f: 'spaceship_02', L: 28, yaw: Math.PI / 2 }, { f: 'spaceship_03', L: 34, yaw: Math.PI / 2 }, { f: 'spaceship_04', L: 14, yaw: null }, { f: 'spaceship_05', L: 18, yaw: Math.PI / 2 }],
  /* lanes: [heading rad, sideways offset m (from the camera), height m, speed m/s, model per ship..., spacing m] */
  LN: [[.35, -140, 120, 22, [1, 3, 4], 260], [.35 + Math.PI, 120, 150, 16, [2, 0, 1], 320], [1.95, 60, 95, 30, [3, 4, 3], 230], [1.95 + Math.PI, -220, 175, 12, [2, 1], 380],
       [-.9, 260, 210, 9, [0, 2], 420], [2.8, -60, 70, 26, [4, 3], 300]],
  meshes: [], ships: [], lights: null, ready: false, n: 0, dbg: {} };
function sk3Load() { if (SKY3.loading || typeof gltfLoader === 'undefined' || BACKDROP !== 'SKYLINE' || (typeof MEMSAFE !== 'undefined' && MEMSAFE.low)) return; SKY3.loading = true;
  Promise.all(SKY3.M.map(D => gltfLoader.loadAsync('./models/vehicles/' + D.f + '.glb?v=' + BUILD).then(g => { let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; }); return src; }).catch(e => { console.warn('sky ship', D.f, e); return null; })))
    .then(list => { list.forEach((src, i) => { if (src) sk3Build(i, src); }); sk3Lanes(); sk3Lights(); SKY3.ready = true; sk3Far(); try { for (const m of SKY3.meshes) if (m) { if (typeof pickWarm === 'function') pickWarm(m); else renderer.compile(m, camera, scene); } if (SKY3.lights) renderer.compile(SKY3.lights, camera, scene); } catch (e) {} }); }
function sk3Build(i, src) { const D = SKY3.M[i], g = src.geometry.clone(); g.computeBoundingBox();
  /* its nose onto +z: a set yaw, or (04, yawed in its file) the long axis of its plan, the end farther from its +x engines first */
  let yaw = D.yaw; if (yaw === null) { const p = g.attributes.position; let sxx = 0, szz = 0, sxz = 0, n = p.count; for (let k = 0; k < n; k++) { const x = p.getX(k), z = p.getZ(k); sxx += x * x; szz += z * z; sxz += x * z; } const a = .5 * Math.atan2(2 * sxz, sxx - szz); yaw = Math.PI / 2 - a; let s = 0; for (let k = 0; k < n; k++) s += Math.pow(p.getX(k) * Math.cos(a) + p.getZ(k) * Math.sin(a), 3); if (s < 0) yaw += Math.PI; }
  g.rotateY(yaw); g.computeBoundingBox(); const bb = g.boundingBox, len = Math.max(bb.max.z - bb.min.z, bb.max.x - bb.min.x, 1e-3), k = D.L / len; g.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2); g.scale(k, k, k); g.computeBoundingSphere();
  const mat = src.material.clone(); mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0, 0, 0); mat.fog = true; D.mat = mat; D.yawK = +yaw.toFixed(2);
  const cnt = SKY3.LN.reduce((s, L) => s + L[4].filter(x => x === i).length, 0) || 1, m = new THREE.InstancedMesh(g, mat, cnt); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.noLook = true; m.name = 'sky ship ' + D.f; m.renderOrder = -3.8;
  scene.add(m); SKY3.meshes[i] = m; }
function sk3Lanes() { SKY3.ships = []; SKY3.LN.forEach(([hd, off, y, v, models, gap], li) => models.forEach((mi, j) => { if (!SKY3.meshes[mi]) return; SKY3.ships.push({ li, mi, s0: j * gap + li * 97, hd, off: off + (j % 2 ? 18 : -12), y: y + (j % 3) * 14, v: v * (1 + .06 * j), ph: li * 1.7 + j * 2.3, L: SKY3.M[mi].L, idx: 0 }); })); SKY3.n = SKY3.ships.length; }
function sk3Lights() { const n = SKY3.ships.length * 3, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tx = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const m = SKY3.lights = new THREE.Points(g, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: true, map: tx, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  m.frustumCulled = false; m.userData.noLook = true; m.renderOrder = -3.7; scene.add(m); }
const _sk3M = new THREE.Matrix4(), _sk3Q = new THREE.Quaternion(), _sk3E = new THREE.Euler(0, 0, 0, 'YXZ'), _sk3P = new THREE.Vector3(), _sk3S = new THREE.Vector3(1, 1, 1), _sk3V = new THREE.Vector3();
function sk3Tick() { const on = SKY3.on && SKY3.ready && BACKDROP === 'SKYLINE' && !selecting; for (const m of SKY3.meshes) if (m) m.visible = on; if (SKY3.lights) SKY3.lights.visible = on && MTNU.uNight.value > .05; if (!on) return;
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
function sk3Far() { if (typeof SKT === 'undefined' || !SKT.mesh) return; const g = SKT.mesh.geometry, aL = g.attributes.aL, aM = g.attributes.aM, on = SKY3.on && SKY3.ready;
  if (!SKY3.base) SKY3.base = { L: aL.array.slice(), M: aM.array.slice() };
  for (let i = 0; i < aL.count; i++) { const k = on ? SKY3.farK : 1, s = on ? SKY3.farS : 1; aL.array[i * 4 + 1] = SKY3.base.L[i * 4 + 1] * k; aL.array[i * 4 + 2] = SKY3.base.L[i * 4 + 2] * (on ? 1.6 : 1); aL.array[i * 4 + 3] = SKY3.base.L[i * 4 + 3] / k; aM.array[i * 4] = SKY3.base.M[i * 4] * s; aM.array[i * 4 + 1] = SKY3.base.M[i * 4 + 1] * s; }
  aL.needsUpdate = true; aM.needsUpdate = true; }
if (typeof hznTick === 'function') hznTick = (f => function () { const r = f.apply(this, arguments); try { sk3Tick(); } catch (e) { if (!SKY3.err) { SKY3.err = 1; console.warn('sky ships', e); } } return r; })(hznTick);
setTimeout(() => { try { sk3Load(); } catch (e) { console.warn('sky ships load', e); } if (window.JAX) window.JAX.sks = SKY3; if (typeof perfRow !== 'function' || BACKDROP !== 'SKYLINE') return;
  const b = document.createElement('button'), lb = () => b.textContent = 'SKY SHIPS 3-D: ' + (SKY3.on ? 'ON (' + SKY3.n + ' ships on ' + SKY3.LN.length + ' lanes, ' + SKY3.meshes.filter(Boolean).length + ' + 1 draws; the sprites = the far layer)' : 'OFF (the sprite traffic only)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKY3.on = !SKY3.on; try { localStorage.setItem('jax.skyships', SKY3.on ? 'ON' : 'OFF'); } catch (er) {} sk3Far(); lb(); }); perfRow('LOOK', b); setInterval(() => { if (b.isConnected && b.offsetParent) lb(); }, 2000); }, 0);
