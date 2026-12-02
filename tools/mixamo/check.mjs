// node tools/mixamo/check.mjs models/<id>.glb models/<id>_poses.glb outdir
// After pack.sh: (1) every clip of the new hero against the original CYANIDE's of the same name, by pose (what moved); (2) the arms vs the
// torso through the stance + locomotion clips, beside the current suit (cybergirl2) for comparison; (3) grip renders front + side in his
// pistol and rifle stances (her OWN baked poses, the real gun GLBs on weapon_root_right as 09_combat hangs them).
import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const jax = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), top = path.dirname(jax);
const [hero, poses, outDir] = process.argv.slice(2).map(f => path.resolve(f)); fs.mkdirSync(outDir, { recursive: true });
const M = JSON.parse(fs.readFileSync(path.join(jax, 'tools/mixamo/cyanide_motions.json'), 'utf8')).filter(e => e.set === 'hero').map(e => e.gameName);
const ARMS = ['idle', 'calm', 'idle2', 'p_idle', 'p_run', 'p_runb', 'p_strl', 'p_strr', 'run_f', 'run_l', 'run_r', 'run_b', 'walk', 'jog', 'legs_f', 'throw', 'swap', 'katana_idle'];
const srv = spawn('python3', ['-m', 'http.server', '8769', '--bind', '127.0.0.1'], { cwd: top, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
const f_ = f => '/_f' + f;
try {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1200, height: 600 } });
  await p.route('**/_f/**', r => { const f = decodeURIComponent(new URL(r.request().url()).pathname.slice(3)); r.fulfill({ path: f, contentType: 'application/octet-stream' }); });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8769/' + path.basename(jax) + '/tools/mixamo/identify.html'); await p.waitForFunction(() => window.ready);
  // (1) by pose, against the original
  const ref = path.join(jax, 'models/characters/cybergirl.glb');
  const r1 = await p.evaluate(j => window.pick(j), M.map(g => ({ game: g, ref: { url: f_(ref), clip: g }, cands: [{ key: g, url: f_(hero), clip: g }] })));
  const bad = r1.filter(r => !r.best || r.best.err > 20);
  console.log('(1) clips vs the original CYANIDE, pose error (deg-ish; a Mixamo fit to another body runs ~8-15):');
  console.log('    ' + r1.map(r => r.game + ' ' + (r.best ? r.best.err : 'MISSING')).join(', '));
  if (bad.length) console.log('    LOOK AT: ' + bad.map(r => r.game + ' ' + (r.best ? r.best.err : 'missing')).join(', '));
  // (1b) root motion as the game sees it (after its stripRootXZ): nothing may carry her across the floor
  const rtN = await p.evaluate(u => window.rootTravel(u), f_(hero)), rtO = await p.evaluate(u => window.rootTravel(u), f_(ref));
  const moving = Object.entries(rtN).filter(([k, v]) => v.travel > .3);
  console.log('(1b) hips travel over the ground AFTER the game strips root motion (m; the original in brackets): ' + (moving.length ? 'MOVES: ' + moving.map(([k, v]) => k + ' ' + v.travel + ' (' + (rtO[k] ? rtO[k].travel : '-') + ')').join(', ') : 'none over 0.3 m -- OK'));
  const flat = Object.entries(rtN).filter(([k, v]) => rtO[k] && rtO[k].hop > .15 && v.hop < rtO[k].hop * .5);
  if (flat.length) console.log('     LOST THE HOP / DIP: ' + flat.map(([k, v]) => k + ' ' + v.hop + ' (orig ' + rtO[k].hop + ')').join(', '));
  // (2) the arms
  const cN = await p.evaluate(([u, c]) => window.clearance(u, c), [f_(hero), ARMS]);
  const cO = await p.evaluate(([u, c]) => window.clearance(u, c), [f_(path.join(jax, 'models/characters/cybergirl2.glb')), ARMS]);
  console.log('(2) arms vs torso: min clearance cm (frames inside %)  NEW | current suit       (arm radius new ' + cN.armRadiusCm.R + ' cm, suit ' + cO.armRadiusCm.R + ')');
  for (const c of ARMS) { const a = cN.clips[c], o = cO.clips[c]; if (!a) continue;
    console.log('    ' + c.padEnd(12) + String(a.minCm).padStart(6) + ' (' + a.insidePct + '%)' + (a.insidePct > 10 ? ' <-- ' + a.worst.side + ' arm at ' + a.worst.t + ' s' : '').padEnd(24) + ' | ' + (o ? o.minCm + ' (' + o.insidePct + '%)' : '-')); }
  fs.writeFileSync(path.join(outDir, 'check.json'), JSON.stringify({ poses: r1, arms: { new: cN, suit: cO } }, null, 1));
  // (3) grip renders in her own stance poses
  await p.goto('http://127.0.0.1:8769/' + path.basename(jax) + '/tools/mixamo/grip.html'); await p.waitForFunction(() => window.ready);
  for (const [pose, gun] of [['pose_pistol', 'pistol'], ['pose_rifle', 'rifle'], ['pose_rpg', 'rpg']]) {
    const url = await p.evaluate(a => window.run(a), { ref: '../../models/characters/cybergirl.glb', poses: '../../models/characters/cybergirl_poses.glb', pose, gun,
      chars: [{ file: '../../models/characters/cybergirl.glb' }, { file: f_(hero), own: f_(poses) }] });
    fs.writeFileSync(path.join(outDir, 'grip_' + gun + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('(3) grip renders:', outDir + '/grip_{pistol,rifle,rpg}.png (left: the original CYANIDE, right: the new hero in her own baked pose)');
  await b.close();
} finally { srv.kill(); }
