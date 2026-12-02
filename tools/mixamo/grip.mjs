// node tools/mixamo/grip.mjs out.png <pose_pistol|pose_rifle|pose_rpg> <pistol|rifle|rpg> 'file.glb[|q0,q1,q2,q3|p0,p1,p2]' ...
// Renders grip.html: columns = characters (the first is the reference the guns were authored on), rows = front / side, close on the right hand.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const jax = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [out, pose, gun, ...cs] = process.argv.slice(2);
const srv = spawn('python3', ['-m', 'http.server', '8767', '--bind', '127.0.0.1'], { cwd: jax, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
try {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 1200, height: 600 } });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
  await p.goto('http://127.0.0.1:8767/tools/mixamo/grip.html'); await p.waitForFunction(() => window.ready);
  const chars = cs.map(s => { const [f, q, pp] = s.split('|'); return { file: '../../' + f, wFix: q ? { q: q.split(',').map(Number), p: pp.split(',').map(Number) } : null }; });
  const url = await p.evaluate(a => window.run(a), { ref: '../../models/characters/cybergirl.glb', poses: '../../models/characters/cybergirl_poses.glb', chars, pose, gun });
  fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log('wrote', out); await b.close();
} finally { srv.kill(); }
