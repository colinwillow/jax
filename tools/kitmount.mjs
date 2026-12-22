// THE CLUTTER KIT ON A VEHICLE: node tools/kitmount.mjs <outdir> [LOOK] -- ?sb=drive, the pieces mounted on the RAMBLER's roof / back / sides (surface points found by a ray), frames + tris
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const end = async c => { await browser.close().catch(() => {}); srv.kill(); process.exit(c); }; setTimeout(() => { console.log('TIMEOUT'); srv.kill(); process.exit(1); }, 270000);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'TOON+CRT'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?sb=drive&go=1&x=${Date.now()}`);
for (let w = 0; w < 200; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.kit && JAX.veh && JAX.veh.VEH.byId.rambler)).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
console.log('MOUNT', JSON.stringify(await page.evaluate(() => { const V = JAX.veh.VEH.byId.rambler, R = V.root, T = JAX.THREE, k = JAX.kit; R.updateMatrixWorld(true);
  /* the surface under a local point: the outermost vertex-triangle hit along an axis */
  const hit = (o, d) => { const rc = new T.Raycaster(), O = R.localToWorld(new T.Vector3(...o)), D = new T.Vector3(...d).transformDirection(R.matrixWorld); rc.set(O, D); rc.far = 5; const h = rc.intersectObject(R, true).filter(q => q.object.visible)[0]; return h ? R.worldToLocal(h.point.clone()).toArray().map(v => +v.toFixed(3)) : null; };
  const L = [], roof = (id, x, z, t = 0) => { const h = hit([x, 4, z], [0, -1, 0]); if (h) L.push([id, 'roof', h, t]); }, back = (id, x, y) => { const h = hit([x, y + .2, -4], [0, 0, 1]); if (h) L.push([id, 'back', [h[0], y, h[2]]]); }, side = (id, s, y, z) => { const h = hit([s * 3, y + .2, z], [-s, 0, 0]); if (h) L.push([id, 'side', [h[0], y, z]]); };
  roof('tarp', 0, .1); roof('cooler', .3, -.55); roof('toolbox', -.32, -.55); back('tire', 0, .35); back('jerry', .62, .3); back('propane', -.62, .25); side('coil', 1, .45, -1.1); side('jerry', -1, .4, -1.1); side('milk', 1, .4, -.4);
  const m = k.mount(R, L); window.__m = m; return { list: L, tris: m.userData.tris, err: k.KIT.err || 0 }; }).catch(e => String(e))));
await page.addStyleTag({ content: 'body *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' });
for (const [n, p, l] of [['back', [2.6, 1.9, -4.2], [0, .75, -.6]], ['side', [-3.8, 1.6, -2.4], [0, .7, -.5]], ['far', [6, 3.4, -9.5], [0, .7, -.4]]]) { await page.evaluate(([p, l]) => { JAX.camHook = (cam, P) => { P.hp = 999; const R = JAX.veh.VEH.byId.rambler.root, T = JAX.THREE; cam.position.copy(R.localToWorld(new T.Vector3(...p))); cam.lookAt(R.localToWorld(new T.Vector3(...l))); cam.fov = 52; cam.updateProjectionMatrix(); }; }, [p, l]); await page.waitForTimeout(2500); await page.screenshot({ path: path.join(out, 'mount_' + n + '.png') }); console.log(n); }
await end(0);
