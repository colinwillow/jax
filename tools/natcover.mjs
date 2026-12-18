// COVERAGE: node tools/natcover.mjs <outdir> -- green a whole block (a 5x5 grid of spots), measure draws / tris / frame ms (BAKE=0: every spot keeps its own draws)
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
await page.addInitScript((BK) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.natbake', BK); } catch (e) {} }, process.env.BAKE === '0' ? '0' : '1');
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { P.hp = 999; window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => res(window.__her), 400); }));
await page.evaluate(() => { const N = JAX.nature.NAT; N.grow = 2; N.slow = .5; N.radius = 7; N.steps = 0; N.level = 3; });
const G = await page.evaluate(h => { const out = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = h.x + a * 9, z = h.z + b * 9; if (JAX.nature.clear(x, z)) { JAX.nature.plant(x, z); out.push([x, z]); } } return out; }, her);
console.log('spots', G.length, 'bake', await page.evaluate(() => JAX.nature.NATK.on));
const fms = () => page.evaluate(() => new Promise(r => { const t = []; let l = 0, n = 0; const f = now => { if (l) t.push(now - l); l = now; if (++n < 40) requestAnimationFrame(f); else { t.sort((a, b) => a - b); r(+t[t.length >> 1].toFixed(1)); } }; requestAnimationFrame(f); }));
await page.evaluate(h => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(h.x + 30, 26, h.z + 30); cam.lookAt(h.x, 0, h.z); cam.fov = 60; cam.updateProjectionMatrix(); }; }, her);
for (let w = 0; w < 240; w++) { const st = await page.evaluate(() => ({ t: Math.min(...JAX.nature.NAT.trees.map(T => T.t)), n: JAX.nature.NATK.n })); if (st.t > 14 && (st.n >= G.length - 3 || !(await page.evaluate(() => JAX.nature.NATK.on)))) break; await page.waitForTimeout(500); }
await page.waitForTimeout(2500); await shot('cover_over');
console.log('MEASURE', JSON.stringify({ ...(await page.evaluate(() => { const R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, baked: JAX.nature.NATK.n, spots: JAX.nature.NAT.trees.length, progs: JAX.renderer.info.programs.length }; })), frameMs: await fms() }));
await page.evaluate(h => { JAX.camHook = (cam, P) => { cam.position.set(h.x + 8, 3.5, h.z + 12); cam.lookAt(h.x, 2.5, h.z); cam.fov = 62; cam.updateProjectionMatrix(); }; }, her); await page.waitForTimeout(1500); await shot('cover_ground');
console.log('MEASURE_GROUND', JSON.stringify({ ...(await page.evaluate(() => { const R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles }; })), frameMs: await fms() }));
console.log('err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
