// ---------------------------------------------------------------- THE GAWKERS (2404, his concept images/reference/gawkers/gawker_drool_colin.webp: "overweight, sloppy,
// drooling citizens staring up at a screen, mouth open"). NOT enemies: they gather in HUDDLES round floating SCREENS, heads tilted up, mouths open,
// swaying, drooling. SHOOT A SCREEN: it shatters, sparks, its light goes out -- its huddle looks round, confused, then shuffles to the next screen and
// re-forms there (no screen left: heads down at their phones). HIT ONE: it can't die -- it staggers away from the hit with a low dopey moan; big,
// barely movable bodies: she can shove them a little and they block.
// CHEAP: ONE InstancedMesh per body type (a man, a woman) = 2 draws for the whole crowd, no shadows; the RIG + CLIPS live in the VERTEX SHADER -- every
// vertex carries its part (torso / head / jaw / arms / legs / drool), the joints pivot there, and the clips (idle sway + look up, look-around, shuffle
// walk, the hit stagger, phone) blend from 2 per-instance vec4s. The CPU only moves the walkers, writes the instance data, and thinks at GWK.hz (10 Hz);
// a huddle past GWK.far or off-screen sleeps. The body is a STAND-IN from primitives (vertex colours: skin, stained tank top, shorts, sneakers);
// his Tripo model drops in through gwkUseModel(url) (its vertices get their part by height / side, the same shader rig). Sandbox ?sb=gawkers (one
// (docs/GAWKERS.md: how they behave -- MOTHS TO A FLAME -- and his maybe-later idea)
// corner at night: 4 screens, a huddle of 4-8 each). Perf DEBUG: GAWKERS: ADD A HUDDLE, SCREENS: REPAIR ALL, the chip shows count + ms. Debug: JAX.gwk.
const GWK = { model: (() => { try { return localStorage.getItem('jax.gwkModel') === 'REAL' ? 'REAL' : 'BOX'; } catch (e) { return 'BOX'; } })(), path: [null, null], lookHer: (() => { try { return localStorage.getItem('jax.gwkLook') === 'HER'; } catch (e) { return false; } })(),
  sb: /[?&]sb=gawkers\b/.test(location.search), na: /[?&]sb=nightalley\b/.test(location.search), log: [], cap: 160, glR: 2.2, hz: 10, far: 70, list: [], screens: [], mesh: [], built: false, ms: 0, acc: 0, moanT: 0, uT: { value: 0 }, glowC: { value: new THREE.Color(.35, 1.4, 2.0) } };
if (GWK.sb) try { TIME.mode = 'NIGHT'; } catch (e) {}   /* (the corner is a night scene; not saved) */
/* ---- the stand-in body: primitives merged, every vertex tagged with its part (aP) + a vertex colour */
function gwkBody(woman) { const parts = [], C = (h) => new THREE.Color(h);
  const skin = C(woman ? 0xd9a07c : 0xb98560), top = C(woman ? 0xf0b8cc : 0xeeeae2), stainC = C(0x8a6a48), shorts = C(woman ? 0x4f6a8a : 0x6a5a7c), shoe = C(0xf2f2f2), dark = C(0x241c1c), mouth = C(0x5a1a22);
  const put = (geo, part, col, stain, kind = 0) => { geo = geo.toNonIndexed(); const n = geo.attributes.position.count, P = geo.attributes.position, cols = new Float32Array(n * 3), ap = new Float32Array(n).fill(part), ak = new Float32Array(n).fill(kind || (col === skin ? 2 : col === top ? 1 : col === shoe ? 3 : 0));
    for (let i = 0; i < n; i++) { let c = col; if (stain) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = Math.sin(x * 13.1 + y * 7.3) * Math.sin(z * 11.7 - y * 5.1) + Math.sin(x * 4.2 + z * 6.3); if (s > 1.15) c = stain; }
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setAttribute('aP', new THREE.BufferAttribute(ap, 1)); geo.setAttribute('aK', new THREE.BufferAttribute(ak, 1)); parts.push(geo); };   /* aK: 1 shirt, 2 skin, 3 shoe, 4 cap (the per-instance looks) */
  const W = woman ? .92 : 1;
  const T = (g, x, y, z, sx = 1, sy = 1, sz = 1) => g.scale(sx, sy, sz).translate(x, y, z);
  /* legs (0 L / 1 R) + sneakers */ for (const [s, part] of [[1, 5], [-1, 6]]) { put(T(new THREE.CylinderGeometry(.15, .13, .62, 6), s * .2 * W, .44, 0), part, skin); put(T(new THREE.BoxGeometry(.24, .14, .38), s * .2 * W, .07, .05), part, shoe); }
  put(T(new THREE.CylinderGeometry(.5 * W, .46 * W, .3, 9), 0, .82, 0), 0, shorts);                                                  /* shorts */
  put(T(new THREE.SphereGeometry(.5, 10, 7), 0, 1.06, .04, 1.08 * W, .95, 1.02), 0, skin);                                             /* the BELLY (skin under the shirt) */
  put(T(new THREE.SphereGeometry(.5, 10, 6, 0, Math.PI * 2, 0, Math.PI * .62), 0, 1.11, .02, 1.12 * W, 1.0, 1.05), 0, top, stainC);    /* the stained TANK TOP over it */
  put(T(new THREE.SphereGeometry(.4, 9, 6), 0, 1.4, 0, 1.15 * W, .8, .9), 0, top, stainC);                                            /* chest + shoulders */
  if (!woman) put(T(new THREE.BoxGeometry(.06, .5, .02), .16, 1.3, -.36), 0, dark); put(T(new THREE.BoxGeometry(.06, .5, .02), -.16, 1.3, -.36), 0, dark);   /* a backpack strap or two */
  /* arms (3 L / 4 R): upper + fore + hand */ for (const [s, part] of [[1, 3], [-1, 4]]) { put(T(new THREE.CylinderGeometry(.12, .1, .62, 6), s * .56 * W, 1.12, 0), part, skin); put(T(new THREE.SphereGeometry(.1, 5, 4), s * .57 * W, .78, .02), part, skin); }
  put(T(new THREE.BoxGeometry(.12, .016, .21).rotateX(.71), -.57 * W, .74, .16), 4, C(0x15161c), null, 5);   /* (2550) the PHONE in the right hand (aK 5: shown only in the phone pose; its top face is the lit screen) */
  put(T(new THREE.CylinderGeometry(.13, .15, .16, 6), 0, 1.6, .02), 1, skin);                                                           /* neck */
  put(T(new THREE.SphereGeometry(.23, 9, 7), 0, 1.78, .02, 1, 1.02, 1), 1, skin);                                                      /* head */
  put(T(new THREE.SphereGeometry(.245, 9, 4, 0, Math.PI * 2, 0, Math.PI * .45), 0, 1.81, -.01), 1, dark);                              /* hair */
  if (woman) put(T(new THREE.SphereGeometry(.12, 6, 4), 0, 2.0, -.12), 1, dark);                                                        /* her bun */
  put(T(new THREE.SphereGeometry(.255, 9, 4, 0, Math.PI * 2, 0, Math.PI * .42), 0, 1.83, 0), 1, C(0xc03848), null, 4); put(T(new THREE.BoxGeometry(.3, .03, .24), 0, 1.89, .24), 1, C(0xc03848), null, 4);   /* a CAP (per instance) */
  put(T(new THREE.SphereGeometry(.12, 8, 4, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), 0, 1.7, .14, 1, .9, .7), 2, skin);            /* the JAW (chin, hinged) */
  put(T(new THREE.SphereGeometry(.075, 6, 4), 0, 1.69, .2, 1, .8, .5), 2, mouth);                                                       /* the open MOUTH */
  put(T(new THREE.CylinderGeometry(.012, .02, .22, 5), .02, 1.56, .22), 7, C(0xd8e8f0));                                                /* the DROOL */
  const g = mergeGeometries(parts, false); g.computeVertexNormals(); return g; }
