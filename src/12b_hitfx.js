// ---------------------------------------------------------------- HIT FEEDBACK (his: "We need a better way to know if you're HITTING somebody. An AI character was fighting me
// and I can't tell if I'm hitting it or not. There needs to be a HIT REACTION, a SOUND, and a VISUAL. How do other games do it? Do they light up, flinch, flash?")
// The shooter's toolkit, through ONE path: onHit(target, dmg, dir, kind, at, { mine, killed }) -- called by the bot hurt (12 botHurt), the enemy hit feel
// (09 enemyHitFx, her bullets) and the online puppet hit (11 netHit + a KO back). target = { type: 'bot' | 'puppet' | 'enemy', ref }.
//  * ON THE TARGET (everyone's view): a bright MESH FLASH where it landed (09's EHIT slots -- one shared uniform set, nothing recompiles per hit; the heroes'
//    materials get the EHIT term once, at load), a FLINCH (a bot's chest + head kicked away from the blow, springing back), and on big hits (the blade, a blast,
//    2+ damage) a STAGGER: a short hit-react that cuts its kick and holds its trigger. Sparks at the point (12 botHurt).
//  * FOR THE SHOOTER (mine only): a HIT MARKER -- an X at the point it landed (at the crosshair while aiming over the shoulder) for ~.12 s, bigger + red on a
//    KILL; a HIT SOUND -- a crisp synthesized tick over a body thump (a metal ping on robots / enemies), a deeper two-note confirm on a kill, capped to one
//    per 45 ms; DAMAGE NUMBERS -- small, rising, fading, the hits on one target in a quick burst ADD UP into one number, a kill's number big and gold.
//  * The bots' HP BAR sits above the name, thin, and drops with a trailing white DAMAGE CHUNK that catches up a beat later.
// Perf panel: HIT MARKER ON / OFF, DMG NUMBERS ON / OFF (remembered).
const HFX = { marker: true, nums: true, tick: 0, list: [], pool: [], max: 12, rise: 1.1, life: .8, merge: .3 };
try { HFX.marker = localStorage.getItem('jax.hitmark') !== '0'; HFX.nums = localStorage.getItem('jax.dmgnum') !== '0'; } catch (e) {}
const hfxLayer = document.createElement('div'); hfxLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden'; document.body.appendChild(hfxLayer);
const hfxMark = document.createElement('div'); hfxMark.style.cssText = 'position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0;will-change:transform,opacity';
for (const r of [45, 135, 225, 315]) { const b = document.createElement('div'); b.style.cssText = `position:absolute;left:12px;top:0;width:2.5px;height:8px;border-radius:1px;background:#fff;box-shadow:0 0 3px rgba(0,0,0,.9);transform-origin:1.25px 13px;transform:rotate(${r}deg)`; hfxMark.appendChild(b); }
hfxLayer.appendChild(hfxMark); HFX.mk = { t: 0, d: .12, kill: false, x: 0, y: 0 };
const _hfxV = new THREE.Vector3();
function hfxScreen(p, out) { _hfxV.copy(p).project(camera); if (_hfxV.z > 1 || Math.abs(_hfxV.x) > 1.05 || Math.abs(_hfxV.y) > 1.05) return false; out.x = (_hfxV.x * .5 + .5) * innerWidth; out.y = (-_hfxV.y * .5 + .5) * innerHeight; return true; }
// the target's EHIT stand-in (09 enemyHitFx follows .pos while .alive)
function hfxG(T) { const r = T.ref; if (T.type === 'enemy') return r;
  if (!r._hfxG) r._hfxG = T.type === 'bot' ? { pos: r.pos, h: 1.8, get alive() { return !r.down; } } : { get pos() { return r.model ? r.model.position : _hfxV.set(0, -999, 0); }, h: 1.8, alive: true };
  return r._hfxG; }
function onHit(T, dmg, dir, kind, at, o = {}) { const mine = !!o.mine, killed = !!o.killed, r = T.ref;
  if (!at) { const b = T.type === 'bot' ? r.pos : T.type === 'puppet' && r.model ? r.model.position : r.pos; at = b ? b.clone().setY(b.y + 1.1) : null; }
  if (T.type !== 'enemy' && at) { try { enemyHitFx(hfxG(T), Math.max(1, dmg), dir, at, killed && mine, { blast: true }); } catch (e) {} }   /* the mesh flash (+ a kill's beat when it is mine) */
  if (T.type === 'bot') { const l = Math.hypot(dir.x, dir.z) || 1, k = Math.min(1, .35 + dmg * .22) * (kind === 'bullet' ? 1 : 1.6);
    r.flX = (r.flX || 0) + dir.x / l * k; r.flZ = (r.flZ || 0) + dir.z / l * k;
    if (!killed && (kind !== 'bullet' || dmg >= 2)) { r.stagT = .42; r.melHit = 0; r.fireCd = Math.max(r.fireCd || 0, .35); } }
  if (!mine || !at) return;
  hitSound(T.type === 'enemy' ? 'metal' : 'body', killed);
  if (HFX.marker) { const M = HFX.mk, xh = document.getElementById('xhair'); M.t = killed ? .3 : M.kill && M.t > 0 ? M.t : .12; M.d = M.t; M.kill = killed || (M.kill && M.t > .12);
    if (xh && xh.classList.contains('on')) { M.x = innerWidth / 2; M.y = innerHeight / 2; } else if (!hfxScreen(at, M)) { M.x = innerWidth / 2; M.y = innerHeight / 2; } }
  if (HFX.nums && dmg > 0) hfxNum(r, at, dmg, killed); }
