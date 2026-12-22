// ---------------------------------------------------------------- TRAM SOUNDS (27xx, for the road kit's 12zh_tram): real recordings, all CC0 (audio/CREDITS.txt; built by tools/sfx_real.py tram)
//   ONE-SHOTS through sfxSet(name, vol, r0, r1, at, true): tram_clack (3), tram_brake, tram_chime, tram_door. at = where; true = carries 60 m (without it 30 m).
//   THE HUM   sfxRun('tram_hum', rate, vol, at): call it EVERY FRAME while it should be heard; rate = pitch (1 = as recorded), vol 0..1, both live + smoothed. It starts by itself, fades with
//             distance like the one-shots, and fades out + frees itself .3 s after the calls stop (a pause, the tram gone, out of range): nothing to stop by hand. Works for any seamless set.
//   The files load when a tram is built, not at boot (registered after 06's bulk fetch). Debug: JAX.tramsnd.
const TRSN = { sets: { tram_hum: 1, tram_clack: 3, tram_brake: 1, tram_chime: 1, tram_door: 1 }, got: false, run: {}, starts: 0, ends: 0 };
for (const k in TRSN.sets) SNDS[k] = TRSN.sets[k] > 1 ? Array.from({ length: TRSN.sets[k] }, (_, i) => `${k}_${i + 1}`) : [k];
function trsLoad() { if (TRSN.got) return; TRSN.got = true; for (const k in TRSN.sets) for (const n of SNDS[k]) if (!SND[n] && !SNDRAW[n]) sndFetch(n).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) SNDRAW[n] = b; }).catch(() => {}); }
function sfxRunEnd(set, tc = .08) { const R = TRSN.run[set]; if (!R) return; delete TRSN.run[set]; TRSN.ends++; try { const t = R.ac.currentTime; R.g.gain.cancelScheduledValues(t); R.g.gain.setTargetAtTime(0, t, tc); R.s.stop(t + tc * 6); R.s.onended = () => { try { R.g.disconnect(); } catch (e) {} }; } catch (e) {} }
function sfxRun(set, rate, vol, at = null, big = true) { if (!AC || AC.state !== 'running' || selecting || sndLoadHold()) return false; let R = TRSN.run[set]; const v = vol * (at ? sfxFall(at, big) : 1), out = OUT();
  if (R && (R.ac !== AC || R.out !== out)) { sfxRunEnd(set, .02); R = null; }
  if (!R) { if (v < .004) return false; const b = SNDS[set] && sndGet(SNDS[set][0]); if (!b) return false; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = b.duration - .1; s.playbackRate.value = rate; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, .1 + Math.random() * (b.duration - .3)); R = TRSN.run[set] = { ac: AC, out, s, g, at: 0 }; TRSN.starts++; }
  const t = AC.currentTime; R.at = performance.now(); R.v = v; R.r = rate; R.g.gain.setTargetAtTime(v, t, .07); R.s.playbackRate.setTargetAtTime(Math.max(.1, Math.min(4, rate)), t, .05); return true; }
setInterval(() => { try { if (TRM.built) trsLoad(); } catch (e) {} const now = performance.now(); for (const k in TRSN.run) if (now - TRSN.run[k].at > 300 || TRSN.run[k].v < .002) sfxRunEnd(k); }, 150);
setTimeout(() => { if (window.JAX) window.JAX.tramsnd = Object.assign(TRSN, { hum: sfxRun, one: sfxSet, load: trsLoad }); }, 97);
