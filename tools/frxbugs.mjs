// FRACTURE pass 2 bug probe (12n): node tools/frxbugs.mjs <outdir> [--root=<checkout>] [--tag=new] [--rapier=DIR]
// house 0: two blasts open its front wall, then (1) HOLE: is the hole's middle still solid to a grenade (solidAt / the part boxes)? (2) a frame
// looking IN through the hole at the back wall; (3) six bullets into the intact side wall: a frame .2 s later + how many knocked-out pieces are
// flying / landed away from where they were vs stuck in place; (4) the worst frame round the FIRST break (the first-break hitch).

import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync, existsSync, readFileSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'), TAG = arg('tag') || 'frx'; mkdirSync(out, { recursive: true });
const port = 9200 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const rdir = arg('rapier'); if (rdir && existsSync(rdir)) await page.route(/cdn\.jsdelivr\.net\/npm\/@dimforge\/rapier3d-compat@[^/]+\/dist\/(.*)$/, (r, req) => { const f = path.join(rdir, 'dist', req.url().split('/dist/')[1].split('?')[0]); r.fulfill({ status: 200, contentType: 'text/javascript', body: readFileSync(f) }); });
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.flt', 'OFF'); localStorage.setItem('jax.god', '1'); } catch (e) {}
    window.__bd = 0; for (const P of [WebGL2RenderingContext.prototype]) { const f = P.bufferData, g = P.bufferSubData; P.bufferData = function (t, d, u) { const n = typeof d === 'number' ? d : (d && d.byteLength) || 0; window.__bd += n; if (n >= 524288) (window.__big || (window.__big = [])).push(+(n / 1048576).toFixed(2)); return f.apply(this, arguments); }; P.bufferSubData = function (t, o, d) { window.__bd += (d && d.byteLength) || 0; return g.apply(this, arguments); }; }
    const F = window.__ft = []; let l = 0; const t = n => { requestAnimationFrame(t); if (l) F.push(n - l); l = n; }; requestAnimationFrame(t); });
  await page.goto(`http://localhost:${port}/index.html?sb=fracture&go=1&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && JAX.frx && JAX.frx.ready && JAX.frx.placed && (JAX.frx.phys !== 'RAPIER' || JAX.frx.wReady))).catch(() => false)) break; await W(1000); }
  await W(4000); await page.evaluate(() => { for (const d of document.querySelectorAll('body div')) { const t = (d.textContent || '').trim(); if (/^SPIKE CATCHER|^BUILD \d+ · \d+ FPS/.test(t)) d.style.visibility = 'hidden'; } });
  const g = await page.evaluate(() => { const H = JAX.frx.houses[0]; const wl = H.J.parts.filter(q => q.k === 'wall'); const zw = Math.max(...wl.map(q => q.hi[2])), xw = Math.max(...wl.map(q => q.hi[0])); return { x: H.x, z: H.z, zf: H.z + zw, lo: H.J.lo, hi: [xw, H.J.hi[1], H.J.hi[2]], name: H.name }; }); console.log('house', JSON.stringify(g));
  // the first break: worst frame over the 1.5 s after it, vs the 1.5 s before
  await page.evaluate(() => { window.__ft.length = 0; window.__bd = 0; }); await W(1500); const calm = await page.evaluate(() => Math.max(...window.__ft.splice(0))); const calmMB = await page.evaluate(() => +(window.__bd / 1048576).toFixed(2)); console.log('calm 1.5 s uploads ' + calmMB + ' MB');
  await page.evaluate(g => { JAX.camHook = (cam, P) => { P.pos.set(g.x + 6, .05, g.zf + 6); P.vel.set(0, 0, 0); P.hp = 999; cam.position.set(g.x - .6, 2.0, g.zf + 5.5); cam.lookAt(g.x - .6, 1.7, g.z - 1); }; window.__bd = 0; window.__big = []; JAX.frxBlast(g.x - 1.0, 1.3, g.zf - .5, 1.5, .7); }, g);
  await W(1500); const first = await page.evaluate(() => { const f = window.__ft.splice(0); return { max: Math.max(...f), n: f.length, mb: +(window.__bd / 1048576).toFixed(2), big: window.__big || [] }; });
  const hole1 = await page.evaluate(g => { const p = { x: g.x - 1.0, y: 1.3, z: g.zf - .12 }; return { solidAtBlastCentre: typeof JAX.solidAt === 'function' ? JAX.solidAt(p) : 'n/a', partBoxStill: JAX.frx.houses[0].pStatic.flat().some(b => p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z && JAX.frx.statics.includes(b) && (!JAX.STATIC || JAX.STATIC.includes(b))), statics: JAX.STATIC ? JAX.STATIC.length : null }; }, g);
  console.log(`${TAG} small hole: ${JSON.stringify(hole1)} | first break uploads ${first.mb} MB, big single uploads ${JSON.stringify(first.big)}`);
  await page.screenshot({ path: path.join(out, `${TAG}_small_hole.png`) });
  await page.evaluate(g => { JAX.frxBlast(g.x - 1.0, 2.6, g.zf - .4, 2.2, 1); }, g); await W(6000);
  const hole = await page.evaluate(g => { const p = { x: g.x - 1.0, y: 1.6, z: g.zf - .12 }, H = JAX.frx.houses[0]; const inBox = b => p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z;
    const boxes = (H.pStatic || []).flat().filter(b => inBox(b)), stat = boxes.filter(b => (JAX.STATIC || null) ? JAX.STATIC.includes(b) : true).length; const ch = JAX.frx.houses[0] && typeof JAX.frxAtP === 'function' ? JAX.frxAtP(p) : null;
    return { solid: typeof JAX.solidAt === 'function' ? JAX.solidAt(p) : null, partBoxesHere: boxes.length, inSTATIC: JAX.STATIC ? stat : 'n/a' }; }, g);
  console.log(`${TAG} first-break worst frame ${first.max.toFixed(0)} ms (calm worst ${calm.toFixed(0)} ms) | hole: ${JSON.stringify(hole)}`);
  await page.screenshot({ path: path.join(out, `${TAG}_through_hole.png`) });
  // bullets into the side wall (+x), from the side
  await page.evaluate(g => { JAX.camHook = (cam, P) => { P.pos.set(g.x + g.hi[0] + 6, .05, g.z + 1); P.vel.set(0, 0, 0); cam.position.set(g.x + g.hi[0] + 4.5, 2.2, g.z + 3.5); cam.lookAt(g.x + g.hi[0], 2.0, g.z); }; }, g); await W(1200);
  await page.evaluate(() => JAX.frxReset()); await W(2500); const before = await page.evaluate(() => JAX.frx.debris.length);
  await page.evaluate(g => { for (let k = 0; k < 6; k++) JAX.frxShot(g.x + g.hi[0] - .05, 1.2 + (k % 3) * .5, g.z - .8 + (k >> 1) * .5, -1, 0, 0); }, g);
  await W(200); await page.screenshot({ path: path.join(out, `${TAG}_bullets.png`) }); await W(1500);
  const bl = await page.evaluate(n0 => { const L = JAX.frx.debris.slice(n0); let moved = 0, stuck = 0; for (const D of L) { const s = D.H.J.small[D.i]; const d = Math.hypot(D.p.x - D.H.x - s.c[0], D.p.y - s.c[1], D.p.z - D.H.z - s.c[2]); if (d > .5) moved++; else { stuck++; (window.__st || (window.__st = [])).push({ k: D.H.J.parts[D.H.J.big[s.b].p].k, d: +d.toFixed(2), rest: +(D.rest || 0).toFixed(2), sink: +(D.sink || 0).toFixed(2), y: +D.p.y.toFixed(2), y0: s.c[1], v: +D.v.length().toFixed(2) }); } } return { pieces: L.length, movedAway: moved, stuckInPlace: stuck, stuck: (window.__st || []).slice(0, 6) }; }, before);
  console.log(`${TAG} bullets: ${JSON.stringify(bl)}`);
} finally { await browser.close(); srv.kill(); }
