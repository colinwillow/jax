// tools/stress.mjs -- THE STRESS RUN (crash prevention step 2). `node tools/stress.mjs [--soak MIN] [--ls '{"jax.x":"1"}']`
// A headless iPhone-13 emulation (swiftshader) plays the worst case on its own from a cold boot: hero swaps on the select screen; STORY; every weapon fired;
// JAX.fu.chain(10); grenades + RPG blasts into block stacks; the bike; the jet up to 120 m (the horizon from height); the helper robot; a wasp / walker /
// robot boss; then a soak (default 20 min). Every second it samples GPU tex MB (real uploads, 12f GMEM), geometries, programs, JS heap (CDP), decoded audio
// MB, context losses; it collects every frame over 50 ms (10 SYS.spikes) and ends with the MAP AUDIT (meshes whose material lost the map its GLB gave it).
// The PEAKS are checked against tools/budget.json: any over = FAIL (exit 1). Report: tools/stress_last.json + a summary on stdout. Needs playwright (cloud
// sessions have it). Headless can't see an iPhone's GPU-process limits: this catches growth and regressions, not the absolute ceiling.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { readFileSync, writeFileSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch (e) { console.error('stress: playwright not installed'); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SOAK = +(arg('--soak') ?? 20), LS = arg('--ls') || '{}', B = JSON.parse(readFileSync(join(ROOT, 'tools/budget.json'), 'utf8'));
const PORT = 8900 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
const log = (...a) => console.log('stress:', ...a), W = ms => new Promise(r => setTimeout(r, ms));
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const t0 = Date.now(); const pk = { texMB: 0, programs: 0, geometries: 0, heapMB: 0, audMB: 0 }, errs = [], phases = [];
  try { const dev = { ...pw.devices['iPhone 13'] }; delete dev.defaultBrowserType; const c = await b.newContext({ ...dev, viewport: { width: 390, height: 844 } });
    await c.addInitScript(`try { localStorage.setItem('jax.bots', '3'); localStorage.setItem('jax.char', 'cyanb'); localStorage.setItem('jax.god', '1'); const o = ${LS}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {}`);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message.slice(0, 160))); const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable');
    const sample = async () => { try { const m = await cdp.send('Performance.getMetrics'); const heap = ((m.metrics.find(x => x.name === 'JSHeapUsedSize') || {}).value || 0) / 1048576;
        const r = await p.evaluate(() => { const M = JAX.mem ? JAX.mem(1) : { mb: 0 }; let aud = 0; try { const A = JAX.audioinfo(); aud = (A.pcm || (A.q2 && A.q2.bytes) || 0) / 1048576; } catch (e) {} return { texMB: M.mb, programs: JAX.renderer.info.programs.length, geometries: JAX.renderer.info.memory.geometries, audMB: aud, lost: (JAX.CTXL && JAX.CTXL.lost) || 0 /* (1543) was JAX.WARMUP.lost, which never existed: the gate always read 0 */ }; });
        const s = { ...r, heapMB: heap }; for (const k in pk) pk[k] = Math.max(pk[k], s[k] || 0); pk.lost = r.lost; return s; } catch (e) { return null; } };
    let ticking = true; (async () => { while (ticking) { await sample(); await W(1000); } })();
    const progsNow = () => p.evaluate(() => JAX.renderer.info.programs.length).catch(() => 0);
    const phase = async (name, fn, ms) => { const a = Date.now(), pr0 = await progsNow(); try { await p.evaluate(n => { (window.__PH = window.__PH || []).push([performance.now(), n]); }, name); } catch (e) {} try { await p.evaluate(fn); } catch (e) { errs.push(name + ': ' + e.message.slice(0, 100)); } if (ms) await W(ms); phases.push([name, Math.round((Date.now() - a) / 1000), (await progsNow()) - pr0]); log(name, JSON.stringify({ tex: Math.round(pk.texMB), progs: pk.programs, geo: pk.geometries })); };
    await p.goto(`http://localhost:${PORT}/index.html?x=${Date.now()}`); await p.waitForFunction(() => window.JAX && window.JAX.model && window.JAX.play && window.JAX.sess, null, { timeout: 400000 }); await W(5000);
    for (let i = 0; i < 6; i++) await phase('hero swap ' + (i + 1), () => JAX.sess.step(1), 5000);
    await phase('STORY', () => JAX.play(), 0); await p.waitForFunction(() => !JAX.sess.sel() && JAX.WARMUP && !JAX.WARMUP.hold, null, { timeout: 900000 }); await W(8000);
    const spike0 = await p.evaluate(() => JAX.SYS.spikes.length ? JAX.SYS.spikes[JAX.SYS.spikes.length - 1][0] : 0);
    await phase('every weapon', async () => { const P = JAX.player, V = P.pos.constructor; for (let i = 0; i < JAX.WEAPONS.length; i++) { JAX.setWeapon(i); await new Promise(r => setTimeout(r, 700)); for (let k = 0; k < 8; k++) { JAX.fireBullet(new V(P.pos.x, P.pos.y + 1.4, P.pos.z), new V(Math.sin(k), .02, Math.cos(k))); } await new Promise(r => setTimeout(r, 500)); } JAX.setWeapon(0); }, 3000);
    await phase('barrel chain x10', () => JAX.fu.chain(10), 6000);
    await phase('rpg into blocks x6', async () => { for (let i = 0; i < 6; i++) { JAX.fu.rpgBlocks(); await new Promise(r => setTimeout(r, 600)); } }, 5000);
    await phase('grenades x6', async () => { const P = JAX.player, V = P.pos.constructor; for (let i = 0; i < 6; i++) { JAX.throwGrenade(new V(P.pos.x, P.pos.y + 1.6, P.pos.z), new V(Math.sin(i) * 7, 5, Math.cos(i) * 7)); await new Promise(r => setTimeout(r, 400)); } }, 6000);
    await phase('enemies (wasp, walker, boss)', () => { const P = JAX.player.pos; JAX.spawnWaspD(P.x + 6, P.z); JAX.spider.spawn(P.x - 6, P.z + 4); JAX.spawnRobotD(P.x, P.z + 14); }, 8000);
    await phase('helper robot', () => JAX.drone.spawn('helper'), 5000);
    await phase('bike', () => JAX.bike.ride(), 12000); await phase('bike off', () => JAX.bike.off(), 2000);
    await phase('jet + 120 m (horizon)', async () => { JAX.jet.board(); await new Promise(r => setTimeout(r, 2000)); JAX.player.pos.y = 120; }, 12000); await phase('jet off', () => JAX.jet.eject(), 3000);
    /* (1543, his 1538 black box: died ~57 s after a GPU-loss restore, during 66+ blasts) THE STORM: a forced GPU loss + restore (into LOW), then 70+ blasts
       in under a minute -- barrel chains, RPG into block stacks, grenades. The restore's leak check: textures / geometries before the loss vs 10 s after. */
    const memNow = () => p.evaluate(() => { const M = JAX.mem ? JAX.mem(1) : { mb: 0, n: 0 }; return { texMB: Math.round(M.mb), ntex: M.n, geo: JAX.renderer.info.memory.geometries, progs: JAX.renderer.info.programs.length }; });
    const restore = { before: await memNow() };
    await phase('GPU loss + restore', async () => { const ext = JAX.renderer.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); await new Promise(r => setTimeout(r, 1500)); ext.restoreContext(); }, 3000);
    await p.waitForFunction(() => JAX.WARMUP && !JAX.WARMUP.hold, null, { timeout: 600000 }).catch(() => {}); await W(10000); restore.after = await memNow(); restore.low = await p.evaluate(() => !!(JAX.MEMSAFE && JAX.MEMSAFE.low)).catch(() => null); log('restore', JSON.stringify(restore));
    const boom0 = await p.evaluate(() => (JAX.BB && JAX.BB.boom) || 0);
    await phase('boss storm (explosive rounds 60 s)', async () => { /* (his 1538 crash, exactly: EXPLOSIVE rounds held on the ROBOT BOSS at full fire rate for 60 s) */
      const P = JAX.player, V = P.pos.constructor, end = performance.now() + 60000; const mg = JAX.WEAPONS.indexOf('mg'); JAX.setWeapon(mg >= 0 ? mg : 0); let boss = null, gv = 0;
      while (performance.now() < end) { if (!boss || !boss.G || !boss.G.alive) boss = JAX.spawnRobotD(P.pos.x, P.pos.z + 10); if (performance.now() - gv > 7000) { gv = performance.now(); JAX.loot.give('explosive'); }
        const t = boss.root.position, from = new V(P.pos.x, P.pos.y + 1.4, P.pos.z), d = new V(t.x - from.x, t.y + 2 - from.y, t.z - from.z).normalize(); JAX.fireBullet(from, d);
        await new Promise(r => setTimeout(r, 70)); } JAX.setWeapon(0); }, 6000);
    const storm = { blasts: (await p.evaluate(() => (JAX.BB && JAX.BB.boom) || 0)) - boom0, cheap: await p.evaluate(() => JAX.BLB ? JAX.BLB.cheap : null), after: await memNow() }; log('storm', JSON.stringify(storm));
    const audit = await p.evaluate(() => JAX.mapAudit ? JAX.mapAudit() : []);
    log('soak', SOAK, 'min'); const soakEnd = Date.now() + SOAK * 60000; while (Date.now() < soakEnd) { await W(30000); log('soak', Math.round((soakEnd - Date.now()) / 60000) + ' min left', JSON.stringify({ tex: Math.round(pk.texMB), progs: pk.programs, geo: pk.geometries, heap: Math.round(pk.heapMB) })); }
    ticking = false; const sp = await p.evaluate(s0 => JAX.SYS.spikes.filter(x => x[0] > s0 && !/^\[loader\]/.test(x[1])), spike0); const playMin = Math.max(1, (Date.now() - t0) / 60000);
    const worst = sp.reduce((m, x) => Math.max(m, +x[1].split(' ')[0] || 0), 0);
    const PH = await p.evaluate(() => window.__PH || []), phOf = t => { let n = 'load'; for (const [pt, pn] of PH) if (pt <= t) n = pn; return n; };
    const gent = await p.evaluate(() => JAX.gent ? { gen: JAX.gent.log.map(g => Object.fromEntries(Object.entries(g).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v]))), unl: JAX.gent.unl } : null);
    const stormSp = sp.filter(x => phOf(x[0]) === 'boss storm (explosive rounds 60 s)'); storm.worstFrameMs = stormSp.reduce((m, x) => Math.max(m, +x[1].split(' ')[0] || 0), 0); storm.framesOver50 = stormSp.length; storm.slowest = stormSp.sort((a, b) => (+b[1].split(' ')[0]) - (+a[1].split(' ')[0])).slice(0, 4).map(x => x[1].slice(0, 140));
    const R = { at: new Date().toISOString(), soakMin: SOAK, peaks: Object.fromEntries(Object.entries(pk).map(([k, v]) => [k, Math.round(v * 10) / 10])), worstFrameMs: worst, framesOver50: sp.length, framesOver50PerMin: +(sp.length / playMin).toFixed(1), contextLosses: Math.max(0, (pk.lost || 0) - 1) /* the storm's forced one doesn't count */, restore, storm, mapAudit: audit, pageErrors: errs.slice(0, 10), phases, slowest: sp.sort((a, b) => (+b[1].split(' ')[0]) - (+a[1].split(' ')[0])).slice(0, 8).map(x => '[' + phOf(x[0]) + '] ' + x[1].slice(0, 140)), gent };
    const over = []; const chk = (k, v, lim) => { if (lim != null && v > lim) over.push(`${k} ${v} > ${lim}`); };
    chk('texMB', R.peaks.texMB, B.texMB); /* (1548) programs per phase: the FULL set before the restore, and after it (the background compile brings it back); compiles in COMBAT phases (after the
       warm-up) gate at 0 -- each one is a first-draw compile mid-fight */
    const COMBAT = /^(every weapon|barrel chain|rpg into blocks|grenades|enemies|boss storm)/; R.combatCompiles = phases.filter(x => COMBAT.test(x[0])).reduce((n, x) => n + Math.max(0, x[2] || 0), 0);
    R.programsFull = restore.before.progs; R.programsAfterRestore = Math.max(restore.after.progs, storm.after.progs); /* (1601) the most after the restore: through the storm too (his 1600: 418) */
    chk('programsFull', R.programsFull, B.programsFull); chk('programsAfterRestore', R.programsAfterRestore, B.programsAfterRestore); chk('combatCompiles', R.combatCompiles, B.combatCompiles); chk('geometries', R.peaks.geometries, B.geometries); chk('heapMB', R.peaks.heapMB, B.heapMB); chk('audMB', R.peaks.audMB, B.audMB);
    chk('worstFrameMs', worst, B.worstFrameMs); chk('framesOver50msPerMin', R.framesOver50PerMin, B.framesOver50msPerMin); chk('contextLosses', R.contextLosses, B.contextLosses); chk('mapAuditMisses', audit.length, B.mapAuditMisses); chk('stormBlasts(min)', -storm.blasts, B.stormBlastsMin != null ? -B.stormBlastsMin : null); chk('stormWorstFrameMs', storm.worstFrameMs, B.stormWorstFrameMs); chk('restoreTexGrowthMB', restore.after.texMB - restore.before.texMB, B.restoreTexGrowthMB); chk('restoreGeoGrowth', restore.after.geo - restore.before.geo, B.restoreGeoGrowth);
    R.over = over; writeFileSync(join(ROOT, 'tools/stress_last.json'), JSON.stringify(R, null, 2) + '\n');
    log('PEAKS', JSON.stringify(R.peaks), 'programs full', R.programsFull, 'after restore', R.programsAfterRestore, 'combat compiles', R.combatCompiles, JSON.stringify(phases.filter(x => x[2])), 'worst frame', worst, 'ms;', sp.length, 'frames > 50 ms;', R.contextLosses, 'context losses;', audit.length, 'map-audit misses', audit.length ? JSON.stringify(audit.slice(0, 5)) : '');
    if (errs.length) log('page errors:', errs.slice(0, 3).join(' | '));
    if (over.length) { log('FAIL --', over.join('; ')); process.exitCode = 1; } else log('ok (within tools/budget.json)');
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('stress: ERROR', e.message); srv.kill(); process.exit(2); });
