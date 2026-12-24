// ================================================================ THE ANIME MOUTH (Colin, Dec 24: "I think we should give CYAN an anime mouth"). docs/ANIME_MOUTH.md
// Drawn INSIDE her own skin, not on a card: her body's shader knows where on the resting mesh her lips are, covers them with her own skin colour (a smooth curve through the colours round them) and draws the mouth there.
// So it is on the surface from every side, moves with every bone, takes her light at every hour, and costs no extra draw: one sheet (textures/anime_mouth.png, 512, 16 shapes as distances = sharp at any size; tools/mouth/fit.mjs).
// PEACHES' first mouth (08 MOUTH: a card pinned to a lip triangle) stays as it is.
/* THE TABLE: who has one. on: 1 = wears it, 0 = placed but off (Colin picks from the sheet), no `at` = the mouth is covered. at = [middle x, the line of the lips y, half her painted mouth, how far back it counts z] on the resting mesh, cov = the cover [up, half width, half height] in half mouths,
   skin = her colour there (tools/mouth/fit.mjs prints at / cov / skin), size x, up in half mouths */
const AMT = {
  cyanb: { on: 1 }, cyanbase: { on: 1 }, cyanmin: { on: 0 }, cyan3: { on: 0 }, cyanrobe: { on: 0 }, cyberx: { on: 0 }, cyber4: { on: 0 }, peaches: { on: 0 }, pink: { on: 0, old: 1 }, moussa: { on: 0 }, bunny: { on: 0 }, bunnybase: { on: 0 }, rodeo: { on: 0 }, bug: { on: 0 },
  mammoth: { on: 0 }, kilo: { on: 0 }, kuro: { on: 0 }, hero_new: { on: 0 }, relic: { on: 0 }, r0h4: { on: 0 }, stretch: { on: 0 },
  cyan: { on: 0 }, cyber: { on: 0 }, cyber2: { on: 0 }, cyber3: { on: 0 }, bunnymix: { on: 0 }, jax: { on: 0 }, gillie: { on: 0 },
  havoc: { why: 'gas mask' }, roach: { why: 'gas mask' }, robot: { why: 'no face' }, pink2: { why: 'hood' } };
