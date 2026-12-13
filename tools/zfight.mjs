// Z-FIGHT SCAN (the Construct hub), headless: node tools/zfight.mjs [--tol=0.001,0.01] [--top=20]
// Boots ?sb=construct, waits for the hall, then walks every visible Mesh under the hub group (world-space triangles; instanced meshes per instance) and
// counts pairs of triangles that FACE THE SAME WAY, lie in the SAME PLANE within each tolerance, and OVERLAP (one's centroid strictly inside the other,
// both ways tested) -- the faces that z-fight. Reports the count per tolerance + the worst mesh pairs.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const tols = arg('tol', '0.001,0.012').split(',').map(Number), top = +arg('top', 20), only = arg('only', '');
const port = 9800 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(() => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); } catch (e) {} });
await page.goto(`http://localhost:${port}/index.html?go=1&noacct&sb=construct&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.construct && window.JAX.construct.CON.built && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(6000);
const res = await page.evaluate(([tols, top, only]) => { const J = window.JAX, T = J.THREE, C = J.construct.CON, out = { meshes: 0, tris: 0, byTol: {} };
  const tri = []; const A = new T.Vector3(), B = new T.Vector3(), Cc = new T.Vector3(), N = new T.Vector3(), E1 = new T.Vector3(), E2 = new T.Vector3(), M = new T.Matrix4(), IM = new T.Matrix4();
  const add = (o, mw, tag) => { const g = o.geometry, p = g.attributes.position; if (!p) return; const idx = g.index, n = idx ? idx.count : p.count; const dr = g.drawRange; const s0 = dr.start || 0, s1 = Math.min(n, dr.count === Infinity ? n : s0 + dr.count);
    for (let i = s0; i + 2 < s1; i += 3) { const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      A.fromBufferAttribute(p, a).applyMatrix4(mw); B.fromBufferAttribute(p, b).applyMatrix4(mw); Cc.fromBufferAttribute(p, c).applyMatrix4(mw);
      E1.subVectors(B, A); E2.subVectors(Cc, A); N.crossVectors(E1, E2); const ar = N.length(); if (ar < 1e-6) continue; N.divideScalar(ar); if (N.y < -.95 && Math.max(A.y, B.y, Cc.y) < .03) continue;   /* (faces DOWN on the floor: never seen) */
      tri.push({ a: A.clone(), b: B.clone(), c: Cc.clone(), n: N.clone(), d: N.dot(A), tag, area: ar / 2 }); } };
  C.g.updateMatrixWorld(true);
  C.g.traverseVisible(o => { if (!o.isMesh || o.isSkinnedMesh) return; const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (mat && mat.blending === T.AdditiveBlending) return;   /* additive glows can't z-fight visibly */
    if (only && !new RegExp(only).test(o.name || (o.parent && o.parent.name) || '')) return; out.meshes++; const tag = (o.name || o.parent && o.parent.name || o.type) + '#' + o.id;
    if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, IM); M.multiplyMatrices(o.matrixWorld, IM); add(o, M, tag); } } else add(o, o.matrixWorld, tag); });
  out.tris = tri.length; out.iris = J.irisHatch ? J.irisHatch.list.length : null;
  const inside = (P, t) => { const v0 = E1.subVectors(t.c, t.a), v1 = E2.subVectors(t.b, t.a), v2 = N.subVectors(P, t.a); const d00 = v0.dot(v0), d01 = v0.dot(v1), d11 = v1.dot(v1), d20 = v2.dot(v0), d21 = v2.dot(v1), den = d00 * d11 - d01 * d01; if (Math.abs(den) < 1e-12) return false;
    const u = (d11 * d20 - d01 * d21) / den, v = (d00 * d21 - d01 * d20) / den; return u > .02 && v > .02 && u + v < .98; };
  const cen = t => A.copy(t.a).add(t.b).add(t.c).divideScalar(3);
  for (const tol of tols) { const buck = new Map(), q = v => Math.round(v * 50), key = (t, dd) => q(t.n.x) + ',' + q(t.n.y) + ',' + q(t.n.z) + ',' + Math.round(t.d / tol + dd);
    tri.forEach((t, i) => { const k = key(t, 0); let L = buck.get(k); if (!L) buck.set(k, L = []); L.push(i); });
    let pairs = 0; const per = new Map(), seen = new Set();
    tri.forEach((t, i) => { for (const dd of [-1, 0, 1]) { const L = buck.get(key(t, dd)); if (!L) continue; for (const j of L) { if (j <= i) continue; const u = tri[j];
          if (t.n.dot(u.n) < .999 || Math.abs(t.d - u.d) > tol) continue; const ck = i + '_' + j; if (seen.has(ck)) continue;
          if (inside(cen(t).clone(), u) || inside(cen(u).clone(), t)) { seen.add(ck); pairs++; const pk = [t.tag, u.tag].sort().join(' | '); const e = per.get(pk) || { n: 0, at: null }; e.n++; if (only && (e.s || (e.s = [])).length < 4) { const q1 = cen(t).clone(), q2 = cen(u).clone(); e.s.push([q1, q2].map(q => [q.x - C.c.x, q.y, q.z - C.c.z].map(v => +v.toFixed(2))).concat([+t.area.toFixed(3), +u.area.toFixed(3)])); } if (!e.at) { const q = cen(t); e.at = [q.x - C.c.x, q.y, q.z - C.c.z].map(v => +v.toFixed(2)).concat([t.n.x, t.n.y, t.n.z].map(v => +v.toFixed(2)), +Math.abs(t.d - u.d).toFixed(4)); } per.set(pk, e); } } } });
    out.byTol[tol] = { pairs, worst: [...per.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, top).map(([k, e]) => [k, e.n, JSON.stringify(e.at), e.s ? JSON.stringify(e.s) : '']) }; }
  return out; }, [tols, top, only]);
console.log(JSON.stringify(res, null, 1));
await browser.close(); srv.kill();
