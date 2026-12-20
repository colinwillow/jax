// tools/lchtrace.mjs -- `node tools/lchtrace.mjs <out.json> [--qs=sb=world1] [--ids=a,b]`: the launcher STUTTER trace. Boots the game headless, puts her on
// each launcher (LCH.snap: she stands on its deck, it fires itself), records every rendered frame of the flight + 30 after (JAX.lch.LCH.trace: her hips on
// screen, the camera, the flight's state) and writes them all to <out.json>.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7600 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const OUT = process.argv[2] || 'lchtrace.json', QS = arg('qs') || 'sb=world1', IDS = arg('ids') ? arg('ids').split(',') : null;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 420, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200)));
    await p.addInitScript(() => { try { localStorage.setItem('jax.minimap', '0'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?${QS}&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.lch && JAX.lch.LCH.list.length && JAX.sess && !JAX.sess.sel() && !(JAX.WARMUP && JAX.WARMUP.hold))).catch(() => false)) break; await W(1000); }
    console.error('in play after', Math.round((Date.now() - t0) / 1000), 's'); await W(3000);
    const ids = await p.evaluate(() => JAX.lch.LCH.list.filter(L => L.live).map(L => L.id)); console.error('launchers', ids.join(' '));
    const out = {};
    for (const id of ids) { if (IDS && !IDS.some(x => id.endsWith(x))) continue;
      await p.evaluate(id => { const L = JAX.lch.LCH; L.F = null; L.lock = null; L.trace = []; L.trace.tail = 0; L.snap = L.list.find(q => q.id === id); }, id);
      let fired = false; for (let i = 0; i < 400; i++) { const s = await p.evaluate(() => { const L = JAX.lch.LCH; return { F: !!L.F, n: L.trace.length, tail: L.trace.tail }; }); if (s.F) fired = true; if (fired && !s.F && s.tail <= 0) break; if (!fired && i === 40) await p.evaluate(id => JAX.lch.fire(id), id); /* (the snap didn't fire it: a tilted / gravity-frame deck) fired from its deck directly */ if (!fired && i > 80) break; await W(100); }
      const r = await p.evaluate(() => ({ tr: JAX.lch.LCH.trace.slice(), last: JAX.lch.last(), err: JAX.lch.LCH.err })); out[id] = r; console.error(id, 'fired', fired, 'frames', r.tr.length, JSON.stringify(r.last));
      await p.evaluate(() => { JAX.lch.LCH.trace = null; }); await W(1500); }
    writeFileSync(OUT, JSON.stringify(out));
  } finally { await b.close(); srv.kill(); } })();
