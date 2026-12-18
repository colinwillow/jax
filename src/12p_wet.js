// ================================================================ WET + PUDDLES (Colin, Dec 18, on the rain: "why not try it"). Two layers on the weather (10b):
//  * WET SHEEN on every hero (07 patches each hero material once at load, wetPatch): a shared wetness WET.k builds over ~6 s while it rains on her (not under
//    cover: the rain map / wxTop over her head) and dries over ~8 s under cover / when the rain stops. Wet = a darker albedo, a lower roughness (the env +
//    neon catch on her), a thin cool rim; strongest on the surfaces facing UP (head, shoulders, tops of the arms: world up . normal). The look / toon / hue
//    patches stay on top (it only changes the material inputs before the lights).
//  * PUDDLES: shallow irregular puddles on open flat ground round her (a world-hashed grid of spots: none under a roof / on a block / a box), ONE instanced
//    draw. Their face is a FAKE REFLECTION: the view ray reflected off the ground into a night sky with neon bands (pink / cyan / violet, by the reflected
//    heading), a fresnel, blurred at the edges, bent by RIPPLE normals from the SAME drops the rain lands there (10b calls wetLand per landing) + her steps.
//    Running through one throws splash flecks + droplets. They fade with the ground's wetness (WXC.wet): gone when the weather is CLEAR.
// Perf LOOK: WET SHEEN ON / OFF, PUDDLES OFF / FEW (default) / MANY. Budget: puddles 1 draw (<= 24 quads), the sheen 0 draws (a few ALU in her shader).
const WET = { on: (() => { try { return localStorage.getItem('jax.wetSheen') !== 'OFF'; } catch (e) { return true; } })(), k: 0, under: false,
  pud: (() => { try { const v = localStorage.getItem('jax.puddles'); return v === 'OFF' || v === 'MANY' ? v : 'FEW'; } catch (e) { return 'FEW'; } })(),
  U: { uWet: { value: 0 } }, N: 24, list: [], at: new THREE.Vector3(1e9, 0, 1e9), rip: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, -99, 0)), ri: 0, stepT: 0, n: { rip: 0, steps: 0 } };
function wetPatch(m) { if (!m || !m.isMeshStandardMaterial || m.userData.wetP) return; m.userData.wetP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.uWet = WET.U.uWet;
    if (sh.fragmentShader.indexOf('#include <lights_physical_fragment>') < 0) return;
    sh.fragmentShader = 'uniform float uWet;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `if (uWet > .001) {
      vec3 wUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float wTop = smoothstep(.15, .9, dot(normal, wUp)), wk = uWet * (.35 + .65 * wTop);
      diffuseColor.rgb *= 1. - .34 * wk; roughnessFactor = mix(roughnessFactor, .14, wk * .9);
      float wRim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); totalEmissiveRadiance += vec3(.55, .7, .95) * (wRim * .45 + wTop * .07) * wk; }   // WET (12p)
    #include <lights_physical_fragment>`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wet1'; }; m.needsUpdate = true; }
