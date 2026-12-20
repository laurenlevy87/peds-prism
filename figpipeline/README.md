# Figure pipeline (textbook-quality figures)

Pilot: fetal circulation. Reuse for every figure.

## Look (style guide)
Soft-shaded professional medical-textbook illustration; warm neutral/sepia anatomy on a plain WHITE background; no text, labels,
arrows, or red/blue colour-coding in the art (oxygenation colour is drawn in code, so it can change by state). Prompt prefix:

> Professional medical textbook illustration, soft-shaded, clean linework, neutral warm sepia anatomy, plain white background, no text, no labels, no arrows, no red or blue colour coding, anatomically accurate, single subject centred with margin around it.

Then one sentence for the subject. Generate 3 to 5 candidates, reject any with wrong anatomy or stray text. For coloured/labelled drafts
use `reference_image_paths` to redraw as neutral. Avoid "transparent/cutaway" wording (content policy); say "chest and abdomen opened".

## Steps per figure
1. Generate base art -> `figpipeline/src/<name>.jpg` (about 864x1152 or 1024x1024).
2. `python3 figpipeline/optimize.py` -> `dist/fig/<name>.webp`, each <=150KB (Pillow quality 82 -> 60, width ladder).
3. Trace landmarks on a grid overlay (pixel coords in the image's own space).
4. Author `figpipeline/manifests/<id>.py` (images, pins: id, name, target `at`, margin `badge`, text or per-state text dict, `after`, `rv` review flag)
   -> run it to write `dist/fig/<id>.json` (pixels are converted to %).
5. Write a small `art-<group>.js` using `PA.manifestFig(id,'/fig/<id>.json?v=N',M=>spec)`; `draw(st)` returns SVG of vessel ribbons / arrows / shunt markers
   using `PA.vs`, `PA.ch`, `PA.sat` over the image coordinate space; pins come from the manifest.
6. `python3 figpipeline/check.py` (sizes, dims, alt text, pin bounds, badge crowding at 390px, crossing leaders, text length).
7. Deploy via `/workspace/deploy_prism_cf.sh`, then `python3 figpipeline/check_dom.py <id>` (live 390px overflow + badge overlap, light and dark).
8. Bump `prism-vN` in sw.js and the `?v=` params.

## Manifest schema
`{id, version, style, images:{k:{src,w,h,alt,prompt}}, views:{v:{img:k, pins:[{id,n,at:[x%,y%],badge:[x%,y%],t,after,rv}]}}}`
`t` is a string or `{state:text,_:default}`. `rv:1` shows a "clinician review pending" flag on the card.

## Conventions
- Pins: badge column in the white margin, spacing >= 2.6 badge radii, order top to bottom; max about 14 per view. Key list sits under the figure.
- Images load only when the figure opens (not precached; the service worker caches them on first view).
- Dark mode: art sits on a white plate; leader colours are fixed.

## Cost / time (measured on the pilot)
About 3 to 8 image generations per base image (rejects included), about 20 to 40 s each; 1 to 2 hours of tracing + manifest writing per figure by hand,
about 30 min if vessel paths are reused. Output 50 to 140KB WebP per image. Tracing is the bottleneck, not generation.
