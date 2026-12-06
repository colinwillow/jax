// ---------------------------------------------------------------- ROBUGS (docs/COOP.md section 2, Colin Dec 6: "as Call of Duty calls its waves mode Zombies, ours is
// called ROBUGS"). The WAVES mode, built out of what is already in the city -- no arena, no second enemy system:
//  * THE SECTOR: the pipe-base sector nearest the start (05d hiveChunk's own roll -- found by building candidate chunks with the real generator, nearest first,
//    and remembered: jax.rb.sec). She is put by its machine; its SECTOR BEACON (05o) is ARMED QUIETLY for the run (no dome: the ring is what you hold).
//  * THE CHARGE: the beacon's charge (RBG.max). Every robug inside its ring (SECS.r + 3 m) drains it (RBG.drain a second each). 0 = the run is over.
//  * THE WAVES: a DIRECTOR spends a points BUDGET (RBG.base, x RBG.grow each wave, + RBG.perP per extra player) on robugs that come OUT of the sector's own bases --
//    its live generators and its pipe (you see each one come out, the HIVES rule) -- one every RBG.every s, never more than RBG.alive at once:
//    spider 1, wasp 3, flyer 3, golem 2, robot 6 (wave 1 spiders, then wasps, flyers, golems; every 5th wave a ROBOT). Their home is the beacon: they come for it.
//    The base's own roster spawning is quiet for the run (rbgQuiet). Kill a generator mid-wave = its share of the flow stops; dead generators grow back between waves.
//  * THE BREAK: wave cleared -> RBG.brk s: the supply ship drops a crate (05o secDropStart), then the next wave.
//  * THE END: the charge runs out, or (solo) she is knocked out -> the SCORE CARD (waves, robugs killed, time) with PLAY AGAIN / LEAVE (back to free roam).
//  * SCORE EVENTS for the points / XP system: window 'cy:score' CustomEvents, detail { id, ... } -- robugs_start, robugs_kill { kind }, robugs_wave_cleared { wave },
//    robugs_round_reached { wave }, robugs_run_over { wave, kills, secs } (co-op adds coop_revive, 11_net). Listed in docs/COOP.md.
// PLAY > ROBUGS > SOLO starts it (08_select). Perf ROBUGS: START / STOP, BREAK s, BUDGET x, DRAIN.
const RBG = { on: false, st: 'off', wave: 0, charge: 100, max: 100, drain: 1.6, base: 10, grow: 1.4, perP: .3, every: 1.1, alive: 18, brk: 20, budgetK: 1,
  cost: { spider: 1, wasp: 3, flyer: 3, golem: 2, robot: 6 }, S: null, B: null, live: [], kills: 0, t0: 0, find: null, el: null, card: null };
try { const o = JSON.parse(localStorage.getItem('jax.rb') || 'null'); if (o) { if (o.brk >= 5 && o.brk <= 60) RBG.brk = +o.brk; if (o.budgetK >= .25 && o.budgetK <= 4) RBG.budgetK = +o.budgetK; if (o.drain >= 0 && o.drain <= 6) RBG.drain = +o.drain; } } catch (e) {}
function rbgScore(id, o = {}) { try { window.dispatchEvent(new CustomEvent('cy:score', { detail: Object.assign({ id, mode: 'robugs', t: Date.now() }, o) })); } catch (e) {} }
function rbgQuiet(S) { return RBG.on && RBG.S === S; }
// ---- START: find the sector, put her there, arm its beacon quietly
function rbgStart() { rbgClear(); RBG.on = true; RBG.st = 'find'; RBG.wave = 0; RBG.kills = 0; RBG.charge = RBG.max; RBG.S = RBG.B = null; RBG.t0 = performance.now(); rbgCard(false);
  let c = null; try { c = JSON.parse(localStorage.getItem('jax.rb.sec') || 'null'); } catch (e) {}
  const L = []; if (c) L.push(c); const cs = CH.size; for (let r = 1; r <= 16; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    if (rng(dx, dz, 553)() > HIVE.chunkP || (typeof quietAt === 'function' && quietAt(dx * cs, dz * cs))) continue; L.push([dx, dz]); }
  L.sort((a, b) => (a === c ? -1 : b === c ? 1 : Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))); RBG.find = { L, i: 0 }; rbgPill(); }
