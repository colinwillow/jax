// ================================================================ THE ONE BUTTON (Colin, Dec 23: "some of the menu buttons are like the old button style ... some aren't even image buttons at all"). docs/MENU_FLOW.md
// Every button on a player's screen wears the PANEL art (images/ui/menu/panel/*: the pink corner, the cyan edge, the hash marks). The frame is that art redrawn as lines, stretched by its middle
// (border-image), so it fits any size and stays sharp; the words are live text in one typeface (fonts/chakra-petch-700i.woff2, the art's own cut corners).
//   A NEW BUTTON: class "nb" (big, one main action) or "ns" (small: chips, rows, tabs). States: .hot = the main one, .on = chosen, .soon / .no = not yet, .gpf / .foc = the gamepad's.
//   AN OLD SCREEN: one row in NBSKIN below ([selector, 'nb' | 'ns', size]); no other CSS for its frame. nbtn() makes one. Nothing else in the game draws a button frame.
const NBFONT = "'JaxPanel', system-ui, sans-serif";
/* [edge, corner + hashes, slab, dark, dark 2] */
const NBK = { base: ['#19e6ee', '#ff10d8', '#10ecf6', '#04090c', '#0a1c20'], hot: ['#ff4fe0', '#ff10d8', '#10ecf6', '#1c0420', '#4a0a4a'], on: ['#ffffff', '#ffffff', '#10ecf6', '#8a0a78', '#e010be'],
  foc: ['#c6ff2e', '#ff10d8', '#c6ff2e', '#142204', '#3c5c0a'], soon: ['#6d6a86', '#4a4660', '#5c5876', '#15131f', '#1f1c2c'] };
/* the big frame: 640 x 212, the plates' own box */
function nbFrame(k) { const [l, a, b, d0, d1] = NBK[k], o = 'M37 8H557L531 37H597L605 47L589 101L585 137L553 172H333L301 205H68L50 182V28Z';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="212" viewBox="0 0 640 212"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + d0 + '"/><stop offset="1" stop-color="' + d1 + '"/></linearGradient></defs>'
    + '<path d="' + o + '" fill="' + d0 + '" stroke="#041417" stroke-width="11" stroke-linejoin="round"/><path d="' + o + '" fill="url(#g)" stroke="' + l + '" stroke-width="4.5" stroke-linejoin="round"/>'
    + '<path d="M53 32L77 14H412L398 35H104L84 54V76L67 95V136L53 142Z" fill="' + a + '"/><path d="M415 14H511L489 35H400Z" fill="' + b + '"/><path d="M516 14H545L526 34H496Z" fill="#081014"/>'
    + '<path d="M597 41H107L88 58V80L70 97V168H325L331 165" fill="none" stroke="' + l + '" stroke-opacity=".62" stroke-width="2.5"/><path d="M53 181H115L103 199H70Z" fill="#12333b"/><path d="M53 179H116" stroke="' + l + '" stroke-opacity=".5" stroke-width="2"/>'
    + [132, 171, 219, 254, 289].map(x => '<path d="M' + x + ' 174H' + (x + 25) + 'L' + (x + 4) + ' 197H' + (x - 21) + 'Z" fill="' + a + '"/>').join('') + '</svg>'; }
/* the small one: the same edge, cut corners and pink corner, no hashes (they would eat a 36 px button) */
function nbSmall(k) { const [l, a, , d0, d1] = NBK[k], o = 'M4 4H188L197 14V44L184 56H16L4 45Z';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60" viewBox="0 0 200 60"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + d0 + '"/><stop offset="1" stop-color="' + d1 + '"/></linearGradient></defs>'
    + '<path d="' + o + '" fill="url(#g)" stroke="#041417" stroke-width="6" stroke-linejoin="round"/><path d="' + o + '" fill="none" stroke="' + l + '" stroke-width="3" stroke-linejoin="round"/><path d="M7.5 7.5H38L32 13H17L13 17V27L7.5 32Z" fill="' + a + '"/></svg>'; }
