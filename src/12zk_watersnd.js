// ---------------------------------------------------------------- WATER SOUNDS (2742, for the road kit's 12zk_water): real recordings, all CC0 (audio/CREDITS.txt; built by tools/sfx_real.py water)
//   water_wade   a car pushing through water, a seamless loop: sfxRun('water_wade', rate, vol, at) every frame (12zh_tramsnd: it starts, fades with distance and stops by itself)
//   ONE-SHOTS    sfxSet(name, vol, r0, r1, at, true = carries 60 m): water_big (3) a car going in fast or landing in it, water_step (3) a leg wading, splash (3, 06) any small splash
//   They load when a place with water is in play, not at boot. Debug: JAX.watersnd.
const WSN = { sets: { water_wade: 1, water_big: 3, water_step: 3 }, got: false };
for (const k in WSN.sets) SNDS[k] = WSN.sets[k] > 1 ? Array.from({ length: WSN.sets[k] }, (_, i) => `${k}_${i + 1}`) : [k];
function wsnLoad() { if (WSN.got) return; WSN.got = true; for (const k in WSN.sets) for (const n of SNDS[k]) if (!SND[n] && !SNDRAW[n]) sndFetch(n).then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) SNDRAW[n] = b; }).catch(() => {}); }
{ const iv = setInterval(() => { try { if (selecting || !WTRX.on || !(RD.on || SRF.wet.length)) return; wsnLoad(); clearInterval(iv); } catch (e) {} }, 700); }
setTimeout(() => { if (window.JAX) window.JAX.watersnd = Object.assign(WSN, { run: sfxRun, one: sfxSet, load: wsnLoad }); }, 98);