/* the shader RIG: each part pivots at its joint; the clips blend from the instance data (aI0: phase, around, look, walk; aI1: stag x, stag z, stag amt, glow) */
/* (2511) the PIVOTS are per body (uniforms): the box stand-in's, or measured off a rigged model's bones (gwkUseModel) -- neck (y), jaw (y, z), drool (y), shoulder (x, y), hip (x, y) */
const GWKPIV0 = { neck: 1.58, jawY: 1.71, jawZ: .1, drool: 1.67, shX: .52, shY: 1.42, hipX: .2, hipY: .78 };
function gwkMat(type = 0, opt = {}) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, map: opt.map || null }), pv = Object.assign({}, GWKPIV0, opt.piv || {});
  const U = { uGN: { value: new THREE.Vector4(pv.neck, pv.jawY, pv.jawZ, pv.drool) }, uGS: { value: new THREE.Vector4(pv.shX, pv.shY, pv.hipX, pv.hipY) } }; m.userData.gwkU = U;
  const naL = GWK.na && typeof NAGLC !== 'undefined' && typeof NAU !== 'undefined';   /* (2527) in the night alley: the ALLEY's light (the look worker's naCrowdLight + its fog), decided at creation */
  m.onBeforeCompile = sh => { sh.uniforms.uGT = GWK.uT; sh.uniforms.uGlowC = GWK.glowC; Object.assign(sh.uniforms, U); if (naL) Object.assign(sh.uniforms, NAU);   /* NAU: the same objects, written only by the alley */
    sh.vertexShader = `attribute float aP; attribute float aK; attribute vec4 aI0; attribute vec4 aI1; attribute vec4 aI2; uniform float uGT; uniform vec4 uGN; uniform vec4 uGS; varying float vGlow; varying vec2 vPh;
      vec3 gPal(float h) { return .55 + .45 * cos(6.2832 * (h + vec3(0., .33, .67))); }
      vec3 gRX(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + o; }
      vec3 gRZ(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z) + o; }
      vec3 gRY(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + o; }
      vec3 gPose(vec3 p, bool isN) { vec3 Z = isN ? vec3(0.) : vec3(0.); float t = uGT + aI0.x * 17., around = aI0.y, look = aI0.z, walk = aI0.w, P = aP;
        vec3 o = isN ? vec3(0.) : vec3(0.);
        if (abs(P - 5.) < .5 || abs(P - 6.) < .5) { float s = (P < 5.5 ? 1. : -1.) * sin(t * 6.) * .5 * walk; p = gRX(p, isN ? o : vec3(0., uGS.w, 0.), s); }
        if (abs(P - 3.) < .5 || abs(P - 4.) < .5) { float sd = P < 3.5 ? 1. : -1.; p = gRZ(p, isN ? o : vec3(sd * uGS.x, uGS.y, 0.), sd * (.22 + .04 * sin(t * 1.3)) * (P > 3.5 ? 1. - smoothstep(.0, -.6, look) : 1.));
          p = gRX(p, isN ? o : vec3(sd * uGS.x, uGS.y, 0.), -sd * sin(t * 6.) * .4 * walk + .1 * sin(t * 1.1 + sd) * (1. - walk) - (P > 3.5 ? max(0., -look) * 1.73 : 0.));
          if (P > 3.5) p = gRY(p, isN ? o : vec3(sd * uGS.x, uGS.y, 0.), smoothstep(.0, -.6, look) * .6); }   /* (phone) the right arm up, the phone at the face */
        if (P > .5 && P < 2.5 || abs(P - 7.) < .5) { vec3 nk = isN ? o : vec3(0., uGN.x, 0.);
          if (abs(P - 2.) < .5 || abs(P - 7.) < .5) p = gRX(p, isN ? o : vec3(0., uGN.y, uGN.z), .32 + .1 * sin(t * .8));   /* the jaw hangs open */
          if (abs(P - 7.) < .5 && !isN) { float st = 1. + .45 * (.5 + .5 * sin(t * .9)); p.y = uGN.w - (uGN.w - p.y) * st; }   /* the drool stretches */
          p = gRX(p, nk, -look * (look < 0. ? .42 : .62)); p = gRY(p, nk, around * sin(t * 1.7) * .9 + aI2.y); }   /* aI2.y: the GLANCE (head yaw, set on the CPU) */
        if (P < .5 && !isN && p.y > uGS.w) { float br = 1. + .018 * sin(t * 1.6); p.x *= br; p.z *= br; }   /* the BREATHING idle (chest + belly) */
        /* whole body: the dopey SWAY, the walk bob, the hit STAGGER (a lean away from the hit, about the feet) */
        p = gRZ(p, o, sin(t * 1.05) * .05 * (1. - walk)); p = gRX(p, o, sin(t * .8 + 1.3) * .03 * (1. - walk));
        if (!isN) p.y += abs(sin(t * 6.)) * .05 * walk;
        p = gRX(p, o, aI1.y * aI1.z * .42); p = gRZ(p, o, -aI1.x * aI1.z * .42);
        return p; }
` + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = gPose(objectNormal, true);')
      .replace('#include <color_vertex>', '#include <color_vertex>\n if (abs(aK - 1.) < .5 && aI2.z > .02) vColor.rgb = mix(vColor.rgb, gPal(aI2.z) * (.6 + .4 * vColor.g), .7); if (abs(aK - 2.) < .5) vColor.rgb *= aI2.w;')
      .replace('void main() {', (naL ? 'varying vec3 vNaW; varying vec3 vNaN;\n' : '') + 'void main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (abs(aK - 4.) < .5 && mod(aI2.x, 2.) < .5) transformed = vec3(0., 1.72, 0.); if (abs(aK - 3.) < .5 && aI2.x > 1.5) transformed.y *= .3;   /* the CAP or not, SANDALS (the sneaker sole only): aI2.x = cap + 2 sandals */\n float gPhA = smoothstep(.0, -.3, aI0.z); if (abs(aK - 5.) < .5) transformed = mix(vec3(-.54, .76, .06), transformed, gPhA);   /* the PHONE: out only in the phone pose */\n { float t = uGT + aI0.x * 17., fl = .72 + .16 * sin(t * 5.3) + .08 * sin(t * 23.7) + .3 * step(.9, fract(t * .37 + aI0.x));   /* its FLICKER: the scroll, the cuts */\n   vPh = vec2((abs(aP - 1.) < .5 || abs(aP - 2.) < .5 ? smoothstep(-.2, -.6, aI0.z) * max(0., normal.z * .75 - normal.y * .35 + .12) * (1. - smoothstep(1.7, 1.98, position.y) * .6) : abs(aP) < .5 ? smoothstep(-.2, -.6, aI0.z) * .4 * max(0., normal.z) * smoothstep(1.05, 1.4, position.y) : 0.) * fl, abs(aK - 5.) < .5 && dot(normal, vec3(0., .758, .652)) > .9 ? fl : 0.); }   /* x: the phone light on the FACE + a little on the chest (from below, the front), y: the screen itself */\n transformed = gPose(transformed, false); vGlow = aI1.w * smoothstep(.85, 1.7, position.y) * max(0., normal.z * .6 - normal.y * .45 + .2);   /* lit from the screen, from below */' + (naL ? '\n vNaW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vNaN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);' : ''));
    sh.fragmentShader = 'uniform vec3 uGlowC; varying float vGlow; varying vec2 vPh;\n' + (naL ? NAGLC + '\nvarying vec3 vNaW; varying vec3 vNaN;\n' : '') + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(.5, .78, 1.2) * (vPh.x * 2.4 * (diffuseColor.rgb * .85 + .06) + vPh.y * 1.6);   /* (2550) the PHONE light: a cold flickering glow on the face, the screen lit */\n' + (naL ? '' : ' totalEmissiveRadiance += uGlowC * vGlow * .55 * diffuseColor.rgb;   /* the screen light on their faces */'));
    if (naL) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = diffuseColor.rgb * naCrowdLight(vNaW, normalize(vNaN)) + totalEmissiveRadiance;   /* the alley's lamps + neon spills (the billboard's cyan) */
      outgoingLight = mix(outgoingLight, uFogC, 1. - exp(-length(vNaW - cameraPosition) * uFogD));   /* its air */
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'gwk4' + (opt.map ? 'm' : '') + (naL ? 'na' : ''); return m; }
function gwkMesh(type) { if (GWK.mesh[type]) return GWK.mesh[type]; const g = GWK.geo && GWK.geo[type] || gwkBody(type === 1), N = GWK.cap;
  const a0 = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), a1 = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a0.setUsage(THREE.DynamicDrawUsage); a1.setUsage(THREE.DynamicDrawUsage);
  const a2 = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a2.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI0', a0); g.setAttribute('aI1', a1); g.setAttribute('aI2', a2); const m = new THREE.InstancedMesh(g, gwkMat(type, GWK.opt && GWK.opt[type] || {}), N); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.name = 'gawkers ' + (type ? 'W' : 'M'); scene.add(m); m.userData.n = 0; return GWK.mesh[type] = m; }
