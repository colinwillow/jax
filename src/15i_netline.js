// ================================================================ THE LINE BETWEEN THE PHONES (docs/ONLINE_BATTLE.md). Under 11_net: nothing there knows of it.
//   1. ONE MESSAGE A FRAME: all a phone says in one frame (its pose, its bots, shots, hits, scores) goes out as one packet {e: 'pk2', L: [...]}. The relay drops what is over 60 messages a second; a host with three bots was at 50.
//      Only when everybody in the room can read it (they say so in their ping, nl: 1); else one by one, as before.
//   2. THE SENDER'S CLOCK: a pose is stamped with the time it was MADE (ts), not the time it came in. A shaky line no longer shakes the motion.
//   3. AS LATE AS NEEDED: every other phone is drawn as far behind as its own line asks for (its slowest tenth), .09 to .36 s, changed slowly.
//   Debug: JAX.netline. Perf ONLINE: SMOOTH LINE.
const NLN = { on: (() => { try { return localStorage.getItem('jax.netline') !== 'OFF'; } catch (e) { return true; } })(), q: [], tm: 0, C: new Map(), lo: 90, hi: 360, err: 0, n: { packs: 0, msgs: 0, one: 0 }, raw: null };
const nlnErr = (w, e) => { if (NLN.err++ < 4) console.warn('net line ' + w, e); };
/* everybody in the room reads packets */ const nlnOk = () => { if (!NLN.on) return false; for (const id in NET.peers) if (!id.includes(':') && !NET.peers[id].nl) return false; return true; };

// ---- OUT
NLN.raw = netSend;
function nlnFlush() { NLN.tm = 0; const Q = NLN.q; NLN.q = []; if (!Q.length || !NET.ws || NET.ws.readyState !== 1) return; const put = s => { NLN.n.msgs++; try { NET.ws.send(s); } catch (e) {} }; if (Q.length === 1 || !nlnOk()) { for (const o of Q) { NLN.n.one++; NLN.raw(o); } NLN.n.msgs += Q.length; return; }
  let L = [], n = 0; const out = () => { if (!L.length) return; NLN.n.packs++; put('{"type":"event","e":"pk2","ts":' + Math.round(performance.now()) + ',"L":[' + L.join(',') + ']}'); L = []; n = 0; }; for (const o of Q) { const s = JSON.stringify(o); /* (the relay's limit is 24,000 bytes) */ if (n + s.length > 14000) out(); L.push(s); n += s.length + 1; } out(); }
netSend = function (o) { if (!o || !NLN.on || o.type === 'join' || NET.myId == null) return NLN.raw(o); if (o.type === 'state') { o.ts = Math.round(performance.now()); /* a packet goes round the car's own netSend (12zzzj): its fields are put in here, once */ if (!o.bid) { Object.defineProperty(o, 'rdy', { value: 1 }); try { cntOut(o); } catch (e) { nlnErr('car', e); } } } else if (o.e === 'pg' || o.e === 'hi') o.nl = 1; NLN.q.push(o); if (!NLN.tm) NLN.tm = setTimeout(nlnFlush, 0); };
netLeave = (f => function () { if (NLN.q.length) { clearTimeout(NLN.tm); nlnFlush(); } return f.apply(this, arguments); })(netLeave);

// ---- IN: per phone its clock against ours (the quickest message is the truth) + how late the slow ones are
function nlnClock(id) { let K = NLN.C.get(id); if (!K) NLN.C.set(id, K = { off: null, L: [], D: NET.delay * 1000, want: NET.delay * 1000, at: 0 }); return K; }
function nlnHeard(id, ts, pose) { const K = nlnClock(id), now = performance.now(), d = now - ts; if (K.off === null || Math.abs(d - K.off) > 5000) { K.off = d; K.L.length = 0; } K.off = Math.min(K.off + (now - (K.at || now)) * .0005, d); K.at = now; if (!pose) return K; K.L.push(d - K.off); if (K.L.length > 60) K.L.shift(); if (K.L.length > 8 && (K.k = (K.k || 0) + 1) % 5 === 0) { const S = [...K.L].sort((a, b) => a - b); K.late = S[Math.floor(S.length * .9)]; K.want = Math.max(NLN.lo, Math.min(NLN.hi, K.late + 1000 / NET.hz + 14)); } return K; }
/* how far behind this phone's player is drawn, in ms */ const nlnD = id => { const K = NLN.on && NLN.C.get(String(id).split(':')[0]); return K && K.off !== null ? K.D : NET.delay * 1000; };
netMsg = (f => function (m) { if (!m || m.id == null) return f.apply(this, arguments); const id = String(m.id);
  if (m.type === 'event' && m.e === 'pk2') { if (!Array.isArray(m.L) || id === String(NET.myId)) return; NLN.now = +m.ts; for (const q of m.L) if (q && typeof q === 'object' && (q.type === 'state' || q.type === 'event') && q.e !== 'pk2') { q.id = m.id; try { netMsg(q); } catch (e) { nlnErr('in', e); } } NLN.now = 0; return; }
  if (m.type === 'player_left') { NLN.C.delete(id); return f.apply(this, arguments); }
  if (m.type === 'event') { const ts = NLN.now, K = NLN.on && Number.isFinite(ts) && ts ? nlnHeard(id, ts) : null, d0 = NET.delay; /* what they DID shows when their puppet gets there */ if (K) NET.delay = Math.max(.01, Math.min(.6, (ts + K.off + K.D - performance.now()) / 1000)); try { return f.apply(this, arguments); } finally { if (K) NET.delay = d0; if (m.nl && NET.peers[id]) NET.peers[id].nl = 1; } }
  const r = f.apply(this, arguments); if (m.type === 'state' && NLN.on && Number.isFinite(m.ts)) { nlnHeard(id, m.ts, !m.bid); const P = NET.peers[m.bid ? id + ':' + m.bid : id], b = P && P.buf[P.buf.length - 1]; if (b && !m.hid) b.s = m.ts; } return r; })(netMsg);
/* the moments of the poses, moved so that 11's own "NET.delay ago" lands where this line needs it */
netDraw = (f => function (dt, now) { if (NLN.on) { for (const K of NLN.C.values()) { const d = K.want - K.D; K.D += Math.max(-35 * dt, Math.min(170 * dt, d)); } for (const id in NET.peers) { const K = NLN.C.get(id.split(':')[0]); if (K && K.off !== null) for (const b of NET.peers[id].buf) if (b.s !== undefined) b.t = b.s + K.off + K.D - NET.delay * 1000; } } return f.apply(this, arguments); })(netDraw);
NET.keep = Math.max(NET.keep, 14);

setTimeout(() => { if (window.JAX) JAX.netline = { NLN, stat: () => ({ n: NLN.n, lines: [...NLN.C].map(([id, K]) => ({ id, late: Math.round(K.late || 0), behind: Math.round(K.D) })), packs: nlnOk(), err: NLN.err }) };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'SMOOTH LINE: ' + (NLN.on ? 'ON (one message a frame)' : 'OFF (as it was)'); l(); b.onclick = () => { NLN.on = !NLN.on; try { localStorage.setItem('jax.netline', NLN.on ? 'ON' : 'OFF'); } catch (e) {} l(); }; perfRow('ONLINE', b); }, 0);
