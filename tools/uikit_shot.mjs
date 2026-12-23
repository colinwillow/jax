// THE UI KIT's board in a bare page (08l + 08m only, no game): node tools/uikit_shot.mjs out.png [WxH] [js run after the board] ; about 5 s. docs/UI_KIT.md
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), [out, vp = '390x844', js = '', mode = 'board'] = process.argv.slice(2), [w, h] = vp.split('x').map(Number);
const src = f => fs.readFileSync(path.join(root, 'src/' + f), 'utf8'), page = `<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#4a2f6e"><script type=module>const BUILD=1, MNSCR=[], audio=()=>null, OUT=()=>null, mnavCardOpen=()=>{}, gpCardText=()=>'';
${src('08l_neonbtn.js')}
${src('08m_uikit.js')}
window.EV = s => eval(s); ${mode === 'board' ? 'uiBoard();' : ''}</script>`;
const sv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(page); } fs.readFile(path.join(root, u), (e, d) => { r.statusCode = e ? 404 : 200; r.end(d); }); }).listen(0);
const b = await chromium.launch(), pg = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true })).newPage(); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => /warn|error/.test(m.type()) && console.log(m.text()));
await pg.goto('http://localhost:' + sv.address().port + '/'); await pg.waitForFunction(() => document.documentElement.classList.contains('uk') || !document.getElementById('ukboard'), null, { timeout: 15000 }); if (js) console.log(await pg.evaluate(s => EV(s), js)); await pg.waitForTimeout(600);
await pg.screenshot({ path: out, fullPage: false }); await b.close(); sv.close();
