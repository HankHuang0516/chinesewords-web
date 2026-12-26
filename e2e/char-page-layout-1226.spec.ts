import { expect, test, type Page } from '@playwright/test';

// 12/26 巡檢：句子框的字壓在金框上、標點跑到行首、小芽蓋住字、提示躲在框後面、字卡的字偏左、平板寫字格太小。
// 全部 5,142 句在 360／390／820／1180／1280 掃過都是 0；這裡留最短、一般、最長和有標點的幾句當守門。
const SIZES = [[360, 740], [390, 844], [820, 1180], [1180, 820], [1280, 800]] as const;
const SENTENCES = [['k1-03', '陪'], ['hanlin-g2-a-l01', '候'], ['hanlin-g6-b-l02', '港'], ['hanlin-g6-a-l02', '慘'], ['hanlin-g6-a-l06', '窘']] as const;

const open = async (page: Page, path: string) => {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
  });
  await page.goto(`./#/lesson/${path}`);
};

for (const [width, height] of SIZES) {
  test(`拼句 ${width}×${height}：字不碰金框、標點不在行首、小芽和提示不蓋字`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const [lesson, char] of SENTENCES) {
      await open(page, `${lesson}/char/${encodeURIComponent(char)}/sentence`);
      await expect(page.locator('.gesture-caption')).toHaveText('點開始拼');
      await page.waitForTimeout(500);
      const show = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const over = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
        const line = document.querySelector('.sentence-show > .ruby-line')!;
        const frame = box(line);
        let left = Infinity;
        const heads: string[] = [];
        let lastRow = 0;
        for (const char of line.querySelectorAll('.ruby-char')) {
          if (box(char).left < left) { heads.push(char.textContent!); lastRow = 0; }
          if (!/[，。！？、]/.test(char.textContent!)) lastRow += 1;
          left = box(char).left;
        }
        // 「，。」小小的在格子中間，量看得到的那一塊
        const chars = [...line.querySelectorAll('.ruby-char')].map((e) => {
          const r = box(e);
          const blank = /^[，。、；：]$/.test(e.textContent!) ? r.width * 0.4 : 0;
          return { left: r.left + blank, right: r.right - blank, top: r.top, bottom: r.bottom };
        });
        // 最長的句子在 360 寬沒有空位時提示收起來，不硬塞
        const guide = document.querySelector<HTMLElement>('.gesture-caption')!;
        const shown = getComputedStyle(guide).visibility !== 'hidden';
        const caption = box(guide);
        const mascot = box(document.querySelector('.r1-learning-mascot')!);
        const button = box(document.querySelector('[data-testid="btn-scatter"]')!);
        return {
          inset: Math.min(...chars.map((c) => Math.min(c.left - frame.left, frame.right - c.right))),
          vertical: Math.min(...chars.map((c) => Math.min(c.top - frame.top, frame.bottom - c.bottom))),
          heads,
          rows: [...line.querySelectorAll('.ruby-row')].map((row) => [...row.querySelectorAll('.ruby-char')].map((c) => c.textContent).join('')),
          mascot: over(mascot, frame) || over(mascot, button),
          shown,
          lastRow: heads.length > 1 ? lastRow : 99,
          layer: Number(getComputedStyle(guide.closest('.gesture-guide')!).zIndex),
          caption: shown && (over(caption, frame) || over(caption, button) || over(caption, mascot) || caption.top < button.bottom),
          title: Math.min(box(document.querySelector('.map-title')!).left, innerWidth - box(document.querySelector('.map-title')!).right),
          edge: Math.min(frame.left, innerWidth - frame.right, ...(shown ? [caption.left, innerWidth - caption.right, innerHeight - caption.bottom] : [])),
        };
      });
      expect(show.inset, `${lesson}「${char}」字離框左右`).toBeGreaterThanOrEqual(20);
      expect(show.vertical, `${lesson}「${char}」字離框上下`).toBeGreaterThanOrEqual(12);
      expect(show.heads.filter((c) => /[，。！？、]/.test(c)), '行首不可以是標點').toEqual([]);
      expect(show.lastRow, `${lesson}「${char}」最後一行不可以只有一個字`).toBeGreaterThanOrEqual(2);
      if (char === '候') expect(show.rows, '詞不拆成兩行').toEqual(width === 360 ? ['放學的', '時候，我在', '校門口', '等媽媽'] : width === 390 ? ['放學的時候，', '我在校門口', '等媽媽'] : ['放學的時候，', '我在校門口等媽媽']);
      expect(show.layer, '提示要在手機背景上面').toBeGreaterThanOrEqual(1);
      expect(show.shown || width === 360, '「點開始拼」看得到').toBe(true);
      expect(show.mascot, '小芽蓋住句子框或按鈕').toBe(false);
      expect(show.caption, '「點開始拼」要在按鈕下面、沒被蓋住').toBe(false);
      expect(show.edge).toBeGreaterThanOrEqual(0);
      expect(show.title, '標題不出畫面').toBeGreaterThanOrEqual(0);

      await page.getByTestId('btn-scatter').click();
      await expect(page.getByTestId('slot').first()).toBeVisible();
      await page.waitForTimeout(100);
      const build = await page.evaluate(() => {
        const box = (e: Element) => e.getBoundingClientRect();
        const over = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
        const cards = [...document.querySelectorAll('.slot, .tile')];
        const mascot = box(document.querySelector('.r1-learning-mascot')!);
        const middle = (r: DOMRect) => (r.left + r.right) / 2;
        const slots = [...document.querySelectorAll('.slot')].map(box);
        const gap = Math.min(...slots.slice(1).map((r, i) => (Math.abs(r.top - slots[i].top) < 2 ? r.left - slots[i].right : Infinity)));
        const rects = cards.map(box);
        return {
          gap,
          side: Math.min(...slots.map((r) => Math.min(r.left, innerWidth - r.right))),
          hit: Math.min(...cards.map((e) => (e as HTMLElement).offsetWidth)),
          off: Math.max(...[...document.querySelectorAll('.tile')].map((t) => Math.abs(middle(box(t.querySelector('.ruby-char')!)) - middle(box(t))))),
          outside: Math.max(...rects.map((r) => Math.max(-r.left, r.right - innerWidth, r.bottom - innerHeight))),
          mascot: rects.some((r) => over(mascot, r)),
          center: Math.abs((Math.min(...rects.map((r) => r.left)) + Math.max(...rects.map((r) => r.right))) / 2 - innerWidth / 2),
        };
      });
      if (width > 760) expect(build.gap, '白格子要看得出一格一格').toBeGreaterThanOrEqual(6);
      if (char === '窘') {
        expect(build.side, '最左、最右的格子離螢幕邊').toBeGreaterThanOrEqual(7.9);
        expect(build.hit, '字卡能按的寬度').toBeGreaterThanOrEqual(56);
      }
      expect(build.off, '注音沒顯示時字在卡片正中間').toBeLessThanOrEqual(2);
      expect(build.outside, '字卡不超出畫面').toBeLessThanOrEqual(0.5);
      expect(build.mascot, '小芽蓋住字卡').toBe(false);
      expect(build.center, '格子和字卡在畫面中間').toBeLessThanOrEqual(6);
      await page.evaluate(() => localStorage.removeItem('chinesewords-progress'));
      await page.goto('about:blank');
    }
  });

  test(`寫字 ${width}×${height}：寫字格夠大，提示在格子下面、不出畫面`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, `hanlin-g2-a-l01/char/${encodeURIComponent('充')}/stroke`);
    await expect(page.locator('.stroke-hint')).toContainText('跟著手指，寫第一筆', { timeout: 60_000 });
    const seen = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const [writer, hint, next] = [box('[data-testid="writer-box"]'), box('.stroke-hint'), box('[data-testid="btn-next"]')];
      return { size: writer.width, below: hint.top - writer.bottom, side: Math.min(hint.left, innerWidth - hint.right), next: innerHeight - next.bottom, scroll: document.documentElement.scrollHeight - innerHeight };
    });
    if (width === 820) expect(seen.size).toBeGreaterThanOrEqual(420);
    if (width > 1000) expect(seen.size).toBeGreaterThanOrEqual(440);
    expect(seen.below).toBeGreaterThanOrEqual(0);
    expect(seen.side).toBeGreaterThanOrEqual(8);
    expect(seen.next, '「下一步」不用捲動').toBeGreaterThanOrEqual(0);
    expect(seen.scroll).toBeLessThanOrEqual(0);
  });
}

