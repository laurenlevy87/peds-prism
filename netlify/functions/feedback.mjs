// POST /api/feedback  -> store one anonymous survey response. No account needed, no payment, no health info.
import crypto from 'node:crypto';
import { json, originOk } from '../lib/core.mjs';
import { fbStore, fbRate, sha, validate } from '../lib/feedback.mjs';

const PER_IP_PER_DAY = 5;
export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (!originOk(req)) return json(403, { error: 'origin not allowed' });
  const raw = await req.text(); if (raw.length > 12000) return json(413, { error: 'Response is too long.' });
  let b; try { b = JSON.parse(raw); } catch { return json(400, { error: 'bad json' }); }
  const v = validate(b); if (!v.ok) return json(400, { error: v.error });

  // Per-IP daily limit. Only a salted hash of the IP is kept, in a separate store, never with the response.
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const rk = 'r_' + sha('pp-fb|' + day + '|' + ip).slice(0, 40);
  const rs = fbRate(); const n = (await rs.get(rk, { type: 'json' })) || 0;
  if (n >= PER_IP_PER_DAY) return json(429, { error: 'Thanks, we have plenty from this device today. Try again tomorrow.' });
  await rs.setJSON(rk, n + 1, { metadata: { day } });

  const at = new Date().toISOString();
  const id = at.replace(/[-:.TZ]/g, '').slice(0, 14) + '-' + crypto.randomBytes(4).toString('hex');
  await fbStore().setJSON(id, Object.assign({ v: 1, id, at }, v.rec));
  return json(200, { ok: true });
};
export const config = { path: '/api/feedback' };
