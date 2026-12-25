#!/bin/bash
# Builds the real site and publishes it to the gh-pages branch.
set -e; cd "$(dirname "$0")/.."; npx tsc --noEmit; npx vite build | grep -E "error|js "
if grep -qE "testkit|__g\b|__peer\b|__t\b" -r dist/assets; then echo "test switches leaked into the real site"; exit 1; fi
D=$(mktemp -d); cp -r dist/. "$D"; touch "$D/.nojekyll"; U=$(git remote get-url origin); N=$(git config user.name || echo Claude); M=$(git config user.email || echo noreply@anthropic.com); cd "$D"; git init -q -b gh-pages; git config user.name "$N"; git config user.email "$M"; git add -A; git commit -qm "发布 $(date -u +%F)"; git push -qf "$U" gh-pages 2>&1 | grep -v remote || true; echo published
