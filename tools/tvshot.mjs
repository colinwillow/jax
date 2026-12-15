// VERTICAL TERRITORY (12k) check, headless: node tools/tvshot.mjs <outdir>
// Boots ?sb=territory, STARTs a match, then:
//   stat     -- JAX.tv.stat() (decks, deck tiles, statics, meshes, tris) + draws / tris from the overview, VERTICAL MAP on
//   paint    -- her feet on the SPIRE PLAZA deck: its tile turns hers; on the CROWN: a crown tile
//   enclose  -- a ring of hers on the plaza deck: the pocket inside flips (per level: the ground under it is untouched)
//   pad      -- her on the spire's pad: where she lands (the crown?)
//   routes   -- tvPath from the street to every deck (walk only / with the jet) + a bot's first waypoint
//   frames   -- overview (fog off, from high), her eye height on the crown + the bridge, the HUD minimap with her on a deck
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process'; import path from 'path'; import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2] || '.'); fs.mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 60), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { const t = m.text(); if (/Shader Error|ERROR: 0:|territory vert/.test(t)) errs.push(t.slice(0, 300)); });
await p.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.ter', JSON.stringify({ len: 15, size: 1 })); } catch (e) {} });
await p.goto(`http://localhost:${port}/index.html?sb=territory&go=1&noacct`);
await p.waitForFunction(() => window.JAX && JAX.ter && JAX.tv && JAX.ter.TER.placed && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
const log = s => console.log('STEP ' + s + ' ' + new Date().toISOString().slice(11, 19)); log('booted');
await p.evaluate(() => JAX.ter.start()); await p.waitForTimeout(5000);
const r = {}; r.stat = await p.evaluate(() => JAX.tv.stat()); r.decks = await p.evaluate(() => JAX.tv.decks()); r.err = await p.evaluate(() => JAX.ter.TER.err);
await p.evaluate(() => { const st = document.createElement('style'); st.id = 'hidehud'; st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const J = window.JAX, R = J.renderer, r0 = R.render.bind(R); window.__cam = null; window.__pin = null;
  R.render = (sc, cam) => { if (cam === J.camera) { if (window.__pin) window.__pin(); if (window.__cam) { const [q, l, f] = window.__cam; cam.position.set(...q); cam.lookAt(...l); cam.fov = f; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } }
    const o = r0(sc, cam); if (cam === J.camera) window.__info = { calls: R.info.render.calls, tris: R.info.render.triangles }; return o; }; });
const D = id => p.evaluate(id => { const L = JAX.ter.TER.decks.find(d => d.id === id); return L && { x0: L.x0, z0: L.z0, x1: L.x1, z1: L.z1, y: L.y, row: L.row, nx: L.nx, nz: L.nz }; }, id);
const pin = (x, y, z) => p.evaluate(([x, y, z]) => { const P = JAX.player; window.__pin = () => { P.pos.set(x, y, z); P.vel.set(0, 0, 0); }; P.pos.set(x, y, z); }, [x, y, z]);
// PAINT on the plaza + the crown
log('paint'); { const pl = await D('plaza'); await pin(pl.x0 + 26, pl.y + .02, pl.z0 + 6); await p.waitForTimeout(3500);
  r.paintPlaza = await p.evaluate(([x, y, z]) => { const t = JAX.ter.TER, ij = t && (() => { for (const d of t.decks) if (x >= d.x0 && x < d.x1 && z >= d.z0 && z < d.z1) return [Math.floor((x - d.x0) / 4), d.row + Math.floor((z - d.z0) / 4), d.id]; })(); return ij && { tile: ij, owner: t.own[(ij[1] * t.N + ij[0]) * 4] - 1 }; }, [pl.x0 + 26, pl.y, pl.z0 + 6]);
  const cr = await D('crown'); await pin(cr.x0 + 2, cr.y + .02, cr.z0 + 2); await p.waitForTimeout(3500);
  r.paintCrown = await p.evaluate(([x, z, row]) => { const t = JAX.ter.TER; return t.own[(row * t.N + 0) * 4] - 1; }, [cr.x0 + 2, cr.z0 + 2, cr.row]); }
// ENCLOSE: a 4 x 4 ring of hers on the plaza's NE corner (x 4..7, rows 0..3 of the plaza deck) -> the 2 x 2 inside flips
log('enclose'); r.enclose = await p.evaluate(() => { const T = JAX.ter.TER, d = T.decks.find(x => x.id === 'plaza'), N = T.N; const ring = []; for (let a = 4; a < 8; a++) for (let c = 0; c < 4; c++) if (a === 4 || a === 7 || c === 0 || c === 3) ring.push([a, d.row + c]);
  for (let a = 5; a < 7; a++) for (let c = 1; c < 3; c++) JAX.ter.set(a, d.row + c, 1);   /* the inside: gold's */
  const g0 = JAX.ter.counts(); for (const [i, j] of ring) JAX.ter.set(i, j, 0); JAX.ter.enclose(0); const ins = []; for (let a = 5; a < 7; a++) for (let c = 1; c < 3; c++) ins.push(T.own[((d.row + c) * N + a) * 4] - 1);
  return { inside: ins, counts0: g0, counts1: JAX.ter.counts() }; });
// PAD: the spire's pad -> the crown
log('pad'); { await p.evaluate(() => { window.__pin = null; }); const sp = await D('spire'); await p.evaluate(([x, y, z]) => { const P = JAX.player; P.pos.set(x, y + .25, z); P.vel.set(0, 0, 0); }, [(sp.x0 + sp.x1) / 2, sp.y, (sp.z0 + sp.z1) / 2]);
  const tr = []; for (let k = 0; k < 14; k++) { await p.waitForTimeout(1500); tr.push(await p.evaluate(() => { const P = JAX.player.pos; return [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1), JAX.tv.regAt(P)]; })); }
  r.pad = tr; }
