// THROW POSE frames, headless: node tools/throwshot.mjs <outdir> [--char=cyanb] [--pose=COCKED|CLASSIC|QB] [--tag=] [--w=390 --h=600]
// Boots a level as --char, presses + drags the bomb button back (the football pull = the wind-up hold), then hangs a debug camera round her (front / side /
// 3-4 / back, relative to the throw line) and saves a frame each; then releases and saves the release + follow-through.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const ch = arg('char', 'cyanb'), pose = arg('pose', 'COCKED'), tag = arg('tag', '') || ch + '_' + pose, q = arg('q', 'go=1&noacct');
const port = 9700 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 600) } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /thsCocked|thsPose|throw pose/.test(m.text()))) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(([c, p]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.char', c); localStorage.setItem('jax.thpose2', p); localStorage.setItem('jax.time2', 'DAY'); } catch (e) {} }, [ch, pose]);
await page.goto(`http://localhost:${port}/index.html?${q}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.LOADDONE && !document.getElementById('load') && !document.body.classList.contains('selecting'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
await page.evaluate(p => { window.JAX.ths.force = { pull: p }; }, +arg('pull', .6)); await page.waitForTimeout(2000);
await page.evaluate(() => { const st = document.createElement('style'); st.id = '__hide'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); });
const views = { front: [0, 1.25, 3.4], q34: [-1.7, 1.3, 3.0], back: [1.6, 1.6, -3.2], side: [-3.4, 1.25, 0] };
const res = [];
for (const [v, o] of Object.entries(views)) {
  await page.evaluate(o => { const J = window.JAX, P = J.player; J.camHook = (cam) => { const d = J.thsDir ? J.thsDir() : null; const yaw = d ? Math.atan2(d.x, d.z) : P.yaw, s = Math.sin(yaw), c = Math.cos(yaw);
      /* o: x = to her right of the throw line (-), y up, z = toward the target */ const x = o[0] * c + o[2] * s, z = -o[0] * s + o[2] * c; cam.position.set(P.pos.x + x, P.pos.y + o[1], P.pos.z + z); cam.lookAt(P.pos.x, P.pos.y + 1.05, P.pos.z); }; }, o);
  await page.waitForTimeout(900); const f = path.join(out, `th_${tag}_${v}.png`); await page.screenshot({ path: f }); res.push(f); }
const st = await page.evaluate(() => { const J = window.JAX; return { cock: J.ths ? J.ths.cockDbg : null, w: J.ths ? +J.ths.w.toFixed(2) : null, pose2: J.ths ? J.ths.pose2 : null }; });
// release: the throw clip from the hold (as slingRelease does: throwT = 0 toward a point down the throw line), the 3-4 view
await page.evaluate(() => { const J = window.JAX, P = J.player, d = J.thsDir(); J.dt = 1 / 60; J.ths.force = null; P.throwYaw = P.yaw; P.throwT = 0; P.nadePend = new J.THREE.Vector3(P.pos.x + d.x * 10, P.pos.y, P.pos.z + d.z * 10); });
const strip = [];
for (const [k, tt] of [['ft0', .06], ['ft1', .12], ['ft2', .38], ['ft3', .6]]) { await page.waitForFunction(tt => { const F = window.JAX.ths.tpf; return F && F.t >= tt || (F && F.t < 0 && tt > .55); }, tt, { timeout: 60000, polling: 16 }).catch(() => {}); const f = path.join(out, `th_${tag}_${k}.png`); await page.screenshot({ path: f }); strip.push(f); console.log(k, JSON.stringify(await page.evaluate(() => window.JAX.ths.tpf.dbg))); }
console.log(JSON.stringify({ ch, pose, st, res, strip }));
await browser.close(); srv.kill();
