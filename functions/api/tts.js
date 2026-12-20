// Peds Prism neural narration. Uses OPENAI_TTS_KEY / direct OPENAI_API_KEY (preferred) or ELEVENLABS_API_KEY from Netlify env only.
// GET  /api/tts -> { provider, voice } (provider null when no key is configured; the app then uses the best device voice)
// POST /api/tts { text } -> audio/mpeg for one video scene
import { originOk, ip as clientIp } from '../_lib/core.js';
const hits = new Map(); let day = '', dayCount = 0;
const json = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const oaKey = env => env.OPENAI_TTS_KEY || (!env.OPENAI_BASE_URL ? env.OPENAI_API_KEY : '');
function cfg(env) {
  if (oaKey(env)) return { provider: 'openai', voice: env.PRISM_TTS_VOICE || 'nova', model: env.PRISM_TTS_MODEL || 'gpt-4o-mini-tts' };
  if (env.ELEVENLABS_API_KEY) return { provider: 'elevenlabs', voice: env.PRISM_TTS_VOICE || '21m00Tcm4TlvDq8ikWAM', model: env.PRISM_TTS_MODEL || 'eleven_flash_v2_5' };
  return { provider: null, voice: null };
}
export async function onRequest({ request: req, env }) {
  const c = cfg(env);
  if (req.method === 'GET') return json(200, { provider: c.provider, voice: c.provider ? c.voice : null });
  if (req.method !== 'POST') return json(405, { error: 'GET or POST' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  if (!c.provider) return json(501, { error: 'no_tts_key' });
  const now = Date.now(), ip = clientIp(req), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; } if (++dayCount > 1500) return json(429, { error: 'daily limit' });
  const rec = (hits.get(ip) || []).filter(t => now - t < 600000); if (rec.length >= 120) return json(429, { error: 'slow down' }); rec.push(now); hits.set(ip, rec);
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const text = String((b && b.text) || '').slice(0, 1400).trim(); if (!text) return json(400, { error: 'empty' });
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 9200);
  try {
    let r;
    if (c.provider === 'openai') {
      r = await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', signal: ctl.signal,
        headers: { Authorization: `Bearer ${oaKey(env)}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: c.model, voice: c.voice, input: text, response_format: 'mp3',
          ...(/gpt-4o/.test(c.model) ? { instructions: 'Warm, clear, natural pediatric attending teaching a resident. Conversational, steady pace, brief pauses between sentences.' } : {}) }) });
    } else {
      r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(c.voice)}?output_format=mp3_44100_64`, { method: 'POST', signal: ctl.signal,
        headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: c.model, voice_settings: { stability: 0.45, similarity_boost: 0.8 } }) });
    }
    if (!r.ok) return json(502, { error: 'tts upstream ' + r.status});
    const buf = await r.arrayBuffer();
    return new Response(buf, { status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=86400', 'X-TTS': c.provider + ':' + c.voice } });
  } catch (e) { return json(504, { error: e.name === 'AbortError' ? 'tts timeout' : 'tts failed' }); }
  finally { clearTimeout(to); }
}
