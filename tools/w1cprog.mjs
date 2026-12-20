// tools/w1cprog.mjs [sb] -- the 'w1cube' cell family's IN-PLAY compiles (JAX.CPROG) in a sandbox: after the loader, lay a big patch of w1cube cells beside her
// (enough to grow the shard past its first size), draw a few seconds (the shadow pass too), and print every program linked in play since.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7900 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms)), SB = process.argv[2] || 'w1cube', XQ = process.argv[3] || '';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const p = await (await b.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 })).newPage(); p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200)));
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=${SB}&go=1&noacct${XQ}`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev)).catch(() => false)) break; await W(1000); }
    await W(12000); const ev = s => p.evaluate(s => window.__ev(s), s);
    const n0 = await ev('JAX.CPROG.n'); console.log(JSON.stringify({ sb: SB, warm: await ev('!!W1C.warmG || W1C.warmOn'), inPlayBefore: n0 }));
    await ev(`(() => { w1cFam(); const P = player, sid = nextSid++; ANCHSID.add(sid); const i0 = Math.floor((P.pos.x + 3) / CELL), j0 = Math.floor((P.pos.y) / CELL), k0 = Math.floor(P.pos.z / CELL); let n = 0;
      for (let i = 0; i < 24; i++) for (let j = 0; j < 6; j++) for (let k = -12; k < 12; k++) { addCell(i0 + i, j0 + j, k0 + k, 0x8a72b8, sid, 'w1cube'); n++; } cellsDirty(); return n; })()`);
    await W(6000); await ev(`(() => { const P = player; explode(new THREE.Vector3(P.pos.x + 6, P.pos.y + 2, P.pos.z), 4, 1); return 0; })()`); await W(6000);
    const r = await ev(`JSON.stringify({ shards: [...SHARDS.entries()].filter(([k]) => k.startsWith('w1cube')).map(([k, m]) => k + ':' + m.count + '/' + m.instanceMatrix.count), n: JAX.CPROG.n, log: JAX.CPROG.log.slice(-8).map(x => String(x).slice(0, 110)) })`); const R = JSON.parse(r);
    console.log(JSON.stringify({ shards: R.shards, newInPlay: R.n - n0, log: R.log.slice(-(R.n - n0) || 0) })); }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error(e.message); srv.kill(); process.exit(1); });
