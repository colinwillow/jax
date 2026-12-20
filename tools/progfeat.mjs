// SHADER PROGRAMS BY FEATURE (Colin's b2440 crash at 84 s: "OVER BUDGET progs 366 vs 250"): node tools/progfeat.mjs [label] [--gate] [--secs=15] [--ls='{"k":"v"}']
// Boots the STORY CITY as his phone does (iPhone 13 emulation, LOW by phone default, ?go=1), waits for jack-in (the loader gone) + --secs (past the 8 s stale
// program drop), then attributes EVERY live shader program to the FEATURES whose materials use it: each scene object's material -> its WebGLProgram
// (renderer.properties.currentProgram); the feature = the top-level object's name, else the function that added it (00 scene.add's _by: a function name
// or a joined-module line Lnnnn, mapped back to src part:line here). A program used by one feature is EXCLUSIVE to it; by several, SHARED. Programs no
// scene object uses are UNCLAIMED (shadow / depth variants, post passes, warm-only leftovers), named by three's shader name.
// --gate: exit 1 when the programs at jack-in exceed the LOW loader budget (10_update LDB.progs, read from the source) -- tools/check.sh --progs.
// Swiftshader: the program COUNT matches the phone's (same three.js cache keys); ms do not. Output: tools/progfeat_<label>.json + a table.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', gate = process.argv.includes('--gate'), secs = +(arg('secs') || 15), LS = arg('ls') || '{}';
const src = f => readFileSync(path.join(root, f), 'utf8'), PARTS = src('src/PARTS.txt').split(/\s+/).filter(Boolean), last = PARTS[PARTS.length - 1];
const LDB = +((src('src/10_update.js').match(/const LDB = \{ progs: (\d+)/) || [])[1] || 250);
const PL = (() => { const L = []; let at = 1; for (const q of PARTS) { L.push([at, q]); at += src('src/' + q + '.js').split('\n').length; } return L; })();   /* index.html joins the parts with '\n' */
const where = k => String(k).replace(/^<?L(\d+)>?$/, (m, d) => { d = +d; let b = PL[0]; for (const e of PL) if (e[0] <= d) b = e; return b[1] + ':' + (d - b[0] + 1); });
const part = k => { const m = /^(\w+):\d+$/.exec(k); return m ? m[1] : null; };
const port = 9300 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.bots', '0']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [LS]);
  /* WHO CREATED each program: the loader warms one object at a time (renderer.compile(o)); play draws through renderBufferDirect. A program born in either call
     is credited to that object's feature. Injected after 00_core (the renderer exists, scene.add tags _by), before any part warms anything. */
  const CREATOR = `;(() => { const R = renderer, born = window.__born = new Map(), nm = o => o.name || (o.userData && o.userData._by) || '', feat = o => { if (!o) return '?'; if (o === scene) return '(whole scene)'; if (o.isScene) return '(' + (o === stage ? 'title stage' : 'scene ' + (o.name || 'other')) + ')'; let top = o, sub = o; for (let q = o; q && q.parent; q = q.parent) { sub = top; top = q.parent; if (top === scene) break; } if (top === scene) return nm(sub) || nm(o) || sub.type; const sc = top === stage ? 'title stage' : top.isScene ? 'scene ' + (top.name || 'other') : 'detached'; return '(' + sc + ') ' + (nm(sub) || nm(o) || o.type); }; const note = (who, n0) => { const P = R.info.programs; for (let i = n0; i < P.length; i++) if (!born.has(P[i])) born.set(P[i], who); }; const c0 = R.compile; R.compile = function (o) { const n0 = R.info.programs.length; try { return c0.apply(this, arguments); } finally { note('warm ' + feat(o), n0); } }; const b0 = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, geo, mat, obj) { const n0 = R.info.programs.length; try { return b0.apply(this, arguments); } finally { if (R.info.programs.length > n0) note((mat && (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial) ? 'shadow ' : 'draw ') + feat(obj), n0); } }; })();`;
  await page.route(/src\/00_core\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + CREATOR }); });
  await page.route(new RegExp('src/' + last + '\\.js'), async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.__ev && window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
  const jackS = Math.round((Date.now() - t0) / 1000), atJack = await page.evaluate(() => window.__ev('renderer.info.programs.length'));
  await W(secs * 1000);
  const R = JSON.parse(await page.evaluate(() => window.__ev(`(() => {
    const progs = renderer.info.programs, idx = new Map(progs.map((p, i) => [p, i])), use = progs.map(() => new Set()), objs = progs.map(() => 0);
    const feat = o => { let top = o; for (let q = o; q && q.parent; q = q.parent) top = q; if (top.parent !== scene) return null; return top.name || (top.userData && top.userData._by) || top.type; };
    const scan = (root, tag) => root.traverse(o => { if (!o.material) return; const f = tag || feat(o) || '(detached)'; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { let P = null; try { P = renderer.properties.get(m).currentProgram; } catch (e) {}
      const i = P ? idx.get(P) : undefined; if (i !== undefined) { use[i].add(f); objs[i]++; } } });
    scan(scene); try { if (typeof stage !== 'undefined' && stage && stage !== scene) scan(stage, '(title stage)'); } catch (e) {}
    return JSON.stringify({ n: progs.length, low: !!(MEMSAFE && MEMSAFE.low), mode: MEMSAFE && (MEMSAFE.mode || MEMSAFE.label), build: BUILD,
      texMB: (() => { try { return Math.round(JAX.mem(1).mb); } catch (e) { return null; } })(), geos: renderer.info.memory.geometries,
      list: progs.map((p, i) => ({ name: p.name, used: p.usedTimes, feats: [...use[i]], objs: objs[i], born: (window.__born && window.__born.get(p)) || '(before the hook)', kh: (p.cacheKey || '').split(',').map(x => { let h = 5381; for (let i = 0; i < x.length; i++) h = (h * 33 ^ x.charCodeAt(i)) >>> 0; return h.toString(36); }), kv: (p.cacheKey || '').split(',').map(x => x.length > 40 ? '<' + x.length + ' ch>' : x) })) }); })()`)));
  const X = new Map(), S = new Map(), U = new Map(), byPart = new Map(); let shared = 0, uncl = 0;
  for (const p of R.list) { const F = p.feats.map(where);
    if (!F.length) { uncl++; U.set(p.name, (U.get(p.name) || 0) + 1); continue; }
    if (F.length === 1) { X.set(F[0], (X.get(F[0]) || 0) + 1); const pt = part(F[0]) || F[0]; byPart.set(pt, (byPart.get(pt) || 0) + 1); }
    else { shared++; for (const f of F) S.set(f, (S.get(f) || 0) + 1); } }
  const srt = m => [...m].sort((a, b) => b[1] - a[1]);
  const born = new Map(), bornUn = new Map(), bornPart = new Map(); for (const p of R.list) { const b = p.born.replace(/(warm |draw |shadow )(.*)/, (m, a, c) => a + where(c)); born.set(b, (born.get(b) || 0) + 1); if (!p.feats.length) bornUn.set(b, (bornUn.get(b) || 0) + 1);
    const f = b.replace(/^(warm|draw|shadow) /, ''), pt = part(f) || f; bornPart.set(pt, (bornPart.get(pt) || 0) + 1); }
  /* NEAR-DUPLICATES (the perf worker's ask: the cheapest merges): programs whose cache keys (three's key, split at commas, each piece hashed) differ in
     exactly ONE piece. Grouped by the key with that piece masked; the LAST piece is the material's customProgramCacheKey, the others a define / a parameter. */
  const ND = new Map(); R.list.forEach((p, i) => { const F = p.kh.length; for (let k = 0; k < F; k++) { const m = F + '|' + k + '|' + p.kh.slice(0, k).join(',') + '|' + p.kh.slice(k + 1).join(','); let g = ND.get(m); if (!g) ND.set(m, g = { k, F, ids: [] }); g.ids.push(i); } });
  const nearDup = [...ND.values()].filter(g => g.ids.length > 1).sort((a, b) => b.ids.length - a.ids.length).map(g => { const P = g.ids.map(i => R.list[i]); return { programs: g.ids.length, saves: g.ids.length - 1, piece: g.k === g.F - 1 ? 'custom key (last)' : 'piece ' + g.k + ' of ' + g.F,
    shader: [...new Set(P.map(p => p.name || '?'))].slice(0, 3).join(' / '), values: [...new Set(P.map(p => p.kv[g.k]))].slice(0, 8), around: P[0].kv.slice(Math.max(0, g.k - 2), g.k).join(','), creators: [...new Set(P.map(p => p.born.replace(/(warm |draw |shadow )(.*)/, (m, a, c) => a + where(c))))].slice(0, 6) }; });
  const ndProgs = new Set(); for (const g of ND.values()) if (g.ids.length > 1) for (const i of g.ids) ndProgs.add(i);
  const out = { label, build: R.build, low: R.low, jackInS: jackS, programsAtJackIn: atJack, programsAfter: R.n, afterSecs: secs, budget: LDB, texMB: R.texMB, geos: R.geos, createdBy: srt(born), createdByFeature: srt(bornPart), unclaimedCreatedBy: srt(bornUn), exclusive: srt(X), exclusiveByPart: srt(byPart), sharedPrograms: shared, sharedBy: srt(S).slice(0, 40), unclaimed: uncl, unclaimedByShader: srt(U), nearDupPrograms: ndProgs.size, nearDup, errs };
  writeFileSync(path.join(root, 'tools', 'progfeat_' + label + '.json'), JSON.stringify(out, null, 1));
  console.log(`b${R.build} ${R.low ? 'LOW' : 'NOT LOW (!)'} -- jack-in after ${jackS} s: ${atJack} programs; +${secs} s: ${R.n} (budget ${LDB}) · tex ${R.texMB} MB · geos ${R.geos}`);
  console.log(`  exclusive to one feature: ${R.n - shared - uncl} · shared by several: ${shared} · unclaimed (no scene object uses it): ${uncl}`);
  console.log('  CREATED BY (who made each live program: warm = the loader, draw / shadow = in play):'); for (const [k, v] of srt(born).slice(0, 50)) console.log('   ' + String(v).padStart(4) + '  ' + k);
  console.log('  created, by feature:', srt(bornPart).slice(0, 30).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  UNCLAIMED, created by:', srt(bornUn).slice(0, 20).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  EXCLUSIVE programs by feature (owner -> count):'); for (const [k, v] of srt(X).slice(0, 45)) console.log('   ' + String(v).padStart(4) + '  ' + k);
  console.log('  by part file:', srt(byPart).slice(0, 25).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  UNCLAIMED by shader:', srt(U).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  features using SHARED programs:', srt(S).slice(0, 15).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log(`  NEAR-DUPLICATES: ${ndProgs.size} programs are in a family whose keys differ in ONE piece (${nearDup.length} families; a merge saves size - 1 each):`);
  for (const g of nearDup.slice(0, 30)) console.log('   ' + String(g.programs).padStart(3) + ' (saves ' + g.saves + ')  ' + g.piece.padEnd(18) + ' ' + g.shader.slice(0, 26).padEnd(27) + ' after [' + g.around.slice(0, 40) + '] = ' + JSON.stringify(g.values).slice(0, 70) + '  by ' + g.creators.join(', ').slice(0, 110));
  if (errs.length) console.log('  page errors:', JSON.stringify(errs.slice(0, 5)));
  if (gate) { const n = Math.max(atJack, R.n); if (!R.low) { console.log('progs gate FAIL: the run was not LOW (phone default) -- can\'t judge'); code = 1; } else if (n > LDB) { console.log(`progs gate FAIL: ${n} programs at jack-in > LOW budget ${LDB} (10_update LDB.progs). tools/progfeat_${label}.json names who.`); code = 1; } else console.log(`progs gate ok: ${n} <= ${LDB}`); }
} catch (e) { console.error('progfeat:', e.message); code = 1; } finally { await browser.close(); srv.kill(); }
process.exit(code);
