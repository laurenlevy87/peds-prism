// /api/sync  GET -> this user's saved snapshot; PUT -> replace it. Per-user server storage for progress + Studio library.
import { json, originOk, currentUser, syncStore, limited, levyAllowed } from '../_lib/core.js';
const MAX = 6 * 1024 * 1024;
export async function onRequest({ request: req, env, waitUntil }) {
  const u = await currentUser(env, req); if (!u) return json(401, { error: 'sign_in_required' });
  if (req.method === 'GET') return json(200, (await syncStore(env).get(u._key)) || { ls: {}, meta: {}, sets: [], at: 0 });
  if (req.method !== 'PUT') return json(405, { error: 'GET or PUT' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  if (limited('sync:' + u._key, 120, 600000)) return json(429, { error: 'slow down' });
  const raw = await req.text(); if (raw.length > MAX) return json(413, { error: 'library too large to sync (6 MB max)' });
  let b; try { b = JSON.parse(raw); } catch { return json(400, { error: 'bad json' }); }
  const ls = {}; for (const [k, v] of Object.entries(b.ls || {})) if (/^prism\.[\w.-]{1,40}$/.test(k) && typeof v === 'string') ls[k] = v;
  const sets = Array.isArray(b.sets) ? b.sets.filter(s => s && s.id).slice(0, 500) : [];
  // per-item change times (see dist/sync.js): { key: { path: signedTimestamp } }
  const meta = {};
  if (b.meta && typeof b.meta === 'object') for (const [k, m] of Object.entries(b.meta)) {
    if (!/^prism\.[\w.-]{1,40}$/.test(k) || !m || typeof m !== 'object') continue;
    const o = {}; for (const [p, t] of Object.entries(m)) if (typeof t === 'number' && isFinite(t) && p.length < 200) o[p] = t;
    meta[k] = o;
  }
  // optimistic lock: the client merged the snapshot stamped ifAt; if another device saved since, ask it to merge again
  const lv = levyAllowed(env, u), cur = (typeof b.ifAt === 'number' || lv) ? await syncStore(env).get(u._key) : null;
  if (typeof b.ifAt === 'number') {
    // an older snapshot than the client already saw is just KV replication lag: let the client's newer merge through
    if (cur && (cur.at || 0) > b.ifAt) return json(409, { error: 'changed', at: cur.at });
  }
  const snap = { ls, meta, sets, at: Date.now() };
  await syncStore(env).setJSON(u._key, snap);
  return json(200, { ok: true, at: snap.at });
}
