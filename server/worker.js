// CYANIDE ONLINE RELAY -- a Cloudflare Worker + Durable Objects (MULTIPLAYER.md option B; his yes, Dec 1 2026).
// It speaks the SAME JSON as his ROBITS relay, so the game only swaps its URL:
//   client -> { type: 'join', room, name, char }      server -> { type: 'room_state', yourId, playerCount, room }
//   client -> any other JSON                          server -> the same JSON + { id: sender } to everyone else in the room
//   (someone leaves)                                  server -> { type: 'player_left', id }
// ROUTES
//   GET  /r/<ROOM>   (WebSocket upgrade)  one ROOM Durable Object per room name, WebSocket HIBERNATION (an idle room costs nothing)
//   POST /mm/announce {code, mode, hum, bots, n, free, round, inp, mi}   a match host's heartbeat (every ~3 s) into the MATCH LIST
//   POST /mm/claim    {mode, inp, mi}   QUICK MATCH: the fullest live match of that mode with a free slot; the slot is HELD for the caller (CLAIM_MS)
//     MATCH BY INPUT (Dec 19): inp = touch / pad / kbm (a room's = its strictest human's), mi = that side has the switch ON. When the caller OR the room
//     has mi, only the same inp matches. The answer carries inpOk: 1 (so a game can tell this relay knows inputs).
//   POST /mm/end      {code}   a host leaving its match
//   GET  /mm/list?mode=2v2     the live matches (for a browser later)
//   GET  /                     'cyanide relay ok' (the game's wake touch; Workers never sleep, so it is instant)
// LIMITS: a message <= MAX_BYTES, <= RATE messages a second per socket (a burst of BURST), <= MAX_PLAYERS a room,
// a socket silent IDLE_MS is closed (an alarm sweeps), room / code names are short and plain.
const MAX_BYTES = 24000, RATE = 60, BURST = 120, MAX_PLAYERS = 12, IDLE_MS = 90000, FRESH_MS = 10000, CLAIM_MS = 15000;
const INPUTS = ['touch', 'pad', 'kbm'], inpOf = v => INPUTS.includes(String(v)) ? String(v) : '';
const ROOM_RE = /^[A-Z0-9-]{3,24}$/, MODES = ['ffa4', '1v1', '2v2', '3v3', 'zombies', 'coop', 'race', 'mother', 'battle', 'pit'];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname.startsWith('/r/')) {
      const room = decodeURIComponent(url.pathname.slice(3)).toUpperCase();
      if (!ROOM_RE.test(room)) return new Response('bad room', { status: 400 });
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
    }
    if (url.pathname.startsWith('/mm/')) return env.MATCHES.get(env.MATCHES.idFromName('lobby')).fetch(req);
    return new Response('cyanide relay ok', { headers: CORS });
  },
};

