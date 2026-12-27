import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { quizBankChoices } from '../src/data/quiz-bank';

vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id = 'hanlin-g2-a-l01';
const other = 'k1-01';
const fixture = (name:string) => JSON.parse(readFileSync(`public/content/${name}.json`, 'utf8'));
const source = fixture('quiz-bank-222-a');
const correct = {[id]: source[id]};
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown, status = 200) {
  vi.resetModules();
  const counts: Record<string, number> = {};
  const fetcher = vi.fn(async (url:string) => {
    const file = url.slice(url.lastIndexOf('/') + 1).replace(/\.json$/, '');
    counts[file] = (counts[file] ?? 0) + 1;
    if (file === 'quiz-bank-222-a') return counts[file] === 1
      ? new Response(JSON.stringify(first), {status})
      : new Response(JSON.stringify(correct), {status:200});
    if (file === 'quiz-bank-222-b') return new Response('{}', {status:200});
    return new Response(JSON.stringify(fixture(file)), {status:200});
  });
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), counts };
}
test('正確補題併入原題庫且乾淨補題分片只下載一次', async () => {
  const {loadLesson,counts} = await loader(correct);
  const lesson = await loadLesson(id);
  expect(lesson.quizBank).toEqual([...(fixture(id).quizBank ?? []), ...correct[id]]);
  expect(await loadLesson(id)).toBe(lesson);
  expect(counts['quiz-bank-222-a']).toBe(1);
});
test('補題404保留既有原題庫而非阻擋課程', async () => {
  const {loadLesson} = await loader(null,404);
  expect((await loadLesson(id)).quizBank).toEqual(fixture(id).quizBank ?? []);
});
test('其他課的補題損壞不影響本課，也不應丟失合法的無選項聽寫', async () => {
  const dictationId = 'hanlin-g2-b-l01';
  const {loadLesson} = await loader({...correct, [other]: [null], [dictationId]: source[dictationId]});
  const lesson = await loadLesson(id);
  expect(lesson.quizBank).toEqual([...(fixture(id).quizBank ?? []), ...correct[id]]);
  const listeningLesson = await loadLesson(dictationId);
  const dictation = listeningLesson.quizBank!.find(q => q.options.length === 0);
  expect(dictation).toBeDefined();
  expect(quizBankChoices(listeningLesson, dictation!)).toContain(dictation!.answer);
});
test.each([
  ['根值null', () => null],
  ['根值陣列', () => []],
  ['根值字串', () => 'broken'],
  ['本課非陣列', (d:any) => {d[id]={};return d;}],
  ['本課null', (d:any) => {d[id]=null;return d;}],
  ['本課null題', (d:any) => {d[id][0]=null;return d;}],
  ['本課題號缺失', (d:any) => {delete d[id][0].id;return d;}],
  ['本課題型缺失', (d:any) => {delete d[id][0].type;return d;}],
  ['本課答案缺失', (d:any) => {delete d[id][0].answer;return d;}],
  ['本課注音null列', (d:any) => {d[id][0].ruby=[null];return d;}],
  ['本課選項非字串', (d:any) => {d[id][0].options.push({});return d;}],
  ['本課題幹缺失', (d:any) => {delete d[id][0].stem;return d;}],
  ['本課選項非陣列', (d:any) => {d[id][0].options={};return d;}],
  ['本課選項缺正解', (d:any) => {d[id][0].options=['錯'];return d;}],
])('補題HTTP200%s不得保留壞快取，下一次進課恢復', async (_name,damage) => {
  const {loadLesson,counts} = await loader(damage(structuredClone(correct)));
  await expect(loadLesson(id)).rejects.toThrow();
  const recovered = await loadLesson(id);
  expect(recovered.quizBank).toEqual([...(fixture(id).quizBank ?? []), ...correct[id]]);
  expect(counts['quiz-bank-222-a']).toBe(2);
  expect(counts['quiz-bank-222-b']).toBe(1);
});
