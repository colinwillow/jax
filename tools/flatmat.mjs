// FLAT MATERIAL AUDIT (build 1525, the texture pass), headless: node tools/flatmat.mjs [--sb=hive] [--top=40] [--views=spawn,avenues] [--w=320 --h=520]
// Boots the game (?go=1), stands her at the spawn and down the main avenues (N / S / E / W of the spawn, 40 + 80 m), and from each spot looks four ways
// (yaw 0 / 90 / 180 / 270, a third-person eye 3 m up). Each view is rendered once as an ID BUFFER: every visible mesh drawn in its own flat colour,
// no lights / fog / sky / tone mapping, read back -- so the count is the mesh's REAL on-screen pixels (occlusion included), not a bounding box.
// A mesh is FLAT when its material has no map and no paint patch (the global look kPatch and the colour-driven glowPatch don't count): one plain colour on every face.
// Ignored: FX, glows and emissive trims (MeshBasic with toneMapped off, emissive > .2, additive / transparent, Points / Lines / Sprites), the sky, skinned characters.
// Prints the flat meshes grouped by material colour + geometry + name, sorted by share of the screen, with the source lines that define that colour
// (a grep of src/ for the hex) so each row names its builder. FLAT MAT FIX off / on: add --fmf=0 / --fmf=1 (jax.flatmat).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execSync } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const ALL = process.argv.includes('--all'), W = +arg('w', 320), H = +arg('h', 520), TOP = +arg('top', 40), sb = arg('sb', ''), fmf = arg('fmf', null);
const port = 8900 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(f => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); if (f != null) localStorage.setItem('jax.flatmat', f); } catch (e) {} }, fmf);
const t0 = Date.now();
await page.goto(`http://localhost:${port}/index.html?go=1&noacct${sb ? '&sb=' + sb : ''}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await page.waitForTimeout(3000);
const spawnP = await page.evaluate(() => window.JAX.player.pos.toArray());
const spots = [['spawn', 0, 0]]; for (const d of [40, 80]) spots.push(['N' + d, 0, -d], ['S' + d, 0, d], ['E' + d, d, 0], ['W' + d, -d, 0]);
const tally = new Map(); let views = 0;
for (const [name, dx, dz] of spots) {
  await page.evaluate(([x, z]) => { const P = window.JAX.player; P.pos.set(x, P.pos.y, z); P.vel.set(0, 0, 0); }, [spawnP[0] + dx, spawnP[2] + dz]);
  await page.waitForTimeout(2500); // the chunks round her stream in
  for (const yaw of [0, 90, 180, 270]) {
    const res = await page.evaluate(([yaw, ALL]) => {
      const J = window.JAX, R = J.renderer, S = J.scene, P = J.player, gl = R.getContext();
      const cam = J.camera.clone(); cam.aspect = R.domElement.width / R.domElement.height; const a = yaw * Math.PI / 180;
      cam.position.set(P.pos.x - Math.sin(a) * 4, P.pos.y + 3, P.pos.z - Math.cos(a) * 4); cam.up.set(0, 1, 0);
      cam.lookAt(P.pos.x + Math.sin(a) * 30, P.pos.y + 1.5, P.pos.z + Math.cos(a) * 30); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      let Basic = null; S.traverse(o => { if (!Basic && o.material && !Array.isArray(o.material) && o.material.type === 'MeshBasicMaterial') Basic = o.material.constructor; });
      /* a shader patch counts as PAINT unless it is only the global look (kPatch '|klook2', on every lit material) or the colour-driven glow (glowPatch 'g|..') */
      const paintKey = m => { if (!Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return ''; let k = ''; try { k = String(m.customProgramCacheKey()); } catch (e) {} /* (a material with no key of its own reads its onBeforeCompile SOURCE as the key: those segments are the look's wrapper, not paint) */
        if (k.indexOf('{') >= 0) return ''; return k.split('|').filter(x => x && x !== 'klook2' && x !== 'rot1' && !/^g$|^[0-9.]+$/.test(x)).join('|'); };
      const flat = m => { if (!m || m.map || m.isShaderMaterial || m.isRawShaderMaterial || paintKey(m)) return false;
        if (m.transparent || m.blending !== 1) return false; if (m.type === 'MeshBasicMaterial' && m.toneMapped === false) return false; if (m.emissive && Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * (m.emissiveIntensity ?? 1) > .2) return false; /* an emissive trim */ return true; };
      const items = [], saved = [], hid = [];
      S.traverseVisible(o => {
        if (o.isPoints || o.isLine || o.isSprite) { hid.push(o); return; }
        if (!o.isMesh) return; const mats = [].concat(o.material); const m = mats[0];
        const id = items.length + 1; const col = { r: (id & 255) / 255, g: ((id >> 8) & 255) / 255, b: ((id >> 16) & 255) / 255 };
        const sky = o.frustumCulled === false && (o.renderOrder < 0 || (o.geometry && o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 300));
        const g = o.geometry, bb = g && (g.boundingBox || (g.computeBoundingBox(), g.boundingBox)), sz = bb ? [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map(v => +(v * Math.abs(o.scale.x)).toFixed(2)) : [0, 0, 0];
        let pn = ''; for (let q = o; q && !pn; q = q.parent) pn = q.name || '';
        items.push({ flat: !sky && !o.isSkinnedMesh && flat(m), pk: m ? (paintKey(m) || '').slice(0, 24) : '', name: pn, type: m.type, hex: m.color ? m.color.getHexString() : '-', emis: m.emissive ? m.emissive.getHexString() : '', vc: !!m.vertexColors,
          geo: g ? g.type : '-', sz, inst: !!o.isInstancedMesh });
        const bm = new Basic({ color: 0xffffff, toneMapped: false, side: 2 }); bm.color.setRGB(col.r, col.g, col.b, 'srgb-linear'); bm.fog = false;
        saved.push([o, o.material, o.instanceColor || null]); o.material = bm; if (o.isInstancedMesh) o.instanceColor = null; });
      for (const o of hid) o.visible = false;
      const bg = S.background, fog = S.fog, tm = R.toneMapping, cs = R.outputColorSpace, ac = R.autoClear; S.background = null; S.fog = null; R.toneMapping = 0; R.outputColorSpace = 'srgb-linear';
      R.setRenderTarget(null); R.setClearColor(0x000000, 1); R.autoClear = true; R.clear(); R.render(S, cam);
      const w = R.domElement.width, h = R.domElement.height, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      S.background = bg; S.fog = fog; R.toneMapping = tm; R.outputColorSpace = cs; R.autoClear = ac;
      for (const [o, m, ic] of saved) { o.material.dispose(); o.material = m; if (o.isInstancedMesh) o.instanceColor = ic; } for (const o of hid) o.visible = true;
      const cnt = new Map(); for (let i = 0; i < px.length; i += 4) { const id = px[i] | (px[i + 1] << 8) | (px[i + 2] << 16); if (id) cnt.set(id, (cnt.get(id) || 0) + 1); }
      const out = []; for (const [id, n] of cnt) { const it = items[id - 1]; if (it && (it.flat || ALL)) out.push({ ...it, px: n }); }
      return { total: w * h, out };
    }, [yaw, ALL]);
    views++;
    for (const it of res.out) { const k = `${ALL ? (it.flat ? 'FLAT ' : 'paint[' + it.pk + '] ') : ''}${it.type} #${it.hex}${it.emis && it.emis !== '000000' ? ' emis #' + it.emis : ''}${it.vc ? ' vcol' : ''} | ${it.geo} ${it.sz.join('x')}${it.inst ? ' inst' : ''} | ${it.name || '-'}`;
      const T = tally.get(k) || { k, hex: it.hex, share: 0, views: new Set(), n: 0 }; T.share += it.px / res.total; T.views.add(name); T.n++; tally.set(k, T); }
  }
  process.stdout.write(name + ' ');
}
console.log(`\n${views} views; shader programs: ${await page.evaluate(() => window.JAX.renderer.info.programs.length)}`);
// group rows of the same material colour (many sizes of one builder's boxes) under one header
const byHex = new Map(); for (const T of tally.values()) { const h = T.k.split(' | ')[0]; const G = byHex.get(h) || { h, hex: T.hex, share: 0, rows: [], spots: new Set() }; G.share += T.share; G.rows.push(T); for (const v of T.views) G.spots.add(v); byHex.set(h, G); }
const L = [...byHex.values()].sort((a, b) => b.share - a.share).slice(0, TOP);
const src = hex => { if (!/^[0-9a-f]{6}$/.test(hex)) return ''; try { return execSync(`grep -rnoi "0x${hex}" src/*.js kit.js slice_arch.js look.js 2>/dev/null | head -4`, { cwd: root }).toString().trim().split('\n').filter(Boolean).map(l => l.split(':').slice(0, 2).join(':')).join(', '); } catch (e) { return ''; } };
console.log('\nFLAT (no map, no shader paint) meshes, by average share of the screen over all views:');
for (const G of L) { console.log(`${(G.share / views * 100).toFixed(2).padStart(6)}%  ${G.h}   seen from: ${[...G.spots].join(' ')}   src: ${src(G.hex) || '(colour not a literal: see the name / size)'}`);
  for (const T of G.rows.sort((a, b) => b.share - a.share).slice(0, 4)) console.log(`          ${(T.share / views * 100).toFixed(2).padStart(6)}%  ${T.k.split(' | ').slice(1).join(' | ')}`); }
await browser.close(); srv.kill();
