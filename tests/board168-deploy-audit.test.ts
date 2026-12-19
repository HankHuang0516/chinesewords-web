// 看板 #168：部署快檢進 CI 的接線不可被默默拿掉；看板 #288 改為
// 只在合併進長期分支（push）跑，不再掛每支 PR 的 npm test 尾端。
// 真正的擋點檢查由 audit-overflow.cjs --quick 在 push 輪執行；
// 這裡鎖住：npm test 尾端事件守門（PR 略過/push 全跑）、test:full/audit:ci 有跑、
// audit:deploy 是 --quick、push/強制模式跑、PR 與本機預設略過。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { DEPLOY_AUDIT_ARGS, shouldRunDeployAudit } from '../scripts/deploy-audit-ci.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('board168 部署快檢進 CI（#288 移出 PR 路徑）', () => {
  it('npm test 尾端事件守門、test:full 與 audit:ci 跑，audit:deploy 為 --quick', () => {
    expect(pkg.scripts.test).toContain('node scripts/deploy-audit-ci.mjs'); // 尾端事件守門：PR 立即略過、push 全跑（#288）
    expect(pkg.scripts['test:full']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:ci']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:deploy']).toBe('node scripts/run-overflow-audit.mjs --quick');
    expect(DEPLOY_AUDIT_ARGS).toEqual(['scripts/run-overflow-audit.mjs', '--quick']);
  });

  it('push 與強制模式跑、PR 與本機預設略過', () => {
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'push' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true' })).toBe(true);
    expect(shouldRunDeployAudit({ AUDIT_DEPLOY_FORCE: '1' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'pull_request' })).toBe(false);
    expect(shouldRunDeployAudit({})).toBe(false);
    expect(shouldRunDeployAudit({ CI: 'false' })).toBe(false);
  });
});
