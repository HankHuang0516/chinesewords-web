import { expect, test, type Page } from '@playwright/test';

// 看板卡 1532：低分檢視只列沒過的字、每字右邊直式注音、
// 「描寫這些字」鈕在開始下一輪上方，描完/返回回同一輪低分檢視。
async function openRoundEnd(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    if (sessionStorage.getItem('seeded1532')) return;
    sessionStorage.setItem('seeded1532', '1');
    localStorage.setItem('chinesewords-exam-review-session', JSON.stringify({
      publisher: 'kangxuan', grade: 1, term: '上', exam: 'custom', range: { from: 0, to: 0 }, seed: 1,
      zhuyinHint: false, round: 1, queue: ['拍', '手'], cursor: 2,
      records: {
        '拍': { char: '拍', lessonId: 'k1-01', first: 29, best: 29, rewrites: 0, done: false },
        '手': { char: '手', lessonId: 'k1-01', first: 85, best: 85, rewrites: 0, done: true },
      },
      finished: false, startedAt: '2027-01-01T00:00:00.000Z',
    }));
  });
  await page.goto('./#/exam-review');
  const resume = page.getByTestId('exam-resume');
  if (await resume.isVisible().catch(() => false)) await resume.click();
  else await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('exam-round-end')).toBeVisible();
}

for (const [width, height] of [[360, 640], [390, 844], [1280, 800]]) {
  test(`看板卡 1532 ${width}×${height}：只列沒過＋直式注音＋描寫鈕`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openRoundEnd(page);
    // 只列沒過：拍在、手（85 分過了）不在字格
    const chips = page.getByTestId('exam-rewrite-chip');
    await expect(chips).toHaveCount(1);
    await expect(chips.first()).toContainText('拍');
    await expect(chips.first()).not.toContainText('手');
    // 直式注音：拍ㄆㄞ，注音在字右邊直排
    const zy = chips.first().locator('.exam-zhuyin-vertical');
    await expect(zy).toHaveAttribute('data-zhuyin', 'ㄆㄞ');
    const m = await chips.first().evaluate((el) => {
      const c = el.querySelector('.exam-rewrite-char')!.getBoundingClientRect();
      const z = el.querySelector('.exam-zhuyin-vertical')!.getBoundingClientRect();
      return { zyRightOfChar: z.left >= c.right - 2, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(m.zyRightOfChar).toBe(true);
    expect(m.overflow).toBeLessThanOrEqual(0);
    // 描寫鈕在開始下一輪上方、好按
    const traceBtn = page.getByTestId('exam-trace-review');
    const nextBtn = page.getByTestId('exam-next-round');
    await expect(traceBtn).toBeVisible();
    await expect(traceBtn).toContainText('描寫這些字');
    const boxes = await Promise.all([traceBtn.boundingBox(), nextBtn.boundingBox()]);
    expect(boxes[0]!.y + boxes[0]!.height).toBeLessThanOrEqual(boxes[1]!.y + 1);
    expect(boxes[0]!.height).toBeGreaterThanOrEqual(56);
    // 按描寫 → 描寫頁只描沒過的 1 字；返回回同一輪低分檢視（不回選範圍、不開始下一輪）
    await traceBtn.click();
    await expect(page.getByTestId('exam-trace-progress')).toContainText('描寫這些字');
    await expect(page.getByTestId('exam-trace-progress')).toContainText('共 1 個字');
    await page.getByTestId('btn-exam-trace-back').click();
    await expect(page.getByTestId('exam-round-end')).toBeVisible();
    await expect(page.getByTestId('exam-next-round')).toContainText('開始第 2 輪');
  });
}
