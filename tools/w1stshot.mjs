// tools/w1stshot.mjs -- `node tools/w1stshot.mjs [outdir]`: WORLD 1 KIT #1, the slab + street PARTS SHEET (?sb=w1street), headless (swiftshader, 390 x 844 at 2x
// for the phone frames, and a 1280 x 720 landscape for the sheet views). Frames: the whole shelf, the street parts close, the slab edge, the underside from
// below -- each DAY and NIGHT -- + each part's draws / tris (JAX.w1sk.sheet()) and the scene pass's totals. Writes <outdir>/w1stshot.json + PNGs
// (default images/world1/kit/street/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), OUT = process.argv[2] || join(ROOT, 'images/world1/kit/street'), PORT = 7300 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const VIEWS = { shelf: [[76, 26, -48], [76, 2, 0]], streetA: [[17, 7, -12], [17, 0, 0]], streetB: [[64, 7, -12], [64, 0, 0]], edge: [[99, 2.4, 9.5], [99, 1.6, 0]], under: [[131, 3.5, -9], [131, 7.5, 0]] };
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { errors: [] };
  try { const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 160))); p.on('console', m => { if (/w1street/.test(m.text())) R.errors.push(m.text().slice(0, 160)); });
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1street&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1sk && JAX.w1sk.W1SK.built)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    await ev(`(() => { JAX.dt = 1 / 30; const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
      window.__fr = n => new Promise(res => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }); try { document.querySelectorAll('div, button, img, svg, span').forEach(e => e.style.visibility = 'hidden'); document.querySelectorAll('canvas').forEach(e => e.style.visibility = 'visible'); } catch (e) {}   /* the HUD off: the parts only */ return 1; })()`);
    R.sheet = await ev('JAX.w1sk.sheet()'); R.programs0 = await ev('renderer.info.programs.length'); R.views = {};
    for (const night of [false, true]) { await ev(`(async () => { JAX.w1sk.night(${night}); await __fr(40); return 1; })()`);
      for (const [k, [cp, lk]] of Object.entries(VIEWS)) { await ev(`(async () => { const O = JAX.w1sk.W1SK.O; JAX.camHook = cam => { cam.position.set(${cp}).add(new THREE.Vector3(...O)); cam.lookAt(new THREE.Vector3(${lk}).add(new THREE.Vector3(...O))); }; await __fr(12); return 1; })()`);
        const n = k + (night ? '_night' : '_day'); await p.screenshot({ path: join(OUT, n + '.png') }); R.views[n] = await ev('({ draws: __dr.calls, tris: __dr.tris })'); } }
    /* EACH PART on its own: a camera framed on its size (under parts from below, the edge from its face), 560 x 560, day + night */
    await p.setViewportSize({ width: 560, height: 560 }); R.parts = {};
    for (const night of [false, true]) { await ev(`(async () => { JAX.w1sk.night(${night}); await __fr(30); return 1; })()`);
      for (const e of R.sheet) { const hang = ['underTier', 'strut', 'underLight', 'thruster'].includes(e.id), edge = e.id === 'edgeBlock' || e.id === 'edgeCap', sz = Math.max(...e.size), d = sz * 1.25 + 1.6;
        const yc = hang ? 9 - e.size[1] / 2 : edge ? (e.id === 'edgeBlock' ? 1.5 : 3.1) : e.size[1] * .5, c = [e.x, yc, 0];
        const cp = hang ? [c[0] + d * .45, c[1] - d * .55, c[2] - d * .7] : edge ? [c[0] + d * .45, c[1] + d * .3, c[2] + d * .85] : [c[0] + d * .5, c[1] + d * .55, c[2] - d * .7];
        await ev(`(async () => { const O = JAX.w1sk.W1SK.O; JAX.camHook = cam => { cam.position.set(${cp}).add(new THREE.Vector3(...O)); cam.lookAt(new THREE.Vector3(${c}).add(new THREE.Vector3(...O))); }; await __fr(8); return 1; })()`);
        const n = 'part_' + e.id + (night ? '_night' : '_day'); await p.screenshot({ path: join(OUT, n + '.png') }); } }
    /* the SUB-ASSEMBLIES, each framed (the bay from below, the edge run from its face) */
    R.subs = await ev('JAX.w1sk.subs()');
    for (const night of [false, true]) { await ev(`(async () => { JAX.w1sk.night(${night}); await __fr(30); return 1; })()`);
      for (const e of R.subs) { const sz = Math.max(e.size[0], e.size[2]), d = sz * .95 + 3, c = [e.x, e.id === 'bay' ? e.y - 6 : e.id === 'edgeRun' ? 1 : 0, e.z];
        const cp = e.id === 'bay' ? [c[0] + d * .5, c[1] - d * .55, c[2] - d * .6] : e.id === 'edgeRun' ? [c[0] + d * .3, c[1] + d * .2, c[2] + d * .75] : [c[0] + d * .45, c[1] + d * .6, c[2] - d * .6];
        await ev(`(async () => { const O = JAX.w1sk.W1SK.O; JAX.camHook = cam => { cam.position.set(${cp}).add(new THREE.Vector3(...O)); cam.lookAt(new THREE.Vector3(${c}).add(new THREE.Vector3(...O))); }; await __fr(8); return 1; })()`);
        await p.screenshot({ path: join(OUT, 'sub_' + e.id + (night ? '_night' : '_day') + '.png') }); } }
    R.programs1 = await ev('renderer.info.programs.length'); R.err = await ev('W1SK.err');
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, 'w1stshot.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); } })().catch(e => { console.error('w1stshot:', e.message); srv.kill(); process.exit(1); });
