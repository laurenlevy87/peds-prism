// Whiteboard tutor voice. POST /api/wbtts { text, voice } -> audio/mpeg.
// Uses the free Cloudflare Workers AI allowance (binding AI): Deepgram Aura-1 (natural, context-aware) first,
// MeloTTS as a cheap backup. Responses are cached at the edge so replays cost nothing. 501/503 -> the app uses the device voice.
import { originOk, ip as clientIp } from '../_lib/core.js';
import { speakable } from '../_lib/speak.js';
const json = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const VOICES = ['asteria', 'perseus', 'angus', 'luna', 'orion', 'arcas', 'stella', 'helios'];
const hits = new Map(); let day = '', dayCount = 0;
async function hashKey(s) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function toBytes(r) {
  if (!r) return null;
  if (r instanceof Response) return new Uint8Array(await r.arrayBuffer());
  if (r instanceof ReadableStream) return new Uint8Array(await new Response(r).arrayBuffer());
  if (r instanceof ArrayBuffer) return new Uint8Array(r);
  if (r instanceof Uint8Array) return r;
  if (typeof r.audio === 'string') { const bin = atob(r.audio); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  return null;
}
const isQuota = m => /4006|daily free allocation|neurons/i.test(m || '');
export async function onRequest({ request: req, env, waitUntil }) {
  if (req.method === 'GET') return json(200, { provider: env.AI ? 'workers-ai' : null, voices: VOICES });
  if (req.method !== 'POST') return json(405, { error: 'GET or POST' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  if (!env.AI) return json(501, { error: 'no_tts' });
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const written = String((b && b.text) || '').replace(/\s+/g, ' ').trim().slice(0, 600); if (!written) return json(400, { error: 'empty' });
  const text = speakable(written).slice(0, 1000); // spoken form only (PaO2 -> P A O 2, mg/kg -> milligrams per kilogram); captions keep the written text
  const voice = VOICES.includes(b.voice) ? b.voice : 'asteria';
  const cache = caches.default, ck = new Request('https://wbtts.cache/v2/' + await hashKey(voice + '|' + text));
  try { const hit = await cache.match(ck); if (hit) { const h = new Headers(hit.headers); h.set('X-TTS-Cache', 'hit'); return new Response(hit.body, { status: 200, headers: h }); } } catch {}
  const now = Date.now(), ip = clientIp(req), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; } if (++dayCount > 1500) return json(429, { error: 'daily limit' });
  const rec = (hits.get(ip) || []).filter(t => now - t < 600000); if (rec.length >= 150) return json(429, { error: 'slow down' }); rec.push(now); hits.set(ip, rec);
  let bytes = null, used = '', quota = false;
  try { bytes = await toBytes(await env.AI.run('@cf/deepgram/aura-1', { text, speaker: voice, encoding: 'mp3' })); used = 'aura-1:' + voice; }
  catch (e) { const m = String(e && e.message || e); console.log('aura fail', m.slice(0, 200)); quota = isQuota(m); }
  if ((!bytes || bytes.length < 200) && !quota) {
    try { bytes = await toBytes(await env.AI.run('@cf/myshell-ai/melotts', { prompt: text, lang: 'en' })); used = 'melotts'; }
    catch (e) { const m = String(e && e.message || e); console.log('melo fail', m.slice(0, 200)); quota = isQuota(m); }
  }
  if (!bytes || bytes.length < 200) return json(quota ? 503 : 502, { error: quota ? 'quota' : 'tts failed' });
  const res = new Response(bytes, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=2592000', 'X-TTS': used, 'X-TTS-Spoken': encodeURIComponent(text.slice(0, 600)) } });
  try { waitUntil(cache.put(ck, res.clone())); } catch {}
  return res;
}
