// CYANIDE -- ONE-SHOT MIXAMO SET (tools/mixamo/mixamo_set.js; made by tools/mixamo/build_motions.py from cyanide_motions.json -- edit those, not this)
// Paste the WHOLE file into the browser console on https://www.mixamo.com while logged in, with the NEW character uploaded and selected
// (it must be the character shown in Mixamo's viewer = your "primary" character). A panel opens: pick a folder, press START.
// Every motion the game uses is exported ON THAT CHARACTER (FBX binary, 30 fps, no skin, in place where the game wants it, trimmed where the
// game's copy was trimmed) and saved as <gameName>.fbx, plus _character.fbx (the one skinned file). A motion whose id is not certain also
// fetches its look-alikes as <gameName>~<mixamo id>.fbx -- tools/mixamo/pack.py keeps the one that matches the game by pose. Progress lives in
// <folder>/_manifest.json: run it again on the same folder and it carries on where it stopped. One request at a time, gently.
(async () => {
const MOTIONS = [{"id":"c9cea19a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle Aiming","gameName":"idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.1,"gameDuration":2.1,"confidence":"sure"},
 {"id":"c9ccf750-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle","gameName":"calm","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":10.0,"gameDuration":10,"confidence":"sure"},
 {"id":"c9c79c65-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle","gameName":"idle2","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":16.6333,"gameDuration":17,"confidence":"sure"},
 {"id":"c9c987f5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Walking","gameName":"walk","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.9667,"gameDuration":0.967,"confidence":"sure"},
 {"id":"c9c6cb0d-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running","gameName":"jog","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.6333,"gameDuration":0.633,"confidence":"sure"},
 {"id":"c9ce7bbc-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Fast Run","gameName":"legs_f","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5333,"gameDuration":0.533,"confidence":"sure"},
 {"id":"c9ccc765-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Backward","gameName":"legs_b","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.6333,"gameDuration":0.633,"confidence":"sure"},
 {"id":"c9c97b90-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Left Strafe","gameName":"legs_l","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.6667,"gameDuration":0.667,"confidence":"sure"},
 {"id":"c9c97c58-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Right Strafe","gameName":"legs_r","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.6667,"gameDuration":0.667,"confidence":"likely"},
 {"id":"c9ce8798-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward","gameName":"run_f","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8e76-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward Left","gameName":"run_fl","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8c37-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Left","gameName":"run_l","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8f34-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward Left","gameName":"run_bl","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.542,"confidence":"sure"},
 {"id":"c9ce8b7b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward","gameName":"run_b","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8ffa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward Right","gameName":"run_br","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8cf6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Right","gameName":"run_r","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8db2-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward Right","gameName":"run_fr","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9cdb599-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Idle","gameName":"p_idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":1.3333,"gameDuration":1.375,"confidence":"sure"},
 {"id":"c9cdb75a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Run","gameName":"p_run","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5,"gameDuration":0.542,"confidence":"sure"},
 {"id":"c9cdb9ae-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Run Backward","gameName":"p_runb","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.5333,"gameDuration":0.533,"confidence":"sure"},
 {"id":"c9cdbb48-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Strafe","gameName":"p_strl","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.5667,"gameDuration":0.567,"confidence":"sure"},
 {"id":"c9cdbc0b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Strafe","gameName":"p_strr","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":0.6,"gameDuration":0.6,"confidence":"sure"},
 {"id":"c9c93484-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Rifle Jump","gameName":"jump","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.6,"gameDuration":0.625,"confidence":"sure"},
 {"id":"c9c991b1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Falling Idle","gameName":"fall","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.7,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9c9e994-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Forward Flip","gameName":"flip","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":1.1,"gameDuration":1.125,"confidence":"sure"},
 {"id":"c9ceb621-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Fall A Land To Standing Idle 01","gameName":"land","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":0.7,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9cbf0c0-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Sprinting Forward Roll","gameName":"roll","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":1.1667,"gameDuration":1.167,"confidence":"sure"},
 {"id":"c9ca55d5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Slide","gameName":"slide","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":1.5333,"gameDuration":1.533,"confidence":"sure"},
 {"id":"c9c6d01a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Floating","gameName":"float","set":"hero","inPlace":true,"trim":[12.9,91.8],"idSure":true,"search":"Floating","libDuration":3.6,"gameDuration":2.833,"confidence":"likely"},
 {"id":null,"mixamoName":"Floating","gameName":"float_back","set":"hero","inPlace":true,"trim":[13.8,89.9],"idSure":false,"search":"Floating","libDuration":3.6,"gameDuration":2.733,"confidence":"likely"},
 {"id":null,"mixamoName":"Floating","gameName":"float_belly","set":"hero","inPlace":true,"trim":[15.6,89.9],"idSure":false,"search":"Floating","libDuration":3.6,"gameDuration":2.667,"confidence":"likely"},
 {"id":"c9c90823-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Up","gameName":"up_back","set":"hero","inPlace":true,"trim":[11.0,80.5],"idSure":true,"libDuration":2.7,"gameDuration":1.867,"confidence":"likely"},
 {"id":null,"mixamoName":"Standing Up","gameName":"up_belly","set":"hero","inPlace":true,"trim":null,"idSure":false,"search":"Standing Up","libDuration":3.1,"gameDuration":2.733,"confidence":"likely"},
 {"id":"c9cb03fa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Big Hit To Head","gameName":"hithead1","set":"hero","inPlace":true,"trim":[8.3,83.3],"idSure":false,"libDuration":1.5667,"gameDuration":1.167,"confidence":"likely"},
 {"id":"c9cb01c1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Big Hit To Head","gameName":"hithead2","set":"hero","inPlace":true,"trim":[10.0,88.0],"idSure":false,"libDuration":1.6333,"gameDuration":1.267,"confidence":"likely"},
 {"id":"c9c9d0d6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Falling To Roll","gameName":"fallroll","set":"hero","inPlace":false,"trim":null,"idSure":false,"libDuration":1.8,"gameDuration":1.567,"confidence":"sure"},
 {"id":"c9ced340-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Downward","gameName":"chop","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.2667,"gameDuration":2.292,"confidence":"sure"},
 {"id":"c9ced411-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Horizontal","gameName":"sweep","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.4,"gameDuration":2.417,"confidence":"sure"},
 {"id":"c9cb09fa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Throw","gameName":"throw","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.2,"gameDuration":2.25,"confidence":"sure"},
 {"id":"c9c6adbe-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Grab Rifle From Behind Shoulder","gameName":"swap","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":3.5333,"gameDuration":3.583,"confidence":"sure"},
 {"id":"c9cc7140-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Idle","gameName":"katana_idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.0,"gameDuration":2.042,"confidence":"likely"},
 {"id":"c9cc8d52-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword High Spin Attack","gameName":"katana_spin","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":1.8667,"gameDuration":1.917,"confidence":"sure"},
 {"id":"c9cc7e5c-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Slash","gameName":"katana_slash_1","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":3.5333,"gameDuration":3.583,"confidence":"sure"},
 {"id":"c9cedab1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Combo Attack Ver. 2","gameName":"katana_combo3","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":4.2,"gameDuration":4.25,"confidence":"sure"},
 {"id":"c9ced4df-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack 360 High","gameName":"katana_360h","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":3.1667,"gameDuration":3.208,"confidence":"sure"},
 {"id":"c9cc7d9c-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Slash","gameName":"katana_slash_3","set":"hero","inPlace":true,"trim":null,"idSure":false,"libDuration":1.2667,"gameDuration":1.292,"confidence":"sure"},
 {"id":"c9ced340-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Downward","gameName":"katana_down","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":2.2667,"gameDuration":2.292,"confidence":"sure"},
 {"id":"c9cc8bd6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Jump Attack","gameName":"katana_jump_attack","set":"hero","inPlace":false,"trim":null,"idSure":true,"libDuration":2.1667,"gameDuration":2.208,"confidence":"sure"},
 {"id":"c9ca9df3-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Corkscrew Kip Up","gameName":"melee_02","set":"hero","inPlace":true,"trim":[42.9,100],"idSure":true,"libDuration":2.7667,"gameDuration":1.583,"confidence":"likely"},
 {"id":"c9ca9f2f-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Flip Kick","gameName":"melee_05","set":"hero","inPlace":true,"trim":[15.3,57.7],"idSure":true,"libDuration":2.8,"gameDuration":1.167,"confidence":"likely"},
 {"id":"c9cd423b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Flying Kick","gameName":"flying_kick","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":1.5,"gameDuration":1.542,"confidence":"likely"},
 {"id":"c9ca55d5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Slide","gameName":"slide_kick","set":"hero","inPlace":true,"trim":null,"idSure":true,"libDuration":1.5333,"gameDuration":1.583,"confidence":"likely"},
 {"id":"c9c84492-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Rifle Aiming Idle","gameName":"idle","set":"jax","inPlace":true,"trim":null,"idSure":false,"libDuration":3.1,"gameDuration":3.125,"confidence":"sure"},
 {"id":"c9c87dd0-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Dive Roll","gameName":"roll","set":"jax","inPlace":true,"trim":null,"idSure":true,"libDuration":2.0667,"gameDuration":2.083,"confidence":"sure"},
 {"id":"c9ccc5dd-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standard Run","gameName":"legs_f","set":"jax","inPlace":true,"trim":null,"idSure":true,"libDuration":0.7333,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9c80e28-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Neutral Idle","gameName":"calm","set":"jax","inPlace":true,"trim":null,"idSure":true,"libDuration":8.7667,"gameDuration":8.792,"confidence":"sure"},
 {"id":"c9c7276e-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Up","gameName":"up_back","set":"jax","inPlace":true,"trim":null,"idSure":false,"libDuration":8.3333,"gameDuration":8.375,"confidence":"sure"}];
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
