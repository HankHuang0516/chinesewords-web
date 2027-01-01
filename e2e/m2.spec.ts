import { passDictation, writeCharacter } from './write-character';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';

const lesson1 = JSON.parse(readFileSync('public/content/k1-01.json', 'utf-8')) as Lesson;

async function dragTileToSlot(page: Page, char: string, slotIndex: number, filled = true) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator(`[data-testid="slot"][data-index="${slotIndex}"]`);
  const tb = await tile.boundingBox();
  const sb = await slot.boundingBox();
  if (!tb || !sb) throw new Error(`找不到字卡 ${char} 或格子 ${slotIndex}`);
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 12 });
  await page.mouse.up();
  if (filled) {
    // After the last slot, sentence completion unmounts the board. The
    // enabled Next button is the durable success signal if polling was late.
    await expect(slot.and(page.locator('[data-filled="true"]'))
      .or(page.locator('[data-testid="btn-next"]:enabled')).first()).toBeVisible();
  }
}

async function fillSlots(page: Page, expected: string[]) {
  for (let i = 0; i < expected.length; i++) {
    await dragTileToSlot(page, expected[i], i);
  }
}

async function seedProgress(page: Page, progress: unknown) {
  await page.addInitScript((p) => {
    localStorage.setItem('chinesewords-progress', JSON.stringify(p));
  }, progress);
}

function learnedProgress(chars: string[], extra: Record<string, unknown> = {}) {
  const now = new Date().toISOString();
  return {
    version: 1,
    chars: {
      'k1-01': Object.fromEntries(
        chars.map((c) => [
          c,
          { learnedAt: now, writeCount: 1, mistakes: 0, lastPracticedAt: now },
        ]),
      ),
    },
    quizStars: {},
    quizMistakes: [],
    storyRead: {},
    totalSeconds: 600,
    ...extra,
  };
}

test('小測驗：先答錯碎一顆心，再全答對拿星星', async ({ page }, testInfo) => {
  test.skip(!['ipad', 'webkit-ipad'].includes(testInfo.project.name), '只在 iPad（Chromium/WebKit）跑');
  await seedProgress(page, learnedProgress(lesson1.groups[0]));
  await page.goto('./#/lesson/k1-01');
  const quizStation = page.locator('[data-testid="quiz-station"][data-quiz-index="0"]');
  await expect(quizStation).toHaveAttribute('data-state', 'unlocked');
  // 第二段還沒學，測驗與故事書鎖著
  await expect(page.locator('[data-testid="quiz-station"][data-quiz-index="1"]')).toHaveAttribute(
    'data-state',
    'locked',
  );
  await expect(page.locator('[data-testid="story-station"]')).toHaveAttribute(
    'data-state',
    'locked',
  );
  await quizStation.click();

  await expect(page.locator('[data-testid="hearts"]')).toHaveAttribute('data-hearts', '5');
  const first = lesson1.quizzes[0].items[0];
  const wrong = first.options.find((o) => o !== first.answer)!;
  await dragTileToSlot(page, wrong, 0, false);
  await expect(page.locator('[data-testid="hearts"]')).toHaveAttribute('data-hearts', '4');
  await expect(page.locator('[data-testid="slot"][data-index="0"]')).toHaveAttribute(
    'data-filled',
    'false',
  );

  for (const item of lesson1.quizzes[0].items) {
    await dragTileToSlot(page, item.answer, 0);
    await expect(page.getByText('答對了')).toBeVisible();
    await page.locator('[data-testid="btn-next"]').click();
  }
  // 剩 4 顆心 = 2 星
  await expect(page.locator('[data-testid="quiz-stars"]')).toHaveAttribute('data-stars', '2');
  await page.getByRole('button', { name: '回地圖' }).click(); // 看板 #982
  await expect(quizStation).toHaveAttribute('data-state', 'done');
});