/* [selector, kind, the frame's size (nb: its height in px where it is drawn 1:1; ns: the same)] */
const NBSKIN = [
  ['.nb', 'nb', 0], ['.ns', 'ns', 40],
  ['#psh .tabs button', 'ns', 34], ['#psh .act button', 'ns', 34], ['#psh .chip', 'ns', 34], ['#psh .card', 'ns', 34],
  ['#sandboxes .sbx', 'ns', 56], ['#sandboxes .sbrc', 'ns', 40], ['#sbclose', 'ns', 40], ['#sbnav .sbbk', 'ns', 40],
];
{ const st = document.createElement('style'), url = s => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")', I = ' !important', K = Object.keys(NBK);
  let c = "@font-face { font-family: 'JaxPanel'; src: url(./fonts/chakra-petch-700i.woff2) format('woff2'); font-weight: 100 900; font-style: normal italic; font-display: swap; } :root { " + K.map(k => '--nb-' + k + ': ' + url(nbFrame(k)) + '; --ns-' + k + ': ' + url(nbSmall(k)) + ';').join(' ') + ' }';
  for (const [s, t, h] of NBSKIN) { const b = t === 'nb', w = b ? [90, 110, 90, 345] : [20, 24, 20, 42], u = b ? 212 : 60, src = k => 'border-image-source: var(--' + t + '-' + k + ')' + I + ';', st2 = q => s.split(',').map(x => q.split(',').map(y => x.trim() + y).join(', ')).join(', ');
    c += '\n' + s + ' { ' + (h ? '--nk: calc(' + (h / u).toFixed(4) + ' * var(--dk, 1));' : '') + ' background: none' + I + '; border: 1px solid transparent' + I + '; border-radius: 0' + I + '; box-shadow: none' + I + '; clip-path: none' + I + '; outline: none' + I + '; border-image-slice: ' + w.join(' ') + ' fill' + I + '; border-image-width: ' + w.map(x => 'calc(' + x + 'px * var(--nk, .3))').join(' ') + I + '; border-image-repeat: stretch' + I + '; ' + src('base')
      + ' font-family: ' + NBFONT + I + '; font-style: italic' + I + '; font-weight: 700' + I + '; color: #1ff0fa; text-shadow: 0 2px 0 rgba(0,0,0,.7)' + I + '; -webkit-text-stroke: .025em currentColor; }'
      + '\n' + st2('.hot, .warn, .pk'.replace(/ /g, '')) + ' { ' + src('hot') + ' color: #fff' + I + '; }\n' + st2('.on,.sel') + ' { ' + src('on') + ' color: #fff' + I + '; }\n' + st2('.soon,.no') + ' { ' + src('soon') + ' color: #a8a3bd' + I + '; }'
      + '\n' + st2('.gpf').split(', ').map(x => 'body.gpnav ' + x).join(', ') + ', ' + st2('.foc') + ' { ' + src('foc') + ' color: #fff' + I + '; }'; }
  c += `
  .nb { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(6px * var(--nk) / .3); box-sizing: border-box; cursor: pointer; padding: calc(34px * var(--nk)) calc(56px * var(--nk)) calc(40px * var(--nk)) calc(66px * var(--nk)); font-size: calc(68px * var(--nk)); line-height: .95; letter-spacing: .01em; -webkit-tap-highlight-color: transparent; }
  .nb i { font-size: calc(24px * var(--nk)); line-height: 1; letter-spacing: .1em; color: #ffc4f4; -webkit-text-stroke: 0; white-space: nowrap; } .nb:active, .ns:active { transform: scale(.96); }
  .padkey { display: none; } body.padon .padkey { display: inline-grid; place-items: center; min-width: 1.5em; height: 1.5em; border-radius: .8em; background: #c6ff2e; color: #101804; font: 900 .8em/1 system-ui, sans-serif; font-style: normal; -webkit-text-stroke: 0; text-shadow: none; }
  #sandboxes button { line-height: 1.1; } #sandboxes .sbx { letter-spacing: .06em; font-size: 16px; padding: 12px 18px 13px 24px; } #sandboxes .sbx.sbf { padding-right: 58px; } #sandboxes .sbx small { font-family: system-ui, sans-serif; font-style: normal; -webkit-text-stroke: 0; font-size: 12px; } #sandboxes .sbrc { padding: 11px 16px; font-size: 13px; }
  #sandboxes .hd { font-family: ` + NBFONT + `; letter-spacing: .1em; } #sbclose, #sbnav .sbbk { padding: 11px 18px; font-size: 14px; } #sandboxes .gpf { scroll-margin: 90px 0; }
  html.dk #sandboxes .card { width: calc(520px * var(--dk)); font-size: calc(12px * var(--dk)); } html.dk #sandboxes .sbx { font-size: calc(17px * var(--dk)); } html.dk #sandboxes .sbx small { font-size: calc(12.5px * var(--dk)); }
  body.gpnav #perf .gpf, body.gpnav #locker .gpf { outline: 3px solid #c6ff2e !important; outline-offset: 1px; box-shadow: 0 0 0 5px #000 !important; } #perf .gpf { scroll-margin: 190px 0 40px; }`;
  st.textContent = c; document.head.appendChild(st); }
/* one button: nbtn('CUSTOMIZE', 'clothes · paint', f, 'nb') */
function nbtn(label, small, f, cls = 'ns') { const b = document.createElement('button'); b.className = cls; b.innerHTML = '<b style="font:inherit">' + label + '</b>' + (small ? '<i>' + small + '</i>' : ''); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { audio(); } catch (er) {} f(b); }); return b; }
