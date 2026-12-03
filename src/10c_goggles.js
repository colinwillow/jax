// ---------------------------------------------------------------- GOGGLES (build 747, his: "a little GOGGLES button under the camera button -- you press
// it and see this x-ray thing. Your whole mission is going around looking for energy sources / power sources... the glowing CYAN is the source.
// A HEAT MAP of the glowing energy sources... HOLOGRAMS of these things through buildings").
// The VIEW: no material changes, no new lights, nothing that recompiles (the 692 freeze lesson): ONE full-screen MULTIPLY quad darkens the world to a
// cool dark blue, ONE additive quad sweeps a scan band down as it comes on; ONE instanced sheet of HEAT GLOWS draws every energy source through walls
// (depthTest off, additive, pulsing): hive generators + beacons + bases (cyan, big), the cyan pickups (power orbs, cores, jet pickups, loot), live enemies
// (faint warm heat). A range (GOG.range m) fades them out with distance: a scanning tool, not a map. All three are built + compiled at boot, drawn
// only while the view is up (asleep when off). Button under the camera button (GOGGLES BUTTON on / off), T key, gamepad D-pad UP; GOGGLES RANGE.
// (build 748) THE WIRES: every generator's hidden power line to the heart it feeds (the same generator -> beacon / base links the hive loop counts on,
// 05d), routed like a buried cable: down into the ground beside the generator, along the city's STREET grid (the chunk-edge streets, x / z = 32k - 16),
// up into the beacon. One merged ribbon mesh (flat runs underground, crossed quads on the risers), through walls, energy PULSES flowing toward what it
// powers; a dead generator's line goes DARK. Rebuilt only when that set changes (a hive loads / unloads, a generator dies).
const GOG = { on: false, k: 0, t: 0, ease: .3, range: 120, max: 200, btn: true, n: 0, pad: false };
try { const r = parseFloat(localStorage.getItem('jax.gogR')); if (r >= 40 && r <= 240) GOG.range = r; GOG.btn = localStorage.getItem('jax.gogBtn') !== '0'; } catch (e) {}
const GOGU = { uK: { value: 0 }, uT: { value: 0 }, uScan: { value: -1 }, uRange: { value: GOG.range }, uCam: { value: new THREE.Vector3() } };
// the tint: dst * tint (multiply), clip-space quad, drawn after everything else in the world
const gogTint = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform float uK; varying vec2 vU;
    void main() { vec3 tint = vec3(.2, .34, .62); float vig = 1. - .35 * length(vU - .5);   /* cool dark blue, a soft vignette */
      gl_FragColor = vec4(mix(vec3(1.), tint * vig, uK), 1.); }` }));
const gogScan = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform float uK, uScan, uT; varying vec2 vU;
    void main() { float d = abs(vU.y - uScan), band = exp(-d * d * 900.) * step(-.5, uScan);                     /* the sweep */
      float lines = (.5 + .5 * sin(vU.y * 900. + uT * 6.)) * .035 * uK;                                       /* faint scanlines while it's up */
      gl_FragColor = vec4(vec3(.25, .95, 1.) * (band * .9 + lines), 1.); }` }));
