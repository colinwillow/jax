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
  if (T.type === 'puppet' && r.model) { const l = Math.hypot(dir.x, dir.z) || 1, k = Math.min(1.2, .5 + dmg * .25) * (kind === 'bullet' ? 1 : 1.7); r.flX = (r.flX || 0) + dir.x / l * k; r.flZ = (r.flZ || 0) + dir.z / l * k; }
  if (T.type === 'bot') { const l = Math.hypot(dir.x, dir.z) || 1, k = Math.min(1, .35 + dmg * .22) * (kind === 'bullet' ? 1 : 1.6);
    r.flX = (r.flX || 0) + dir.x / l * k; r.flZ = (r.flZ || 0) + dir.z / l * k;
    if (!killed && !r.kd) { const fwd = (dir.x * Math.sin(r.yaw) + dir.z * Math.cos(r.yaw)) / l, fromBack = fwd > .35;   /* pushed along its facing = hit from behind */
      const heavy = kind === 'blast' || dmg >= 4 || (kind === 'melee' && dmg >= 3), big = heavy || kind !== 'bullet' || dmg >= 2, moving = Math.hypot(r.vel.x, r.vel.z) > 1.5 && r.grounded;
      r.hitN = (r.hitN || 0) + 1; const hh = r.hitN % 2 ? 'hithead1' : 'hithead2';
      if (heavy) { r.kd = { ph: 'fly', back: !fromBack, t: 0 }; r.vel.y = Math.max(r.vel.y, 6); r.grounded = false; r.melHit = 0; }   /* KNOCKED DOWN: flies, lands, gets up (her own clips) */
      else if (big) { r.stagT = .42; r.melHit = 0; r.fireCd = Math.max(r.fireCd || 0, .35); botOnce(r, !fromBack && r.A.hitback ? 'hitback' : hh, .45); }   /* a full-body react */
      else botOnce(r, hh, .4, moving); } }   /* a small hit: the head-snap -- on the upper body while it runs, whole while it stands */
  if (!mine || !at) return;
  hitSound(T.type === 'enemy' ? 'metal' : 'body', killed);
  if (HFX.marker) { const M = HFX.mk, xh = document.getElementById('xhair'); M.t = killed ? .3 : M.kill && M.t > 0 ? M.t : .12; M.d = M.t; M.kill = killed || (M.kill && M.t > .12);
    if (xh && xh.classList.contains('on')) { M.x = innerWidth / 2; M.y = innerHeight / 2; } else if (!hfxScreen(at, M)) { M.x = innerWidth / 2; M.y = innerHeight / 2; } }
  if (HFX.nums && dmg > 0) hfxNum(r, at, dmg, killed); }
// a kill told back later (online: the victim's phone decides its KO)
function hitKill() { onHit({ type: 'puppet', ref: {} }, 0, _hfxV.set(0, 0, 1), 'bullet', camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(10)), { mine: true, killed: true }); }
// ---- the sound (build 446, his: no procedural / synth sounds): ALL RECORDED (06 SNDS, audio/AUDIO.md) -- the HIT MARKER tick (a crisp click + a small
// metal tink + a touch of weight), over a BODY thud (players / bots) or a METAL ping off the shared bullet-impact set (robots / enemies); a kill adds the
// KILL CONFIRM (a blade shing + a bell glint over a low thump). One per 45 ms (the voice cap), a little pan + pitch jitter.
function hitSound(mat, killed) { const now = performance.now(); if (now - HFX.tick < 45) return; HFX.tick = now; if (typeof AC === 'undefined' || !AC) return;
  sfxPick('hm_tick', killed ? .55 : .5, .97, 1.06, .08);
  if (mat === 'metal') sfxPick('bh_metal', killed ? .45 : .32, 1.05, 1.25, .15); else sfxPick('hm_body', killed ? .6 : .42, .95, 1.08, .15);
  if (killed) sfxPick('hm_kill', .75, .98, 1.03, .1); }
