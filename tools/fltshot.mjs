// FILTER (look.js fltPass / 05zh) frames + cost, headless: node tools/fltshot.mjs <outdir> <DAY|NIGHT>
// Boots the city, fixes a city camera and a close one of her, shoots OFF / CRT / PIXEL 3 / PIXEL 6 + 16 colours + outlines, and times frames per mode.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true }); const tod = process.argv[3] || 'DAY';
const port = 9900 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dev = { ...createRequire(import.meta.url)('playwright').devices['iPhone 13'] }; delete dev.defaultBrowserType; if (process.env.DSF) dev.deviceScaleFactor = +process.env.DSF;
const page = await (await browser.newContext(dev)).newPage();
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (/filter|shader|error/i.test(m.text())) console.log('console:', m.text().slice(0, 300)); });
await page.addInitScript(t => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.time2', t); } catch (e) {} }, tod);
await page.goto(`http://localhost:${port}/index.html?go=1&x=${Date.now()}`);
const tmo = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('tmo'), ms))]);
for (let w = 0, t0 = Date.now(); w < 900; w++) { if (w % 30 === 0) console.log('wait', w, Math.round((Date.now() - t0) / 1000));   /* a headless boot sometimes wedges before the first evaluate: reload after 4 min */
  const ok = await tmo(page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.KL && JAX.KL.flt)).catch(() => false), 20000);
  if (ok === true) break; if (Date.now() - t0 > 240000) { console.log('reload'); t0 = Date.now(); await tmo(page.reload(), 60000).catch(() => {}); } else await new Promise(r => setTimeout(r, 1000)); }
console.log('booted', Date.now()); await page.waitForTimeout(6000);
const hide = () => page.evaluate(() => { const f = () => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } }; f(); if (!window._fh) window._fh = setInterval(f, 50); });
const view = v => page.evaluate(v => { const J = window.JAX; J.camHook = (cam, P) => { const a = P.yaw, s = Math.sin(a), c = Math.cos(a), p = P.pos;
  if (v === 'city') { cam.position.set(p.x - s * 8, p.y + 4.2, p.z - c * 8); cam.lookAt(p.x + s * 16, p.y + 2.2, p.z + c * 16); cam.fov = 55; }
  else { cam.position.set(p.x + s * 2.1 + c * .5, p.y + 1.45, p.z + c * 2.1 - s * .5); cam.lookAt(p.x, p.y + 1.05, p.z); cam.fov = 40; } cam.updateProjectionMatrix(); }; }, v);
const set = o => page.evaluate(o => { const { afog, ...f } = o; if (window.JAX.afog) window.JAX.afog.AFOG.mode = afog || 'OFF'; Object.assign(window.JAX.KL.flt, f); }, o);   /* afog: the ATMOS FOG mode (05zj) for that shot, else OFF */
const MODES = [['off', { mode: 'OFF' }], ['crt', { mode: 'CRT', crtK: .5, scan: 3, curve: true, ghost: false }], ['px3', { mode: 'PIXEL', px: 3, pal: 0, outl: false }],
  ['px6pal16out', { mode: 'PIXEL', px: 6, pal: 16, dith: true, outl: true }], ['toon3', { mode: 'TOON', tBands: 3, tOut: true, tW: 1, tRim: true }], ['toon2w2', { mode: 'TOON', tBands: 2, tOut: true, tW: 2, tRim: true }], ['tooncrt', { mode: 'TOON+CRT', tBands: 3, tOut: true, tW: 1, tRim: true, crtK: .5, scan: 3, curve: true, ghost: false, blend: 1 }], ['tooncrt25', { mode: 'TOON+CRT', tBands: 3, tOut: true, tW: 1, tRim: true, crtK: .5, scan: 3, curve: true, ghost: false, blend: .25 }], ['tooncrt50', { mode: 'TOON+CRT', tBands: 3, tOut: true, tW: 1, tRim: true, crtK: .5, scan: 3, curve: true, ghost: false, blend: .5 }], ['crtflat', { mode: 'CRT', crtK: .5, scan: 3, curve: false, ghost: false }], ['tooncrtflat', { mode: 'TOON+CRT', tBands: 3, tOut: true, tW: 1, tRim: true, crtK: .5, scan: 3, curve: false, ghost: false }], ['fogoff', { mode: 'OFF', afog: 'OFF' }], ['fogcheap', { mode: 'OFF', afog: 'CHEAP' }], ['foghigh', { mode: 'OFF', afog: 'HIGH' }], ['fogtooncrt', { mode: 'TOON+CRT', tBands: 3, tOut: true, tW: 1, tRim: true, crtK: .5, scan: 3, curve: true, ghost: false, blend: 1, afog: 'HIGH' }]].filter(m => !process.env.MODES || process.env.MODES.split(',').includes(m[0]));
const ms = async () => { const r = await page.evaluate(() => new Promise(r => { const K = window.JAX.KL, out = []; let k = 0;
  const go = () => { const B = { n: 8 }; K.fltBench = B; const w = () => { if (B.ms != null) { out.push(B.ms); if (++k < 3) setTimeout(go, 300); else r(out); } else requestAnimationFrame(w); }; requestAnimationFrame(w); }; go(); }));
  r.sort((a, b) => a - b); return +r[1].toFixed(1); };
const res = {};
for (const v of ['city', 'cyan']) { await view(v);
  for (const [n, o] of MODES) { await set(o); await page.waitForTimeout(1500); await hide(); await page.screenshot({ path: path.join(out, `${tod.toLowerCase()}_${v}_${n}.png`) }); console.log('shot', v, n);
    if (v === 'city') { await page.waitForTimeout(300); res[n] = await ms(); } } }
await set({ mode: 'CRT', ghost: true }); await page.waitForTimeout(800); res.crtGhost = await ms();
await set({ mode: 'PIXEL', px: 3, pal: 64, outl: true }); await page.waitForTimeout(800); res.px3pal64out = await ms();
const info = await page.evaluate(() => { const c = document.querySelector('canvas'); return { canvas: [c.width, c.height], dpr: devicePixelRatio }; });
console.log(tod, JSON.stringify({ frameMs: res, info }));
await browser.close(); srv.kill();
