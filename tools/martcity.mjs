// THE MART IN THE CITY: node tools/martcity.mjs <outdir>: ?sb=street with the shop stood at the street's own door: frames from outside, walking in and out, the open doors
import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright'); import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/Shader Error/.test(m.text())) console.log('SHADER', m.text().slice(0, 600)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'TOON+CRT'); localStorage.setItem('jax.fltcurve', '0'); localStorage.setItem('jax.nalook', 'TOON'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=street&go=1&x=${Date.now()}`);
for (let w = 0; w < 400; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.mart && JAX.mart.cityDoor())).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(4000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
console.log(await page.evaluate(() => { const d = JAX.mart.cityDoor(); if (!JAX.mart.MART.ready) JAX.mart.city({ x: d.x - .3, y: d.y, z: d.z, q: 2 }); const M = JAX.mart.MART; return JSON.stringify([M.ready, M.err, Math.round(M.ms), [d.x, d.y, d.z]]); }));
const W = (x, y, z) => page.evaluate(q => JAX.mart.toWorld(...q), [x, y, z]);
const put = async (x, z, yaw, y = .05) => page.evaluate(([w, yaw]) => { JAX.camHook = null; const P = JAX.player; P.pos.set(...w); P.vel.set(0, 0, 0); P.yaw = yaw + JAX.mart.yaw(); JAX.setCamYaw(P.yaw); }, [await W(x, y, z), yaw]);
const stat = () => page.evaluate(() => { const R = JAX.renderer.info.render, p = JAX.player.pos, M = JAX.mart.MART; return JSON.stringify({ calls: R.calls, tris: R.triangles, at: JAX.mart.toShop(p.x, p.y, p.z).map(v => +v.toFixed(2)), front: +M.fd.k.toFixed(2), tunnel: M.dr.k, ext: M.ext.visible, in: M.in, err: M.err, play: JAX.CPROG.n }); });
const shot = async n => { await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, await stat()); };
const L = -Math.PI / 2;
await put(-52, 33, Math.PI / 2); await page.waitForTimeout(3000); await shot('facade');
await put(-46.5, 34.8, Math.PI / 2); await page.waitForTimeout(2500); await page.keyboard.down('w'); for (let i = 0; i < 5; i++) await page.waitForTimeout(600); await page.keyboard.up('w'); await shot('walked_in');
await put(-26.5, 34.8, L); await page.waitForTimeout(2500); await shot('hero'); await put(-34, 34.8, L); await page.waitForTimeout(3000); await shot('look_out_shut'); await put(-38.4, 34.8, L); await page.waitForTimeout(3000); await shot('look_out_open'); await page.keyboard.down('w'); for (let i = 0; i < 6; i++) { await page.waitForTimeout(600); console.log('  out', await stat()); } await page.keyboard.up('w'); await shot('walked_out');
await browser.close(); srv.kill();
