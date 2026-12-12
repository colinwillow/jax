// SKATE STREAKS frames (build 1673), headless: node tools/skshot.mjs <outdir> [--speed=11] [--boost] [--time=NIGHT|DAY] [--w=390 --h=844] [--tag=] [--off] [--turn=rad/s: a carve]
// Boots the ARENA (?sb=arena: on the blades), holds her velocity at --speed m/s along +X every frame (wrapped back before the wall), --boost holds the boost,
// and saves 3 game-camera frames + the streak mesh's draw range (tris).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const turn = +arg('turn', 0), speed = +arg('speed', 11), boost = process.argv.includes('--boost'), time = arg('time', 'NIGHT'), tag = arg('tag', ''), off = process.argv.includes('--off');
const port = 9600 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +arg('w', 390), height: +arg('h', 844) }, deviceScaleFactor: +arg('dpr', 1) });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([t, o]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.time2', t); localStorage.setItem('jax.arenablades', '1'); localStorage.setItem('jax.skstreak2', o ? '0' : 'sheet'); localStorage.setItem('jax.sklines', '0'); } catch (e) {} }, [time, off]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=arena&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.blades && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
await page.evaluate(([sp, bo, tr]) => { const J = window.JAX, P = J.player; const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const B = J.blades.BOOST2; const c = P.pos.clone(); window.__sk = { max: 0 };
  let ang = 0, last = performance.now(); const hold = () => { requestAnimationFrame(hold); const now = performance.now(); ang += tr * Math.min(.05, (now - last) / 1000); last = now; const dx = Math.cos(ang), dz = Math.sin(ang); if (P.sk) { P.sk.v.set(sp * dx, 0, sp * dz); P.sk.H && P.sk.H.set(dx, 0, dz); } P.vel.x = sp * dx; P.vel.z = sp * dz; P.yaw = Math.atan2(dx, dz); if (bo) { J.blades.boost(true); B.fuel = 99; }
    if (Math.abs(P.pos.x - c.x) > 16 || Math.abs(P.pos.z - c.z) > 10) { P.pos.x = c.x - (tr ? 0 : 16); P.pos.z = c.z; } const S = J.skstreak; if (S) window.__sk.max = Math.max(window.__sk.max, S.mesh.geometry.drawRange.count / 3); };
  P.pos.x = c.x - 16; hold(); }, [speed, boost, turn]);
await page.waitForTimeout(3500);
const files = []; for (let k = 0; k < 3; k++) { const f = path.join(out, `sk_${speed}${boost ? 'B' : ''}${turn ? 'T' + turn : ''}${off ? '_off' : ''}${tag}_${time}_${k}.png`); await page.screenshot({ path: f }); files.push(f); await page.waitForTimeout(500); }
console.log(JSON.stringify({ speed, boost, off, sk: await page.evaluate(() => !!window.JAX.player.sk), vel: await page.evaluate(() => +Math.hypot(window.JAX.player.vel.x, window.JAX.player.vel.z).toFixed(1)), k: await page.evaluate(() => window.JAX.skstreak ? +window.JAX.skstreak.k.toFixed(2) : null), maxTris: await page.evaluate(() => window.__sk.max), programs: await page.evaluate(() => window.JAX.renderer.info.programs.length), skid: await page.evaluate(() => { const K = window.JAX.skid; return K ? { I: +K.SKID.I.toFixed(2), skidTris: K.SKID.mesh.geometry.drawRange.count / 3, handTris: K.HTR.mesh.geometry.drawRange.count / 3, pts: K.SKID.pts.map(l => l.length) } : null; }), skx: await page.evaluate(() => { const X = window.JAX.skx; return X ? { jet: X.sheets.jet.q, ph: X.jet.ph, n: X.jet.n, seen: X.jet.seen, st: X.sheets.streak.q, sp: X.sheets.spark.q } : null; }), files }));
await browser.close(); srv.kill();
