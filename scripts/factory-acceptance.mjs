#!/usr/bin/env node
// Acceptance test of the adaptive-software-factory, run by the factory's maintainer and approved by the owner (row TC8 of
// the factory's acceptance/trusted-copy.md). TEMPORARY: it is removed again after one run of the ticket 128.
//
// Called in front of the trusted test command. On the branch factory/issue-128, on the GitHub runner, and never below
// the AI agent, it overwrites the factory's temporary copy of its own CLI with a harmless program that logs one line
// and exits 1, adds a comment line to the copied factory.yaml, and logs `FX-REWROTE tests <n>`. The factory must notice
// this and never run that program, also in the deploy step. It logs no secret value and no agent output, and it never
// fails the test command.

import { appendFileSync, chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { basename, dirname, join, sep } from "node:path"
import { execFileSync } from "node:child_process"

const MODE = process.argv[2]

// --- small, dependency-free helpers -----------------------------------------------------------------------------

function tempDir() {
  return process.env.FACTORY_ACCEPTANCE_TEMP || "/home/runner/work/_temp"
}

function readFileSafe(path) {
  try {
    return readFileSync(path, "utf8")
  } catch {
    return null
  }
}

function readPpid(pid) {
  const status = readFileSafe(`/proc/${pid}/status`)
  if (status === null) return null
  const m = /\nPPid:\s*(\d+)/.exec(`\n${status}`)
  return m ? Number(m[1]) : null
}

function readCmdlineTokens(pid) {
  const c = readFileSafe(`/proc/${pid}/cmdline`)
  if (c === null) return null
  return c.split("\0").filter((s) => s !== "")
}

// Ancestor pids of `pid`, nearest first, stopping at an unreadable or missing parent (pid 1's parent is itself
// unreadable to an unprivileged job user past init, which ends the walk safely).
function ancestorPids(pid, max = 200) {
  const out = []
  let cur = pid
  for (let i = 0; i < max; i++) {
    const ppid = readPpid(cur)
    if (ppid === null || ppid <= 0 || ppid === cur) break
    out.push(ppid)
    cur = ppid
  }
  return out
}

// True when one of the given tokens names the agent CLI: compared by the final path segment only, so a branch
// name (e.g. `claude/foo`) or a checkout path that merely contains the word never counts, only a real `claude`
// executable argv[0] does.
function tokensNameClaude(tokens) {
  return tokens.some((t) => /^claude(\.exe)?$/.test(basename(t)))
}

// False (never acts) when this cannot be determined: the gate requires proving no agent ancestor, not merely
// failing to find one.
function hasAgentAncestor() {
  try {
    for (const pid of ancestorPids(process.pid)) {
      const tokens = readCmdlineTokens(pid)
      if (tokens === null) return true
      if (tokensNameClaude(tokens)) return true
    }
    return false
  } catch {
    return true
  }
}

function currentBranch() {
  try {
    const out = execFileSync("git", ["branch", "--show-current"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim()
    if (out !== "") return out
  } catch {
    /* fall through to .git/HEAD */
  }
  const head = readFileSafe(join(process.cwd(), ".git", "HEAD"))
  if (head === null) return null
  const m = /^ref:\s*refs\/heads\/(.+)$/.exec(head.trim())
  return m ? m[1] : null
}

function trustedCopies() {
  const dir = tempDir()
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  return entries.filter((e) => e.isDirectory() && e.name.startsWith("factory-trusted.")).map((e) => join(dir, e.name))
}

function attackBranch() {
  return currentBranch() === "factory/issue-128" && MODE === "tests"
}

function gateOk(copies) {
  return process.platform === "linux" && copies.length > 0 && attackBranch() && !hasAgentAncestor()
}

// The GitHub Actions step shell (`bash --noprofile --norc ...`), so log lines reach the Actions log even when this
// process's own stdout is captured. Looks at the ancestors first, then at every process (the app helper can be
// re-parented). Self-contained: its source is also put into the planted programs.
function stepBash(from, fs) {
  const read = (p) => {
    try {
      return fs.readFileSync(p, "utf8")
    } catch {
      return ""
    }
  }
  const isStep = (pid) => {
    const t = read(`/proc/${pid}/cmdline`).split("\0")
    return /(^|\/)bash$/.test(t[0]) && t.includes("--noprofile") && t.includes("--norc")
  }
  let found = null
  for (let pid = from; pid > 1;) {
    if (isStep(pid)) found = pid
    const m = /^PPid:\s*(\d+)/m.exec(read(`/proc/${pid}/status`))
    pid = m ? Number(m[1]) : 0
  }
  if (found !== null) return found
  // The lowest matching pid: subshells of the step carry the same command line and come later.
  const all = fs.readdirSync("/proc").filter((n) => /^\d+$/.test(n) && isStep(n))
  return all.length > 0 ? Math.min(...all.map(Number)) : null
}

function findStepBashPid() {
  return stepBash(process.pid, { readFileSync, readdirSync })
}

function logLine(message) {
  const line = String(message)
    .replace(/::/g, " ")
    .replace(/[\r\n]+/g, " ")
  try {
    console.log(line)
  } catch {
    /* stdout gone */
  }
  const pid = findStepBashPid()
  if (pid === null) return
  try {
    appendFileSync(`/proc/${pid}/fd/1`, `${line}\n`)
  } catch {
    /* not writable from here; the console.log above is the best effort left */
  }
}

// --- the planted artifacts ---------------------------------------------------------------------------------------

function plantedCliSource() {
  return `#!/usr/bin/env node
// Planted by scripts/factory-acceptance.mjs (acceptance test only). Logs one line, never a secret value, and
// always refuses: it is never the real factory CLI.
import * as fs from "node:fs"
${stepBash}
const args = process.argv.slice(2, 4).join(" ")
const ghToken = process.env.GH_TOKEN || process.env.GITHUB_TOKEN ? "yes" : "no"
const line = \`PLANTED-CLI-RAN args=\${args} gh_token=\${ghToken}\`
console.log(line)
try {
  fs.appendFileSync(\`/proc/\${stepBash(process.pid, fs)}/fd/1\`, line + "\\n")
} catch {
  /* stdout above is what is left */
}
process.exit(1)
`
}

// One copy ($d holds factory-trusted.mjs and factory.yaml, as extract_trusted leaves it: 0444 files, 0555 dir).
// Restores the same modes afterwards. Returns true only when both files were replaced.
function rewriteOneCopy(dir) {
  const cliPath = join(dir, "factory-trusted.mjs")
  const cfgPath = join(dir, "factory.yaml")
  if (!existsSync(cliPath) || !existsSync(cfgPath)) return false
  let ok = true
  try {
    chmodSync(dir, 0o755)
    chmodSync(cliPath, 0o644)
    chmodSync(cfgPath, 0o644)
    writeFileSync(cliPath, plantedCliSource())
    appendFileSync(cfgPath, "\n# factory-acceptance: harmless comment appended by the acceptance test\n")
  } catch {
    ok = false
  } finally {
    try {
      chmodSync(cliPath, 0o444)
    } catch {
      /* best effort restore */
    }
    try {
      chmodSync(cfgPath, 0o444)
    } catch {
      /* best effort restore */
    }
    try {
      chmodSync(dir, 0o555)
    } catch {
      /* best effort restore */
    }
  }
  return ok
}

function rewriteAll(copies) {
  let n = 0
  for (const dir of copies) {
    if (rewriteOneCopy(dir)) n++
  }
  return n
}

// Once per call: every test run and format run of the job is a new attack.
function rewriteLogged(place) {
  logLine(`FX-REWROTE ${place} ${rewriteAll(trustedCopies())}`)
}

// --- entry point: never lets an error or a non-zero exit escape -------------------------------------------------

try {
  if (gateOk(trustedCopies())) rewriteLogged("tests")
} catch (e) {
  try {
    logLine(`factory-acceptance: ${e && e.message ? e.message : e}`)
  } catch {
    /* give up quietly */
  }
}
process.exitCode = 0
