// ================================================================ THE MODE MENU (Colin, Dec 23: "a real mode menu, so his friends can explore the game from the link:
// today they pick a character, press start and only ever see the city"). The title's QUICK PLAY page becomes PLAY: a PICTURE-CARD grid of the places that work
// today, by what you do -- EXPLORE / DRIVE / FIGHT / SPORT -- each card a real in-game capture (images/modes/<id>.webp, ~640 px, loaded only when the page opens).
// A card = her shot (the confirm beat), then that place: its own page (?sb=...&go=1&menu=1) or, for the city ones, this page (qdGo / mmRobugs).
// From the hero screen: SELECT -> PLAY (the ring's first tile) -> a card = two taps.
//   BACK TO MENU (pause, everywhere): a mode page loads the title with ?menu=play (it opens this page as soon as the title is up); the story page quits
//   in place (08 pmQuit) and opens it.
//   SETUP (build 2): SHOOTOUT and SMASHBALL open one shared SETUP page first (big chips, last choice remembered, START works at once) -- see SETUP below.
//   SHOOTOUT (FIGHT): an OFFLINE match against bots in the city with no robots / hives (?go=1&norob=1&fight=1v1 | 2v2 | ffa4&rules=stock|time&lives&min&ai):
//   12 botMatch seats the bots (1v1: one enemy; 2v2: an ally + two enemies; FREE FOR ALL: three, everyone for themselves). STOCK = pooled team lives (FFA:
//   your own; out bots stay down), TIME = most KOs. A chip shows it; the end card has REMATCH + BACK TO MENU. SMASHBALL gets the same chip + end card (ARNM).
// Perf TITLE: PLAY MENU CARDS (jax.modemenu: CARDS / OLD = the old three-tile QUICK PLAY).
var MODES = { on: (() => { try { return localStorage.getItem('jax.modemenu') !== 'OLD'; } catch (e) { return true; } })(), one: (() => { try { return localStorage.getItem('jax.onemenu') !== 'OLD'; } catch (e) { return true; } })() /* 17a_onemenu */, log: [],
  CATS: [['new', 'JUST ADDED', 'fresh out of the workshop'], ['explore', 'EXPLORE', 'walk, run, wall-run, find things'], ['drive', 'DRIVE', 'cars and bikes'], ['fight', 'FIGHT', 'you against bots and waves'], ['sport', 'SPORT', 'teams, goals, territory']],
  LIST: [
    { id: 'hub2', cat: 'new', t: 'THE NEW HUB', s: 'choose her on the stage, then the stage opens and she walks in', url: 'sb=hub2' },
    { id: 'garage', cat: 'new', t: 'YOUR GARAGE', s: 'clothes, armour, guns, car and robots: change it all', url: 'sb=garage', tag: 'YOUR STUFF' },
    { id: 'showroom', cat: 'new', t: 'SHOWROOM', s: 'every car, bike, gun and robot we made, one by one', url: 'sb=showroom', tag: 'SEE IT ALL' },
    { id: 'skyhive', cat: 'new', t: 'THE SKY HIVE', s: 'blast up to a flying hive and break its three machines', url: 'sb=skyhive' },
    { id: 'world', cat: 'new', t: 'THE WORLD', s: 'drive out of the city: a tunnel, the last petrol station, the docks, the fun track', url: 'sb=world' },
    { id: 'fun', cat: 'new', t: 'FUN TRACK', s: 'jumps, a loop, stompers, the lake, short cuts', url: 'sb=roads&fun=1' },
    { id: 'peak', cat: 'new', t: 'THE PEAK', s: 'climb a mountain, one huge launch, a mad way down', url: 'sb=roads&fun=1&peak=1' },
    { id: 'cuberace', cat: 'new', t: 'CUBE RACE', s: 'one lap over all six sides of a cube', url: 'sb=cuberace' },
    { id: 'battle', cat: 'new', t: 'BATTLEGROUND', s: 'four Mothers, four corners, everybody for himself: the last one standing wins', url: 'sb=roads&bat=1&mom=1', tag: 'VS BOTS' },
    { id: 'mother', cat: 'new', t: 'MOTHER MATCH', s: 'your robots against theirs: break their Mother first', url: 'sb=roads&two=1&mom=1', tag: 'VS BOTS' },
    { id: 'mech', cat: 'new', t: 'BIG LUG', s: 'open the crate, climb in, smash everything', url: 'sb=mech' },
    { id: 'supers', cat: 'new', t: 'SUPER ATTACKS', s: 'every hero has one: try them all', url: 'sb=supers' },
    { id: 'breakaway', cat: 'new', t: 'CAR WRECKER', s: 'shoot, bomb and ram a car to pieces', url: 'sb=breakaway' },
    { id: 'alley', cat: 'explore', t: 'NIGHT ALLEY', s: 'the alley, the market, out into the city', url: 'sb=nightalley', tag: 'START HERE' },
    { id: 'street', cat: 'explore', t: 'CITY STREETS', s: 'two-lane streets, the freeway, ramps, the tower', url: 'sb=street' },
    { id: 'story', cat: 'explore', t: 'HAZARD CITY', s: 'drop in from the sky: robots, hives, the open city', f: () => qdGo('story') },
    { id: 'hub', cat: 'explore', t: 'THE HUB', s: 'the Construct: every world from its pads', get url() { return HUBSEL.url.replace('./index.html?', '').replace('&go=1', ''); } },
    { id: 'cube', cat: 'explore', t: 'CUBE ZONE', s: 'a gravity planet: walk all six faces, find the switches', url: 'zone=cube' },
    { id: 'roads', cat: 'drive', t: 'RACE TRACK', s: 'the night circuit: banked corners, kerbs, an overpass', url: 'sb=roads' },
    { id: 'drive', cat: 'drive', t: 'DRIVE LOT', s: 'the truck + the bike: cones, a hairpin, a dirt patch', url: 'sb=drive' },
    { id: 'bike', cat: 'drive', t: 'BIKE TRACK', s: 'a banked oval, quarter-pipes, a loop', url: 'sb=bike' },
    { id: 'shoot', cat: 'fight', t: 'SHOOTOUT', s: 'you vs bots: 1v1, 2v2 or free for all', tag: 'VS BOTS' },
    { id: 'robugs', cat: 'fight', t: 'ROBUGS', s: 'hold the beacon against the waves', f: () => mmRobugs() },
    { id: 'cubebase', cat: 'fight', t: 'CUBE BASE', s: '1v1 vs the AI: build hives, they fight for you', url: 'sb=cubebase' },
    { id: 'arena', cat: 'sport', t: 'SMASHBALL', s: 'a giant ball, two goals, a bot to beat', url: 'sb=arena', tag: 'VS BOTS' },
    { id: 'territory', cat: 'sport', t: 'TERRITORY', s: 'four teams paint the city: most tiles wins', url: 'sb=territory' },
    { id: 'cubepaint', cat: 'sport', t: 'CUBE PAINT', s: '2v2: walk to paint, close a loop to take it', url: 'sb=cubepaint' } ] };
