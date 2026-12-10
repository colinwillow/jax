// STYLIZED GRENADE FX frames (build 1571), headless: node tools/styshot.mjs <outdir> [--time=DAY|NIGHT] [--fx=sty|old]
// Stands her on the open plaza at the origin, pins the camera on a spot 7 m ahead of her, and:
//   strip  (sty only): one burst held at 6 ages (JAX.sty.freeze) -> strip_<time>.png (6 frames side by side)
//   live   : the plain grenade's whole burst (JAX.sty.nade = explode + the fx, as 05_props fires it), 4 frames as fast as the page renders -> live_<fx>_<time>.png
//   cost   : draw calls + triangles of a frame with vs without the burst (renderer.info), printed
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const time = arg('time', 'NIGHT'), fx = arg('fx', 'sty');
const port = 9050 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 300, height: 400 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error' && /shader|program|WebGL/i.test(m.text())) console.log('console:', m.text().slice(0, 400)); });
await page.addInitScript(([t, f]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.time2', t); localStorage.setItem('jax.nadefx', f); } catch (e) {} }, [time, fx]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.sty && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(3000);
await page.evaluate(() => { const P = window.JAX.player; P.pos.set(0, 2, 0); P.vel.set(0, 0, 0); }); await page.waitForTimeout(2500);   /* the open plaza round the origin */
await page.evaluate(() => { const P = window.JAX.player; window.__b = { x: 0, y: P.pos.y + .2, z: 7 }; });
const S = await page.evaluate(() => { const J = window.JAX, P = J.player, R = J.renderer; if (J.hive) J.hive.HIVE.wake = 0;
  const hide = () => { requestAnimationFrame(hide); for (const G of J.golems || []) for (const k of ['m', 'body']) if (G[k] && G[k].isObject3D) G[k].visible = false; }; hide();
  const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const b = window.__b;
  const r0 = R.render.bind(R); window.__info = []; R.render = (s, c) => { if (c === J.camera) { c.position.set(b.x + 4.5, b.y + 3.2, b.z + 6.5); c.lookAt(b.x, b.y + 1.1, b.z); c.updateMatrixWorld(); } const x = r0(s, c); if (c === J.camera) window.__info.push([R.info.render.calls, R.info.render.triangles]); return x; };
  return { b, programs: R.info.programs.length, progSty: R.info.programs.filter(p => /styfx|aAge/.test(p.cacheKey || '')).length }; });
await page.waitForTimeout(2500);
const base = await page.evaluate(() => { const I = window.__info.slice(-6); return I[I.length - 1]; });
if (fx === 'sty') { // the strip: one burst held at six ages
  await page.evaluate(b => { window.JAX.sty.freeze(0); window.JAX.sty.boom(b.x, b.y, b.z); }, S.b);
  const ages = [.05, .14, .28, .45, .65, .85], shots = [];
  for (const u of ages) { await page.evaluate(u => window.JAX.sty.freeze(u), u); await page.waitForTimeout(700); const f = path.join(out, `strip_${time}_${u}.png`); await page.screenshot({ path: f }); shots.push(f); }
  const withFx = await page.evaluate(() => { const I = window.__info; return I[I.length - 1]; });
  console.log(JSON.stringify({ strip: shots, frameWith: withFx, frameWithout: base, styTris: await page.evaluate(() => window.JAX.sty.STY.tris) }));
  await page.evaluate(() => window.JAX.sty.freeze(-1)); await page.waitForTimeout(1500);
}
// the live burst, both modes
await page.evaluate(() => { window.__info.length = 0; });
await page.evaluate(b => window.JAX.sty.nade(b.x, b.y, b.z), S.b);
const live = []; for (let k = 0; k < 4; k++) { const f = path.join(out, `live_${fx}_${time}_${k}.png`); await page.screenshot({ path: f }); live.push(f); await page.waitForTimeout(150); }
await page.waitForTimeout(400);
const L = await page.evaluate(() => { const I = window.__info; let mc = 0, mt = 0; for (const [c, t] of I) { mc = Math.max(mc, c); mt = Math.max(mt, t); } return { frames: I.length, maxCalls: mc, maxTris: mt }; });
const P2 = await page.evaluate(() => window.JAX.renderer.info.programs.length);
console.log(JSON.stringify({ fx, time, programsBefore: S.programs, programsAfter: P2, baseFrame: base, live: L, files: live }));
await browser.close(); srv.kill();
