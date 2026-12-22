// ================================================================ THE LAP'S FAR RANGE (Colin on the old one: "it just looks very shitty. When you drive around
// there's like a GRID on it that moves around based on your camera perspective"). The grid was 00c's horizon hills: they follow the camera, but their street grid
// + window specks were painted at fixed WORLD spots, so the pattern slid over the rock as you drove. This range replaces those hills (and the crane / highway
// scraps at their feet) over the lap. Three depths of real mountains, modelled at 560-2300 m with peaks, spurs, saddles, mesas and rock strata, then squashed
// along the view rays onto a thin shell ~500 m out (inside the far plane): from the middle the perspective is exactly that of the full-size range. Light and shade
// are painted into each facet, one small rock texture sticks to it, and the air (toward the sky, more with distance, mist at the feet) is baked per corner.
// One draw, unlit, no shadows, no per-frame work but the camera follow. Perf VEHICLES/ROADS: FAR MOUNTAINS (LAP = new on the lap only, the default / NEW / OLD).
const RNG = { mode: (() => { try { const v = localStorage.getItem('jax.farmtn'); return v === 'OLD' || v === 'NEW' ? v : 'LAP'; } catch (e) { return 'LAP'; } })(), mesh: null, tris: 0, on: false,
  U: { map: { value: null }, uN: { value: 0 }, uE: { value: 0 }, uAir: { value: new THREE.Color() }, uMist: { value: new THREE.Color() } },
  air: [0x9284c8, 0xb47a9e, 0x2b2558], mist: [0xb4a6da, 0xcf97ae, 0x352c66],   /* day / dusk / night */
  /* the three ranges: [foot m, back m, columns, rows, air at the crest, texture tiles round the ring] */
  L: [{ r0: 1650, r1: 2350, n: 330, m: 6, air: .5, tiles: 40 }, { r0: 960, r1: 1420, n: 270, m: 6, air: .24, tiles: 30 }, { r0: 540, r1: 800, n: 230, m: 5, air: .06, tiles: 22 }],
  /* what stands in them: [bearing, distance, height, half-width, kind (0 peak, 1 mesa, 2 broken shoulder), spurs] -- composed: a few heroes, room between them */
  P: [[ [.35, 2000, 520, 560, 0, 7], [.72, 2060, 330, 460, 0, 5], [1.55, 1980, 300, 520, 2, 6], [2.35, 2040, 590, 620, 0, 8], [2.72, 1960, 360, 420, 2, 5], [3.5, 2020, 280, 560, 0, 6], [4.3, 1990, 480, 520, 0, 7], [4.62, 2080, 350, 480, 0, 5], [5.45, 2000, 310, 560, 2, 6] ],
      [ [.05, 1190, 170, 290, 2, 6], [.95, 1200, 235, 330, 0, 7], [1.22, 1160, 130, 260, 2, 5], [1.95, 1180, 150, 270, 1, 0], [2.95, 1200, 205, 310, 0, 6], [3.2, 1150, 120, 270, 2, 5], [3.95, 1180, 160, 280, 1, 0], [4.95, 1200, 225, 330, 0, 8], [5.75, 1170, 145, 280, 2, 6] ],
      [ [.5, 670, 62, 150, 1, 0], [.72, 660, 38, 120, 2, 5], [1.7, 680, 48, 170, 2, 6], [2.55, 670, 70, 150, 1, 0], [3.7, 670, 52, 170, 2, 6], [4.45, 680, 44, 160, 2, 5], [5.25, 670, 66, 160, 1, 0], [6.0, 660, 40, 150, 2, 6] ]] };
