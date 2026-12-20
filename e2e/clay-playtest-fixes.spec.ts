import { unlockQuizzesForTest } from './story-progress-fixture';
import { expect, test, type Locator } from '@playwright/test';

function box(locator: Locator) {
  return locator.evaluate(el => el.getBoundingClientRect().toJSON() as DOMRect);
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
    await expect(toggle).toHaveText('收合');
    await toggle.click();
    await expect(toggle).toHaveText('展開');
    await toggle.click();
    await expect(toggle).toHaveText('收合');
    const last = card.locator('.r1-practice-card').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ratio:1});
    expect(await card.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}
