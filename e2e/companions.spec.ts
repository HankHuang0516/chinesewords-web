import { expect, test, type Page } from '@playwright/test';

// 看板 #101：主線故事本領、圓圓台詞固定聲音播放、10–15 分鐘休息提醒。

async function seedLearnedGroups(page: Page, groups: number) {
  await page.goto('./#/');
  await page.evaluate(async (n) => {
    const index = await (await fetch('content/index.json')).json();
    const lessons = index.grades
      .filter((g: { open: boolean }) => g.open)
      .flatMap((g: { terms: { lessons: unknown[] }[] }) => g.terms.flatMap((t) => t.lessons))
      .filter((l: { ready: boolean; file?: string }) => l.ready && l.file);
    const chars: Record<string, Record<string, unknown>> = {};
    for (const lesson of lessons.slice(0, n)) {
      chars[lesson.id] = Object.fromEntries(
        [...lesson.chars].map((c: string) => [
          c,
          {
            learnedAt: '2026-12-16T00:00:00.000Z',
            writeCount: 1,
            mistakes: 0,
            lastPracticedAt: '2026-12-16T00:00:00.000Z',
          },
        ]),
      );
    }
    localStorage.setItem(
      'bpmf-progress',
      JSON.stringify({
        version: 1, chars, quizStars: {}, quizMistakes: [], storyRead: {}, totalSeconds: 0,
      }),
    );
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('bpmf-voice-note-seen', '1');
  }, groups);
  await page.reload();
}

test('主線：逐組完成多一個本領，重開保留', async ({ page }, info) => {
  await seedLearnedGroups(page, 0);
  await expect(page.getByTestId('story-progress')).toContainText('圓圓會 0 個本領');
  await expect(page.locator('[data-testid="story-ability"][data-unlocked="true"]')).toHaveCount(0);

  await seedLearnedGroups(page, 3);
  await expect(page.getByTestId('story-progress')).toContainText('圓圓會 3 個本領');
  const unlocked = page.locator('[data-testid="story-ability"][data-unlocked="true"]');
  await expect(unlocked).toHaveCount(3);
  await expect(unlocked.nth(0)).toHaveText('揮手');
  await expect(unlocked.nth(1)).toHaveText('跳');
  await expect(unlocked.nth(2)).toHaveText('轉圈');
  await expect(page.getByTestId('story-progress')).toContainText('拍手');

  // 重開（reload）保留
  await page.reload();
  await expect(page.locator('[data-testid="story-ability"][data-unlocked="true"]')).toHaveCount(3);

  if (process.env.COMPANION_SHOTS) {
    await page.screenshot({ path: `${process.env.COMPANION_SHOTS}/home-${info.project.name}.png` });
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('圓圓問候台詞：點喇叭實際播放固定聲音（.mp3.b64?v= 解碼）', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[] };
    w.__played = [];
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      w.__played.push(this.src);
      return origPlay.call(this).catch(() => undefined);
    };
  });
  await seedLearnedGroups(page, 1);
  const bubble = page.getByTestId('home-greeting');
  await expect(bubble).toBeVisible();
  await expect(bubble).toHaveAttribute('data-category', 'greeting');
  await bubble.getByTestId('companion-say').click();
  await expect
    .poll(async () =>
      page.evaluate(() => (window as unknown as { __played: string[] }).__played),
    )
    .toEqual(expect.arrayContaining([expect.stringMatching(/^blob:/)]));
});

test('還沒玩過：圓圓用自己的錄音先自我介紹；玩過之後才說別的', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[]; __spoken: string[] };
    w.__played = [];
    w.__spoken = [];
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.startsWith('blob:')) w.__played.push(this.src);
      return origPlay.call(this).catch(() => undefined);
    };
    if (window.speechSynthesis) {
      window.speechSynthesis.speak = (u) => { if (u.text !== '。') w.__spoken.push(u.text); };
    }
  });
  await seedLearnedGroups(page, 0);
  const bubble = page.getByTestId('home-greeting');
  await expect(bubble.locator('.companion-text')).toHaveText('你好，我是圓圓！');
  await bubble.getByTestId('companion-say').click();
  await expect
    .poll(async () => page.evaluate(() => (window as unknown as { __played: string[] }).__played))
    .toEqual(expect.arrayContaining([expect.stringMatching(/^blob:/)]));
  // 播的是錄音，沒有用裝置聲音代念
  expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)).toEqual([]);
  await seedLearnedGroups(page, 1);
  await expect(bubble.locator('.companion-text')).not.toHaveText('你好，我是圓圓！');
});

test('小芽在招牌後面探頭：頭露出來、身體下緣被招牌擋住、不碰右上按鈕', async ({ page }) => {
  await seedLearnedGroups(page, 0);
  for (const width of [360, 390, 641, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
    const [sprout, sign, actions] = [await box('.home-mascot img'), await box('.app-title'), await box('.home .topbar-actions')];
    expect(sprout.y + sprout.height, `${width} 身體下緣`).toBeGreaterThan(sign.y);
    expect(sprout.y + sprout.height, `${width} 身體下緣`).toBeLessThan(sign.y + sign.height);
    expect(sprout.x, `${width} 左`).toBeGreaterThan(sign.x);
    expect(sprout.x + sprout.width, `${width} 右`).toBeLessThan(sign.x + sign.width);
    if (width > 640) expect(sprout.x + sprout.width, `${width} 按鈕`).toBeLessThanOrEqual(actions.x);
  }
});

test('休息提醒：可控時鐘實際遊玩 12 分鐘觸發、只一次、不擋畫面', async ({ page }, info) => {
  await page.clock.install({ time: new Date('2026-12-16T10:00:00') });
  await seedLearnedGroups(page, 0);
  await expect(page.getByTestId('rest-banner')).toHaveCount(0);
  const firstLesson = page.getByTestId('lesson-card').first();
  await expect(firstLesson).toBeVisible();
  // Let every timer tick fire and interact before the 60-second idle cutoff.
  for (let m = 0; m < 14; m++) {
    await page.mouse.click(20, 20);
    await page.clock.runFor(50 * 1000);
  }
  const banner = page.getByTestId('rest-banner');
  // 700 seconds of interaction is still below the 720-second threshold.
  await expect(banner).toHaveCount(0);
  await page.mouse.click(20, 20);
  await page.clock.runFor(50 * 1000);
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('休息');
  if (process.env.COMPANION_SHOTS) {
    await page.screenshot({ path: `${process.env.COMPANION_SHOTS}/rest-${info.project.name}.png` });
  }
  await page.getByTestId('rest-dismiss').click();
  await expect(banner).toHaveCount(0);
  // 同日再玩不重複催
  for (let m = 0; m < 15; m++) {
    await page.mouse.click(20, 20);
    await page.clock.runFor(50 * 1000);
  }
  await expect(page.getByTestId('rest-banner')).toHaveCount(0);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await firstLesson.click();
  await expect(page.getByTestId('station').first()).toBeVisible();
});

test('休息提醒：閒置不誤觸', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T10:00:00') });
  await seedLearnedGroups(page, 0);
  await page.clock.fastForward(30 * 60 * 1000);
  await expect(page.getByTestId('rest-banner')).toHaveCount(0);
});
