// ---------------------------------------------------------------- SKY LIFE (build 947, his: "I need more things for the background -- big robotic alien
// sky things in the sky... it'd be cool in the background with MOVING tentacles... more towers, flying ships -- so the background feels very large, with a
// lot of movement and things going on"). A LIST of far sky pieces (SKYLIFE.rows: model, size, distance, height, path speed, sway), each row ONE instanced
// draw for all its copies, unlit-ish in the sky's palette and hazed toward the fog so it reads far, its glowing bits (the bright texels of its own texture)
// pulsing on its own surface -- no glow balls. The squid first: tens of metres, ~420 m out and ~200 m up (beyond the city, over the horizon ranges + bluffs, in front of the pano; under the camera's 700 m far plane at the slider's max),
// drifting on a slow loop round her with a bob and a lazy turn, its curled tentacles UNDULATING by a vertex wave (phase-delayed, growing with the
// distance from the body's core): no rig for the far version. Follows the camera like the rest of the backdrop; an instance out of view is not drawn,
// a row with none in view is asleep (no update). Perf: SKY LIFE ON / OFF, SKY LIFE COUNT, SKY LIFE DISTANCE. Later (not now): the squid as an ENEMY needs a rig.
const SKYLIFE = { on: true, count: 3, dist: 1, g: new THREE.Group(), live: [], t: 0,
  rows: [
    /* model, size (m, its longest side), dist (m from her), y (m), speed (m/s along its loop), sway: amp (local units) / wave count / rate, core (local: the
       body's centre the tentacles grow from) + rad (the body's radius: no sway inside it), max copies, its accent colour, glow threshold */
    { id: 'squid', file: 'models/enemies/enemy_squid_01.glb', size: 90, dist: 420, y: 205, bob: 10, speed: 5, sway: [.075, 2.6, 1.1], core: [0, .52, .2], rad: .3, max: 4, glow: [1.0, .35, .9], gth: .55 },
    // drop-ins later: { id: 'ship', file: 'models/sky/ship_01.glb', size: 120, dist: 520, y: 160, speed: 12, sway: [0, 0, 0], ... }, towers ({ speed: 0 }) ...
  ] };
