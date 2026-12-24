// ---- HUD: CAMERA / MUSIC / CRT BUTTONS (Colin, Dec 24: "I don't use any of them, they crowd the HUD"): the three small buttons are off the screen by default.
//      Their jobs stay: the view in SETTINGS > CAMERA, the boom box in the throwables (key N), the screen look in the debug panel.
//      Perf LOOK: HUD: CAMERA / MUSIC / CRT BUTTONS (jax.hud3 = '1' brings them back, live).
const HUD3 = { on: (() => { try { return localStorage.getItem('jax.hud3') === '1'; } catch (e) { return false; } })() };
{ const st = document.createElement('style'); st.textContent = 'body.nohud3 #cam, body.nohud3 #bbxbtn, body.nohud3 #fltbtn { display: none !important; }'; document.head.appendChild(st); document.body.classList.toggle('nohud3', !HUD3.on); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HUD: CAMERA / MUSIC / CRT BUTTONS: ' + (HUD3.on ? 'ON' : 'OFF'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HUD3.on = !HUD3.on; try { localStorage.setItem('jax.hud3', HUD3.on ? '1' : '0'); } catch (er) {} document.body.classList.toggle('nohud3', !HUD3.on); l(); }); perfRow('LOOK', b); }, 0);
