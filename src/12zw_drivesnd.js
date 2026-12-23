// ---------------------------------------------------------------- DRIVING SOUNDS (2540, Colin: engines per vehicle, tyres by surface, suspension; phone-light)
// ONE persistent graph for the vehicle she DRIVES (the buggy family, VEH.list, and the truck, TRK; the bike keeps its own engine, 05m BKE), built when she gets
// in, torn down 1.5 s after she gets out -- nothing loops while a vehicle is parked. Driven every frame from vehPost (12zv, wrapped below).
//   ENGINE   (Dec 22, Colin on his iPhone: "it doesn't make any noise like it's actually going") the 2540 loops played, but 94-97 % of their energy sat under 80 Hz: a
//            phone speaker has nothing there (measured through a phone's response: -56 / -60 dB against -29 for the music and -41 for a footstep). NEW drv2_idle + drv2_rev:
//            the same CC0 racing loops (domasx2) driven into warm saturation, so the sub becomes harmonics a phone CAN play, + "Some sounds" motor loops (Ziph, CC0) for the
//            mechanical rattle: -29 / -27 dB (tools/sfx_real.py drive2). A virtual GEARBOX (DSNV.gears): revs climb through each gear, a dip + a drop at the shift; ON the gas
//            the sound opens up, off it it closes down and burbles lower; wheels in the air spin free. Each car its own voice (DSNV.v): truck deep, rambler raspy, buggy buzzy.
//   BOOST    drv2_ignite (a dull explosion + a flame catching: the thump) into drv2_jet (a recorded rocket engine + a fire loop, saturated): it opens + climbs, then tails off
//            over .8 s. All CC0. The start-up on getting in, the shut-off on getting out (GGBotNet's car pack, CC0).
//   A loop that is not decoded yet (LOW phones drop + re-fetch sounds) is asked for again every frame until it plays (before: silent for the whole ride).
//   TYRES    by surface (drvSurf: null = asphalt, 'dirt', 'wet'; surfAt 'grass' off the road): an asphalt SQUEAL by lateral slip (12z drvTk's _vl) and the
//            handbrake / held drift; a dirt / gravel CRUNCH (the cinder scrape loop, sk_scrape, by speed + slip); a GRASS rustle (flickering high noise);
//            a wet SPRAY hiss by speed (the splash on a puddle is 12z's own).
//   SUSPENSION (one-shots through sfxSet with the vehicle's position: local hearing + the voice cap): a hop = a spring launch (a short sprung 'boing');
//            landing thuds by impact (soft / medium + a knock / heavy + a body thud; the vehicles' own 'land' stays the base); a kerb clip = a small
//            knock (a quick vertical kick while grounded, rate-limited); a wall hit (a sharp speed drop) = a crash by speed; a second hit within .5 s = a SCRAPE.
// Perf AUDIO: DRIVE ENGINE / DRIVE TYRES / DRIVE SUSPENSION, each ON / OFF, + DRIVE SOUND VOL. Debug: JAX.dsnd.
const DSND = { g: {}, vol: (() => { try { const v = parseFloat(localStorage.getItem('jax.dsnd.vol')); return isFinite(v) ? v : 1; } catch (e) { return 1; } })(),
  cur: null, n: null, offT: 0, st: new Map(), stats: { built: 0, hops: 0, lands: 0, kerbs: 0, walls: 0, scrapes: 0 } };
