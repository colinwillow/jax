// ================================================================ THE MODE MENU (Colin, Dec 23: "a real mode menu, so his friends can explore the game from the link:
// today they pick a character, press start and only ever see the city"). The title's QUICK PLAY page becomes PLAY: a PICTURE-CARD grid of the places that work
// today, by what you do -- EXPLORE / DRIVE / FIGHT / SPORT -- each card a real in-game capture (images/modes/<id>.webp, ~640 px, loaded only when the page opens).
// A card = her shot (the confirm beat), then that place: its own page (?sb=...&go=1&menu=1) or, for the city ones, this page (qdGo / mmRobugs).
// From the hero screen: SELECT -> PLAY (the ring's first tile) -> a card = two taps.
//   BACK TO MENU (pause, everywhere): a mode page loads the title with ?menu=play (it opens this page as soon as the title is up); the story page quits
//   in place (08 pmQuit) and opens it.
//   SHOOTOUT (FIGHT): an OFFLINE match against bots in the city with no robots / hives (?go=1&norob=1&fight=1v1 | 2v2 | ffa4): 12 botMatch seats the bots
//   (1v1: one enemy; 2v2: an ally + two enemies; FREE FOR ALL: three, everyone for themselves), a chip counts the KOs and the clock, first to the limit or
//   the most when time is up wins; the end card has REMATCH + BACK TO MENU.
// Perf TITLE: PLAY MENU CARDS (jax.modemenu: CARDS / OLD = the old three-tile QUICK PLAY).
var MODES = { on: (() => { try { return localStorage.getItem('jax.modemenu') !== 'OLD'; } catch (e) { return true; } })(), log: [],
  CATS: [['explore', 'EXPLORE', 'walk, run, wall-run, find things'], ['drive', 'DRIVE', 'cars and bikes'], ['fight', 'FIGHT', 'you against bots and waves'], ['sport', 'SPORT', 'teams, goals, territory']],
  LIST: [
    { id: 'alley', cat: 'explore', t: 'NIGHT ALLEY', s: 'the alley, the market, out into the city', url: 'sb=nightalley', tag: 'START HERE' },
    { id: 'street', cat: 'explore', t: 'CITY STREETS', s: 'two-lane streets, the freeway, ramps, the tower', url: 'sb=street' },
    { id: 'story', cat: 'explore', t: 'HAZARD CITY', s: 'drop in from the sky: robots, hives, the open city', f: () => qdGo('story') },
    { id: 'hub', cat: 'explore', t: 'THE HUB', s: 'the Construct: every world from its pads', url: 'sb=construct&hub=1' },
    { id: 'cube', cat: 'explore', t: 'CUBE ZONE', s: 'a gravity planet: walk all six faces, find the switches', url: 'zone=cube' },
    { id: 'roads', cat: 'drive', t: 'RACE TRACK', s: 'the night circuit: banked corners, kerbs, an overpass', url: 'sb=roads' },
    { id: 'drive', cat: 'drive', t: 'DRIVE LOT', s: 'the truck + the bike: cones, a hairpin, a dirt patch', url: 'sb=drive' },
    { id: 'bike', cat: 'drive', t: 'BIKE TRACK', s: 'a banked oval, quarter-pipes, a loop', url: 'sb=bike' },
    { id: 'shoot', cat: 'fight', t: 'SHOOTOUT', s: 'you vs bots: 1v1, 2v2 or free for all', go: 'fight', tag: 'VS BOTS' },
    { id: 'robugs', cat: 'fight', t: 'ROBUGS', s: 'hold the beacon against the waves', f: () => mmRobugs() },
    { id: 'cubebase', cat: 'fight', t: 'CUBE BASE', s: '1v1 vs the AI: build hives, they fight for you', url: 'sb=cubebase' },
    { id: 'arena', cat: 'sport', t: 'SMASHBALL', s: 'a giant ball, two goals, a bot to beat', url: 'sb=arena', tag: 'VS BOTS' },
    { id: 'territory', cat: 'sport', t: 'TERRITORY', s: 'four teams paint the city: most tiles wins', url: 'sb=territory' },
    { id: 'cubepaint', cat: 'sport', t: 'CUBE PAINT', s: '2v2: walk to paint, close a loop to take it', url: 'sb=cubepaint' } ] };
const FIGHTS = { '1v1': { t: '1v1', s: 'you against one bot', n: 1, teams: [1], lim: 7, dur: 300 }, '2v2': { t: '2v2', s: 'you + a bot against two', n: 3, teams: [0, 1, 1], lim: 15, dur: 360 },
  ffa4: { t: 'FREE FOR ALL', s: 'four of you, everyone for themselves', n: 3, teams: [1, 2, 3], lim: 15, dur: 300 } };
