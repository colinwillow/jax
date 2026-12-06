// THE BOOMBOX sandbox frames (05s), headless: node tools/bbxshot.mjs [outdir] [VIEW:file ...]   (VIEW = TURN | FRONT; VIEW:file:f sets the fold, 0 = the cube .. 1 = open; env BBXEX=1 explodes the kit)
// Boots ?sb=boombox&go=1, waits for the kit, hides the HUD, saves a frame per view + prints the whole frame's draws / tris and the kit's own.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'work/shots')), views = process.argv.slice(3).length ? process.argv.slice(3) : ['FRONT:bbx_front.png', 'TURN:bbx_turn.png'];
const port = 8830 + Math.floor(Math.random() * 20), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(process.env.BBXW || 720), height: +(process.env.BBXH || 720) } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { const t = m.text(); if (m.type() === 'error' || /boombox/.test(t)) console.log('console:', t.slice(0, 300)); });
await page.goto(`http://localhost:${port}/index.html?sb=boombox&go=1&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.bbx && window.JAX.bbx.BBX.kit && window.LOADDONE && !document.getElementById('load'), null, { timeout: 400000, polling: 250 });
await page.waitForTimeout(+(process.env.BBXWAIT || 3000));
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); const R = window.JAX.renderer.domElement; for (const c of document.querySelectorAll('canvas')) if (c !== R) c.style.visibility = 'hidden'; }).catch(() => {});
for (const v of views) { const [view, file, fold] = v.split(':');
  await page.evaluate(([view, ex, fold]) => { const B = window.JAX.bbx.BBX; B.view = view; if (view === 'FRONT') { B.turn = false; B.spin = 0; } else { B.turn = true; B.spin = -.55; } B.explode = ex; B.cycle = false; B.f = B.fT = fold; }, [view, +(process.env.BBXEX || 0), fold === undefined ? 1 : +fold]);
  await page.waitForTimeout(1200); if (view !== 'FRONT') await page.evaluate(() => { const B = window.JAX.bbx.BBX; B.turn = false; B.spin = -.55; }); await page.waitForTimeout(600);
  const f = path.join(out, file); await page.screenshot({ path: f });
  const info = await page.evaluate(() => { const J = window.JAX, R = J.renderer, i = R.info.render, K = J.bbx.BBX.kit; return { frameCalls: i.calls, frameTris: i.triangles, kitDraws: K.draws, kitTris: K.tris, buildMs: K.ms }; });
  console.log(view, f, JSON.stringify(info)); }
await browser.close(); srv.kill();
