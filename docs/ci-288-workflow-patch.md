# 看板 #288 workflow patch（待 Mac 套用）

GitHub App 無 `workflows` 權限，muse 推 `.github/workflows/test.yml` 回
403（`refusing to allow a GitHub App to create or update workflow ... without workflows permission`），
因此本卡先以事件守門落地：`scripts/deploy-audit-ci.mjs` 在
`pull_request` 事件立即略過（不裝 Playwright、不建置、不看畫面），
push 進長期分支才全跑、擋點 >0 即紅。每支 PR 的分鐘已回到輕量級，
push 快檢不消失、沒有空窗。

還差一步要改 workflow 本身：同一支 PR 新推送取消舊輪
（concurrency）。請 Mac 把 `.github/workflows/test.yml` 換成下面內容
（或只加 concurrency 段，其餘不動）。套用後可再開一支小 PR 把
`npm test` 尾端的 `node scripts/deploy-audit-ci.mjs` 移除、改由
`deploy-audit` job 在 push 跑（順序不可反：workflow 先上、尾端後移，
否則 push 快檢會消失一段時間）；移除時同步更新
`tests/board168`、`tests/board203`、`tests/board288` 的接線斷言。

```yaml
name: test
on:
  pull_request:
  push:
    branches: [main, art/b-impl, bpmf/main]
permissions:
  contents: read
concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci --no-audit --no-fund
      - run: npm test
      - run: npm run build
  deploy-audit:
    if: github.event_name == 'push'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci --no-audit --no-fund
      - run: node scripts/deploy-audit-ci.mjs
```

concurrency 語意：group 以 PR 編號分組，同一支 PR 新推送同 group、
舊輪被取消；不同 PR 不同 group 不互取消；push 用 ref 分組且
cancel-in-progress 只對 pull_request 開，長期分支與部署輪不被取消。
deploy-audit job 只在 push 跑、失敗即紅，不得改成只印警告。
