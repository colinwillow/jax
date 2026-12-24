// ================================================================ WHAT SHE HAS (docs/BACKPACK.md). Colin: "In multiplayer you're not going to just start with all this stuff ... in the main game you get the thing and then you have it."
// One table: a row per kind of place, a column per thing. The game's code asks it (havHas): the button, the key, the gamepad and the touch all stop at the same line, so a thing that is not
// there cannot be used by a hidden key either. CHANGE IT HERE:   1 = she has it from the start   'earn' = not shown at all until she finds or buys it (havGive)   0 = never there
var HAV = { all: (() => { try { return localStorage.getItem('jax.allthings') === '1'; } catch (e) { return false; } })(), m: '', got: {}, n: { no: 0, give: 0 },
  M: {
    /*                      robot         goggles     car (bike, jet)  balls      blades, boards   armour          boom box */
    city:   { t: 'THE CITY AND THE ALLEY', bot: 1, gog: 1, car: 1, balls: 1, blades: 1, suit: 1, box: 1, keep: 1 },   /* keep: what she earns here stays hers (saved). In the others it is gone after the match */
    battle: { t: 'BATTLEGROUND', bot: 1, gog: 0, car: 1, balls: 1, blades: 1, suit: 'earn', box: 0 },   /* armour: bought in the match (12zzzzz_bgtoys, 15 chips) or an OVERSHIELD picked up */
    fight:  { t: 'FIGHT ON FOOT', bot: 0, gog: 0, car: 0, balls: 1, blades: 0, suit: 0, box: 0 },
    ball:   { t: 'BALL GAME', bot: 0, gog: 0, car: 0, balls: 0, blades: 1, suit: 0, box: 0 },
    race:   { t: 'RACE', bot: 0, gog: 0, car: 0, balls: 1, blades: 0, suit: 0, box: 0 },   /* balls: the round throw button is part of the race. The car she sits in is not hers to throw or fold */
    blades: { t: 'BLADE RACE', bot: 0, gog: 0, car: 0, balls: 0, blades: 1, suit: 0, box: 0 },
    test:   { t: 'TEST ROOM', bot: 1, gog: 1, car: 1, balls: 1, blades: 1, suit: 1, box: 1 } },
  /* the things in the order of the row: [name, its buttons] */
  T: { bot: ['ROBOT', ['hbsum']], gog: ['GOGGLES', ['gog']], car: ['CAR', ['vcbbtn', 'vcbjet']], balls: ['BALLS', ['thrpick', 'bombbtn']], blades: ['BLADES', ['skbtn']], suit: ['ARMOUR', ['suitbtn']], box: ['BOOM BOX', ['bbxbtn']] },
  CITY: ['street', 'nightalley', 'world'], FIGHT: ['chipfight', 'territory', 'cubepaint', 'cubebase'], RACE: ['cuberace', 'cubetrack'] };
try { HAV.got = JSON.parse(localStorage.getItem('jax.things') || '{}') || {}; } catch (e) {}
function havMode() { const q = new URLSearchParams(location.search), sb = q.get('sb') || '', on = k => q.has(k) && q.get(k) !== '0';
  if (typeof ARN !== 'undefined' && ARN && ARN.on) return 'ball'; if (on('derby') || on('skatetown')) return 'blades'; if (on('bat') || on('two') || on('mom') || sb === 'battle' || sb === 'mother') return 'battle';
  if (on('race') || on('fun') || on('peak') || HAV.RACE.includes(sb) || document.body.classList.contains('rcm') || typeof NET !== 'undefined' && NET.on && NET.mode === 'race') return 'race';
  if (typeof FIGHT !== 'undefined' && FIGHT.on || HAV.FIGHT.includes(sb) || typeof NET !== 'undefined' && NET.on && NET.vs) return 'fight';
  return !SBNOW && !sb && !q.has('zone') || HAV.CITY.includes(sb) ? 'city' : 'test'; }
