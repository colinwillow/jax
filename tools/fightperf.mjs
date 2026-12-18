// HEAVY FIGHT PERF (Colin, Dec 18: "big fights get hot and slow -- lots of the pink flyers, a thrown spider, explosions"): node tools/fightperf.mjs [label] [--secs=40] [--ls=JSON] [--rapier=DIR]
// The story city (?go=1), her standing on the street: 15 FLYERS kept alive round her (respawned as they die), a deployed SPIDER + TURRET, and every 1.5 s a beat:
// a grenade or a barrel blast among them, every other beat 2 flyers killed outright (the death breakup). JAX.prof over --secs: per-system ms / frame (inclusive),
// cpu avg / p95, frame avg / p95, draws avg / max, tris; plus explode / flyerDie calls a second and the live pieces (robotBits, debris, sparks). Writes tools/fightperf_<label>.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', SECS = +(arg('secs') || 40), LS = arg('ls') || '{}';
const port = 8800 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { if (/\[DBG/.test(m.text())) console.log('  console:', m.text().slice(0, 200)); });
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.bots', '0'], ['jax.fightprof', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    { let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }   /* SEEDED: the same fight every run (spawns, debris, bits) */
    const F = window.__fp = { rec: false, fr: [], dmax: 0 }; let l = 0; const t = n => { requestAnimationFrame(t); if (F.rec && l) F.fr.push(n - l); l = n; }; requestAnimationFrame(t); }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit && JAX.prof)).catch(() => false)) break; await W(1000); }
  await W(4000);
  const CALM = process.argv.includes('--calm'), NEST = process.argv.includes('--nest'); const setup = await page.evaluate(([CALM, NEST]) => { const J = JAX, P = J.player, p = P.pos.clone(), K = J.fightKit, F = window.__fp; F.c = p; P.vel.set(0, 0, 0);
    F.ring = () => { let n = J.flyers.filter(f => f.alive).length, k = 0; while (n < 15 && k++ < 20) { const a = Math.random() * 6.283, d = 8 + Math.random() * 7; try { J.spawnFlyer(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); n++; } catch (e) { F.err = String(e); break; } } return n; };
    if (CALM) { F.ring = () => 0; return { calm: true }; }
    if (NEST) { const nest = K.nest(p.x, p.z - 14); F.ring = () => { let w = K.wasps(), g = K.crawlers(), k = 0; while (w < 10 && k++ < 12) { const a = Math.random() * 6.283; K.wasp(p.x + Math.cos(a) * 10, p.z - 10 + Math.sin(a) * 6); w++; } k = 0; while (g < 8 && k++ < 10) { const a = Math.random() * 6.283; K.golem(p.x + Math.cos(a) * 9, p.z - 8 + Math.sin(a) * 5); g++; } return w + g; };
      const n = F.ring(); let ok = true; try { K.ball('spider', [p.x + 3, p.y + .5, p.z - 3]); K.ball('turret', [p.x - 3, p.y + .5, p.z - 3]); } catch (e) { ok = String(e); } return { nest, wasps: K.wasps(), crawlers: K.crawlers(), balls: ok }; }
    const n = F.ring(); let sp = null, tu = null; try { sp = K.ball('spider', [p.x + 3, p.y + .5, p.z - 3]); tu = K.ball('turret', [p.x - 3, p.y + .5, p.z - 3]); } catch (e) { F.err = 'ball ' + e; }
    for (let i = 0; i < 6; i++) K.barrel(p.x - 6 + i * 2.4, p.z - 9);
    return { flyers: n, balls: J.balls ? J.balls.list.length : -1, barrels: K.barrel ? 'ok' : 'none', err: F.err || null }; }, [CALM, NEST]);
  console.log(`[${label}] setup`, JSON.stringify(setup)); await W(3000);
  await page.evaluate(([CALM, NEST]) => { const J = JAX, K = J.fightKit, F = window.__fp, p = F.c, P = J.player; let beat = 0; F.nest = NEST; F.ex = 0; F.die = 0; F.bitsMax = 0;
    F.hold = setInterval(() => { P.pos.copy(p); P.vel.set(0, 0, 0); P.hp = 999; }, 100);
    F.beat = setInterval(() => { if (!F.rec || CALM) return; beat++; const live = F.nest ? J.golems.filter(G => G.alive && (G.wasp || !G.flyer)).map(G => ({ root: { position: G.pos }, G })) : J.flyers.filter(f => f.alive), t = live[beat % Math.max(1, live.length)];
      const q = t ? t.root.position : p.clone().add(new p.constructor(5, 0, -5));
      try { if (beat % 2) K.boom(q.x + .5, Math.max(.3, q.y - 1.5), q.z, 2.6, 1.2); else K.nade([p.x, p.y + 1.5, p.z], [(q.x - p.x) * .9, 6, (q.z - p.z) * .9]); } catch (e) { F.err = String(e); }
      if (beat % 4 === 0) try { K.barrel(q.x, q.z); const b = (window.BARRELDBG && BARRELDBG.barrels().filter(b => b.alive)) || []; if (b.length) b[b.length - 1].fuse = .2; } catch (e) {}
      if (beat % 2 === 0) for (const f of live.slice(0, 2)) try { if (F.nest) K.hurt(f.G); else J.flyerHurt(f, 99, new p.constructor(0, 0, 1)); } catch (e) { F.err = 'hurt ' + e; }
      if (beat % 3 === 0) F.ring(); }, 1500);
    F.scan = setInterval(() => { const c = J.renderer.info.render.calls; if (c > F.dmax) F.dmax = c; F.dbg = { live: (window.JAX.fightKit.dlive || (() => -1))() }; const b = K.bits(); if (b > F.bitsMax) F.bitsMax = b; }, 120);
    F.cen = new Map(); F.cenN = 0; F.cenT = setInterval(() => { if (!F.rec) return; const cam = J.camera; cam.updateMatrixWorld(); const fr = new J.THREE.Frustum().setFromProjectionMatrix(new J.THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      J.scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; if (o.frustumCulled !== false) { if (!o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (!fr.intersectsObject(o)) return; }
        let t = o, nm = o.name; while (!nm && t.parent && t.parent !== J.scene) { t = t.parent; nm = t.name; } const mt = [].concat(o.material)[0] || {}, k = (nm || '?') + '/' + (o.isInstancedMesh ? 'I' : o.type[0]) + '/' + mt.type.replace('Material', '') + (mt.name ? ':' + mt.name : '') + '/v' + (o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0) + (o.castShadow ? '/sh' : ''); F.cen.set(k, (F.cen.get(k) || 0) + 1); }); F.cenN++; }, 2000);
    F.rec = true; J.prof.start(); J.fightKit.fkc(); }, [CALM, NEST]);
  await W(SECS * 1000);
  const out = await page.evaluate(() => { const J = JAX, F = window.__fp; F.rec = false; clearInterval(F.beat); clearInterval(F.scan); clearInterval(F.cenT); const R = J.prof.report(); const FK = J.fightKit.fkc(); const fr = F.fr.filter(x => x < 5000).sort((a, b) => a - b), avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length);
    return { fps: +(1000 / avg).toFixed(1), frame: +avg.toFixed(1), p95: +(fr[Math.floor(fr.length * .95)] || 0).toFixed(1), cpu: R.cpu, draws: R.draws, drawsMax: F.dmax, ktris: R.ktris, frames: R.frames, sys: R.sys, mx: R.mx, counts: R.counts, bitsMax: F.bitsMax, flyers: J.flyers.filter(f => f.alive).length, wasps: J.fightKit.wasps(), crawlers: J.fightKit.crawlers(), balls: J.balls ? J.balls.list.length : -1, err: F.err || null, fk: FK, census: [...F.cen].map(([k, n]) => [k, +(n / Math.max(1, F.cenN)).toFixed(1)]).sort((a, b) => b[1] - a[1]).slice(0, 22) }; });
  out.label = label; out.errs = errs.slice(0, 5);
  console.log(`[${label}] fps ${out.fps} · frame ${out.frame} / p95 ${out.p95} ms · cpu ${out.cpu.avg} (p95 ${out.cpu.p95}) · draws ${out.draws} (max ${out.drawsMax}) · ${out.ktris}k tris · frames ${out.frames} · bits max ${out.bitsMax} · flyers ${out.flyers} wasps ${out.wasps} crawlers ${out.crawlers} balls ${out.balls}`);
  console.log('  sys ms/frame:', out.sys.map(([k, v]) => k + ' ' + v).join(', ')); console.log('  counts', JSON.stringify(out.counts), out.err ? 'err ' + out.err : '', errs.length ? 'page errors: ' + errs.slice(0, 3).join(' || ') : '');
  console.log('  spawn calls', JSON.stringify(out.fk.n)); for (const [k, n] of out.fk.by) console.log('    ~' + n + '  ' + k);
  console.log('  census (avg in view):'); for (const [k, n] of out.census) console.log('    ' + n + '  ' + k);
  writeFileSync(path.join(root, 'tools', `fightperf_${label}.json`), JSON.stringify(out, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