const AMP = {
  cyanb: { at: [-0.00014667,0.86758,0.012613,0.034202], cov: [-0.105,1.33,0.674], skin: [0.852,0.244,0.161,0.007,-0.002,-0.006,0.094,0.04,0.02,-0.005,-0.003,-0.013,-0.008,-0.007,-0.004,0.022,0.024,0.007] },
  cyanbase: { at: [0.00013842,0.81295,0.012181,0.021324], cov: [-0.25,1.32,0.648], skin: [0.876,0.318,0.203,-0.011,-0.013,-0.007,0.007,0.007,0.008,0.015,0.031,0.001,0.015,0.011,0.007,0.015,0.006,-0.001] },
  cyanmin: { at: [0.0014667,0.86367,0.01144,0.022585], cov: [-0.0385,1.36,0.846], skin: [0.893,0.267,0.162,0.019,0.01,0.008,0.142,0.071,0.043,-0.052,-0.023,-0.019,-0.007,-0.005,-0.002,0.011,0.016,0.004] },
  cyan3: { at: [0,0.87451,0.012613,0.021014], cov: [-0.174,1.33,0.628], skin: [0.853,0.284,0.198,0.003,0.001,0.001,0.026,0.015,0.009,0.014,0.012,0.003,-0.004,-0.005,0.001,0.009,0.002,0.001] },
  cyanrobe: { at: [0.0010267,1.504,0.018993,0.031883], cov: [-0.135,1.38,0.797], skin: [0.941,0.248,0.149,0.006,-0.004,-0.002,0.085,0.06,0.038,-0.032,-0.012,-0.012,-0.007,-0.003,0.001,-0.003,0.032,0.022] },
  cyberx: { at: [0,0.86263,0.01056,0.0179], cov: [-0.153,1.39,0.778], skin: [0.678,0.286,0.294,-0.014,-0.009,-0.009,0.081,0.041,0.043,-0.039,-0.022,-0.026,0.017,0.008,0.008,0.017,0.01,0.006] },
  cyber4: { at: [0.0020762,1.4981,0.019205,0.098363], cov: [-0.0541,1.38,0.932], skin: [0.63,0.137,0.051,0.003,0.001,-0.001,0.073,0.023,0.012,-0.033,-0.019,-0.012,0.007,0.002,-0.001,-0.006,-0.005,-0.001] },
  peaches: { at: [0.0029333,0.82983,0.0082133,0.086501], cov: [-0.0893,1.5,0.875], skin: [0.941,0.441,0.37,-0.011,0.007,0.001,0.039,0.025,0.028,-0.007,-0.02,-0.015,0.006,0.015,0.009,0.003,-0.003,-0.001] },
  pink: { at: [0.034881,12.905,0.087202,1.1583], cov: [-0.425,1.7,1.38], skin: [0.748,0.32,0.325,0.007,0.006,0.007,0.014,0.015,0.012,0.001,-0.002,-0.001,-0.001,0.001,0.004,-0.003,-0.008,-0.005] },
  moussa: { at: [0.0041067,0.88707,0.012907,0.0079262], cov: [0.0909,1.32,0.818], skin: [0.257,0.063,0.034,0.011,0.007,0.006,0.039,0.011,0.004,0.008,0,-0.003,0,0.001,0.001,0.005,0.002,0.001] },
  bunny: { at: [-0.00051333,1.408,0.014373,0.071849], cov: [-0.25,1.5,0.821], skin: [0.683,0.501,0.455,0.012,0.007,0.001,0.044,0.035,0.031,-0.038,-0.042,-0.038,0.011,-0.001,-0.001,0.008,-0.008,-0.01] },
  bunnybase: { at: [0.00051333,1.5295,0.017453,0.044644], cov: [-0.162,1.41,0.809], skin: [0.843,0.403,0.309,0.022,0.006,0.003,0.101,0.056,0.042,-0.055,-0.039,-0.031,0.006,0.003,0.004,-0.01,-0.028,-0.022] },
  rodeo: { at: [0.00029333,0.87772,0.010853,0.03263], cov: [0.027,1.38,0.946], skin: [0.803,0.181,0.053,0.001,-0.001,0.001,0.018,-0.005,-0.002,0.024,0.005,-0.004,0.009,0.003,0.002,-0.003,-0.007,-0.005] },
  bug: { at: [0,0.81566,0.01232,0.022377], cov: [-0.107,1.33,0.726], skin: [0.878,0.306,0.199,0.015,0.003,0.003,0.048,0.028,0.021,-0.017,-0.015,-0.008,0.011,0.004,0.004,0.011,0.002,0.003] },
  mammoth: { at: [0,0.88274,0.01408,-0.070806], cov: [-0.177,1.29,0.573], skin: [0.957,0.376,0.196,0.008,0,0.001,0.002,0.008,0.004,0.008,0.002,-0.007,-0.004,-0.002,-0.001,-0.008,-0.008,-0.004] },
  kilo: { at: [-0.00029333,0.91933,0.020533,0.045628], cov: [-0.179,1.2,0.607], skin: [0.516,0.1,0.029,-0.008,-0.002,0,0.045,0.008,0.002,-0.036,-0.015,-0.004,0,0.001,0.001,-0.01,-0.003,0] },
  kuro: { at: [0.00088,0.87174,0.0082133,0.028837], cov: [-0.0893,1.5,0.946], skin: [0.642,0.339,0.342,-0.053,-0.038,-0.038,-0.013,-0.016,-0.016,0.066,0.033,0.022,-0.029,-0.02,-0.016,0.039,0.013,0.011] },
  hero_new: { at: [0,1.5904,0.028234,-0.026938], cov: [-0.0455,1.25,0.391], skin: [0.405,0.236,0.194,0.003,-0.002,0.002,-0.077,0.018,0.037,0.029,0.038,0.027,0.013,0.001,-0.003,0.08,0.014,-0.003] },
  relic: { at: [0,1.5957,0.02112,0.052697], cov: [-0.0375,1.35,0.563], skin: [0.843,0.646,0.58,0.004,-0.004,-0.005,0.057,0.068,0.059,-0.023,-0.016,-0.017,0.014,0.011,0.008,-0.033,-0.019,-0.034] },
  r0h4: { at: [0.00029333,0.83916,0.0088,0.022197], cov: [-0.5,1.47,1], skin: [0.951,0.352,0.197,0.009,-0.007,-0.003,-0.045,0.006,0.024,-0.015,-0.012,-0.011,0.031,-0.005,0.002,-0.018,0.004,0.01] },
  stretch: { at: [0,0.91089,0.011733,0.041231], cov: [-0.313,1.35,0.813], skin: [0.138,0.036,0.017,0.013,0.004,-0.001,-0.024,-0.002,0,0.094,0.007,-0.001,-0.015,-0.005,0,0.05,0.002,-0.001] },
  jax: { at: [-0.0066733,1.4742,0.054413,0.027872], cov: [0.0142,1.13,0.278], skin: [0.934,0.323,0.151,0.006,0.001,0.003,0.002,-0.014,-0.008,0.033,-0.031,-0.014,-0.004,-0.012,-0.006,0.011,0.023,0.011] },
  gillie: { at: [-0.012834,1.4713,0.01925,0.01687], cov: [-0.213,1.37,0.68], skin: [0.851,0.441,0.194,-0.008,-0.002,0.002,-0.041,-0.024,-0.016,0.001,0,0,-0.003,0,-0.001,0.002,-0.001,0.001] },
  cyan: { at: [0.00352,0.84362,0.0093867,0.060972], cov: [-0.172,1.44,0.859], skin: [0.875,0.271,0.268,0.004,0.008,0.003,0.02,0.017,0.018,0.026,0.009,-0.003,0.003,0.004,0.003,0.014,0.011,0.004] },
  cyber: { at: [-0.0010267,1.5122,0.030287,0.041187], cov: [-0.0678,1.24,0.559], skin: [0.947,0.277,0.132,0.005,0.005,0.002,0.061,0.036,0.019,-0.015,-0.029,-0.02,0.002,0.001,0.004,-0.006,0.004,0.007] },
  cyber2: { at: [0.00051333,1.4832,0.023613,-0.01233], cov: [-0.0652,1.3,0.815], skin: [0.733,0.27,0.376,-0.001,-0.001,-0.001,0.168,0.075,0.091,-0.081,-0.039,-0.045,0.007,0,0.001,0.008,0.008,0.009] },
  cyber3: { at: [0,1.5065,0.022787,0.095988], cov: [-0.0227,1.32,0.784], skin: [0.874,0.311,0.359,0.018,0.006,0.004,0.049,0.007,0.022,0,0,-0.006,0.001,-0.007,-0.001,0.008,0.001,0.007] },
  bunnymix: { at: [0.0010267,1.5292,0.017453,0.044644], cov: [-0.132,1.41,0.853], skin: [0.841,0.397,0.305,0.019,0.004,0.001,0.106,0.058,0.044,-0.052,-0.034,-0.027,0.007,0.005,0.005,-0.012,-0.028,-0.023] } };
