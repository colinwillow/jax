// The FLAMETHROWER / WATER JET hold (12r): node tools/holdshot.mjs <outdir> [chars=cyanb,cyanmin] [guns=flame,water,rifle]
// Per skin (a boot each, ?sb=tunnel): each gun held + firing straight ahead; measures the barrel vs her aim (JAX.flame.hold: yaw / pitch off, degrees) and saves
// close + mid frames, DAY + NIGHT: <outdir>/hold_<char>_<gun>_<close|mid>_<day|night>.png; prints the numbers.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const FX = !!process.env.FXCAM; /* FXCAM=1: side cameras on the STREAM (the sprite frames), not on her hold */
const chars = (process.argv[3] || 'cyanb,cyanmin').split(','), guns = (process.argv[4] || 'flame,water,rifle').split(',');
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const res = {};
for (const ch of chars) {
  const p = await b.newPage({ viewport: { width: 640, height: 480 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(c => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.char', c); } catch (e) {} }, ch);
  await p.goto(`http://localhost:${port}/index.html?sb=tunnel&go=1&noacct`);
  await p.waitForFunction(() => window.JAX && JAX.flame && JAX.flame.hold && JAX.player && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
  await p.waitForTimeout(5000); { const me0 = await p.evaluate(() => JAX.flame.stat().me.join()); for (let t = 0; t < 40; t++) { await p.waitForTimeout(1000); if (await p.evaluate(() => JAX.flame.stat().me.join()) !== me0) break; } await p.waitForTimeout(2000); }
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
    const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null;
    R.render = (sc, cam) => { if (cam === J.camera && window.__cam) { const P = J.player, y = P.yaw, [d, s, h, lh, f, ah = .4] = window.__cam, fx = Math.sin(y), fz = Math.cos(y);
        cam.position.set(P.pos.x + fx * d + fz * s, P.pos.y + h, P.pos.z + fz * d - fx * s); cam.lookAt(P.pos.x + fx * ah, P.pos.y + lh, P.pos.z + fz * ah); cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
      return r0(sc, cam); }; });
  res[ch] = {};
  for (const g of guns) {
    await p.evaluate(g => { const P = JAX.player, x = P.pos.x + Math.sin(P.yaw) * 7, z = P.pos.z + Math.cos(P.yaw) * 7; if (g === 'water') JAX.water.fire(true, x, z); else JAX.flame.fire(true, x, z);
      if (g === 'rifle') JAX.setWeapon(7); /* (06 WEAPONS: pistol dual uzi arc ink flame water RIFLE) */ }, g);
    await p.waitForTimeout(6000); const S = []; for (let k = 0; k < 4; k++) { S.push(await p.evaluate(() => JAX.flame.hold())); await p.waitForTimeout(400); } res[ch][g] = S;
    for (const [tm, tl] of [['DAY', 'day'], ['NIGHT', 'night']]) { await p.evaluate(m => JAX.flame.time(m), tm); await p.waitForTimeout(2500);
      for (const [nm, cam] of (FX ? [['close', [3.2, +(process.env.FXS || 1) * 3.6, 1.6, 1.2, 60, 3.4]], ['mid', [4, +(process.env.FXS || 1) * 10, 4, .8, 55, 4.5]]] : [['close', [.6, -2.3, 1.45, 1.3, 50]], ['mid', [-4.5, 3, 2.8, 1.2, 55]]])) { await p.evaluate(c => { window.__cam = c; }, cam); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `${FX ? 'fx' : 'hold'}_${ch}_${g}_${nm}_${tl}.png`) }); } }
    await p.evaluate(() => { window.__cam = null; JAX.flame.fire(false); }); await p.waitForTimeout(800); }
  res[ch].errs = errs; await p.close(); }
console.log(JSON.stringify(res)); await b.close(); srv.kill();
