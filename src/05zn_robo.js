// ================================================================ OUR ROBO BOTS (Dec 18, Colin's own models for the GOOD side: models/powerups/robo_spider.glb,
// robo_walker.glb -- each ONE mesh, one texture, ~2k tris, no rig). THE SPIDER: the deployed spider's procedural body is swapped for his robo_spider. The
// mesh is welded (Merge by Distance .0001, the Tripo rule: same position + uv + normal), then FITTED: its 8 legs found from the foot tips (angle clusters
// round the body), each leg's hip / knee / foot read off its vertices, each vertex given to the body or to its leg's UPPER (hip->knee) or LOWER (knee->foot)
// segment. An 8-leg version of the spider rig is built to those exact hips + segment lengths (05zm dpSpider opt.legs), posed standing onto his feet, and
// his mesh is BOUND there as one SKINNED mesh: the body node + every leg's femur + knee are its bones. So the existing walk (the tripod gait, the IK), the
// wall crawl and the jet hop move HIS spider; the pad's unfold still reveals it (the legs fold with the rig). Self-lit like the heroes (glowPatch). 1 draw.
// Perf DEPLOY: SPIDER MODEL (ROBO / PROCEDURAL). Debug: JAX.robo.
/* rsFit(P, opt): P = flat positions (model space, feet at y 0, front +z). -> { part: Int8Array per vertex (-1 body, leg*2 + 0 upper / 1 lower), legs: [{ hip, knee, foot }] } */
function rsFit(P, o) { const n = P.length / 3, ang = new Float32Array(n), rad = new Float32Array(n), leg = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const x = P[i * 3], z = P[i * 3 + 2]; ang[i] = Math.atan2(x, z); rad[i] = Math.hypot(x / o.ax, z / o.az); }
  /* the foot tips: the outermost ring -> angle clusters (the gaps between them split the legs) */
  let maxR = 0; for (let i = 0; i < n; i++) maxR = Math.max(maxR, Math.hypot(P[i * 3], P[i * 3 + 2]));
  const tips = []; for (let i = 0; i < n; i++) if (Math.hypot(P[i * 3], P[i * 3 + 2]) > maxR * o.tip) tips.push(ang[i]); tips.sort((a, b) => a - b);
  const cl = []; let cur = [tips[0]]; for (let k = 1; k < tips.length; k++) { if (tips[k] - tips[k - 1] > o.gap) { cl.push(cur); cur = []; } cur.push(tips[k]); } cl.push(cur);
  if (cl.length > 1 && (tips[0] + Math.PI * 2) - tips[tips.length - 1] < o.gap) { const f = cl.shift(); cl[cl.length - 1] = cl[cl.length - 1].concat(f.map(a => a + Math.PI * 2)); }
  const C = cl.map(c => { let sx = 0, sy = 0; for (const a of c) { sx += Math.sin(a); sy += Math.cos(a); } return Math.atan2(sx, sy); });
  const dA = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
  for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (rad[i] <= 1 || y > o.ymax || (o.box && Math.abs(P[i * 3]) < o.box[0] && Math.abs(P[i * 3 + 2]) < o.box[1])) continue; let b = -1, bd = 9; C.forEach((c, k) => { const d = dA(ang[i], c); if (d < bd) { bd = d; b = k; } }); if (bd < o.span) leg[i] = b; }
  const legs = C.map((c, k) => { const vs = []; for (let i = 0; i < n; i++) if (leg[i] === k) vs.push(i); const V = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], R = i => Math.hypot(P[i * 3], P[i * 3 + 2]);
    vs.sort((a, b) => R(a) - R(b)); const inner = vs.slice(0, Math.max(3, vs.length * .06 | 0)), outer = vs.slice(-Math.max(3, vs.length * .08 | 0));
    const mean = L => { const m = [0, 0, 0]; for (const i of L) { const v = V(i); m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; } return m.map(q => q / L.length); };
    const hip = mean(inner), ol = outer.slice().sort((a, b) => P[a * 3 + 1] - P[b * 3 + 1]), foot = mean(ol.slice(0, Math.max(2, ol.length / 2 | 0))); foot[1] = 0;
    /* the knee: the highest part of the leg between 15 % and 70 % of the way out (these legs arch up off the hip, then down) */
    const hf = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]], L = Math.hypot(...hf), u = hf.map(q => q / L);
    const mid = vs.filter(i => { const v = V(i), t = ((v[0] - hip[0]) * u[0] + (v[1] - hip[1]) * u[1] + (v[2] - hip[2]) * u[2]) / L; return t > .15 && t < .7; }).sort((a, b) => P[b * 3 + 1] - P[a * 3 + 1]);
    const top = mid.slice(0, Math.max(3, mid.length * .06 | 0)), knee = mean(top.length ? top : vs.slice(vs.length / 2 | 0, (vs.length / 2 | 0) + 3));
    return { c, hip, knee, foot, n: vs.length }; });
  /* upper / lower: nearer the hip-knee segment or the knee-foot one */
  const segD = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t); };
  const part = new Int8Array(n).fill(-1); for (let i = 0; i < n; i++) { const k = leg[i]; if (k < 0) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], G = legs[k]; part[i] = k * 2 + (segD(p, G.knee, G.foot) < segD(p, G.hip, G.knee) ? 1 : 0); }
  return { part, legs, C }; }
