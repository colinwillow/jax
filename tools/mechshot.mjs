// XO MECH draws + frames (12p, XO MERGE): node tools/mechshot.mjs <outdir> [--rapier=DIR] -- per XO MERGE OFF / ON: the parked city mech's draws, then frames parked,
// boarded + standing, walking (W held) and wrecked, the same camera.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { for (const v of ['0', '1']) { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([v]) => { try { for (const [k, x] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0'], ['jax.xomerge', v]]) localStorage.setItem(k, x); } catch (e) {} }, [v]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.mech)).catch(() => false)) break; await W(1000); }
  await W(4000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const info = await page.evaluate(() => { const L = JAX.mech.XMECH.list; if (!L.length) JAX.mech.spawn(6); const M = JAX.mech.XMECH.list[0]; return { n: JAX.mech.XMECH.list.length, draws: JAX.mech.draws(), p: M.pos.toArray(), yaw: M.yaw }; });
  console.log('XO MERGE', v === '1' ? 'ON' : 'OFF', JSON.stringify(info)); console.log('  anal', JSON.stringify(await page.evaluate(() => JAX.mech.anal()))); if (process.argv.includes('--anal')) { await ctx.close(); continue; }
  const cam = () => page.evaluate(() => { const M = JAX.mech.XMECH.list[0]; JAX.camHook = (c, P) => { const p = M.pos, f = M.legYaw; c.position.set(p.x + Math.sin(f + .7) * 7.5, p.y + 3.4, p.z + Math.cos(f + .7) * 7.5); c.lookAt(p.x, p.y + 2, p.z); }; });
  await cam(); await W(2500); await page.screenshot({ path: path.join(out, `xo_${v}_park.png`) });
  await page.evaluate(() => JAX.mech.board()); await W(6000); await page.screenshot({ path: path.join(out, `xo_${v}_stand.png`) });
  await page.keyboard.down('KeyW'); await W(3000); await page.screenshot({ path: path.join(out, `xo_${v}_walk.png`) }); await page.keyboard.up('KeyW');
  console.log('  stat', JSON.stringify(await page.evaluate(() => ({ st: JAX.mech.XMECH.list[0].st, draws: JAX.mech.draws() }))));
  await page.evaluate(() => JAX.mech.hurt(9999)); await W(2500); await page.screenshot({ path: path.join(out, `xo_${v}_wreck.png`) });
  await ctx.close(); } }
catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
