import { readFileSync } from 'node:fs';
import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';

// M3 可上線要求（WEB-PLAN 第 10 節）：base 路徑、無第三方請求、載入重試、
// 關於頁外部連結長按、無台灣語音首次提示一次。

test('base 路徑下首頁與課程 JSON 載入，且不連第三方', async ({ page, baseURL }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  const requested: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    requested.push(u.pathname);
    if (u.origin !== origin) external.push(r.url());
  });
  await page.goto('./#/');
  await expect(page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]')).toBeVisible();
  // 進課才下載該課 JSON
  expect(requested.some((p) => p.endsWith('/content/index.json'))).toBe(true);
  expect(requested.some((p) => p.endsWith('/content/k1-01.json'))).toBe(false);
  await page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]').click();
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  expect(requested.some((p) => p === '/AiHankApps/chinesewords/content/k1-01.json')).toBe(true);
  // 重新整理（hash 路由）不會 404
  await page.reload();
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  expect(external).toEqual([]);
});

test('課程清單下載失敗自動重試，不出現請稍後再試', async ({ page }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  let calls = 0;
  await page.route('**/content/index.json', async (route) => {
    calls += 1;
    if (calls <= 2) {
      await route.fulfill({ status: 500, body: 'err' });
    } else {
      await route.continue();
    }
  });
  await page.goto('./#/');
  await expect(page.getByText('載入中')).toBeVisible();
  await expect(page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]')).toBeVisible({
    timeout: 20_000,
  });
  expect(calls).toBe(3);
  await expect(page.getByText('請稍後再試')).toHaveCount(0);
});

test('關於頁：外部連結短按不開、長按 2 秒才開', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', 'popup 行為只在 Chromium iPad 驗，WebKit 跑其餘 M3 項');
  // 外部站以 route 攔截，避免測試依賴外網連通
  await page.context().route('https://github.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>external</title>ok' }),
  );
  await page.goto('./#/');
  await page.locator('[data-testid="btn-about"]').click();
  await expect(page.getByText('資料來源連結')).toBeVisible();
  const link = page.locator('[data-testid="about-link"]').first();
  await expect(link).toBeVisible();
  // 短按：只提示，不開新頁
  await link.click();
  await expect(page.getByText('外部連結要請家長長按 2 秒喔')).toBeVisible();
  // 長按 2 秒：開新分頁到外部連結
  const box = await link.boundingBox();
  if (!box) throw new Error('about-link 不見了');
  const popupPromise = page.waitForEvent('popup', { timeout: 10_000 });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const popup = await popupPromise;
  await page.mouse.up();
  expect(popup.url()).toContain('github.com/leyleyaiink/kids-chinese');
  await popup.close();
});

test('沒有台灣語音時首次提示一次，關掉後不再跳', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '語音環境只在 Chromium iPad 驗');
  // 模擬「無錄音語音、無台灣 TTS」的裝置：站內錄音已上線後提示本來不跳，
  // 要驗提示本身必須把兩個來源都關掉，不能靠測試機環境。
  await page.route('**/voice/common/index.json', (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.addInitScript(() => { speechSynthesis.getVoices = () => []; });
  await page.goto('./#/');
  const note = page.locator('[data-testid="voice-first-note"]');
  await expect(note).toBeVisible({ timeout: 10_000 });
  await note.locator("summary").click();
  await page.locator('[data-testid="voice-note-dismiss"]').click();
  await expect(note).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-testid="voice-first-note"]')).toHaveCount(0);
});

test('手機測驗四張字卡一排整齊', async ({ page }, testInfo) => {
  await unlockQuizzesForTest(page, 'k1-01');
  test.skip(testInfo.project.name !== 'mobile', '只在手機跑');
  await page.goto('./#/lesson/k1-01/quiz/0');
  const tiles = page.locator('[data-testid="tile"]');
  await expect(tiles).toHaveCount(4);
  const ys = await tiles.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().y)),
  );
  expect(new Set(ys).size).toBe(1);
});

