// node tools/tracks/doc.mjs : writes the tables of docs/NEW_TRACKS.md (between the two marks) out of layouts.mjs
import fs from 'fs'; import * as A from './layouts.mjs'; import { build, check, cuts } from './lib.mjs'; import { times } from './beats.mjs';
const F = new URL('../../docs/NEW_TRACKS.md', import.meta.url), mm = t => (t = Math.round(t), Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')); let o = '';
for (const L of A.ALL) { const r = build(L), c = check(r), T = times(L, r, c.S), at = m => Math.round(m / r.ds) % r.n;
  o += `\n### ${L.name}\n\n${L.tag}. ${(r.len / 1000).toFixed(2)} km, lap ${mm(c.Q.lap)} to ${mm(c.S.lap)}, ${Math.round(Math.min(...r.H))} to ${Math.round(Math.max(...r.H))} m high, road ${L.joust ? '18 m each way, 36 m where they join' : L.hw * 2 + ' m wide'}. Check: ${c.bad.length ? 'FAILS: ' + c.bad.join('; ') : 'passes'}. Picture: \`images/feedback/tracks/${L.id}.jpg\`\n\n`;
  const S = cuts(r, c); if (S.length) o += 'Shortcuts: ' + S.map(q => `${q.name} ${Math.round(q.len)} m, wins ${q.t.toFixed(1)} s`).join('; ') + '.\n\n';
  o += '| | time | height | | what happens |\n|---|---|---|---|---|\n' + L.B.map((b, k) => `| ${k + 1} | ${mm(T[k])} | ${Math.round(r.H[at(b[0])])} m | ${b[1]} | ${b[2]} |`).join('\n') + '\n'; }
const s = fs.readFileSync(F, 'utf8'), a = '<!-- tables -->', b = '<!-- /tables -->'; fs.writeFileSync(F, s.slice(0, s.indexOf(a) + a.length) + '\n' + o + '\n' + s.slice(s.indexOf(b)));
