// Peds Prism "Whiteboard mode" tutor: turns one answered question into a short roast-style whiteboard script.
// POST /api/whiteboard { stem, options[], answer, picked, explain[], takeaway, source, qid, topic, subtopic, recent[] } -> { script }
// Medicine comes ONLY from the facts the app already has for that question. The model writes the jokes and the board;
// the server validates the shape, drops any beat that introduces a number not in those facts, filters slurs/appearance jabs,
// stops right-answer scripts from blaming the student for the trap option, keeps sensitive topics' headings neutral, and
// rejects openers/closers/shouts that repeat the device's recent lines (regenerate, then swap in a pool line).
// Every request writes a NEW script (random comedic angle + analogy world + doodle, temperature 0.95); the KV copy is only a
// fallback for when the AI is unavailable.
import { originOk, ip as clientIp } from '../_lib/core.js';
import { aiText, aiAvailable, BACKUP_AI_MODEL, DEFAULT_AI_MODEL } from '../_lib/llm.js';
const json = (s, b) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
// Trim to n characters, ending at a sentence end when one fits, otherwise at a word boundary (never mid-word).
const clipBound = (s, n) => {
  const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  let sent = -1;
  for (const m of cut.matchAll(/[.!?](?=\s|$)/g)) sent = m.index + 1;
  if (sent >= Math.floor(n * 0.45)) return cut.slice(0, sent).trim();
  const next = t[n] || '';
  if (/\S/.test(next) && /\S/.test(cut[cut.length - 1] || '')) {
    const sp = cut.lastIndexOf(' ');
    if (sp > 0) return cut.slice(0, sp).replace(/[\s,;:]+$/, '').trim();
  }
  return cut.replace(/[\s,;:]+$/, '').trim();
};
const hits = new Map(); let day = '', dayCount = 0;
const MOODS = ['neutral', 'angry', 'smug', 'shocked', 'facepalm', 'proud'];
const ICONS = ['fridge', 'stove', 'factory', 'warehouse', 'lock', 'key', 'car', 'brake', 'gas', 'faucet', 'sponge', 'bucket', 'filter', 'shield', 'fire', 'snowflake', 'clock', 'battery', 'door', 'trash', 'bomb', 'sun', 'moon', 'heart', 'brain', 'box'];
const DOODLES = ['clown', 'facepalm', 'sweat', 'trophy', 'crown', 'brain', 'skull', 'eyeroll'];
const SLUR = /\b(retard\w*|tard|fag\w*|n[i1]gg\w*|spic|chink|kike|tranny|cunt\w*|dyke|whore|slut|bitch\w*|rape\w*)\b/i;
const IDENTITY = /\b(ugly|your (mom|mother|dad|father|face|body|weight|looks))\b/i;
const RIGHT_BLAME = /(were you thinking|why (the \w+ )?did you (pick|choose|consider)|you (picked|chose|almost picked|considered|went for|went with) (the |that |a )?(wrong|other|trap)|were you (tempted|going to)|your (pick|choice) of (the )?(wrong|other)|with the other options|don'?t even think about|you (were|almost) (wrong|fooled))/i;
const SENS = /\b(grie(f|v\w*)|bereave\w*|death|dying|died|dead|deceased|funeral|terminal(ly)? ill|palliative|hospice|end[- ]of[- ]life|suicid\w*|self[- ]harm|abus(e|ed|ive)|neglect\w*|maltreat\w*|non-?accidental|shaken baby|abusive head|sexual assault|assault\w*|rape|molest\w*|traffick\w*|homicide|SIDS|SUID|sudden (unexpected )?infant death|stillb\w*|miscarriage|fatal\w*)\b/i;
const DARK = /\b(dead|die[sd]?|dying|death|kill\w*|suicid\w*|corpse|funeral|coffin|grave|rip|murder\w*|morgue)\b/i;
const VERSION = 'wb7';
const pick = (a, n) => { const c = a.slice(), o = []; while (c.length && o.length < n) o.push(c.splice(Math.random() * c.length | 0, 1)[0]); return o; };
export const RIGHT_ANGLES = ['a suspicious auditor convinced this was a lucky guess', 'a sports commentator calling a total fluke goal', 'a disappointed parent who is secretly proud', 'a nature-documentary narrator witnessing a rare event', 'a conspiracy theorist sure you cheated', 'a drill sergeant who refuses to give praise', 'a snobby sommelier grudgingly rating a cheap wine', 'a game-show host stunned the contestant won', 'a cat that refuses to admit it is impressed', 'a weather forecaster reporting a freak event', 'tech support amazed it worked on the first try', 'a food critic giving a reluctant three stars', 'an annoyed chief resident forced to say good job', 'an astronomer spotting a once-a-century comet', 'a cooking-show judge who wanted to hate it', 'a detective who suspects foul play', 'a coach who was sure you would fumble', 'a personal trainer who thought you would quit', 'a bored DMV clerk stamping your form approved', 'a museum guide presenting an unlikely miracle'];
export const WRONG_ANGLES = ['an ER attending at four in the morning who has seen it all', 'a film critic panning a terrible movie', 'a sports commentator calling a spectacular own goal', 'a GPS recalculating your terrible route', 'someone reading the IKEA instructions you clearly ignored', 'a nature narrator watching an animal walk into a glass door', 'a chef watching you microwave a steak', 'tech support asking if you turned it on', 'a flight attendant pointing at the exits you missed', 'an Olympic judge holding up a zero', 'a realtor cheerfully showing a house that is on fire', 'a detective solving the crime that is your answer', 'airport security finding a bowling ball in your carry-on', 'a mechanic looking at what you did to the car', 'a friend spotting a giant dating-app red flag', 'a lawyer leaping up to object', 'a librarian shushing pure nonsense', 'a game-show buzzer with feelings', 'a sommelier who just got served vinegar', 'a disappointed coach at halftime'];
export const CLOSER_ANGLES = ['a mock-dramatic sign-off', 'a threat to make them write it out a hundred times', 'a backhanded pep talk', 'a rhetorical question', 'a fake award ceremony', "a sarcastic 'you're welcome'", 'a callback to the analogy', 'an exasperated sigh and a one-word verdict', 'a pretend phone call to the program director', 'a sports-style final score'];
export const WORLDS = ['kitchen', 'cars and traffic', 'sports', 'airports', 'plumbing', 'phone batteries and chargers', 'streaming TV', 'IKEA furniture', 'coffee shop orders', 'weather', 'the gym', 'mail delivery', 'video games', 'grocery store', 'construction site', 'restaurant kitchen', 'orchestra', 'school bus', 'bank vault', 'house keys and locks', 'laundry', 'gardening', 'airplane cockpit', 'pizza delivery', 'Wi-Fi router'];
export const RIGHT_LINES = ['Well, well, well. Somebody actually read the damn chapter.', 'Correct?! Who are you and what did you do with my student?', 'Holy shit, a right answer. Somebody call the newspapers.', 'Look at you, earning your damn white coat today.', "Right answer. Hold on, I'm reviewing the tape for cheating.", "Congrats, you didn't fuck it up. Low bar, but you cleared it.", "Okay, fine, that's correct. I hate that I'm impressed.", 'Correct. Mark the calendar, this is a historic fucking day.', 'Bingo. See what happens when you think before you click?', 'Right again? Are you feeling okay? Need to lie down?', 'Yes. Correct. Please hold your applause, especially your own.', 'Look who brought their brain to work today. Hell yes.', "Correct, and I'm only a little suspicious about it.", "Damn. That's right. Don't make me say it twice.", "Gold star, I guess. Don't spend it all in one place.", 'Huh. Right answer. The universe is full of surprises.', "Correct! I had a whole roast ready and now I've got nothing. Rude.", 'Fine. You win this round. Enjoy it, it will not last.', 'Oh, so NOW we know things. Interesting. Very interesting.', 'Right. Annoyingly, irritatingly, completely right.', 'Well damn, the lights are on and somebody is home.', 'Correct. I am filing this under unexplained phenomena.', 'Nice. Somewhere a program director just shed a single tear.', "Yes, that's it. Don't get cocky, we have more questions."];
export const WRONG_LINES = ["Oh, for fuck's sake. Really? That one?", 'Nope. Absolutely not. What the hell was that?', 'Wow. Bold choice. Wrong as hell, but bold.', "I'm sorry, did you pick that on purpose?", 'Put the pen down. Slowly. Step away from that answer.', "Ooh, so close. Just kidding, you weren't even in the building.", 'That answer just set off every alarm in the damn hospital.', 'Wrong. Gloriously, spectacularly, fucking wrong.', 'Who taught you that? I want names.', 'Congratulations, you found the trap and cannonballed right in.', 'That is exactly the answer the question writers were praying for. Damn it.', 'Hold on, I need a bigger whiteboard for this disaster.', "Buddy. No. Sit down. Let's talk.", 'Swing and a miss. A big, sad, fucking miss.', "Well, that's one way to fail a board exam.", "Nope. That's a hard no from me and from the board.", 'Did you just guess? Please tell me you guessed.', "Shit. Okay. We're doing this from the top.", 'Ah yes, confidently wrong. My favorite flavor.', 'Oh hell no. Rewind. What happened there?', 'I have questions, and none of them are nice.', 'That answer walked in here like it owned the place. It does not.', 'You absolute legend of being wrong. Take a bow.', 'Breaking news: local resident picks the trap. More at eleven.'];
const OVERUSED = ['broken clock', 'are you shitting me', 'what the fuck is wrong with you', 'get it together', 'give me a break', 'med school', 'oh look, you actually got one', 'not rocket science'];
const words = s => String(s || '').toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
export function similar(a, b) {
  const A = words(a), B = words(b); if (!A.length || !B.length) return false;
  if (A.join(' ') === B.join(' ')) return true;
  if (A.slice(0, 4).join(' ') === B.slice(0, 4).join(' ') && Math.min(A.length, B.length) >= 3) return true;
  const sa = new Set(A.filter(w => w.length > 2)), sb = new Set(B.filter(w => w.length > 2)); if (!sa.size || !sb.size) return false;
  let n = 0; for (const w of sa) if (sb.has(w)) n++;
  return n / Math.min(sa.size, sb.size) >= 0.6 && n >= 2;
}
const repeats = (line, recent) => recent.some(r => similar(line, r)) || OVERUSED.some(p => String(line).toLowerCase().includes(p));
const headOf = x => { const w = clip(x, 60).replace(/[()]/g, '').split(/\s+/).filter(Boolean); if (!w.length) return ''; let o = []; for (const t of w) { if ((o.concat(t).join(' ')).length > 32 && o.length) break; o.push(t); } return o.join(' ') + ' 101'; };
export function safeHeading(topic, sub, stem) {
  const ts = [sub, topic].join(' ');
  if (/suicid|self[- ]harm/i.test(ts)) return 'Safety screening 101';
  if (/SIDS|SUID|sudden (unexpected )?infant death|safe sleep/i.test(ts)) return 'Safe sleep 101';
  if (/abus|neglect|maltreat|non-?accidental|shaken|abusive head|assault|rape|molest|traffick|fatality/i.test(ts)) return 'Child protection 101';
  for (const x of [sub, topic]) { const h = clip(x, 40); if (h && !DARK.test(h) && !SENS.test(h.replace(/grie\w*|bereave\w*/i, ''))) return headOf(h); }
  return /grie|bereave/i.test([sub, topic, stem].join(' ')) ? 'Grief 101' : 'Tough topic 101';
}
const numsIn = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.'));
async function hashKey(s) { const d = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function anthropic(env, system, user) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch((env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '') + '/v1/messages', { method: 'POST', signal: ctl.signal,
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.PRISM_MODEL || 'claude-sonnet-5-5', max_tokens: 1200, temperature: 1, system, messages: [{ role: 'user', content: user }] }) });
    if (!r.ok) return { err: 'upstream ' + r.status, code: r.status === 429 ? 'busy' : 'upstream' };
    const j = await r.json(); return { text: (j.content || []).filter(x => x.type === 'text').map(x => x.text).join('\n') };
  } catch (e) { return { err: 'timeout', code: 'timeout' }; } finally { clearTimeout(to); }
}
function SYSTEM(o) {
  const right = o.verdict === 'right';
  return 'You write scripts for "Prism", the roast-comic whiteboard tutor in the Peds Prism board-prep app. The student (a pediatrics resident who chose this mode) just answered a practice question. Prism is a fast, exasperated, sarcastic cartoon tutor who roasts the ANSWER with real, uncensored swearing (vary it: fuck, shit, damn, hell, ass, goddamn, for fuck\'s sake, holy shit) and then teaches the correct reasoning on a whiteboard.\n' +
  'HARD RULES\n' +
  '- Roast only the chosen answer and the reasoning behind it. Never mention or mock identity, race, ethnicity, gender, sexuality, religion, disability, body, looks, age, nationality or family. No slurs, no sexual jokes, no threats, nothing about self-harm.\n' +
  '- MEDICINE: use ONLY the FACTS block. Do not add any number, dose, threshold, age cutoff, drug, test, eponym or claim that is not in FACTS. Paraphrase FACTS faithfully; the joke never changes a fact. If FACTS are thin, say less.\n' +
  '- The analogy is about everyday objects only and must not state medical facts.\n' +
  (right
    ? '- The student was RIGHT. Open with a sarcastic, backhanded compliment, then explain WHY it is right. You may mention the most tempting wrong option ONLY as "the trap" or "what people fall for"; never say or imply the student picked, considered or was tempted by it, and never yell at the student about it.\n'
    : '- The student was WRONG: open with an exasperated roast of their pick, then explain why their pick is wrong and what the right answer is and why.\n') +
  (o.sensitive ? '- SENSITIVE TOPIC (grief, death, abuse, neglect, suicide or similar): roast only the answer choice and the reasoning. Never joke about the patient, the family, the death, the abuse or the suicide. No skull doodle, no death or violence words in doodles, shouts or the analogy. Keep the heading neutral, like "' + o.heading + '".\n' : '') +
  '- End with a check question that tests the same concept, answerable from FACTS, with a short answer.\n' +
  'FRESHNESS (every script must feel new):\n' +
  '- Opener: write it in the voice of ' + o.angle + '. Make it an original line, not a stock phrase.\n' +
  '- Analogy: set it in the world of ' + o.world + '.\n' +
  '- First doodle kind: ' + o.doodle + '. Write a new caption for it.\n' +
  '- Closing jab: ' + o.closer + '. Invent a fresh shout of 1-4 words.\n' +
  '- Never use these overused phrases: ' + OVERUSED.map(x => '"' + x + '"').join(', ') + '.\n' +
  (o.recent.length ? '- The student has already heard these lines recently. Do not reuse them, their structure or their key words:\n' + o.recent.map(x => '  * ' + x).join('\n') + '\n' : '') +
  'OUTPUT: ONLY one minified JSON object, no prose, no code fences:\n' +
  '{"heading":"<=4 words, like \'Bile 101\'","beats":[{"say":"spoken line, 8-26 words, plain spoken English, write any number as digits exactly as in FACTS","mood":"neutral|angry|smug|shocked|facepalm|proud","draw":DRAW}],"check":{"q":"one short question <=18 words","a":"answer <=12 words"}}\n' +
  'DRAW is null or ONE of:\n' +
  '{"t":"note","text":"<=7 words, board shorthand like \'LIVER = MAKES bile\'","mark":"ok|no|none"}\n' +
  '{"t":"analogy","a":{"icon":ICON,"label":"<=3 words"},"b":{"icon":ICON,"label":"<=3 words"},"good":"a|b"}\n' +
  '{"t":"doodle","kind":"clown|facepalm|sweat|trophy|crown|brain|skull|eyeroll","text":"<=4 words"}\n' +
  '{"t":"shout","text":"<=4 words"}\n' +
  'ICON is one of: ' + ICONS.join(', ') + '.\n' +
  'Write 5-6 beats in this order: (1) opener with the doodle, (2) note with mark "no" about ' + (right ? 'the trap option' : 'their wrong pick') + ', (3) note with mark "ok" with the correct fact, (4) analogy (good = the side that matches the right answer), (5) one more key note or a roast doodle, (6) closing jab with the shout. Keep total spoken words under 120. Do not put the check question in beats. Make it genuinely funny and fast; swear in at least two beats; each line must teach or roast, no filler.';
}
export function clean(v, facts, o) {
  o = o || {};
  if (!v || !Array.isArray(v.beats)) return null;
  const okNums = new Set(numsIn(facts));
  const bad = s => SLUR.test(s) || IDENTITY.test(s) || numsIn(s).some(n => !okNums.has(n));
  let dropped = 0; const beats = [];
  for (const b of v.beats.slice(0, 8)) {
    if (!b) continue;
    const say = clip(b.say, 260); if (!say) continue;
    let draw = null; const d = b.draw;
    if (d && typeof d === 'object') {
      if (d.t === 'note' && d.text) draw = { t: 'note', text: clip(d.text, 60), mark: ['ok', 'no'].includes(d.mark) ? d.mark : 'none' };
      else if (d.t === 'analogy' && d.a && d.b) { const side = x => ({ icon: ICONS.includes(x.icon) ? x.icon : 'box', label: clip(x.label, 24) }); draw = { t: 'analogy', a: side(d.a), b: side(d.b), good: d.good === 'a' ? 'a' : 'b' }; }
      else if (d.t === 'doodle') draw = { t: 'doodle', kind: DOODLES.includes(d.kind) ? d.kind : 'clown', text: clip(d.text, 30) };
      else if (d.t === 'shout' && d.text) draw = { t: 'shout', text: clip(d.text, 32) };
    }
    if (o.sensitive && draw) {
      if (draw.t === 'doodle' && draw.kind === 'skull') draw.kind = 'facepalm';
      if (draw.t === 'analogy') { for (const s of [draw.a, draw.b]) if (['bomb', 'fire'].includes(s.icon)) s.icon = 'box'; }
      const dt = [draw.text, draw.a && draw.a.label, draw.b && draw.b.label].filter(Boolean).join(' ');
      if (DARK.test(dt) && draw.t !== 'note') draw = null;
    }
    const txt = say + ' ' + (draw ? [draw.text, draw.a && draw.a.label, draw.b && draw.b.label].filter(Boolean).join(' ') : '');
    if (bad(txt)) { dropped++; continue; }
    if (o.verdict === 'right' && RIGHT_BLAME.test(say)) { dropped++; continue; }
    beats.push({ say, mood: MOODS.includes(b.mood) ? b.mood : 'neutral', draw });
  }
  const c = v.check || {}; const cq = clip(c.q, 180), ca = clip(c.a, 120);
  if (beats.length < 3 || !cq || bad(cq + ' ' + ca)) return null;
  let heading = clip(v.heading, 32).replace(/\d+/g, m => m === '101' || okNums.has(m) ? m : '').trim();
  if (!heading) heading = 'Board time';
  if (o.sensitive && o.heading) heading = o.heading; // sensitive topics always get a neutral heading
  return { heading, beats, check: { q: cq, a: ca }, dropped };
}
// enforce variety against the device's recent lines; returns { s, stale }
export function freshen(s, recent, verdict) {
  const first = s.beats[0], last = s.beats[s.beats.length - 1];
  let stale = 0;
  if (repeats(first.say, recent)) stale++;
  const shout = s.beats.find(b => b.draw && b.draw.t === 'shout');
  if (shout && repeats(shout.draw.text, recent)) stale++;
  if (s.beats.length > 3 && last !== first && repeats(last.say, recent)) stale++;
  return stale;
}
export function patch(s, recent, verdict) {
  const pool = verdict === 'right' ? RIGHT_LINES : WRONG_LINES;
  const first = s.beats[0];
  if (repeats(first.say, recent)) { const alt = pick(pool, pool.length).find(l => !repeats(l, recent)); if (alt) { first.say = alt; first.swapped = true; } }
  const shout = s.beats.find(b => b.draw && b.draw.t === 'shout');
  if (shout && repeats(shout.draw.text, recent)) { const SP = verdict === 'right' ? RIGHT_SHOUTS : WRONG_SHOUTS; const alt = pick(SP, SP.length).find(l => !repeats(l, recent)); if (alt) shout.draw.text = alt; }
  const last = s.beats[s.beats.length - 1];
  if (s.beats.length > 4 && last !== first && repeats(last.say, recent)) s.beats.pop();
  return s;
}

