// THE ARM CHECK (build 1612; Colin's 4th-5th ask about the chamber arms: a forearm piece missing on the three-prong claw + the spike, pink accents flickering).
// headless: node tools/armcheck.mjs [outdir] [--root=<repo dir>] [--w=1280 --h=720] [--no-frames]
//  1) AUDIT (exit 1 on a failure): RARM.audit(kind) for every arm kind -- every part's WINDING (inside-out = culled from outside = invisible), coplanar faces on
//     the same bone (z-fighting), and the GAP under the wrist (the tool body must start at the wrist collar). The chamber kinds (claw, grip3, drill, laser)
//     must be clean; hand / ring are reported only.
//  2) FRAMES: the select view as is, then each chamber arm ISOLATED (everything else hidden, a plain grey background) from its side and its front, the
//     material front-sided (as the game draws it) -> <outdir>/<tag>_select.png, <tag>_iso_<i>_<kind>_<side|front>.png
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const root = path.resolve(arg('root', here)), out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(here, 'work/armcheck'));
const W = +arg('w', 1280), H = +arg('h', 720), tag = arg('tag', W > H ? 'desk' : 'phone'), frames = !process.argv.includes('--no-frames');
fs.mkdirSync(out, { recursive: true });
const port = 9400 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.goto(`http://localhost:${port}/index.html?sb=chamber&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.arms && window.JAX.arms.ACH && window.JAX.arms.ACH.arms.length > 0 && window.LOADDONE && !document.getElementById('load'), null, { timeout: 500000, polling: 500 });
let fail = 0;
const hasAudit = await page.evaluate(() => typeof window.JAX.arms.RARM.audit === 'function');
if (hasAudit) for (const k of ['claw', 'grip3', 'drill', 'laser', 'hand', 'ring']) { const r = await page.evaluate(k => window.JAX.arms.RARM.audit(k), k), must = ['claw', 'grip3', 'drill', 'laser'].includes(k);
  console.log(`${r.bad.length ? (must ? 'FAIL' : 'note') : 'ok  '} ${k}: ${r.parts} parts${r.bad.length ? ', ' + r.bad.length + ' issue(s)' : ''}`); for (const b of r.bad) console.log('      ' + b.why + (b.bone ? ' [' + b.bone + (b.part != null ? ' #' + b.part : '') + (b.with != null ? ' vs #' + b.with : '') + ']' : ''));
  if (must && r.bad.length) fail = 1; }
else console.log('(no RARM.audit in this build: frames only)');
if (frames) {
  await page.waitForTimeout(3000);
  await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
    const J = window.JAX, R = J.renderer, r0 = R.render.bind(R);
    R.render = (s, c) => { const O = window.__iso; if (!O || !c.isPerspectiveCamera) return r0(s, c); const hid = []; s.traverse(o => { if (o.visible && (o.isMesh || o.isPoints || o.isLine || o.isSprite) && !O.keep.has(o)) { o.visible = false; hid.push(o); } });
      const bg = s.background, fog = s.fog; s.background = null; s.fog = null; R.setClearColor(0x6a7080, 1); c.position.fromArray(O.p); c.lookAt(...O.t); c.updateMatrixWorld();
      const x = r0(s, c); for (const o of hid) o.visible = true; s.background = bg; s.fog = fog; return x; }; });
  await page.screenshot({ path: path.join(out, `${tag}_select.png`) });
  const n = await page.evaluate(() => window.JAX.arms.ACH.arms.length);
  for (let i = 0; i < n; i++) for (const view of ['side', 'front']) {
    const kind = await page.evaluate(([i, view]) => { const A = window.JAX.arms.ACH.arms[i], keep = new Set(); A.root.traverse(o => keep.add(o));
      const s = A.shoulder.getWorldPosition(A.shoulder.position.clone()), t = A.tool.getWorldPosition(A.tool.position.clone()), m = s.clone().add(t).multiplyScalar(.5), ax = t.clone().sub(s).normalize();
      const side = ax.clone().cross(Math.abs(ax.y) > .95 ? m.clone().set(1, 0, 0) : m.clone().set(0, 1, 0)).normalize(), fr = side.clone().cross(ax).normalize();
      window.__iso = { keep, p: m.clone().addScaledVector(view === 'side' ? side : fr, 3.4).toArray(), t: m.toArray() }; return A.kind; }, [i, view]);
    await page.waitForTimeout(900); await page.screenshot({ path: path.join(out, `${tag}_iso_${i}_${kind}_${view}.png`) }); }
  await page.evaluate(() => { window.__iso = null; });
}
await browser.close(); srv.kill();
console.log(fail ? 'ARM CHECK: FAIL' : 'ARM CHECK: ok'); process.exit(fail);