/* ---- the SCREENS: a floating holo billboard (a frame + an animated canvas face) */
function gwkScreenTex(k) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d'), hue = [190, 320, 45, 150][k % 4];
  const g = x.createLinearGradient(0, 0, 256, 160); g.addColorStop(0, `hsl(${hue},90%,45%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360},90%,25%)`); x.fillStyle = g; x.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 160; i += 4) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, i, 256, 2); }
  x.fillStyle = '#fff4c8'; x.beginPath(); x.arc(92, 82, 44, 0, 6.283); x.fill(); x.fillStyle = '#e04050'; x.beginPath(); x.arc(92, 82, 36, .2, 6.1); x.fill();   /* a pizza-ish thing */
  x.fillStyle = '#fff4c8'; for (const [a, b] of [[80, 70], [104, 92], [90, 100], [110, 66]]) { x.beginPath(); x.arc(a, b, 6, 0, 6.283); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(160, 40, 70, 14); x.fillRect(160, 64, 54, 14); x.fillRect(160, 88, 62, 14);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
function gwkScreen(x, z, yaw, k) { const gy = groundUnder(x, z, player.pos.y + 30), g = new THREE.Group(), w = 2.8, h = 1.75, y = gy + 3.3;
  const fm = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: .4, metalness: .7 }), frame = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .12), fm);
  const sm = new THREE.MeshBasicMaterial({ map: gwkScreenTex(k), toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) }), scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm); scr.position.z = .065;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, .25, 10), fm); base.position.y = -h / 2 - .45; const beam = new THREE.Mesh(new THREE.CylinderGeometry(.04, .14, .5, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(.3, 1.5, 2.2), toneMapped: false, transparent: true, opacity: .45, depthWrite: false })); beam.position.y = -h / 2 - .2;
  g.add(frame, scr, base, beam); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g);
  const S = { g, scr, sm, frame, base, beam, x, z, y, yaw, w, h, alive: true, k, col: [[.35, 1.4, 2], [2, .5, 1.4], [2, 1.5, .4], [.5, 2, 1]][k % 4] }; GWK.screens.push(S); return S; }
