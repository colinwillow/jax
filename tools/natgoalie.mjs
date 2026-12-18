// THE GOALIE TREE (BALL arena): node tools/natgoalie.mjs <outdir>
// a pod grows a tree in front of the x+ goal; the ball is driven at the goal through it (trunk shot, canopy shot); then the tree is shot down;
// a second tree is burned (the flame path); a third withers (the lifetime backstop, shortened). Logs NATBALL.log, ball speeds, the score, tree states.
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.time2', 'DAY'); localStorage.setItem('jax.abots', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=arena&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.pop && JAX.arena && JAX.arena.ARN && JAX.arena.ARN.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(5000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const A = await page.evaluate(() => { const A = JAX.arena.ARN; return { cx: A.c.x, cz: A.c.z, ax: A.ax, R: A.R }; }); console.log('arena', JSON.stringify(A));
const gx = A.cx + A.ax, T1 = [gx - 8, A.cz];
const cam = (p, l) => page.evaluate(([p, l, A]) => { JAX.camHook = (cam, P) => { P.hp = 999; if (window.__hold) { const B = JAX.arena.ARN; B.pos.set(...window.__hold); B.vel.set(0, 0, 0); } P.pos.set(A.cx - 15, P.pos.y, A.cz - 14); P.vel.set(0, 0, 0); cam.position.set(...p); cam.lookAt(...l); cam.fov = 60; cam.updateProjectionMatrix(); }; }, [p, l, A]);
await cam([gx - 27, 4.5, A.cz + 7], [gx - 2, 4, A.cz - 1]);   /* behind the shot: the tree in front of the goal mouth */
await page.evaluate(() => { JAX.nature.NAT.slow = .35; const B = JAX.arena.ARN; window.__hold = [B.c.x - 20, B.R, B.c.z + 10]; });
await page.evaluate(([x, z]) => JAX.nature.pop(x, .3, z), T1);
let tr; for (let w = 0; w < 160; w++) { tr = await page.evaluate(() => JAX.nature.trees()); if (tr[0] && tr[0].k >= 1) break; await page.waitForTimeout(500); }
console.log('grown', JSON.stringify(tr)); await page.screenshot({ path: path.join(out, 'g0_tree.png') });
const st = () => page.evaluate(() => { const B = JAX.arena.ARN; return { b: B.pos.toArray().map(v => +v.toFixed(1)), v: B.vel.toArray().map(v => +v.toFixed(1)), score: B.score.slice(), log: JAX.nature.ball.log.slice(-4), err: JAX.nature.NAT.err || null }; });
for (const [name, y, z] of [['trunk', A.R + .1, 0], ['canopy', Math.max(A.R + .5, tr[0].cy - 1), 1]]) {
  for (let w = 0; w < 60 && await page.evaluate(() => JAX.arena.ARN.goalT > 0); w++) await page.waitForTimeout(500);
  await page.evaluate(([x, y, z, nm]) => { window.__hold = null; const B = JAX.arena.ARN; B.goalT = 0; B.hitCd = 0; B.pos.set(x, y, z); B.vel.set(24, nm === 'canopy' ? 4 : 2, 0); }, [T1[0] - 13, y, T1[1] + z, name]);
  for (const [w, n] of [[250, 'a'], [450, 'b'], [600, 'c'], [900, 'd']]) { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, `${name}_${n}.png`) }); console.log(name, n, JSON.stringify(await st())); }
  await page.waitForTimeout(2500); await page.evaluate(() => { const B = JAX.arena.ARN; window.__hold = [B.c.x - 20, B.R, B.c.z + 10]; }); }
// SHOT DOWN: four shots from her side at the trunk
for (let i = 0; i < 4; i++) { await page.evaluate(([x, z]) => JAX.nature.shootTree([x - 12, 1.4, z - 3], [12, .2, 3]), T1); await page.waitForTimeout(300); }
console.log('shot', JSON.stringify(await page.evaluate(() => JAX.nature.trees())));
for (const [w, n] of [[500, 'a'], [700, 'b'], [900, 'c'], [1500, 'd']]) { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, `fell_${n}.png`) }); }
console.log('after fell', JSON.stringify(await page.evaluate(() => JAX.nature.trees())), JSON.stringify(await st()));
// BURN: a second tree, the flame path
const T2 = [gx - 8, A.cz + 9]; await page.evaluate(([x, z]) => JAX.nature.pop(x, .3, z), T2);
for (let w = 0; w < 160; w++) { tr = await page.evaluate(() => JAX.nature.trees().filter(t => !t.fell)); if (tr[0] && tr[0].k >= 1) break; await page.waitForTimeout(500); }
await cam([gx - 12, 6, T2[1] + 14], [T2[0], 3, T2[1]]);
for (let i = 0; i < 40; i++) { await page.evaluate(([x, z]) => JAX.nature.flameTree([x - 4, 1.4, z], [6, .3, 0]), T2); await page.waitForTimeout(40); }
for (const [w, n] of [[400, 'a'], [900, 'b'], [1500, 'c']]) { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, `burn_${n}.png`) }); }
console.log('burn', JSON.stringify(await page.evaluate(() => JAX.nature.trees())));
// AGE: a third tree, the backstop shortened
await page.evaluate(() => { JAX.nature.ball.life = 4; }); const T3 = [gx - 16, A.cz - 8]; await page.evaluate(([x, z]) => JAX.nature.pop(x, .3, z), T3);
for (let w = 0; w < 120; w++) { tr = await page.evaluate(() => JAX.nature.trees()); if (tr.some(t => t.fell === 'age')) break; await page.waitForTimeout(500); }
await page.waitForTimeout(4000); console.log('age', JSON.stringify(await page.evaluate(() => JAX.nature.trees())), JSON.stringify(await st()));
console.log('sfx', JSON.stringify(await page.evaluate(() => (JAX.nature.NAT.sfxLog || []).slice(-12))));
await browser.close(); srv.kill(); console.log('end');