for (const m of [gogTint, gogScan]) { m.frustumCulled = false; m.visible = false; m.userData.noLook = true; scene.add(m); }
const gogWire = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aS, aOn; uniform vec3 uCam; uniform float uRange; varying float vS, vOn, vF, vX; attribute float aX;
    void main() { vS = aS; vOn = aOn; vX = aX; vec4 w = modelMatrix * vec4(position, 1.); vF = 1. - smoothstep(uRange * .6, uRange, distance(w.xyz, uCam)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uK, uT; varying float vS, vOn, vF, vX;
    void main() { float edge = 1. - abs(vX); edge = edge * edge;                                                    /* a soft core across the ribbon */
      float pulse = pow(fract(vS * .09 - uT * .55), 6.) * 1.6;                                                     /* energy flowing toward the heart */
      vec3 live = vec3(.25, 1.4, 1.7) * (.35 + pulse), dead = vec3(.12, .09, .16);
      gl_FragColor = vec4(mix(dead, live, vOn) * edge * vF * uK, 1.); }` }));
gogWire.frustumCulled = false; gogWire.visible = false; gogWire.renderOrder = 9993; gogWire.userData.noLook = true; scene.add(gogWire);
const GOGW = { sig: '', W: .6, depth: 1.4, grid: 32 };
// one link's path: down beside the generator, along the nearest street line, across on the heart's street line, up into it
function gogRoute(a, b) { const g = GOGW.grid, line = v => Math.round((v + g / 2) / g) * g - g / 2, y = -GOGW.depth, xa = line(a.x), zb = line(b.z);
  return [[a.x, a.y, a.z], [a.x, y, a.z], [xa, y, a.z], [xa, y, zb], [b.x, y, zb], [b.x, y, b.z], [b.x, b.y, b.z]]; }
function gogWires() { if (typeof HIVE === 'undefined') return; let sig = ''; for (const S of HIVE.live) { sig += S.D.id + ':'; for (const H of S.hubs) sig += H.alive ? 1 : 0; sig += ';'; }
  if (sig === GOGW.sig) return; GOGW.sig = sig;
  const P = [], AS = [], AO = [], AX = [], I = [], W = GOGW.W / 2;
  const quad = (p0, p1, s0, s1, on, side) => { const b = P.length / 3; for (const [p, s] of [[p0, s0], [p1, s1]]) for (const x of [-1, 1]) { P.push(p[0] + side[0] * x * W, p[1] + side[1] * x * W, p[2] + side[2] * x * W); AS.push(s); AO.push(on); AX.push(x); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); };
  for (const S of HIVE.live) { const heart = [S.c.x, S.c.y + (S.D.style ? 2 : 5), S.c.z];
    for (const H of S.hubs) { if (!H.b0) continue; const pts = gogRoute(H.b0, { x: heart[0], y: heart[1], z: heart[2] }), on = H.alive ? 1 : 0; let s = 0;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < .01) continue;
        if (Math.abs(b[1] - a[1]) > .01) { quad(a, b, s, s + L, on, [1, 0, 0]); quad(a, b, s, s + L, on, [0, 0, 1]); }   /* a riser: crossed quads */
        else { const dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L; quad(a, b, s, s + L, on, [-dz, 0, dx]); }          /* a run: flat */
        s += L; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(AS, 1)); g.setAttribute('aOn', new THREE.Float32BufferAttribute(AO, 1));
  g.setAttribute('aX', new THREE.Float32BufferAttribute(AX, 1)); g.setIndex(I); gogWire.geometry.dispose(); gogWire.geometry = g; GOGW.n = I.length / 6; }
gogTint.renderOrder = 9990; gogScan.renderOrder = 9992;
// the HEAT GLOWS: billboards (world xyz + size, colour + kind), additive, through everything
const gogGlow = (() => { const N = GOG.max, P = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); aP.setUsage(THREE.DynamicDrawUsage); aC.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aC', aC); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: GOGU, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aP, aC; uniform vec3 uCam; uniform float uRange; varying vec2 vU; varying vec4 vC; varying float vF;
      void main() { vU = uv; vC = aC; float d = distance(aP.xyz, uCam); vF = 1. - smoothstep(uRange * .6, uRange, d);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 w = aP.xyz + (right * position.x + up * position.y) * aP.w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uK, uT; varying vec2 vU; varying vec4 vC; varying float vF;
      void main() { float r = length(vU - .5) * 2.; if (r > 1.) discard;
        float core = exp(-r * r * 6.), halo = exp(-r * r * 1.6) * .45, ring = smoothstep(.06, 0., abs(r - (.55 + .35 * fract(uT * .6 + vC.w)))) * .5;   /* a hot core, a soft heat halo, a ring pulsing out */
        float pulse = .8 + .2 * sin(uT * 3. + vC.w * 6.283);
        vec3 c = mix(vC.rgb, vec3(1.), core * .55);                                                              /* white-hot at the centre */
        gl_FragColor = vec4(c * (core + halo + ring) * pulse * vF * uK, 1.); }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 9995; m.userData.noLook = true; scene.add(m); return m; })();
setTimeout(() => { try { for (const m of [gogTint, gogScan, gogGlow, gogWire]) { m.visible = true; renderer.compile(m, camera); m.visible = false; } } catch (e) { console.warn('goggles warm', e); } }, 0);   /* compiled at boot: the first tap never stalls */
const GOGC = { gen: [.25, 1.6, 1.9], beacon: [.5, 1.9, 2.1], pick: [.3, 1.4, 1.6], enemy: [1.4, .38, .22] };
function gogFill() { const A = gogGlow.geometry.attributes, P = A.aP.array, C = A.aC.array, cp = camera.position, R = GOG.range; let n = 0;
  const put = (x, y, z, s, col, ph) => { if (n >= GOG.max) return; if ((x - cp.x) ** 2 + (z - cp.z) ** 2 > R * R) return; const i = n * 4; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = s; C[i] = col[0]; C[i + 1] = col[1]; C[i + 2] = col[2]; C[i + 3] = ph; n++; };
  if (typeof HIVE !== 'undefined') for (const S of HIVE.live) { let k = 0;
    for (const H of S.hubs) { k++; if (H.alive && H.c) put(H.c.x, H.c.y, H.c.z, 3 * (H.k || 1), GOGC.gen, k * .21); }                     /* the generators */
    if (S.B && S.B.alive !== false) put(S.c.x, S.c.y + (S.D.style ? 3 : 7), S.c.z, S.D.style ? 6 : 5, GOGC.beacon, .5); }              /* the beacon / the base's heart */
  for (const O of typeof ORBS !== 'undefined' ? ORBS : []) if (O.g && O.g.visible) put(O.g.position.x, O.g.position.y, O.g.position.z, 1.8, GOGC.pick, .1);
  for (const C2 of typeof CORES !== 'undefined' ? CORES : []) if (C2.g && C2.g.parent) put(C2.g.position.x, C2.g.position.y, C2.g.position.z, 2.4, GOGC.pick, .3);
  for (const J of typeof jetPickups !== 'undefined' ? jetPickups : []) if (J.m && J.m.visible) put(J.m.position.x, J.m.position.y, J.m.position.z, 2.2, GOGC.pick, .7);
  for (const D of typeof drops !== 'undefined' ? drops : []) if (D.m && D.m.parent) put(D.m.position.x, D.m.position.y, D.m.position.z, 1.6, GOGC.pick, .9);
  for (const G of typeof golems !== 'undefined' ? golems : []) if (G.alive && G.pos) put(G.pos.x, G.pos.y + 1, G.pos.z, 1.4 * (G.mech ? 1.6 : 1), GOGC.enemy, (G.pos.x * .13) % 1);
  gogGlow.geometry.instanceCount = GOG.n = n; A.aP.needsUpdate = true; A.aC.needsUpdate = true; }
function gogSet(on) { if (on === GOG.on || selecting) return; GOG.on = on; GOG.t = 0; if (on) GOGU.uScan.value = 1.05; gogBtn.classList.toggle('on', on); try { sfxSet('ui', .55, on ? .7 : .55, on ? .8 : .65); } catch (e) {} }
function gogTick(dt) { GOGU.uT.value += dt; const want = GOG.on && !selecting ? 1 : 0;
  GOG.k += (want - GOG.k) * Math.min(1, dt / GOG.ease * 2.2); if (Math.abs(want - GOG.k) < .004) GOG.k = want;
  const vis = GOG.k > 0; gogTint.visible = gogGlow.visible = gogWire.visible = vis;
  if (GOGU.uScan.value > -1) { GOGU.uScan.value -= dt * 3.2; gogScan.visible = true; if (GOGU.uScan.value < -.1) GOGU.uScan.value = -1; } else gogScan.visible = vis;
  GOGU.uK.value = GOG.k;
  if (!vis) return; GOGU.uCam.value.copy(camera.position); GOGU.uRange.value = GOG.range; gogFill(); gogWires(); }
WX.gtick = gogTick;
// the button: under the camera button, the same pill
const gogBtn = document.createElement('div'); gogBtn.id = 'gog'; gogBtn.setAttribute('aria-label', 'goggles');
gogBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9.5c0-1.4 1.1-2.5 2.5-2.5h13c1.4 0 2.5 1.1 2.5 2.5V13c0 2-1.6 3.5-3.6 3.5h-1.6c-1.2 0-2.2-.7-2.7-1.8l-.4-.9c-.3-.6-1.1-.6-1.4 0l-.4.9c-.5 1.1-1.5 1.8-2.7 1.8H6.6C4.6 16.5 3 15 3 13z"/><circle cx="7.6" cy="11.8" r="2.1" fill="#0b1220"/><circle cx="16.4" cy="11.8" r="2.1" fill="#0b1220"/></svg>';
Object.assign(gogBtn.style, { position: 'fixed', left: 'calc(env(safe-area-inset-left) + 14px)', bottom: 'calc(env(safe-area-inset-bottom) + 34% - 50px)', zIndex: 6, width: '48px', height: '40px', borderRadius: '20px',
  display: GOG.btn ? 'flex' : 'none', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,14,10,.22)', border: '1px solid rgba(255,255,255,.22)', touchAction: 'none', opacity: 'var(--hudop, .85)',
  boxShadow: '0 2px 0 rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.12)' });   /* a baked shadow, no filter */
{ const st = document.createElement('style'); st.textContent = '#gog svg { width: 24px; height: 24px; fill: rgba(255,255,255,.6); } #gog.on { background: rgba(54,244,255,.28) !important; border-color: rgba(54,244,255,.8) !important; } #gog.on svg { fill: #bff; } body.selecting #gog { display: none !important; }'; document.head.appendChild(st); }
document.body.appendChild(gogBtn);
gogBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audio(); gogSet(!GOG.on); });
for (const ev of ['touchstart', 'touchmove', 'touchend']) gogBtn.addEventListener(ev, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !selecting) gogSet(!GOG.on); });
setInterval(() => { try { const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected) : null; const b = !!(gp && gp.buttons[12] && gp.buttons[12].pressed);   /* D-pad UP */
  if (b && !GOG.pad) gogSet(!GOG.on); GOG.pad = b; } catch (e) {} }, 50);
// perf panel: the button + the range
setTimeout(() => { const b = document.createElement('button'), lbl = () => b.textContent = 'GOGGLES BUTTON ' + (GOG.btn ? 'ON' : 'OFF'); lbl();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GOG.btn = !GOG.btn; gogBtn.style.display = GOG.btn ? 'flex' : 'none'; try { localStorage.setItem('jax.gogBtn', GOG.btn ? '1' : '0'); } catch (er) {} lbl(); });
  perfRow('LOOK', b);
  const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
  const t = document.createElement('span'), i = document.createElement('input'); t.style.minWidth = '118px'; i.type = 'range'; i.min = 40; i.max = 240; i.step = 10; i.value = GOG.range; i.style.flex = '1';
  const lb = () => t.textContent = 'GOGGLES RANGE ' + GOG.range + ' m'; lb();
  for (const ev of ['pointerdown', 'touchstart']) i.addEventListener(ev, e => e.stopPropagation());
  i.addEventListener('input', () => { GOG.range = +i.value; lb(); try { localStorage.setItem('jax.gogR', i.value); } catch (er) {} });
  r.append(t, i); perfRow('LOOK', r); }, 0);
window.JAX && (window.JAX.gog = { GOG, GOGW, set: gogSet, glow: gogGlow, wire: gogWire });
