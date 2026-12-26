import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Lesson } from '../src/data/types';
import { emptyProgress, markLearned } from '../src/progress/progress';
import { BACK_BURST_MS } from '../src/navigation/back-burst';

type SupportBackClick = { label: string; at: number; hash: string; trusted: boolean };
declare global { interface Window { supportBackClicks: SupportBackClick[] } }

for (const burst of [false, true]) {
test(`正常完成測驗跨過 40 星門檻：${burst ? '連點不跳過地圖，再刻意回首頁' : '刻意逐步返回地圖與首頁'}後只鎖住未開始的課，重開仍一致`, async ({ page }) => {
  const id = 'k1-01';
  const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as Lesson;
  let progress = emptyProgress();
  for (const data of lesson.chars) progress = markLearned(progress, id, data.char);
  for (const other of ['k1-03', 'k1-04', 'k1-05', 'k1-06', 'k1b-01', 'k1b-02']) {
    progress.quizStars[other] = [3, 3];
  }
  progress.quizStars['k1b-03'] = [3];
  progress.guidesSeen[`quiz:${id}:0`] = true;

  await page.addInitScript(seed => {
    if (!localStorage.getItem('chinesewords-progress')) {
      localStorage.setItem('chinesewords-progress', JSON.stringify(seed));
    }
    localStorage.setItem('chinesewords-voice-note-seen', '1');
  }, progress);

  const homeStars = page.getByTestId('home-quiz-stars');
  const unstarted = page.locator('[data-lesson="k1-00"]');
  const played = page.locator(`[data-lesson="${id}"]`);
  await page.goto('./#/');
  await expect(homeStars).toContainText('39 顆星');
  await expect(unstarted).toHaveAttribute('data-support-locked', 'false');

  await page.goto(`./#/lesson/${id}/quiz/0`);
  for (const item of lesson.quizzes[0].items) {
    const slot = page.getByTestId('slot');
    await expect(slot).toHaveAttribute('data-expected', item.answer);
    await page.locator(`[data-testid="tile"][data-char="${item.answer}"]`).first().click();
    await slot.click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars', '3');
  const mapBack = page.getByRole('button', { name: '回地圖' }); // 看板 #982
  const homeBack = page.getByRole('button', { name: '回首頁', exact: true });
  if (burst) {
    // Capture from the page before either real click, including a blocked one.
    await page.evaluate(() => {
      window.supportBackClicks = [];
      window.addEventListener('click', event => {
        const b = event.target instanceof Element ? event.target.closest('button') : null;
        if (b) window.supportBackClicks.push({
          label: (b.getAttribute('aria-label') || b.textContent || '').trim(),
          at: event.timeStamp, hash: location.hash, trusted: event.isTrusted,
        });
      }, true);
    });
    // A fast second physical click is not a deliberate second navigation.
    const rect = (await mapBack.boundingBox())!;
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    await page.mouse.click(x, y);
    // Wait only for the actual map button to land, not an arbitrary delay
    // that can accidentally turn a burst into a deliberate second click.
    await page.waitForFunction(() => location.hash === '#/lesson/k1-01' &&
      document.querySelector('button[aria-label="回首頁"]'));
    await page.mouse.click(x, y);
    await page.waitForTimeout(500);
    const clicks = await page.evaluate(() => window.supportBackClicks);
    console.log('completed quiz burst clicks:', clicks);
    expect(clicks).toHaveLength(2);
    expect(clicks.map(c => [c.label, c.hash, c.trusted])).toEqual([
      ['回地圖', '#/lesson/k1-01/quiz/0', true],
      ['回首頁', '#/lesson/k1-01', true],
    ]);
    expect(clicks[1].at - clicks[0].at).toBeLessThan(BACK_BURST_MS);
    await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  } else {
    await mapBack.click();
    await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  }
  // The star-limit scenario intends two separate navigations, not a
  // same-location burst. Allow the burst window to expire.
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await homeBack.click();
  await expect(page).toHaveURL(/#\/$/);

  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(homeStars).toContainText('42 顆星');
    await expect(unstarted).toHaveAttribute('data-support-locked', 'true');
    await expect(played).toHaveAttribute('data-support-locked', 'false');
  }
});
}