for (const id in AMP) Object.assign(AMT[id], AMP[id]);
const AMS = ['CALM', 'SMIRK', 'TALK SLIT', 'TALK', 'TALK E', 'TALK A', 'TALK O', 'SMALL O', 'GRITTED', 'SHOUT', 'HURT', 'LAUGH', 'GRIN', 'YAWN', 'SHUT', 'TALK CHEEKY'];
const AM = { on: true, set: {}, tune: {}, k: 0, hold: 0, two: 1 / 12, mood: null, moodT: 0, after: null, afterT: 0, pk: .04, spk: 0, was: 0, idle: 0, yawnT: 0, smT: 4, sm: 1, test: -1, testT: 0, far: 1, px: 0, err: 0, tex: null, ready: false, n: 0,
  U: { uAMs: { value: null }, uAMk: { value: new THREE.Vector4(0, 0, 1, 0) }, uAMc: { value: new THREE.Vector4(0, 0, 0, 0) }, uAMw: { value: new THREE.Vector3(0, -1e6, 0) } } };   /* uAMk: how much of it shows, up, size; uAMc: the shape's cell on the sheet, the calm one's (everybody else in her skin) */
try { AM.on = localStorage.getItem('jax.amouth') !== '0'; AM.set = JSON.parse(localStorage.getItem('jax.amouthset') || '{}') || {}; AM.tune = JSON.parse(localStorage.getItem('jax.amouthtune') || '{}') || {}; } catch (e) {}
const amErr = (w, e) => { if (AM.err++ < 4) console.warn('anime mouth ' + w, e); }, amWears = id => { const R = AMT[id]; return !!(AM.on && R && R.at && (AM.set[id] != null ? AM.set[id] : R.on)); };
/* her body's material: called while she loads (07), before it is compiled the first time */
function amPatch(m, id) { const R = AMT[id]; if (!m || !m.map || !R || !R.at || m.userData.amP) return; m.userData.amP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, s = R.skin, own = { uAMat: { value: new THREE.Vector4(...R.at) }, uAMv: { value: new THREE.Vector3(...R.cov) } };
  for (let i = 0; i < 6; i++) own['uAMq' + i] = { value: new THREE.Vector3(s[i * 3], s[i * 3 + 1], s[i * 3 + 2]) }; if (!AM.tex) amSheet();
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, AM.U, own);
    sh.vertexShader = 'uniform vec4 uAMat, uAMk; uniform vec3 uAMv, uAMw; varying vec4 vAM;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      { vec2 q = (position.xy - uAMat.xy) / uAMat.z; float f = step(uAMat.w, position.z), d = length((q - vec2(0., uAMv.x)) / uAMv.yz); vAM = vec4(q, f, step(distance(modelMatrix[3].xyz, uAMw), 2.5));
        objectNormal = normalize(mix(objectNormal, normalize(vec3(q.x * .22, -.12, 1.)), f * uAMk.x * .85 * (1. - smoothstep(.75, 1.35, d)))); }   /* her lips' bumps take no light any more: a plain, softly round place */`);
    sh.fragmentShader = `uniform sampler2D uAMs; uniform vec4 uAMk, uAMc; uniform vec3 uAMv, uAMq0, uAMq1, uAMq2, uAMq3, uAMq4, uAMq5; varying vec4 vAM;\n` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 amC = (vec2(vAM.x, vAM.y - uAMk.y) / uAMk.z + vec2(1.2, 1.65)) / 2.4, amX = dFdx(amC), amY = dFdy(amC); vec2 e = (vAM.xy - vec2(0., uAMv.x)) / uAMv.yz; float d = pow(dot(e * e, e * e), .25);
        if (vAM.z > .5 && uAMk.x > 0. && max(abs(vAM.x), abs(vAM.y)) < 3.2) {
          vec3 sk = clamp(uAMq0 + uAMq1 * e.x + uAMq2 * e.y + uAMq3 * e.x * e.x + uAMq4 * e.x * e.y + uAMq5 * e.y * e.y, 0., 1.);
          diffuseColor.rgb = mix(diffuseColor.rgb, sk * diffuse, (1. - smoothstep(.74, 1.02, d)) * uAMk.x);
          if (amC.x > .02 && amC.x < .98 && amC.y > .02 && amC.y < .98) { vec2 cell = vAM.w > .5 ? uAMc.xy : uAMc.zw; vec2 g = vec2(.25, -.25);
            vec3 t = (textureGrad(uAMs, cell + vec2(amC.x, 1. - amC.y) * .25, amX * g, amY * g).rgb * 2. - 1.) * 8.;   /* how deep inside the shape, the teeth, the tongue: in points of the sheet */
            float w = clamp(max(length(amX), length(amY)) * 128., .35, 9.); t.r += clamp((w - 2.) * .5, 0., 3.);   /* small on the screen: the pen gets fatter, so a smile never thins out to nothing */ vec3 c = clamp(t / w + .5, 0., 1.); float inr = clamp((t.r - 4.6) / w + .5, 0., 1.);
            vec3 col = mix(vec3(.017, .0035, .0075), vec3(.085, .009, .02), inr); col = mix(col, vec3(.62, .13, .16), c.b); col = mix(col, vec3(.86, .77, .69), c.g);
            diffuseColor.rgb = mix(diffuseColor.rgb, col, c.r * uAMk.x); } } }`); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|amth1'; }; m.needsUpdate = true; AM.n++; }