function rngHash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function rngNoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = rngHash(i, j), b = rngHash(i + 1, j), c = rngHash(i, j + 1), d = rngHash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function rngRidged(x, y) { let v = 0, a = .5, s = 0; for (let o = 0; o < 4; o++) { const n = 1 - Math.abs(rngNoise(x, y) * 2 - 1); v += a * n * n; s += a; a *= .5; const t = x * 1.7 + y * 1.1; y = y * 1.7 - x * 1.1; x = t; } return v / s; }
const rngSm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* the height of range li at a real-size spot */
function rngH(li, x, z) { const L = RNG.L[li], sc = L.r0, wx = x + (rngNoise(x / sc * 5, z / sc * 5) - .5) * sc * .16, wz = z + (rngNoise(x / sc * 5 + 40, z / sc * 5) - .5) * sc * .16; let h = 0;
  for (const [a, r, H, R, kind, sp] of RNG.P[li]) { const dx = wx - Math.sin(a) * r, dz = wz - Math.cos(a) * r; let d = Math.hypot(dx, dz) / R; if (d > 1.7) continue;
    if (sp) { const g = Math.atan2(dx, dz) / 6.2832 * sp + a * 3 + d * .35, t = Math.abs(g - Math.floor(g) - .5) * 2; d *= 1 + (t - .45) * .62 * Math.min(1, d * 2.2); }   /* ridges run down from the summit, gullies between them */
    let v; if (kind === 1) { const e = 1 - d + (rngNoise(wx / R * 6, wz / R * 6) - .5) * .28; v = H * (.42 * rngSm(0, .44, e) + .3 * rngSm(.36, .47, e) + .28 * rngSm(.54, .64, e)) * (.93 + .1 * rngNoise(wx / R * 3, wz / R * 3)); }   /* a mesa: scree, then a cliff, then a flat broken top */
    else { const t = Math.max(0, 1 - d); v = H * (kind ? Math.pow(t, .95) * .8 + .2 * rngSm(.25, .4, t) : .74 * Math.pow(t, 1.35) + .26 * Math.pow(t, .8)); }
    h = Math.max(h, v) + Math.min(h, v) * .22; }
  const rg = rngRidged(wx / sc * 9 + li * 17, wz / sc * 9), lo = rngNoise(wx / sc * 3.1 + 9, wz / sc * 3.1), mid = rngSm(L.r0, L.r0 + (L.r1 - L.r0) * .45, Math.hypot(x, z));
  h = h * (.76 + .42 * rg) + sc * (li === 2 ? .034 : .05) * (.25 + .95 * lo) * (.45 + .9 * rg) * mid;   /* the low country that joins them */
  const st = sc * .021, q = h / st, f = q - Math.floor(q); return h * .55 + (Math.floor(q) + rngSm(.3, .85, f)) * st * .45; }   /* rock beds: ledge, face, ledge */
