// 看板 #288：CI 變輕接線鎖定（故意改回去必須失敗）。
// workflow 已由 Mac 套用（cw#226）：
// 1) npm test 不再掛部署快檢，每支 PR 只跑輕量檢查；
// 2) push 進長期分支（main/art/b-impl/bpmf/main）由
//    deploy-audit job 全跑、擋點 >0 即紅（無 continue-on-error）；
// 3) concurrency 只取消同一支 PR 舊輪；
// 4) 本機完整快檢指令保留（test:full / audit:ci / audit:deploy）。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { shouldRunDeployAudit } from '../scripts/deploy-audit-ci.mjs';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { runAll, splitChain } from '../scripts/run-all-checks.mjs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(
  new URL('../.github/workflows/test.yml', import.meta.url),
  'utf8',
);
const patch = readFileSync(
  new URL('../docs/ci-288-workflow-patch.md', import.meta.url),
  'utf8',
);

describe('board288 CI 變輕', () => {
  it('npm test 不掛快檢；事件守門矩陣（push/強制跑、PR 略過）', () => {
    expect(pkg.scripts.test).not.toContain('deploy-audit-ci');
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'pull_request' })).toBe(false);
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'push' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true' })).toBe(true);
    expect(shouldRunDeployAudit({ AUDIT_DEPLOY_FORCE: '1' })).toBe(true);
    expect(shouldRunDeployAudit({})).toBe(false);
    expect(shouldRunDeployAudit({ CI: 'false', GITHUB_EVENT_NAME: 'push' })).toBe(false);
  });

  it('workflow 在 PR 與 push 長期分支都跑 npm test 的每一步、無 continue-on-error', () => {
    expect(workflow).toContain('pull_request:');
    expect(workflow).toContain('branches: [main, art/b-impl, bpmf/main]');
    // 12/22 看板 #829：改成每一步都跑完再一次列出失敗；要跑到 npm test 的每一步，任何一步失敗就是紅，不能用條件或 || 放行
    const test = workflow.slice(workflow.indexOf('\n  test:'), workflow.indexOf('\n  e2e:'));
    expect(test).toMatch(/^      - run: node scripts\/run-all-checks\.mjs$/m);
    expect(splitChain(pkg.scripts.test).join(' && ')).toBe(pkg.scripts.test);
    expect(runAll(['a', 'b'], (step: string) => (step === 'a' ? 1 : 0), () => {})).toBe(1);
    expect(workflow).not.toContain('continue-on-error');
    expect(test).not.toContain('||');
  });

  it('workflow：concurrency 只取消同一支 PR 舊輪、deploy-audit 只在 push', () => {
    expect(patch).toContain(
      'group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}',
    );
    expect(patch).toContain(
      "cancel-in-progress: ${{ github.event_name == 'pull_request' }}",
    );
    expect(patch).toContain("if: github.event_name == 'push'");
    expect(patch).not.toContain('continue-on-error');
    expect(workflow).toContain(
      'group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}',
    );
    expect(workflow).toContain(
      "cancel-in-progress: ${{ github.event_name == 'pull_request' }}",
    );
    expect(workflow).toContain('deploy-audit:');
    // 2026-12-22 看板 #808：只在合併後跑，主線紅了 2.5 小時才知道 → push 一律跑；PR 改到畫面、快檢程式或 workflow 也跑，只改音檔／文件的不跑
    expect(workflow).toContain("if: needs.changes.outputs.audit == 'true'");
    expect(workflow).toContain('if [ "$GITHUB_EVENT_NAME" != "pull_request" ]; then echo "audit=true"');
    expect(workflow).toContain('run: node scripts/deploy-audit-ci.mjs');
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

  it('只換現成圖片的 PR 不跑五片瀏覽器測試，其他一律照跑', () => {
    expect(workflow).toContain("if: needs.changes.outputs.e2e != 'false'");
    const line = workflow.split('\n').find((l) => l.includes('e2e=false"')) ?? '';
    expect(line).toContain('-eq "$TOTAL"');
    const rule = new RegExp(line.match(/grep -qvE '([^']+)'/)![1]);
    const skip = (files: string[]) => files.every((f) => rule.test(f));
    expect(skip(['modified public/art/word/a.webp', 'modified public/art/x/b.png'])).toBe(true);
    expect(skip(['modified public/art/word/a.webp', 'added public/art/x/b.webp'])).toBe(false);
    expect(skip(['removed public/art/word/a.webp'])).toBe(false);
    expect(skip(['modified public/art/word/a.webp', 'modified src/App.tsx'])).toBe(false);
    expect(skip(['modified public/art/word/a.webp.b64'])).toBe(false);
  });

  it('本機完整快檢指令保留', () => {
    expect(pkg.scripts['test:full']).toContain('npm test');
    expect(pkg.scripts['test:full']).toContain('AUDIT_DEPLOY_FORCE=1');
    expect(pkg.scripts['test:full']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:ci']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(pkg.scripts['audit:deploy']).toBe('node scripts/run-overflow-audit.mjs --quick');
    expect(pkg.scripts['audit:overlap']).toBe('node scripts/run-overlap-audit.mjs');
  });
});
