// cyanide-game.pages.dev -> the game's files in R2. `node tools/cfdeploy.mjs` on main uploads origin/main to the R2 bucket `cyanide-site`,
// and this function serves every request from it, so this branch never needs a rebuild.
// (Dec 5 2026) reads the bucket through its R2 BINDING (env.BUCKET), not the public r2.dev URL: r2.dev is rate-limited by Cloudflare
// and started answering 429 (the game stuck on the loading screen). Falls back to r2.dev only if the binding is missing.
const ORIGIN = 'https://pub-9582693077174c449e85840dbbdc6d85.r2.dev';
const PASS = ['range', 'if-none-match', 'if-modified-since', 'accept-encoding'];
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json', css: 'text/css',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8', ktx2: 'image/ktx2', hdr: 'application/octet-stream' };
export async function onRequest({ request, env }) {
  const u = new URL(request.url);
  let p = u.pathname; if (p === '' || p.endsWith('/')) p += 'index.html';
  if (!env.BUCKET) { const h = new Headers(); for (const k of PASS) { const v = request.headers.get(k); if (v) h.set(k, v); }
    const r = await fetch(ORIGIN + p + u.search, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers: h }); const out = new Response(r.body, r); out.headers.delete('content-disposition'); return out; }
  const key = decodeURIComponent(p.slice(1));
  const obj = await env.BUCKET.get(key, { onlyIf: request.headers });
  if (obj === null) return new Response('not found', { status: 404 });
  const h = new Headers(); obj.writeHttpMetadata(h); h.set('etag', obj.httpEtag); h.delete('content-disposition');
  const ext = key.split('.').pop().toLowerCase(); if (TYPES[ext]) h.set('content-type', TYPES[ext]);
  const noStore = key === 'index.html' || key === 'version.json'; h.set('cache-control', noStore ? 'no-cache' : (u.search ? 'public, max-age=31536000, immutable' : 'public, max-age=300'));
  h.set('accept-ranges', 'bytes');
  if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers: h });
  // cfdeploy stores code + models GZIPPED with Content-Encoding: gzip. encodeBody 'manual' = the bytes are already encoded: without it the
  // runtime gzips them AGAIN and the browser gets gzip bytes (GLTFLoader: 'JSON Parse error: Unrecognized token'). No ranges (encoded bodies).
  h.delete('accept-ranges');
  return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers: h, encodeBody: 'manual' });
}
