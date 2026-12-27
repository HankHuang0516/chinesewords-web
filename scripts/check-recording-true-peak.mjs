// Optional authoring QA for decoded MP3s. Requires ffmpeg, as documented in
// docs/voice/PLAN.md. Run against explicitly selected files, not live URLs.
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import path from 'node:path';

const limit = -1;
const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node scripts/check-recording-true-peak.mjs <local.mp3> [...]');
  process.exit(2);
}

let failed = 0;
for (const input of files) {
  const file = path.resolve(input);
  try {
    if (!file.endsWith('.mp3') || !statSync(file).isFile()) throw new Error('expected a local MP3 file');
    const result = spawnSync('ffmpeg', [
      '-xerror', '-hide_banner', '-nostats', '-i', file, '-af',
      'loudnorm=I=-16:TP=-1:LRA=11:print_format=json',
      '-f', 'null', '-',
    ], { encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error('full audio decode failed');
    const report = result.stderr.match(/\{\s*"input_i"\s*:[\s\S]*?\}/g)?.at(-1);
    if (!report) throw new Error('missing loudnorm input measurement');
    const values = JSON.parse(report);
    const peak = Number(values.input_tp), loudness = Number(values.input_i);
    if (!Number.isFinite(peak) || !Number.isFinite(loudness)) throw new Error('non-finite audio measurement');
    if (peak > limit) throw new Error(`true peak ${peak.toFixed(2)} dBTP exceeds ${limit.toFixed(2)} dBTP (I ${loudness.toFixed(2)} LUFS)`);
    console.log(`PASS ${input}: ${peak.toFixed(2)} dBTP; I ${loudness.toFixed(2)} LUFS`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${input}: ${error.message}`);
  }
}
console.log(`True peak: ${files.length - failed} passed | ${failed} failed (${files.length})`);
process.exitCode = failed ? 1 : 0;
