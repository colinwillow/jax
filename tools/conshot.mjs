// CONSTRUCT frames, headless: node tools/conshot.mjs <outdir> <tag> [--views=eye,side,...] [--w=390 --h=844]
// Boots ?sb=construct, waits for the hall, then for each view places her + the camera (render-hook pin) and saves a frame. Prints CON.stat().
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]), tag = process.argv[3] || 'x'; fs.mkdirSync(out, { recursive: true });
const views = arg('views', 'eye,side,cube').split(',');
const port = 9700 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 844) } });
page.on('pageerror', e => console.log('pageerror:', e.message)); page.on('console', m => { if (m.type() === 'warning' && /con|cube|sigil/i.test(m.text())) console.log('warn:', m.text().slice(0, 200)); });
await page.addInitScript(t => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); if (t[0]) localStorage.setItem('jax.time2', t[0]); for (const kv of t[1] ? t[1].split(',') : []) { const [k, v] = kv.split(':'); localStorage.setItem(k, v); } } catch (e) {} }, [arg('time', ''), arg('ls', '')]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=construct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.construct && window.JAX.construct.CON.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(5000);
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); });
const res = [];
for (const v of views) {
  const info = await page.evaluate(v => { const J = window.JAX, C = J.construct.CON, P = J.player, c = C.c, cam = J.camera;
    // views: eye = her at the arrival spot looking at the centre; side = the centrepiece from 9 m at 1.6 m; cube = her walked into the nearest floating cube
    if (v === 'eye') { P.pos.set(c.x, 0, c.z + 22 * C.s); P.yaw = Math.PI; }
    if (v === 'ceil') { C.camOv = [0, 1.7, 24, 0, 22, -10, 70]; } if (v === 'high') { C.camOv = [24, 17, 22, 0, 22, -6, 72]; }
    if (v === 'terpad') { C.camOv = [-2, 9, 14, -16, 0, 0, 64]; } /* (12h) the TERRITORY pad, west */
    if (v === 'wall') { C.camOv = [14.5, 2.2, -14.6, 24.6, 3.6, -24.9, 62]; }
    if (J.mood && J.mood.cam && ['wire', 'tube', 'vent', 'screen'].includes(v)) { J.mood.hold = v === 'wire' ? .14 : null; J.mood.cam(v, v === 'tube' ? 7 : v === 'wire' ? 3.5 : 6, v === 'tube' ? 2.2 : v === 'wire' ? 2.4 : 1.7, v === 'wire' ? 5.5 : 1.2); }
    if (v === 'far') J.construct.mural(200); if (v === 'mnear') { const p = J.construct.muralCam(0, 6); const C = J.construct.CON; J.construct.tp(C.camOv[0], 0, C.camOv[2]); C.camOv = null; J.player.yaw = Math.atan2(-(p[0] - C.c.x - (J.player.pos.x - C.c.x)), -(p[2] - C.c.z - (J.player.pos.z - C.c.z))); J.construct.setYaw(J.player.yaw); }
    if (/^bd\d+$/.test(v) && J.backdrops) J.backdrops.cam(+v.slice(2));
    if (v === 'bdw') { C.camOv = [-6, 1.9, 6, 4, 9, -30, 70]; } if (v === 'bdn') { C.camOv = [8, 1.9, -4, 26, 11, -16, 64]; }
    { const m = /^(j|f)(ne|nw|e|w|p|pyl)$/.exec(v); if (m) { const A = { ne: 2.35, nw: -2.35, e: Math.PI / 2, w: -Math.PI / 2, p: Math.PI, pyl: 1.97 }[m[2]], far = m[2] === 'e' || m[2] === 'w' || m[2] === 'p' ? 40 : 31, h = m[1] === 'j' ? 13 : 1.8;
      const ca = A + (m[2] === 'pyl' ? .5 : 0), cr = m[2] === 'pyl' ? 14 : 4; C.camOv = [Math.sin(ca) * cr, h, Math.cos(ca) * cr, Math.sin(A) * far, m[1] === 'j' ? 15 : 9, Math.cos(A) * far, 72]; } }
    { const m = /^ih(shut|half|open|open2|top|topopen)$/.exec(v); if (m && J.irisHatch) { const I = J.irisHatch; I.dbg = { shut: { e: 0, up: 0, k: .35 }, half: { e: .5, up: 0, k: 1 }, open: { e: 1, up: 1, k: 1, say: 1 }, open2: { e: 1, up: 1, k: 1, say: 1 }, top: { e: 0, up: 0, k: .35 }, topopen: { e: 1, up: 0, k: 1 } }[m[1]]; I.cam(m[1].startsWith('top') ? 'top' : 'eye'); } }
    { const m = /^ih(walk|walk2|away|away2)$/.exec(v); if (m && J.irisHatch) { const I = J.irisHatch, h = I.list[0]; I.dbg = null; C.camOv = null; if (m[1] === 'walk' || m[1] === 'away') { const d = m[1] === 'walk' ? 2.4 : 9, a = Math.atan2(C.c.x - h.p.x, C.c.z - h.p.z); J.construct.tp(h.p.x - C.c.x + Math.sin(a) * d, 0, h.p.z - C.c.z + Math.cos(a) * d, a + Math.PI); } } }
    if (/^gs(yard|stage|arm|idle|day)$/.test(v)) { const k = v.slice(2); if (k === 'arm') { const p = J.construct.pads(); if (p && p[0]) J.construct.arm(p[0].id); } if (k === 'idle' || k === 'yard') J.construct.CON.arm = null;
      C.camOv = k === 'stage' ? [0, 2.6, 19.5, 0, 15, -30, 60] : k === 'arm' || k === 'idle' ? [0, 3.2, -14, 0, 17.5, -29, 58] : [3, 1.8, 2, 0, 15, -30, 62]; }
    if (v === 'mural') J.construct.muralCam(0, 12); if (v === 'mural2') J.construct.muralCam(3, 15);
    if (v === 'wide' || v === 'far') { C.camOv = [26, 13, 24, 0, 3, -6, 70]; }
    if (v === 'sigil') { C.camOv = [15, 1.6, 4, 0, 1.4, 0, 55]; } if (v === 'sigil2') { C.camOv = [6, 2.4, 13, 0, 1.2, 0, 60]; } if (v === 'eye' || v === 'side' || v === 'cube') C.camOv = null;
    if (v === 'side') { P.pos.set(c.x + 9, 0, c.z + 1); P.yaw = -Math.PI / 2; }
    if (v === 'cube' && J.construct.cubeHit) { J.dt = 1 / 60; const r = J.construct.cubeHit(); window.__ang = []; let n = 0; const f = () => { const A = J.construct.cubeAng(); window.__ang.push(A.length ? A[0] : 0); if (++n === 8) J.dt = 1e-5; if (n < 9) requestAnimationFrame(f); }; requestAnimationFrame(f); return r; }
    return { v, ih: J.irisHatch && J.irisHatch.list[0] ? { st: J.irisHatch.list[0].st, say: J.irisHatch.list[0].say, op: J.irisHatch.list[0].bub ? J.irisHatch.list[0].bub.style.opacity : null, holo: !!J.irisHatch.holo } : null, bkd: J.backdrops ? { n: J.backdrops.secs.length, tris: J.backdrops.tris, draws: J.backdrops.draws, secs: J.backdrops.secs.map(S => S.form + S.tier + '@' + S.a.toFixed(2) + '/' + S.w.toFixed(0)).join(' ') } : null, mood: J.mood ? { picks: J.mood.picks, spots: Object.fromEntries(Object.entries(J.mood.spots).map(([k, p]) => [k, [p.x - J.construct.CON.c.x, p.y, p.z - J.construct.CON.c.z].map(x => +x.toFixed(1))])) } : null, mural: J.construct.mural ? J.construct.mural() : null, draws: J.renderer.info.render.calls, programs: J.renderer.info.programs.length }; }, v);
  if (v === 'cube') await page.waitForFunction(() => window.__ang && window.__ang.length >= 9, null, { timeout: 60000 }); else await page.waitForTimeout(2500); if (/^ihopen/.test(v)) console.log('bub', JSON.stringify(await page.evaluate(() => window.JAX.irisHatch.bubNow()))); if (/^ihopen/.test(v)) await page.waitForTimeout(450);
  const f = path.join(out, `con_${tag}_${v}.png`); await page.screenshot({ path: f }); res.push({ v, f, info, ang: await page.evaluate(() => window.JAX.construct.cubeAng ? window.JAX.construct.cubeAng() : null), curve: await page.evaluate(() => window.__ang || null) });
  if (v === 'cube') { await page.evaluate(() => { window.JAX.dt = 1 / 60; }); await page.waitForTimeout(3000); await page.evaluate(() => { window.JAX.dt = 0; }); const f2 = path.join(out, `con_${tag}_cube_after.png`); await page.screenshot({ path: f2 }); res.push({ v: 'cube+0.9s', f: f2, ang: await page.evaluate(() => window.JAX.construct.cubeAng ? window.JAX.construct.cubeAng() : null) }); await page.evaluate(() => { window.JAX.construct.CON.camOv = null; }); } }
if (process.env.SHOTEVAL) console.log('EVAL', JSON.stringify(await page.evaluate(process.env.SHOTEVAL).catch(e => 'err ' + e.message)));
console.log(JSON.stringify({ raft: await page.evaluate(() => { const R = window.JAX.rafters; return R ? { tris: R.tris, draws: R.draws, built: !!R.g } : null; }), tex: await page.evaluate(() => { const R = window.JAX.renderer; return R.info.memory; }), res, stat: await page.evaluate(() => { try { return window.JAX.construct.stat(); } catch (e) { return String(e); } }), programs: await page.evaluate(() => window.JAX.renderer.info.programs.length) }));
await browser.close(); srv.kill();
