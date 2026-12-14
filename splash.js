// ================================================================ STUDIO MAJIA -- the boot sting (Colin's studio intro). (2029: a VIDEO now. The 2028 2-D canvas
// one was "absolutely horrendous ... why is it so 2-D?") The clip is the game's own 3-D scene (src/08i_splash3.js, live at index.html?splashscene=1): the
// title chamber's real robot arms laser-drawing the MAJIA mark as a hologram in a hazy, spot-lit set, rendered out by tools/splash_render.mjs to
// images/splash/majia_p.mp4 (portrait 1080x1920) / majia_l.mp4 (landscape 1920x1080) + posters. Played here muted + inline over black; the SOUND is our own
// WebAudio graph keyed to video.currentTime (silent where the browser won't start audio before a tap). A tap skips; once per launch (sessionStorage);
// localStorage jax.splash = OFF skips it; a clip that isn't playing within 1.5 s (or errors) goes straight to the loader -- it never holds the boot.
// The game loads underneath the whole time. window.majiaPlay() replays it (perf TITLE: SPLASH NOW). RECORD MODE's hold dot (#recbtn) rides on top.
(() => {
  const V = (() => { try { const m = /[?&]v=(\d+)/.exec(document.currentScript && document.currentScript.src || ''); return m ? m[1] : '0'; } catch (e) { return '0'; } })();
  let off = false; try { off = localStorage.getItem('jax.splash') === 'OFF'; /* (2040) default ON again, behind the safety net below (2037 had it OFF while the boot crashes were chased) */ } catch (e) {}
  const play = () => {
    if (document.getElementById('majia')) return;
    const port = innerWidth < innerHeight, base = './images/splash/majia_' + (port ? 'p' : 'l');
    const root = document.createElement('div'); root.id = 'majia'; root.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#000;transition:opacity .4s ease;touch-action:none';
    const vd = document.createElement('video'); vd.muted = true; vd.defaultMuted = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.setAttribute('webkit-playsinline', ''); vd.setAttribute('muted', ''); vd.autoplay = true; vd.preload = 'auto';
    vd.poster = base + '.webp?v=' + V; vd.src = base + '.mp4?v=' + V; vd.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000';
    root.appendChild(vd); document.body.appendChild(root);
    const rb = document.getElementById('recbtn'), rbHome = rb && rb.parentNode; if (rb) root.appendChild(rb);
    let done = false, started = false;
    try { localStorage.setItem('jax.splashLive', String(Date.now())); } catch (e) {}   /* cleared on finish: if the page dies under the clip, the next launch skips it */
    const finish = (fast) => { if (done) return; done = true; window._majiaDone = true; try { localStorage.removeItem('jax.splashLive'); } catch (e) {} openGate(); root.style.transition = 'opacity ' + (fast ? .2 : .4) + 's ease'; root.style.opacity = '0'; if (rb && rbHome) rbHome.appendChild(rb); try { snd.stop(); } catch (e) {} setTimeout(() => { try { vd.pause(); vd.removeAttribute('src'); vd.load(); } catch (e) {} root.remove(); }, 450); };
    window._majiaFinish = () => finish(true);
    vd.addEventListener('playing', () => { started = true; }); vd.addEventListener('ended', () => finish(false)); vd.addEventListener('error', () => finish(true));
    setTimeout(() => { if (!started) finish(true); }, 1500);   /* never hold the boot */
    try { const p = vd.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    root.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#recbtn')) return; e.preventDefault(); try { snd.ac && snd.ac.state !== 'running' && snd.ac.resume(); } catch (er) {} finish(true); });   /* a tap skips */
    // ---- the sound, keyed to the clip's own clock (the scene's timeline: light .08-.55 | arms .15-.7 | draw .7-2.5 | fill 2.55 | retract 3.0 | glitch 3.45 | out 3.85)
    const snd = (() => { let ac = null, out = null; try { const C = window.AudioContext || window.webkitAudioContext; ac = new C(); out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { return { stop() {}, tick() {} }; }
      const live = () => ac.state === 'running', fired = new Set(), N = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
      const tone = (type, f0, f1, dur, v, lp = 4000, at = 0) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.type = 'lowpass'; f.frequency.value = lp; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05); };
      const burst = (f, q, dur, v, at = 0) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = N; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02); };
      const loop = (mk) => { const g = ac.createGain(); g.gain.value = 0; const n = mk(g); g.connect(out); return { g, n }; };
      let hum = null, servo = null, hiss = null;
      const start = () => { hum = loop(g => { const a = ac.createOscillator(), b = ac.createOscillator(), f = ac.createBiquadFilter(); a.frequency.value = 60; b.frequency.value = 120; b.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 380; a.connect(g); b.connect(f); f.connect(g); a.start(); b.start(); return [a, b]; });   /* the room's mains hum + the tube buzz */
        servo = loop(g => { const o = ac.createOscillator(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 170; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 4; o.connect(f); f.connect(g); o.start(); servo && 0; return [o, f]; });
        hiss = loop(g => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = N; s.loop = true; f.type = 'bandpass'; f.frequency.value = 4600; f.Q.value = 1.1; s.connect(f); f.connect(g); s.start(); return [s]; }); };
      const at = (k, t, c, f) => { if (c >= t && !fired.has(k)) { fired.add(k); f(); } };
      return { ac, stop() { try { for (const L of [hum, servo, hiss]) if (L) L.g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { try { ac.close(); } catch (e) {} }, 400); } catch (e) {} },
        tick(c) { if (!live()) return; if (!hum) start(); const ct = ac.currentTime, ss = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
          at('flick1', .08, c, () => { burst(2600, 3, .05, .25); tone('square', 120, 118, .06, .05, 900); }); at('flick2', .2, c, () => burst(2600, 3, .05, .2)); at('flick3', .31, c, () => { burst(1800, 2, .09, .3); tone('sine', 60, 58, .4, .12, 300); });   /* the fluorescent stutter on */
          hum.g.gain.setTargetAtTime(c > .08 && c < 3.85 ? .045 : 0, ct, .08);
          const arm = (c > .15 && c < .75) || (c > 3.0 && c < 3.6) ? 1 : c > .7 && c < 2.5 ? .45 : 0; servo.g.gain.setTargetAtTime(.05 * arm, ct, .06); servo.n[0].frequency.setTargetAtTime(150 + 260 * arm + 60 * Math.sin(c * 9), ct, .05);
          const las = c > .7 && c < 2.5; hiss.g.gain.setTargetAtTime(las ? .06 + .04 * Math.random() : 0, ct, .015); if (las && Math.random() < .2) burst(5200 + Math.random() * 3000, 6, .03, .12);   /* the beams + their crackle */
          at('hit', 2.55, c, () => { tone('sine', 110, 36, 1.1, .55, 380); tone('square', 55, 44, .5, .1, 260); burst(3000, .7, .3, .25); for (const [f, d] of [[392, 0], [493.9, 5], [587.3, -5], [784, 0]]) tone('sawtooth', f, f * .998, 1.5, .045, 2400); });   /* the hologram locks: drop + chord + crack */
          at('glitch', 3.45, c, () => { for (let i = 0; i < 6; i++) burst(800 + Math.random() * 5000, 8, .04, .18, i * .055); tone('square', 900, 120, .35, .05, 3000); });   /* the glitch-out */
          at('down', 3.82, c, () => tone('sine', 220, 30, .5, .2, 600)); } }; })();
    const loopT = () => { if (done) return; try { snd.tick(vd.currentTime || 0); } catch (e) {} requestAnimationFrame(loopT); }; requestAnimationFrame(loopT);
  };
  window.majiaPlay = () => play();
  /* (2036) SAFETY NET (b2035 died 2.6 s after launch on Colin's phone, the splash decoding while the boot started): skip the splash when
     - the last run died WHILE it played (jax.splashLive, set on play, cleared on finish), or the black box says the last run died in its first 10 s (jax.bbok 0 + jax.bbhb.up);
     - the frame rate is throttled (Low Power Mode caps iOS at 30 Hz: the first frames are measured before the clip is asked for);
     and the game's GPU work waits for it (window.JAXSPLASHGATE: index.html awaits it before running the game code; resolved on finish, at most 6 s). */
  let gateRes = null; const gate = new Promise(r => { gateRes = r; }); const openGate = () => { if (gateRes) { gateRes(); gateRes = null; } };
  let first = false; try { first = !sessionStorage.getItem('jax.splashed'); sessionStorage.setItem('jax.splashed', '1'); } catch (e) {}
  let died = false, why = ''; try { if (localStorage.getItem('jax.splashLive')) { died = true; why = 'died during the last splash'; localStorage.removeItem('jax.splashLive'); }
    const hb = JSON.parse(localStorage.getItem('jax.bbhb') || 'null'); if (!died && localStorage.getItem('jax.bbok') === '0') { died = true; why = 'the last run did not close cleanly' + (hb ? ' (' + hb.up + ' s in)' : ''); } } catch (e) {}   /* (2040) ANY unclean last run: his b2036 title deaths each came right after a play crash (iOS memory still under pressure) -- no extra decode on that launch */
  const want = !off && first && !died && !/[?&](go=1|nosplash=1|splashscene=1)\b/.test(location.search);
  window.JAXSPLASH = { want, why };
  if (!want) { window._majiaDone = true; openGate(); return; }
  window.JAXSPLASHGATE = gate; setTimeout(openGate, 6000);
  /* the frame-rate probe: ~10 frames; a median frame over 24 ms (a 30 Hz cap) = no splash */
  const ft = []; let lt = 0; const probe = now => { if (lt) ft.push(now - lt); lt = now; if (ft.length < 9) { requestAnimationFrame(probe); return; } const m = ft.slice().sort((a, b) => a - b)[4];
    window.JAXSPLASH.ms = +m.toFixed(1); if (m > 24) { window.JAXSPLASH.why = 'throttled frames (' + m.toFixed(0) + ' ms)'; window._majiaDone = true; openGate(); return; } play(); };
  requestAnimationFrame(probe);
})();
