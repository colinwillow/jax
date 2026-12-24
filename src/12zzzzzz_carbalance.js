// ================================================================ CAR BALANCE: ONE TABLE FOR EVERY RIDE. docs/CAR_BALANCE.md
//   Colin: "the big cars turn badly AND are not faster, so why would you ever pick them? They need to balance out, otherwise everybody picks the same thing."
//   Four values, 0 .. 10, are all there is to say about a ride: SPEED, PICK-UP, TURNING, TOUGHNESS. Its driving numbers follow from them, and the bars on the pick screens are the same four.
//   The RAMBLER is the measure and does not change: its row gives back exactly its own numbers. No ride's turning circle can come out more than 15 % wider than the rambler's (TURNING 0).
//   A NEW RIDE: one row here; `node tools/cars_balance.mjs <id>` drives it round the fun track; tools/check.sh stops a ride without a row or one whose sum is out of the band.
//   Hers, the rivals', the online copies', the city's: all of them are cars made by vehMake (or the 4x4), stamped here. Perf VEHICLES: CAR BALANCE NEW / OLD (jax.carbalance). Debug: JAX.balance.
const CBLT = { /*      SPEED PICK-UP TURNING TOUGHNESS */
  rambler: [5, 5, 8, 5],
  cyan: [6, 6, 6, 4], kuro: [7, 4, 5, 5], mammoth: [6, 4, 7, 8], rodeo: [7, 3, 6, 8], _: [5, 7, 7, 5], stretch: [7, 4, 4, 7], robot: [6, 3, 7, 9], roach: [4, 8, 8, 3], peaches: [9, 3, 1, 1], pink: [4, 7, 10, 1],
  chopper: [5, 9, 6, 3], fatwheels: [6, 7, 4, 3], ring: [7, 6, 3, 2], battergun: [7, 4, 5, 7], rat: [5, 9, 8, 2], gunbuggy: [5, 4, 8, 7], hovercraft: [6, 3, 5, 5], egg: [1, 3, 4, 2],
  buggy: [5, 6, 8, 4], truck: [8, 3, 4, 10] };
const CBL = { on: (() => { try { return localStorage.getItem('jax.carbalance') !== 'OLD'; } catch (e) { return true; } })(), K: ['top', 'acc', 'accLow', 'brake', 'arcR', 'arcA', 'boostTop', 'boostAcc'], own: new Map(), err: 0 };
/* the four values -> the numbers it is driven with */
function cblNum(id) { const [s, p, t, h] = CBLT[id] || CBLT.rambler, q = 1 + (8 - t) * .018; return { top: 34 + (s - 5) * .6, acc: 21 + (p - 5) * 1.6, accLow: .32, brake: 28, arcR: 4.1 * q, arcA: 47 / q, boostTop: 1.4, boostAcc: 2.2, tough: 2 ** ((h - 5) / 6) /* x the damage it takes to blow it up */, shove: 1.4 * 2 ** ((h - 5) / 4.5) /* its weight in a bump */ }; }
/* which row a car belongs to: a rival is _<id>, an online copy _n<number> (its row of VEHD says), a car of the city city_<id> */
function cblId(T) { if (T === TRK) return 'truck'; const k = T.D && T.D.cbl || T.id; if (k === 'hero') return HC.id; const n = k.replace(/^city_/, '').replace(/^_(?=.)/, ''); return n === 'plain' ? '_' : CBLT[n] ? n : null; }
function cblStamp(T, id = cblId(T)) { if (!T || !id || !CBLT[id]) return; if (!T._cb0) { T._cb0 = {}; for (const k of CBL.K) T._cb0[k] = T[k]; } T.cbl = id; const N = cblNum(id); if (CBL.on) Object.assign(T, N); else { for (const k of CBL.K) if (T._cb0[k] === undefined) delete T[k]; else T[k] = T._cb0[k]; delete T.tough; delete T.shove; } }
/* the two that have no tyres, and the 4x4's own boost: numbers in their own tables */
function cblSet1(o, n) { let w = CBL.own.get(o); if (!w) { w = {}; for (const k in n) w[k] = o[k]; CBL.own.set(o, w); } for (const k in n) o[k] = CBL.on ? n[k] : w[k]; }
function cblOwn() { const air = (id, k) => { const N = cblNum(id); return { top: N.top, acc: N.acc * k, boost: 1.4, arc: [N.arcR * 1.17, N.arcA / 1.17], brk: 26 }; };
  cblSet1(HOVP, { ...air('hovercraft', 1.2), slide: 7, wet: 2, carve: .97, resp: 9 }); cblSet1(EGF, { ...air('egg', 1), boost: 1.3, slide: 5.5, carve: .97, resp: 8 }); cblSet1(TKB, { top: 1.4, acc: 2.2 });
  /* her scooter without its heart: a little quicker */ const N = cblNum('pink'), D = HCSETS.pink; if (D && D.drive) { cblSet1(D.drive, { top: N.top }); cblSet1(HSSC, { top: N.top + 2 }); } }