// ---- damage numbers: pooled spans, projected every frame; a quick burst on one target adds up into one number
function hfxNum(ref, at, dmg, killed) { let N = HFX.list.find(n => n.ref === ref && n.t < HFX.merge && !n.killed);
  if (!N) { if (HFX.list.length >= HFX.max) { const old = HFX.list.shift(); old.el.style.opacity = 0; HFX.pool.push(old.el); }
    const el = HFX.pool.pop() || (() => { const s = document.createElement('div'); s.style.cssText = 'position:absolute;left:0;top:0;font:800 15px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000;white-space:nowrap;will-change:transform,opacity'; hfxLayer.appendChild(s); return s; })();
    N = { el, ref, p: at.clone(), dmg: 0, t: 0, ox: rand(-14, 14) }; HFX.list.push(N); }
  N.dmg += dmg; N.t = 0; N.pop = 1; N.killed = killed; N.p.copy(at);
  const v = N.dmg, txt = v >= 10 || Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1); N.el.textContent = txt;
  N.el.style.color = killed ? '#ffd34a' : v >= 3 ? '#ffe08a' : '#ffffff'; N.el.style.fontSize = (killed ? 24 : Math.min(22, 14 + v * 1.5)) + 'px'; }
const _hfxS = { x: 0, y: 0 };
function hfxTick(dt) { try { pfbTick(dt); } catch (e) { BOT.err = 'pfb ' + e.message; } /* her side (below) */
  if (NET.on) for (const id in NET.peers) { const P = NET.peers[id]; if (P.model && (P.flX || P.flZ)) hfxPupFlinch(P, dt); }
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
// a remote player's predicted react: their chest + head kicked back from my hit, on top of the pose 11 netDraw just set (no pile-up: it is absolute each frame)
function hfxPupFlinch(P, dt) { const fx = P.flX, fz = P.flZ, k = Math.exp(-9 * dt); P.flX = fx * k; P.flZ = fz * k; if (Math.abs(fx) + Math.abs(fz) < .01) { P.flX = P.flZ = 0; return; }
  const a = Math.hypot(fx, fz), ax = new THREE.Vector3(fz / a, 0, -fx / a), ang = -Math.min(.75, a * .4); P.model.updateMatrixWorld(true);
  if (P.spine2) botTurn(P.spine2, ax, ang * .65); if (P.head) botTurn(P.head, ax, ang * .5); }
// ---- the heroes' materials take 09's EHIT term (the mesh flash on bots + puppets: their clones share these materials) -- once each, as they load
function hfxPatch() { for (const id in RECS) { const R = RECS[id]; if (R._hfx) continue; R._hfx = 1; R.scene.traverse(o => { if (o.isMesh && !o.userData.xray) for (const m of [].concat(o.material)) ehitPatch(m); }); } }
setInterval(hfxPatch, 1000);

// ---------------------------------------------------------------- HER SIDE (his: "It needs to be OBVIOUS that you're getting shot: she needs to make NOISES, and the screen...
// I kept thinking the game reset; I was actually dying without noticing. After you die there should be a reset that says READY... GO.")
// Watched, not hooked: every new hit on her (P.hitN -- so a hit shows even in GOD mode, where it does no damage) and every drop of her HP.
//  * A HIT: a hurt GRUNT (5 recorded variants, one per .5 s at most), a red VIGNETTE pulse at the screen edges, a red ARC toward whoever hit her (a bot /
//    player that says where it is -- P.hitFrom -- else the way the blow pushed her), a small camera shake, the HP bar SHAKES (green -> amber -> red).
//  * LOW (25% or less): a HEARTBEAT, the picture drains of colour, the edges breathe red.
//  * DOWN: a dramatic beat -- slow motion (~.45 s at .3x), a groan, the screen dims, a centred K.O. card.
//  * BACK UP: READY... GO! (her voice + a sting); control returns on GO (P.readyT holds the sticks, 10 update).
const PFB = { seen: null, hp: null, wasDown: false, voiceT: 0, beatT: 0, low: 0, pvx: 0, pvz: 0, arcs: [], cardT: 0, phase: '' };
const pfbLayer = document.createElement('div'); pfbLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:18;overflow:hidden'; document.body.appendChild(pfbLayer);
const pfbDesat = document.createElement('div'); pfbDesat.style.cssText = 'position:absolute;inset:0;background:#808080;mix-blend-mode:saturation;opacity:0'; pfbLayer.appendChild(pfbDesat);
const pfbVig = document.createElement('div'); pfbVig.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse at center, rgba(255,0,30,0) 50%, rgba(255,10,40,.75) 100%);opacity:0'; pfbLayer.appendChild(pfbVig);
const pfbDim = document.createElement('div'); pfbDim.style.cssText = 'position:absolute;inset:0;background:#05000a;opacity:0;transition:opacity .5s'; pfbLayer.appendChild(pfbDim);
for (let i = 0; i < 3; i++) { const a = document.createElement('div'); a.style.cssText = 'position:absolute;left:50%;top:50%;width:min(62vw,62vh);height:min(62vw,62vh);border-radius:50%;border-top:7px solid rgba(255,40,60,.95);filter:drop-shadow(0 0 6px rgba(255,0,40,.9));opacity:0;will-change:transform,opacity';
  pfbLayer.appendChild(a); PFB.arcs.push({ el: a, t: 0, ang: 0 }); }
