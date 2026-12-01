// CYANIDE -- ONE-SHOT MIXAMO SET (tools/mixamo/mixamo_set.js; made by tools/mixamo/build_motions.py from cyanide_motions.json -- edit those, not this)
// Paste the WHOLE file into the browser console on https://www.mixamo.com while logged in, with the NEW character uploaded and selected
// (the character shown in Mixamo's viewer = your "primary" character). A panel opens; press START.
// Every motion the game uses is exported ON THAT CHARACTER (FBX binary, 30 fps, no skin, in place where the game wants it, trimmed where the
// game's copy was trimmed), plus the character itself once WITH skin. A motion whose id is not certain also fetches its look-alikes;
// tools/mixamo/pack.py keeps the one that matches the game by pose.
// THE FILES: mixamo.com's Content-Security-Policy forbids a script reading the file (blender-addons/pipeline/mixamo_bulk.js found this),
// so each one is a LINK CLICK and the browser saves it under MIXAMO's name ("Idle.fbx", "Idle (1).fbx"...). The manifest
// (cyanide_manifest.json, downloaded every 10 motions and at the end) records every file in order with its gameName, so pack.py can tell
// them apart -- START IN AN EMPTY DOWNLOAD FOLDER. Progress also lives in this browser's IndexedDB (Mixamo's login clears localStorage):
// paste again and it carries on; on another browser, LOAD MANIFEST first. One request at a time, gently.
(async () => {
const MOTIONS = [{"id":"c9cea19a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle Aiming","gameName":"idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2.1,"libDuration":2.1,"gameDuration":2.1,"confidence":"sure"},
 {"id":"c9ccf750-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle","gameName":"calm","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9caa05e-b96c-11e4-a802-0aaa78deedf9","c9c99350-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":10,"libDuration":10.0,"gameDuration":10,"confidence":"sure"},
 {"id":"c9c79c65-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Idle","gameName":"idle2","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":14.17,"libDuration":16.6333,"gameDuration":17,"confidence":"sure"},
 {"id":"c9c987f5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Walking","gameName":"walk","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9c726b2-b96c-11e4-a802-0aaa78deedf9","c9c720b7-b96c-11e4-a802-0aaa78deedf9","c9c61439-b96c-11e4-a802-0aaa78deedf9","c9c719fe-b96c-11e4-a802-0aaa78deedf9","c9c71582-b96c-11e4-a802-0aaa78deedf9","c9c99ece-b96c-11e4-a802-0aaa78deedf9","c9c977a7-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.97,"libDuration":0.9667,"gameDuration":0.967,"confidence":"sure"},
 {"id":"c9c6cb0d-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running","gameName":"jog","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9c99715-b96c-11e4-a802-0aaa78deedf9","c9c97eca-b96c-11e4-a802-0aaa78deedf9","c9c97657-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.63,"libDuration":0.6333,"gameDuration":0.633,"confidence":"sure"},
 {"id":"c9ce7bbc-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Fast Run","gameName":"legs_f","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5333,"gameDuration":0.533,"confidence":"sure"},
 {"id":"c9ccc765-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Backward","gameName":"legs_b","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9cd1da9-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.63,"libDuration":0.6333,"gameDuration":0.633,"confidence":"sure"},
 {"id":"c9c97b90-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Left Strafe","gameName":"legs_l","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9c96c6d-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.67,"libDuration":0.6667,"gameDuration":0.667,"confidence":"sure"},
 {"id":"c9c97c58-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Right Strafe","gameName":"legs_r","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.67,"libDuration":0.6667,"gameDuration":0.667,"confidence":"likely"},
 {"id":"c9ce8798-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward","gameName":"run_f","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9ccfb22-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8e76-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward Left","gameName":"run_fl","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8c37-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Left","gameName":"run_l","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8f34-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward Left","gameName":"run_bl","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.542,"confidence":"sure"},
 {"id":"c9ce8b7b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward","gameName":"run_b","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9ccdfa9-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8ffa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Backward Right","gameName":"run_br","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8cf6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Right","gameName":"run_r","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9ce8db2-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Run Forward Right","gameName":"run_fr","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.5,"confidence":"sure"},
 {"id":"c9cdb599-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Idle","gameName":"p_idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":1.33,"libDuration":1.3333,"gameDuration":1.375,"confidence":"sure"},
 {"id":"c9cdb75a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Run","gameName":"p_run","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.5,"libDuration":0.5,"gameDuration":0.542,"confidence":"sure"},
 {"id":"c9cdb9ae-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Run Backward","gameName":"p_runb","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.53,"libDuration":0.5333,"gameDuration":0.533,"confidence":"sure"},
 {"id":"c9cdbb48-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Strafe","gameName":"p_strl","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9cdbc0b-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.57,"libDuration":0.5667,"gameDuration":0.567,"confidence":"sure"},
 {"id":"c9cdbc0b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Pistol Strafe","gameName":"p_strr","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9cdbb48-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":0.6,"libDuration":0.6,"gameDuration":0.6,"confidence":"sure"},
 {"id":"c9c93484-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Rifle Jump","gameName":"jump","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.6,"libDuration":0.6,"gameDuration":0.625,"confidence":"sure"},
 {"id":"c9c991b1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Falling Idle","gameName":"fall","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.67,"libDuration":0.7,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9c9e994-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Forward Flip","gameName":"flip","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":1.1,"libDuration":1.1,"gameDuration":1.125,"confidence":"sure"},
 {"id":"c9ceb621-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Fall A Land To Standing Idle 01","gameName":"land","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.67,"libDuration":0.7,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9cbf0c0-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Sprinting Forward Roll","gameName":"roll","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":1.17,"libDuration":1.1667,"gameDuration":1.167,"confidence":"sure"},
 {"id":"c9ca55d5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Slide","gameName":"slide","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":1.53,"libDuration":1.5333,"gameDuration":1.533,"confidence":"sure"},
 {"id":"c9c6d01a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Floating","gameName":"float","set":"hero","inPlace":true,"trim":[12.9,91.8],"idSure":true,"alts":[],"mixDuration":3.57,"libDuration":3.6,"gameDuration":2.833,"confidence":"likely"},
 {"id":"c9c6d01a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Floating","gameName":"float_back","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":[],"sweep":{"Posture":[-1,-0.5,0,0.5,1],"Lean":[-1,-0.5,0,0.5,1]},"mixDuration":3.57,"libDuration":3.6,"gameDuration":2.733,"confidence":"likely"},
 {"id":"c9c6d01a-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Floating","gameName":"float_belly","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":[],"sweep":{"Posture":[-1,-0.5,0,0.5,1],"Lean":[-1,-0.5,0,0.5,1]},"mixDuration":3.57,"libDuration":3.6,"gameDuration":2.667,"confidence":"likely"},
 {"id":"c9c90823-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Up","gameName":"up_back","set":"hero","inPlace":true,"trim":[11.0,80.5],"idSure":true,"alts":[],"mixDuration":2.7,"libDuration":2.7,"gameDuration":1.867,"confidence":"likely"},
 {"id":"c9c6dc32-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Up","gameName":"up_belly","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":[],"search":"Standing Up","sweep":{"Stance":[-1,0,1],"Injury":[-1,0,1]},"mixDuration":11.37,"libDuration":3.1,"gameDuration":2.733,"confidence":"likely"},
 {"id":"c9cacc74-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Hit Backwards","gameName":"hitback","set":"hero","inPlace":false,"trim":[11.1,79.0],"idSure":true,"alts":[],"mixDuration":2.67,"libDuration":2.6667,"gameDuration":1.8,"confidence":"likely"},
 {"id":"c9cb03fa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Big Hit To Head","gameName":"hithead1","set":"hero","inPlace":true,"trim":[8.3,83.3],"idSure":false,"alts":["c9cb0637-b96c-11e4-a802-0aaa78deedf9","c9cb01c1-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":1.57,"libDuration":1.5667,"gameDuration":1.167,"confidence":"likely"},
 {"id":"c9cb01c1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Big Hit To Head","gameName":"hithead2","set":"hero","inPlace":true,"trim":[10.0,88.0],"idSure":false,"alts":["c9cb03fa-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":1.63,"libDuration":1.6333,"gameDuration":1.267,"confidence":"likely"},
 {"id":"c9c9d0d6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Falling To Roll","gameName":"fallroll","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":1.77,"libDuration":1.8,"gameDuration":1.567,"confidence":"sure"},
 {"id":"c9ced340-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Downward","gameName":"chop","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2.27,"libDuration":2.2667,"gameDuration":2.292,"confidence":"sure"},
 {"id":"c9ced411-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Horizontal","gameName":"sweep","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2.4,"libDuration":2.4,"gameDuration":2.417,"confidence":"sure"},
 {"id":"c9cb09fa-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Throw","gameName":"throw","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2.17,"libDuration":2.2,"gameDuration":2.25,"confidence":"sure"},
 {"id":"c9c6adbe-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Grab Rifle From Behind Shoulder","gameName":"swap","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":3.53,"libDuration":3.5333,"gameDuration":3.583,"confidence":"sure"},
 {"id":"c9cc7140-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Idle","gameName":"katana_idle","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2,"libDuration":2.0,"gameDuration":2.042,"confidence":"likely"},
 {"id":"c9cc8d52-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword High Spin Attack","gameName":"katana_spin","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":1.87,"libDuration":1.8667,"gameDuration":1.917,"confidence":"sure"},
 {"id":"c9cc7e5c-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Slash","gameName":"katana_slash_1","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":3.5,"libDuration":3.5333,"gameDuration":3.583,"confidence":"sure"},
 {"id":"c9cedab1-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Combo Attack Ver. 2","gameName":"katana_combo3","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":4.2,"libDuration":4.2,"gameDuration":4.25,"confidence":"sure"},
 {"id":"c9ced4df-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack 360 High","gameName":"katana_360h","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":3.17,"libDuration":3.1667,"gameDuration":3.208,"confidence":"sure"},
 {"id":"c9cc7d9c-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Slash","gameName":"katana_slash_3","set":"hero","inPlace":true,"trim":null,"idSure":false,"alts":["c9cc8764-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":1.27,"libDuration":1.2667,"gameDuration":1.292,"confidence":"sure"},
 {"id":"c9ced340-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standing Melee Attack Downward","gameName":"katana_down","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":2.27,"libDuration":2.2667,"gameDuration":2.292,"confidence":"sure"},
 {"id":"c9cc8bd6-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Great Sword Jump Attack","gameName":"katana_jump_attack","set":"hero","inPlace":false,"trim":null,"idSure":true,"alts":[],"mixDuration":2.17,"libDuration":2.1667,"gameDuration":2.208,"confidence":"sure"},
 {"id":"c9ca9df3-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Corkscrew Kip Up","gameName":"melee_02","set":"hero","inPlace":true,"trim":[42.9,100],"idSure":true,"alts":[],"mixDuration":2.77,"libDuration":2.7667,"gameDuration":1.583,"confidence":"likely"},
 {"id":"c9ca9f2f-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Flip Kick","gameName":"melee_05","set":"hero","inPlace":true,"trim":[15.3,57.7],"idSure":true,"alts":[],"mixDuration":2.8,"libDuration":2.8,"gameDuration":1.167,"confidence":"likely"},
 {"id":"c9cd423b-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Flying Kick","gameName":"flying_kick","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":1.5,"libDuration":1.5,"gameDuration":1.542,"confidence":"likely"},
 {"id":"c9ca55d5-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Slide","gameName":"slide_kick","set":"hero","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":1.53,"libDuration":1.5333,"gameDuration":1.583,"confidence":"likely"},
 {"id":"c9c84492-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Rifle Aiming Idle","gameName":"idle","set":"jax","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":3.07,"libDuration":3.1,"gameDuration":3.125,"confidence":"sure"},
 {"id":"c9c87dd0-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Running Dive Roll","gameName":"roll","set":"jax","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":1.83,"libDuration":2.0667,"gameDuration":2.083,"confidence":"sure"},
 {"id":"c9ccc5dd-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Standard Run","gameName":"legs_f","set":"jax","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":0.7,"libDuration":0.7333,"gameDuration":0.75,"confidence":"sure"},
 {"id":"c9c80e28-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Neutral Idle","gameName":"calm","set":"jax","inPlace":true,"trim":null,"idSure":true,"alts":[],"mixDuration":4.17,"libDuration":8.7667,"gameDuration":8.792,"confidence":"sure"},
 {"id":"c9c7276e-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Up","gameName":"up_back","set":"jax","inPlace":true,"trim":null,"idSure":false,"alts":["c9c71f39-b96c-11e4-a802-0aaa78deedf9","c9cd89ad-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":6.67,"libDuration":8.3333,"gameDuration":8.375,"confidence":"sure"},
 {"id":"c9c71f39-b96c-11e4-a802-0aaa78deedf9","mixamoName":"Getting Up","gameName":"up_belly","set":"jax","inPlace":true,"trim":null,"idSure":false,"alts":["c9c7276e-b96c-11e4-a802-0aaa78deedf9","c9cd89ad-b96c-11e4-a802-0aaa78deedf9"],"mixDuration":6.67,"libDuration":8.6,"gameDuration":8.625,"confidence":"sure"}];
const API = 'https://www.mixamo.com/api/v1/', RATE = { gapMs: 1200, pollMs: 1500, pollMax: 120, retries: 4 };
const FMT = { format: 'fbx7_2019', fps: '30', reducekf: '0' }; // exactly mixamo_bulk.js's (the library's) settings
const token = localStorage.getItem('access_token');
if (!token) { alert('CYANIDE set: not logged in to Mixamo (no access_token in this tab). Log in, then paste again.'); return; }
const H = { Authorization: 'Bearer ' + token, 'X-Api-Key': 'mixamo2', Accept: 'application/json', 'Content-Type': 'application/json' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(path, opt = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(API + path, { ...opt, headers: H });
    if (r.ok) return r.json();
    const body = (await r.text()).slice(0, 200);
    if ((r.status === 429 || r.status >= 500) && i < RATE.retries) { log('  ...Mixamo said ' + r.status + ', waiting ' + 4 * (i + 1) + ' s'); await sleep(4000 * (i + 1)); continue; }
    throw new Error(r.status + ' ' + path.split('?')[0] + ' ' + body);
  }
}
// ---------------------------------------------------------------- the panel
document.getElementById('cyanide-set')?.remove();
const P = document.createElement('div'); P.id = 'cyanide-set';
P.style.cssText = 'position:fixed;z-index:999999;right:16px;top:16px;width:440px;max-height:86vh;display:flex;flex-direction:column;background:#0d1117;color:#e6edf3;font:13px/1.45 system-ui,sans-serif;border:1px solid #30363d;border-radius:10px;box-shadow:0 10px 40px #000a;padding:14px';
const btn = 'padding:8px;color:#fff;border:0;border-radius:6px;cursor:pointer;';
P.innerHTML = `<b style="font-size:15px">CYANIDE &middot; one-shot Mixamo set</b>
<div id="cs-char" style="margin:6px 0;color:#7ee787">checking your character...</div>
<ol style="margin:4px 0 8px 18px;padding:0;color:#9da7b3">
<li>The character in Mixamo's viewer must be the NEW one.</li>
<li>Empty your download folder first (or point Chrome at a new one) -- the files keep Mixamo's names.</li>
<li>Press START, leave this tab open and in front (~3 s a motion). Allow "multiple downloads" if Chrome asks.</li>
<li>Send the whole folder (the .fbx files + cyanide_manifest.json).</li></ol>
<label style="color:#9da7b3">set <select id="cs-set" style="background:#161b22;color:#e6edf3;border:1px solid #30363d"><option value="hero">hero (CYANIDE)</option><option value="jax">jax / gillie extras</option></select></label>
<label style="color:#9da7b3;margin-left:10px"><input type="checkbox" id="cs-alts" checked> look-alikes for unsure ids</label>
<div style="margin:8px 0;display:flex;gap:6px"><button id="cs-go" style="${btn}flex:1;background:#238636;font-weight:600">START</button>
<button id="cs-load" style="${btn}background:#30363d">LOAD MANIFEST</button><button id="cs-stop" style="${btn}background:#30363d">STOP</button><button id="cs-x" style="${btn}background:#30363d">&times;</button></div>
<input id="cs-file" type="file" accept=".json" multiple style="display:none">
<div id="cs-bar" style="height:6px;background:#30363d;border-radius:3px"><div style="height:6px;width:0;background:#2f81f7;border-radius:3px"></div></div>
<pre id="cs-log" style="flex:1;overflow:auto;white-space:pre-wrap;margin:8px 0 0;font:11px/1.4 ui-monospace,monospace;color:#c9d1d9;max-height:50vh"></pre>`;
document.body.appendChild(P);
const $ = s => P.querySelector(s), logEl = $('#cs-log');
const log = s => { logEl.textContent += s + '\n'; logEl.scrollTop = 1e9; console.log('[cyanide-set] ' + s); };
const bar = f => { $('#cs-bar div').style.width = (100 * f).toFixed(1) + '%'; };
let stop = false, running = false; $('#cs-stop').onclick = () => { stop = true; log('stopping after this motion...'); }; $('#cs-x').onclick = () => { stop = true; P.remove(); };
// ---------------------------------------------------------------- the character
let char;
try { const c = await api('characters/primary'); char = { id: c.primary_character_id || c.id, name: c.primary_character_name || c.name };
  $('#cs-char').textContent = 'character: ' + char.name + '  (' + String(char.id).slice(0, 8) + ')'; }
catch (e) { $('#cs-char').textContent = 'could not read your character: ' + e.message; $('#cs-char').style.color = '#ff7b72'; return; }
// ---------------------------------------------------------------- the record: IndexedDB + the downloaded manifest
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('cyanideSet', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idbGet = async k => { try { const db = await idb(); return await new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } };
const idbSet = async (k, v) => { try { const db = await idb(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) {} };
const fresh = () => ({ tool: 'cyanide mixamo_set.js', character: char, settings: FMT, started: new Date().toISOString(), files: [], failed: {} });
let M = (await idbGet('set:' + char.id)) || fresh();
const have = key => M.files.some(f => f.key === key);
const keep = () => idbSet('set:' + char.id, M);
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const saveManifest = () => { M.updated = new Date().toISOString(); download(new Blob([JSON.stringify(M, null, 1)], { type: 'application/json' }), 'cyanide_manifest.json'); };
$('#cs-load').onclick = () => $('#cs-file').click();
$('#cs-file').onchange = async () => { let n = 0;
  for (const f of $('#cs-file').files) { try { const J = JSON.parse(await f.text()); if (J.character && J.character.id !== char.id && !confirm('That manifest is for "' + J.character.name + '", not "' + char.name + '". Use it anyway?')) continue;
    for (const r of J.files || []) if (!have(r.key)) { M.files.push(r); n++; } } catch (e) { log('not a manifest: ' + f.name); } }
  M.files.sort((a, b) => a.seq - b.seq); await keep(); log('loaded: ' + n + ' files added, ' + M.files.length + ' recorded'); };
// ---------------------------------------------------------------- one motion
const details = {};
async function product(id) { return details[id] || (details[id] = await api('products/' + id + '?similar=0&character_id=' + char.id)); }
const durOf = p => { const d = p && p.details || {}; return d.duration || (d.default_frame_length ? d.default_frame_length / 30 : null); };
async function search(name) {
  const out = []; let page = 1, pages = 1;
  do { const r = await api('products?page=' + page + '&limit=96&order=&type=Motion&query=' + encodeURIComponent(name));
    for (const x of r.results || []) if ((x.name || '').trim().toLowerCase() === name.toLowerCase()) out.push(x);
    pages = Math.min(5, (r.pagination && r.pagination.num_pages) || 1); page++; } while (page <= pages);
  return out;
}
async function exportMotion(id, e, skin, over) {
  const p = await product(id), d = p.details || {}, g = JSON.parse(JSON.stringify(d.gms_hash || {}));
  if (!g['model-id'] && !g.params) throw new Error('no gms_hash on ' + (p.name || id));
  if (d.supports_inplace) g.inplace = !!e.inPlace;
  if (e.trim) g.trim = e.trim;
  g.params = (g.params || []).map(x => Array.isArray(x) ? (over && x[0] in over ? over[x[0]] : x[1]) : x).join(',');
  await api('animations/export', { method: 'POST', body: JSON.stringify({ character_id: char.id, gms_hash: [g], product_name: p.name, type: 'Motion',
    preferences: { ...FMT, skin: skin ? 'true' : 'false' } }) });
  let m;
  for (let i = 0; i < RATE.pollMax; i++) { await sleep(RATE.pollMs); m = await api('characters/' + char.id + '/monitor'); if (m.status === 'completed' || m.status === 'failed') break; }
  if (!m || m.status !== 'completed' || !m.job_result) throw new Error('export ' + (m && m.status) + ' ' + JSON.stringify(m || {}).slice(0, 160));
  const fm = m.job_result.match(/filename%3D%22(.*?)%22/), file = fm ? decodeURIComponent(fm[1]) : (p.name + '.fbx');
  const a = document.createElement('a'); a.href = m.job_result; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 2000);
  return { p, file, inplace: !!g.inplace, supportsInplace: !!d.supports_inplace };
}
async function fetchOne(key, id, e, extra = {}) {
  if (have(key)) return 'have';
  const t0 = Date.now(), r = await exportMotion(id, e, !!extra.skin, extra.params);
  M.files.push({ seq: M.files.length + 1, key, gameName: e.gameName, id, mixamoName: r.p.name, file: r.file, duration: durOf(r.p), inPlace: r.inplace,
    supportsInplace: r.supportsInplace, trim: e.trim || null, skin: !!extra.skin, alt: !!extra.alt, params: extra.params || null, for: [e.gameName], confidence: e.confidence, at: new Date().toISOString() });
  delete M.failed[key]; await keep();
  log('  -> ' + r.file + (extra.alt ? '  (look-alike)' : '') + '  ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  if (M.files.length % 10 === 0) saveManifest();
  await sleep(RATE.gapMs); return 'new';
}
// ---------------------------------------------------------------- the run
$('#cs-go').onclick = async () => {
  if (running) return; running = true; $('#cs-go').disabled = true; stop = false;
  try {
    const set = $('#cs-set').value, wantAlts = $('#cs-alts').checked;
    const list = MOTIONS.filter(e => e.set === set && (e.id || e.search));
    log('set "' + set + '": ' + list.length + ' motions on ' + char.name + (M.files.length ? ' -- resuming, ' + M.files.length + ' already fetched' : ''));
    // the one SKINNED file: the character itself, fitted (on the first motion of the set)
    if (set === 'hero' && list[0]) { log('the character, skinned (' + list[0].mixamoName + ')'); try { await fetchOne('_character', list[0].id, list[0], { skin: true }); } catch (x) { log('  FAILED: ' + x.message); M.failed._character = x.message; await keep(); } }
    let n = 0;
    for (const e of list) {
      if (stop) break; bar(n++ / list.length);
      if (have(e.gameName) && (e.idSure || !wantAlts) && !e.search && !e.sweep) continue;
      log(e.gameName + '  <-  ' + e.mixamoName + (e.trim ? '  trim ' + e.trim.join('-') + '%' : '') + (e.inPlace ? '  in place' : '') + (e.confidence !== 'sure' ? '  [' + e.confidence + ']' : ''));
      try {
        // check the id: is it the motion we think (name + Mixamo's own length)? if not, search by name for the right length
        let ids = (wantAlts ? e.alts || [] : []).map(id => [id]), main = e.id;
        const want = e.mixDuration || e.libDuration || e.gameDuration;
        if (main) { const p = await product(main), d = durOf(p);
          const nameOk = (p.name || '').trim().toLowerCase() === e.mixamoName.toLowerCase(), durOk = !d || !want || Math.abs(d - want) <= .1 * want + .1;
          if (!nameOk || !durOk) { log('  ! id ' + main.slice(0, 8) + ' is "' + p.name + '" ' + (d ? d.toFixed(2) + ' s' : '') + ' -- expected "' + e.mixamoName + '" ' + want + ' s: searching'); M.warn = (M.warn || []).concat({ gameName: e.gameName, id: main, got: p.name, dur: d }); main = null; } }
        if (!main || e.search) {
          const found = await search(e.search || e.mixamoName);
          for (const x of found) { if (x.id === main || ids.some(i => i[0] === x.id)) continue; const d = durOf(await product(x.id)); if (!d) continue;
            if (e.search || Math.abs(d - want) <= .15 * want + .05) ids.push([x.id, d]); }
          ids.sort((a, b) => Math.abs((a[1] || want) - want) - Math.abs((b[1] || want) - want)); ids = ids.slice(0, 8);
          log('  ' + found.length + ' Mixamo motions named "' + (e.search || e.mixamoName) + '"');
          if (!main && ids.length) main = ids.shift()[0];
        }
        if (ids.length) log('  + ' + ids.length + ' look-alike(s)');
        if (!main) throw new Error('no motion found');
        await fetchOne(e.gameName, main, e);
        for (const [id] of ids) { if (stop) break; await fetchOne(e.gameName + '~' + id, id, e, { alt: true }); }
        if (e.sweep && main) { const names = Object.keys(e.sweep); let combos = [{}];
          for (const n of names) combos = combos.flatMap(c => e.sweep[n].map(v => ({ ...c, [n]: v })));
          log('  + slider sweep ' + names.join(' x ') + ': ' + combos.length + ' variants');
          for (const c of combos) { if (stop) break; const key = 'sweep:' + main + ':' + names.map(n => n + '=' + c[n]).join(',');
            const rec = M.files.find(f => f.key === key); if (rec) { if (!rec.for.includes(e.gameName)) { rec.for.push(e.gameName); await keep(); } continue; }
            await fetchOne(key, main, { ...e, trim: null }, { alt: true, params: c }); } }
      } catch (x) { log('  FAILED: ' + x.message); M.failed[e.gameName] = x.message; await keep(); if (/^40[13]/.test(x.message)) { log('LOGIN EXPIRED: reload mixamo.com, log in, paste again -- it carries on.'); break; } await sleep(RATE.gapMs * 2); }
    }
    bar(1); saveManifest(); const f = Object.keys(M.failed).length;
    log(stop ? 'STOPPED -- paste again to carry on.' : 'DONE: ' + M.files.length + ' files' + (f ? ', ' + f + ' FAILED (paste again to retry): ' + Object.keys(M.failed).join(', ') : '') + '.\nSend the download folder (the .fbx files + the newest cyanide_manifest.json).');
  } catch (x) { log('stopped: ' + x.message); }
  running = false; $('#cs-go').disabled = false;
};
log('ready: ' + MOTIONS.filter(e => e.set === 'hero' && (e.id || e.search)).length + ' hero motions (+ look-alikes)' + (M.files.length ? '; ' + M.files.length + ' already fetched in this browser' : '') + '. Check the character name above.');
})();
