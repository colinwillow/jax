// 15 PODS IN ONE SPOT: node tools/natpods.mjs <outdir> (AREA=30: no per-area budget) -- draws / tris / frame ms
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
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { P.hp = 999; window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => res(window.__her), 400); }));
const AREA = +(process.env.AREA || 4); await page.evaluate(a => { JAX.nature.NATK.area = a; JAX.nature.NAT.level = 3; JAX.nature.NAT.steps = 0; }, AREA);
const p0 = await page.evaluate(h => { const c = JAX.nature.clear; for (let r = 8; r < 60; r += 2) for (let a = 0; a < 6.28; a += .3) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (c(x, z) && c(x + 4, z) && c(x - 4, z) && c(x, z + 4) && c(x, z - 4)) return [x, z]; } return [h.x + 10, h.z]; }, her);
await page.evaluate(([x, z]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(x + 14, 9, z + 14); cam.lookAt(x, 2, z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, p0);
const fms = () => page.evaluate(() => new Promise(r => { const t = []; let l = 0, n = 0; const f = now => { if (l) t.push(now - l); l = now; if (++n < 40) requestAnimationFrame(f); else { t.sort((a, b) => a - b); r(+t[t.length >> 1].toFixed(1)); } }; requestAnimationFrame(f); }));
const M = async n => { const m = await page.evaluate(() => { const R = JAX.renderer.info.render, N = JAX.nature; return { calls: R.calls, tris: R.triangles, spots: N.NAT.trees.length, live: N.NAT.trees.filter(T => !T.st).length, baked: N.NATK.n, budgeted: N.NATK.budgeted || 0 }; }); m.frameMs = await fms(); console.log('MEASURE', n, JSON.stringify(m)); };
await M('before');
for (let i = 0; i < 15; i++) { await page.evaluate(([x, z, i]) => { const a = i * 2.4, r = 1 + (i % 4); JAX.nature.pop(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); }, [p0[0], p0[1], i]); await page.waitForTimeout(700); }
await page.waitForTimeout(4000); await M('t+15s'); await shot('pods_15');
await page.waitForTimeout(20000); await M('t+35s'); await shot('pods_35');
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
