// tools/w1pkshot.mjs -- `node tools/w1pkshot.mjs <out-prefix> [--night|--day]`: World 1 pads PARTS SHEET frames (?sb=w1parts): each row on its shelf + a close-up of
// every part, then prints each part's draws / tris and the programs linked in play (renderer.info.programs before / after the sheet was built).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7600 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const QS = (process.argv.find(a => a.startsWith('--qs=')) || '').slice(5), ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7), OUT = process.argv[2], NIGHT = process.argv.includes('--night'), DAY = process.argv.includes('--day'), sfx = NIGHT ? '_night' : DAY ? '_day' : '';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const p = await (await b.newContext({ viewport: { width: 560, height: 560 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200)));
    await p.addInitScript(() => { try { localStorage.setItem('jax.minimap', '0'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1parts&go=1&noacct${QS ? '&' + QS : ''}`);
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
    /* per part: [distance, height of the eye over the part, look height] -- the undersides from the side, a touch below (the far city behind, not the bright sky) */
    const VIEW = { deck: [17, 9, 0], bridge: [6, 3.2, -.2], holoPost: [3.6, 1.8, 1.6], holoPanel: [3.4, .6, 0], edgeStrip: [3, 1.2, 0], segment: [6.5, 5, .3], keel: [12, -1.2, -3], thruster: [4.2, -.6, -1], plume: [9, -1.5, -5], pod: [4.4, -.6, -1.4], well: [6, 4, -.6], ringBeam: [12, 3, 5], fin: [8, 2.5, 3.2], tier: [11, 6, .5], walkway: [8, 4, -.3] };
    if (!ONLY || ONLY.includes('parts')) for (const s of info.sheet) { const up = ['keel', 'thruster', 'plume', 'pod', 'well'].includes(s.id) ? 8 : ['rimBlock', 'rimCorner', 'innerRing'].includes(s.id) ? 1.7 : 0, [d, h, lk] = VIEW[s.id] || [5.5, 2.6, .6];
      await cam([s.at[0] + d * .5, oy + up + h, s.at[1] + d * .87], [s.at[0], oy + up + lk, s.at[1]]); await W(700); await p.screenshot({ path: `${OUT}_part_${s.id}${sfx}.png` }); }
    const asm = await p.evaluate(() => JAX.w1pk.asm()); console.log(JSON.stringify({ asm }));
    const AV = { rimSide: [11, 4, -.5], cornerHolo: [8, 2.5, 2.4], thrusterUnit: [9, -1, -4], bridgeRun: [17, 8, 0], tierRing: [30, 14, 0], launchCore: [26, 10, 9], finMount: [12, 4, 4], segmentRing: [15, 11, 0], walkSteps: [26, 12, -2], underCluster: [11, -1, -3], launcher: [9, 4, 1] };
    if (!ONLY || ONLY.includes('asm')) for (const s of asm) { const [d, h, lk] = AV[s.id] || [10, 4, 0], ox2 = s.id === 'bridgeRun' ? 10 : s.id === 'walkSteps' ? 14 : 0;
      for (const ph of [1.2, 3.4]) { await cam([s.at[0] + ox2 + d * .5, oy + s.up + h, s.at[1] + d * .87], [s.at[0] + ox2, oy + s.up + lk, s.at[1]]); await W(ph === 1.2 ? 900 : 2600); await p.screenshot({ path: `${OUT}_asm_${s.id}_${ph === 1.2 ? 'a' : 'b'}${sfx}.png` }); } }
    console.log(JSON.stringify({ kitCompilesInPlay: await p.evaluate(() => (JAX.CPROG ? JAX.CPROG.log : []).filter(r => /w1 kit|w1padkit|w1pk/.test(JSON.stringify(r)))), allLog: await p.evaluate(() => (JAX.CPROG ? JAX.CPROG.log : []).map(r => r.slice(0, 4))), allInPlay: await p.evaluate(() => JAX.CPROG ? JAX.CPROG.n : null), warmOn: await p.evaluate(() => JAX.w1pk.warmOn()) }));
    const prog2 = await p.evaluate(() => JAX.renderer.info.programs.length);
    console.log(JSON.stringify({ programsAfterShots: prog2, sheet: info.sheet }));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1pkshot:', e.message); srv.kill(); process.exit(1); });
