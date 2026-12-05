// ---------------------------------------------------------------- ACCOUNTS (COSMETICS step 5, build 967, docs/COSMETICS.md + docs/SUPABASE.md; the tables: supabase/schema.sql).
// GUEST FIRST: the game never waits on this. A few seconds after load, in the background, she signs in to Colin's Supabase project as an ANONYMOUS guest
// (auth /signup, no email); the session (access + refresh token) is kept in localStorage 'jax.sb.sess' and refreshed before it runs out, so the same
// guest comes back every launch. Then: her PROFILE (name, scrap), her INVENTORY (what she owns) and her LOADOUT (one row per slot) are read.
// LOCAL IS THE TRUTH ON SCREEN: the game always draws the local loadout ('jax.cos', 03e) -- offline, slow, or signed out it just keeps working.
//   * SYNC: every ACCT.every s, if the local loadout changed since the last push, its slots go up (an upsert of loadout rows). The server only takes
//     a STOCK item or one she OWNS (row-level security, schema.sql); a slot holding something she doesn't own on the server yet (everything is
//     unlocked locally until crates, step 7) stays local and is not sent. On sign-in, a server loadout NEWER than the local one (another device,
//     step 6) is pulled down first ('jax.cos.t' = when the local loadout last changed).
//   * Any failure (no network, a timeout, the project asleep) = status OFFLINE, retried later. Nothing here can block a frame or a menu.
// Only the PUBLIC project URL + publishable key are in the client (both public by design). NO secret key, ever.
// Off under automation (navigator.webdriver) and with ?noacct (no junk guests from test runs). Perf panel ONLINE: ACCOUNT status + SYNC NOW.
// Debug: window.JAX.acct (ACCT, sync(), signOut()).
const ACCT = { url: 'https://tarsgyqrwssqkiwobapb.supabase.co', key: 'sb_publishable_YSEeqQhRV7cL95KC6BiwNA_lXARCbf5', skey: 'jax.sb.sess',
  st: 'off', sess: null, uid: null, profile: null, owned: new Set(), server: {}, pushed: null, every: 6, retry: 60, timeout: 8000, lastErr: '', busy: false, lbl: null };
try { ACCT.sess = JSON.parse(localStorage.getItem(ACCT.skey) || 'null'); } catch (e) {}
ACCT.on = !navigator.webdriver && !/[?&]noacct\b/.test(location.search);
function acctSet(st, err) { ACCT.st = st; if (err !== undefined) ACCT.lastErr = String(err || '').slice(0, 80); if (ACCT.lbl) ACCT.lbl(); }
async function acctFetch(path, o = {}) { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ACCT.timeout);
  const h = Object.assign({ apikey: ACCT.key, 'Content-Type': 'application/json' }, o.headers || {}); if (ACCT.sess && ACCT.sess.access_token && !o.noAuth) h.Authorization = 'Bearer ' + ACCT.sess.access_token;
  try { const r = await fetch(ACCT.url + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined, signal: ac.signal });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) { const e = new Error((j && (j.msg || j.message || j.error_description || j.error)) || ('HTTP ' + r.status)); e.status = r.status; throw e; } return j; }
  finally { clearTimeout(tm); } }
function acctKeep(s) { if (!s || !s.access_token) return; ACCT.sess = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || (Math.floor(Date.now() / 1000) + (s.expires_in || 3600)), uid: (s.user && s.user.id) || (ACCT.sess && ACCT.sess.uid) };
  ACCT.uid = ACCT.sess.uid; try { localStorage.setItem(ACCT.skey, JSON.stringify(ACCT.sess)); } catch (e) {} }
async function acctSignIn() { /* the saved guest (refreshed when due), else a NEW anonymous guest */
  const S = ACCT.sess, now = Math.floor(Date.now() / 1000);
  if (S && S.refresh_token) { if (S.expires_at - now > 120 && S.uid) { ACCT.uid = S.uid; return; }
    try { acctKeep(await acctFetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: S.refresh_token }, noAuth: true })); return; }
    catch (e) { if (e.status !== 400 && e.status !== 401 && e.status !== 403) throw e; /* a dead refresh token: start a new guest below */ } }
  ACCT.sess = null; acctKeep(await acctFetch('/auth/v1/signup', { method: 'POST', body: { data: {} }, noAuth: true })); if (!ACCT.sess) throw new Error('no session'); }
