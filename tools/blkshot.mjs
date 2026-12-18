// BLOCK + FRACTURE house frames (12n house_mix in ?sb=mixstyles): node tools/blkshot.mjs <outdir> [--rapier=DIR]
// (1) intact; (2) a rocket-size blast into the ground storey (blocks + chunks); (3) the ground storey's walls taken out (frxKillBand): does the block
// slab come down, and the fractured storey on it? (4) melee x4 + a slam at the block foundation. Counts: slab cells, top-storey chunks standing.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/index.html?sb=mixstyles&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(3000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const H0 = await page.evaluate(() => { const i = JAX.frx.houses.findIndex(H => H.name === 'house_mix'), H = JAX.frx.houses[i]; return { i, x: H.x, z: H.z, cells: H.blk ? H.blk.keys.length : 0 }; }); console.log('house_mix', JSON.stringify(H0));
  const st = () => page.evaluate(i => { const H = JAX.frx.houses[i]; let slab = 0, found = 0; for (const K of H.blk.keys) { const c = JAX.cells ? JAX.cells.get(K) : null; } const top = H.J.big.filter((b, k) => b.c[1] > 5.2 && b.c[1] < 8 && H.J.parts[b.p].k === 'wall' && H.bSt[k] === 0).length;
    const n = H.blk.keys.filter(K => JAX.cells.has(K)).length; const bandA = H.blk.band.filter(([K]) => { const c = JAX.cells.get(K); return c && c.anchored; }).length, band = H.blk.band.filter(([K]) => JAX.cells.has(K)).length; return { lvFail: H.lvFail, unanch: JAX.frx.n.unanch || 0, band, bandAnchored: bandA, cellsLeft: n, topStoreyWallChunks: top, bodies: JAX.frx.bodies.filter(b => !b.rest).length, debris: JAX.frx.debris.length - JAX.frx.sinking }; }, H0.i);
  const cam = (p, l) => page.evaluate(([p, l]) => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); P.hp = 999; c.position.set(...p); c.lookAt(...l); }; }, [p, l]);
  const x = H0.x, z = H0.z; await page.evaluate(([x, z]) => { JAX.player.pos.set(x + 6, .05, z + 9); }, [x, z]);
  await cam([x + 7, 4.5, z + 15], [x - .5, 4, z]); await W(2500); await page.screenshot({ path: path.join(out, 'blk_intact.png') }); console.log('intact', JSON.stringify(await st()));
  await page.evaluate(([x, z]) => JAX.frxBlast(x - 2.4, 2.0, z + 3.6, 2.3, 1), [x, z]); await W(60); console.log('60 ms after the rocket', JSON.stringify(await st())); await W(290); await page.screenshot({ path: path.join(out, 'blk_rocket_mid.png') }); await W(3000); await page.screenshot({ path: path.join(out, 'blk_rocket_after.png') }); console.log('after a rocket', JSON.stringify(await st()));
  const k = await page.evaluate(i => JAX.frxKillBand(i, 1.05, 3.95, null), H0.i); await W(400); await page.screenshot({ path: path.join(out, 'blk_floor_gone_mid.png') }); await W(5000); await page.screenshot({ path: path.join(out, 'blk_floor_gone_after.png') });
  console.log(`ground storey walls gone (${k} chunks):`, JSON.stringify(await st()));
  await page.evaluate(() => JAX.frxReset()); await W(2000); console.log('after RESET', JSON.stringify(await st()));
  await page.evaluate(([x, z]) => { JAX.camHook = null; const P = JAX.player; P.pos.set(x + 1.5, .05, z + 6.4); P.vel.set(0, 0, 0); P.yaw = Math.PI; JAX.frxCam(Math.PI); }, [x, z]); await W(1200);
  for (let q = 0; q < 4; q++) { await page.keyboard.down('KeyF'); await W(90); await page.keyboard.up('KeyF'); await W(420); } await page.keyboard.press('Space'); await W(300); await page.keyboard.press('Space'); await W(350); await page.keyboard.down('KeyV'); await W(120); await page.keyboard.up('KeyV'); await W(1200);
  await page.screenshot({ path: path.join(out, 'blk_melee_slam.png') }); console.log('melee x4 + slam at the foundation', JSON.stringify(await st()));
} finally { await browser.close(); srv.kill(); }
