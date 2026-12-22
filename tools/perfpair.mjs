// PERF PAIRS (Dec 22): node tools/perfpair.mjs --out=<dir> [--k=.75]   boots the city as his phone does (LOW: canvas 1.25x, the world at --k x), then, camera held still:
//   post_off / post_on(.png)      POST AT WORLD SIZE (look.js KL.postW), the same instant, + the same with FILTER TOON
//   shadow_off / shadow_on(.png)  SHADOWS TRULY EVERY 2ND FRAME (12f SHF2): her running, the shadow map fresh vs one game frame old
// + counts: shadow redraws a game frame with the switch off / on, and the pixels each post pass draws. Headless = software GL: counts only, no speed.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { writeFileSync, mkdirSync } from 'fs'; import path from 'path';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const dir = arg('out', '/tmp'), K = +arg('k', .75), W = ms => new Promise(r => setTimeout(r, ms)); mkdirSync(dir, { recursive: true });
const port = 8900 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await W(800);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try { const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const ctx = await browser.newContext({ ...dev, viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message.slice(0, 200))); page.on('console', m => { if (m.type() === 'error' || /shader|program|GL_/i.test(m.text()) && m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.god', '1'); localStorage.setItem('jax.lowruns', '0'); } catch (e) {}
    const q = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__half && /requestAnimationFrame\(i\)/.test(String(f)) ? q(() => q(f)) : q(f); });   /* __half: the game draws every 2nd screen refresh, as at 30 fps on a 60 Hz phone */
  await page.goto(`http://localhost:${port}/?go=1&noacct&x=${Date.now()}`); await page.waitForFunction(() => window.JAX && JAX.PLOAD && JAX.PLOAD.ms > 0, null, { timeout: 300000 }); await W(9000);
  const r = await page.evaluate(async K => { const J = JAX, KL = J.KL, R = J.renderer, S = J.scene, g = R.getContext(), out = {}; J.HIRES.sync(); J.HIRES.virt = K; try { J.DRES.on = false; } catch (e) {} const wait = ms => new Promise(r => setTimeout(r, ms)); await wait(2500); J.HIRES.virt = K; await wait(1200);
    const w = g.drawingBufferWidth, h = g.drawingBufferHeight; out.size = w + 'x' + h; out.hiK = KL.hiK; out.box = KL.heroBox && KL.heroBox.map(v => +v.toFixed(2)); if (KL.inkfx) KL.inkfx.every = 1;
    const shot = () => { J.postDraw(); J.postDraw(); const p = new Uint8Array(w * h * 4); R.setRenderTarget(null); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, p); return [p, R.domElement.toDataURL('image/png')]; };
    const diff = (a, b) => { let n = 0, m = 0, s = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 8) n++; m = Math.max(m, d); s += d; } return { over8pct: +(n / (a.length / 4) * 100).toFixed(1), mean: +(s / (a.length / 4)).toFixed(2), max: m }; };
    const passes = () => { const L = [], rr = R.render; R.render = function (s, c) { const t = R.getRenderTarget(); if (s !== S) { const sc = t && t.scissorTest ? t.scissor : null; L.push(sc ? Math.round(sc.z) + 'x' + Math.round(sc.w) + ' (scissor)' : t ? t.width + 'x' + t.height : 'canvas'); } return rr.call(this, s, c); }; try { J.postDraw(); } finally { R.render = rr; } return L; };
    KL.postW = false; const a = shot(), a2 = shot(); out.postPassesOff = passes(); KL.postW = true; const b = shot(); out.postPassesOn = passes(); out.noise = diff(a[0], a2[0]); out.post = diff(a[0], b[0]); out.post_off = a[1]; out.post_on = b[1];
    const f0 = KL.flt.mode; KL.flt.mode = 'TOON'; KL.postW = false; const t = shot(); KL.postW = true; const t2 = shot(); out.toon = diff(t[0], t2[0]); out.toon_off = t[1]; out.toon_on = t2[1]; KL.flt.mode = f0; KL.postW = false; const c = shot(); out.backOff = diff(a[0], c[0]);
    out.glErr = g.getError();
    /* shadows */ const P = J.player, SH = R.shadowMap, sr = SH.render; let red = 0, fr = 0; SH.render = function (l, s, c) { if (s === S && SH.enabled && (SH.autoUpdate || SH.needsUpdate) && l.length) red++; return sr.call(this, l, s, c); };
    out.shadowAct = J.SHF2.act; const orig = J.SHF2.tick; let hook = null; J.SHF2.tick = () => { fr++; orig(); if (hook) hook(); };
    window.__half = true; for (const on of [false, true]) { J.SHF2.on = on; red = fr = 0; await wait(6000); out['shadowRedraws_' + (on ? 'on' : 'off')] = +(red / Math.max(1, fr)).toFixed(2) + ' a game frame (' + fr + ' frames, 2 refreshes each)'; } window.__half = false; { P.pos.z -= 45; await wait(3500); }   /* off the hub's platform (it takes no shadows) onto the street */
    const step = .23;   /* one frame of a 7 m/s run at 30 fps */
    await new Promise(res => { let n = 0; hook = () => { n++; if (SH.needsUpdate) { P.pos.x += step; return; } if (n < 6) return; hook = null; const o = shot(); SH.needsUpdate = true; const f = shot(); out.shadow = diff(f[0], o[0]); { let l; S.traverse(q => { if (q.isLight && q.castShadow) l = q; }); l.shadow.intensity = 0; out.shadowVsNone = diff(f[0], shot()[0]); l.shadow.intensity = 1; } out.shadow_off = f[1]; out.shadow_on = o[1]; res(); }; setTimeout(res, 20000); });
    J.SHF2.tick = orig; SH.render = sr; return out; }, K);
  for (const k of Object.keys(r)) if (typeof r[k] === 'string' && r[k].startsWith('data:')) { writeFileSync(path.join(dir, k + '.png'), Buffer.from(r[k].split(',')[1], 'base64')); delete r[k]; }
  console.log(JSON.stringify(r, null, 1)); console.log('errs', [...new Set(errs)].slice(0, 6)); } catch (e) { console.log('FAIL', e.message.slice(0, 600)); } finally { await browser.close(); srv.kill(); }
console.log('done');
