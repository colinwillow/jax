#!/bin/bash
# The syntax gate for the split game (build 177): join src/ parts in PARTS.txt order and parse them as ONE module -- a duplicate declaration
# across two parts, or a part cut mid-statement, fails here instead of blanking the page.
set -e; cd "$(dirname "$0")/.."
# (a syntax error used to print and still exit 0: `set -e` skips a failing command in an && list. It fails the gate now.)
# merge markers left in a shipped file = a blank page: stop here
if grep -nE '^(<<<<<<< |=======$|>>>>>>> )' "$(dirname "$0")/../index.html" "$(dirname "$0")"/../src/*.js "$(dirname "$0")/../src/PARTS.txt"; then echo 'CHECK: MERGE MARKERS'; exit 1; fi
for p in $(cat src/PARTS.txt); do cat "src/$p.js"; done | node --input-type=module --check || { echo "check FAIL: syntax (above)"; exit 1; }
echo "check ok ($(cat src/PARTS.txt | wc -l) parts)"
# (build 893) index.html's PARTS array must be src/PARTS.txt exactly (same parts, same order): on 891 a part was in PARTS.txt but not in index.html,
# so the phone never loaded it ("Can't find variable: SCOPE") while the join above still parsed.
node -e '
const fs = require("fs"), html = fs.readFileSync("index.html", "utf8"), m = html.match(/PARTS\s*=\s*\[([^\]]*)\]/);
if (!m) { console.error("check FAIL: no PARTS = [...] in index.html"); process.exit(1); }
const a = [...m[1].matchAll(/["\x27]([^"\x27]+)["\x27]/g)].map(x => x[1]), b = fs.readFileSync("src/PARTS.txt", "utf8").split(/\s+/).filter(Boolean);
if (a.join() !== b.join()) { const miss = b.filter(x => !a.includes(x)), extra = a.filter(x => !b.includes(x)), i = a.findIndex((x, k) => x !== b[k]);
  console.error("check FAIL: index.html PARTS != src/PARTS.txt" + (miss.length ? " | missing in index.html: " + miss : "") + (extra.length ? " | extra in index.html: " + extra : "") + (!miss.length && !extra.length ? " | order differs at #" + i + ": index.html " + a[i] + " vs PARTS.txt " + b[i] : "")); process.exit(1); }
console.log("parts match (" + a.length + ")");'
# the borrowed clips (tools/clipsonly.mjs) must be cut from today's cybergirl.glb
node -e 'const fs = require("fs"), p = "models/characters/cybergirl", f = fs.readFileSync(p + ".clips.glb"), g = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)));
if (g.asset.extras.from !== require("crypto").createHash("md5").update(fs.readFileSync(p + ".glb")).digest("hex")) { console.error("check FAIL: cybergirl.glb changed: node tools/clipsonly.mjs " + p + ".glb"); process.exit(1); }' || exit 1
# (2734) zap / laser / beam sounds belong to energy weapons only (Colin: a laser on her kick + slam)
node tools/sndcheck.mjs || exit 1
# (1577) `bash tools/check.sh --full`: + every sandbox booted headless to play, no page errors (tools/sbcheck.mjs, ~10 min) -- his BUILD 1417 manholes TDZ flood
# (1964) `bash tools/check.sh --boot`: the MAIN GAME booted headless to play, failing at the first page error (a top-level throw: 1960's TDZ typeof killed his boot
# while the syntax gate passed). ~1-3 min. Run it before pushing anything that runs code at module scope.
if [ "$1" = "--boot" ]; then node tools/sbcheck.mjs city; fi
if [ "$1" = "--full" ]; then node tools/sbcheck.mjs city,sewer,tunnel,arena; fi
# (2389) every sandbox must have a folder: each SANDBOXES q needs a row in SBF (src/10_update.js), naming a folder in SBFOLDERS.
node -e '
const s = require("fs").readFileSync("src/10_update.js", "utf8"), blk = (a, b) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const qs = [...blk("const SANDBOXES = [", "\n];").matchAll(/\{ q: \x27([^\x27]+)\x27/g)].map(m => m[1]);
const sbf = blk("const SBF = {", "\n};"), rows = Object.fromEntries([...sbf.matchAll(/\x27([^\x27]+)\x27: \[\x27([^\x27]+)\x27/g)].map(m => [m[1], m[2]]));
const folders = [...blk("const SBFOLDERS = [", "]];").matchAll(/\[\x27([^\x27]+)\x27, \x27/g)].map(m => m[1]);
const miss = qs.filter(q => !rows[q]), bad = Object.entries(rows).filter(([, f]) => !folders.includes(f)).map(([q, f]) => q + " -> " + f);
if (!qs.length || !folders.length) { console.error("check FAIL: could not read SANDBOXES / SBFOLDERS in src/10_update.js"); process.exit(1); }
if (miss.length || bad.length) { console.error("check FAIL: sandbox folders (SBF in src/10_update.js)" + (miss.length ? " | no folder: " + miss.join(", ") : "") + (bad.length ? " | unknown folder: " + bad.join(", ") : "")); process.exit(1); }
console.log("sandbox folders ok (" + qs.length + " in " + folders.length + " folders)");'
# (Dec 23) every sandbox decides: it floats alone (SBISO.list: no city is built under it) or it stands in the city (SBISO.city), src/00_core.js. In doubt: node tools/hidden.mjs <name>
node -e '
const fs = require("fs"), s = fs.readFileSync("src/10_update.js", "utf8"), c = fs.readFileSync("src/00_core.js", "utf8"), i = s.indexOf("const SANDBOXES = ["), j = c.indexOf("const SBISO = {");
const qs = [...new Set([...s.slice(i, s.indexOf("\n];", i)).matchAll(/\{ q: \x27([^\x27]+)\x27/g)].map(m => (/^(?:sb|zone)=([\w-]+)/.exec(m[1]) || [0, m[1]])[1]))];
const L = k => { const b = c.slice(j), a = b.search(new RegExp("\\b" + k + ": \\[")); return a < 0 ? [] : [...b.slice(a, b.indexOf("]", a)).matchAll(/\x27([^\x27]+)\x27/g)].map(m => m[1]); }, al = L("list"), ci = L("city");
if (!qs.length || !al.length || !ci.length) { console.error("check FAIL: could not read SANDBOXES / SBISO.list / SBISO.city"); process.exit(1); }
const none = qs.filter(q => !al.includes(q) && !ci.includes(q)), both = al.filter(q => ci.includes(q));
if (none.length || both.length) { console.error("check FAIL: SBISO in src/00_core.js" + (none.length ? " | floats (list) or stands in the city (city)? " + none.join(", ") : "") + (both.length ? " | in both: " + both.join(", ") : "")); process.exit(1); }
console.log("sandboxes decided (" + al.length + " alone, " + ci.length + " in the city)");'
# (2441) `bash tools/check.sh --progs`: the PROGRAM GATE -- the story city booted as his phone does (iPhone 13, LOW by phone default), FAILS when the shader
# programs at jack-in (the peak, before the 8 s stale drop, and 15 s after) exceed the LOW loader budget (10_update LDB.progs, 250). His 2440 died at 366.
# tools/progfeat_gate.json names every program's feature (who created it, who still uses it). ~3 min. Also in --full.
if [ "$1" = "--progs" ] || [ "$1" = "--full" ]; then node tools/progfeat.mjs gate --gate || { echo "check FAIL: shader programs over the LOW budget (above)"; exit 1; }; fi
# (2457) `bash tools/check.sh --sys`: the PER-SYSTEM GATE -- the fixed city route (tools/cityperf.mjs's), headless iPhone 13 LOW; FAILS when any system
# (her, city, hub, props, enemies, fx, debris, landing, sky, post, ui) or the TOTAL is over its CAP in tools/sysbudget.json (draws, tris, programs, texture
# MB, JS ms). Caps are the creep guard (measured + 15%, only ever lowered); the TARGETS (150 draws / 300k tris) are in the same file + docs/BUDGET.md. ~4 min.
if [ "$1" = "--sys" ] || [ "$1" = "--full" ]; then node tools/sysbudget.mjs gate --gate || { echo "check FAIL: a system is over its line (above; tools/sysbudget_gate.json)"; exit 1; }; fi
# `bash tools/check.sh --street`: the STREET GATE -- ?sb=street on LOW, 10 fixed views; FAILS at +3 MB of textures or +10 draws in a view against
# tools/streetgate.json. For everyone who puts something into the street, before the push. ~3 min. Also in --full. An agreed rise: tools/streetgate.mjs --save "why".
if [ "$1" = "--street" ] || [ "$1" = "--full" ]; then node tools/streetgate.mjs || { echo "check FAIL: ?sb=street got heavier (above)"; exit 1; }; fi
# (docs/CAR_BALANCE.md) every ride of the picker has its row of four values in src/12zzzzzz_carbalance.js, and what makes it quick (3 x SPEED + PICK-UP + TURNING, about its lap time) adds up like the others'. A warning, not a stop
node -e '
const fs = require("fs"), T = fs.readFileSync("src/12zzzzzz_carbalance.js", "utf8"), R = fs.readFileSync("src/15g_ridepick.js", "utf8"), t = T.slice(T.indexOf("const CBLT = {"), T.indexOf("const CBL = {")), c = R.slice(R.indexOf("const CYRN = {"), R.indexOf("const CYR = {"));
const row = Object.fromEntries([...t.matchAll(/(\w+): \[([\d., -]+)\]/g)].map(m => [m[1], m[2].split(",").map(Number)])), ids = [...c.matchAll(/(\w+): \[(?:\x27[^\x27]*\x27|"[^"]*"), /g)].map(m => m[1]).filter(k => k !== "lug" && k !== "none"), W = [], own = ["hovercraft", "egg"];
if (ids.length < 15) W.push("could not read CYRN");
for (const k of ids) { const v = row[k]; if (!v) { W.push(k + ": no row"); continue; } if (v.length !== 4 || v.some(x => !(x >= 0 && x <= 10))) W.push(k + ": four values, 0 to 10"); const s = 3 * v[0] + v[1] + v[2]; if (!own.includes(k) && (s < 26 || s > 32)) W.push(k + ": adds up to " + s + ", the others 26 to 32 (" + (s < 26 ? "nobody will pick it" : "everybody will pick it") + ")"); }
if (W.length) console.log("CHECK WARNING: car balance (docs/CAR_BALANCE.md, src/12zzzzzz_carbalance.js): " + W.join(" | ")); else console.log("car balance ok (" + ids.length + " rides)");'
