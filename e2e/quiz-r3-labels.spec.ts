import { expect, test, type Page } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

async function readableNext(page: Page, label: string, width: number) {
  const button = page.getByRole('button', { name: label, exact: true });
  const text = button.locator('.r1-next-label');
  await expect(text).toHaveText(label);
  await expect(text).toHaveCSS('clip-path', 'none');
  await expect(text).toHaveCSS('font-size', width >= 768 ? '18px' : '16px');
  await expect(button).toBeInViewport({ ratio: 1 });
  const [a, b] = [(await button.boundingBox())!, (await text.boundingBox())!];
  expect(b.width).toBeGreaterThanOrEqual(48);
  expect(b.height).toBeGreaterThanOrEqual(width >= 768 ? 18 : 16);
  expect(b.x).toBeGreaterThanOrEqual(a.x - 1);
  expect(b.y).toBeGreaterThanOrEqual(a.y - 1);
  expect(b.x + b.width).toBeLessThanOrEqual(a.x + a.width + 1);
  expect(b.y + b.height).toBeLessThanOrEqual(a.y + a.height + 1);
}

for (const [width, height] of [[360,640],[412,730],[1024,768]]) {
  test(`測驗 ${width}×${height}：按鈕標籤完整，小芽不壓字卡`, async ({page}, info) => {
    test.skip(info.project.name === 'mobile' ? width > 640 : width <= 640);
    await page.setViewportSize({width,height});
    await unlockQuizzesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01/quiz/1');
    await readableNext(page, '下一題', width);
    const tray = await page.locator('.tray').boundingBox();
    const mascot = await page.locator(width <= 640 ? '.r3-quiz-mascot-mobile img' : '.r2-quiz-mascot img').boundingBox();
    expect(tray).not.toBeNull(); expect(mascot).not.toBeNull();
    if (width <= 640) {
      expect(Math.abs(mascot!.x + mascot!.width / 2 - width / 2)).toBeLessThan(3);
      expect(mascot!.y + mascot!.height).toBeLessThanOrEqual(tray!.y + 1);
    } else {
      const first = (await page.getByTestId('tile').first().boundingBox())!;
      expect(mascot!.x + mascot!.width).toBeLessThanOrEqual(first.x + 1);
    }
    for (let i = 0; i < 4; i++) {
      const slot = page.getByTestId('slot');
      const char = await slot.getAttribute('data-expected');
      await page.locator(`[data-testid=tile][data-char="${char}"]`).first().click();
      await slot.click();
      await page.getByTestId('btn-next').click();
    }
    await readableNext(page, '看星星', width);
  });
}

