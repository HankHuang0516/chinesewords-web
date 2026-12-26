import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { unlockStoriesForTest } from './story-progress-fixture';
import type { Lesson } from '../src/data/types';

// 看板 #1060：選錯字的單字錄音上千支。開課一支都不抓；進到一題先抓那題的選項，放錯就不用等。
const common = JSON.parse(readFileSync('public/voice/common/index.json', 'utf8')) as { files: Record<string, string>; warm: string[] };
const cards = new Map(Object.entries(common.files).filter(([key]) => /^[\u4e00-\u9fff]?（.+）$/.test(key)).map(([key, file]) => [file, key]));
const LESSON = 'hanlin-g3-b-l10';
const lesson = JSON.parse(readFileSync(`public/content/${LESSON}.json`, 'utf8')) as Lesson;

function watch(page: Page) {
  const got = new Set<string>();
  page.on('request', (request) => {
    const file = /\/voice\/(.+?\.mp3)/.exec(request.url())?.[1];
    if (file && cards.has(file)) got.add(cards.get(file)!);
  });
  return got;
}
const settle = (page: Page) => page.waitForTimeout(1500);

test('開一課：單字錄音下載 0 支', async ({ page }) => {
  await unlockStoriesForTest(page, LESSON);
  const got = watch(page);
  await page.goto(`./#/lesson/${LESSON}`);
  await settle(page);
  expect([...got]).toEqual([]);
  await page.goto(`./#/lesson/${LESSON}/char/${encodeURIComponent(lesson.chars[0].char)}/stroke`);
  await settle(page);
  expect([...got], '寫字畫面沒有選項').toEqual([]);
});

for (const [name, path] of [
  ['拼詞', `char/${encodeURIComponent(lesson.chars[0].char)}/word`],
  ['拼句', `char/${encodeURIComponent(lesson.chars[0].char)}/sentence`],
  ['小測驗', 'quiz/0'],
  ['題庫挑戰', 'quiz-bank'],
] as const) {
  test(`${name}：進一題只抓這題選項的單字，最多一張字卡一支`, async ({ page }) => {
    await unlockStoriesForTest(page, LESSON);
    const got = watch(page);
    await page.goto(`./#/lesson/${LESSON}/${path}`);
    const bank = path === 'quiz-bank';
    const tiles = page.getByTestId(bank ? 'quiz-bank-choice' : 'tile');
    if (name === '拼句') await page.getByRole('button', { name: '開始拼' }).click();
    await expect(tiles.first()).toBeVisible();
    await settle(page);
    const options = await tiles.evaluateAll((els) => els.map((el) => el.getAttribute('data-char') ?? el.textContent!.trim()));
    // 同音字共用的錄音只寫注音「（ㄉㄥ）」，不寫字：對這一課各字的注音。
    const readings = new Set(JSON.stringify(lesson).match(/"z(?:huyin)?":"[^"]+"/g)!.map((m) => `（${m.split('"')[3]}）`));
    expect(got.size).toBeLessThanOrEqual(options.length);
    expect([...got].filter((key) => key.startsWith('（') ? !readings.has(key) : !options.includes(key[0])), '抓到不是這一題的字').toEqual([]);
    if (name === '拼句') expect(got.size, '拼句的常用字大多有借到錄音').toBeGreaterThan(0);
    console.log(`${name}：選項 ${options.join('')}（${options.length} 張），抓了 ${got.size} 支 ${[...got].join('、')}`);
  });
}
