// One real, small ticket through zforge's own generated workflow scripts (fake GitHub, real Claude Code on the licence),
// then: do cost.json, the pull request and the deploy comment say what Claude Code itself reported?
// It is copied into a zenith-forge checkout (test/bench/) by the workflow. It prints figures, never a credential.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';
import { CLAUDE, root, usePipelineBundle, zforgeYaml } from '../helpers/workflow-exec-pipeline.js';
import { parseCost } from '../../src/evidence/cost.js';
import { spendText } from '../../src/evidence/spend.js';
import { getAdapter } from '../../src/harness/index.js';
import { realBinFor, wrapperLauncher } from './budget.js';
import { runTrial } from './trial.js';

usePipelineBundle();
const MODEL = 'claude-sonnet-5-6';
const real = process.env['BENCH_REAL_CLAUDE'] ?? '';
const token = process.env['CLAUDE_CODE_OAUTH_TOKEN'] ?? '';
const clean = (s: string): string => (token ? s.split(token).join('***') : s).replace(/sk-ant-[\w-]+/g, '***');
const say = (s: string): void => console.log(clean(s));
type Obj = Record<string, any>;
const parseLine = (l: string): Obj => { try { return JSON.parse(l) as Obj; } catch { return {}; } };
const KEYS = [['input', 'inputTokens'], ['cacheWrite', 'cacheCreationInputTokens'], ['cacheRead', 'cacheReadInputTokens'], ['output', 'outputTokens']] as const;
/** Claude Code's own per-model figures, summed here without zforge's code. */
const own = (r: Obj): Obj => Object.fromEntries(KEYS.map(([k, n]) => [k, Object.values(r['modelUsage'] ?? {}).reduce((s: number, m) => s + (m as Obj)[n], 0)]));

/** A streamed run, as on a person's machine: who is billed comes from the stream's first event. */
function streamed(): void {
  const home = mkdtempSync(join(tmpdir(), 'live-home-'));
  const s = spawnSync(real, ['-p', 'Reply with the word ok.', '--output-format', 'stream-json', '--verbose', '--model', MODEL, '--max-budget-usd', '0.5'],
    { cwd: home, env: { PATH: process.env['PATH'], HOME: home, CLAUDE_CODE_OAUTH_TOKEN: token }, encoding: 'utf8', timeout: 180_000 });
  const events = s.stdout.split('\n').map(parseLine);
  const last = events.filter((x) => x['type'] === 'result').at(-1) ?? {};
  const got = getAdapter('claude-code').parseRun(s.stdout, {});
  say(`streamed: rc ${s.status}; apiKeySource ${events.find((x) => x['subtype'] === 'init')?.['apiKeySource']}`);
  say(`  zforge ${JSON.stringify({ costUsd: got.costUsd, tokens: got.tokens, billing: got.billing, isError: got.isError })}`);
  say(`  claude ${JSON.stringify({ costUsd: last['total_cost_usd'], tokens: own(last) })}`);
  if (s.status !== 0) throw new Error(`the streamed run failed: ${clean(`${last['result'] ?? ''} ${s.stderr}`).slice(0, 500)}`);
  expect.soft(got.billing).toBe('licence');
  expect.soft(got.tokens).toEqual(own(last));
  expect.soft(got.costUsd).toBe(last['total_cost_usd']);
}

