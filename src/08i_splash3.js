// ---------------------------------------------------------------- (2029) THE MAJIA STING IN 3-D (Colin on the 2-D 2028 one: "why is it so 2-D?") -- the
// SOURCE SCENE of the boot clip (images/splash/majia_*.mp4; splash.js plays it). The title's own chamber (its deck, ring, cables) + its four REAL robot arms
// (05r) in a dim, grungy, hazy set: one SPOTLIGHT from above (its cone visible in the haze), fog falling off to dark, drifting haze sheets, a few CRT
// monitors with hacker screens + their wires at the edges. The two front arms LASER-DRAW the MAJIA mark as a HOLOGRAM in mid-air over the deck (beams
// from their tools, the trace glowing behind the pen, real sparks); it FILLS (bloom), holds, the arms retract, it glitches out, the light dies.
// Rendered through the game's own look (lookRender: the toon / CRT post + bloom). Live: index.html?splashscene=1 (loops). Offline: tools/splash_render.mjs
// calls SPL3.render(t) per frame at a fixed step and reads the canvas back; ffmpeg makes the clips. Nothing here runs unless ?splashscene=1.
// (2061, Colin on 2044/2059: "a nice beat ... fades in from black, does one little thing, fades out"; "no zoom, it's a logo"; "feels too 3-D"; the arms
// "both move at the same rate, almost 2-D") THE STUDIO CARD: a STATIONARY long lens (~17 deg, far back: the image flattens into a plate), the room
// nearly black (linear fog closing in right behind the mark, the spot low, the glow strips + screens dimmed; a vignette in the encode), the MAJIA mark the
// brightest thing. (2076, Colin on 2075: the arms "really fast, really cheesy" -- the laser from a laser HEAD, the logo forming like his ROBITS splash) A projector
// head on the deck projects a fan of light; ~2,000 shards stream out of its lens, each carrying its own cell of the exact logo, bloom into a slow phyllotaxis
// mandala and fly into place (the assembled swarm IS the mark); three see-through layers a touch apart in depth take over (flicker, scan bands, a glitch
// pulse); the arms are slow set dressing deep in the room; dust drifts. The fades
// to / from pure black are in the encode (tools/splash_render.mjs). (2069: "too dark" -- the 2041 room back at ~75 %; the mark ~22 % smaller; it ENDS on his
// exact logo, composited in the encode: the scene fades to black behind it.) ~4.1 s: draw .5-2.0 | lock 2.05 | crossfade 2.2-2.85 | hold | fade out 3.5-4.1.
const SPL3 = { on: false, want: /[?&]splashscene=1\b/.test(location.search), fixed: false, t: 0, T: 4.2, g: null, built: false, arms: [], err: 0, log: [] };
const SPLMARK = ["M301.47,546.1c1.96-1.02,5.84-3.38,8.98-7.94,3.22-4.69,4-9.27,4.23-11.48-3.41-38.5-6.82-77.01-10.23-115.51-21.2,45.75-42.39,91.5-63.59,137.25l-63.84-140.88-10.68,124c1.06,2.38,3.17,6.24,7.14,9.73,2.61,2.29,5.2,3.71,7.17,4.58h-47.66c2.58-2.03,5.81-5,8.89-9.11,3.4-4.53,5.42-8.88,6.65-12.13,2.01-22.69,4.02-45.38,6.04-68.07.44-3.49,5.54-44.66,6.01-67.77.06-2.94.08-8.45-2.59-14.64-4.05-9.4-11.41-14.08-14.12-15.63h53.74l53.61,121.04,53.1-121.04h50.76c-2.62,1.62-6.84,4.7-10.38,9.94-2.59,3.84-3.93,7.5-4.64,10.1,3.45,49.12,6.91,98.24,10.36,147.36.27,2.32,1.18,7.41,4.96,12.43,3.4,4.52,7.44,6.78,9.54,7.77h-63.45Z", "M562.01,545.97c-3-1.58-6.58-3.8-10.27-6.9-4.63-3.89-7.93-7.89-10.19-11.1-21.06-56.49-42.13-112.98-63.19-169.47h-53.22c1.75.83,7.61,3.86,10.81,10.8,2.24,4.87,2.09,9.33,1.88,11.44l-53.1,147.62c-1.07,2.53-2.81,5.9-5.65,9.37-3.32,4.05-6.84,6.66-9.37,8.24h44.55c-1.57-.75-4.98-2.65-7.55-6.6-3.29-5.04-3.07-10.14-2.94-11.78,5.48-13.9,10.97-27.8,16.45-41.7h66.82l16.57,45.06c.15,1.3.38,4.8-1.61,8.51-2.3,4.3-6.06,6.04-7.19,6.51h67.2ZM425.22,471.56l27.83-74.14,28.63,74.14h-56.46Z", "M665.35,358.5c-2.72,1.97-7.17,5.72-10.79,11.81-3.5,5.89-4.68,11.4-5.14,14.7v139.51c-9.93,43.06-43.97,72.55-79.83,73.04-31.02.42-52.58-20.99-57.52-26.16,31.68,15.07,66.29,10.73,85.73-9.58,12.96-13.55,15.61-33.58,16.27-41.61v-140.51c-.59-2.53-1.69-5.91-3.86-9.45-4.13-6.74-9.78-10.22-12.71-11.75h67.85Z", "M724.01,525.51c.37,2.73,1.41,7.67,4.84,12.74,2.59,3.83,5.55,6.29,7.6,7.72h-61.39c2.23-1.52,5.61-4.24,8.55-8.59,3.32-4.9,4.54-9.61,5.05-12.38v-141.41c-.6-3.28-1.92-8.28-5.09-13.67-3.32-5.63-7.28-9.31-9.93-11.42h66.43c-2.93,2.19-6.94,5.72-10.53,10.97-2.8,4.1-4.49,8-5.53,11.01v145.03Z", "M921.37,545.97c-2.74-1.72-6.39-4.44-9.93-8.5-3.83-4.4-6.1-8.73-7.43-11.83-19.25-55.71-38.5-111.43-57.75-167.14h-51.28c2.35,1.52,6.74,4.85,9.67,10.71,1.49,2.99,2.18,5.78,2.5,7.9-17.44,50.03-34.88,100.06-52.32,150.09-1.06,2.73-2.84,6.47-5.87,10.36-3.13,4.01-6.45,6.71-8.89,8.41h43.25c-1.51-.81-4.99-2.93-7.42-7.2-2.88-5.06-2.49-9.93-2.29-11.57,4.88-13.73,9.75-27.45,14.63-41.18h64.36l15.54,44.03c.14,1.52.24,4.87-1.51,8.54-2.15,4.51-5.74,6.67-7.03,7.38h61.77ZM792.79,471.56l27.83-74.14,28.63,74.14h-56.46Z"], SPLVB = [1004, 1010];
function spl3Strokes() { const paths = SPLMARK.map(d => new Path2D(d)), K = .25, c = document.createElement('canvas'); c.width = Math.ceil(SPLVB[0] * K); c.height = Math.ceil(SPLVB[1] * K); const q = c.getContext('2d'); q.scale(K, K); q.fillStyle = '#fff'; for (const p of paths) q.fill(p, 'evenodd');
  const d = q.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ink = { x: x0 / K, y: y0 / K, w: (x1 - x0 + 1) / K, h: (y1 - y0 + 1) / K }, MH = 200, k = MH / ink.h, cw = Math.ceil(ink.w * k) + 8, ch = MH + 8, c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch; const g = c2.getContext('2d');
  g.translate(4, 4); g.scale(k, k); g.translate(-ink.x, -ink.y); g.fillStyle = '#fff'; for (const p of paths) g.fill(p, 'evenodd'); const dd = g.getImageData(0, 0, cw, ch).data, A = (x, y) => x < 0 || y < 0 || x >= cw || y >= ch ? 0 : dd[(y * cw + x) * 4 + 3];
  const pts = new Map(); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (A(x, y) > 127 && (A(x - 1, y) <= 127 || A(x + 1, y) <= 127 || A(x, y - 1) <= 127 || A(x, y + 1) <= 127)) pts.set(y * cw + x, [x, y]);
  const out = []; while (pts.size) { let best = null; for (const [kk, p] of pts) if (!best || p[0] < best[1][0]) best = [kk, p]; let [kk, p] = best; pts.delete(kk); const S = [p]; let n = 0;
    for (;;) { let nk = null, np = null, bd = 1e9; for (let r = 1; r <= 3 && !nk; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const k2 = (p[1] + dy) * cw + p[0] + dx, q2 = pts.get(k2); if (q2) { const d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; nk = k2; np = q2; } } }
      if (!nk) break; pts.delete(nk); p = np; if (++n % 3 === 0) S.push(p); }
    if (S.length > 5) out.push(S.map(([x, y]) => [(x - 4 - (cw - 8) / 2) / MH, -((y - 4) / MH - .5)])); }   /* mark heights, centred, y up */
  return { out, ink, paths, aspect: ink.w / ink.h }; }
