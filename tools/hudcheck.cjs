// HUD OVERLAP CHECK (build 435): node tools/hudcheck.cjs [tag] [repo root] -- loads the game headless (Playwright's chromium, files served straight from the repo, no server)
// on iPhone 13 portrait + landscape and a Galaxy S8, in the city and on the cube (?zone=cube), presses PLAY, and lists every pair of visible HUD boxes
// that overlap (BUILD, MENU / REBUILD, time pill, health, POWER, VOLTS, CUBE SWITCHES, rail, grenade, camera). Writes lay_<tag>_*.png screenshots in the cwd.
const { chromium, devices } = require('playwright');
(async () => {
  const tag = process.argv[2] || 'now', R = process.argv[3] || require('path').resolve(__dirname, '..');
  const b = await chromium.launch();
  const fs = require('fs'), path = require('path');
  const MT = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.glb': 'model/gltf-binary', '.css': 'text/css', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };
  let bad = 0;
  for (const [dn, dev] of [['iph-port', devices['iPhone 13']], ['iph-land', devices['iPhone 13 landscape']], ['s8-port', devices['Galaxy S8']], ['desk', { viewport: { width: 1440, height: 900 } }]]) for (const zone of ['city', 'cube']) {
    const ctx = await b.newContext(dev); const p = await ctx.newPage();
    await p.route('http://game.local/**', async r => { const u = new URL(r.request().url()); const f = path.join(R, decodeURIComponent(u.pathname)); try { await r.fulfill({ body: fs.readFileSync(f), contentType: MT[path.extname(f)] || 'application/octet-stream' }); } catch (e) { await r.fulfill({ status: 404, body: '' }); } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('jax.fpschip', '1'); } catch (e) {} }); await p.goto('http://game.local/index.html' + (zone === 'cube' ? '?zone=cube' : ''));
    await p.waitForFunction(() => !document.getElementById('load'), null, { timeout: 150000 });
    await p.waitForTimeout(800); await p.evaluate(() => JAX.play()); await p.waitForTimeout(4500);
    const res = await p.evaluate(() => {
      const vis = e => { if (!e || !e.isConnected) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; for (let q = e.parentElement; q; q = q.parentElement) if (getComputedStyle(q).display === 'none') return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
      const items = []; const add = (n, e) => { if (vis(e)) items.push([n, e.getBoundingClientRect(), e]); };
      add('BUILD', document.getElementById('build')); add('MENU/REBUILD', document.getElementById('hud')); add('TIME', document.getElementById('time')); add('HEALTH', document.getElementById('hp'));
      add('STACK', document.getElementById('hudstack')); add('MAP', document.getElementById('minimap')); add('FPS', document.getElementById('fpschip')); add('RAIL', document.getElementById('wswap')); add('BOMB', document.getElementById('bombbtn')); add('CAM', document.getElementById('cam'));
      for (const e of document.body.children) { const t = (e.textContent || '').trim(); if (e.id || !t) continue; if (/POWER/.test(t) && t.length < 20) add('POWER', e); else if (/VOLTS/.test(t) && t.length < 20) add('VOLTS', e); else if (/SWITCH/.test(t)) add('CUBE SWITCHES', e); }
      for (const e of document.querySelectorAll('#hudtop [data-hw] > div')) { const t = e.textContent.trim(); if (!t || e.id === 'hp') continue; add(/POWER/.test(t) ? 'POWER' : /VOLTS/.test(t) ? 'VOLTS' : /SWITCH/.test(t) ? 'CUBE SWITCHES' : 'ZONE:' + t.slice(0, 12), e); }
      const hits = []; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i][1], c = items[j][1]; if (items[i][2].contains(items[j][2]) || items[j][2].contains(items[i][2])) continue; /* (564) the QUARTER map: only its disc counts (centre = the canvas's top-right corner, radius = its width) */ const isQ = e => e.id === 'minimap' && document.body.classList.contains('mapq'); const qm = isQ(items[i][2]) ? [a, c] : isQ(items[j][2]) ? [c, a] : null;
        if (qm) { const [m, o] = qm, cx = m.right, cy = m.top, R = m.width, nx = Math.max(o.left, Math.min(cx, o.right)), ny = Math.max(o.top, Math.min(cy, o.bottom)); if (Math.hypot(nx - cx, ny - cy) >= R) continue; } /* (495) nested (the health window inside the stack) */ if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) hits.push(items[i][0] + ' x ' + items[j][0]); }
      return { n: items.map(x => x[0]).join(','), hits };
    });
    bad += res.hits.length; console.log(tag, dn, zone, res.hits.length ? 'OVERLAP: ' + res.hits.join('; ') : 'ok', '|', res.n, errs.length ? 'ERR ' + errs[0] : '');
    await p.screenshot({ path: `lay_${tag}_${dn}_${zone}.png`, timeout: 120000 }); await ctx.close(); }
  console.log(tag, 'total overlaps', bad); await b.close();
})();
