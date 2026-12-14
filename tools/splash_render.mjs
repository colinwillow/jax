// (2029) Renders the MAJIA boot sting (src/08i_splash3.js, index.html?splashscene=1) to an H.264 clip + a poster, frame by frame at a fixed step.
//   node tools/splash_render.mjs 1080x1920 images/splash/majia_p   ->  images/splash/majia_p.mp4 + majia_p.webp (poster)
//   node tools/splash_render.mjs 1920x1080 images/splash/majia_l
// Headless Chromium (swiftshader unless a GPU is there); the page is served from the repo by route interception. Needs ffmpeg (libx264) + playwright.
// Each frame: SPL3.render(t) poses the scene at exactly t (the arms' servos stepped at 1/60 from the last frame) through the game's own look and hands
// the canvas back as JPEG; ffmpeg encodes them (crf 29: under ~2 MB, yuv420p, faststart). Re-render after notes: change the scene, run this, commit the clips.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { pw = createRequire(path.resolve('work/rh/x.js'))('playwright'); }
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [size = '1080x1920', outBase = 'images/splash/majia_p'] = process.argv.slice(2), [W, H] = size.split('x').map(Number), FPS = 30, CRF = process.env.CRF || '29';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'majia-'));
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); await ctx.addInitScript((FLTv) => { const process = { env: { FLT: FLTv } }; localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.splash', 'OFF'); localStorage.setItem('jax.flt', process.env.FLT || 'TOON+CRT'); localStorage.setItem('jax.fltmenus', '0'); localStorage.setItem('jax.fltloader', '0'); }, process.env.FLT || 'TOON+CRT');   /* Colin's look: TOON+CRT, the scanlines in the 3-D pass (no DOM overlay in a render) */
const p = await ctx.newPage(); p.on('pageerror', e => console.log('page error', e.message.slice(0, 200)));
await p.route('http://game.local/**', r => { const u = new URL(r.request().url()), f = path.join(root, decodeURIComponent(u.pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }); });
await p.goto('http://game.local/index.html?splashscene=1');
await p.waitForFunction(() => window.JAX && JAX.spl3 && JAX.spl3.on, null, { timeout: 1200000, polling: 1000 });
await p.evaluate(() => { JAX.spl3.fixed = true; JAX.renderer.setPixelRatio(1); }); await p.waitForTimeout(2000);
const END = await p.evaluate(() => JAX.spl3.end || 4.2), N = Math.round(END * FPS); const t0 = Date.now();
await p.evaluate(() => JAX.spl3.render(-1 / 30));   /* warm: compile + settle the servos before frame 0 */
for (let i = 0; i < N; i++) { const url = await p.evaluate(t => JAX.spl3.render(t, .93), i / FPS); fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64')); if (i % 15 === 0) console.log(`frame ${i}/${N} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
await b.close();
fs.mkdirSync(path.dirname(path.resolve(root, outBase)), { recursive: true });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', path.resolve(root, outBase + '.mp4')]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(tmp, `f${String(Math.round(N * .64)).padStart(4, '0')}.jpg`), '-q:v', '80', path.resolve(root, outBase + '.webp')]);   /* the poster: the hologram complete */
console.log('wrote', outBase + '.mp4', (fs.statSync(path.resolve(root, outBase + '.mp4')).size / 1024).toFixed(0), 'KB;', 'frames kept in', tmp);
