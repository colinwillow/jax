// THE CUBE TRACK check: node tools/cubetrack.mjs <outdir> [sim|frames|all] -- the autopilot at 15 / 25 / 35 m/s, the draw count on LOW, a strip over one edge from the driving camera, the cube from afar, the fall
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '/tmp/ct'), what = process.argv[3] || 'all'; fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...devices[process.env.PORT ? 'iPhone 13' : 'iPhone 13 landscape'], deviceScaleFactor: 1 }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
let dead = 0; page.on('pageerror', e => { dead++; console.log('pageerror:', e.message); }); page.on('console', m => { if (/cubetrack|vehicles/.test(m.text()) || (m.type() === 'error' && !/404|AudioContext|Failed to load/.test(m.text()))) console.log('console:', m.text().slice(0, 400)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=cubetrack&go=1&x=${Date.now()}`);
for (let w = 0; w < 80; w++) { if (dead) break; if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.ct && JAX.ct.CT.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
if (dead || !(await page.evaluate(() => !!(window.JAX && JAX.ct && JAX.ct.CT.built)).catch(() => false))) { console.log('FAIL: did not boot'); await browser.close(); srv.kill(); process.exit(1); }
await page.waitForTimeout(1500); if (!process.env.HUD) await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
const ev = (f, a) => page.evaluate(f, a), shot = async (n, w = 300) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); };
console.log('road', JSON.stringify(await ev(() => { const { CT } = JAX.ct; return { len: CT.len, P: CT.P, minR: CT.minR, n: CT.n, cp: CT.cp.map(Math.round), err: CT.err, pos: JAX.ct.veh().pos.toArray(), tris: CT.g.children.map(o => [o.name, o.geometry ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 : 0]) }; })));
if (what !== 'frames') for (const v of [15, 25, 35]) console.log('auto', JSON.stringify(await ev(v => JAX.ct.auto(v, 3), v)));
if (what !== 'sim') { await ev(() => { JAX.ct.on(); });
  const T = (process.env.TIMES || 'DREAM').split(','); for (const tm of T) { await ev(t => JAX.ct.time(t), tm); await page.waitForTimeout(1500); const n = T.length > 1 ? tm.toLowerCase() + '_' : '';
    /* over the first edge: the car held at 28 m/s, one frame every ~11 m */
    if (process.env.ONLY !== 'afar') for (let k = 0; k < 8; k++) { await ev(k => { const { CT, spot } = JAX.ct, V = JAX.ct.veh(); window.__k = k; const s = CT.F * .72 + k * 10.5; const l = JAX.ct.at(0, s, {}).l; const step = () => { spot(l, 0, V.pos); V.pos.y += V.rest * .8 + V.wR - V.mountY; V.yaw = CT.yaw; V.camYaw = CT.yaw; V.speed = 28; V.vel.set(Math.sin(V.yaw) * 28, 0, Math.cos(V.yaw) * 28); V.camP.set(V.pos.x - Math.sin(V.yaw) * 8.5, V.pos.y + 3, V.pos.z - Math.cos(V.yaw) * 8.5); }; window.__step = step; if (!window.__loop) { window.__loop = 1; const f = () => { if (window.__step) window.__step(); requestAnimationFrame(f); }; f(); } }, k); await shot(n + 'edge_' + k, 650); }
    console.log(tm, 'draws', JSON.stringify(await ev(() => ({ d: JAX.renderer.info.render.calls, t: JAX.renderer.info.render.triangles, p: JAX.renderer.info.programs.length }))));
    await ev(() => { const { CT } = JAX.ct; JAX.camHook = c => { const g = CT.g.position; c.position.set(g.x + 190, g.y + 130, g.z - 230); c.up.set(0, 1, 0); c.lookAt(g.x, g.y, g.z); }; }); await shot(n + 'afar', 1500); await ev(() => { JAX.camHook = null; }); }
  if (!process.env.ONLY) { await ev(() => { window.__step = null; const V = JAX.ct.veh(); JAX.ct.back(V, 6); JAX.ct.CT.blink = 0; V.pos.x += 13; V.pos.y += .5; V.vel.set(6, 0, 22); }); for (let k = 0; k < 9; k++) { await ev(() => 0); await shot('fall_' + k, 120); console.log('fall', k, JSON.stringify(await ev(() => { const { CT } = JAX.ct; return { f: !!CT.fall, t: CT.fall && +CT.fall.t.toFixed(2), y: +(JAX.ct.veh().pos.y - CT.O.y).toFixed(1), blink: +CT.blink.toFixed(2) }; }))); } } }
await browser.close(); srv.kill(); process.exit(0);
