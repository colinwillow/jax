// SKATE RETARGET CHECK (1628): node tools/skate_roster_check.mjs cyanb,havoc,cyber4 -> one ROW per hero: the max leg / arm segment error (deg) of the blades skate
// clips vs the source rig (6 clips x 3 times), via JAX.blades.check. Every hero should read 0 / 0 (spine / head carry the lean fixes). Frames to /tmp/r_<hero>.jpg
import { createRequire } from 'module';
const { chromium } = createRequire(new URL('./', import.meta.url).pathname)('playwright');
import { spawn } from 'child_process'; import fs from 'fs';
const heroes = process.argv[2].split(','); const root = process.argv[3] || new URL('../', import.meta.url).pathname; const tag = process.argv[4] || 'r';
const port = 8300 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const CL = ['blade_casual_forward', 'blade_hard_forward', 'idle_normal', 'idle_arms_behind_back', 'blade_casual_backward', 'blade_swizzle_left'];
for (const h of heroes) { const page = await browser.newPage({ viewport: { width: 360, height: 640 } }); page.on('pageerror', e => console.log(h, 'pageerror:', e.message));
  try {
    await page.addInitScript(h => { localStorage.setItem('jax.char', h); localStorage.setItem('jax.time2', 'DAY'); localStorage.setItem('jax.ballcam', '0'); }, h);
    await page.goto(`http://localhost:${port}/?sb=arena&go=1&x=${Date.now()}`);
    await page.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.blades && window.JAX.blades.clips() > 20, null, { timeout: 400000 });
    const cid = await page.evaluate(() => localStorage.getItem('jax.char'));
    const rows = {}; for (const c of CL) for (const u of [.2, .5, .8]) { const r = await page.evaluate(([c, u]) => window.JAX.blades.check(c, u), [c, u]); if (!r) continue; r.slice(1).forEach(l => { const [seg, v] = l.split(' '); const n = +v; if (!isNaN(n)) rows[seg] = Math.max(rows[seg] || 0, n); }); }
    const leg = Math.max(...['LUpLeg>LLeg', 'LLeg>LFoot', 'RUpLeg>RLeg', 'RLeg>RFoot'].map(k => rows[k] ?? 0)), arm = Math.max(...['LArm>LForeArm', 'LForeArm>LHand', 'RArm>RForeArm', 'RForeArm>RHand'].map(k => rows[k] ?? 0));
    const al = await page.evaluate(() => window.JAX.blades.check('idle_normal', .5).then(r => r && r[0]));
    console.log('ROW', JSON.stringify({ hero: h, char: cid, legMax: leg, armMax: arm, spine: rows['Hips>Neck'], head: rows['Spine2>Head'], segs: rows, align: al }));
    // a pose frame: her skating, side view
    await page.evaluate(() => { const J = window.JAX, A = J.arena.ARN, P = J.player; J.dt = 1 / 30; P.pos.set(A.c.x, P.pos.y, A.c.z - 10); if (P.sk) { P.sk.v.set(0, 0, 9); P.sk.H.set(0, 0, 1); } J.setCamYaw(0); J.keys.KeyW = true; });
    await page.evaluate(() => new Promise(r => { let k = 0; const f = () => (++k >= 40 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
    await page.screenshot({ path: `/tmp/${tag}_${h}.jpg`, type: 'jpeg', quality: 75 });
  } catch (e) { console.log('ROW', JSON.stringify({ hero: h, err: String(e.message).slice(0, 120) })); }
  await page.close(); }
await browser.close(); srv.kill(); process.exit(0);
