// MATCH BY INPUT (11_net NETIN), headless: node tools/matchintest.mjs   (needs python3 + the `websockets` module for the local relay)
// A local ROBITS-protocol relay (tools/matchin_relay.py) + 4 pages: A = KBM / ON (hosts), B = TOUCH / ON (must NOT join A: hosts its own),
// C = KBM / ON (joins A), D = TOUCH / OFF (A is input-matched KBM -> refused; joins B). Prints each page's room + the chip text.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), port = 9600 + Math.floor(Math.random() * 90), rp = port + 100;
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }), rel = spawn('python3', [path.join(root, 'tools/matchin_relay.py'), String(rp), '/dev/null'], { stdio: 'inherit' });
await new Promise(r => setTimeout(r, 1200));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const mk = async (name, inp, on) => { const p = await b.newPage({ viewport: { width: 360, height: 260 } }); p.on('pageerror', e => console.log(name, 'pageerror', e.message));
  await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
  await p.goto(`http://localhost:${port}/index.html?go=1&noacct&net=${encodeURIComponent('ws://127.0.0.1:' + rp)}&srv=robits`);
  await p.waitForFunction(() => window.JAX && JAX.netin && window.LOADDONE, null, { timeout: 600000, polling: 500 });
  await p.evaluate(([inp, on]) => { JAX.netin.set(inp); JAX.netin.NETIN.on = on; }, [inp, on]); return { name, p }; };
const st = P => P.p.evaluate(() => ({ room: JAX.NET.on ? JAX.NET.room : null, pub: !!JAX.NET.pub, inp: JAX.netin.NETIN.kind, roomInp: JAX.netin.room(), chip: JAX.netin.status() }));
const quick = async (P, waitMs) => { await P.p.evaluate(() => JAX.netin.quick('ffa4')); for (let t = 0; t < waitMs / 500; t++) { await P.p.waitForTimeout(500); const s = await st(P); if (s.room && !/QUICK MATCH/.test(s.chip)) break; } await P.p.waitForTimeout(2500); };
const [A, B, C, D] = await Promise.all([mk('A', 'kbm', true), mk('B', 'touch', true), mk('C', 'kbm', true), mk('D', 'touch', false)]);
console.log('booted'); await quick(A, 20000); await quick(B, 20000); await quick(C, 20000); await quick(D, 20000); await A.p.waitForTimeout(3000);
const R = {}; for (const P of [A, B, C, D]) R[P.name] = await st(P); console.log(JSON.stringify(R, null, 1));
const ok = R.A.room && R.C.room === R.A.room && R.B.room && R.B.room !== R.A.room && R.D.room === R.B.room; console.log(ok ? 'MATCH BY INPUT: PASS' : 'MATCH BY INPUT: FAIL');
await b.close(); srv.kill(); rel.kill();