// a kill told back later (online: the victim's phone decides its KO)
function hitKill() { onHit({ type: 'puppet', ref: {} }, 0, _hfxV.set(0, 0, 1), 'bullet', camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10)), { mine: true, killed: true }); }
// ---- the sound: a synth tick (always crisp, no file to wait for) over a recorded layer
function hitSound(mat, killed) { const now = performance.now(); if (now - HFX.tick < 45) return; HFX.tick = now; const A = typeof AC !== 'undefined' && AC; if (!A) return;
  try { const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(killed ? 1250 : 2350, t); o.frequency.exponentialRampToValueAtTime(killed ? 620 : 1500, t + (killed ? .12 : .035));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(killed ? .22 : .14, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + (killed ? .2 : .06)); o.connect(g); g.connect(OUT()); o.start(t); o.stop(t + .25);
    if (killed) { const o2 = A.createOscillator(), g2 = A.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(1870, t + .07); g2.gain.setValueAtTime(0, t + .07); g2.gain.linearRampToValueAtTime(.16, t + .075); g2.gain.exponentialRampToValueAtTime(.001, t + .22); o2.connect(g2); g2.connect(OUT()); o2.start(t + .07); o2.stop(t + .3); } } catch (e) {}
  if (mat === 'metal') sfxSet('ping', killed ? .3 : .16, 1.5, 1.8); else sfxSet('sw_flesh', killed ? .45 : .22, 1.15, 1.35); }
// ---- damage numbers: pooled spans, projected every frame; a quick burst on one target adds up into one number
function hfxNum(ref, at, dmg, killed) { let N = HFX.list.find(n => n.ref === ref && n.t < HFX.merge && !n.killed);
  if (!N) { if (HFX.list.length >= HFX.max) { const old = HFX.list.shift(); old.el.style.opacity = 0; HFX.pool.push(old.el); }
    const el = HFX.pool.pop() || (() => { const s = document.createElement('div'); s.style.cssText = 'position:absolute;left:0;top:0;font:800 15px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000;white-space:nowrap;will-change:transform,opacity'; hfxLayer.appendChild(s); return s; })();
    N = { el, ref, p: at.clone(), dmg: 0, t: 0, ox: rand(-14, 14) }; HFX.list.push(N); }
  N.dmg += dmg; N.t = 0; N.pop = 1; N.killed = killed; N.p.copy(at);
  const v = N.dmg, txt = v >= 10 || Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1); N.el.textContent = txt;
  N.el.style.color = killed ? '#ffd34a' : v >= 3 ? '#ffe08a' : '#ffffff'; N.el.style.fontSize = (killed ? 24 : Math.min(22, 14 + v * 1.5)) + 'px'; }
const _hfxS = { x: 0, y: 0 };
function hfxTick(dt) {
  const M = HFX.mk; if (M.t > 0) { M.t -= dt; const u = Math.max(0, M.t / M.d), s = (M.kill ? 1.45 : 1) * (1 + .35 * u);
    hfxMark.style.opacity = Math.min(1, u * 2.2); hfxMark.style.transform = `translate(${M.x}px,${M.y}px) scale(${s})`;
    if (hfxMark._k !== M.kill) { hfxMark._k = M.kill; for (const b of hfxMark.children) b.style.background = M.kill ? '#ff3a4a' : '#fff'; } } else if (hfxMark.style.opacity !== '0') hfxMark.style.opacity = 0;
  for (let i = HFX.list.length - 1; i >= 0; i--) { const N = HFX.list[i]; N.t += dt; N.pop = Math.max(0, (N.pop || 0) - dt * 7);
    if (N.t > HFX.life || selecting) { N.el.style.opacity = 0; HFX.pool.push(N.el); HFX.list.splice(i, 1); continue; }
    _hfxV.copy(N.p); _hfxV.y += .35 + N.t * HFX.rise; if (!hfxScreen(_hfxV, _hfxS)) { N.el.style.opacity = 0; continue; }
    N.el.style.opacity = Math.min(1, (HFX.life - N.t) / .25); N.el.style.transform = `translate(${_hfxS.x + N.ox}px,${_hfxS.y}px) translate(-50%,-50%) scale(${1 + .45 * N.pop})`; } }
// ---- a bot's flinch: its chest + head kicked away from the blow (after its aim turn, 12 botAnim), springing back
function hfxFlinch(B, dt) { const fx = B.flX || 0, fz = B.flZ || 0; if (Math.abs(fx) + Math.abs(fz) < .005) return; const k = Math.exp(-11 * dt); B.flX = fx * k; B.flZ = fz * k;
  const ax = _hfxV.set(fz, 0, -fx); const a = Math.hypot(fx, fz); ax.divideScalar(a || 1); const ang = -Math.min(.6, a * .32); /* tipped back, away from the hit */
  if (B.bones.Spine2) botTurn(B.bones.Spine2, ax, ang * .6); if (B.bones.Head) botTurn(B.bones.Head, ax, ang * .5); }
// ---- the heroes' materials take 09's EHIT term (the mesh flash on bots + puppets: their clones share these materials) -- once each, as they load
function hfxPatch() { for (const id in RECS) { const R = RECS[id]; if (R._hfx) continue; R._hfx = 1; R.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) ehitPatch(m); }); } }
setInterval(hfxPatch, 1000);
// ---- THE PERF PANEL (last)
{ const row = document.querySelector('#perf .prow');
  if (row) for (const [k, key, name] of [['marker', 'jax.hitmark', 'HIT MARKER'], ['nums', 'jax.dmgnum', 'DMG NUMBERS']]) { const b = document.createElement('button'); const lbl = () => b.textContent = name + ' ' + (HFX[k] ? 'ON' : 'OFF'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HFX[k] = !HFX[k]; try { localStorage.setItem(key, HFX[k] ? '1' : '0'); } catch (er) {} lbl(); }); } }
if (window.JAX) Object.assign(window.JAX, { HFX, onHit });
