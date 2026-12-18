// SHADER PROGRAM CENSUS (Colin's b2241 crash: "progs 401, budget 250"): node tools/progcensus.mjs [label] [--rapier=DIR]
// The story city after the loader's warm-up: every live program, grouped by its material type + name + the customProgramCacheKey part, and the groups whose programs
// differ only in a few cacheKey fields (near-duplicates that could share). tools/progcensus_<label>.json
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', LS = arg('ls') || '{}';
const port = 9900 + Math.floor(Math.random() * 80), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  await page.addInitScript((ls) => { window.__mb = []; window.__mbS = new WeakSet(); const iv = setInterval(() => { const J = window.JAX; if (!J || !J.renderer) return; clearInterval(iv); const P = J.renderer.properties, g = P.get.bind(P);
      P.get = function (o) { if (o && o.isMaterial && !window.__mbS.has(o)) { window.__mbS.add(o); window.__mb.push({ m: o, at: Math.round(performance.now() / 100) / 10, st: (new Error().stack || '').split('\n').slice(2, 14).map(l => (l.match(/at (\S+)/) || [])[1]).filter(Boolean).filter(n => !/^(Object\.get|get|WebGL|renderBufferDirect|projectObject|renderObject|renderObjects|renderScene|compile|getProgram|setProgram|render|Array\.forEach|[A-Za-z$_]{1,3}|[A-Za-z]{1,2}\.[A-Za-z$_]{1,3})$/.test(n)).slice(0, 3).join('<') }); } return g(o); }; }, 2);
    try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, LS);
  page.on('console', m => { if (/\[spd\]/.test(m.text())) console.log('  console:', m.text()); });
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
  await W(16000);
  const out = await page.evaluate(() => { const R = JAX.renderer, P = R.info.programs, low = !!(JAX.MEMSAFE && JAX.MEMSAFE.low);
    // which materials use which program
    const use = new Map(); JAX.scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m) continue; const pr = R.properties.get(m); const p = pr && pr.currentProgram; if (!p) continue; let u = use.get(p); if (!u) use.set(p, u = { n: 0, ex: new Set() }); u.n++; if (u.ex.size < 3) u.ex.add((o.name || o.type) + '/' + m.type + (m.name ? ':' + m.name : '')); } });
    const rows = P.map(p => { const k = p.cacheKey.split(','), u = use.get(p); return { name: p.name, key: k, used: u ? u.n : 0, ex: u ? [...u.ex] : [] }; });
    const byName = new Map(); for (const r of rows) { const n = r.name || '?'; let L = byName.get(n); if (!L) byName.set(n, L = []); L.push(r); }
    const groups = [...byName].map(([n, L]) => { const diff = new Map(); if (L.length > 1) for (const r of L) r.key.forEach((v, i) => { if (v !== L[0].key[i]) diff.set(i, (diff.get(i) || 0) + 1); }); const unused = L.filter(r => !r.used).length;
      return { name: n, n: L.length, unused, diffIdx: [...diff].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([i, c]) => i + ':' + c + ' e.g. ' + L.map(r => (r.key[i] || '').slice(0, 30)).filter((v, j, a) => a.indexOf(v) === j).slice(0, 4).join(' / ')), ex: L.flatMap(r => r.ex).slice(0, 4) }; }).sort((a, b) => b.n - a.n);
    const inScene = new Set(); JAX.scene.traverse(o => inScene.add(o)); const holders = new Map();
    for (const e of window.__mb) { const pr = R.properties.get(e.m), p = pr && pr.currentProgram; if (!p || (use.get(p) && use.get(p).n)) continue; const k = (e.m.name || e.m.type) + ' | @' + Math.round(e.at) + 's ' + (e.st || '?').slice(0, 90); const h = holders.get(k) || { n: 0, progs: new Set(), inScene: 0 }; h.progs.add(p); h.n++; holders.set(k, h); }
    const hold = [...holders].map(([k, h]) => [k, h.progs.size, h.inScene]).sort((a, b) => b[1] - a[1]).slice(0, 40);
    const lc = new Map(); for (const r of rows) { const k = r.key; if (!/^(MeshStandardMaterial|MeshPhysicalMaterial|MeshLambertMaterial|MeshPhongMaterial|MeshToonMaterial|physical|standard|lambert|phong|toon)$/i.test(k[0])) continue; const c = 'dir' + k[33] + ' pt' + k[34] + ' spot' + k[35] + ' hemi' + k[37] + ' sh' + k[39] + '/' + k[40] + '/' + k[41]; const e = lc.get(c) || [0, 0]; e[0]++; if (!r.used) e[1]++; lc.set(c, e); }
    const ut = {}; P.forEach((p, i) => { if (!rows[i].used) { const k = p.usedTimes; ut[k] = (ut[k] || 0) + 1; } }); window.__ut = ut;
    const lit = rows.filter(r => /^(physical|standard|lambert|phong|toon)$/i.test(r.key[0])).length;
    /* the patch stacks: programs whose key is the same up to the custom part (the last entry: the material's customProgramCacheKey, the patch tags '|hit2|fac4...'),
       so they differ ONLY in which patches they carry: per token, how many programs would fold if that patch were on every material of the group */
    const base = new Map(); for (const p of P) { const k = p.cacheKey, i = k.lastIndexOf(','), b = k.slice(0, i), c = k.slice(i + 1); let L = base.get(b); if (!L) base.set(b, L = []); L.push(c); }
    const tok = new Map(); let foldable = 0; for (const [b, L] of base) { if (L.length < 2) continue; foldable += L.length - 1; const sets = L.map(c => new Set(c.split('|').filter(Boolean).map(t => t.length > 24 ? 'fn' : t)));
      const all = new Set(sets.flatMap(x => [...x])); for (const t of all) { const has = sets.filter(x => x.has(t)).length; if (has < sets.length) tok.set(t, (tok.get(t) || 0) + Math.min(has, sets.length - has)); } }
    const TOK = (window.__tok || 'ac1'), mp = new Map(); JAX.scene.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m) continue; const pr = R.properties.get(m), p = pr && pr.currentProgram; if (!p) continue; let L = mp.get(p); if (!L) mp.set(p, L = new Set()); if (L.size < 4) L.add((o.name || (o.parent && o.parent.name) || o.type) + '/' + m.type.replace('Material', '') + (m.name ? ':' + m.name.slice(0, 20) : '') + ' ud:' + Object.keys(m.userData).join('|').slice(0, 60)); } });
    const side = { with: new Map(), without: new Map() }; for (const [b, L] of base) { if (L.length < 2) continue; const has = L.map(c => c.split('|').includes(TOK)); if (!has.some(Boolean) || has.every(Boolean)) continue;
      for (const p of P) { const k = p.cacheKey, i = k.lastIndexOf(','); if (k.slice(0, i) !== b) continue; const w = k.slice(i + 1).split('|').includes(TOK) ? side.with : side.without; for (const e of (mp.get(p) || ['(unused) ' + k.slice(i + 1).slice(0, 60)])) w.set(e, (w.get(e) || 0) + 1); } }
    const ex = []; for (const [b, L] of base) { if (L.length < 2 || ex.length >= 6) continue; const tg = L.map(c => c.split('|').filter(Boolean).map(t => t.length > 24 ? 'fn' : t).join('|')); if (tg.some(t => t.includes(TOK))) ex.push(tg); }
    const patch = { ex, side: { with: [...side.with].slice(0, 12), without: [...side.without].slice(0, 20) }, foldable, groups: [...base.values()].filter(L => L.length > 1).length, tokens: [...tok].sort((a, b) => b[1] - a[1]).slice(0, 25) };
    return { patch, ut: window.__ut, lightCfg: [...lc].sort((a, b) => b[1][0] - a[1][0]), lit, hold, low, total: P.length, unusedTotal: rows.filter(r => !r.used).length, groups: groups.slice(0, 30), keyLen: rows[0] ? rows[0].key.length : 0 }; });
  console.log(`[${label}] programs ${out.total} (LOW ${out.low}), not used by anything in the scene now: ${out.unusedTotal}`);
  console.log('  PATCH STACKS: programs that differ only in their patch tags:', out.patch.foldable, 'extra in', out.patch.groups, 'groups; tags that split them (count):', JSON.stringify(out.patch.tokens));
  for (const e of out.patch.ex) console.log('  group:', JSON.stringify(e));
  console.log('  split by the tag: WITH', JSON.stringify(out.patch.side.with)); console.log('  WITHOUT', JSON.stringify(out.patch.side.without));
  console.log('  unused programs by usedTimes:', JSON.stringify(out.ut));
  console.log('  lit programs', out.lit, 'by light setup [programs, unused]:', JSON.stringify(out.lightCfg));
  console.log('  who holds the UNUSED programs (material | maker / stack, programs, objects still in the scene):'); if (process.argv.includes('--hold')) for (const [k, n, i] of out.hold) console.log(`    ${String(n).padStart(3)}  ${k}  (in scene ${i})`);
  if (!process.argv.includes('--groups')) out.groups = [];
  for (const g of out.groups) console.log(`  ${String(g.n).padStart(3)} ${g.name}  unused ${g.unused}  ex ${g.ex.join(' | ').slice(0, 140)}\n        differ at ${g.diffIdx.join(' ; ').slice(0, 400)}`);
  writeFileSync(path.join(root, 'tools', `progcensus_${label}.json`), JSON.stringify(out, null, 1));
} catch (e) { console.log('ERR', e && e.message || e); } finally { await browser.close(); srv.kill(); }
