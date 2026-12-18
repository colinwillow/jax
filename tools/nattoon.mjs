// CANOPY SHADE before / after at his TUNNELS spot: node tools/nattoon.mjs <outdir> <DAY|NIGHT>
// pins her at (0,0,-69.4), pops plant pods ahead (trees grow), waits them settled + baked, then shoots TOON and FACETED from the same camera, with draws / tris.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const tod = process.argv[3] || 'DAY';
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(t => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.time2', t); } catch (e) {} }, tod);
await page.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.pop)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const her = await page.evaluate(() => new Promise(res => { let n = 0; JAX.camHook = (cam, P) => { P.hp = 999; if (n++ < 20) { P.pos.set(0, 0, -69.4); P.vel.set(0, 0, 0); P.yaw = 0; } window.__her = { x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw }; }; setTimeout(() => res(window.__her), 900); }));
const s = Math.sin(her.yaw), c = Math.cos(her.yaw);
await page.evaluate(() => { const N = JAX.nature.NAT; N.slow = .35; });   /* a quick grow for the test only */
for (const [f, l] of [[6, 0], [11, -3.5], [9, 4]]) { await page.evaluate(([x, y, z]) => JAX.nature.pop(x, y, z), [her.x + s * f + c * l, her.y, her.z + c * f - s * l]); await page.waitForTimeout(1500); }
await page.evaluate(([h, s, c]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(h.x - s * 9, h.y + 4.5, h.z - c * 9); cam.lookAt(h.x + s * 9, h.y + 4.2, h.z + c * 9); cam.fov = 64; cam.updateProjectionMatrix(); }; }, [her, s, c]);
await page.waitForTimeout(+(process.env.WAIT || 60000));
const stat = () => page.evaluate(() => { const R = JAX.renderer.info.render, N = JAX.nature.NAT; let lf = 0; try { for (const k in JAX.nature.NATK ? JAX.nature.NATK.B : {}) { const B = JAX.nature.NATK.B[k]; if (B.kind === 'lf' && B.mesh) lf += B.mesh.geometry.attributes.position.count / 3; } } catch (e) {} for (const T of N.trees) T.tree && T.tree.traverse(o => { if (o.isMesh && o.material.fragmentShader && o.material.fragmentShader.includes('vWN')) lf += o.geometry.attributes.position.count / 3; }); return { calls: R.calls, tris: R.triangles, canopyTris: lf, trees: N.trees.length, baked: JAX.nature.NATK ? JAX.nature.NATK.n : null }; });
for (const v of (process.env.ORDER || '1,0').split(',').map(Number)) { await page.evaluate(v => JAX.nature.toon && JAX.nature.toon(v), v); await page.waitForTimeout(1200); const n = `${tod.toLowerCase()}_${v ? 'toon' : 'faceted'}`; await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); }
await browser.close(); srv.kill(); console.log('end');
