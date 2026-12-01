// node tools/mixamo/pick.mjs resolved.json clipsdir ref.glb out.json
// For every game clip with downloads: compare each candidate (clipsdir/<safe key>.glb, made by fbx2clip.py) against the game's current
// clip of that name in ref.glb, by pose (identify.html), and keep the best one + its window. Names never decide.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const jax = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), top = path.dirname(jax);
const [resFile, clipsDir, ref, outFile] = process.argv.slice(2);
const R = JSON.parse(fs.readFileSync(resFile, 'utf8'));
export const safe = k => k.replace(/[^A-Za-z0-9_.=,-]+/g, '_');
const games = {};
for (const [key, r] of Object.entries(R)) { if (r.skin) continue; for (const g of r.for || [r.gameName]) (games[g] = games[g] || []).push({ key, url: '/_f' + path.resolve(clipsDir, safe(key) + '.glb') }); }
const jobs = Object.entries(games).map(([game, cands]) => ({ game, ref: { url: '/_f' + path.resolve(ref), clip: game }, cands }));
const srv = spawn('python3', ['-m', 'http.server', '8768', '--bind', '127.0.0.1'], { cwd: top, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
try {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route('**/_f/**', r => { const f = decodeURIComponent(new URL(r.request().url()).pathname.slice(3)); r.fulfill({ path: f, contentType: 'application/octet-stream' }); });
  p.on('console', m => { if (/^ZID/.test(m.text())) console.log(m.text().slice(4)); }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8768/' + path.basename(jax) + '/tools/mixamo/identify.html'); await p.waitForFunction(() => window.ready);
  const res = await p.evaluate(j => window.pick(j), jobs);
  fs.writeFileSync(outFile, JSON.stringify(Object.fromEntries(res.map(r => [r.game, r])), null, 1)); await b.close();
} finally { srv.kill(); }
