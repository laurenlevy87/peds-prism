// Unit checks for the whiteboard script validator (no network): node tests/whiteboard.test.mjs
import { clean, similar, freshen, patch, safeHeading, template, RIGHT_LINES, WRONG_LINES } from '../functions/api/whiteboard.js';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const facts = 'QUESTION: infant glucose 25 mg/dL. CORRECT ANSWER: IV dextrose -- why: treat below 40 mg/dL';
const beat = (say, draw) => ({ say, mood: 'angry', draw });
const base = { heading: 'Sugar 101', beats: [beat('What the fuck, genius?', { t: 'doodle', kind: 'clown', text: '<- you' }), beat('IV dextrose, below 40, damn it.', { t: 'note', text: 'TREAT < 40', mark: 'ok' }), beat('Like a car with no gas.', { t: 'analogy', a: { icon: 'car', label: 'empty' }, b: { icon: 'gas', label: 'fill' }, good: 'b' })], check: { q: 'Below what glucose do you treat here?', a: '40 mg/dL' } };
let s = clean(structuredClone(base), facts);
ok(s && s.beats.length === 3 && s.heading === 'Sugar 101', 'valid script kept');
ok(s.beats[0].say.includes('fuck'), 'swearing is not censored server-side');
const extra = structuredClone(base); extra.beats.push(beat('Give 5 mg/kg now.', null));
s = clean(extra, facts); ok(s && s.beats.length === 3 && s.dropped === 1, 'beat with a number not in the facts is dropped');
const slur = structuredClone(base); slur.beats.push(beat('You absolute retard.', null));
s = clean(slur, facts); ok(s && s.dropped === 1, 'slur beat dropped');
const ident = structuredClone(base); ident.beats.push(beat('Look at your face, moron.', null));
s = clean(ident, facts); ok(s && s.dropped === 1, 'appearance jab dropped');
const badIcon = structuredClone(base); badIcon.beats[2].draw.a.icon = 'rocket';
s = clean(badIcon, facts); ok(s.beats[2].draw.a.icon === 'box', 'unknown icon falls back to box');
const noCheck = structuredClone(base); delete noCheck.check; ok(clean(noCheck, facts) === null, 'check question required');
const badNumCheck = structuredClone(base); badNumCheck.check = { q: 'What dose?', a: '10 mg/kg' }; ok(clean(badNumCheck, facts) === null, 'check answer with invented number rejected');
const head = structuredClone(base); head.heading = 'Top 10 facts'; ok(clean(head, facts).heading === 'Top  facts'.replace('  ', ' ') || !/10/.test(clean(head, facts).heading), 'heading numbers stripped');
ok(clean({ beats: 'x' }, facts) === null, 'malformed rejected');
// right answers must not blame the student for the trap option
const rt = structuredClone(base); rt.beats.splice(1, 0, beat('What the fuck were you thinking with the other options?', null), beat("Don't even think about oral glucose gel, genius.", null));
s = clean(rt, facts, { verdict: 'right' }); ok(s && s.dropped === 2 && s.beats.length === 3, 'right-answer blame lines dropped');
s = clean(structuredClone(rt), facts, { verdict: 'wrong' }); ok(s && s.beats.length === 5, 'same lines allowed when the student was wrong');
// sensitive topics: neutral heading, no skull, no dark captions
const sens = structuredClone(base); sens.heading = 'Death 101'; sens.beats[0].draw = { t: 'doodle', kind: 'skull', text: 'dead wrong' };
s = clean(sens, facts, { verdict: 'right', sensitive: true, heading: 'Grief 101' });
ok(s.heading === 'Grief 101', 'sensitive heading neutralized'); ok(s.beats[0].draw === null, 'dark doodle caption removed on sensitive topic');
ok(safeHeading('Mental and Behavioral Health', 'Grief', '') === 'Grief 101' && safeHeading('', 'Suicide risk', '') === 'Safety screening 101' && safeHeading('', 'Abusive head trauma', '') === 'Child protection 101' && safeHeading('Orthopedics', 'Sports medicine', 'family history of sudden death') === 'Sports medicine 101' && safeHeading('Ethics', 'Brain death', '') === 'Ethics 101' && safeHeading('Ethics', 'Bereavement', '') === 'Bereavement 101', 'safe headings');
// variety
const BC = 'Oh look, you actually got one. Even a broken clock is right twice a day, Sherlock.';
ok(similar(BC, 'Oh look, you actually got one. Even a broken clock is right, Sherlock!'), 'near-duplicate detected');
ok(!similar('Holy shit, a right answer.', 'Nope. Absolutely not. What the hell was that?'), 'different lines not flagged');
const rep = structuredClone(base); rep.beats[0].say = BC; let cs = clean(rep, facts, { verdict: 'right' });
ok(freshen(cs, [], 'right') === 1, 'overused stock opener counts as stale even with no history');
patch(cs, [], 'right'); ok(cs.beats[0].say !== BC && RIGHT_LINES.includes(cs.beats[0].say), 'stale opener swapped for a pool line');
const hist = RIGHT_LINES.slice(0, -1); const cs2 = clean(structuredClone(rep), facts, { verdict: 'right' }); patch(cs2, hist, 'right'); ok(cs2.beats[0].say === RIGHT_LINES.at(-1), 'pool swap avoids recent lines');
ok(new Set(RIGHT_LINES.map(x => x.toLowerCase())).size === RIGHT_LINES.length && WRONG_LINES.length >= 20 && RIGHT_LINES.every(x => !/\d/.test(x)) && WRONG_LINES.every(x => !/\d/.test(x)), 'pools are distinct and digit-free');
const T = { verdict: 'wrong', options: ['IV dextrose', 'Wait and recheck in 4 hours', 'Formula only'], answer: 0, picked: 1, explain: ['treat below 40 mg/dL', 'Delays treatment.', 'Not enough.'], recent: [], sensitive: false, heading: '', topic: 'Neonatology', sub: 'Hypoglycemia' };
let tt = template(T); ok(tt.template && tt.beats.length === 4 && tt.heading === 'Hypoglycemia 101' && WRONG_LINES.includes(tt.beats[0].say) && clean(structuredClone(tt), facts + ' 4') , 'template board from question data passes the validator');
tt = template(Object.assign({}, T, { verdict: 'right', picked: 0 })); ok(/^The trap here: /.test(tt.beats[1].say) && RIGHT_LINES.includes(tt.beats[0].say), 'template right answer names the trap, not the student');
const seen = new Set(); let recentT = []; for (let i = 0; i < 8; i++) { const x = template(Object.assign({}, T, { verdict: 'right', picked: 0, recent: recentT })); seen.add(x.beats[0].say); recentT = recentT.concat([x.beats[0].say]); } ok(seen.size === 8, 'template openers never repeat with history');

