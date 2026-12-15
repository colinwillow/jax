// (2029) Renders the MAJIA boot sting (src/08i_splash3.js, index.html?splashscene=1) to an H.264 clip + a poster, frame by frame at a fixed step.
//   node tools/splash_render.mjs 1080x1920 images/splash/majia_p   ->  images/splash/majia_p.mp4 + majia_p.webp (poster)
//   node tools/splash_render.mjs 1920x1080 images/splash/majia_l
// Headless Chromium (swiftshader unless a GPU is there); the page is served from the repo by route interception. Needs ffmpeg (libx264) + playwright.
// (2061) the encode adds the studio card's framing: a vignette + 0.6 s fades from / to pure black.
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
const END = await p.evaluate(() => JAX.spl3.end || 4.2), N = Math.round(END * FPS), TL = await p.evaluate(() => { const T = JAX.spl3T || {}; return T; }); const t0 = Date.now();
await p.evaluate(() => JAX.spl3.render(-1 / 30));   /* warm: compile + settle the servos before frame 0 */
for (let i = 0; i < N; i++) { const url = await p.evaluate(t => JAX.spl3.render(t, .93), i / FPS); fs.writeFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64')); if (i % 15 === 0) console.log(`frame ${i}/${N} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); }
const RECT = await p.evaluate(() => JAX.spl3.rect || null), TT = await p.evaluate(() => JAX.spl3.TL || null);
/* his logo, rasterised by the browser itself (exact SVG rendering): white fill, 4x density, trimmed to the ink, fitted inside RECT */
const LOGO = RECT ? await p.evaluate(async ([svg, R]) => { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/<path /g, '<path fill="#ffffff" ')); await img.decode();
  const S = 4, c = document.createElement('canvas'); c.width = 1004 * S; c.height = 1010 * S; const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) if (d[(y * c.width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const iw = x1 - x0 + 1, ih = y1 - y0 + 1, k = Math.min(R.w / iw, R.h / ih), ow = Math.round(iw * k), oh = Math.round(ih * k), o = document.createElement('canvas'); o.width = ow; o.height = oh; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, x0, y0, iw, ih, 0, 0, ow, oh);
  return { url: o.toDataURL('image/png'), w: ow, h: oh }; }, [fs.readFileSync(path.join(root, 'images/majia_icon.svg'), 'utf8'), RECT]) : null;
await b.close();
fs.mkdirSync(path.dirname(path.resolve(root, outBase)), { recursive: true });
/* (2036, b2035 died on Colin's phone with the 1080p clip decoding during the boot) the SHIPPED clip is 2/3 scale (720x1280 / 1280x720), Main profile 3.1,
   peak-capped at 2.5 Mbps: about half the decode work. The frames are still rendered at full size (cleaner edges after the downscale). OUT_SCALE=1 for full size. */
const OS = +(process.env.OUT_SCALE || 2 / 3), OW = Math.round(W * OS / 2) * 2, OH = Math.round(H * OS / 2) * 2;
/* (2069, Colin: "it must END on my exact logo") his logo file, images/majia_icon.svg, rasterised WHITE (by the browser), trimmed to its ink and fitted to the
   hologram's screen rect: over sceneOut the 3-D scene (the laser hologram with it) fades to black while the clean logo fades in over xfade -- the crossfade --
   then it holds alone on black and fades out. Composited here, after the game's post, so the letterforms are exactly his (no toon edges / CRT on them). */
const T2 = Object.assign({ xfade: [2.2, 2.6], sceneOut: [2.25, 2.85], fadeOut: END - .6 }, TT || {});
let args;
if (RECT && LOGO && process.env.REALLOGO !== '0') {
  const png = path.join(tmp, 'logo_w.png'); fs.writeFileSync(png, Buffer.from(LOGO.url.split(',')[1], 'base64')); const lw = LOGO.w, lh = LOGO.h, lx = Math.round(RECT.x + (RECT.w - lw) / 2), ly = Math.round(RECT.y + (RECT.h - lh) / 2);
  const g = `[0:v]vignette=angle=PI/5,fade=t=in:st=0:d=0.6,fade=t=out:st=${T2.sceneOut[0]}:d=${(T2.sceneOut[1] - T2.sceneOut[0]).toFixed(2)}[sc];[1:v]format=rgba,fade=t=in:st=${T2.xfade[0]}:d=${(T2.xfade[1] - T2.xfade[0]).toFixed(2)}:alpha=1,fade=t=out:st=${T2.fadeOut}:d=0.6:alpha=1[lg];[sc][lg]overlay=${lx}:${ly}:shortest=1,scale=${OW}:${OH}:flags=lanczos[o]`;
  args = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.jpg'), '-loop', '1', '-framerate', String(FPS), '-t', String(END), '-i', png, '-filter_complex', g, '-map', '[o]'];
  console.log('real logo: images/majia_icon.svg ->', lw + 'x' + lh, 'at', lx, ly);
} else args = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=${OW}:${OH}:flags=lanczos,vignette=angle=PI/5,fade=t=in:st=0:d=0.6,fade=t=out:st=${(END - .6).toFixed(2)}:d=0.6`];
execFileSync('ffmpeg', [...args, '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '27', '-maxrate', '2500k', '-bufsize', '2500k', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-level', '3.1', '-movflags', '+faststart', path.resolve(root, outBase + '.mp4')]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=black:s=${OW}x${OH}`, '-frames:v', '1', '-q:v', '75', path.resolve(root, outBase + '.webp')]);   /* (2061) the poster is BLACK: the clip fades in from black (a logo poster flashed it before the fade) */
console.log('wrote', outBase + '.mp4', (fs.statSync(path.resolve(root, outBase + '.mp4')).size / 1024).toFixed(0), 'KB;', 'frames kept in', tmp);