function gwkScreenIn(S, p) { const dx = p.x - S.x, dz = p.z - S.z, c = Math.cos(-S.yaw), s = Math.sin(-S.yaw), lx = dx * c + dz * s, lz = -dx * s + dz * c; return Math.abs(lx) < S.w / 2 + .1 && Math.abs(p.y - S.y) < S.h / 2 + .1 && Math.abs(lz) < .3; }
function gwkBreak(S, at) { if (!S.alive) return; if (S.ext) return gwkBreakExt(S, at); S.alive = false; S.brokeT = clock; const p = at || new THREE.Vector3(S.x, S.y, S.z);
  S.sm.map = null; S.sm.color.setRGB(.03, .03, .05); S.sm.needsUpdate = true; S.beam.visible = false; S.scr.scale.set(1, 1, 1);
  for (let q = 0; q < 26; q++) spawnDebris(p.x + rand(-1, 1), p.y + rand(-.6, .6), p.z + rand(-1, 1), rand(-4, 4), rand(1, 5), rand(-4, 4), q % 3 ? 0x9fe8ff : 0x20242c, rand(.05, .14), rand(1, 2), 10);
  for (let q = 0; q < 22; q++) spark(p, new THREE.Vector3(rand(-6, 6), rand(-2, 6), rand(-6, 6)), rand(.3, .6), rand(.2, .4), q % 12, S.col, { drag: 2 });
  sfxSet('imp_glass', .8, .8, 1); sfxSet('crash', .4, 1.3, 1.5); setTimeout(() => { try { sfxSet('imp_glass', .4, 1.2, 1.4); } catch (e) {} }, 140);
  for (const G of GWK.list) if (G.S === S) { G.st = 'confused'; G.t = rand(1.8, 3.4); G.S = null; } GWK.log && GWK.log.push(['break', S.k]); }
function gwkRepair(S) { if (S.alive) return; if (S.ext) { try { naScreenFix(S.slot); } catch (e) {} S.alive = true; return; } S.alive = true; S.sm.map = gwkScreenTex(S.k); S.sm.color.setRGB(1.6, 1.6, 1.6); S.sm.needsUpdate = true; S.beam.visible = true; }
/* ---- (2499) THE NIGHT ALLEY (the look worker's ?sb=nightalley, his neurobliss ref): its screens (JAX.alley.screens: slot, pos, w, h, facing) are the
   huddles' screens -- the NEURO BLISS billboard (slot 4) gets a crowd of ~30 packed in front of it, facing it; shot, it is repainted dark + cracked through
   the alley's own naScreenDraw and its light (the slot's neon) goes off; its crowd looks round and shuffles off to the alley's other screens */
function gwkBreakExt(S, at) { const p = at || new THREE.Vector3(S.x, S.y, S.z); let ok = true;
  try { ok = naScreenBreak(S.slot, p) !== false; } catch (e) { console.warn('gawker billboard', e); }   /* (2502) the look worker's hook: black + cracks, its light off, glass + sparks + sound */
  S.alive = false; S.brokeT = clock; if (ok) shk('misc', .12);
  for (const G of GWK.list) if (G.S === S) { G.st = 'confused'; G.t = rand(1.8, 3.6); G.S = null; } GWK.log && GWK.log.push(['break', 'slot' + S.slot]); }
/* relit (naScreenFix: the alley's RELIGHT button too) -> the screen is a screen again; the phone-starers drift back to it */
if (typeof naScreenFix === 'function') naScreenFix = (nf => function (slot) { const r = nf.apply(this, arguments); try { for (const S of GWK.screens) if (S.ext && S.slot === slot) S.alive = true; } catch (e) {} return r; })(naScreenFix);
function gwkAlley() { GWK.alleyDone = true; const L = NA.screens || []; GWK.fixY = NA.y; let big = null;
  L.forEach((s, k) => { const S = { ext: true, slot: s.slot, x: s.pos[0], y: s.pos[1], z: s.pos[2], w: s.w, h: s.h, yaw: Math.atan2(s.facing[0], s.facing[2]), alive: true, k, col: [.35, 1.4, 2] };
    if (s.slot === 4) { Object.assign(S, { r0: 3, r1: 12.5, ang: .5 }); big = S; } else Object.assign(S, { r0: 1.2, r1: 2.8, ang: .7 }); GWK.screens.push(S); });
  if (big) { gwkHuddle(big, 30);
    /* (2557) three PHONE-STARERS stand at the crowd's near edge, side-on to the alley: their lit faces show from its mouth (inside the pack the bodies hide them) */
    const L3 = GWK.list.filter(G => G.S === big).sort((a, b) => (b.phone ? 1 : 0) - (a.phone ? 1 : 0)).slice(0, 3);
    L3.forEach((G, i) => { const a = big.yaw + [-.24, .04, .27][i], r = 12.2; G.phone = true; G.x = big.x + Math.sin(a) * r; G.z = big.z + Math.cos(a) * r; G.slot = [G.x, G.z]; G.yaw = big.yaw + [.95, -1.05, -.8][i]; G.glow = 0; G.look = -.75; G.dirty = true; }); } GWK.log.push(['alley', L.length]); }
