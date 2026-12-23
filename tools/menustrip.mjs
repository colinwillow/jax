// THE MODE CARDS' MOVING PICTURES: node tools/menustrip.mjs [ids,comma] [--raw=dir]. Boots each mode of the PLAY page headless, plays it with a pretend pad, on a clock that moves
// 50 ms per drawn frame (so a slow machine still films at full speed), and keeps N frames 100 ms apart: raw PNG frames in --raw. tools/menustrip.py packs them into images/modes/strip/<id>.webp.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const RAW = arg('raw') || '/tmp/menustrip', N = 14, W = ms => new Promise(r => setTimeout(r, ms));
/* pad(f) = { a: [lx, ly, rx, ry], b: [pressed buttons] } for frame f (20 a second); f < 0 is the run-up before the film */
const run = () => () => ({ a: [0, -1, 0, 0], b: [10] }), fight = f => ({ a: [Math.sin(f / 7) * .9, -.7, 0, 0], b: f % 3 ? [7] : [] }), drive = f => ({ a: [f < 6 ? 0 : -1, 0, 0, 0], b: f < 6 ? [7] : [7, 2] });
const M = {
  alley: { q: 'sb=nightalley', pre: 30, pad: run() }, street: { q: 'sb=street', pre: 30, pad: run() }, story: { q: '', pre: 200, pad: fight }, hub: { q: 'sb=construct&hub=1', pre: 40, pad: run() }, cube: { q: 'zone=cube', pre: 30, pad: run() },
  roads: { q: 'sb=roads', pre: 90, car: 1, pad: drive }, drive: { q: 'sb=drive', pre: 90, car: 1, pad: drive }, bike: { q: 'sb=bike', pre: 90, car: 1, pad: f => ({ a: [0, -1, 0, 0], b: [7] }) },
  shoot: { q: 'norob=1&fight=1v1&rules=stock&lives=3&min=5&ai=hard', pre: 160, pad: fight }, robugs: { q: '', pre: 260, js: 'JAX.modes.rbg()', pad: fight }, cubebase: { q: 'sb=cubebase', pre: 60, pad: run() },
  arena: { q: 'sb=arena&win=goals&lim=5', pre: 60, pad: f => ({ a: [0, -1, 0, 0], b: f % 10 < 2 ? [2] : [10] }) }, territory: { q: 'sb=territory', pre: 60, pad: run() }, cubepaint: { q: 'sb=cubepaint', pre: 60, pad: run() } };
const ids = (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].split(',') : Object.keys(M)), port = 8900 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await W(700);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { for (const id of ids) { const S = M[id], t0 = Date.now(), out = path.join(RAW, id); fs.mkdirSync(out, { recursive: true }); const cx = await b.newContext({ viewport: { width: 640, height: 360 } }), pg = await cx.newPage(); await pg.route('**/rapier.mjs', r => r.abort());
  await pg.addInitScript(() => { try { for (const [k, v] of Object.entries({ 'jax.alive': 'ok', 'jax.crashes': '0', 'jax.memmode': 'LOW' })) localStorage.setItem(k, v); } catch (e) {}
    const P = window.__pad = { id: 'Xbox stub', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [P];
    window.__set = o => { P.axes = o.a.slice(); P.buttons = P.buttons.map((_, i) => { const v = o.b.includes(i); return { pressed: v, value: v ? 1 : 0 }; }); };
    const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let vt = null; window.__vclock = () => { vt = pn(); let last = 0; const f = t => { if (t !== last) { last = t; vt += 50; } raf(f); }; raf(f); };
    performance.now = () => vt == null ? pn() : vt; window.requestAnimationFrame = f => raf(t => f(vt == null ? t : vt)); });
  try { await pg.goto(`http://localhost:${port}/index.html?${S.q}${S.q ? '&' : ''}go=1&menu=1&noacct`); await pg.waitForFunction(() => window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && !document.getElementById('load'), null, { timeout: 280000, polling: 1000 }); console.log(id, 'in play', Math.round((Date.now() - t0) / 1000) + 's');
    const F = await pg.evaluate(async ({ S, N, src }) => { const pad = eval('(' + src + ')'), fr = () => new Promise(r => requestAnimationFrame(r)); __vclock(); if (S.js) eval(S.js); const t0 = Date.now();
      if (S.car) { for (let i = 0; i < 14; i++) await fr(); __set({ a: [0, 0, 0, 0], b: [3] }); await fr(); await fr(); __set({ a: [0, 0, 0, 0], b: [] }); for (let i = 0; i < 40; i++) await fr(); }
      for (let f = -S.pre; f < 0 && Date.now() - t0 < 150000; f++) { __set(pad(f)); await fr(); }
      const cv = JAX.renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = 384; c.height = 216; const L = [];
      for (let f = 0; f < N * 2; f++) { __set(pad(f)); await fr(); if (f % 2) continue; g.drawImage(cv, cv.width * .06, cv.height * .06, cv.width * .88, cv.height * .88, 0, 0, 384, 216); L.push(c.toDataURL('image/png')); } return L; }, { S: { pre: S.pre, car: S.car, js: S.js }, N, src: 'f => { const run = ' + run + ', fight = ' + fight + ', drive = ' + drive + '; return (' + S.pad + ')(f); }' });
    F.forEach((d, i) => fs.writeFileSync(path.join(out, String(i).padStart(2, '0') + '.png'), Buffer.from(d.split(',')[1], 'base64'))); console.log(id, F.length, 'frames', Math.round((Date.now() - t0) / 1000) + 's'); } catch (e) { console.log(id, 'FAIL', e.message.slice(0, 200)); }
  await cx.close(); } } finally { await b.close(); srv.kill(); }