function modeLog(s) { MODES.log.push(Math.round(performance.now() / 100) / 10 + ' ' + s); if (MODES.log.length > 30) MODES.log.shift(); try { ldlog('MODE ' + s); } catch (e) {} }
/* a card: her shot first (as every PLAY), then the place */
function modeGo(M) { if (!M) return; modeLog('go ' + M.id); try { localStorage.setItem('jax.modelast', M.id); } catch (e) {} try { sfxSet('ui', .5, 1.1, 1.2); } catch (e) {}
  if (M.go) { mmOpen(M.go); return; } if (M.f) { M.f(); return; }
  const url = './index.html?' + M.url + '&go=1&menu=1', nav = () => navGo(url); mmClose(true);
  if (selecting && typeof TGA !== 'undefined' && TGA.on && typeof selConfirm === 'function') selConfirm(nav); else nav(); }
function modeImg(id) { return './images/modes/' + id + '.webp?v=' + BUILD; }
/* the PLAY page: a heading per kind, a picture card per place */
function modesDraw(B) { B.classList.add('mmcards'); let last = ''; try { last = localStorage.getItem('jax.modelast') || ''; } catch (e) {}
  for (const [cat, name, sub] of MODES.CATS) { const L = MODES.LIST.filter(M => M.cat === cat); if (!L.length) continue;
    const h = document.createElement('div'); h.className = 'mcat'; h.innerHTML = '<b>' + name + '</b><i>' + sub + '</i>'; B.appendChild(h);
    for (const M of L) { const b = mmBtn('mcard' + (M.tag === 'START HERE' ? ' hot' : '') + (M.id === last ? ' last' : ''), '<span class="mpic"><img alt="" loading="eager" decoding="async" src="' + modeImg(M.id) + '"></span><span class="mtx"><b>' + M.t + '</b><i>' + M.s + '</i></span>' + (M.tag ? '<em>' + M.tag + '</em>' : ''), () => modeGo(M));
      b.dataset.mode = M.id; const im = b.querySelector('img'); im.onerror = () => { im.remove(); b.classList.add('nopic'); }; B.appendChild(b); } } }
