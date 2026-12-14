// ================================================================ THE SIGIL KIT (Colin: the loading screen's SIGIL -- the triangle in its circles, the pink
// target core, the dotted rings, the one emanating from Cyan's palm -- "a reusable in-world piece, used in more places"). sigilKit(opts) draws the SAME sigil in
// 3-D: the loader's own geometry + timing (index.html embMount SPEC: the steady rune ring, the four staggered EMANATION waves carried out + fading + relaunched,
// the ratcheting middle rune ring, the breathing dot ring, the turning sector ring, the triangle frame -- which never rotates -- with its swelling echoes and
// pulsing corner triangles, the cross ticks, the pink target core) into a 2-D canvas, redrawn only on the frames it is drawn, on ONE additive disc (one draw;
// black outside the circle, so no square ever shows; no glow ball).
// opts: { r (m, the outer rune ring's radius), facing: 'floor' | 'wall', cyan, pink, hot, k (intensity, HDR kept under ~3.2), res (canvas px) }
// -> { mesh, charge (0..1: the waves travel further + brighter, everything faster, the core hotter), k, set(charge), dispose() }. Periodic in time by construction
// (every motion is a periodic function of one clock: no reset, no jump). Later: a door locked by the sigil uses facing 'wall' + charge.
const SIGK = { list: [] };
function sigilKit(o = {}) { const res = o.res || 512, cv = document.createElement('canvas'); cv.width = cv.height = res; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = o.aniso || 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const U = o.span || 240, r = o.r || 1, size = r * (U / 117) * 2;   /* the canvas spans 240 emblem units of radius (the waves run out past the outer ring, ~117) */
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(1, 1, 1) });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 64), mat); mesh.renderOrder = 6; if (o.facing !== 'wall') mesh.rotation.x = -Math.PI / 2; mesh.frustumCulled = true;
  const K = { mesh, cv, g, tex, charge: 0, k: o.k == null ? 1.4 : o.k, cyan: o.cyan || '#36f4ff', pink: o.pink || '#ff3ad2', hot: o.hot || '#ffe2f7', white: '#e8feff', drawn: -1, lw: o.lw || 1, span: o.span || 240, /* (1971) span < 240: the canvas covers less than the waves' full reach (more texels on the design; the waves fade at its edge) */ /* (05za, the hub stage: thinner lines; 1 = the title's) */ t0: performance.now() / 1000, tt: 0, lt: 0 };
  K.set = c => { K.charge = Math.max(0, Math.min(1, c)); }; K.dispose = () => { mesh.geometry.dispose(); mat.dispose(); tex.dispose(); const i = SIGK.list.indexOf(K); if (i >= 0) SIGK.list.splice(i, 1); };
  mesh.onBeforeRender = (rr) => { const f = rr.info.render.frame; if (K.drawn === f) return; if (o.fps) { const n = performance.now(); if (n - (K.dT || 0) < 1000 / o.fps - 2) return; K.dT = n; } K.drawn = f; sigDraw(K); };   /* o.fps: a redraw cap (a big canvas) */   /* redrawn only when it is actually drawn */
  SIGK.list.push(K); return K; }