const RBO = { mode: (() => { try { return localStorage.getItem('jax.robosp') === 'PROC' ? 'PROC' : 'ROBO'; } catch (e) { return 'ROBO'; } })(), sp: null, wk: null, err: '', s: 1.25,
  fit: { ax: .15, az: .27, tip: .82, gap: .22, ymax: .44, span: .6, box: [.11, .4] } };
/* the weld: vertices with the same position (to .0001 m), uv and normal become one */
function rboWeld(g) { const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, map = new Map(), remap = new Uint32Array(n), keep = []; const q = v => Math.round(v / 1e-4);
  for (let i = 0; i < n; i++) { const k = [q(P.getX(i)), q(P.getY(i)), q(P.getZ(i)), U ? Math.round(U.getX(i) * 1e4) : 0, U ? Math.round(U.getY(i) * 1e4) : 0, N ? Math.round(N.getX(i) * 100) : 0, N ? Math.round(N.getY(i) * 100) : 0, N ? Math.round(N.getZ(i) * 100) : 0].join();
    let j = map.get(k); if (j == null) { j = keep.length; map.set(k, j); keep.push(i); } remap[i] = j; }
  const out = new THREE.BufferGeometry(); for (const [name, A] of Object.entries(g.attributes)) { const a = new Float32Array(keep.length * A.itemSize); keep.forEach((i, j) => { for (let c = 0; c < A.itemSize; c++) a[j * A.itemSize + c] = A.array[i * A.itemSize + c]; }); out.setAttribute(name, new THREE.BufferAttribute(a, A.itemSize)); }
  const src = g.index ? g.index.array : [...Array(n).keys()], idx = new Uint32Array(src.length); for (let i = 0; i < src.length; i++) idx[i] = remap[src[i]]; out.setIndex(new THREE.BufferAttribute(idx, 1)); out.userData.welded = n - keep.length; return out; }
function rboLoad(url, done) { if (typeof gltfLoader === 'undefined') return; gltfLoader.load(url, gl => { try { let mesh = null; gl.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); gl.scene.updateMatrixWorld(true);
    let g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); const v0 = g.attributes.position.count; g = rboWeld(g); g.computeBoundingBox();
    const m = mesh.material.clone(); m.side = THREE.FrontSide; if (m.map) m.map.anisotropy = 4; if (typeof glowPatch === 'function') glowPatch(m, { self: 1, kM: 1.2, vM: .55, kC: .4, vC: .6 }); m.emissive = new THREE.Color(0);
    done({ g, m, v0, v1: g.attributes.position.count, tris: g.index.count / 3 }); } catch (e) { RBO.err = String(e); console.warn('robo', url, e); } }, undefined, e => { RBO.err = String(e); }); }
