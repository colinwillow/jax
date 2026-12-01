// CYANIDE -- ONE-SHOT MIXAMO SET (tools/mixamo/mixamo_set.js; made by tools/mixamo/build_motions.py from cyanide_motions.json -- edit those, not this)
// Paste the WHOLE file into the browser console on https://www.mixamo.com while logged in, with the NEW character uploaded and selected
// (it must be the character shown in Mixamo's viewer = your "primary" character). A panel opens: pick a folder, press START.
// Every motion the game uses is exported ON THAT CHARACTER (FBX binary, 30 fps, no skin, in place where the game wants it, trimmed where the
// game's copy was trimmed) and saved as <gameName>.fbx, plus _character.fbx (the one skinned file). A motion whose id is not certain also
// fetches its look-alikes as <gameName>~<mixamo id>.fbx -- tools/mixamo/pack.py keeps the one that matches the game by pose. Progress lives in
// <folder>/_manifest.json: run it again on the same folder and it carries on where it stopped. One request at a time, gently.
(async () => {
const MOTIONS = /*MOTIONS*/[];
const API = 'https://www.mixamo.com/api/v1', RATE = { gapMs: 1500, pollMs: 2000, pollMax: 90, retries: 3 };
const token = localStorage.access_token;
if (!token) { alert('CYANIDE set: not logged in to Mixamo (no access_token). Log in, then paste again.'); return; }
const H = { Authorization: 'Bearer ' + token, 'X-Api-Key': 'mixamo2', 'X-Requested-With': 'XMLHttpRequest', 'Content-Type': 'application/json', Accept: 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(path, opt = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(path.startsWith('http') ? path : API + path, { ...opt, headers: H });
    if (r.ok) return r.json();
    if ((r.status === 429 || r.status >= 500) && i < RATE.retries) { log('  ...Mixamo said ' + r.status + ', waiting ' + (5 * (i + 1)) + ' s'); await sleep(5000 * (i + 1)); continue; }
    throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  }
}
// ---------------------------------------------------------------- the panel
document.getElementById('cyanide-set')?.remove();
const P = document.createElement('div'); P.id = 'cyanide-set';
P.style.cssText = 'position:fixed;z-index:999999;right:16px;top:16px;width:440px;max-height:86vh;display:flex;flex-direction:column;background:#0d1117;color:#e6edf3;font:13px/1.45 system-ui,sans-serif;border:1px solid #30363d;border-radius:10px;box-shadow:0 10px 40px #000a;padding:14px';
P.innerHTML = `<b style="font-size:15px">CYANIDE &middot; one-shot Mixamo set</b>
<div id="cs-char" style="margin:6px 0;color:#7ee787">checking your character...</div>
<ol style="margin:4px 0 8px 18px;padding:0;color:#9da7b3">
<li>The character in Mixamo's viewer must be the NEW one (upload it first, wait for the auto-rig to finish).</li>
<li>Pick an empty folder (or the same folder again to resume).</li>
<li>Press START and leave this tab open (about 3 s a motion). Chrome may ask once to allow file access.</li></ol>
<label style="color:#9da7b3">set <select id="cs-set" style="background:#161b22;color:#e6edf3;border:1px solid #30363d"><option value="hero">hero (CYANIDE)</option><option value="jax">jax / gillie extras</option></select></label>
<label style="color:#9da7b3;margin-left:10px"><input type="checkbox" id="cs-alts" checked> look-alikes for unsure ids</label>
<div style="margin:8px 0;display:flex;gap:8px"><button id="cs-go" style="flex:1;padding:8px;background:#238636;color:#fff;border:0;border-radius:6px;font-weight:600;cursor:pointer">CHOOSE FOLDER &amp; START</button>
<button id="cs-stop" style="padding:8px;background:#30363d;color:#fff;border:0;border-radius:6px;cursor:pointer">STOP</button><button id="cs-x" style="padding:8px;background:#30363d;color:#fff;border:0;border-radius:6px;cursor:pointer">&times;</button></div>
<div id="cs-bar" style="height:6px;background:#30363d;border-radius:3px"><div style="height:6px;width:0;background:#2f81f7;border-radius:3px"></div></div>
<pre id="cs-log" style="flex:1;overflow:auto;white-space:pre-wrap;margin:8px 0 0;font:11px/1.4 ui-monospace,monospace;color:#c9d1d9;max-height:50vh"></pre>`;
document.body.appendChild(P);
const $ = s => P.querySelector(s), logEl = $('#cs-log');
const log = s => { logEl.textContent += s + '\n'; logEl.scrollTop = 1e9; console.log('[cyanide-set] ' + s); };
const bar = f => { $('#cs-bar div').style.width = (100 * f).toFixed(1) + '%'; };
let stop = false; $('#cs-stop').onclick = () => { stop = true; log('stopping after this motion...'); }; $('#cs-x').onclick = () => { stop = true; P.remove(); };
// ---------------------------------------------------------------- the character
let char;
try { const c = await api('/characters/primary'); char = { id: c.primary_character_id, name: c.primary_character_name };
  $('#cs-char').textContent = 'character: ' + char.name + '  (' + char.id.slice(0, 8) + ')'; }
catch (e) { $('#cs-char').textContent = 'could not read your character: ' + e.message; $('#cs-char').style.color = '#ff7b72'; return; }
// ---------------------------------------------------------------- saving: a folder (File System Access), else plain downloads
let dir = null, manifest = null;
async function save(name, blob) {
  if (dir) { const fh = await dir.getFileHandle(name, { create: true }); const w = await fh.createWritable(); await w.write(blob); await w.close(); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function saveManifest() {
  manifest.updated = new Date().toISOString();
  try { localStorage.setItem('cyanide-set:' + char.id, JSON.stringify(manifest)); } catch (e) {}
  if (dir) await save('_manifest.json', new Blob([JSON.stringify(manifest, null, 1)], { type: 'application/json' }));
}
async function loadManifest() {
  let m = null;
  if (dir) try { m = JSON.parse(await (await (await dir.getFileHandle('_manifest.json')).getFile()).text()); } catch (e) {}
  if (!m) try { m = JSON.parse(localStorage.getItem('cyanide-set:' + char.id)); } catch (e) {}
  if (m && m.character && m.character.id !== char.id) { if (!confirm('This folder was made for "' + m.character.name + '", not "' + char.name + '". Start a NEW set here (the old manifest is replaced)?')) throw new Error('cancelled'); m = null; }
  return m || { tool: 'cyanide mixamo_set.js', character: char, format: 'fbx7 binary, 30 fps', files: {}, failed: {}, log: [] };
}
// ---------------------------------------------------------------- one motion
const details = {};
async function product(id) { return details[id] || (details[id] = await api('/products/' + id + '?similar=0&character_id=' + char.id)); }
const durOf = p => { const d = p && p.details || {}; return d.duration || (d.default_frame_length ? d.default_frame_length / 30 : null); };
async function search(name) {
  const r = await api('/products?page=1&limit=96&order=&type=Motion&query=' + encodeURIComponent(name));
  return (r.results || []).filter(x => (x.name || '').trim().toLowerCase() === name.toLowerCase() && x.type === 'Motion');
}
async function exportMotion(id, { inPlace, trim, skin }) {
  const p = await product(id), d = p.details || {}, g = JSON.parse(JSON.stringify(d.gms_hash || {}));
  if (!d.gms_hash) throw new Error('no gms_hash for ' + id + ' (is it a pack, not a motion?)');
  if ('inplace' in g || d.supports_inplace) g.inplace = !!(inPlace && d.supports_inplace);
  if (trim) g.trim = trim;
  g.params = Array.isArray(g.params) ? g.params.map(x => Array.isArray(x) ? x[1] : x).join(',') : (g.params || '');
  const body = { character_id: char.id, gms_hash: [g], preferences: { format: 'fbx7', skin: skin ? 'true' : 'false', fps: '30', reducekf: '0' }, product_name: p.name, type: 'Motion' };
  await api('/animations/export', { method: 'POST', body: JSON.stringify(body) });
  for (let i = 0; i < RATE.pollMax; i++) {
    await sleep(RATE.pollMs);
    const m = await api('/characters/' + char.id + '/monitor');
    if (m.status === 'completed' && m.job_result) { const r = await fetch(m.job_result); if (!r.ok) throw new Error('download ' + r.status); return { blob: await r.blob(), p, inplace: !!g.inplace }; }
    if (m.status === 'failed') throw new Error('export failed: ' + JSON.stringify(m.message || m).slice(0, 200));
  }
  throw new Error('export timed out');
}
async function fetchOne(file, id, e, extra = {}) {
  if (manifest.files[file]) return 'have';
  const t0 = Date.now(), r = await exportMotion(id, { inPlace: e.inPlace, trim: e.trim, skin: !!extra.skin });
  await save(file, r.blob);
  manifest.files[file] = { gameName: e.gameName, id, mixamoName: r.p.name, duration: durOf(r.p), inPlace: r.inplace, trim: e.trim || null, skin: !!extra.skin, alt: !!extra.alt, confidence: e.confidence, bytes: r.blob.size, at: new Date().toISOString() };
  delete manifest.failed[file]; await saveManifest();
  log('  saved ' + file + '  (' + (r.blob.size / 1024).toFixed(0) + ' KB, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  await sleep(RATE.gapMs); return 'new';
}
// ---------------------------------------------------------------- the run
$('#cs-go').onclick = async () => {
  $('#cs-go').disabled = true; stop = false;
  try {
    if (window.showDirectoryPicker) { dir = await window.showDirectoryPicker({ id: 'cyanide-mixamo', mode: 'readwrite' }); log('folder: ' + dir.name); }
    else log('this browser cannot write to a folder: files go to Downloads (allow "multiple downloads" when asked)');
    manifest = await loadManifest(); manifest.character = char;
    const set = $('#cs-set').value, wantAlts = $('#cs-alts').checked;
    const list = MOTIONS.filter(e => e.set === set && (e.id || e.search));
    log('set "' + set + '": ' + list.length + ' motions on ' + char.name + (Object.keys(manifest.files).length ? ' -- resuming, ' + Object.keys(manifest.files).length + ' files already here' : ''));
    // the one SKINNED file: the character itself, fitted (on the first motion of the set)
    if (set === 'hero' && !manifest.files['_character.fbx'] && list[0]) { log('_character.fbx (skinned, ' + list[0].mixamoName + ')'); try { await fetchOne('_character.fbx', list[0].id, list[0], { skin: true }); } catch (x) { log('  FAILED: ' + x.message); manifest.failed['_character.fbx'] = x.message; await saveManifest(); } }
    let n = 0;
    for (const e of list) {
      if (stop) break; bar(n++ / list.length);
      const file = e.gameName + '.fbx';
      log(e.gameName + '  <-  ' + e.mixamoName + (e.trim ? '  trim ' + e.trim.join('-') + '%' : '') + (e.inPlace ? '  in place' : '') + (e.confidence !== 'sure' ? '  [' + e.confidence + ']' : ''));
      try {
        // check the id: is it the motion we think (name + length)? if not, or if it was never sure, find its same-named look-alikes
        let ids = [], main = e.id;
        if (main) { const p = await product(main), d = durOf(p);
          const nameOk = (p.name || '').trim().toLowerCase() === e.mixamoName.toLowerCase(), durOk = !d || !e.libDuration || Math.abs(d - e.libDuration) <= .1 * e.libDuration + .1;
          if (!nameOk || !durOk) { log('  ! id ' + main.slice(0, 8) + ' is "' + p.name + '" ' + (d ? d.toFixed(2) + ' s' : '') + ' -- expected "' + e.mixamoName + '" ' + e.libDuration + ' s: searching'); manifest.log.push({ gameName: e.gameName, warn: 'id mismatch', got: p.name, dur: d }); main = null; } }
        if (!main || (!e.idSure && wantAlts) || e.search) {
          const want = e.libDuration || e.gameDuration, found = await search(e.search || e.mixamoName);
          for (const x of found) { if (x.id === main) continue; const d = durOf(await product(x.id)); if (!d) continue;
            const ok = e.search ? d >= .9 * e.gameDuration && d <= 4 * e.gameDuration + 1 : Math.abs(d - want) <= .15 * want + .05; if (ok) ids.push([x.id, d]); }
          ids.sort((a, b) => Math.abs(a[1] - want) - Math.abs(b[1] - want)); ids = ids.slice(0, 8);
          log('  ' + found.length + ' Mixamo motions named "' + (e.search || e.mixamoName) + '", ' + ids.length + ' look-alike(s) of the right length');
          if (!main && ids.length) main = ids.shift()[0];
        }
        if (!main) throw new Error('no motion found');
        await fetchOne(file, main, e);
        for (const [id] of ids) { if (stop) break; await fetchOne(e.gameName + '~' + id + '.fbx', id, e, { alt: true }); }
      } catch (x) { log('  FAILED: ' + x.message); manifest.failed[file] = x.message; await saveManifest(); await sleep(RATE.gapMs * 2); }
    }
    bar(1); const f = Object.keys(manifest.failed).length;
    if (!dir) await save('_manifest.json', new Blob([JSON.stringify(manifest, null, 1)], { type: 'application/json' })); // (download mode: the manifest goes along; resume reads localStorage)
    log(stop ? 'STOPPED -- run again on the same folder to carry on.' : 'DONE: ' + Object.keys(manifest.files).length + ' files' + (f ? ', ' + f + ' FAILED (run again to retry them): ' + Object.keys(manifest.failed).join(', ') : '') + '.\nNext: python3 tools/mixamo/pack.py <this folder> <hero id>  (see tools/mixamo/README.md)');
  } catch (x) { log('stopped: ' + x.message); }
  $('#cs-go').disabled = false;
};
log('ready: ' + MOTIONS.filter(e => e.set === 'hero' && (e.id || e.search)).length + ' hero motions (+ look-alikes). Check the character name above.');
})();
