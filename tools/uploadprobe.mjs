// IDLE BUFFER UPLOADS probe: node tools/uploadprobe.mjs [--q=query] [--secs=5] [--root=dir]
// Boots the page (default: the main game, ?go=1), waits for play, stands still, then for --secs records every BufferAttribute marked needsUpdate
// (= a re-upload next draw): bytes per caller line (stack), plus the GL bufferData / bufferSubData total. Prints MB/s per site.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
const root = arg('root') || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), Q = arg('q') || 'go=1', SECS = +(arg('secs') || 5);
const port = 9800 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const W = ms => new Promise(r => setTimeout(r, ms));
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 200)));
  await page.addInitScript(() => { try { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.flt', 'OFF'], ['jax.god', '1']]) localStorage.setItem(k, v); } catch (e) {}
    window.__up = { on: false, gl: 0, glN: 0 }; const P = WebGL2RenderingContext.prototype, f = P.bufferData, g = P.bufferSubData;
    P.bufferData = function (t, d) { if (window.__up.on) { window.__up.gl += typeof d === 'number' ? d : (d && d.byteLength) || 0; window.__up.glN++; } return f.apply(this, arguments); };
    P.bufferSubData = function (t, o, d, so, len) { if (window.__up.on) { window.__up.gl += len ? len * (d.BYTES_PER_ELEMENT || 1) : (d && d.byteLength) || 0; window.__up.glN++; } return g.apply(this, arguments); }; });
  await page.goto(`http://localhost:${port}/index.html?${Q}&x=${Date.now()}`);
  for (let w = 0; w < 600; w++) { if (await page.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold)).catch(() => false)) break; await W(1000); }
  await W(6000);
  await page.evaluate(() => { const T = JAX.THREE, U = window.__up; U.site = new Map(); for (const C of [T.BufferAttribute, T.InterleavedBuffer]) { const d = Object.getOwnPropertyDescriptor(C.prototype, 'needsUpdate'); if (!d || !d.set) continue;
      Object.defineProperty(C.prototype, 'needsUpdate', { configurable: true, set(v) { if (v === true && U.on) { const st = (new Error().stack || '').split('\n').slice(2, 5).map(l => l.replace(/.*\/(\w+\.js|blob:[^)]*)/, '$1').replace(/^\s+at\s+/, '').slice(0, 90)).join(' < ');
        const b = (this.array && this.array.byteLength) || 0, n = (this.name || '') + ' ' + (this.count || '') + 'x' + (this.itemSize || ''); const e = U.site.get(st) || { b: 0, n: 0, who: n }; e.b += b; e.n++; U.site.set(st, e); } d.set.call(this, v); } }); } });
  await page.evaluate(() => { JAX.player.vel.set(0, 0, 0); window.__up.on = true; window.__up.t0 = performance.now(); window.__up.fr = 0; const f = () => { if (!window.__up.on) return; window.__up.fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); }); await W(SECS * 1000);
  const r = await page.evaluate(() => { const U = window.__up; U.on = false; const s = (performance.now() - U.t0) / 1000; return { s, fps: U.fr / s, kbf: U.gl / 1024 / Math.max(1, U.fr), gl: U.gl / 1048576 / s, glN: U.glN / s, sites: [...U.site].sort((a, b) => b[1].b - a[1].b).slice(0, 14).map(([k, e]) => [+(e.b / 1048576 / s).toFixed(3), Math.round(e.n / s), e.who, k]) }; });
  console.log(`GL uploads ${r.gl.toFixed(2)} MB/s (${Math.round(r.glN)} calls/s) = ${r.kbf.toFixed(1)} KB/frame at ${r.fps.toFixed(1)} fps over ${r.s.toFixed(1)} s idle; top needsUpdate sites (MB/s, per s, attr, caller):`); for (const x of r.sites) console.log('  ', x.join(' | '));
} finally { await browser.close(); srv.kill(); }
