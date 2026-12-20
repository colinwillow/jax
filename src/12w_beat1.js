// ================================================================ CITY BEAT 1: THE LANDING (Colin's yes on images/beats/beat1_landing_v2.jpg, Dec 20 2026). His broken
// CYBER RING half sunk on a high, broken stone TERRACE at night above the city; she lands out of it, looks over the mist, and leaves down a BROKEN BRIDGE.
// Built in passes (one visible step a build): PASS 1 (this) = the terrace's broken shape + stepped blocks, the ring tilted + half sunk with its sputtering
// vortex, the broken bridge out, her landing there from the jack-in. Next: PASS 2 the look (wet paving, puddles, lamps, dark with local glows), PASS 3 the
// clutter, PASS 4 the discover cache + the break wall.
// ONE switch: perf MISC CITY BEAT 1: LANDING (jax.beat1), ON by default for his testing; OFF = the city + the jack-in exactly as today (nothing here runs).
// The story city only (no ?sb=), single player. A PLACED piece: the six chunks under the terrace stay empty (their lots), everything else is the city as is.
// Where: the terrace round (0, -152), its top at +15 m, N of the jack-in yard (12r); the bridge lands in the yard's N lane at z -97.5.
// Debug: JAX.beat1 (B1, the drop point, the heights).
const B1 = { on: !/[?&]sb=/.test(location.search) && (() => { try { return localStorage.getItem('jax.beat1') !== '0'; } catch (e) { return true; } })(),
  top: 15, outline: [[-22, -172], [4, -176], [24, -166], [22, -144], [9, -130], [-11, -133], [-24, -148]], skip: { cx: [-1, 1], cz: [-5, -4] },
  ring: { at: [15, -150], D: 38, sink: .3, yaw: Math.PI / 2, tilt: .26, lean: -.12 }, land: [-3, -147], landYaw: .23,
  bridge: { x: 0, z0: -134, z1: -97.5, gap: [-116, -112], w: 4 }, built: false, placed: false, meshes: [], statics: [], ramps: [], err: null, n: {} };
