// tools/w1kpartsshot.mjs -- `node tools/w1kpartsshot.mjs <outdir> [--only=name,name]`: the core tower's PARTS SHEET (src/12s_w1kparts.js) headless.
// Boots ?sb=w1core&sheet, hides the HUD, shoots the whole shelf (day dead / night full) and every part close (full detail + its far LOD behind) by day and by
// night, powered FULL, and prints each part's draws / tris (full + far LOD) and the frame's. Frames are PNG (convert to webp for the repo).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const sub = process.argv.includes('--sub'), chk = process.argv.includes('--check'), only = ((process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { const p = await b.newPage({ viewport: { width: 800, height: 600 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|w1k/.test(t)) errs.push(t.slice(0, 300)); });
  await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
  await p.route(/src\/12s_w1kparts\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  await p.goto(`http://localhost:${port}/index.html?sb=w1core${chk ? '' : '&' + (sub ? 'sub' : 'sheet')}&go=1&noacct`);
  await p.waitForFunction(chk => window.JAX && JAX.w1kparts && (chk || JAX.w1kparts.W1KP.built) && window.LOADDONE && !document.getElementById('load') && window.__ev, chk, { timeout: 600000, polling: 500 });
  const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted'); await p.waitForTimeout(3000);
  if (chk) { // --check: the plain tower sandbox (no sheet: nothing but the warm group has drawn the masters), then BRAND-NEW material instances + every sub-assembly built in play
    await p.waitForTimeout(6000); const r = await p.evaluate(async () => { const K = JAX.w1kparts, THREE = JAX.THREE, cam = __ev('camera'), sc = __ev('scene'), c0 = K.cprog(), p0 = K.progs(), M = K.mats(), g = new THREE.Group();
      for (const n of Object.keys(K.W1KSUBS)) g.add(K.sub(n, { screen: 1 }, M)); for (const n of Object.keys(K.W1KPARTS)) g.add(K.mesh(n, {}, M));
      g.position.copy(cam.position).add(new THREE.Vector3(0, -2, -30).applyQuaternion(cam.quaternion)); sc.add(g); for (let i = 0; i < 10; i++) await new Promise(r => requestAnimationFrame(r)); sc.remove(g);
      return { fade: !!__ev('typeof PLOAD !== "undefined" && PLOAD.fade'), cprogBefore: c0, cprogAfter: K.cprog(), programsBefore: p0, programsAfter: K.progs(), last: typeof CPROG !== 'undefined' ? CPROG.log.slice(-3) : null }; });
    console.log(JSON.stringify({ check: r, errs })); await b.close(); srv.kill(); process.exit(0); }
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
    const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); window.__cam = null;
    Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
      const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: Rr.info.render.calls, tris: Rr.info.render.triangles }; return o; }; });
  const items = await p.evaluate(() => JAX.w1kparts.W1KP.items.map(i => ({ name: i.name, at: i.at, sz: i.sz, full: i.full, far: i.far })));
  const R = { items: items.map(i => ({ name: i.name, full: i.full, far: i.far })) };
  const shot = async (file, q, l, f = 50) => { await p.evaluate(([q, l, f]) => { window.__cam = [q, l, f]; }, [q, l, f]); await p.waitForTimeout(1800);
    await p.screenshot({ path: path.join(out, file + '.png') });
    return await p.evaluate(() => window.__info); };
  const C = await p.evaluate(() => JAX.w1kparts.W1KP.c.toArray()), Y = await p.evaluate(() => JAX.w1kparts.W1KP.Y), pre = sub ? 'w1ksub' : 'w1kpart';
  R.progs = await p.evaluate(() => ({ atBuild: JAX.w1kparts.W1KP.prog0, now: JAX.w1kparts.progs(), cprogAtBuild: JAX.w1kparts.W1KP.cprog0, cprogNow: JAX.w1kparts.cprog() }));
  for (const night of [false, true]) { const tag = night ? 'night' : 'day';
    await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); JAX.w1kparts.state(n ? 'open' : 'dead'); }, night); await p.waitForTimeout(6000);
    R['shelf_' + tag] = await shot(pre + 's_shelf_' + tag, [C[0], Y + 28, C[2] + 62], [C[0], Y + 3, C[2] - 6], 62); log('shelf ' + tag); }
  for (const night of [false, true]) { const tag = night ? 'night' : 'day';
    await p.evaluate(([n, sb]) => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); JAX.w1kparts.state(sb ? (n ? 'open' : 'half') : 'full'); }, [night, sub]); await p.waitForTimeout(sub ? 9000 : 3500);
    for (const [k, it] of items.entries()) { if (only.length && !only.includes(it.name.split(' ')[0])) continue; const s = it.sz, a = it.at, mid = [a[0], a[1] + s * .45, a[2] - 1];
      R[it.name + '_' + tag] = await shot(`${pre}_${String(k).padStart(2, '0')}_${it.name.replace(/[^a-z]/gi, '')}_${tag}`, [a[0] + s * .95, a[1] + s * .75, a[2] + s * 1.7], mid, 50); }
    log('parts ' + tag); }
  if (sub) { // the DOOR SEQUENCE (night): full -> open, frames through it; the BAY shutters: dead vs full
    const it = items.find(i => i.name === 'doorSet'), a = it.at, s = it.sz, cam = [[a[0] + s * .5, a[1] + s * .35, a[2] + s * 1.1], [a[0], a[1] + 4, a[2] - 1], 50];
    await p.evaluate(() => { __ev(`TIME.mode = 'NIGHT'`); JAX.w1kparts.state('full'); }); await p.waitForTimeout(9000);
    await p.evaluate(c => { window.__cam = c; }, cam); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, 'w1ksub_door_seq0.png') });
    await p.evaluate(() => JAX.w1kparts.state('open')); const t0 = Date.now();
    for (const [k, gt] of [[1, .5], [2, 1.4], [3, 2.6], [4, 4.6]]) { await p.waitForFunction(g => JAX.w1kparts.W1KP.D.ot >= g, gt, { timeout: 120000, polling: 100 }); await p.screenshot({ path: path.join(out, 'w1ksub_door_seq' + k + '.png') }); R['door_t' + k] = await p.evaluate(() => { const U = JAX.w1kparts.W1KP.mats.U; return { ot: +JAX.w1kparts.W1KP.D.ot.toFixed(2), bolts: +U.uBo.value.toFixed(2), leaves: +U.uDo.value.toFixed(2) }; }); }
    // 0 NEW PROGRAMS IN PLAY: a fresh door set + bay + crown built NOW (well after the loader), drawn for a few frames; the compile counter must not move
    R.inPlay = await p.evaluate(async () => { const K = JAX.w1kparts, THREE = JAX.THREE, cam = __ev('camera'), sc = __ev('scene'), c0 = K.cprog(), p0 = K.progs(), M = K.W1KP.mats, g = new THREE.Group(); for (const [n, o] of [['doorSet', {}], ['bay', { screen: 1 }], ['crown', {}], ['room', {}]]) { const m = K.sub(n, o, M); g.add(m); }
      g.position.copy(cam.position).add(new THREE.Vector3(0, -2, -30).applyQuaternion(cam.quaternion)); sc.add(g); for (let i = 0; i < 8; i++) await new Promise(r => requestAnimationFrame(r)); sc.remove(g); return { cprogBefore: c0, cprogAfter: K.cprog(), programsBefore: p0, programsAfter: K.progs() }; });
    log('door seq + in-play compile check'); }
  R.errs = errs.slice(0, 8); console.log(JSON.stringify(R));
} finally { await b.close(); srv.kill(); }