for (const k of ['eng', 'tyre', 'susp']) DSND.g[k] = (() => { try { return localStorage.getItem('jax.dsnd.' + k) !== 'OFF'; } catch (e) { return true; } })();
const DSNV = { gears: [0, .17, .34, .54, .77, 9], v: { truck: { base: .74, hz: 330, pk: 7, q: .8, top: 2600, grit: .5, vol: 1.12 }, buggy: { base: 1.32, hz: 1250, pk: 8, q: 1, top: 6000, grit: .3, vol: 1 }, rambler: { base: 1.02, hz: 720, pk: 7, q: .7, top: 4600, grit: 1, vol: .54 } } };
function dsnVehicles() { const L = []; try { if (typeof VEH !== 'undefined' && VEH.list) for (const V of VEH.list) if (V && V.root) L.push(V); } catch (e) {} try { if (typeof TRK !== 'undefined' && TRK.root) L.push(TRK); } catch (e) {} return L; }
function dsnIdOf(V) { try { if (typeof TRK !== 'undefined' && V === TRK) return 'truck'; } catch (e) {} return V.id || 'buggy'; }
function dsnThr(V) { if (typeof V._thr === 'number') return V._thr; try { return V.ride && typeof input !== 'undefined' ? clamp(input.move.y, -1, 1) : 0; } catch (e) { return 0; } }
function dsnGrounded(V) { if (V.wheels && V.wheels.length && 'hit' in V.wheels[0]) return V.wheels.some(w => w.hit); return !((V.air || 0) > .05); }
function dsnSurf(V) { if (V.demo) return null; let s = null; try { s = typeof drvSurf === 'function' ? drvSurf(V.pos.x, V.pos.z) : null; } catch (e) {} if (s === 'out') s = 'dirt';
  if (!s) { try { if (typeof surfAt === 'function') { const why = typeof SURFSND !== 'undefined' ? SURFSND.why : null; const f = surfAt(V.pos.x, V.pos.y - .3, V.pos.z); if (typeof SURFSND !== 'undefined') SURFSND.why = why; if (f === 'grass') s = 'grass'; } } catch (e) {} } return s; }
function dsnBuild(V) { const ac = AC, o = OUT(), id = dsnIdOf(V); if (!ac || ac.state !== 'running') return null;
  const loop = (nm, out, rate = 1) => { const b = sndGet(nm); if (!b || b.duration < .3) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, .1 + Math.random() * Math.max(0, b.duration - .3)); return { s, g }; };
  const vo = DSNV.v[id] || DSNV.v.buggy, lp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), sh = ac.createWaveShaper(), out = ac.createGain(), hp = ac.createBiquadFilter(); out.gain.value = .52; hp.type = 'highpass'; hp.frequency.value = 62; hp.Q.value = .6; out.connect(hp); hp.connect(o);   /* (the bench: ~5 dB over the music on a phone's speaker, the limiter left alone; the sub a phone cannot play is cut: headroom) */
  const cv = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1, k = 1 + 5 * vo.grit; cv[i] = Math.tanh(x * k + .12 * vo.grit) / Math.tanh(k + .12 * vo.grit) * .8; } sh.curve = cv;   /* the car's own rasp */
  pk.type = 'peaking'; pk.frequency.value = vo.hz; pk.gain.value = vo.pk; pk.Q.value = vo.q; lp.type = 'lowpass'; lp.frequency.value = 1200; lp.Q.value = .5; sh.connect(pk); pk.connect(lp); lp.connect(out);
  const jl = ac.createBiquadFilter(); jl.type = 'lowpass'; jl.frequency.value = 700; jl.Q.value = .4; jl.connect(out);
  const n = { id, V, vo, lp, jl, out, more: () => { if (typeof sshEngOf !== 'function' || sshEngOf(id) === 'classic') { if (!n.idle) n.idle = loop('drv2_idle', sh); if (!n.rev) n.rev = loop('drv2_rev', sh); }   /* (12zwb) another engine chosen: today's loops are not even built */ if (!n.jet) n.jet = loop('drv2_jet', jl); if (!n.grit) n.grit = loop('sk_scrape', o); }, rpm: .15, gear: 0, shT: 0, load: .4, jk: 0, pv: 0 }; n.more();
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ns = ac.createBufferSource(); ns.buffer = nb; ns.loop = true; ns.start(); n.ns = ns;
  const mk = (type, f, q) => { const bf = ac.createBiquadFilter(), g = ac.createGain(); bf.type = type; bf.frequency.value = f; bf.Q.value = q; g.gain.value = 0; ns.connect(bf); bf.connect(g); g.connect(o); return { bf, g }; };
  n.sq = mk('bandpass', 1150, 7); n.sq2 = mk('bandpass', 2300, 9); n.grass = mk('highpass', 2800, .7); n.spray = mk('highpass', 4200, .6);
  DSND.stats.built++; try { if (DSND.g.eng && !(typeof sshSoft === 'function' && sshSoft(id))) sfxSet('drv_start', .55 * DSND.vol, .97, 1.03); } catch (e) {} return n; }
function dsnStop(n, t, fade = .3) { if (!n) return; for (const k of ['idle', 'rev', 'grit', 'sq', 'sq2', 'grass', 'spray', 'jet', 'oLo', 'oHi', 'oNz']) { const x = n[k]; if (!x) continue; try { x.g.gain.setTargetAtTime(0, t, fade / 3); } catch (e) {} }
  for (const s of [n.idle && n.idle.s, n.rev && n.rev.s, n.grit && n.grit.s, n.jet && n.jet.s, n.oLo && n.oLo.s, n.oHi && n.oHi.s, n.ns]) if (s) try { s.stop(t + fade + .2); } catch (e) {} }