function modeLog(s) { MODES.log.push(Math.round(performance.now() / 100) / 10 + ' ' + s); if (MODES.log.length > 30) MODES.log.shift(); try { ldlog('MODE ' + s); } catch (e) {} }
/* a card: her shot first (as every PLAY), then the place */
function modeGo(M) { if (!M) return; modeLog('go ' + M.id); try { localStorage.setItem('jax.modelast', M.id); } catch (e) {} try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {}
  if (M.go) { mmOpen(M.go); return; } if (M.f) { M.f(); return; }
  const url = './index.html?' + M.url + '&go=1&menu=1', nav = () => navGo(url); mmClose(true);
  if (selecting && typeof TGA !== 'undefined' && TGA.on && typeof selConfirm === 'function') selConfirm(nav); else nav(); }
function modeFight(k) { const F = FIGHTS[k]; if (!F) return; modeLog('fight ' + k); try { localStorage.setItem('jax.fightlast', k); } catch (e) {} const nav = () => navGo('./index.html?go=1&norob=1&menu=1&fight=' + k); mmClose(true);
  if (selecting && typeof TGA !== 'undefined' && TGA.on && typeof selConfirm === 'function') selConfirm(nav); else nav(); }
function modeImg(id) { return './images/modes/' + id + '.webp?v=' + BUILD; }
/* the PLAY page: a heading per kind, a picture card per place */
function modesDraw(B) { B.classList.add('mmcards'); let last = ''; try { last = localStorage.getItem('jax.modelast') || ''; } catch (e) {}
  for (const [cat, name, sub] of MODES.CATS) { const L = MODES.LIST.filter(M => M.cat === cat); if (!L.length) continue;
    const h = document.createElement('div'); h.className = 'mcat'; h.innerHTML = '<b>' + name + '</b><i>' + sub + '</i>'; B.appendChild(h);
    for (const M of L) { const b = mmBtn('mcard' + (M.tag === 'START HERE' ? ' hot' : '') + (M.id === last ? ' last' : ''), '<span class="mpic"><img alt="" loading="eager" decoding="async" src="' + modeImg(M.id) + '"></span><span class="mtx"><b>' + M.t + '</b><i>' + M.s + '</i></span>' + (M.tag ? '<em>' + M.tag + '</em>' : ''), () => modeGo(M));
      b.dataset.mode = M.id; const im = b.querySelector('img'); im.onerror = () => { im.remove(); b.classList.add('nopic'); }; B.appendChild(b); } } }
function fightDraw(B) { let last = '1v1'; try { last = localStorage.getItem('jax.fightlast') || '1v1'; } catch (e) {}
  for (const k in FIGHTS) { const F = FIGHTS[k]; const b = mmBtn('tile big' + (k === last ? ' hot' : ''), mmSvg(k === 'ffa4' ? 'skull' : k === '2v2' ? 'team' : 'user') + '<b>' + F.t + '</b><i>' + F.s + ' · first to ' + F.lim + ' KOs or ' + (F.dur / 60) + ' min</i>', () => modeFight(k)); b.classList.add('wide'); B.appendChild(b); } }