export const CLOSER_LINES = ['Write that down. Then write it again.', 'Tattoo that on your forearm. Metaphorically. Probably.', 'Remember this one or I will haunt your call nights.', 'Say it back to me in your sleep tonight.', 'Put it on a sticky note and slap it on the fridge.', 'Done. Go hydrate, you look like you need it.', 'And that, kids, is how you pass the damn boards.', 'Moving on before I lose what is left of my patience.', 'That is the whole trick. Do not overthink it next time.', 'Okay. Breathe. Next one.', 'Repeat after me: I will read every word of the stem.', 'Board writers love this one. Now you do too.', 'File that under things you will never forget again.', 'Now go do the next one, and use your damn brain this time.', 'Lock it in. I am not explaining this twice.', 'Burn that into your skull before test day.', 'Remember it, or I swear I will bring this whiteboard back.', 'That one is free points. Take the damn points.', 'Next question. Try to keep up.', 'Class dismissed. Barely.'];
const short = (s, n) => { const w = clip(s, 200).split(' '); return w.length > n ? w.slice(0, n).join(' ') + '…' : w.join(' '); };
// No-AI board built only from the question's own data, used when the AI is unavailable (e.g. the free daily allowance is used up).
export function template(q) {
  const { verdict, options, answer, picked, explain, recent, sensitive, heading, topic, sub } = q;
  const fresh = (pool) => pick(pool, pool.length).find(l => !repeats(l, recent)) || pick(pool, 1)[0];
  const right = verdict === 'right';
  const trap = right ? options.findIndex((o, i) => i !== answer && explain[i]) : picked;
  const beats = [{ say: fresh(right ? RIGHT_LINES : WRONG_LINES), mood: right ? 'smug' : 'angry', draw: { t: 'doodle', kind: right ? pick(['trophy', 'crown', 'eyeroll'], 1)[0] : pick(['clown', 'facepalm', 'eyeroll'], 1)[0], text: pick(right ? ['<- you', 'fluke?', 'champ?', 'gold star'] : ['<- you', 'exhibit A', 'the culprit'], 1)[0] } }];
  if (trap >= 0) beats.push({ say: clipBound((right ? 'The trap here: "' + short(options[trap], 10) + '". ' : '"' + short(options[picked], 10) + '"? Seriously? ') + (explain[trap] || 'Not the answer.'), 240), mood: right ? 'neutral' : 'facepalm', draw: { t: 'note', text: short(options[trap], 6), mark: 'no' } });
  beats.push({ say: clipBound('The right call: "' + short(options[answer], 12) + '". ' + (explain[answer] || ''), 260), mood: 'neutral', draw: { t: 'note', text: short(options[answer], 6), mark: 'ok' } });
  beats.push({ say: fresh(CLOSER_LINES), mood: right ? 'proud' : 'angry', draw: { t: 'shout', text: fresh(right ? RIGHT_SHOUTS : WRONG_SHOUTS) } });
  const h = sensitive ? heading : headOf(sub) || headOf(topic) || 'Board time';
  return { heading: h, beats, check: { q: clipBound('Why is "' + short(options[answer], 8) + '" the right call here?', 180), a: clipBound(explain[answer] || options[answer], 120) }, dropped: 0, template: true };
}
export const RIGHT_SHOUTS = ['NAILED IT', 'TEXTBOOK', 'DAMN RIGHT', 'GOLD STAR?', 'BOARDS, BABY', 'SHOCKING', 'HOLY SHIT', 'FLUKE?', 'WHO ARE YOU?', 'SHOW-OFF', 'OKAY, GENIUS', 'NOT BAD. UGH', 'MIRACLE', 'BIG BRAIN', 'FINE. CORRECT'];
export const WRONG_SHOUTS = ['READ THE QUESTION', 'NOPE NOPE NOPE', 'COME ON!', 'WHY?!', 'TRAP SPRUNG', 'NOT TODAY', 'TRY AGAIN', 'HELL NO', 'OOF', 'SERIOUSLY?!', 'FOCUS!', 'WOW. JUST WOW', 'ZERO POINTS', 'UNBELIEVABLE', 'NOT EVEN CLOSE', 'WRITE IT DOWN', 'YIKES', 'BRUH'];
export const SHOUTS = ['READ THE QUESTION', 'NOPE NOPE NOPE', 'COME ON!', 'WHY?!', 'BOARDS, BABY', 'TRAP SPRUNG', 'NOT TODAY', 'TRY AGAIN', 'HELL NO', 'OOF', 'SERIOUSLY?!', 'CLASSIC', 'FOCUS!', 'TEXTBOOK', 'NAILED IT', 'SHOCKING', 'WOW. JUST WOW', 'ZERO POINTS', 'UNBELIEVABLE', 'DAMN RIGHT', 'HOLY SHIT', 'NOT EVEN CLOSE', 'WRITE IT DOWN', 'GOLD STAR?'];
export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  if (!originOk(req, env)) return json(403, { error: 'origin not allowed' });
  const key = env.ANTHROPIC_API_KEY || '';
  if (!key && !aiAvailable(env)) return json(503, { error: 'not configured', code: 'off' });
  const now = Date.now(), ip = clientIp(req), today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; } if (++dayCount > 300) return json(429, { error: 'busy', code: 'busy' });
  const rec = (hits.get(ip) || []).filter(t => now - t < 600000); if (rec.length >= 30) return json(429, { error: 'Slow down a little.', code: 'busy' }); rec.push(now); hits.set(ip, rec);
  let b; try { b = await req.json(); } catch { return json(400, { error: 'bad json' }); }
  const options = (Array.isArray(b.options) ? b.options : []).slice(0, 6).map(o => clip(o, 240));
  const answer = +b.answer, picked = +b.picked, stem = clip(b.stem, 1600);
  if (!stem || options.length < 2 || !(answer >= 0 && answer < options.length) || !(picked >= 0 && picked < options.length)) return json(400, { error: 'bad question' });
  const explain = (Array.isArray(b.explain) ? b.explain : []).slice(0, 6).map(x => clip(x, 400));
  const recent = (Array.isArray(b.recent) ? b.recent : []).slice(-30).map(x => clip(x, 160)).filter(Boolean);
  const topic = clip(b.topic, 80), sub = clip(b.subtopic, 80);
  const verdict = picked === answer ? 'right' : 'wrong';
  const sensitive = SENS.test([topic, sub, stem, options[answer]].join(' '));
  const L = 'ABCDEF';
  const facts = [
    'QUESTION: ' + stem,
    'CORRECT ANSWER: ' + options[answer] + (explain[answer] ? ' -- why: ' + explain[answer] : ''),
    verdict === 'wrong' ? 'STUDENT PICKED (wrong): ' + options[picked] + (explain[picked] ? ' -- why wrong: ' + explain[picked] : '') : 'STUDENT PICKED: the correct answer.',
    'OTHER OPTIONS: ' + options.map((o, i) => (i === answer || i === picked) ? '' : L[i] + '. ' + o + (explain[i] ? ' (' + explain[i] + ')' : '')).filter(Boolean).join(' | '),
    b.takeaway ? 'TAKEAWAY: ' + clip(b.takeaway, 400) : '',
    b.source ? 'SOURCE: ' + clip(b.source, 200) : ''
  ].filter(Boolean).join('\n');
  const opts = { verdict, sensitive, heading: sensitive ? safeHeading(topic, sub, stem) : '', recent };
  const kv = env.PRISM;
  const ck = kv ? 'wbc:' + VERSION + ':' + await hashKey([clip(b.qid, 120), stem, options.join('|'), answer, picked].join('#')) : null;
  const user = 'FACTS (the only medical content you may use):\n<<<\n' + facts + '\n>>>\nWrite the whiteboard script JSON now.';
  let last = 'upstream', best = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const o = Object.assign({}, opts, { angle: pick(verdict === 'right' ? RIGHT_ANGLES : WRONG_ANGLES, 1)[0], world: pick(WORLDS, 1)[0], closer: pick(CLOSER_ANGLES, 1)[0], doodle: pick(verdict === 'right' ? ['trophy', 'crown', 'brain', 'eyeroll', 'sweat'] : ['clown', 'facepalm', 'eyeroll', 'sweat'].concat(sensitive ? [] : ['skull']), 1)[0] });
    const sys = SYSTEM(o) + (attempt && !best ? '\nYour previous attempt broke the rules (bad JSON, a number not in FACTS, or a banned line). Follow the schema exactly and use only FACTS.' : attempt ? '\nYour previous attempt reused lines the student already heard. Write completely new jokes.' : '');
    const R = key ? await anthropic(env, sys, user) : await aiText(env, { system: sys, messages: [{ role: 'user', content: user }], max_tokens: 1100, temperature: 0.95, model: env.PRISM_WB_MODEL || (attempt === 1 && !best ? DEFAULT_AI_MODEL : BACKUP_AI_MODEL), budget: 24000 });
    if (R.err) { last = R.code || 'upstream'; if (R.code === 'quota') break; continue; }
    let v = null; try { const m = R.text.match(/\{[\s\S]*\}/); v = JSON.parse(m ? m[0] : R.text); } catch { console.log('wb json', R.text.slice(0, 200)); }
    const s = clean(v, facts, opts);
    if (!s) { last = 'malformed'; continue; }
    s.model = R.model || (key ? 'anthropic' : ''); s.angle = o.angle;
    const stale = freshen(s, recent, verdict);
    if (!best || stale < best.stale) best = { s, stale };
    if (!stale) break;
  }
  if (best) {
    const s = patch(best.s, recent, verdict);
    if (opts.sensitive && (SENS.test(s.heading) || DARK.test(s.heading))) s.heading = opts.heading;
    if (ck) { try { await kv.put(ck, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 30 }); } catch {} }
    return json(200, { script: s, verdict, fresh: true });
  }
  // AI unavailable: fall back to the last good script for this question+choice, with a pool opener so it still varies.
  if (ck) { try { const hit = await kv.get(ck, 'json'); if (hit) return json(200, { script: patch(hit, recent.concat([hit.beats[0].say]), verdict), verdict, cached: true }); } catch {} }
  if (last === 'quota' || last === 'timeout' || last === 'upstream') return json(200, { script: template(Object.assign({}, opts, { options, answer, picked, explain, topic, sub })), verdict, template: last });
  return json(last === 'quota' ? 503 : 502, { error: last === 'quota' ? 'The free AI allowance for today is used up.' : 'Prism could not draw this one. Try again.', code: last });
}