function spl3Build() { const C = CHB.g; if (!C) return false; const g = SPL3.g = new THREE.Group(); g.name = 'spl3'; C.add(g); const D = CHB.DECK || .82;
  // the HOLOGRAM: the mark's outline as ribbons (one mesh per arm, revealed in drawing order), the fill on a plane; both additive, HDR (bloom)
  const ST = SPL3.st = spl3Strokes(), MHm = .42, CY = D + 1.18, CZ = .35; SPL3.mh = MHm; SPL3.c = new THREE.Vector3(0, CY, CZ);
  const job = [[], []]; for (const s of ST.out) { let cx = 0; for (const p of s) cx += p[0]; job[cx / s.length < 0 ? 0 : 1].push(s); }
  SPL3.jobs = job.map((J, i) => { const pos = [], seq = []; let L = 0; const w = .0075;
    for (const s of J) for (let j = 1; j < s.length; j++) { const a = s[j - 1], b = s[j], ax = a[0] * MHm, ay = a[1] * MHm + CY, bx = b[0] * MHm, by = b[1] * MHm + CY, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-4, nx = -dy / l * w, ny = dx / l * w;
      pos.push(ax + nx, ay + ny, CZ, ax - nx, ay - ny, CZ, bx + nx, by + ny, CZ, ax - nx, ay - ny, CZ, bx - nx, by - ny, CZ, bx + nx, by + ny, CZ); L += l; seq.push([L, bx, by]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setDrawRange(0, 0);
    const col = i ? new THREE.Color(.5, 2.6, 3.2) : new THREE.Color(3.4, .5, 2.6), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 8; g.add(m);
    return { m, seq, L, col }; });
  { const cv = document.createElement('canvas'), H = 512, W = Math.round(H * ST.aspect * 1.12); cv.width = W; cv.height = H; const q = cv.getContext('2d'), k = H * .86 / ST.ink.h; q.translate(W / 2, H / 2); q.scale(k, k); q.translate(-(ST.ink.x + ST.ink.w / 2), -(ST.ink.y + ST.ink.h / 2)); q.fillStyle = '#fff'; for (const p of ST.paths) q.fill(p, 'evenodd');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const U = SPL3.U = { map: { value: tex }, uK: { value: 0 }, uT: { value: 0 }, uG: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(MHm * ST.aspect * 1.12 / .86, MHm / .86), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D map; uniform float uK, uT, uG; varying vec2 vU; float h(float x) { return fract(sin(x * 91.7) * 43758.5); }
        void main() { vec2 u = vU; float band = floor(u.y * 40.), gl = step(1. - uG * .9, h(band + floor(uT * 24.))); u.x += (h(band * 3.1 + floor(uT * 30.)) - .5) * .08 * gl;   /* the glitch-out: torn bands */
          float a = texture2D(map, u).a, ar = texture2D(map, u + vec2(.006, 0.)).a, ab = texture2D(map, u - vec2(.006, 0.)).a, sl = .72 + .28 * sin(vU.y * 380. - uT * 14.), fl = .9 + .1 * sin(uT * 47.) * sin(uT * 13.);
          vec3 c = vec3(1., .92, 1.) * a * 1.6 + vec3(2.6, .3, 1.9) * ar * .55 + vec3(.3, 2.2, 2.8) * ab * .55; c *= sl * fl * uK; c += vec3(.4, 1., 1.2) * a * .4 * step(.985, fract(vU.y * 6. - uT * .8)) * uK;   /* rgb fringe, scanlines, a sweep line */
          gl_FragColor = vec4(c, 1.); }` })); m.position.set(0, CY, CZ - .002); m.renderOrder = 7; m.frustumCulled = false; g.add(m); SPL3.fill = m; }
  // the laser beams (thin additive cylinders, tool tip -> pen)
  SPL3.beams = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, 1, 6, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: i ? new THREE.Color(.8, 3, 3.6) : new THREE.Color(3.6, .8, 3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 9; g.add(m); return m; });
  // (2061) the loader's HUD RAILS: thin magenta lines + diamonds above / below the mark, drawn out from the centre at the lock (one additive mesh, one shader)
  { const P = [], A = [], w = SPL3.mh * ST.aspect, y0 = CY - MHm * .66, y1 = CY + MHm * .62, th = .0032, seg = (x0, ya, x1, yb, s) => { const dx = x1 - x0, dy = yb - ya, l = Math.hypot(dx, dy) || 1, nx = -dy / l * th, ny = dx / l * th; P.push(x0 + nx, ya + ny, CZ, x0 - nx, ya - ny, CZ, x1 + nx, yb + ny, CZ, x0 - nx, ya - ny, CZ, x1 - nx, yb - ny, CZ, x1 + nx, yb + ny, CZ); for (let q = 0; q < 6; q++) A.push(s); };
    const dia = (x, y, r, s) => { seg(x - r, y, x, y + r, s); seg(x, y + r, x + r, y, s); seg(x + r, y, x, y - r, s); seg(x, y - r, x - r, y, s); };
    for (const sg of [-1, 1]) { const X = q => sg * q; seg(X(.02), y0, X(w * .42), y0, .1); seg(X(w * .42), y0, X(w * .47), y0 + .03, .5); seg(X(w * .47), y0 + .03, X(w * .58), y0 + .03, .6); seg(X(.04), y0 - .028, X(w * .3), y0 - .028, .3); seg(X(w * .3), y0 - .028, X(w * .34), y0 - .05, .55);
      seg(X(w * .1), y1, X(w * .36), y1, .25); seg(X(w * .36), y1, X(w * .4), y1 - .025, .55); dia(X(w * .5), y0 + .03, .011, .7); dia(X(w * .2), y1, .009, .4); }
    dia(0, y0, .013, 0); dia(0, y1, .01, .05);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(A, 1)); const U = SPL3.railU = { uK: { value: 0 }, uT: { value: 0 } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float aS; varying float vS; void main() { vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uK, uT; varying float vS; void main() { float a = smoothstep(vS, vS + .12, uK * 1.15); float fl = .85 + .15 * sin(uT * 53. + vS * 20.); gl_FragColor = vec4(vec3(1.5, .22, 1.15) * a * fl, 1.); }' }));
    m.renderOrder = 7; m.frustumCulled = false; g.add(m); SPL3.rails = m; }
  // the SPOTLIGHT + its visible cone in the haze; dim fills; the room's own lights off
  const sp = SPL3.spot = new THREE.SpotLight(0xffd6f4, 0, 9, .42, .55, 1.2); sp.position.set(0, D + 4.6, .6); sp.target.position.set(0, D, .3); g.add(sp, sp.target);
  const rim = SPL3.rim = new THREE.PointLight(0x3fe8ff, 0, 7, 1.6); rim.position.set(0, D + 1.4, -2.4); g.add(rim); const hemi = SPL3.hemi = new THREE.HemisphereLight(0x2a1c44, 0x05030a, 0); g.add(hemi);
  { const H = 4.4, R0 = .1, R1 = 1.9, geo = new THREE.CylinderGeometry(R0, R1, H, 48, 12, true); geo.translate(0, -H / 2, 0); const U = SPL3.coneU = { uK: { value: 0 }, uT: { value: 0 } };
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec3 vN, vV; varying vec3 vW; void main() { vY = position.y; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uK, uT; varying float vY; varying vec3 vN, vV, vW; float n3(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); }
        float sm(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(n3(i), n3(i + vec3(1, 0, 0)), f.x), mix(n3(i + vec3(0, 1, 0)), n3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(n3(i + vec3(0, 0, 1)), n3(i + vec3(1, 0, 1)), f.x), mix(n3(i + vec3(0, 1, 1)), n3(i + 1.), f.x), f.y), f.z); }
        void main() { float edge = pow(1. - abs(dot(vN, vV)), 1.6), along = smoothstep(-4.4, -.4, vY) * (1. - smoothstep(-.6, 0., vY) * .6), smoke = .55 + .45 * sm(vW * 2.2 + vec3(0., uT * .35, uT * .2));
          gl_FragColor = vec4(vec3(1., .78, .95) * (1. - edge) * along * smoke * .035 * uK, 1.); }` })); m.position.set(0, D + 4.6, .5); m.renderOrder = 4; m.frustumCulled = false; g.add(m); SPL3.cone = m; }
  // HAZE: big soft sheets drifting (noise, lit where the spot falls), between the camera and the back
  { const U = SPL3.hazeU = { uT: { value: 0 }, uK: { value: 0 } }; SPL3.haze = [];
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.2), new THREE.ShaderMaterial({ uniforms: Object.assign({ uS: { value: i * 7.3 } }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: 'varying vec2 vU; varying vec3 vW; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float uT, uK, uS; varying vec2 vU; varying vec3 vW; float hh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + 1.), f.x), f.y); }
          void main() { vec2 p = vU * vec2(3.5, 2.1) + vec2(uT * .05 + uS, uT * .02); float n = vn(p) * .55 + vn(p * 2.1 + 3.) * .3 + vn(p * 4.3 - uT * .1) * .15; float m = smoothstep(.35, .9, n) * smoothstep(0., .25, vU.x) * smoothstep(1., .75, vU.x) * smoothstep(0., .3, vU.y) * smoothstep(1., .6, vU.y);
            float lit = exp(-pow(length(vW.xz - vec2(0., .4)) / 1.5, 2.)) * .85 + .15; gl_FragColor = vec4(vec3(.85, .7, 1.) * m * lit * .1 * uK, 1.); }` }));
      m.position.set((i % 3 - 1) * 1.2, D + .6 + (i % 4) * .45, 1.7 - i * .55); m.renderOrder = 3; m.frustumCulled = false; g.add(m); SPL3.haze.push(m); } }
  // a few CRT MONITORS with hacker screens at the deck's edge + their wires (the chamber's own kit + material; one screen shader)
  { const L = [], S = [], rng = chbRng(2029), M = CHB.mats || chbMats(), U = SPL3.scrU = { uT: { value: 0 }, uK: { value: 0 } };
    const mon = (x, y, z, w, h, ry) => { const b = chbBox(w, h, w * .8, { s: CHT.GUN, f: CHT.DGREY }, [.05, .05, .06]); chbAt(b, x, y + h / 2, z, ry); L.push(b); const f = new THREE.PlaneGeometry(w * .8, h * .72); f.translate(0, 0, w * .4 + .006); chbAt(f, x, y + h / 2 + h * .03, z, ry);
      const n = f.attributes.position.count; f.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(n).fill(rng() * 10), 1)); f.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n).fill(Math.floor(rng() * 3)), 1)); S.push(f);
      for (const c of chbCable(new THREE.Vector3(x, y + .05, z - w * .4), new THREE.Vector3(x * 1.4, D - .02, z - 1.4 - rng()), { sag: .25, r: .02 })) L.push(c); };
    for (const [x, y, z, w, h, ry] of [[-1.95, D, .9, .55, .44, .5], [-1.7, D + .44, .7, .42, .34, .35], [-2.4, D - .25, -.3, .7, .55, .7], [1.95, D, .8, .58, .46, -.5], [2.35, D - .25, -.4, .66, .52, -.7], [1.65, D + .46, .55, .38, .3, -.3]]) mon(x, y, z, w, h, ry);
    const bodies = new THREE.Mesh(mergeGeometries(L.map(q => q.index ? q.toNonIndexed() : q)), M.cab); g.add(bodies);
    const scr = new THREE.Mesh(mergeGeometries(S), new THREE.ShaderMaterial({ uniforms: U, toneMapped: false,
      vertexShader: 'attribute float aS; attribute float aK; varying vec2 vU; varying float vS, vK; void main() { vU = uv; vS = aS; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uT, uK; varying vec2 vU; varying float vS, vK; float h1(float x) { return fract(sin(x * 127.1 + vS * 31.7) * 43758.5453); }
        void main() { vec2 u = vU; float t = uT + vS * 7., c = 0.; vec3 col = vK < .5 ? vec3(.25, 1., .45) : vK < 1.5 ? vec3(.25, .9, 1.) : vec3(1., .3, .8);
          if (vK < 1.5) { vec2 q = vec2(u.x, u.y + t * .2); float row = floor(q.y * 18.); c = step(u.x, .06 + .85 * h1(row + floor(t * 2.) * 7.)) * step(.42, fract(q.y * 18.)) * (.5 + .5 * h1(row * 3.1)); if (row == floor((1. - fract(t * .2)) * 18.) ) c += step(.5, fract(t * 3.)) * step(u.x, .08); }   /* scrolling code + a cursor */
          else { float y = .5 + .3 * sin(u.x * 12. + t * 3.) * sin(u.x * 4. - t); c = smoothstep(.03, 0., abs(u.y - y)) + .25 * step(.95, fract(u.x * 9.)); }   /* a trace */
          vec3 o = col * (.08 + c * .9) * (.75 + .25 * sin(u.y * 300.)) * (1. - .6 * pow(length(u - .5) * 1.3, 3.)) * uK; gl_FragColor = vec4(o * 1.5, 1.); }` })); g.add(scr); }
  // the arms: the two FRONT ones draw (steered by a target each frame), the back two retract out of the light
  SPL3.arms = (ACH.arms || []).slice(); const fr = SPL3.arms.filter(A => A.chamberId === 'arm.L' || A.chamberId === 'arm.R'); SPL3.draw = [fr.find(A => A.chamberId === 'arm.L'), fr.find(A => A.chamberId === 'arm.R')];
  // (2076, Colin on 2075: the arms "really fast, really cheesy" -- the laser must come from a laser HEAD; the logo forms as his ROBITS-style particle hologram)
  // THE EMITTER: a projector head on the deck under the mark (a dark housing, a glowing lens, a soft fan of light up to the hologram)
  { const M = CHB.mats || chbMats(), base = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .1, 20), M.cab), head = new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, .08, 20), M.cab); base.position.set(0, D + .05, CZ); head.position.set(0, D + .14, CZ); g.add(base, head);
    const lens = SPL3.lens = new THREE.Mesh(new THREE.CircleGeometry(.075, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(.4, 2.2, 2.6), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); lens.rotation.x = -Math.PI / 2; lens.position.set(0, D + .182, CZ); g.add(lens);
    const H = CY - MHm * .5 - (D + .18), geo = new THREE.CylinderGeometry(MHm * ST.aspect * .55, .07, H, 32, 1, true); geo.translate(0, H / 2, 0); const U = SPL3.fanU = { uK: { value: 0 }, uT: { value: 0 } };
    const fan = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec2 vU; void main() { vY = uv.y; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uK, uT; varying float vY; varying vec2 vU; void main() { float band = .6 + .4 * sin(vY * 40. - uT * 9.); float fl = .9 + .1 * sin(uT * 37.); gl_FragColor = vec4(vec3(.35, 1.2, 1.5) * (1. - vY * .55) * band * fl * .07 * uK, 1.); }' }));
    fan.position.set(0, D + .18, CZ); fan.renderOrder = 5; fan.frustumCulled = false; g.add(fan); SPL3.fan = fan; }
  // THE PARTICLES (his ROBITS splash, in 3-D): the mark cut into cells, each a shard that carries ITS OWN cell of the exact logo; born at the lens, they
  // bloom into a slow phyllotaxis mandala round the mark, then fly into place (staggered across the word) -- the assembled swarm IS the logo
  { const TH = 256, TW = Math.round(TH * ST.aspect), cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const q = cv.getContext('2d'), k = TH / ST.ink.h; q.scale(k, k); q.translate(-ST.ink.x, -ST.ink.y); q.fillStyle = '#fff'; for (const pp of ST.paths) q.fill(pp, 'evenodd');
    const A = q.getImageData(0, 0, TW, TH).data, G = 5, cells = []; for (let y = 0; y < TH; y += G) for (let x = 0; x < TW; x += G) { let ink = 0; for (let yy = y; yy < Math.min(TH, y + G); yy++) for (let xx = x; xx < Math.min(TW, x + G); xx++) if (A[(yy * TW + xx) * 4 + 3] > 40) { ink = 1; break; } if (ink) cells.push([x, y]); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const N = cells.length, cw = G / TH * MHm, base = new THREE.PlaneGeometry(cw, cw), ig = new THREE.InstancedBufferGeometry(); ig.index = base.index; ig.setAttribute('position', base.attributes.position); ig.setAttribute('uv', base.attributes.uv); ig.instanceCount = N;
    const aT = new Float32Array(N * 3), aM = new Float32Array(N * 3), aC = new Float32Array(N * 2), aS = new Float32Array(N * 4); let sd = 4242; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    cells.forEach(([x, y], i) => { const tx = (x + G / 2 - TW / 2) / TH * MHm, ty = -(y + G / 2 - TH / 2) / TH * MHm; aT.set([tx, CY + ty, CZ], i * 3);
      const n = i * 7.13 % N, a = n * 2.39996323, rr = Math.sqrt((i + .5) / N), pet = .75 + .25 * Math.cos(a * 5), R = MHm * (.55 + 1.05 * rr * pet); aM.set([Math.cos(a) * R * 1.15, CY + Math.sin(a) * R * .62, CZ + (r() - .5) * .2], i * 3);   /* the mandala: golden-angle seeds shaped by a 5-petal rose */
      aC.set([x / TW, 1 - (y + G) / TH], i * 2); aS.set([r(), r(), (tx / (MHm * ST.aspect) + .5), r()], i * 4); });
    ig.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 3)); ig.setAttribute('aM', new THREE.InstancedBufferAttribute(aM, 3)); ig.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 2)); ig.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4));
    const U = SPL3.ptU = { map: { value: tex }, uT: { value: 0 }, uE: { value: new THREE.Vector3(0, D + .19, CZ) }, uCell: { value: new THREE.Vector2(G / TW, G / TH) }, uK: { value: 1 } };
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: `uniform float uT; uniform vec3 uE; attribute vec3 aT, aM; attribute vec2 aC; attribute vec4 aS; varying vec2 vUv; varying float vA, vS, vY;
        float e3(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); } float eo(float x) { x = clamp(x, 0., 1.); return 1. - (1. - x) * (1. - x) * (1. - x); }
        void main() { float tb = .5 + aS.x * .45, tr = 1.15 + aS.z * .45 + aS.y * .12, s1 = eo((uT - tb) / .55), s2 = e3((uT - tr) / .5);
          vec3 p = mix(uE, aM, s1); p += vec3(sin(uT * 1.7 + aS.w * 6.28), cos(uT * 1.3 + aS.y * 6.28), sin(uT * 1.1 + aS.x * 6.28)) * .012 * s1 * (1. - s2);   /* a slow drift in the bloom */
          vec3 curl = vec3(-(aT.y - aM.y), aT.x - aM.x, 0.) * .25; p = mix(p, aT, s2) + curl * sin(3.14159 * s2) + vec3(0., 0., (aS.w - .5) * .08 * (1. - s2));
          float sc = mix(.35, 1., s1) * (1. + .6 * sin(3.14159 * s2)); vec3 pos = p + position * sc;
          vUv = aC + uv * vec2(${(G / TW).toFixed(6)}, ${(G / TH).toFixed(6)}); vA = step(tb, uT) * (.35 + .65 * s1); vS = aS.w; vY = aT.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.); }`,
      fragmentShader: `uniform sampler2D map; uniform float uT, uK; varying vec2 vUv; varying float vA, vS, vY; void main() { float a = texture2D(map, vUv).a;
        vec3 c = vS < .25 ? vec3(2.6, .5, 2.) : vS < .5 ? vec3(1.4, .7, 2.6) : vS < .75 ? vec3(.5, 1.9, 2.6) : vec3(.6, 2.6, 1.7);   /* the ROBITS palette: magenta, violet, cyan, mint */
        float fl = .8 + .2 * sin(uT * 31. + vS * 50.); gl_FragColor = vec4(c * a * vA * fl * uK * .55, 1.); }` }));
    m.frustumCulled = false; m.renderOrder = 8; g.add(m); SPL3.pts = m; SPL3.nPts = N; }
  // the formed HOLOGRAM: three see-through layers of the mark, a touch apart in depth (magenta behind, cyan in front, a white core), flicker + scan bands
  { SPL3.ghosts = [[-.035, new THREE.Vector3(2.2, .35, 1.7)], [.03, new THREE.Vector3(.35, 1.9, 2.4)], [0, new THREE.Vector3(1.4, 1.4, 1.5)]].map(([dz, col]) => { const m = SPL3.fill.clone(); m.material = SPL3.fill.material.clone(); m.material.uniforms = { map: SPL3.U.map, uK: { value: 0 }, uT: SPL3.U.uT, uG: { value: 0 } }; m.position.z += dz; m.userData.col = col; g.add(m); return m; }); }
  // drifting DUST in the room (the title's ambience): a few hundred faint motes
  { const n = 360, P = new Float32Array(n * 3); let sd = 77; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) P.set([(r() - .5) * 4.4, D + r() * 3.2, CZ - 1.6 + r() * 3], i * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pm = new THREE.Points(geo, new THREE.PointsMaterial({ color: new THREE.Color(.55, .5, .7), size: .012, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    pm.frustumCulled = false; g.add(pm); SPL3.dust = pm; SPL3.dust0 = P.slice(); }
  SPL3.built = true; return true; }
const _s3V = new THREE.Vector3(), _s3W = new THREE.Vector3(), _s3Q = new THREE.Quaternion();
function spl3PenAt(J, k) { const want = k * J.L, S = J.seq; let lo = 0, hi = S.length - 1; if (!S.length) return { i: 0, p: [0, 0] }; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m][0] < want) lo = m + 1; else hi = m; } return { i: lo, p: [S[lo][1], S[lo][2]] }; }
// the timeline (s): light on .0-.6 | draw .7-2.5 | fill 2.55 | hold | retract 3.0 | glitch-out 3.45-3.85 | dark 4.2
const SPL3T = { light: [0, .45], form: [.5, 1.95], holo: 1.8, ret: 9, out: [9, 9], end: 4.1, xfade: [2.35, 2.8], sceneOut: [2.4, 3.0], fadeOut: 3.5, fill: 9 };   /* (2076) emitter on .2 | stream + bloom .5-1.15 | fly in 1.15-1.95 | the hologram 1.8 | solidify (the encode): his exact logo 2.35-2.8, the scene out 2.4-3.0 | hold | fade 3.5-4.1 */
function spl3Pose(t) { const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, T = SPL3T, D = CHB.DECK || .82, C = CHB.g;
  /* the 2075 room (the 2041 one at ~75 %) */
  const L = t < T.light[1] ? (t < .1 ? 0 : t < .15 ? .6 : t < .22 ? .1 : ss(.22, .45, t)) : 1, DIM = SPL3.DIM ?? .75;
  SPL3.spot.intensity = 30 * L * DIM; SPL3.rim.intensity = 3.5 * L * DIM; SPL3.hemi.intensity = .35 * L * DIM; SPL3.coneU.uK.value = L * DIM; SPL3.hazeU.uK.value = (.6 + .4 * L) * DIM; SPL3.hazeU.uT.value = t + 3; SPL3.coneU.uT.value = t;
  SPL3.scrU.uK.value = (t < .3 ? 0 : t < .35 ? .6 : t < .4 ? .1 : 1) * DIM; SPL3.scrU.uT.value = t; CHB.U.uEm.value = (.1 + .08 * L) * DIM; CHB.U.uFL.value = .12 * L * DIM;
  /* the emitter powers up (a stutter), projects through the form, eases off once the hologram holds */
  const em = (t < .2 ? 0 : t < .26 ? .7 : t < .31 ? .15 : ss(.31, .5, t)) * (1 - .6 * ss(2.1, 2.6, t)); SPL3.lens.material.opacity = em; SPL3.fanU.uK.value = em * (.4 + .6 * ss(.45, .8, t)); SPL3.fanU.uT.value = t;
  /* the particles: streamed, bloomed, flown in -- then they thin as the hologram layers take the shape */
  SPL3.ptU.uT.value = t; SPL3.ptU.uK.value = 1 - .65 * ss(T.holo, T.holo + .45, t);
  for (const J of SPL3.jobs) J.m.visible = false; SPL3.fill.visible = false; for (const B of SPL3.beams) B.visible = false;   /* (2076) no arm-drawn trace / beams */
  const hk = ss(T.holo, T.holo + .3, t), flick = (Math.sin(t * 43) * Math.sin(t * 17.3) > .82 ? .55 : 1) * (.92 + .08 * Math.sin(t * 61));
  SPL3.ghosts.forEach((m, i) => { m.visible = hk > 0; const u = m.material.uniforms; u.uK.value = hk * flick * (i === 2 ? .55 : .42); m.material.uniforms.uG.value = Math.max(0, Math.sin(t * 5 + i * 2) - .93) * 6; });
  SPL3.U.uT.value = t; if (SPL3.rails) { SPL3.railU.uK.value = ss(T.holo + .1, T.holo + .5, t); SPL3.railU.uT.value = t; }
  /* the dust drifts */
  { const P = SPL3.dust.geometry.attributes.position, P0 = SPL3.dust0; for (let i = 0; i < P.count; i++) { const k = i * 3, ph = i * .37; P.array[k] = P0[k] + Math.sin(t * .23 + ph) * .08; P.array[k + 1] = P0[k + 1] + ((t * .05 + ph) % 1) * .25 - .12; P.array[k + 2] = P0[k + 2] + Math.cos(t * .19 + ph) * .06; } P.needsUpdate = true; }
  /* the arms: SET DRESSING now -- deep in the room, high, barely moving (slow servos, a long slow sway each, never in step) */
  C.updateMatrixWorld(true);
  SPL3.arms.forEach((A, i) => { if (!A.cur || A.cur.go !== 'wait') { A.steps.length = 0; A.cur = { go: 'wait', t: 1e9 }; A.st = 0; } A.omega = 3.2; A.zeta = .95; A.roll = .15 * Math.sin(t * .3 + i);
    const sd = i % 2 ? 1 : -1, back = i >= 2, w = C.localToWorld(new THREE.Vector3(sd * (back ? 1.55 : 1.2) + .05 * Math.sin(t * (.21 + i * .04) + i), D + (back ? 2.5 : 2.2) + .04 * Math.sin(t * (.17 + i * .03) + i * 2), (back ? -1.6 : -1.1) + .05 * Math.cos(t * .19 + i)));
    armLocal(A, w, A.tgt); }); }