try { const s = JSON.parse(localStorage.getItem('jax.skylife') || 'null'); if (s) { SKYLIFE.on = s.on !== false; SKYLIFE.count = Math.max(0, Math.min(4, s.count ?? 3)); SKYLIFE.dist = Math.max(.6, Math.min(1.4, s.dist ?? 1)); } } catch (e) {}
const skyLifeSave = () => { try { localStorage.setItem('jax.skylife', JSON.stringify({ on: SKYLIFE.on, count: SKYLIFE.count, dist: SKYLIFE.dist })); } catch (e) {} };
SKYLIFE.g.name = 'skylife'; scene.add(SKYLIFE.g);
function skyLifeMat(R, map) { return new THREE.ShaderMaterial({ fog: false, toneMapped: true, side: THREE.DoubleSide, transparent: true, depthWrite: true,   /* drawn in the transparent pass AFTER the night dome (r 420, renderOrder -3, no depth) + aurora (-2): their stars would paint over it; the peaks still hide it (they write depth) */
  uniforms: { map: { value: map }, uT: { value: 0 }, uFog: { value: new THREE.Color() }, uNight: { value: 0 }, uHaze: { value: .42 }, uSway: { value: new THREE.Vector3(...R.sway) },
    uCore: { value: new THREE.Vector3(...R.core) }, uRad: { value: R.rad }, uGlow: { value: new THREE.Vector3(...R.glow) }, uGth: { value: R.gth } },
  vertexShader: `uniform float uT, uRad; uniform vec3 uSway, uCore; varying vec2 vU; varying float vW, vPh, vY;
    void main() { vU = uv; vec3 p = position; float ph = float(gl_InstanceID) * 2.17; vPh = ph;
      float d = distance(p, uCore), w = smoothstep(uRad, uRad + .45, d); vW = w;                    /* 0 on the body, 1 out along the tentacles */
      float a = d * uSway.y * 6.2832 - uT * uSway.z * 6.2832 + ph + atan(p.x, p.y - uCore.y) * 1.5; /* a wave travelling out each tentacle, each one offset */
      p.x += sin(a) * uSway.x * w; p.y += cos(a * .9 + 1.3) * uSway.x * .7 * w; p.z += sin(a * .7 + 2.1) * uSway.x * .35 * w;
      p += (p - uCore) * (1. - w) * .035 * sin(uT * 1.3 + ph);                                      /* the body breathes */
      vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.); vY = wp.y; gl_Position = projectionMatrix * viewMatrix * wp; }`,
  fragmentShader: `uniform sampler2D map; uniform float uT, uNight, uHaze, uGth; uniform vec3 uFog, uGlow; varying vec2 vU; varying float vW, vPh, vY;
    void main() { vec4 tx = texture2D(map, vU); vec3 c = tx.rgb; float l = max(c.r, max(c.g, c.b));
      vec3 base = c * mix(vec3(.8, .74, .85), vec3(.62, .56, .8), uNight);                          /* unlit-ish, in the sky's palette: dim at night */
      float hot = smoothstep(uGth, uGth + .25, l);                                                   /* its own bright bits (the eye, the pods, the stripes) */
      float pulse = .55 + .45 * sin(uT * 2.2 + vPh + vU.y * 9.);                                     /* pulsing along its own surface */
      base += c * hot * (1.2 + 2.2 * pulse) * mix(.6, 1.4, uNight) + uGlow * hot * pulse * .25 * vW;
      base = mix(base, uFog, uHaze * (1. - hot * .55));                                              /* far away: hazed toward the fog, its glows cut through */
      gl_FragColor = vec4(base, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); }
setTimeout(() => { for (const R of SKYLIFE.rows) gltfLoader.load(R.file + '?v=' + BUILD, g => { let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return;
    const geo = src.geometry.clone(); geo.computeBoundingBox(); const bb = geo.boundingBox, sz = new THREE.Vector3(); bb.getSize(sz); const k = R.size / Math.max(sz.x, sz.y, sz.z);
    const map = src.material.map || null; if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
    const m = new THREE.InstancedMesh(geo, skyLifeMat(R, map), R.max); m.frustumCulled = false; m.count = 0; m.renderOrder = -1; m.userData.noLook = true; m.castShadow = m.receiveShadow = false;
    const L = { R, m, k, r: Math.max(sz.x, sz.y, sz.z) * k * .7, seeds: Array.from({ length: R.max }, (_, i) => ({ a0: i * 6.2832 / R.max + .4, t0: i * 37.1 })) };
    SKYLIFE.g.add(m); SKYLIFE.live.push(L); try { if (typeof pickWarm === 'function') pickWarm(m); else renderer.compile(m, camera, scene); } catch (e) {} /* (1059) BOTH render paths against the scene's lights (05g pickWarm): alone it compiled a lights-less canvas variant play never draws */ }, undefined, e => console.warn('skylife', R.id, e)); }, 0);
const _slM = new THREE.Matrix4(), _slQ = new THREE.Quaternion(), _slE = new THREE.Euler(), _slP = new THREE.Vector3(), _slS = new THREE.Vector3(), _slF = new THREE.Frustum(), _slPM = new THREE.Matrix4(), _slB = new THREE.Sphere();
function skyLifeTick(dt) { const G = SKYLIFE.g; G.visible = SKYLIFE.on && SKYLIFE.live.length > 0; if (!G.visible) return; SKYLIFE.t += dt; const T = SKYLIFE.t, cp = camera.position;
  G.position.set(cp.x, 0, cp.z); G.updateMatrixWorld(); _slPM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _slF.setFromProjectionMatrix(_slPM);
  for (const L of SKYLIFE.live) { const R = L.R, m = L.m, n = Math.min(SKYLIFE.count, R.max), D = R.dist * SKYLIFE.dist; let v = 0;
    for (let i = 0; i < n; i++) { const S = L.seeds[i], t = T + S.t0, w = R.speed / D;                                /* angular speed round her */
      const a = S.a0 + t * w, rr = D * (1 + .07 * Math.sin(t * .031 + i)), y = R.y * (D / R.dist) ** .5 + R.bob * Math.sin(t * .23 + i * 1.7) + 18 * Math.sin(t * .041 + i * 2.3);
      _slP.set(Math.sin(a) * rr, y, Math.cos(a) * rr); _slB.set(_slS.copy(_slP).add(G.position), L.r * 1.3); if (!_slF.intersectsSphere(_slB) && !(typeof DBG !== 'undefined' && DBG.camHook)) continue;   /* out of view: not drawn (a debug camera hook moves the view after this) */
      const head = a + Math.PI / 2 + .35 * Math.sin(t * .05 + i);                                                       /* swimming along its loop, a lazy turn */
      _slE.set(.12 * Math.sin(t * .23 + i * 1.7 + 1.2), head, .08 * Math.sin(t * .17 + i)); _slQ.setFromEuler(_slE);
      m.setMatrixAt(v++, _slM.compose(_slP, _slQ, _slS.setScalar(L.k))); }
    m.count = v; if (!v) continue; m.instanceMatrix.needsUpdate = true;                                                   /* none in view: asleep */
    const U = m.material.uniforms; U.uT.value = T; U.uFog.value.copy(scene.fog ? scene.fog.color : U.uFog.value); U.uNight.value = TIME.f; U.uHaze.value = .3 * (D / 420) ** .5; } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'SKY LIFE ' + (SKYLIFE.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKYLIFE.on = !SKYLIFE.on; skyLifeSave(); lb(); }); perfRow('LOOK', b);
  const c = document.createElement('button'), lc = () => c.textContent = 'SKY LIFE COUNT ' + SKYLIFE.count; lc();
  c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SKYLIFE.count = (SKYLIFE.count + 1) % 5; skyLifeSave(); lc(); }); perfRow('LOOK', c);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = .6; i.max = 1.4; i.step = .05; i.value = SKYLIFE.dist; i.style.flex = '1';
  const ld = () => t.textContent = 'SKY LIFE DISTANCE ' + Math.round(420 * SKYLIFE.dist) + ' m'; ld();
  for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
  i.addEventListener('input', () => { SKYLIFE.dist = +i.value; ld(); skyLifeSave(); }); r.append(t, i); perfRow('LOOK', r);
  if (window.JAX) window.JAX.skylife = SKYLIFE; }, 0);
