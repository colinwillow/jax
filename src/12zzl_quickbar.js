// ================================================================ THE QUICK BAR (Colin, Dec 22: the bottom row on the D-pad). docs/GAMEPAD.md
// The bottom row (robot, goggles, bike, throwables, blades) for a GAMEPAD. While a pad is in use this draws in place of the row; the row itself only turns invisible (its logic,
// its flights and its buttons stay), and comes back the moment the screen is touched. TOUCH IS UNTOUCHED.
//   LEFT / RIGHT steps the icons. UP on the throwables opens their menu: LEFT / RIGHT steps in it and what is lit IS loaded at once (it flies to the grenade slot, 05s tpkPick). UP on the rest
//   turns it on / off (robot out / away, goggles, blades). DOWN = back to the bar, DOWN again = tucked. Nothing pressed for QB.close s = tucked. The first press only raises it.
//   The BIKE shows but is never stepped on (nothing to do with it here: Y gets on it).
// TUCKED = the same strip, small and dim. Drawn only when something changed; moved by transform + opacity alone. Movement and camera are never touched.
// Not while riding (the vehicles own the D-pad), nor in the places with their own D-pad (the hero swap screen eats it in readPad; the cube base and the workshop below).
// Perf GAMEPAD: PAD QUICK BAR ON / OFF (jax.qbar), PAD QUICK BAR PLACE: BOTTOM / LEFT (jax.qbarside; LEFT = a column at the left edge: UP / DOWN steps, RIGHT opens, LEFT closes).
const QB = { on: true, side: 'BOTTOM', st: 'tuck', cur: 'gog', k: 'nade', close: 3, t: 0, own: true, el: null, key: '', L: [], rep: 0, repK: '', n: 0 };
try { QB.on = localStorage.getItem('jax.qbar') !== 'OFF'; if (localStorage.getItem('jax.qbarside') === 'LEFT') QB.side = 'LEFT'; } catch (e) {}
/* is the D-pad ours right now (10c's goggles key and 05s's throwables picker stand back then) */
function qbOwns() { return QB.on && QB.own; }   /* (kept until qbPad says otherwise: a time limit here let one long frame hand UP to the goggles too) */
/* the pause card's line (06b gpCardText) */
function qbCard() { return QB.on ? ['D-PAD', QB.side === 'LEFT' ? 'the quick bar (up / down: step, right: use / open, left: back)' : 'the quick bar (left / right: step, up: use / open, down: back)'] : ['D-PAD UP', 'goggles (hold: throwables)']; }
const qbSeen = id => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' ? e : null; };
const qbSvg = e => { const s = e && [...e.querySelectorAll('svg')].find(q => getComputedStyle(q).display !== 'none'); return s ? s.outerHTML : ''; };
/* the row as it is now: [id, name, icon, state word, on, what UP does] */
function qbList() { const L = []; let e;
  if ((e = qbSeen('hbsum'))) { const out = HB.on || HBS.st === 'out' || HBS.st === 'sit', busy = hbBusy(); L.push(['bot', 'ROBOT', qbSvg(e), busy ? '...' : out ? 'OUT' : 'AWAY', out || busy, out ? 'PUT AWAY' : 'CALL OUT']); }
  if ((e = qbSeen('gog'))) L.push(['gog', 'GOGGLES', qbSvg(e), GOG.on ? 'ON' : 'OFF', GOG.on, GOG.on ? 'TURN OFF' : 'TURN ON']);
  if ((e = qbSeen('vcbbtn'))) L.push(['bike', 'BIKE', qbSvg(e), 'READY', false, '']);
  if ((e = qbSeen('thrpick'))) { const k = TPK_K[THR.cur] ? THR.cur : 'nade'; L.push(['thr', TPK_K[k].n, tpkSvg(k, 24), tpkFmt(tpkCount(k)), k !== 'nade', 'CHOOSE']); }
  if ((e = qbSeen('skbtn'))) { const on = e.classList.contains('on'); L.push(['sk', rideName(), qbSvg(e), on ? 'ON' : 'OFF', on, on ? 'TAKE OFF' : 'PUT ON']); }
  if ((e = qbSeen('suitbtn'))) L.push(['suit', 'ARMOUR', qbSvg(e), US.on ? 'ON' : 'OFF', US.on, US.on ? 'FOLD AWAY' : 'PUT ON']);
  return L; }
