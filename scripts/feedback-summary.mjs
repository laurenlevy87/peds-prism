#!/usr/bin/env node
// Peds Prism survey results.   Run from /workspace/peds-prism:
//   node scripts/feedback-summary.mjs            counts per option + every free-text answer
//   node scripts/feedback-summary.mjs --json     raw responses as JSON
//   node scripts/feedback-summary.mjs --csv      raw responses as CSV
//   node scripts/feedback-summary.mjs --delete <id>   delete one response (ids are shown in the summary)
// Needs the admin key: it is read from env FEEDBACK_ADMIN_KEY, or fetched with `netlify env:get FEEDBACK_ADMIN_KEY`
// (the Netlify CLI must be logged in). The key is never printed. Set BASE=http://localhost:8888 to test locally.
import { execFileSync } from 'node:child_process';

const BASE = (process.env.BASE || 'https://peds-prism.netlify.app').replace(/\/$/, '');
let key = process.env.FEEDBACK_ADMIN_KEY || '';
if (!key) { try { key = execFileSync('netlify', ['env:get', 'FEEDBACK_ADMIN_KEY'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {} }
if (!key) { console.error('No admin key. Set FEEDBACK_ADMIN_KEY or log in to the Netlify CLI (netlify login) in this project folder.'); process.exit(1); }
const hdr = { 'x-admin-key': key };
const args = process.argv.slice(2);

if (args[0] === '--delete') {
  const r = await fetch(`${BASE}/api/feedback-admin?id=${encodeURIComponent(args[1] || '')}`, { method: 'DELETE', headers: hdr });
  console.log(r.status, JSON.stringify(await r.json())); process.exit(r.ok ? 0 : 1);
}
const r = await fetch(`${BASE}/api/feedback-admin`, { headers: hdr });
if (!r.ok) { console.error('Request failed:', r.status, await r.text()); process.exit(1); }
const { responses: R } = await r.json();

if (args[0] === '--json') { console.log(JSON.stringify(R, null, 2)); process.exit(0); }
if (args[0] === '--csv') {
  const cols = ['id', 'at', 'who', 'exam', 'uses', 'usesOther', 'pay', 'payOther', 'feats', 'featsOther', 'missing', 'email'];
  const q = v => '"' + String(Array.isArray(v) ? v.join('; ') : v ?? '').replace(/"/g, '""') + '"';
  console.log(cols.join(',')); R.forEach(x => console.log(cols.map(c => q(x[c])).join(','))); process.exit(0);
}

const count = (label, pick, multi) => {
  const m = new Map(); let answered = 0;
  for (const x of R) { const v = pick(x); const a = multi ? v : (v ? [v] : []); if (a.length) answered++; a.forEach(o => m.set(o, (m.get(o) || 0) + 1)); }
  console.log(`\n${label}  (${answered} of ${R.length} answered)`);
  [...m.entries()].sort((a, b) => b[1] - a[1]).forEach(([o, n]) => console.log(`  ${String(n).padStart(3)}  ${'#'.repeat(Math.min(n, 30))} ${o}`));
};
console.log(`Peds Prism survey: ${R.length} response${R.length === 1 ? '' : 's'}` + (R.length ? `  (${R[0].at.slice(0, 10)} to ${R[R.length - 1].at.slice(0, 10)})` : ''));
count('Who they are', x => x.who); count('Which exam', x => x.exam);
count('What they use now', x => x.uses, true); count('What they would pay for', x => x.pay);
count('Features that matter most', x => x.feats, true);
const texts = (label, pick) => { const t = R.map(x => [x, pick(x)]).filter(([, v]) => v); if (!t.length) return; console.log(`\n${label}`); t.forEach(([x, v]) => console.log(`  - [${x.id}] ${v.replace(/\n/g, ' / ')}`)); };
texts('Other: current resources', x => x.usesOther); texts('Other: what they would pay for', x => x.payOther); texts('Other: features', x => x.featsOther);
texts("What's missing (free text)", x => x.missing);
const em = R.filter(x => x.email); if (em.length) { console.log('\nFollow-up emails (opted in)'); em.forEach(x => console.log(`  - [${x.id}] ${x.email}`)); }
console.log('\nSurvey only: no payments, no patient information collected.');
