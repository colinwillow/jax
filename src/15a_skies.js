// ================================================================ THE SKY SET (docs/SKIES.md): six painted skies, one system. A level names its sky: skySet('torn'), or a row in SKYS6.level; null = today's sky, untouched.
//   ONE draw, one 2048 x 1024 compressed picture (2 MB on the card, no copies of it), one sky in memory at a time. The picture is two strips: the painting in front (S.span degrees wide), the rest of the round behind it (tools/skies/pack.py).
//   Straight up there is no pinched pole: past S.hi degrees the sky is the same painting laid flat overhead (S.cap = which piece of it), drifting. Under the horizon: the haze, with the clouds seen from above, faint.
//   THE FOUR TIMES: T[time] = [dark, middle, light, how much of it, gain, stars, fog]: the painting's own light and dark run through three colours; 0 = the painting as it is. A TINT + its strength on top (tint keeps the light and dark).
//   LIFE: the clouds stream slowly in their own shapes (two copies a half beat apart), stars twinkle, far lightning, the focal point breathes.
const SKYS6 = { on: false, id: null, want: null, level: {}, list: {
  torn: { name: 'THE TORN WALL', span: 122, hi: 41, turn: 36, lum: [.16, .66], cap: [.62, .75, .30, .235], flow: 1, foc: [46, 20, 26, .35], bolt: 0,
    T: { DAY: ['5b6a96', 'a3a9cc', 'fff0d8', .78, 1, 0, 'c0b8d0'], EVENING: ['2a2036', '7a4a66', 'ffb27e', 0, 1.02, 0, 'a8707c'], NIGHT: ['11111f', '2b2849', '8e5a80', .88, 1, .2, '2a2744'], DREAM: ['271c54', '69489e', 'ffa4d8', .8, 1, .5, '6c5098'] } },
  acid: { name: 'THE ACID BANKS', span: 130, hi: 41, turn: 36, lum: [.11, .62], cap: [.10, .25, .34, .24], flow: 1.2, foc: [48, 14, 22, .3], bolt: [9, 50, 12],
    T: { DAY: ['41605a', '8dac8e', 'f2f8b8', .74, 1, 0, 'aec4a0'], EVENING: ['262026', '745a3c', 'f0b450', .76, 1, 0, '8a7450'], NIGHT: ['0c1413', '1f332c', '8fa858', .84, 1, 0, '26382f'], DREAM: ['0c2636', '2c8a80', 'dcff78', .74, 1, .15, '3c8478'] } },
  galaxy: { name: 'THE GALAXY ARM', span: 112, hi: 41, turn: 50, lum: [.11, .72], cap: [.46, .28, .22, .2], flow: .35, foc: [46, 20, 30, .22], bolt: 0,
    T: { DAY: ['6596c8', '98b8da', 'f2e2de', .86, .95, 0, 'b4c8de'], EVENING: ['34264f', '92607e', 'ffd8a4', .74, 1, .4, 'a4707e'], NIGHT: ['0a1020', '2c3f5c', 'ffe0d0', 0, .86, 1, '27344e'], DREAM: ['1a1450', '5a42aa', 'ffb8ea', .66, 1, .9, '5a4c9e'] } },
  moon: { name: 'THE BROKEN MOON', span: 104, hi: 33, turn: 44, lum: [.36, .88], cap: [.68, .80, .24, .19], flow: .7, foc: 0, still: [38, 15, 24], bolt: 0,
    T: { DAY: ['5a78a8', 'c8a4b8', 'ffe8d0', 0, .9, 0, 'dcb8a8'], EVENING: ['54305a', 'b85e5c', 'f2c48c', .8, .9, .1, 'b0786a'], NIGHT: ['121934', '2b3560', '98a6d2', .92, .9, .6, '2a3358'], DREAM: ['3c307e', '9468bc', 'f4cce6', .78, .95, .4, '7d609c'] } },
  comet: { name: 'INK AND THE COMET', span: 112, hi: 39, turn: 38, lum: [.08, .38], cap: [.62, .72, .34, .27], flow: .8, foc: [40, 22, 20, .45], bolt: 0,
    T: { DAY: ['4e8792', '88b8b8', 'fffbe8', .88, 1, 0, 'aecdc8'], EVENING: ['2a2a42', '6c5468', 'ffca8c', .82, 1, .2, '80626c'], NIGHT: ['060c10', '14262c', 'e0f0e0', 0, 1.2, .5, '22393f'], DREAM: ['141844', '34509c', 'ccf6ff', .78, 1, .8, '36528e'] } },
  sea: { name: 'THE HANGING SEA', span: 126, hi: 41, turn: 40, lum: [.12, .80], cap: [.62, .575, .34, .15], flow: .9, foc: [41, 24, 22, .3], bolt: 0,
    T: { DAY: ['587c8c', 'b0b6a8', 'fff4d2', .66, 1, 0, 'c0d8c8'], EVENING: ['1c2e34', '8a5438', 'ffd890', 0, 1, 0, 'a4b494'], NIGHT: ['0b141d', '223844', 'a87650', .86, 1, 0, '243a42'], DREAM: ['281a4a', '784888', 'ffd09c', .74, 1, .2, '54809a'] } } },
  TIMES: ['DAY', 'EVENING', 'NIGHT', 'DREAM'], w: [0, 0, 0, 0], t: 40, fade: 0, tint: { c: 'ff4fa0', k: 0 }, m: null, tex: null, n: 0, err: 0, fl: { k: 0, next: 5, d: new THREE.Vector3(0, .2, 1) }, bg: new THREE.Color(0x15121c), fog0: null };
{ const c = s => new THREE.Color('#' + s); for (const k in SKYS6.list) { const S = SKYS6.list[k]; S.id = k; S.P = SKYS6.TIMES.map(t => { const q = S.T[t]; return { a: c(q[0]), b: c(q[1]), c: c(q[2]), k: q[3], g: q[4], s: q[5], fog: parseInt(q[6], 16) }; }); } }
function sk6Mat() { const V = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) }), C = () => ({ value: new THREE.Color() }), F = (v = 0) => ({ value: v });
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, toneMapped: false, name: 'sky set',
    uniforms: { uMap: { value: null }, uT: F(), uA: C(), uB: C(), uC: C(), uHz: C(), uTi: C(), uG: V(), uLu: V(), uGe: V(), uCap: V(), uFo: V(), uSt: V(0, 0, 0, 0), uFl: V(0, 1, 0, 0), uIn: F(1), uFw: F(1) },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    /* uG: how much of the three colours, gain, stars, tint strength | uLu: the painting's dark + light | uGe: turn (deg), span (deg), top (deg), how much DREAM (its lower half is misty, not dark) | uFo: focal place (deg, deg), its size, how much it breathes | uSt: what must not stream (the moon) */
    fragmentShader: `uniform sampler2D uMap; uniform float uT, uIn, uFw; uniform vec3 uA, uB, uC, uHz, uTi; uniform vec4 uG, uLu, uGe, uCap, uFo, uSt, uFl; varying vec3 vD;
      float h3(vec3 p) { p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1., 0., 0.)), f.x), mix(h3(i + vec3(0., 1., 0.)), h3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(h3(i + vec3(0., 0., 1.)), h3(i + vec3(1., 0., 1.)), f.x), mix(h3(i + vec3(0., 1., 1.)), h3(i + 1.), f.x), f.y), f.z); }
      /* x in degrees round, e in degrees up */
      vec3 pano(float x, float e) { x = mod(x, 360.); float b = step(uGe.y, x), u = mix(x / uGe.y, (x - uGe.y) / (360. - uGe.y), b), v = clamp((e + 3.) / (uGe.z + 3.), 0., 1.); return texture2D(uMap, vec2(mix(.0004, .9996, u), mix(.001, .499, v) + .5 * (1. - b))).rgb; }
      vec3 flat_(vec2 p) { p = abs(fract(p * .2 + .25) * 2. - 1.); return texture2D(uMap, uCap.xy + uCap.zw * p).rgb; }
      void main() { vec3 d = normalize(vD); float e = degrees(asin(clamp(d.y, -1., 1.))), x = degrees(atan(d.x, -d.z)) + 540. + uGe.x; x = mod(x, 360.);
        /* THE CLOUDS STREAM: pushed along by a slow field, two copies half a beat apart, each fades out before it has gone too far */
        vec2 w = vec2(n3(d * 2.6 + 7.), n3(d * 2.6 + 31.)); float still = 1. - (uSt.z > 0. ? smoothstep(uSt.z, uSt.z * .72, length(vec2(x - uSt.x, e - uSt.y))) : 0.), a = fract(uT * .016), b = fract(a + .5), k = abs(a * 2. - 1.);
        vec2 f = vec2(1.5 + 2.8 * w.x, (w.y - .5) * 1.3) * uFw * still * smoothstep(-2., 9., e); vec3 c = vec3(0.);
        float cap = smoothstep(uGe.z - 7., uGe.z + 3., e + (w.x - .5) * 6.);
        if (cap < .999) c = mix(pano(x + f.x * (a - .5), e + f.y * (a - .5)), pano(x + f.x * (b - .5), e + f.y * (b - .5)), k);
        /* STRAIGHT UP (and straight down): the painting laid flat, no pole */
        float dn = smoothstep(-1.2, -5., e); if (cap > .001 || dn > .001) { float s = .22 * sin(uT * .006); vec2 p = d.xz / (abs(d.y) + .42) * 1.15; p = mat2(cos(.6), sin(.6), -sin(.6), cos(.6)) * p + vec2(s, s * .6); c = mix(c, flat_(p + (w - .5) * .10), max(cap, dn)); }
        /* THE HOUR */
        float l0 = dot(c, vec3(.2126, .7152, .0722)), l = (pow(l0, .4545) - uLu.x) / (uLu.y - uLu.x), q = clamp(l, 0., 1.); vec3 g = mix(uA, uB, smoothstep(0., .52, q)); g = mix(g, uC, smoothstep(.42, 1., q)); g += uC * max(l - 1., 0.) * .8; c = mix(c, g, uG.x) * uG.y;
        /* the focal point breathes, in its light parts only */
        if (uFo.w > 0.) { float r = length(vec2(x - uFo.x, e - uFo.y)) / uFo.z; c *= 1. + uFo.w * smoothstep(1., .1, r) * smoothstep(.45, .95, q) * (n3(vec3(x * .09, e * .09, uT * .32)) * 1.5 - .6); }
        /* STARS: few, of three sizes, only where the picture is dark */
        if (uG.z > .01 && e > 3.) { vec3 s = d * 34., i = floor(s), o = vec3(h3(i + 7.), h3(i + 13.), h3(i + 29.)) - .5; float h = h3(i), r = length(fract(s) - .5 - o * .66), z = .02 + .05 * h3(i + 3.) * h3(i + 3.); c += mix(vec3(.72, .86, 1.), vec3(1., .86, .74), h3(i + 5.)) * step(.80, h) * smoothstep(z, z * .35, r) * (.65 + .35 * sin(uT * (.7 + 2. * h) + h * 90.)) * uG.z * (1. - smoothstep(.10, .34, q)) * smoothstep(3., 16., e) * still; }
        /* FAR LIGHTNING, behind the banks: the light parts flare, no bolt in front */
        if (uFl.w > .003) { float r = smoothstep(.86, 1., dot(d, uFl.xyz)); c += uC * uFl.w * r * (.10 + smoothstep(.22, .85, q)) * .85; }
        /* the tint keeps light and dark */
        { float L = dot(c, vec3(.2126, .7152, .0722)), T = max(dot(uTi, vec3(.2126, .7152, .0722)), .04); vec3 t = uTi * L / T; float mx = max(t.r, max(t.g, t.b)); t = mix(t, vec3(L), clamp((mx - 1.) * .8, 0., .85) * step(1., mx)); c = mix(c, t, uG.w); }
        /* the haze at the horizon is the level's own fog; under it the clouds seen from above */
        float hz = exp(-max(e, 0.) * .30) * .78; vec3 lo = uHz * mix(1., .62, smoothstep(-6., -55., e)); lo = mix(lo, mix(uB * 1.05, mix(uA, uB, .5), smoothstep(0., -34., e)), uGe.w); lo *= .86 + .34 * smoothstep(.1, .8, q) * dn; c = mix(c, uHz, e > 0. ? hz : .78 - .42 * smoothstep(-2., -22., e)); c = mix(c, lo, smoothstep(1.5 * uGe.w, -7., e) * mix(.92, .42, smoothstep(-5., -26., e)));
        c = mix(uHz, c, uIn); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }); return m; }
function sk6Mesh() { const Q = SKYS6; if (Q.m) return Q.m; const m = Q.m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), sk6Mat()); m.name = 'sky set'; m.frustumCulled = false; m.renderOrder = -12; m.userData.noLook = m.userData.noMerge = true; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; m.visible = false; scene.add(m); return m; }
function sk6Load(id) { return new Promise((y, n) => ktx2L.load('./images/sky/set/' + id + '.ktx2?v=' + BUILD, y, undefined, n)).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; }); }
/* THE CALL. id = a row or null (today's sky back); o.tint = 0xrrggbb, o.k = its strength 0..1 */
function skySet(id, o = {}) { const Q = SKYS6; if (o.tint != null) Q.tint.c = (typeof o.tint === 'number' ? o.tint : 0).toString(16).padStart(6, '0'); if (o.k != null) Q.tint.k = clamp(o.k, 0, 1); if (!Q.list[id]) id = null; if (id === Q.want) return Q.p || Promise.resolve(); Q.want = id; const my = ++Q.n;
  if (!id) { sk6Off(); return Q.p = Promise.resolve(); } const S = Q.list[id];
  return Q.p = (async () => { sk6Mesh(); for (let i = 0; Q.tex && Q.fade > .02 && i < 40; i++) await new Promise(r => setTimeout(r, 25)); if (my !== Q.n) return;
    if (Q.tex) { Q.tex.dispose(); Q.tex = Q.m.material.uniforms.uMap.value = null; }   /* the old one goes first: never two at a time */
    const t = await sk6Load(id); if (my !== Q.n) { t.dispose(); return; } Q.tex = Q.m.material.uniforms.uMap.value = t; Q.id = id; Q.fade = 0; sk6On(S); })().catch(e => { Q.err++; console.warn('[sky set]', id, e); if (my === Q.n) { Q.want = null; sk6Off(); } }); }
/* today's sky steps aside: its picture (and three's cube copy of it) leaves the card, the day picture too; its LIGHT on things stays as it is */
function sk6On(S) { const Q = SKYS6, U = Q.m.material.uniforms; if (!Q.fog0) Q.fog0 = SKYS6.TIMES.slice(0, 3).map(k => TIME.P[k].fog); SKYS6.TIMES.slice(0, 3).forEach((k, i) => { TIME.P[k].fog = S.P[i].fog; });
  U.uLu.value.set(S.lum[0], S.lum[1], 0, 0); U.uGe.value.set(S.turn, S.span, S.hi, 0); U.uCap.value.set(...S.cap); U.uFo.value.set(...(S.foc || [0, 0, 1, 0])); const s = S.still || [0, 0, 0]; U.uSt.value.set(s[0], s[1], s[2], 0); U.uFw.value = S.flow; Q.fl.k = 0; Q.fl.next = 3; Q.on = true;
  if (scene.background === SKYLD.tex && SKYLD.tex) { scene.background = Q.bg; SKYLD.tex.dispose(); Q.took = true; } if (DSKY.dome) DSKY.dome.visible = false; if (DSKY.tex && scene.environment !== DSKY.env) DSKY.tex.dispose(); }
function sk6Off() { const Q = SKYS6; if (Q.fog0) { SKYS6.TIMES.slice(0, 3).forEach((k, i) => { TIME.P[k].fog = Q.fog0[i]; }); Q.fog0 = null; } if (Q.m) Q.m.visible = false; if (Q.tex) { Q.tex.dispose(); Q.tex = null; if (Q.m) Q.m.material.uniforms.uMap.value = null; } Q.on = false; Q.id = null; if (Q.took) { Q.took = false; if (scene.background === Q.bg) scene.background = SKYLD.tex; skyLoad(SKY.file, SKY.turn); } }
const _s6 = { a: new THREE.Color(), q: new THREE.Color() };
function sk6Tick(dt) { const Q = SKYS6; if (!Q.on || !Q.m) return; const S = Q.list[Q.id], U = Q.m.material.uniforms, sel = selecting, hub = typeof CON !== 'undefined' && CON.on && CON.built; Q.m.visible = !sel && !hub && !!Q.tex; if (sel || hub) return;
  if (scene.background && scene.background === SKYLD.tex) { scene.background = Q.bg; Q.took = true; SKYLD.tex.dispose(); }   /* (the pano arrived late) */
  nightG.visible = false; if (DSKY.dome) DSKY.dome.visible = false; Q.t += dt; Q.fade += clamp((Q.want === Q.id ? 1 : 0) - Q.fade, -dt * 5, dt * 1.6); const i = Q.TIMES.indexOf(TIME.mode), W = Q.w; let sum = 0; if (!Q.lit) { Q.lit = 1; W[i] = 1; } for (let j = 0; j < 4; j++) { W[j] = damp(W[j], j === i ? 1 : 0, 2.5, dt); sum += W[j]; } if (Q.m) Q.m.material.uniforms.uGe.value.w = W[3] / Math.max(sum, .01);
  U.uA.value.setRGB(0, 0, 0); U.uB.value.setRGB(0, 0, 0); U.uC.value.setRGB(0, 0, 0); let k = 0, g = 0, s = 0; const add = (c, q, w) => { c.r += q.r * w; c.g += q.g * w; c.b += q.b * w; }; for (let j = 0; j < 4; j++) { const w = W[j] / sum, P = S.P[j]; if (w < .0005) continue; add(U.uA.value, P.a, w); add(U.uB.value, P.b, w); add(U.uC.value, P.c, w); k += P.k * w; g += P.g * w; s += P.s * w; }
  U.uG.value.set(k, g, s, Q.tint.k); U.uTi.value.set('#' + Q.tint.c); U.uT.value = Q.t; U.uIn.value = Q.fade * Q.fade * (3 - 2 * Q.fade);
  /* DREAM is not between day and night here: it has a fog of its own */ if (scene.fog && W[3] > .002) { const D = _s6.a.setHex(S.P[0].fog).lerp(_s6.q.setHex(S.P[2].fog), TIME.dream), w = W[3] / sum, f = scene.fog.color; _s6.q.setHex(S.P[3].fog); f.setRGB(Math.max(0, f.r + (_s6.q.r - D.r) * w), Math.max(0, f.g + (_s6.q.g - D.g) * w), Math.max(0, f.b + (_s6.q.b - D.b) * w)); }
  /* the fog takes the tint too, or the horizon would show it */ if (Q.tint.k > 0 && scene.fog) { const f = scene.fog.color, L = f.r * .2126 + f.g * .7152 + f.b * .0722, t = U.uTi.value, T = Math.max(.04, t.r * .2126 + t.g * .7152 + t.b * .0722); _s6.a.setRGB(Math.min(1, t.r * L / T), Math.min(1, t.g * L / T), Math.min(1, t.b * L / T)); f.lerp(_s6.a, Q.tint.k); }
  if (scene.fog) U.uHz.value.copy(scene.fog.color); Q.bg.copy(U.uHz.value);
  const F = Q.fl; if (S.bolt) { F.next -= dt; if (F.next <= 0) { const a = (S.bolt[1] - S.turn + rand(-34, 34)) * Math.PI / 180, e = rand(4, S.bolt[2]) * Math.PI / 180; F.d.set(-Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); F.t = 0; F.a = rand(.6, 1.1); F.next = S.bolt[0] * rand(.5, 1.6); } F.t += dt; const t = F.t; F.k = t < 1.1 ? F.a * (Math.exp(-t * 16) + .8 * Math.exp(-Math.abs(t - .19) * 24) + .35 * Math.exp(-Math.max(0, t - .22) * 5) * (t > .22 ? 1 : 0)) : 0; } else F.k = 0; U.uFl.value.set(F.d.x, F.d.y, F.d.z, F.k); }
timeTick = (f => function (dt) { const r = f.apply(this, arguments); try { sk6Tick(dt); } catch (e) { if (SKYS6.err++ < 3) console.warn('[sky set]', e); } return r; })(timeTick);
dskyTick = (f => function () { if (SKYS6.on || (SKYS6.want && !DSKY.tex)) return; return f.apply(this, arguments); })(dskyTick);
/* which sky: the debug panel's pick, else the level's own row, else today's */
setTimeout(() => { let own = null; try { own = localStorage.getItem('jax.skyset'); } catch (e) {} const L = SKYS6.level[SBISO.sb], id = own && SKYS6.list[own] ? own : L && L.sky; if (id) skySet(id, L && L.sky === id ? L : {}); if (window.JAX) window.JAX.skies = { S: SKYS6, set: skySet };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SKY: ' + (SKYS6.want ? SKYS6.list[SKYS6.want].name : 'AS IT WAS') + ' (the painted set, any level)'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const K = [null, ...Object.keys(SKYS6.list)], n = K[(K.indexOf(SKYS6.want) + 1) % K.length]; skySet(n); try { n ? localStorage.setItem('jax.skyset', n) : localStorage.removeItem('jax.skyset'); } catch (er) {} l(); }); perfRow('LOOK', b);
  perfStep('SKY TINT (pink; 0 = none)', () => SKYS6.tint.k, v => { SKYS6.tint.k = v; }, .1, 0, 1, v => Math.round(v * 100) + '%', 'LOOK'); }, 0);
