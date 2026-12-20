// /api/admin/comp  (owner-only) body {email, comp:true|false} -> grant/revoke free access for any user.
import { json, originOk, currentUser, users, userKey, normEmail, ownerEmails } from '../../_lib/core.js';
export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  const me = await currentUser(env, req);
  if (!me || !ownerEmails(env).includes(normEmail(me.email))) return json(403, { error: 'owner only' });
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const k = await userKey(b.email); const u = await users(env).get(k);
  if (!u) return json(404, { error: 'no such user' });
  u.comp = !!b.comp; await users(env).setJSON(k, u);
  return json(200, { ok: true, email: u.email, comp: u.comp });
}