if (MODES.on) { MMS.quick = { t: 'PLAY', sub: 'pick a world -- your hero comes with you', draw: modesDraw }; MMS.fight = { t: 'SHOOTOUT', sub: 'offline against bots, in the city (no robots)', draw: fightDraw };
  for (const T of MMS.main.tiles) if (T.go === 'quick') { T.l = 'PLAY'; T.s = 'explore · drive · fight · sport'; T.hot = 1; }
  { const i = MMS.main.tiles.findIndex(T => T.go === 'quick'); if (i > 0) MMS.main.tiles.unshift(MMS.main.tiles.splice(i, 1)[0]); } } /* PLAY first on the ring */
{ const st = document.createElement('style'); st.textContent = `
  body.mm.mmwide #flowgo, body.mm.mmwide #flowtitle, body.mm.mmwide #skbar, body.mm.mmwide #skrim, body.mm.mmwide #selcard, body.mm.mmwide #selname, body.mm.mmwide #selprev, body.mm.mmwide #selnext { visibility: hidden !important; pointer-events: none !important; }
  body.mm.mmwide #mm { width: min(96vw, 940px); max-height: 84vh; max-height: 84dvh; }
  #mm .mmbody.mmcards { display: flex; flex-wrap: wrap; align-content: flex-start; align-items: flex-start; gap: 10px 8px; padding-bottom: 6px; }
  #mm .mmbody.mmcards .mcard { width: calc(50% - 4px); }
  @media (orientation: landscape) { #mm .mmbody.mmcards .mcard { width: calc(25% - 6px); } body.mm.mmwide #mm { left: 50%; transform: translateX(-50%); top: calc(env(safe-area-inset-top) + 3vh); bottom: auto; width: min(94vw, 1100px); max-height: 92vh; max-height: 92dvh; } }
  #mm .mcat { width: 100%; display: flex; align-items: baseline; gap: 10px; margin-top: 6px; padding: 0 2px 3px; border-bottom: 1px solid rgba(54,244,255,.35); }
  #mm .mcat b { font: 900 italic 15px/1 system-ui, sans-serif; letter-spacing: .22em; color: #fff; text-shadow: 2px 2px 0 #ff3ad2; }
  #mm .mcat i { font: 700 10px/1 system-ui, sans-serif; letter-spacing: .08em; color: #ffb0ec; font-style: normal; }
  #mm .mcard { position: relative; min-width: 0; padding: 0; display: flex; flex-direction: column; text-align: left; color: #e9fbff; overflow: hidden;
    background: rgba(12,6,30,.72); border: 2px solid rgba(54,244,255,.75); clip-path: polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px);
    transition: transform .08s, border-color .12s; flex-shrink: 0; height: auto; align-self: start; }
  #mm .mcard:active { transform: scale(.97); }
  #mm .mcard.hot { border-color: #ff3ad2; } #mm .mcard.last:not(.hot) { border-color: #9ff8ff; }
  #mm .mcard .mpic { flex: none; display: block; position: relative; width: 100%; height: 0; padding-top: 56.25%; background: linear-gradient(135deg, rgba(54,244,255,.18), rgba(255,58,210,.16)); overflow: hidden; }
  #mm .mcard img { position: absolute; left: 0; top: 0; display: block; width: 100%; height: 100%; object-fit: cover; }
  #mm .mcard .mtx { flex: none; display: flex; flex-direction: column; gap: 3px; padding: 6px 9px 8px; border-top: 2px solid rgba(54,244,255,.5); }
  #mm .mcard.hot .mtx { border-top-color: #ff3ad2; background: linear-gradient(90deg, rgba(255,58,210,.28), rgba(255,58,210,0)); }
  #mm .mcard b { font: 900 italic 14px/1.05 system-ui, sans-serif; letter-spacing: .07em; color: #fff; }
  #mm .mcard i { font: 700 9.5px/1.25 system-ui, sans-serif; font-style: normal; letter-spacing: .04em; color: #bfeaff; opacity: .9; }
  #mm .mcard em { position: absolute; left: 0; top: 0; font: 900 9px/1 system-ui, sans-serif; letter-spacing: .14em; font-style: normal; color: #14081f; background: #ffb0ec; padding: 5px 8px 4px 14px; }
  #mm .mcard.hot em { background: #ff3ad2; color: #fff; }
  #mm .mcard.nopic .mpic { padding-top: 22%; }
  body.gpnav #mm .mcard.gpf, #mm .mcard.mnav { border-color: #fff; }
  #fightchip { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 8px); transform: translateX(-50%); z-index: 9; display: none; pointer-events: none; padding: 5px 14px 6px;
    font: 900 italic 15px/1.1 system-ui, sans-serif; letter-spacing: .08em; color: #fff; background: rgba(12,6,30,.72); border: 2px solid rgba(54,244,255,.8);
    clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); white-space: nowrap; text-align: center; }
  #fightchip small { display: block; font: 700 9px/1.2 system-ui, sans-serif; letter-spacing: .14em; color: #ffb0ec; font-style: normal; }
  #fightchip .a { color: #36f4ff; } #fightchip .b { color: #ff6ad8; }
  #fightend { position: fixed; inset: 0; z-index: 13; display: none; align-items: center; justify-content: center; background: rgba(6,4,14,.55); }
  #fightend.on { display: flex; }
  #fightend .card { width: min(88vw, 380px); padding: 16px 16px 18px; background: rgba(12,6,30,.88); border: 2px solid #36f4ff; color: #fff; text-align: center;
    clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px); }
  #fightend h2 { margin: 2px 0 6px; font: 900 italic 34px/1 system-ui, sans-serif; letter-spacing: .1em; text-shadow: 2px 2px 0 #ff3ad2; }
  #fightend p { margin: 0 0 12px; font: 700 12px/1.4 system-ui, sans-serif; letter-spacing: .06em; color: #bfeaff; }
  #fightend button { display: block; width: 100%; margin-top: 8px; padding: 13px 10px; font: 900 italic 17px/1 system-ui, sans-serif; letter-spacing: .12em; color: #fff;
    background: rgba(54,244,255,.14); border: 2px solid rgba(54,244,255,.85); }
  #fightend button.hot { border-color: #ff3ad2; background: rgba(255,58,210,.3); }`; document.head.appendChild(st); }
