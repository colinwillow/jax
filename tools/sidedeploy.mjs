// tools/sidedeploy.mjs -- `node tools/sidedeploy.mjs 1412` publishes BUILD 1412 at https://cyanide-game.pages.dev/b/1412/ for bisecting on his phone
// without touching the live root (1450, Colin: "the crashes go back further than 1413"). The build's commit = the LAST commit at that build number
// (the parent of the next version bump in index.html, so code pushed after a bump without its own bump is included). Uses cfdeploy's CF_PREFIX + CF_SHA
// (own manifest per prefix: a re-run uploads only what changed). `--dry` prints the commit only.
import { execSync } from 'child_process';
const n = +(process.argv[2] || 0), dry = process.argv.includes('--dry');
if (!n) { console.error('usage: node tools/sidedeploy.mjs <build> [--dry]'); process.exit(1); }
const sh = c => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
sh('git fetch -q origin main');
const L = sh('git log --format=%H FETCH_HEAD -- index.html').split('\n'), V = c => { try { const m = sh(`git show ${c}:index.html`).match(/const V = 'v=(\d+)'/); return m ? +m[1] : 0; } catch (e) { return 0; } };
let i = -1; for (let k = 0; k < L.length; k++) { if (V(L[k]) === n) { i = k; break; } if (V(L[k]) < n - 50) break; }
if (i < 0) { console.error('sidedeploy: no commit with build', n); process.exit(1); }
const sha = i > 0 ? sh(`git rev-parse ${L[i - 1]}^`) : sh('git rev-parse FETCH_HEAD');
if (V(sha) !== n) { console.error('sidedeploy: picked', sha.slice(0, 7), 'but it is build', V(sha)); process.exit(1); }
console.log(`sidedeploy: build ${n} = ${sha.slice(0, 7)} (${sh(`git log -1 --format=%s ${sha}`).slice(0, 70)}) -> https://cyanide-game.pages.dev/b/${n}/`);
if (!dry) execSync('node tools/cfdeploy.mjs', { stdio: 'inherit', env: { ...process.env, CF_PREFIX: `b/${n}/`, CF_SHA: sha } });