function sigDraw(K) { const g = K.g, W = K.cv.width, sc = W / 2 / (K.span || 240), now = performance.now() / 1000, dt = Math.min(.1, K.lt ? now - K.lt : .016); K.lt = now;
  const e = K.charge; K.tt += dt * (1 + .9 * e); const t = K.tt;   /* charge = faster (the clock's SPEED blends; motions stay periodic) */
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.setTransform(sc, 0, 0, sc, W / 2, W / 2); g.lineCap = 'round'; g.lineJoin = 'round';
  const TAU = Math.PI * 2, D2R = Math.PI / 180, lum = .55 + .45 * e;
  const stroke = (col, w, a) => { g.strokeStyle = col; g.lineWidth = w * (K.lw || 1); g.globalAlpha = Math.min(1, a); g.stroke(); };
  const neon = (pathFn, col, w, a) => { g.beginPath(); pathFn(); stroke(col, w * 3, a * .22); g.beginPath(); pathFn(); stroke(K.white, w, a * .9); };   /* a soft cyan edge + a white-hot core (the loader's TRINEW / sigil style) */
  const circ = (rad) => () => g.arc(0, 0, rad, 0, TAU);
  const runes = (r0, r1, n, rot, w, a) => { const rm = (r0 + r1) / 2, h = r1 - r0; neon(circ(r0), K.cyan, w * .9, a); neon(circ(r1), K.cyan, w * .7, a);
    neon(() => { for (let i = 0; i < n; i++) { const an = i / n * TAU + rot, k = [0, 1, 2, 1][i % 4], c = Math.cos(an), s = Math.sin(an), tx = -s, ty = c;
        const P = (rr, off) => [c * rr + tx * off, s * rr + ty * off];
        if (k === 0) { const A = P(r0 + h * .15, 0), B = P(r1 - h * .15, 0); g.moveTo(...A); g.lineTo(...B); const C = P(rm, -h * .25), E = P(rm, h * .25); g.moveTo(...C); g.lineTo(...E); }
        else if (k === 1) for (const off of [-h * .16, h * .16]) { const A = P(r0 + h * .2, off), B = P(r1 - h * .2, off); g.moveTo(...A); g.lineTo(...B); }
        else { const A = P(r0 + h * .2, -h * .22), B = P(r1 - h * .2, 0), C = P(r0 + h * .2, h * .22); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); } } }, K.cyan, w, a); };
  const ticks = (rad, n, L, rot, w, a) => { neon(circ(rad), K.cyan, w * .6, a); neon(() => { for (let i = 0; i < n; i++) { const an = i / n * TAU + rot, l = i % 6 === 0 ? L * 1.9 : i % 2 ? L * .6 : L; g.moveTo(Math.cos(an) * rad, Math.sin(an) * rad); g.lineTo(Math.cos(an) * (rad + l), Math.sin(an) * (rad + l)); } }, K.cyan, w, a); };
  const motes = (rad, n, rot, w, a) => { g.fillStyle = K.white; for (let i = 0; i < n; i++) { const an = i / n * TAU + rot; g.globalAlpha = Math.min(1, a); g.beginPath(); g.arc(Math.cos(an) * rad, Math.sin(an) * rad, w * .9, 0, TAU); g.fill(); g.globalAlpha = Math.min(1, a * .25); g.fillStyle = K.cyan; g.beginPath(); g.arc(Math.cos(an) * rad, Math.sin(an) * rad, w * 2.4, 0, TAU); g.fill(); g.fillStyle = K.white; } };
  // a faint pink bloom underlay (a soft radial wash, not a ball: it is a ring)
  { const gr = g.createRadialGradient(0, 0, 40, 0, 0, 150); gr.addColorStop(0, 'rgba(255,58,210,0)'); gr.addColorStop(.55, `rgba(255,58,210,${.07 + .1 * e})`); gr.addColorStop(1, 'rgba(255,58,210,0)'); g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill(); }
  // the EMANATION: four rings launched near the centre, carried outward, fading, relaunched (SPEC sigil waves: [period, phase, start scale, end scale, spin s/turn])
  const sp = s => { g.save(); g.scale(s, s); };
  for (const [kind, per, ph, s0, s1, spin] of [['tick', 3.0, 0, .78, 2.1, -40], ['mote', 3.0, .5, .82, 2.3, 30], ['rune', 4.6, .25, .85, 2.0, 70], ['fine', 4.6, .75, .75, 2.6, -50]]) {
    const u = ((t / per + ph) % 1 + 1) % 1, env = Math.min(1, u / .12) * (1 - Math.pow(u, 2.4)), s = s0 + (s1 * (1 + .5 * e) - s0) * u, a = env * (.8 + .2 * e) * lum, rot = t / spin * TAU;
    sp(s); if (kind === 'tick') ticks(100, 72, 6, rot, 1 / s * 1.1, a); else if (kind === 'mote') motes(100, 48, rot, 3.4 / s, a); else if (kind === 'rune') runes(94, 106, 24, rot, .95 / s, a); else motes(100, 96, rot, 2.2 / s, a); g.restore(); }
  runes(104, 117, 24, t / 60 * TAU, .8, .9 * lum + .1);   /* the steady rune ring */
  { const st = Math.floor(t / 1.2), f = (t / 1.2) % 1, ease = f < .25 ? (1 - Math.cos(f / .25 * Math.PI)) / 2 : 1; runes(70, 80, 16, (st + ease) * 45 * D2R * -1, .75, .85 * lum + .1); }   /* the middle ring ratchets */
  { const k2 = .84 + (1.12 - .84) * (.5 - .5 * Math.cos(t / 3.2 * TAU)); for (let i = 0; i < 20; i++) { const an = i / 20 * TAU, x = Math.cos(an) * 54, y = Math.sin(an) * 54; g.globalAlpha = .14 * lum; g.fillStyle = K.pink; g.beginPath(); g.arc(x, y, 8 * k2, 0, TAU); g.fill(); g.globalAlpha = .95; g.fillStyle = K.hot; g.beginPath(); g.arc(x, y, 3.8 * k2, 0, TAU); g.fill(); } }   /* the dot ring breathes */
  { const rot = t / 6 * TAU; for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU - Math.PI / 2 + rot, a1 = a0 + 44 * D2R; g.beginPath(); g.arc(0, 0, 34, a0, a1); g.arc(0, 0, 26, a1, a0, true); g.closePath(); g.globalAlpha = .55 * lum + .15; g.fillStyle = K.pink; g.fill(); g.globalAlpha = .9; g.strokeStyle = K.hot; g.lineWidth = 1.4; g.stroke(); } }   /* the sector ring turns */
  // the TRIANGLE FRAME: never rotates -- its edges in 3 notched strokes, the inner hairline triangle, two ECHOES swelling out of it, a light running the perimeter
  const TA = [0, -161.7], TB = [140, 80.8], TC = [-140, 80.8], tri = (k) => () => { g.moveTo(TA[0] * k, TA[1] * k); g.lineTo(TB[0] * k, TB[1] * k); g.lineTo(TC[0] * k, TC[1] * k); g.closePath(); };
  for (const [P, Q] of [[TA, TB], [TB, TC], [TC, TA]]) { const ex = Q[0] - P[0], ey = Q[1] - P[1], L = Math.hypot(ex, ey), ux = ex / L, uy = ey / L, s0 = 22, s1 = L - 22, L3 = s1 - s0, gp = 7;
    neon(() => { for (let q = 0; q < 3; q++) { const a0 = s0 + L3 * q / 3 + (q ? gp / 2 : 0), a1 = s0 + L3 * (q + 1) / 3 - (q < 2 ? gp / 2 : 0); g.moveTo(P[0] + ux * a0, P[1] + uy * a0); g.lineTo(P[0] + ux * a1, P[1] + uy * a1); } }, K.cyan, 4.2, .95); }
  neon(tri(.7), K.cyan, .8, .8);
  for (let i = 0; i < 2; i++) { const u = ((t / 2.6 + i * .5) % 1), sc2 = 1 + .62 * u * (1 + .4 * e), a = (1 - u) * .7 * lum; g.beginPath(); tri(sc2)(); stroke(K.pink, 7 / sc2, a * .3); g.beginPath(); tri(sc2)(); stroke(K.hot, 1.8 / sc2, a); }   /* echoes: they swell, they never turn */
  { const per = (TB[0] - TC[0]) * 3, d = ((t / 2.4) % 1) * per; g.save(); g.setLineDash([60, per - 60]); g.lineDashOffset = -d; g.beginPath(); tri(1)(); stroke(K.white, 4, .9 * lum); g.restore(); }   /* the perimeter light */
  for (const C of [TA, TB, TC]) { const d = Math.hypot(C[0], C[1]), ux = C[0] / d, uy = C[1] / d, out = 6 * (.5 - .5 * Math.cos(t / 4.8 * TAU)) * (1 + e), k = d - 52 + out, cx = ux * k, cy = uy * k, R = 46 * .866 * 2 / 3, a = Math.atan2(uy, ux);
    const p = (rr, tt) => [cx + Math.cos(a + tt) * rr, cy + Math.sin(a + tt) * rr]; neon(() => { g.moveTo(...p(R, 0)); g.lineTo(...p(R, 2.094)); g.lineTo(...p(R, -2.094)); g.closePath(); }, K.cyan, 3.4, .95); }   /* corner triangles: they push out, never turn */
  { const push = 7 * Math.max(0, Math.sin(t / 1.6 * TAU)); for (const [ux, uy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const px = -uy, py = ux, a0 = 40 + push, b0 = 50 + push, w = 4; g.beginPath(); g.moveTo(ux * a0 + px * -w, uy * a0 + py * -w); g.lineTo(ux * b0 + px * -w, uy * b0 + py * -w); g.lineTo(ux * b0 + px * w, uy * b0 + py * w); g.lineTo(ux * a0 + px * w, uy * a0 + py * w); g.closePath(); g.globalAlpha = .8; g.fillStyle = K.pink; g.fill(); g.strokeStyle = K.hot; g.lineWidth = 1.2; g.stroke(); } }   /* the cross ticks */
  { const pu = .5 + .5 * Math.sin(t / 1.6 * TAU), hot = 1 + .35 * e; g.globalAlpha = .6; g.strokeStyle = K.pink; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 15 + 2 * pu, 0, TAU); g.stroke(); g.globalAlpha = 1; g.fillStyle = K.pink; g.beginPath(); g.arc(0, 0, 9 * hot, 0, TAU); g.fill(); g.fillStyle = K.hot; g.beginPath(); g.arc(0, 0, 4.6 * hot, 0, TAU); g.fill(); }   /* the TARGET core */
  g.globalAlpha = 1; if (K.span < 240) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; if (!K.fadeG) { K.fadeG = g.createRadialGradient(W / 2, W / 2, W / 2 * .78, W / 2, W / 2, W / 2); K.fadeG.addColorStop(0, '#fff'); K.fadeG.addColorStop(1, 'rgba(255,255,255,0)'); } g.fillStyle = K.fadeG; g.fillRect(0, 0, W, W); g.globalCompositeOperation = 'source-over'; } K.tex.needsUpdate = true; K.mesh.material.color.setScalar(Math.min(3.2, K.k * (.75 + .6 * e))); }
