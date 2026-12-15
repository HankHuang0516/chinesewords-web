import { expect, test, type Page } from '@playwright/test';
import { SUPPORT_COPY, SUPPORT_URL } from '../src/support/lesson-access';
import { emptyProgress, markLearned } from '../src/progress/progress';

async function seed(page: Page, stars: number) {
  const played = markLearned(emptyProgress(), 'k1-01', '拍');
  const earned = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, ...(stars === 40 ? [1] : [])];
  const sets = ['k1-03', 'k1-04', 'k1-05', 'k1-06', 'k1b-01', 'k1b-02', 'k1b-03'];
  const quizStars = Object.fromEntries(sets.map((id, i) => [id, earned.slice(i * 2, i * 2 + 2)]));
  await page.addInitScript(p => {
    const progress = { ...p, quizStars: { ...p.quizStars } };
    if (new URLSearchParams(location.search).get('stars') === '40') progress.quizStars['k1b-03'] = [3, 1];
    localStorage.setItem('chinesewords-progress', JSON.stringify(progress));
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    window.open = (url, target, features) => {
      const root = document.documentElement.dataset;
      root.openedCount = String(Number(root.openedCount ?? 0) + 1);
      root.openedUrl = String(url);
      root.openedTarget = target;
      root.openedFeatures = features;
      return null;
    };
  }, { ...played, quizStars });
}

test('39 顆不鎖，40 顆只鎖沒開始的課；外連須家長長按', async ({ page }, info) => {
  await seed(page, 39);
  await page.goto('./#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('39 顆星');
  await expect(page.locator('[data-support-locked="true"]')).toHaveCount(0);
  await expect(page.getByTestId('support-panel')).toHaveCount(0);
  await page.goto('./?stars=40#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('40 顆星');
  const locked = page.locator('[data-lesson="k1-00"][data-support-locked="true"]');
  await expect(locked).toBeEnabled();
  await expect(page.locator('[data-lesson="k1-01"]')).toHaveAttribute('data-support-locked','false');
  await expect(page.locator('[data-lesson="k1-03"]')).toHaveAttribute('data-support-locked','false');
  await expect(page.getByTestId('support-panel')).toHaveCount(0);
  await locked.click();
  const panel = page.getByTestId('support-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId('support-copy')).toHaveText(SUPPORT_COPY);
  const external = panel.getByTestId('support-external');
  await expect(external).toHaveAttribute('href', SUPPORT_URL);
  await expect(external).toHaveAttribute('rel', 'noopener noreferrer');
  await external.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-opened-count', /.+/);

  if (process.env.CLAY_SUPPORT_SHOTS && ['ipad', 'mobile'].includes(info.project.name)) {
    await page.screenshot({ path: `${process.env.CLAY_SUPPORT_SHOTS}/${info.project.name}.png` });
  }
  const box = (await external.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2050);
  await page.mouse.up();
  await expect(page.locator('html')).toHaveAttribute('data-opened-count', '1');
  await expect(page.locator('html')).toHaveAttribute('data-opened-url', SUPPORT_URL);
  await expect(page.locator('html')).toHaveAttribute('data-opened-target', '_blank');
  await expect(page.locator('html')).toHaveAttribute('data-opened-features', 'noopener,noreferrer');
  await panel.getByRole('button', { name: '返回' }).click();
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
  // Direct hashes cannot bypass the lock and do not open the support panel.
  await page.goto('./?stars=40#/lesson/k1-00');
  await expect(page).toHaveURL(/#\/$/);
  await expect(panel).toHaveCount(0);
});

test('360px 支持面板字距至少 6px，沒有橫向溢出', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', '360px 使用手機瀏覽器測');
  await page.setViewportSize({ width: 360, height: 740 });
  await seed(page, 40);
  await page.goto('./#/');
  await page.locator('[data-lesson="k1-00"]').click();
  const panel = page.getByTestId('support-panel');
  await expect(panel).toBeVisible();
  const issue = await panel.evaluate((el) => {
    const panelRect = el.getBoundingClientRect();
    if (document.documentElement.scrollWidth > innerWidth) return '頁面可左右捲';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of [...range.getClientRects()]) {
        if (rect.left < 0 || rect.right > innerWidth || rect.left - panelRect.left < 6 || panelRect.right - rect.right < 6) return node.textContent;
      }
    }
    return null;
  });
  expect(issue).toBeNull();
});