async function expectLessonImage(page: Page, selector: string) {
  const img = page.locator(selector);
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute('data-art-id', /^k1-01\//);
  await expect.poll(() => img.evaluate((element: HTMLImageElement) =>
    element.complete && element.naturalWidth > 0 && element.naturalHeight > 0,
  )).toBe(true);
}

for (let groupIndex = 0; groupIndex < lesson1.groups.length; groupIndex++) {
test(`第 1 課第 ${groupIndex + 1} 組從頭玩到${groupIndex === lesson1.groups.length - 1 ? '故事書' : '小測驗'}`, async ({ page }, testInfo) => {
  const field = testInfo.project.name === 'mobile';
  if (field) await page.setViewportSize({width:412,height:730});
  const done = new Set<string>();
  async function shot(name: string) {
    if (!field || !process.env.CLAY_FIELD_SHOTS || done.has(name)) return;
    done.add(name);
    const bg = page.getByTestId('screen-bg').locator('img');
    if (await bg.count() === 1) {
      await expect.poll(() => bg.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    await page.screenshot({path:`${process.env.CLAY_FIELD_SHOTS}/${name}-412.png`, animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:`${process.env.CLAY_FIELD_SHOTS}/${name}-390-target-size.png`, animations:'disabled'});
    await page.setViewportSize({width:412,height:730});
  }
  test.setTimeout(600_000);
  if (groupIndex > 0) {
    await seedProgress(page, learnedProgress(lesson1.groups.slice(0, groupIndex).flat(), {
      quizStars: { 'k1-01': Array(groupIndex).fill(3) },
    }));
  }
  await page.goto('./#/');
  await page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]').click();

  await shot('map');
  for (let gi = groupIndex; gi <= groupIndex; gi++) {
    for (const char of lesson1.groups[gi]) {
      const data = lesson1.chars.find((c) => c.char === char)!;
      await page.locator(`[data-testid="station"][data-char="${char}"]`).click();
      await expect(page.getByTestId('btn-next')).toBeDisabled();
      await shot('stroke');
      if (field && process.env.CLAY_FIELD_SHOTS && !done.has('writing')) {
        await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz',{timeout:30_000});
        await shot('writing');
      }
      await writeCharacter(page, data);
      await passDictation(page, data);
      await shot('word');
      for (const word of data.words) {
        await fillSlots(page, [...word.w]);
        await page.locator('[data-testid="btn-next"]').click();
      }
      await shot('sentence');
      // #905：照流程做完拼詞後，與拼詞同題的拼句不重出（Hank #407）；
      // 只做實際會出的拼句（如「拍」拼句拍一拍已在拼詞出過、直接回地圖）。
      const wordTexts = new Set(data.words.map((w) => w.w));
      for (const sentence of data.sentences.filter((s) => !wordTexts.has(s.text))) {
        await page.locator('[data-testid="btn-scatter"]').click();
        const expected = sentence.ruby
          .filter((r) => r.z !== null || /[一-鿿]/.test(r.c))
          .map((r) => r.c);
        await fillSlots(page, expected);
        await expectLessonImage(page, '[data-testid="emoji-pic"] img');
        await shot('sentence-done');
        await page.locator('[data-testid="btn-next"]').click();
      }
      await expect(
        page.locator(`[data-testid="station"][data-char="${char}"]`),
      ).toHaveAttribute('data-state', 'learned');
    }
    const quizStation = page.locator(`[data-testid="quiz-station"][data-quiz-index="${gi}"]`);
    await expect(quizStation).toHaveAttribute('data-state', 'unlocked');
    await quizStation.click();
    for (const item of lesson1.quizzes[gi].items) {
      await expectLessonImage(page, '[data-testid="quiz-pic"] img[data-art-id^="k1-01/"]');
      await shot('quiz-answering');
      await dragTileToSlot(page, item.answer, 0);
      await expect(page.getByTestId('btn-next')).toBeEnabled();
      await shot('quiz-correct');
      await page.getByTestId('btn-next').click();
    }
    await expect(page.getByTestId('quiz-finished')).toBeVisible();
    await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','3');
    await shot('result');
    await page.getByRole('button', { name: '回地圖' }).click(); // 看板 #982
    await expect(quizStation).toHaveAttribute('data-state', 'done');
  }

  if (field && groupIndex === lesson1.groups.length - 1) {
    await page.locator('[data-testid="quiz-station"][data-quiz-index="0"]').click();
    const item = lesson1.quizzes[0].items[0];
    const wrong = item.options.find(choice => choice !== item.answer)!;
    for (let n = 4; n >= 0; n--) {
      await dragTileToSlot(page, wrong, 0, false);
      await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts',String(n));
      if (n === 4) await shot('quiz-wrong');
    }
    await expect(page.getByTestId('quiz-exhausted')).toBeVisible();
    await expect(page.getByTestId('tile')).toHaveCount(0);
    await shot('quiz-empty-hearts');
    await page.getByTestId('quiz-exhausted').getByRole('button',{name:'回地圖'}).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['k1-01'][0])).toBe(3);
  }
  if (groupIndex === lesson1.groups.length - 1) {
  const storyStation = page.locator('[data-testid="story-station"]');
  await expect(storyStation).toHaveAttribute('data-state', 'unlocked');
  await storyStation.click();
  await expect(page.locator('[data-testid="story-page"]')).toHaveAttribute('data-page', '0');
  await expectLessonImage(page, '.story-pic img');
  await shot('story');
  for (let i = 1; i < lesson1.story.pages.length; i++) {
    await page.locator('[data-testid="btn-next-page"]').click();
    await expect(page.locator('[data-testid="story-page"]')).toHaveAttribute(
      'data-page',
      String(i),
    );
    await expectLessonImage(page, '.story-pic img');
  }
  await expect(page.locator('[data-testid="story-done"]')).toContainText('第 1 課完成', { timeout: 60000 });
  await page.locator('[data-testid="btn-back-map"]').click();
  await expect(storyStation).toHaveAttribute('data-state', 'done');
  }
});
}