function qbMake() { const st = document.createElement('style'); st.textContent = HUDL.ids.map(id => 'body.qbon #' + id).join(', ') + ' { visibility: hidden !important; pointer-events: none !important; }'
  + ' #qbar { --u: calc(var(--dk, 1) * var(--fit, 1)); position: fixed; z-index: 6; display: none; pointer-events: none; gap: calc(4px * var(--u)); transition: transform .16s ease-out, opacity .16s ease-out; font-family: system-ui, sans-serif; } body.qbon #qbar { display: flex; } body.selecting #qbar, body.film #qbar { display: none !important; }'
  + ' #qbar.B { left: 50%; bottom: 0; transform: scale(1) translateX(-50%); transform-origin: 0 100%; } #qbar.L { left: 0; top: var(--ly, 50%); flex-direction: column; transform: scale(1); transform-origin: 0 50%; }'
  + ' #qbar.B.tuck { transform: scale(.52) translateX(-50%); opacity: .42; } #qbar.L.tuck { transform: scale(.52); opacity: .42; }'
  + ' #qbar .q { position: relative; width: calc(62px * var(--u)); height: calc(52px * var(--u)); box-sizing: border-box; border: 1px solid rgba(255,255,255,.34); background: linear-gradient(180deg, rgba(255,255,255,.10), rgba(255,255,255,0) 55%), rgba(12,14,22,.62); box-shadow: inset 0 1px 0 rgba(255,255,255,.18); color: rgba(255,214,244,.92); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(3px * var(--u)); }'
  + ' #qbar.B .q { border-bottom: 0; border-radius: calc(16px * var(--u)) calc(16px * var(--u)) 0 0; } #qbar.L .q { border-left: 0; border-radius: 0 calc(16px * var(--u)) calc(16px * var(--u)) 0; }'
  + ' #qbar svg { display: block; width: calc(24px * var(--u)) !important; height: calc(24px * var(--u)) !important; } #qbar svg:not([fill]):not([style]):not(.lic) { fill: currentColor; } #qbar b { font: 800 calc(9px * var(--u))/1 system-ui, sans-serif; letter-spacing: .08em; }'
  + ' #qbar .q.on { color: #bff8ff; border-color: #36eeff; background: linear-gradient(180deg, rgba(54,238,255,.34), rgba(54,238,255,.10)), rgba(12,14,22,.62); } #qbar .q.dim { opacity: .5; }'
  /* the lit one: a thick white edge with the pink round it, a step out of the row, its name + what the press does */
  + ' #qbar.up .q.hi { color: #fff; border: calc(2.5px * var(--u)) solid #fff; box-shadow: 0 0 0 calc(2px * var(--u)) #ff2fc4, 0 0 calc(14px * var(--u)) rgba(255,47,196,.75); z-index: 2; } #qbar.B.up .q.hi { transform: translateY(calc(-6px * var(--u))); border-bottom: 0; } #qbar.L.up .q.hi { transform: translateX(calc(6px * var(--u))); border-left: 0; }'
  + ' #qbar .cap { position: absolute; white-space: nowrap; padding: calc(5px * var(--u)) calc(9px * var(--u)); border-radius: calc(9px * var(--u)); background: rgba(9,10,18,.86); border: 1px solid rgba(255,255,255,.22); color: #fff; font: 800 calc(11px * var(--u))/1 system-ui, sans-serif; letter-spacing: .06em; display: none; } #qbar .cap i { font-style: normal; color: #36eeff; margin-left: calc(7px * var(--u)); }'
  + ' #qbar.up .q.hi .cap { display: block; } #qbar.B .cap { bottom: calc(100% + 9px * var(--u)); } #qbar.L .cap { left: calc(100% + 10px * var(--u)); top: 50%; transform: translateY(-50%); }'
  + ' #qbar .tray { position: absolute; display: flex; gap: calc(5px * var(--u)); padding: calc(6px * var(--u)); border-radius: calc(14px * var(--u)); background: rgba(9,10,18,.86); border: 1px solid rgba(255,255,255,.22); } #qbar.B .tray { bottom: calc(100% + 11px * var(--u)); } #qbar.L .tray { left: calc(100% + 12px * var(--u)); top: 50%; transform: translateY(-50%); flex-direction: column; }'
  + ' #qbar .c { box-sizing: border-box; width: calc(60px * var(--u)); height: calc(54px * var(--u)); border-radius: calc(10px * var(--u)); border: 1px solid rgba(255,255,255,.2); color: rgba(255,255,255,.85); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(3px * var(--u)); } #qbar.L .c { flex-direction: row; width: calc(118px * var(--u)); height: var(--ch, calc(38px * var(--u))); justify-content: flex-start; padding: 0 calc(8px * var(--u)); gap: calc(7px * var(--u)); }'
  + ' #qbar .c b { font-size: calc(8.5px * var(--u)); letter-spacing: .04em; } #qbar .c u { text-decoration: none; font: 800 calc(9px * var(--u))/1 system-ui, sans-serif; color: #36eeff; } #qbar.L .c u { margin-left: auto; } #qbar .c.no { opacity: .35; } #qbar .c.hi { color: #fff; border: calc(2.5px * var(--u)) solid #fff; background: rgba(255,47,196,.3); box-shadow: 0 0 0 calc(2px * var(--u)) #ff2fc4; }';
  document.head.appendChild(st); const el = QB.el = document.createElement('div'); el.id = 'qbar'; document.body.appendChild(el); }
