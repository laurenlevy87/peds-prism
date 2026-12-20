// Owner-only. GET /api/feedback-admin -> all responses. DELETE /api/feedback-admin?id=... -> delete one.
// Auth: header "x-admin-key" must equal env FEEDBACK_ADMIN_KEY. Never put the key in the app or in git.
import crypto from 'node:crypto';
import { json } from '../lib/core.mjs';
import { fbStore, fbRate } from '../lib/feedback.mjs';

const keyOk = req => {
  const want = process.env.FEEDBACK_ADMIN_KEY || ''; const got = req.headers.get('x-admin-key') || '';
  if (want.length < 24 || !got) return false;
  const a = crypto.createHash('sha256').update(want).digest(), b = crypto.createHash('sha256').update(got).digest();
  return crypto.timingSafeEqual(a, b);
};
export default async (req) => {
  if (!keyOk(req)) return json(401, { error: 'unauthorized' });
  const s = fbStore();
  if (req.method === 'GET') {
    const { blobs } = await s.list(); const out = [];
    for (const b of blobs) { const r = await s.get(b.key, { type: 'json' }); if (r) out.push(r); }
    out.sort((x, y) => String(x.at).localeCompare(String(y.at)));
    return json(200, { count: out.length, responses: out });
  }
  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id') || '';
    if (!/^\d{14}-[0-9a-f]{8}$/.test(id)) return json(400, { error: 'bad id' });
    await s.delete(id); return json(200, { ok: true, deleted: id });
  }
  return json(405, { error: 'GET or DELETE' });
};
export const config = { path: '/api/feedback-admin' };