// ROUTES
log('routes'); r.routes = await p.evaluate(() => { const T = JAX.ter.TER, o = {}; for (const d of T.decks) { const w = JAX.tv.path(0, d.k + 1, false), j = JAX.tv.path(0, d.k + 1, true); o[d.id] = [w ? w.length : null, j ? j.map(e => e ? e.kind : 'drop').join('>') : null]; } return o; });
r.botWay = await p.evaluate(() => { const B = JAX.BOT.list.find(b => b.root && b.root.visible); if (!B) return null; const T = JAX.ter.TER, d = T.decks.find(x => x.id === 'crown'); B.tvW = null; const w = JAX.tv.routeTo(B, d.row + 1); return { pos: B.pos.toArray().map(v => +v.toFixed(1)), w }; }).catch(e => 'n/a ' + e.message.slice(0, 80));
// FRAMES
log('frames'); { await p.evaluate(() => { JAX.scene.fog = null; }); const T = await p.evaluate(() => [JAX.ter.TER.C[0] * 32, JAX.ter.TER.C[1] * 32]);
  await pin(T[0], 16.02, T[1] + 9); await p.evaluate(([x, z]) => { window.__cam = [[x + 170, 150, z + 190], [x, 4, z], 42]; }, T); await p.waitForTimeout(5000); await p.screenshot({ path: path.join(out, 'tv_overview.png') }); r.overview = await p.evaluate(() => window.__info);
  await p.evaluate(([x, z]) => { window.__cam = [[x + .01, 330, z + .01], [x, 0, z], 42]; }, T); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, 'tv_top.png') });
  await p.evaluate(([x, z]) => { window.__cam = [[x + 2, 16 + 1.55, z + 10.5], [x + 2, 13, z + 60], 62]; }, T); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, 'tv_eye_crown.png') }); r.eye = await p.evaluate(() => window.__info);
  await pin(T[0] + 18, 7.02, T[1] + 68); await p.evaluate(([x, z]) => { window.__cam = [[x + 21, 7 + 1.55, z + 68], [x - 10, 9, z + 50], 62]; }, T); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, 'tv_eye_bridge.png') });
  await p.evaluate(() => { window.__cam = null; const e = document.getElementById('hidehud'); if (e) e.disabled = true; }); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, 'tv_hud_minimap.png') }); }
console.log(JSON.stringify({ r, errs }, null, 0)); await b.close(); srv.kill();