/* ---- a gawker */
function gwkAdd(x, z, S, type) { const M = gwkMesh(type), i = M.userData.n; if (i >= GWK.cap) return null; M.userData.n++; M.count = M.userData.n;
  const G = { type, i, x, z, y: groundUnder(x, z, player.pos.y + 20), yaw: 0, st: 'idle', t: 0, S, slot: null, ph: Math.random(), phone: Math.random() < .25, look: 1, hy: 0, gl: 0, glT: 0, around: 0, walk: 0, stx: 0, stz: 0, sta: 0, glow: S ? 1 : 0, moanT: 0, vx: 0, vz: 0, dirty: true };
  if (GWK.fixY !== undefined) G.y = GWK.fixY;
  { const a2 = M.geometry.attributes.aI2; a2.setXYZW(i, (Math.random() < .3 ? 1 : 0) + (Math.random() < .35 ? 2 : 0), 0, Math.random() < .4 ? 0 : Math.random(), rand(.72, 1.18)); a2.needsUpdate = true; }   /* a cap + 2 sandals, the glance (live), the shirt's colour, the skin tone */
  if (G.phone) G.yaw = rand(0, 6.283);   /* the PHONE-STARERS: their own heading, not the screen's */
  if (S) G.slot = gwkSlot(S); GWK.list.push(G); return G; }
function gwkSlot(S) { const n = GWK.list.filter(G => G.S === S).length, a = S.yaw + rand(-(S.ang || .75), S.ang || .75) * (1 + n * .04 * (S.ang ? 0 : 1)), r = S.r0 ? rand(S.r0, S.r0 + (S.r1 - S.r0) * Math.min(1, .25 + n / 30)) : rand(1.3, 2.3) + n * .05;   /* (his mood ref) packed shoulder to shoulder under it */ return [S.x + Math.sin(a) * r, S.z + Math.cos(a) * r]; }
function gwkHuddle(S, n) { for (let q = 0; q < n; q++) { const sl = gwkSlot(S), G = gwkAdd(sl[0], sl[1], S, Math.random() < .4 ? 1 : 0); if (G) { G.slot = sl; G.x = sl[0]; G.z = sl[1]; } } }
function gwkNextScreen(G) { let best = null, bd = 1e9; for (const S of GWK.screens) { if (!S.alive) continue; const n = GWK.list.filter(o => o.S === S).length; const d = Math.hypot(S.x - G.x, S.z - G.z) + n * 1.5; if (d < bd) { bd = d; best = S; } } return best; }
function gwkHit(G, dir, k = 1) { const L = Math.hypot(dir.x, dir.z) || 1; G.stx = dir.x / L; G.stz = dir.z / L; G.sta = Math.min(1.2, G.sta + .8 * k); G.vx += G.stx * .9 * k; G.vz += G.stz * .9 * k; G.dirty = true;
  if (clock - G.moanT > .8 && clock - GWK.moanT > .14) { G.moanT = GWK.moanT = clock; gwkMoan(G); } }
