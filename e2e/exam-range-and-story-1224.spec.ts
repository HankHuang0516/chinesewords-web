import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';

/** 字和底色的對比（底色往外找到第一個不透明的）。 */
async function contrast(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => [r, g, b].map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
    let node: Element | null = el;
    let bg = [255, 255, 255];
    while (node) {
      const c = rgb(getComputedStyle(node).backgroundColor);
      if (c.length === 3 || c[3] === 1) { bg = c; break; }
      node = node.parentElement;
    }
    const [a, b] = [lum(rgb(getComputedStyle(el).color)), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
}

for (const width of [360, 1280]) {
  test(`${width}：家長頁第一次打開就看得到字數，選中的按鈕看得清楚`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./#/parent');
    const box = page.getByTestId('exam-settings');
    await expect(box.getByRole('button', { name: '一年級上' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('exam-count-final')).toHaveText('84 字');
    await expect(box).not.toContainText('資料準備中');
    for (const route of ['#/parent', '#/exam-review']) {
      await page.goto(`./${route}`);
      await expect(page.locator('.exam-chip.on').first()).toBeVisible();
      expect(await contrast(page, '.exam-chip.on'), route).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('首頁選南一版三年級：家長頁、總複習跟著選，換成沒有的組合寫「還沒有」', async ({ page }) => {
  await page.goto('./#/');
  await page.locator('[data-testid="version-chip"][data-version="n"]').click();
  await page.locator('[data-testid="grade-card"][data-grade="3"]').click();
  await page.goto('./#/exam-review');
  const select = page.getByTestId('exam-select');
  await expect(select.getByRole('button', { name: '南一版' })).toHaveAttribute('aria-pressed', 'true');
  await expect(select.getByRole('button', { name: '三年級上' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('exam-kind-final')).toHaveText('期末（第7–12課）');
  await select.getByRole('button', { name: '康軒版' }).click();
  await expect(page.getByTestId('exam-preparing')).toHaveText('康軒版還沒有三年級上學期，請換別版或別的年級。');
  await page.goto('./#/parent');
  const box = page.getByTestId('exam-settings');
  await expect(box.getByRole('button', { name: '南一版' })).toHaveAttribute('aria-pressed', 'true');
  await box.getByRole('button', { name: '康軒版' }).click();
  await expect(page.getByTestId('exam-count-midterm')).toHaveText('這版還沒有');
});

test('考試範圍只在這一冊有的課裡調，加過頭可以減回來，改了會存', async ({ page }) => {
  await page.goto('./#/exam-review');
  await expect(page.getByTestId('exam-kind-final')).toHaveText('期末（首課～第6課）');
  await expect(page.getByTestId('exam-char-count')).toHaveText('84 字');
  await page.goto('./#/parent');
  await expect(page.getByRole('button', { name: '期末範圍起始課減一' })).toBeDisabled();
  await expect(page.getByRole('button', { name: '期末範圍結束課加一' })).toBeDisabled();
  await page.getByRole('button', { name: '期末範圍起始課加一' }).click();
  await expect(page.getByTestId('exam-count-final')).toHaveText('74 字');
  await page.getByRole('button', { name: '期末範圍結束課減一' }).click();
  await expect(page.getByTestId('exam-range-final')).toContainText('第5課');
  await page.goto('./#/exam-review');
  await expect(page.getByTestId('exam-kind-final')).toHaveText('期末（第1–5課）');
});

for (const [width, height] of [[360, 640], [360, 800], [390, 844], [412, 915], [768, 1024], [1280, 800], [1280, 1000]]) {
  test(`故事書第一頁 ${width}×${height}：提示整句在書上面、不壓翻頁鈕；只有一個籃子`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await unlockStoriesForTest(page, 'k1-01');
    await page.goto('./#/lesson/k1-01/story');
    const caption = page.locator('.gesture-caption');
    await expect(caption).toHaveText('點下一頁，聽故事');
    await page.waitForTimeout(900);
    const report = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const guide = document.querySelector<HTMLElement>('.gesture-guide')!;
      const c = box('.gesture-caption');
      // 提示不收點擊，量遮擋時暫時打開
      guide.style.pointerEvents = 'auto';
      const points = [0.06, 0.25, 0.5, 0.75, 0.94].map((x) => document.elementFromPoint(c.left + c.width * x, c.top + c.height / 2));
      guide.style.pointerEvents = '';
      const hits = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
      const finger = box('.gesture-finger');
      return {
        readable: points.every((el) => el?.closest('.gesture-guide')),
        inside: c.left >= 6 && c.right <= innerWidth - 6 && c.top >= 0,
        blocks: ['.r3-story-next', '.r3-story-prev', '.clay-story-say', '.topbar .round-btn', '.story-pic img'].filter((s) => hits(c, box(s))),
        fingerOnText: [...document.querySelectorAll('.story-words .ruby')].some((el) => hits(finger, el.getBoundingClientRect())),
        fingerOnButton: hits(finger, box('.r3-story-next')),
      };
    });
    expect(report).toEqual({ readable: true, inside: true, blocks: [], fingerOnText: false, fingerOnButton: false });
    // 小芽的籃子照背景圖的位置疊上去：右邊是圖的邊，要剛好貼在畫面右緣，才看不到直的切線，也不會伸到外面
    const basketRight = await page.locator('img.r3-story-sleeping').evaluate((el) => el.getBoundingClientRect().right);
    expect(Math.abs(basketRight - width)).toBeLessThanOrEqual(1);
    await expect(page.getByTestId('story-page')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });
}

for (const width of [360, 390, 1280]) {
  test(`${width}：故事「什麼」「不同」在同一行`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await unlockStoriesForTest(page, 'k1-05');
    await page.goto('./#/lesson/k1-05/story');
    await page.getByTestId('btn-next-page').click();
    await page.getByTestId('btn-next-page').click();
    await expect(page.getByTestId('story-page')).toHaveAttribute('data-page', '2');
    const split = await page.locator('.story-words').evaluate((el) => {
      const chars = [...el.querySelectorAll('.ruby-char')];
      const text = chars.map((c) => c.textContent).join('');
      return ['什麼', '不同'].filter((w) => {
        const at = text.indexOf(w);
        return at < 0 || Math.abs(chars[at].getBoundingClientRect().top - chars[at + 1].getBoundingClientRect().top) > 8;
      });
    });
    expect(split).toEqual([]);
  });
}

for (const width of [360, 1280]) {
  test(`${width}：挑課的卡片字不碰到框，繼續上次進度的說明不被播放鈕蓋住`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./#/exam-review');
    await page.getByRole('button', { name: '一年級下' }).click();
    await page.getByTestId('exam-kind-custom').click();
    for (const n of [1, 3, 5, 7, 9, 11]) await page.getByTestId(`exam-lesson-${n}`).click();
    const report = await page.evaluate(() => ({
      pill: [...document.querySelectorAll('.exam-lesson-btn')].filter((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) > 20).length,
      tight: [...document.querySelectorAll('.exam-lesson-btn')].filter((el) => {
        const box = el.getBoundingClientRect();
        return [...el.children].some((c) => c.getBoundingClientRect().left - box.left < 6);
      }).length,
    }));
    expect(report).toEqual({ pill: 0, tight: 0 });
    await page.getByTestId('exam-start').click();
    await expect(page.getByTestId('dictation-board')).toBeVisible();
    await page.goBack();
    const resume = page.getByTestId('exam-resume');
    await expect(resume).toContainText('第 1 輪・寫到 0/');
    const gap = await resume.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector('small')!);
      const right = Math.max(...[...range.getClientRects()].map((r) => r.right));
      const inner = el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).borderRightWidth);
      return inner - parseFloat(getComputedStyle(el, '::after').width) - right;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
  });
}
