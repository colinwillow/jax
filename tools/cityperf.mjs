// CITY PERF RUN (Dec 14, his "15 fps just playing the normal game"): node tools/cityperf.mjs [label] [--secs=90] [--ls='{"jax.x":"1"}']
// Headless iPhone-13 emulation (touch = LOW memory mode, as his phone), PLAY STORY with 3 bots, waits for the play loader, then SKATES through the
// city for --secs: she is carried 12 m/s along a fixed route (the same every run), and every 2.5 s a fight beat: enemies spawned round her
// (golems / mechs, flyers, kasas), a blast, a kill. Prints ONE row: fps (swiftshader: compare runs, not absolutes), frame avg / p95, cpu ms,
// draws avg / max, tris, lookRender ms, programs COMPILED IN PLAY (+ who), texture uploads in play, GPU tex MB (12f GMEM), geometries, the top
// draw sets and the top textures. Report also written to tools/cityperf_last.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', SECS = +(arg('secs') || 90), LS = arg('ls') || '{}';
const port = 8700 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
const W = ms => new Promise(r => setTimeout(r, ms));
await W(800);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let out = null;
try {
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType;
  const DESK = process.argv.includes('--desktop'); const ctx = await browser.newContext(DESK ? { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 } : { ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });   /* --desktop: no phone emulation (NORMAL memory mode, the FULL warm-up) */
  const page = await ctx.newPage(); const errs = [];
  { const { existsSync, readFileSync } = await import('fs'); const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: f.endsWith('.mjs') || f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: readFileSync(f) }); }); }  /* --rapier=<dir of the package's dist>: the phone's physics, headless (jsdelivr is blocked here) */
  page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { const t = m.text(); if (/\[wu2\]|\[pload\]|\[warm\]/.test(t)) console.log('  console:', t.slice(0, 240)); });
  await page.addInitScript(([ls]) => { try { localStorage.setItem('jax.bots', '3'); localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.god', '1'); localStorage.setItem('jax.lowruns', '0');
      const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}
    const F = window.__cp = { rec: false, link: 0, tex: 0, texMs: 0, linkMs: 0, frames: [], cur: { link: 0, tex: 0 } };
    for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      const lp = P.linkProgram; P.linkProgram = function (...a) { const t = performance.now(); const r = lp.apply(this, a); if (F.rec) { F.link++; F.cur.link++; F.linkMs += performance.now() - t; } return r; };
      for (const n of ['texImage2D', 'compressedTexImage2D', 'texStorage2D', 'texImage3D']) { const f = P[n]; if (!f) continue; P[n] = function (...a) { const t = performance.now(); const r = f.apply(this, a); if (F.rec) { F.tex++; F.cur.tex++; F.texMs += performance.now() - t; } return r; }; } }
    let last = 0; const tick = now => { requestAnimationFrame(tick); if (F.rec && last) F.frames.push([+(now - last).toFixed(1), F.cur.link, F.cur.tex]); last = now; F.cur = { link: 0, tex: 0 }; }; requestAnimationFrame(tick); }, [LS]);
  const t0 = Date.now();
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  await page.waitForFunction(() => window.JAX && window.JAX.PLOAD && window.JAX.PLOAD.ms > 0, null, { timeout: 600000 });
  await W(1500);
  const boot = await page.evaluate(() => ({ progs: JAX.renderer.info.programs.length, warmMs: JAX.WARMUP.ms, low: !!(JAX.MEMSAFE && JAX.MEMSAFE.low) }));
  console.log(`[${label}] loader done ${((Date.now() - t0) / 1000).toFixed(0)} s, ${boot.progs} programs warmed, LOW ${boot.low}`);
  await page.evaluate(([SECS, NF]) => { const J = window.JAX, F = window.__cp, R = J.renderer; F.nofight = NF;
    F.seen = new Set(R.info.programs.map(p => p.cacheKey)); F.base = R.info.programs.map(p => p.cacheKey); F.newP = []; F.dmax = 0; F.census = new Map(); F.p0 = R.info.programs.length;
    const P = J.player, start = P.pos.clone(); let a = 0;
    // the route: a long lazy S through the streets, 12 m/s (the same every run)
    F.move = setInterval(() => { if (!F.rec) return; a += .05; const t = a * 12; P.pos.x = start.x + Math.sin(t / 60) * 40; P.pos.z = start.z - t; if (P.vel) P.vel.set(0, Math.min(0, P.vel.y), 0); P.yaw = Math.PI; }, 50);
    let beat = 0; F.fight = setInterval(() => { if (!F.rec || F.nofight) return; beat++; const p = P.pos, ah = (k, d) => [p.x + Math.sin(k) * d, p.z - Math.abs(Math.cos(k)) * d - 6];
      try { if (J.perfSpawn) J.perfSpawn(beat); else { const [x, z] = ah(beat, 8); if (beat % 3 === 0) J.spawnFlyer(x, z); else if (J.spawnKasa && beat % 3 === 1) J.spawnKasa(x, z); } } catch (e) { F.err = String(e); }
      try { J.boom(p.x + 4, p.y + .5, p.z - 6); } catch (e) {}
      try { if (beat % 2 === 0) { const g = J.golems.filter(G => G.alive && G.pos.distanceTo(p) < 25)[0]; if (g) J.hurtGolem(g, 999, new p.constructor(0, 0, 1)); } } catch (e) {}
    }, 2500);
    const scan = () => { if (!F.rec) return; requestAnimationFrame(scan); const calls = R.info.render.calls; if (calls > F.dmax) F.dmax = calls;
      for (const p of R.info.programs) if (!F.seen.has(p.cacheKey)) { F.seen.add(p.cacheKey); const who = []; J.scene.traverse(o => { if (who.length > 2 || !o.material) return; for (const m of [].concat(o.material)) { const pr = R.properties.get(m); if (pr && pr.currentProgram === p) { let t = o, ch = []; while (t.parent && t.parent !== J.scene) { if (t.name && ch.length < 3) ch.push(t.name); t = t.parent; } who.push((o.name || o.type) + '/' + m.type + (m.name ? ':' + m.name : '') + ' < ' + ch.join('<') + ' TOP ' + (t.name || t.type) + '<' + (t.userData._by || '') + '>' + (o.isInstancedMesh ? ' inst' : '') + (o.isSkinnedMesh ? ' skin' : '') + ' mat#' + m.id + ' vars ' + (pr.programs ? pr.programs.size : '?') + (m.isShaderMaterial ? ' fs' + m.fragmentShader.length + ' vs' + m.vertexShader.length : '')); break; } } });
        let diff = ''; { const a = p.cacheKey.split(','); let best = null, bs = 1e9; for (const k of F.base) { const b = k.split(','); if (b.length !== a.length) continue; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; if (d < bs) { bs = d; best = b; } }
          if (best) { const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== best[i]) d.push(i + ':' + (best[i] || '').slice(0, 24) + '>' + (a[i] || '').slice(0, 24)); diff = d.slice(0, 6).join(' '); } else diff = 'no sibling'; }
        const lc = { D: 0, P: 0, S: 0, H: 0, sh: 0 }; J.scene.traverseVisible(o => { if (!o.isLight) return; if (o.isDirectionalLight) lc.D++; else if (o.isPointLight) lc.P++; else if (o.isSpotLight) lc.S++; else if (o.isHemisphereLight) lc.H++; if (o.castShadow) lc.sh++; });
        F.newP.push([+((performance.now() - F.t0) / 1000).toFixed(1), p.name, who.join(' | '), diff, JSON.stringify(lc)]); F.base.push(p.cacheKey); } };
    F.cen = setInterval(() => { if (!F.rec) return; const cam = J.camera; cam.updateMatrixWorld(); const fr = new J.THREE.Frustum().setFromProjectionMatrix(new J.THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (const top of J.scene.children) { let n = 0; top.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && (o.frustumCulled === false || (o.geometry && (o.geometry.boundingSphere || o.geometry.computeBoundingSphere(), true) && fr.intersectsObject(o)))) n += Array.isArray(o.material) ? o.material.length : 1; });
        if (n > 1) { const k = (top.name || top.type) + (top.userData._by ? '<' + top.userData._by + '>' : ''); const c = F.census.get(k) || [0, 0]; c[0] += n; c[1]++; F.census.set(k, c); } } F.cenN = (F.cenN || 0) + 1; }, 2000);
    F.t0 = performance.now(); F.rec = true; J.prof.start(); requestAnimationFrame(scan); }, [SECS, !!process.argv.includes('--nofight')]);
  for (let s = 0; s < SECS; s += 15) { await W(Math.min(15, SECS - s) * 1000); const q = await page.evaluate(() => ({ n: window.__cp.newP.length, g: JAX.golems.length, fps: window.__cp.frames.length })); console.log(`  t=${Math.min(SECS, s + 15)}s  compiled-in-play ${q.n}  enemies ${q.g}  frames ${q.fps}`); }
  out = await page.evaluate(() => { const J = window.JAX, F = window.__cp; F.rec = false; clearInterval(F.move); clearInterval(F.fight); clearInterval(F.cen); const P = J.prof.report(); const M = J.mem(10), R = J.renderer;
    const fr = F.frames.map(f => f[0]).filter(x => x < 5000), avg = fr.reduce((a, b) => a + b, 0) / Math.max(1, fr.length), s = [...fr].sort((a, b) => a - b);
    const lr = (P.sys.find(x => x[0] === 'lookRender') || [0, 0])[1];
    const cen = [...F.census].map(([k, [n, c]]) => [k, +(n / F.cenN).toFixed(1)]).sort((a, b) => b[1] - a[1]).slice(0, 12);
    return { fps: +(1000 / avg).toFixed(1), frameAvg: +avg.toFixed(1), p95: s[Math.floor(s.length * .95)], worst: s[s.length - 1], cpu: P.cpu, draws: P.draws, drawsMax: F.dmax, ktris: P.ktris, lookRender: lr,
      inPlayProgs: R.info.programs.length - F.p0, links: F.link, linkMs: Math.round(F.linkMs), texUploads: F.tex, texMs: Math.round(F.texMs), texMB: M.mb, texN: M.n, geo: R.info.memory.geometries, gpuTex: R.info.memory.textures,
      sys: P.sys.slice(0, 10), census: cen, texTop: M.top, newP: F.newP.slice(0, 60), enemies: J.golems.length, err: F.err || null }; });
  out.label = label; out.errs = errs.slice(0, 5);
  console.log(`\n[${label}] fps ${out.fps} · frame ${out.frameAvg} / p95 ${out.p95} / worst ${out.worst} ms · cpu ${out.cpu.avg} (p95 ${out.cpu.p95}) · draws ${out.draws} (max ${out.drawsMax}) · ${out.ktris}k tris · lookRender ${out.lookRender} ms`);
  console.log(`  compiled in play ${out.inPlayProgs} (links ${out.links}, ${out.linkMs} ms) · tex uploads in play ${out.texUploads} (${out.texMs} ms) · tex ${out.texMB} MB (${out.texN}) · gpu tex ${out.gpuTex} · geo ${out.geo} · enemies ${out.enemies}`);
  console.log('  sys ms/frame:', out.sys.map(([k, v]) => k + ' ' + v).join(', '));
  console.log('  draw census (avg draws in view per set):'); for (const [k, n] of out.census) console.log('    ' + n + '  ' + k);
  console.log('  textures:'); for (const [k, mb] of out.texTop) console.log('    ' + mb + ' MB  ' + k);
  console.log('  compiled in play:'); for (const [t, n, w, d, lc] of out.newP) console.log(`    @${t}s ${n} | ${w.slice(0, 150)}\n         diff ${d} lights ${lc}`);
  if (out.err) console.log('  spawn err:', out.err); if (errs.length) console.log('  page errors:', errs.slice(0, 5).join(' || '));
  if (arg('eval')) { const { readFileSync } = await import('fs'); const src = readFileSync(arg('eval'), 'utf8'); const ev = await page.evaluate(src).catch(e => 'ERR ' + e.message); if (arg('evalout')) writeFileSync(arg('evalout'), JSON.stringify(ev)); console.log('  eval:', JSON.stringify(ev, null, 1).slice(0, 12000)); }
  if (arg('shot')) { await page.screenshot({ path: arg('shot') }); console.log('  shot:', arg('shot')); }  /* --shot=<png>: the frame right after --eval returns */
  writeFileSync(path.join(root, 'tools/cityperf_' + label + '.json'), JSON.stringify(out, null, 1));
} finally { await browser.close(); srv.kill(); }