function rboSpiderFit() { const M = RBO.sp, s = RBO.s, P = M.g.attributes.position.array, F = rsFit(P, RBO.fit); M.F = F; const Hb = SPD.Hb;
  const legs = F.legs.map((L, k) => { const h = L.hip, kn = L.knee, f = L.foot, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * s;
    return { s: h[0] >= 0 ? 1 : -1, x: h[0] * s, y: h[1] * s - Hb, z: h[2] * s, yaw: Math.atan2(f[0] - h[0], f[2] - h[2]), L1: d(h, kn), L2: d(kn, f), home: new THREE.Vector3(f[0] * s, 0, f[2] * s), c: L.c }; });
  const ord = legs.map((L, i) => i).sort((a, b) => legs[a].c - legs[b].c); ord.forEach((i, j) => legs[i].grp = j % 2); M.legs = legs; }
function dpSpiderRobo() { const M = RBO.sp, R = dpSpider({ legs: M.legs }), keep = new Set(); R.robo = 1;
  const mark = o => o.traverse(q => keep.add(q)); if (R.padNode) mark(R.padNode); for (const sh of R.shells || []) mark(sh);
  const drop = []; R.root.traverse(o => { if (o.isMesh && !keep.has(o)) drop.push(o); }); for (const o of drop) o.parent.remove(o);   /* the procedural body + legs: gone (the nodes stay: they are his bones) */
  const used = new Set(); R.root.traverse(o => { if (o.isMesh) used.add(o.material); }); R.lights = R.lights.filter(L => used.has(L.mat));
  /* BIND: the rig posed standing (every track at its end), his feet planted, then his mesh skinned to the body + each leg's femur / knee */
  dpPose(R, R.T); R.root.updateMatrixWorld(true); for (const L of R.legs) L.w.copy(L.home); spLift(R, SPD.Hb, 1, true); R.root.updateMatrixWorld(true);
  const g = M.g.clone(); g.scale(RBO.s, RBO.s, RBO.s); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), part = M.F.part;
  for (let i = 0; i < n; i++) { const p = part[i]; si[i * 4] = p < 0 ? 0 : 1 + p; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bones = [R.body]; for (const L of R.legs) bones.push(L.fem, L.knee);
  const sm = new THREE.SkinnedMesh(g, M.m); sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; sm.userData.noMerge = 1; R.root.add(sm); sm.updateMatrixWorld(true);
  sm.bind(new THREE.Skeleton(bones, bones.map(b => new THREE.Matrix4().copy(b.matrixWorld).invert())), sm.matrixWorld); R.model = sm;
  for (const L of R.legs) L.w.set(0, 0, 0); dpPose(R, 0); return R; }
setTimeout(() => { rboLoad('models/powerups/robo_spider.glb', M => { RBO.sp = M; try { rboSpiderFit(); } catch (e) { RBO.err = 'fit ' + e; console.warn('robo fit', e); return; } RBO.sp.ready = true; }); }, 0);
BALLMAKE.spider = (mk => function () { if (RBO.mode === 'ROBO' && RBO.sp && RBO.sp.ready) try { return dpSpiderRobo(); } catch (e) { RBO.err = 'make ' + e; console.warn('robo spider', e); } return mk.apply(this, arguments); })(BALLMAKE.spider);
setTimeout(() => { if (window.JAX) window.JAX.robo = RBO; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SPIDER MODEL: ' + (RBO.mode === 'ROBO' ? 'ROBO (his robo_spider' + (RBO.sp && RBO.sp.ready ? ', ' + RBO.sp.tris + ' tris' : RBO.err ? ': ' + RBO.err.slice(0, 30) : ', loading') + ')' : 'PROCEDURAL'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); RBO.mode = RBO.mode === 'ROBO' ? 'PROC' : 'ROBO'; try { localStorage.setItem('jax.robosp', RBO.mode); } catch (er) {} l(); }); perfRow('DEPLOY', b); setInterval(l, 3000); }, 0);
