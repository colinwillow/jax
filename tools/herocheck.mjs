// NEW-HERO CHECK (docs/NEW_HERO.md), headless: node tools/herocheck.mjs <heroId> [outdir]
// Loads the game with the hero picked, then on the title and in game (idle, run, pistol hold, rifle hold) prints the measured numbers and
// saves front + side renders (<outdir>/<hero>_<pose>_<front|side>.png, + <hero>_hair_run.png when the row has hairChains):
//  - head bone world Y vs the row's headY; rec.armAuto (deg + cm); skinOrphans count
//  - CLEARANCE per side: forearm + hand skin vs torso skin (Hips / Spine / Spine1 / Spine2), signed cm off the torso surface (the nearest torso
//    vertex, outward = away from the Hips -> Neck axis, as armAuto), 3rd percentile over the arm's vertices; < 0 = inside the torso. Several frames per pose.
//  - JAX.gunMountStat() (off / tilt / roll) and the one-hand pistol barrel miss (OH.err)
//  - HAIR: chains / bones, the head capsule, the deepest hair joint inside any hair capsule after the step (cm, 0 = clear)
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const hero = process.argv[2] || 'cyanb', out = path.resolve(process.argv[3] || path.join(root, 'work/shots'));
const port = 8770 + Math.floor(Math.random() * 20);
const srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 640 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
await page.addInitScript(h => { try { localStorage.setItem('jax.char', h); } catch (e) {} }, hero);
await page.goto(`http://localhost:${port}/?x=${Date.now()}`);
await page.waitForFunction(h => window.JAX && window.JAX.model && window.JAX.RECS && window.JAX.RECS[h] && window.JAX.model === window.JAX.RECS[h].scene, hero, { timeout: 180000 });
await page.waitForTimeout(2500);
// the measuring kit, in the page
await page.evaluate(() => {
  const J = window.JAX, T = window.THREE || null;
  J._hc = {
    rec: () => Object.values(J.RECS).find(r => r.scene === J.model),
    kit() { const rec = this.rec(); if (rec._hck) return rec._hck; let sk = null; rec.scene.traverse(o => { if (o.isSkinnedMesh && (!sk || o.geometry.attributes.position.count > sk.geometry.attributes.position.count)) sk = o; });
      const SI = sk.geometry.attributes.skinIndex, SW = sk.geometry.attributes.skinWeight, bones = sk.skeleton.bones, arm = { Left: [], Right: [] }, torso = [];
      for (let i = 0; i < SI.count; i++) { let bi = 0, bw = -1; for (let j = 0; j < 4; j++) if (SW.getComponent(i, j) > bw) { bw = SW.getComponent(i, j); bi = SI.getComponent(i, j); }
        const n = bones[bi].name; const m = n.match(/(Left|Right)(ForeArm|Hand)/); if (m) arm[m[1]].push(i); else if (/(Hips|Spine|Spine1|Spine2)$/.test(n)) torso.push(i); }
      const sub = (a, k) => a.length <= k ? a : Array.from({ length: k }, (_, i) => a[Math.floor(i * a.length / k)]);
      const B = s => bones.find(b => b.name.endsWith(s));
      return rec._hck = { sk, arm: { Left: sub(arm.Left, 220), Right: sub(arm.Right, 220) }, torso: sub(torso, 900), hips: B('Hips'), neck: B('Neck'), head: B('Head') }; },
    clear() { const K = this.kit(), V = K.sk.getVertexPosition ? null : null; const v = new J.model.position.constructor(), a0 = v.clone(), a1 = v.clone(), ab = v.clone(), cp = v.clone(), n = v.clone();
      J.model.updateMatrixWorld(true); K.sk.skeleton.update(); K.hips.getWorldPosition(a0); K.neck.getWorldPosition(a1); ab.subVectors(a1, a0);
      const tp = K.torso.map(i => { const p = K.sk.getVertexPosition(i, v.clone()); K.sk.localToWorld(p); const u = Math.max(0, Math.min(1, cp.subVectors(p, a0).dot(ab) / ab.lengthSq())); const ax = a0.clone().addScaledVector(ab, u); return [p, p.clone().sub(ax).normalize()]; });
      const res = {}; for (const side of ['Left', 'Right']) { const Dn = []; const S = K.arm[side].map(i => { const p = K.sk.getVertexPosition(i, v.clone()); K.sk.localToWorld(p); let best = null, bd = 1e9; for (const t of tp) { const d = p.distanceToSquared(t[0]); if (d < bd) { bd = d; best = t; } } Dn.push(Math.sqrt(bd)); return cp.subVectors(p, best[0]).dot(best[1]); }).sort((x, y) => x - y); Dn.sort((x, y) => x - y);
        res[side] = +(S[Math.floor(S.length * .03)] * 100).toFixed(1); res[side + 'Near'] = +(Dn[Math.floor(Dn.length * .03)] * 100).toFixed(1); } return res; },
    diag() { const K = this.kit(), v = J.model.position.clone(), P = K.sk.geometry.attributes.position, a0 = v.clone(), a1 = v.clone(), ab = v.clone(), cp = v.clone(); J.model.updateMatrixWorld(true); K.sk.skeleton.update(); K.hips.getWorldPosition(a0); K.neck.getWorldPosition(a1); ab.subVectors(a1, a0);
      const tp = K.torso.map(i => { const p = K.sk.localToWorld(K.sk.getVertexPosition(i, v.clone())); const u = Math.max(0, Math.min(1, cp.subVectors(p, a0).dot(ab) / ab.lengthSq())); return [i, p, p.clone().sub(a0.clone().addScaledVector(ab, u)).normalize()]; });
      const bp = i => [+P.getX(i).toFixed(2), +P.getY(i).toFixed(2), +P.getZ(i).toFixed(2)], out = {};
      for (const side of ['Left', 'Right']) { const r = K.arm[side].map(i => { const p = K.sk.localToWorld(K.sk.getVertexPosition(i, v.clone())); let b = null, bd = 1e9; for (const t of tp) { const d = p.distanceToSquared(t[1]); if (d < bd) { bd = d; b = t; } } return [+(cp.subVectors(p, b[1]).dot(b[2]) * 100).toFixed(1), +(Math.sqrt(bd) * 100).toFixed(1), bp(i), bp(b[0])]; }).sort((x, y) => x[0] - y[0]); out[side] = r.slice(0, 8); }
      return out; },
    hair() { const rec = this.rec(), C = rec.cloth; if (!C) return null; const hc = (C.hcaps || []); let pen = 0, deep = '';
      for (const ch of C.chains.filter(c => c.hair)) for (let k = 2; k < ch.bones.length; k++) { const p = ch.bones[k].getWorldPosition(J.model.position.clone()); for (const c of hc) { const a = c.bone.localToWorld(c.a.clone()), b = c.bone.localToWorld(c.b.clone()), r = c.rLocal * c.bone.getWorldScale(J.model.position.clone()).x, ab = b.clone().sub(a), u = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); const d = p.distanceTo(a.clone().addScaledVector(ab, u)); if (r - d > pen) { pen = r - d; deep = c.name; } } }
      return { chains: C.chains.filter(c => c.hair).length, bones: C.chains.filter(c => c.hair).reduce((s, c) => s + c.bones.length, 0), caps: hc.map(c => c.name + ' ' + c.r), inCapCm: +(pen * 100).toFixed(1), deepest: deep, swing: +(C.maxDeg || 0).toFixed(1) }; },
    sash() { const C = this.rec().cloth; if (!C) return null; const sc = C.chains.filter(c => c.sash); if (!sc.length) return null; const S = J.SASH; const r = { chains: sc.length, bones: sc.reduce((n, c) => n + c.bones.length, 0), colliders: (C.bcaps || []).length, swingDeg: +Math.max(...sc.map(c => c.dev || 0)).toFixed(1), inBodyCm: +(S.pen || 0).toFixed(1) }; S.pen = 0; return r; },
    headY() { const K = this.kit(); return +K.head.getWorldPosition(J.model.position.clone()).y.toFixed(3); } };
});
const shot = async (tag, deg, dist, h, look, target = 'stage') => {
  await page.evaluate(([deg, dist, h, look, target]) => { const J = window.JAX, a = deg * Math.PI / 180;
    J.camHook = (cam, P) => { const c = target === 'stage' ? { x: 0, y: 0, z: 0 } : P.pos; cam.position.set(c.x + Math.sin(a) * dist, c.y + h, c.z + Math.cos(a) * dist); cam.lookAt(c.x, c.y + look, c.z); }; }, [deg, dist, h, look, target]);
  await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${hero}_${tag}.png` });
};
const ev = (f, a) => page.evaluate(f, a);
const rep = {};
// EVERY CLIP: armAuto's own measure (forearm + hand vs torso skin, signed, 3rd pct, 4 frames) on each of his clips as played (retargeted + his spread), no extra spread
if (process.env.CLIPS) rep.clips = await ev(() => { const J = window.JAX, rec = J._hc.rec(), keep = [J.ARMAUTO.clips, J.ARMAUTO.max], out = {}; J.ARMAUTO.max = 0;
  try { for (const [n, c] of Object.entries(rec.full || {})) { if (!c || !c.tracks.length) continue; J.ARMAUTO.clips = [c.name]; const r = J.armAuto(rec.scene, [c]); if (r) out[n] = r.cm; } }
  finally { J.ARMAUTO.clips = keep[0]; J.ARMAUTO.max = keep[1]; } return out; });
rep.title = await ev(() => { const J = window.JAX, h = J._hc, rec = h.rec(), def = J.dance().CHARS.find(c => J.RECS[c.id] === rec); return { headY: h.headY(), rowHeadY: def && def.headY, armAuto: rec.armAuto, orphans: rec.gltf ? rec.gltf.orphans : rec.orphans, clear: h.clear() }; });
await shot('title_front', 0, 3.3, 1.1, .9);
await ev(() => { window.JAX.camHook = null; window.JAX.play(); }); await page.waitForTimeout(1500); await page.waitForFunction(() => window.JAX.PLOAD.ms > 0 && !window.JAX.PLOAD.on && !(window.JAX.WARMUP && window.JAX.WARMUP.hold), null, { timeout: 300000 }); await page.waitForTimeout(3500); /* (1124) the play loader + READY-GO (1059 warm-up) have faded */
// pinned to the spawn spot (or SPOT=x,z) every frame, so the run / strafe clips play in place and the orbit camera never ends up behind a wall
await ev(() => { const P = window.JAX.player, at = P.pos.clone(); window.JAX._pin = at; window.JAX._spawn = at.clone(); window.JAX.LOOT.magnet = -1; window.JAX.LOOT.take = -1; /* no floor-gun pickups while he stands pinned */ const pin = () => { if (window.JAX._pin) { P.pos.x = window.JAX._pin.x; P.pos.z = window.JAX._pin.z; } if (window.JAX._aim) window.JAX.input.tpsAim = true; requestAnimationFrame(pin); }; pin(); /* _aim: held aim (the over-the-shoulder aim button), as a player aiming without firing */ });
const off = (process.env.SPOTD || '').split(',').map(Number); if (off.length === 2) await ev(([dx, dz]) => { const J = window.JAX; J._pin.set(J._spawn.x + dx, 0, J._spawn.z + dz); J.player.pos.copy(J._pin); }, off);
const spot = (process.env.SPOT || '').split(',').map(Number); if (spot.length === 2) await ev(([x, z]) => { const P = window.JAX.player; P.pos.set(x, 0, z); P.vel.set(0, 0, 0); window.JAX._pin.set(x, 0, z); }, spot); await page.waitForTimeout(600);
const pads = (lx, ly, rx, ry) => page.evaluate(([lx, ly, rx, ry]) => { const p = window.JAX.pads; p.L.x = lx; p.L.y = ly; p.R.x = rx; p.R.y = ry; }, [lx, ly, rx, ry]);
const frames = async (n, gap) => { const a = []; for (let i = 0; i < n; i++) { a.push(await ev(() => window.JAX._hc.clear())); await page.waitForTimeout(gap); } return { L: Math.min(...a.map(x => x.Left)), R: Math.min(...a.map(x => x.Right)), Lnear: Math.min(...a.map(x => x.LeftNear)), Rnear: Math.min(...a.map(x => x.RightNear)) }; };
// IDLE (the default gun put away: a melee / no-aim stand)
await pads(0, 0, 0, 0); await page.waitForTimeout(1500);
rep.gameHead = await ev(() => { const J = window.JAX; return { headAboveFeet: +(J._hc.headY() - J.player.pos.y).toFixed(3), modelScale: +J.model.getWorldScale(J.model.position.clone()).x.toFixed(3) }; });
rep.idle = await frames(5, 200); if (process.env.DIAG) rep.diag = await ev(() => window.JAX._hc.diag()); await shot('idle_front', 0, 3.4, 1.2, .9, 'player'); await shot('idle_side', 90, 3.4, 1.2, .9, 'player');
// RUN
await pads(0, -1, 0, 0); await page.waitForTimeout(1000);
rep.run = await frames(6, 110); await shot('run_side', 90, 4, 1.2, .9, 'player'); await shot('run_front', 0, 4, 1.2, .9, 'player');
rep.hairRun = await ev(() => window.JAX._hc.hair()); rep.heft = await ev(() => window.JAX.HEFT ? { k: +window.JAX.heftK().toFixed(2), heavySteps: window.JAX.HEFT.n } : null);
if (rep.hairRun) await shot('hair_run', 70, 1.6, 1.6, 1.45, 'player');
rep.sashRun = await ev(() => window.JAX._hc.sash()); if (rep.sashRun) { await shot('sash_run', 25, 2.2, .8, .6, 'player'); rep.sashRun2 = await ev(() => window.JAX._hc.sash()); }
// PISTOL hold, aiming
const W = await ev(() => window.JAX.WEAPONS);
await pads(0, 0, 0, 0); await ev(i => { window.JAX.swapTo(i); window.JAX._aim = true; }, W.indexOf('pistol')); await page.waitForTimeout(1200); await pads(0, 0, 0, -1); await page.waitForTimeout(1300);
rep.pistol = await frames(4, 150); if (process.env.DIAG) rep.diagPistol = await ev(() => window.JAX._hc.diag()); rep.pistolGun = await ev(() => { const J = window.JAX; let g = null; try { g = J.gunMountStat(); } catch (e) { g = String(e); } return { weapon: window.JAX.weaponNow(), gun: g, OHerr: J.OH && J.OH.err != null ? +(+J.OH.err).toFixed(2) : null }; });
await shot('pistol_front', 20, 3.2, 1.3, 1.0, 'player'); await shot('pistol_side', 90, 3.2, 1.3, 1.0, 'player'); for (const [tag, da] of [['pistol_hand', Math.PI / 2], ['pistol_hand2', -Math.PI / 2]]) { // the right hand from his two sides, square to the aim
  await ev(da => { const J = window.JAX, K = J._hc.kit(), h = K.sk.skeleton.bones.find(b => /RightHand$/.test(b.name)); J.camHook = cam => { const p = h.getWorldPosition(J.model.position.clone()), y = (J.player.yaw || 0) + da; const D = .5 * Math.max(1, (J._hc.rec().def.heft || 1)); cam.position.set(p.x + D * Math.sin(y), p.y + .12, p.z + D * Math.cos(y)); cam.lookAt(p); }; }, da);
  await page.waitForTimeout(350); await page.screenshot({ path: `${out}/${hero}_${tag}.png` }); }
// RIFLE hold, aiming
await pads(0, 0, 0, 0); await ev(i => { window.JAX.LOAD.mode = 'all'; window.JAX.LOAD.runOn = false; window.JAX.swapTo(i); }, W.indexOf('rifle')); await page.waitForTimeout(2200); await pads(0, 0, 0, -1); await page.waitForTimeout(1300);
rep.rifle = await frames(4, 150); if (process.env.DIAG) rep.diagRifle = await ev(() => window.JAX._hc.diag()); rep.rifleGun = await ev(() => { try { return { weapon: window.JAX.weaponNow(), gun: window.JAX.gunMountStat() }; } catch (e) { return String(e); } });
await shot('rifle_front', 20, 3.2, 1.3, 1.0, 'player'); await shot('rifle_side', 90, 3.2, 1.3, 1.0, 'player'); rep.rifleSideWeapon = await ev(() => window.JAX.weaponNow());
// RIFLE run
await ev(() => { window.JAX._aim = false; window.JAX.input.tpsAim = false; });
await pads(0, -1, 0, -1); await page.waitForTimeout(1000); rep.rifleRun = await frames(5, 120);
rep.hairEnd = await ev(() => window.JAX._hc.hair());
console.log(JSON.stringify(rep, null, 1));
await browser.close(); srv.kill();
