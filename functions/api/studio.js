// Peds Prism Studio: generates cards/quiz/notes from one uploaded chunk, grounded chat, and image-to-text. Key only in Netlify env.
const modelsOf = env => [env.PRISM_STUDIO_MODEL, 'claude-haiku-4-5', env.PRISM_MODEL || 'claude-sonnet-5-5'].filter(Boolean);
const apiUrl = env => (env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '') + '/v1/messages';
import { originOk, ip as clientIp } from '../_lib/core.js';
import { aiText, aiAvailable } from '../_lib/llm.js';
const hits = new Map(); let day = '', dayCount = 0;
const SYS = `You are Prism, a friendly, precise pediatrics board tutor in the Peds Prism app for a pediatrics resident preparing for the ABP General Pediatrics exam. Do not assume or use the student's name. Accuracy first: follow current AAP guidelines, Red Book, NRP, Bright Futures. If the student's material conflicts with current guidance, follow the material for questions about it but flag the conflict briefly. Never invent citations.`;
const TASKS = {
  cards: t => `From the STUDY MATERIAL below, write 6-8 high-yield flashcards for board review. Output ONLY a minified JSON array: [{"q":"front, <=25 words","a":"back, <=35 words"}]. Use only facts present in the material.\n\nSTUDY MATERIAL:\n${t}`,
  quiz: t => `From the STUDY MATERIAL below, write 3 ABP-style multiple-choice questions (short clinical vignette when possible). Output ONLY a minified JSON array: [{"q":"stem","options":["A text","B text","C text","D text"],"answer":0-3 index,"why":"<=45 words: why the answer is right and the key distractor wrong"}]. Base them on the material.\n\nSTUDY MATERIAL:\n${t}`,
  notes: t => `Turn the STUDY MATERIAL below into concise study notes in markdown: one "## " heading for the main topic, then 5-9 "- " bullets with **bold** key terms, numbers and cutoffs, and a final line "**Board pearl:** ...". Under 220 words. Only use what is in the material.\n\nSTUDY MATERIAL:\n${t}`,
};
const json = (s, b, o) => new Response(JSON.stringify(b), { status: s, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, o ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin' } : {}) });
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
async function call(env, key, body, ms) {
  if (!key) { // free fallback: Workers AI (text only)
    if (body.messages.some(m => typeof m.content !== 'string')) return { err: 'Photo transcription needs the paid AI key, which is not set yet.' };
    const r = await aiText(env, { system: SYS, messages: body.messages, max_tokens: body.max_tokens }); return r.err ? { err: r.code === 'quota' ? "Prism's free AI is used up for today. Try again later today." : r.err } : { text: r.text };
  }
  let last = 'no model';
  for (const model of modelsOf(env)) {
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(apiUrl(env), { method: 'POST', signal: ctl.signal, headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ model, system: SYS }, body)) });
      if (r.status === 404 || r.status === 400 && /model/i.test(await r.clone().text())) { last = 'model ' + model; continue; }
      if (!r.ok) { console.log('upstream', r.status, (await r.text()).slice(0, 200)); return { err: 'upstream ' + r.status }; }
      const j = await r.json(); return { text: (j.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n').trim() };
    } catch (e) { return { err: 'timeout, try again' }; } finally { clearTimeout(to); }
  }
  return { err: last };
}
const arr = s => { const m = String(s).match(/\[[\s\S]*\]/); return JSON.parse(m ? m[0] : s); };
export async function onRequest({ request: req, env }) {
  const ok = originOk(req, env);
  if (req.method !== 'POST') return json(405, { error: 'POST only' }); if (!ok) return json(403, { error: 'origin not allowed' });
  const key = env.ANTHROPIC_API_KEY || ''; if (!key && !aiAvailable(env)) return json(503, { error: 'not configured' }, ok);
  const now = Date.now(), ip = clientIp(req), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; } if (++dayCount > 600) return json(429, { error: 'daily limit' }, ok);
  const rec = (hits.get(ip) || []).filter(t => now - t < 600000); if (rec.length >= 80) return json(429, { error: 'slow down' }, ok); rec.push(now); hits.set(ip, rec);
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }, ok); }
  const task = String(b.task || '');
  if (TASKS[task]) {
    const t = clip(b.text, 4000).trim(); if (t.length < 40) return json(400, { error: 'too little text' }, ok);
    const r = await call(env, key, { max_tokens: task === 'notes' ? 600 : 900, messages: [{ role: 'user', content: TASKS[task](t) }] }, 9300);
    if (r.err) return json(502, { error: r.err }, ok);
    if (task === 'notes') return json(200, { notes: r.text }, ok);
    try {
      const a = arr(r.text);
      if (task === 'cards') return json(200, { cards: a.filter(x => x && x.q && x.a).slice(0, 10).map(x => ({ q: clip(x.q, 300), a: clip(x.a, 400) })) }, ok);
      return json(200, { quiz: a.filter(x => x && x.q && Array.isArray(x.options) && x.options.length >= 3).slice(0, 5).map(x => ({ q: clip(x.q, 700), options: x.options.slice(0, 5).map(o => clip(o, 200)), answer: Math.max(0, Math.min(x.options.length - 1, +x.answer || 0)), why: clip(x.why, 500) })) }, ok);
    } catch { return json(502, { error: 'malformed, try again' }, ok); }
  }
  if (task === 'chat') {
    const q = clip(b.question, 1200).trim(); if (!q) return json(400, { error: 'empty' }, ok);
    const ctx = clip(b.context, 7000).trim(); const msgs = [];
    for (const h of (Array.isArray(b.history) ? b.history : []).slice(-6)) { const role = h && h.role === 'user' ? 'user' : h && h.role === 'assistant' ? 'assistant' : null; const t = clip(h && h.text, 1500).trim(); if (!role || !t) continue; if (msgs.length && msgs.at(-1).role === role) msgs.at(-1).content += '\n' + t; else msgs.push({ role, content: t }); }
    while (msgs.length && msgs[0].role !== 'user') msgs.shift(); if (msgs.length && msgs.at(-1).role === 'user') msgs.pop();
    msgs.push({ role: 'user', content: (ctx ? `Excerpts from MY uploaded study material (ground your answer in these first; say "From your material:" when you use them, and say plainly if the material does not cover it before using standard teaching):\n"""\n${ctx}\n"""\n\n` : '') + `Question: ${q}\n\nAnswer conversationally in under 180 words, using short "- " bullets where helpful. End with one quick follow-up question to check understanding.` });
    const r = await call(env, key, { max_tokens: 700, messages: msgs }, 9300);
    return r.err ? json(502, { error: r.err }, ok) : json(200, { answer: r.text }, ok);
  }
  if (task === 'ocr') {
    const m = String(b.image || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/); if (!m || m[2].length > 4.5e6) return json(400, { error: 'bad image' }, ok);
    const r = await call(env, key, { max_tokens: 1200, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: 'Transcribe all the study content in this image of notes or slides as plain text (keep headings and bullets; describe any diagram in one bracketed line). Output only the transcription.' }] }] }, 9500);
    return r.err ? json(502, { error: r.err }, ok) : json(200, { text: r.text }, ok);
  }
  return json(400, { error: 'unknown task' }, ok);
}
