// Runs every step of `npm test`, even after one fails, and lists all failures at the end.
// npm test chains its steps with "&&", so CI showed only the first failure: on 2026-12-22 one pull request (board #829)
// went red four times in a row, each round about fifteen minutes, because every fix uncovered the next failing step.
// The steps are read from package.json, so a step added to `npm test` is picked up here without another edit.
// Nothing is skipped or loosened: any failing step still fails the run.
//   node scripts/run-all-checks.mjs          every step
//   node scripts/run-all-checks.mjs --list   only print the steps
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Splits on "&&" outside quotes. A chain that uses "||", ";" or a pipe means something else, so it is refused, not guessed.
export function splitChain(script) {
  const steps = [];
  let cur = '', quote = '';
  for (let i = 0; i < script.length; i++) {
    const c = script[i];
    if (quote) { if (c === quote) quote = ''; cur += c; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === '&' && script[i + 1] === '&') { steps.push(cur.trim()); cur = ''; i++; continue; }
    if (c === '|' || c === ';' || c === '&') throw new Error(`npm test uses "${c}"; run-all-checks only understands steps joined by &&`);
    cur += c;
  }
  steps.push(cur.trim());
  if (steps.some(s => !s)) throw new Error('npm test has an empty step');
  return steps;
}

export function runAll(steps, run, log = console.log, now = Date.now) {
  const results = steps.map((step, i) => {
    log(`\n===== [${i + 1}/${steps.length}] ${step}`);
    const from = now(), status = run(step);
    return { step, ok: status === 0, status, secs: Math.round((now() - from) / 1000) };
  });
  const failed = results.filter(r => !r.ok);
  log(`\n===== ${results.length - failed.length} of ${results.length} steps passed`);
  for (const r of results) log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.step}  (${r.secs}s${r.ok ? '' : `, exit ${r.status}`})`);
  for (const r of failed) log(`::error title=${r.step.replace(/[,:\r\n]/g, ' ')}::Step failed with exit ${r.status}: ${r.step}`);
  return failed.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const steps = splitChain(JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts.test);
  if (process.argv.includes('--list')) { for (const s of steps) console.log(s); process.exit(0); }
  const env = { ...process.env, PATH: path.join(ROOT, 'node_modules', '.bin') + path.delimiter + process.env.PATH };
  process.exit(runAll(steps, step => {
    const r = spawnSync(step, { shell: true, stdio: 'inherit', cwd: ROOT, env });
    return r.status === null ? 1 : r.status;        // killed by a signal, or could not start: a failure
  }));
}
