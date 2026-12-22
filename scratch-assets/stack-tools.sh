set -euo pipefail
DIRS=""
add() {
  if [ -z "$2" ] || [ ! -x "$2" ]; then echo "::error::stack.tools: $1 was not found after its setup step"; exit 1; fi
  DIRS="${DIRS:+$DIRS:}${2%/*}"
}
add node "$(command -v node || true)"
echo "FACTORY_TOOL_DIRS=$DIRS" >> "$GITHUB_ENV"
