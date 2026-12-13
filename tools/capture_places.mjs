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
  story: { url: 'index.html?go=1', shots: [[0, 7, 15, 0, 2, -12], [16, 12, 4, -2, 1, -14], [-14, 9, 10, 6, 4, -24]] },
  arena: { url: 'index.html?sb=arena&go=1', shots: [[0, 9, 18, 0, 0, -6], [18, 7, -2, 0, 1, -6], [-10, 3, 8, 4, 2, -10]] },
  cube: { url: 'index.html?zone=cube&go=1', shots: [[0, 6, 12, 0, 2, -8], [12, 10, 2, 0, 1, -6], [-6, 2, 6, 4, 4, -14]] } };
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PLACES);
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
