// ---------------------------------------------------------------- GRID WARP (his: "ROBITS... the bullets and all the explosions DEFORM the world and the grid
// -- like Geometry Wars... I wonder if we put in some of that code, how it would look in our game. Or a more LOCAL version, almost like bullets cutting
// through the air. Or since we're already on a grid, maybe it works perfectly with a 3D grid"). Three options on the perf panel (GRID WARP OFF / LOCAL /
// WORLD / CUBE), cheapest first; OFF by default until he picks.
// FROM ROBITS (colinwillow/robits index.html, Grid3D + GridSheet): every grid node is a damped spring to its rest spot (per 60 Hz frame v = (v + (rest - x)
// * .012) * .92 -- here dt-based: WARP.k 43 /s^2, WARP.c 5 /s), fed by three things -- push (a radial kick inside a radius, falling off linearly; negative
// = suck / implode), shock (a ring running outward at a fixed speed, kicking the nodes in its band -- the ripple) and dimple (a bullet's wake on the nodes
// it passes). Its colour ramps cyan -> magenta with the distortion (faint at rest, vibrant when pushed). Here the nodes also pull on their 4 neighbours
// (WARP.kn) so a kick travels as a sheet.
//   * LOCAL: no geometry -- a small fixed array of screen-space WARP SOURCES (look.js uWa / uWb, KL.wsrc): each live tracer parts the frame round its
//     path (a refraction-like push, strongest at the head), each impact / blast throws a ring. Strength: the weapon's damage, a bullet power-up, the combo.
//     (The loot session's COMBO ripple, KL.warp / uWp, is untouched and still runs on its own switch.)
//   * WORLD: a 64 x 64 spring field over 40 m round her (CPU, uploaded as an RGBA8 texture); the ground and every block material sample it in the FRAGMENT
//     stage: a neon line lattice on the 0.5 m cell edges, bent by the field, glowing with its energy (blocks never move -- the lines ripple across them;
//     the ground shows a faint lattice at rest). One texture read, uniform-gated: compiled once (warpSweep before the warm-up), no variant swap.
//   * CUBE: the same springs on the cube planet's six faces (40 x 40 each, one atlas); every kick is by 3-D distance, so a blast near an edge ripples
//     over it onto the next face. The faces' painted grid lines are bent by it (the map lookup is warped) and glow.
// Hooks: 03 explode -> warpBlast, 09 impactFx -> warpHit, 10 update -> warpTick, 10 warmAll -> warpSweep. Debug: JAX.warp.
const WARP = { mode: 'OFF', modes: ['OFF', 'LOCAL', 'WORLD', 'CUBE'], k: 43, c: 5, kn: 60, amp: .6, ms: 0, msAvg: 0,
  N: 64, size: 40, cN: 40, ringV: 12, tracers: true };
try { const m = localStorage.getItem('jax.gwarp'); if (WARP.modes.includes(m)) WARP.mode = m; } catch (e) {}
// the shader uniforms -- a function property, so a material patched while the parts are still loading never reads an uninitialised const
function warpU() { return warpU.u || (warpU.u = { uWfOn: { value: 0 }, uWfT: { value: null }, uWfO: { value: new THREE.Vector4(0, 0, 1, 64) }, uWfA: { value: .6 }, uWfRest: { value: .22 },
  uWcOn: { value: 0 }, uWcT: { value: null }, uWcN: { value: 40 }, uWcS: { value: 40 }, uWcR: { value: 5 } }); }