function gwkMoan(G) { try { if (sfxSet(GWK.moanKey || 'gwk_moan', .75, .85, 1.05, new THREE.Vector3(G.x, G.y + 1.6, G.z)) !== false) return;   /* (2477) the sound worker's moan (2471: 4 variants, its own falloff + voice cap) */ sfxSet('body', .5, .32 + Math.random() * .08, .4); setTimeout(() => { try { sfxSet('rumble', .25, .55, .7); } catch (e) {} }, 60); } catch (e) {} }   /* (a stand-in: the sound worker's moan replaces it -- GWK.moanKey) */
/* ---- the tick: walkers move every frame; the rest think at GWK.hz, sleep when far */
const _gkM = new THREE.Matrix4(), _gkQ = new THREE.Quaternion(), _gkP = new THREE.Vector3(), _gkS = new THREE.Vector3(1, 1, 1), _gkY = new THREE.Vector3(0, 1, 0);
function gwkTick(dt) { const t0 = performance.now(), P = player, cp = camera.position; GWK.uT.value += dt; GWK.acc += dt; const think = GWK.acc >= 1 / GWK.hz; const tdt = GWK.acc; if (think) GWK.acc = 0;
  for (const G of GWK.list) { const far = Math.hypot(G.x - cp.x, G.z - cp.z) > GWK.far;
    if (far && G.st !== 'walk') continue;   /* asleep */
    if (think) { G.t -= tdt;
      if (G.st === 'confused' && G.t <= 0) { const S = gwkNextScreen(G); if (S) { G.S = S; G.slot = gwkSlot(S); G.st = 'walk'; } else { G.st = 'phone'; } }
      if (G.st === 'phone' && Math.random() < .05) { const S = gwkNextScreen(G); if (S) { G.S = S; G.slot = gwkSlot(S); G.st = 'walk'; } }
      const tl = G.gl > 0 ? (G.phone || G.st === 'phone' ? -.3 : .2) : G.st === 'idle' ? (G.phone ? -.75 : 1) : G.st === 'confused' ? .15 : G.st === 'phone' ? -.7 : .1, ta = G.st === 'confused' ? 1 : 0, tw = G.st === 'walk' ? 1 : 0, tg = G.S && G.S.alive && G.st === 'idle' && !G.phone ? 1 : 0;
      const k = 1 - Math.exp(-4 * tdt); G.look += (tl - G.look) * k; G.around += (ta - G.around) * k; G.walk += (tw - G.walk) * Math.min(1, 6 * tdt); G.glow += (tg - G.glow) * k; G.dirty = true;
      if (G.st === 'idle') for (const o of GWK.list) { if (o === G || o.S !== G.S) continue; const dx = G.x - o.x, dz = G.z - o.z, d = Math.hypot(dx, dz); if (d < .82 && d > 1e-3) { const k2 = (.82 - d) * .5; G.x += dx / d * k2; G.z += dz / d * k2; G.dirty = true; } }   /* bodies don't overlap */
      /* (2550) MOTHS TO A FLAME: nothing turns them but a screen. She passes close or bumps one: a GLANCE at her for a beat (the head only), then back */
      if (G.st === 'idle' || G.st === 'phone') { const pd = Math.hypot(P.pos.x - G.x, P.pos.z - G.z); if (G.gl <= 0 && pd < GWK.glR && Math.abs(P.pos.y - G.y) < 2 && clock - G.glT > 14) { G.gl = rand(.9, 1.5); G.glT = clock; } }
      let thy = 0; if (G.gl > 0) { G.gl -= tdt; let d = Math.atan2(P.pos.x - G.x, P.pos.z - G.z) - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); thy = Math.max(-1.1, Math.min(1.1, d)); }
      const ny = G.hy + (thy - G.hy) * (1 - Math.exp(-(G.gl > 0 ? 7 : 3) * tdt)); if (Math.abs(ny - G.hy) > 1e-3 || (G.hy && !thy && Math.abs(ny) < 1e-3)) { G.hy = Math.abs(ny) < 1e-3 ? 0 : ny; const a2 = GWK.mesh[G.type].geometry.attributes.aI2; a2.setY(G.i, G.hy); a2.needsUpdate = true; }
      if (G.S && G.st === 'idle' && !G.phone) { const ty = GWK.lookHer ? Math.atan2(player.pos.x - G.x, player.pos.z - G.z) : Math.atan2(G.S.x - G.x, G.S.z - G.z);   /* (switch) they stare at their screen, or turn to her */ let d = ty - G.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); G.yaw += d * Math.min(1, 2 * tdt); } }
    if (G.st === 'walk' && G.slot) { const dx = G.slot[0] - G.x, dz = G.slot[1] - G.z, d = Math.hypot(dx, dz); if (d < .25) { G.st = 'idle'; } else { const sp = Math.min(.75, d * 2); G.x += dx / d * sp * dt; G.z += dz / d * sp * dt; const ty = Math.atan2(dx, dz); let dy = ty - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); G.yaw += dy * Math.min(1, 3 * dt); } G.dirty = true; }
    if (G.sta > 0 || G.vx || G.vz) { G.sta = Math.max(0, G.sta - dt * 1.6); G.x += G.vx * dt; G.z += G.vz * dt; G.vx *= Math.exp(-4 * dt); G.vz *= Math.exp(-4 * dt); if (Math.abs(G.vx) + Math.abs(G.vz) < .01) G.vx = G.vz = 0; G.dirty = true; }
    /* BIG BODIES: she is pushed out (they barely give) */
    const ex = P.pos.x - G.x, ez = P.pos.z - G.z, ed = Math.hypot(ex, ez), R = .95; if (ed < R && Math.abs(P.pos.y - G.y) < 1.6) { const o = (R - ed) / (ed || 1); P.pos.x += ex * o * .85; P.pos.z += ez * o * .85; G.x -= ex * o * .15; G.z -= ez * o * .15; G.dirty = true; if (ed < .6 && clock - G.moanT > 2.5) { G.moanT = clock; gwkMoan(G); } if (G.gl <= 0 && clock - G.glT > 5) { G.gl = rand(1, 1.6); G.glT = clock; } }   /* bumped: a glance */
    if (G.dirty) { G.dirty = false; if ((G.st === 'walk' || G.sta > 0) && GWK.fixY === undefined) G.y = groundUnder(G.x, G.z, G.y + 1.5); const M = GWK.mesh[G.type], a0 = M.geometry.attributes.aI0, a1 = M.geometry.attributes.aI1;
      _gkQ.setFromAxisAngle(_gkY, G.yaw); _gkM.compose(_gkP.set(G.x, G.y, G.z), _gkQ, _gkS); M.setMatrixAt(G.i, _gkM); M.instanceMatrix.needsUpdate = true;
      const lc = Math.cos(-G.yaw), ls = Math.sin(-G.yaw), sx = G.stx * lc + G.stz * ls, sz = -G.stx * ls + G.stz * lc;   /* the stagger in its own frame */
      a0.setXYZW(G.i, G.ph, G.around, G.look, G.walk); a1.setXYZW(G.i, sx, sz, Math.min(1, G.sta), G.glow); a0.needsUpdate = a1.needsUpdate = true; } }
  if (GWK.list.length) { const S = GWK.screens.find(S => S.alive); if (S) GWK.glowC.value.setRGB(S.col[0] * .8, S.col[1] * .8, S.col[2] * .8); for (const S of GWK.screens) if (S.alive && !S.ext) { S.sm.map.offset.x = Math.sin(GWK.uT.value * .7 + S.k) * .02; S.scr.position.z = .065 + Math.sin(GWK.uT.value * 9 + S.k) * .002; } }
  GWK.ms = GWK.ms * .9 + (performance.now() - t0) * .1; }
