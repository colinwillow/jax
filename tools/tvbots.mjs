// VERTICAL TERRITORY bots check, headless: node tools/tvbots.mjs
// Boots ?sb=territory (team size 1 = 3 bots, MEDIUM: the jetpack on), parks her far off, then sets each bot at a route's foot with a fixed target tile:
//   A: the plaza's north stair -> a SPIRE tile (stair > stair)   B: the terrace stair -> a TERRACE 3 tile (stair > hop > hop)   C: by isle 1 -> an ISLE 1 tile (a jet climb)
// Prints each bot's level (JAX.tv.regAt: 0 street, k + 1 deck k) + its waypoint edge every few seconds, and the game time that passed.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const port = 9400 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 240, height: 320 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.ter', JSON.stringify({ len: 15, size: 1 })); localStorage.setItem('jax.botdiff', 'medium'); localStorage.removeItem('jax.tervert'); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=territory&go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.ter && JAX.tv && JAX.ter.TER.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log('STEP booted'); await p.evaluate(() => JAX.ter.start());
await p.waitForFunction(() => JAX.BOT.list.filter(B => B.root && B.root.visible).length >= 3, null, { timeout: 300000, polling: 1000 }).catch(() => console.log('STEP fewer bots'));
await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const T = JAX.ter.TER, cx = T.C[0] * 32, cz = T.C[1] * 32, P = JAX.player; setInterval(() => { P.pos.set(cx - 100, 0, cz + 40); P.vel.set(0, 0, 0); }, 100);   /* her: parked in a far corner (the west arm's south edge) */
  const D = id => T.decks.find(d => d.id === id), L = JAX.BOT.list.filter(B => B.root && B.root.visible).slice(0, 3);
  const plan = [[[0, -24], 'spire', 1, 1], [[-49, 26], 'terr3', 1, 1], [[66, -17.5], 'isle1', 1, 1]];
  window.__bots = L.map((B, k) => { const [[x, z], id, i, j] = plan[k], d = D(id); B.pos.set(cx + x, 0, cz + z); B.vel.set(0, 0, 0); B.brain = {}; B.tvW = null; B.tvR = 0; B.fuel = 5; return { B, id, i, j: d.row + j, k: d.k + 1 }; });
  window.__hold = setInterval(() => { for (const o of window.__bots) { o.B.terG = [o.i, o.j, JAX.BOT.t]; if (JAX.ter.TER.own[(o.j * T.N + o.i) * 4] - 1 === o.B.team) JAX.ter.set(o.i, o.j, -1); } }, 200);   /* the target stays its goal (and stays not-its-own) */
  window.__t0 = JAX.BOT.t; });
const seen = {};
for (let n = 0; n < 70; n++) { await p.waitForTimeout(3000); const s = await p.evaluate(() => ({ t: +(JAX.BOT.t - window.__t0).toFixed(1), b: window.__bots.map(o => [o.id, JAX.tv.regAt(o.B.pos), o.k, o.B.pos.toArray().map(v => +v.toFixed(1)), JAX.tv.route(o.B), !!o.B.down]) }));
  console.log('T', s.t, JSON.stringify(s.b)); for (const [id, rg, k] of s.b) if (rg === k && !seen[id]) seen[id] = s.t; if (Object.keys(seen).length === 3) break; }
console.log(JSON.stringify({ reached: seen, errs })); await b.close(); srv.kill();