/* LEFT: the column between the health block and the MUSIC button, shrunk if they leave it less than it needs */
function qbFit() { if (QB.side !== 'LEFT') { QB.el.style.setProperty('--fit', 1); return; } const dk = +document.documentElement.style.getPropertyValue('--dk') || 1, r = id => { const e = qbSeen(id); return e ? e.getBoundingClientRect() : null; }, h = r('hudstack'), m = r('bbxbtn'), W = innerWidth, H = innerHeight;
  const top = h && h.left < W * .3 && h.top < H * .5 ? h.bottom + 8 : 60, bot = m && m.left < W * .3 && m.top > H * .5 ? m.top - 8 : H - 20, n = QB.L.length, need = (n * 52 + (n - 1) * 4) * dk, fit = Math.min(1, Math.max(.6, (bot - top) / need)); QB.lim = [top, bot];
  QB.el.style.setProperty('--fit', fit.toFixed(3)); QB.el.style.setProperty('--ly', Math.round(Math.max(top, Math.min((top + bot - need * fit) / 2, bot - need * fit))) + 'px'); }
function qbDraw() { if (!QB.el) qbMake(); const L = QB.L, left = QB.side === 'LEFT', key = QB.st + QB.side + QB.cur + QB.k + BOARD.kind + (QB.st === 'sub' ? tpkKinds().map(tpkCount) : '') + L.map(q => q[0] + q[1] + q[3] + q[4]) + innerWidth + 'x' + innerHeight; if (key === QB.key) return; QB.key = key; QB.n++;
  const go = left ? '▶' : '▲'; QB.el.className = (left ? 'L' : 'B') + (QB.st === 'tuck' ? ' tuck' : ' up');
  QB.el.innerHTML = L.map(([id, name, svg, word, on, act]) => { const hi = QB.st !== 'tuck' && id === QB.cur; let more = '';
    if (hi && id === 'thr' && QB.st === 'sub') more = '<div class="tray">' + tpkKinds().map(k => '<div class="c' + (k === QB.k ? ' hi' : '') + (tpkCount(k) > 0 ? '' : ' no') + '" data-k="' + k + '">' + tpkSvg(k, 22) + '<b>' + TPK_K[k].n.replace('PLANT POD', 'PLANT') + '</b><u>' + tpkFmt(tpkCount(k)) + '</u></div>').join('') + '</div>';
    else if (hi && id === 'sk' && QB.st === 'sub') more = rideTray(); /* (05zw) BLADES / HOVER / SKATE */
    else if (hi) more = '<div class="cap">' + name + '<i>' + go + ' ' + act + '</i></div>';
    return '<div class="q' + (on ? ' on' : '') + (hi ? ' hi' : '') + (id === 'bike' ? ' dim' : '') + '">' + svg + '<b>' + word + '</b>' + more + '</div>'; }).join(''); qbFit();
  const T = QB.el.querySelector('.tray'); if (T) { const [a, b] = left ? QB.lim : [8, innerWidth - 8]; let r = T.getBoundingClientRect(); if (left && r.height > b - a) { const n = T.children.length; T.style.setProperty('--ch', Math.floor(T.firstChild.offsetHeight - (r.height - (b - a)) / n) + 'px'); r = T.getBoundingClientRect(); }
    const v = left ? [r.top, r.bottom] : [r.left, r.right], d = Math.max(0, a - v[0]) - Math.max(0, v[1] - b); if (d) T.style[left ? 'marginTop' : 'marginLeft'] = Math.round(left ? d : d * 2) + 'px'; } }   /* never off the screen's edge, LEFT: never over the health block / MUSIC (a centred flex child moves by half its margin) */
