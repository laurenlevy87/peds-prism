// Import a Netlify Blobs export (see MIGRATION.md) into the PRISM Workers KV namespace.
//   node scripts/import-data.mjs [--dir ../peds-prism-data-export] [--include-example] [--sessions] [--run --namespace-id <id> | --run --local]
// Default: writes a private bulk file (.wrangler/kv-import.json, chmod 600) and prints COUNTS ONLY, never contents.
// --run uploads it with `wrangler kv bulk put` (remote needs --namespace-id; --local writes to the `wrangler pages dev` store).
// Store mapping: pp-users->users:, pp-sync->sync:, pp-feedback->feedback:, pp-sessions->sessions: (only with --sessions).
// pp-feedback-rate is never imported (per-IP daily counters). *@example.com test accounts are skipped unless --include-example.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const a = process.argv.slice(2), has = f => a.includes(f), val = f => (a.indexOf(f) >= 0 ? a[a.indexOf(f) + 1] : '');
const dir = path.resolve(val('--dir') || '../peds-prism-data-export');
const maps = [['pp-users', 'users'], ['pp-sync', 'sync'], ['pp-feedback', 'feedback']]; if (has('--sessions')) maps.push(['pp-sessions', 'sessions']);
const skipUsers = new Set(); const out = []; const counts = {};
for (const [src, prefix] of maps) {
  const d = path.join(dir, src); if (!fs.existsSync(d)) continue; counts[prefix] = 0;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) {
    const key = f.slice(0, -5); const raw = fs.readFileSync(path.join(d, f), 'utf8'); let v; try { v = JSON.parse(raw); } catch { console.log('skip unparsable', src); continue; }
    if (prefix === 'users' && /@example\.com$/i.test(v.email || '') && !has('--include-example')) { skipUsers.add(key); continue; }
    if (prefix === 'sync' && skipUsers.has(key)) continue;
    if (prefix === 'sessions' && skipUsers.has(v.uk || v.u || '')) continue;
    const e = { key: `${prefix}:${key}`, value: JSON.stringify(v) };
    if (prefix === 'sessions' && v.exp) e.expiration = Math.floor(v.exp / 1000); // only if the session record carries an expiry
    out.push(e); counts[prefix]++;
  }
}
// users are processed first so skipped example accounts also drop their sync snapshot (order of maps guarantees this)
fs.mkdirSync('.wrangler', { recursive: true }); const file = '.wrangler/kv-import.json';
fs.writeFileSync(file, JSON.stringify(out), { mode: 0o600 }); fs.chmodSync(file, 0o600);
console.log('prepared', out.length, 'entries', JSON.stringify(counts), 'skipped example users:', skipUsers.size, '->', file);
if (has('--run')) {
  const args = ['wrangler', 'kv', 'bulk', 'put', file]; if (has('--local')) args.push('--binding', 'PRISM', '--local'); else args.push('--namespace-id', val('--namespace-id'), '--remote');
  const r = spawnSync('npx', args, { stdio: 'inherit' }); process.exit(r.status || 0);
}
