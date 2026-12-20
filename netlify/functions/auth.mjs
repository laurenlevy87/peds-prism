// /api/auth/{signup,login,logout,me}
import { json, originOk, users, normEmail, validEmail, userKey, hashPw, checkPw, newSession, cookieFor, clearCookie, endSession, currentUser, entitlement, publicUser, limited, syncStore } from '../lib/core.mjs';
export default async (req, context) => {
  const action = new URL(req.url).pathname.split('/').pop();
  if (action === 'me') {
    const u = await currentUser(req);
    return json(200, { user: publicUser(u), ent: entitlement(u) });
  }
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (!originOk(req)) return json(403, { error: 'origin not allowed' });
  const ip = (context && context.ip) || 'anon';
  if (action === 'logout') { await endSession(req); return json(200, { ok: true }, { 'Set-Cookie': clearCookie() }); }
  if (action === 'delete') {
    // Permanently delete the signed-in account and its synced copy. Requires the current password.
    const du = await currentUser(req); if (!du) return json(401, { error: 'sign_in_required' });
    if (limited('del:' + du._key, 5, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
    let db; try { db = await req.json(); } catch { return json(400, { error: 'bad json' }); }
    if (!checkPw(String(db.password || ''), du.pw)) return json(401, { error: 'Wrong password.' });
    await syncStore().delete(du._key); await users().delete(du._key); await endSession(req);
    return json(200, { ok: true }, { 'Set-Cookie': clearCookie() });
  }
  if (limited('auth:' + ip, 20, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const email = normEmail(b.email), pw = String(b.password || '');
  if (!validEmail(email)) return json(400, { error: 'Enter a valid email.' });
  const uk = userKey(email), st = users();
  if (action === 'signup') {
    if (pw.length < 8 || pw.length > 200) return json(400, { error: 'Password must be at least 8 characters.' });
    if (!b.agree) return json(400, { error: 'Please accept the Terms and Privacy Policy.' });
    if (await st.get(uk)) return json(409, { error: 'An account with that email already exists. Log in instead.' });
    const u = { email, name: String(b.name || '').slice(0, 80), pw: hashPw(pw), created: Date.now(), comp: false, agreedAt: Date.now() };
    await st.setJSON(uk, u);
    const t = await newSession(uk);
    return json(200, { user: publicUser(u), ent: entitlement(u) }, { 'Set-Cookie': cookieFor(t, req) });
  }
  if (action === 'login') {
    if (limited('login:' + email, 10, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
    const u = await st.get(uk, { type: 'json' });
    if (!u || !checkPw(pw, u.pw)) return json(401, { error: 'Wrong email or password.' });
    const t = await newSession(uk);
    return json(200, { user: publicUser(u), ent: entitlement(u) }, { 'Set-Cookie': cookieFor(t, req) });
  }
  return json(404, { error: 'unknown action' });
};
export const config = { path: ['/api/auth/signup', '/api/auth/login', '/api/auth/logout', '/api/auth/me', '/api/auth/delete'] };