for (const [width, height] of [[390, 844], [820, 1180], [1280, 800]] as const) {
  test(`拼完 ${width}×${height}：插圖貼近白框，四邊一樣`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, `hanlin-g2-a-l01/char/${encodeURIComponent('候')}/sentence`);
    await page.getByTestId('btn-scatter').click();
    const slots = page.getByTestId('slot');
    await expect(slots.first()).toBeVisible();
    const answer = await slots.evaluateAll((list) => list.map((slot) => slot.getAttribute('data-expected')!));
    for (const [i, char] of answer.entries()) {
      await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
      await slots.nth(i).click();
    }
    const picture = page.locator('[data-testid="emoji-pic"] img');
    await expect(picture).toBeVisible();
    const edge = await picture.evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      const [a, b] = [img.parentElement!.getBoundingClientRect(), img.getBoundingClientRect()];
      return { sides: [b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom], shape: Math.abs(b.width / b.height - img.naturalWidth / img.naturalHeight) };
    });
    // 白框自己的邊 5px＋留白 8px
    for (const side of edge.sides) { expect(side).toBeGreaterThanOrEqual(8); expect(side).toBeLessThanOrEqual(17); }
    expect(edge.shape, '插圖沒有被拉扁').toBeLessThan(0.03);
  });
}

test('拼詞：四張字卡一定排一排、不拉長', async ({ page }) => {
  await open(page, `hanlin-g2-a-l01/char/${encodeURIComponent('候')}/word`);
  await expect(page.getByTestId('tile')).toHaveCount(4);
  for (const [width, height] of [[390, 844], [768, 1024], [820, 1180], [1180, 820]] as const) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(300);
    const cards = await page.getByTestId('tile').evaluateAll((tiles) => tiles.map((e) => { const t = e as HTMLElement; return { top: t.offsetTop, ratio: t.offsetHeight / t.offsetWidth }; }));
    expect(Math.max(...cards.map((c) => c.top)) - Math.min(...cards.map((c) => c.top)), `${width} 一排`).toBeLessThan(4);
    expect(Math.max(...cards.map((c) => c.ratio)), `${width} 高寬比`).toBeLessThan(1.25);
  }
});
