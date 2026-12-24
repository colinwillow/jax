// tools/cfdeploy.mjs -- `node tools/cfdeploy.mjs`: publish origin/main to Cloudflare R2 (Dec 1 2026; ported from KORAJIN's).
// WHY: GitHub Pages allows ~10 builds an hour; CYANIDE's workers push far more. R2 has no build step and no limit. This uploads only the files
// whose git blob changed since the last deploy (a manifest in the bucket), deletes removed ones, and uploads index.html LAST, so the moment the
// live page changes every file it needs is there. It deploys ORIGIN/MAIN (fetched), never your working tree; safe from many sessions at once.
// Site: https://cyanide-game.pages.dev/ (the cf-pages branch: a Pages Function reading this bucket) -- raw: https://pub-9582693077174c449e85840dbbdc6d85.r2.dev/index.html
// The Cloudflare credential is injected by the session proxy (this environment's network secret for api.cloudflare.com): no key lives here.
// Uses curl, not fetch (node's fetch ignores the proxy). GitHub Pages keeps working as a fallback.
import { execSync, exec } from 'child_process';
import { writeFileSync, mkdtempSync, unlinkSync } from 'fs';
import { gzipSync } from 'zlib';
import { tmpdir } from 'os';
import { join } from 'path';
import { leanJS, isCode as codeFile, stampList, stampPage, codePage } from './leancode.mjs';
const ACCT = '4e7cb4e14c712eaf3083f8de4bb671cc', BUCKET = 'cyanide-site';
const API = `https://api.cloudflare.com/client/v4/accounts/${ACCT}/r2/buckets/${BUCKET}/objects/`;
// CF_PREFIX=old/ (+ CF_SHA=<commit>): publish that commit UNDER a sub-path (https://cyanide-game.pages.dev/old/) with its own manifest, never touching the live
// root -- for A/B against an older build (1446: the pre-perf 1412). The game builds every URL from its own page, so a sub-path works.
const PREFIX = (process.env.CF_PREFIX || '').replace(/^\/+/, '').replace(/([^/])$/, '$1/');
const STATE = PREFIX ? '_deploy/manifest_' + PREFIX.replace(/\W/g, '_') + '.json' : '_deploy/manifest.json';
const sh = (c, o = {}) => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], ...o });
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', ktx2: 'image/ktx2', hdr: 'application/octet-stream', glb: 'model/gltf-binary',
  gltf: 'model/gltf+json', bin: 'application/octet-stream', wasm: 'application/wasm', mp3: 'audio/mpeg', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav',
  mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', exr: 'application/octet-stream' };
const GZ = /\.(html|js|mjs|css|json|webmanifest|txt|svg|gltf|glb|bin|wasm|hdr)$/i;
const FRESH = /\.(html|js|mjs|css|json|webmanifest)$/i;     // the page + code revalidate every load; assets are cache-busted by ?v= in their URLs
// NOT shipped: docs, tools, screenshots, reference art, exports for other programs (exports/), the iOS app shell (ios-app/, see docs/IOS_APP.md), dot / underscore paths
// (tools/app_stage.mjs mirrors this SKIP for the app's bundled copy: keep the two in step)
const SKIP = p => /\.md$/i.test(p) || /^(tools|server|shots|images\/reference|ios-app|exports)\//.test(p) || p.split('/').some(s => s.startsWith('.') || s.startsWith('_'));
// Auth: in Claude cloud sessions the network proxy adds the Cloudflare credential itself, so nothing is set here.
// Anywhere else (your own computer, Codex, CI): set CF_API_TOKEN (or CLOUDFLARE_API_TOKEN) to an R2 Edit token for this account.
// It goes to curl through a private header file, never on the command line or in the repo.
const TOKEN = (process.env.CF_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || '').trim();
let AUTH = '';
if (TOKEN) { const f = join(tmpdir(), 'cfdeploy_auth_' + process.pid); writeFileSync(f, 'Authorization: Bearer ' + TOKEN + '\n', { mode: 0o600 });
  process.on('exit', () => { try { unlinkSync(f); } catch (e) {} }); AUTH = ` -H @'${f}'`; }
