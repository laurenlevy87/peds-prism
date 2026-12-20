// Owner-only. GET /api/feedback-admin -> all responses. DELETE /api/feedback-admin?id=... -> delete one.
// Auth: header "x-admin-key" must equal secret FEEDBACK_ADMIN_KEY.
import { json, sha } from '../_lib/core.js';
import { fbStore } from '../_lib/feedback.js';
const keyOk = async (req, env) => {
  const want = env.FEEDBACK_ADMIN_KEY || '', got = req.headers.get('x-admin-key') || '';
  if (want.length < 24 || !got) return false;
  return (await sha(want)) === (await sha(got));
};
export async function onRequest({ request: req, env }) {
  if (!(await keyOk(req, env))) return json(401, { error: 'unauthorized' });
  const s = fbStore(env);
  if (req.method === 'GET') {
    const out = []; for (const k of await s.list()) { const r = await s.get(k); if (r) out.push(r); }
    out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
    return json(200, { count: out.length, responses: out });
  }
  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') || '';
    if (!/^\d{14}-[0-9a-f]{8}$/.test(id)) return json(400, { error: 'bad id' });
    await s.delete(id); return json(200, { ok: true, deleted: id });
  }
  return json(405, { error: 'GET or DELETE' });
}
