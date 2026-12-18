// CHUNK STREAMING SPIKES (Colin's b2220 overlay: "spike 266 ms = Chunks 208"): node tools/chunkperf.mjs [label] [--secs=80] [--ls=JSON] [--rapier=DIR]
// The story city, her carried 12 m/s along the cityperf route (new chunks stream in), seeded. Per chunk built: its stage times (GENT: pre / city / mega / pieces / props /
// faces / hive / beacons+rails / appear0); per frame: the 'updateChunks' + 'updateAppear' ms. Prints the worst frames and the slowest stages. tools/chunkperf_<label>.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', SECS = +(arg('secs') || 80), LS = arg('ls') || '{}';
const port = 9600 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit && JAX.prof)).catch(() => false)) break; await W(1000); }
  await W(4000);
  if (process.argv.includes('--hives')) { const r = await page.evaluate(() => JAX.fightKit.hiveT(60)); console.log('HIVES', JSON.stringify(r)); throw 'done'; }
  await page.evaluate(() => { const J = JAX, P = J.player, start = P.pos.clone(), K = J.fightKit, F = window.__ck = { gens: [], lastAt: 0 }; let a = 0;
    const TELE = localStorage.getItem('jax.cktele') === '1'; let tk = 0; if (TELE) F.tele = setInterval(() => { tk++; start.x += tk % 2 ? 300 : -300; start.z -= 40; }, 12000);
    F.move = setInterval(() => { a += .05; const t = a * 12; P.pos.x = start.x + Math.sin(t / 60) * 40; P.pos.z = start.z - t; if (P.vel) P.vel.set(0, Math.min(0, P.vel.y), 0); P.yaw = Math.PI; }, 50);
    F.poll = setInterval(() => { const G = J.gent && J.gent.last; if (G && G.at !== F.lastAt && G.ms) { F.lastAt = G.at; F.gens.push(Object.fromEntries(Object.entries(G).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(1) : v]))); } }, 100);
    J.prof.start(); K.trace(true); });
  await W(SECS * 1000);
  const out = await page.evaluate(() => { const J = JAX, F = window.__ck; clearInterval(F.move); clearInterval(F.poll); clearInterval(F.tele); const tr = J.fightKit.trace(false); const R = J.prof.report();
    const ck = tr.map(f => { const o = { t: f.t, cpu: f.cpu, top: f.top.slice(0, 5) }; for (const s of f.top) { const [k, v] = s.split(' '); if (k === 'updateChunks') o.ch = +v; if (k === 'updateAppear') o.ap = +v; } return o; });
    return { dbg: window.__ckdbg || [], unl: (J.gent.unl || []).slice(-20), frames: tr.length, cpu: R.cpu, worstCh: ck.filter(f => f.ch).sort((a, b) => b.ch - a.ch).slice(0, 10), worstAp: ck.filter(f => f.ap).sort((a, b) => b.ap - a.ap).slice(0, 6), gens: F.gens, mx: R.mx }; });
  out.label = label; out.errs = errs.slice(0, 5);
  console.log(`[${label}] ${out.frames} frames · cpu ${JSON.stringify(out.cpu)} · chunks built ${out.gens.length}`);
  console.log('  worst updateChunks frames:'); for (const f of out.worstCh) console.log(`    ${f.ch} ms (frame cpu ${f.cpu}) @${f.t} ms: ${f.top.join(', ')}`);
  console.log('  worst updateAppear frames:'); for (const f of out.worstAp) console.log(`    ${f.ap} ms (frame cpu ${f.cpu}) @${f.t}`);
  const st = {}; for (const g of out.gens) for (const k in g) if (typeof g[k] === 'number' && !['at', 'cells', 'ms', 'w'].includes(k)) { st[k] = st[k] || []; st[k].push(g[k]); }
  console.log('  chunk stages (max / avg ms over chunks):', Object.entries(st).map(([k, v]) => k + ' ' + Math.max(...v).toFixed(0) + '/' + (v.reduce((a, b) => a + b, 0) / v.length).toFixed(0)).join(', '));
  console.log('  slowest chunks:', out.gens.sort((a, b) => b.ms - a.ms).slice(0, 5).map(g => g.id + ' ' + g.ms + ' ms ' + JSON.stringify(Object.fromEntries(Object.entries(g).filter(([k, v]) => typeof v === 'number' && v > 4 && !['at', 'ms', 'cells'].includes(k))))).join(' | '));
  console.log('  big steps:', JSON.stringify(out.dbg).slice(0, 2500));
  console.log('  unloads:', JSON.stringify(out.unl).slice(0, 600));
  if (errs.length) console.log('  page errors:', errs.slice(0, 3).join(' || '));
  writeFileSync(path.join(root, 'tools', `chunkperf_${label}.json`), JSON.stringify(out, null, 1));
} catch (e) { if (e !== 'done') console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
