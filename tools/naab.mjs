// NIGHT ALLEY TOON vs REAL: node tools/nareal.mjs <outdir>  -- the 4 views in both looks, a per-piece COST LADDER at Colin's framing (REAL R1 -> +shadows ->
// +mirror -> +air -> +camera), the camera on / off. Exposure settles before each frame.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/Shader Error/.test(m.text())) console.log('SHADER', m.text().split('\n').filter(l => /ERROR/.test(l)).slice(0, 3).join(' | ')); });
await page.addInitScript(F => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', F.flt || 'OFF'); if (F.flt) localStorage.setItem('jax.fltcurve', '0'); localStorage.setItem('jax.nalook', F.look || 'REAL'); localStorage.setItem('jax.time2', 'NIGHT'); } catch (e) {} }, { flt: process.env.FLT || '', look: process.env.LOOK0 || '' });
await page.goto(`http://localhost:${port}/index.html?sb=nightalley&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.alley && JAX.alley.NA.built && JAX.alley.NAR)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const Y = await page.evaluate(() => JAX.alley.NA.y);
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(...her); P.vel.set(0, 0, 0); } cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs.length }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1), err: JAX.alley.NAR.err }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); if (process.env.PROGS) fs.writeFileSync(path.join(out, n + '_progs.json'), JSON.stringify(await page.evaluate(() => JAX.renderer.info.programs.map(p => p.name + ' :: ' + p.cacheKey)))); };
// A/B THE ALLEY'S TOON SHADER IN ONE PAGE: LOOK0=TOON FLT=TOON+CRT node tools/naab.mjs <outdir> <old 12x_nightalley.js> -- the old file's fragment vs the live one, alternated on the same frame, synced by a 1-px read; median ms a frame
const src = fs.readFileSync(process.argv[3], 'utf8'), i0 = src.indexOf('fragmentShader: NAGL + `', src.indexOf('function naAlleyMat')) + 24, body = src.slice(i0, src.indexOf('`', i0)).replace(/\$\{NAL\}/g, '8').replace(/\$\{NAN\}/g, '10');
for (const [n, p, l, h, f] of [['ref', [4.1, 1.7, -29.5], [-.6, 3.6, 30], [3.1, .05, -25.2], 58], ['hero', [2.3, 1.35, 15.3], [4.4, 3.1, 40], [2.9, .05, 17.5], 76]]) { const y = a => [a[0], a[1] + Y, a[2]]; await cam(y(p), y(l), y(h), f); await page.waitForTimeout(2500);
  const r = await page.evaluate(body => { const A = JAX.alley, m = A.NAR.mesh, R = JAX.renderer, gl = R.getContext(), nu = m.material, px = new Uint8Array(4), old = nu.clone(); old.uniforms = nu.uniforms; old.fragmentShader = nu.fragmentShader.slice(0, nu.fragmentShader.indexOf('uniform sampler2D uAtlas')) + body;
    const run = M => { m.material = M; const t = performance.now(); JAX.postDraw(); R.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; }; run(old); run(nu); const T = [[], []]; for (let k = 0; k < 14; k++) { T[k % 2].push(run(k % 2 ? nu : old)); T[1 - k % 2].push(run(k % 2 ? old : nu)); } m.material = nu;
    const md = a => a.sort((x, y) => x - y)[a.length >> 1]; return { old: +md(T[0]).toFixed(1), now: +md(T[1]).toFixed(1), n: T[0].length, spread: T.map(a => (a[a.length - 3] - a[2]).toFixed(0)) }; }, body); console.log(n, JSON.stringify(r)); }
await browser.close(); srv.kill();