function rbgSecOf(cx, cz) { const ch = chunks.get(cx + ',' + cz), S = ch && ch.hive; return S && S.hubs && S.hubs.length && !S.D.style ? S : null; }
function rbgFindStep() { const F = RBG.find; if (!F) return; for (let k = 0; k < 2 && F.i < F.L.length; k++) { const [cx, cz] = F.L[F.i++]; let S = rbgSecOf(cx, cz);
    if (!S && !chunks.has(cx + ',' + cz)) { try { genChunk(cx, cz); } catch (e) {} S = rbgSecOf(cx, cz); }
    if (S) { try { localStorage.setItem('jax.rb.sec', JSON.stringify([cx, cz])); } catch (e) {} RBG.find = null; RBG.cx = cx; RBG.cz = cz; rbgGo(S); return; } }
  if (F.i >= F.L.length) { RBG.find = null; hiveToast('NO HIVE FOUND', ''); rbgStop(); } }
function rbgGo(S) { const P = player; RBG.S = S; const c = S.c; P.pos.set(c.x + 7, hiveTop(c.x + 7, c.z + 7) + .2, c.z + 7); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); P.hp = HP.max; try { hpDraw(); } catch (e) {} RBG.st = 'arm'; }
function rbgArm() { const S = RBG.S && HIVE.live.includes(RBG.S) ? RBG.S : rbgSecOf(RBG.cx, RBG.cz); if (!S) return; RBG.S = S; const B = S.secB; if (!B) return;
  B.rb = true; B.bases.forEach((b, i) => { if (!B.lit[i]) try { secLightQuiet(B, i); } catch (e) {} }); B.ready = B.armed = true; B.saidSecured = B.saidDome = true; B.rim.visible = true; RBG.B = B;
  RBG.st = 'brk'; RBG.brkT = 6; hiveToast('ROBUGS', 'HOLD THE BEACON'); rbgScore('robugs_start'); }
// ---- THE DIRECTOR
function rbgBudget(w) { const n = 1 + (typeof netHumanIds === 'function' && NET.on ? netHumanIds().length : 0); return Math.round(RBG.base * Math.pow(RBG.grow, w - 1) * (1 + RBG.perP * (n - 1)) * RBG.budgetK); }
function rbgKinds(w) { const k = ['spider']; if (w >= 2) k.push('wasp'); if (w >= 3) k.push('flyer'); if (w >= 4) k.push('golem'); return k; }
function rbgWave() { RBG.wave++; RBG.budget = rbgBudget(RBG.wave); RBG.spent = 0; RBG.boss = RBG.wave % 5 === 0; RBG.spT = 1.5; RBG.st = 'wave'; const S = RBG.S;
  if (RBG.wave > 1) for (const H of S.hubs) if (!H.alive) try { hubRevive(H); } catch (e) {} /* the generators grow back between waves */
  hiveToast('WAVE ' + RBG.wave, RBG.boss ? 'A ROBOT IS COMING' : 'ROBUGS INCOMING'); rbgScore('robugs_round_reached', { wave: RBG.wave }); }