// ---- USE 1: under her feet on the CHARACTER-SELECT stage (the title set). SIGIL FLOOR: ON (jax.sigilFloor). Brighter as the stage rises / a hero is picked.
const SIGF = { on: (() => { try { return localStorage.getItem('jax.sigilFloor') !== 'OFF'; } catch (e) { return true; } })(), K: null, pick: 0, lastId: null };
function sigFloorTick() { if (!SIGF.on || typeof selecting === 'undefined' || !selecting || !model) { if (SIGF.K) SIGF.K.mesh.visible = false; return; }
  if (!SIGF.K) { SIGF.K = sigilKit({ r: .95, facing: 'floor', k: 2.4 }); stage.add(SIGF.K.mesh); }
  const c = new THREE.Vector3(); model.getWorldPosition(c); let fy = c.y; try { const f = selFloorAt(c.x, c.z, c.y + .35); if (isFinite(f) && f > -50 && f < c.y + .3) fy = f; } catch (e) {}
  const M = SIGF.K.mesh; M.visible = true; M.position.set(c.x, fy + .012, c.z);
  const id = typeof charId !== 'undefined' ? charId : null; if (id !== SIGF.lastId) { SIGF.lastId = id; SIGF.pick = 1; }   /* a hero picked / the stage turned: a surge */
  SIGF.pick = Math.max(0, SIGF.pick - .012); SIGF.K.set(.4 + .6 * SIGF.pick); }
