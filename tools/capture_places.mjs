// CAPTURE PLACES (Colin, Dec 13: "the 3-D hologram, the little floating image, the colours and the warp portal should read exactly like the real level").
// Boots each hub destination headless in the REAL game (its own look pipeline, its own time of day), takes over the game camera for a few frames through a
// CHAINED scene.onBeforeRender (the game's own render path draws it, bloom + grade included), and saves into images/places/<id>/:
//   pano.webp     a 360 equirect, 2048 x 1024, from her spawn at eye height (six 120-deg cube faces, the middle 90 deg of each kept: no vignette seams;
//                 stitched by tools/places_stitch.py). Convention: u = atan2(d.x, -d.z) / 2pi + .5 (centre = -Z, the spawn's forward), v = asin(d.y) / pi + .5
//   shot1-3.webp  composed angles, 1024 x 576
// Usage: node tools/capture_places.mjs [story arena cube]   (needs the repo's Playwright + swiftshader; ~3-6 min per place)
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.css': 'text/css', '.ktx2': 'application/octet-stream' };
const PLACES = {
  story: { url: 'index.html?go=1', holoR: 60, holoCell: 2, shots: [[0, 7, 15, 0, 2, -12], [16, 12, 4, -2, 1, -14], [-14, 9, 10, 6, 4, -24]] },
  arena: { url: 'index.html?sb=arena&go=1', holoR: 95, holoCell: 2, holoMinY: -.6, holoMaxS: 400, holoMaxY: 40, shots: [[0, 9, 18, 0, 0, -6], [18, 7, -2, 0, 1, -6], [-10, 3, 8, 4, 2, -10]] },
  cube: { url: 'index.html?zone=cube&go=1', holoR: 45, holoCell: 1.5, holoMinY: -.6, shots: [[0, 6, 12, 0, 2, -8], [12, 10, 2, 0, 1, -6], [-6, 2, 6, 4, 4, -14]] } };
