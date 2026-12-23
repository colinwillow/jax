// LEAN CODE (docs/SPEED.md): what ships is the same code without its comments. leanJS(text) -> { code, was, now, why }. Used by tools/cfdeploy.mjs on src/*.js + the root scripts; the repo's files are never touched.
// Why: ~15 MB of source, a third of it comments, is downloaded, joined, parsed and KEPT by the phone; and a handful of characters past Latin-1 (arrows, dashes) made the engine hold all of it at 2 bytes a character.
// - Comments go; every line break stays, so 'part:line' in an error report still points at the right line of the repo. Indentation + trailing blanks go. Strings, templates (shaders) and regexes are untouched,
//   except that characters past Latin-1 in them are written \uXXXX (the same string).
// - IT PROVES ITSELF: the result is read again and must give exactly the same tokens (kind + value) as the original, else the original ships and `why` says so.
// Test: node tools/leancode.mjs [--write=<dir>] : every part + the whole joined game; --write puts a playable copy of src/ there.
import { parse, tokenizer } from './vendor/acorn.mjs';
const OPT = { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true, allowHashBang: true };
const esc = s => s.replace(/[^\x00-\xff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const val = t => t.value && t.value.pattern !== undefined ? t.value.pattern + '/' + t.value.flags : t.value;
function read(src) { const toks = [], coms = []; parse(src, { ...OPT, onToken: t => { toks.push(t); }, onComment: (b, x, s, e) => { coms.push([s, e]); } }); return { toks, coms }; }
export function leanJS(src) { const r = { code: src, was: src.length, now: src.length, why: '' }; try {
  const { toks, coms } = read(src), out = []; let at = 0, ti = 0;
  const gap = (a, b) => { /* between two tokens: only what separates them */ let s = '', k = a; while (ci < coms.length && coms[ci][1] <= b) { const [cs, ce] = coms[ci++]; s += src.slice(k, cs) + (src.slice(cs, ce).match(/\r?\n/g) || []).join('') + ' '; k = ce; } s += src.slice(k, b); const nl = (s.match(/\n/g) || []).length; return nl ? '\n'.repeat(nl) : s.length ? (a === 0 || b === src.length ? '' : ' ') : ''; }; let ci = 0;
  for (const t of toks) { if (t.type.label === 'eof') break; if (t.start > at) out.push(gap(at, t.start)); const raw = src.slice(t.start, t.end); out.push(/[^\x00-\xff]/.test(raw) && ['string', 'template', 'regexp'].includes(t.type.label) ? esc(raw) : raw); at = t.end; }
  out.push(gap(at, src.length)); const code = out.join(''), b = read(code).toks; if (b.length !== toks.length) throw new Error('token count ' + toks.length + ' -> ' + b.length);
  for (let i = 0; i < b.length; i++) { const p = toks[i], q = b[i]; if (p.type !== q.type || (val(p) !== val(q) && !(p.type.label === 'regexp' && esc(val(p)) === val(q)))) throw new Error('token ' + i + ' ' + String(val(p)).slice(0, 40) + ' -> ' + String(val(q)).slice(0, 40)); }
  if (code.split('\n').length !== src.split('\n').length) throw new Error('lines moved'); r.code = code; r.now = code.length; } catch (e) { r.why = e.message; } return r; }
/* which files ship lean / are asked for by stamp, the stamp list, the page that names it: one place for the deploy (cfdeploy.mjs) and the test of it (route.mjs --live) */
export const isCode = p => /^src\/[^/]+\.js$/.test(p) || /^(look|gi|kit|nightsky|slice_arch|fx_orbs)\.js$/.test(p);
export const isStamped = p => /^(models|images|textures|audio|animations|ui)\//.test(p) && !/^images\/feedback\//.test(p);
export function stampList(files) { const L = {}; for (const { path, sha } of files) if (isStamped(path)) { const i = path.lastIndexOf('/'), d = path.slice(0, i); (L[d] = L[d] || {})[path.slice(i + 1)] = sha.slice(0, 8); } return L; }
export const stampPage = (html, id) => html.replace("const STAMPS = ''", `const STAMPS = 'assets.json?v=${id}'`);
if (process.argv[1] && process.argv[1].endsWith('leancode.mjs')) { const fs = await import('fs'), path = await import('path'), zlib = await import('zlib'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), w = (process.argv.find(a => a.startsWith('--write=')) || '').slice(8), parts = fs.readFileSync(root + '/src/PARTS.txt', 'utf8').trim().split(/\s+/); if (w) fs.mkdirSync(w, { recursive: true });
  let was = 0, now = 0, z0 = 0, z1 = 0, bad = 0, wide = 0; const t0 = Date.now(), all = []; for (const p of parts) { const s = fs.readFileSync(`${root}/src/${p}.js`, 'utf8'), r = leanJS(s); all.push(r.code); was += r.was; now += r.now; z0 += zlib.gzipSync(s, { level: 9 }).length; z1 += zlib.gzipSync(r.code, { level: 9 }).length; if (r.why) { bad++; console.log('RAW ' + p + ': ' + r.why); } if (/[^\x00-\xff]/.test(r.code)) { wide++; console.log('wide ' + p); } if (w) fs.writeFileSync(`${w}/${p}.js`, r.code); }
  parse(all.join('\n'), OPT); const M = v => (v / 1048576).toFixed(2); console.log(`lean code: ${parts.length} parts, ${M(was)} -> ${M(now)} MB of text, ${M(z0)} -> ${M(z1)} MB zipped, ${bad} shipped raw, ${wide} still wide, joined game parses, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad || wide ? 1 : 0); }
