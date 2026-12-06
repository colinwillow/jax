// THE ARM LAB frames (05r), headless: node tools/armshot.mjs [outdir] [times...]
// Boots ?sb=armlab&go=1, hangs a debug camera on the bench (JAX.camHook), saves a frame at each time (s after the lab is built) + prints
// renderer.info (draws / tris) for the whole frame and for the arms alone (everything else hidden for one render).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'work/shots')), times = (process.argv.slice(3).length ? process.argv.slice(3) : ['1', '3', '5', '7', '9']).map(Number);
const cam = JSON.parse(process.env.ARMCAM || '[3.4, 2.6, 4.8, 0.4, 2.2, 0]'), q = process.env.ARMQ || 'sb=armlab&go=1';
const port = 8790 + Math.floor(Math.random() * 20);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(process.env.ARMW || 540), height: +(process.env.ARMH || 720) } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.text().slice(0, 300)); });
await page.goto(`http://localhost:${port}/index.html?${q}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.arms && window.JAX.arms.ALAB.built && window.LOADDONE && !document.body.classList.contains('selecting') && window.JAX.PLOAD && window.JAX.PLOAD.on === false && !document.getElementById('load'), null, { timeout: 400000, polling: 250 });
await page.waitForTimeout(+(process.env.ARMWAIT || 3000));
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); const R = window.JAX.renderer.domElement; for (const c of document.querySelectorAll('canvas')) if (c !== R) c.style.visibility = 'hidden'; }).catch(() => {});
await page.evaluate(c => { const J = window.JAX, L = J.arms.ALAB, o = L.at; J.camHook = (cam) => { cam.position.set(o.x + c[0], o.y + c[1], o.z + c[2]); cam.lookAt(o.x + c[3], o.y + c[4], o.z + c[5]); }; }, cam);
let t0 = await page.evaluate(() => performance.now());
for (const t of times) {
  await page.waitForFunction(([t0, t]) => performance.now() - t0 >= t * 1000, [t0, t], { timeout: 120000, polling: 50 });
  const f = path.join(out, `armlab_${String(t).replace('.', '_')}s.png`); await page.screenshot({ path: f });
  const info = await page.evaluate(() => { const J = window.JAX, R = J.renderer, P = J.PERF || {}, i = R.info.render; return { calls: i.calls, tris: i.triangles, perfCalls: P.calls, perfTris: P.tris }; });
  console.log('t', t, f, JSON.stringify(info));
}
const arms = await page.evaluate(() => { const J = window.JAX, R = J.renderer, S = J.scene, A = J.arms; const keep = new Set(); for (const a of A.RARM.list) keep.add(a.root); if (A.ACAB.mesh) keep.add(A.ACAB.mesh);
  const hid = []; for (const o of S.children) if (!keep.has(o) && o.visible) { o.visible = false; hid.push(o); } for (const a of A.RARM.list) { let p = a.root; } R.info.autoReset = false; R.info.reset(); R.render(S, J.camera || S.userData.cam); const i = R.info.render, r = { calls: i.calls, tris: i.triangles };
  for (const o of hid) o.visible = true; return { ...r, perArm: A.RARM.list.map(a => ({ kind: a.kind, tris: Math.round(a.tris) })) }; }).catch(e => 'err ' + e.message);
console.log('arms only:', JSON.stringify(arms));
await browser.close(); srv.kill();
