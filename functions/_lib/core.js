// Peds Prism core for Cloudflare Pages Functions: storage adapter (Workers KV), users, sessions, passwords, origin checks.
// Storage: one KV namespace bound as env.PRISM with key prefixes (users:, sessions:, sync:, feedback:, fbrate:).
// Behaviour and response shapes match the Netlify version (netlify/lib/core.mjs).

// ---------- storage adapter (swap this one function to move to D1/R2/etc.) ----------
export function store(env, name) {
  const kv = env.PRISM;
  if (!kv) throw new Error('KV binding PRISM missing');
  const k = key => name + ':' + key;
  return {
    async get(key) { return kv.get(k(key), { type: 'json' }); },
    async has(key) { return (await kv.get(k(key), { type: 'text' })) != null; },
    async setJSON(key, val, opts) {
      const o = {}; if (opts && opts.ttl) o.expirationTtl = Math.max(60, Math.floor(opts.ttl));
      await kv.put(k(key), JSON.stringify(val), o);
    },
    async delete(key) { await kv.delete(k(key)); },
    async list() {
      const out = []; let cursor;
      for (;;) {
        const r = await kv.list({ prefix: k(''), cursor });
        for (const x of r.keys) out.push(x.name.slice(name.length + 1));
        if (r.list_complete) break; cursor = r.cursor;
      }
      return out;
    },
  };
}
export const users = env => store(env, 'users');
export const sessions = env => store(env, 'sessions');
export const syncStore = env => store(env, 'sync');

// ---------- helpers ----------
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = h => Uint8Array.from((String(h).match(/../g) || []).map(x => parseInt(x, 16)));
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
export const normEmail = e => String(e || '').trim().toLowerCase();
export const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e) && e.length <= 254;
export const userKey = async email => 'u_' + (await sha(normEmail(email))).slice(0, 40);
export const randomToken = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
export const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));

export const json = (s, b, extra) => new Response(JSON.stringify(b), { status: s, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, extra || {}) });
export const ip = req => req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'anon';

// ---------- origin check (CSRF guard) ----------
// Allowed: same origin as the request, this app's *.pages.dev addresses, localhost, the old Netlify address, and anything in env.ALLOWED_ORIGINS (comma list, e.g. a custom domain).
const PATTERNS = [/^https:\/\/([a-z0-9-]+\.)?peds-prism\.pages\.dev$/, /^https:\/\/peds-prism\.netlify\.app$/, /^https:\/\/[a-z0-9-]+--peds-prism\.netlify\.app$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
export const originOk = (req, env) => {
  let o = req.headers.get('origin') || '';
  if (!o) { try { o = new URL(req.headers.get('referer') || '').origin; } catch {} }
  if (!o) return '';
  const extra = String((env && env.ALLOWED_ORIGINS) || '').split(',').map(s => s.trim()).filter(Boolean);
  let self = ''; try { self = new URL(req.url).origin; } catch {}
  return (o === self || extra.includes(o) || PATTERNS.some(r => r.test(o))) ? o : '';
};
export const ownerEmails = env => String((env && env.OWNER_EMAILS) || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

// ---------- passwords: PBKDF2-SHA256 via WebCrypto ----------
// Stored as pbkdf2$<iterations>$<saltHex>$<hashHex>. Legacy Netlify hashes (scrypt$salt$hash) are verified best-effort and upgraded on login.
const ITER = 100000; // Workers WebCrypto maximum
async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256);
}
export async function hashPw(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${hex(salt)}$${hex(await pbkdf2(pw, salt, ITER))}`;
}
const eq = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };
export async function checkPw(pw, stored) {
  try {
    const p = String(stored).split('$');
    if (p[0] === 'pbkdf2') return eq(new Uint8Array(await pbkdf2(pw, unhex(p[2]), +p[1])), unhex(p[3]));
    if (p[0] === 'scrypt') { // legacy Netlify hash
      const nc = await import('node:crypto');
      const a = nc.scryptSync(String(pw), Buffer.from(p[1], 'hex'), 64, { N: 16384, r: 8, p: 1 });
      return eq(new Uint8Array(a), unhex(p[2]));
    }
  } catch {}
  return false;
}
export const needsRehash = stored => !String(stored).startsWith('pbkdf2$');

// ---------- sessions / cookies ----------
const COOKIE = 'pp_sess', SESSION_DAYS = 30;
export function cookieFor(token, req) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
export async function newSession(env, uk) {
  const token = randomToken(32);
  await sessions(env).setJSON(await sha(token), { uk, exp: Date.now() + SESSION_DAYS * 86400e3 }, { ttl: SESSION_DAYS * 86400 });
  return token;
}
function readCookie(req) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)pp_sess=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
export async function endSession(env, req) { const t = readCookie(req); if (t) await sessions(env).delete(await sha(t)); }
export async function currentUser(env, req) {
  const t = readCookie(req); if (!t) return null;
  const s = await sessions(env).get(await sha(t));
  if (!s || s.exp < Date.now()) return null;
  const u = await users(env).get(s.uk);
  return u ? Object.assign(u, { _key: s.uk }) : null;
}

// Free app: everyone has full access. Owner/comp are labels only.
export function entitlement(env, u) {
  if (!u) return { ok: true, reason: 'guest' };
  if (ownerEmails(env).includes(normEmail(u.email))) return { ok: true, reason: 'owner' };
  if (u.comp) return { ok: true, reason: 'comp' };
  return { ok: true, reason: 'member' };
}
// Private features: only accounts whose email is in env LEVY_EXPORT_EMAILS (comma list) get them.
export const levyEmails = env => String(env.LEVY_EXPORT_EMAILS || '').split(',').map(normEmail).filter(Boolean);
export const levyAllowed = (env, u) => !!(u && u.email && levyEmails(env).includes(normEmail(u.email)));
export const publicUser = (env, u) => u && Object.assign({ email: u.email, name: u.name || '', created: u.created, comp: !!u.comp, owner: ownerEmails(env).includes(normEmail(u.email)) }, levyAllowed(env, u) ? { features: { levyExport: true } } : {});

// Per-isolate rate limiter (same best-effort behaviour as the Netlify version).
const rl = new Map();
export function limited(k, max, ms) { const n = Date.now(); const a = (rl.get(k) || []).filter(t => n - t < ms); if (a.length >= max) return true; a.push(n); rl.set(k, a); if (rl.size > 5000) rl.clear(); return false; }
