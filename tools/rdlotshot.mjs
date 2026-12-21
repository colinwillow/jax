// ROAD KIT piece 3: the TEST TRACK east of the drive lot -- node tools/rdlotshot.mjs <outdir>: the lot -> the spur -> the track; prints where the spur meets the lot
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
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if ((m.type() === 'error' || /roads/.test(m.text())) && !/404|AudioContext/.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.rdtrack', 'ON'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=drive&go=1&x=${Date.now()}`);
for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.roads && JAX.roads.RD.built)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(8000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
const K = await page.evaluate(() => { const { RD } = JAX.roads, L = JAX.drive.DRV.lot, B = RD.spur, e = B.n - 1, m = 0; return { err: RD.err, mode: RD.mode, draws: RD.draws, tris: RD.tris, buildMs: RD.buildMs, flushW: RD.flushW, lot: [L.C.x, L.Y, L.C.z, L.S],
  spurEnd: [B.X[e], B.Y[e], B.Z[e]], spurMouth: [B.X[m], B.Y[m], B.Z[m]], spurLen: RD.spurLen, surf: [[RD.flushW - 2, 0], [RD.flushW + 2, 0], [RD.flushW + 2, 40], [RD.flushW + 30, 60], [RD.flushW + 60, -80]].map(([x, z]) => String(JAX.roads.surf(x, L.C.z + z)) + '/' + String(JAX.drive.surf(x, L.C.z + z))), herStart: [JAX.player.pos.x - RD.flushW, JAX.player.pos.z - L.C.z, +(JAX.player.yaw * 57.3).toFixed(0)], rot: RD.rot, home: RD.home ? [RD.home.x - RD.flushW, RD.home.z - L.C.z] : null, truck: [JAX.roads.truck().pos.x - RD.flushW, JAX.roads.truck().pos.z - L.C.z], buggy: JAX.veh && JAX.veh.VEH.byId.buggy ? [JAX.veh.VEH.byId.buggy.pos.x - RD.flushW, JAX.veh.VEH.byId.buggy.pos.y - L.Y, JAX.veh.VEH.byId.buggy.pos.z - L.C.z].map(v => +v.toFixed(1)) : null, gAtEdge: [JAX.roads.ground(RD.flushW + 1, L.C.z, L.Y + 3) - L.Y, JAX.roads.ground(RD.flushW + 1, L.C.z + 30, L.Y + 3) - L.Y, JAX.roads.ground(RD.flushW + 6, L.C.z - 30, L.Y + 3) - L.Y] }; });
console.log('track', JSON.stringify(K));
const cam = (pos, look, fov = 60) => page.evaluate(([pos, look, fov]) => { JAX.camHook = (cam, P) => { P.hp = 999; cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.updateProjectionMatrix(); }; }, [pos, look, fov]);
const stat = () => page.evaluate(() => new Promise(res => { const R = JAX.renderer.info.render, a = { calls: R.calls, tris: R.triangles }; let n = 0, t0 = performance.now(); const f = () => { if (++n < 30) requestAnimationFrame(f); else res({ ...a, frameMs: +((performance.now() - t0) / 30).toFixed(1) }); }; requestAnimationFrame(f); }));
const shot = async (n, w = 1500) => { await page.waitForTimeout(w); await page.screenshot({ path: path.join(out, n + '.png') }); console.log(n, JSON.stringify(await stat())); };
const [cx, Y, cz, S] = K.lot, e = K.flushW;
await cam([e - 40, Y + 9, cz - 10], [e + 30, Y, cz], 62); await shot('a_lot_to_track', 2500);
await cam([e - 120, Y + 130, cz - 160], [e + 90, Y, cz], 62); await shot('b_aerial', 2000);
await cam([e + 4, Y + 2.2, cz + 3], [e + 60, Y + 1, cz], 62); await shot('c_spur', 1500);
await cam([e - 26, Y + 3, cz - 4], [e + 15, Y + .5, cz], 62); await shot('d_wall_gap', 1500);
await page.evaluate(() => { JAX.camHook = null; }); await shot('f_her_view', 2500);
await cam([e - 70, Y + 2.5, cz - 60], [e + 10, Y + 3, cz], 62); await shot('g_from_lot', 1500);
const H = K.home; await cam([e + H[0] - 14, Y + 4, cz + H[1] - 10], [e + H[0] + 8, Y + .5, cz + H[1] + 4], 60); await shot('e_grid', 1500);
await browser.close(); srv.kill(); console.log('end');
