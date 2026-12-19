// tools/w1spshot.mjs -- `node tools/w1spshot.mjs [--tag=bNNNN]`: WORLD 1 SPHERE PARTS SHEET frames (src/12s_w1sparts.js). Boots ?sb=w1sphere&sheet=1 headless, frames
// every part on the shelf close up -- DAY (movers closed / dark) and NIGHT (open / lit) -- and composes them in-page into two contact sheets beside the
// reference crop (images/reference/world1/sector01_module_colin.jpg, the sphere): images/feedback/w1sp_<tag>_day.jpg / _night.jpg. Prints draws / tris
// per part, the programs the sheet added, the in-play compiles.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7650 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const tag = ((process.argv.find(a => a.startsWith('--tag=')) || '').split('=')[1]) || 'test';
const SHOTS = `(async (mode, lit) => { const fr = () => new Promise(r => requestAnimationFrame(() => r())); const S = W1SP.sheet, out = []; TIME.mode = mode; W1SP.force = lit; for (let i = 0; i < 90; i++) await fr();
  const shot = (pos, look, w, h) => { const c = new THREE.PerspectiveCamera(50, w / h, .3, 2000); c.position.copy(pos); c.lookAt(look); c.updateMatrixWorld(); const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(w, h, false); renderer.render(scene, c); const u = renderer.domElement.toDataURL('image/jpeg', .9); renderer.setSize(sz.x, sz.y, false); return u; };
  for (const I of S.items) { const p = new THREE.Vector3(); I.g.getWorldPosition(p); const big = /tower|port|node|dock|socket|lod|gear/.test(I.kind) ? 1.55 : 1, tall = I.kind === 'tower' ? 4 : I.kind === 'vine' ? -1.5 : I.kind === 'gear' ? 1.8 : 1.1;
    out.push([I.kind, shot(p.clone().add(new THREE.Vector3(5 * big, 2.8 * big + tall * .4, 5 * big)), p.clone().add(new THREE.Vector3(0, tall, 0)), 400, 290), I.stat.draws, I.stat.tris]); }
  const cols = 5, cw = 400, chh = 290, lab = 20, rows = Math.ceil(out.length / cols), refW = 420, cv = document.createElement('canvas'); cv.width = cols * cw + refW; cv.height = rows * (chh + lab); const g = cv.getContext('2d'); g.fillStyle = '#0b0912'; g.fillRect(0, 0, cv.width, cv.height);
  const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  for (let i = 0; i < out.length; i++) { const [k, u, d, t] = out[i], im = await load(u), x = (i % cols) * cw, y = Math.floor(i / cols) * (chh + lab); if (im) g.drawImage(im, x, y + lab, cw, chh); g.fillStyle = '#cfe8ff'; g.font = '14px monospace'; g.fillText(k + '   ' + d + ' draws  ' + t + ' tris', x + 6, y + 15); }
  const ref = await load('images/reference/world1/sector01_module_colin.jpg'); if (ref) { const sx = 1100, sy = 0, sw = 400, sh = 470, dh = Math.min(cv.height - 30, refW * sh / sw); g.drawImage(ref, sx, sy, sw, sh, cols * cw + 10, 26, refW - 20, dh); g.fillStyle = '#cfe8ff'; g.fillText('REFERENCE (his sector 01 module)', cols * cw + 12, 16); }
  W1SP.force = null; return cv.toDataURL('image/jpeg', .88); })`;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await c.newPage(); const errs = []; p.on('pageerror', e => { errs.push(e.message.slice(0, 200)); console.error('pageerror', e.message.slice(0, 200)); });
    await p.route(/src\/12s_w1sphere\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1sphere&sheet=1&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1sp && JAX.w1sp.W1SP.sheet)).catch(() => false)) break; await W(1000); }
    console.error('w1spshot: in play after', Math.round((Date.now() - t0) / 1000), 's'); const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)), s);
    const c0 = await ev('typeof CPROG !== "undefined" ? CPROG.n : -1');
    for (const [mode, lit] of [['DAY', false], ['NIGHT', true]]) { const u = await ev(SHOTS + `('${mode}', ${lit})`); const f = `images/feedback/w1sp_${tag}_${mode.toLowerCase()}.jpg`; writeFileSync(join(ROOT, f), Buffer.from(u.split(',')[1], 'base64')); console.error('frame', f); }
    const st = await ev('JSON.stringify(JAX.w1sp.stat())'), c1 = await ev('typeof CPROG !== "undefined" ? CPROG.n : -1');
    console.log(JSON.stringify({ build: await ev('BUILD'), sheet: JSON.parse(st), compilesDuringFrames: c1 - c0, errs }));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1spshot:', e.message); srv.kill(); process.exit(1); });