// ---- the field: sheets of N x N nodes (a sheet = origin O at node (0, 0), unit axes A (i) and B (j), normal Nr, spacing s); one RGBA8 texture, sheets side by side
class WarpField {
  constructor(sheets, N, flat) { this.S = sheets; this.N = N; this.flat = flat; const n = N * N * sheets.length; this.n = n;
    this.dx = new Float32Array(n); this.dy = new Float32Array(n); this.vx = new Float32Array(n); this.vy = new Float32Array(n);
    this.px = new Uint8Array(n * 4); this.tex = new THREE.DataTexture(this.px, N * sheets.length, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false; this.tex.wrapS = this.tex.wrapT = THREE.ClampToEdgeWrapping;
    this.shocks = []; this.awake = true; this.idle = 0; this.clear(); }
  clear() { this.dx.fill(0); this.dy.fill(0); this.vx.fill(0); this.vy.fill(0); for (let i = 0; i < this.n; i++) { const o = i * 4; this.px[o] = this.px[o + 1] = 128; this.px[o + 2] = 0; this.px[o + 3] = 255; } this.tex.needsUpdate = true; this.shocks.length = 0; }
  // p in a sheet's frame: u, v in nodes, h = height off its plane (0 on a flat field)
  _loc(S, p, o) { const x = p.x - S.O.x, y = p.y - S.O.y, z = p.z - S.O.z; o.u = (x * S.A.x + y * S.A.y + z * S.A.z) / S.s; o.v = (x * S.B.x + y * S.B.y + z * S.B.z) / S.s; o.h = this.flat ? 0 : x * S.Nr.x + y * S.Nr.y + z * S.Nr.z; return o; }
  // visit every node within R (3-D) of p: fn(index, dist, in-plane unit dir u, v)
  _each(p, R, fn) { const L = this._L || (this._L = {}), N = this.N;
    for (let f = 0; f < this.S.length; f++) { const S = this.S[f]; this._loc(S, p, L); if (Math.abs(L.h) >= R) continue; const rr = Math.sqrt(R * R - L.h * L.h) / S.s;
      const i0 = Math.max(0, Math.ceil(L.u - rr)), i1 = Math.min(N - 1, Math.floor(L.u + rr)), j0 = Math.max(0, Math.ceil(L.v - rr)), j1 = Math.min(N - 1, Math.floor(L.v + rr)); if (i0 > i1 || j0 > j1) continue;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const du = (i - L.u) * S.s, dv = (j - L.v) * S.s, dp = Math.hypot(du, dv), d = Math.hypot(dp, L.h); if (d >= R) continue;
        fn(f * N * N + j * N + i, d, dp > 1e-4 ? du / dp : 0, dp > 1e-4 ? dv / dp : 0); } } }
  push(p, R, k) { this.awake = true; this._each(p, R, (i, d, u, v) => { const f = (1 - d / R) * k; this.vx[i] += u * f; this.vy[i] += v * f; }); }   // ROBITS push / suck (k < 0)
  shock(p, str, life = 1, v = WARP.ringV) { this.awake = true; this.shocks.push({ p: p.clone(), r: 0, str, life, life0: life, v }); if (this.shocks.length > 12) this.shocks.shift(); }
  // a bullet's wake (ROBITS dimple, here sideways): nodes near the path a->b are parted away from the line
  seg(a, b, R, k) { this.awake = true; const N = this.N, A = this._A || (this._A = {}), B = this._B || (this._B = {});
    for (let f = 0; f < this.S.length; f++) { const S = this.S[f]; this._loc(S, a, A); this._loc(S, b, B); if (Math.min(Math.abs(A.h), Math.abs(B.h)) >= R && A.h * B.h > 0) continue;
      const r = R / S.s, i0 = Math.max(0, Math.ceil(Math.min(A.u, B.u) - r)), i1 = Math.min(N - 1, Math.floor(Math.max(A.u, B.u) + r)), j0 = Math.max(0, Math.ceil(Math.min(A.v, B.v) - r)), j1 = Math.min(N - 1, Math.floor(Math.max(A.v, B.v) + r));
      if (i0 > i1 || j0 > j1) continue; const eu = B.u - A.u, ev = B.v - A.v, ee = eu * eu + ev * ev;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const t = ee > 1e-6 ? Math.min(1, Math.max(0, ((i - A.u) * eu + (j - A.v) * ev) / ee)) : 0;
        const du = (i - A.u - eu * t) * S.s, dv = (j - A.v - ev * t) * S.s, h = A.h + (B.h - A.h) * t, dp = Math.hypot(du, dv), d = Math.hypot(dp, h); if (d >= R || dp < 1e-4) continue;
        const q = f * N * N + j * N + i, w = (1 - d / R) * k; this.vx[q] += du / dp * w; this.vy[q] += dv / dp * w; } } }
  // shift a flat field by whole nodes (it follows her; the warp stays locked to the world, ROBITS _scrollGrid)
  scroll(di, dj) { const N = this.N; for (const a of [this.dx, this.dy, this.vx, this.vy]) { const o = a.slice(); a.fill(0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const si = i + di, sj = j + dj; if (si >= 0 && si < N && sj >= 0 && sj < N) a[j * N + i] = o[sj * N + si]; } } this.awake = true; }
  step(dt) { if (!this.awake && !this.shocks.length) return false;
    const N = this.N, NN = N * N, dx = this.dx, dy = this.dy, vx = this.vx, vy = this.vy;
    for (let s = this.shocks.length - 1; s >= 0; s--) { const k = this.shocks[s]; k.r += k.v * dt; k.life -= dt; if (k.life <= 0) { this.shocks.splice(s, 1); continue; }
      const band = .9, Ro = k.r + band, Ri = Math.max(0, k.r - band), f0 = k.str * (k.life / k.life0) * dt * 18;
      this._each(k.p, Ro, (i, d, u, v) => { if (d <= Ri) return; const f = (1 - Math.abs(d - k.r) / band) * f0; vx[i] += u * f; vy[i] += v * f; }); }
    const K = WARP.k, KN = WARP.kn, damp = Math.exp(-WARP.c * dt), A = WARP.amp; let mv = 0;
    for (let f = 0; f < this.S.length; f++) { const o = f * NN;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = o + j * N + i;
        if (i === 0 || j === 0 || i === N - 1 || j === N - 1) { vx[q] *= damp; vy[q] *= damp; vx[q] -= dx[q] * K * dt; vy[q] -= dy[q] * K * dt; }   // the rim: no neighbours on one side, rest-spring only
        else { const lx = dx[q - 1] + dx[q + 1] + dx[q - N] + dx[q + N] - 4 * dx[q], ly = dy[q - 1] + dy[q + 1] + dy[q - N] + dy[q + N] - 4 * dy[q];
          vx[q] = (vx[q] + (lx * KN - dx[q] * K) * dt) * damp; vy[q] = (vy[q] + (ly * KN - dy[q] * K) * dt) * damp; }
        mv += Math.abs(vx[q]) + Math.abs(vy[q]); } }
    for (let q = 0; q < this.n; q++) { let x = dx[q] + vx[q] * dt, y = dy[q] + vy[q] * dt; const m = Math.hypot(x, y); if (m > A) { x *= A / m; y *= A / m; } dx[q] = x; dy[q] = y; }
    // pack: the sheets sit side by side, row j of sheet f at texel (f * N + i, j)
    const px = this.px, W = N * this.S.length;
    for (let f = 0; f < this.S.length; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = f * NN + j * N + i, o = (j * W + f * N + i) * 4, x = dx[q], y = dy[q];
      px[o] = 128 + Math.max(-127, Math.min(127, x / A * 127)) | 0; px[o + 1] = 128 + Math.max(-127, Math.min(127, y / A * 127)) | 0;
      px[o + 2] = Math.min(255, (Math.hypot(x, y) / .4 + Math.hypot(vx[q], vy[q]) * .04) * 255) | 0; }
    this.tex.needsUpdate = true;
    if (mv < this.n * .002 && !this.shocks.length) { if (++this.idle > 3) { this.awake = false; this.clear(); } } else this.idle = 0;
    return true; }
}
// ---- WORLD: one flat sheet round her, snapped to whole nodes
const WGF = (() => { const N = WARP.N, s = WARP.size / (N - 1); return new WarpField([{ O: new THREE.Vector3(), A: new THREE.Vector3(1, 0, 0), B: new THREE.Vector3(0, 0, 1), Nr: new THREE.Vector3(0, 1, 0), s, ci: null, cj: null }], N, true); })();
function warpFollow() { const S = WGF.S[0], N = WGF.N, ci = Math.round(player.pos.x / S.s), cj = Math.round(player.pos.z / S.s);
  if (S.ci !== null && (ci !== S.ci || cj !== S.cj)) { if (Math.abs(ci - S.ci) < N && Math.abs(cj - S.cj) < N) WGF.scroll(ci - S.ci, cj - S.cj); else WGF.clear(); }
  S.ci = ci; S.cj = cj; S.O.set((ci - (N - 1) / 2) * S.s, 0, (cj - (N - 1) / 2) * S.s);
  const U = warpU(); U.uWfO.value.set(S.O.x, S.O.z, 1 / (S.s * (N - 1)), N); }
