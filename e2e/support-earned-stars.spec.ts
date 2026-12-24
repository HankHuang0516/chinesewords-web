import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { Lesson } from '../src/data/types';
import { emptyProgress, markLearned } from '../src/progress/progress';

test('正常完成測驗跨過 40 星門檻：返回地圖與首頁後只鎖住未開始的課，重開仍一致', async ({ page }) => {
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
  await page.getByRole('button', { name: '回地圖' }).click(); // 看板 #982
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await page.getByRole('button', { name: '回首頁', exact: true }).click();

  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(homeStars).toContainText('42 顆星');
    await expect(unstarted).toHaveAttribute('data-support-locked', 'true');
    await expect(played).toHaveAttribute('data-support-locked', 'false');
  }
});
