// PLANT BOMBS EVERYWHERE: node tools/natcity.mjs <outdir> [SB=mixstyles] -- pods on a city robot / hive, a block building, a fractured house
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/nature/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
const SB = process.env.SB ? `sb=${process.env.SB}&` : '';
await page.goto(`http://localhost:${port}/index.html?${SB}go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.plantReady)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(8000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const stat = async n => console.log(n, JSON.stringify(await page.evaluate(() => { const R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, strg: JAX.nature.strg(), spots: JAX.nature.spots().length, err: JAX.nature.NAT.err }; })));
const shot = async n => { await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { P.hp = 999; window.__her = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; }; setTimeout(() => res(window.__her), 400); }));
const camAt = (c, l) => page.evaluate(([c, l]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(...c); cam.lookAt(...l); cam.fov = 58; cam.updateProjectionMatrix(); }; }, [c, l]);
const run = async (name, tgt) => { if (!tgt) { console.log('no', name); return; } const [x, y, z] = tgt; const ux = her.x - x, uz = her.z - z, ul = Math.hypot(ux, uz) || 1;
  await camAt([x + ux / ul * 8, y + 4.5, z + uz / ul * 8], [x, y + 1.2, z]); await page.waitForTimeout(600); await shot(name + '_0');
  await page.evaluate(([x, y, z]) => JAX.nature.pop(x + .6, y, z + .6), [x, y, z]); console.log(name, 'pop');
  for (const [w, n] of [[2500, '_1'], [6000, '_2'], [12000, '_3']]) { await page.waitForTimeout(w); await shot(name + n); } };
if (process.env.SB === 'mixstyles') { const H = await page.evaluate(() => { const Q = JAX.frx.houses[0]; return [Q.x + Q.J.hi[0] + 1.5, 0, Q.z + (Q.J.lo[2] + Q.J.hi[2]) / 2]; }); await run('house', H); }
else { const R = (await page.evaluate(() => JAX.nature.robots()))[0], Hv = (await page.evaluate(() => JAX.nature.hives()))[0]; console.log('robot', JSON.stringify(R), 'hive', JSON.stringify(Hv));
  await run('robot', R); if (Hv) await run('hive', Hv);
  const b = await page.evaluate(h => JAX.nature.bld(h.x, h.z), her); console.log('bld', JSON.stringify(b)); if (b) await run('block', [b.x, 0, b.z]); }
console.log('err', await page.evaluate(() => JAX.nature.NAT.err), JSON.stringify(await page.evaluate(() => JAX.nature.spots())));
await browser.close(); srv.kill();
