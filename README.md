# Peds Prism

Peds Prism is a web app (PWA) for ABP General Pediatrics board preparation, built for Lauren Levy, MD. It follows the ABP content outline and includes an AI tutor, practice questions, flashcards, interactive figures, narrated videos, and a Studio for uploads, quizzes and study plans, with free accounts.

- **Live (Cloudflare Pages):** https://peds-prism.pages.dev

Peds Prism is for medical education only and is not medical advice. It is not affiliated with or endorsed by the American Board of Pediatrics, UWorld, or Pediatric Board Review.

## Repository layout

- `dist/`: the static site (HTML, JS, CSS, data, figures).
- `functions/`: Cloudflare Pages Functions (accounts, sync, tutor, studio, whiteboard, voice).
- `tests/`: automated tests.
- `scripts/`, `figpipeline/`, `printgen/`: build tools for questions, figures and printables.

## Tests

Requires Node 22 or newer (tested with Node 24).

```bash
node tests/whiteboard.test.mjs  # whiteboard script validator
node tests/speak.test.mjs       # voice pronunciation normalization
```

`.github/workflows/tests.yml` runs both on every push to `main` and every pull request. `tests/api.test.mjs` needs a local `wrangler pages dev` server plus `.dev.vars` (not committed), and `tests/live-smoke.mjs` runs against a live deployment.

The live site is deployed separately to Cloudflare Pages. This repository does not deploy anything.

## Copyright

© 2026 Lauren Levy, MD. All rights reserved.