// ---- CUBE: six sheets read off the planet body's own box faces (their uv corners), so a sheet's (i, j) IS the face's uv
let WCF = null;
function warpCubeField() { if (WCF || !CZ.body) return WCF; const g = CZ.body.geometry, P = g.attributes.position, UV = g.attributes.uv, I = g.index, N = WARP.cN, sheets = [];
  for (const G of g.groups) { const c = {}; for (let k = G.start; k < G.start + G.count; k++) { const v = I.getX(k); c[Math.round(UV.getX(v)) + ',' + Math.round(UV.getY(v))] = new THREE.Vector3().fromBufferAttribute(P, v).add(CZ.body.position); }
    const O = c['0,0'], A = c['1,0'].clone().sub(O), B = c['0,1'].clone().sub(O), L = A.length(); sheets[G.materialIndex] = { O, A: A.normalize(), B: B.normalize(), Nr: new THREE.Vector3().crossVectors(A, B).normalize(), s: L / (N - 1) }; }
  WCF = new WarpField(sheets, N, false); const U = warpU(); U.uWcT.value = WCF.tex; U.uWcN.value = N; U.uWcS.value = 2 * CZ.h; return WCF; }
// ---- the material patches (uniform-gated: one program, whatever the mode)
const WARPFS = `
  if (uWfOn > .5) { vec2 fq = (vWfW.xz - uWfO.xy) * uWfO.z;
    if (fq.x > 0. && fq.x < 1. && fq.y > 0. && fq.y < 1.) { vec4 wf = texture2D(uWfT, (.5 + fq * (uWfO.w - 1.)) / uWfO.w); vec2 wd = (wf.xy - .5) * 2. * uWfA; float we = wf.z;
      vec2 fe = min(fq, 1. - fq); float fade = smoothstep(0., .12, min(fe.x, fe.y));
      vec3 g = (vWfW - vec3(wd.x, 0., wd.y)) * 2., fw = max(fwidth(g), vec3(1e-4)), an = abs(vWfN), dl = abs(fract(g + .5) - .5);   /* the 0.5 m cell edges, bent by the field */
      vec3 ln = (1. - smoothstep(vec3(0.), fw * 1.5 + .03, dl)) * (1. - an) * (1. - smoothstep(.25, .6, fw));
      float L = max(ln.x, max(ln.y, ln.z)); vec3 col = mix(vec3(.2, .95, 1.), vec3(1., .18, .75), smoothstep(.15, .8, we));
      totalEmissiveRadiance += col * fade * (L * (uWfG * uWfRest + we * 2.4) + we * we * .3); } }
`;
function warpPatch(m, ground) { if (!m || !m.isMaterial || m.userData.wfP || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return; m.userData.wfP = 1;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, gU = { value: ground ? 1 : 0 };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r);
    if (sh.vertexShader.indexOf('#include <begin_vertex>') < 0 || sh.fragmentShader.indexOf('#include <emissivemap_fragment>') < 0) return;
    const U = warpU(); for (const k of ['uWfOn', 'uWfT', 'uWfO', 'uWfA', 'uWfRest']) sh.uniforms[k] = U[k]; sh.uniforms.uWfG = gU;
    sh.vertexShader = 'varying vec3 vWfW; varying vec3 vWfN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wfp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wfp = instanceMatrix * wfp;
      #endif
      vWfW = (modelMatrix * wfp).xyz; vWfN = normalize(mat3(modelMatrix) * objectNormal); }`);
    sh.fragmentShader = 'uniform float uWfOn, uWfA, uWfRest, uWfG; uniform sampler2D uWfT; uniform vec4 uWfO; varying vec3 vWfW; varying vec3 vWfN;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + WARPFS); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wf1' + (ground ? 'g' : ''); }; m.needsUpdate = true; }
function warpCubePatch(m, f, col) { if (!m || m.userData.wcP || !m.map) return; m.userData.wcP = 1; const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, fU = { value: f }, cU = { value: new THREE.Color(col) };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); if (sh.fragmentShader.indexOf('#include <map_fragment>') < 0) return;
    const U = warpU(); for (const k of ['uWcOn', 'uWcT', 'uWcN', 'uWcS', 'uWcR', 'uWfA']) sh.uniforms[k] = U[k]; sh.uniforms.uWcF = fU; sh.uniforms.uWcC = cU;
    sh.vertexShader = 'varying vec2 vWcU;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vWcU = uv;');
    sh.fragmentShader = 'uniform float uWcOn, uWcN, uWcS, uWcR, uWcF, uWfA; uniform sampler2D uWcT; uniform vec3 uWcC; varying vec2 vWcU;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `vec2 wcUv = vMapUv; float wcE = 0.;
        if (uWcOn > .5) { vec4 wf = texture2D(uWcT, vec2((uWcF * uWcN + .5 + vWcU.x * (uWcN - 1.)) / (6. * uWcN), (.5 + vWcU.y * (uWcN - 1.)) / uWcN));
          wcUv -= (wf.xy - .5) * 4. * uWfA / uWcS * uWcR; wcE = wf.z; }   /* the face's painted grid, bent by the field */
        ` + THREE.ShaderChunk.map_fragment.replace(/vMapUv/g, 'wcUv'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * wcE * 5. + mix(uWcC, vec3(1., .18, .75), wcE) * wcE * wcE * .5;'); };
  m.customProgramCacheKey = function () { return (pk ? pk.call(this) : '') + '|wc1'; }; m.needsUpdate = true; }
// every block family, the ground and the cube body (before the warm-up compiles them, and every .5 s for anything new)
function warpSweep(cube = true) { warpPatch(ground.material, true); for (const k in FAM) { const M = FAM[k]; if (M && M.material) for (const m of [].concat(M.material)) warpPatch(m, false); }
  if (cube && CZ.mats) CZ.mats.forEach((m, f) => warpCubePatch(m, f, CZFACES[f].col)); }
warpSweep(false); /* (CZ is declared further down: the cube body is patched on the first tick, before the warm-up) */
// ---- LOCAL: the screen-space sources (look.js reads KL.wsrc: n, a[i] = (from.xy, to.xy) in screen uv, b[i] = (width, strength, kind 0 tracer / 1 ring, ring radius))
KL.wsrc = { n: 0, a: Array.from({ length: 8 }, () => new THREE.Vector4()), b: Array.from({ length: 8 }, () => new THREE.Vector4()) };
const WRINGS = []; const _wA = new THREE.Vector3(), _wB = new THREE.Vector3(), _wC = new THREE.Vector3();
function warpPow(U) { const c = typeof COMBO !== 'undefined' ? COMBO.n : 0, lv = c >= 10 ? 3 : c >= 6 ? 2 : c >= 3 ? 1 : 0;   // the weapon, a power-up, the combo level
  return (U ? Math.min(2.2, .6 + (U.dmg || 1) * .4) * (U.pw ? 1.35 : 1) : 1) * (1 + lv * .35); }
function warpScr(p, o) { o.copy(p).project(camera); return o.z < 1 && Math.abs(o.x) < 1.6 && Math.abs(o.y) < 1.6; }
function warpLocal(dt) { const W = KL.wsrc; let n = 0; const tanH = Math.tan(camera.fov * Math.PI / 360);
  for (let i = WRINGS.length - 1; i >= 0; i--) { const R = WRINGS[i]; R.t += dt; if (R.t >= R.life) WRINGS.splice(i, 1); }
  for (let i = WRINGS.length - 1; i >= 0 && n < 4; i--) { const R = WRINGS[i]; if (!warpScr(R.p, _wA)) continue; const dist = Math.max(1, camera.position.distanceTo(R.p)), sc = 1 / (2 * dist * tanH), k = 1 - R.t / R.life;
    W.a[n].set((_wA.x + 1) / 2, (_wA.y + 1) / 2, 0, 0); W.b[n].set(Math.max(.012, R.w * sc), R.str * k * k * .02, 1, R.t * R.v * sc); n++; }
  if (WARP.tracers) for (let i = bullets.length - 1; i >= 0 && n < 8; i--) { const U = bullets[i]; if (!U.m) continue; const sp = U.v.length(); if (sp < 5) continue;
    _wB.copy(U.m.position); _wC.copy(U.v).multiplyScalar(-Math.min(U.age, .07)).add(_wB); if (!warpScr(_wB, _wA) || !warpScr(_wC, _wC)) continue;
    const dist = Math.max(1.5, camera.position.distanceTo(U.m.position)); W.a[n].set((_wC.x + 1) / 2, (_wC.y + 1) / 2, (_wA.x + 1) / 2, (_wA.y + 1) / 2);
    W.b[n].set(Math.min(.05, .5 / (2 * dist * tanH) + .006), .012 * warpPow(U) * Math.min(1, U.age * 20), 0, 0); n++; }
  W.n = n; }
// ---- the hooks
function warpOn(m) { return WARP.mode === m; }
function warpHit(p, dir, what) { if (WARP.mode === 'OFF') return; const k = warpPow(null);
  if (warpOn('LOCAL')) { WRINGS.push({ p: p.clone(), t: 0, life: .35, str: .8 * k, v: 6, w: .25 }); if (WRINGS.length > 16) WRINGS.shift(); }
  const F = warpOn('WORLD') ? WGF : warpOn('CUBE') ? WCF : null; if (F) { F.push(p, 1, 1.6 * k); F.shock(p, 1.2 * k, .5, 8); } }
function warpBlast(p, R = 2.3, power = 1) { if (WARP.mode === 'OFF') return;
  if (warpOn('LOCAL')) { WRINGS.push({ p: p.clone(), t: 0, life: .7, str: 2.2 * Math.min(1.6, power), v: 14, w: .9 }); if (WRINGS.length > 16) WRINGS.shift(); }
  const F = warpOn('WORLD') ? WGF : warpOn('CUBE') ? WCF : null; if (F) { F.push(p, R * 1.8, 5 * power); F.shock(p, 4 * power, 1.1); } }
function warpSuck(p, R = 4, k = 3) { const F = warpOn('WORLD') ? WGF : warpOn('CUBE') ? WCF : null; if (F) F.push(p, R, -k); }   // ROBITS suck: an implode (black holes, a pull) -- free for any part to call
let warpSw = 0;
function warpTick(dt) { const t0 = performance.now(), U = warpU(), m = WARP.mode;
  if ((warpSw -= dt) <= 0) { warpSw = .5; warpSweep(); }
  U.uWfOn.value = m === 'WORLD' ? 1 : 0; U.uWfT.value = WGF.tex; U.uWfA.value = WARP.amp;
  if (m === 'CUBE') warpCubeField(); U.uWcOn.value = m === 'CUBE' && WCF ? 1 : 0;
  if (m === 'LOCAL') warpLocal(dt); else KL.wsrc.n = 0;
  const F = m === 'WORLD' ? WGF : m === 'CUBE' ? WCF : null;
  if (F) { if (F === WGF) warpFollow();
    for (const B of bullets) { if (!B.m) continue; if (!B._wp) { B._wp = B.m.position.clone(); continue; } const k = warpPow(B); F.seg(B._wp, B.m.position, .9, 1.4 * k); B._wp.copy(B.m.position); }
    F.step(Math.min(dt, 1 / 30)); }
  WARP.ms = performance.now() - t0; WARP.msAvg += (WARP.ms - WARP.msAvg) * .05; }
function warpSet(m) { if (!WARP.modes.includes(m)) return; WARP.mode = m; try { localStorage.setItem('jax.gwarp', m); } catch (e) {} WGF.clear(); if (WCF) WCF.clear(); WRINGS.length = 0; KL.wsrc.n = 0;
  if (warpSet.lbl) warpSet.lbl(); }
setTimeout(() => {
  const row = document.querySelector('#perf .prow');
  if (row) { const b = document.createElement('button'); warpSet.lbl = () => b.textContent = 'GRID WARP ' + WARP.mode + (WARP.mode !== 'OFF' ? ' ' + WARP.msAvg.toFixed(2) + ' ms' : ''); warpSet.lbl();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); warpSet(WARP.modes[(WARP.modes.indexOf(WARP.mode) + 1) % WARP.modes.length]); sfxSet('ui', .5, 1.1, 1.2); }); row.insertBefore(b, row.firstChild);
    setInterval(() => { if (WARP.mode !== 'OFF') warpSet.lbl(); }, 1000); }
  if (window.JAX) window.JAX.warp = { WARP, set: warpSet, WGF, get WCF() { return WCF; }, hit: (x, y, z) => warpHit(new THREE.Vector3(x, y, z)), blast: (x, y, z, R, pw) => warpBlast(new THREE.Vector3(x, y, z), R, pw), suck: (x, y, z, R, k) => warpSuck(new THREE.Vector3(x, y, z), R, k) }; }, 0);
