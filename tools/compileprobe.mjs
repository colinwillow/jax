// FIRST-USE COMPILE PROBE (Colin, b2290: "a big PAUSE every time something new appears -- a new weapon, a big shot, a new enemy"): node tools/compileprobe.mjs <label> [--root=DIR] [--rapier=DIR]
// The story city (iPhone-13 LOW), after the loader: each EVENT in turn (equip + fire every weapon 1.2 s; spawn a flyer, a wasp, a mech, a floater/octo; a big blast),
// counting the shader programs LINKED (gl.linkProgram) during it, their ms, and the worst frame. Prints the total compiled in play. tools/compileprobe_<label>.json
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), label = process.argv[2] || 'run', LS = arg('ls') || '{}';
const port = 9400 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__cp = { n: 0, ms: 0, fr: [] }; for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) { const lp = P.linkProgram; P.linkProgram = function (...x) { const t = performance.now(); const r = lp.apply(this, x); G.n++; G.ms += performance.now() - t; return r; }; }
    let l = 0; const tk = n => { requestAnimationFrame(tk); if (l) G.fr.push(n - l); l = n; }; requestAnimationFrame(tk); }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.cprobe)).catch(() => false)) break; await W(1000); }
  await W(12000);
  const base = await page.evaluate(() => ({ n: __cp.n, progs: JAX.renderer.info.programs.length, mem: (() => { try { const m = JAX.mem(1); return { mb: Math.round(m.mb), tex: JAX.renderer.info.memory.textures, geo: JAX.renderer.info.memory.geometries }; } catch (e) { return null; } })(), lvl: JAX.WARMUP.lvl, idle: JAX.CUPL.log.filter(e => e[2] === 'prog').slice(-12).map(e => e[3]) }));
  console.log('  after load:', base.progs, 'progs', JSON.stringify(base.mem), base.lvl, '| last progs logged:', JSON.stringify(base.idle));
  const list = await page.evaluate(() => JAX.cprobe.list()); const ev = [];
  const run = async (name, src, ms = 1800) => { const r = await page.evaluate(async ([src, ms]) => { const G = __cp, n0 = G.n, m0 = G.ms, c0 = JAX.CUPL.log.length, pk0 = new Set(JAX.renderer.info.programs.map(q => q.cacheKey)); G.fr.length = 0; try { eval(src); } catch (e) { return { err: String(e).slice(0, 80) }; } await new Promise(r => setTimeout(r, ms)); try { JAX.cprobe.fire(false); } catch (e) {} return { n: G.n - n0, ms: Math.round(G.ms - m0), worst: Math.round(Math.max(0, ...G.fr)), what: JAX.CUPL.log.slice(c0).filter(e => e[2] === 'prog').map(e => e[3]), keys: JAX.renderer.info.programs.filter(q => !pk0.has(q.cacheKey)).map(q => q.name + ' ~ ' + q.cacheKey.slice(-70).replace(/\s+/g, ' ')) }; }, [src, ms]); ev.push([name, r]); console.log('  ' + name.padEnd(16) + JSON.stringify(r)); };
  await page.evaluate(() => { const J = JAX, P = J.player; P.yaw = Math.PI; J.camHook = (c, Pl) => { Pl.vel.set(0, 0, 0); Pl.hp = 999; }; });
  for (const w of list) if (w !== 'grenade' && w !== 'ink') await run('gun ' + w, `JAX.cprobe.weap('${w}'); setTimeout(() => JAX.cprobe.fire(true), 600);`, 2200);
  const p = `JAX.player.pos`; await run('flyer', `JAX.spawnFlyer(${p}.x + 3, ${p}.z - 8)`, 2500); await run('wasp', `JAX.cprobe.wasp(${p}.x - 3, ${p}.z - 8)`, 2500); await run('mech', `JAX.cprobe.golem(${p}.x, ${p}.z - 9)`, 2500); await run('floater/octo', `JAX.cprobe.kasa(${p}.x + 2, ${p}.z - 10)`, 4000);
  await run('spiders 5', `for (let i = 0; i < 5; i++) JAX.cprobe.spider(${p}.x + i * 3 - 6, ${p}.z - 12)`, 3000); await run('robot', `JAX.cprobe.robot(${p}.x + 4, ${p}.z - 12)`, 3000);
  await run('walkers 10', `JAX.cprobe.walkers(${p}.x, ${p}.z - 14, 10)`, 3500); await run('kill all', `JAX.cprobe.killAll()`, 3000);
  await run('rain', `JAX.cprobe.wx('RAIN')`, 3000); await run('storm', `JAX.cprobe.wx('STORM')`, 3500); await run('clear', `JAX.cprobe.wx('CLEAR')`, 1500);
  await run('big blast', `JAX.cprobe.boom(${p}.x + 2, .5, ${p}.z - 6, 3.2, 1.4)`, 2000); await run('kill flyer', `{ const F = JAX.flyers.find(f => f.alive); if (F) JAX.flyerHurt(F, 99, new JAX.THREE.Vector3(0, 0, 1)); }`, 2000);
  const end = await page.evaluate(() => ({ n: __cp.n, progs: JAX.renderer.info.programs.length, cprog: JAX.CPROG && JAX.CPROG.log, shw: JAX.SHW, pms: JAX.PLOAD && JAX.PLOAD.ms }));
  console.log('  SHADOW WARM', JSON.stringify(end.shw), 'play loader ms', end.pms);
  console.log('  CPROG (every compile after the loader faded):'); for (const e of end.cprog || []) console.log('    ' + JSON.stringify(e));
  const tot = ev.reduce((a, [, r]) => a + (r.n || 0), 0), totMs = ev.reduce((a, [, r]) => a + (r.ms || 0), 0);
  console.log(`[${label}] programs after load ${base.progs} -> ${end.progs} · compiled during the events: ${tot} (${totMs} ms link) · page errors ${errs.length}`);
  writeFileSync(path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname)), `compileprobe_${label}.json`), JSON.stringify({ base, end, ev, errs }, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