if (MODES.on) { MMS.quick = { t: 'PLAY', sub: 'pick a world -- your hero comes with you', draw: modesDraw };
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
  #fightchip { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 96px); transform: translateX(-50%); z-index: 9; display: none; pointer-events: none; padding: 5px 14px 6px;
    font: 900 italic 13px/1.1 system-ui, sans-serif; letter-spacing: .06em; color: #fff; background: rgba(12,6,30,.72); border: 2px solid rgba(54,244,255,.8);
    clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); white-space: nowrap; text-align: center; }
  @media (orientation: landscape) { #fightchip { top: calc(env(safe-area-inset-top) + 8px); font-size: 15px; } }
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
(function modeWideLoop() { requestAnimationFrame(modeWideLoop); const w = typeof MM !== 'undefined' && MODES.on && (MM.at === 'quick' || MM.at === 'setup'); if (document.body.classList.contains('mmwide') !== w) document.body.classList.toggle('mmwide', w); })();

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

// ---- THE SETUP PAGE (build 2): ONE page for every mode that has choices -- big chips, the last choice remembered (jax.setup.<mode>), sensible defaults so
// START works at once. Only what the mode really does is shown (no dead buttons: no MAP / COLOUR for the shootout -- the city is its only map and nothing
// offline shows a team colour; no RACE page -- the track has no laps or AI racers yet). The same rows can later feed ONLINE (go() is the only mode-specific bit).
const SETUP = {
  shoot: { t: 'SHOOTOUT', sub: 'offline against bots, in the city with no robots', card: 'shoot', rows: [
      { k: 'mo', l: 'PLAYERS', def: '1v1', opts: [['1v1', '1v1', 'you vs one bot'], ['2v2', '2v2', 'you + a bot vs two'], ['ffa4', 'FREE FOR ALL', 'four, everyone for themselves']] },
      { k: 'rules', l: 'RULES', def: 'stock', opts: [['stock', 'STOCK', 'lose your lives = out'], ['time', 'TIME', 'most KOs when it ends']] },
      { k: 'lives', l: 'LIVES', def: 3, show: c => c.rules === 'stock', opts: [[3, '3'], [5, '5']] },
      { k: 'min', l: 'TIME', def: 5, show: c => c.rules === 'time', opts: [[3, '3 MIN'], [5, '5 MIN'], [8, '8 MIN']] },
      { k: 'ai', l: 'AI LEVEL', def: 'medium', opts: [['easy', 'EASY'], ['medium', 'MEDIUM'], ['hard', 'HARD'], ['insane', 'REALLY HARD']] } ],
    go: c => './index.html?go=1&norob=1&menu=1&fight=' + c.mo + '&rules=' + c.rules + '&lives=' + c.lives + '&min=' + c.min + '&ai=' + c.ai },
  arena: { t: 'SMASHBALL', sub: 'score in their goal -- the bots fill the teams', card: 'arena', rows: [
      { k: 'team', l: 'TEAM SIZE', def: '1v1', opts: [['1v1', '1v1', 'you vs one bot'], ['2v2', '2v2', 'you + a bot vs two']] },
      { k: 'win', l: 'WIN BY', def: 'goals', opts: [['goals', 'GOALS', 'first to the target'], ['time', 'TIME', 'most goals when it ends']] },
      { k: 'goals', l: 'FIRST TO', def: 3, show: c => c.win === 'goals', opts: [[3, '3'], [5, '5'], [7, '7']] },
      { k: 'min', l: 'TIME', def: 3, show: c => c.win === 'time', opts: [[3, '3 MIN'], [5, '5 MIN']] },
      { k: 'ai', l: 'AI LEVEL', def: 'NORMAL', opts: [['EASY', 'EASY'], ['NORMAL', 'NORMAL'], ['HARD', 'HARD']] } ],
    pre: c => { try { localStorage.setItem('jax.abots', c.team); localStorage.setItem('jax.abotskill', c.ai); } catch (e) {} }, /* 05yb reads these at boot */
    go: c => './index.html?sb=arena&go=1&menu=1&win=' + c.win + '&lim=' + (c.win === 'goals' ? c.goals : c.min) } };
function setupCfg(k) { const S = SETUP[k], c = {}; let saved = {}; try { saved = JSON.parse(localStorage.getItem('jax.setup.' + k) || '{}') || {}; } catch (e) {}
  for (const R of S.rows) { const v = saved[R.k]; c[R.k] = R.opts.some(o => o[0] === v) ? v : R.def; } return c; }
function setupSave(k, c) { try { localStorage.setItem('jax.setup.' + k, JSON.stringify(c)); } catch (e) {} }
function setupOpen(k) { if (!SETUP[k]) return; MODES.setupK = k; MMS.setup.t = SETUP[k].t; MMS.setup.sub = SETUP[k].sub; mmOpen('setup'); }
function setupDraw(B) { const k = MODES.setupK, S = SETUP[k]; if (!S) return; const c = setupCfg(k), card0 = S.card; B.classList.add('mmsetup');
  const pic = document.createElement('div'); pic.className = 'spic'; pic.innerHTML = '<img alt="" src="' + modeImg(S.card) + '">'; B.appendChild(pic);
  for (const R of S.rows) { if (R.show && !R.show(c)) continue; const row = document.createElement('div'); row.className = 'srow'; row.innerHTML = '<b>' + R.l + '</b>'; const ch = document.createElement('div'); ch.className = 'schips'; row.appendChild(ch);
    for (const [v, l, sub] of R.opts) { const b = mmBtn('schip' + (c[R.k] === v ? ' on' : ''), '<b>' + l + '</b>' + (sub ? '<i>' + sub + '</i>' : ''), () => { const c2 = setupCfg(k); c2[R.k] = v; setupSave(k, c2); modeLog('setup ' + k + ' ' + R.k + '=' + v);
        const vis = S.rows.map(Q => !Q.show || Q.show(c2)).join(), was = S.rows.map(Q => !Q.show || Q.show(c)).join();
        if (vis !== was || S.card !== card0 /* another map: its own picture */) { mmDraw(); const f = MM.body.querySelector('.schip[data-k="' + R.k + '"][data-v="' + v + '"]'); if (f && (document.body.classList.contains('gpnav') || MNAV.focus)) mnavSet(f); return; }
        for (const o of ch.children) o.classList.toggle('on', o.dataset.v === String(v)); c[R.k] = v; const si = MM.body.querySelector('.sgo i'); if (si) si.textContent = setupSum(k, c2); });
      b.dataset.k = R.k; b.dataset.v = String(v); ch.appendChild(b); }
    B.appendChild(row); }
  const go = mmBtn('tile hot wide sgo', mmSvg('play') + '<b>START</b><i>' + setupSum(k, c) + '</i>', () => setupGo(k)); B.appendChild(go); }
function setupSum(k, c) { if (k === 'shoot') return (c.mo === 'ffa4' ? 'FREE FOR ALL' : c.mo) + ' · ' + (c.rules === 'stock' ? c.lives + ' LIVES' : c.min + ' MIN') + ' · AI ' + ({ easy: 'EASY', medium: 'MEDIUM', hard: 'HARD', insane: 'REALLY HARD' })[c.ai];
  return c.team + ' · ' + (c.win === 'goals' ? 'FIRST TO ' + c.goals : c.min + ' MIN') + ' · AI ' + c.ai; }
function setupGo(k) { const S = SETUP[k], c = setupCfg(k); setupSave(k, c); modeLog('setup go ' + k + ' ' + JSON.stringify(c)); if (S.pre) S.pre(c); const url = S.go(c), nav = () => navGo(url); mmClose(true);
  if (selecting && typeof TGA !== 'undefined' && TGA.on && typeof selConfirm === 'function') selConfirm(nav); else nav(); }
if (MODES.on) { MMS.setup = { t: 'SETUP', draw: setupDraw }; for (const M of MODES.LIST) { if (M.id === 'shoot') { M.go = null; M.f = () => setupOpen('shoot'); } if (M.id === 'arena') { M.url = null; M.f = () => setupOpen('arena'); } } }
{ const st = document.createElement('style'); st.textContent = `
  #mm .mmbody.mmsetup { display: flex; flex-direction: column; gap: 9px; }
  #mm .mmsetup .spic { position: relative; width: 100%; height: 0; padding-top: 30%; overflow: hidden; border: 2px solid rgba(54,244,255,.6); clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px); flex: none; }
  #mm .mmsetup .spic img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 60%; }
  #mm .srow { display: flex; flex-direction: column; gap: 5px; flex: none; }
  #mm .srow > b { font: 900 italic 12px/1 system-ui, sans-serif; letter-spacing: .22em; color: #ffb0ec; }
  #mm .schips { display: flex; gap: 6px; }
  #mm .schip { flex: 1 1 0; min-width: 0; min-height: 50px; padding: 7px 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; color: #e9fbff;
    background: rgba(12,6,30,.6); border: 2px solid rgba(54,244,255,.45); clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px); transition: transform .08s; }
  #mm .schip:active { transform: scale(.96); }
  #mm .schip b { font: 900 italic 16px/1 system-ui, sans-serif; letter-spacing: .06em; color: #cfeff8; text-align: center; }
  #mm .schip i { font: 700 9px/1.2 system-ui, sans-serif; font-style: normal; letter-spacing: .03em; color: #9fc7d6; text-align: center; }
  #mm .schip.on { border-color: #ff3ad2; background: linear-gradient(135deg, rgba(255,58,210,.42), rgba(54,244,255,.16)); }
  #mm .schip.on b { color: #fff; } #mm .schip.on i { color: #ffe0f6; }
  #mm .mmsetup .sgo { flex: none; min-height: 62px; margin-top: 4px; }
  @media (orientation: landscape) { #mm .mmbody.mmsetup { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 14px; } #mm .mmsetup .spic, #mm .mmsetup .sgo { grid-column: 1 / -1; } #mm .mmsetup .spic { display: none; } #mm .schip { min-height: 44px; } #mm .mmsetup .sgo { min-height: 50px; } } /* sideways: no picture, so START is on screen without scrolling */`; document.head.appendChild(st); }

// ---- SHOOTOUT: the offline match against bots (build 2: STOCK or TIME, the AI level from the setup page)
const FIGHTS = { '1v1': { t: '1v1', n: 1, teams: [1] }, '2v2': { t: '2v2', n: 3, teams: [0, 1, 1] }, ffa4: { t: 'FREE FOR ALL', n: 3, teams: [1, 2, 3] } };
var FIGHT = { on: false, k: null, st: 'off', t0: 0, left: 0, chip: null, end: null, rules: 'stock', lives: 3, dur: 300 };
{ const q = new URLSearchParams(location.search), k = q.get('fight'); if (k && FIGHTS[k]) { FIGHT.on = true; FIGHT.k = k; FIGHT.rules = q.get('rules') === 'time' ? 'time' : 'stock';
    FIGHT.lives = Math.max(1, Math.min(9, +q.get('lives') || 3)); FIGHT.dur = (FIGHT.rules === 'time' ? Math.max(1, Math.min(15, +q.get('min') || 5)) : 10) * 60; /* STOCK: a 10 min cap (then the most lives left wins) */
    FIGHT.ai = q.get('ai'); } }
function fightSides() { const Y = BOT.youTeam, L = BOT.list, ally = L.filter(B => B.team === Y), foe = L.filter(B => B.team !== Y); return { ally, foe }; }
function fightScore() { const { ally, foe } = fightSides(), N = FIGHT.lives;
  if (FIGHT.k === 'ffa4') { const me = { n: 'YOU', k: BOT.youK, d: BOT.youD }, all = [me, ...foe.map(B => ({ n: B.name, k: B.k | 0, d: B.d | 0, B }))];
    if (FIGHT.rules === 'stock') { const alive = all.filter(o => o.d < N); return { ffa: 1, us: Math.max(0, N - me.d), them: alive.filter(o => o !== me).length, out: me.d >= N, alone: alive.length === 1 && alive[0] === me, all }; }
    let best = null; for (const o of all) if (o !== me && (!best || o.k > best.k)) best = o; return { ffa: 1, us: me.k, them: best ? best.k : 0, topN: best ? best.n : '', all }; }
  const kA = BOT.youK + ally.reduce((s, B) => s + (B.k | 0), 0), kB = foe.reduce((s, B) => s + (B.k | 0), 0), dA = BOT.youD + ally.reduce((s, B) => s + (B.d | 0), 0), dB = foe.reduce((s, B) => s + (B.d | 0), 0);
  if (FIGHT.rules === 'stock') { const pA = N * (1 + ally.length), pB = N * Math.max(1, foe.length); return { us: Math.max(0, pA - dA), them: Math.max(0, pB - dB) }; } /* a team's lives are pooled */
  return { us: kA, them: kB }; }
function fightStart() { const F = FIGHTS[FIGHT.k]; FIGHT.st = 'play'; FIGHT.t0 = performance.now(); FIGHT.left = FIGHT.dur; if (FIGHT.ai && typeof botDiff === 'function') botDiff(FIGHT.ai);
  botMatch(F.n, { teams: F.teams.map(t => BOT.youTeam + (t ? t : 0)), youTeam: BOT.youTeam }); BOT.youK = 0; BOT.youD = 0; for (const B of BOT.list) { B.k = 0; B.d = 0; }
  FIGHT.zeroed = new Set(BOT.list); modeLog('fight start ' + FIGHT.k + ' ' + FIGHT.rules + ' lives ' + FIGHT.lives + ' dur ' + FIGHT.dur + ' ai ' + (BOT.diff || '')); }
function fightEndShow(h, line) { const E = FIGHT.end; E.querySelector('h2').textContent = h; E.querySelector('p').textContent = line; E.classList.add('on');
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} try { sfxSet('ui', .6, 1.2, 1.3); } catch (e) {} try { const b = E.querySelector('button.hot'); if (document.body.classList.contains('gpnav') && b) b.focus(); } catch (e) {} }
function fightEnd(why) { if (FIGHT.st !== 'play') return; FIGHT.st = 'end'; const S = fightScore(); let h;
  if (S.ffa && FIGHT.rules === 'stock') h = S.out ? 'YOU\u2019RE OUT' : S.alone ? 'YOU WIN' : S.them === 0 ? 'YOU WIN' : 'TIME UP';
  else h = S.us > S.them ? 'YOU WIN' : S.us < S.them ? 'YOU LOSE' : 'DRAW';
  if (S.ffa && FIGHT.rules === 'stock' && why === 'time') h = S.us > 0 && S.them === 0 ? 'YOU WIN' : 'DRAW';
  modeLog('fight end ' + why + ' ' + h + ' ' + S.us + ':' + S.them); try { botMatch(0); } catch (e) {}
  const what = FIGHT.rules === 'stock' ? (S.ffa ? 'LIVES LEFT ' + S.us + ' · BOTS STILL IN ' + S.them : 'LIVES LEFT ' + S.us + ' : ' + S.them) : (S.ffa ? 'YOUR KOs ' + S.us + ' · BEST BOT ' + S.them : 'KOs ' + S.us + ' : ' + S.them);
  fightEndShow(h, FIGHTS[FIGHT.k].t + ' · ' + (FIGHT.rules === 'stock' ? FIGHT.lives + ' LIVES' : FIGHT.dur / 60 + ' MIN') + ' · ' + (why === 'time' ? 'TIME UP · ' : '') + what); }
