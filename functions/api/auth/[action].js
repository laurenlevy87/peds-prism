// /api/auth/{signup,login,logout,me,delete}
import { json, originOk, users, normEmail, validEmail, userKey, hashPw, checkPw, needsRehash, newSession, cookieFor, clearCookie, endSession, currentUser, entitlement, publicUser, limited, syncStore, ip } from '../../_lib/core.js';
export async function onRequest({ request: req, env, params }) {
  const action = String(params.action || '');
  if (action === 'me') {
    const u = await currentUser(env, req);
    return json(200, { user: publicUser(env, u), ent: entitlement(env, u) });
  }
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  if (action === 'logout') { await endSession(env, req); return json(200, { ok: true }, { 'Set-Cookie': clearCookie() }); }
  if (action === 'delete') {
    // Permanently delete the signed-in account and its synced copy. Requires the current password.
    const du = await currentUser(env, req); if (!du) return json(401, { error: 'sign_in_required' });
    if (limited('del:' + du._key, 5, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
    let db; try { db = await req.json(); } catch { return json(400, { error: 'bad json' }); }
    if (!(await checkPw(String(db.password || ''), du.pw))) return json(401, { error: 'Wrong password.' });
    await syncStore(env).delete(du._key); await users(env).delete(du._key); await endSession(env, req);
    return json(200, { ok: true }, { 'Set-Cookie': clearCookie() });
  }
  if (!['signup', 'login'].includes(action)) return json(404, { error: 'unknown action' });
  if (limited('auth:' + ip(req), 20, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const email = normEmail(b.email), pw = String(b.password || '');
  if (!validEmail(email)) return json(400, { error: 'Enter a valid email.' });
  const uk = await userKey(email), st = users(env);
  if (action === 'signup') {
    if (pw.length < 8 || pw.length > 200) return json(400, { error: 'Password must be at least 8 characters.' });
    if (!b.agree) return json(400, { error: 'Please accept the Terms and Privacy Policy.' });
    if (await st.has(uk)) return json(409, { error: 'An account with that email already exists. Log in instead.' });
    const u = { email, name: String(b.name || '').slice(0, 80), pw: await hashPw(pw), created: Date.now(), comp: false, agreedAt: Date.now() };
    await st.setJSON(uk, u);
    const t = await newSession(env, uk);
    return json(200, { user: publicUser(env, u), ent: entitlement(env, u) }, { 'Set-Cookie': cookieFor(t, req) });
  }
  // login
  if (limited('login:' + email, 10, 600000)) return json(429, { error: 'Too many attempts. Try again in a few minutes.' });
  const u = await st.get(uk);
  if (!u || !(await checkPw(pw, u.pw))) return json(401, { error: 'Wrong email or password.' });
  if (needsRehash(u.pw)) { u.pw = await hashPw(pw); await st.setJSON(uk, u); } // upgrade legacy hash
  const t = await newSession(env, uk);
  return json(200, { user: publicUser(env, u), ent: entitlement(env, u) }, { 'Set-Cookie': cookieFor(t, req) });
}