(function sigLoop() { requestAnimationFrame(sigLoop); try { sigFloorTick(); } catch (e) {} })();
// ---- USE 2: in the PORTAL when nothing is armed (08f placesMirrorScene adds it to the hole scene). SIGIL PORTAL: ON (jax.sigilPortal).
const SIGP = { lw: (() => { try { return localStorage.getItem('jax.portalSigilLine') === '0.7' ? .7 : 1; } catch (e) { return 1; } })(), /* (1971) PORTAL SIGIL LINE: 1.0 / 0.7 (thinner) */ on: (() => { try { return localStorage.getItem('jax.sigilPortal') !== 'OFF'; } catch (e) { return true; } })(), K: null,
  size: (() => { try { return localStorage.getItem('jax.portalSigilSize') === '1.0' ? 1 : .5; } catch (e) { return .5; } })() };   /* (1971, Colin: 'shrink the design in the middle of the portal to like half the size ... the lines aren't so blurry') PORTAL SIGIL SIZE: 0.5 (default) / 1.0 (the 1941 size) */
setTimeout(() => { if (typeof perfRow !== 'function') return; for (const [lab, key, O] of [['SIGIL FLOOR', 'jax.sigilFloor', SIGF], ['SIGIL PORTAL', 'jax.sigilPortal', SIGP]]) { const b = document.createElement('button'), l = () => b.textContent = lab + ': ' + (O.on ? 'ON' : 'OFF'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); O.on = !O.on; try { localStorage.setItem(key, O.on ? 'ON' : 'OFF'); } catch (er) {} l(); }); perfRow('TITLE', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'PORTAL SIGIL SIZE: ' + (SIGP.size === 1 ? '1.0 (full face)' : '0.5 (centred)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SIGP.size = SIGP.size === 1 ? .5 : 1; try { localStorage.setItem('jax.portalSigilSize', SIGP.size === 1 ? '1.0' : '0.5'); } catch (er) {} if (SIGP.K) { const m = SIGP.K.mesh; if (m.parent) m.parent.remove(m); SIGP.K.dispose(); SIGP.K = null; } l(); }); perfRow('TITLE', b); }
  { const b = document.createElement('button'), l = () => b.textContent = 'PORTAL SIGIL LINE: ' + (SIGP.lw === 1 ? '1.0' : '0.7 (thinner)'); l();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SIGP.lw = SIGP.lw === 1 ? .7 : 1; try { localStorage.setItem('jax.portalSigilLine', SIGP.lw === 1 ? '1.0' : '0.7'); } catch (er) {} if (SIGP.K) SIGP.K.lw = SIGP.lw; l(); }); perfRow('TITLE', b); }
  if (window.JAX) JAX.sigil = { SIGF, SIGP, SIGK, kit: sigilKit }; }, 0);
