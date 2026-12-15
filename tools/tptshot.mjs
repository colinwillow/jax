// TEAM PAINT texture frames, headless: node tools/tptshot.mjs <outdir>
// Boots ?sb=territory (open ground at her base), stands the team-paint heroes in a row (JAX.tpt.show), and shoots each state front + back:
// Plays as Bunny so the hero memory manager keeps her rec resident (it drops heroes not in use).
//   orig (TEAM PAINT TEXTURES OFF) | default (his key green -> each hero's HERO_SPOT colour) | magenta (team 0) | gold (team 1). Prints JAX.tpt.stat() + SPOT ids.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 8900 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1000, height: 560 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/Shader Error|ERROR: 0:/.test(m.text())) errs.push('SHADER ' + m.text().slice(0, 200)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.tpt', '1'); localStorage.setItem('jax.char', 'bunny'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.tpt && JAX.player && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log('STEP booted', new Date().toISOString().slice(11, 19)); const IDS = ['bunny', 'havoc', 'cyber4', 'kilo', 'rodeo'];
const base = await p.evaluate(() => { const P = JAX.player.pos; return [P.x, P.y, P.z]; });
for (let k = 0; k < IDS.length; k++) { const r = await Promise.race([p.evaluate(([id, x, y, z]) => JAX.tpt.show(id, x, y, z, 0), [IDS[k], base[0] - 5 + k * 2.5, base[1], base[2] - 9]), new Promise(res => setTimeout(() => res('TIMEOUT'), 240000))]); console.log('STEP', IDS[k], r, new Date().toISOString().slice(11, 19)); }
await p.waitForFunction(ids => ids.every(id => ['ready', 'on', 'off', 'missing'].includes((JAX.tpt.stat().find(s => s[0] === id) || [])[1])), IDS, { timeout: 300000, polling: 1000 }).catch(() => {});
await p.waitForTimeout(4000);
await p.evaluate(([x, y, z]) => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; } #tercard { display: none !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R);
  R.render = (sc, cam) => { const S = window.__st; if (S && cam === J.camera) { cam.position.set(x, y + 1.3, z - 9 + S.dz); cam.lookAt(x, y + 1.0, z - 9); cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      J.spot.SPOTU.uTerOn.value = S.team >= 0 ? 1 : 0; const V = J.ter.TERU.uTB.value; for (let k = 0; k < 16; k++) V[k].w = 0; if (S.team >= 0) for (let k = 0; k < 5; k++) V[k].set(x - 5 + k * 2.5, y, z - 9, S.team + 1); }
    return r0(sc, cam); }; }, base);
console.log('STEP shooting'); const shots = [];
for (const [name, tpt, team] of [['orig', 0, -1], ['default', 1, -1], ['magenta', 1, 0], ['gold', 1, 1]]) for (const [side, dz] of [['front', 8.5], ['back', -8.5]]) {
  await p.evaluate(([tpt, team, dz]) => { const T = JAX.tpt.TPT; if (!!T.on !== !!tpt) { T.on = !!tpt; for (const id of Object.keys(T.ids)) JAX.tpt.put(id); } window.__st = { team, dz }; }, [tpt, team, dz]);
  await p.waitForTimeout(2500); const f = path.join(out, `tpt_${name}_${side}.png`); await p.screenshot({ path: f }); shots.push(f); }
console.log(JSON.stringify({ stat: await p.evaluate(() => JAX.tpt.stat()), spot: await p.evaluate(() => JAX.spot.SPOT.ids), errs }));
await b.close(); srv.kill();