// the camera: STATIONARY, a long lens far back (flat, graphic), framed so the mark fills ~56 % of a 19.5:9 phone's width (portrait: the clip is cropped to it)
function spl3Cam(t) { const C = CHB.g, a = innerWidth / innerHeight, port = a < 1, D = CHB.DECK || .82, F = SPL3.FOV || 17, vis = port ? Math.min(a, 9 / 19.5) : a, W = SPL3.mh * SPL3.st.aspect / (port ? .56 : .36);   /* (2069) ~22 % smaller than 2068: his logo sits smaller */
  const d = (W / 2) / (Math.tan(F * Math.PI / 360) * vis); SPL3.camD = d; camera.fov = F; camera.aspect = a; camera.near = Math.max(.1, d - 6); camera.far = d + 30; camera.clearViewOffset && camera.clearViewOffset(); camera.updateProjectionMatrix();
  const cy = SPL3.c.y + (port ? .05 : .08); camera.position.copy(C.localToWorld(_s3V.set(0, cy + d * .035, SPL3.c.z + d))); camera.lookAt(C.localToWorld(_s3W.set(0, cy, SPL3.c.z))); camera.updateMatrixWorld(true);
  if (stage.fog && stage.fog.isFog) { stage.fog.near = d - 5.6; stage.fog.far = d + 3.75; } }   /* linear fog matched to the 2041 exp fog's falloff (~40 % at the mark, ~24 % 1.5 m behind) for the far long-lens camera */
