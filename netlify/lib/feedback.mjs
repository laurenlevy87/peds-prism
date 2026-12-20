// Peds Prism anonymous survey: shared options + validation. Storage = Netlify Blobs (pp-feedback).
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const OPTS = {
  who: ['PGY-1', 'PGY-2', 'PGY-3', 'Fellow', 'Practicing pediatrician', 'Other'],
  exam: ['Initial certifying exam', 'MOC / MOCA-Peds', 'Other'],
  uses: ['UWorld-style qbank', 'PREP / ABP', 'Pediatric Board Review', 'Case Files / books', 'Anki / flashcards', 'Videos / podcasts', 'Nothing yet', 'Other'],
  pay: ['Nothing', 'About $10-15 per month', 'About $79-99 per year', 'One-time $99-149 board-year pass', 'Other'],
  feats: ['Board-style question bank', 'MOC / MOCA-Peds questions', 'Full-length timed mock exams', 'Study schedule builder', 'Study tips and strategy', 'AI tutor chat', 'Flashcards with spaced repetition', 'Interactive figures and diagrams', 'Guideline updates', 'Study-hours and progress tracking', 'Video lessons', 'Works offline', 'Other'],
};
export const LIMITS = { other: 120, missing: 1500, email: 254 };

export const fbStore = () => getStore({ name: 'pp-feedback', consistency: 'strong' });
export const fbRate = () => getStore({ name: 'pp-feedback-rate', consistency: 'strong' });
export const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
// Light guard so the survey never becomes a place for patient or personal identifiers.
const looksSensitive = t => /\b\d{3}-\d{2}-\d{4}\b/.test(t) || /\d(?:[\s().-]*\d){8,}/.test(t) || /\b(mrn|medical record|date of birth|dob)\b/i.test(t);
const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e) && e.length <= LIMITS.email;

// returns { ok:true, rec } or { ok:false, error }
export function validate(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { ok: false, error: 'Something went wrong. Please try again.' };
  if (b.website) return { ok: false, error: 'Something went wrong. Please try again.' }; // honeypot
  const one = (k) => { const v = clean(b[k], 80); return OPTS[k].includes(v) ? v : ''; };
  const many = (k) => { const a = Array.isArray(b[k]) ? b[k] : []; return [...new Set(a.map(x => clean(x, 80)).filter(x => OPTS[k].includes(x)))]; };
  const rec = {
    who: one('who'), exam: one('exam'), uses: many('uses'), usesOther: clean(b.usesOther, LIMITS.other),
    pay: one('pay'), payOther: clean(b.payOther, LIMITS.other), feats: many('feats'), featsOther: clean(b.featsOther, LIMITS.other),
    missing: clean(b.missing, LIMITS.missing), email: clean(b.email, LIMITS.email).toLowerCase(),
  };
  if (rec.email && !validEmail(rec.email)) return { ok: false, error: 'That email does not look right. Fix it or leave it blank.' };
  for (const k of ['usesOther', 'payOther', 'featsOther', 'missing'])
    if (looksSensitive(rec[k])) return { ok: false, error: 'Please remove any numbers that look like IDs, phone numbers or dates of birth. This survey must not contain patient or personal health information.' };
  const any = rec.who || rec.exam || rec.uses.length || rec.usesOther || rec.pay || rec.payOther || rec.feats.length || rec.featsOther || rec.missing || rec.email;
  if (!any) return { ok: false, error: 'Answer at least one question, or just close this page.' };
  return { ok: true, rec };
}
