// SPIKE PERF (Colin, Dec 18: "60 fps drops to 30 on one barrel explosion, to ~40 when an enemy breaks into pieces"): node tools/spikeperf.mjs [label] [--ls=JSON] [--rapier=DIR]
// The story city, her on the avenue, the camera on her. Each EVENT fires twice (COLD = the first ever, WARM = 5 s later): ONE BARREL blast in view, ONE FLYER death
// breakup, FIVE BARRELS at once, FIVE FLYER deaths at once. For the 2 s after each: the frames' cpu ms (sum, worst, frames over 2x the calm median), the systems in the
// worst frame, draws, programs LINKED (shader compiles), textures uploaded, lights in the scene before / after. Seeded. Writes tools/spikeperf_<label>.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', LS = arg('ls') || '{}';
const port = 8900 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.bots', '0'], ['jax.fightprof', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    { let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const G = window.__gl = { link: 0, linkMs: 0, tex: 0, texMs: 0 };
    for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) { const lp = P.linkProgram; P.linkProgram = function (...a) { const t = performance.now(); const r = lp.apply(this, a); G.link++; G.linkMs += performance.now() - t; return r; };
      for (const n of ['texImage2D', 'compressedTexImage2D', 'texStorage2D', 'texImage3D']) { const f = P[n]; if (!f) continue; P[n] = function (...a) { const t = performance.now(); const r = f.apply(this, a); G.tex++; G.texMs += performance.now() - t; return r; }; } } }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit && JAX.prof)).catch(() => false)) break; await W(1000); }
  await W(5000);
  await page.evaluate(() => { const J = JAX, P = J.player, p = new J.THREE.Vector3(8, 0, -85); window.__c = p;
    const HIDE = window.__hide = (localStorage.getItem('jax.sphide') || '').split(',').filter(Boolean); J.camHook = (cam, Pl) => { if (HIDE.length) { const L = J.fightKit.layers(); for (const h of HIDE) if (L[h]) { if (h === 'flash') L[h].intensity = 0; else if (L[h].material) L[h].material.visible = false; } } Pl.pos.copy(p); Pl.vel.set(0, 0, 0); Pl.hp = 999; Pl.yaw = Math.PI; cam.position.set(p.x + 1.8, p.y + 2.6, p.z + 4.6); cam.lookAt(p.x, p.y + 1.2, p.z - 6); };
    window.__lights = () => { let n = 0, sh = 0; J.scene.traverse(o => { if (o.isLight && o.visible) { n++; if (o.castShadow) sh++; } }); return n + '/' + sh; };
    for (let i = 0; i < 8; i++) J.spawnFlyer(p.x - 4 + i, p.z - 12); });
  await W(4000);
  const calm = await page.evaluate(async () => { const J = JAX; J.prof.start(); J.fightKit.trace(true); await new Promise(r => setTimeout(r, 3000)); const tr = J.fightKit.trace(false); J.prof.report(); const c = tr.map(f => f.cpu).sort((a, b) => a - b), fr = tr.map(f => f.fr).sort((a, b) => a - b); return { n: tr.length, frMed: fr[Math.floor(fr.length / 2)], med: c[Math.floor(c.length / 2)], max: c[c.length - 1], calls: Math.round(tr.reduce((a, f) => a + f.calls, 0) / Math.max(1, tr.length)) }; });
  console.log(`[${label}] calm: ${calm.n} frames, frame median ${calm.frMed} ms, cpu median ${calm.med} max ${calm.max} ms, draws ${calm.calls}`);
  const EV = {
    mech1: `(() => { const p = window.__c, K = JAX.fightKit; const G = K.golem(p.x, p.z - 7); setTimeout(() => { const L = JAX.golems.filter(g => g.alive && g.mech); const g = L.sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0]; if (g) K.hurt(g); }, 1500); })()`,
    barrel1: `(() => { const p = window.__c, K = JAX.fightKit; K.barrel(p.x - 1, p.z - 6); const b = BARRELDBG.barrels().filter(b => b.alive); b[b.length - 1].fuse = .01; })()`,
    death1: `(() => { const p = window.__c; JAX.spawnFlyer(p.x, p.z - 6); setTimeout(() => { const F = JAX.flyers.filter(f => f.alive).slice(-1)[0]; if (F) { F.root.position.set(p.x, 2, p.z - 6); JAX.flyerHurt(F, 99, new JAX.THREE.Vector3(0, 0, -1)); } }, 1500); })()`,
    barrel5: `(() => { const p = window.__c, K = JAX.fightKit; for (let i = 0; i < 5; i++) K.barrel(p.x - 4 + i * 2, p.z - 7); for (const b of BARRELDBG.barrels().filter(b => b.alive).slice(-5)) b.fuse = .01; })()`,
    death5: `(() => { const p = window.__c; const L = JAX.flyers.filter(f => f.alive).slice(0, 5); L.forEach((F, i) => { F.root.position.set(p.x - 3 + i * 1.5, 2, p.z - 7); JAX.flyerHurt(F, 99, new JAX.THREE.Vector3(0, 0, -1)); }); return L.length; })()` };
  const res = { label, calm, ev: {} };
  const ONLY = arg('only'); for (const k of Object.keys(EV).filter(k => !ONLY || ONLY.split(',').includes(k))) for (const pass of ['cold', 'warm']) {
    const pre = await page.evaluate(() => ({ link: __gl.link, linkMs: __gl.linkMs, tex: __gl.tex, progs: JAX.renderer.info.programs.length, lights: __lights() }));
    const delay = k === 'death1' || k === 'mech1' ? 1500 : 0;
    const r = await page.evaluate(async ([src, delay]) => { const J = JAX; J.prof.start(); J.fightKit.fkc(); J.fightKit.trace(true); const n = eval(src); await new Promise(r => setTimeout(r, 2200 + delay)); const tr = J.fightKit.trace(false); J.prof.report(); return { n, fk: J.fightKit.fkc().n, tr: tr.filter(f => f.t >= delay - 50) }; }, [EV[k], delay]);
    const post = await page.evaluate(() => ({ link: __gl.link, linkMs: __gl.linkMs, tex: __gl.tex, progs: JAX.renderer.info.programs.length, lights: __lights() }));
    const tr = r.tr, cs = tr.map(f => f.cpu), worst = tr.reduce((a, f) => f.cpu > a.cpu ? f : a, { cpu: 0 }), sum = cs.reduce((a, b) => a + b, 0);
    const o = { frames: tr.length, cpuSum: +sum.toFixed(0), worst: worst.cpu, worstTop: worst.top, over2x: cs.filter(c => c > 2 * calm.med).length, draws: Math.round(tr.reduce((a, f) => a + f.calls, 0) / Math.max(1, tr.length)), drawsMax: Math.max(...tr.map(f => f.calls)),
      compiles: post.link - pre.link, compileMs: +(post.linkMs - pre.linkMs).toFixed(0), tex: post.tex - pre.tex, progs: post.progs - pre.progs, lights: pre.lights + ' -> ' + post.lights, first: tr.slice(0, 4).map(f => f.cpu), frWorst: Math.max(...tr.map(f => f.fr)), covMax: Math.max(...tr.map(f => f.cov.sum)), covSum: +tr.reduce((a, f) => a + f.cov.sum, 0).toFixed(1), puffsMax: Math.max(...tr.map(f => f.cov.n)), badMax: Math.max(...tr.map(f => f.cov.bad)), bigMax: Math.max(...tr.map(f => f.cov.mx)), frFirst: tr.slice(0, 5).map(f => f.fr), fk: r.fk };
    res.ev[k + '_' + pass] = o; console.log(`  ${(k + ' ' + pass).padEnd(14)} worst ${o.worst} ms (${o.worstTop.slice(0, 16).join(', ')}) · sum ${o.cpuSum} ms / ${o.frames} fr · >2x calm ${o.over2x} · draws ${o.draws} max ${o.drawsMax} · compiles ${o.compiles} (${o.compileMs} ms) tex ${o.tex} · lights ${o.lights} · first ${o.first.join(' ')} · FRAME ms worst ${o.frWorst} first ${o.frFirst.join(' ')} · COVER max ${o.covMax} screens (sum ${o.covSum}), biggest puff ${o.bigMax}, puffs max ${o.puffsMax} (bad ${o.badMax}) · calls ${JSON.stringify(o.fk)}`);
    await W(pass === 'cold' ? 5000 : 3500); }
  res.errs = errs.slice(0, 5); if (errs.length) console.log('  page errors:', errs.slice(0, 3).join(' || ')); writeFileSync(path.join(root, 'tools', `spikeperf_${label}.json`), JSON.stringify(res, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
