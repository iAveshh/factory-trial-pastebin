set -euo pipefail
cd "$RUNNER_TEMP"
if ! npm install --prefix "$RUNNER_TEMP/factory-tools" --no-audit --no-fund playwright@1.65.2 \
  || ! "$RUNNER_TEMP/factory-tools/node_modules/.bin/playwright" install --with-deps chromium; then
  rm -rf -- "${RUNNER_TEMP:?}/factory-tools"
  echo "::warning::the reviewer's browser (Playwright 1.65.2) could not be installed; the AI review takes no screenshots in this run"
fi
