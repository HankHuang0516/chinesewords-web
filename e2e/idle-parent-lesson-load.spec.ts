import { expect, test, type Page } from '@playwright/test';

async function start(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('bpmf-voice-note-seen', '1');
    const record = { learnedAt: '2026-12-20T00:00:00Z', lastPracticedAt: '2026-12-20T00:00:00Z', writeCount: 2, mistakes: 1 };
    localStorage.setItem('bpmf-progress', JSON.stringify({
      version: 1, chars: { 'bpmf-01': { 'ㄅ': record }, 'bpmf-02': { 'ㄧ': record } },
      quizStars: { 'bpmf-01': [3], 'bpmf-02': [2] }, quizMistakes: [], storyRead: {}, totalSeconds: 0,
    }));
  });
  await page.goto('./#/');
  const entry = page.getByTestId('btn-parent');
  await entry.scrollIntoViewIfNeeded();
  const pos = (await entry.boundingBox())!;
  await page.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
  await page.mouse.down();
  try { await expect(page.getByTestId('parent-total-time')).toBeVisible(); }
  finally { await page.mouse.up(); }
}
const row = (page: Page, id: string) => page.locator(`[data-testid="parent-lesson"][data-lesson="${id}"]`);
async function healthy(page: Page) {
  await expect(row(page, 'bpmf-01')).toBeVisible();
  await expect(row(page, 'bpmf-01')).toContainText('完成 1／3 個字');
  await expect(row(page, 'bpmf-01').locator('tbody tr').first()).toContainText('ㄅ');
}
test('normal: separate recorded lessons stay visible', async ({page}) => {
  await start(page);
  await healthy(page);
  await expect(row(page, 'bpmf-02')).toContainText('完成 1／4 個字');
  await expect(row(page, 'bpmf-02').getByRole('table')).toBeVisible();
  await expect(page.getByTestId('parent-lesson')).toHaveCount(10);
});
// qa-playbook issue #171: https://github.com/HankHuang0516/qa-playbook/issues/171
test.skip('404 in one lesson does not hide other saved progress', async ({page}) => {
  let failures=0;
  await page.route('**/content/bpmf-02.json', route => { failures++; return route.fulfill({status:404,body:'{}',contentType:'application/json'}); });
  await start(page);
  await expect.poll(()=>failures).toBeGreaterThan(0);
  await expect.poll(()=>row(page, 'bpmf-01').count(), {timeout:3000}).toBe(1);
  await healthy(page);
  await expect(page.getByText('第 2 關教材暫無法載入')).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bpmf-progress')!).quizStars['bpmf-02'][0])).toBe(2);
});
// qa-playbook issue #171: https://github.com/HankHuang0516/qa-playbook/issues/171
test.skip('temporary 503 does not blank healthy lessons and recovers independently', async ({page}) => {
  let failures=0;
  let recovered=false;
  await page.route('**/content/bpmf-02.json', route => recovered ? route.continue() : (failures++, route.fulfill({status:503,body:'{}',contentType:'application/json'})));
  await start(page);
  await expect.poll(()=>failures).toBeGreaterThan(0);
  await expect.poll(()=>row(page,'bpmf-01').count(), {timeout:3000}).toBe(1);
  await healthy(page);
  await expect(page.getByText('第 2 關教材載入中')).toBeVisible();
  recovered=true;
  await expect(row(page,'bpmf-02')).toContainText('完成 1／4 個字',{timeout:15000});
  await expect(page.getByText('第 2 關教材載入中')).toHaveCount(0);
  await expect(page.getByTestId('parent-lesson')).toHaveCount(10);
});
