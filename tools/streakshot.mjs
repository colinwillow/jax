// RAIN STREAKS frames (12p, 2196): node tools/streakshot.mjs <outdir>
// The fracture sandbox, weather RAIN, her soaked (WET.k = 1): close-ups with RAIN STREAKS off vs on (front + side + a second later, the rivulets moved down).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1'], ['jax.weather', 'RAIN'], ['jax.puddles', 'MANY']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/index.html?sb=fracture&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.WET)).catch(() => false)) break; await W(1000); }
  await W(4000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  // a spot out in the open: walk out until a puddle is in the list
  const spot = await page.evaluate(() => new Promise(res => { let n = 0; const P = JAX.player; const tryAt = () => { const L = JAX.WET.list; if (L.length || n > 40) { res({ L: L.slice(0, 3), n, P: P.pos.toArray() }); return; } n++; P.pos.x += 3; setTimeout(tryAt, 250); }; tryAt(); }));
  console.log('puddles', JSON.stringify(spot));
  const q = spot.L[0]; if (!q) throw new Error('no puddle found');
  const hero = on => page.evaluate(([q, on]) => { JAX.WET.on = on; JAX.camHook = (cam, P) => { P.pos.set(q.x - 2.2, q.y + .02, q.z - 1.6); P.vel.set(0, 0, 0); P.yaw = .6; cam.position.set(P.pos.x + 1.6, P.pos.y + 2.1, P.pos.z + 2.0); cam.lookAt(P.pos.x, P.pos.y + 1.2, P.pos.z); }; }, [q, on]);
  if (process.argv.find(a => a.startsWith('--eval='))) { console.log('EVAL', JSON.stringify(await page.evaluate(process.argv.find(a => a.startsWith('--eval=')).slice(7)))); throw 'done'; }
  const near = (on, yaw, d = 1.25, y = 1.25) => page.evaluate(([q, on, yaw, d, y]) => { JAX.WET.streak = on; JAX.camHook = (cam, P) => { JAX.WET.k = 1; if (window.__dbg) JAX.WET.U.uStreak.value = 2; P.pos.set(q.x - 2.2, q.y + .02, q.z - 1.6); P.vel.set(0, 0, 0); P.yaw = .6; cam.position.set(P.pos.x + Math.sin(.6 + yaw) * d, P.pos.y + y + .25, P.pos.z + Math.cos(.6 + yaw) * d); cam.lookAt(P.pos.x, P.pos.y + y, P.pos.z); }; }, [q, on, yaw, d, y]);
  if (process.argv.includes('--dbg')) await page.evaluate(() => { window.__dbg = 1; });
  await near(false, 0); await W(9000); await page.screenshot({ path: path.join(out, 'streak_front_off.png') });
  await near(true, 0); await W(2500); await page.screenshot({ path: path.join(out, 'streak_front_on.png') }); await W(700); await page.screenshot({ path: path.join(out, 'streak_front_on2.png') });
  await near(true, 1.4); await W(2500); await page.screenshot({ path: path.join(out, 'streak_side_on.png') });
  await near(true, .3, 2.6, 1.0); await W(2500); await page.screenshot({ path: path.join(out, 'streak_wide_on.png') });
  console.log('wet', await page.evaluate(() => [JAX.WET.U.uWet.value, JAX.WET.U.uStreak.value, +JAX.WET.U.uWetT.value.toFixed(1)]));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
