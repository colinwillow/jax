// FRACTURE pass 3 bug probe (?sb=mixstyles): node tools/frxbugs3.mjs <outdir> [--root=<checkout>] [--tag=new] [--rapier=DIR]
// (1) MELEE: her at tower 0's face, F x4 (real key presses): chunks broken / pieces flying; then a SLAM (Space, Space, V in the air) beside the face;
// (2) WINDOWS: a grenade-size blast (explode R 2.3) 1.2 m off a shell face: how many glass chunks within 4 m still stand; (3) STRUCTURE: tower 2's ground floor
// blasted on three sides, the +x face left (9 blasts at 1.6 m): chunks standing above 12 m, now vs 4 s later. A frame for each.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), TAG = arg('tag') || 'new'; mkdirSync(out, { recursive: true });
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/index.html?sb=mixstyles&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && !JAX.frx.warmF && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(3000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const T = await page.evaluate(() => JAX.frx.houses.slice(0, 3).map(H => ({ x: H.x, z: H.z })));
  const standing = i => page.evaluate(i => { const H = JAX.frx.houses[i]; let n = 0; for (let k = 0; k < H.nb; k++) if (H.bSt[k] === 0 || (H.bSt[k] === 1 && H.bLeft[k] > 0)) n++; return { standing: n, of: H.nb, debris: JAX.frx.debris.length, bodies: JAX.frx.bodies.length }; }, i);
  // (1) melee: her a step from tower 0's front face, facing it, the camera off her shoulder
  const t0 = T[0]; await page.evaluate(t => { JAX.camHook = null; const P = JAX.player; P.pos.set(t.x + .4, .05, t.z + 4 + .9); P.vel.set(0, 0, 0); P.yaw = Math.PI; JAX.frxCam(Math.PI); }, t0); await W(1200);
  const m0 = await standing(0); for (let k = 0; k < 4; k++) { await page.keyboard.down('KeyF'); await W(90); await page.keyboard.up('KeyF'); await W(450); }
  await W(200); await page.screenshot({ path: path.join(out, `${TAG}_melee.png`) }); const m1 = await standing(0);
  const mf = await page.evaluate(() => ({ fell: (() => { const H = JAX.frx.houses[0], o = {}; H.J.big.forEach((b, k) => { if (H.bSt[k] !== 0) { const n = H.J.parts[b.p].k + (b.c[1] > 12 ? '_hi' : '_lo'); o[n] = (o[n] || 0) + 1; } }); return o; })(), lvFail: JAX.frx.houses[0].lvFail, above12: JAX.frx.houses[0].J.big.filter((b, k) => b.c[1] > 12 && JAX.frx.houses[0].bSt[k] === 0).length, impacts: JAX.frx.n.impacts })); console.log(`${TAG} MELEE x4: chunks standing ${m0.standing} -> ${m1.standing}, debris ${m0.debris} -> ${m1.debris}`, JSON.stringify(mf));
  await page.evaluate(t => { const P = JAX.player; P.pos.set(t.x + 2.2, .05, t.z + 4 + 1.4); P.vel.set(0, 0, 0); }, t0); await W(500);
  const s0 = await standing(0); await page.keyboard.press('Space'); await W(300); await page.keyboard.press('Space'); await W(350); await page.keyboard.down('KeyV'); await W(120); await page.keyboard.up('KeyV'); await W(1400);
  await page.screenshot({ path: path.join(out, `${TAG}_slam.png`) }); const s1 = await standing(0); console.log(`${TAG} SLAM: chunks standing ${s0.standing} -> ${s1.standing}, debris ${s0.debris} -> ${s1.debris}`);
  // (2) windows: tower 1's front face at 14 m
  const t1 = T[1]; await page.evaluate(() => JAX.frxReset()); await W(1500);
  const glass = (i, p, r) => page.evaluate(([i, p, r]) => { const H = JAX.frx.houses[i]; let n = 0, all = 0; H.J.big.forEach((b, k) => { if (H.J.parts[b.p].k !== 'glass') return; const d = Math.hypot(H.x + b.c[0] - p.x, b.c[1] - p.y, H.z + b.c[2] - p.z); if (d > r) return; all++; if (H.bSt[k] === 0 || (H.bSt[k] === 1 && H.bLeft[k] > 0)) n++; }); return { glassInReach: all, stillStanding: n }; }, [i, p, r]);
  const gp = { x: t1.x + .2, y: 14.2, z: t1.z + 4 + 3.0 };
  await page.evaluate(g => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); c.position.set(g.x + 4, g.y + 1.5, g.z + 7); c.lookAt(g.x, g.y, g.z - 1.2); }; JAX.frxBlast(g.x, g.y, g.z, 2.3, 1); }, gp); await W(1600);
  console.log(`${TAG} WINDOWS: grenade 3 m off the face: ${JSON.stringify(await glass(1, gp, 3.6))} (glass within 3.6 m)`); await page.screenshot({ path: path.join(out, `${TAG}_windows.png`) });
  // (3) structure: tower 2's ground floor all round
  const t2 = T[2]; const above = i => page.evaluate(i => { const H = JAX.frx.houses[i]; let n = 0; H.J.big.forEach((b, k) => { if (b.c[1] > 12 && H.bSt[k] === 0) n++; }); return n; }, 2);
  await page.evaluate(t => { JAX.camHook = (c, P) => { P.vel.set(0, 0, 0); c.position.set(t.x + 14, 14, t.z + 40); c.lookAt(t.x, 18, t.z); }; }, t2); await W(800);
  const a0 = await above(2);
  if (process.argv.includes('--norule')) await page.evaluate(() => { JAX.FRXLV.k = 0; });   /* the OLD behaviour: connectivity only */
  await page.evaluate(() => JAX.frxKillBand(2, .4, 9.8, 3.6));   /* the ground floors' load-bearing chunks gone, all but the +x face's edge (x > 3.6) -- it still CONNECTS the top to the ground */
  await W(900); const a1 = await above(2); await page.screenshot({ path: path.join(out, `${TAG}_structure_mid.png`) }); await W(4000); const a2 = await above(2); await page.screenshot({ path: path.join(out, `${TAG}_structure_after.png`) });
  console.log(`${TAG} STRUCTURE: tower 2 chunks STANDING above 12 m: ${a0} intact -> ${a1} (0.9 s) -> ${a2} (5 s); ground floor ${JSON.stringify(await standing(2))}`);
} finally { await browser.close(); srv.kill(); }