/* ---- hits: rounds, melee, blasts stagger them (never hurt); a round into a screen breaks it */
bulletHit = (bh => function (p, dir, dmg) { try { if (GWK.list.length || GWK.screens.length) { for (const S of GWK.screens) if (S.alive && gwkScreenIn(S, p)) { if (dmg !== 0) gwkBreak(S, p.clone()); return 'glass'; }
      for (const G of GWK.list) if (Math.hypot(p.x - G.x, p.z - G.z) < .62 && p.y > G.y && p.y < G.y + 1.95) { if (dmg !== 0) gwkHit(G, dir || new THREE.Vector3(p.x - player.pos.x, 0, p.z - player.pos.z)); return 'stone'; } } } catch (e) {} return bh.apply(this, arguments); })(bulletHit);
explode = (ex => function (p, R = 2.3) { try { for (const G of GWK.list) { const d = Math.hypot(G.x - p.x, G.z - p.z); if (d < R + 1.2) gwkHit(G, new THREE.Vector3(G.x - p.x, 0, G.z - p.z), 1.5); } for (const S of GWK.screens) if (S.alive && Math.hypot(S.x - p.x, S.z - p.z) < R + .8 && Math.abs(S.y - p.y) < R + 1) gwkBreak(S, p.clone()); } catch (e) {} return ex.apply(this, arguments); })(explode);
if (typeof conMelee === 'function') conMelee = (cm => function (a, b, m, push) { let at = null; try { for (const G of GWK.list) { if (m.hitT.has(G)) continue; if (Math.hypot(b.x - G.x, b.z - G.z) < .9 && b.y > G.y && b.y < G.y + 2) { m.hitT.set(G, m.t); gwkHit(G, push || new THREE.Vector3(G.x - player.pos.x, 0, G.z - player.pos.z), 1.3); at = b.clone(); } } } catch (e) {} const r = cm.apply(this, arguments); return r || at; })(conMelee);
/* ---- his model, when it lands: its vertices get their part by height / side (the same shader rig) */
/* HIS MODEL (2511: "a real rigged gawker -- breathing idle, hit reactions, crowd movement, getting knocked around"): ONE GLB, MIXAMO bone names. Each vertex
   joins the part of its strongest bone (Head / Neck -> head, a Jaw bone -> jaw, Left* / Right* arm + hand -> the arms, Left* / Right* leg + foot -> the
   legs, Hips / Spine -> the body), the pivots are read off the bones' rest positions, his texture is kept -- and the SAME instanced shader rig drives it:
   still ONE draw per body type for the whole crowd (no per-gawker skeleton). Normalised to 1.95 m, feet at 0, facing +Z (Mixamo's front). Perf DEBUG:
   GAWKER MODEL BOX / REAL (jax.gwkModel; REAL needs GWK.path[type], set when his file lands); JAX.gwk.useModel(url, type) to try any Mixamo GLB. */
function gwkPartOf(name) { const n = String(name || '').replace(/^mixamorig\d*[:_]?/i, '').replace(/^.*:/, ''); if (/jaw/i.test(n)) return 2; if (/head|neck/i.test(n)) return 1;
  const L = /^left/i.test(n), Rr = /^right/i.test(n); if (/shoulder|arm|hand|thumb|index|middle|ring|pinky/i.test(n) && (L || Rr)) return L ? 3 : 4; if (/upleg|leg|foot|toe/i.test(n) && (L || Rr)) return L ? 5 : 6; return 0; }
function gwkUseModel(url, type = 0) { return new Promise(res => gltfLoader.load(url, gl => { try { gl.scene.updateMatrixWorld(true); const gs = []; let map = null, bones = null;
    gl.scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const n = g.attributes.position.count, ap = new Float32Array(n);
      if (o.isSkinnedMesh && g.attributes.skinIndex) { const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, B = o.skeleton.bones; bones = bones || B;
        for (let i = 0; i < n; i++) { let bw = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } ap[i] = gwkPartOf(B[bi] && B[bi].name); } }
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.setAttribute('aP', new THREE.BufferAttribute(ap, 1));
      if (!map && o.material && o.material.map) map = o.material.map; gs.push(g.index ? g.toNonIndexed() : g); });
    if (!gs.length) throw new Error('no mesh'); const g = mergeGeometries(gs, false); g.computeBoundingBox(); const bb = g.boundingBox, H = bb.max.y - bb.min.y, k = 1.95 / H, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    g.translate(-cx, -bb.min.y, -cz); g.scale(k, k, k); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n), 1)); g.computeVertexNormals();
    const piv = {}; if (bones) { const W = nm => { const b = bones.find(b => new RegExp(nm + '$', 'i').test(b.name.replace(/^mixamorig\d*[:_]?/i, ''))); if (!b) return null; const v = b.getWorldPosition(new THREE.Vector3()); return new THREE.Vector3((v.x - cx) * k, (v.y - bb.min.y) * k, (v.z - cz) * k); };
      const nk = W('Neck'), hd = W('Head'), la = W('LeftArm'), ra = W('RightArm'), lu = W('LeftUpLeg'), ru = W('RightUpLeg');
      if (nk) piv.neck = nk.y; if (hd) { piv.jawY = hd.y + .02; piv.jawZ = hd.z + .08; piv.drool = hd.y - .02; } if (la && ra) { piv.shX = (Math.abs(la.x) + Math.abs(ra.x)) / 2; piv.shY = (la.y + ra.y) / 2; } if (lu && ru) { piv.hipX = (Math.abs(lu.x) + Math.abs(ru.x)) / 2; piv.hipY = (lu.y + ru.y) / 2; } }
    GWK.geo = GWK.geo || []; GWK.opt = GWK.opt || []; GWK.geo[type] = g; GWK.opt[type] = { map, piv }; gwkSwap(type); GWK.modelIn = GWK.modelIn || []; GWK.modelIn[type] = { url, verts: n, tris: n / 3, piv, bones: bones ? bones.length : 0, map: !!map };
    console.log('[gawkers] model in', url, JSON.stringify(GWK.modelIn[type])); res(GWK.modelIn[type]); } catch (e) { console.warn('gawker model', e); res(null); } }, undefined, e => { console.warn('gawker model', e); res(null); })); }
