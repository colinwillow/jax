// GUTTER PUDDLES frames (12p, 2204): node tools/guttershot.mjs <outdir> [--q=go=1]
// The story city, weather RAIN: how many gutter points the road meshes gave (and the ms to read them), the puddles placed round her (open / gutter),
// then low frames along the kerb at the nearest gutter puddle: puddles OFF vs ON, and her running through it (splash).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1'], ['jax.weather', 'RAIN']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/index.html?${arg('q') || 'go=1'}&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.WET)).catch(() => false)) break; await W(1000); }
  await W(5000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  if (arg('eval')) { console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval')))); throw 'done'; }
  /* walk her along until a gutter puddle is placed round her */
  const r = await page.evaluate(() => new Promise(res => { let n = 0; const P = JAX.player; const go = () => { const L = JAX.WET.list, g = L.filter(q => q.gut); if (g.length || n > 60) { res({ n, P: P.pos.toArray().map(v => +v.toFixed(1)), open: L.length - g.length, gut: g.length, g: g.slice(0, 2), GUT: { n: JAX.GUT.n, ms: +JAX.GUT.ms.toFixed(1) } }); return; } n++; P.pos.x += 4; setTimeout(go, 300); }; go(); }));
  console.log('placed', JSON.stringify(r)); const q = r.g[0]; if (!q) throw new Error('no gutter puddle');
  const cam = (on, side = 1) => page.evaluate(([q, on, side]) => { JAX.WET.pud = on ? 'FEW' : 'OFF'; JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); JAX.wx.wet = 1; if (!window.__run) { P.pos.set(q.x + q.nx * 4 + q.tx * 3, q.y + .05, q.z + q.nz * 4 + q.tz * 3); }
      c.position.set(q.x + q.tx * 4.2 * side + q.nx * 1.6, q.y + 1.15, q.z + q.tz * 4.2 * side + q.nz * 1.6); c.lookAt(q.x - q.tx * .6 * side, q.y, q.z - q.tz * .6 * side); }; }, [q, on, side]);
  await cam(false); await W(3000); await page.screenshot({ path: path.join(out, 'gutter_off.png') });
  await cam(true); await W(3500); await page.screenshot({ path: path.join(out, 'gutter_on.png') });
  await cam(true, -1); await W(2500); await page.screenshot({ path: path.join(out, 'gutter_on_back.png') });
  const wide = await page.evaluate(q => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); JAX.wx.wet = 1; c.position.set(q.x + q.nx * 6 + q.tx * 9, q.y + 3.2, q.z + q.nz * 6 + q.tz * 9); c.lookAt(q.x - q.tx * 2, q.y, q.z - q.tz * 2); }; return 1; }, q); await W(3000); await page.screenshot({ path: path.join(out, 'gutter_wide.png') });
  console.log('wet', await page.evaluate(() => +JAX.wx.wet.toFixed(2)), 'fill', await page.evaluate(() => [JAX.WET.list.length, JAX.WET.list.filter(q => q.gut).length]));
} catch (e) { if (e !== 'done') console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
