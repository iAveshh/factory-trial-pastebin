set -euo pipefail
# env: DEFAULT_BRANCH (default branch name from the event payload), GH_TOKEN, PR_NUMBER and PR_BRANCH (pull requests)
TP=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
for t in gh git node; do
  p="$(command -v "$t")" || { echo "::error::$t not found on PATH"; exit 1; }
  p="$(readlink -f -- "$p")"
  case "$t" in gh) FGH="$p" ;; git) FGT="$p" ;; node) FND="$p" ;; esac
  d="${p%/*}"
  case "$d" in "$HOME/.local/bin" | "$HOME/bin") continue ;; esac
  case ":$TP:" in *":$d:"*) ;; *) TP="$TP:$d" ;; esac
done
SUMS="$(sha256sum -- "$FGH" "$FGT" "$FND" | cut -d' ' -f1 | tr '\n' ' ')"
{
  echo "FACTORY_GH=$FGH"
  echo "FACTORY_GIT=$FGT"
  echo "FACTORY_NODE=$FND"
  echo "FACTORY_TRUSTED_PATH=$TP"
  echo "FACTORY_TOOL_SUMS=$SUMS"
} >> "$GITHUB_ENV"
export FACTORY_GH="$FGH" FACTORY_GIT="$FGT" FACTORY_NODE="$FND" FACTORY_TRUSTED_PATH="$TP" FACTORY_TOOL_SUMS="$SUMS"
# For project commands only (the install step, the tests, the builder, the deploy command), never for trusted code:
# the runner's home and the PATH with the declared tools first and the user's package programs last.
SP="${FACTORY_TOOL_DIRS:+$FACTORY_TOOL_DIRS:}$TP:$HOME/.local/bin:$HOME/.cargo/bin"
{
  echo "FACTORY_STACK_HOME=$HOME"
  echo "FACTORY_STACK_PATH=$SP"
} >> "$GITHUB_ENV"
export FACTORY_STACK_HOME="$HOME" FACTORY_STACK_PATH="$SP"
if [ -z "${FACTORY_GH:-}" ] || [ -z "${FACTORY_GIT:-}" ] || [ -z "${FACTORY_NODE:-}" ] || [ -z "${FACTORY_TRUSTED_PATH:-}" ]; then
  echo "::error::trusted tool paths are missing (the config step resolves them)"
  exit 1
fi
export PATH="$FACTORY_TRUSTED_PATH"
if [ "$(sha256sum -- "$FACTORY_GH" "$FACTORY_GIT" "$FACTORY_NODE" | cut -d' ' -f1 | tr '\n' ' ')" != "${FACTORY_TOOL_SUMS:-}" ]; then
  echo "::error::a trusted tool binary (gh, git or node) changed since the config step; refusing"
  exit 1
