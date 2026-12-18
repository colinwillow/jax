// FRACTURE pass 4 probe (?sb=fracture): node tools/frxpass4.mjs <outdir> [--root=<checkout>] [--tag=new] [--rapier=DIR]
// (1) COLOURS: the lot from the front, DAY then NIGHT; (2) SLIDE TACKLE: a sprint (W) + slide (C) into the first house's side wall: chunks / pieces;
// (3) FLOATING: two blasts take the first house's ground floor; 6 s later, how many RESTING bodies / debris pieces sit > .4 m above whatever is under them.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), TAG = arg('tag') || 'new'; mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls || '{}'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [arg('ls') || '{}']);
  await page.goto(`http://localhost:${port}/index.html?sb=fracture&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(3000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const C = [0, -192], cam = (p, l, fov = 62) => page.evaluate(([p, l, fov]) => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); P.hp = 999; c.position.set(...p); c.lookAt(...l); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }; }, [p, l, fov]);
  const time = m => page.evaluate(m => { try { JAX.TIME ? (JAX.TIME.mode = m) : null; } catch (e) {} }, m);
  const hasTime = await page.evaluate(() => !!JAX.TIME); if (!hasTime) console.log('(no JAX.TIME: the time is the sandbox default)');
  await cam([C[0] + 2, 7, C[1] + 26], [C[0], 4, C[1] - 6]);
  for (const m of ['DAY', 'NIGHT']) { await time(m); await W(4500); await page.screenshot({ path: path.join(out, `${TAG}_colours_${m.toLowerCase()}.png`) }); }
  const H0 = await page.evaluate(() => { const H = JAX.frx.houses[0], wl = H.J.parts.filter(q => q.k === 'wall'); return { x: H.x, z: H.z, xw: Math.max(...wl.map(q => q.hi[0])), zf: Math.max(...wl.map(q => q.hi[2])), name: H.name }; });
  // (2) the slide tackle into the side wall (+x), from 7 m out
  const cnt = () => page.evaluate(() => { const H = JAX.frx.houses[0]; let n = 0; for (let k = 0; k < H.nb; k++) if (H.bSt[k] !== 0) n++; return { broken: n, debris: JAX.frx.debris.length - JAX.frx.sinking }; });
  await page.evaluate(h => { JAX.camHook = null; const P = JAX.player; P.pos.set(h.x + h.xw + 7, .05, h.z + .8); P.vel.set(0, 0, 0); P.yaw = -Math.PI / 2; JAX.frxCam(-Math.PI / 2); }, H0); await W(1200);
  const c0 = await cnt(); await page.keyboard.down('KeyW'); await W(620); await page.keyboard.down('KeyC'); await W(120); await page.keyboard.up('KeyC'); await W(450); await page.screenshot({ path: path.join(out, `${TAG}_slide.png`) }); await page.keyboard.up('KeyW'); await W(600);
  const c1 = await cnt(); console.log(`${TAG} SLIDE into ${H0.name}'s side wall: chunks broken ${c0.broken} -> ${c1.broken}, pieces ${c0.debris} -> ${c1.debris}`);
  // (3) floating: the ground floor out
  await page.evaluate(() => JAX.frxReset()); await W(1500); await time('DAY');
  await cam([H0.x + 9, 4, H0.z + H0.zf + 12], [H0.x, 3, H0.z]); await W(1000);
  await page.evaluate(h => { JAX.frxBlast(h.x - 1.5, 1.2, h.z + h.zf - .4, 2.8, 1.3); JAX.frxBlast(h.x + 1.8, 1.2, h.z + h.zf - .4, 2.8, 1.3); JAX.frxBlast(h.x, 1.2, h.z - h.zf + .4, 2.8, 1.3); }, H0);
  await W(500); await page.screenshot({ path: path.join(out, `${TAG}_collapse_mid.png`) }); await W(6000); await page.screenshot({ path: path.join(out, `${TAG}_collapse_after.png`) });
  const fl = await page.evaluate(() => { const F = JAX.frx; let bodies = 0, bAir = 0, deb = 0, dAir = 0; const fA = typeof JAX.frxFloorAt === 'function' ? JAX.frxFloorAt : null;
    for (const B of F.bodies) { if (!B.rest) continue; bodies++; const lo = B.wlo || null; if (lo && fA && lo.y - fA(B.p.x, B.p.z, lo.y + .3) > .4) bAir++; }
    for (const D of F.debris) { if (!D.rest || D.sink) continue; deb++; if (fA && D.p.y - D.h[1] - fA(D.p.x, D.p.z, D.p.y) > .4) dAir++; }
    const H = F.houses[0]; let hang = 0; H.J.big.forEach((b, k) => { if (H.bSt[k] === 0 && b.c[1] > 4) hang++; }); return { restingBodies: bodies, bodiesInAir: fA ? bAir : 'n/a', restingDebris: deb, debrisInAir: fA ? dAir : 'n/a', chunksStandingAbove4m: hang }; });
  console.log(`${TAG} COLLAPSE (ground floor blown, +6.5 s): ${JSON.stringify(fl)}`);
} finally { await browser.close(); srv.kill(); }