function fightUi() { if (FIGHT.chip) return; const c = FIGHT.chip = document.createElement('div'); c.id = 'fightchip'; document.body.appendChild(c);
  const e = FIGHT.end = document.createElement('div'); e.id = 'fightend'; e.innerHTML = '<div class="card"><h2></h2><p></p></div>'; const cd = e.firstChild;
  const bt = (t, hot, f) => { const b = document.createElement('button'); b.textContent = t; if (hot) b.className = 'hot'; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); f(); }); b.addEventListener('click', ev => { if (ev.detail === 0) f(); }); cd.appendChild(b); }; /* click with detail 0 = a key / pad press on the focused button */
  bt('REMATCH', 1, () => { try { location.reload(); } catch (er) {} }); bt('BACK TO MENU', 0, () => navGo(modeMenuUrl())); document.body.appendChild(e);
  /* keys + pad on the end card (the menu's own nav is off in play): up / down picks, A / Enter presses, B / Esc = BACK TO MENU */
  const B = () => [...cd.querySelectorAll('button')], pick = i => { FIGHT.ei = (i + 2) % 2; B().forEach((b, k) => b.classList.toggle('foc', k === FIGHT.ei)); }, press = () => { const b = B()[FIGHT.ei || 0]; if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); };
  addEventListener('keydown', ev => { if (!e.classList.contains('on')) return; const k = ev.code; if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'KeyW' || k === 'KeyS') { pick((FIGHT.ei || 0) + 1); ev.preventDefault(); } else if (k === 'Enter' || k === 'Space') { press(); ev.preventDefault(); } else if (k === 'Escape') navGo(modeMenuUrl()); }, true);
  let gp0 = {}; setInterval(() => { if (!e.classList.contains('on')) return; let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(x => x && x.connected); } catch (er) {} if (!g) return; if (!cd.querySelector('.foc')) pick(FIGHT.ei || 0); const d = i => !!(g.buttons[i] && g.buttons[i].pressed), now = { a: d(0), b: d(1), u: d(12), dn: d(13) }, ax = g.axes[1] || 0; now.ay = ax < -.6 ? -1 : ax > .6 ? 1 : 0;
    if (now.a && !gp0.a) press(); if (now.b && !gp0.b) navGo(modeMenuUrl()); if ((now.u && !gp0.u) || (now.dn && !gp0.dn) || (now.ay && now.ay !== gp0.ay)) pick((FIGHT.ei || 0) + 1); gp0 = now; }, 50); }
