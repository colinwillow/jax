// MIXED STYLES frames + cost (12n, ?sb=mixstyles): node tools/mixshot.mjs <outdir> [--rapier=DIR]
// (1) all six in one view (3 towers + 2 platforms + the carrier): draws / tris / GPU MB / frame ms INTACT, MID-COLLAPSE (two towers, a platform core, a
// carrier engine blown) and SETTLED; (2) ivy grown up a tower face, then the chunk under it blown off (the ivy rides it); (3) a real WALL RUN up a tower
// (keys W + Space) and a rocket blast in the face just above her mid-run (does she keep the face?); (4) the platform + the carrier intact / broken.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); mkdirSync(out, { recursive: true });
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200))); page.on('console', m => { if (/fracture/.test(m.text())) console.log(' ', m.text().slice(0, 200)); });
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls || '{}'); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    const F = window.__ft = []; let l = 0; const t = n => { requestAnimationFrame(t); if (l) F.push(n - l); l = n; }; requestAnimationFrame(t); }, [arg('ls') || '{}']);
  await page.goto(`http://localhost:${port}/index.html?sb=mixstyles&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(3000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const info = await page.evaluate(() => JAX.frx.houses.map(H => ({ n: H.name, x: H.x, z: H.z, lo: H.J.lo, hi: H.J.hi, nb: H.nb, ns: H.ns })));
  console.log('objects', JSON.stringify(info.map(o => [o.n, o.nb, o.ns])));
  if (arg('eval')) { console.log('EVAL', JSON.stringify(await page.evaluate(arg('eval')))); throw 'done'; }
  const shot = n => page.screenshot({ path: path.join(out, `mix_${n}.png`) });
  const cam = (p, l, fov = 60) => page.evaluate(([p, l, fov]) => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); P.hp = 999; c.position.set(...p); c.lookAt(...l); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }; }, [p, l, fov]);
  const stats = () => page.evaluate(() => { const F = JAX.frx, f = window.__ft.splice(0).sort((a, b) => a - b), seen = new Set(); let gb = 0;
    for (const H of F.houses) for (const m of [H.I.m, H.B.m, H.S.m]) for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a && !seen.has(a.array)) { seen.add(a.array); gb += a.array.byteLength; }
    let tb = 0; for (const H of F.houses) for (const P of [H.I.P, H.B.P, H.S.P]) tb += P.a.byteLength;
    return { draws: F.dpf, trisK: Math.round((F.tpf || 0) / 1000), frame: +F.fmsS.toFixed(0), p95: f.length ? +f[Math.floor(f.length * .95)].toFixed(0) : 0, phys: +F.msPhS.toFixed(2), bodies: F.bodies.filter(b => !b.rest).length, debris: F.debris.length - F.sinking,
      geoMB: +(gb / 1048576).toFixed(1), poseMB: +(tb / 1048576).toFixed(2), atlasMB: F.atlasMB, statics: F.chBoxes }; });
  const C = [0, -192]; const wide = [[C[0] + 4, 22, C[1] + 46], [C[0], 21, C[1] - 4], 68];
  await cam(...wide); await W(2500); await page.evaluate(() => window.__ft.splice(0)); await W(2000); console.log('ALL INTACT', JSON.stringify(await stats())); await shot('all_intact');
  await page.evaluate(o => { const [t0, t1, t2, p0, p1, c] = o; JAX.frxBlast(t0.x, 1.5, t0.z + 4.1, 2.8, 1.3); JAX.frxBlast(t2.x - 1, 1.5, t2.z + 4.1, 2.8, 1.3); JAX.frxBlast(p0.x, 10.6, p0.z, 2.2, 1.2); JAX.frxBlast(c.x - 1.5, 23.8, c.z - 5.2, 2.4, 1.2); }, info);
  await W(450); await shot('all_mid'); await page.evaluate(() => window.__ft.splice(0)); await W(1500); console.log('MID-COLLAPSE', JSON.stringify(await stats())); await W(6000); console.log('SETTLED', JSON.stringify(await stats())); await shot('all_after');
  // ivy
  await page.evaluate(() => JAX.frxReset()); await W(1500); const t1 = info[1];
  const iv = await page.evaluate(t => JAX.frxIvy(t.x, t.z + 8, { seed: 7, h: 14, n: 10 }), t1); console.log('ivy', JSON.stringify(iv));
  await cam([t1.x + 6, 7, t1.z + 19], [t1.x, 8, t1.z + 4], 58); await W(2000); await page.evaluate(() => { for (const H of JAX.frx.houses) if (H.ivy) H.ivy.t += 12; }); await W(1500); await shot('ivy_grown');   /* (headless runs slow with a clamped dt: the growth clock is moved on for the frame) */
  await page.evaluate(t => JAX.frxBlast(t.x, 5.5, t.z + 4.3, 2.2, 1.4), t1); await W(380); await shot('ivy_flying'); await W(4000); await shot('ivy_after');
  // the wall run: her at the tower's front, the camera behind her (no hook), W held + a jump
  await page.evaluate(() => JAX.frxReset()); await W(1500); const t0 = info[0];
  await page.evaluate(t => { JAX.camHook = null; const P = JAX.player; P.pos.set(t.x + .5, .05, t.z + 4 + 6.5); P.vel.set(0, 0, 0); P.yaw = Math.PI; JAX.frxCam(Math.PI); }, t0); await W(1200);
  await page.keyboard.down('KeyW'); await W(700); await page.keyboard.down('Space'); await W(120); await page.keyboard.up('Space');
  let run = null; for (let i = 0; i < 40; i++) { await W(60); run = await page.evaluate(() => { const P = JAX.player; return { wr: !!P.wr, y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2) }; }); if (run.wr && run.y > 3) break; }
  console.log('wall run', JSON.stringify(run)); await shot('wallrun');
  if (run && run.wr) { await page.evaluate(([t, y]) => JAX.frxBlast(t.x + .5, y + 2.2, t.z + 4.1, 2.3, 1.2), [t0, run.y]); await W(300); await shot('wallrun_hole');
    const after = []; for (let i = 0; i < 8; i++) { await W(100); after.push(await page.evaluate(() => { const P = JAX.player; return [!!P.wr, +P.pos.y.toFixed(1)]; })); } console.log('after the hole (wr, y) every .1 s', JSON.stringify(after)); }
  await page.keyboard.up('KeyW');
  // the platform + the carrier, close
  await page.evaluate(() => JAX.frxReset()); await W(1500); const p0 = info[3], cr = info[5];
  await cam([p0.x + 11, 15, p0.z + 13], [p0.x, 11.8, p0.z], 55); await W(2500); await shot('plat_intact');
  await page.evaluate(p => JAX.frxBlast(p.x, 10.6, p.z, 2.2, 1.2), p0); await W(700); await shot('plat_broken');
  await cam([cr.x + 16, 31, cr.z + 26], [cr.x + 1, 25.3, cr.z], 55); await W(2500); await shot('carrier_intact');
  await page.evaluate(c => { JAX.frxBlast(c.x - 1.5, 23.8, c.z - 5.2, 2.4, 1.2); JAX.frxBlast(c.x - 1.5, 23.8, c.z + 5.2, 2.4, 1.2); }, cr); await W(900); await shot('carrier_broken');
} catch (e) { if (e !== 'done') throw e; } finally { await browser.close(); srv.kill(); }