// ---- ONE ROOM: relays JSON between the sockets in it
export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.rate = new Map(); }
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX_PLAYERS) return new Response('room full', { status: 403 });
    const [client, server] = Object.values(new WebSocketPair());
    const id = 'c' + crypto.randomUUID().slice(0, 8);
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ id, joined: false, seen: Date.now() });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
    return new Response(null, { status: 101, webSocket: client });
  }
  others(ws) { return this.ctx.getWebSockets().filter(w => w !== ws); }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_BYTES) { ws.close(1009, 'too big'); return; }
    // the per-socket rate (a token bucket; it resets if the room hibernates, which only happens when nobody is talking)
    const now = Date.now(), r = this.rate.get(ws) || { t: now, b: BURST }; r.b = Math.min(BURST, r.b + (now - r.t) / 1000 * RATE); r.t = now;
    if (r.b < 1) { this.rate.set(ws, r); return; } r.b -= 1; this.rate.set(ws, r);
    let m; try { m = JSON.parse(msg); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    const a = ws.deserializeAttachment() || {}; a.seen = now;
    if (m.type === 'join') { a.joined = true; a.name = String(m.name || '').slice(0, 24); ws.serializeAttachment(a);
      this.send(ws, { type: 'room_state', yourId: a.id, playerCount: this.ctx.getWebSockets().length, room: String(m.room || '').slice(0, 24) }); return; }
    if (now - (a.saved || 0) > 20000) { a.saved = now; ws.serializeAttachment(a); }     /* the idle clock, written now and then (not every packet) */
    if (!a.joined) return;
    m.id = a.id; const out = JSON.stringify(m);
    for (const w of this.others(ws)) { const b = w.deserializeAttachment(); if (b && b.joined) this.send(w, out); } }
  async webSocketClose(ws) { this.left(ws); }
  async webSocketError(ws) { this.left(ws); }
  left(ws) { const a = ws.deserializeAttachment() || {}; this.rate.delete(ws); try { ws.close(1000, 'bye'); } catch (e) {}
    for (const w of this.others(ws)) this.send(w, { type: 'player_left', id: a.id }); }
  async alarm() { const now = Date.now(), all = this.ctx.getWebSockets();
    for (const w of all) { const a = w.deserializeAttachment() || {}; const last = Math.max(a.seen || 0, this.rate.get(w) ? this.rate.get(w).t : 0); if (now - last > IDLE_MS) { try { w.close(1000, 'idle'); } catch (e) {} this.left(w); } }
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(now + IDLE_MS); }
}

// ---- THE MATCH LIST (one instance, 'lobby'): live public matches + QUICK MATCH slot claims. In memory: hosts re-announce every few seconds,
// so a restart forgets nothing for long.
export class Matches {
  constructor(ctx, env) { this.ctx = ctx; this.list = new Map(); }
  sweep() { const now = Date.now(); for (const [k, M] of this.list) { if (now - M.t > FRESH_MS) this.list.delete(k); else M.holds = M.holds.filter(h => now - h < CLAIM_MS); } }
  async fetch(req) {
    const url = new URL(req.url), p = url.pathname; this.sweep();
    let b = {}; if (req.method === 'POST') { const t = await req.text(); if (t.length > 2000) return json({ err: 'too big' }, 413); try { b = JSON.parse(t) || {}; } catch (e) { return json({ err: 'bad json' }, 400); } }
    const mode = String(b.mode || url.searchParams.get('mode') || '').toLowerCase();
    if (p === '/mm/announce') { const code = String(b.code || '').toUpperCase(); if (!ROOM_RE.test(code) || !MODES.includes(mode)) return json({ err: 'bad' }, 400);
      const old = this.list.get(code); const n = Math.min(12, b.n | 0), hum = Math.min(12, b.hum | 0);
      this.list.set(code, { code, mode, n, hum, bots: Math.min(12, b.bots | 0), free: Math.max(0, Math.min(12, b.free | 0)), round: b.round | 0, inp: inpOf(b.inp), mi: b.mi ? 1 : 0, t: Date.now(), holds: old ? old.holds : [], cf: String(req.headers.get('CF-IPCountry') || '') });
      return json({ ok: 1 }); }
    if (p === '/mm/end') { this.list.delete(String(b.code || '').toUpperCase()); return json({ ok: 1 }); }
    if (p === '/mm/claim') { if (!MODES.includes(mode)) return json({ err: 'bad mode' }, 400); let best = null; const inp = inpOf(b.inp), mi = b.mi ? 1 : 0;
      for (const M of this.list.values()) if (M.mode === mode && M.free - M.holds.length > 0 && (!(mi || M.mi) || (inp && M.inp === inp)) && (!best || M.hum > best.hum)) best = M;
      if (!best) return json({ code: null, inpOk: 1 }); best.holds.push(Date.now()); return json({ code: best.code, hum: best.hum, bots: best.bots, n: best.n, inp: best.inp, inpOk: 1 }); }
    if (p === '/mm/list') return json({ matches: [...this.list.values()].filter(M => !mode || M.mode === mode).map(({ holds, ...M }) => ({ ...M, held: holds.length })) });
    return json({ err: 'no route' }, 404);
  }
}
