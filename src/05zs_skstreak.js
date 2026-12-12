// ---------------------------------------------------------------- SKATE SPEED STREAKS (build 1673, Colin: anime-style motion lines when she skates fast; subtle). Reads the skates
// (05z, not edited): P.sk (on the blades), P.sk.boostK (the eased boost), her velocity, and the FOOT bones (the wheels ride under Foot -> ToeBase). Two parts, ONE mesh / ONE draw:
//  * WHEEL STREAKS: each skate's point (Foot..ToeBase midpoint, at the floor) into a ring buffer (SKS.N samples, a SKS.life s trail); a thin FLAT ribbon on the floor behind each
//    wheel, cyan with a white core at the wheel, fading along its age.
//  * SPEED LINES: SKS.L thin lines on a ring round her (radius 1.6-3.2 m, heights .2-2.3 m), laid along her velocity and streaming backward past her, faint; none in the column
//    she stands in (the ring starts outside her), never over her body.
// Strength k = smoothstep(SKS.v0, SKS.v1, speed): nothing below ~8 m/s; the boost brightens it (x SKS.boost). Additive, no texture, no glow ball. Fixed buffers, a draw range.
// Perf LOOK: SKATE STREAKS ON / OFF (jax.skstreak). Debug: JAX.skstreak.
const SKS = { on: (() => { try { return localStorage.getItem('jax.skstreak') !== '0'; } catch (e) { return true; } })(), N: 22, life: .34, w: .035, v0: 8, v1: 17, boost: 1.8, L: 14, k: 0,
  s: [[], []], wi: [0, 0], n: [0, 0], bones: null, lines: [] };
for (const S of SKS.s) for (let i = 0; i < SKS.N; i++) S.push({ t: -9, p: new THREE.Vector3() });
for (let i = 0; i < SKS.L; i++) SKS.lines.push({ a: Math.random() * 6.283, r: 1.6 + Math.random() * 1.6, h: .2 + Math.random() * 2.1, len: 1.2 + Math.random() * 1.8, ph: Math.random(), sp: .8 + Math.random() * .6 });
{ const QW = (SKS.N - 1) * 2 + SKS.L, V = QW * 4, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), idx = [];
  for (let q = 0; q < QW; q++) { const a = q * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('aC', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  G.setIndex(idx); G.setDrawRange(0, 0); SKS.Q = QW;
  SKS.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'attribute vec4 aC; varying vec4 vC; void main() { vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, clamp(vC.a, 0., 1.)); }' });
  SKS.mesh = new THREE.Mesh(G, SKS.mat); SKS.mesh.frustumCulled = false; SKS.mesh.renderOrder = 7; SKS.mesh.userData.noLook = 1; scene.add(SKS.mesh); }
