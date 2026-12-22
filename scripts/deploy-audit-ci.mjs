// 看板 #168：部署快檢（綠燈＝能部署）。看板 #288 起改為只在合併進
// 長期分支（push）或本機強制時跑。GitHub App 無 workflows 權限改不了
// workflow，因此仍掛在 npm test 尾端、由本檔以 GITHUB_EVENT_NAME 守門：
// pull_request 事件立即略過（不裝瀏覽器/不建置），push 才全跑。
// workflow patch（concurrency＋deploy-audit job）見 docs/ci-288-workflow-patch.md。
// 執行內容不變：裝 Playwright Chromium 後跑
// scripts/run-overflow-audit.mjs --quick（build＋preview＋audit-overflow.cjs --quick）
// 與全畫面互擋稽核。擋點 >0 時 audit 以結束碼 1 失敗並在 log 列明細
// （頁面/尺寸/元素），job 隨之紅、擋後續部署上線；0 筆才綠。
// 不得放寬快檢、不得用基準掩蓋新擋點：本檔只負責執行與傳遞結束碼。
// 本機完整快檢：npm run test:full（輕量全套＋本快檢），或
// npm run audit:deploy / npm run audit:overlap 單跑一支。
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function shouldRunDeployAudit(env = process.env) {
  if (env.AUDIT_DEPLOY_FORCE === '1') return true;
  if (env.CI !== 'true') return false;
  // PR 輪不跑部署快檢（#288）；push 進長期分支、workflow_dispatch、
  // schedule 等非 PR 的 CI 事件照跑。事件名缺席（舊呼叫端）維持跑，
  // 不因讀不到事件就默默放行。
  return env.GITHUB_EVENT_NAME !== 'pull_request';
}

export const DEPLOY_AUDIT_ARGS = ['scripts/run-overflow-audit.mjs', '--quick'];
// 看板 #203：全畫面互擋稽核（全部畫面/狀態 × overlay × 360/390/1280，
// 非 --quick）同樣在部署快檢內；真擋點 >0 或 overlay 點外消失檢查失敗即紅。
export const OVERLAP_AUDIT_ARGS = ['scripts/run-overlap-audit.mjs'];

function run(command, args, env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  return result.status ?? 2;
}

export async function main(env = process.env) {
  if (!shouldRunDeployAudit(env)) {
    console.log(
      env.GITHUB_EVENT_NAME === 'pull_request'
        ? '部署快檢：PR 輪略過（合併進長期分支後 push 輪全跑；本機跑 npm run test:full）'
        : '部署快檢：本機略過（合併進長期分支後 CI 會跑；本機跑 npm run test:full）',
    );
    return 0;
  }
  console.log('部署快檢：安裝 Playwright Chromium…');
  const install = run('npx', ['playwright', 'install', '--with-deps', 'chromium'], env);
  if (install !== 0) {
    console.error(`部署快檢：Chromium 安裝失敗，結束碼 ${install}`);
    return install;
  }
  // 看板 #808：兩支稽核原本各自 build＋循序跑，push 輪跑滿 15 分被停。
  // 改為只 build 一次、兩支稽核平行跑（各自 preview port 0 不衝突），
  // 檢查範圍與擋點不變，任一非 0 即紅。
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('部署快檢：build（兩支稽核共用）…');
  const build = run(npm, ['run', 'build'], env);
  if (build !== 0) return build;
  console.log('部署快檢：audit-overflow --quick 與 audit-overlap 全數平行跑（擋點 >0 即紅）…');
  const runAsync = (args, extraEnv) => new Promise((resolve) => {
    const child = spawn(process.execPath, args, { stdio: 'inherit', env: { ...env, AUDIT_SKIP_BUILD: '1', ...extraEnv } });
    child.once('error', () => resolve(2));
    child.once('exit', (code) => resolve(code ?? 2));
  });
  // 看板 #808 第二輪：互擋稽核全量單片跑不完 15 分，拆 6 片平行（狀態序號
  // 取模分片，聯集=全量）；任一片失敗/缺跑整體 FAIL，不以部分通過算綠。
  const SHARDS = 6;
  const only = /^(\d+)\/(\d+)$/.exec(env.AUDIT_SHARD || '');
  const jobs = (!only || only[1] === '1')
    ? [runAsync(DEPLOY_AUDIT_ARGS, { AUDIT_OUTPUT: env.AUDIT_OUTPUT || 'audit-output' })]
    : [];
  for (let i = 1; i <= SHARDS; i++) {
    if (only && i !== Number(only[1])) continue;
    jobs.push(runAsync(OVERLAP_AUDIT_ARGS, {
      AUDIT_OUTPUT: `${env.AUDIT_OVERLAP_OUTPUT || 'audit-overlap-output'}-${i}`,
      AUDIT_SHARD: `${i}/${SHARDS}`,
    }));
  }
  return Promise.all(jobs).then((codes) => codes.find((c) => c !== 0) ?? 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code));
}
