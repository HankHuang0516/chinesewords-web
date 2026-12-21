import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Locator } from '@playwright/test';

function box(locator: Locator) {
  return locator.evaluate(el => el.getBoundingClientRect().toJSON() as DOMRect);
}

// On narrow WebKit, scroll can still move after Playwright's implicit
// scroll-to-click. Settle the real button in the viewport before clicking.
async function clickSettledToggle(toggle: Locator) {
  await toggle.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect.poll(() => toggle.evaluate(async el => {
    const initial = el.getBoundingClientRect();
    for (let frame = 0; frame < 3; frame++) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const current = el.getBoundingClientRect();
      if (Math.abs(current.y - initial.y) > .5 || Math.abs(current.x - initial.x) > .5) return false;
    }
    return el.contains(document.elementFromPoint(initial.x + initial.width / 2, initial.y + initial.height / 2));
  }), { message: '課程紀錄按鈕位置穩定且可點' }).toBe(true);
  await toggle.click();
}

const sizes = [[1024, 768], [390, 844], [412, 730], [360, 640]] as const;
for (const [width, height] of sizes) {
  test(`試玩清單：${width}×${height} 首頁、課程地圖、測驗及設定`, async ({ page }, info) => {
    await unlockQuizzesForTest(page, 'k1-01');
    test.skip(info.project.name === 'ipad' && width < 1024 || info.project.name === 'mobile' && width === 1024);
    await page.setViewportSize({ width, height });
    // 看板 #598：站內錄音已上線後提示本來不跳，要驗提示本身必須把
    // 錄音（voice/common/index.json warm）與台灣 TTS 兩個來源都關掉，
    // 不能只 mock getVoices 靠測試機環境（同 m3／board203 量法）。
    await page.route('**/voice/common/index.json', route => route.fulfill({
      json: { version: 'test', files: {}, warm: [] },
    }));
    await page.addInitScript(() => {
      const emptySpeech = Object.assign(new EventTarget(), {
        getVoices: () => [],
        cancel() {},
        resume() {},
        speak() {},
      });
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: emptySpeech });
    });

    await page.goto('./#/');
    const note = page.getByTestId('voice-first-note');
    await expect(note).toBeVisible();
    expect((await box(note)).height).toBeLessThanOrEqual(62);
    const actionBackground = await page.locator('.home .topbar-actions').evaluate(el => getComputedStyle(el).backgroundColor);
    expect(actionBackground).toMatch(/^rgb\(/);
    await note.locator('summary').click();
    await expect(note.getByText('這台裝置還沒有台灣國語聲音', {exact:false})).toBeVisible();
    await note.getByTestId('voice-note-dismiss').click();
    await expect(note).toHaveCount(0);
    // Term sections are all rendered on the home page now (no term nav);
    // the second-semester heading must be reachable by scrolling.
    const termHeading = page.getByRole('heading', {name:'一年級下學期'});
    await termHeading.scrollIntoViewIfNeeded();
    await expect(termHeading).toBeInViewport();

    await page.goto('./#/lesson/k1b-05');
    await expect(page.getByRole('button',{name:'繼續這一課'}).getByText('繼續學習')).toBeVisible();
    const cue = page.getByRole('button',{name:'往下還有故事書'});
    await expect(cue).toBeInViewport({ratio:1});
    await cue.click();
    await expect(page.getByTestId('story-station')).toBeInViewport({ratio:1});
    await expect(page).toHaveURL(/#\/lesson\/k1b-05$/);

    await page.goto('./#/lesson/k1-01/quiz/1');
    const slot = page.getByTestId('slot');
    await expect(slot).toBeVisible();
    const progress = await box(page.getByTestId('quiz-progress').locator('.quiz-question-count'));
    const sentence = await box(page.locator('.quiz-sentence .slots'));
    expect(sentence.top - progress.bottom).toBeGreaterThanOrEqual(6);
    expect((await box(slot)).top - progress.bottom).toBeGreaterThanOrEqual(6);
    await expect(page.getByTestId('btn-next')).toBeInViewport({ratio:1});
    await expect(page.getByTestId('btn-next')).toBeDisabled();
    page.once('dialog',dialog=>dialog.accept());

    await page.goto('./#/settings');
    const panel = page.locator('.clay-settings-panel');
    await expect(panel).toBeInViewport({ratio:1});
    const inside = await box(panel);
    for (const button of await page.locator('.setting-row button').all()) {
      const b = await box(button);
      expect(Math.min(b.width,b.height)).toBeGreaterThanOrEqual(56);
      expect(Math.min(b.left - inside.left, inside.right - b.right, b.top - inside.top, inside.bottom - b.bottom)).toBeGreaterThanOrEqual(6);
    }

    await page.goto('./#/parent');
    const card = page.locator('[data-lesson="k1-01"]');
    const toggle = card.getByTestId('parent-lesson-toggle');
    await expect(card.locator('.r1-practice-card').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(toggle).toHaveText('收合');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await clickSettledToggle(toggle);
    await expect(toggle).toHaveText('展開');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await clickSettledToggle(toggle);
    await expect(toggle).toHaveText('收合');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const last = card.locator('.r1-practice-card').last();
    await last.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    await expect(last).toBeInViewport({ratio:1});
    expect(await card.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}
