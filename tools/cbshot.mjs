// CUBE BASE (12l) check, headless: node tools/cbshot.mjs <outdir>
// Boots ?sb=cubebase, STARTs, then: the HOLOGRAM (a flyer hive ahead of her, HUD on), PLACE it and shoot it BUILDING (mid-build + done), a UNIT FIGHT
// (hives of both teams on her face, fast spawns: flyers + crawlers of both colours), a hive SHOT DOWN, and the AI building its own. Prints JAX.cb.stat(),
// draws / tris on the heavy (fight) frame, the mode's own ms.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9500 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|cubebase/.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.removeItem('jax.cb'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=cubebase&go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.cb && JAX.cp && JAX.cp.CP.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted');
await p.evaluate(() => JAX.cp.start()); await p.waitForTimeout(6000);
const r = {}; const stat = () => p.evaluate(() => JAX.cb.stat()); r.s0 = await stat(); r.err = await p.evaluate(() => JAX.cp.CP.err);
await p.evaluate(() => { const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null;
  R.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, u] = window.__cam; cam.position.set(...q); if (u) cam.up.set(...u); cam.lookAt(...l); cam.updateMatrixWorld(); }
    const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return o; }; });
// HOLOGRAM: the game's camera, HUD on
log('holo'); await p.evaluate(() => JAX.cb.holo('flyer')); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'cb_1_hologram.png') }); r.holo = await p.evaluate(() => ({ q: JAX.cb.CBX.holoQ, aim: JAX.cb.aim() }));
// PLACE + BUILDING
log('place'); await p.evaluate(() => { JAX.cb.CBX.aiT = 1e9; JAX.cb.place(); }); r.placed = await stat();
const bt = () => p.evaluate(() => { const H = JAX.cb.CBX.hives.find(h => h.team === 0); return H ? [H.st, +H.bt.toFixed(2)] : null; });
await p.waitForFunction(() => { const H = JAX.cb.CBX.hives.find(h => h.team === 0); return H && H.bt > 1.7; }, null, { timeout: 400000, polling: 500 }).catch(() => {}); await p.screenshot({ path: path.join(out, 'cb_2_building_a.png') }); r.b1 = await bt();
await p.waitForFunction(() => { const H = JAX.cb.CBX.hives.find(h => h.team === 0); return H && H.bt > 3; }, null, { timeout: 400000, polling: 500 }).catch(() => {}); await p.screenshot({ path: path.join(out, 'cb_3_building_b.png') }); r.b2 = await bt();
await p.waitForFunction(() => { const H = JAX.cb.CBX.hives.find(h => h.team === 0); return H && H.st === 'live'; }, null, { timeout: 400000, polling: 500 }).catch(() => {}); await p.screenshot({ path: path.join(out, 'cb_4_built.png') }); r.b3 = await bt();
// THE FIGHT: more hives of both teams on her face (the TOP, face 2), fast spawns; the camera above
log('fight'); await p.evaluate(() => { const C = JAX.cb.CBX; C.every = 1.2; C.buildT = 1; C.hiveCap = 4; for (const [q, k, t] of [[200 + 22, 'crawler', 0], [200 + 27, 'flyer', 1], [200 + 77, 'crawler', 1], [200 + 72, 'flyer', 0]]) JAX.cb.add(q, k, t);
  const P = JAX.player; P.hp = 999; window.__god = setInterval(() => { P.hp = Math.max(P.hp, 50); }, 200); });
await p.waitForFunction(() => JAX.cb.CBX.units.length >= 10, null, { timeout: 500000, polling: 1000 }).catch(() => {});
await p.evaluate(() => { const c = [0, 300, 0]; window.__cam = [[c[0] + 26, c[1] + 46, c[2] + 30], [c[0], c[1] + 20, c[2]], [0, 1, 0]]; }); await p.waitForTimeout(6000);
await p.screenshot({ path: path.join(out, 'cb_5_fight.png') }); r.fight = { stat: await stat(), info: await p.evaluate(() => window.__info) };
await p.waitForTimeout(15000); await p.screenshot({ path: path.join(out, 'cb_6_fight_later.png') }); r.fight2 = { stat: await stat(), info: await p.evaluate(() => window.__info) };
// a GOLD hive SHOT DOWN
log('down'); r.down = await p.evaluate(() => { const C = JAX.cb.CBX, i = C.hives.findIndex(h => h.team === 1); if (i < 0) return 'no gold hive'; JAX.cb.hurt(i, 999); return C.hives.length; }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(out, 'cb_7_hive_down.png') });
// the AI's own build
log('ai'); await p.evaluate(() => { const C = JAX.cb.CBX; C.aiT = .5; C.aiEvery = 2; }); await p.waitForTimeout(40000); r.ai = await stat();
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