function amSheet() { AM.tex = texL.load('./textures/anime_mouth.png?v=' + BUILD, t => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; AM.ready = true; }, undefined, e => amErr('sheet', e)); AM.tex.flipY = false; AM.tex.colorSpace = THREE.NoColorSpace; AM.U.uAMs.value = AM.tex; }
const amCell = (k, v, o) => { const x = (k & 3) * .25, y = (k >> 2) * .25; if (o) { v.z = x; v.w = y; } else { v.x = x; v.y = y; } };

// ---- WHAT HER FACE DOES. A mood = a shape for a moment; her voice moves it by its loudness; else calm, a smirk now and then, a yawn when nothing happens for long
const AMR = { shout: 6, hurt: 5, laugh: 4, grin: 3, effort: 2 };
function amMood(n, k, T, then) { const M = AM.mood; if (M && AM.moodT > 0 && AMR[M.n] > AMR[n]) return; AM.mood = { n, k }; AM.moodT = T; AM.after = then || null; AM.hold = 0; AM.idle = 0; }
const AMLO = [2, 14, 7], AMMID = [3, 15, 6, 2], AMHI = [5, 4, 15, 5], AMSS = [4, 2, 4];
function amPick(L) { const c = L.filter(k => k !== AM.k); return c[Math.floor(Math.random() * c.length)]; }
function amWant(dt) { if (AM.testT > 0) { AM.testT -= dt; return AM.test; }
  /* her voice (08 mouthLevel: the lines through one listener) */ const l = typeof mouthLevel === 'function' && MOUTH.an ? mouthLevel() : 0; AM.pk = Math.max(.02, AM.pk * Math.pow(.6, dt), l); AM.lv = l; if (l > .008) { AM.spk = .35; AM.idle = 0; } else AM.spk -= dt; const said = AM.spk > 0, M = AM.moodT > 0 ? AM.mood : null; AM.moodT -= dt;
  if (AM.moodT <= 0 && AM.mood) { AM.mood = null; if (AM.after) { const a = AM.after; AM.after = null; amMood(...a); return AM.mood.k; } }
  if (M && (M.n === 'hurt' || M.n === 'shout' || M.n === 'effort')) return M.k;   /* a cry keeps its own shape; a grin or a laugh gives way to words */
  if (said) { AM.was = 1; const r = l / AM.pk; if (r < .1) return 14; let z = 0; const b = MOUTH.buf; for (let i = 1; i < b.length; i++) if ((b[i] > 0) !== (b[i - 1] > 0)) z++; /* a hiss = teeth */ return amPick(z > b.length * .3 ? AMSS : r < .32 ? AMLO : r < .62 ? AMMID : AMHI); }
  if (M) return M.k; if (AM.was) { AM.was = 0; AM.sm = 1; AM.smT = 1.6; } /* a line ends in a smirk */
  if (player.down || player.kd) return 10; AM.idle += dt; const room = selecting || AM.room; if (AM.idle > 28) { const y = AM.idle - 28; if (y < .25) return 7; if (y < .5) return 6; if (y < 2) return 13; if (y < 2.3) return 6; if (y < 3) return 14; AM.idle = -14; }
  AM.smT -= dt; if (AM.smT <= 0) { AM.sm ^= 1; AM.smT = AM.sm ? (room ? rand(5, 9) : rand(1.6, 3)) : (room ? rand(2.5, 5) : rand(6, 14)); } return AM.sm ? 1 : 0; }