// enter: the title's stage, everything but the chamber + the arms' shared meshes + ours hidden; fog; the room's lights off; the DOM hidden
function spl3Enter() { if (SPL3.on) return true; if (!(typeof CHB !== 'undefined' && CHB.live && CHB.g && typeof ACH !== 'undefined' && ACH.arms && ACH.arms.length >= 4)) return false; if (!SPL3.built && !spl3Build()) return false;
  SPL3.on = true; ACH.work = false; for (const n of ['chb.card', 'chb.holo', 'chb.beam', 'chb.glass', 'irisSpill']) { const o = CHB.g.getObjectByName(n); if (o) o.visible = false; }   /* (the glass beam tube: its own cyan column; our spot cone is the beam now) */
  stage.fog = new THREE.Fog(0x06030c, 10, 14); stage.background = new THREE.Color(0x020104); stage.environment = null; stage.environmentIntensity = 0; try { KL.exposure = (KL.exposure || 1) * .72; } catch (e) {}   /* DIM: only the spot, the rim, the glow strips + the screens light it */
  document.body.classList.add('spl3'); const st = document.createElement('style'); st.textContent = 'body.spl3 > *:not(canvas) { visibility: hidden !important; } body.spl3 canvas { visibility: visible !important; }'; document.head.appendChild(st);
  return true; }
