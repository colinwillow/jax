// PER-SYSTEM BUDGET (Colin, Dec 21: "~15 FPS just running round the city -- make it light"): node tools/sysbudget.mjs [label] [--gate] [--raw] [--secs=60] [--nofight] [--ls='{"k":"v"}']
// Headless iPhone 13 (LOW by phone default), the STORY CITY, the SAME fixed route as tools/cityperf.mjs (12 m/s lazy S down the streets, a fight beat every 2.5 s:
// a spawn, a blast, a kill). While she runs it, every draw is credited to its OWNER (the scene's top-level object: its name, else the function that added it,
// 00 scene.add's _by; draws in other scenes = the post passes; shadow draws marked) and every owner is put in a SYSTEM by tools/sysbudget.json's rules:
// per system the average DRAWS and TRIS per frame, the shader PROGRAMS it created (the loader's warm of its objects or its first draw), the TEXTURE MB its
// materials hold (12f GMEM's bytes for each live texture), and its JS MS per frame (10 SYS timers, the sysW-wrapped ticks, mapped by name).
// --gate: exit 1 when a system is over its line in tools/sysbudget.json (or the totals over theirs) -- tools/check.sh --sys. --raw: also print every owner.
// SWIFTSHADER: draws / tris / programs / texture MB are the phone's (same scene, same calls); JS ms and fps are NOT (compare runs, not absolutes).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', gate = process.argv.includes('--gate'), raw = process.argv.includes('--raw'), setCaps = process.argv.includes('--set-caps'), raise = process.argv.includes('--raise');
const SECS = +(arg('secs') || 60), LS = arg('ls') || '{}', NOFIGHT = process.argv.includes('--nofight');
const src = f => readFileSync(path.join(root, f), 'utf8'), PARTS = src('src/PARTS.txt').split(/\s+/).filter(Boolean), last = PARTS[PARTS.length - 1];
const CFG = JSON.parse(src('tools/sysbudget.json'));
const PL = (() => { const L = []; let at = 1; for (const q of PARTS) { L.push([at, q]); at += src('src/' + q + '.js').split('\n').length; } return L; })();   /* index.html joins the parts with '\n' */
const where = k => String(k).replace(/\bL(\d+)\b/g, (m, d) => { d = +d; let b = PL[0]; for (const e of PL) if (e[0] <= d) b = e; return b[1] + ':' + (d - b[0] + 1); });
const RULES = CFG.systems.map(s => ({ ...s, re: (s.owners || []).map(r => new RegExp(r)), jre: (s.js || []).map(r => new RegExp(r)) }));
const sysOf = (k, field = 're') => { for (const S of RULES) if (S[field].some(r => r.test(k))) return S.id; return 'other'; };
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const W = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(([ls]) => { try { for (const [k, v] of [['jax.bots', '3'], ['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.fightprof', '1']]) localStorage.setItem(k, v); const o = JSON.parse(ls); for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} }, [LS]);
  /* ONE line appended to 00_core (no line shift for the Lnnnn names): owner of an object, the draw census (while __sb.rec), program creators, frame count */
  const HOOK = `;(() => { const R = renderer, S = window.__sb = { rec: false, frames: 0, d: new Map(), born: new Map() }, nm = o => o.name || (o.userData && o.userData._by) || '', own = o => { if (!o) return '?'; if (o === scene) return '(whole scene)'; if (o.isScene) return '(' + (o === stage ? 'title stage' : 'scene ' + (o.name || 'other')) + ')'; let top = o, sub = o; for (let q = o; q && q.parent; q = q.parent) { sub = top; top = q.parent; if (top === scene) break; } if (top === scene) return nm(sub) || nm(o) || sub.type; return '(' + (top === stage ? 'title stage' : top.isScene ? 'scene ' + (top.name || 'other') : 'detached') + ') ' + (nm(sub) || nm(o) || o.type); }; S.own = own;
    const note = (who, n0) => { const P = R.info.programs; for (let i = n0; i < P.length; i++) if (!S.born.has(P[i])) S.born.set(P[i], who); };
    const c0 = R.compile; R.compile = function (o) { const n0 = R.info.programs.length; try { return c0.apply(this, arguments); } finally { note(own(o), n0); } };
    const b0 = R.renderBufferDirect; R.renderBufferDirect = function (cam, sc, geo, mat, obj) { const n0 = R.info.programs.length; try { return b0.apply(this, arguments); } finally { const sh = mat && (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial); if (R.info.programs.length > n0) note(own(obj), n0);
      if (S.rec) { const k = own(obj) + (sh ? ' [shadow]' : ''), t = geo ? (geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3 * (obj && obj.isInstancedMesh ? obj.count : 1) * (obj && obj.isPoints ? 0 : 1) : 0; let e = S.d.get(k); if (!e) S.d.set(k, e = [0, 0]); e[0]++; e[1] += t; } } };
    const inf = R.info, r0 = inf.reset.bind(inf); inf.reset = function () { if (S.rec) S.frames++; return r0(); }; })();`;
  await page.route(/src\/00_core\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + HOOK }); });
  await page.route(new RegExp('src/' + last + '\\.js'), async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.__ev && window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
  console.error(`[${label}] in play after ${Math.round((Date.now() - t0) / 1000)} s`); await W(9000);   /* past the 8 s stale program drop */
  /* THE ROUTE: tools/cityperf.mjs's, verbatim (12 m/s lazy S, a fight beat every 2.5 s) */
  await page.evaluate(([NF]) => { const J = window.JAX, S = window.__sb, P = J.player, start = P.pos.clone(); let a = 0;
    S.move = setInterval(() => { if (!S.rec) return; a += .05; const t = a * 12; P.pos.x = start.x + Math.sin(t / 60) * 40; P.pos.z = start.z - t; if (P.vel) P.vel.set(0, Math.min(0, P.vel.y), 0); P.yaw = Math.PI; }, 50);
    let beat = 0; S.fight = setInterval(() => { if (!S.rec || NF) return; beat++; const p = P.pos, ah = (k, d) => [p.x + Math.sin(k) * d, p.z - Math.abs(Math.cos(k)) * d - 6];
      try { if (J.perfSpawn) J.perfSpawn(beat); else { const [x, z] = ah(beat, 8); if (beat % 3 === 0) J.spawnFlyer(x, z); else if (J.spawnKasa && beat % 3 === 1) J.spawnKasa(x, z); } } catch (e) { S.err = String(e); }
      try { J.boom(p.x + 4, p.y + .5, p.z - 6); } catch (e) {}
      try { if (beat % 2 === 0) { const g = J.golems.filter(G => G.alive && G.pos.distanceTo(p) < 25)[0]; if (g) J.hurtGolem(g, 999, new p.constructor(0, 0, 1)); } } catch (e) {} }, 2500);
    S.ft = []; let l = 0; const tk = n => { if (!S.rec) return; requestAnimationFrame(tk); if (l) S.ft.push(n - l); l = n; }; S.rec = true; J.prof.start(); requestAnimationFrame(tk); }, [NOFIGHT]);
  await W(SECS * 1000);
  const R = JSON.parse(await page.evaluate(() => window.__ev(`(() => { const S = window.__sb; S.rec = false; clearInterval(S.move); clearInterval(S.fight); const P = JAX.prof.report(), progs = renderer.info.programs;
    /* textures: each live texture once, its GMEM bytes, credited to the first owner whose material holds it (a shared one -> the first) */
    const tex = new Map(), seen = new Set(), texOf = m => { const L = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) L.push(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) L.push(v); } return L; };
    scene.traverse(o => { if (!o.material) return; const k = S.own(o); for (const m of [].concat(o.material)) for (const t of texOf(m)) { if (seen.has(t)) continue; seen.add(t); let b = 0; try { const w = renderer.properties.get(t).__webglTexture; const g = w && GMEM.m.get(w); b = g ? g.b : 0; } catch (e) {} if (b) tex.set(k, (tex.get(k) || 0) + b); } });
    for (const [k, t] of [['(sky background)', scene.background], ['(sky environment)', scene.environment]]) { if (!t || !t.isTexture || seen.has(t)) continue; seen.add(t); try { const w = renderer.properties.get(t).__webglTexture, g = w && GMEM.m.get(w); if (g) tex.set(k, (tex.get(k) || 0) + g.b); } catch (e) {} }
    const seenW = new Set(); for (const t of seen) { try { const w = renderer.properties.get(t).__webglTexture; if (w) seenW.add(w); } catch (e) {} }
    const left = new Map(); for (const [w, v] of GMEM.m) if (!seenW.has(w)) { const k = '(unheld) ' + String(v.lab || '?').replace(/ \d+x\d+$/, ''); left.set(k, (left.get(k) || 0) + v.b); } for (const [k, b] of left) tex.set(k, (tex.get(k) || 0) + b);
    let gm = 0; for (const v of GMEM.m.values()) gm += v.b;
    const born = new Map(); for (const p of progs) { const w = S.born.get(p) || '(before the hook)'; born.set(w, (born.get(w) || 0) + 1); }
    const ft = S.ft.filter(x => x < 5000), avg = ft.reduce((a, b) => a + b, 0) / Math.max(1, ft.length);
    return JSON.stringify({ build: BUILD, low: !!(MEMSAFE && MEMSAFE.low), frames: S.frames, fps: +(1000 / avg).toFixed(1), cpu: P.cpu, draws: [...S.d], progs: progs.length, born: [...born], tex: [...tex].map(([k, b]) => [k, b / 1048576]), texTotal: gm / 1048576, sys: P.sys, err: S.err || null }); })()`)));
  /* fold owners -> systems */
  const n = Math.max(1, R.frames), sys = new Map(), row = id => { let s = sys.get(id); if (!s) sys.set(id, s = { draws: 0, ktris: 0, progs: 0, texMB: 0, jsMs: 0, owners: new Map(), js: [] }); return s; };
  for (const [k0, [d, t]] of R.draws) { const k = where(k0), s = row(sysOf(k.replace(/ \[shadow\]$/, ''))); s.draws += d / n; s.ktris += t / n / 1000; s.owners.set(k, (s.owners.get(k) || 0) + d / n); }
  for (const [k0, c] of R.born) { const k = where(k0); row(sysOf(k)).progs += c; }
  for (const [k0, mb] of R.tex) { const k = where(k0), s = row(sysOf(k)); s.texMB += mb; (s.tex = s.tex || []).push([k, mb]); }
  for (const [k, ms] of R.sys) { const id = sysOf(k, 'jre'); const s = row(id); s.jsMs += ms; s.js.push([k, ms]); }
  const tot = { draws: 0, ktris: 0, progs: R.progs, texMB: R.texTotal, jsMs: 0 }; for (const s of sys.values()) { tot.draws += s.draws; tot.ktris += s.ktris; tot.jsMs += s.jsMs; }
  const order = [...RULES.map(r => r.id), 'other'].filter(id => sys.has(id)), f1 = v => (Math.round(v * 10) / 10).toFixed(1), over = [], KEYS = ['draws', 'ktris', 'progs', 'texMB', 'jsMs'];
  const cfgOf = id => id === 'other' ? CFG.other : (CFG.systems.find(r => r.id === id) || {}), val = (id, k) => id === 'TOTAL' ? tot[k] : sys.get(id)[k];
  console.log(`b${R.build} ${R.low ? 'LOW' : 'NOT LOW (!)'} · ${SECS} s route${NOFIGHT ? ' (no fight)' : ''} · ${R.frames} frames · fps ${R.fps} (swiftshader) · cpu ${R.cpu && R.cpu.avg} ms`);
  console.log('system'.padEnd(10) + KEYS.map(k => k.padStart(17)).join('') + '   value/TARGET (cap)  ! = over the cap (the gate), ~ = over the target');
  const prow = (id, C) => { const t = (C && C.target) || {}, c = (C && C.cap) || {};
    console.log(id.padEnd(10) + KEYS.map(k => { const v = val(id, k), d = k === 'draws' || k === 'progs' ? 0 : 1, vs = d ? f1(v) : String(Math.round(v)); if (c[k] != null && v > c[k]) over.push(`${id} ${k} ${vs} > cap ${c[k]}`);
      return ((c[k] != null && v > c[k] ? '!' : t[k] != null && v > t[k] ? '~' : ' ') + vs + (t[k] != null ? '/' + t[k] : '') + (c[k] != null ? ' (' + c[k] + ')' : '')).padStart(17); }).join('')); };
  for (const id of order) prow(id, cfgOf(id)); prow('TOTAL', CFG.total);
  console.log('  (tex TOTAL = every GPU texture; progs TOTAL = every live program; js ms = SYS timers, overlapping -- relative only)');
  if (setCaps) { const cap = (C, id) => { C.cap = C.cap || {}; for (const k of KEYS) { const v = val(id, k), d = k === 'draws' || k === 'progs'; let n = v * 1.15 + (d ? 2 : k === 'jsMs' ? .3 : 1); n = d ? Math.ceil(n) : Math.ceil(n * 10) / 10; if (k === 'jsMs') n = Math.ceil((v * 1.3 + .3) * 10) / 10; if (C.cap[k] == null || n < C.cap[k] || raise) C.cap[k] = n; } };
    for (const id of order) cap(cfgOf(id), id); cap(CFG.total, 'TOTAL'); CFG.capsFrom = `b${R.build} ${label} (${new Date().toISOString().slice(0, 10)})`;
    writeFileSync(path.join(root, 'tools', 'sysbudget.json'), JSON.stringify(CFG, null, 1)); console.log('  caps written to tools/sysbudget.json (measured + 15%, only lowered' + (raise ? ', --raise: raised too' : '') + ')'); }
  if (raw || sys.has('other')) { const o = sys.get('other'); if (o) console.log('  OTHER (owners no rule names -- add them to tools/sysbudget.json):', [...o.owners].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => k + ' ' + f1(v)).join(' · '), ' | js:', o.js.sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => k + ' ' + f1(v)).join(' · ')); }
  if (raw) for (const id of order) { const s = sys.get(id); if (s.tex) console.log('  ' + id + ' TEX: ' + s.tex.sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => k + ' ' + f1(v)).join(' · ')); }
  if (raw) for (const id of order) { const s = sys.get(id); console.log('  ' + id + ': ' + [...s.owners].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + f1(v)).join(' · ') + ' | js ' + s.js.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + f1(v)).join(' · ')); }
  const out = { label, build: R.build, low: R.low, secs: SECS, fight: !NOFIGHT, frames: R.frames, fps: R.fps, cpu: R.cpu, total: tot, systems: Object.fromEntries(order.map(id => { const s = sys.get(id); return [id, { draws: +f1(s.draws), ktris: +f1(s.ktris), progs: s.progs, texMB: +f1(s.texMB), jsMs: +f1(s.jsMs), tex: (s.tex || []).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, v]) => [k, +f1(v)]), owners: [...s.owners].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [k, +f1(v)]), js: s.js.sort((a, b) => b[1] - a[1]).slice(0, 20) }]; })), over, errs };
  writeFileSync(path.join(root, 'tools', 'sysbudget_' + label + '.json'), JSON.stringify(out, null, 1));
  if (errs.length) console.log('  page errors:', JSON.stringify(errs.slice(0, 5)));
  if (gate) { if (!R.low) { console.log('sys gate FAIL: not LOW (phone default) -- can\'t judge'); code = 1; } else if (over.length) { console.log('sys gate FAIL: ' + over.join(' · ')); code = 1; } else console.log('sys gate ok: every system inside its line'); }
} catch (e) { console.error('sysbudget:', e.message); code = 1; } finally { await browser.close(); srv.kill(); }
process.exit(code);
