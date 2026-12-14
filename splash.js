// ================================================================ STUDIO MAJIA -- the CYANIDE boot sting (Colin's studio intro; ROBITS had a particle
// version). Two ROBOT ARMS on ceiling rails swing in and LASER-DRAW the MAJIA mark onto an old CRT, in a dark den of dim monitors: the CRT powers on (a line
// that opens), the arms trace the logo's outline (each its own letters; the beam, sparks, the phosphor trail), the mark FILLS with a hit, the arms snap a
// little salute and lift away, the CRT collapses to a line + a dot, and the boot screen is there. ~3.8 s, a tap skips. Plain canvas 2-D on top of the boot
// loader (the game keeps loading underneath: it costs the title nothing). Once per app launch (sessionStorage); localStorage jax.splash = OFF skips it.
// Sound: its own WebAudio graph (hum, CRT whine, servo whine, laser hiss, the final hit) -- silent where the browser won't start audio before a tap.
// window.majiaPlay() replays it (perf TITLE: SPLASH NOW). RECORD MODE's hold dot (#recbtn) sits on it while it plays. Logo: images/majia_icon.svg (inlined).
(() => {
  const MARK = ["M301.47,546.1c1.96-1.02,5.84-3.38,8.98-7.94,3.22-4.69,4-9.27,4.23-11.48-3.41-38.5-6.82-77.01-10.23-115.51-21.2,45.75-42.39,91.5-63.59,137.25l-63.84-140.88-10.68,124c1.06,2.38,3.17,6.24,7.14,9.73,2.61,2.29,5.2,3.71,7.17,4.58h-47.66c2.58-2.03,5.81-5,8.89-9.11,3.4-4.53,5.42-8.88,6.65-12.13,2.01-22.69,4.02-45.38,6.04-68.07.44-3.49,5.54-44.66,6.01-67.77.06-2.94.08-8.45-2.59-14.64-4.05-9.4-11.41-14.08-14.12-15.63h53.74l53.61,121.04,53.1-121.04h50.76c-2.62,1.62-6.84,4.7-10.38,9.94-2.59,3.84-3.93,7.5-4.64,10.1,3.45,49.12,6.91,98.24,10.36,147.36.27,2.32,1.18,7.41,4.96,12.43,3.4,4.52,7.44,6.78,9.54,7.77h-63.45Z", "M562.01,545.97c-3-1.58-6.58-3.8-10.27-6.9-4.63-3.89-7.93-7.89-10.19-11.1-21.06-56.49-42.13-112.98-63.19-169.47h-53.22c1.75.83,7.61,3.86,10.81,10.8,2.24,4.87,2.09,9.33,1.88,11.44l-53.1,147.62c-1.07,2.53-2.81,5.9-5.65,9.37-3.32,4.05-6.84,6.66-9.37,8.24h44.55c-1.57-.75-4.98-2.65-7.55-6.6-3.29-5.04-3.07-10.14-2.94-11.78,5.48-13.9,10.97-27.8,16.45-41.7h66.82l16.57,45.06c.15,1.3.38,4.8-1.61,8.51-2.3,4.3-6.06,6.04-7.19,6.51h67.2ZM425.22,471.56l27.83-74.14,28.63,74.14h-56.46Z", "M665.35,358.5c-2.72,1.97-7.17,5.72-10.79,11.81-3.5,5.89-4.68,11.4-5.14,14.7v139.51c-9.93,43.06-43.97,72.55-79.83,73.04-31.02.42-52.58-20.99-57.52-26.16,31.68,15.07,66.29,10.73,85.73-9.58,12.96-13.55,15.61-33.58,16.27-41.61v-140.51c-.59-2.53-1.69-5.91-3.86-9.45-4.13-6.74-9.78-10.22-12.71-11.75h67.85Z", "M724.01,525.51c.37,2.73,1.41,7.67,4.84,12.74,2.59,3.83,5.55,6.29,7.6,7.72h-61.39c2.23-1.52,5.61-4.24,8.55-8.59,3.32-4.9,4.54-9.61,5.05-12.38v-141.41c-.6-3.28-1.92-8.28-5.09-13.67-3.32-5.63-7.28-9.31-9.93-11.42h66.43c-2.93,2.19-6.94,5.72-10.53,10.97-2.8,4.1-4.49,8-5.53,11.01v145.03Z", "M921.37,545.97c-2.74-1.72-6.39-4.44-9.93-8.5-3.83-4.4-6.1-8.73-7.43-11.83-19.25-55.71-38.5-111.43-57.75-167.14h-51.28c2.35,1.52,6.74,4.85,9.67,10.71,1.49,2.99,2.18,5.78,2.5,7.9-17.44,50.03-34.88,100.06-52.32,150.09-1.06,2.73-2.84,6.47-5.87,10.36-3.13,4.01-6.45,6.71-8.89,8.41h43.25c-1.51-.81-4.99-2.93-7.42-7.2-2.88-5.06-2.49-9.93-2.29-11.57,4.88-13.73,9.75-27.45,14.63-41.18h64.36l15.54,44.03c.14,1.52.24,4.87-1.51,8.54-2.15,4.51-5.74,6.67-7.03,7.38h61.77ZM792.79,471.56l27.83-74.14,28.63,74.14h-56.46Z"], VB = [1004, 1010];
  let off = false; try { off = localStorage.getItem('jax.splash') === 'OFF'; } catch (e) {}
  const play = (force) => {
    if (document.getElementById('majia')) return;
    const root = document.createElement('div'); root.id = 'majia'; root.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#07040f;transition:opacity .35s ease;touch-action:none';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; root.appendChild(cv); document.body.appendChild(root);
    const rb = document.getElementById('recbtn'), rbHome = rb && rb.parentNode; if (rb) root.appendChild(rb);   /* RECORD MODE's hold dot: on the splash while it plays */
    const g = cv.getContext('2d'); let W = 0, H = 0, D = 1;
    const size = () => { D = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * D); cv.height = Math.round(H * D); }; size(); addEventListener('resize', size);
    const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
    // ---- the mark: its ink box, then its OUTLINE as pen strokes (boundary pixels chained nearest-neighbour), split between the two arms by side
    const paths = MARK.map(d => new Path2D(d));
    const ink = (() => { const K = .25, c = document.createElement('canvas'); c.width = Math.ceil(VB[0] * K); c.height = Math.ceil(VB[1] * K); const q = c.getContext('2d'); q.scale(K, K); q.fillStyle = '#fff'; for (const p of paths) q.fill(p, 'evenodd');
      const d = q.getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { x: x0 / K, y: y0 / K, w: (x1 - x0 + 1) / K, h: (y1 - y0 + 1) / K }; })();
    const strokes = (() => { const MH = 150, k = MH / ink.h, cw = Math.ceil(ink.w * k) + 8, ch = MH + 8, c = document.createElement('canvas'); c.width = cw; c.height = ch; const q = c.getContext('2d');
      q.translate(4, 4); q.scale(k, k); q.translate(-ink.x, -ink.y); q.fillStyle = '#fff'; for (const p of paths) q.fill(p, 'evenodd'); const d = q.getImageData(0, 0, cw, ch).data, A = (x, y) => x < 0 || y < 0 || x >= cw || y >= ch ? 0 : d[(y * cw + x) * 4 + 3];
      const pts = new Map(); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (A(x, y) > 127 && (A(x - 1, y) <= 127 || A(x + 1, y) <= 127 || A(x, y - 1) <= 127 || A(x, y + 1) <= 127)) pts.set(y * cw + x, [x, y]);
      const out = []; const take = () => { let best = null; for (const [key, p] of pts) if (!best || p[0] < best[1][0]) best = [key, p]; return best; };
      while (pts.size) { let [key, p] = take(); pts.delete(key); const S = [p]; let n = 0;
        for (;;) { let nk = null, np = null, bd = 1e9; for (let r = 1; r <= 3 && !nk; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const kk = (p[1] + dy) * cw + p[0] + dx, q2 = pts.get(kk); if (q2) { const dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; nk = kk; np = q2; } } }
          if (!nk) break; pts.delete(nk); p = np; if (++n % 2 === 0) S.push(p); }
        if (S.length > 6) out.push(S.map(([x, y]) => [(x - 4) / MH - (cw - 8) / MH / 2, (y - 4) / MH - .5])); }   /* in mark heights, centred */
      return out; })();
    const half = strokes.map(s => { let cx = 0; for (const p of s) cx += p[0]; return cx / s.length; }), mid = 0;
    const job = [[], []]; strokes.forEach((s, i) => job[half[i] < mid ? 0 : 1].push(s));
    const len = L => { let t = 0; for (const s of L) for (let i = 1; i < s.length; i++) t += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return t; }, LEN = job.map(len);
    // ---- the timeline (s)
    const T = { tvOn: .15, armIn: [.1, .75], draw: [.75, 2.35], fill: 2.4, salute: [2.55, 2.95], lift: [2.95, 3.4], off: [3.3, 3.62], end: 3.85 };
    let t0 = performance.now(), clk = 0, lastN = 0, skip = false, done = false; const trail = document.createElement('canvas'), tg = trail.getContext('2d'); const sparks = [];
    // ---- sound (best effort)
    let AC = null, out = null, hiss = null, servo = null; try { const C = window.AudioContext || window.webkitAudioContext; AC = new C(); out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination); if (AC.state !== 'running') AC.resume().catch(() => {}); } catch (e) { AC = null; }
    const live = () => AC && AC.state === 'running';
    const noise = () => { const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
    const tone = (type, f0, f1, at, dur, v, lp = 4000) => { const t = AC.currentTime + at, o = AC.createOscillator(), gg = AC.createGain(), f = AC.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); f.type = 'lowpass'; f.frequency.value = lp; gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + Math.min(.03, dur * .2)); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + dur + .05); };
    const sndStart = () => { if (!live() || sndStart.d) return; sndStart.d = 1; const t = AC.currentTime;
      { const h = AC.createOscillator(), h2 = AC.createOscillator(), hg = AC.createGain(); h.frequency.value = 60; h2.frequency.value = 120; h2.type = 'triangle'; hg.gain.setValueAtTime(.0001, t); hg.gain.exponentialRampToValueAtTime(.05, t + .3); hg.gain.setValueAtTime(.05, t + T.off[0]); hg.gain.exponentialRampToValueAtTime(.0001, t + T.off[1] + .1); h.connect(hg); h2.connect(hg); hg.connect(out); h.start(t); h2.start(t); h.stop(t + T.end); h2.stop(t + T.end); }   /* the hum */
      tone('sine', 9000, 14500, T.tvOn, .35, .02, 16000); tone('square', 70, 40, T.tvOn, .18, .12, 600);   /* the CRT: its whine + the thunk */
      { const o = AC.createOscillator(), f = AC.createBiquadFilter(), gg = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 180; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3; gg.gain.value = 0; o.connect(f); f.connect(gg); gg.connect(out); o.start(t); o.stop(t + T.end); servo = { o, gg, f }; }   /* the servo whine (level = the arms' speed) */
      { const n = AC.createBufferSource(), f = AC.createBiquadFilter(), gg = AC.createGain(); n.buffer = noise(); n.loop = true; f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = 1.2; gg.gain.value = 0; n.connect(f); f.connect(gg); gg.connect(out); n.start(t); n.stop(t + T.end); hiss = { gg }; } };   /* the laser hiss */
    const sndHit = () => { if (!live()) return; tone('sine', 120, 38, 0, .9, .5, 400); tone('square', 55, 45, 0, .5, .12, 300);
      for (const [f, d] of [[392, 0], [493.9, 4], [587.3, -4], [784, 0]]) { const o = AC.createOscillator(), gg = AC.createGain(), lp = AC.createBiquadFilter(), t = AC.currentTime; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(700, t + 1.2); gg.gain.setValueAtTime(.0001, t); gg.gain.exponentialRampToValueAtTime(.05, t + .01); gg.gain.exponentialRampToValueAtTime(.0001, t + 1.4); o.connect(lp); lp.connect(gg); gg.connect(out); o.start(t); o.stop(t + 1.5); }
      const n = AC.createBufferSource(), gg = AC.createGain(), hp = AC.createBiquadFilter(); n.buffer = noise(); hp.type = 'highpass'; hp.frequency.value = 2500; gg.gain.setValueAtTime(.18, AC.currentTime); gg.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .25); n.connect(hp); hp.connect(gg); gg.connect(out); n.start(); n.stop(AC.currentTime + .3); };
    // ---- the arms: mount (on a rail at the top), a two-bone reach to the tip, a tool head with the emitter
    const arm = (side) => ({ side, tip: [side ? W * 1.3 : -W * .3, -H * .2], tipV: [0, 0], ang: [0, 0], ld: 0 });
    const A = [arm(0), arm(1)];
    const layout = () => { const tvW = Math.min(W * .8, H * .44), tvH = tvW * .78, cx = W / 2, cy = H * .5; const sw = tvW * .78, sh = tvH * .72, scx = cx - tvW * .04, scy = cy - tvH * .03; return { tvW, tvH, cx, cy, sw, sh, scx, scy, mh: sh * .3, L1: Math.min(W * .34, H * .2), L2: Math.min(W * .3, H * .18) }; };
    const ik = (m, tp, L1, L2, flip) => { const dx = tp[0] - m[0], dy = tp[1] - m[1], d = Math.min(L1 + L2 - .5, Math.max(Math.abs(L1 - L2) + .5, Math.hypot(dx, dy))), a = Math.atan2(dy, dx), b = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)) * (flip ? -1 : 1); const e = [m[0] + Math.cos(a + b) * L1, m[1] + Math.sin(a + b) * L1]; return { e, w: [e[0] + Math.cos(Math.atan2(tp[1] - e[1], tp[0] - e[0])) * L2, e[1] + Math.sin(Math.atan2(tp[1] - e[1], tp[0] - e[0])) * L2] }; };
    const seg = (a, b, w, body, panel) => { g.lineCap = 'round'; g.strokeStyle = '#05030a'; g.lineWidth = w + 5; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = body; g.lineWidth = w; g.stroke(); g.strokeStyle = panel; g.lineWidth = w * .32; g.stroke(); };
    const joint = (p, r) => { g.fillStyle = '#05030a'; g.beginPath(); g.arc(p[0], p[1], r + 2.5, 0, TAU); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill(); g.fillStyle = '#3a3346'; g.beginPath(); g.arc(p[0], p[1], r * .55, 0, TAU); g.fill(); };
    // where each arm's laser is (screen point) at time t: arrive -> trace its strokes (pen-ups jump) -> after the draw: a salute, then lift away
    const penAt = (i, k, Lo) => { const J = job[i]; let want = k * LEN[i], acc = 0; for (const s of J) for (let j = 1; j < s.length; j++) { const l = Math.hypot(s[j][0] - s[j - 1][0], s[j][1] - s[j - 1][1]); if (acc + l >= want) { const f = (want - acc) / l; return { p: [s[j - 1][0] + (s[j][0] - s[j - 1][0]) * f, s[j - 1][1] + (s[j][1] - s[j - 1][1]) * f], on: l < .05 }; } acc += l; } const s = J[J.length - 1]; return { p: s ? s[s.length - 1] : [0, 0], on: false }; };
    let lastK = [0, 0], filled = false, hitDone = false;
    const frame = () => { if (done) return; const now = performance.now(); clk += Math.min(.05, Math.max(0, (now - (lastN || now)) / 1000)); lastN = now; if (skip) clk = Math.max(clk, T.off[0]); let t = clk;   /* its OWN clock, at most 50 ms a frame: a boot stall (module compile) pauses the sting, never skips it */ window._majiaT = t; const Lo = layout(), { cx, cy, tvW, tvH, sw, sh, scx, scy, mh } = Lo;
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
      // the den: a dim wall of monitors (they wake a little with the hit)
      { const bgk = .35 + .65 * ss(T.fill, T.fill + .4, t); const gr = g.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * .75); gr.addColorStop(0, '#1a0f2c'); gr.addColorStop(1, '#05030b'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const cs = Math.max(46, W / 7), rs = cs * .72; let k = 0; for (let y = -rs * .4; y < H; y += rs + 6) for (let x = -cs * .3 + ((y / (rs + 6)) % 2) * cs * .35; x < W; x += cs + 6) { k++; if (Math.abs(x + cs / 2 - cx) < tvW * .62 && Math.abs(y + rs / 2 - cy) < tvH * .66) continue;
          const h = (Math.sin(k * 12.9898) * 43758.5453) % 1, hue = ['#3fe8ff', '#ff3fb8', '#ffa63a', '#46ff7a', '#b48cff'][Math.floor(Math.abs(h) * 5)], fl = .5 + .5 * Math.sin(t * (3 + Math.abs(h) * 9) + k);
          g.fillStyle = '#0c0914'; g.fillRect(x, y, cs, rs); g.globalAlpha = (.05 + .07 * fl) * bgk; g.fillStyle = hue; g.fillRect(x + 4, y + 4, cs - 8, rs - 8); g.globalAlpha = .1 * bgk; for (let l = 0; l < 4; l++) g.fillRect(x + 8, y + 9 + l * (rs - 16) / 4, (cs - 16) * Math.abs(Math.sin(k + l * 2.3 + Math.floor(t * 2))), 2); g.globalAlpha = 1; } }
      // the CRT (comic: chunky outline, a plum casing, knobs, a grille, the antenna)
      { const x = cx - tvW / 2, y = cy - tvH / 2, r = tvW * .08; const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
        g.strokeStyle = '#05030a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx - tvW * .1, y); g.lineTo(cx - tvW * .28, y - tvH * .3); g.moveTo(cx + tvW * .1, y); g.lineTo(cx + tvW * .3, y - tvH * .26); g.stroke(); g.strokeStyle = '#8a8296'; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = '#ff3fb8'; for (const [ax, ay] of [[cx - tvW * .28, y - tvH * .3], [cx + tvW * .3, y - tvH * .26]]) { g.beginPath(); g.arc(ax, ay, 4, 0, TAU); g.fill(); }
        rr(x, y, tvW, tvH, r); g.fillStyle = '#05030a'; g.fill(); rr(x + 4, y + 4, tvW - 8, tvH - 8, r * .85); const cg = g.createLinearGradient(0, y, 0, y + tvH); cg.addColorStop(0, '#4a3a5a'); cg.addColorStop(1, '#241a30'); g.fillStyle = cg; g.fill();
        g.fillStyle = '#ff3fb8'; g.fillRect(x + 10, y + tvH - 14, tvW * .5, 4); g.fillStyle = '#3fe8ff'; g.fillRect(x + 10 + tvW * .52, y + tvH - 14, tvW * .12, 4);
        const kx = x + tvW * .9; for (const ky of [y + tvH * .28, y + tvH * .48]) { g.fillStyle = '#05030a'; g.beginPath(); g.arc(kx, ky, tvW * .042, 0, TAU); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.arc(kx, ky, tvW * .032, 0, TAU); g.fill(); }
        g.fillStyle = '#16101e'; for (let i = 0; i < 5; i++) g.fillRect(kx - tvW * .035, y + tvH * .64 + i * 7, tvW * .07, 3);
        // the screen: dark glass, bulged (a vignette), the CRT's on/off envelope
        const on = ss(T.tvOn, T.tvOn + .22, t), offK = ss(T.off[0], T.off[1], t), vs = Math.max(.012, on * (1 - offK)), hs = 1 - ss(T.off[0] + .2, T.off[1] + .12, t) * .97;
        rr(scx - sw / 2, scy - sh / 2, sw, sh, sh * .14); g.fillStyle = '#020104'; g.fill(); g.save(); g.clip();
        g.translate(scx, scy); g.scale(hs, vs); g.translate(-scx, -scy);
        const sg = g.createRadialGradient(scx, scy, sh * .1, scx, scy, sw * .7); sg.addColorStop(0, '#1b1030'); sg.addColorStop(1, '#07030c'); g.fillStyle = sg; g.fillRect(scx - sw / 2, scy - sh / 2, sw, sh);
        // the phosphor trail (what the lasers have drawn), the fill on the hit
        if (trail.width !== Math.round(sw * D) || trail.height !== Math.round(sh * D)) { trail.width = Math.round(sw * D); trail.height = Math.round(sh * D); }
        const fk = ss(T.fill, T.fill + .12, t);
        if (fk > 0) { g.save(); g.translate(scx, scy); const k = mh / ink.h, wob = (1 - ss(T.fill, T.fill + .5, t)) * 3; for (const [dx, col, a] of [[-wob, '#ff2bd6', .55], [wob, '#19e6ff', .55], [0, '#ffe9fb', 1]]) { g.save(); g.translate(dx, 0); g.scale(k, k); g.translate(-(ink.x + ink.w / 2), -(ink.y + ink.h / 2)); g.globalAlpha = a * fk; g.fillStyle = col; for (const p of paths) g.fill(p, 'evenodd'); g.restore(); } g.restore(); g.globalAlpha = 1;
          g.globalAlpha = (1 - ss(T.fill, T.fill + .35, t)) * .6; g.fillStyle = '#fff'; g.fillRect(scx - sw / 2, scy - sh / 2, sw, sh); g.globalAlpha = 1;
          const sk = ss(T.fill + .3, T.fill + .6, t); if (sk > 0) { g.globalAlpha = sk; g.fillStyle = '#7ff3ff'; g.font = '800 ' + Math.round(mh * .2) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const word = 'S T U D I O S'; g.fillText(word.slice(0, Math.ceil(word.length * sk)), scx, scy + mh * .78); g.globalAlpha = 1; } }
        g.globalAlpha = 1 - fk * .55; g.drawImage(trail, scx - sw / 2, scy - sh / 2, sw, sh); g.globalAlpha = 1;
        for (let yy = scy - sh / 2; yy < scy + sh / 2; yy += 3) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(scx - sw / 2, yy, sw, 1.2); }   /* scanlines */
        const rb2 = (t * 60) % (sh * 1.6) - sh * .3; g.fillStyle = 'rgba(160,240,255,.045)'; g.fillRect(scx - sw / 2, scy - sh / 2 + rb2, sw, sh * .12);   /* the roll bar */
        g.restore();
        if (on > 0 && on < 1) { g.fillStyle = '#e8ffff'; g.globalAlpha = 1 - on; g.fillRect(scx - sw / 2, scy - 1.5, sw, 3); g.globalAlpha = 1; }   /* power-on line */
        if (offK > .5 && t < T.end) { const d = 1 - ss(T.off[1], T.off[1] + .2, t); g.fillStyle = '#e8ffff'; g.globalAlpha = d; g.fillRect(scx - sw / 2 * hs, scy - 1, sw * hs, 2); g.beginPath(); g.arc(scx, scy, 3 + 5 * (1 - hs), 0, TAU); g.fill(); g.globalAlpha = 1; }   /* off: a line, then the dot */
        const gl = g.createRadialGradient(scx - sw * .25, scy - sh * .35, 2, scx - sw * .25, scy - sh * .35, sw * .6); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); rr(scx - sw / 2, scy - sh / 2, sw, sh, sh * .14); g.fillStyle = gl; g.fill(); g.strokeStyle = '#05030a'; g.lineWidth = 5; g.stroke(); }
      // the arms: the laser targets on the screen (mark space -> screen), the IK, the beams, the sparks
      const toScr = p => [scx + p[0] * mh, scy + p[1] * mh], dk = ss(T.draw[0], T.draw[1], t) * 0 + Math.min(1, Math.max(0, (t - T.draw[0]) / (T.draw[1] - T.draw[0])));
      let speed = 0, lasing = 0;
      for (let i = 0; i < 2; i++) { const a = A[i], sd = i ? 1 : -1, mount = [cx + sd * Math.min(W * .36, tvW * .62), Math.max(10, cy - tvH * 1.05)];
        let want, on = false; const inK = ss(T.armIn[0], T.armIn[1], t), park = [mount[0] + sd * Lo.L1 * .25, mount[1] + Lo.L1 * .9];
        if (t < T.draw[0]) want = [lerp(mount[0] + sd * W * .5, park[0], inK), lerp(mount[1] - H * .3, park[1], inK)];
        else if (t < T.draw[1]) { const pa = penAt(i, dk); want = toScr(pa.p); want = [want[0] + sd * 14, want[1] - 30]; on = !pa.on || true; lasing = 1; a.beam = toScr(pa.p); a.beamOn = pa.on !== undefined; }
        else if (t < T.salute[1]) { const s = ss(T.salute[0], T.salute[1], t); want = [lerp(scx + sd * sw * .3, park[0], s * .3), lerp(scy - sh * .55, scy - sh * .7 - 20 * Math.sin(s * Math.PI), s)]; }   /* the salute: a little dip + rise over the mark */
        else { const s = ss(T.lift[0], T.lift[1], t); want = [lerp(scx + sd * sw * .3, mount[0] + sd * W * .3, s), lerp(scy - sh * .7, mount[1] - H * .5, s)]; }
        const k = 1 - Math.exp(-16 / 60); const nx = lerp(a.tip[0], want[0], t < T.draw[0] || t > T.draw[1] ? k : .55), ny = lerp(a.tip[1], want[1], t < T.draw[0] || t > T.draw[1] ? k : .55); speed += Math.hypot(nx - a.tip[0], ny - a.tip[1]); a.tip = [nx, ny];
        const J = ik(mount, a.tip, Lo.L1, Lo.L2, i === 1);
        g.fillStyle = '#05030a'; g.fillRect(mount[0] - 34, mount[1] - 16, 68, 14); g.fillStyle = '#3a3346'; g.fillRect(mount[0] - 31, mount[1] - 13, 62, 8); g.fillStyle = '#f0b020'; for (let s2 = -28; s2 < 28; s2 += 10) g.fillRect(mount[0] + s2, mount[1] - 13, 5, 8);   /* the rail carriage (hazard) */
        seg(mount, J.e, Math.max(14, W * .044), '#5a5266', '#ff3fb8'); seg(J.e, J.w, Math.max(11, W * .035), '#6a6276', '#3fe8ff'); joint(mount, Math.max(6, W * .018)); joint(J.e, Math.max(6, W * .017));
        const hd = Math.atan2(J.w[1] - J.e[1], J.w[0] - J.e[0]); g.save(); g.translate(J.w[0], J.w[1]); g.rotate(hd); g.fillStyle = '#05030a'; g.fillRect(-6, -11, 26, 22); g.fillStyle = '#2a2434'; g.fillRect(-3, -8, 20, 16); g.fillStyle = '#ff8a2a'; g.fillRect(-3, -8, 4, 16); g.fillStyle = '#7ff3ff'; g.beginPath(); g.arc(19, 0, 4.5, 0, TAU); g.fill(); g.restore();
        a.em = [J.w[0] + Math.cos(hd) * 19, J.w[1] + Math.sin(hd) * 19];
        if (t >= T.draw[0] && t < T.draw[1] && a.beam) { const pa = penAt(i, dk); if (pa.on) { const b = a.beam, col = i ? '#19e6ff' : '#ff2bd6';
            for (const [w, al, c2] of [[9, .12, col], [4, .35, col], [1.6, 1, '#ffffff']]) { g.strokeStyle = c2; g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(a.em[0], a.em[1]); g.lineTo(b[0], b[1]); g.stroke(); } g.globalAlpha = 1;
            g.fillStyle = '#fff'; g.beginPath(); g.arc(b[0], b[1], 3.2, 0, TAU); g.fill();
            for (let s2 = 0; s2 < 2; s2++) sparks.push({ x: b[0], y: b[1], vx: (Math.random() - .5) * 220, vy: -Math.random() * 160 - 20, l: .35 + Math.random() * .3, c: col });
            // the phosphor: the stretch since the last frame, burnt into the trail
            const k0 = lastK[i]; tg.setTransform(D, 0, 0, D, 0, 0); tg.lineCap = 'round'; for (let s2 = 0; s2 <= 6; s2++) { const q = penAt(i, k0 + (dk - k0) * s2 / 6); if (!q.on) continue; const sp = toScr(q.p); const lx = sp[0] - (scx - sw / 2), ly = sp[1] - (scy - sh / 2); tg.fillStyle = col; tg.globalAlpha = .5; tg.beginPath(); tg.arc(lx, ly, 2.6, 0, TAU); tg.fill(); tg.fillStyle = '#fff'; tg.globalAlpha = .9; tg.beginPath(); tg.arc(lx, ly, 1.1, 0, TAU); tg.fill(); } tg.globalAlpha = 1; } }
        lastK[i] = dk; }
      // sparks
      { const dt = 1 / 60; for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.l -= dt; if (s.l <= 0) { sparks.splice(i, 1); continue; } s.vy += 520 * dt; const x0 = s.x, y0 = s.y; s.x += s.vx * dt; s.y += s.vy * dt; g.strokeStyle = s.c; g.globalAlpha = Math.min(1, s.l * 3); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(s.x, s.y); g.stroke(); } g.globalAlpha = 1; if (sparks.length > 160) sparks.splice(0, sparks.length - 160); }
      // sound levels
      if (live()) { sndStart(); const ct = AC.currentTime; if (servo) { servo.gg.gain.setTargetAtTime(Math.min(.06, speed * .0012), ct, .05); servo.o.frequency.setTargetAtTime(150 + Math.min(500, speed * 9), ct, .05); } if (hiss) hiss.gg.gain.setTargetAtTime(lasing ? .07 + .04 * Math.random() : 0, ct, .02); }
      if (t >= T.fill && !hitDone) { hitDone = true; sndHit(); }
      if (t >= T.end) { finish(); return; } requestAnimationFrame(frame); };
    const finish = () => { if (done) return; done = true; window._majiaDone = true; root.style.opacity = '0'; if (rb && rbHome) rbHome.appendChild(rb); setTimeout(() => { root.remove(); removeEventListener('resize', size); try { AC && AC.close(); } catch (e) {} }, 380); };
    window._majiaFinish = () => { skip = true; };
    root.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#recbtn')) return; e.preventDefault(); if (AC && AC.state !== 'running') AC.resume().catch(() => {}); skip = true; });   /* a tap skips: straight to the CRT switching off */
    requestAnimationFrame(frame); };
  window.majiaPlay = () => play(true);
  let first = false; try { first = !sessionStorage.getItem('jax.splashed'); sessionStorage.setItem('jax.splashed', '1'); } catch (e) {}
  if (!off && first && !/[?&](go=1|nosplash=1)\b/.test(location.search)) play(false); else window._majiaDone = true;
})();
