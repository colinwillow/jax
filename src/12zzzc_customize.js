// ================================================================ CUSTOMIZE (Colin, Dec 23: "choose your character and then you can push a button to customize, rather than having to go into the developer menu"). docs/MENU_FLOW.md
// The big button beside SELECT. It opens the dressing room (12zzs_dressup) for the hero on show; the row at the foot of that room and of the paint shop (12zzw_paintshop) walks between the four
// rooms (CLOTHES / ARMOUR / CAR / GUNS), and DONE comes back here with that hero picked, wearing it. Pad: Y here, START = DONE in there. The rooms take no game input and show no game HUD.
const CUST = { key: 'jax.cz', left: false };
/* which body of the hero on show wears clothes (OF.heroes), null = none yet */
const custBody = () => { const c = CHARS[selIdx]; if (!c) return null; return [c.id, ...hvarDefs(c.id).map(v => v.id)].find(id => OF.heroes[id]) || null; };
function custOn() { return !!(CUST.btn && custBody()); }
function custGo() { if (!selecting || FLOW.step !== 'fighter' || FLOW.busy || CUST.left) return; const id = custBody(); audio();
  if (!id) { CUST.btn.classList.remove('nope'); void CUST.btn.offsetWidth; CUST.btn.classList.add('nope'); try { sfxSet('ui', .4, .6, .7); } catch (e) {} return; }
  CUST.left = true; try { sessionStorage.setItem(CUST.key, id); } catch (e) {} menuShot(CUST.btn, () => navGo('./index.html?sb=dressup&go=1')); }
{ const b = CUST.btn = nbtn('CUSTOMIZE', '', () => custGo(), 'nb'); b.id = 'custbtn'; b.dataset.noshot = '1'; b.innerHTML = '<b><u class="padkey">Y</u>CUSTOMIZE</b><i></i>'; document.getElementById('select').appendChild(b);
  const st = document.createElement('style'); st.textContent = `
  #custbtn { position: absolute; z-index: 4; display: none; --nk: calc(46vw / 640px * 1); width: 46vw; } body.flowfighter #custbtn { display: inline-flex; } #custbtn b { font: inherit; display: inline-flex; align-items: center; gap: .22em; } #custbtn u { text-decoration: none; font-size: .62em !important; } #custbtn.soon { --nbf: 1; }
  body.gpnav[data-fpad=cust] #custbtn { border-image-source: var(--nb-foc) !important; color: #fff !important; } #custbtn.nope { animation: czNope .3s; } @keyframes czNope { 25% { transform: translateX(-7px); } 75% { transform: translateX(7px); } }
  @media (max-aspect-ratio: 1/1) { #flowgo { left: 3vw !important; transform: none !important; width: min(46vw, 300px) !important; } #custbtn { --w: min(47vw, 306px); width: var(--w); height: calc(var(--w) * .331); right: 2.5vw; bottom: calc(env(safe-area-inset-bottom) + 1.7vh); } }
  @media (max-aspect-ratio: 1/1) { body.flowfighter #tdbg { bottom: auto !important; top: calc(env(safe-area-inset-top) + 26px) !important; } } /* (it sat on SELECT's corner) */
  body.mm.mmwide #custbtn, body.mm #custbtn { visibility: hidden; }
  body.czroom > *:not(.maincv):not(#drs):not(#psh):not(#ssh):not(#pause):not(#settings):not(#sandboxes):not(#perf):not(#load):not(#err):not(script):not(style) { display: none !important; }
  .rooms { display: flex; gap: 5px; align-items: stretch; } .rooms button { flex: 1 1 0; min-width: 0; }  .rooms .rm:first-child { flex-grow: 1.25; } .rooms s { display: block; text-decoration: none; font-size: .74em; letter-spacing: .1em; color: #ffc4f4; -webkit-text-stroke: 0; margin-bottom: .25em; } .rooms .done { flex: 1.35 1 0; }`; document.head.appendChild(st);
  /* its words follow the hero; its size (the frame's scale) follows the box */ let was = ''; const tick = () => { if (!selecting) return; const id = custBody(), k = (id || '-') + innerWidth + 'x' + innerHeight; if (k === was) return; was = k; b.classList.toggle('soon', !id); b.lastChild.textContent = id ? 'CLOTHES · PAINT · ARMOUR' : 'SOON'; b.setAttribute('aria-label', id ? 'customize' : 'customize, soon'); if (innerWidth <= innerHeight) b.style.setProperty('--nk', (Math.min(innerWidth * .47, 306) / 640).toFixed(4)); };
  setInterval(tick, 200); setTimeout(tick, 0); }

/* the loading picture still over the room: the pad and the keys wait */
function czCover() { const t = performance.now(); if (t > (CUST.ct || 0)) { CUST.ct = t + 250; const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); CUST.cv = !!(e && e.closest('#load')); } return CUST.cv; }
// ---- THE ROOMS: the same foot row in both, the same way out
const CZROOMS = [['cloth', 'CLOTHES'], ['suit', 'ARMOUR'], ['car', 'CAR'], ['gun', 'GUNS']];
function czGo(k) { if (CUST.left) return; CUST.left = true; navGo(k === 'cloth' ? './index.html?sb=dressup&go=1' : './index.html?sb=paintshop&go=1&kind=' + k); }
function czDone() { if (CUST.left) return; CUST.left = true; try { const id = sessionStorage.getItem(CUST.key) || (DRS.sb ? DRS.hero : null); if (id) { localStorage.setItem('jax.char', id); sessionStorage.removeItem(CUST.key); } } catch (e) {} navGo('./index.html'); }
/* go(k) = this room's own way to a kind (the paint shop needs no reload), at() = the one lit */
function czRow(par, mk, at, go) { const r = document.createElement('div'); r.className = 'rooms'; par.appendChild(r); const B = CZROOMS.map(([k, n]) => { const b = mk(r, 'ns rm', (k === 'cloth' ? '' : '<s>PAINT</s>') + n, () => { if (k !== at()) (go && go(k)) || czGo(k); }); b.dataset.k = 'room.' + k; return [k, b]; }); const d = mk(r, 'ns hot done', 'DONE', czDone); d.dataset.k = 'done'; const ref = () => B.forEach(([k, b]) => b.classList.toggle('on', k === at())); ref(); return { el: r, ref, done: d, btn: B }; }
/* no key reaches the game in a room: they all drive its menu */
function czRoom(act) { document.body.classList.add('czroom'); const K = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Enter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'lb', KeyE: 'rb' };
  addEventListener('keydown', e => { if (selecting || czCover() || document.body.classList.contains('paused') || (e.target && e.target.tagName === 'INPUT') || e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.code)) return; const k = K[e.code]; e.stopImmediatePropagation(); if (k) { e.preventDefault(); document.body.classList.add('gpnav'); act(k); } }, true); }
