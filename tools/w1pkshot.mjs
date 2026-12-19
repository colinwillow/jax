// tools/w1pkshot.mjs -- `node tools/w1pkshot.mjs <out-prefix> [--night|--day]`: World 1 pads PARTS SHEET frames (?sb=w1parts): each row on its shelf + a close-up of
// every part, then prints each part's draws / tris and the programs linked in play (renderer.info.programs before / after the sheet was built).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7600 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2], NIGHT = process.argv.includes('--night'), DAY = process.argv.includes('--day'), sfx = NIGHT ? '_night' : DAY ? '_day' : '';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const p = await (await b.newContext({ viewport: { width: 560, height: 560 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200)));
    await p.addInitScript(() => { try { localStorage.setItem('jax.minimap', '0'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1parts&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.w1pk && JAX.w1pk.W1PK.built && JAX.sess && !JAX.sess.sel() && !(JAX.WARMUP && JAX.WARMUP.hold))).catch(() => false)) break; await W(1000); }
    if (NIGHT || DAY) { console.error('time', await p.evaluate(m => JAX.w1pk.time(m), NIGHT ? 'NIGHT' : 'DAY')); await W(6000); }
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); for (const c of document.querySelectorAll('canvas')) if (c !== JAX.renderer.domElement) c.style.display = 'none'; });
    await W(3000);
    const cam = (e, l) => p.evaluate(([e, l]) => { JAX.camHook = c => { c.position.set(...e); c.lookAt(...l); c.updateMatrixWorld(); }; }, [e, l]);
    const info = await p.evaluate(() => ({ sheet: JAX.w1pk.sheet(), O: JAX.w1pk.W1PK.O.toArray(), err: JAX.w1pk.err(), progs: JAX.renderer.info.programs.length, prog0: JAX.w1pk.W1PK.prog0 }));
    console.log(JSON.stringify({ err: info.err, programsAtBuild: info.prog0, programsNow: info.progs }));
    const [ox, oy, oz] = info.O, rows = ['start', 'saucer', 'launcher'];
    for (const [ri, r] of rows.entries()) { const L = info.sheet.filter(s => s.row === r), x0 = L[0].at[0], x1 = L[L.length - 1].at[0], z = oz + ri * 22, mid = (x0 + x1) / 2, span = x1 - x0 + 14;
      await cam([mid, oy + span * .38, z + span * .62], [mid, oy + 1, z]); await W(900); await p.screenshot({ path: `${OUT}_row_${r}${sfx}.png` }); }
    for (const s of info.sheet) { const big = s.id === 'deck' ? 2.4 : ['keel', 'tier', 'bridge', 'walkway', 'segment', 'ringBeam'].includes(s.id) ? 1.4 : ['edgeStrip', 'holoPost', 'holoPanel', 'thruster', 'pod', 'lchCheek', 'rimCorner', 'tierBlock'].includes(s.id) ? .6 : 1, up = ['keel', 'thruster', 'plume', 'pod', 'well'].includes(s.id) ? 8 : 0, d = 7 * big;
      const lift = ['keel', 'thruster', 'plume', 'pod'].includes(s.id) ? -d * .25 : d * .45;   /* the undersides: seen from below */
      await cam([s.at[0] + d * .55, oy + up + lift + 1.5, s.at[1] + d], [s.at[0], oy + up + (s.id === 'ringBeam' ? 4 : s.id === 'fin' ? 3 : 0.6), s.at[1]]); await W(700); await p.screenshot({ path: `${OUT}_part_${s.id}${sfx}.png` }); }
    const prog2 = await p.evaluate(() => JAX.renderer.info.programs.length);
    console.log(JSON.stringify({ programsAfterShots: prog2, sheet: info.sheet }));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1pkshot:', e.message); srv.kill(); process.exit(1); });