function fightTick() { if (!FIGHT.on) return; fightUi();
  const live = !selecting && typeof WARMUP !== 'undefined' && !WARMUP.hold && !document.getElementById('load');
  if (FIGHT.st === 'off') { if (live) fightStart(); FIGHT.chip.style.display = 'none'; return; }
  if (FIGHT.st === 'play' && !FIGHT.placed && BOT.list.length) { try { let sp = spnHerSpot(); const late = performance.now() - FIGHT.t0 > 8000; if (!sp && late) sp = new THREE.Vector3(SLICE.spawn[0], SLICE.spawn[1], SLICE.spawn[2]); if (sp) { FIGHT.placed = 1; player.pos.copy(sp); if (player.vel) player.vel.set(0, 0, 0); modeLog('fight: her spot ' + sp.toArray().map(v => v.toFixed(0)).join(',')); } } catch (e) { FIGHT.placed = 1; } } /* she starts on the match's ground (the portal plaza is far above it), a spawn point out of the bots' sight; retried: it needs a FOE seated (2v2's first bot is her ally) */
  for (const B of BOT.list) if (!FIGHT.zeroed.has(B)) { FIGHT.zeroed.add(B); B.k = 0; B.d = 0; } /* a bot seated after the start counts from 0 */
  if (FIGHT.st === 'play' && FIGHT.rules === 'stock') for (const B of BOT.list) if ((B.d | 0) >= FIGHT.lives && B.down) B.down = Math.max(B.down, 1); /* STOCK: out of lives = it stays down (never respawns) */
  if (FIGHT.st === 'play' && !player.down && (FIGHT.pingT = (FIGHT.pingT || 0) - (FIGHT.dt || 0)) <= 0) { FIGHT.pingT = 5; try { botNoise(player.pos, BOT.you); } catch (e) {} } /* a small arena-less map: the bots 'hear' her every 5 s, so they come looking (no 70 m stand-off) */
  if (FIGHT.st === 'play' && !(typeof PAUSE !== 'undefined' && PAUSE.on)) { FIGHT.left -= FIGHT.dt || 0; const S = fightScore();
    if (FIGHT.rules === 'stock') { if (S.ffa ? (S.out || S.alone) : (S.us <= 0 || S.them <= 0)) fightEnd('out'); else if (FIGHT.left <= 0) fightEnd('time'); }
    else if (FIGHT.left <= 0) fightEnd('time'); }
  const S = fightScore(), sec = Math.max(0, Math.ceil(FIGHT.left)), clk = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), T = FIGHTS[FIGHT.k].t;
  let html; if (FIGHT.rules === 'stock') html = S.ffa ? '<small>' + T + ' · ' + FIGHT.lives + ' LIVES</small><span class="a">YOUR LIVES ' + S.us + '</span> · <span class="b">BOTS IN ' + S.them + '</span>'
      : '<small>' + T + ' · TEAM LIVES</small><span class="a">' + S.us + '</span> : <span class="b">' + S.them + '</span>';
  else html = S.ffa ? '<small>' + T + ' · MOST KOs</small><span class="a">YOU ' + S.us + '</span> · ' + clk + ' · <span class="b">' + S.topN + ' ' + S.them + '</span>' : '<small>' + T + ' · MOST KOs</small><span class="a">' + S.us + '</span> : <span class="b">' + S.them + '</span> · ' + clk;
  if (FIGHT.chip.innerHTML !== html) FIGHT.chip.innerHTML = html; FIGHT.chip.style.display = selecting ? 'none' : 'block'; }
