// tools/budgetshot.mjs -- `node tools/budgetshot.mjs [--tag=b2292] [--frames-only] [--desktop] [--steps=base,bld10,en_spider]` (default: iPhone 13 emulation + phone defaults; --desktop = desktop defaults): THE BUDGET SANDBOX (src/12t_budget.js) headless.
// Boots ?sb=budget, waits for play, prints the BASE census (what draws: visible meshes by top-level owner, programs, tex MB), saves frames (day + night play view,
// the chip with its step table, a stress step) to images/feedback/budget_<tag>_*.jpg, then runs the stress steps (all of them by default: JAX.budget.runAll)
// and prints every row as JSON. SWIFTSHADER: draws / tris / programs / compiles / tex MB / geometries are real; fps / ms are NOT the phone's.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7600 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const arg = k => ((process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1]);
const tag = arg('tag') || 'test', framesOnly = process.argv.includes('--frames-only'), desk = process.argv.includes('--desktop'), steps = arg('steps');
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext(desk ? { viewport: { width: 844, height: 390 } } : { ...dev, viewport: { width: 844, height: 390 } }), p = await c.newPage();   /* default: the iPhone 13 descriptor (touch, dpr 3, PHONE DEFAULTS), landscape */ const errs = [];
    p.on('pageerror', e => { errs.push(e.message.slice(0, 200)); console.error('pageerror', e.message.slice(0, 200)); });
    p.on('console', m => { const t = m.text(); if (/^\[budget\]|budget /.test(t)) console.error('console:', t.slice(0, 300)); });
    await p.route(/src\/12t_budget\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=budget&go=1&noacct&x=${Date.now()}`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.budget && JAX.budget.BUD.play0 && window.__ev && JAX.sess && !JAX.sess.sel())).catch(() => false)) break; await W(1000); }
    console.error('budget: in play after', Math.round((Date.now() - t0) / 1000), 's'); await W(6000);
    const ev = s => p.evaluate(s => { const v = window.__ev(s); return v && v.then ? v.then(x => JSON.stringify(x)) : JSON.stringify(v); }, s).then(x => x === undefined ? null : JSON.parse(x));
    const census = () => ev(`(() => { const by = {}; let n = 0; camera.updateMatrixWorld(); const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.visible) return; let vis = true, top = o; for (let q = o; q; q = q.parent) { if (!q.visible) vis = false; if (q.parent && q.parent !== scene) top = q.parent; else if (q.parent === scene) top = q; } if (!vis) return;
        if (o.frustumCulled !== false && !o.isSprite) { try { if (!F.intersectsObject(o)) return; } catch (e) {} } n++;
        const k = (top.name || (top.userData && top.userData._by ? '<' + top.userData._by + '>' : '') || top.type) + (o.isInstancedMesh ? ' [inst ' + o.count + ']' : '') + ' / ' + (o.material && (o.material.name || o.material.type)); const g = o.geometry, t = g ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 : 0; const e = by[k] || (by[k] = { n: 0, ktris: 0 }); e.n++; e.ktris += t * (o.isInstancedMesh ? o.count : 1) / 1000; });
      return { inFrustum: n, by: Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 50).map(([k, v]) => k + ': ' + v.n + ' obj ' + v.ktris.toFixed(1) + 'k') }; })()`);
    console.log(JSON.stringify({ build: await ev('BUILD'), snap: await ev('JAX.budget.snap()'), blocks: await ev('JAX.budget.BUD.bld.length'), inPlayCompiles: await ev('JAX.budget.BUD.cLast'), mem: await ev('JAX.mem(16)'), err: await ev('JAX.budget.BUD.err') }));
    const PL = (() => { const fs = require('fs'), L = []; let at = 1; for (const q of fs.readFileSync(join(ROOT, 'src/PARTS.txt'), 'utf8').split(/\s+/).filter(Boolean)) { const n = fs.readFileSync(join(ROOT, 'src', q + '.js'), 'utf8').split('\n').length; L.push([at, q]); at += n; } return L; })();
    const where = k => k.replace(/^L(\d+)/, (m, d) => { d = +d; let best = PL[0]; for (const e of PL) if (e[0] <= d) best = e; return best[1] + ':' + (d - best[0] + 1); });
    const dc = await ev('JAX.budget.census()'); console.log('DRAW CENSUS (one frame)', dc.draws, 'draws; render passes:', JSON.stringify(dc.passes)); for (const r of dc.by) console.log('  ' + String(r[1]).padStart(4) + ' draws ' + String(r[2]).padStart(7) + 'k  ' + where(r[0]) + '  (' + r[3] + ')');
    await p.addStyleTag({ content: '#fpschip, #spkc, #treschip, #pfbcard { display: none !important; }' });
    const save = async name => { const f = `images/feedback/budget_${tag}_${name}.jpg`; writeFileSync(join(ROOT, f), await p.screenshot({ type: 'jpeg', quality: 85 })); console.error('frame', f); };
    await ev(`TIME.mode = 'DAY'; 1`); await W(2500); await save('day'); await ev(`TIME.mode = 'NIGHT'; 1`); await W(2500); await save('night'); await ev(`TIME.mode = 'DAY'; 1`); await W(1500);
    await ev(`JAX.budget.run('base')`); await ev(`JAX.budget.run('bld10')`); await ev(`JAX.budget.BUD.tab = true; JAX.budget.chip(); 1`); await save('chip_table');
    await p.evaluate(() => { JAX.budget.run('en_spider'); }); await W(5000); await save('stress_spiders'); for (let i = 0; i < 40 && await ev('JAX.budget.BUD.busy'); i++) await W(500);
    await ev(`JAX.budget.run('clear')`); await ev(`JAX.budget.run('bldReset')`);
    if (arg('probe')) { await p.evaluate(() => { JAX.budget.run('fire_pistol'); }); for (const ms of [2600, 900, 900]) { await W(ms); console.log('probe', JSON.stringify(await ev(decodeURIComponent(arg('probe'))))); } for (let i = 0; i < 40 && await ev('JAX.budget.BUD.busy'); i++) await W(500); }
    if (!framesOnly) { await ev(`JAX.budget.BUD.rows.length = 0; 1`);
      if (steps) { for (const k of steps.split(',')) await ev(`JAX.budget.run('${k}')`); } else await ev(`JAX.budget.runAll()`);
      for (const R of await ev('JAX.budget.rows()')) console.log('row', JSON.stringify(R));
      await ev(`JAX.budget.BUD.tab = true; JAX.budget.chip(); 1`); await save('chip_after'); }
    console.log('compiles in play (CUPL tail)', JSON.stringify(await ev(`JAX.CUPL ? JAX.CUPL.log.filter(e => e[2] === 'prog' && e[0] >= JAX.budget.BUD.play0.t).map(e => e[3]).slice(-60) : null`)));
    console.log('errs', JSON.stringify(errs));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('budgetshot:', e.message); srv.kill(); process.exit(1); });
