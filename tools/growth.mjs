// GROWTH OVER TIME (Colin: "it gets slower the longer I play"; his overlay: geo 1089, progs 150/135 DEGRADED, tex 149.5 MB): node tools/growth.mjs [label] [--mins=10] [--rapier=DIR]
// The story city, seeded: a heavy fight in place (the fightperf beats: flyers, blasts, barrels, kills) + every 20 s a 300 m hop (chunks load / unload). Every 60 s:
// geometries, textures, programs, scene objects, top-level scene children by maker (00_core's _by stamp), JS heap; at the end what GREW most. tools/growth_<label>.json
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', MINS = +(arg('mins') || 10), LS = arg('ls') || '{}';
const port = 9800 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  const errs = [], glw = []; page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { const t = m.text(); if (/\[spd\]/.test(t)) console.log('  console:', t); if (/WebGL|GL_INVALID|INVALID_OPERATION|useProgram|program/i.test(t) && glw.length < 8) glw.push(t.slice(0, 200)); });
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    window.__geoReg = new Set(); window.__geoDisp = new WeakSet(); const hook = () => { const T = window.THREE_REF; }; 
    const iv = setInterval(() => { const T = window.JAX && window.JAX.THREE; if (!T) return; clearInterval(iv); const P = T.BufferGeometry.prototype, ael = P.addEventListener, dsp = P.dispose;
      P.addEventListener = function (t, f) { if (t === 'dispose' && !this.__reg) { this.__reg = performance.now(); window.__geoReg.add(this); } return ael.call(this, t, f); };
      P.dispose = function () { window.__geoReg.delete(this); return dsp.call(this); }; }, 5);
    let a = 0x9e3779b9; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, [LS]);
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.fightKit)).catch(() => false)) break; await W(1000); }
  await W(5000);
  const snap = () => page.evaluate(() => { const J = JAX, R = J.renderer, by = new Map(); let n = 0; J.scene.traverse(() => n++); for (const o of J.scene.children) { const k = (o.userData._by || o.name || o.type).slice(0, 40); by.set(k, (by.get(k) || 0) + 1); }
    let mats = new Set(); J.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m) mats.add(m); });
    return { t: Math.round(performance.now() / 1000), geo: R.info.memory.geometries, tex: R.info.memory.textures, progs: R.info.programs.length, scene: n, top: J.scene.children.length, mats: mats.size, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1, texMB: J.mem ? J.mem(1).mb : -1, chunks: J.gent ? null : null, by: Object.fromEntries(by), golems: J.golems.length, debris: J.fightKit.bits(), drops: J.fightKit.drops() }; });
  const S = [await snap()]; console.log(`[${label}] boot`, JSON.stringify({ ...S[0], by: undefined }));
  await page.evaluate(() => { const J = JAX, K = J.fightKit, P = J.player; const home = P.pos.clone(); let beat = 0, hop = 0; const F = window.__gr = {};
    F.hold = setInterval(() => { P.vel.set(0, 0, 0); P.hp = 999; }, 200);
    F.beat = setInterval(() => { beat++; const p = P.pos, a = beat * 1.7; try { const L = J.flyers.filter(f => f.alive); if (L.length < 10) for (let i = 0; i < 3; i++) J.spawnFlyer(p.x + Math.cos(a + i) * 9, p.z + Math.sin(a + i) * 9);
      if (beat % 3 === 0 && J.golems.filter(g => g.alive && g.mech).length < 4) K.golem(p.x + Math.cos(a) * 8, p.z + Math.sin(a) * 8);
      const t = L[beat % Math.max(1, L.length)]; const q = t ? t.root.position : p; K.boom(q.x, Math.max(.3, q.y - 1), q.z, 2.6, 1.2); if (beat % 4 === 0) { K.barrel(q.x + 1, q.z); }
      for (const f of L.slice(0, 2)) J.flyerHurt(f, 99, new p.constructor(0, 0, 1)); const G = J.golems.find(g => g.alive && g.mech); if (G && beat % 5 === 0) K.hurt(G); } catch (e) { F.err = String(e); } }, 1500);
    F.hop = setInterval(() => { hop++; P.pos.set(home.x + (hop % 4 < 2 ? 300 : -300) * (hop % 2 ? 1 : 0), P.pos.y, home.z - hop * 30); }, 20000); });
  for (let m = 1; m <= MINS; m++) { await W(60000); const s = await snap(); S.push(s); console.log(`  ${m} min`, JSON.stringify({ ...s, by: undefined })); }
  await page.evaluate(() => { const F = window.__gr; clearInterval(F.beat); clearInterval(F.hop); }); await W(15000);
  const end = await snap(); S.push(end); console.log('  settled', JSON.stringify({ ...end, by: undefined }));
  const leak = await page.evaluate(() => { const live = new Set(); JAX.scene.traverse(o => { if (o.geometry) live.add(o.geometry); }); const g = new Map(); let n = 0;
    for (const G of window.__geoReg) { if (live.has(G)) continue; n++; const P = G.attributes.position, k = G.type + ' v' + (P ? P.count : 0) + ' ' + Object.keys(G.attributes).join(',') + (G.name ? ' ' + G.name : '') + (G.userData && Object.keys(G.userData).length ? ' ud:' + Object.keys(G.userData).join('|') : ''); const e = g.get(k) || [0, 0]; e[0]++; e[1] = Math.round(G.__reg / 1000); g.set(k, e); }
    return { notInScene: n, registered: window.__geoReg.size, top: [...g].sort((a, b) => b[1][0] - a[1][0]).slice(0, 25) }; });
  console.log('  GPU geometries not in the scene and never disposed:', leak.notInScene, 'of', leak.registered); for (const [k, [n, t]] of leak.top) console.log('    ' + n + '  ' + k + '  (last seen @' + t + 's)');
  const a = S[1].by, b = end.by, g = Object.keys({ ...a, ...b }).map(k => [k, (b[k] || 0) - (a[k] || 0)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]);
  console.log('  scene children grew (after min 1 -> settled):', JSON.stringify(g.slice(0, 20)));
  await page.evaluate(() => { const J = JAX, P = J.player; J.camHook = (c) => { c.position.set(P.pos.x + 3, P.pos.y + 2.4, P.pos.z + 4); c.lookAt(P.pos.x, P.pos.y + 1, P.pos.z); }; }); await W(3000); await page.screenshot({ path: path.join(root, 'tools', `growth_${label}.png`) });
  console.log('  GL warnings:', JSON.stringify(glw));
  if (errs.length) console.log('  page errors:', errs.slice(0, 3).join(' || '));
  writeFileSync(path.join(root, 'tools', `growth_${label}.json`), JSON.stringify({ label, S, errs: errs.slice(0, 5) }, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
