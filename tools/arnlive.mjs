// SMASHBALL, the quick loop: node tools/arnlive.mjs [port 9560] [extra query] &   boots ?sb=arena ONCE and keeps it open; then POST to it:
//   /ev    a script body, run inside the game's own module scope (returns JSON)
//   /load  file names (src/ without .js), one a line: evaluates them again in the module (parts written with var / function / window only)
//   /shots JSON { size: [w, h], js: 'before', at: [0, .1, ...] seconds after it, out: 'dir/name', hud: 1, time: 'NIGHT' }: stops the clock, steps 1/30 s a frame, draws only the frames asked for
//   /quit
// The game runs on a stepped clock, so a goal's 2.5 s look the same on a slow machine; frames between two pictures are played, not drawn.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), port = +(process.argv[2] || 9560), extra = process.argv[3] || '';
const last = fs.readFileSync(root + '/src/PARTS.txt', 'utf8').trim().split(/\s+/).pop() + '.js', T0 = Date.now();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png' };
let page, br, log = []; const body = async q => { let b = ''; for await (const c of q) b += c; return b; }, ev = s => page.evaluate(async s => await window.__ev('(async () => {' + s + '\n})()'), s);
const step = async (n, draw = 1) => { await page.evaluate(([n, d]) => window.__V.go(n, d), [n, draw]); };
const srv = http.createServer(async (q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); try {
  if (u === '/ev') { r.end(JSON.stringify((await ev(await body(q))) ?? null) + '\n' + log.splice(0).join('\n')); return; }
  if (u === '/load') { const src = (await body(q)).trim().split(/\s+/).map(f => fs.readFileSync(path.join(root, 'src', f + '.js'), 'utf8')).join('\n;\n'); await page.evaluate(s => window.__ev(s) && 0, src + '\n;1'); r.end('loaded\n' + log.splice(0).join('\n')); return; }
  if (u === '/quit') { r.end('bye\n'); await br.close(); process.exit(0); }
  if (u === '/shots') { const J = JSON.parse(await body(q)), out = []; if (J.size) { const v = page.viewportSize(); if (v.width !== J.size[0] || v.height !== J.size[1]) { await page.setViewportSize({ width: J.size[0], height: J.size[1] }); await step(4); } }
    await page.evaluate(h => document.body.classList.toggle('nohud', !h), J.hud ?? 1); if (J.js) out.push(JSON.stringify(await ev(J.js) ?? null)); let t = 0; fs.mkdirSync(path.dirname(path.resolve(root, J.out)), { recursive: true });
    for (const a of J.at || [0]) { const n = Math.max(1, Math.round((a - t) * 30)); t += n / 30; await step(n); const f = path.resolve(root, `${J.out}_${String(Math.round(a * 100)).padStart(3, '0')}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 88, timeout: 90000 });
      out.push(`${f} ${JSON.stringify(await page.evaluate(() => window.__V.info))}`); }
    r.end(out.join('\n') + '\n' + log.splice(0).join('\n')); return; }
  const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream');
    if (path.basename(f) === last) d = Buffer.concat([d, Buffer.from('\n;window.__ev = s => eval(s);\n')]); r.end(d); });
  } catch (e) { r.end('ERR ' + e.message.slice(0, 1500) + '\n' + log.splice(0).join('\n')); } }).listen(port);
br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
page = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.DSF || 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' })).newPage(); page.setDefaultTimeout(0);
page.on('pageerror', e => log.push('pageerror ' + e.message.slice(0, 500))); page.on('console', m => { const t = m.text(); if (/error|warn/.test(m.type()) && !/404|403|AudioContext|ERR_|GPU stall|willReadFrequently/.test(t)) log.push(m.type() + ' ' + t.slice(0, 400)); });
await page.addInitScript(() => { for (const [k, v] of [['jax.alive', 'ok'], ['jax.crashes', '0'], ['jax.memmode', 'LOW'], ['jax.time2', 'NIGHT']]) try { if (localStorage.getItem(k) == null) localStorage.setItem(k, v); } catch (e) {}
  const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), V = window.__V = { on: false, t: 0, step: 1000 / 30, draw: true, info: {} }; let q = new Map(), id = 1, armed = false;
  performance.now = () => V.on ? V.t : now(); const D0 = Date.now.bind(Date); let dt0 = 0; Date.now = () => V.on ? dt0 + V.t : D0();
  const run = () => { const L = q; q = new Map(); const t = V.on ? V.t : now(); for (const f of L.values()) try { f(t); } catch (e) { setTimeout(() => { throw e; }); } };
  window.requestAnimationFrame = f => { q.set(id, f); if (!V.on && !armed) { armed = true; raf(() => { armed = false; if (!V.on) run(); }); } return id++; }; window.cancelAnimationFrame = i => { q.delete(i); };
  const st = window.setTimeout.bind(window); let TQ = []; window.setTimeout = (f, ms = 0, ...a) => { if (!V.on || typeof f !== 'function') return st(f, ms, ...a); const o = { f, t: V.t + ms, a }; TQ.push(o); return o; }; const ct = window.clearTimeout.bind(window); window.clearTimeout = o => { if (o && typeof o === 'object') TQ = TQ.filter(x => x !== o); else ct(o); };
  V.stop = () => { if (V.on) return; V.t = now(); dt0 = D0() - V.t; V.on = true; };
  V.go = async (n, draw) => { V.stop(); for (let i = 0; i < n; i++) { V.draw = !!draw && i === n - 1; V.t += V.step; const R = TQ.filter(o => o.t <= V.t); TQ = TQ.filter(o => o.t > V.t); for (const o of R) try { o.f(...o.a); } catch (e) { st(() => { throw e; }); } run(); if (i % 4 === 3) await new Promise(r => st(r, 0)); } }; });
await page.goto('http://localhost:' + port + '/index.html?go=1&noacct&sb=arena' + extra);
for (let w = 0; w < 400; w++) { if (await page.evaluate(() => !!(window.__ev && window.JAX && JAX.arena && JAX.arena.ARN.built && window.LOADDONE && !document.getElementById('load'))).catch(() => false)) break; await new Promise(r => setTimeout(r, 1000)); }
await page.addStyleTag({ content: 'body.nohud > *:not(canvas) { visibility: hidden !important; }' });
await ev(`const R = renderer, r0 = R.render.bind(R); R.info.autoReset = false; R.render = (sc, cam) => { if (window.__V.on && !window.__V.draw) return; const V = window.__V; if (V.f !== V.t) { V.f = V.t; R.info.reset(); } const r = r0(sc, cam); V.info = { calls: R.info.render.calls, ktris: Math.round(R.info.render.triangles / 1000), progs: R.info.programs.length }; return r; }; return 1;`);
await page.evaluate(() => window.__V.stop()); await step(3); console.log('READY', Math.round((Date.now() - T0) / 1000) + 's', log.splice(0).join('\n'));
