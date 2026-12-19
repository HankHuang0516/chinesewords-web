// 看板 #288：CI 變輕接線鎖定（故意改回去必須失敗）。
// 1) 每支 PR 的 npm test / test job 不再跑 deploy-audit-ci；
// 2) 部署快檢仍在合併進長期分支（push）時全跑、失敗真紅
//    （無 continue-on-error、deploy-audit job 只在 push）；
// 3) concurrency 只取消同一支 PR 的舊輪，不同 PR 不互取消、
//    push 到長期分支不被取消；
// 4) 本機完整快檢指令保留（test:full / audit:ci / audit:deploy）。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { shouldRunDeployAudit } from '../scripts/deploy-audit-ci.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(
  new URL('../.github/workflows/test.yml', import.meta.url),
  'utf8',
);

// workflow 依 job 切段，逐段檢查接線（不只全域搜尋）。
function jobSection(name: string): string {
  const start = workflow.indexOf(`\n  ${name}:`);
  expect(start, `workflow 有 ${name} job`).toBeGreaterThanOrEqual(0);
  const rest = workflow.slice(start + 1);
  const next = rest.slice(1).search(/\n  [a-z][a-z0-9-]*:\n/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

describe('board288 CI 變輕', () => {
  it('PR 路徑不跑部署快檢：npm test 與 test job 都沒有 deploy-audit-ci', () => {
    expect(pkg.scripts.test).not.toContain('deploy-audit');
    expect(jobSection('test')).not.toContain('deploy-audit');
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'pull_request' })).toBe(false);
  });

  it('部署快檢只在 push 進長期分支跑、失敗真紅（無 continue-on-error）', () => {
    const audit = jobSection('deploy-audit');
    expect(audit).toContain("if: github.event_name == 'push'");
    expect(audit).toContain('node scripts/deploy-audit-ci.mjs');
    expect(workflow).not.toContain('continue-on-error');
    expect(workflow).toContain('branches: [main, art/b-impl, bpmf/main]');
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'push' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch' })).toBe(true);
  });

  it('concurrency 只取消同一支 PR 舊輪', () => {
    expect(workflow).toContain(
      'group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}',
    );
    expect(workflow).toContain(
      "cancel-in-progress: ${{ github.event_name == 'pull_request' }}",
    );
    // 逐情境核對 group key 語意：同 PR 同 key（新推取消舊輪）、
    // 不同 PR 不同 key（不互取消）、push 用 ref 且 cancel 關閉。
    const groupKey = (e: { pr?: number; ref: string }) => `test-${e.pr ?? e.ref}`;
    const cancel = (event: string) => event === 'pull_request';
    expect(groupKey({ pr: 7, ref: 'refs/pull/7/merge' })).toBe(
      groupKey({ pr: 7, ref: 'refs/pull/7/merge' }),
    );
    expect(groupKey({ pr: 7, ref: 'x' })).not.toBe(groupKey({ pr: 8, ref: 'x' }));
    expect(groupKey({ ref: 'refs/heads/art/b-impl' })).not.toBe(groupKey({ pr: 7, ref: 'x' }));
    expect(cancel('pull_request')).toBe(true);
    expect(cancel('push')).toBe(false);
  });

  it('本機完整快檢指令保留', () => {
    expect(pkg.scripts['test:full']).toContain('npm test');
    expect(pkg.scripts['test:full']).toContain('AUDIT_DEPLOY_FORCE=1');
    expect(pkg.scripts['test:full']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:ci']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:deploy']).toBe('node scripts/run-overflow-audit.mjs --quick');
    expect(pkg.scripts['audit:overlap']).toBe('node scripts/run-overlap-audit.mjs');
    expect(shouldRunDeployAudit({ AUDIT_DEPLOY_FORCE: '1' })).toBe(true);
    expect(shouldRunDeployAudit({})).toBe(false);
  });
});
