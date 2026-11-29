// Headless pose check of the GAME's own result (clips + layers + IK), from several angles.
//   node tools/posecheck_game.mjs [outdir]      (serves the repo on :8765 itself)
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'work/shots'));
const srv = spawn('python3', ['-m', 'http.server', '8765'], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 420, height: 640 } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text()); });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.goto('http://localhost:8765/?x=' + Date.now());
await page.waitForFunction(() => window.JAX && window.JAX.model, null, { timeout: 120000 });
await page.waitForTimeout(1500);
const orbit = async (tag, deg, dist, h, look, target = 'stage') => {
  await page.evaluate(([deg, dist, h, look, target]) => {
    const J = window.JAX, a = deg * Math.PI / 180;
    J.camHook = (cam, P) => { const c = target === 'stage' ? { x: 0, y: 0, z: 0 } : P.pos;
      cam.position.set(c.x + Math.sin(a) * dist, c.y + h, c.z + Math.cos(a) * dist); cam.lookAt(c.x, c.y + look, c.z); };
  }, [deg, dist, h, look, target]);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${tag}.png` });
};
await page.screenshot({ path: `${out}/select_real.png` });   // what he sees
await page.setViewportSize({ width: 860, height: 420 }); await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/select_real_land.png` }); await page.setViewportSize({ width: 420, height: 640 }); await page.waitForTimeout(400);
// 1. the select screen: front, three-quarter, side, back, other side
for (const d of [0, 45, 90, 180, 270]) await orbit(`select_${String(d).padStart(3, '0')}`, d, 3.3, 1.1, .9);
// 2. in game
await page.evaluate(() => { window.JAX.camHook = null; window.JAX.play(); });
await page.waitForTimeout(1200);
// open ground in the home area, so no wall stands between him and the orbit camera
await page.evaluate(() => { const P = window.JAX.player; P.pos.set(-32, 0, -34); P.vel.set(0, 0, 0); });
await page.waitForTimeout(500);
for (const d of [0, 90]) await orbit(`game_idle_${d}`, d, 3.6, 1.2, .9, 'player');
const setPads = (lx, ly, rx, ry) => page.evaluate(([lx, ly, rx, ry]) => { const p = window.JAX.pads; p.L.x = lx; p.L.y = ly; p.R.x = rx; p.R.y = ry; }, [lx, ly, rx, ry]);
// run forward (screen up = +Z), seen from his side; four frames through the cycle
await setPads(0, -1, 0, 0); await page.waitForTimeout(900);
for (let i = 0; i < 4; i++) { await orbit(`run_fwd_side_${i}`, 90, 4, 1.2, .9, 'player'); await page.waitForTimeout(90); }
await orbit('run_fwd_front', 0, 4, 1.2, .9, 'player');
// strafe: move right while aiming up the screen
await setPads(1, 0, 0, -.5); await page.waitForTimeout(900);
for (let i = 0; i < 2; i++) { await orbit(`strafe_front_${i}`, 0, 4, 1.2, .9, 'player'); await page.waitForTimeout(120); }
// aiming still
await setPads(0, 0, 0, -.5); await page.waitForTimeout(700);
await orbit('aim_front', 0, 3.6, 1.2, .9, 'player'); await orbit('aim_side', 90, 3.6, 1.2, .9, 'player');
// jump + float
await setPads(0, 0, 0, 0); await page.waitForTimeout(1200);
await page.evaluate(() => { window.JAX.input.jump = true; }); await page.waitForTimeout(380);
await orbit('air_side', 90, 4, 1.2, .9, 'player');
await browser.close(); srv.kill();
console.log('shots in', out);
