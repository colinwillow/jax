// PAINT KIT check, headless: node tools/pkshot.mjs <outdir> -- territory: the INK JET fired (tiles painted), an explosion painting, a tower on enemy ground
// shooting her, then blown up; frames of the ink spray + the tower.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9000 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/Shader Error|ERROR: 0:/.test(m.text())) errs.push('SHADER ' + m.text().slice(0, 200)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=territory`);
await p.waitForFunction(() => window.JAX && JAX.ter && JAX.ter.TER.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log('STEP booted'); await p.evaluate(() => JAX.ter.start()); await p.waitForTimeout(4000);
const r = {}; const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19));
log('ink'); { const c0 = await p.evaluate(() => JAX.ter.counts()[0]); await p.evaluate(() => JAX.pk.inkFire(true)); await p.waitForTimeout(8000); await p.screenshot({ path: path.join(out, 'pk_ink.png') }); await p.evaluate(() => JAX.pk.inkFire(false)); r.ink = { painted: (await p.evaluate(() => JAX.ter.counts()[0])) - c0, landed: await p.evaluate(() => JAX.pk.PKIT.nInk | 0) };   /* (bots repaint meanwhile: landed = ink drops that reached the ground) */ }
log('explode'); r.explode = await p.evaluate(() => { const T = JAX.ter, c0 = T.counts()[0]; const q = JAX.player.pos.clone(); q.z -= 14; JAX.pk.explode(q, 3); return T.counts()[0] - c0; });
// tower 1 on GOLD ground: it fires at her
await p.evaluate(() => { const T = JAX.pk.PKIT.T[1], [i, j] = T.ij; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) JAX.ter.set(i + a, j + c, 1); JAX.pk.PKT.fire = .01; /* headless runs ~1 fps with dt capped: fire every frame so 12 s sees shots */ const P = JAX.player; window.__pin = setInterval(() => { P.pos.set(T.p.x + 7, T.p.y, T.p.z + 5); P.vel.set(0, 0, 0); }, 50); });
log('tower'); const hp0 = await p.evaluate(() => JAX.player.hp); await p.waitForTimeout(12000); r.tower = { hp0, hp1: await p.evaluate(() => JAX.player.hp), towers: await p.evaluate(() => JAX.pk.towers()) };
await p.screenshot({ path: path.join(out, 'pk_tower_gold.png') });
await p.evaluate(() => { JAX.pk.PKT.fire = .6; clearInterval(window.__pin); JAX.pk.hurt(1, 99, 0); }); await p.waitForTimeout(1500); r.towerDown = await p.evaluate(() => JAX.pk.towers()); await p.screenshot({ path: path.join(out, 'pk_tower_down.png') });
console.log(JSON.stringify({ r, errs })); await b.close(); srv.kill();