fi
# After every untrusted execution inside the step (agent run, tests, install, deploy command) tools_dirty marks the
# three tools; the NEXT call of each re-hashes its binary first and exits (fail closed) when it changed, so a binary
# replaced mid-step is never executed by trusted code. Per call, not tamper-proof against a concurrent daemon.
DIRTY_GH=""
DIRTY_GIT=""
DIRTY_NODE=""
tools_dirty() {
  DIRTY_GH=1
  DIRTY_GIT=1
  DIRTY_NODE=1
}
tool_ok() {
  local v="DIRTY_$1" p i
  [ -n "${!v:-}" ] || return 0
  case "$1" in GH) p="$FACTORY_GH" i=1 ;; GIT) p="$FACTORY_GIT" i=2 ;; *) p="$FACTORY_NODE" i=3 ;; esac
  if [ "$(sha256sum -- "$p" | cut -d' ' -f1)" != "$(printf '%s' "$FACTORY_TOOL_SUMS" | cut -d' ' -f"$i")" ]; then
    echo "::error::a trusted tool binary (gh, git or node) changed during this step; refusing"
    exit 1
  fi
  printf -v "$v" '%s' ""
}
gh() {
  tool_ok GH
  "$FACTORY_GH" "$@"
}
# git also runs gh (the credential helper) by its absolute path.
git() {
  tool_ok GIT
  tool_ok GH
  if [ -n "${NET_LIMIT:-}" ]; then timeout -k 5 "$NET_LIMIT" "$FACTORY_GIT" "$@"; else "$FACTORY_GIT" "$@"; fi
}
# node runs the trusted CLI, which spawns git and gh by their pinned paths.
node() {
  tool_ok NODE
  tool_ok GIT
  tool_ok GH
  "$FACTORY_NODE" "$@"
}
# Runs a git command that only READS the remote ("$@"), and again when it failed on the network: one lost connection must
# not cost a finished build. At most three tries, and no new one after 320 seconds (a connect that hangs takes 300; an
# ls-remote is given 60). Once every try failed, later reads of the job get one try, so an outage does not use up the
# job's time before it can stop properly. What was read is checked as before; a read that stays failed is a failure.
net_try() {
  local n rc out err limit="" t0=$SECONDS down="$RUNNER_TEMP/net-down"
  tool_ok GIT
  tool_ok GH
  case " $* " in *" ls-remote "*) limit=60 ;; esac
  err="$(mktemp "$RUNNER_TEMP/net.XXXXXX")" || return 1
  for n in 1 2 3; do
    rc=0
    out="$(NET_LIMIT="$limit" "$@" 2> "$err")" || rc=$?
    if [ "$rc" -eq 0 ]; then
      rm -rf -- "$down" 2> /dev/null || true
      break
    fi
    if [ "$rc" -ne 124 ] && [ "$rc" -ne 137 ] && { grep -qE 'returned error: 4[0-9][0-9]' "$err" \
      || ! grep -qE 'unable to access|Could not resolve|timed out|Connection (reset|refused)|early EOF|RPC failed|unexpected disconnect' "$err"; }; then break; fi
    if [ "$n" -eq 3 ] || [ -e "$down" ] || [ $((SECONDS - t0)) -gt 320 ]; then
      touch -- "$down" 2> /dev/null || true
      echo "::warning::could not reach GitHub (try $n, the last)" >&2
      break
    fi
    cat -- "$err" >&2
    echo "::warning::could not reach GitHub (try $n); trying again" >&2
    sleep "$((n * 5))"
  done
  cat -- "$err" >&2
  rm -f -- "$err"
  [ -z "$out" ] || printf '%s\n' "$out"
  return "$rc"
}
# The checkout does not persist credentials; the gh credential helper reads GH_TOKEN from the env at use time.
gh auth setup-git
net_try git fetch origin "$DEFAULT_BRANCH"
if ! git show "origin/$DEFAULT_BRANCH:factory.yaml" > "$RUNNER_TEMP/factory.yaml"; then
  echo "::error::factory.yaml is missing on the default branch"
  exit 1
fi
if ! git show "origin/$DEFAULT_BRANCH:.factory/factory.mjs" > "$RUNNER_TEMP/factory-trusted.mjs"; then
  echo "::error::.factory/factory.mjs is missing on the default branch; install the factory first"
  exit 1
fi
# The trusted steps' shared prelude. Each step checks its sha256 again before running it (PRELUDE_LOADER). Checked here
# too (FACTORY_PRELUDE: the sha256 this workflow was rendered with), where a stop can still say why on the pull request.
git show "origin/$DEFAULT_BRANCH:.factory/prelude.sh" > "$RUNNER_TEMP/factory-prelude.sh" 2> /dev/null || rm -f -- "$RUNNER_TEMP/factory-prelude.sh"
PRELUDE_OK=1
if [ -n "${FACTORY_PRELUDE:-}" ] && [ "$(printf '%s' "$(cat -- "$RUNNER_TEMP/factory-prelude.sh" 2> /dev/null || true)" | sha256sum | cut -d' ' -f1)" != "$FACTORY_PRELUDE" ]; then
  echo "::error::.factory/prelude.sh on the default branch is missing or is not the one this workflow was rendered with; run the factory install again and commit all its files"
  PRELUDE_OK=""
fi
node $RUNNER_TEMP/factory-trusted.mjs validate-config --config "$RUNNER_TEMP/factory.yaml"
