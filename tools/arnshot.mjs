// ARENA WALL frames, headless: node tools/arnshot.mjs <outdir> <tag> [--walls=GLASS|SOLID] [--time=DAY|NIGHT] [--w=390 --h=844]
// Boots ?sb=arena, pins the camera (a render wrap) for: corner (a high corner looking across, like his RL ref), wall (her height, near the side wall, looking along +
// up it), chase (the game's own camera). Prints draws / tris (renderer.info per view + ARN.draws / ARN.tris).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]), tag = process.argv[3] || 'x', walls = arg('walls', 'GLASS'), time = arg('time', 'DAY'); fs.mkdirSync(out, { recursive: true });
const port = 9750 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 844) } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([w, t]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.arnwalls', w); localStorage.setItem('jax.time2', t); localStorage.setItem('jax.arenablades', '1'); } catch (e) {} }, [walls, time]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=arena&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.arena && window.JAX.arena.ARN.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null; window.__info = {};
  R.render = (sc, cam) => { if (window.__cam && cam === J.camera) { const [p, l, f] = window.__cam; cam.position.set(...p); cam.lookAt(...l); if (f) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); } const r = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return r; }; });
const res = [];
for (const v of ['corner', 'wall', 'chase']) {
  await page.evaluate(v => { const J = window.JAX, A = J.arena.ARN, c = A.c, ax = A.ax, az = A.az;
    window.__cam = v === 'corner' ? [[c.x + ax - 4, 15, c.z + az - 3], [c.x - 6, 2, c.z - 2], 70] : v === 'wall' ? [[c.x - 8, 1.7, c.z + az - 7], [c.x + 10, 8, c.z + az + 2], 75] : null; }, v);
  await page.waitForTimeout(2500); const f = path.join(out, `arn_${tag}_${v}.png`); await page.screenshot({ path: f });
  res.push({ v, f, ...(await page.evaluate(() => window.__info)) }); }
console.log(JSON.stringify({ walls, time, res, arn: await page.evaluate(() => { const A = window.JAX.arena.ARN, S = window.JAX.arena.ARNSTAD(); return { draws: A.draws, tris: A.tris, stDraws: S.draws, y0: S.y0 }; }), programs: await page.evaluate(() => window.JAX.renderer.info.programs.length) }));
await browser.close(); srv.kill();
