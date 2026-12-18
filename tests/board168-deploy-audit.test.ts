// 看板 #168：部署快檢進 CI 的接線不可被默默拿掉。
// 真正的擋點檢查由 audit-overflow.cjs --quick 在 CI 執行（故意違規本機/CI 證據貼卡）；
// 這裡只鎖住：npm test 尾端有跑 deploy-audit-ci、audit:deploy 是 --quick、
// CI/強制模式才跑、本機預設略過。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { DEPLOY_AUDIT_ARGS, shouldRunDeployAudit } from '../scripts/deploy-audit-ci.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('board168 部署快檢進 CI', () => {
  it('npm test 尾端跑 deploy-audit-ci，audit:deploy 為 --quick', () => {
    expect(pkg.scripts.test).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:deploy']).toBe('node scripts/run-overflow-audit.mjs --quick');
    expect(DEPLOY_AUDIT_ARGS).toEqual(['scripts/run-overflow-audit.mjs', '--quick']);
  });

  it('空 story（ㄅㄆㄇ pages: []）快檢不硬進、Storybook 不崩潰', () => {
    const audit = readFileSync(new URL('../scripts/audit-overflow.cjs', import.meta.url), 'utf8');
    expect(audit).toContain('L.story?.pages?.length');
    const storybook = readFileSync(new URL('../src/screens/Storybook.tsx', import.meta.url), 'utf8');
    expect(storybook).toContain('if (!pages.length)');
  });

  it('CI 與強制模式跑、本機預設略過', () => {
    expect(shouldRunDeployAudit({ CI: 'true' })).toBe(true);
    expect(shouldRunDeployAudit({ AUDIT_DEPLOY_FORCE: '1' })).toBe(true);
    expect(shouldRunDeployAudit({})).toBe(false);
    expect(shouldRunDeployAudit({ CI: 'false' })).toBe(false);
  });
});
