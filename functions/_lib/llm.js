// Free fallback LLM: Cloudflare Workers AI (binding `AI`). Used only when no Anthropic key secret is set.
export const DEFAULT_AI_MODEL = '@cf/openai/gpt-oss-120b'; // best answers in testing
export const BACKUP_AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'; // fast, non-reasoning; used if the primary errors or returns empty
export const aiModel = env => env.PRISM_AI_MODEL || DEFAULT_AI_MODEL;
export const aiAvailable = env => !!(env && env.AI && typeof env.AI.run === 'function');
const textOf = r => {
  if (r == null) return '';
  if (typeof r === 'string') return r;
  if (r.result) return textOf(r.result);
  if (typeof r.response === 'string') return r.response;
  const c = r.choices && r.choices[0]; if (c) { const m = c.message || {}; if (typeof m.content === 'string') return m.content; if (typeof c.text === 'string') return c.text; }
  if (Array.isArray(r.output)) return r.output.filter(x => x && x.type === 'message').flatMap(x => x.content || []).filter(x => x && x.text).map(x => x.text).join('\n');
  return '';
};
// messages: [{role:'user'|'assistant', content:string}]. Returns { text, model } or { err, code }.
// code: 'quota' (daily free Workers AI neurons used up; retrying is pointless until 00:00 UTC), 'timeout', 'upstream'.
const isQuota = m => /4006|daily free allocation|neurons/i.test(m || '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function aiText(env, opts) {
  const chain = opts.model ? [opts.model] : [...new Set([aiModel(env), BACKUP_AI_MODEL])];
  const t0 = Date.now(), budget = opts.budget || 26000; let last = { err: 'ai upstream error', code: 'upstream' };
  for (const m of chain) {
    for (let a = 0; a < 2; a++) {
      const left = budget - (Date.now() - t0); if (left < 4000) return last;
      const r = await aiOnce(env, opts, m, Math.min(a ? 14000 : 20000, left), a === 1); // retry drops the reasoning hint in case the model rejects it
      if (!r.err) return r;
      last = r; if (r.code === 'quota') return r;
      if (a === 0 && r.code !== 'timeout') await sleep(600); else break; // one retry with backoff for transient errors; timeouts go straight to the backup model
    }
  }
  return last;
}
async function aiOnce(env, { system, messages, max_tokens, temperature }, m, ms, plain) {
  const msgs = [{ role: 'system', content: system }, ...messages.map(x => ({ role: x.role, content: typeof x.content === 'string' ? x.content : JSON.stringify(x.content) }))];
  const body = { messages: msgs, max_tokens, temperature: typeof temperature === 'number' ? temperature : 0.3 };
  if (/gpt-oss/.test(m) && !plain) { body.reasoning = { effort: 'low' }; body.max_tokens = max_tokens + 600; } // reasoning tokens count against max_tokens and neurons; keep them small
  let to;
  try {
    const run = env.AI.run(m, body);
    const r = await Promise.race([run, new Promise((_, rej) => { to = setTimeout(() => rej(new Error('ai timeout')), ms); })]);
    let t = textOf(r).replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^[\s\S]*<\/think>/, '').trim();
    if (!t) { console.log('workers-ai empty', m, JSON.stringify(r).slice(0, 400)); return { err: 'empty answer', code: 'upstream' }; }
    return { text: t, model: m };
  } catch (e) {
    const msg = String(e && e.message || e); console.log('workers-ai error', m, msg.slice(0, 200));
    return isQuota(msg) ? { err: 'quota', code: 'quota' } : /timeout/.test(msg) ? { err: 'timeout, try again', code: 'timeout' } : { err: 'ai upstream error', code: 'upstream' };
  } finally { clearTimeout(to); }
}