it('the counter against Claude Code\'s own report', () => {
  if (real && !token) throw new Error('the licence token is empty');
  if (real) streamed();
  const seed = mkdtempSync(join(tmpdir(), 'live-seed-'));
  writeFileSync(join(seed, 'package.json'), JSON.stringify({ name: 'client', version: '1.0.0', private: true, scripts: { test: 'node --test' } }));
  writeFileSync(join(seed, 'package-lock.json'), JSON.stringify({ name: 'client', version: '1.0.0', lockfileVersion: 3, requires: true, packages: { '': { name: 'client', version: '1.0.0' } } }));
  mkdirSync(join(seed, 'src'));
  mkdirSync(join(seed, 'test'));
  writeFileSync(join(seed, 'src/text.js'), 'exports.upper = (s) => s.toUpperCase();\n');
  writeFileSync(join(seed, 'test/text.test.js'), "const test = require('node:test');\nconst assert = require('node:assert');\nconst { upper } = require('../src/text.js');\ntest('upper', () => assert.equal(upper('a'), 'A'));\n");
  writeFileSync(join(seed, 'deploy.js'), "console.log('deployed');\n");
  const yaml = zforgeYaml().replace('harness: claude-code', `agents:\n  - harness: claude-code\n    auth: claude-licence\n    model: ${MODEL}`);
  const stub = join(root, 'live-stub');
  writeFileSync(stub, CLAUDE, { mode: 0o755 });
  const fixture = process.env['LIVE_FIXTURE'];
  const r = runTrial({
    seedDir: seed, yaml, agentBin: wrapperLauncher(root), maxJobs: 8, approve: 'all',
    ticket: '# Add a lower() helper\n\n## Goal\nAdd `lower(s)` to `src/text.js`. It returns the text in lower case, like `upper` does for upper case.\n\n## Acceptance criteria\n- `lower("Ab")` returns `"ab"`.\n- `test/text.test.js` has a test for it.\n- Nothing else changes.',
    env: { CLAUDE_CODE_OAUTH_TOKEN: token, BENCH_REAL_CLAUDE: realBinFor(process.env, stub), BENCH_SHARE_USD: '1', ...(fixture ? { FIXTURE: fixture } : {}) },
    onJob: (n, j) => say(`job ${n}: rc ${j.rc}${j.rc === 0 ? '' : `\n${clean(j.out).slice(-6000)}`}`),
  });
  say(`ended ${r.ended} at ${r.stage} after ${r.jobs} jobs; ${r.resultFiles.length} result files; refused gh: ${JSON.stringify(r.refusedGh)}`);
  if (r.resultFiles.length === 0) throw new Error('no agent run left a result file');

  // What Claude Code reported for each run.
  const said = r.resultFiles.map((f) => parseLine(readFileSync(f, 'utf8'))).map((x) => ({ costUsd: x['total_cost_usd'] as number, tokens: own(x), subtype: x['subtype'], usageOnlyOutput: x['usage']?.output_tokens, models: Object.keys(x['modelUsage'] ?? {}) }));
  said.forEach((x, i) => say(`claude run ${i + 1}: ${JSON.stringify(x)}`));
  // A second source: the usage of each API message in Claude Code's own transcripts (kept per job HOME). Shown, not asserted.
  const base = dirname(dirname(dirname(r.resultFiles[0]!)));
  const seen = new Map<string, { u: Obj; sub: boolean }>();
  for (const f of readdirSync(base, { recursive: true, encoding: 'utf8' }).filter((x) => x.endsWith('.jsonl') && x.includes('.claude/projects'))) {
    for (const m of readFileSync(join(base, f), 'utf8').split('\n').map(parseLine)) {
      if (m['type'] === 'assistant' && m['message']?.usage) seen.set(m['message'].id, { u: m['message'].usage, sub: f.includes('subagents') || m['isSidechain'] === true });
    }
  }
  const sum = (sub: boolean): Obj => {
    const t = { messages: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0 };
    for (const { u } of [...seen.values()].filter((x) => x.sub === sub)) {
      t.messages += 1;
      t.input += u['input_tokens'] ?? 0;
      t.cacheWrite += u['cache_creation_input_tokens'] ?? 0;
      t.cacheRead += u['cache_read_input_tokens'] ?? 0;
      t.output += u['output_tokens'] ?? 0;
    }
    return t;
  };
  say(`transcripts, main agents: ${JSON.stringify(sum(false))}`);
  say(`transcripts, subagents: ${JSON.stringify(sum(true))}`);

  // What zforge recorded and showed.
  const costFile = join(r.tipDir, 'zforge-evidence/issue-1/cost.json');
  if (!existsSync(costFile)) throw new Error('no cost.json on the branch');
  const cost = readFileSync(costFile, 'utf8');
  const record = parseCost(cost);
  say(`cost.json: ${JSON.stringify(record)}`);
  const gh = JSON.parse(readFileSync(join(base, 'gh.json'), 'utf8')) as Obj;
  const pick = (s: string): string => s.split('\n').filter((l) => /Spend: |^\| /.test(l)).join('\n');
  const deployed = [...(gh['comments'] ?? []), ...(gh['issueComments'] ?? [])].map(String).filter((c) => c.includes('Spend: ')).at(-1) ?? '';
  say(`pull request (written before the deploy check):\n${pick(String(gh['prBody'] ?? ''))}`);
  say(`deploy comment:\n${pick(deployed)}`);

  expect.soft(r.ended).toBe('done');
  const runs = record.runs ?? [];
  expect.soft(runs.map((x) => x.costUsd)).toEqual(said.map((x) => x.costUsd));
  expect.soft(runs.map((x) => x.tokens)).toEqual(said.map((x) => x.tokens));
  expect.soft(record.costUsd).toBeCloseTo(said.reduce((n, x) => n + x.costUsd, 0), 5);
  expect.soft(gh['prBody']).toContain('Spend: worth ');
  expect.soft(deployed).toContain(spendText(cost).line);
  // The shown figures, computed here from Claude Code's reports.
  const all = said.reduce((n, x) => n + x.tokens['input'] + x.tokens['cacheWrite'] + x.tokens['cacheRead'] + x.tokens['output'], 0);
  const short = all < 1000 ? `${all}` : all < 999_950 ? `${(all / 1000).toFixed(1)}k` : `${(all / 1e6).toFixed(1)}M`;
  expect.soft(deployed).toContain(`worth about $${said.reduce((n, x) => n + x.costUsd, 0).toFixed(2)} at API prices`);
  expect.soft(deployed).toContain(`${short} tokens in ${said.length} agent runs`);
});
