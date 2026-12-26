import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const ids = Array.from({ length: 10 }, (_, i) => `bpmf-${String(i + 1).padStart(2, '0')}`);

for (const [width, height] of [[320, 568], [568, 320], [360, 480], [360, 568], [360, 640], [360, 800], [390, 568], [390, 844], [412, 568], [412, 730], [430, 568], [480, 568], [500, 480], [500, 568], [560, 568], [560, 620], [600, 568], [620, 568], [640, 480], [640, 568], [640, 620], [640, 640], [640, 844], [641, 568], [768, 1024], [1280, 800]]) {
  test(`地圖 ${width}×${height}：注音看得清楚、不蓋住圖示和別站；星星格數＝這一關最多幾顆`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem('bpmf-voice-note-seen', '1'));
    for (const id of ids) {
      const lesson = JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8')) as { quizzes: unknown[]; groups: unknown[] };
      await page.goto(`./#/lesson/${id}`);
      await expect(page.locator('.map-title')).toContainText(`第 ${Number(id.slice(-2))} 關`);
      await expect(page.locator('.clay-map-stars img')).toHaveCount(3 * (lesson.quizzes.length + lesson.groups.length));
      const report = await page.evaluate(() => {
        const box = (el: Element) => el.getBoundingClientRect();
        const hits = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        const labels = [...document.querySelectorAll('.station-char, .station-label')];
        const stations = [...document.querySelectorAll('.station')];
        const others = [...document.querySelectorAll('.clay-map-next, .companion-bubble, .story-progress, .map-title, .topbar .round-btn')];
        const stars = box(document.querySelector('.clay-map-stars')!);
        return {
          tooSmall: labels.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).length,
          // 圓牌中間 70% 是打勾、播放、鎖頭
          onIcon: labels.filter((el) => { const r = box(el.closest('.station')!); return box(el).top < r.top + r.height * 0.8; }).length,
          onOther: labels.filter((el) => stations.some((st) => !st.contains(el) && hits(box(el), box(st))) || labels.some((x) => x !== el && hits(box(el), box(x))) || others.some((o) => hits(box(el), box(o)))).map((el) => el.textContent),
          offEdge: labels.filter((el) => box(el).left < 6 || box(el).right > innerWidth - 6 || box(el).bottom > document.documentElement.scrollHeight).length,
          starsOn: others.filter((o) => hits(stars, box(o))).map((o) => o.className),
        };
      });
      expect(report, id).toEqual({ tooSmall: 0, onIcon: 0, onOther: [], offEdge: 0, starsOn: [] });
    }
  });
}
