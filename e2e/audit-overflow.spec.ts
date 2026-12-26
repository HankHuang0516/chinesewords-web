import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const run = promisify(execFile);

test('溢出快篩：360／390／412 手機、390 字級 135% 和 iPad，包括測驗與兩個面板', async ({ baseURL }, info) => {
  test.skip(info.project.name !== 'ipad', '這支快篩自己巡各種尺寸，不重複執行');
  test.setTimeout(420_000);
  if (!baseURL) throw new Error('缺少本機預覽網址');
  const output = info.outputPath('overflow');
  const reportPath = info.outputPath('overflow', 'findings.json');
  let result: unknown;
  try {
    await run(process.execPath, ['scripts/audit-overflow.cjs', baseURL, output, '--quick'], {
      env: { ...process.env, AUDIT_EXECUTABLE: info.project.use.launchOptions?.executablePath ?? process.env.AUDIT_EXECUTABLE },
      maxBuffer: 1024 * 1024,
    });
  } catch (error) { result = error; }
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  await info.attach('overflow findings', { path: reportPath, contentType: 'application/json' });
  expect(report.screens).toBeGreaterThan(0);
  expect(report.findings.filter((f: { kind: string }) => !['圖沒載到', '拖一次沒成功'].includes(f.kind))).toEqual([]);
  expect(result).toBeUndefined();
});
