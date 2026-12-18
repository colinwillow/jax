// FLAMETHROWER (12r) GIF, headless: node tools/flamegif.mjs <outdir> [frames]
// Boots ?sb=tunnel (the street, over the tunnels), puts three golems + two grown plant spots ahead of her, holds the FLAMETHROWER on them and saves a frame
// every ~0.6 s -> <outdir>/flame.gif (ffmpeg). Prints JAX.flame.stat() (shots, hits, lit, burned spots, scorch decals) + draws / tris.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execFileSync } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), N = +(process.argv[3] || 36); fs.mkdirSync(path.join(out, 'f'), { recursive: true });
const port = 9900 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 540, height: 400 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|flame/.test(t) && !/LD /.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.flame && JAX.player && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log('STEP booted'); await p.waitForTimeout(5000);
// (01b ugStart moves her again beside the nearest REAL manhole once its chunk exists: wait for that hop before setting the scene up)
{ const me0 = await p.evaluate(() => JAX.flame.stat().me.join()); for (let t = 0; t < 40; t++) { await p.waitForTimeout(1000); if (await p.evaluate(() => JAX.flame.stat().me.join()) !== me0) break; } await p.waitForTimeout(2000); }
const r = {}; r.setup = await p.evaluate(() => { const P = JAX.player, C = JAX.camera, f = new P.pos.constructor(); C.getWorldDirection(f); f.y = 0; f.normalize(); const s = { x: -f.z, z: f.x };
  window.__god = setInterval(() => { P.hp = Math.max(P.hp, 30); JAX.flame.FLM.fuel = Math.max(JAX.flame.FLM.fuel, .5); }, 200);
  const at = (d, o) => [P.pos.x + f.x * d + s.x * o, P.pos.z + f.z * d + s.z * o]; const g = [];
  for (const [d, o] of [[6.5, -1.2], [7.5, 1.3], [5.5, .2]]) { const [x, z] = at(d, o); try { JAX.flame.golem(x, z); g.push([+x.toFixed(1), +z.toFixed(1)]); } catch (e) { g.push('golem: ' + e.message); } }
  const pl = []; for (const [d, o, k] of [[6, -4, 'MEADOW'], [7, 4, 'FLOWERS']]) { const [x, z] = at(d, o); try { pl.push(JAX.flame.plant(x, z, k)); } catch (e) { pl.push('plant: ' + e.message); } }
  { const [x, z] = at(7, -2.6); g.push(['barrel', JAX.flame.barrel(x, z)]); }
  window.__tg = [at(6.5, 0), at(6.5, -4), at(7, 4)]; return { g, pl }; });
await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#fpschip, #spkc, #fltfps { display: none !important; }'; document.head.appendChild(st); });
await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, 'f', '0000.png') });
console.log('PRE', JSON.stringify(await p.evaluate(() => JAX.flame.stat()))); await p.evaluate(() => JAX.flame.fire(true, ...__tg[0]));
for (let i = 1; i < N; i++) { await p.waitForTimeout(600); if (process.env.FLMDBG) console.log(i, JSON.stringify(await p.evaluate(() => { const s = JAX.flame.stat(); return [s.me, s.barrels, s.lit, JAX.player.vel ? JAX.player.vel.toArray().map(v => +v.toFixed(1)) : 0]; }))); if (i === Math.floor(N * .4) || i === Math.floor(N * .7)) await p.evaluate(k => JAX.flame.fire(true, ...__tg[k]), i === Math.floor(N * .4) ? 1 : 2); await p.screenshot({ path: path.join(out, 'f', String(i).padStart(4, '0') + '.png') }); }
await p.evaluate(() => JAX.flame.fire(false)); r.stat = await p.evaluate(() => JAX.flame.stat()); r.info = await p.evaluate(() => ({ calls: JAX.renderer.info.render.calls, tris: JAX.renderer.info.render.triangles }));
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '6', '-i', path.join(out, 'f', '%04d.png'), '-vf', 'fps=6,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer', path.join(out, 'flame.gif')]); console.log('GIF ' + path.join(out, 'flame.gif')); } catch (e) { console.log('ffmpeg failed: ' + e.message); }