async function acctPull() { const u = encodeURIComponent(ACCT.uid);
  const [pr, inv, lo] = await Promise.all([acctFetch('/rest/v1/profiles?select=name,scrap&id=eq.' + u), acctFetch('/rest/v1/inventory?select=item_id&user_id=eq.' + u), acctFetch('/rest/v1/loadout?select=slot,item_id,updated_at&user_id=eq.' + u)]);
  ACCT.profile = pr && pr[0] || null; ACCT.owned = new Set((inv || []).map(r => r.item_id)); ACCT.server = {}; let newest = 0;
  for (const r of lo || []) { ACCT.server[r.slot] = r.item_id; newest = Math.max(newest, Date.parse(r.updated_at) || 0); }
  let localT = 0; try { localT = +localStorage.getItem('jax.cos.t') || 0; } catch (e) {}
  if (newest > localT && Object.keys(ACCT.server).length) { /* the server's loadout is newer (another device): it wins, slot by slot */
    let any = false; for (const s in ACCT.server) { const it = cosItem(ACCT.server[s]); if (it && it.slot === s && COS.eq[s] !== it.id) { COS.eq[s] = it.id; cosApply(s); any = true; } }
    if (any) { try { localStorage.setItem(COS.key, JSON.stringify(COS.eq)); localStorage.setItem('jax.cos.t', String(newest)); } catch (e) {} } }
  ACCT.pushed = null; }
function acctCanSend(id) { const it = cosItem(id); return !!it && (it.rarity === 'stock' || ACCT.owned.has(id)); }
function acctSaved() { try { return JSON.parse(localStorage.getItem(COS.key) || '{}'); } catch (e) { return {}; } } /* the SAVED loadout (the locker's live preview is not saved, so it is not sent) */
async function acctPush() { const eq = acctSaved(), rows = [];
  for (const s of [...COS.slots, ...COS.accSlots]) { const id = eq[s] || (cosItem(s + '_stock') ? s + '_stock' : s + '_none'); /* never the locker's unsaved preview */ if (id && acctCanSend(id) && ACCT.server[s] !== id) rows.push({ user_id: ACCT.uid, slot: s, item_id: id }); }
  const sig = JSON.stringify(eq); if (!rows.length) { ACCT.pushed = sig; return; }
  await acctFetch('/rest/v1/loadout?on_conflict=user_id,slot', { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  for (const r of rows) ACCT.server[r.slot] = r.item_id; ACCT.pushed = sig; }
async function acctSync(force) { if (!ACCT.on || ACCT.busy) return; ACCT.busy = true;
  try { if (ACCT.st !== 'in' || force) { acctSet('signing in'); await acctSignIn(); await acctPull(); }
    else { const now = Math.floor(Date.now() / 1000); if (ACCT.sess && ACCT.sess.expires_at - now < 120) await acctSignIn(); }
    const sig = JSON.stringify(acctSaved()); if (sig !== ACCT.pushed) await acctPush(); acctSet('in', ''); }
  catch (e) { acctSet('offline', e && (e.name === 'AbortError' ? 'timeout' : e.message)); ACCT.nextTry = Date.now() + ACCT.retry * 1000; }
  finally { ACCT.busy = false; } }
// the local loadout's change time (03e cosEquip / 08b lkEquip write 'jax.cos'): watched here, so neither needs to know about accounts
setInterval(() => { if (!ACCT.on) return; let s = ''; try { s = localStorage.getItem(COS.key) || ''; } catch (e) {} if (ACCT.seen !== undefined && s !== ACCT.seen) { try { localStorage.setItem('jax.cos.t', String(Date.now())); } catch (e) {} } ACCT.seen = s;
  if (document.hidden) return; if (ACCT.st === 'offline' && Date.now() < (ACCT.nextTry || 0)) return; acctSync(false); }, ACCT.every * 1000);
setTimeout(() => { if (ACCT.on) acctSync(true); }, 3500); /* after the boot: never in the way of the first frames */
function acctSignOut() { ACCT.sess = null; ACCT.uid = null; ACCT.profile = null; ACCT.owned = new Set(); ACCT.server = {}; ACCT.pushed = null; try { localStorage.removeItem(ACCT.skey); } catch (e) {} acctSet('off'); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:5px';
  row.innerHTML = '<span style="flex:1;font-size:10px"></span><button style="padding:3px 9px">SYNC NOW</button>'; const t = row.querySelector('span');
  ACCT.lbl = () => { t.textContent = 'ACCOUNT: ' + (!ACCT.on ? 'OFF (test run)' : ACCT.st === 'in' ? 'GUEST ' + ((ACCT.profile && ACCT.profile.name) || (ACCT.uid || '').slice(0, 6)) + ' · synced' : ACCT.st.toUpperCase() + (ACCT.lastErr ? ' (' + ACCT.lastErr + ')' : '')); }; ACCT.lbl();
  row.querySelector('button').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ACCT.on = true; acctSync(true); });
  perfRow('ONLINE', row); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.acct = { ACCT, sync: () => acctSync(true), signOut: acctSignOut }; }, 0);