const curlJ = cmd => { try { return JSON.parse(sh(cmd)); } catch (e) { return null; } };
const put = (key, file, headers) => new Promise((res, rej) => {
  const h = Object.entries(headers).map(([k, v]) => `-H '${k}: ${v}'`).join(' ');
  const go = n => exec(`curl -sS --max-time 600 -X PUT${AUTH} ${h} --data-binary @'${file}' '${API}${encodeURIComponent(key)}'`, { maxBuffer: 1 << 24 }, (e, out) => {
    if (!e && /"success":\s*true/.test(out)) return res();
    if (n < 4) return setTimeout(() => go(n + 1), 2000 * 2 ** n);
    rej(new Error(key + ': ' + (out || (e && e.message) || '').slice(0, 300))); });
  go(0); });
const del = key => new Promise(res => exec(`curl -sS --max-time 60 -X DELETE${AUTH} '${API}${encodeURIComponent(key)}'`, () => res()));

sh('git fetch -q origin main');
const REF = (process.env.CF_SHA || '').trim() || 'FETCH_HEAD';
const head = sh(`git rev-parse ${REF}`).trim();
const build = +((sh(`git show ${REF}:src/00_core.js`).match(/const BUILD = (\d+)/) || [])[1] || 0);
const tree = sh(`git ls-tree -r --full-tree ${REF}`).trim().split('\n').map(l => { const [meta, path] = l.split('\t'); const [, type, sha] = meta.split(' '); return { type, sha, path }; })
  .filter(f => f.type === 'blob' && !SKIP(f.path));
// the manifest: a transient error must not read as "nothing live" (that re-uploads everything) -- only a 404 does
let old = null;
for (let i = 0; i < 4 && old === null; i++) { const raw = (() => { try { return sh(`curl -sS --max-time 30${AUTH} -w '\\n%{http_code}' '${API}${encodeURIComponent(STATE)}'`); } catch (e) { return ''; } })();
  const code = raw.slice(raw.lastIndexOf('\n') + 1), body = raw.slice(0, raw.lastIndexOf('\n'));
  if (code === '200') { try { old = JSON.parse(body); } catch (e) {} } else if (code === '404') old = { files: {}, build: 0 }; }
if (old === null) { console.error('cfdeploy: could not read the live manifest -- aborting (nothing changed)'); process.exit(1); }
if (!PREFIX && old.build > build) { console.log(`cfdeploy: live is build ${old.build}, this is ${build} -- older, skipping`); process.exit(0); }
/* LEAN CODE (tools/leancode.mjs, docs/SPEED.md): the game's code ships without its comments (same lines, same tokens, proven per file; a file that can't be proven ships as it is). CF_LEAN=0: ship the source. CF_TIGHT=0: without comments but with its spaces (lean1).
   The mark after the sha makes a change of this rule re-upload the code once. */
