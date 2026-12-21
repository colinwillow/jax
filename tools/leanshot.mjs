// LEAN COST TABLE (src/12y_lean.js): node tools/leanshot.mjs [label] [--secs=12] [--fight] [--shots]
// Headless iPhone 13 (LOW by phone default), the story city with LEAN ON (jax.leanbase=1, every frill held), no enemies (jax.norob: a fixed scene). One boot; then
// SEGMENTS at ONE spot 120 m down cityperf's route (she never moves after a 10 s settle: no chunk streaming), 3 camera yaws each: LEAN, then each frill alone with a
// LEAN segment after it (a frill's cost = it minus the mean of the LEAN segments either side: drift cancels), then LEAN + ALL.
// Per segment: frame ms (swiftshader: relative only), draws, ktris per frame, programs compiled in it. Ranked by draws added. --shots: a frame per segment
// to images/feedback/lean_<label>_<id>.jpg. Output: tools/leanshot_<label>.json.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const label = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'run', SECS = +(arg('secs') || 6), FIGHT = process.argv.includes('--fight'), SHOTS = process.argv.includes('--shots');
const port = 9600 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); const W = ms => new Promise(r => setTimeout(r, ms));
let code = 0;
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.bots', '0'], ['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.god', '1'], ['jax.lowruns', '0'], ['jax.leanbase', '1'], ['jax.leanbase.add', '{}'], ['jax.norob', '1']]) localStorage.setItem(k, v); } catch (e) {}
    const M = window.__ln = { rec: false, n: 0, ms: 0, calls: 0, tris: 0, last: 0 };
    const tick = t => { requestAnimationFrame(tick); if (M.rec && M.last) { M.n++; M.ms += t - M.last; } M.last = t; }; requestAnimationFrame(tick); });
  { const parts = readFileSync(path.join(root, 'src/PARTS.txt'), 'utf8').split(/\s+/).filter(Boolean), last = parts[parts.length - 1]; await page.route(new RegExp('src/' + last + '\\.js'), async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); }); }
  const t0 = Date.now(); await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.lean)).catch(() => false)) break; await W(1000); }
  console.error(`[${label}] in play after ${Math.round((Date.now() - t0) / 1000)} s; LEAN on: ${await page.evaluate(() => JAX.lean.LNB.on)}`); await W(9000);
  await page.evaluate(() => { const R = JAX.renderer, M = window.__ln, inf = R.info, r0 = inf.reset.bind(inf); inf.reset = function () { if (M.rec) { M.calls += inf.render.calls; M.tris += inf.render.triangles; M.f = (M.f || 0) + 1; } return r0(); };
    const P = JAX.player; M.start = P.pos.clone().add(new JAX.THREE.Vector3(Math.sin(2) * 40, 0, -120)); P.pos.copy(M.start); if (P.vel) P.vel.set(0, 0, 0); });
  await W(10000);   /* the chunks round the spot stream in, then she never moves: the same city in every segment */
  const ids = await page.evaluate(() => JAX.lean.ids()), segs = [['warm', []], ['LEAN', []]], rows = []; for (const i of ids) segs.push([i, [i]], ['LEAN', []]); segs.push(['ALL', ids]);
  for (const [name, on] of segs) {
    const r = await page.evaluate(async ([on, SECS, FIGHT]) => { const J = JAX, M = window.__ln, L = J.lean; for (const id of L.ids()) L.LNB.add[id] = on.includes(id); L.sweep(); const P = J.player, S = M.start;
      const p0 = J.renderer.info.programs.length, YAWS = [Math.PI, Math.PI * .5, Math.PI * 1.5], hold = async (ms, y) => { const t = performance.now(); while (performance.now() - t < ms) { P.pos.copy(S); if (P.vel) P.vel.set(0, 0, 0); P.yaw = y; try { J.camYawSet ? J.camYawSet(y) : (window.__ev && window.__ev('camYaw = ' + y)); } catch (e) {} await new Promise(r => requestAnimationFrame(r)); } };
      Object.assign(M, { n: 0, ms: 0, calls: 0, tris: 0, f: 0 }); let p1 = 0;
      for (let k = 0; k < YAWS.length; k++) { M.rec = false; await hold(k === 0 ? 2500 : 1200, YAWS[k]); if (!k) p1 = J.renderer.info.programs.length; M.last = 0; M.rec = true; await hold(SECS * 1000 / YAWS.length, YAWS[k]); M.rec = false; }
      const f = Math.max(1, M.f); return { ms: +(M.ms / Math.max(1, M.n)).toFixed(1), draws: Math.round(M.calls / f), ktris: +(M.tris / f / 1000).toFixed(1), progsSettle: p1 - p0, progsIn: J.renderer.info.programs.length - p1, hid: L.LNB.hid, err: L.LNB.err }; }, [on, SECS, FIGHT]);
    r.seg = name; rows.push(r); console.error(`  ${name.padEnd(9)} ${r.ms} ms · ${r.draws} draws · ${r.ktris}k tris · +${r.progsSettle}/${r.progsIn} progs · hidden ${r.hid}`);
    if (SHOTS) { const f = `images/feedback/lean_${label}_${name}.jpg`; writeFileSync(path.join(root, f), await page.screenshot({ type: 'jpeg', quality: 80 })); } }
  const R2 = rows.filter(r => r.seg !== 'warm'), leanR = R2.filter(r => r.seg === 'LEAN'), avgL = k => +(leanR.reduce((a, r) => a + r[k], 0) / leanR.length).toFixed(1);
  const base = { draws: Math.round(avgL('draws')), ktris: avgL('ktris'), ms: avgL('ms'), spread: [Math.min(...leanR.map(r => r.draws)), Math.max(...leanR.map(r => r.draws))] }, names = await page.evaluate(() => Object.fromEntries(JAX.lean.LEANF.map(F => [F.id, F.name])));
  const ranked = R2.map((r, i) => [r, i]).filter(([r]) => r.seg !== 'LEAN' && r.seg !== 'ALL').map(([r, i]) => { const a = R2[i - 1], b = R2[i + 1], bd = (a.draws + b.draws) / 2, bt = (a.ktris + b.ktris) / 2, bm = (a.ms + b.ms) / 2; return { id: r.seg, name: names[r.seg], dDraws: Math.round(r.draws - bd), dKtris: +(r.ktris - bt).toFixed(1), dMs: +(r.ms - bm).toFixed(1), progs: r.progsSettle + r.progsIn, ...r }; }).sort((a, b) => b.dDraws - a.dDraws || b.dKtris - a.dKtris);
  const all = rows[rows.length - 1];
  console.log(`\nLEAN COST TABLE (headless swiftshader, iPhone 13 LOW; ${SECS} s per segment, ${FIGHT ? 'with' : 'no'} fight; ms relative only)`);
  console.log(`LEAN alone (avg of ${leanR.length}, draws ${base.spread.join('-')}): ${base.draws} draws · ${base.ktris}k tris · ${base.ms} ms/frame        LEAN + ALL: ${all.draws} draws · ${all.ktris}k tris · ${all.ms} ms/frame`);
  console.log('frill'.padEnd(10) + '+draws'.padStart(8) + '+ktris'.padStart(9) + '+ms'.padStart(8) + 'progs'.padStart(7) + '   what');
  for (const r of ranked) console.log(r.id.padEnd(10) + String(r.dDraws).padStart(8) + String(r.dKtris).padStart(9) + String(r.dMs).padStart(8) + String(r.progs).padStart(7) + '   ' + r.name);
  writeFileSync(path.join(root, 'tools', 'leanshot_' + label + '.json'), JSON.stringify({ label, secs: SECS, fight: FIGHT, base, all, ranked, errs }, null, 1));
  if (errs.length) console.log('page errors:', JSON.stringify(errs.slice(0, 5)));
} catch (e) { console.error('leanshot:', e.message); code = 1; } finally { await browser.close(); srv.kill(); }
process.exit(code);
