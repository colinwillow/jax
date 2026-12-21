// CITY FRAME ROUTE (Colin, 2449: '~15 FPS just running round the city'): node tools/cityroute.mjs <label> [--ls='{...}'] [--rapier=DIR] -- 8 fixed points round the spawn, 3 s each, the 12f FRAME meter (draws scene / shadow / other, tris, cpu, top systems). First line kept from the compile probe:
// FIRST-USE COMPILE PROBE (Colin, b2290: "a big PAUSE every time something new appears -- a new weapon, a big shot, a new enemy"): node tools/compileprobe.mjs <label> [--root=DIR] [--rapier=DIR]
// The story city (iPhone-13 LOW), after the loader: each EVENT in turn (equip + fire every weapon 1.2 s; spawn a flyer, a wasp, a mech, a floater/octo; a big blast),
// counting the shader programs LINKED (gl.linkProgram) during it, their ms, and the worst frame. Prints the total compiled in play. tools/compileprobe_<label>.json
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), label = process.argv[2] || 'run', LS = arg('ls') || '{}';
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__cp = { n: 0, ms: 0, fr: [] }; for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) { const lp = P.linkProgram; P.linkProgram = function (...x) { const t = performance.now(); const r = lp.apply(this, x); G.n++; G.ms += performance.now() - t; return r; }; }
    let l = 0; const tk = n => { requestAnimationFrame(tk); if (l) G.fr.push(n - l); l = n; }; requestAnimationFrame(tk); }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.cprobe)).catch(() => false)) break; await W(1000); }
  await W(12000);
  const route = arg('quick') ? [[0, 0]] : [[0, 0], [40, 0], [80, -40], [40, -80], [0, -120], [-40, -80], [-60, -30], [-20, 20]];
  await page.evaluate((court) => { const P = JAX.player; window.__o = [P.pos.x, P.pos.z]; if (court && JAX.court) { const S = JAX.court.spots(); window.__o = [S.guns[0][0] + 4, S.guns[0][1] + 6]; } JAX.camHook = (c, Pl) => { Pl.vel.x = Pl.vel.z = 0; Pl.hp = 999; }; }, !!arg('court'));
  const rows = [];
  for (let i = 0; i < route.length; i++) { const [dx, dz] = route[i];
    await page.evaluate(([dx, dz]) => { const P = JAX.player; P.pos.set(__o[0] + dx, 30, __o[1] + dz); P.vel.set(0, 0, 0); }, [dx, dz]); await W(2500);
    const S = []; for (let t = 0; t < 6; t++) { await page.evaluate(t => { JAX.player.yaw = t / 6 * Math.PI * 2; }, t); await W(500); S.push(await page.evaluate(() => JAX.frame())); if (arg('shot') && (i === 0 || i === 2) && (t === 0 || t === 3)) { await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const tx = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS|FRAME/.test(tx)) d.style.visibility = 'hidden'; } }); await page.screenshot({ path: path.join(arg('shot'), `${label}_p${i}_y${t}.png`) }); } }
    const m = k => Math.round(S.reduce((a, s) => a + s[k], 0) / S.length), top = {}; for (const s of S) for (const [k, v] of s.top) top[k] = (top[k] || 0) + v / S.length;
    const r = { pt: i, draws: m('draws'), scene: m('scene'), shadow: m('shadow'), other: m('other'), ktris: Math.round(m('tris') / 1000), cpu: +(S.reduce((a, s) => a + s.cpu, 0) / S.length).toFixed(1), top };
    if (i === 0 || i === 2 || i === 5) { const w = await page.evaluate(() => JAX.frameWho()); r.who = w.slice(0, 25); console.log('  renders ' + JSON.stringify(await page.evaluate(() => JAX.frameRenders()))); console.log('  who pt ' + i + ' renders/frame ' + JSON.stringify(await page.evaluate(() => JAX.frame().renders)) + ' ' + JSON.stringify(w.slice(0, 25))); }
    rows.push(r); console.log('  pt ' + i + ' ' + JSON.stringify({ ...r, top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ') })); }
  const av = k => Math.round(rows.reduce((a, r) => a + r[k], 0) / rows.length), top = {}; for (const r of rows) for (const [k, v] of Object.entries(r.top)) top[k] = (top[k] || 0) + v / rows.length;
  const info = await page.evaluate(() => ({ low: JAX.MEMSAFE && JAX.MEMSAFE.low, progs: JAX.renderer.info.programs.length, geo: JAX.renderer.info.memory.geometries, pr: JAX.renderer.getPixelRatio(), shadows: JAX.renderer.shadowMap.enabled, lights: (() => { let n = 0; JAX.scene.traverse(o => { if (o.isLight && o.visible) n++; }); return n; })() }));
  const sum = { label, ...info, draws: av('draws'), scene: av('scene'), shadow: av('shadow'), other: av('other'), ktris: av('ktris'), cpu: +(rows.reduce((a, r) => a + r.cpu, 0) / rows.length).toFixed(1), top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => [k, +v.toFixed(2)]) };
  console.log(`[${label}] MEAN ` + JSON.stringify(sum)); writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), `cityroute_${label}.json`), JSON.stringify({ sum, rows, errs }, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
