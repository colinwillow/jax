// tools/w1propshot.mjs -- `node tools/w1propshot.mjs <tag> [outdir]`: WORLD 1 PROPELLER LOOK frames (?sb=world1&w1layout=PROP, 390 x 844 at 2x), the SAME 4 cameras
// every build: WIDE (the establishing shot), BLADE (on purple, her in it), HUB (the cube + its channels), DROP (over a blade's edge, down). Each camera is shot
// twice in one load -- the look OFF (the blockout: W1.skin false) and ON -- with the scene's draws / tris. Writes <outdir>/<tag>_<cam>_{off,on}.png + <tag>.json
// (default images/world1/prop/look/).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), TAG = process.argv[2] || 'look', OUT = process.argv[3] || join(ROOT, 'images/world1/prop/look'), PORT = 7700 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const CAMS = { pad: [[18, 66.5, -124], [18, 62, -100]], blade: [[30, 64.5, -96], [16, 62, -66]], street: [[14, 63, -104], [20, 61.5, -70]], wide: [[-300, 240, -330], [5, 60, -10]], hub: [[64, 96, -70], [0, 62, -4]], drop: [[-8, 68, -100], [-60, -20, -60]] };   /* pad + blade: behind her, at her height, as in Colin's phone shots */
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const R = { tag: TAG, errors: [], cams: {} };
  try { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => R.errors.push(e.message.slice(0, 200)));
    await c.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '0'); localStorage.setItem('jax.spkc', '0'); localStorage.setItem('jax.w1story', 'OFF'); } catch (e) {} });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=world1&w1layout=PROP&go=1&noacct`);
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && JAX.w1 && JAX.w1.inst && JAX.w1.inst.prop)).catch(() => false)) break; await W(1000); }
    const ev = s => p.evaluate(s => Promise.resolve(window.__ev(s)).then(v => JSON.stringify(v ?? null)), s).then(JSON.parse);
    const hud = on => p.evaluate(on => { for (const e of document.querySelectorAll('body > div, body > button, body > img, body > svg, body > span')) e.style.visibility = on ? '' : 'hidden'; }, on);
    R.setup = await ev(`(() => { JAX.dt = 1 / 30; const r0 = renderer.render.bind(renderer); window.__dr = {}; renderer.render = function (sc, cam) { const o = r0(sc, cam); if (sc === scene) { __dr.calls = renderer.info.render.calls; __dr.tris = renderer.info.render.triangles; } return o; };
      window.__fr = async n => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(() => r())); }; const S = W1.inst, O = S.O; player.pos.set(O[0] + 18, O[1] + 60.05, O[2] - 104); player.vel.set(0, 0, 0); player.yaw = camYaw = Math.PI; player.grounded = true;
      W1.cullOn = false; W1.fogFar = 1600; W1.fogNear = 420; camera.far = 2400; camera.updateProjectionMatrix(); return { err: W1.err, skin: S.prop.skinStat || null, skinErr: S.prop.skinErr || null, bld: S.prop.bldStat || null, bldErr: S.prop.bldErr || null, street: S.prop.streetStat || null, streetErr: S.prop.streetErr || null, bricks: S.prop.bricks, brickErr: S.prop.brickErr || null, clutter: S.prop.clutter, clutErr: S.prop.clutErr || null, robots: (S.prop.robots || []).map(G => [+(G.pos.x - O[0]).toFixed(1), +(G.pos.y - O[1]).toFixed(1), +(G.pos.z - O[2]).toFixed(1), G.alive]), robErr: S.prop.robErr || null }; })()`);
    for (const [k, [pos, at]] of Object.entries(CAMS)) { R.cams[k] = {};
      for (const on of [false, true]) { await ev(`(async () => { const O = W1.inst.O; w1PropSkinShow(W1.inst, ${on}); W1.skyOn = ${on}; JAX.camHook = cam => { cam.up.set(0, 1, 0); cam.position.set(O[0] + ${pos[0]}, O[1] + ${pos[1]}, O[2] + ${pos[2]}); cam.lookAt(O[0] + ${at[0]}, O[1] + ${at[1]}, O[2] + ${at[2]}); }; await __fr(14); return 1; })()`);
        await hud(false); const f = join(OUT, `${TAG}_${k}_${on ? 'on' : 'off'}.png`); await p.screenshot({ path: f }); await hud(true); R.cams[k][on ? 'on' : 'off'] = await ev('({ draws: __dr.calls, tris: __dr.tris })'); } }
    await ev(`(w1PropSkinShow(W1.inst, W1.skin), JAX.camHook = null, 1)`);
  } finally { await b.close(); srv.kill(); writeFileSync(join(OUT, TAG + '.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); } })().catch(e => { console.error('w1propshot:', e.message); srv.kill(); process.exit(1); });