function qbStep(d) { const S = QB.L.filter(q => q[0] !== 'bike'); if (!S.length) return; const i = S.findIndex(q => q[0] === QB.cur); QB.cur = S[i < 0 ? 0 : (i + d + S.length) % S.length][0]; try { sfxSet('ui', .35, 1.1, 1.2); } catch (e) {} }
/* in the menu: the next kind she has any of, loaded at once */
function qbKind(d) { const K = tpkKinds(), n = K.length; let i = Math.max(0, K.indexOf(QB.k)); for (let s = 0; s < n; s++) { i = (i + d + n) % n; if (tpkCount(K[i]) > 0) break; } if (K[i] === QB.k) { try { sfxSet('ui', .35, .6, .65); } catch (e) {} return; }
  QB.k = K[i]; qbDraw(); tpkPick(QB.k, QB.el.querySelector('.c.hi')); }
function qbGo() { if (QB.cur === 'thr') { QB.k = TPK_K[THR.cur] ? THR.cur : 'nade'; QB.st = 'sub'; try { sfxSet('ui', .5, 1.3, 1.4); } catch (e) {} }
  else if (QB.cur === 'bot') hbTap(); else if (QB.cur === 'gog') gogSet(!GOG.on); else if (QB.cur === 'suit') usSet(!US.on); else if (QB.cur === 'sk') { const b = document.getElementById('skbtn'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false, cancelable: true })); } QB.lt = 0; }
