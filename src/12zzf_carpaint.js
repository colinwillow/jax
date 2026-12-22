// ---------------------------------------------------------------- 12zzf THE CARS' SURFACES (Colin: the buggy + the truck are flat colours; "use the game's own materials")
// One picture the game already has (textures/w1/props_atlas.webp, 4 x 4 tiles) laid over both cars by box projection in each part's own space, picked by the colour a face already has: paint (pink, violet, orange) = chipped paint over
// dark metal, pale panels = stained, dark parts = worn bolted plate, tyres = dusty, scuffed rubber. The colours stay; no new file, no UVs, no extra draws: one program, two materials (body, wheels). Perf VEHICLES: CAR SURFACES WORN / FLAT, WEAR.
const CPT = { on: 1, k: { value: .8 }, tex: { value: null }, body: null, wheel: null, n: 0 };
try { if (localStorage.getItem('jax.carpaint') === 'FLAT') CPT.on = 0; const v = parseFloat(localStorage.getItem('jax.carwear')); if (v >= 0 && v <= 1) CPT.k.value = v; } catch (e) {}
function cptMat(wheel) { const m = BKM.body.clone(), uW = { value: wheel ? 1 : 0 }; m.userData = {}; m.name = wheel ? 'car wheel' : 'car body';
  m.onBeforeCompile = sh => { sh.uniforms.uCpT = CPT.tex; sh.uniforms.uCpK = CPT.k; sh.uniforms.uCpW = uW;
    sh.vertexShader = 'varying vec3 vCpP; varying vec3 vCpN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCpP = position; vCpN = normal;');
    sh.fragmentShader = `uniform sampler2D uCpT; uniform float uCpK; uniform float uCpW; varying vec3 vCpP; varying vec3 vCpN;
vec3 cpTile(vec2 p, float k) { vec2 m = abs(fract(p * .5) * 2. - 1.); return textureGrad(uCpT, (vec2(mod(k, 4.), 3. - floor(k / 4.)) + m * .9 + .05) * .25, dFdx(p) * .225, dFdy(p) * .225).rgb; }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 cpN = abs(vCpN), cpC = vColor.rgb; vec2 cpP = cpN.x > max(cpN.y, cpN.z) ? vCpP.zy : cpN.y > cpN.z ? vCpP.xz : vCpP.xy; float cpH = max(cpC.r, max(cpC.g, cpC.b)), cpS = (cpH - min(cpC.r, min(cpC.g, cpC.b))) / max(cpH, 1e-3), cpL = dot(cpC, vec3(.2126, .7152, .0722)); vec3 cpO;
  if (cpH > .2 && cpS > .45) { vec3 t = cpTile(cpP * .85 + .37, 1.); float m = smoothstep(-.01, .05, t.r - t.b), g = clamp(t.r / .55, .55, 1.25); cpO = mix(vec3(.03, .026, .04) + t * .35, cpC * g, m); }
  else if (cpL > .3) { float g = dot(cpTile(cpP * .9 + .21, 11.), vec3(.2126, .7152, .0722)) / .15; cpO = cpC * clamp(.45 + g * .55, .4, 1.15); }
  else if (uCpW > .5) { float g = dot(cpTile(cpP * 1.7, 0.), vec3(.2126, .7152, .0722)) / .024; cpO = cpC * clamp(.55 + g * .5, .6, 1.5); }
  else { vec3 t = cpTile(cpP * 1.15 + .13, 0.); float g = dot(t, vec3(.2126, .7152, .0722)) / .014; cpO = cpC * clamp(.5 + g * .5, .5, 2.) + max(t - .06, 0.) * .5; }
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb / max(cpC, 1e-3) * cpO, uCpK); }`); };
  m.customProgramCacheKey = () => 'carpaint1'; glowPatch(m, { self: 'veh' }); return m; }
function cptLoad() { if (CPT.tex.value) return; const t = new THREE.TextureLoader().load('./textures/w1/props_atlas.webp?v=' + BUILD); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; CPT.tex.value = t; CPT.body = cptMat(false); CPT.wheel = cptMat(true); }
function cptDress(T, on) { const W = new Set(T.wheels.map(w => w.g)), go = (o, w) => { if (W.has(o)) w = true; if (o.isMesh) { const M = o.material; if (on ? M === BKM.body : M === CPT.body || M === CPT.wheel) { o.material = on ? (w ? CPT.wheel : CPT.body) : BKM.body; CPT.n++; } } for (const c of o.children) go(c, w); }; go(T.root, false); }
function cptTick() { const L = []; if (TRK.root && TRK.inst) L.push(TRK); const V = typeof VEH !== 'undefined' && VEH.byId.buggy; if (V && V.root) L.push(V); if (!L.length) return; cptLoad(); for (const T of L) if (T._cpt !== CPT.on || T._cpn !== T.root.children.length) { T._cpt = CPT.on; T._cpn = T.root.children.length; cptDress(T, !!CPT.on); } }
truckPost = (f => function () { const r = f.apply(this, arguments); try { cptTick(); } catch (e) { if (!CPT.err) { CPT.err = 1; console.warn('car paint', e); } } return r; })(truckPost);
setTimeout(() => { if (window.JAX) window.JAX.carPaint = CPT; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CAR SURFACES: ' + (CPT.on ? 'WORN (chipped paint, plate, scuffed tyres)' : 'FLAT COLOURS'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); CPT.on = CPT.on ? 0 : 1; try { localStorage.setItem('jax.carpaint', CPT.on ? 'WORN' : 'FLAT'); } catch (er) {} l(); }); perfRow('VEHICLES', b);
  if (typeof perfStep === 'function') perfStep('CAR WEAR', () => CPT.k.value, v => { CPT.k.value = v; try { localStorage.setItem('jax.carwear', v); } catch (e) {} }, .1, 0, 1, v => (+v).toFixed(1), 'VEHICLES'); }, 0);