function spl3Frame(dt) { if (!SPL3.on) return false; if (SPL3.fixed) return true; SPL3.t = (SPL3.t + Math.min(dt, .05)) % (SPL3T.end + .6); spl3Render(SPL3.t, Math.min(dt, .05)); return true; }
function spl3Render(t, dt) { const keep = new Set([CHB.g]); try { for (const o of [ACAB.mesh, ASPK.mesh, AFX.beam, AFX.dot, AFX.smoke]) if (o) keep.add(o); } catch (e) {}
  for (const c of stage.children) { if (keep.has(c)) continue; if (c.visible) { c.visible = false; (SPL3.hid || (SPL3.hid = [])).push(c); } }
  spl3Pose(t); if (typeof DBG !== 'undefined') DBG.dt = dt; updateStage(dt); spl3Pose(t); spl3Cam(t); try { SPL3.rect = SPL3.logoRect(); } catch (e) {} /* (2069) the mark's rect under THIS frame's camera (other code moves the shared camera between frames) */ lookRender(stage, dt); }
// (2069) the screen rect (px) of the mark's ink -- tools/splash_render.mjs lays his exact logo (images/majia_icon.svg, rasterised white) over it in the encode
SPL3.TL = { xfade: SPL3T.xfade, sceneOut: SPL3T.sceneOut, fadeOut: SPL3T.fadeOut };
SPL3.logoRect = () => { const C = CHB.g, w = SPL3.mh * SPL3.st.aspect, h = SPL3.mh, P = [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => { const v = C.localToWorld(new THREE.Vector3(x, SPL3.c.y + y, SPL3.c.z)).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; });
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
// offline: SPL3.render(t) renders exactly that moment (the arms' servos stepped at 1/60 from the last call) and hands back a JPEG
SPL3.render = (t, q = .92) => { SPL3.fixed = true; const dt = 1 / 30; const n = Math.max(1, Math.round(Math.min(.5, Math.max(0, t - (SPL3.lt ?? (t - dt)))) / (1 / 60))); SPL3.lt = t;
  for (let i = 0; i < n; i++) { const tt = t - (n - 1 - i) / 60; spl3Pose(tt); if (typeof DBG !== 'undefined') DBG.dt = 1 / 60; updateStage(1 / 60); }
  spl3Render(t, 1 / 60); return renderer.domElement.toDataURL('image/jpeg', q); };
if (SPL3.want) { (function wait() { if (!spl3Enter()) { setTimeout(wait, 300); return; } SPL3.log.push('on'); })(); }
setTimeout(() => { if (window.JAX) window.JAX.spl3 = SPL3; }, 0);