/* (06 readInput, once a frame while a pad is in use) */
function qbPad(g, ride) { if (!QB.on) return; const now = performance.now(); QB.own = !ride && !(typeof CBX !== 'undefined' && CBX.on) && !(typeof DEP !== 'undefined' && DEP.pad);
  if (!QB.own) { if (QB.st !== 'tuck') QB.st = 'tuck'; qbShow(now); return; }
  const left = QB.side === 'LEFT', B = left ? [12, 13, 15, 14] : [14, 15, 12, 13];   /* back, on, open, close */ let hit = B.map(b => g.hit(b)), any = hit.some(Boolean);
  if (QB.st === 'bar') { const h = g.held(B[0]) ? 0 : g.held(B[1]) ? 1 : -1; if (h < 0) QB.rep = 0; else if (hit[h] || !QB.rep) QB.rep = now + 420; else if (now > QB.rep) { QB.rep = now + 150; hit[h] = any = true; } } else QB.rep = 0;   /* held = it keeps stepping (the bar only: in the menu every step loads something) */
  { const h = QB.st === 'bar' && QB.cur === 'sk' && g.held(B[2]); if (!h) QB.up = 0; else if (!QB.up) QB.up = now; else if (now - QB.up > 420) { QB.st = 'sub'; QB.t = now; QB.lt = 0; QB.up = 0; } } /* (05zw) UP held on the skates = which ride */
  if (any) { QB.lt = 0; if (QB.st === 'tuck') { if (!hit[3]) { QB.L = qbList(); if (!QB.L.some(q => q[0] === QB.cur)) qbStep(1); QB.st = 'bar'; try { sfxSet('ui', .4, .95, 1); } catch (e) {} } }
    else if (hit[3]) { QB.st = QB.st === 'sub' ? 'bar' : 'tuck'; try { sfxSet('ui', .35, .8, .85); } catch (e) {} } else if (QB.st === 'sub') { const d = hit[0] ? -1 : hit[1] ? 1 : 0; if (d) { if (QB.cur === 'sk') rideStep(d); else qbKind(d); } } else if (hit[2]) qbGo(); else qbStep(hit[0] ? -1 : 1); QB.t = now; }
  if (QB.st !== 'tuck' && now - QB.t > QB.close * 1000) QB.st = 'tuck'; qbShow(now); }
function qbShow(now) { if (!QB.lt || now - QB.lt > (QB.st === 'tuck' ? 500 : 120)) { QB.lt = now; QB.L = qbList(); if (QB.st === 'sub' && !QB.L.some(q => q[0] === QB.cur)) QB.st = 'bar'; if (QB.L.length) qbDraw(); }
  else if (QB.st !== QB.dst) qbDraw(); QB.dst = QB.st; const on = QB.L.length > 0; if (on !== QB.vis) { QB.vis = on; document.body.classList.toggle('qbon', on); } }
/* no pad in use any more (a touch, the keyboard, unplugged): the row is back */
function qbHide() { if (!QB.vis && QB.st === 'tuck') return; QB.vis = false; QB.st = 'tuck'; QB.lt = 0; document.body.classList.remove('qbon'); }
setInterval(() => { if (QB.vis && !(QB.on && TPS.pad)) qbHide(); }, 200);
setTimeout(() => { if (window.JAX) window.JAX.qbar = { QB, list: qbList, owns: qbOwns, cur: () => THR.cur }; if (typeof perfRow !== 'function') return; const row = (lb, go) => { const b = document.createElement('button'); b.textContent = lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(); b.textContent = lb(); }); perfRow('GAMEPAD', b); };
  row(() => 'PAD QUICK BAR: ' + (QB.on ? 'ON (the D-pad works the bottom row)' : 'OFF (D-pad UP = goggles, held = throwables)'), () => { QB.on = !QB.on; qbHide(); try { localStorage.setItem('jax.qbar', QB.on ? 'ON' : 'OFF'); } catch (e) {} });
  row(() => 'PAD QUICK BAR PLACE: ' + (QB.side === 'LEFT' ? 'LEFT (a column: UP / DOWN steps, RIGHT opens)' : 'BOTTOM (a row: LEFT / RIGHT steps, UP opens)'), () => { QB.side = QB.side === 'LEFT' ? 'BOTTOM' : 'LEFT'; QB.key = ''; QB.lt = 0; try { localStorage.setItem('jax.qbarside', QB.side); } catch (e) {} }); }, 60);