function rbgSources() { const S = RBG.S, L = []; for (const H of S.hubs) if (H.alive && H.mouth) L.push({ p: H.mouth, H }); if (S.mouth) L.push({ p: S.mouth, H: null, pipe: true }); return L; }
function rbgSpawnOne(kind, src) { const S = RBG.S, home = Object.assign([S.c.x, S.c.z], { hive: true, rb: true }), p = src.p; let G = null;
  try { if (kind === 'spider' || kind === 'golem') { const o = src.H && src.H.out ? src.H.out : p; G = addGolem(o.x + rand(-1, 1), o.z + rand(-1, 1), kind === 'spider' ? 0 : 1.2); /* a spider walks out (its own step never counts a drop down) */ if (G) { G.hiveHome = home; if (kind === 'spider' && typeof spiderSkin === 'function') spiderSkin(G); } }
    else if (kind === 'wasp') { const W = HIVE_KINDS.wasp.spawn(p.x, p.y + .5, p.z, home, src.H || { b0: p, up: new THREE.Vector3(0, 1, 0) }); G = W && W.G; }
    else if (kind === 'flyer') { const F = HIVE_KINDS.flyer.spawn(p.x, p.y + 1.5, p.z, home); G = F && F.G; }
    else if (kind === 'robot') { const R = spawnRobot(p.x + rand(-3, 3), p.z + rand(-3, 3)); G = R && R.G; } } catch (e) { NET.err = 'rb ' + e.message; }
  if (!G) return false; G.rbKind = kind; RBG.live.push(G); for (let q = 0; q < 10; q++) spark(p.clone(), new THREE.Vector3(rand(-2.5, 2.5), rand(2, 6), rand(-2.5, 2.5)), rand(.3, .6), rand(.25, .45), 8 + (q % 4), [2.6, .7, 1.8], { drag: 2.5 }); sfxSet('pop', .3, 1, 1.2); return true; }
function rbgTick(dt) { if (!RBG.on || selecting) return; const P = player;
  if (RBG.st === 'find') { rbgFindStep(); rbgPill(); return; }
  if (RBG.st === 'arm') { rbgArm(); rbgPill(); return; }
  if (RBG.st === 'over') { rbgPill(); return; }
  if (!RBG.S || !HIVE.live.includes(RBG.S)) { const S = rbgSecOf(RBG.cx, RBG.cz); if (S) { RBG.S = S; RBG.B = null; RBG.st = RBG.st === 'wave' ? 'wave' : 'brk'; } }     /* its chunk reloaded */
  if (RBG.S && (!RBG.B || RBG.B !== RBG.S.secB)) { const st = RBG.st, t = RBG.brkT; rbgArm(); RBG.st = st; RBG.brkT = t; }
  const B = RBG.B; if (!B) { rbgPill(); return; }
  // the live robugs: the dead ones counted, the ones in the ring drain the charge
  let inR = 0; for (let i = RBG.live.length - 1; i >= 0; i--) { const G = RBG.live[i]; if (!G.alive || !golems.includes(G)) { RBG.live.splice(i, 1); if (!G.rbCull) { RBG.kills++; rbgScore('robugs_kill', { kind: G.rbKind }); } continue; }
    const p = G.c || G.pos; if (p && Math.hypot(p.x - B.c.x, p.z - B.c.z) < SECS.r + 3) inR++; }
  if (RBG.st === 'wave' || RBG.st === 'brk') { RBG.charge = Math.max(0, RBG.charge - inR * RBG.drain * dt); RBG.inR = inR; }
  if (RBG.st === 'brk') { RBG.brkT -= dt; if (RBG.brkT <= 0) rbgWave(); }
  else if (RBG.st === 'wave') { RBG.spT -= dt; const left = RBG.budget - RBG.spent;
    if (left > 0 && RBG.spT <= 0 && RBG.live.length < RBG.alive) { RBG.spT = Math.max(.35, RBG.every - RBG.wave * .05); const src = rbgSources(); if (src.length) {
        let kind; if (RBG.boss && !RBG.bossOut && left >= RBG.cost.robot) { kind = 'robot'; RBG.bossOut = true; } else { const K = rbgKinds(RBG.wave).filter(k => RBG.cost[k] <= left); kind = K.length ? K[Math.floor(Math.random() * K.length)] : null; }
        if (kind) { const s = kind === 'robot' ? src[src.length - 1] : src[Math.floor(Math.random() * src.length)]; if (rbgSpawnOne(kind, s)) RBG.spent += RBG.cost[kind]; else RBG.spT = .5; } else RBG.spent = RBG.budget; } else RBG.spent = RBG.budget; }
    if (RBG.spent >= RBG.budget && !RBG.live.length) { RBG.bossOut = false; hiveToast('WAVE ' + RBG.wave + ' CLEARED', 'SUPPLY DROP INBOUND'); rbgScore('robugs_wave_cleared', { wave: RBG.wave }); RBG.st = 'brk'; RBG.brkT = RBG.brk; try { if (!B.drop) secDropStart(B); } catch (e) {} } }
  if (RBG.charge <= 0 || (!rbgCoop() && P.down > 0)) rbgOver(RBG.charge <= 0 ? 'THE BEACON FELL' : 'YOU WENT DOWN');
  rbgPill(); }
