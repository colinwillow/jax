// tools/w1kpartsshot.mjs -- `node tools/w1kpartsshot.mjs <outdir> [--only=name,name]`: the core tower's PARTS SHEET (src/12s_w1kparts.js) headless.
// Boots ?sb=w1core&sheet, hides the HUD, shoots the whole shelf (day dead / night full) and every part close (full detail + its far LOD behind) by day and by
// night, powered FULL, and prints each part's draws / tris (full + far LOD) and the frame's. Frames are PNG (convert to webp for the repo).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const only = ((process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { const p = await b.newPage({ viewport: { width: 800, height: 600 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|w1k/.test(t)) errs.push(t.slice(0, 300)); });
  await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
  await p.route(/src\/12s_w1kparts\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  await p.goto(`http://localhost:${port}/index.html?sb=w1core&sheet&go=1&noacct`);
  await p.waitForFunction(() => window.JAX && JAX.w1kparts && JAX.w1kparts.W1KP.built && window.LOADDONE && !document.getElementById('load') && window.__ev, null, { timeout: 600000, polling: 500 });
  const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
    const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); window.__cam = null;
    Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
      const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: Rr.info.render.calls, tris: Rr.info.render.triangles }; return o; }; });
  const items = await p.evaluate(() => JAX.w1kparts.W1KP.items.map(i => ({ name: i.name, at: i.at, sz: i.sz, full: i.full, far: i.far })));
  const R = { items: items.map(i => ({ name: i.name, full: i.full, far: i.far })) };
  const shot = async (file, q, l, f = 50) => { await p.evaluate(([q, l, f]) => { window.__cam = [q, l, f]; }, [q, l, f]); await p.waitForTimeout(1800);
    await p.screenshot({ path: path.join(out, file + '.png') });
    return await p.evaluate(() => window.__info); };
  const C = await p.evaluate(() => JAX.w1kparts.W1KP.c.toArray()), Y = await p.evaluate(() => JAX.w1kparts.W1KP.Y);
  for (const night of [false, true]) { const tag = night ? 'night' : 'day';
    await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); JAX.w1kparts.state(n ? 'full' : 'dead'); }, night); await p.waitForTimeout(4000);
    R['shelf_' + tag] = await shot('w1kparts_shelf_' + tag, [C[0], Y + 28, C[2] + 62], [C[0], Y + 3, C[2] - 6], 62); log('shelf ' + tag); }
  for (const night of [false, true]) { const tag = night ? 'night' : 'day';
    await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); JAX.w1kparts.state('full'); }, night); await p.waitForTimeout(3500);
    for (const [k, it] of items.entries()) { if (only.length && !only.includes(it.name.split(' ')[0])) continue; const s = it.sz, a = it.at, mid = [a[0], a[1] + s * .45, a[2] - 1];
      R[it.name + '_' + tag] = await shot(`w1kpart_${String(k).padStart(2, '0')}_${it.name.replace(/[^a-z]/gi, '')}_${tag}`, [a[0] + s * .95, a[1] + s * .75, a[2] + s * 1.7], mid, 50); }
    log('parts ' + tag); }
  R.errs = errs.slice(0, 8); console.log(JSON.stringify(R));
} finally { await b.close(); srv.kill(); }
