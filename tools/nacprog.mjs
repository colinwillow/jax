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
await page.addInitScript(F => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', F.flt || 'OFF'); if (F.flt) localStorage.setItem('jax.fltcurve', '0'); localStorage.setItem('jax.nalook', F.look || 'REAL'); localStorage.setItem('jax.time2', 'NIGHT'); if (F.hold) localStorage.setItem('jax.nahold', F.hold); } catch (e) {} }, { flt: process.env.FLT || '', look: process.env.LOOK0 || '', hold: process.env.NAHOLD || '' });
await page.goto(`http://localhost:${port}/index.html?sb=nightalley&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.alley && JAX.alley.NA.built && JAX.alley.NAR)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const Y = await page.evaluate(() => JAX.alley.NA.y);
const cam = (pos, look, her, fov = 60) => page.evaluate(([pos, look, her, fov]) => { JAX.camHook = (cam, P) => { P.hp = 999; if (her) { P.pos.set(...her); P.vel.set(0, 0, 0); } cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, her, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles, programs: JAX.renderer.info.programs.length }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1), err: JAX.alley.NAR.err }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
// NIGHT ALLEY COMPILES IN PLAY: LOOK0=TOON node tools/nacprog.mjs <outdir> -- switch the look through SEQ (default REAL,MIX,TOON,REAL) and list each new program (JAX.CPROG.log + the cache-key diff)
const keys = () => page.evaluate(() => JAX.renderer.info.programs.map(p => p.name + ' :: ' + p.cacheKey.slice(0, 400)));
await cam([2.3, Y + 1.35, 15.3], [4.4, Y + 3.1, 40], [2.9, Y + .05, 17.5], 76); await page.waitForTimeout(3000);
for (const L of (process.env.SEQ || 'REAL,MIX,TOON,REAL').split(',')) { const k0 = await keys(), n0 = await page.evaluate(() => JAX.CPROG.log.length);
  await page.evaluate(L => JAX.alley.look(L), L); await page.waitForTimeout(6000);
  const lg = await page.evaluate(n0 => JAX.CPROG.log.slice(n0), n0), k1 = await keys(); console.log('==', L, 'compiles', lg.length); for (const e of lg) console.log('  ', JSON.stringify(e));
  for (const k of k1) if (!k0.includes(k)) { const nm = k.split(' :: ')[0], twin = k0.filter(q => q.split(' :: ')[0] === nm); console.log('  NEW', k.slice(0, 200)); if (twin.length) { const b = k.split(' :: ')[1].split(','), dn = q => { const a = q.split(' :: ')[1].split(','); return b.filter((v, i) => v !== a[i]).length; }; twin.sort((x, y) => dn(x) - dn(y)); const a = twin[0].split(' :: ')[1].split(','); console.log('    vs existing: ', b.map((v, i) => v !== a[i] ? i + ':' + a[i] + '->' + v : '').filter(Boolean).join(' ')); } } }
await browser.close(); srv.kill();
