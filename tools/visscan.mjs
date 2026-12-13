// HUB VISIBILITY SCAN, headless: node tools/visscan.mjs [--n=24]
// Boots ?sb=construct, then for each HERO PIECE (the jump gate sign, the mega dest screen, the murals, the station screen clusters, the centre hologram, the
// iris hatch hologram spot) samples points on it and RAYCASTS from her eye (1.6 m over the floor) at standing spots: six in the courtyard, the stage, each pad.
// A point is visible when nothing opaque in the hub (the piece itself excluded) is hit before it. Prints, per piece x spot: % visible + the look-up angle to
// the piece's centre (degrees above the horizon; > 35 = an uncomfortable look-up).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const N = +arg('n', 24);
const port = 9850 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=construct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.construct && window.JAX.construct.CON.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(8000);
const res = await page.evaluate(N => { const J = window.JAX, T = J.THREE, C = J.construct.CON, c = C.c, out = { spots: [], pieces: {} }; C.g.updateMatrixWorld(true);
  const named = n => { let f = null; C.g.traverse(o => { if (!f && o.name === n) f = o; }); return f; };
  const allNamed = n => { const L = []; C.g.traverse(o => { if (o.name === n) L.push(o); }); return L; };
  /* sample points on a set of objects: mesh vertices (world), N spread over them */
  const sample = objs => { const P = []; for (const o of objs) o.traverse(m => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return; const p = m.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / (N * 2)));
      for (let i = 0; i < p.count; i += st) P.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); const out = []; const st = Math.max(1, Math.floor(P.length / N)); for (let i = 0; i < P.length && out.length < N; i += st) out.push(P[i]); return out; };
  const pieces = [];
  const GS = J.gateSign; if (GS && GS.P) pieces.push({ id: 'JUMP GATE sign', objs: [GS.P], ex: [GS.g] });
  { const d = named('dest screen'); if (d) pieces.push({ id: 'mega dest screen', objs: [d], ex: [d] }); }
  { const m = J.construct.CONPLQ ? null : null; }
  { const hs = allNamed('hub.screens'); if (hs.length) pieces.push({ id: 'station screen clusters', objs: hs, ex: hs }); }
  { const h = named('holo outline'); if (h) pieces.push({ id: 'centre hologram', objs: [h.parent || h], ex: [h.parent || h] }); }
  /* the murals: their planes (hi) or the instanced atlas mesh: 5 points per mural from its matrix */
  { let P = null; C.g.traverse(o => { if (!P && o.isInstancedMesh && o.count >= 10 && o.geometry.parameters && o.geometry.parameters.width > 3 && o.geometry.parameters.height > 6) P = o; });
    if (P) { const M = new T.Matrix4(), W = P.geometry.parameters.width, H = P.geometry.parameters.height, pts = []; for (let k = 0; k < P.count; k++) { P.getMatrixAt(k, M); M.premultiply(P.matrixWorld); for (const [x, y] of [[0, 0], [-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) pts.push(new T.Vector3(x * W, y * H, .05).applyMatrix4(M)); }
      const ex = [P]; C.g.traverse(o => { if (o.isMesh && o.parent === P.parent && o.geometry && o.geometry.parameters && Math.abs((o.geometry.parameters.width || 0) - W) < .01) ex.push(o); }); pieces.push({ id: 'murals', pts, ex }); } }
  { const I = J.irisHatch; if (I && I.list[0]) { const p = I.list[0].p; pieces.push({ id: 'iris hatch hologram', pts: [0, .4, .8, 1.2].flatMap(y => [-.3, 0, .3].map(x => new T.Vector3(p.x + x, y + .2, p.z))), ex: [I.host] }); } }
  /* the spots: six in the courtyard, the stage deck, each pad (eye 1.6 m over what she stands on) */
  const spots = [['court centre', 0, 0, 0], ['court N', 0, -9, 0], ['court S', 0, 9, 0], ['court E', 10, 0, 0], ['court W', -10, 0, 0], ['court NE', 7, -6, 0]];
  { const sc = C.sc || c, y = (J.construct.CONTS && J.construct.CONTS.liftY) || 1.2; spots.push(['stage', sc.x - c.x, sc.z - c.z - 2, y]); }
  try { for (const p of J.construct.pads()) spots.push(['pad ' + p.id, p.x, p.z, .35]); } catch (e) {}
  const occ = []; C.g.traverseVisible(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && (m.blending === T.AdditiveBlending || (m.transparent && !m.alphaTest) || m.depthWrite === false)) return; occ.push(o); });
  const rc = new T.Raycaster(), E = new T.Vector3(), D = new T.Vector3();
  for (const pc of pieces) { const pts = pc.pts || sample(pc.objs), exs = new Set(); for (const e of pc.ex) e.traverse(o => exs.add(o)); const oc = occ.filter(o => !exs.has(o)); const cen = pts.reduce((a, p) => a.add(p), new T.Vector3()).divideScalar(Math.max(1, pts.length));
    const row = {}; for (const [nm, x, z, y0] of spots) { E.set(c.x + x, y0 + 1.6, c.z + z); let vis = 0; for (const p of pts) { D.subVectors(p, E); const L = D.length(); rc.set(E, D.divideScalar(L)); rc.far = L - .08; const h = rc.intersectObjects(oc, false); if (!h.length) vis++; }
      const up = Math.atan2(cen.y - E.y, Math.hypot(cen.x - E.x, cen.z - E.z)) * 57.3; row[nm] = [Math.round(vis / Math.max(1, pts.length) * 100), Math.round(up)]; }
    out.pieces[pc.id] = { n: pts.length, cy: +cen.y.toFixed(1), row }; }
  out.spots = spots.map(s => s[0]); return out; }, N);
const ids = Object.keys(res.pieces); console.log('piece'.padEnd(26) + res.spots.map(s => s.slice(0, 11).padStart(12)).join(''));
for (const id of ids) { const P = res.pieces[id]; console.log((id + ' (y' + P.cy + ')').padEnd(26) + res.spots.map(s => P.row[s] ? (P.row[s][0] + '% ' + P.row[s][1] + 'd').padStart(12) : '-'.padStart(12)).join('')); }
console.log(JSON.stringify(res));
await browser.close(); srv.kill();
