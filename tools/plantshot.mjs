// PLANT BOMB -> IVY frames (12m natPop -> 12n frxIvy): node tools/plantshot.mjs <outdir> [--sb=fracture|mixstyles] [--rapier=DIR] [--ls=JSON]
// Throws a REAL plant pod (JAX.nature.throwPod, the grenade path) at the front of the first object, waits for the pod to pop, then: did ivy grow (leaf count),
// frames of the face just after the pop, grown, and after a blast takes the chunk under it (the ivy rides the chunk).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.'); mkdirSync(out, { recursive: true });
const SB = arg('sb') || 'fracture', IDX = +(arg('i') || 0);
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls || '{}'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [arg('ls') || '{}']);
  await page.goto(`http://localhost:${port}/index.html?sb=${SB}&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(2500); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const info = await page.evaluate(() => JAX.frx.houses.map(H => ({ n: H.name, x: H.x, z: H.z, lo: H.J.lo, hi: H.J.hi })));
  if (arg('eval')) { console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval')))); throw 'done'; }
  const H = info[IDX], fz = H.z + H.hi[2], cx = H.x + (H.lo[0] + H.hi[0]) / 2, ht = H.hi[1];
  console.log('target', H.n, 'front z', fz.toFixed(1), 'height', ht.toFixed(1), 'nature api', await page.evaluate(() => !!(JAX.nature && JAX.nature.throwPod)));
  const shot = n => page.screenshot({ path: path.join(out, `plant_${SB}_${n}.png`) });
  const cam = (p, l, fov = 60) => page.evaluate(([p, l, fov]) => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); P.hp = 999; c.position.set(...p); c.lookAt(...l); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }; }, [p, l, fov]);
  const view = [[cx + 5, Math.min(ht * .45, 9) + 1.5, fz + Math.min(19, Math.max(12, ht * .9))], [cx, Math.min(ht * .45, 9) + (ht > 20 ? 4 : 0), fz], 58];
  await page.evaluate(([x, z]) => { const P = JAX.player; P.pos.set(x, .05, z); P.vel.set(0, 0, 0); P.yaw = Math.PI; }, [cx + 1, fz + 7]);
  await cam(...view); await W(1500); await shot('0_before');
  const ivy0 = await page.evaluate(() => JAX.frx.houses.reduce((s, H) => s + (H.ivy ? H.ivy.n : 0), 0));
  /* her throw: from hand height 7 m out, a lob that lands ~1.5 m short of the face */
  await page.evaluate(([x, z]) => JAX.nature.throwPod([x, 1.5, z], [0, 3.2, -4.2]), [cx + .5, fz + 7]);
  let ivy1 = ivy0; for (let i = 0; i < 40 && ivy1 === ivy0; i++) { await W(500); ivy1 = await page.evaluate(() => JAX.frx.houses.reduce((s, H) => s + (H.ivy ? H.ivy.n : 0), 0)); }
  console.log('IVY leaves before', ivy0, 'after the pod', ivy1, ivy1 > ivy0 ? 'OK: the pod planted ivy' : 'FAIL: no ivy');
  await W(600); await shot('1_pop'); await page.evaluate(() => { for (const H of JAX.frx.houses) if (H.ivy) H.ivy.t += 4; }); await W(1200); await shot('2_growing');
  await page.evaluate(() => { for (const H of JAX.frx.houses) if (H.ivy) H.ivy.t += 14; }); await W(1500); await shot('3_grown');   /* (headless runs slow with a clamped dt: the growth clock is moved on for the frame) */
  await page.evaluate(([x, z, y]) => JAX.frxBlast(x, y, z + .3, 2.2, 1.4), [cx, fz, Math.min(ht * .35, 4.5)]); await W(400); await shot('4_flying'); await W(4000); await shot('5_after');
} catch (e) { if (e !== 'done') console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
