// THE TRACK ASSETS ALONE: node tools/taview.mjs <outdir> <shots.json | asset,...> -- each asset near, close up + near / far side by side, in tools/taview.html
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const port = 9700 + Math.floor(Math.random() * 90), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 700));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 720 } });
p.on('pageerror', e => console.log('pageerror:', e.message)); p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) console.log(m.text().slice(0, 600)); });
await p.goto(`http://localhost:${port}/tools/taview.html`); await p.waitForFunction(() => window.TVready, null, { timeout: 60000 }).catch(e => console.log(e.message));
const arg = process.argv[3] || 'maple', shots = arg.endsWith('.json') ? JSON.parse(fs.readFileSync(arg)) : arg.split(',').flatMap(a => [{ n: a, list: [[a, 0, 0, 0]], pos: [1, 5.5, 13], look: [0, 3, 0] }, { n: a + '_lod', list: [[a, 0, -5, 0], [a, 1, 5, 0]], pos: [0, 9, 24], look: [0, 3, 0] }]);
for (const s of shots) { console.log(s.n, await p.evaluate(s => window.show(s.list, s.pos, s.look, s.fov), s)); await p.screenshot({ path: path.join(out, s.n + '.png') }); }
if (process.env.ATLAS) { const u = await p.evaluate(() => TV.taAtlasTex().userData.cv.toDataURL()); fs.writeFileSync(path.join(out, 'atlas.png'), Buffer.from(u.split(',')[1], 'base64')); }
await b.close(); srv.kill();
