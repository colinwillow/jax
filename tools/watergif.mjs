// WATER JET (12r_water) GIF, headless: node tools/watergif.mjs <outdir> [frames]
// ?sb=tunnel: three golems (tough) + a barrel + 7 sown seeds ahead of her. The FLAMETHROWER sets the golems on fire first, then the WATER JET puts them out
// (shoved / knocked over), douses the barrel + the scorch, and waters the seeds until they sprout. Frames every ~0.6 s -> <outdir>/water.gif. Prints JAX.water.stat().
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execFileSync } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), N = +(process.argv[3] || 36); fs.mkdirSync(path.join(out, 'f'), { recursive: true });
const port = 9900 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 540, height: 400 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|flame|water/.test(t) && !/LD /.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.flame && JAX.player && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log('STEP booted'); await p.waitForTimeout(5000);
// (01b ugStart moves her again beside the nearest REAL manhole once its chunk exists: wait for that hop before setting the scene up)
{ const me0 = await p.evaluate(() => JAX.flame.stat().me.join()); for (let t = 0; t < 40; t++) { await p.waitForTimeout(1000); if (await p.evaluate(() => JAX.flame.stat().me.join()) !== me0) break; } await p.waitForTimeout(2000); }
const r = {}; r.setup = await p.evaluate(() => { const P = JAX.player, C = JAX.camera, f = new P.pos.constructor(); C.getWorldDirection(f); f.y = 0; f.normalize(); const s = { x: -f.z, z: f.x };
  const h0 = [P.pos.x, P.pos.z]; window.__god = setInterval(() => { P.pos.x = h0[0]; P.pos.z = h0[1]; P.hp = Math.max(P.hp, 30); JAX.flame.FLM.fuel = Math.max(JAX.flame.FLM.fuel, .5); JAX.water.WTR.tank = Math.max(JAX.water.WTR.tank, .5); }, 200);
  const at = (d, o) => [P.pos.x + f.x * d + s.x * o, P.pos.z + f.z * d + s.z * o]; const g = [];
  for (const [d, o] of [[7, -1.2], [8, 1.3], [6.5, .2]]) { const [x, z] = at(d, o); try { const G = d === 6.5 && JAX.spider ? JAX.spider.spawn(x, z) : JAX.flame.golem(x, z); if (G) { G.hp = 14; g.push(G.robot ? 'robot' : G.spider ? 'spider' : 'golem'); } g.push([+x.toFixed(1), +z.toFixed(1)]); } catch (e) { g.push('golem: ' + e.message); } }
  { const [x, z] = at(9, -3.2); g.push(['barrel', JAX.flame.barrel(x, z)]); }
  P.yaw = Math.atan2(f.x, f.z); const sw = JAX.water.sow();
  window.__tg = { gol: at(7, 0), bar: at(9, -3.2), seeds: Array.isArray(sw) ? sw.slice().sort((a, b) => Math.atan2(a[0] - P.pos.x, a[1] - P.pos.z) - Math.atan2(b[0] - P.pos.x, b[1] - P.pos.z)) : [] };
  return { g, sw }; });
await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#fpschip, #spkc, #fltfps { display: none !important; }'; document.head.appendChild(st); });
await p.waitForTimeout(3000); await p.screenshot({ path: path.join(out, 'f', '0000.png') });
const st = () => p.evaluate(() => ({ w: JAX.water.stat(), f: (({ lit, burning, golems, me }) => ({ lit, burning, golems, me }))(JAX.flame.stat()) }));
console.log('PRE', JSON.stringify(await st()));
// the plan: frames -> [gun, target]
const plan = []; for (let i = 0; i < 5; i++) plan.push(['flame', 'gol']); for (let i = 0; i < 9; i++) plan.push(['water', 'gol']); for (let i = 0; i < 5; i++) plan.push(['water', 'bar']);
const ns = await p.evaluate(() => __tg.seeds.length); for (let k = 0; k < ns; k++) for (let i = 0; i < 3; i++) plan.push(['water', k]); for (let i = 0; i < 6; i++) plan.push([null, null]);
const N2 = Math.min(N, plan.length + 1), SKIP = +(process.env.WTRSKIP || 0); for (let k = 0; k < SKIP; k++) plan.shift(); let prev = '';
for (let i = 1; i < N2; i++) { const [gun, t] = plan[i - 1], key = gun + ':' + t;
  if (key !== prev) { prev = key; await p.evaluate(([gun, t]) => { const T = t === null ? null : typeof t === 'number' ? __tg.seeds[t] : __tg[t];
    if (!gun) { JAX.water.fire(false); return; } if (gun === 'flame') JAX.flame.fire(true, ...T); else JAX.water.fire(true, ...T); }, [gun, t]); }
  await p.waitForTimeout(600); if (process.env.WTRDBG) console.log(i, key, JSON.stringify(await st()), JSON.stringify(await p.evaluate(t => typeof t === 'number' ? __tg.seeds[t] : null, t)));
  await p.screenshot({ path: path.join(out, 'f', String(i).padStart(4, '0') + '.png') }); }
r.stat = await st(); r.info = await p.evaluate(() => ({ calls: JAX.renderer.info.render.calls, tris: JAX.renderer.info.render.triangles }));
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '5', '-i', path.join(out, 'f', '%04d.png'), '-vf', 'fps=5,scale=400:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', path.join(out, 'water.gif')]); console.log('GIF', path.join(out, 'water.gif')); } catch (e) { console.log('ffmpeg', e.message); }