const LEAN = process.env.CF_LEAN !== '0', isCode = p => LEAN && codeFile(p), sig = f => f.sha + (isCode(f.path) ? (process.env.CF_TIGHT !== '0' ? ':lean2' : ':lean1') : '');
/* ASSET STAMPS (index.html STAMP): assets.json = every picture / model / sound with a stamp of its content, so a new build downloads only what changed. CF_STAMPS=0: off (every asset again, each build) */
const stamps = process.env.CF_STAMPS !== '0' ? stampList(tree) : {};
const want = Object.fromEntries(tree.map(f => [f.path, sig(f)]));
const changed = tree.filter(f => old.files[f.path] !== sig(f)), gone = Object.keys(old.files).filter(p => !(p in want));
const tmp = mkdtempSync(join(tmpdir(), 'cfd-'));
const send = async f => { const ext = (f.path.split('.').pop() || '').toLowerCase(), raw = execSync(`git cat-file blob ${f.sha}`, { maxBuffer: 1 << 28 }), L = isCode(f.path) ? leanJS(raw.toString('utf8')) : null; if (L && L.why) console.log('  not leaned: ' + f.path + ' (' + L.why + ')');
  let body = L ? Buffer.from(L.code) : raw; if (f.path === 'index.html' && Object.keys(stamps).length) { const t = body.toString('utf8'), u = stampPage(t, head.slice(0, 12)); if (u === t) console.log('  index.html: no STAMPS line, assets go by build number'); body = Buffer.from(u); }
  if (f.path === 'index.html' && process.env.CF_CODEST !== '0') { const by = new Map(tree.map(q => [q.path, q])), t = body.toString('utf8'), u = codePage(t, p => { const s = sh(`git cat-file blob ${by.get(p).sha}`); return isCode(p) ? leanJS(s).code : s; }); if (u === t) console.log('  index.html: no code stamps, every part is asked for again'); body = Buffer.from(u); }
  const hd = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': FRESH.test(f.path) ? 'no-cache' : 'public, max-age=31536000' };
  let data = body; if (GZ.test(f.path)) { data = gzipSync(body, { level: 9 }); hd['Content-Encoding'] = 'gzip'; }
  const file = join(tmp, f.sha); writeFileSync(file, data); await put(PREFIX + f.path, file, hd); };
const rest = changed.filter(f => f.path !== 'index.html'), idx = changed.length || gone.length || old.head !== head ? tree.find(f => f.path === 'index.html') : null;   /* always with any change: it names this deploy's stamp list */
console.log(`cfdeploy: build ${build} (${head.slice(0, 7)}) -- ${changed.length} changed, ${gone.length} removed, ${tree.length} shipped`);
let done = 0; const N = 8, failed = [];
await Promise.all(Array.from({ length: N }, async (_, w) => { for (let i = w; i < rest.length; i += N) { try { await send(rest[i]); } catch (e) { failed.push(rest[i]); } if (++done % 25 === 0) console.log(`  ${done}/${rest.length}`); } }));
/* (1446) a file that failed its 5 tries goes again at the end, one at a time; still failing = abort before the page / manifest (nothing half-live) */
for (const f of failed) { try { await send(f); } catch (e) { console.error('cfdeploy: upload failed twice:', f.path, '-- aborting (the page and manifest were NOT updated)'); process.exit(1); } }
if (idx && Object.keys(stamps).length) { const sf = join(tmp, 'assets.json.gz'); writeFileSync(sf, gzipSync(JSON.stringify(stamps), { level: 9 })); await put(PREFIX + 'assets.json', sf, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', 'Content-Encoding': 'gzip' }); }   /* before the page that names it */
if (idx) await send(idx);     // the page LAST
/* (1611) version.json: the build this deploy made live, written from the deployed commit itself (never a file a worker must remember to commit) -- the
   game's perf panel shows 'RELOAD: live N' when it is newer than the running page, and a home-screen app back on the title reloads itself */
{ const vf = join(tmp, 'version.json'); writeFileSync(vf, JSON.stringify({ build, head: head.slice(0, 7), at: new Date().toISOString() })); await put(PREFIX + 'version.json', vf, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache, no-store' }); }
for (const p of gone) await del(PREFIX + p);
const man = join(tmp, 'manifest.json'); writeFileSync(man, JSON.stringify({ build, head, files: want, at: new Date().toISOString() }));
await put(STATE, man, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
console.log(`cfdeploy: ${PREFIX ? 'SIDE' : 'LIVE'} build ${build} -> https://cyanide-game.pages.dev/${PREFIX}  (raw: https://pub-9582693077174c449e85840dbbdc6d85.r2.dev/index.html)`);
