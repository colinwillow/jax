// BACK TO NATURE VARIATION gallery: node tools/natgal.mjs <outdir> -- one plant per outcome, grown, a frame each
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (/nature/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=nature&go=1&x=${Date.now()}`);
for (let w = 0; w < 1500; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.nature && JAX.nature.NAT.placed)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const cam = (o) => page.evaluate(o => { JAX.camHook = (cam, P) => { const a = P.yaw + (o.yaw || 0), s = Math.sin(a), c = Math.cos(a), p = o.at || P.pos; cam.position.set(p.x - s * o.d, p.y + o.h, p.z - c * o.d); cam.lookAt(p.x + s * (o.ahead || 6), p.y + (o.ly || 2), p.z + c * (o.ahead || 6)); cam.fov = o.fov || 60; cam.updateProjectionMatrix(); }; }, o);
const shot = async n => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); await stat(n); };
const stat = async n => { const s = await page.evaluate(() => { const N = JAX.nature.NAT, R = JAX.renderer.info.render; return { calls: R.calls, tris: R.triangles, clouds: N.clN, trees: N.trees.length, have: N.have, seeds: N.seeds.length, level: N.level, time: N.trees.length, err: N.err }; }); console.log(n, JSON.stringify(s)); };
const her = await page.evaluate(() => new Promise(res => { JAX.camHook = (cam, P) => { window.__her = { x: P.pos.x, z: P.pos.z }; }; setTimeout(() => { JAX.camHook = null; res(window.__her); }, 400); }));
const kinds = await page.evaluate(() => JAX.nature.kinds()); console.log('kinds', kinds.join(','));
await page.evaluate(() => { JAX.nature.NAT.grow = 3; JAX.nature.NAT.radius = 7; });
const taken = [];
for (const k of (process.env.KINDS ? process.env.KINDS.split(',') : kinds)) {
  const p = await page.evaluate(([h, taken]) => { const c = JAX.nature.clear; for (let r = 4; r < 80; r += 1.5) for (let a = 0; a < 6.28; a += .25) { const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r;
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < 30)) continue; if (c(x, z) && c(x + 3, z) && c(x - 3, z) && c(x, z + 3) && c(x, z - 3)) return { x, z }; } return null; }, [her, taken]);
  if (!p) { console.log('no room for', k); continue; } taken.push(p);
  const out_ = await page.evaluate(([p, k]) => JAX.nature.plant(p.x, p.z, k), [p, k]);
  await cam({ at: { x: p.x, y: 0, z: p.z }, d: +(process.env.CD || 16), h: +(process.env.CH || 5), ly: 3.4, ahead: 0, fov: 60, yaw: .6 });
  if (process.env.MID) { for (let w = 0; w < 160 && !(await page.evaluate(m => { const T = JAX.nature.NAT.trees.at(-1); return T && T.t > m; }, +process.env.MID)); w++) await page.waitForTimeout(250); await shot('m_' + k.replace(':', '_').toLowerCase()); }
  for (let w = 0; w < 400 && !(await page.evaluate(wt => { const T = JAX.nature.NAT.trees.at(-1); return T && T.t > wt; }, +(process.env.WAITT || 4.5))); w++) await page.waitForTimeout(250);
  await page.waitForTimeout(1200); await shot('k_' + k.replace(':', '_').toLowerCase()); console.log('grew', out_);
}
await browser.close(); srv.kill();