function rbgCoop() { return typeof NET !== 'undefined' && NET.on && NET.coop && typeof netHumanIds === 'function' && netHumanIds().length > 0; }
function rbgOver(why) { RBG.st = 'over'; const secs = Math.round((performance.now() - RBG.t0) / 1000); rbgScore('robugs_run_over', { wave: RBG.wave, kills: RBG.kills, secs }); RBG.why = why; rbgCard(true); }
function rbgClear() { for (const G of RBG.live) { G.rbCull = true; try { if (G.robot) { G.robot.alive = false; if (G.robot.root) G.robot.root.visible = false; } removeGolem(G); } catch (e) {} } RBG.live.length = 0; RBG.bossOut = false; }
function rbgStop() { rbgClear(); if (RBG.B) { RBG.B.rb = false; if (!(RBG.S && RBG.S.M && RBG.S.M.armed)) { RBG.B.armed = false; } } RBG.on = false; RBG.st = 'off'; RBG.S = RBG.B = null; RBG.find = null; rbgPill(); rbgCard(false); }
// ---- THE PILL (top centre, the safe-zone pill's slot: one pill there at a time) + the charge bar under it
function rbgPill() { let el = RBG.el; if (!RBG.on || selecting) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = RBG.el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 88px);transform:translateX(-50%);z-index:21;pointer-events:none;padding:4px 12px 6px;border-radius:12px;background:rgba(30,6,24,.72);border:1px solid #ff5ad2;color:#ffe0f6;font:900 10px system-ui,sans-serif;letter-spacing:.1em;text-align:center;min-width:170px';
    el.innerHTML = '<div class="t"></div><div style="margin-top:4px;height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden"><div class="b" style="height:100%;width:100%;background:#ff4fc8"></div></div>'; document.body.appendChild(el); RBG.elT = el.querySelector('.t'); RBG.elB = el.querySelector('.b'); }
  el.style.display = 'block'; const left = RBG.live.length + Math.max(0, Math.ceil((RBG.budget - RBG.spent) / 2));
  const t = RBG.st === 'find' || RBG.st === 'arm' ? 'ROBUGS · FINDING THE HIVE...' : RBG.st === 'brk' ? (RBG.wave ? 'WAVE ' + (RBG.wave + 1) + ' IN ' + Math.ceil(RBG.brkT) + ' s' : 'GET READY · ' + Math.ceil(RBG.brkT) + ' s') : RBG.st === 'over' ? 'ROBUGS · RUN OVER' : 'WAVE ' + RBG.wave + ' · ' + left + ' LEFT' + (RBG.inR ? ' · BEACON UNDER ATTACK' : '');
  if (RBG.elT.textContent !== t) RBG.elT.textContent = t; const w = (100 * RBG.charge / RBG.max).toFixed(1) + '%'; if (RBG.elB.style.width !== w) RBG.elB.style.width = w; RBG.elB.style.background = RBG.charge < RBG.max * .3 ? '#ff3a4a' : '#ff4fc8'; }