function dsnSet(p, v, t, tc = .05) { try { p.setTargetAtTime(v, t, tc); } catch (e) {} }
function dsnTick(dt, own = false) { if (DSND.demo && !own) return;   /* (12zwb: the SOUND SHOP drives a car that is not there) */ if (!AC || AC.state !== 'running' || (selecting && !DSND.demo)) { if (DSND.n && AC) { dsnStop(DSND.n, AC.currentTime); DSND.n = null; } return; }
  const L = dsnVehicles(), ride = DSND.demo || L.find(V => V.ride) || null, t = AC.currentTime;
  if (ride && (!DSND.n || DSND.n.V !== ride)) { if (DSND.n) dsnStop(DSND.n, t); DSND.n = dsnBuild(ride); }
  if (!ride && DSND.n) { if (!DSND.offT) { DSND.offT = performance.now(); try { if (DSND.g.eng && !(typeof sshSoft === 'function' && sshSoft(DSND.n.id))) sfxSet('drv_off', .45 * DSND.vol, .97, 1.03); } catch (e) {} }
    if (performance.now() - DSND.offT > 1500) { dsnStop(DSND.n, t, .6); DSND.n = null; DSND.offT = 0; } else { const n = DSND.n; for (const k of ['idle', 'rev', 'oLo', 'oHi']) if (n[k]) dsnSet(n[k].g.gain, 0, t, .25); if (n.oNz) dsnSet(n.oNz.g.gain, 0, t, .1); for (const k of ['grit', 'sq', 'sq2', 'grass', 'spray', 'jet']) if (n[k]) dsnSet(n[k].g.gain, 0, t, .05); } }
  if (ride) DSND.offT = 0;
  const n = DSND.n, Vv = DSND.vol;
  if (n && ride) { const V = ride, sp = Math.hypot(V.vel.x, V.vel.z), top = V.top || (V.D && V.D.top) || 30, k = Math.min(1.3, sp / top), thr = Math.abs(dsnThr(V)), gnd = dsnGrounded(V), boost = !!V.boosting || !!(V._aj && V._aj.snd);   /* + 12zzg the air jets */
    n.more(); const E = DSND.g.eng ? Vv * n.vo.vol : 0, acc = Math.max(0, Math.min(1, (sp - n.pv) / Math.max(dt, .008) / 9)); n.pv = sp;
    const G = DSNV.gears, kk = Math.min(1.25, k); if (n.shT > 0) n.shT -= dt; else if (gnd && kk > G[n.gear + 1] + .015 && n.gear < 4) { n.gear++; n.shT = .17; } else if (kk < G[n.gear] - .05 && n.gear > 0) { n.gear--; n.shT = .1; }   /* the GEARBOX: up at the top of a gear, down a little below it (no hunting) */
    const f = Math.max(0, Math.min(1, (kk - G[n.gear]) / (Math.min(G[n.gear + 1], 1.1) - G[n.gear]))), gas = Math.max(thr, acc, boost ? 1 : 0);
    let want = n.gear ? .46 + .46 * f : .14 + .74 * f + .22 * gas * (1 - f); want += boost ? .16 : 0; want -= (1 - gas) * .07; if (!gnd) want = gas > .2 ? 1.12 : .5;   /* in the air the wheels spin free */ if (n.shT > 0) want -= .16; if (V._po) want = .8 + .34 * V._po.heat + .05 * Math.sin(t * 13);   /* (12zzz_peelout) the wheels spin on the spot: it screams */
    n.rpm += (Math.max(.13, Math.min(1.25, want)) - n.rpm) * (1 - Math.exp(-dt * (want > n.rpm ? (gnd ? 7 : 13) : 5))); n.load += (gas - n.load) * (1 - Math.exp(-dt * 9)); const rp = n.rpm, shift = n.shT > 0 ? .5 : 1, jit = 1 + .012 * Math.sin(t * 31) * (1 - rp) + .02 * (Math.random() - .5) * (1 - n.load);
    const duck = 1 - .6 * n.jk;   /* the jet on top, the engine under it */
    const En = typeof sshEngTick === 'function' && sshEngTick(n, { E: E / n.vo.vol, rp, gas, sp, dt, t, duck, gnd, boost, f }) ? 0 : E;   /* (12zwb) the engine he picked for this car, instead of today's */
    if (n.idle) { dsnSet(n.idle.s.playbackRate, n.vo.base * (.8 + .75 * rp) * jit, t, .04); dsnSet(n.idle.g.gain, En * .9 * duck * Math.max(0, 1 - Math.max(0, rp - .16) * 1.9), t, .07); }
    if (n.rev) { dsnSet(n.rev.s.playbackRate, n.vo.base * (.5 + .82 * rp) * jit, t, .04); dsnSet(n.rev.g.gain, En * Math.min(1, Math.max(0, rp - .12) * 2.2) * (.62 + .38 * n.load) * duck * shift * (gnd ? .86 : 1.05), t, n.shT > 0 ? .02 : .06); }
    dsnSet(n.lp.frequency, 900 + (n.vo.top - 900) * Math.min(1, .25 * rp + .75 * n.load * Math.min(1, rp + .25)), t, .06);   /* on the gas it opens, off it it closes down */
    if (boost && !n.was && DSND.g.eng) { DSND.stats.boosts = (DSND.stats.boosts || 0) + 1; sfxSet('drv_ignite', .7 * Vv, .96, 1.05); } n.was = boost;
    const hov = V.hv && V.hv.live ? V.hv.u * .3 : 0;   /* afloat: the jet's low hum all the time */ n.jk += ((boost ? 1 : hov) - n.jk) * (1 - Math.exp(-dt * (boost ? 7 : 2.6))); if (n.jet) { dsnSet(n.jet.g.gain, E / n.vo.vol * 3 * n.jk * n.jk, t, .04); dsnSet(n.jet.s.playbackRate, .72 + .42 * n.jk + .1 * Math.min(1, k), t, .06); } dsnSet(n.jl.frequency, 380 + 4600 * Math.pow(n.jk, 1.5), t, .05);   /* the JET: it opens + climbs in ~.3 s, closes + sinks over ~.8 */
    const s = dsnSurf(V), T = DSND.g.tyre ? Vv : 0, slip = Math.abs(V._vl || 0), hb = !!V.hbOn, drift = !!V.drift;
    let sq = 0; if (gnd && !s && sp > 3) sq = Math.min(1, Math.max(0, (slip - 2.5) / 8) + (hb ? .35 : 0) + (drift ? .3 : 0)) * Math.min(1, sp / 8); if (V._po && !s) sq = .55 + .35 * V._po.heat;
    dsnSet(n.sq.g.gain, T * .16 * sq, t, .04); dsnSet(n.sq2.g.gain, T * .06 * sq, t, .04); dsnSet(n.sq.bf.frequency, 1000 + 300 * sq + 60 * Math.random(), t, .02);
    const dirt = gnd && s === 'dirt' ? Math.min(1, sp / 15) * .7 + Math.min(.4, slip / 12) : 0; if (n.grit) { dsnSet(n.grit.g.gain, T * .5 * dirt, t, .06); dsnSet(n.grit.s.playbackRate, .7 + .5 * Math.min(1, sp / 20), t, .08); }
    const grass = gnd && s === 'grass' ? Math.min(1, sp / 14) : 0; dsnSet(n.grass.g.gain, T * grass * (.025 + .035 * Math.random()), t, .02);
    const wet = Math.max(s === 'wet' ? Math.min(1, sp / 18) : 0, V.hv && V.hv.live ? (V.hv.wt || 0) * (.3 + .7 * Math.min(1, sp / 18)) : 0);   /* + the hiss under a car on the water */ dsnSet(n.spray.g.gain, T * .07 * wet, t, .08); }
  if (DSND.g.susp && !DSND.demo) for (const V of L) dsnSusp(V, dt); }
