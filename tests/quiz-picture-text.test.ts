// 看板 #809：小測驗還沒作答時，圖片的說明文字（朗讀軟體會念）不可以有這題的答案字。
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Lesson } from '../src/data/types';
import { quizPictureText } from '../src/screens/quiz-picture-text';

const lessons = readdirSync('public/content').filter((f) => /-(?:l)?\d\d\.json$/.test(f))
  .map((f) => [f.slice(0, -5), JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Lesson] as const);

test('全站小測驗：圖片說明裡沒有答案字', () => {
  const items = lessons.flatMap(([id, l]) => (l.quizzes ?? []).flatMap((q) => q.items.map((x) => ({ id, x }))));
  expect(items.length).toBeGreaterThan(6000);
  const leaks = items.filter(({ x }) => quizPictureText(x).includes(x.answer))
    .map(({ id, x }) => `${id} ${x.sentence} 答案「${x.answer}」說明「${quizPictureText(x)}」`);
  expect(leaks.slice(0, 20), `共 ${leaks.length} 題`).toEqual([]);
});

test('說明不是照抄題目句子的，也要遮', () => {
  expect(quizPictureText({ art: '小狗慢慢走路', answer: '走' })).toBe('小狗慢慢空格路');
  expect(quizPictureText({ art: '生活情境：放學後我在校門口等待媽媽', answer: '待' })).toBe('生活情境：放學後我在校門口等空格媽媽');
});

test('小測驗畫面的圖用這一支說明', () => {
  expect(readFileSync('src/screens/Quiz.tsx', 'utf8')).toMatch(/quiz-lesson-picture"[^\n]*alt=\{quizPictureText\(item\)\}/);
});
