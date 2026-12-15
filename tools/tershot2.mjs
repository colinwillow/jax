// TERRITORY 2049 frames, headless: node tools/tershot2.mjs <outdir>
// Boots ?sb=territory, STARTs a team-size-2 match (7 bots), waits for the bots' heroes, then shoots:
//   lineup   -- one body from each team side by side at her base (team tint + rim), her height
//   markers  -- the chase camera with a teammate ~28 m and an enemy ~40 m ahead (the chevron / diamond), HUD shown
//   take_*   -- her standing on a neutral tile: the taker's square growing, the flip flash (from above)
//   death_*  -- a K.O.: the shatter, the countdown, back on her tiles
// Prints stat() (heroes, seats, flips), draws, programs.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); }); page.on('console', m => { if (/Shader Error|ERROR: 0:/.test(m.text())) errs.push('SHADER ' + m.text().slice(0, 300)); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.ter', JSON.stringify({ len: 15, size: 2 })); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=territory&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && JAX.ter && JAX.ter.TER.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
const pr0 = await page.evaluate(() => (JAX.renderer.info.programs || []).length);
await page.evaluate(() => JAX.ter.start());
await page.waitForFunction(() => JAX.ter.stat().bots >= 7, null, { timeout: 240000, polling: 1000 }).catch(() => {});
await page.waitForTimeout(3000);
const pr1 = await page.evaluate(() => (JAX.renderer.info.programs || []).length);
const shot = async (n, hud) => { await page.evaluate(h => { const e = document.getElementById('hidehud'); if (e) e.disabled = !!h; }, hud); await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, n + '.png') }); return page.evaluate(() => window.__info); };
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  window.THREE_V = window.JAX.player.pos.constructor; const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null; window.__pin = null; window.__info = {};
  R.render = (sc, cam) => { if (cam === J.camera) { if (window.__pin) window.__pin(); if (window.__cam) { const [p, l, f] = window.__cam; cam.position.set(...p); cam.lookAt(...l); if (f) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); } }
    const r = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return r; }; });
const res = {};
// LINEUP: one bot of each team (team 0 = her ally) in a row at her base, facing the camera
await page.evaluate(() => { const T = JAX.ter, L = [], C = JAX.camera, P = JAX.player; const list = JAX.BOT.list; for (let t = 0; t < 4; t++) { const B = list.find(b => b.team === t && !L.includes(b)); if (B) L.push(B); }
  window.__lineup = L.length; const d = new THREE_V(); window.__pin = () => { C.getWorldDirection(d); d.y = 0; d.normalize(); const sx = -d.z, sz = d.x, bx = P.pos.x + d.x * 6.5, bz = P.pos.z + d.z * 6.5;
    L.forEach((B, k) => { const o = -2.1 + k * 1.4, x = bx + sx * o, z = bz + sz * o; B.pos.set(x, P.pos.y, z); B.vel.set(0, 0, 0); B.down = 0; B.yaw = Math.atan2(C.position.x - x, C.position.z - z); B.root.position.copy(B.pos); B.root.rotation.y = B.yaw; B.root.visible = true; B.root.updateMatrixWorld(true); }); T.tint(); }; });
await page.waitForTimeout(2500); res.lineupN = await page.evaluate(() => window.__lineup); res.lineup = await shot('lineup', false);
// MARKERS: the game's camera; an ally ~28 m and two enemies ~40 m down her arm
await page.evaluate(() => { window.__cam = null; const P = JAX.player, TER = JAX.ter.TER, cx = TER.C[0] * 32, cz = TER.C[1] * 32; P.pos.set(cx, 0, cz + 88); P.vel.set(0, 0, 0); JAX.camYaw && (JAX.camYaw = Math.PI);
  const list = JAX.BOT.list, a = list.find(b => b.team === 0), e1 = list.find(b => b.team === 1), e2 = list.find(b => b.team === 2);
  window.__pin = () => { const put = (B, x, z) => { if (!B) return; B.pos.set(x, 0, z); B.vel.set(0, 0, 0); B.root.position.set(x, 0, z); B.root.visible = true; B.down = 0; B.root.updateMatrixWorld(true); }; put(a, cx - 4, cz + 60); put(e1, cx + 5, cz + 48); put(e2, cx - 7, cz + 46); JAX.ter.tint(); }; });
await page.waitForTimeout(2500); res.markers = await shot('markers', true);
// TAKE: her on a neutral tile next to her base, the camera above
await page.evaluate(() => { const TER = JAX.ter.TER, P = JAX.player, x = TER.C[0] * 32 + 4 * 8 - 4 - 8 * 0, z0 = TER.C[1] * 32; const [i, j] = JAX.ter.tileAt(TER.C[0] * 32, TER.C[1] * 32 + 60); const tx = TER.C[0] * 32 - TER.half + (i + .5) * TER.tile, tz = TER.C[1] * 32 - TER.half + (j + .5) * TER.tile;
  window.__tile = [i, j]; window.__pin = () => { P.pos.set(tx + .5, 0, tz + .5); P.vel.set(0, 0, 0); const L = JAX.BOT.list; L.forEach((B, k) => { B.pos.set(tx + 30 + k * 3, 0, tz - 30); B.root.position.copy(B.pos); B.root.updateMatrixWorld(true); }); }; window.__cam = [[tx, 16, tz + 11], [tx, 0, tz], 55]; });
for (const k of [1, 2, 3, 4, 5, 6]) { await page.waitForTimeout(k === 1 ? 600 : 2200); res['take_' + k] = { ...(await shot('take_' + k, false)), own: await page.evaluate(() => { const T = JAX.ter.TER, [i, j] = window.__tile, q = j * T.N + i; return [T.own[q * 4], T.cap ? +T.cap[q].toFixed(2) : 0, T.capT ? T.capT[q] : -1, T.flash ? +T.flash[q].toFixed(2) : 0]; }) }; }
// DEATH: a K.O. through the normal damage path
await page.evaluate(() => { window.__pin = null; window.__cam = null; const P = JAX.player; P.hp = 1; P.hitN = (P.hitN || 0) + 1; P.hitDmg = 50; P.netHit = 1; P.grace = 0; });
for (const k of [1, 2, 3, 4, 5]) { await page.waitForTimeout(k === 1 ? 900 : 3000); res['death_' + k] = { ...(await shot('death_' + k, true)), down: await page.evaluate(() => +JAX.player.down.toFixed(2)), pos: await page.evaluate(() => JAX.player.pos.toArray().map(v => +v.toFixed(1))) }; }
const st = await page.evaluate(() => ({ ter: JAX.ter.stat(), programs: (JAX.renderer.info.programs || []).length }));
console.log(JSON.stringify({ res, ...st, pr0, pr1, errors: errs.slice(0, 5) }, null, 1));
await browser.close(); srv.kill();
