// OCTO SHADER CHECK (the b2273-2274 iPhone crash fix): node tools/octocheck.mjs <out.png> [--root=DIR] [--rapier=DIR] -- play, an octo 12 m ahead (perf SPAWN OCTO HERE),
// tentacles 0 + 4 set to HOLD (the glow), shader errors / context events from the console, a frame.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || 'octo.png');
const port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const msgs = []; page.on('pageerror', e => msgs.push('pageerror ' + e.message.slice(0, 200))); page.on('console', m => { const t = m.text(); if (/Shader Error|ERROR:|octo|context|VALIDATE_STATUS|Program Info/i.test(t)) msgs.push(t.slice(0, 300)); });
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.octo)).catch(() => false)) break; await W(1000); }
  await W(3000); await page.evaluate(() => { JAX.player.yaw = Math.PI; JAX.octo.here(); });
  let n = 0; for (let i = 0; i < 30 && !n; i++) { await W(1000); n = await page.evaluate(() => JAX.octo.list().length); }
  const info = await page.evaluate(() => { const K = JAX.octo.list().slice(-1)[0]; if (!K) return null; K.octo.uHold.value[0] = 1; K.octo.uHold.value[4] = .8; const p = K.root.position; const P = JAX.player;
    JAX.camHook = (c) => { c.position.set(p.x + 4.5, p.y + 3.2, p.z + 6); c.lookAt(p.x, p.y + 1.4, p.z); }; return { n: JAX.octo.list().length, p: p.toArray().map(v => +v.toFixed(1)), progs: JAX.renderer.info.programs.filter(q => /octg/.test(q.cacheKey)).length }; });
  await W(2500); const hold = await page.evaluate(() => { const K = JAX.octo.list().slice(-1)[0]; K.octo.uHold.value[0] = 1; K.octo.uHold.value[4] = .8; return JAX.renderer.info.programs.filter(q => /octg/.test(q.cacheKey)).map(q => q.cacheKey.slice(-14)); });
  await page.screenshot({ path: out }); console.log('octo', JSON.stringify(info), 'octo programs', JSON.stringify(hold)); console.log('messages', JSON.stringify(msgs.slice(0, 10)));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
