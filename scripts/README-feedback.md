# Peds Prism survey: how it works

- Form: in the app, Home banner "Help shape Peds Prism", Progress tab, and Account window > Feedback (`dist/feedback.js`, `dist/feedback.css`).
- Submit: `POST /api/feedback` (`netlify/functions/feedback.mjs`, validation in `netlify/lib/feedback.mjs`). Responses go to the Netlify Blobs store `pp-feedback`, one JSON per response. Per-IP limit of 5 per day, using a salted hash kept in the separate store `pp-feedback-rate` (never saved with the response).
- Read/delete: `/api/feedback-admin` needs header `x-admin-key` equal to the Netlify env var `FEEDBACK_ADMIN_KEY` (all contexts). The key lives only in Netlify.
- View results (from /workspace/peds-prism, Netlify CLI logged in): `node scripts/feedback-summary.mjs` (also `--csv`, `--json`, `--delete <id>`).
- Rotating the key: `netlify env:set FEEDBACK_ADMIN_KEY <new>`, then redeploy.
