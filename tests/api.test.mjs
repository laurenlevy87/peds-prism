// End-to-end API test against `wrangler pages dev` (BASE, default http://localhost:8788).
// Run with the dev server started like:  wrangler pages dev dist --port 8788 --kv PRISM \
//   --binding ANTHROPIC_API_KEY=test --binding ANTHROPIC_BASE_URL=http://localhost:9999 --binding OWNER_EMAILS=owner@example.com
// A tiny mock of the Anthropic API is started on :9999 so no real key is used or spent.
import http from 'node:http'; import fs from 'node:fs'; import crypto from 'node:crypto';
const BASE = process.env.BASE || 'http://localhost:8788';
const adminKey = (fs.readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^FEEDBACK_ADMIN_KEY=(.*)$/m) || [])[1] || '';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const mock = http.createServer((q, r) => { let d = ''; q.on('data', c => d += c); q.on('end', () => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ content: [{ type: 'text', text: 'mock answer\n\nGo deeper: AAP.' }] })); }); }).listen(9999);
let cookie = '';
const call = async (method, path, body, o = {}) => {
  const h = { origin: BASE, ...(o.noOrigin ? { origin: 'https://evil.example' } : {}), ...(cookie && !o.anon ? { cookie } : {}), ...(o.headers || {}) };
  if (body !== undefined) h['content-type'] = 'application/json';
  const r = await fetch(BASE + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const sc = r.headers.get('set-cookie'); if (sc && !o.keep) cookie = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0];
  let j = null; try { j = await r.clone().json(); } catch {} return { s: r.status, j, r };
};
const email = `t${Date.now()}@example.com`, pw = 'correct horse battery';
let r = await call('GET', '/api/auth/me'); ok(r.s === 200 && r.j.user === null, 'me guest');
r = await call('GET', '/api/sync'); ok(r.s === 401, 'sync needs login');
r = await call('POST', '/api/auth/signup', { email, password: pw, name: 'T', agree: true }, { noOrigin: true }); ok(r.s === 403, 'bad origin 403');
r = await call('POST', '/api/auth/signup', { email, password: 'short', agree: true }); ok(r.s === 400, 'short pw 400');
r = await call('POST', '/api/auth/signup', { email, password: pw, name: 'T' }); ok(r.s === 400, 'terms 400');
r = await call('POST', '/api/auth/signup', { email, password: pw, name: 'T', agree: true }); ok(r.s === 200 && r.j.user.email === email && cookie.startsWith('pp_sess='), 'signup');
ok(/HttpOnly/i.test(r.r.headers.get('set-cookie')) && /SameSite=Lax/i.test(r.r.headers.get('set-cookie')), 'cookie flags');
r = await call('POST', '/api/auth/signup', { email, password: pw, agree: true }); ok(r.s === 409, 'dup signup 409');
r = await call('GET', '/api/auth/me'); ok(r.j.user && r.j.user.email === email, 'me logged in');
r = await call('GET', '/api/sync'); ok(r.s === 200 && r.j.at === 0, 'sync empty');
r = await call('PUT', '/api/sync', { ls: { 'prism.x': '1', 'bad key': 'z' }, sets: [{ id: 's1', t: 'a' }], meta: {} }); ok(r.s === 200 && r.j.ok !== false, 'sync put ' + r.s);
const at = r.j.at; r = await call('GET', '/api/sync'); ok(r.j.ls['prism.x'] === '1' && !r.j.ls['bad key'] && r.j.sets.length === 1, 'sync roundtrip');
r = await call('PUT', '/api/sync', { ls: {}, sets: [], ifAt: (at || 1) - 1 }); ok(r.s === 409, 'sync ifAt conflict 409');
r = await call('POST', '/api/auth/logout', {}); ok(r.s === 200 && !cookie, 'logout');
r = await call('POST', '/api/auth/login', { email, password: 'wrong password!' }); ok(r.s === 401, 'login wrong');
r = await call('POST', '/api/auth/login', { email, password: pw }); ok(r.s === 200 && cookie, 'login');
r = await call('POST', '/api/tutor', { question: 'What is kernicterus?', mode: 'plain' }); ok(r.s === 200 && /mock answer/.test(r.j.answer), 'tutor ' + r.s);
r = await call('POST', '/api/tutor', { question: 'hi', mode: 'chat', messages: [{ role: 'user', text: 'hi' }] }); ok([200, 400].includes(r.s), 'tutor chat ' + r.s);
r = await call('POST', '/api/tutor', { question: 'x' }, { noOrigin: true }); ok(r.s === 403, 'tutor origin');
r = await call('GET', '/api/tts'); ok(r.s === 200 || r.s === 405, 'tts GET ' + r.s);
r = await call('POST', '/api/feedback', { who: 'PGY-3', missing: 'more cards' }, { anon: true }); ok(r.s === 200 && r.j.ok, 'feedback post ' + r.s);
r = await call('POST', '/api/feedback', { missing: 'call me 555 123 4567' }, { anon: true }); ok(r.s === 400, 'feedback sensitive 400');
r = await call('GET', '/api/feedback-admin', undefined, { anon: true }); ok(r.s === 401, 'fb admin 401');
r = await call('GET', '/api/feedback-admin', undefined, { anon: true, headers: { 'x-admin-key': adminKey } }); ok(r.s === 200 && r.j.count >= 1, 'fb admin list');
const id = r.j.responses.at(-1).id; r = await call('DELETE', '/api/feedback-admin?id=' + id, undefined, { anon: true, headers: { 'x-admin-key': adminKey } }); ok(r.s === 200, 'fb delete');
r = await call('POST', '/api/admin/comp', { email, comp: true }); ok(r.s === 403, 'comp non-owner 403');
// owner comp flow
const oc = cookie; cookie = '';
await call('POST', '/api/auth/signup', { email: 'owner@example.com', password: pw, agree: true });
r = await call('POST', '/api/admin/comp', { email, comp: true }); ok(r.s === 200 && r.j.comp === true, 'comp owner ' + r.s);
cookie = oc; r = await call('GET', '/api/auth/me'); ok(r.j.user.comp === true, 'comp visible');
r = await call('POST', '/api/auth/delete', { password: 'nope nope nope' }); ok(r.s === 401, 'delete wrong pw');
r = await call('POST', '/api/auth/delete', { password: pw }); ok(r.s === 200, 'delete account');
r = await call('POST', '/api/auth/login', { email, password: pw }); ok(r.s === 401, 'login after delete 401');
r = await call('GET', '/api/auth/me'); ok(r.j.user === null, 'me after delete');
r = await fetch(BASE + '/'); ok(r.status === 200, 'static index'); r = await fetch(BASE + '/sw.js'); ok(r.status === 200 && /no-cache/.test(r.headers.get('cache-control') || ''), 'sw no-cache');
// legacy scrypt hash (Netlify format) is accepted by the port
const { checkPw, hashPw, needsRehash } = await import('../functions/_lib/core.js');
const salt = crypto.randomBytes(16), h = crypto.scryptSync('legacy pw 123', salt, 64, { N: 16384, r: 8, p: 1 });
const legacy = `scrypt$${salt.toString('hex')}$${h.toString('hex')}`;
ok(await checkPw('legacy pw 123', legacy) && !(await checkPw('nope', legacy)) && needsRehash(legacy), 'legacy scrypt verify');
const t0 = performance.now(); const nh = await hashPw('abc12345'); const dt = performance.now() - t0; ok(await checkPw('abc12345', nh) && !needsRehash(nh), 'pbkdf2 roundtrip');
console.log(`pbkdf2 hash node ms=${dt.toFixed(0)}`);
console.log(`${pass} passed, ${fail} failed`); mock.close(); process.exit(fail ? 1 : 0);
