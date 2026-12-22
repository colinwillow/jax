// ---------------------------------------------------------------- THE BOOST GAUGE (Colin: "boost gauge is good but it needs to fit in with the other UI
// nicely"): a FOURTH ROW of his top-left bars, drawn in the panel's own language: a hex badge with an icon, the slanted dark-glass slot, the pale double
// line, ten leaning chunks like the health row. It hangs off the panel (a child of #hudstack), so it scales, fades and hides with it. Only while riding.
// The number is the ride's REAL boost: T.bst on the cars (hover and up jet spend the same one), RON.bst on the bike (or its timer on the old bike map).
// Orange = enough to start a boost; pale = still filling. Empty = two soft red flashes of the frame. No filter / shadow; the bar is one transform, set
// only when the amount moves. HUD LAYOUT RULE: the other pieces keep off it (hlayObst). Perf VEHICLES: BOOST GAUGE ON / OFF (jax.boostg).
const BGA = { on: 1, el: null, shown: false, last: -1, ok: null, empty: false, at: '', n: 0, err: '',
  /* [left, top, width] as parts of the panel, per art: right of the MENU badge under the last row; the others hang just under */
  P: { bsl: [.492, .85, .74], bsq: [.42, 1.0, .7], bst: [.06, 1.02, .5], def: [.3, 1.01, .55] } };
try { BGA.on = localStorage.getItem('jax.boostg') === '0' ? 0 : 1; } catch (e) {}
function bgaRead() { /* -> [amount 0..1, may a boost start] of what she rides now, or null */
  if (BIKE.ride) { if (RON.bike && BK.camAim) return [RON.bst, RON.held || RON.bst > .12]; const b = BIKE; return b.boostT > 0 ? [b.boostT / BK.boostT, true] : [1 - Math.min(1, b.boostCd / Math.max(.01, BK.boostCd)), b.boostCd <= 0]; }
  const T = TRK.ride ? TRK : VEH.list.find(v => v.ride); if (!T) return null; const b = T.bst ?? 1; return [Math.max(0, Math.min(1, b)), !!T.boosting || b > .2]; }
function bgaEl() { if (BGA.el) return BGA.el; const d = document.createElement('div'); d.id = 'boostg';
  d.style.cssText = 'position:absolute;z-index:3;pointer-events:none;opacity:0;display:none;transform:translateX(-8%);transition:opacity .22s ease,transform .22s ease-out';
  const N = 10, x0 = 61, step = 14.6, w = 11.2, seg = []; for (let i = 0; i < N; i++) { const x = x0 + i * step; seg.push(`M${x + 11} 11.5h${w}l-11 17h-${w}z`); }
  const hex = 'M3 20L14 3.5H38L49 20L38 36.5H14Z', bar = 'M50 6.5H225L203.5 33.500H41L50 20Z', path = seg.join('');
  d.innerHTML = `<svg viewBox="0 0 230 40" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><defs><clipPath id="bgaC"><path d="${path}"/></clipPath></defs>`
    + `<g stroke-linejoin="miter"><path d="${bar}" fill="rgba(20,26,36,.62)" stroke="rgba(40,48,60,.8)" stroke-width="6"/><path d="${bar}" fill="none" stroke="#d6dfe9" stroke-width="3.2"/>`
    + `<path d="${hex}" fill="rgba(30,37,48,.94)" stroke="rgba(40,48,60,.85)" stroke-width="6"/><path d="${hex}" fill="none" stroke="#d6dfe9" stroke-width="3.2"/></g>`
    + `<path d="M16 11.500L24.5 20L16 28.500M27 11.500L35.5 20L27 28.5" fill="none" stroke="#dbe4ee" stroke-width="4.4" stroke-linejoin="miter"/>`
    + `<path d="${path}" fill="rgba(205,215,226,.16)"/><g clip-path="url(#bgaC)"><path class="f" d="M71 11H${x0 + 11 + N * step}L${x0 + N * step} 29H60Z" fill="#ff9a3c"/></g>`
    + `<g class="r" opacity="0" fill="none" stroke="#ff4a5a" stroke-width="3"><path d="${bar}"/><path d="${hex}"/></g></svg>`;
  hudStack.appendChild(d); BGA.el = d; BGA.f = d.querySelector('.f'); BGA.r = d.querySelector('.r'); return d; }
function bgaPlace() { const w = hudStack.clientWidth, p = BGA.P[HUDART.cur] || BGA.P.def, k = HUDART.cur + w; if (k === BGA.at || w < 20) return; BGA.at = k;
  const W = w * p[2]; Object.assign(BGA.el.style, { left: p[0] * 100 + '%', top: p[1] * 100 + '%', width: W.toFixed(1) + 'px', height: (W * 40 / 230).toFixed(1) + 'px' }); }
function bgaTick() { const q = BGA.on && !selecting ? bgaRead() : null, el = q || BGA.el ? bgaEl() : null; if (!el) return;
  if (!!q !== BGA.shown) { BGA.shown = !!q; clearTimeout(BGA.to); if (q) { el.style.display = 'block'; bgaPlace(); void el.offsetWidth; el.style.opacity = '1'; el.style.transform = 'none'; BGA.empty = q[0] < .02; }
    else { el.style.opacity = '0'; el.style.transform = 'translateX(-8%)'; BGA.to = setTimeout(() => { if (!BGA.shown) el.style.display = 'none'; }, 260); } }
  if (!q) return; if (++BGA.n % 30 === 0) bgaPlace(); const b = q[0];
  if (Math.abs(b - BGA.last) > .003 || (b !== BGA.last && (b === 0 || b === 1))) { BGA.last = b; BGA.f.setAttribute('transform', `translate(${(-(1 - b) * 146).toFixed(2)} 0)`); }
  if (q[1] !== BGA.ok) { BGA.ok = q[1]; BGA.f.setAttribute('fill', q[1] ? '#ff9a3c' : '#b9a79a'); }
  if (b < .02 && !BGA.empty) { BGA.empty = true; BGA.r.animate([{ opacity: 0 }, { opacity: .85 }, { opacity: 0 }], { duration: 420, iterations: 2, easing: 'ease-in-out' }); } else if (b > .1) BGA.empty = false; }
truckPost = (f => function () { const r = f.apply(this, arguments); try { bgaTick(); } catch (e) { BGA.err = String(e); } return r; })(truckPost);
hlayObst = (f => function () { const o = f(); if (BGA.shown && hlayVis(BGA.el)) { const q = BGA.el.getBoundingClientRect(); o.push([q.left, q.top, q.right, q.bottom, 'boostg']); } return o; })(hlayObst);
setTimeout(() => { const b = document.createElement('button'), lb = () => b.textContent = 'BOOST GAUGE: ' + (BGA.on ? 'ON' : 'OFF'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BGA.on = BGA.on ? 0 : 1; try { localStorage.setItem('jax.boostg', String(BGA.on)); } catch (er) {} lb(); }); try { perfRow('VEHICLES', b); } catch (e) {}
  if (window.JAX) window.JAX.boostGauge = { G: BGA, read: bgaRead, tick: bgaTick }; }, 0);