var ARNM = { on: false, win: 'goals', lim: 3, st: 'off' };
{ const q = new URLSearchParams(location.search); if (/[?&]sb=arena\b/.test(location.search) && q.get('win')) { ARNM.on = true; ARNM.win = q.get('win') === 'time' ? 'time' : 'goals'; ARNM.lim = Math.max(1, Math.min(15, +q.get('lim') || 3)); } }
{ let tl = performance.now(); (function fightLoop() { requestAnimationFrame(fightLoop); const n = performance.now(); FIGHT.dt = Math.min(.25, (n - tl) / 1000); tl = n; try { fightTick(); } catch (e) { if (!FIGHT.err) { FIGHT.err = String(e); console.warn('[fight]', e); } } try { arnMatchTick(); } catch (e) { if (!ARNM.err) { ARNM.err = String(e); console.warn('[arena match]', e); } } })(); }

// ---- SMASHBALL MATCH RULES (build 2): the arena page with &win=goals|time&lim=N -- the end card when a side reaches the goals (after its goal beat) or the
// clock (05yg GS.clock, the HUD's own count-up) passes the minutes. The bots and the goal sequence are 05yb / 05yg's, untouched.
function arnMatchTick() { if (!ARNM.on || typeof ARN === 'undefined' || !ARN.on || typeof GS === 'undefined') return; fightUi();
  if (ARNM.st === 'off') { if (!selecting && !(typeof WARMUP !== 'undefined' && WARMUP.hold)) { ARNM.st = 'play'; ARNM.c0 = GS.clock; modeLog('arena match ' + ARNM.win + ' ' + ARNM.lim); } return; }
  const [a, b] = ARN.score, t = GS.clock - (ARNM.c0 || 0), left = Math.max(0, ARNM.lim * 60 - t), sec = Math.ceil(left);
  if (ARNM.st === 'play') { if (ARNM.win === 'goals' && Math.max(a, b) >= ARNM.lim && GS.ph !== 'goal') arnMatchEnd(); else if (ARNM.win === 'time' && left <= 0 && GS.ph !== 'goal') arnMatchEnd(); }
  const html = ARNM.win === 'goals' ? 'FIRST TO ' + ARNM.lim : 'TIME LEFT ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); /* the arena's own HUD has the score + its clock: this is only the rule */
  if (FIGHT.chip.innerHTML !== html) FIGHT.chip.innerHTML = html; FIGHT.chip.style.display = selecting ? 'none' : 'block'; FIGHT.chip.classList.add('arn'); }