const pfbCard = document.createElement('div'); pfbCard.style.cssText = 'position:fixed;left:50%;top:42%;z-index:40;pointer-events:none;font:900 min(17vw,92px)/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;opacity:0;white-space:nowrap;will-change:transform,opacity';
document.body.appendChild(pfbCard);
function pfbCardShow(txt, col, glow) { pfbCard.textContent = txt; pfbCard.style.color = col; pfbCard.style.textShadow = `0 0 18px ${glow}, 0 0 4px #000, 0 3px 0 rgba(0,0,0,.6)`; PFB.cardT = 0; }
function pfbTone(f0, f1, dur, vol, type = 'sine', at = 0) { const A = typeof AC !== 'undefined' && AC; if (!A) return; try { const t = A.currentTime + at, o = A.createOscillator(), g = A.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g); g.connect(OUT()); o.start(t); o.stop(t + dur + .05); } catch (e) {} }
function pfbHurt(P, dmg) { const now = performance.now();
  if (typeof sfxHurt === 'function') sfxHurt(Math.max(1, dmg)); /* the sound session's hurt set (06) */ else if (now - PFB.voiceT > 500) { PFB.voiceT = now; sfxSet('vo_hurt', .75, .96, 1.06); }
  PFB.vig = Math.min(1, .55 + dmg * .12); shake = Math.max(shake, .1 + Math.min(.15, dmg * .04));
  try { hpEl.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 5px))' }, { transform: 'translateX(calc(-50% + 5px))' }, { transform: 'translateX(calc(-50% - 3px))' }, { transform: 'translateX(-50%)' }], { duration: 260 }); } catch (e) {}
  // where it came from: the shooter (bots / players say), else against the push the blow gave her
  let fx = 0, fz = 0; if (P.hitFrom && now - (P.hitFromT || 0) < 400) { fx = P.hitFrom.x - P.pos.x; fz = P.hitFrom.z - P.pos.z; }
  else { fx = -(P.vel.x - PFB.pvx); fz = -(P.vel.z - PFB.pvz); if (Math.hypot(fx, fz) < 1) return; }
  camera.getWorldDirection(_hfxV); const cf = Math.atan2(_hfxV.x, _hfxV.z), hf = Math.atan2(fx, fz), ang = -(hf - cf);   /* 0 = in front (the top of the screen) */
  const A = PFB.arcs.reduce((a, b) => a.t < b.t ? a : b); A.t = 1; A.ang = ang; }
function pfbDeath() { SLOW.t = .45; if (typeof sfxDown === 'function') sfxDown(); else { sfxSet('vo_down', .9, .97, 1.03); pfbTone(140, 45, .7, .3, 'sine'); } PFB.lowOn = false; pfbDim.style.opacity = .5; PFB.phase = 'ko'; pfbCardShow('K.O.', '#ffffff', 'rgba(255,30,60,.95)'); }
function pfbRespawn(P) { pfbDim.style.opacity = 0; PFB.sndRG = typeof sfxReadyGo === 'function' && sfxReadyGo() > 0; /* the sound session's READY... GO (06): GO lands at HURTSND.goAt */
  P.readyT = PFB.sndRG && typeof HURTSND !== 'undefined' ? HURTSND.goAt : .85; PFB.phase = 'ready'; PFB.readyAt = performance.now(); pfbCardShow('READY...', '#bff8ff', 'rgba(40,220,255,.9)'); if (!PFB.sndRG) sfxSet('vo_ready', .95, 1, 1); }
