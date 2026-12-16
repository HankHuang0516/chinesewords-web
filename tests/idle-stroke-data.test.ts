import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';

function strokeFixtures() {
  const index = JSON.parse(readFileSync('public/content/index.json', 'utf8')) as LessonIndex;
  return readyLessons(index).flatMap((entry) => {
    const { id, chars } = JSON.parse(readFileSync(`public/${entry.file}`, 'utf8')) as Lesson;
    return chars.map(({ char, hanziWriter }) => ({ id, char, hanziWriter }));
  });
}

test('每個已開放課程的筆順中線都有有限的座標及可描寫的路徑', () => {
  const fixtures = strokeFixtures();
  expect(fixtures.length).toBeGreaterThan(0);
  for (const { id, char, hanziWriter } of fixtures) {
    expect(hanziWriter.medians.length, `${id} ${char}`).toBeGreaterThan(0);
    hanziWriter.medians.forEach((points, i) => {
      const name = `${id} ${char} 第 ${i + 1} 筆`;
      expect(points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), name).toBe(true);
      expect(new Set(points.map(([x, y]) => `${x},${y}`)).size, name).toBeGreaterThan(1);
    });
  }
});
