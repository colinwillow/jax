// MELEE BODY probe (build 1649; Colin: "her head seems to be cocked back as if she's riding in a jet, and sometimes her body kind of contorts weird").
// headless: node tools/melbody.mjs <outdir> [--char=cyan|havoc] [--skates] [--city] (default: the open ARENA, skates only with --skates; melee block-smash off) [--body=clip|old] [--pose=game|clip] [--swing=1|-1] [--n=6] [--span=.45] [--tag=]
// Fires a real weapon swing (JAX.mwpn.go: the full-body katana clip), steps the game in FIXED steps (JAX.dt) so a fast swing is sampled evenly, and per step:
//   * MEASURES Spine / Spine1 / Spine2 / Neck / Head (+ the swinging arm): the angle between (a) the CLIP ALONE (its own track, evaluated at the same time),
//     (b) the pose right after the MIXER (window.__melProbe hook in 08_select) and (c) the FINAL rendered pose -> which layer moves each bone, in degrees;
//     plus her head's pitch (forward vs level) and the chest twist vs the hips, final vs clip-alone (the clip alone posed on her for one render).
//   * SAVES a front + side frame (camera pinned on her). --pose=clip renders THE CLIP ALONE on her body (every clip-tracked bone set from the clip).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const ch = arg('char', 'cyan'), skates = process.argv.includes('--skates'), arena = !process.argv.includes('--city'), body = arg('body', null), pose = arg('pose', 'game'), side = +arg('swing', 1), N = +arg('n', 6), tag = arg('tag', '');
const port = 9500 + Math.floor(Math.random() * 40), srv = spawn('python3', ['-m', 'http.server', String(port)], { cwd: root, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 360, height: 480 } });
page.on('pageerror', e => console.log('pageerror:', e.message));
await page.addInitScript(([c, b, s]) => { try { localStorage.setItem('jax.alive', 'ok'); localStorage.setItem('jax.crashes', '0'); localStorage.setItem('jax.char', c); localStorage.setItem('jax.time2', 'DAY'); if (b) localStorage.setItem('jax.melbody', b); localStorage.setItem('jax.arenablades', s ? '1' : '0'); localStorage.setItem('jax.melsmash', '0'); } catch (e) {} }, [ch, body, skates]);
await page.goto(`http://localhost:${port}/index.html?go=1&noacct${arena ? '&sb=arena' : ''}&x=${Date.now()}`);
await page.waitForFunction(() => window.JAX && window.JAX.mwpn && window.LOADDONE && !document.getElementById('load'), null, { timeout: 600000, polling: 500 });
await page.waitForTimeout(4000);
if (!arena) { await page.evaluate(() => { const P = window.JAX.player; P.pos.set(0, 2, 0); P.vel.set(0, 0, 0); }); await page.waitForTimeout(2000); }
const info = await page.evaluate(([poseMode]) => { const J = window.JAX, R = J.renderer, P = J.player; if (J.hive) J.hive.HIVE.wake = 0;
  const st = document.createElement('style'); st.textContent = 'body > *:not(canvas) { visibility: hidden !important; }'; document.head.appendChild(st);
  const recOf = () => { for (const k in J.RECS) { const r = J.RECS[k]; if (r && r.scene && r.scene.parent && r.mixer) return r; } return null; };
  const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'RightShoulder', 'RightArm'];
  const bones = rc => rc.__mb || (rc.__mb = Object.fromEntries(NAMES.map(n => { let b = null; rc.scene.traverse(o => { if (!b && o.isBone && new RegExp('(^|[_:])' + n + '$').test(o.name)) b = o; }); return [n, b]; })));
  const clipQ = (rc, clip, t) => { const C = rc.full && rc.full[clip]; if (!C) return null; const o = {}; for (const tr of C.tracks) { if (!tr.name.endsWith('.quaternion')) continue; const bn = tr.name.slice(0, -11);
      const I = tr.__I || (tr.__I = tr.createInterpolant()); const v = I.evaluate(t); o[bn] = [v[0], v[1], v[2], v[3]]; } return o; };
  const ang = (a, b) => { const d = Math.abs(a.x * b[0] + a.y * b[1] + a.z * b[2] + a.w * b[3]); return Math.round(2 * Math.acos(Math.min(1, d)) * 57.3); };
  window.__mel = { rows: [] }; const Q = J.scene.quaternion.constructor;
  window.__melProbe = (stage, rc) => { const m = P.mel; if (!m || !m.kat) return; const B = bones(rc); window.__mel.mix = {}; for (const n in B) if (B[n]) window.__mel.mix[n] = B[n].quaternion.clone();
    const s2 = B.Spine2 ? B.Spine2.name : ''; { const A = rc.act[m.clip] && rc.act[m.clip].up; const others = rc.mixer._actions.filter(a => a !== A && a.getEffectiveWeight() > .01 && a._clip.tracks.some(t => /Spine2\.quaternion$/.test(t.name))).map(a => a._clip.name + ' ' + a.getEffectiveWeight().toFixed(2) + (a.blendMode === 2501 ? ' ADD' : '')); window.__mel.others = others.join(', '); if (A) { const tr = A._clip.tracks.find(t => t.name === s2 + '.quaternion'); if (tr) { const v = tr.createInterpolant().evaluate(A.time), q = B.Spine2.quaternion; window.__mel.self = Math.round(2 * Math.acos(Math.min(1, Math.abs(q.x * v[0] + q.y * v[1] + q.z * v[2] + q.w * v[3]))) * 57.3) + ' (action ' + A._clip.name + ' t ' + A.time.toFixed(3) + ', same clip obj as rc.full? ' + (rc.full[m.clip].tracks.includes(tr)) + ')'; } else window.__mel.self = 'same as rc.act? ' + (rc.act[m.clip].up === A) + ', act-up tracks ' + A._clip.tracks.length + ', full tracks ' + rc.full[m.clip].tracks.length + ', act-up Spine*: ' + A._clip.tracks.filter(t => /Spine|Neck|Head/.test(t.name)).map(t => t.name.replace('mixamorig_', '')).join(',') + ' | no exact track; bone "' + s2 + '" tracks: ' + A._clip.tracks.filter(t => /Spine2/.test(t.name)).map(t => t.name).join(',') + ' | full: ' + rc.full[m.clip].tracks.filter(t => /Spine2/.test(t.name)).map(t => t.name).join(','); } } window.__mel.acts = rc.mixer._actions.filter(a => a.getEffectiveWeight() > .01 && a._clip.tracks.some(t => t.name.startsWith(s2 + '.'))).map(a => a._clip.name + ' ' + a.getEffectiveWeight().toFixed(2) + (a.blendMode === 2501 ? ' ADD' : '')).join(', '); };
  const r0 = R.render.bind(R);
  R.render = (s, c) => { const m = P.mel, rc = recOf(); if (c === J.camera && rc) {
      const p = (rc.scene.parent ? rc.scene : P).getWorldPosition ? P.pos : P.pos, O = window.__cam; if (O) { const h = O.h; c.position.set(P.pos.x + Math.sin(h) * 2.7, P.pos.y + 1.25, P.pos.z + Math.cos(h) * 2.7); c.lookAt(P.pos.x, P.pos.y + 1.0, P.pos.z); c.updateMatrixWorld(); }
      if (m && m.kat && window.__mel.want) { window.__mel.want = 0; const B = bones(rc), A = rc.act && rc.act[m.clip], t = A ? A.up.time : 0, CQ = clipQ(rc, m.clip, t), row = { clip: m.clip, u: +(m.u || 0).toFixed(2), t: +t.toFixed(3) };
        const keyOf = b => b && CQ ? Object.keys(CQ).find(k => k === b.name || k.endsWith(b.name) || b.name.endsWith(k)) : null;
        for (const n in B) { const b = B[n]; if (!b) continue; const k = keyOf(b), mix = window.__mel.mix && window.__mel.mix[n]; row[n] = { mixVsClip: k && mix ? ang(mix, CQ[k]) : null, finalVsMix: mix ? ang(b.quaternion, [mix.x, mix.y, mix.z, mix.w]) : null, finalVsClip: k ? ang(b.quaternion, CQ[k]) : null }; }
        /* her head pitch + the chest twist, final vs the clip alone (posed on her for this measurement) */
        const metr = () => { rc.scene.updateMatrixWorld(true); const hd = B.Head, hp = B.Hips, s2 = B.Spine2; if (!hd || !hp || !s2) return null; const V = hd.position.constructor;
          const hq = hd.getWorldQuaternion(new Q()), sq = s2.getWorldQuaternion(new Q()), pq = hp.getWorldQuaternion(new Q());
          const f = new V(0, 0, 1).applyQuaternion(hq), up = new V(0, 1, 0).applyQuaternion(hq); const hf = new V(0, 0, 1).applyQuaternion(pq), cf = new V(0, 0, 1).applyQuaternion(sq);
          const yaw = v => Math.atan2(v.x, v.z); let tw = (yaw(cf) - yaw(hf)) * 57.3; tw = ((tw + 540) % 360) - 180;
          return { headPitch: Math.round(Math.asin(Math.max(-1, Math.min(1, f.y))) * 57.3), headUpTilt: Math.round(Math.acos(Math.max(-1, Math.min(1, up.y))) * 57.3), chestTwist: Math.round(tw) }; };
        row.fin = metr(); const saved = {}; for (const n in B) if (B[n]) saved[n] = B[n].quaternion.clone();
        if (CQ) { rc.scene.traverse(o => { if (!o.isBone) return; const k = Object.keys(CQ).find(q => q === o.name); if (k) { if (!saved['__' + o.uuid]) saved['__' + o.uuid] = [o, o.quaternion.clone()]; o.quaternion.fromArray(CQ[k]); } }); row.alone = metr(); }
        if (!(window.__poseMode === 'clip')) for (const k in saved) { if (k.startsWith('__')) saved[k][0].quaternion.copy(saved[k][1]); }
        row.acts = 'act-up w ' + (rc.act[m.clip] ? rc.act[m.clip].up.getEffectiveWeight().toFixed(2) : '?') + ' | Spine2 vs its track: ' + window.__mel.self + ' | OTHER actions on Spine2: ' + (window.__mel.others || 'none'); window.__mel.rows.push(row); } }
    return r0(s, c); };
  window.__poseMode = poseMode; return { hero: (recOf() || {}).def ? recOf().def.id : '?', sk: !!P.sk }; }, [pose]);
