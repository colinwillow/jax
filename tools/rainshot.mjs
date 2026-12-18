// RAIN frames + fill (10b): node tools/rainshot.mjs <outdir> [--root=<a checkout to serve, e.g. an older build's worktree>] [--tag=new] [--ls='{"jax.rainLook":"HEAVY"}']
// Three shots, weather RAIN: FLAT (the city start), CUBE (?zone=cube: on a face), COVER (?sb=fracture: her on the colonial's porch, under its roof).
// For each: a frame, the rain's draws, and its FILL = fragments the rain + splash draws shade in one frame (the two meshes re-drawn alone into a
// counter target with a constant 1/255 additive output; overdraw summed), and how many splashes / flecks landed (new rain only).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), TAG = arg('tag') || 'rain', LS = arg('ls') || '{}'; mkdirSync(out, { recursive: true });
const port = 9100 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const W = ms => new Promise(r => setTimeout(r, ms));
const FILL = () => { const T = JAX.THREE, R = JAX.renderer, cam = JAX.camera, M = JAX.wxM, w = 422, h = 195, rt = new T.WebGLRenderTarget(w, h);
  const sc = new T.Scene(); let n = 0; for (const m of [M.rain, M.splash]) { if (!m.visible) continue; n++; const c = new T.Mesh(m.geometry, m.material.clone()); c.frustumCulled = false; c.material.uniforms = m.material.uniforms;
    c.material.fragmentShader = 'void main() { gl_FragColor = vec4(1. / 255., 0., 0., 1.); }'; c.material.blending = T.AdditiveBlending; c.material.depthTest = false; sc.add(c); }
  const pr = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(sc, cam); const px = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(pr);
  let f = 0, cov = 0; for (let i = 0; i < px.length; i += 4) { f += px[i]; if (px[i]) cov++; } rt.dispose();
  const sw = JAX.renderer.domElement.width * JAX.renderer.domElement.height / (w * h);
  return { draws: n, drops: M.rain.geometry.instanceCount, fragK: Math.round(f * sw / 1000), coverPct: +(100 * cov / (w * h)).toFixed(1), R: M.R ? { look: M.R.look, lands: M.R.lands, flecks: M.R.flecks, hm: M.R.hmOn } : null }; };
try {
  const ONLY = arg('only'); for (const [name, q, prep] of [['flat', 'go=1', null], ['cube', 'zone=cube&go=1', null], ['cover', 'sb=fracture&go=1', 'cover']].filter(e => !ONLY || ONLY.split(',').includes(e[0]))) {
    const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
    page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
    await page.addInitScript(([ls]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.god', '1'); localStorage.setItem('jax.weather', 'RAIN'); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [LS]);
    await page.goto(`http://localhost:${port}/index.html?${q}&x=${Date.now()}`);
    for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
    await W(4000);
    if (prep === 'cover') { await page.evaluate(() => { JAX.wx.mode = 'RAIN'; const H = JAX.frx.houses[0], zf = H.z + 3.3 + 1.0; JAX.camHook = (cam, P) => { P.pos.set(H.x + .4, .45, zf); P.vel.set(0, 0, 0); P.yaw = 0; cam.position.set(H.x + 1.6, 1.9, zf + 6.5); cam.lookAt(H.x + .2, 1.6, zf - .5); }; }); await W(9000); }
    for (const e of await page.$$('body div')) {} await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
    await W(2500); await page.screenshot({ path: path.join(out, `${TAG}_${name}.png`) });
    const f = await page.evaluate(FILL); console.log(`${TAG} ${name}: ${JSON.stringify(f)}`); await ctx.close(); }
} finally { await browser.close(); srv.kill(); }
