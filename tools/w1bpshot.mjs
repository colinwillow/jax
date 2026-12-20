// tools/w1bpshot.mjs -- `node tools/w1bpshot.mjs [out-prefix] [--tag=bNNNN]`: World 1 parts #3 + #4 frames (?sb=w1props, the PARTS SHEET): the shelf in DAY and
// NIGHT (wide + close-ups), each part's cost (JAX.w1bp.cost), the frame totals, then the BREAK TEST (the barrel blown by the barrier wall: before / blast /
// burning / settled) and every shader program compiled IN PLAY (JAX.CUPL after the loader: must be 0 from this piece). Boots the main game headless (swiftshader).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7600 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'images/feedback/w1bp';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 760, height: 520 }, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 300))); p.on('console', m => { const t = m.text(); if (/w1bp|w1props|TypeError|ReferenceError/.test(t)) console.error('console', t.slice(0, 300)); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1props&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.w1bp && JAX.w1bp.W1BP.built && JAX.sess && !JAX.sess.sel() && !(JAX.WARMUP && JAX.WARMUP.hold))).catch(() => false)) break; await W(1000); }
    console.error('w1bpshot: in play after', Math.round((Date.now() - t0) / 1000), 's');
    const c0 = await p.evaluate(() => ({ c: JAX.CUPL.c, n: JAX.CUPL.log.length }));
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#w1bpui, #perf, #hud, .hud, #joy, #pads { visibility: hidden !important; }'; document.head.appendChild(st); });
    const cam = (e, l) => p.evaluate(([e, l]) => { const X = JAX.w1bp.W1BP.site[0], Z = JAX.w1bp.W1BP.site[1]; JAX.camHook = e ? (c => { c.position.set(X + e[0], e[1], Z + e[2]); c.lookAt(X + l[0], l[1], Z + l[2]); c.updateMatrixWorld(); }) : null; }, [e, l]);
    const shot = async (n, ms = 700) => { await W(ms); await p.screenshot({ path: `${OUT}_${n}.png` }); console.error('shot', n); };
    const hideHud = () => p.evaluate(() => { for (const el of document.querySelectorAll('body > *:not(canvas):not(#w1bplbl)')) el.style.visibility = 'hidden'; });
    const stat = async tag => console.log(JSON.stringify({ tag, ...(await p.evaluate(() => { const r = JAX.renderer.info.render; return { calls: r.calls, tris: r.triangles, programs: JAX.renderer.info.programs.length, err: JAX.w1bp.err() }; })) }));
    await W(2500); await hideHud(); console.log(JSON.stringify({ cost: await p.evaluate(() => JAX.w1bp.cost()) }));
    const views = { wide: [[4, 7, 14], [4, 1.5, -2]], bricks: [[-22.5, 2.3, 3.2], [-23, 1.1, -2.5]], lamps: [[-12, 3.2, 5.5], [-12, 3.1, -2.5]], head: [[-10.6, 5.1, 1.2], [-14, 5.4, -1.3]], crate: [[-3.5, 2.2, 3.4], [-3, .7, -2.5]], vent: [[3.5, 2.4, 2.6], [3.5, .4, -2.5]], holo: [[14.5, 2.3, 5.2], [14.5, 1.5, -2.5]], cables: [[26, 3.2, 4.5], [26, 3.9, -3]], puddle: [[34, 1.7, 10.5], [34, 0, 5.5]], barrier: [[-17, 4.2, 32], [-15, 1.4, 23.5]], barrierT: [[1, 4.6, 31], [1, 1.2, 24]], corner: [[22, 5, 40], [13, 3.4, 28]], stack: [[27.5, 3.6, 32], [24.5, 1.7, 26]], kiosk: [[34.5, 2.8, 32.5], [33, 1.2, 26.5]], run: [[-22, 6.5, 30], [-2, 4.2, 39]] };
    for (const tm of ['DAY', 'NIGHT']) { await p.evaluate(m => JAX.w1bp.time(m), tm); await W(1500);
      for (const [k, [e, l]] of Object.entries(views)) { await cam(e, l); await shot(tm.toLowerCase() + '_' + k, 900); } await stat(tm); }
    /* FAR LOD: the lamp run from 70 m, LOD on vs off (same frame) */
    await p.evaluate(() => { const W = JAX.w1bp.W1BP; W.home.set(W.site[0] + 2, .1, W.site[1] + 70); JAX.player.pos.copy(W.home); }); await cam([2, 9, 108], [2, 3, 39]); await W(1500);   /* (the LOD reads the PLAY camera: she stands 70 m off) */ console.log(JSON.stringify({ lodOn: await p.evaluate(() => ({ far: JAX.w1bp.W1BP.nFar, tris: JAX.renderer.info.render.triangles })) })); await shot('lod_on', 300);
    await p.evaluate(() => { JAX.w1bp.W1BP.lodOn = false; }); await W(900); console.log(JSON.stringify({ lodOff: await p.evaluate(() => ({ far: JAX.w1bp.W1BP.nFar, tris: JAX.renderer.info.render.triangles })) })); await shot('lod_off', 300); await p.evaluate(() => { const W = JAX.w1bp.W1BP; W.lodOn = true; W.home.set(W.site[0], .1, W.site[1] + 6); JAX.player.pos.copy(W.home); }); await W(1200);
    /* SUB-ASSEMBLY tests (night): the melee path on a bollard + the loot crate, the blasted corner blown again */
    console.log(JSON.stringify({ melee: await p.evaluate(() => { const W = JAX.w1bp.W1BP, R = W.recs.find(r => r.id === 'bollard'), m = { last: [R.p.clone().add(new JAX.THREE.Vector3(0, .5, 0))], hitT: new Map(), t: 0 }; const n = JAX.w1bp.melee(m), n2 = JAX.w1bp.melee(m); return { hits: n, again: n2, jolt: +R.jolt.toFixed(2), hit: +R.hit.toFixed(2) }; }) }));
    await p.evaluate(() => JAX.w1bp.time('DAY')); await W(1200); await cam([25.5, 4.6, 29.5], [24, 2.9, 26]); await shot('loot_0_closed', 600);
    console.log(JSON.stringify({ loot: await p.evaluate(() => { const R = JAX.w1bp.W1BP.test.stack.at(-1); const out = []; for (let i = 0; i < 3; i++) { JAX.w1bp.melee({ last: [R.p.clone().add(new JAX.THREE.Vector3(0, .6, .62))], hitT: new Map(), t: i }); out.push([R.hp, R.open]); } return out; }) }));
    await shot('loot_1_opening', 150); await shot('loot_2_open', 1200); await p.evaluate(() => JAX.w1bp.time('NIGHT')); await W(1200);
    await cam([22, 5, 40], [13, 3.4, 28]); await shot('corner_0', 300); await p.evaluate(() => { const X = JAX.w1bp.W1BP.site[0], Z = JAX.w1bp.W1BP.site[1]; JAX.explode(new JAX.THREE.Vector3(X + 15.2, 1.2, Z + 30.2), 2.3, 1); }); await shot('corner_1_blast', 300); await shot('corner_2_settled', 4500);
    /* THE BREAK TEST at night: before, the barrel blown, the burn, the settle */
    console.log(JSON.stringify({ big: await p.evaluate(() => { const X = JAX.w1bp.W1BP.site[0], Z = JAX.w1bp.W1BP.site[1], out = []; JAX.scene.traverse(o => { if (!o.isMesh || !o.visible || (o.name || '').startsWith('w1bp')) return; o.updateMatrixWorld(); const v = new JAX.THREE.Vector3().setFromMatrixPosition(o.matrixWorld); if (Math.hypot(v.x - X, v.z - Z) < 40 && v.y > -5) { let n = o.name, q = o.parent; while (!n && q) { n = q.name; q = q.parent; } out.push((n || o.type) + ' @' + [v.x - X, v.y, v.z - Z].map(a => a.toFixed(1)).join(',')); } }); return out.slice(0, 40); }) }));
    await cam([9, 3.4, 4.5], [9, 1.2, 13.5]); await shot('break_0_before', 800);
    await p.evaluate(() => { const b = JAX.w1bp.W1BP.test.barrel; b.fuse = .05; }); await shot('break_1_blast', 250); await shot('break_2_burn', 900); await shot('break_3_settle', 3500);
    await p.evaluate(() => JAX.explode(JAX.w1bp.W1BP.test.wallAt.clone(), 2.3, 1)); await shot('break_4_wall', 300); await shot('break_5_wall_settled', 5000);
    await p.evaluate(() => JAX.w1bp.time('DAY')); await W(1200); await shot('break_6_day', 600); await stat('after break');
    const cs = await p.evaluate(c0 => ({ inPlay: JAX.CUPL.c - c0.c, log: JAX.CUPL.log.slice(c0.n).map(r => r[3]) }), c0); console.log(JSON.stringify({ compilesInPlay: cs.inPlay, who: cs.log.slice(0, 30) }));
    console.log(JSON.stringify({ cost: await p.evaluate(() => JAX.w1bp.cost()), blasts: await p.evaluate(() => JAX.w1bp.W1BP.blasts) }));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1bpshot:', e.message); srv.kill(); process.exit(1); });