console.log('hero', JSON.stringify(info));
await page.evaluate(() => { window.JAX.dt = 1e-5; }); /* frozen: we step it */
const step = dt => page.evaluate(dt => new Promise(res => { const J = window.JAX; J.dt = dt; requestAnimationFrame(() => requestAnimationFrame(() => { J.dt = 1e-5; res(); })); }), dt);
await page.evaluate(sd => { window.JAX.mwpn.go(sd); }, side);
const dur = await page.evaluate(() => { const m = window.JAX.player.mel; return m ? m.dur : .6; });
const span = +arg('span', .45); /* the share of the clip the strip covers (the swing exits early, ~.35-.5) */
for (let k = 0; k < N; k++) { await step(dur * span / N);
  for (const view of ['front', 'side']) { await page.evaluate(v => { const P = window.JAX.player, m = P.mel; const h = (m ? m.h : P.yaw) + (v === 'side' ? Math.PI / 2 : 0); window.__cam = { h }; window.__mel.want = v === 'front' ? 1 : 0; }, view);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.screenshot({ path: path.join(out, `mel_${ch}${skates ? '_sk' : ''}_${body || 'cur'}_${pose}${tag}_${side > 0 ? 'R' : 'L'}_${k}_${view}.png`) }); } }
const rows = await page.evaluate(() => window.__mel.rows);
for (const r of rows) { const f = (n, k) => r[n] ? r[n][k] : '-'; console.log(`${r.clip} u ${r.u}  mixVsClip spine ${f('Spine', 'mixVsClip')}/${f('Spine1', 'mixVsClip')}/${f('Spine2', 'mixVsClip')} neck ${f('Neck', 'mixVsClip')} head ${f('Head', 'mixVsClip')} | finalVsMix spine ${f('Spine', 'finalVsMix')}/${f('Spine1', 'finalVsMix')}/${f('Spine2', 'finalVsMix')} neck ${f('Neck', 'finalVsMix')} head ${f('Head', 'finalVsMix')} Larm ${f('LeftArm', 'finalVsMix')} | final ${JSON.stringify(r.fin)} clipAlone ${JSON.stringify(r.alone)}`); if (r.acts) console.log('   weighted: ' + r.acts); }
await browser.close(); srv.kill();
