// canopy tris per species, fixed seeds (before / after a canopy change): node tools/natcantris.mjs
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = process.cwd();
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.nature && JAX.nature.geo)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
console.log(JSON.stringify(await page.evaluate(() => { const o = {}; for (const sp of ['OAK', 'UMBRELLA', 'WILLOW', 'CYPRESS', 'BLOSSOM', 'PINE', 'BIRCH', 'BUSH']) { let t = 0, n = 0; for (let s = 1; s <= 20; s++) { const G = JAX.nature.geo(s * 7919, sp); t += (G.lf.index ? G.lf.index.count : G.lf.attributes.position.count) / 3; n += G.leaves.length; } o[sp] = [Math.round(t / 20), +(n / 20).toFixed(1)]; } return o; })));
await browser.close(); srv.kill();