function pfbTick(dt) { const P = player, now = performance.now();
  if (selecting) { if (PFB.phase) { PFB.phase = ''; pfbCard.style.opacity = 0; pfbDim.style.opacity = 0; } pfbVig.style.opacity = 0; pfbDesat.style.opacity = 0; PFB.seen = null; return; }
  const n = P.hitN || 0; if (PFB.seen == null) PFB.seen = n; const hp = P.hp ?? HP.max;
  if (n > PFB.seen && !P.down) pfbHurt(P, Math.max(0, (PFB.hp ?? hp) - hp)); PFB.seen = n;
  const isDown = P.down > 0; if (isDown && !PFB.wasDown) pfbDeath(); if (!isDown && PFB.wasDown) pfbRespawn(P); PFB.wasDown = isDown;
  PFB.hp = hp; PFB.pvx = P.vel.x; PFB.pvz = P.vel.z;
  // READY... GO!
  if (P.readyT > 0) { P.readyT -= dt; if (P.readyT <= 0 && PFB.phase === 'ready') { PFB.phase = 'go'; pfbCardShow('GO!', '#ffe14a', 'rgba(255,170,0,.95)'); if (!PFB.sndRG) { sfxSet('vo_go', 1, 1, 1);
      pfbTone(523, 523, .35, .14, 'square'); pfbTone(659, 659, .35, .12, 'square', .07); pfbTone(784, 784, .5, .12, 'square', .14); } } }
  if (PFB.phase) { PFB.cardT += dt; const u = PFB.cardT, life = PFB.phase === 'go' ? .7 : PFB.phase === 'ko' ? 99 : 9, inK = Math.min(1, u / .12);
    const s = (PFB.phase === 'go' ? 1 + .6 * Math.max(0, .15 - u) * 6 : 1.35 - .35 * inK);
    pfbCard.style.opacity = Math.min(inK, Math.max(0, (life - u) / .25)); pfbCard.style.transform = `translate(-50%,-50%) scale(${s})`;
    if (PFB.phase === 'go' && u > life) { PFB.phase = ''; pfbCard.style.opacity = 0; } }
  // the vignette pulse, the arcs, LOW health (heartbeat + the colour drains + the edges breathe)
  const low = !isDown && hp > 0 && hp <= HP.max * .25; PFB.low = damp(PFB.low, low ? 1 : 0, 3, dt);
  const hb = typeof sfxLowHp === 'function'; /* the sound session's heartbeat (06): on with k = closeness to death, off when she climbs out / goes down */
  if (hb) { const k = clamp(1 - hp / (HP.max * .25), 0, 1); if (low && (!PFB.lowOn || Math.abs(k - (PFB.lowK ?? -1)) > .05)) { sfxLowHp(true, k); PFB.lowK = k; } if (!low && PFB.lowOn && !isDown) sfxLowHp(false); PFB.lowOn = low; }
  if (low) { PFB.beatT -= dt; if (PFB.beatT <= 0) { PFB.beatT = .82; if (!hb) { pfbTone(70, 42, .16, .32); pfbTone(64, 40, .14, .22, 'sine', .2); } PFB.vig = Math.max(PFB.vig || 0, .38); } }
  PFB.vig = Math.max(0, (PFB.vig || 0) - dt * 2.2); pfbVig.style.opacity = Math.min(1, PFB.vig + PFB.low * (.18 + .1 * Math.sin(now / 130)) + (isDown ? .45 : 0));
  pfbDesat.style.opacity = (PFB.low * .75).toFixed(3);
  for (const A of PFB.arcs) { if (A.t <= 0) { if (A.el.style.opacity !== '0') A.el.style.opacity = 0; continue; } A.t = Math.max(0, A.t - dt * 1.3);
    A.el.style.opacity = Math.min(1, A.t * 1.6); A.el.style.transform = `translate(-50%,-50%) rotate(${A.ang}rad) scale(${1 + (1 - A.t) * .08})`; } }

// ---- THE PERF PANEL (last)
{ const row = document.querySelector('#perf .prow');
  if (row) for (const [k, key, name] of [['marker', 'jax.hitmark', 'HIT MARKER'], ['nums', 'jax.dmgnum', 'DMG NUMBERS']]) { const b = document.createElement('button'); const lbl = () => b.textContent = name + ' ' + (HFX[k] ? 'ON' : 'OFF'); lbl(); row.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HFX[k] = !HFX[k]; try { localStorage.setItem(key, HFX[k] ? '1' : '0'); } catch (er) {} lbl(); }); } }
if (window.JAX) Object.assign(window.JAX, { HFX, onHit });