/* ONE painted rock tile (grey = no change): beds, cracks, broad dry-brush strokes; it wraps both ways */
function rngTex() { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = 'rgb(134,134,136)'; g.fillRect(0, 0, n, n); let sd = 77; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const stroke = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + ox, p[1] + oy) : g.moveTo(p[0] + ox, p[1] + oy)); g.stroke(); } };
  const tone = (d, a) => d ? `rgba(58,54,76,${a})` : `rgba(226,218,214,${a})`;
  for (let i = 0; i < 150; i++) { const x = R() * n, y = R() * n, l = 40 + R() * 110, s = (R() - .5) * 26; stroke([[x, y], [x + s * .4, y + l * .5], [x + s, y + l]], 8 + R() * 26, tone(R() < .5, .05 + R() * .07)); }   /* broad downhill brushwork */
  for (let b = 0; b < 13; b++) { const y = (b + R() * .7) / 13 * n, w = 3 + R() * 12, d = b % 2; for (let k = 0; k < 9; k++) { const x = k / 9 * n + R() * 20, l = 30 + R() * 60, yy = y + Math.sin(x / n * 6.2832 + b) * 7; stroke([[x, yy], [x + l * .5, yy + (R() - .5) * 5], [x + l, yy + (R() - .5) * 7]], w * (.5 + R() * .7), tone(d, .16 + R() * .16)); } }   /* the beds, broken */
  for (let i = 0; i < 70; i++) { let x = R() * n, y = R() * n; const p = [[x, y]]; for (let k = 0; k < 4; k++) { x += (R() - .5) * 22; y += 10 + R() * 24; p.push([x, y]); } stroke(p, 1.5 + R() * 2.5, tone(1, .3 + R() * .2)); stroke(p.map(q => [q[0] + 3, q[1]]), 1.5, tone(0, .22)); }   /* cracks, each with a lit lip */
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; }
function rngBuild() { const P = [], UV = [], C = [], c0 = new THREE.Color(), mk = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const lit = [mk(0xb394a6), mk(0xa2838f), mk(0x8d7478)], half = [mk(0x6e5f8a), mk(0x5d4e70), mk(0x4e4252)], shade = [mk(0x40386a), mk(0x332a50), mk(0x292236)], snowL = mk(0xf1e9f4), snowS = mk(0x9a93c8), moss = mk(0x6c6f4e), mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  RNG.L.forEach((L, li) => { const cols = [], S0 = 552 - li * 26, e = L.r0 * .008;   /* the shell each range is squashed onto: 552 / 526 / 500 m, 20 m thick, so its own folds sort */
    for (let i = 0; i < L.n; i++) { const a = (i + (rngHash(i, li) - .5) * .5) / L.n * 6.2832, sa = Math.sin(a), ca = Math.cos(a); let best = -1, rc = L.r1;
      for (let k = 0; k <= 26; k++) { const r = L.r0 + (L.r1 - L.r0) * k / 26, v = rngH(li, sa * r, ca * r) / r; if (v > best) { best = v; rc = r; } }
      rc = Math.max(rc, L.r0 * 1.03); const col = []; for (let j = 0; j <= L.m; j++) { const q = Math.pow(j / L.m, .85), jit = j && j < L.m ? (rngHash(i * 3.1, j + li * 7) - .5) * .5 / L.m : 0, r = L.r0 + (rc - L.r0) * Math.min(1, q + jit), x = sa * r, z = ca * r, h = j ? rngH(li, x, z) : -L.r0 * .03;
        const hx = j ? h : 0, nx = rngH(li, x - e, z) - rngH(li, x + e, z), nz = rngH(li, x, z - e) - rngH(li, x, z + e), l = Math.hypot(nx, 2 * e, nz); col.push({ a, r, h, x, z, n: [nx / l, 2 * e / l, nz / l], t: hx }); }
      cols.push(col); }
    const top = Math.max(...RNG.P[li].map(p => p[2]));
    const tri = (A, B, D, wrap) => { const ux = B.x - A.x, uy = B.h - A.h, uz = B.z - A.z, vx = D.x - A.x, vy = D.h - A.h, vz = D.z - A.z; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const jit = (rngHash(A.x, D.z) - .5) * .1; for (const V of [A, B, D]) { const sa = Math.sin(V.a), ca = Math.cos(V.a), S1 = S0 + (V.r - L.r0) / (L.r1 - L.r0) * 20, k = S1 / V.r, mx = nx * .7 + V.n[0] * .3, my = ny * .7 + V.n[1] * .3, mz = nz * .7 + V.n[2] * .3;
        /* the light always comes from the viewer's upper left, whichever way the car faces: every stretch of the range gets its lit and its shaded planes */
        const s = mx * (ca * .74 - sa * .32) + my * .34 + mz * (-sa * .74 - ca * .32) + jit, k1 = rngSm(-.2, .16, s), k2 = rngSm(.22, .52, s); let col = mix(mix(shade[li], half[li], k1), lit[li], k2);
        if (li === 2) col = mix(col, moss, rngSm(.6, .85, my) * .55); else { const sl = (li ? .3 : .205) * V.r - (rngNoise(V.x / 60, V.z / 60) - .5) * .06 * V.r, sn = rngSm(-.012 * V.r, .022 * V.r, V.h - sl) * rngSm(.34, .52, my + .06); col = mix(col, mix(snowS, snowL, k2), sn * .92); }   /* snow lies on the high ledges of the heroes, never on the steep faces */
        const el = V.h / V.r, foot = 1 - rngSm(-.004, .03 + .022 * (2 - li), el), air = Math.min(.97, L.air + (1 - L.air) * foot * (li === 2 ? .8 : .9));
        P.push(sa * S1, V.h * k, ca * S1); const u = (V.a + (wrap && V.a < 1 ? 6.2832 : 0)) / 6.2832 * L.tiles; UV.push(u, el * L.tiles / 6.2832 * 1.5 + .16 * rngNoise(V.x / L.r0 * 6, V.z / L.r0 * 6));
        c0.setRGB(col[0], col[1], col[2]); C.push(Math.sqrt(c0.r) * 255, Math.sqrt(c0.g) * 255, Math.sqrt(c0.b) * 255, air * 255); } };
    for (let i = 0; i < L.n; i++) { const A = cols[i], B = cols[(i + 1) % L.n], w = i === L.n - 1; for (let j = 0; j < L.m; j++) if ((i + j) % 2) { tri(A[j], B[j], A[j + 1], w); tri(B[j], B[j + 1], A[j + 1], w); } else { tri(A[j], B[j], B[j + 1], w); tri(A[j], B[j + 1], A[j + 1], w); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); RNG.tris = P.length / 9;
  RNG.U.map.value = rngTex(); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: RNG.U,
    vertexShader: 'attribute vec4 aC; varying vec4 vC; varying vec2 vU; varying float vE; void main() { vC = vec4(aC.rgb * aC.rgb, aC.a); vU = uv; vE = position.y / length(position.xz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uN, uE; uniform vec3 uAir, uMist; varying vec4 vC; varying vec2 vU; varying float vE;
      void main() { float al = smoothstep(-.014, .012, vE); if (al < .01) discard; float t = texture2D(map, vU).g * 1.9; vec3 c = vC.rgb * mix(1., t, .85);
        c *= mix(mix(vec3(1.), vec3(1.12, .8, .84), uE), vec3(.17, .19, .36), uN);                       /* dusk warms it, night turns it blue */
        c = mix(c, mix(uMist, uAir, smoothstep(.0, .07, vE)), vC.a * mix(1., .9, uN)); gl_FragColor = vec4(c, al);
        #include <colorspace_fragment>
      }` }));
  m.name = 'far range'; m.frustumCulled = false; m.renderOrder = -4.8; m.castShadow = m.receiveShadow = false; m.userData.noLook = true; m.visible = false; scene.add(m); return RNG.mesh = m; }
const _rnA = new THREE.Color();
function rngTick() { const G = typeof HZN !== 'undefined' && HZN.g, lap = !selecting && typeof rdOverLap === 'function' && rdOverLap(), was = G && G.terr && G.terr.visible, on = !!(was && (RNG.mode === 'NEW' || (RNG.mode === 'LAP' && lap)));
  if (!on) { if (RNG.mesh) RNG.mesh.visible = false; RNG.on = false; return; } const m = RNG.mesh || rngBuild(); G.terr.visible = G.edge.visible = G.cfar.visible = false; m.visible = RNG.on = true;
  const x = camera.position.x, z = camera.position.z, d = Math.hypot(x, z), k = Math.min(.03, d ? 14 / d : 0); m.position.set(x - x * k, camera.position.y, z - z * k);   /* a calm hair of parallax; its horizon is always the eye's */
  const U = RNG.U, n = typeof RD !== 'undefined' && RD.night === true && lap ? 1 : TIME.f, e = TIME.e; U.uN.value = n; U.uE.value = e; const set = (c, T) => c.setHex(T[0]).lerp(_rnA.setHex(T[1]), e).lerp(_rnA.setHex(T[2]), n); set(U.uAir.value, RNG.air); set(U.uMist.value, RNG.mist);
  if (lap && typeof RDLK !== 'undefined' && n < .5) { const r = RDLK.U.uReal.value; if (r > 0) { U.uAir.value.lerp(_rnA.setHex(0xb9c0c8), r); U.uMist.value.lerp(_rnA.setHex(0xccd2d6), r); } } }   /* under the REAL look's grey sky the air is grey too */
hznTick = (h => function () { h(); try { rngTick(); } catch (e) { if (!RNG.err) { RNG.err = 1; console.warn('far range', e); } } })(hznTick);
setTimeout(() => { if (window.JAX) window.JAX.range = RNG; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), N = { LAP: 'NEW on the lap, OLD elsewhere', NEW: 'NEW everywhere', OLD: 'OLD everywhere' }, lb = () => b.textContent = 'FAR MOUNTAINS: ' + N[RNG.mode]; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RNG.mode = RNG.mode === 'LAP' ? 'NEW' : RNG.mode === 'NEW' ? 'OLD' : 'LAP'; try { localStorage.setItem('jax.farmtn', RNG.mode); } catch (er) {} lb(); }); perfRow('VEHICLES/ROADS', b); }, 0);
