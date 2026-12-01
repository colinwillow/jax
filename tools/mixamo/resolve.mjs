// node tools/mixamo/resolve.mjs <download folder> out.json
// The browser saved every Mixamo file under MIXAMO's name ("Idle.fbx", "Idle (1).fbx", ...). The newest cyanide_manifest*.json lists them
// in download order (seq) with their key (gameName, gameName~id, sweep:id:params, _character). The n-th download of a name is the n-th
// of its copies: "X.fbx", "X (1).fbx", "X (2).fbx"... in the browser's numbering, which follows the order it saved them -- so the copies
// are sorted by that number (and by modification time where the folder held older copies). Writes { key: { path, ...record } }.
import fs from 'fs'; import path from 'path';
const [dir, out] = process.argv.slice(2);
const files = fs.readdirSync(dir);
const mans = files.filter(f => /^cyanide_manifest( \(\d+\))?\.json$/.test(f)).map(f => ({ f, m: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }));
if (!mans.length) { console.error('no cyanide_manifest*.json in ' + dir); process.exit(1); }
const M = mans.sort((a, b) => b.m.files.length - a.m.files.length || (b.m.updated || '').localeCompare(a.m.updated || ''))[0].m;
console.log('manifest:', M.files.length, 'files for', M.character && M.character.name);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const copies = {};   // Mixamo file name -> the files on disk that are copies of it, in browser order
const res = {}; let miss = 0;
for (const r of [...M.files].sort((a, b) => a.seq - b.seq)) {
  const base = r.file.replace(/\.fbx$/i, '');
  if (!copies[r.file]) { const re = new RegExp('^' + esc(base) + '(?: \\((\\d+)\\))?\\.fbx$', 'i');
    copies[r.file] = files.map(f => { const m = f.match(re); return m && { f, n: m[1] ? +m[1] : 0, t: fs.statSync(path.join(dir, f)).mtimeMs }; }).filter(Boolean)
      .sort((a, b) => a.n - b.n || a.t - b.t); copies[r.file].used = 0; }
  const c = copies[r.file]; const pick = c[c.length - (M.files.filter(x => x.file === r.file).length) + c.used] || null; c.used++;
  // (if the folder held OLDER copies of the same name, they are the lowest numbers: this run's are the last N)
  if (!pick) { miss++; console.log('  missing on disk:', r.key, '(' + r.file + ')'); continue; }
  res[r.key] = { ...r, path: path.join(dir, pick.f) };
}
fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log('resolved', Object.keys(res).length, 'files' + (miss ? ', ' + miss + ' MISSING' : ''));