/* THE question. Before this part has run (boot) everything is there, as it was */
function havHas(id) { if (!HAV || HAV.all) return true; const m = HAV.m || (HAV.m = havMode()), v = HAV.M[m][id]; return v === 'earn' ? !!(HAV.got[m] && HAV.got[m][id]) : v !== 0; }
/* may this button be in the row at all */
function havBtn(b) { if (HAV) for (const id in HAV.T) if (HAV.T[id][1].includes(b)) return havSee(id); return true; }
const havSee = id => havHas(id) && (id !== 'suit' || usCan());   /* (a hero without a suit has no such button) */
function havSave() { const o = {}; for (const m in HAV.got) if (HAV.M[m] && HAV.M[m].keep) o[m] = HAV.got[m]; try { localStorage.setItem('jax.things', JSON.stringify(o)); } catch (e) {} }
/* the buttons of what is not there are gone (display none: the row closes up, the quick bar has no such tile) */
{ const st = document.createElement('style'); st.textContent = Object.keys(HAV.T).map(k => HAV.T[k][1].map(i => 'html body.nohav-' + k + ' #' + i + '#' + i + '#' + i).join(', ')).join(', ') + ' { display: none !important; }'; document.head.appendChild(st); }
function havIcon(id) { const b = document.getElementById(HAV.T[id][1][0]), s = b && [...b.querySelectorAll('svg')].find(q => q.style.display !== 'none'); return s ? s.outerHTML : id === 'box' ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 8h18v11H3zM7 8V5h10v3h-2V6.800H9V8zM8 11a2.600 2.600 0 1 0 .01 0zM16 11a2.600 2.600 0 1 0 .01 0z" fill-rule="evenodd"/></svg>' : ''; }
/* what she was using and is not allowed here goes away by itself */
function havOff(id) { try { if (id === 'gog') gogSet(false); else if (id === 'bot') { if (HBS.st === 'out' || HBS.st === 'sit') { const k = localStorage.getItem('jax.hbout'); hbStow(); if (k != null) localStorage.setItem('jax.hbout', k); } } else if (id === 'suit') { if (US.on) usSet(false); } else if (id === 'blades') { CSK.on = false; } else if (id === 'box') { if (BBG.st === 'open') bbgFold(); } else if (id === 'balls') { QN.held = false; thrLoad('nade', true); } } catch (e) {} }
function havTick() { if (!player) return; const m = havMode(); if (m !== HAV.m && HAV.m && !HAV.M[HAV.m].keep) delete HAV.got[HAV.m]; HAV.m = m; let k = ''; for (const id in HAV.T) k += (havHas(id) ? 1 : 0) + (havSee(id) ? 'a' : 'b'); if (k === HAV.k) return; HAV.k = k; for (const id in HAV.T) { document.body.classList.toggle('nohav-' + id, !havSee(id)); if (!havHas(id)) havOff(id); } }
setInterval(havTick, 250);
/* where a new thing flies to: the backpack, or its own place in the row */
function havTo(id) { for (const i of ['bpkbtn', ...HAV.T[id][1]]) { const e = document.getElementById(i); if (e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden') { const r = e.getBoundingClientRect(); if (r.width) return [e, r.left + r.width / 2, r.top + r.height / 2]; } } return [null, innerWidth / 2, innerHeight - 30]; }
/* SHE GETS IT: hers from now on; its picture comes off her, over and into the pack, which jumps once. false = it can't be earned here, or she has it */
function havGive(id, show = true) { const m = HAV.m || (HAV.m = havMode()); if (!HAV.T[id] || HAV.M[m][id] !== 'earn' || HAV.got[m] && HAV.got[m][id]) return false; (HAV.got[m] = HAV.got[m] || {})[id] = 1; HAV.n.give++; if (HAV.M[m].keep) havSave(); HAV.k = ''; havTick(); if (show) havFly(id); return true; }
function havFly(id) { try { const v = new THREE.Vector3(player.pos.x, player.pos.y + 1.3, player.pos.z).project(camera), ok = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, x0 = ok ? (v.x + 1) / 2 * innerWidth : innerWidth / 2, y0 = ok ? (1 - v.y) / 2 * innerHeight : innerHeight * .5;
    const f = document.createElement('div'); f.style.cssText = 'position:fixed;left:0;top:0;width:60px;height:60px;margin:-30px 0 0 -30px;z-index:30;pointer-events:none;display:flex;align-items:center;justify-content:center;color:#fff;background:' + hbtArt('plate', '#19eef8', 'rgba(16,8,32,.92)', '#ff2fd0') + ' center / 100% 100% no-repeat'; f.innerHTML = havIcon(id); const s = f.querySelector('svg'); if (s) { s.style.cssText = 'display:block;width:34px;height:34px'; } f.dataset.hav = id; document.body.appendChild(f);
    f.animate([{ transform: `translate(${x0}px,${y0}px) scale(.2)` }, { transform: `translate(${x0}px,${y0 - 70}px) scale(1.25)`, offset: .7 }, { transform: `translate(${x0}px,${y0 - 74}px) scale(1.15)` }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); f.style.transform = `translate(${x0}px,${y0 - 74}px) scale(1.15)`; uiSnd('open');
    setTimeout(() => { const [e, x1, y1] = havTo(id), ya = y0 - 74, cx = (x0 + x1) / 2, cy = Math.min(ya, y1) - 60, K = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; K.push({ transform: `translate(${(a * x0 + b * cx + c * x1).toFixed(1)}px,${(a * ya + b * cy + c * y1).toFixed(1)}px) scale(${(1.15 - .7 * t).toFixed(2)}) rotate(${(t * 20).toFixed(0)}deg)` }); }
      f.animate(K, { duration: 460, easing: 'cubic-bezier(.5,0,.8,.6)' }).onfinish = () => { f.remove(); uiSnd('drop'); try { haptic(15); } catch (er) {} if (e) e.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(.92)', offset: .5 }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); }; }, 700); } catch (e) { console.warn('things', e); } }
/* the OVERSHIELD power-up brings the armour where it is earned */
pwOn = (f => function (k) { const r = f.apply(this, arguments); if (k === 'shield') havGive('suit'); return r; })(pwOn);
/* a new match: what was earned in the last one is gone */
if (typeof mtgStart === 'function') mtgStart = (f => function () { delete HAV.got.battle; HAV.k = ''; return f.apply(this, arguments); })(mtgStart);
setTimeout(() => { if (window.JAX) window.JAX.things = { HAV, has: havHas, give: havGive, fly: havFly, mode: havMode, tick: havTick, dbg: () => ({ bot: HBS.st, gog: GOG.on, car: [VCB.st, HCTH.n, VEH1.n.dep], thrown: grenades.length + (player.nadePend ? 1 : 0), held: QN.held, blades: CSK.on, want: BLADES.want, suit: US.on, can: [usCan(), US.show, charId, !!USFIT[charId], !!US.S], box: BBG.st, thr: THR.cur }) }; if (typeof perfRow !== 'function') return; const row = (lb, go) => { const b = document.createElement('button'); b.textContent = lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); go(); b.textContent = lb(); }); perfRow('PLAYER & MOVES', b); };
  row(() => 'ALL THINGS EVERYWHERE: ' + (HAV.all ? 'ON (every mode has them all)' : 'OFF (the table: ' + (HAV.M[HAV.m] || { t: '?' }).t + ')'), () => { HAV.all = !HAV.all; try { localStorage.setItem('jax.allthings', HAV.all ? '1' : '0'); } catch (e) {} HAV.k = ''; havTick(); }); }, 60);
