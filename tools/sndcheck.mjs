// THE ENERGY SOUND RULE (Colin: a laser blast played on her kick, her slam, the walker's steps): zap / laser / beam sounds belong to ENERGY WEAPONS. Run by tools/check.sh; ~0.1 s.
//   1. an energy set (en_*, gn_*) may only be named by the callers in ALLOW (file: the function it sits in).  2. an energy FILE may only sit in an energy set.
//   3. a synth that falls like a laser (from 200 Hz up, to a third or less) may only sit in SYNTH.  A new energy weapon = add its caller here, with what it is.
import { readFileSync } from 'fs'; import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), parts = readFileSync(path.join(root, 'src/PARTS.txt'), 'utf8').split(/\s+/).filter(Boolean);
const FILE = /^(k_plasma|k_slam|k_zap|gn_(plasma|laser|rail|ray))|laser|zap|beam|blaster/i;   /* files that ARE energy shots, whatever set they are put in */
const ALLOW = {
  '03_fx': ['explode'],                                   /* the plasma grenade's blast (snd 'plasma') */
  '04_enemies': ['updateRobots', 'mechStray', 'mechThink', 'updateKasas', 'updateMechShots'],   /* enemy plasma bolts: the shot + where it lands */
  '04g_aflyer': ['*'], '05zc_clam': ['*'],                /* the armoured flyer's + the clam's plasma shots */
  '05_props': ['nadeStep'],                         /* the plasma grenade */
  '06_audio_input': ['*'],                                /* the sets themselves + sfxGun (the energy guns, called by 05g / 09 / 11 / 12q) */
};
ALLOW['12zzw_wrecks'] = ['wkFire'];   /* a crippled walker's plasma arm going off anywhere */
const SYNTH = { '09e_emp': ['empThoom'], '09_combat': ['sfxSaberHit'], '05v_jetsnd': ['*'] };   /* the EMP, the energy sword, the jet's own weapons */
const S06 = readFileSync(path.join(root, 'src/06_audio_input.js'), 'utf8'), EN = new RegExp('[\'"`](' + [...new Set([...S06.matchAll(/\b(en_\w+): \[/g)].map(m => m[1]))].join('|') + '|gn_)', 'i');
const bad = [], used = new Set(), at = (L, i) => { for (let k = i; k >= 0; k--) { const m = L[k].match(/^(?:async )?function\*? ?([\w$]+)|^(?:const|let) ([\w$]+) = (?:async )?(?:function|\([^)]*\) =>|[\w$]+ =>)/); if (m) return m[1] || m[2]; } return '(top)'; };
const ok = (T, p, fn) => { const a = T[p]; if (a && (a.includes('*') || a.includes(fn))) { used.add(p + ':' + fn); return true; } return false; };
const code = l => l.replace(/\/\*.*?\*\//g, '').replace(/^\s*\/\/.*$/, '').replace(/([;{}\s])\/\/ .*$/, '$1');
const nums = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
for (const p of parts) { const L = readFileSync(path.join(root, 'src', p + '.js'), 'utf8').split('\n'); L.forEach((raw, i) => { const l = code(raw), where = `src/${p}.js:${i + 1}`; let fn = null; const F = () => fn = fn || at(L, i);
  if (EN.test(l) && !ok(ALLOW, p, F())) bad.push(`${where} (${F()}) plays an ENERGY sound: ${l.match(EN)[1]}`);
  if (/sfx(Set|Pick|Sure)\(\s*['"](slam|plasma|plasmaHit)['"]/.test(l)) bad.push(`${where} plays '${RegExp.$2}', a laser under its old name: use sfxSlamX / sfxMelHit, or en_* for an energy weapon`);
  for (const m of l.matchAll(/([\w$]+): \[((?:\s*'[\w/]+',?)+)\s*\]/g)) if (p === '06_audio_input' && !/^(en_|gn_)/.test(m[1])) for (const f of m[2].match(/[\w/]+/g)) if (FILE.test(f)) bad.push(`${where} the set '${m[1]}' holds an energy file: ${f}`);
  /* synths: a direct ramp on this line, or one of the tone helpers with plain numbers */
  const pairs = []; for (const m of l.matchAll(/([\w$]+)\.frequency\.setValueAtTime\(([^,]+),[^;]*;[^;]*?\1\.frequency\.(?:exponential|linear)RampToValueAtTime\(([^,]+),/g)) if (new RegExp('\\b' + m[1].replace('$', '\\$') + ' = [\\w.]*createOscillator').test(l)) pairs.push([m[2], m[3]]);   /* (an oscillator, not a filter over noise) */
  for (const m of l.matchAll(/\b(?:conTone|natGlide|lkdTone)\(\s*(?:'\w+'|t[^,]*),\s*([^,]+),\s*([^,]+),/g)) pairs.push([m[1], m[2]]); for (const m of l.matchAll(/\b(?:jsTone|ballOsc|cineOsc)\(.*?'\w+',\s*([^,]+),\s*([^,]+),/g)) pairs.push([m[1], m[2]]);
  for (const [a, b] of pairs) { if (/[a-z]\w*\s*\*|^\s*f\d?\s*$/i.test(a)) continue; const x = Math.max(...nums(a)), y = Math.min(...nums(b)); if (x >= 200 && y > 0 && x / y >= 3 && !ok(SYNTH, p, F())) bad.push(`${where} (${F()}) a synth that falls like a laser: ${x} -> ${y} Hz`); } }); }
/* 4. a set name nobody defined plays NOTHING, without a word ('splash' was asked for in three parts and silent for days). GAPS = names left open on purpose (none today) */
const GAPS = {}, all = parts.map(p => [p, readFileSync(path.join(root, 'src', p + '.js'), 'utf8')]), known = new Set(), gaps = new Set();
for (const [, s] of all) { for (const m of s.matchAll(/\b(\w+): (?:\['|[1-9]\b)/g)) known.add(m[1]); for (const m of s.matchAll(/\['(\w+)', \d+\]/g)) known.add(m[1]); for (const m of s.matchAll(/SNDS\.(\w+) = |SNDS\['(\w+)'\] = /g)) known.add(m[1] || m[2]); }
for (const [p, s] of all) for (const m of s.matchAll(/sfx(?:Set|Pick|Sure|Run)\('(\w+)'\s*[,)]/g)) if (!known.has(m[1])) { if (GAPS[m[1]]) gaps.add(m[1]); else bad.push(`src/${p}.js plays '${m[1]}', a set that does not exist (silent)`); }
if (process.argv.includes('--list')) console.log([...used].sort().join('\n'));
if (bad.length) { console.error('check FAIL: sounds (tools/sndcheck.mjs; energy sounds are for energy weapons only)\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('energy sounds ok (' + used.size + ' weapon callers)' + (gaps.size ? '; silent names still open: ' + [...gaps].join(', ') : ''));