function dsnSusp(V, dt) { const S = DSND.st.get(V) || { vy: 0, gnd: true, sp: 0, kT: 0, wT: -9 }; DSND.st.set(V, S); const near = V.ride || (typeof player !== 'undefined' && V.pos.distanceTo(player.pos) < 30);
  const vy = V.vel.y, sp = Math.hypot(V.vel.x, V.vel.z), gnd = dsnGrounded(V), now = performance.now(), at = V.pos, Vv = DSND.vol;
  if (near) {
    if (S.gnd && vy - S.vy > 4 && vy > 3) { DSND.stats.hops++; dsnSpring(at, Math.min(1, (vy - S.vy) / 10) * Vv); }   /* a hop: the springs fire */
    else if (!S.gnd && gnd && S.vy < -3) { const imp = -S.vy; DSND.stats.lands++; if (imp > 5) sfxSet('imp_knock', Math.min(.5, .15 + imp * .025) * Vv, .6, .75, at); if (imp > 11) { sfxSet('body', Math.min(.6, .2 + imp * .02) * Vv, .55, .65, at); dsnSpring(at, .35 * Vv, true); } }   /* landing thuds by impact */
    else if (S.gnd && gnd && vy - S.vy > 1.8 && sp > 4 && now - S.kT > 250) { S.kT = now; DSND.stats.kerbs++; sfxSet('imp_knock', Math.min(.35, .1 + (vy - S.vy) * .05) * Vv, 1.05, 1.25, at); }   /* a kerb clip */
    const drop = S.sp - sp; if (drop > 6 && dt < .1 && !(V.hbOn && drop < 9)) { const hard = Math.min(1, drop / 20); if (now - S.wT < 500) { DSND.stats.scrapes++; sfxSet('sw_metal', (.2 + .3 * hard) * Vv, .8, 1, at) || sfxSet('imp_metal', .3 * Vv, .7, .9, at); } else { DSND.stats.walls++; sfxSet('crash', (.25 + .45 * hard) * Vv, .75, .9, at); } S.wT = now; } }   /* a wall: a hit, a second within .5 s = a scrape */
  S.vy = vy; S.gnd = gnd; S.sp = sp; }
