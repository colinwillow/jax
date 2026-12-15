// MEMORY BISECT (Dec 14, his crashes within a minute on 2036 / 2037): node tools/bisectmem.mjs <root dir> [label] [--secs=30]
// The cityperf route (12 m/s skate + a fight beat every 2.5 s), headless iPhone-13 (LOW), on ANY build's checkout (git worktree): programs, GPU texture MB
// (12f JAX.mem where the build has it), textures, geometries at the loader's fade and SECS s into play. One JSON line.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(process.argv[2]), label = process.argv[3] || path.basename(root), SECS = +((process.argv.find(a => a.startsWith('--secs=')) || '--secs=30').slice(7));
const port = 8600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }), W = ms => new Promise(r => setTimeout(r, ms));
await W(800); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const snap = p => p.evaluate(() => { const J = window.JAX, R = J.renderer; let mb = null, top = null; try { const M = J.mem(6); mb = M.mb; top = M.top; } catch (e) {} return { progs: R.info.programs.length, texMB: mb, tex: R.info.memory.textures, geo: R.info.memory.geometries, top }; });
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 120)));
  const LS = JSON.parse((process.argv.find(a => a.startsWith('--ls=')) || '--ls={}').slice(5)); await page.addInitScript((LS) => { try { for (const [k, v] of [...Object.entries(LS), ['jax.bots', '3'], ['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0']]) localStorage.setItem(k, v); } catch (e) {} }, LS);
  const Q = (process.argv.find(a => a.startsWith('--q=')) || '--q=go=1').slice(4); await page.goto(`http://localhost:${port}/?${Q}&noacct&x=${Date.now()}`); await page.waitForFunction(() => window.JAX && window.JAX.PLOAD && window.JAX.PLOAD.ms > 0, null, { timeout: 600000 }); await W(1500);
  const a = await snap(page);
  await page.evaluate(() => { const J = window.JAX, P = J.player, s = P.pos.clone(); let t = 0, beat = 0;
    setInterval(() => { t += .6; P.pos.x = s.x + Math.sin(t / 60) * 40; P.pos.z = s.z - t; if (P.vel) P.vel.set(0, Math.min(0, P.vel.y), 0); P.yaw = Math.PI; }, 50);
    setInterval(() => { beat++; const p = P.pos, k = beat; try { const x = p.x + Math.sin(k) * 8, z = p.z - Math.abs(Math.cos(k)) * 8 - 6; if (k % 3 === 0) J.spawnFlyer(x, z); else if (J.spawnKasa && k % 3 === 1) J.spawnKasa(x, z); } catch (e) {}
      try { J.boom(p.x + 4, p.y + .5, p.z - 6); } catch (e) {} try { if (k % 2 === 0) { const g = J.golems.filter(G => G.alive && G.pos.distanceTo(p) < 25)[0]; if (g) J.hurtGolem(g, 999, new p.constructor(0, 0, 1)); } } catch (e) {} }, 2500); });
  const at = {}; for (let t = 30; t <= SECS; t += 30) { await W(30000); at['t' + t] = await snap(page); delete at['t' + t].top; } const b = await snap(page);
  console.log(JSON.stringify({ label, load: { progs: a.progs, texMB: a.texMB, tex: a.tex, geo: a.geo }, ...at, top: b.top, hb: await page.evaluate(() => window.JAX.HBUD ? { deg: JAX.HBUD.deg, trips: JAX.HBUD.trips, last: JAX.HBUD.last, kept: JAX.PKEEP && JAX.PKEEP.kept, rel: JAX.PKEEP && JAX.PKEEP.rel } : null), errs: errs.slice(0, 2) }));
} finally { await browser.close(); srv.kill(); }