test('家長頁只展開有進度的課，其餘收合可點開', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.addInitScript(() => {
    localStorage.setItem(
      'chinesewords-progress',
      JSON.stringify({
        version: 1,
        chars: {
          'k1-01': {
            拍: {
              learnedAt: '2026-12-14T00:00:00Z',
              writeCount: 1,
              mistakes: 0,
              lastPracticedAt: '2026-12-14T00:00:00Z',
            },
          },
        },
        quizStars: {},
        quizMistakes: [],
        storyRead: {},
        totalSeconds: 60,
      }),
    );
  });
  await page.goto('./#/parent');
  await expect(
    page.locator('[data-testid="parent-lesson"][data-lesson="k1-01"]'),
  ).toHaveAttribute('data-expanded', 'true');
  await expect(page.getByTestId('parent-group-toggle').first()).toBeVisible();
  for (const g of await page.getByTestId('parent-group-toggle').all()) await g.click();
  const collapsed = page.locator('[data-testid="parent-lesson"][data-lesson="k1-02"]');
  await expect(collapsed).toHaveAttribute('data-expanded', 'false');
  await expect(collapsed.locator('ul.r1-practice-records')).toHaveCount(0);
  await collapsed.locator('[data-testid="parent-lesson-toggle"]').click();
  await expect(collapsed).toHaveAttribute('data-expanded', 'true');
  await expect(collapsed.locator('ul.r1-practice-records')).toHaveCount(1);
});

test('課不存在（404）：顯示還沒準備好＋回首頁，不一直重試', async ({ page }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  let calls = 0;
  await page.route('**/content/k9-99.json', async (route) => {
    calls += 1;
    await route.fulfill({ status: 404, body: 'not found' });
  });
  await page.goto('./#/lesson/k9-99');
  await expect(page.getByText('這一課還沒準備好')).toBeVisible({ timeout: 10_000 });
  const home = page.locator('[data-testid="btn-error-home"]');
  await expect(home).toBeVisible();
  const box = await home.boundingBox();
  expect(box && box.height).toBeGreaterThanOrEqual(56);
  await page.waitForTimeout(2500);
  expect(calls).toBe(1);
  await home.click();
  await expect(page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]')).toBeVisible();
});

test('斷網進課：載入畫面有回首頁，恢復網路後自動進得去', async ({ page }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  let offline = true;
  await page.route('**/content/k1b-09.json', async (route) => {
    if (offline) await route.abort('internetdisconnected');
    else await route.continue();
  });
  await page.goto('./#/lesson/k1b-09');
  await expect(page.getByText('載入中')).toBeVisible();
  const home = page.locator('[data-testid="btn-loading-home"]');
  await expect(home).toBeVisible();
  const box = await home.boundingBox();
  expect(box && box.height).toBeGreaterThanOrEqual(56);
  await expect(page.getByText('請稍後再試')).toHaveCount(0);
  offline = false;
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible({ timeout: 30_000 });
});

test('首頁課卡圖示是 Art 插槽（<課號>/cover），照 index 算課數不重複', async ({ page }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  // 首頁預設康軒：課數照 public/content/index.json 算，不寫死
  const index = JSON.parse(readFileSync('public/content/index.json', 'utf8'));
  const expected = index.grades.flatMap((g: any) => g.terms.flatMap((t: any) => t.lessons))
    .filter((l: any) => l.publisher === 'kangxuan').length;
  expect(expected).toBeGreaterThan(0);
  await page.goto('./#/');
  await expect(page.locator('[data-testid="lesson-card"] [data-art-id$="/cover"]')).toHaveCount(expected, { timeout: 30_000 });
  const ids = await page
    .locator('[data-testid="lesson-card"] [data-art-id$="/cover"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-art-id')));
  expect(ids).toHaveLength(expected);
  expect(new Set(ids).size).toBe(expected);
  expect(ids).toContain('k1b-01/cover');
  expect(ids).toContain('k1-01/cover');
  expect(ids).toContain('kangxuan-g4-b-l01/cover');
  expect(ids).toContain('kangxuan-g4-a-l01/cover');
});