/* the PLAY page is wide (the cards); the other pages keep their size */
(function modeWideLoop() { requestAnimationFrame(modeWideLoop); const w = typeof MM !== 'undefined' && (MM.at === 'quick' && MODES.on); if (document.body.classList.contains('mmwide') !== w) document.body.classList.toggle('mmwide', w); })();

// ---- BACK TO MENU: from any mode, the title with the PLAY page open
function modeMenuUrl() { return './index.html?menu=play'; }
function modeBackToMenu() { modeLog('back to menu'); try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {}
  const inPage = !(typeof SBNOW !== 'undefined' && SBNOW) && !FIGHT.on && !/[?&](zone|sb)=/.test(location.search);
  if (!inPage) { navGo(modeMenuUrl()); return; }
  try { pmQuit(); } catch (e) { navGo(modeMenuUrl()); return; } MODES.want = 1; }
/* ?menu=play (or BACK TO MENU in this page): the PLAY page opens once the title is up and idle */
MODES.want = /[?&]menu=play\b/.test(location.search) ? 1 : 0;
setInterval(() => { if (!MODES.want || !MODES.on) return; if (!selecting || !window.LOADDONE || typeof MM === 'undefined') return; if (typeof TSW !== 'undefined' && TSW.mode !== 'off') return;
  if (document.getElementById('load')) return; if (MM.at === 'quick') { MODES.want = 0; return; } if (MM.at) return; MODES.want = 0; try { mmOpen('quick'); modeLog('menu opened'); } catch (e) {} }, 400);

// ---- SHOOTOUT: the offline match against bots
var FIGHT = { on: false, k: null, st: 'off', t0: 0, left: 0, chip: null, end: null, base: null };
{ const m = /[?&]fight=([a-z0-9]+)/.exec(location.search); if (m && FIGHTS[m[1]]) { FIGHT.on = true; FIGHT.k = m[1]; } }
function fightScore() { const Y = BOT.youTeam, L = BOT.list;
  if (FIGHT.k === 'ffa4') { let top = BOT.youK, topN = 'YOU', best = 0; for (const B of L) { const k = B.k | 0; if (k > best) best = k; if (k > top) { top = k; topN = B.name; } } return { us: BOT.youK, them: best, top, topN }; }
  let us = BOT.youK, them = 0; for (const B of L) { if (B.team === Y) us += B.k | 0; else them += B.k | 0; } return { us, them, top: Math.max(us, them), topN: us >= them ? 'YOU' : 'THEM' }; }
function fightStart() { const F = FIGHTS[FIGHT.k]; FIGHT.st = 'play'; FIGHT.t0 = performance.now(); FIGHT.left = F.dur;
  botMatch(F.n, { teams: F.teams.map(t => BOT.youTeam + (t ? t : 0)), youTeam: BOT.youTeam }); BOT.youK = 0; BOT.youD = 0; for (const B of BOT.list) { B.k = 0; B.d = 0; }
  FIGHT.zeroed = new Set(BOT.list); modeLog('fight start ' + FIGHT.k + ' bots ' + F.n + ' ' + (BOT.diff || '')); }
function fightEnd(why) { if (FIGHT.st !== 'play') return; FIGHT.st = 'end'; const S = fightScore(); let h = 'DRAW';
  h = S.us > S.them ? 'YOU WIN' : S.us < S.them ? 'YOU LOSE' : 'DRAW';
  modeLog('fight end ' + why + ' ' + h + ' ' + S.us + ':' + S.them); try { botMatch(0); } catch (e) {}
  const E = FIGHT.end; E.querySelector('h2').textContent = h; E.querySelector('p').textContent = FIGHTS[FIGHT.k].t + ' · ' + (why === 'time' ? 'TIME UP' : 'KO LIMIT') + ' · ' + (FIGHT.k === 'ffa4' ? 'YOUR KOs ' + S.us + ' · BEST BOT ' + S.them : 'YOUR TEAM ' + S.us + ' : ' + S.them);
  E.classList.add('on'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} try { sfxSet('ui', .6, 1.2, 1.3); } catch (e) {} }
