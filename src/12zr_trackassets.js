// ---- TRACK ASSETS (part 12zr): the models round the road -- built in code, one painted atlas, one material (docs/ROAD_PIECES.md: the look; 12z_roads places them).
//   A model = a TA builder (taB) filled by taTube (trunks, limbs) + taCard (a bent, folded card of painted foliage) and baked into one geometry; the same
//   function makes the NEAR model and the FAR one (far = fewer, bigger cards from the same seed, so the outline holds across the swap).
//   taForest draws them: per model one instanced far mesh for the whole lap + a small near pool that takes the closest trees over (perf VEHICLES/ROADS: TRACK MODELS).
//   Alone, close up: node tools/taview.mjs <outdir> [asset,...]
const TA = { on: (() => { try { return localStorage.getItem('jax.tamod') !== 'OLD'; } catch (e) { return true; } })(), tex: null, mat: null, dep: null, U: { taT: { value: 0 } }, sets: [], nearR: 48, t: 0, err: 0, geos: {},
  /* atlas cells in px of 1024: x, y, w, h (y down) */
  CELL: { frond: [0, 0, 512, 512], frond2: [512, 0, 512, 512], will: [0, 512, 384, 512], fern: [384, 512, 256, 512], grass: [640, 512, 384, 256], bark: [640, 768, 384, 256] } };
const taRng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const taMix = (a, b, t) => a + (b - a) * t, taSat = v => v < 0 ? 0 : v > 1 ? 1 : v;

/* ---- THE ATLAS: painted light on neutral (the tint is the vertex + instance colour), brush-stroke blades with a lit side and a dark side */
function taBlade(c, x, y, ang, len, wid, bend, v) { const n = 7, L = [], R = [], M = []; let a = ang, px = x, py = y;
  for (let i = 0; i <= n; i++) { const t = i / n, w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .9)), .8) * (1 - t * .35) * .5, nx = -Math.sin(a), ny = Math.cos(a);
    L.push([px + nx * w, py + ny * w]); R.push([px - nx * w, py - ny * w]); M.push([px, py]); px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; a += bend / n; }
  const poly = (A, B, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(A[0][0], A[0][1]); for (const p of A) c.lineTo(p[0], p[1]); for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill(); };
  const rgb = (k, w) => `rgb(${Math.min(255, 255 * k) | 0},${Math.min(255, (246 - 34 * w) * k) | 0},${Math.min(255, (238 - 22 * w) * k) | 0})`;
  poly(L, R, rgb(v * .8, 1)); poly(L[0][1] < R[0][1] ? L : R, M, rgb(v * 1.06, 0));   /* the shaded half, then the lit half */ }
