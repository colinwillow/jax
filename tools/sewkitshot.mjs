// SEWER KIT frames + numbers (src/01d_sewkit.js): node tools/sewkitshot.mjs [label] [--only=<name part>] [--dsf=2] [--map=1]
// --authored=1 adds a frame inside the original 01c section (--light=0 / 1 forces SEWER LIGHT GEOMETRY). --kit=gallery builds the GALLERY too (each piece on its own). Headless iPhone 13 (LOW by phone default), ?sb=sewer. After jack-in: the kit's numbers (pieces, instances, lamps, statics, draws / tris of the sewer),
// then, for every piece (SEWER KIT: GO TO), she is put in it, the sewer camera settles, and a frame is taken from her eye:
// images/feedback/sewkit_<label>_<nn>_<piece>.jpg. --map=1 adds a top-down map of the run + the gallery (the sewer alone, cut at y -3, the city hidden).
// tools/sewkitshot_<label>.json: per frame the draws / ktris / programs.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', ONLY = arg('only'), KIT = arg('kit'), LIGHT = arg('light'), AUTH = arg('authored') === '1', DSF = +(arg('dsf') || 1), MAP = arg('map') === '1';
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const W = ms => new Promise(r => setTimeout(r, ms)); let code = 0;
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: DSF }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  if (LIGHT !== null) await page.addInitScript(l => { window.__light = l; }, LIGHT);
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.bots', '0'], ['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0']]) localStorage.setItem(k, v); if (window.__light !== undefined) localStorage.setItem('jax.sewklight', window.__light); } catch (e) {} });
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/?go=1&noacct&sb=sewer${KIT ? '&kit=' + KIT : ''}&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.sewkit && JAX.sewkit.stat())).catch(() => false)) break; await W(1000); }
  console.error(`[${label}] in play after ${Math.round((Date.now() - t0) / 1000)} s`); await W(4000);
  await page.addStyleTag({ content: '#fpschip, #spkc, #treschip, #pfbcard { display: none !important; }' });
  const info = await page.evaluate(() => ({ kit: JAX.sewkit.stat(), sew: JAX.sew.stat(), pieces: JAX.sewkit.SEWK.pieces.map(P => P.name), progs: JAX.renderer.info.programs.length }));
  console.log('kit', JSON.stringify(info.kit)); console.log('sewer', JSON.stringify(info.sew), 'programs', info.progs);
  const rows = []; const meas = () => page.evaluate(async () => { const R = JAX.renderer, inf = R.info; let calls = 0, tris = 0, f = 0; const r0 = inf.reset.bind(inf);
    inf.reset = function () { calls += inf.render.calls; tris += inf.render.triangles; f++; return r0(); }; await new Promise(r => setTimeout(r, 1500)); inf.reset = r0; f = Math.max(1, f);
    const P = JAX.player; return { draws: Math.round(calls / f), ktris: +(tris / f / 1000).toFixed(1), progs: R.info.programs.length, pos: [P.pos.x, P.pos.y, P.pos.z].map(v => +v.toFixed(1)) }; });
  if (AUTH) { await page.evaluate(() => { const P = JAX.player; P.pos.set(3.5, -12.7, -96); P.vel.set(0, 0, 0); P.yaw = Math.PI; window.__skh = setInterval(() => { P.pos.set(3.5, -12.7, -96); P.vel.set(0, 0, 0); P.yaw = Math.PI; }, 16); });
    await W(4000); const r = await meas(); const f = `images/feedback/sewkit_${label}_authored.jpg`; writeFileSync(path.join(root, f), await page.screenshot({ type: 'jpeg', quality: 84 })); console.log(`authored section ${r.draws} draws · ${r.ktris}k tris -> ${f}`); }
  for (let i = 0; i < info.pieces.length; i++) { if (AUTH && !ONLY) break; const nm = info.pieces[i]; if (ONLY && !nm.includes(ONLY)) continue;
    await page.evaluate(i => { const P = JAX.player; JAX.sewkit.go(i); clearInterval(window.__skh); const p = P.pos.clone(), y = P.yaw; window.__skh = setInterval(() => { P.pos.copy(p); P.vel.set(0, 0, 0); P.yaw = y; }, 16); }, i);
    await W(3500); const r = await meas(); r.piece = nm; rows.push(r);
    const f = `images/feedback/sewkit_${label}_${String(i).padStart(2, '0')}_${nm.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').toLowerCase()}.jpg`;
    writeFileSync(path.join(root, f), await page.screenshot({ type: 'jpeg', quality: 84 })); console.log(`${nm.padEnd(30)} ${String(r.draws).padStart(4)} draws · ${String(r.ktris).padStart(6)}k tris · ${r.progs} progs -> ${f}`); }
  if (MAP) for (const [nm, cx, cz, w] of [['map_run', 64, 24, 92], ['map_gallery', 0, 168, 74]]) {   /* the sewer group alone, orthographic, cut at y -3.2 (no ceilings), lit by a dim sky + its lamps */
    const url = await page.evaluate(([cx, cz, w]) => { const T = JAX.sewkit.THREE, R = JAX.renderer, G = JAX.sew.SEW.g, par = G.parent, S = new T.Scene(); S.background = new T.Color(0x0b0910);
      S.add(G); S.add(new T.HemisphereLight(0xc8c0e0, 0x302838, 2.2)); const asp = R.domElement.width / R.domElement.height, cam = new T.OrthographicCamera(-w * asp / 2, w * asp / 2, w / 2, -w / 2, 1, 400);
      cam.position.set(cx, 100, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, -13, cz); cam.updateMatrixWorld(); const clip = R.clippingPlanes, rt = R.getRenderTarget(), vis = G.visible;
      R.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), -3.2)]; R.setRenderTarget(null); G.visible = true; R.render(S, cam); const u = R.domElement.toDataURL('image/jpeg', .9);
      R.clippingPlanes = clip; par.add(G); G.visible = vis; R.setRenderTarget(rt); return u; }, [cx, cz, w]);
    const f = `images/feedback/sewkit_${label}_${nm}.jpg`; writeFileSync(path.join(root, f), Buffer.from(url.split(',')[1], 'base64')); console.log('map ->', f); }
  writeFileSync(path.join(root, 'tools', 'sewkitshot_' + label + '.json'), JSON.stringify({ label, info, rows, errs }, null, 1));
  if (errs.length) console.log('page errors:', JSON.stringify(errs.slice(0, 6)));
} catch (e) { console.error('sewkitshot:', e.message); code = 1; } finally { await browser.close(); srv.kill(); }
process.exit(code);