function dsnSpring(at, v, low = false) { if (!AC || AC.state !== 'running' || v <= .01) return; if (typeof player !== 'undefined' && at && SFXW.fall) v *= sfxFall(at, false); if (v <= .01) return;
  const ac = AC, o = OUT(), t = ac.currentTime + .003, f = low ? 90 : 150; const s = ac.createOscillator(), g = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(f * 1.6, t); s.frequency.exponentialRampToValueAtTime(f, t + .25);
  lf.frequency.value = 22; lg.gain.value = f * .12; lf.connect(lg); lg.connect(s.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22 * v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .35); s.connect(g); g.connect(o); s.start(t); lf.start(t); s.stop(t + .4); lf.stop(t + .4);
  try { sfxSet('deb_tok', .25 * v, .7, .8, at); } catch (e) {} }   /* a sprung 'boing' (a wobbling triangle sliding down) + a little clack */
/* the vehicles' own boost one-shots (12z_drive / 12zv: 'launch' + 'whoosh' / 'boom', the ones he did not like) give way to the ignition: dropped only in the frame a ridden car's boost starts */
try { sfxSet = (f => function (set) { if ((set === 'launch' || set === 'whoosh' || set === 'boom') && DSND.g.eng && DSND.n && !DSND.n.was && DSND.n.V.ride && DSND.n.V.boosting) { DSND.stats.hushed = (DSND.stats.hushed || 0) + 1; return true; } return f.apply(this, arguments); })(sfxSet); } catch (e) {}
try { if (typeof vehPost === 'function') { const _vp = vehPost; vehPost = function (cam, P, dt) { const r = _vp.apply(this, arguments); try { dsnTick(dt || 1 / 60); } catch (e) { if (!DSND.err) { DSND.err = String(e && e.message || e); console.warn('drive snd', e); } } return r; }; } } catch (e) {}
setTimeout(() => { if (window.JAX) window.JAX.dsnd = DSND; if (typeof perfRow !== 'function') return;
  for (const [k, nm] of [['eng', 'DRIVE ENGINE'], ['tyre', 'DRIVE TYRES'], ['susp', 'DRIVE SUSPENSION']]) { const b = document.createElement('button'), lb = () => b.textContent = nm + ': ' + (DSND.g[k] ? 'ON' : 'OFF'); lb();
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); DSND.g[k] = !DSND.g[k]; try { localStorage.setItem('jax.dsnd.' + k, DSND.g[k] ? 'ON' : 'OFF'); } catch (er) {} lb(); }); perfRow('AUDIO', b); }
  try { perfStep('DRIVE SOUND VOL', () => DSND.vol, v => { DSND.vol = v; try { localStorage.setItem('jax.dsnd.vol', String(v)); } catch (e) {} }, .1, 0, 2, v => v.toFixed(1), 'AUDIO'); } catch (e) {} }, 0);
