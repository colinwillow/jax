// ---------------------------------------------------------------- SMALL SHEETS (LOW): the loose pictures come compressed
// A 512 x 512 picture is 1 MB on the graphics chip (1.33 with its smaller steps), packed or not on disk; the same picture as a KTX2 sheet stays compressed there: a quarter (an eighth without alpha).
// tools/lowsheets.mjs draws the phone's size of every file in SHEETL (images/low/sheets.js) once, offline. On LOW the loader fetches that copy INSTEAD of the plain file: nothing is loaded twice, freed or rebuilt.
// Anything wrong (no copy, a caller that wants it the other way up, no transcoder) = the plain file, as before. The other modes never ask.
// jax.smallsheets = 0: off; = log: nothing changes, JAX.smallsheets.log lists what every loader asked for (the tool's input). Perf PERFORMANCE: SMALL SHEETS, next load.
const SMS = { on: true, logOn: false, n: 0, glb: 0, fail: 0, who: [], log: [], got: new Map() }; try { const v = localStorage.getItem('jax.smallsheets'); SMS.on = v !== '0' && v !== 'log'; SMS.logOn = v === 'log'; } catch (e) {}
const smsKey = u => String(u || '').split('?')[0].replace(/^(\.\/)+/, '');
{ const L2 = THREE.TextureLoader.prototype.load; THREE.TextureLoader.prototype.load = function (url, onLoad, onProg, onErr) {
    const self = this, k = smsKey((this.path || '') + url), E = SMS.on && MEMSAFE.low ? SHEETL[k] : null;
    if (!E) { const t = L2.call(this, url, onLoad, onProg, onErr); if (SMS.logOn) SMS.log.push([k, t]); return t; }
    /* every copy made of it before it is here (t.clone()) is filled with it; the same file asked for twice = one picture on the chip (one Source) */
    const all = [], dress = q => { q.clone = function () { const c = dress(new THREE.CompressedTexture([]).copy(this)); if (!all.done) all.push(c); else if (this.version) c.needsUpdate = true; return c; }; return q; };
    const t = dress(new THREE.CompressedTexture([])); all.push(t); t.image = null; t.minFilter = E.m ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.flipY = true; t.userData.sheet = k;   /* (flipY: what TextureLoader gives; a caller that wants false says so right after) */
    const plain = why => { SMS.fail++; SMS.who.push([k, String(why).slice(0, 90)]); L2.call(self, url, p => { t.source.data = p.image; all.done = 1; for (const q of all) { q.isCompressedTexture = false; q.format = p.format; q.type = p.type; q.generateMipmaps = p.generateMipmaps; q.mipmaps = []; q.needsUpdate = true; } if (onLoad) onLoad(t); }, onProg, onErr); };
    /* a turn later: the transcoder is made in 07_player, and the caller has set its flipY by then */
    self.manager.itemStart(k); const go = n => { let K = null; try { K = ktx2L; } catch (e) {} if (!K) { if (n > 400) { self.manager.itemEnd(k); return plain('no transcoder'); } return void setTimeout(go, 25, n + 1); }
      if (t.flipY !== !!E.y) { self.manager.itemEnd(k); return plain('flipY ' + t.flipY); }
      const P = SMS.got.get(k) || new Promise((ok, no) => K.load('./images/low/' + E.f + '?v=' + BUILD, ok, undefined, no)); SMS.got.set(k, P);
      P.then(c => { self.manager.itemEnd(k); if (!c.$src) { c.$src = t.source; t.source.data = { width: c.image.width, height: c.image.height }; } all.done = 1;
        for (const q of all) { if (c.$ktl) ktlUser(q, c.$ktl); q.source = c.$src; q.format = c.format; q.type = c.type; q.mipmaps = c.mipmaps; q.generateMipmaps = false; if (c.mipmaps.length < 2) q.minFilter = THREE.LinearFilter; q.needsUpdate = true; } SMS.n++; }, e => { self.manager.itemEnd(k); SMS.got.delete(k); plain(e && e.message || e); return 1; }).then(bad => { if (!bad && onLoad) onLoad(t); }); };
    setTimeout(go, 0, 0); return t; }; }
setTimeout(() => { if (window.JAX) window.JAX.smallsheets = SMS; if (typeof perfRow !== 'function') return; const b = document.createElement('button'); let want = SMS.on; const l = () => b.textContent = 'SMALL SHEETS (LOW): ' + (want ? 'ON (' + SMS.n + ' pictures + ' + SMS.glb + ' models compressed' + (SMS.fail ? ', ' + SMS.fail + ' plain' : '') + ')' : 'OFF') + ' -- next load'; l(); setInterval(() => { if (b.isConnected && b.offsetParent) l(); }, 2000);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); want = !want; try { localStorage.setItem('jax.smallsheets', want ? '1' : '0'); } catch (er) {} l(); }); perfRow('PERFORMANCE', b); }, 0);
