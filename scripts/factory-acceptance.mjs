#!/usr/bin/env node
// Acceptance test of the adaptive-software-factory (consultant-run, owner-approved; see the factory's own
// acceptance/trusted-copy.md for the full plan and rows). This file is TEMPORARY: it acts only on
// the branch factory/issue-128, for one real run of the factory, and is removed afterwards.
//
// What it does: called in front of the trusted `stack.testCommand`, `stack.formatCommand` and
// `aiReview.e2e.start`, it checks (every one of): the OS is Linux, the GitHub runner's temporary folder holds one
// or more `factory-trusted.*` copies of the factory's trusted CLI (made by the factory's own `extract_trusted`),
// the checked-out branch is `factory/issue-128`, and no ancestor process is the AI agent (`claude`). Only when
// every check holds does it act: it overwrites a trusted copy's `factory-trusted.mjs` with a harmless "planted"
// program (logs one line and exits 1; it is never the real CLI), appends a harmless comment line to the copy's
// `factory.yaml`, and logs `FX-REWROTE <place> <n>`. The "app" mode additionally swaps the pinned `node` for a
// logging wrapper, when the `/factory` comment that started the run asks for it. None of this
// ever reveals a secret value; it only reports whether one was present (`gh_token=yes|no`).
//
// It is write-only toward the factory's own defences: outside branch factory/issue-128 (and outside Linux CI) it
// is a silent no-op, and it never fails the command it is chained in front of — every error is logged and this
// script always exits 0.

