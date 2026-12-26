import { expect, test, type Page } from '@playwright/test';

// 注音符號距邊框內緣 >= 6 CSS px（Hank 選 B；ㄅㄆㄇ無漢字＋聲調整組，量符號本身）。
async function seed(page: Page) {
  await page.addInitScript(() => localStorage.setItem('bpmf-progress', JSON.stringify({
    version: 1, totalSeconds: 0,
    chars: { 'bpmf-01': Object.fromEntries(['ㄅ', 'ㄆ', 'ㄇ'].map(c => [c, { learnedAt: '2026-12-18T00:00:00Z', writeCount: 1, mistakes: 0 }])) },
    quizStars: { 'bpmf-01': [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3] }, quizMistakes: [], storyRead: {},
  })));
}

for (const width of [320, 360, 390, 1280]) {
  test(`注音符號距邊框內緣 >=6px（寬 ${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : width === 320 ? 568 : 844 });
    await seed(page);
    const failures: unknown[] = [];
    // 地圖站點：符號距站點框內緣（框厚 0，照實量）
    await page.goto('./#/lesson/bpmf-01');
    await expect(page.locator('.station-char').first()).toBeVisible();
    failures.push(...await page.locator('.station-char').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.station')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - r.right).toFixed(2);
      const leftGap = +(r.left - frame.left).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'map', text: el.textContent, gap, leftGap }] : [];
    })));
    // 圖卡測驗選項：符號距選項框內緣（框厚 6px）
    await page.goto('./#/lesson/bpmf-01/picquiz/0');
    await expect(page.locator('.picquiz-option-symbol').first()).toBeVisible();
    failures.push(...await page.locator('.picquiz-option-symbol').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.picquiz-option')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - 6 - r.right).toFixed(2);
      const leftGap = +(r.left - (frame.left + 6)).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'picquiz', text: el.textContent, gap, leftGap }] : [];
    })));
    // 小測驗選項 tile：符號（.ruby）距 tile 生成圖框內緣（框厚 8px）
    await page.goto('./#/lesson/bpmf-01/quiz/0');
    await expect(page.locator('.tile .ruby').first()).toBeVisible();
    failures.push(...await page.locator('.tile .ruby').evaluateAll(els => els.flatMap(el => {
      const frame = el.closest('.tile')!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const gap = +(frame.right - 8 - r.right).toFixed(2);
      const leftGap = +(r.left - (frame.left + 8)).toFixed(2);
      return gap < 6 || leftGap < 6 ? [{ route: 'quiz', text: el.textContent, gap, leftGap }] : [];
    })));
    expect(failures).toEqual([]);
  });

  // #763：圓圓臉鈕／喇叭鈕命中區 >=56px（首頁/地圖/圖卡）
  test(`陪伴泡泡按鈕 >=56px（寬 ${width}）`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1280 ? 800 : width === 320 ? 568 : 844 });
    await seed(page);
    const small: unknown[] = [];
    for (const route of ['./#/', './#/lesson/bpmf-01', './#/lesson/bpmf-01/picquiz/0']) {
      await page.goto(route);
      await expect(page.locator('.companion-say').first()).toBeVisible();
      small.push(...await page.locator('.companion-face-btn, .companion-say').evaluateAll(
        (els, route) => els.flatMap(el => {
          const r = el.getBoundingClientRect();
          return r.width < 56 || r.height < 56
            ? [{ route, cls: el.className, w: +r.width.toFixed(1), h: +r.height.toFixed(1) }] : [];
        }), route));
    }
    expect(small).toEqual([]);
  });
}

test('320×568：十關地圖的陪伴泡泡不蓋住關卡，第一站點中央能進入', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (let number = 1; number <= 10; number++) {
    const lesson = `bpmf-${String(number).padStart(2, '0')}`;
    await page.goto(`./#/lesson/${lesson}`);
    const station = page.locator('.station').first();
    await expect(station).toBeVisible();
    const layout = await station.evaluate(el => {
      const map = el.closest('.clay-lesson-map')!;
      const bubble = map.querySelector('.companion-bubble')!.getBoundingClientRect();
      const story = map.querySelector('.story-progress')!.getBoundingClientRect();
      const buttons = [...map.querySelectorAll('.companion-face-btn,.companion-say')];
      const stations = [...map.querySelectorAll('.station')];
      const hit = (node: Element) => {
        const r = node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      };
      return {
        storyGap: bubble.top - story.bottom,
        stationGap: Math.min(...stations.map(s => s.getBoundingClientRect().top)) - bubble.bottom,
        controls: buttons.map(button => {
          const r = button.getBoundingClientRect();
          return { width: r.width, height: r.height, hit: hit(button) };
        }),
        // A station beyond the current viewport is not an occluded station.
        // Check visible centers here, then scroll and check every station below.
        blocked: stations.filter(s => {
          const r = s.getBoundingClientRect();
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          return x >= 0 && x < innerWidth && y >= 0 && y < innerHeight && !hit(s);
        }).map(s => s.textContent),
      };
    });
    expect(layout.storyGap, lesson).toBeGreaterThanOrEqual(6);
    expect(layout.stationGap, lesson).toBeGreaterThanOrEqual(6);
    expect(layout.controls, lesson).toEqual([
      { width: 56, height: 56, hit: true },
      { width: 56, height: 56, hit: true },
    ]);
    expect(layout.blocked, lesson).toEqual([]);
    // Actual scroll intent ends the app's bounded return-scroll restoration.
    // Otherwise programmatic scrollIntoView alone can race its pending timer.
    await page.mouse.move(160, 280);
    await page.mouse.wheel(0, 120);
    const allStations = page.locator('.clay-lesson-map .station');
    for (const target of await allStations.all()) {
      await target.scrollIntoViewIfNeeded();
      expect(await target.evaluate(el => {
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        return x >= 0 && x < innerWidth && y >= 0 && y < innerHeight
          && el.contains(document.elementFromPoint(x, y));
      }), lesson + ' ' + await target.getAttribute('aria-label')).toBe(true);
    }
    if (number === 1) {
      await station.scrollIntoViewIfNeeded();
      const rect = (await station.boundingBox())!;
      await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await expect(page).toHaveURL(new RegExp(`#/lesson/bpmf-01/char/${encodeURIComponent('ㄅ')}/image$`));
      await expect(page.getByTestId('image-memory')).toBeVisible();
    }
  }
});