/* the live crowd keeps every instance: a new InstancedMesh on the new body, the instance data copied over */
function gwkSwap(type) { const old = GWK.mesh[type]; if (!old) return; delete GWK.mesh[type]; const M = gwkMesh(type); M.userData.n = old.userData.n; M.count = old.count;
  M.instanceMatrix.array.set(old.instanceMatrix.array); M.instanceMatrix.needsUpdate = true; for (const a of ['aI0', 'aI1', 'aI2']) { M.geometry.attributes[a].array.set(old.geometry.attributes[a].array); M.geometry.attributes[a].needsUpdate = true; }
  scene.remove(old); old.material.dispose(); }
/* ---- the sandbox: one corner, 4 screens, a huddle each; the ambient spawners kept off round it (an encounter area that never arms) */
function gwkBuild() { GWK.built = true; const P = player, f = [Math.sin(P.yaw), Math.cos(P.yaw)], r = [f[1], -f[0]], at = (d, s) => [P.pos.x + f[0] * d + r[0] * s, P.pos.z + f[1] * d + r[1] * s];
  const spots = [[12, -7, .5], [16, 5, -.4], [24, -2, 0], [9, 9, -1.2]]; spots.forEach(([d, s, yo], k) => { const [x, z] = at(d, s), S = gwkScreen(x, z, P.yaw + Math.PI + yo, k); gwkHuddle(S, 4 + Math.floor(Math.random() * 5)); });
  try { if (typeof encAdd === 'function') encAdd({ id: 'gawkers', c: at(14, 0), r: 34, trig: 0, waves: [] }); } catch (e) {}
  try { lootToast('GAWKERS: SHOOT A SCREEN', 0x60e0ff); } catch (e) {} }
function gwkMore() { const P = player, a = rand(0, 6.28), d = rand(10, 26), x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d; const S = gwkScreen(x, z, Math.atan2(P.pos.x - x, P.pos.z - z), GWK.screens.length); gwkHuddle(S, 8); }
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (GWK.sb && !GWK.built && model && !selecting) gwkBuild(); if (GWK.na && !GWK.alleyDone && typeof NA !== 'undefined' && NA.built && !selecting) gwkAlley(); if (!selecting && (GWK.list.length || GWK.screens.length)) gwkTick(dt); } catch (e) { if (!GWK.err) { GWK.err = 1; console.warn('gawkers', e); } } return r; })(update);
/* (2503, the look worker: the alley's REAL look draws a planar mirror into a HalfFloat target -- a material drawn into a target is its own program variant)
   in the alley the crowd's two materials are drawn once into a tiny HalfFloat target at load too, so the first switch to REAL compiles nothing in play */
if (GWK.na) setTimeout(() => { try { const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }), was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(was); rt.dispose(); GWK.rtWarm = 1; } catch (e) { console.warn('gawker rt warm', e); } }, 60);
if ((GWK.sb || GWK.na) && GWK.model === 'REAL') setTimeout(() => { for (const ty of [0, 1]) if (GWK.path[ty]) gwkUseModel(GWK.path[ty], ty); }, 0);   /* his model, when its path is set */
if (GWK.sb || GWK.na) setTimeout(() => { try { for (const ty of [0, 1]) { const M = gwkMesh(ty); M.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -400, 0)); M.count = 1; M.userData.n = 0; M.instanceMatrix.needsUpdate = true; } } catch (e) { console.warn('gawker warm', e); } }, 0);   /* (2483) warmed at load: no compile in play */
setTimeout(() => { if (window.JAX) window.JAX.gwk = { GWK, more: gwkMore, build: gwkBuild, breakScreen: i => GWK.screens[i] && gwkBreak(GWK.screens[i]), repair: () => GWK.screens.forEach(gwkRepair), useModel: gwkUseModel, hit: (i, x = 1, z = 0) => GWK.list[i] && gwkHit(GWK.list[i], new THREE.Vector3(x, 0, z)) };
  if (typeof fpsChip === 'function') fpsChip = (fc => function (fps, worst, more) { let t = ''; try { if (GWK.list.length) t = 'GWK ' + GWK.list.length + ' · ' + GWK.ms.toFixed(2) + ' ms'; } catch (e) {} return fc.call(this, fps, worst, t ? (more ? more + ' · ' + t : t) : more); })(fpsChip);
  if (typeof perfRow !== 'function') return;
  const a = document.createElement('button'); a.textContent = 'GAWKERS: ADD A HUDDLE (a screen + 8)'; a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { gwkMore(); } catch (er) { console.warn(er); } }); perfRow('DEBUG', a);
  const mb = document.createElement('button'), ml = () => mb.textContent = 'GAWKER MODEL: ' + GWK.model + (GWK.model === 'REAL' && !GWK.path[0] ? ' (no file yet: the box)' : ''); ml(); mb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.model = GWK.model === 'REAL' ? 'BOX' : 'REAL'; try { localStorage.setItem('jax.gwkModel', GWK.model); } catch (er) {} ml(); }); perfRow('DEBUG', mb);
  const lb = document.createElement('button'), ll = () => lb.textContent = 'GAWKERS LOOK: ' + (GWK.lookHer ? 'AT HER' : 'AT THEIR SCREEN'); ll(); lb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.lookHer = !GWK.lookHer; try { localStorage.setItem('jax.gwkLook', GWK.lookHer ? 'HER' : 'SCREEN'); } catch (er) {} ll(); }); perfRow('DEBUG', lb);
  const b = document.createElement('button'); b.textContent = 'SCREENS: REPAIR ALL'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GWK.screens.forEach(gwkRepair); }); perfRow('DEBUG', b); }, 0);
