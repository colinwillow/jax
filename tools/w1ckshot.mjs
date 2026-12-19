// tools/w1ckshot.mjs -- `node tools/w1ckshot.mjs`: the GRAVITY CUBE KIT's PARTS SHEET (src/05zp_w1ckit.js) in the cube sandbox (?sb=w1cube): programs before /
// after the sheet is built and drawn (new programs = the hard rule's number), every part close up (day + night, 844 x 390 @2x), an overview, each part's
// draws / tris (W1CK.stats). Frames: images/feedback/w1ck_parts_{day,night}.jpg (contact sheets with the reference crop) + w1ck_overview_{day,night}.jpg.
import { createRequire } from 'module'; import { spawn, execFileSync } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7800 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms)), TMP = process.env.W1CK_TMP || join(ROOT, '.w1ck_tmp');
mkdirSync(TMP, { recursive: true }); const SUB = process.argv.includes('--sub'), PFX = SUB ? 'w1ck_sub' : 'w1ck_parts';
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200))); p.on('console', m => { if (/w1ck|w1cube/.test(m.text())) console.error('console', m.text().slice(0, 300)); });
    await p.route(/src\/12r_court\.js/, async r => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t + '\n;window.__ev = s => eval(s);\n' }); });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1cube&go=1&noacct`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.sess && !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold && window.__ev && window.__ev('W1C.inst'))).catch(() => false)) break; await W(1000); }
    console.error('w1ck: in play after', Math.round((Date.now() - t0) / 1000), 's'); await W(6000);
    const ev = s => p.evaluate(s => window.__ev(s), s);
    const progs = () => ev(`(renderer.info.programs || []).map(q => (q.name || '?') + '|' + (q.cacheKey || '').length + '|' + (q.cacheKey || '').slice(0, 2000).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7))`);
    const P0 = await progs(); console.log(JSON.stringify({ build: await ev('BUILD'), programsBefore: P0.length }));
    const hide = `(() => { const cv = document.querySelector('canvas.maincv') || document.querySelector('canvas'); for (const e of document.querySelectorAll('body *')) if (e !== cv && !e.contains(cv)) e.style.setProperty('visibility', 'hidden', 'important'); })()`;
    let parts, walk = null;
    if (!SUB) { await ev(`w1cSbParts(true); 0`); parts = await ev(`JSON.stringify(W1CK.sheet.parts.map(B => { const v = new THREE.Vector3(); B.g.getWorldPosition(v); return { label: B.label, kind: B.kind, draws: B.draws, tris: B.tris, at: v.toArray(), x: B.x }; }))`).then(JSON.parse); }
    else { await ev(`w1cSbSub(true); 0`);
      // the sub-assembly views: [label, look-at (face frame), camera offset from it, stats source]
      parts = await ev(`(() => { const S = W1CKSUB.sheet, r = S.root, W = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(r.matrixWorld).toArray(), F = S.face, H = S.asm[1], st = A => ({ draws: A.draws, tris: A.tris });
        const out = [{ label: 'WHOLE FACE (laid flat)', at: W(0, 0, 2), cam: [0, 40, -44], ...st(F) }, { label: 'FACE, low', at: W(0, 1, 6), cam: [14, 9, -30], ...st(F) }, { label: 'CENTRE + NODE', at: W(0, 1, 0), cam: [5, 6.5, -10], ...st(F) },
          { label: 'ARM over the EDGE', at: W(20, -.5, 0), cam: [9, 4, -10], ...st(F) }, { label: 'HALO SET', at: W(0, 8, 0), cam: [0, 7, -19], ...st(H) }];
        for (const A of S.asm.slice(2)) { const p = A.g.position; out.push({ label: A.label, at: W(p.x + 12.6, 1, p.z + 12.6), cam: [7, 11, -17], ...st(A) }); } return JSON.stringify(out); })()`).then(JSON.parse);
      // WALK THE FACE: drop her on it, run across the channel, jump onto a mass (her own camera)
      walk = await ev(`(async () => { const S = W1CKSUB.sheet, P = player, O = S.root.position, fr = () => new Promise(r => requestAnimationFrame(() => r())); JAX.dt = 1 / 30; DBG.camHook = null; for (const k in keys) keys[k] = false;
        P.pos.set(O.x - 6, O.y + 2, O.z - 16); P.vel.set(0, 0, 0); P.grounded = false; P.yaw = camYaw = 0; let land = null, top = 0, onMass = false;
        for (let i = 0; i < 150; i++) { keys.KeyW = i > 20; if (i === 75) { input.jump = true; input.jumpSide = 'K'; } if (i === 86) { input.jump = true; input.jumpSide = 'K'; } await fr(); if (!land && P.grounded) land = +(P.pos.y - O.y).toFixed(2); top = Math.max(top, P.pos.y - O.y); if (P.grounded && P.pos.y - O.y > 1.5) onMass = true; }
        keys.KeyW = false;
        const drops = []; for (const c of S.face.cols.filter(c => c.kind === 'mass').slice(0, 4)) { const lw = new THREE.Vector3((c.lo.x + c.hi.x) / 2 - 1, c.hi.y + 2, (c.lo.z + c.hi.z) / 2 - 1).applyMatrix4(S.root.matrixWorld); P.pos.copy(lw); P.vel.set(0, 0, 0); P.grounded = false;
          for (let i = 0; i < 40 && !(i > 3 && P.grounded); i++) await fr(); drops.push({ massTop: +c.hi.y.toFixed(2), stood: +(P.pos.y - O.y).toFixed(2) }); }
        P.pos.set(O.x - 2, O.y + 1, O.z - 18); P.vel.set(0, 0, 0); P.yaw = camYaw = 0; for (let i = 0; i < 30; i++) { keys.KeyW = i > 4; await fr(); } keys.KeyW = false;
        return { drops, landOnFace: land, peak: +top.toFixed(2), stoodOnAMass: onMass, end: [P.pos.x - O.x, P.pos.y - O.y, P.pos.z - O.z].map(v => +v.toFixed(1)), grounded: P.grounded }; })()`);
      console.log(JSON.stringify({ walk })); await ev(hide); await W(1500); await p.screenshot({ path: join(ROOT, 'images/feedback/w1ck_sub_herview_day.jpg'), type: 'jpeg', quality: 84 }); }
    const shots = {};
    for (const night of [false, true]) { await ev(`W1C.night = ${night}; TIME.mode = ${night} ? 'NIGHT' : 'DAY'; 0`); await W(4000); await ev(hide);
      if (!SUB) { const a = parts[0].at, z = parts[parts.length - 1].at; await ev(`(() => { const A = new THREE.Vector3(${a}), Z = new THREE.Vector3(${z}), M = A.clone().lerp(Z, .5); DBG.camHook = cam => { cam.position.copy(M).add(new THREE.Vector3(0, 30, -62)); cam.lookAt(M.x, M.y + 1, M.z); }; })()`); await W(4000);
        const f = `images/feedback/w1ck_overview_${night ? 'night' : 'day'}.jpg`; await p.screenshot({ path: join(ROOT, f), type: 'jpeg', quality: 84 }); console.log(JSON.stringify({ shot: f })); }
      for (const [i, P] of parts.entries()) { if (P.cam) { await ev(`(() => { const p = new THREE.Vector3(${P.at}); DBG.camHook = cam => { cam.position.copy(p).add(new THREE.Vector3(${P.cam})); cam.lookAt(p); }; })()`); await W(2400);
          const f = join(TMP, `s${i}_${night ? 'n' : 'd'}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 86 }); (shots[i] = shots[i] || {})[night ? 'n' : 'd'] = f; continue; }
        const big = P.kind === 'mass' ? 1.5 : P.kind === 'halo' || P.kind === 'frame' ? 1.4 : 1, d = 7.5 * big, h = P.kind === 'halo' ? 2.5 : 1;
        await ev(`(() => { const p = new THREE.Vector3(${P.at}); DBG.camHook = cam => { cam.position.copy(p).add(new THREE.Vector3(${d * .45}, ${3.4 * big + (P.kind === 'halo' ? 1.5 : 0)}, ${-d})); cam.lookAt(p.x, p.y + ${h}, p.z); }; })()`); await W(2200);
        const f = join(TMP, `p${i}_${night ? 'n' : 'd'}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 86 }); (shots[i] = shots[i] || {})[night ? 'n' : 'd'] = f; } }
    const P1 = await progs(), S0 = new Set(P0), nw = P1.filter(x => !S0.has(x));
    console.log(JSON.stringify({ programsAfter: P1.length, newPrograms: nw.length, newNames: nw.map(x => x.split('|')[0]) }));
    console.log(JSON.stringify({ parts: parts.map(P => ({ part: P.label, draws: P.draws, tris: P.tris })), stats: SUB ? await ev('JSON.stringify(W1CKSUB.stats)').then(JSON.parse) : undefined }));
    writeFileSync(join(TMP, 'sheet.json'), JSON.stringify({ parts, shots, prefix: PFX }));
    execFileSync('python3', [join(ROOT, 'tools/w1ck_sheet.py'), join(TMP, 'sheet.json'), ROOT], { stdio: 'inherit' }); }
  finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1ck:', e.message); srv.kill(); process.exit(1); });