// ---- THE SCORE CARD
function rbgCard(show) { let el = RBG.card; if (!show) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = RBG.card = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,2,10,.55);padding:16px';
    el.innerHTML = '<div style="width:min(340px,100%);padding:18px 16px;border-radius:14px;background:rgba(30,6,24,.92);border:1px solid #ff5ad2;color:#ffe0f6;font:800 12px system-ui,sans-serif;text-align:center;letter-spacing:.06em">'
      + '<div style="font:900 22px system-ui,sans-serif;letter-spacing:.14em;color:#fff">ROBUGS</div><div class="why" style="margin:4px 0 12px;opacity:.8"></div><div class="st" style="font:900 15px system-ui,sans-serif;line-height:1.7"></div>'
      + '<div style="display:flex;gap:10px;margin-top:16px"><button class="again" style="flex:1;padding:12px;border-radius:10px;border:1px solid #ff5ad2;background:#ff4fc8;color:#1a0414;font:900 12px system-ui,sans-serif;letter-spacing:.1em">PLAY AGAIN</button>'
      + '<button class="leave" style="flex:1;padding:12px;border-radius:10px;border:1px solid #ff5ad2;background:transparent;color:#ffe0f6;font:900 12px system-ui,sans-serif;letter-spacing:.1em">LEAVE</button></div></div>';
    document.body.appendChild(el); const on = (q, f) => el.querySelector(q).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
    on('.again', () => { rbgCard(false); if (RBG.netAgain) RBG.netAgain(); else rbgStart(); }); on('.leave', () => { rbgCard(false); if (RBG.netLeave) RBG.netLeave(); else rbgStop(); }); }
  const secs = Math.round((performance.now() - RBG.t0) / 1000); el.querySelector('.why').textContent = RBG.why || '';
  el.querySelector('.st').innerHTML = 'WAVES SURVIVED ' + Math.max(0, RBG.wave - 1) + '<br>ROBUGS KILLED ' + RBG.kills + '<br>TIME ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'); el.style.display = 'flex'; }
// ---- the perf panel (ROBUGS)
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('jax.rb', JSON.stringify({ brk: RBG.brk, budgetK: RBG.budgetK, drain: RBG.drain })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = RBG.on ? 'ROBUGS: STOP THE RUN' : 'ROBUGS: START A SOLO RUN'; lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (RBG.on) rbgStop(); else rbgStart(); lb(); }); perfRow('ENEMIES', b);
  for (const [lab, k, lo, hi, st, u] of [['ROBUGS BREAK', 'brk', 5, 60, 1, ' s'], ['ROBUGS BUDGET', 'budgetK', .25, 4, .25, ' x'], ['ROBUGS DRAIN', 'drain', 0, 6, .2, ' /s']]) { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = RBG[k]; inp.style.flex = '1';
    const l = () => t.textContent = lab + ' ' + RBG[k] + u; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { RBG[k] = +inp.value; l(); save(); }); r.append(t, inp); perfRow('ENEMIES', r); }
  if (window.JAX) window.JAX.rb = { RBG, start: rbgStart, stop: rbgStop, info: () => ({ st: RBG.st, wave: RBG.wave, charge: Math.round(RBG.charge), live: RBG.live.length, kills: RBG.kills, budget: RBG.budget, spent: RBG.spent, sec: RBG.S ? RBG.S.D.id : null, armed: !!(RBG.B && RBG.B.armed) }),
    killAll: () => { for (const G of RBG.live.slice()) try { hurtGolem(G, 999, new THREE.Vector3(0, 1, 0), G.pos.clone()); } catch (e) {} return RBG.live.length; }, skip: () => { if (RBG.st === 'brk') RBG.brkT = 0; } }; }, 0);
BANNER.msg['ROBUGS'] = ['', 'ROBUGS'];
