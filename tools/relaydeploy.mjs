// Deploy the CYANIDE online relay (server/worker.js: a Worker + the Room / Matches Durable Objects) through the Cloudflare API --
// the same credential the session proxy injects for cfdeploy (no key here). Then turns its workers.dev route on and prints the URL.
// Settings mirror server/wrangler.toml. Usage: node tools/relaydeploy.mjs
import { execSync } from 'child_process';
import { writeFileSync, mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
const ACCT = '4e7cb4e14c712eaf3083f8de4bb671cc', NAME = 'cyanide-relay', API = `https://api.cloudflare.com/client/v4/accounts/${ACCT}`;
const sh = c => execSync(c, { encoding: 'utf8', maxBuffer: 1 << 26 });
const call = (method, path, extra = '') => { const out = sh(`curl -sS -X ${method} -H "Authorization: Bearer x" ${extra} "${API}${path}"`); try { return JSON.parse(out); } catch (e) { return { success: false, raw: out.slice(0, 400) }; } };
const dir = mkdtempSync(join(tmpdir(), 'relay-'));
// the migration only on the first upload (a script that already has the classes must not re-add them)
const have = call('GET', `/workers/scripts/${NAME}/settings`);
const meta = { main_module: 'worker.js', compatibility_date: '2024-11-01',
  bindings: [{ type: 'durable_object_namespace', name: 'ROOM', class_name: 'Room' }, { type: 'durable_object_namespace', name: 'MATCHES', class_name: 'Matches' }] };
if (!have.success) meta.migrations = { new_tag: 'v1', new_sqlite_classes: ['Room', 'Matches'] };
else if (have.result && have.result.migration_tag) meta.migrations = { old_tag: have.result.migration_tag, new_tag: have.result.migration_tag };
writeFileSync(join(dir, 'metadata.json'), JSON.stringify(meta));
writeFileSync(join(dir, 'worker.js'), readFileSync(new URL('../server/worker.js', import.meta.url)));
const up = call('PUT', `/workers/scripts/${NAME}`, `-F "metadata=@${join(dir, 'metadata.json')};type=application/json" -F "worker.js=@${join(dir, 'worker.js')};type=application/javascript+module"`);
if (!up.success) { console.log('relaydeploy: UPLOAD FAILED', JSON.stringify(up.errors || up.raw)); process.exit(1); }
console.log('relaydeploy: uploaded', NAME, 'etag', (up.result || {}).etag || '');
const sd = call('POST', `/workers/scripts/${NAME}/subdomain`, `-H "Content-Type: application/json" -d '{"enabled":true,"previews_enabled":false}'`);
console.log('relaydeploy: workers.dev route', sd.success ? 'on' : 'FAILED ' + JSON.stringify(sd.errors || sd.raw));
const sub = call('GET', `/workers/subdomain`);
console.log('relaydeploy: URL', sub.success && sub.result ? `https://${NAME}.${sub.result.subdomain}.workers.dev` : '(account subdomain not readable: ' + JSON.stringify(sub.errors || sub.raw) + ')');