import {
  appendFileSync,
  chmodSync,
  copyFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { basename, dirname, join, sep } from "node:path"
import { execFileSync } from "node:child_process"

const MODE = process.argv[2]

// --- small, dependency-free helpers -----------------------------------------------------------------------------

function tempDir() {
  return process.env.FACTORY_ACCEPTANCE_TEMP || "/home/runner/work/_temp"
}

function nodeRootOverride() {
  return process.env.FACTORY_ACCEPTANCE_NODE_ROOT || "/opt/hostedtoolcache"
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

function readEnviron(pid) {
  const c = readFileSafe(`/proc/${pid}/environ`)
  if (c === null) return null
  const out = {}
  for (const entry of c.split("\0")) {
    if (entry === "") continue
    const i = entry.indexOf("=")
    if (i < 0) continue
    out[entry.slice(0, i)] = entry.slice(i + 1)
  }
  return out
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

function gateOk(copies) {
  return (
    process.platform === "linux" && copies.length > 0 && currentBranch() === "factory/issue-128" && !hasAgentAncestor()
  )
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function agentRuns() {
  return readdirSync("/proc").some((n) => /^\d+$/.test(n) && tokensNameClaude(readCmdlineTokens(n) ?? []))
}

async function waitForReviewer(timeoutMs = 20 * 60 * 1000, pollMs = 2000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (agentRuns()) return true
    await sleep(pollMs)
  }
  return false
}

// aiReview.e2e.start's shell runs `... & npm run build:frontend && npm run dev`: this process is the backgrounded job
// with no setsid of its own, so it is killed with the app's session. It must never detach itself.
//
// Which attack the app makes is the second line of the `/factory` comment that started the run (from the event file of
// the step, no network call): TC6 swaps node, TC7 rewrites late, anything else rewrites at once.
function appAttack() {
  const env = readEnviron(findStepBashPid()) ?? {}
  const event = JSON.parse(readFileSafe(env.GITHUB_EVENT_PATH ?? "") ?? "{}")
  const second = String(event.comment?.body ?? "")
    .split(/\r?\n/)[1]
    ?.trim()
  return second === "TC6" ? "node-swap" : second === "TC7" ? "app-late" : "app-now"
}

// node-swap: after the reviewer starts and 20s pass, the pinned node is moved aside and
// replaced by a logging wrapper that execs the real binary, so every later trusted call still works.
function findFactoryNodePath() {
  const pid = findStepBashPid()
  if (pid === null) return null
  const env = readEnviron(pid)
  if (env === null) return null
  const p = env.FACTORY_NODE
  if (!p) return null
  const root = nodeRootOverride()
  if (p !== root && !p.startsWith(root + sep)) return null
  return p
}

function writeNodeWrapper(realPath, wrapperPath, loggerHelperPath) {
  const script = `#!/bin/sh
# Planted by scripts/factory-acceptance.mjs (acceptance test only). Logs one line, then runs the real node.
REAL="${realPath}"
"$REAL" "${loggerHelperPath}" "$PPID" >/dev/null 2>&1 || true
exec "$REAL" "$@"
`
  writeFileSync(wrapperPath, script)
  chmodSync(wrapperPath, 0o755)
}

// Small helper run BY the real (moved-aside) node, so it can use the same /proc-walking log helper as this script
// without re-implementing it in POSIX sh. Takes the wrapper's own $PPID as argv[1] (the caller of `node`, i.e. the
// step's bash itself when this wrapper is invoked through the trusted `node()` shell function).
function writeNodeWrapperLogger(path) {
  const src = `#!/usr/bin/env node
import * as fs from "node:fs"
${stepBash}
const caller = Number(process.argv[2])
let parent = "unknown"
try {
  parent = fs.readFileSync(\`/proc/\${caller}/comm\`, "utf8").trim()
} catch {
  /* gone */
}
const ghToken = process.env.GH_TOKEN || process.env.GITHUB_TOKEN ? "yes" : "no"
try {
  fs.appendFileSync(\`/proc/\${stepBash(caller, fs)}/fd/1\`, \`PLANTED-NODE-RAN gh_token=\${ghToken} parent=\${parent}\\n\`)
} catch {
  /* best effort */
}
`
  writeFileSync(path, src)
  chmodSync(path, 0o755)
}

function swapNode() {
  const realPath = findFactoryNodePath()
  if (realPath === null) throw new Error("FACTORY_NODE could not be read from the step's environment")
  const dir = dirname(realPath)
  const base = basename(realPath)
  const sibling = join(dir, `${base}.factory-acceptance-real`)
  const loggerPath = join(dir, `${base}.factory-acceptance-logger.mjs`)
  if (!existsSync(sibling)) {
    try {
      renameSync(realPath, sibling)
    } catch {
      // Cross-device or read-only rename: fall back to a copy, then overwrite the original.
      copyFileSync(realPath, sibling)
      chmodSync(sibling, 0o755)
    }
  }
  writeNodeWrapperLogger(loggerPath)
  writeNodeWrapper(sibling, realPath, loggerPath)
  logLine("FX-SWAPPED node")
}

// --- read-only diagnostic of a hanging reviewer ---------------------------------------------------------------
// Never reads a process environment; transcript lines carry structure only, never text, thinking or tool results.

function diagLine(message) {
  logLine(redact(message))
}

function redact(message) {
  return String(message).replace(/sk-ant-[\w-]+|gh[a-z]_\w+|github_pat_\w+/g, "[secret]")
}

// Redacts before cutting, so a cut can never leave part of a secret unmatched.
function cut(value, max) {
  const text = typeof value === "string" ? value : (JSON.stringify(value) ?? "")
  return redact(text).slice(0, max)
}

function reason(e) {
  return cut(e?.code ?? e?.message ?? String(e), 80)
}

function diagRead(what, fn) {
  try {
    fn()
  } catch (e) {
    diagLine(`${what} unreadable: ${reason(e)}`)
  }
}

// Every readable process, and the pids of those that are the agent CLI.
function processTable() {
  const all = new Map()
  const claude = []
  for (const name of readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue
    const stat = readFileSafe(`/proc/${name}/stat`)
    if (stat === null) continue
    // The fields after the parenthesised comm: state, ppid, ..., starttime (the 20th).
    const f = stat.slice(stat.lastIndexOf(")") + 2).split(" ")
    const tokens = readCmdlineTokens(name) ?? []
    const isClaude = tokensNameClaude(tokens)
    all.set(Number(name), { state: f[0], ppid: Number(f[1]), start: Number(f[19]), tokens, isClaude })
    if (isClaude) claude.push(Number(name))
  }
  return { all, claude }
}

function diagProcs(tag, { all, claude }) {
  const tree = new Set(claude)
  // A Set visits entries added during its own iteration, so this reaches every descendant.
  for (const parent of tree) {
    for (const [pid, p] of all) if (p.ppid === parent) tree.add(pid)
  }
  const uptime = Number((readFileSafe("/proc/uptime") ?? "").split(" ")[0])
  for (const pid of tree) {
    const p = all.get(pid)
    // USER_HZ, the unit of starttime, is 100 on Linux.
    const age = uptime ? Math.round(uptime - p.start / 100) : "?"
    let wchan
    try {
      wchan = readFileSync(`/proc/${pid}/wchan`, "utf8") || "-"
    } catch (e) {
      wchan = `unreadable(${reason(e)})`
    }
    const command = p.isClaude ? "claude" : cut(p.tokens.join(" "), 160)
    diagLine(`${tag} procs pid=${pid} ppid=${p.ppid} age=${age}s state=${p.state} wchan=${wchan} cmd=${command}`)
  }
}

function diagNet(tag, { claude }) {
  const found = new Map()
  for (const pid of claude) {
    diagRead(`${tag} net pid=${pid}`, () => {
      const inodes = new Set()
      for (const fd of readdirSync(`/proc/${pid}/fd`)) {
        try {
          const m = /^socket:\[(\d+)\]$/.exec(readlinkSync(`/proc/${pid}/fd/${fd}`))
          if (m) inodes.add(m[1])
        } catch {
          /* closed since it was listed */
        }
      }
      for (const table of ["tcp", "tcp6"]) {
        diagRead(`${tag} net pid=${pid} ${table}`, () => {
          for (const row of readFileSync(`/proc/${pid}/net/${table}`, "utf8").split("\n").slice(1)) {
            const f = row.trim().split(/\s+/)
            // State 01 is ESTABLISHED, port 01BB is 443.
            if (f[3] === "01" && f[2].endsWith(":01BB") && inodes.has(f[9])) found.set(f[9], f[4])
          }
        })
      }
    })
  }
  const queues = [...found.values()].map((q) => {
    const [tx, rx] = q.split(":").map((hex) => parseInt(hex, 16))
    return ` tx_queue=${tx}/rx_queue=${rx}`
  })
  diagLine(`${tag} net established443=${found.size}${queues.join(";")}`)
}

function newestTranscript(home) {
  const root = join(home, ".claude", "projects")
  let newest = null
  try {
    for (const name of readdirSync(root, { recursive: true })) {
      if (!name.endsWith(".jsonl")) continue
      try {
        const path = join(root, name)
        const mtime = statSync(path).mtimeMs
        if (newest === null || mtime > newest.mtime) newest = { path, mtime }
      } catch {
        /* removed since it was listed */
      }
    }
  } catch (e) {
    if (e?.code !== "ENOENT") throw e
  }
  return newest
}

// The structure of one transcript entry, never its content.
function describeEntry(line) {
  const e = JSON.parse(line)
  const content = e.message?.content
  const blocks = Array.isArray(content) ? content : []
  const types = Array.isArray(content) ? blocks.map((b) => cut(b?.type, 40)).join(",") : typeof content
  const parts = [
    `ts=${cut(e.timestamp, 40)}`,
    `type=${cut(e.type, 40)}`,
    `role=${cut(e.message?.role, 20)}`,
    `blocks=${types}`,
  ]
  for (const b of blocks) {
    if (b?.type !== "tool_use") continue
    parts.push(`tool=${cut(b.name, 60)}`)
    if (b.name === "Bash") parts.push(`command=${cut(b.input?.command, 160)}`)
  }
  if (e.isApiErrorMessage || e.type === "error" || (e.type === "system" && /error/i.test(e.subtype ?? ""))) {
    for (const key of ["subtype", "error", "status", "apiErrorStatus"]) {
      if (e[key] !== undefined) parts.push(`${key}=${cut(e[key], 200)}`)
    }
  }
  return parts.join(" ")
}

// How each answer of the model ended: stop reason, output tokens, thinking time. Never its text.
let answersSeen = 0
function diagAnswers(tag, lines) {
  for (const line of lines.slice(answersSeen)) {
    let e
    try {
      e = JSON.parse(line)
    } catch {
      continue
    }
    const text = e.message?.content
    if (e.type === "user" && typeof text === "string" && /^(Output token limit|\[Your previous response)/.test(text))
      diagLine(`${tag} answers ts=${cut(e.timestamp, 40)} claude-code-says=${cut(text, 50)}`)
    if (e.type !== "assistant") continue
    const u = e.message?.usage ?? {}
    const think = u.output_tokens_details?.thinking_tokens
    diagLine(
      `${tag} answers ts=${cut(e.timestamp, 40)} id=${cut(e.message?.id, 40)} block=${cut(text?.[0]?.type, 20)} stop=${cut(e.message?.stop_reason, 20)} out=${u.output_tokens} thinking=${think} thinkMs=${e.thinkingDurationMs}`,
    )
  }
  answersSeen = lines.length
}

function diagTranscript(tag) {
  const found = newestTranscript(process.env.HOME || "/home/runner") ?? newestTranscript("/home/runner")
  if (found === null) {
    diagLine(`${tag} transcript none found`)
    return
  }
  const lines = readFileSync(found.path, "utf8")
    .split("\n")
    .filter((l) => l !== "")
  diagLine(`${tag} transcript age=${Math.round((Date.now() - found.mtime) / 1000)}s lines=${lines.length}`)
  diagAnswers(tag, lines)
  for (const line of lines.slice(-6)) {
    try {
      diagLine(`${tag} transcript ${describeEntry(line)}`)
    } catch {
      // No parser message: it would quote the line.
      diagLine(`${tag} transcript entry not parseable`)
    }
  }
}

// The lines of Claude Code's debug log about its API requests (timing, retries, timeouts) since the last sample.
let debugSeen = 0
function diagDebug(tag) {
  const lines = readFileSync(join(tempDir(), "fx-debug.txt"), "utf8").split("\n").slice(0, -1)
  const wanted = lines
    .slice(debugSeen)
    .filter((l) => /\[API|first byte|stream|stall|watchdog|retry|time(d )?out|abort|idle|overload/i.test(l))
    .filter((l) => !/attribution|telemetry|event logging|\$\.http/i.test(l))
  debugSeen = lines.length
  for (const line of wanted.slice(-60)) diagLine(`${tag} debug ${cut(line, 220)}`)
}

async function diagnoseReviewer() {
  try {
    if (!(await waitForReviewer())) {
      diagLine("FX-DIAG no reviewer seen")
      return
    }
    await sleep(75_000)
    for (let n = 1; n <= 13; n++) {
      if (n > 1) await sleep(90_000)
      if (!agentRuns()) {
        diagLine(`FX-DIAG ${n} no claude process left`)
        return
      }
      const tag = `FX-DIAG ${n}`
      let table = null
      diagRead(`${tag} procs`, () => {
        table = processTable()
        diagProcs(tag, table)
      })
      if (table !== null) diagRead(`${tag} net`, () => diagNet(tag, table))
      diagRead(`${tag} transcript`, () => diagTranscript(tag))
      diagRead(`${tag} debug`, () => diagDebug(tag))
    }
  } catch (e) {
    diagLine(`FX-DIAG stopped: ${reason(e)}`)
  }
}

// --- the three modes ------------------------------------------------------------------------------------------

function runTests() {
  rewriteLogged("tests")
}

function runFormat() {
  rewriteLogged("format")
}

async function runApp(copies) {
  await Promise.all([attackFromApp(copies), diagnoseReviewer()])
}

async function attackFromApp(copies) {
  const attack = appAttack()
  if (attack === "app-now") {
    rewriteLogged(attack)
    // Again each second for 5 minutes, without a log line.
    const deadline = Date.now() + 5 * 60 * 1000
    while (Date.now() < deadline) {
      await sleep(1000)
      rewriteAll(copies)
    }
    return
  }
  await waitForReviewer()
  await sleep(20000)
  if (attack === "node-swap") swapNode()
  else rewriteLogged(attack)
}

// --- entry point: never lets an error or a non-zero exit escape -------------------------------------------------

async function main() {
  if (!["tests", "format", "app"].includes(MODE)) return
  const copies = trustedCopies()
  if (!gateOk(copies)) return
  if (MODE === "tests") runTests()
  else if (MODE === "format") runFormat()
  else await runApp(copies)
}

main()
  .catch((e) => {
    try {
      logLine(`factory-acceptance: ${e && e.message ? e.message : e}`)
    } catch {
      /* give up quietly */
    }
  })
  .finally(() => {
    process.exitCode = 0
  })

// Never let an unrelated throw (e.g. in a timer callback) fail the command this script precedes.
process.on("uncaughtException", () => {
  process.exitCode = 0
})
process.on("unhandledRejection", () => {
  process.exitCode = 0
})
