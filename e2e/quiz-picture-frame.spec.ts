import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';

test('插圖與框同為正方形，窄手機和直式平板不用捲就可按下一步', async ({page}, info) => {
  await unlockQuizzesForTest(page, 'k1-01');
  test.skip(info.project.name !== 'mobile', '以相同引擎核對三種使用者指定尺寸');
  for (const [width, height] of [[360,640],[412,730],[768,1024]]) {
    await page.setViewportSize({width,height});
    await page.goto('./#/lesson/k1-01/quiz/1');
    const picture = page.locator('[data-testid="quiz-pic"] > img.quiz-lesson-picture');
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const frame = (await page.getByTestId('quiz-pic').boundingBox())!;
    const art = (await picture.boundingBox())!;
    expect(Math.abs(frame.width - frame.height)).toBeLessThanOrEqual(1);
    expect((frame.width - art.width) / 2).toBeLessThanOrEqual(6);
    expect(Math.abs(art.width-art.height)).toBeLessThanOrEqual(1);
    for (const locator of [page.getByTestId('btn-say'), page.getByTestId('btn-next'),page.getByTestId('slot').first(),page.getByTestId('tile').last()]) {
      const b = (await locator.boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(height);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
    }
    if (process.env.CLAY_FIELD_SHOTS) await page.screenshot({path:`${process.env.CLAY_FIELD_SHOTS}/quiz-${width}x${height}.png`});
    await page.goto('./#/lesson/k1-01');
    const stars = page.getByTestId('map-star-slots');
    await expect(stars).toBeVisible();
    expect(await stars.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 245, 223)');
    if (process.env.CLAY_FIELD_SHOTS) await page.screenshot({path:`${process.env.CLAY_FIELD_SHOTS}/map-${width}x${height}.png`});
  }
});