// ---- the puddles
const wetPud = (() => { const N = WET.N, g = new THREE.InstancedBufferGeometry(), P = new THREE.PlaneGeometry(1, 1); P.rotateX(-Math.PI / 2); g.index = P.index; g.setAttribute('position', P.attributes.position); g.setAttribute('uv', P.attributes.uv);
  const a = new Float32Array(N * 4); const A = new THREE.InstancedBufferAttribute(a, 4); A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', A); g.instanceCount = 0;   /* x, y, z, size */
  const U = { uK: { value: 0 }, uT: { value: 0 }, uNight: { value: 0 }, uRip: { value: WET.rip } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    vertexShader: `attribute vec4 aP; varying vec2 vL; varying vec3 vW; varying float vS, vSeed;
      void main() { vL = uv * 2. - 1.; vS = aP.w; vSeed = fract(aP.x * .137 + aP.z * .291); vec3 w = vec3(aP.x + position.x * aP.w, aP.y + .015, aP.z + position.z * aP.w); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uK, uT, uNight; uniform vec4 uRip[24]; varying vec2 vL; varying vec3 vW; varying float vS, vSeed;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(vL); float edge = r + (vn(vL * 2.3 + vSeed * 17.) - .5) * .55 + (vn(vL * 5.1 + vSeed * 9.) - .5) * .18; float mask = 1. - smoothstep(.62, .86, edge); if (mask < .01) discard;
        // ripples: rings from the drops that landed here (x, z, t) + her steps (w = strength)
        vec2 n = vec2(0.); for (int i = 0; i < 24; i++) { vec4 q = uRip[i]; float age = uT - q.z; if (age < 0. || age > 1.1) continue; vec2 d = vW.xz - q.xy; float dl = length(d) + 1e-4, rr = age * .55 * (1. + q.w);
          float ring = exp(-pow((dl - rr) * 14., 2.)) * (1. - age / 1.1) * (.6 + q.w); n += d / dl * ring * sin((dl - rr) * 40.) * .5; }
        vec3 V = normalize(vW - cameraPosition); vec3 R = reflect(V, normalize(vec3(n.x, 1., n.y)));
        float az = atan(R.x, R.z), el = clamp(R.y, 0., 1.);
        vec3 sky = mix(vec3(.16, .14, .24), vec3(.05, .05, .09), el) * (1. - uNight * .4) + mix(vec3(.25, .3, .38), vec3(0.), uNight) * (1. - el);
        float b1 = smoothstep(.55, .95, vn(vec2(az * 6., 1.3))) * smoothstep(.6, .05, el), b2 = smoothstep(.6, .95, vn(vec2(az * 9. + 4., 2.7))) * smoothstep(.5, .02, el);   /* the city's neon, low on the horizon */
        vec3 neon = vec3(1., .25, .8) * b1 * 2.2 + vec3(.2, .95, 1.) * b2 * 2. + vec3(.6, .4, 1.) * smoothstep(.9, 1., vn(vec2(az * 3. + 9., .5))) * .6 * (1. - el);
        float fres = .45 + .55 * pow(1. - abs(V.y), 2.);
        vec3 c = (sky + neon * (.6 + .4 * uNight)) * fres;
        c += vec3(.12, .14, .2) * (1. - mask) * 0.; gl_FragColor = vec4(c, mask * uK * (.7 + .25 * fres)); }` }));
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.name = 'wet puddles'; scene.add(m); return m; })();
function wetSpot(cx, cz, dens) { const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s); }; if (h(cx, cz) > dens) return null;
  return { x: (cx + .2 + h(cz, cx) * .6) * 6, z: (cz + .2 + h(cx + 3, cz) * .6) * 6, s: 1.1 + h(cz + 1, cx + 2) * 1.6 }; }
function wetPlace(P) { const dens = WET.pud === 'MANY' ? .34 : .14, L = WET.list; L.length = 0; const c = 6, cx0 = Math.floor(P.x / c), cz0 = Math.floor(P.z / c);
  for (let a = -5; a <= 5 && L.length < WET.N; a++) for (let b = -5; b <= 5 && L.length < WET.N; b++) { const s = wetSpot(cx0 + a, cz0 + b, dens); if (!s) continue; if (Math.hypot(s.x - P.x, s.z - P.z) > 30) continue;
    let ok = true, y = 0; try { for (const [dx, dz] of [[0, 0], [s.s * .8, 0], [-s.s * .8, 0], [0, s.s * .8], [0, -s.s * .8]]) { const t = wxTop(s.x + dx, s.z + dz, 30); if (!Number.isFinite(t) || t > .35) { ok = false; break; } y = Math.max(y, t); } } catch (e) { ok = false; }   /* open, flat, low ground only */
    if (ok) L.push({ x: s.x, y, z: s.z, s: s.s }); }
  const a = wetPud.geometry.attributes.aP.array; L.forEach((q, i) => a.set([q.x, q.y, q.z, q.s], i * 4)); wetPud.geometry.instanceCount = L.length; wetPud.geometry.attributes.aP.needsUpdate = true; WET.at.set(P.x, 0, P.z); }
