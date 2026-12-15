// FILTER MENUS / LOADER frames (index.html CRTOV + 05zh): node tools/fltmenushot.mjs <outdir> <ON|OFF> [MODE]
// A fresh boot with FILTER = MODE (default TOON+CRT) saved: the LOADER early, then the title / select screen, overlay ON or OFF.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const ov = process.argv[3] || 'ON', mode = process.argv[4] || 'TOON+CRT';
const port = 9800 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([m, o, c]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', m);
  localStorage.setItem('jax.fltmenus', o === 'ON' ? '1' : '0'); localStorage.setItem('jax.fltloader', o === 'ON' ? '1' : '0'); localStorage.setItem('jax.loadtap', '0'); localStorage.setItem('jax.fltcurve', c); } catch (e) {} }, [mode, ov, process.env.CURVE === '0' ? '0' : '1']);
const tag = `${mode.replace('+', '').toLowerCase()}_ov${ov.toLowerCase()}${process.env.CURVE === '0' ? '_flat' : ''}`;
await page.goto(`http://localhost:${port}/index.html?x=${Date.now()}`);
await page.waitForTimeout(2500); await page.screenshot({ path: path.join(out, `loader_${tag}.png`) }); console.log('loader', await page.evaluate(() => window.CRTOV && window.CRTOV.on));
const tmo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('tmo'), ms))]);
for (let w = 0, t0 = Date.now(); w < 900; w++) { const ok = await tmo(page.evaluate(() => !!(window.JAX && JAX.sess && JAX.sess.sel() && !document.getElementById('load'))).catch(() => false), 20000);
  if (ok === true) break; if (w % 30 === 0) console.log('wait', w); await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000); await page.screenshot({ path: path.join(out, `select_${tag}.png`) }); console.log('select', await page.evaluate(() => ({ ov: window.CRTOV && window.CRTOV.on, ovl: JAX.KL.flt.ovl, mode: JAX.KL.flt.mode })));
await browser.close(); srv.kill();