test('家長頁長按 2 秒進入、看得到錯題；設定關注音生效', async ({ page }, testInfo) => {
  test.skip(!['ipad', 'webkit-ipad'].includes(testInfo.project.name), '只在 iPad（Chromium/WebKit）跑');
  await seedProgress(
    page,
    learnedProgress(['拍', '手'], {
      quizStars: { 'k1-01': [2] },
      quizMistakes: [
        {
          lessonId: 'k1-01',
          quizIndex: 0,
          itemIndex: 0,
          chose: '左',
          at: new Date().toISOString(),
        },
      ],
    }),
  );
  await page.goto('./#/');
  // 短按進不去
  await page.locator('[data-testid="btn-parent"]').click();
  await expect(page.getByText('長按 2 秒')).toBeVisible();
  await expect(page.locator('[data-testid="parent-total-time"]')).toHaveCount(0);
  // 長按 2 秒進去
  const btn = page.getByTestId('btn-parent-hold-modal');
  const box = await btn.boundingBox();
  if (!box) throw new Error('家長按鈕不見了');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2300);
  await page.mouse.up();
  await expect(page.locator('[data-testid="parent-total-time"]')).toContainText('10 分鐘');
  await expect(page.locator('[data-testid="parent-mistake"]')).toContainText('他選了「左」');
  await page.getByLabel('回首頁').click();

  // 設定：關注音後生字頁不顯示注音
  await page.locator('[data-testid="btn-settings"]').click();
  await page.locator('[data-testid="setting-zhuyin"]').click();
  await expect(page.locator('[data-testid="setting-zhuyin"]')).toHaveText('關');
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
  await expect(page.locator('[data-testid="tile"]').first()).toBeVisible();
  await expect(page.locator('.ruby-zhuyin')).toHaveCount(0);
});
