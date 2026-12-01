// node tools/mixamo/identify.mjs out.json game.glb[:clip,clip] ...      (needs ../retarget-anims cloned beside the jax checkout)
//   suffix '!m' compares the clip MIRRORED (left <-> right); game file '@name' renames its (single) clip; any file path works (served through /_f/). FBXLoader: THREE_EXAMPLES=<three/examples/jsm> (npm pack three@0.180.0)
// Matches every clip of the given game GLBs against every library motion BY DATA (identify.html) and writes the 6 best per clip.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const jax = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), top = path.dirname(jax);
const [outFile, ...gs] = process.argv.slice(2);
const lib = JSON.parse(fs.readFileSync(path.join(top, 'retarget-anims/library/files.json')));
const srv = spawn('python3', ['-m', 'http.server', '8766', '--bind', '127.0.0.1'], { cwd: top, stdio: 'ignore' }); await new Promise(r => setTimeout(r, 800));
try {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route('**/_f/**', r => { const f = decodeURIComponent(new URL(r.request().url()).pathname.slice(3)); r.fulfill({ path: f, contentType: /\.js$/.test(f) ? 'text/javascript' : 'application/octet-stream' }); });
  const ex = process.env.THREE_EXAMPLES || '';
  p.on('console', m => { const t = m.text(); if (/^(ZID|LIB)/.test(t)) console.log(t); }); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8766/' + path.basename(jax) + '/tools/mixamo/identify.html?fbx=' + encodeURIComponent(path.join(ex, 'loaders/FBXLoader.js'))); await p.waitForFunction(() => window.ready);
  const games = gs.map(g => { const [fo, name] = g.split('@'); const [f, only] = fo.split(':'); const mirror = /!m$/.test(name || '') || /!m$/.test(only || ''); return { url: '/_f' + path.resolve(f), name: name && name.replace(/!m$/, ''), mirror, only: only ? only.replace(/!m$/, '').split(',') : null }; });
  const res = await p.evaluate(a => window.run(a), { lib: lib.map(e => ({ stem: e.stem })), games });
  fs.writeFileSync(outFile, JSON.stringify(res, null, 1)); await b.close();
} finally { srv.kill(); }