function wetIn(x, z) { for (const q of WET.list) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz < q.s * q.s * .45) return q; } return null; }
function wetRipple(x, z, t, w = 0) { const R = WET.rip[WET.ri]; WET.ri = (WET.ri + 1) % WET.rip.length; R.set(x, z, t, w); WET.n.rip++; }
function wetLand(x, y, z, t) { if (!wetPud.visible || y > .5) return; if (wetIn(x, z)) wetRipple(x, z, t, 0); }   /* (10b) a drop landed: a ring if it landed in a puddle */
// ---- the tick (10b's weather tick calls it)
function wetTick(dt) { const P = typeof player !== 'undefined' ? player : null; if (!P) return; const raining = WXC.k > .3 && WXC.mode !== 'CLEAR';
  // under cover? the rain map / a column test over her head
  let cov = false; if (raining && GF.kind === 'flat' && !GF.local) { try { const t = wxTop(P.pos.x, P.pos.z, P.pos.y + 14); cov = !Number.isFinite(t) || t > P.pos.y + 1.9; } catch (e) {} }
  WET.under = cov; const want = raining && !cov ? 1 : 0; WET.k = want > WET.k ? Math.min(1, WET.k + dt / 6) : Math.max(0, WET.k - dt / 8);
  WET.U.uWet.value = WET.on ? WET.k * WXC.k : 0;
  // puddles
  const show = WET.pud !== 'OFF' && WXC.wet > .02 && GF.kind === 'flat' && !GF.local && !selecting; wetPud.visible = show; if (!show) return;
  if (Math.hypot(P.pos.x - WET.at.x, P.pos.z - WET.at.z) > 4) wetPlace(P.pos);
  const U = wetPud.material.uniforms; U.uK.value = Math.min(1, WXC.wet * 1.2); U.uT.value = WXC.t; U.uNight.value = TIME.f;
  // her steps: running through one throws water
  const sp = Math.hypot(P.vel.x, P.vel.z); if (P.grounded && sp > 2.5 && P.pos.y < .5) { const q = wetIn(P.pos.x, P.pos.z); if (q && (WET.stepT -= dt) <= 0) { WET.stepT = Math.max(.12, .5 - sp * .03); WET.n.steps++;
      wetRipple(P.pos.x, P.pos.z, WXC.t, .8); const k = Math.min(1, sp / 10);
      for (let i = 0; i < 5 + Math.round(5 * k); i++) puff(new THREE.Vector3(P.pos.x + rand(-.2, .2), .05, P.pos.z + rand(-.2, .2)), new THREE.Vector3(rand(-1.2, 1.2) + P.vel.x * .15, rand(1.6, 3.4) * (.6 + k), rand(-1.2, 1.2) + P.vel.z * .15), rand(.3, .5), .06, .02, facH(0xcfe8ff), facH(0x6a90b0), true, .7, .6, -6);
      try { if (Math.random() < .5) sfxSet('land', .18 + .2 * k, 1.6, 1.9); } catch (e) {} } } }
setTimeout(() => { if (typeof perfRow !== 'function') return;
  const a = document.createElement('button'), la = () => a.textContent = 'WET SHEEN: ' + (WET.on ? 'ON (heroes get wet in the rain, dry under cover)' : 'OFF'); la();
  a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WET.on = !WET.on; try { localStorage.setItem('jax.wetSheen', WET.on ? 'ON' : 'OFF'); } catch (er) {} la(); }); perfRow('LOOK', a);
  const b = document.createElement('button'), lb = () => b.textContent = 'PUDDLES: ' + WET.pud + (WET.pud === 'OFF' ? '' : ' (reflect the neon, ripple with the drops, splash when she runs)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); WET.pud = WET.pud === 'FEW' ? 'MANY' : WET.pud === 'MANY' ? 'OFF' : 'FEW'; try { localStorage.setItem('jax.puddles', WET.pud); } catch (er) {} WET.at.set(1e9, 0, 1e9); lb(); }); perfRow('LOOK', b); }, 1700);
try { JAX.WET = WET; JAX.wetPud = wetPud; } catch (e) {}