const _amA = new THREE.Vector3();
function amTick(dt) { const U = AM.U, rec = RECS[charId], R = rec && AMT[rec.def.id]; if (!rec || rec.scene !== model || !R || !R.at || !AM.ready) { U.uAMk.value.x = 0; return; }
  if (R.old && typeof MOUTH !== 'undefined' && MOUTH.heroes[rec.def.id]) MOUTH.heroes[rec.def.id].mode = amWears(rec.def.id) ? 'off' : 'anime'; if (!amWears(rec.def.id)) { U.uAMk.value.x = 0; return; }
  let sk = rec.amSk; if (!sk) { rec.scene.traverse(o => { if (o.isSkinnedMesh && !o.userData.xray && !o.userData.outfit && [].concat(o.material).some(m => m && m.userData.amP) && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; }); if (!sk) return; rec.amSk = sk; rec.amHead = sk.skeleton.bones.find(b => /Head$/.test(b.name)); sk.geometry.computeBoundingBox(); rec.amH = 1.75 * R.at[2] / (sk.geometry.boundingBox.max.y - sk.geometry.boundingBox.min.y); }
  U.uAMw.value.setFromMatrixPosition(sk.matrixWorld);
  /* how big it is on the screen: small = no more talking (it would only flicker), smaller = her painted face again */ const d = Math.max(.05, camera.position.distanceTo((rec.amHead || sk).getWorldPosition(_amA))), px = AM.px = 2 * rec.amH * renderer.domElement.height / (2 * d * Math.tan(camera.fov * Math.PI / 360)), small = px < 7;
  const T = AM.tune[rec.def.id] || {}, far = 1 + .6 * clamp((26 - px) / 16, 0, 1); U.uAMk.value.set(clamp((px - 2.5) / 2, 0, 1), T.up != null ? T.up : R.up || 0, (T.size || R.size || 1) * far, 0);
  AM.hold -= dt; const w = amWant(dt); if (w !== AM.k && AM.hold <= 0) { AM.k = w; AM.hold = small ? .4 : AM.two; } amCell(AM.k, U.uAMc.value); }
mouthTick = (f => function (dt) { const r = f.apply(this, arguments); try { amTick(Math.min(dt, .1)); } catch (e) { amErr('tick', e); } return r; })(mouthTick);
/* what happens to her */
AM.room = /[?&]sb=(dressup|garage)\b/.test(location.search);
{ const on = (n, w) => { try { w(); } catch (e) { amErr(n, e); } };
  on('jump', () => { sfxVoiceJump = (f => function (dbl) { amMood('effort', dbl ? 9 : 8, dbl ? .2 : .26); return f.apply(this, arguments); })(sfxVoiceJump); });
  on('melee', () => { sfxMeleeVoice = (f => function (kind) { if (kind === 'fin' || kind === 'kiai') amMood('effort', kind === 'fin' ? 9 : 8, .3, kind === 'fin' ? ['effort', 8, .25] : null); return f.apply(this, arguments); })(sfxMeleeVoice); });
  on('land', () => { sfxVoiceLand = (f => function (k) { if (k > .45) amMood('effort', 8, .3); return f.apply(this, arguments); })(sfxVoiceLand); });
  on('hurt', () => { sfxHurt = (f => function (a) { amMood('hurt', 10, a >= HURTSND.big ? .6 : .35, a >= HURTSND.big ? ['effort', 8, .5] : null); return f.apply(this, arguments); })(sfxHurt); });
  on('hit', () => { enemyHitFx = (f => function (G, dmg, dir, p, killed) { if (killed || dmg >= 4) amMood('grin', 12, killed ? 1.3 : .8); return f.apply(this, arguments); })(enemyHitFx); });
  on('super', () => { supFire = (f => function () { const r = f.apply(this, arguments); if (r) amMood('shout', 9, 1.1, ['grin', 12, 1.2]); return r; })(supFire); });
  on('kills', () => { kfSlam = (f => function (word) { if (/^(MULTI|TRIPLE|KILLING)/.test(word)) amMood('laugh', 11, 1.4, ['grin', 12, .8]); return f.apply(this, arguments); })(kfSlam); }); }

// ---- THE SWITCHES: perf HERO > POSE & ANIM, and a row in the test menu of every test room (15d)
function amShow(k, T = 6) { AM.test = ((k % 16) + 16) % 16; AM.testT = T; AM.hold = 0; }
function amSay() { try { audio(); } catch (e) {} AM.testT = 0; const k = voKey(); if (!k) return false; voLoad(k, true); let id = voBag(k, ['t3', 't2', 't1'][Math.floor(Math.random() * 3)]); return id ? voOne(id, .9) : false; }
function amBar() { const D = document.createElement('div'); D.dataset.testbar = ''; D.style.cssText = 'display:flex'; const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(b); }); D.appendChild(b); return b; }; let k = -1;
  const nm = b => b.textContent = 'MOUTH: ' + AMS[k]; const s = mk('MOUTH: SHAPES >', () => { k = (k + 1) % 16; amShow(k); nm(s); }); mk('MOUTH: SAY A LINE', b => { b.textContent = amSay() ? 'MOUTH: SAY A LINE' : 'MOUTH: LOADING THE VOICE, AGAIN'; }); const o = mk('', () => { amFlip(); lo(); }), lo = () => o.textContent = amText(); lo(); document.body.appendChild(D); return D; }
