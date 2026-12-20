#!/bin/bash
# usage: deploy_prism_cf.sh  -- deploy peds-prism-cf/dist to Cloudflare Pages PRODUCTION, then md5-check live vs dist.
# Needs CLOUDFLARE_API_TOKEN/CLOUDFLARE_ACCOUNT_ID (or a wrangler login) in the environment. Does not touch Netlify.
export PATH=/workspace/tools/node_modules/node/bin:$PATH
U=${LIVE_URL:-https://peds-prism.pages.dev}
cd /workspace/peds-prism-cf || exit 1
npx wrangler pages deploy dist --project-name peds-prism --branch main --commit-dirty=true || { echo DEPLOY FAILED; exit 1; }
sleep 8
echo "live sw: $(curl -s -L "$U/sw.js" | grep -o 'prism-v[0-9]*' | head -1)"
cd dist; bad=0; n=0
for f in $(find . -type f ! -name '_headers' ! -name '_redirects' ! -name '404.html' | sed 's|^\./||'); do
  n=$((n+1)); a=$(md5sum "$f" | cut -d' ' -f1)
  b=$(curl -s -L -H 'Cache-Control: no-cache' "$U/$f?cb=$RANDOM" | md5sum | cut -d' ' -f1)
  [ "$a" != "$b" ] && { echo MISMATCH $f; bad=$((bad+1)); }
done
echo "checked=$n mismatches=$bad"; [ $bad -eq 0 ]