function cblAll() { cblOwn(); if (typeof TRK !== 'undefined') cblStamp(TRK); for (const V of VEH.list) cblStamp(V); }
function cblSet(on) { CBL.on = !!on; try { localStorage.setItem('jax.carbalance', on ? 'NEW' : 'OLD'); } catch (e) {} cblAll(); }
vehMake = (f => function () { const V = f.apply(this, arguments); try { if (V && V.id !== 'hero') cblStamp(V); } catch (e) { if (CBL.err++ < 4) console.warn('car balance', e); } return V; })(vehMake);
/* the air's turning circle for the two that float: the same law as the tyres' (12z drvArcR) */
function cblAir(K, v, thr) { const [r, a] = K.arc; return v < 14 ? 2.1 : v / (Math.sqrt(r * r + (v * v / a) ** 2) * (thr < -.1 ? .74 : thr < .1 ? .88 : 1)); }
cblAll();
setTimeout(() => { if (window.JAX) JAX.balance = { CBL, T: CBLT, num: cblNum, set: cblSet, id: cblId }; if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'CAR BALANCE: ' + (CBL.on ? 'NEW (one table, every ride worth picking)' : 'OLD'); l(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cblSet(!CBL.on); l(); }); perfRow('VEHICLES', b); }, 0);

// ---- THE FOUR BARS on the pick screens: the table itself, so they are true by construction. The menu's ride step (15g_ridepick) and the race garage each keep one plate
const CBLW = ['SPEED', 'PICK-UP', 'TURNING', 'TOUGHNESS'], cblRows = id => CBLT[id] ? CBLW.map((w, i) => [w, CBLT[id][i]]) : null;
/* a plate with the bars of one ride; .show(id | null) */
function cblPlate(at) { const e = uiCard({ size: 's', at }); e.classList.add('cblp'); e.style.pointerEvents = 'none'; e.show = id => { const R = id && cblRows(id); if (!R) { if (e.id0) { e.id0 = null; e.shut(); } return; } if (e.id0 === id) return; const c = (CYRN[id] || [])[2]; if (!e.bars) e.body.appendChild(e.bars = uiBars(R, { c })); else e.bars.set(R, c); if (!e.id0) e.open(); e.id0 = id; }; return e; }
/* the menu: under the title when the phone is upright, beside the ride's plate when it lies */
cyrTick = (f => function () { const r = f.apply(this, arguments); try { const on = selecting && CYR.live && FLOW.step === 'ride'; if (on || CBL.el && CBL.el.id0) { if (!CBL.el) { CBL.el = cblPlate('position:fixed;z-index:24;'); CBL.el.id = 'cblride'; } CBL.el.show(on ? CYR.id : null); } } catch (e) { if (CBL.err++ < 4) console.warn('ride bars', e); } return r; })(cyrTick);
/* the race garage: under the tiles of its RIDE tab */
rgMenu = (f => function () { const r = f.apply(this, arguments); try { if (RGM.p) { const R = RGM.on && RGM.tab === 'ride' && cblRows(RG.S[RG.me].pick.r); if (R && !RG.bars) { RG.bars = uiBars(R, {}); RG.bars.classList.add('cblg'); RGM.p.appendChild(RG.bars); } if (RG.bars) { RG.bars.style.display = R ? '' : 'none'; if (R) RG.bars.set(R, (CYRN[RG.S[RG.me].pick.r] || [])[2]); } } } catch (e) { if (CBL.err++ < 4) console.warn('garage bars', e); } return r; })(rgMenu);
{ const st = document.createElement('style'); st.textContent = '#cblride { left: 50%; transform: translateX(-50%); top: calc(env(safe-area-inset-top, 0px) + 17vh); } @media (orientation: landscape) { #cblride { left: auto; transform: none; right: calc(env(safe-area-inset-right, 0px) + 18px); top: calc(env(safe-area-inset-top, 0px) + 12px); } } #rgui .cblg { justify-content: center; padding: 9px 8px 2px; }'; document.head.appendChild(st); }