function taAtlasTex() { if (TA.tex) return TA.tex; const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d', { willReadFrequently: true }), rn = taRng(4242), C = TA.CELL, cell = (k, f) => { const [x, y, w, h] = C[k]; c.save(); c.beginPath(); c.rect(x + 3, y + 3, w - 6, h - 6); c.clip(); c.translate(x, y); f(w, h); c.restore(); };
  /* a weeping FROND: twigs fan out of the top centre, long lance blades hang off them, the back ones dark, the front ones lit */
  const frond = (nT, spread, bl) => (w, h) => { for (let lay = 0; lay < 3; lay++) for (let k = 0; k < nT; k++) { const f = (k + .5) / nT * 2 - 1 + (rn() - .5) * .16, a0 = Math.PI / 2 - f * spread, L = h * (.6 + rn() * .22) * (1 - Math.abs(f) * .1); let x = w / 2 + f * 26, y = 8, a = a0; const n = 11, v = [.5, .74, .97][lay];
      for (let i = 0; i < n; i++) { const t = i / n; a += (Math.PI / 2 - a) * .07; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n;
        for (const sd of [-1, 1]) if (rn() < .86) taBlade(c, x, y, a + sd * (.5 - t * .28 + rn() * .3), h * bl * (.75 + rn() * .5) * (1.05 - t * .3), 15 + rn() * 8, -sd * (.35 + rn() * .3), v * (.84 + rn() * .28)); }
      taBlade(c, x, y, a, h * bl * 1.05, 15, 0, v); } };
  cell('frond', frond(5, .62, .2)); cell('frond2', frond(4, .4, .25));
  /* WILLOW strands: thin cords, small leaves in a herringbone down each */
  cell('will', (w, h) => { for (let lay = 0; lay < 3; lay++) for (let k = 0; k < 8; k++) { const v = [.52, .76, 1][lay]; let x = w * (.1 + .8 * (k + rn() * .9) / 8), y = 4; const L = h * (.62 + rn() * .33), n = 26, dr = (x / w - .5) * .5 + (rn() - .5) * .3;
      for (let i = 0; i < n; i++) { const t = i / n; y += L / n; x += dr * (1 - t) * 3 + Math.sin(i * .5 + k) * .5; const e = t < .1 ? .6 : 1 - Math.max(0, t - .6) * 1.1; for (const sd of [-1, 1]) taBlade(c, x, y, Math.PI / 2 + sd * (.55 + rn() * .35), 27 * e + 6, 9.5 * e + 2, -sd * .3, v * (.84 + rn() * .3)); } } });
  /* a FERN blade: a rib from the foot, fingers both sides */
  cell('fern', (w, h) => { for (let lay = 0; lay < 2; lay++) for (let i = 0; i < 24; i++) { const t = i / 24, y = h - 6 - t * (h - 70), e = Math.sin(Math.PI * Math.min(1, .2 + t * .8)), v = .66 + lay * .3; for (const sd of [-1, 1]) taBlade(c, w / 2, y, -Math.PI / 2 + sd * (.95 - t * .5), w * .5 * e + 10, 21 * (1 - t * .4), -sd * .55, v * (.85 + rn() * .3)); } taBlade(c, w / 2, h, -Math.PI / 2, h - 12, 13, 0, .92); });
  cell('grass', (w, h) => { for (let k = 0; k < 64; k++) { const f = rn() * 2 - 1, v = .5 + k / 64 * .5; taBlade(c, w / 2 + f * w * .36, h, -Math.PI / 2 + f * .4 + (rn() - .5) * .3, h * (.45 + rn() * .5), 11 + rn() * 6, f * .5, v * (.85 + rn() * .3)); } });
  /* BARK: vertical strokes, cracks, a few pale scuffs; wraps left to right */
  cell('bark', (w, h) => { c.fillStyle = '#b4aca6'; c.fillRect(0, 0, w, h); for (let k = 0; k < 420; k++) { const x = rn() * w, y = rn() * h, l = 24 + rn() * 90, v = 80 + rn() * 175 | 0; c.strokeStyle = `rgba(${v},${v * .95 | 0},${v * .92 | 0},.5)`; c.lineWidth = 2 + rn() * 7; for (const o of [0, -w, w]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o + (rn() - .5) * 14, y + l / 2, x + o + (rn() - .5) * 8, y + l); c.stroke(); } } });
  /* the colour bled out under the clear pixels (no dark fringe), then our own mips: alpha scaled per cell-free level so thin blades keep their coverage far off */
  const im = c.getImageData(0, 0, S, S).data, base = new Uint8Array(im.buffer.slice(0)); for (let q = 0; q < base.length; q += 4) if (base[q + 3] < 8) { base[q] = 176; base[q + 1] = 160; base[q + 2] = 156; }
  { const [x0, y0, w, h] = C.bark; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const q = (y * S + x) * 4; if (base[q + 3] < 255) { const X = Math.min(x0 + w - 5, Math.max(x0 + 4, x)), Y = Math.min(y0 + h - 5, Math.max(y0 + 4, y)), p = (Y * S + X) * 4; base[q] = base[p]; base[q + 1] = base[p + 1]; base[q + 2] = base[p + 2]; base[q + 3] = 255; } } }
  const mips = [{ data: base, width: S, height: S }], cov = (d, k) => { let n = 0; for (let q = 3; q < d.length; q += 4) if (d[q] * k > 107) n++; return n / (d.length / 4); }, want = cov(base, 1);
  for (let s = S / 2, prev = base; s >= 1; s >>= 1) { const d = new Uint8Array(s * s * 4), ps = s * 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let r = 0, g = 0, b = 0, a = 0, w = 0; for (const o of [0, 4, ps * 4, ps * 4 + 4]) { const p = (y * 2 * ps + x * 2) * 4 + o, k = prev[p + 3] + 2; r += prev[p] * k; g += prev[p + 1] * k; b += prev[p + 2] * k; a += prev[p + 3]; w += k; } const q = (y * s + x) * 4; d[q] = r / w; d[q + 1] = g / w; d[q + 2] = b / w; d[q + 3] = a / 4; }
    prev = d; const out = d.slice(); if (s >= 8) { let lo = .5, hi = 4; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (cov(d, m) < want) lo = m; else hi = m; } for (let q = 3; q < out.length; q += 4) out[q] = Math.min(255, d[q] * hi); } mips.push({ data: out, width: s, height: s }); }
  const t = new THREE.DataTexture(base, S, S, THREE.RGBAFormat); t.mipmaps = mips; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; t.userData.cv = cv; return TA.tex = t; }