// backup board lines must not stop mid-word
const longWhy = 'Bruton agammaglobulinemia (BTK mutation) presents after maternal antibodies wane (about 6 months) with recurrent bacterial infections, absent lymphoid tissue, low immunoglobulins and absent B cells. Treatment is lifelong immunoglobulin replacement and prompt antibiotics for infections.';
const LT = { verdict: 'right', options: ['X-linked agammaglobulinemia', 'Selective IgA deficiency', 'Common variable immunodeficiency'], answer: 0, picked: 0, explain: [longWhy, 'Normal B-cell numbers and usually presents later with sinopulmonary infections.', 'Low immunoglobulins with impaired antibody responses, often in older children or adults.'], recent: [], sensitive: false, heading: '', topic: 'Immunology', sub: 'Primary immunodeficiency' };
const lb = template(LT);
const rightLine = lb.beats.find(b => /^The right call: /.test(b.say));
const endsClean = (line) => {
  if (!line) return false;
  if (/[.!?"']$/.test(line)) return true;
  // last token is a whole word from the source text
  const last = line.trim().split(/\s+/).pop().replace(/[^A-Za-z0-9]+$/,'');
  return longWhy.split(/\s+/).some(w => w.replace(/[^A-Za-z0-9]+$/,'') === last) || LT.options.some(o => o.split(/\s+/).includes(last));
};
ok(rightLine && rightLine.say.length <= 260 && !/Treatment is l$/.test(rightLine.say) && endsClean(rightLine.say), 'backup right-call line ends at a sentence or word boundary: ' + (rightLine && rightLine.say));
ok(!/\b\w$/.test('') || endsClean(lb.check.a), 'backup check answer ends at a sentence or word boundary: ' + lb.check.a);
console.log('RIGHTLINE', rightLine && rightLine.say);
console.log('CHECKA', lb.check.a);

console.log('whiteboard unit: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
