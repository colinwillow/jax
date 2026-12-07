// FX ORIENTATION SELF-CHECK (1300, his "all the sprites are upside down"): boots the game headless as a phone (iPhone 13 emulation, so the phone paths run),
// enters play, runs the texture re-decode (JAX.ctxReload: the same path a context restore / RELOAD TEXTURES / the BLACK-hero auto reload take), then asserts
// every loader-made sprite sheet (textures/fx, images/fx, spark/fire sheets, clouds) still has flipY = true and a non-bitmap image, and draws one known
// asymmetric test sheet (top half red, bottom blue) through the same shrink + reload paths and reads the orientation back.
// Run: node tools/fx_orient_check.cjs   (exit 1 on a failure)
const { chromium, devices } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
const PORT = 8200 + Math.floor(Math.random() * 40); const root = path.resolve(__dirname, '..'); const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: root, stdio: 'ignore' });
(async () => { let fail = 0; await new Promise(r => setTimeout(r, 800)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const dev = { ...devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext({ ...dev, viewport: { width: 390, height: 844 } });
  await c.addInitScript(`try { localStorage.setItem('jax.bots', '0'); } catch (e) {}`); const p = await c.newPage();
  await p.goto('http://localhost:' + PORT + '/index.html?x=' + Date.now()); await p.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.play, null, { timeout: 400000 }); await p.waitForTimeout(6000);
  await p.evaluate(() => window.JAX.play()); await p.waitForFunction(() => JAX.WARMUP && JAX.WARMUP.hold, null, { timeout: 400000 }); await p.waitForFunction(() => !JAX.WARMUP.hold, null, { timeout: 600000 }); await p.waitForTimeout(3000);
  const sheets = () => p.evaluate(() => { const out = []; for (const w of (JAX.CTXL.reg.get('url') || [])) { const t = w.deref(); if (!t || !/textures\/fx|images\/fx|_sheet|clouds_/.test(t.userData.turl || '')) continue;
      out.push({ url: t.userData.turl.split('/').pop().split('?')[0], flipY: t.flipY, img: t.image && t.image.constructor.name }); } return out; });
  const before = await sheets(); await p.evaluate(() => JAX.ctxReload()); await p.waitForTimeout(4000); const after = await sheets();
  for (const s of after) { const ok = s.flipY === true && s.img !== 'ImageBitmap'; if (!ok) fail++; console.log((ok ? 'ok   ' : 'FAIL ') + s.url + ' flipY ' + s.flipY + ' ' + s.img); }
  if (!after.length) { console.log('FAIL no sprite sheets found'); fail++; }
  // the asymmetric test sheet: top half red, bottom blue, loaded like a sprite sheet; drawn on a full-screen quad; the pixel at the TOP of the screen must be RED
  const r = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#00f'; g.fillRect(0, 32, 64, 32);
    const url = cv.toDataURL('image/png'); const tex = await new Promise(res => new JAX.THREE_TL().load(url, res)); const R = JAX.renderer, THREE = JAX.THREE_NS;
    const read = (t) => { const rt = new THREE.WebGLRenderTarget(8, 8); const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: t })));
      const pv = R.getRenderTarget(); R.setRenderTarget(rt); R.render(sc, cam); const px = new Uint8Array(4); R.readRenderTargetPixels(rt, 4, 7, 1, 1, px); R.setRenderTarget(pv); rt.dispose(); return px[0] > px[2] ? 'red' : 'blue'; };
    const a = read(tex); tex.userData.turl = url; JAX.CTXL.reg.set('url', (JAX.CTXL.reg.get('url') || []).concat([new WeakRef(tex)])); tex.image = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }); tex.image.getContext('2d').drawImage(cv, 0, 0, 32, 32);
    await JAX.ctxReload(); await new Promise(r2 => setTimeout(r2, 1500)); const bb = read(tex); return { fresh: a, afterReload: bb, flipY: tex.flipY }; });
  const ok2 = r.fresh === 'red' && r.afterReload === 'red'; if (!ok2) fail++; console.log((ok2 ? 'ok   ' : 'FAIL ') + 'test sheet top = ' + r.fresh + ' fresh, ' + r.afterReload + ' after re-decode (flipY ' + r.flipY + ')');
  await b.close(); srv.kill(); console.log(fail ? 'FX ORIENTATION: ' + fail + ' FAIL' : 'FX ORIENTATION: all ok'); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e.message); srv.kill(); process.exit(1); });
