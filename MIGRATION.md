# Peds Prism: Netlify -> Cloudflare Pages migration

Why: the Netlify site is suspended (free credits exhausted until Nov 17). Cloudflare Pages (free plan) serves the same
static `dist/` and runs the API as Pages Functions. No frontend code changes except host-specific text (see "dist changes").

## 1. Inventory of the Netlify server side (all of it)

| Netlify piece | Path | What it does | Cloudflare port |
|---|---|---|---|
| `netlify/functions/auth.mjs` | `/api/auth/{me,signup,login,logout,delete}` | accounts, cookie sessions, account deletion | `functions/api/auth/[action].js` |
| `sync.mjs` | `/api/sync` GET/PUT | per-user snapshot (ls, meta, sets), `ifAt` optimistic lock -> 409 | `functions/api/sync.js` |
| `admin.mjs` | `/api/admin/comp` POST | owner grants free access | `functions/api/admin/comp.js` |
| `feedback.mjs` | `/api/feedback` POST | anonymous survey, per-IP daily limit | `functions/api/feedback.js` |
| `feedback-admin.mjs` | `/api/feedback-admin` GET/DELETE | owner reads/deletes responses (`x-admin-key`) | `functions/api/feedback-admin.js` |
| `tutor.mjs` | `/api/tutor` POST | Anthropic proxy for the AI tutor | `functions/api/tutor.js` |
| `studio.mjs` | `/api/studio` POST | Anthropic proxy for Studio generation | `functions/api/studio.js` |
| `tts.mjs` | `/api/tts` GET/POST | optional natural voice (OpenAI / ElevenLabs) | `functions/api/tts.js` |
| `netlify/lib/core.mjs`, `lib/feedback.mjs` | shared | storage, hashing, sessions, origin check, survey validation | `functions/_lib/core.js`, `_lib/feedback.js` |

Netlify Blobs stores -> Workers KV (one namespace `PRISM`, key prefix = store name):

| Blobs store | KV prefix | Content |
|---|---|---|
| `pp-users` | `users:` | `u_<sha256(email)[:40]>` -> `{email,name,pw,created,comp,agreedAt}` |
| `pp-sessions` | `sessions:` | sha256(token) -> `{uk,exp}`; KV `expirationTtl` = 30 days |
| `pp-sync` | `sync:` | user key -> snapshot (up to 6 MB; KV allows 25 MB) |
| `pp-feedback` | `feedback:` | `<yyyymmddhhmmss>-<hex8>` -> response |
| `pp-feedback-rate` | `fbrate:` | salted-IP-hash/day -> count, TTL 25 h |