const args = process.argv.slice(2), HOLO_ONLY = args.includes('--holo-only'), LOOP_ONLY = args.includes('--loop-only'), want = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : Object.keys(PLACES);
const tmp = fs.mkdtempSync('/tmp/capplaces-');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of want) { const P = PLACES[id]; if (!P) { console.log('unknown place', id); continue; } const out = path.join(root, 'images/places', id); fs.mkdirSync(out, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message.slice(0, 160)));
  await ctx.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); } catch (e) {} });
  await p.route('http://game.local/**', r => { const u = new URL(r.request().url()); const f = path.join(root, decodeURIComponent(u.pathname));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
  const t0 = Date.now(); await p.goto('http://game.local/' + P.url);
  await p.waitForFunction(() => window.LOADDONE && window.JAX && window.JAX.THREE_NS && !document.body.classList.contains('selecting') && !document.getElementById('load'), null, { timeout: 1200000, polling: 1000 });
  await p.waitForTimeout(12000); console.log(id, 'in play after', Math.round((Date.now() - t0) / 1000), 's');
  // the camera rig: a chained onBeforeRender on the world scene; her model hidden; every DOM layer over the canvas hidden
  const info = await p.evaluate(() => { const J = window.JAX, T = J.THREE_NS, sc = J.scene || J.dance().scene, cam = J.camera, pl = J.dance().player, rec = J.dance().rec;
    const C = window.__CAP = { on: false, pos: new T.Vector3(), q: new T.Quaternion(), fov: 90, aspect: 1, hero: rec && rec.scene, T };
    const prev = sc.onBeforeRender; sc.onBeforeRender = function (...a) { if (C.on) { cam.position.copy(C.pos); cam.quaternion.copy(C.q); cam.fov = C.fov; cam.aspect = C.aspect; cam.clearViewOffset && cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); if (C.hero) C.hero.visible = false; } return prev ? prev.apply(this, a) : undefined; };
    const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important');
    C.base = [pl.pos.x, pl.pos.y, pl.pos.z]; return { base: C.base, canvas: !!cv }; });
  console.log(id, 'spawn', info.base.map(v => v.toFixed(1)).join(','));
  // HOLO LAYOUT (real previews step 2): the level's OWN built geometry round her spawn -> a coarse occupancy grid (CELL m) -> vertical runs merged into
  // boxes, then neighbours with the same run merged along x. Saved as holo.json (integer cells); the hub builds the hologram from it (08f placesHoloGeo).
  const L = await p.evaluate(({ R, CELL, CY, MINY, MAXS, MAXY }) => { const J = window.JAX, T = J.THREE_NS, sc = J.scene, pl = J.dance().player, hero = J.dance().rec && J.dance().rec.scene, o = pl.pos, occ = new Set(), B = new T.Box3(), M = new T.Matrix4(), W = new T.Matrix4(), V = new T.Vector3();
    const inHero = x => { for (let q = x; q; q = q.parent) if (q === hero) return true; return false; };
    let gy = o.y, meshes = 0, inst = 0; const add = (b) => { const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, sy = b.max.y - b.min.y; if (sx > MAXS || sz > MAXS || Math.max(sx, sy, sz) < .35) return; if (Math.max(sx, sz) < .35 && sy > 2.5) return; /* rain / beams / poles: slivers, not layout */ if (b.min.y > gy + MAXY) return;   /* no ground slabs, no specks */
        if (b.max.y < gy + MINY) return; const x0 = Math.floor((Math.max(b.min.x, o.x - R) - o.x) / CELL), x1 = Math.floor((Math.min(b.max.x, o.x + R) - o.x - 1e-3) / CELL), z0 = Math.floor((Math.max(b.min.z, o.z - R) - o.z) / CELL), z1 = Math.floor((Math.min(b.max.z, o.z + R) - o.z - 1e-3) / CELL);
        if (x1 < x0 || z1 < z0) return; const y0 = Math.max(0, Math.floor((b.min.y - gy) / CY)), y1 = Math.max(Math.max(0, Math.floor((b.min.y - gy) / CY)), Math.min(240, Math.floor((b.max.y - gy - 1e-3) / CY)));   /* a floor tile whose top is AT her floor still fills its layer */
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { if ((x * x + z * z) * CELL * CELL > R * R) continue; for (let y = y0; y <= y1; y++) occ.add(x + ',' + y + ',' + z); } };
    sc.updateMatrixWorld(true);
    sc.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || !m.visible || inHero(m) || !m.geometry || !m.geometry.attributes.position) return; let vis = true; for (let q = m; q; q = q.parent) if (q.visible === false) { vis = false; break; } if (!vis) return;
      const mt = m.material && (Array.isArray(m.material) ? m.material[0] : m.material); if (mt && (mt.transparent && mt.opacity < .5 || mt.blending === T.AdditiveBlending)) return;   /* glass / glows / FX: not the layout */
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const gb = m.geometry.boundingBox; if (!gb || gb.isEmpty()) return;
      if (m.isInstancedMesh) { for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); W.multiplyMatrices(m.matrixWorld, M); B.copy(gb).applyMatrix4(W); if (Math.abs((B.min.x + B.max.x) / 2 - o.x) > R + 20 || Math.abs((B.min.z + B.max.z) / 2 - o.z) > R + 20) continue; add(B); inst++; } }
      else { B.copy(gb).applyMatrix4(m.matrixWorld); if (B.max.x < o.x - R || B.min.x > o.x + R || B.max.z < o.z - R || B.min.z > o.z + R) return;
        const big = Math.max(B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z) > 12; meshes++;
        if (!big) { add(B); return; }   /* a big mesh (a dome, a wall ring, a stand) is a SHELL: its vertices + triangle centres, not its solid box */
        const pa = m.geometry.attributes.position, ix = m.geometry.index, pt = (x, y, z) => { V.set(x, y, z).applyMatrix4(m.matrixWorld); const e = CELL * .5; B.min.set(V.x - e, V.y - CY * .5, V.z - e); B.max.set(V.x + e, V.y + CY * .5, V.z + e); add(B); };
        const n = ix ? ix.count / 3 : pa.count / 3, stp = Math.max(1, Math.floor(n / 40000)); for (let t = 0; t < n; t += stp) { const a = ix ? ix.getX(t * 3) : t * 3, b = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
          pt(pa.getX(a), pa.getY(a), pa.getZ(a)); pt((pa.getX(a) + pa.getX(b) + pa.getX(c)) / 3, (pa.getY(a) + pa.getY(b) + pa.getY(c)) / 3, (pa.getZ(a) + pa.getZ(b) + pa.getZ(c)) / 3); } } });
    const cols = new Map(); for (const k of occ) { const [x, y, z] = k.split(',').map(Number), ck = x + ',' + z; (cols.get(ck) || cols.set(ck, []).get(ck)).push(y); }
    const runs = []; for (const [ck, ys] of cols) { const [x, z] = ck.split(',').map(Number); ys.sort((a, b) => a - b); let s = ys[0], pv = ys[0]; for (let i = 1; i <= ys.length; i++) { if (i < ys.length && ys[i] === pv + 1) { pv = ys[i]; continue; } runs.push([x, z, s, pv]); if (i < ys.length) { s = pv = ys[i]; } } }
    runs.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[3] - b[3] || a[0] - b[0]); const boxes = []; for (const r of runs) { const last = boxes[boxes.length - 1]; if (last && last[1] === r[1] && last[2] === r[2] && last[3] === r[3] && last[4] + 1 === r[0]) { last[4] = r[0]; continue; } boxes.push([r[0], r[1], r[2], r[3], r[0]]); }   /* [x0, z, y0, y1, x1] */
    return { cell: CELL, cy: CY, R, meshes, inst, occ: occ.size, boxes: boxes.map(b => [b[0], b[4], b[1], b[2], b[3]]) }; }, { R: P.holoR || 56, CELL: P.holoCell || 2, CY: .5, MINY: P.holoMinY ?? .25, MAXS: P.holoMaxS || 90, MAXY: P.holoMaxY || 120 });
  fs.writeFileSync(path.join(out, 'holo.json'), JSON.stringify({ cell: L.cell, cy: L.cy, R: L.R, boxes: L.boxes })); execFileSync('python3', [path.join(root, 'tools/places_holo_merge.py'), path.join(out, 'holo.json')], { stdio: 'inherit' }); console.log(id, 'holo', L.boxes.length, 'boxes from', L.meshes, 'meshes +', L.inst, 'instances,', L.occ, 'cells');
  if (HOLO_ONLY) { await ctx.close(); continue; }
  // GAMEPLAY LOOP (real previews step 3): her own follow camera, driven by real desktop input (run, strafe, jump, shoot), frames grabbed as fast as the
  // headless renderer gives them, then loop.mp4 (640 x 360, H.264 baseline, yuv420p, +faststart, 15 fps, ~8 s, low bitrate) + loop_poster.webp
  if (LOOP_ONLY || args.includes('--loop')) { await p.evaluate(() => { window.__CAP.on = false; const h = window.__CAP.hero; if (h) h.visible = true; }); await p.setViewportSize({ width: 640, height: 360 }); await p.waitForTimeout(2500);
    const fdir = fs.mkdtempSync(path.join(tmp, id + '_loop_')); const N = 120; await p.mouse.move(320, 180); await p.keyboard.down('w');
    for (let i = 0; i < N; i++) { if (i === 20 || i === 70) await p.keyboard.press('Space'); if (i === 35) await p.keyboard.down('a'); if (i === 55) await p.keyboard.up('a'); if (i === 85) await p.keyboard.down('d'); if (i === 105) await p.keyboard.up('d');
      if (i % 30 === 10) await p.mouse.down(); if (i % 30 === 22) await p.mouse.up(); if (i % 10 === 0) await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); } });
      await p.screenshot({ path: path.join(fdir, String(i).padStart(4, '0') + '.png') }); }
    await p.keyboard.up('w'); await p.mouse.up();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', path.join(fdir, '%04d.png'), '-vf', 'scale=640:360,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'baseline', '-level', '3.0', '-preset', 'slow', '-crf', '30', '-maxrate', '450k', '-bufsize', '900k', '-movflags', '+faststart', '-an', path.join(out, 'loop.mp4')]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(out, 'loop.mp4'), '-c:v', 'libvpx-vp9', '-b:v', '380k', '-crf', '38', '-row-mt', '1', '-deadline', 'good', '-an', path.join(out, 'loop.webm')]);   /* the VP9 copy: browsers without H.264 */
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${path.join(fdir, '0000.png')}').convert('RGB').save('${path.join(out, 'loop_poster.webp')}', 'WEBP', quality=80)`]);
    console.log(id, 'loop', N, 'frames ->', fs.statSync(path.join(out, 'loop.mp4')).size, 'bytes');
    if (LOOP_ONLY) { await ctx.close(); continue; } }
  const hideUi = () => p.evaluate(() => { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); if (!document.getElementById('capcss')) { const st = document.createElement('style'); st.id = 'capcss'; st.textContent = '#minimap, #mapframe, #mappill, #fpschip, #treschip { display: none !important; }'; document.head.appendChild(st); }
    for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); });
  const pose = (px, py, pz, fx, fy, fz, ux, uy, uz, fov, aspect) => p.evaluate(a => { const C = window.__CAP, T = C.T; const f = new T.Vector3(a[3], a[4], a[5]).normalize(), u = new T.Vector3(a[6], a[7], a[8]), r = new T.Vector3().crossVectors(f, u).normalize(); u.crossVectors(r, f).normalize();
    const m = new T.Matrix4().makeBasis(r, u, f.clone().negate()); C.q.setFromRotationMatrix(m); C.pos.set(a[0], a[1], a[2]); C.fov = a[9]; C.aspect = a[10]; C.on = true; }, [px, py, pz, fx, fy, fz, ux, uy, uz, fov, aspect]);
  const [bx, by, bz] = info.base, ey = by + 1.7;
  const faces = [['px', 1, 0, 0, 0, 1, 0], ['nx', -1, 0, 0, 0, 1, 0], ['py', 0, 1, 0, 0, 0, 1], ['ny', 0, -1, 0, 0, 0, -1], ['pz', 0, 0, 1, 0, 1, 0], ['nz', 0, 0, -1, 0, 1, 0]];
  for (const [n, fx, fy, fz, ux, uy, uz] of faces) { await pose(bx, ey, bz, fx, fy, fz, ux, uy, uz, 120, 1); await p.waitForTimeout(2500); await hideUi(); await p.screenshot({ path: path.join(tmp, id + '_' + n + '.png') }); }
  execFileSync('python3', [path.join(root, 'tools/places_stitch.py'), tmp, id, path.join(out, 'pano.webp')], { stdio: 'inherit' });
  await p.setViewportSize({ width: 1024, height: 576 }); await p.waitForTimeout(1500);
  for (let i = 0; i < P.shots.length; i++) { const [ox, oy, oz, lx, ly, lz] = P.shots[i]; await pose(bx + ox, by + oy, bz + oz, lx - ox, ly - oy, lz - oz, 0, 1, 0, 50, 1024 / 576); await p.waitForTimeout(3000); await hideUi();
    const f = path.join(tmp, id + '_shot' + (i + 1) + '.png'); await p.screenshot({ path: f }); execFileSync('python3', ['-c', `from PIL import Image; Image.open('${f}').convert('RGB').save('${path.join(out, 'shot' + (i + 1) + '.webp')}', 'WEBP', quality=84, method=6)`]); }
  await ctx.close(); console.log(id, 'done', Math.round((Date.now() - t0) / 1000), 's'); }
await b.close();