const amText = () => { const R = AMT[charId]; return 'ANIME MOUTH: ' + (!AM.on ? 'OFF (everybody)' : !R || !R.at ? 'NONE (' + ((R && R.why) || 'this hero has no place for one') + ')' : amWears(charId) ? 'ON' : 'OFF (table)'); };
function amFlip() { const R = AMT[charId]; if (!R || !R.at) return; if (!AM.on) { AM.on = true; AM.set[charId] = 1; } else AM.set[charId] = amWears(charId) ? 0 : 1; if (AM.set[charId] === R.on) delete AM.set[charId]; try { localStorage.setItem('jax.amouth', AM.on ? '1' : '0'); localStorage.setItem('jax.amouthset', JSON.stringify(AM.set)); } catch (e) {} }
setTimeout(() => { if (window.JAX) JAX.amouth = { AM, AMT, AMS, show: amShow, say: amSay, mood: amMood, flip: amFlip }; if (typeof perfRow !== 'function') return; const P = 'HERO/POSE & ANIM', b = document.createElement('button'), l = () => b.textContent = amText(); l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 1000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); amFlip(); l(); }); perfRow(P, b); const a = document.createElement('button'); a.textContent = 'ANIME MOUTH: STEP THE SHAPES'; let k = -1; a.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); amShow(++k); a.textContent = 'ANIME MOUTH SHAPE: ' + AMS[k % 16]; }); perfRow(P, a);
  const c = document.createElement('button'); c.textContent = 'ANIME MOUTH: SAY A LINE'; c.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); amSay(); }); perfRow(P, c); const sv = (n, v) => { (AM.tune[charId] = AM.tune[charId] || {})[n] = v; try { localStorage.setItem('jax.amouthtune', JSON.stringify(AM.tune)); } catch (e) {} }, gv = (n, d) => { const T = AM.tune[charId] || {}, R = AMT[charId] || {}; return T[n] != null ? T[n] : R[n] != null ? R[n] : d; };
  if (typeof perfStep === 'function') { perfStep('ANIME MOUTH SIZE (this hero)', () => gv('size', 1), v => sv('size', v), .05, .5, 1.8, v => 'x' + (+v).toFixed(2), P); perfStep('ANIME MOUTH UP (this hero)', () => gv('up', 0), v => sv('up', v), .05, -1, 1, v => (+v).toFixed(2), P); }
  /* only where a test room has a menu already */ let B = null; const t = setInterval(() => { if (!B && typeof TMN !== 'undefined' && TMN.bars.length) { B = amBar(); clearInterval(t); } }, 1500); }, 0);
