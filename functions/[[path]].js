// cyanide.pages.dev -> the game's files in R2 (Dec 1 2026, copied from KORAJIN's cf-pages). The game itself is NOT on this branch:
// `node tools/cfdeploy.mjs` on main uploads origin/main to the R2 bucket `cyanide-site`, and this function serves every request from it,
// so this branch never needs a rebuild. (A proxy, not a direct Pages upload: the session proxy overwrites the Authorization header
// Pages' upload JWT needs.)
const ORIGIN = 'https://pub-9582693077174c449e85840dbbdc6d85.r2.dev';
const PASS = ['range', 'if-none-match', 'if-modified-since', 'accept-encoding'];
export async function onRequest({ request }) {
  const u = new URL(request.url);
  let p = u.pathname; if (p === '' || p.endsWith('/')) p += 'index.html';
  const h = new Headers(); for (const k of PASS) { const v = request.headers.get(k); if (v) h.set(k, v); }
  const r = await fetch(ORIGIN + p + u.search, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers: h });
  const out = new Response(r.body, r);
  out.headers.delete('content-disposition');
  return out;
}
