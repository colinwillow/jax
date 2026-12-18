// WET SHEEN + PUDDLES frames (12p): node tools/wetshot.mjs <outdir>
// The city start, weather RAIN: (1) her close-up DRY (sheen off) vs after 9 s in the rain (sheen on); (2) the nearest puddle, low camera, off vs on;
// (3) her running through it (splash). Prints the puddle draw's count, its fill (fragments a frame) and the ripple / step counters.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1'], ['jax.weather', 'RAIN'], ['jax.puddles', 'MANY']]) localStorage.setItem(k, v); } catch (e) {} });
  await page.goto(`http://localhost:${port}/index.html?sb=fracture&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.WET)).catch(() => false)) break; await W(1000); }
  await W(4000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  // a spot out in the open: walk out until a puddle is in the list
  const spot = await page.evaluate(() => new Promise(res => { let n = 0; const P = JAX.player; const tryAt = () => { const L = JAX.WET.list; if (L.length || n > 40) { res({ L: L.slice(0, 3), n, P: P.pos.toArray() }); return; } n++; P.pos.x += 3; setTimeout(tryAt, 250); }; tryAt(); }));
  console.log('puddles', JSON.stringify(spot));
  const q = spot.L[0]; if (!q) throw new Error('no puddle found');
  const hero = on => page.evaluate(([q, on]) => { JAX.WET.on = on; JAX.camHook = (cam, P) => { P.pos.set(q.x - 2.2, q.y + .02, q.z - 1.6); P.vel.set(0, 0, 0); P.yaw = .6; cam.position.set(P.pos.x + 1.6, P.pos.y + 2.1, P.pos.z + 2.0); cam.lookAt(P.pos.x, P.pos.y + 1.2, P.pos.z); }; }, [q, on]);
  await hero(false); await W(9000); await page.screenshot({ path: path.join(out, 'wet_hero_dry.png') });
  await hero(true); await page.evaluate(() => { JAX.WET.k = 0; }); await W(9000); const k6 = await page.evaluate(() => +JAX.WET.k.toFixed(2)); console.log('wetness after 9 s headless (dt-clamped)', k6); await page.evaluate(() => { const h = JAX.camHook; JAX.camHook = (c, P) => { JAX.WET.k = 1; h(c, P); }; }); await W(1500); const k = await page.evaluate(() => ({ k: +JAX.WET.k.toFixed(2), under: JAX.WET.under, u: +JAX.WET.U.uWet.value.toFixed(2) })); await page.screenshot({ path: path.join(out, 'wet_hero_wet.png') }); console.log('wetness', JSON.stringify(k));
  const pcam = (on) => page.evaluate(([q, on]) => { JAX.WET.pud = on ? 'MANY' : 'OFF'; JAX.camHook = (cam, P) => { P.pos.set(q.x + 3.5, q.y + .02, q.z + 3.5); P.vel.set(0, 0, 0); cam.position.set(q.x + q.s * 1.6, q.y + 1.3, q.z + q.s * 2.2); cam.lookAt(q.x, q.y, q.z); }; }, [q, on]);
  await pcam(false); await W(2500); await page.screenshot({ path: path.join(out, 'wet_puddle_off.png') });
  await pcam(true); await W(3500); await page.screenshot({ path: path.join(out, 'wet_puddle_on.png') });
  const fill = await page.evaluate(() => { const T = JAX.THREE, R = JAX.renderer, m = JAX.wetPud, w = 422, h = 195, rt = new T.WebGLRenderTarget(w, h); const sc = new T.Scene(); const c = new T.Mesh(m.geometry, m.material.clone()); c.material.uniforms = m.material.uniforms; c.frustumCulled = false;
    c.material.fragmentShader = 'void main() { gl_FragColor = vec4(1. / 255., 0., 0., 1.); }'; c.material.blending = T.AdditiveBlending; c.material.depthTest = false; sc.add(c); const pr = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, JAX.camera);
    const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(pr); let f = 0; for (let i = 0; i < px.length; i += 4) f += px[i]; rt.dispose(); const sw = R.domElement.width * R.domElement.height / (w * h);
    return { draws: m.visible ? 1 : 0, puddles: m.geometry.instanceCount, fragK: Math.round(f * sw / 1000), rip: JAX.WET.n.rip }; });
  console.log('puddle cost (this close view, quads drawn whole):', JSON.stringify(fill));
  // running through it
  await page.evaluate(q => { let x = q.x - 4; JAX.camHook = (cam, P) => { x += 7 * (JAX.dt || 1 / 30); if (x > q.x + 4) x = q.x - 4; P.pos.set(x, q.y + .02, q.z); P.vel.set(7, 0, 0); P.grounded = true; P.yaw = Math.PI / 2; cam.position.set(q.x, q.y + 1.6, q.z + 4.2); cam.lookAt(q.x, q.y + .6, q.z); }; }, q);
  await W(3000); for (let i = 0; i < 6; i++) { await W(180); const st = await page.evaluate(() => { const P = JAX.player, Q = JAX.WET.list[0]; return Math.abs(P.pos.x - Q.x) < .6; }); if (st) break; }
  await page.screenshot({ path: path.join(out, 'wet_run_splash.png') }); console.log('steps in puddles', await page.evaluate(() => JAX.WET.n.steps));
} finally { await browser.close(); srv.kill(); }