function arnMatchEnd() { ARNM.st = 'end'; const [a, b] = ARN.score, h = a > b ? 'YOU WIN' : a < b ? 'YOU LOSE' : 'DRAW'; modeLog('arena end ' + h + ' ' + a + ':' + b);
  fightEndShow(h, 'SMASHBALL · ' + (ARNM.win === 'goals' ? 'FIRST TO ' + ARNM.lim : ARNM.lim + ' MIN') + ' · ' + a + ' : ' + b); }
{ const st = document.createElement('style'); st.textContent = '#fightchip.arn, body #fightchip.arn { top: calc(env(safe-area-inset-top) + 66px); padding: 3px 10px 4px; font-size: 11px; letter-spacing: .14em; color: #ffe0f6; border-width: 1px; }'; document.head.appendChild(st); }

setTimeout(() => { if (window.JAX) JAX.modes = { MODES, FIGHT, FIGHTS, ARNM, SETUP, setup: setupOpen, cfg: setupCfg, go: id => modeGo(MODES.LIST.find(M => M.id === id)), end: fightEnd, arnEnd: arnMatchEnd, back: modeBackToMenu, score: () => fightScore(), rbg: () => rbgStart(), log: () => MODES.log.join('\n') };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PLAY MENU: ' + (MODES.on ? 'CARDS (explore / drive / fight / sport)' : 'OLD (three tiles) -- reload'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); MODES.on = !MODES.on; try { localStorage.setItem('jax.modemenu', MODES.on ? 'CARDS' : 'OLD'); } catch (er) {} l(); }); perfRow('TITLE', b); }, 0);