test('短版地圖跨寬度不互蓋，超矮視窗可以捲到最後一站與繼續鈕', async ({ page }) => {
  for (const [width, height] of [[320, 480], [320, 620], [320, 621], [340, 568], [341, 568], [360, 640], [390, 700], [412, 730], [390, 844], [640, 568], [640, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('./#/lesson/bpmf-01');
    const first = page.locator('.station').first();
    await expect(first).toBeVisible();
    const gap = await first.evaluate(el => {
      const bubble = el.closest('.clay-lesson-map')!.querySelector('.companion-bubble')!;
      return el.getBoundingClientRect().top - bubble.getBoundingClientRect().bottom;
    });
    expect(gap, `${width}×${height}`).toBeGreaterThanOrEqual(6);
    const last = page.locator('.station').last();
    const cta = page.getByRole('button', { name: '繼續這一課' });
    expect(await cta.evaluate(button => {
      const a = button.getBoundingClientRect();
      return [...button.closest('.clay-lesson-map')!.querySelectorAll('.station-char,.station-label')].filter(label => {
        const b = label.getBoundingClientRect();
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      }).map(label => label.textContent);
    }), `${width}×${height}`).toEqual([]);
    for (const target of [last, cta]) {
      await target.scrollIntoViewIfNeeded();
      expect(await target.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), `${width}×${height}`).toBe(true);
    }
  }
});