const b1Solo = () => B1.on && !(typeof NET !== 'undefined' && NET.on);
function b1In(x, z) { const P = B1.outline; let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; }
function b1H(a, b, k) { let h = (a * 374761393 + b * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function b1Solid(b, surf = 'stone') { const st = { min: new THREE.Vector3(b[0], b[1], b[2]), max: new THREE.Vector3(b[3], b[4], b[5]), m: null, surf, b1: 1 }; STATIC.push(st); B1.statics.push(st); return st; }
function b1Add(m) { scene.add(m); B1.meshes.push(m); return m; }
// a straight walkable ramp (the jump kit's surface, her 20 cm steps), foot at (x, y0, z), climbing along dz (+1 / -1) over len to H
function b1Ramp(x, z, y0, dz, len, H, wid, G) { const R = { x0: x, z0: z, dx: 0, dz, len, wid, H, prof: 0, jump: 0, y0, b1: 1 }; R.bx0 = x - wid / 2; R.bx1 = x + wid / 2; R.bz0 = Math.min(z, z + dz * len); R.bz1 = Math.max(z, z + dz * len); JK.ramps.push(R); B1.ramps.push(R);
  const n = Math.ceil(H / .2); for (let i = 0; i < n; i++) { const a = len * i / n, za = z + dz * a, zb = z + dz * len, top = y0 + H * (i + .5) / n; const st = { min: new THREE.Vector3(x - wid / 2, y0, Math.min(za, zb)), max: new THREE.Vector3(x + wid / 2, top, Math.max(za, zb)), m: null, bk: 1, jk: 1, surf: 'stone', b1: 1 }; STATIC.push(st); B1.statics.push(st); }
  const Ls = Math.hypot(len, H), g = new THREE.BoxGeometry(wid, .5, Ls); g.rotateX(-Math.atan2(H, len)); g.translate(0, H / 2 - .25, len / 2); g.applyMatrix4(new THREE.Matrix4().makeRotationY(dz > 0 ? 0 : Math.PI).setPosition(x, y0 + GRID.y, z)); G.push(g); return R; }
// the SPUTTERING VORTEX: a few broken arcs of the portal's spiral, flickering on and off (shaped, moving light; no glow ball), mostly dark = barely working
function b1VortexMat() { if (B1.vmat) return B1.vmat; const U = { uT: { value: 0 } }; B1.vU = U;
  return (B1.vmat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT; varying vec2 vU; float h(float n) { return fract(sin(n * 91.37) * 43758.5); }
      void main() { float r = length(vU), a = atan(vU.y, vU.x); if (r > 1.) discard;
        float sp = pow(sin(a * 2. + r * 8. - uT * 2.6) * .5 + .5, 6.);
        float seg = floor((a + 3.1416) / 6.2832 * 7.), on = step(.55, h(seg + floor(uT * 3.1 + seg * 1.7)));   /* 7 sectors, each flickering on / off on its own beat */
        float stut = step(.35, h(floor(uT * 13.))) * .7 + .3;   /* the whole thing stutters */
        float band = smoothstep(.25, .45, r) * smoothstep(1., .8, r);
        vec3 c = mix(vec3(.2, 2.2, 2.6), vec3(2.4, .35, 1.9), smoothstep(.3, .9, r));
        float al = sp * on * band * stut; gl_FragColor = vec4(c * al, al); }` })); }
function b1Build() { B1.built = true; const top = B1.top, G0 = [], G5 = [], Gt = [], GB = [], loose = [];
  /* the TERRACE: 4 m stone columns inside the broken outline; tops uneven (0-0.35 m, under her 0.55 m step-up); the edge columns dropped + broken (stepped) */
  const cells = []; for (let x = -24; x < 24; x += 4) for (let z = -176; z < -128; z += 4) if (b1In(x + 2, z + 2)) cells.push([x, z]);
  const has = new Set(cells.map(c => c.join(','))), edge = (x, z) => [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => !has.has((x + a) + ',' + (z + b)));
  for (const [x, z] of cells) { const keep = (Math.abs(x + 2) < 7 && z > -142) || Math.hypot(x + 2 - B1.land[0], z + 2 - B1.land[1]) < 7, e = edge(x, z) && !keep, r = b1H(x, z, 1), hTop = e ? top - (r < .45 ? 1 + b1H(x, z, 2) * 4.5 : b1H(x, z, 3) * .35) : top + Math.floor(b1H(x, z, 4) * 3) * .15;
    G0.push([x, 0, z, x + 4, hTop - .3, z + 4]); Gt.push([x + .05, hTop - .3, z + .05, x + 3.95, hTop, z + 3.95]); b1Solid([x, 0, z, x + 4, hTop + GRID.y, z + 4]); B1.n.cols = (B1.n.cols || 0) + 1; }
  /* loose STEPPED BLOCKS on the top + round the edge: 1-4 m, tipped a little (the look tilts, the collider is the upright box inside it) */
  const R = (k) => b1H(17, k, 9); for (let k = 0; k < 14; k++) { const ang = R(k) * 6.283, rad = 10 + R(k + 40) * 12, x = Math.sin(ang) * rad * .9, z = -152 + Math.cos(ang) * rad * .85; if (!b1In(x, z) || Math.hypot(x - B1.land[0], z - B1.land[1]) < 5 || Math.abs(x - B1.bridge.x) < 4 && z > -140 || x > 8 && Math.abs(z + 150) < 12) continue;
    const s = 1.6 + R(k + 7) * 2.4, h = 1 + R(k + 9) * 3, g = new THREE.BoxGeometry(s, h, s * (.8 + R(k + 11) * .5)); g.rotateY(R(k + 13) * 1.2); g.rotateZ((R(k + 15) - .5) * .3); g.rotateX((R(k + 17) - .5) * .25); g.translate(x, top + h / 2 - .15, z); loose.push(g);
    b1Solid([x - s * .38, top, z - s * .38, x + s * .38, top + h * .92 + GRID.y, z + s * .38]); }
  /* the BROKEN BRIDGE: two ramps down to the yard's N lane with a 4 m gap between them; a snapped rail, a broken pillar under each half */
  const Bd = B1.bridge, L1 = Bd.gap[0] - Bd.z0, L2 = Bd.z1 - Bd.gap[1], slope = top / (Bd.z1 - Bd.z0), yA = top - slope * L1, yB = slope * L2;
  b1Ramp(Bd.x, Bd.gap[0], yA, -1, L1, top - yA, Bd.w, GB); b1Ramp(Bd.x, Bd.z1, GRID.y, -1, L2, yB, Bd.w, GB);
  for (const [za, zb, ya, yb] of [[Bd.z0, Bd.gap[0], top, yA], [Bd.gap[1], Bd.z1, yB, 0]]) for (const sx of [-1, 1]) { const n = 6; for (let i = 0; i < n; i++) { if (sx > 0 && za === Bd.z0 && i === 3) continue; const t = (i + .5) / n, z = za + (zb - za) * t, y = ya + (yb - ya) * t; G5.push([Bd.x + sx * (Bd.w / 2) - .06, y + .02, z - .06, Bd.x + sx * (Bd.w / 2) + .06, y + 1.05, z + .06]); } }
  for (const [z, y] of [[(Bd.z0 + Bd.gap[0]) / 2, (top + yA) / 2], [(Bd.gap[1] + Bd.z1) / 2, yB / 2]]) { G5.push([Bd.x - .9, 0, z - .9, Bd.x + .9, y - .6, z + .9]); b1Solid([Bd.x - .9, 0, z - .9, Bd.x + .9, y - .6, z + .9], 'concrete'); }
  { const g = new THREE.BoxGeometry(Bd.w * .9, .45, 2.4); g.rotateX(.7); g.rotateZ(.25); g.translate(Bd.x + .6, 1.1, (Bd.gap[0] + Bd.gap[1]) / 2); loose.push(g); }   /* the fallen piece of the gap, on the ground below */
  b1Add(fmMesh(G0, 0, [.62, .58, .74])); b1Add(fmMesh(Gt, 0, [.78, .74, .9])); b1Add(fmMesh(G5, 6, [.8, .78, .9]));
  b1Add(fmGeoMesh(mergeGeometries(loose.map(g => fmUV(g, 2, 2))), 0, [.66, .62, .78])); loose.forEach(g => g.dispose());
  b1Add(fmGeoMesh(mergeGeometries(GB.map(g => fmUV(g, Bd.w, 16))), 5, [.9, .86, 1])); GB.forEach(g => g.dispose());
  /* HIS RING: cyber_ring.glb (the backdrop's own loader: one shared geometry), 38 m, turned to open W, tilted + leaning, sunk ~30 % into the terrace's E side */
  try { libLoad('cyber_ring', e => { const Rg = B1.ring, k = Rg.D / Math.max(e.size.x, e.size.y), m = new THREE.Mesh(e.geo, new THREE.MeshStandardMaterial({ map: e.map || null, color: 0x8a8498, roughness: .85, metalness: .35 }));
      m.scale.setScalar(k); const cy = top + Rg.D * (.5 - Rg.sink); m.position.set(Rg.at[0], cy, Rg.at[1]); m.rotation.set(Rg.lean, Rg.yaw, Rg.tilt, 'YXZ'); m.castShadow = m.receiveShadow = true; b1Add(m); B1.ringM = m;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(Rg.D * .34, 48), b1VortexMat()); disc.position.copy(m.position); disc.rotation.copy(m.rotation); disc.renderOrder = 2; b1Add(disc); B1.disc = disc;
      B1.n.ringTris = e.tris | 0; }); } catch (e) { B1.err = 'ring: ' + e.message; }
  try { if (typeof warmObj === 'function') for (const m of B1.meshes) warmObj(m); } catch (e) {} }
// the six chunks under the terrace stay EMPTY (a placed piece: their lots would stand in it); only while the switch is on
function b1ChunkSkip(cx, cz) { return b1Solo() && cx >= B1.skip.cx[0] && cx <= B1.skip.cx[1] && cz >= B1.skip.cz[0] && cz <= B1.skip.cz[1]; }
if (B1.on) {
  genChunkG = (g0 => function* (cx, cz) { if (b1ChunkSkip(cx, cz)) { const ch = { cx, cz, keys: [], sids: [], statics: [], barrels: [], pickups: [], decor: [], golems: [], lamps: [], crystals: [], skip: 1, b1: 1 }; chunks.set(cx + ',' + cz, ch); return ch; } return yield* g0(cx, cz); })(genChunkG);
  /* the jack-in: the story drop (the hub's gate -> a skydive) lands on the terrace, just W of the ring's mouth */
  if (typeof conDropPt === 'function') conDropPt = (f => function () { if (b1Solo()) { CONDROP.land = { name: 'BEAT1', x: B1.land[0], z: B1.land[1], top: B1.top }; return [B1.land[0], 0, B1.land[1]]; } return f.apply(this, arguments); })(conDropPt);
  update = (up => function (dt) { const r = up.apply(this, arguments); try { if (b1Solo() && !selecting && model && player) { if (!B1.built) b1Build(); if (B1.vU) B1.vU.uT.value += dt;
        if (!B1.placed) { B1.placed = true; const P = player, near = (x, z, d) => Math.hypot(P.pos.x - x, P.pos.z - z) < d;
          if (near(SLICE.spawn[0], SLICE.spawn[2], 12) || near(0, -82, 12)) { P.pos.set(B1.land[0], B1.top + .3, B1.land[1]); P.vel.set(0, 0, 0); P.yaw = B1.landYaw; try { camYaw = B1.landYaw; } catch (e) {} } } } }   /* a direct jack-in (no skydive): onto the terrace */
    catch (e) { if (!B1.err) { B1.err = String(e && e.message || e); console.warn('beat1', e); } } return r; })(update); }
setTimeout(() => { if (window.JAX) window.JAX.beat1 = { B1, dropPt: () => typeof conDropPt === 'function' ? conDropPt() : null, fb: (x, z, y = 40) => +floorBelow(x, z, y).toFixed(2) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CITY BEAT 1: LANDING: ' + (B1.on ? 'ON (she lands on the broken terrace by his ring; pass 1)' : 'OFF (the city + the jack-in as before)') + ' -- reload';
  l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); B1.on = !B1.on; try { localStorage.setItem('jax.beat1', B1.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('MISC', b); }, 0);
