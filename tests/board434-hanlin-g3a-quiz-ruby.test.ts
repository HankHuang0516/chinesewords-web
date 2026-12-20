// 看板 #434翰林3上 314 題測驗 ruby[blank] 遮字對齊全數檢查＋故意改錯須失敗。
import { describe, expect, it} from 'vitest';
import { readFileSync} from 'node:fs';
import { validateQuizItem} from '../scripts/fix-hanlin-g3a-quiz-ruby.mjs';

interface Item {
id: string;
type: string;
target: string;
answer: string;
sentence: string;
blank: number;
ruby: { c: string; z: string | null}[];
}
function loadItems(): Item[] {
const items: Item[] = [];
for (let i = 1; i <= 12; i++) {
const rel = `public/content/hanlin-g3-a-l${String(i).padStart(2, '0')}.json`;
const lesson = JSON.parse(readFileSync(rel, 'utf-8'));
for (const quiz of lesson.quizzes) items.push(...(quiz.items?? [quiz]));
}
return items;
}
describe('board434 hanlin g3-a quiz ruby', () => {
it('314 題 ruby[blank] 全數與答案對齊、漢字皆有注音', () => {
const items = loadItems();
expect(items.length).toBe(314);
const errors = items.flatMap((item) => validateQuizItem(item));
expect(errors).toEqual([]);
});
it('題型分布不變（認字60/注音59/聽寫57/選詞60/拼詞54/拼句24）', () => {
const counts: Record<string, number> = {};
for (const item of loadItems()) counts[item.type] = (counts[item.type]?? 0) + 1;
expect(counts).toEqual({ 認字選擇: 60, 注音選擇: 59, 聽寫: 57, 選詞填空: 60, 拼詞: 54, 拼句: 24});
});
it('故意改錯一筆 blank 會失敗', () => {
const item = structuredClone(loadItems()[0]);
item.blank += 1;
expect(validateQuizItem(item).length).toBeGreaterThan(0);
});
it('故意清空 ruby 會失敗', () => {
const item = structuredClone(loadItems()[0]);
item.ruby = [];
expect(validateQuizItem(item).length).toBeGreaterThan(0);
});
});
