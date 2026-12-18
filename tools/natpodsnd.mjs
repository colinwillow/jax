// POD SOUND on the real throw path: node tools/natpodsnd.mjs <outdir> [SB=nature] -- throwGrenade(p, v, plant) like the TPK slot, logs natSfx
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
page.on('pageerror', e => console.log('pageerror:', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))); page.on('console', m => { if (/nature/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
const SB = process.env.SB ? `sb=${process.env.SB}&` : '';
await page.goto(`http://localhost:${port}/index.html?${SB}go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.plantReady)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.touchscreen.tap(200, 400); await page.waitForTimeout(500);   /* a touch: the audio unlock, as on his phone */
console.log('audio', await page.evaluate(() => typeof AC !== 'undefined' ? 'AC global' : (window.JAX && JAX.AC ? JAX.AC.state : 'n/a')));
const r = await page.evaluate(() => { const P = JAX.player || null; return !!JAX.throwGrenade; }); console.log('throwGrenade on JAX', r);
await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { if (!window.__thrown) { window.__thrown = 1; const h = P.pos.clone(); h.y += 1.4; const v = new P.pos.constructor(Math.sin(P.yaw) * 7, 4, Math.cos(P.yaw) * 7); JAX.nature.throwPod(h, v); } }; setTimeout(res, 300); }));
for (let k = 0; k < 10; k++) { await page.waitForTimeout(800); console.log('t', k, JSON.stringify(await page.evaluate(() => ({ thrown: window.__thrown || 0, nades: JAX.grenades.length, plant: JAX.grenades.map(G => [!!G.plant, +(G.pt || 0).toFixed(2), G.m.position.toArray().map(v => +v.toFixed(1))]), log: JAX.nature.NAT.sfxLog || null, spots: JAX.nature.NAT.trees.length, live: !!JAX.nature.NAT.live })))); }
console.log('SFXLOG', JSON.stringify(await page.evaluate(() => JAX.nature.NAT.sfxLog || null)), 'spots', await page.evaluate(() => JAX.nature.NAT.trees.length), 'err', await page.evaluate(() => JAX.nature.NAT.err));
await browser.close(); srv.kill();
