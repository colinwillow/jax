/* FILTER (perf LOOK > FILTER: OFF / CRT / PIXEL): the switches + settings for the filter pass in look.js (fltPass). OFF is the default and costs nothing
   (no target, no pass). CRT: CRT STRENGTH, SCANLINE SIZE (CSS px, whole device px), CURVE, GHOST. PIXEL: PIXEL SIZE, PALETTE (+ DITHER), OUTLINES, STABLE.
   Saved as jax.flt* ; live. */
KL.flt = (() => { const g = (k, d) => { try { const v = localStorage.getItem('jax.flt' + k); return v == null ? d : v; } catch (e) { return d; } };
  return { mode: g('', 'OFF'), crtK: +g('k', .5), scan: +g('scan', 3), curve: g('curve', '1') === '1', ghost: g('ghost', '0') === '1',
    px: +g('px', 3), pal: +g('pal', 0), dith: g('dith', '1') === '1', outl: g('outl', '0') === '1', stable: g('stable', '1') === '1', focus: 8, off: null }; })();
if (!['OFF', 'CRT', 'PIXEL'].includes(KL.flt.mode)) KL.flt.mode = 'OFF';
function vflRow(label, opts, get, set, key, show) { const b = document.createElement('button'), F = KL.flt;
  const l = () => { b.textContent = label + ': ' + opts.find(o => o[0] === get())?.[1]; if (show) b.style.display = show() ? '' : 'none'; }; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const i = opts.findIndex(o => o[0] === get()), v = opts[(i + 1) % opts.length][0]; set(v);
    try { localStorage.setItem('jax.flt' + key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)); } catch (er) {} for (const f of VFL.rows) f(); });
  VFL.rows.push(l); perfRow('LOOK', b); }
const VFL = { rows: [] };
setTimeout(() => { if (typeof perfRow !== 'function') return; const F = KL.flt, crt = () => F.mode === 'CRT', pix = () => F.mode === 'PIXEL', OO = [[false, 'OFF'], [true, 'ON']];
  vflRow('FILTER', [['OFF', 'OFF'], ['CRT', 'CRT (retro TV)'], ['PIXEL', 'PIXEL (pixel art)']], () => F.mode, v => F.mode = v, '');
  vflRow('CRT STRENGTH', [[.3, 'LOW'], [.5, 'MED'], [.8, 'HIGH']], () => F.crtK, v => F.crtK = v, 'k', crt);
  vflRow('SCANLINE SIZE', [[2, 'FINE (2 px)'], [3, 'MED (3 px)'], [4, 'BIG (4 px)']], () => F.scan, v => F.scan = v, 'scan', crt);
  vflRow('CURVE', OO, () => F.curve, v => F.curve = v, 'curve', crt);
  vflRow('GHOST', OO, () => F.ghost, v => F.ghost = v, 'ghost', crt);
  vflRow('PIXEL SIZE', [[2, '2'], [3, '3'], [4, '4'], [6, '6'], [8, '8']], () => F.px, v => F.px = v, 'px', pix);
  vflRow('PALETTE', [[0, 'OFF'], [64, '64 colours'], [32, '32 colours'], [16, '16 colours']], () => F.pal, v => F.pal = v, 'pal', pix);
  vflRow('DITHER', OO, () => F.dith, v => F.dith = v, 'dith', () => pix() && F.pal > 0);
  vflRow('OUTLINES', OO, () => F.outl, v => F.outl = v, 'outl', pix);
  vflRow('STABLE (snap grid)', OO, () => F.stable, v => F.stable = v, 'stable', pix); }, 0);
/* STABLE's grid is sized at her distance from the camera (half-metre steps, so a dolly does not make the grid breathe) */
update = (up => function (dt) { const r = up.apply(this, arguments); try { if (KL.flt.mode === 'PIXEL') KL.flt.focus = camera.position.distanceTo(player.pos); } catch (e) {} return r; })(update);
