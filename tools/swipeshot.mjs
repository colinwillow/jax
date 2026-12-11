// SWORD SWIPE RIBBON frames (build 1580), headless: node tools/swipeshot.mjs <outdir> [--time=DAY|NIGHT] [--swipe=ribbon|sprite|both]
// Stands her on the open plaza, pins the camera 4 m off her side, fires real weapon swings (JAX.mwpn.go: the full-body katana clips by default) and saves
// frames as fast as the page renders, plus the ribbon's tris each frame (its draw range) and whether it drew.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const time = arg('time', 'NIGHT'), swipe = arg('swipe', 'ribbon'), gameCam = arg('cam', 'pin') === 'game', W = +arg('w', 320), H = +arg('h', 400);
const port = 9100 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([t, s]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.time2', t); localStorage.setItem('jax.swipe', s); } catch (e) {} }, [time, swipe]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.mwpn && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(3000);
await page.evaluate(g => { window.__gameCam = g; const P = window.JAX.player; P.pos.set(0, 2, 0); P.vel.set(0, 0, 0); }, gameCam); await page.waitForTimeout(2500);
const info = await page.evaluate(() => { const J = window.JAX, P = J.player, R = J.renderer; if (J.hive) J.hive.HIVE.wake = 0;
  const hide = () => { requestAnimationFrame(hide); for (const G of J.golems || []) for (const k of ['m', 'body']) if (G[k] && G[k].isObject3D) G[k].visible = false; }; hide();
  const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const r0 = R.render.bind(R); window.__rib = [];
  R.render = (s, c) => { if (c === J.camera && !window.__gameCam) { const p = P.pos; c.position.set(p.x + 3.4, p.y + 2.3, p.z + 2.6); c.lookAt(p.x, p.y + 1.1, p.z); c.updateMatrixWorld(); }
    const x = r0(s, c); if (c === J.camera) { const W = J.wmel && J.wmel.RIB; if (W) window.__rib.push(W.mesh.geometry.drawRange.count / 3); } return x; };
  P.yaw = 0; return { programs: R.info.programs.length }; });
const files = [];
const NS = +arg('swings', 2), NF = +arg('frames', 5), tag = arg('tag', '');
for (let s = 0; s < NS; s++) { await page.evaluate(sd => window.JAX.mwpn.go(sd), s % 2 ? -1 : 1);
  for (let k = 0; k < NF; k++) { const f = path.join(out, `swing_${swipe}${tag}_${time}_${s}_${k}.png`); await page.screenshot({ path: f }); files.push(f); }
  await page.waitForTimeout(+arg('gap', 1500)); }
const R = await page.evaluate(() => ({ maxTris: Math.max(...window.__rib), drawnFrames: window.__rib.filter(x => x > 0).length, frames: window.__rib.length, programs: window.JAX.renderer.info.programs.length }));
console.log(JSON.stringify({ swipe, time, programsBefore: info.programs, ...R, files }));
await browser.close(); srv.kill();
