// ================================================================ ONE MENU (Colin, Dec 24: "I can never find online race or anything ... Everything needs to be unified"). docs/MENU_FLOW.md "ONE MENU"
// Build 1: racing stands first on the ONLINE page, and a card in PLAY that can be played online says so. Debug: JAX.onemenu.
const ONE = { err: 0, badge: new Set(['race']) };
/* the RACE page's own choice (15s WHO WITH), then its page or straight to the race */
function oneRace(net, go) { const c = setupCfg('race'); c.net = net; setupSave('race', c); if (go) setupGo('race'); else setupOpen('race'); }
if (MODES.on && SETUP.race) { MMS.online.tiles.unshift({ l: 'RACE', s: 'whoever is there', ic: 'globe', hot: 1, wide: 1, f: () => oneRace('online') }, { l: 'RACE FRIENDS', s: 'a code to share', ic: 'link', wide: 1, f: () => oneRace('friends') });
  if (!MN.on) MMS.quick.draw = B => modesDraw(B);
  modesDraw = (f => function (B) { const r = f.apply(this, arguments); for (const b of B.querySelectorAll('.mcard')) if (ONE.badge.has(b.dataset.mode)) { const e = document.createElement('u'); e.className = 'onb'; e.textContent = 'ONLINE'; b.appendChild(e); } return r; })(modesDraw);
  const st = document.createElement('style'); st.textContent = `#mm .mcard .onb { position: absolute; right: 7px; top: 7px; z-index: 3; padding: 6px 9px 5px; font: 700 calc(11px * var(--dk, 1))/1 'Chakra Petch', sans-serif; letter-spacing: .06em; text-decoration: none; background: #c6ff2e; color: #142204; }`; document.head.appendChild(st); }
setTimeout(() => { if (window.JAX) JAX.onemenu = ONE; }, 0);