function fightTick() { if (!FIGHT.on) return; if (!FIGHT.chip) { const c = FIGHT.chip = document.createElement('div'); c.id = 'fightchip'; document.body.appendChild(c);
    const e = FIGHT.end = document.createElement('div'); e.id = 'fightend'; e.innerHTML = '<div class="card"><h2></h2><p></p></div>'; const cd = e.firstChild;
    const bt = (t, hot, f) => { const b = document.createElement('button'); b.textContent = t; if (hot) b.className = 'hot'; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); f(); }); cd.appendChild(b); };
    bt('REMATCH', 1, () => { try { location.reload(); } catch (er) {} }); bt('BACK TO MENU', 0, () => navGo(modeMenuUrl())); document.body.appendChild(e); }
  const live = !selecting && typeof WARMUP !== 'undefined' && !WARMUP.hold && !document.getElementById('load');
  if (FIGHT.st === 'off') { if (live) fightStart(); FIGHT.chip.style.display = 'none'; return; }
  if (FIGHT.st === 'play' && !FIGHT.placed && BOT.list.length) { try { let sp = spnHerSpot(); const late = performance.now() - FIGHT.t0 > 8000; if (!sp && late) sp = new THREE.Vector3(SLICE.spawn[0], SLICE.spawn[1], SLICE.spawn[2]); if (sp) { FIGHT.placed = 1; player.pos.copy(sp); if (player.vel) player.vel.set(0, 0, 0); modeLog('fight: her spot ' + sp.toArray().map(v => v.toFixed(0)).join(',')); } } catch (e) { FIGHT.placed = 1; } } /* (retried: her spot needs a FOE seated -- 2v2's first bot is her ally) */ /* she starts on the match's ground (the portal plaza is far above it): a spawn point, out of the bots' sight */
  for (const B of BOT.list) if (!FIGHT.zeroed.has(B)) { FIGHT.zeroed.add(B); B.k = 0; B.d = 0; } /* a bot seated after the start counts from 0 */
  if (FIGHT.st === 'play' && !player.down && (FIGHT.pingT = (FIGHT.pingT || 0) - (FIGHT.dt || 0)) <= 0) { FIGHT.pingT = 5; try { botNoise(player.pos, BOT.you); } catch (e) {} } /* a small arena-less map: the bots 'hear' her every 5 s, so they come looking (no 70 m stand-off) */
  if (FIGHT.st === 'play' && !(typeof PAUSE !== 'undefined' && PAUSE.on)) { FIGHT.left -= FIGHT.dt || 0; const F = FIGHTS[FIGHT.k], S = fightScore(); if (S.us >= F.lim || S.them >= F.lim) fightEnd('lim'); else if (FIGHT.left <= 0) fightEnd('time'); }
  const S = fightScore(), sec = Math.max(0, Math.ceil(FIGHT.left)), clk = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  const html = FIGHT.k === 'ffa4' ? '<small>FREE FOR ALL · FIRST TO ' + FIGHTS.ffa4.lim + '</small><span class="a">YOU ' + S.us + '</span> · ' + clk + ' · <span class="b">' + S.topN + ' ' + S.top + '</span>'
    : '<small>' + FIGHTS[FIGHT.k].t + ' · FIRST TO ' + FIGHTS[FIGHT.k].lim + '</small><span class="a">' + S.us + '</span> : <span class="b">' + S.them + '</span> · ' + clk;
  if (FIGHT.chip.innerHTML !== html) FIGHT.chip.innerHTML = html; FIGHT.chip.style.display = selecting ? 'none' : 'block'; }
{ let tl = performance.now(); (function fightLoop() { requestAnimationFrame(fightLoop); const n = performance.now(); FIGHT.dt = Math.min(.25, (n - tl) / 1000); tl = n; try { fightTick(); } catch (e) { if (!FIGHT.err) { FIGHT.err = String(e); console.warn('[fight]', e); } } })(); }

setTimeout(() => { if (window.JAX) JAX.modes = { MODES, FIGHT, FIGHTS, go: id => modeGo(MODES.LIST.find(M => M.id === id)), fight: modeFight, end: fightEnd, back: modeBackToMenu, score: () => fightScore(), rbg: () => rbgStart(), log: () => MODES.log.join('\n') };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PLAY MENU: ' + (MODES.on ? 'CARDS (explore / drive / fight / sport)' : 'OLD (three tiles) -- reload'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MODES.on = !MODES.on; try { localStorage.setItem('jax.modemenu', MODES.on ? 'CARDS' : 'OLD'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
