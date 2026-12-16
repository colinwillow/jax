// RED CAST probe: node tools/redshot.mjs <outdir> <hero id> <phone|desk> <filter mode>
// Boots the city with the hero saved, fixes a city camera, screenshots, and dumps the global colour state (lights, fog, background, look uniforms).
import { createRequire } from 'module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [, , outA, hero = 'havoc', kind = 'phone', mode = 'OFF'] = process.argv; const out = path.resolve(outA); fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let ctx; if (kind === 'phone') { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; ctx = await browser.newContext(dev); }
else ctx = await browser.newContext({ viewport: { width: 720, height: 1000 }, deviceScaleFactor: 1 });   /* a desktop PORTRAIT window, fine pointer */
const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([h, m]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.char', h); localStorage.setItem('jax.flt', m); } catch (e) {} }, [hero, mode]);
await page.goto(`http://localhost:${port}/index.html?go=1&x=${Date.now()}`);
const tmo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('tmo'), ms))]);
for (let w = 0, t0 = Date.now(); w < 2000; w++) { const ok = await tmo(page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false), 20000);
  if (ok === true) break; if (Date.now() - t0 > 900000) { console.log('reload'); t0 = Date.now(); await tmo(page.reload(), 60000).catch(() => {}); } else await new Promise(r => setTimeout(r, 1000)); }
await page.waitForTimeout(6000);
await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; }
  JAX.camHook = (cam, P) => { const a = P.yaw, s = Math.sin(a), c = Math.cos(a), p = P.pos; cam.position.set(p.x - s * 8, p.y + 4.2, p.z - c * 8); cam.lookAt(p.x + s * 16, p.y + 2.2, p.z + c * 16); cam.fov = 55; cam.updateProjectionMatrix(); }; });
await page.waitForTimeout(2500);
const tag = `${hero}_${kind}_${mode.replace('+', '').toLowerCase()}`; await page.screenshot({ path: path.join(out, `red_${tag}.png`) });
const st = await page.evaluate(() => { const S = JAX.scene, R = JAX.renderer, hx = c => c && c.getHexString ? '#' + c.getHexString() : null, L = [];
  S.traverse(o => { if (o.isLight && o.visible && o.intensity > 0) L.push([o.type, hx(o.color), +o.intensity.toFixed(2), o.groundColor ? hx(o.groundColor) : '', o.name || '']); });
  const K = JAX.KL; return { char: JAX.charId || null, lights: L.slice(0, 40), nLights: L.length, fog: S.fog && [hx(S.fog.color), S.fog.density || S.fog.near], bg: S.background && S.background.isColor ? hx(S.background) : (S.background ? 'tex' : null),
    envI: S.environmentIntensity, tm: R.toneMapping, tme: R.toneMappingExposure, warm: K.warm && K.warm.toArray().map(v => +v.toFixed(3)), sat: K.sat, exp: K.exposure, vig: K.vig, flt: K.flt && K.flt.mode,
    dpr: devicePixelRatio, canvas: [R.domElement.width, R.domElement.height], bodyCls: document.body.className, htmlCls: document.documentElement.className }; });
console.log(tag, JSON.stringify(st));
fs.writeFileSync(path.join(out, `red_${tag}.json`), JSON.stringify(st, null, 1));
await browser.close(); srv.kill();
