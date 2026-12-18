// 看板 #168：部署快檢進 CI（綠燈＝能部署）。
// GitHub App 無 workflows 權限（push .github/workflows 回 403，#154 前例），
// 因此掛在既有 CI 必跑的 npm test 尾端：CI 環境裝 Playwright Chromium 後跑
// scripts/run-overflow-audit.mjs（build＋preview＋audit-overflow.cjs 全數，
// 即執行器 cw-audit --quick 的 repo 內等效入口）。擋點 >0 時 audit 以結束碼 1
// 失敗並在 log 列明細（頁面/尺寸/元素），npm test 隨之紅；0 筆才綠。
// 不得放寬快檢、不得用基準掩蓋新擋點：本檔只負責在 CI 執行與傳遞結束碼。
// 本機 npm test 預設跳過（避免每位作者本機都要裝瀏覽器跑全套畫面稽核）；
// 本機要跑用 npm run audit:deploy，或 AUDIT_DEPLOY_FORCE=1 npm test。
// CI 時間：與既有 test 同 job 串行（無 workflows 權限做不了平行 job/快取），
// 每次 CI 多裝 Chromium＋build＋快檢；job timeout 15 分鐘內。Mac 之後若把
// workflow 改成平行 job＋Playwright 快取，可移除本檔的安裝步驟改由 workflow 做。
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function shouldRunDeployAudit(env = process.env) {
  return env.CI === 'true' || env.AUDIT_DEPLOY_FORCE === '1';
}

export const DEPLOY_AUDIT_ARGS = ['scripts/run-overflow-audit.mjs'];
export const SELFTEST_ARGS = ['scripts/run-overflow-audit.mjs', '--selftest-blocker'];

function run(command, args, env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  return result.status ?? 2;
}

export function main(env = process.env) {
  if (!shouldRunDeployAudit(env)) {
    console.log('部署快檢：本機略過（CI 會跑；本機跑 npm run audit:deploy）');
    return 0;
  }
  console.log('部署快檢：安裝 Playwright Chromium…');
  const install = run('npx', ['playwright', 'install', '--with-deps', 'chromium'], env);
  if (install !== 0) {
    console.error(`部署快檢：Chromium 安裝失敗，結束碼 ${install}`);
    return install;
  }
  // 看板 #204：先證明舊擋點會被抓到，再跑全數檢查（全部畫面×overlay×360/390/1280，
  // 不再只跑 --quick 抽樣）；任一擋點 >0 即紅。
  console.log('部署稽核：selftest-blocker（舊擋點證明）…');
  const selftest = run(process.execPath, SELFTEST_ARGS, { ...env, AUDIT_OUTPUT: env.AUDIT_OUTPUT || 'audit-output' });
  if (selftest !== 0) return selftest;
  console.log('部署稽核：audit-overflow 全數檢查（擋點 >0 即紅）…');
  return run(process.execPath, DEPLOY_AUDIT_ARGS, { ...env, AUDIT_OUTPUT: env.AUDIT_OUTPUT || 'audit-output' });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
