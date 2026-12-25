import { expect, test, type Page } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

async function place(page: Page, char: string) {
  const tile = page.getByTestId('tile').and(page.locator(`[data-char="${char}"]`)).first();
  const slot = page.getByTestId('slot').first();
  await slot.scrollIntoViewIfNeeded();
  await tile.scrollIntoViewIfNeeded();
  const from = (await tile.boundingBox())!;
  const to = (await slot.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
}

test('測驗答錯播放錯卡老師錄音（這個是…再試試看），不是瀏覽器朗讀', async ({ page }) => {
  const companionRequests: string[] = [];
  page.on('request', req => {
    if (req.url().includes('/voice/companions/')) companionRequests.push(new URL(req.url()).pathname);
  });
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto('./#/lesson/k1-01/quiz/0');
  await expect(page.getByTestId('slot')).toBeVisible();
  const right = (await page.getByTestId('slot').getAttribute('data-expected'))!;
  const wrong = (await page.getByTestId('tile')
    .and(page.locator(`:not([data-char="${right}"])`)).first().getAttribute('data-char'))!;
  const requested = page.waitForRequest(req =>
    /common-prompt-wrong-(this-is|retry-\d)\.mp3$/.test(new URL(req.url()).pathname));
  await place(page, wrong);
  await requested;
});
