// tools/app_stage.mjs -- `node tools/app_stage.mjs`: copy the SHIPPED game into ios-app/www, the folder Capacitor bundles into the iOS app.
// WHY: the app must BUNDLE the game (App Store rule 4.2: not just a website), never load the live URL. The shipped set is exactly what
// tools/cfdeploy.mjs publishes: git-tracked files minus its SKIP (no tools/, server/, *.md, images/reference, dot / underscore paths) and minus
// ios-app/ itself. It copies the WORKING TREE's tracked files (in CI that is the checked-out commit).
// APP-ONLY extras, written into the staged copy (the web game is never edited): www/native.js + a <script> for it at the top of index.html's
// <head>. native.js runs only inside the app (window.Capacitor.isNativePlatform()) -- see the file's own header below.
import { execSync } from 'child_process';
import { mkdirSync, rmSync, copyFileSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'ios-app', 'www');
// keep in step with tools/cfdeploy.mjs's SKIP (+ ios-app/, which cfdeploy also skips)
const SKIP = p => /\.md$/i.test(p) || /^(tools|server|shots|images\/reference|ios-app)\//.test(p) || p.split('/').some(s => s.startsWith('.') || s.startsWith('_'));

const files = execSync('git ls-files -z', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(p => p && !SKIP(p));
rmSync(OUT, { recursive: true, force: true });
let bytes = 0, missing = 0;
for (const p of files) {
  const src = join(ROOT, p);
  if (!existsSync(src)) { missing++; continue; }        // deleted in the working tree but not yet committed
  const dst = join(OUT, p); mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst); bytes += readFileSync(src).length;
}

// ---- the app-only native touches (only ever run inside the iOS app)
writeFileSync(join(OUT, 'native.js'), `// native.js -- written by tools/app_stage.mjs into the APP build only (never on the web).
// Inside the iOS app (Capacitor): hides the status bar, hides the native splash once the page has painted, and gives the game's
// haptic() real taps: the game calls navigator.vibrate(ms) where it exists (09_combat.js), so a vibrate that drives the Taptic Engine is all
// it takes -- no game code changes.
(function () {
  var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins || {};
  try { P.StatusBar && P.StatusBar.hide(); } catch (e) {}
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // WebKit's own switch: sound with the silent switch on
  if (P.Haptics) navigator.vibrate = function (ms) {
    var d = Array.isArray(ms) ? ms[0] : ms; if (!d) return true;
    try { P.Haptics.impact({ style: d >= 40 ? 'HEAVY' : d >= 18 ? 'MEDIUM' : 'LIGHT' }); } catch (e) {}
    return true; };
  function hideSplash() { try { P.SplashScreen && P.SplashScreen.hide({ fadeOutDuration: 250 }); } catch (e) {} }
  if (document.readyState === 'complete') setTimeout(hideSplash, 50); else window.addEventListener('load', function () { setTimeout(hideSplash, 50); });
  setTimeout(hideSplash, 6000);   // never stuck behind the splash
})();
`);
const idxPath = join(OUT, 'index.html');
let idx = readFileSync(idxPath, 'utf8');
if (!/<meta charset="utf-8">/.test(idx)) throw new Error('app_stage: index.html has no <meta charset="utf-8"> to anchor native.js after');
idx = idx.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script src="native.js"></script>');
writeFileSync(idxPath, idx);

console.log(`app_stage: ${files.length - missing} files, ${(bytes / 1e6).toFixed(1)} MB -> ios-app/www${missing ? ` (${missing} tracked files missing on disk, skipped)` : ''}`);
