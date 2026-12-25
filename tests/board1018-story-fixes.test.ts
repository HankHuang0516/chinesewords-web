import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// 看板 #1018：三件故事內容錯修正（Mac 看畫面找到）。
// 負控：把任一舊錯句放回，下方斷言即失敗（舊句不得存在、新句必須存在）。
const lesson = (id: string) =>
  JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
const storyText = (id: string) =>
  lesson(id).story.pages.map((p: { text: string }) => p.text).join('');

it('#1018 鐵扇公主是妻子、悟空叫嫂嫂，第 4 頁引號齊', () => {
  const text = storyText('hanlin-g4-b-l10');
  expect(text).toContain('鐵扇公主是牛魔王的妻子，悟空叫她嫂嫂');
  expect(text).not.toContain('鐵扇公主是牛魔王的嫂嫂');
  expect(text).toContain('師徒乃繼續上路，悟空說：「遇到困難不要怕，動腦筋就能解決。」');
  expect(text).not.toContain('悟空乃說');
  // 生字「嫂」「乃」仍在故事裡考得到
  expect(text).toContain('嫂');
  expect(text).toContain('乃');
});

it('#1018 六上家訓不再冒充子曰', () => {
  const text = storyText('hanlin-g6-a-l03');
  expect(text).toContain('唸起阿祖寫的家訓，家訓曰：「勤學者，智日增矣；怠惰者，悔隨之焉。」');
  expect(text).not.toContain('子曰');
});

it('#1018 二上唱歌來源前後一致（風吹水草）', () => {
  const pages = lesson('hanlin-g2-a-l04').story.pages.map((p: { text: string }) => p.text);
  expect(pages[1]).toContain('蝦蟆爺爺走過來');
  expect(pages[1]).not.toContain('原來是蝦蟆爺爺');
  expect(pages[4]).toContain('風吹水草的聲音');
});
