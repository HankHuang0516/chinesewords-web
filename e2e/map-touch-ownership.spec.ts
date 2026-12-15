import { expect, test } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

for (const [width, height] of [[390,700],[412,730]]) {
  test(`第 1 課 ${width}×${height}：測驗左下角不會開啟「他」的筆順`, async ({page}) => {
    await page.setViewportSize({width,height});
    await unlockStoriesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01');
    const quiz=page.getByTestId('quiz-station').first();
    const ta=page.locator('[data-testid=station][data-char="他"]');
    await expect(quiz).toBeEnabled();
    await expect(ta).toBeEnabled();
    const probe = await quiz.evaluate(el => {
      const r = el.getBoundingClientRect();
      const x = Math.ceil(r.left) + 3;
      const y = Math.floor(r.bottom) - 4;
      const owner = document.elementFromPoint(x,y)?.closest('button') === el;
      const label = el.querySelector('.station-label')!;
      const text = label.firstChild!;
      const first = document.createRange();
      first.setStart(text, 0);
      first.setEnd(text, 1);
      const glyph = first.getBoundingClientRect();
      const labelOwner = document.elementFromPoint(glyph.left + glyph.width/2, glyph.top + glyph.height/2)?.closest('button') === el;
      return {x,y,owner,labelOwner};
    });
    expect(probe.owner).toBe(true);
    expect(probe.labelOwner).toBe(true);
    await page.mouse.click(probe.x, probe.y);
    await expect(page.getByTestId('quiz-progress')).toBeVisible();
    await expect(page).toHaveURL(/\/quiz\/0$/);
  });
}
