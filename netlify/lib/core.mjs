// Peds Prism core: users, sessions, access. Storage = Netlify Blobs (no third-party account).
// OWNER_EMAILS: comma-separated owner emails (placeholder until Lauren sets it; unset = no owner, so nobody can claim it by signing up as a placeholder address).
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const ALLOWED = [/^https:\/\/peds-prism\.netlify\.app$/, /^https:\/\/[a-z0-9-]+--peds-prism\.netlify\.app$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const store = n => getStore({ name: n, consistency: 'strong' });
export const users = () => store('pp-users');
export const sessions = () => store('pp-sessions');
export const syncStore = () => store('pp-sync');

export const ownerEmails = () => (process.env.OWNER_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

export const json = (s, b, extra) => new Response(JSON.stringify(b), { status: s, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, extra || {}) });
export const originOk = req => {
  let o = req.headers.get('origin') || '';
  if (!o) { try { o = new URL(req.headers.get('referer') || '').origin; } catch {} }
  return ALLOWED.some(r => r.test(o)) ? o : '';
};
export const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
export const normEmail = e => String(e || '').trim().toLowerCase();
export const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e) && e.length <= 254;
export const userKey = email => 'u_' + sha(normEmail(email)).slice(0, 40);

export function hashPw(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pw), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${h.toString('hex')}`;
}
export function checkPw(pw, stored) {
  try {
    const [, s, h] = String(stored).split('$');
    const a = crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), 64, { N: 16384, r: 8, p: 1 });
    const b = Buffer.from(h, 'hex'); return b.length === a.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}

const COOKIE = 'pp_sess';
const SESSION_DAYS = 30;
export function cookieFor(token, req) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
export async function newSession(uk) {
  const token = crypto.randomBytes(32).toString('base64url');
  await sessions().setJSON(sha(token), { uk, exp: Date.now() + SESSION_DAYS * 86400e3 });
  return token;
}
function readCookie(req) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)pp_sess=([A-Za-z0-9_-]{20,})/);
  return m ? m[1] : '';
}
export async function endSession(req) { const t = readCookie(req); if (t) await sessions().delete(sha(t)); }
export async function currentUser(req) {
  const t = readCookie(req); if (!t) return null;
  const s = await sessions().get(sha(t), { type: 'json' });
  if (!s || s.exp < Date.now()) return null;
  const u = await users().get(s.uk, { type: 'json' });
  return u ? Object.assign(u, { _key: s.uk }) : null;
}

// Free app: everyone has full access. Owner/comp are labels only.
export function entitlement(u) {
  if (!u) return { ok: true, reason: 'guest' };
  if (ownerEmails().includes(normEmail(u.email))) return { ok: true, reason: 'owner' };
  if (u.comp) return { ok: true, reason: 'comp' };
  return { ok: true, reason: 'member' };
}
export const publicUser = u => u && ({ email: u.email, name: u.name || '', created: u.created, comp: !!u.comp, owner: ownerEmails().includes(normEmail(u.email)) });

// Simple per-instance rate limiter.
const rl = new Map();
export function limited(k, max, ms) { const n = Date.now(); const a = (rl.get(k) || []).filter(t => n - t < ms); if (a.length >= max) return true; a.push(n); rl.set(k, a); return false; }
