// ================================================================ THE CITY DURING A RACE (?sb=street): cityRace(true) before the grid, cityRace(false) after the podium. docs/CITY_ALIVE.md
//   Off the road and off the budget: the robots with their tower and crates go; the hero cannon goes; the open places (heroes', the corners' steel shields, the cannon's planks) stay as their far picture (1 draw), the heroes in them stand still in their light version.
//   Nothing is lost: what she had beaten stays beaten, the rest is back a moment after cityRace(false). ?race=1 on the street's page = on from the start. Test: Perf, VEHICLES/ROADS.
const CTYR = { on: false, P: null, near: CTYH.near, still: CTYH.still };
function cityRace(on) { on = !!on; if (!CPL.on || on === CTYR.on) return CTYR.on; CTYR.on = on; CTRB.off = SKYC.off = on; CTYH.near = on ? -9 : CTYR.near; CTYH.still = on ? 0 : CTYR.still;
  if (on) { CTYR.P = CPL.table.filter(P => P === SKYC.P || /^ctrb/.test(P.id) || CTYH.table.some(R => R.P === P)).map(P => [P, P.wake, P.sleep]); for (const [P] of CTYR.P) { P.wake = -1; P.sleep = -1; } }
  else { for (const [P, w, s] of CTYR.P) { P.wake = w; P.sleep = s; } CTYR.P = null; } return on; }
if (CPL.on && /[?&]race=1\b/.test(location.search)) cityRace(true);
setTimeout(() => { if (window.JAX) window.JAX.cityRace = cityRace; if (!CPL.on || typeof perfRow !== 'function') return; const b = document.createElement('button'), T = () => { b.textContent = 'CITY DURING A RACE: ' + (CTYR.on ? 'ON (robots gone, heroes light)' : 'OFF'); }; T(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); cityRace(!CTYR.on); T(); }); perfRow('VEHICLES/ROADS', b); }, 0);
