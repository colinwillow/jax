// tools/w1bshot.mjs -- `node tools/w1bshot.mjs <outdir> [--noshots]`: WORLD 1 Sector 01 part 2 (the BUILDING KIT, src/12s_w1bld.js) headless.
// Boots ?sb=w1bld (the parts sheet), hides the HUD and shoots the sheet by day and by night: an overview, then every shelf row in two halves (close),
// printing each frame's draws / tris, the sheet batch's own (JAX.w1bld.stat()), every part's draws-alone / tris (JAX.w1bld.parts()), and the
// shader programs linked after the loader (renderer.info.programs before / after the shots).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), shots = !process.argv.includes('--noshots'), blockM = process.argv.includes('--block'); fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|w1bld/.test(t)) errs.push(t.slice(0, 300)); });
  await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
  await p.route(/src\/12s_w1bld\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
  await p.goto(`http://localhost:${port}/index.html?sb=w1bld&go=1&noacct`);
  await p.waitForFunction(() => window.JAX && JAX.w1bld && JAX.w1bld.W1B.sheet && window.LOADDONE && !document.getElementById('load') && window.__ev, null, { timeout: 600000, polling: 500 });
  const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted'); await p.waitForTimeout(4000);
  const R = { stat: await p.evaluate(() => JAX.w1bld.stat()), parts: await p.evaluate(() => JAX.w1bld.parts().map(q => q.label + ": " + q.draws + " draws alone, " + q.tris + " tris " + JSON.stringify(q.buckets))), progs0: await p.evaluate(() => JAX.renderer.info.programs.length) };
  const C = await p.evaluate(() => { const c = JAX.w1bld.W1B.deck.c; return [c.x, c.y, c.z]; });
  if (blockM) { R.cprog0 = await p.evaluate(() => JAX.CPROG ? JAX.CPROG.n : null); R.block = await p.evaluate(() => JAX.w1bld.block()); R.cost0 = await p.evaluate(() => JAX.w1bld.cost());
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
      const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); window.__cam = null;
      Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
        const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: Rr.info.render.calls, tris: Rr.info.render.triangles }; return o; };
      __ev(`player.pos.set(W1B.deck.c.x, W1B.deck.Y + .2, W1B.deck.c.z - 6); W1B.home.p.copy(player.pos);`); });
    const B = await p.evaluate(() => { const b = JAX.w1bld.W1B.bc; return [b.x, b.y, b.z]; });
    const cams = { street: [[-44, 5, 1], [0, 7, -1], 55], aerial: [[-38, 34, -44], [-2, 4, -2], 52], rowA: [[-10, 4.5, 2.5], [-6, 5.5, -8], 62], tall: [[34, 8, 9], [16, 10, -10], 58], rowB: [[-20, 5, -2.5], [-10, 5, 8], 62] };
    const shoot = async (name, k, wait = 2200) => { const [q, l, f] = cams[k]; await p.evaluate(([q, l, f, B]) => { window.__cam = [[q[0] + B[0], q[1] + B[1], q[2] + B[2]], [l[0] + B[0], l[1] + B[1], l[2] + B[2]], f]; }, [q, l, f, B]); await p.waitForTimeout(wait);
      await p.screenshot({ path: path.join(out, 'w1blk_' + name + '.jpg'), quality: 88 }); R[name] = await p.evaluate(() => ({ ...window.__info })); log(name); };
    for (const night of [false, true]) { const tag = night ? '_night' : '_day'; await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); }, night); await p.waitForTimeout(3500);
      for (const k of ['street', 'aerial', 'rowA', 'tall', 'rowB']) await shoot('intact_' + k + tag, k); }
    await p.evaluate(() => { __ev(`TIME.mode = 'DAY'`); }); await p.waitForTimeout(2500);
    const blasts = [['rowA', [.6, 4, -5.3]], ['tall', [17, 6, -5.3]], ['rowB', [-22, 2.2, 5.3]]]; R.blasts = [];
    for (const [k, [x, y, z]] of blasts) { const [q, l, f] = cams[k]; await p.evaluate(([q, l, f, B]) => { window.__cam = [[q[0] + B[0], q[1] + B[1], q[2] + B[2]], [l[0] + B[0], l[1] + B[1], l[2] + B[2]], f]; }, [q, l, f, B]); await p.waitForTimeout(1500);
      R.blasts.push(await p.evaluate(([x, y, z, B]) => JAX.w1bld.blast(B[0] + x, B[1] + y, B[2] + z, 3.2), [x, y, z, B]));
      await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, 'w1blk_blast_' + k + '_a.jpg'), quality: 88 }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'w1blk_blast_' + k + '_b.jpg'), quality: 88 }); log('blast ' + k); }
    await p.waitForTimeout(6000); for (const k of ['street', 'aerial', 'rowA', 'tall', 'rowB']) await shoot('after_' + k + '_day', k);
    await p.evaluate(() => { __ev(`TIME.mode = 'NIGHT'`); }); await p.waitForTimeout(3500); await shoot('after_aerial_night', 'aerial'); await shoot('after_rowA_night', 'rowA');
    R.cost1 = await p.evaluate(() => JAX.w1bld.cost());
    /* THE API: the layout's call -- two buildings in the sector frame, turned a quarter (rot 1), on the shelf deck's free west end; then dispose */
    R.api = await p.evaluate(() => { const D = JAX.w1bld.W1B.deck, n0 = __ev('cells.size'), s0 = __ev('STATIC.length');
      const B = JAX.w1bld.w1bBlock([{ id: 'a', type: 'tall', at: [0, -12], w: 16, d: 16, face: 0, seed: 4 }, { id: 'b', type: 'corner', at: [0, 10], w: 14, d: 12, face: 2, seed: 9 }], { origin: [D.c.x - 40, D.Y + .2, D.c.z + 40], rot: 1, sec: 'sbtest' });
      const st = B.stat(), out = { stat: st, houses: B.houses, ledges: B.ledges.map(l => ({ depth: l.depth, top: +l.top.toFixed(2) })), roofs: B.roofs.length, colliders: B.colliders.length, cellsAdded: __ev('cells.size') - n0 };
      B.dispose(); out.afterDispose = { cellsLeft: __ev('cells.size') - n0, staticLeft: __ev('STATIC.length') - s0 }; return out; }); R.ms = await p.evaluate(() => JAX.w1bld.W1BD.ms);
    R.progsEnd = await p.evaluate(() => JAX.renderer.info.programs.length); R.cprog = await p.evaluate(() => JAX.CPROG ? { n: JAX.CPROG.n, log: [...new Set((JAX.CPROG.log || []).map(e => Array.isArray(e) ? e[0] + ' ' + e[1] + ' ' + e[2] : String(e).slice(0, 120)))] } : null); }
  if (shots && !blockM) {
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
      const J = window.JAX, Rr = J.renderer, r0 = Rr.render.bind(Rr); window.__cam = null;
      Rr.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
        const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: Rr.info.render.calls, tris: Rr.info.render.triangles }; return o; };
      __ev(`player.pos.set(W1B.deck.c.x + 60, W1B.deck.Y + .2, W1B.deck.c.z - 30); W1B.home.p.copy(player.pos);`); });   /* her out of the frames */
    const rows = await p.evaluate(() => JAX.w1bld.rows()), parts = await p.evaluate(() => JAX.w1bld.parts().map(q => ({ label: q.label, at: q.at }))), cams = {};
    R.rows = rows; rows.forEach((r, i) => { const z = r.z - C[2], d = Math.max(12, r.w * .55); cams['row' + i] = { cam: [[0, 3.6, z - d], [0, 1.9, z], 52], row: i }; });
    const close = { 'BAY + AC': [1.6, 2.2, -5.5, 1.5], 'BAY pink': [-1.2, 2, -5, 1.5], 'SHOP + SHUTTER': [1.5, 2, -6, 1.5], 'BALCONY': [2.5, 2.4, -6, 1.6], 'FIRE ESCAPE': [4, 5, -11, 4.5], 'BROKEN CORNER': [-5, 4, -7, 3],
      'WATER TANK': [2, 3, -7, 2.4], 'LEDGE (10 m)': [2, 2.5, -5, 1], 'ROOF HUT': [-3, 2.6, -6, 1.4], 'BLADE SIGN': [2, 2, -5, 1.8] };
    const back = { 'BROKEN CORNER': [5, 4.5, 6, 3], 'BALCONY': [4, 3.5, 4, 1.6], 'SHOP + SHUTTER': [0, 1.6, -2.2, 1.2] };   /* the Jobs rule: its back / inside */
    for (const q of parts) { const ri = rows.findIndex(r => Math.abs(r.z - q.at[2]) < 1), x = q.at[0] - C[0], y = q.at[1] - C[1], z = q.at[2] - C[2];
      if (close[q.label]) { const [dx, dy, dz, ly] = close[q.label]; cams['c_' + q.label.replace(/[^A-Za-z]+/g, '')] = { cam: [[x + dx, y + dy, z + dz], [x, y + ly, z], 50], row: ri }; }
      if (back[q.label]) { const [dx, dy, dz, ly] = back[q.label]; cams['b_' + q.label.replace(/[^A-Za-z]+/g, '')] = { cam: [[x + dx, y + dy, z + dz], [x, y + ly, z], 55], row: ri }; } }
    const shoot = async (name, k) => { const { cam: [q, l, f], row } = cams[k]; await p.evaluate(([q, l, f, C, row]) => { JAX.w1bld.showRow(row); window.__cam = [[q[0] + C[0], q[1] + C[1], q[2] + C[2]], [l[0] + C[0], l[1] + C[1], l[2] + C[2]], f]; }, [q, l, f, C, row]); await p.waitForTimeout(2200);
      await p.screenshot({ path: path.join(out, 'w1b_' + name + '.jpg'), quality: 88 }); R[name] = await p.evaluate(() => ({ ...window.__info })); log(name); };
    for (const night of [false, true]) { const tag = night ? '_night' : '_day';
      await p.evaluate(n => { __ev(`TIME.mode = '${n ? 'NIGHT' : 'DAY'}'`); }, night); await p.waitForTimeout(3500);
      for (const k of Object.keys(cams)) await shoot(k + tag, k); }
    await p.evaluate(() => JAX.w1bld.showRow(-1));
    await p.evaluate(() => { window.__cam = null; __ev(`TIME.mode = 'DAY'`); }); }
  R.progs1 = await p.evaluate(() => JAX.renderer.info.programs.length);
  R.w1bPrograms = await p.evaluate(() => { const set = new Set(); JAX.scene.traverse(o => { if (o.name && o.name.startsWith('w1b') && o.material) { const pr = JAX.renderer.properties.get(o.material); const P = pr && pr.currentProgram; if (P) set.add(o.material.name + (o.isInstancedMesh ? ' [inst]' : '') + ' -> #' + P.id); } }); return [...set]; });
  R.keys = await p.evaluate(() => { const o = {}; JAX.scene.traverse(q => { if (q.name && q.name.startsWith('w1b') && q.material && !o[q.material.name]) { const P = JAX.renderer.properties.get(q.material).currentProgram; if (P) o[q.material.name + (q.isInstancedMesh ? ' inst' : '')] = P.cacheKey; } }); return o; });
  R.errs = errs.slice(0, 8); console.log(JSON.stringify(R, null, 1));
} finally { await b.close(); srv.kill(); }
