// Optional authoring regression: run with Node and ffmpeg installed.
// Fixtures are synthesized test signals, not teacher recordings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const guard = fileURLToPath(new URL('./check-recording-true-peak.mjs', import.meta.url));

function withFixtures(fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'cw-recording-peak-test-'));
  try {
    const valid = path.join(dir, 'valid.mp3');
    const peak = path.join(dir, 'too-loud.mp3');
    const invalid = path.join(dir, 'invalid.mp3');
    const corrupt = path.join(dir, 'partial-corrupt.mp3');
    for (const [file, gain] of [[valid, '-10dB'], [peak, '8']]) {
      const r = spawnSync('ffmpeg', [
        '-v', 'error', '-f', 'lavfi', '-i',
        'sine=frequency=440:sample_rate=24000:duration=1',
        '-af', 'volume=' + gain, '-c:a', 'libmp3lame', '-b:a', '64k', file,
      ], { encoding: 'utf8', timeout: 20000 });
      assert.equal(r.status, 0, r.stderr || String(r.error));
    }
    const data = readFileSync(valid);
    assert.ok(data.length > 5000);
    // Leave the first and last frames intact; erase several interior frames.
    data.fill(0, 3200, 4400);
    writeFileSync(corrupt, data);
    writeFileSync(invalid, 'not an MP3');
    fn({ valid, peak, corrupt, invalid });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function run(file) {
  const r = spawnSync(process.execPath, [guard, file], {
    encoding: 'utf8', timeout: 30000,
  });
  assert.ifError(r.error);
  return { code: r.status, output: r.stdout + r.stderr };
}

test('完整且低真峰的 MP3 通過', () => withFixtures(({ valid }) => {
  const r = run(valid);
  assert.equal(r.code, 0, r.output);
  assert.match(r.output, /True peak: 1 passed \| 0 failed \(1\)/);
}));

test('中間幀損毀、仍能部分解碼的 MP3 必須失敗', () => withFixtures(({ corrupt }) => {
  const r = run(corrupt);
  assert.equal(r.code, 1, r.output);
  assert.match(r.output, /full audio decode failed/);
}));

test('全損毀的 MP3 必須失敗', () => withFixtures(({ invalid }) => {
  const r = run(invalid);
  assert.equal(r.code, 1, r.output);
  assert.match(r.output, /full audio decode failed/);
}));

test('完整但超過真峰限制的 MP3 必須失敗', () => withFixtures(({ peak }) => {
  const r = run(peak);
  assert.equal(r.code, 1, r.output);
  assert.match(r.output, /exceeds -1\.00 dBTP/);
}));
