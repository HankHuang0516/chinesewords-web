import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { turnToStoryPage, unlockStoriesForTest } from './story-progress-fixture';

// 看板 #1199：故事分段不拆詞。翰林三下第 10 課第 7 頁曾停在
// 「…今天真好｜玩，還…」。三種寬度實走每一頁的每一段：
// 字一個不少、標點不落段首、詞表裡的詞不被段界拆開。
const words = new Set(JSON.parse(readFileSync('src/story/story-words.json', 'utf8')) as string[]);
const PUNCT = new Set([...'，。！？、；：「」『』（）…—·']);
const crosses = (chars: string[], i: number) => {
  for (let s = Math.max(0, i - 2); s <= i; s++) {
    for (let e = i + 1; e < Math.min(chars.length, s + 4); e++) {
      if (e - s + 1 > 1 && words.has(chars.slice(s, e + 1).join(''))) return true;
    }
  }
  return false;
};

async function partTexts(page: Page, lesson: string, index: number): Promise<string[]> {
  await page.goto(`./#/lesson/${lesson}/story`);
  await turnToStoryPage(page, index);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(300);
  const story = page.getByTestId('story-page');
  // 錄音進度會自動換段，先退回第 0 段再逐段讀
  for (let i = 0; i < 10 && Number(await story.getAttribute('data-part')) > 0; i++) {
    await page.getByTestId('btn-prev-page').click();
  }
  await expect(story).toHaveAttribute('data-part', '0');
  const parts = Number(await story.getAttribute('data-parts'));
  const texts: string[] = [];
  for (let part = 0; part < parts; part++) {
    if (part) await page.getByTestId('btn-next-page').click();
    await expect(story).toHaveAttribute('data-part', String(part));
    texts.push(await page.evaluate(() => {
      const view = document.querySelector('.story-window')!.getBoundingClientRect();
      return [...document.querySelectorAll('.story-words .ruby')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.bottom > view.top + 1 && r.top < view.bottom - 1;
        })
        .map((el) => el.querySelector('.ruby-char')!.textContent)
        .join('');
    }));
  }
  return texts;
}

function expectCleanParts(texts: string[], full: string) {
  expect(texts.join('')).toBe(full);
  const chars = [...full];
  let at = 0;
  for (const text of texts.slice(0, -1)) {
    at += [...text].length;
    expect(PUNCT.has(chars[at]), `標點落段首：${text}｜${chars[at]}`).toBe(false);
    expect(crosses(chars, at - 1), `拆詞：${text}｜${chars.slice(at, at + 4).join('')}`).toBe(false);
  }
}

const TARGET = { lesson: 'hanlin-g3-b-l10', index: 6, text: '小王子豎起大拇指，笑著說今天真好玩，還想起海裡的鯨魚。' };
// 舊邏輯模型檢查裡會拆詞的另外 5 頁（#1199 全故事檢查挑出）
const OTHERS = [
  { lesson: 'hanlin-g2-a-l04', index: 0 },
  { lesson: 'nani-g3-a-l07', index: 4 },
  { lesson: 'hanlin-g4-a-l06', index: 0 },
  { lesson: 'hanlin-g3-b-l07', index: 5 },
  { lesson: 'nani-g3-b-l08', index: 4 },
];
const textOf = (lesson: string, index: number) =>
  JSON.parse(readFileSync(`public/content/${lesson}.json`, 'utf8')).story.pages[index].ruby
    .map((r: { c: string }) => r.c).join('');

for (const [width, height] of [[360, 640], [390, 700], [768, 1024]] as const) {
  test(`#1199 三下第10課第7頁 ${width}×${height} 分段不拆「好玩」`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('chinesewords-voice-note-seen', '1');
      localStorage.setItem('chinesewords-settings', JSON.stringify({ version: 1, voice: false }));
    });
    await unlockStoriesForTest(page, TARGET.lesson, ...OTHERS.map((o) => o.lesson));
    const texts = await partTexts(page, TARGET.lesson, TARGET.index);
    expectCleanParts(texts, TARGET.text);
    for (const text of texts) {
      expect(text.endsWith('今天真好')).toBe(false);
      expect(text.startsWith('玩')).toBe(false);
    }
    // 翻段後上一頁能退回前一段、返回鍵回地圖（照舊）
    if (texts.length > 1) {
      await page.getByTestId('btn-prev-page').click();
      await expect(page.getByTestId('story-page')).toHaveAttribute('data-part', String(texts.length - 2));
    }
    for (const other of OTHERS) {
      await page.goto('about:blank');
      const otherTexts = await partTexts(page, other.lesson, other.index);
      expectCleanParts(otherTexts, textOf(other.lesson, other.index));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}
