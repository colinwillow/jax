// HERO SPOT COLOUR test, headless: node tools/spotshot.mjs <outdir> [sb]   (sb: '' = the city, 'territory')
// Paints a shaded KEY GREEN band over part of her body texture at runtime (a stand-in for Colin's re-texture), re-runs the detection, and shoots her:
// before (no key green) and after (the key green recoloured: HERO_SPOT[id] in normal play, her team colour in territory). Prints SPOT + the program count.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || '.'), sb = process.argv[3] || ''; fs.mkdirSync(out, { recursive: true });
const port = 9500 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; page.on('pageerror', e => { errs.push(e.message); console.log('pageerror:', e.message); });
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct${sb ? '&sb=' + sb : ''}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && JAX.spot && window.LOADDONE && !document.getElementById('load') && JAX.player, null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(8000);
await page.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null;
  R.render = (sc, cam) => { if (window.__cam && cam === J.camera) { const P = J.player.pos; cam.position.set(P.x + 2.2, P.y + 1.4, P.z + 2.2); cam.lookAt(P.x, P.y + 1, P.z); cam.fov = 45; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } return r0(sc, cam); };
  window.__cam = 1; });
const before = await page.evaluate(() => ({ n: JAX.spot.SPOT.n, on: JAX.spot.SPOT.on, ids: JAX.spot.SPOT.ids, progs: (JAX.renderer.info.programs || []).length }));
await page.screenshot({ path: path.join(out, `spot_${sb || 'city'}_before.png`) });
const paint = await page.evaluate(() => { let best = null, area = 0; JAX.scene.traverse(o => { if (!o.isSkinnedMesh) return; for (const m of [].concat(o.material)) { const im = m.map && m.map.image; if (m.userData.terMU && im && im.width * im.height > area) { area = im.width * im.height; best = m; } } });
  if (!best) return 'no hero material'; const im = best.map.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  for (let y = 0; y < c.height; y++) { const v = Math.round(60 + 195 * (y / c.height)); g.fillStyle = `rgb(0,${v},0)`; g.fillRect(0, y, Math.round(c.width * .55), 1); }   /* KEY GREEN, shaded by value only, over 55 % of the atlas */
  const T = new best.map.constructor(c); T.colorSpace = best.map.colorSpace; T.flipY = best.map.flipY; T.wrapS = best.map.wrapS; T.wrapT = best.map.wrapT; T.channel = best.map.channel; T.needsUpdate = true; best.map = T;
  const hit = JAX.spot.detect(best); return { hit, size: [c.width, c.height] }; });
await page.waitForTimeout(3000); await page.screenshot({ path: path.join(out, `spot_${sb || 'city'}_after.png`) });
if (sb === 'territory') { await page.evaluate(() => { JAX.spot.SPOTU.uTerOn.value = 0; JAX.spot.set(Object.keys(JAX.spot.SPOT.ids)[0] || 'cyanb', '#ffd23c'); }); await page.waitForTimeout(2500); await page.screenshot({ path: path.join(out, 'spot_outside_territory_default.png') });
  await page.evaluate(() => { JAX.spot.SPOTU.uTerOn.value = 1; }); await page.waitForTimeout(2500); await page.screenshot({ path: path.join(out, 'spot_territory_team.png') }); }
const after = await page.evaluate(() => ({ on: JAX.spot.SPOT.on, progs: (JAX.renderer.info.programs || []).length }));
console.log(JSON.stringify({ before, paint, after, errors: errs.slice(0, 4) }));
await browser.close(); srv.kill();
