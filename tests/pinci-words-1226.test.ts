import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// 拼詞只有一個字，畫面就只有一格，小孩沒有詞可以拼（12/26 查到 84 張）
// 換上去的詞還在錄音的卡先放行，錄好換掉就從這裡拿掉；「袪」要先確認課本是衣字旁還是示字旁（祛寒）
const waiting = new Set(['hanlin-g6-a-l04 藉', 'hanlin-g6-a-l04 翹', 'hanlin-g6-a-l08 撇', 'hanlin-g6-a-l08 咧', 'hanlin-g6-a-l10 桑', 'hanlin-g6-a-l11 袪', 'hanlin-g6-a-l11 塞', 'hanlin-g6-b-l03 號']);

it('每一課的拼詞都至少兩個字', () => {
  const dir = 'public/content';
  const single: string[] = [];
  let words = 0;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    for (const card of lesson.chars ?? []) {
      for (const { w } of card.words ?? []) {
        words += 1;
        if (waiting.has(`${lesson.id} ${card.char}`)) continue;
        if ([...w].length < 2) single.push(`${lesson.id} ${card.char}「${w}」`);
      }
    }
  }
  expect(words).toBeGreaterThan(9000);
  expect(single).toEqual([]);
});

// 卡上的拼詞念的是這個字的另一個音，畫面就要有「另一個讀音」說明；輕聲（一個、姑娘）不算另一個音
it('拼詞念另一個音的卡片，都有「另一個讀音」', () => {
  const dir = 'public/content';
  const bare = (z: string) => z.replace(/[˙ˊˇˋ]/g, '');
  const bad: string[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    for (const card of lesson.chars ?? []) {
      for (const { w, ruby } of card.words ?? []) {
        for (const { c, z } of ruby ?? []) {
          if (c !== card.char || !z || z === card.zhuyin) continue;
          const light = z.includes('˙') || (c === '兒' && z === 'ㄦ');
          if (light && bare(z) === bare(card.zhuyin)) continue;
          if (!(card.otherReadings ?? []).some(([other]: [string]) => other === z)) bad.push(`${lesson.id} ${c}（${card.zhuyin}）「${w}」${z}`);
        }
      }
    }
  }
  expect(bad).toEqual([]);
});
