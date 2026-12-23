import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseHash } from '../src/App';
import type { LessonIndex } from '../src/data/types';

const index: LessonIndex = JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url), 'utf8'));
const ids = index.grades.flatMap(g => g.terms.flatMap(t => t.lessons.map(l => l.id)));

test.each(['constructor', 'toString', '__proto__', 'hasOwnProperty', '%63onstructor'])(
  '不合法課號 %s 的深層連結回首頁，不當成已載入課程', id => {
    expect(parseHash('#/lesson/' + id)).toEqual({ name: 'home' });
  },
);
test.each(ids)('合法課號 %s 的課程地圖仍可開啟', id => {
  expect(parseHash('#/lesson/' + id)).toEqual({ name: 'map', lessonId: id });
});
