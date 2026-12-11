// LAMP CHECK (1638): node tools/lamp_bone_check.mjs cyanb,havoc,relic,robot -> per hero, per phase (ground / wall ride / flip / spin), each lamp's WORLD distance drift (cm) to its nearest bone (head / shoulders / chest). Must read 0.
import { createRequire } from 'module';
const { chromium } = createRequire(new URL('./', import.meta.url).pathname)('playwright');
import { spawn } from 'child_process';
const heroes = (process.argv[2] || 'cyanb').split(','), root = process.argv[3] || '/home/user/jax', tag = process.argv[4] || 'l';
const port = 7600 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of heroes) { const page = await browser.newPage({ viewport: { width: 360, height: 640 } }); page.on('pageerror', e => console.log(hero, 'pageerror:', e.message));
  await page.addInitScript(h => { localStorage.setItem('jax.time2', 'NIGHT'); localStorage.setItem('jax.char', h); localStorage.setItem('jax.ballcam', '0'); }, hero);
  await page.goto(`http://localhost:${port}/?sb=arena&go=1&x=${Date.now()}`);
  await page.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.arena && window.JAX.arena.ARN.built && window.JAX.blades && window.JAX.blades.clips() > 20, null, { timeout: 400000 });
  { const t0 = Date.now(); let seen = 0; while (Date.now() - t0 < 60000) { const go = await page.evaluate(() => [...document.querySelectorAll('body *')].some(e => /^(GO!|READY\.\.\.)$/.test((e.textContent || '').trim()) && e.offsetParent !== null && getComputedStyle(e).opacity > .1)); if (go) seen = Date.now(); else if (seen && Date.now() - seen > 3000) break; await page.waitForTimeout(1000); } }
  const res = await page.evaluate(() => new Promise(done => { const J = window.JAX, A = J.arena.ARN, P = J.player, R = J.renderer, o = R.render.bind(R), L = J.blades.lamps(), V = J.camera.position.constructor; J.dt = 1 / 30; J.keys.KeyW = true;
    const bones = []; J.model.traverse(b => { if (b.isBone && /(Head|LeftShoulder|RightShoulder|Spine2)$/.test(b.name) && !bones.some(x => x.name === b.name)) bones.push(b); });
    let phase = 'warm', n = 0; const rows = {}; const h = new V();
    R.render = (s, c) => { if (c === J.camera && phase !== 'warm') { L.root.updateMatrixWorld(true); L.L.forEach((g, i) => { if (!g.visible) return; bones.forEach(b => { b.getWorldPosition(h); const k = phase + '|lamp' + i + '|' + b.name.replace('mixamorig', ''); (rows[k] = rows[k] || []).push(g.getWorldPosition(new V()).distanceTo(h)); }); }); } return o(s, c); };
    const plan = [['warm', 60, () => {}], ['ground', 25, () => { P.pos.set(A.c.x, P.pos.y, A.c.z - 12); P.sk.v.set(0, 0, 10); P.sk.H.set(0, 0, 1); J.setCamYaw(0); J.keys.KeyW = true; }],
      ['wall', 45, () => { P.pos.set(A.c.x + 8, .02, A.c.z + 6); P.sk.gnd = true; P.sk.v.set(0, 0, 18); P.sk.H.set(0, 0, 1); J.setCamYaw(0); J.keys.KeyW = true; }],
      ['flip', 40, () => { J.keys.KeyW = false; P.pos.set(A.c.x - 6, .02, A.c.z - 6); P.sk.gnd = true; P.sk.v.set(0, 0, 3); P.sk.H.set(0, 0, 1); P.sk.bq = null; J.setCamYaw(0); window.__k = [[3, 'J'], [6, 'W'], [24, '']]; }],
      ['spin', 40, () => { J.keys.KeyW = false; P.pos.set(A.c.x - 6, .02, A.c.z + 4); P.sk.gnd = true; P.sk.v.set(0, 0, 3); P.sk.H.set(0, 0, 1); P.sk.bq = null; window.__k = [[3, 'J'], [6, 'D'], [24, '']]; }]];
    let pi = 0, left = plan[0][1]; plan[0][2]();
    const f = () => { const k = window.__k; if (k) { const fr = plan[pi][1] - left; for (const [at, key] of k) if (fr === at) { if (key === 'J') { J.input.jump = true; J.input.jumpSide = 'K'; } else { J.keys.KeyW = key.includes('W'); J.keys.KeyD = key.includes('D'); } } }
      if (--left <= 0) { pi++; window.__k = null; J.keys.KeyD = false; if (pi >= plan.length) { R.render = o; J.keys.KeyW = J.keys.KeyD = false; done(rows); return; } phase = plan[pi][0]; left = plan[pi][1]; plan[pi][2](); }
      requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  // per phase per lamp: the bone with the SMALLEST drift = its mount
  const out = {}; for (const [k, v] of Object.entries(res)) { const [ph, lamp, bn] = k.split('|'); const d = (Math.max(...v) - Math.min(...v)) * 100; const key = ph + ' ' + lamp; if (!out[key] || d < out[key].drift) out[key] = { bone: bn, drift: +d.toFixed(2), dist: +Math.min(...v).toFixed(3), frames: v.length }; }
  console.log('LAMP', hero, JSON.stringify(out)); await page.close(); }
await browser.close(); srv.kill(); process.exit(0);
