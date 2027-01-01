import { expect, test, type Page } from '@playwright/test';

// 看板 #963：首頁選版本、錯題對題、小測驗愛心與下一題箭頭、地圖小朋友的臉
const chip = (id: string) => `[data-testid="version-chip"][data-version="${id}"]`;
const grade = (n: number) => `[data-testid="grade-card"][data-grade="${n}"]`;
const learned = { learnedAt: '2026-12-01', writeCount: 1, mistakes: 0, lastPracticedAt: '2026-12-01' };

async function seed(page: Page, progress: Record<string, unknown> = {}) {
  await page.addInitScript((p) => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    if (!localStorage.getItem('chinesewords-progress')) localStorage.setItem('chinesewords-progress', JSON.stringify(p));
  }, { version: 1, chars: {}, dictation: {}, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0, guidesSeen: {}, ...progress });
}

for (const [width, height] of [[360, 740], [1280, 800]]) {
  test(`${width}px：選的版本沒有那個年級時說清楚，不偷偷換版`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page);
    await page.goto('./#/');
    // 版本在年級上面，第一個畫面就看得到現在是哪一版
    await expect(page.locator(chip('k'))).toBeInViewport({ ratio: 1 });
    const chipBox = (await page.locator(chip('k')).boundingBox())!;
    const gradeBox = (await page.locator(grade(1)).boundingBox())!;
    expect(chipBox.y + chipBox.height).toBeLessThanOrEqual(gradeBox.y + 1);
    await expect(page.locator('.grade-row')).not.toContainText('0 課');
    await expect(page.locator(grade(2))).toHaveAccessibleName('二年級，康軒版還沒有'); // 三年級康軒三下已入 index（看板卡1549）

    await page.locator(grade(2)).click();
    const note = page.getByTestId('grade-missing-note');
    await expect(note).toContainText('康軒版還沒有二年級');
    await expect(note).toBeInViewport({ ratio: 1 });
    await expect(page.locator(chip('k'))).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('chinesewords-version'))).toBeNull();

    await note.getByRole('button', { name: '看翰林版' }).click();
    await expect(page.locator(chip('h'))).toHaveAttribute('aria-pressed', 'true');
    await expect(note).toHaveCount(0);
    await expect(page.locator('.term-section[data-grade="2"] .term-title').first()).toBeInViewport();
    await page.reload();
    await expect(page.locator(chip('h'))).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('k1-02 測驗 1 第 4 題答錯，家長頁寫的是同一題', async ({ page }) => {
  const chars = Object.fromEntries([...'這是誰的我分好了啊多個'].map((c) => [c, learned]));
  await seed(page, { chars: { 'k1-02': chars }, guidesSeen: { 'quiz:k1-02:0': true } });
  await page.goto('./#/lesson/k1-02/quiz/0');
  const slot = page.getByTestId('slot').first();
  const drag = async (char: string) => {
    const from = (await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().boundingBox())!;
    const to = (await slot.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
    await page.mouse.up();
  };
  for (let i = 0; i < 3; i += 1) {
    await drag((await slot.getAttribute('data-expected'))!);
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-progress')).toContainText('第 4 題');
  await expect(page.getByRole('group', { name: '句子：他是空格？，空格要填哪個字' })).toBeVisible();
  const answer = (await slot.getAttribute('data-expected'))!;
  const wrong = (await page.locator(`[data-testid="tile"]:not([data-char="${answer}"])`).first().getAttribute('data-char'))!;
  await drag(wrong);
  await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts', '4');
  await drag(answer);
  while (true) {
    await page.getByTestId('btn-next').click();
    if (await page.getByTestId('quiz-finished').isVisible()) break;
    await drag((await slot.getAttribute('data-expected'))!);
  }
  await page.goto('./#/parent');
  await expect(page.getByTestId('parent-mistake')).toHaveText(`「他是＿？」他選了「${wrong}」，答案是「${answer}」`);
});

for (const [width, height] of [[360, 640], [390, 844], [412, 730], [768, 1024], [1280, 800]]) {
  test(`${width}×${height}：小測驗愛心和下一題箭頭都看得到`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page, { chars: { 'k1-01': Object.fromEntries([...'拍手左右你他也上下'].map((c) => [c, learned])) }, guidesSeen: { 'quiz:k1-01:0': true } });
    await page.goto('./#/lesson/k1-01/quiz/0');
    await expect(page.getByTestId('heart')).toHaveCount(5);
    const report = await page.evaluate(() => {
      const top = (x: number, y: number) => document.elementsFromPoint(x, y).find((el) => getComputedStyle(el).pointerEvents !== 'none' || el.matches('img'));
      const hearts = [...document.querySelectorAll('.topbar [data-testid="heart"] img')].map((img) => {
        const r = img.getBoundingClientRect();
        return Boolean(top(r.x + r.width / 2, r.y + r.height / 2)?.closest('.hearts')) && r.right <= innerWidth && r.x >= 0;
      });
      const arrow = document.querySelector('[data-testid="btn-next"] img')!.getBoundingClientRect();
      const label = document.querySelector('[data-testid="btn-next"] .r1-next-label')!.getBoundingClientRect();
      return { hearts, arrowHeight: arrow.height, gap: label.top - arrow.bottom };
    });
    expect(report.hearts).toEqual([true, true, true, true, true]);
    expect(report.arrowHeight).toBeGreaterThanOrEqual(44);
    expect(report.gap, '字牌在箭頭下面，不蓋住').toBeGreaterThanOrEqual(0);
  });
}

for (const [width, height] of [[390, 844], [768, 1024], [1280, 800]]) {
  test(`${width}×${height}：地圖小朋友的臉不被對話框和站點蓋住`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seed(page);
    await page.goto('./#/lesson/k1-01');
    await expect(page.getByTestId('station').first()).toBeVisible();
    await page.locator('.clay-map-kids').evaluate((img: HTMLImageElement) => img.decode());
    const hits = await page.evaluate(() => {
      const r = document.querySelector('.clay-map-kids')!.getBoundingClientRect();
      const face = { left: r.left + r.width * 0.03, right: r.right - r.width * 0.03, top: r.top + r.height * 0.07, bottom: r.top + r.height * 0.6 };
      return [...document.querySelectorAll('.companion-stage,.station-wrap,.map-title,.clay-map-next,.clay-map-mascot')].filter((el) => {
        const q = el.getBoundingClientRect();
        return q.width && face.left < q.right && face.right > q.left && face.top < q.bottom && face.bottom > q.top;
      }).map((el) => el.className);
    });
    expect(hits).toEqual([]);
  });
}
