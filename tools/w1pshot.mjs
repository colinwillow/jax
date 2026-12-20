// tools/w1pshot.mjs -- `node tools/w1pshot.mjs [out-prefix] [--night]`: World 1 piece 4 frames (?sb=w1pads): the START pad, a launcher flight (A: slab -> tower
// top; B: tower top -> INTO the gravity cube), the EXIT pad dead / half lit / LIVE, the exit's 245 m launch. Boots the main game headless (swiftshader), real
// time. Prints the launcher's last-flight numbers and the piece's draws / tris (JAX.w1p.cost) plus the renderer's frame totals.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url); const pw = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 7700 + Math.floor(Math.random() * 90), W = ms => new Promise(r => setTimeout(r, ms));
const QS = (process.argv.find(a => a.startsWith('--qs=')) || '').slice(5), OUT = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'images/feedback/w1p', NIGHT = process.argv.includes('--night'), DAY = process.argv.includes('--day'), ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
(async () => { await W(800); const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try { const c = await b.newContext({ viewport: { width: 420, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), p = await c.newPage();
    p.on('pageerror', e => console.error('pageerror', e.message.slice(0, 200))); p.on('console', m => { const t = m.text(); if (/launcher|w1pads|TypeError|ReferenceError/.test(t)) console.error('console', t.slice(0, 300)); });
    await p.addInitScript(() => { try { localStorage.setItem('jax.minimap', '0'); } catch (e) {} });
    await p.goto(`http://localhost:${PORT}/index.html?sb=w1pads&go=1&noacct${QS ? '&' + QS : ''}`); const t0 = Date.now();
    for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !!(window.JAX && JAX.w1p && JAX.w1p.sb() && JAX.sess && !JAX.sess.sel() && !(JAX.WARMUP && JAX.WARMUP.hold))).catch(() => false)) break; await W(1000); }
    console.error('w1pshot: in play after', Math.round((Date.now() - t0) / 1000), 's');
    if (NIGHT || DAY) console.error('time', await p.evaluate(m => JAX.w1p.time(m), NIGHT ? 'NIGHT' : 'DAY'));
    await p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st); });
    const sfx = NIGHT ? '_night' : DAY ? '_day' : '', png = n => `${OUT}_${n}${sfx}.png`;
    const cam = (e, l) => p.evaluate(([e, l]) => { JAX.camHook = e ? (c => { c.position.set(...e); c.lookAt(...l); c.updateMatrixWorld(); }) : null; }, [e, l]);
    const side = on => p.evaluate(on => { const L = JAX.lch.LCH; L.sw.cam = !on; L.cw = 0; JAX.camHook = on ? (c => { const P = JAX.player, F = L.F, v = F ? F.vW : new JAX.THREE.Vector3(0, 0, 1), d = v.clone().setY(0).normalize(), r = new JAX.THREE.Vector3(-d.z, 0, d.x);
      c.position.copy(P.pos).addScaledVector(r, 4.2).addScaledVector(d, 1.2).add(new JAX.THREE.Vector3(0, 1.6, 0)); c.lookAt(P.pos.x, P.pos.y + .6, P.pos.z); c.updateMatrixWorld(); }) : null; }, on);
    const shot = async (n, ms = 500) => { await W(ms); await p.screenshot({ path: png(n) }); console.error('shot', n); };
    const at = async u => { for (let i = 0; i < 400; i++) { const k = await p.evaluate(() => { const F = JAX.lch.F(); return F ? (F.ph === 'fly' ? F.t / F.T : 2) : 3; }); if (k >= u) return k; await W(60); } return -1; };
    const done = async () => { for (let i = 0; i < 600; i++) { if (await p.evaluate(() => !JAX.lch.F())) return; await W(100); } };
    const stat = async tag => console.log(JSON.stringify({ tag, ...(await p.evaluate(() => { const r = JAX.renderer.info.render; return { cost: JAX.w1p.cost(), calls: r.calls, tris: r.triangles, last: JAX.lch.last(), err: JAX.w1p.err(), lerr: JAX.lch.LCH.err, pos: JAX.player.pos.toArray().map(v => +v.toFixed(1)), own: window.GF && GF.orb ? GF.orb.own : null, grounded: JAX.player.grounded }; })) }));
    const want = k => !ONLY.length || ONLY.includes(k);
    await W(3000); await stat('boot');
    if (want('break')) { const rd = () => p.evaluate(() => ({ units: JAX.w1pk.units(), last: JAX.w1pk.lastBreak(), calls: JAX.renderer.info.render.calls, cost: JAX.w1p.cost() }));
      console.log(JSON.stringify({ tag: 'break before', ...(await rd()) })); await p.evaluate(() => { JAX.player.pos.set(-30, 240.1, 345); });
      await cam([-6, 252, 296], [-50, 239, 322]); await shot('br_start_0', 1200);
      await p.evaluate(() => { JAX.boom(-50 + 14.5 * Math.sin(5 * Math.PI / 4), 240.6, 325 + 14.5 * Math.cos(5 * Math.PI / 4)); JAX.boom(-50 + 14.5, 240.6, 325); }); await shot('br_start_1', 1500); await shot('br_start_2', 2500);
      console.log(JSON.stringify({ tag: 'break start', ...(await rd()) })); await p.evaluate(() => { JAX.player.pos.set(70, 240.1, 470); });
      await cam([158, 256, 432], [123, 244, 460]); await shot('br_exit_0', 1500); await p.evaluate(() => { JAX.boom(123 + 13.5, 240.5, 460); JAX.boom(123 + 9.5, 240.5, 460 - 9.5); }); await shot('br_exit_1', 1500); await shot('br_exit_2', 2500);
      console.log(JSON.stringify({ tag: 'break exit', ...(await rd()) })); }
    if (want('thr')) { await p.evaluate(() => { JAX.player.pos.set(-30, 240.1, 345); JAX.player.vel.set(0, 0, 0); });
      await cam([-27, 233, 343], [-43.3, 230, 331.7]); await shot('thr_idle', 2500); await cam([-14, 228, 318], [-50, 230, 325]); await shot('thr_idle_wide', 1500);
      await p.evaluate(() => { JAX.player.pos.set(-50, 246, 322); JAX.player.vel.set(0, 0, 0); JAX.player.grounded = false; }); for (let i = 0; i < 60; i++) { if (await p.evaluate(() => JAX.player.grounded)) break; await W(100); }
      await cam([-27, 233, 343], [-43.3, 230, 331.7]); await shot('thr_land', 300); await shot('thr_land_2', 900); }
    if (want('kitexit')) { const cost = () => p.evaluate(() => { const E = JAX.w1p.sb().I.exit; return { kit: !!E.kit, ...(E.cost ? E.cost() : {}) }; }); console.log(JSON.stringify({ tag: 'saucer cost dead', cost: await cost() }));
      await p.evaluate(() => { JAX.w1p.sb().I.exit.reset(); JAX.player.pos.set(70, 240.1, 470); JAX.player.vel.set(0, 0, 0); });
      const hero = () => cam([158, 256, 432], [123, 244, 460]); await hero(); await shot('kx_dead', 1500); await cam([168, 221, 432], [123, 230, 460]); await shot('kx_under', 1200); await cam([123, 300, 460.1], [123, 240, 460]); await shot('kx_top', 1200);
      await cam([90, 246, 470], [123, 244, 460]); await shot('kx_fromsteps', 1200); await cam([123 + 150, 330, 460 + 140], [123, 240, 460]); await shot('kx_far', 1200); await hero();
      for (const [k, id] of [[1, 'fight1'], [2, 'cube'], [3, 'sphere'], [4, 'core']]) { await p.evaluate(id => JAX.w1p.beat(id), id); await shot('kx_lit' + k, 1600); }
      await cam([200, 300, 360], [90, 270, 470]); await shot('kx_cables', 1200); await hero(); await p.evaluate(() => JAX.w1p.beat('hive')); await shot('kx_live_0', 400); await shot('kx_live_1', 1500); await shot('kx_live_2', 3000);
      console.log(JSON.stringify({ tag: 'saucer cost live', cost: await cost() })); await p.evaluate(() => { JAX.player.pos.set(123, 240.2, 460); JAX.player.vel.set(0, 0, 0); JAX.player.grounded = true; });
      await cam([150, 250, 432], [123, 246, 460]); for (let i = 0; i < 60; i++) { if (await p.evaluate(() => !!JAX.lch.F())) break; await W(100); } for (const [n, ms] of [['kx_fire_0', 100], ['kx_fire_1', 500], ['kx_fire_2', 1200]]) await shot(n, ms); await cam(null); await done(); await stat('saucer launch'); }
    if (want('kitstart')) { const cost = await p.evaluate(() => { const S = JAX.w1p.sb().I.start; return { kit: !!S.kit, ...(S.cost ? S.cost() : {}) }; }); console.log(JSON.stringify({ tag: 'start pad cost', cost }));
      await p.evaluate(() => { JAX.player.pos.set(-30, 240.1, 345); JAX.player.vel.set(0, 0, 0); });   /* (her off the pad: the holos asleep) */
      await cam([-10, 256, 290], [-50, 238, 326]); await shot('kit_hero', 1500); await cam([-6, 230, 300], [-50, 233, 326]); await shot('kit_under', 1200);
      await cam([-38, 252, 352], [-50, 239, 322]); await shot('kit_frombridge', 1200); await cam([-50, 290, 326.1], [-50, 240, 326]); await shot('kit_top', 1200);
      await cam([-50 - 150, 320, 325 - 100], [-50, 240, 325]); await shot('kit_far', 1200);
      await cam([-24, 250, 300], [-50, 240.5, 326]); await p.evaluate(() => { JAX.player.pos.set(-50, 246, 322); JAX.player.vel.set(0, 0, 0); JAX.player.grounded = false; });
      for (let i = 0; i < 60; i++) { if (await p.evaluate(() => JAX.player.grounded)) break; await W(100); } for (const [n, ms] of [['land_0', 250], ['land_1', 700], ['land_2', 1500], ['land_3', 3000]]) await shot('kit_' + n, ms); await stat('kit start'); }
    if (want('start')) { await cam([150, 335, 245], [-10, 300, 470]); await shot('overview', 1500); await cam([-14, 254, 296], [-50, 240, 332]); await shot('start', 1200); await cam(null); await shot('start_play', 1200); await stat('start'); }
    const fly = async (id, tag, us) => { await p.evaluate(id => JAX.lch.fire(id), id); for (const u of us) { await at(u); await shot(tag + '_' + Math.round(u * 100), 0); } await done(); await W(1500); await shot(tag + '_land', 0); await stat(tag + ' done'); };
    if (want('A')) await fly('sb01:A', 'A', [.12, .45, .8]);
    if (want('pose')) { await p.evaluate(() => JAX.w1p.go('A')); await W(1500); await side(true); await p.evaluate(() => JAX.lch.fire('sb01:A')); await at(.3); await shot('pose_30', 0); await at(.55); await shot('pose_55', 0); await done(); await side(false); }
    if (want('shoot')) { const run = async (fire, tag) => { await p.evaluate(() => JAX.w1p.go('A')); await W(1500); await p.evaluate(() => JAX.lch.fire('sb01:A')); await at(.3); if (fire) await p.evaluate(() => { JAX.lch.LCH.dbgFire = true; });
        await at(.45); await shot('shoot_' + tag + '_45', 0); await at(.6); await p.evaluate(() => { JAX.lch.LCH.dbgFire = false; }); await at(.68); await shot('shoot_' + tag + '_70', 0); await done(); await W(1200);
        console.log(JSON.stringify({ tag: 'shoot ' + tag, last: await p.evaluate(() => JAX.lch.last()), gnd: await p.evaluate(() => JAX.player.grounded) })); };
      await run(false, 'none'); await run(true, 'fire'); }
    if (want('segs')) { const r = await p.evaluate(async () => { const T = JAX.THREE, ids = ['gen1', 'gen2', 'gen3', 'gen4', 'boss'];
        const I = JAX.w1p.build([{ kind: 'w1exit', at: [0, 0, 0], segs: ids }], { origin: new T.Vector3(400, 240, 400), sec: 'sb99' }), E = I.exit, out = { ids: E.ids.slice(), live0: E.live };
        JAX.w1p.beat('fight1', 'sb99'); out.oldIdIgnored = E.lit.every(x => !x); for (const id of ids) JAX.w1p.beat(id, 'sb99'); await new Promise(r => setTimeout(r, 1500)); out.lit = E.lit.slice(); out.live = E.live;
        const D = JAX.w1p.build([{ kind: 'w1exit', at: [0, 0, 0] }], { origin: new T.Vector3(500, 240, 400), sec: 'sb98' }); out.defIds = D.exit.ids.slice(); return out; }); console.log(JSON.stringify({ tag: 'segs', ...r })); }
    if (want('kick')) { const run = async (mode, tag) => { await p.evaluate(() => JAX.w1p.go('A')); await W(1500); await p.evaluate(() => JAX.lch.fire('sb01:A')); await at(.2);
        let dm = null; if (mode) dm = await p.evaluate(m => JAX.lch.dummy(.5, 7, m), mode);
        await at(.47); await shot('kick_' + tag + '_47', 0); await at(.51); await shot('kick_' + tag + '_51', 0); await at(.56); await shot('kick_' + tag + '_56', 0); await at(.66); await shot('kick_' + tag + '_66', 0); await done(); await W(1200);
        console.log(JSON.stringify({ tag: 'kick ' + tag, dm, hold: await p.evaluate(() => JAX.lch.hold()), last: await p.evaluate(() => JAX.lch.last()), gnd: await p.evaluate(() => JAX.player.grounded), err: await p.evaluate(() => JAX.lch.LCH.err) }));
        await p.evaluate(() => { JAX.lch.LCH.dbgHold = null; }); };
      await run(null, 'none'); await run('side', 'spin'); await run('up', 'flip'); }
    if (want('wing')) { const tgt = [36, 300, 456], run = async (keysDown, tag) => { await p.evaluate(() => JAX.w1p.go('A')); await W(1500); await p.evaluate(() => JAX.lch.fire('sb01:A')); await at(.1); for (const k of keysDown) await p.keyboard.down(k);
        await at(.35); await shot('wing_' + tag + '_35', 0); await at(.6); await shot('wing_' + tag + '_60', 0); await done(); for (const k of keysDown) await p.keyboard.up(k); await W(1500);
        const r = await p.evaluate(() => ({ last: JAX.lch.last(), pos: JAX.player.pos.toArray().map(v => +v.toFixed(2)), gnd: JAX.player.grounded })); r.offTarget = +Math.hypot(r.last.at[0] - tgt[0], r.last.at[2] - tgt[2]).toFixed(2); r.onRoof = r.gnd && r.pos[1] > 299; console.log(JSON.stringify({ tag: 'wing ' + tag, ...r })); };
      await run([], 'none'); await run(['d'], 'right'); await run(['a'], 'left'); await run(['w'], 'dive'); await run(['s'], 'flare'); await run(['d', 'w'], 'right_dive'); }
    if (want('steer')) { await p.evaluate(() => JAX.w1p.go('A')); await W(1500); await p.evaluate(() => JAX.lch.fire('sb01:A')); await at(.15); await p.keyboard.down('d'); await at(.5); await p.keyboard.press('Space'); await W(250); await shot('spin', 0); await at(.7); await p.keyboard.up('d'); await done(); await W(1200); await shot('steer_land', 0); await stat('steer (D held .15-.7, a Space tap at .5)'); }
    if (want('drop')) { await p.evaluate(() => JAX.w1p.go('start')); await W(1000); await p.evaluate(() => JAX.w1p.sb().I.start.dropIn(60)); await shot('drop_1', 2500); await shot('drop_2', 3500); for (let i = 0; i < 80; i++) { if (await p.evaluate(() => JAX.player.grounded)) break; await W(250); } await shot('drop_land', 1500); await stat('drop-in landed'); }
    if (want('B')) { await p.evaluate(() => JAX.w1p.go('B')); await W(1500); await fly('sb01:B', 'B', [.15, .5, .85]); await W(2500); await shot('B_oncube', 0); await stat('B on cube'); }
    if (want('C')) { await fly('sb01:C', 'C', [.2, .6]); }
    const camlog = async tag => { const L = await p.evaluate(() => { const L = JAX.lch.LCH.camLog || []; JAX.lch.LCH.camLog = []; return L; }); const out = L.filter(r => r[3] === 'out' || r[3] === '-'); console.log(JSON.stringify({ tag: tag + ' camera', frames: L.length, minDistInFlight: Math.min(...L.filter(r => r[3] === 'fly').map(r => r[1])), minDistAfter: out.length ? Math.min(...out.map(r => r[1])) : null, under1m: L.filter(r => r[1] < 1).map(r => r.slice(1)) })); };
    const auto = async (k, tag, us) => { await p.evaluate(k => JAX.w1p.go(k), k); for (let i = 0; i < 80; i++) { if (await p.evaluate(() => !!JAX.lch.F() || (JAX.player.grounded && window.GF && GF.orb && GF.orb.own !== 'world'))) break; await W(150); } if (!(await p.evaluate(() => !!JAX.lch.F()))) { await W(600); console.log('snap', await p.evaluate(k => JAX.w1p.snap(k), k)); } for (let i = 0; i < 200; i++) { if (await p.evaluate(() => !!JAX.lch.F())) break; await W(100); } for (const u of us) { await at(u); await shot(tag + '_' + Math.round(u * 100), 0); } await done(); await W(2500); await shot(tag + '_land', 0); await stat(tag + ' done'); await camlog(tag); };
    if (want('D')) await auto('D', 'D', [.2, .6, .9]);
    if (want('E')) await auto('E', 'E', [.1, .5, .9]);
    if (want('B2')) { await p.evaluate(() => { JAX.w1p.go('B'); JAX.lch.LCH.camLog = []; }); await W(1500); await fly('sb01:B', 'B2', [.5]); await camlog('B2'); }
    if (want('exit')) { await p.evaluate(() => JAX.w1p.go('exit')); await W(1500); await cam([153, 254, 438], [123, 240, 460]); await shot('exit_dead', 1200); await stat('exit dead');
      await p.evaluate(() => { JAX.w1p.beat('fight1'); JAX.w1p.beat('cube'); }); await shot('exit_2of5', 900);
      await cam([200, 305, 360], [80, 270, 470]); await shot('exit_cables', 1200);
      await p.evaluate(() => { JAX.w1p.beat('sphere'); JAX.w1p.beat('core'); JAX.w1p.beat('hive'); }); await cam([153, 254, 438], [123, 240, 460]); await shot('exit_live', 1200); await stat('exit live'); await cam(null); await W(800);
      await fly('sb01:exitLaunch', 'X', [.1, .35, .6, .85]); }
    console.log(JSON.stringify({ tag: 'compiles in play', n: await p.evaluate(() => JAX.CPROG ? JAX.CPROG.n : null), log: await p.evaluate(() => (JAX.CPROG ? JAX.CPROG.log : []).map(r => [r[0], r[1], r[2]])) }));
  } finally { await b.close(); srv.kill(); } })().catch(e => { console.error('w1pshot:', e.message); srv.kill(); process.exit(1); });