Config (`netlify.toml`): publish `dist`; no-cache headers for `/`, `/index.html`, `/sw.js`, `*.js`, `*.css` -> `dist/_headers`;
`/welcome` -> index rewrite -> `dist/_redirects` (now a 302 to `/`; Pages strips `.html`); `404.html` added (it disables Pages' SPA fallback so unknown paths 404 as on Netlify).
Netlify-only: `export const config`, `context.ip` (-> `cf-connecting-ip`), `getStore`, Netlify AI-gateway comment in tts.

Environment variable NAMES used by the code (no values here):
`ANTHROPIC_API_KEY` (secret, tutor+studio), `FEEDBACK_ADMIN_KEY` (secret, >= 24 chars), `OWNER_EMAILS` (comma list; enables `/api/admin/comp`),
`PRISM_MODEL`, `PRISM_STUDIO_MODEL`, `OPENAI_TTS_KEY` / `OPENAI_API_KEY` / `OPENAI_BASE_URL`, `ELEVENLABS_API_KEY`, `PRISM_TTS_VOICE`, `PRISM_TTS_MODEL`,
new: `ALLOWED_ORIGINS` (extra allowed origins, comma list), `ANTHROPIC_BASE_URL` (test override only).
On Netlify only `ANTHROPIC_API_KEY` and `FEEDBACK_ADMIN_KEY` were actually set.

## 2. Behaviour differences to know about

* **Passwords**: Netlify used scrypt (not available in the Workers WebCrypto, and scrypt N=16384 is too slow for the free 10 ms CPU limit).
  New hashes are PBKDF2-SHA256, 100,000 iterations (the Workers maximum), stored `pbkdf2$100000$salt$hash`.
  Old `scrypt$...` hashes are still verified best effort (via `node:crypto`, `nodejs_compat`) and silently upgraded on the next login.
  If legacy verification is too slow on the free plan, that user just uses a password reset (not built; ask me) - there are no real legacy users today (both are @example.com test accounts).
* **Origin/CSRF allowlist** accepts: same origin, `*.peds-prism.pages.dev`, the old Netlify URLs, localhost, plus `ALLOWED_ORIGINS`. A custom domain therefore works with no code change when it is the serving origin.
* **KV is eventually consistent** (reads in another region may lag a write by up to ~60 s). Sessions and the `ifAt` sync lock are the only places this matters; practically a user stays in one region. Swap `store()` in `_lib/core.js` for D1/Durable Objects if strict locking is ever needed.
* **Rate limits** (login, sync, tutor) are per Worker isolate in memory, same as Netlify's per-instance maps. Add Cloudflare's WAF rate-limit rule (free plan has 1) for hard limits.
* Tutor/studio: the 9.7 s abort is kept; waiting on the upstream fetch does not count as CPU time on Workers.
* Pages Functions free plan: 100,000 requests/day, 10 ms CPU/request, KV 100k reads + 1k writes/day. Sync PUTs are the heaviest write path (1k/day limit across all users): fine for one user, revisit past ~50 daily active users or pay $5/mo.

## 3. dist changes (only host-specific)
* `settings.js`: calendar-ICS description uses `location.origin` instead of the hard-coded netlify URL; privacy blurb says Cloudflare. (ICS UID is intentionally unchanged so reminders already imported don't duplicate.)
* `privacy.html`: processor list says Cloudflare instead of Netlify.
* `index.html`: removed an injected "hosted on Netlify" HTML comment.
* `sw.js`, `manifest.webmanifest`: unchanged. `updates.json` release-note `url` now points at https://peds-prism.pages.dev/ (fixed in sw v55).

## 4. Data export / import
Export (done, private): `/workspace/peds-prism-data-export/` (chmod 700; one `<key>.json` per blob + `<store>.keys`). Contains only 2 @example.com test accounts, 1 trivial sync snapshot, 4 feedback rows, 3 sessions, 5 rate counters. There is no real user data.
Import: `node scripts/import-data.mjs` (prints counts only; skips @example.com users and sessions by default; `--include-example`, `--sessions`, `--run --namespace-id <id>` or `--run --local`).

## 5. Run / test locally (needs Node >= 22 for current wrangler)
```
npm install
npx wrangler pages dev dist --port 8788 --kv PRISM --binding ANTHROPIC_API_KEY=test --binding ANTHROPIC_BASE_URL=http://localhost:9999 --binding OWNER_EMAILS=owner@example.com
node tests/api.test.mjs     # 36 checks, starts its own mock Anthropic on :9999
```

## 6. Go live (production) - not done yet
```
cd /workspace/peds-prism-cf   # Node 22+
# secrets (production env). Enter ANTHROPIC_API_KEY yourself: Netlify masks it, it cannot be exported.
npx wrangler pages secret put ANTHROPIC_API_KEY  --project-name peds-prism
sed -n 's/^FEEDBACK_ADMIN_KEY=//p' .dev.vars | tr -d '\n' | npx wrangler pages secret put FEEDBACK_ADMIN_KEY --project-name peds-prism
# optional: OWNER_EMAILS (your login email, as a plain text var in the dashboard), OPENAI_TTS_KEY, ELEVENLABS_API_KEY
npx wrangler pages deploy dist --project-name peds-prism --branch main     # production -> https://peds-prism.pages.dev
```
Custom domain: Pages project -> Custom domains (domain must be on Cloudflare DNS, or add a CNAME at your registrar). After changing the serving URL, iPhone users must re-add the app to the Home Screen (new origin = new install, new login, local data is per origin).

## Go-live status (2026-10-27) and AI fallback

- Production: https://peds-prism.pages.dev (Pages project `peds-prism`, branch `main`). Secrets set: `FEEDBACK_ADMIN_KEY`.
- **Tutor/Studio AI**: if the `ANTHROPIC_API_KEY` secret exists, Anthropic is used (unchanged). If not, requests fall back to **Cloudflare Workers AI** via the `AI` binding (free daily allowance, ~10k neurons/day). Default model `@cf/openai/gpt-oss-120b`, backup `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (used when the primary errors or is empty). Override with the plain var `PRISM_AI_MODEL` (disables the backup). Workers AI answers get an extra instruction so plain-text tutor answers end with a check question. `studio` photo transcription (OCR) still needs the Anthropic key.
- **TTS**: with no TTS key `/api/tts` reports `provider:null` / 501 and the app uses device voices.
- When the real tutor key arrives: `printf %s "$PEDS_PRISM_TUTOR_KEY" | npx wrangler pages secret put ANTHROPIC_API_KEY --project-name peds-prism` (takes effect on the next deployment; run the deploy script).
- Deploy: `/workspace/deploy_prism_cf.sh` (deploys `dist` to production and md5-checks the live files).
