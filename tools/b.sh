set -e; npx tsc --noEmit; npx vite build --mode test --outDir dist-test 2>&1 | grep -E 'error|index-.*js'