const _skzA = new THREE.Vector3(), _skzB = new THREE.Vector3(), _skzS = new THREE.Vector3(), _skzV = new THREE.Vector3(), _skzU = new THREE.Vector3(0, 1, 0), _skzR = new THREE.Vector3();
function sksBones() { if (typeof model === 'undefined' || !model) return null; if (SKS.bones && SKS.bones.m === model) return SKS.bones; const f = re => { let b = null; model.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  return SKS.bones = { m: model, f: [f(/LeftFoot$/), f(/RightFoot$/)], t: [f(/LeftToeBase$/), f(/RightToeBase$/)] }; }
function sksTick(dt) { const P = player, G = SKS.mesh.geometry; let c = 0;
  const sk = SKS.on && P.sk && !P.kd && !selecting, v = sk ? Math.hypot(P.vel.x, P.vel.z) : 0, bk = sk ? (P.sk.boostK || 0) : 0;
  const kT = sk ? THREE.MathUtils.smoothstep(v, SKS.v0, SKS.v1) * (1 + (SKS.boost - 1) * bk) : 0; SKS.k += (kT - SKS.k) * (1 - Math.exp(-dt * 8)); const k = SKS.k;
  const B = sk ? sksBones() : null, gy = P.pos.y + .025;
  if (B && k > .02) for (let s = 0; s < 2; s++) { const fb = B.f[s], tb = B.t[s]; if (!fb) continue; fb.getWorldPosition(_skzA); if (tb) { tb.getWorldPosition(_skzB); _skzA.lerp(_skzB, .5); }
    if (_skzA.y - P.pos.y > .35) continue; /* a foot off the floor (a jump / a kick) leaves no line */ const S = SKS.s[s][SKS.wi[s]]; S.t = clock; S.p.set(_skzA.x, gy, _skzA.z); SKS.wi[s] = (SKS.wi[s] + 1) % SKS.N; SKS.n[s] = Math.min(SKS.N, SKS.n[s] + 1); }
  if (k <= .02) { G.setDrawRange(0, 0); SKS.n = [0, 0]; return; }
  const pa = G.attributes.position.array, ca = G.attributes.aC.array, put = (p, r, g, b, a) => { pa.set([p.x, p.y, p.z], c * 3); ca.set([r, g, b, a], c * 4); c++; };
  /* the wheel streaks: flat ribbons on the floor */
  for (let s = 0; s < 2; s++) { const n = SKS.n[s]; while (SKS.n[s] && clock - SKS.s[s][(SKS.wi[s] - SKS.n[s] + SKS.N) % SKS.N].t > SKS.life) SKS.n[s]--; const m = SKS.n[s];
    for (let i = 0; i < m - 1; i++) { const A = SKS.s[s][(SKS.wi[s] - m + i + SKS.N) % SKS.N], Bq = SKS.s[s][(SKS.wi[s] - m + i + 1 + SKS.N) % SKS.N];
      _skzV.subVectors(Bq.p, A.p); if (_skzV.lengthSq() < 1e-6) continue; _skzS.crossVectors(_skzV, _skzU).normalize();
      const ua = 1 - (clock - A.t) / SKS.life, ub = 1 - (clock - Bq.t) / SKS.life, wa = SKS.w * (.4 + .6 * ua), wb = SKS.w * (.4 + .6 * ub);
      const ca0 = [.35 + .9 * ua * ua, 1.6 + .6 * ua * ua, 2.2], cb0 = [.35 + .9 * ub * ub, 1.6 + .6 * ub * ub, 2.2], aa = ua * ua * k * .6, ab = ub * ub * k * .6;
      put(_skzB.copy(A.p).addScaledVector(_skzS, wa), ...ca0, aa); put(_skzB.copy(A.p).addScaledVector(_skzS, -wa), ...ca0, aa);
      put(_skzB.copy(Bq.p).addScaledVector(_skzS, wb), ...cb0, ab); put(_skzB.copy(Bq.p).addScaledVector(_skzS, -wb), ...cb0, ab); } }
  /* the speed lines: thin streaks on a ring round her, along -velocity, streaming back */
  _skzV.set(P.vel.x, 0, P.vel.z); const vl = _skzV.length(); if (vl > .5) { _skzV.divideScalar(vl); _skzR.crossVectors(_skzV, _skzU).normalize();
    const camF = camera.getWorldDirection(_skzA).clone();
    for (const Ln of SKS.lines) { const f = ((clock * Ln.sp * (vl / 10) + Ln.ph) % 1), along = 3.2 - f * 7.5, side = Math.cos(Ln.a) * Ln.r, up = Ln.h;
      const p0 = _skzB.set(P.pos.x, P.pos.y + up, P.pos.z).addScaledVector(_skzR, side).addScaledVector(_skzV, along); const fade = Math.sin(f * Math.PI) * k * .32 * (Math.abs(side) > 1.4 ? 1 : 0);
      if (fade <= .002) continue; const tail = p0.clone().addScaledVector(_skzV, -Ln.len * (.6 + .4 * k)), wd = .02, n = _skzS.crossVectors(_skzV, camF).normalize().multiplyScalar(wd);
      put(p0.clone().add(n), 1.4, 2.2, 2.6, fade); put(p0.clone().sub(n), 1.4, 2.2, 2.6, fade); put(tail.clone().add(n), .4, 1.2, 2, 0); put(tail.clone().sub(n), .4, 1.2, 2, 0); } }
  G.attributes.position.needsUpdate = true; G.attributes.aC.needsUpdate = true; G.setDrawRange(0, (c / 4) * 6); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { sksTick(dt); } catch (e) {} return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.skstreak = SKS; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKATE STREAKS: ' + (SKS.on ? 'ON (wheel streaks + speed lines over ~8 m/s)' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKS.on = !SKS.on; lb(); try { localStorage.setItem('jax.skstreak', SKS.on ? '1' : '0'); } catch (er) {} }); perfRow('LOOK', b); }, 0);
