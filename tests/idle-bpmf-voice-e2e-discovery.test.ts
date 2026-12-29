import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { expect, test } from 'vitest';

const require = createRequire(import.meta.url);

test('幼稚園標準 E2E 入口實際列出跨分頁語音中止與冷錄音測試', () => {
  // Exercise Playwright discovery itself rather than just matching config text.
  // --list does not start the web server or run a browser.
  const run = spawnSync(process.execPath, [
    require.resolve('@playwright/test/cli'),
    'test', '--config', 'playwright.bpmf.config.ts', '--list',
    'e2e/bpmf-voice-off-cross-tab.spec.ts',
  ], { encoding: 'utf8', timeout: 15_000 });
  const output = (run.stdout ?? '') + (run.stderr ?? '');
  expect(run.status, output).toBe(0);
  for (const project of ['ipad', 'webkit-ipad', 'mobile']) {
    const lines = output.split('\n').filter(line => line.includes('[' + project + ']') && line.includes('bpmf-voice-off-cross-tab.spec.ts'));
    for (const scenario of ['home-off', 'picture-off', 'orientation-off', 'picture-hand-control', '跨分頁語音先關再開']) {
      expect(lines.some(line => line.includes(scenario)), project + ' missing ' + scenario + '\n' + output).toBe(true);
    }
  }
}, 20_000);