/* ---- THE MATERIAL: one Lambert program for every tree, bush and tuft. aF = (sway weight, tint weight, phase): the trunk keeps its own colour under the instance
   tint; both faces take the painted normal (a card lit from behind is not black); the wind is a slow lean + a flutter at the tips */
function taMats() { if (TA.mat) return TA.mat; const map = taAtlasTex(), sway = s => { s.uniforms.taT = TA.U.taT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aF; uniform float taT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { float ph = aF.z;
    #ifdef USE_INSTANCING
      ph += instanceMatrix[3].x * .37 + instanceMatrix[3].z * .23;
    #endif
      transformed.xz += vec2(sin(taT * 1.1 + ph), cos(taT * .83 + ph * 1.3)) * aF.x * .16; transformed.y += sin(taT * 2.7 + ph * 5. + position.x * 1.7) * aF.x * .045; }`); };
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide }); m.name = 'track foliage';
  m.onBeforeCompile = s => { sway(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
      vColor.xyz = color.xyz * mix(vec3(1.), instanceColor.xyz, aF.y); { float hi = smoothstep(.62, 1.25, color.r) * aF.y; vColor.xyz += vec3(.6, .24, .17) * hi * instanceColor.r; }
    #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .26;');   /* (light through the leaves) */ };
  m.customProgramCacheKey = () => 'tafol'; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .42, side: THREE.DoubleSide }); d.onBeforeCompile = sway; d.customProgramCacheKey = () => 'tafold'; TA.dep = d; return TA.mat = m; }

/* ---- THE BUILDER */
function taB() { return { p: [], n: [], u: [], c: [], f: [], i: [] }; }
function taGeo(B) { const g = new THREE.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); A('position', B.p, 3); A('normal', B.n, 3); A('uv', B.u, 2); A('color', B.c, 3); A('aF', B.f, 3); g.setIndex(B.i); g.computeBoundingSphere(); return g; }
const taUV = (cell, u, v) => { const [x, y, w, h] = TA.CELL[cell], e = 4; return [(x + e + u * (w - 2 * e)) / 1024, (y + e + v * (h - 2 * e)) / 1024]; };   /* (a DataTexture: v runs down with the rows) */
/* a tapered tube along P = [[x, y, z, r], ...]: the bark wraps it; dark at the foot, k0 -> k1 along it */
function taTube(B, P, sides, hex, k0 = 1, k1 = 1, sw0 = 0, sw1 = 0, knob = .12) { const c = new THREE.Color(hex), n = P.length, b0 = B.p.length / 3, T = new THREE.Vector3(), U = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(); let run = 0;
  for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], q = P[i], t = i / (n - 1); T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < .01) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); V.crossVectors(T, U);
    if (i) run += Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1], q[2] - P[i - 1][2]);
    for (let s = 0; s <= sides; s++) { const an = s / sides * 6.2832, kr = 1 + Math.sin(an * 3 + i * 1.9) * knob, x = Math.cos(an), y = Math.sin(an), nx = U.x * x + V.x * y, ny = U.y * x + V.y * y, nz = U.z * x + V.z * y, r = q[3] * kr; B.p.push(q[0] + nx * r, q[1] + ny * r, q[2] + nz * r); B.n.push(nx, ny, nz);
      const tri = Math.abs(((run * .4) % 2 + 2) % 2 - 1); B.u.push(...taUV('bark', s / sides, tri)); const k = taMix(k0, k1, t) * (.86 + .2 * ny); B.c.push(c.r * k, c.g * k, c.b * k); B.f.push(taMix(sw0, sw1, t), 0, 0); }
    if (i < n - 1) for (let s = 0; s < sides; s++) { const o = b0 + i * (sides + 1) + s, w = sides + 1; B.i.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } } }
/* a CARD: from p, heading yaw, the pitch running a0 -> a1 along its length (radians, + = up), folded along its middle; the normals swell out of cen */
function taCard(B, o) { const { p, yaw, len, wid, a0, a1, cell, cen, k0 = .6, k1 = 1, sw = 1, nv = 3, nu = 2, fold = .16, roll = 0, ph = 0, flip = 0, up = .45, warm = 0 } = o, b0 = B.p.length / 3, cy = Math.cos(yaw), sy = Math.sin(yaw); let r = 0, y = 0; const rc = Math.cos(roll), rs = Math.sin(roll);
  for (let j = 0; j <= nv; j++) { const t = j / nv, a = taMix(a0, a1, t);
    for (let i = 0; i <= nu; i++) { const f = i / nu * 2 - 1, w = f * wid * .5, fo = -Math.abs(f) * wid * fold * (.4 + t * .6), nr = -Math.sin(a), ny = Math.cos(a), R = r + nr * (fo + w * rs), Y = y + ny * (fo + w * rs), W = w * rc, X = p[0] + sy * R + cy * W, Z = p[2] + cy * R - sy * W, YY = p[1] + Y; B.p.push(X, YY, Z);
      let nx = X - cen[0], n2 = YY - cen[1], nz = Z - cen[2]; const l = Math.hypot(nx, n2, nz) || 1; nx /= l; n2 = n2 / l + up; nz /= l; const l2 = Math.hypot(nx, n2, nz) || 1; B.n.push(nx / l2, n2 / l2, nz / l2);
      B.u.push(...taUV(cell, flip ? 1 - i / nu : i / nu, t)); const k = taMix(k0, k1, Math.pow(t, .7)), cool = taSat(1 - k); B.c.push(k * (1 + warm * .1), k * (1 - cool * .42 + warm * .42), k * (1 - cool * .1)); B.f.push(sw * (.25 + t * .75), 1, ph); }
    if (j < nv) { const s = len / nv, am = taMix(a0, a1, (j + .5) / nv); r += Math.cos(am) * s; y += Math.sin(am) * s; } }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * w + i; B.i.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); } }
/* a limb's path: from a point, a heading, rising then arching over; a little wander */
function taLimb(rn, p, yaw, len, rise, drop, r0, r1, n = 5) { const P = []; let x = p[0], y = p[1], z = p[2], h = yaw; for (let i = 0; i <= n; i++) { const t = i / n; P.push([x, y, z, taMix(r0, r1, t)]); const a = taMix(rise, drop, t); h += (rn() - .5) * .5; x += Math.sin(h) * Math.cos(a) * len / n; z += Math.cos(h) * Math.cos(a) * len / n; y += Math.sin(a) * len / n; } return P; }

/* ---- 1. THE WEEPING MAPLE (his red trees): a sinuous dark trunk that leans and forks, limbs arching out, and on every limb an umbrella of long drooping fronds with
   air between the umbrellas. 6 m tall at scale 1. o.far = the far version */
function taMaple(o = {}) { const rn = taRng(o.seed || 11), far = !!o.far, B = taB(), BK = 0xa38474, lean = o.lean === undefined ? .8 : o.lean, tips = [];
  const T = [], n = 7, h = 3.7, w0 = rn() * 6.28; for (let i = 0; i <= n; i++) { const t = i / n; T.push([Math.sin(t * 4.6 + w0) * .42 * t + lean * t * t, -.3 + t * (h + .3), Math.cos(t * 3.9 + w0) * .42 * t, taMix(.25, .13, Math.pow(t, .7)) + (i === 0 ? .16 : i === 1 ? .03 : 0)]); }
  taTube(B, far ? T.filter((q, i) => i % 2 === 0 || i === n) : T, far ? 4 : 8, BK, .55, 1, 0, .1, .1);
  if (!far) for (let k = 0; k < 4; k++) { const a = k * 1.57 + (k * 7.3 % 1); taTube(B, [[Math.sin(a) * .16, .28, Math.cos(a) * .16, .12], [Math.sin(a) * .42, .04, Math.cos(a) * .42, .08], [Math.sin(a) * .85, -.12, Math.cos(a) * .85, .03]], 4, BK, .6, .5); }   /* the root flare */
  const nl = 5, a00 = rn() * 6.28; for (let k = 0; k < nl; k++) { const at = T[n - (k % 3)], ya = a00 + k * 6.283 / nl + (rn() - .5) * .5, L = 1.9 + rn() * .7 + (k % 2) * .4, P = taLimb(rn, at, ya, L, .95 - (k % 2) * .4, .05, .115, .045);
    taTube(B, far ? [P[0], P[3], P[5]] : P, far ? 3 : 5, BK, .85, 1, .1, .5); const e = P[5]; tips.push([e[0], e[1], e[2], 1.18 + rn() * .25]);
    const m = P[3], y2 = ya + (k % 2 ? 1 : -1) * (.8 + rn() * .4), Q = taLimb(rn, m, y2, 1 + rn() * .5, .8, .1, .06, .028, 3); if (!far) taTube(B, Q, 4, BK, .95, 1, .3, .5); tips.push([Q[3][0], Q[3][1], Q[3][2], .85 + rn() * .25]); }
  { const P = taLimb(rn, T[n], a00 + 1, 1.7, 1.45, .9, .12, .045); taTube(B, far ? [P[0], P[5]] : P, far ? 3 : 5, BK, .9, 1, .1, .5); const e = P[5]; tips.push([e[0], e[1] + .1, e[2], 1.35]); }
  let y0 = 1e9, y1 = -1e9; for (const t of tips) { y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]); }
  tips.forEach((t, q) => { const [x, y, z, R] = t, kh = taMix(.72, 1.06, (y - y0) / (y1 - y0 + .01)), cen = [x * .9, y - R * .75, z * .9], big = R > 1.1, ph = q * 1.7, a1 = rn() * 6.28;
    const ring = (n2, len, wid, p0, p1, dy, k0, k1, cell, warm) => { for (let i = 0; i < n2; i++) { const ya = a1 + dy * 9 + i * 6.283 / n2 + (rn() - .5) * .5, l = len * (.85 + rn() * .3); taCard(B, { p: [x + Math.sin(ya) * .06, y + dy, z + Math.cos(ya) * .06], yaw: ya, len: l, wid: wid * (.9 + rn() * .2), a0: p0 + (rn() - .5) * .25, a1: p1, cell, cen, k0: k0 * kh, k1: k1 * kh * (.92 + rn() * .16), nv: far ? 2 : 3, nu: far ? 1 : 2, ph: ph + i, flip: rn() < .5, roll: (rn() - .5) * .5, warm }); } };
    if (far) { ring(big ? 6 : 4, R * 1.7, R * 1.6, .55, -1.75, .02, .55, 1.04, 'frond', .3); return; }
    ring(big ? 6 : 4, R * 1.6, R * 1.15, -.15, -1.55, -.16, .34, .72, 'frond2', 0);    /* the dark under-skirt */
    ring(big ? 7 : 5, R * 1.55, R * 1.2, .4, -1.4, .04, .62, 1, 'frond', .15);         /* the dome */
    ring(big ? 4 : 3, R * 1.15, R * 1.05, .6, -1.25, .08, .8, 1.16, 'frond2', .6); });       /* the lit crown */
  return taGeo(B); }
TA.ASSETS = { maple: [() => taMaple({ seed: 11 }), () => taMaple({ seed: 11, far: 1 }), 0xe8283a], maple2: [() => taMaple({ seed: 29, lean: -.5 }), () => taMaple({ seed: 29, lean: -.5, far: 1 }), 0xf23a66] };

/* ---- THE FOREST: every tree of the lap. Per model: a far InstancedMesh holding only the trees in view (tested here, a frame behind, padded) and a near pool for the
   closest few; the matrices are rewritten only when the set changes. */
const TAF = { near: 5, t: 0, sig: '', vp: new THREE.Matrix4(), fr: new THREE.Frustum(), has: false, cp: new THREE.Vector3(), sp: new THREE.Sphere(), M: new THREE.Matrix4(), Q: new THREE.Quaternion(), P: new THREE.Vector3(), S: new THREE.Vector3(), Y: new THREE.Vector3(0, 1, 0), C: new THREE.Color() };
function taSet(G, name, near, far, spots, cap = TAF.near) { const mk = (kind, geo, n) => { const m = new THREE.InstancedMesh(geo, taMats(), Math.max(1, n)); m.name = 'track ' + name + ' ' + kind; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = kind === 'near'; m.customDepthMaterial = TA.dep; m.layers.enable(9); m.count = 0; m.setColorAt(0, TAF.C.setHex(0xffffff)); m.userData.noLook = true; G.add(m); return m; };
  for (const q of spots) { q.M = new THREE.Matrix4().compose(TAF.P.set(q.x, q.y, q.z), TAF.Q.setFromAxisAngle(TAF.Y, q.yaw), TAF.S.set(q.s, q.s * (q.sy || 1), q.s)); q.col = new THREE.Color(q.c); const v = .86 + ((q.x * 7.1 + q.z * 3.3) % 1 + 1) % 1 * .24; q.col.multiplyScalar(v); }
  TA.sets.push({ name, near: mk('near', near, cap), far: mk('far', far, spots.length), spots, sig: '', cap }); }
function taTick() { if (!TA.sets.length || !TAF.has) return; TA.U.taT.value = performance.now() / 1000 % 3600; TAF.fr.setFromProjectionMatrix(TAF.vp); const cp = TAF.cp, R2 = TA.nearR * TA.nearR;
  for (const T of TA.sets) { const L = []; for (let i = 0; i < T.spots.length; i++) { const q = T.spots[i], d = (q.x - cp.x) ** 2 + (q.y - cp.y) ** 2 + (q.z - cp.z) ** 2; TAF.sp.center.set(q.x, q.y + 3 * q.s, q.z); TAF.sp.radius = 5.5 * q.s + 3; q.d = d; if (d < 900 || TAF.fr.intersectsSphere(TAF.sp)) L.push(q); }
    L.sort((a, b) => a.d - b.d); let sig = '', k = 0; while (k < L.length && k < T.cap && L[k].d < R2) k++; for (let i = 0; i < L.length; i++) sig += (i === k ? '|' : ',') + L[i].id; sig += '/' + k; if (sig === T.sig) continue; T.sig = sig;
    const put = (m, A) => { A.forEach((q, i) => { m.setMatrixAt(i, q.M); m.setColorAt(i, q.col); }); m.count = A.length; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }; put(T.near, L.slice(0, k)); put(T.far, L.slice(k)); } }
const TAPAL = [0xf22e3a, 0xff6530, 0xff4a7c, 0xe62642, 0xff6d9e];
/* called by rdBuild with the kit's group, once the ground stands: RD.treeSpots = [{ x, y, z, hgt, yaw, m }] (m = its RD.maples row: the drifting leaves take the tree's colour) */
function taBuild(G) { TA.sets.length = 0; { const rd = G.children.find(o => o.name.startsWith('road ribbon')), ob = rd && rd.onBeforeRender;   /* the RENDER camera, read off the road's own draw (an empty instanced mesh is never drawn, so it cannot tell) */
    if (rd) rd.onBeforeRender = function (r, s, cam) { ob.apply(this, arguments); if (cam.isPerspectiveCamera && cam !== RDM.cam) { TAF.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); TAF.cp.setFromMatrixPosition(cam.matrixWorld); TAF.has = true; } }; }
  if (!TA.on || !RD.treeSpots || !RD.treeSpots.length) return; const g = k => TA.geos[k] || (TA.geos[k] = [TA.ASSETS[k][0](), TA.ASSETS[k][1]()]), A = [], B = [];
  RD.treeSpots.forEach((t, i) => { const h = Math.sin(t.x * 12.9 + t.z * 78.2) * 43758.5, r = h - Math.floor(h), zone = Math.sin(t.x * .021 + 1.3) + Math.cos(t.z * .027), c = TAPAL[Math.max(0, Math.min(4, Math.floor(zone * 1.1 + 2.2 + (r - .5) * 1.4)))], q = { id: i, x: t.x, y: t.y - .12, z: t.z, s: .78 + (t.hgt - 3) * .19, sy: .94 + r * .16, yaw: t.yaw, c }; if (t.m) { t.m.c = c; t.m.y = t.y + 4.3 * q.s; t.m.wide = 2.3 * q.s; } (r * 97 % 1 < .5 ? A : B).push(q); });
  taSet(G, 'maple A', ...g('maple'), A); taSet(G, 'maple B', ...g('maple2'), B); }
if (typeof update === 'function') update = (up => function () { const r = up.apply(this, arguments); try { if (TA.on && RD.built && RD.on) taTick(); } catch (e) { if (TA.err++ < 3) console.warn('track assets', e); } return r; })(update);
setTimeout(() => { if (window.JAX) window.JAX.trackAssets = { TA, TAF }; if (typeof RD === 'undefined' || typeof perfRow !== 'function' || !(RD.sb || /[?&]sb=drive\b/.test(location.search))) return;
  const b = document.createElement('button'), lb = () => b.textContent = 'TRACK MODELS: ' + (TA.on ? 'NEW (the modelled weeping maples)' : 'OLD (ball trees)') + (RD.mode === 'drive' ? ' (next load)' : ''); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); TA.on = !TA.on; try { localStorage.setItem('jax.tamod', TA.on ? 'NEW' : 'OLD'); } catch (er) {} if (RD.built && RD.mode === 'sb') { scene.remove(RD.G); RD.G.traverse(o => { if (o.geometry && !(o.name || '').startsWith('track ')) o.geometry.dispose(); }); RD.built = false; } lb(); }); perfRow('VEHICLES/ROADS', b); }, 0);
